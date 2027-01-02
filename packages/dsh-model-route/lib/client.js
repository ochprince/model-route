window.__ModuleLoader__.load({
	id: "@ochprince/dsh-model-route",
	factory: (require) => {
		const panel = (() => {
			var module = { exports: {} };
			var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react_jsx_runtime = require("react/jsx-runtime");
		let react = require("react");
		//#region lib/client/constants.js
		/**
		 * ModelRoute 智能模型路由的可视化配置面板（浏览器半边）。
		 *
		 * 挂载点：Models 设置页 provider 卡片扩展区（keyed slot
		 * `settings.models.provider-card`，key = 网关条目的 settingsNs）。
		 * 读写通道：共享 settings 文档（configForms 服务）——只编辑网关 Config 的
		 * volatile 字段（tiers / enableRouter / router / prices / autoPrices），保存即写入 profile
		 * 的 cordis.patch 并热更新生效；判定模型 API Key 通过凭据服务存储，值不过回传。
		 * 判定端点按家族固定（JEV 走 System One，StartLux 走 decisions），面板不暴露线协议；
		 * 代理不常用，收在卡片底部并可折叠。
		 */
		const NS = "llm-model-route";
		const ROUTE = "model-route";
		const TIERS = ["opus", "sonnet", "haiku"];
		/** Host route that runs one real judge call for the staged form values. */
		const JUDGE_TEST_PATH = "/model-route/judge-test";
		const JUDGE_KINDS = ["jev", "startlux"];
		const JUDGE_KIND_LABELS = { jev: "JEV（TypeSafe System One）", startlux: "StartLux（结构化判定）" };
		const JUDGE_KEY_ENVS = { jev: "JEV_API_KEY", startlux: "BAMBOO_API_KEY" };
		/** Each family has exactly one endpoint shape; no wire protocol choice. */
		const JUDGE_ENDPOINT_HINTS = {
			jev: "自动补 /v1/systemone",
			startlux: "自动补 /v1/decisions",
		};
		const JUDGE_MODEL_PLACEHOLDERS = { jev: "jev-latest", startlux: "startlux-decision-27b-autothink" };
		const TIER_LABELS = {
			opus: "Opus 档",
			sonnet: "Sonnet 档",
			haiku: "Haiku 档",
		};
		const TIER_HINTS = {
			opus: "复杂推理 / 长任务",
			sonnet: "日常编码 / 默认",
			haiku: "轻量快速任务",
		};
		const AUX_PURPOSES = [
			["compaction", "会话压缩"],
			["session-title", "会话标题"],
		];
		//#endregion
		//#region lib/client/styles.js
		const card = {
			borderTop: "0.5px solid var(--dsw-alias-border-l3)",
			marginTop: 2,
			paddingTop: 12,
			display: "flex",
			flexDirection: "column",
			gap: 12,
		};
		const sectionTitle = {
			margin: 0,
			fontSize: 13,
			fontWeight: 500,
			lineHeight: "20px",
			color: "var(--dsw-alias-label-primary)",
		};
		const hint = {
			margin: 0,
			fontSize: 12,
			lineHeight: "18px",
			color: "var(--dsw-alias-label-tertiary)",
		};
		const hintWarn = {
			...hint,
			color: "var(--dsw-alias-state-warn-label)",
		};
		const tierGrid = { display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 6 };
		const editorCSS = `
.mr-editor{container-type:inline-size}
.mr-judge{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))}
.mr-tier-row{display:grid;grid-template-columns:130px minmax(0,1fr);align-items:center;gap:12px;padding:9px 12px;border:1px solid var(--dsw-alias-border-l3);border-radius:10px}
.mr-fields{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}
.mr-mode{display:flex;margin-left:auto;padding:3px;background:color-mix(in srgb,currentColor 6%,transparent);border-radius:9px}
.mr-mode button{background:none;color:var(--dsw-alias-label-secondary);border:none;border-radius:6px;font:inherit;font-size:12px;padding:4px 12px;cursor:pointer}
.mr-mode button[aria-pressed=true]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 1px 3px #0001}
@container (max-width:465px){.mr-judge{grid-template-columns:minmax(0,1fr)}.mr-tier-row{grid-template-columns:minmax(0,1fr);gap:6px}.mr-tier-row>div:first-child{display:flex;gap:8px;align-items:center}}
`;
		const field = {
			display: "flex",
			flexDirection: "column",
			gap: 4,
			minWidth: 0,
		};
		const label = {
			fontSize: 12,
			lineHeight: "17px",
			color: "var(--dsw-alias-label-secondary)",
		};
		const input = {
			boxSizing: "border-box",
			width: "100%",
			height: 30,
			padding: "0 8px",
			fontSize: 13,
			fontFamily: "inherit",
			color: "var(--dsw-alias-label-primary)",
			background: "var(--dsw-alias-interactive-bg)",
			border: "0.5px solid var(--dsw-alias-border-l3)",
			borderRadius: 8,
		};
		const rowInline = {
			display: "flex",
			alignItems: "center",
			gap: 8,
			flexWrap: "wrap",
		};
		const footer = {
			display: "flex",
			alignItems: "center",
			gap: 8,
			flexWrap: "wrap",
		};
		const noticeOk = {
			margin: 0,
			fontSize: 12,
			lineHeight: "18px",
			color: "var(--dsw-alias-state-success-primary)",
		};
		const noticeBad = {
			margin: 0,
			fontSize: 12,
			lineHeight: "18px",
			color: "var(--dsw-alias-state-error-primary)",
		};
		const grid2 = {
			display: "grid",
			gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
			gap: 8,
		};
		const proxySection = {
			borderTop: "0.5px solid var(--dsw-alias-border-l3)",
			paddingTop: 10,
			display: "flex",
			flexDirection: "column",
			gap: 8,
		};
		const proxyHead = {
			display: "flex",
			alignItems: "center",
			gap: 8,
			flexWrap: "wrap",
		};
		//#endregion
		//#region lib/client/util.js
		/** Read a nested path from a plain object; absence yields undefined. */
		function getPath(value, path) {
			let current = value;
			for (const key of path) {
				if (current === null || typeof current !== "object") return undefined;
				current = current[key];
			}
			return current;
		}
		/** Treat blank strings as absent so cleared drafts unset the field. */
		function textAt(value, path) {
			const raw = getPath(value, path);
			return typeof raw === "string" ? raw : "";
		}
		/**
		 * A safe one-line summary of a proxy value: scheme and host only. The
		 * userinfo (which may carry a password) is never echoed back to the page.
		 * A bare `host:port` is summarized as HTTP, matching how the host parses it.
		 */
		function proxySummary(raw) {
			const text = String(raw ?? "").trim();
			if (text === "") return "";
			try {
				const scheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `http://${text}`;
				const url = new URL(scheme);
				return `${url.protocol}//${url.host}`;
			} catch {
				return "已配置";
			}
		}
		//#endregion
		//#region lib/client/hooks.js
		/** Subscribe one config form controller's snapshot into component state. */
		function useFormSnapshot(form) {
			const [snapshot, setSnapshot] = react.useState(() => (form ? form.getSnapshot() : null));
			react.useEffect(() => {
				if (!form) return undefined;
				setSnapshot(form.getSnapshot());
				return form.subscribe(() => {
					setSnapshot(form.getSnapshot());
				});
			}, [form]);
			return snapshot;
		}
		/**
		 * Unwrap one `models/catalog` answer. Host remotes answer with a
		 * `{ok, value}` envelope (never the bare catalog), and a failed read carries
		 * `{ok: false, error}`; a bare catalog is still tolerated so an older or
		 * plain transport cannot blank the panel.
		 * @param response - the remote answer.
		 * @returns the catalog's groups and isolated provider failures.
		 */
		function catalogOf(response) {
			if (response !== null && typeof response === "object" && response.ok === false) {
				const error = response.error ?? {};
				throw new Error(`${error.code ?? "REMOTE"}: ${error.message ?? "模型目录读取失败"}`);
			}
			const value = response !== null && typeof response === "object" && response.ok === true
				? response.value ?? {}
				: response ?? {};
			return {
				groups: Array.isArray(value.groups) ? value.groups : [],
				failures: Array.isArray(value.failures) ? value.failures : [],
			};
		}
		/**
		 * Load the Host-generation model catalog (provider → models) and keep it
		 * fresh. Provider routes and their model lists register asynchronously
		 * after boot and change whenever settings or credentials do, so the panel
		 * must reload on the Host's invalidations — a one-shot read can capture an
		 * empty catalog and leave every select showing only the configured value.
		 * @param remote - the client remote namespace.
		 * @param watch - subscription helper: calls the callback on catalog invalidations and returns a disposer.
		 * @returns catalog state; groups survive reloads so the selects do not flicker.
		 */
		function useCatalog(remote, watch) {
			const [state, setState] = react.useState({ status: "idle", groups: [], failures: [] });
			const [tick, setTick] = react.useState(0);
			react.useEffect(() => {
				if (typeof watch !== "function") return undefined;
				return watch(() => {
					setTick((value) => value + 1);
				});
			}, [watch]);
			react.useEffect(() => {
				let alive = true;
				setState((previous) => (previous.status === "ready"
					? previous
					: { status: "loading", groups: previous.groups, failures: previous.failures }));
				remote.models.catalog().then((response) => {
					if (!alive) return;
					const catalog = catalogOf(response);
					setState({
						status: "ready",
						groups: catalog.groups,
						failures: catalog.failures,
					});
				}).catch((error) => {
					if (!alive) return;
					setState((previous) => ({
						status: "error",
						groups: previous.groups,
						failures: previous.failures,
						error,
					}));
				});
				return () => {
					alive = false;
				};
			}, [remote, tick]);
			return state;
		}
		/** Track one credential reference's configured state (presence only). */
		function useCredential(remote, ref, revision) {
			const [state, setState] = react.useState(null);
			react.useEffect(() => {
				let alive = true;
				if (!ref) {
					setState(null);
					return undefined;
				}
				remote.credentials.describe([ref]).then((response) => {
					if (!alive) return;
					setState(response.ok ? response.value?.[ref] ?? null : null);
				}).catch(() => {
					if (alive) setState(null);
				});
				return () => {
					alive = false;
				};
			}, [remote, ref, revision]);
			return state;
		}
		//#endregion
		//#region lib/client/controls.js
		/** A small neutral/quiet status tag owned by this plugin. */
		function Tag(props) {
			const quiet = props.tone === "quiet";
			return react_jsx_runtime.jsx("span", {
				style: {
					display: "inline-flex",
					alignItems: "center",
					height: 20,
					padding: "0 6px",
					borderRadius: 6,
					fontSize: 11,
					lineHeight: "20px",
					whiteSpace: "nowrap",
					color: quiet ? "var(--dsw-alias-label-tertiary)" : "var(--dsw-alias-label-secondary)",
					background: quiet ? "transparent" : "color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent)",
					border: quiet ? "0.5px solid var(--dsw-alias-border-l3)" : "none",
				},
				children: props.children,
			});
		}
		/** A compact theme-aware button matching the surrounding settings card. */
		function Button(props) {
			const primary = props.variant === "primary";
			const rest = { ...props };
			delete rest.variant;
			delete rest.size;
			return react_jsx_runtime.jsx("button", {
				type: "button",
				...rest,
				style: {
					boxSizing: "border-box",
					height: props.size === "sm" ? 28 : 32,
					padding: "0 12px",
					borderRadius: 8,
					fontSize: 12.5,
					fontFamily: "inherit",
					cursor: props.disabled === true ? "default" : "pointer",
					opacity: props.disabled === true ? 0.45 : 1,
					color: primary ? "#fff" : "var(--dsw-alias-label-primary)",
					background: primary ? "var(--dsw-alias-brand-primary,#3b82f6)" : "transparent",
					border: primary
						? "0.5px solid var(--dsw-alias-brand-primary,#3b82f6)"
						: "0.5px solid var(--dsw-alias-border-l2)",
				},
			});
		}
		/** One labelled text input. */
		function TextField(props) {
			return react_jsx_runtime.jsxs("label", {
				style: field,
				children: [
					react_jsx_runtime.jsx("span", { style: label, children: props.label }),
					react_jsx_runtime.jsx("input", {
						style: input,
						type: "text",
						value: props.value,
						placeholder: props.placeholder ?? "",
						disabled: props.disabled === true,
						onChange: (event) => props.onChange(event.target.value),
					}),
					props.hint ? react_jsx_runtime.jsx("span", { style: hint, children: props.hint }) : null,
				],
			});
		}
		/** One labelled password input (write-only secret draft). */
		function SecretField(props) {
			return react_jsx_runtime.jsxs("label", {
				style: field,
				children: [
					react_jsx_runtime.jsxs("span", {
						style: rowInline,
						children: [
							react_jsx_runtime.jsx("span", { style: label, children: props.label }),
							props.configured === true ? react_jsx_runtime.jsx(Tag, { tone: "neutral", children: "已配置" }) : react_jsx_runtime.jsx(Tag, { tone: "quiet", children: "未配置" }),
						],
					}),
					react_jsx_runtime.jsx("input", {
						style: input,
						type: "password",
						autoComplete: "new-password",
						value: props.value,
						placeholder: props.configured === true ? "输入新值以替换" : "粘贴 API Key",
						disabled: props.disabled === true,
						onChange: (event) => props.onChange(event.target.value),
					}),
					props.hint ? react_jsx_runtime.jsx("span", { style: hint, children: props.hint }) : null,
				],
			});
		}
		/** One labelled select. `options` is a list of {value, label}. */
		function SelectField(props) {
			return react_jsx_runtime.jsxs("label", {
				style: field,
				children: [
					react_jsx_runtime.jsx("span", { style: label, children: props.label }),
					react_jsx_runtime.jsx("select", {
						style: input,
						value: props.value,
						disabled: props.disabled === true,
						onChange: (event) => props.onChange(event.target.value),
						children: props.options.map((option) => react_jsx_runtime.jsx("option", {
							value: option.value,
							disabled: option.disabled === true,
							children: option.label,
						}, option.value)),
					}),
					props.hint ? react_jsx_runtime.jsx("span", { style: hint, children: props.hint }) : null,
				],
			});
		}
		/**
		 * Provider choices for one tier slot. The gateway's own route is excluded:
		 * upstream must be another provider, or the gateway would route to itself.
		 * A configured value the catalog no longer offers still displays.
		 */
		function providerChoices(groups, current) {
			const options = groups
				.filter((group) => group.id !== ROUTE)
				.map((group) => ({ value: group.id, label: group.name }));
			if (current !== "" && !options.some((option) => option.value === current)) {
				options.push({ value: current, label: `${current}（配置文件指定）` });
			}
			if (options.length === 0) options.push({ value: "", label: "（模型目录未就绪）" });
			return options;
		}

		/** Provider select + model select fed by the detected catalog. Values the
		 * catalog does not know (set in the config file) still display. */
		function ModelPicker(props) {
			const { disabled, providerValue, modelValue, groups, onProvider, onModel } = props;
			const providerOptions = providerChoices(groups, providerValue);
			if (providerOptions[0]?.value !== "") providerOptions.unshift({ value: "", label: "选择提供商" });
			const group = groups.find((candidate) => candidate.id === providerValue);
			const modelOptions = (group?.models ?? []).map((model) => ({
				value: model.id,
				label: model.name && model.name !== model.id ? `${model.name}（${model.id}）` : model.id,
			}));
			if (modelValue !== "" && !modelOptions.some((option) => option.value === modelValue)) {
				modelOptions.push({ value: modelValue, label: `${modelValue}（配置文件指定）` });
			}
			if (modelOptions.length > 0 || !providerValue) {
				modelOptions.unshift({ value: "", label: "选择模型" });
			} else {
				modelOptions.push({ value: "", label: "（该提供商暂无目录模型）" });
			}
			return react_jsx_runtime.jsxs(react.Fragment, {
				children: [
					react_jsx_runtime.jsx(SelectField, {
						label: props.providerLabel ?? "提供商",
						value: providerValue,
						options: providerOptions,
						disabled,
						onChange: onProvider,
					}),
					react_jsx_runtime.jsx(SelectField, {
						label: props.modelLabel ?? "模型",
						value: modelValue,
						options: modelOptions,
						disabled: disabled || providerValue === "",
						onChange: onModel,
					}),
				],
			});
		}
		//#endregion
		//#region lib/client/sections.js
		const PRICE_FIELDS = { input: "输入", output: "输出", cacheRead: "缓存读" };
		const h = react.createElement;

		function tierTarget(current, draft, tier) {
			const read = (key) => String(draft[`tiers.${tier}.${key}`] ?? current?.tiers?.[tier]?.[key] ?? "").trim();
			return { tier, provider: read("provider"), model: read("model"), reasoningEffort: read("reasoningEffort") };
		}

		function TierRow({ tier, detail, children }) {
			return h("div", { className: "mr-tier-row" },
				h("div", { style: { minWidth: 0 } },
					h("div", { style: sectionTitle }, TIER_LABELS[tier]),
					detail && h("div", { style: { ...hint, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }, title: detail }, detail)),
				h("div", { className: "mr-fields" }, children));
		}

		function TierCard({ tier, draft, current, groups, disabled, setDraft }) {
			const { provider, model } = tierTarget(current, draft, tier);
			return h(TierRow, { tier, detail: TIER_HINTS[tier] },
				h(ModelPicker, {
					disabled, groups, providerValue: provider, modelValue: model,
					onProvider: (next) => {
						setDraft(`tiers.${tier}.provider`, next);
						setDraft(`tiers.${tier}.model`, "");
					},
					onModel: (next) => setDraft(`tiers.${tier}.model`, next),
				}));
		}

		// Only seed a first manual draft. A saved zero is also a valid override.
		function usePriceSeed(current, draft, automatic) {
			const [quote, setQuote] = react.useState(null);
			const needsQuote = !automatic && !TIERS.some((tier) => current?.prices?.[tier] != null);
			const query = needsQuote ? new URLSearchParams(TIERS.map((tier) => [tier, tierTarget(current, draft, tier).model])).toString() : "";
			react.useEffect(() => {
				if (!query) return;
				const controller = new AbortController();
				fetch(`/model-route-monitor/snapshot?quote=1&${query}`, {
					signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]), cache: "no-store",
				}).then((response) => response.json()).then((payload) => {
					if (!payload.ok || !payload.prices) throw new Error();
					if (!controller.signal.aborted) setQuote({ query, prices: payload.prices });
				}).catch(() => {
					if (!controller.signal.aborted) setQuote({ query, failed: true });
				});
				return () => controller.abort();
			}, [query]);
			if (!query) return { prices: current?.prices };
			return quote?.query === query ? quote : { pending: true };
		}

		function Prices({ draft, current, automatic, seed, disabled, setDraft }) {
			return h(react.Fragment, null,
				h("div", { style: rowInline },
					h("h3", { style: sectionTitle }, "档位单价"),
					h("span", { style: hint }, "USD / 百万 token"),
					h("div", { className: "mr-mode", role: "group", "aria-label": "价格模式" },
						[true, false].map((auto) => h("button", {
							key: String(auto), type: "button", disabled,
							"aria-pressed": automatic === auto, onClick: () => setDraft("autoPrices", auto),
						}, auto ? "自动" : "手动")))),
				!automatic && seed.failed && h("p", { role: "status", style: hintWarn }, "未能加载参考单价，请手动填写。"),
				!automatic && h("div", { style: tierGrid }, TIERS.map((tier) =>
					h(TierRow, { tier, key: tier, detail: tierTarget(current, draft, tier).model },
						Object.entries(PRICE_FIELDS).map(([key, name]) => {
							const path = `prices.${tier}.${key}`;
							return h("label", { style: field, key },
								h("span", { style: label }, name),
								h("input", {
									style: input, type: "number", min: 0, step: "any", inputMode: "decimal",
									"aria-label": `${TIER_LABELS[tier]} ${name}`,
									value: draft[path] ?? seed.prices?.[tier]?.[key] ?? (seed.pending || seed.failed ? "" : 0),
									disabled: disabled || seed.pending, placeholder: seed.pending ? "…" : "",
									onChange: (event) => setDraft(path, event.target.value),
								}));
						})))));
		}

		function planPrices(current, draft, seed, ops, invalid) {
			if ("autoPrices" in draft) ops.push({ op: "set", path: ["autoPrices"], value: draft.autoPrices });
			if ((draft.autoPrices ?? current?.autoPrices) !== false) return;
			for (const tier of TIERS) {
				for (const [field, name] of Object.entries(PRICE_FIELDS)) {
					const path = ["prices", tier, field];
					const key = path.join(".");
					if (!(key in draft) && !("autoPrices" in draft)) continue;
					const raw = draft[key] ?? seed?.[tier]?.[field] ?? current?.prices?.[tier]?.[field] ?? (seed ? 0 : "");
					const value = Number(raw);
					if (!String(raw).trim() || !Number.isFinite(value) || value < 0) {
						invalid.push(`${TIER_LABELS[tier]}的${name}单价需为非负数字`);
					} else {
						ops.push({ op: "set", path, value });
					}
				}
			}
		}

		const TEST_ROUTER_FIELDS = [
			"baseURL", "model", "proxy", "provider", "prompt",
			"temperature", "timeoutMs", "maxRequestChars", "thinkMode", "thinkBudget",
			"gate", "mix", "noneThreshold",
		];

		/**
		 * The family the form is editing: the staged selector, else the saved one.
		 * Each family's endpoint lives in its own `router.<family>` entry, so a
		 * switch simply displays the other entry — nothing is banked or restored.
		 */
		function judgeKindOfDraft(current, draft) {
			// `enableRouter` is a TOP-LEVEL config field (not inside `router`).
			// The legacy `router.enableRouter` draft key is only read so a panel
			// that was mid-edit when this fix loaded keeps rendering the family
			// it had staged; buildPlan never writes that path.
			const raw = draft["enableRouter"] ?? draft["router.enableRouter"]
				?? getPath(current, ["enableRouter"]) ?? getPath(current, ["router", "enableRouter"]);
			return raw === "startlux" ? "startlux" : "jev";
		}

		/** The router the form currently describes: the edited family's saved
		 *  entry plus staged edits. The host's test route accepts this flat draft. */
		function routerForTest(current, draft) {
			const kind = judgeKindOfDraft(current, draft);
			const saved = getPath(current, ["router", kind]);
			const router = { kind };
			for (const field of TEST_ROUTER_FIELDS) {
				const path = `router.${kind}.${field}`;
				router[field] = path in draft ? draft[path] : saved?.[field];
			}
			return router;
		}

		/** Judge section: the family select names the entry being edited and,
		 *  once saved, the enabled one; the fields below show that entry. */
		function JudgeSection(props) {
			const { draft, current, disabled, setDraft, keyState } = props;
			const kind = judgeKindOfDraft(current, draft);
			const read = (key) => draft[`router.${kind}.${key}`] ?? getPath(current, ["router", kind, key]);
			const text = (key) => {
				const raw = read(key);
				return typeof raw === "string" ? raw : "";
			};
			return react_jsx_runtime.jsxs("div", {
				className: "mr-judge",
				children: [
					react_jsx_runtime.jsx(SelectField, {
						label: "判定家族",
						value: kind,
						options: JUDGE_KINDS.map((value) => ({ value, label: JUDGE_KIND_LABELS[value] })),
						disabled,
						onChange: (next) => {
							setDraft("enableRouter", next);
							// the staged key draft belongs to the family being left
							setDraft("@key", "");
						},
					}),
					react_jsx_runtime.jsx(TextField, {
						label: "API 地址",
						value: text("baseURL"),
						placeholder: kind === "jev" ? "https://api.typesafe.ai/v1" : "https://api.bamboonode.dev/v1",
						disabled,
						hint: JUDGE_ENDPOINT_HINTS[kind],
						onChange: (next) => setDraft(`router.${kind}.baseURL`, next),
					}),
					react_jsx_runtime.jsx(TextField, {
						label: "模型 ID",
						value: text("model"),
						placeholder: JUDGE_MODEL_PLACEHOLDERS[kind],
						disabled,
						onChange: (next) => setDraft(`router.${kind}.model`, next),
					}),
					react_jsx_runtime.jsx(SecretField, {
						label: "判定模型 API Key",
						hint: "按判定家族独立保存，密钥不回显。",
						value: draft["@key"] ?? "",
						configured: keyState?.configured === true,
						disabled,
						onChange: (next) => setDraft("@key", next),
					}),
				],
			});
		}

		/**
		 * Proxy settings for the edited family's judge endpoint. Uncommon enough
		 * to stay collapsed at the bottom of the card; the summary shows the
		 * target host (never credentials) so a configured proxy stays visible.
		 */
		function ProxySection(props) {
			const { value, disabled, onChange } = props;
			const [open, setOpen] = react.useState(false);
			const summary = proxySummary(value);
			return react_jsx_runtime.jsxs("section", {
				style: proxySection,
				children: [
					react_jsx_runtime.jsxs("div", {
						style: proxyHead,
						children: [
							react_jsx_runtime.jsx("h3", { style: sectionTitle, children: "代理（可选）" }),
							summary !== "" ? react_jsx_runtime.jsx(Tag, { tone: "neutral", children: summary }) : null,
							react_jsx_runtime.jsx("span", { style: { flex: 1 } }),
							react_jsx_runtime.jsx(Button, {
								variant: "outline",
								size: "sm",
								disabled,
								"aria-expanded": open,
								onClick: () => setOpen((previous) => !previous),
								children: open ? "收起" : summary !== "" ? "修改" : "设置",
							}),
						],
					}),
					open ? react_jsx_runtime.jsx(TextField, {
						label: "HTTP(S) 代理地址",
						value,
						placeholder: "http://127.0.0.1:7897",
						disabled,
						hint: "仅判定请求；不支持 SOCKS。",
						onChange,
					}) : null,
				],
			});
		}
		/** Auxiliary-purpose tier picks (compaction / session title). */
		function AuxSection(props) {
			const { draft, current, disabled, setDraft } = props;
			const tierOptions = TIERS.map((tier) => ({ value: tier, label: TIER_LABELS[tier] }));
			const auxValue = (purpose) => draft[`auxiliary.${purpose}`] ?? (textAt(current, ["auxiliary", purpose]) || "sonnet");
			return react_jsx_runtime.jsx("div", {
				style: grid2,
				children: AUX_PURPOSES.map(([purpose, name]) => react_jsx_runtime.jsx(SelectField, {
					label: name,
					value: auxValue(purpose),
					options: tierOptions,
					disabled,
					onChange: (next) => setDraft(`auxiliary.${purpose}`, next),
				}, purpose)),
			});
		}
		//#endregion
		//#region lib/client/save.js
		/**
		 * Turn the panel draft into settings document operations.
		 * @returns {ops, secrets, invalid} — invalid lists blocked field labels.
		 */
		function buildPlan(draft, current, seed) {
			const ops = [];
			const secrets = [];
			const invalid = [];
			planPrices(current, draft, seed, ops, invalid);
			for (const tier of TIERS) {
				const base = ["tiers", tier];
				const key = base.join(".");
				const hasProvider = `tiers.${tier}.provider` in draft;
				const hasModel = `tiers.${tier}.model` in draft;
				const hasEffort = `tiers.${tier}.reasoningEffort` in draft;
				const hasFallback = `tiers.${tier}.fallbacks.0.provider` in draft || `tiers.${tier}.fallbacks.0.model` in draft;
				if (!hasProvider && !hasModel && !hasEffort && !hasFallback) continue;
				const provider = String(hasProvider ? draft[`tiers.${tier}.provider`] : textAt(current, [...base, "provider"])).trim();
				const model = String(hasModel ? draft[`tiers.${tier}.model`] : textAt(current, [...base, "model"])).trim();
				const effort = String(hasEffort ? draft[`tiers.${tier}.reasoningEffort`] : textAt(current, [...base, "reasoningEffort"])).trim();
				const fallbackProvider = String(draft[`tiers.${tier}.fallbacks.0.provider`] ?? textAt(current, [...base, "fallbacks", 0, "provider"])).trim();
				const fallbackModel = String(draft[`tiers.${tier}.fallbacks.0.model`] ?? textAt(current, [...base, "fallbacks", 0, "model"])).trim();
				if (hasProvider || hasModel) {
					if (provider === "" && model === "") {
						// clearing the mapping removes the whole tier entry
						ops.push({ op: "unset", path: base });
						continue;
					}
					if (provider === "" || model === "") {
						invalid.push(`${TIER_LABELS[tier] ?? tier} 的提供商与模型需同时填写`);
						continue;
					}
					if (provider === ROUTE) {
						invalid.push(`${TIER_LABELS[tier] ?? tier} 的提供商不能指向网关自身`);
						continue;
					}
					ops.push({ op: "set", path: [...base, "provider"], value: provider });
					ops.push({ op: "set", path: [...base, "model"], value: model });
					if (hasEffort) ops.push(effort === ""
						? { op: "unset", path: [...base, "reasoningEffort"] }
						: { op: "set", path: [...base, "reasoningEffort"], value: effort });
				} else if (hasEffort && provider !== "" && model !== "") {
					ops.push(effort === ""
						? { op: "unset", path: [...base, "reasoningEffort"] }
						: { op: "set", path: [...base, "reasoningEffort"], value: effort });
				}
				if (hasFallback) {
					const existingFallbacks = getPath(current, [...base, "fallbacks"]);
					const rest = Array.isArray(existingFallbacks) ? existingFallbacks.slice(1) : [];
					if (fallbackProvider === "" && fallbackModel === "") {
						if (rest.length > 0) ops.push({ op: "set", path: [...base, "fallbacks"], value: rest });
						else ops.push({ op: "unset", path: [...base, "fallbacks"] });
					} else if (fallbackProvider === "" || fallbackModel === "") {
						invalid.push(`${TIER_LABELS[tier] ?? tier} 的故障转移候选需同时填写提供商与模型`);
					} else if (fallbackProvider === ROUTE) {
						invalid.push(`${TIER_LABELS[tier] ?? tier} 的故障转移候选不能指向网关自身`);
					} else if (provider !== "" && model !== "") {
						ops.push({ op: "set", path: [...base, "fallbacks", 0, "provider"], value: fallbackProvider });
						ops.push({ op: "set", path: [...base, "fallbacks", 0, "model"], value: fallbackModel });
					}
				}
			}
			// Router entries: draft keys are `router.<family>.<field>`, plus the
			// top-level `enableRouter` selector. Blank strings unset the field; the
			// entry itself may stay behind — an all-default entry is inert.
			for (const key of Object.keys(draft)) {
				if (key === "enableRouter" || key === "router.enableRouter") {
					// Top-level selector: `router` is a dict of endpoint entries,
					// so `router.enableRouter` (a string) would fail the plugin's
					// schema validation and reject the whole save.
					ops.push({ op: "set", path: ["enableRouter"], value: draft[key] });
					continue;
				}
				if (!key.startsWith("router.")) continue;
				const segments = key.split("."); // ["router", family, field]
				if (segments.length !== 3) continue;
				// `api` was the chat-protocol selector and is gone: a judge
				// family has exactly one endpoint shape now. Ignore stale drafts
				// instead of resurrecting the retired field.
				if (segments[2] === "api") continue;
				const next = String(draft[key]).trim();
				ops.push(next === ""
					? { op: "unset", path: segments }
					: { op: "set", path: segments, value: next });
			}
			for (const [purpose] of AUX_PURPOSES) {
				if (`auxiliary.${purpose}` in draft) ops.push({ op: "set", path: ["auxiliary", purpose], value: draft[`auxiliary.${purpose}`] });
			}
			// Decision granularity: three top-level/nested fields the panel owns.
			if (typeof draft["@key"] === "string" && draft["@key"].trim() !== "") {
				// the staged key belongs to the family this save enables
				const family = draft["enableRouter"] ?? draft["router.enableRouter"]
					?? (textAt(current, ["enableRouter"]) || "jev");
				const kind = family === "startlux" ? "startlux" : "jev";
				secrets.push({ ref: JUDGE_KEY_ENVS[kind], value: draft["@key"].trim() });
			}
			return { ops, secrets, invalid };
		}
		//#endregion
		//#region lib/client/card.js
		// Harness 0.4 renders this slot even when closed. It exposes neither
		// editing nor onSubmit, and its unknown-adapter footer disables Apply.
		// Limit the bridge to the placeholder for our namespace in this row.
		function TierGatewayCard(props) {
			const entry = props.provider;
			if (entry?.provider !== ROUTE || (entry.settingsNs !== undefined && entry.settingsNs !== NS)) return null;
			const marker = react.useRef(null);
			const [editor, setEditor] = react.useState(null);
			react.useLayoutEffect(() => {
				const row = marker.current.closest("li");
				if (!row) return;
				const sync = () => {
					const placeholder = Array.from(row.querySelectorAll(":scope > div > p"))
						.find((p) => p.textContent.trim().endsWith(`(${NS})`));
					const buttons = placeholder?.nextElementSibling?.querySelectorAll("button");
					setEditor((previous) => {
						if (buttons?.length !== 2) return null;
						const [cancel, apply] = buttons;
						if (previous?.apply === apply) return previous;
						return apply.disabled ? { placeholder, cancel, apply } : null;
					});
				};
				const observer = new MutationObserver(sync);
				observer.observe(row, { childList: true });
				sync();
				return () => observer.disconnect();
			}, []);
			return h(react.Fragment, null, h("span", { hidden: true, ref: marker }),
				editor && h(GatewayEditor, { ...props, editor }));
		}

		function useHostActions(editor, busy, disabled, onSave) {
			react.useLayoutEffect(() => {
				const { apply, cancel, placeholder } = editor;
				const container = placeholder.parentElement;
				const display = container.style.display;
				const submit = (event) => {
					event.preventDefault();
					event.stopPropagation();
					if (!disabled) void onSave();
				};
				placeholder.hidden = true;
				container.style.display = "contents";
				cancel.disabled = busy;
				apply.disabled = disabled;
				apply.addEventListener("click", submit);
				return () => {
					apply.removeEventListener("click", submit);
					apply.disabled = true;
					cancel.disabled = false;
					placeholder.hidden = false;
					container.style.display = display;
				};
			}, [editor, busy, disabled, onSave]);
		}

		async function testModels(current, draft, signal, update) {
			const check = async (id, path, body) => {
				try {
					const response = await fetch(path, {
						method: "POST", headers: { "content-type": "application/json" },
						body: JSON.stringify(body), signal: AbortSignal.any([signal, AbortSignal.timeout(35000)]),
					});
					const raw = await response.text();
					let result;
					try {
						result = raw.trim() === "" ? null : JSON.parse(raw);
					} catch {
						throw new Error(`测试服务返回了无效响应（HTTP ${response.status}）`);
					}
					if (!result?.ok) throw new Error(result?.error ?? `测试请求失败（HTTP ${response.status}）`);
					const score = typeof result.confidence === "number" ? ` · 置信度 ${result.confidence.toFixed(2)}` : "";
					const text = id === "judge" ? `判定为 ${result.tier}${score}` : "正常";
					update(id, { ok: true, text: `${text} · ${(result.ms / 1000).toFixed(1)}s` });
				} catch (error) {
					if (!signal.aborted) update(id, { ok: false, text: error.message || "请求失败" });
				}
			};
			await Promise.all([
				check("judge", JUDGE_TEST_PATH, { ...routerForTest(current, draft), key: draft["@key"] ?? "" }),
				...TIERS.map((tier) => {
					const body = tierTarget(current, draft, tier);
					if (!body.provider || !body.model || body.provider === ROUTE) {
						update(tier, { ok: false, text: "未配置有效的上游模型" });
						return;
					}
					return check(tier, JUDGE_TEST_PATH, { ...body, probe: "tier" });
				}),
			]);
		}

		function TestResults({ results }) {
			return h("div", { role: "status", style: { display: "grid", gap: 5 } },
				["judge", ...TIERS].map((id) => {
					const result = results[id];
					return h("div", { key: id, style: { ...rowInline, overflowWrap: "anywhere" } },
						h("span", { style: { ...label, width: 76 } }, TIER_LABELS[id] ?? "判定模型"),
						h("span", { style: !result ? hint : result.ok ? noticeOk : noticeBad },
							result ? (result.ok ? "" : "失败 · ") + result.text : "测试中…"));
				}));
		}

		function GatewayEditor(props) {
			const { editor } = props;
			const remote = props.remote;
			const forms = props.forms;
			const form = forms?.get?.(NS) ?? null;
			const snapshot = useFormSnapshot(form);
			const catalog = useCatalog(remote, props.watch);
			const value = snapshot?.value ?? null;
			const [draft, setDraftState] = react.useState({});
			// The family the form is *showing*: a staged switch must retarget the
			// key presence check and the proxy section, not just the fields.
			const cardKind = judgeKindOfDraft(value, draft);
			const keyRef = JUDGE_KEY_ENVS[cardKind];
			const keyState = useCredential(remote, keyRef);
			const [busy, setBusy] = react.useState(false);
			const [testing, setTesting] = react.useState(false);
			const [notice, setNotice] = react.useState(null);
			const [results, setResults] = react.useState(null);
			const request = react.useRef(null);
			react.useEffect(() => () => request.current?.abort(), []);
			const writable = snapshot?.writable === true && snapshot.status === "ready";
			const disabled = !writable || busy || testing;
			const automatic = (draft.autoPrices ?? value?.autoPrices) !== false;
			const seed = usePriceSeed(value, draft, automatic);
			const setDraft = react.useCallback((key, next) => {
				setNotice(null);
				if (key !== "autoPrices" && !key.startsWith("prices.")) setResults(null);
				setDraftState((previous) => ({ ...previous, [key]: next }));
			}, []);
			const onTest = async () => {
				if (testing) return;
				setTesting(true);
				setResults({});
				setNotice(null);
				const controller = new AbortController();
				request.current = controller;
				try {
					await testModels(value, draft, controller.signal, (id, result) => {
						setResults((previous) => ({ ...previous, [id]: result }));
					});
				} finally {
					setTesting(false);
				}
			};
			const onSave = async () => {
				if (!form || busy) return;
				const plan = buildPlan(draft, value, seed.prices);
				if (plan.invalid.length > 0) {
					setNotice({ ok: false, text: plan.invalid.join("；") });
					return;
				}
				setBusy(true);
				setNotice(null);
				let ok = true;
				// The key may only be stored once the config it belongs to landed;
				// otherwise a rejected save leaves an orphan credential behind and
				// the next "test" call appears to work against a config that was
				// never written.
				let configAccepted = true;
				const failures = [];
				try {
					if (plan.ops.length > 0) {
						const landed = await form.mutate(plan.ops);
						if (!landed) {
							ok = false;
							configAccepted = false;
							failures.push("配置未被接受，请重试");
						}
					}
					if (configAccepted) for (const secret of plan.secrets) {
						try {
							const response = await remote.credentials.set(secret.ref, secret.value);
							if (response !== null && typeof response === "object" && response.ok === false) {
								throw new Error(response.error?.message ?? "凭据服务拒绝了写入");
							}
						} catch (error) {
							ok = false;
							failures.push(`凭据 ${secret.ref} 保存失败：${error instanceof Error ? error.message : String(error)}`);
						}
					}
				} catch (error) {
					ok = false;
					failures.push(error instanceof Error ? error.message : String(error));
				} finally {
					setBusy(false);
				}
				if (ok) {
					// The host owns the open row. Dismiss it only after all writes land.
					editor.cancel.disabled = false;
					editor.cancel.click();
				} else {
					setNotice({ ok: false, text: failures.join("；") });
				}
			};
			useHostActions(editor, busy, disabled || seed.pending || !Object.keys(draft).length, onSave);
			if (snapshot !== null && snapshot.status !== "ready" && snapshot.status !== "loading") {
				return react_jsx_runtime.jsx("div", { style: card, children: react_jsx_runtime.jsx("p", { style: hintWarn, role: "status", children: "设置文档不可用。" }) });
			}
			return react_jsx_runtime.jsxs("div", {
				style: card, className: "mr-editor",
				children: [
					h("style", null, editorCSS),
					react_jsx_runtime.jsx("h3", { style: sectionTitle, children: "判定模型" }),
					react_jsx_runtime.jsx(JudgeSection, {
						draft,
						current: value,
						disabled,
						setDraft,
						keyState,
					}),
					react_jsx_runtime.jsx("h3", { style: sectionTitle, children: "档位" }),
					catalog.status === "error" ? react_jsx_runtime.jsx("p", { style: hintWarn, children: `模型目录加载失败：${catalog.error instanceof Error ? catalog.error.message : String(catalog.error)}` }) : null,
					catalog.failures.length > 0 ? react_jsx_runtime.jsx("p", { style: hintWarn, children: `部分提供商目录不可用：${catalog.failures.map((failure) => failure.id).join("、")}` }) : null,
					catalog.status === "ready" && catalog.groups.length === 0 ? react_jsx_runtime.jsx("p", { style: hintWarn, children: "模型目录为空，稍后自动刷新。" }) : null,
					react_jsx_runtime.jsx("div", {
						style: tierGrid,
						children: TIERS.map((tier) => react_jsx_runtime.jsx(TierCard, {
							tier,
							draft,
							current: value,
							groups: catalog.groups,
							disabled,
							setDraft,
						}, tier)),
					}),
					h(Prices, { draft, current: value, automatic, seed, disabled, setDraft }),
					react_jsx_runtime.jsx(ProxySection, {
						value: draft[`router.${cardKind}.proxy`] ?? textAt(value, ["router", cardKind, "proxy"]),
						disabled,
						onChange: (next) => setDraft(`router.${cardKind}.proxy`, next),
					}),
					h("div", { style: footer },
						h(Button, { variant: "outline", size: "sm", disabled: testing || busy || !value, onClick: onTest }, testing ? "测试中…" : "测试"),
						h("span", { style: hint }, "向判定模型和各档主模型发送真实请求，可能产生费用。")),
					results && h(TestResults, { results }),
					notice && h("p", { style: noticeBad, role: "alert" }, notice.text),
					busy && h("span", { style: hint, role: "status" }, "保存中…"),
					!writable && h("span", { style: hintWarn }, "只读。"),
				],
			});
		}
		//#endregion
		//#region lib/client/apply.js
		const inject = [
			"slots",
			"remote",
			"remote:models",
			"remote:credentials",
			"configForms",
		];
		/**
		 * Register the panel on the gateway's provider card. `slots.inject` waits
		 * for the Models section to declare the seat, so activation order does not
		 * matter; the disposer retires the registration with this plugin fiber.
		 * @param ctx - client plugin context.
		 */
		function apply(ctx) {
			/**
			 * Follow the Host's catalog invalidations: provider routes register and
			 * retire asynchronously (pi-ai profiles mount dormant until settings
			 * supply them), and model discovery lands after the first read.
			 */
			const watch = (notify) => {
				const disposers = [
					ctx.remote.$on("llm/adapters-updated", notify),
					ctx.remote.$on("settings/document-updated", notify),
					ctx.on("connection/reset", notify),
				];
				return () => {
					for (const dispose of disposers) dispose();
				};
			};
			ctx.slots.inject("settings.models.provider-card", () => ctx.slots.register({
				name: "settings.models.provider-card",
				key: NS,
				inject: () => ({
					remote: ctx.remote,
					forms: ctx.configForms,
					watch,
				}),
			}, TierGatewayCard));
		}
		//#endregion
		exports.inject = inject;
		exports.apply = apply;
		exports.TierGatewayCard = TierGatewayCard;
		exports.GatewayEditor = GatewayEditor;
		exports.testModels = testModels;
		exports.buildPlan = buildPlan;
		exports.getPath = getPath;
		exports.catalogOf = catalogOf;
		exports.judgeKindOfDraft = judgeKindOfDraft;
		exports.routerForTest = routerForTest;
		exports.providerChoices = providerChoices;
		exports.proxySummary = proxySummary;
			return module.exports;
		})();
		const monitor = (() => {
			var module = { exports: {} };
			var exports = module.exports;
			Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		const React = require("react");
		const h = React.createElement;
		const Fragment = React.Fragment;

		//#region constants
		const NS = "tierGatewayMonitor";
		const KIND = "model-route-monitor";
		const ID = "@ochprince/dsh-model-route";
		const SNAPSHOT_URL = "/model-route-monitor/snapshot";
		const TIERS = ["opus", "sonnet", "haiku"];
		const RANGES = ["1h", "1d", "7d", "all"];
		const SESSION_SORTS = ["time", "cost", "savings", "calls"];
		const ACTIVITY_PAGE_SIZE = 10;
		//#endregion

		//#region copy
		const zh = {
			"tab.title": "ModelRoute 成本",
			"guide.title": "ModelRoute 成本监控",
			"guide.description": "实时查看 Opus / Sonnet / Haiku 用量与相对全 Opus 的节省",
			"config.title": "ModelRoute 配置",
			"config.description": "模型、判定端点、档位和单价已统一到「设置 → 模型 → ModelRoute」。点击右侧「编辑」后可一次应用全部修改。",
			"config.open": "打开模型设置",
			"open": "打开 ModelRoute 成本监控",
			"title": "ModelRoute 成本监控",
			"refresh": "立即刷新",
			"range.1h": "1 小时",
			"range.1d": "24 小时",
			"range.7d": "7 天",
			"range.all": "全部",
			"rangeLabel": "时间范围",
			"sortBy": "排序",
			"sort.time": "按时间",
			"sort.cost": "按花费",
			"sort.savings": "按节省金额",
			"sort.calls": "按调用次数",
			"requests": "请求",
			"sessions": "会话",
			"cacheHit": "缓存命中",
			"input": "输入",
			"output": "输出",
			"cacheRead": "缓存读",
			"cost": "成本",
			"price": "单价",
			"more": "更多",
			"judgeModel": "判定模型",
			"judgeReason": "判定理由",
			"judgeSource": "判定来源",
			"judgeConfidence": "置信度",
			"judgeConfidenceFor": "{tier} 置信度",
			"judgeProbabilities": "三档概率",
			"judgeMargin": "Top-2 差距",
			"selectedTier": "实际档位",
			"judgeTier": "判定档位",
			"judgeHeld": "沿用档位",
			"judgeHeldBy": "保留原因",
			"heldBy.escalation": "重复失败保护（用户否定后不降档）",
			"heldBy.switch": "换档门槛（判定置信度/差距不足）",
			"judgeEscalatedFrom": "升档前档位",
			"judgeEscalation": "升档原因",
			"source.judge": "判定模型",
			"source.frozen": "回合冻结",
			"source.memo": "前缀复用",
			"source.fixed": "显式档位",
			"source.fallback": "判定失败兜底",
			"source.auxiliary": "辅助任务",
			"source.hold": "沿用上一轮",
			"source.escalate": "重复失败升档",
			"source.stage": "回合内阶段重判",
			"source.stage-escalate": "阶段重判升档",
			"source.call": "逐次调用重判",
			"source.delegate": "委派前判定",
			"judgeTrail": "本回合判定轨迹",
			"judgeTrailItem": "第 {n} 次",
			"judgeBoundary": "触发边界",
			"judgeRejudges": "已重判次数",
			"judgePerCall": "逐次调用判定",
			"boundary.tool-error": "工具执行失败",
			"boundary.rebuild": "历史重建（压缩/重投影）",
			"boundary.tool-calls": "累计工具结果",
			"boundary.char-growth": "上下文增长",
			"delegateTask": "子任务",
			"delegateFallback": "判定不可用，已用兜底档位",
			"judgeTask": "任务类型",
			"judgeTurn": "回合",
			"judgeMs": "判定耗时",
			"judgeUnavailable": "这条调用没有逐条判定记录",
			"judgeTitle": "判定详情",
			"copyCurl": "复现请求",
			"copyCurlAction": "复制为 CURL",
			"copyCurlDone": "已复制；终端里先 export 密钥变量再执行",
			"copyCurlFailed": "复制失败，请手动选择",
			"copyCurlUnavailable": "没有记录到这次判定的请求（旧记录或未经过 HTTP 判定）",
			"dismiss": "关闭提示",
			"loading": "读取中…",
			"empty": "暂无调用记录",
			"error": "读取失败",
			"retry": "重试",
			"gatewayMissing": "没有读到 model-route 配置，档位归因可能不完整。",
			"unknown": "未识别",
			"unknownTier": "未识别档位",
			"noPrice": "暂无单价",
			"share": "请求占比",
			"costShare": "成本占比",
			"byTier": "档位用量",
			"bySession": "会话排行",
			"recent": "最近判定",
			"preview": "用户消息",
			"previewUnavailable": "未记录 preview（网关日志未开启或 previewChars=0）",
			"noRecentDecisions": "暂无判定记录",
			"noSessions": "暂无会话",
			"calls": "{n} 次",
			"live": "调用中",
			"model": "模型",
			"status": "状态",
			"errorShort": "失败",
			"purpose": "用途",
			"cached": "缓存读",
			"total": "合计",
			"perMillion": "/ 百万",
			"default": "默认",
			"tier.opus": "Opus",
			"tier.sonnet": "Sonnet",
			"tier.haiku": "Haiku",
			"tier.unknown": "未识别",
			"savingShort": "节省",
			"noModel": "未映射",
			"savings": "预估节省",
			"savingRate": "节省率",
			"actual": "实际成本",
			"baseline": "全用 Opus",
			"tierLabel": "档位",
			"portion": "占比",
			"cacheWrite": "缓存写",
			"updated": "最近调用",
			"delegations": "委派记录",
			"comparable": "共 {total} 次请求，其中 {priced} 次可与 Opus 比较",
		};
		const en = {
			"tab.title": "ModelRoute Cost",
			"guide.title": "ModelRoute cost monitor",
			"guide.description": "Live Opus / Sonnet / Haiku usage and savings versus all-Opus",
			"config.title": "ModelRoute configuration",
			"config.description": "Models, judge endpoint, tiers and prices now live under Settings → Models → ModelRoute. Click Edit to apply them together.",
			"config.open": "Open model settings",
			"open": "Open ModelRoute cost monitor",
			"title": "ModelRoute cost monitor",
			"refresh": "Refresh now",
			"range.1h": "1 hour",
			"range.1d": "24 hours",
			"range.7d": "7 days",
			"range.all": "All",
			"rangeLabel": "Time range",
			"sortBy": "Sort",
			"sort.time": "By time",
			"sort.cost": "By cost",
			"sort.savings": "By savings",
			"sort.calls": "By calls",
			"requests": "Requests",
			"sessions": "Sessions",
			"cacheHit": "Cache hit",
			"input": "Input",
			"output": "Output",
			"cacheRead": "Cache read",
			"cost": "Cost",
			"price": "Price",
			"more": "More",
			"judgeModel": "Judge model",
			"judgeReason": "Judge reason",
			"judgeSource": "Decision source",
			"judgeConfidence": "Confidence",
			"judgeConfidenceFor": "{tier} confidence",
			"judgeProbabilities": "Tier probabilities",
			"judgeMargin": "Top-2 margin",
			"selectedTier": "Selected tier",
			"judgeTier": "Judged tier",
			"judgeHeld": "Held tier",
			"judgeHeldBy": "Held because",
			"heldBy.escalation": "Repeated-failure protection (no downgrade after rejection)",
			"heldBy.switch": "Switch gate (judge confidence/margin too low)",
			"judgeEscalatedFrom": "Escalated from",
			"judgeEscalation": "Escalation reason",
			"source.judge": "Judge",
			"source.frozen": "Turn frozen",
			"source.memo": "Prefix memo",
			"source.fixed": "Explicit tier",
			"source.fallback": "Judge fallback",
			"source.auxiliary": "Auxiliary purpose",
			"source.hold": "Held previous",
			"source.escalate": "Repeated-failure escalation",
			"source.stage": "Stage re-judgment",
			"source.stage-escalate": "Stage escalation",
			"source.call": "Per-call judgment",
			"source.delegate": "Delegation judgment",
			"judgeTrail": "Judgments this turn",
			"judgeTrailItem": "#{n}",
			"judgeBoundary": "Boundary",
			"judgeRejudges": "Re-judgments used",
			"judgePerCall": "Judged per call",
			"boundary.tool-error": "Tool failure",
			"boundary.rebuild": "Rebuilt history (compaction)",
			"boundary.tool-calls": "Accumulated tool results",
			"boundary.char-growth": "Context growth",
			"delegateTask": "Task",
			"delegateFallback": "Judge unavailable, fallback tier used",
			"judgeTask": "Task",
			"judgeTurn": "Turn",
			"judgeMs": "Judge time",
			"judgeUnavailable": "No per-call decision record",
			"judgeTitle": "Decision details",
			"copyCurl": "Reproduce",
			"copyCurlAction": "Copy as CURL",
			"copyCurlDone": "Copied — export the key variable, then run it",
			"copyCurlFailed": "Copy failed; select it manually",
			"copyCurlUnavailable": "No request was recorded for this judgment (older record, or no HTTP judge)",
			"dismiss": "Dismiss",
			"loading": "Loading…",
			"empty": "No gateway calls yet.",
			"error": "Could not read the monitor",
			"retry": "Retry",
			"gatewayMissing": "No model-route configuration was found; tier attribution may be incomplete.",
			"unknown": "Unrecognized",
			"unknownTier": "Unrecognized tier",
			"noPrice": "Unpriced",
			"share": "Request share",
			"costShare": "Cost share",
			"byTier": "Tier usage",
			"bySession": "Sessions",
			"recent": "Recent decisions",
			"preview": "User message",
			"previewUnavailable": "No preview recorded (gateway log disabled or previewChars=0)",
			"noRecentDecisions": "No decision records yet",
			"noSessions": "No sessions yet",
			"calls": "{n} calls",
			"live": "In flight",
			"model": "Model",
			"status": "Status",
			"errorShort": "Failed",
			"purpose": "Purpose",
			"cached": "Cache read",
			"total": "Total",
			"perMillion": "/ 1M",
			"default": "Default",
			"tier.opus": "Opus",
			"tier.sonnet": "Sonnet",
			"tier.haiku": "Haiku",
			"tier.unknown": "Unrecognized",
			"savingShort": "Saved",
			"noModel": "Unmapped",
			"savings": "Est. savings",
			"savingRate": "Saved",
			"actual": "Actual cost",
			"baseline": "All Opus",
			"tierLabel": "Tier",
			"portion": "Share",
			"cacheWrite": "Cache write",
			"updated": "Last call",
			"delegations": "Delegations",
			"comparable": "{priced} of {total} calls comparable with Opus",
		};
		//#endregion

		//#region styles
		const CSS = `
.tgm-config-guide{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 16px;border:var(--tgm-hair);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}.tgm-config-guide-copy{min-width:0}.tgm-config-guide h3{margin:0 0 4px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}.tgm-config-guide p{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.tgm-root{
 --tgm-mono:ui-monospace,SFMono-Regular,Menlo,monospace;
 --tgm-hair:1px solid color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent);
 --tgm-muted:var(--dsw-alias-label-secondary);
 --tgm-blue:color-mix(in srgb,#507fff 78%,var(--dsw-alias-label-primary));
 --tgm-profit:color-mix(in srgb,#00b18a 72%,var(--dsw-alias-label-primary));
 --tgm-hover:color-mix(in srgb,#5482fe 7%,transparent);
 container:monitor / inline-size;flex:1 1 0;height:100%;min-height:0;min-width:0;display:flex;flex-direction:column;
 background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);overflow:hidden;
 font:13px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums
}
.tgm-root *,.tgm-root *::before,.tgm-root *::after{box-sizing:border-box}
:where(.tgm-root) button{cursor:pointer;font:inherit;color:inherit;border:0;background:none;padding:0}
.tgm-root button:disabled{opacity:.5;cursor:default}
.tgm-root button:focus-visible,.tgm-open:focus-visible{outline:2px solid #5084ff;outline-offset:-2px}
.tgm-top{display:grid;gap:10px;padding:14px 16px 0}
.tgm-title-row,.tgm-controls,.tgm-section-head,.tgm-views{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tgm-title{margin-right:auto;font-size:15px;font-weight:650;letter-spacing:-.3px}
.tgm-root .tgm-refresh{width:26px;height:26px;border-radius:7px;display:grid;place-items:center;color:var(--tgm-muted)}
.tgm-refresh:hover,.tgm-ranges button:hover,.tgm-root .tgm-tier:hover{background:var(--tgm-hover)}
.tgm-live{display:flex;align-items:center;gap:6px;color:var(--tgm-profit);font-size:11px}
.tgm-live i{width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 0 3px #25cea920}
.tgm-ranges{display:inline-flex;gap:2px;padding:3px;border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent)}
.tgm-ranges button{font-size:12px;padding:4px 11px;border-radius:6px;color:var(--tgm-muted);line-height:17px}
.tgm-ranges button[aria-pressed=true]{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 1px 4px #071b401a;font-weight:600}
.tgm-updated{margin-left:auto;font-size:11px;color:var(--tgm-muted)}
.tgm-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:14px 16px 32px}
.tgm-scroll>*+*{margin-top:18px}
.tgm-summary{
 --glow:#6ff6d4;position:relative;isolation:isolate;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;
 column-gap:12px;border-radius:16px;color:#f6faff;padding:clamp(16px,4cqi,24px);
 background:radial-gradient(ellipse at 95% 110%,#156a794d,transparent 65%),linear-gradient(108deg,#121f3d,#162e51 62%,#103349);
 box-shadow:0 5px 12px #1329520e,inset 0 0 0 1px #91baff30
}
.tgm-summary:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(#c8ecff35 .8px,transparent 1px) 0 0/13px 13px;mask-image:linear-gradient(90deg,transparent 12%,#000 72%);border-radius:inherit}
.tgm-summary[data-negative=true]{--glow:#ffb28c}
.tgm-caption{font-size:12px;color:#c5d8f1;letter-spacing:.4px}
.tgm-saved{display:block;font-size:clamp(30px,8cqi,44px);font-weight:650;letter-spacing:-.045em;line-height:1.22;margin:3px 0 12px;color:var(--glow);overflow-wrap:anywhere}
.tgm-saved[data-long=true]{font-size:clamp(20px,6cqi,34px)}
.tgm-comparison{display:flex;flex-wrap:wrap;gap:8px clamp(16px,5cqi,38px);font-size:11px;color:#b8cde5;overflow-wrap:anywhere}
.tgm-comparison b{display:block;font-size:clamp(14px,3.5cqi,18px);font-weight:550;color:#fff}
.tgm-dial{display:grid;align-content:center;justify-items:center;position:relative;width:clamp(88px,26cqi,132px);aspect-ratio:1;color:var(--glow)}
.tgm-dial svg{position:absolute;inset:0;width:100%}
.tgm-dial strong{font-size:clamp(16px,4.4cqi,24px);color:#fff;letter-spacing:-.04em}
.tgm-dial strong[data-long=true]{font-size:clamp(11px,3cqi,15px)}
.tgm-dial span{font-size:11px;color:#c5d8f1}
.tgm-coverage{grid-column:1/-1;margin-top:10px;font-size:11px;color:#ffcf94}
.tgm-section-head{justify-content:space-between;gap:6px}
.tgm-section-head h2{font-size:14px;margin:0;font-weight:650}
.tgm-section-head .tgm-ranges button{font-size:11px;padding:2px 8px}
.tgm-volume{display:flex;align-items:baseline;gap:5px;flex-wrap:wrap;font-size:12px;color:var(--tgm-muted)}
.tgm-volume b{color:var(--dsw-alias-label-primary);font-size:14px}
.tgm-volume b:not(:first-child){margin-left:8px}
.tgm-bar{display:flex;gap:2px;border-radius:5px;overflow:hidden;height:9px;margin:11px 0 10px}
.tgm-bar span{min-width:2px}
.tgm-grid{display:grid;grid-template-columns:1.4fr .8fr .85fr 1fr 1.08fr;align-items:center;gap:6px;text-align:right;overflow-wrap:anywhere}
.tgm-labels{color:var(--tgm-muted);font-size:11px;padding:3px 6px 7px}
.tgm-labels span:first-child{text-align:left}
.tgm-root .tgm-tier{width:100%;padding:11px 6px;border-top:var(--tgm-hair);font-size:13px;text-align:right;font-variant-numeric:tabular-nums}
.tgm-name{display:flex;align-items:center;gap:7px;font-weight:600;text-align:left}
.tgm-name i{flex:none;width:8px;height:8px;border-radius:3px;background:var(--tier)}
.tgm-name svg{color:var(--tgm-muted);flex:none}
.tgm-tier[aria-expanded=true] .tgm-name svg{transform:rotate(90deg)}
.tgm-tier[aria-expanded=true]{background:var(--tgm-hover)}
.tgm-count-unit{display:none}
.tgm-share{color:var(--tgm-muted)}
.tgm-delta{color:var(--tgm-profit);font-weight:550}
.tgm-delta[data-negative=true]{color:var(--dsw-alias-state-error-primary)}
.tgm-detail{background:var(--tgm-hover);padding:0 10px 10px;overflow-wrap:anywhere;font-size:12px}
.tgm-model,.tgm-tokens{display:flex;gap:5px 16px;flex-wrap:wrap}
.tgm-model{justify-content:space-between;font-family:var(--tgm-mono)}
.tgm-tokens{color:var(--tgm-muted);margin-top:5px}
.tgm-tokens b{font-weight:550;color:var(--dsw-alias-label-primary)}
.tgm-views{gap:5px 20px;border-bottom:var(--tgm-hair)}
.tgm-views button{padding:8px 0;color:var(--tgm-muted);font-size:14px;font-weight:550}
.tgm-views button[aria-pressed=true]{box-shadow:inset 0 -2px var(--tgm-blue);color:var(--dsw-alias-label-primary);font-weight:650}
.tgm-sort{display:flex;align-items:flex-start;gap:8px;padding:10px 4px 2px;color:var(--tgm-muted);font-size:11px}
.tgm-sort>span{flex:none;line-height:24px}
.tgm-sort-pills{display:flex;flex-wrap:wrap;gap:5px;min-width:0}
.tgm-sort-pill{padding:3px 9px;border-radius:999px;box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l2);color:var(--tgm-muted);font-size:11px;line-height:18px;white-space:nowrap}
.tgm-sort-pill:hover{background:var(--tgm-hover);color:var(--dsw-alias-label-primary)}
.tgm-sort-pill[aria-pressed=true]{background:color-mix(in srgb,var(--tgm-blue) 12%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tgm-blue) 42%,transparent);color:var(--tgm-blue);font-weight:600}
.tgm-root .tgm-sort-pill:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.tgm-root .tgm-section-action{display:block;margin:6px auto;padding:5px 12px;color:var(--tgm-blue);font-size:12px}
.tgm-blank{padding:30px;text-align:center;color:var(--tgm-muted)}
.tgm-row{display:flex;align-items:center;gap:12px;padding:11px 4px;min-width:0;border-bottom:var(--tgm-hair)}
.tgm-rank{font:12px var(--tgm-mono);color:var(--tgm-muted)}
.tgm-row-main{flex:1;min-width:0}
.tgm-row-title{font-weight:500;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tgm-row-sub{display:flex;align-items:center;gap:3px 8px;flex-wrap:wrap;font-size:11px;color:var(--tgm-muted);margin-top:3px}
.tgm-row-cost{text-align:right;display:grid;gap:3px;max-width:44%;overflow-wrap:anywhere}
.tgm-row-cost span{font-size:11px;color:var(--tgm-muted)}
.tgm-row-cost span[data-negative=true]{color:var(--dsw-alias-state-error-primary)}

.tgm-banner{display:flex;align-items:flex-start;gap:9px;border:var(--tgm-hair);border-radius:10px;padding:12px 14px;font-size:12.5px;line-height:19px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}
.tgm-banner[data-tone="warn"]{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 32%,var(--dsw-alias-border-l2))}
.tgm-banner[data-tone="error"]{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 34%,var(--dsw-alias-border-l2))}
.tgm-banner[data-tone="ok"]{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 32%,var(--dsw-alias-border-l2))}
.tgm-banner-text{flex:1;min-width:0;overflow-wrap:anywhere}
.tgm-retry{border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;padding:0 2px;white-space:nowrap}
.tgm-call-wrap{min-width:0;border-top:0.5px solid var(--dsw-alias-border-l1)}
.tgm-call-wrap:first-child{border-top:0}
.tgm-call{display:flex;align-items:center;gap:10px;padding:11px 14px;min-width:0;cursor:pointer}
.tgm-call-wrap:hover .tgm-call{background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent)}
.tgm-call-wrap[data-open="true"] .tgm-call{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,transparent)}
.tgm-call:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px;border-radius:7px}
.tgm-route-preview{font-size:13.5px;line-height:19px;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.tgm-route-toggle{flex:none;width:18px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:15px;line-height:17px}
.tgm-call-wrap[data-open="true"] .tgm-route-toggle{color:var(--dsw-alias-brand-primary)}
.tgm-judge-panel{display:flex;flex-direction:column;gap:5px;padding:11px 14px 14px;background:var(--dsw-alias-bg-layer-2);border-top:0.5px dashed var(--dsw-alias-border-l2);font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-secondary)}
.tgm-judge-head{font-size:12px;line-height:18px;font-weight:650;color:var(--dsw-alias-label-primary);margin-bottom:2px}
.tgm-judge-row{display:flex;align-items:flex-start;gap:10px;min-width:0}
.tgm-judge-key{flex:none;width:76px;font-family:var(--tgm-mono);font-size:10.5px;line-height:17px;color:var(--dsw-alias-label-secondary);white-space:normal;overflow-wrap:anywhere}
.tgm-judge-value{flex:1;min-width:0;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;white-space:pre-wrap}
.tgm-trail{align-items:flex-start}
.tgm-trail-list{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.tgm-trail-item{font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.tgm-trail-item[data-source="stage"],.tgm-trail-item[data-source="stage-escalate"]{color:var(--dsw-alias-state-warning-primary)}
.tgm-trail-item[data-source="call"]{color:var(--dsw-alias-brand-primary)}
.tgm-trail-item[data-source="fallback"]{color:var(--dsw-alias-state-danger-primary)}
.tgm-delegate-row[data-fallback="true"]{opacity:.75}
.tgm-copy-row{align-items:center;margin-top:2px}
.tgm-copy{font:inherit;font-size:11px;line-height:18px;padding:0 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer}
.tgm-copy:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent)}
.tgm-copy-note{margin-left:8px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.tgm-copy-note[data-tone="bad"]{color:var(--dsw-alias-state-danger-primary)}
.tgm-call-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.tgm-call-meta{font-family:var(--tgm-mono);font-size:10.5px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-route-confidence{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:1px;min-width:46px;text-align:right}
.tgm-route-confidence b{font-size:12.5px;line-height:17px;font-weight:650;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;white-space:nowrap}
.tgm-route-confidence span{font-family:var(--tgm-mono);font-size:10px;line-height:15px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.tgm-chip{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:46px;padding:3px 8px;border-radius:7px;font-size:11.5px;line-height:18px;font-weight:650;letter-spacing:.01em;color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--tgm-accent,var(--dsw-alias-brand-primary)) 13%,transparent)}
.tgm-dots{display:inline-flex;gap:4px;align-items:center;flex:none}
.tgm-dots i{width:6px;height:6px;border-radius:50%;background:var(--tgm-accent,var(--dsw-alias-brand-primary));display:block}
.tgm-empty{display:flex;flex-direction:column;align-items:center;gap:12px;padding:36px 18px;border:0.5px dashed var(--dsw-alias-border-l2);border-radius:14px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.tgm-empty-mark{width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.tgm-open{width:30px;height:30px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
.tgm-open:hover{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent)}
.tgm-call-meta,.tgm-delegate-row .tgm-route-preview{overflow-wrap:anywhere;white-space:normal;overflow:visible}
.tgm-delegate-row{cursor:default}
.tgm-call{padding:10px 3px}
@container monitor (min-width:620px){
 .tgm-top{align-items:center;flex-wrap:wrap}
 .tgm-controls{order:2;flex-wrap:wrap}
 .tgm-title-row{display:contents}
 .tgm-top{display:flex;gap:8px}
 .tgm-title{margin-right:auto}
 .tgm-updated{order:1;margin:0 4px 0 0}
 .tgm-root .tgm-refresh{order:3;margin:0}
}
@container monitor (max-width:420px){
 .tgm-top{padding:10px 12px 0;gap:6px}
 .tgm-scroll{padding:10px 12px 24px}
 .tgm-ranges button{padding:3px 7px;font-size:11px}
 .tgm-grid{grid-template-columns:1.3fr .7fr .85fr 1fr 1fr;gap:4px}
 .tgm-root .tgm-tier,.tgm-labels{padding-inline:1px;font-size:12px}
 .tgm-name{gap:4px}
 .tgm-row,.tgm-call{gap:6px}
 .tgm-summary{padding:14px;column-gap:6px}
 .tgm-section-head .tgm-ranges button{padding:3px 6px}
}
@container monitor (max-width:355px){
 .tgm-grid{grid-template-columns:1.3fr .85fr 1fr 1fr}
 .tgm-tier .tgm-count{grid-column:1;grid-row:2;text-align:left;color:var(--tgm-muted);font-size:11px;padding-left:12px}
 .tgm-labels .tgm-count{display:none}
 .tgm-count-unit{display:inline}
 .tgm-updated{font-size:10px}
 .tgm-views{gap:12px}
 .tgm-views button{font-size:12px}
 .tgm-summary{padding:12px}
 .tgm-comparison{gap:4px 12px}
 .tgm-dial{width:80px}
 .tgm-call{flex-wrap:wrap}
 .tgm-route-confidence span{white-space:normal;max-width:64px}
}

`;
		//#endregion

		//#region helpers
		function money(value, currency) {
			if (value === null || value === undefined || !Number.isFinite(value)) return "—";
			const magnitude = Math.abs(value);
			const digits = magnitude === 0 ? 2 : magnitude >= 1 ? 2 : magnitude >= 0.01 ? 3 : magnitude >= 0.0001 ? 4 : 6;
			try {
				return new Intl.NumberFormat(undefined, {
					style: "currency",
					currencyDisplay: "narrowSymbol",
					currency: currency || "USD",
					minimumFractionDigits: digits,
					maximumFractionDigits: digits,
				}).format(value);
			} catch {
				return `${value.toFixed(digits)} ${currency || "USD"}`;
			}
		}

		function compact(value) {
			const number = Number(value) || 0;
			if (number >= 1_000_000) return `${(number / 1_000_000).toFixed(number >= 10_000_000 ? 0 : 1)}M`;
			if (number >= 1_000) return `${(number / 1_000).toFixed(number >= 100_000 ? 0 : 1)}k`;
			return String(Math.round(number));
		}

		function percent(value, digits = 1) {
			if (!Number.isFinite(value)) return "—";
			return `${(value * 100).toFixed(digits)}%`;
		}

		function shortSession(id) {
			if (!id || id === "unknown") return "—";
			return id.length > 15 ? `${id.slice(0, 9)}…${id.slice(-4)}` : id;
		}

		function timeAgo(timestamp) {
			const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
			const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
			if (seconds < 60) return formatter.format(-seconds, "second");
			const minutes = Math.round(seconds / 60);
			if (minutes < 60) return formatter.format(-minutes, "minute");
			const hours = Math.round(minutes / 60);
			if (hours < 24) return formatter.format(-hours, "hour");
			return formatter.format(-Math.round(hours / 24), "day");
		}

		function clock(timestamp) {
			try {
				return new Date(timestamp).toLocaleTimeString(undefined, {
					hour: "2-digit",
					minute: "2-digit",
					second: "2-digit",
					hour12: false,
				});
			} catch {
				return "";
			}
		}

		function tierName(tier, t) {
			return tier === null || tier === undefined ? t("tier.unknown") : t(`tier.${tier}`);
		}

		/**
		 * Boundary ids arrive as "tool-calls:8" / "char-growth:105327"; the label
		 * is the prefix, the tail is shown as a count.
		 */
		function boundaryLabel(boundary, t) {
			if (typeof boundary !== "string" || boundary === "") return null;
			const [kind, amount] = boundary.split(":");
			const label = t(`boundary.${kind === "tool-calls" ? "tool-calls" : kind === "char-growth" ? "char-growth" : kind}`);
			const text = label && label !== `boundary.${kind}` ? label : kind;
			return amount ? `${text} ${Number(amount).toLocaleString()}` : text;
		}

		/**
		 * The whole judgment trail of one turn: each entry is one judge call, so a
		 * stage/call-granularity turn shows every re-judgment, not just the last.
		 */
		function JudgmentTrail({ judgments, t }) {
			if (!Array.isArray(judgments) || judgments.length === 0) return null;
			return h("div", { className: "tgm-judge-row tgm-trail" },
				h("span", { className: "tgm-judge-key" }, t("judgeTrail")),
				h("div", { className: "tgm-trail-list" }, judgments.map((judgment, index) => {
					const boundary = boundaryLabel(judgment.boundary, t);
					const sourceLabel = judgment.source ? t(`source.${judgment.source}`) : "—";
					const parts = [`${index + 1}. ${sourceLabel}`];
					if (judgment.tier) parts.push(tierName(judgment.tier, t));
					if (boundary) parts.push(`${t("judgeBoundary")}: ${boundary}`);
					if (Number.isFinite(judgment.confidence)) parts.push(percent(judgment.confidence));
					if (Number.isFinite(judgment.judgeMs)) parts.push(`${(judgment.judgeMs / 1000).toFixed(1)}s`);
					return h("div", {
						className: "tgm-trail-item",
						key: `${judgment.at ?? index}-${index}`,
						"data-source": judgment.source ?? "unknown",
					}, parts.join(" · "));
				})));
		}

		/**
		 * "Reproduce this judgment": copies the CURL of the request the judge
		 * actually received. The command interpolates the credential from its
		 * environment variable, so nothing secret reaches the clipboard.
		 */
		function CopyCurl({ curl, t }) {
			const [state, setState] = React.useState(null);
			if (curl === null) {
				return h("div", { className: "tgm-judge-row tgm-copy-row" },
					h("span", { className: "tgm-judge-key" }, t("copyCurl")),
					h("span", { className: "tgm-judge-value tgm-copy-note" }, t("copyCurlUnavailable")));
			}
			const copy = async () => {
				setState(null);
				try {
					if (navigator?.clipboard?.writeText) {
						await navigator.clipboard.writeText(curl);
					} else {
						const area = document.createElement("textarea");
						area.value = curl;
						area.setAttribute("readonly", "");
						area.style.position = "fixed";
						area.style.opacity = "0";
						document.body.appendChild(area);
						area.select();
						if (!document.execCommand("copy")) throw new Error("copy rejected");
						document.body.removeChild(area);
					}
					setState("ok");
				} catch {
					setState("bad");
				}
			};
			return h("div", { className: "tgm-judge-row tgm-copy-row" },
				h("span", { className: "tgm-judge-key" }, t("copyCurl")),
				h("span", { className: "tgm-judge-value" },
					h("button", { type: "button", className: "tgm-copy", onClick: copy }, t("copyCurlAction")),
					state === "ok" ? h("span", { className: "tgm-copy-note" }, t("copyCurlDone")) : null,
					state === "bad" ? h("span", { className: "tgm-copy-note", "data-tone": "bad" }, t("copyCurlFailed")) : null));
		}

		/** Delegation-time judgments (route_tier), each with the task it judged. */
		function DelegationList({ rows, t }) {
			if (!Array.isArray(rows) || rows.length === 0) return null;
			return h("div", { className: "tgm-list" }, rows.map((row, index) => {
					const meta = [
						clock(row.at),
					`${row.provider ? `${row.provider}/` : ""}${row.model ?? "—"}`,
						row.source ? t(`source.${row.source}`) : null,
						row.fallback ? t("delegateFallback") : null,
					].filter(Boolean).join(" · ");
					return h("div", {
						className: "tgm-call tgm-delegate-row",
						key: `${row.at ?? index}-${index}`,
						"data-fallback": row.fallback ? "true" : "false",
					},
					h(TierChip, { tier: row.tier, t }),
					h("div", { className: "tgm-call-main" },
						h("div", { className: "tgm-route-preview" }, row.task || t("delegateTask")),
						h("div", { className: "tgm-call-meta" }, meta)));
				}));
		}

		function tierColor(tier) {
			if (tier === "opus") return "#6485ff";
			if (tier === "sonnet") return "#13b7ac";
			if (tier === "haiku") return "#f3a635";
			return "var(--dsw-alias-state-idle-primary)";
		}

		function modelLabel(gateway, tier) {
			const mapping = gateway?.tiers?.[tier];
			if (!mapping) return null;
			return mapping.provider ? `${mapping.provider}/${mapping.model}` : mapping.model;
		}

		function useSnapshot(range, tick, sessionSort, sessionLimit, recentLimit, delegationLimit) {
			const [state, setState] = React.useState({ data: null, error: null, loading: true });
			React.useEffect(() => {
				let alive = true;
				let inFlight = false;
				let controller = null;
				const load = async () => {
					if (inFlight || (typeof document !== "undefined" && document.hidden)) return;
					inFlight = true;
					controller = new AbortController();
					try {
						const query = new URLSearchParams({
							range,
							sessionSort,
							sessionLimit: String(sessionLimit),
							recentLimit: String(recentLimit),
							delegationLimit: String(delegationLimit),
						});
						const response = await fetch(`${SNAPSHOT_URL}?${query}`, {
							method: "GET",
							headers: { accept: "application/json" },
							cache: "no-store",
							signal: controller.signal,
						});
						if (!response.ok) throw new Error(`HTTP ${response.status}`);
						const payload = await response.json();
						if (payload?.ok !== true) throw new Error(String(payload?.error ?? "snapshot unavailable"));
						if (alive) setState({ data: payload, error: null, loading: false });
					} catch (error) {
						if (!alive || error?.name === "AbortError") return;
						setState((previous) => ({
							data: previous.data,
							error: error instanceof Error ? error : new Error(String(error)),
							loading: false,
						}));
					} finally {
						inFlight = false;
					}
				};
				setState((previous) => ({ ...previous, loading: previous.data === null }));
				load();
				const timer = setInterval(load, 2000);
				return () => {
					alive = false;
					clearInterval(timer);
					controller?.abort();
				};
			}, [range, tick, sessionSort, sessionLimit, recentLimit, delegationLimit]);
			return state.data && (state.data.range !== range || (state.data.sessionSort ?? "time") !== sessionSort)
				? { ...state, data: null, loading: !state.error }
				: state;
		}

		//#endregion

		//#region icons
		function MonitorIcon({ size = 16, className, style }) {
			// The cost monitor keeps the brand colors. Per-instance gradient ids
			// avoid collisions when the mark appears in the tab, header and title.
			const uid = typeof React.useId === "function"
				? `mr${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
				: "mr";
			return h("svg", {
				viewBox: "0 0 24 24",
				className,
				width: size,
				height: size,
				fill: "none",
				"aria-hidden": "true",
				style: { display: "block", flex: "none", ...style },
			},
			h("defs", null,
				h("linearGradient", { id: `${uid}-stems`, x1: 0, y1: 7, x2: 0, y2: 20, gradientUnits: "userSpaceOnUse" },
					h("stop", { offset: "0", stopColor: "#405DE9" }),
					h("stop", { offset: "1", stopColor: "#809FFF" })),
				h("linearGradient", { id: `${uid}-fold`, x1: 4, y1: 6, x2: 12, y2: 14, gradientUnits: "userSpaceOnUse" },
					h("stop", { offset: "0", stopColor: "#70ADFF" }),
					h("stop", { offset: "0.5", stopColor: "#527EFF" }),
					h("stop", { offset: "1", stopColor: "#3956DA" })),
				h("linearGradient", { id: `${uid}-link`, x1: 12, y1: 14, x2: 19, y2: 6, gradientUnits: "userSpaceOnUse" },
					h("stop", { offset: "0", stopColor: "#577EFF" }),
					h("stop", { offset: "1", stopColor: "#46CAFA" })),
				h("linearGradient", { id: `${uid}-node`, x1: 18, y1: 3, x2: 20, y2: 9, gradientUnits: "userSpaceOnUse" },
					h("stop", { offset: "0", stopColor: "#69F2D9" }),
					h("stop", { offset: "1", stopColor: "#28C4DF" }))),
			h("g", { strokeWidth: 4.8, strokeLinecap: "round" },
				h("path", { d: "M4.3 18.5V6.3M19.7 18.5V14.2", stroke: `url(#${uid}-stems)` }),
				h("path", { d: "M4.3 6.3L11.7 13.8", stroke: `url(#${uid}-fold)` }),
				h("path", { d: "M11.7 13.8L19.2 6.1", stroke: `url(#${uid}-link)` })),
			h("circle", { cx: 19.2, cy: 6.1, r: 3.4, fill: `url(#${uid}-node)`, stroke: "none" }));
		}

		function ConfigIcon({ size = 15 }) {
			return h("svg", {
				viewBox: "0 0 24 24",
				width: size,
				height: size,
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 1.7,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": "true",
				style: { display: "block" },
			},
			h("path", { d: "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z" }),
			h("path", { d: "M14 3v5h5" }),
			h("path", { d: "M8.5 13h7" }),
			h("path", { d: "M8.5 16.5h4.5" }));
		}

		function RefreshIcon({ size = 14 }) {
			return h("svg", {
				viewBox: "0 0 24 24",
				width: size,
				height: size,
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 1.8,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": "true",
				style: { display: "block" },
			},
			h("path", { d: "M20 7v5h-5" }),
			h("path", { d: "M4 17v-5h5" }),
			h("path", { d: "M6.1 9.2A7 7 0 0 1 18.6 7" }),
			h("path", { d: "M17.9 14.8A7 7 0 0 1 5.4 17" }));
		}
		//#endregion

		//#region atoms
		function RangeTabs({ range, onChange, t }) {
			return h("div", { className: "tgm-ranges", role: "group", "aria-label": t("rangeLabel") },
				RANGES.map((value) => h("button", {
					key: value,
					type: "button",
					className: "tgm-chipbtn",
					"aria-pressed": range === value,
					"data-active": range === value,
					onClick: () => onChange(value),
				}, t(`range.${value}`))));
		}

		function TierChip({ tier, t }) {
			return h("span", { className: "tgm-chip", style: { "--tgm-accent": tierColor(tier) } }, tierName(tier, t));
		}

		function Banner({ tone = "info", children, action }) {
			return h("div", { className: "tgm-banner", "data-tone": tone, role: tone === "error" ? "alert" : "status" },
				h("span", { className: "tgm-banner-text" }, children),
				action ?? null);
		}

		function EmptyState({ t }) {
			return h("div", { className: "tgm-empty" },
				h("div", { className: "tgm-empty-mark" }, h(MonitorIcon, { size: 20 })),
				h("span", null, t("empty")));
		}
		//#endregion

		//#region cost and tier breakdown
		function SavingsDial({ rate, t }) {
			const progress = Math.max(0, Math.min(1, rate ?? 0));
			return h("div", { className: "tgm-dial" },
				h("svg", { viewBox: "0 0 112 112", fill: "none", "aria-hidden": true },
					h("circle", { cx: 56, cy: 56, r: 54, stroke: "#b7eaff75", strokeWidth: 3, pathLength: 120, strokeDasharray: "0.3 1.7" }),
					h("circle", { cx: 56, cy: 56, r: 46, stroke: "#ffffff20", strokeWidth: 6 }),
					progress > 0 && h("circle", {
						cx: 56, cy: 56, r: 46, stroke: "currentColor", strokeWidth: 6,
						transform: "rotate(-90 56 56)", pathLength: 100, strokeDasharray: `${100 * progress} 100`,
						strokeLinecap: "round",
					})),
				h("strong", { "data-long": percent(rate).length > 6 }, percent(rate)),
				h("span", null, t("savingRate")));
		}

		function CostSummary({ totals, t, currency }) {
			const priced = totals.comparableRequests > 0 && totals.comparableOpusCost > 0;
			const negative = priced && totals.savings < 0;
			const partial = totals.comparableRequests < totals.requests;
			const saved = priced ? money(totals.savings, currency) : "—";
			return h("section", { className: "tgm-summary", "data-negative": negative },
				h("div", { className: "tgm-figures" },
					h("div", { className: "tgm-caption" }, t("savings"), " · ", currency),
					h("strong", { className: "tgm-saved", "data-long": saved.length > 9 }, saved),
					h("div", { className: "tgm-comparison" },
						h("div", null, t("actual"), h("b", null, totals.pricedRequests ? money(totals.cost, currency) : "—")),
						h("div", null, t("baseline"), h("b", null, priced ? money(totals.comparableOpusCost, currency) : "—")))),
				h(SavingsDial, { rate: priced ? totals.savingsRate : null, t }),
				partial && h("div", { className: "tgm-coverage" },
					t("comparable", { priced: totals.comparableRequests, total: totals.requests })));
		}

		function TierDetails({ row, gateway, t }) {
			const models = row.models ?? [];
			return h("div", { className: "tgm-detail" },
				models.length ? models.map(({ provider, model, requests }) =>
					h("div", { className: "tgm-model", key: `${provider}/${model}` },
						h("span", null, provider ? `${provider}/${model}` : model),
						models.length > 1 && h("span", null, t("calls", { n: requests }))))
					: h("div", { className: "tgm-model" }, modelLabel(gateway, row.tier) || t("noModel")),
				h("div", { className: "tgm-tokens" },
					["input", "output", "cacheRead", "cacheWrite"].map((key) => {
						const value = row[`${key}Tokens`] ?? 0;
						if (key === "cacheWrite" && !value) return null;
						return h("span", { key, title: value.toLocaleString() }, t(key), " ", h("b", null, compact(value)));
					})));
		}

		function TierUsage({ row, t, currency, gateway, metric }) {
			const [open, setOpen] = React.useState(false);
			return h("div", { "data-tgm-tier": row.tier, style: { "--tier": tierColor(row.tier) } },
				h("button", {
					type: "button", className: "tgm-grid tgm-tier", "aria-expanded": open,
					onClick: () => setOpen((value) => !value),
				},
					h("span", { className: "tgm-name" },
						h("i", { "aria-hidden": true }), tierName(row.tier, t),
						h("svg", { viewBox: "0 0 12 12", width: 12, height: 12, "aria-hidden": true },
							h("path", { d: "M4 2.5 7.5 6 4 9.5", fill: "none", stroke: "currentColor", strokeWidth: 1.5 }))),
					h("span", { className: "tgm-count" }, row.requests.toLocaleString(), h("span", { className: "tgm-count-unit" }, " ", t("requests"))),
					h("span", { className: "tgm-share" }, metric === "costShare" && row.pricedRequests === 0 && row.requests > 0 ? "—" : percent(row[metric])),
					h("b", null, row.pricedRequests ? money(row.cost, currency) : "—"),
					h("span", { className: "tgm-delta", "data-negative": row.savings < 0 },
						row.comparableRequests ? money(row.savings, currency) : "—")),
				open && h(TierDetails, { row, gateway, t }));
		}

		function TierBreakdown({ data, t }) {
			const [byCost, setByCost] = React.useState(false);
			const metric = byCost && data.totals.cost > 0 ? "costShare" : "share";
			return h("section", { className: "tgm-section" },
				h("div", { className: "tgm-section-head" },
					h("div", { className: "tgm-volume" },
						h("b", null, data.totals.requests.toLocaleString()), t("requests"),
						h("b", null, data.totals.sessions.toLocaleString()), t("sessions")),
					h("div", { className: "tgm-ranges", role: "group", "aria-label": t("byTier") },
						["share", "costShare"].map((key) => h("button", {
							key, type: "button", "aria-pressed": metric === key,
							disabled: key === "costShare" && !(data.totals.cost > 0),
							onClick: () => setByCost(key === "costShare"),
						}, t(key))))),
				h("div", { className: "tgm-bar", "aria-hidden": true },
					data.tiers.map((row) => row[metric] > 0 && h("span", {
						key: row.tier, style: { flexGrow: row[metric], background: tierColor(row.tier) },
					}))),
				h("div", { className: "tgm-grid tgm-labels" },
					h("span", null, t("tierLabel")), h("span", { className: "tgm-count" }, t("requests")),
					h("span", null, t("portion")), h("span", null, t("cost")), h("span", null, t("savingShort"))),
				data.tiers.map((row) => h(TierUsage, { key: row.tier, row, t, currency: data.currency, gateway: data.gateway, metric })));
		}

		//#endregion

		//#region sessions + recent
		function SessionRowView({ row, t, currency, title, rank }) {
			const tiers = Object.entries(row.tiers ?? {}).sort((left, right) => right[1] - left[1]);
			const hasTitle = typeof title === "string" && title.trim() !== "";
			const display = hasTitle ? title : shortSession(row.sessionId);
			return h("div", { className: "tgm-row" },
				h("span", { className: "tgm-rank" }, String(rank).padStart(2, "0")),
				h("div", { className: "tgm-row-main" },
					h("div", { className: "tgm-row-title", title: hasTitle ? title : undefined }, display),
					h("div", { className: "tgm-row-sub" },
						h("span", null, t("calls", { n: row.requests.toLocaleString() })),
						tiers.length > 0 ? h("span", { className: "tgm-dots" }, tiers.map(([tier, count]) => h("i", {
							key: tier,
							title: `${tierName(tier, t)}: ${count}`,
							style: { background: tierColor(tier) },
						}))) : null,
						h("span", null, timeAgo(row.lastAt ?? Date.now())))),
				h("div", { className: "tgm-row-cost" },
					h("b", null, row.pricedRequests > 0 ? money(row.cost, currency) : "—"),
					h("span", { "data-negative": row.savings < 0 ? "true" : undefined },
						row.comparableRequests > 0 ? `${t("savingShort")} ${money(row.savings, currency)}` : t("noPrice"))));
		}

		function SessionRowWithTitle(props) {
			const stored = props.useSessions((sessions) => sessions.byId[props.row.sessionId]?.title);
			const title = props.sessionTitles?.[props.row.sessionId] ?? stored;
			return h(SessionRowView, { ...props, title });
		}

		function SessionRow(props) {
			return props.useSessions
				? h(SessionRowWithTitle, props)
				: h(SessionRowView, props);
		}

		function RecentRoute({ row, t, currency }) {
			const [open, setOpen] = React.useState(false);
			const model = row.model ? `${row.provider ? `${row.provider}/` : ""}${row.model}` : (row.requestedModel || t("noModel"));
			const preview = typeof row.preview === "string" && row.preview.trim() !== "" ? row.preview.trim() : t("previewUnavailable");
			const meta = `${clock(row.lastAt || row.at)}${model ? ` · ${model}` : ""}`;
			const judge = row.judge;
			const confidence = judge && judge.source !== "fallback" ? judge.confidence : null;
			// Confidence belongs to the tier the judge chose. After a deterministic
			// escalation that is the pre-escalation tier, not the served tier.
			const confidenceTier = judge?.escalatedFrom ?? judge?.judgedTier ?? row.tier;
			const judgeModel = judge?.judgeModel ?? null;
			const judgeFamily = judge?.judgeFamily ?? null;
			const details = [];
			details.push([t("preview"), preview]);
			details.push([t("model"), model]);
			details.push([t("judgeModel"), `${judgeModel ?? "—"}${judgeFamily ? ` (${judgeFamily})` : ""}`]);
			details.push([t("selectedTier"), tierName(row.tier, t)]);
			details.push([t("judgeReason"), judge?.reason ?? "—"]);
			details.push([t("judgeSource"), judge?.source ? t(`source.${judge.source}`) : "—"]);
			if (confidence !== null && confidence !== undefined) details.push([t("judgeConfidence"), `${percent(confidence)} · ${tierName(confidenceTier, t)}`]);
			const probabilities = judge?.probabilities;
			if (probabilities && typeof probabilities === "object") {
				const probabilityText = TIERS
					.map((tier) => `${tierName(tier, t)} ${Number.isFinite(Number(probabilities[tier])) ? percent(Number(probabilities[tier])) : "—"}`)
					.join(" · ");
				details.push([t("judgeProbabilities"), probabilityText]);
			}
			if (Number.isFinite(Number(judge?.margin))) details.push([t("judgeMargin"), percent(Number(judge.margin))]);
			if (judge?.escalatedFrom) details.push([t("judgeEscalatedFrom"), tierName(judge.escalatedFrom, t)]);
			else if (judge?.judgedTier) details.push([t("judgeTier"), tierName(judge.judgedTier, t)]);
			if (judge?.escalationReason) details.push([t("judgeEscalation"), judge.escalationReason]);
			if (judge?.heldTo) details.push([t("judgeHeld"), tierName(judge.heldTo, t)]);
			if (judge?.heldBy) details.push([t("judgeHeldBy"), t(`heldBy.${judge.heldBy}`)]);
			if (judge?.turn) details.push([t("judgeTurn"), judge.turn]);
			if (Number.isFinite(judge?.judgeMs)) details.push([t("judgeMs"), `${(judge.judgeMs / 1000).toFixed(1)}s`]);
			if (row.boundary) details.push([t("judgeBoundary"), boundaryLabel(row.boundary, t) ?? row.boundary]);
			if (Number.isFinite(row.rejudges) && row.rejudges > 0) details.push([t("judgeRejudges"), String(row.rejudges)]);
			if (row.perCall === true) details.push([t("judgePerCall"), "✓"]);
			return h("div", {
				className: "tgm-call-wrap",
				"data-judge": judge ? "true" : "false",
				"data-open": open ? "true" : "false",
			},
			h("div", {
				className: "tgm-call",
				role: "button",
				tabIndex: 0,
				"aria-expanded": open,
				onClick: () => setOpen((value) => !value),
				onKeyDown: (event) => {
					if (event.key === "Enter" || event.key === " ") {
						event.preventDefault();
						setOpen((value) => !value);
					}
				},
			},
				h(TierChip, { tier: row.tier, t }),
				h("div", { className: "tgm-call-main" },
					h("div", { className: "tgm-route-preview", title: preview }, preview),
					h("div", { className: "tgm-call-meta" }, meta)),
				h("div", { className: "tgm-route-confidence" },
					h("b", null, confidence !== null && confidence !== undefined ? percent(confidence) : "—"),
					h("span", null, t("judgeConfidenceFor", { tier: tierName(confidenceTier, t) }))),
				h("span", { className: "tgm-route-toggle", "aria-hidden": "true" }, open ? "−" : "+")),
			open ? h("div", { className: "tgm-judge-panel", role: "region" },
				h("div", { className: "tgm-judge-head" }, t("judgeTitle")),
				details.map(([label, value]) => h("div", { className: "tgm-judge-row", key: label },
					h("span", { className: "tgm-judge-key" }, label),
					h("span", { className: "tgm-judge-value" }, value))),
				h(JudgmentTrail, { judgments: row.judgments, t }),
				h(CopyCurl, { curl: judge?.curl ?? null, t })) : null);
		}
		//#endregion

		function Activity({ data, t, useSessions, sessionSort, onSessionSort, onLoadMore }) {
			const [selected, setSelected] = React.useState(data.totals.requests ? "bySession" : "delegations");
			const sessions = data.sessions ?? [];
			const recent = data.recent ?? [];
			const delegations = data.delegations ?? [];
			const views = { bySession: sessions, recent };
			if (delegations.length) views.delegations = delegations;
			const view = views[selected] ? selected : "bySession";
			const rows = views[view];
			const total = view === "bySession" ? data.totals.sessions
				: view === "recent" ? data.recentTotal ?? recent.length
				: data.delegationTotal ?? delegations.length;
			return h("section", { className: "tgm-section" },
				h("div", { className: "tgm-views" }, Object.keys(views).map((key) =>
					h("button", {
						type: "button", key, "aria-pressed": view === key,
						onClick: () => setSelected(key),
					}, t(key)))),
				view === "bySession" && rows.length > 0 ? h("div", { className: "tgm-sort", role: "group", "aria-label": t("sortBy") },
					h("span", null, t("sortBy")),
					h("div", { className: "tgm-sort-pills" }, SESSION_SORTS.map((key) => h("button", {
						type: "button", key, className: "tgm-sort-pill", "aria-pressed": sessionSort === key,
						onClick: () => onSessionSort(key),
					}, t(`sort.${key}`))))) : null,
				!rows.length ? h("div", { className: "tgm-blank" }, t(view === "recent" ? "noRecentDecisions" : "noSessions"))
				: view === "delegations" ? h(DelegationList, { rows, t })
				: h("div", { className: "tgm-list" }, rows.map((row, index) =>
					view === "bySession"
						? h(SessionRow, {
							key: row.sessionId, rank: index + 1, row, t, currency: data.currency,
							useSessions, sessionTitles: data.sessionTitles,
						})
						: h(RecentRoute, { key: `${row.at}-${row.sessionId}-${row.turn}`, row, t, currency: data.currency }))),
				rows.length < total && h("button", {
					type: "button", className: "tgm-section-action", "data-model-route-load-more": view,
					onClick: () => onLoadMore(view),
				}, t("more")));
		}

		//#region monitor body
		function MonitorBody(props) {
			const { t, useSessions } = props;
			const [range, setRange] = React.useState("all");
			const [sessionSort, setSessionSort] = React.useState("time");
			const [limits, setLimits] = React.useState(() => ({
				sessions: ACTIVITY_PAGE_SIZE,
				recent: ACTIVITY_PAGE_SIZE,
				delegations: ACTIVITY_PAGE_SIZE,
			}));
			const [tick, setTick] = React.useState(0);
			const { data, error, loading } = useSnapshot(
				range, tick, sessionSort, limits.sessions, limits.recent, limits.delegations,
			);
			const resetLimits = () => setLimits({
				sessions: ACTIVITY_PAGE_SIZE,
				recent: ACTIVITY_PAGE_SIZE,
				delegations: ACTIVITY_PAGE_SIZE,
			});
			const changeRange = (value) => { setRange(value); resetLimits(); };
			const changeSort = (value) => { setSessionSort(value); resetLimits(); };
			const loadMore = (view) => {
				const key = view === "bySession" ? "sessions" : view;
				setLimits((previous) => ({ ...previous, [key]: previous[key] + ACTIVITY_PAGE_SIZE }));
			};
			const totals = data?.totals;
			const lastAt = totals?.lastAt;
			return h("div", {
				className: "tgm-root",
				"data-model-route-monitor": "",
				"data-tgm-state": error ? "error" : loading && data === null ? "loading" : "ready",
			},
			h("style", null, CSS),
			h("header", { className: "tgm-top" },
				h("div", { className: "tgm-title-row" },
					h(MonitorIcon, { size: 22 }),
					h("div", { className: "tgm-title" }, t("title")),
					h("span", { className: "tgm-updated", title: lastAt ? clock(lastAt) : "" },
						lastAt ? `${t("updated")} ${timeAgo(lastAt)}` : ""),
					h("button", {
						type: "button",
						className: "tgm-refresh",
						title: t("refresh"),
						"aria-label": t("refresh"),
						onClick: () => setTick((value) => value + 1),
					}, h(RefreshIcon))),
				h("div", { className: "tgm-controls" },
					h(RangeTabs, { range, onChange: changeRange, t }),
					data?.pending?.count > 0 ? h("span", { className: "tgm-live", role: "status", title: data.pending.ms > 0 ? `${Math.round(data.pending.ms / 1000)}s` : "" },
						h("i", { "aria-hidden": "true" }),
						t("live"),
						data.pending.count > 1 ? ` · ${data.pending.count}` : "") : null)),
			h("div", { className: "tgm-scroll", key: range },
				error ? h(Banner, {
					tone: "error",
					action: h("button", { type: "button", className: "tgm-retry", onClick: () => setTick((value) => value + 1) }, t("retry")),
				}, `${t("error")}: ${error.message}`) : null,
				data?.gateway?.found === false ? h(Banner, { tone: "warn" }, t("gatewayMissing")) : null,
				!data && loading ? h("div", { className: "tgm-empty" }, h("span", null, t("loading"))) : null,
				data && totals?.requests === 0 && !data.delegations?.length ? h(EmptyState, { t }) : null,
				data && totals?.requests > 0 ? h(Fragment, null,
					h(CostSummary, { totals, t, currency: data.currency }),
					h(TierBreakdown, { data, t }),
					h(Activity, {
						key: range, data, t, useSessions, sessionSort,
						onSessionSort: changeSort, onLoadMore: loadMore,
					}))
					: data?.delegations?.length ? h(Activity, {
						key: range, data, t, useSessions, sessionSort,
						onSessionSort: changeSort, onLoadMore: loadMore,
					}) : null));
		}
		//#endregion

		//#region title + open button
		function MonitorTitle({ useTabInfo }) {
			const { tab } = useTabInfo();
			return h("span", {
				style: { display: "inline-flex", alignItems: "center", gap: 5, minWidth: 0 },
			},
			h(MonitorIcon, { size: 14 }),
			h("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, tab.title));
		}

		function OpenButton({ t, open }) {
			return h(Fragment, null,
				h("style", null, ".tgm-open{width:28px;height:28px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}.tgm-open:hover{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent)}.tgm-open:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}"),
				h("button", {
					type: "button",
					className: "tgm-open",
					"aria-label": t("open"),
					title: t("open"),
					"data-model-route-monitor-open": "",
					onClick: () => {
						try {
							open();
						} catch (error) {
							console.error("model-route-monitor: cannot open the monitor tab", error);
						}
					},
				}, h(MonitorIcon, { size: 15 })));
		}
		//#endregion

		//#region plugin
		const inject = ["slots", "locale", "sidebarRightTabs", "sidebarRight", "settingsNavigation"];

		function ConfigGuide({ openSettings, t }) {
			const text = (key, fallback) => typeof t === "function" ? t(key) : fallback;
			const open = typeof openSettings === "function" ? () => openSettings("models") : null;
			return h("div", { className: "tgm-config-guide", "data-model-route-config-guide": "" },
				h("div", { className: "tgm-config-guide-copy" },
					h("h3", null, text("config.title", "ModelRoute configuration")),
					h("p", null, text("config.description", "Configure ModelRoute in Settings → Models."))),
				open ? h("button", { type: "button", className: "tgm-button", "data-primary": "true", onClick: open }, text("config.open", "Open model settings")) : null);
		}

		function monitorDefinition(t) {
			return {
				id: ID,
				kind: KIND,
				priority: "extension",
				title: () => t("tab.title"),
				guide: [{
					id: "monitor",
					order: 5,
					title: () => t("guide.title"),
					description: () => t("guide.description"),
					icon: MonitorIcon,
				}],
			};
		}

		/**
		 * Register the right-Sidebar tab type, its body/title, and the one-click
		 * opening control in the conversation header.
		 * @param ctx - Client plugin context.
		 */
		function apply(ctx) {
			const t = ctx.locale.bind(NS);
			const openModelsSettings = typeof ctx.settingsNavigation?.open === "function"
				? () => ctx.settingsNavigation.open({ section: "models" })
				: undefined;
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "model-route-monitor: dictionaries");
			ctx.effect(() => ctx.sidebarRightTabs.register(monitorDefinition(t)), "model-route-monitor: tab type");
			const open = () => {
				ctx.sidebarRight.openTab(KIND);
			};
			ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
				name: "sidebar.right.pane.tab",
				key: ID,
				locale: NS,
			}, MonitorBody)), "model-route-monitor: tab body");
			ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab.title", () => ctx.slots.register({
				name: "sidebar.right.pane.tab.title",
				key: ID,
			}, MonitorTitle)), "model-route-monitor: tab title");
			ctx.effect(() => ctx.slots.inject("conversation.session.header.utilities", () => ctx.slots.register({
				name: "conversation.session.header.utilities",
				id: "model-route-monitor",
				order: 40,
				label: () => t("open"),
				locale: NS,
				inject: () => ({ open }),
			}, OpenButton)), "model-route-monitor: header open button");
			ctx.effect(() => ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
				name: "plugins.bundle.config",
				key: ID,
				inject: () => ({ openSettings: openModelsSettings, t }),
			}, ConfigGuide)), "model-route: configuration guide");

		}

		exports.inject = inject;
		exports.apply = apply;
		exports.MonitorBody = MonitorBody;
		exports.MonitorIcon = MonitorIcon;
		exports.ConfigGuide = ConfigGuide;
		exports.zh = zh;
		exports.en = en;
			return module.exports;
		})();
		const inject = Array.from(new Set([...panel.inject, ...monitor.inject]));
		/**
		 * Mount both browser surfaces on the same context: the Models-page card
		 * and the right-sidebar cost monitor.
		 */
		function apply(ctx) {
			panel.apply(ctx);
			monitor.apply(ctx);
		}
		const merged = {};
		Object.defineProperty(merged, Symbol.toStringTag, { value: "Module" });
		Object.assign(merged, panel, monitor);
		merged.inject = inject;
		merged.apply = apply;
		merged.panel = panel;
		merged.monitor = monitor;
		return merged;
	}
});
