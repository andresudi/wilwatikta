import type {
  GameMode,
  GameSnapshot,
  SimulationRuntime,
} from "./engine/simulation/GameSnapshot";
import { RendererSystem } from "./engine/render/RendererSystem";
import {
  createSceneEnvironment,
  type SceneEnvironment,
} from "./engine/render/SceneEnvironment";
import { TerrainField } from "./world/terrain/TerrainField";
import { WindField } from "./world/wind/WindField";

const coordinateSystem = "right-handed metres: +x east, +y up, -z north" as const;

export class GameApp implements SimulationRuntime {
  private mode: GameMode = "loading";
  private timeSeconds = 0;
  private readonly renderer: RendererSystem;
  private readonly wind = new WindField(1365);
  private readonly terrain = new TerrainField(1365);
  private readonly environment: SceneEnvironment;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new RendererSystem(canvas);
    this.environment = createSceneEnvironment(
      this.renderer.scene,
      this.renderer.camera,
      this.terrain,
      this.wind,
    );
  }

  initialize(): void {
    this.mode = "ready";
    this.environment.update(this.timeSeconds);
    this.render(0);
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.renderer.resize(width, height, pixelRatio);
    this.render(0);
  }

  update(dtSeconds: number): void {
    this.timeSeconds += dtSeconds;
    this.environment.update(this.timeSeconds);
  }

  render(_alpha: number): void {
    this.renderer.render();
  }

  snapshot(): GameSnapshot {
    const wind = this.wind.sample(0, 0, this.timeSeconds);
    const stats = this.renderer.stats();

    return {
      coordinateSystem,
      mode: this.mode,
      scenario: "wilwatikta-first-playable",
      player: {
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        grounded: true,
        zone: "paddies",
      },
      world: {
        timeOfDay: 16,
        windStrength: Number(wind.strength.toFixed(3)),
        visibleLandmarks: [
          "rice paddies",
          "raised dike path",
          "volcanic ridge",
        ],
      },
      npcs: [],
      performance: {
        fps: 60,
        drawCalls: stats.drawCalls,
        triangles: stats.triangles,
      },
    };
  }
}
