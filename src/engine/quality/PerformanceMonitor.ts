export interface PerformanceMetrics {
  ready: boolean;
  sampleCount: number;
  windowSize: number;
  completedWindows: number;
  fps: number | null;
  averageFrameMs: number | null;
  medianFrameMs: number | null;
  slowFrameRatio: number | null;
  worstSustainedFrameMs: number | null;
}

const SLOW_FRAME_MS = 1_000 / 45;

export class PerformanceMonitor {
  private readonly samples: number[] = [];
  private acceptedFrames = 0;

  constructor(
    readonly windowSize = 180,
    private readonly sustainedSpan = Math.min(30, windowSize),
  ) {
    if (!Number.isInteger(windowSize) || windowSize < 1) {
      throw new RangeError("Performance window size must be a positive integer.");
    }
    if (
      !Number.isInteger(sustainedSpan) ||
      sustainedSpan < 1 ||
      sustainedSpan > windowSize
    ) {
      throw new RangeError(
        "Sustained span must be between one and the performance window size.",
      );
    }
  }

  pushFrame(durationMs: number): void {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
      return;
    }
    this.samples.push(durationMs);
    this.acceptedFrames += 1;
    if (this.samples.length > this.windowSize) {
      this.samples.shift();
    }
  }

  reset(): void {
    this.samples.length = 0;
    this.acceptedFrames = 0;
  }

  metrics(): PerformanceMetrics {
    const ready = this.samples.length === this.windowSize;
    const base = {
      ready,
      sampleCount: this.samples.length,
      windowSize: this.windowSize,
      completedWindows: Math.floor(this.acceptedFrames / this.windowSize),
    };
    if (!ready) {
      return {
        ...base,
        fps: null,
        averageFrameMs: null,
        medianFrameMs: null,
        slowFrameRatio: null,
        worstSustainedFrameMs: null,
      };
    }

    const total = this.samples.reduce((sum, duration) => sum + duration, 0);
    const averageFrameMs = total / this.samples.length;
    const sorted = [...this.samples].sort((left, right) => left - right);
    const middle = Math.floor(sorted.length / 2);
    const medianFrameMs =
      sorted.length % 2 === 0
        ? (sorted[middle - 1]! + sorted[middle]!) / 2
        : sorted[middle]!;
    const slowFrames = this.samples.filter(
      (duration) => duration > SLOW_FRAME_MS,
    ).length;

    let rollingTotal = 0;
    let worstSustainedFrameMs = 0;
    for (let index = 0; index < this.samples.length; index += 1) {
      rollingTotal += this.samples[index]!;
      if (index >= this.sustainedSpan) {
        rollingTotal -= this.samples[index - this.sustainedSpan]!;
      }
      if (index >= this.sustainedSpan - 1) {
        worstSustainedFrameMs = Math.max(
          worstSustainedFrameMs,
          rollingTotal / this.sustainedSpan,
        );
      }
    }

    return {
      ...base,
      fps: round(1_000 / averageFrameMs),
      averageFrameMs: round(averageFrameMs),
      medianFrameMs: round(medianFrameMs),
      slowFrameRatio: slowFrames / this.samples.length,
      worstSustainedFrameMs: round(worstSustainedFrameMs),
    };
  }
}

function round(value: number): number {
  return Number(value.toFixed(3));
}
