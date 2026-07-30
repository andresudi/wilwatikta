import { describe, expect, it } from "vitest";
import { PAINTERLY_SOFTENING_STRENGTH } from "../../../src/engine/render/PainterlyPipeline";

describe("PainterlyPipeline watercolor softening", () => {
  it("uses a visible but bounded edge-aware watercolor mix", () => {
    expect(PAINTERLY_SOFTENING_STRENGTH).toBeGreaterThanOrEqual(0.18);
    expect(PAINTERLY_SOFTENING_STRENGTH).toBeLessThanOrEqual(0.3);
  });
});
