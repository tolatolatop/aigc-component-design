import { useEffect, useRef, useState } from "react";
import JsonView from "@uiw/react-json-view";
import {
  AlertTriangle,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Coins,
  FileJson,
  GitBranch,
  History,
  Image,
  Maximize2,
  MessageSquareText,
  Radio,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Volume2,
} from "lucide-react";
import { artifacts, run, textVersions, type Artifact, type ArtifactVersionSummary } from "./data";

type Tone = "neutral" | "ok" | "warn" | "danger" | "run";

type PreviewPayload = {
  artifact: Artifact;
};

const LONG_PRESS_MS = 650;

function Pill({ children, tone = "neutral" }: { children: string; tone?: Tone }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}

function ArtifactContentPage({
  artifact,
  selectedVersion,
  onPreview,
}: {
  artifact: Artifact;
  selectedVersion: ArtifactVersionSummary;
  onPreview?: (payload: PreviewPayload) => void;
}) {
  if (artifact.status === "partial") {
    return (
      <div className="empty-content-page">
        <Pill tone="run">partial</Pill>
        <p>内容还在生成中。可以切换到进度页查看当前阶段，完成后这里会直接显示结果。</p>
      </div>
    );
  }

  return (
    <>
      <div className={`media-tile ${artifact.kind}`}>
        {(artifact.kind === "structured" || artifact.kind === "image") && (
          <button aria-label="放大预览" className="preview-button" onClick={() => onPreview?.({ artifact })} type="button">
            <Maximize2 size={15} />
          </button>
        )}
        {artifact.kind === "structured" && <StructuredJsonPreview value={selectedVersion.preview ?? artifact.preview} />}
        {artifact.kind === "image" && <img alt={artifact.title} src={artifact.preview} />}
        {artifact.kind !== "structured" && artifact.kind !== "image" && <span>{selectedVersion.preview ?? artifact.preview}</span>}
      </div>
    </>
  );
}

function StructuredJsonPreview({ value }: { value: string }) {
  let parsed: object;
  try {
    parsed = JSON.parse(value) as object;
  } catch {
    return <pre>{value}</pre>;
  }

  return (
    <div className="json-preview">
      <JsonView
        value={parsed}
        collapsed={1}
        displayDataTypes={false}
        enableClipboard={false}
        shortenTextAfterLength={42}
        style={{
          "--w-rjv-background-color": "transparent",
          "--w-rjv-font-family": "SFMono-Regular, Consolas, Liberation Mono, monospace",
          fontSize: "12px",
        } as React.CSSProperties}
      />
    </div>
  );
}

function ArtifactProgressPage({ artifact }: { artifact: Artifact }) {
  const isPartial = artifact.status === "partial";
  const [confirmStop, setConfirmStop] = useState(false);
  const phase = isPartial ? "generating" : "ready";
  const percent = isPartial ? 46 : 100;

  return (
    <div className="artifact-progress-page">
      <div className="progress-summary">
        <div>
          <Pill tone={isPartial ? "run" : "ok"}>{phase}</Pill>
          <strong>{percent}%</strong>
        </div>
        <div className="progress-track" aria-label={`当前进度 ${percent}%`}>
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>
      <button className="secondary-button stop-button" disabled={!isPartial} onClick={() => setConfirmStop(true)} type="button">
        停止生成
      </button>
      {confirmStop && (
        <ConfirmDialog
          message="确定要停止当前生成任务吗？停止后需要重新发起生成。"
          onCancel={() => setConfirmStop(false)}
          onConfirm={() => setConfirmStop(false)}
        />
      )}
    </div>
  );
}

function ConfirmDialog({ message, onCancel, onConfirm }: { message: string; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="confirm-overlay" role="dialog" aria-modal="true" aria-label="确认停止">
      <button className="confirm-backdrop" onClick={onCancel} type="button" aria-label="取消" />
      <div className="confirm-box">
        <strong>确认停止</strong>
        <p>{message}</p>
        <div className="button-row">
          <button className="secondary-button" onClick={onCancel} type="button">取消</button>
          <button className="danger-button" onClick={onConfirm} type="button">停止</button>
        </div>
      </div>
    </div>
  );
}

function VersionUriNote({ uri }: { uri: string }) {
  return <span className="sr-only">{uri}</span>;
}

