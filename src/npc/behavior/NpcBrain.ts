import type { NpcClip } from "../animation/NpcAnimator";
import type { NpcRole } from "../NpcRole";
import type { NavGraph } from "../../world/navigation/NavGraph";
import type { Vec3 } from "../../world/WorldTypes";
import type { AnchorRegistry } from "./AnchorRegistry";
import type { NpcSchedule, NpcScheduleStep } from "./NpcSchedule";

export type NpcState =
  | { type: "entering"; targetNode: string }
  | { type: "walking"; path: readonly Vec3[]; waypoint: number }
  | { type: "aligning"; anchorId: string }
  | {
      type: "acting";
      anchorId: string;
      clip: NpcClip;
      remaining: number;
    }
  | { type: "waiting"; remaining: number }
  | { type: "leaving"; targetNode: string };

export interface NpcBrainOptions {
  id: string;
  role: NpcRole;
  seed: number;
  schedule: NpcSchedule;
  anchors: AnchorRegistry;
  navGraph: NavGraph;
  startNode: string;
  activityNode: string;
  startAtStep?: number;
  speed?: number;
}

export interface NpcBrainUpdate {
  readonly desiredVelocity: Vec3;
  readonly clip: NpcClip;
  readonly facingRadians: number | null;
}

const ZERO_VELOCITY = { x: 0, y: 0, z: 0 } as const;
const ARRIVAL_DISTANCE = 0.16;
const ALIGNMENT_TOLERANCE = 0.035;
const ALIGNMENT_TURN_RATE = Math.PI;

export class NpcBrain {
  readonly id: string;
  readonly role: NpcRole;
  state: NpcState;

  private schedule: NpcSchedule;
  private scheduleIndex: number;
  private reservedAnchor: string | null = null;
  private readonly usedAnchors = new Set<string>();
  private readonly speed: number;
  private pairedPartner: string | null = null;
  private pairedDuration: number | null = null;

  constructor(private readonly options: NpcBrainOptions) {
    this.id = options.id;
    this.role = options.role;
    this.schedule = options.schedule;
    this.scheduleIndex = normalizeIndex(
      options.startAtStep ?? 0,
      this.schedule.steps.length,
    );
    this.speed = options.speed ?? roleSpeed(options.role);
    this.state = {
      type: "entering",
      targetNode: options.activityNode,
    };
  }

  get currentAction(): string {
    return this.currentStep.action;
  }

  get currentStepIndex(): number {
    return this.scheduleIndex;
  }

  get currentClip(): NpcClip {
    if (this.state.type === "acting") {
      return this.state.clip;
    }
    if (this.state.type === "walking") {
      return this.currentStep.clip === "carry" ? "carry" : "walk";
    }
    return this.currentStep.clip === "walk" ? "idle" : this.currentStep.clip;
  }

  get reservedAnchorId(): string | null {
    return this.reservedAnchor;
  }

  get pairedWithId(): string | null {
    return this.pairedPartner;
  }

  get isWaitingForPair(): boolean {
    return (
      this.currentStep.mode === "activity" &&
      this.currentStep.anchorKinds.includes("converse") &&
      this.reservedAnchor === null &&
      (this.state.type === "entering" || this.state.type === "waiting")
    );
  }

  get isPairedActivityComplete(): boolean {
    return (
      this.pairedPartner !== null &&
      this.state.type === "acting" &&
      this.state.remaining <= 0
    );
  }

  get targetPosition(): Vec3 | null {
    if (this.state.type === "walking") {
      return this.state.path[this.state.waypoint] ?? null;
    }
    if (
      this.state.type === "aligning" ||
      this.state.type === "acting"
    ) {
      return this.options.anchors.definition(this.state.anchorId)?.position ?? null;
    }
    return null;
  }

