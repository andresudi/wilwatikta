import { describe, expect, it } from "vitest";
import { resolveScenario } from "../../../src/harness/ScenarioRegistry";

describe("resolveScenario", () => {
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

  it("does not report fallback for a valid seed that equals the default numerically", () => {
    const result = resolveScenario(
      "https://example.test/?scenario=paddies&seed=01365",
    );

    expect(result.seed).toBe(1365);
    expect(result.usedFallback).toBe(false);
  });
});
