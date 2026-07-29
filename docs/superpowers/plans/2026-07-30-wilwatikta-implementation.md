# Wilwatikta Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a desktop-first, first-person Majapahit walking experience that closely matches Lentils’ painterly CodePen rendering while adding an original seamless world, volumetric 3D villagers, spatial ambience, and a deterministic browser-testing harness.

**Architecture:** A Vite/TypeScript/Three.js application runs one fixed-step simulation shared by the renderer, player, crowd, audio, UI, and test bridge. The world is an authored 1,148-metre loop enriched with procedurally distributed vegetation and props; NPCs are modular articulated 3D meshes driven by role schedules, reservable activity anchors, navigation paths, and local avoidance. The original public Pen is preserved as an audited MIT snapshot, while reusable rendering concepts are ported into focused original modules.

**Tech Stack:** Vite, TypeScript, Three.js, browser Web Audio, Vitest, pnpm, the installed `develop-web-game` Playwright client, Git, and Claude Code Opus 5 for the mandatory final independent review.

## Global Constraints

- Target desktop browsers first; the player-facing build uses one centered WebGL canvas.
- Use bundled Node.js `24.14.0` from `~/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node` and pnpm `11.9.0` from `~/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback/pnpm`.
- The primary route must take approximately 8–12 minutes at the configured normal walking speed.
- The market must contain 12–20 active volumetric 3D NPCs at peak density.
- Flat sprites and camera-facing billboards are forbidden for characters at every distance.
- The Lentils Pen is the explicit benchmark for painterly low-poly geometry, dense wind-driven vegetation, warm late-afternoon light, atmospheric haze, restrained bloom, soft shadows, calm movement, and landscape scale.
- No Japanese buildings, rail elements, title, names, interface identity, or culturally specific scene content may remain in production modules.
- The user-approved CodePen raw-source snapshot, CodePen public-Pen MIT licensing evidence, author attribution, source URL, retrieval date, per-file SHA-256 hashes, and canonical snapshot SHA-256 must be preserved under `third_party/hoshi-no-tani/`.
- All external packages and assets require documented provenance; unclear assets are excluded or replaced.
- The setting is a fictional Trowulan-inspired settlement around 1365, not an exact reconstruction.
- Version one has no combat, quests, inventory, economy, dialogue choices, multiplayer, large streaming open world, or full day/night cycle.
- Expose one concise `window.render_game_to_text()` and deterministic `window.advanceTime(ms)` for browser testing.
- Read and update `progress.md` after every meaningful implementation or verification chunk.
- After each meaningful game change, run the installed web-game Playwright client, inspect its latest state JSON and console-error output, open the latest gameplay screenshot, fix the first new problem, and rerun.
- Final completion requires a read-only Claude Code review using `~/.local/bin/claude --model opus`; structured output must prove that the resolved model is Opus 5.

---

## File and Responsibility Map

```text
wilwatikta/
├── index.html                         # Accessible app mount and metadata
├── package.json                       # Scripts and pinned dependency ranges
├── tsconfig.json                      # Strict browser TypeScript settings
├── vite.config.ts                     # Build/test configuration
├── progress.md                        # Cross-session implementation journal
├── LICENSE                            # MIT license for project-owned code
├── NOTICE.md                          # Lentils and third-party attribution
├── docs/
│   ├── ASSET_PROVENANCE.md            # Every shipped asset and license
│   ├── TESTING.md                     # Harness commands and evidence rules
│   ├── research/
│   │   └── historical-art-direction.md
│   ├── reviews/
│   │   └── claude-opus-5-final.md
│   └── superpowers/
│       ├── specs/2026-07-30-wilwatikta-design.md
│       └── plans/2026-07-30-wilwatikta-implementation.md
├── third_party/
│   └── hoshi-no-tani/
│       ├── raw/                        # Unmodified public file downloads
│       │   ├── index.html
│       │   ├── style.css
│       │   ├── script.js
│       │   └── package.json
│       ├── source-manifest.json
│       └── SOURCE.md
├── public/
│   └── assets/audio/                  # Audited project-owned audio only
├── scripts/
│   └── capture-source-manifest.mjs
├── src/
│   ├── main.ts                        # Browser entrypoint
│   ├── style.css                      # Canvas and minimal overlays
│   ├── GameApp.ts                     # System composition and lifecycle
│   ├── types/window.d.ts              # Test-hook declarations
│   ├── legal/sourceManifest.ts        # Typed source provenance
│   ├── engine/
│   │   ├── simulation/
│   │   │   ├── FixedStepLoop.ts
│   │   │   └── GameSnapshot.ts
│   │   ├── render/
│   │   │   ├── RendererSystem.ts
│   │   │   ├── PainterlyPipeline.ts
│   │   │   └── SceneEnvironment.ts
│   │   ├── resources/AssetManager.ts
│   │   ├── quality/
│   │   │   ├── PerformanceMonitor.ts
│   │   │   └── QualityController.ts
│   │   └── settings/GameSettings.ts
│   ├── player/
│   │   ├── InputState.ts
│   │   ├── PlayerController.ts
│   │   └── PlayerCollision.ts
│   ├── world/
│   │   ├── WorldTypes.ts
│   │   ├── WorldDefinition.ts
│   │   ├── ActivityAnchorDefinition.ts
│   │   ├── buildWilwatiktaWorld.ts
│   │   ├── zones/ZoneTracker.ts
│   │   ├── wind/WindField.ts
│   │   ├── terrain/TerrainField.ts
│   │   ├── vegetation/VegetationField.ts
│   │   ├── navigation/NavGraph.ts
│   │   ├── navigation/LocalAvoidance.ts
│   │   └── landmarks/
│   │       ├── HouseFactory.ts
│   │       ├── MarketFactory.ts
│   │       ├── SplitGateFactory.ts
│   │       └── PetirtaanFactory.ts
│   ├── npc/
│   │   ├── NpcRole.ts
│   │   ├── appearance/
│   │   │   ├── CharacterFactory.ts
│   │   │   └── CharacterPalette.ts
│   │   ├── animation/NpcAnimator.ts
│   │   ├── behavior/
│   │   │   ├── ActivityAnchor.ts
│   │   │   ├── AnchorRegistry.ts
│   │   │   ├── NpcBrain.ts
│   │   │   ├── NpcSchedule.ts
│   │   │   └── roleSchedules.ts
│   │   └── CrowdManager.ts
│   ├── audio/
│   │   ├── AudioDirector.ts
│   │   └── ZoneMixer.ts
│   ├── ui/AppShell.ts
│   └── harness/
│       ├── HarnessBridge.ts
│       └── ScenarioRegistry.ts
└── tests/
    ├── unit/                           # Mirrors focused source modules
    └── harness/
        └── actions/
            ├── paddies-walk.json
            ├── market-walk.json
            ├── gate-walk.json
            └── petirtaan-walk.json
```

---

