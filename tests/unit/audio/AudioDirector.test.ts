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
  connect(): this {
    return this;
  }
  disconnect(): void {}
  start(): void {}
  stop(): void {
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
    const node = new FakeNode();
    this.master ??= node;
    return node;
  };
  createBiquadFilter = () => new FakeNode();
  createBufferSource = () => new FakeNode();
  createOscillator = () => {
    const node = new FakeNode();
    this.oscillators.push(node);
    return node;
  };
  createPanner = () => new FakeNode();
  createBuffer = (_channels: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  });
}

const update = {
  zone: "market" as const,
  windStrength: 0.6,
  velocity: { x: 1, y: 0, z: 0 },
  npcActivity: [
    {
      id: "vendor-1:talk",
      kind: "voice" as const,
      position: { x: 1, y: 1.5, z: -2 },
    },
  ],
};

describe("AudioDirector", () => {
  it("derives bounded market voice and work events from active NPC state", () => {
    expect(
      spatialActivityFromNpcs(
        [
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
            id: "walker-1",
            state: "walking:travel",
            position: { x: 8, y: 0, z: -9 },
          },
        ],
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
    await Promise.resolve();
    expect(context.resume).toHaveBeenCalledTimes(2);
    director.dispose();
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
});
