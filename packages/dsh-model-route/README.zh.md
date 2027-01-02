# @ochprince/dsh-model-route

**给 DeepSeek Harness 用的智能模型路由与成本监控，一个包搞定。**

[English](README.md) | 中文

## 概述

ModelRoute 只注册一个 provider 路由（`model-route`），里面只有一个模型 `auto`。每个新的用户回合由判定模型从 `haiku` / `sonnet` / `opus` 中选一档，再转发到你为该档映射的 provider 和模型。同一个包还提供可选的委派选模工具（`route_tier`）、Models 页的模型与单价配置卡，以及右栏的成本看板。只需要安装一个包、配置一行 Host 插件。

<p align="center">
  <img src="https://raw.githubusercontent.com/ochprince/model-route/main/packages/dsh-model-route/docs/assets/hero-zh.webp" width="100%" alt="ModelRoute 产品概览：按轮路由与实时成本看板（演示数据）">
</p>

## 快速开始

1. 在 **插件 → Add plugin** 安装本包：
   - npm（推荐）：`@ochprince/dsh-model-route`
   - Git 备用（无需发布）：`github:ochprince/model-route#path:packages/dsh-model-route`
   - 本地路径（仅开发）：填 `packages/dsh-model-route` 的绝对路径
2. 在 **设置 → 模型 → ModelRoute** 右侧点击「编辑」，把 Opus、Sonnet、Haiku 映射到 Harness 里已有的任意 provider 模型；填写判定端点和 API Key 后点击「应用」统一保存。
3. 把默认模型（或某个会话）指向 provider `model-route`、模型 `auto`。

「测试」会用当前表单分别调用判定模型和各档主模型，逐项显示结果，可能产生费用。

单价默认自动匹配，可在档位下方切换为手动。不需要修改 `cordis.patch.yml`。

也可以在 **插件 → Discover → Add index source** 中添加 ModelRoute 索引（需先开启实验性的 **Custom plugin indexes**）：`https://ochprince.github.io/model-route/index.json`。

## 配置放在哪里

| 位置 | 修改内容 |
| --- | --- |
| **设置 → 模型 → ModelRoute** | 判定模型、密钥、代理、档位映射、自动或手动单价 |
| **右栏 → ModelRoute 成本** | 只读展示用量、成本、节省、会话、最近判定和委派记录 |

其余选项都有可用的默认值。下面的高级 YAML 字段是给特殊部署准备的，不是首次使用必需。

## 行为

| 场景 | 结果 |
| --- | --- |
| 新的用户消息 | 判定一次 |
| 同一回合内的工具续跑 | 沿用冻结的决策 |
| 请求前缀完全相同 | 复用备忘决策 |
| 历史压缩后重建 | 重新判定 |
| 通过 `route_tier` 委派子任务 | 按子任务本身判定 |
| 判定模型不可用或失败 | 使用 `fallbackTier`，默认 `sonnet` |
| 显式选择 `opus` / `sonnet` / `haiku` | 绕过判定 |

判定结果就是最终档位：没有升档保底、置信度门槛或跨轮保持。判错一次只多花一次重试。默认一轮只用一个模型，让上游前缀缓存持续命中。

判定模型只能看到当前用户请求、最近最多三轮「用户消息 + 该轮回答开头 200 字符」和上一轮档位；看不到助手回合全文、工具流量或 Agent 系统提示词。完整规则见[判定提示词](../../docs/judge-prompt.zh.md)。

## 成本口径

看板记录进入 `model-route` 的路由调用的输入、输出、缓存读、缓存写 token，并按档位计价：

<p align="center">
  <img src="https://raw.githubusercontent.com/ochprince/model-route/main/docs/assets/monitor-demo-zh.gif" width="360" alt="ModelRoute 成本监控动画：演示请求陆续到达，实际成本、节省金额与档位用量实时更新">
</p>

<p align="center"><sub>动画使用演示数据。<a href="https://raw.githubusercontent.com/ochprince/model-route/main/packages/dsh-model-route/docs/assets/monitor-zh-light.webp">浅色静态截图</a> · <a href="https://raw.githubusercontent.com/ochprince/model-route/main/packages/dsh-model-route/docs/assets/monitor-zh-dark.webp">深色模式</a>。</sub></p>

```text
单次成本 = 输入/1M×输入单价 + 输出/1M×输出单价
         + 缓存读/1M×缓存读单价 + 缓存写/1M×输入单价
全 Opus = 同一组 token 按 Opus 行计价
节省    = 全 Opus 基准 − 实际成本
```

未配置价格的档位只统计 token，不计成本与节省；只有同时具备实际档位单价和 Opus 单价的请求才计入节省，侧栏会显示覆盖了多少请求。故障转移后的请求仍按所在档位计价——同一档位内上游价格差异大时，给该档位设一个加权单价。

会话排行覆盖所选时间窗口内的全部会话，可用胶囊按时间、花费、节省金额或调用次数排序，默认按时间。会话、最近判定和委派记录每次加载 10 条，点击「更多」再加载 10 条，直到显示完整历史。

会话条目展示实际成本和节省金额；长标题保持单行并以省略号截断，悬停可查看完整标题。如果 DSH 把首条消息回退标题保存成了有长度限制的前缀，看板会通过 Host 的会话查询服务读取来源消息，使用完整归一化文本；模型生成的标题按存储值显示。

### 单价

