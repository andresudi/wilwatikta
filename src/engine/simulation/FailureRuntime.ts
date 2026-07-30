import {
  DEFAULT_GAME_SETTINGS,
} from "../settings/GameSettings";
import type { GameSnapshot, SimulationRuntime } from "./GameSnapshot";
import { AppShell } from "../../ui/AppShell";

export interface StartupFailure {
  code: string;
  message: string;
}

export class FailureRuntime implements SimulationRuntime {
  private readonly shell: AppShell;

  constructor(
    host: HTMLElement,
    private readonly failure: StartupFailure,
  ) {
    this.shell = new AppShell(host, { ...DEFAULT_GAME_SETTINGS });
    this.shell.setFatalError(failure.code, failure.message);
  }

  initialize(): void {}

  resize(_width: number, _height: number, _pixelRatio: number): void {}

  update(_dtSeconds: number): void {}

  render(_alpha: number): void {}

  snapshot(): GameSnapshot {
    return {
      coordinateSystem:
        "right-handed metres: +x east, +y up, -z north",
      mode: "error",
      scenario: "startup",
      player: {
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        grounded: false,
        yaw: 0,
        pitch: 0,
        headBobOffset: 0,
        zone: "paddies",
      },
      world: {
        seed: 1365,
        scenarioFallback: false,
        timeOfDay: 16.25,
        windStrength: 0,
        visibleLandmarks: [],
      },
      npcs: [],
      settings: { ...DEFAULT_GAME_SETTINGS },
      performance: {
        fps: null,
        drawCalls: 0,
        triangles: 0,
        ready: false,
        sampleCount: 0,
        averageFrameMs: null,
        medianFrameMs: null,
        worstSustainedFrameMs: null,
        pixelRatio: 0,
      },
      error: { ...this.failure },
    };
  }

  dispose(): void {
    this.shell.dispose();
  }
}
