import {
  parseSettings,
  type GameSettings,
  type QualityPreset,
} from "../engine/settings/GameSettings";

export interface AppShellCallbacks {
  onStart?: () => void;
  onSettingsChange?: (settings: GameSettings) => void;
  onMuteChange?: (muted: boolean) => void;
  onQualityRecommendationAccept?: (preset: QualityPreset) => void;
  onQualityRecommendationDecline?: () => void;
}

type ShellMode = "loading" | "start" | "walking" | "paused" | "error";

export class AppShell {
  private readonly root: HTMLElement;
  private readonly overlay: HTMLElement;
  private readonly title: HTMLElement;
  private readonly startButton: HTMLButtonElement;
  private readonly status: HTMLElement;
  private readonly reticle: HTMLElement;
  private readonly controls: HTMLFormElement;
  private readonly recommendation: HTMLElement;
  private readonly recommendationMessage: HTMLElement;
  private readonly recommendationApply: HTMLButtonElement;
  private readonly recommendationKeep: HTMLButtonElement;
  private settings: GameSettings;
  private mode: ShellMode = "loading";
  private recommendedPreset: QualityPreset | null = null;

  constructor(
    host: HTMLElement,
    initialSettings: GameSettings,
    private readonly callbacks: AppShellCallbacks = {},
  ) {
    this.settings = parseSettings(initialSettings);
    this.root = host.ownerDocument.createElement("div");
    this.root.className = "app-shell";
    this.root.innerHTML = shellMarkup(this.settings);
    host.append(this.root);

    this.overlay = requiredElement(this.root, "#start-overlay");
    this.title = requiredElement(this.root, "#overlay-title");
    this.startButton = requiredElement(
      this.root,
      "#start-button",
      HTMLButtonElement,
    );
    this.status = requiredElement(this.root, "#game-status");
    this.reticle = requiredElement(this.root, ".game-reticle");
    this.controls = requiredElement(
      this.root,
      "#settings-form",
      HTMLFormElement,
    );
    this.recommendation = requiredElement(
      this.root,
      "#quality-recommendation",
    );
    this.recommendationMessage = requiredElement(
      this.root,
      "#quality-recommendation-message",
    );
    this.recommendationApply = requiredElement(
      this.root,
      "#quality-recommendation-apply",
      HTMLButtonElement,
    );
    this.recommendationKeep = requiredElement(
      this.root,
      "#quality-recommendation-keep",
      HTMLButtonElement,
    );

    this.startButton.addEventListener("click", this.activate);
    this.startButton.addEventListener("keydown", this.activateFromKeyboard);
    this.controls.addEventListener("input", this.onSettingInput);
    this.controls.addEventListener("change", this.onSettingInput);
    this.recommendationApply.addEventListener(
      "click",
      this.acceptQualityRecommendation,
    );
    this.recommendationKeep.addEventListener(
      "click",
      this.declineQualityRecommendation,
    );
    this.updateReticle();
  }

  setReady(): void {
    this.mode = "start";
    this.overlay.hidden = false;
    this.title.textContent = "Wilwatikta";
    this.title.classList.remove("pause-title");
    this.startButton.textContent = "Begin walk";
    this.startButton.disabled = false;
    this.setStatus("Ready to begin.");
    this.updateReticle();
  }

  setWalking(): void {
    this.mode = "walking";
    this.overlay.hidden = true;
    this.updateReticle();
  }

  setPaused(): void {
    this.mode = "paused";
    this.overlay.hidden = false;
    this.title.textContent = "Walk paused";
    this.title.classList.add("pause-title");
    this.startButton.textContent = "Resume walk";
    this.startButton.disabled = false;
    this.updateReticle();
    this.startButton.focus();
  }

  setStatus(message: string): void {
    this.status.textContent = message;
  }

  showQualityRecommendation(preset: QualityPreset): void {
    this.recommendedPreset = preset;
    const label = preset[0]!.toUpperCase() + preset.slice(1);
    this.recommendationMessage.textContent =
      `Performance has stayed below the target. ${label} quality is recommended.`;
    this.recommendation.hidden = false;
  }

  setQualityRecommendation(preset: QualityPreset | null): void {
    if (preset) {
      this.showQualityRecommendation(preset);
      return;
    }
    this.hideQualityRecommendation();
  }

