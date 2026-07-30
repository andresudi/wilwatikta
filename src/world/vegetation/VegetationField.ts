import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Frustum,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
} from "three";
import type { TerrainField } from "../terrain/TerrainField";
import { isVegetationPositionAllowed } from "../terrain/AuthoredRoute";
import type { WindField } from "../wind/WindField";
import { LANDMARKS, WORLD_ROUTE } from "../WorldDefinition";

const INSTANCES_PER_PATCH = 5_000;
const NEAR_BANK_INSTANCES = 1_400;
interface VegetationPatch {
  x: number;
  z: number;
  width: number;
  depth: number;
}

const VEGETATION_PATCHES = [
  { x: -42, z: 34, width: 76, depth: 124 },
  { x: 42, z: 34, width: 76, depth: 124 },
  { x: -42, z: -90, width: 76, depth: 124 },
  { x: 42, z: -90, width: 76, depth: 124 },
  { x: 0, z: -165, width: 150, depth: 90 },
  { x: 110, z: -260, width: 100, depth: 80 },
  { x: 190, z: -250, width: 100, depth: 90 },
  { x: 270, z: -205, width: 130, depth: 100 },
  { x: 340, z: -115, width: 120, depth: 80 },
  { x: 350, z: -25, width: 120, depth: 90 },
  { x: 270, z: 45, width: 140, depth: 80 },
  { x: 240, z: 115, width: 150, depth: 90 },
  { x: 120, z: 145, width: 140, depth: 80 },
  { x: 170, z: 35, width: 120, depth: 100 },
] as const satisfies readonly VegetationPatch[];
const NEAR_BANK_PATCH = {
  x: 23,
  z: 58,
  width: 26,
  depth: 40,
} as const satisfies VegetationPatch;

export class VegetationField extends Object3D {
  private readonly timeUniform = { value: 0 };
  private readonly windUniform = { value: 0.5 };
  private readonly chunks: InstancedMesh[] = [];
  private readonly projectionView = new Matrix4();
  private readonly cameraFrustum = new Frustum();

  constructor(
    terrain: TerrainField,
    private readonly wind: WindField,
    seed: number,
  ) {
    super();
    this.name = "bounded-rice-and-grass-field";
    const geometry = createRiceTuftGeometry();
    const material = this.createWindMaterial();

    for (let index = 0; index < VEGETATION_PATCHES.length; index += 1) {
      const mesh = this.createChunk(
        geometry,
        material,
        terrain,
        seed + index * 101,
        VEGETATION_PATCHES[index]!,
      );
      this.add(mesh);
      this.chunks.push(mesh);
    }
    const nearBank = this.createChunk(
      geometry,
      material,
      terrain,
      seed + 7_919,
      NEAR_BANK_PATCH,
      {
        instanceCount: NEAR_BANK_INSTANCES,
        elliptical: true,
        thin: true,
        name: "vegetation-near-east-bank-detail",
      },
    );
    this.add(nearBank);
    this.chunks.push(nearBank);
  }

  update(timeSeconds: number): void {
    this.timeUniform.value = timeSeconds;
    this.windUniform.value = this.wind.sample(0, 0, timeSeconds).strength;
  }

  setDensity(density: number): void {
    const safeDensity = Number.isFinite(density)
      ? Math.min(1, Math.max(0, density))
      : 1;
    for (const chunk of this.chunks) {
      const fullCount = chunk.userData.fullInstanceCount as number;
      chunk.count = Math.floor(fullCount * safeDensity);
    }
  }

