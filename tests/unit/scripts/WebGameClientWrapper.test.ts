import {
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";

const fixtureDirectories: string[] = [];
const repositoryRoot = fileURLToPath(new URL("../../..", import.meta.url));
const wrapperPath = join(
  repositoryRoot,
  "scripts",
  "run-web-game-client.mjs",
);

afterEach(() => {
  for (const directory of fixtureDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("web game client wrapper", () => {
  it("runs the unchanged client with local Playwright and forwards arguments", () => {
    const directory = mkdtempSync(join(tmpdir(), "wilwatikta-client-"));
    fixtureDirectories.push(directory);
    const clientPath = join(directory, "client.mjs");
    writeFileSync(
      clientPath,
      [
        'import { chromium } from "playwright";',
        "console.log(JSON.stringify({",
        '  playwright: typeof chromium.launch === "function",',
        "  args: process.argv.slice(2),",
        "}));",
      ].join("\n"),
    );

    const result = spawnSync(
      process.execPath,
      [wrapperPath, "--smoke-token", "paddies"],
      {
        cwd: repositoryRoot,
        encoding: "utf8",
        env: {
          ...process.env,
          WILWATIKTA_WEB_GAME_CLIENT: clientPath,
        },
      },
    );

    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout.trim())).toEqual({
      playwright: true,
      args: ["--smoke-token", "paddies"],
    });
  });
});
