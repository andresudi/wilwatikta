import { describe, expect, it, vi } from "vitest";
import { FixedStepLoop } from "../../../src/engine/simulation/FixedStepLoop";

describe("FixedStepLoop", () => {
  it("advances simulation in exact 60 Hz steps", () => {
    const update = vi.fn();
    const render = vi.fn();
    const loop = new FixedStepLoop({ update, render }, 1 / 60);

    loop.advance(100);

    expect(update).toHaveBeenCalledTimes(6);
    expect(update).toHaveBeenLastCalledWith(1 / 60);
    expect(render).toHaveBeenCalledOnce();
  });
});
