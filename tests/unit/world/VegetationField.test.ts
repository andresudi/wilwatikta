import { describe, expect, it } from "vitest";
import { InstancedMesh, Matrix4, Vector3 } from "three";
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
});
