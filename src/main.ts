import { GameApp } from "./GameApp";
import { FixedStepLoop } from "./engine/simulation/FixedStepLoop";
import { installHarnessBridge } from "./harness/HarnessBridge";
import {
  WebGLUnavailableError,
} from "./engine/render/RendererSystem";
import { FailureRuntime } from "./engine/simulation/FailureRuntime";
import { RequiredAssetError } from "./engine/resources/AssetManager";
import "./style.css";

const app = document.querySelector("#app");

if (!(app instanceof HTMLElement)) {
  throw new Error("Wilwatikta requires an #app element.");
}

const canvas = document.createElement("canvas");
canvas.className = "game-canvas";
canvas.setAttribute("aria-label", "Wilwatikta game view");
canvas.tabIndex = 0;
app.append(canvas);

let game: GameApp | FailureRuntime;
try {
  game = new GameApp(canvas);
} catch (error) {
  if (
    error instanceof WebGLUnavailableError ||
    error instanceof RequiredAssetError
  ) {
    game = new FailureRuntime(app, {
      code: error.code,
      message: error.message,
    });
  } else {
    throw error;
  }
}
const loop = new FixedStepLoop(game);
const disposeHarnessBridge = installHarnessBridge(window, game, loop);

const resize = (): void => {
  const { clientWidth, clientHeight } = app;
  game.resize(clientWidth, clientHeight, window.devicePixelRatio || 1);
};
const resizeObserver = new ResizeObserver(resize);

resizeObserver.observe(app);
window.addEventListener("resize", resize);
resize();
game.initialize();
loop.start();

window.addEventListener(
  "beforeunload",
  () => {
    loop.stop();
    resizeObserver.disconnect();
    window.removeEventListener("resize", resize);
    disposeHarnessBridge();
    game.dispose();
  },
  { once: true },
);
