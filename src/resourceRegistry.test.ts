import { describe, expect, it } from "vitest";
import { artifacts, textVersions } from "./data";
import { aigcResourceRegistry } from "./demoResourceRegistry";
import { AigcResourceRegistry } from "./resourceRegistry";

describe("AIGC resource registry", () => {
  it("creates handles for all registered artifacts", () => {
    const handles = aigcResourceRegistry.listHandles();

    expect(handles).toHaveLength(artifacts.length);
    expect(handles.map((handle) => handle.artifact.key)).toEqual(["script", "chart-config", "firstframe", "final", "voiceover"]);
  });

  it("probes partial resources with progress as the default view", () => {
    const handle = aigcResourceRegistry.resolve("aigc://sessions/s_123/versions/video/final/v1");

    expect(handle?.probe).toMatchObject({
      kind: "video",
      key: "final",
      status: "partial",
      defaultView: "progress",
      versionStrong: true,
    });
  });

  it("resolves subresource URIs back to the owning artifact", () => {
    const handle = aigcResourceRegistry.resolve("aigc://sessions/s_123/versions/structured/chart-config/v4/validation");

    expect(handle?.artifact.key).toBe("chart-config");
    expect(handle?.probe.capabilities).toContain("repair");
    expect(handle?.probe.capabilities).toContain("preview");
  });

  it("keeps repair capability scoped to structured artifacts", () => {
    const image = aigcResourceRegistry.resolve("aigc://sessions/s_123/versions/image/firstframe/active");
    const structured = aigcResourceRegistry.resolve("aigc://sessions/s_123/versions/structured/chart-config/v4");

    expect(image?.probe.capabilities).not.toContain("repair");
    expect(structured?.probe.capabilities).toContain("repair");
  });

  it("selects the designed default text version and falls back safely", () => {
    const handle = aigcResourceRegistry.resolve("aigc://sessions/s_123/versions/text/script/confirmed");

    expect(handle?.defaultVersionId).toBe(textVersions[4].id);
    expect(handle?.selectVersion("missing")?.id).toBe(textVersions[0].id);
  });

  it("returns undefined for unknown version resources", () => {
    const registry = new AigcResourceRegistry([]);

    expect(registry.resolve("aigc://sessions/s_123/versions/text/missing/latest")).toBeUndefined();
  });

  it("uses caller supplied versions and default version ids", () => {
    const artifact = {
      ...artifacts[0],
      key: "headline",
      uri: "aigc://sessions/s_999/versions/text/headline/latest",
    };
    const versions = [
      {
        id: "headline_v1",
        version: 1,
        promptPhrase: "short headline",
        uri: "aigc://sessions/s_999/versions/text/headline/v1",
        state: "archived" as const,
        createdAt: "09:00",
      },
      {
        id: "headline_v2",
        version: 2,
        promptPhrase: "strong headline",
        uri: "aigc://sessions/s_999/versions/text/headline/latest",
        state: "latest" as const,
        createdAt: "09:10",
      },
    ];
    const registry = new AigcResourceRegistry([artifact], {
      versionsByResourceKey: {
        "s_999:text:headline": versions,
      },
      defaultVersionIdByResourceKey: {
        "s_999:text:headline": "headline_v2",
      },
    });

    const handle = registry.resolve("aigc://sessions/s_999/versions/text/headline/latest");

    expect(handle?.versions).toEqual(versions);
    expect(handle?.defaultVersionId).toBe("headline_v2");
    expect(handle?.selectVersion(handle.defaultVersionId)?.promptPhrase).toBe("strong headline");
  });
});