### Task 1: Project Scaffold, Progress Journal, and Audited Source Snapshot

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `.gitignore`
- Create: `index.html`
- Create: `src/main.ts`
- Create: `src/style.css`
- Create: `progress.md`
- Create: `LICENSE`
- Create: `NOTICE.md`
- Create: `scripts/capture-source-manifest.mjs`
- Create: `third_party/hoshi-no-tani/raw/index.html`
- Create: `third_party/hoshi-no-tani/raw/style.css`
- Create: `third_party/hoshi-no-tani/raw/script.js`
- Create: `third_party/hoshi-no-tani/raw/package.json`
- Create: `third_party/hoshi-no-tani/source-manifest.json`
- Create: `third_party/hoshi-no-tani/SOURCE.md`
- Create: `src/legal/sourceManifest.ts`
- Test: `tests/unit/legal/sourceManifest.test.ts`

**Interfaces:**
- Produces: `sourceManifest: SourceManifest`, used by the final provenance audit.
- Produces: runnable scripts `dev`, `build`, `test`, and `test:watch`.

- [ ] **Step 1: Create the package and strict TypeScript configuration**

Create `package.json` with this initial content, prepend the bundled Node and pnpm directories to `PATH`, then install current compatible releases with `pnpm add three` and `pnpm add -D @types/three vite typescript vitest playwright jsdom` so pnpm records exact resolved versions in `pnpm-lock.yaml`:

```bash
export PATH="~/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:~/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH"
node --version
pnpm --version
```

Expected: Node `v24.14.0` and pnpm `11.9.0`.

```json
{
  "name": "wilwatikta",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "packageManager": "pnpm@11.9.0",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

Use strict TypeScript with `target: "ES2022"`, `module: "ESNext"`, `moduleResolution: "Bundler"`, `resolveJsonModule: true`, `noUncheckedIndexedAccess: true`, and DOM libraries. Configure Vitest to include `tests/unit/**/*.test.ts`.

- [ ] **Step 2: Create the single-canvas shell and original-prompt journal**

Create an accessible `index.html` with `#app`, and keep gameplay text in the start/pause overlay rather than on the canvas. Create `progress.md` beginning exactly with:

```markdown
Original prompt: Build a first-person HTML walking game closely matching Lentils’ Hoshi-no-Tani CodePen, transformed into a living Majapahit-era East Java world with rice fields, village, market, terracotta architecture, volumetric 3D NPCs, and a browser harness/iteration loop. The final build must also be reviewed by the user's Claude Code Opus 5.

## Current status

- Approved design and implementation plan committed.
- Next: scaffold the Vite/TypeScript/Three.js application and capture the audited CodePen source.
```

Add `node_modules/`, `dist/`, `output/`, `.DS_Store`, and local Vite logs to `.gitignore`.

- [ ] **Step 3: Preserve and quarantine the approved raw-source snapshot**

The user approved the raw-source fallback on 2026-07-30 after CodePen's logged-in archive export proved unavailable. The controller downloaded the public files through the read-only CodePen editor's own **Download** action and made them available at:

- `~/Downloads/index.html`
- `~/Downloads/style.css`
- `~/Downloads/script.js`
- `~/Downloads/package.json`

Copy those bytes without modification into `third_party/hoshi-no-tani/raw/`. Before running any downloaded code, inspect file sizes, remote URLs, imports, fonts, images, audio, and model references:

```bash
wc -c third_party/hoshi-no-tani/raw/*
rg -n "https?://|@import|url\\(|fetch\\(|Audio|\\.glb|\\.gltf|\\.png|\\.jpg|\\.mp3|\\.wav" third_party/hoshi-no-tani/raw
```

Record the licensing evidence URLs in `SOURCE.md`:

- `https://blog.codepen.io/docs/pens/licensing/`
- `https://blog.codepen.io/docs/live-view/raw-file-urls/`

CodePen documents public Pens as MIT licensed, but that does not license unrelated remote media. Stop and report the exact reference if any imported asset or dependency has unclear provenance.

- [ ] **Step 4: Write the failing source-manifest test**

```ts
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
```

- [ ] **Step 5: Run the test and verify the expected failure**

Run: `pnpm test -- tests/unit/legal/sourceManifest.test.ts`

Expected: FAIL because `src/legal/sourceManifest.ts` does not exist.

- [ ] **Step 6: Generate and expose the exact source manifest**

Create `scripts/capture-source-manifest.mjs`:

```js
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
```

Run: `node scripts/capture-source-manifest.mjs`

Create `src/legal/sourceManifest.ts`:

```ts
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

export const sourceManifest = manifest satisfies SourceManifest;
```

Write `third_party/hoshi-no-tani/SOURCE.md` with the exact manifest data, the two CodePen evidence URLs, the user-approved fallback decision, and a statement that no archive-specific copyright year or license file was invented. Add Lentils, the Pen URL, the per-file hashes, canonical snapshot hash, CodePen MIT evidence URL, and a clear transformed-work statement to `NOTICE.md`. Use the standard MIT text for project-owned code in the root `LICENSE`.

- [ ] **Step 7: Verify legal metadata, build shell, and record progress**

Run:

```bash
pnpm test -- tests/unit/legal/sourceManifest.test.ts
pnpm build
git diff --check
```

Expected: test PASS, build PASS, and no whitespace errors. Append the audit result and any excluded external assets to `progress.md`.

- [ ] **Step 8: Commit**

```bash
git add package.json pnpm-lock.yaml tsconfig.json vite.config.ts .gitignore index.html src progress.md LICENSE NOTICE.md scripts third_party tests
git commit -m "chore: scaffold Wilwatikta and preserve source attribution"
```

---

### Task 2: Deterministic Simulation Loop and Browser Test Contract

**Files:**
- Create: `src/engine/simulation/GameSnapshot.ts`
- Create: `src/engine/simulation/FixedStepLoop.ts`
- Create: `src/world/WorldTypes.ts`
- Create: `src/types/window.d.ts`
- Create: `src/harness/HarnessBridge.ts`
- Create: `src/GameApp.ts`
- Modify: `src/main.ts`
- Test: `tests/unit/engine/FixedStepLoop.test.ts`
- Test: `tests/unit/harness/HarnessBridge.test.ts`
- Modify: `progress.md`

**Interfaces:**
- Produces: `SimulationRuntime.update(dtSeconds)`, `render(alpha)`, and `snapshot()`.
- Produces: `FixedStepLoop.start()`, `stop()`, and `advance(ms)`.
- Produces: `window.render_game_to_text(): string` and `window.advanceTime(ms): Promise<void>`.

- [ ] **Step 1: Write failing fixed-step tests**

```ts
import { describe, expect, it, vi } from "vitest";
import { FixedStepLoop } from "../../../src/engine/simulation/FixedStepLoop";

describe("FixedStepLoop", () => {
  it("advances simulation in exact 60 Hz steps", () => {
    const update = vi.fn();
    const render = vi.fn();
    const loop = new FixedStepLoop({ update, render }, 1 / 60);

    loop.advance(100);

    expect(update).toHaveBeenCalledTimes(6);
    expect(update).toHaveBeenLastCalledWith(1 / 60);
    expect(render).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run the focused test**

Run: `pnpm test -- tests/unit/engine/FixedStepLoop.test.ts`

Expected: FAIL because `FixedStepLoop` does not exist.

- [ ] **Step 3: Implement the fixed-step loop**

Use this public contract:

```ts
export interface StepTarget {
  update(dtSeconds: number): void;
  render(alpha: number): void;
}

