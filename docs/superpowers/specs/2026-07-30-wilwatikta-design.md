# Wilwatikta: A Walk Through Majapahit

**Status:** Approved design
**Date:** 2026-07-30
**Repository:** `wilwatikta`
**Target:** Desktop browser, first playable release

## 1. Product Summary

Wilwatikta is a quiet first-person walking experience set in a fictional settlement inspired by Majapahit-era East Java around 1365. The player walks through rice fields, village lanes, a populated market, a terracotta craft yard, a monumental red-brick split gate, a water sanctuary, and a bamboo return path.

The game has no combat, quest log, scoring, or conventional dialogue system. Its purpose is presence: wind through vegetation, changing light, spatial sound, historically grounded architecture, and believable people carrying out daily routines.

The working title is creative branding, not a claim that the depicted settlement is an exact historical reconstruction.

## 2. Experience Goals

The first playable must deliver four things:

1. Closely match the painterly visual language and tranquil first-person feel of Lentils’ public CodePen, `Hoshi-no-Tani – The Valley of Stars`.
2. Establish an unmistakably Majapahit-era East Javanese identity through original terrain, architecture, props, clothing, characters, sound, and interface.
3. Let the player walk among convincing volumetric 3D villagers who work, travel, browse, carry goods, rest, and socialize.
4. Remain stable and repeatably testable through a browser-controlled development harness.

The intended emotional arc is:

`quiet landscape → signs of habitation → social density → monumental architecture → reflective water → quiet return`

## 3. Visual North Star and Source Use

### 3.1 Reference commitment

The Lentils Pen is the explicit visual benchmark, not a loose mood-board reference. Wilwatikta should closely retain these characteristics:

- Painterly, low-poly, softly sculpted geometry
- Dense vegetation with large, readable waves of wind
- Pale golden late-afternoon light
- Atmospheric haze that creates depth without hiding the route
- Restrained bloom, soft shadows, and gently compressed color
- A calm walking speed and a sense of landscape scale
- Procedural or code-authored scenery that feels cohesive rather than assembled from unrelated asset packs

The Japanese setting, rail elements, authored layout, title, interface identity, and any culturally specific assets are replaced. The Majapahit world must feel as if it was designed in the same rendering language rather than layered on top of the reference.

NPCs follow the same painterly material language, but they remain genuinely three-dimensional from every angle. Flat sprites and camera-facing billboards are not acceptable substitutes for characters.

### 3.2 MIT starting-point strategy

The public Pen will be used as a credited MIT-licensed technical starting point, subject to a dependency and asset audit at import time. Because CodePen's official archive export requires a logged-in browser and no authenticated export surface was available in the development environment, the user approved an official raw-source fallback on 2026-07-30.

The repository will:

- Preserve unmodified copies of every downloadable public source file under `third_party/hoshi-no-tani/raw/`.
- Record the Pen URL, author handle, retrieval date, individual file hashes, byte lengths, and a canonical whole-snapshot hash.
- Preserve CodePen's public-Pen MIT licensing URL and the applicable attribution notice without inventing a copyright year or archive-specific text.
- Document the reuse and transformation in `NOTICE.md`.
- Port reusable systems into original project modules instead of continuing development inside the preserved snapshot.
- Audit every external font, texture, model, sound, package, and remote URL separately. CodePen’s license for the Pen does not automatically license unrelated third-party assets.
- Exclude or replace any asset whose provenance or reuse permission is unclear.

The transformed game will have original Majapahit world content, character geometry, behavior, audio treatment, title, and UI.

## 4. Historical and Cultural Direction

The setting is a fictional Trowulan-inspired settlement in East Java during the reign of Hayam Wuruk, circa 1365. It is an atmospheric interpretation informed by archaeology, surviving architecture, relief imagery, terracotta finds, water-management evidence, and current scholarship.

