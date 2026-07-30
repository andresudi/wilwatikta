import { afterEach, describe, expect, it, vi } from "vitest";
import { FixedStepLoop } from "../../../src/engine/simulation/FixedStepLoop";

describe("FixedStepLoop", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("advances simulation in exact 60 Hz steps", () => {
    const update = vi.fn();
    const render = vi.fn();
    const loop = new FixedStepLoop({ update, render }, 1 / 60);

    loop.advance(100);

    expect(update).toHaveBeenCalledTimes(6);
    expect(update).toHaveBeenLastCalledWith(1 / 60);
    expect(render).toHaveBeenCalledOnce();
  });

  it("cancels the live frame and ignores it after controlled advancement begins", () => {
    let scheduledFrame: FrameRequestCallback | undefined;
    const requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
      scheduledFrame = callback;
      return 7;
    });
    const cancelAnimationFrame = vi.fn();
    vi.stubGlobal("requestAnimationFrame", requestAnimationFrame);
    vi.stubGlobal("cancelAnimationFrame", cancelAnimationFrame);
    const update = vi.fn();
    const loop = new FixedStepLoop({ update, render: vi.fn() });

    loop.start();
    loop.advance(100);
    scheduledFrame?.(performance.now() + 100);

    expect(cancelAnimationFrame).toHaveBeenCalledWith(7);
    expect(update).toHaveBeenCalledTimes(6);
    expect(requestAnimationFrame).toHaveBeenCalledOnce();
  });

  it("records real live rAF durations and never substitutes the fixed simulation step", () => {
    let scheduledFrame: FrameRequestCallback | undefined;
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback: FrameRequestCallback) => {
        scheduledFrame = callback;
        return 7;
      }),
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.stubGlobal("performance", { now: () => 100 });
    const recordFrameDuration = vi.fn();
    const loop = new FixedStepLoop({
      update: vi.fn(),
      render: vi.fn(),
      recordFrameDuration,
    });

    loop.start();
    scheduledFrame?.(125);

    expect(recordFrameDuration).toHaveBeenCalledOnce();
    expect(recordFrameDuration).toHaveBeenCalledWith(25, "live");
  });

  it("records manual metrics only from an explicitly measured harness frame", () => {
    const times = [100, 112];
    vi.stubGlobal("performance", {
      now: () => times.shift() ?? 112,
    });
    const recordFrameDuration = vi.fn();
    const loop = new FixedStepLoop({
      update: vi.fn(),
      render: vi.fn(),
      recordFrameDuration,
    });

    loop.advance(100);

    expect(recordFrameDuration).toHaveBeenCalledOnce();
    expect(recordFrameDuration).toHaveBeenCalledWith(12, "manual-measured");
  });
});
