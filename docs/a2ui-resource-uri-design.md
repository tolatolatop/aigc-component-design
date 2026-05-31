# AIGC 资源索引 URI 设计

## 目标

设计一套面向 AI 生成内容的资源索引 URI，用于在前端、prompt、agent event、artifact 元数据和审核记录之间稳定引用同一份资源。

URI 必须覆盖：

- 生成内容 artifact。
- 多版本。
- active/latest/confirmed 等语义版本。
- 媒体类型。
- 结构化文本 schema 和解析结果。
- 校验、修复、错误。
- 生成 run。
- prompt、参数、参考资源。
- 成本、耗时、token。
- 审核状态。
- 溯源元数据。

URI 只负责稳定定位资源，不直接暴露 CDN URL、本地路径或私有存储 key。实际访问地址由后端 resolver 返回。

## Scheme

统一使用：

```text
aigc://
```

资源路径遵循：

```text
aigc://sessions/{session_id}/{resource_scope}/{resource_path}
```

示例：

```text
aigc://sessions/s_123/versions/image/firstframe/v3
aigc://sessions/s_123/versions/structured/chart-data/confirmed
aigc://sessions/s_123/runs/r_789
aigc://sessions/s_123/versions/image/firstframe/v3/meta
```

## 重构原则：Session 第一公民

新的 URI 层级以 `session` 为第一公民。用户进入一个 session 后，所有 AIGC 内容、版本、运行记录、标注、审核、schema 绑定和事件都从该 session 根路径下访问。

```text
aigc://sessions/{session_id}
```

在 session 之下，资源分成两大类：

```text
aigc://sessions/{session_id}/versions/...
aigc://sessions/{session_id}/{non_version_resource}/...
```

其中：

- `versions`：所有和 artifact 版本强相关的内容。
- 其他路径：run、annotation、review、schema、event、message、state 等版本无关或跨版本内容。

推荐新结构：

```text
aigc://sessions/{session_id}
  /versions/{media_type}/{artifact_key}/{selector}
  /runs/{run_id}
  /annotations/{annotation_id}
  /reviews/{review_id}
  /schemas/{schema_key}/{selector}
  /events
  /messages
  /state
```

这样可以避免把所有内容都挂在 `artifacts` 下，也能更清楚地区分“版本资源”和“运行/审核/事件”等非版本资源。

### 新旧映射

旧：

```text
aigc://sessions/s_123/versions/text/script/v2
```

新：

```text
aigc://sessions/s_123/versions/text/script/v2
```

旧：

```text
aigc://sessions/s_123/versions/image/firstframe/active/provenance
```

新：

```text
aigc://sessions/s_123/versions/image/firstframe/active/provenance
```

`runs`、`annotations`、`schemas` 等继续保持 session 下的一级资源：

```text
aigc://sessions/s_123/runs/r_456
aigc://sessions/s_123/annotations/a_001
aigc://sessions/s_123/schemas/chart-config/v1
```

## 核心资源类型

### Artifact

AI 生成内容的核心资源。

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}
```

参数：

- `session_id`：所属会话。
- `media_type`：媒体类型。
- `artifact_key`：业务内稳定 key。
- `version`：版本号。

媒体类型：

```text
text
structured
image
video
audio
file
prompt
json
```

示例：

```text
aigc://sessions/s_123/versions/text/script/v2
aigc://sessions/s_123/versions/structured/chart-config/v4
aigc://sessions/s_123/versions/image/cover/v1
aigc://sessions/s_123/versions/video/final/v3
aigc://sessions/s_123/versions/audio/voiceover/v2
```

### 语义版本

支持语义选择器：

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/latest
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/active
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/confirmed
```

语义：

- `latest`：版本号最大的版本。
- `active`：当前 UI 选中的版本。
- `confirmed`：已通过审核的版本。

注意：

- `latest`、`active`、`confirmed` 可能指向不同版本。
- 高成本下游任务必须优先使用 `confirmed`。
- 编辑和预览可以使用 `active`。
- 重新生成默认基于 `active` 或明确传入的版本。

### Artifact 子资源