function ValidationContent({ uri }: { uri: string }) {
  const artifact = artifacts[1];
  return (
    <>
      <VersionUriNote uri={`${uri}/validation`} />
      {artifact.validation.map((item) => (
        <div className={`check-row ${item.level}`} key={item.label}>
          {item.level === "ok" ? <BadgeCheck size={16} /> : <AlertTriangle size={16} />}
          <div>
            <strong>{item.label}</strong>
            <span>{item.message}</span>
          </div>
        </div>
      ))}
    </>
  );
}

function RepairContent({ uri }: { uri: string }) {
  return (
    <>
      <VersionUriNote uri={`${uri}/repair`} />
      <div className="repair-alert">
        <Pill tone="warn">schema mismatch</Pill>
        <span>parsed value 失败，当前输出需要按 schema 修复。</span>
      </div>
      <textarea
        aria-label="修复 prompt"
        className="retry-input"
        defaultValue="保留 raw text 的语义，只修复 JSON 结构，使输出满足 schema，不要添加解释性文字。"
      />
      <div className="button-row">
        <button className="primary-button" type="button">修复</button>
      </div>
    </>
  );
}

function CostContent({ uri }: { uri: string }) {
  return (
    <>
      <VersionUriNote uri={`${uri}/cost`} />
      <div className="cost-grid">
        <Metric label="Token" value={`${run.cost.usedTokens}`} />
        <Metric label="费用" value={`${run.cost.usedCents} 分`} />
        <Metric label="耗时" value={`${run.cost.elapsedSeconds}s`} />
      </div>
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="tiny-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ErrorContent({ uri }: { uri: string }) {
  return (
    <>
      <VersionUriNote uri={`${uri}/errors`} />
      <Pill tone="danger">format_invalid</Pill>
      <textarea
        aria-label="重试输入"
        className="retry-input"
        defaultValue="错误组件需要给出下一步动作，而不是只展示报错文本。"
      />
      <div className="button-row">
        <button className="primary-button" type="button">重试</button>
      </div>
    </>
  );
}

function ReviewContent({ uri }: { uri: string }) {
  return (
    <>
      <VersionUriNote uri={`${uri}/review`} />
      <p>active 可用于预览，confirmed 才能进入高成本下游任务。</p>
      <div className="button-row">
        <button className="secondary-button" type="button">退回</button>
        <button className="primary-button" type="button">确认版本</button>
      </div>
    </>
  );
}

function ProvenanceContent({ uri }: { uri: string }) {
  return (
    <>
      <VersionUriNote uri={`${uri}/provenance`} />
      <div className="kv-list">
        <span>source run</span>
        <strong>r_456</strong>
        <span>prompt</span>
        <strong>input/prompt</strong>
        <span>reference</span>
        <strong>@image:firstframe:active</strong>
      </div>
    </>
  );
}

function DependencyContent({ uri }: { uri: string }) {
  return (
    <>
      <VersionUriNote uri={`${uri}/invalidation`} />
      <div className="drift-alert">
        <Pill tone="warn">stale</Pill>
        <span>引用的上游版本已变化，当前内容需要重新确认。</span>
      </div>
      <div className="drift-list">
        <div>
          <span>变更来源</span>
          <strong>prompt/context v4 {"->"} v5</strong>
        </div>
        <div>
          <span>影响范围</span>
          <strong>summary, chart.data, repair prompt</strong>
        </div>
        <div>
          <span>建议动作</span>
          <strong>重新校验后再确认版本</strong>
        </div>
      </div>
      <div className="button-row">
        <button className="secondary-button" type="button">沿用当前</button>
        <button className="primary-button" type="button">重新校验</button>
      </div>
    </>
  );
}

function VersionsContent({
  artifact,
  selectedId,
  onSelect,
  onOpenContent,
}: {
  artifact: Artifact;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenContent: () => void;
}) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const copiedTimer = useRef<number | undefined>(undefined);
  const versions = versionOptionsForArtifact(artifact);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const pressTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!listRef.current || artifact.kind !== "text") return;
    const selected = listRef.current.querySelector<HTMLButtonElement>(".version-list-row.selected");
    selected?.scrollIntoView({ block: "center" });
  }, [artifact.kind]);

  async function copyUri(uri: string, id: string) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(uri);
    } else {
      const input = document.createElement("textarea");
      input.value = uri;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }
    setCopiedId(id);
    window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopiedId(null), 1200);
  }

  function startPress(uri: string, id: string) {
    window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      void copyUri(uri, id);
    }, LONG_PRESS_MS);
  }

  function endPress() {
    window.clearTimeout(pressTimer.current);
  }

  return (
    <div className="version-panel">
      <div className="version-list-card" aria-label="版本选择列表" ref={listRef}>
        {versions.map((version) => (
          <button
            className={`version-list-row ${selectedId === version.id ? "selected" : ""}`}
            key={version.id}
            onClick={() => onSelect(version.id)}
            onContextMenu={(event) => event.preventDefault()}
            onDoubleClick={() => copyUri(version.uri, version.id)}
            onPointerCancel={endPress}
            onPointerDown={() => startPress(version.uri, version.id)}
            onPointerLeave={endPress}
            onPointerUp={endPress}
            type="button"
          >
            <div>
              <strong>{version.promptPhrase}</strong>
              <span>{version.createdAt} · v{version.version} · {version.state}</span>
            </div>
            {copiedId === version.id && <em>已复制</em>}
          </button>
        ))}
      </div>
      <button className="version-content-jump" type="button" onClick={onOpenContent}>
        返回
      </button>
    </div>
  );
}

