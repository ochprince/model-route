## DaizongRouter method history

[DaizongRouter](../router/README.md) is a trainable Python router, separate from the
Harness gateway. The tags below identify algorithm snapshots, not package
releases or submission archives. The current
[benchmark runner](../benchmark/llmrouterbench/README.md) can reproduce all three methods.

- **V3 · Format specialists** — `daizong-method-v3` (`2be0d34`). Blend the V2
  estimate with character, full-context code and dialogue features to capture
  signals the general estimator misses. [Specialist report](../benchmark/llmrouterbench/analysis/specialist-estimate.json)
- **V2 · Relative advantage** — `daizong-method-v2` (`e3afb15`). Subtract each
  question's mean score so the router learns which model has an edge within
  a prompt format. [Advantage report](../benchmark/llmrouterbench/analysis/advantage-estimate.json)
- **V1 · Ridge + neighbours** — `daizong-method-v1` (`890ea01`). Predict each
  model's score and cost from the prompt and similar training questions.
  This is the default. [Baseline report](../benchmark/llmrouterbench/analysis/unofficial-estimate.md)

Use `--method specialist`, `--method advantage` or `--method ridge` in the
current runner. The [method notes](../router/docs/Method.md) compare the unofficial
five-seed results at a common budget and distinguish peak accuracy from cost savings.

## Roadmap

The following work is planned. ModelRoute currently routes through three fixed
tiers, and DaizongRouter runs separately.

- **V4 Universal (priority).** Combine prompt features with model capability
  profiles and observed performance. Use a bundled catalog and aliases for
  models absent from training. For unknown models, offer manual profiles,
  optional local calibration and an explicit fallback.
- **Offline routing in ModelRoute.** Offer DaizongRouter alongside JEV and
  StartLux. Bundle a quantized encoder, trained weights and the catalog so
  routing needs neither Python nor a judge API key. Let users configure a
  variable list of provider/model pairs instead of mapping every model to
  `haiku`, `sonnet` or `opus`. Preserve existing tier configurations, turn
  freezing, re-evaluation after compaction, delegation and failover.
- **V4 Benchmark.** Keep a separate single-call track for fixed model pools.
  Compare accuracy at the same budget and cost at the same quality threshold.

The integration is feasible in stages: first support known models locally,
then validate generalization to unseen models, families and newer releases.
Test changing candidate pools and real agent sessions, measure CPU latency and
memory, and build capability profiles independently of held-out results.
Fixed-pool scores alone cannot establish performance on unseen models.
