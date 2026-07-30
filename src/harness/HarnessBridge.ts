import type { SimulationRuntime } from "../engine/simulation/GameSnapshot";
import { FixedStepLoop } from "../engine/simulation/FixedStepLoop";

export function installHarnessBridge(
  browserWindow: Window,
  runtime: SimulationRuntime,
  loop: FixedStepLoop,
  developmentBuild = import.meta.env.DEV,
): () => void {
  const previousRender = Object.getOwnPropertyDescriptor(
    browserWindow,
    "render_game_to_text",
  );
  const renderGameToText = () => JSON.stringify(runtime.snapshot());
  browserWindow.render_game_to_text = renderGameToText;
  const harnessEnabled =
    developmentBuild &&
    new URLSearchParams(browserWindow.location.search).get("harness") === "1";
  const previousAdvance = harnessEnabled
    ? Object.getOwnPropertyDescriptor(browserWindow, "advanceTime")
    : undefined;
  const advanceTime = harnessEnabled
    ? async (ms: number) => {
        loop.advance(ms);
      }
    : undefined;

  if (advanceTime) {
    const hasPreExistingTimeShim =
      typeof browserWindow.advanceTime === "function";
    browserWindow.advanceTime = advanceTime;
    if (hasPreExistingTimeShim) {
      loop.enableManualMode();
    }
  }

  return () => {
    restoreOwnedGlobal(
      browserWindow,
      "render_game_to_text",
      renderGameToText,
      previousRender,
    );
    if (advanceTime) {
      restoreOwnedGlobal(
        browserWindow,
        "advanceTime",
        advanceTime,
        previousAdvance,
      );
    }
  };
}

function restoreOwnedGlobal(
  browserWindow: Window,
  key: "render_game_to_text" | "advanceTime",
  installedValue: Window[typeof key],
  previousValue: PropertyDescriptor | undefined,
): void {
  if (browserWindow[key] !== installedValue) {
    return;
  }

  if (previousValue) {
    Object.defineProperty(browserWindow, key, previousValue);
    return;
  }

  Reflect.deleteProperty(browserWindow, key);
}