The design must avoid presenting uncertain reconstruction choices as established fact. The eventual credits or about screen should describe the world as “inspired by Majapahit-era East Java” rather than a precise reconstruction.

### 4.1 Required visual vocabulary

- Red-brick monumental architecture and a split gateway
- Timber, bamboo, and thatch domestic structures
- Rice cultivation, irrigation channels, raised dike paths, and wet ground
- Terracotta vessels, roof elements, craft materials, baskets, wood, and market produce
- A water sanctuary or `petirtaan`-inspired area
- Tropical vegetation including bamboo and regionally appropriate broadleaf plants
- A distant volcanic horizon
- Wrapped garments, practical working clothing, tied hair, head coverings, and carried goods derived from historical references

### 4.2 Avoid

- Generic European medieval imagery
- Treating modern Balinese architecture as an interchangeable proxy for fourteenth-century East Java
- Modern batik motifs used without evidence
- Uniformly ornate “royal” clothing for ordinary residents
- Japanese buildings, railways, signage, or names left over from the source
- Claims that invented dialogue, ritual, costume details, or street layouts are documented facts

Historical research is a continuing art-direction gate, not a reason to postpone the playable prototype. Uncertain elements should be simplified, fictionalized, or labeled internally for review.

## 5. First Playable World

### 5.1 Scope

The world is one seamless, bounded landscape designed for an 8–12 minute primary walking loop. It should look open without promising an enormous open world. Water, fields, terrain, vegetation, and sightline design form natural boundaries.

There are no loading screens between areas.

### 5.2 Route

1. **Rice-field beginning**
   The player starts on a raised path beside paddies. Wind, insects, irrigation water, and the volcanic horizon establish the game’s visual and sonic scale.

2. **Village edge**
   Timber and thatch houses, smoke, tools, children, residents, and returning farmers introduce habitation without immediately crowding the player.

3. **Living market**
   This is the social center and the densest crowd scene. The player passes among stalls, vendors, buyers, porters, families, guards, craft workers, and travelers.

4. **Terracotta craft yard and split gate**
   The route reveals material culture before arriving at monumental red-brick architecture. It should feel like part of a functioning settlement, not an isolated museum piece.

5. **Water sanctuary edge**
   A quieter `petirtaan`-inspired place changes the palette and soundscape. The player receives a reflective pause after the market.

6. **Bamboo return**
   Bamboo and dense vegetation hide the world boundary and fold the path naturally back toward the starting landscape.

Short optional branches near the market, craft yard, and water allow discovery without making the route confusing.

### 5.3 Population

The market contains 12–20 active NPCs at its busiest state. Other areas are deliberately sparser. The density gradient must be readable in both sound and sight:

- Rice fields: 0–3 nearby people
- Village edge: 3–7 nearby people
- Market: 12–20 active people
- Gate and craft yard: 4–8 nearby people
- Water and bamboo: 0–4 nearby people

## 6. Player Experience

### 6.1 Controls

- Mouse: first-person look
- `WASD` and arrow keys: walk
- `Shift`: optional faster walk
- `Esc`: release pointer lock and show pause controls
- Pointer click: enter the experience or regain pointer lock

The public player build has no fly mode. Developer movement and teleport controls are available only through the harness.

### 6.2 Movement feel

Movement should preserve the reference’s calm pacing:

- Grounded acceleration and deceleration
- Gentle slopes and step handling
- Collision with terrain, buildings, market stalls, water boundaries, and major props
- Subtle head movement, disabled when reduced-motion is selected
- No stamina, jumping puzzle, or parkour
- A recovery point if the player leaves valid walkable terrain

### 6.3 Interface and accessibility

The interface stays minimal:

- Title and “Click to walk” start overlay
- Compact controls reminder
- Pause/settings panel
- Quality preset
- Mouse sensitivity
- Field-of-view control within a safe range
- Master volume and mute
- Reduced head motion
- Optional reticle

