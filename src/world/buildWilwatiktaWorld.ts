import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
} from "three";
import type { BoxCollider } from "../player/PlayerCollision";
import type {
  ActivityAnchorDefinition,
  LandmarkBuild,
} from "./ActivityAnchorDefinition";
import { LANDMARKS, WORLD_ROUTE } from "./WorldDefinition";
import { buildVillageHouses } from "./landmarks/HouseFactory";
import {
  buildCraftYard,
  buildMarket,
} from "./landmarks/MarketFactory";
import { buildPetirtaan } from "./landmarks/PetirtaanFactory";
import { buildSplitGate } from "./landmarks/SplitGateFactory";
import type { TerrainField } from "./terrain/TerrainField";
import type { Vec3 } from "./WorldTypes";

export interface WilwatiktaWorldBuild {
  root: Group;
  colliders: readonly BoxCollider[];
  anchors: readonly ActivityAnchorDefinition[];
  updateDetail(viewerPosition: Vec3): void;
  updateAtmosphere(timeSeconds: number, windStrength: number): void;
}

export interface WilwatiktaWorldBuildOptions {
  developmentCharacterLineup?: boolean;
}

export const BAMBOO_FULL_DETAIL_DISTANCE = 120;
export const BAMBOO_PROXY_DISTANCE = 280;

const earthMaterial = new MeshStandardMaterial({
  color: "#bc9060",
  roughness: 1,
  flatShading: true,
});
const branchMaterial = new MeshStandardMaterial({
  color: "#a77a4c",
  roughness: 1,
  flatShading: true,
});
const packedEarthMaterial = new MeshStandardMaterial({
  color: "#746d53",
  roughness: 1,
  flatShading: true,
});
const irrigationMaterial = new MeshStandardMaterial({
  color: "#6c9585",
  roughness: 0.34,
  metalness: 0.04,
  transparent: true,
  opacity: 0.84,
});

export function buildWilwatiktaWorld(
  terrain: TerrainField,
  seed: number,
  options: WilwatiktaWorldBuildOptions = {},
): WilwatiktaWorldBuild {
  const root = new Group();
  root.name = "wilwatikta-seamless-world";
  const colliders: BoxCollider[] = [];
  const anchors: ActivityAnchorDefinition[] = [];
  const bambooWind = createWindUniforms();
  const broadleafWind = createWindUniforms();

  root.add(createWorldTerrain(terrain));
  root.add(createPathRibbon("closed-raised-dike-route", WORLD_ROUTE, terrain, 3.5));
  root.add(createOptionalBranches(terrain));
  root.add(createMarketSurfaceHierarchy(terrain));

  const irrigation = createPaddyIrrigation(terrain);
  root.add(irrigation.root);
  colliders.push(...irrigation.colliders);

  const landmarkBuilds: LandmarkBuild[] = [
    buildVillageHouses(landmarkPosition("village-houses")),
    buildMarket(landmarkPosition("living-market"), {
      developmentCharacterLineup: options.developmentCharacterLineup,
      seed,
    }),
    buildCraftYard(landmarkPosition("terracotta-craft-yard")),
    buildSplitGate(landmarkPosition("split-gate")),
    buildPetirtaan(landmarkPosition("petirtaan-water-enclosure")),
  ];
  for (const landmark of landmarkBuilds) {
    root.add(landmark.root);
    colliders.push(...landmark.colliders);
    anchors.push(...landmark.anchors);
  }

  const bamboo = createBambooChunks(terrain, seed, bambooWind);
  root.add(bamboo.root);
  root.add(
    createNaturalBoundaryVegetation(terrain, seed + 819, broadleafWind),
  );
  colliders.push(...createWorldBoundaryColliders());

  return {
    root,
    colliders,
    anchors,
    updateDetail(viewerPosition: Vec3): void {
      for (const chunk of bamboo.chunks) {
        const deltaX = viewerPosition.x - chunk.centerX;
        const deltaZ = viewerPosition.z - chunk.centerZ;
        const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
        const useFull =
          distanceSquared <=
          BAMBOO_FULL_DETAIL_DISTANCE * BAMBOO_FULL_DETAIL_DISTANCE;
        const useProxy =
          !useFull &&
          distanceSquared <= BAMBOO_PROXY_DISTANCE * BAMBOO_PROXY_DISTANCE;
        chunk.full.visible = useFull;
        chunk.proxy.visible = useProxy;
      }
    },
    updateAtmosphere(timeSeconds: number, windStrength: number): void {
      const safeTime = Number.isFinite(timeSeconds) ? timeSeconds : 0;
      const safeStrength = Number.isFinite(windStrength)
        ? Math.min(1, Math.max(0, windStrength))
        : 0;
      bambooWind.time.value = safeTime;
      bambooWind.strength.value = safeStrength;
      broadleafWind.time.value = safeTime;
      broadleafWind.strength.value = safeStrength;
    },
  };
}

