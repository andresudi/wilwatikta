// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "../../../src/ui/AppShell";
import type { GameSettings } from "../../../src/engine/settings/GameSettings";

const settings: GameSettings = {
  quality: "medium",
  masterVolume: 1,
  mouseSensitivity: 0.5,
  fieldOfView: 78,
  reducedMotion: false,
  reticle: false,
};

const shells: AppShell[] = [];

afterEach(() => {
  for (const shell of shells.splice(0)) {
    shell.dispose();
  }
  document.body.replaceChildren();
});

function createShell(callbacks: ConstructorParameters<typeof AppShell>[2] = {}) {
  const host = document.createElement("main");
  document.body.append(host);
  const shell = new AppShell(host, settings, callbacks);
  shells.push(shell);
  return { host, shell };
}

describe("AppShell", () => {
  it("renders labelled keyboard-reachable controls and an announcing status", () => {
    const { host, shell } = createShell();

    const start = host.querySelector("#start-button");
    expect(start).toBeInstanceOf(HTMLButtonElement);
    expect(start?.textContent).toContain("Begin walk");
    expect(host.querySelector('label[for="quality-setting"]')).not.toBeNull();
    expect(host.querySelector('label[for="volume-setting"]')).not.toBeNull();
    expect(host.querySelector('label[for="sensitivity-setting"]')).not.toBeNull();
    expect(host.querySelector('label[for="fov-setting"]')).not.toBeNull();
    expect(host.querySelector('label[for="reduced-motion-setting"]')).not.toBeNull();
    expect(host.querySelector('label[for="reticle-setting"]')).not.toBeNull();
    expect(host.querySelector("#game-status")?.getAttribute("aria-live")).toBe(
      "polite",
    );

    shell.setStatus("Audio unavailable. Walking remains available.");
    expect(host.querySelector("#game-status")?.textContent).toContain(
      "Walking remains available",
    );
  });

  it("keeps start visible while loading, hides all chrome while walking, and shows resume on pause", () => {
    const { host, shell } = createShell();
    const overlay = host.querySelector("#start-overlay") as HTMLElement;
    const start = host.querySelector("#start-button") as HTMLButtonElement;

    expect(overlay.hidden).toBe(false);
    expect(start.disabled).toBe(true);
    shell.setReady();
    expect(start.disabled).toBe(false);

    shell.setWalking();
    const settingsPanel = host.querySelector(".settings-panel") as HTMLElement;
    const status = host.querySelector("#game-status") as HTMLElement;
    const reticle = host.querySelector(".game-reticle") as HTMLElement;
    expect(overlay.hidden).toBe(true);
    expect(settingsPanel.closest("[hidden]")).toBe(overlay);
    expect(status.closest("[hidden]")).toBe(overlay);
    expect(reticle.hidden).toBe(true);

    shell.setPaused();
    expect(overlay.hidden).toBe(false);
    expect(start.textContent).toContain("Resume walk");
    expect(host.querySelector("#overlay-title")?.classList).toContain(
      "pause-title",
    );
    expect(document.activeElement).toBe(start);
  });

  it("activates the same start action by mouse click and keyboard", () => {
    const onStart = vi.fn();
    const { host, shell } = createShell({ onStart });
    const start = host.querySelector("#start-button") as HTMLButtonElement;
    shell.setReady();

    start.click();
    start.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        code: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(onStart).toHaveBeenCalledTimes(2);
  });

  it("publishes validated setting changes and only shows the optional reticle while walking", () => {
    const onSettingsChange = vi.fn();
    const onMuteChange = vi.fn();
    const { host, shell } = createShell({
      onSettingsChange,
      onMuteChange,
    });
    const reticleToggle = host.querySelector(
      "#reticle-setting",
    ) as HTMLInputElement;
    const mute = host.querySelector("#mute-setting") as HTMLInputElement;

    reticleToggle.checked = true;
    reticleToggle.dispatchEvent(new Event("change", { bubbles: true }));
    expect(onSettingsChange).toHaveBeenLastCalledWith({
      ...settings,
      reticle: true,
    });
    expect(host.querySelector(".game-reticle")?.hasAttribute("hidden")).toBe(
      true,
    );

    shell.setWalking();
    expect(host.querySelector(".game-reticle")?.hasAttribute("hidden")).toBe(
      false,
    );

    mute.checked = true;
    mute.dispatchEvent(new Event("change", { bubbles: true }));
    expect(onMuteChange).toHaveBeenCalledWith(true);
  });

  it("offers an accessible reversible quality recommendation", () => {
    const onQualityRecommendationAccept = vi.fn();
    const onQualityRecommendationDecline = vi.fn();
    const { host, shell } = createShell({
      onQualityRecommendationAccept,
      onQualityRecommendationDecline,
    });
    shell.setWalking();

    shell.showQualityRecommendation("medium");
    const recommendation = host.querySelector(
      "#quality-recommendation",
    ) as HTMLElement;
    expect(recommendation.hidden).toBe(false);
    expect(recommendation.getAttribute("role")).toBe("status");
    expect(recommendation.textContent).toContain("Medium");

    shell.setQualityRecommendation(null);
    expect(recommendation.hidden).toBe(true);

    shell.setQualityRecommendation("medium");
    expect(recommendation.hidden).toBe(false);
    (
      host.querySelector("#quality-recommendation-keep") as HTMLButtonElement
    ).click();
    expect(onQualityRecommendationDecline).toHaveBeenCalledOnce();
    expect(recommendation.hidden).toBe(true);

    shell.showQualityRecommendation("medium");
    (
      host.querySelector("#quality-recommendation-apply") as HTMLButtonElement
    ).click();
    expect(onQualityRecommendationAccept).toHaveBeenCalledWith("medium");
    expect(recommendation.hidden).toBe(true);
  });

  it("keeps an enabled retry control after pointer-lock denial", () => {
    const onStart = vi.fn();
    const { host, shell } = createShell({ onStart });
    shell.setWalking();

    shell.setPointerLockDenied();
    const overlay = host.querySelector("#start-overlay") as HTMLElement;
    const start = host.querySelector("#start-button") as HTMLButtonElement;
    expect(overlay.hidden).toBe(false);
    expect(start.disabled).toBe(false);
    expect(start.textContent).toContain("Retry");
    expect(host.querySelector("#game-status")?.textContent).toContain(
      "Mouse capture was not granted",
    );

    start.click();
    expect(onStart).toHaveBeenCalledOnce();
  });

  it("mounts an accessible WebGL failure instead of leaving a blank canvas", () => {
    const { host, shell } = createShell();

    shell.setFatalError(
      "WEBGL_UNAVAILABLE",
      "WebGL is unavailable. Enable hardware acceleration or use a supported browser.",
    );

    const alert = host.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain("WebGL is unavailable");
    expect(alert.dataset.errorCode).toBe("WEBGL_UNAVAILABLE");
    expect((host.querySelector("#start-button") as HTMLButtonElement).hidden).toBe(
      true,
    );
  });
});
