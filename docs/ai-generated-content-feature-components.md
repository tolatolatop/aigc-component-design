# AI 生成内容 Feature 组件设计

## 目标

本文只关注前端组件。目标是把 AI 生成内容的数据特性封装成可组合、可复用的 React Feature 组件，让业务页面可以像搭积木一样组合出文本、图片、音频、视频、文件等生成工作流。

这里的 Feature 组件不是基础 UI primitive，而是带明确 AI 语义的业务组件。

## 组件分组

```text
Run Components
  运行状态、排队、流式进度、取消、重试

Artifact Components
  产物预览、多版本、对比、确认、溯源

Validation Components
  格式校验、错误解释、修复、恢复

Cost Components
  token、时间、价格、预算 gate

Review Components
  人工审核、退回、返工、确认

Edit Components
  标注、局部修改、重生成参数、随机性控制
```

## 媒体类型变体原则

媒体类型需要有变体，但只应体现在 Preview、Validation、Compare 等少数适配层，不应为每种媒体重新发明一套完整工作流组件。

核心 AI Feature 层保持统一：

```text
GenerationRun
ArtifactVersion
CandidateSet
RegeneratePanel
ValidationRepair
ReviewGate
ProvenanceInspector
Cost / Error / ToolTimeline
```

媒体适配层只负责呈现和少量 AI 生成校验：

```text
ArtifactPreview
  TextPreview
  StructuredTextPreview
  ImagePreview
  VideoPreview
  AudioPreview

ArtifactValidation
  TextValidation
  StructuredTextValidation
  ImageValidation
  VideoValidation
  AudioValidation

ArtifactCompare
  TextDiff
  StructuredTextDiff
  ImageCompare
  VideoCompare
  AudioCompare
```

### Text

普通文本的 AI 生成特性：

- 流式输出。
- diff。
- 格式漂移。
- 引用和来源追溯。
- 重新生成版本。

不需要复杂媒体特化。

### StructuredText

结构化文本本质仍是文本，但应提升为一等 artifact 类型。重点不是 schema 本身，而是 AI 输出和 schema 之间的不稳定关系：

- raw text 和 parsed value 并存。
- 解析失败。
- schema 校验失败。
- 字段缺失。
- 幻觉字段。
- 类型错误。
- 自动修复或手动修复。
- 修复后再次确认。

适用场景：

- 图表数据。
- 表单 schema。
- workflow 配置。
- manifest。
- agent tool 参数草稿。

### Image

图片的 AI 生成特性：

- 多候选。
- 随机性。
- 版本对比。
- 局部标注用于重生成。
- 参考图一致性检查。

不应扩展成完整图片编辑器。

### Video

视频的 AI 生成特性：

- 结果预览。
- 多版本。
- 规格校验。
- 关键帧或缩略图辅助审核。
- 与 prompt、参考素材、生成参数的追溯。

不应内置传统片段剪辑能力，除非后续产品目标明确需要视频编辑器。

### Audio

音频的 AI 生成特性：

- 结果试听。
- 多版本。
- 时长和格式校验。
- 生成参数、音色、来源文本进入 provenance。

不应内置复杂音频编辑能力。

结论：媒体变体必须服务于 AI 生成的可预览、可校验、可对比、可追溯和可修复，不服务于传统媒体编辑器能力扩张。

## 核心 Feature 组件

### 1. GenerationRunPanel

最核心的运行容器组件，用于展示一次 AI 生成 run 的整体状态。

职责：

- 展示 run 状态。
- 组合排队、进度、工具调用、错误、成本、输出预览。
- 提供取消、重试、查看详情等动作入口。

适用：

- 所有 AI 生成任务。

组合：

```tsx
<GenerationRunPanel run={run}>
  <QueueStatus />
  <RunPhaseStepper />
  <ToolTimeline />
  <CostSummary />
  <GenerationErrorPanel />
  <PartialOutputPreview />
</GenerationRunPanel>
```

关键 props：

```ts
type GenerationRunPanelProps = {
  run: GenerationRun;
  events?: AgentRunEvent[];
  onCancel?: (runId: string) => void;
  onRetry?: (runId: string) => void;
  onDetach?: (runId: string) => void;
};
```

### 2. QueueStatus

展示任务排队状态。

职责：

