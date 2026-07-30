import type { NpcRole } from "../../npc/NpcRole";
import type { Vec3 } from "../WorldTypes";

export interface AvoidanceAgent {
  readonly id: string;
  readonly role: NpcRole | "player";
  readonly position: Vec3;
  readonly velocity: Vec3;
  readonly radius?: number;
}

const PREDICTION_SECONDS = 1.35;
const EPSILON = 1e-6;

export function computeAvoidanceVelocity(
  self: AvoidanceAgent,
  neighbors: readonly AvoidanceAgent[],
  desiredVelocity: Vec3,
): Vec3 {
  const desiredX = finite(desiredVelocity.x);
  const desiredZ = finite(desiredVelocity.z);
  const desiredSpeed = Math.hypot(desiredX, desiredZ);
  if (desiredSpeed <= EPSILON) {
    return { x: 0, y: finite(desiredVelocity.y), z: 0 };
  }

  const forwardX = desiredX / desiredSpeed;
  const forwardZ = desiredZ / desiredSpeed;
  const sideSign = stableSide(self.id);
  const sideX = -forwardZ * sideSign;
  const sideZ = forwardX * sideSign;
  const selfRadius = self.radius ?? 0.32;
  let correctionX = 0;
  let correctionZ = 0;
  let immediateCollision = false;

  for (const neighbor of neighbors) {
    if (neighbor.id === self.id) {
      continue;
    }
    const offsetX = finite(neighbor.position.x) - finite(self.position.x);
    const offsetZ = finite(neighbor.position.z) - finite(self.position.z);
    const distance = Math.hypot(offsetX, offsetZ);
    const neighborRadius = neighbor.radius ?? 0.32;
    const clearance =
      selfRadius +
      neighborRadius +
      (self.role === "porter" ? 0.72 : 0.28) +
      (neighbor.role === "player" ? 0.22 : 0);
    const immediateDistance = (selfRadius + neighborRadius) * 0.58;

    if (distance < immediateDistance) {
      immediateCollision = true;
      const inverseDistance = 1 / Math.max(distance, EPSILON);
      const strength =
        desiredSpeed * (1.25 + (immediateDistance - distance) / immediateDistance);
      correctionX -= offsetX * inverseDistance * strength;
      correctionZ -= offsetZ * inverseDistance * strength;
      continue;
    }

    if (distance < clearance) {
      const inverseDistance = 1 / Math.max(distance, EPSILON);
      const strength =
        desiredSpeed * 0.55 * (1 - distance / Math.max(clearance, EPSILON));
      correctionX -= offsetX * inverseDistance * strength;
      correctionZ -= offsetZ * inverseDistance * strength;
    }

    const relativeVelocityX = finite(neighbor.velocity.x) - desiredX;
    const relativeVelocityZ = finite(neighbor.velocity.z) - desiredZ;
    const relativeSpeedSquared =
      relativeVelocityX * relativeVelocityX +
      relativeVelocityZ * relativeVelocityZ;
    const closestTime =
      relativeSpeedSquared <= EPSILON
        ? 0
        : clamp(
            -(
              offsetX * relativeVelocityX +
              offsetZ * relativeVelocityZ
            ) / relativeSpeedSquared,
            0,
            PREDICTION_SECONDS,
          );
    const predictedX = offsetX + relativeVelocityX * closestTime;
    const predictedZ = offsetZ + relativeVelocityZ * closestTime;
    const predictedDistance = Math.hypot(predictedX, predictedZ);
    if (predictedDistance >= clearance || closestTime <= 0) {
      continue;
    }

    const urgency =
      1 - predictedDistance / Math.max(clearance, EPSILON);
    const porterScale = self.role === "porter" ? 1.55 : 1;
    const playerScale = neighbor.role === "player" ? 1.25 : 1;
    const sideStrength =
      desiredSpeed * (0.32 + urgency * 0.52) * porterScale * playerScale;
    correctionX += sideX * sideStrength;
    correctionZ += sideZ * sideStrength;
    if (neighbor.role === "player") {
      correctionX -= forwardX * desiredSpeed * 0.32;
      correctionZ -= forwardZ * desiredSpeed * 0.32;
    }
  }

  let resultX = desiredX + correctionX;
  let resultZ = desiredZ + correctionZ;
  if (!immediateCollision) {
    const forwardAmount = resultX * forwardX + resultZ * forwardZ;
    if (forwardAmount < 0) {
      resultX -= forwardX * forwardAmount;
      resultZ -= forwardZ * forwardAmount;
    }
  }
  const resultSpeed = Math.hypot(resultX, resultZ);
  const maxSpeed = desiredSpeed * 1.05;
  if (resultSpeed > maxSpeed) {
    const scale = (maxSpeed - Number.EPSILON) / resultSpeed;
    resultX *= scale;
    resultZ *= scale;
  }
  return {
    x: resultX,
    y: finite(desiredVelocity.y),
    z: resultZ,
  };
}

function stableSide(id: string): 1 | -1 {
  let hash = 2166136261;
  for (let index = 0; index < id.length; index += 1) {
    hash = Math.imul(hash ^ id.charCodeAt(index), 16777619);
  }
  return (hash >>> 0) % 2 === 0 ? 1 : -1;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function finite(value: number): number {
  return Number.isFinite(value) ? value : 0;
}
