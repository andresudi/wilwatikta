# Wilwatikta design QA

Date: 2026-07-30
Gate: Task 11 benchmark-parity remediation, same-reviewer fix loop
Evidence: `output/web-game/task-11/reference/current-head-qa-sheet-v4.png`

## Final decision

The v4 combined sheet was opened at original resolution. It shows the audited
Lentils source beside the current paddies, market, gate, and petirtaan
captures. The candidate is materially closer than v3: much finer golden
wind-driven blades, a broad route-safe wet drainage foreground, lighter
rounded stones, warmer directional light and fill, softer material response,
and lifted terracotta landmarks. Market wear is warm earth rather than black
polygons, and petirtaan water remains teal without a white bloom strip.

The same reviewer approved this v4 candidate for final verification.

## Findings

### P0

None.

### P1

None.

### P2

None.

## Accepted non-actionable differences

- Wilwatikta's nine-blade low-poly tufts remain authored geometry rather than
  the reference's analytic grass. They now read as a fine continuous golden
  mass while retaining the same 15 vegetation batches.
- The market surface remains deliberately restrained. Its eight irregular
  packed-earth wear instances ground the nearest figure and route without
  becoming a modern paved plaza or competing with stalls, goods, and NPCs.
- Gate and petirtaan use project-owned primitive geometry rather than copied
  source assets. Their batched masonry, caps, wings, paving, coping, steps,
  spout focus, and visible water now provide the required internal hierarchy.

## Accepted facets

- Default field of view: 60°.
- Paddies opening yaw/pitch: -0.70/-0.09 rad at the unchanged `(0,0,68)` start; the
  northbound route remains inside the 16:9 horizontal field of view.
- Hemisphere intensity: 1.42 with warm ground fill; directional shadow
  radius 3.6 and 5.2-intensity late-afternoon sun.
- Bounded volcanic/cloud framing and camera-following shadow frustum.
- Five thousand distributed vegetation roots with nine blades per tuft, plus
  one Medium-scaled 1,400-root thin near-bank batch.
- Close east opening bank plus constant-height route-safe irrigated drainage,
  carved basin, and 48 light rim stones.
- One 12-instance, non-colliding warm packed-earth market-wear batch.
- Batched split-gate masonry, wings, cornices, and passage paving.
- Batched petirtaan masonry, capped corners, descending entrance, spout focus,
  coping, and visible teal water.
- Source-grounded edge-aware eight-tap watercolor softening mixed at a
  bounded 0.24 in the existing grade pass, with no additional render pass or
  draw call.

## Objective checks

- Paddies: 236 draw calls and 754,283 reported triangles on Medium, leaving a
  14-call margin below the `<250` working limit.
- Market, gate, petirtaan: 216, 44, and 45 draw calls respectively.
- All four v4 originals are grounded in their expected zone with null
  snapshot errors and no browser error artifact.
- The attempted Medium bloom-strength increase was rejected and reverted:
  pre/post captures were pixel-identical (PSNR infinite, SSIM 1.0).
- Oversized orange surface patches, dark rut wedges, the -0.24 rad opening
  yaw, eight leaves per tuft, lower vegetation emissive values, and the 0.9
  hemisphere pass were all rejected from visual evidence rather than retained.
- v4 iterations 1a–1d rejected near-black boulders, terrain-occluded water,
  floating earth polygons, and a terrain-conforming water wall. The retained
  horizontal water/basin composition fixes those root causes.
- The 1g market black-wear artifact and petirtaan white pool highlight were
  rejected; retained material fixes remove both in 1h/1j.

final result: passed
