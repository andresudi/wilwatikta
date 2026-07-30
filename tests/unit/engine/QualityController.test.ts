import { describe, expect, it } from "vitest";
import { PerformanceMonitor } from "../../../src/engine/quality/PerformanceMonitor";
import {
  QUALITY_PRESETS,
  QualityController,
  capDevicePixelRatio,
} from "../../../src/engine/quality/QualityController";

describe("QualityController", () => {
  it("publishes the exact low, medium, and high quality levers", () => {
    expect(QUALITY_PRESETS).toEqual({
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
    });
  });

  it("caps device DPR at the active preset and the hard global ceiling", () => {
    expect(capDevicePixelRatio(3, QUALITY_PRESETS.low)).toBe(0.85);
    expect(capDevicePixelRatio(3, QUALITY_PRESETS.medium)).toBe(1.15);
    expect(capDevicePixelRatio(3, QUALITY_PRESETS.high)).toBe(1.5);
    expect(capDevicePixelRatio(1, QUALITY_PRESETS.high)).toBe(1);
    expect(capDevicePixelRatio(Number.NaN, QUALITY_PRESETS.high)).toBe(1);
  });

  it("recommends a lower preset after sustained sub-45 fps performance", () => {
    const monitor = new PerformanceMonitor(180);
    for (let index = 0; index < 180; index += 1) monitor.pushFrame(25);

    expect(
      new QualityController("high").recommend(monitor.metrics()),
    ).toBe("medium");
  });

  it("does not oscillate after one slow frame or recommend an upgrade", () => {
    const monitor = new PerformanceMonitor(180);
    monitor.pushFrame(60);
    for (let index = 0; index < 179; index += 1) monitor.pushFrame(16.7);

    expect(
      new QualityController("medium").recommend(monitor.metrics()),
    ).toBe("medium");
  });

  it("surfaces one full-window recommendation before automatic reduction", () => {
    const monitor = new PerformanceMonitor(3);
    const controller = new QualityController("high");
    for (let index = 0; index < 3; index += 1) monitor.pushFrame(25);

    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: "medium",
      automatic: false,
    });
    expect(controller.current).toBe("high");
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: "medium",
      automatic: false,
    });

    for (let index = 0; index < 3; index += 1) monitor.pushFrame(25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: "medium",
      automatic: true,
    });
    expect(controller.current).toBe("high");
  });

  it("breaks the consecutive slow-window chain in the non-slow recovery band", () => {
    const monitor = new PerformanceMonitor(3);
    const controller = new QualityController("high");
    pushWindow(monitor, 25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: "medium",
      automatic: false,
    });

    pushWindow(monitor, 20);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: null,
      automatic: false,
    });

    pushWindow(monitor, 25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: "medium",
      automatic: false,
    });
    pushWindow(monitor, 25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: "medium",
      automatic: true,
    });
  });

  it("lets the player decline and suppresses automatic reduction until recovery", () => {
    const monitor = new PerformanceMonitor(3);
    const controller = new QualityController("high");
    for (let index = 0; index < 3; index += 1) monitor.pushFrame(25);
    controller.observe(monitor.metrics());
    controller.declineRecommendation();

    for (let index = 0; index < 3; index += 1) monitor.pushFrame(25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: null,
      automatic: false,
    });
    expect(controller.current).toBe("high");

    pushWindow(monitor, 20);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: null,
      automatic: false,
    });
    pushWindow(monitor, 25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: null,
      automatic: false,
    });

    for (let index = 0; index < 3; index += 1) monitor.pushFrame(16);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: null,
      automatic: false,
    });

    for (let index = 0; index < 3; index += 1) monitor.pushFrame(25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: "medium",
      automatic: false,
    });
  });

  it("applies and reverses preset changes without retaining downgrade state", () => {
    const controller = new QualityController("high");
    expect(controller.apply("medium")).toBe(QUALITY_PRESETS.medium);
    expect(controller.current).toBe("medium");
    expect(controller.apply("high")).toBe(QUALITY_PRESETS.high);
    expect(controller.current).toBe("high");
  });

  it("requires a full fresh window before recommending again after a quality change", () => {
    const monitor = new PerformanceMonitor(3);
    const controller = new QualityController("high");
    for (let index = 0; index < 3; index += 1) monitor.pushFrame(25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: "medium",
      automatic: false,
    });

    controller.apply("medium", monitor);
    expect(monitor.metrics()).toMatchObject({
      ready: false,
      sampleCount: 0,
      completedWindows: 0,
    });

    monitor.pushFrame(25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: null,
      automatic: false,
    });
    monitor.pushFrame(16);
    monitor.pushFrame(16);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: null,
      automatic: false,
    });

    for (let index = 0; index < 3; index += 1) monitor.pushFrame(16);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: null,
      automatic: false,
    });
    for (let index = 0; index < 3; index += 1) monitor.pushFrame(25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: "low",
      automatic: false,
    });
  });

  it("cannot cascade an automatic High downgrade into Low from the old window", () => {
    const monitor = new PerformanceMonitor(3);
    const controller = new QualityController("high");
    for (let index = 0; index < 3; index += 1) monitor.pushFrame(25);
    controller.observe(monitor.metrics());
    for (let index = 0; index < 3; index += 1) monitor.pushFrame(25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: "medium",
      automatic: true,
    });

    controller.apply("medium", monitor);
    monitor.pushFrame(25);
    expect(controller.observe(monitor.metrics())).toEqual({
      recommendation: null,
      automatic: false,
    });
    expect(controller.current).toBe("medium");
    expect(monitor.metrics()).toMatchObject({
      ready: false,
      sampleCount: 1,
      completedWindows: 0,
    });
  });
});

function pushWindow(monitor: PerformanceMonitor, durationMs: number): void {
  for (let index = 0; index < monitor.windowSize; index += 1) {
    monitor.pushFrame(durationMs);
  }
}
