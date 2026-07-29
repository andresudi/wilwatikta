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
