# 按输入 Token 数路由

在模型路由中选择「上下文长度」，填写正整数阈值，再为短、长上下文分别选择不同的模型。两个分支都可以从「部署」中选择自部署模型（含 LoRA），也可以选择提供商模型，支持混用。输入 Token 数等于阈值时走长上下文模型。

可选填一个两个分支共用的 Fallback 路由目标，支持提供商模型或本地部署（含 LoRA）。该目标须与两个主目标不同。主请求返回 4xx 或 5xx 时，网关沿用权重和 Policy 模式的回退机制，使用原始请求访问 Fallback 目标，跳过长度判断。

## 创建与更新

`POST /model-routes` 和 `PUT /model-routes/{id}` 使用相同的配置结构。以下示例将少于 8192 个输入 Token 的请求交给短上下文模型，达到 8192 个时交给长上下文模型。

```json
{
  "name": "chat-auto",
  "categories": ["llm"],
  "plugins": {
    "context-length": {
      "prompt_tokens_threshold": 8192,
      "short_target": { "provider_id": 5, "model_name": "chat-small" },
      "long_target": { "provider_id": 7, "model_name": "chat-long" }
    }
  },
  "targets": [
    {
      "provider_id": 5,
      "overridden_model_name": "chat-small",
      "weight": 0,
      "max_running_requests": null
    },
    {
      "provider_id": 7,
      "overridden_model_name": "chat-long",
      "weight": 0,
      "max_running_requests": null
    },
    {
      "provider_id": 5,
      "overridden_model_name": "chat-reserve",
      "weight": 0,
      "fallback_status_codes": ["4xx", "5xx"],
      "max_running_requests": null
    }
  ]
}
```

两个命名分支决定路由方向。`targets` 沿用 ModelRouteTarget 的字段，数组顺序可以变化。

- 提供商模型在分支中填写 `provider_id` 和 `model_name`，在目标行中将模型名写入 `overridden_model_name`。
- 自部署模型在分支和目标行中都填写 `model_id`。例如，将短上下文分支改为 `"short_target": {"model_id": 10}` 时，对应的目标行为 `{"model_id": 10, "weight": 0, "max_running_requests": null}`。选择 LoRA 时，两处都要额外填写 `overridden_model_name`，例如 `"base:adapter"`。

更新时保留匹配目标的 ID 和并发上限。切换到此模式会替换主目标列表，保留已选的 Fallback 目标，并将原来启用的策略插件置为 `null`。清空 Fallback 后，提交的 `targets` 只包含两个主目标。切回其他模式时发送 `"context-length": null`。未改动的插件字段可省略。

## 服务端与网关

服务端把配置存入路由的 `meta`，无需数据库迁移。详情返回 `plugins["context-length"]`，列表返回 `lb_mode: "context_length"`。修改目标需通过整条路由的 PUT 接口提交，避免单独增删目标造成规则失配。

服务端将两个分支解析为路由目标 ID，下发给 `gpustack-lb` 的 context 角色。自部署模型对应的候选项为 `kind: instance`，提供商模型对应 `kind: provider`。即使共用一个上游集群，也按目标 ID 选择对应的模型名。示例中两个目标的 ID 分别为 21 和 22。

```yaml
contextLengthRouting:
  promptTokensThreshold: 8192
  shortTargetId: '21'
  longTargetId: '22'
candidates:
  - {
      cluster: 'outbound|80||provider-5.static',
      kind: provider,
      targetId: '21'
    }
  - {
      cluster: 'outbound|80||provider-7.static',
      kind: provider,
      targetId: '22'
    }
modelMappers:
  '21': { '*': 'chat-small' }
  '22': { '*': 'chat-long' }
```

Fallback 目标由单独的回退入口和 `modelMapping` 处理，不加入上述候选列表。示例中回退请求将模型名从 `chat-auto` 改为 `chat-reserve`。

网关在转发前用内置的 `o200k_base` 对请求文本和工具定义估算输入 Token 数，预分词数组按元素计数。输出预算 `max_tokens` 和客户端填写的 `usage` 均不参与计算。实际模型的词表、聊天模板可能不同，响应中的 `usage.prompt_tokens` 可能与估算值有差异。

| 请求 | 选择 |
| --- | --- |
| 8191 个输入 Token | 短上下文模型 |
| 8192 或 8193 个输入 Token | 长上下文模型 |
| 无法估算、含图片等多模态内容、请求体超过 4 MiB 或单个预分词片段超过 1024 字节 | 长上下文模型 |
| 所选目标不可用或达到并发上限 | 默认产生 HTTP 503，已配置 Fallback 时按回退规则处理 |

请求仍受网关自身的请求体大小限制。

## 部署

当前 GPUStack v2.3.1 固定依赖的插件包内置 `gpustack-lb` 0.1.2，会忽略新字段。服务端会拒绝使用该内置版本创建上下文长度路由。使用本次修改后的服务端和 UI，并在启用新模式前部署配套模块。自部署分支需要支持 `kind: instance` 的构建。若已安装仅支持提供商的 0.1.3 开发版，请重新构建并更新网关模块及摘要。

1. 在 `gpustack-higress-plugin` 仓库运行以下命令。

   ```sh
   make -C extensions build PLUGIN_NAME=gpustack-lb
   sha256sum gpustack_higress_plugins/plugins/gpustack-lb/0.1.3/plugin.wasm
   ```

2. 将该文件放到网关可访问的位置，在 GPUStack 服务端配置中指定地址和实际摘要。若已安装清单内含此版 0.1.3 模块的配套插件包，可省略 URL 覆盖。

   ```yaml
   gateway_plugin:
     gpustack-lb:
       url: 'https://plugins.example.com/gpustack-lb/0.1.3/plugin.wasm'
       sha256: '<替换为上一步输出的 SHA-256>'
   ```

3. 应用配置后，确认 `gpustack-model-mapper` 和 `gpustack-lb` 两个 WasmPlugin 都已加载新模块。服务端信任显式 URL，无法从地址验证模块是否支持新规则。回退旧模块前，先将上下文长度路由切换到其他模式。
