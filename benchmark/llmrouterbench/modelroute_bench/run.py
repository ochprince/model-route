"""Benchmark orchestration: fit the installed router per seed and export decisions.

The evaluated router is the separate ``daizong-router`` package at
``router/``. Usage (from model-route/benchmark/llmrouterbench, after installing
that package editable and with the benchmark checkout available):

  PYTHONPATH=.:../../../LLMRouterBench ../../../LLMRouterBench/.venv/bin/python \
    -m modelroute_bench.run --benchmark-root ../../../LLMRouterBench \
    --work-dir /tmp/model-route-llmrouterbench-work \
    --output results/decisions.csv
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import math
import os
import sys
import time
from dataclasses import asdict
from pathlib import Path
from typing import Sequence

import numpy as np

CSV_FIELDS = ["seed", "config", "dataset", "split", "index", "prompt_sha256", "model"]
LEGACY_WEIGHTS = "0,0.3,1,3,10,30,100,300,1000"
# Predeclared operating points. Report all of them, not a per-seed winner.
ADVANTAGE_WEIGHTS = {
    "quality": "0,0.1,0.25,0.5,0.75,1,1.5,2,2.5,3,3.25,3.5,3.75,4",
    "local": "0,0.1,0.5,1,2,2.5,2.75,3,3.25,3.5,3.75,4,5,8,15",
}
SPECIALIST_WEIGHTS = {
    "expert": "0,0.1,0.2,0.25,0.3,0.4,0.5,0.75,1,2,3,3.5,3.75,4",
    "blend": "0,0.1,0.15,0.2,0.25,0.3,0.4,0.5,1,2,3,4,5,5.5,6",
}
METHODS = {
    "ridge": "Trainable offline local judge derived from ModelRoute's cheapest-sufficient principle",
    "advantage": "Prompt-family advantage with kernel residuals and frequency-weighted cost",
    "specialist": "Prompt-family advantage with format-specific residual experts and frequency-weighted cost",
}


def presets(method: str):
    """Share the exact development and export presets; no seed-specific choices."""
    from daizong_router import AdvantageParameters

    if method == "specialist":
        return {
            "expert": AdvantageParameters(specialist_weight=1.0),
            "blend": AdvantageParameters(specialist_weight=0.5, frequency_power=2.0),
        }, SPECIALIST_WEIGHTS
    if method == "advantage":
        return {
            "quality": AdvantageParameters(),
            "local": AdvantageParameters(score_alpha=18.0),
        }, ADVANTAGE_WEIGHTS
    raise ValueError(f"Unknown preset family: {method}")


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--benchmark-root", type=Path, default=None)
    parser.add_argument("--config", default="config/baseline_config_performance_cost.yaml")
    parser.add_argument("--work-dir", type=Path, default=Path("/tmp/model-route-llmrouterbench-work"))
    parser.add_argument("--method", choices=tuple(METHODS), default="ridge")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--manifest", type=Path, default=None)
    parser.add_argument("--train-ratio", type=float, default=0.7)
    parser.add_argument("--seeds", default="42,999,2024,2025,3407")
    parser.add_argument("--embedding-model", default="BAAI/bge-small-en-v1.5")
    parser.add_argument("--embedding-revision", default="5c38ec7c405ec4b44b94cc5a9bb96e735b38267a")
    parser.add_argument("--device", default=None)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--max-length", type=int, default=512)
    parser.add_argument("--score-alpha", type=float, default=10.0)
    parser.add_argument("--cost-alpha", type=float, default=10.0)
    parser.add_argument("--knn-k", type=int, default=160)
    parser.add_argument("--knn-weight", type=float, default=0.75)
    parser.add_argument("--knn-temperature", type=float, default=0.05)
    parser.add_argument("--cost-weights")
    args = parser.parse_args(argv)
    names = {"ridge": "decisions", "advantage": "advantage", "specialist": "specialist"}
    if args.output is None:
        args.output = Path("results") / f"{names[args.method]}.csv"
    if args.method != "ridge":
        results = Path(__file__).resolve().parents[1] / "results"
        reserved = {
            (root / f"{name}{suffix}").resolve()
            for root in (results, Path("results"))
            for method, name in names.items() if method != args.method
            for suffix in (".csv", ".manifest.json")
        }
        if args.output.resolve() in reserved or (args.manifest and args.manifest.resolve() in reserved):
            parser.error("Use an output and manifest separate from the other methods")
    return args


def config_id(weight: float) -> str:
    text = f"{weight:g}".replace(".", "p").replace("+", "")
    return f"lambda_{text}"


def parse_cost_weights(value: str) -> list[tuple[str, float]]:
    weights: list[tuple[str, float]] = []
    seen: set[str] = set()
    for part in value.split(","):
        weight = float(part.strip())
        if weight < 0 or not math.isfinite(weight):
            raise ValueError("Cost weights must be finite and non-negative")
        identifier = config_id(weight)
        if identifier in seen:
            raise ValueError(f"Duplicate cost weight: {weight}")
        seen.add(identifier)
        weights.append((identifier, weight))
    if not weights:
        raise ValueError("At least one cost weight is required")
    return weights


def validate_rows(
    rows: Sequence[dict[str, object]],
    expected: dict[int, dict[str, dict]],
    configs: Sequence[tuple[str, float]],
    model_names: Sequence[str],
) -> None:
    """Check exact held-out key coverage for every seed and configuration."""

    seen: set[tuple[int, str, str, str, int, str]] = set()
    allowed_models = set(model_names)
    config_ids = {identifier for identifier, _ in configs}
    counts: dict[tuple[int, str], int] = {}
    for row in rows:
        seed = int(row["seed"])
        identifier = str(row["config"])
        dataset = str(row["dataset"])
        split = str(row["split"])
        index = int(row["index"])
        digest = str(row["prompt_sha256"])
        model = str(row["model"])
        if seed not in expected:
            raise ValueError(f"Unexpected seed in export: {seed}")
        if identifier not in config_ids:
            raise ValueError(f"Unexpected configuration in export: {identifier}")
        if model not in allowed_models:
            raise ValueError(f"Model is outside the track pool: {model}")
        key = (dataset, split, index, digest)
        if key not in expected[seed]:
            raise ValueError(f"Unexpected exported question: {seed}/{identifier}/{key}")
        if model not in expected[seed][key].candidates:
            raise ValueError(f"Ineligible model {model} for {seed}/{identifier}/{key}")
        unique = (seed, identifier, dataset, split, index, digest)
        if unique in seen:
            raise ValueError(f"Duplicate decision: {unique}")
        seen.add(unique)
        counts[(seed, identifier)] = counts.get((seed, identifier), 0) + 1

    for seed, queries in expected.items():
        for identifier, _ in configs:
            want = len(queries)
            got = counts.get((seed, identifier), 0)
            if got != want:
                raise ValueError(f"Wrong decision count for seed {seed} / {identifier}: {got} != {want}")
            for dataset, split, index, digest in queries:
                if (seed, identifier, dataset, split, index, digest) not in seen:
                    raise ValueError(
                        f"Missing decision for seed {seed} / {identifier} / {dataset}/{split}/{index}/{digest[:12]}"
                    )


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    if args.train_ratio != 0.7:
        raise SystemExit("This submission is fixed to train_ratio=0.7")
    seeds = [int(part.strip()) for part in args.seeds.split(",") if part.strip()]
    if tuple(seeds) != (42, 999, 2024, 2025, 3407):
        raise SystemExit("The submission must use seeds 42,999,2024,2025,3407 in that order")
    if args.benchmark_root is None:
        default_root = Path(__file__).resolve().parents[4] / "LLMRouterBench"
        args.benchmark_root = default_root
    benchmark_root = args.benchmark_root.resolve()
    if not (benchmark_root / "baselines" / "data_loader.py").exists():
        raise SystemExit(f"Not an LLMRouterBench checkout: {benchmark_root}")
    sys.path.insert(0, str(benchmark_root))
    # Resolve output/work paths against the caller's cwd before switching to
    # the benchmark root, which the official loader uses for results_dir.
    work_dir = args.work_dir.resolve()
    output = args.output.resolve()
    manifest_path = (args.manifest or args.output.with_suffix(".manifest.json")).resolve()
    os.chdir(benchmark_root)

    from .adaptor import (
        SEEDS,
        adapt,
        load_track,
        make_prediction_queries,
        make_training_examples,
        prompt_sha256,
    )
    # The evaluated router is an independent package outside modelroute_bench.
    from daizong_router import (
        DaizongRouter,
        RouterHyperparameters,
        RoutingQuery,
        TrainingQuestion,
        __version__ as router_version,
        embed_prompts,
        load_or_build_embeddings,
    )

    if tuple(seeds) != SEEDS:
        raise SystemExit("Seed list changed while importing the adaptor")
    if args.method != "ridge":
        parameters, grids = presets(args.method)
        sweeps = {
            preset: [(f"{preset}_{name}", weight)
                     for name, weight in parse_cost_weights(args.cost_weights or weights)]
            for preset, weights in grids.items()
        }
    else:
        parameters = {"ridge": RouterHyperparameters(
            score_alpha=args.score_alpha,
            cost_alpha=args.cost_alpha,
            knn_k=args.knn_k,
            knn_weight=args.knn_weight,
            knn_temperature=args.knn_temperature,
        )}
        sweeps = {"ridge": parse_cost_weights(args.cost_weights or LEGACY_WEIGHTS)}
    configs = [pair for sweep in sweeps.values() for pair in sweep]
    config_path = Path(args.config)
    if not config_path.is_absolute():
        config_path = benchmark_root / config_path

    started = time.time()
    loader, records = load_track(str(config_path))
    print(f"loaded {len(records)} records for {len(loader.filters['datasets'])} datasets x {len(loader.filters['models'])} models", flush=True)
    work_dir.mkdir(parents=True, exist_ok=True)
    slug = args.embedding_model.replace("/", "_").replace("-", "_")
    cache_path = work_dir / f"embeddings-{slug}-{args.embedding_revision[:8]}.npz"
    digest_to_row, vectors = load_or_build_embeddings(
        [record.prompt for record in records],
        cache_path,
        model_name=args.embedding_model,
        revision=args.embedding_revision,
        device=args.device,
        batch_size=args.batch_size,
        max_length=args.max_length,
    )
    print(f"embedding cache ready: {len(digest_to_row)} unique prompts, dim={vectors.shape[1]}", flush=True)
    embedding_meta_path = cache_path.with_suffix(cache_path.suffix + ".json")
    embedding_meta = json.loads(embedding_meta_path.read_text(encoding="utf-8"))

    all_rows: list[dict[str, object]] = []
    expected: dict[int, dict[str, dict]] = {}
    seed_summaries: list[dict[str, object]] = []
    for seed in seeds:
        train_groups, test_groups = adapt(
            loader, records, seed=seed, train_ratio=args.train_ratio, ood_datasets=()
        )
        training = make_training_examples(loader, train_groups)
        queries = make_prediction_queries(loader, test_groups)
        routing_training = [
            TrainingQuestion(
                prompt=example.prompt,
                candidates=example.candidates,
                scores=example.scores,
                costs=example.costs,
            )
            for example in training
        ]
        routing_queries = [
            RoutingQuery(prompt=query.prompt, candidates=query.candidates)
            for query in queries
        ]
        expected[seed] = {
            (query.dataset, query.split, query.index, query.prompt_sha256): query for query in queries
        }
        assert len(expected[seed]) == len(queries)
        train_embeddings = embed_prompts([item.prompt for item in training], digest_to_row, vectors)
        test_embeddings = embed_prompts([query.prompt for query in queries], digest_to_row, vectors)

        selections = {}
        for preset, hp in parameters.items():
            router = DaizongRouter(loader.filters["models"], hyperparameters=hp)
            router.fit(routing_training, train_embeddings)
            scores, costs = router.predict(
                [query.prompt for query in routing_queries], test_embeddings
            )
            if not (np.isfinite(scores).all() and np.isfinite(costs).all()):
                raise ValueError(f"Non-finite prediction for seed {seed}")
            if costs.min() < 0 or scores.min() < 0 or scores.max() > 1:
                raise ValueError(f"Out-of-range prediction for seed {seed}")
            for identifier, weight in sweeps[preset]:
                selections[identifier] = router.select(routing_queries, scores, costs, cost_weight=weight)
        for identifier, selected in selections.items():
            if len(selected) != len(queries):
                raise ValueError("Selection count mismatch")
            for query, model in zip(queries, selected):
                all_rows.append({
                    "seed": seed,
                    "config": identifier,
                    "dataset": query.dataset,
                    "split": query.split,
                    "index": query.index,
                    "prompt_sha256": query.prompt_sha256,
                    "model": model,
                })
            print(f"seed {seed} / {identifier}: {len(selected)} decisions", flush=True)
        seed_summaries.append({
            "seed": seed,
            "train_questions": len(training),
            "test_questions": len(queries),
            "test_records": sum(len(group) for group in test_groups.values()),
            "configurations": [identifier for identifier, _ in configs],
        })

    validate_rows(all_rows, expected, configs, loader.filters["models"])
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_name(output.name + ".tmp")
    with temporary.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=CSV_FIELDS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(all_rows)
    temporary.replace(output)
    # Re-read the actual exported artifact rather than trusting in-memory rows.
    with output.open(newline="", encoding="utf-8") as handle:
        exported = list(csv.DictReader(handle))
    validate_rows(exported, expected, configs, loader.filters["models"])

    # Count index collisions across this track's loaded records for transparent
    # coverage reporting. They remain separate prompt-hash groups throughout.
    index_to_prompts: dict[tuple[str, str, int], set[str]] = {}
    for record in records:
        key = (record.dataset_id, record.split, int(record.record_index))
        index_to_prompts.setdefault(key, set()).add(prompt_sha256(record.prompt))
    collisions = [
        {"dataset": key[0], "split": key[1], "index": key[2], "prompts": len(digests)}
        for key, digests in sorted(index_to_prompts.items())
        if len(digests) > 1
    ]
    manifest = {
        "track": "Performance-Cost",
        "router": {
            "name": "DaizongRouter",
            "distribution": "daizong-router",
            "version": router_version,
            "module": "daizong_router",
            "method": METHODS[args.method],
        },
        "benchmark": {
            "repository": "https://github.com/ynulihao/LLMRouterBench",
            "commit": "811df08b1b37646064eeb8cb6acfd498bf99885a",
            "config": "config/baseline_config_performance_cost.yaml",
            "archive": "bench-release.tar.gz",
            "archive_revision": "374c617392605287a451c308a6042e758a651f41",
            "archive_sha256": "b79f8cde1a6f029c2efa663a3a3b6f7748defb22341fe59f328cebef6648c8f1",
        },
        "datasets": list(loader.filters["datasets"]),
        "models": list(loader.filters["models"]),
        "seeds": seeds,
        "train_ratio": args.train_ratio,
        "source_records": len(records),
        "distinct_prompt_groups": sum(len(digests) for digests in index_to_prompts.values()),
        "index_collisions_disambiguated_by_prompt_sha256": collisions,
        "embedding": embedding_meta,
        "router_hyperparameters": (
            asdict(parameters["ridge"]) if args.method == "ridge" else
            {name: asdict(hp) for name, hp in parameters.items()}
        ),
        "configurations": [
            {"id": identifier, "cost_weight": weight} for identifier, weight in configs
        ],
        "decision_rows": len(exported),
        "decisions_sha256": sha256_file(output),
        "seed_summaries": seed_summaries,
        "elapsed_seconds": round(time.time() - started, 2),
    }
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"validated and wrote {len(exported)} decisions -> {output}", flush=True)
    print(f"manifest -> {manifest_path}", flush=True)
    return 0
if __name__ == "__main__":
    raise SystemExit(main())
