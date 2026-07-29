import type {
  RouteZonePoint,
  ZoneDefinition,
} from "../WorldDefinition";
import type { Vec3, ZoneId } from "../WorldTypes";

export class ZoneTracker {
  constructor(
    private readonly zones: readonly ZoneDefinition[],
    private readonly routeZonePoints: readonly RouteZonePoint[],
  ) {}

  zoneAt(position: Vec3): ZoneId {
    const containing = this.zones
      .filter(
        (zone) =>
          position.x > zone.minX &&
          position.x < zone.maxX &&
          position.z > zone.minZ &&
          position.z < zone.maxZ,
      )
      .sort(
        (left, right) =>
          zoneArea(left) - zoneArea(right) ||
          left.id.localeCompare(right.id),
      );

    if (containing[0]) {
      return containing[0].id;
    }

    let nearest = this.routeZonePoints[0];
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const candidate of this.routeZonePoints) {
      const candidateDistance = Math.hypot(
        position.x - candidate.position.x,
        position.z - candidate.position.z,
      );
      if (candidateDistance < nearestDistance) {
        nearest = candidate;
        nearestDistance = candidateDistance;
      }
    }
    return nearest?.zone ?? "paddies";
  }
}

function zoneArea(zone: ZoneDefinition): number {
  return (zone.maxX - zone.minX) * (zone.maxZ - zone.minZ);
}
