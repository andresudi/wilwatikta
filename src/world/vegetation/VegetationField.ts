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

const CHUNK_SIZE = 24;
const BLADES_PER_CHUNK = 300;
const FIELD_X_MIN = -72;
const FIELD_X_MAX = 72;
const FIELD_Z_MIN = -144;
const FIELD_Z_MAX = 96;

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

    let chunkIndex = 0;
    for (let z = FIELD_Z_MIN; z < FIELD_Z_MAX; z += CHUNK_SIZE) {
      for (let x = FIELD_X_MIN; x < FIELD_X_MAX; x += CHUNK_SIZE) {
        const mesh = this.createChunk(
          geometry,
          material,
          terrain,
          seed + chunkIndex * 101,
          x,
          z,
        );
        this.add(mesh);
        this.chunks.push(mesh);
        chunkIndex += 1;
      }
    }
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
    const maximumDistance = safeDistance + CHUNK_SIZE * Math.SQRT1_2;
    const maximumDistanceSquared = maximumDistance * maximumDistance;

    for (const chunk of this.chunks) {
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
    chunkX: number,
    chunkZ: number,
  ): InstancedMesh {
    const chunkGeometry = geometry.clone();
    const mesh = new InstancedMesh(
      chunkGeometry,
      material,
      BLADES_PER_CHUNK,
    );
    mesh.name = `vegetation-chunk-${chunkX}-${chunkZ}`;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.position.set(chunkX + CHUNK_SIZE * 0.5, 0, chunkZ + CHUNK_SIZE * 0.5);
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;

    const random = mulberry32(seed);
    const transform = new Matrix4();
    const blade = new Object3D();
    const phases = new Float32Array(BLADES_PER_CHUNK);
    const colors = [
      new Color("#78964b"),
      new Color("#94ad52"),
      new Color("#b1ba5f"),
      new Color("#c9b86d"),
    ];

    let index = 0;
    let attempts = 0;
    while (index < BLADES_PER_CHUNK && attempts < BLADES_PER_CHUNK * 4) {
      attempts += 1;
      const localX = (random() - 0.5) * CHUNK_SIZE;
      const localZ = (random() - 0.5) * CHUNK_SIZE;
      const worldX = mesh.position.x + localX;
      const worldZ = mesh.position.z + localZ;

      if (!isVegetationPositionAllowed(worldX, worldZ)) {
        continue;
      }

      const height = 0.58 + random() * 0.72 + random() * 0.24;
      const width = 0.24 + random() * 0.18;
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
      emissive: "#6f873e",
      emissiveIntensity: 0.46,
      vertexColors: true,
      roughness: 0.86,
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
    material.customProgramCacheKey = () => "wilwatikta-wind-rice-tuft-v2";
    return material;
  }
}

function createRiceTuftGeometry(): BufferGeometry {
  const geometry = new BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let leaf = 0; leaf < 3; leaf += 1) {
    const angle = (leaf / 3) * Math.PI * 2;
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
    };

    addVertex(-0.24, 0, 0);
    addVertex(0.24, 0, 0);
    addVertex(-0.42, 0.58, 0.08);
    addVertex(0.42, 0.58, 0.08);
    addVertex(0, 1, 0.25);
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
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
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
