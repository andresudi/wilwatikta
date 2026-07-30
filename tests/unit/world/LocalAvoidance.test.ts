import { describe, expect, it } from "vitest";
import {
  computeAvoidanceVelocity,
  type AvoidanceAgent,
} from "../../../src/world/navigation/LocalAvoidance";

describe("computeAvoidanceVelocity", () => {
  it("uses a stable ID-biased side step for head-on conflicts without reversing travel", () => {
    const self = agent("buyer-a", "buyer", 0, 0, 1, 0);
    const neighbor = agent("buyer-b", "buyer", 1.2, 0, -1, 0);

    const first = computeAvoidanceVelocity(self, [neighbor], {
      x: 1,
      y: 0,
      z: 0,
    });
    const repeated = computeAvoidanceVelocity(self, [neighbor], {
      x: 1,
      y: 0,
      z: 0,
    });

    expect(repeated).toEqual(first);
    expect(Math.abs(first.z)).toBeGreaterThan(0.05);
    expect(first.x).toBeGreaterThanOrEqual(0);
  });

  it("predicts crossing traffic and separates before contact", () => {
    const self = agent("traveler-a", "traveler", 0, 0, 1, 0);
    const crossing = agent("resident-b", "resident", 0.7, 0.6, 0, -1);

    const result = computeAvoidanceVelocity(self, [crossing], {
      x: 1,
      y: 0,
      z: 0,
    });

    expect(result).not.toEqual({ x: 1, y: 0, z: 0 });
    expect(result.x).toBeGreaterThanOrEqual(0);
  });

  it("yields or sidesteps around a stationary player in the walking path", () => {
    const self = agent("guard-a", "guard", 0, 0, 1, 0);
    const player = agent("player", "player", 0.8, 0, 0, 0, 0.45);

    const result = computeAvoidanceVelocity(self, [player], {
      x: 1,
      y: 0,
      z: 0,
    });

    expect(Math.abs(result.z)).toBeGreaterThan(0.05);
    expect(result.x).toBeGreaterThanOrEqual(0);
    expect(Math.hypot(result.x, result.z)).toBeLessThanOrEqual(1.05);
  });

  it("gives loaded porters wider clearance than ordinary walkers", () => {
    const neighbor = agent("buyer-b", "buyer", 0.85, 0.42, 0, 0);
    const buyer = computeAvoidanceVelocity(
      agent("buyer-a", "buyer", 0, 0, 1, 0),
      [neighbor],
      { x: 1, y: 0, z: 0 },
    );
    const porter = computeAvoidanceVelocity(
      agent("porter-a", "porter", 0, 0, 1, 0, 0.52),
      [neighbor],
      { x: 1, y: 0, z: 0 },
    );

    expect(Math.abs(porter.z)).toBeGreaterThan(Math.abs(buyer.z));
    expect(porter.x).toBeGreaterThanOrEqual(0);
  });

  it("permits an emergency reverse only at immediate collision distance", () => {
    const self = agent("buyer-a", "buyer", 0, 0, 1, 0);
    const overlapping = agent("buyer-b", "buyer", 0.1, 0, 0, 0);

    const result = computeAvoidanceVelocity(self, [overlapping], {
      x: 1,
      y: 0,
      z: 0,
    });

    expect(result.x).toBeLessThan(0);
  });
});

function agent(
  id: string,
  role: AvoidanceAgent["role"],
  x: number,
  z: number,
  velocityX: number,
  velocityZ: number,
  radius = 0.32,
): AvoidanceAgent {
  return {
    id,
    role,
    position: { x, y: 0, z },
    velocity: { x: velocityX, y: 0, z: velocityZ },
    radius,
  };
}
