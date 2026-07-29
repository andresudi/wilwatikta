export class TerrainField {
  constructor(private readonly seed: number) {}

  heightAt(x: number, z: number): number {
    const broad = valueNoise(x * 0.0055, z * 0.0055, this.seed) * 5.4;
    const detail = valueNoise(x * 0.021, z * 0.021, this.seed + 97) * 1.2;
    const volcanicRise =
      smoothstep(75, 360, Math.hypot(x - 210, z + 115)) * 2.8;
    let height = broad + detail + volcanicRise - 1.4;

    const routeDistance = Math.abs(x - routeCenterX(z));
    height *= smoothstep(4, 15, routeDistance);

    for (const anchor of LANDMARK_ANCHORS) {
      const distance = Math.hypot(x - anchor.x, z - anchor.z);
      const blend = 1 - smoothstep(anchor.innerRadius, anchor.outerRadius, distance);
      height = height * (1 - blend) + anchor.height * blend;
    }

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
  { x: 0, z: 0, height: 0, innerRadius: 6, outerRadius: 22 },
  { x: -76, z: -150, height: 1.2, innerRadius: 16, outerRadius: 42 },
  { x: 88, z: -236, height: 2.4, innerRadius: 22, outerRadius: 54 },
];

function routeCenterX(z: number): number {
  return Math.sin(z * 0.008) * 3.2 + Math.sin(z * 0.019) * 1.1;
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
