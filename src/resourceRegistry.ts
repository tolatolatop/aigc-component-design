import { getVersionResourceKey, parseAigcUri, withSubresource, type AigcUriParts } from "./aigcUri";
import type { AigcArtifactKind, AigcArtifactResource, AigcArtifactVersion } from "./resourceTypes";

export type ResourceCapability =
  | "content"
  | "progress"
  | "versions"
  | "validation"
  | "repair"
  | "cost"
  | "error"
  | "review"
  | "provenance"
  | "preview";

export type ResourceProbe = {
  uri: string;
  parts: AigcUriParts;
  kind: AigcArtifactKind;
  key: string;
  status: AigcArtifactResource["status"];
  capabilities: ResourceCapability[];
  versionStrong: boolean;
  defaultView: "content" | "progress";
};

export type AigcResourceHandle = {
  id: string;
  uri: string;
  artifact: AigcArtifactResource;
  probe: ResourceProbe;
  versions: AigcArtifactVersion[];
  defaultVersionId: string | null;
  selectVersion: (versionId: string | null) => AigcArtifactVersion | undefined;
  subresourceUri: (subresource: string, version?: AigcArtifactVersion) => string;
};

export type AigcResourceRegistryOptions = {
  versionsByResourceKey?: Map<string, AigcArtifactVersion[]> | Record<string, AigcArtifactVersion[]>;
  defaultVersionIdByResourceKey?: Map<string, string> | Record<string, string>;
  getCapabilities?: (artifact: AigcArtifactResource) => ResourceCapability[];
  getVersions?: (artifact: AigcArtifactResource) => AigcArtifactVersion[];
  getDefaultVersionId?: (artifact: AigcArtifactResource, versions: AigcArtifactVersion[]) => string | null;
};

function defaultCapabilitiesForArtifact(artifact: AigcArtifactResource): ResourceCapability[] {
  const capabilities: ResourceCapability[] = ["content", "progress", "versions", "validation", "cost", "error", "review", "provenance"];

  if (artifact.kind === "structured") capabilities.splice(4, 0, "repair");
  if (artifact.kind === "structured" || artifact.kind === "image") capabilities.push("preview");

  return capabilities;
}

function fallbackVersionsForArtifact(artifact: AigcArtifactResource): AigcArtifactVersion[] {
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

function valueFromMapOrRecord<T>(source: Map<string, T> | Record<string, T> | undefined, key: string) {
  if (!source) return undefined;
  return source instanceof Map ? source.get(key) : source[key];
}

function fallbackDefaultVersionId(versions: AigcArtifactVersion[]) {
  return versions[0]?.id ?? null;
}

export class AigcResourceRegistry {
  private artifactsByUri = new Map<string, AigcArtifactResource>();
  private artifactsByResourceKey = new Map<string, AigcArtifactResource>();

  constructor(
    private sourceArtifacts: AigcArtifactResource[],
    private options: AigcResourceRegistryOptions = {},
  ) {
    sourceArtifacts.forEach((artifact) => {
      this.artifactsByUri.set(artifact.uri, artifact);
      const key = getVersionResourceKey(artifact.uri);
      if (key) this.artifactsByResourceKey.set(key, artifact);
    });
  }

  listHandles() {
    return this.sourceArtifacts.map((artifact) => this.createHandle(artifact));
  }

  resolve(uri: string) {
    const direct = this.artifactsByUri.get(uri);
    if (direct) return this.createHandle(direct);

    const resourceKey = getVersionResourceKey(uri);
    const artifact = resourceKey ? this.artifactsByResourceKey.get(resourceKey) : undefined;
    return artifact ? this.createHandle(artifact, uri) : undefined;
  }

  probe(uri: string): ResourceProbe | undefined {
    return this.resolve(uri)?.probe;
  }

  private createHandle(artifact: AigcArtifactResource, uri = artifact.uri): AigcResourceHandle {
    const resourceKey = getVersionResourceKey(artifact.uri);
    const versions =
      this.options.getVersions?.(artifact) ??
      (resourceKey ? valueFromMapOrRecord(this.options.versionsByResourceKey, resourceKey) : undefined) ??
      fallbackVersionsForArtifact(artifact);
    const parts = parseAigcUri(uri);
    const capabilities = this.options.getCapabilities?.(artifact) ?? defaultCapabilitiesForArtifact(artifact);
    const defaultVersionId =
      this.options.getDefaultVersionId?.(artifact, versions) ??
      (resourceKey ? valueFromMapOrRecord(this.options.defaultVersionIdByResourceKey, resourceKey) : undefined) ??
      fallbackDefaultVersionId(versions);

    return {
      id: artifact.id,
      uri,
      artifact,
      versions,
      defaultVersionId,
      probe: {
        uri,
        parts,
        kind: artifact.kind,
        key: artifact.key,
        status: artifact.status,
        capabilities,
        versionStrong: parts.resourceGroup === "versions",
        defaultView: artifact.status === "partial" ? "progress" : "content",
      },
      selectVersion(versionId) {
        if (!versionId) return versions[0];
        return versions.find((version) => version.id === versionId) ?? versions[0];
      },
      subresourceUri(subresource, version) {
        return withSubresource(version?.uri ?? artifact.uri, subresource);
      },
    };
  }
}