**自动**（默认）按三档当前映射的 provider/model 匹配内置价格表。**手动**模式下，每档一行，填写输入、输出和缓存读单价（USD / 百万 token）。点击「应用」一起保存模型与单价。切回自动后手动值仍保留。

成本侧栏是只读的。它每 2 秒轮询本机同源快照，断线时保留最后一份数据。

## 高级配置（可选）

包自带的补丁只插入一行，全部依赖 schema 默认值：

```yaml
- insert:
    - id: llm-model-route
      name: "@ochprince/dsh-model-route"
```

特殊部署可在 profile 的 `cordis.patch.yml` 里按同一个行 id 覆盖字段。

| 字段 | 默认 | 含义 |
| --- | --- | --- |
| `route` | `model-route` | 暴露给 Harness 的 provider 路由名 |
| `displayName` | `ModelRoute 智能模型路由` | 选择器和卡片里的显示名 |
| `tiers.<tier>.provider` / `.model` | — | 上游 provider 路由与模型 id |
| `tiers.<tier>.reasoningEffort` | — | 可选推理档位 |
| `tiers.<tier>.fallbacks` | `[]` | 首个 chunk 前按顺序尝试的故障转移候选 |
| `enableRouter` | `jev` | 判定家族：`jev` 或 `startlux` |
| `router.<family>.baseURL` / `.model` | 空 | 结构化判定端点和模型；留空表示无判定，每轮用 `fallbackTier` |
| `router.<family>.proxy` | 空 | 仅判定请求使用的 HTTP(S) 代理 |
| `router.<family>.provider` | 空 | 备选：用已注册 provider 路由的 chat 模型当判定 |
| `router.<family>.temperature` / `.timeoutMs` / `.maxRequestChars` | `0` / `20000` / `24000` | chat 判定采样、超时和上下文预算 |
| `router.<family>.prompt` | 空 | provider 路由判定的自定义系统提示词 |
| `router.<family>.thinkMode` / `.thinkBudget` / `.gate` / `.mix` / `.noneThreshold` | `auto` / — / `0.6` / `0.75` / `0.2` | 仅 StartLux 的思考控制 |
| `fallbackTier` | `sonnet` | 判定不可用或失败时使用的档位 |
| `relayToPrimary` | `true` | 低档候选耗尽后，是否尝试请求档位的主候选 |
| `auxiliary.compaction` / `.session-title` | `haiku` / `haiku` | 辅助调用直接使用的档位，不经判定 |
| `delegate.enabled` / `.toolName` | `true` / `route_tier` | 委派工具开关和名称 |
| `delegate.defaultMaxTier` / `.memo` / `.cacheTtlMs` / `.maxCandidates` | 空 / `true` / `3600000` / `3` | 委派上限、备忘和候选数量 |
| `cache.enabled` / `.turnFreeze` | `true` / `true` | 决策缓存与同回合冻结 |
| `cache.memoTtlMs` / `.memoMaxEntries` / `.replayRewrite` | 6 小时 / `512` / `true` | 前缀备忘有效期、容量与 replay 改写 |
| `log.enabled` / `.path` / `.maxBytes` / `.previewChars` | `false` / `$DSH_HOME/logs/model-route.jsonl` / 16 MiB / `400` | 决策 JSONL 访问日志 |
| `logDecisions` | `true` | 把决策写进 Harness 日志 |
| `prices.<tier>.{input,output,cacheRead}` | `0` | 手动档位单价（USD / 百万 token） |
| `autoPrices` | `true` | 用内置价格表解析单价，而不是 `prices` |

判定凭据保存在 Harness 凭据服务里：JEV 用 `JEV_API_KEY`，StartLux 用 `BAMBOO_API_KEY`。Models 页卡片直接写入，不回显已有值。

## 委派选模

把任务交给子智能体之前，主 Agent 可以先问判定模型哪一档合适：

```text
route_tier(task="重构调度层", context="只改 crates/scheduler，保持公开 API")
→ { tier: "opus", provider: "aiapi", model: "glm-5.3", alternatives: [...], usage_hint: "…" }
```

返回的 `provider` 和 `model` 可以直接传给支持模型选择的子智能体工具；未开启该能力时，子智能体沿用父模型，`usage_hint` 会说明。相同任务一小时内复用缓存的判定；判定失败返回兜底档位并置 `fallback: true`。

## 开发

```bash
npm run test          # 路由核心
npm run test:panel    # 模型与单价配置卡
npm run test:monitor  # 计价与聚合模型
npm run test:package  # manifest、patch、locale、图标、客户端注册
```

`test/adapter.test.mjs` 还会走真实 Harness LLM 接口，需要把已安装应用里的 `@deepseek-ai/*` peer 包链接到 `node_modules/@deepseek-ai`。

## 限制

- 每个新回合多一次判定调用；续跑和备忘命中不会调用。
- 判定失败直接走兜底档位，不会换另一个模型重试。
- 判定看不到工具输入/输出和助手回合全文，像「把它改回去」这样的指代只能靠更早的用户消息。
- 监控只覆盖本 Host 进程内、进入 `model-route` provider 路由的调用。
- 看板只识别 `opus` / `sonnet` / `haiku`；自定义档位显示为未识别。
- 计价是按档位的统一单价，不按上游模型或会话细分。

## 许可证

Apache-2.0，见 [LICENSE](../../LICENSE)。