  hideQualityRecommendation(): void {
    this.recommendedPreset = null;
    this.recommendation.hidden = true;
  }

  setPointerLockDenied(): void {
    this.mode = "paused";
    this.overlay.hidden = false;
    this.title.textContent = "Mouse capture needed";
    this.title.classList.add("pause-title");
    this.startButton.hidden = false;
    this.startButton.disabled = false;
    this.startButton.textContent = "Retry mouse capture";
    this.setStatus(
      "Mouse capture was not granted. Select Retry mouse capture to try again.",
    );
    this.startButton.focus();
  }

  setFatalError(code: string, message: string): void {
    this.mode = "error";
    this.overlay.hidden = false;
    this.title.textContent = "Unable to start";
    this.title.classList.add("pause-title");
    this.startButton.hidden = true;
    this.startButton.disabled = true;
    this.status.dataset.errorCode = code;
    this.status.setAttribute("role", "alert");
    this.status.setAttribute("aria-live", "assertive");
    this.setStatus(message);
    this.hideQualityRecommendation();
    this.updateReticle();
  }

  setSettings(settings: GameSettings): void {
    this.settings = parseSettings(settings);
    setControlValue(this.root, "#quality-setting", this.settings.quality);
    setControlValue(
      this.root,
      "#volume-setting",
      String(this.settings.masterVolume),
    );
    setControlValue(
      this.root,
      "#sensitivity-setting",
      String(this.settings.mouseSensitivity),
    );
    setControlValue(
      this.root,
      "#fov-setting",
      String(this.settings.fieldOfView),
    );
    setCheckbox(this.root, "#reduced-motion-setting", this.settings.reducedMotion);
    setCheckbox(this.root, "#reticle-setting", this.settings.reticle);
    this.updateOutputs();
    this.updateReticle();
  }

  dispose(): void {
    this.startButton.removeEventListener("click", this.activate);
    this.startButton.removeEventListener("keydown", this.activateFromKeyboard);
    this.controls.removeEventListener("input", this.onSettingInput);
    this.controls.removeEventListener("change", this.onSettingInput);
    this.recommendationApply.removeEventListener(
      "click",
      this.acceptQualityRecommendation,
    );
    this.recommendationKeep.removeEventListener(
      "click",
      this.declineQualityRecommendation,
    );
    this.root.remove();
  }

  private readonly activate = (): void => {
    if (!this.startButton.disabled) {
      this.callbacks.onStart?.();
    }
  };

  private readonly activateFromKeyboard = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    event.preventDefault();
    this.activate();
  };

  private readonly acceptQualityRecommendation = (): void => {
    const preset = this.recommendedPreset;
    this.hideQualityRecommendation();
    if (preset) {
      this.callbacks.onQualityRecommendationAccept?.(preset);
    }
  };

  private readonly declineQualityRecommendation = (): void => {
    this.hideQualityRecommendation();
    this.callbacks.onQualityRecommendationDecline?.();
  };

  private readonly onSettingInput = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) {
      return;
    }

    if (target.id === "mute-setting") {
      if (event.type === "change" && target instanceof HTMLInputElement) {
        this.callbacks.onMuteChange?.(target.checked);
      }
      return;
    }

    const next = parseSettings({
      quality: controlValue(this.root, "#quality-setting"),
      masterVolume: numberControlValue(this.root, "#volume-setting"),
      mouseSensitivity: numberControlValue(
        this.root,
        "#sensitivity-setting",
      ),
      fieldOfView: numberControlValue(this.root, "#fov-setting"),
      reducedMotion: checkboxValue(this.root, "#reduced-motion-setting"),
      reticle: checkboxValue(this.root, "#reticle-setting"),
    });
    this.settings = next;
    this.updateOutputs();
    this.updateReticle();
    this.callbacks.onSettingsChange?.({ ...next });
  };

  private updateOutputs(): void {
    setOutput(this.root, "#volume-output", `${Math.round(this.settings.masterVolume * 100)}%`);
    setOutput(
      this.root,
      "#sensitivity-output",
      this.settings.mouseSensitivity.toFixed(1),
    );
    setOutput(this.root, "#fov-output", `${Math.round(this.settings.fieldOfView)}°`);
  }

  private updateReticle(): void {
    this.reticle.hidden = this.mode !== "walking" || !this.settings.reticle;
  }
}

