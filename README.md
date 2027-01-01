<div align="center">

<img src="packages/dsh-model-route/assets/logo.svg" width="96" height="96" alt="ModelRoute logo">

# ModelRoute

**Every turn, on the cheapest model that can do it.**

Smart model routing and cost monitoring for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness):
each request pays for one cheap judgment and then runs on `haiku` / `sonnet` / `opus` as that
judgment decided. It is one bundle, one Host row, and one settings card.

[Quick start](#quick-start) · [Configuration](#configuration) · [Behaviour](#behaviour) · [中文](README.zh.md)

</div>

---

## What it does

ModelRoute registers **one** provider route with a single model, `auto`:

```
your request ─► judge model (~1s) ─► haiku | sonnet | opus ─► the model you mapped to that tier
```

- You own the tiers: each one points at a provider route and model already configured in Harness.
- One model per turn: tool continuations reuse the decision, so the upstream prefix cache stays warm.
- Judgment happens in exactly three places: **a new user turn**, **a rebuilt (compacted) history**,
  and **delegation**. Nowhere else.
- The verdict is final — no hidden escalation floor, no confidence gate. If the judge endpoint is
  unavailable the turn runs on `fallbackTier` (default `sonnet`) rather than failing.

## Quick start

**1. Install one bundle** from **Plugins → Add plugin**:

- npm (recommended): `@ochprince/dsh-model-route`
- Git fallback (no publish step needed): `github:ochprince/model-route#path:packages/dsh-model-route`
- local checkout (development only): an absolute path to `packages/dsh-model-route`

**2. Map the three tiers** in **Settings → Models → ModelRoute**. Click **Edit**, pick any provider and model
already configured in Harness, fill the judge endpoint and API key, and press **Apply**. Provider
names refer to existing Models-page routes — endpoints, keys and protocols stay there.

**Test** sends real requests to the judge and each configured primary model using the current draft. Results appear separately. Provider charges may apply.

**3. Point the default model** (or one session) at provider `model-route`, model `auto`.

No `cordis.patch.yml` edit is needed. Prices follow the bundled catalog by default.
Select **Manual** below the tiers to override them. The **ModelRoute cost** tab in the right
sidebar shows spend, savings and recent decisions.

## Behaviour

| Situation | Result |
| --- | --- |
| New user message | judged once |
| Tool continuations in the same turn | the frozen decision; no judgment |
| Compacted / rebuilt history | judged again (the old decision's context is gone) |
| Delegated task (`route_tier`) | judged on the task itself |
| Judge endpoint failure | `fallbackTier`; the request still completes |
| An explicit `opus`/`sonnet`/`haiku` | bypasses judgment |

The Models-page ModelRoute card edits tiers, the judge endpoint, the API key and prices.
The right sidebar shows spend per tier, savings against an all-opus
baseline, and recent decisions. What the judge is given and how it decides:
[`docs/judge-prompt.md`](docs/judge-prompt.md).

## Configuration

| Where | What |
| --- | --- |
| **Settings → Models → ModelRoute** | Judge, credentials, proxy, tier mappings and automatic or manual prices |
| `cordis.patch.yml` (optional) | advanced defaults only: failover, judge timeouts/budget, auxiliary tiers, delegation, cache, access log |

Everything that a normal install needs has a working default. The complete field reference is in
[`packages/dsh-model-route/README.md`](packages/dsh-model-route/README.md#advanced-configuration-optional).

## Delegation routing

Before handing a task to a subagent, the main agent can ask which tier it needs:

```
route_tier(task="refactor the scheduler", context="crates/scheduler only, keep the public API")
→ { tier: "opus", provider: "aiapi", model: "glm-5.3", alternatives: [...], usage_hint: "…" }
```

The returned `provider` / `model` can be passed straight to a `subagent` tool that supports model
selection. It judges the task, not the size of the current conversation.

## Requirements

- DeepSeek Harness (desktop or web) with an editable profile
- provider routes for the three tiers (endpoints, keys, protocols and model discovery stay on the Models page)
- a judge endpoint: TypeSafe System One (`jev`), StartLux (`startlux`), or any OpenAI/Anthropic-compatible chat route

## FAQ

**Does it break prompt caching?**
No. One model per turn, and tool continuations reuse the decision. A compacted history already
lost its cache, which is why that case is judged again.

**Will it downgrade work that needed a strong model?**
It judges the request, not the conversation's length, and the prompt states that continuing
earlier work is not evidence of difficulty. If it does misjudge, the cost is one retry — still
cheaper than running every turn on opus.

**Is a config-file edit ever required?**
No. Installation, model mapping, judge credentials and prices are all editable in the plugin UI.
The YAML fields remain for advanced deployments and keep their defaults otherwise.

**Is JEV required?**
No. Judgment is pluggable: JEV, StartLux, or any chat model reached through a registered provider
route.

## DaizongRouter method history

[DaizongRouter](router/README.md) is a trainable Python router, separate from the
Harness gateway above. The tags below identify algorithm snapshots, not package
releases or submission archives. The current [benchmark runner](benchmark/llmrouterbench/README.md)
can reproduce all three methods.

- **V3 · Format specialists** — `daizong-method-v3` (`2be0d34`). Blend the V2
  estimate with character, full-context code and dialogue features to capture
  signals the general estimator misses. [Specialist report](benchmark/llmrouterbench/analysis/specialist-estimate.json)
- **V2 · Relative advantage** — `daizong-method-v2` (`e3afb15`). Subtract each
  question's mean score so the router learns which model has an edge within
  a prompt format. [Advantage report](benchmark/llmrouterbench/analysis/advantage-estimate.json)
- **V1 · Ridge + neighbours** — `daizong-method-v1` (`890ea01`). Predict each
  model's score and cost from the prompt and similar training questions.
  This is the default. [Baseline report](benchmark/llmrouterbench/analysis/unofficial-estimate.md)

Use `--method specialist`, `--method advantage` or `--method ridge` in the
current runner. The [method notes](router/docs/Method.md) compare the unofficial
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

## Documentation

- [Judge prompt](docs/judge-prompt.md) — what the judge receives, how it decides, what it returns
- [Design notes](docs/design-notes.md) — the trade-offs and the measurements behind them

## License

Apache-2.0, see [LICENSE](LICENSE).