Artifact 的内容、预览、元数据、校验、溯源等通过子资源定位。

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/content
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/preview
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/meta
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/validation
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/provenance
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/review
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/cost
```

示例：

```text
aigc://sessions/s_123/versions/image/firstframe/v3/preview
aigc://sessions/s_123/versions/structured/chart-data/v2/validation
aigc://sessions/s_123/versions/video/final/confirmed/provenance
```

## 生成 Run URI

每次 AI 生成或修复都对应一个 run。

```text
aigc://sessions/{session_id}/runs/{run_id}
```

Run 子资源：

```text
aigc://sessions/{session_id}/runs/{run_id}/events
aigc://sessions/{session_id}/runs/{run_id}/input
aigc://sessions/{session_id}/runs/{run_id}/output
aigc://sessions/{session_id}/runs/{run_id}/cost
aigc://sessions/{session_id}/runs/{run_id}/errors
aigc://sessions/{session_id}/runs/{run_id}/tools
```

示例：

```text
aigc://sessions/s_123/runs/r_456
aigc://sessions/s_123/runs/r_456/events
aigc://sessions/s_123/runs/r_456/tools
```

用途：

- `GenerationRunPanel` 绑定 run URI。
- `ToolTimeline` 读取 `/events` 或 `/tools`。
- `CostEstimate` 和 `RuntimeCostMeter` 读取 `/cost`。
- `GenerationErrorPanel` 读取 `/errors`。

## Annotation URI

标注是用户针对 artifact 的结构化反馈。

```text
aigc://sessions/{session_id}/annotations/{annotation_id}
```

也支持按目标 artifact 检索：

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/annotations
```

示例：

```text
aigc://sessions/s_123/annotations/a_001
aigc://sessions/s_123/versions/image/firstframe/v3/annotations
```

用途：

- 图片局部标注。
- 文本段落标注。
- 结构化文本字段级标注。
- 视频关键帧审核标注。

## Schema URI

结构化文本需要 schema，但 schema 是约束和解析依据，不等同于 artifact 内容。

```text
aigc://sessions/{session_id}/schemas/{schema_key}/v{version}
```

也支持全局 schema：

```text
aigc://schemas/{schema_key}/v{version}
aigc://schemas/{schema_key}/latest
```

结构化 artifact 可在 metadata 中引用 schema：

```json
{
  "schemaUri": "aigc://schemas/chart-config/v1"
}
```

结构化文本相关子资源：

```text
aigc://sessions/{session_id}/versions/structured/{artifact_key}/v{version}/raw
aigc://sessions/{session_id}/versions/structured/{artifact_key}/v{version}/parsed
aigc://sessions/{session_id}/versions/structured/{artifact_key}/v{version}/schema
aigc://sessions/{session_id}/versions/structured/{artifact_key}/v{version}/repair
```

语义：

- `raw`：模型原始输出。
- `parsed`：解析后的 value。
- `schema`：本版本绑定的 schema 引用和快照。
- `repair`：格式修复记录。

## Prompt 和参数 URI

Prompt 可以作为 artifact，也可以作为 run input 子资源。

作为 artifact：

```text
aigc://sessions/{session_id}/versions/prompt/{prompt_key}/v{version}
```

作为 run input：

```text
aigc://sessions/{session_id}/runs/{run_id}/input/prompt
aigc://sessions/{session_id}/runs/{run_id}/input/parameters
aigc://sessions/{session_id}/runs/{run_id}/input/references
```

示例：

```text
aigc://sessions/s_123/versions/prompt/video-prompt/v5
aigc://sessions/s_123/runs/r_456/input/references
```

## 元数据 URI

Artifact 元数据通过 `/meta` 访问。

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/meta
```

建议元数据结构：

```json
{
  "uri": "aigc://sessions/s_123/versions/image/firstframe/v3",
  "mediaType": "image",
  "artifactKey": "firstframe",
  "version": 3,
  "status": "ready",
  "semanticState": {
    "latest": true,
    "active": true,
    "confirmed": false
  },
  "mimeType": "image/png",
  "sizeBytes": 234567,
  "createdAt": "2026-05-31T10:00:00Z",
  "sourceRunUri": "aigc://sessions/s_123/runs/r_456",
  "parentArtifactUris": [
    "aigc://sessions/s_123/versions/image/character/confirmed",
    "aigc://sessions/s_123/versions/image/scene/confirmed"
  ],
  "previewUri": "aigc://sessions/s_123/versions/image/firstframe/v3/preview",
  "contentUri": "aigc://sessions/s_123/versions/image/firstframe/v3/content"
}
```

## 溯源 URI

溯源信息通过 `/provenance` 访问。

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/provenance
```

