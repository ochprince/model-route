"""Unofficial post-hoc estimate of LLMRouterBench Performance-Cost metrics.

Reads the frozen decisions and public test records only. Does not modify the
submission package or refit any router. Metric definitions follow arXiv:2601.07206 §3.4:
macro AvgAcc over datasets; total inference cost; best single by AvgAcc;
PerfGain, CostSave, and min-max normalized L1 Pareto distance (estimated here
against the locally available frontier).
"""
from __future__ import annotations

import csv
import hashlib
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
BENCH = REPO / 'LLMRouterBench'
INTEG = REPO / 'model-route' / 'benchmark' / 'llmrouterbench'
sys.path.insert(0, str(BENCH))
from baselines.data_loader import BaselineDataLoader  # noqa: E402

CONFIG_PATH = BENCH / 'config' / 'baseline_config_performance_cost.yaml'
DECISIONS = INTEG / 'results' / 'decisions.csv'
OUT = Path('/tmp/unofficial_estimate.json')


def digest(text: str) -> str:
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def mean(xs):
    xs = list(xs)
    return sum(xs) / len(xs) if xs else math.nan


def pareto(points):
    """points: list of dicts with id, acc, cost. Returns nondominated ids."""
    frontier = []
    for p in points:
        dominated = any(
            q['acc'] >= p['acc'] and q['cost'] <= p['cost']
            and (q['acc'] > p['acc'] or q['cost'] < p['cost'])
            for q in points
        )
        if not dominated:
            frontier.append(p['id'])
    return frontier


def pareto_distance(configs, single_models, minmax_points):
    all_points = configs + single_models
    front_ids = set(pareto(minmax_points))
    front = [p for p in minmax_points if p['id'] in front_ids]
    lo_a, hi_a = min(p['acc'] for p in all_points), max(p['acc'] for p in all_points)
    lo_c, hi_c = min(p['cost'] for p in all_points), max(p['cost'] for p in all_points)
    def norm(p):
        return ((p['acc'] - lo_a) / (hi_a - lo_a), (p['cost'] - lo_c) / (hi_c - lo_c))
    nf = [norm(p) for p in front]
    per = {}
    for p in configs:
        a, c = norm(p)
        per[p['id']] = min(abs(a - fa) + abs(c - fc) for fa, fc in nf)
    return mean(per.values()), per, sorted(front_ids), (lo_a, hi_a, lo_c, hi_c)


# Read frozen decisions.
decision_rows = list(csv.DictReader(DECISIONS.open(newline='', encoding='utf-8')))
seeds = [42, 999, 2024, 2025, 3407]
configs = ['lambda_0', 'lambda_0p3', 'lambda_1', 'lambda_3', 'lambda_10', 'lambda_30', 'lambda_100', 'lambda_300', 'lambda_1000']
decisions = defaultdict(dict)  # (seed, config) -> qkey -> model
seed_queries = defaultdict(set)
for row in decision_rows:
    seed = int(row['seed'])
    key = (row['dataset'], row['split'], int(row['index']), row['prompt_sha256'])
    decisions[(seed, row['config'])][key] = row['model']
    seed_queries[seed].add(key)
assert set(seed_queries) == set(seeds)
assert all(len(seed_queries[s]) == 3738 for s in seeds)

# Load official records and retain only held-out questions appearing in any seed.
loader = BaselineDataLoader(config_path=str(CONFIG_PATH))
datasets = list(loader.filters['datasets'])
models = list(loader.filters['models'])
needed = set().union(*(seed_queries[s] for s in seeds))
records_by_q = defaultdict(dict)  # qkey -> model -> (score,cost)
loaded_records = 0
for record in loader.load_records_iter():
    loaded_records += 1
    qkey = (record.dataset_id, record.split, int(record.record_index), digest(record.prompt))
    if qkey in needed:
        by = records_by_q[qkey]
        if record.model_name in by:
            raise RuntimeError(f'duplicate record for {qkey} {record.model_name}')
        by[record.model_name] = (float(record.score), float(record.cost))
assert loaded_records == 161520
print('official records seen', loaded_records, 'heldout unique questions across seeds', len(needed), flush=True)

