// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { DEFAULT_GAME_SETTINGS } from "../../../src/engine/settings/GameSettings";
import { FailureRuntime } from "../../../src/engine/simulation/FailureRuntime";

describe("FailureRuntime", () => {
  it("publishes a real zero-render WebGL error snapshot and accessible explanation", () => {
    const host = document.createElement("main");
    document.body.append(host);
    const runtime = new FailureRuntime(host, {
      code: "WEBGL_UNAVAILABLE",
      message:
        "WebGL is unavailable. Enable hardware acceleration or use a supported browser.",
    });

    expect(runtime.snapshot()).toMatchObject({
      mode: "error",
      settings: DEFAULT_GAME_SETTINGS,
      performance: {
        fps: null,
        drawCalls: 0,
        triangles: 0,
        ready: false,
        sampleCount: 0,
      },
      error: {
        code: "WEBGL_UNAVAILABLE",
        message:
          "WebGL is unavailable. Enable hardware acceleration or use a supported browser.",
      },
    });
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      "WebGL is unavailable",
    );
    runtime.dispose();
    expect(host.children).toHaveLength(0);
  });
});
