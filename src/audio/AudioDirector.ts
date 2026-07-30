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
  listener: ListenerPose;
  npcActivity: readonly SpatialActivityEvent[];
}

export interface ListenerPose {
  position: Vec3;
  forward: Vec3;
  up: Vec3;
}

export interface AudioDirectorStatus {
  audioAvailable: boolean;
  unlocked: boolean;
  muted: boolean;
  suspended: boolean;
  activeEmitters: number;
  listener: ListenerPose;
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
  private readonly ownedNodes: AudioNode[] = [];
  private readonly mixer = new ZoneMixer("paddies");
  private readonly listenerPose: ListenerPose = {
    position: { x: 0, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: -1 },
    up: { x: 0, y: 1, z: 0 },
  };
  private visibilityTask: Promise<void> = Promise.resolve();
  private masterVolume: number;
  private muted = false;
  private available = true;
  private unlocked = false;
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
      suspended: this.context?.state === "suspended",
      activeEmitters: this.emitters.length,
      listener: copyListenerPose(this.listenerPose),
    };
  }

  async unlock(): Promise<boolean> {
    if (this.disposed || !this.available) {
      return false;
    }

    let context = this.context;
    try {
      if (!context) {
        context = this.contextFactory();
        this.context = context;
        this.buildGraph(context);
      }
      if (context.state === "suspended") {
        await context.resume();
      }
      if (context.state !== "running") {
        throw new Error("Audio context did not enter the running state.");
      }
      this.unlocked = true;
      this.applyMasterGain();
      this.options.onStatus?.("Audio enabled.");
      return true;
    } catch {
      await this.failAudio(context);
      return false;
    }
  }

  update(input: AudioUpdate, dtSeconds: number): void {
    if (!this.context || !this.unlocked || this.disposed) {
      return;
    }

    this.releaseExpiredEmitters();
    this.updateListener(input.listener);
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
    const context = this.context;
    this.context = null;
    this.unlocked = false;
    this.releaseGraph();
    if (context && context.state !== "closed") {
      void context.close().catch(() => undefined);
    }
  }

  private buildGraph(context: AudioContext): void {
    this.master = this.own(context.createGain());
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
    const filter = this.own(context.createBiquadFilter());
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = 0.7;
    const buffer = context.createBuffer(
      1,
      Math.max(1, context.sampleRate * 2),
      context.sampleRate,
    );
    fillProjectNoise(buffer.getChannelData(0), seed);
    const source = this.own(context.createBufferSource());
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
    const source = this.own(context.createOscillator());
    source.type = type;
    source.frequency.value = frequency;
    source.connect(gain);
    source.start();
    this.sources.push(source);
  }

  private createBedGain(context: AudioContext, key: BedKey): GainNode {
    const gain = this.own(context.createGain());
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
    const source = this.own(context.createOscillator());
    const gain = this.own(context.createGain());
    const panner = this.own(context.createPanner());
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
    setPannerPosition(panner, activity.position, context.currentTime);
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
      this.forgetOwned(emitter.source);
      this.forgetOwned(emitter.gain);
      this.forgetOwned(emitter.panner);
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

  private updateListener(pose: ListenerPose): void {
    if (!this.context) {
      return;
    }
    copyBoundedPosition(this.listenerPose.position, pose.position);
    copyNormalizedDirection(
      this.listenerPose.forward,
      pose.forward,
      DEFAULT_FORWARD,
    );
    copyNormalizedDirection(this.listenerPose.up, pose.up, DEFAULT_UP);

    const listener = this.context.listener;
    const time = this.context.currentTime;
    if (hasModernListenerParams(listener)) {
      listener.positionX.setValueAtTime(this.listenerPose.position.x, time);
      listener.positionY.setValueAtTime(this.listenerPose.position.y, time);
      listener.positionZ.setValueAtTime(this.listenerPose.position.z, time);
      listener.forwardX.setValueAtTime(this.listenerPose.forward.x, time);
      listener.forwardY.setValueAtTime(this.listenerPose.forward.y, time);
      listener.forwardZ.setValueAtTime(this.listenerPose.forward.z, time);
      listener.upX.setValueAtTime(this.listenerPose.up.x, time);
      listener.upY.setValueAtTime(this.listenerPose.up.y, time);
      listener.upZ.setValueAtTime(this.listenerPose.up.z, time);
      return;
    }
    const legacy = listener as AudioListener & LegacyAudioListener;
    legacy.setPosition?.(
      this.listenerPose.position.x,
      this.listenerPose.position.y,
      this.listenerPose.position.z,
    );
    legacy.setOrientation?.(
      this.listenerPose.forward.x,
      this.listenerPose.forward.y,
      this.listenerPose.forward.z,
      this.listenerPose.up.x,
      this.listenerPose.up.y,
      this.listenerPose.up.z,
    );
  }

  private own<T extends AudioNode>(node: T): T {
    this.ownedNodes.push(node);
    return node;
  }

  private forgetOwned(node: AudioNode): void {
    const index = this.ownedNodes.indexOf(node);
    if (index >= 0) {
      this.ownedNodes.splice(index, 1);
    }
  }

  private releaseGraph(): void {
    for (const emitter of this.emitters.splice(0)) {
      stopSource(emitter.source);
    }
    for (const source of this.sources.splice(0)) {
      stopSource(source);
    }
    for (const node of this.ownedNodes.splice(0)) {
      try {
        node.disconnect();
      } catch {
        // Continue releasing all remaining graph nodes.
      }
    }
    this.beds.clear();
    this.master = null;
  }

  private async failAudio(context: AudioContext | null): Promise<void> {
    if (context && this.context === context) {
      this.context = null;
    }
    this.releaseGraph();
    if (context && context.state !== "closed") {
      try {
        await context.close();
      } catch {
        // Failed cleanup must not block the walking experience.
      }
    }
    this.available = false;
    this.unlocked = false;
    this.options.onStatus?.(
      "Audio unavailable. Walking remains available.",
    );
  }

  private async reconcileVisibility(): Promise<void> {
    const context = this.context;
    if (!context || !this.unlocked || this.disposed) {
      return;
    }
    if (this.browserDocument?.hidden) {
      try {
        await context.suspend();
      } catch {
        // Status derives from the context's actual state after rejection.
      }
      return;
    }
    try {
      await context.resume();
      if (context.state !== "running") {
        throw new Error("Audio context did not resume.");
      }
    } catch {
      if (!this.disposed && this.context === context) {
        await this.failAudio(context);
      }
    }
  }

  private readonly onVisibilityChange = (): void => {
    if (!this.context || !this.unlocked || this.disposed) {
      return;
    }
    this.visibilityTask = this.visibilityTask.then(() =>
      this.reconcileVisibility()
    );
  };
}

