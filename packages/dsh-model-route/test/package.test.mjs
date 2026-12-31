/**
 * Static bundle checks: one package carries the host kernel, the models card,
 * the Plugins-page price settings and the right-sidebar cost monitor.
 * Run: node test/package.test.mjs
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const pkg = JSON.parse(read("package.json"));
const patch = read("cordis.patch.yml");
const zh = JSON.parse(read("locale/zh.json"));
const en = JSON.parse(read("locale/en.json"));
const client = read("lib/client.js");
const host = read("lib/index.js");
const gateway = read("lib/gateway.js");
const monitor = read("lib/monitor.js");
const icon = read("icon.svg");

assert.equal(pkg.name, "@ochprince/dsh-model-route");
assert.equal(pkg.type, "module");
assert.equal(pkg.dsh.bundle.patch, "./cordis.patch.yml");
assert.equal(pkg.dsh.client.platform, "web");
assert.ok(pkg.exports["."]);
assert.ok(pkg.exports["./client"]);
assert.ok(pkg.exports["./icon"]);
assert.ok(pkg.exports["./locale/*.json"]);
assert.ok(pkg.files.includes("lib/index.js"));
assert.ok(pkg.files.includes("lib/gateway.js"));
assert.ok(pkg.files.includes("lib/monitor.js"));
assert.ok(pkg.files.includes("lib/client.js"));
assert.ok(pkg.files.includes("lib/model.js"));
assert.ok(pkg.files.includes("data/prices.json"));
assert.ok(pkg.files.includes("icon.svg"));
assert.ok(pkg.files.includes("locale/*.json"));
assert.ok(pkg.files.includes("docs"));
assert.match(patch, /id: llm-model-route/);
assert.match(patch, /@ochprince\/dsh-model-route/);
assert.ok(zh.meta.title && zh.meta.description);
assert.ok(en.meta.title && en.meta.description);
assert.ok(existsSync(new URL(zh.meta.detail, root)));
assert.ok(existsSync(new URL(en.meta.detail, root)));
assert.ok(icon.startsWith("<svg") && icon.includes("</svg>"));
assert.ok(statSync(new URL("icon.svg", root)).size < 256 * 1024);
// The bundle icon and the in-app cost monitor mark are one drawing: the SVG
// artwork reuses every MonitorIcon path verbatim, so the two cannot drift.
assert.match(icon, /viewBox="0 0 24 24"/);
for (const d of [
	"M4 19.5V5.5",
	"M4 19.5h16",
	"M7.2 16v-3.4",
	"M12 16V9.2",
	"M16.8 16V6.9",
	"M7.2 10.4 12 7.2l4.8-2.7",
]) {
	assert.ok(icon.includes(`d="${d}"`), `plugin icon reuses the monitor path ${d}`);
	assert.ok(client.includes(`d: "${d}"`), `monitor icon draws the shared path ${d}`);
}
assert.match(icon, /<circle cx="16\.8" cy="4\.5" r="1\.1"/);
assert.match(client, /h\("circle", \{ cx: 16\.8, cy: 4\.5, r: 1\.1/);

assert.match(client, /window\.__ModuleLoader__\.load/);
assert.match(client, /id: "@ochprince\/dsh-model-route"/);
assert.match(client, /settings\.models\.provider-card/);
assert.match(client, /plugins\.bundle\.config/);
assert.match(client, /sidebar\.right\.pane\.tab/);
assert.match(client, /conversation\.session\.header\.utilities/);
assert.match(client, /ENTRY_ID = "llm-model-route"/);
assert.doesNotMatch(client, /dsh-client-ui-primitives/);
assert.doesNotMatch(client, /open-config/);
assert.doesNotMatch(client, /openConfig/);

assert.match(host, /gatewayApply/);
assert.match(host, /monitorApply/);
assert.match(gateway, /prices: z\.dict\(PriceSchema\)/);
assert.match(gateway, /autoPrices: z\.boolean\(\)\.default\(true\)/);
assert.match(monitor, /model-route-monitor\/snapshot/);
assert.match(monitor, /llm\/stream/);
assert.doesNotMatch(monitor, /open-config/);
assert.match(client, /autoPrices/);
assert.ok(existsSync(new URL("data/prices.json", root)));
assert.ok(statSync(new URL("data/prices.json", root)).size > 0);

console.log("model-route package: static checks passed");
