import { describe, expect, it } from "vitest";
import { AnchorRegistry } from "../../../src/npc/behavior/AnchorRegistry";
import { NpcBrain } from "../../../src/npc/behavior/NpcBrain";
import {
  createRoleSchedule,
  type PurposefulAction,
} from "../../../src/npc/behavior/roleSchedules";
import type { NpcRole } from "../../../src/npc/NpcRole";
import type { ActivityAnchorDefinition } from "../../../src/world/ActivityAnchorDefinition";
import { NavGraph } from "../../../src/world/navigation/NavGraph";

const EXPECTED_ROUTINES: Record<NpcRole, readonly PurposefulAction[]> = {
  vendor: ["arrange", "sell", "talk-or-rest", "sell"],
  buyer: ["enter", "browse-stall-1", "browse-stall-2", "exchange", "leave"],
  porter: ["collect", "carry", "unload", "rest"],
  farmer: ["field", "deliver", "converse", "return"],
  resident: ["fetch-water", "greet", "home"],
  "craft-worker": ["craft", "unload", "rest"],
  guard: ["patrol", "watch", "patrol"],
  traveler: ["enter", "observe-or-browse", "leave"],
};

describe("role schedules", () => {
  it.each(Object.entries(EXPECTED_ROUTINES) as [NpcRole, PurposefulAction[]][])(
    "gives %s a purposeful authored sequence with no unrestricted wander",
    (role, expected) => {
      const schedule = createRoleSchedule(role, 1365);

      expect(schedule.steps.map((step) => step.action)).toEqual(expected);
      expect(
        schedule.steps.every((step) => step.action !== ("wander" as string)),
      ).toBe(true);
    },
  );

  it("derives deterministic durations and stable anchor preferences from the seed", () => {
    const first = createRoleSchedule("buyer", 2026);
    const repeated = createRoleSchedule("buyer", 2026);
    const changed = createRoleSchedule("buyer", 2027);

    expect(repeated).toEqual(first);
    expect(changed.steps.map((step) => step.durationSeconds)).not.toEqual(
      first.steps.map((step) => step.durationSeconds),
    );
    expect(first.steps[1]!.anchorKinds).toEqual(["browse"]);
    expect(first.steps[2]!.anchorKinds).toEqual(["browse"]);
  });
});

describe("NpcBrain", () => {
  it("walks a waypoint path, aligns, acts, then releases and advances", () => {
    const registry = new AnchorRegistry([browseAnchor("stall-a", 4)]);
    const brain = createBrain(registry);
    const start = { x: 0, y: 0, z: 0 };

    const first = brain.update(0.1, start);
    expect(brain.state.type).toBe("walking");
    expect(first.desiredVelocity.x).toBeGreaterThan(0);

    brain.update(0.1, { x: 2, y: 0, z: 0 });
    expect(brain.state).toMatchObject({
      type: "walking",
      waypoint: 2,
    });

    brain.update(0.1, { x: 4, y: 0, z: 0 });
    expect(brain.state).toEqual({
      type: "aligning",
      anchorId: "stall-a",
    });

    brain.update(0.1, { x: 4, y: 0, z: 0 });
    expect(brain.state).toMatchObject({
      type: "acting",
      anchorId: "stall-a",
      clip: "browse",
    });
    expect(registry.occupants("stall-a")).toEqual(["buyer-1"]);

    brain.update(20, { x: 4, y: 0, z: 0 });
    expect(registry.occupants("stall-a")).toEqual([]);
    expect(brain.currentAction).toBe("browse-stall-2");
  });

  it("selects the next stable compatible anchor when the preferred anchor is busy", () => {
    const registry = new AnchorRegistry([
      browseAnchor("stall-a", 2),
      browseAnchor("stall-b", 4),
    ]);
    expect(registry.reserve("stall-a", "buyer-busy")).toBe(true);
    const brain = createBrain(registry);

    brain.update(0.1, { x: 0, y: 0, z: 0 });

    expect(brain.reservedAnchorId).toBe("stall-b");
    expect(brain.state).toMatchObject({ type: "walking" });
  });

  it("waits briefly when every compatible anchor is busy, then retries", () => {
    const registry = new AnchorRegistry([browseAnchor("stall-a", 4)]);
    expect(registry.reserve("stall-a", "buyer-busy")).toBe(true);
    const brain = createBrain(registry);

    brain.update(0.1, { x: 0, y: 0, z: 0 });
    expect(brain.state).toMatchObject({ type: "waiting" });
    expect(brain.reservedAnchorId).toBeNull();

    registry.release("stall-a", "buyer-busy");
    brain.update(5, { x: 0, y: 0, z: 0 });
    expect(brain.state.type).toBe("walking");
    expect(brain.reservedAnchorId).toBe("stall-a");
  });

  it("releases reservations on interruption and schedule change", () => {
    const registry = new AnchorRegistry([browseAnchor("stall-a", 4)]);
    const brain = createBrain(registry);
    brain.update(0.1, { x: 0, y: 0, z: 0 });
    expect(registry.occupants("stall-a")).toEqual(["buyer-1"]);

    brain.interrupt();
    expect(registry.occupants("stall-a")).toEqual([]);
    expect(brain.state.type).toBe("waiting");

    brain.update(5, { x: 0, y: 0, z: 0 });
    expect(registry.occupants("stall-a")).toEqual(["buyer-1"]);
    brain.setSchedule(createRoleSchedule("buyer", 99));
    expect(registry.occupants("stall-a")).toEqual([]);
  });

  it("uses the anchor's seeded activity range when priming a living scene", () => {
    const definition = browseAnchor("stall-a", 4);
    definition.durationSeconds = [30, 30];
    const registry = new AnchorRegistry([definition]);
    const brain = createBrain(registry);

    expect(brain.primeAtActivity()).toEqual({ x: 4, y: 0, z: 0 });
    brain.update(25, { x: 4, y: 0, z: 0 });

    expect(brain.state).toMatchObject({
      type: "acting",
      anchorId: "stall-a",
    });
  });
});

function createBrain(registry: AnchorRegistry): NpcBrain {
  const schedule = createRoleSchedule("buyer", 1365);
  return new NpcBrain({
    id: "buyer-1",
    role: "buyer",
    seed: 1365,
    schedule,
    anchors: registry,
    navGraph: new NavGraph(
      [
        { id: "entry", position: { x: 0, y: 0, z: 0 } },
        { id: "market", position: { x: 2, y: 0, z: 0 } },
      ],
      [{ from: "entry", to: "market" }],
    ),
    startNode: "entry",
    activityNode: "market",
    startAtStep: 1,
  });
}

function browseAnchor(id: string, x: number): ActivityAnchorDefinition {
  return {
    id,
    kind: "browse",
    position: { x, y: 0, z: 0 },
    facingRadians: Math.PI,
    capacity: 1,
    allowedRoles: ["buyer", "traveler"],
    durationSeconds: [4, 4],
  };
}
