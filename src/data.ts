export type RunStatus = "queued" | "running" | "streaming" | "validating" | "succeeded" | "failed";
import type { AigcArtifactKind, AigcArtifactResource, AigcArtifactVersion } from "./resourceTypes";

export type ArtifactKind = AigcArtifactKind;

export type ToolEvent = {
  id: string;
  label: string;
  status: "pending" | "running" | "succeeded" | "failed";
  message: string;
  at: string;
};

export type Artifact = AigcArtifactResource;

export type ArtifactVersionSummary = AigcArtifactVersion;

export const run = {
  id: "r_456",
  uri: "aigc://sessions/s_123/runs/r_456",
  title: "生成首帧与结构化图表配置",
  status: "streaming" as RunStatus,
  queue: {
    position: 0,
    estimatedWaitSeconds: 0,
  },
  cost: {
    estimatedTokens: 18400,
    usedTokens: 9260,
    estimatedCents: 86,
    usedCents: 41,
    elapsedSeconds: 74,
  },
};

export const toolEvents: ToolEvent[] = [
  {
    id: "evt_1",
    label: "读取工作流上下文",
    status: "succeeded",
    message: "已加载 confirmed 文案、角色图和场景图。",
    at: "10:00:04",
  },
  {
    id: "evt_2",
    label: "解析短引用",
    status: "succeeded",
    message: "@text:script:confirmed 与 @image:firstframe:active 已展开为 aigc:// URI。",
    at: "10:00:09",
  },
  {
    id: "evt_3",
    label: "生成结构化配置",
    status: "succeeded",
    message: "raw 输出已保存，parsed value 通过 schema 校验。",
    at: "10:00:19",
  },
  {
    id: "evt_4",
    label: "生成图片候选",
    status: "running",
    message: "正在生成 3 个首帧候选，当前返回第 2 个预览。",
    at: "10:01:15",
  },
  {
    id: "evt_5",
    label: "注册 artifact 版本",
    status: "pending",
    message: "等待图片候选完成后写入版本索引。",
    at: "--:--",
  },
];

export const artifacts: Artifact[] = [
  {
    id: "art_script_v2",
    key: "script",
    kind: "text",
    version: 2,
    uri: "aigc://sessions/s_123/versions/text/script/confirmed",
    status: "confirmed",
    title: "口播文案",
    summary: "confirmed 文本版本，用于下游视频和音频生成。",
    preview: "后溪穴轻轻按一按，帮助放松颈肩，也给忙碌的自己一点照顾。",
    cost: {
      usedTokens: run.cost.usedTokens,
      usedCents: run.cost.usedCents,
      elapsedSeconds: run.cost.elapsedSeconds,
    },
    validation: [
      { level: "ok", label: "字数", message: "33 字，符合 25-40 字约束。" },
      { level: "ok", label: "格式", message: "无参数语法或异常符号。" },
    ],
    provenance: [
      { label: "来源 run", value: "aigc://sessions/s_123/runs/r_118" },
      { label: "模型", value: "copy-polish / low temperature" },
    ],
  },
  {
    id: "art_chart_v4",
    key: "chart-config",
    kind: "structured",
    version: 4,
    uri: "aigc://sessions/s_123/versions/structured/chart-config/v4",
    status: "ready",
    title: "结构化图表配置",
    summary: "raw text 与 parsed value 并存，供图表和表单使用。",
    preview: JSON.stringify(
      {
        title: "AIGC 任务成本",
        series: [
          { name: "Token", value: 9260 },
          { name: "费用(分)", value: 41 },
          { name: "耗时(s)", value: 74 },
        ],
      },
      null,
      2,
    ),
    cost: {
      usedTokens: run.cost.usedTokens,
      usedCents: run.cost.usedCents,
      elapsedSeconds: run.cost.elapsedSeconds,
    },
    validation: [
      { level: "ok", label: "schema", message: "通过 chart-config/v1 校验。" },
      { level: "warn", label: "字段完整性", message: "缺少 optional description 字段，不影响渲染。" },
    ],
    provenance: [
      { label: "raw", value: "aigc://sessions/s_123/versions/structured/chart-config/v4/raw" },
      { label: "parsed", value: "aigc://sessions/s_123/versions/structured/chart-config/v4/parsed" },
      { label: "schema", value: "aigc://schemas/chart-config/v1" },
    ],
  },
  {
    id: "art_firstframe_v3",
    key: "firstframe",
    kind: "image",
    version: 3,
    uri: "aigc://sessions/s_123/versions/image/firstframe/active",
    status: "ready",
    title: "首帧图",
    summary: "active 图片版本，支持候选、对比和局部标注返工。",
    preview: "/assets/landscape-720p.png",
    cost: {
      usedTokens: run.cost.usedTokens,
      usedCents: run.cost.usedCents,
      elapsedSeconds: run.cost.elapsedSeconds,
    },
    validation: [
      { level: "ok", label: "比例", message: "9:16 竖屏。" },
      { level: "warn", label: "一致性", message: "手部位置需人工确认是否遮挡穴位。" },
    ],
    provenance: [
      { label: "参考角色", value: "aigc://sessions/s_123/versions/image/character/confirmed" },
      { label: "参考场景", value: "aigc://sessions/s_123/versions/image/scene/confirmed" },
      { label: "局部区域", value: "aigc://sessions/s_123/versions/image/firstframe/active#xywh=120,80,320,240" },
    ],
  },
  {
    id: "art_video_v1",
    key: "final",
    kind: "video",
    version: 1,
    uri: "aigc://sessions/s_123/versions/video/final/v1",
    status: "partial",
    title: "最终视频",
    summary: "视频任务进行中，当前只展示缩略预览和规格校验。",
    preview: "视频预览占位 · 等待生成完成",
    cost: {
      usedTokens: run.cost.usedTokens,
      usedCents: run.cost.usedCents,
      elapsedSeconds: run.cost.elapsedSeconds,
    },
    validation: [
      { level: "ok", label: "输入", message: "使用 confirmed 文案和 active 首帧。" },
      { level: "warn", label: "状态", message: "artifact 仍为 partial，不能进入最终审核。" },
    ],
    provenance: [
      { label: "prompt", value: "aigc://sessions/s_123/versions/prompt/video-prompt/v5" },
      { label: "生成 run", value: "aigc://sessions/s_123/runs/r_456" },
    ],
  },
  {
    id: "art_audio_v2",
    key: "voiceover",
    kind: "audio",
    version: 2,
    uri: "aigc://sessions/s_123/versions/audio/voiceover/v2",
    status: "ready",
    title: "口播音频",
    summary: "试听和格式校验，音色参数保留在溯源信息里。",
    preview: "00:10 · 温和口语女声",
    cost: {
      usedTokens: run.cost.usedTokens,
      usedCents: run.cost.usedCents,
      elapsedSeconds: run.cost.elapsedSeconds,
    },
    validation: [
      { level: "ok", label: "时长", message: "10.2s，符合视频时长。" },
      { level: "ok", label: "格式", message: "audio/mpeg。" },
    ],
    provenance: [
      { label: "来源文本", value: "aigc://sessions/s_123/versions/text/script/confirmed" },
      { label: "音色参数", value: "warm-female-v2 / speed 0.96" },
    ],
  },
];

