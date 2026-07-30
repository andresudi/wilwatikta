import { describe, expect, it } from "vitest";
import {
  InstancedMesh,
  Matrix4,
  PerspectiveCamera,
  Quaternion,
  Vector3,
} from "three";
import { TerrainField } from "../../../src/world/terrain/TerrainField";
import { VegetationField } from "../../../src/world/vegetation/VegetationField";
import { WindField } from "../../../src/world/wind/WindField";
import { SPAWNS } from "../../../src/world/WorldDefinition";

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
    let routeEdgePlants = 0;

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
        if (
          Math.abs(worldPosition.z) <= 20 &&
          Math.abs(worldPosition.x) >= 6.2 &&
          Math.abs(worldPosition.x) < 10
        ) {
          routeEdgePlants += 1;
        }
      }
    });

    expect(corridorIntrusions).toEqual([]);
    expect(routeEdgePlants).toBeGreaterThanOrEqual(20);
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

  it("uses bounded batches while preserving vegetation context at later landmarks", () => {
    const field = new VegetationField(
      new TerrainField(1365),
      new WindField(1365),
      1365,
    );
    const batches = field.children as InstancedMesh[];
    const instanceMatrix = new Matrix4();
    const worldPosition = new Vector3();
    const nearbyCounts = {
      paddies: 0,
      gate: 0,
      petirtaan: 0,
    };

    for (const batch of batches) {
      for (let index = 0; index < batch.count; index += 1) {
        batch.getMatrixAt(index, instanceMatrix);
        worldPosition.setFromMatrixPosition(instanceMatrix).add(batch.position);
        for (const key of Object.keys(nearbyCounts) as Array<
          keyof typeof nearbyCounts
        >) {
          const spawn = SPAWNS[key];
          if (
            Math.hypot(
              worldPosition.x - spawn.position.x,
              worldPosition.z - spawn.position.z,
            ) <= 55
          ) {
            nearbyCounts[key] += 1;
          }
        }
      }
    }

    expect(batches.length).toBeLessThanOrEqual(20);
    expect(nearbyCounts.paddies).toBeGreaterThanOrEqual(2_400);
    expect(nearbyCounts.gate).toBeGreaterThanOrEqual(900);
    expect(nearbyCounts.petirtaan).toBeGreaterThanOrEqual(900);
  });

  it("uses a bounded tall-grass height distribution for layered foreground silhouettes", () => {
    const field = new VegetationField(
      new TerrainField(1365),
      new WindField(1365),
      1365,
    );
    const matrix = new Matrix4();
    const position = new Vector3();
    const rotation = new Quaternion();
    const scale = new Vector3();
    const heights: number[] = [];

    for (const batch of field.children as InstancedMesh[]) {
      for (let index = 0; index < batch.count; index += 1) {
        batch.getMatrixAt(index, matrix);
        matrix.decompose(position, rotation, scale);
        heights.push(scale.y);
      }
    }
    heights.sort((left, right) => left - right);
    const median = heights[Math.floor(heights.length * 0.5)]!;
    const ninetieth = heights[Math.floor(heights.length * 0.9)]!;

    expect(median).toBeGreaterThanOrEqual(1.4);
    expect(ninetieth).toBeGreaterThanOrEqual(1.85);
    expect(heights.at(-1)).toBeLessThanOrEqual(2.4);
  });

  it("places a continuous tuft mass across the near opening embankment", () => {
    const field = new VegetationField(
      new TerrainField(1365),
      new WindField(1365),
      1365,
    );
    const matrix = new Matrix4();
    const position = new Vector3();
    let bankTufts = 0;
    const nearBank = field.getObjectByName(
      "vegetation-near-east-bank-detail",
    );

    expect(nearBank).toBeInstanceOf(InstancedMesh);
    if (!(nearBank instanceof InstancedMesh)) {
      return;
    }
    expect(nearBank.count).toBeGreaterThanOrEqual(1_200);
    expect(nearBank.count).toBeLessThanOrEqual(1_600);

    for (const batch of field.children as InstancedMesh[]) {
      for (let index = 0; index < batch.count; index += 1) {
        batch.getMatrixAt(index, matrix);
        position.setFromMatrixPosition(matrix).add(batch.position);
        const normalizedDistance = Math.hypot(
          (position.x - 23) / 13,
          (position.z - 58) / 20,
        );
        if (normalizedDistance <= 1) {
          bankTufts += 1;
        }
      }
    }

    for (let index = 0; index < nearBank.count; index += 1) {
      nearBank.getMatrixAt(index, matrix);
      position.setFromMatrixPosition(matrix).add(nearBank.position);
      expect(position.x).toBeGreaterThanOrEqual(6.2);
    }
    expect(bankTufts).toBeGreaterThanOrEqual(1_700);
  });

  it("uses fine multi-blade tuft geometry without adding vegetation batches", () => {
    const field = new VegetationField(
      new TerrainField(1365),
      new WindField(1365),
      1365,
    );
    const batches = field.children as InstancedMesh[];
    const positions = batches[0]!.geometry.getAttribute("position");
    let maximumHorizontalRadius = 0;
    for (let index = 0; index < positions.count; index += 1) {
      maximumHorizontalRadius = Math.max(
        maximumHorizontalRadius,
        Math.hypot(positions.getX(index), positions.getZ(index)),
      );
    }

    expect(batches).toHaveLength(15);
    expect(positions.count).toBeGreaterThanOrEqual(45);
    expect(maximumHorizontalRadius).toBeLessThanOrEqual(0.3);
  });

});
