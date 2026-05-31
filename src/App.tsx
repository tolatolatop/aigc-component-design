import { AigcResourceGallery } from "./aigc-react";
import { aigcResourceRegistry } from "./demoResourceRegistry";

export function App() {
  const resourceHandles = aigcResourceRegistry.listHandles();

  return (
    <main>
      <header className="gallery-hero">
        <p className="eyebrow">AIGC React Components</p>
        <h1>滑动卡片容器</h1>
        <p>仅展示卡片容器：文本、结构化文本、图片、视频、音频。每个容器都包含内容、进度、版本、校验、修复、成本、错误、审核和溯源页。</p>
      </header>

      <AigcResourceGallery handles={resourceHandles} />
    </main>
  );
}
