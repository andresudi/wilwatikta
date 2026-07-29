// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import {
  InputState,
  requestPointerLockSafely,
} from "../../../src/player/InputState";
import { PlayerCollision } from "../../../src/player/PlayerCollision";
import {
  DEFAULT_MOVEMENT,
  PlayerController,
  type TerrainHeightProvider,
} from "../../../src/player/PlayerController";

const flatTerrain = {
  heightAt: () => 0,
} satisfies TerrainHeightProvider;

const noInput = { forward: 0, strafe: 0, sprint: false };

const createTestPlayer = (
  terrain: TerrainHeightProvider = flatTerrain,
  collision = new PlayerCollision(),
) =>
  new PlayerController(terrain, collision, {
    spawn: { x: 0, y: 0, z: 0 },
  });

describe("PlayerController", () => {
  it("moves at 1.75 metres per second at normal speed", () => {
    const player = createTestPlayer();

    player.update(1, { forward: 1, strafe: 0, sprint: false });

    expect(player.position.z).toBeCloseTo(-1.75, 3);
  });

  it("uses acceleration and deceleration instead of changing velocity instantly", () => {
    const player = createTestPlayer();

    player.update(1 / 60, { forward: 1, strafe: 0, sprint: false });
    expect(player.velocity.z).toBeCloseTo(-10 / 60, 5);

    player.update(1 / 60, noInput);
    expect(player.velocity.z).toBeCloseTo(0, 5);
  });

  it("moves forward relative to yaw", () => {
    const player = createTestPlayer();
    player.look(Math.PI / 2, 0);

    player.update(1, { forward: 1, strafe: 0, sprint: false });

    expect(player.position.x).toBeCloseTo(-1.75, 3);
    expect(player.position.z).toBeCloseTo(0, 3);
  });

  it("clamps pitch to the configured first-person range", () => {
    const player = createTestPlayer();

    player.look(0, Math.PI);
    expect(player.pitch).toBe(DEFAULT_MOVEMENT.maxPitchRadians);

    player.look(0, -Math.PI * 2);
    expect(player.pitch).toBe(-DEFAULT_MOVEMENT.maxPitchRadians);
  });

  it("snaps the player to terrain height and remains grounded", () => {
    const terrain = {
      heightAt: (x: number, z: number) => x * 0.1 + z * 0.05,
    } satisfies TerrainHeightProvider;
    const player = createTestPlayer(terrain);

    player.update(1, { forward: 1, strafe: 1, sprint: false });

    expect(player.position.y).toBeCloseTo(
      terrain.heightAt(player.position.x, player.position.z),
      6,
    );
    expect(player.grounded).toBe(true);
  });

  it("resolves movement against registered colliders", () => {
    const collision = new PlayerCollision([
      {
        minX: -1,
        maxX: 1,
        minY: -1,
        maxY: 2,
        minZ: -2,
        maxZ: -1,
      },
    ]);
    const player = createTestPlayer(flatTerrain, collision);

    player.update(1, { forward: 1, strafe: 0, sprint: false });

    expect(player.position.z).toBeGreaterThanOrEqual(-0.65);
    expect(player.velocity.z).toBe(0);
  });

  it("returns to the latest safe spawn after an invalid terrain lookup", () => {
    let invalid = false;
    const terrain = {
      heightAt: () => (invalid ? Number.NaN : 2),
    } satisfies TerrainHeightProvider;
    const player = createTestPlayer(terrain);
    player.setSafeSpawn({ x: 4, y: 2, z: 7 });
    invalid = true;

    player.update(1, { forward: 1, strafe: 0, sprint: false });

    expect(player.position).toEqual({ x: 4, y: 2, z: 7 });
    expect(player.velocity).toEqual({ x: 0, y: 0, z: 0 });
  });

  it("returns to the latest safe spawn after falling below the safety floor", () => {
    const player = createTestPlayer();
    player.setSafeSpawn({ x: 2, y: 0, z: 3 });
    player.position.y = -100;

    player.update(1 / 60, noInput);

    expect(player.position).toEqual({ x: 2, y: 0, z: 3 });
  });

  it("keeps head bob exactly zero when reduced motion is enabled", () => {
    const player = createTestPlayer();
    player.setReducedMotion(true);

    player.update(1, { forward: 1, strafe: 0, sprint: false });

    expect(player.headBobOffset).toBe(0);
  });
});

