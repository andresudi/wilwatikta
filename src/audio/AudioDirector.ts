import type { Vec3, ZoneId } from "../world/WorldTypes";
import { ZoneMixer, type ZoneGains } from "./ZoneMixer";

export type SpatialActivityKind = "voice" | "work";

export interface SpatialActivityEvent {
  id: string;
  kind: SpatialActivityKind;
  position: Vec3;
}

export interface AudioUpdate {
  zone: ZoneId;
  windStrength: number;
  velocity: Vec3;
  npcActivity: readonly SpatialActivityEvent[];
}

export interface AudioDirectorStatus {
  audioAvailable: boolean;
  unlocked: boolean;
  muted: boolean;
  suspended: boolean;
  activeEmitters: number;
}

export interface AudioDirectorOptions {
  contextFactory?: () => AudioContext;
  document?: Document;
  masterVolume?: number;
  maxSpatialEmitters?: number;
  onStatus?: (message: string) => void;
}

export interface NpcActivitySource {
  id: string;
  state: string;
  position: Vec3;
}

interface SpatialEmitter {
  id: string;
  source: OscillatorNode;
  gain: GainNode;
  panner: PannerNode;
  endsAt: number;
}

type BedKey = keyof ZoneGains;

const BED_KEYS = [
  "field",
  "insects",
  "water",
  "footsteps",
  "settlement",
  "market",
] as const satisfies readonly BedKey[];

export class AudioDirector {
  private readonly contextFactory: () => AudioContext;
  private readonly browserDocument: Document | undefined;
  private readonly maxSpatialEmitters: number;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly beds = new Map<BedKey, GainNode>();
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly emitters: SpatialEmitter[] = [];
  private readonly mixer = new ZoneMixer("paddies");
  private masterVolume: number;
  private muted = false;
  private available = true;
  private unlocked = false;
  private suspended = false;
  private disposed = false;

  constructor(private readonly options: AudioDirectorOptions = {}) {
    this.contextFactory =
      options.contextFactory ??
      (() => {
        const AudioContextConstructor = globalThis.AudioContext;
        if (!AudioContextConstructor) {
          throw new Error("Web Audio is unavailable.");
        }
        return new AudioContextConstructor();
      });
    this.browserDocument =
      options.document ?? (typeof document === "undefined" ? undefined : document);
    this.masterVolume = clamp(options.masterVolume ?? 1, 0, 1);
    this.maxSpatialEmitters = Math.max(
      1,
      Math.floor(options.maxSpatialEmitters ?? 4),
    );
    this.browserDocument?.addEventListener(
      "visibilitychange",
      this.onVisibilityChange,
    );
  }

  get status(): AudioDirectorStatus {
    return {
      audioAvailable: this.available,
      unlocked: this.unlocked,
      muted: this.muted,
      suspended: this.suspended,
      activeEmitters: this.emitters.length,
    };
  }

  async unlock(): Promise<boolean> {
    if (this.disposed || !this.available) {
      return false;
    }

    try {
      if (!this.context) {
        this.context = this.contextFactory();
        this.buildGraph(this.context);
      }
      if (this.context.state === "suspended") {
        await this.context.resume();
      }
      this.unlocked = true;
      this.suspended = this.context.state === "suspended";
      this.applyMasterGain();
      this.options.onStatus?.("Audio enabled.");
      return true;
    } catch {
      this.available = false;
      this.unlocked = false;
      this.options.onStatus?.(
        "Audio unavailable. Walking remains available.",
      );
      return false;
    }
  }

