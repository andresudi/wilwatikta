import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  TorusGeometry,
} from "three";
import {
  type CharacterVariant,
} from "./CharacterPalette";

export type { CharacterVariant } from "./CharacterPalette";

export interface CharacterRig {
  root: Group;
  body: Group;
  joints: Record<
    "hips" | "head" | "leftArm" | "rightArm" | "leftLeg" | "rightLeg",
    Group
  >;
  sockets: Record<"leftHand" | "rightHand" | "shoulder" | "head", Object3D>;
}

const REFERENCE_HEIGHT = 1.68;
const HAIR_COLOR = 0x201b18;
const EYE_COLOR = 0x241c18;
const WOOD_COLOR = 0x5e3d26;
const BASKET_COLOR = 0x9a7442;
const TERRACOTTA_COLOR = 0xa5543b;
const CORD_COLOR = 0x6c4c30;

const geometries = {
  torso: new CylinderGeometry(0.205, 0.255, 0.48, 7, 2, false),
  upperDrape: new CylinderGeometry(0.218, 0.264, 0.43, 7, 1, false),
  sash: new BoxGeometry(0.105, 0.55, 0.275, 1, 2, 1),
  lowerBody: new CylinderGeometry(0.19, 0.215, 0.48, 7, 1, false),
  wrappedCloth: new CylinderGeometry(0.275, 0.335, 0.64, 8, 2, false),
  clothPanel: new BoxGeometry(0.22, 0.55, 0.035, 1, 2, 1),
  head: new DodecahedronGeometry(0.19, 0),
  cheek: new BoxGeometry(0.13, 0.09, 0.025),
  nose: new ConeGeometry(0.026, 0.07, 4),
  eye: new IcosahedronGeometry(0.014, 0),
  neck: new CylinderGeometry(0.07, 0.08, 0.11, 6),
  upperArm: new CylinderGeometry(0.065, 0.078, 0.29, 6),
  forearm: new CylinderGeometry(0.052, 0.065, 0.27, 6),
  hand: new DodecahedronGeometry(0.072, 0),
  thigh: new CylinderGeometry(0.085, 0.105, 0.36, 6),
  shin: new CylinderGeometry(0.065, 0.08, 0.3, 6),
  foot: new BoxGeometry(0.13, 0.09, 0.25, 1, 1, 2),
  hairCap: new SphereGeometry(0.196, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2),
  hairBun: new IcosahedronGeometry(0.09, 1),
  tiedHair: new CylinderGeometry(0.035, 0.05, 0.15, 5),
  headWrap: new CylinderGeometry(0.205, 0.215, 0.15, 8),
  headWrapTail: new BoxGeometry(0.12, 0.24, 0.035),
  basket: new CylinderGeometry(0.18, 0.13, 0.2, 8, 1, false),
  basketHandle: new TorusGeometry(0.15, 0.018, 4, 8, Math.PI),
  pole: new CylinderGeometry(0.018, 0.025, 1.35, 6),
  poleBundle: new CylinderGeometry(0.13, 0.1, 0.22, 7),
  vessel: new CylinderGeometry(0.1, 0.15, 0.24, 8),
  vesselNeck: new CylinderGeometry(0.065, 0.085, 0.09, 8),
  toolHandle: new CylinderGeometry(0.025, 0.032, 0.56, 6),
  toolBlade: new BoxGeometry(0.17, 0.06, 0.035),
} as const;

const materialPool = new Map<number, MeshStandardMaterial>();

function material(color: number): MeshStandardMaterial {
  let shared = materialPool.get(color);
  if (!shared) {
    shared = new MeshStandardMaterial({
      color,
      roughness: 0.93,
      metalness: 0,
      flatShading: true,
    });
    materialPool.set(color, shared);
  }
  return shared;
}

