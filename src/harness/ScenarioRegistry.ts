import {
  SPAWNS,
  type ScenarioSpawnId,
  type SpawnDefinition,
} from "../world/WorldDefinition";

const DEFAULT_SCENARIO: ScenarioSpawnId = "paddies";
const DEFAULT_SEED = 1365;
const LATE_AFTERNOON = 16.25;
const LINEUP_FOCUS = { x: 109.93, y: 0, z: -241.08 } as const;
const LINEUP_VIEWS = ["near", "mid", "far", "side", "back"] as const;
export type DevelopmentLineupView = (typeof LINEUP_VIEWS)[number];
const BASE_WIND: Record<ScenarioSpawnId, number> = {
  paddies: 0.58,
  village: 0.46,
  "market-peak": 0.52,
  gate: 0.42,
  petirtaan: 0.34,
};

export interface ResolvedScenario {
  id: ScenarioSpawnId;
  seed: number;
  spawn: SpawnDefinition;
  timeOfDay: number;
  windStrength: number;
  harness: boolean;
  developmentCharacterLineup: boolean;
  developmentLineupView: DevelopmentLineupView | null;
  usedFallback: boolean;
}

export function resolveScenario(
  input: string | URL | URLSearchParams = "",
  developmentBuild = import.meta.env.DEV,
): ResolvedScenario {
  const params = toSearchParams(input);
  const requestedScenario = params.get("scenario");
  const id = isScenarioId(requestedScenario)
    ? requestedScenario
    : DEFAULT_SCENARIO;
  const requestedSeed = params.get("seed");
  const hasRequestedSeed =
    requestedSeed !== null && requestedSeed.trim() !== "";
  const parsedSeed = hasRequestedSeed ? Number(requestedSeed) : DEFAULT_SEED;
  const seedIsValid = Number.isSafeInteger(parsedSeed) && parsedSeed >= 0;
  const seed = seedIsValid ? parsedSeed : DEFAULT_SEED;
  const usedFallback =
    (requestedScenario !== null && !isScenarioId(requestedScenario)) ||
    (hasRequestedSeed && !seedIsValid);
  const variation = (seededUnit(seed ^ hashScenario(id)) - 0.5) * 0.16;
  const harness = params.get("harness") === "1";
  const developmentCharacterLineup =
    developmentBuild && harness && params.get("lineup") === "1";
  const requestedLineupView = params.get("lineupView");
  const developmentLineupView = developmentCharacterLineup
    ? isLineupView(requestedLineupView)
      ? requestedLineupView
      : "near"
    : null;
  const spawn =
    id === "market-peak" && developmentLineupView
      ? lineupSpawn(developmentLineupView)
      : SPAWNS[id];

  return {
    id,
    seed,
    spawn,
    timeOfDay: LATE_AFTERNOON,
    windStrength: Number(
      Math.min(1, Math.max(0, BASE_WIND[id] + variation)).toFixed(3),
    ),
    harness,
    developmentCharacterLineup,
    developmentLineupView,
    usedFallback,
  };
}

function lineupSpawn(view: DevelopmentLineupView): SpawnDefinition {
  const base = SPAWNS["market-peak"];
  if (view === "near") return base;
  const frontX = base.position.x - LINEUP_FOCUS.x;
  const frontZ = base.position.z - LINEUP_FOCUS.z;
  const frontLength = Math.hypot(frontX, frontZ);
  const unitX = frontX / frontLength;
  const unitZ = frontZ / frontLength;
  const distance =
    view === "mid"
      ? 22
      : view === "far"
        ? 42
        : view === "back"
          ? 13
          : 11;
  const angle =
    view === "side"
      ? (55 * Math.PI) / 180
      : view === "back"
        ? (130 * Math.PI) / 180
        : 0;
  const viewX = unitX * Math.cos(angle) + unitZ * Math.sin(angle);
  const viewZ = unitZ * Math.cos(angle) - unitX * Math.sin(angle);
  const position = {
    x: LINEUP_FOCUS.x + viewX * distance,
    y: 0,
    z: LINEUP_FOCUS.z + viewZ * distance,
  };
  const deltaX = LINEUP_FOCUS.x - position.x;
  const deltaZ = LINEUP_FOCUS.z - position.z;
  return {
    ...base,
    position,
    yawRadians: Math.atan2(-deltaX, -deltaZ),
    pitchRadians: -0.035,
  };
}

function isLineupView(value: string | null): value is DevelopmentLineupView {
  return value !== null && LINEUP_VIEWS.includes(value as DevelopmentLineupView);
}

function toSearchParams(input: string | URL | URLSearchParams): URLSearchParams {
  if (input instanceof URLSearchParams) {
    return new URLSearchParams(input);
  }
  if (input instanceof URL) {
    return new URLSearchParams(input.searchParams);
  }
  if (input.startsWith("?")) {
    return new URLSearchParams(input);
  }
  try {
    return new URL(input, "https://wilwatikta.local").searchParams;
  } catch {
    return new URLSearchParams();
  }
}

function isScenarioId(value: string | null): value is ScenarioSpawnId {
  return value !== null && Object.hasOwn(SPAWNS, value);
}

function hashScenario(value: string): number {
  let hash = 0;
  for (const character of value) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x45d9f3b);
  }
  return hash;
}

function seededUnit(seed: number): number {
  let value = seed | 0;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return ((value ^ (value >>> 15)) >>> 0) / 4_294_967_296;
}