The experience remains usable without audio. Important state is not communicated through color alone.

## 7. Technical Architecture

### 7.1 Foundation

- Vite
- TypeScript
- Three.js
- Browser-native Web Audio
- Playwright-driven development and smoke-test harness

The codebase is organized by responsibility:

```text
wilwatikta/
├── third_party/
│   └── hoshi-no-tani/       # Preserved, credited raw MIT source snapshot
├── src/
│   ├── engine/              # Renderer, frame loop, input, collision, resources
│   ├── world/               # Terrain, vegetation, landmarks, zones, anchors
│   ├── npc/                 # Characters, animation, schedules, navigation
│   ├── audio/               # Ambience, emitters, mixing, audio state
│   ├── ui/                  # Start, pause, settings, accessibility
│   └── harness/             # Test-only bridge and deterministic scenarios
├── tests/
│   └── harness/             # Browser walks, state assertions, screenshots
├── public/
│   └── assets/              # Audited project assets
├── docs/
│   └── superpowers/specs/
├── LICENSE
└── NOTICE.md
```

### 7.2 Runtime composition

`GameApp` owns startup and shutdown. It composes:

- `RendererSystem`
- `WorldClock`
- `WindField`
- `WorldStreamer`
- `PlayerController`
- `CrowdManager`
- `AudioDirector`
- `SettingsStore`
- `HarnessBridge` in development or test builds

The frame loop uses a fixed simulation step with interpolated rendering. Movement, NPC schedules, animation phases, and test advancement therefore remain stable when rendering frame rate changes.

### 7.3 Data flow

```text
input → player controller → collision/navigation → camera
clock + weather seed → wind/light/fog/audio/world animation
zone occupancy + schedules → crowd manager → NPC states/animation/audio
simulation state → renderer + spatial audio + optional harness snapshot
```

The same simulation state powers gameplay and testing. The harness may inspect or control the world, but it must not contain a second implementation of game behavior.

## 8. Rendering and World Systems

### 8.1 Rendering pipeline

The reference source is evaluated and ported selectively. Expected reusable concepts include:

- Wind deformation
- Instanced grass
- Atmospheric fog and distance grading
- Painterly post-processing
- Lighting and tone-mapping setup
- First-person camera/input behavior
- Procedural terrain or prop-placement helpers

All systems are modularized and renamed for the new project. Japanese scene content is not carried into production modules.

### 8.2 Vegetation and wind

Grass and lightweight plants use instanced geometry, chunk-level culling, and shared materials. Wind is one coherent world field that drives:

- Grass blade bend
- Rice movement
- Bamboo and broadleaf sway
- Hanging cloth
- Selected dust or pollen particles
- Wind audio intensity

The player should see broad gusts travel across vegetation instead of every plant moving with identical timing.

### 8.3 Landscape construction

The world uses a hybrid approach:

- Authored route, market layout, gate reveal, water sanctuary, and important sightlines
- Procedural distribution for grass, rice variation, stones, small vegetation, debris, and repeated props
- Deterministic seeds for repeatable builds and screenshots

The result must support artistic composition and deterministic testing while retaining the organic richness of the reference.

### 8.4 Lighting and weather

Version one centers on late afternoon. Weather changes remain modest:

- Calm
- Passing gusts
- Slight haze variation
- Optional brief light rain if it does not threaten schedule or performance

There is no full day/night cycle in the first release. A developer-only time control may be used for tuning.

## 9. Volumetric NPC and Crowd System

### 9.1 Character construction

Characters are original, modular, low-poly 3D figures built from shared volumetric geometry. The initial implementation may use hierarchical articulated meshes rather than high-cost skinned characters, provided limb movement and silhouettes remain convincing.

Variation includes:

- Height and body proportion
- Skin tone within a researched regional palette
- Face and hair shape
- Wrapped lower garment and upper-body layers
- Garment color and restrained pattern variation
- Head coverings and tied hair
- Baskets, poles, bundles, vessels, tools, produce, and market goods

