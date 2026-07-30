import { Box3, Group, Sprite } from "three";
import { describe, expect, it } from "vitest";
import {
  LANDMARKS,
  SPAWNS,
  WORLD_NAV_EDGES,
  WORLD_NAV_NODES,
  WORLD_ROUTE,
  WORLD_ROUTE_ZONE_POINTS,
  WORLD_ZONES,
  visibleLandmarksAt,
} from "../../../src/world/WorldDefinition";
import { buildVillageHouses } from "../../../src/world/landmarks/HouseFactory";
import {
  buildCraftYard,
  buildMarket,
} from "../../../src/world/landmarks/MarketFactory";
import { buildPetirtaan } from "../../../src/world/landmarks/PetirtaanFactory";
import { buildSplitGate } from "../../../src/world/landmarks/SplitGateFactory";
import { NavGraph } from "../../../src/world/navigation/NavGraph";
import { PlayerCollision } from "../../../src/player/PlayerCollision";
import { TerrainField } from "../../../src/world/terrain/TerrainField";
import { ZoneTracker } from "../../../src/world/zones/ZoneTracker";
import { buildWilwatiktaWorld } from "../../../src/world/buildWilwatiktaWorld";

describe("WORLD_ROUTE", () => {
  it("forms a closed 8-12 minute route at normal walking speed", () => {
    const first = WORLD_ROUTE[0];
    const last = WORLD_ROUTE.at(-1);
    let routeLength = 0;

    for (let index = 1; index < WORLD_ROUTE.length; index += 1) {
      const from = WORLD_ROUTE[index - 1]!;
      const to = WORLD_ROUTE[index]!;
      routeLength += Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    }

    expect(last).toEqual(first);
    expect(routeLength).toBeCloseTo(1_138.3619, 3);
    expect(routeLength / 1.75).toBeGreaterThanOrEqual(480);
    expect(routeLength / 1.75).toBeLessThanOrEqual(720);
  });

  it("connects every primary segment and provides three reconnecting branches", () => {
    const graph = new NavGraph(WORLD_NAV_NODES, WORLD_NAV_EDGES);

    for (let index = 1; index < 7; index += 1) {
      expect(graph.hasConnection(`route-${index - 1}`, `route-${index}`)).toBe(
        true,
      );
    }
    expect(graph.hasConnection("route-6", "route-0")).toBe(true);

    for (const prefix of ["market", "craft", "water"]) {
      const branchNodes = WORLD_NAV_NODES.filter((node) =>
        node.id.startsWith(`${prefix}-branch-`),
      );
      expect(branchNodes).toHaveLength(2);
      const connectedRouteNodes = WORLD_NAV_EDGES.flatMap((edge) => {
        const fromIsBranch = edge.from.startsWith(`${prefix}-branch-`);
        const toIsBranch = edge.to.startsWith(`${prefix}-branch-`);
        if (fromIsBranch === toIsBranch) {
          return [];
        }
        return [fromIsBranch ? edge.to : edge.from];
      });
      expect(new Set(connectedRouteNodes).size).toBe(2);
    }
  });

  it("keeps the complete walking centreline on stable terrain", () => {
    const terrain = new TerrainField(1365);

    for (const point of WORLD_ROUTE) {
      expect(
        terrain.heightAt(point.x, point.z),
        `route point ${JSON.stringify(point)}`,
      ).toBeCloseTo(point.y, 1);
    }
  });

  it("keeps every observation waypoint outside authored solid colliders", () => {
    const world = buildWilwatiktaWorld(new TerrainField(1365), 1365);
    const collision = new PlayerCollision(world.colliders);

    for (const point of WORLD_ROUTE) {
      const result = collision.resolve(point, 0.65, 1.7);
      expect(
        result.position,
        `blocked route waypoint ${JSON.stringify(point)}`,
      ).toEqual(point);
    }
  });
});

describe("ZoneTracker", () => {
  const tracker = new ZoneTracker(WORLD_ZONES, WORLD_ROUTE_ZONE_POINTS);

  it("selects the smallest zone when interiors overlap", () => {
    expect(tracker.zoneAt({ x: 300, y: 0, z: -100 })).toBe("gate");
  });

  it("uses the nearest route zone for a shared boundary", () => {
    expect(tracker.zoneAt({ x: 0, y: 0, z: -100 })).toBe("village");
  });

  it("falls back to the nearest route zone outside authored bounds", () => {
    expect(tracker.zoneAt({ x: 365, y: 0, z: 120 })).toBe("petirtaan");
  });
});