export function createCharacter(variant: CharacterVariant): CharacterRig {
  const root = new Group();
  root.name = `volumetric-character-${variant.seed}`;
  const heightScale = variant.height / REFERENCE_HEIGHT;
  root.scale.setScalar(heightScale);
  root.userData.seed = variant.seed;
  root.userData.hairStyle = variant.hairStyle;
  root.userData.accessory = variant.accessory;
  root.userData.height = variant.height;
  root.userData.shoulderScale = variant.shoulderScale;

  const hips = pivot("hips", 0, 0.76, 0);
  root.add(hips);

  const body = new Group();
  body.name = "character-body";
  hips.add(body);

  const lowerBody = mesh(
    "lower-body-volume",
    geometries.lowerBody,
    material(variant.skin),
    0,
    -0.17,
    0,
  );
  body.add(lowerBody);

  const wrappedCloth = mesh(
    "wrapped-lower-cloth",
    geometries.wrappedCloth,
    material(variant.wrappedCloth),
    0,
    -0.24,
    0,
  );
  body.add(wrappedCloth);
  const clothPanel = mesh(
    "wrapped-cloth-overlap",
    geometries.clothPanel,
    material(adjustColor(variant.wrappedCloth, 0.86)),
    0.055,
    -0.24,
    0.322,
  );
  clothPanel.rotation.z = -0.04;
  body.add(clothPanel);

  const torso = pivot("torso-pivot", 0, 0.04, 0);
  body.add(torso);
  const torsoCore = mesh(
    "faceted-torso",
    geometries.torso,
    material(variant.skin),
    0,
    0.22,
    0,
  );
  torsoCore.scale.x = variant.shoulderScale;
  torso.add(torsoCore);
  const upperDrape = mesh(
    "upper-drape",
    geometries.upperDrape,
    material(variant.upperCloth),
    0,
    0.2,
    0,
  );
  upperDrape.scale.x = variant.shoulderScale;
  torso.add(upperDrape);
  const sash = mesh(
    "cross-body-cloth-layer",
    geometries.sash,
    material(adjustColor(variant.upperCloth, 1.1)),
    0.055,
    0.22,
    0.02,
  );
  sash.rotation.z = -0.42;
  torso.add(sash);

  const neck = pivot("neck-pivot", 0, 0.5, 0);
  torso.add(neck);
  neck.add(
    mesh(
      "faceted-neck",
      geometries.neck,
      material(variant.skin),
      0,
      0,
      0,
    ),
  );
  const head = pivot("head", 0, 0.17, 0);
  neck.add(head);
  head.add(
    mesh(
      "faceted-head",
      geometries.head,
      material(variant.skin),
      0,
      0,
      0,
    ),
  );
  addFace(head, variant.skin);
  addHair(head, variant.hairStyle, variant.upperCloth);

  const leftArm = createArm(
    "left",
    -0.245 * variant.shoulderScale,
    torso,
    variant.skin,
  );
  const rightArm = createArm(
    "right",
    0.245 * variant.shoulderScale,
    torso,
    variant.skin,
  );
  const leftLeg = createLeg("left", -0.13, hips, variant.skin);
  const rightLeg = createLeg("right", 0.13, hips, variant.skin);

  const shoulder = new Object3D();
  shoulder.name = "shoulder-socket";
  shoulder.position.set(0, 0.43, 0.02);
  torso.add(shoulder);
  const headSocket = new Object3D();
  headSocket.name = "head-socket";
  headSocket.position.set(0, 0.2, 0);
  head.add(headSocket);

  const rig: CharacterRig = {
    root,
    body,
    joints: {
      hips,
      head,
      leftArm: leftArm.pivot,
      rightArm: rightArm.pivot,
      leftLeg: leftLeg.pivot,
      rightLeg: rightLeg.pivot,
    },
    sockets: {
      leftHand: leftArm.handSocket,
      rightHand: rightArm.handSocket,
      shoulder,
      head: headSocket,
    },
  };
  attachAccessory(rig, variant.accessory);
  return rig;
}

function createArm(
  side: "left" | "right",
  x: number,
  torso: Group,
  skin: number,
): { pivot: Group; handSocket: Object3D } {
  const pivotGroup = pivot(`${side}Arm`, x, 0.42, 0);
  torso.add(pivotGroup);
  pivotGroup.add(
    mesh(
      `${side}-upper-arm-form`,
      geometries.upperArm,
      material(skin),
      0,
      -0.145,
      0,
    ),
  );
  const forearm = pivot(`${side}-forearm`, 0, -0.29, 0);
  pivotGroup.add(forearm);
  forearm.add(
    mesh(
      `${side}-forearm-form`,
      geometries.forearm,
      material(skin),
      0,
      -0.135,
      0,
    ),
  );
  const handSocket = new Object3D();
  handSocket.name = `${side}-hand-socket`;
  handSocket.position.set(0, -0.3, 0);
  forearm.add(handSocket);
  handSocket.add(
    mesh(
      `${side}-hand-form`,
      geometries.hand,
      material(skin),
      0,
      0,
      0,
    ),
  );
  return { pivot: pivotGroup, handSocket };
}

function createLeg(
  side: "left" | "right",
  x: number,
  hips: Group,
  skin: number,
): { pivot: Group } {
  const pivotGroup = pivot(`${side}Leg`, x, -0.04, 0);
  hips.add(pivotGroup);
  pivotGroup.add(
    mesh(
      `${side}-thigh-form`,
      geometries.thigh,
      material(skin),
      0,
      -0.18,
      0,
    ),
  );
  const shin = mesh(
    `${side}-shin-form`,
    geometries.shin,
    material(skin),
    0,
    -0.48,
    0,
  );
  pivotGroup.add(shin);
  const foot = pivot(`${side}-foot`, 0, -0.65, 0.075);
  pivotGroup.add(foot);
  foot.add(
    mesh(
      `${side}-foot-form`,
      geometries.foot,
      material(skin),
      0,
      0,
      0.035,
    ),
  );
  return { pivot: pivotGroup };
}

function addFace(head: Group, skin: number): void {
  const cheek = mesh(
    "restrained-face-plane",
    geometries.cheek,
    material(adjustColor(skin, 1.04)),
    0,
    -0.02,
    0.174,
  );
  head.add(cheek);
  const nose = mesh(
    "small-faceted-nose",
    geometries.nose,
    material(adjustColor(skin, 0.93)),
    0,
    0.005,
    0.21,
  );
  nose.rotation.x = Math.PI / 2;
  head.add(nose);
  for (const x of [-0.058, 0.058]) {
    head.add(
      mesh(
        x < 0 ? "left-eye-detail" : "right-eye-detail",
        geometries.eye,
        material(EYE_COLOR),
        x,
        0.045,
        0.185,
      ),
    );
  }
}

