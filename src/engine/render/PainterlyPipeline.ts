import type { Camera, Scene, WebGLRenderer } from "three";
import { Vector2 } from "three";
import type { QualityPreset } from "../settings/GameSettings";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

export const PAINTERLY_SOFTENING_STRENGTH = 0.24;

const painterlyGrade = {
  uniforms: {
    tDiffuse: { value: null },
    gradeStrength: { value: 0.34 },
    texelSize: { value: new Vector2(1, 1) },
    softenStrength: { value: PAINTERLY_SOFTENING_STRENGTH },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float gradeStrength;
    uniform vec2 texelSize;
    uniform float softenStrength;
    varying vec2 vUv;

    float painterlyLuma(vec3 color) {
      return dot(color, vec3(0.2126, 0.7152, 0.0722));
    }

    void main() {
      vec4 source = texture2D(tDiffuse, vUv);
      vec2 radius = texelSize * 1.6;
      vec3 axial =
        texture2D(tDiffuse, vUv + vec2(radius.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv - vec2(radius.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv + vec2(0.0, radius.y)).rgb +
        texture2D(tDiffuse, vUv - vec2(0.0, radius.y)).rgb;
      vec3 diagonal =
        texture2D(tDiffuse, vUv + radius).rgb +
        texture2D(tDiffuse, vUv - radius).rgb +
        texture2D(tDiffuse, vUv + vec2(radius.x, -radius.y)).rgb +
        texture2D(tDiffuse, vUv + vec2(-radius.x, radius.y)).rgb;
      vec3 soft = source.rgb * 0.24 + axial * 0.13 + diagonal * 0.06;
      float edgeDetail = length(source.rgb - soft);
      float edgeGuard = smoothstep(0.035, 0.18, edgeDetail);
      float adaptiveSoftening = mix(
        softenStrength,
        softenStrength * 0.58,
        edgeGuard
      );
      vec3 color = max(
        mix(source.rgb, soft, adaptiveSoftening),
        vec3(0.0)
      );
      float luma = painterlyLuma(color);
      vec3 shadowTint = vec3(0.90, 0.95, 1.08);
      vec3 highlightTint = vec3(1.055, 1.015, 0.94);
      color *= mix(vec3(1.0), shadowTint, (1.0 - smoothstep(0.08, 0.42, luma)) * gradeStrength);
      color *= mix(vec3(1.0), highlightTint, smoothstep(0.44, 1.18, luma) * gradeStrength);
      color = mix(vec3(painterlyLuma(color)), color, 0.94);
      color += vec3(0.006, 0.008, 0.012) * gradeStrength;
      float wash = sin(vUv.x * 43.0 + vUv.y * 19.0) *
        sin(vUv.y * 37.0 - vUv.x * 11.0);
      color *= 1.0 + wash * 0.012 * gradeStrength;

      vec2 centered = vUv - 0.5;
      float vignette = smoothstep(0.78, 0.18, dot(centered, centered));
      color *= mix(0.94, 1.0, vignette);
      gl_FragColor = vec4(color, source.a);
    }
  `,
};

export class PainterlyPipeline {
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly grade: ShaderPass;

  constructor(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: Camera,
  ) {
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new Vector2(1, 1), 0.18, 0.42, 0.96);
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(painterlyGrade);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
  }

  render(): void {
    this.composer.render();
  }

  applyQuality(preset: QualityPreset): void {
    this.bloom.enabled = preset !== "low";
    this.bloom.strength = preset === "high" ? 0.18 : 0.14;
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    const texelSize = this.grade.uniforms.texelSize;
    if (texelSize) {
      (texelSize.value as Vector2).set(
        1 / Math.max(1, width * pixelRatio),
        1 / Math.max(1, height * pixelRatio),
      );
    }
  }

  dispose(): void {
    this.composer.dispose();
  }
}