  updateVisibility(
    camera: PerspectiveCamera,
    drawDistanceMeters: number,
  ): void {
    const safeDistance =
      Number.isFinite(drawDistanceMeters) && drawDistanceMeters > 0
        ? drawDistanceMeters
        : 0;
    camera.updateMatrixWorld(true);
    this.updateWorldMatrix(true, true);
    this.projectionView.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    this.cameraFrustum.setFromProjectionMatrix(this.projectionView);
    for (const chunk of this.chunks) {
      const maximumDistance =
        safeDistance + (chunk.userData.cullRadius as number);
      const maximumDistanceSquared = maximumDistance * maximumDistance;
      const dx = chunk.position.x - camera.position.x;
      const dz = chunk.position.z - camera.position.z;
      const inDistance = dx * dx + dz * dz <= maximumDistanceSquared;
      chunk.visible =
        inDistance && this.cameraFrustum.intersectsObject(chunk);
    }
  }

  private createChunk(
    geometry: BufferGeometry,
    material: MeshStandardMaterial,
    terrain: TerrainField,
    seed: number,
    patch: VegetationPatch,
    profile: {
      instanceCount?: number;
      elliptical?: boolean;
      thin?: boolean;
      name?: string;
    } = {},
  ): InstancedMesh {
    const instanceCount = profile.instanceCount ?? INSTANCES_PER_PATCH;
    const chunkGeometry = geometry.clone();
    const mesh = new InstancedMesh(
      chunkGeometry,
      material,
      instanceCount,
    );
    mesh.name =
      profile.name ?? `vegetation-patch-${patch.x}-${patch.z}`;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.position.set(patch.x, 0, patch.z);
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    mesh.userData.cullRadius = Math.hypot(patch.width, patch.depth) * 0.5;

    const random = mulberry32(seed);
    const transform = new Matrix4();
    const blade = new Object3D();
    const phases = new Float32Array(instanceCount);
    const colors = [
      new Color("#839644"),
      new Color("#a4aa46"),
      new Color("#c0b451"),
      new Color("#d2bd66"),
    ];

    let index = 0;
    let attempts = 0;
    while (
      index < instanceCount &&
      attempts < instanceCount * (profile.elliptical ? 8 : 5)
    ) {
      attempts += 1;
      const localX = (random() - 0.5) * patch.width;
      const localZ = (random() - 0.5) * patch.depth;
      if (
        profile.elliptical &&
        Math.hypot(
          localX / (patch.width * 0.5),
          localZ / (patch.depth * 0.5),
        ) > 1
      ) {
        continue;
      }
      const worldX = mesh.position.x + localX;
      const worldZ = mesh.position.z + localZ;

      if (!isRouteContextPositionAllowed(worldX, worldZ)) {
        continue;
      }

      const height = 0.88 + random() * 0.95 + random() * 0.36;
      const width = profile.thin
        ? 0.14 + random() * 0.11
        : 0.24 + random() * 0.18;
      blade.position.set(localX, terrain.heightAt(worldX, worldZ) - 0.035, localZ);
      blade.rotation.set(0, random() * Math.PI, 0);
      blade.scale.set(width, height, width);
      blade.updateMatrix();
      transform.copy(blade.matrix);
      mesh.setMatrixAt(index, transform);
      mesh.setColorAt(index, colors[Math.min(3, Math.floor(random() * 4))]!);
      phases[index] = random() * Math.PI * 2;
      index += 1;
    }

    mesh.count = index;
    mesh.userData.fullInstanceCount = index;
    chunkGeometry.setAttribute(
      "iPhase",
      new InstancedBufferAttribute(phases, 1),
    );
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    mesh.computeBoundingSphere();
    return mesh;
  }

