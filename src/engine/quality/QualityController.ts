import type { QualityPreset } from "../settings/GameSettings";
import type {
  PerformanceMetrics,
  PerformanceMonitor,
} from "./PerformanceMonitor";

export const QUALITY_PRESETS = {
  low: {
    pixelRatio: 0.85,
    shadowMap: 512,
    grassDensity: 0.45,
    npcNear: 12,
    npcMid: 30,
    particles: 0.35,
  },
  medium: {
    pixelRatio: 1.15,
    shadowMap: 1024,
    grassDensity: 0.72,
    npcNear: 18,
    npcMid: 45,
    particles: 0.65,
  },
  high: {
    pixelRatio: 1.5,
    shadowMap: 2048,
    grassDensity: 1,
    npcNear: 24,
    npcMid: 60,
    particles: 1,
  },
} as const;

export type QualityProfile = (typeof QUALITY_PRESETS)[QualityPreset];

export interface QualityDecision {
  recommendation: QualityPreset | null;
  automatic: boolean;
}

const HARD_PIXEL_RATIO_CAP = 1.5;
const DOWNGRADE_FPS = 45;
const RECOVERY_FPS = 52;
const SUSTAINED_SLOW_RATIO = 0.8;

export class QualityController {
  current: QualityPreset;

  private recommendation: QualityPreset | null = null;
  private firstSlowWindow = 0;
  private lastObservedWindow = 0;
  private declined = false;

  constructor(initial: QualityPreset) {
    this.current = initial;
  }

  apply(
    preset: QualityPreset,
    monitor?: Pick<PerformanceMonitor, "reset">,
  ): QualityProfile {
    monitor?.reset();
    this.current = preset;
    this.recommendation = null;
    this.firstSlowWindow = 0;
    this.lastObservedWindow = 0;
    this.declined = false;
    return QUALITY_PRESETS[preset];
  }

  recommend(metrics: PerformanceMetrics): QualityPreset {
    if (!isSustainedSlow(metrics)) {
      return this.current;
    }
    return lowerPreset(this.current);
  }

  observe(metrics: PerformanceMetrics): QualityDecision {
    if (!metrics.ready || metrics.completedWindows <= 0) {
      return { recommendation: null, automatic: false };
    }
    if (metrics.completedWindows === this.lastObservedWindow) {
      return {
        recommendation: this.recommendation,
        automatic: false,
      };
    }
    this.lastObservedWindow = metrics.completedWindows;

    if ((metrics.fps ?? 0) >= RECOVERY_FPS) {
      this.recommendation = null;
      this.firstSlowWindow = 0;
      this.declined = false;
      return { recommendation: null, automatic: false };
    }
    if (!isSustainedSlow(metrics)) {
      this.recommendation = null;
      this.firstSlowWindow = 0;
      return { recommendation: null, automatic: false };
    }
    if (this.declined) {
      return { recommendation: null, automatic: false };
    }

    const target = lowerPreset(this.current);
    if (target === this.current) {
      return { recommendation: null, automatic: false };
    }
    if (this.recommendation !== target) {
      this.recommendation = target;
      this.firstSlowWindow = metrics.completedWindows;
      return { recommendation: target, automatic: false };
    }
    return {
      recommendation: target,
      automatic: metrics.completedWindows > this.firstSlowWindow,
    };
  }

  declineRecommendation(): void {
    this.recommendation = null;
    this.firstSlowWindow = 0;
    this.declined = true;
  }
}

export function capDevicePixelRatio(
  devicePixelRatio: number,
  profile: QualityProfile,
): number {
  const safeDeviceRatio =
    Number.isFinite(devicePixelRatio) && devicePixelRatio > 0
      ? devicePixelRatio
      : 1;
  return Math.min(
    HARD_PIXEL_RATIO_CAP,
    profile.pixelRatio,
    safeDeviceRatio,
  );
}

function isSustainedSlow(metrics: PerformanceMetrics): boolean {
  return (
    metrics.ready &&
    metrics.fps !== null &&
    metrics.fps < DOWNGRADE_FPS &&
    metrics.slowFrameRatio !== null &&
    metrics.slowFrameRatio >= SUSTAINED_SLOW_RATIO
  );
}

function lowerPreset(preset: QualityPreset): QualityPreset {
  if (preset === "high") return "medium";
  if (preset === "medium") return "low";
  return "low";
}
