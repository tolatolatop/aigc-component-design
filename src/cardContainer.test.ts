import { describe, expect, it } from "vitest";
import { filterRenderableSlides, initialSlideIndex, isBareSlide, type CardSlide } from "./cardContainer";
import type { ResourceCapability, ResourceProbe } from "./resourceRegistry";

const icon = (() => null) as unknown as CardSlide["icon"];

function slide(type: CardSlide["type"]): CardSlide {
  return {
    type,
    title: type,
    icon,
    tone: "neutral",
    content: null,
  };
}

function probe(defaultView: ResourceProbe["defaultView"], capabilities: ResourceCapability[]): ResourceProbe {
  return {
    uri: "aigc://sessions/s_123/versions/video/final/v1",
    parts: {
      raw: "aigc://sessions/s_123/versions/video/final/v1",
      scheme: "aigc",
      scope: "session",
    },
    kind: "video",
    key: "final",
    status: "partial",
    capabilities,
    versionStrong: true,
    defaultView,
  };
}

describe("card container slide strategy", () => {
  it("filters slides by probed resource capabilities", () => {
    const slides = [slide("Content"), slide("Progress"), slide("Repair"), slide("Cost")];

    expect(filterRenderableSlides(slides, ["content", "progress", "cost"]).map((item) => item.type)).toEqual([
      "Content",
      "Progress",
      "Cost",
    ]);
  });

  it("opens progress first only when progress is available", () => {
    expect(initialSlideIndex(probe("progress", ["content", "progress"]))).toBe(1);
    expect(initialSlideIndex(probe("progress", ["content"]))).toBe(0);
    expect(initialSlideIndex(probe("content", ["content", "progress"]))).toBe(0);
  });

  it("treats content and progress as bare slides", () => {
    expect(isBareSlide("Content")).toBe(true);
    expect(isBareSlide("Progress")).toBe(true);
    expect(isBareSlide("Versions")).toBe(false);
  });
});
