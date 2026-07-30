import {
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  Scene,
} from "three";
import type { NpcRole } from "./NpcRole";
import {
  createCharacter,
  type CharacterRig,
  type CharacterVariant,
} from "./appearance/CharacterFactory";
import { makeVariant } from "./appearance/CharacterPalette";
import { NpcAnimator, type NpcClip } from "./animation/NpcAnimator";
import { AnchorRegistry } from "./behavior/AnchorRegistry";
import { NpcBrain } from "./behavior/NpcBrain";
import { createRoleSchedule } from "./behavior/roleSchedules";
import type {
  ActivityAnchorDefinition,
  ActivityKind,
} from "../world/ActivityAnchorDefinition";
import {
  WORLD_ROUTE_ZONE_POINTS,
  WORLD_ZONES,
} from "../world/WorldDefinition";
import {
  computeAvoidanceVelocity,
  type AvoidanceAgent,
} from "../world/navigation/LocalAvoidance";
import type { NavGraph } from "../world/navigation/NavGraph";
import type { Vec3, ZoneId } from "../world/WorldTypes";
import { ZoneTracker } from "../world/zones/ZoneTracker";

export type NpcLod = "near" | "mid" | "far";

export interface CrowdNpcSnapshot {
  id: string;
  role: NpcRole;
  state: string;
  zone: ZoneId;
  lod: NpcLod;
  position: Vec3;
  facingRadians: number;
  pairedWith: string | null;
}

export interface CrowdDebugSnapshot {
  activeZone: ZoneId | null;
  activeCount: number;
  reservationCount: number;
  duplicateReservations: number;
  activePairCount: number;
  nonWalkingCount: number;
  playerYieldCount: number;
  updatesByLod: Record<NpcLod, number>;
}

export interface CrowdTerrain {
  heightAt(x: number, z: number): number;
}

export interface CrowdManagerOptions {
  scene: Scene;
  terrain: CrowdTerrain;
  anchors: readonly ActivityAnchorDefinition[];
  navGraph: NavGraph;
  seed: number;
}

interface CrowdNpc {
  id: string;
  role: NpcRole;
  position: Vec3;
  velocity: Vec3;
  container: Group;
  rig: CharacterRig;
  far: Group;
  brain: NpcBrain;
  avoidanceAgent: AvoidanceAgent;
  lod: NpcLod;
  updateAccumulator: number;
  distanceTraveled: number;
  actionTime: number;
}

const ROLE_ORDER: readonly NpcRole[] = [
  "vendor",
  "buyer",
  "porter",
  "farmer",
  "resident",
  "craft-worker",
  "guard",
  "traveler",
];

const ACTIVITY_KINDS: readonly ActivityKind[] = [
  "sell",
  "browse",
  "unload",
  "craft",
  "rest",
  "watch",
  "fetch-water",
  "converse",
];

const POPULATION_RANGES: Record<ZoneId, readonly [number, number]> = {
  paddies: [0, 3],
  village: [3, 7],
  market: [12, 20],
  "craft-yard": [4, 8],
  gate: [4, 8],
  petirtaan: [0, 4],
  bamboo: [0, 4],
};

const POPULATION_TARGETS: Record<ZoneId, number> = {
  paddies: 2,
  village: 5,
  market: 16,
  "craft-yard": 6,
  gate: 6,
  petirtaan: 2,
  bamboo: 2,
};

const ZONE_ACTIVITY_NODES: Record<ZoneId, string> = {
  paddies: "route-0",
  village: "route-1",
  market: "route-2",
  "craft-yard": "route-3",
  gate: "route-4",
  petirtaan: "route-5",
  bamboo: "route-6",
};

export const NPC_LOD_UPDATE_INTERVALS = {
  near: 1 / 60,
  mid: 1 / 20,
  far: 1 / 6,
} as const satisfies Record<NpcLod, number>;