export class FixedStepLoop {
  private running = false;
  private accumulator = 0;
  private previousMs = 0;

  constructor(
    private readonly target: StepTarget,
    private readonly fixedDt = 1 / 60,
  ) {}

  start(): void;
  stop(): void;
  advance(ms: number): void;
}
```

`advance(ms)` converts milliseconds to rounded fixed steps, calls `update(fixedDt)` once per step, and renders once. The animation-frame path caps a single elapsed interval at 250 ms to prevent a hidden tab from triggering an update spiral.

- [ ] **Step 4: Define the concise game snapshot**

```ts
// src/world/WorldTypes.ts
export type ZoneId =
  | "paddies"
  | "village"
  | "market"
  | "craft-yard"
  | "gate"
  | "petirtaan"
  | "bamboo";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// src/engine/simulation/GameSnapshot.ts
import type { ZoneId } from "../../world/WorldTypes";

export type GameMode = "loading" | "ready" | "paused" | "error";

export interface GameSnapshot {
  coordinateSystem: "right-handed metres: +x east, +y up, -z north";
  mode: GameMode;
  scenario: string;
  player: {
    position: { x: number; y: number; z: number };
    velocity: { x: number; y: number; z: number };
    grounded: boolean;
    zone: ZoneId;
  };
  world: {
    timeOfDay: number;
    windStrength: number;
    visibleLandmarks: string[];
  };
  npcs: Array<{
    id: string;
    role: string;
    state: string;
    zone: ZoneId;
    lod: "near" | "mid" | "far";
    position: { x: number; y: number; z: number };
  }>;
  performance: { fps: number; drawCalls: number; triangles: number };
  error?: { code: string; message: string };
}
```

Only visible or player-relevant NPCs belong in the snapshot; do not append history.

- [ ] **Step 5: Write and implement the harness-contract test**

Test that installing the bridge serializes the runtime snapshot and advances exactly six steps for 100 ms:

```ts
const target = {
  update: vi.fn(),
  render: vi.fn(),
  snapshot: () => readySnapshot,
};
const loop = new FixedStepLoop(target);
installHarnessBridge(window, target, loop);

expect(JSON.parse(window.render_game_to_text())).toEqual(readySnapshot);
await window.advanceTime(100);
expect(target.update).toHaveBeenCalledTimes(6);
```

Declare the two functions in `src/types/window.d.ts`. `installHarnessBridge` must replace the web-game client’s initial time shim after app boot and return a disposer that removes both globals.

- [ ] **Step 6: Compose the temporary `GameApp` shell**

`GameApp` implements `update`, `render`, and `snapshot`. For this task it returns a valid `loading` snapshot, switches to `ready` after `initialize()`, and clears the canvas with a warm non-black color. `src/main.ts` creates exactly one canvas, mounts it under `#app`, installs the bridge, and starts the loop.

- [ ] **Step 7: Verify unit tests and the first browser capture**

Run:

```bash
pnpm test -- tests/unit/engine/FixedStepLoop.test.ts tests/unit/harness/HarnessBridge.test.ts
pnpm build
pnpm dev -- --host 127.0.0.1
```

With the dev server active, run:

```bash
node ~/.codex/skills/develop-web-game/scripts/web_game_playwright_client.js \
  --url http://127.0.0.1:5173 \
  --actions-json '{"steps":[{"buttons":[],"frames":6}]}' \
  --iterations 1 \
  --screenshot-dir output/web-game/task-02
```

Inspect `output/web-game/task-02/state-0.json`, confirm no `errors-0.json`, and open `shot-0.png`. Append the result to `progress.md`.

- [ ] **Step 8: Commit**

```bash
git add src tests progress.md
git commit -m "feat: add deterministic simulation and test bridge"
```

---

### Task 3: Painterly Reference Rendering Slice

**Files:**
- Create: `src/engine/render/RendererSystem.ts`
- Create: `src/engine/render/PainterlyPipeline.ts`
- Create: `src/engine/render/SceneEnvironment.ts`
- Create: `src/world/wind/WindField.ts`
- Create: `src/world/terrain/TerrainField.ts`
- Create: `src/world/vegetation/VegetationField.ts`
- Modify: `src/GameApp.ts`
- Test: `tests/unit/world/WindField.test.ts`
- Test: `tests/unit/world/TerrainField.test.ts`
- Modify: `progress.md`

**Interfaces:**
- Produces: `WindField.sample(x, z, timeSeconds): WindSample`.
- Produces: `TerrainField.heightAt(x, z): number`.
- Produces: `RendererSystem.scene`, `camera`, `canvas`, `render()`, `resize()`, and `stats()`.

- [ ] **Step 1: Audit the reference rendering before porting**

Read the preserved HTML, CSS, JavaScript, shader code, and package imports. Record in `progress.md`:

- Exact tone mapper, exposure, fog model, and post-processing passes
- Grass geometry and instancing strategy
- Wind uniforms and displacement formula
- Camera field of view, movement speed, and near/far planes
- Every external dependency or remote asset

Port concepts only from audited MIT-covered files. Do not edit the preserved raw snapshot.

- [ ] **Step 2: Write failing wind and terrain tests**

```ts
it("returns deterministic traveling gusts", () => {
  const wind = new WindField(1365);
  expect(wind.sample(12, -8, 4.5)).toEqual(wind.sample(12, -8, 4.5));
  expect(wind.sample(12, -8, 4.5)).not.toEqual(wind.sample(12, -8, 5.5));
});

it("keeps the authored route surface stable", () => {
  const terrain = new TerrainField(1365);
  expect(terrain.heightAt(0, 0)).toBeCloseTo(0, 4);
  expect(Number.isFinite(terrain.heightAt(340, -70))).toBe(true);
});
```

- [ ] **Step 3: Implement deterministic wind and terrain sampling**

Use a combined gust field:

```ts
const waveA = Math.sin(x * 0.018 + z * 0.011 - timeSeconds * 0.85);
const waveB = Math.sin(x * -0.009 + z * 0.024 - timeSeconds * 0.43 + phase);
const envelope = 0.5 + 0.5 * Math.sin(timeSeconds * 0.17 + phase * 0.5);
const strength = clamp01(0.42 + waveA * 0.22 + waveB * 0.14 + envelope * 0.18);
```

Return direction and strength without using `Math.random()`. `TerrainField` combines low-amplitude seeded noise with authored flattening around route and landmark anchors.

- [ ] **Step 4: Implement the Three.js renderer and painterly pipeline**

Create one `WebGLRenderer` with:

- sRGB output
- ACES filmic tone mapping
- capped pixel ratio from quality settings
- soft shadows
- late-afternoon directional light
- hemisphere fill
- exponential fog
- a restrained bloom/color-grade pipeline ported from the audited source

`RendererSystem.stats()` returns current draw calls and triangles from `renderer.info.render`.

- [ ] **Step 5: Implement instanced terrain vegetation**

Create chunked `InstancedMesh` grass and rice blades from simple volumetric or crossed-plane geometry. Inject wind displacement into the material shader so world position, time, seeded phase, and `WindField` strength create broad traveling waves. Keep a stable base at ground level and vary height/color with deterministic per-instance data.

Create a benchmark scene with:

