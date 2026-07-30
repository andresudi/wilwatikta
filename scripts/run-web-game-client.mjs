#!/usr/bin/env node

import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  symlinkSync,
  unlinkSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const installedClient =
  process.env.WILWATIKTA_WEB_GAME_CLIENT ??
  join(
    homedir(),
    ".codex",
    "skills",
    "develop-web-game",
    "scripts",
    "web_game_playwright_client.js",
  );

if (!existsSync(installedClient)) {
  throw new Error(
    `Installed web-game client was not found at ${installedClient}.`,
  );
}

const linkDirectory = join(
  repositoryRoot,
  "node_modules",
  ".cache",
  "wilwatikta-web-game-client",
);
mkdirSync(linkDirectory, { recursive: true });
const clientLink = join(
  linkDirectory,
  `web-game-client-${process.pid}-${randomUUID()}.mjs`,
);
symlinkSync(installedClient, clientLink);

try {
  const result = spawnSync(
    process.execPath,
    [
      "--preserve-symlinks-main",
      clientLink,
      ...process.argv.slice(2),
    ],
    { stdio: "inherit" },
  );

  if (result.error) {
    throw result.error;
  }
  process.exitCode = result.status ?? 1;
} finally {
  unlinkSync(clientLink);
}