- 显示排队中、等待调度、预计开始时间。
- 显示队列位置。
- 提供取消排队。

适用：

- 图片、视频、长文本、批处理等耗时任务。

关键 props：

```ts
type QueueStatusProps = {
  status: "queued" | "preparing" | "running" | "cancelled";
  position?: number;
  estimatedStartAt?: string;
  estimatedWaitSeconds?: number;
  onCancel?: () => void;
};
```

### 3. RunPhaseStepper

展示生成阶段，不使用单一 loading。

职责：

- 表达 `queued -> preparing -> streaming -> validating -> registering -> ready`。
- 高亮当前阶段。
- 显示阶段错误。

关键 props：

```ts
type RunPhase = {
  id: string;
  label: string;
  status: "pending" | "running" | "succeeded" | "failed" | "skipped";
  startedAt?: string;
  endedAt?: string;
  message?: string;
};

type RunPhaseStepperProps = {
  phases: RunPhase[];
};
```

### 4. ToolTimeline

展示 agent 工具调用和阶段事件。

职责：

- 展示工具 start/update/succeeded/failed。
- 支持折叠日志。
- 支持查看工具输入输出摘要。

适用：

- Agent run、workflow run、工具链任务。

关键 props：

```ts
type ToolTimelineProps = {
  events: ToolEvent[];
  compact?: boolean;
  onOpenEvent?: (eventId: string) => void;
};
```

### 5. StreamOutput

展示流式输出。

职责：

- 文本 token streaming。
- JSON/Markdown 的增量预览。
- 多媒体任务的阶段式 partial preview。

建议拆成子组件：

- `StreamText`
- `StreamMarkdown`
- `StreamJsonPreview`
- `PartialMediaPreview`

关键 props：

```ts
type StreamOutputProps = {
  mode: "text" | "markdown" | "json" | "media";
  chunks?: StreamChunk[];
  partialArtifact?: Artifact;
  status: "streaming" | "paused" | "completed" | "failed";
};
```

### 6. ArtifactVersionList

展示产物版本列表。

职责：

- 显示所有版本。
- 区分 active、latest、confirmed、invalid。
- 支持选择、回退、删除、归档。

关键 props：

```ts
type ArtifactVersionListProps = {
  versions: Artifact[];
  activeId?: string;
  confirmedId?: string;
  latestId?: string;
  onSelect?: (artifactId: string) => void;
  onCompare?: (artifactId: string) => void;
  onArchive?: (artifactId: string) => void;
};
```

### 7. ArtifactPreview

统一产物预览组件。

职责：

- 根据 artifact kind 渲染不同预览。
- 支持 text/image/audio/video/file/json/prompt。
- 展示 partial、invalid、ready 状态。

组合子组件：

- `TextPreview`
- `ImagePreview`
- `AudioPreview`
- `VideoPreview`
- `FilePreview`
- `JsonPreview`
- `PromptPreview`

关键 props：

```ts
type ArtifactPreviewProps = {
  artifact: Artifact;
  fit?: "contain" | "cover" | "auto";
  showMetadata?: boolean;
  onOpen?: (artifactId: string) => void;
};
```

### 8. CandidateGrid

展示一次生成得到的多个候选结果。

职责：

- 多候选并排展示。
- 选择候选为 active。
- 标记推荐候选。
- 支持批量比较。

适用：

- 图片多候选、文案多候选、视频封面多候选。

关键 props：

```ts
type CandidateGridProps = {
  candidates: Artifact[];
  selectedId?: string;
  recommendedId?: string;
  onSelect: (artifactId: string) => void;
};
```

### 9. VersionCompare

版本对比组件。

职责：

- 文本 diff。
- 图片前后对比。
- 视频/音频元数据对比。
- prompt 和参数对比。

关键 props：

```ts
type VersionCompareProps = {
  before: Artifact;
  after: Artifact;
  mode?: "auto" | "side-by-side" | "diff" | "slider";
};
```

### 10. RegeneratePanel

重新生成入口。

职责：

- 输入修改说明。
- 选择参考版本。
- 配置随机性参数。
- 展示成本预估。
- 提交新 run。

关键 props：

