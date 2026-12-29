"""LLMRouterBench records -> ModelRoute training examples and test queries.

The split is always taken from the official loader before any record is
converted. Prediction queries contain only the prompt and the IDs of models
that actually have a record for that question; scores, correctness labels,
realized costs and raw outputs never enter the router.
"""

from __future__ import annotations

import hashlib
import math
from collections import defaultdict
from dataclasses import dataclass
from typing import Dict, Iterable, Mapping, Optional, Sequence, Tuple

from baselines.data_loader import BaselineDataLoader
from baselines.schema import BaselineRecord

SEEDS: Tuple[int, ...] = (42, 999, 2024, 2025, 3407)
# Two prompts in the official release share an index with another prompt while
# having disjoint model sets (ArenaHard 103 and HLE 1494). The prompt digest is
# therefore part of the internal/export key; the original integer index is
# retained unchanged and is never renumbered.
QuestionKey = Tuple[str, str, int, str]


def prompt_sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


@dataclass(frozen=True)
class TrainingExample:
    """One training question, projected onto the fields the router may learn from."""

    dataset: str
    split: str
    index: int
    prompt_sha256: str
    prompt: str
    candidates: Tuple[str, ...]
    scores: Mapping[str, float]
    costs: Mapping[str, float]


@dataclass(frozen=True)
class PredictionQuery:
    """One held-out question. Deliberately has no labels, outputs, or costs."""

    dataset: str
    split: str
    index: int
    prompt_sha256: str
    prompt: str
    candidates: Tuple[str, ...]


def load_track(config_path: str) -> Tuple[BaselineDataLoader, list[BaselineRecord]]:
    """Load a track and fail loudly on incomplete dataset or model coverage."""

    loader = BaselineDataLoader(config_path=str(config_path))
    records = loader.load_all_records()
    datasets = loader.filters.get("datasets")
    models = loader.filters.get("models")
    if not datasets or not models:
        raise ValueError("The track configuration must whitelist datasets and models")
    if {r.dataset_id for r in records} != set(datasets):
        raise ValueError(
            "Loaded datasets do not match the track whitelist: "
            f"missing={sorted(set(datasets) - {r.dataset_id for r in records})} "
            f"extra={sorted({r.dataset_id for r in records} - set(datasets))}"
        )
    if {r.model_name for r in records} != set(models):
        raise ValueError(
            "Loaded models do not match the track whitelist: "
            f"missing={sorted(set(models) - {r.model_name for r in records})} "
            f"extra={sorted({r.model_name for r in records} - set(models))}"
        )
    if not records:
        raise ValueError("The benchmark loader returned no records")
    return loader, records


def group_questions(records: Iterable[BaselineRecord]) -> Dict[QuestionKey, Dict[str, BaselineRecord]]:
    """Group records by (dataset, split, original index), preserving input order."""

    groups: Dict[QuestionKey, Dict[str, BaselineRecord]] = {}
    for record in records:
        key = (
            record.dataset_id,
            record.split,
            int(record.record_index),
            prompt_sha256(record.prompt),
        )
        by_model = groups.setdefault(key, {})
        if record.model_name in by_model:
            raise ValueError(f"Duplicate model record for {key}: {record.model_name}")
        by_model[record.model_name] = record

    for key, by_model in groups.items():
        prompts = {record.prompt for record in by_model.values()}
        if len(prompts) != 1:
            raise ValueError(f"Conflicting prompts inside one question group: {key}")
    return groups


def adapt(
    loader: BaselineDataLoader,
    records: Sequence[BaselineRecord],
    seed: int,
    train_ratio: float = 0.7,
    ood_datasets: Sequence[str] = (),
) -> Tuple[Dict[QuestionKey, Dict[str, BaselineRecord]], Dict[QuestionKey, Dict[str, BaselineRecord]]]:
    """Split first, then group, rejecting prompt or question leakage."""

    train_records, test_records = loader.split_by_dataset_then_prompt(
        list(records),
        train_ratio=train_ratio,
        random_seed=seed,
        ood_datasets=list(ood_datasets),
    )
    train_prompts = {(r.dataset_id, r.prompt) for r in train_records}
    test_prompts = {(r.dataset_id, r.prompt) for r in test_records}
    if train_prompts.intersection(test_prompts):
        raise ValueError("Prompt leakage between train and test")

    train_groups = group_questions(train_records)
    test_groups = group_questions(test_records)
    if train_groups.keys() & test_groups.keys():
        raise ValueError("Question appears on both sides of the split")
    if not train_groups or not test_groups:
        raise ValueError("The split produced an empty train or test side")
    return train_groups, test_groups


def _ordered_candidates(model_order: Sequence[str], available: Mapping[str, object]) -> Tuple[str, ...]:
    candidates = tuple(model for model in model_order if model in available)
    if not candidates:
        raise ValueError("Question has no eligible candidate models")
    return candidates


def _checked_number(value: object, field: str, key: QuestionKey, model: str, *, nonnegative: bool = True) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError) as error:
        raise ValueError(f"Non-numeric {field} for {key} / {model}") from error
    if not math.isfinite(number) or (nonnegative and number < 0):
        raise ValueError(f"Invalid {field} for {key} / {model}: {number!r}")
    return number


def make_training_examples(
    loader: BaselineDataLoader,
    train_groups: Mapping[QuestionKey, Mapping[str, BaselineRecord]],
) -> list[TrainingExample]:
    """Project training records to prompt, available model IDs, scores and costs."""

    model_order = tuple(loader.filters["models"])
    examples: list[TrainingExample] = []
    for (dataset, split, index, digest), by_model in train_groups.items():
        key = (dataset, split, index, digest)
        if not by_model:
            raise ValueError(f"Empty training question: {key}")
        candidates = _ordered_candidates(model_order, by_model)
        prompt = next(iter(by_model.values())).prompt
        scores = {
            model: _checked_number(by_model[model].score, "score", key, model)
            for model in candidates
        }
        costs = {
            model: _checked_number(by_model[model].cost, "cost", key, model)
            for model in candidates
        }
        examples.append(
            TrainingExample(
                dataset=dataset,
                split=split,
                index=index,
                prompt_sha256=digest,
                prompt=prompt,
                candidates=candidates,
                scores=scores,
                costs=costs,
            )
        )
    return examples


def make_prediction_queries(
    loader: BaselineDataLoader,
    test_groups: Mapping[QuestionKey, Mapping[str, BaselineRecord]],
) -> list[PredictionQuery]:
    """Drop every test-side score, cost and output before inference."""

    model_order = tuple(loader.filters["models"])
    queries: list[PredictionQuery] = []
    for (dataset, split, index, digest), by_model in test_groups.items():
        key = (dataset, split, index, digest)
        if not by_model:
            raise ValueError(f"Empty test question: {key}")
        candidates = _ordered_candidates(model_order, by_model)
        prompt = next(iter(by_model.values())).prompt
        queries.append(
            PredictionQuery(
                dataset=dataset,
                split=split,
                index=index,
                prompt_sha256=digest,
                prompt=prompt,
                candidates=candidates,
            )
        )
    return queries