const farGeometry = {
  torso: new CylinderGeometry(0.2, 0.3, 0.78, 5),
  head: new IcosahedronGeometry(0.18, 0),
  lower: new CylinderGeometry(0.21, 0.32, 0.7, 5),
  load: new CylinderGeometry(0.14, 0.1, 0.72, 5),
  pole: new CylinderGeometry(0.018, 0.024, 1.22, 5),
};
const farMaterialPool = new Map<number, MeshStandardMaterial>();

export class CrowdManager {
  readonly root = new Group();

  private readonly terrain: CrowdTerrain;
  private readonly sourceAnchors: readonly ActivityAnchorDefinition[];
  private readonly navGraph: NavGraph;
  private readonly seed: number;
  private readonly zoneTracker = new ZoneTracker(
    WORLD_ZONES,
    WORLD_ROUTE_ZONE_POINTS,
  );
  private readonly npcs: CrowdNpc[] = [];
  private readonly neighborBuffer: AvoidanceAgent[] = [];
  private readonly yieldedNpcIds = new Set<string>();
  private readonly lastPlayerPosition: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly playerAvoidanceAgent: AvoidanceAgent = {
    id: "player",
    role: "player",
    position: this.lastPlayerPosition,
    velocity: ZERO,
    radius: 0.45,
  };
  private registry = new AnchorRegistry([]);
  private activeZone: ZoneId | null = null;
  private updatesByLod: Record<NpcLod, number> = {
    near: 0,
    mid: 0,
    far: 0,
  };

  constructor(private readonly options: CrowdManagerOptions) {
    this.terrain = options.terrain;
    this.sourceAnchors = options.anchors;
    this.navGraph = options.navGraph;
    this.seed = Number.isSafeInteger(options.seed) ? options.seed : 1365;
    this.root.name = "purposeful-volumetric-crowd";
    options.scene.add(this.root);
  }

  get activeCount(): number {
    return this.npcs.length;
  }

  update(dtSeconds: number, playerPosition: Vec3): void {
    const dt = Math.max(0, Number.isFinite(dtSeconds) ? dtSeconds : 0);
    const zone = this.zoneTracker.zoneAt(playerPosition);
    if (zone !== this.activeZone) {
      this.spawnZone(zone);
    }
    this.lastPlayerPosition.x = playerPosition.x;
    this.lastPlayerPosition.y = playerPosition.y;
    this.lastPlayerPosition.z = playerPosition.z;
    this.updatesByLod = { near: 0, mid: 0, far: 0 };
    this.coordinateConversationPairs(false);

    for (const npc of this.npcs) {
      const playerDistance = planarDistance(npc.position, playerPosition);
      const lod = resolveNpcLod(playerDistance);
      if (lod !== npc.lod) {
        npc.lod = lod;
        applyLodVisibility(npc);
      }
      npc.updateAccumulator += dt;
      const interval = NPC_LOD_UPDATE_INTERVALS[lod];
      if (npc.updateAccumulator + 1e-9 < interval) {
        continue;
      }
      const elapsed = npc.updateAccumulator;
      npc.updateAccumulator = 0;
      this.updatesByLod[lod] += 1;
      this.updateNpc(npc, elapsed, playerPosition);
    }
    this.completeConversationPairs();
  }

  snapshotVisible(): CrowdNpcSnapshot[] {
    return this.npcs
      .filter(
        (npc) => planarDistance(npc.position, this.lastPlayerPosition) <= 96,
      )
      .map((npc) => ({
        id: npc.id,
        role: npc.role,
        state: `${npc.brain.state.type}:${npc.brain.currentAction}`,
        zone: this.activeZone ?? "paddies",
        lod: npc.lod,
        position: {
          x: round(npc.position.x),
          y: round(npc.position.y),
          z: round(npc.position.z),
        },
        facingRadians: round(npc.container.rotation.y),
        pairedWith: npc.brain.pairedWithId,
      }))
      .sort((left, right) => left.id.localeCompare(right.id));
  }