- Dense foreground grass
- A readable walking corridor
- Rounded low-poly rocks
- Layered volcanic silhouettes
- Warm sun and pale haze
- No Japanese structures or rail content

- [ ] **Step 6: Run unit, build, and visual checks**

Run the focused tests and build. Then run the web-game client into `output/web-game/task-03`, inspect `state-0.json`, confirm no errors, and open the screenshot.

Compare the screenshot directly with the Lentils Pen at the same late-afternoon mood. Adjust only one of exposure, fog density, grass density, wind amplitude, or bloom per rerun; record accepted values in `progress.md`.

- [ ] **Step 7: Commit**

```bash
git add src tests progress.md
git commit -m "feat: establish painterly wind-driven landscape"
```

---

### Task 4: First-Person Movement, Collision, and Fullscreen

**Files:**
- Modify: `index.html`
- Create: `src/player/InputState.ts`
- Create: `src/player/PlayerCollision.ts`
- Create: `src/player/PlayerController.ts`
- Modify: `src/GameApp.ts`
- Modify: `src/style.css`
- Test: `tests/unit/player/PlayerController.test.ts`
- Test: `tests/unit/player/PlayerCollision.test.ts`
- Modify: `progress.md`

**Interfaces:**
- Consumes: `TerrainField.heightAt()`.
- Produces: `PlayerController.update(dt, input)`, `position`, `velocity`, `grounded`, `yaw`, and `pitch`.
- Produces: `PlayerCollision.resolve(position, radius, height): CollisionResult`.

- [ ] **Step 1: Write failing movement and collision tests**

```ts
it("moves at 1.75 metres per second at normal speed", () => {
  const player = createTestPlayer();
  player.update(1, { forward: 1, strafe: 0, sprint: false });
  expect(player.position.z).toBeCloseTo(-1.75, 3);
});

it("cannot cross a registered solid collider", () => {
  const collision = createCollisionWithBox({ minX: -1, maxX: 1, minZ: -4, maxZ: -2 });
  const result = collision.resolve({ x: 0, y: 0, z: -3 }, 0.35, 1.7);
  expect(result.position.z).toBeGreaterThanOrEqual(-1.65);
});
```

- [ ] **Step 2: Implement input normalization**

Map `W`/ArrowUp, `S`/ArrowDown, `A`/ArrowLeft, and `D`/ArrowRight into normalized forward/strafe axes. Map `Shift` to faster walking, `Esc` to pause/release pointer lock, and `F` to fullscreen. Clear held keys on `blur` and `visibilitychange`.

- [ ] **Step 3: Implement grounded movement**

Use these defaults:

```ts
export const DEFAULT_MOVEMENT = {
  walkSpeed: 1.75,
  fastWalkSpeed: 2.65,
  acceleration: 10,
  deceleration: 12,
  radius: 0.35,
  height: 1.7,
  eyeHeight: 1.58,
  maxPitchRadians: Math.PI * 0.47,
} as const;
```

Move relative to yaw, apply acceleration/deceleration, resolve horizontal colliders, and snap to `TerrainField.heightAt(x, z)`. If terrain lookup is invalid or the player falls below the safety floor, return them to the latest safe spawn.

- [ ] **Step 4: Add the temporary start control, pointer lock, reduced head motion, and fullscreen**

Add a minimal `#start-button` overlay to `index.html`; Task 8 will replace its presentation with `AppShell` while preserving the selector. Clicking it requests pointer lock only after the app is ready. Mouse deltas update yaw/pitch. Head motion is a small speed-based sinusoid and must be exactly zero when reduced motion is enabled. `F` toggles fullscreen and calls renderer resize; `Esc` exits fullscreen through browser behavior and releases pointer lock.

- [ ] **Step 5: Verify the full interaction chain**

Run unit tests. Start the app, click the start button, walk forward and turn, release with `Esc`, resume, toggle fullscreen with `F`, and confirm:

- visual movement matches snapshot position
- collision blocks major test objects
- pitch stays clamped
- pausing stops player movement
- resizing preserves correct canvas/input coordinates
- no console error appears

Use short web-game client bursts with ArrowUp/ArrowLeft and intentional empty-frame pauses. Open the resulting gameplay screenshot, not only the start screen.

- [ ] **Step 6: Commit**

```bash
git add src tests progress.md
git commit -m "feat: add grounded first-person exploration"
```

---

### Task 5: Seamless Majapahit World Route and Landmarks

**Files:**
- Create: `src/world/WorldDefinition.ts`
- Create: `src/world/ActivityAnchorDefinition.ts`
- Create: `src/world/buildWilwatiktaWorld.ts`
- Create: `src/world/zones/ZoneTracker.ts`
- Create: `src/world/navigation/NavGraph.ts`
- Create: `src/harness/ScenarioRegistry.ts`
- Create: `src/npc/NpcRole.ts`
- Create: `src/world/landmarks/HouseFactory.ts`
- Create: `src/world/landmarks/MarketFactory.ts`
- Create: `src/world/landmarks/SplitGateFactory.ts`
- Create: `src/world/landmarks/PetirtaanFactory.ts`
- Modify: `src/GameApp.ts`
- Test: `tests/unit/world/WorldDefinition.test.ts`
- Test: `tests/unit/world/NavGraph.test.ts`
- Test: `tests/unit/harness/ScenarioRegistry.test.ts`
- Modify: `progress.md`

**Interfaces:**
- Produces: `WORLD_ROUTE`, `WORLD_ZONES`, `SPAWNS`, and `LANDMARKS`.
- Produces: `NavGraph.findPath(startNodeId, endNodeId): readonly Vec3[]`.
- Produces: `ZoneTracker.zoneAt(position): ZoneId`.
- Produces: initial deterministic `paddies`, `village`, `market-peak`, `gate`, and `petirtaan` scenario spawns.

- [ ] **Step 1: Write the route-duration and connectivity tests**

Define the primary centerline in metres:

```ts
export const WORLD_ROUTE = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: -160 },
  { x: 130, y: 0, z: -260 },
  { x: 280, y: 0, z: -210 },
  { x: 340, y: 0, z: -70 },
  { x: 250, y: 0, z: 90 },
  { x: 100, y: 0, z: 140 },
  { x: 0, y: 0, z: 0 },
] as const;
```

Test that the route is closed, every consecutive pair is connected in `NavGraph`, and `routeLength / 1.75` is between 480 and 720 seconds.

- [ ] **Step 2: Implement typed zones, spawns, and route data**

Create bounding polygons or boxes for paddies, village, market, craft yard, gate, petirtaan, and bamboo. Define exact scenario spawns facing the important sightline in each zone. Add three optional branches that reconnect to the primary graph.

- [ ] **Step 3: Implement navigation and zone lookup**

Use an adjacency-list graph with deterministic A* cost and stable neighbor ordering. `findPath` returns world points including the exact start/end nodes. `ZoneTracker` selects the smallest containing zone and falls back to the nearest route zone when a position lies on a boundary.

- [ ] **Step 4: Add deterministic named spawn scenarios**

Parse `scenario` and `seed` from the URL. Each initial scenario chooses one of the typed `SPAWNS`, a fixed camera yaw, late-afternoon time, and wind strength. Test that resolving the same name/seed twice returns identical data and that invalid values fall back to `paddies` and seed `1365`.

