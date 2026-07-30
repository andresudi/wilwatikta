Original prompt: Build a first-person HTML walking game closely matching Lentils’ Hoshi-no-Tani CodePen, transformed into a living Majapahit-era East Java world with rice fields, village, market, terracotta architecture, volumetric 3D NPCs, and a browser harness/iteration loop. The final build must also be reviewed by the user's Claude Code Opus 5.

## Task 11: final acceptance remediation

- Audited the unchanged current Lentils snapshot against four current-head
  Wilwatikta views. The same-reviewer fix loop culminated in
  `output/web-game/task-11/reference/current-head-qa-sheet-v4.png`;
  `design-qa.md` records no open P0/P1/P2 findings.
- The opening remains at `(0,0,68)`, now with a 60° FOV, -0.70 rad yaw,
  and -0.09 rad pitch.
  It retains the northbound route in frame while adding a dense, wind-driven
  nine-blade east-bank foreground, a route-safe horizontal irrigated basin
  with light rim stones, stronger atmospheric layering, warm soft fill,
  batched landmark hierarchy, restrained market ground wear, and bounded
  edge-aware 0.24 watercolor softening. Rice, grass, bamboo, and broadleaf
  materials all respond to the traveling wind field.
- The final 3×4 matrix refreshed
  `output/web-game/task-11/final/{paddies,market-peak,gate,petirtaan}`.
  All 12 states are grounded in their expected zone with null snapshot errors
  and no `errors-*.json`. Medium draw calls are respectively 236, 216, 44,
  and 45, all below 250.
- Exact-current-head route evidence completes in `719.604 s` (`11:59.604`),
  travels 1,206.064 m, starts at `(0,0,68)`, returns to paddies, records one
  successful sidestep recovery, and has zero page/console errors.
- A fixed-camera close sequence proves `market-porter-11` remains in
  `walking:unload`, advances 0.328 m in 0.4 s (about 0.82 m/s), and changes
  grounded leg phase without an obvious foot slide. Evidence is in
  `output/web-game/task-11/npc-foot-close/`.
- Hardware validation used Google Chrome 150 at 1280×720 DPR 1 with the
  requested Metal backend; the reported renderer was Apple M1 Pro ANGLE
  Metal. Medium sampled 180 frames at 75.003 FPS, 8.3 ms median, and
  38.334 ms worst sustained frame time, exceeding the 60 FPS target and the
  approximately 45 FPS downgrade threshold. Console, page, and failed-response
  lists are empty; `/favicon.svg` is served successfully. The separate
  SwiftShader route probe remains disclosed as software-renderer diagnostic
  evidence.
- Historical wording now attributes the UNESCO page precisely to the
  Indonesia State Party’s Tentative List hosted by UNESCO and credits
  Utsman Amiruddin Sulaiman and Setyawan.
- Fresh final verification: 33 Vitest files / 215 tests pass; TypeScript
  `--noEmit` passes; the production build passes at 674.57 kB minified /
  176.51 kB gzip with the known chunk-size advisory.
- Per the user's final instruction, Task 12 is skipped and the accepted local
  demo is handed off directly.

## Task 11: initial acceptance pass (superseded by final remediation above)

- Added `docs/research/historical-art-direction.md` with a circa-1365
  fictional-composite framing, confidence labels, source-backed direction for
  Trowulan's volcanic rice plain and waterworks, Wringinlawang-like split
  gates, petirtaan, terracotta, post-built structures, markets, ordinary
  clothing/hair, and explicit artistic-inference and anachronism guardrails.
  Sources are UNESCO, Indonesian heritage authorities, BRIN publications,
  period-material scholarship, and the Met; no Wikipedia, social-media, or
  tourism summary is used as evidence.
- Dependency/asset audit: `pnpm list --depth Infinity` completed under the
  approved environment and enumerated 195 packages. The only direct
  production dependency is `three@0.185.1`; direct development dependencies
  are `@types/node`, `@types/three`, `jsdom`, `playwright`, `typescript`,
  `vite`, and `vitest`. `NOTICE.md` now records each direct dependency's role,
  pinned version, license, package release, upstream source, and license link.
  The transitive development tree remains pinned in `pnpm-lock.yaml` and is
  not shipped as runtime code.
- Provenance reconciliation: `public/` and `public/assets/` are absent, so no
  file-backed production media ships. Production visuals and Web Audio are
  project-authored procedural output. `third_party/hoshi-no-tani/` remains a
  quarantined, non-imported CodePen MIT snapshot with unchanged canonical
  SHA-256
  `22df19ca529306eb4c9742fedbbc3fa6b0d0d78e3985e064b180b192ef8dab41`.
  The only production `https://` source literal is the inert
  `https://wilwatikta.local` URL-parsing base; no remote image, model, font,
  audio, or media fetch exists.
- Visual acceptance RED: the original market frame placed the player inside
  the fixed volcanic-horizon footprint. The left cone became a close polygonal
  wall that occupied most of the market view. A focused scene-bounds
  regression failed with route clearances of only `40.80 m`, `-81.80 m`, and
  `16.00 m` for the three layers. GREEN changed one visual parameter:
  `createVolcanicHorizon()` now offsets the whole horizon `-170 m` in Z.
  The regression requires every volcanic layer to remain at least 80 m from
  every route point.
- Fresh post-fix selected captures are
  `output/web-game/task-11/final/{paddies,market-peak,gate,petirtaan}/shot-2.png`.
  All four 1280×720 originals were opened. Paddies preserves its broad raised
  dike, dense rice, warm haze, clouds, and layered distant volcanoes. The
  market now keeps the left volcano as a bounded background silhouette rather
  than a dominating wall. The gate has two separate grounded stepped brick
  piers and an open passage. Petirtaan shows its low brick enclosure, steps,
  teal water, bamboo, and two volumetric residents. All 12 fresh states are
  ready, grounded, in the expected zone, Medium, snapshot-error-free, and
  produced no `errors-*.json`.
- Route acceptance RED: a real keyboard/manual-fixed-step traversal reached
  paddies, village, market, craft yard, and gate, then stopped grounded at
  `(249.956, 84.650)`, `5.35 m` short of the old petirtaan centre waypoint
  `(250,90)`. The pool collider resolved that authored point to `z=95.65`.
  A new focused regression failed on that exact blocked waypoint. GREEN moves
  the observation point to the close, walkable petirtaan edge `(238,80)` and
  requires every route observation point to remain outside player-expanded
  world colliders.
