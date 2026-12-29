# Unofficial local Performance–Cost estimate

> **Not an official leaderboard score.** This is a post-hoc local estimate from
> the already frozen `results/decisions.csv` and the public test records
> described by the official release archive. It does not change the router,
> decisions, `submission.zip`, or `issue.md`. LLMRouterBench maintainers must
> recompute any official result.

## Headline (five-seed averaged definitions from arXiv:2601.07206 §3.4)

| Field | Local estimate |
| --- | ---: |
| Best-config AvgAcc (macro over 10 datasets) | **68.64%** (`lambda_0p3`) |
| Best-config total inference cost | **$117.81** |
| Best Single | GPT-5: AvgAcc **65.96%**, cost **$125.60** |
| PerfGain = AvgAcc(best config)/AvgAcc(Best Single) − 1 | **+4.07%** |
| CostSave = 1 − Cost(least-cost config with AvgAcc ≥ Best Single)/Cost(Best Single) | **+26.87%** (`lambda_1`, $91.86) |
| ParetoDist, S = our 9 configs + 13 single models | **0.0075** (local, optimistic) |
| Same distance to a frontier made only of single models (sensitivity) | **0.1927** |

The paper's `ParetoDist` is defined over all routing-method configurations and
single models. Other methods' configuration coordinates are not available in
this checkout, so `0.0075` is a **self-inclusive local frontier estimate**, not
the leaderboard's global value. `0.1927` is only a stricter sensitivity check
against single models; neither is the official ParetoDist.

## All nine configurations (five-seed averages)

`AvgAcc` is the macro average over ten datasets; cost is the mean of each
seed's total held-out USD cost. Each seed has its own fresh fitted router.

| Config | λ | AvgAcc | Cost | ParetoDist self-inclusive | Distance to single-model frontier only |
| --- | ---: | ---: | ---: | ---: | ---: |
| `lambda_0` | 0 | 68.62% | $132.84 | 0.0674 | 0.1832 |
| `lambda_0p3` | 0.3 | **68.64%** | $117.81 | 0.0000 | 0.1886 |
| `lambda_1` | 1 | 67.70% | $91.86 | 0.0000 | 0.3443 |
| `lambda_3` | 3 | 62.86% | $47.91 | 0.0000 | 0.3297 |
| `lambda_10` | 10 | 57.48% | $9.10 | 0.0000 | 0.1000 |
| `lambda_30` | 30 | 56.63% | $5.34 | 0.0000 | 0.0550 |
| `lambda_100` | 100 | 53.44% | $4.04 | 0.0000 | 0.1321 |
| `lambda_300` | 300 | 49.04% | $3.70 | 0.0000 | 0.2316 |
| `lambda_1000` | 1000 | 47.73% | $3.62 | 0.0000 | 0.1696 |

Eight of nine configs are nondominated on the local S frontier; only
`lambda_0` is dominated locally (by `lambda_0p3`). The local frontier also
contains the single model `qwen3-235b-a22b-thinking-2507`. The reported
CostSave uses `lambda_1`, the cheapest of three configs (`lambda_0`,
`lambda_0p3`, `lambda_1`) whose five-seed AvgAcc is at least Best Single's.

## Single-model sanity references (five-seed averages)

| Model | AvgAcc | Cost | Datasets |
| --- | ---: | ---: | ---: |
| `gpt-5` | 65.96% | $125.60 | 10 |
| `gemini-2.5-pro` | 60.80% | $229.89 | 10 |
| `deepseek-r1-0528` | 57.86% | $59.60 | 10 |
| `qwen3-235b-a22b-thinking-2507` | 57.65% | $36.43 | 10 |
| `qwen3-235b-a22b-2507` | 55.74% | $6.93 | 10 |
| `glm-4.6` | 55.61% | $62.90 | 10 |
| `kimi-k2-0905` | 54.59% | $14.37 | 10 |
| `deepseek-v3.1-terminus` | 53.11% | $9.05 | 10 |
| `gpt-5-chat` | 52.47% | $18.04 | 9 (no τ²-Bench records) |
| `gemini-2.5-flash` | 47.84% | $32.88 | 10 |
| `claude-sonnet-4` | 47.27% | $70.56 | 10 |
| `intern-s1` | 44.57% | $14.02 | 10 |
| `deepseek-v3-0324` | 44.41% | $5.00 | 10 |

Best Single is selected among single models covering all ten datasets, using
five-seed average macro accuracy. `gpt-5-chat` is listed for completeness; it
lacks τ²-Bench tool-use records.

## Best config per-dataset accuracy (`lambda_0p3`)

| Dataset | AvgAcc |
| --- | ---: |
| AIME | 88.89% |
| LiveMathBench | 80.00% |
| GPQA | 85.33% |
| HLE | 25.83% |
| LiveCodeBench | 85.24% |
| MMLU-Pro | 86.93% |
| SWE-Bench | 30.93% |
| SimpleQA | 58.58% |
| τ²-Bench | 70.24% |
| ArenaHard | 74.42% |

## Method and limitations

- Joined frozen decisions to official records by
  `(seed, config, dataset, split, original index, sha256(prompt))`, including
  the disclosed explicit prompt-hash disambiguator for collisions.
- Loaded all 161,520 official records; 10,365 distinct prompt groups appear in
  held-out subsets across the five seeds. Per-seed held-out record counts are
  48,497 / 48,497 / 48,509 / 48,486 / 48,510, matching the run manifest.
- For each seed and config, dataset accuracy is the mean selected-record score;
  AvgAcc is the unweighted mean of the ten dataset averages. Cost is the sum of
  selected-record USD cost. Reported values average those per-seed quantities
  over five seeds.
- The paper does not publish the leaderboard's aggregation code in the pinned
  repository. The estimate therefore follows §3.4 of arXiv:2601.07206 and
  uses min-max normalization across the locally available point set for L1
  Pareto distance. Official maintainers may use additional methods in the
  global frontier or implementation details not present here.
- This is still the disclosed offline local-judge surrogate, not the original
  external-LLM ModelRoute judge.

## Reproduce this estimate

From the benchmark checkout's virtual environment (the existing `.venv` has
the official loader dependencies):

```bash
cd LLMRouterBench
.venv/bin/python ../model-route/benchmark/llmrouterbench/analysis/unofficial_estimate.py
```

The script reads `../../results/decisions.csv` relative to this analysis
directory's repository layout and writes `/tmp/unofficial_estimate.json`.