Characters are never replaced by flat sprites. Far characters may use a lower-detail 3D model.

### 9.2 Roles

The first playable includes:

- Vendor
- Buyer
- Porter
- Farmer
- Resident or family member
- Craft worker
- Guard
- Traveler

Roles control destinations, carried props, available gestures, typical speed, and activity schedules.

### 9.3 Behavior model

NPCs do not select arbitrary points and wander indefinitely. Each follows a small authored schedule assembled from reusable states:

```text
enter zone
→ walk to reserved activity anchor
→ align to anchor
→ perform role action
→ optionally interact with another NPC
→ wait or observe
→ select the next valid schedule step
→ repeat or leave zone
```

Example routines:

- Vendor: arrive → arrange goods → sell → talk → sit → sell
- Buyer: enter → browse several stalls → purchase gesture → depart
- Porter: collect load → carry through market → unload → rest
- Farmer: arrive from field → deliver produce → talk → return
- Guard: patrol → pause at gate → observe crowd → patrol
- Resident: fetch water → greet acquaintance → walk home

### 9.4 Interaction anchors

World objects publish typed activity slots:

- Sell
- Browse
- Unload
- Craft
- Rest
- Watch
- Fetch water
- Converse

Slots include position, facing, role compatibility, capacity, duration range, and optional paired-animation requirements. Reservation prevents several NPCs from occupying the same place.

Two-person and small-group interactions use a lightweight handshake: all required slots must be reserved before the interaction begins. If a participant becomes unavailable, the others return to a safe idle or schedule state.

### 9.5 Navigation and player awareness

NPCs use an authored navigation graph for major routes plus local steering for short-range avoidance. The system must:

- Keep characters on plausible paths
- Prevent repeated collisions and obvious interpenetration
- Let porters use wider routes
- Avoid blocking narrow player passages
- Allow NPCs to glance at the player nearby
- Let nearby walkers yield or sidestep when necessary

The player observes NPC life but has no dialogue menu in version one.

### 9.6 Animation

Required animation families:

- Idle, breathe, look, weight shift
- Walk with role and load variation
- Sit and stand
- Browse, reach, exchange, arrange goods
- Lift, carry, unload
- Work gesture
- Talk, listen, greet
- Yield or sidestep

Foot placement and world velocity must agree closely enough to avoid obvious sliding.

### 9.7 Crowd performance

- Near: full articulated rig, full action set, player reactions
- Mid: reduced update frequency and simplified animation
- Far: lower-detail volumetric 3D mesh and reduced behavior updates
- Shared geometry and materials wherever visually acceptable
- Distance, visibility, and zone importance govern update frequency

Crowd simulation remains deterministic under a fixed seed.

## 10. Audio

Audio layers change across the route:

- Wind and vegetation
- Insects and birds
- Irrigation and sanctuary water
- Footsteps by surface
- Distant settlement activity
- Spatial market calls and conversation textures
- Craft and carried-object sounds

Market voices are short ambient phrases or non-lexical conversation textures, not an interactive dialogue system. Language content must receive cultural and linguistic review before release.

All audio must be project-owned, newly generated for the project, or sourced under a compatible license with attribution. Audio starts only after user interaction, supports mute immediately, and degrades gracefully if browser audio initialization fails.

## 11. Development Harness and Iteration Loop

### 11.1 Purpose

The harness makes visual matching, movement, crowd behavior, and performance repeatable. It is a development workbench, not a player-facing feature.

### 11.2 Deterministic scenarios

Development URLs or commands can select:

- Seed
- Spawn location
- Time and light state
- Wind state
- Crowd density
- Quality preset
- Audio enabled or disabled

Named scenarios include at least:

- `paddies`
- `village`
- `market-peak`
- `gate`
- `petirtaan`
- `full-loop`

### 11.3 Test bridge