- The first complete corrected trace was deliberately rejected for duration:
  it closed the route in `12:37.604` including 56 seconds of observation
  stops, outside the binding 8–12 minute range. That evidence is retained as
  `.superpowers/sdd/2026-07-30-wilwatikta-implementation/task-11-route-trace-rejected-12m37s.json`.
  The accepted unchanged-speed trace uses six realistic three-second
  observation stops and closes every zone/landmark in `719.604 s`
  (`11:59.604`) total. It measures `1,206.064 m` of actual keyboard-driven
  movement, records one successful market sidestep recovery, and returns
  grounded at `(0.409, 0.697)` in paddies with no page/console error. Canonical
  trace:
  `.superpowers/sdd/2026-07-30-wilwatikta-implementation/task-11-route-trace.json`.
- Collision evidence separately holds forward input against the west split
  gate pier, backs out to `(333.984,-77.855)`, then proceeds through the
  opening to `(344.515,-64.407)`. The complete route needs no loading screen.
  Existing safety-floor and collision suites cover recovery from invalid
  vertical state and solid overlap.
- Market acceptance: the selected market state contains 16 volumetric NPCs,
  all eight roles, nine meaningful non-walking actions, one active pair, zero
  duplicate reservations, and no obvious sustained overlap, blocked route, or
  foot sliding in the opened frame/three-step sequence. NPC and landmark
  factory tests also prohibit sprites. The complete timed route records 16
  active NPCs and five concurrent non-walking market actions at its market
  stop.
- Environment/accessibility acceptance: deterministic `WindField` tests prove
  traveling seeded gusts and vegetation tests apply the field across rice,
  grass, and bamboo detail. A real-start market check unlocked Web Audio with
  four active emitters; mute became true immediately. Reduced motion remained
  true while walking and held `headBobOffset` at zero. Quality remained
  Medium.
- Medium performance telemetry on Apple arm64 / Headless Chromium
  `151.0.7922.34` / SwiftShader at 1280×720 DPR 1 records 193 draw calls and
  35,957 triangles, within the `<250` Medium draw-call working budget.
  SwiftShader measured about 8 FPS and is explicitly not representative of
  the requested typical hardware-accelerated mid-range device; the audit does
  not claim that this software-rendered result proves 30 FPS.
- Lentils comparison used the unchanged audited raw snapshot plus prior local
  benchmark evidence. The required in-app Browser runtime reported no
  available browser instance, so the live Pen could not be reopened for a
  side-by-side interactive pass. Compared with the reference, Wilwatikta
  keeps coherent traveling vegetation waves at a coarser density, warm pale
  aerial depth, soft shadows, restrained bloom, and broad landscape scale.
  Its `1.75 m/s` walking speed is intentionally calmer than the reference
  source's `3.45 m/s`; its olive/terracotta historical palette replaces the
  reference's cool fantasy valley while preserving painterly cohesion.
- Verification after acceptance fixes: full Vitest passes 31 files / 198
  tests; TypeScript `--noEmit` passes; Vite production build passes at
  663.10 kB minified / 172.90 kB gzip for the application chunk, retaining
  the existing chunk-size advisory. `git diff --check` is part of the final
  commit gate.

## Task 10: deterministic browser harness baseline

- Verified the assigned linked worktree on `feature/wilwatikta-first-playable`.
- The unchanged baseline passes 28 files / 172 tests with the bundled Node
  runtime on `PATH`.
- Task 10 test mutations target missing registered scenarios or boot overrides,
  an out-of-range market crowd, invalid integer seed handling, and exposing
  deterministic time mutation outside a development `harness=1` URL.
- RED: the focused harness run failed 9 tests. Seven failures proved that
  direct named/full-loop resolution and crowd/quality overrides were absent;
  two proved that `advanceTime` remained installed in production and on a
  development URL without `harness=1`.
- GREEN: the focused scenario/bridge run passes 2 files / 25 tests. The six
  registered scenarios now resolve direct name/seed input deterministically,
  every result carries spawn/look, time, wind, crowd, and Medium quality
  overrides, and `full-loop` deliberately starts from the paddies route
  origin. `market-peak` requests 16 villagers.
- Public harness safety: `render_game_to_text` remains installed everywhere,
  while `advanceTime` is installed only for a development URL with
  `harness=1`; bridge disposal preserves pre-existing or later globals.
- Meaningful-change smoke: the exact bundled client was run through an
  ignored worktree-local symlink with `--preserve-symlinks-main` so its
  unchanged code could resolve the installed Playwright package. The fresh
  paddies state is ready with seed 1365, fallback false, two NPCs, and the
  rice-paddies landmark; no error artifact exists. The original 1280×720 PNG
  was opened and retains the raised dike, dense rice, warm haze, cloud layers,
  and volcanic silhouettes.
- Browser acceptance RED 1: the required `--click-selector "#start-button"`
  command consistently timed out because harness initialization called
  `AppShell.setWalking()` before the client click, hiding the otherwise present
  button. Ordinary URLs leave it visible. The single-source correction removes
  that premature harness-only UI transition so the real start gesture remains
  available to the client.
- Browser acceptance RED 2: after the UI correction, a live DOM probe proved
  the button visible, enabled, and stable at `128.59×44 px`, but both the
  bundled client and a no-shim SwiftShader control still exhausted
  Playwright's five-second actionability wait. The client catches this browser
  limitation and continues; however, keyboard input was still pointer-lock
  gated. A focused public-safety RED failed because a production
  `harness=1` URL still resolved `harness: true`.
- Minimal harness integration: scenario boot behavior now accepts `harness=1`
  only in development. That development-only boot enables deterministic
  keyboard input without pointer lock; a successful real start gesture uses
  the same safe path, while ordinary and production URLs retain pointer-lock
  gating.
- Paddies movement diagnostic: the first long choreography moved from
  `(0,68)` to `(0.35,66.126)` but later iterations reached the player safety
  recovery path. A pure 18-frame forward/pause control accumulated cleanly
  across all three captures (`z 68 → 67.684 → 67.291 → 66.898`). The four
  checked-in bursts were tightened to collision-safe short forward,
  strafe, and pause deltas before restarting acceptance.
- Full-loop visual rejection/correction: its first state was correct, but a
  SwiftShader-starved click left the start overlay in the page-level fallback
  screenshot. The development-only harness now consistently transitions to
  walking during initialization after it enables input. The client still
  receives the required click selector, catches unavailable headless pointer
  actionability, and continues deterministic gameplay capture; production and
  ordinary development URLs remain unchanged.
