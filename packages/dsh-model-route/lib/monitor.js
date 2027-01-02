/**
 * ModelRoute economy monitor — Host half.
 *
 * Observes the `llm/stream` waterfall for calls that enter the model-route gateway,
 * follows each gateway call into its nested upstream call to learn which tier
 * actually served it, and records tokens only. Prices stay outside the record
 * so editing a unit price immediately re-prices history.
 *
 * The browser half polls one same-origin snapshot route; the data never leaves
 * this Host except as that local HTTP response.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
	BUILTIN_FALLBACKS,
	TIERS,
	aggregateRecords,
	attributeRecordTiers,
	buildRecentDelegations,
	buildRecentRoutes,
	buildTierMap,
	callCost,
	effectiveTierPrices,
	judgeFromDecision,
	matchDecisionForRecord,
	normalizePrices,
	normalizeRange,
	normalizeSessionSort,
	normalizeTier,
	normalizeUsage,
	resolveModelPrice,
	resolveTier,
} from "./model.js";

const NS = "model-route-monitor";
const GATEWAY_PACKAGE = "@ochprince/dsh-model-route";
const SNAPSHOT_PATH = "/model-route-monitor/snapshot";
const PREVIEW_PATH = "/model-route-monitor/preview";
const FILE_MAX_BYTES = 8 * 1024 * 1024;
const GATEWAY_CACHE_MS = 2500;
const ACTIVITY_PAGE_SIZE = 10;
const SESSION_TITLE_CACHE_MS = 30_000;
const SESSION_TITLE_CACHE_MAX = 500;
const TITLE_OSC_SEQUENCE = /(?:\u001B\]|\u009D)(?:(?!\u0007|\u001B\\)[\s\S])*(?:\u0007|\u001B\\|$)/gu;
const TITLE_CSI_SEQUENCE = /(?:\u001B\[|\u009B)[0-?]*[ -/]*[@-~]/gu;
const TITLE_ESC_SEQUENCE = /\u001B[@-_]/gu;
const TITLE_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/gu;

/** Positive page limits; malformed or missing values use the ten-row default. */
function activityLimit(value) {
	const limit = Number(value);
	return Number.isFinite(limit) && limit >= 1 ? Math.floor(limit) : ACTIVITY_PAGE_SIZE;
}

/** One terminal-safe single-line title, or null when nothing useful remains. */
function cleanDisplayTitle(value) {
	if (typeof value !== "string") return null;
	const title = value
		.replace(TITLE_OSC_SEQUENCE, "")
		.replace(TITLE_CSI_SEQUENCE, "")
		.replace(TITLE_ESC_SEQUENCE, "")
		.replace(TITLE_CONTROL, "")
		.replace(/\s+/gu, " ")
		.trim();
	return title === "" ? null : title;
}

/** Full human text from one logged user message. */
function titleFromUserEvent(event) {
	if (event?.type !== "user/message") return null;
	const content = event.data?.content;
	if (typeof content === "string") return cleanDisplayTitle(content);
	if (!Array.isArray(content)) return null;
	return cleanDisplayTitle(content
		.filter((block) => block?.type === "text" && typeof block.text === "string")
		.map((block) => block.text)
		.join(" "));
}

/**
 * Resolve complete display titles for the visible session rows.
 *
 * DSH stores provider titles with an 80-byte cap and first-prompt fallback
 * titles with a 40-byte cap. Those caps are below the session log: a fallback
 * title is only a prefix of its source user message, so read that source
 * message through the Host query service instead of displaying the cut string.
 */
