import type { ZoneId } from "../../world/WorldTypes";
import type {
  GameSettings,
  QualityPreset,
} from "../settings/GameSettings";

export type GameMode = "loading" | "ready" | "paused" | "error";

export interface GameSnapshot {
  coordinateSystem: "right-handed metres: +x east, +y up, -z north";
  mode: GameMode;
  scenario: string;
  player: {
    position: { x: number; y: number; z: number };
    velocity: { x: number; y: number; z: number };
    grounded: boolean;
    yaw: number;
    pitch: number;
    headBobOffset: number;
    zone: ZoneId;
  };
  world: {
    seed: number;
    scenarioFallback: boolean;
    timeOfDay: number;
    windStrength: number;
    visibleLandmarks: string[];
  };
  npcs: Array<{
    id: string;
    role: string;
    state: string;
    zone: ZoneId;
    lod: "near" | "mid" | "far";
    position: { x: number; y: number; z: number };
    facingRadians: number;
    pairedWith: string | null;
  }>;
  crowd?: {
    active: number;
    reservations: number;
    duplicateReservations: number;
    activePairs: number;
    nonWalking: number;
    playerYieldCount: number;
    updatesByLod: {
      near: number;
      mid: number;
      far: number;
    };
  };
  settings?: GameSettings & { quality: QualityPreset };
  audio?: {
    audioAvailable: boolean;
    unlocked: boolean;
    muted: boolean;
    suspended: boolean;
    activeEmitters: number;
    listener: {
      position: { x: number; y: number; z: number };
      forward: { x: number; y: number; z: number };
      up: { x: number; y: number; z: number };
    };
  };
  performance: {
    fps: number | null;
    drawCalls: number;
    triangles: number;
    ready?: boolean;
    sampleCount?: number;
    averageFrameMs?: number | null;
    medianFrameMs?: number | null;
    worstSustainedFrameMs?: number | null;
    pixelRatio?: number;
  };
  error?: { code: string; message: string };
}

export interface SimulationRuntime {
  update(dtSeconds: number): void;
  render(alpha: number): void;
  snapshot(): GameSnapshot;
}
