import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import type { BoxCollider } from "../../player/PlayerCollision";
import type {
  ActivityAnchorDefinition,
  LandmarkBuild,
} from "../ActivityAnchorDefinition";
import type { Vec3 } from "../WorldTypes";
import { createCharacter } from "../../npc/appearance/CharacterFactory";
import { makeVariant } from "../../npc/appearance/CharacterPalette";
import {
  NpcAnimator,
  type NpcClip,
} from "../../npc/animation/NpcAnimator";

const timber = new MeshStandardMaterial({
  color: "#644027",
  roughness: 0.94,
  flatShading: true,
});
const counterMaterial = new MeshStandardMaterial({
  color: "#8a633c",
  roughness: 1,
  flatShading: true,
});
const clothMaterials = ["#a84f3e", "#c48a42", "#647b5c", "#8a5d70"].map(
  (color) =>
    new MeshStandardMaterial({
      color,
      roughness: 0.96,
      flatShading: true,
    }),
);
const basketMaterial = new MeshStandardMaterial({
  color: "#b38b51",
  roughness: 1,
  flatShading: true,
});
const terracotta = new MeshStandardMaterial({
  color: "#a95138",
  roughness: 0.98,
  flatShading: true,
});
const produceMaterials = ["#8b923f", "#bf7440", "#d0a044"].map(
  (color) =>
    new MeshStandardMaterial({ color, roughness: 1, flatShading: true }),
);
const counterGeometry = new BoxGeometry(4.8, 1.05, 1.35);
const clothGeometry = new BoxGeometry(5.4, 0.16, 3.2);
const postGeometry = new CylinderGeometry(0.11, 0.14, 3.6, 5);
const basketGeometry = new CylinderGeometry(0.65, 0.48, 0.55, 10, 1, true);
const vesselGeometry = new CylinderGeometry(0.34, 0.52, 0.9, 8);
const produceGeometry = new IcosahedronGeometry(0.22, 0);

const STALL_OFFSETS = [
  { x: -12, z: -13 },
  { x: -4, z: -13 },
  { x: 4, z: -13 },
  { x: 12, z: -13 },
  { x: -4, z: 0 },
  { x: 17, z: 0 },
  { x: -15, z: 13 },
  { x: -7.5, z: 13 },
  { x: 7.5, z: 13 },
  { x: 15, z: 13 },
] as const;

export interface MarketBuildOptions {
  developmentCharacterLineup?: boolean;
  seed?: number;
}

export function buildMarket(
  origin: Vec3,
  options: MarketBuildOptions = {},
): LandmarkBuild {
  const root = new Group();
  root.name = "busy-unpeopled-market";
  root.position.set(origin.x, origin.y, origin.z);
  const colliders: BoxCollider[] = [];
  const anchors: ActivityAnchorDefinition[] = [];

  for (let index = 0; index < STALL_OFFSETS.length; index += 1) {
    const offset = STALL_OFFSETS[index]!;
    const stall = new Group();
    stall.name = `market-stall-${index + 1}`;
    stall.position.set(offset.x, 0, offset.z);
    const facesNorth = offset.z >= 0;

    const counter = new Mesh(counterGeometry, counterMaterial);
    counter.position.y = 0.75;
    counter.castShadow = true;
    counter.receiveShadow = true;
    stall.add(counter);

    const cloth = new Mesh(
      clothGeometry,
      clothMaterials[index % clothMaterials.length]!,
    );
    cloth.name = "woven-shade-cloth";
    cloth.position.y = 3.35;
    cloth.rotation.z = (index % 2 === 0 ? 1 : -1) * 0.035;
    cloth.castShadow = true;
    stall.add(cloth);

    for (const x of [-2.25, 2.25]) {
      const post = new Mesh(postGeometry, timber);
      post.position.set(x, 1.8, facesNorth ? 1.15 : -1.15);
      post.castShadow = true;
      stall.add(post);
    }

    const basket = new Mesh(basketGeometry, basketMaterial);
    basket.name = "woven-produce-basket";
    basket.position.set(-1.3, 1.5, 0);
    stall.add(basket);
    const vessel = new Mesh(vesselGeometry, terracotta);
    vessel.name = "terracotta-market-vessel";
    vessel.position.set(1.55, 1.55, 0);
    stall.add(vessel);
    for (let produce = 0; produce < 7; produce += 1) {
      const item = new Mesh(
        produceGeometry,
        produceMaterials[(index + produce) % produceMaterials.length]!,
      );
      item.name = "market-produce";
      item.position.set(
        -0.7 + (produce % 4) * 0.46,
        1.42 + Math.floor(produce / 4) * 0.28,
        (produce % 2) * 0.28 - 0.14,
      );
      stall.add(item);
    }
    root.add(stall);

    colliders.push({
      minX: origin.x + offset.x - 2.4,
      maxX: origin.x + offset.x + 2.4,
      minY: origin.y,
      maxY: origin.y + 1.4,
      minZ: origin.z + offset.z - 0.7,
      maxZ: origin.z + offset.z + 0.7,
    });
    const customerZ = offset.z + (facesNorth ? -2.25 : 2.25);
    const vendorZ = offset.z + (facesNorth ? 1.7 : -1.7);
    anchors.push(
      {
        id: `market-stall-${index + 1}-sell`,
        kind: "sell" as const,
        position: {
          x: origin.x + offset.x,
          y: origin.y,
          z: origin.z + vendorZ,
        },
        facingRadians: facesNorth ? 0 : Math.PI,
        capacity: 1,
        allowedRoles: ["vendor"] as const,
        durationSeconds: [18, 45] as const,
      },
      {
        id: `market-stall-${index + 1}-browse`,
        kind: "browse" as const,
        position: {
          x: origin.x + offset.x,
          y: origin.y,
          z: origin.z + customerZ,
        },
        facingRadians: facesNorth ? Math.PI : 0,
        capacity: 2,
        allowedRoles: ["buyer", "traveler"] as const,
        durationSeconds: [7, 18] as const,
      },
    );
  }

  anchors.push({
    id: "market-porter-unload",
    kind: "unload",
    position: { x: origin.x - 22, y: origin.y, z: origin.z + 5 },
    facingRadians: -Math.PI / 2,
    capacity: 2,
    allowedRoles: ["porter"],
    durationSeconds: [8, 16],
  });
  if (options.developmentCharacterLineup) {
    root.add(createDevelopmentCharacterLineup(options.seed ?? 1365));
  }
  return { root, colliders, anchors };
}

