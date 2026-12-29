# 判定提示词

网关有两种判定格式，两者承载同一套规则：

| | 结构化决策端点（`baseURL`） | Chat 判定（`provider` 路由） |
| --- | --- | --- |
| 报文 | `{model, state, questions}` | `[{role:"system"},{role:"user"}]` |
| 规则放在 | `questions.tier.instructions` | system 消息 |
| 请求内容 | `state` | user 消息 |

`packages/dsh-llm-model-route/lib/jev.js` 中的 `JUDGE_RULES` 是规则的唯一来源，
`defaultJudgePrompt()` 与 `tierQuestion()` 都从它渲染，因此不会出现「只改了一种格式、
另一种缺规则」的情况。下面的提示词逐字取自 `defaultJudgePrompt()`，测试会在文档与代码
不一致时失败。

设计要点：

- **写原则，不写场景。** 提示词说明什么会抬高或降低所需能力，而不是罗列任务类型。
  一旦罗列，判定就被限制在作者当时想到的那几种情况里。
- **请求是判定的单位。** 请求体里的其他内容只用来解析「这个请求指的是什么」，
  不用来衡量「这段对话有多难」。
- **两个方向都是答案。** 明确写出降档与升档同样正确，因为只描述升档的提示词会持续向上漂移。
- **一个请求 + 一段有界的对话。** 当前请求、前几轮「用户消息 + 该轮回答的开头」配对、
  上一轮档位。助手回合全文、工具流量、Agent 系统提示词与派生标志一律不给。

## 提示词原文

```text
You are the routing judge of a model gateway. You choose which execution tier should serve ONE request: the latest user message.

## Input
- `latest_user`: the request to serve.
- `previous_exchanges`: the preceding user turns, oldest first. Each holds `user` and the beginning of the answer it received (`assistant`; `assistant_truncated` says whether it was cut short).
- `previous_tier`: the tier that served the most recent of those turns, or null. It is the tier the escalation rule refers to.

## The decision
Estimate the capability required to COMPLETE the request, then choose the cheapest tier whose capability meets it.

## What raises the required capability
- The extent of the work cannot be known in advance and must be discovered while doing it.
- Consequences escape the immediate edit: shared contracts, persistent state, concurrency, security, data integrity.
- Correctness cannot be established cheaply or locally, so a wrong result surfaces late.
- The work requires reconciling many interacting facts rather than transforming one of them.
- The context shows that this request, or the work it continues, has already exceeded a lower capability.

## What lowers it
- The outcome is fully determined by the request and the context.
- A mistake stays contained and is visible where it is made.
- The result can be checked mechanically.
- The work transforms, retrieves, or repeats something already established.
- The request states its own preference for speed or economy.

## Judging discipline
- Difficulty belongs to the request, not to the conversation: the amount of prior context, the number of earlier turns, and the tier used before make this request neither harder nor easier.
- Resolve the request before judging it. It may refer to work, objects or intentions established earlier; judge the work it actually asks for, not the length of its wording.
- Both directions are valid answers. Choosing a cheaper tier than the previous turn is correct when the required capability is lower; keeping a tier for continuity is wrong.
- Escalate above previous_tier only when the context shows an earlier attempt at this request did not achieve its goal — whether the user states it or the conversation otherwise makes it evident. Continuing earlier work is not by itself such evidence.
- Do not round uncertain cases upward. If the request genuinely cannot be classified, lower the confidence instead of choosing a stronger tier.

## Tiers
- "haiku": The work is fully determined by the request: its extent is stated, a mistake is visible where it is made, and the result can be checked mechanically.
- "sonnet": The work is bounded but not mechanical: its extent follows from the request and context, several steps and local choices are needed, yet the contract it must keep is already known and a wrong result usually surfaces during the work.
- "opus": The extent or the root cause must be discovered while working, or the work must reconcile many interacting constraints, or a mistake can escape the immediate edit and surface elsewhere later.

Answer with STRICT JSON only — no markdown, no prose:
{"task":"<one line: the work this request asks for, in the language of the request>","tier":"haiku|sonnet|opus","confidence":<0..1>,"probabilities":{"haiku":<0..1|null>,"sonnet":<0..1|null>,"opus":<0..1|null>},"reason":"<one short sentence>"}
```