- Final Task 10 browser matrix is under `output/web-game/task-10/final/`.
  Every newest original-resolution PNG was opened, every state is ready with
  seed 1365, fallback false, time 16.25, Medium quality, the expected
  scenario/zone/landmark/crowd, and no `errors-*.json` exists anywhere in the
  matrix.
  - `paddies`: three walking states accumulate from `(0,0,68)` to
    `(1.05,0,62.378)`, remain in paddies, retain the rice-paddies landmark and
    two villagers. The opened image shows the centered dike, dense rice,
    warm haze, cloud layers, and volcanic silhouettes.
  - `market-peak`: three walking states accumulate from `(102,0,-235)` to
    `(103.530,0,-237.073)`, remain in market, retain the living market and 16
    villagers with nine non-walking actions, 16 reservations, one active
    pair, and zero duplicates. The opened image shows readable volumetric
    villagers and stalls; the large left volcanic silhouette matches the
    previously accepted Task 9 Medium capture.
  - `gate`: three walking states accumulate to
    `(329.053,0,-96.686)`, remain in gate, report the craft yard and split
    gate, and retain six villagers with zero duplicates. The opened image
    shows two grounded stepped brick piers and their open passage.
  - `petirtaan`: three walking states accumulate to
    `(256.980,0,74.017)`, remain in petirtaan, report the water enclosure, and
    retain two villagers with zero duplicates. The opened image shows the low
    brick enclosure, central steps, teal pool, two volumetric figures, and
    bamboo return grove.
  - `village`: the refreshed snapshot reports village, five villagers, rice
    paddies, and the timber/thatch village. The opened image shows the clear
    route, three raised houses, villagers, vegetation, warm sun, clouds, and
    volcanic depth.
  - `full-loop`: the corrected snapshot reports scenario `full-loop` at the
    paddies route origin, two villagers, and rice paddies. The opened image is
    clean gameplay without an overlay and shows the centered route, dense
    rice, haze, clouds, and volcano layers.
- Newest inspected PNG SHA-256 values:
  `paddies 69ef53cd...`, `market-peak 410910d4...`,
  `gate 2bae4978...`, `petirtaan 0d22813f...`,
  `village 6bc3c942...`, and `full-loop 6221f94f...`.
- Fresh completion verification: focused scenario/bridge Vitest passes 2
  files / 26 tests; full Vitest passes 28 files / 187 tests; TypeScript and
  the Vite production build pass; every checked-in action JSON parses and
  uses only supported buttons; `git diff --check` passes. Vite retains the
  existing advisory for the 662.61 kB minified application chunk.

## Task 10 review fix: atomic boot overrides and actionable exact-client loop

- The prior Task 10 browser matrix and its accepted click warning are
  superseded by this review-fix matrix. The required
  `#start-button` click now succeeds cleanly; no warning is accepted.
- Atomic fallback RED covered an invalid scenario with a valid seed and
  empty, fractional, negative, infinite, and unsafe explicit seeds. All
  retained one half of the requested pair. GREEN now selects both `paddies`
  and `1365` whenever either explicit value is invalid. `seed=01365` remains
  valid and does not report fallback.
- Real GameApp integration RED proved scenario quality/crowd were metadata
  only. A development harness boot now applies scenario quality in memory
  without overwriting persisted settings, and passes the matching-zone count
  into the live `CrowdManager`. Ordinary boots retain persisted quality.
  Crowd coverage proves a 12-person market override retains all eight roles
  and zero duplicate reservations, then leaves the next zone at its authored
  population.
- The start boundary remains visible and enabled after harness initialize.
  Its required click enters pointer-lock-free walking without initializing
  Web Audio. Ordinary start retains gesture-time audio and pointer lock.
- Systematic browser diagnosis sampled the start control across 180 animation
  frames: its rectangle was unchanged and there were no CSS animations.
  SwiftShader startup work, not layout movement or a continuous live loop,
  consumed the client's fixed five-second actionability budget. The installed
  client predefines `advanceTime`, so HarnessBridge already puts the loop in
  manual mode before `loop.start()`. The focused harness-only correction
  configures the viewport but leaves renderer draws idle before start; the
  first existing deterministic advance renders the scene. Ordinary and
  production startup rendering are unchanged.
- `scripts/run-web-game-client.mjs` is the repository-owned reproducible
  entry point. It executes the installed skill client unchanged through an
  ephemeral preserved-main symlink under local `node_modules/.cache`, so bare
  `playwright` resolves from this repository. A subprocess behavior test
  proves local Playwright resolution and exact argument forwarding.
- Fresh final artifacts are under
  `output/web-game/task-10/review-fix-final/`. Every serialized exact-client
  command exited zero with empty output; no `errors-*.json` exists. All eight
  1280×720 originals were opened and show gameplay without an overlay.
  Market/gate/petirtaan/village/full-loop report the expected scenario, zone,
  landmark, Medium quality, crowd, and zero duplicate reservations.
- Paddies ran three required iterations and accumulated exactly from
  `(0,0,68)` through `(0.1,0,67.176111)`,
  `(0.2,0,66.328333)`, and `(0.3,0,65.480556)`. Each state is ready,
  in paddies, seed 1365, fallback false, Medium, with two NPCs and the rice
  paddies landmark. The final PNG SHA-256 is
  `e6380502c238442602bf78363f20c7e7c6fc29a1b82b7dd393af1a98e99a0079`.
- Final review-fix verification passes 30 files / 196 tests, TypeScript, Vite
  production build, every checked-in action JSON parse, the zero-browser-error
  assertion, and `git diff --check`. Vite retains the existing chunk-size
  advisory for the 663.08 kB minified application chunk.

## Task 7: purposeful NPC crowd RED

- Authored the Task 7 contract tests before production changes: exclusive reservation/release and atomic pair rollback; all eight deterministic role schedules; stable duration/anchor ordering; brain waypoint, alignment, action, busy-anchor fallback/wait, interruption, and schedule-change transitions; head-on, crossing, stationary-player, porter-clearance, and emergency avoidance; exact per-zone population ranges; market role/action density; repeated snapshot stability; exact 18 m/45 m LOD boundaries and rates; volumetric far porter loads; and near-player yielding.
- Meaningful RED: `pnpm exec vitest run tests/unit/npc/AnchorRegistry.test.ts tests/unit/npc/NpcBrain.test.ts tests/unit/world/LocalAvoidance.test.ts tests/unit/npc/CrowdManager.test.ts` failed all four suites because the four new production module families did not exist. No production crowd code had been written.

## Task 7: purposeful NPC crowd GREEN and visual acceptance

