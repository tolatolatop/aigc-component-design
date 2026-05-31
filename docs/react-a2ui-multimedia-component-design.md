# React A2UI 多媒体组件设计思考

## 背景

本项目暂时只考虑 React。目标不是直接套用通用组件库，而是重新封装一套更适合 AI 生成模式的基础组件。这里的“基础组件”不只是 Button、Input、Card，而是围绕 AI 内容生产的稳定语义：

- 生成请求。
- 排队和运行。
- 流式输出。
- 多版本产物。
- 局部返工。
- 格式校验。
- 成本和耗时可见。
- 人工审核和确认。

多媒体场景包括文本、图片、音频、视频、文件和复合型 artifact。React 负责 UI 编排，后端负责 agent runtime、队列、工具执行、资源存储和事件分发。

## AI 生成内容的核心特性

### 1. 排队

AI 任务不是普通 CRUD。请求可能进入队列，可能排在模型、工具、GPU、外部 API 或人工审核之后。

UI 必须表达：

- 已创建请求。
- 等待调度。
- 排队位置或预计等待时间。
- 是否可取消。
- 是否可修改参数后重新排队。
- 队列失败和运行失败的区别。

组件启发：

- `GenerationQueueStatus`
- `QueuedRunCard`
- `RunCancelButton`
- `QueueEstimate`

### 2. 流式输出

文本可以 token streaming，图片/视频可能阶段式 streaming：生成 prompt、上传参考图、调用模型、等待回调、下载结果、校验文件。

UI 不应只显示 spinner，应显示结构化阶段：

```text
queued
  -> preparing
  -> streaming
  -> validating
  -> registering_version
  -> ready
```

组件启发：

- `StreamFrame`
- `TokenStreamText`
- `ToolTimeline`
- `RunPhaseStepper`
- `PartialArtifactPreview`

### 3. 重新生成

重新生成不是覆盖旧内容。AI 输出具有随机性，即使 prompt 相同也可能产生不同结果。因此重新生成必须进入版本系统。

UI 必须表达：

- 当前 active 版本。
- latest 版本。
- confirmed 版本。
- 每个版本的输入参数、prompt、seed、模型、工具链和来源标注。
- 重新生成原因。
- 可比较、可回退、可确认。

组件启发：

- `VersionStack`
- `ArtifactVersionCard`
- `VersionCompare`
- `RegeneratePanel`
- `PromptAndSeedInspector`

### 4. 内容随机

AI 输出存在不可完全预测性。UI 不能假设一次成功就是最终结果。

设计要求：

- 默认保留多个候选。
- 让用户快速比较差异。
- 对随机性提供有限控制：seed、temperature、style strength、reference weight。
- 展示“本次生成与上次不同”的事实，而不是把差异当异常。

组件启发：

- `CandidateGrid`
- `VariationStrip`
- `GenerationControls`
- `RandomnessBadge`

### 5. 错误

错误来源很多：

- 请求参数错误。
- prompt 格式错误。
- 模型拒绝。
- 工具执行失败。
- 队列超时。
- 网络中断。
- 结果为空。
- 结果文件损坏。
- 结果违反业务校验。
- 成本预算不足。

UI 需要区分：

- 可自动重试。
- 可手动重试。
- 需要用户修改输入。
- 需要开发者排障。
- 需要回退到旧版本。

组件启发：

- `GenerationErrorPanel`
- `RetryActionGroup`
- `ValidationIssueList`
- `FallbackVersionNotice`

### 6. 格式异常

LLM 和多媒体模型可能返回格式错误：

- JSON 不合法。
- Markdown 结构缺失。
- 图片生成失败但返回了日志。
- 视频 URL 不可访问。
- 音频时长不符合要求。
- 文件 MIME 与扩展名不一致。

UI 不应直接吞掉异常，也不应让用户面对原始堆栈。

设计要求：

- 展示可读校验项。
- 展示原始输出的安全预览。
- 支持“修复格式”动作。
- 支持从异常输出中恢复部分内容。

组件启发：

- `StructuredOutputValidator`
- `FormatRepairPanel`
- `RawOutputDrawer`
- `RecoveredContentNotice`

### 7. 时间成本高

AI 多媒体任务通常耗时高，用户离开页面、刷新页面或切换任务都很正常。

UI 必须支持：

- 可恢复 run。
- 后台运行。
- 任务完成通知。
- 明确开始时间、运行时长、等待时长。
- 页面刷新后继续显示进度。

组件启发：

- `ResumableRunBoundary`
- `RunDurationMeter`
- `BackgroundJobToast`
- `RunHistoryPanel`

### 8. Token 和金钱成本高

生成前后都应让成本可见，尤其是图片、视频、长上下文和多工具链任务。

UI 应表达：

