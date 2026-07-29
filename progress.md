Original prompt: Build a first-person HTML walking game closely matching Lentils’ Hoshi-no-Tani CodePen, transformed into a living Majapahit-era East Java world with rice fields, village, market, terracotta architecture, volumetric 3D NPCs, and a browser harness/iteration loop. The final build must also be reviewed by the user's Claude Code Opus 5.

## Current status

- Approved design and implementation plan committed.
- Next: scaffold the Vite/TypeScript/Three.js application and capture the audited CodePen source.

## Source audit

- Preserved the approved raw-source fallback downloaded through CodePen's read-only editor Download action on 2026-07-30.
- Manifest snapshot hash: `22df19ca529306eb4c9742fedbbc3fa6b0d0d78e3985e064b180b192ef8dab41`.
- The snapshot contains no remote images, models, recordings, fonts, or audio-media URLs. Its one remote dependency is Three.js r180 from jsDelivr; its MIT license was verified from the official Three.js r180 license.
- No external assets were excluded.

## Task 2: deterministic simulation loop and browser harness

- Added the 60 Hz fixed-step simulation loop, concise browser snapshot contract, and disposable browser test bridge.
- The temporary GameApp shell now exposes a ready Majapahit/East Java paddies snapshot after initialization and clears its single canvas to warm terracotta (`#c7794e`).
- Browser capture: `output/web-game/task-02/state-0.json` reports `mode: "ready"`, the right-handed metres coordinate system, player zone `paddies`, no NPC history, and zero initial draw calls/triangles. No `errors-0.json` was created. `shot-0.png` is a fully opaque, uniformly warm terracotta canvas, matching the temporary shell.

## Task 2 fix round 1: deterministic browser time ownership

- The harness now detects the web-game client's existing `advanceTime` shim before app startup and puts the loop in manual mode, so its later `start()` call cannot schedule a racing animation frame.
- Every controlled advance also cancels any live frame before stepping. The bridge disposer restores prior globals only while it still owns them, leaving later replacements untouched.
- Browser capture rerun: state remains `ready` in `paddies`, `errors-0.json` remains absent, and `shot-0.png` remains a fully opaque warm terracotta temporary-shell canvas.

## Task 3: preserved rendering audit

- Audited immutable snapshot files: `third_party/hoshi-no-tani/raw/index.html` (the complete 6,133-line scene and inline module), `style.css` (15-line CodePen fallback only), empty `script.js`, and `package.json`.
- Tone/output: the reference disables Three.js display conversion with `renderer.outputColorSpace = THREE.LinearSRGBColorSpace`, renders linear HDR to a half-float target, multiplies by exposure (default `1.0`), applies its custom rational print curve `x*(x*0.36+0.42) / (x*(x*0.34+0.66)+0.11)`, then explicitly converts linear RGB to sRGB. It does not use a named Three.js tone mapper.
- Fog: the reference does not instantiate `THREE.Fog`. Its fragment-level aerial perspective begins at `fogNear = 70 m`, uses `fogFar = 1700 m`, and computes `1 - exp(-pow(d / 1700, 1.28) * 3.1 * heightFactor * fogMultiplier)`. The height factor exponentially reduces haze above 6 m, the haze warms toward the sun/cools away from it, and low terrain gains pooled mist from 120–420 m view distance.
- Post passes: linear HDR scene target → luma-FXAA in the final composite; bright extraction at threshold `1.02` with softness `0.75`; 5-level high-quality downsample/upsample bloom pyramid with upsample radius `1.4` and composite amount `0.62`; 1/8-scale separable watercolour blur; distance-weighted softening and chroma bleed; custom print curve; violet shadow and cream highlight pushes; black lift; gentle S-curve and midtone saturation; paper grain/fibre; warm vignette (`0.85`); explicit sRGB encoding; ordered 1/255 dither.
- Grass geometry/instancing: every blade is a `(2n + 1)`-vertex, indexed quadratic Bézier ribbon in `InstancedBufferGeometry`. Normalised `Uint16` two-component positions use stratified jitter, then Fisher–Yates shuffle so any instance-buffer prefix is a uniform thinning. Four overlapping chunk rings are `(9 m, 89k, 0–26 m)`, `(30 m, 177k, 22–84 m)`, `(100 m, 307k, 76–290 m)`, and `(250 m, 231k, 260–1250 m)` with 1.5-power radial density thinning, per-blade shader rejection, angular width floors, CPU frustum/view culling, shared material per ring, and a separate near-ring depth prepass.
- Wind uniforms/data: shared shaders consume `uTime`, `uWindOrigin`, `uWindTex`, `uWindLag`, and grass adds `uMeanWind`, `uWindGain`, `uPlayerPush`, chunk/LOD uniforms. The wind pass also receives six gust cells (`uCellA`/`uCellB`), mean/side vectors, gustiness, and turbulence intensity. It writes velocity XY, normalised gust, and excitation to a camera-centred half-float wind target (reference base 256² over 440 m; high preset 288²).
- Wind displacement: the reference samples each blade at a fixed 2.6 m upwind lag, applies a logarithmic boundary-layer profile, then bends the Bézier tip by gravity plus a wind force `wind * (0.30 + 0.95 * alignment) * straightness * windGain * (0.55 + 0.75 * height)`. Hookean recovery and length/ground corrections keep the root stable; gust-front excitation adds seeded ringing and a low continuous flutter. Outside the wind target, an advected three-band analytic fallback keeps traveling waves visible.
- Camera/motion: `PerspectiveCamera(52°, aspect, 0.12, 14000)`; eye height `1.68 m`; walking base speed `3.45 m/s`, Shift run multiplier `2.25` (7.7625 m/s), flight base `16 m/s`; mouse sensitivity `0.0021 rad/pixel`.
- Dependencies/assets: the inline import map is the only remote runtime import, `three@0.180.0` from jsDelivr; the downloaded package manifest names only `three ^0.185.1`. No remote images, models, fonts, recordings, textures, or other assets are referenced. All scene geometry, colour, shaders, noise, and audio are procedural/synthesised. The snapshot is covered by the already-verified MIT source manifest and remains unmodified.
- Porting boundary: Task 3 will carry over MIT-covered rendering concepts only (chunked instancing, seeded blade variety, wind-phase deformation, warm low-angle light, layered haze, restrained bloom/grade). It will use original East Javanese volcanic, rice-field, corridor, and terracotta visual content; no Japanese structures, rail content, or copied shaders/assets.

