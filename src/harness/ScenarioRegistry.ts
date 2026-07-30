import {
  SPAWNS,
  type ScenarioSpawnId,
  type SpawnDefinition,
} from "../world/WorldDefinition";
import type { QualityPreset } from "../engine/settings/GameSettings";

export const SCENARIO_IDS = [
  "paddies",
  "village",
  "market-peak",
  "gate",
  "petirtaan",
  "full-loop",
] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];

const DEFAULT_SCENARIO: ScenarioId = "paddies";
const DEFAULT_SEED = 1365;
const LATE_AFTERNOON = 16.25;
const LINEUP_FOCUS = { x: 109.93, y: 0, z: -241.08 } as const;
const LINEUP_VIEWS = ["near", "mid", "far", "side", "back"] as const;
export type DevelopmentLineupView = (typeof LINEUP_VIEWS)[number];

interface ScenarioDefinition {
  spawnId: ScenarioSpawnId;
  timeOfDay: number;
  baseWind: number;
  crowdCount: number;
  quality: QualityPreset;
}

const SCENARIOS: Record<ScenarioId, ScenarioDefinition> = {
  paddies: {
    spawnId: "paddies",
    timeOfDay: LATE_AFTERNOON,
    baseWind: 0.58,
    crowdCount: 2,
    quality: "medium",
  },
  village: {
    spawnId: "village",
    timeOfDay: LATE_AFTERNOON,
    baseWind: 0.46,
    crowdCount: 5,
    quality: "medium",
  },
  "market-peak": {
    spawnId: "market-peak",
    timeOfDay: LATE_AFTERNOON,
    baseWind: 0.52,
    crowdCount: 16,
    quality: "medium",
  },
  gate: {
    spawnId: "gate",
    timeOfDay: LATE_AFTERNOON,
    baseWind: 0.42,
    crowdCount: 6,
    quality: "medium",
  },
  petirtaan: {
    spawnId: "petirtaan",
    timeOfDay: LATE_AFTERNOON,
    baseWind: 0.34,
    crowdCount: 2,
    quality: "medium",
  },
  "full-loop": {
    spawnId: "paddies",
    timeOfDay: LATE_AFTERNOON,
    baseWind: 0.58,
    crowdCount: 2,
    quality: "medium",
  },
};

export interface ResolvedScenario {
  id: ScenarioId;
  seed: number;
  spawn: SpawnDefinition;
  timeOfDay: number;
  windStrength: number;
  crowdCount: number;
  quality: QualityPreset;
  harness: boolean;
  developmentCharacterLineup: boolean;
  developmentLineupView: DevelopmentLineupView | null;
  usedFallback: boolean;
}

export function resolveScenario(
  input: string | URL | URLSearchParams = "",
  developmentBuildOrSeed: boolean | number = import.meta.env.DEV,
): ResolvedScenario {
  const directSeed =
    typeof developmentBuildOrSeed === "number"
      ? developmentBuildOrSeed
      : null;
  const developmentBuild =
    typeof developmentBuildOrSeed === "boolean"
      ? developmentBuildOrSeed
      : import.meta.env.DEV;
  const params =
    directSeed === null
      ? toSearchParams(input)
      : new URLSearchParams({
          scenario: typeof input === "string" ? input : "",
          seed: String(directSeed),
        });
  const requestedScenario = params.get("scenario");
  const requestedSeed = params.get("seed");
  const parsedSeed =
    requestedSeed === null ? DEFAULT_SEED : Number(requestedSeed);
  const scenarioIsValid =
    requestedScenario === null || isScenarioId(requestedScenario);
  const seedIsValid =
    requestedSeed === null ||
    (requestedSeed.trim() !== "" &&
      Number.isSafeInteger(parsedSeed) &&
      parsedSeed >= 0);
  const usedFallback =
    !scenarioIsValid || !seedIsValid;
  const id = usedFallback
    ? DEFAULT_SCENARIO
    : isScenarioId(requestedScenario)
      ? requestedScenario
      : DEFAULT_SCENARIO;
  const seed = usedFallback ? DEFAULT_SEED : parsedSeed;
  const definition = SCENARIOS[id];
  const variation = (seededUnit(seed ^ hashScenario(id)) - 0.5) * 0.16;
  const harness = developmentBuild && params.get("harness") === "1";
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
      : SPAWNS[definition.spawnId];

  return {
    id,
    seed,
    spawn,
    timeOfDay: definition.timeOfDay,
    windStrength: Number(
      Math.min(1, Math.max(0, definition.baseWind + variation)).toFixed(3),
    ),
    crowdCount: definition.crowdCount,
    quality: definition.quality,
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

function isScenarioId(value: string | null): value is ScenarioId {
  return value !== null && Object.hasOwn(SCENARIOS, value);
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
