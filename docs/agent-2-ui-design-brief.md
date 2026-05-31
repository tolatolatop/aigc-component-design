# Agent-2-UI 设计简报

## 目标

Agent-2-UI 的目标是把 agent 的上下文、工具、产物、进度和审核动作转成可操作 UI。它不是只把聊天消息渲染出来，而是让用户能看见：

- 当前任务进行到哪一步。
- Agent 正在调用哪些工具。
- 哪些产物已经生成，哪些版本被选中。
- 哪些地方需要用户审核、标注或补充输入。
- 长任务是否已提交、失败或完成。

## 设计原则

- 工作流状态优先，聊天消息辅助解释。
- 产物必须版本化，不能只覆盖最新结果。
- 用户审核必须是显式 gate。
- 工具调用进度应可见、可回放、可定位失败。
- UI 标注、上传、选择等结构化输入应成为资源，不应只混在自然语言消息里。
- Agent 只通过受控工具读写业务状态。

## 核心信息架构

```text
Session
  Workflow
    Step[]
    Status
    ReviewGate[]
  Messages
  Artifacts
    AssetVersion[]
    TextVersion[]
    PromptVersion[]
  Annotations
  Jobs
  Events
```

### Session

承载一个用户任务。UI 的侧边栏、历史记录、恢复能力都围绕 session 建模。

### Workflow

承载当前步骤、已完成步骤和业务状态。UI 不需要从消息中猜测步骤。

### Artifact

承载 agent 或 worker 生成的可审查结果。所有 artifact 都应支持：

- `kind`
- `version`
- `active`
- `source`
- `createdAt`
- `metadata`

### Annotation

承载用户对 artifact 的局部反馈。典型数据包括标记图、mask、坐标、补充说明和目标 artifact。

### Job

承载异步任务。典型字段包括状态、进度、外部 record id、结果 URL、失败原因和提交参数。

## UI 原语

### WorkflowShell

负责当前步骤导航、状态展示和前置条件提示。

必要能力：

- 步骤列表。
- 当前步骤内容区。
- 已完成标记。
- 阻止未满足前置条件的跳转或提交。

### AgentProgressPanel

负责展示 agent 工具执行过程。

建议事件结构：

```json
{
  "type": "tool_event",
  "sessionId": "string",
  "runId": "string",
  "toolName": "build_prompt",
  "status": "running | succeeded | failed",
  "message": "正在整理提示词",
  "at": "string"
}
```

### ArtifactVersionPanel

负责展示版本历史和 active 选择。

必要能力：

- 版本列表。
- 当前 active 标记。
- 版本预览。
- 切换 active。
- 展示生成 prompt、修改说明、来源标注。

### AnnotationCanvas

负责把视觉反馈结构化。

必要能力：

- 画笔。
- 框选或区域选择。
- mask 导出。
- 标记图导出。
- 补充提示词。
- 提交后生成 annotation 资源。

### ReviewGate

负责明确收集用户确认。

必要能力：

- 展示待审核产物。
- 确认通过。
- 退回指定步骤。
- 对指定 artifact 发起返工。

### JobMonitor

负责长任务状态。

必要能力：

- submit。
- poll 或订阅事件。
- 展示进度和错误。
- 成功后展示结果。
- 失败后允许基于已确认输入重试。

## 推荐 API 骨架

```text
POST   /api/v1/sessions
GET    /api/v1/sessions
GET    /api/v1/sessions/{id}
PATCH  /api/v1/sessions/{id}

POST   /api/v1/sessions/{id}/workflow/complete-step
POST   /api/v1/sessions/{id}/review/approve
POST   /api/v1/sessions/{id}/review/return

GET    /api/v1/sessions/{id}/artifacts/{kind}
POST   /api/v1/sessions/{id}/artifacts/{kind}/versions
PATCH  /api/v1/sessions/{id}/artifacts/{kind}

GET    /api/v1/sessions/{id}/annotations
POST   /api/v1/sessions/{id}/annotations

GET    /api/v1/sessions/{id}/messages
POST   /api/v1/sessions/{id}/messages

GET    /api/v1/sessions/{id}/jobs/{kind}
POST   /api/v1/sessions/{id}/jobs/{kind}/submit
POST   /api/v1/sessions/{id}/jobs/{kind}/poll

GET    /api/v1/sessions/{id}/events
```

## Artifact URI 草案

通用 URI：

```text
pi2ui://sessions/{session_id}/artifacts/{kind}/v{version}
pi2ui://sessions/{session_id}/artifacts/{kind}/latest
pi2ui://sessions/{session_id}/artifacts/{kind}/active
```

Prompt 或工具输入中的短引用：

```text
@{kind}:latest
@{kind}:v2
@{kind}:active
```

解析责任放在后端，UI 和 prompt 不直接依赖短期 CDN URL。

## Agent Run 抽象

每次 agent 响应可抽象为一个 run：

```json
{
  "runId": "string",
  "sessionId": "string",
  "workflowStep": "string",
  "inputMessageId": "string",
  "status": "queued | running | succeeded | failed",
  "toolExecutions": [],
  "createdArtifactIds": [],
  "startedAt": "string",
  "endedAt": "string"
}
```

这让 UI 能把“聊天回复”和“业务副作用”解耦。

## 典型返工循环

```text
用户查看 artifact
  -> 用户标注局部问题或输入修改说明
  -> UI 保存 annotation
  -> UI 发送 agent run 请求
  -> Agent 读取 workflow context
  -> Agent 读取 annotation
  -> Agent 构建 worker 输入
  -> Worker 生成新 artifact
  -> 后端注册新版本
  -> UI 展示新版本但不自动确认
  -> 用户选择并确认 active 版本
```

## MVP 范围

第一版建议只做一个可复用闭环：

- session 列表和详情。
- 线性 workflow shell。
- 一个 artifact kind 的版本列表。
- annotation 上传。
- agent run 的工具进度事件。
- 生成新 artifact 版本。
- review approve / return。

暂缓：

- 多 agent 协作。
- 图形化工作流编排。
- 团队协作审核。
- 跨 session 全局资产市场。
- 自动质量判定。

## 待验证问题

- `pi-agent-core` 在本项目中的最终运行形态：短生命周期 agent 还是按 session 复用。
- 工具事件的标准 schema。
- Artifact 是否统一图片、文本、文件、视频，还是按类型拆分表。
- `active` 与 `confirmed` 是否需要区分：active 表示当前选择，confirmed 表示通过审核。
- SSE 是否作为默认实时通道，轮询是否作为降级方案。
