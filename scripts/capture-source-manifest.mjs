import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const paths = ["index.html", "package.json", "script.js", "style.css"];
const files = [];
const snapshotHash = createHash("sha256");

for (const path of paths) {
  const bytes = await readFile(`third_party/hoshi-no-tani/raw/${path}`);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  files.push({ path, byteLength: bytes.byteLength, sha256 });
  snapshotHash.update(`${path}\0${bytes.byteLength}\0`);
  snapshotHash.update(bytes);
}

const manifest = {
  title: "Hoshi-no-Tani – The Valley of Stars",
  author: "Lentils",
  authorHandle: "lentils801",
  sourceUrl:
    "https://codepen.io/editor/lentils801/pen/019f9b4b-10d7-7f77-817f-f4eb83fdb289",
  retrievedAt: "2026-07-30",
  snapshotMethod: "sha256(filename + NUL + byteLength + NUL + bytes), sorted by filename",
  snapshotSha256: snapshotHash.digest("hex"),
  files,
  license: "MIT",
  licenseEvidenceUrl: "https://blog.codepen.io/docs/pens/licensing/",
  rawFilesEvidenceUrl: "https://blog.codepen.io/docs/live-view/raw-file-urls/",
};

await writeFile(
  "third_party/hoshi-no-tani/source-manifest.json",
  `${JSON.stringify(manifest, null, 2)}\n`,
);
