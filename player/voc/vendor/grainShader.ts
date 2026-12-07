export const LIQUID_GRAIN_SHADER = `
uniform float uGrainTime;
uniform float uGrainMode;
uniform float uGrainIntensity;
uniform float uGrainSize;
uniform float uGrainContrast;
uniform float uGrainDistribution;
uniform float uGrainSeed;
uniform vec3 uGrainColor;

float grainHash(vec2 cell) {
  // Bounded inputs and products also fit the mediump fallback's numeric range.
  vec3 p = fract(vec3(cell.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 19.19);
  return fract((p.x + p.y) * p.z);
}

float grainMask(vec3 color) {
  if (uGrainDistribution < 0.5) return 1.0;
  const vec3 weights = vec3(0.2126, 0.7152, 0.0722);
  float luminance = dot(color, weights);
  float palettePeak = 0.0;
  for (int index = 0; index < 5; index++) {
    vec3 stop = clamp((uColors[index] - 0.5) * uContrast + 0.5, 0.0, 1.0);
    palettePeak = max(palettePeak, dot(stop, weights));
  }
  // Expose only the mask to a dark palette's range. Absolute midtone thresholds
  // otherwise suppress Ruby before intensity/contrast can have any effect.
  // Palettes already reaching midtones retain their original grain response.
  luminance *= max(1.0, 0.45 / max(palettePeak, 0.0001));
  if (uGrainDistribution < 1.5) return smoothstep(0.08, 0.95, luminance);
  return smoothstep(0.05, 0.45, luminance)
    * (1.0 - smoothstep(0.55, 0.95, luminance));
}

vec3 applyGrain(vec3 base) {
  if (uGrainIntensity <= 0.0 || uGrainContrast <= 0.0) return base;
  // Wrap before dividing so small grain sizes also fit mediump's numeric range.
  vec2 cell = floor(mod(gl_FragCoord.xy / uPixelRatio, uGrainSize * 2048.0) / uGrainSize);
  float frame = mod(floor(uGrainTime), 251.0);
  vec2 offset = vec2(uGrainSeed * 3.17 + frame * 7.13, uGrainSeed * 7.31 + frame * 3.73);
  float noise = grainHash(cell + offset);
  float opacity = uGrainIntensity * grainMask(base);
  vec3 source = mix(base, uGrainColor, uGrainContrast);

  if (uGrainMode > 1.5) {
    // Dissolve chooses one complete color; opacity controls probability only.
    return noise < opacity ? source : base;
  }
  if (uGrainMode > 0.5) {
    vec3 blend = mix(vec3(noise), uGrainColor, 0.35);
    vec3 overlay = mix(2.0 * base * blend,
      1.0 - 2.0 * (1.0 - base) * (1.0 - blend), step(vec3(0.5), base));
    return mix(base, overlay, opacity * uGrainContrast);
  }
  return clamp(base + (source - base) * (noise * 2.0 - 1.0) * opacity, 0.0, 1.0);
}
`;
