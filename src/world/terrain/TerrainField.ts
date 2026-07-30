import { authoredRouteCenterX } from "./AuthoredRoute";
import { WORLD_ROUTE } from "../WorldDefinition";

export class TerrainField {
  constructor(private readonly seed: number) {}

  heightAt(x: number, z: number): number {
    const broad = valueNoise(x * 0.0055, z * 0.0055, this.seed) * 5.4;
    const detail = valueNoise(x * 0.021, z * 0.021, this.seed + 97) * 1.2;
    const volcanicRise =
      smoothstep(75, 360, Math.hypot(x - 210, z + 115)) * 2.8;
    let height = broad + detail + volcanicRise - 1.4;

    const routeDistance = Math.abs(x - authoredRouteCenterX(z));
    height *= smoothstep(4, 15, routeDistance);
    const openingBankDistance = Math.hypot(
      (x - 23) / 10,
      (z - 58) / 18,
    );
    const openingBank =
      (1 - smoothstep(0.2, 1, openingBankDistance)) *
      smoothstep(6, 10, routeDistance) *
      2;
    height += openingBank;

    for (const anchor of LANDMARK_ANCHORS) {
      const distance = Math.hypot(x - anchor.x, z - anchor.z);
      const blend = 1 - smoothstep(anchor.innerRadius, anchor.outerRadius, distance);
      height = height * (1 - blend) + anchor.height * blend;
    }
    const worldRouteDistance = distanceToWorldRoute(x, z);
    height *= smoothstep(5, 17, worldRouteDistance);
    const drainageBlend =
      smoothstep(6.3, 7.3, x) *
      (1 - smoothstep(18.2, 19.4, x)) *
      smoothstep(51.5, 54, z) *
      (1 - smoothstep(69, 71.5, z));
    height = lerp(height, -0.3, drainageBlend);

    return height;
  }
}

interface TerrainAnchor {
  x: number;
  z: number;
  height: number;
  innerRadius: number;
  outerRadius: number;
}

const LANDMARK_ANCHORS: readonly TerrainAnchor[] = [
  { x: 0, z: 0, height: 0, innerRadius: 24, outerRadius: 42 },
  { x: 8, z: -165, height: 0, innerRadius: 24, outerRadius: 40 },
  { x: 132, z: -258, height: 0, innerRadius: 28, outerRadius: 46 },
  { x: 280, z: -210, height: 0, innerRadius: 24, outerRadius: 42 },
  { x: 340, z: -70, height: 0, innerRadius: 18, outerRadius: 32 },
  { x: 250, z: 90, height: 0, innerRadius: 22, outerRadius: 38 },
];

function distanceToWorldRoute(x: number, z: number): number {
  let nearest = Number.POSITIVE_INFINITY;
  for (let index = 1; index < WORLD_ROUTE.length; index += 1) {
    const start = WORLD_ROUTE[index - 1]!;
    const end = WORLD_ROUTE[index]!;
    const deltaX = end.x - start.x;
    const deltaZ = end.z - start.z;
    const lengthSquared = deltaX * deltaX + deltaZ * deltaZ;
    const amount =
      lengthSquared === 0
        ? 0
        : Math.min(
            1,
            Math.max(
              0,
              ((x - start.x) * deltaX + (z - start.z) * deltaZ) /
                lengthSquared,
            ),
          );
    nearest = Math.min(
      nearest,
      Math.hypot(
        x - (start.x + deltaX * amount),
        z - (start.z + deltaZ * amount),
      ),
    );
  }
  return nearest;
}

function valueNoise(x: number, z: number, seed: number): number {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const tx = smootherstep(x - x0);
  const tz = smootherstep(z - z0);
  const a = hashSigned(x0, z0, seed);
  const b = hashSigned(x0 + 1, z0, seed);
  const c = hashSigned(x0, z0 + 1, seed);
  const d = hashSigned(x0 + 1, z0 + 1, seed);
  return lerp(lerp(a, b, tx), lerp(c, d, tx), tz);
}

function hashSigned(x: number, z: number, seed: number): number {
  let value = Math.imul(x, 0x1f123bb5) ^ Math.imul(z, 0x5f356495) ^ seed;
  value = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d);
  value = Math.imul(value ^ (value >>> 12), 0x297a2d39);
  return (((value ^ (value >>> 15)) >>> 0) / 2_147_483_648) - 1;
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function smootherstep(value: number): number {
  return value * value * value * (value * (value * 6 - 15) + 10);
}

function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}
