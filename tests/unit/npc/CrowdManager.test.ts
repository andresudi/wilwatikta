import {
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Scene,
  Sprite,
} from "three";
import { describe, expect, it } from "vitest";
import {
  CrowdManager,
  NPC_LOD_UPDATE_INTERVALS,
  populationRangeForZone,
  resolveNpcLod,
} from "../../../src/npc/CrowdManager";
import { TerrainField } from "../../../src/world/terrain/TerrainField";
import {
  WORLD_NAV_EDGES,
  WORLD_NAV_NODES,
} from "../../../src/world/WorldDefinition";
import { buildWilwatiktaWorld } from "../../../src/world/buildWilwatiktaWorld";
import { NavGraph } from "../../../src/world/navigation/NavGraph";
import type { Vec3, ZoneId } from "../../../src/world/WorldTypes";

const ZONE_POINTS: Record<ZoneId, Vec3> = {
  paddies: { x: 0, y: 0, z: 0 },
  village: { x: 0, y: 0, z: -160 },
  market: { x: 132, y: 0, z: -258 },
  "craft-yard": { x: 280, y: 0, z: -210 },
  gate: { x: 340, y: 0, z: -70 },
  petirtaan: { x: 250, y: 0, z: 90 },
  bamboo: { x: 100, y: 0, z: 140 },
};

