import {
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  DynamicDrawUsage,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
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
import {
  QUALITY_PRESETS,
} from "../engine/quality/QualityController";
import type { QualityPreset } from "../engine/settings/GameSettings";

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
  populationOverride?: {
    zone: ZoneId;
    count: number;
  };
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
  variant: CharacterVariant;
  renderClip: NpcClip;
  renderPhase: number;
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
  private readonly qualityBatch = new CrowdQualityBatch();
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
  private quality: QualityPreset = "high";

  constructor(private readonly options: CrowdManagerOptions) {
    this.terrain = options.terrain;
    this.sourceAnchors = options.anchors;
    this.navGraph = options.navGraph;
    this.seed = Number.isSafeInteger(options.seed) ? options.seed : 1365;
    this.root.name = "purposeful-volumetric-crowd";
    this.root.add(this.qualityBatch.root);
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
      const profile = QUALITY_PRESETS[this.quality];
      const lod = resolveNpcLod(playerDistance, {
        near: profile.npcNear,
        mid: profile.npcMid,
      });
      if (lod !== npc.lod) {
        npc.lod = lod;
        applyLodVisibility(npc, this.quality);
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
    this.qualityBatch.update(this.npcs);
  }

  applyQuality(preset: QualityPreset): void {
    this.quality = preset;
    this.qualityBatch.root.visible = preset !== "high";
    for (const npc of this.npcs) {
      applyLodVisibility(npc, preset);
    }
    this.qualityBatch.update(this.npcs);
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

    const count = populationCountForZone(
      zone,
      this.options.populationOverride,
    );
    const roles = rolesForZone(zone, count);
    for (let index = 0; index < count; index += 1) {
      this.npcs.push(
        this.createNpc(zone, roles[index]!, index, stagingCenter),
      );
    }
    this.qualityBatch.setPopulation(this.npcs);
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
      variant,
      renderClip: brain.currentClip,
      renderPhase: 0,
    } satisfies CrowdNpc;
    applyLodVisibility(npc, this.quality);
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
      npc.renderClip = clip;
      npc.renderPhase = phase;
      NpcAnimator.apply(
        npc.rig,
        clip,
        phase,
        Math.hypot(avoidance.x, avoidance.z),
      );
    } else {
      npc.renderClip = npc.role === "porter" ? "carry" : "walk";
      npc.renderPhase = NpcAnimator.phaseFromDistance(npc.distanceTraveled);
      npc.far.rotation.z = Math.sin(npc.actionTime * 1.7) * 0.018;
    }
  }

  private clearCrowd(): void {
    for (const npc of this.npcs) {
      npc.brain.dispose();
      this.root.remove(npc.container);
    }
    this.npcs.length = 0;
    this.qualityBatch.setPopulation(this.npcs);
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

function populationCountForZone(
  zone: ZoneId,
  override: CrowdManagerOptions["populationOverride"],
): number {
  if (
    override?.zone !== zone ||
    !Number.isSafeInteger(override.count)
  ) {
    return POPULATION_TARGETS[zone];
  }
  const [minimum, maximum] = POPULATION_RANGES[zone];
  return Math.min(maximum, Math.max(minimum, override.count));
}

const QUALITY_BATCH_CAPACITY = 20;
const qualityBatchGeometry = {
  lower: new CylinderGeometry(0.24, 0.32, 0.7, 6),
  torso: new CylinderGeometry(0.21, 0.27, 0.54, 6),
  head: new DodecahedronGeometry(0.19, 0),
  limb: new CylinderGeometry(0.055, 0.075, 0.48, 5),
  pole: new CylinderGeometry(0.018, 0.024, 1.3, 5),
  load: new CylinderGeometry(0.13, 0.1, 0.24, 5),
  accessory: new DodecahedronGeometry(0.16, 0),
};
const qualityBatchMaterial = new MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.94,
  metalness: 0,
  flatShading: true,
});
class CrowdQualityBatch {
  readonly root = new Group();

  private readonly lowers = batchMesh(
    "batched-lower-bodies",
    qualityBatchGeometry.lower,
    QUALITY_BATCH_CAPACITY,
  );
  private readonly torsos = batchMesh(
    "batched-torsos",
    qualityBatchGeometry.torso,
    QUALITY_BATCH_CAPACITY,
  );
  private readonly heads = batchMesh(
    "batched-heads",
    qualityBatchGeometry.head,
    QUALITY_BATCH_CAPACITY,
  );
  private readonly arms = batchMesh(
    "batched-arms",
    qualityBatchGeometry.limb,
    QUALITY_BATCH_CAPACITY * 2,
  );
  private readonly legs = batchMesh(
    "batched-legs",
    qualityBatchGeometry.limb,
    QUALITY_BATCH_CAPACITY * 2,
  );
  private readonly poles = batchMesh(
    "batched-porter-poles",
    qualityBatchGeometry.pole,
    QUALITY_BATCH_CAPACITY,
  );
  private readonly loads = batchMesh(
    "batched-porter-loads",
    qualityBatchGeometry.load,
    QUALITY_BATCH_CAPACITY * 2,
  );
  private readonly accessories = batchMesh(
    "batched-accessories",
    qualityBatchGeometry.accessory,
    QUALITY_BATCH_CAPACITY,
  );
  private readonly rootMatrix = new Matrix4();
  private readonly localMatrix = new Matrix4();
  private readonly rotationMatrix = new Matrix4();
  private readonly scaleMatrix = new Matrix4();
  private readonly resultMatrix = new Matrix4();
  private readonly color = new Color();