- [ ] **Step 5: Build original low-poly landmarks**

Create the shared role and anchor-definition types before the landmark factories:

```ts
// src/npc/NpcRole.ts
export type NpcRole =
  | "vendor"
  | "buyer"
  | "porter"
  | "farmer"
  | "resident"
  | "craft-worker"
  | "guard"
  | "traveler";

// src/world/ActivityAnchorDefinition.ts
import type { NpcRole } from "../npc/NpcRole";
import type { Vec3 } from "./WorldTypes";

export type ActivityKind =
  | "sell"
  | "browse"
  | "unload"
  | "craft"
  | "rest"
  | "watch"
  | "fetch-water"
  | "converse";

export interface ActivityAnchorDefinition {
  id: string;
  kind: ActivityKind;
  position: Vec3;
  facingRadians: number;
  capacity: number;
  allowedRoles: readonly NpcRole[];
  durationSeconds: readonly [number, number];
  pairGroup?: string;
}
```

Each factory returns a `THREE.Group` plus colliders and activity-anchor descriptors:

```ts
export interface LandmarkBuild {
  root: THREE.Group;
  colliders: readonly BoxCollider[];
  anchors: readonly ActivityAnchorDefinition[];
}
```

Build:

- timber/bamboo/thatch village houses
- market stalls, counters, baskets, vessels, produce, and shade cloth
- a red-brick split gate with stepped massing
- a terracotta craft yard
- a `petirtaan`-inspired water enclosure

Use project-owned procedural geometry and palette data. Do not copy the reference scene’s Japanese landmarks.

- [ ] **Step 6: Assemble the route and natural boundaries**

`buildWilwatiktaWorld` places terrain flattening, irrigation, dike paths, landmarks, vegetation zones, volcanic silhouettes, water, and hidden safety colliders. Chunk vegetation so only nearby chunks remain detailed. Keep the market visible as a destination without revealing every later landmark at the start.

- [ ] **Step 7: Verify every named location visually**

Run unit tests and build. Use scenario query parameters to capture paddies, village, market, gate, and petirtaan. For every scenario:

1. run the web-game client
2. read the state JSON and confirm the expected zone
3. check the console-error file is absent
4. open the screenshot
5. record visual problems in `progress.md`
6. fix and rerun before moving to the next scenario

- [ ] **Step 8: Commit**

```bash
git add src tests progress.md
git commit -m "feat: build the seamless Majapahit walking route"
```

---

### Task 6: Modular Volumetric 3D Villagers and Animation

**Files:**
- Create: `src/npc/appearance/CharacterPalette.ts`
- Create: `src/npc/appearance/CharacterFactory.ts`
- Create: `src/npc/animation/NpcAnimator.ts`
- Modify: `src/world/landmarks/MarketFactory.ts`
- Test: `tests/unit/npc/CharacterFactory.test.ts`
- Test: `tests/unit/npc/NpcAnimator.test.ts`
- Modify: `progress.md`

**Interfaces:**
- Produces: `createCharacter(variant): CharacterRig`.
- Produces: `NpcAnimator.apply(rig, clip, phase, speed): void`.

- [ ] **Step 1: Write the volumetric-character test**

```ts
it("creates an articulated character with real depth and no sprites", () => {
  const rig = createCharacter(makeVariant(1365));
  const box = new THREE.Box3().setFromObject(rig.root);
  let sprites = 0;
  rig.root.traverse((object) => {
    if ((object as THREE.Sprite).isSprite) sprites += 1;
  });

  expect(box.max.x - box.min.x).toBeGreaterThan(0.35);
  expect(box.max.y - box.min.y).toBeGreaterThan(1.3);
  expect(box.max.z - box.min.z).toBeGreaterThan(0.25);
  expect(sprites).toBe(0);
  expect(Object.keys(rig.joints)).toEqual(
    expect.arrayContaining(["hips", "head", "leftArm", "rightArm", "leftLeg", "rightLeg"]),
  );
});
```

- [ ] **Step 2: Define deterministic appearance variants**

```ts
export interface CharacterVariant {
  seed: number;
  height: number;
  shoulderScale: number;
  skin: number;
  upperCloth: number;
  wrappedCloth: number;
  hairStyle: "tied" | "cropped" | "covered";
  accessory: "none" | "basket" | "pole-load" | "vessel" | "tool";
}
```

Use shared geometry and material pools. Variation comes from seeded values, not frame-time randomness.

- [ ] **Step 3: Build the articulated low-poly rig**

Use nested `THREE.Group` pivots for hips, torso, neck/head, arms, forearms, legs, and feet. Use faceted cylinders, spheres, and custom garment geometry with actual thickness. Put wrapped cloth and upper layers over the body volume. Accessories attach to named hand, shoulder, or head sockets.

The character factory returns:

```ts
export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  joints: Record<
    "hips" | "head" | "leftArm" | "rightArm" | "leftLeg" | "rightLeg",
    THREE.Group
  >;
  sockets: Record<"leftHand" | "rightHand" | "shoulder" | "head", THREE.Object3D>;
}
```

- [ ] **Step 4: Write and implement animation sampling**

Test that walk phases `0` and `0.25` produce different opposing arm/leg rotations, idle remains bounded, and carrying a pole reduces arm swing.

Implement named clips:

```ts
export type NpcClip =
  | "idle"
  | "walk"
  | "browse"
  | "arrange"
  | "carry"
  | "unload"
  | "craft"
  | "talk"
  | "listen"
  | "sit"
  | "stand"
  | "yield";
```

Locomotion phase advances from distance traveled, not only elapsed time, to limit foot sliding.

- [ ] **Step 5: Place a close-range character lineup**

Add a development-only market lineup containing at least six silhouettes, multiple heights, garments, hair shapes, and accessories. Walk around them in first person and verify heads, bodies, limbs, cloth, and props remain volumetric from the front, side, and back.

Capture and open near, mid, and far screenshots. Confirm the same volumetric geometry reads correctly at each distance; Task 7 adds the optimized LOD variants.

- [ ] **Step 6: Commit**

```bash
git add src tests progress.md
git commit -m "feat: add volumetric articulated Majapahit villagers"
```

---

### Task 7: NPC Schedules, Activity Anchors, Navigation, and Crowd Density

**Files:**
- Create: `src/npc/behavior/ActivityAnchor.ts`
- Create: `src/npc/behavior/AnchorRegistry.ts`
- Create: `src/npc/behavior/NpcSchedule.ts`
- Create: `src/npc/behavior/roleSchedules.ts`
- Create: `src/npc/behavior/NpcBrain.ts`
- Create: `src/world/navigation/LocalAvoidance.ts`
- Create: `src/npc/CrowdManager.ts`
- Modify: `src/GameApp.ts`
- Test: `tests/unit/npc/AnchorRegistry.test.ts`
- Test: `tests/unit/npc/NpcBrain.test.ts`
- Test: `tests/unit/npc/CrowdManager.test.ts`
- Test: `tests/unit/world/LocalAvoidance.test.ts`
- Modify: `progress.md`

**Interfaces:**
- Consumes: landmark `ActivityAnchorDefinition[]`, `NavGraph`, `CharacterFactory`, and `NpcAnimator`.
- Produces: deterministic `CrowdManager.update(dt, playerPosition)` and `snapshotVisible()`.

