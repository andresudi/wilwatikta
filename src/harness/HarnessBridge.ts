import type { SimulationRuntime } from "../engine/simulation/GameSnapshot";
import { FixedStepLoop } from "../engine/simulation/FixedStepLoop";

export function installHarnessBridge(
  browserWindow: Window,
  runtime: SimulationRuntime,
  loop: FixedStepLoop,
): () => void {
  const previousRender = Object.getOwnPropertyDescriptor(
    browserWindow,
    "render_game_to_text",
  );
  const previousAdvance = Object.getOwnPropertyDescriptor(
    browserWindow,
    "advanceTime",
  );
  const hasPreExistingTimeShim = typeof browserWindow.advanceTime === "function";
  const renderGameToText = () => JSON.stringify(runtime.snapshot());
  const advanceTime = async (ms: number) => {
    loop.advance(ms);
  };
  browserWindow.render_game_to_text = renderGameToText;
  browserWindow.advanceTime = advanceTime;

  if (hasPreExistingTimeShim) {
    loop.enableManualMode();
  }

  return () => {
    restoreOwnedGlobal(
      browserWindow,
      "render_game_to_text",
      renderGameToText,
      previousRender,
    );
    restoreOwnedGlobal(browserWindow, "advanceTime", advanceTime, previousAdvance);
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
