# @jiangshilong/dsh-llm-model-route

ModelRoute 的网关本体：注册一个 provider 路由（默认 `model-route`），只暴露一个模型 `auto`，
由判定模型按当前请求选择 `haiku` / `sonnet` / `opus`，再分发到你为该档配置的上游模型。

安装与最小配置见[仓库根 README](../../README.zh.md)。本页是完整配置参考。

## 配置参考

```yaml
- id: llm-model-route
  name: "@jiangshilong/dsh-llm-model-route"
  config:
    route: model-route
    displayName: ModelRoute
    tiers:
      opus:   { provider: aiapi, model: glm-5.3 }
      sonnet: { provider: aiapi, model: glm-5.3-flash, fallbacks: [{ provider: aiapi, model: deepseek-v4-flash }] }
      haiku:  { provider: aiapi, model: deepseek-v4-flash }
    enableRouter: jev
    router:
      jev:
        baseURL: https://api.typesafe.ai/v1
        model: jev-latest
        timeoutMs: 20000
        # proxy: http://127.0.0.1:7897
      # startlux:
      #   baseURL: https://api.bamboonode.dev/v1
      #   model: startlux-decision-27b-autothink
    fallbackTier: sonnet
    relayToPrimary: true
    auxiliary:
      compaction: haiku
      session-title: haiku
    cache:
      enabled: true
      turnFreeze: true
      memoTtlMs: 21600000
      memoMaxEntries: 512
      replayRewrite: true
    delegate:
      enabled: true
      toolName: route_tier
      memo: true
      cacheTtlMs: 3600000
      maxCandidates: 3
    log:
      enabled: false
    logDecisions: true
```

### `tiers`（必填）

| 字段 | 必填 | 含义 |
| --- | --- | --- |
| `provider` | 是 | 上游 provider 路由名，必须是另一个已注册的路由（指向网关自身会被拒绝并告警） |
| `model` | 是 | 上游模型 id |
| `reasoningEffort` | 否 | 覆盖该候选的推理档位；省略则沿用请求、缺省由上游解析 |
| `fallbacks` | 否 | 有序候选：首个 chunk 之前失败就依次尝试 |

### `router`（判定端点，只有 `enableRouter` 选中的那份生效）

| 字段 | 默认 | 含义 |
| --- | --- | --- |
| `baseURL` / `model` | 空 | 判定端点与模型 id；任一为空则判定不可用。`jev` 自动补 `/v1/systemone`，`startlux` 补 `/v1/decisions`，贴完整路径则原样使用 |
| `proxy` | 空 | 判定请求的 HTTP(S) 代理；支持 `http://user:pass@host:port`，不支持 SOCKS |
| `provider` | 空 | 备选：用已注册的 provider 路由（chat 模型）当判定；`baseURL` 优先 |
| `temperature` | `0` | 采样温度（仅 `provider` 方式） |
| `timeoutMs` | `20000` | 判定超时 |
| `maxRequestChars` | `24000` | 判定请求预算（字符）；超出时先丢弃更早的交换，当前请求不裁剪 |
| `prompt` | 空 | 自定义系统提示词（仅 `provider` 方式；结构化端点读 `questions.tier.instructions`） |
| `thinkMode` / `thinkBudget` / `gate` / `mix` / `noneThreshold` | `auto` / — / `0.6` / `0.75` / `0.2` | 仅 `startlux`：思考时机与预算、触发阈值、思考后读数权重、「无合适档位」阈值 |

判定凭据从凭据服务读取：`jev` 用 `JEV_API_KEY`，`startlux` 用 `BAMBOO_API_KEY`，也可在启动环境里提供。

### 其余字段

| 字段 | 默认 | 含义 |
| --- | --- | --- |
| `route` | `model-route` | 对外 provider 路由名 |
| `displayName` | `ModelRoute` | 选择器与卡片显示名 |
| `enableRouter` | `jev` | 启用哪个判定家族：`jev` / `startlux` |
| `fallbackTier` | `sonnet` | 判定不可用或失败时的档位；显式指定档位时仍受该上限约束 |
| `relayToPrimary` | `true` | 低档候选全部失败后，是否继续尝试请求档位的候选 |
| `auxiliary` | `{compaction: haiku, session-title: haiku}` | 辅助调用直接使用的档位 |
| `logDecisions` | `true` | 是否把决策写进 Harness 日志 |
| `cache.enabled` | `true` | 决策缓存总开关 |
| `cache.turnFreeze` | `true` | 同回合冻结：轮内续跑沿用同一档位；`false` 则每次请求都判定 |
| `cache.memoTtlMs` / `memoMaxEntries` | 6 小时 / `512` | 前缀备忘的有效期与容量 |
| `cache.replayRewrite` | `true` | 把网关产出的 assistant 历史改写到上游名下，尽量保留原生 replay |
| `delegate.enabled` | `true` | 注册 `route_tier` 委派判定工具 |
| `delegate.toolName` | `route_tier` | 工具名；改配置即时生效 |
| `delegate.defaultMaxTier` | 空 | 委派判定的默认上限档位 |
| `delegate.memo` / `cacheTtlMs` | `true` / 1 小时 | 相同任务复用上次判定 |
| `delegate.maxCandidates` | `3` | 返回的候选模型上限 |
| `log.enabled` | `false` | 写 JSONL 决策日志 |
| `log.path` | 空 | 留空 = `$DSH_HOME/logs/model-route.jsonl` |
| `log.maxBytes` | `16777216` | 超过后轮转为 `.1` |
| `log.previewChars` | `400` | `route` 行记录的消息预览长度；`0` = 不记内容 |

