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
import {
  InputState,
  requestPointerLockSafely,
} from "./player/InputState";
import {
  DEFAULT_MOVEMENT,
  PlayerController,
} from "./player/PlayerController";
import {
  PlayerCollision,
  type BoxCollider,
} from "./player/PlayerCollision";

const coordinateSystem = "right-handed metres: +x east, +y up, -z north" as const;
const LOOK_SENSITIVITY = 0.002;
const START_Z = 68;
const PADDY_WATER_COLLIDERS: readonly BoxCollider[] = [30, -18, -70, -124]
  .flatMap((z) =>
    [-43, 43].map((x) => ({
      minX: x - 22,
      maxX: x + 22,
      minY: -20,
      maxY: 20,
      minZ: z - 6.5,
      maxZ: z + 6.5,
    })),
  );

export class GameApp implements SimulationRuntime {
  private mode: GameMode = "loading";
  private timeSeconds = 0;
  private readonly renderer: RendererSystem;
  private readonly wind = new WindField(1365);
  private readonly terrain = new TerrainField(1365);
  private readonly environment: SceneEnvironment;
  private readonly player: PlayerController;
  private readonly input: InputState;
  private readonly startButton: HTMLButtonElement | null;
  private readonly startOverlay: HTMLElement | null;
  private readonly mediaQuery: MediaQueryList | undefined;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly browserWindow: Window = window,
    private readonly browserDocument: Document = document,
  ) {
    this.renderer = new RendererSystem(canvas);
    this.environment = createSceneEnvironment(
      this.renderer.scene,
      this.renderer.camera,
      this.terrain,
      this.wind,
    );
    const reducedMotion =
      browserWindow.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
      false;
    this.player = new PlayerController(
      this.terrain,
      new PlayerCollision(PADDY_WATER_COLLIDERS),
      {
        spawn: {
          x: 0,
          y: this.terrain.heightAt(0, START_Z),
          z: START_Z,
        },
        reducedMotion,
      },
    );
    this.input = new InputState(browserWindow, browserDocument, {
      pointerLockTarget: canvas,
      onLook: (movementX, movementY) => {
        this.player.look(
          -movementX * LOOK_SENSITIVITY,
          -movementY * LOOK_SENSITIVITY,
        );
        this.syncCamera();
      },
      onPause: () => {
        this.pause();
        this.browserDocument.exitPointerLock?.();
      },
      onToggleFullscreen: () => {
        void this.toggleFullscreen();
      },
    });
    this.input.setEnabled(false);
    this.startButton = browserDocument.querySelector("#start-button");
    this.startOverlay = browserDocument.querySelector("#start-overlay");
    this.startButton?.addEventListener("click", this.requestPointerLock);
    browserDocument.addEventListener(
      "pointerlockchange",
      this.onPointerLockChange,
    );
    browserDocument.addEventListener(
      "fullscreenchange",
      this.resizeFromContainer,
    );
    this.mediaQuery = browserWindow.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    );
    this.mediaQuery?.addEventListener("change", this.onReducedMotionChange);
  }

  initialize(): void {
    this.mode = "ready";
    this.environment.update(this.timeSeconds);
    this.syncCamera();
    this.render(0);
    if (this.startButton) {
      this.startButton.disabled = false;
    }
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.renderer.resize(width, height, pixelRatio);
    this.render(0);
  }

  update(dtSeconds: number): void {
    this.timeSeconds += dtSeconds;
    this.environment.update(this.timeSeconds);
    if (this.mode === "ready") {
      this.player.update(dtSeconds, this.input.snapshot());
      this.syncCamera();
    }
  }

  render(_alpha: number): void {
    this.syncCamera();
    this.renderer.render();
  }

  pause(): void {
    if (this.mode === "ready") {
      this.mode = "paused";
    }
    this.input.setEnabled(false);
    if (this.startOverlay) {
      this.startOverlay.hidden = false;
    }
  }

  dispose(): void {
    this.input.dispose();
    this.startButton?.removeEventListener("click", this.requestPointerLock);
    this.browserDocument.removeEventListener(
      "pointerlockchange",
      this.onPointerLockChange,
    );
    this.browserDocument.removeEventListener(
      "fullscreenchange",
      this.resizeFromContainer,
    );
    this.mediaQuery?.removeEventListener(
      "change",
      this.onReducedMotionChange,
    );
    this.renderer.dispose();
  }

  snapshot(): GameSnapshot {
    const wind = this.wind.sample(0, 0, this.timeSeconds);
    const stats = this.renderer.stats();

    return {
      coordinateSystem,
      mode: this.mode,
      scenario: "wilwatikta-first-playable",
      player: {
        position: { ...this.player.position },
        velocity: { ...this.player.velocity },
        grounded: this.player.grounded,
        yaw: this.player.yaw,
        pitch: this.player.pitch,
        headBobOffset: this.player.headBobOffset,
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

  private syncCamera(): void {
    this.renderer.camera.position.set(
      this.player.position.x,
      this.player.position.y +
        DEFAULT_MOVEMENT.eyeHeight +
        this.player.headBobOffset,
      this.player.position.z,
    );
    this.renderer.camera.rotation.set(
      this.player.pitch,
      this.player.yaw,
      0,
      "YXZ",
    );
  }

  private readonly requestPointerLock = (): void => {
    if (this.mode !== "ready" && this.mode !== "paused") {
      return;
    }

    void requestPointerLockSafely(this.canvas);
  };

  private readonly onPointerLockChange = (): void => {
    const locked = this.browserDocument.pointerLockElement === this.canvas;
    this.input.setEnabled(locked);
    if (locked) {
      this.mode = "ready";
      if (this.startOverlay) {
        this.startOverlay.hidden = true;
      }
      this.canvas.focus();
      return;
    }

    this.pause();
  };

  private readonly toggleFullscreen = async (): Promise<void> => {
    const container = this.canvas.parentElement;
    if (!container) {
      return;
    }

    try {
      if (this.browserDocument.fullscreenElement) {
        await this.browserDocument.exitFullscreen();
      } else {
        await container.requestFullscreen();
      }
    } catch {
      // Fullscreen can be denied without affecting walking or rendering.
    } finally {
      this.resizeFromContainer();
    }
  };

  private readonly resizeFromContainer = (): void => {
    const container = this.canvas.parentElement;
    if (!container) {
      return;
    }
    this.resize(
      container.clientWidth,
      container.clientHeight,
      this.browserWindow.devicePixelRatio || 1,
    );
  };

  private readonly onReducedMotionChange = (
    event: MediaQueryListEvent,
  ): void => {
    this.player.setReducedMotion(event.matches);
  };
}
