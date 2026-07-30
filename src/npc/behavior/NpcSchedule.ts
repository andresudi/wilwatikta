import type { NpcClip } from "../animation/NpcAnimator";
import type { NpcRole } from "../NpcRole";
import type { ActivityKind } from "../../world/ActivityAnchorDefinition";

export type ScheduleStepMode = "activity" | "enter" | "leave" | "travel";

export interface NpcScheduleStep<Action extends string = string> {
  readonly action: Action;
  readonly mode: ScheduleStepMode;
  readonly anchorKinds: readonly ActivityKind[];
  readonly clip: NpcClip;
  readonly durationSeconds: number;
}

export interface NpcSchedule<Action extends string = string> {
  readonly role: NpcRole;
  readonly seed: number;
  readonly steps: readonly NpcScheduleStep<Action>[];
}
