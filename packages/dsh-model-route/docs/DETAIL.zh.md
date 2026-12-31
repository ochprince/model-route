# ModelRoute 智能模型路由

ModelRoute 按每轮任务选择最便宜且够用的模型档位，并把路由带来的成本节省显示出来。

## 安装

ModelRoute 是一个 bundle、一个 Host 行。在 **插件 → Add plugin** 中填 npm 包名 `@ochprince/dsh-model-route` 即可安装。npm registry 不可用时改用 Git 地址 `github:ochprince/model-route#path:packages/dsh-model-route`；本地检出路径仅用于开发。网关、委派工具、Models 页配置卡、插件页价格设置和成本侧栏都在同一个包里，不需要再装其他包。

安装后新建一个 Harness 会话或刷新页面，Models → ModelRoute 和 ModelRoute 插件页会自动出现。

## 配置

用户需要修改的配置只有两处，都在插件界面里，不需要编辑 `cordis.patch.yml`。

### 设置 → 模型 → ModelRoute

模型选择和其他 provider 放在一起：

- **档位**：为 Opus、Sonnet、Haiku 各选一个 provider 和模型。
- **判定模型**：选择 JEV 或 StartLux，填写端点和模型，API Key 存入 Harness 凭据服务；「测试」会用当前表单值真实判定一次。
- **代理**：可选，默认收起，只作用于判定请求。

其余选项使用默认值即可。兜底档位、辅助调用、委派、缓存、决策日志都保持默认；确有必要时再改包 README 里的高级 YAML 字段。

### 插件 → ModelRoute

价格配置在插件的设置页：

- **自动**（默认）：按当前档位模型匹配内置价格表。
- **手动**：填写三档的输入、输出、缓存读单价（USD / 百万 token）。保存单价会把同一行切到手动；切回自动会保留手动值，之后可随时切回。

右栏的 **ModelRoute 成本** 页只读展示：用量、成本、节省和最近判定。单价不在那里修改。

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