export function spatialActivityFromNpcs(
  zone: ZoneId,
  npcs: readonly NpcActivitySource[],
  maximum = 4,
): SpatialActivityEvent[] {
  const events: SpatialActivityEvent[] = [];
  const limit = Math.max(0, Math.floor(maximum));
  if (!SPATIAL_ACTIVITY_ZONES.has(zone)) {
    return events;
  }
  for (const npc of npcs) {
    if (events.length >= limit) {
      break;
    }
    if (npc.state.startsWith("walking:")) {
      continue;
    }
    const work = WORK_ACTIVITY.test(npc.state);
    const voice = VOICE_ACTIVITY.test(npc.state);
    if (
      (!work && !voice) ||
      (zone === "craft-yard" && !work)
    ) {
      continue;
    }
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

interface LegacyAudioListener {
  setPosition?(x: number, y: number, z: number): void;
  setOrientation?(
    forwardX: number,
    forwardY: number,
    forwardZ: number,
    upX: number,
    upY: number,
    upZ: number,
  ): void;
}

interface LegacyPannerNode {
  setPosition?(x: number, y: number, z: number): void;
}

const MAX_LISTENER_COORDINATE = 2_000;
const DEFAULT_FORWARD: Readonly<Vec3> = { x: 0, y: 0, z: -1 };
const DEFAULT_UP: Readonly<Vec3> = { x: 0, y: 1, z: 0 };
const SPATIAL_ACTIVITY_ZONES = new Set<ZoneId>([
  "village",
  "market",
  "craft-yard",
  "gate",
]);
const WORK_ACTIVITY = /craft|unload|arrange|fetch-water/;
const VOICE_ACTIVITY = /talk|listen|converse|greet|sell|browse/;

function hasModernListenerParams(
  listener: AudioListener,
): listener is AudioListener & {
  positionX: AudioParam;
  positionY: AudioParam;
  positionZ: AudioParam;
  forwardX: AudioParam;
  forwardY: AudioParam;
  forwardZ: AudioParam;
  upX: AudioParam;
  upY: AudioParam;
  upZ: AudioParam;
} {
  return (
    typeof listener.positionX?.setValueAtTime === "function" &&
    typeof listener.forwardX?.setValueAtTime === "function" &&
    typeof listener.upX?.setValueAtTime === "function"
  );
}

function setPannerPosition(
  panner: PannerNode,
  position: Vec3,
  time: number,
): void {
  if (typeof panner.positionX?.setValueAtTime === "function") {
    panner.positionX.setValueAtTime(position.x, time);
    panner.positionY.setValueAtTime(position.y, time);
    panner.positionZ.setValueAtTime(position.z, time);
    return;
  }
  (panner as PannerNode & LegacyPannerNode).setPosition?.(
    position.x,
    position.y,
    position.z,
  );
}

function copyBoundedPosition(target: Vec3, source: Vec3): void {
  target.x = boundedCoordinate(source.x);
  target.y = boundedCoordinate(source.y);
  target.z = boundedCoordinate(source.z);
}

function copyNormalizedDirection(
  target: Vec3,
  source: Vec3,
  fallback: Readonly<Vec3>,
): void {
  const x = Number.isFinite(source.x) ? source.x : fallback.x;
  const y = Number.isFinite(source.y) ? source.y : fallback.y;
  const z = Number.isFinite(source.z) ? source.z : fallback.z;
  const length = Math.hypot(x, y, z);
  if (length <= 1e-9) {
    target.x = fallback.x;
    target.y = fallback.y;
    target.z = fallback.z;
    return;
  }
  target.x = x / length;
  target.y = y / length;
  target.z = z / length;
}

function copyListenerPose(pose: ListenerPose): ListenerPose {
  return {
    position: { ...pose.position },
    forward: { ...pose.forward },
    up: { ...pose.up },
  };
}

function boundedCoordinate(value: number): number {
  return Number.isFinite(value)
    ? clamp(value, -MAX_LISTENER_COORDINATE, MAX_LISTENER_COORDINATE)
    : 0;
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
