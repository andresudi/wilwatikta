export interface MovementInput {
  forward: number;
  strafe: number;
  sprint: boolean;
}

export interface InputStateOptions {
  onPause?: () => void;
  onToggleFullscreen?: () => void;
  onLook?: (movementX: number, movementY: number) => void;
  pointerLockTarget?: Element;
}

export async function requestPointerLockSafely(
  target: HTMLElement,
): Promise<boolean> {
  try {
    await target.requestPointerLock();
    return true;
  } catch {
    return false;
  }
}

const FORWARD_KEYS = new Set(["KeyW", "ArrowUp"]);
const BACKWARD_KEYS = new Set(["KeyS", "ArrowDown"]);
const LEFT_KEYS = new Set(["KeyA", "ArrowLeft"]);
const RIGHT_KEYS = new Set(["KeyD", "ArrowRight"]);
const SPRINT_KEYS = new Set(["ShiftLeft", "ShiftRight"]);
const HANDLED_KEYS = new Set([
  ...FORWARD_KEYS,
  ...BACKWARD_KEYS,
  ...LEFT_KEYS,
  ...RIGHT_KEYS,
  ...SPRINT_KEYS,
  "Escape",
  "KeyF",
]);

export class InputState {
  private readonly held = new Set<string>();
  private enabled = true;

  constructor(
    private readonly browserWindow: Window,
    private readonly browserDocument: Document,
    private readonly options: InputStateOptions = {},
  ) {
    browserWindow.addEventListener("keydown", this.onKeyDown);
    browserWindow.addEventListener("keyup", this.onKeyUp);
    browserWindow.addEventListener("blur", this.clear);
    browserDocument.addEventListener("visibilitychange", this.clear);
    browserDocument.addEventListener("mousemove", this.onMouseMove);
  }

  snapshot(): MovementInput {
    if (!this.enabled) {
      return { forward: 0, strafe: 0, sprint: false };
    }

    let forward =
      Number(this.hasAny(FORWARD_KEYS)) - Number(this.hasAny(BACKWARD_KEYS));
    let strafe =
      Number(this.hasAny(RIGHT_KEYS)) - Number(this.hasAny(LEFT_KEYS));
    const magnitude = Math.hypot(forward, strafe);

    if (magnitude > 1) {
      forward /= magnitude;
      strafe /= magnitude;
    }

    return {
      forward,
      strafe,
      sprint: this.hasAny(SPRINT_KEYS),
    };
  }

  clear = (): void => {
    this.held.clear();
  };

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.clear();
    }
  }

  dispose(): void {
    this.clear();
    this.browserWindow.removeEventListener("keydown", this.onKeyDown);
    this.browserWindow.removeEventListener("keyup", this.onKeyUp);
    this.browserWindow.removeEventListener("blur", this.clear);
    this.browserDocument.removeEventListener("visibilitychange", this.clear);
    this.browserDocument.removeEventListener("mousemove", this.onMouseMove);
  }

  private hasAny(keys: ReadonlySet<string>): boolean {
    for (const key of keys) {
      if (this.held.has(key)) {
        return true;
      }
    }
    return false;
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!HANDLED_KEYS.has(event.code)) {
      return;
    }

    if (event.code === "Escape") {
      if (!event.repeat) {
        this.options.onPause?.();
      }
      this.clear();
      return;
    }

    event.preventDefault();

    if (event.code === "KeyF") {
      if (!event.repeat) {
        this.options.onToggleFullscreen?.();
      }
      return;
    }

    this.held.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (
      !this.enabled ||
      !this.options.pointerLockTarget ||
      this.browserDocument.pointerLockElement !==
        this.options.pointerLockTarget
    ) {
      return;
    }

    this.options.onLook?.(event.movementX, event.movementY);
  };
}
