# ModelRoute

ModelRoute routes each user turn to the cheapest model tier that can finish it, and shows what the routing saved.

## Install

ModelRoute is one bundle with one Host row. Install `@ochprince/dsh-model-route` from **Plugins → Add plugin** using the npm package name. If the npm registry is unreachable, use the Git spec `github:ochprince/model-route#path:packages/dsh-model-route` instead; a local checkout path is for development only. The bundle includes routing, delegation and cost monitoring.

## Models and prices

Click **Edit** under **Settings → Models → ModelRoute**. Choose a judge and one upstream model per tier. The judge proxy is optional. Prices follow the bundled catalog by default. Manual mode accepts input, output and cache-read prices in USD per million tokens. Click **Apply** to save all changes together.

**Test** calls the judge and each configured primary model using the draft settings. Provider charges may apply.

## Behavior

- A new user turn is judged once; tool continuations reuse that decision so the provider prefix cache stays warm.
- Rebuilding history after compaction judges again. Delegation through `route_tier` judges the delegated task separately.
- The verdict is final: no hidden escalation floor or confidence gate. A failed judge falls back to `sonnet`.
- Cost is computed from input, output and cache-read tokens. Cache writes are billed at the input price. Unpriced tiers contribute tokens but not savings; the dashboard shows how many requests are economically comparable.

## Limits

- The judge adds one small call at the start of each new turn. Continuations and memo hits do not call it.
- The monitor records only this Host process and only calls that enter the `model-route` provider route.
- A tier with no provider/model mapping cannot receive traffic; the selector still offers `auto`.
- Custom tiers beyond Opus/Sonnet/Haiku are counted as unrecognized in the dashboard.

## License

Apache-2.0.