建议结构：

```json
{
  "sourceRunUri": "aigc://sessions/s_123/runs/r_456",
  "triggeredBy": {
    "type": "user",
    "id": "u_001"
  },
  "model": {
    "provider": "openai",
    "name": "model-name"
  },
  "promptUri": "aigc://sessions/s_123/runs/r_456/input/prompt",
  "parameterUri": "aigc://sessions/s_123/runs/r_456/input/parameters",
  "referenceUris": [
    "aigc://sessions/s_123/versions/image/character/confirmed"
  ],
  "toolEventUri": "aigc://sessions/s_123/runs/r_456/tools",
  "createdAt": "2026-05-31T10:00:00Z"
}
```

## 校验和修复 URI

校验结果：

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/validation
```

格式修复：

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/repair
```

示例：

```text
aigc://sessions/s_123/versions/structured/chart-config/v2/validation
aigc://sessions/s_123/versions/structured/chart-config/v2/repair
```

建议 validation 结构：

```json
{
  "status": "failed",
  "items": [
    {
      "code": "SCHEMA_FIELD_MISSING",
      "level": "error",
      "path": "$.series[0].data",
      "message": "缺少图表数据字段"
    }
  ],
  "validatedAt": "2026-05-31T10:02:00Z"
}
```

## 成本 URI

Run 成本：

```text
aigc://sessions/{session_id}/runs/{run_id}/cost
```

Artifact 成本：

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/cost
```

语义：

- run cost 表示本次生成过程消耗。
- artifact cost 表示生成该 artifact 归因成本。

建议结构：

```json
{
  "estimatedTokens": 12000,
  "usedTokens": 11820,
  "estimatedCents": 80,
  "usedCents": 76,
  "elapsedSeconds": 142,
  "toolCalls": 5
}
```

## 审核 URI

Artifact 审核状态：

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/review
```

按 artifact key 获取审核摘要：

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/review
```

示例：

```text
aigc://sessions/s_123/versions/video/final/v3/review
aigc://sessions/s_123/versions/video/final/review
```

建议结构：

```json
{
  "status": "approved",
  "activeUri": "aigc://sessions/s_123/versions/video/final/v3",
  "confirmedUri": "aigc://sessions/s_123/versions/video/final/v3",
  "reviewerId": "u_001",
  "comment": "",
  "reviewedAt": "2026-05-31T10:10:00Z"
}
```

## 错误 URI

Run 错误：

```text
aigc://sessions/{session_id}/runs/{run_id}/errors
```

Artifact 错误：

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/errors
```

错误类型建议：

```text
input_invalid
queue_failed
model_failed
tool_failed
timeout
format_invalid
validation_failed
cost_exceeded
permission_denied
unknown
```

## 依赖和失效 URI