- 预计 token。
- 预计价格或额度。
- 已消耗 token。
- 已消耗工具调用次数。
- 是否超过预算。
- 是否需要用户确认高成本动作。

组件启发：

- `CostEstimate`
- `TokenMeter`
- `BudgetGate`
- `ExpensiveActionConfirm`

## 补充特性

### 9. 可取消和可中断

用户可能发现 prompt 写错，或任务排队过久。组件必须区分：

- cancel queued。
- abort running。
- detach run，后台继续。
- abandon result，保留记录但不采用。

### 10. 幂等和去重

用户可能重复点击，也可能网络重试。提交生成请求需要 `idempotencyKey`，UI 需要在本地锁定重复提交。

### 11. 可追溯

每个结果都应能追溯：

- 谁触发。
- 触发时间。
- 使用哪个模型。
- 使用哪些参考 artifact。
- 使用哪个 prompt。
- 使用哪些工具。
- 是否经过人工确认。

### 12. 局部有效

AI 输出可能部分正确。UI 应允许：

- 接受某一段文本。
- 裁剪图片局部。
- 只保留某个候选。
- 从失败 run 中恢复中间产物。

### 13. 人工审核

高成本或对外发布的内容必须有 review gate。确认动作应独立于 active 版本：

- active：当前选中的版本。
- confirmed：通过审核的版本。
- latest：最新生成的版本。

### 14. 上下文漂移

长流程中，后续生成可能与前面确认内容不一致。UI 要展示上下文依赖：

- 当前版本依赖哪些上游版本。
- 上游版本变更后，哪些下游结果过期。
- 是否需要重新构建 prompt 或重新生成。

### 15. 安全和权限

AI 生成可能涉及敏感内容、版权、医疗、金融、身份信息等。组件应支持：

- 风险提示。
- 内容审核状态。
- 权限门禁。
- 不可公开资源标识。

## 组件设计原则

### 语义优先

封装组件时，不以视觉形态命名为主，而以 AI 工作流语义命名。

不建议：

```text
BigCard
ResultBox
LoadingPanel
```

建议：

```text
ArtifactVersionCard
GenerationRunPanel
ToolTimeline
ReviewGate
CostEstimate
```

### 状态显式

每个组件都应接受明确状态，而不是从文案或 CSS class 推断：

```ts
type RunStatus =
  | "draft"
  | "queued"
  | "running"
  | "streaming"
  | "validating"
  | "succeeded"
  | "failed"
  | "cancelled";
```

### 产物不可变

AI 产物默认 immutable。编辑、重生成、修复都产生新版本或派生版本。

### 渲染与执行解耦

React 组件不直接执行 agent 工具。组件只触发 action，action 调用 API，后端创建 run，事件流回推状态。

### 支持降级

同一套组件要支持：

- 无后端 mock。
- 轮询。
- SSE。
- WebSocket。
- 未来 AG-UI 兼容事件。

### 适合 AI 生成代码

基础组件 API 应稳定、窄、可组合。AI 生成页面时只需要选择组件并传入结构化 props，不需要重新发明复杂交互。

## 基础组件分层

### Layer 1：Design Primitives

这些是普通 UI primitive，但需要统一样式和可访问性。

- `Button`
- `IconButton`
- `Input`
- `Textarea`
- `Select`
- `Tabs`
- `Dialog`
- `Drawer`
- `Tooltip`
- `Progress`
- `Badge`
- `Toast`

建议基于 Radix/shadcn 思路封装，但保留自己的命名和约束。

### Layer 2：AI State Components

表达 AI 运行状态。

- `RunStatusBadge`
- `RunPhaseStepper`
- `ToolTimeline`
- `ToolCallCard`
- `StreamText`
- `CostEstimate`
- `TokenMeter`
- `QueueStatus`
- `RetryActionGroup`
- `GenerationErrorPanel`

### Layer 3：Artifact Components

表达 AI 产物。

- `ArtifactFrame`
- `ArtifactPreview`
- `ArtifactVersionCard`
- `ArtifactVersionList`
- `ArtifactVersionSwitcher`
- `CandidateGrid`
- `VersionCompare`
- `ArtifactInspector`
- `ArtifactDependencyGraph`

### Layer 4：Multimedia Components

表达多媒体特定能力。

- `ImagePreview`
- `ImageAnnotationCanvas`
- `MaskLayer`
- `VideoPreview`
- `VideoTimeline`
- `AudioPreview`
- `TranscriptPanel`
- `FilePreview`
- `MediaMetadataPanel`

### Layer 5：Workflow Components

表达业务流程。

- `WorkflowShell`
- `StepNavigator`
- `StepGuard`
- `ReviewGate`
- `RegeneratePanel`
- `PromptBuilderPanel`
- `JobMonitor`
- `RunHistoryPanel`

