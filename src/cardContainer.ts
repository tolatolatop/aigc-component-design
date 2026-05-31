import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { Tone } from "./uiTypes";
import type { ResourceCapability, ResourceProbe } from "./resourceRegistry";

export type CardSlideType = "Content" | "Progress" | "Versions" | "Validation" | "Repair" | "Cost" | "Error" | "Review" | "Provenance";

export type CardSlide = {
  type: CardSlideType;
  title: string;
  icon: LucideIcon;
  tone: Tone;
  content: ReactNode;
};

const slideCapability: Record<CardSlideType, ResourceCapability> = {
  Content: "content",
  Progress: "progress",
  Versions: "versions",
  Validation: "validation",
  Repair: "repair",
  Cost: "cost",
  Error: "error",
  Review: "review",
  Provenance: "provenance",
};

export function filterRenderableSlides(slides: CardSlide[], capabilities: ResourceCapability[]) {
  return slides.filter((slide) => capabilities.includes(slideCapability[slide.type]));
}

export function initialSlideIndex(probe: ResourceProbe) {
  return probe.defaultView === "progress" && probe.capabilities.includes("progress") ? 1 : 0;
}

export function isBareSlide(type: CardSlideType) {
  return type === "Content" || type === "Progress";
}
