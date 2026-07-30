import { describe, expect, it } from "vitest";
import { TerrainField } from "../../../src/world/terrain/TerrainField";
import { LANDMARKS, SPAWNS } from "../../../src/world/WorldDefinition";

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

  it("raises a near east paddy embankment without lifting the opening route", () => {
    const terrain = new TerrainField(1365);
    const eastBankHeight = terrain.heightAt(23, 58);
    const westFieldHeight = terrain.heightAt(-14, 58);

    expect(eastBankHeight - westFieldHeight).toBeGreaterThanOrEqual(1.4);
    expect(terrain.heightAt(12, 60)).toBeLessThanOrEqual(-0.2);
    for (const z of [68, 58, 48, 38, 28]) {
      expect(terrain.heightAt(0, z)).toBeCloseTo(0, 1);
    }
  });

  it("keeps authored landmark footprints and scenario viewpoints above clipping terrain", () => {
    const terrain = new TerrainField(1365);
    const footprints = LANDMARKS.filter(
      (landmark) => landmark.id !== "bamboo-return",
    ).flatMap((landmark) => [
      landmark.position,
      { ...landmark.position, x: landmark.position.x - 8 },
      { ...landmark.position, x: landmark.position.x + 8 },
      { ...landmark.position, z: landmark.position.z - 8 },
      { ...landmark.position, z: landmark.position.z + 8 },
    ]);
    for (const point of footprints) {
      expect(
        terrain.heightAt(point.x, point.z),
        `landmark footprint ${JSON.stringify(point)}`,
      ).toBeCloseTo(0, 1);
    }
    for (const spawn of Object.values(SPAWNS)) {
      expect(
        terrain.heightAt(spawn.position.x, spawn.position.z),
        `scenario spawn ${spawn.id}`,
      ).toBeCloseTo(0, 1);
    }
  });
});
