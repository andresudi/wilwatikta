import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
} from "three";
import type { LandmarkBuild } from "../ActivityAnchorDefinition";
import type { Vec3 } from "../WorldTypes";

const brickMaterial = new MeshStandardMaterial({
  color: "#a34831",
  roughness: 0.98,
  flatShading: true,
});
const darkBrickMaterial = new MeshStandardMaterial({
  color: "#713326",
  roughness: 1,
  flatShading: true,
});

export function buildSplitGate(origin: Vec3): LandmarkBuild {
  const root = new Group();
  root.name = "red-brick-stepped-split-gate";
  root.position.set(origin.x, origin.y, origin.z);
  const colliders = [];

  for (const side of [-1, 1]) {
    const pier = new Group();
    pier.name = side < 0 ? "split-gate-west-pier" : "split-gate-east-pier";
    pier.position.x = side * 6.2;
    const tiers = [
      { y: 0.7, width: 5.8, depth: 5.2, height: 1.4, dark: true },
      { y: 2.4, width: 4.9, depth: 4.5, height: 2.1, dark: false },
      { y: 4.7, width: 4.1, depth: 3.9, height: 2.5, dark: false },
      { y: 6.7, width: 3.4, depth: 3.3, height: 1.5, dark: true },
      { y: 8.1, width: 2.6, depth: 2.7, height: 1.3, dark: false },
      { y: 9.15, width: 1.8, depth: 2.1, height: 0.8, dark: true },
    ] as const;

    for (const tier of tiers) {
      const mesh = new Mesh(
        new BoxGeometry(tier.width, tier.height, tier.depth),
        tier.dark ? darkBrickMaterial : brickMaterial,
      );
      mesh.position.y = tier.y;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      pier.add(mesh);
    }
    root.add(pier);
    colliders.push({
      minX: origin.x + side * 6.2 - 2.9,
      maxX: origin.x + side * 6.2 + 2.9,
      minY: origin.y,
      maxY: origin.y + 9.6,
      minZ: origin.z - 2.6,
      maxZ: origin.z + 2.6,
    });
  }

  return {
    root,
    colliders,
    anchors: [
      {
        id: "split-gate-west-watch",
        kind: "watch",
        position: { x: origin.x - 10.5, y: origin.y, z: origin.z },
        facingRadians: -Math.PI / 2,
        capacity: 1,
        allowedRoles: ["guard"],
        durationSeconds: [14, 36],
      },
      {
        id: "split-gate-east-watch",
        kind: "watch",
        position: { x: origin.x + 10.5, y: origin.y, z: origin.z },
        facingRadians: Math.PI / 2,
        capacity: 1,
        allowedRoles: ["guard"],
        durationSeconds: [14, 36],
      },
    ],
  };
}