describe("typed world definitions", () => {
  it("places every named spawn inside its declared zone with a forward sightline", () => {
    const tracker = new ZoneTracker(WORLD_ZONES, WORLD_ROUTE_ZONE_POINTS);

    for (const spawn of Object.values(SPAWNS)) {
      const target = LANDMARKS.find(
        (landmark) => landmark.id === spawn.lookAtLandmarkId,
      );
      expect(target).toBeDefined();
      expect(tracker.zoneAt(spawn.position)).toBe(spawn.zone);

      const targetDirection = {
        x: target!.position.x - spawn.position.x,
        z: target!.position.z - spawn.position.z,
      };
      const targetLength = Math.hypot(targetDirection.x, targetDirection.z);
      const forward = {
        x: -Math.sin(spawn.yawRadians),
        z: -Math.cos(spawn.yawRadians),
      };
      const alignment =
        (forward.x * targetDirection.x + forward.z * targetDirection.z) /
        targetLength;
      expect(alignment).toBeGreaterThan(0.96);
    }
  });

  it("reports landmarks from actual proximity without exposing later destinations", () => {
    expect(visibleLandmarksAt(SPAWNS["market-peak"].position)).toContain(
      "living market",
    );
    expect(visibleLandmarksAt(SPAWNS.gate.position)).toContain(
      "red-brick split gate",
    );
    expect(visibleLandmarksAt(SPAWNS.petirtaan.position)).toContain(
      "petirtaan water enclosure",
    );
    expect(visibleLandmarksAt(SPAWNS.paddies.position)).not.toContain(
      "red-brick split gate",
    );
    expect(visibleLandmarksAt(SPAWNS.paddies.position)).not.toContain(
      "petirtaan water enclosure",
    );
  });

  it("angles the petirtaan viewpoint down enough to reveal enclosed water", () => {
    expect(SPAWNS.petirtaan.pitchRadians).toBeLessThanOrEqual(-0.1);
  });
});

describe("procedural landmark factories", () => {
  it("returns volumetric project-owned builds with legal activity anchors", () => {
    const builds = [
      buildVillageHouses({ x: 0, y: 0, z: 0 }),
      buildMarket({ x: 0, y: 0, z: 0 }),
      buildCraftYard({ x: 0, y: 0, z: 0 }),
      buildSplitGate({ x: 0, y: 0, z: 0 }),
      buildPetirtaan({ x: 0, y: 0, z: 0 }),
    ];

    for (const build of builds) {
      expect(build.root).toBeInstanceOf(Group);
      expect(new Box3().setFromObject(build.root).isEmpty()).toBe(false);
      expect(build.colliders.length).toBeGreaterThan(0);
      expect(build.anchors.length).toBeGreaterThan(0);

      let sprites = 0;
      build.root.traverse((object) => {
        if (object instanceof Sprite) sprites += 1;
      });
      expect(sprites).toBe(0);

      for (const anchor of build.anchors) {
        expect(anchor.capacity).toBeGreaterThan(0);
        expect(anchor.allowedRoles.length).toBeGreaterThan(0);
        expect(anchor.durationSeconds[0]).toBeGreaterThan(0);
        expect(anchor.durationSeconds[1]).toBeGreaterThanOrEqual(
          anchor.durationSeconds[0],
        );
        const insideSolid = build.colliders.some(
          (collider) =>
            anchor.position.x > collider.minX &&
            anchor.position.x < collider.maxX &&
            anchor.position.z > collider.minZ &&
            anchor.position.z < collider.maxZ,
        );
        expect(insideSolid).toBe(false);
      }
    }
  });

  it("assembles every route landmark with authored world colliders and anchors", () => {
    const world = buildWilwatiktaWorld(new TerrainField(1365), 1365);
    const objectNames = new Set<string>();
    world.root.traverse((object) => objectNames.add(object.name));

    expect(world.root.name).toBe("wilwatikta-seamless-world");
    for (const name of [
      "timber-bamboo-thatch-village",
      "busy-unpeopled-market",
      "terracotta-craft-yard",
      "red-brick-stepped-split-gate",
      "petirtaan-inspired-water-enclosure",
      "closed-raised-dike-route",
    ]) {
      expect(objectNames.has(name), `missing assembled object ${name}`).toBe(
        true,
      );
    }
    expect(world.colliders.length).toBeGreaterThan(30);
    expect(world.anchors.length).toBeGreaterThan(25);
  });
});
