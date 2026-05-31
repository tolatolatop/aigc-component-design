import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import JsonView from "@uiw/react-json-view";
import {
  AlertTriangle,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Coins,
  FileJson,
  GitBranch,
  Image,
  Maximize2,
  MessageSquareText,
  Radio,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Volume2,
} from "lucide-react";
import { filterRenderableSlides, initialSlideIndex, isBareSlide, type CardSlide, type CardSlideType } from "../cardContainer";
import type { AigcResourceHandle } from "../resourceRegistry";
import type { AigcArtifactResource, AigcArtifactVersion } from "../resourceTypes";
import type { Tone } from "../uiTypes";

export type AigcCardContainerProps = {
  handle: AigcResourceHandle;
  className?: string;
  initialVersionId?: string | null;
  onVersionChange?: (version: AigcArtifactVersion) => void;
  renderers?: AigcCardSlideRenderers;
};

export type AigcCardRenderContext = {
  artifact: AigcArtifactResource;
  handle: AigcResourceHandle;
  selectedVersion: AigcArtifactVersion;
  selectedVersionId: string | null;
  onSelectVersion: (id: string) => void;
  onOpenContent: () => void;
  onPreview: (payload: AigcPreviewPayload) => void;
  subresourceUri: (subresource: string) => string;
};

export type AigcCardSlideRenderers = Partial<Record<CardSlideType, (context: AigcCardRenderContext) => ReactNode>>;

export type AigcPreviewPayload = {
  artifact: AigcArtifactResource;
  selectedVersion: AigcArtifactVersion;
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
  artifact: AigcArtifactResource;
  selectedVersion: AigcArtifactVersion;
  onPreview?: (payload: AigcPreviewPayload) => void;
}) {
  const { t } = useTranslation();

  if (artifact.status === "partial") {
    return (
      <div className="empty-content-page">
        <Pill tone="run">partial</Pill>
        <p>{t("card.partialMessage")}</p>
      </div>
    );
  }

  return (
    <div className={`media-tile ${artifact.kind}`}>
      {(artifact.kind === "structured" || artifact.kind === "image") && (
        <button aria-label={t("card.preview")} className="preview-button" onClick={() => onPreview?.({ artifact, selectedVersion })} type="button">
          <Maximize2 size={15} />
        </button>
      )}
      {artifact.kind === "structured" && <StructuredJsonPreview value={selectedVersion.preview ?? artifact.preview} />}
      {artifact.kind === "image" && <img alt={artifact.title} src={selectedVersion.preview ?? artifact.preview} />}
      {artifact.kind !== "structured" && artifact.kind !== "image" && <span>{selectedVersion.preview ?? artifact.preview}</span>}
    </div>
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

function ArtifactProgressPage({ artifact }: { artifact: AigcArtifactResource }) {
  const { t } = useTranslation();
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
        <div className="progress-track" aria-label={t("card.progressLabel", { percent })}>
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>
      <button className="secondary-button stop-button" disabled={!isPartial} onClick={() => setConfirmStop(true)} type="button">
        {t("card.stopGeneration")}
      </button>
      {confirmStop && (
        <ConfirmDialog
          message={t("card.stopMessage")}
          onCancel={() => setConfirmStop(false)}
          onConfirm={() => setConfirmStop(false)}
        />
      )}
    </div>
  );
}

function ConfirmDialog({ message, onCancel, onConfirm }: { message: string; onCancel: () => void; onConfirm: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="confirm-overlay" role="dialog" aria-modal="true" aria-label={t("card.stopTitle")}>
      <button className="confirm-backdrop" onClick={onCancel} type="button" aria-label={t("card.cancel")} />
      <div className="confirm-box">
        <strong>{t("card.stopTitle")}</strong>
        <p>{message}</p>
        <div className="button-row">
          <button className="secondary-button" onClick={onCancel} type="button">{t("card.cancel")}</button>
          <button className="danger-button" onClick={onConfirm} type="button">{t("card.stop")}</button>
        </div>
      </div>
    </div>
  );
}

function VersionUriNote({ uri }: { uri: string }) {
  return <span className="sr-only">{uri}</span>;
}

function ValidationContent({ artifact, uri }: { artifact: AigcArtifactResource; uri: string }) {
  return (
    <>
      <VersionUriNote uri={uri} />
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
  const { t } = useTranslation();

  return (
    <>
      <VersionUriNote uri={uri} />
      <div className="repair-alert">
        <Pill tone="warn">schema mismatch</Pill>
        <span>{t("card.repairAlert")}</span>
      </div>
      <textarea
        aria-label="repair prompt"
        className="retry-input"
        defaultValue={t("card.repairPrompt")}
      />
      <div className="button-row">
        <button className="primary-button" type="button">{t("card.repair")}</button>
      </div>
    </>
  );
}

function CostContent({ artifact, uri }: { artifact: AigcArtifactResource; uri: string }) {
  const { t } = useTranslation();
  const cost = artifact.cost ?? {
    usedTokens: 0,
    usedCents: 0,
    elapsedSeconds: 0,
  };

  return (
    <>
      <VersionUriNote uri={uri} />
      <div className="cost-grid">
        <Metric label={t("card.costTokens")} value={`${cost.usedTokens}`} />
        <Metric label={t("card.costAmount")} value={`${cost.usedCents} ${t("card.cents")}`} />
        <Metric label={t("card.costElapsed")} value={`${cost.elapsedSeconds}s`} />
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
  const { t } = useTranslation();

  return (
    <>
      <VersionUriNote uri={uri} />
      <Pill tone="danger">format_invalid</Pill>
      <textarea
        aria-label="retry input"
        className="retry-input"
        defaultValue={t("card.retryInput")}
      />
      <div className="button-row">
        <button className="primary-button" type="button">{t("card.retry")}</button>
      </div>
    </>
  );
}

function ReviewContent({ uri }: { uri: string }) {
  const { t } = useTranslation();

  return (
    <>
      <VersionUriNote uri={uri} />
      <p>{t("card.reviewText")}</p>
      <div className="button-row">
        <button className="secondary-button" type="button">{t("card.reject")}</button>
        <button className="primary-button" type="button">{t("card.confirmVersion")}</button>
      </div>
    </>
  );
}

function ProvenanceContent({ uri }: { uri: string }) {
  const { t } = useTranslation();

  return (
    <>
      <VersionUriNote uri={uri} />
      <div className="kv-list">
        <span>{t("card.sourceRun")}</span>
        <strong>r_456</strong>
        <span>{t("card.prompt")}</span>
        <strong>input/prompt</strong>
        <span>{t("card.reference")}</span>
        <strong>@image:firstframe:active</strong>
      </div>
    </>
  );
}

function VersionsContent({
  artifact,
  versions,
  selectedId,
  onSelect,
  onOpenContent,
}: {
  artifact: AigcArtifactResource;
  versions: AigcArtifactVersion[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenContent: () => void;
}) {
  const { t } = useTranslation();
  const listRef = useRef<HTMLDivElement | null>(null);
  const copiedTimer = useRef<number | undefined>(undefined);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const pressTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!listRef.current || artifact.kind !== "text") return;
    const selected = listRef.current.querySelector<HTMLButtonElement>(".version-list-row.selected");
    selected?.scrollIntoView({ block: "center" });
  }, [artifact.kind, selectedId]);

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
            {copiedId === version.id && <em>{t("card.copied")}</em>}
          </button>
        ))}
      </div>
      <button className="version-content-jump" type="button" onClick={onOpenContent}>
        {t("card.returnContent")}
      </button>
    </div>
  );
}