function createDevelopmentCharacterLineup(seed: number): Group {
  const lineup = new Group();
  lineup.name = "development-character-lineup";
  const poses: readonly NpcClip[] = [
    "idle",
    "browse",
    "carry",
    "arrange",
    "talk",
    "craft",
  ];
  const hairStyles = [
    "tied",
    "cropped",
    "covered",
    "tied",
    "covered",
    "cropped",
  ] as const;
  const accessories = [
    "basket",
    "pole-load",
    "vessel",
    "tool",
    "none",
    "basket",
  ] as const;
  const heights = [1.52, 1.64, 1.76, 1.58, 1.7, 1.61] as const;
  const positions = [
    [-24.5, 13.75],
    [-23.5, 15.34],
    [-22.55, 16.13],
    [-21.58, 17.72],
    [-20.62, 18.51],
    [-19.64, 20.09],
  ] as const;

  for (let index = 0; index < positions.length; index += 1) {
    const variant = {
      ...makeVariant(seed + index * 97),
      height: heights[index]!,
      hairStyle: hairStyles[index]!,
      accessory: accessories[index]!,
    };
    const rig = createCharacter(variant);
    rig.root.name = `lineup-villager-${index + 1}`;
    rig.root.position.set(positions[index]![0], 0, positions[index]![1]);
    rig.root.rotation.y = -0.88 + (index - 2.5) * 0.045;
    NpcAnimator.apply(rig, poses[index]!, 0.12 + index * 0.09, 0.7);
    lineup.add(rig.root);
  }
  return lineup;
}

export function buildCraftYard(origin: Vec3): LandmarkBuild {
  const root = new Group();
  root.name = "terracotta-craft-yard";
  root.position.set(origin.x, origin.y, origin.z);
  const kilnMaterial = new MeshStandardMaterial({
    color: "#91442f",
    roughness: 1,
    flatShading: true,
  });
  const clayMaterial = new MeshStandardMaterial({
    color: "#c26d4d",
    roughness: 1,
    flatShading: true,
  });

  const kiln = new Mesh(
    new CylinderGeometry(3.4, 4.2, 5.8, 10),
    kilnMaterial,
  );
  kiln.name = "stepped-terracotta-kiln";
  kiln.position.set(-9, 2.9, 2);
  kiln.castShadow = true;
  root.add(kiln);

  const workTable = new Mesh(new BoxGeometry(8, 1.1, 2.8), counterMaterial);
  workTable.name = "clay-working-table";
  workTable.position.set(5, 0.8, -4);
  workTable.castShadow = true;
  root.add(workTable);

  for (let index = 0; index < 14; index += 1) {
    const vessel = new Mesh(
      new CylinderGeometry(
        0.35 + (index % 3) * 0.12,
        0.55 + (index % 2) * 0.12,
        0.8 + (index % 4) * 0.24,
        8,
      ),
      index % 3 === 0 ? terracotta : clayMaterial,
    );
    vessel.name = "drying-terracotta-vessel";
    vessel.position.set(
      -1 + (index % 7) * 1.5,
      0.5 + (index % 4) * 0.12,
      4.5 + Math.floor(index / 7) * 1.8,
    );
    vessel.castShadow = true;
    root.add(vessel);
  }

  const clayPile = new Mesh(new SphereGeometry(1.5, 8, 5), clayMaterial);
  clayPile.name = "prepared-clay";
  clayPile.scale.y = 0.45;
  clayPile.position.set(4, 0.65, -8);
  root.add(clayPile);

  return {
    root,
    colliders: [
      {
        minX: origin.x - 13.2,
        maxX: origin.x - 4.8,
        minY: origin.y,
        maxY: origin.y + 5.8,
        minZ: origin.z - 2.2,
        maxZ: origin.z + 6.2,
      },
      {
        minX: origin.x + 1,
        maxX: origin.x + 9,
        minY: origin.y,
        maxY: origin.y + 1.5,
        minZ: origin.z - 5.4,
        maxZ: origin.z - 2.6,
      },
    ],
    anchors: [
      {
        id: "craft-yard-wheel",
        kind: "craft",
        position: { x: origin.x, y: origin.y, z: origin.z - 4 },
        facingRadians: -Math.PI / 2,
        capacity: 2,
        allowedRoles: ["craft-worker"],
        durationSeconds: [16, 38],
      },
      {
        id: "craft-yard-watch-kiln",
        kind: "watch",
        position: { x: origin.x - 9, y: origin.y, z: origin.z - 4 },
        facingRadians: 0,
        capacity: 1,
        allowedRoles: ["craft-worker", "guard"],
        durationSeconds: [8, 22],
      },
    ],
  };
}
