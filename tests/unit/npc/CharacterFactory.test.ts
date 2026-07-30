import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  createCharacter,
  type CharacterRig,
  type CharacterVariant,
} from "../../../src/npc/appearance/CharacterFactory";
import { makeVariant } from "../../../src/npc/appearance/CharacterPalette";
import { buildMarket } from "../../../src/world/landmarks/MarketFactory";
import { buildWilwatiktaWorld } from "../../../src/world/buildWilwatiktaWorld";
import { TerrainField } from "../../../src/world/terrain/TerrainField";
import { LANDMARKS, SPAWNS } from "../../../src/world/WorldDefinition";
import { resolveScenario } from "../../../src/harness/ScenarioRegistry";

function meshesByName(rig: CharacterRig): Map<string, THREE.Mesh> {
  const meshes = new Map<string, THREE.Mesh>();
  rig.root.traverse((object) => {
    if ((object as THREE.Mesh).isMesh) {
      meshes.set(object.name, object as THREE.Mesh);
    }
  });
  return meshes;
}

function accessoryVariant(
  accessory: CharacterVariant["accessory"],
): CharacterVariant {
  return {
    ...makeVariant(1365),
    accessory,
  };
}

describe("createCharacter", () => {
  it("creates an articulated character with real depth and no sprites", () => {
    const rig = createCharacter(makeVariant(1365));
    const box = new THREE.Box3().setFromObject(rig.root);
    let sprites = 0;
    rig.root.traverse((object) => {
      if ((object as THREE.Sprite).isSprite) sprites += 1;
    });

    expect(box.max.x - box.min.x).toBeGreaterThan(0.35);
    expect(box.max.y - box.min.y).toBeGreaterThan(1.3);
    expect(box.max.z - box.min.z).toBeGreaterThan(0.25);
    expect(sprites).toBe(0);
    expect(Object.keys(rig.joints)).toEqual(
      expect.arrayContaining([
        "hips",
        "head",
        "leftArm",
        "rightArm",
        "leftLeg",
        "rightLeg",
      ]),
    );
  });

  it("nests torso, head, forearms, and feet below genuine articulated pivots", () => {
    const rig = createCharacter(makeVariant(1365));

    expect(rig.body.parent).toBe(rig.joints.hips);
    expect(rig.joints.head.parent?.name).toBe("neck-pivot");
    expect(rig.root.getObjectByName("neck-pivot")?.parent?.name).toBe(
      "torso-pivot",
    );
    expect(rig.root.getObjectByName("left-forearm")?.parent).toBe(
      rig.joints.leftArm,
    );
    expect(rig.root.getObjectByName("right-forearm")?.parent).toBe(
      rig.joints.rightArm,
    );
    expect(rig.root.getObjectByName("left-foot")?.parent).toBe(
      rig.joints.leftLeg,
    );
    expect(rig.root.getObjectByName("right-foot")?.parent).toBe(
      rig.joints.rightLeg,
    );

    for (const name of [
      "wrapped-lower-cloth",
      "upper-drape",
      "left-foot-form",
      "right-foot-form",
    ]) {
      const mesh = rig.root.getObjectByName(name) as THREE.Mesh;
      mesh.geometry.computeBoundingBox();
      expect(mesh.geometry.boundingBox!.max.z - mesh.geometry.boundingBox!.min.z)
        .toBeGreaterThan(0.08);
    }
  });

  it("reuses geometry and materials for identical deterministic variants", () => {
    const firstVariant = makeVariant(2026);
    const secondVariant = makeVariant(2026);
    const first = meshesByName(createCharacter(firstVariant));
    const second = meshesByName(createCharacter(secondVariant));

    expect(secondVariant).toEqual(firstVariant);
    expect([...second.keys()]).toEqual([...first.keys()]);
    for (const [name, firstMesh] of first) {
      const secondMesh = second.get(name)!;
      expect(secondMesh.geometry, `${name} geometry`).toBe(firstMesh.geometry);
      expect(secondMesh.material, `${name} material`).toBe(firstMesh.material);
    }
    expect(makeVariant(2027)).not.toEqual(firstVariant);
  });

  it.each([
    ["basket", "rightHand", "woven-hand-basket"],
    ["pole-load", "shoulder", "shoulder-carry-pole"],
    ["vessel", "leftHand", "terracotta-hand-vessel"],
    ["tool", "rightHand", "wooden-hand-tool"],
  ] as const)(
    "attaches the %s accessory to its named %s socket",
    (accessory, socket, objectName) => {
      const rig = createCharacter(accessoryVariant(accessory));
      const prop = rig.root.getObjectByName(objectName)!;

      expect(prop.parent).toBe(rig.sockets[socket]);
      expect(rig.root.userData.accessory).toBe(accessory);
    },
  );
});