function buildSlides(
  handle: AigcResourceHandle,
  selectedVersion: AigcArtifactVersion,
  selectedVersionId: string | null,
  onSelectVersion: (id: string) => void,
  onOpenContent: () => void,
  translate: (key: string) => string,
  onPreview?: (payload: AigcPreviewPayload) => void,
  renderers?: AigcCardSlideRenderers,
) {
  const { artifact } = handle;
  const context: AigcCardRenderContext = {
    artifact,
    handle,
    selectedVersion,
    selectedVersionId,
    onSelectVersion,
    onOpenContent,
    onPreview: (payload) => onPreview?.(payload),
    subresourceUri: (subresource) => handle.subresourceUri(subresource, selectedVersion),
  };
  const mediaIcon = {
    text: MessageSquareText,
    structured: FileJson,
    image: Image,
    video: Radio,
    audio: Volume2,
  }[artifact.kind];
  const slides: CardSlide[] = [
    {
      type: "Content",
      title: translate("slides.Content"),
      icon: mediaIcon,
      tone: "neutral" as Tone,
      content: renderers?.Content?.(context) ?? <ArtifactContentPage artifact={artifact} selectedVersion={selectedVersion} onPreview={onPreview} />,
    },
    { type: "Progress", title: translate("slides.Progress"), icon: Radio, tone: "run" as Tone, content: renderers?.Progress?.(context) ?? <ArtifactProgressPage artifact={artifact} /> },
    {
      type: "Versions",
      title: translate("slides.Versions"),
      icon: FileJson,
      tone: "neutral" as Tone,
      content: renderers?.Versions?.(context) ?? <VersionsContent artifact={artifact} versions={handle.versions} selectedId={selectedVersion.id} onSelect={onSelectVersion} onOpenContent={onOpenContent} />,
    },
    { type: "Validation", title: translate("slides.Validation"), icon: BadgeCheck, tone: "ok" as Tone, content: renderers?.Validation?.(context) ?? <ValidationContent artifact={artifact} uri={context.subresourceUri("validation")} /> },
    { type: "Repair", title: translate("slides.Repair"), icon: FileJson, tone: "warn" as Tone, content: renderers?.Repair?.(context) ?? <RepairContent uri={context.subresourceUri("repair")} /> },
    { type: "Cost", title: translate("slides.Cost"), icon: Coins, tone: "neutral" as Tone, content: renderers?.Cost?.(context) ?? <CostContent artifact={artifact} uri={context.subresourceUri("cost")} /> },
    { type: "Error", title: translate("slides.Error"), icon: AlertTriangle, tone: "danger" as Tone, content: renderers?.Error?.(context) ?? <ErrorContent uri={context.subresourceUri("errors")} /> },
    { type: "Review", title: translate("slides.Review"), icon: ShieldCheck, tone: "ok" as Tone, content: renderers?.Review?.(context) ?? <ReviewContent uri={context.subresourceUri("review")} /> },
    { type: "Provenance", title: translate("slides.Provenance"), icon: GitBranch, tone: "neutral" as Tone, content: renderers?.Provenance?.(context) ?? <ProvenanceContent uri={context.subresourceUri("provenance")} /> },
  ];

  return filterRenderableSlides(slides, handle.probe.capabilities);
}

