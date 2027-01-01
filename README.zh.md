<div align="center">

<img src="packages/dsh-model-route/assets/logo.svg" width="96" height="96" alt="ModelRoute logo">

# ModelRoute

**让每一轮对话，都用得起的最便宜模型。**

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 用的智能模型路由与成本监控：
每次提问先花一次很便宜的判定，决定这一轮该用 `haiku` / `sonnet` / `opus`。一个包、一行 Host 插件、两处应用内配置。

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

**1. 安装一个 bundle**，在 **插件 → Add plugin** 里填：

- npm（推荐）：`@ochprince/dsh-model-route`
- Git 备用（无需发布）：`github:ochprince/model-route#path:packages/dsh-model-route`
- 本地路径（仅开发）：`packages/dsh-model-route` 的绝对路径

**2. 映射三个档位**：打开 **设置 → 模型 → ModelRoute**，为 Opus / Sonnet / Haiku 选择 Harness 里已有的 provider 和模型；填写判定端点和 API Key，点「测试」。`provider` 就是 Models 页已有的路由——地址、密钥和协议仍在那边管理。

**3. 指向 `auto`**：把默认模型（或某个会话）设为 provider `model-route`、模型 `auto`。

不需要改 `cordis.patch.yml`。单价默认按内置价格表自动匹配；需要覆盖时到 **插件 → ModelRoute** 修改。右栏的 **ModelRoute 成本** 页展示花费、节省和最近判定。

## 行为

| 场景 | 结果 |
| --- | --- |
| 新的用户消息 | 判定一次 |
| 同一回合内的工具续跑 | 沿用该决策，不判定 |
| 历史被压缩 / 重建 | 重新判定（旧决策的依据已不存在） |
| 委派子任务（`route_tier`） | 按任务本身单独判定 |
| 判定端点失败 | `fallbackTier`，请求照常完成 |
| 显式选 `opus`/`sonnet`/`haiku` | 绕过判定 |

Models 页的 ModelRoute 卡片直接改档位、判定端点和 API Key；插件页改价格；右栏看按档位统计的花费、相对「全部用 opus」的节省，以及最近判定记录。判定本身读到什么、依据哪些原则，见 [`docs/judge-prompt.zh.md`](docs/judge-prompt.zh.md)。

## 配置

| 位置 | 修改内容 |
| --- | --- |
| **设置 → 模型 → ModelRoute** | 档位 → provider + 模型、判定家族/端点/模型/API Key、判定代理、测试按钮 |
| **插件 → ModelRoute** | 成本监控单价：自动匹配内置价格表，或手动填写每档 USD/百万 token |
| `cordis.patch.yml`（可选） | 仅高级默认值：故障转移、判定超时/预算、辅助档位、委派、缓存、访问日志 |

正常安装需要的配置都有默认值。完整字段参考见 [`packages/dsh-model-route/README.zh.md`](packages/dsh-model-route/README.zh.md#高级配置可选)。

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

**必须改配置文件吗？**
不必。安装、档位映射、判定凭据和单价都能在插件界面里改。YAML 字段留给特殊部署，其他情况保持默认即可。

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

## 路线图（Roadmap）

以下是开发计划。当前 ModelRoute 仍通过三个固定档位路由，DaizongRouter 独立运行。

- **V4 Universal（优先）**：结合题面特征、模型能力画像和历史表现选模。对训练集未覆盖的模型，
  通过内置能力库和别名匹配获取画像。对能力未知的模型，支持手动指定画像、可选的本地校准和明确的回退策略。
- **ModelRoute 内置离线路由**：将 DaizongRouter 作为与 JEV、StartLux 并列的可选方案。
  随插件提供量化编码器、预训练权重和能力库，离线判定无需 Python 或判定服务 API Key。
  支持直接配置数量可变的 provider/model 候选列表，不再要求每个模型都映射到
  `haiku`、`sonnet` 或 `opus`。兼容现有三档配置，保留回合冻结、上下文压缩后重新判定、
  子任务委派和故障转移机制。
- **V4 Benchmark**：独立优化固定模型池下的单次调用路由，比较相同预算下的准确率和相同质量门槛下的成本。

这项改造具备分阶段落地的工程可行性：先让已知模型在本地完成选模，再分别留出单个模型、
整个模型系列和新发布的模型，验证泛化能力。能力画像须独立于测试结果构建。
还需在动态候选池和真实 Agent 会话中验证选模效果，实测 CPU 延迟和内存占用。
固定模型池的成绩不能证明路由器能可靠选择未见模型。

## 文档

- [判定提示词](docs/judge-prompt.zh.md) — 判定模型收到什么、按什么原则判断、返回什么
- [设计笔记](docs/design-notes.zh.md) — 取舍与实测依据

## 许可证

Apache-2.0，见 [LICENSE](LICENSE)。
