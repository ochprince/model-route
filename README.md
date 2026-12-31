<div align="center">

# ModelRoute

**Every turn, on the cheapest model that can do it.**

Smart model routing for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness):
each request pays for one cheap judgment and then runs on `haiku` / `sonnet` / `opus` as that
judgment decided.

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

**1. Clone**

```bash
git clone https://github.com/ochprince/model-route.git
cd model-route
```

**2. Install the bundles** — ask the Harness agent, or install each from the plugin manager:

> Install these three bundles:
> `/absolute/path/model-route/packages/dsh-llm-model-route` (gateway, required)
> `/absolute/path/model-route/packages/dsh-client-ui-model-route` (settings panel, optional)
> `/absolute/path/model-route/packages/dsh-model-route-monitor` (cost monitor, optional)

**3. Add it to the profile patch** (`$DSH_HOME/profiles/<profile>/cordis.patch.yml`):

```yaml
- id: llm-model-route
  name: "@jiangshilong/dsh-llm-model-route"
  config:
    tiers:
      opus:   { provider: my-provider, model: strong-model }
      sonnet: { provider: my-provider, model: mid-model }
      haiku:  { provider: my-provider, model: cheap-model }
    enableRouter: jev
    router:
      jev:
        baseURL: https://api.typesafe.ai/v1   # judge endpoint
        model: jev-latest
```

`provider` names a route already configured on the Models page — no need to redeclare endpoints,
keys or protocols.

**4. Point the default model at it**

```yaml
- id: agent-default-model
  name: "@deepseek-ai/dsh-agent-default-model"
  config:
    provider: model-route
    model: auto
```

Restart Harness. New sessions start on `auto`, and the model picker gains a **ModelRoute** entry.

> No judge key yet? Leave `baseURL` empty: every turn runs on `fallbackTier`, and enabling
> judgment later needs no other change.

## Behaviour

| Situation | Result |
| --- | --- |
| New user message | judged once |
| Tool continuations in the same turn | the frozen decision; no judgment |
| Compacted / rebuilt history | judged again (the old decision's context is gone) |
| Delegated task (`route_tier`) | judged on the task itself |
| Judge endpoint failure | `fallbackTier`; the request still completes |
| An explicit `opus`/`sonnet`/`haiku` | bypasses judgment |

With the panel installed, the ModelRoute card on the Models page edits tiers, the judge endpoint
and the API key. With the monitor installed, the right sidebar shows spend per tier, savings
against an all-opus baseline, and recent decisions. What the judge is given and how it decides:
[`docs/judge-prompt.md`](docs/judge-prompt.md).

## Configuration

| Field | Default | Meaning |
| --- | --- | --- |
| `tiers` | — | the three tiers → provider + model; optional ordered `fallbacks` |
| `enableRouter` | `jev` | judge family: `jev` or `startlux` |
| `router.<family>` | — | judge endpoint (`baseURL`, `model`, optional `proxy`), or a registered `provider` route used as the judge |
| `fallbackTier` | `sonnet` | tier used when the judge is unavailable |
| `auxiliary` | compaction/title → `haiku` | auxiliary calls skip judgment |
| `cache.turnFreeze` | `true` | one model per turn; `false` judges every request |
| `delegate.toolName` | `route_tier` | name of the delegation judgment tool |
| `log.enabled` | `false` | append every decision to `$DSH_HOME/logs/model-route.jsonl` |

Full field reference (judge proxy, timeouts, context budget, `cache`, `delegate`, `log`):
[`packages/dsh-llm-model-route/README.md`](packages/dsh-llm-model-route/README.md).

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

**Can I use it without the panel and monitor?**
Yes. The gateway alone is enough; configuration is plain YAML.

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

## Documentation

- [Judge prompt](docs/judge-prompt.md) — what the judge receives, how it decides, what it returns
- [Design notes](docs/design-notes.md) — the trade-offs and the measurements behind them

## License

Apache-2.0, see [LICENSE](LICENSE).