## 行为

| 场景 | 结果 |
| --- | --- |
| 新的用户消息 | 判定一次 |
| 同一回合内的工具续跑 | 沿用该决策（system prompt 里的时钟/附件刷新不改变回合身份） |
| 请求前缀与之前完全相同 | 复用上次决策（备忘） |
| 历史被压缩 / 重建 | 重新判定：旧决策依据的上下文已不存在 |
| 判定端点失败或判为无合适档位 | `fallbackTier`，请求照常完成 |
| 显式选 `opus` / `sonnet` / `haiku` | 绕过判定，直接映射到该档 |

判定结果就是最终档位：没有升档保底、置信度门槛，也不与上一轮对齐。

判定模型能看到的只有：当前请求、前几轮「用户消息 + 该轮回答的开头（≤200 字符）」、上一轮档位。
助手回合全文、工具调用与结果、Agent 系统提示词都不在内。细节见
[`docs/judge-prompt.zh.md`](../../docs/judge-prompt.zh.md)。

## 委派工具 `route_tier`

```
route_tier(task="重构调度层", context="只改 crates/scheduler，保持公开 API", max_tier="opus", preset="code")
→ {
    tier: "opus",
    provider: "aiapi", model: "glm-5.3", reasoning_effort: "high",
    alternatives: [{ tier: "opus", provider: "aiapi", model: "…" }],
    confidence: 0.81, reason: "…", fallback: false,
    usage_hint: "委派时传 provider=\"aiapi\" model=\"glm-5.3\" …"
  }
```

- 参数：`task`（必填）、`context`、`max_tier`、`preset`。
- 返回的 `provider` / `model` 可直接传给支持模型选择的 `subagent` 工具；未开启该能力时子智能体沿用父模型，`usage_hint` 会说明。
- 相同任务在 `cacheTtlMs` 内复用；判定失败时返回兜底档位并置 `fallback: true`，不会让委派失败。

## 日志与排错

`log.enabled: true` 后每次决策写一行 `route`、每次模型调用写一行 `result`，用 `turn` 关联：

```json
{"kind":"route","turn":"3f9a1c2e","alias":"auto","tier":"sonnet","source":"judge","upstream":{"provider":"aiapi","model":"glm-5.3-flash"},"confidence":0.61,"probabilities":{"haiku":0.12,"sonnet":0.72,"opus":0.16},"margin":0.56,"task":"…","reason":"…","judgeMs":2608}
```

`source`：`judge` 判定命中、`memo` 前缀备忘、`frozen` 同回合冻结、`fallback` 判定失败或无合适档位、`fixed` 显式档位或未配判定、`auxiliary` 辅助调用。更早的日志里还可能有 `hold` / `escalate`——那是已删除的升档保底留下的历史记录。

```bash
# 判定是否一直在失败
jq -r 'select(.kind=="route" and .source=="fallback") | .reason' ~/.dsh/logs/model-route.jsonl | tail -5
# 各上游模型的使用分布
jq -r 'select(.kind=="route") | .upstream.model' ~/.dsh/logs/model-route.jsonl | sort | uniq -c | sort -rn
```

常见现象：

- 一直是 `fallback`：判定端点地址 / 模型 / key 有问题，先在面板点「测试」；`451` 之类是服务端的地区限制。
- 面板档位下拉为空：上游 provider 的模型目录未就绪。
- 想固定用某档：直接选该上游模型，不要用 `auto`。
- 换了模型却没省到缓存：确认 `cache.turnFreeze` 没被关掉。

## 限制

- 每轮首个请求多一次判定调用；续跑由冻结与备忘消除。
- 判定结果直接生效，没有兜底校正：判错会在下一轮被纠正，代价是一次重试。
- 判定输入不含助手回合全文与工具流量——「把它改回去」这类指代只能靠更早的用户消息解析。
- 上下文预算按字符估算；不足时先丢最旧的交换，当前请求不裁剪。
- 会话识别依赖 `options.sessionId`；缺失时只有前缀备忘生效。

## 版本兼容

`package.json` 的 `engines.dsh` 声明可运行的 Harness 版本（当前 `^0.4.0-rc.1`）。
超出范围时启动会提示并禁用本插件，不会崩溃；更新本包后重新安装即可。

## 许可证

Apache-2.0，见 [LICENSE](../../LICENSE)。
