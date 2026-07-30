import {
  ACESFilmicToneMapping,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
  PCFShadowMap,
} from "three";
import { PainterlyPipeline } from "./PainterlyPipeline";
import {
  QUALITY_PRESETS,
  capDevicePixelRatio,
  type QualityProfile,
} from "../quality/QualityController";
import type { QualityPreset } from "../settings/GameSettings";

export interface RendererStats {
  drawCalls: number;
  triangles: number;
}

export class WebGLUnavailableError extends Error {
  readonly code = "WEBGL_UNAVAILABLE" as const;

  constructor(options?: ErrorOptions) {
    super(
      "WebGL is unavailable. Enable hardware acceleration or use a supported browser.",
      options,
    );
    this.name = "WebGLUnavailableError";
  }
}

export class RendererSystem {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(52, 1, 0.12, 1_600);
  readonly canvas: HTMLCanvasElement;

  private readonly renderer: WebGLRenderer;
  private readonly pipeline: PainterlyPipeline;
  private profile: QualityProfile = QUALITY_PRESETS.medium;
  private quality: QualityPreset = "medium";
  private lastWidth = 1;
  private lastHeight = 1;
  private lastDevicePixelRatio = 1;
  private effectivePixelRatio = 1;
  private particleDensity: number = QUALITY_PRESETS.medium.particles;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    try {
      this.renderer = new WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        stencil: false,
      });
    } catch (cause) {
      throw new WebGLUnavailableError({ cause });
    }
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.info.autoReset = false;
    this.pipeline = new PainterlyPipeline(
      this.renderer,
      this.scene,
      this.camera,
    );
  }

  render(): void {
    this.renderer.info.reset();
    this.pipeline.render();
  }

  setFieldOfView(fieldOfView: number): void {
    this.camera.fov = fieldOfView;
    this.camera.updateProjectionMatrix();
  }

  applyQuality(preset: QualityPreset, profile: QualityProfile): void {
    this.quality = preset;
    this.profile = profile;
    this.particleDensity = profile.particles;
    this.pipeline.applyQuality(preset);
    this.resize(
      this.lastWidth,
      this.lastHeight,
      this.lastDevicePixelRatio,
    );
  }

  resize(width: number, height: number, pixelRatio: number): void {
    const safeWidth = Math.max(1, Math.round(width));
    const safeHeight = Math.max(1, Math.round(height));
    const cappedRatio = capDevicePixelRatio(pixelRatio, this.profile);
    this.lastWidth = safeWidth;
    this.lastHeight = safeHeight;
    this.lastDevicePixelRatio = pixelRatio;
    this.effectivePixelRatio = cappedRatio;
    this.camera.aspect = safeWidth / safeHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(cappedRatio);
    this.renderer.setSize(safeWidth, safeHeight, false);
    this.pipeline.resize(safeWidth, safeHeight, cappedRatio);
  }

  stats(): RendererStats {
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    };
  }

  qualityState(): {
    preset: QualityPreset;
    pixelRatio: number;
    particles: number;
  } {
    return {
      preset: this.quality,
      pixelRatio: this.effectivePixelRatio,
      particles: this.particleDensity,
    };
  }

  dispose(): void {
    this.pipeline.dispose();
    this.renderer.dispose();
  }
}