  update(
    dtSeconds: number,
    position: Vec3,
    facingRadians = 0,
  ): NpcBrainUpdate {
    const dt = Math.max(0, Number.isFinite(dtSeconds) ? dtSeconds : 0);
    if (
      this.pairedPartner &&
      this.options.anchors.pairFor(this.id) === null
    ) {
      this.reservedAnchor = null;
      this.pairedPartner = null;
      this.pairedDuration = null;
      this.state = {
        type: "waiting",
        remaining: waitDuration(this.options.seed + this.scheduleIndex),
      };
      return {
        desiredVelocity: ZERO_VELOCITY,
        clip: this.currentClip,
        facingRadians: null,
      };
    }

    let requestedFacing: number | null = null;
    switch (this.state.type) {
      case "entering":
      case "leaving":
        this.planCurrentStep(position);
        break;
      case "waiting":
        this.state.remaining -= dt;
        if (this.state.remaining <= 0) {
          this.planCurrentStep(position);
        }
        break;
      case "walking":
        this.advanceWaypoint(position);
        break;
      case "aligning": {
        const anchorId = this.state.anchorId;
        const targetFacing =
          this.options.anchors.definition(anchorId)?.facingRadians ??
          facingRadians;
        const difference = shortestAngle(facingRadians, targetFacing);
        if (Math.abs(difference) <= ALIGNMENT_TOLERANCE) {
          requestedFacing = normalizeAngle(targetFacing);
          this.state = {
            type: "acting",
            anchorId,
            clip: this.currentStep.clip,
            remaining:
              this.pairedDuration ?? this.activityDuration(anchorId),
          };
        } else {
          const turn = clamp(
            difference,
            -ALIGNMENT_TURN_RATE * dt,
            ALIGNMENT_TURN_RATE * dt,
          );
          requestedFacing = normalizeAngle(facingRadians + turn);
        }
        break;
      }
      case "acting": {
        requestedFacing =
          this.options.anchors.definition(this.state.anchorId)?.facingRadians ??
          facingRadians;
        this.state.remaining -= dt;
        if (this.state.remaining <= 0) {
          this.state.remaining = 0;
          if (!this.pairedPartner) {
            this.completeCurrentStep(position);
          }
        }
        break;
      }
    }

    return {
      desiredVelocity: this.desiredVelocity(position),
      clip: this.currentClip,
      facingRadians: requestedFacing,
    };
  }

  primeAtActivity(): Vec3 | null {
    const step = this.currentStep;
    if (step.mode !== "activity") {
      return null;
    }
    const anchor = this.selectAndReserveAnchor(step);
    if (!anchor) {
      return null;
    }
    this.state = { type: "aligning", anchorId: anchor };
    return this.options.anchors.definition(anchor)?.position ?? null;
  }

  acceptPairedReservation(
    position: Vec3,
    durationSeconds: number,
    primeAtAnchor: boolean,
  ): Vec3 | null {
    const pair = this.options.anchors.pairFor(this.id);
    if (!pair || !this.isWaitingForPair) {
      return null;
    }
    const target = this.options.anchors.definition(pair.anchorId)?.position;
    if (!target) {
      return null;
    }
    this.reservedAnchor = pair.anchorId;
    this.pairedPartner = pair.partnerNpcId;
    this.pairedDuration = Math.max(0, durationSeconds);
    this.usedAnchors.add(pair.anchorId);
    if (primeAtAnchor) {
      this.state = { type: "aligning", anchorId: pair.anchorId };
    } else {
      this.planPathToAnchor(position, pair.anchorId);
    }
    return target;
  }

  finishPairedActivity(position: Vec3): void {
    if (!this.pairedPartner || !this.isPairedActivityComplete) {
      return;
    }
    this.reservedAnchor = null;
    this.pairedPartner = null;
    this.pairedDuration = null;
    this.completeCurrentStep(position);
  }

  interrupt(): void {
    this.releaseReservation();
    this.state = { type: "waiting", remaining: waitDuration(this.options.seed) };
  }

  setSchedule(schedule: NpcSchedule): void {
    this.releaseReservation();
    this.schedule = schedule;
    this.scheduleIndex = 0;
    this.usedAnchors.clear();
    this.state = {
      type: "entering",
      targetNode: this.options.activityNode,
    };
  }

  dispose(): void {
    this.releaseReservation();
  }

  private get currentStep(): NpcScheduleStep {
    return this.schedule.steps[this.scheduleIndex]!;
  }

  private planCurrentStep(position: Vec3): void {
    const step = this.currentStep;
    if (step.mode === "activity") {
      const anchorId = this.selectAndReserveAnchor(step);
      if (!anchorId) {
        this.state = {
          type: "waiting",
          remaining: waitDuration(this.options.seed + this.scheduleIndex),
        };
        return;
      }
      this.planPathToAnchor(position, anchorId);
      return;
    }

    const forward = step.mode !== "leave";
    const path = this.options.navGraph.findPath(
      forward ? this.options.startNode : this.options.activityNode,
      forward ? this.options.activityNode : this.options.startNode,
    );
    this.state = {
      type: "walking",
      path: mergePath(position, path),
      waypoint: 1,
    };
  }

  private selectAndReserveAnchor(step: NpcScheduleStep): string | null {
    const compatible = this.options.anchors.compatible(
      this.role,
      step.anchorKinds,
    );
    const singleAnchors = compatible.filter(
      (anchor) => anchor.definition.pairGroup === undefined,
    );
    const fresh = singleAnchors.filter(
      (anchor) => !this.usedAnchors.has(anchor.definition.id),
    );
    const candidates = fresh.length > 0 ? fresh : singleAnchors;
    for (const anchor of candidates) {
      if (this.options.anchors.reserve(anchor.definition.id, this.id)) {
        this.reservedAnchor = anchor.definition.id;
        this.usedAnchors.add(anchor.definition.id);
        return anchor.definition.id;
      }
    }
    return null;
  }