```ts
type RegeneratePanelProps = {
  targetArtifact: Artifact;
  defaultInstruction?: string;
  parameters?: GenerationParameter[];
  costEstimate?: CostEstimate;
  disabled?: boolean;
  onSubmit: (request: RegenerateRequest) => void;
};
```

### 11. RandomnessControls

控制 AI 输出随机性。

职责：

- seed。
- temperature。
- candidate count。
- style/reference strength。
- lock seed 或 random seed。

关键 props：

```ts
type RandomnessControlsProps = {
  value: RandomnessConfig;
  onChange: (value: RandomnessConfig) => void;
};
```

### 12. ValidationPanel

展示格式和业务校验。

职责：

- 展示校验项。
- 区分通过、警告、失败。
- 支持跳转到异常字段或异常片段。

关键 props：

```ts
type ValidationPanelProps = {
  results: ValidationResult[];
  onOpenRaw?: () => void;
  onRepair?: () => void;
};
```

### 13. FormatRepairPanel

格式修复入口。

职责：

- 展示原始异常。
- 提供自动修复。
- 提供手动编辑。
- 展示修复后的 preview。

适用：

- JSON、Markdown、结构化 prompt、字幕文件、manifest。

关键 props：

```ts
type FormatRepairPanelProps = {
  rawOutput: string;
  expectedFormat: "json" | "markdown" | "srt" | "manifest" | "custom";
  error?: string;
  onRepair?: () => void;
  onAcceptRepaired?: (value: unknown) => void;
};
```

### 14. GenerationErrorPanel

错误解释和动作组件。

职责：

- 展示用户可理解的错误。
- 区分错误类型。
- 推荐下一步动作。
- 提供重试、修改输入、恢复旧版本、查看日志。

关键 props：

```ts
type GenerationErrorPanelProps = {
  error: GenerationError;
  retryable?: boolean;
  onRetry?: () => void;
  onEditInput?: () => void;
  onUseFallback?: () => void;
  onOpenLogs?: () => void;
};
```

### 15. CostEstimate

生成前成本预估。

职责：

- 展示预计 token、价格、耗时、工具调用。
- 高成本时显示确认 gate。

关键 props：

```ts
type CostEstimateProps = {
  estimate: {
    tokens?: number;
    cents?: number;
    seconds?: number;
    toolCalls?: number;
  };
  level?: "low" | "medium" | "high";
};
```

### 16. RuntimeCostMeter

生成中和生成后的实际成本。

职责：

- 展示已用 token。
- 展示运行时长。
- 展示实际费用。
- 展示预算剩余。

关键 props：

```ts
type RuntimeCostMeterProps = {
  usedTokens?: number;
  usedCents?: number;
  elapsedSeconds?: number;
  budgetCents?: number;
};
```

### 17. BudgetGate

高成本动作确认组件。

职责：

- 包裹生成按钮。
- 成本超过阈值时要求确认。
- 支持额度不足提示。

关键 props：

```ts
type BudgetGateProps = {
  estimate: CostEstimateValue;
  thresholdCents?: number;
  disabledReason?: string;
  onConfirm: () => void;
  children: React.ReactNode;
};
```

### 18. ReviewGate

人工审核组件。

职责：

- 展示待审核 artifact。
- 支持通过、退回、返工。
- 区分 active 和 confirmed。

关键 props：

```ts
type ReviewGateProps = {
  artifact: Artifact;
  review: ReviewState;
  onApprove: (artifactId: string) => void;
  onReturn?: (reason: string) => void;
  onRequestRevision?: (instruction: string) => void;
};
```

### 19. AnnotationEditor

多媒体局部修改输入组件。

职责：

- 图片标注。
- mask 导出。
- 区域选择。
- 补充提示词。
- 保存 annotation。

建议子组件：

- `ImageAnnotationCanvas`
- `MaskLayer`
- `RegionSelector`
- `AnnotationPromptInput`

关键 props：

```ts
type AnnotationEditorProps = {
  targetArtifact: Artifact;
  tools?: Array<"brush" | "box" | "eraser" | "point">;
  onSave: (annotation: AnnotationDraft) => void;
};
```

### 20. ProvenanceInspector

溯源组件。

职责：

- 展示 prompt。
- 展示模型、参数、seed。
- 展示参考 artifact。
- 展示工具链。
- 展示触发人和时间。

关键 props：