- Implemented deterministic activity reservations, atomic paired rollback, release-all lifecycle cleanup, all eight authored role schedules, seeded durations, stable anchor choice, waypoint/alignment/action/wait/leave brain transitions, short-range predictive local avoidance, wider porter clearance, and ID-stable sidesteps. A completed action now exposes a deterministic zero-duration schedule boundary before the next reservation; no random wander or `Math.random()` is used.
- Implemented a production `CrowdManager` integrated into `GameApp` update/snapshot/disposal. Current-zone populations are paddies 2, village 5, market 16, craft yard 6, gate 6, petirtaan 2, and bamboo 2, all within the required ranges. The normal market contains all eight roles, while the explicit Task 6 development lineup remains isolated and disables the production crowd.
- Near/mid/far thresholds are exactly 18 m and 45 m. Update intervals are 60/20/6 Hz; near rigs receive full action/player reactions, mid rigs use simplified clips, and far figures use lower-detail volumetric geometry with a dedicated porter pole/load. Locomotion phase comes from measured distance. Shared character/far geometry and materials plus reusable avoidance-agent records keep hot-loop allocation bounded.
- The first three-frame market pass was rejected after opening every original screenshot: all figures were 28 m away/behind stalls and non-walking activity fell from 4 to 1–2. Regression tests first reproduced zero near figures and an expired 30-second anchor action. The corrected authored activity lane at `(116, -242)` stays on the open market approach, and `NpcBrain` now samples the anchor definition's seeded duration range.
- Accepted market captures under `output/web-game/task-07/final/market-seed-b/`: all three original PNGs were opened; each reports 16 active NPCs, all eight roles, eight concurrent non-walking actions, 16 valid reservations, zero duplicates, no browser errors, and changing walker positions/poses. Readable silhouettes include seated workers, browsers, guards, tools, and a clear porter shoulder pole/load. Stats remain bounded at 812–843 draw calls and roughly 51k triangles, but exceed the later Medium target and should be revisited by Task 9 quality tiers.
- Same-seed browser determinism is byte exact: `market-seed-b/state-0.json` and `market-seed-repeat/state-0.json` share SHA-256 `ce0d019...`; the opened PNGs also share SHA-256 `bc50fc...`.
- The disclosed Task 4-style production-event adapter records real headless pointer-lock denial, then changes only `document.pointerLockElement` and dispatches the normal production `pointerlockchange` event. Real movement crossed 15.137 m through the active market, remained ready/grounded, triggered one nearby-walker yield/sidestep, retained 16 NPCs/eight actions/zero duplicates, and reported no errors.
- Opened village capture `output/web-game/task-07/final/village/shot-0.png`: five purposeful volumetric villagers are visible among the houses, clearly demonstrating density scaling below the 16-person market; state is ready with zero reservation conflicts and no browser errors.
- Fresh final gate: `pnpm test` passes 20 files / 109 tests; `pnpm run build` passes TypeScript and Vite (retaining the existing chunk-size advisory); `git diff --check` exits cleanly.

## Task 8: atmospheric audio, accessible shell, and settings

- Strict RED began with four focused suites failing because `GameSettings`, `AppShell`, `ZoneMixer`, and `AudioDirector` did not exist. The contracts cover exact six-field repair defaults, finite clamping and persistence; labelled/focusable/live UI, start/walk/pause states, keyboard activation, no permanent HUD and optional reticle; monotonic two-second capped zone fades; and gesture-only audio unlock, denial fallback, immediate mute, visibility lifecycle, emitter concurrency, and disposal.
- GREEN added `GameSettings` defaults of `medium / 1 / 0.5 / 78 / false / false`, tolerant local-storage repair, and bounded controls. Quality is persisted and exposed but deliberately does not implement Task 9 tier behavior. Mouse sensitivity, FOV, reduced head movement, optional reticle, master volume, and transient mute are wired to the live game.
- `AppShell` replaces the temporary static overlay while preserving `#start-button`. It supplies concise controls, labelled native controls, a polite live status, visible focus, a pointer-lock pause/resume panel, responsive layout, and no walking HUD when the reticle is off.
- `ZoneMixer` crossfades the six project-authored beds monotonically over exactly two seconds and keeps their combined authored gain at or below one. The first GREEN exposed the IEEE-754 completion value `0.08000000000000002`; the root cause was recomputing the endpoint through interpolation, so exact completion now copies the target gains.
- `AudioDirector` creates no context before an explicit start/resume gesture. It synthesizes deterministic filtered-noise and oscillator layers for field wind, insects, water, footsteps, settlement, and market texture; consumes zone, wind, velocity, and bounded NPC activity; caps spatial events; immediately zeros mute; suspends/resumes on visibility; disposes all owned nodes; and degrades to a non-blocking “Walking remains available” message if audio construction fails.
- `docs/ASSET_PROVENANCE.md` records that `public/assets` ships no files and documents every procedural browser-audio layer as project-owned with no external recording or source.
- Browser matrix evidence is under `output/web-game/task-08/final/`. The byte-identical installed web-game client copy captured a ready, error-free paddies frame with audio still locked before gesture; its original screenshot was opened.
- The full acceptance adapter repaired malformed storage to the exact defaults; unlocked real Web Audio by keyboard; started the denial adapter by mouse and still moved; muted/unmuted; paused/resumed with Esc; produced zero head bob under reduced motion; applied 90° FOV and resized both CSS canvas and buffer to `900×600`; suspended/resumed audio on tab visibility; kept the reticle and overlay absent in gameplay; and recorded no browser errors.
- Start, pause/settings, and final gameplay originals were opened. The first pause capture was rejected because the two-line paused heading forced the last setting below the internal viewport. A focused RED required a compact pause title; the recapture shows the single-line heading and all controls at `1280×720`. Final gameplay has no persistent HUD.
- Fresh verification: focused Task 8 tests pass 4 files / 15 tests; the full suite passes 24 files / 138 tests; TypeScript and Vite production build pass; and `git diff --check` passes. Vite retains the existing advisory for the 642.69 kB minified application chunk.
- Next task: implement measured global quality/performance tiers using the persisted quality surface without changing Task 8's settings contract or accepted UI/audio lifecycle.

## Task 8 review fix round 1: spatial listener and lifecycle reconciliation

