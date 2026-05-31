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
  - 不再依赖 demo 数据，调用方通过构造参数传入资源和版本索引。

- `src/resourceTypes.ts`
  - 定义通用资源模型 `AigcArtifactResource`、`AigcArtifactVersion`、成本、校验和溯源结构。
  - `src/data.ts` 仅作为 demo 数据源保留。

- `src/cardContainer.ts`
  - 负责卡片容器的渲染策略。
  - 当前包含 slide 类型、能力过滤、默认页定位和无感知展示页判断。

- `src/components/AigcCardContainer.tsx`
  - 负责单个 AIGC 资源卡片容器渲染。
  - 输入是 `AigcResourceHandle`，内部按能力探测结果生成内容、进度、版本、校验、修复、成本、错误、审核和溯源页。

- `src/components/AigcResourceGallery.tsx`
  - 负责批量渲染资源卡片列表。
  - 输入是 `AigcResourceHandle[]`，不关心资源来自静态数据、远端 API 还是缓存。

- `src/aigc-react.ts`
  - 作为 React 组件与资源运行时的统一导出入口。

## 当前资源句柄

`AigcResourceHandle` 是前端组件的高层输入：

```ts
type AigcResourceHandle = {
  id: string;
  uri: string;
  artifact: AigcArtifactResource;
  probe: ResourceProbe;
  versions: AigcArtifactVersion[];
  defaultVersionId: string | null;
  selectVersion: (versionId: string | null) => AigcArtifactVersion | undefined;
  subresourceUri: (subresource: string, version?: AigcArtifactVersion) => string;
};
```

组件只需要依赖 handle，不需要知道资源来自哪里。

## React 使用方式

最小使用方式：

```tsx
import { AigcCardContainer, AigcResourceRegistry } from "./aigc-react";

const registry = new AigcResourceRegistry(resources, {
  versionsByResourceKey,
  defaultVersionIdByResourceKey,
});
const handle = registry.resolve("aigc://sessions/s_123/versions/text/script/confirmed");

export function Page() {
  return handle ? <AigcCardContainer handle={handle} /> : null;
}
```

批量渲染：

```tsx
import { AigcResourceGallery, AigcResourceRegistry } from "./aigc-react";

const registry = new AigcResourceRegistry(resources, {
  versionsByResourceKey,
});

export function Page() {
  return <AigcResourceGallery handles={registry.listHandles()} />;
}
```

覆盖单个 slide 的渲染：

```tsx
<AigcCardContainer
  handle={handle}
  renderers={{
    Error: ({ subresourceUri }) => (
      <button data-uri={subresourceUri("errors")}>重新生成</button>
    ),
  }}
/>
```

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

- 让 `ResourceRegistry` 支持异步 resolver 和资源状态订阅。
- 将默认 slide 页面继续细分成可单独导入的基础 Feature 组件。