describe("CrowdManager", () => {
  it.each(Object.entries(ZONE_POINTS) as [ZoneId, Vec3][])(
    "spawns a deterministic %s population inside its authored range",
    (zone, playerPosition) => {
      const manager = createManager(1365);
      manager.update(1 / 60, playerPosition);
      const [minimum, maximum] = populationRangeForZone(zone);

      expect(manager.activeCount).toBeGreaterThanOrEqual(minimum);
      expect(manager.activeCount).toBeLessThanOrEqual(maximum);
      expect(manager.debugSnapshot().activeZone).toBe(zone);
      manager.dispose();
    },
  );

  it("keeps a peak market lively with every role and four concurrent non-walking actions", () => {
    const manager = createManager(1365);
    manager.update(1 / 60, ZONE_POINTS.market);
    const snapshots = manager.snapshotVisible();

    expect(snapshots).toHaveLength(16);
    expect(new Set(snapshots.map((npc) => npc.role))).toEqual(
      new Set([
        "vendor",
        "buyer",
        "porter",
        "farmer",
        "resident",
        "craft-worker",
        "guard",
        "traveler",
      ]),
    );
    expect(
      snapshots.filter(
        (npc) =>
          !npc.state.startsWith("walking") &&
          !npc.state.startsWith("entering") &&
          !npc.state.startsWith("leaving"),
      ).length,
    ).toBeGreaterThanOrEqual(4);
    expect(manager.debugSnapshot().duplicateReservations).toBe(0);
    expect(manager.debugSnapshot().activePairCount).toBeGreaterThanOrEqual(1);
    const paired = snapshots.filter((npc) => npc.pairedWith !== null);
    expect(paired).toHaveLength(2);
    expect(paired[0]!.pairedWith).toBe(paired[1]!.id);
    expect(paired[1]!.pairedWith).toBe(paired[0]!.id);
    manager.dispose();
  });

  it("applies an authored scenario population override only to its matching zone", () => {
    const manager = createManager(1365, {
      zone: "market",
      count: 12,
    });

    manager.update(1 / 60, ZONE_POINTS.market);
    expect(manager.snapshotVisible()).toHaveLength(12);
    expect(manager.debugSnapshot().duplicateReservations).toBe(0);
    expect(
      new Set(manager.snapshotVisible().map((npc) => npc.role)),
    ).toEqual(
      new Set([
        "vendor",
        "buyer",
        "porter",
        "farmer",
        "resident",
        "craft-worker",
        "guard",
        "traveler",
      ]),
    );

    manager.update(1 / 60, ZONE_POINTS.village);
    expect(manager.snapshotVisible()).toHaveLength(5);
    manager.dispose();
  });

  it("honors authored anchor facing for stationary market actors", () => {
    const manager = createManager(1365);
    for (let frame = 0; frame < 180; frame += 1) {
      manager.update(1 / 60, ZONE_POINTS.market);
    }
    const stationary = manager
      .snapshotVisible()
      .filter((npc) => npc.state.startsWith("acting"));
    const paired = stationary.filter((npc) => npc.pairedWith !== null);

    expect(stationary.length).toBeGreaterThanOrEqual(4);
    expect(paired).toHaveLength(2);
    expect(
      Math.hypot(
        paired[0]!.position.x - paired[1]!.position.x,
        paired[0]!.position.z - paired[1]!.position.z,
      ),
    ).toBeCloseTo(1.6, 3);
    expect(new Set(paired.map((npc) => npc.facingRadians)).size).toBe(2);
    expect(
      new Set(stationary.map((npc) => npc.facingRadians)).size,
    ).toBeGreaterThanOrEqual(4);
    manager.dispose();
  });

  it("stages a readable market lane near the authored camera and sustains active work", () => {
    const manager = createManager(1365);
    const marketCamera = { x: 102, y: 0, z: -235 };
    manager.update(1 / 60, marketCamera);

    expect(
      manager.snapshotVisible().filter((npc) => npc.lod === "near").length,
    ).toBeGreaterThanOrEqual(6);

    for (let second = 0; second < 25; second += 1) {
      manager.update(1, marketCamera);
    }
    expect(manager.debugSnapshot().nonWalkingCount).toBeGreaterThanOrEqual(4);
    manager.dispose();
  });

  it("produces byte-stable repeated snapshots for the same seed and fixed updates", () => {
    const first = createManager(2026);
    const repeated = createManager(2026);
    for (const dt of [1 / 60, 0.25, 0.5, 1, 2]) {
      first.update(dt, ZONE_POINTS.market);
      repeated.update(dt, ZONE_POINTS.market);
    }

    expect(JSON.stringify(repeated.snapshotVisible())).toBe(
      JSON.stringify(first.snapshotVisible()),
    );
    expect(repeated.debugSnapshot()).toEqual(first.debugSnapshot());
    first.dispose();
    repeated.dispose();
  });

  it("uses exact near, mid, and far thresholds with reduced update rates", () => {
    expect(resolveNpcLod(0)).toBe("near");
    expect(resolveNpcLod(18)).toBe("near");
    expect(resolveNpcLod(18.001)).toBe("mid");
    expect(resolveNpcLod(45)).toBe("mid");
    expect(resolveNpcLod(45.001)).toBe("far");
    expect(NPC_LOD_UPDATE_INTERVALS).toEqual({
      near: 1 / 60,
      mid: 1 / 20,
      far: 1 / 6,
    });
    expect(resolveNpcLod(12, { near: 12, mid: 30 })).toBe("near");
    expect(resolveNpcLod(12.001, { near: 12, mid: 30 })).toBe("mid");
    expect(resolveNpcLod(30.001, { near: 12, mid: 30 })).toBe("far");
    expect(resolveNpcLod(24, { near: 24, mid: 60 })).toBe("near");
    expect(resolveNpcLod(60, { near: 24, mid: 60 })).toBe("mid");
  });

  it("keeps far LOD characters volumetric and preserves readable porter loads", () => {
    const manager = createManager(1365);
    manager.update(1 / 60, ZONE_POINTS.market);
    const porter = manager.root.children.find(
      (child) => child.userData.role === "porter",
    ) as Group;
    expect(porter).toBeDefined();
    const far = porter.getObjectByName("far-volumetric-character") as Group;
    let sprites = 0;
    far.traverse((object) => {
      if ((object as Sprite).isSprite) sprites += 1;
    });

    expect(sprites).toBe(0);
    expect(far.getObjectByName("far-volumetric-torso")).toBeDefined();
    expect(far.getObjectByName("far-porter-load")).toBeDefined();
    manager.dispose();
  });

  it("records near-player yield or sidestep reactions without blocking dialogue UI", () => {
    const manager = createManager(1365);
    manager.update(1 / 60, ZONE_POINTS.market);
    const walker = manager
      .snapshotVisible()
      .find((npc) => npc.state.startsWith("walking"));
    expect(walker).toBeDefined();

    for (let index = 0; index < 15; index += 1) {
      manager.update(1 / 60, {
        x: walker!.position.x + 0.5,
        y: walker!.position.y,
        z: walker!.position.z,
      });
    }

    expect(manager.debugSnapshot().playerYieldCount).toBeGreaterThan(0);
    expect(manager.root.getObjectByName("dialogue-ui")).toBeUndefined();
    manager.dispose();
  });

  it("uses a bounded instanced articulated render path on Medium without changing routines", () => {
    const manager = createManager(1365);
    manager.applyQuality("medium");
    manager.update(1 / 60, { x: 102, y: 0, z: -235 });
    const before = manager.snapshotVisible();
    const batch = manager.root.getObjectByName(
      "quality-crowd-batch",
    ) as Group;
    const visibleBatches: InstancedMesh[] = [];
    let sprites = 0;
    let visibleIndividualMeshes = 0;
    manager.root.traverse((object) => {
      if ((object as Sprite).isSprite) sprites += 1;
      if (
        object instanceof InstancedMesh &&
        object.visible &&
        object.parent === batch
      ) {
        visibleBatches.push(object);
      } else if (object instanceof Mesh && isEffectivelyVisible(object)) {
        visibleIndividualMeshes += 1;
      }
    });

    expect(before).toHaveLength(16);
    expect(manager.debugSnapshot().duplicateReservations).toBe(0);
    expect(manager.debugSnapshot().activePairCount).toBeGreaterThanOrEqual(1);
    expect(batch).toBeDefined();
    expect(visibleBatches.length).toBeLessThanOrEqual(10);
    expect(
      visibleBatches.find((mesh) => mesh.name === "batched-heads")?.count,
    ).toBe(16);
    expect(
      visibleBatches.find((mesh) => mesh.name === "batched-arms")?.count,
    ).toBe(32);
    expect(sprites).toBe(0);
    expect(visibleIndividualMeshes).toBe(0);

    const headBatch = visibleBatches.find(
      (mesh) => mesh.name === "batched-heads",
    );
    expect(headBatch?.geometry.getAttribute("color")).toBeUndefined();
    expect((headBatch?.material as MeshStandardMaterial).vertexColors).toBe(
      false,
    );

    manager.applyQuality("high");
    manager.update(1 / 60, { x: 102, y: 0, z: -235 });
    expect(manager.snapshotVisible()).toHaveLength(16);
    expect(
      manager.root.getObjectByName("near-articulated-character")?.visible,
    ).toBe(true);
    expect(batch.visible).toBe(false);
    manager.dispose();
  });
});

function isEffectivelyVisible(object: Mesh): boolean {
  let current: typeof object.parent = object;
  while (current) {
    if (!current.visible) return false;
    current = current.parent;
  }
  return true;
}

function createManager(
  seed: number,
  populationOverride?: { zone: ZoneId; count: number },
): CrowdManager {
  const terrain = new TerrainField(seed);
  const world = buildWilwatiktaWorld(terrain, seed);
  return new CrowdManager({
    scene: new Scene(),
    terrain,
    anchors: world.anchors,
    navGraph: new NavGraph(WORLD_NAV_NODES, WORLD_NAV_EDGES),
    seed,
    populationOverride,
  });
}