  private createWindMaterial(): MeshStandardMaterial {
    const material = new MeshStandardMaterial({
      color: "#ffffff",
      emissive: "#5f5527",
      emissiveIntensity: 0.2,
      vertexColors: true,
      roughness: 0.74,
      metalness: 0,
      side: DoubleSide,
    });
    const timeUniform = this.timeUniform;
    const windUniform = this.windUniform;

    material.onBeforeCompile = (shader) => {
      shader.uniforms.uVegetationTime = timeUniform;
      shader.uniforms.uWindStrength = windUniform;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        /* glsl */ `
          #include <common>
          uniform float uVegetationTime;
          uniform float uWindStrength;
          attribute float iPhase;
        `,
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        /* glsl */ `
          #include <begin_vertex>
          vec4 bladeWorld = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float rootLock = uv.y * uv.y;
          float waveA = sin(
            bladeWorld.x * 0.018 +
            bladeWorld.z * 0.011 -
            uVegetationTime * 0.85 +
            iPhase * 0.12
          );
          float waveB = sin(
            bladeWorld.x * -0.009 +
            bladeWorld.z * 0.024 -
            uVegetationTime * 0.43 +
            iPhase
          );
          float gust = (0.18 + waveA * 0.16 + waveB * 0.10) *
            (0.42 + uWindStrength * 0.92);
          transformed.x += gust * rootLock * 3.4;
          transformed.z += gust * rootLock * 1.6;
        `,
      );
    };
    material.customProgramCacheKey = () => "wilwatikta-wind-rice-tuft-v3";
    return material;
  }
}

function createRiceTuftGeometry(): BufferGeometry {
  const geometry = new BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const leavesPerTuft = 9;
  const rootColor = new Color("#657f36");
  const tipColor = new Color("#dac76f");
  const vertexColor = new Color();

  for (let leaf = 0; leaf < leavesPerTuft; leaf += 1) {
    const angle = (leaf / leavesPerTuft) * Math.PI * 2;
    const sideX = Math.cos(angle);
    const sideZ = Math.sin(angle);
    const leanX = -sideZ;
    const leanZ = sideX;
    const offset = leaf * 5;
    const addVertex = (side: number, y: number, lean: number): void => {
      positions.push(
        sideX * side + leanX * lean,
        y,
        sideZ * side + leanZ * lean,
      );
      uvs.push(side / 0.84 + 0.5, y);
      vertexColor.copy(rootColor).lerp(tipColor, y * 0.92);
      colors.push(vertexColor.r, vertexColor.g, vertexColor.b);
    };

    addVertex(-0.1, 0, 0);
    addVertex(0.1, 0, 0);
    addVertex(-0.16, 0.58, 0.055);
    addVertex(0.16, 0.58, 0.055);
    addVertex(0, 1, 0.18);
    indices.push(
      offset, offset + 1, offset + 2,
      offset + 1, offset + 3, offset + 2,
      offset + 2, offset + 3, offset + 4,
    );
  }

  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(positions), 3),
  );
  geometry.setAttribute(
    "uv",
    new BufferAttribute(new Float32Array(uvs), 2),
  );
  geometry.setAttribute(
    "color",
    new BufferAttribute(new Float32Array(colors), 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function isRouteContextPositionAllowed(x: number, z: number): boolean {
  if (!isVegetationPositionAllowed(x, z)) {
    return false;
  }
  for (let index = 1; index < WORLD_ROUTE.length; index += 1) {
    if (
      distanceToSegment(x, z, WORLD_ROUTE[index - 1]!, WORLD_ROUTE[index]!) <
      6.2
    ) {
      return false;
    }
  }
  for (const landmark of LANDMARKS) {
    const clearance =
      landmark.id === "rice-paddies"
        ? 7
        : landmark.id === "living-market"
        ? 34
        : landmark.id === "village-houses" ||
            landmark.id === "terracotta-craft-yard"
          ? 28
          : landmark.id === "split-gate" ||
              landmark.id === "petirtaan-water-enclosure"
            ? 24
            : 16;
    if (Math.hypot(x - landmark.position.x, z - landmark.position.z) < clearance) {
      return false;
    }
  }
  return true;
}

function distanceToSegment(
  x: number,
  z: number,
  start: { x: number; z: number },
  end: { x: number; z: number },
): number {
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
  return Math.hypot(
    x - (start.x + deltaX * amount),
    z - (start.z + deltaZ * amount),
  );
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
