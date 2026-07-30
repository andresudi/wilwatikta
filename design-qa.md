# Wilwatikta design QA

Date: 2026-07-30
Gate: Task 11 benchmark-parity remediation
Evidence: `output/web-game/task-11/reference/current-head-qa-sheet-v3.png`

## Final decision

The final combined sheet was opened at original resolution. It shows the
audited Lentils source beside current paddies, market, gate, and petirtaan
captures. Wilwatikta does not imitate the reference's Japanese/fantasy
content or exact asset grammar; it now carries the benchmark's important
composition and rendering relationships into the Majapahit-inspired world:
a close vegetation bank against a readable route, distant atmospheric depth,
warm/cool light separation, restrained softening, and clear foreground,
midground, and landmark hierarchy.

## Findings

### P0

None.

### P1

None.

### P2

None.

## Accepted non-actionable differences

- Wilwatikta's five-leaf low-poly tufts remain broader than the reference's
  fine analytic blades. The dedicated 1,400-root thin bank batch resolves
  sparse continuity without exceeding the Medium draw-call limit; adding
  more geometry would spend the remaining budget for a style change rather
  than fix a readability defect.
- The market surface remains deliberately restrained. Its eight irregular
  packed-earth wear instances ground the nearest figure and route without
  becoming a modern paved plaza or competing with stalls, goods, and NPCs.
- Gate and petirtaan use project-owned primitive geometry rather than copied
  source assets. Their batched masonry, caps, wings, paving, coping, steps,
  spout focus, and visible water now provide the required internal hierarchy.

## Accepted facets

- Default field of view: 60°.
- Paddies opening yaw: -0.70 rad at the unchanged `(0,0,68)` start; the
  northbound route remains inside the 16:9 horizontal field of view.
- Hemisphere intensity: 1.15.
- Bounded volcanic/cloud framing and camera-following shadow frustum.
- Five thousand distributed vegetation roots with five blades per tuft, plus
  one Medium-scaled 1,400-root thin near-bank batch.
- Close east opening bank with full 6.2 m route clearance.
- One eight-instance, non-colliding packed-earth market-wear batch.
- Batched split-gate masonry, wings, cornices, and passage paving.
- Batched petirtaan masonry, capped corners, descending entrance, spout focus,
  coping, and visible teal water.
- Source-grounded four-tap watercolor softening mixed at a bounded 0.08 in the
  existing grade pass, with no additional render pass or draw call.

## Objective checks

- Paddies: 236 draw calls and 435,807 reported triangles on Medium, leaving a
  14-call margin below the `<250` working limit.
- Market, gate, petirtaan: 216, 44, and 45 draw calls respectively.
- Softening is real but restrained: paddies pre/post comparison measured
  PSNR 48.68 dB and SSIM 0.999437.
- All four softened originals preserve route, faces, brick courses, steps,
  water, and silhouettes, with no browser error artifact.
- The attempted Medium bloom-strength increase was rejected and reverted:
  pre/post captures were pixel-identical (PSNR infinite, SSIM 1.0).
- Oversized orange surface patches, dark rut wedges, the -0.24 rad opening
  yaw, eight leaves per tuft, lower vegetation emissive values, and the 0.9
  hemisphere pass were all rejected from visual evidence rather than retained.

final result: passed
