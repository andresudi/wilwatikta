import type { SimulationRuntime } from "../engine/simulation/GameSnapshot";
import { FixedStepLoop } from "../engine/simulation/FixedStepLoop";

export function installHarnessBridge(
  browserWindow: Window,
  runtime: SimulationRuntime,
  loop: FixedStepLoop,
): () => void {
  browserWindow.render_game_to_text = () => JSON.stringify(runtime.snapshot());
  browserWindow.advanceTime = async (ms: number) => {
    loop.advance(ms);
  };

  return () => {
    Reflect.deleteProperty(browserWindow, "render_game_to_text");
    Reflect.deleteProperty(browserWindow, "advanceTime");
  };
}