  debugSnapshot(): CrowdDebugSnapshot {
    return {
      activeZone: this.activeZone,
      activeCount: this.npcs.length,
      reservationCount: this.registry.reservationCount,
      duplicateReservations: this.registry.overCapacityCount,
      activePairCount: this.registry.activePairCount,
      nonWalkingCount: this.npcs.filter(
        (npc) => npc.brain.state.type !== "walking",
      ).length,
      playerYieldCount: this.yieldedNpcIds.size,
      updatesByLod: { ...this.updatesByLod },
    };
  }

  dispose(): void {
    this.clearCrowd();
    this.options.scene.remove(this.root);
  }

  private spawnZone(zone: ZoneId): void {
    this.clearCrowd();
    this.activeZone = zone;
    this.yieldedNpcIds.clear();
    const center = zoneCenter(zone);
    const stagingCenter = activityCenter(zone, center);
    const localAnchors = this.sourceAnchors.filter(
      (anchor) => planarDistance(anchor.position, center) <= 62,
    );
    this.registry = new AnchorRegistry([
      ...localAnchors,
      ...createRuntimeAnchors(zone, stagingCenter, this.terrain),
    ]);

    const count = POPULATION_TARGETS[zone];
    const roles = rolesForZone(zone, count);
    for (let index = 0; index < count; index += 1) {
      this.npcs.push(
        this.createNpc(zone, roles[index]!, index, stagingCenter),
      );
    }
    this.coordinateConversationPairs(true);
    for (let index = 0; index < Math.min(8, this.npcs.length); index += 1) {
      const npc = this.npcs[index]!;
      if (npc.brain.reservedAnchorId) {
        continue;
      }
      const primedPosition = npc.brain.primeAtActivity();
      if (primedPosition) {
        placeNpcAt(npc, primedPosition, this.terrain);
      }
    }
    applyInitialSpacing(this.npcs);
  }

  private createNpc(
    zone: ZoneId,
    role: NpcRole,
    index: number,
    center: Vec3,
  ): CrowdNpc {
    const npcSeed = this.seed + hashZone(zone) + index * 97;
    const id = `${zone}-${role}-${String(index + 1).padStart(2, "0")}`;
    const schedule = createRoleSchedule(role, npcSeed);
    const activitySteps = schedule.steps
      .map((step, stepIndex) => ({ step, stepIndex }))
      .filter(({ step }) => step.mode === "activity");
    const activityChoice =
      activitySteps[index % Math.max(1, activitySteps.length)];
    const startAtStep = activityChoice?.stepIndex ?? 0;
    const node = ZONE_ACTIVITY_NODES[zone];
    const brain = new NpcBrain({
      id,
      role,
      seed: npcSeed,
      schedule,
      anchors: this.registry,
      navGraph: this.navGraph,
      startNode: node,
      activityNode: node,
      startAtStep,
    });
    const variant = variantForRole(role, npcSeed);
    const rig = createCharacter(variant);
    rig.root.name = "near-articulated-character";
    const far = createFarCharacter(variant, role);
    const container = new Group();
    container.name = id;
    container.userData.role = role;
    container.userData.npcId = id;
    container.add(rig.root, far);
    this.root.add(container);

    const spawn = spawnPosition(center, index, this.terrain);
    const position = spawn;
    container.position.set(position.x, position.y, position.z);
    const velocity = { x: 0, y: 0, z: 0 };
    const npc = {
      id,
      role,
      position,
      velocity,
      container,
      rig,
      far,
      brain,
      avoidanceAgent: {
        id,
        role,
        position,
        velocity,
        radius: role === "porter" ? 0.5 : 0.32,
      },
      lod: "near",
      updateAccumulator: NPC_LOD_UPDATE_INTERVALS.far,
      distanceTraveled: 0,
      actionTime: seededUnit(npcSeed, 19) * 4,
    } satisfies CrowdNpc;
    applyLodVisibility(npc);
    NpcAnimator.apply(
      rig,
      brain.currentClip,
      npc.actionTime % 1,
      role === "porter" ? 0.82 : 0.95,
    );
    return npc;
  }

