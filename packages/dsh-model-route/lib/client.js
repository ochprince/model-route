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
		 * volatile 字段（tiers / enableRouter / router / auxiliary），保存即写入 profile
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
		const tierGrid = {
			display: "grid",
			gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
			gap: 8,
		};
		const tierCard = {
			border: "0.5px solid var(--dsw-alias-border-l3)",
			borderRadius: 10,
			padding: "10px 12px",
			display: "flex",
			flexDirection: "column",
			gap: 8,
			minWidth: 0,
		};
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
			const group = groups.find((candidate) => candidate.id === providerValue);
			const modelOptions = (group?.models ?? []).map((model) => ({
				value: model.id,
				label: model.name && model.name !== model.id ? `${model.name}（${model.id}）` : model.id,
			}));
			if (modelValue !== "" && !modelOptions.some((option) => option.value === modelValue)) {
				modelOptions.push({ value: modelValue, label: `${modelValue}（配置文件指定）` });
			}
			if (providerValue !== "" && modelOptions.length === 0) {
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
		/** One tier slot: provider + model, nothing else. */
		function TierCard(props) {
			const { tier, draft, current, groups, disabled, setDraft } = props;
			const base = ["tiers", tier];
			const providerValue = draft[`${base.join(".")}.provider`] ?? textAt(current, [...base, "provider"]);
			const modelValue = draft[`${base.join(".")}.model`] ?? textAt(current, [...base, "model"]);
			return react_jsx_runtime.jsxs("div", {
				style: tierCard,
				children: [
					react_jsx_runtime.jsx("span", { style: sectionTitle, children: TIER_LABELS[tier] ?? tier }),
					react_jsx_runtime.jsx("span", { style: hint, children: TIER_HINTS[tier] ?? "" }),
					react_jsx_runtime.jsx(ModelPicker, {
						disabled,
						groups,
						providerValue,
						modelValue,
						onProvider: (next) => setDraft(`${base.join(".")}.provider`, next),
						onModel: (next) => setDraft(`${base.join(".")}.model`, next),
					}),
				],
			});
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
				style: { display: "flex", flexDirection: "column", gap: 10 },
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
						hint: "存进 Harness 凭据服务，不回显；每个判定家族各存一份。",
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
		function buildPlan(draft, current) {
			const ops = [];
			const secrets = [];
			const invalid = [];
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
		/**
		 * The panel rendered on the gateway's provider card. Slot props carry the
		 * row entry; injected props carry the services (forms, remote).
		 */
		function TierGatewayCard(props) {
			const entry = props.provider;
			if (entry?.provider !== ROUTE) return null;
			if (entry.settingsNs !== undefined && entry.settingsNs !== NS) return null;
			const remote = props.remote;
			const forms = props.forms;
			const form = forms?.get?.(entry.settingsNs ?? NS) ?? null;
			const snapshot = useFormSnapshot(form);
			const catalog = useCatalog(remote, props.watch);
			const value = snapshot?.value ?? null;
			const [draft, setDraftState] = react.useState({});
			// The family the form is *showing*: a staged switch must retarget the
			// key presence check and the proxy section, not just the fields.
			const cardKind = judgeKindOfDraft(value, draft);
			const keyRef = JUDGE_KEY_ENVS[cardKind];
			const [refreshKey, setRefreshKey] = react.useState(0);
			const keyState = useCredential(remote, keyRef, refreshKey);
			const [busy, setBusy] = react.useState(false);
			const [testing, setTesting] = react.useState(false);
			const [notice, setNotice] = react.useState(null);
			const writable = snapshot?.writable === true;
			const disabled = !writable || busy;
			const setDraft = react.useCallback((key, next) => {
				setNotice(null);
				setDraftState((previous) => ({ ...previous, [key]: next }));
			}, []);
			const dirty = Object.keys(draft).length > 0;
			const onDiscard = () => {
				setDraftState({});
				setNotice(null);
			};
			const onTest = async () => {
				if (testing) return;
				setTesting(true);
				setNotice(null);
				try {
					const response = await fetch(JUDGE_TEST_PATH, {
						method: "POST",
						headers: { "content-type": "application/json" },
						body: JSON.stringify({
							...routerForTest(value, draft),
							key: draft["@key"] ?? "",
						}),
					});
					const payload = await response.json();
					if (payload?.ok === true) {
						const score = typeof payload.confidence === "number" ? `（置信度 ${payload.confidence.toFixed(2)}）` : "";
						setNotice({ ok: true, text: `判定：${payload.tier}${score} · ${(payload.ms / 1000).toFixed(1)}s` });
					} else {
						setNotice({ ok: false, text: `测试失败：${payload?.error ?? "未知错误"}` });
					}
				} catch (error) {
					setNotice({ ok: false, text: `测试失败：${error instanceof Error ? error.message : String(error)}` });
				} finally {
					setTesting(false);
				}
			};

			const onSave = async () => {
				if (!form || busy) return;
				const plan = buildPlan(draft, value);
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
					setDraftState({});
					setRefreshKey((count) => count + 1);
					setNotice({ ok: true, text: "已保存" });
				} else {
					setNotice({ ok: false, text: failures.join("；") });
				}
			};
			if (snapshot !== null && snapshot.status !== "ready" && snapshot.status !== "loading") {
				return react_jsx_runtime.jsx("div", { style: card, children: react_jsx_runtime.jsx("p", { style: hintWarn, role: "status", children: "设置文档不可用。" }) });
			}
			return react_jsx_runtime.jsxs("div", {
				style: card,
				children: [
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
					react_jsx_runtime.jsx("p", {
						style: hint,
						children: "档位单价在「插件 → ModelRoute」里修改；其余选项用默认值即可。",
					}),
					react_jsx_runtime.jsx(ProxySection, {
						value: draft[`router.${cardKind}.proxy`] ?? textAt(value, ["router", cardKind, "proxy"]),
						disabled,
						onChange: (next) => setDraft(`router.${cardKind}.proxy`, next),
					}),
					react_jsx_runtime.jsxs("div", {
						style: footer,
						children: [
							react_jsx_runtime.jsx(Button, {
								variant: "primary",
								size: "sm",
								disabled: disabled || !dirty,
								onClick: onSave,
								children: busy ? "保存中…" : "保存",
							}),
							react_jsx_runtime.jsx(Button, {
								variant: "outline",
								size: "sm",
								disabled: testing,
								onClick: onTest,
								children: testing ? "测试中…" : "测试",
							}),
							dirty && !busy ? react_jsx_runtime.jsx(Button, {
								variant: "outline",
								size: "sm",
								disabled: busy || testing,
								onClick: onDiscard,
								children: "放弃修改",
							}) : null,
							dirty ? react_jsx_runtime.jsx("span", { style: hintWarn, children: "有未保存的修改" }) : null,
							notice !== null ? react_jsx_runtime.jsx("span", { style: notice.ok === true ? noticeOk : noticeBad, role: "status", children: notice.text }) : null,
							!writable ? react_jsx_runtime.jsx("span", { style: hintWarn, children: "只读。" }) : null,
						],
					}),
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
		const ENTRY_ID = "llm-model-route";
		const SNAPSHOT_URL = "/model-route-monitor/snapshot";
		const TIERS = ["opus", "sonnet", "haiku"];
		const FIELDS = ["input", "output", "cacheRead"];
		const RANGES = ["1h", "1d", "7d", "all"];
		//#endregion

		//#region copy
		const zh = {
			"tab.title": "ModelRoute 成本",
			"guide.title": "ModelRoute 成本监控",
			"guide.description": "实时查看 Opus / Sonnet / Haiku 用量与相对全 Opus 的节省",
			"open": "打开 ModelRoute 成本监控",
			"title": "ModelRoute 成本监控",
			"subtitle": "全局会话 · 网关实时用量",
			"refresh": "立即刷新",
			"range.1h": "1 小时",
			"range.1d": "24 小时",
			"range.7d": "7 天",
			"range.all": "全部",
			"rangeLabel": "时间范围",
			"savings": "相对全 Opus 节省",
			"savingRate": "节省比例",
			"requests": "请求",
			"sessions": "会话",
			"cacheHit": "缓存命中",
			"input": "输入",
			"output": "输出",
			"cacheRead": "缓存读",
			"cost": "成本",
			"price": "单价",
			"priceTitle": "档位单价",
			"priceMode": "价格模式",
			"priceAutoNote": "单价自动取自网关与内置价格表。切到手动可覆盖。",
			"priceManualNote": "手动单价会保存下来；切回自动后仍保留，随时可以切回来。",
			"priceLocation": "单价在「插件 → ModelRoute」的设置页中修改。",
			"settingsTitle": "费用与单价",
			"settingsNote": "三档单价用于成本监控；模型映射在「设置 → 模型 → ModelRoute」中配置。",
			"more": "展开全部",
			"less": "收起",
			"autoPricesLabel": "自动",
			"manualPricesLabel": "手动",
			"autoToggleFailed": "切换价格模式失败",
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
			"delegations": "委派判定",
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
			"save": "保存单价",
			"saving": "保存中…",
			"saved": "单价已保存",
			"saveFailed": "保存未被接受，请重试",
			"discard": "取消",
			"invalid": "请填写非负数字",
			"noForm": "设置服务不可用，单价暂不可编辑。",
			"readonly": "当前配置只读。",
			"loading": "读取中…",
			"empty": "网关还没有调用记录。使用 auto 档发起对话后，这里会实时出现数据。",
			"error": "读取失败",
			"retry": "重试",
			"gatewayMissing": "没有读到 model-route 配置，档位归因可能不完整。",
			"unknown": "未识别",
			"unknownTier": "未识别档位",
			"noPrice": "设置单价后计算",
			"comparable": "经济性覆盖 {priced}/{total} 次请求",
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
			"updated": "更新于",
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
		};
		const en = {
			"tab.title": "ModelRoute Cost",
			"guide.title": "ModelRoute cost monitor",
			"guide.description": "Live Opus / Sonnet / Haiku usage and savings versus all-Opus",
			"open": "Open ModelRoute cost monitor",
			"title": "ModelRoute cost monitor",
			"subtitle": "All sessions · live gateway usage",
			"refresh": "Refresh now",
			"range.1h": "1 hour",
			"range.1d": "24 hours",
			"range.7d": "7 days",
			"range.all": "All",
			"rangeLabel": "Time range",
			"savings": "Saved versus all-Opus",
			"savingRate": "Savings rate",
			"requests": "Requests",
			"sessions": "Sessions",
			"cacheHit": "Cache hit",
			"input": "Input",
			"output": "Output",
			"cacheRead": "Cache read",
			"cost": "Cost",
			"price": "Price",
			"priceTitle": "Tier unit prices",
			"priceMode": "Price mode",
			"priceAutoNote": "Prices follow the gateway and the bundled catalog. Switch to Manual to override.",
			"priceManualNote": "Manual prices are kept when you switch back to Auto, so you can return to them anytime.",
			"priceLocation": "Edit prices on the ModelRoute bundle page under Plugins.",
			"settingsTitle": "Cost and unit prices",
			"settingsNote": "Tier prices drive cost monitoring; model mappings live in Settings → Models → ModelRoute.",
			"more": "Show all",
			"less": "Show less",
			"autoPricesLabel": "Auto",
			"manualPricesLabel": "Manual",
			"autoToggleFailed": "Could not switch the price mode",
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
			"delegations": "Delegation judgments",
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
			"save": "Save prices",
			"saving": "Saving…",
			"saved": "Prices saved",
			"saveFailed": "The save was not accepted; try again",
			"discard": "Cancel",
			"invalid": "Enter non-negative numbers",
			"noForm": "The settings service is unavailable, so prices cannot be edited here.",
			"readonly": "This configuration is read-only.",
			"loading": "Loading…",
			"empty": "No gateway calls yet. Start a conversation on the auto model and data will appear here live.",
			"error": "Could not read the monitor",
			"retry": "Retry",
			"gatewayMissing": "No model-route configuration was found; tier attribution may be incomplete.",
			"unknown": "Unrecognized",
			"unknownTier": "Unrecognized tier",
			"noPrice": "Set prices to calculate",
			"comparable": "Economics cover {priced}/{total} requests",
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
			"updated": "Updated",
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
		};
		//#endregion

		//#region styles
		const CSS = `
.tgm-root{--tgm-display:'Iowan Old Style','Charter','Iowan',Georgia,'Times New Roman',serif;--tgm-mono:ui-monospace,SFMono-Regular,Menlo,monospace;--tgm-hair:0.5px solid var(--dsw-alias-border-l2);flex:1 1 0;height:100%;max-height:100%;min-height:0;display:flex;flex-direction:column;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:14.5px;line-height:1.6;overflow:hidden}
.tgm-root *,.tgm-root *::before,.tgm-root *::after{box-sizing:border-box}
.tgm-top{position:relative;z-index:2;flex:0 0 auto;display:flex;flex-direction:column;gap:14px;padding:20px 18px 16px;border-bottom:1.5px solid color-mix(in srgb,var(--dsw-alias-label-primary) 78%,transparent);background:var(--dsw-alias-bg-base)}
.tgm-title-row{display:flex;align-items:flex-start;gap:10px;min-width:0}
.tgm-title-mark{flex:none;width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,transparent)}
.tgm-title-copy{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}
.tgm-title{font-family:var(--tgm-display);font-weight:700;font-size:17.5px;line-height:24px;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-subtitle{font-family:var(--tgm-mono);font-size:10.5px;line-height:15px;text-transform:uppercase;letter-spacing:.09em;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-refresh{width:32px;height:32px;border:0;border-radius:9px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
.tgm-refresh:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent)}
.tgm-refresh:disabled{opacity:.45;cursor:default}
.tgm-refresh:focus-visible,.tgm-chipbtn:focus-visible,.tgm-open:focus-visible,.tgm-button:focus-visible,.tgm-price-input:focus-visible,.tgm-section-action:focus-visible,.tgm-copy:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.tgm-controls{display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:wrap}
.tgm-ranges{display:flex;align-items:center;gap:2px;padding:3px;border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent);min-width:0;overflow:hidden}
.tgm-chipbtn{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:22px;padding:3px 10px;border-radius:8px;cursor:pointer;white-space:nowrap}
.tgm-chipbtn:hover{color:var(--dsw-alias-label-primary)}
.tgm-chipbtn[data-active="true"]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 0 0 .5px var(--dsw-alias-border-l2)}
.tgm-live{display:inline-flex;align-items:center;gap:5px;margin-left:auto;font-family:var(--tgm-mono);font-size:10.5px;line-height:16px;letter-spacing:.05em;color:var(--dsw-alias-brand-primary);white-space:nowrap}
.tgm-live i{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-brand-primary);animation:tgm-pulse 1.6s ease-in-out infinite;flex:none}
.tgm-live + .tgm-updated{margin-left:0}
@keyframes tgm-pulse{0%,100%{opacity:1}50%{opacity:.3}}
.tgm-updated{margin-left:auto;font-family:var(--tgm-mono);font-size:10.5px;line-height:16px;letter-spacing:.04em;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-top-notice{display:flex;align-items:flex-start;gap:9px;padding:9px 11px;border:var(--tgm-hair);border-radius:9px;font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}
.tgm-top-notice[data-tone="ok"]{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 32%,var(--dsw-alias-border-l2))}
.tgm-top-notice[data-tone="warn"]{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 32%,var(--dsw-alias-border-l2))}
.tgm-top-notice[data-tone="error"]{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 34%,var(--dsw-alias-border-l2))}
.tgm-top-notice span{flex:1;min-width:0;overflow-wrap:anywhere}
.tgm-scroll{flex:1 1 auto;min-height:0;overflow-y:scroll;overflow-x:hidden;overscroll-behavior:contain;scrollbar-gutter:stable;scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--dsw-alias-label-primary) 24%,transparent) transparent;padding:22px 18px 56px;display:flex;flex-direction:column;gap:28px}
.tgm-scroll > *{flex:0 0 auto}
.tgm-scroll::-webkit-scrollbar{width:10px}
.tgm-scroll::-webkit-scrollbar-track{background:transparent}
.tgm-scroll::-webkit-scrollbar-thumb{background:color-mix(in srgb,var(--dsw-alias-label-primary) 22%,transparent);border:3px solid transparent;background-clip:padding-box;border-radius:999px}
.tgm-scroll::-webkit-scrollbar-thumb:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 34%,transparent);border:3px solid transparent;background-clip:padding-box}
.tgm-banner{display:flex;align-items:flex-start;gap:9px;border:var(--tgm-hair);border-radius:10px;padding:12px 14px;font-size:12.5px;line-height:19px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}
.tgm-banner[data-tone="warn"]{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 32%,var(--dsw-alias-border-l2))}
.tgm-banner[data-tone="error"]{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 34%,var(--dsw-alias-border-l2))}
.tgm-banner[data-tone="ok"]{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 32%,var(--dsw-alias-border-l2))}
.tgm-banner-text{flex:1;min-width:0;overflow-wrap:anywhere}
.tgm-retry{border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;padding:0 2px;white-space:nowrap}
.tgm-summary{display:flex;flex-direction:column;gap:14px;min-width:0}
.tgm-hero{position:relative;container-type:inline-size;overflow:hidden;border:var(--tgm-hair);border-radius:16px;padding:20px 20px 22px;background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,var(--dsw-alias-bg-layer-1)),var(--dsw-alias-bg-layer-1) 62%);display:flex;flex-direction:column;gap:10px}
.tgm-hero-label{font-family:var(--tgm-mono);font-size:10.5px;line-height:16px;text-transform:uppercase;letter-spacing:.09em;color:var(--dsw-alias-label-secondary);display:flex;align-items:center;gap:6px}
.tgm-hero-value{font-family:var(--tgm-display);font-size:40px;font-size:clamp(32px,12.4cqi,44px);line-height:1.12;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--dsw-alias-state-success-primary);width:auto;max-width:100%;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-hero-value[data-negative="true"]{color:var(--dsw-alias-state-error-primary)}
.tgm-hero-value[data-muted="true"]{font-size:22px;line-height:32px;font-weight:600;color:var(--dsw-alias-label-secondary);white-space:normal}
.tgm-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.tgm-kpi{border:var(--tgm-hair);border-radius:12px;padding:14px 15px;background:var(--dsw-alias-bg-layer-1);min-width:0}
.tgm-kpi-value{font-family:var(--tgm-display);font-size:24px;line-height:32px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-kpi-label{font-family:var(--tgm-mono);font-size:10px;line-height:15px;text-transform:uppercase;letter-spacing:.08em;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-section{display:flex;flex-direction:column;gap:16px;min-width:0}
.tgm-section-head{display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:wrap;padding-bottom:10px;border-bottom:0.5px solid var(--dsw-alias-border-l1)}
.tgm-section-head h2{margin:0;font-family:var(--tgm-display);font-size:18.5px;line-height:26px;font-weight:700;letter-spacing:-.005em;color:var(--dsw-alias-label-primary);white-space:nowrap}
.tgm-section-action{margin-left:auto;border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:11.5px;line-height:16px;padding:0 2px;cursor:pointer;white-space:nowrap}
.tgm-section-action:hover{text-decoration:underline;text-underline-offset:2px}
.tgm-section-hint{margin-left:auto;font-size:11px;line-height:17px;color:var(--dsw-alias-label-tertiary);text-align:right}
.tgm-tiers{display:flex;flex-direction:column;gap:12px}
.tgm-tier{position:relative;border:var(--tgm-hair);border-radius:14px;padding:16px 16px 15px;background:var(--dsw-alias-bg-layer-1);display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"top top" "model cost" "meta cost" "meter meter" "tokens save";gap:8px 16px;min-width:0;overflow:hidden}
.tgm-tier:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--tgm-accent,var(--dsw-alias-brand-primary));opacity:.85}
.tgm-tier[data-tier="opus"]{--tgm-accent:var(--dsw-alias-brand-primary)}
.tgm-tier[data-tier="sonnet"]{--tgm-accent:var(--dsw-alias-state-success-primary)}
.tgm-tier[data-tier="haiku"]{--tgm-accent:var(--dsw-alias-state-warn-primary)}
.tgm-tier[data-tier="unknown"]{--tgm-accent:var(--dsw-alias-state-idle-primary)}
.tgm-tier-top{grid-area:top;display:flex;align-items:center;gap:8px;min-width:0}
.tgm-dot{width:8px;height:8px;border-radius:50%;background:var(--tgm-accent,var(--dsw-alias-brand-primary));flex:none}
.tgm-tier-name{font-size:15px;line-height:22px;font-weight:650;letter-spacing:-.005em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-tier-share{margin-left:auto;font-family:var(--tgm-mono);font-size:11.5px;line-height:18px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;flex:none}
.tgm-tier-model{grid-area:model;font-family:var(--tgm-mono);font-size:11.5px;line-height:18px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:18px}
.tgm-tier-cost{grid-area:cost;align-self:center;max-width:160px;text-align:right;font-family:var(--tgm-display);font-size:23px;line-height:31px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-tier-meta{grid-area:meta;font-family:var(--tgm-mono);font-size:11px;line-height:17px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-meter{grid-area:meter;height:9px;border-radius:99px;background:color-mix(in srgb,var(--tgm-accent,var(--dsw-alias-brand-primary)) 15%,transparent);overflow:hidden;margin-top:10px}
.tgm-meter span{display:block;height:100%;border-radius:99px;background:var(--tgm-accent,var(--dsw-alias-brand-primary));transition:width .45s ease}
.tgm-tier-tokens{grid-area:tokens;display:flex;gap:6px 12px;flex-wrap:wrap;font-family:var(--tgm-mono);font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-secondary);min-width:0}
.tgm-tier-tokens span{white-space:nowrap}
.tgm-tier-save{grid-area:save;max-width:52%;text-align:right;font-family:var(--tgm-mono);font-size:11.5px;line-height:17px;color:var(--dsw-alias-state-success-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-tier-save[data-negative="true"]{color:var(--dsw-alias-state-warn-primary)}
.tgm-list{display:flex;flex-direction:column;border:var(--tgm-hair);border-radius:12px;overflow:hidden;background:var(--dsw-alias-bg-layer-1)}
.tgm-row{display:flex;align-items:center;gap:12px;padding:12px 14px;min-width:0;border-top:0.5px solid var(--dsw-alias-border-l1)}
.tgm-row:first-child{border-top:0}
.tgm-row:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent)}
.tgm-row-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.tgm-row-title{font-size:13.5px;line-height:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.tgm-row-sub{display:flex;align-items:center;gap:8px;font-family:var(--tgm-mono);font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden}
.tgm-row-cost{flex:none;text-align:right;display:flex;flex-direction:column;gap:3px;font-variant-numeric:tabular-nums}
.tgm-row-cost b{font-size:13.5px;line-height:19px;font-weight:650;white-space:nowrap}
.tgm-row-cost span{font-family:var(--tgm-mono);font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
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
.tgm-chip[data-tier="opus"]{--tgm-accent:var(--dsw-alias-brand-primary)}
.tgm-chip[data-tier="sonnet"]{--tgm-accent:var(--dsw-alias-state-success-primary)}
.tgm-chip[data-tier="haiku"]{--tgm-accent:var(--dsw-alias-state-warn-primary)}
.tgm-chip[data-tier="unknown"]{--tgm-accent:var(--dsw-alias-state-idle-primary)}
.tgm-dots{display:inline-flex;gap:4px;align-items:center;flex:none}
.tgm-dots i{width:6px;height:6px;border-radius:50%;background:var(--tgm-accent,var(--dsw-alias-brand-primary));display:block}
.tgm-mode{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent);flex:none}
.tgm-mode .tgm-chipbtn{line-height:19px;padding:2px 9px;font-size:11.5px}
.tgm-mode .tgm-chipbtn:disabled{opacity:.5;cursor:default}
.tgm-mode .tgm-chipbtn:disabled:hover{color:var(--dsw-alias-label-secondary)}
.tgm-price-notice{font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.tgm-price-notice[data-tone="ok"]{color:var(--dsw-alias-state-success-primary)}
.tgm-price-notice[data-tone="bad"]{color:var(--dsw-alias-state-error-primary)}
.tgm-copy{border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:11.5px;line-height:16px;padding:0 2px;cursor:pointer;white-space:nowrap}
.tgm-price-panel{display:flex;flex-direction:column;gap:14px;border:var(--tgm-hair);border-radius:12px;padding:15px 16px 16px;background:var(--dsw-alias-bg-layer-1)}
.tgm-bundle-settings{display:flex;flex-direction:column;gap:12px;margin:4px 0 8px}
.tgm-bundle-head{display:flex;flex-direction:column;gap:4px}
.tgm-bundle-title{margin:0;font-size:14px;line-height:22px;font-weight:600;color:var(--dsw-alias-label-primary)}
.tgm-bundle-note{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.tgm-price-modes{display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:wrap}
.tgm-price-modes-label{font-family:var(--tgm-mono);font-size:10px;line-height:16px;text-transform:uppercase;letter-spacing:.08em;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.tgm-price-note{margin:0;font-size:11.5px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.tgm-price-toggle{margin-left:auto;border:0.5px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:22px;padding:0 9px;border-radius:7px;cursor:pointer;white-space:nowrap;transition:color .15s ease,border-color .15s ease,background .15s ease}
.tgm-price-toggle:hover{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,var(--dsw-alias-border-l2))}
.tgm-price-toggle[data-open="true"]{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent)}
.tgm-price-toggle:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.tgm-price-row{display:grid;grid-template-columns:64px repeat(3,minmax(0,1fr));gap:8px;align-items:end;min-width:0}
.tgm-price-name{font-size:12.5px;line-height:19px;font-weight:650;padding-bottom:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-price-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.tgm-price-field span{font-family:var(--tgm-mono);font-size:10px;line-height:15px;text-transform:uppercase;letter-spacing:.03em;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgm-price-input{box-sizing:border-box;width:100%;height:34px;padding:0 8px;font:inherit;font-size:13.5px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);border:0.5px solid var(--dsw-alias-border-l2);border-radius:8px;min-width:0}
.tgm-price-input:disabled{opacity:.5}
.tgm-price-actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.tgm-button{border:0.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:30px;padding:0 13px;border-radius:8px;cursor:pointer;white-space:nowrap}
.tgm-button:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent)}
.tgm-button[data-primary="true"]{background:var(--dsw-alias-brand-primary,#3b82f6);border-color:var(--dsw-alias-brand-primary,#3b82f6);color:#fff}
.tgm-button[data-primary="true"]:hover:not(:disabled){background:var(--dsw-alias-brand-primary,#3b82f6);border-color:var(--dsw-alias-brand-primary,#3b82f6);color:#fff;filter:brightness(.9)}
.tgm-button:disabled{opacity:.45;cursor:default}
.tgm-notice{font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-secondary);min-width:0;overflow-wrap:anywhere}
.tgm-notice[data-tone="ok"]{color:var(--dsw-alias-state-success-primary)}
.tgm-notice[data-tone="bad"]{color:var(--dsw-alias-state-error-primary)}
.tgm-empty{display:flex;flex-direction:column;align-items:center;gap:12px;padding:36px 18px;border:0.5px dashed var(--dsw-alias-border-l2);border-radius:14px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.tgm-empty-mark{width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.tgm-open{width:30px;height:30px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
.tgm-open:hover{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent)}
@media (max-width:380px){.tgm-top{padding-left:12px;padding-right:12px}.tgm-scroll{padding-left:12px;padding-right:12px;gap:22px}.tgm-tier{padding:13px 13px 12px;gap:7px 12px}.tgm-tier-cost{font-size:20px;line-height:27px;max-width:120px}.tgm-hero{padding:17px 15px 19px}.tgm-kpi{padding:12px 12px}.tgm-kpi-value{font-size:21px;line-height:28px}.tgm-price-panel{padding:13px 13px 14px}}
@media (max-width:340px){.tgm-kpis{grid-template-columns:1fr 1fr}}
@media (prefers-reduced-motion:reduce){.tgm-meter span{transition:none}.tgm-live i{animation:none}}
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
			return h("section", { className: "tgm-section" },
				h("div", { className: "tgm-section-head" },
					h("h2", null, t("delegations")),
					h("span", null, rows.length > 0 ? clock(rows[0].at) : "")),
				h("div", { className: "tgm-list" }, rows.slice(0, 6).map((row, index) => {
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
				})));
		}

		function tierColor(tier) {
			if (tier === "opus") return "var(--dsw-alias-brand-primary)";
			if (tier === "sonnet") return "var(--dsw-alias-state-success-primary)";
			if (tier === "haiku") return "var(--dsw-alias-state-warn-primary)";
			return "var(--dsw-alias-state-idle-primary)";
		}

		function modelLabel(gateway, tier) {
			const mapping = gateway?.tiers?.[tier];
			if (!mapping) return null;
			return mapping.provider ? `${mapping.provider}/${mapping.model}` : mapping.model;
		}

		function useSnapshot(range, tick) {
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
						const response = await fetch(`${SNAPSHOT_URL}?range=${encodeURIComponent(range)}`, {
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
			}, [range, tick]);
			return state;
		}

		function useFormSnapshot(form) {
			const [snapshot, setSnapshot] = React.useState(() => (form ? form.getSnapshot() : null));
			React.useEffect(() => {
				if (!form) return undefined;
				setSnapshot(form.getSnapshot());
				return form.subscribe(() => setSnapshot(form.getSnapshot()));
			}, [form]);
			return snapshot;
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
			return h("div", { className: "tgm-ranges", role: "tablist", "aria-label": t("rangeLabel") },
				RANGES.map((value) => h("button", {
					key: value,
					type: "button",
					role: "tab",
					className: "tgm-chipbtn",
					"aria-selected": range === value,
					"data-active": range === value,
					onClick: () => onChange(value),
				}, t(`range.${value}`))));
		}

		function Kpi({ label, value }) {
			return h("div", { className: "tgm-kpi" },
				h("div", { className: "tgm-kpi-value", title: value }, value),
				h("div", { className: "tgm-kpi-label" }, label));
		}

		function TierChip({ tier, t }) {
			return h("span", { className: "tgm-chip", "data-tier": tier ?? "unknown" }, tierName(tier, t));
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

		//#region tier cards
		function TierCard({ row, gateway, t, currency }) {
			const label = tierName(row.tier, t);
			const top = Array.isArray(row.models) && row.models.length > 0 ? row.models[0] : null;
			const mapped = row.tier === "unknown" ? null : modelLabel(gateway, row.tier);
			const model = top
				? `${top.provider ? `${top.provider}/` : ""}${top.model}`
				: mapped ?? (row.tier === "unknown" ? t("unknownTier") : null);
			const modelExtra = Array.isArray(row.models) && row.models.length > 1 ? ` +${row.models.length - 1}` : "";
			const hasCost = row.pricedRequests > 0;
			const hasSavings = row.comparableRequests > 0;
			return h("div", { className: "tgm-tier", "data-tier": row.tier, "data-tgm-tier": row.tier },
				h("div", { className: "tgm-tier-top" },
					h("span", { className: "tgm-dot" }),
					h("span", { className: "tgm-tier-name", title: label }, label),
					h("span", { className: "tgm-tier-share", title: t("share") }, percent(row.share))),
				h("div", { className: "tgm-tier-model", title: `${model ?? ""}${modelExtra}` }, `${model ?? t("noModel")}${modelExtra}`),
				h("div", { className: "tgm-tier-cost", title: hasCost ? money(row.cost, currency) : t("noPrice") },
					hasCost ? money(row.cost, currency) : "—"),
				h("div", { className: "tgm-tier-meta" }, t("calls", { n: row.requests })),
				h("div", { className: "tgm-meter" }, h("span", { style: { width: `${Math.max(0, Math.min(1, row.share)) * 100}%` } })),
				h("div", { className: "tgm-tier-tokens" },
					h("span", { title: `${t("input")}: ${row.inputTokens}` }, `↑${compact(row.inputTokens)}`),
					h("span", { title: `${t("output")}: ${row.outputTokens}` }, `↓${compact(row.outputTokens)}`),
					h("span", { title: `${t("cacheRead")}: ${row.cacheReadTokens}` }, `⚡${compact(row.cacheReadTokens)}`)),
				h("div", {
					className: "tgm-tier-save",
					"data-negative": hasSavings && row.savings < 0,
					title: hasSavings ? `${t("savings")} ${money(row.savings, currency)}` : t("noPrice"),
				}, hasSavings
					? `${t("savingShort")} ${money(row.savings, currency)}`
					: t("noPrice")));
		}
		//#endregion

		//#region sessions + recent
		function SessionRowView({ row, t, currency, title }) {
			const tiers = Object.entries(row.tiers ?? {}).sort((left, right) => right[1] - left[1]);
			const display = typeof title === "string" && title.trim() !== "" ? title : shortSession(row.sessionId);
			return h("div", { className: "tgm-row" },
				h("div", { className: "tgm-row-main" },
					h("div", { className: "tgm-row-title", title: row.sessionId }, display),
					h("div", { className: "tgm-row-sub" },
						h("span", null, t("calls", { n: row.requests })),
						tiers.length > 0 ? h("span", { className: "tgm-dots" }, tiers.map(([tier, count]) => h("i", {
							key: tier,
							title: `${tierName(tier, t)}: ${count}`,
							style: { background: tierColor(tier) },
						}))) : null,
						h("span", null, timeAgo(row.lastAt ?? Date.now())))),
				h("div", { className: "tgm-row-cost" },
					h("b", null, row.pricedRequests > 0 ? money(row.cost, currency) : "—"),
					h("span", null, row.comparableRequests > 0 ? `${percent(row.savingsRate)} ${t("savingShort")}` : t("noPrice"))));
		}

		function SessionRowWithTitle(props) {
			const title = props.useSessions((sessions) => sessions.byId[props.row.sessionId]?.title);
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
					h("div", { className: "tgm-route-preview" }, preview),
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

		//#region price editor
		function toDraft(prices) {
			const source = prices ?? {};
			const draft = {};
			for (const tier of TIERS) {
				draft[tier] = {};
				for (const field of FIELDS) {
					const value = source?.[tier]?.[field];
					draft[tier][field] = Number.isFinite(Number(value)) ? String(Number(value)) : "0";
				}
			}
			return draft;
		}

		function hasManualPrices(prices) {
			return TIERS.some((tier) => FIELDS.some((field) => Number(prices?.[tier]?.[field]) > 0));
		}

		function PricePanel({ form, prices, manualPrices, autoPrices, onSetAuto, togglingAuto, autoNotice, onSaved, t }) {
			const formSnapshot = useFormSnapshot(form);
			const manual = formSnapshot?.value?.prices ?? manualPrices ?? {};
			const automatic = (formSnapshot?.value?.autoPrices ?? autoPrices) !== false;
			const current = automatic ? (prices ?? {}) : manual;
			const writable = form !== null && formSnapshot?.writable === true;
			const [draft, setDraft] = React.useState(null);
			const [saving, setSaving] = React.useState(false);
			const [notice, setNotice] = React.useState(null);
			const base = toDraft(current);
			const value = draft ?? base;
			const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(base);
			const busy = togglingAuto === true || saving || !writable;
			React.useEffect(() => {
				if (!automatic) return;
				setDraft(null);
				setNotice(null);
			}, [automatic]);
			const switchMode = (next) => {
				if (busy || next === automatic) return;
				setNotice(null);
				onSetAuto?.(next);
			};
			const update = (tier, field, next) => {
				setNotice(null);
				setDraft((previous) => {
					const buffer = previous ?? toDraft(current);
					return { ...buffer, [tier]: { ...buffer[tier], [field]: next } };
				});
			};
			const reset = () => {
				setDraft(null);
				setNotice(null);
			};
			const save = async () => {
				if (!form || saving) return;
				const normalized = {};
				const ops = [];
				for (const tier of TIERS) {
					normalized[tier] = {};
					for (const field of FIELDS) {
						const raw = value[tier][field];
						const number = Number(raw);
						if (String(raw).trim() === "" || !Number.isFinite(number) || number < 0) {
							setNotice({ tone: "bad", text: t("invalid") });
							return;
						}
						normalized[tier][field] = String(number);
						ops.push({ op: "set", path: ["prices", tier, field], value: number });
					}
				}
				// Saving an edited price is an explicit manual override: flip the
				// mode in the same write so the value just entered stays effective.
				ops.push({ op: "set", path: ["autoPrices"], value: false });
				setSaving(true);
				setNotice(null);
				try {
					const landed = await form.mutate(ops);
					if (!landed) {
						setNotice({ tone: "bad", text: t("saveFailed") });
						return;
					}
					setDraft(normalized);
					setNotice({ tone: "ok", text: t("saved") });
					onSaved?.();
				} catch (error) {
					setNotice({ tone: "bad", text: String(error?.message ?? error) });
				} finally {
					setSaving(false);
				}
			};
			const shownNotice = notice ?? autoNotice ?? null;
			return h("div", { className: "tgm-price-panel" },
				h("div", { className: "tgm-price-modes" },
					h("span", { className: "tgm-price-modes-label" }, t("priceMode")),
					h("div", { className: "tgm-mode", role: "group", "aria-label": t("priceMode") },
						h("button", {
							type: "button",
							className: "tgm-chipbtn",
							"data-active": automatic,
							"aria-pressed": automatic,
							disabled: busy,
							onClick: () => switchMode(true),
						}, t("autoPricesLabel")),
						h("button", {
							type: "button",
							className: "tgm-chipbtn",
							"data-active": !automatic,
							"aria-pressed": !automatic,
							disabled: busy,
							onClick: () => switchMode(false),
						}, t("manualPricesLabel")))),
				shownNotice ? h("div", { className: "tgm-price-notice", "data-tone": shownNotice.tone, role: "status" }, shownNotice.text) : null,
				automatic
					? h("p", { className: "tgm-price-note" }, t("priceAutoNote"))
					: h(Fragment, null,
						h("p", { className: "tgm-price-note" }, t("priceManualNote")),
						TIERS.map((tier) => h("div", { className: "tgm-price-row", key: tier },
							h("div", { className: "tgm-price-name" }, tierName(tier, t)),
							FIELDS.map((field) => h("label", { className: "tgm-price-field", key: field },
								h("span", null, t(field)),
								h("input", {
									className: "tgm-price-input",
									type: "number",
									inputMode: "decimal",
									min: "0",
									step: "any",
									"aria-label": `${tierName(tier, t)} ${t(field)}`,
									value: value[tier][field],
									disabled: !writable || saving,
									onChange: (event) => update(tier, field, event.target.value),
								}))))),
						h("div", { className: "tgm-price-actions" },
							h("button", {
								type: "button",
								className: "tgm-button",
								"data-primary": "true",
								disabled: !writable || saving,
								onClick: save,
							}, saving ? t("saving") : t("save")),
							dirty ? h("button", {
								type: "button",
								className: "tgm-button",
								disabled: saving,
								onClick: reset,
							}, t("discard")) : null,
							!form ? h("span", { className: "tgm-notice" }, t("noForm")) : null,
							form && formSnapshot && !writable ? h("span", { className: "tgm-notice" }, t("readonly")) : null)));
		}
		//#endregion

		//#region bundle settings (Plugins page)
		/**
		 * The bundle page's own settings: pricing is the only user-facing value
		 * that does not belong to model selection, so it lives here instead of in
		 * the cost sidebar or in cordis.patch.yml.
		 */
		function BundleSettings(props) {
			const { t, form } = props;
			const snapshot = useFormSnapshot(form);
			const [togglingAuto, setTogglingAuto] = React.useState(false);
			const [autoNotice, setAutoNotice] = React.useState(null);
			const value = snapshot?.value ?? {};
			const setAutoMode = React.useCallback(async (next) => {
				if (!form) {
					setAutoNotice({ tone: "bad", text: t("noForm") });
					return;
				}
				setTogglingAuto(true);
				setAutoNotice(null);
				try {
					const ops = [{ op: "set", path: ["autoPrices"], value: next }];
					const current = form.getSnapshot()?.value ?? {};
					if (!next && current.autoPrices !== false && !hasManualPrices(current.prices)) {
						// Switching to manual starts from the currently auto-resolved
						// prices when the user has never saved manual ones.
						try {
							const response = await fetch(`${SNAPSHOT_URL}?range=all`, {
								headers: { accept: "application/json" },
								cache: "no-store",
							});
							const payload = await response.json();
							if (payload?.ok === true && payload.prices) {
								for (const tier of TIERS) {
									for (const field of FIELDS) {
										const number = Number(payload.prices?.[tier]?.[field]);
										if (Number.isFinite(number) && number >= 0) {
											ops.push({ op: "set", path: ["prices", tier, field], value: number });
										}
									}
								}
							}
						} catch {
							// The user can still type the three prices.
						}
					}
					const landed = await form.mutate(ops);
					if (!landed) throw new Error(t("saveFailed"));
				} catch (error) {
					setAutoNotice({
						tone: "bad",
						text: `${t("autoToggleFailed")}: ${error instanceof Error ? error.message : String(error)}`,
					});
				} finally {
					setTogglingAuto(false);
				}
			}, [form, t]);
			return h("div", { className: "tgm-bundle-settings", "data-model-route-settings": "" },
				h("style", null, CSS),
				h("div", { className: "tgm-bundle-head" },
					h("h3", { className: "tgm-bundle-title" }, t("settingsTitle")),
					h("p", { className: "tgm-bundle-note" }, t("settingsNote"))),
				h(PricePanel, {
					form,
					prices: value.prices,
					manualPrices: value.prices,
					autoPrices: value.autoPrices !== false,
					onSetAuto: setAutoMode,
					togglingAuto,
					autoNotice,
					t,
				}));
		}
		//#endregion

		//#region monitor body
		function MonitorBody(props) {
			const { t, form, useSessions } = props;
			const [range, setRange] = React.useState("all");
			const [tick, setTick] = React.useState(0);
			const { data, error, loading } = useSnapshot(range, tick);
			const [showAllSessions, setShowAllSessions] = React.useState(false);
			const [showAllRecent, setShowAllRecent] = React.useState(false);
			React.useEffect(() => {
				setShowAllSessions(false);
				setShowAllRecent(false);
			}, [range]);

			const totals = data?.totals;
			const sessions = data?.sessions ?? [];
			const tiers = data?.tiers ?? [];
			const recent = (data?.recent ?? [])
			.slice(0, 12)
			.slice()
			.sort((left, right) => (right.lastAt ?? right.at ?? 0) - (left.lastAt ?? left.at ?? 0));
			const delegations = data?.delegations ?? [];
			const visibleSessions = sessions.slice(0, showAllSessions ? 12 : 4);
			const visibleRecent = recent.slice(0, showAllRecent ? 12 : 6);
			const priced = totals?.comparableRequests > 0 && (totals?.comparableOpusCost ?? 0) > 0;
			const comparable = totals?.requests > 0 && totals.comparableRequests < totals.requests;
			const savings = Number.isFinite(totals?.savings)
				? totals.savings
				: (totals?.comparableOpusCost ?? 0) - (totals?.comparableCost ?? 0);
			const savingsRate = priced
				? (Number.isFinite(totals?.savingsRate)
					? totals.savingsRate
					: (totals.comparableOpusCost > 0 ? savings / totals.comparableOpusCost : 0))
				: null;
			const lastAt = totals?.lastAt;
			return h("div", {
				className: "tgm-root",
				"data-model-route-monitor": "",
				"data-tgm-state": error ? "error" : loading && data === null ? "loading" : "ready",
			},
			h("style", null, CSS),
			h("header", { className: "tgm-top" },
				h("div", { className: "tgm-title-row" },
					h("div", { className: "tgm-title-mark" }, h(MonitorIcon, { size: 17 })),
					h("div", { className: "tgm-title-copy" },
						h("div", { className: "tgm-title" }, t("title")),
						h("div", { className: "tgm-subtitle" }, t("subtitle"))),
					h("button", {
						type: "button",
						className: "tgm-refresh",
						title: t("refresh"),
						"aria-label": t("refresh"),
						onClick: () => setTick((value) => value + 1),
					}, h(RefreshIcon))),
				h("div", { className: "tgm-controls" },
					h(RangeTabs, { range, onChange: setRange, t }),
					data?.pending?.count > 0 ? h("span", { className: "tgm-live", role: "status", title: data.pending.ms > 0 ? `${Math.round(data.pending.ms / 1000)}s` : "" },
						h("i", { "aria-hidden": "true" }),
						t("live"),
						data.pending.count > 1 ? ` · ${data.pending.count}` : "") : null,
					h("span", { className: "tgm-updated", title: lastAt ? clock(lastAt) : "" },
						lastAt ? `${t("updated")} ${timeAgo(lastAt)}` : ""))),
			h("div", { className: "tgm-scroll" },
				error ? h(Banner, {
					tone: "error",
					action: h("button", { type: "button", className: "tgm-retry", onClick: () => setTick((value) => value + 1) }, t("retry")),
				}, `${t("error")}: ${error.message}`) : null,
				data?.gateway?.found === false ? h(Banner, { tone: "warn" }, t("gatewayMissing")) : null,
				!data && loading ? h("div", { className: "tgm-empty" }, h("span", null, t("loading"))) : null,
				data && totals?.requests === 0 ? h(EmptyState, { t }) : null,
				data && totals?.requests > 0 ? h(Fragment, null,
					h("section", { className: "tgm-summary" },
						h("div", { className: "tgm-hero" },
							h("div", { className: "tgm-hero-label" }, t("savings")),
							h("div", {
								className: "tgm-hero-value",
								"data-negative": priced && savings < 0,
								"data-muted": !priced,
							}, priced ? money(savings, data.currency) : t("noPrice"))),
						h("div", { className: "tgm-kpis" },
							h(Kpi, { label: t("requests"), value: compact(totals.requests) }),
							h(Kpi, { label: t("sessions"), value: compact(totals.sessions) }),
							h(Kpi, { label: t("savingRate"), value: priced ? percent(savingsRate, 2) : "—" }))),
					comparable || (totals.pricedRequests > 0 && totals.comparableRequests === 0)
						? h(Banner, { tone: "warn" }, t("comparable", { priced: totals.comparableRequests, total: totals.requests }))
						: null,
					h("section", { className: "tgm-section" },
						h("div", { className: "tgm-section-head" },
							h("h2", null, t("byTier")),
							h("span", { className: "tgm-section-hint" }, t("priceLocation"))),
						h("div", { className: "tgm-tiers" },
							tiers.map((row) => h(TierCard, {
								key: row.tier,
								row,
								gateway: data.gateway,
								t,
								currency: data.currency,
							})))),
					h("section", { className: "tgm-section" },
						h("div", { className: "tgm-section-head" },
							h("h2", null, t("bySession")),
							sessions.length > 4 ? h("button", {
								type: "button",
								className: "tgm-section-action",
								onClick: () => setShowAllSessions((value) => !value),
							}, showAllSessions ? t("less") : t("more")) : null),
						sessions.length > 0
							? h("div", { className: "tgm-list" }, visibleSessions.map((row) => h(SessionRow, {
								key: row.sessionId,
								row,
								t,
								currency: data.currency,
								useSessions,
							})))
							: h("div", { className: "tgm-list" }, h("div", { className: "tgm-row" }, h("div", { className: "tgm-row-main" }, h("div", { className: "tgm-row-sub" }, t("noSessions")))))),
					h("section", { className: "tgm-section" },
						h("div", { className: "tgm-section-head" },
							h("h2", null, t("recent")),
							recent.length > 6 ? h("button", {
								type: "button",
								className: "tgm-section-action",
								onClick: () => setShowAllRecent((value) => !value),
							}, showAllRecent ? t("less") : t("more")) : null),
						recent.length > 0
							? h("div", { className: "tgm-list" }, visibleRecent.map((row, index) => h(RecentRoute, {
								key: `${row.at}-${index}-${row.sessionId ?? ""}-${row.turn ?? ""}`,
								row,
								t,
								currency: data.currency,
							})))
							: h("div", { className: "tgm-list" }, h("div", { className: "tgm-row" }, h("div", { className: "tgm-row-main" }, h("div", { className: "tgm-row-sub" }, t("noRecentDecisions"))))))) : null,
				h(DelegationList, { rows: delegations, t }),
				data && totals?.requests === 0 ? h("section", { className: "tgm-section" },
					h("div", { className: "tgm-section-head" }, h("h2", null, t("priceTitle"))),
					h("p", { className: "tgm-price-note" }, t("priceLocation"))) : null));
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
		const inject = ["slots", "locale", "sidebarRightTabs", "sidebarRight", "configForms"];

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
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "model-route-monitor: dictionaries");
			ctx.effect(() => ctx.sidebarRightTabs.register(monitorDefinition(t)), "model-route-monitor: tab type");
			const form = typeof ctx.configForms?.get === "function" ? ctx.configForms.get(ENTRY_ID) : null;
			const open = () => {
				ctx.sidebarRight.openTab(KIND);
			};
			ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
				name: "sidebar.right.pane.tab",
				key: ID,
				locale: NS,
				inject: () => ({ form }),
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
				locale: NS,
				inject: () => ({ form }),
			}, BundleSettings)), "model-route: bundle settings");
		}

		exports.inject = inject;
		exports.apply = apply;
		exports.MonitorBody = MonitorBody;
		exports.BundleSettings = BundleSettings;
		exports.PricePanel = PricePanel;
		exports.MonitorIcon = MonitorIcon;
		exports.zh = zh;
		exports.en = en;
			return module.exports;
		})();
		const inject = Array.from(new Set([...panel.inject, ...monitor.inject]));
		/**
		 * Mount both browser surfaces on the same context: the Models-page card
		 * and the right-sidebar cost monitor plus the Plugins-page settings card.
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