function createSessionTitleReader(ctx, logger) {
	const cache = new Map();
	const read = async (sessionIds) => {
		let query;
		try {
			query = ctx.get("sessionQuery");
		} catch {
			return {};
		}
		if (query === undefined || query === null || typeof query.readTitleSnapshot !== "function") return {};
		const now = Date.now();
		for (const [id, entry] of cache) {
			if (now - entry.at >= SESSION_TITLE_CACHE_MS) cache.delete(id);
		}
		const ids = [...new Set((sessionIds ?? []).filter((id) => typeof id === "string" && id !== ""))];
		const entries = await Promise.all(ids.map(async (id) => {
			const cached = cache.get(id);
			if (cached !== undefined) return [id, cached.title];
			let title = null;
			try {
				const observation = await query.readTitleSnapshot(id);
				const snapshot = observation?.title;
				title = cleanDisplayTitle(snapshot?.title);
				if (title !== null && snapshot?.source?.kind === "fallback" && typeof query.readEvent === "function") {
					for (const seq of Array.isArray(snapshot.messageSeqs) ? snapshot.messageSeqs : []) {
						try {
							const event = await query.readEvent({ sessionId: id, seq });
							const fullTitle = titleFromUserEvent(event?.target);
							if (fullTitle !== null) {
								title = fullTitle;
								break;
							}
						} catch {
							// Keep the stored title if this single source event is unreadable.
						}
					}
				}
			} catch (error) {
				logger?.debug?.(`model-route-monitor: cannot read the full title for ${id}: ${String(error?.message ?? error)}`);
			}
			cache.delete(id);
			cache.set(id, { at: Date.now(), title });
			if (cache.size > SESSION_TITLE_CACHE_MAX) cache.delete(cache.keys().next().value);
			return [id, title];
		}));
		return Object.fromEntries(entries.filter(([, title]) => title !== null));
	};
	return read;
}

/**
 * Resolve the `{baseURL, api, apiKeyEnv}` of one provider route from the pi-ai
 * configuration row. Returns null when the route is not declared there (a
 * custom adapter), which the CURL renderer reports instead of inventing one.
 */
function judgeEndpointOf(editor, provider) {
	if (provider === "" || typeof editor?.configuration !== "function") return null;
	let rows;
	try {
		rows = editor.configuration();
	} catch {
		return null;
	}
	const row = (Array.isArray(rows) ? rows : []).find((candidate) =>
		candidate?.entry?.options?.name === "@deepseek-ai/dsh-llm-pi-ai");
	if (row === undefined) return null;
	const config = {
		...objectOf(row.inherited),
		...objectOf(row.override),
		...objectOf(row.entry?.options?.config),
	};
	const profile = objectOf(objectOf(config.providers)[provider]);
	if (Object.keys(profile).length === 0) return null;
	return {
		baseURL: cleanString(profile.baseURL) || null,
		api: cleanString(profile.api) || null,
		apiKeyEnv: cleanString(profile.apiKeyEnv) || null,
	};
}

/** Read the reactive config proxy into plain values. */
function readConfig(raw) {
	return {
		prices: normalizePrices(raw?.prices),
		currency: "USD",
		autoPrices: raw?.autoPrices !== false,
		persist: true,
		maxRecords: 5000,
	};
}

/** A trimmed string, or an empty string. */
function cleanString(value) {
	return typeof value === "string" ? value.trim() : "";
}

/** A plain object, or an empty one. */
function objectOf(value) {
	return value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
}

/** Read `tiers` from one gateway config row, keeping only model selection. */
function readTiers(raw) {
	const source = objectOf(raw);
	const tiers = {};
	for (const [tier, value] of Object.entries(source)) {
		const entry = objectOf(value);
		const provider = cleanString(entry.provider);
		const model = cleanString(entry.model);
		if (provider === "" || model === "") continue;
		tiers[tier] = {
			provider,
			model,
			fallbacks: (Array.isArray(entry.fallbacks) ? entry.fallbacks : [])
				.map((candidate) => ({
					provider: cleanString(objectOf(candidate).provider),
					model: cleanString(objectOf(candidate).model),
				}))
				.filter((candidate) => candidate.provider !== "" && candidate.model !== ""),
		};
	}
	return tiers;
}

/** The public, secret-free shape of a gateway's tier mapping. */
function publicTiers(tiers) {
	const output = {};
	for (const [tier, value] of Object.entries(tiers ?? {})) {
		output[tier] = {
			provider: value.provider,
			model: value.model,
			fallbacks: value.fallbacks ?? [],
		};
	}
	return output;
}

