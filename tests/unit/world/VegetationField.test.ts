import { describe, expect, it } from "vitest";
import {
  InstancedMesh,
  Matrix4,
  PerspectiveCamera,
  Vector3,
} from "three";
import { TerrainField } from "../../../src/world/terrain/TerrainField";
import { VegetationField } from "../../../src/world/vegetation/VegetationField";
import { WindField } from "../../../src/world/wind/WindField";

describe("VegetationField", () => {
  it("keeps the authored walking corridor clear around the route origin", () => {
    const field = new VegetationField(
      new TerrainField(1365),
      new WindField(1365),
      1365,
    );
    const instanceMatrix = new Matrix4();
    const worldPosition = new Vector3();
    const corridorIntrusions: Array<{ x: number; z: number }> = [];

    field.traverse((object) => {
      if (!(object instanceof InstancedMesh)) {
        return;
      }

      for (let index = 0; index < object.count; index += 1) {
        object.getMatrixAt(index, instanceMatrix);
        worldPosition.setFromMatrixPosition(instanceMatrix).add(object.position);

        if (
          Math.abs(worldPosition.z) <= 12 &&
          Math.abs(worldPosition.x) < 4.5
        ) {
          corridorIntrusions.push({
            x: worldPosition.x,
            z: worldPosition.z,
          });
        }
      }
    });

    expect(corridorIntrusions).toEqual([]);
  });

  it("applies density reversibly without rebuilding chunk objects", () => {
    const field = new VegetationField(
      new TerrainField(1365),
      new WindField(1365),
      1365,
    );
    const chunks = field.children as InstancedMesh[];
    const identities = [...chunks];
    const fullCounts = chunks.map((chunk) => chunk.count);

    field.setDensity(0.45);
    expect(chunks.map((chunk) => chunk.count)).toEqual(
      fullCounts.map((count) => Math.floor(count * 0.45)),
    );
    field.setDensity(1);

    expect(field.children).toEqual(identities);
    expect(chunks.map((chunk) => chunk.count)).toEqual(fullCounts);
  });

  it("culls chunks outside camera distance and frustum while retaining visible ones", () => {
    const field = new VegetationField(
      new TerrainField(1365),
      new WindField(1365),
      1365,
    );
    const camera = new PerspectiveCamera(60, 1, 0.1, 200);
    camera.position.set(0, 2, 50);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();

    field.updateVisibility(camera, 90);
    const chunks = field.children as InstancedMesh[];
    const visible = chunks.filter((chunk) => chunk.visible);
    const hidden = chunks.filter((chunk) => !chunk.visible);

    expect(visible.length).toBeGreaterThan(0);
    expect(hidden.length).toBeGreaterThan(0);
    expect(
      hidden.some((chunk) => chunk.position.z > camera.position.z),
    ).toBe(true);
    expect(
      hidden.some(
        (chunk) =>
          Math.hypot(
            chunk.position.x - camera.position.x,
            chunk.position.z - camera.position.z,
          ) > 90,
      ),
    ).toBe(true);
  });
});