A development-only browser interface exposes narrowly scoped controls:

- Read player position and grounded state
- Read current zone, clock, wind, frame statistics, and NPC counts
- List NPC role, schedule state, current anchor, and animation state
- Teleport the player to a named spawn
- Set time, wind, seed, and crowd density
- Pause and advance simulation by a known duration
- Capture a concise text snapshot of visible game state

Production builds omit mutation controls.

### 11.4 Iteration loop

1. Make one focused change.
2. Launch a clean deterministic scenario.
3. Run a scripted browser walk.
4. Capture screenshots, state, frame timing, and console output.
5. Compare against the reference-quality checklist and the previous accepted build.
6. Fix the largest observed gap.
7. Repeat.

### 11.5 Automated checks

The harness should verify:

- The game reaches an interactive state.
- Pointer-lock fallback UI works.
- The player moves, remains grounded, and cannot pass through major structures.
- The full route can be traversed without falling outside the world.
- Market population reaches the expected range.
- NPCs transition through role-appropriate non-walking actions.
- Activity-slot reservations do not overlap.
- No unhandled browser errors occur.
- Key screenshots render non-empty scenes from stable camera positions.
- Sustained frame time does not cross the agreed local baseline without being reported.

## 12. Performance and Resilience

### 12.1 Performance target

The design target is a smooth 60 fps experience at the Medium preset on a recent desktop browser. Since hardware varies, verification records the machine, browser, viewport, pixel ratio, median frame time, and worst sustained frame-time window rather than making an unsupported universal guarantee.

The game should automatically recommend or enter a lower preset if sustained performance falls below approximately 45 fps.

Quality presets control:

- Render pixel ratio
- Shadow resolution and distance
- Grass density and draw distance
- Post-processing quality
- NPC detail distances and update frequency
- Particle density

Initial working budgets:

- 12–20 active NPCs in the market
- Fewer than 250 steady-state draw calls at Medium
- Instanced vegetation and repeated props
- Capped device pixel ratio
- No uncontrolled object allocation in the frame loop

Budgets may be revised from measured evidence, but visual parity and 3D NPC requirements cannot be silently removed to meet them.

### 12.2 Error handling

- Detect missing WebGL support and show a clear explanation.
- Track asset loading and show actionable failure states instead of a blank canvas.
- Replace optional failed assets with safe placeholders where possible.
- Recover cleanly from pointer-lock loss.
- Pause or reduce work when the tab is hidden.
- Keep settings reads tolerant of missing or invalid local storage.
- Handle audio initialization failure without blocking walking.
- Return the player to the nearest safe spawn if world validity checks fail.
- Surface unhandled development errors in the harness.

## 13. First-Release Boundaries

Version one does not include:

- Combat
- Quests or objectives
- Inventory or economy
- Player dialogue choices
- Branching narrative
- Rideable transport
- Full day/night cycle
- Large streaming open world
- Multiplayer
- Mobile-first optimization
- Photorealistic characters
- Claims of exact historical reconstruction

These exclusions protect the visual quality, crowd believability, and performance of the core walking experience.

## 14. Mandatory Claude Code Opus 5 Review

After implementation and internal verification pass, the current branch must receive a final independent review from the user's local Claude Code installation.

The review gate uses:

- Executable: `~/.local/bin/claude`
- Installed CLI version at design time: `2.1.220`
- Non-interactive print mode
- `--model opus`
- Read-only or planning permission mode with editing tools disabled
- Structured JSON output so the resolved model and review result can be recorded

The reviewer receives the design specification, implementation plan, current Git diff and commit history, test commands, captured harness evidence, and instructions to inspect:

- Spec coverage and missing requirements
- Three.js/WebGL correctness
- Rendering fidelity to the approved benchmark
- Player movement and collision
- NPC geometry, animation, schedules, navigation, and crowd performance
- Harness determinism and test quality
- Browser failure handling
- Dependency, asset provenance, attribution, and license risks
- Maintainability, unnecessary complexity, and release blockers

