# 前端相关框架再收集

## 收集顺序

按当前项目关联度排序：

1. pi-agent 生态：本地 A2V Web 原型、A2V API/工作流文档、a2novel pi-agent 接入。
2. React 生态：React 官方推荐、路由、服务端/客户端组件、数据获取、状态、样式和组件体系。
3. A2UI / Agent UI 设计：AG-UI、CopilotKit、assistant-ui、AI SDK UI 等 agent-to-ui 相关资料。

## 1. pi-agent 生态

### 本地资料

直接参考文件：

- `/home/agent/a2v-pi-prj/web/README.md`
- `/home/agent/a2v-pi-prj/web/app.js`
- `/home/agent/a2v-pi-prj/web/state.js`
- `/home/agent/a2v-pi-prj/web/api-client.js`
- `/home/agent/a2v-pi-prj/web/components/*`
- `/home/agent/a2v-pi-prj/docs/api-design.md`
- `/home/agent/a2v-pi-prj/docs/product/acupoint-video-wizard-workflow.md`
- `/home/agent/a2v-pi-prj/docs/product/pi-agent-firstframe-review-loop.md`
- `/home/agent/pi-agents/a2novel/README.md`
- `/home/agent/pi-agents/a2novel/docs/pi-agent-secondary-development.md`

### A2V Web 原型形态

A2V 当前前端是静态 Web 原型，不依赖 React：

- 原生 ES Modules。
- 组件函数手写 DOM。
- `localStorage` 持久化 session。
- 可选后端同步，后端不可用时降级为本地模式。
- PWA 基础能力：manifest、service worker、standalone。

实现出的核心模块：

- `SessionSidebar`：多 session 创建、切换、复制、删除。
- `ProgressNavigation`：10 步向导式导航。
- `Workbench`：每一步业务表单和操作区。
- `AIAssistantPanel`：最近消息展示。
- `AnnotationCanvas`：首帧标注和补充提示词。

这说明 pi-agent 生态对前端的第一需求不是“聊天 UI”，而是“工作流 UI + agent 辅助面板”。

### A2V 前端状态模型

`state.js` 中的 `defaultSession()` 是最重要的前端模型参考：

```text
Session
  workflow
    currentStep
    completedSteps
    status
  task
  acupoint
  assets
    character
    scene
    firstframe
  copies
  videoPrompt
  review
  videoJob
  annotations
  messages
```

可迁移结论：

- 前端应以 `session + workflow` 为主状态，不应从聊天消息反推进度。
- agent 消息只是解释层；artifact、annotation、review、job 才是业务状态。
- 每个生成物必须有版本列表和 active 版本。
- 标注应独立保存为结构化资源，而不是只放在消息文本里。

### A2V 前端交互模式

当前原型已经验证了几个 agent-2-ui 必备模式：

- 线性 workflow shell：10 步明确分区。
- 通用资产步骤：角色、场景、首帧复用同一个版本面板模式。
- 首帧返工小循环：canvas 标注、补充 prompt、agent 工具链、注册新版本。
- 文案版本：可编辑文本 + agent 润色 + 保存版本。
- prompt 审核：结构校验 + 人工确认。
- 视频任务：submit / poll / result 状态。

不足：

- 手写 DOM 难以支撑复杂状态同步、并发事件、工具流式更新。
- 消息和 agent run 没有独立数据结构。
- 后端同步是 best-effort，缺少服务端状态查询和冲突策略。
- 没有类型系统约束，跨组件传递 action 容易失控。

### a2novel 对前端的间接启发

a2novel 本身是飞书通道适配，不是 Web 前端项目，但它提供了 pi-agent 集成边界：

- 通道层只负责消息接收、session、聊天记录和命令工具。
- 真正回复通过本地 `pi` CLI 和 pi-agents 执行。
- 每个飞书会话映射到独立 Pi session 目录。
- 支持长连接事件接收和 dry-run。

对 agent-2-ui 的启发：

- Web UI 可以被视为另一种 channel adapter。
- UI session 与 agent runtime session 需要明确映射。
- 长连接或事件流是正常形态，不是附加功能。
- dry-run / mock 模式值得保留，用于前端独立开发。

## 2. React 生态

### React 官方基线

React 官方文档建议新项目使用框架；如果要自建，则从 Vite、Parcel、Rsbuild 等构建工具开始。React Router、Next.js 等都属于推荐路径。React 官方也强调 Hooks 是函数组件的状态、副作用和上下文基础，`useEffect` 用于同步外部系统。来源：React 新项目文档、Hooks 文档、`useEffect` 文档。  