function versionOptionsForArtifact(artifact: Artifact): ArtifactVersionSummary[] {
  if (artifact.kind === "text") return textVersions;
  return [
    {
      id: `${artifact.id}_v${artifact.version}`,
      version: artifact.version,
      promptPhrase: artifact.summary,
      uri: artifact.uri,
      state: artifact.status === "confirmed" ? "confirmed" : artifact.status === "partial" ? "active" : "latest",
      createdAt: "now",
      preview: artifact.preview,
    },
  ];
}

function buildSlides(
  artifact: Artifact,
  selectedVersion: ArtifactVersionSummary,
  onSelectVersion: (id: string) => void,
  onOpenContent: () => void,
  onPreview?: (payload: PreviewPayload) => void,
) {
  const mediaIcon = {
    text: MessageSquareText,
    structured: FileJson,
    image: Image,
    video: Radio,
    audio: Volume2,
  }[artifact.kind];
  return [
    {
      type: "Content",
      title: "内容",
      icon: mediaIcon,
      tone: "neutral" as Tone,
      content: <ArtifactContentPage artifact={artifact} selectedVersion={selectedVersion} onPreview={onPreview} />,
    },
    { type: "Progress", title: "进度", icon: Radio, tone: "run" as Tone, content: <ArtifactProgressPage artifact={artifact} /> },
    {
      type: "Versions",
      title: "版本",
      icon: FileJson,
      tone: "neutral" as Tone,
      content: <VersionsContent artifact={artifact} selectedId={selectedVersion.id} onSelect={onSelectVersion} onOpenContent={onOpenContent} />,
    },
    { type: "Validation", title: "校验", icon: BadgeCheck, tone: "ok" as Tone, content: <ValidationContent uri={selectedVersion.uri} /> },
    { type: "Repair", title: "格式修复", icon: FileJson, tone: "warn" as Tone, content: <RepairContent uri={selectedVersion.uri} /> },
    { type: "Cost", title: "成本", icon: Coins, tone: "neutral" as Tone, content: <CostContent uri={selectedVersion.uri} /> },
    { type: "Error", title: "错误与重试", icon: AlertTriangle, tone: "danger" as Tone, content: <ErrorContent uri={selectedVersion.uri} /> },
    { type: "Review", title: "人工审核", icon: ShieldCheck, tone: "ok" as Tone, content: <ReviewContent uri={selectedVersion.uri} /> },
    { type: "Provenance", title: "溯源", icon: GitBranch, tone: "neutral" as Tone, content: <ProvenanceContent uri={selectedVersion.uri} /> },
  ];
}

