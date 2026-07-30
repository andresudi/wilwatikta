import { describe, expect, it } from "vitest";
import { resolveScenario } from "../../../src/harness/ScenarioRegistry";
import { SPAWNS } from "../../../src/world/WorldDefinition";

describe("resolveScenario", () => {
  it.each([
    "paddies",
    "village",
    "market-peak",
    "gate",
    "petirtaan",
    "full-loop",
  ])("resolves %s deterministically with complete boot overrides", (name) => {
    const first = resolveScenario(name, 1365);
    const repeated = resolveScenario(name, 1365);

    expect(repeated).toEqual(first);
    expect(first.id).toBe(name);
    expect(first.seed).toBe(1365);
    expect(first.spawn.position).toEqual({
      x: expect.any(Number),
      y: expect.any(Number),
      z: expect.any(Number),
    });
    expect(Number.isFinite(first.spawn.yawRadians)).toBe(true);
    expect(Number.isFinite(first.spawn.pitchRadians)).toBe(true);
    expect(first.timeOfDay).toBe(16.25);
    expect(first.windStrength).toBeGreaterThanOrEqual(0);
    expect(first.windStrength).toBeLessThanOrEqual(1);
    expect(first.crowdCount).toBeGreaterThanOrEqual(0);
    expect(["low", "medium", "high"]).toContain(first.quality);
  });

  it("market-peak requests an in-range crowd", () => {
    const scenario = resolveScenario("market-peak", 1365);

    expect(scenario.crowdCount).toBeGreaterThanOrEqual(12);
    expect(scenario.crowdCount).toBeLessThanOrEqual(20);
  });

  it("resolves the same scenario and seed to identical world boot data", () => {
    const url =
      "https://example.test/?scenario=market-peak&seed=2026&harness=1";

    const first = resolveScenario(url);
    const repeated = resolveScenario(url);

    expect(repeated).toEqual(first);
    expect(first.id).toBe("market-peak");
    expect(first.seed).toBe(2026);
    expect(first.spawn.id).toBe("market-peak");
    expect(first.spawn.zone).toBe("market");
    expect(first.timeOfDay).toBeGreaterThanOrEqual(15.5);
    expect(first.timeOfDay).toBeLessThanOrEqual(17.5);
    expect(first.windStrength).toBeGreaterThanOrEqual(0);
    expect(first.windStrength).toBeLessThanOrEqual(1);
    expect(first.harness).toBe(true);
    expect(first.usedFallback).toBe(false);
  });

  it("uses the seed to deterministically vary the named wind state", () => {
    const first = resolveScenario(
      "https://example.test/?scenario=gate&seed=1365",
    );
    const second = resolveScenario(
      "https://example.test/?scenario=gate&seed=1366",
    );

    expect(second.spawn).toEqual(first.spawn);
    expect(second.windStrength).not.toBe(first.windStrength);
  });

  it("falls invalid scenario and seed values back to paddies and 1365", () => {
    const result = resolveScenario(
      "https://example.test/?scenario=castle&seed=not-a-seed",
    );

    expect(result.id).toBe("paddies");
    expect(result.seed).toBe(1365);
    expect(result.spawn.id).toBe("paddies");
    expect(result.spawn.zone).toBe("paddies");
    expect(result.usedFallback).toBe(true);
  });

  it.each(["", "1.5", "Infinity", "9007199254740992", "-1"])(
    "falls an explicitly invalid seed %s back to the complete default scenario",
    (seed) => {
      const result = resolveScenario(
        `https://example.test/?scenario=gate&seed=${seed}&harness=1`,
      );

      expect(result.id).toBe("paddies");
      expect(result.seed).toBe(1365);
      expect(result.harness).toBe(true);
      expect(result.usedFallback).toBe(true);
    },
  );

  it.each(["", "castle"])(
    "falls an explicitly invalid scenario %s and valid seed back atomically",
    (scenario) => {
      const result = resolveScenario(
        `https://example.test/?scenario=${scenario}&seed=2026`,
      );

      expect(result.id).toBe("paddies");
      expect(result.seed).toBe(1365);
      expect(result.usedFallback).toBe(true);
    },
  );

  it("does not report fallback for a valid seed that equals the default numerically", () => {
    const result = resolveScenario(
      "https://example.test/?scenario=paddies&seed=01365",
    );

    expect(result.seed).toBe(1365);
    expect(result.usedFallback).toBe(false);
  });

  it("enables the character lineup only for an explicit development harness request", () => {
    const requested =
      "https://example.test/?scenario=market-peak&harness=1&lineup=1";

    expect(resolveScenario(requested, true).developmentCharacterLineup).toBe(
      true,
    );
    expect(resolveScenario(requested, false).developmentCharacterLineup).toBe(
      false,
    );
    expect(
      resolveScenario(
        "https://example.test/?scenario=market-peak&lineup=1",
        true,
      ).developmentCharacterLineup,
    ).toBe(false);
  });

  it("does not enable harness boot behavior in production", () => {
    const requested =
      "https://example.test/?scenario=paddies&seed=1365&harness=1";

    expect(resolveScenario(requested, true).harness).toBe(true);
    expect(resolveScenario(requested, false).harness).toBe(false);
  });

  it("resolves deterministic near, mid, far, side, and back lineup cameras only in development", () => {
    const url =
      "https://example.test/?scenario=market-peak&harness=1&lineup=1";
    const views = ["near", "mid", "far", "side", "back"] as const;
    const resolved = views.map((view) =>
      resolveScenario(`${url}&lineupView=${view}`, true),
    );

    expect(resolved.map((scenario) => scenario.developmentLineupView)).toEqual(
      views,
    );
    expect(resolved[0]!.spawn.position).toEqual(
      resolveScenario(url, true).spawn.position,
    );
    expect(
      Math.hypot(
        resolved[1]!.spawn.position.x - 109.93,
        resolved[1]!.spawn.position.z + 241.08,
      ),
    ).toBeCloseTo(22, 1);
    expect(
      Math.hypot(
        resolved[2]!.spawn.position.x - 109.93,
        resolved[2]!.spawn.position.z + 241.08,
      ),
    ).toBeCloseTo(42, 1);
    expect(resolved[3]!.spawn.position).not.toEqual(
      resolved[4]!.spawn.position,
    );
    expect(
      resolveScenario(`${url}&lineupView=back`, false).spawn.position,
    ).toEqual(SPAWNS["market-peak"].position);
  });
});