  private updateNpc(
    npc: CrowdNpc,
    elapsed: number,
    playerPosition: Vec3,
  ): void {
    const brainUpdate = npc.brain.update(
      elapsed,
      npc.position,
      npc.container.rotation.y,
    );
    this.neighborBuffer.length = 0;
    for (const neighbor of this.npcs) {
      if (
        neighbor !== npc &&
        planarDistance(npc.position, neighbor.position) <= 4.5
      ) {
        this.neighborBuffer.push(neighbor.avoidanceAgent);
      }
    }
    const playerDistance = planarDistance(npc.position, playerPosition);
    if (playerDistance <= 3.2) {
      this.neighborBuffer.push(this.playerAvoidanceAgent);
    }
    const avoidance = computeAvoidanceVelocity(
      npc.avoidanceAgent,
      this.neighborBuffer,
      brainUpdate.desiredVelocity,
    );
    const reacting =
      npc.lod === "near" &&
      npc.brain.state.type === "walking" &&
      playerDistance <= 1.35;
    if (reacting) {
      this.yieldedNpcIds.add(npc.id);
    }

    const oldX = npc.position.x;
    const oldZ = npc.position.z;
    moveNpc(npc, avoidance, elapsed);
    npc.position.y = this.terrain.heightAt(npc.position.x, npc.position.z);
    npc.velocity.x = avoidance.x;
    npc.velocity.y = 0;
    npc.velocity.z = avoidance.z;
    const moved = Math.hypot(npc.position.x - oldX, npc.position.z - oldZ);
    npc.distanceTraveled += moved;
    npc.actionTime += elapsed;
    npc.container.position.set(npc.position.x, npc.position.y, npc.position.z);
    if (brainUpdate.facingRadians !== null) {
      npc.container.rotation.y = brainUpdate.facingRadians;
    } else if (Math.hypot(avoidance.x, avoidance.z) > 0.01) {
      npc.container.rotation.y = Math.atan2(avoidance.x, avoidance.z);
    }

    if (npc.lod !== "far") {
      const clip = reacting
        ? "yield"
        : simplifiedClip(npc, brainUpdate.clip);
      const locomotion =
        clip === "walk" || clip === "carry";
      const phase = locomotion
        ? NpcAnimator.phaseFromDistance(npc.distanceTraveled)
        : (npc.actionTime * 0.42) % 1;
      NpcAnimator.apply(
        npc.rig,
        clip,
        phase,
        Math.hypot(avoidance.x, avoidance.z),
      );
    } else {
      npc.far.rotation.z = Math.sin(npc.actionTime * 1.7) * 0.018;
    }
  }

  private clearCrowd(): void {
    for (const npc of this.npcs) {
      npc.brain.dispose();
      this.root.remove(npc.container);
    }
    this.npcs.length = 0;
    this.registry.releaseUnusedBy(new Set());
  }

