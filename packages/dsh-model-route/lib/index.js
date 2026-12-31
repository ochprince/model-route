/**
 * ModelRoute — one bundle, one Host row.
 *
 * The gateway (routing + delegation + judge test route) and the economy
 * monitor (llm/stream observer + snapshot route) share one Config and one
 * lifecycle. The browser half in `client.js` contributes the Models-page
 * provider card, the Plugins-page bundle settings card (prices), and the
 * right-sidebar cost dashboard.
 */
import { Config, TierGatewayAdapter, gatewayApply, inject, name } from "./gateway.js";
import { monitorApply } from "./monitor.js";

/**
 * Mount both halves into the same Cordis context so their config, routes and
 * event listeners share one owner and one dispose lifecycle.
 */
function apply(ctx, config) {
	gatewayApply(ctx, config);
	monitorApply(ctx, config);
}

export { Config, TierGatewayAdapter, apply, inject, name };
