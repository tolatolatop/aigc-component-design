import { artifacts, run, textVersions, type Artifact, type ArtifactKind, type ArtifactVersionSummary } from "./data";
import { getVersionResourceKey, parseAigcUri, withSubresource, type AigcUriParts } from "./aigcUri";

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
  kind: ArtifactKind;
  key: string;
  status: Artifact["status"];
  capabilities: ResourceCapability[];
  versionStrong: boolean;
  defaultView: "content" | "progress";
};

export type AigcResourceHandle = {
  id: string;
  uri: string;
  artifact: Artifact;
  probe: ResourceProbe;
  versions: ArtifactVersionSummary[];
  defaultVersionId: string | null;
  selectVersion: (versionId: string | null) => ArtifactVersionSummary | undefined;
  subresourceUri: (subresource: string, version?: ArtifactVersionSummary) => string;
};

function capabilitiesForArtifact(artifact: Artifact): ResourceCapability[] {
  const capabilities: ResourceCapability[] = ["content", "progress", "versions", "validation", "cost", "error", "review", "provenance"];

  if (artifact.kind === "structured") capabilities.splice(4, 0, "repair");
  if (artifact.kind === "structured" || artifact.kind === "image") capabilities.push("preview");

  return capabilities;
}

function versionsForArtifact(artifact: Artifact): ArtifactVersionSummary[] {
  if (artifact.kind === "text") return textVersions;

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

function defaultVersionIdFor(artifact: Artifact, versions: ArtifactVersionSummary[]) {
  if (artifact.kind === "text") return versions[4]?.id ?? versions[0]?.id ?? null;
  return versions[0]?.id ?? null;
}

export class AigcResourceRegistry {
  private artifactsByUri = new Map<string, Artifact>();
  private artifactsByResourceKey = new Map<string, Artifact>();

  constructor(private sourceArtifacts: Artifact[]) {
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

  private createHandle(artifact: Artifact, uri = artifact.uri): AigcResourceHandle {
    const versions = versionsForArtifact(artifact);
    const parts = parseAigcUri(uri);
    const capabilities = capabilitiesForArtifact(artifact);
    const defaultVersionId = defaultVersionIdFor(artifact, versions);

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

export const aigcResourceRegistry = new AigcResourceRegistry(artifacts);
export const runResource = run;

