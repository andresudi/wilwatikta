import { describe, expect, it } from "vitest";
import { ZoneMixer } from "../../../src/audio/ZoneMixer";

describe("ZoneMixer", () => {
  it("crossfades paddies to market monotonically over two seconds under a total gain of one", () => {
    const mixer = new ZoneMixer("paddies");
    const samples = [mixer.gains];
    mixer.setZone("market");

    for (let step = 0; step < 8; step += 1) {
      samples.push(mixer.update(0.25));
    }

    for (let index = 1; index < samples.length; index += 1) {
      expect(samples[index]!.field).toBeLessThanOrEqual(
        samples[index - 1]!.field + 1e-12,
      );
      expect(samples[index]!.market).toBeGreaterThanOrEqual(
        samples[index - 1]!.market - 1e-12,
      );
      expect(Object.values(samples[index]!).reduce((sum, gain) => sum + gain, 0))
        .toBeLessThanOrEqual(1);
    }

    expect(samples.at(-1)).toEqual({
      field: 0.08,
      insects: 0.03,
      water: 0,
      footsteps: 0.14,
      settlement: 0.25,
      market: 0.45,
    });
  });

  it("retargets from the current mix without jumping when zones change mid-fade", () => {
    const mixer = new ZoneMixer("paddies");
    mixer.setZone("market");
    const midpoint = mixer.update(0.75);

    mixer.setZone("petirtaan");

    expect(mixer.gains).toEqual(midpoint);
    const next = mixer.update(0.1);
    expect(Math.abs(next.water - midpoint.water)).toBeLessThan(0.05);
    expect(Object.values(next).reduce((sum, gain) => sum + gain, 0))
      .toBeLessThanOrEqual(1);
  });
});