# Per-seed metrics for routed configurations and single-model baselines.
config_seed = defaultdict(dict)
model_seed = defaultdict(dict)
seed_record_counts = {}
for seed in seeds:
    qkeys = sorted(seed_queries[seed])
    expected_records = sum(len(records_by_q[q]) for q in qkeys)
    seed_record_counts[seed] = expected_records

    for config in configs:
        chosen = decisions[(seed, config)]
        assert set(chosen) == set(qkeys)
        ds_scores = defaultdict(list)
        cost = 0.0
        for q in qkeys:
            model = chosen[q]
            if model not in records_by_q[q]:
                raise RuntimeError(f'ineligible selection {seed}/{config}/{q}/{model}')
            score, c = records_by_q[q][model]
            ds_scores[q[0]].append(score)
            cost += c
        per_ds = {ds: mean(ds_scores[ds]) for ds in datasets}
        assert all(ds_scores[ds] for ds in datasets)
        config_seed[config][seed] = {
            'avg_acc': mean(per_ds.values()),
            'cost': cost,
            'per_dataset': per_ds,
        }

    for model in models:
        ds_scores = defaultdict(list)
        cost = 0.0
        for q in qkeys:
            values = records_by_q[q].get(model)
            if values is None:
                continue
            score, c = values
            ds_scores[q[0]].append(score)
            cost += c
        per_ds = {ds: mean(v) for ds, v in ds_scores.items()}
        model_seed[model][seed] = {
            'avg_acc': mean(per_ds.values()),
            'cost': cost,
            'datasets_present': len(per_ds),
            'per_dataset': per_ds,
        }

print('seed record counts', seed_record_counts, flush=True)

config_global = {}
for config in configs:
    per_ds = {ds: mean(config_seed[config][s]['per_dataset'][ds] for s in seeds) for ds in datasets}
    config_global[config] = {
        'avg_acc': mean(config_seed[config][s]['avg_acc'] for s in seeds),
        'cost': mean(config_seed[config][s]['cost'] for s in seeds),
        'per_dataset': per_ds,
        'per_seed': {str(s): config_seed[config][s] for s in seeds},
    }
model_global = {}
for model in models:
    per_ds = {}
    for ds in datasets:
        values = [model_seed[model][s]['per_dataset'][ds] for s in seeds if ds in model_seed[model][s]['per_dataset']]
        if values:
            per_ds[ds] = mean(values)
    # Paper's models cover all datasets except GPT-5-Chat on tau2 (no tool calling).
    # Mean over datasets where the model produced records; coverage recorded.
    model_global[model] = {
        'avg_acc': mean(per_ds.values()),
        'cost': mean(model_seed[model][s]['cost'] for s in seeds),
        'datasets_present': len(per_ds),
        'per_dataset': per_ds,
    }

full_models = [m for m in models if model_global[m]['datasets_present'] == len(datasets)]
best_model = max(full_models, key=lambda m: (model_global[m]['avg_acc'], -model_global[m]['cost']))
best_acc = model_global[best_model]['avg_acc']
best_cost = model_global[best_model]['cost']

# Paper §3.4 Performance-Cost definitions.
max_acc = max(config_global.values(), key=lambda v: v['avg_acc'])['avg_acc']
best_acc_configs = [c for c in configs if abs(config_global[c]['avg_acc'] - max_acc) < 1e-15]
best_config = min(best_acc_configs, key=lambda c: config_global[c]['cost'])
perf_gain = max_acc / best_acc - 1.0 if best_acc > 0 else math.nan
eligible = [c for c in configs if config_global[c]['avg_acc'] >= best_acc - 1e-12]
if eligible:
    cost_save_config = min(eligible, key=lambda c: config_global[c]['cost'])
    cost_save = 1.0 - config_global[cost_save_config]['cost'] / best_cost
else:
    cost_save_config = None
    cost_save = None

