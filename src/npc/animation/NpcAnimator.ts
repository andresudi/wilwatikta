import type { Group } from "three";
import type { CharacterRig } from "../appearance/CharacterFactory";

export type NpcClip =
  | "idle"
  | "walk"
  | "browse"
  | "arrange"
  | "carry"
  | "unload"
  | "craft"
  | "talk"
  | "listen"
  | "sit"
  | "stand"
  | "yield";

const HIPS_REST_HEIGHT = 0.76;

export class NpcAnimator {
  static phaseFromDistance(
    distanceTraveledMeters: number,
    strideLengthMeters = 1.2,
  ): number {
    if (
      !Number.isFinite(distanceTraveledMeters) ||
      !Number.isFinite(strideLengthMeters) ||
      strideLengthMeters <= 0
    ) {
      return 0;
    }
    const cycles = distanceTraveledMeters / strideLengthMeters;
    return ((cycles % 1) + 1) % 1;
  }

  static apply(
    rig: CharacterRig,
    clip: NpcClip,
    phase: number,
    speed: number,
  ): void {
    resetPose(rig);
    const normalizedPhase = Number.isFinite(phase)
      ? ((phase % 1) + 1) % 1
      : 0;
    const angle = normalizedPhase * Math.PI * 2;
    const cycle = Math.sin(angle);
    const cosine = Math.cos(angle);
    const safeSpeed = Number.isFinite(speed)
      ? Math.min(1.5, Math.max(0, speed))
      : 0;
    const torso = group(rig, "torso-pivot");
    const leftForearm = group(rig, "left-forearm");
    const rightForearm = group(rig, "right-forearm");
    const leftFoot = group(rig, "left-foot");
    const rightFoot = group(rig, "right-foot");

    switch (clip) {
      case "idle":
        rig.joints.hips.position.y = HIPS_REST_HEIGHT + cycle * 0.012;
        torso.rotation.z = cycle * 0.018;
        rig.joints.head.rotation.y = Math.sin(angle * 0.5) * 0.1;
        break;
      case "walk": {
        const swing = cosine * 0.58 * Math.min(1.15, 0.55 + safeSpeed * 0.45);
        const armScale =
          rig.root.userData.accessory === "pole-load" ? 0.26 : 0.78;
        rig.joints.leftLeg.rotation.x = swing;
        rig.joints.rightLeg.rotation.x = -swing;
        rig.joints.leftArm.rotation.x = -swing * armScale;
        rig.joints.rightArm.rotation.x = swing * armScale;
        leftForearm.rotation.x = Math.max(0, -swing) * 0.28;
        rightForearm.rotation.x = Math.max(0, swing) * 0.28;
        leftFoot.rotation.x = -swing * 0.18;
        rightFoot.rotation.x = swing * 0.18;
        rig.joints.hips.position.y =
          HIPS_REST_HEIGHT + Math.abs(cycle) * 0.018;
        torso.rotation.y = cycle * 0.035;
        break;
      }
      case "browse":
        rig.joints.head.rotation.x = 0.16 + cycle * 0.025;
        rig.joints.head.rotation.y = cycle * 0.16;
        rig.joints.rightArm.rotation.x = -0.26 + cycle * 0.08;
        rightForearm.rotation.x = -0.42;
        torso.rotation.x = 0.07;
        break;
      case "arrange":
        rig.joints.leftArm.rotation.x = -0.54 + cycle * 0.12;
        rig.joints.rightArm.rotation.x = -0.62 - cycle * 0.1;
        leftForearm.rotation.x = -0.44;
        rightForearm.rotation.x = -0.36;
        torso.rotation.x = 0.12;
        break;
      case "carry":
        rig.joints.leftArm.rotation.x = -0.16 + cycle * 0.035;
        rig.joints.rightArm.rotation.x = -0.16 - cycle * 0.035;
        leftForearm.rotation.x = -0.32;
        rightForearm.rotation.x = -0.32;
        rig.joints.leftLeg.rotation.x = cosine * 0.32;
        rig.joints.rightLeg.rotation.x = -cosine * 0.32;
        torso.rotation.z = cycle * 0.025;
        break;
      case "unload":
        torso.rotation.x = 0.38 + (cycle + 1) * 0.055;
        rig.joints.head.rotation.x = -0.16;
        rig.joints.leftArm.rotation.x = -0.72;
        rig.joints.rightArm.rotation.x = -0.72;
        leftForearm.rotation.x = -0.42 + cycle * 0.08;
        rightForearm.rotation.x = -0.42 - cycle * 0.08;
        break;
      case "craft":
        torso.rotation.x = 0.09;
        rig.joints.leftArm.rotation.x = -0.42;
        leftForearm.rotation.x = -0.55;
        rig.joints.rightArm.rotation.x = -0.62 + cosine * 0.28;
        rightForearm.rotation.x = -0.55 + cosine * 0.18;
        break;
      case "talk":
        rig.joints.head.rotation.y = cycle * 0.09;
        rig.joints.rightArm.rotation.x = -0.38 + cycle * 0.12;
        rig.joints.rightArm.rotation.z = -0.22;
        rightForearm.rotation.x = -0.5 + cycle * 0.08;
        break;
      case "listen":
        rig.joints.head.rotation.y = 0.09 + cycle * 0.035;
        rig.joints.head.rotation.z = 0.045;
        torso.rotation.y = -0.045;
        break;
      case "sit":
        rig.joints.hips.position.y = HIPS_REST_HEIGHT - 0.3;
        rig.joints.leftLeg.rotation.x = -1.12;
        rig.joints.rightLeg.rotation.x = -1.12;
        leftFoot.rotation.x = 0.95;
        rightFoot.rotation.x = 0.95;
        torso.rotation.x = -0.06;
        break;
      case "stand": {
        const rise = smoothStep(normalizedPhase);
        rig.joints.hips.position.y =
          HIPS_REST_HEIGHT - 0.3 * (1 - rise);
        rig.joints.leftLeg.rotation.x = -1.12 * (1 - rise);
        rig.joints.rightLeg.rotation.x = -1.12 * (1 - rise);
        leftFoot.rotation.x = 0.95 * (1 - rise);
        rightFoot.rotation.x = 0.95 * (1 - rise);
        torso.rotation.x = -0.06 * (1 - rise);
        break;
      }
      case "yield":
        rig.joints.hips.position.y = HIPS_REST_HEIGHT - 0.025;
        torso.rotation.y = 0.16;
        torso.rotation.z = cycle * 0.02;
        rig.joints.leftLeg.rotation.z = -0.12;
        rig.joints.rightLeg.rotation.z = 0.12;
        rig.joints.leftArm.rotation.z = -0.09;
        rig.joints.rightArm.rotation.z = 0.09;
        break;
    }
  }
}

function resetPose(rig: CharacterRig): void {
  for (const joint of Object.values(rig.joints)) {
    joint.rotation.set(0, 0, 0);
  }
  rig.joints.hips.position.y = HIPS_REST_HEIGHT;
  for (const name of [
    "torso-pivot",
    "left-forearm",
    "right-forearm",
    "left-foot",
    "right-foot",
  ]) {
    group(rig, name).rotation.set(0, 0, 0);
  }
}

function group(rig: CharacterRig, name: string): Group {
  return rig.root.getObjectByName(name) as Group;
}

function smoothStep(value: number): number {
  return value * value * (3 - 2 * value);
}
