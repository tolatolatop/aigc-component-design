# pi-agent 开发生态资料整理

## 资料来源

本次整理基于 `/home/agent/a2v-pi-prj/docs` 下的现有文档：

- `api-design.md`：A2V 穴位视频工作流 REST API 设计。
- `asset-uri-design.md`：素材索引 URI 和全局素材检索设计。
- `product/standard-use-cases.md`：图文生成、编辑、版本选择、视频生成、会话恢复等标准用例。
- `product/acupoint-video-sop-summary.md`：Dreamina SOP 摘要和视频生产规则。
- `product/acupoint-video-wizard-workflow.md`：向导式工作流、状态机、核心数据对象和前后端模块映射。
- `product/pi-agent-firstframe-review-loop.md`：使用 `pi-agent-core` 和 Codex worker 实现首帧审核小循环。
- `product/acupoint-video-bdd.md`：SOP 对应的 BDD 场景和约束。

## 生态结构概览

现有项目不是一个单纯聊天机器人，而是一个以工作流为中心的 agent 应用：

```text
用户输入 / 标注 / 审核
  -> UI 会话和步骤界面
  -> 后端 session / workflow / asset / copy / prompt / review / job 资源
  -> pi-agent-core 读取上下文并调度工具
  -> 业务工具调用模型、图片、视频或脚本能力
  -> 工具结果落库并通过事件回推给 UI
```

关键边界：

- UI 负责展示工作流状态、收集用户决策、呈现工具进度和版本历史。
- `pi-agent-core` 负责对话、状态读取、工具调度和流式进度事件。
- 业务工具负责确定性读写：读取工作流上下文、组装 prompt、调用 worker、注册资产版本。
- 数据库和业务状态是事实来源，agent 消息只用于沟通和解释，不作为唯一状态源。

## 可复用领域模型

### Session

`session` 是用户一次创作或任务的顶层容器。列表接口只返回摘要，详情接口返回 workflow、task、review、video job 等摘要；资产、文案、消息、标注通过子资源分页加载。

可抽象为 agent-2-ui 的顶层 workspace：

- `id`
- `title`
- `createdAt`
- `updatedAt`
- `workflow`
- `task`
- 子资源索引

### Workflow

`workflow` 是 UI 步骤导航和后端状态机的共同语言。现有设计使用：

- `currentStep`
- `completedSteps`
- `status`

状态推进既可以通过 `PATCH session` 修改，也可以通过专用 action 端点，例如 `complete-step`、`approve`、`return-to-firstframe`。

对 agent-2-ui 的启发：

- UI 不应只依赖聊天消息推断进度。
- 每个步骤需要明确输入、输出、校验条件和下一步条件。
- 用户审核是显式状态，不能被 agent 自动跳过。

### AssetVersion

图片、首帧等素材使用多版本模型：

- `kind`
- `version`
- `label`
- `prompt`
- `url`
- `localPath` 或 `storageKey`
- `active` / `isSelected`
- `createdAt`
- 修改来源，如 annotation、supplement prompt、review id

版本集合有 `activeId`，删除 active 时需要自动切换或拒绝危险操作。该模式适合所有 agent 生成物：图片、文案、prompt、视频、报告、代码 patch 等。

### Annotation

标注用于把 UI 中的局部意图传给 agent：

- 目标资源，例如当前首帧。
- 标记图。
- mask。
- 补充提示词。
- 目标问题列表。

标注不是普通消息，它应作为结构化资源保存，供工具读取并进入版本溯源。

### CopyVersion / Prompt / Job

现有项目把文案、视频 prompt 和视频生成任务拆成独立资源：

- `CopyVersion` 负责文案版本和最终选择。
- `VideoPrompt` 负责组装结果和校验结果。
- `VideoJob` 负责异步提交、进度、结果 URL、失败原因。

对通用 agent-2-ui 来说，这对应三类常见资源：

- 可编辑文本产物。
- 可校验执行计划或提交 payload。
- 长任务执行记录。

## Agent 工具模式

首帧返工循环给出了清晰的 pi-agent 工具范式：

```text
get_workflow_context
  -> get_review_annotation
  -> build_firstframe_prompt
  -> codex_generate_image
  -> register_asset_version
```

该顺序可以抽象为：

```text
读取业务上下文
  -> 读取用户结构化输入
  -> 构建模型或 worker 输入
  -> 调用外部能力
  -> 校验并注册结果
```

工具边界要求：

- 读取工具只读数据库或对象存储。
- prompt builder 只组装和校验，不做外部副作用。
- worker 工具只执行外部能力并返回结果路径或 payload。
- 注册工具负责归档、入库、递增版本号。
- 工具失败必须保留已有版本，不能破坏当前已确认状态。

## Agent System Prompt 约束

文档中的首帧返工 agent 被约束为一个窄职责助手。核心要求包括：

