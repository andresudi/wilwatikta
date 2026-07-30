import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  FogExp2,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Object3D,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Scene,
} from "three";
import type { PerspectiveCamera } from "three";
import type { TerrainField } from "../../world/terrain/TerrainField";
import {
  authoredRouteCenterX,
  authoredRouteHalfWidth,
} from "../../world/terrain/AuthoredRoute";
import { VegetationField } from "../../world/vegetation/VegetationField";
import type { WindField } from "../../world/wind/WindField";
import type {
  QualityProfile,
} from "../quality/QualityController";
import type { QualityPreset } from "../settings/GameSettings";

export interface SceneEnvironment {
  update(timeSeconds: number): void;
  applyQuality(preset: QualityPreset, profile: QualityProfile): void;
}

const VEGETATION_DRAW_DISTANCE: Record<QualityPreset, number> = {
  low: 110,
  medium: 170,
  high: 260,
};

const SHADOW_DISTANCE: Record<QualityPreset, number> = {
  low: 130,
  medium: 210,
  high: 320,
};

export function createSceneEnvironment(
  scene: Scene,
  camera: PerspectiveCamera,
  terrain: TerrainField,
  wind: WindField,
): SceneEnvironment {
  scene.background = new Color("#dcc9a5");
  scene.fog = new FogExp2("#d9c39d", 0.0029);
  scene.add(createSkyDome());

  const hemisphere = new HemisphereLight("#ffe1b0", "#756b4d", 1.42);
  scene.add(hemisphere);

  const sun = new DirectionalLight("#ffd08c", 5.2);
  sun.position.set(-140, 74, 86);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1_024, 1_024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 420;
  sun.shadow.camera.left = -92;
  sun.shadow.camera.right = 92;
  sun.shadow.camera.top = 92;
  sun.shadow.camera.bottom = -92;
  sun.shadow.radius = 3.6;
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.018;
  scene.add(sun, sun.target);
  sun.target.position.set(0, 0, -80);
  const sunOffset = sun.position.clone().sub(sun.target.position);
  const shadowForward = new Vector3();

  scene.add(createVolcanicHorizon());
  scene.add(createCloudBank());
  scene.add(createSunDisc());
  scene.add(createRoundedRocks(terrain, 1365));

  const vegetation = new VegetationField(terrain, wind, 1365);
  scene.add(vegetation);
  let vegetationDrawDistance = VEGETATION_DRAW_DISTANCE.medium;

  camera.position.set(0, terrain.heightAt(0, 68) + 3.1, 68);
  camera.lookAt(0, 2.4, -118);

  return {
    update(timeSeconds: number): void {
      camera.getWorldDirection(shadowForward);
      shadowForward.y = 0;
      if (shadowForward.lengthSq() < 0.0001) {
        shadowForward.set(0, 0, -1);
      } else {
        shadowForward.normalize();
      }
      sun.target.position.set(
        camera.position.x + shadowForward.x * 42,
        0,
        camera.position.z + shadowForward.z * 42,
      );
      sun.position.copy(sun.target.position).add(sunOffset);
      vegetation.update(timeSeconds);
      vegetation.updateVisibility(camera, vegetationDrawDistance);
    },
    applyQuality(preset, profile): void {
      vegetation.setDensity(profile.grassDensity);
      vegetationDrawDistance = VEGETATION_DRAW_DISTANCE[preset];
      sun.shadow.mapSize.set(profile.shadowMap, profile.shadowMap);
      sun.shadow.camera.far = SHADOW_DISTANCE[preset];
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      vegetation.updateVisibility(camera, vegetationDrawDistance);
    },
  };
}