function addHair(
  head: Group,
  hairStyle: CharacterVariant["hairStyle"],
  clothColor: number,
): void {
  if (hairStyle === "covered") {
    const wrap = mesh(
      "wrapped-head-covering",
      geometries.headWrap,
      material(clothColor),
      0,
      0.145,
      0,
    );
    head.add(wrap);
    head.add(
      mesh(
        "head-covering-tail",
        geometries.headWrapTail,
        material(clothColor),
        0.09,
        0.045,
        -0.175,
      ),
    );
    return;
  }

  const cap = mesh(
    hairStyle === "tied" ? "tied-hair-cap" : "cropped-hair-cap",
    geometries.hairCap,
    material(HAIR_COLOR),
    0,
    0.08,
    0,
  );
  head.add(cap);
  if (hairStyle === "tied") {
    head.add(
      mesh(
        "tied-hair-bun",
        geometries.hairBun,
        material(HAIR_COLOR),
        0,
        0.2,
        -0.1,
      ),
    );
    const tie = mesh(
      "tied-hair-knot",
      geometries.tiedHair,
      material(HAIR_COLOR),
      0,
      0.27,
      -0.1,
    );
    tie.rotation.z = 0.15;
    head.add(tie);
  }
}

function attachAccessory(
  rig: CharacterRig,
  accessory: CharacterVariant["accessory"],
): void {
  if (accessory === "none") return;
  if (accessory === "basket") {
    const basket = new Group();
    basket.name = "woven-hand-basket";
    basket.position.set(0.04, -0.16, 0.04);
    basket.add(
      mesh(
        "basket-body",
        geometries.basket,
        material(BASKET_COLOR),
        0,
        -0.08,
        0,
      ),
    );
    const handle = mesh(
      "basket-handle",
      geometries.basketHandle,
      material(CORD_COLOR),
      0,
      0.03,
      0,
    );
    handle.rotation.x = Math.PI / 2;
    basket.add(handle);
    rig.sockets.rightHand.add(basket);
    return;
  }
  if (accessory === "pole-load") {
    const poleLoad = new Group();
    poleLoad.name = "shoulder-carry-pole";
    poleLoad.position.set(0, 0.02, 0);
    const pole = mesh(
      "carry-pole",
      geometries.pole,
      material(WOOD_COLOR),
      0,
      0,
      0,
    );
    pole.rotation.z = Math.PI / 2;
    poleLoad.add(pole);
    for (const x of [-0.52, 0.52]) {
      const load = mesh(
        x < 0 ? "left-pole-bundle" : "right-pole-bundle",
        geometries.poleBundle,
        material(BASKET_COLOR),
        x,
        -0.16,
        0,
      );
      poleLoad.add(load);
    }
    rig.sockets.shoulder.add(poleLoad);
    return;
  }
  if (accessory === "vessel") {
    const vessel = new Group();
    vessel.name = "terracotta-hand-vessel";
    vessel.position.set(0, -0.17, 0.06);
    vessel.add(
      mesh(
        "vessel-body",
        geometries.vessel,
        material(TERRACOTTA_COLOR),
        0,
        -0.08,
        0,
      ),
    );
    vessel.add(
      mesh(
        "vessel-neck",
        geometries.vesselNeck,
        material(TERRACOTTA_COLOR),
        0,
        0.07,
        0,
      ),
    );
    rig.sockets.leftHand.add(vessel);
    return;
  }

  const tool = new Group();
  tool.name = "wooden-hand-tool";
  tool.position.set(0, -0.18, 0);
  const handle = mesh(
    "tool-handle",
    geometries.toolHandle,
    material(WOOD_COLOR),
    0,
    -0.12,
    0,
  );
  handle.rotation.z = -0.18;
  tool.add(handle);
  const blade = mesh(
    "tool-blade",
    geometries.toolBlade,
    material(0x625a4b),
    -0.05,
    -0.4,
    0,
  );
  blade.rotation.z = -0.18;
  tool.add(blade);
  rig.sockets.rightHand.add(tool);
}

function pivot(name: string, x: number, y: number, z: number): Group {
  const group = new Group();
  group.name = name;
  group.position.set(x, y, z);
  return group;
}

function mesh(
  name: string,
  geometry: Mesh["geometry"],
  meshMaterial: MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
): Mesh {
  const result = new Mesh(geometry, meshMaterial);
  result.name = name;
  result.position.set(x, y, z);
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
}

function adjustColor(color: number, multiplier: number): number {
  const red = Math.min(255, Math.round(((color >> 16) & 0xff) * multiplier));
  const green = Math.min(255, Math.round(((color >> 8) & 0xff) * multiplier));
  const blue = Math.min(255, Math.round((color & 0xff) * multiplier));
  return (red << 16) | (green << 8) | blue;
}