  update(input: AudioUpdate, dtSeconds: number): void {
    if (!this.context || !this.unlocked || this.disposed) {
      return;
    }

    this.releaseExpiredEmitters();
    this.mixer.setZone(input.zone);
    const gains = this.mixer.update(dtSeconds);
    const wind = clamp(input.windStrength, 0, 1);
    const speed = Math.hypot(input.velocity.x, input.velocity.z);
    const activityScale = clamp(input.npcActivity.length / 12, 0.25, 1);

    this.setBedGain("field", gains.field * (0.55 + wind * 0.45));
    this.setBedGain("insects", gains.insects);
    this.setBedGain("water", gains.water);
    this.setBedGain(
      "footsteps",
      gains.footsteps * clamp(speed / 1.75, 0, 1),
    );
    this.setBedGain("settlement", gains.settlement);
    this.setBedGain("market", gains.market * activityScale);

    for (const activity of input.npcActivity) {
      if (this.emitters.length >= this.maxSpatialEmitters) {
        break;
      }
      if (this.emitters.some((emitter) => emitter.id === activity.id)) {
        continue;
      }
      this.createSpatialEmitter(activity);
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterGain();
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = clamp(volume, 0, 1);
    this.applyMasterGain();
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.browserDocument?.removeEventListener(
      "visibilitychange",
      this.onVisibilityChange,
    );
    for (const emitter of this.emitters.splice(0)) {
      stopSource(emitter.source);
      emitter.source.disconnect();
      emitter.gain.disconnect();
      emitter.panner.disconnect();
    }
    for (const source of this.sources.splice(0)) {
      stopSource(source);
      source.disconnect();
    }
    for (const gain of this.beds.values()) {
      gain.disconnect();
    }
    this.beds.clear();
    this.master?.disconnect();
    const context = this.context;
    this.context = null;
    this.master = null;
    this.unlocked = false;
    if (context && context.state !== "closed") {
      void context.close().catch(() => undefined);
    }
  }

  private buildGraph(context: AudioContext): void {
    this.master = context.createGain();
    this.master.connect(context.destination);
    this.applyMasterGain();

    this.createNoiseBed(context, "field", "lowpass", 900, 41);
    this.createOscillatorBed(context, "insects", "sine", 3_200);
    this.createNoiseBed(context, "water", "bandpass", 1_300, 97);
    this.createOscillatorBed(context, "footsteps", "triangle", 82);
    this.createNoiseBed(context, "settlement", "lowpass", 520, 151);
    this.createOscillatorBed(context, "market", "sine", 230);
  }

  private createNoiseBed(
    context: AudioContext,
    key: BedKey,
    filterType: BiquadFilterType,
    frequency: number,
    seed: number,
  ): void {
    const gain = this.createBedGain(context, key);
    const filter = context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = 0.7;
    const buffer = context.createBuffer(
      1,
      Math.max(1, context.sampleRate * 2),
      context.sampleRate,
    );
    fillProjectNoise(buffer.getChannelData(0), seed);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(filter);
    filter.connect(gain);
    source.start();
    this.sources.push(source);
  }

  private createOscillatorBed(
    context: AudioContext,
    key: BedKey,
    type: OscillatorType,
    frequency: number,
  ): void {
    const gain = this.createBedGain(context, key);
    const source = context.createOscillator();
    source.type = type;
    source.frequency.value = frequency;
    source.connect(gain);
    source.start();
    this.sources.push(source);
  }

  private createBedGain(context: AudioContext, key: BedKey): GainNode {
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(this.master!);
    this.beds.set(key, gain);
    return gain;
  }

  private setBedGain(key: BedKey, value: number): void {
    const gain = this.beds.get(key);
    if (gain && this.context) {
      gain.gain.setValueAtTime(clamp(value, 0, 1), this.context.currentTime);
    }
  }

  private createSpatialEmitter(activity: SpatialActivityEvent): void {
    const context = this.context!;
    const source = context.createOscillator();
    const gain = context.createGain();
    const panner = context.createPanner();
    source.type = activity.kind === "voice" ? "sine" : "triangle";
    source.frequency.value =
      activity.kind === "voice"
        ? 170 + hashString(activity.id) % 80
        : 310 + hashString(activity.id) % 140;
    gain.gain.value = activity.kind === "voice" ? 0.025 : 0.018;
    panner.distanceModel = "inverse";
    panner.refDistance = 2;
    panner.maxDistance = 24;
    panner.rolloffFactor = 1.4;
    panner.positionX.value = activity.position.x;
    panner.positionY.value = activity.position.y;
    panner.positionZ.value = activity.position.z;
    source.connect(gain);
    gain.connect(panner);
    panner.connect(this.master!);
    source.start(context.currentTime);
    const duration = activity.kind === "voice" ? 0.32 : 0.16;
    source.stop(context.currentTime + duration);
    this.emitters.push({
      id: activity.id,
      source,
      gain,
      panner,
      endsAt: context.currentTime + duration,
    });
  }

  private releaseExpiredEmitters(): void {
    const now = this.context!.currentTime;
    for (let index = this.emitters.length - 1; index >= 0; index -= 1) {
      const emitter = this.emitters[index]!;
      if (emitter.endsAt > now) {
        continue;
      }
      emitter.source.disconnect();
      emitter.gain.disconnect();
      emitter.panner.disconnect();
      this.emitters.splice(index, 1);
    }
  }

  private applyMasterGain(): void {
    if (this.master && this.context) {
      this.master.gain.setValueAtTime(
        this.muted ? 0 : this.masterVolume,
        this.context.currentTime,
      );
    }
  }

  private readonly onVisibilityChange = (): void => {
    if (!this.context || !this.unlocked || this.disposed) {
      return;
    }
    if (this.browserDocument?.hidden) {
      this.suspended = true;
      void this.context.suspend().catch(() => undefined);
      return;
    }
    this.suspended = false;
    void this.context.resume().catch(() => {
      this.available = false;
      this.options.onStatus?.(
        "Audio unavailable. Walking remains available.",
      );
    });
  };
}

export function spatialActivityFromNpcs(
  npcs: readonly NpcActivitySource[],
  maximum = 4,
): SpatialActivityEvent[] {
  const events: SpatialActivityEvent[] = [];
  const limit = Math.max(0, Math.floor(maximum));
  for (const npc of npcs) {
    if (events.length >= limit) {
      break;
    }
    if (npc.state.startsWith("walking:")) {
      continue;
    }
    const work = /craft|unload|arrange|sell/.test(npc.state);
    events.push({
      id: `${npc.id}:${npc.state}`,
      kind: work ? "work" : "voice",
      position: {
        x: npc.position.x,
        y: npc.position.y + 1.35,
        z: npc.position.z,
      },
    });
  }
  return events;
}

function fillProjectNoise(data: Float32Array, seed: number): void {
  let state = seed >>> 0;
  for (let index = 0; index < data.length; index += 1) {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    data[index] = (state / 0xffff_ffff) * 2 - 1;
  }
}

function stopSource(source: AudioScheduledSourceNode): void {
  try {
    source.stop();
  } catch {
    // A source that has already ended still owns disconnectable nodes.
  }
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Number.isFinite(value)
    ? Math.min(maximum, Math.max(minimum, value))
    : minimum;
}

function hashString(value: string): number {
  let hash = 2_166_136_261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
}
