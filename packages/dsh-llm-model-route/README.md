# @jiangshilong/dsh-llm-model-route

The ModelRoute gateway: it registers one provider route (default `model-route`) exposing a single
model, `auto`. A judge model picks `haiku` / `sonnet` / `opus` for the current request, and the
turn is dispatched to whichever upstream model you mapped to that tier.

Installation and the minimal configuration live in the [repository README](../../README.md).
This page is the full reference.

## Configuration

```yaml
- id: llm-model-route
  name: "@jiangshilong/dsh-llm-model-route"
  config:
    route: model-route
    displayName: ModelRoute
    tiers:
      opus:   { provider: aiapi, model: glm-5.3 }
      sonnet: { provider: aiapi, model: glm-5.3-flash, fallbacks: [{ provider: aiapi, model: deepseek-v4-flash }] }
      haiku:  { provider: aiapi, model: deepseek-v4-flash }
    enableRouter: jev
    router:
      jev:
        baseURL: https://api.typesafe.ai/v1
        model: jev-latest
        timeoutMs: 20000
        # proxy: http://127.0.0.1:7897
      # startlux:
      #   baseURL: https://api.bamboonode.dev/v1
      #   model: startlux-decision-27b-autothink
    fallbackTier: sonnet
    relayToPrimary: true
    auxiliary:
      compaction: haiku
      session-title: haiku
    cache:
      enabled: true
      turnFreeze: true
      memoTtlMs: 21600000
      memoMaxEntries: 512
      replayRewrite: true
    delegate:
      enabled: true
      toolName: route_tier
      memo: true
      cacheTtlMs: 3600000
      maxCandidates: 3
    log:
      enabled: false
    logDecisions: true
```

### `tiers` (required)

| Field | Required | Meaning |
| --- | --- | --- |
| `provider` | yes | upstream provider route; must be another registered route (naming this gateway is refused with a warning) |
| `model` | yes | upstream model id |
| `reasoningEffort` | no | overrides the reasoning level for this candidate |
| `fallbacks` | no | ordered candidates tried when one fails before its first chunk |

### `router` (judge endpoint; only the family selected by `enableRouter` is used)

| Field | Default | Meaning |
| --- | --- | --- |
| `baseURL` / `model` | empty | endpoint and model id; either empty disables judgment. `jev` appends `/v1/systemone`, `startlux` appends `/v1/decisions`; a full path is used as-is |
| `proxy` | empty | HTTP(S) proxy for judge requests; `http://user:pass@host:port` only, no SOCKS |
| `provider` | empty | alternative: use a registered provider route (chat model) as the judge; `baseURL` wins |
| `temperature` | `0` | sampling temperature (provider mode only) |
| `timeoutMs` | `20000` | judge timeout |
| `maxRequestChars` | `24000` | judge request budget in characters; older exchanges are dropped first, the current request never is |
| `prompt` | empty | custom system prompt (provider mode only; a structured endpoint reads `questions.tier.instructions`) |
| `thinkMode` / `thinkBudget` / `gate` / `mix` / `noneThreshold` | `auto` / — / `0.6` / `0.75` / `0.2` | `startlux` only: thinking schedule and budget, gate, post-think weight, "no fitting tier" threshold |

Judge credentials come from the credential service: `JEV_API_KEY` for `jev`, `BAMBOO_API_KEY` for
`startlux`, or from the launching environment.

### Everything else

| Field | Default | Meaning |
| --- | --- | --- |
| `route` | `model-route` | provider route name |
| `displayName` | `ModelRoute` | picker and card label |
| `enableRouter` | `jev` | judge family: `jev` / `startlux` |
| `fallbackTier` | `sonnet` | tier used when the judge is unavailable or fails; an explicit tier still bounds it |
| `relayToPrimary` | `true` | after a cheaper tier's candidates fail, also try the requested tier's candidates |
| `auxiliary` | `{compaction: haiku, session-title: haiku}` | tiers for auxiliary calls that skip judgment |
| `logDecisions` | `true` | write decisions into the Harness log |
| `cache.enabled` | `true` | decision cache master switch |
| `cache.turnFreeze` | `true` | freeze within a turn; `false` judges every request |
| `cache.memoTtlMs` / `memoMaxEntries` | 6 h / `512` | prefix memo lifetime and capacity |
| `cache.replayRewrite` | `true` | rebase gateway-produced assistant history onto the upstream route to keep native replay |
| `delegate.enabled` | `true` | register the `route_tier` delegation tool |
| `delegate.toolName` | `route_tier` | tool name; edits take effect immediately |
| `delegate.defaultMaxTier` | empty | default ceiling for delegation judgments |
| `delegate.memo` / `cacheTtlMs` | `true` / 1 h | reuse a judgment for an identical task |
| `delegate.maxCandidates` | `3` | returned candidate cap |
| `log.enabled` | `false` | write the JSONL decision log |
| `log.path` | empty | empty = `$DSH_HOME/logs/model-route.jsonl` |
| `log.maxBytes` | `16777216` | rotate to `.1` past this size |
| `log.previewChars` | `400` | message preview in `route` lines; `0` records no content |