/**
 * Read the live model-route row from the profile through the config editor.
 * Cached briefly because the editor composes profile layers on every read and
 * model calls are much rarer than this TTL.
 */
function createGatewayReader(ctx, cfg, logger) {
	let cached = null;
	let cachedAt = 0;
	let warned = false;
	const warnOnce = (error) => {
		if (warned) return;
		warned = true;
		logger?.warn?.(`model-route-monitor: cannot read gateway configuration (${error?.message ?? error}); tier attribution falls back to explicit aliases`);
	};
	const invalidate = () => {
		cached = null;
		cachedAt = 0;
	};
	const get = () => {
		const now = Date.now();
		if (cached !== null && now - cachedAt < GATEWAY_CACHE_MS) return cached;
		const fallback = {
			found: false,
			package: GATEWAY_PACKAGE,
			requestedPackage: GATEWAY_PACKAGE,
			route: "model-route",
			tiers: {},
			tierMap: new Map(),
			judge: { family: "jev", model: null },
			log: { enabled: false, path: "" },
		};
		try {
			const editor = ctx.get("configEditor");
			if (editor === undefined || typeof editor.configuration !== "function") {
				cached = fallback;
				cachedAt = now;
				return cached;
			}
			const rows = editor.configuration();
			const row = (Array.isArray(rows) ? rows : []).find((candidate) => {
				const options = candidate?.entry?.options ?? {};
				return options.name === GATEWAY_PACKAGE || options.id === "llm-model-route";
			});
			if (row === undefined) {
				cached = fallback;
				cachedAt = now;
				return cached;
			}
			// `options.config` is the live resolved row; inherited/override cover
			// layers when the row itself carries only a partial override.
			const config = {
				...objectOf(row.inherited),
				...objectOf(row.override),
				...objectOf(row.entry?.options?.config),
			};
			const tiers = readTiers(config.tiers);
			const route = cleanString(config.route) || "model-route";
			const family = cleanString(config.enableRouter) === "startlux" ? "startlux" : "jev";
			const router = objectOf(objectOf(config.router)[family]);
			cached = {
				found: true,
				package: GATEWAY_PACKAGE,
				requestedPackage: GATEWAY_PACKAGE,
				route,
				tiers,
				tierMap: buildTierMap(tiers),
				judge: {
					family,
					model: cleanString(router.model) || null,
					provider: cleanString(router.provider) || null,
					// The credential reference a copied CURL should interpolate,
					// so the command matches the family that actually judged.
					apiKeyEnv: family === "startlux" ? "BAMBOO_API_KEY" : "JEV_API_KEY",
					// A chat judge runs on a provider route; its endpoint, protocol and
					// credential reference are needed to write a faithful CURL.
					endpoint: judgeEndpointOf(editor, cleanString(router.provider)),
				},
				log: {
					enabled: objectOf(config.log).enabled === true,
					path: cleanString(objectOf(config.log).path),
				},
			};
			cachedAt = now;
			return cached;
		} catch (error) {
			warnOnce(error);
			cached = fallback;
			cachedAt = now;
			return cached;
		}
	};
	return { get, invalidate };
}

/** Read at most a small tail of the gateway JSONL decision log. */
function readDecisionLog(file, limit = 400) {
	if (!existsSync(file)) return [];
	let size = 0;
	try {
		size = statSync(file).size;
	} catch {
		return [];
	}
	if (size === 0) return [];
	const start = Math.max(0, size - 1_000_000);
	let text = "";
	try {
		const fd = openSync(file, "r");
		try {
			const buffer = Buffer.alloc(size - start);
			readSync(fd, buffer, 0, buffer.length, start);
			text = buffer.toString("utf8");
		} finally {
			closeSync(fd);
		}
	} catch {
		return [];
	}
	const decisions = [];
	for (const line of text.split(/\r?\n/)) {
		if (line.trim() === "") continue;
		try {
			const record = JSON.parse(line);
			// "route" lines are per-call routing decisions; "delegate" lines are
			// the route_tier judgments made before a subagent is delegated. Both
			// are judgments the panel can explain.
			if (record?.kind === "route" || record?.kind === "delegate") decisions.push(record);
		} catch {
			// A torn first line is expected when the tail starts mid-record.
		}
	}
	return decisions.slice(-limit);
}