describe("development market lineup", () => {
  it("stays absent by default and exposes six distinct volumetric silhouettes only when requested", () => {
    const origin = { x: 132, y: 0, z: -258 };
    const ordinaryMarket = buildMarket(origin);
    const developmentMarket = buildMarket(origin, {
      developmentCharacterLineup: true,
      seed: 1365,
    });
    const lineup = developmentMarket.root.getObjectByName(
      "development-character-lineup",
    ) as THREE.Group;

    expect(
      ordinaryMarket.root.getObjectByName("development-character-lineup"),
    ).toBeUndefined();
    expect(lineup.children).toHaveLength(6);
    expect(
      new Set(lineup.children.map((character) => character.scale.y)).size,
    ).toBeGreaterThanOrEqual(3);
    expect(
      new Set(
        lineup.children.map((character) => character.userData.hairStyle),
      ).size,
    ).toBe(3);
    expect(
      new Set(
        lineup.children.map((character) => character.userData.accessory),
      ).size,
    ).toBeGreaterThanOrEqual(5);

    for (const character of lineup.children) {
      const bounds = new THREE.Box3().setFromObject(character);
      expect(bounds.max.z - bounds.min.z).toBeGreaterThan(0.2);
    }
  });

  it("flows the development flag through world construction without changing the ordinary market", () => {
    const terrain = new TerrainField(1365);
    const ordinaryWorld = buildWilwatiktaWorld(terrain, 1365);
    const developmentWorld = buildWilwatiktaWorld(terrain, 1365, {
      developmentCharacterLineup: true,
    });

    expect(
      ordinaryWorld.root.getObjectByName("development-character-lineup"),
    ).toBeUndefined();
    expect(
      developmentWorld.root.getObjectByName("development-character-lineup")
        ?.children,
    ).toHaveLength(6);
  });

  it("places all lineup heads inside the market camera with a clear stall sightline", () => {
    const origin = LANDMARKS.find(
      (landmark) => landmark.id === "living-market",
    )!.position;
    const market = buildMarket(origin, {
      developmentCharacterLineup: true,
      seed: 1365,
    });
    market.root.updateMatrixWorld(true);
    const lineup = market.root.getObjectByName(
      "development-character-lineup",
    ) as THREE.Group;
    for (const view of ["near", "side", "back"] as const) {
      const spawn = resolveScenario(
        `https://example.test/?scenario=market-peak&harness=1&lineup=1&lineupView=${view}`,
        true,
      ).spawn;
      const camera = new THREE.PerspectiveCamera(52, 1280 / 720, 0.12, 1600);
      camera.position.set(spawn.position.x, 1.58, spawn.position.z);
      camera.rotation.set(
        spawn.pitchRadians,
        spawn.yawRadians,
        0,
        "YXZ",
      );
      camera.updateMatrixWorld(true);
      const raycaster = new THREE.Raycaster();
      const headPosition = new THREE.Vector3();
      const direction = new THREE.Vector3();
      const blocked: string[] = [];

      for (const character of lineup.children) {
        character.getObjectByName("head")!.getWorldPosition(headPosition);
        const projected = headPosition.clone().project(camera);
        expect(Math.abs(projected.x), `${view}:${character.name}`).toBeLessThan(
          0.92,
        );
        expect(Math.abs(projected.y), `${view}:${character.name}`).toBeLessThan(
          0.92,
        );

        direction.copy(headPosition).sub(camera.position);
        const headDistance = direction.length();
        raycaster.set(camera.position, direction.normalize());
        const blocker = raycaster
          .intersectObject(market.root, true)
          .find(
            (hit) =>
              hit.distance < headDistance - 0.02 &&
              !isDescendantOf(hit.object, character),
          );
        if (blocker) blocked.push(`${character.name}:${blocker.object.name}`);
      }

      expect(
        blocked,
        `${view} blocked lineup sightlines: ${blocked.join(", ")}`,
      ).toEqual([]);
    }
  });
});

function isDescendantOf(
  object: THREE.Object3D,
  ancestor: THREE.Object3D,
): boolean {
  for (
    let current: THREE.Object3D | null = object;
    current;
    current = current.parent
  ) {
    if (current === ancestor) return true;
  }
  return false;
}