  private coordinateConversationPairs(primeAtAnchor: boolean): void {
    const candidates = this.npcs
      .filter((npc) => npc.brain.isWaitingForPair)
      .sort((left, right) => left.id.localeCompare(right.id));
    const paired = new Set<string>();

    for (let firstIndex = 0; firstIndex < candidates.length; firstIndex += 1) {
      const first = candidates[firstIndex]!;
      if (paired.has(first.id)) continue;
      for (
        let secondIndex = firstIndex + 1;
        secondIndex < candidates.length;
        secondIndex += 1
      ) {
        const second = candidates[secondIndex]!;
        if (paired.has(second.id)) continue;
        const reservation = this.findPairReservation(first, second);
        if (!reservation) continue;
        const [firstAnchor, secondAnchor] = reservation;
        if (
          !this.registry.reservePair(
            { anchorId: firstAnchor.id, npcId: first.id },
            { anchorId: secondAnchor.id, npcId: second.id },
          )
        ) {
          continue;
        }
        const duration = sharedPairDuration(firstAnchor, secondAnchor);
        const firstTarget = first.brain.acceptPairedReservation(
          first.position,
          duration,
          primeAtAnchor,
        );
        const secondTarget = second.brain.acceptPairedReservation(
          second.position,
          duration,
          primeAtAnchor,
        );
        if (!firstTarget || !secondTarget) {
          this.registry.releaseAll(first.id);
          first.brain.interrupt();
          second.brain.interrupt();
          continue;
        }
        if (primeAtAnchor) {
          placeNpcAt(first, firstTarget, this.terrain);
          placeNpcAt(second, secondTarget, this.terrain);
        }
        paired.add(first.id);
        paired.add(second.id);
        break;
      }
    }
  }

  private findPairReservation(
    first: CrowdNpc,
    second: CrowdNpc,
  ): readonly [ActivityAnchorDefinition, ActivityAnchorDefinition] | null {
    const firstAnchors = this.registry
      .compatible(first.role, ["converse"])
      .map((anchor) => anchor.definition)
      .filter(
        (anchor) =>
          anchor.pairGroup !== undefined &&
          this.registry.occupants(anchor.id).length < anchor.capacity,
      );
    const secondAnchors = this.registry
      .compatible(second.role, ["converse"])
      .map((anchor) => anchor.definition)
      .filter(
        (anchor) =>
          anchor.pairGroup !== undefined &&
          this.registry.occupants(anchor.id).length < anchor.capacity,
      );
    for (const firstAnchor of firstAnchors) {
      for (const secondAnchor of secondAnchors) {
        if (
          firstAnchor.id !== secondAnchor.id &&
          firstAnchor.pairGroup === secondAnchor.pairGroup
        ) {
          return [firstAnchor, secondAnchor];
        }
      }
    }
    return null;
  }

  private completeConversationPairs(): void {
    const byId = new Map(this.npcs.map((npc) => [npc.id, npc]));
    for (const first of [...this.npcs].sort((left, right) =>
      left.id.localeCompare(right.id),
    )) {
      const partnerId = first.brain.pairedWithId;
      if (!partnerId || first.id.localeCompare(partnerId) >= 0) continue;
      const second = byId.get(partnerId);
      if (
        !second ||
        !first.brain.isPairedActivityComplete ||
        !second.brain.isPairedActivityComplete
      ) {
        continue;
      }
      this.registry.releaseAll(first.id);
      first.brain.finishPairedActivity(first.position);
      second.brain.finishPairedActivity(second.position);
    }
  }
}

export function populationRangeForZone(
  zone: ZoneId,
): readonly [number, number] {
  return POPULATION_RANGES[zone];
}

export function resolveNpcLod(distanceMeters: number): NpcLod {
  const distance = Math.max(
    0,
    Number.isFinite(distanceMeters) ? distanceMeters : Number.POSITIVE_INFINITY,
  );
  if (distance <= 18) return "near";
  if (distance <= 45) return "mid";
  return "far";
}

function rolesForZone(zone: ZoneId, count: number): readonly NpcRole[] {
  const available =
    zone === "paddies"
      ? (["farmer", "traveler"] as const)
      : zone === "village"
        ? (["resident", "farmer", "traveler", "buyer", "vendor"] as const)
        : zone === "craft-yard"
          ? (["craft-worker", "porter", "guard", "resident"] as const)
          : zone === "gate"
            ? (["guard", "traveler", "porter", "resident"] as const)
            : zone === "petirtaan"
              ? (["resident", "traveler"] as const)
              : zone === "bamboo"
                ? (["traveler", "farmer"] as const)
                : ROLE_ORDER;
  return Array.from({ length: count }, (_, index) =>
    zone === "market"
      ? ROLE_ORDER[index % ROLE_ORDER.length]!
      : available[index % available.length]!,
  );
}