- Review RED reproduced six load-bearing gaps: zone-less activity mapping crashed when given a zone and allowed paddies voices; moving/turning never changed modern or legacy listener state; partial graph construction left its context open and created nodes connected; rejected suspend reported a false optimistic suspended state; and rejected resume left audio available/unlocked without cleanup or fallback.
- Listener GREEN extends the audio update with a bounded reusable position/forward/up pose. `GameApp` synchronizes the camera before audio, reuses one `Vector3` and listener record, and passes camera position and world direction each ready step. Modern `AudioListener` params use `setValueAtTime`; legacy `setPosition`/`setOrientation` remain supported. Panner world coordinates do not move when the listener moves.
- Lifecycle GREEN tracks every owned graph node, centralizes stop/disconnect/close, awaits partial-unlock cleanup, derives suspended state from the settled context, serializes visibility operations, retains actual running state after rejected suspend, and turns rejected/no-op resume into unavailable/unlocked-false fallback without stopping walking. A self-review RED also caught expired emitter nodes retained for a second disconnect; expiry now removes their three nodes from ownership.
- Boundary RED showed the generic numeric clamp repaired a non-finite listener coordinate to `-2000`; non-finite positions now repair to `0`, finite positions clamp to `±2000`, and zero/invalid orientation vectors use stable forward/up defaults.
- Spatial events are now limited to village, market, craft yard, and gate. Only intentional talk/listen/converse/greet/sell/browse states become voice events; craft/unload/arrange/fetch-water states become work events; craft-yard emits work only; walkers/watchers and all paddies/petirtaan/bamboo activity remain silent spatially.
- The no-HUD regression now checks effective walking visibility directly: the overlay is hidden, settings and live status inherit that hidden ancestor, and the disabled reticle itself is hidden.
- Fresh browser matrix under `output/web-game/task-08/review-fix-1/` reports no errors. In paddies, active emitters remain zero. After turning and moving, listener position follows the camera from `(0, 1.58, 68)` to `(0.202457, 1.555562, 67.280608)` and forward changes from approximately `(0, -0.034993, -0.999388)` to `(0.237700, 0.005000, -0.971326)`.
- Successful visibility reports suspended `true → false`. Denied unlock and an injected rejected visibility resume both report `audioAvailable: false`, `unlocked: false`, the non-blocking walking-available message, `mode: ready`, continued movement from `z=68` to `67.701389`, and no browser errors.
- The bundled-client gameplay PNG remains byte-identical to the accepted Task 8 image at SHA-256 `bdb521b7d5d68898ef27a50a61f38b4c61dbd1b6babec74f2e4f0163b35b074a`; start/pause UI source and artifacts are unchanged.
- Fresh review-fix verification passes the focused Task 8 suite at 4 files / 22 tests and the full suite at 24 files / 145 tests. TypeScript and the Vite production build pass; `git diff --check` passes. The existing bundle-size advisory remains for the 646.03 kB minified application chunk.

## Task 9: quality, performance, and resilience RED

- Verified the assigned linked worktree on `feature/wilwatikta-first-playable`; the unchanged baseline passes 24 files / 145 tests.
- Authored focused contracts before production changes for rolling-window readiness, invalid-duration rejection, real live/manual frame measurement, sustained sub-45 fps downgrade, one-frame stability, no automatic upgrade, separate-window recommendation before auto-reduction, decline/recovery hysteresis, exact preset values, hard DPR caps, reversible application, typed required asset failures and retry, optional fallback with one safe log, accessible recommendation/WebGL/pointer-retry UI, reversible vegetation density plus camera distance/frustum culling, exact preset NPC thresholds, and a bounded Medium instanced articulated crowd path that retains 16 routines/pairing with no sprites.
- Meaningful RED: the focused seven-file run failed all new production contracts. Three new suites could not resolve the not-yet-created modules; the remaining failures were absent frame measurement callbacks, shell failure/recommendation methods, vegetation density/culling methods, dynamic NPC thresholds, and Medium batched rendering. Existing assertions remained green (20 passed).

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

## Task 3 review fix round 1

- Corridor root cause: the six vegetation chunk centers are `-60, -36, -12, 12, 36, 60`; the old `abs(center) < 9` check never excluded a chunk, so random instances landed directly on the curved raised-dike route.
- Corridor RED: a real `VegetationField` placement regression found 165 instances inside the independently checked route-origin clearance. The first route-aware placement attempt left one edge intrusion at `x=-4.41, z=5.76`; route curvature plus 1.25 m padding explained it.
- Corridor GREEN: terrain flattening, route mesh construction, and vegetation placement now share pure authored-route helpers. Per-instance deterministic rejection uses the curved center, rendered half-width, and 1.5 m safety padding. The focused regression passes with zero intrusions.
- Fix capture 1, corridor only: accepted after opening the original-size PNG. The ochre dike is continuously clear from the foreground to the horizon; browser state remains deterministic and error-free.
- Fix capture 2, vegetation silhouette: the three-leaf tuft geometry, broader seeded width/height range, and lower cluster count replace hair-thin spikes with bounded plant masses (141 draw calls / 157,599 triangles). Shape accepted, but color rejected because linear material and instance pigments multiplied into near-black foliage.
- Fix capture 3, vegetation color only: neutral base multiplication plus a moderate olive emissive fill was accepted after opening the PNG. Tufts now read as varied green/gold vegetation rather than black shapes; geometry, density, wind, camera, fog, and scene lighting were unchanged and no browser error artifact was produced.
- Fix capture 4, lighting/shadow first attempt: rejected after opening the PNG. Low warm sun established directionality, but making every tuft a shadow caster produced striped/moiré ground shadows and the fill reduction made the foreground too brown.
- Fix capture 5, lighting/shadow correction only: accepted. Vegetation no longer casts the aliasing shadow field; rounded rocks retain warm lit faces and cool shaded faces, hemisphere fill is balanced at `1.5`, and the lower warm sun uses intensity `4.6`. PCF shadowing replaces the deprecated soft-shadow constant.
- Fix capture 6, volcanic layers only: accepted. Near/mid/far cones now use distinct distances, scales, and cool olive/slate hues, producing three readable atmospheric silhouettes through the unchanged fog.
- Fix capture 7, sky balance only: accepted. A procedural, texture-free sky dome adds a cool blue-gray zenith, pale peach horizon, and restrained western sun wash. The original-size opened capture is now balanced between sky, volcanic depth, green/gold plant masses, and the clear ochre route.
- Final review-fix browser run: two deterministic 60-frame bursts were captured fresh into `output/web-game/task-03`. Both original-size PNGs were opened; wind changes the tuft silhouettes while the route remains clear and the composition remains stable. State wind strength progressed `0.444 -> 0.344`, stats stayed 142 draw calls / 158,687 triangles, PNG hashes differ, and no `errors-*.json` artifact was produced.

## Task 4: First-person movement, collision, and fullscreen