## Behaviour

| Situation | Result |
| --- | --- |
| New user message | judged once |
| Tool continuations in the same turn | the frozen decision (an ambient system refresh does not change turn identity) |
| Identical request prefix | the previous decision (memo) |
| Compacted / rebuilt history | judged again: the frozen decision's context no longer exists |
| Judge failure or no fitting tier | `fallbackTier`; the request still completes |
| Explicit `opus` / `sonnet` / `haiku` | bypasses judgment and maps directly |

The verdict is final: no escalation floor, no confidence gate, no alignment to the previous turn.

What the judge sees: the current request, the preceding turns as pairs of (user message, opening of
its answer, ≤200 chars), and the previous tier. Full assistant turns, tool traffic and the agent
system prompt stay out. Details in [`docs/judge-prompt.md`](../../docs/judge-prompt.md).

## The `route_tier` tool

```
route_tier(task="refactor the scheduler", context="crates/scheduler only, keep the public API", max_tier="opus", preset="code")
→ {
    tier: "opus",
    provider: "aiapi", model: "glm-5.3", reasoning_effort: "high",
    alternatives: [{ tier: "opus", provider: "aiapi", model: "…" }],
    confidence: 0.81, reason: "…", fallback: false,
    usage_hint: "pass provider=\"aiapi\" model=\"glm-5.3\" when delegating …"
  }
```

- Arguments: `task` (required), `context`, `max_tier`, `preset`.
- The returned `provider` / `model` can be passed to a `subagent` tool that supports model
  selection; otherwise the child inherits the parent model and `usage_hint` says so.
- Identical tasks reuse the answer within `cacheTtlMs`; a judge failure returns the fallback tier
  flagged `fallback: true`, so delegation never fails on routing.

## Logging and troubleshooting

With `log.enabled: true` every decision writes one `route` line and every model call one `result`
line, linked by `turn`:

```json
{"kind":"route","turn":"3f9a1c2e","alias":"auto","tier":"sonnet","source":"judge","upstream":{"provider":"aiapi","model":"glm-5.3-flash"},"confidence":0.61,"probabilities":{"haiku":0.12,"sonnet":0.72,"opus":0.16},"margin":0.56,"task":"…","reason":"…","judgeMs":2608}
```

`source`: `judge` (judged), `memo` (prefix memo), `frozen` (same turn), `fallback` (judge failed or
found no fitting tier), `fixed` (explicit tier or no judge configured), `auxiliary`. Older log
lines may still carry `hold` / `escalate` from the removed escalation floor.

```bash
# is the judge failing?
jq -r 'select(.kind=="route" and .source=="fallback") | .reason' ~/.dsh/logs/model-route.jsonl | tail -5
# which upstream models actually ran?
jq -r 'select(.kind=="route") | .upstream.model' ~/.dsh/logs/model-route.jsonl | sort | uniq -c | sort -rn
```

Common symptoms:

- Always `fallback`: the judge endpoint, model or key is wrong; press "test" in the panel. A `451`
  is a regional restriction on the judge service.
- Empty tier dropdown in the panel: the upstream provider's model catalog is not ready yet.
- Want a fixed tier: select that upstream model directly instead of `auto`.
- Switched models but saw no cache savings: check that `cache.turnFreeze` is on.

## Limits

- The first request of every turn pays one extra judge call; continuations are covered by the freeze and the memo.
- The verdict takes effect directly with no corrective layer: a wrong judgment is corrected on the next turn at the cost of one retry.
- The judge does not receive full assistant turns or tool traffic, so a follow-up like "put it back" is resolved from earlier user messages only.
- The context budget is counted in characters; when tight, the oldest exchange is dropped, never the current request.
- Session recognition relies on `options.sessionId`; without it only the prefix memo applies.

## Version compatibility

`engines.dsh` in `package.json` declares the supported Harness range (currently
`^0.4.0-rc.1`). Outside it, startup reports the mismatch and disables the plugin instead of
crashing; reinstall after updating the package.

## License

Apache-2.0, see [LICENSE](../../LICENSE).
