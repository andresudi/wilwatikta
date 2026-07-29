import type { BoxCollider } from "../player/PlayerCollision";
import type { NpcRole } from "../npc/NpcRole";
import type { Vec3 } from "./WorldTypes";
import type { Group } from "three";

export type ActivityKind =
  | "sell"
  | "browse"
  | "unload"
  | "craft"
  | "rest"
  | "watch"
  | "fetch-water"
  | "converse";

export interface ActivityAnchorDefinition {
  id: string;
  kind: ActivityKind;
  position: Vec3;
  facingRadians: number;
  capacity: number;
  allowedRoles: readonly NpcRole[];
  durationSeconds: readonly [number, number];
  pairGroup?: string;
}

export interface LandmarkBuild {
  root: Group;
  colliders: readonly BoxCollider[];
  anchors: readonly ActivityAnchorDefinition[];
}
