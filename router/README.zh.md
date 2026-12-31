# DaizongRouter

**一个可在本地训练的路由器：学会为该请求选择值得使用的模型。**

[English](README.md) | 中文

## 概述

DaizongRouter 是一个面向成本感知模型路由的 Python 库。它从你自己的提示词观测结果中学习：
每个候选模型表现如何、消耗了多少成本。推理时，它为每个可选模型预测能力和成本，再选出一个在
两者之间取得最佳平衡的模型。

路由器在本地运行，不调用外部 judge 模型。它的文本编码器是冻结的，估计器规模很小，拟合后的
路由器就是一个普通 Python 对象，可以常驻内存，也可以根据训练数据重建。DaizongRouter 有意
只负责路由本身：数据加载、实验管理、服务化与结果校验，属于嵌入它的上层应用。

## 为什么使用 DaizongRouter

- **最便宜的够用能力。** 核心问题不是“哪个模型最强”，而是“哪个模型最便宜且大概率能完成这个任务？”
- **从观测结果中学习。** 训练记录把提示词、可用模型 ID、各模型得分和实际成本放在一起，不需要
  手写难度规则，也不需要调用外部 judge。
- **成本是显式的一等目标。** 能力与成本分别估计，并用一个 `cost_weight` 控制两者之间的权衡强度。
- **按题提供候选集合。** 每个推理查询携带自己可用的模型 ID；路由器不会推荐该请求不可用的模型。
- **默认本地、轻量。** 默认特征编码器是小型冻结 sentence-transformer，在 CPU 上即可快速拟合
  Ridge 估计器。
- **数据归调用方所有。** 这个库不知道你的数据来源、训练/测试协议、评测指标或输出文件格式。

## 安装

DaizongRouter 面向 Python 3.11。在仓库根目录执行：

```bash
uv venv --python 3.11 .venv
uv pip install --python .venv/bin/python -r router/requirements.txt
uv pip install --python .venv/bin/python --no-deps -e router
```

`requirements.txt` 固定默认配置所用的版本；[`pyproject.toml`](pyproject.toml) 声明可安装的
`daizong-router` 包及其依赖边界。

## 快速开始

```python
from pathlib import Path

from daizong_router import (
    DaizongRouter,
    RouterHyperparameters,
    RoutingQuery,
    TrainingQuestion,
    embed_prompts,
    load_or_build_embeddings,
)

# 1. 根据你自己的观测结果构造训练记录。
training = [
    TrainingQuestion(
        prompt="Explain why the scheduler retried the request.",
        candidates=("small-model", "large-model"),
        scores={"small-model": 0.2, "large-model": 0.9},
        costs={"small-model": 0.001, "large-model": 0.012},
    ),
    TrainingQuestion(
        prompt="Draft a short release note for a bug fix.",
        candidates=("small-model", "large-model"),
        scores={"small-model": 0.8, "large-model": 0.9},
        costs={"small-model": 0.001, "large-model": 0.012},
    ),
]
query = RoutingQuery(
    prompt="Summarize this incident in one sentence.",
    candidates=("small-model", "large-model"),
)

# 2. 用路由器默认的冻结编码器编码提示词文本。
prompts = [item.prompt for item in training]
all_prompts = prompts + [query.prompt]
digest_to_row, vectors = load_or_build_embeddings(all_prompts, Path("embedding-cache.npz"))
training_embeddings = embed_prompts(prompts, digest_to_row, vectors)

# 3. 拟合。每个实例拥有独立状态。
router = DaizongRouter(
    ("small-model", "large-model"),
    hyperparameters=RouterHyperparameters(),
)
router.fit(training, training_embeddings)

# 4. 在可选模型范围内路由新请求。
query_prompts = [query.prompt]
query_vectors = embed_prompts(query_prompts, digest_to_row, vectors)
scores, costs = router.predict(query_prompts, query_vectors)
selected = router.select([query], scores, costs, cost_weight=10.0)
print(selected[0])
```

传给 `embed_prompts` 的每条提示词都必须存在于编码缓存中；调用
`load_or_build_embeddings` 时应传入应用所需的完整提示词集合。

## 算法迭代记录

通过 `DaizongRouter` 的第二个参数选择算法，再拟合新实例。三版共用相同的训练数据格式和推理 API。

- **V3 · `specialist`**：`AdvantageParameters(specialist_weight=1.0)` 使用分题型专家修正（`expert`）。
  `blend` 预设将专家与 V2 的修正等权混合，同时调整成本权重：
  `AdvantageParameters(specialist_weight=0.5, frequency_power=2.0)`。
