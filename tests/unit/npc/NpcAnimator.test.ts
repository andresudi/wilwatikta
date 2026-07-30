import { describe, expect, it } from "vitest";
import {
  createCharacter,
  type CharacterVariant,
} from "../../../src/npc/appearance/CharacterFactory";
import { makeVariant } from "../../../src/npc/appearance/CharacterPalette";
import {
  NpcAnimator,
  type NpcClip,
} from "../../../src/npc/animation/NpcAnimator";

function rigWith(
  accessory: CharacterVariant["accessory"] = "none",
) {
  return createCharacter({ ...makeVariant(1365), accessory });
}

describe("NpcAnimator", () => {
  it("samples changing walk phases with opposing arms and legs", () => {
    const rig = rigWith();
    NpcAnimator.apply(rig, "walk", 0, 1);
    const phaseZero = {
      leftArm: rig.joints.leftArm.rotation.x,
      rightArm: rig.joints.rightArm.rotation.x,
      leftLeg: rig.joints.leftLeg.rotation.x,
      rightLeg: rig.joints.rightLeg.rotation.x,
    };

    NpcAnimator.apply(rig, "walk", 0.25, 1);
    const phaseQuarter = {
      leftArm: rig.joints.leftArm.rotation.x,
      rightArm: rig.joints.rightArm.rotation.x,
      leftLeg: rig.joints.leftLeg.rotation.x,
      rightLeg: rig.joints.rightLeg.rotation.x,
    };

    expect(phaseZero).not.toEqual(phaseQuarter);
    expect(phaseZero.leftArm).toBeCloseTo(-phaseZero.rightArm);
    expect(phaseZero.leftLeg).toBeCloseTo(-phaseZero.rightLeg);
    expect(phaseZero.leftArm * phaseZero.leftLeg).toBeLessThan(0);
    expect(phaseQuarter.leftArm).toBeCloseTo(-phaseQuarter.rightArm);
    expect(phaseQuarter.leftLeg).toBeCloseTo(-phaseQuarter.rightLeg);
  });

  it("keeps every named clip deterministic, finite, and within articulated bounds", () => {
    const clips: readonly NpcClip[] = [
      "idle",
      "walk",
      "browse",
      "arrange",
      "carry",
      "unload",
      "craft",
      "talk",
      "listen",
      "sit",
      "stand",
      "yield",
    ];

    for (const clip of clips) {
      const first = rigWith();
      const repeated = rigWith();
      NpcAnimator.apply(first, clip, 0.375, 1.2);
      NpcAnimator.apply(repeated, clip, 0.375, 1.2);
      const firstPose = Object.values(first.joints).flatMap((joint) => [
        joint.rotation.x,
        joint.rotation.y,
        joint.rotation.z,
      ]);
      const repeatedPose = Object.values(repeated.joints).flatMap((joint) => [
        joint.rotation.x,
        joint.rotation.y,
        joint.rotation.z,
      ]);

      expect(firstPose, clip).toEqual(repeatedPose);
      expect(firstPose.every(Number.isFinite), clip).toBe(true);
      expect(Math.max(...firstPose.map(Math.abs)), clip).toBeLessThanOrEqual(
        1.35,
      );
    }

    const idle = rigWith();
    for (const phase of [0, 0.25, 0.5, 0.75]) {
      NpcAnimator.apply(idle, "idle", phase, 1);
      expect(Math.abs(idle.joints.hips.position.y - 0.76)).toBeLessThanOrEqual(
        0.025,
      );
      expect(Math.abs(idle.joints.head.rotation.y)).toBeLessThanOrEqual(0.12);
    }
  });

  it("reduces arm swing while a pole load is carried", () => {
    const free = rigWith("none");
    const loaded = rigWith("pole-load");

    NpcAnimator.apply(free, "walk", 0, 1);
    NpcAnimator.apply(loaded, "walk", 0, 1);

    expect(Math.abs(loaded.joints.leftArm.rotation.x)).toBeLessThan(
      Math.abs(free.joints.leftArm.rotation.x) * 0.5,
    );
    expect(Math.abs(loaded.joints.rightArm.rotation.x)).toBeLessThan(
      Math.abs(free.joints.rightArm.rotation.x) * 0.5,
    );
  });

  it("derives repeating locomotion phase from distance traveled", () => {
    expect(NpcAnimator.phaseFromDistance(0, 1.2)).toBe(0);
    expect(NpcAnimator.phaseFromDistance(0.3, 1.2)).toBeCloseTo(0.25);
    expect(NpcAnimator.phaseFromDistance(0.6, 1.2)).toBeCloseTo(0.5);
    expect(NpcAnimator.phaseFromDistance(1.2, 1.2)).toBeCloseTo(0);
    expect(NpcAnimator.phaseFromDistance(1.5, 1.2)).toBeCloseTo(0.25);
  });
});
