export interface CharacterVariant {
  seed: number;
  height: number;
  shoulderScale: number;
  skin: number;
  upperCloth: number;
  wrappedCloth: number;
  hairStyle: "tied" | "cropped" | "covered";
  accessory: "none" | "basket" | "pole-load" | "vessel" | "tool";
}

export const CHARACTER_SKIN_TONES = [
  0x6f432f, 0x7e4d35, 0x8e5b3e, 0x9f6a48, 0xae7958,
] as const;

export const CHARACTER_UPPER_CLOTH = [
  0x7b3f35, 0x9b5840, 0xb47545, 0x687350, 0x556b68, 0x76526a,
] as const;

export const CHARACTER_WRAPPED_CLOTH = [
  0x443e35, 0x5b4a38, 0x6f5a3e, 0x645e4a, 0x3f5550, 0x68414a,
] as const;

const HAIR_STYLES: readonly CharacterVariant["hairStyle"][] = [
  "tied",
  "cropped",
  "covered",
];
const ACCESSORIES: readonly CharacterVariant["accessory"][] = [
  "none",
  "basket",
  "pole-load",
  "vessel",
  "tool",
];

export function makeVariant(seed: number): CharacterVariant {
  const stableSeed = Number.isSafeInteger(seed) ? seed : 1365;
  return {
    seed: stableSeed,
    height: roundTo(1.53 + seededUnit(stableSeed, 11) * 0.25, 3),
    shoulderScale: roundTo(0.88 + seededUnit(stableSeed, 23) * 0.25, 3),
    skin: pick(CHARACTER_SKIN_TONES, seededUnit(stableSeed, 37)),
    upperCloth: pick(CHARACTER_UPPER_CLOTH, seededUnit(stableSeed, 41)),
    wrappedCloth: pick(
      CHARACTER_WRAPPED_CLOTH,
      seededUnit(stableSeed, 53),
    ),
    hairStyle: pick(HAIR_STYLES, seededUnit(stableSeed, 67)),
    accessory: pick(ACCESSORIES, seededUnit(stableSeed, 79)),
  };
}

function pick<T>(values: readonly T[], unit: number): T {
  return values[Math.min(values.length - 1, Math.floor(unit * values.length))]!;
}

function roundTo(value: number, places: number): number {
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

function seededUnit(seed: number, salt: number): number {
  let value = Math.imul(seed | 0, 0x9e3779b1) ^ salt;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return ((value ^ (value >>> 15)) >>> 0) / 4_294_967_296;
}
