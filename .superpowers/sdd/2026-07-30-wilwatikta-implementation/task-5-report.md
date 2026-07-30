# Task 5 implementer report

Status: DONE

## Summary

Implemented the seamless Majapahit-inspired walking world on the existing painterly renderer and grounded player. The task now provides the exact closed route, seven zones, five deterministic URL scenarios, three reconnecting optional branches, deterministic A*, boundary-safe zone lookup, typed landmark/activity data, five procedural landmark builds across four factories, natural boundary/vegetation/water assembly, authored collision, and actual-position snapshot reporting.

No character meshes/animation, NPC scheduling, audio/AppShell, touch controls, or later quality-tier work was added.

## Files

Created:

- `src/harness/ScenarioRegistry.ts`
- `src/npc/NpcRole.ts`
- `src/world/ActivityAnchorDefinition.ts`
- `src/world/WorldDefinition.ts`
- `src/world/buildWilwatiktaWorld.ts`
- `src/world/landmarks/HouseFactory.ts`
- `src/world/landmarks/MarketFactory.ts`
- `src/world/landmarks/PetirtaanFactory.ts`
- `src/world/landmarks/SplitGateFactory.ts`
- `src/world/navigation/NavGraph.ts`
- `src/world/zones/ZoneTracker.ts`
- `tests/unit/harness/ScenarioRegistry.test.ts`
- `tests/unit/world/NavGraph.test.ts`
- `tests/unit/world/WorldDefinition.test.ts`

Modified:

- `src/GameApp.ts`
- `src/engine/render/SceneEnvironment.ts`
- `src/engine/simulation/GameSnapshot.ts`
- `src/world/terrain/TerrainField.ts`
- `src/world/wind/WindField.ts`
- `tests/unit/harness/HarnessBridge.test.ts`
- `tests/unit/world/TerrainField.test.ts`
- `progress.md`

## RED / GREEN evidence

- Initial RED: focused Vitest run failed 3/3 suites at missing `WorldDefinition`, `NavGraph`, and `ScenarioRegistry` module boundaries.
- Assembly RED: `buildWilwatiktaWorld` missing.
- Snapshot RED: `visibleLandmarksAt is not a function`.
- Route terrain RED: `(130, 0, -260)` returned `0.196496847` instead of stable `0`.
- Burial RED: landmark footprint `(16, -165)` returned `-0.0637567`; diagnostics also measured market `+0.3380`, gate `+0.2642`, petirtaan `+0.1283`, old gate spawn `+0.370823`, and old petirtaan spawn `-1.769510`.
- Water-view RED: petirtaan pitch `-0.035` failed the required downward sightline (`<= -0.1`).
- Self-review RED: valid `seed=01365` resolved to `1365` but incorrectly reported fallback `true`; fallback now follows numeric validity rather than raw string equality.
- Focused GREEN: world/terrain contracts pass 14/14 in the final focused run.
- Final GREEN: 12 test files / 53 tests passed.

## Route math and connectivity

- Exact length: `1,148.177525650394 m`.
- At `1.75 m/s`: `656.101443 s`, or `10.935 min`, inside the required 8–12 minute range.
- Route is closed at the exact first/last point.
- Primary route nodes `route-0` through `route-6` connect sequentially and close `route-6 -> route-0`.
- Market, craft, and water branches each contain two off-route nodes and reconnect to two distinct primary route nodes.
- A* returns exact endpoint points, uses Euclidean cost/heuristic, and orders tied neighbors stably by ID.

## Scenario determinism

- `resolveScenario()` accepts URL strings, `URL`, or `URLSearchParams`.
- Same scenario/seed resolves byte-identically.
- Seed changes deterministic wind state while preserving named spawn/camera.
- Invalid scenario/seed falls back to `paddies` / `1365` and reports `scenarioFallback: true`.
- Final GameApp resolves scenario before constructing seeded `TerrainField`, `WindField`, vegetation/world, collision, player, and camera.
- Snapshot scenario, seed/fallback, zone, time, wind, and visible landmarks come from the resolved scenario and actual player position.

## World and landmark outputs

- Full route terrain, primary/branch path ribbons, paddy irrigation, chunked bamboo, broadleaf natural boundary, hidden world edge colliders.
- 36 total authored `BoxCollider`s replace Task 4's temporary water collider list.
- 32 typed activity anchors with positive capacity/duration, role restrictions, and positions outside solids.
- Procedural, project-owned Three.js groups only; no remote/proprietary assets, sprites, Japanese roofs, torii, rails, or copied reference landmarks.

## Opened visual evidence

Final artifacts are under `output/web-game/task-05/final/`; all original PNGs were opened at original detail.

