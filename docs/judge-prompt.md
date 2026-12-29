# The judge prompt

The gateway judges in one of two wire formats, and both carry the same rules:

| | structured decision endpoint (`baseURL`) | chat judge (`provider` route) |
| --- | --- | --- |
| Envelope | `{model, state, questions}` | `[{role:"system"},{role:"user"}]` |
| Rules live in | `questions.tier.instructions` | the system message |
| State | `questions.tier` criteria | the user message |

`JUDGE_RULES` in `packages/dsh-llm-model-route/lib/jev.js` is the single source
for those rules; `defaultJudgePrompt()` and `tierQuestion()` both render it, so a
rule can never exist in one format and be missing from the other. The prompt
below is reproduced verbatim from `defaultJudgePrompt()`, and the test suite
fails when this file drifts from the code.

Design notes:

- **Principles, not scenarios.** The prompt says what raises or lowers the
  required capability instead of listing tasks. A list would box the judge in to
  the cases its author happened to think of.
- **The request is the unit of judgment.** Everything else in the payload exists
  to resolve what the request refers to — not to establish how hard the
  conversation has been.
- **Both directions are expected.** Downgrading is stated to be as correct as
  upgrading, because a prompt that only describes escalation drifts upward.
- **One request, a bounded conversation.** The request itself, the preceding
  user turns paired with the opening of their answers, and the previous tier.
  Full assistant turns, tool traffic, the agent system prompt, and derived flags
  are deliberately absent.

## The prompt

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

## What the structured endpoint actually receives

A decision endpoint has no system message, so the rules travel inside the
question. This is the exact body sent to `/v1/systemone` for a JEV judge:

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

`state` is the payload described above; `questions.tier.criteria` are the band
definitions; `questions.tier.instructions` is the rendered rule list. The reply
is `{answers: {tier: {type: "choice", choice, confidence, probabilities}}}`.

## What the judge returns

`task` is **output, not input**. It is the judge's one-line restatement of the
work it decided the request asks for. The gateway stores it so a decision can be
read back later — the monitor shows it as 任务类型 / Task next to the chosen
tier. Nothing in the payload is called `task`; the request itself is
`latest_user`.

Format of `task`:

- one line, no line breaks, no surrounding quotes
- states the work, not the wording — for a request like "把它改回去" it should say
  what has to be put back, not repeat the phrase
- in the language of the request
- at most 300 characters; a longer value is truncated when the decision is stored

Every reply is one JSON object with these fields:

| Field | Type | Meaning |
| --- | --- | --- |
| `task` | string | the work the request asks for, one line |
| `tier` | `"haiku"` \| `"sonnet"` \| `"opus"` | the chosen tier |
| `confidence` | number 0–1 | confidence in that tier |
| `probabilities` | object | distribution over the three tiers; a tier may be `null` when unreported |
| `reason` | string | one short sentence |

A typical reply:

```json
{
  "task": "把 parser 的解析顺序改回旧版",
  "tier": "sonnet",
  "confidence": 0.62,
  "probabilities": { "haiku": 0.08, "sonnet": 0.62, "opus": 0.30 },
  "reason": "refers to the edit just made; scope is one function and stays local"
}
```

The same reply with the payload that produced it:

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

Here `task` names the concrete piece of work ("改回解析顺序") instead of repeating
the pronoun-laden request, which is what makes the stored decision readable a
week later.
