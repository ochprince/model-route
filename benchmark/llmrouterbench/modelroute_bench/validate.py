"""Reproduce the train-only development comparison, without scoring any outer test row."""

import argparse
import os
from pathlib import Path

import numpy as np
from sklearn.model_selection import StratifiedKFold

from daizong_router import (
    DEFAULT_EMBEDDING_MODEL,
    DEFAULT_EMBEDDING_REVISION,
    DaizongRouter,
    RouterHyperparameters,
    RoutingQuery,
    TrainingQuestion,
    embed_prompts,
    load_or_build_embeddings,
)

from .adaptor import SEEDS, adapt, load_track, make_training_examples
from .run import LEGACY_WEIGHTS, parse_cost_weights, presets


def evaluate(dev, vectors, loader, hp, weights, seed):
    """Collect one out-of-fold decision per question and operating point."""
    datasets = np.array([row.dataset for row in dev])
    models = loader.filters["models"]
    folds = StratifiedKFold(5, shuffle=True, random_state=seed)
    routed = {key: np.full(len(dev), np.nan) for key, _ in weights}
    for fit_ids, val_ids in folds.split(vectors, datasets):
        training = [
            TrainingQuestion(r.prompt, r.candidates, r.scores, r.costs)
            for r in (dev[i] for i in fit_ids)
        ]
        queries = [RoutingQuery(dev[i].prompt, dev[i].candidates) for i in val_ids]
        router = DaizongRouter(models, hp).fit(training, vectors[fit_ids])
        pred = router.predict([q.prompt for q in queries], vectors[val_ids])
        for key, weight in weights:
            decisions = router.select(queries, *pred, cost_weight=weight)
            routed[key][val_ids] = [dev[i].scores[m] for i, m in zip(val_ids, decisions, strict=True)]
    return np.array([
        np.mean([values[datasets == ds].mean() for ds in loader.filters["datasets"]])
        for values in routed.values()
    ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--benchmark-root", type=Path, required=True)
    parser.add_argument("--work-dir", type=Path, required=True)
    parser.add_argument("--fold-seed", type=int, nargs="+", default=[517])
    parser.add_argument("--method", choices=("advantage", "specialist"), default="advantage")
    args = parser.parse_args()
    work = args.work_dir.resolve()
    os.chdir(args.benchmark_root)
    loader, records = load_track("config/baseline_config_performance_cost.yaml")
    shared = None
    for seed in SEEDS:
        train, _ = adapt(loader, records, seed)
        shared = set(train) if shared is None else shared.intersection(train)
    dev = make_training_examples(loader, {k: v for k, v in train.items() if k in shared})
    # Preserve the same frozen encoder batching/cache as the export. Nothing
    # downstream, including the lexical vocabulary, fits on the full corpus.
    slug = DEFAULT_EMBEDDING_MODEL.replace("/", "_").replace("-", "_")
    cache = work / f"embeddings-{slug}-{DEFAULT_EMBEDDING_REVISION[:8]}.npz"
    index, vectors = load_or_build_embeddings((r.prompt for r in records), cache)
    del train, records
    vectors = embed_prompts([row.prompt for row in dev], index, vectors)
    print(f"Train intersection: {len(dev)} questions; fold seeds {args.fold_seed}")
    params, grids = presets(args.method)
    if args.method == "specialist":
        reference, reference_grids = presets("advantage")
        params["quality"] = reference["quality"]
        grids = {**grids, "quality": reference_grids["quality"]}
    else:
        params["ridge"] = RouterHyperparameters()
        grids = {**grids, "ridge": LEGACY_WEIGHTS}
    for name, hp in params.items():
        weights = parse_cost_weights(grids[name])
        scores = np.stack([evaluate(dev, vectors, loader, hp, weights, s) for s in args.fold_seed])
        for (key, _), values in zip(weights, scores.T, strict=True):
            print(f"{name}/{key}  {values.mean():.2%}  " + " ".join(f"{v:.2%}" for v in values))


if __name__ == "__main__":
    main()