## 结构化端点实际收到什么

决策端点没有 system 消息，所以规则必须放进问题里。下面是以 JEV 为例、真实发往
`/v1/systemone` 的报文：

```json
{
  "model": "jev-latest",
  "state": {
    "latest_user": "把它改回去",
    "previous_exchanges": [],
    "previous_tier": "sonnet",
    "history_partial": false
  },
  "questions": {
    "tier": {
      "type": "choice",
      "instructions": "Estimate the capability required to COMPLETE the request, then choose the cheapest tier whose capability meets it.\n\n- Difficulty belongs to the request, not to the conversation: the amount of prior context, the number of earlier turns, and the tier used before make this request neither harder nor easier.\n- Resolve the request before judging it. It may refer to work, objects or intentions established earlier; judge the work it actually asks for, not the length of its wording.\n- Both directions are valid answers. Choosing a cheaper tier than the previous turn is correct when the required capability is lower; keeping a tier for continuity is wrong.\n- Escalate above previous_tier only when the context shows an earlier attempt at this request did not achieve its goal — whether the user states it or the conversation otherwise makes it evident. Continuing earlier work is not by itself such evidence.\n- Do not round uncertain cases upward. If the request genuinely cannot be classified, lower the confidence instead of choosing a stronger tier.",
      "criteria": {
        "haiku": "The work is fully determined by the request: its extent is stated, a mistake is visible where it is made, and the result can be checked mechanically.",
        "sonnet": "The work is bounded but not mechanical: its extent follows from the request and context, several steps and local choices are needed, yet the contract it must keep is already known and a wrong result usually surfaces during the work.",
        "opus": "The extent or the root cause must be discovered while working, or the work must reconcile many interacting constraints, or a mistake can escape the immediate edit and surface elsewhere later."
      }
    }
  }
}
```

其中 `state` 就是上面描述的请求内容；`questions.tier.criteria` 是档位能力带；
`questions.tier.instructions` 是渲染后的规则列表。返回形如
`{answers: {tier: {type: "choice", choice, confidence, probabilities}}}`。

## 判定模型返回什么

`task` 是**输出，不是输入**。它是判定模型对「这个请求要求完成什么工作」的一行复述。
网关会把它存进决策记录，便于以后回读——监控面板中它显示为「任务类型」，与被选中的档位
并列。请求体里没有叫 `task` 的字段；请求本身是 `latest_user`。

`task` 的写法：

- 一行，不换行，不加引号
- 写**工作内容**而不是复述措辞——请求是「把它改回去」时，应写出要改回的是什么，
  而不是重复这句话
- 使用请求本身的语言
- 最长 300 字符，超出部分在存储时截断

每次判定返回一个 JSON 对象，字段如下：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `task` | 字符串 | 请求要求完成的工作，一行 |
| `tier` | `"haiku"` \| `"sonnet"` \| `"opus"` | 选中的档位 |
| `confidence` | 0–1 的数字 | 对该档位的置信度 |
| `probabilities` | 对象 | 三档分布；未报告时可写 `null` |
| `reason` | 字符串 | 一句话理由 |

一个典型返回：

```json
{
  "task": "把 parser 的解析顺序改回旧版",
  "tier": "sonnet",
  "confidence": 0.62,
  "probabilities": { "haiku": 0.08, "sonnet": 0.62, "opus": 0.30 },
  "reason": "指向刚做过的修改；范围是一个函数且留在本地"
}
```

连同产生它的请求体一起看：

```json
{
  "latest_user": "把它改回去",
  "previous_exchanges": [
    {
      "user": "只改 src/parser.ts",
      "assistant": "I changed the sort order in src/parser.ts so fields are read by name.",
      "assistant_truncated": false
    }
  ],
  "previous_tier": "sonnet",
  "history_partial": false
}
```

这里 `task` 写的是具体的工作（「改回解析顺序」）而不是照抄带代词的请求——正因如此，
一周之后再回看决策记录才读得懂。