- RED evidence: `pnpm exec vitest run tests/unit/player/PlayerController.test.ts tests/unit/player/PlayerCollision.test.ts` fails because the three player modules do not exist. The tests define normal/accelerated/yaw-relative grounded movement, horizontal solid resolution, pitch clamping, terrain snapping, safe-spawn recovery, reduced-motion zero bob, normalized keyboard input, lifecycle key clearing, and one-shot pause/fullscreen commands.
- Initial GREEN exposed two deterministic collision defects. A centered contact's mathematically equal exit distances differed at floating precision and selected the rear face, while a one-second movement update resolved only its final deep overlap and tunneled past the entry face. A `1e-9` contact tie tolerance plus radius-bounded controller substeps fixed the root causes; the focused player suite then passed 18/18.
- Integration adds one player-owned camera/snapshot, a temporary accessible `#start-button` overlay, pointer-lock input gating, pause/resume, mouse look, OS reduced-motion updates, fullscreen toggling, and responsive resize without changing Task 3 exposure, fog, vegetation, wind, bloom, draw calls, or triangle count.
- The first bundled-client capture found headless Chromium rejects canvas pointer lock with `WrongDocumentError`. A RED/GREEN adapter test added rejection-safe pointer-lock requests, after which the same bundled client emitted state/screenshot files with no `errors-*.json`; walking remains gated when the browser denies lock.
- Browser verification used the byte-identical bundled web-game client copy (`e95c3bc...`) for the required start/ArrowUp/ArrowLeft/empty-frame burst, then a focused production-event adapter because headless pointer lock is unavailable. State moved from `(0, 0, 68)` to `(-0.429407, 0, 67.212417)`, yaw became `-0.24`, pitch clamped at `1.476548547`, and the paused position stayed byte-identical for 30 frames. Resume moved to `(-0.306280, 0, 66.726348)`.
- Fullscreen/resize browser evidence: viewport and WebGL buffer both changed from `1200x800` to `900x600`; `F` produced `fullscreen: true`. A real defect discovered during this chain was that `Escape` was default-prevented; its RED/GREEN regression now leaves browser fullscreen exit available while pausing/releasing pointer lock. Playwright's synthetic `Escape` pauses the app but does not exit its native headless fullscreen window, so that browser limitation is covered by the event regression rather than weakening production behavior.
- Final gameplay evidence: `output/web-game/task-04-interaction/evidence.json` reports `errors: []`; the opened horizon-level `900x600` gameplay screenshot at `output/web-game/task-04-interaction/gameplay.png` has SHA-256 `32ad81c36174d58b8c823a96c9e58b605b39d2a990d7b00c2e86e181db53c4e0` and visibly preserves the route, vegetation, clouds, haze, and volcanic layers.
- Fresh verification: focused player Vitest passes 2 files / 20 tests; full Vitest passes 9 files / 34 tests; TypeScript and Vite production build pass; `git diff --check` passes. Vite retains the existing advisory for the 572.05 kB minified Three.js application chunk.
- Next task: build the authored world architecture around the stable player/collider interfaces; replace the temporary paddy-water collider list with colliders returned by world factories when Task 6 owns those structures.

## Task 5: seamless Majapahit world route and landmarks

- RED evidence: the first focused run failed all 3 new suites because `WorldDefinition`, `NavGraph`, and `ScenarioRegistry` did not exist. Subsequent focused REDs covered the world assembler, proximity-based landmark snapshot, route terrain stability, authored landmark pads/scenario viewpoints, and the petirtaan downward camera sightline.
- Route/data GREEN: the exact closed 8-segment centerline is `1,148.1775 m`, or `656.10 s` (`10.94 min`) at `1.75 m/s`. Seven typed zones, five named spawns, seven landmarks, all primary edges, and three two-node optional market/craft/water branches are authored. Deterministic A* sorts tied neighbors by node ID; `ZoneTracker` chooses the smallest strict interior and uses the nearest route-zone point for boundaries/outside positions.
- Scenario GREEN: URL `scenario` and `seed` resolve deterministically before terrain, wind, world, player, and camera construction. Named scenarios set spawn/yaw/pitch, late-afternoon `16.25`, and seeded mean wind; invalid values report the actual `paddies`/`1365` fallback in the snapshot. `harness=1` removes the start overlay only for deterministic captures without changing production pointer-lock behavior.
- World build: added project-owned low-poly timber/bamboo/thatch raised houses; a 10-stall currently unpeopled market with counters, woven shade cloth, baskets, vessels, and produce; a kiln/work-table terracotta craft yard; a red-brick stepped split gate; and a low petirtaan-inspired water enclosure with steps, spout, and teal pool. The seamless world also owns the broad terrain, closed dike route, three branch ribbons, irrigation, chunked bamboo, vegetated boundaries, 36 colliders, and 32 legal activity anchors.
- Terrain burial defect RED/GREEN: old flattening pads at `(0,0)`, `(-76,-150)`, and `(88,-236)` did not match authored centers `(8,-165)`, `(132,-258)`, `(280,-210)`, `(340,-70)`, and `(250,90)`. Diagnostics measured market footprint variation up to `+0.3380 m`, gate `+0.2642 m`, petirtaan `+0.1283 m`, old gate spawn `+0.370823 m`, and old petirtaan spawn `-1.769510 m`. Bounded per-landmark pads and route-center gate/water viewpoints fixed clipping without flattening the full landscape.
- Systematic route failure diagnosis: route point `(130, -260)` was raised to `0.196496847 m` after route flattening because the legacy `(88, -236)` anchor was `48.3735 m` away, had blend `0.081873686`, and overwrote it with `2.4 * blend`. Moving world-route flattening after local landmark blending was the single root-cause fix.
- Final browser matrix (`output/web-game/task-05/final`): all five states report `ready`, seed `1365`, fallback `false`, time `16.25`, the expected scenario/zone/landmark, grounded deterministic spawn/camera, and no `errors-*.json`.
  - `paddies`: accepted after opening original PNG; centered ochre dike, dense wind-driven rice, layered volcanoes, and no exposed gate/petirtaan.
  - `village`: accepted; four raised timber/bamboo/thatch houses frame the continuing route with vegetation and volcanic depth.
  - `market-peak`: accepted; counters, posts, baskets, vessels, colored produce, and varied shade cloth read as a working but currently unpeopled market.
  - `gate`: accepted; two grounded, clearly split red-brick piers show stepped monumental massing and an open passage.
  - `petirtaan`: accepted after burial/camera/water iterations; low red-brick enclosure, stepped entry, stone spout, distinct teal pool, and bamboo return grove are all readable.
- Final self-review RED/GREEN: a valid numerically default seed (`seed=01365`) was incorrectly marked as a fallback because fallback reporting compared raw text with `"1365"`. A focused regression failed `true` vs `false`; fallback now derives from numeric validity and the regression passes.
- Final verification before commit: focused world/harness tests pass; full Vitest passes 12 files / 53 tests; `tsc --noEmit` and Vite production build pass; `git diff --check` passes. The existing advisory remains for the `588.19 kB` minified application chunk.
- Next task: add volumetric villagers/animation to these published anchors without changing the accepted world route, scenario cameras, or landmark materials unless a new isolated visual iteration is recorded.

## Task 5 review fix round 1