## Task 3: deterministic fields and first visual pass

- RED evidence: focused WindField/TerrainField tests first failed because the modules did not exist. Contract-only stubs then produced assertion-level failures: constant wind did not travel or vary by seed, its direction had zero length, route height was `1` instead of `0`, and terrain did not vary by seed.
- GREEN evidence: `pnpm exec vitest run tests/unit/world/WindField.test.ts tests/unit/world/TerrainField.test.ts` passes 4/4 tests. Wind uses only seeded arithmetic and the authored traveling-wave formula; terrain combines seeded value noise with route and landmark flattening. Neither deterministic field uses `Math.random()`.
- Initial browser capture failed the custom grade fragment shader because its helper name `luminance` collided with Three.js shader chunks. `errors-0.json` identified the duplicate body at the helper declaration and the opened screenshot was fully black. Renaming the local helper fixed the root cause; the preserved failing capture is under `output/web-game/task-03-black-shader-error/`.
- The first rendered screenshot showed the route, rocks, clouds, and mountains correctly lit, while vertical crossed-plane vegetation stayed nearly black and hair-thin. This isolated lighting from coverage: the terrain proved the scene light/post chain worked, while the upright blade normals plus two multiplicative green colors left little diffuse response. A single low emissive fill (`#415323`, intensity `0.42`) made foreground blades read dark green without flattening the rest of the light model. The remaining thinness is a density/coverage issue.
- Visual iteration 1 changed only fog density from `0.0046` to `0.0036`. Accepted: distant volcanic layers became more legible while retaining pale golden separation and atmospheric recession. The opened screenshot still keeps the centered raised-dike corridor readable. Browser state is `ready`, wind strength is `0.602` after the deterministic 12-frame burst, renderer stats are 141 draw calls / 97,119 triangles, and no browser error artifact was produced.
- Visual iteration 2 changed only grass density from `240` to `420` blades per bounded 24 m chunk. Accepted: the opened capture has a continuous dense rice/grass foreground and mid-field rather than sparse individual hairs, while the ochre route remains centered and readable. Draw calls remain 141 because chunking is unchanged; triangles rise to a still-bounded 148,959. Wind amplitude stays at its initial shader values, exposure stays `1.12`, bloom stays `0.18`, and no browser error artifact was produced.
- Final browser motion check: the unmodified bundled web-game client ran two deterministic 60-frame bursts into `output/web-game/task-03`. State wind strength progressed from `0.444` to `0.344`, both frames held 141 draw calls / 148,959 triangles, the two PNG hashes differ, and no `errors-*.json` files were produced. The opened latest frame confirms that vegetation waves change while the route, rocks, haze, clouds, and volcanic silhouettes remain stable and readable.
- Verification before handoff: full Vitest passes 6 files / 13 tests; TypeScript and Vite production build pass; `git diff --check` passes. Vite retains the existing advisory that the Three.js application chunk is over 500 kB minified.
- Next task: add first-person controls/collision/fullscreen without changing the accepted Task 3 exposure, fog density, vegetation density, wind amplitude, or bloom baseline unless a new isolated visual iteration is recorded.