对本项目的判断：

- 我们需要大量客户端交互：步骤导航、标注画布、版本切换、工具进度、局部状态。
- 首版不需要 SEO，也不需要公开内容页面。
- agent 事件和业务状态主要来自后端 API/SSE。

因此首选应是 React SPA + Vite，而不是一开始引入重服务端的全栈框架。

### Vite

Vite 官方支持 `react` 和 `react-ts` 模板，也适合作为自建 React 应用的起点。Tailwind 官方也把 Vite 插件作为与 React Router、Nuxt、Solid 等框架集成的推荐路径之一。来源：Vite 官方 Getting Started、Tailwind with Vite 文档。

适合本项目的原因：

- 启动快，适合原型和设计系统迭代。
- 部署形态简单，可先做静态前端 + API 后端。
- 不强制服务端渲染心智，便于聚焦 agent workflow UI。

### Next.js

Next.js App Router 是 React 全栈框架，支持文件路由、Server Components、Suspense、Server Functions 等。Next 文档说明 App Router 使用 React 最新特性，Server Components 在服务端渲染为 RSC payload，再与客户端组件一起工作。

适合场景：

- 需要 SSR、SEO、全栈 API route、服务端数据预取。
- 需要把大部分页面数据在服务端加载。
- 需要统一部署到 Next/Vercel 风格平台。

对本项目的风险：

- agent workflow UI 高度交互，很多区域必须是 client components。
- RSC 缓存、服务端/客户端边界会增加初期复杂度。
- 如果后端已经是独立服务，Next 的全栈能力第一阶段价值有限。

结论：Next 可作为后续产品化选项，不建议作为 agent-2-ui 设计验证的首选。

### React Router

React Router 当前有多种模式。官方文档描述 Data Mode 能把 route 配置移出 React render，并加入 loader、action、pending state、`useFetcher` 等数据能力；Framework Mode 再通过 Vite plugin 提供完整框架体验。

适合本项目：

- SPA 多页面或多 workspace 路由。
- Session URL、workflow step URL、artifact detail URL。
- 后续需要 route-level loader/action 时再升级到 Data/Framework Mode。

初版建议：

- 使用 React Router 的 SPA/Data Mode。
- URL 结构建议：`/sessions/:sessionId/steps/:stepId`、`/sessions/:sessionId/artifacts/:kind/:versionId`。

### Server State：TanStack Query

TanStack Query 官方定位是 web 应用的 server-state 获取、缓存、同步和更新库。

适合本项目：

- session 列表和详情。
- artifact 版本列表。
- annotation、message、job 状态。
- mutation 后自动失效和刷新。
- 后端不可用或网络重试策略。

建议：

- 后端资源统一走 TanStack Query。
- 本地 UI 控制状态不要塞进 Query cache。

### Client State

React 官方状态文档强调组件状态和状态提升。结合本项目复杂度，建议分层：

- 组件局部状态：输入框草稿、hover、临时展开。
- URL 状态：当前 session、step、artifact detail。
- Server state：TanStack Query。
- App/client state：Zustand 或 React Context，用于侧栏展开、agent panel、当前 canvas 工具、临时 run 视图。

Zustand 适合轻量全局状态，但不要拿它替代 server state。

### UI 和样式

推荐组合：

```text
Tailwind CSS
  + Radix UI primitives
  + shadcn/ui style/code distribution
  + lucide-react icons
```

理由：

- Tailwind 官方说明它通过扫描模板和组件 class 生成静态 CSS，零运行时，适合快速构建设计系统。
- Radix 是低层、可定制、注重可访问性的 React primitive 库。
- shadcn/ui 官方定位不是传统 npm 组件库，而是“构建你自己的组件库”的 open code/code distribution 模式；这与 agent 生成和修改组件代码的需求高度一致。

注意：

- shadcn/ui 组件进入项目后就是本项目代码，需要自己维护。
- 不要把 shadcn 当成无需设计判断的现成产品 UI。
- 对 agent workflow UI，应优先构建业务组件：WorkflowShell、ArtifactPanel、ToolTimeline、ReviewGate、AnnotationCanvas。

### 动效

Motion for React 可用于局部动效，但 agent-2-ui 的核心不是炫动效：

- 工具进度、状态切换、面板展开可以使用轻量动效。
- 不应用动效掩盖长任务状态。
- 生成过程要显示可读的事件和阶段。