- [ ] **Step 1: Write failing anchor-reservation tests**

```ts
it("never grants one activity slot to two NPCs", () => {
  const registry = new AnchorRegistry([browseAnchor("stall-a", 1)]);
  expect(registry.reserve("stall-a", "buyer-1")).toBe(true);
  expect(registry.reserve("stall-a", "buyer-2")).toBe(false);
  registry.release("stall-a", "buyer-1");
  expect(registry.reserve("stall-a", "buyer-2")).toBe(true);
});
```

Also test that a paired conversation reserves both participant slots atomically and rolls back both reservations if either slot is unavailable.

- [ ] **Step 2: Implement runtime activity-anchor reservations**

```ts
export interface ActivityAnchor {
  readonly definition: ActivityAnchorDefinition;
  readonly occupants: ReadonlySet<string>;
}
```

Import the definition from `src/world/ActivityAnchorDefinition.ts` and the role union from `src/npc/NpcRole.ts`. Reservations are owned by NPC ID and are always released on interruption, despawn, or schedule change.

- [ ] **Step 3: Write role-schedule state-transition tests**

For each role, advance a fixed seed and assert a purposeful sequence:

- vendor: arrange → sell → talk/rest → sell
- buyer: enter → browse multiple stalls → exchange → leave
- porter: collect → carry → unload → rest
- farmer: field → deliver → converse → return
- resident: fetch water → greet → home
- craft worker: craft → unload → rest
- guard: patrol → watch → patrol
- traveler: enter → observe/browse → leave

No role may remain in an unrestricted random-wander state.

- [ ] **Step 4: Implement `NpcBrain`**

Use this state union:

```ts
export type NpcState =
  | { type: "entering"; targetNode: string }
  | { type: "walking"; path: readonly Vec3[]; waypoint: number }
  | { type: "aligning"; anchorId: string }
  | { type: "acting"; anchorId: string; clip: NpcClip; remaining: number }
  | { type: "waiting"; remaining: number }
  | { type: "leaving"; targetNode: string };
```

Transitions use seeded duration ranges and stable anchor ordering. If a desired anchor is busy, the NPC waits briefly or selects the next role-compatible anchor; it does not overlap the occupant.

- [ ] **Step 5: Implement local avoidance**

`computeAvoidanceVelocity(self, neighbors, desiredVelocity)` adds short-range separation, predicts head-on conflicts, and favors a consistent side-step direction derived from NPC IDs. Cap correction so it cannot reverse purposeful travel except at immediate collision distance.

Test head-on, crossing, stationary-player, and porter-wide-clearance cases.

- [ ] **Step 6: Implement the crowd manager and 3D LOD**

Spawn deterministic populations by zone:

- paddies: 0–3
- village: 3–7
- market: 12–20
- craft yard/gate: 4–8
- petirtaan/bamboo: 0–4

LOD distances:

- near: `0–18 m`, full animation and player reactions
- mid: `18–45 m`, reduced update rate and simplified animation
- far: `>45 m`, lower-detail volumetric mesh and reduced behavior rate

Near walkers glance, yield, or sidestep when the player enters their path. No NPC opens a dialogue menu.

- [ ] **Step 7: Run deterministic and visual crowd verification**

Run unit tests twice with the same seed and compare snapshots. Launch `market-peak` for at least three harness iterations with short movement bursts and pauses. Confirm:

- state reports 12–20 active NPCs
- at least four NPCs concurrently perform non-walking actions
- no duplicate active anchor reservations
- porters carry visible loads
- screenshots show different silhouettes and no flat characters
- the player can walk through the market without sustained blockage
- no console errors occur

Open every latest screenshot before accepting the task.

- [ ] **Step 8: Commit**

```bash
git add src tests progress.md
git commit -m "feat: populate the market with purposeful NPC routines"
```

---

### Task 8: Atmospheric Audio, Start/Pause UI, and Accessibility

**Files:**
- Create: `src/engine/settings/GameSettings.ts`
- Create: `src/audio/ZoneMixer.ts`
- Create: `src/audio/AudioDirector.ts`
- Create: `src/ui/AppShell.ts`
- Modify: `src/GameApp.ts`
- Modify: `src/main.ts`
- Modify: `src/style.css`
- Create: `docs/ASSET_PROVENANCE.md`
- Test: `tests/unit/engine/GameSettings.test.ts`
- Test: `tests/unit/audio/ZoneMixer.test.ts`
- Test: `tests/unit/ui/AppShell.test.ts`
- Modify: `progress.md`

**Interfaces:**
- Produces: validated `GameSettings`.
- Consumes: current `ZoneId`, wind strength, player velocity, and NPC activity.
- Produces: `AudioDirector.unlock()`, `update()`, `setMuted()`, and `dispose()`.

- [ ] **Step 1: Write settings-validation tests**

```ts
it("repairs invalid stored settings", () => {
  const parsed = parseSettings({
    quality: "impossible",
    masterVolume: 4,
    mouseSensitivity: -2,
    reducedMotion: "no",
  });
  expect(parsed).toEqual({
    quality: "medium",
    masterVolume: 1,
    mouseSensitivity: 0.5,
    fieldOfView: 78,
    reducedMotion: false,
    reticle: false,
  });
});
```

- [ ] **Step 2: Implement settings and accessible app shell**

Create a start overlay with `#start-button`, concise controls, quality, volume/mute, sensitivity, FOV, reduced head motion, and reticle. Create a pause panel shown on pointer-lock loss. Labels must be keyboard reachable and the status region must announce loading/error state.

Put `// @vitest-environment jsdom` at the top of `AppShell.test.ts` so keyboard focus, labels, and status updates run in the installed DOM test environment.

Do not render a permanent HUD during normal walking.

- [ ] **Step 3: Write and implement zone mixing**

Test that moving from paddies to market over two seconds monotonically fades field ambience down and market ambience up without exceeding a combined gain of `1`.

Implement buses for:

- wind/vegetation
- insects/birds
- irrigation/water
- footsteps
- settlement bed
- spatial market voices and work sounds

Use browser-generated filtered noise/oscillator layers for the first wind, insect, and water beds. Add only project-owned or explicitly licensed audio files for voices and specific sounds.

- [ ] **Step 4: Add spatial emitters and graceful audio failure**

Market stalls and active NPC actions publish spatial audio events with concurrency limits. A failed `AudioContext` or denied unlock sets `audioAvailable: false`, leaves walking functional, and shows a non-blocking settings message. Muting must immediately set master gain to zero.

- [ ] **Step 5: Document every asset**

For each file in `public/assets`, record filename, creator, creation method, source URL if any, license, modification, and where it is used. Generated project-owned files are labeled as such. Do not ship a file without a provenance row.

- [ ] **Step 6: Verify UI and audio interaction sequences**

Test:

- initial start with keyboard and mouse
- audio unlock only after user gesture
- mute/unmute
- pause/resume after `Esc`
- invalid stored settings recovery
- reduced motion removing head movement
- FOV and quality changes resizing correctly
- tab hiding pausing nonessential work

Run the web-game client past `#start-button`, capture gameplay, inspect state/errors/screenshot, and record results.

