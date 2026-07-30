import {
  Box3,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three";
import { expect, it } from "vitest";
import { createSceneEnvironment } from "../../../src/engine/render/SceneEnvironment";
import { DEFAULT_GAME_SETTINGS } from "../../../src/engine/settings/GameSettings";
import { SPAWNS, WORLD_ROUTE } from "../../../src/world/WorldDefinition";
import { TerrainField } from "../../../src/world/terrain/TerrainField";
import { WindField } from "../../../src/world/wind/WindField";

it("keeps every volcanic layer behind the playable route instead of enclosing the market", () => {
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
  const horizon = scene.getObjectByName(
    "layered-east-java-volcanic-horizon",
  )!;
  horizon.updateMatrixWorld(true);

  for (const mountain of horizon.children) {
    const bounds = new Box3().setFromObject(mountain);
    const center = bounds.getCenter(new Vector3());
    const radius = Math.max(
      (bounds.max.x - bounds.min.x) / 2,
      (bounds.max.z - bounds.min.z) / 2,
    );
    const routeClearance = Math.min(
      ...WORLD_ROUTE.map(
        (point) => Math.hypot(point.x - center.x, point.z - center.z) - radius,
      ),
    );

    expect(
      routeClearance,
      `${mountain.uuid} has only ${routeClearance.toFixed(2)} m route clearance`,
    ).toBeGreaterThanOrEqual(80);
  }
});

it("keeps every visible volcano below a distant market screen-space threshold", () => {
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
  const spawn = SPAWNS["market-peak"];
  camera.position.set(spawn.position.x, 1.58, spawn.position.z);
  camera.rotation.set(
    spawn.pitchRadians,
    spawn.yawRadians,
    0,
    "YXZ",
  );
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  const horizon = scene.getObjectByName(
    "layered-east-java-volcanic-horizon",
  )!;
  horizon.updateMatrixWorld(true);
  const occupancies = horizon.children
    .map((mountain, index) => ({
      index,
      ...projectedOccupancy(mountain as Mesh, camera),
    }))
    .filter((occupancy) => occupancy.visible);

  const maximumWidth = Math.max(
    0,
    ...occupancies.map((occupancy) => occupancy.width),
  );
  const minimumDistance = Math.min(
    ...horizon.children.map((mountain) =>
      camera.position.distanceTo(
        new Box3().setFromObject(mountain).getCenter(new Vector3()),
      ),
    ),
  );
  const message = `market occupancies ${JSON.stringify(occupancies)}`;
  expect(maximumWidth, message).toBeLessThanOrEqual(0.18);
  expect(
    occupancies.filter((occupancy) => occupancy.edgeClipped),
    message,
  ).toEqual([]);
  expect(minimumDistance, message).toBeGreaterThanOrEqual(350);
});

it("batches the rounded foreground rocks into at most three instanced draws", () => {
  const scene = new Scene();
  createSceneEnvironment(
    scene,
    new PerspectiveCamera(52, 1280 / 720, 0.12, 1_600),
    new TerrainField(1365),
    new WindField(1365),
  );
  const rocks = scene.getObjectByName("rounded-terracotta-rocks")!;

  expect(rocks.children.length).toBeLessThanOrEqual(3);
  expect(rocks.children.every((child) => child instanceof InstancedMesh)).toBe(
    true,
  );
  const first = rockBatchEvidence(rocks.children as InstancedMesh[]);
  expect(first.instanceCount).toBe(28);
  expect(new Set(first.materialColors).size).toBe(3);

  const repeatedScene = new Scene();
  createSceneEnvironment(
    repeatedScene,
    new PerspectiveCamera(52, 1280 / 720, 0.12, 1_600),
    new TerrainField(1365),
    new WindField(1365),
  );
  const repeated = repeatedScene.getObjectByName("rounded-terracotta-rocks")!;
  expect(rockBatchEvidence(repeated.children as InstancedMesh[])).toEqual(
    first,
  );
});

function projectedOccupancy(
  mesh: Mesh,
  camera: PerspectiveCamera,
): {
  visible: boolean;
  width: number;
  height: number;
  edgeClipped: boolean;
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
  if (projected.length === 0) {
    return { visible: false, width: 0, height: 0, edgeClipped: false };
  }
  const rawMinX = Math.min(...projected.map((point) => point.x));
  const rawMaxX = Math.max(...projected.map((point) => point.x));
  const rawMinY = Math.min(...projected.map((point) => point.y));
  const rawMaxY = Math.max(...projected.map((point) => point.y));
  const minX = Math.max(-1, rawMinX);
  const maxX = Math.min(1, rawMaxX);
  const minY = Math.max(-1, rawMinY);
  const maxY = Math.min(1, rawMaxY);
  const visible = maxX > minX && maxY > minY;

  return {
    visible,
    width: Math.max(0, (maxX - minX) / 2),
    height: Math.max(0, (maxY - minY) / 2),
    edgeClipped:
      visible &&
      (rawMinX < -1 || rawMaxX > 1 || rawMinY < -1 || rawMaxY > 1),
  };
}

function rockBatchEvidence(batches: InstancedMesh[]): {
  instanceCount: number;
  materialColors: number[];
  matrices: number[][];
} {
  const matrix = new Matrix4();
  return {
    instanceCount: batches.reduce((total, batch) => total + batch.count, 0),
    materialColors: batches.map((batch) =>
      (batch.material as MeshStandardMaterial).color.getHex(),
    ),
    matrices: batches.flatMap((batch) =>
      Array.from({ length: batch.count }, (_, index) => {
        batch.getMatrixAt(index, matrix);
        return matrix.toArray();
      }),
    ),
  };
}
