import { describe, expect, it } from "vitest";
import { TerrainField } from "../../../src/world/terrain/TerrainField";

describe("TerrainField", () => {
  it("keeps the authored route surface stable", () => {
    const terrain = new TerrainField(1365);

    expect(terrain.heightAt(0, 0)).toBeCloseTo(0, 4);
    expect(terrain.heightAt(0, -48)).toBeCloseTo(0, 1);
    expect(Number.isFinite(terrain.heightAt(340, -70))).toBe(true);
  });

  it("uses the seed away from authored route anchors", () => {
    const first = new TerrainField(1365);
    const second = new TerrainField(2026);

    expect(second.heightAt(180, 140)).not.toBeCloseTo(
      first.heightAt(180, 140),
      5,
    );
  });
});