- [ ] **Step 7: Commit**

```bash
git add src tests docs/ASSET_PROVENANCE.md progress.md
git commit -m "feat: add atmospheric audio and accessible controls"
```

---

### Task 9: Quality Presets, Performance Adaptation, and Failure Recovery

**Files:**
- Create: `src/engine/quality/PerformanceMonitor.ts`
- Create: `src/engine/quality/QualityController.ts`
- Create: `src/engine/resources/AssetManager.ts`
- Modify: `src/engine/render/RendererSystem.ts`
- Modify: `src/world/vegetation/VegetationField.ts`
- Modify: `src/npc/CrowdManager.ts`
- Modify: `src/ui/AppShell.ts`
- Test: `tests/unit/engine/PerformanceMonitor.test.ts`
- Test: `tests/unit/engine/QualityController.test.ts`
- Test: `tests/unit/engine/AssetManager.test.ts`
- Modify: `progress.md`

**Interfaces:**
- Produces: `PerformanceMonitor.pushFrame(durationMs)` and rolling metrics.
- Produces: `QualityController.current`, `apply(preset)`, and `recommend(metrics)`.
- Produces: `AssetManager.loadRequired()` and `loadOptional()` with typed failures.

- [ ] **Step 1: Write the adaptive-quality tests**

```ts
it("recommends a lower preset after sustained sub-45 fps performance", () => {
  const monitor = new PerformanceMonitor(180);
  for (let i = 0; i < 180; i += 1) monitor.pushFrame(25);
  expect(new QualityController("high").recommend(monitor.metrics())).toBe("medium");
});

it("does not oscillate after one slow frame", () => {
  const monitor = new PerformanceMonitor(180);
  monitor.pushFrame(60);
  for (let i = 0; i < 179; i += 1) monitor.pushFrame(16.7);
  expect(new QualityController("medium").recommend(monitor.metrics())).toBe("medium");
});
```

- [ ] **Step 2: Implement exact quality levers**

```ts
export const QUALITY_PRESETS = {
  low: { pixelRatio: 0.85, shadowMap: 512, grassDensity: 0.45, npcNear: 12, npcMid: 30, particles: 0.35 },
  medium: { pixelRatio: 1.15, shadowMap: 1024, grassDensity: 0.72, npcNear: 18, npcMid: 45, particles: 0.65 },
  high: { pixelRatio: 1.5, shadowMap: 2048, grassDensity: 1, npcNear: 24, npcMid: 60, particles: 1 },
} as const;
```

Cap pixel ratio regardless of device value. Change quality only after a sustained sample and show a reversible recommendation before automatically reducing it.

- [ ] **Step 3: Add chunk visibility and update budgets**

Cull vegetation chunks outside the camera distance/frustum, lower NPC update frequency by LOD, reuse vectors and matrices in frame loops, and keep repeated props instanced. Record draw calls and triangles in `GameSnapshot.performance`.

The Medium working target is fewer than 250 steady-state draw calls in the `market-peak` scenario.

- [ ] **Step 4: Implement typed asset and WebGL failures**

Required asset failure moves the app to:

```ts
{ mode: "error", error: { code: "REQUIRED_ASSET_FAILED", message: safeMessage } }
```

Optional asset failure logs once and substitutes a documented material, silent audio emitter, or simple geometry. Missing WebGL shows an accessible explanation instead of a blank canvas. Pointer-lock denial leaves click-to-retry controls visible.

- [ ] **Step 5: Profile and visually verify all presets**

For low, medium, and high:

- launch `market-peak`
- run three harness iterations
- inspect state JSON for FPS/draw calls/triangles
- confirm no error file
- open the screenshot
- verify people remain volumetric and the reference’s visual character survives

Record machine, browser, viewport, pixel ratio, median FPS, worst sustained frame window, draw calls, and triangles in `progress.md`.

- [ ] **Step 6: Commit**

```bash
git add src tests progress.md
git commit -m "feat: add adaptive quality and resilient loading"
```

---

### Task 10: Named Harness Scenarios and Full Visual Regression Loop

**Files:**
- Modify: `src/harness/ScenarioRegistry.ts`
- Modify: `src/harness/HarnessBridge.ts`
- Create: `tests/harness/actions/paddies-walk.json`
- Create: `tests/harness/actions/market-walk.json`
- Create: `tests/harness/actions/gate-walk.json`
- Create: `tests/harness/actions/petirtaan-walk.json`
- Create: `docs/TESTING.md`
- Modify: `tests/unit/harness/ScenarioRegistry.test.ts`
- Modify: `progress.md`

**Interfaces:**
- Produces: scenario query contract with a registered scenario name, integer seed, and `harness=1`.
- Produces: deterministic scenarios `paddies`, `village`, `market-peak`, `gate`, `petirtaan`, and `full-loop`.

- [ ] **Step 1: Extend the scenario tests for the complete registry**

```ts
it.each(["paddies", "village", "market-peak", "gate", "petirtaan", "full-loop"])(
  "resolves %s deterministically",
  (name) => {
    expect(resolveScenario(name, 1365)).toEqual(resolveScenario(name, 1365));
  },
);

it("market-peak requests an in-range crowd", () => {
  expect(resolveScenario("market-peak", 1365).crowdCount).toBeGreaterThanOrEqual(12);
  expect(resolveScenario("market-peak", 1365).crowdCount).toBeLessThanOrEqual(20);
});
```

- [ ] **Step 2: Extend scenario boot overrides**

Each scenario sets spawn, look direction, time, wind, crowd count, and quality. Invalid scenario/seed values fall back to `paddies`/`1365` and are reported in the snapshot.

Mutation commands such as teleport, set wind, and set crowd count are installed only when `import.meta.env.DEV && harness=1`. `render_game_to_text` remains available in production as read-only concise state.

- [ ] **Step 3: Create exact short action bursts**

Example `tests/harness/actions/market-walk.json`:

```json
{
  "steps": [
    { "buttons": ["up"], "frames": 45 },
    { "buttons": [], "frames": 20 },
    { "buttons": ["left"], "frames": 18 },
    { "buttons": ["up"], "frames": 40 },
    { "buttons": [], "frames": 30 }
  ]
}
```

Create similarly short forward/turn/pause bursts for paddies, gate, and petirtaan. Use only button names supported by the installed action reference.

- [ ] **Step 4: Document the exact loop**

`docs/TESTING.md` must show:

1. start `pnpm dev -- --host 127.0.0.1`
2. run the installed client with `--click-selector "#start-button"`
3. pass one checked-in action JSON
4. inspect `state-*.json`
5. inspect `errors-*.json` if present and fix the first error
6. open the newest `shot-*.png`
7. reset with a fresh scenario URL before the next case

Use this command shape:

```bash
node ~/.codex/skills/develop-web-game/scripts/web_game_playwright_client.js \
  --url 'http://127.0.0.1:5173/?scenario=market-peak&seed=1365&harness=1' \
  --actions-file tests/harness/actions/market-walk.json \
  --click-selector '#start-button' \
  --iterations 3 \
  --pause-ms 250 \
  --screenshot-dir output/web-game/market-peak
```

- [ ] **Step 5: Execute the complete scenario matrix**