/** Read recent gateway decisions through inspect, falling back to its JSONL log. */
function createDecisionReader(ctx, gateway, logger) {
	let cached = [];
	let cachedAt = 0;
	let inFlight = null;
	let warned = false;
	const get = () => {
		const now = Date.now();
		if (now - cachedAt < 1200) return Promise.resolve(cached);
		if (inFlight !== null) return inFlight;
		inFlight = (async () => {
			let inspectError = null;
			// The JSONL route line carries the user-message preview, which the
			// in-memory inspect records omit. Prefer the log when it is enabled.
			try {
				const facts = gateway.get();
				if (facts.log?.enabled === true) {
					const home = process.env.DSH_HOME || join(homedir(), ".dsh");
					const file = facts.log.path || join(home, "logs", "model-route.jsonl");
					const decisions = readDecisionLog(file);
					if (decisions.length > 0) {
						cached = decisions;
						return cached;
					}
				}
			} catch {
				// fall through to inspect
			}
			try {
				const inspect = ctx.get("cordisInspect");
				if (inspect !== undefined && typeof inspect.query === "function") {
					const result = await inspect.query("host", "model-route", "listDecisions", { limit: 200 }, undefined, new AbortController().signal);
					const decisions = Array.isArray(result?.decisions) ? result.decisions : [];
					if (decisions.length > 0) {
						cached = decisions;
						return cached;
					}
				}
			} catch (error) {
				inspectError = error;
			}
			if (inspectError !== null && !warned) {
				warned = true;
				logger?.warn?.(`model-route-monitor: gateway decisions are unavailable (${inspectError?.message ?? inspectError}); decision details will be omitted`);
			}
			cached = [];
			return cached;
		})();
		return inFlight.finally(() => {
			cachedAt = Date.now();
			inFlight = null;
		});
	};
	return { get };
}

/** Normalize one persisted line back into a record. */
/** Normalize one persisted line back into a record. */
function readRecord(value) {
	const source = objectOf(value);
	const at = Number(source.at);
	if (!Number.isFinite(at) || at <= 0) return null;
	return {
		v: 1,
		at,
		sessionId: cleanString(source.sessionId) || null,
		tier: normalizeTier(source.tier),
		provider: cleanString(source.provider) || null,
		model: cleanString(source.model) || null,
		requestedModel: cleanString(source.requestedModel) || null,
		purpose: cleanString(source.purpose) || null,
		usage: normalizeUsage(source.usage),
		ms: Number.isFinite(Number(source.ms)) ? Math.max(0, Number(source.ms)) : 0,
		finish: cleanString(source.finish) || "ok",
	};
}

/** Load the newest records from the append-only file. */
function loadRecords(file, maxRecords, logger) {
	try {
		if (!existsSync(file)) return [];
		const text = readFileSync(file, "utf8");
		const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
		const from = Math.max(0, lines.length - maxRecords * 2);
		const records = [];
		for (let index = from; index < lines.length; index += 1) {
			try {
				const record = readRecord(JSON.parse(lines[index]));
				if (record !== null) records.push(record);
			} catch {
				// A torn final line or an older record shape is skipped; one bad
				// line must not hide the rest of the history.
			}
		}
		return records.slice(-maxRecords);
	} catch (error) {
		logger?.warn?.(`model-route-monitor: cannot read usage history (${error?.message ?? error}); starting empty`);
		return [];
	}
}

