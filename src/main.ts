import * as THREE from "three";
import "./style.css";

const app = document.querySelector("#app");

if (!(app instanceof HTMLElement)) {
  throw new Error("Wilwatikta requires an #app element.");
}

const canvas = document.createElement("canvas");
canvas.className = "game-canvas";
canvas.setAttribute("aria-label", "Wilwatikta game view");
canvas.tabIndex = 0;

const overlay = document.createElement("section");
overlay.className = "game-overlay";
overlay.setAttribute("aria-labelledby", "game-title");
overlay.innerHTML = `
  <div class="overlay-card">
    <p class="eyebrow">Majapahit-era East Java</p>
    <h1 id="game-title">Wilwatikta</h1>
    <p>Walk through rice fields, villages, and market roads at your own pace.</p>
    <p class="controls">Use WASD to walk and the mouse to look. Press Escape to pause.</p>
    <button type="button">Begin journey</button>
  </div>
`;

const startButton = overlay.querySelector("button");

if (!(startButton instanceof HTMLButtonElement)) {
  throw new Error("Wilwatikta requires a start button.");
}

startButton.addEventListener("click", () => {
  overlay.hidden = true;
  canvas.focus();
});

app.append(canvas, overlay);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
camera.position.set(0, 1.6, 4);
scene.background = new THREE.Color("#182b2a");

const resize = () => {
  const { clientWidth, clientHeight } = app;
  renderer.setSize(clientWidth, clientHeight, false);
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
};

new ResizeObserver(resize).observe(app);
resize();
