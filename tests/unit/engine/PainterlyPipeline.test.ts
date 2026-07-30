import { describe, expect, it } from "vitest";
import { PAINTERLY_SOFTENING_STRENGTH } from "../../../src/engine/render/PainterlyPipeline";

describe("PainterlyPipeline watercolor softening", () => {
  it("uses a restrained sub-ten-percent mix instead of smearing geometry", () => {
    expect(PAINTERLY_SOFTENING_STRENGTH).toBeGreaterThanOrEqual(0.06);
    expect(PAINTERLY_SOFTENING_STRENGTH).toBeLessThanOrEqual(0.1);
  });
});