/** In-memory ring plus an append-only, self-rotating history file. */
function createRecordStore(cfg, logger) {
	const home = process.env.DSH_HOME || join(homedir(), ".dsh");
	const file = join(home, "logs", "model-route-monitor.jsonl");
	let writeWarned = false;
	let directoryReady = false;
	let records = cfg().persist ? loadRecords(file, cfg().maxRecords, logger) : [];
	const ensureDirectory = () => {
		if (directoryReady) return;
		mkdirSync(dirname(file), { recursive: true });
		directoryReady = true;
	};
	return {
		file,
		records: () => records,
		add(record) {
			records.push(record);
			const max = cfg().maxRecords;
			if (records.length > max) records.splice(0, records.length - max);
			if (!cfg().persist) return;
			try {
				ensureDirectory();
				try {
					if (statSync(file).size > FILE_MAX_BYTES) renameSync(file, `${file}.1`);
				} catch {
					// absent file: nothing to rotate
				}
				appendFileSync(file, `${JSON.stringify(record)}\n`);
			} catch (error) {
				if (writeWarned) return;
				writeWarned = true;
				logger?.warn?.(`model-route-monitor: cannot append usage history (${error?.message ?? error}); further failures are silent`);
			}
		},
	};
}

/** One JSON response. */
function respondJson(res, status, payload) {
	res.writeHead(status, {
		"content-type": "application/json; charset=utf-8",
		"cache-control": "no-store, max-age=0",
		"x-content-type-options": "nosniff",
	});
	res.end(JSON.stringify(payload));
}

const BUNDLED_PRICES = (() => {
	try {
		const file = fileURLToPath(new URL("../data/prices.json", import.meta.url));
		const raw = JSON.parse(readFileSync(file, "utf8"));
		const table = new Map(Object.entries(raw.catalog ?? {}));
		const fallback = {
			prices: new Map(Object.entries(raw.fallbacks?.prices ?? {})),
			patterns: Array.isArray(raw.fallbacks?.patterns) ? raw.fallbacks.patterns : BUILTIN_FALLBACKS.patterns,
		};
		return {
			table,
			fallback,
			meta: {
				generatedAt: typeof raw.generatedAt === "string" ? raw.generatedAt : null,
				entries: table.size,
				fallbacks: fallback.prices.size,
				patterns: fallback.patterns.length,
			},
		};
	} catch {
		return {
			table: new Map(),
			fallback: BUILTIN_FALLBACKS,
			meta: { generatedAt: null, entries: 0, fallbacks: Object.keys(BUILTIN_FALLBACKS.prices).length, patterns: BUILTIN_FALLBACKS.patterns.length },
		};
	}
})();

const livePriceCache = new WeakMap();

/** Read prices and the auto/manual switch from the live profile row. */
function liveMonitorSettings(ctx, cfg) {
	const now = Date.now();
	const cached = livePriceCache.get(ctx);
	if (cached !== undefined && now - cached.at < 1500) return cached.value;
	try {
		const editor = ctx.get("configEditor");
		if (editor !== undefined && typeof editor.configuration === "function") {
			const row = (editor.configuration() ?? []).find((candidate) => {
				const options = candidate?.entry?.options ?? {};
				return options.id === "llm-model-route" || options.name === GATEWAY_PACKAGE;
			});
			if (row !== undefined) {
				const merged = { ...objectOf(row.inherited), ...objectOf(row.override), ...objectOf(row.entry?.options?.config) };
				const value = { prices: normalizePrices(merged.prices), autoPrices: merged.autoPrices !== false };
				livePriceCache.set(ctx, { at: now, value });
				return value;
			}
		}
	} catch {
		// fall through to the activation-time config
	}
	const value = { prices: cfg().prices, autoPrices: cfg().autoPrices !== false };
	livePriceCache.set(ctx, { at: now, value });
	return value;
}

/** Drop the short-lived live-settings cache after a successful write. */
function invalidateLivePrices(ctx) {
	livePriceCache.delete(ctx);
}


