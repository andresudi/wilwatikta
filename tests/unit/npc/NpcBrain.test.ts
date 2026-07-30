import { describe, expect, it } from "vitest";
import { AnchorRegistry } from "../../../src/npc/behavior/AnchorRegistry";
import { NpcBrain } from "../../../src/npc/behavior/NpcBrain";
import {
  createRoleSchedule,
  type PurposefulAction,
} from "../../../src/npc/behavior/roleSchedules";
import type { NpcRole } from "../../../src/npc/NpcRole";
import type {
  ActivityAnchorDefinition,
  ActivityKind,
} from "../../../src/world/ActivityAnchorDefinition";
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

    let facing = 0;
    for (let frame = 0; frame < 30 && brain.state.type !== "acting"; frame += 1) {
      const update = brain.update(0.1, { x: 4, y: 0, z: 0 }, facing);
      facing = update.facingRadians ?? facing;
    }
    expect(brain.state).toMatchObject({
      type: "acting",
      anchorId: "stall-a",
      clip: "browse",
    });
    expect(angularDistance(facing, Math.PI)).toBeLessThanOrEqual(0.035);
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
    const aligned = brain.update(25, { x: 4, y: 0, z: 0 });
    brain.update(0, { x: 4, y: 0, z: 0 }, aligned.facingRadians!);

    expect(brain.state).toMatchObject({
      type: "acting",
      anchorId: "stall-a",
    });
  });

  it("takes the shortest bounded turn across the ±π seam and only acts when aligned", () => {
    const definition = browseAnchor("stall-a", 4);
    definition.facingRadians = -Math.PI + 0.04;
    const registry = new AnchorRegistry([definition]);
    const brain = createBrain(registry);
    const position = { x: 4, y: 0, z: 0 };
    let facing = Math.PI - 0.04;

    expect(brain.primeAtActivity()).toEqual(position);
    expect(brain.state.type).toBe("aligning");

    const first = brain.update(0.01, position, facing);
    expect(brain.state.type).toBe("aligning");
    expect(first.facingRadians).not.toBeNull();
    expect(angularDistance(first.facingRadians!, definition.facingRadians)).toBeLessThan(
      angularDistance(facing, definition.facingRadians),
    );
    expect(angularDistance(facing, first.facingRadians!)).toBeLessThanOrEqual(
      Math.PI * 0.01 + 1e-6,
    );

    for (let frame = 0; frame < 20 && brain.state.type !== "acting"; frame += 1) {
      const update = brain.update(0.01, position, facing);
      facing = update.facingRadians ?? facing;
    }
    expect(brain.state.type).toBe("acting");
    expect(angularDistance(facing, definition.facingRadians)).toBeLessThanOrEqual(
      0.035,
    );
  });

  it.each(["interrupt", "schedule-change", "despawn"] as const)(
    "atomically releases both live conversation actors on %s and leaves the partner safe",
    (ending) => {
      const registry = new AnchorRegistry([
        conversationAnchor("conversation-a", -1, Math.PI / 2),
        conversationAnchor("conversation-b", 1, -Math.PI / 2),
      ]);
      const farmer = createRoleBrain("farmer", registry, 2);
      const resident = createRoleBrain("resident", registry, 1);
      expect(
        registry.reservePair(
          { anchorId: "conversation-a", npcId: farmer.id },
          { anchorId: "conversation-b", npcId: resident.id },
        ),
      ).toBe(true);
      expect(
        farmer.acceptPairedReservation(
          { x: -1, y: 0, z: 0 },
          7,
          true,
        ),
      ).not.toBeNull();
      expect(
        resident.acceptPairedReservation(
          { x: 1, y: 0, z: 0 },
          7,
          true,
        ),
      ).not.toBeNull();

      farmer.update(0, { x: -1, y: 0, z: 0 }, Math.PI / 2);
      resident.update(0, { x: 1, y: 0, z: 0 }, -Math.PI / 2);
      expect(farmer.state).toMatchObject({ type: "acting", remaining: 7 });
      expect(resident.state).toMatchObject({ type: "acting", remaining: 7 });
      expect(farmer.pairedWithId).toBe(resident.id);
      expect(resident.pairedWithId).toBe(farmer.id);
      expect(registry.activePairCount).toBe(1);

      if (ending === "interrupt") {
        farmer.interrupt();
      } else if (ending === "schedule-change") {
        farmer.setSchedule(createRoleSchedule("farmer", 99));
      } else {
        farmer.dispose();
      }

      expect(registry.activePairCount).toBe(0);
      expect(registry.reservationCount).toBe(0);
      resident.update(0.1, { x: 1, y: 0, z: 0 }, -Math.PI / 2);
      expect(resident.pairedWithId).toBeNull();
      expect(resident.state.type).toBe("waiting");
    },
  );

  it("waits safely without a partial reservation when a conversation pair is unavailable", () => {
    const registry = new AnchorRegistry([
      conversationAnchor("conversation-a", -1, Math.PI / 2),
      conversationAnchor("conversation-b", 1, -Math.PI / 2),
    ]);
    expect(registry.reserve("conversation-b", "resident-busy")).toBe(true);
    const farmer = createRoleBrain("farmer", registry, 2);

    farmer.update(0.1, { x: 0, y: 0, z: 0 });

    expect(farmer.state.type).toBe("waiting");
    expect(farmer.reservedAnchorId).toBeNull();
    expect(farmer.pairedWithId).toBeNull();
    expect(registry.occupants("conversation-a")).toEqual([]);
    expect(registry.occupants("conversation-b")).toEqual(["resident-busy"]);
  });
});

