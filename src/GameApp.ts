import type {
  GameMode,
  GameSnapshot,
  SimulationRuntime,
} from "./engine/simulation/GameSnapshot";

const coordinateSystem = "right-handed metres: +x east, +y up, -z north" as const;

export class GameApp implements SimulationRuntime {
  private mode: GameMode = "loading";
  private readonly context: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Wilwatikta requires a 2D canvas context.");
    }

    this.context = context;
  }

  initialize(): void {
    this.mode = "ready";
    this.render(0);
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.canvas.width = Math.max(1, Math.round(width * pixelRatio));
    this.canvas.height = Math.max(1, Math.round(height * pixelRatio));
    this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    this.render(0);
  }

  update(_dtSeconds: number): void {}

  render(_alpha: number): void {
    this.context.fillStyle = "#c7794e";
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  snapshot(): GameSnapshot {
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
        windStrength: 0.2,
        visibleLandmarks: ["rice paddies"],
      },
      npcs: [],
      performance: { fps: 60, drawCalls: 0, triangles: 0 },
    };
  }
}