function shellMarkup(settings: GameSettings): string {
  return `
    <div id="start-overlay" class="game-overlay" aria-labelledby="overlay-title">
      <section class="overlay-card">
        <p class="eyebrow">A quiet walk through East Java, 1365</p>
        <h1 id="overlay-title">Wilwatikta</h1>
        <p class="controls">
          Walk with WASD or arrow keys. Hold Shift for a quicker pace.
          Look with the mouse, F toggles fullscreen, and Esc pauses.
        </p>
        <button id="start-button" type="button" disabled>Begin walk</button>
        <p id="game-status" class="game-status" role="status" aria-live="polite">
          Preparing the landscape…
        </p>
        <details class="settings-panel">
          <summary>Settings</summary>
          <form id="settings-form">
            <label for="quality-setting">Visual quality</label>
            <select id="quality-setting">
              ${option("low", settings.quality)}
              ${option("medium", settings.quality)}
              ${option("high", settings.quality)}
            </select>

            <label for="volume-setting">
              Master volume <output id="volume-output">${Math.round(settings.masterVolume * 100)}%</output>
            </label>
            <input id="volume-setting" type="range" min="0" max="1" step="0.05" value="${settings.masterVolume}">

            <label class="toggle-row" for="mute-setting">
              <input id="mute-setting" type="checkbox">
              Mute audio
            </label>

            <label for="sensitivity-setting">
              Mouse sensitivity <output id="sensitivity-output">${settings.mouseSensitivity.toFixed(1)}</output>
            </label>
            <input id="sensitivity-setting" type="range" min="0.1" max="1.5" step="0.1" value="${settings.mouseSensitivity}">

            <label for="fov-setting">
              Field of view <output id="fov-output">${Math.round(settings.fieldOfView)}°</output>
            </label>
            <input id="fov-setting" type="range" min="60" max="100" step="1" value="${settings.fieldOfView}">

            <label class="toggle-row" for="reduced-motion-setting">
              <input id="reduced-motion-setting" type="checkbox"${settings.reducedMotion ? " checked" : ""}>
              Reduce head movement
            </label>

            <label class="toggle-row" for="reticle-setting">
              <input id="reticle-setting" type="checkbox"${settings.reticle ? " checked" : ""}>
              Show center reticle
            </label>
          </form>
        </details>
      </section>
    </div>
    <div class="game-reticle" aria-hidden="true" hidden></div>
    <section
      id="quality-recommendation"
      class="quality-recommendation"
      role="status"
      aria-live="polite"
      hidden
    >
      <p id="quality-recommendation-message"></p>
      <div class="quality-recommendation-actions">
        <button id="quality-recommendation-apply" type="button">Apply recommendation</button>
        <button id="quality-recommendation-keep" type="button">Keep current quality</button>
      </div>
    </section>
  `;
}

function option(value: string, selected: string): string {
  return `<option value="${value}"${value === selected ? " selected" : ""}>${value[0]!.toUpperCase()}${value.slice(1)}</option>`;
}

function requiredElement<T extends Element>(
  root: ParentNode,
  selector: string,
  constructor?: { new (): T },
): T {
  const element = root.querySelector(selector);
  if (!element || (constructor && !(element instanceof constructor))) {
    throw new Error(`AppShell requires ${selector}.`);
  }
  return element as T;
}

function controlValue(root: ParentNode, selector: string): string {
  return requiredElement(root, selector, HTMLSelectElement).value;
}

function numberControlValue(root: ParentNode, selector: string): number {
  return requiredElement(root, selector, HTMLInputElement).valueAsNumber;
}

function checkboxValue(root: ParentNode, selector: string): boolean {
  return requiredElement(root, selector, HTMLInputElement).checked;
}

function setControlValue(
  root: ParentNode,
  selector: string,
  value: string,
): void {
  const element = requiredElement<
    HTMLInputElement | HTMLSelectElement
  >(root, selector);
  element.value = value;
}

function setCheckbox(root: ParentNode, selector: string, checked: boolean): void {
  requiredElement(root, selector, HTMLInputElement).checked = checked;
}

function setOutput(root: ParentNode, selector: string, value: string): void {
  requiredElement(root, selector, HTMLOutputElement).value = value;
}