export function AigcCardContainer({ className = "", handle, initialVersionId, onVersionChange, renderers }: AigcCardContainerProps) {
  const { t } = useTranslation();
  const { artifact } = handle;
  const dockRef = useRef<HTMLElement | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState(initialSlideIndex(handle.probe));
  const [preview, setPreview] = useState<AigcPreviewPayload | null>(null);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(initialVersionId ?? handle.defaultVersionId);
  const selectedVersion = handle.selectVersion(selectedVersionId);
  const metadataSlides = selectedVersion ? buildSlides(handle, selectedVersion, selectedVersionId, selectVersion, () => setIndex(0), t, setPreview, renderers) : [];
  const current = metadataSlides[index];
  if (!current || !selectedVersion) return null;
  const CurrentIcon = current.icon;
  const showSlideTitle = !isBareSlide(current.type);

  function go(delta: number) {
    setIndex((value) => (value + delta + metadataSlides.length) % metadataSlides.length);
  }

  function selectVersion(id: string) {
    const next = handle.selectVersion(id);
    setSelectedVersionId(id);
    if (next) onVersionChange?.(next);
  }

  function handleDockBlur(event: React.FocusEvent<HTMLElement>) {
    if (!expanded) return;
    const nextTarget = event.relatedTarget;
    if (nextTarget instanceof Node && dockRef.current?.contains(nextTarget)) return;
    setExpanded(false);
  }

  return (
    <article
      className={`base-card metadata-dock ${expanded ? "expanded" : ""} ${!expanded && !showSlideTitle ? "bare-view" : ""} ${current.tone} ${className}`.trim()}
      onBlur={handleDockBlur}
      ref={dockRef}
    >
      <header className="metadata-header">
        <div className="metadata-actions">
          <button
            aria-label={expanded ? t("card.toggleClose") : t("card.toggleOpen")}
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
          <button className="slide-nav left" onClick={() => go(-1)} type="button" aria-label={t("card.previous")}>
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
          <button className="slide-nav right" onClick={() => go(1)} type="button" aria-label={t("card.next")}>
            <ChevronRight size={20} />
          </button>
          <div className="slide-dots">
            {metadataSlides.map((slide, slideIndex) => (
              <button
                aria-label={`${t("slides." + slide.type)}`}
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

function PreviewOverlay({ payload, onClose }: { payload: AigcPreviewPayload; onClose: () => void }) {
  const { t } = useTranslation();
  const { artifact, selectedVersion } = payload;
  const previewValue = selectedVersion.preview ?? artifact.preview;
  return (
    <div className="preview-overlay" role="dialog" aria-modal="true" aria-label={t("card.previewLabel", { title: artifact.title })}>
      <button className="overlay-backdrop" onClick={onClose} type="button" aria-label={t("card.closePreview")} />
      <div className="preview-modal">
        <header className="preview-modal-header">
          <div>
            <p className="eyebrow">{artifact.kind} preview</p>
            <h2>{artifact.title}</h2>
          </div>
          <button className="secondary-button" onClick={onClose} type="button">{t("card.close")}</button>
        </header>
        <div className={`preview-modal-body ${artifact.kind}`}>
          {artifact.kind === "structured" && <StructuredJsonPreview value={previewValue} />}
          {artifact.kind === "image" && <img alt={artifact.title} src={previewValue} />}
          {artifact.kind !== "structured" && artifact.kind !== "image" && <span>{previewValue}</span>}
        </div>
      </div>
    </div>
  );
}
