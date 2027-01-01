# LLMRouterBench Performance–Cost harness

This directory is the benchmark **evaluation harness**, not the router. It
connects the independently packaged evaluated router at
[`../../router/`](../../router/README.md) to LLMRouterBench's official data
loader, fixed seeds and decision export.

The boundary is intentional:

| Location | Owns |
| --- | --- |
| `router/daizong_router/` (`DaizongRouter`, distribution `daizong-router`) | Prompt features, capability/cost estimators, routing decision, hyperparameters, router tests |
| `benchmark/llmrouterbench/` | Official-data adapter, split/coverage checks, per-seed run orchestration, decision export, local results/analysis |

The router package imports no LLMRouterBench loader, scorer or evaluator. The
harness converts official records into router-native training questions and
converts held-out records into label-free `RoutingQuery` inputs. Production
DSH plugin bundles under `packages/` are unchanged and separate from both.

## Fixed benchmark inputs

| Item | Value |
| --- | --- |
| Track | Performance–Cost |
| Dataset config | `config/baseline_config_performance_cost.yaml` |
| Official benchmark commit | `811df08b1b37646064eeb8cb6acfd498bf99885a` |
| Release archive | `bench-release.tar.gz`, Hugging Face dataset revision `374c617392605287a451c308a6042e758a651f41` |
| Archive SHA-256 | `b79f8cde1a6f029c2efa663a3a3b6f7748defb22341fe59f328cebef6648c8f1` |
| Seeds | `42, 999, 2024, 2025, 3407` |
| Train / test ratio | `0.7 / 0.3` per seed, prompt-level, within each dataset |
| OOD datasets | none |

Target datasets: AIME (`hybrid`), LiveMathBench (`test`), GPQA (`test`), HLE
(`test`), LiveCodeBench (`test`), MMLU-Pro (`test_3000`), SWE-Bench
(`verified`), SimpleQA (`test`), τ²-Bench (`test`), ArenaHard (`test`).
The loader returns 161,520 records from 129 selected result files covering
12,448 distinct prompt groups and all 13 named candidate models. τ²-Bench has
12 available models per question (`gpt-5-chat` is absent); the adapter masks
that model out rather than fabricating availability, a score, or zero cost.

The downloaded release archive had root `bench-release/<dataset>/...` rather
than `results/bench/...`. Its `bench-release/` contents were placed directly
under `LLMRouterBench/results/bench/`; the official loader reads identity,
split, score and cost from each JSON record rather than directory names.

## Evaluated router configuration