- 必须先读取工作流上下文。
- 必须保留已确认的上游材料。
- 必须优先使用用户标记和补充提示词。
- 不得跳过用户审核。
- 不得直接提交下游视频任务。
- 生成成功后必须注册新版本。

这说明 agent-2-ui 中的 agent 不应只有通用聊天身份，而应绑定当前 workflow step 的职责、权限和退出条件。

## 事件和进度

现有 API 允许素材生成和视频任务返回 `202 Accepted`，通过 SSE 或轮询推送状态：

- SSE：`GET /api/v1/sessions/{session_id}/events`
- 轮询：按 `Retry-After` 请求状态端点

首帧返工中建议将 tool execution events 映射为 UI 进度：

- 读取当前任务信息。
- 读取用户标注。
- 整理重生成提示词。
- 正在生成新版本。
- 保存新版本。

对 agent-2-ui 的核心结论：UI 应把 agent 工具调用显示为可理解的步骤，而不是只显示一段“正在思考”。

## API 形态

现有 REST 设计采用资源子路径：

```text
/api/v1/sessions
/api/v1/sessions/{id}/workflow/complete-step
/api/v1/sessions/{id}/assets/{kind}
/api/v1/sessions/{id}/copies
/api/v1/sessions/{id}/prompt
/api/v1/sessions/{id}/review/approve
/api/v1/sessions/{id}/annotations
/api/v1/sessions/{id}/messages
/api/v1/sessions/{id}/events
```

通用约定：

- 成功响应使用 `{ ok, data, error }` 信封。
- 异步创建使用 `202`。
- 状态冲突使用 `409`，例如未审核就提交任务。
- 参数语义错误使用 `422`。
- 文件上传使用 `multipart/form-data`。

## 素材 URI 设计

素材支持语义 URI：

```text
a2v://sessions/{session_id}/assets/{kind}/v{version}
a2v://sessions/{session_id}/assets/{kind}/latest
a2v://sessions/{session_id}/assets/{kind}/active
```

Prompt 中可以使用短引用：

```text
@character:latest
@scene:v2
@firstframe:active
```

后端解析后替换为实际 CDN URL 或文件路径。这个模式值得在 agent-2-ui 中泛化为 artifact URI：

```text
pi2ui://sessions/{session_id}/artifacts/{kind}/v{version}
pi2ui://sessions/{session_id}/artifacts/{kind}/active
```

价值：

- Prompt 和 UI 不直接绑定临时 URL。
- 历史版本可追溯。
- 用户手动切换 active 后，`active` 与 `latest` 可以区分。

## 前端模块抽象

旧项目的前端模块映射可以抽象为 agent-2-ui 组件库：

- `WorkflowShell`：步骤导航、状态、下一步控制。
- `ResourceVersionPanel`：资源版本列表、active 切换、版本详情。
- `AnnotationCanvas`：画笔、框选、涂抹、mask 导出。
- `AgentProgressPanel`：展示工具调用、日志、失败和重试。
- `MessagePanel`：显示用户与 agent 的沟通消息。
- `ReviewGate`：展示审核对象和确认/退回动作。
- `JobMonitor`：异步任务提交、轮询、结果展示。
- `TextVersionEditor`：文本产物编辑、润色、版本选择。

## 后端模块抽象

旧项目模块可抽象为：

- `workflow-service`：状态机和步骤推进。
- `resource-service`：上传、存储、公开 URL、版本管理。
- `agent-service`：创建短生命周期 agent 或按 workflow 隔离共享 agent。
- `tool-service`：注册并执行确定性业务工具。
- `prompt-service`：组装和校验模型输入。
- `job-service`：异步任务、重试、状态查询。
- `review-service`：用户确认和退回记录。
- `message-service`：消息保存和分页。
- `event-service`：SSE 或轮询事件分发。

## 风险和约束

- 不能把 agent 消息当成事实来源，所有业务状态必须落库。
- 不能跳过用户审核直接执行高成本或不可逆任务。
- 生成类工具耗时较长，需要异步任务或长连接进度。
- 外部 worker 的输出路径可能不稳定，注册工具需要恢复和校验逻辑。
- UI 标注和 mask 不一定能被模型严格遵守，prompt builder 仍需文字化解释标记含义。
- 资源 URL 和本地路径要分层：OpenAPI 提交必须使用公开 HTTPS URL，本地路径只能作为系统记录。
- 多版本资源必须有删除、active 切换和最少保留策略。

## 对 agent-2-ui 的初步结论

agent-2-ui 应以“agent 可执行工作流界面”为目标，而不是普通聊天框。第一阶段应聚焦四个基础能力：

1. 用 workflow state 驱动 UI 步骤。
2. 用 tool execution events 驱动进度展示。
3. 用 versioned artifacts 承载 agent 产物。
4. 用 review gates 固化用户确认和返工循环。