- Paddies (`zone: paddies`, SHA-256 `46a5ffb7...`): centered raised dike, dense rice/grass framing, readable layered volcanoes and pale haze; later gate/water concealed.
- Village (`zone: village`, SHA-256 `dbeebf88...`): four raised timber/bamboo/thatch homes, stilts/posts visible, route continues through habitation.
- Market peak (`zone: market`, SHA-256 `964c4648...`): stall row has counters/posts, baskets, terracotta vessels, colored produce and varied shade cloth; no terrain-buried props after bounded pad fix.
- Gate (`zone: gate`, SHA-256 `16925cc2...`): grounded stepped red-brick split piers read clearly with open central passage.
- Petirtaan (`zone: petirtaan`, SHA-256 `ebc3c2f9...`): low red-brick water enclosure, stepped entry, spout, distinct teal pool, and adjacent bamboo grove read from deterministic downward camera.

Every final state is `ready`, uses seed `1365`, reports fallback `false` and time `16.25`, matches the expected zone/scenario/landmark, and has no console-error file.

## Final verification

- `pnpm test`: PASS — 12 files / 53 tests.
- `pnpm build`: PASS — TypeScript and Vite.
- Browser matrix: PASS — five named scenarios, state + screenshot, no error artifacts.
- `git diff --check`: PASS.
- Build advisory only: minified app chunk is `588.19 kB`, above Vite's default 500 kB advisory.

## Commit

`704f008` — `feat: build the seamless Majapahit walking route`

## Concerns

- The application remains a single Three.js bundle and retains Vite's existing size advisory; quality-tier/code-splitting work is outside Task 5.
- Market is deliberately unpeopled in this task; Task 6 owns volumetric characters and Task 7 owns scheduling/crowd behavior.

## Review fix round 1

Implemented the two requested review corrections without changing route, spawn, camera, or landmark ownership:

- Added a world-owned `updateDetail(viewerPosition)` contract consumed by `GameApp` at spawn and after each ready player update.
- Split every bamboo chunk into prebuilt full (34 stalks + 34 leaves) and proxy (6 stalks + 6 leaves) groups. Full detail is active through an inclusive `120 m`; proxy detail is active beyond that through an inclusive `280 m`; both are hidden farther away. The update loop uses squared distance and visibility mutation only, with no per-frame object allocation.
- Added `WorldDetail.test.ts`. Its initial 3-test RED was `world.updateDetail is not a function`; all three now pass, including exact-boundary/object-identity coverage and the petirtaan mixed-detail boundary.
- Diagnosed the market strip with the real 52° camera projection: the original visible canopy cluster had a maximum NDC-x gap of `0.303889`. A closer camera was rejected due to cropping, while a back-row-only layout change yielded a byte-identical capture. The isolated strip was the left mid-row stall.
- Compacted the back row to 8 m spacing and moved that mid-row stall from `x=-17` to `x=-4`. `MarketFraming.test.ts` now requires every visible canopy to retain a visible counter and the largest canopy gap to be at most `0.24`; it passes. The opened final market image shows posts and counter beneath the formerly isolated canopy.

Fresh exact-source captures are in `output/web-game/task-05/review-final/`. All five scenario snapshots are ready, grounded, deterministic, in the expected zones, and error-free:

- Paddies: 327 draw calls / 169,499 triangles; centered dike, dense rice, faint early-route forms, later gate/water concealed.
- Village: 245 / 44,047; accepted unchanged.
- Market peak: 206 / 34,443; corrected canopy grounded and clustered.
- Gate: 87 / 31,841; accepted unchanged.
- Petirtaan: 91 / 33,877; teal pool and mixed-detail bamboo boundary remain readable, with 2,832 fewer triangles than the pre-fix capture.

Focused review-fix verification passes 2 files / 4 tests. Full Vitest passes 14 files / 57 tests; `tsc --noEmit`, Vite production build, and `git diff --check` pass. The only build output is the existing size advisory for the 589.28 kB minified application chunk. The corrections are committed separately from the Task 5 implementation commit.

Review-fix commit: `5e381e4` — `fix: add bamboo detail LOD and market framing`

## Review fix round 2

This round updates acceptance evidence only; product code is unchanged.

- Ran the bundled web-game client against exact commit `5e381e4` and wrote a fresh, real 12-frame `market-peak` capture directly into `output/web-game/task-05/final/market-peak/`.
- Canonical screenshot SHA-256: `b6655be28dcb5744c045023a6e9f029a1739e649081f185ddaf2bfbdbdb40e12`. It byte-matches the accepted `review-final` render and supersedes the rejected canonical hash `964c4648...`.
- Canonical snapshot: mode `ready`; scenario `market-peak`; zone `market`; player grounded at `(102, 0, -235)`; seed `1365`; fallback `false`; time `16.25`; visible landmarks `timber and thatch village` and `living market`; 206 draw calls / 34,443 triangles.
- No `errors-0.json` artifact was emitted.
- Opened the canonical PNG at original resolution after capture. Two posts and the counter ground the formerly isolated red canopy, which now reads as part of the near market cluster.
- Acceptance smoke verification passes: focused `MarketFraming.test.ts` 1/1, `tsc --noEmit`, and staged `git diff --check`.
