# ModelRoute

ModelRoute routes each user turn to the cheapest model tier that can finish it, and shows what the routing saved.

## Install

ModelRoute is one bundle with one Host row. Install `@ochprince/dsh-model-route` from **Plugins → Add plugin** using the npm package name. If the npm registry is unreachable, use the Git spec `github:ochprince/model-route#path:packages/dsh-model-route` instead; a local checkout path is for development only. The package ships the gateway, delegation tool, Models-page card, bundle settings page and cost sidebar together; there is nothing else to install.

After installing, open a new Harness session or refresh the page. Models → ModelRoute and the ModelRoute bundle page appear automatically.

## Configure

There are two configuration surfaces, both inside the plugin's own UI. Editing `cordis.patch.yml` is not required.

### Settings → Models → ModelRoute

Model selection lives where the other providers live:

- **Tiers**: choose a provider and model for Opus, Sonnet and Haiku.
- **Judge**: choose JEV or StartLux, enter its endpoint and model, and store its API key in the credential service. The Test button runs one real judgment with the staged values.
- **Proxy**: optional, collapsed by default, applies only to judge calls.

Everything else uses working defaults. Fallback tier, auxiliary calls, delegation, cache and decision logging stay on their defaults unless you deliberately set them in the advanced YAML fields documented in the package README.

### Plugins → ModelRoute

Pricing lives on the bundle's own page:

- **Auto** (default) matches the current tier models against the bundled price catalog.
- **Manual** lets you enter input, output and cache-read prices per tier in USD per million tokens. Saving prices switches the same row to Manual; switching back to Auto keeps the manual values for later.

The right-sidebar **ModelRoute cost** tab is read-only: it shows usage, cost, savings and recent decisions. Unit prices are not edited there.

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
