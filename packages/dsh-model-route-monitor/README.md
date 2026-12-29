# @jiangshilong/dsh-model-route-monitor

**Spend, savings and routing decisions for ModelRoute.**

English | [中文](README.zh.md)

## What it shows

A right-sidebar page listing every `model-route` call made by this Host:

- per tier (opus / sonnet / haiku): requests, sessions, input/output/cache-read tokens, and the upstream models that actually served them;
- actual cost from your per-tier prices, the all-opus baseline, and the savings amount and rate;
- session ranking; recent turns (expand a row for that turn's full judgment trail) and delegation judgments;
- time windows: 1 hour / 24 hours / 7 days / all;
- price editing in the panel, applied to history immediately.

## Install and open

Install this directory as a bundle in the profile (`install_bundle`, or add the package name to
`dsh.profile.bundles`) and refresh the page once.

Open it from the monitor icon in the session header, or from the sidebar's “+” page. It behaves
like any other sidebar tab: draggable, splittable, floatable.

## Prices

Each tier has **input**, **output** and **cache read**, in USD per million tokens. `0` means
unpriced, not free: an unpriced tier counts tokens but is excluded from cost and savings.

```text
call cost = input/1M×input + output/1M×output + cacheRead/1M×cacheRead + cacheWrite/1M×input
all-opus baseline = the same tokens /1M × opus prices
savings = baseline − actual
```

Cache writes are priced as input. A failover model still counts at its tier's price — if upstream
prices within one tier differ a lot, set a weighted price for that tier.

Only calls with both the served tier's price and the opus baseline price count toward savings; the
panel reports how many requests were comparable, so unpriced calls are never counted as zero cost.

**Automatic prices** (default) match the current tier models against the bundled
`data/prices.json`, and follow tier changes on the next refresh without any configuration. Manual
prices apply only after you save a price in the panel or disable automation:

```yaml
- id: model-route-monitor
  name: "@jiangshilong/dsh-model-route-monitor"
  config:
    prices:
      opus:   { input: 15, output: 75, cacheRead: 1.5 }
      sonnet: { input: 3, output: 15, cacheRead: 0.3 }
      haiku:  { input: 1, output: 5, cacheRead: 0.1 }
```

## Configuration

| Field | Default | Meaning |
| --- | --- | --- |
| `prices.<tier>.{input,output,cacheRead}` | `0` | manual prices (USD per million tokens) |
| `currency` | `USD` | display currency |
| `autoPrices` | `true` | match prices from the bundled table; otherwise use manual prices |
| `gatewayPackage` | `@jiangshilong/dsh-llm-model-route` | package whose tier mapping is read |
| `gatewayRoute` | `model-route` | route name used when the gateway config cannot be read |
| `persist` | `true` | append call records to JSONL |
| `maxRecords` | `5000` | retained records (100–50000) |

## Attribution

The Host half observes the `llm/stream` waterfall and records only the outer call that enters the
gateway route, so the nested upstream calls are not double-billed. Tiers and served models come
from the gateway's live configuration.

## Limits

- Only calls made through the gateway **in this Host process** are counted; other Hosts and direct
  upstream calls are not.
- The page polls a same-origin snapshot every 2 seconds; on disconnection it keeps the last data and
  reports the error, then resumes.
- Attribution relies on the outer and nested calls sharing `sessionId` (the gateway preserves it).
  If that stops being passed, attribution degrades rather than misattributes.
- Only the three standard tiers are priced; custom tier aliases show as unrecognised.
- Calls are still recorded when the gateway config cannot be read, but the tier may show as unrecognised.
- Recent decisions prefer the gateway's `route` lines (they carry the message preview) and fall back
  to the inspect provider.

## License

Apache-2.0, see [LICENSE](../../LICENSE).