Claude Code must not modify the repository during this review. Critical and high-severity findings must be fixed. Medium findings must be fixed or recorded with a concrete rationale. Tests and harness scenarios are rerun after fixes. Material fixes require a follow-up Claude Code review.

The final review record is saved to `docs/reviews/claude-opus-5-final.md` with:

- CLI version
- Exact review command
- Commit reviewed
- Resolved model evidence
- Findings
- Resolution for every finding
- Verification rerun results
- Follow-up review result when required

The review is considered incomplete if the CLI is unavailable, authentication fails, the requested model does not resolve to Opus 5, or the output cannot be validated. In that case, project completion is blocked and the user is told exactly what must be restored.

## 15. Acceptance Criteria

The first playable is accepted when all of the following are true:

### Visual

- Side-by-side captures demonstrate a close match to the reference’s grass motion, haze, warm palette, painterly geometry, light response, and calm sense of scale.
- The scene contains no leftover Japanese-specific landmarks, rail elements, names, or UI.
- The Majapahit visual vocabulary is readable in paddies, settlement materials, market props, red-brick architecture, water infrastructure, clothing, and volcanic landscape.
- NPCs and environment appear to belong to one coherent rendering style.

### World and movement

- The primary route takes approximately 8–12 minutes at normal walking speed.
- The six route areas connect without loading screens.
- The player cannot walk through primary architecture or fall through intended terrain.
- Optional branches return clearly to the main route.
- Controls, pause, sensitivity, volume, quality, and reduced-motion settings work.

### Crowd

- The peak market scenario contains 12–20 active volumetric NPCs.
- At least six visibly distinct silhouettes are present.
- At least four NPCs concurrently perform meaningful non-walking activities during a normal market visit.
- Vendors, buyers, porters, farmers, residents, craft workers, guards, and travelers use recognizable role routines.
- NPCs avoid obvious sustained overlap, do not routinely block the player, and do not visibly slide through their walk cycle.
- No character becomes a camera-facing flat sprite.

### Atmosphere

- Wind visibly travels through multiple vegetation types.
- Audio transitions naturally between quiet fields, village, market, water, and bamboo.
- Muting is immediate and the game remains playable without sound.

### Harness and stability

- Every named scenario can be launched deterministically.
- Scripted tests traverse the critical route and collect screenshots, state, console errors, and frame timing.
- The tested build produces no unhandled console errors.
- Medium quality meets the recorded local performance target or reports an actionable regression.
- Missing optional assets and denied audio or pointer lock do not produce a blank or unrecoverable experience.

### Licensing

- The original Pen raw-source snapshot, source URL, author attribution, retrieval date, per-file hashes, canonical snapshot hash, and CodePen MIT licensing evidence are preserved.
- Every shipped third-party dependency and asset has documented provenance.
- No unverified remote media is included in the production build.

### Independent final review

- Claude Code runs in non-editing mode with `--model opus`.
- Structured output confirms that the resolved model is Opus 5.
- Critical and high findings are resolved.
- Medium findings are resolved or documented with a concrete rationale.
- Tests and harness scenarios pass after review-driven fixes.
- `docs/reviews/claude-opus-5-final.md` records the evidence and disposition.

## 16. References

- Lentils, `Hoshi-no-Tani – The Valley of Stars`: https://codepen.io/editor/lentils801/pen/019f9b4b-10d7-7f77-817f-f4eb83fdb289
- Lentils’ original X post: https://x.com/Lentils80/status/2081136109778538917
- CodePen licensing documentation: https://blog.codepen.io/docs/pens/licensing/
- CodePen Pen documentation: https://blog.codepen.io/docs/pens/
- UNESCO tentative-list description of the former capital city of Majapahit: https://whc.unesco.org/en/tentativelists/5466/