describe("InputState", () => {
  it("reports pointer-lock denial without leaking a rejected promise", async () => {
    const target = {
      requestPointerLock: () =>
        Promise.reject(new DOMException("Denied", "WrongDocumentError")),
    } as unknown as HTMLCanvasElement;

    await expect(requestPointerLockSafely(target)).resolves.toBe(false);
  });

  it("normalizes diagonal keyboard input", () => {
    const input = new InputState(window, document);

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyD" }));

    const snapshot = input.snapshot();
    expect(snapshot.forward).toBeCloseTo(Math.SQRT1_2, 12);
    expect(snapshot.strafe).toBeCloseTo(Math.SQRT1_2, 12);
    expect(snapshot.sprint).toBe(false);
    input.dispose();
  });

  it("supports arrow keys and fast walking", () => {
    const input = new InputState(window, document);

    window.dispatchEvent(
      new KeyboardEvent("keydown", { code: "ArrowDown" }),
    );
    window.dispatchEvent(
      new KeyboardEvent("keydown", { code: "ArrowLeft" }),
    );
    window.dispatchEvent(
      new KeyboardEvent("keydown", { code: "ShiftLeft" }),
    );

    const snapshot = input.snapshot();
    expect(snapshot.forward).toBeCloseTo(-Math.SQRT1_2, 12);
    expect(snapshot.strafe).toBeCloseTo(-Math.SQRT1_2, 12);
    expect(snapshot.sprint).toBe(true);
    input.dispose();
  });

  it("clears held movement on blur and visibility changes", () => {
    const input = new InputState(window, document);

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
    window.dispatchEvent(new Event("blur"));
    expect(input.snapshot().forward).toBe(0);

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(input.snapshot().forward).toBe(0);
    input.dispose();
  });

  it("emits pause and fullscreen commands once per physical press", () => {
    let pauses = 0;
    let fullscreenToggles = 0;
    const input = new InputState(window, document, {
      onPause: () => {
        pauses += 1;
      },
      onToggleFullscreen: () => {
        fullscreenToggles += 1;
      },
    });

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyF" }));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { code: "KeyF", repeat: true }),
    );

    expect(pauses).toBe(1);
    expect(fullscreenToggles).toBe(1);
    input.dispose();
  });

  it("leaves Escape default behavior available for browser fullscreen exit", () => {
    const input = new InputState(window, document);
    const escape = new KeyboardEvent("keydown", {
      code: "Escape",
      cancelable: true,
    });

    window.dispatchEvent(escape);

    expect(escape.defaultPrevented).toBe(false);
    input.dispose();
  });

  it("returns neutral input while disabled and clears movement before resuming", () => {
    const input = new InputState(window, document);
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));

    input.setEnabled(false);
    expect(input.snapshot()).toEqual({
      forward: 0,
      strafe: 0,
      sprint: false,
    });

    input.setEnabled(true);
    expect(input.snapshot().forward).toBe(0);
    input.dispose();
  });

  it("forwards mouse look only while enabled and pointer locked", () => {
    const target = document.createElement("canvas");
    const looks: Array<[number, number]> = [];
    const input = new InputState(window, document, {
      pointerLockTarget: target,
      onLook: (x, y) => looks.push([x, y]),
    });
    const move = new MouseEvent("mousemove");
    Object.defineProperties(move, {
      movementX: { value: 12 },
      movementY: { value: -7 },
    });

    document.dispatchEvent(move);
    expect(looks).toEqual([]);

    Object.defineProperty(document, "pointerLockElement", {
      configurable: true,
      value: target,
    });
    document.dispatchEvent(move);
    expect(looks).toEqual([[12, -7]]);

    input.setEnabled(false);
    document.dispatchEvent(move);
    expect(looks).toEqual([[12, -7]]);
    input.dispose();
  });
});
