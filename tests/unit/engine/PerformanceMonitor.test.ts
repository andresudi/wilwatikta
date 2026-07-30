import { describe, expect, it } from "vitest";
import { PerformanceMonitor } from "../../../src/engine/quality/PerformanceMonitor";

describe("PerformanceMonitor", () => {
  it("reports unavailable metrics until its rolling window is ready", () => {
    const monitor = new PerformanceMonitor(3, 2);

    monitor.pushFrame(10);
    monitor.pushFrame(20);
    expect(monitor.metrics()).toEqual({
      ready: false,
      sampleCount: 2,
      windowSize: 3,
      completedWindows: 0,
      fps: null,
      averageFrameMs: null,
      medianFrameMs: null,
      slowFrameRatio: null,
      worstSustainedFrameMs: null,
    });

    monitor.pushFrame(30);
    expect(monitor.metrics()).toEqual({
      ready: true,
      sampleCount: 3,
      windowSize: 3,
      completedWindows: 1,
      fps: 50,
      averageFrameMs: 20,
      medianFrameMs: 20,
      slowFrameRatio: 1 / 3,
      worstSustainedFrameMs: 25,
    });
  });

  it("rolls forward without retaining stale samples", () => {
    const monitor = new PerformanceMonitor(3, 2);
    for (const duration of [10, 20, 30, 40]) {
      monitor.pushFrame(duration);
    }

    expect(monitor.metrics()).toMatchObject({
      ready: true,
      sampleCount: 3,
      completedWindows: 1,
      fps: 33.333,
      averageFrameMs: 30,
      medianFrameMs: 30,
      slowFrameRatio: 2 / 3,
      worstSustainedFrameMs: 35,
    });
  });

  it("ignores invalid durations instead of fabricating frame data", () => {
    const monitor = new PerformanceMonitor(3);
    for (const duration of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      monitor.pushFrame(duration);
    }

    expect(monitor.metrics()).toMatchObject({
      ready: false,
      sampleCount: 0,
      completedWindows: 0,
      fps: null,
      averageFrameMs: null,
    });
  });

  it("increments completed windows only after distinct full samples", () => {
    const monitor = new PerformanceMonitor(3);
    for (let index = 0; index < 5; index += 1) monitor.pushFrame(25);
    expect(monitor.metrics().completedWindows).toBe(1);

    monitor.pushFrame(25);
    expect(monitor.metrics().completedWindows).toBe(2);
  });

  it("starts a completely fresh sampling window after a preset change", () => {
    const monitor = new PerformanceMonitor(3);
    for (let index = 0; index < 5; index += 1) monitor.pushFrame(25);

    monitor.reset();

    expect(monitor.metrics()).toMatchObject({
      ready: false,
      sampleCount: 0,
      completedWindows: 0,
      fps: null,
      slowFrameRatio: null,
    });
    monitor.pushFrame(16);
    expect(monitor.metrics()).toMatchObject({
      ready: false,
      sampleCount: 1,
      completedWindows: 0,
    });
  });
});