Run unit tests and build, then run all four action files plus `village` and `full-loop` snapshots. For each:

- state zone matches scenario
- player movement is visible in numeric state
- required landmarks are visible
- crowd count/activity matches zone
- no new console error occurs
- screenshot is non-empty, correctly lit, and visually inspected

If headless WebGL output is suspicious, rerun with `--headless false` and inspect again.

- [ ] **Step 6: Commit**

```bash
git add src tests docs/TESTING.md progress.md
git commit -m "test: add deterministic browser walking scenarios"
```

---

### Task 11: Historical Art-Direction Audit and First-Playable Acceptance

**Files:**
- Create: `docs/research/historical-art-direction.md`
- Modify: `docs/ASSET_PROVENANCE.md`
- Modify: `NOTICE.md`
- Modify: `progress.md`
- Modify: affected `src/**` and `tests/**` only when an acceptance failure requires a fix

**Interfaces:**
- Consumes: all completed systems.
- Produces: an acceptance evidence record in `progress.md` and complete provenance documentation.

- [ ] **Step 1: Create the historical art-direction checklist**

Document the circa-1365 fictional framing, sources consulted, evidence strength, and choices for:

- red-brick monumental forms
- timber/bamboo/thatch domestic structures
- irrigation, dike paths, and water sanctuary
- terracotta work and vessels
- tropical vegetation and volcanic horizon
- ordinary working garments, hair, carried tools, and market goods

Explicitly flag invented composite details as artistic interpretation. Record avoided anachronisms: European medieval forms, modern Balinese substitution, unsupported modern batik, uniformly royal clothing, and leftover Japanese elements.

- [ ] **Step 2: Audit every shipped dependency and asset**

Run:

```bash
pnpm list --depth Infinity
find public/assets third_party/hoshi-no-tani -type f -print
rg -n "https?://" src public index.html
```

Reconcile every result with `NOTICE.md` and `docs/ASSET_PROVENANCE.md`. Production runtime must not depend on unverified remote media.

- [ ] **Step 3: Run the full automated suite**

Run:

```bash
pnpm test
pnpm build
git diff --check
```

Expected: all tests PASS, build PASS, no whitespace errors.

- [ ] **Step 4: Walk the complete acceptance route**

Use the browser harness and a manual first-person pass to verify all acceptance criteria:

- 8–12 minute primary route
- no loading screens
- collisions and safe recovery
- 12–20 market NPCs
- six or more visible silhouettes
- four or more concurrent meaningful non-walking actions
- no sprites, sustained overlap, routine blockage, or obvious foot sliding
- wind across multiple vegetation types
- zone-aware audio and immediate mute
- settings and reduced motion
- no console errors
- Medium draw-call and recorded local performance target

Capture evidence at paddies, market, split gate, and petirtaan. Open and inspect each selected screenshot.

- [ ] **Step 5: Compare against the Lentils benchmark**

Open the original Pen and the local build side-by-side. Compare grass wave scale, haze depth, palette, soft shadows, bloom, camera speed, landscape scale, and painterly cohesion. Change one visual parameter per iteration and rerun the relevant scenario until the local result closely matches the reference while remaining unmistakably Majapahit.

- [ ] **Step 6: Commit acceptance fixes and documentation**

```bash
git add src tests docs NOTICE.md progress.md
git commit -m "chore: complete first-playable acceptance audit"
```

---

### Task 12: Mandatory Claude Code Opus 5 Review and Final Verification

**Files:**
- Create: `docs/reviews/claude-opus-5-final.md`
- Modify: affected source/tests/docs when findings require fixes
- Modify: `progress.md`

**Interfaces:**
- Consumes: clean tested branch, design spec, implementation plan, harness evidence, provenance files, and Git history.
- Produces: validated Opus 5 review record with a disposition for every finding.

- [ ] **Step 1: Establish the exact clean commit under review**

Run:

```bash
git status --porcelain
git log -1 --format='%H %s'
~/.local/bin/claude --version
```

Expected: clean worktree and Claude Code version `2.1.220` or a documented newer compatible version. If the CLI is unavailable or authentication/model access fails, stop and report the blocker to the user.

- [ ] **Step 2: Run the read-only structured Opus review**

From the repository root, run:

```bash
~/.local/bin/claude \
  --print \
  --model opus \
  --permission-mode plan \
  --tools "Read,Glob,Grep,Bash" \
  --disallowedTools "Edit,Write" \
  --no-session-persistence \
  --output-format json \
  "Perform a read-only final code review of this repository. Do not edit files. Read docs/superpowers/specs/2026-07-30-wilwatikta-design.md, docs/superpowers/plans/2026-07-30-wilwatikta-implementation.md, docs/TESTING.md, docs/ASSET_PROVENANCE.md, NOTICE.md, progress.md, the current Git diff and recent history, and the implementation and tests. Inspect spec coverage, Three.js/WebGL correctness, visual-benchmark fidelity evidence, first-person movement/collision, volumetric NPC geometry and animation, NPC schedules/navigation/crowd performance, harness determinism, test quality, browser failure handling, dependency and asset licensing, historical-framing risks, maintainability, and release blockers. Run only read-only inspection or existing test/build commands. Return findings grouped as critical, high, medium, and low with exact file paths and line numbers; then give a release recommendation. State the full resolved model identifier in the response."
```

Do not redirect output into a file. Capture the tool result, inspect its structured metadata, and require the resolved model evidence to contain `claude-opus-5`. If it does not, the gate fails.

- [ ] **Step 3: Triage every finding**

Create `docs/reviews/claude-opus-5-final.md` via `apply_patch`. Write the actual CLI version, exact reviewed commit, complete command, and resolved model identifier reported by Step 2. Add a findings table with one row per real finding and columns for severity, file/line, finding, disposition, and verification. Finish with the actual unit-test, production-build, harness, visual-inspection, and follow-up-review results. Do not create empty labels or unresolved template rows.

Critical/high findings must be fixed. Medium findings must be fixed or have a concrete evidence-backed rationale. Low findings may be recorded as future improvement only when they do not violate the approved spec.

- [ ] **Step 4: Fix findings with focused TDD**

For each accepted finding:

1. add or tighten a failing test
2. run it and confirm the expected failure
3. make the smallest implementation change
4. rerun the focused test
5. rerun the affected browser scenario
6. inspect state, errors, and screenshot
7. record the disposition

Do not bundle unrelated review findings into one change.

- [ ] **Step 5: Rerun verification and repeat Opus review when material code changed**

Run:

```bash
pnpm test
pnpm build
git diff --check
```

Rerun every affected harness scenario. If source code, rendering, navigation, NPC behavior, asset handling, or licensing changed, run the same Claude command again against the updated commit/diff and record the follow-up result.

- [ ] **Step 6: Commit the review record**

```bash
git add src tests docs NOTICE.md progress.md
git commit -m "docs: record Claude Opus 5 final review"
```

- [ ] **Step 7: Perform the final completion check**

Confirm:

- worktree is clean
- all tests and build pass
- latest harness screenshots were opened and inspected
- no unhandled browser errors remain
- review metadata proves Opus 5
- critical/high findings are zero
- medium findings have explicit dispositions
- the review commit is included in `git log`

Only then report the first playable as complete.
