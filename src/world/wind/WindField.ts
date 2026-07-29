export interface WindSample {
  direction: { x: number; z: number };
  strength: number;
}

export class WindField {
  private readonly phase: number;

  constructor(
    seed: number,
    private readonly meanStrength?: number,
  ) {
    this.phase = seededUnit(seed) * Math.PI * 2;
  }

  sample(x: number, z: number, timeSeconds: number): WindSample {
    const waveA = Math.sin(x * 0.018 + z * 0.011 - timeSeconds * 0.85);
    const waveB = Math.sin(
      x * -0.009 + z * 0.024 - timeSeconds * 0.43 + this.phase,
    );
    const envelope =
      0.5 + 0.5 * Math.sin(timeSeconds * 0.17 + this.phase * 0.5);
    const sampledStrength = clamp01(
      0.42 + waveA * 0.22 + waveB * 0.14 + envelope * 0.18,
    );
    const strength =
      this.meanStrength === undefined
        ? sampledStrength
        : clamp01(this.meanStrength + (sampledStrength - 0.5) * 0.55);
    const heading = 2.18 + waveB * 0.09;

    return {
      direction: {
        x: Math.sin(heading),
        z: Math.cos(heading),
      },
      strength,
    };
  }
}

function seededUnit(seed: number): number {
  let value = seed | 0;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return ((value ^ (value >>> 15)) >>> 0) / 4_294_967_296;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
