import { describe, expect, it } from "vitest";
import { AnchorRegistry } from "../../../src/npc/behavior/AnchorRegistry";
import type { ActivityAnchorDefinition } from "../../../src/world/ActivityAnchorDefinition";

function anchor(
  id: string,
  capacity = 1,
  pairGroup?: string,
): ActivityAnchorDefinition {
  return {
    id,
    kind: pairGroup ? "converse" : "browse",
    position: { x: 0, y: 0, z: 0 },
    facingRadians: 0,
    capacity,
    allowedRoles: pairGroup
      ? ["resident", "farmer"]
      : ["buyer", "traveler"],
    durationSeconds: [4, 8],
    pairGroup,
  };
}

describe("AnchorRegistry", () => {
  it("never grants one activity slot to two NPCs and releases ownership", () => {
    const registry = new AnchorRegistry([anchor("stall-a")]);

    expect(registry.reserve("stall-a", "buyer-1")).toBe(true);
    expect(registry.reserve("stall-a", "buyer-2")).toBe(false);
    expect(registry.occupants("stall-a")).toEqual(["buyer-1"]);

    registry.release("stall-a", "buyer-1");

    expect(registry.reserve("stall-a", "buyer-2")).toBe(true);
    expect(registry.occupants("stall-a")).toEqual(["buyer-2"]);
  });

  it("reserves a paired conversation atomically and rolls back when either slot is unavailable", () => {
    const registry = new AnchorRegistry([
      anchor("conversation-a", 1, "lane"),
      anchor("conversation-b", 1, "lane"),
    ]);
    expect(registry.reserve("conversation-b", "resident-busy")).toBe(true);

    expect(
      registry.reservePair(
        { anchorId: "conversation-a", npcId: "farmer-1" },
        { anchorId: "conversation-b", npcId: "resident-1" },
      ),
    ).toBe(false);
    expect(registry.occupants("conversation-a")).toEqual([]);
    expect(registry.occupants("conversation-b")).toEqual(["resident-busy"]);

    registry.release("conversation-b", "resident-busy");
    expect(
      registry.reservePair(
        { anchorId: "conversation-a", npcId: "farmer-1" },
        { anchorId: "conversation-b", npcId: "resident-1" },
      ),
    ).toBe(true);
    expect(registry.occupants("conversation-a")).toEqual(["farmer-1"]);
    expect(registry.occupants("conversation-b")).toEqual(["resident-1"]);
  });

  it("releases every reservation owned by an interrupted or despawned NPC", () => {
    const registry = new AnchorRegistry([
      anchor("stall-a"),
      anchor("stall-b"),
    ]);
    expect(registry.reserve("stall-a", "buyer-1")).toBe(true);
    expect(registry.reserve("stall-b", "buyer-1")).toBe(true);

    registry.releaseAll("buyer-1");

    expect(registry.occupants("stall-a")).toEqual([]);
    expect(registry.occupants("stall-b")).toEqual([]);
    expect(registry.reservationCount).toBe(0);
  });

  it("returns compatible anchors in stable identifier order", () => {
    const registry = new AnchorRegistry([
      anchor("stall-z"),
      anchor("stall-a"),
      anchor("stall-m"),
    ]);

    expect(
      registry
        .compatible("buyer", ["browse"])
        .map((activity) => activity.definition.id),
    ).toEqual(["stall-a", "stall-m", "stall-z"]);
  });
});
