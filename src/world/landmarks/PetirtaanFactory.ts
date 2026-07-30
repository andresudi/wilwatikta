import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
} from "three";
import type { LandmarkBuild } from "../ActivityAnchorDefinition";
import type { Vec3 } from "../WorldTypes";

const brick = new MeshStandardMaterial({
  color: "#ad5538",
  emissive: "#32150f",
  emissiveIntensity: 0.08,
  roughness: 0.88,
  flatShading: true,
});
const darkBrick = new MeshStandardMaterial({
  color: "#7d3d2c",
  emissive: "#29110c",
  emissiveIntensity: 0.08,
  roughness: 0.92,
  flatShading: true,
});
const stone = new MeshStandardMaterial({
  color: "#91836a",
  roughness: 0.86,
  flatShading: true,
});
const water = new MeshBasicMaterial({
  color: "#3f766f",
  transparent: true,
  opacity: 0.94,
});

interface DetailBlock {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
}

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

  const brickMasonry: DetailBlock[] = [
    block(0, 0.6, 5.8, 18, 1.2, 1.4),
    // The taller rear mass gives the spout a clear principal focus. It is a
    // restrained Candi Tikus-inspired composite, not a literal reconstruction.
    block(0, 1.65, 5.45, 4.6, 2.1, 2.3),
    block(0, 3.17, 5.45, 3.5, 1.05, 2),
    block(0, 4.02, 5.45, 2.4, 0.65, 1.7),
  ];
  const capCourses: DetailBlock[] = [
    block(0, 1.24, 5.8, 18.5, 0.16, 1.7),
    block(0, 2.74, 5.45, 5, 0.18, 2.58),
    block(0, 3.72, 5.45, 3.88, 0.16, 2.25),
    block(0, 4.4, 5.45, 2.78, 0.16, 2),
  ];

  for (const side of [-1, 1]) {
    brickMasonry.push(
      block(side * 8.8, 0.6, 0, 1.4, 1.2, 12.8),
      block(side * 6.35, 0.45, -5.8, 5.3, 0.9, 1.4),
      block(side * 8.8, 1.58, 5.8, 2.35, 1.95, 2.35),
      block(side * 8.8, 2.72, 5.8, 1.72, 0.55, 1.72),
    );
    capCourses.push(
      block(side * 8.8, 1.24, 0, 1.7, 0.16, 13.2),
      block(side * 6.35, 0.94, -5.8, 5.55, 0.16, 1.7),
      block(side * 8.8, 2.59, 5.8, 2.7, 0.17, 2.7),
      block(side * 8.8, 3.03, 5.8, 2.08, 0.16, 2.08),
    );
  }

  const stoneDetails: DetailBlock[] = [
    block(0, 1.4, 4.05, 1.2, 1.1, 2.1),
    block(-8.05, 0.27, 0, 0.55, 0.22, 10.2),
    block(8.05, 0.27, 0, 0.55, 0.22, 10.2),
    block(0, 0.27, 4.82, 15.6, 0.22, 0.55),
    block(-5.45, 0.27, -4.82, 5.05, 0.22, 0.55),
    block(5.45, 0.27, -4.82, 5.05, 0.22, 0.55),
  ];
  for (let step = 0; step < 4; step += 1) {
    stoneDetails.push(
      block(
        0,
        0.76 - step * 0.2,
        -5.1 + step * 0.72,
        5 - step * 0.7,
        0.28,
        1.2,
      ),
    );
  }

  root.add(
    createDetailBatch("petirtaan-brick-masonry", brickMasonry, brick),
    createDetailBatch("petirtaan-dark-brick-caps", capCourses, darkBrick),
    createDetailBatch("petirtaan-stone-details", stoneDetails, stone),
  );

  return {
    root,
    colliders: [
      bounds(origin, -9, 9, 5.1, 6.5, 1.2),
      bounds(origin, -9.5, -8.1, -6.4, 6.4, 1.2),
      bounds(origin, 8.1, 9.5, -6.4, 6.4, 1.2),
      bounds(origin, -9, -3.7, -6.5, -5.1, 0.95),
      bounds(origin, 3.7, 9, -6.5, -5.1, 0.95),
      bounds(origin, -8, 8, -5, 5, 0.5),
      bounds(origin, -2.3, 2.3, 4.3, 6.6, 4.5),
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

function block(
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
): DetailBlock {
  return { x, y, z, width, height, depth };
}

function createDetailBatch(
  name: string,
  blocks: readonly DetailBlock[],
  material: MeshStandardMaterial,
): InstancedMesh {
  const mesh = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    material,
    blocks.length,
  );
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const transform = new Object3D();
  blocks.forEach((detail, index) => {
    transform.position.set(detail.x, detail.y, detail.z);
    transform.scale.set(detail.width, detail.height, detail.depth);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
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
