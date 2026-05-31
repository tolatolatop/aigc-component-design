import { artifacts, textVersions } from "./data";
import { getVersionResourceKey } from "./aigcUri";
import { AigcResourceRegistry } from "./resourceRegistry";
import type { SupportedLanguage } from "./i18n";
import type { AigcArtifactResource, AigcArtifactVersion } from "./resourceTypes";

const scriptResourceKey = getVersionResourceKey("aigc://sessions/s_123/versions/text/script/confirmed");

const englishArtifacts: Record<string, Partial<AigcArtifactResource>> = {
  script: {
    title: "Voiceover script",
    summary: "Confirmed text version used by downstream video and audio generation.",
    preview: "Press Houxi gently to relax your neck and shoulders, and give yourself a moment of care.",
    validation: [
      { level: "ok", label: "Length", message: "Within the short voiceover range." },
      { level: "ok", label: "Format", message: "No parameter syntax or abnormal symbols." },
    ],
    provenance: [
      { label: "source run", value: "aigc://sessions/s_123/runs/r_118" },
      { label: "model", value: "copy-polish / low temperature" },
    ],
  },
  "chart-config": {
    title: "Structured chart config",
    summary: "Raw text and parsed value coexist for chart and form rendering.",
    preview: JSON.stringify(
      {
        title: "AIGC task cost",
        series: [
          { name: "Tokens", value: 9260 },
          { name: "Cost(cents)", value: 41 },
          { name: "Elapsed(s)", value: 74 },
        ],
      },
      null,
      2,
    ),
    validation: [
      { level: "ok", label: "schema", message: "Passed chart-config/v1 validation." },
      { level: "warn", label: "Completeness", message: "Optional description is missing; rendering is unaffected." },
    ],
    provenance: [
      { label: "raw", value: "aigc://sessions/s_123/versions/structured/chart-config/v4/raw" },
      { label: "parsed", value: "aigc://sessions/s_123/versions/structured/chart-config/v4/parsed" },
      { label: "schema", value: "aigc://schemas/chart-config/v1" },
    ],
  },
  firstframe: {
    title: "First frame image",
    summary: "Active image version with candidates, comparison, and localized revision metadata.",
    validation: [
      { level: "ok", label: "Aspect", message: "9:16 portrait." },
      { level: "warn", label: "Consistency", message: "Hand position should be manually checked for occlusion." },
    ],
    provenance: [
      { label: "character reference", value: "aigc://sessions/s_123/versions/image/character/confirmed" },
      { label: "scene reference", value: "aigc://sessions/s_123/versions/image/scene/confirmed" },
      { label: "region", value: "aigc://sessions/s_123/versions/image/firstframe/active#xywh=120,80,320,240" },
    ],
  },
  final: {
    title: "Final video",
    summary: "Video task is running; only thumbnail preview and spec validation are available.",
    preview: "Video preview placeholder · waiting for generation",
    validation: [
      { level: "ok", label: "Inputs", message: "Using confirmed script and active first frame." },
      { level: "warn", label: "Status", message: "Artifact is still partial and cannot enter final review." },
    ],
    provenance: [
      { label: "prompt", value: "aigc://sessions/s_123/versions/prompt/video-prompt/v5" },
      { label: "run", value: "aigc://sessions/s_123/runs/r_456" },
    ],
  },
  voiceover: {
    title: "Voiceover audio",
    summary: "Audio preview and format validation; voice parameters stay in provenance.",
    preview: "00:10 · warm conversational female voice",
    validation: [
      { level: "ok", label: "Duration", message: "10.2s, aligned with video length." },
      { level: "ok", label: "Format", message: "audio/mpeg." },
    ],
    provenance: [
      { label: "source text", value: "aigc://sessions/s_123/versions/text/script/confirmed" },
      { label: "voice settings", value: "warm-female-v2 / speed 0.96" },
    ],
  },
};

const englishTextVersions: Array<Pick<AigcArtifactVersion, "promptPhrase" | "preview">> = [
  { promptPhrase: "Early draft: more conversational", preview: "Press Houxi gently to help your neck and shoulders slowly relax." },
  { promptPhrase: "Add neck and shoulder relaxation", preview: "Press Houxi gently to relax your neck and shoulders and give your body a small pause." },
  { promptPhrase: "Shorten for live voiceover", preview: "Press Houxi, relax your neck and shoulders, and care for yourself while busy." },
  { promptPhrase: "Emphasize self-care", preview: "Press Houxi gently to relax your neck and shoulders, and give yourself a moment of care." },
  { promptPhrase: "Selected: softer close", preview: "Press Houxi gently, let your neck and shoulders loosen, and take a gentle pause." },
  { promptPhrase: "Add short-video rhythm", preview: "When your shoulders feel tight, try Houxi: press gently and give yourself a little ease." },
  { promptPhrase: "Keep acupoint name first", preview: "Houxi, a commonly used small intestine meridian point, can help ease neck and shoulder tension." },
  { promptPhrase: "Latest: more natural pause", preview: "Massage Houxi for a few seconds to relax your neck, shoulders, and breathing." },
];

function localizeArtifacts(language: SupportedLanguage) {
  if (language === "zh") return artifacts;

  return artifacts.map((artifact) => ({
    ...artifact,
    ...englishArtifacts[artifact.key],
  }));
}

function localizeVersions(language: SupportedLanguage) {
  if (language === "zh") return textVersions;

  return textVersions.map((version, index) => ({
    ...version,
    ...englishTextVersions[index],
  }));
}

export function createDemoResourceRegistry(language: SupportedLanguage = "en") {
  const localizedArtifacts = localizeArtifacts(language);
  const localizedTextVersions = localizeVersions(language);

  return new AigcResourceRegistry(localizedArtifacts, {
    versionsByResourceKey: scriptResourceKey ? new Map([[scriptResourceKey, localizedTextVersions]]) : undefined,
    defaultVersionIdByResourceKey: scriptResourceKey ? new Map([[scriptResourceKey, localizedTextVersions[4]?.id ?? localizedTextVersions[0]?.id]]) : undefined,
  });
}

export const aigcResourceRegistry = createDemoResourceRegistry("en");