- Bamboo LOD RED: three focused regressions failed because the built world did not expose `updateDetail`. The tests require near full detail, a bounded farther proxy, hiding beyond the proxy range, inclusive deterministic thresholds, stable object identities across updates, and mixed full/proxy chunks at the petirtaan spawn.
- Bamboo LOD GREEN: each of the four prebuilt chunks now has its original 34-stalk/34-leaf full group and a 6-stalk/6-leaf low-poly proxy group. `GameApp` calls the world detail contract at spawn and after every ready player update. Squared-distance thresholds are inclusive at `120 m` for full detail and `280 m` for proxy detail; updates only mutate existing group visibility and allocate no per-frame objects.
- Petirtaan boundary evidence: the final capture retains a readable bamboo grove beside the low brick enclosure and teal pool. Its renderer load is 91 draw calls / 33,877 triangles, down 2,832 triangles from the pre-fix 36,709 while preserving mixed full/proxy chunk coverage.
- Market framing RED: projecting the actual stall canopies through the authored `market-peak` camera found a `0.303889` largest NDC-x gap. The isolated red strip belonged to the left mid-row stall, whose counter/supports fell outside the useful cluster. Moving the camera closer was rejected because it cropped the market, and compacting only the back row produced a byte-identical screenshot.
- Market framing GREEN: the back row was compacted to even 8 m spacing and the left mid-row stall moved from `x=-17` to `x=-4`. The focused projection regression now keeps visible canopies within a `0.24` maximum NDC-x gap and requires each visible canopy's counter to remain in frame. The final opened capture shows the former strip grounded by two posts and a counter as part of the near market cluster.
- Exact-source browser matrix: fresh original-size captures under `output/web-game/task-05/review-final/` cover all five named scenarios. Every state is `ready`, grounded, seed `1365`, fallback `false`, time `16.25`, and in its expected zone, with no `errors-*.json`. Paddies retains a centered dike, dense rice, faint village/market forms, and no exposed gate/petirtaan; village, market, gate, and petirtaan all remain readable.
- Focused verification before the final full run: `WorldDetail.test.ts` and `MarketFraming.test.ts` pass 4/4 tests.
- Final verification: full Vitest passes 14 files / 57 tests; `tsc --noEmit` and Vite production build pass; `git diff --check` passes. The existing bundle-size advisory remains for the 589.28 kB minified application chunk.

## Task 5 review fix round 2

- Acceptance artifact only: no product code changed. A real bundled-client run against unchanged commit `5e381e4` recaptured `market-peak` directly into the canonical `output/web-game/task-05/final/market-peak/` directory after 12 deterministic empty frames.
- The canonical PNG now has SHA-256 `b6655be28dcb5744c045023a6e9f029a1739e649081f185ddaf2bfbdbdb40e12`, exactly matching the accepted review-final render and replacing the rejected `964c4648...` artifact.
- Canonical state is `ready`, scenario `market-peak`, zone `market`, grounded at the authored spawn, seed `1365`, fallback `false`, time `16.25`, with `living market` visible, 206 draw calls / 34,443 triangles, and no `errors-0.json`.
- The canonical original-size screenshot was opened after recapture. The former red strip is visibly grounded by two posts and its counter and reads as part of the near stall cluster.
- Acceptance smoke verification: `MarketFraming.test.ts` passes 1/1, `tsc --noEmit` passes, and staged `git diff --check` passes.

## Task 6: volumetric villagers and procedural animation

- Character/animation RED: the first focused run failed because `CharacterFactory` and `NpcAnimator` did not exist. The tests define real X/Y/Z bounds with no sprites, nested torso/head/forearm/foot pivots, shared geometry/material identity, seeded appearance, named accessory sockets, six development silhouettes, opposing walk phases, bounded deterministic clips, pole-load arm damping, and distance-derived locomotion phase.
- Character/animation GREEN: project-owned faceted geometry now builds layered wrapped lower cloth, a thick upper drape and sash, articulated limbs/hands/feet, restrained face planes, three hair/head shapes, and four carried-prop silhouettes. Identical variants reuse module-level geometry and pooled materials; appearance uses seeded arithmetic only.
- Pose bug RED/GREEN: the first GREEN attempt exposed that clips overwrote the authored hips rest height (`0.76 m`) with pose deltas, which would sink every animated character. A focused baseline regression failed by exactly `0.76`; all clips now apply offsets from the shared rest height. The arm/leg test asserts opposing direction without requiring anatomically different limbs to have identical amplitude.
- Development integration RED/GREEN: `lineup=1` initially did not reach world construction. Scenario resolution now enables it only for a development build combined with `harness=1`; ordinary and production URLs keep the lineup absent. Focused character, animation, and scenario verification passes 3 files / 18 tests.
- First browser lineup capture rejected: draw calls proved the six rigs existed, but the accepted market camera showed no readable people. A projection/raycast regression identified four stall/prop-blocked head sightlines; moving only the development lineup into the clear market approach made all six visible.
- The first five-view matrix accepted near/mid/far but rejected side/back. Exact side alignment collapsed the row into overlapping bodies, while the back camera sat behind a stall counter and canopy. Development-only deterministic `lineupView=near|mid|far|side|back` spawns and a three-angle line-of-sight regression now select clear three-quarter side/back positions without changing production spawns.
- Final lineup originals under `output/web-game/task-06/final/{near,mid,far,side,back}` were all opened. Near shows six distinct heights, palettes, layered garments, hair/head shapes, articulated poses, grounded feet, cast shadows, and basket/pole/vessel/tool silhouettes; mid and far retain volumetric person silhouettes without sprite substitution. Side and back show real torso/head/cloth/prop depth, separated profiles and rear masses, and no floating or clipped limbs. All states are ready/market with zero browser error artifacts; the development-only matrix remains bounded at 440–561 draw calls and 42,599–45,165 triangles.
- Lineup-off browser regression: fresh paddies, village, market, gate, and petirtaan originals under `output/web-game/task-06/final/regression/` were all opened and are byte-identical to the accepted Task 5 review captures. All states are ready in the expected zones, `npcs` remains empty for Task 7, no error artifact exists, and ordinary stats remain 87–327 draw calls / 31,841–169,499 triangles.
- Final verification: full Vitest passes 16 files / 73 tests; TypeScript and the Vite production build pass; `git diff --check` passes. The existing advisory remains for the 601.21 kB minified application chunk.

## Task 9: adaptive quality, bounded rendering, and resilient loading

- RED evidence: the initial focused run had three missing quality/resource
  suites and nine behavior failures. Tests specify a real 180-frame rolling
  monitor, sustained-only downgrade decisions, reversible recommendations,
  exact preset values, hard DPR caps, required/optional asset contracts,
  WebGL and pointer-lock recovery, vegetation culling, live frame timing, and
  a bounded Medium crowd render path.