function createTerrain(terrain: TerrainField): Mesh {
  const geometry = new PlaneGeometry(300, 680, 72, 132);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -125);
  const positions = geometry.getAttribute("position");
  const colors: number[] = [];
  const greenLow = new Color("#596f3d");
  const greenHigh = new Color("#80904b");
  const earth = new Color("#9a7448");
  const color = new Color();

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const z = positions.getZ(index);
    const y = terrain.heightAt(x, z);
    positions.setY(index, y);
    const routeDistance = Math.abs(x - authoredRouteCenterX(z));
    color.copy(greenLow).lerp(greenHigh, Math.min(1, Math.max(0, (y + 4) / 12)));
    if (routeDistance < 8) {
      color.lerp(earth, 1 - routeDistance / 8);
    }
    colors.push(color.r, color.g, color.b);
  }

  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.computeVertexNormals();
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    metalness: 0,
    flatShading: true,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "sculpted-east-java-terrain";
  mesh.receiveShadow = true;
  return mesh;
}

function createRaisedRoute(terrain: TerrainField): Mesh {
  const segments = 96;
  const vertices: number[] = [];
  const indices: number[] = [];

  for (let segment = 0; segment <= segments; segment += 1) {
    const z = 92 - (segment / segments) * 505;
    const center = authoredRouteCenterX(z);
    const halfWidth = authoredRouteHalfWidth(z);
    for (const side of [-1, 1]) {
      const x = center + side * halfWidth;
      vertices.push(x, terrain.heightAt(x, z) + 0.08, z);
    }

    if (segment < segments) {
      const offset = segment * 2;
      indices.push(offset, offset + 2, offset + 1, offset + 1, offset + 2, offset + 3);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(vertices), 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new MeshStandardMaterial({
    color: "#c29a62",
    roughness: 1,
    metalness: 0,
    flatShading: true,
  });
  const route = new Mesh(geometry, material);
  route.name = "raised-rice-dike-walking-corridor";
  route.receiveShadow = true;
  return route;
}

function createIrrigationBands(terrain: TerrainField): Group {
  const group = new Group();
  group.name = "irrigated-rice-bands";
  const waterMaterial = new MeshStandardMaterial({
    color: "#809b76",
    roughness: 0.38,
    metalness: 0.05,
  });

  for (const z of [30, -18, -70, -124]) {
    for (const x of [-43, 43]) {
      const panel = new Mesh(new PlaneGeometry(44, 13, 1, 1), waterMaterial);
      panel.rotation.x = -Math.PI / 2;
      panel.position.set(x, terrain.heightAt(x, z) + 0.055, z);
      panel.receiveShadow = true;
      group.add(panel);
    }
  }
  return group;
}

function createRoundedRocks(terrain: TerrainField, seed: number): Group {
  const group = new Group();
  group.name = "rounded-terracotta-rocks";
  const geometry = new DodecahedronGeometry(1, 1);
  const materials = [
    new MeshStandardMaterial({ color: "#a77b57", roughness: 0.96, flatShading: true }),
    new MeshStandardMaterial({ color: "#786b58", roughness: 0.98, flatShading: true }),
    new MeshStandardMaterial({ color: "#b4936c", roughness: 0.98, flatShading: true }),
  ];
  const random = mulberry32(seed);
  const transforms = materials.map(() => [] as Matrix4[]);
  const rock = new Object3D();

  for (let index = 0; index < 28; index += 1) {
    const side = random() < 0.5 ? -1 : 1;
    const x = side * (8 + random() * 55);
    const z = 80 - random() * 250;
    const scale = 0.55 + random() * 1.7;
    const materialIndex = Math.min(
      materials.length - 1,
      Math.floor(random() * materials.length),
    );
    rock.position.set(x, terrain.heightAt(x, z) + scale * 0.42, z);
    rock.rotation.set(random() * 0.4, random() * Math.PI, random() * 0.25);
    rock.scale.set(scale * (0.9 + random() * 0.7), scale, scale * (0.8 + random() * 0.5));
    rock.updateMatrix();
    transforms[materialIndex]!.push(rock.matrix.clone());
  }

  for (let index = 0; index < transforms.length; index += 1) {
    const matrices = transforms[index]!;
    const batch = new InstancedMesh(geometry, materials[index]!, matrices.length);
    batch.name = `rounded-rock-batch-${index + 1}`;
    for (let instance = 0; instance < matrices.length; instance += 1) {
      batch.setMatrixAt(instance, matrices[instance]!);
    }
    batch.instanceMatrix.needsUpdate = true;
    batch.castShadow = true;
    batch.receiveShadow = true;
    batch.computeBoundingSphere();
    group.add(batch);
  }

  return group;
}

function createVolcanicHorizon(): Group {
  const group = new Group();
  group.name = "layered-east-java-volcanic-horizon";
  group.position.set(-120, 0, -380);
  const layers = [
    { x: -122, z: -252, radius: 112, height: 82, color: "#536b63" },
    { x: 112, z: -334, radius: 158, height: 114, color: "#70847e" },
    { x: -12, z: -428, radius: 204, height: 148, color: "#93a09f" },
  ];

  for (const layer of layers) {
    const geometry = new ConeGeometry(layer.radius, layer.height, 12, 4);
    const material = new MeshStandardMaterial({
      color: layer.color,
      roughness: 1,
      flatShading: true,
    });
    const mountain = new Mesh(geometry, material);
    mountain.position.set(layer.x, layer.height * 0.34 - 14, layer.z);
    mountain.scale.z = 0.72;
    group.add(mountain);
  }
  return group;
}

function createCloudBank(): Group {
  const group = new Group();
  group.name = "low-poly-haze-clouds";
  const geometry = new IcosahedronGeometry(1, 1);
  const material = new MeshStandardMaterial({
    color: "#f2dfbd",
    emissive: "#704824",
    emissiveIntensity: 0.08,
    roughness: 1,
    flatShading: true,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  });
  const clusters = [
    [-64, 58, -190],
    [42, 68, -245],
    [180, 28, -315],
  ] as const;

  for (
    let clusterIndex = 0;
    clusterIndex < clusters.length;
    clusterIndex += 1
  ) {
    const [x, y, z] = clusters[clusterIndex]!;
    const clusterScale = clusterIndex === 2 ? 0.72 : 1;
    for (let puff = 0; puff < 5; puff += 1) {
      const cloud = new Mesh(geometry, material);
      cloud.position.set(
        x + (puff * 10 - 20) * clusterScale,
        y + ((puff % 2) * 5) * clusterScale,
        z,
      );
      cloud.scale.set(
        (13 + puff * 1.6) * clusterScale,
        (7 + (puff % 3)) * clusterScale,
        6 * clusterScale,
      );
      group.add(cloud);
    }
  }
  return group;
}

function createSunDisc(): Mesh {
  const material = new MeshBasicMaterial({ color: "#ffe3a8", fog: false });
  const sun = new Mesh(new SphereGeometry(8, 16, 8), material);
  sun.name = "late-afternoon-sun";
  sun.position.set(-104, 76, -310);
  return sun;
}

function createSkyDome(): Mesh {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: {
      uZenith: { value: new Color("#6689a2") },
      uUpper: { value: new Color("#a8bac1") },
      uHorizon: { value: new Color("#ead4ad") },
      uSunGlow: { value: new Color("#ffc27d") },
      uSunDirection: {
        value: new Vector3(-0.31, 0.23, -0.92).normalize(),
      },
    },
    vertexShader: /* glsl */ `
      varying vec3 vSkyDirection;

      void main() {
        vSkyDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uUpper;
      uniform vec3 uHorizon;
      uniform vec3 uSunGlow;
      uniform vec3 uSunDirection;
      varying vec3 vSkyDirection;

      void main() {
        vec3 direction = normalize(vSkyDirection);
        float height = clamp(direction.y, 0.0, 1.0);
        vec3 color = mix(uHorizon, uUpper, smoothstep(0.01, 0.32, height));
        color = mix(color, uZenith, smoothstep(0.28, 0.92, height));
        float sunWash = pow(max(dot(direction, uSunDirection), 0.0), 9.0);
        float sunCore = pow(max(dot(direction, uSunDirection), 0.0), 72.0);
        color = mix(color, uSunGlow, sunWash * 0.28 + sunCore * 0.5);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  const sky = new Mesh(new SphereGeometry(1_000, 32, 18), material);
  sky.name = "painted-late-afternoon-sky";
  sky.renderOrder = -100;
  return sky;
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