export const textVersions: ArtifactVersionSummary[] = [
  {
    id: "script_v1",
    version: 1,
    promptPhrase: "早期草稿：更口语",
    uri: "aigc://sessions/s_123/versions/text/script/v1",
    state: "archived",
    createdAt: "10:00",
    preview: "后溪穴轻轻按一按，帮你把颈肩慢慢放松下来。",
  },
  {
    id: "script_v2",
    version: 2,
    promptPhrase: "加入颈肩放松",
    uri: "aigc://sessions/s_123/versions/text/script/v2",
    state: "archived",
    createdAt: "10:06",
    preview: "后溪穴轻轻按一按，帮助放松颈肩，给身体一点缓冲。",
  },
  {
    id: "script_v3",
    version: 3,
    promptPhrase: "缩短直播口播",
    uri: "aigc://sessions/s_123/versions/text/script/v3",
    state: "archived",
    createdAt: "10:11",
    preview: "后溪穴按一按，颈肩更放松，忙碌时也能照顾自己。",
  },
  {
    id: "script_v4",
    version: 4,
    promptPhrase: "强调自我照顾",
    uri: "aigc://sessions/s_123/versions/text/script/v4",
    state: "confirmed",
    createdAt: "10:18",
    preview: "后溪穴轻轻按一按，帮助放松颈肩，也给忙碌的自己一点照顾。",
  },
  {
    id: "script_v5",
    version: 5,
    promptPhrase: "选择版本：温柔收束",
    uri: "aigc://sessions/s_123/versions/text/script/v5",
    state: "active",
    createdAt: "10:24",
    preview: "后溪穴轻轻按一按，让颈肩慢慢松下来，也给自己一个温柔停顿。",
  },
  {
    id: "script_v6",
    version: 6,
    promptPhrase: "增加短视频节奏",
    uri: "aigc://sessions/s_123/versions/text/script/v6",
    state: "archived",
    createdAt: "10:31",
    preview: "忙到肩颈紧时，试试后溪穴，轻轻按揉，给自己一点放松。",
  },
  {
    id: "script_v7",
    version: 7,
    promptPhrase: "保留穴位名开头",
    uri: "aigc://sessions/s_123/versions/text/script/v7",
    state: "archived",
    createdAt: "10:39",
    preview: "后溪穴，手太阳小肠经常用穴，轻轻按揉，帮助舒缓颈肩紧张。",
  },
  {
    id: "script_v8",
    version: 8,
    promptPhrase: "最新：更自然停顿",
    uri: "aigc://sessions/s_123/versions/text/script/latest",
    state: "latest",
    createdAt: "10:46",
    preview: "后溪穴轻轻按揉几秒，让颈肩放松一点，也让呼吸慢下来。",
  },
];

export const shortRefs = [
  "@text:script:confirmed",
  "@structured:chart-config:v4.parsed",
  "@image:firstframe:active",
  "@video:final:v1.provenance",
];