interface SurfacePatch {
  x: number;
  z: number;
  width: number;
  depth: number;
  yaw?: number;
}

function createMarketSurfaceHierarchy(terrain: TerrainField): InstancedMesh {
  const marketWear: readonly SurfacePatch[] = [
    { x: 108, z: -242, width: 2.3, depth: 1.8, yaw: 2.04 },
    { x: 116, z: -248, width: 2.8, depth: 2.1, yaw: 2.35 },
    { x: 125, z: -253, width: 2.5, depth: 1.9, yaw: 2.12 },
    { x: 135, z: -259, width: 3, depth: 2.2, yaw: 2.42 },
    { x: 146, z: -263, width: 2.7, depth: 1.8, yaw: 2.1 },
    { x: 156, z: -267, width: 2.3, depth: 1.7, yaw: 2.38 },
    { x: 123, z: -269, width: 2.2, depth: 1.6, yaw: 2.03 },
    { x: 142, z: -273, width: 2.5, depth: 1.7, yaw: 2.4 },
  ];

  return createSurfaceBatch(
    "market-packed-earth-wear",
    marketWear,
    terrain,
    packedEarthMaterial,
    0.125,
    7,
  );
}

function createSurfaceBatch(
  name: string,
  patches: readonly SurfacePatch[],
  terrain: TerrainField,
  material: MeshStandardMaterial,
  heightOffset: number,
  sides: number,
): InstancedMesh {
  const geometry = new CircleGeometry(1, sides);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new InstancedMesh(geometry, material, patches.length);
  mesh.name = name;
  mesh.receiveShadow = true;
  mesh.userData.nonColliding = true;

  const transform = new Object3D();
  patches.forEach((patch, index) => {
    transform.position.set(
      patch.x,
      terrain.heightAt(patch.x, patch.z) + heightOffset,
      patch.z,
    );
    transform.rotation.set(0, patch.yaw ?? 0, 0);
    transform.scale.set(patch.width, 1, patch.depth);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function createWorldTerrain(terrain: TerrainField): Mesh {
  const geometry = new PlaneGeometry(560, 560, 70, 70);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(155, 0, -65);
  const positions = geometry.getAttribute("position");
  const colors: number[] = [];
  const field = new Color("#6f8447");
  const wet = new Color("#556f4b");
  const dry = new Color("#9a7448");
  const color = new Color();

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const z = positions.getZ(index);
    const y = terrain.heightAt(x, z);
    positions.setY(index, y - 0.03);
    color.copy(field);
    const moisture = Math.max(0, 1 - Math.hypot(x, z + 30) / 180);
    color.lerp(wet, moisture * 0.5);
    const eastward = Math.max(0, Math.min(1, (x - 140) / 220));
    color.lerp(dry, eastward * 0.34);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute(
    "color",
    new BufferAttribute(new Float32Array(colors), 3),
  );
  geometry.computeVertexNormals();
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    flatShading: true,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "sculpted-seamless-route-terrain";
  mesh.receiveShadow = true;
  return mesh;
}

function createOptionalBranches(terrain: TerrainField): Group {
  const group = new Group();
  group.name = "three-reconnecting-optional-branches";
  const branches = [
    {
      name: "market-optional-branch",
      points: [
        WORLD_ROUTE[2],
        { x: 164, y: 0, z: -285 },
        { x: 224, y: 0, z: -262 },
        WORLD_ROUTE[3],
      ],
    },
    {
      name: "craft-optional-branch",
      points: [
        WORLD_ROUTE[3],
        { x: 305, y: 0, z: -178 },
        { x: 354, y: 0, z: -128 },
        WORLD_ROUTE[4],
      ],
    },
    {
      name: "water-optional-branch",
      points: [
        WORLD_ROUTE[5],
        { x: 222, y: 0, z: 125 },
        { x: 160, y: 0, z: 166 },
        WORLD_ROUTE[6],
      ],
    },
  ] as const;

  for (const branch of branches) {
    group.add(
      createPathRibbon(branch.name, branch.points, terrain, 2.1, branchMaterial),
    );
  }
  return group;
}

function createPathRibbon(
  name: string,
  points: readonly Vec3[],
  terrain: TerrainField,
  halfWidth: number,
  material: MeshStandardMaterial = earthMaterial,
): Mesh {
  const vertices: number[] = [];
  const indices: number[] = [];

  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1]!;
    const end = points[index]!;
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const length = Math.hypot(dx, dz) || 1;
    const perpendicularX = (-dz / length) * halfWidth;
    const perpendicularZ = (dx / length) * halfWidth;
    const offset = vertices.length / 3;
    for (const point of [start, end]) {
      for (const side of [-1, 1]) {
        const x = point.x + perpendicularX * side;
        const z = point.z + perpendicularZ * side;
        vertices.push(x, terrain.heightAt(x, z) + 0.09, z);
      }
    }
    indices.push(
      offset,
      offset + 2,
      offset + 1,
      offset + 1,
      offset + 2,
      offset + 3,
    );
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(vertices), 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.name = name;
  mesh.receiveShadow = true;
  return mesh;
}

function createPaddyIrrigation(terrain: TerrainField): {
  root: Group;
  colliders: readonly BoxCollider[];
} {
  const root = new Group();
  root.name = "authored-paddy-irrigation";
  const colliders: BoxCollider[] = [];
  for (const z of [30, -18, -70, -124]) {
    for (const x of [-43, 43]) {
      const water = new Mesh(new PlaneGeometry(42, 12), irrigationMaterial);
      water.name = "shallow-irrigation-water";
      water.rotation.x = -Math.PI / 2;
      water.position.set(x, terrain.heightAt(x, z) + 0.055, z);
      water.receiveShadow = true;
      root.add(water);
      colliders.push({
        minX: x - 21,
        maxX: x + 21,
        minY: -20,
        maxY: 20,
        minZ: z - 6,
        maxZ: z + 6,
      });
    }
  }
  return { root, colliders };
}

interface BambooDetailChunk {
  centerX: number;
  centerZ: number;
  full: Group;
  proxy: Group;
}

function createBambooChunks(
  terrain: TerrainField,
  seed: number,
  windUniforms: SecondaryWindUniforms,
): { root: Group; chunks: readonly BambooDetailChunk[] } {
  const root = new Group();
  root.name = "chunked-bamboo-return-grove";
  const chunks: BambooDetailChunk[] = [];
  const stalkGeometry = new CylinderGeometry(0.16, 0.24, 8, 7);
  const stalkMaterial = createSecondaryWindMaterial(
    "#607844",
    windUniforms,
    "bamboo-stalk",
    0.12,
  );
  const leafGeometry = new IcosahedronGeometry(0.9, 0);
  const leafMaterial = createSecondaryWindMaterial(
    "#425e3d",
    windUniforms,
    "bamboo-leaf",
    0.1,
  );
  const proxyStalkGeometry = new CylinderGeometry(0.38, 0.58, 7, 4);
  const proxyLeafGeometry = new IcosahedronGeometry(1.5, 0);
  stalkGeometry.setAttribute(
    "iWindPhase",
    seededPhases(34, seed + 101),
  );
  leafGeometry.setAttribute(
    "iWindPhase",
    seededPhases(34, seed + 211),
  );
  proxyStalkGeometry.setAttribute(
    "iWindPhase",
    seededPhases(6, seed + 307),
  );
  proxyLeafGeometry.setAttribute(
    "iWindPhase",
    seededPhases(6, seed + 401),
  );
  const random = mulberry32(seed);
  const chunkCenters = [
    { x: 65, z: 128 },
    { x: 95, z: 168 },
    { x: 135, z: 150 },
    { x: 165, z: 112 },
  ] as const;

  for (let chunkIndex = 0; chunkIndex < chunkCenters.length; chunkIndex += 1) {
    const center = chunkCenters[chunkIndex]!;
    const full = new Group();
    full.name = `bamboo-full-chunk-${chunkIndex + 1}`;
    const stalks = new InstancedMesh(
      stalkGeometry,
      stalkMaterial,
      34,
    );
    stalks.name = `bamboo-detail-chunk-${chunkIndex + 1}`;
    const leaves = new InstancedMesh(leafGeometry, leafMaterial, 34);
    leaves.name = `bamboo-leaf-chunk-${chunkIndex + 1}`;
    const transform = new Object3D();

    for (let index = 0; index < 34; index += 1) {
      const x = center.x + (random() - 0.5) * 28;
      const z = center.z + (random() - 0.5) * 25;
      const height = 6.5 + random() * 4.5;
      transform.position.set(x, terrain.heightAt(x, z) + height * 0.5, z);
      transform.rotation.set(
        (random() - 0.5) * 0.04,
        random() * Math.PI,
        (random() - 0.5) * 0.04,
      );
      transform.scale.set(0.8 + random() * 0.45, height / 8, 0.8 + random() * 0.45);
      transform.updateMatrix();
      stalks.setMatrixAt(index, transform.matrix);

      transform.position.y = terrain.heightAt(x, z) + height;
      transform.rotation.set(0, random() * Math.PI, 0);
      transform.scale.set(1.2 + random(), 0.55 + random() * 0.45, 1.4 + random());
      transform.updateMatrix();
      leaves.setMatrixAt(index, transform.matrix);
    }
    stalks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    stalks.castShadow = true;
    leaves.castShadow = true;
    stalks.computeBoundingSphere();
    leaves.computeBoundingSphere();
    full.add(stalks, leaves);

    const proxy = new Group();
    proxy.name = `bamboo-proxy-chunk-${chunkIndex + 1}`;
    const proxyStalks = new InstancedMesh(
      proxyStalkGeometry,
      stalkMaterial,
      6,
    );
    proxyStalks.name = `bamboo-proxy-stalks-${chunkIndex + 1}`;
    const proxyLeaves = new InstancedMesh(
      proxyLeafGeometry,
      leafMaterial,
      6,
    );
    proxyLeaves.name = `bamboo-proxy-leaves-${chunkIndex + 1}`;
    const proxyRandom = mulberry32(seed + chunkIndex * 997 + 41);
    const proxyTransform = new Object3D();
    for (let index = 0; index < 6; index += 1) {
      const x = center.x + (proxyRandom() - 0.5) * 24;
      const z = center.z + (proxyRandom() - 0.5) * 21;
      const height = 6.8 + proxyRandom() * 3.6;
      proxyTransform.position.set(
        x,
        terrain.heightAt(x, z) + height * 0.5,
        z,
      );
      proxyTransform.rotation.set(0, proxyRandom() * Math.PI, 0);
      proxyTransform.scale.set(1, height / 7, 1);
      proxyTransform.updateMatrix();
      proxyStalks.setMatrixAt(index, proxyTransform.matrix);

      proxyTransform.position.y = terrain.heightAt(x, z) + height;
      proxyTransform.scale.set(1.25, 0.58, 1.45);
      proxyTransform.updateMatrix();
      proxyLeaves.setMatrixAt(index, proxyTransform.matrix);
    }
    proxyStalks.instanceMatrix.needsUpdate = true;
    proxyLeaves.instanceMatrix.needsUpdate = true;
    proxyStalks.computeBoundingSphere();
    proxyLeaves.computeBoundingSphere();
    proxy.add(proxyStalks, proxyLeaves);

    full.visible = false;
    proxy.visible = true;
    root.add(full, proxy);
    chunks.push({
      centerX: center.x,
      centerZ: center.z,
      full,
      proxy,
    });
  }
  return { root, chunks };
}

function createNaturalBoundaryVegetation(
  terrain: TerrainField,
  seed: number,
  windUniforms: SecondaryWindUniforms,
): Group {
  const root = new Group();
  root.name = "vegetated-natural-world-boundary";
  const geometry = new IcosahedronGeometry(1, 1);
  const material = createSecondaryWindMaterial(
    "#425c3b",
    windUniforms,
    "broadleaf",
    0.075,
  );
  const shrubs = new InstancedMesh(geometry, material, 104);
  shrubs.name = "bounded-broadleaf-masses";
  const random = mulberry32(seed);
  const transform = new Matrix4();
  const plant = new Object3D();
  geometry.setAttribute(
    "iWindPhase",
    seededPhases(104, seed + 503),
  );

  for (let index = 0; index < 104; index += 1) {
    const side = index % 4;
    const amount = random();
    const x =
      side === 0
        ? -105
        : side === 1
          ? 415
          : -105 + amount * 520;
    const z =
      side === 2
        ? -330
        : side === 3
          ? 195
          : -330 + amount * 525;
    const scale = 2.5 + random() * 5.5;
    plant.position.set(x, terrain.heightAt(x, z) + scale * 0.55, z);
    plant.rotation.set(0, random() * Math.PI, 0);
    plant.scale.set(scale * (0.8 + random() * 0.5), scale, scale);
    plant.updateMatrix();
    transform.copy(plant.matrix);
    shrubs.setMatrixAt(index, transform);
  }
  shrubs.instanceMatrix.needsUpdate = true;
  shrubs.computeBoundingSphere();
  shrubs.castShadow = true;
  root.add(shrubs);
  return root;
}

interface SecondaryWindUniforms {
  time: { value: number };
  strength: { value: number };
}

function createWindUniforms(): SecondaryWindUniforms {
  return {
    time: { value: 0 },
    strength: { value: 0.5 },
  };
}

function createSecondaryWindMaterial(
  color: string,
  uniforms: SecondaryWindUniforms,
  cacheKey: string,
  amplitude: number,
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color,
    roughness: 0.94,
    flatShading: true,
  });
  material.userData.windUniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSecondaryWindTime = uniforms.time;
    shader.uniforms.uSecondaryWindStrength = uniforms.strength;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      /* glsl */ `
        #include <common>
        uniform float uSecondaryWindTime;
        uniform float uSecondaryWindStrength;
        attribute float iWindPhase;
      `,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      /* glsl */ `
        #include <begin_vertex>
        vec4 plantWorld = modelMatrix * instanceMatrix *
          vec4(0.0, 0.0, 0.0, 1.0);
        float rootLock = smoothstep(-0.9, 0.8, position.y);
        float wave = sin(
          uSecondaryWindTime * 0.72 +
          plantWorld.x * 0.019 +
          plantWorld.z * -0.013 +
          iWindPhase
        );
        float crossWave = sin(
          uSecondaryWindTime * 0.41 +
          plantWorld.x * -0.007 +
          plantWorld.z * 0.021 +
          iWindPhase * 0.61
        );
        float sway = (wave * 0.72 + crossWave * 0.28) *
          (0.35 + uSecondaryWindStrength * 0.65);
        transformed.x += sway * rootLock * ${amplitude.toFixed(4)};
        transformed.z += sway * rootLock * ${(amplitude * 0.46).toFixed(4)};
      `,
    );
  };
  material.customProgramCacheKey = () =>
    `wilwatikta-secondary-wind-${cacheKey}-v1`;
  return material;
}

