// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameSnapshot } from "../../../src/engine/simulation/GameSnapshot";
import { FixedStepLoop } from "../../../src/engine/simulation/FixedStepLoop";
import { installHarnessBridge } from "../../../src/harness/HarnessBridge";

type HarnessWindow = Window & {
  render_game_to_text: () => string;
  advanceTime?: (ms: number) => Promise<void>;
};

const createBrowserWindow = (
  url = "https://example.test/?scenario=paddies&seed=1365&harness=1",
): HarnessWindow =>
  ({
    location: new URL(url),
  }) as unknown as HarnessWindow;

const readySnapshot: GameSnapshot = {
  coordinateSystem: "right-handed metres: +x east, +y up, -z north",
  mode: "ready",
  scenario: "wilwatikta-first-playable",
  player: {
    position: { x: 0, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    grounded: true,
    yaw: 0,
    pitch: 0,
    headBobOffset: 0,
    zone: "paddies",
  },
  world: {
    seed: 1365,
    scenarioFallback: false,
    timeOfDay: 16,
    windStrength: 0.2,
    visibleLandmarks: ["rice paddies"],
  },
  npcs: [],
  performance: { fps: 60, drawCalls: 0, triangles: 0 },
};

describe("installHarnessBridge", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("serializes the runtime snapshot and advances six fixed steps for 100 ms", async () => {
    const target = {
      update: vi.fn(),
      render: vi.fn(),
      snapshot: () => readySnapshot,
    };
    const loop = new FixedStepLoop(target);
    const browserWindow = createBrowserWindow();

    installHarnessBridge(browserWindow, target, loop);

    expect(JSON.parse(browserWindow.render_game_to_text())).toEqual(readySnapshot);
    await browserWindow.advanceTime!(100);
    expect(target.update).toHaveBeenCalledTimes(6);
  });

  it("removes both harness globals when disposed", () => {
    const target = {
      update: vi.fn(),
      render: vi.fn(),
      snapshot: () => readySnapshot,
    };
    const loop = new FixedStepLoop(target);
    const browserWindow = createBrowserWindow();
    const dispose = installHarnessBridge(browserWindow, target, loop);

    dispose();

    expect("render_game_to_text" in browserWindow).toBe(false);
    expect("advanceTime" in browserWindow).toBe(false);
  });

  it("enters manual mode before a loop starts when replacing a client time shim", async () => {
    const requestAnimationFrame = vi.fn(() => 7);
    vi.stubGlobal("requestAnimationFrame", requestAnimationFrame);
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const target = {
      update: vi.fn(),
      render: vi.fn(),
      snapshot: () => readySnapshot,
    };
    const loop = new FixedStepLoop(target);
    const browserWindow = createBrowserWindow();
    browserWindow.advanceTime = vi.fn(async () => {});

    installHarnessBridge(browserWindow, target, loop);
    loop.start();
    await browserWindow.advanceTime!(100);

    expect(requestAnimationFrame).not.toHaveBeenCalled();
    expect(target.update).toHaveBeenCalledTimes(6);
  });

  it("restores pre-existing globals when the bridge still owns both functions", () => {
    const target = {
      update: vi.fn(),
      render: vi.fn(),
      snapshot: () => readySnapshot,
    };
    const loop = new FixedStepLoop(target);
    const browserWindow = createBrowserWindow();
    const previousRender = vi.fn(() => "previous state");
    const previousAdvance = vi.fn(async () => {});
    browserWindow.render_game_to_text = previousRender;
    browserWindow.advanceTime = previousAdvance;

    const dispose = installHarnessBridge(browserWindow, target, loop);
    dispose();

    expect(browserWindow.render_game_to_text).toBe(previousRender);
    expect(browserWindow.advanceTime).toBe(previousAdvance);
  });

  it("leaves later replacements alone when disposing", () => {
    const target = {
      update: vi.fn(),
      render: vi.fn(),
      snapshot: () => readySnapshot,
    };
    const loop = new FixedStepLoop(target);
    const browserWindow = createBrowserWindow();
    const replacementRender = vi.fn(() => "replacement state");
    const replacementAdvance = vi.fn(async () => {});

    const dispose = installHarnessBridge(browserWindow, target, loop);
    browserWindow.render_game_to_text = replacementRender;
    browserWindow.advanceTime = replacementAdvance;
    dispose();

    expect(browserWindow.render_game_to_text).toBe(replacementRender);
    expect(browserWindow.advanceTime).toBe(replacementAdvance);
  });

  it.each([
    {
      label: "a production build",
      url: "https://example.test/?scenario=paddies&seed=1365&harness=1",
      developmentBuild: false,
    },
    {
      label: "a development URL without harness=1",
      url: "https://example.test/?scenario=paddies&seed=1365",
      developmentBuild: true,
    },
  ])(
    "keeps only the read-only state renderer in $label",
    ({ url, developmentBuild }) => {
      const target = {
        update: vi.fn(),
        render: vi.fn(),
        snapshot: () => readySnapshot,
      };
      const loop = new FixedStepLoop(target);
      const browserWindow = createBrowserWindow(url);

      installHarnessBridge(browserWindow, target, loop, developmentBuild);

      expect(JSON.parse(browserWindow.render_game_to_text())).toEqual(
        readySnapshot,
      );
      expect("advanceTime" in browserWindow).toBe(false);
    },
  );

  it("installs deterministic time mutation only for a development harness URL", async () => {
    const target = {
      update: vi.fn(),
      render: vi.fn(),
      snapshot: () => readySnapshot,
    };
    const loop = new FixedStepLoop(target);
    const browserWindow = createBrowserWindow();

    installHarnessBridge(browserWindow, target, loop, true);

    expect(browserWindow.advanceTime).toBeTypeOf("function");
    await browserWindow.advanceTime!(100);
    expect(target.update).toHaveBeenCalledTimes(6);
  });
});
