import {
  Box3,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three";
import { expect, it } from "vitest";
import { createSceneEnvironment } from "../../../src/engine/render/SceneEnvironment";
import { WORLD_ROUTE } from "../../../src/world/WorldDefinition";
import { TerrainField } from "../../../src/world/terrain/TerrainField";
import { WindField } from "../../../src/world/wind/WindField";

it("keeps every volcanic layer behind the playable route instead of enclosing the market", () => {
  const scene = new Scene();
  createSceneEnvironment(
    scene,
    new PerspectiveCamera(78, 1280 / 720, 0.12, 1_600),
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
