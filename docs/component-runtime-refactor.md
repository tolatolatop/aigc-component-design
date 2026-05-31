# AIGC 组件运行时重构草案

第一版重构目标是在不改变现有交互核心的前提下，把示例页面拆成可组合的组件能力。

## 模块边界

- `src/aigcUri.ts`
  - 负责 `aigc://` URI 解析。
  - 支持 session-first 路径、版本资源、schema 资源和 subresource 拼接。
  - 后续可继续扩展短引用展开、fragment 区域解析、URI 合法性诊断。

- `src/resourceRegistry.ts`
  - 负责资源注册、探测和句柄生成。
  - 输入可以来自静态数据、远端 API、流式事件或本地缓存。
  - 输出 `AigcResourceHandle`，包含 artifact、版本列表、能力列表、默认视图和 subresource URI。

- `src/cardContainer.ts`
  - 负责卡片容器的渲染策略。
  - 当前包含 slide 类型、能力过滤、默认页定位和无感知展示页判断。
  - React 组件仍保留在 `App.tsx`，下一步可整体迁移成 `AigcCardContainer`。

## 当前资源句柄

`AigcResourceHandle` 是前端组件的高层输入：

```ts
type AigcResourceHandle = {
  id: string;
  uri: string;
  artifact: Artifact;
  probe: ResourceProbe;
  versions: ArtifactVersionSummary[];
  defaultVersionId: string | null;
  selectVersion: (versionId: string | null) => ArtifactVersionSummary | undefined;
  subresourceUri: (subresource: string, version?: ArtifactVersionSummary) => string;
};
```

组件只需要依赖 handle，不需要知道资源来自哪里。

## 能力探测

当前能力包括：

- `content`
- `progress`
- `versions`
- `validation`
- `repair`
- `cost`
- `error`
- `review`
- `provenance`
- `preview`

卡片容器通过能力列表决定展示哪些 slide。例如结构化文本才展示格式修复，图片和结构化文本才展示放大预览。

## 后续方向

- 把 `App.tsx` 中的 React 组件移动到 `src/components/AigcCardContainer.tsx`。
- 将 `Artifact` 拆成更通用的 `AigcArtifactResource`。
- 让 `ResourceRegistry` 支持异步 resolver 和资源状态订阅。
- 为 URI parser 增加单元测试。