```ts
type ProvenanceInspectorProps = {
  artifact: Artifact;
  run?: GenerationRun;
  references?: Artifact[];
  events?: ToolEvent[];
};
```

### 21. DependencyInvalidationNotice

上下文漂移和依赖失效提示。

职责：

- 展示当前 artifact 依赖的上游版本。
- 当上游 active/confirmed 改变时提示下游过期。
- 提供重新构建或重新生成动作。

关键 props：

```ts
type DependencyInvalidationNoticeProps = {
  artifact: Artifact;
  invalidatedBy: Artifact[];
  onRebuild?: () => void;
  onDismiss?: () => void;
};
```

### 22. SafetyNotice

安全和权限提示组件。

职责：

- 展示敏感内容、版权、合规、隐私风险。
- 标识不可公开资源。
- 提供发布前审核入口。

关键 props：

```ts
type SafetyNoticeProps = {
  risks: SafetyRisk[];
  visibility?: "private" | "team" | "public";
  onReview?: () => void;
};
```

## 推荐组合模板

### 文本生成模板

```tsx
<GenerationRunPanel run={run} events={events}>
  <RunPhaseStepper phases={phases} />
  <StreamOutput mode="markdown" chunks={chunks} status={run.status} />
  <ValidationPanel results={validations} />
  <ArtifactVersionList versions={versions} activeId={activeId} confirmedId={confirmedId} />
  <ReviewGate artifact={activeArtifact} review={review} />
</GenerationRunPanel>
```

### 图片生成模板

```tsx
<GenerationRunPanel run={run} events={events}>
  <QueueStatus {...queue} />
  <ToolTimeline events={toolEvents} />
  <CandidateGrid candidates={candidates} selectedId={activeId} onSelect={selectArtifact} />
  <ArtifactVersionList versions={versions} activeId={activeId} confirmedId={confirmedId} />
  <RegeneratePanel targetArtifact={activeArtifact} onSubmit={regenerate} />
</GenerationRunPanel>
```

### 图片局部返工模板

```tsx
<>
  <ArtifactPreview artifact={activeImage} />
  <AnnotationEditor targetArtifact={activeImage} onSave={saveAnnotation} />
  <RegeneratePanel targetArtifact={activeImage} onSubmit={createRevisionRun} />
  <ToolTimeline events={toolEvents} />
  <ArtifactVersionList versions={versions} activeId={activeId} />
</>
```

### 视频生成模板

```tsx
<GenerationRunPanel run={run} events={events}>
  <BudgetGate estimate={estimate} onConfirm={submitVideo}>
    <CostEstimate estimate={estimate} />
  </BudgetGate>
  <QueueStatus {...queue} />
  <RunPhaseStepper phases={phases} />
  <ToolTimeline events={toolEvents} />
  <ArtifactPreview artifact={videoArtifact} />
  <RuntimeCostMeter {...runtimeCost} />
</GenerationRunPanel>
```

## 最小组件集

如果先做 MVP，建议只实现 10 个 Feature 组件：

1. `GenerationRunPanel`
2. `QueueStatus`
3. `ToolTimeline`
4. `StreamOutput`
5. `ArtifactPreview`
6. `ArtifactVersionList`
7. `RegeneratePanel`
8. `ValidationPanel`
9. `GenerationErrorPanel`
10. `ReviewGate`

第二阶段再补：

1. `CostEstimate`
2. `BudgetGate`
3. `RuntimeCostMeter`
4. `AnnotationEditor`
5. `CandidateGrid`
6. `VersionCompare`
7. `ProvenanceInspector`
8. `DependencyInvalidationNotice`
9. `RandomnessControls`
10. `SafetyNotice`

## 组件设计约束

- 组件接收明确数据结构，不直接读取全局 store。
- 组件通过 callback 触发动作，不直接调用 agent runtime。
- 组件内部可以管理 UI-only 状态，例如展开、选中 tab、hover。
- 所有长任务状态由 props 输入，便于接 SSE、轮询或 mock。
- Artifact 组件必须支持 `partial`、`ready`、`invalid`、`confirmed`。
- 所有重生成入口必须生成新版本，不提供覆盖式更新语义。
- 错误组件必须暴露下一步动作，不只显示错误文本。
- 成本组件必须能在 submit 前和 run 中复用。
