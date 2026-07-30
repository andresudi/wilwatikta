// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import {
  AudioDirector,
  spatialActivityFromNpcs,
} from "../../../src/audio/AudioDirector";

class FakeAudioParam {
  value = 1;
  setValueAtTime(value: number): void {
    this.value = value;
  }
}

class FakeNode {
  readonly gain = new FakeAudioParam();
  readonly frequency = new FakeAudioParam();
  readonly Q = new FakeAudioParam();
  readonly positionX = new FakeAudioParam();
  readonly positionY = new FakeAudioParam();
  readonly positionZ = new FakeAudioParam();
  buffer: unknown;
  loop = false;
  onended: (() => void) | null = null;
  disconnected = false;
  disconnectCount = 0;
  stopped = false;
  connect(): this {
    return this;
  }
  disconnect(): void {
    this.disconnected = true;
    this.disconnectCount += 1;
  }
  start(): void {}
  stop(): void {
    this.stopped = true;
    this.onended?.();
  }
}

class FakeAudioContext {
  state: AudioContextState = "suspended";
  currentTime = 0;
  sampleRate = 8_000;
  destination = new FakeNode();
  master: FakeNode | null = null;
  oscillators: FakeNode[] = [];
  panners: FakeNode[] = [];
  nodes: FakeNode[] = [];
  listener = {
    positionX: new FakeAudioParam(),
    positionY: new FakeAudioParam(),
    positionZ: new FakeAudioParam(),
    forwardX: new FakeAudioParam(),
    forwardY: new FakeAudioParam(),
    forwardZ: new FakeAudioParam(),
    upX: new FakeAudioParam(),
    upY: new FakeAudioParam(),
    upZ: new FakeAudioParam(),
  };
  suspend = vi.fn(async () => {
    this.state = "suspended";
  });
  resume = vi.fn(async () => {
    this.state = "running";
  });
  close = vi.fn(async () => {
    this.state = "closed";
  });
  createGain = () => {
    const node = this.track(new FakeNode());
    this.master ??= node;
    return node;
  };
  createBiquadFilter = () => this.track(new FakeNode());
  createBufferSource = () => this.track(new FakeNode());
  createOscillator = () => {
    const node = this.track(new FakeNode());
    this.oscillators.push(node);
    return node;
  };
  createPanner = () => {
    const node = this.track(new FakeNode());
    this.panners.push(node);
    return node;
  };
  createBuffer = (_channels: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  });
  private track(node: FakeNode): FakeNode {
    this.nodes.push(node);
    return node;
  }
}

const update = {
  zone: "market" as const,
  windStrength: 0.6,
  velocity: { x: 1, y: 0, z: 0 },
  listener: {
    position: { x: 10, y: 2, z: -20 },
    forward: { x: 0, y: 0, z: -1 },
    up: { x: 0, y: 1, z: 0 },
  },
  npcActivity: [
    {
      id: "vendor-1:talk",
      kind: "voice" as const,
      position: { x: 1, y: 1.5, z: -2 },
    },
  ],
};

