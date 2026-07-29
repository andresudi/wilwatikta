import type { Vec3 } from "../world/WorldTypes";
import type { MovementInput } from "./InputState";
import type { PlayerCollision } from "./PlayerCollision";

export const DEFAULT_MOVEMENT = {
  walkSpeed: 1.75,
  fastWalkSpeed: 2.65,
  acceleration: 10,
  deceleration: 12,
  radius: 0.35,
  height: 1.7,
  eyeHeight: 1.58,
  maxPitchRadians: Math.PI * 0.47,
} as const;

const SAFETY_FLOOR_Y = -50;
const HEAD_BOB_FREQUENCY = 9;
const HEAD_BOB_AMPLITUDE = 0.025;

export interface PlayerControllerOptions {
  spawn: Vec3;
  reducedMotion?: boolean;
}

export interface TerrainHeightProvider {
  heightAt(x: number, z: number): number;
}

export class PlayerController {
  readonly position: Vec3;
  readonly velocity: Vec3 = { x: 0, y: 0, z: 0 };
  grounded = true;
  yaw = 0;
  pitch = 0;
  headBobOffset = 0;

  private safeSpawn: Vec3;
  private reducedMotion: boolean;
  private bobPhase = 0;

  constructor(
    private readonly terrain: TerrainHeightProvider,
    private readonly collision: PlayerCollision,
    options: PlayerControllerOptions,
  ) {
    const terrainHeight = terrain.heightAt(options.spawn.x, options.spawn.z);
    const spawn = {
      ...options.spawn,
      y: Number.isFinite(terrainHeight) ? terrainHeight : options.spawn.y,
    };
    this.position = { ...spawn };
    this.safeSpawn = { ...spawn };
    this.reducedMotion = options.reducedMotion ?? false;
  }

  update(dtSeconds: number, input: MovementInput): void {
    const dt = Math.max(0, Number.isFinite(dtSeconds) ? dtSeconds : 0);
    if (this.position.y < SAFETY_FLOOR_Y) {
      this.recover();
      return;
    }

    const inputMagnitude = Math.hypot(input.forward, input.strafe);
    const normalizedForward =
      inputMagnitude > 1 ? input.forward / inputMagnitude : input.forward;
    const normalizedStrafe =
      inputMagnitude > 1 ? input.strafe / inputMagnitude : input.strafe;
    const speed = input.sprint
      ? DEFAULT_MOVEMENT.fastWalkSpeed
      : DEFAULT_MOVEMENT.walkSpeed;
    const sinYaw = Math.sin(this.yaw);
    const cosYaw = Math.cos(this.yaw);
    const desiredX =
      (-sinYaw * normalizedForward + cosYaw * normalizedStrafe) * speed;
    const desiredZ =
      (-cosYaw * normalizedForward - sinYaw * normalizedStrafe) * speed;
    const hasMovementInput = inputMagnitude > 0;
    const changeRate = hasMovementInput
      ? DEFAULT_MOVEMENT.acceleration
      : DEFAULT_MOVEMENT.deceleration;

    this.velocity.x = moveTowards(
      this.velocity.x,
      desiredX,
      changeRate * dt,
    );
    this.velocity.z = moveTowards(
      this.velocity.z,
      desiredZ,
      changeRate * dt,
    );

    const resolvedPosition = this.moveWithCollision(dt);

    const terrainHeight = this.terrain.heightAt(
      resolvedPosition.x,
      resolvedPosition.z,
    );
    if (!Number.isFinite(terrainHeight) || terrainHeight < SAFETY_FLOOR_Y) {
      this.recover();
      return;
    }

    this.position.x = resolvedPosition.x;
    this.position.y = terrainHeight;
    this.position.z = resolvedPosition.z;
    this.velocity.y = 0;
    this.grounded = true;
    this.updateHeadBob(dt);
  }

  look(yawDelta: number, pitchDelta: number): void {
    if (Number.isFinite(yawDelta)) {
      this.yaw = wrapRadians(this.yaw + yawDelta);
    }
    if (Number.isFinite(pitchDelta)) {
      this.pitch = clamp(
        this.pitch + pitchDelta,
        -DEFAULT_MOVEMENT.maxPitchRadians,
        DEFAULT_MOVEMENT.maxPitchRadians,
      );
    }
  }

  setReducedMotion(reducedMotion: boolean): void {
    this.reducedMotion = reducedMotion;
    if (reducedMotion) {
      this.headBobOffset = 0;
    }
  }

  setSafeSpawn(spawn: Vec3): void {
    this.safeSpawn = { ...spawn };
  }

  private recover(): void {
    Object.assign(this.position, this.safeSpawn);
    this.velocity.x = 0;
    this.velocity.y = 0;
    this.velocity.z = 0;
    this.grounded = true;
    this.headBobOffset = 0;
  }

  private updateHeadBob(dt: number): void {
    if (this.reducedMotion) {
      this.headBobOffset = 0;
      return;
    }

    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (horizontalSpeed <= 0.001) {
      this.headBobOffset = 0;
      return;
    }

    this.bobPhase += dt * HEAD_BOB_FREQUENCY;
    this.headBobOffset =
      Math.sin(this.bobPhase) *
      HEAD_BOB_AMPLITUDE *
      Math.min(1, horizontalSpeed / DEFAULT_MOVEMENT.walkSpeed);
  }

  private moveWithCollision(dt: number): Vec3 {
    const distance = Math.hypot(this.velocity.x * dt, this.velocity.z * dt);
    const steps = Math.max(1, Math.ceil(distance / DEFAULT_MOVEMENT.radius));
    let stepX = (this.velocity.x * dt) / steps;
    let stepZ = (this.velocity.z * dt) / steps;
    let resolved = { ...this.position };

    for (let step = 0; step < steps; step += 1) {
      const proposed = {
        x: resolved.x + stepX,
        y: resolved.y,
        z: resolved.z + stepZ,
      };
      const collision = this.collision.resolve(
        proposed,
        DEFAULT_MOVEMENT.radius,
        DEFAULT_MOVEMENT.height,
      );

      if (collision.position.x !== proposed.x) {
        this.velocity.x = 0;
        stepX = 0;
      }
      if (collision.position.z !== proposed.z) {
        this.velocity.z = 0;
        stepZ = 0;
      }
      resolved = collision.position;
    }

    return resolved;
  }
}

function moveTowards(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) {
    return target;
  }
  return current + Math.sign(target - current) * maxDelta;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function wrapRadians(value: number): number {
  return Math.atan2(Math.sin(value), Math.cos(value));
}
