# ModelRoute 智能模型路由

ModelRoute 按每轮任务选择最便宜且够用的模型档位，并把路由带来的成本节省显示出来。

## 安装

ModelRoute 是一个 bundle、一个 Host 行。在 **插件 → Add plugin** 中填 npm 包名 `@ochprince/dsh-model-route` 即可安装。npm registry 不可用时改用 Git 地址 `github:ochprince/model-route#path:packages/dsh-model-route`；本地检出路径仅用于开发。同一包包含路由、委派工具和成本监控。

## 模型与单价

在 **设置 → 模型 → ModelRoute** 点击「编辑」。选择判定模型和三个档位的上游模型，按需填写代理。单价默认自动匹配，也可以逐档填写输入、输出、缓存读单价（USD / 百万 token）。点击「应用」统一保存。

「测试」使用当前表单分别请求判定模型和各档主模型，可能产生费用。

## 行为

- 新的用户回合判定一次；同一回合的工具续跑沿用该决策，保持上游前缀缓存命中。
- 历史压缩重建后重新判定；`route_tier` 委派子任务时单独判定。
- 判定结果直接生效，没有隐藏的升档保底或置信度门槛；判定失败时退回 `sonnet`。
- 成本由输入、输出、缓存读 token 计算，缓存写按输入单价计。未定价的档位只统计 token、不参与节省；看板会显示有多少请求具备完整的价格口径。

## 限制

- 每轮首个请求会多一次轻量判定调用；续跑和备忘命中不会调用。
- 监控只统计本 Host 进程内、经过 `model-route` provider 路由的调用。
- 没有配置 provider/model 的档位不会接到流量；选择器仍然提供 `auto`。
- Opus/Sonnet/Haiku 之外的自定义档位在看板里显示为未识别。

## 许可证

Apache-2.0。
