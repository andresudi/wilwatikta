import { describe, expect, it, vi } from "vitest";
import {
  AssetManager,
  RequiredAssetError,
} from "../../../src/engine/resources/AssetManager";

describe("AssetManager", () => {
  it("turns a required loader rejection into the exact typed safe failure", async () => {
    const manager = new AssetManager();

    await expect(
      manager.loadRequired("world-definition", async () => {
        throw new Error("private CDN token=secret");
      }),
    ).rejects.toMatchObject({
      name: "RequiredAssetError",
      code: "REQUIRED_ASSET_FAILED",
      message: "A required game asset could not be loaded. Please reload and try again.",
      assetId: "world-definition",
    });
  });

  it("allows a required asset to succeed on a later retry", async () => {
    const manager = new AssetManager();
    let attempts = 0;
    const loader = async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("temporary");
      return { kind: "world" };
    };

    await expect(manager.loadRequired("world", loader)).rejects.toBeInstanceOf(
      RequiredAssetError,
    );
    await expect(manager.loadRequired("world", loader)).resolves.toEqual({
      kind: "world",
    });
  });

  it("logs an optional failure once and returns the documented fallback", async () => {
    const warn = vi.fn();
    const manager = new AssetManager({ warn });
    const fallback = { kind: "simple-geometry", documented: true } as const;
    const reject = async () => {
      throw new Error("missing");
    };

    await expect(
      manager.loadOptional("market-vessel", reject, fallback),
    ).resolves.toBe(fallback);
    await expect(
      manager.loadOptional("market-vessel", reject, fallback),
    ).resolves.toBe(fallback);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("market-vessel");
    expect(warn.mock.calls[0]?.[0]).not.toContain("missing");
  });
});