- **V2 · `advantage`**：`AdvantageParameters()` 在同一题型内学习模型的相对得分（`quality`）。
  设为 `score_alpha=18.0` 即对应 `local` 预设。
- **V1 · `ridge`**（默认）：`RouterHyperparameters()` 融合各模型的 Ridge 回归结果和相似题目的观测值。

详见[源码标签及报告](../README.zh.md#daizongrouter-算法迭代记录)和[评测说明](docs/Method.md)。
算法版本号与 Python 包版本号相互独立。

## 核心 API

| 对象 | 作用 |
| --- | --- |
| `DaizongRouter(model_names, hyperparameters=...)` | 拟合能力/成本估计器，并在可用候选中选模 |
| `TrainingQuestion(prompt, candidates, scores, costs)` | 一条提示词的监督训练输入 |
| `RoutingQuery(prompt, candidates)` | 不含分数、成本或标签的推理输入 |
| `RouterHyperparameters(...)` | 不可变的估计器与近邻参数 |
| `AdvantageParameters(...)` | 相对优势、分题型专家和成本加权参数 |
| `load_or_build_embeddings(prompts, cache_path, ...)` | 冻结提示词编码，并可选按内容寻址缓存 |
| `embed_prompts(prompts, digest_to_row, vectors)` | 为提示词列表选取缓存向量 |
| `prompt_digest(text)`、`unique_prompts(prompts)` | 确定性提示词哈希与去重工具 |

每个路由器实例调用一次 `router.fit(training_questions, training_embeddings)`。
`router.predict(prompts, embeddings)` 返回两个形状为 `(queries, model_names)` 的矩阵：
相对排序分（V3/V2）或期望得分（V1），以及预测美元成本。
`router.select(queries, scores, costs, cost_weight)` 只在每条查询的可用候选中选择，并返回一个模型 ID。

## 路由方式

对可用模型 \(m\)，默认方法估计期望任务能力 \(\hat p_m \in [0,1]\) 和美元实际成本
\(\hat c_m\)，并选择：

\[
m^\ast = \arg\max_{m \in B_q}
\bigl(\hat p_m(q) - \lambda \hat c_m(q)\bigr)
\]

其中 \(B_q\) 是这条提示词可用的模型集合，\(\lambda\) 就是 `cost_weight`。

- \(\lambda = 0\) 时只看预测能力。
- \(\lambda\) 越大，成本越重要；除非强模型被预测为能力提升足够大，否则更便宜的模型会胜出。
- 推理时扫描 \(\lambda\)，可以在同一个已拟合路由器上看到性能–成本前沿的多个工作点。
- 较小的 \(\lambda\) 更有表现力；很大的 \(\lambda\) 会趋近于成本优先策略。

这是“最便宜的够用能力”原则的定量形式：不为请求不需要的能力付费。

### 能力与成本估计器

使用默认的 `RouterHyperparameters` 时，DaizongRouter 对每个配置的模型拟合两个独立的 Ridge 回归：

- **能力：** 直接预测训练集中观测到的、位于 `[0, 1]` 的得分。
- **成本：** 预测 `log1p(1000 * cost_usd)`，选模前反变换为美元并截断在零。

最终预测会融合 Ridge 估计和局部近邻估计：

\[
\hat p = (1-w)\,\hat p_{\mathrm{ridge}} + w\,\hat p_{\mathrm{knn}}
\]

成本也采用同样形式。近邻估计按余弦相似度取最靠前的 `k` 条训练提示词，用
`softmax(similarity / temperature)` 加权，并在该候选可用的近邻上平均观测结果。

默认的 `RouterHyperparameters` 为：

| 参数 | 默认值 | 含义 |
| --- | ---: | --- |
| `score_alpha` | `10.0` | 能力回归的 Ridge 正则化 |
| `cost_alpha` | `10.0` | 对数成本回归的 Ridge 正则化 |
| `knn_k` | `160` | 训练近邻数量 |
| `knn_weight` | `0.75` | 近邻估计相对 Ridge 的权重 |
| `knn_temperature` | `0.05` | 近邻相似度的 softmax 温度 |

可以根据你的工作负载在构造 `RouterHyperparameters` 时覆盖这些默认值。

### 可选的相对优势估计器

从 `daizong_router` 导入 `AdvantageParameters`，把 `AdvantageParameters()` 作为
`DaizongRouter` 的第二个参数，即可学习**同类题上哪个模型更占优势**。训练时先减去每道题
所有可用模型的平均分，在相关答题格式间共享统计量，再结合嵌入、仅在训练侧拟合的 TF-IDF
和文本结构，用核回归修正组内差异。`predict` 返回有界排序分（不是校准后的成功概率）和
美元成本估计。`select` 根据训练题量，把成本惩罚乘以
`(该格式题量 / 各格式平均题量) ** frequency_power`。设为 `frequency_power=0` 即可统一成本权重。

`AdvantageParameters(specialist_weight=1.0)` 对选项较少的选择题和要求给出置信度的题目
使用字符特征，对补丁任务统计全文代码结构，对对话任务提取意图线索，并减弱选项较多时的
局部修正。取 `0`（默认）到 `1` 之间的值可混合通用和专用修正，不改变美元成本估计。

此方法适合答题格式重复出现的离线任务，训练内存随最大分组的题量呈平方增长。
未见过的格式使用全局训练均值。假设与评测协议见[方法说明](docs/Method.md)。

### 提示词特征

默认编码器是 Hugging Face commit
`5c38ec7c405ec4b44b94cc5a9bb96e735b38267a` 的 `BAAI/bge-small-en-v1.5`。它在 CPU 上产生
归一化的 384 维 CLS 池化向量，最大序列长度 512。新编码与缓存持久化都经过 float16 取整，
从而保持两条路径一致。编码器是冻结的，不参与微调。

每条路由器特征由归一化提示词向量和
`[log1p(字符数), log1p(空白分词数)]` 拼接而成。标准化统计量来自传给 `fit` 的训练样本。

## 数据约定与安全

- **训练：** `TrainingQuestion.candidates`、`.scores` 和 `.costs` 必须描述相同的模型 ID。
  每个配置的模型都需要训练观测。缺失值绝不会被静默替换成零。
- **推理：** `RoutingQuery` 只包含提示词和可用候选 ID。调用方不应通过路由器输入，把留出集的
  标签、实际成本、候选答案或评测分数传进 `fit`。
- **可用性：** 不属于当前查询可用集合的模型预测会被忽略。若查询提到配置池之外的模型，会被拒绝。
- **缓存：** 提示词哈希使用 SHA-256；缓存保存摘要和向量，不保存提示词原文。调用方仍需自行保护
  缓存和训练数据。
- **确定性：** 对同一输入和向量，已拟合路由器的预测是确定的。用全新数据重建时，结果可能随
  编码器版本、依赖版本和平台数值行为而变化。

## 限制

- DaizongRouter 是学习得到的近似器，不是 Oracle。它的选择依赖观测训练结果的覆盖度和质量。
- 估计器有意保持小规模和 CPU 友好。它不会像通用 LLM judge 那样推理，可能错过罕见需求。
- 能力与成本由提示词特征预测；真实延迟、提供方故障和输出质量可能与训练观测不同。
- 当请求远离训练分布时，近邻估计的可靠性可能下降。
- 本包只在你配置的模型间路由。它不发现模型、不管理凭据、不调用提供方、不重试失败补全，也不计算
  评测指标。

## 开发

运行路由器自带的测试：

```bash
PYTHONPATH=router /path/to/venv/bin/python -m unittest discover -s router/tests -v
```

实现位于 [`daizong_router/`](daizong_router)：`router.py` 负责估计器与决策逻辑，`features.py`
负责冻结编码器与嵌入缓存工具。这个包不依赖基准评测框架，也不依赖 DSH 插件运行时。

## 与 ModelRoute 的关系

DaizongRouter 源自 ModelRoute 的决策原则：用最便宜、仍能完成请求的模型服务该请求。
[`packages/dsh-llm-model-route/`](../packages/dsh-llm-model-route) 下的生产 DSH 网关使用外部
judge LLM 完成这种判断。DaizongRouter 提供了一个可嵌入其他应用的、独立且可在本地训练的替代方案。

## 可选的基准评测集成

包含数据集切分、固定种子、决策导出和覆盖校验的端到端 LLMRouterBench Performance–Cost 适配，
记录在 [`benchmark/llmrouterbench/`](../benchmark/llmrouterbench)。该 harness 是 DaizongRouter
的一个可选使用方，不属于本包。

## 许可证

Apache-2.0，见仓库 [`LICENSE`](../LICENSE)。