describe("live role routines", () => {
  it.each(Object.entries(EXPECTED_ROUTINES) as [NpcRole, PurposefulAction[]][])(
    "drives %s through every authored transition, release, and deterministic replan",
    (role, expected) => {
      const registry = new AnchorRegistry(runtimeTestAnchors());
      const brain = createRoleBrain(role, registry, 0);
      const observed = [brain.currentAction];
      let position = { x: 0, y: 0, z: 0 };
      let facing = 0;
      let sawReservation = false;
      let sawRelease = false;
      let previousStepIndex = brain.currentStepIndex;

      for (let tick = 0; tick < 400 && observed.length <= expected.length; tick += 1) {
        if (brain.state.type === "walking" && brain.targetPosition) {
          position = { ...brain.targetPosition };
        }
        const dt =
          brain.state.type === "acting" || brain.state.type === "waiting"
            ? 100
            : brain.state.type === "aligning"
              ? 1
              : 0.1;
        const update = brain.update(dt, position, facing);
        facing = update.facingRadians ?? facing;
        if (registry.reservationCount > 0) {
          sawReservation = true;
        } else if (sawReservation) {
          sawRelease = true;
        }
        if (brain.currentStepIndex !== previousStepIndex) {
          observed.push(brain.currentAction as PurposefulAction);
          previousStepIndex = brain.currentStepIndex;
        }
      }

      expect(observed.slice(0, expected.length)).toEqual(expected);
      expect(observed[expected.length]).toBe(expected[0]);
      expect(sawReservation).toBe(true);
      expect(sawRelease).toBe(true);
      expect(brain.currentAction).not.toBe("wander");
    },
  );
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

function createRoleBrain(
  role: NpcRole,
  registry: AnchorRegistry,
  startAtStep: number,
): NpcBrain {
  return new NpcBrain({
    id: `${role}-runtime`,
    role,
    seed: 1365,
    schedule: createRoleSchedule(role, 1365),
    anchors: registry,
    navGraph: new NavGraph(
      [
        { id: "entry", position: { x: 0, y: 0, z: 0 } },
        { id: "activity", position: { x: 1, y: 0, z: 0 } },
      ],
      [{ from: "entry", to: "activity" }],
    ),
    startNode: "entry",
    activityNode: "activity",
    startAtStep,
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

function conversationAnchor(
  id: string,
  x: number,
  facingRadians: number,
): ActivityAnchorDefinition {
  return {
    id,
    kind: "converse",
    position: { x, y: 0, z: 0 },
    facingRadians,
    capacity: 1,
    allowedRoles: ["farmer", "resident"],
    durationSeconds: [7, 7],
    pairGroup: "conversation",
  };
}

function runtimeTestAnchors(): readonly ActivityAnchorDefinition[] {
  const kinds: readonly ActivityKind[] = [
    "sell",
    "browse",
    "unload",
    "craft",
    "rest",
    "watch",
    "fetch-water",
    "converse",
  ];
  const roles = Object.keys(EXPECTED_ROUTINES) as NpcRole[];
  return kinds.map((kind, index) => ({
    id: `${kind}-runtime`,
    kind,
    position: { x: 2 + index, y: 0, z: index % 2 },
    facingRadians: -Math.PI + index * 0.43,
    capacity: roles.length,
    allowedRoles: roles,
    durationSeconds: [1, 1],
  }));
}

function angularDistance(left: number, right: number): number {
  return Math.abs(Math.atan2(Math.sin(right - left), Math.cos(right - left)));
}
