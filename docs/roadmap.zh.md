## DaizongRouter 算法迭代记录

[DaizongRouter](../router/README.zh.md) 是独立于 Harness 网关的可训练 Python 路由器。
以下标签标记算法源码快照，不代表软件包版本或提交包版本。当前的
[评测工具](../benchmark/llmrouterbench/README.md) 可以复现全部三版。

- **V3 · 分题型专家** — `daizong-method-v3`（`2be0d34`）。在 V2 的基础上融合字符、
  全文代码结构和对话意图特征，补充通用估计器遗漏的信号。[专家版报告](../benchmark/llmrouterbench/analysis/specialist-estimate.json)
- **V2 · 相对优势** — `daizong-method-v2`（`e3afb15`）。减去每道题的候选模型平均分，
  在相同题型内学习哪个模型更占优势。[相对优势报告](../benchmark/llmrouterbench/analysis/advantage-estimate.json)
- **V1 · Ridge + 近邻** — `daizong-method-v1`（`890ea01`）。根据题面和相似训练题，
  分别预测每个模型的得分与成本。这是默认方案。[基线报告](../benchmark/llmrouterbench/analysis/unofficial-estimate.md)

在当前评测工具中分别使用 `--method specialist`、`--method advantage` 或 `--method ridge`。
[方法说明](../router/docs/Method.md) 按相同预算对比五个种子的非官方回放结果，并区分最高准确率和最高节省率。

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
