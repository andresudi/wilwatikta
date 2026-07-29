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
});