## 3. A2UI / Agent UI 设计

### AG-UI 协议

AG-UI 官方定义为开放、轻量、事件驱动的 Agent-User Interaction Protocol，用于标准化 AI agents 与用户界面应用之间的连接。它关注 agent state、UI intents、user interactions 在 agent runtime 与前端之间的流动。

关键概念：

- 事件驱动。
- 双向连接。
- 文本消息、工具调用、状态更新、UI 事件都应是结构化流。
- 支持 SSE、WebSocket、webhook 等传输。
- 与 MCP、A2A 互补：MCP 给 agent 工具，A2A 让 agent 互通，AG-UI 把 agent 接入用户界面。

对 pi2ui 的直接价值：

- 我们已有 A2V 的 tool execution events、SSE、messages、workflow state 设计。
- 可以对齐 AG-UI 的事件类型，而不是发明完全私有协议。
- 初版不必完整实现 AG-UI，但 event schema 应保留映射空间。

### AG-UI Messages 和 Activity Messages

AG-UI 文档把消息定义为 vendor-neutral 结构，同时支持 tool messages、developer messages、reasoning messages。尤其重要的是 activity messages：它们是 frontend-only 的结构化 UI 消息，用于进度、状态或自定义视觉元素，不发送给模型。

这与本项目的需求高度一致：

- “读取当前任务信息”
- “读取用户标注”
- “正在生成新首帧”
- “保存新版本”

这些不应该都是 assistant 文本消息，而应该是 activity/tool events。

### AG-UI Events

AG-UI 事件文档描述了：

- 文本消息的 start/content/end 模式。
- tool call 生命周期。
- state snapshot / delta 模式。
- raw event 用于外部系统事件兼容。

对 pi2ui 的建议：

- 后端先输出自有 `AgentRunEvent`，字段设计接近 AG-UI。
- 支持 `STATE_SNAPSHOT` 和 `STATE_DELTA` 的概念，用于 session/workflow/job 局部更新。
- 工具进度使用 start/update/end/error 生命周期。

### CopilotKit

CopilotKit 官方定位为 agent 前端栈，React 前端、应用服务 runtime 和 agent backend 通过 AG-UI 连接。其 generative UI 文档强调 agent 可以决定屏幕上显示什么：渲染既有 React 组件、从组件目录组合 layout，或嵌入 MCP server 提供的 sandboxed UI。

对本项目的参考：

- 可作为 AG-UI/agent frontend 的实现参考。
- 它的 shared state 和 generative UI 思路适合后续阶段。
- 第一阶段仍建议保持自有工作流 UI，不要过早把核心控制权交给通用 copilot 框架。

### assistant-ui

assistant-ui 官方定位是 React AI chat UI，提供 chat components、runtime、adapters、tools、transport 等能力，并支持 Vercel AI SDK、LangGraph、LangChain 等 runtime。

适合场景：

- ChatGPT-style 对话体验。
- 嵌入式 copilot 面板。
- 快速实现消息流、tool UI、线程。

对本项目的判断：

- 它适合做 `AIAssistantPanel` 的升级来源。
- 不适合作为整个 workflow UI 的唯一架构。

### Vercel AI SDK UI

AI SDK UI 的 `useChat` 管理聊天状态、流式消息和 UI 自动更新；文档也支持 tool invocation parts、sources、reasoning 等 UI parts。

适合场景：

- 快速实现流式聊天。
- Next/React 项目中接入模型响应。
- 简单 tool call UI。

对本项目的判断：

- 可参考其 message parts 设计。
- 但 pi-agent 的核心是业务状态、工具链和审核，不只是模型 token streaming。

## 推荐前端技术路线

### MVP 推荐

```text
React + TypeScript
Vite
React Router
TanStack Query
Zustand 或 Context
Tailwind CSS
Radix UI + shadcn/ui
lucide-react
Canvas API
EventSource(SSE) + fetch
```

原因：

- 与 A2V 当前 SPA/工作流原型最接近。
- 保持前后端分离，方便接独立 pi-agent 后端。
- 支持复杂客户端交互和长任务进度。
- 组件代码开放，适合 agent 生成和修改。

### 暂不首选

```text
Next.js App Router
```

不是否定 Next，而是当前阶段不需要 SSR/RSC 的复杂度。等需要公开站点、SEO、统一全栈部署或 server component 级别性能优化时再评估。

### 未来可选

