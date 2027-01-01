/**
 * Static bundle checks: one package carries the host kernel, the models card,
 * its price editor and the right-sidebar cost monitor.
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
const logo = read("assets/logo.svg");

assert.equal(pkg.name, "@ochprince/dsh-model-route");
assert.equal(pkg.type, "module");
assert.equal(pkg.dsh.bundle.patch, "./cordis.patch.yml");
assert.equal(pkg.dsh.client.platform, "web");
assert.ok(pkg.exports["."]);
assert.ok(pkg.exports["./client"]);
assert.ok(pkg.exports["./icon"]);
assert.equal(pkg.exports["./logo"], "./assets/logo.svg");
assert.ok(pkg.exports["./locale/*.json"]);
assert.ok(pkg.files.includes("lib/index.js"));
assert.ok(pkg.files.includes("lib/gateway.js"));
assert.ok(pkg.files.includes("lib/monitor.js"));
assert.ok(pkg.files.includes("lib/client.js"));
assert.ok(pkg.files.includes("lib/model.js"));
assert.ok(pkg.files.includes("data/prices.json"));
assert.ok(pkg.files.includes("icon.svg"));
assert.ok(pkg.files.includes("assets/logo.svg"));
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
// The plugin-row icon is the original artwork centered at 68%, so its visible
// mark matches the built-in plugins' optical size.
assert.ok(icon.includes('transform="translate(3.84 3.84) scale(0.68)"'));
assert.ok(icon.includes('stroke-width="4.8"'));
assert.ok(client.includes("strokeWidth: 4.8"));
for (const d of [
	"M4.3 18.5V6.3M19.7 18.5V14.2",
	"M4.3 6.3L11.7 13.8",
	"M11.7 13.8L19.2 6.1",
]) {
	assert.ok(icon.includes(`d="${d}"`), `plugin icon reuses the monitor path ${d}`);
	assert.ok(client.includes(`d: "${d}"`), `monitor icon draws the shared path ${d}`);
}
assert.match(icon, /<circle cx="19\.2" cy="6\.1" r="3\.4"/);
assert.match(client, /h\("circle", \{ cx: 19\.2, cy: 6\.1, r: 3\.4/);

// The brand asset keeps the original proportions and colors; the cost monitor
// reuses the same artwork in color instead of a monochrome glyph.
assert.ok(!logo.includes("scale(0.68)"), "brand asset keeps the original proportions");
assert.ok(logo.includes('stroke-width="4.8"'));
const monitorIconSource = client.slice(client.indexOf("function MonitorIcon"), client.indexOf("function ConfigIcon"));
assert.ok(monitorIconSource.includes("linearGradient"));
assert.ok(monitorIconSource.includes("React.useId"));
assert.equal(monitorIconSource.includes("currentColor"), false, "cost monitor mark uses the brand colors");
for (const color of ["#405DE9", "#809FFF", "#70ADFF", "#527EFF", "#3956DA", "#577EFF", "#46CAFA", "#69F2D9", "#28C4DF"]) {
	assert.ok(logo.includes(color), `brand asset keeps ${color}`);
	assert.ok(monitorIconSource.includes(color), `cost monitor icon keeps ${color}`);
}
// npm renders the package README left-aligned, so the package READMEs stay
// without a standalone logo; the centered root READMEs host the brand mark.
for (const readme of ["README.md", "README.zh.md"]) {
	assert.ok(!read(readme).includes("assets/logo.svg"), `${readme} stays without a logo`);
}

assert.match(client, /window\.__ModuleLoader__\.load/);
assert.match(client, /id: "@ochprince\/dsh-model-route"/);
assert.match(client, /settings\.models\.provider-card/);
assert.match(client, /plugins\.bundle\.config/);
assert.match(client, /data-model-route-config-guide/);
assert.match(client, /sidebar\.right\.pane\.tab/);
assert.match(client, /conversation\.session\.header\.utilities/);
assert.match(client, /const NS = "llm-model-route"/);
assert.ok(pkg.files.includes("lib/probe.js"));
assert.match(gateway, /model-route\/tier-test/);
assert.match(gateway, /body\?\.probe === "tier"/);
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
