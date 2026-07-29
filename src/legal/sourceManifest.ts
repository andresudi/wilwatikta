import manifest from "../../third_party/hoshi-no-tani/source-manifest.json";

export interface SourceManifest {
  readonly title: string;
  readonly author: string;
  readonly authorHandle: string;
  readonly sourceUrl: string;
  readonly retrievedAt: string;
  readonly snapshotMethod: string;
  readonly snapshotSha256: string;
  readonly files: ReadonlyArray<{
    readonly path: string;
    readonly byteLength: number;
    readonly sha256: string;
  }>;
  readonly license: "MIT";
  readonly licenseEvidenceUrl: string;
  readonly rawFilesEvidenceUrl: string;
}

if (manifest.license !== "MIT") {
  throw new Error("The credited source manifest must declare the MIT license.");
}

export const sourceManifest = {
  ...manifest,
  license: manifest.license,
} satisfies SourceManifest;