  private planPathToAnchor(position: Vec3, anchorId: string): void {
    const target = this.options.anchors.definition(anchorId)!.position;
    const graphPath = this.options.navGraph.findPath(
      this.options.startNode,
      this.options.activityNode,
    );
    this.state = {
      type: "walking",
      path: mergePath(position, graphPath, target),
      waypoint: 1,
    };
  }

  private advanceWaypoint(position: Vec3): void {
    if (this.state.type !== "walking") {
      return;
    }
    const target = this.state.path[this.state.waypoint];
    if (!target || planarDistance(position, target) <= ARRIVAL_DISTANCE) {
      const nextWaypoint = this.state.waypoint + 1;
      if (nextWaypoint >= this.state.path.length) {
        if (this.currentStep.mode === "activity" && this.reservedAnchor) {
          this.state = {
            type: "aligning",
            anchorId: this.reservedAnchor,
          };
        } else {
          this.completeCurrentStep(position);
        }
        return;
      }
      this.state = {
        ...this.state,
        waypoint: nextWaypoint,
      };
    }
  }

  private completeCurrentStep(position: Vec3): void {
    this.releaseReservation();
    this.scheduleIndex += 1;
    if (this.scheduleIndex >= this.schedule.steps.length) {
      this.scheduleIndex = 0;
      this.usedAnchors.clear();
    }
    const next = this.currentStep;
    if (next.mode === "leave") {
      this.state = { type: "leaving", targetNode: this.options.startNode };
    } else if (next.mode === "enter") {
      this.state = { type: "entering", targetNode: this.options.activityNode };
    } else {
      this.state = { type: "waiting", remaining: 0 };
    }
  }

  private desiredVelocity(position: Vec3): Vec3 {
    if (this.state.type !== "walking") {
      return ZERO_VELOCITY;
    }
    const target = this.state.path[this.state.waypoint];
    if (!target) {
      return ZERO_VELOCITY;
    }
    const deltaX = target.x - position.x;
    const deltaZ = target.z - position.z;
    const length = Math.hypot(deltaX, deltaZ);
    if (length <= ARRIVAL_DISTANCE) {
      return ZERO_VELOCITY;
    }
    return {
      x: (deltaX / length) * this.speed,
      y: 0,
      z: (deltaZ / length) * this.speed,
    };
  }

  private activityDuration(anchorId: string): number {
    const range = this.options.anchors.definition(anchorId)?.durationSeconds;
    if (!range) {
      return this.currentStep.durationSeconds;
    }
    const unit = seededUnit(
      this.options.seed ^ hashString(anchorId) ^ this.scheduleIndex,
    );
    return range[0] + (range[1] - range[0]) * unit;
  }

  private releaseReservation(): void {
    if (!this.reservedAnchor) {
      return;
    }
    this.options.anchors.releaseAll(this.id);
    this.reservedAnchor = null;
    this.pairedPartner = null;
    this.pairedDuration = null;
  }
}

function mergePath(
  position: Vec3,
  graphPath: readonly Vec3[],
  target?: Vec3,
): readonly Vec3[] {
  const path: Vec3[] = [{ ...position }];
  for (const point of graphPath) {
    if (planarDistance(path[path.length - 1]!, point) > ARRIVAL_DISTANCE) {
      path.push({ ...point });
    }
  }
  if (
    target &&
    planarDistance(path[path.length - 1]!, target) > ARRIVAL_DISTANCE
  ) {
    path.push({ ...target });
  }
  if (path.length === 1) {
    path.push({ ...path[0]! });
  }
  return path;
}

function normalizeIndex(index: number, length: number): number {
  if (length <= 0) {
    return 0;
  }
  return ((Math.trunc(index) % length) + length) % length;
}

function planarDistance(left: Vec3, right: Vec3): number {
  return Math.hypot(right.x - left.x, right.z - left.z);
}

function shortestAngle(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

function normalizeAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function waitDuration(seed: number): number {
  return 1.2 + seededUnit(seed) * 1.4;
}

function roleSpeed(role: NpcRole): number {
  if (role === "porter") return 0.82;
  if (role === "guard") return 1.02;
  if (role === "traveler") return 1.08;
  return 0.92;
}

function seededUnit(seed: number): number {
  let value = Math.imul(seed | 0, 0x9e3779b1);
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  return ((value ^ (value >>> 15)) >>> 0) / 4_294_967_296;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return hash;
}
