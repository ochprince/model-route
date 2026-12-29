# @jiangshilong/dsh-model-route-monitor

**ModelRoute 的花费、节省与路由决策看板。**

[English](README.md) | 中文

## 概述

在 Harness 右栏注册一个「ModelRoute 成本监控」页面，展示当前 Host 上所有经过 `model-route`
的模型调用：

- 三个档位的请求数、会话数、输入/输出/缓存读 token，以及实际服务的上游模型；
- 按各档位单价计算的实际成本，和「全部按 opus 计价」的基准成本、节省金额与比例；
- 会话排行；最近回合列表（展开可看到该回合的完整判定轨迹）与委派判定记录；
- 时间窗口：1 小时 / 24 小时 / 7 天 / 全部；
- 在面板内修改单价，保存后立即按新单价重算历史。

## 安装与打开

把本目录作为一个 bundle 安装进 profile（插件管理器 `install_bundle`，或在
`dsh.profile.bundles` 里加入包名），刷新一次页面。

打开方式：会话标题栏的监控图标，或右栏「+」引导页里的「ModelRoute 成本监控」。
页面是右栏的普通标签页，可拖动、分栏、浮动。

## 单价

每个档位三个数字：**输入**、**输出**、**缓存读**，单位 USD / 百万 token。
`0` 表示未定价，不是免费：未定价的档位只统计 token，不参与成本与节省计算。

```text
单次成本 = 输入/1M×输入单价 + 输出/1M×输出单价 + 缓存读/1M×缓存读单价 + 缓存写/1M×输入单价
全 Opus 基准 = 同一组 token /1M × opus 三档单价
节省 = 全 Opus 基准 − 实际成本
```

缓存写按输入单价计。故障转移后的备用模型仍按所在档位计价——同一档位内上游价格差异很大时，
给该档位设一个加权单价。

只有「实际档位单价」和「opus 基准单价」都已配置的请求才计入节省；面板会显示覆盖了多少次请求，
避免把未定价请求算成 0 成本。

**自动价格**（默认）从插件自带的 `data/prices.json` 匹配当前三档模型，切换网关的档位模型后
下一次刷新自动更新，不需要写配置。关掉自动、或在面板里保存过单价，才使用手动单价：

```yaml
- id: model-route-monitor
  name: "@jiangshilong/dsh-model-route-monitor"
  config:
    prices:
      opus:   { input: 15, output: 75, cacheRead: 1.5 }
      sonnet: { input: 3, output: 15, cacheRead: 0.3 }
      haiku:  { input: 1, output: 5, cacheRead: 0.1 }
```

## 配置项

| 字段 | 默认 | 含义 |
| --- | --- | --- |
| `prices.<tier>.{input,output,cacheRead}` | `0` | 手动单价（USD / 百万 token） |
| `currency` | `USD` | 显示货币 |
| `autoPrices` | `true` | 按自带价格表自动匹配；关闭后使用手动单价 |
| `gatewayPackage` | `@jiangshilong/dsh-llm-model-route` | 从哪个包读取档位映射 |
| `gatewayRoute` | `model-route` | 读不到网关配置时使用的路由名 |
| `persist` | `true` | 是否把调用记录写入 JSONL |
| `maxRecords` | `5000` | 内存/文件保留记录上限（100–50000） |

## 数据来源与归因

Host 半边监听 `llm/stream` 瀑布，只记录进入网关路由的外层调用，网关转发给上游的嵌套调用不会
重复计费；档位与实际模型来自网关的实时配置。

## 限制

- 只统计**本 Host 进程**经网关产生的调用；其他 Host 或直连上游的调用不在内。
- 页面每 2 秒轮询本机同源快照接口；断线时保留最后一次数据并显示错误，恢复后自动继续。
- 归因依赖外层与嵌套调用的 `sessionId` 一致（网关转发时保留）。若网关不再传递，归因会退化而不是误记。
- 只支持 `opus` / `sonnet` / `haiku` 三个标准档位；自定义档位会显示为「未识别」。
- 读不到网关配置时仍会记录调用，但档位可能显示为「未识别」。
- 「最近判定」优先读网关 JSONL 的 `route` 记录（含消息预览），日志不可用时回退到 inspect provider。

## 许可证

Apache-2.0，见 [LICENSE](../../LICENSE)。
