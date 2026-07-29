export interface StepTarget {
  update(dtSeconds: number): void;
  render(alpha: number): void;
}

export class FixedStepLoop {
  private running = false;
  private manualMode = false;
  private accumulator = 0;
  private previousMs = 0;
  private animationFrameId: number | undefined;

  constructor(
    private readonly target: StepTarget,
    private readonly fixedDt = 1 / 60,
  ) {}

  start(): void {
    if (this.running || this.manualMode) {
      return;
    }

    this.running = true;
    this.previousMs = performance.now();
    this.animationFrameId = requestAnimationFrame(this.onAnimationFrame);
  }

  stop(): void {
    this.running = false;

    if (this.animationFrameId !== undefined) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = undefined;
    }
  }

  enableManualMode(): void {
    this.manualMode = true;
    this.stop();
  }

  advance(ms: number): void {
    this.enableManualMode();
    const steps = Math.max(0, Math.round(ms / (this.fixedDt * 1_000)));

    for (let step = 0; step < steps; step += 1) {
      this.target.update(this.fixedDt);
    }

    this.target.render(0);
  }

  private readonly onAnimationFrame = (nowMs: number): void => {
    if (!this.running) {
      return;
    }

    const elapsedSeconds = Math.min((nowMs - this.previousMs) / 1_000, 0.25);
    this.previousMs = nowMs;
    this.accumulator += Math.max(0, elapsedSeconds);

    while (this.accumulator >= this.fixedDt) {
      this.target.update(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }

    this.target.render(this.accumulator / this.fixedDt);
    this.animationFrameId = requestAnimationFrame(this.onAnimationFrame);
  };
}