/** Standalone visual harness for reviewing the real Client component. */
function previewHtml(reqUrl) {
	const url = new URL(reqUrl, "http://localhost");
	const clamp = (value, fallback, min, max) => {
		const number = Number(value);
		return Number.isFinite(number) ? Math.max(min, Math.min(max, Math.round(number))) : fallback;
	};
	const width = clamp(url.searchParams.get("width"), 400, 280, 1200);
	const height = clamp(url.searchParams.get("height"), 1000, 600, 1800);
	const source = readFileSync(fileURLToPath(new URL("./client.js", import.meta.url)), "utf8")
		.replace(/<\/script/gi, "<\\/script");
	return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tier monitor preview</title>
<style>
html,body{margin:0;background:#e9ecf2;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#1b1b1c}
body{display:flex;align-items:flex-start;justify-content:flex-start;padding:20px;box-sizing:border-box;min-height:100vh}
#frame{width:${width}px;height:${height}px;display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-base);border-radius:14px;box-shadow:0 10px 40px #00000024}
#root{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
:root{--dsw-alias-bg-base:#f9fafb;--dsw-alias-bg-layer-1:#fff;--dsw-alias-bg-layer-2:#f5f6f7;--dsw-alias-border-l1:#0000000a;--dsw-alias-border-l2:#0000001a;--dsw-alias-border-l3:#0000001f;--dsw-alias-label-primary:#1b1b1c;--dsw-alias-label-secondary:#61666b;--dsw-alias-label-tertiary:#979da6;--dsw-alias-brand-primary:#3b82f6;--dsw-alias-state-success-primary:#22c55e;--dsw-alias-state-warn-primary:#d97706;--dsw-alias-state-error-primary:#dc2626;--dsw-alias-state-idle-primary:#adb2b8}
</style>
</head>
<body>
<div id="frame"><div id="root"></div></div>
<script src="https://unpkg.com/preact@10.25.4/dist/preact.umd.js"></script>
<script src="https://unpkg.com/preact@10.25.4/hooks/dist/hooks.umd.js"></script>
<script src="https://unpkg.com/preact@10.25.4/compat/dist/compat.umd.js"></script>
<script>
window.__ModuleLoader__ = { load(entry) { const module = { exports: {} }; const exports = module.exports; const require = (name) => { if (name === "react") return window.preactCompat; if (name === "react/jsx-runtime") return { jsx: preact.h, jsxs: preact.h }; throw new Error("preview require: " + name); }; const result = entry.factory(require); window.__tgmPreview = result; } };
</script>
<script>${source}</script>
<script>
(function(){
 const preview = window.__tgmPreview;
 if (!preview) throw new Error("monitor preview did not load");
 const dict = preview.zh || {};
 const t = (key, vars) => { let text = dict[key] ?? key; for (const [name, value] of Object.entries(vars ?? {})) text = text.replaceAll("{" + name + "}", String(value)); return text; };
 preact.render(preact.createElement(preview.MonitorBody, { t, form: null }), document.getElementById("root"));
})();
</script>
</body>
</html>`;
}

/** Build one poll response from current records and prices. */
function buildSnapshot({
	cfg, store, gateway, range, configFile, settings, decisions = [], pending = null,
	sessionSort = "time", sessionLimit = ACTIVITY_PAGE_SIZE,
	recentLimit = ACTIVITY_PAGE_SIZE, delegationLimit = ACTIVITY_PAGE_SIZE,
}) {
	const generatedAt = Date.now();
	const facts = gateway.get();
	const effective = effectiveTierPrices(facts.tiers, settings.prices, settings.autoPrices, BUNDLED_PRICES.table, BUNDLED_PRICES.fallback);
	const sessionPage = activityLimit(sessionLimit);
	const recentPage = activityLimit(recentLimit);
	const delegationPage = activityLimit(delegationLimit);
	// A provider/model shared by several tiers resolves to no single tier, so
	// the call's own tier stays empty. Fill it from the routing decision before
	// pricing the call; otherwise those calls never become comparable.
	const records = attributeRecordTiers(store.records(), decisions);
	const data = aggregateRecords(records, effective.prices, range, generatedAt, sessionSort, sessionPage);
	const recentAll = buildRecentRoutes(records, decisions, data.prices, facts.judge, data.since);
	const delegationsAll = buildRecentDelegations(decisions, data.since);
	return {
		ok: true,
		version: 1,
		generatedAt,
		pending: pending ?? { count: 0, since: 0, ms: 0 },
		range: data.range,
		since: data.since,
		currency: cfg().currency,
		prices: data.prices,
		manualPrices: settings.prices,
		autoPrices: settings.autoPrices,
		priceSources: effective.sources,
		priceCatalog: BUNDLED_PRICES.meta,
		gateway: {
			found: facts.found,
			package: facts.package,
			route: facts.route,
			tiers: publicTiers(facts.tiers),
			judge: facts.judge,
		},
		configFile: configFile ?? null,
		totals: data.totals,
		tiers: data.tiers,
		sessionSort: data.sessionSort,
		sessions: data.sessions,
		recent: recentAll.slice(0, recentPage),
		recentTotal: recentAll.length,
		delegations: delegationsAll.slice(0, delegationPage),
		delegationTotal: delegationsAll.length,
		backend: {
			persisted: cfg().persist,
			retainedRecords: store.records().length,
		},
	};
}

/**
 * Observe every model call. Gateway calls are recorded once at the outer
 * layer; nested upstream calls only teach it which tier served the request.
 */
function createObserver({ cfg, gateway, store }) {
	const als = new AsyncLocalStorage();
	// Outer gateway calls that are still streaming. A turn's first record only
	// exists once its outer stream settles, so this is what lets the panel say
	// "a call is in flight" during that gap.
	const active = new Set();
	const finalize = (state) => {
		if (state.recorded) return;
		state.recorded = true;
		active.delete(state);
		const tier = normalizeTier(state.tier) ?? normalizeTier(state.requestedModel);
		const candidate = state.candidate
			?? (tier !== null ? state.facts.tiers[tier] : undefined)
			?? null;
		const usage = state.usage ?? normalizeUsage(null);
		const record = {
			v: 1,
			at: Date.now(),
			sessionId: state.sessionId,
			tier,
			provider: candidate?.provider ?? null,
			model: candidate?.model ?? null,
			requestedModel: state.requestedModel,
			purpose: state.purpose,
			usage,
			ms: Date.now() - state.startedAt,
			finish: state.finish ?? "ok",
		};
		store.add(record);
	};
	async function* iterate(state, next) {
		let iterator;
		try {
			const stream = next();
			iterator = stream?.[Symbol.asyncIterator]?.();
			if (iterator === undefined) throw new Error("llm/stream returned a non-iterable value");
			while (true) {
				const item = await als.run(state, () => iterator.next());
				if (item.done) break;
				const chunk = item.value;
				if (chunk?.type === "usage") state.usage = normalizeUsage(chunk.usage);
				if (chunk?.type === "finish") state.finish = cleanString(chunk.reason?.kind) || "finish";
				yield chunk;
			}
		} catch (error) {
			state.finish = state.finish ?? "error";
			throw error;
		} finally {
			if (iterator?.return !== undefined) {
				try {
					await als.run(state, () => iterator.return());
				} catch {
					// The call already settled; a cleanup failure must not replace it.
				}
			}
			finalize(state);
		}
	}
	const observer = (options, next) => {
		const parent = als.getStore();
		if (parent !== undefined) {
			// Nested call inside a gateway stream: learn the tier, never record
			// it as a second user-visible request. A judge call has no sessionId
			// so it cannot be mistaken for a tier candidate.
			if (options?.provider !== parent.facts.route
				&& (parent.sessionId === null || options?.sessionId === parent.sessionId)) {
				const tier = resolveTier(parent.facts.tierMap, options?.provider, options?.model);
				if (tier !== null) {
					parent.tier = tier;
					parent.candidate = { provider: options.provider, model: options.model };
				}
			}
			return next();
		}
		const facts = gateway.get();
		if (options?.provider !== facts.route) return next();
		const state = {
			startedAt: Date.now(),
			sessionId: cleanString(options?.sessionId) || null,
			requestedModel: cleanString(options?.model) || "auto",
			purpose: cleanString(options?.purpose) || null,
			tier: normalizeTier(options?.model),
			candidate: null,
			usage: null,
			finish: null,
			facts,
			recorded: false,
		};
		active.add(state);
		return iterate(state, next);
	};
	observer.liveCalls = () => {
		let since = 0;
		for (const state of active) since = since === 0 ? state.startedAt : Math.min(since, state.startedAt);
		return { count: active.size, since, ms: since > 0 ? Date.now() - since : 0 };
	};
	return observer;
}

/**
 * Register the collector and its one same-origin snapshot route.
 * @param ctx - Host plugin context.
 * @param config - the plugin's reactive config proxy.
 */
function apply(ctx, config) {
	const cfg = () => readConfig(config);
	const logger = ctx.logger;
	const gateway = createGatewayReader(ctx, cfg, logger);
	const store = createRecordStore(cfg, logger);
	const decisionReader = createDecisionReader(ctx, gateway, logger);
	const observer = createObserver({ cfg, gateway, store });
	const readSessionTitles = createSessionTitleReader(ctx, logger);

	ctx.on("llm/stream", observer);
	ctx.on("settings/document-updated", () => {
		gateway.invalidate();
		invalidateLivePrices(ctx);
	});
	ctx.on("loader/volatile-update", () => {
		gateway.invalidate();
		invalidateLivePrices(ctx);
	});
	ctx.on("app-boot/config-reload", () => {
		gateway.invalidate();
		invalidateLivePrices(ctx);
	});

	ctx.inject(["webServer"], (webCtx) => {
		webCtx.effect(() => webCtx.webServer.register({
			kind: "exact",
			path: SNAPSHOT_PATH,
			handler: async (req, res) => {
				if (req.method !== "GET") {
					res.writeHead(405, { allow: "GET" });
					res.end();
					return;
				}
				if (String(req.headers["sec-fetch-site"] ?? "") === "cross-site") {
					res.writeHead(403);
					res.end();
					return;
				}
				try {
					const url = new URL(req.url ?? SNAPSHOT_PATH, "http://localhost");
					// Manual mode can be opened before the new models have been saved.
					// Quote just the draft IDs without loading any session history.
					if (url.searchParams.has("quote")) {
						const tiers = Object.fromEntries(TIERS.map((tier) => [tier, { model: url.searchParams.get(tier) ?? "" }]));
						const { prices } = effectiveTierPrices(tiers, {}, true, BUNDLED_PRICES.table, BUNDLED_PRICES.fallback);
						respondJson(res, 200, { ok: true, prices });
						return;
					}
					const range = normalizeRange(url.searchParams.get("range") ?? "all");
					const sessionSort = normalizeSessionSort(url.searchParams.get("sessionSort"));
					const sessionLimit = activityLimit(url.searchParams.get("sessionLimit"));
					const recentLimit = activityLimit(url.searchParams.get("recentLimit"));
					const delegationLimit = activityLimit(url.searchParams.get("delegationLimit"));
					const decisions = await decisionReader.get();
					const snapshot = buildSnapshot({
						cfg, store, gateway, range, configFile: null,
						sessionSort, sessionLimit, recentLimit, delegationLimit,
						settings: liveMonitorSettings(ctx, cfg),
						decisions,
						pending: observer.liveCalls(),
					});
					snapshot.sessionTitles = await readSessionTitles(snapshot.sessions.map((row) => row.sessionId));
					respondJson(res, 200, snapshot);
				} catch (error) {
					respondJson(res, 500, {
						ok: false,
						error: String(error?.message ?? error),
					});
				}
			},
		}), "model-route-monitor: snapshot route");

		webCtx.effect(() => webCtx.webServer.register({
			kind: "exact",
			path: PREVIEW_PATH,
			handler: (req, res) => {
				if (req.method !== "GET") {
					res.writeHead(405, { allow: "GET" });
					res.end();
					return;
				}
				try {
					const html = previewHtml(req.url ?? PREVIEW_PATH);
					res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
					res.end(html);
				} catch (error) {
					res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
					res.end(String(error?.message ?? error));
				}
			},
		}), "model-route-monitor: standalone preview");

	});
}

export {
	apply as monitorApply, readConfig, readTiers, readRecord, buildSnapshot,
	createSessionTitleReader, SNAPSHOT_PATH, PREVIEW_PATH,
};
