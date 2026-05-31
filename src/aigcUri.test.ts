import { describe, expect, it } from "vitest";
import { getVersionResourceKey, isVersionUri, parseAigcUri, withSubresource } from "./aigcUri";

describe("aigc URI utilities", () => {
  it("parses session-first version URIs", () => {
    const parts = parseAigcUri("aigc://sessions/s_123/versions/text/script/confirmed/provenance#xywh=1,2,3,4");

    expect(parts).toMatchObject({
      scope: "session",
      sessionId: "s_123",
      resourceGroup: "versions",
      kind: "text",
      key: "script",
      selector: "confirmed",
      subresource: "provenance",
      fragment: "xywh=1,2,3,4",
    });
  });

  it("parses schema URIs separately from session resources", () => {
    const parts = parseAigcUri("aigc://schemas/chart-config/v1/fields/title");

    expect(parts).toMatchObject({
      scope: "schema",
      resourceGroup: "schemas",
      key: "chart-config",
      selector: "v1",
      subresource: "fields/title",
    });
  });

  it("identifies version resources by session, kind, and key", () => {
    const uri = "aigc://sessions/s_123/versions/image/firstframe/active";

    expect(isVersionUri(uri)).toBe(true);
    expect(getVersionResourceKey(uri)).toBe("s_123:image:firstframe");
  });

  it("adds subresources before URI fragments", () => {
    const uri = "aigc://sessions/s_123/versions/image/firstframe/active#xywh=120,80,320,240";

    expect(withSubresource(uri, "/validation")).toBe(
      "aigc://sessions/s_123/versions/image/firstframe/active/validation#xywh=120,80,320,240",
    );
  });

  it("rejects unsupported schemes", () => {
    expect(() => parseAigcUri("http://example.com/resource")).toThrow("Unsupported URI scheme");
  });
});
