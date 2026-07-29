import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
} from "three";
import type { BoxCollider } from "../../player/PlayerCollision";
import type {
  ActivityAnchorDefinition,
  LandmarkBuild,
} from "../ActivityAnchorDefinition";
import type { Vec3 } from "../WorldTypes";

const bambooWallMaterial = new MeshStandardMaterial({
  color: "#b89963",
  roughness: 1,
  flatShading: true,
});
const timberMaterial = new MeshStandardMaterial({
  color: "#5f3d27",
  roughness: 0.95,
  flatShading: true,
});
const thatchMaterial = new MeshStandardMaterial({
  color: "#a8864c",
  roughness: 1,
  flatShading: true,
});
const wallGeometry = new BoxGeometry(8, 3.2, 6);
const postGeometry = new CylinderGeometry(0.18, 0.23, 3.8, 6);
const roofGeometry = new ConeGeometry(5.4, 2.6, 4, 1);

const HOUSE_OFFSETS = [
  { x: -14, z: -9, yaw: 0.08 },
  { x: 14, z: -7, yaw: -0.12 },
  { x: -16, z: 12, yaw: -0.05 },
  { x: 16, z: 14, yaw: 0.1 },
] as const;

export function buildVillageHouses(origin: Vec3): LandmarkBuild {
  const root = new Group();
  root.name = "timber-bamboo-thatch-village";
  root.position.set(origin.x, origin.y, origin.z);
  const colliders: BoxCollider[] = [];
  const anchors: ActivityAnchorDefinition[] = [];

  for (let index = 0; index < HOUSE_OFFSETS.length; index += 1) {
    const offset = HOUSE_OFFSETS[index]!;
    const house = new Group();
    house.name = `raised-bamboo-house-${index + 1}`;
    house.position.set(offset.x, 0, offset.z);
    house.rotation.y = offset.yaw;

    const wall = new Mesh(wallGeometry, bambooWallMaterial);
    wall.position.y = 2.45;
    wall.castShadow = true;
    wall.receiveShadow = true;
    house.add(wall);

    const roof = new Mesh(roofGeometry, thatchMaterial);
    roof.name = "compact-thatch-hip-roof";
    roof.position.y = 5.3;
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.08, 1, 0.82);
    roof.castShadow = true;
    house.add(roof);

    for (const x of [-3.45, 3.45]) {
      for (const z of [-2.45, 2.45]) {
        const post = new Mesh(postGeometry, timberMaterial);
        post.position.set(x, 1.9, z);
        post.castShadow = true;
        house.add(post);
      }
    }
    root.add(house);

    colliders.push({
      minX: origin.x + offset.x - 4,
      maxX: origin.x + offset.x + 4,
      minY: origin.y,
      maxY: origin.y + 6.7,
      minZ: origin.z + offset.z - 3,
      maxZ: origin.z + offset.z + 3,
    });
    anchors.push({
      id: `village-house-${index + 1}-rest`,
      kind: "rest" as const,
      position: {
        x: origin.x + offset.x,
        y: origin.y,
        z: origin.z + offset.z + 4.2,
      },
      facingRadians: Math.PI,
      capacity: 2,
      allowedRoles: ["resident", "farmer"] as const,
      durationSeconds: [12, 28] as const,
    });
  }

  anchors.push({
    id: "village-lane-conversation",
    kind: "converse",
    position: { x: origin.x, y: origin.y, z: origin.z + 2 },
    facingRadians: 0,
    capacity: 2,
    allowedRoles: ["resident", "farmer", "traveler"],
    durationSeconds: [8, 20],
    pairGroup: "village-lane",
  });
  return { root, colliders, anchors };
}
