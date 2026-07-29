import { describe, expect, it } from "vitest";
import {
  PlayerCollision,
  type BoxCollider,
} from "../../../src/player/PlayerCollision";

const solidBox: BoxCollider = {
  minX: -1,
  maxX: 1,
  minY: -1,
  maxY: 2,
  minZ: -4,
  maxZ: -2,
};

describe("PlayerCollision", () => {
  it("cannot cross a registered solid collider", () => {
    const collision = new PlayerCollision([solidBox]);

    const result = collision.resolve({ x: 0, y: 0, z: -3 }, 0.35, 1.7);

    expect(result.position.z).toBeGreaterThanOrEqual(-1.65);
    expect(result.collided).toBe(true);
  });

  it("leaves a horizontally overlapping player alone when heights do not overlap", () => {
    const collision = new PlayerCollision([solidBox]);

    const result = collision.resolve({ x: 0, y: 3, z: -3 }, 0.35, 1.7);

    expect(result.position).toEqual({ x: 0, y: 3, z: -3 });
    expect(result.collided).toBe(false);
  });

  it("resolves multiple contacts without leaving the player inside a solid", () => {
    const collision = new PlayerCollision([
      solidBox,
      {
        minX: 0.8,
        maxX: 2,
        minY: -1,
        maxY: 2,
        minZ: -2.4,
        maxZ: 0,
      },
    ]);

    const result = collision.resolve({ x: 0.9, y: 0, z: -2.2 }, 0.35, 1.7);

    for (const box of [
      solidBox,
      {
        minX: 0.8,
        maxX: 2,
        minY: -1,
        maxY: 2,
        minZ: -2.4,
        maxZ: 0,
      },
    ]) {
      const overlaps =
        result.position.x > box.minX - 0.35 &&
        result.position.x < box.maxX + 0.35 &&
        result.position.z > box.minZ - 0.35 &&
        result.position.z < box.maxZ + 0.35;
      expect(overlaps).toBe(false);
    }
  });
});