Artifact 依赖：

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/dependencies
```

失效信息：

```text
aigc://sessions/{session_id}/versions/{media_type}/{artifact_key}/v{version}/invalidation
```

用途：

- 上游 active/confirmed 变更后提示下游 artifact 过期。
- 决定是否需要重新生成 prompt、图片、视频或结构化配置。

## 短引用语法

在 prompt 或 UI 配置中，可以使用短引用。

```text
@{media_type}:{artifact_key}:{selector}
```

示例：

```text
@image:firstframe:active
@image:character:confirmed
@structured:chart-config:v2
@text:script:latest
@video:final:confirmed
```

等价 URI：

```text
@image:firstframe:active
=> aigc://sessions/{current_session}/versions/image/firstframe/active
```

子资源短引用：

```text
@structured:chart-config:active.parsed
@image:firstframe:v3.preview
@video:final:confirmed.provenance
```

## 查询参数

URI 可以带查询参数，但只用于 resolver 行为，不改变资源身份。

示例：

```text
aigc://sessions/s_123/versions/image/firstframe/v3/preview?size=thumb
aigc://sessions/s_123/runs/r_456/events?after=evt_001
```

常见参数：

- `size=thumb|medium|original`
- `format=json|text|blob`
- `after={event_id}`
- `include=meta,validation,review`

## Fragment

Fragment 用于定位内容内部片段。

文本：

```text
aigc://sessions/s_123/versions/text/script/v2#L10-L20
```

结构化文本：

```text
aigc://sessions/s_123/versions/structured/chart-config/v2#$.series[0].data
```

图片区域：

```text
aigc://sessions/s_123/versions/image/firstframe/v3#xywh=120,80,320,240
```

视频时间：

```text
aigc://sessions/s_123/versions/video/final/v3#t=3.2,5.8
```

音频时间：

```text
aigc://sessions/s_123/versions/audio/voiceover/v2#t=1.0,2.4
```

注意：fragment 仅用于定位或标注，不代表需要内置传统媒体编辑能力。

## Resolver API

前端不直接解析存储路径，而是调用 resolver。

```http
GET /api/v1/resolve?uri={encoded_uri}
```

响应：

```json
{
  "uri": "aigc://sessions/s_123/versions/image/firstframe/v3/preview",
  "kind": "artifact_preview",
  "mediaType": "image",
  "resolved": {
    "url": "https://cdn.example.com/...",
    "mimeType": "image/png",
    "expiresAt": "2026-05-31T11:00:00Z"
  },
  "meta": {
    "artifactUri": "aigc://sessions/s_123/versions/image/firstframe/v3",
    "version": 3,
    "status": "ready"
  }
}
```

批量解析：

```http
POST /api/v1/resolve
```

```json
{
  "uris": [
    "aigc://sessions/s_123/versions/image/firstframe/active",
    "aigc://sessions/s_123/versions/image/firstframe/active/meta"
  ]
}
```

## 前端组件使用

### ArtifactPreview

```tsx
<ArtifactPreview uri="aigc://sessions/s_123/versions/image/firstframe/active" />
```

### ProvenanceInspector

```tsx
<ProvenanceInspector uri="aigc://sessions/s_123/versions/image/firstframe/active/provenance" />
```

### ToolTimeline

```tsx
<ToolTimeline uri="aigc://sessions/s_123/runs/r_456/events" />
```

### ValidationPanel

```tsx
<ValidationPanel uri="aigc://sessions/s_123/versions/structured/chart-config/latest/validation" />
```

## 设计约束

- URI 是资源身份，不是下载地址。
- URI 必须稳定，不随 CDN、缓存路径、临时签名 URL 改变。
- `latest`、`active`、`confirmed` 是动态 selector，resolver 需返回当前绑定的具体版本。
- 高成本下游任务默认只接受 `confirmed`，除非用户显式允许使用 `active`。
- Structured artifact 必须保留 raw 和 parsed 双视图。
- 所有 AI 生成 artifact 都应有 source run URI。
- 所有可发布 artifact 都应有关联 review URI。
- 所有长任务 run 都应有 events URI。
- Query 参数只影响解析输出形态，不改变资源本体。
- Fragment 只定位片段，不暗示编辑能力。

## 与组件特性的覆盖关系

| 特性 | URI 支持 |
| --- | --- |
| 运行状态 | `/runs/{run_id}`、`/runs/{run_id}/events` |
| 排队 | `/runs/{run_id}` 的 queue metadata |
| 流式输出 | `/runs/{run_id}/events`、artifact `/content` partial 状态 |
| 多版本 | `/versions/{media_type}/{key}/v{version}` |
| latest / active / confirmed | 语义版本 selector |
| 重新生成 | 新 run + 新 artifact version + provenance |
| 错误 | `/runs/{run_id}/errors`、artifact `/errors` |
| 格式异常 | `/validation`、`/repair`、structured `/raw` |
| 结构化文本 | `/versions/structured/{key}`、`/raw`、`/parsed`、`/schema` |
| 成本 | `/runs/{run_id}/cost`、artifact `/cost` |
| 人工审核 | artifact `/review` |
| 局部标注 | `/annotations/{id}`、fragment |
| 可追溯 | artifact `/provenance` |
| 上下文漂移 | `/dependencies`、`/invalidation` |
| 媒体轻适配 | media_type + `/preview`、`/validation`、fragment |