- Exact Low/Medium/High profiles now drive pixel ratio, shadow-map size and
  distance, vegetation density/draw distance, NPC LOD update thresholds,
  and bloom. All changes are reversible through Settings. The brief-required
  `particles` value remains in the preset contract for a future particle
  system; this first playable has no particle renderer, so it is not reported
  as an active production lever.
  A declined recommendation is suppressed until recovery reaches 52 FPS;
  sustained sub-45 FPS first recommends, then reduces automatically only
  after another full slow window.
- Performance metrics come from real live `requestAnimationFrame` deltas (or
  explicitly measured manual work), never a fabricated harness FPS. Snapshot
  telemetry publishes readiness/sample count, FPS, average/median/worst
  sustained frame time, DPR, draw calls, and triangles.
- Low and Medium preserve all 16 authored NPCs and behaviors while using
  eight instanced articulated body/prop batches. High retains the full Task 6
  rigs. Vegetation culls chunks by camera frustum and quality draw distance
  while reusing frame-loop objects.
- Visual debugging found that the simplified crowd enabled per-vertex colors
  on primitive geometry with no `color` attribute. Three multiplied valid
  instance colors by the missing black vertex color. A focused regression
  failed `true` versus required `false`; removing only `vertexColors` fixed
  the black silhouettes. A pure original-palette control remained readable,
  so no diagnostic HDR gain or palette lift was retained.
- Browser profile machine: Apple arm64, macOS 26.2; Headless Chrome
  151.0.7922.34 with SwiftShader; viewport `1200×800`, device DPR `2`.
  Rendering was sampled for 180 real live frames while simulation was paused
  after confirming the same active market pair/routines, making preset
  workloads comparable. SwiftShader FPS is diagnostic, not representative of
  hardware-accelerated player performance.
- Final Low: effective DPR `0.85`, median `22.018 FPS`, worst sustained
  `50.007 ms`, 172 draw calls, 34,792 triangles.
- Final Medium: effective DPR `1.15`, median `7.426 FPS`, worst sustained
  `142.857 ms`, 193 draw calls, 35,957 triangles. This is 57 calls below the
  `<250` working target.
- Final High: effective DPR `1.5`, median `4.165 FPS`, worst sustained
  `249.027 ms`, 672 draw calls, 47,421 triangles.
- Every preset held 16 NPCs, all eight roles, one active pair, zero duplicate
  reservations, and no captured page/console errors. All nine final
  original-resolution images in `output/web-game/task-09/final/` were opened
  and accepted: volumetric people, warm palette, market character, and
  preset-appropriate detail remain readable without overlays or silhouettes.
- Recovery adapters prove: pointer-lock denial leaves an enabled
  `Retry mouse capture` control; WebGL absence yields an accessible
  `WEBGL_UNAVAILABLE` alert and error snapshot; required asset failure exposes
  only the safe `REQUIRED_ASSET_FAILED` message; optional failure returns its
  documented fallback and logs exactly once; a 40 FPS sustained window shows
  a reversible Low recommendation that can be declined.
- Final verification: full Vitest passes 28 files / 168 tests; TypeScript and
  Vite production build pass; `git diff --check` passes. Vite retains the
  existing advisory for the 661.49 kB minified Three.js application chunk.

## Task 9 review fix round 1

- Stale-window RED: the focused lifecycle tests failed because
  `PerformanceMonitor.reset` did not exist and `QualityController.apply`
  left the prior preset's monitor at `ready: true`, `sampleCount: 3`, and
  `completedWindows: 1`. That allowed the next active preset to observe the
  previous preset's slow window.
- GREEN: `PerformanceMonitor.reset()` clears rolling samples and completed
  window phase. `QualityController.apply(preset, monitor)` resets the supplied
  monitor along with its own recommendation state. GameApp supplies its
  monitor from the single quality-change path shared by manual Settings,
  accepted recommendations, and automatic reductions.
- Focused coverage proves a single slow frame after a preset change remains
  unready, a mixed/non-slow window cannot recommend, a full recovery window
  leaves no stale recommendation, and both accepted and automatic High to
  Medium changes cannot cascade to Low without a complete fresh slow window.
- Particle audit: no particle renderer or particle-like production system
  exists. The unused renderer-side particle storage/reporting was removed.
  The exact brief-required `particles` numbers remain in the preset contract
  and are explicitly reserved for a future particle system.
- Browser lifecycle evidence:
  `output/web-game/task-09/review-fix-lifecycle/lifecycle.json`. A synthetic
  full Medium slow window (`180` samples) displayed the Low recommendation.
  Accepting it switched to Low and reset telemetry to `sampleCount: 0`,
  `ready: false`; one further slow frame produced `sampleCount: 1`, remained
  unready, and left the recommendation hidden. Browser errors were `[]`.
- Final review-fix verification: focused quality suite passes 2 files / 14
  tests; full Vitest passes 28 files / 171 tests; TypeScript and Vite
  production build pass; `git diff --check` passes. The existing Vite
  advisory is 661.53 kB minified.

## Task 9 review fix round 2

- Boundary RED: after a slow recommendation, the focused
  `slow → 50 FPS → slow` regression returned `automatic: true` on the second
  slow window instead of a fresh non-automatic recommendation. The shell RED
  also failed because no nullable recommendation synchronization method
  existed, matching the stale visible banner in GameApp.
- Root-cause GREEN: a completed non-slow window below the 52 FPS recovery
  threshold now clears only `recommendation` and `firstSlowWindow`, breaking
  the consecutive-slow chain. It deliberately leaves `declined` unchanged;
  user-declined recommendations therefore remain suppressed until a
  completed window reaches at least 52 FPS.
- GameApp now synchronizes the shell with every controller decision before
  branching. `AppShell.setQualityRecommendation(null)` hides and disarms a
  pending banner; a preset value shows it.
- Exact controller behavior is now:
  `slow → recommend`, `50 FPS → clear`, `slow → recommend`,
  `slow → automatic`. The strengthened decline test covers
  `decline → 50 FPS → slow` remaining suppressed, followed by ≥52 FPS
  recovery and a fresh recommendation.
- Browser evidence:
  `output/web-game/task-09/review-fix-boundary/boundary.json`. First slow:
  Medium, 20 FPS, banner visible. Neutral window: Medium, 50 FPS, banner
  hidden. Next slow: Medium, 20 FPS, banner visible. Consecutive slow:
  automatic Low, fresh unready monitor with zero samples, banner hidden.
  Browser errors were `[]`; the final screenshot was opened and accepted.
- Verification: focused controller/shell suite passes 2 files / 17 tests;
  full Vitest passes 28 files / 172 tests; TypeScript and Vite build pass;
  `git diff --check` passes. The existing minified chunk advisory is
  661.72 kB.
