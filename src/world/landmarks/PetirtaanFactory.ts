import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
} from "three";
import type { LandmarkBuild } from "../ActivityAnchorDefinition";
import type { Vec3 } from "../WorldTypes";

const brick = new MeshStandardMaterial({
  color: "#8f4633",
  roughness: 1,
  flatShading: true,
});
const stone = new MeshStandardMaterial({
  color: "#796d5b",
  roughness: 0.96,
  flatShading: true,
});
const water = new MeshBasicMaterial({
  color: "#3f766f",
  transparent: true,
  opacity: 0.9,
});

export function buildPetirtaan(origin: Vec3): LandmarkBuild {
  const root = new Group();
  root.name = "petirtaan-inspired-water-enclosure";
  root.position.set(origin.x, origin.y, origin.z);

  const pool = new Mesh(new PlaneGeometry(16, 10), water);
  pool.name = "enclosed-sanctuary-water";
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.18;
  pool.receiveShadow = true;
  root.add(pool);

  const northWall = createWall(18, 1.2, 1.4);
  northWall.position.set(0, 0.6, 5.8);
  root.add(northWall);
  for (const side of [-1, 1]) {
    const sideWall = createWall(1.4, 1.2, 12.8);
    sideWall.position.set(side * 8.8, 0.6, 0);
    root.add(sideWall);
    const entranceWall = createWall(5.3, 1.2, 1.4);
    entranceWall.position.set(side * 6.35, 0.6, -5.8);
    root.add(entranceWall);
  }

  for (let step = 0; step < 4; step += 1) {
    const stair = new Mesh(
      new BoxGeometry(5 - step * 0.7, 0.28, 1.2),
      stone,
    );
    stair.name = "water-access-step";
    stair.position.set(0, 0.14 + step * 0.24, -5.1 + step * 0.72);
    stair.castShadow = true;
    stair.receiveShadow = true;
    root.add(stair);
  }

  const spout = new Mesh(new BoxGeometry(1.2, 1.1, 2.1), stone);
  spout.name = "simple-stone-water-spout";
  spout.position.set(0, 1.4, 4.7);
  spout.castShadow = true;
  root.add(spout);

  return {
    root,
    colliders: [
      bounds(origin, -9, 9, 5.1, 6.5, 1.2),
      bounds(origin, -9.5, -8.1, -6.4, 6.4, 1.2),
      bounds(origin, 8.1, 9.5, -6.4, 6.4, 1.2),
      bounds(origin, -9, -3.7, -6.5, -5.1, 1.2),
      bounds(origin, 3.7, 9, -6.5, -5.1, 1.2),
      bounds(origin, -8, 8, -5, 5, 0.5),
    ],
    anchors: [
      {
        id: "petirtaan-fetch-water",
        kind: "fetch-water",
        position: { x: origin.x, y: origin.y, z: origin.z - 7.4 },
        facingRadians: 0,
        capacity: 1,
        allowedRoles: ["resident", "traveler"],
        durationSeconds: [10, 24],
      },
      {
        id: "petirtaan-rest",
        kind: "rest",
        position: { x: origin.x - 12, y: origin.y, z: origin.z + 2 },
        facingRadians: -Math.PI / 2,
        capacity: 2,
        allowedRoles: ["resident", "traveler"],
        durationSeconds: [18, 42],
      },
    ],
  };
}

function createWall(width: number, height: number, depth: number): Mesh {
  const mesh = new Mesh(new BoxGeometry(width, height, depth), brick);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function bounds(
  origin: Vec3,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  height: number,
) {
  return {
    minX: origin.x + minX,
    maxX: origin.x + maxX,
    minY: origin.y,
    maxY: origin.y + height,
    minZ: origin.z + minZ,
    maxZ: origin.z + maxZ,
  };
}
