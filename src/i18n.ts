import i18n from "i18next";
import { initReactI18next } from "react-i18next";

export const supportedLanguages = ["en", "zh"] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

export const resources = {
  en: {
    translation: {
      app: {
        eyebrow: "AIGC React Components",
        title: "Sliding Card Container",
        description:
          "A reusable card container for text, structured text, image, video, and audio resources. Each container includes content, progress, versions, validation, repair, cost, error, review, and provenance views.",
        language: "Language",
      },
      card: {
        partialMessage: "Content is still generating. Open progress to inspect the current phase; the result appears here when ready.",
        preview: "Open preview",
        progressLabel: "Current progress {{percent}}%",
        stopGeneration: "Stop generation",
        stopTitle: "Confirm stop",
        stopMessage: "Stop the current generation task? You will need to start generation again.",
        cancel: "Cancel",
        stop: "Stop",
        repairAlert: "parsed value failed; repair the current output to match the schema.",
        repairPrompt: "Keep the raw text semantics, repair only the JSON structure so it matches the schema, and do not add explanation.",
        repair: "Repair",
        costTokens: "Tokens",
        costAmount: "Cost",
        costElapsed: "Elapsed",
        cents: "cents",
        retryInput: "The error component should provide the next action instead of showing only an error message.",
        retry: "Retry",
        reviewText: "active can be used for preview; confirmed is required before high-cost downstream tasks.",
        reject: "Return",
        confirmVersion: "Confirm version",
        sourceRun: "source run",
        prompt: "prompt",
        reference: "reference",
        copied: "Copied",
        returnContent: "Back",
        toggleOpen: "Open slide window",
        toggleClose: "Return to active card",
        previous: "Previous",
        next: "Next",
        closePreview: "Close preview",
        close: "Close",
        previewLabel: "{{title}} enlarged preview",
      },
      slides: {
        Content: "Content",
        Progress: "Progress",
        Versions: "Versions",
        Validation: "Validation",
        Repair: "Repair",
        Cost: "Cost",
        Error: "Errors and retry",
        Review: "Review",
        Provenance: "Provenance",
      },
    },
  },
  zh: {
    translation: {
      app: {
        eyebrow: "AIGC React Components",
        title: "滑动卡片容器",
        description: "仅展示卡片容器：文本、结构化文本、图片、视频、音频。每个容器都包含内容、进度、版本、校验、修复、成本、错误、审核和溯源页。",
        language: "语言",
      },
      card: {
        partialMessage: "内容还在生成中。可以切换到进度页查看当前阶段，完成后这里会直接显示结果。",
        preview: "放大预览",
        progressLabel: "当前进度 {{percent}}%",
        stopGeneration: "停止生成",
        stopTitle: "确认停止",
        stopMessage: "确定要停止当前生成任务吗？停止后需要重新发起生成。",
        cancel: "取消",
        stop: "停止",
        repairAlert: "parsed value 失败，当前输出需要按 schema 修复。",
        repairPrompt: "保留 raw text 的语义，只修复 JSON 结构，使输出满足 schema，不要添加解释性文字。",
        repair: "修复",
        costTokens: "Token",
        costAmount: "费用",
        costElapsed: "耗时",
        cents: "分",
        retryInput: "错误组件需要给出下一步动作，而不是只展示报错文本。",
        retry: "重试",
        reviewText: "active 可用于预览，confirmed 才能进入高成本下游任务。",
        reject: "退回",
        confirmVersion: "确认版本",
        sourceRun: "source run",
        prompt: "prompt",
        reference: "reference",
        copied: "已复制",
        returnContent: "返回",
        toggleOpen: "打开滑动窗口",
        toggleClose: "返回切换卡片",
        previous: "上一张",
        next: "下一张",
        closePreview: "关闭预览",
        close: "关闭",
        previewLabel: "{{title}} 放大预览",
      },
      slides: {
        Content: "内容",
        Progress: "进度",
        Versions: "版本",
        Validation: "校验",
        Repair: "格式修复",
        Cost: "成本",
        Error: "错误与重试",
        Review: "人工审核",
        Provenance: "溯源",
      },
    },
  },
} as const;

void i18n.use(initReactI18next).init({
  resources,
  lng: "en",
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

export function normalizeLanguage(language: string): SupportedLanguage {
  return language.startsWith("zh") ? "zh" : "en";
}

export default i18n;
