import {
  InstancedMesh,
  type MeshStandardMaterial,
} from "three";
import { describe, expect, it } from "vitest";
import {
  BAMBOO_FULL_DETAIL_DISTANCE,
  BAMBOO_PROXY_DISTANCE,
  buildWilwatiktaWorld,
} from "../../../src/world/buildWilwatiktaWorld";
import { SPAWNS } from "../../../src/world/WorldDefinition";
import { TerrainField } from "../../../src/world/terrain/TerrainField";

describe("Wilwatikta bamboo detail", () => {
  it("shows full bamboo only for a nearby chunk and uses its bounded proxy farther away", () => {
    const world = buildWilwatiktaWorld(new TerrainField(1365), 1365);
    const full = world.root.getObjectByName("bamboo-full-chunk-1")!;
    const proxy = world.root.getObjectByName("bamboo-proxy-chunk-1")!;

    world.updateDetail({ x: 65, y: 0, z: 128 });
    expect(full.visible).toBe(true);
    expect(proxy.visible).toBe(false);

    world.updateDetail({
      x: 65 - BAMBOO_FULL_DETAIL_DISTANCE - 1,
      y: 0,
      z: 128,
    });
    expect(full.visible).toBe(false);
    expect(proxy.visible).toBe(true);

    world.updateDetail({
      x: 65 - BAMBOO_PROXY_DISTANCE - 1,
      y: 0,
      z: 128,
    });
    expect(full.visible).toBe(false);
    expect(proxy.visible).toBe(false);
  });

  it("uses deterministic inclusive thresholds without allocating replacement objects", () => {
    const world = buildWilwatiktaWorld(new TerrainField(1365), 1365);
    const full = world.root.getObjectByName("bamboo-full-chunk-1")!;
    const proxy = world.root.getObjectByName("bamboo-proxy-chunk-1")!;
    const originalFull = full;
    const originalProxy = proxy;

    world.updateDetail({
      x: 65 - BAMBOO_FULL_DETAIL_DISTANCE,
      y: 0,
      z: 128,
    });
    expect(full.visible).toBe(true);
    expect(proxy.visible).toBe(false);

    world.updateDetail({
      x: 65 - BAMBOO_FULL_DETAIL_DISTANCE - 0.001,
      y: 0,
      z: 128,
    });
    expect(full.visible).toBe(false);
    expect(proxy.visible).toBe(true);
    expect(world.root.getObjectByName("bamboo-full-chunk-1")).toBe(
      originalFull,
    );
    expect(world.root.getObjectByName("bamboo-proxy-chunk-1")).toBe(
      originalProxy,
    );
  });

  it("keeps the petirtaan bamboo boundary readable with mixed full and proxy chunks", () => {
    const world = buildWilwatiktaWorld(new TerrainField(1365), 1365);

    world.updateDetail(SPAWNS.petirtaan.position);

    const fullChunks = [1, 2, 3, 4].filter(
      (index) =>
        world.root.getObjectByName(`bamboo-full-chunk-${index}`)!.visible,
    );
    const proxyChunks = [1, 2, 3, 4].filter(
      (index) =>
        world.root.getObjectByName(`bamboo-proxy-chunk-${index}`)!.visible,
    );
    expect(fullChunks.length).toBeGreaterThan(0);
    expect(proxyChunks.length).toBeGreaterThan(0);
    expect(fullChunks.length + proxyChunks.length).toBe(4);
  });

  it("updates deterministic bamboo and broadleaf wind uniforms without moving roots", () => {
    const world = buildWilwatiktaWorld(new TerrainField(1365), 1365);
    const bamboo = world.root.getObjectByName(
      "bamboo-detail-chunk-1",
    ) as InstancedMesh;
    const broadleaf = world.root.getObjectByName(
      "bounded-broadleaf-masses",
    ) as InstancedMesh;
    const updateAtmosphere = (
      world as typeof world & {
        updateAtmosphere?: (timeSeconds: number, strength: number) => void;
      }
    ).updateAtmosphere;

    expect(updateAtmosphere).toBeTypeOf("function");
    if (!updateAtmosphere) return;

    const bambooMatrixBefore = bamboo.instanceMatrix.array.slice();
    const broadleafMatrixBefore = broadleaf.instanceMatrix.array.slice();
    const bambooMaterial = bamboo.material as MeshStandardMaterial;
    const broadleafMaterial = broadleaf.material as MeshStandardMaterial;
    const bambooUniforms = bambooMaterial.userData.windUniforms as
      | {
          time: { value: number };
          strength: { value: number };
        }
      | undefined;
    const broadleafUniforms = broadleafMaterial.userData.windUniforms as
      | {
          time: { value: number };
          strength: { value: number };
        }
      | undefined;

    expect(bambooUniforms).toBeDefined();
    expect(broadleafUniforms).toBeDefined();
    if (!bambooUniforms || !broadleafUniforms) return;
    const bambooUniformIdentity = bambooUniforms;
    const broadleafUniformIdentity = broadleafUniforms;
    updateAtmosphere.call(world, 4.25, 0.7);

    expect(bambooUniforms.time.value).toBe(4.25);
    expect(bambooUniforms.strength.value).toBe(0.7);
    expect(broadleafUniforms.time.value).toBe(4.25);
    expect(broadleafUniforms.strength.value).toBe(0.7);
    expect(bambooMaterial.userData.windUniforms).toBe(bambooUniformIdentity);
    expect(broadleafMaterial.userData.windUniforms).toBe(
      broadleafUniformIdentity,
    );
    expect(bamboo.instanceMatrix.array).toEqual(bambooMatrixBefore);
    expect(broadleaf.instanceMatrix.array).toEqual(broadleafMatrixBefore);

    for (const mesh of [bamboo, broadleaf]) {
      const phases = mesh.geometry.getAttribute("iWindPhase");
      expect(phases).toBeDefined();
      expect(phases.count).toBeGreaterThan(1);
      expect(new Set(Array.from(phases.array)).size).toBeGreaterThan(1);
    }
  });
});
