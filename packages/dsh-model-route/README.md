# @ochprince/dsh-model-route

**Smart per-turn model routing and cost monitoring for the DeepSeek Harness, in one bundle.**

English | [中文](README.zh.md)

## Summary

ModelRoute registers one provider route (`model-route`) with one model (`auto`). For each new user turn a judge picks `haiku`, `sonnet` or `opus`; the request then goes to the provider and model you mapped to that tier. The same package adds an optional delegation tool (`route_tier`), a Models card for model selection and pricing and a right-sidebar cost dashboard. There is one package to install and one Host row to configure.

<p align="center">
  <img src="https://raw.githubusercontent.com/ochprince/model-route/main/packages/dsh-model-route/docs/assets/hero-en.webp" width="100%" alt="ModelRoute overview: per-turn routing with a live cost dashboard (illustrative demo data)">
</p>

## Quick start

1. Install this package from **Plugins → Add plugin**:
   - npm (recommended): `@ochprince/dsh-model-route`
   - Git fallback (no publish step needed): `github:ochprince/model-route#path:packages/dsh-model-route`
   - local checkout (development only): an absolute path to `packages/dsh-model-route`
2. Click **Edit** under **Settings → Models → ModelRoute** and map Opus, Sonnet and Haiku to any provider models already configured in Harness. Add a judge endpoint and its API key, then press **Apply**.
3. Point the default model (or one session) at provider `model-route`, model `auto`.

**Test** sends real requests to the judge and each configured primary model using the current draft. Results appear separately. Provider charges may apply.

Prices follow the bundled catalog by default. Select **Manual** below the tiers to override them. No `cordis.patch.yml` edit is required.

Or add the ModelRoute index under **Plugins → Discover → Add index source** (after enabling **Custom plugin indexes**): `https://ochprince.github.io/model-route/index.json`.

## Where to configure

| Location | What it changes |
| --- | --- |
| **Settings → Models → ModelRoute** | Judge, credentials, proxy, tier mappings and automatic or manual prices |
| **Right sidebar → ModelRoute cost** | Read-only usage, cost, savings, sessions, recent decisions and delegation records |

Everything else has a working default. The advanced YAML fields below exist for unusual deployments, not for first use.

## Behavior

| Situation | Result |
| --- | --- |
| New user message | Judged once |
| Tool continuation in the same turn | Reuses the frozen decision |
| Identical request prefix | Reuses the memoized decision |
| History rebuilt after compaction | Judged again |
| Delegation through `route_tier` | Judged from the delegated task |
| Judge unavailable or failed | `fallbackTier`, default `sonnet` |
| Explicit `opus` / `sonnet` / `haiku` | Bypasses the judge |

The verdict is final: there is no escalation floor, confidence gate or cross-turn hold. A wrong cheap choice costs one retry. One model per turn is the default because it keeps the upstream prefix cache warm.