configs_pts = [{'id': c, 'acc': config_global[c]['avg_acc'], 'cost': config_global[c]['cost']} for c in configs]
models_pts = [{'id': 'single:' + m, 'acc': model_global[m]['avg_acc'], 'cost': model_global[m]['cost']} for m in full_models]
# Local estimate matching paper S = method configs + single models (available here).
pd_self, pd_self_per, frontier_self, norm_self = pareto_distance(configs_pts, models_pts, configs_pts + models_pts)
# Sensitivity: distance to frontier made only from the 13 single-model points.
pd_models, pd_models_per, frontier_models, norm_models = pareto_distance(configs_pts, [], models_pts)

result = {
    'status': 'UNOFFICIAL LOCAL ESTIMATE — not computed by LLMRouterBench maintainers',
    'definitions_source': 'arXiv:2601.07206 §3.4 (extracted definitions)',
    'methodology': {
        'avg_acc': 'macro average across 10 datasets of mean selected-record score, then mean across 5 seeds',
        'cost': 'mean across 5 seeds of summed selected-record USD cost on that seed test split',
        'best_single': 'single model with highest five-seed macro AvgAcc across datasets; models covering all 10 datasets',
        'perf_gain': 'AvgAcc(best config)/AvgAcc(Best Single)-1',
        'cost_save': '1-Cost(least-cost config with AvgAcc>=AvgAcc(Best Single))/Cost(Best Single)',
        'pareto_distance': 'mean over 9 seed-averaged configs of min L1 distance in min-max normalized (AvgAcc, cost) coordinates to locally constructed frontier',
        'pareto_self_inclusive': 'S = our 9 configs + 13 single models (paper-style method-specific available S)',
        'pareto_single_only_sensitivity': 'frontier constructed from 13 single models only, for sensitivity only',
    },
    'source_records_loaded': loaded_records,
    'heldout_unique_prompt_groups_across_seeds': len(needed),
    'seed_record_counts': seed_record_counts,
    'configurations': config_global,
    'single_models': model_global,
    'best_single': {'model': best_model, 'avg_acc': best_acc, 'cost': best_cost},
    'perf_gain': perf_gain,
    'perf_gain_config': best_config,
    'cost_save': cost_save,
    'cost_save_config': cost_save_config,
    'eligible_for_cost_save': eligible,
    'pareto_self_inclusive': {'mean': pd_self, 'per_config': pd_self_per, 'frontier': frontier_self, 'normalization': norm_self},
    'pareto_single_only_sensitivity': {'mean': pd_models, 'per_config': pd_models_per, 'frontier': frontier_models, 'normalization': norm_models},
}
OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('\n=== UNOFFICIAL LOCAL ESTIMATE ===')
print(f"Best Single: {best_model}  AvgAcc={best_acc*100:.2f}%  Cost=${best_cost:.2f}")
print(f"Best router config: {best_config}  AvgAcc={max_acc*100:.2f}%  Cost=${config_global[best_config]['cost']:.2f}")
print(f"PerfGain: {perf_gain*100:+.2f}%")
if cost_save is None:
    print('CostSave: N/A (no configuration has AvgAcc >= Best Single)')
else:
    print(f"CostSave: {cost_save*100:+.2f}% using {cost_save_config} (cost=${config_global[cost_save_config]['cost']:.2f})")
print(f"ParetoDist self-inclusive estimate: {pd_self:.4f}; frontier={frontier_self}")
print(f"ParetoDist single-model-only sensitivity: {pd_models:.4f}; frontier={frontier_models}")
print('\nConfigurations (five-seed averages):')
for c in configs:
    v = config_global[c]
    print(f"  {c:13s} AvgAcc={v['avg_acc']*100:6.2f}%  Cost=${v['cost']:8.2f}  ParetoDist_self={pd_self_per[c]:.4f}  single-only={pd_models_per[c]:.4f}")
print('\nSingle models (five-seed averages):')
for m in models:
    v = model_global[m]
    print(f"  {m:33s} AvgAcc={v['avg_acc']*100:6.2f}%  Cost=${v['cost']:8.2f}  datasets={v['datasets_present']}")
print('\nBest-config per-dataset accuracy:')
for ds in datasets:
    print(f"  {ds:16s} {config_global[best_config]['per_dataset'][ds]*100:6.2f}%")
print('\nWrote', OUT)
