<div align="center">

<img src="packages/dsh-model-route/assets/logo.svg" width="96" height="96" alt="ModelRoute logo">

# ModelRoute

**每一轮，都用够用又划算的模型。**

按轮模型路由与实时成本监控，为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 而生。一个包、一张设置卡，不用改配置文件。

[![npm 版本](https://img.shields.io/npm/v/@ochprince/dsh-model-route?label=npm%20%E7%89%88%E6%9C%AC&color=3b82f6)](https://www.npmjs.com/package/@ochprince/dsh-model-route)
[![npm 下载](https://img.shields.io/npm/dm/@ochprince/dsh-model-route?label=npm%20%E4%B8%8B%E8%BD%BD&color=3b82f6)](https://www.npmjs.com/package/@ochprince/dsh-model-route)
[![许可证](https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF%E8%AF%81-Apache--2.0-blue.svg)](LICENSE)
[![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-0.4.x-4b6bfb.svg)](https://github.com/deepseek-ai/deepseek-harness)

[快速开始](#快速开始) · [成本看板](#成本看板) · [工作原理](#工作原理) · [English](README.md)

<img src="packages/dsh-model-route/docs/assets/hero-zh.webp" width="100%" alt="ModelRoute 产品概览：按轮路由与实时成本看板（演示数据）">

</div>

---

## 为什么用 ModelRoute

- **每一轮选对档位。** 判定模型为每个新的用户回合选择 `haiku`、`sonnet` 或 `opus`，把简单工作留在便宜模型上，让难题交给强模型。
- **省了多少，一眼看见。** 右栏的 **ModelRoute 成本** 页展示实际成本、全 Opus 基准、节省金额、按档位和会话的用量，以及每次判定的依据。
- **前缀缓存继续有效。** 工具续跑沿用本回合的判定，一轮一个模型，让上游前缀缓存保持命中。
- **不用额外跑网关。** ModelRoute 在 Harness 内注册一个 provider 路由，再把请求分发到你已有的 provider 路由；端点、密钥和协议仍由 Models 页管理。
- **一个包，配置都在界面里。** 档位映射、判定端点和 API Key、单价都在插件界面中完成，不需要编辑 `cordis.patch.yml`。

## 成本看板

**ModelRoute 成本** 页把路由变成一个可以核对的数字：实际花了多少、同样的 token 按 Opus 档计要花多少，以及差额来自哪里。

<p align="center">
  <img src="docs/assets/monitor-demo-zh.gif" width="360" alt="ModelRoute 成本监控动画：演示请求陆续到达，实际成本、节省金额与档位用量实时更新">
</p>

<p align="center"><sub>动画使用演示数据。<a href="packages/dsh-model-route/docs/assets/monitor-zh-light.webp">浅色静态截图</a> · <a href="packages/dsh-model-route/docs/assets/monitor-zh-dark.webp">深色模式</a>。</sub></p>

- **实际成本对比全 Opus 基准**：显示所选时间窗口的节省金额和节省比例。
- **按档位、按会话拆分**：档位展示请求数、token 用量、成本占比和节省比例；会话展示调用次数、实际成本和节省金额。会话可按时间、花费、节省金额或调用次数排序，活动列表每次加载 10 条。
- **最近判定**：所选档位、判定置信度与理由，以及 `route_tier` 的委派判定记录。
- **自动或手动单价**：自动模式按内置价格表匹配档位模型；手动模式在同一张设置卡中覆盖单价。
- **本地、只读**：看板轮询本机 Host 进程，不发送任何遥测数据。

```text
单次成本 = 输入/1M × 输入单价 + 输出/1M × 输出单价
         + 缓存读/1M × 缓存读单价 + 缓存写/1M × 输入单价
节省     = 全 Opus 基准 − 实际成本
```

只有同时配置了实际档位单价和 Opus 单价的请求才计入节省；未定价的档位仍显示 token 用量。完整口径见[成本模型](packages/dsh-model-route/README.zh.md#成本口径)。

## 快速开始

**1. 安装一个 bundle**，在 **Plugins → Add plugin** 中填入：

- npm（推荐）：`@ochprince/dsh-model-route`
- Git 备用（无需发布）：`github:ochprince/model-route#path:packages/dsh-model-route`
- 本地路径（仅开发）：`packages/dsh-model-route` 的绝对路径

**2. 映射三个档位**：打开 **Settings → Models → ModelRoute**，点 **Edit**，为 Opus、Sonnet、Haiku 选择 Harness 里已有的 provider 和模型，填写判定端点和 API Key，点 **Apply**。`provider` 指的就是 Models 页已有的路由，地址、密钥和协议仍在那边管理。

**测试** 会用当前表单里的值，向判定模型和各档主模型发送真实请求，结果分开显示，可能产生 provider 费用。

**3. 指向 `auto`**：把默认模型（或某个会话）设为 provider `model-route`、模型 `auto`。

到这一步就能用了。单价默认按内置价格表自动匹配；需要覆盖时在档位下方选择 **手动**。右栏的 **ModelRoute 成本** 页展示花费、节省和最近判定。

## 在插件-发现中添加 ModelRoute

DeepSeek Harness 默认不带插件索引。先在 **Plugins** 中开启实验性的 **Custom plugin indexes**，再打开 **Discover → Add index source**，填入：

```text
https://ochprince.github.io/model-route/index.json
```

该索引列出 ModelRoute 的所有已发布版本，安装的是同一个 npm 包。

## 工作原理

ModelRoute 只注册**一个** provider 路由，里面只有一个模型 `auto`：

```text
你的提问 ─► 判定模型 ─► haiku | sonnet | opus ─► 你为该档配置的模型
```

| 场景 | 结果 |
| --- | --- |
| 新的用户消息 | 判定一次 |
| 同一回合内的工具续跑 | 沿用冻结的决策，不再判定 |
| 历史压缩或重建 | 重新判定，因为旧决策的上下文已不存在 |
| 委派子任务（`route_tier`） | 按任务本身单独判定 |
| 判定端点失败 | 使用 `fallbackTier`（默认 `sonnet`），请求照常完成 |
| 显式选择 `opus` / `sonnet` / `haiku` | 绕过判定 |

判定结果就是最终档位：没有隐藏的升档保底、置信度门槛或跨轮保持。默认一轮只用一个模型，以保持上游前缀缓存命中。判定模型收到什么、按什么原则判断，见[判定提示词](docs/judge-prompt.zh.md)。

## 委派路由

把任务交给子智能体之前，主 Agent 可以先问这一档：

```text
route_tier(task="重构调度层", context="只改 crates/scheduler，保持公开 API")
→ { tier: "opus", provider: "aiapi", model: "glm-5.3", alternatives: [...], usage_hint: "…" }
```

返回值里的 `provider` / `model` 可直接传给支持模型选择的 `subagent` 工具。它判断的是任务本身，与当前对话的规模无关。

## 配置

| 位置 | 修改内容 |
| --- | --- |
| **Settings → Models → ModelRoute** | 判定模型、凭据、代理、档位映射，以及自动或手动单价 |
| **右栏 → ModelRoute 成本** | 用量、成本、节省、按会话和最近判定视图 |
| `cordis.patch.yml`（可选） | 仅高级默认值：故障转移、判定超时/预算、辅助档位、委派、缓存、访问日志 |

正常安装需要的配置都有默认值。完整字段参考见[包 README](packages/dsh-model-route/README.zh.md#高级配置可选)。

## 隐私与限制

- API Key 保存在 Harness 凭据服务中，不会回显到页面。
- ModelRoute 只会请求你配置的判定端点和上游 provider 路由，不增加代理服务，也不发送遥测。
- 监控只记录本 Host 进程内经过 `model-route` provider 路由的调用；其他 Host 和直连上游的调用不在统计范围内。
- 看板识别 `opus`、`sonnet`、`haiku` 三个标准档位，自定义档位显示为未识别。
- 计价按档位使用统一单价；同一档位对应多个上游模型时，请设置加权单价，或有意识地使用故障转移。

## 环境要求

- DeepSeek Harness（桌面或 Web），且可以编辑 profile
- 三个档位对应的 provider 路由（端点、密钥、协议和模型探测都由 Models 页管理）
- 一个判定端点：TypeSafe System One（`jev`）、StartLux（`startlux`），或任何 OpenAI/Anthropic 兼容的 chat 路由

## 常见问题

**会破坏 prompt 缓存吗？**
不会。一轮只用一个模型，工具续跑沿用决策；历史被压缩时缓存本来就失效，所以才重新判定。

**会不会把该用强模型的活降级掉？**
判定读的是请求本身而不是对话长度，提示词也明确写了「延续先前工作不是难度证据」。真判错时，代价是一次重试——仍然比所有轮都跑 opus 便宜。

**必须改配置文件吗？**
不必。安装、档位映射、判定凭据和单价都能在插件界面里改。YAML 字段留给特殊部署，其他情况保持默认即可。

**必须用 JEV 吗？**
不必。判定可插拔：JEV、StartLux，或经由已注册 provider 路由的任意 chat 模型。

## 社区与版本

- 从 [npm](https://www.npmjs.com/package/@ochprince/dsh-model-route) 安装，或在 **Plugins → Add plugin** 中添加包名。
- 在 [GitHub Issues](https://github.com/ochprince/model-route/issues) 或 [Discussions](https://github.com/ochprince/model-route/discussions) 提问、分享配置或反馈问题。
- 升级差异见 [CHANGELOG.md](packages/dsh-model-route/CHANGELOG.md) 和 [Releases](https://github.com/ochprince/model-route/releases)。

## 文档

- [判定提示词](docs/judge-prompt.zh.md) — 判定模型收到什么、按什么原则判断、返回什么
- [设计笔记](docs/design-notes.zh.md) — 取舍与实测依据
- [包 README](packages/dsh-model-route/README.zh.md) — 完整配置、开发与限制

## 相关研究

[DaizongRouter](router/README.zh.md) 是独立的可训练 Python 路由器，面向成本感知的模型选择。它的[算法迭代与路线图](docs/roadmap.zh.md)以及[评测工具](benchmark/llmrouterbench/README.md)不在 Harness 插件 runtime 内。

## 许可证

Apache-2.0，见 [LICENSE](LICENSE)。
