# Wilwatikta

**A quiet first-person walk through a living, Majapahit-era East Javanese settlement, rendered in the browser.**

![Wind moving through the rice paddies in Wilwatikta](docs/media/preview.gif)

▶ **[Watch the 60-second walkthrough (MP4, 5 MB)](docs/media/wilwatikta-walkthrough.mp4)**

Wilwatikta is a walking game set in a fictional settlement inspired by East Java around 1365. You walk through rice paddies, village lanes, a busy market, a terracotta craft yard, a red-brick split gate, a water sanctuary (*petirtaan*), and a bamboo grove that leads you back where you started.

It has no combat, quests, score, or dialogue trees. The point is to be there: wind travelling through the grass, low golden light, spatial sound, and villagers going about their day around you.

> The name *Wilwatikta* is an old name for Majapahit. The settlement is an artistic interpretation grounded in published research, not an exact historical reconstruction.

## Screenshots

| | |
| :---: | :---: |
| ![Rice paddies and stilt houses at the start of the walk](docs/media/paddies.jpg) | ![Terracotta craft yard with split gates on the horizon](docs/media/terracotta-yard.jpg) |
| Rice paddies and stilt houses | Terracotta craft yard, split gates on the horizon |
| ![Villagers walking across the fields](docs/media/villagers.jpg) | ![Late-afternoon light through the bamboo grove](docs/media/bamboo-grove.jpg) |
| Villagers on their daily routines | The bamboo grove on the return path |

## Features

- **Painterly low-poly world.** Soft-sculpted geometry, warm late-afternoon light, atmospheric haze, and a watercolor-style post-processing pass.
- **Wind you can see.** A travelling wind field drives rice, grass, bamboo, and broadleaf vegetation as one system, so gusts roll across the landscape.
- **Seven connected zones** on one seamless loop: paddies, village, market, craft yard, gate, petirtaan, and bamboo grove.
- **Living crowd.** Fully 3D, articulated villagers (no billboards) follow role-based schedules: porters carry goods, vendors trade, people browse, rest, and stop to talk. They path-find with A\* and sidestep each other and the player.
- **Procedural spatial audio.** Wind, water, and market ambience are synthesized in the browser at runtime and mixed per zone as you walk.
- **Adaptive quality.** A performance monitor recommends a lower quality preset when the frame rate stays below target.
- **Accessible settings.** Visual quality, master volume and mute, mouse sensitivity, field of view, reduced motion, and an optional reticle.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Look around (click **Begin walk** to capture the mouse) |
| `W` `A` `S` `D` / arrow keys | Walk |
| `Shift` | Walk faster |
| `F` | Toggle fullscreen |
| `Esc` | Pause and open settings |

Best experienced in a desktop browser with WebGL and hardware acceleration enabled, using a mouse.

## Getting started

Requirements: **Node.js 24+** and **pnpm 11** (the repo pins `pnpm@11.9.0`; `corepack enable` will pick it up).

```bash
pnpm install
pnpm dev        # start the dev server at http://localhost:5173
```

Other scripts:

```bash
pnpm build      # type-check and build a production bundle into dist/
pnpm test       # run the Vitest unit suite
```

### Jump to a zone

Add a `scenario` query parameter to start somewhere specific:

```text
http://localhost:5173/?scenario=market-peak
```

Available scenarios: `paddies`, `village`, `market-peak`, `gate`, `petirtaan`, `full-loop`. An optional `seed` (a non-negative integer, default `1365`) makes the crowd layout reproducible. Invalid values fall back to `paddies` with seed `1365`.

## Project structure

```text
src/
  engine/       renderer, painterly post-processing, fixed-step loop, quality control, settings
  world/        terrain, authored route, landmarks, vegetation, wind, navigation, zones
  npc/          character factory, animation, schedules, and crowd behaviour
  player/       input, first-person controller, collision
  audio/        audio director and per-zone mixer
  harness/      deterministic scenarios and a browser test bridge
  ui/           start, pause, and settings overlay
tests/
  unit/         Vitest suites
  harness/      scripted browser walking scenarios
third_party/    preserved source snapshot of the original CodePen (see Credits)
docs/           design spec, testing guide, historical research, asset provenance
```

## Testing

The unit suite covers the simulation loop, terrain and navigation, NPC behaviour, audio mixing, quality control, settings, and UI:

```bash
pnpm test
```

The game also exposes a deterministic browser harness (`?harness=1`, development builds only) for scripted, reproducible walk-throughs with screenshots and state dumps. See [docs/TESTING.md](docs/TESTING.md).

## Built with

- [three.js](https://threejs.org/) for rendering
- [TypeScript](https://www.typescriptlang.org/) and [Vite](https://vite.dev/)
- [Vitest](https://vitest.dev/) and [Playwright](https://playwright.dev/) for testing

All scenery, characters, props, and sound are generated in code. The game ships no third-party models, textures, fonts, or audio files.

## Credits

- **Visual inspiration and technical starting point:** [*Hoshi-no-Tani – The Valley of Stars*](https://codepen.io/editor/lentils801/pen/019f9b4b-10d7-7f77-817f-f4eb83fdb289) by Lentils (`lentils801`), a public CodePen released under the MIT license. An unmodified snapshot is kept in [`third_party/hoshi-no-tani/`](third_party/hoshi-no-tani/SOURCE.md). Wilwatikta replaces its setting, layout, architecture, characters, sound, and interface with original Majapahit-inspired work.
- **Historical research sources** are listed in [docs/research/historical-art-direction.md](docs/research/historical-art-direction.md).
- Full dependency and attribution notices are in [NOTICE.md](NOTICE.md) and [docs/ASSET_PROVENANCE.md](docs/ASSET_PROVENANCE.md).

## License

Project code and documentation are released under the [MIT License](LICENSE). The preserved CodePen snapshot under `third_party/` keeps its own attribution, described in [NOTICE.md](NOTICE.md).
