import {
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
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  type Scene,
} from "three";
import type { PerspectiveCamera } from "three";
import type { TerrainField } from "../../world/terrain/TerrainField";
import { VegetationField } from "../../world/vegetation/VegetationField";
import type { WindField } from "../../world/wind/WindField";

export interface SceneEnvironment {
  update(timeSeconds: number): void;
}

export function createSceneEnvironment(
  scene: Scene,
  camera: PerspectiveCamera,
  terrain: TerrainField,
  wind: WindField,
): SceneEnvironment {
  scene.background = new Color("#d9ccb1");
  scene.fog = new FogExp2("#d5c7aa", 0.0036);

  const hemisphere = new HemisphereLight("#ffe1b0", "#405c43", 2.25);
  scene.add(hemisphere);

  const sun = new DirectionalLight("#ffd09b", 4.1);
  sun.position.set(-110, 138, 65);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1_024, 1_024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 420;
  sun.shadow.camera.left = -92;
  sun.shadow.camera.right = 92;
  sun.shadow.camera.top = 92;
  sun.shadow.camera.bottom = -92;
  sun.shadow.bias = -0.00012;
  scene.add(sun, sun.target);
  sun.target.position.set(0, 0, -80);

  scene.add(createTerrain(terrain));
  scene.add(createRaisedRoute(terrain));
  scene.add(createIrrigationBands(terrain));
  scene.add(createVolcanicHorizon());
  scene.add(createCloudBank());
  scene.add(createSunDisc());
  scene.add(createRoundedRocks(terrain, 1365));

  const vegetation = new VegetationField(terrain, wind, 1365);
  scene.add(vegetation);

  camera.position.set(0, terrain.heightAt(0, 68) + 3.1, 68);
  camera.lookAt(0, 2.4, -118);

  return {
    update(timeSeconds: number): void {
      vegetation.update(timeSeconds);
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
    const routeDistance = Math.abs(x - routeCenterX(z));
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
    const amount = segment / segments;
    const z = 92 - amount * 505;
    const center = routeCenterX(z);
    const halfWidth = 3.2 + amount * 1.15;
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

  for (let index = 0; index < 28; index += 1) {
    const side = random() < 0.5 ? -1 : 1;
    const x = side * (8 + random() * 55);
    const z = 80 - random() * 250;
    const scale = 0.55 + random() * 1.7;
    const rock = new Mesh(
      geometry,
      materials[Math.min(materials.length - 1, Math.floor(random() * materials.length))]!,
    );
    rock.position.set(x, terrain.heightAt(x, z) + scale * 0.42, z);
    rock.rotation.set(random() * 0.4, random() * Math.PI, random() * 0.25);
    rock.scale.set(scale * (0.9 + random() * 0.7), scale, scale * (0.8 + random() * 0.5));
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  }

  return group;
}

function createVolcanicHorizon(): Group {
  const group = new Group();
  group.name = "layered-east-java-volcanic-horizon";
  const layers = [
    { x: -145, z: -350, radius: 118, height: 72, color: "#6f756a" },
    { x: 105, z: -420, radius: 156, height: 102, color: "#79827b" },
    { x: -20, z: -510, radius: 190, height: 138, color: "#89918d" },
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
    [108, 54, -315],
  ] as const;

  for (const [x, y, z] of clusters) {
    for (let puff = 0; puff < 5; puff += 1) {
      const cloud = new Mesh(geometry, material);
      cloud.position.set(x + puff * 10 - 20, y + (puff % 2) * 5, z);
      cloud.scale.set(13 + puff * 1.6, 7 + (puff % 3), 6);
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

function routeCenterX(z: number): number {
  return Math.sin(z * 0.008) * 3.2 + Math.sin(z * 0.019) * 1.1;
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
