import type { AigcArtifactKind } from "./resourceTypes";

export type AigcUriScope = "session" | "schema" | "unknown";

export type AigcUriParts = {
  raw: string;
  scheme: "aigc";
  scope: AigcUriScope;
  sessionId?: string;
  resourceGroup?: string;
  kind?: AigcArtifactKind | "prompt";
  key?: string;
  selector?: string;
  subresource?: string;
  fragment?: string;
};

export function parseAigcUri(raw: string): AigcUriParts {
  if (!raw.startsWith("aigc://")) {
    throw new Error(`Unsupported URI scheme: ${raw}`);
  }

  const [withoutFragment, fragment] = raw.split("#", 2);
  const path = withoutFragment.slice("aigc://".length);
  const segments = path.split("/").filter(Boolean);

  if (segments[0] === "sessions") {
    return {
      raw,
      scheme: "aigc",
      scope: "session",
      sessionId: segments[1],
      resourceGroup: segments[2],
      kind: segments[3] as AigcUriParts["kind"],
      key: segments[4],
      selector: segments[5],
      subresource: segments.slice(6).join("/") || undefined,
      fragment,
    };
  }

  if (segments[0] === "schemas") {
    return {
      raw,
      scheme: "aigc",
      scope: "schema",
      resourceGroup: "schemas",
      key: segments[1],
      selector: segments[2],
      subresource: segments.slice(3).join("/") || undefined,
      fragment,
    };
  }

  return {
    raw,
    scheme: "aigc",
    scope: "unknown",
    resourceGroup: segments[0],
    key: segments[1],
    selector: segments[2],
    subresource: segments.slice(3).join("/") || undefined,
    fragment,
  };
}

export function isVersionUri(uri: string) {
  const parts = parseAigcUri(uri);
  return parts.scope === "session" && parts.resourceGroup === "versions";
}

export function getVersionResourceKey(uri: string) {
  const parts = parseAigcUri(uri);
  if (!parts.sessionId || !parts.kind || !parts.key) return null;
  return `${parts.sessionId}:${parts.kind}:${parts.key}`;
}

export function withSubresource(uri: string, subresource: string) {
  const [withoutFragment, fragment] = uri.split("#", 2);
  const clean = withoutFragment.replace(/\/+$/, "");
  const next = `${clean}/${subresource.replace(/^\/+/, "")}`;
  return fragment ? `${next}#${fragment}` : next;
}
