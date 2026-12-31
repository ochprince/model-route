<div align="center">

# ModelRoute

**让每一轮对话，都用得起的最便宜模型。**

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 用的智能模型路由插件：
每次提问先花一次很便宜的判定，决定这一轮该用 `haiku` / `sonnet` / `opus`。

[快速开始](#快速开始) · [配置](#配置) · [行为](#行为) · [English](README.md)

</div>

---

## 它做什么

ModelRoute 只注册**一个** provider 路由，里面只有一个模型 `auto`：

```
你的提问 ─► 判定模型（约 1 秒）─► haiku | sonnet | opus ─► 你为该档配置的模型
```

- 档位由你定：三个档位各自指向你已经在 Harness 里配好的 provider 和模型。
- 一轮对话一个模型：工具续跑沿用该决策，上游前缀缓存持续命中。
- 判定只发生在三处：**新的用户回合**、**历史被压缩重建**、**委派子任务**。别处不判。
- 判定结果就是最终档位：没有隐藏的升档保底或置信度门槛。判定端点不可用时跑 `fallbackTier`（默认 `sonnet`），请求不会因此失败。

## 快速开始

**1. 克隆**

```bash
git clone https://github.com/ochprince/model-route.git
cd model-route
```

**2. 安装 bundle** —— 让 Harness 的 Agent 帮你装，或直接在插件管理里逐个安装：

> 帮我安装这三个 bundle：
> `/绝对路径/model-route/packages/dsh-llm-model-route`（网关，必需）
> `/绝对路径/model-route/packages/dsh-client-ui-model-route`（配置面板，可选）
> `/绝对路径/model-route/packages/dsh-model-route-monitor`（成本监控，可选）

**3. 加进 profile 补丁**（`$DSH_HOME/profiles/<profile>/cordis.patch.yml`）：

```yaml
- id: llm-model-route
  name: "@jiangshilong/dsh-llm-model-route"
  config:
    tiers:
      opus:   { provider: my-provider, model: strong-model }
      sonnet: { provider: my-provider, model: mid-model }
      haiku:  { provider: my-provider, model: cheap-model }
    enableRouter: jev
    router:
      jev:
        baseURL: https://api.typesafe.ai/v1   # 判定模型地址
        model: jev-latest
```

`provider` 就是 Models 页里已有的 provider 路由——不需要重新声明地址、密钥或协议。

**4. 把默认模型指过来**

```yaml
- id: agent-default-model
  name: "@deepseek-ai/dsh-agent-default-model"
  config:
    provider: model-route
    model: auto
```

重启 Harness。新会话从 `auto` 开始，模型选择器里多出一个 **ModelRoute**。

> 还没有判定模型的 key？`baseURL` 留空即可：每轮跑 `fallbackTier`，之后想开判定不用改别的东西。

## 行为

| 场景 | 结果 |
| --- | --- |
| 新的用户消息 | 判定一次 |
| 同一回合内的工具续跑 | 沿用该决策，不判定 |
| 历史被压缩 / 重建 | 重新判定（旧决策的依据已不存在） |
| 委派子任务（`route_tier`） | 按任务本身单独判定 |
| 判定端点失败 | `fallbackTier`，请求照常完成 |
| 显式选 `opus`/`sonnet`/`haiku` | 绕过判定 |

装上面板后，Models 页的 ModelRoute 卡片可以直接改档位、判定端点和 API Key；装监控后，
右栏能看到按档位统计的花费、相对「全部用 opus」的节省，以及最近判定记录。
判定本身读到什么、依据哪些原则，见 [`docs/judge-prompt.zh.md`](docs/judge-prompt.zh.md)。

## 配置

| 字段 | 默认 | 含义 |
| --- | --- | --- |
| `tiers` | — | 三个档位 → provider + 模型；可选有序 `fallbacks` 做故障转移 |
| `enableRouter` | `jev` | 判定家族：`jev` 或 `startlux` |
| `router.<family>` | — | 判定端点（`baseURL`、`model`、可选 `proxy`），或用已注册的 `provider` 路由当判定 |
| `fallbackTier` | `sonnet` | 判定不可用时的档位 |
| `auxiliary` | 压缩/标题 → `haiku` | 辅助调用不经过判定 |
| `cache.turnFreeze` | `true` | 一轮一个模型；设 `false` 则每次请求都判定 |
| `delegate.toolName` | `route_tier` | 委派判定工具名 |
| `log.enabled` | `false` | 把每次决策写入 `$DSH_HOME/logs/model-route.jsonl` |

完整字段（含 `router` 各家族的代理、超时、上下文预算，`cache`、`delegate`、`log`）：
[`packages/dsh-llm-model-route/README.zh.md`](packages/dsh-llm-model-route/README.zh.md)。

## 委派路由

把任务交给子智能体之前，主 Agent 可以先问这一档：

```
route_tier(task="重构调度层", context="只改 crates/scheduler，保持公开 API")
→ { tier: "opus", provider: "aiapi", model: "glm-5.3", alternatives: [...], usage_hint: "…" }
```

返回值可直接传给支持模型选择的 `subagent` 工具。判定读的是任务本身，与当前对话规模无关。

## 环境要求

- DeepSeek Harness（桌面或 Web），且能编辑 profile
- 三个档位对应的 provider 路由（端点、密钥、协议、模型探测都由 Models 页管理）
- 一个判定模型端点：TypeSafe System One（`jev`）、StartLux（`startlux`），或任何 OpenAI/Anthropic 兼容的 chat 路由

## 常见问题

**会破坏 prompt 缓存吗？**
不会。一轮只用一个模型，工具续跑沿用决策；历史被压缩时缓存本来就失效，所以才重新判定。

**会不会把该用强模型的活降级掉？**
判定读的是请求本身而不是对话长度，提示词也明确写了「延续先前工作不是难度证据」。真判错时，
代价是一次重试——仍然比所有轮都跑 opus 便宜。

**不装面板和监控能用吗？**
能。只装网关就够了，配置就是普通 YAML。

**必须用 JEV 吗？**
不必。判定可插拔：JEV、StartLux，或经由已注册 provider 路由的任意 chat 模型。

## DaizongRouter 算法迭代记录

[DaizongRouter](router/README.zh.md) 是独立于上述 Harness 网关的可训练 Python 路由器。
以下标签标记算法源码快照，不代表软件包版本或提交包版本。当前的
[评测工具](benchmark/llmrouterbench/README.md) 可以复现全部三版。

- **V3 · 分题型专家** — `daizong-method-v3`（`2be0d34`）。在 V2 的基础上融合字符、
  全文代码结构和对话意图特征，补充通用估计器遗漏的信号。[专家版报告](benchmark/llmrouterbench/analysis/specialist-estimate.json)
- **V2 · 相对优势** — `daizong-method-v2`（`e3afb15`）。减去每道题的候选模型平均分，
  在相同题型内学习哪个模型更占优势。[相对优势报告](benchmark/llmrouterbench/analysis/advantage-estimate.json)
- **V1 · Ridge + 近邻** — `daizong-method-v1`（`890ea01`）。根据题面和相似训练题，
  分别预测每个模型的得分与成本。这是默认方案。[基线报告](benchmark/llmrouterbench/analysis/unofficial-estimate.md)

在当前评测工具中分别使用 `--method specialist`、`--method advantage` 或 `--method ridge`。
[方法说明](router/docs/Method.md) 按相同预算对比五个种子的非官方回放结果，并区分最高准确率和最高节省率。

## 文档

- [判定提示词](docs/judge-prompt.zh.md) — 判定模型收到什么、按什么原则判断、返回什么
- [设计笔记](docs/design-notes.zh.md) — 取舍与实测依据

## 许可证

Apache-2.0，见 [LICENSE](LICENSE)。