describe("AudioDirector", () => {
  it("gates paddies and intentionally classifies settlement activity", () => {
    const sources = [
      {
        id: "vendor-1",
        state: "performing:talk",
        position: { x: 2, y: 0, z: -3 },
      },
      {
        id: "worker-1",
        state: "performing:craft",
        position: { x: 4, y: 0, z: -5 },
      },
      {
        id: "guard-1",
        state: "performing:watch",
        position: { x: 6, y: 0, z: -7 },
      },
      {
        id: "walker-1",
        state: "walking:travel",
        position: { x: 8, y: 0, z: -9 },
      },
    ];

    expect(spatialActivityFromNpcs("paddies", sources, 4)).toEqual([]);
    expect(
      spatialActivityFromNpcs(
        "market",
        sources,
        2,
      ),
    ).toEqual([
      {
        id: "vendor-1:performing:talk",
        kind: "voice",
        position: { x: 2, y: 1.35, z: -3 },
      },
      {
        id: "worker-1:performing:craft",
        kind: "work",
        position: { x: 4, y: 1.35, z: -5 },
      },
    ]);
    expect(spatialActivityFromNpcs("craft-yard", sources, 4)).toEqual([
      {
        id: "worker-1:performing:craft",
        kind: "work",
        position: { x: 4, y: 1.35, z: -5 },
      },
    ]);
  });

  it("does not create audio until explicit unlock and reports a failed unlock without throwing", async () => {
    const factory = vi.fn(() => {
      throw new DOMException("denied", "NotAllowedError");
    });
    const messages: string[] = [];
    const director = new AudioDirector({
      contextFactory: factory,
      onStatus: (message) => messages.push(message),
    });

    director.update(update, 1 / 60);
    expect(factory).not.toHaveBeenCalled();
    await expect(director.unlock()).resolves.toBe(false);
    expect(director.status.audioAvailable).toBe(false);
    expect(messages.at(-1)).toContain("Walking remains available");
    director.dispose();
  });

  it("unlocks on demand and muting immediately zeros the master gain", async () => {
    const context = new FakeAudioContext();
    const director = new AudioDirector({
      contextFactory: () => context as unknown as AudioContext,
      masterVolume: 0.65,
    });

    await expect(director.unlock()).resolves.toBe(true);
    expect(context.resume).toHaveBeenCalledOnce();
    expect(context.master?.gain.value).toBe(0.65);

    director.setMuted(true);
    expect(context.master?.gain.value).toBe(0);
    director.setMuted(false);
    expect(context.master?.gain.value).toBe(0.65);
    director.dispose();
  });

  it("suspends while hidden and resumes only an explicitly unlocked context", async () => {
    const context = new FakeAudioContext();
    const director = new AudioDirector({
      contextFactory: () => context as unknown as AudioContext,
      document,
    });
    await director.unlock();
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    await Promise.resolve();
    expect(context.suspend).toHaveBeenCalledOnce();

    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.waitFor(() =>
      expect(context.resume).toHaveBeenCalledTimes(2)
    );
    expect(context.resume).toHaveBeenCalledTimes(2);
    director.dispose();
  });

  it("updates listener position and orientation without moving world emitters", async () => {
    const context = new FakeAudioContext();
    const director = new AudioDirector({
      contextFactory: () => context as unknown as AudioContext,
    });
    await director.unlock();

    director.update(update, 1 / 60);
    expect(context.listener.positionX.value).toBe(10);
    expect(context.listener.positionY.value).toBe(2);
    expect(context.listener.positionZ.value).toBe(-20);
    expect(context.listener.forwardZ.value).toBe(-1);
    expect(context.panners[0]?.positionX.value).toBe(1);
    expect(context.panners[0]?.positionZ.value).toBe(-2);

    director.update(
      {
        ...update,
        listener: {
          position: { x: 140, y: 3, z: -250 },
          forward: { x: 1, y: 0, z: 0 },
          up: { x: 0, y: 1, z: 0 },
        },
      },
      1 / 60,
    );

    expect(context.listener.positionX.value).toBe(140);
    expect(context.listener.positionZ.value).toBe(-250);
    expect(context.listener.forwardX.value).toBe(1);
    expect(context.listener.forwardZ.value).toBe(0);
    expect(context.panners[0]?.positionX.value).toBe(1);
    expect(context.panners[0]?.positionZ.value).toBe(-2);
    expect(director.status.listener).toEqual({
      position: { x: 140, y: 3, z: -250 },
      forward: { x: 1, y: 0, z: 0 },
      up: { x: 0, y: 1, z: 0 },
    });
    director.dispose();
  });

  it("uses legacy listener setters when AudioParams are unavailable", async () => {
    const context = new FakeAudioContext();
    const setPosition = vi.fn();
    const setOrientation = vi.fn();
    context.listener = {
      setPosition,
      setOrientation,
    } as unknown as typeof context.listener;
    const director = new AudioDirector({
      contextFactory: () => context as unknown as AudioContext,
    });
    await director.unlock();

    director.update(update, 1 / 60);

    expect(setPosition).toHaveBeenCalledWith(10, 2, -20);
    expect(setOrientation).toHaveBeenCalledWith(0, 0, -1, 0, 1, 0);
    director.dispose();
  });

  it("bounds listener coordinates and repairs invalid orientation vectors", async () => {
    const context = new FakeAudioContext();
    const director = new AudioDirector({
      contextFactory: () => context as unknown as AudioContext,
    });
    await director.unlock();

    director.update(
      {
        ...update,
        listener: {
          position: { x: 9_000, y: Number.NaN, z: -9_000 },
          forward: { x: 0, y: 0, z: 0 },
          up: { x: Number.NaN, y: Number.NaN, z: Number.NaN },
        },
      },
      1 / 60,
    );

    expect(director.status.listener).toEqual({
      position: { x: 2_000, y: 0, z: -2_000 },
      forward: { x: 0, y: 0, z: -1 },
      up: { x: 0, y: 1, z: 0 },
    });
    director.dispose();
  });

  it("cleans up a partially constructed graph when unlock fails", async () => {
    const context = new FakeAudioContext();
    const createOscillator = context.createOscillator;
    context.createOscillator = vi.fn(() => {
      if (context.oscillators.length === 0) {
        throw new Error("graph construction failed");
      }
      return createOscillator();
    });
    const director = new AudioDirector({
      contextFactory: () => context as unknown as AudioContext,
    });

    await expect(director.unlock()).resolves.toBe(false);

    expect(context.close).toHaveBeenCalledOnce();
    expect(context.nodes.length).toBeGreaterThan(0);
    expect(context.nodes.every((node) => node.disconnected)).toBe(true);
    expect(
      context.nodes
        .filter((node) => "stop" in node)
        .some((node) => node.stopped),
    ).toBe(true);
    expect(director.status).toMatchObject({
      audioAvailable: false,
      unlocked: false,
      suspended: false,
      activeEmitters: 0,
    });
  });

  it("retains actual running state when suspension is rejected", async () => {
    const context = new FakeAudioContext();
    const director = new AudioDirector({
      contextFactory: () => context as unknown as AudioContext,
      document,
    });
    await director.unlock();
    context.suspend = vi.fn(async () => {
      throw new DOMException("suspend rejected", "InvalidStateError");
    });

    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.waitFor(() => expect(context.suspend).toHaveBeenCalledOnce());

    expect(context.state).toBe("running");
    expect(director.status).toMatchObject({
      audioAvailable: true,
      unlocked: true,
      suspended: false,
    });
    director.dispose();
  });

  it("tears down audio and reports graceful fallback when visibility resume fails", async () => {
    const context = new FakeAudioContext();
    const messages: string[] = [];
    const director = new AudioDirector({
      contextFactory: () => context as unknown as AudioContext,
      document,
      onStatus: (message) => messages.push(message),
    });
    await director.unlock();
    context.state = "suspended";
    context.resume = vi.fn(async () => {
      throw new DOMException("resume rejected", "NotAllowedError");
    });

    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.waitFor(() => expect(context.close).toHaveBeenCalledOnce());

    expect(context.nodes.every((node) => node.disconnected)).toBe(true);
    expect(director.status).toMatchObject({
      audioAvailable: false,
      unlocked: false,
      suspended: false,
      activeEmitters: 0,
    });
    expect(messages.at(-1)).toContain("Walking remains available");
  });

  it("caps concurrent spatial activity emitters and disposes every generated node", async () => {
    const context = new FakeAudioContext();
    const director = new AudioDirector({
      contextFactory: () => context as unknown as AudioContext,
      maxSpatialEmitters: 3,
    });
    await director.unlock();

    director.update(
      {
        ...update,
        npcActivity: Array.from({ length: 8 }, (_, index) => ({
          id: `activity-${index}`,
          kind: index % 2 === 0 ? ("voice" as const) : ("work" as const),
          position: { x: index, y: 1, z: -index },
        })),
      },
      1 / 60,
    );

    expect(director.status.activeEmitters).toBe(3);
    director.dispose();
    expect(context.close).toHaveBeenCalledOnce();
    expect(director.status.activeEmitters).toBe(0);
  });

  it("releases expired spatial nodes once instead of retaining them until dispose", async () => {
    const context = new FakeAudioContext();
    const director = new AudioDirector({
      contextFactory: () => context as unknown as AudioContext,
    });
    await director.unlock();
    director.update(update, 1 / 60);
    const panner = context.panners[0]!;

    context.currentTime = 1;
    director.update({ ...update, npcActivity: [] }, 1 / 60);
    expect(panner.disconnectCount).toBe(1);

    director.dispose();
    expect(panner.disconnectCount).toBe(1);
  });
});