```text
AG-UI compatible event layer
assistant-ui for chat panel
CopilotKit for generative UI / shared state experiments
```

这些应作为协议和交互能力补充，而不是替代业务 workflow。

## pi2ui 前端模块草案

```text
src/
  app/
    router.tsx
    providers.tsx
  api/
    client.ts
    queries.ts
    events.ts
  models/
    session.ts
    workflow.ts
    artifact.ts
    agent-run.ts
  components/
    workflow/
      WorkflowShell.tsx
      StepNavigator.tsx
      ReviewGate.tsx
    artifacts/
      ArtifactVersionPanel.tsx
      ArtifactPreview.tsx
      ArtifactSelector.tsx
    agent/
      AgentPanel.tsx
      AgentRunTimeline.tsx
      ToolCallCard.tsx
      ActivityMessage.tsx
    annotations/
      AnnotationCanvas.tsx
      MaskPreview.tsx
    jobs/
      JobMonitor.tsx
      JobEventList.tsx
    layout/
      SessionSidebar.tsx
      AppHeader.tsx
  stores/
    ui-store.ts
  styles/
    globals.css
```

## 数据流草案

```text
用户操作 UI
  -> mutation / local UI state
  -> 后端创建 AgentRun 或业务资源
  -> SSE 推送 AgentRunEvent
  -> TanStack Query 更新 server cache
  -> Zustand/Context 更新 UI-only 状态
  -> 组件渲染 workflow、artifact、tool timeline、messages
```

## 事件 schema 草案

```ts
type AgentRunEvent =
  | {
      type: "run_started";
      runId: string;
      sessionId: string;
      stepId?: string;
      at: string;
    }
  | {
      type: "tool_started" | "tool_updated" | "tool_succeeded" | "tool_failed";
      runId: string;
      toolName: string;
      label: string;
      status: "running" | "succeeded" | "failed";
      data?: unknown;
      at: string;
    }
  | {
      type: "state_snapshot" | "state_delta";
      sessionId: string;
      path: string;
      value: unknown;
      at: string;
    }
  | {
      type: "artifact_created" | "artifact_updated";
      sessionId: string;
      artifactId: string;
      kind: string;
      version?: number;
      at: string;
    }
  | {
      type: "message_delta" | "message_completed";
      sessionId: string;
      messageId: string;
      role: "assistant" | "user" | "activity" | "tool";
      content: unknown;
      at: string;
    };
```

## 设计结论

- pi-agent 生态现有前端已经证明“workflow + artifact + annotation + review + job”是核心，不是纯 chat。
- React 生态中最合适的第一阶段组合是 Vite SPA，而不是 Next App Router。
- A2UI/AG-UI 的价值在事件协议和状态同步，不在替代业务 UI。
- 本项目应先做一套可解释、可审查、可版本化的 agent workflow UI，再逐步兼容 AG-UI。

## 外部资料

- React：Start a New React Project, Hooks, useEffect, Managing State  
  https://react.dev/learn/start-a-new-react-project  
  https://react.dev/reference/react/hooks  
  https://react.dev/reference/react/useEffect  
  https://react.dev/learn/managing-state
- Vite：Getting Started  
  https://vite.dev/guide/
- Next.js：App Router, Server and Client Components  
  https://nextjs.org/docs/app  
  https://nextjs.org/docs/app/building-your-application/rendering/server-components
- React Router：Picking a Mode  
  https://reactrouter.com/start/modes
- TanStack Query：Overview  
  https://tanstack.com/query/docs/docs
- Tailwind CSS：Vite installation  
  https://tailwindcss.com/docs/installation/using-vite
- Radix UI：Primitives docs  
  https://www.radix-ui.com/primitives/docs
- shadcn/ui：Introduction  
  https://ui.shadcn.com/docs
- AI SDK UI：useChat  
  https://ai-sdk.dev/docs/api-reference/use-chat
- assistant-ui：Docs and Architecture  
  https://www.assistant-ui.com/docs  
  https://www.assistant-ui.com/docs/architecture
- CopilotKit：Docs, Architecture, Generative UI  
  https://docs.copilotkit.ai/  
  https://docs.copilotkit.ai/learn/architecture  
  https://docs.copilotkit.ai/concepts/generative-ui-overview
- AG-UI：Overview, Messages, Events, Architecture  
  https://docs.ag-ui.com/  
  https://docs.ag-ui.com/concepts/messages  
  https://docs.ag-ui.com/concepts/events  
  https://docs.ag-ui.com/concepts/architecture