## 核心数据结构草案

### GenerationRun

```ts
type GenerationRun = {
  id: string;
  sessionId: string;
  stepId?: string;
  status: RunStatus;
  queue?: {
    position?: number;
    estimatedStartAt?: string;
  };
  cost?: {
    estimatedTokens?: number;
    usedTokens?: number;
    estimatedCents?: number;
    usedCents?: number;
  };
  input: {
    prompt?: string;
    references?: ArtifactRef[];
    parameters?: Record<string, unknown>;
  };
  output?: {
    artifactIds?: string[];
    rawText?: string;
    rawJson?: unknown;
  };
  error?: GenerationError;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
};
```

### Artifact

```ts
type Artifact = {
  id: string;
  sessionId: string;
  kind: "text" | "image" | "audio" | "video" | "file" | "prompt" | "json";
  version: number;
  status: "partial" | "ready" | "invalid" | "confirmed" | "archived";
  uri: string;
  previewUrl?: string;
  content?: unknown;
  sourceRunId?: string;
  parentArtifactIds?: string[];
  validations?: ValidationResult[];
  metadata?: Record<string, unknown>;
  createdAt: string;
};
```

### ReviewState

```ts
type ReviewState = {
  targetArtifactId: string;
  activeVersionId?: string;
  confirmedVersionId?: string;
  status: "pending" | "approved" | "returned";
  reviewerId?: string;
  comment?: string;
  reviewedAt?: string;
};
```

## React API 示例

### ToolTimeline

```tsx
<ToolTimeline
  runId={run.id}
  events={events}
  emptyText="等待 Agent 开始执行"
/>
```

### ArtifactVersionSwitcher

```tsx
<ArtifactVersionSwitcher
  kind="image"
  versions={imageVersions}
  activeId={activeImageId}
  confirmedId={confirmedImageId}
  onSelect={selectVersion}
  onCompare={openCompare}
/>
```

### RegeneratePanel

```tsx
<RegeneratePanel
  targetArtifact={activeFirstframe}
  defaultPrompt="请修正标记区域，保持人物和场景不变。"
  costEstimate={estimate}
  disabled={run.status === "running"}
  onSubmit={createRevisionRun}
/>
```

### BudgetGate

```tsx
<BudgetGate
  estimate={estimate}
  thresholdCents={100}
  onConfirm={submit}
>
  <Button>生成视频</Button>
</BudgetGate>
```

## 多媒体生成工作流建议

```text
用户输入需求
  -> 生成请求草稿
  -> 成本预估
  -> 提交 run
  -> queued
  -> tool timeline / stream
  -> partial preview
  -> format validation
  -> register artifact version
  -> user review
  -> confirm active version
  -> downstream invalidation check
```

## 媒体变体边界

多媒体组件需要支持文本、结构化文本、图片、视频、音频等 artifact 类型，但边界应收敛在 AI 生成相关能力上。

统一复用：

- run 状态。
- 队列和流式进度。
- 多版本。
- 重新生成。
- 错误和格式修复。
- 成本。
- 审核。
- 溯源。

媒体变体只做轻适配：

- `TextPreview`：流式文本、diff、格式漂移。
- `StructuredTextPreview`：raw text、parsed value、schema 校验、修复状态。
- `ImagePreview`：候选、对比、局部标注、参考一致性提示。
- `VideoPreview`：结果播放、规格校验、关键帧/缩略图审核。
- `AudioPreview`：试听、时长/格式校验、生成参数溯源。

避免把 A2UI 组件扩展成传统媒体编辑器。片段剪辑、复杂音频编辑、完整图片编辑等能力只有在产品明确需要时才作为独立高级模块引入。

## 对 A2UI 的组件封装方向

第一阶段先封装这些组件：

1. `WorkflowShell`
2. `StepNavigator`
3. `AgentRunPanel`
4. `ToolTimeline`
5. `ArtifactVersionList`
6. `ArtifactPreview`
7. `RegeneratePanel`
8. `ReviewGate`
9. `GenerationErrorPanel`
10. `CostEstimate`
11. `ImageAnnotationCanvas`
12. `JobMonitor`

这些组件足够覆盖 A2V 原型中的核心场景，也能扩展到文本、图片、视频和文件类 agent 任务。

## 设计判断

- AI 生成 UI 的基础单位不是 message，而是 run、event、artifact、version、review。
- 多媒体 AI 任务必须默认异步、可恢复、可重试。
- 重新生成必须产生新版本，不能覆盖旧结果。
- 成本和时间是一等 UI 状态。
- 格式异常是常态，需要组件级支持修复、恢复和解释。
- React 组件应只负责表达状态和触发 action，不直接绑定具体 agent runtime。
