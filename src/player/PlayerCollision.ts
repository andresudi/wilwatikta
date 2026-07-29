import type { Vec3 } from "../world/WorldTypes";

export interface BoxCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface CollisionResult {
  position: Vec3;
  collided: boolean;
}

export class PlayerCollision {
  constructor(private readonly colliders: readonly BoxCollider[] = []) {}

  resolve(position: Vec3, radius: number, height: number): CollisionResult {
    const resolved = { ...position };
    let collided = false;

    for (let pass = 0; pass < this.colliders.length; pass += 1) {
      let resolvedThisPass = false;

      for (const collider of this.colliders) {
        const feet = resolved.y;
        const head = feet + height;
        if (head <= collider.minY || feet >= collider.maxY) {
          continue;
        }

        const minX = collider.minX - radius;
        const maxX = collider.maxX + radius;
        const minZ = collider.minZ - radius;
        const maxZ = collider.maxZ + radius;
        if (
          resolved.x <= minX ||
          resolved.x >= maxX ||
          resolved.z <= minZ ||
          resolved.z >= maxZ
        ) {
          continue;
        }

        const contacts = [
          { distance: maxZ - resolved.z, axis: "z" as const, value: maxZ },
          { distance: resolved.z - minZ, axis: "z" as const, value: minZ },
          { distance: resolved.x - minX, axis: "x" as const, value: minX },
          { distance: maxX - resolved.x, axis: "x" as const, value: maxX },
        ];
        let nearest = contacts[0]!;
        for (const contact of contacts.slice(1)) {
          if (contact.distance < nearest.distance - 1e-9) {
            nearest = contact;
          }
        }

        resolved[nearest.axis] = nearest.value;
        collided = true;
        resolvedThisPass = true;
      }

      if (!resolvedThisPass) {
        break;
      }
    }

    return { position: resolved, collided };
  }
}
