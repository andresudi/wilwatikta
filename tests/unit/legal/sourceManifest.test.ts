import { describe, expect, it } from "vitest";
import { sourceManifest } from "../../../src/legal/sourceManifest";

describe("sourceManifest", () => {
  it("pins every credited CodePen raw source file", () => {
    expect(sourceManifest.author).toBe("Lentils");
    expect(sourceManifest.sourceUrl).toBe(
      "https://codepen.io/editor/lentils801/pen/019f9b4b-10d7-7f77-817f-f4eb83fdb289",
    );
    expect(sourceManifest.retrievedAt).toBe("2026-07-30");
    expect(sourceManifest.snapshotSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(sourceManifest.files.map((file) => file.path)).toEqual([
      "index.html",
      "package.json",
      "script.js",
      "style.css",
    ]);
    expect(
      sourceManifest.files.every((file) => /^[a-f0-9]{64}$/.test(file.sha256)),
    ).toBe(true);
    expect(sourceManifest.license).toBe("MIT");
  });
});
