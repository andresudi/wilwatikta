export type QualityPreset = "low" | "medium" | "high";

export interface GameSettings {
  quality: QualityPreset;
  masterVolume: number;
  mouseSensitivity: number;
  fieldOfView: number;
  reducedMotion: boolean;
  reticle: boolean;
}

export const DEFAULT_GAME_SETTINGS: Readonly<GameSettings> = Object.freeze({
  quality: "medium",
  masterVolume: 1,
  mouseSensitivity: 0.5,
  fieldOfView: 78,
  reducedMotion: false,
  reticle: false,
});

export const SETTINGS_STORAGE_KEY = "wilwatikta.settings.v1";

export interface SettingsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const QUALITY_PRESETS = new Set<QualityPreset>(["low", "medium", "high"]);

export function parseSettings(value: unknown): GameSettings {
  const candidate = isRecord(value) ? value : {};

  return {
    quality: QUALITY_PRESETS.has(candidate.quality as QualityPreset)
      ? (candidate.quality as QualityPreset)
      : DEFAULT_GAME_SETTINGS.quality,
    masterVolume: finiteClamp(
      candidate.masterVolume,
      0,
      1,
      DEFAULT_GAME_SETTINGS.masterVolume,
    ),
    mouseSensitivity: positiveFiniteClamp(
      candidate.mouseSensitivity,
      0.1,
      1.5,
      DEFAULT_GAME_SETTINGS.mouseSensitivity,
    ),
    fieldOfView: finiteClamp(
      candidate.fieldOfView,
      60,
      100,
      DEFAULT_GAME_SETTINGS.fieldOfView,
    ),
    reducedMotion:
      typeof candidate.reducedMotion === "boolean"
        ? candidate.reducedMotion
        : DEFAULT_GAME_SETTINGS.reducedMotion,
    reticle:
      typeof candidate.reticle === "boolean"
        ? candidate.reticle
        : DEFAULT_GAME_SETTINGS.reticle,
  };
}

export class SettingsStore {
  constructor(
    private readonly storage: SettingsStorage,
    private readonly key = SETTINGS_STORAGE_KEY,
  ) {}

  load(): GameSettings {
    let parsed: unknown;
    try {
      const stored = this.storage.getItem(this.key);
      parsed = stored === null ? undefined : JSON.parse(stored);
    } catch {
      parsed = undefined;
    }

    const repaired = parseSettings(parsed);
    this.write(repaired);
    return repaired;
  }

  save(settings: GameSettings): GameSettings {
    const validated = parseSettings(settings);
    this.write(validated);
    return validated;
  }

  private write(settings: GameSettings): void {
    try {
      this.storage.setItem(this.key, JSON.stringify(settings));
    } catch {
      // Storage denial must not prevent the game from running.
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finiteClamp(
  value: unknown,
  minimum: number,
  maximum: number,
  fallback: number,
): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(maximum, Math.max(minimum, value))
    : fallback;
}

function positiveFiniteClamp(
  value: unknown,
  minimum: number,
  maximum: number,
  fallback: number,
): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.min(maximum, Math.max(minimum, value))
    : fallback;
}