function seededPhases(
  count: number,
  seed: number,
): InstancedBufferAttribute {
  const random = mulberry32(seed);
  const phases = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    phases[index] = random() * Math.PI * 2;
  }
  return new InstancedBufferAttribute(phases, 1);
}

function createWorldBoundaryColliders(): readonly BoxCollider[] {
  return [
    {
      minX: -125,
      maxX: -100,
      minY: -20,
      maxY: 30,
      minZ: -350,
      maxZ: 215,
    },
    {
      minX: 410,
      maxX: 435,
      minY: -20,
      maxY: 30,
      minZ: -350,
      maxZ: 215,
    },
    {
      minX: -125,
      maxX: 435,
      minY: -20,
      maxY: 30,
      minZ: -355,
      maxZ: -330,
    },
    {
      minX: -125,
      maxX: 435,
      minY: -20,
      maxY: 30,
      minZ: 195,
      maxZ: 220,
    },
  ];
}

function landmarkPosition(id: (typeof LANDMARKS)[number]["id"]): Vec3 {
  return LANDMARKS.find((landmark) => landmark.id === id)!.position;
}

function mulberry32(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let result = Math.imul(value ^ (value >>> 15), 1 | value);
    result ^= result + Math.imul(result ^ (result >>> 7), 61 | result);
    return ((result ^ (result >>> 14)) >>> 0) / 4_294_967_296;
  };
}
