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
} from "./player/PlayerCollision";
import { resolveScenario, type ResolvedScenario } from "./harness/ScenarioRegistry";
import {
  WORLD_NAV_EDGES,
  WORLD_NAV_NODES,
  WORLD_ROUTE_ZONE_POINTS,
  WORLD_ZONES,
  visibleLandmarksAt,
} from "./world/WorldDefinition";
import { ZoneTracker } from "./world/zones/ZoneTracker";
import {
  buildWilwatiktaWorld,
  type WilwatiktaWorldBuild,
} from "./world/buildWilwatiktaWorld";
import { CrowdManager } from "./npc/CrowdManager";
import { NavGraph } from "./world/navigation/NavGraph";

const coordinateSystem = "right-handed metres: +x east, +y up, -z north" as const;
const LOOK_SENSITIVITY = 0.002;

export class GameApp implements SimulationRuntime {
  private mode: GameMode = "loading";
  private timeSeconds = 0;
  private readonly renderer: RendererSystem;
  private readonly scenario: ResolvedScenario;
  private readonly wind: WindField;
  private readonly terrain: TerrainField;
  private readonly environment: SceneEnvironment;
  private readonly world: WilwatiktaWorldBuild;
  private readonly crowd: CrowdManager;
  private readonly crowdEnabled: boolean;
  private readonly zoneTracker = new ZoneTracker(
    WORLD_ZONES,
    WORLD_ROUTE_ZONE_POINTS,
  );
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
    this.scenario = resolveScenario(browserWindow.location.href);
    this.wind = new WindField(
      this.scenario.seed,
      this.scenario.windStrength,
    );
    this.terrain = new TerrainField(this.scenario.seed);
    this.renderer = new RendererSystem(canvas);
    this.environment = createSceneEnvironment(
      this.renderer.scene,
      this.renderer.camera,
      this.terrain,
      this.wind,
    );
    this.world = buildWilwatiktaWorld(this.terrain, this.scenario.seed, {
      developmentCharacterLineup:
        this.scenario.developmentCharacterLineup,
    });
    this.renderer.scene.add(this.world.root);
    this.crowd = new CrowdManager({
      scene: this.renderer.scene,
      terrain: this.terrain,
      anchors: this.world.anchors,
      navGraph: new NavGraph(WORLD_NAV_NODES, WORLD_NAV_EDGES),
      seed: this.scenario.seed,
    });
    this.crowdEnabled = !this.scenario.developmentCharacterLineup;
    const reducedMotion =
      browserWindow.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
      false;
    this.player = new PlayerController(
      this.terrain,
      new PlayerCollision(this.world.colliders),
      {
        spawn: {
          ...this.scenario.spawn.position,
          y: this.terrain.heightAt(
            this.scenario.spawn.position.x,
            this.scenario.spawn.position.z,
          ),
        },
        reducedMotion,
      },
    );
    this.player.look(
      this.scenario.spawn.yawRadians,
      this.scenario.spawn.pitchRadians,
    );
    this.world.updateDetail(this.player.position);
    if (this.crowdEnabled) {
      this.crowd.update(0, this.player.position);
    }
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
    if (this.scenario.harness && this.startOverlay) {
      this.startOverlay.hidden = true;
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
      this.world.updateDetail(this.player.position);
      if (this.crowdEnabled) {
        this.crowd.update(dtSeconds, this.player.position);
      }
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
    this.crowd.dispose();
    this.renderer.dispose();
  }

  snapshot(): GameSnapshot {
    const wind = this.wind.sample(
      this.player.position.x,
      this.player.position.z,
      this.timeSeconds,
    );
    const stats = this.renderer.stats();
    const zone = this.zoneTracker.zoneAt(this.player.position);
    const crowd = this.crowd.debugSnapshot();

    return {
      coordinateSystem,
      mode: this.mode,
      scenario: this.scenario.id,
      player: {
        position: { ...this.player.position },
        velocity: { ...this.player.velocity },
        grounded: this.player.grounded,
        yaw: this.player.yaw,
        pitch: this.player.pitch,
        headBobOffset: this.player.headBobOffset,
        zone,
      },
      world: {
        seed: this.scenario.seed,
        scenarioFallback: this.scenario.usedFallback,
        timeOfDay: this.scenario.timeOfDay,
        windStrength: Number(wind.strength.toFixed(3)),
        visibleLandmarks: visibleLandmarksAt(this.player.position),
      },
      npcs: this.crowdEnabled ? this.crowd.snapshotVisible() : [],
      crowd: {
        active: this.crowdEnabled ? crowd.activeCount : 0,
        reservations: this.crowdEnabled ? crowd.reservationCount : 0,
        duplicateReservations: this.crowdEnabled
          ? crowd.duplicateReservations
          : 0,
        activePairs: this.crowdEnabled ? crowd.activePairCount : 0,
        nonWalking: this.crowdEnabled ? crowd.nonWalkingCount : 0,
        playerYieldCount: this.crowdEnabled ? crowd.playerYieldCount : 0,
        updatesByLod: this.crowdEnabled
          ? crowd.updatesByLod
          : { near: 0, mid: 0, far: 0 },
      },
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
