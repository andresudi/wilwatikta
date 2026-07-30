import { describe, expect, it } from "vitest";
import {
  SETTINGS_STORAGE_KEY,
  SettingsStore,
  parseSettings,
} from "../../../src/engine/settings/GameSettings";

describe("GameSettings", () => {
  it("repairs invalid stored settings to the exact defaults", () => {
    const parsed = parseSettings({
      quality: "impossible",
      masterVolume: 4,
      mouseSensitivity: -2,
      fieldOfView: Number.NaN,
      reducedMotion: "no",
      reticle: 1,
    });

    expect(parsed).toEqual({
      quality: "medium",
      masterVolume: 1,
      mouseSensitivity: 0.5,
      fieldOfView: 78,
      reducedMotion: false,
      reticle: false,
    });
  });

  it("accepts each quality tier and clamps finite numeric controls", () => {
    expect(
      parseSettings({
        quality: "high",
        masterVolume: -0.25,
        mouseSensitivity: 3,
        fieldOfView: 120,
        reducedMotion: true,
        reticle: true,
      }),
    ).toEqual({
      quality: "high",
      masterVolume: 0,
      mouseSensitivity: 1.5,
      fieldOfView: 100,
      reducedMotion: true,
      reticle: true,
    });
    expect(parseSettings({ quality: "low" }).quality).toBe("low");
  });

  it("repairs malformed JSON without throwing and persists the repaired value", () => {
    const values = new Map<string, string>([
      [SETTINGS_STORAGE_KEY, "{not json"],
    ]);
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    const store = new SettingsStore(storage);

    expect(store.load()).toEqual({
      quality: "medium",
      masterVolume: 1,
      mouseSensitivity: 0.5,
      fieldOfView: 78,
      reducedMotion: false,
      reticle: false,
    });

    expect(JSON.parse(values.get(SETTINGS_STORAGE_KEY)!)).toEqual(store.load());
  });

  it("round-trips validated settings through storage", () => {
    const values = new Map<string, string>();
    const store = new SettingsStore({
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });

    store.save({
      quality: "high",
      masterVolume: 0.35,
      mouseSensitivity: 0.9,
      fieldOfView: 88,
      reducedMotion: true,
      reticle: true,
    });

    expect(store.load()).toEqual({
      quality: "high",
      masterVolume: 0.35,
      mouseSensitivity: 0.9,
      fieldOfView: 88,
      reducedMotion: true,
      reticle: true,
    });
  });
});
