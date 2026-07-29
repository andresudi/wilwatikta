import { GameApp } from "./GameApp";
import { FixedStepLoop } from "./engine/simulation/FixedStepLoop";
import { installHarnessBridge } from "./harness/HarnessBridge";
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

const game = new GameApp(canvas);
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
