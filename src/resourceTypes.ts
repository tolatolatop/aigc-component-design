export type AigcArtifactKind = "text" | "structured" | "image" | "video" | "audio";

export type AigcArtifactStatus = "partial" | "ready" | "invalid" | "confirmed";

export type AigcValidationItem = {
  level: "ok" | "warn" | "error";
  label: string;
  message: string;
};

export type AigcProvenanceItem = {
  label: string;
  value: string;
};

export type AigcArtifactCost = {
  usedTokens: number;
  usedCents: number;
  elapsedSeconds: number;
};

export type AigcArtifactResource = {
  id: string;
  key: string;
  kind: AigcArtifactKind;
  version: number;
  uri: string;
  status: AigcArtifactStatus;
  title: string;
  summary: string;
  preview: string;
  validation: AigcValidationItem[];
  provenance: AigcProvenanceItem[];
  cost?: AigcArtifactCost;
};

export type AigcArtifactVersion = {
  id: string;
  version: number;
  promptPhrase: string;
  uri: string;
  state: "latest" | "active" | "confirmed" | "archived";
  createdAt: string;
  preview?: string;
};
