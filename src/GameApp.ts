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
import {
  SettingsStore,
  type GameSettings,
  type SettingsStorage,
} from "./engine/settings/GameSettings";
import { AppShell } from "./ui/AppShell";
import {
  AudioDirector,
  spatialActivityFromNpcs,
  type ListenerPose,
} from "./audio/AudioDirector";
import { Vector3 } from "three";
import { PerformanceMonitor } from "./engine/quality/PerformanceMonitor";
import {
  QualityController,
} from "./engine/quality/QualityController";
import type { QualityPreset } from "./engine/settings/GameSettings";
import type { RequiredAssetError } from "./engine/resources/AssetManager";

const coordinateSystem = "right-handed metres: +x east, +y up, -z north" as const;
const LOOK_SENSITIVITY_SCALE = 0.004;

export class GameApp implements SimulationRuntime {
  private mode: GameMode = "loading";
  private timeSeconds = 0;
  private readonly renderer: RendererSystem;
  private readonly performanceMonitor = new PerformanceMonitor(180);
  private readonly qualityController: QualityController;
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
  private readonly settingsStore: SettingsStore;
  private settings: GameSettings;
  private readonly shell: AppShell;
  private readonly audio: AudioDirector;
  private readonly audioForward = new Vector3();
  private readonly audioListener: ListenerPose = {
    position: { x: 0, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: -1 },
    up: { x: 0, y: 1, z: 0 },
  };
  private readonly mediaQuery: MediaQueryList | undefined;
  private harnessStarted = false;
  private error: { code: string; message: string } | undefined;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly browserWindow: Window = window,
    private readonly browserDocument: Document = document,
  ) {
    this.settingsStore = new SettingsStore(resolveStorage(browserWindow));
    const persistedSettings = this.settingsStore.load();
    this.scenario = resolveScenario(browserWindow.location.href);
    this.settings = this.scenario.harness
      ? { ...persistedSettings, quality: this.scenario.quality }
      : persistedSettings;
    this.wind = new WindField(
      this.scenario.seed,
      this.scenario.windStrength,
    );
    this.terrain = new TerrainField(this.scenario.seed);
    this.renderer = new RendererSystem(canvas);
    this.qualityController = new QualityController(this.settings.quality);
    this.renderer.applyQuality(
      this.settings.quality,
      this.qualityController.apply(
        this.settings.quality,
        this.performanceMonitor,
      ),
    );
    this.renderer.setFieldOfView(this.settings.fieldOfView);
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
      populationOverride: {
        zone: this.scenario.spawn.zone,
        count: this.scenario.crowdCount,
      },
    });
    this.crowdEnabled = !this.scenario.developmentCharacterLineup;
    const initialProfile = this.qualityController.apply(
      this.settings.quality,
      this.performanceMonitor,
    );
    this.renderer.applyQuality(this.settings.quality, initialProfile);
    this.environment.applyQuality(this.settings.quality, initialProfile);
    this.crowd.applyQuality(this.settings.quality);
    this.mediaQuery = browserWindow.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    );
    const reducedMotion =
      this.settings.reducedMotion || (this.mediaQuery?.matches ?? false);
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
    const host = canvas.parentElement;
    if (!(host instanceof HTMLElement)) {
      throw new Error("Wilwatikta requires a canvas container.");
    }
    this.shell = new AppShell(host, this.settings, {
      onStart: this.requestStart,
      onSettingsChange: this.applySettings,
      onMuteChange: (muted) => this.audio.setMuted(muted),
      onQualityRecommendationAccept: (preset) => {
        this.applySettings({ ...this.settings, quality: preset });
        this.shell.hideQualityRecommendation();
      },
      onQualityRecommendationDecline: () => {
        this.qualityController.declineRecommendation();
      },
    });
    this.audio = new AudioDirector({
      document: browserDocument,
      masterVolume: this.settings.masterVolume,
      onStatus: (message) => this.shell.setStatus(message),
    });
    this.input = new InputState(browserWindow, browserDocument, {
      pointerLockTarget: canvas,
      onLook: (movementX, movementY) => {
        this.player.look(
          -movementX *
            LOOK_SENSITIVITY_SCALE *
            this.settings.mouseSensitivity,
          -movementY *
            LOOK_SENSITIVITY_SCALE *
            this.settings.mouseSensitivity,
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
    browserDocument.addEventListener(
      "pointerlockchange",
      this.onPointerLockChange,
    );
    browserDocument.addEventListener(
      "fullscreenchange",
      this.resizeFromContainer,
    );
    this.mediaQuery?.addEventListener("change", this.onReducedMotionChange);
  }

  initialize(): void {
    this.mode = "ready";
    this.environment.update(this.timeSeconds);
    this.syncCamera();
    if (!this.scenario.harness) {
      this.render(0);
    }
    this.shell.setReady();
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.renderer.resize(width, height, pixelRatio);
    if (!this.scenario.harness || this.harnessStarted) {
      this.render(0);
    }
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
      const wind = this.wind.sample(
        this.player.position.x,
        this.player.position.z,
        this.timeSeconds,
      );
      this.world.updateAtmosphere(this.timeSeconds, wind.strength);
      const zone = this.zoneTracker.zoneAt(this.player.position);
      this.renderer.camera.getWorldDirection(this.audioForward);
      this.audioListener.position.x = this.renderer.camera.position.x;
      this.audioListener.position.y = this.renderer.camera.position.y;
      this.audioListener.position.z = this.renderer.camera.position.z;
      this.audioListener.forward.x = this.audioForward.x;
      this.audioListener.forward.y = this.audioForward.y;
      this.audioListener.forward.z = this.audioForward.z;
      this.audioListener.up.x = this.renderer.camera.up.x;
      this.audioListener.up.y = this.renderer.camera.up.y;
      this.audioListener.up.z = this.renderer.camera.up.z;
      this.audio.update(
        {
          zone,
          windStrength: wind.strength,
          velocity: this.player.velocity,
          listener: this.audioListener,
          npcActivity: spatialActivityFromNpcs(
            zone,
            this.crowdEnabled ? this.crowd.snapshotVisible() : [],
          ),
        },
        dtSeconds,
      );
    }
  }

  render(_alpha: number): void {
    this.syncCamera();
    this.renderer.render();
  }

  recordFrameDuration(
    durationMs: number,
    _source: "live" | "manual-measured",
  ): void {
    this.performanceMonitor.pushFrame(durationMs);
    const decision = this.qualityController.observe(
      this.performanceMonitor.metrics(),
    );
    this.shell.setQualityRecommendation(decision.recommendation);
    if (!decision.recommendation) {
      return;
    }
    if (!decision.automatic) {
      return;
    }
    this.applySettings({
      ...this.settings,
      quality: decision.recommendation,
    });
    this.shell.hideQualityRecommendation();
    this.shell.setStatus(
      `Quality reduced to ${decision.recommendation} after sustained low performance. You can restore it in Settings.`,
    );
  }

  failRequiredAsset(error: RequiredAssetError): void {
    this.mode = "error";
    this.error = { code: error.code, message: error.message };
    this.input.setEnabled(false);
    this.shell.setFatalError(error.code, error.message);
  }

  pause(): void {
    if (this.mode === "ready") {
      this.mode = "paused";
    }
    this.input.setEnabled(false);
    this.shell.setPaused();
  }

  dispose(): void {
    this.input.dispose();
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
    this.audio.dispose();
    this.shell.dispose();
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
    const metrics = this.performanceMonitor.metrics();
    const rendererQuality = this.renderer.qualityState();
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
      settings: { ...this.settings },
      audio: this.audio.status,
      performance: {
        fps: metrics.fps,
        drawCalls: stats.drawCalls,
        triangles: stats.triangles,
        ready: metrics.ready,
        sampleCount: metrics.sampleCount,
        averageFrameMs: metrics.averageFrameMs,
        medianFrameMs: metrics.medianFrameMs,
        worstSustainedFrameMs: metrics.worstSustainedFrameMs,
        pixelRatio: rendererQuality.pixelRatio,
      },
      ...(this.error ? { error: this.error } : {}),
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

  private readonly requestStart = (): void => {
    if (this.mode !== "ready" && this.mode !== "paused") {
      return;
    }
    this.shell.setStatus("Entering the landscape…");
    if (this.scenario.harness) {
      this.harnessStarted = true;
      this.mode = "ready";
      this.input.setEnabled(true);
      this.shell.setWalking();
      return;
    }
    void this.audio.unlock();
    void requestPointerLockSafely(this.canvas).then((locked) => {
      if (!locked) {
        this.mode = "paused";
        this.input.setEnabled(false);
        this.shell.setPointerLockDenied();
      }
    });
  };

  private readonly onPointerLockChange = (): void => {
    const locked = this.browserDocument.pointerLockElement === this.canvas;
    this.input.setEnabled(locked);
    if (locked) {
      this.mode = "ready";
      this.shell.setWalking();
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
    this.player.setReducedMotion(this.settings.reducedMotion || event.matches);
  };

  private readonly applySettings = (settings: GameSettings): void => {
    const previousQuality = this.settings.quality;
    this.settings = this.settingsStore.save(settings);
    if (this.settings.quality !== previousQuality) {
      const profile = this.qualityController.apply(
        this.settings.quality,
        this.performanceMonitor,
      );
      this.renderer.applyQuality(this.settings.quality, profile);
      this.environment.applyQuality(this.settings.quality, profile);
      this.crowd.applyQuality(this.settings.quality);
    }
    this.renderer.setFieldOfView(this.settings.fieldOfView);
    this.player.setReducedMotion(
      this.settings.reducedMotion || (this.mediaQuery?.matches ?? false),
    );
    this.audio.setMasterVolume(this.settings.masterVolume);
    this.shell.setSettings(this.settings);
    this.resizeFromContainer();
  };
}

function resolveStorage(browserWindow: Window): SettingsStorage {
  try {
    return browserWindow.localStorage;
  } catch {
    const values = new Map<string, string>();
    return {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    };
  }
}
