import type { NpcClip } from "../animation/NpcAnimator";
import type { NpcRole } from "../NpcRole";
import type { ActivityKind } from "../../world/ActivityAnchorDefinition";
import type {
  NpcSchedule,
  NpcScheduleStep,
  ScheduleStepMode,
} from "./NpcSchedule";

export type PurposefulAction =
  | "arrange"
  | "sell"
  | "talk-or-rest"
  | "enter"
  | "browse-stall-1"
  | "browse-stall-2"
  | "exchange"
  | "leave"
  | "collect"
  | "carry"
  | "unload"
  | "rest"
  | "field"
  | "deliver"
  | "converse"
  | "return"
  | "fetch-water"
  | "greet"
  | "home"
  | "craft"
  | "patrol"
  | "watch"
  | "observe-or-browse";

interface StepTemplate {
  action: PurposefulAction;
  mode: ScheduleStepMode;
  anchorKinds: readonly ActivityKind[];
  clip: NpcClip;
  durationRange: readonly [number, number];
}

const ROLE_TEMPLATES: Record<NpcRole, readonly StepTemplate[]> = {
  vendor: [
    activity("arrange", ["sell"], "arrange", [6, 11]),
    activity("sell", ["sell"], "talk", [12, 22]),
    activity("talk-or-rest", ["converse", "rest"], "listen", [5, 10]),
    activity("sell", ["sell"], "talk", [12, 22]),
  ],
  buyer: [
    travel("enter", "enter", "walk", [4, 8]),
    activity("browse-stall-1", ["browse"], "browse", [5, 10]),
    activity("browse-stall-2", ["browse"], "browse", [5, 10]),
    activity("exchange", ["browse", "sell"], "talk", [3, 6]),
    travel("leave", "leave", "walk", [4, 8]),
  ],
  porter: [
    activity("collect", ["unload"], "unload", [4, 8]),
    travel("carry", "travel", "carry", [6, 11]),
    activity("unload", ["unload"], "unload", [5, 10]),
    activity("rest", ["rest", "watch"], "sit", [6, 12]),
  ],
  farmer: [
    travel("field", "travel", "walk", [6, 11]),
    activity("deliver", ["unload", "sell"], "unload", [5, 10]),
    activity("converse", ["converse"], "talk", [5, 9]),
    travel("return", "leave", "walk", [6, 11]),
  ],
  resident: [
    activity("fetch-water", ["fetch-water"], "browse", [6, 11]),
    activity("greet", ["converse"], "talk", [4, 8]),
    activity("home", ["rest"], "sit", [7, 13]),
  ],
  "craft-worker": [
    activity("craft", ["craft"], "craft", [10, 18]),
    activity("unload", ["unload", "watch"], "unload", [5, 10]),
    activity("rest", ["rest", "watch"], "sit", [6, 12]),
  ],
  guard: [
    travel("patrol", "travel", "walk", [7, 12]),
    activity("watch", ["watch"], "stand", [8, 15]),
    travel("patrol", "travel", "walk", [7, 12]),
  ],
  traveler: [
    travel("enter", "enter", "walk", [5, 9]),
    activity("observe-or-browse", ["browse", "watch"], "browse", [6, 12]),
    travel("leave", "leave", "walk", [5, 9]),
  ],
};

export function createRoleSchedule(
  role: NpcRole,
  seed: number,
): NpcSchedule<PurposefulAction> {
  const stableSeed = Number.isSafeInteger(seed) ? seed : 1365;
  return {
    role,
    seed: stableSeed,
    steps: ROLE_TEMPLATES[role].map(
      (template, index): NpcScheduleStep<PurposefulAction> => ({
        action: template.action,
        mode: template.mode,
        anchorKinds: template.anchorKinds,
        clip: template.clip,
        durationSeconds: durationFor(
          template.durationRange,
          stableSeed,
          index,
        ),
      }),
    ),
  };
}

function activity(
  action: PurposefulAction,
  anchorKinds: readonly ActivityKind[],
  clip: NpcClip,
  durationRange: readonly [number, number],
): StepTemplate {
  return {
    action,
    mode: "activity",
    anchorKinds,
    clip,
    durationRange,
  };
}

function travel(
  action: PurposefulAction,
  mode: Exclude<ScheduleStepMode, "activity">,
  clip: NpcClip,
  durationRange: readonly [number, number],
): StepTemplate {
  return {
    action,
    mode,
    anchorKinds: [],
    clip,
    durationRange,
  };
}

function durationFor(
  range: readonly [number, number],
  seed: number,
  index: number,
): number {
  const unit = seededUnit(seed, index + 1);
  return Number((range[0] + (range[1] - range[0]) * unit).toFixed(3));
}

function seededUnit(seed: number, salt: number): number {
  let value = Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return ((value ^ (value >>> 15)) >>> 0) / 4_294_967_296;
}
