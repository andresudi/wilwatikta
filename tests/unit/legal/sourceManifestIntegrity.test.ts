import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { sourceManifest } from "../../../src/legal/sourceManifest";

const paths = ["index.html", "package.json", "script.js", "style.css"];
const rawRoot = new URL("../../../third_party/hoshi-no-tani/raw/", import.meta.url);

describe("sourceManifest raw snapshot integrity", () => {
  it("detects raw bytes changed without manifest regeneration", async () => {
    const snapshotHash = createHash("sha256");
    const files = [];

    for (const path of paths) {
      const bytes = await readFile(new URL(path, rawRoot));
      files.push({
        path,
        byteLength: bytes.byteLength,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      });
      snapshotHash.update(`${path}\0${bytes.byteLength}\0`);
      snapshotHash.update(bytes);
    }

    expect(files).toEqual(sourceManifest.files);
    expect(snapshotHash.digest("hex")).toBe(sourceManifest.snapshotSha256);
  });
});
