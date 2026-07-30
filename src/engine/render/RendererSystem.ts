import {
  ACESFilmicToneMapping,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
  PCFShadowMap,
} from "three";
import { PainterlyPipeline } from "./PainterlyPipeline";

const MAX_PIXEL_RATIO = 1.5;

export interface RendererStats {
  drawCalls: number;
  triangles: number;
}

export class RendererSystem {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(52, 1, 0.12, 1_600);
  readonly canvas: HTMLCanvasElement;

  private readonly renderer: WebGLRenderer;
  private readonly pipeline: PainterlyPipeline;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
    });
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

  resize(width: number, height: number, pixelRatio: number): void {
    const safeWidth = Math.max(1, Math.round(width));
    const safeHeight = Math.max(1, Math.round(height));
    const cappedRatio = Math.min(
      MAX_PIXEL_RATIO,
      Math.max(0.75, Number.isFinite(pixelRatio) ? pixelRatio : 1),
    );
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

  dispose(): void {
    this.pipeline.dispose();
    this.renderer.dispose();
  }
}