  constructor() {
    this.root.name = "quality-crowd-batch";
    this.root.visible = false;
    this.root.add(
      this.lowers,
      this.torsos,
      this.heads,
      this.arms,
      this.legs,
      this.poles,
      this.loads,
      this.accessories,
    );
  }

  setPopulation(npcs: readonly CrowdNpc[]): void {
    const count = Math.min(QUALITY_BATCH_CAPACITY, npcs.length);
    this.lowers.count = count;
    this.torsos.count = count;
    this.heads.count = count;
    this.arms.count = count * 2;
    this.legs.count = count * 2;

    let porterCount = 0;
    let accessoryCount = 0;
    for (let index = 0; index < count; index += 1) {
      const npc = npcs[index]!;
      const skin = npc.variant.skin;
      this.setColor(
        this.lowers,
        index,
        npc.variant.wrappedCloth,
      );
      this.setColor(
        this.torsos,
        index,
        npc.variant.upperCloth,
      );
      this.setColor(this.heads, index, skin);
      this.setColor(this.arms, index * 2, skin);
      this.setColor(this.arms, index * 2 + 1, skin);
      this.setColor(this.legs, index * 2, skin);
      this.setColor(this.legs, index * 2 + 1, skin);
      if (npc.variant.accessory === "pole-load") {
        this.setColor(this.poles, porterCount, 0x5e3d26);
        this.setColor(this.loads, porterCount * 2, 0x9a7442);
        this.setColor(this.loads, porterCount * 2 + 1, 0x9a7442);
        porterCount += 1;
      } else if (npc.variant.accessory !== "none") {
        this.setColor(
          this.accessories,
          accessoryCount,
          accessoryColor(npc.variant.accessory),
        );
        accessoryCount += 1;
      }
    }
    this.poles.count = porterCount;
    this.loads.count = porterCount * 2;
    this.accessories.count = accessoryCount;
    for (const mesh of this.meshes()) {
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    this.update(npcs);
  }

  update(npcs: readonly CrowdNpc[]): void {
    const count = Math.min(QUALITY_BATCH_CAPACITY, npcs.length);
    let porterIndex = 0;
    let accessoryIndex = 0;
    for (let index = 0; index < count; index += 1) {
      const npc = npcs[index]!;
      const heightScale = npc.variant.height / 1.68;
      const phaseAngle = npc.renderPhase * Math.PI * 2;
      let hipsOffset = 0;
      let torsoPitch = 0;
      let torsoRoll = 0;
      let armSwing = 0;
      let legSwing = 0;

      switch (npc.renderClip) {
        case "walk":
          legSwing = Math.cos(phaseAngle) * 0.52;
          armSwing = -legSwing * 0.72;
          hipsOffset = Math.abs(Math.sin(phaseAngle)) * 0.018;
          break;
        case "carry":
          legSwing = Math.cos(phaseAngle) * 0.3;
          armSwing = -0.18;
          torsoRoll = Math.sin(phaseAngle) * 0.025;
          break;
        case "browse":
          torsoPitch = 0.08;
          armSwing = -0.34;
          break;
        case "arrange":
        case "craft":
          torsoPitch = 0.12;
          armSwing = -0.56 + Math.cos(phaseAngle) * 0.12;
          break;
        case "unload":
          torsoPitch = 0.4;
          armSwing = -0.7;
          break;
        case "talk":
          armSwing = -0.42 + Math.sin(phaseAngle) * 0.1;
          break;
        case "sit":
          hipsOffset = -0.3;
          legSwing = -1.05;
          break;
        case "stand": {
          const phase = Math.min(1, Math.max(0, npc.renderPhase));
          const rise = phase * phase * (3 - 2 * phase);
          hipsOffset = -0.3 * (1 - rise);
          legSwing = -1.05 * (1 - rise);
          break;
        }
        case "yield":
          hipsOffset = -0.025;
          torsoRoll = Math.sin(phaseAngle) * 0.025;
          break;
        default:
          hipsOffset = Math.sin(phaseAngle) * 0.012;
      }

      this.writePart(
        this.lowers,
        index,
        npc,
        0,
        0.46 + hipsOffset,
        0,
        heightScale,
        heightScale,
        heightScale,
      );
      this.writePart(
        this.torsos,
        index,
        npc,
        0,
        1.08 + hipsOffset,
        0,
        npc.variant.shoulderScale * heightScale,
        heightScale,
        heightScale,
        torsoPitch,
        torsoRoll,
      );
      this.writePart(
        this.heads,
        index,
        npc,
        0,
        1.57 + hipsOffset,
        0,
        heightScale,
        heightScale,
        heightScale,
      );

      for (const side of [-1, 1]) {
        const armIndex = index * 2 + (side > 0 ? 1 : 0);
        const armAngle =
          npc.renderClip === "yield" ? 0 : armSwing * side;
        this.writePart(
          this.arms,
          armIndex,
          npc,
          side * 0.27 * npc.variant.shoulderScale,
          1.17 + hipsOffset - Math.cos(armAngle) * 0.2,
          -Math.sin(armAngle) * 0.2,
          heightScale,
          heightScale,
          heightScale,
          armAngle,
          npc.renderClip === "yield" ? side * 0.14 : 0,
        );
        const legAngle = legSwing * side;
        this.writePart(
          this.legs,
          armIndex,
          npc,
          side * 0.12,
          0.59 + hipsOffset - Math.cos(legAngle) * 0.2,
          -Math.sin(legAngle) * 0.2,
          heightScale,
          heightScale,
          heightScale,
          legAngle,
          npc.renderClip === "yield" ? side * 0.1 : 0,
        );
      }

      if (npc.variant.accessory === "pole-load") {
        this.writePart(
          this.poles,
          porterIndex,
          npc,
          0,
          1.37 + hipsOffset,
          0,
          heightScale,
          heightScale,
          heightScale,
          0,
          Math.PI / 2,
        );
        for (const side of [-1, 1]) {
          this.writePart(
            this.loads,
            porterIndex * 2 + (side > 0 ? 1 : 0),
            npc,
            side * 0.5,
            1.13 + hipsOffset,
            0,
            heightScale,
            heightScale,
            heightScale,
          );
        }
        porterIndex += 1;
      } else if (npc.variant.accessory !== "none") {
        const leftHand = npc.variant.accessory === "vessel";
        this.writePart(
          this.accessories,
          accessoryIndex,
          npc,
          leftHand ? -0.31 : 0.31,
          0.9 + hipsOffset,
          0.02,
          heightScale,
          npc.variant.accessory === "tool" ? heightScale * 1.8 : heightScale,
          heightScale,
          npc.variant.accessory === "tool" ? -0.2 : 0,
        );
        accessoryIndex += 1;
      }
    }
    for (const mesh of this.meshes()) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }

  private writePart(
    mesh: InstancedMesh,
    index: number,
    npc: CrowdNpc,
    x: number,
    y: number,
    z: number,
    scaleX: number,
    scaleY: number,
    scaleZ: number,
    rotationX = 0,
    rotationZ = 0,
  ): void {
    this.rootMatrix.makeRotationY(npc.container.rotation.y);
    this.rootMatrix.setPosition(
      npc.position.x,
      npc.position.y,
      npc.position.z,
    );
    this.localMatrix.makeTranslation(x, y, z);
    if (rotationX !== 0) {
      this.rotationMatrix.makeRotationX(rotationX);
      this.localMatrix.multiply(this.rotationMatrix);
    }
    if (rotationZ !== 0) {
      this.rotationMatrix.makeRotationZ(rotationZ);
      this.localMatrix.multiply(this.rotationMatrix);
    }
    this.scaleMatrix.makeScale(scaleX, scaleY, scaleZ);
    this.localMatrix.multiply(this.scaleMatrix);
    this.resultMatrix.multiplyMatrices(this.rootMatrix, this.localMatrix);
    mesh.setMatrixAt(index, this.resultMatrix);
  }

  private setColor(mesh: InstancedMesh, index: number, color: number): void {
    this.color.setHex(color);
    mesh.setColorAt(index, this.color);
  }

  private meshes(): readonly InstancedMesh[] {
    return [
      this.lowers,
      this.torsos,
      this.heads,
      this.arms,
      this.legs,
      this.poles,
      this.loads,
      this.accessories,
    ];
  }
}

function batchMesh(
  name: string,
  geometry: CylinderGeometry | DodecahedronGeometry,
  capacity: number,
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, qualityBatchMaterial, capacity);
  mesh.name = name;
  mesh.count = 0;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function accessoryColor(
  accessory: Exclude<CharacterVariant["accessory"], "none" | "pole-load">,
): number {
  if (accessory === "vessel") return 0xa5543b;
  if (accessory === "tool") return 0x5e3d26;
  return 0x9a7442;
}

export function populationRangeForZone(
  zone: ZoneId,
): readonly [number, number] {
  return POPULATION_RANGES[zone];
}

export function resolveNpcLod(
  distanceMeters: number,
  thresholds: { near: number; mid: number } = { near: 18, mid: 45 },
): NpcLod {
  const distance = Math.max(
    0,
    Number.isFinite(distanceMeters) ? distanceMeters : Number.POSITIVE_INFINITY,
  );
  const near = Math.max(0, thresholds.near);
  const mid = Math.max(near, thresholds.mid);
  if (distance <= near) return "near";
  if (distance <= mid) return "mid";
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

function applyLodVisibility(
  npc: CrowdNpc,
  quality: QualityPreset,
): void {
  if (quality !== "high") {
    npc.rig.root.visible = false;
    npc.far.visible = false;
    return;
  }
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
