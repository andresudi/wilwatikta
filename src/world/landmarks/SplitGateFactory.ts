import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
} from "three";
import type { LandmarkBuild } from "../ActivityAnchorDefinition";
import type { Vec3 } from "../WorldTypes";

const brickMaterial = new MeshStandardMaterial({
  color: "#b85a37",
  emissive: "#35160f",
  emissiveIntensity: 0.08,
  roughness: 0.86,
  flatShading: true,
});
const darkBrickMaterial = new MeshStandardMaterial({
  color: "#84402d",
  emissive: "#2b120d",
  emissiveIntensity: 0.08,
  roughness: 0.9,
  flatShading: true,
});
const pavingMaterial = new MeshStandardMaterial({
  color: "#85735b",
  roughness: 0.9,
  flatShading: true,
});

interface MasonryBlock {
  x: number;
  y: number;
  z?: number;
  width: number;
  height: number;
  depth: number;
  dark?: boolean;
}

export function buildSplitGate(origin: Vec3): LandmarkBuild {
  const root = new Group();
  root.name = "red-brick-stepped-split-gate";
  root.position.set(origin.x, origin.y, origin.z);
  const colliders = [];
  const masonry: MasonryBlock[] = [];

  for (const side of [-1, 1]) {
    const tiers = [
      { y: 0.7, width: 5.8, depth: 5.2, height: 1.4, dark: true },
      { y: 2.4, width: 4.9, depth: 4.5, height: 2.1, dark: false },
      { y: 4.7, width: 4.1, depth: 3.9, height: 2.5, dark: false },
      { y: 6.7, width: 3.4, depth: 3.3, height: 1.5, dark: true },
      { y: 8.1, width: 2.6, depth: 2.7, height: 1.3, dark: false },
      { y: 9.15, width: 1.8, depth: 2.1, height: 0.8, dark: true },
    ] as const;

    for (const tier of tiers) {
      masonry.push({ x: side * 6.2, ...tier });
    }

    // Thin projecting courses break up the tall mass without closing the split.
    masonry.push(
      {
        x: side * 6.2,
        y: 3.43,
        width: 5.35,
        height: 0.2,
        depth: 4.85,
        dark: true,
      },
      {
        x: side * 6.2,
        y: 5.94,
        width: 4.55,
        height: 0.2,
        depth: 4.25,
        dark: true,
      },
      {
        x: side * 6.2,
        y: 9.58,
        width: 2.15,
        height: 0.2,
        depth: 2.35,
        dark: true,
      },
      // Low outward wings visually seat the gate in the landscape while
      // preserving the 6.6 m clear center passage used by the authored route.
      {
        x: side * 10.8,
        y: 1.2,
        width: 3.4,
        height: 2.4,
        depth: 4.2,
      },
      {
        x: side * 10.8,
        y: 2.43,
        width: 3.7,
        height: 0.18,
        depth: 4.45,
        dark: true,
      },
      {
        x: side * 14.1,
        y: 0.72,
        width: 3.2,
        height: 1.44,
        depth: 3.7,
      },
      {
        x: side * 14.1,
        y: 1.47,
        width: 3.45,
        height: 0.16,
        depth: 3.95,
        dark: true,
      },
    );

    colliders.push({
      minX: origin.x + side * 6.2 - 2.9,
      maxX: origin.x + side * 6.2 + 2.9,
      minY: origin.y,
      maxY: origin.y + 9.6,
      minZ: origin.z - 2.6,
      maxZ: origin.z + 2.6,
    });
    colliders.push({
      minX: origin.x + side * 12.4 - (side < 0 ? 3.3 : 3.3),
      maxX: origin.x + side * 12.4 + (side < 0 ? 3.3 : 3.3),
      minY: origin.y,
      maxY: origin.y + 2.52,
      minZ: origin.z - 2.23,
      maxZ: origin.z + 2.23,
    });
  }

  root.add(
    createMasonryBatch(
      "split-gate-light-masonry",
      masonry.filter((block) => !block.dark),
      brickMaterial,
    ),
    createMasonryBatch(
      "split-gate-dark-masonry",
      masonry.filter((block) => block.dark),
      darkBrickMaterial,
    ),
    createPassagePaving(),
  );

  return {
    root,
    colliders,
    anchors: [
      {
        id: "split-gate-west-watch",
        kind: "watch",
        position: { x: origin.x - 18, y: origin.y, z: origin.z },
        facingRadians: -Math.PI / 2,
        capacity: 1,
        allowedRoles: ["guard"],
        durationSeconds: [14, 36],
      },
      {
        id: "split-gate-east-watch",
        kind: "watch",
        position: { x: origin.x + 18, y: origin.y, z: origin.z },
        facingRadians: Math.PI / 2,
        capacity: 1,
        allowedRoles: ["guard"],
        durationSeconds: [14, 36],
      },
    ],
  };
}

function createMasonryBatch(
  name: string,
  blocks: readonly MasonryBlock[],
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
  blocks.forEach((block, index) => {
    transform.position.set(block.x, block.y, block.z ?? 0);
    transform.scale.set(block.width, block.height, block.depth);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

function createPassagePaving(): InstancedMesh {
  const slabPositions = [-9, -4.5, 0, 4.5, 9] as const;
  const paving = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    pavingMaterial,
    slabPositions.length,
  );
  paving.name = "split-gate-passage-paving";
  paving.receiveShadow = true;

  const transform = new Object3D();
  slabPositions.forEach((z, index) => {
    transform.position.set(0, 0.04, z);
    transform.scale.set(6.35, 0.08, 4.25);
    transform.updateMatrix();
    paving.setMatrixAt(index, transform.matrix);
  });
  paving.instanceMatrix.needsUpdate = true;
  return paving;
}