function createRuntimeAnchors(
  zone: ZoneId,
  center: Vec3,
  terrain: CrowdTerrain,
): readonly ActivityAnchorDefinition[] {
  const anchors: ActivityAnchorDefinition[] = [];
  for (let index = 0; index < 24; index += 1) {
    const kind = ACTIVITY_KINDS[index % ACTIVITY_KINDS.length]!;
    const ring = Math.floor(index / 8);
    const angle =
      (index % 8) * (Math.PI / 4) + ring * 0.19 + seededUnit(hashZone(zone), index);
    const radius = 5.4 + ring * 4.2;
    const pairedConversation = kind === "converse" && ring < 2;
    const x = pairedConversation
      ? center.x + 4.5 + (ring === 0 ? -0.8 : 0.8)
      : center.x + Math.cos(angle) * radius;
    const z = pairedConversation
      ? center.z + 4
      : center.z + Math.sin(angle) * radius;
    anchors.push({
      id: `${zone}-routine-${kind}-${ring + 1}`,
      kind,
      position: { x, y: terrain.heightAt(x, z), z },
      facingRadians: pairedConversation
        ? ring === 0
          ? Math.PI / 2
          : -Math.PI / 2
        : Math.atan2(center.x - x, center.z - z),
      capacity: 1,
      allowedRoles: ROLE_ORDER,
      durationSeconds: zone === "market" ? [30, 42] : [8, 20],
      pairGroup: pairedConversation ? `${zone}-conversation-1` : undefined,
    });
  }
  return anchors;
}

function variantForRole(role: NpcRole, seed: number): CharacterVariant {
  const base = makeVariant(seed);
  const accessory: CharacterVariant["accessory"] =
    role === "porter"
      ? "pole-load"
      : role === "farmer" || role === "buyer" || role === "vendor"
        ? "basket"
        : role === "resident"
          ? "vessel"
          : role === "craft-worker"
            ? "tool"
            : base.accessory === "pole-load"
              ? "none"
              : base.accessory;
  return { ...base, accessory };
}

function createFarCharacter(
  variant: CharacterVariant,
  role: NpcRole,
): Group {
  const root = new Group();
  root.name = "far-volumetric-character";
  const skin = farMaterial(variant.skin);
  const cloth = farMaterial(variant.upperCloth);
  const wrapped = farMaterial(variant.wrappedCloth);
  const lower = new Mesh(farGeometry.lower, wrapped);
  lower.name = "far-volumetric-lower-body";
  lower.position.y = 0.46;
  root.add(lower);
  const torso = new Mesh(farGeometry.torso, cloth);
  torso.name = "far-volumetric-torso";
  torso.position.y = 1.05;
  root.add(torso);
  const head = new Mesh(farGeometry.head, skin);
  head.name = "far-volumetric-head";
  head.position.y = 1.58;
  root.add(head);
  root.scale.setScalar(variant.height / 1.68);
  if (role === "porter") {
    const pole = new Mesh(farGeometry.pole, farMaterial(0x5e3d26));
    pole.name = "far-porter-pole";
    pole.rotation.z = Math.PI / 2;
    pole.position.set(0, 1.35, 0);
    root.add(pole);
    for (const side of [-1, 1]) {
      const load = new Mesh(farGeometry.load, farMaterial(0x9a7442));
      load.name = "far-porter-load";
      load.position.set(side * 0.48, 1.08, 0);
      root.add(load);
    }
  }
  return root;
}

function farMaterial(color: number): MeshStandardMaterial {
  let material = farMaterialPool.get(color);
  if (!material) {
    material = new MeshStandardMaterial({
      color,
      roughness: 0.96,
      flatShading: true,
    });
    farMaterialPool.set(color, material);
  }
  return material;
}

