<div align="center">

<img src="packages/dsh-model-route/assets/logo.svg" width="96" height="96" alt="ModelRoute logo">

# ModelRoute

**Every turn, on the cheapest model that can do it.**

Per-turn model routing and live cost monitoring for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). One bundle, one settings card, no config files.

[![npm version](https://img.shields.io/npm/v/@ochprince/dsh-model-route?label=npm%20version&color=3b82f6)](https://www.npmjs.com/package/@ochprince/dsh-model-route)
[![npm downloads](https://img.shields.io/npm/dm/@ochprince/dsh-model-route?label=npm%20downloads&color=3b82f6)](https://www.npmjs.com/package/@ochprince/dsh-model-route)
[![license](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-0.4.x-4b6bfb.svg)](https://github.com/deepseek-ai/deepseek-harness)

[Quick start](#quick-start) · [Cost dashboard](#see-what-you-saved) · [How it works](#how-it-works) · [中文](README.zh.md)

<img src="packages/dsh-model-route/docs/assets/hero-en.webp" width="100%" alt="ModelRoute overview: per-turn routing with a live cost dashboard (illustrative demo data)">

</div>

---

## Why ModelRoute

- **The right tier for every turn.** A lightweight judge chooses `haiku`, `sonnet` or `opus` for each new user turn, so routine work stays on cheap models and hard work reaches strong ones.
- **Savings you can see.** The right-sidebar **ModelRoute cost** tab shows actual cost, the all-Opus baseline, savings, usage by tier and by session, and the decisions behind them.
- **Prompt caching stays useful.** Tool continuations reuse the turn's decision. One model per turn keeps the upstream prefix cache warm.
- **No extra gateway to run.** ModelRoute registers one provider route inside Harness and dispatches to the provider routes you already configured. Provider endpoints, keys and protocols stay in Models.
- **One bundle, configured in the UI.** Tier mappings, the judge endpoint and API key, and prices live in the plugin UI. No `cordis.patch.yml` edit is required.

## See what you saved

The **ModelRoute cost** tab turns routing into a number you can inspect — actual spend, what the same tokens would cost on your Opus tier, and where the difference comes from.

<p align="center">
  <img src="docs/assets/monitor-demo-en.gif" width="360" alt="Animated ModelRoute cost dashboard: demo requests arrive and actual cost, savings and tier usage update live">
</p>

<p align="center"><sub>Demo animation with illustrative data. <a href="packages/dsh-model-route/docs/assets/monitor-en-light.webp">Static light screenshot</a> · <a href="packages/dsh-model-route/docs/assets/monitor-en-dark.webp">Dark mode</a>.</sub></p>

- **Actual cost vs all-Opus baseline**, with the savings amount and rate for the selected time window.
- **Breakdown by tier and session**: tier rows show requests, token usage, cost share and savings rate; session rows show calls, actual cost and saved amount. Sort sessions by time, cost, savings or calls; activity lists load ten items at a time.
- **Recent decisions**: the tier chosen, judge confidence and reason, and delegation judgments from `route_tier`.
- **Automatic or manual prices**: automatic mode matches tier models against the bundled catalog; manual prices override it in the same settings card.
- **Local and read-only**: the dashboard polls the local Host process and never sends telemetry.

```text
call cost = input/1M × input price + output/1M × output price
          + cacheRead/1M × cache-read price + cacheWrite/1M × input price
savings   = all-Opus baseline − actual cost
```

Only requests with both an actual tier price and an Opus price count toward savings; unpriced tiers still show their token usage. See the [cost model](packages/dsh-model-route/README.md#cost-model) for details.

## Quick start

**1. Install one bundle** from **Plugins → Add plugin**:

- npm (recommended): `@ochprince/dsh-model-route`
- Git fallback (no publish step): `github:ochprince/model-route#path:packages/dsh-model-route`
- local checkout (development only): an absolute path to `packages/dsh-model-route`

**2. Map the three tiers** in **Settings → Models → ModelRoute**. Click **Edit**, choose any provider and model already configured in Harness, fill in the judge endpoint and API key, and press **Apply**. Provider names refer to existing Models-page routes — endpoints, keys and protocols stay there.

**Test** sends real requests to the judge and each configured primary model using the current draft. Results appear separately. Provider charges may apply.

**3. Point the default model** (or one session) at provider `model-route`, model `auto`.

That is enough. Prices follow the bundled catalog by default; choose **Manual** under the tiers to override them. The **ModelRoute cost** tab in the right sidebar shows spend, savings and recent decisions.

## Add ModelRoute to Discover

DeepSeek Harness ships no default plugin index. Enable **Custom plugin indexes** under **Plugins**, open **Discover → Add index source**, and enter:

```text
https://ochprince.github.io/model-route/index.json
```

The index lists every published ModelRoute version and installs the same npm package.

## How it works

ModelRoute registers **one** provider route with a single model, `auto`:

```text
your request ─► judge model ─► haiku | sonnet | opus ─► the model you mapped to that tier
```

| Situation | Result |
| --- | --- |
| New user message | judged once |
| Tool continuations in the same turn | reuse the frozen decision; no judgment |
| Compacted / rebuilt history | judged again, because the old decision's context is gone |
| Delegated task (`route_tier`) | judged on the task itself |
| Judge endpoint failure | `fallbackTier` (default `sonnet`); the request still completes |
| Explicit `opus` / `sonnet` / `haiku` | bypasses the judge |

The verdict is final: there is no hidden escalation floor, confidence gate or cross-turn hold. One model per turn is the default because it keeps the upstream prefix cache warm. What the judge is given and how it decides is documented in the [judge prompt](docs/judge-prompt.md).

## Delegation routing

Before handing a task to a subagent, the main agent can ask which tier it needs:

```text
route_tier(task="refactor the scheduler", context="crates/scheduler only, keep the public API")
→ { tier: "opus", provider: "aiapi", model: "glm-5.3", alternatives: [...], usage_hint: "…" }
```

The returned `provider` / `model` can be passed to a `subagent` tool that supports model selection. It judges the task, not the size of the current conversation.

## Configuration

| Where | What |
| --- | --- |
| **Settings → Models → ModelRoute** | Judge, credentials, proxy, tier mappings and automatic or manual prices |
| **Right sidebar → ModelRoute cost** | Usage, cost, savings, per-session and recent decision views |
| `cordis.patch.yml` (optional) | Advanced defaults only: failover, judge timeouts/budget, auxiliary tiers, delegation, cache, access log |

Everything a normal install needs has a working default. The complete field reference is in the [package README](packages/dsh-model-route/README.md#advanced-configuration-optional).

## Privacy and limits

- API keys are stored in the Harness credential service and are never echoed back to the page.
- ModelRoute calls only the judge endpoint and the upstream provider routes you configure. It adds no proxy service and no telemetry.
- The monitor records only calls made in this Host process through the `model-route` provider route; other Hosts and direct provider calls are outside its view.
- The dashboard recognizes the three standard tiers (`opus`, `sonnet`, `haiku`). Custom tier names show as unrecognized.
- Pricing is a flat rate per tier. When several upstream models share one tier, set a blended tier price or use fallbacks deliberately.

## Requirements

- DeepSeek Harness (desktop or web) with an editable profile
- provider routes for the three tiers (endpoints, keys, protocols and model discovery stay on the Models page)
- a judge endpoint: TypeSafe System One (`jev`), StartLux (`startlux`), or any OpenAI/Anthropic-compatible chat route

## FAQ

**Does it break prompt caching?**
No. One model per turn, and tool continuations reuse the decision. A compacted history has already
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

## Community and releases

- Install from [npm](https://www.npmjs.com/package/@ochprince/dsh-model-route) or add the package in **Plugins → Add plugin**.
- Ask questions, share a setup or report a problem in [GitHub Issues](https://github.com/ochprince/model-route/issues) or [Discussions](https://github.com/ochprince/model-route/discussions).
- Read [CHANGELOG.md](packages/dsh-model-route/CHANGELOG.md) and the [releases](https://github.com/ochprince/model-route/releases) for upgrades.

## Documentation

- [Judge prompt](docs/judge-prompt.md) — what the judge receives, how it decides, what it returns
- [Design notes](docs/design-notes.md) — trade-offs and the measurements behind them
- [Package README](packages/dsh-model-route/README.md) — full configuration, development and limits

## Related research

[DaizongRouter](router/README.md) is a separate, trainable Python router for cost-aware model selection. Its [method history and roadmap](docs/roadmap.md) and the [benchmark runner](benchmark/llmrouterbench/README.md) live outside the Harness plugin.

## License

Apache-2.0, see [LICENSE](LICENSE).
