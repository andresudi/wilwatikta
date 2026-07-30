import type { ZoneId } from "../world/WorldTypes";

export interface ZoneGains {
  field: number;
  insects: number;
  water: number;
  footsteps: number;
  settlement: number;
  market: number;
}

const CROSSFADE_SECONDS = 2;

const ZONE_GAINS: Record<ZoneId, Readonly<ZoneGains>> = {
  paddies: {
    field: 0.28,
    insects: 0.24,
    water: 0.2,
    footsteps: 0.08,
    settlement: 0.04,
    market: 0,
  },
  village: {
    field: 0.18,
    insects: 0.13,
    water: 0.06,
    footsteps: 0.11,
    settlement: 0.28,
    market: 0.08,
  },
  market: {
    field: 0.08,
    insects: 0.03,
    water: 0,
    footsteps: 0.14,
    settlement: 0.25,
    market: 0.45,
  },
  "craft-yard": {
    field: 0.1,
    insects: 0.06,
    water: 0,
    footsteps: 0.13,
    settlement: 0.28,
    market: 0.3,
  },
  gate: {
    field: 0.16,
    insects: 0.1,
    water: 0.02,
    footsteps: 0.12,
    settlement: 0.22,
    market: 0.16,
  },
  petirtaan: {
    field: 0.12,
    insects: 0.13,
    water: 0.36,
    footsteps: 0.07,
    settlement: 0.06,
    market: 0,
  },
  bamboo: {
    field: 0.3,
    insects: 0.22,
    water: 0.08,
    footsteps: 0.08,
    settlement: 0.03,
    market: 0,
  },
};

export class ZoneMixer {
  private current: ZoneGains;
  private start: ZoneGains;
  private target: ZoneGains;
  private targetZone: ZoneId;
  private elapsed = CROSSFADE_SECONDS;

  constructor(initialZone: ZoneId) {
    this.targetZone = initialZone;
    this.current = copyGains(ZONE_GAINS[initialZone]);
    this.start = copyGains(this.current);
    this.target = copyGains(this.current);
  }

  get gains(): ZoneGains {
    return copyGains(this.current);
  }

  setZone(zone: ZoneId): void {
    if (zone === this.targetZone) {
      return;
    }
    this.targetZone = zone;
    this.start = copyGains(this.current);
    this.target = copyGains(ZONE_GAINS[zone]);
    this.elapsed = 0;
  }

  update(dtSeconds: number): ZoneGains {
    const dt = Number.isFinite(dtSeconds) ? Math.max(0, dtSeconds) : 0;
    this.elapsed = Math.min(CROSSFADE_SECONDS, this.elapsed + dt);
    if (this.elapsed === CROSSFADE_SECONDS) {
      this.current = copyGains(this.target);
      return this.gains;
    }
    const progress = this.elapsed / CROSSFADE_SECONDS;
    this.current = mapGains((key) =>
      this.start[key] + (this.target[key] - this.start[key]) * progress
    );
    return this.gains;
  }
}

const GAIN_KEYS = [
  "field",
  "insects",
  "water",
  "footsteps",
  "settlement",
  "market",
] as const satisfies readonly (keyof ZoneGains)[];

function copyGains(gains: Readonly<ZoneGains>): ZoneGains {
  return mapGains((key) => gains[key]);
}

function mapGains(resolve: (key: keyof ZoneGains) => number): ZoneGains {
  return Object.fromEntries(
    GAIN_KEYS.map((key) => [key, resolve(key)]),
  ) as unknown as ZoneGains;
}
