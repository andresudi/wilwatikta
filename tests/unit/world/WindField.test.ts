import { describe, expect, it } from "vitest";
import { WindField } from "../../../src/world/wind/WindField";

describe("WindField", () => {
  it("returns deterministic traveling gusts", () => {
    const wind = new WindField(1365);
    const first = wind.sample(12, -8, 4.5);
    const repeated = wind.sample(12, -8, 4.5);
    const later = wind.sample(12, -8, 5.5);

    expect(repeated).toEqual(first);
    expect(later).not.toEqual(first);
    expect(first.strength).toBeGreaterThanOrEqual(0);
    expect(first.strength).toBeLessThanOrEqual(1);
    expect(Math.hypot(first.direction.x, first.direction.z)).toBeCloseTo(1, 6);
  });

  it("changes the seeded gust pattern without changing its bounded contract", () => {
    const first = new WindField(1365).sample(47, 91, 8);
    const second = new WindField(2026).sample(47, 91, 8);

    expect(second).not.toEqual(first);
    expect(second.strength).toBeGreaterThanOrEqual(0);
    expect(second.strength).toBeLessThanOrEqual(1);
  });
});