The judge sees only the current user request, up to three previous exchanges (each answer's first 200 characters) and the previous tier. It never receives full assistant turns, tool traffic or the Agent system prompt. See [the judge prompt](../../docs/judge-prompt.md) for the exact rules.

## Cost model

The dashboard records input, output, cache-read and cache-write tokens from calls that enter `model-route`, and prices them per tier:

<p align="center">
  <img src="https://raw.githubusercontent.com/ochprince/model-route/main/docs/assets/monitor-demo-en.gif" width="360" alt="Animated ModelRoute cost dashboard: demo requests arrive and actual cost, savings and tier usage update live">
</p>

<p align="center"><sub>Demo animation with illustrative data. <a href="https://raw.githubusercontent.com/ochprince/model-route/main/packages/dsh-model-route/docs/assets/monitor-en-light.webp">Static light screenshot</a> · <a href="https://raw.githubusercontent.com/ochprince/model-route/main/packages/dsh-model-route/docs/assets/monitor-en-dark.webp">Dark mode</a>.</sub></p>

```text
call cost  = input/1M × input price + output/1M × output price
           + cacheRead/1M × cache-read price + cacheWrite/1M × input price
all-Opus   = the same tokens priced with the Opus row
savings    = all-Opus baseline − actual cost
```

Tiers with no configured price contribute tokens but no cost or savings. Only requests with both an actual and an Opus price are counted in the economics; the sidebar shows that coverage. Failover candidates still count under the tier that requested them, so give a tier a blended price when its upstream models differ a lot.

Sessions are ranked across the full selected window. Use the pills to sort by time, cost, savings or calls; time is the default. Session, recent-decision and delegation lists load ten rows at a time, with More loading the next ten until the full history is shown.

Session rows show actual cost and saved amount. Long titles stay on one line with an ellipsis, and hovering reveals the full title. When DSH stored a fallback title as a bounded prefix of the first prompt, the monitor reads the source message through the Host session query service and uses its complete normalized text; provider-generated titles are shown as stored.

### Prices

**Auto** (default) resolves each tier's current provider/model against the bundled price catalog. **Manual** shows one row per tier for input, output and cache-read prices in USD per million tokens. **Apply** saves the model selections and prices together. Manual values survive an Auto round-trip.

The cost sidebar is read-only. It polls this Host's same-origin snapshot every two seconds and keeps the last snapshot when disconnected.

## Advanced configuration (optional)

The bundle's own patch inserts one row and relies on schema defaults:

```yaml
- insert:
    - id: llm-model-route
      name: "@ochprince/dsh-model-route"
```

For unusual setups, override fields in your profile's `cordis.patch.yml` under the same row id.

| Field | Default | Meaning |
| --- | --- | --- |
| `route` | `model-route` | Provider route name exposed to Harness |
| `displayName` | `ModelRoute 智能模型路由` | Name in the model selector and provider card |
| `tiers.<tier>.provider` / `.model` | — | Upstream provider route and model id |
| `tiers.<tier>.reasoningEffort` | — | Optional reasoning effort for that tier |
| `tiers.<tier>.fallbacks` | `[]` | Ordered candidates tried before the first chunk |
| `enableRouter` | `jev` | Judge family: `jev` or `startlux` |
| `router.<family>.baseURL` / `.model` | empty | Structured judge endpoint and model; empty means no judge and every turn uses `fallbackTier` |
| `router.<family>.proxy` | empty | HTTP(S) proxy for judge requests only |
| `router.<family>.provider` | empty | Alternative chat-model judge through a registered provider route |
| `router.<family>.temperature` / `.timeoutMs` / `.maxRequestChars` | `0` / `20000` / `24000` | Chat-judge sampling, request timeout and context budget |
| `router.<family>.prompt` | empty | Custom judge system prompt for a provider-route judge |
| `router.<family>.thinkMode` / `.thinkBudget` / `.gate` / `.mix` / `.noneThreshold` | `auto` / — / `0.6` / `0.75` / `0.2` | StartLux-only reasoning controls |
| `fallbackTier` | `sonnet` | Tier used when the judge is unavailable or fails |
| `relayToPrimary` | `true` | After cheaper candidates fail, try the requested tier's primary candidate |
| `auxiliary.compaction` / `.session-title` | `haiku` / `haiku` | Tiers for auxiliary purposes, bypassing the judge |
| `delegate.enabled` / `.toolName` | `true` / `route_tier` | Delegation tool switch and name |
| `delegate.defaultMaxTier` / `.memo` / `.cacheTtlMs` / `.maxCandidates` | empty / `true` / `3600000` / `3` | Delegation cap, memo and result count |
| `cache.enabled` / `.turnFreeze` | `true` / `true` | Decision cache and same-turn freeze |
| `cache.memoTtlMs` / `.memoMaxEntries` / `.replayRewrite` | 6h / `512` / `true` | Prefix memo lifetime, size and replay rewriting |
| `log.enabled` / `.path` / `.maxBytes` / `.previewChars` | `false` / `$DSH_HOME/logs/model-route.jsonl` / 16 MiB / `400` | Decision JSONL access log |
| `logDecisions` | `true` | Write decisions to the Harness log |
| `prices.<tier>.{input,output,cacheRead}` | `0` | Manual tier prices in USD per million tokens |
| `autoPrices` | `true` | Resolve prices from the bundled catalog instead of `prices` |

Judge credentials are stored in the Harness credential service: `JEV_API_KEY` for JEV and `BAMBOO_API_KEY` for StartLux. The Models card writes them directly and never reads the value back.

## Delegation

Before delegating a subtask, the main Agent can ask the judge which tier fits:

```text
route_tier(task="重构调度层", context="只改 crates/scheduler，保持公开 API")
→ { tier: "opus", provider: "aiapi", model: "glm-5.3", alternatives: [...], usage_hint: "…" }
```

The returned `provider` and `model` can be passed to a subagent tool that supports model selection. When that capability is off, the subagent keeps its parent model and `usage_hint` says so. Identical tasks reuse the cached judgment for one hour; a judge failure returns the fallback tier and marks `fallback: true`.

## Development

```bash
npm run test          # routing core
npm run test:panel    # Models card and price editor
npm run test:monitor  # pricing and aggregation model
npm run test:package  # manifest, patch, locale, icons, client registration
```

`test/adapter.test.mjs` also drives the real Harness LLM seam and needs the `@deepseek-ai/*` peer packages from the installed app, linked into `node_modules/@deepseek-ai`.

## Limits

- Every new turn adds one judge call; continuations and memo hits avoid it.
- A judge failure falls back instead of retrying with another model.
- The judge sees no tool input/output or full assistant turns, so references such as "undo that" rely on earlier user messages.
- The monitor covers only calls in this Host process that enter the `model-route` provider route.
- The dashboard recognizes only `opus`, `sonnet` and `haiku`; custom tiers show as unrecognized.
- Pricing is a per-tier flat rate, not per upstream model or per session.

## License

Apache-2.0, see [LICENSE](../../LICENSE).
