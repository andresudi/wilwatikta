// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PerspectiveCamera, Scene } from "three";
import {
  DEFAULT_GAME_SETTINGS,
  SETTINGS_STORAGE_KEY,
} from "../../src/engine/settings/GameSettings";
import { SPAWNS } from "../../src/world/WorldDefinition";
import type { ResolvedScenario } from "../../src/harness/ScenarioRegistry";

const rendererRender = vi.hoisted(() => vi.fn());

vi.mock("../../src/engine/render/RendererSystem", () => ({
  RendererSystem: class RendererSystem {
    readonly scene = new Scene();
    readonly camera = new PerspectiveCamera(52, 1, 0.12, 1_600);
    private preset = "medium";

    applyQuality(preset: string): void {
      this.preset = preset;
    }

    setFieldOfView(fieldOfView: number): void {
      this.camera.fov = fieldOfView;
      this.camera.updateProjectionMatrix();
    }

    resize(): void {}
    render(): void {
      rendererRender();
    }
    dispose(): void {}

    stats(): { drawCalls: number; triangles: number } {
      return { drawCalls: 0, triangles: 0 };
    }

    qualityState(): { preset: string; pixelRatio: number } {
      return { preset: this.preset, pixelRatio: 1 };
    }
  },
}));

vi.mock("../../src/harness/ScenarioRegistry", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../src/harness/ScenarioRegistry")>();
  return {
    ...actual,
    resolveScenario: vi.fn(actual.resolveScenario),
  };
});

import { GameApp } from "../../src/GameApp";
import { resolveScenario } from "../../src/harness/ScenarioRegistry";

const apps: GameApp[] = [];

beforeEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
  rendererRender.mockClear();
});

afterEach(() => {
  for (const app of apps.splice(0)) {
    app.dispose();
  }
  vi.mocked(resolveScenario).mockReset();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  window.localStorage.clear();
});

describe("GameApp scenario boot integration", () => {
  it("applies harness quality and crowd overrides without persisting them", () => {
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_GAME_SETTINGS, quality: "high" }),
    );
    vi.mocked(resolveScenario).mockReturnValue(
      marketScenario({ quality: "low", crowdCount: 12, harness: true }),
    );

    const { app } = createApp();
    app.initialize();
    const snapshot = app.snapshot();

    expect(snapshot.settings!.quality).toBe("low");
    expect(snapshot.crowd!.active).toBe(12);
    expect(snapshot.npcs).toHaveLength(12);
    expect(
      JSON.parse(
        window.localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "{}",
      ).quality,
    ).toBe("high");
  });

  it("keeps an ordinary boot on the persisted quality setting", () => {
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_GAME_SETTINGS, quality: "high" }),
    );
    vi.mocked(resolveScenario).mockReturnValue(
      marketScenario({ quality: "low", harness: false }),
    );

    const { app } = createApp();
    app.initialize();

    expect(app.snapshot().settings!.quality).toBe("high");
  });

  it("keeps the harness start control actionable until the required click", () => {
    const createAudioContext = vi.fn(() => {
      throw new Error("Harness start must not initialize Web Audio.");
    });
    vi.stubGlobal(
      "AudioContext",
      class AudioContext {
        constructor() {
          createAudioContext();
        }
      },
    );
    vi.mocked(resolveScenario).mockReturnValue(marketScenario());
    const { app, host } = createApp();
    app.initialize();
    const overlay = requiredElement(
      host,
      "#start-overlay",
      HTMLElement,
    );
    const start = requiredElement(
      host,
      "#start-button",
      HTMLButtonElement,
    );

    expect(overlay.hidden).toBe(false);
    expect(start.disabled).toBe(false);

    start.click();

    expect(overlay.hidden).toBe(true);
    expect(app.snapshot().mode).toBe("ready");
    expect(createAudioContext).not.toHaveBeenCalled();
  });

  it("keeps harness rendering idle until the required click and deterministic advance", () => {
    vi.mocked(resolveScenario).mockReturnValue(marketScenario());
    const { app, host } = createApp();
    app.resize(1_280, 720, 1);
    app.initialize();

    expect(rendererRender).not.toHaveBeenCalled();

    requiredElement(
      host,
      "#start-button",
      HTMLButtonElement,
    ).click();
    expect(rendererRender).not.toHaveBeenCalled();

    app.render(0);
    expect(rendererRender).toHaveBeenCalledOnce();
  });
});

function createApp(): { app: GameApp; host: HTMLElement } {
  const host = document.createElement("main");
  const canvas = document.createElement("canvas");
  host.append(canvas);
  document.body.append(host);
  const app = new GameApp(canvas, window, document);
  apps.push(app);
  return { app, host };
}

function marketScenario(
  overrides: Partial<ResolvedScenario> = {},
): ResolvedScenario {
  return {
    id: "market-peak",
    seed: 1365,
    spawn: SPAWNS["market-peak"],
    timeOfDay: 16.25,
    windStrength: 0.52,
    crowdCount: 16,
    quality: "medium",
    harness: true,
    developmentCharacterLineup: false,
    developmentLineupView: null,
    usedFallback: false,
    ...overrides,
  };
}

function requiredElement<T extends Element>(
  root: ParentNode,
  selector: string,
  constructor?: { new (): T },
): T {
  const element = root.querySelector(selector);
  if (!element || (constructor && !(element instanceof constructor))) {
    throw new Error(`Expected ${selector}.`);
  }
  return element as T;
}
