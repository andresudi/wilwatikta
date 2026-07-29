// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import type { GameSnapshot } from "../../../src/engine/simulation/GameSnapshot";
import { FixedStepLoop } from "../../../src/engine/simulation/FixedStepLoop";
import { installHarnessBridge } from "../../../src/harness/HarnessBridge";

type HarnessWindow = Window & {
  render_game_to_text: () => string;
  advanceTime: (ms: number) => Promise<void>;
};

const readySnapshot: GameSnapshot = {
  coordinateSystem: "right-handed metres: +x east, +y up, -z north",
  mode: "ready",
  scenario: "wilwatikta-first-playable",
  player: {
    position: { x: 0, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    grounded: true,
    zone: "paddies",
  },
  world: {
    timeOfDay: 16,
    windStrength: 0.2,
    visibleLandmarks: ["rice paddies"],
  },
  npcs: [],
  performance: { fps: 60, drawCalls: 0, triangles: 0 },
};

describe("installHarnessBridge", () => {
  it("serializes the runtime snapshot and advances six fixed steps for 100 ms", async () => {
    const target = {
      update: vi.fn(),
      render: vi.fn(),
      snapshot: () => readySnapshot,
    };
    const loop = new FixedStepLoop(target);
    const browserWindow = window as HarnessWindow;

    installHarnessBridge(browserWindow, target, loop);

    expect(JSON.parse(browserWindow.render_game_to_text())).toEqual(readySnapshot);
    await browserWindow.advanceTime(100);
    expect(target.update).toHaveBeenCalledTimes(6);
  });

  it("removes both harness globals when disposed", () => {
    const target = {
      update: vi.fn(),
      render: vi.fn(),
      snapshot: () => readySnapshot,
    };
    const loop = new FixedStepLoop(target);
    const browserWindow = window as HarnessWindow;
    const dispose = installHarnessBridge(browserWindow, target, loop);

    dispose();

    expect("render_game_to_text" in browserWindow).toBe(false);
    expect("advanceTime" in browserWindow).toBe(false);
  });
});