The current runner supports three [method versions](../../router/README.md#method-versions).
Each writes a separate decision file and matching manifest under `results/`:

- **V3** · [`--method specialist`](#format-specialists) → `specialist.csv` (`expert`, `blend`).
- **V2** · [`--method advantage`](#relative-advantage-experiment) → `advantage.csv` (`quality`, `local`).
- **V1** · `--method ridge` (default) → `decisions.csv` (Ridge + neighbours).

The frozen configuration below and the [original run](#actual-local-run) refer
to V1. Use the [source tags](../../docs/roadmap.md#daizongrouter-method-history) to
inspect historical code; the V1 runner predates the `--method` option.

- Evaluated router: **DaizongRouter**, distribution `daizong-router==0.1.0`,
  module `daizong_router`.
- Encoder: `BAAI/bge-small-en-v1.5` revision
  `5c38ec7c405ec4b44b94cc5a9bb96e735b38267a`, normalized 384-dimensional
  CLS vectors, `max_seq_length=512`, frozen, CPU.
- Score Ridge `alpha=10`; log-cost Ridge `alpha=10`; neighbour `k=160`,
  softmax temperature `0.05`, neighbour blend weight `0.75`.
- Cost weights (`lambda`): `0, 0.3, 1, 3, 10, 30, 100, 300, 1000`.
- Configuration IDs: `lambda_0`, `lambda_0p3`, `lambda_1`, `lambda_3`,
  `lambda_10`, `lambda_30`, `lambda_100`, `lambda_300`, `lambda_1000`.

The harness fits a fresh router instance for each seed from that seed's
training split only. It calls `router.select` once per frozen cost weight on
the same fitted instance. No test score, label, cost, token count, candidate
answer or baseline statistic enters encoder training, router fitting or
routing. The encoder is not fine-tuned.

## Data adaptation and safeguards

- `modelroute_bench/adaptor.py` calls the official `BaselineDataLoader`,
  checks exact dataset/model whitelist coverage, and splits with
  `split_by_dataset_then_prompt(train_ratio=0.7)` before converting anything.
  Original record order, model IDs and integer indices are preserved.
- Prompt and question-key leakage checks reject overlap between train/test.
- `make_training_examples` produces benchmark-owned `TrainingExample` records;
  only these are converted into router-native `TrainingQuestion` objects for
  `router.fit`.
- `make_prediction_queries` strips every test-side score, cost and output and
  returns `PredictionQuery` objects carrying only prompt, original key and
  eligible model IDs. The harness converts those to router-native
  `RoutingQuery(prompt, candidates)`; labels are never forwarded.
- The router returns one model ID per query per configuration. The harness joins
  predictions to original `(dataset_id, split, record_index, prompt_sha256)`
  keys and re-reads the written CSV to reject missing, extra, duplicate,
  ineligible, or wrong-count decisions.

### Official-data index collisions

The release contains two indices with two distinct prompt strings each and
disjoint model sets:

- `arenahard/test/103`: Claude Sonnet 4 has one prompt; the other 12 models
  share another.
- `hle/test/1494`: GPT-5 has one prompt; the other 12 share another.

The official loader splits prompt groups independently. This harness retains
the original integer `index` and groups by
`(dataset_id, split, record_index, sha256(prompt))`; it never merges the
conflicting rows, renumbers them, or assigns zero to missing models.
`prompt_sha256` is exported as an auxiliary disambiguator without exposing
prompt text. Among exported test rows for these five splits, only
`arenahard/test/103` has both prompt groups in test.

## Reproduce

Paths assume `model-route` and `LLMRouterBench` are sibling directories inside
the workspace.

### 1. Fixed benchmark checkout and release

```bash
cd ..
git clone https://github.com/ynulihao/LLMRouterBench.git LLMRouterBench
cd LLMRouterBench
git checkout --detach 811df08b1b37646064eeb8cb6acfd498bf99885a
python -m pip install -r requirements.txt
curl -fL --retry 3 \
  https://huggingface.co/datasets/NPULH/LLMRouterBench/resolve/374c617392605287a451c308a6042e758a651f41/bench-release.tar.gz \
  -o bench-release.tar.gz
echo "b79f8cde1a6f029c2efa663a3a3b6f7748defb22341fe59f328cebef6648c8f1  bench-release.tar.gz" | shasum -a 256 -c -
tmp="$(mktemp -d)"
tar -xzf bench-release.tar.gz -C "$tmp"
mkdir -p results/bench
mv "$tmp/bench-release"/* results/bench/
rmdir "$tmp/bench-release" && rmdir "$tmp"
```

### 2. Isolated environment: official loader + evaluated router + harness pins

Python 3.11.9 was used. With `uv` (an ordinary virtualenv and pip are
equivalent):

```bash
uv venv --python 3.11 .venv
uv pip install --python .venv/bin/python -r requirements.txt
# Install the evaluated router from its own package directory.
uv pip install --python .venv/bin/python -r ../model-route/router/requirements.txt
uv pip install --python .venv/bin/python --no-deps -e ../model-route/router
# Remaining harness-only pins (PyYAML, loguru).
uv pip install --python .venv/bin/python -r ../model-route/benchmark/llmrouterbench/requirements-benchmark.txt
```

The embedding model is fetched on first use at the pinned revision; the
normal `HTTPS_PROXY` environment variable can be used if needed.

### 3. Train per seed and export held-out decisions

Run from this directory (`model-route/benchmark/llmrouterbench`). The router is
installed editable above; alternatively add `../../router` to
`PYTHONPATH`.

```bash
cd ../model-route/benchmark/llmrouterbench
PYTHONPATH=.:../../../LLMRouterBench ../../../LLMRouterBench/.venv/bin/python \
  -m modelroute_bench.run \
  --benchmark-root ../../../LLMRouterBench \
  --config config/baseline_config_performance_cost.yaml \
  --work-dir /tmp/model-route-llmrouterbench-work \
  --output results/decisions.csv \
  --train-ratio 0.7 \
  --seeds 42,999,2024,2025,3407 \
  --embedding-model BAAI/bge-small-en-v1.5 \
  --embedding-revision 5c38ec7c405ec4b44b94cc5a9bb96e735b38267a \
  --device cpu --max-length 512 \
  --score-alpha 10 --cost-alpha 10 \
  --knn-k 160 --knn-weight 0.75 --knn-temperature 0.05 \
  --cost-weights 0,0.3,1,3,10,30,100,300,1000
```

The runner writes `results/decisions.csv` atomically and a prompt-free
`results/decisions.manifest.json` with source revisions, collision coverage,
hyperparameters, configuration IDs and hashes.

Run the two independent test suites:

```bash
# Evaluated router only; needs no benchmark data.
PYTHONPATH=../../router ../../../LLMRouterBench/.venv/bin/python -m unittest discover -s ../../router/tests -v
# Harness adapter split/label-isolation smoke test.
PYTHONPATH=.:../../../LLMRouterBench ../../../LLMRouterBench/.venv/bin/python test_adaptor.py
```

## Output schema and scope

`results/decisions.csv` contains exactly one row per
`(seed, config, dataset, split, index, prompt_sha256)`:

```
seed,config,dataset,split,index,prompt_sha256,model
```

`model` is one of the 13 exact YAML IDs and only among models with a record
for that question. `prompt_sha256` is lowercase SHA-256 of the UTF-8 prompt,
the extra disambiguator for the two index collisions. The CSV contains no raw
prompts, answers, ground truth, scores, realized costs or credentials.

No leaderboard metrics are computed by the harness or claimed as official.
The optional `analysis/unofficial_estimate.py` is a post-hoc local estimate
over frozen decisions and public records; it does not modify the router,
decisions, ZIP or Issue draft. Official metrics are recomputed and verified by
the benchmark maintainers.

## Relative-advantage experiment

The default command above reproduces the Ridge + neighbours run. To evaluate
the [optional estimator](../../router/docs/Method.md) separately, start in
`benchmark/llmrouterbench` after the same setup:

```bash
B="$(cd ../../../LLMRouterBench && pwd)"
export PYTHONPATH=".:../../router:$B"
work=/tmp/model-route-llmrouterbench-work
"$B/.venv/bin/python" -m modelroute_bench.validate --benchmark-root "$B" --work-dir "$work"
"$B/.venv/bin/python" -m modelroute_bench.run --method advantage \
  --benchmark-root "$B" --work-dir "$work" --output results/advantage.csv
"$B/.venv/bin/python" analysis/unofficial_estimate.py --benchmark-root "$B" \
  --decisions results/advantage.csv --out results/advantage-estimate.json
```

`validate` uses only the intersection of the five **training** splits for
supervision and five-fold development scoring. The frozen encoder cache is
shared, but each fold refits the vocabulary, scaler, group counts and estimators.
`run` fits the two predeclared presets independently in each outer split, then
exports every cost weight in `ADVANTAGE_WEIGHTS`. The scorer verifies the CSV
digest against the adjacent manifest before looking up scores and costs.
Only compare configurations after averaging each across all five seeds.

## Format specialists

Use the same checkout and environment to compare the `expert` and `blend`
presets with the general `quality` estimator on repeated training folds.
The outer run exports only the two specialist presets in `SPECIALIST_WEIGHTS`;
the `advantage` files stay separate.

```bash
B="$(cd ../../../LLMRouterBench && pwd)"
export PYTHONPATH=".:../../router:$B"
work=/tmp/model-route-llmrouterbench-work
"$B/.venv/bin/python" -m modelroute_bench.validate --method specialist \
  --fold-seed 517 101 44 75 116 193 --benchmark-root "$B" --work-dir "$work"
"$B/.venv/bin/python" -m modelroute_bench.run --method specialist \
  --benchmark-root "$B" --work-dir "$work" --output results/specialist.csv
"$B/.venv/bin/python" analysis/unofficial_estimate.py --benchmark-root "$B" \
  --decisions results/specialist.csv --out results/specialist-estimate.json
```

For a budget comparison, filter each report's `configurations` by mean `cost`
at or below the same cap, then maximize `avg_acc` among those points. This is
an observed operating point, not a guarantee on individual runs. See the
[method notes](../../router/docs/Method.md) for the comparison and limitations.

## Actual local run

- 168,210 rows = 5 seeds × 9 configurations × 3,738 held-out prompt groups per
  seed. All 45 equal-sized seed/configuration groups were re-read and checked.
- `results/decisions.csv` SHA-256:
  `b8d5ee1abbcf0443bc08c8ce4fdc72409d78c676d3a3cefbade212ee6a53b15d`.
- After extracting the router into its own package, a clean rerun from fresh
  CPU embeddings reproduced the frozen decisions byte-for-byte. The router
  uses the persisted float16 vector representation for both a fresh encode and
  a cache load, avoiding float32 accumulation drift at near-tie decisions;
  the original encode time was 234.03 seconds on CPU.

## Revision and packaging note

The public `main` history contains the DSH compatibility work at
`45e4e3503dec56616882d6b2a2d6b244283f84fe`, the evaluated DaizongRouter
package at `da11ef294cd40eea343e88d9e4cd20db025a35e0` under
[`router/`](https://github.com/ochprince/model-route/tree/da11ef294cd40eea343e88d9e4cd20db025a35e0/router),
and this harness at `6c8bcbae259d6b6bed4400c8da46914d5cf88c5c` under
[`benchmark/llmrouterbench/`](https://github.com/ochprince/model-route/tree/6c8bcbae259d6b6bed4400c8da46914d5cf88c5c/benchmark/llmrouterbench).
The local submission archive still bundles the evaluated router and harness
under `code/` so an external download carries the exact runnable source.