function spawnPosition(
  center: Vec3,
  index: number,
  terrain: CrowdTerrain,
): Vec3 {
  const column = index % 5;
  const row = Math.floor(index / 5);
  const x = center.x - 8 + column * 3.4 + (row % 2) * 0.7;
  const z = center.z + 10 - row * 4.2;
  return { x, y: terrain.heightAt(x, z), z };
}

function placeNpcAt(
  npc: CrowdNpc,
  target: Vec3,
  terrain: CrowdTerrain,
): void {
  npc.position.x = target.x;
  npc.position.y = terrain.heightAt(target.x, target.z);
  npc.position.z = target.z;
  npc.container.position.set(npc.position.x, npc.position.y, npc.position.z);
}

function sharedPairDuration(
  first: ActivityAnchorDefinition,
  second: ActivityAnchorDefinition,
): number {
  const minimum = Math.max(
    first.durationSeconds?.[0] ?? 0,
    second.durationSeconds?.[0] ?? 0,
  );
  const maximum = Math.min(
    first.durationSeconds?.[1] ?? minimum,
    second.durationSeconds?.[1] ?? minimum,
  );
  return maximum >= minimum ? minimum : Math.min(
    first.durationSeconds?.[1] ?? minimum,
    second.durationSeconds?.[1] ?? minimum,
  );
}

function applyInitialSpacing(npcs: readonly CrowdNpc[]): void {
  const anchorSlots = new Map<string, number>();
  for (const npc of npcs) {
    const anchorId = npc.brain.reservedAnchorId;
    if (!anchorId) continue;
    const slot = anchorSlots.get(anchorId) ?? 0;
    anchorSlots.set(anchorId, slot + 1);
    if (slot > 0) {
      npc.position.x += slot % 2 === 0 ? 0.7 : -0.7;
      npc.position.z += Math.floor((slot + 1) / 2) * 0.55;
      npc.container.position.set(
        npc.position.x,
        npc.position.y,
        npc.position.z,
      );
    }
  }
}

function applyLodVisibility(npc: CrowdNpc): void {
  const far = npc.lod === "far";
  npc.rig.root.visible = !far;
  npc.far.visible = far;
}

function simplifiedClip(npc: CrowdNpc, requested: NpcClip): NpcClip {
  if (npc.lod === "near") {
    return requested;
  }
  if (npc.brain.state.type !== "walking") {
    return "idle";
  }
  return npc.role === "porter" ? "carry" : "walk";
}

function moveNpc(npc: CrowdNpc, velocity: Vec3, dt: number): void {
  const distance = Math.hypot(velocity.x, velocity.z) * dt;
  const target = npc.brain.targetPosition;
  if (target && distance >= planarDistance(npc.position, target)) {
    npc.position.x = target.x;
    npc.position.z = target.z;
    return;
  }
  npc.position.x += velocity.x * dt;
  npc.position.z += velocity.z * dt;
}

function zoneCenter(zone: ZoneId): Vec3 {
  const definition = WORLD_ZONES.find((candidate) => candidate.id === zone)!;
  return {
    x: (definition.minX + definition.maxX) * 0.5,
    y: 0,
    z: (definition.minZ + definition.maxZ) * 0.5,
  };
}

function activityCenter(zone: ZoneId, fallback: Vec3): Vec3 {
  if (zone === "market") {
    return { x: 116, y: 0, z: -242 };
  }
  return fallback;
}

function hashZone(zone: ZoneId): number {
  let hash = 0;
  for (const character of zone) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x45d9f3b);
  }
  return hash;
}

function seededUnit(seed: number, salt: number): number {
  let value = Math.imul(seed | 0, 0x9e3779b1) ^ salt;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  return ((value ^ (value >>> 15)) >>> 0) / 4_294_967_296;
}

function planarDistance(left: Vec3, right: Vec3): number {
  return Math.hypot(right.x - left.x, right.z - left.z);
}

function round(value: number): number {
  return Number(value.toFixed(6));
}

const ZERO = { x: 0, y: 0, z: 0 } as const;
