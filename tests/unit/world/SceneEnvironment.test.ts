import {
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three";
import { expect, it } from "vitest";
import { createSceneEnvironment } from "../../../src/engine/render/SceneEnvironment";
import { DEFAULT_GAME_SETTINGS } from "../../../src/engine/settings/GameSettings";
import { SPAWNS } from "../../../src/world/WorldDefinition";
import { TerrainField } from "../../../src/world/terrain/TerrainField";
import { WindField } from "../../../src/world/wind/WindField";

it("keeps the bounded directional-shadow frustum centered near later route cameras", () => {
  const scene = new Scene();
  const camera = new PerspectiveCamera(52, 1280 / 720, 0.12, 1_600);
  const environment = createSceneEnvironment(
    scene,
    camera,
    new TerrainField(1365),
    new WindField(1365),
  );
  const sun = scene.children.find(
    (child): child is DirectionalLight => child instanceof DirectionalLight,
  )!;
  const initialOffset = sun.position.clone().sub(sun.target.position);
  const targetIdentity = sun.target;
  const spawn = SPAWNS.gate;
  camera.position.set(spawn.position.x, 1.58, spawn.position.z);
  camera.rotation.set(
    spawn.pitchRadians,
    spawn.yawRadians,
    0,
    "YXZ",
  );
  camera.updateMatrixWorld(true);

  environment.update(2);

  const horizontalTargetDistance = Math.hypot(
    sun.target.position.x - camera.position.x,
    sun.target.position.z - camera.position.z,
  );
  expect(horizontalTargetDistance).toBeLessThanOrEqual(55);
  expect(sun.position.clone().sub(sun.target.position)).toEqual(initialOffset);
  environment.update(4);
  expect(sun.target).toBe(targetIdentity);
  expect(
    new Vector3(
      sun.target.position.x,
      0,
      sun.target.position.z,
    ).distanceTo(new Vector3(camera.position.x, 0, camera.position.z)),
  ).toBeLessThanOrEqual(55);
});

it("uses warm soft fill and broad directional shadows without near-black planes", () => {
  const scene = new Scene();
  createSceneEnvironment(
    scene,
    new PerspectiveCamera(
      DEFAULT_GAME_SETTINGS.fieldOfView,
      1280 / 720,
      0.12,
      1_600,
    ),
    new TerrainField(1365),
    new WindField(1365),
  );
  const hemisphere = scene.children.find(
    (child): child is HemisphereLight => child instanceof HemisphereLight,
  )!;
  const sun = scene.children.find(
    (child): child is DirectionalLight => child instanceof DirectionalLight,
  )!;

  expect(hemisphere.intensity).toBeGreaterThanOrEqual(1.3);
  expect(hemisphere.intensity).toBeLessThanOrEqual(1.55);
  expect(hemisphere.groundColor.getHexString()).toBe("756b4d");
  expect(sun.shadow.radius).toBeGreaterThanOrEqual(3.2);
  expect(scene.fog).toBeInstanceOf(FogExp2);
  expect((scene.fog as FogExp2).density).toBeLessThanOrEqual(0.0032);
});

it("keeps haze-cloud silhouettes framed and subordinate at the production FOV", () => {
  const scene = new Scene();
  const camera = new PerspectiveCamera(
    DEFAULT_GAME_SETTINGS.fieldOfView,
    1280 / 720,
    0.12,
    1_600,
  );
  createSceneEnvironment(
    scene,
    camera,
    new TerrainField(1365),
    new WindField(1365),
  );
  const cloudBank = scene.getObjectByName("low-poly-haze-clouds")!;
  cloudBank.updateMatrixWorld(true);
  const visibleBoundsByScenario = new Map<
    "market-peak" | "paddies",
    ReturnType<typeof projectedBounds>[]
  >();

  for (const scenario of ["market-peak", "paddies"] as const) {
    const spawn = SPAWNS[scenario];
    camera.position.set(spawn.position.x, 1.58, spawn.position.z);
    camera.rotation.set(spawn.pitchRadians, spawn.yawRadians, 0, "YXZ");
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    const bounds = cloudBank.children
      .map((cloud) => projectedBounds(cloud as Mesh, camera))
      .filter(
        (cloudBounds) =>
          cloudBounds.inFront &&
          cloudBounds.maxX > -1 &&
          cloudBounds.minX < 1 &&
          cloudBounds.maxY > -1 &&
          cloudBounds.minY < 1,
      );
    visibleBoundsByScenario.set(scenario, bounds);
    const edgeClippedClouds = bounds.filter(
      (cloudBounds) =>
        cloudBounds.minX < -1 ||
        cloudBounds.maxX > 1 ||
        cloudBounds.minY < -1 ||
        cloudBounds.maxY > 1,
    );
    expect(edgeClippedClouds, scenario).toEqual([]);
  }

  const marketBounds = visibleBoundsByScenario.get("market-peak")!;
  const union = {
    minX: Math.min(...marketBounds.map((bounds) => bounds.minX)),
    maxX: Math.max(...marketBounds.map((bounds) => bounds.maxX)),
    minY: Math.min(...marketBounds.map((bounds) => bounds.minY)),
    maxY: Math.max(...marketBounds.map((bounds) => bounds.maxY)),
  };
  const occupancy = {
    width: (union.maxX - union.minX) / 2,
    height: (union.maxY - union.minY) / 2,
  };

  expect(occupancy.width).toBeLessThanOrEqual(0.2);
  expect(occupancy.height).toBeLessThanOrEqual(0.18);
});

function projectedBounds(
  mesh: Mesh,
  camera: PerspectiveCamera,
): {
  inFront: boolean;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  const positions = mesh.geometry.getAttribute("position");
  const projected: Vector3[] = [];
  for (let index = 0; index < positions.count; index += 1) {
    const point = new Vector3(
      positions.getX(index),
      positions.getY(index),
      positions.getZ(index),
    )
      .applyMatrix4(mesh.matrixWorld)
      .applyMatrix4(camera.matrixWorldInverse);
    if (point.z >= -camera.near) continue;
    projected.push(point.applyMatrix4(camera.projectionMatrix));
  }
  return {
    inFront: projected.length > 0,
    minX: Math.min(...projected.map((point) => point.x)),
    maxX: Math.max(...projected.map((point) => point.x)),
    minY: Math.min(...projected.map((point) => point.y)),
    maxY: Math.max(...projected.map((point) => point.y)),
  };
}
