import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Object3D,
} from "three";
import type { TerrainField } from "../terrain/TerrainField";
import type { WindField } from "../wind/WindField";

const CHUNK_SIZE = 24;
const BLADES_PER_CHUNK = 420;
const FIELD_X_MIN = -72;
const FIELD_X_MAX = 72;
const FIELD_Z_MIN = -144;
const FIELD_Z_MAX = 96;

export class VegetationField extends Object3D {
  private readonly timeUniform = { value: 0 };
  private readonly windUniform = { value: 0.5 };

  constructor(
    terrain: TerrainField,
    private readonly wind: WindField,
    seed: number,
  ) {
    super();
    this.name = "bounded-rice-and-grass-field";
    const geometry = createCrossedBladeGeometry();
    const material = this.createWindMaterial();

    let chunkIndex = 0;
    for (let z = FIELD_Z_MIN; z < FIELD_Z_MAX; z += CHUNK_SIZE) {
      for (let x = FIELD_X_MIN; x < FIELD_X_MAX; x += CHUNK_SIZE) {
        if (Math.abs(x + CHUNK_SIZE * 0.5) < 9) {
          continue;
        }

        const mesh = this.createChunk(
          geometry,
          material,
          terrain,
          seed + chunkIndex * 101,
          x,
          z,
        );
        this.add(mesh);
        chunkIndex += 1;
      }
    }
  }

  update(timeSeconds: number): void {
    this.timeUniform.value = timeSeconds;
    this.windUniform.value = this.wind.sample(0, 0, timeSeconds).strength;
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
      new Color("#6f8e42"),
      new Color("#8faa4d"),
      new Color("#a8b958"),
      new Color("#c2b460"),
    ];

    for (let index = 0; index < BLADES_PER_CHUNK; index += 1) {
      const localX = (random() - 0.5) * CHUNK_SIZE;
      const localZ = (random() - 0.5) * CHUNK_SIZE;
      const worldX = mesh.position.x + localX;
      const worldZ = mesh.position.z + localZ;
      const height = 0.72 + random() * 0.88;
      const width = 0.08 + random() * 0.055;
      blade.position.set(localX, terrain.heightAt(worldX, worldZ) - 0.035, localZ);
      blade.rotation.set(0, random() * Math.PI, 0);
      blade.scale.set(width, height, width);
      blade.updateMatrix();
      transform.copy(blade.matrix);
      mesh.setMatrixAt(index, transform);
      mesh.setColorAt(index, colors[Math.min(3, Math.floor(random() * 4))]!);
      phases[index] = random() * Math.PI * 2;
    }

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
      color: "#91a94c",
      emissive: "#415323",
      emissiveIntensity: 0.42,
      vertexColors: true,
      roughness: 0.92,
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
          transformed.x += gust * rootLock * 10.0;
          transformed.z += gust * rootLock * 4.4;
        `,
      );
    };
    material.customProgramCacheKey = () => "wilwatikta-wind-blade-v1";
    return material;
  }
}

function createCrossedBladeGeometry(): BufferGeometry {
  const geometry = new BufferGeometry();
  const positions = new Float32Array([
    -0.5, 0, 0, 0.5, 0, 0, -0.18, 0.72, 0, 0.18, 0.72, 0, 0, 1, 0,
    0, 0, -0.5, 0, 0, 0.5, 0, 0.72, -0.18, 0, 0.72, 0.18, 0, 1, 0,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 0.25, 0.72, 0.75, 0.72, 0.5, 1,
    0, 0, 1, 0, 0.25, 0.72, 0.75, 0.72, 0.5, 1,
  ]);
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
  geometry.setIndex([
    0, 1, 2, 1, 3, 2, 2, 3, 4,
    5, 7, 6, 6, 7, 8, 7, 9, 8,
  ]);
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
