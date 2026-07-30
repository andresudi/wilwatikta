import type { ZoneId, Vec3 } from "./WorldTypes";
import type {
  NavEdgeDefinition,
  NavNodeDefinition,
} from "./navigation/NavGraph";

export const WORLD_ROUTE = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: -160 },
  { x: 130, y: 0, z: -260 },
  { x: 280, y: 0, z: -210 },
  { x: 340, y: 0, z: -70 },
  { x: 238, y: 0, z: 80 },
  { x: 100, y: 0, z: 140 },
  { x: 0, y: 0, z: 0 },
] as const satisfies readonly Vec3[];

export interface ZoneDefinition {
  id: ZoneId;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const WORLD_ZONES = [
  { id: "paddies", minX: -95, maxX: 95, minZ: -100, maxZ: 95 },
  { id: "village", minX: -70, maxX: 80, minZ: -210, maxZ: -100 },
  { id: "market", minX: 55, maxX: 200, minZ: -305, maxZ: -190 },
  {
    id: "craft-yard",
    minX: 185,
    maxX: 310,
    minZ: -260,
    maxZ: -80,
  },
  { id: "gate", minX: 290, maxX: 390, minZ: -140, maxZ: 15 },
  {
    id: "petirtaan",
    minX: 185,
    maxX: 325,
    minZ: 15,
    maxZ: 135,
  },
  { id: "bamboo", minX: 35, maxX: 190, minZ: 75, maxZ: 180 },
] as const satisfies readonly ZoneDefinition[];

export interface RouteZonePoint {
  position: Vec3;
  zone: ZoneId;
}

export const WORLD_ROUTE_ZONE_POINTS = [
  { position: WORLD_ROUTE[0], zone: "paddies" },
  { position: WORLD_ROUTE[1], zone: "village" },
  { position: WORLD_ROUTE[2], zone: "market" },
  { position: WORLD_ROUTE[3], zone: "craft-yard" },
  { position: WORLD_ROUTE[4], zone: "gate" },
  { position: WORLD_ROUTE[5], zone: "petirtaan" },
  { position: WORLD_ROUTE[6], zone: "bamboo" },
] as const satisfies readonly RouteZonePoint[];

export interface LandmarkDefinition {
  id:
    | "rice-paddies"
    | "village-houses"
    | "living-market"
    | "terracotta-craft-yard"
    | "split-gate"
    | "petirtaan-water-enclosure"
    | "bamboo-return";
  displayName: string;
  zone: ZoneId;
  position: Vec3;
  visibleDistance: number;
}

export const LANDMARKS = [
  {
    id: "rice-paddies",
    displayName: "rice paddies",
    zone: "paddies",
    position: { x: 0, y: 0, z: 0 },
    visibleDistance: 165,
  },
  {
    id: "village-houses",
    displayName: "timber and thatch village",
    zone: "village",
    position: { x: 8, y: 0, z: -165 },
    visibleDistance: 175,
  },
  {
    id: "living-market",
    displayName: "living market",
    zone: "market",
    position: { x: 132, y: 0, z: -258 },
    visibleDistance: 185,
  },
  {
    id: "terracotta-craft-yard",
    displayName: "terracotta craft yard",
    zone: "craft-yard",
    position: { x: 280, y: 0, z: -210 },
    visibleDistance: 145,
  },
  {
    id: "split-gate",
    displayName: "red-brick split gate",
    zone: "gate",
    position: { x: 340, y: 0, z: -70 },
    visibleDistance: 155,
  },
  {
    id: "petirtaan-water-enclosure",
    displayName: "petirtaan water enclosure",
    zone: "petirtaan",
    position: { x: 250, y: 0, z: 90 },
    visibleDistance: 135,
  },
  {
    id: "bamboo-return",
    displayName: "bamboo return grove",
    zone: "bamboo",
    position: { x: 100, y: 0, z: 140 },
    visibleDistance: 120,
  },
] as const satisfies readonly LandmarkDefinition[];

export function visibleLandmarksAt(position: Vec3): string[] {
  return LANDMARKS.filter(
    (landmark) =>
      Math.hypot(
        position.x - landmark.position.x,
        position.z - landmark.position.z,
      ) <= landmark.visibleDistance,
  ).map((landmark) => landmark.displayName);
}

export type ScenarioSpawnId =
  | "paddies"
  | "village"
  | "market-peak"
  | "gate"
  | "petirtaan";

export interface SpawnDefinition {
  id: ScenarioSpawnId;
  zone: ZoneId;
  position: Vec3;
  yawRadians: number;
  pitchRadians: number;
  lookAtLandmarkId: LandmarkDefinition["id"];
}

export const SPAWNS = {
  paddies: createSpawn(
    "paddies",
    "paddies",
    { x: 0, y: 0, z: 68 },
    "rice-paddies",
    -0.035,
    -0.7,
  ),
  village: createSpawn(
    "village",
    "village",
    { x: -8, y: 0, z: -125 },
    "village-houses",
  ),
  "market-peak": createSpawn(
    "market-peak",
    "market",
    { x: 102, y: 0, z: -235 },
    "living-market",
  ),
  gate: createSpawn(
    "gate",
    "gate",
    { x: 328, y: 0, z: -98 },
    "split-gate",
  ),
  petirtaan: createSpawn(
    "petirtaan",
    "petirtaan",
    { x: 258, y: 0, z: 73 },
    "petirtaan-water-enclosure",
    -0.18,
  ),
} as const satisfies Record<ScenarioSpawnId, SpawnDefinition>;

const PRIMARY_NAV_NODES = WORLD_ROUTE.slice(0, -1).map(
  (position, index) =>
    ({
      id: `route-${index}`,
      position,
    }) satisfies NavNodeDefinition,
);

const BRANCH_NAV_NODES = [
  { id: "market-branch-court", position: { x: 164, y: 0, z: -285 } },
  { id: "market-branch-lane", position: { x: 224, y: 0, z: -262 } },
  { id: "craft-branch-kiln", position: { x: 305, y: 0, z: -178 } },
  { id: "craft-branch-store", position: { x: 354, y: 0, z: -128 } },
  { id: "water-branch-steps", position: { x: 222, y: 0, z: 125 } },
  { id: "water-branch-grove", position: { x: 160, y: 0, z: 166 } },
] as const satisfies readonly NavNodeDefinition[];

export const WORLD_NAV_NODES = [
  ...PRIMARY_NAV_NODES,
  ...BRANCH_NAV_NODES,
] as const satisfies readonly NavNodeDefinition[];

export const WORLD_NAV_EDGES = [
  { from: "route-0", to: "route-1" },
  { from: "route-1", to: "route-2" },
  { from: "route-2", to: "route-3" },
  { from: "route-3", to: "route-4" },
  { from: "route-4", to: "route-5" },
  { from: "route-5", to: "route-6" },
  { from: "route-6", to: "route-0" },
  { from: "route-2", to: "market-branch-court" },
  { from: "market-branch-court", to: "market-branch-lane" },
  { from: "market-branch-lane", to: "route-3" },
  { from: "route-3", to: "craft-branch-kiln" },
  { from: "craft-branch-kiln", to: "craft-branch-store" },
  { from: "craft-branch-store", to: "route-4" },
  { from: "route-5", to: "water-branch-steps" },
  { from: "water-branch-steps", to: "water-branch-grove" },
  { from: "water-branch-grove", to: "route-6" },
] as const satisfies readonly NavEdgeDefinition[];

function createSpawn(
  id: ScenarioSpawnId,
  zone: ZoneId,
  position: Vec3,
  lookAtLandmarkId: LandmarkDefinition["id"],
  pitchRadians = -0.035,
  yawOffsetRadians = 0,
): SpawnDefinition {
  const target = LANDMARKS.find(
    (landmark) => landmark.id === lookAtLandmarkId,
  )!;
  const deltaX = target.position.x - position.x;
  const deltaZ = target.position.z - position.z;
  return {
    id,
    zone,
    position,
    yawRadians: Math.atan2(-deltaX, -deltaZ) + yawOffsetRadians,
    pitchRadians,
    lookAtLandmarkId,
  };
}