function SlidingContentDockCard({ artifact }: { artifact: Artifact }) {
  const dockRef = useRef<HTMLElement | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState(artifact.status === "partial" ? 1 : 0);
  const [preview, setPreview] = useState<PreviewPayload | null>(null);
  const versionOptions = versionOptionsForArtifact(artifact);
  const initialVersionId = artifact.kind === "text" ? (versionOptions[4]?.id ?? versionOptions[0]?.id ?? null) : (versionOptions[0]?.id ?? null);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(initialVersionId);
  const selectedVersion = versionOptions.find((version) => version.id === selectedVersionId) ?? versionOptions[0];
  const metadataSlides = buildSlides(artifact, selectedVersion, setSelectedVersionId, () => setIndex(0), setPreview);
  const current = metadataSlides[index];
  const CurrentIcon = current.icon;
  const showSlideTitle = current.type !== "Content" && current.type !== "Progress";

  function go(delta: number) {
    setIndex((value) => (value + delta + metadataSlides.length) % metadataSlides.length);
  }

  function handleDockBlur(event: React.FocusEvent<HTMLElement>) {
    if (!expanded) return;
    const nextTarget = event.relatedTarget;
    if (nextTarget instanceof Node && dockRef.current?.contains(nextTarget)) return;
    setExpanded(false);
  }

  return (
    <article
      className={`base-card metadata-dock ${expanded ? "expanded" : ""} ${!expanded && !showSlideTitle ? "bare-view" : ""} ${current.tone}`}
      onBlur={handleDockBlur}
      ref={dockRef}
    >
      <header className="metadata-header">
        <div className="metadata-actions">
          <button
            aria-label={expanded ? "返回切换卡片" : "打开滑动窗口"}
            className="icon-toggle"
            onClick={() => setExpanded((value) => !value)}
            type="button"
          >
            {expanded ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
          </button>
        </div>
      </header>

      {!expanded ? (
        <div className={`collapsed-slide-card ${!showSlideTitle ? "bare" : ""}`}>
          {showSlideTitle && (
            <div className="slide-title">
              <CurrentIcon size={18} />
              <strong>{current.title}</strong>
            </div>
          )}
          <div className="slide-content">{current.content}</div>
        </div>
      ) : (
        <div className="metadata-slider">
          <button className="slide-nav left" onClick={() => go(-1)} type="button" aria-label="上一张">
            <ChevronLeft size={20} />
          </button>
          <section className="metadata-slide" key={`${artifact.id}-${current.type}`}>
            {showSlideTitle && (
              <div className="slide-title">
                <CurrentIcon size={18} />
                <strong>{current.title}</strong>
              </div>
            )}
            <div className="slide-content">{current.content}</div>
          </section>
          <button className="slide-nav right" onClick={() => go(1)} type="button" aria-label="下一张">
            <ChevronRight size={20} />
          </button>
          <div className="slide-dots">
            {metadataSlides.map((slide, slideIndex) => (
              <button
                aria-label={`切换到 ${slide.type}`}
                className={slideIndex === index ? "active" : ""}
                key={slide.type}
                onClick={() => setIndex(slideIndex)}
                type="button"
              />
            ))}
          </div>
        </div>
      )}
      {preview && <PreviewOverlay payload={preview} onClose={() => setPreview(null)} />}
    </article>
  );
}

function PreviewOverlay({ payload, onClose }: { payload: PreviewPayload; onClose: () => void }) {
  const { artifact } = payload;
  return (
    <div className="preview-overlay" role="dialog" aria-modal="true" aria-label={`${artifact.title} 放大预览`}>
      <button className="overlay-backdrop" onClick={onClose} type="button" aria-label="关闭预览" />
      <div className="preview-modal">
        <header className="preview-modal-header">
          <div>
            <p className="eyebrow">{artifact.kind} preview</p>
            <h2>{artifact.title}</h2>
          </div>
          <button className="secondary-button" onClick={onClose} type="button">关闭</button>
        </header>
        <div className={`preview-modal-body ${artifact.kind}`}>
          {artifact.kind === "structured" && <StructuredJsonPreview value={artifact.preview} />}
          {artifact.kind === "image" && <img alt={artifact.title} src={artifact.preview} />}
          {artifact.kind !== "structured" && artifact.kind !== "image" && <span>{artifact.preview}</span>}
        </div>
      </div>
    </div>
  );
}

export function App() {
  const containerArtifacts = [artifacts[0], artifacts[1], artifacts[2], artifacts[3], artifacts[4]];
  return (
    <main>
      <header className="gallery-hero">
        <p className="eyebrow">AIGC React Components</p>
        <h1>滑动卡片容器</h1>
        <p>仅展示卡片容器：文本、结构化文本、图片、视频、音频。每个容器都包含内容、进度、版本、校验、修复、成本、错误、审核、溯源和依赖页。</p>
      </header>

      <section className="component-grid">
        {containerArtifacts.map((artifact) => (
          <SlidingContentDockCard artifact={artifact} key={artifact.id} />
        ))}
      </section>
    </main>
  );
}
