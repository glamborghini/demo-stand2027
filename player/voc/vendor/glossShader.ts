import { LIQUID_GRAIN_SHADER } from './grainShader';

export const GLOSS_FRAGMENT_SHADER = `
// Adapted from shadersmith-r3f 1.0.5, gloss preset.
// Source: https://github.com/qinflan/shadersmith-r3f/tree/aab32acd45d42d3d5bc65d1170ef59938762d4fb/src/presets/gloss
// Copyright (c) 2025 Quinn Flanigan. Upstream license: MIT.
// Modifications: analytical preview-camera UV mapping, native WebGL uniforms,
// RGB palette stops, adjustable shape/contrast, and shared CSS-pixel grain modes.
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uResolution;
uniform float uTime;
uniform float uPixelRatio;
uniform float uAmplitude;
uniform float uPatternZoom;
uniform float uContrast;
uniform vec3 uColors[5];

${LIQUID_GRAIN_SHADER}

void main() {
  vec2 n = gl_FragCoord.xy / uResolution * 2.0 - 1.0;
  float aspect = uResolution.x / uResolution.y;
  // Inverse projection onto a 50 by 35 plane from (0, 25, 50), FOV 18 degrees.
  // This already produces the centered shader UV; no second UV remap is needed.
  float denominator = 1.0 + 0.0791922202 * n.y;
  vec2 uv = vec2(
    0.3541583751 * aspect * n.x,
    0.5656587154 * n.y
  ) / (denominator * uPatternZoom);

  float time = uTime;
  float d = -time * 0.4;
  float a = 0.0;

  for (int index = 0; index < 8; index++) {
    float i = float(index);
    a += cos(i - d - a * uv.x);
    d += sin(uv.y * i + a);
  }

  // Preserve the source preset's tuned phase offset when playback rate changes.
  d += 0.2;
  float minimizedAmplitude = uAmplitude * 0.02;
  float val = cos(a * 0.3 + d * minimizedAmplitude);
  float t = (val + 1.0) * 0.5;

  vec3 color;
  if (t < 0.25) {
    color = mix(uColors[0], uColors[1], t / 0.25);
  } else if (t < 0.5) {
    color = mix(uColors[1], uColors[2], (t - 0.25) / 0.25);
  } else if (t < 0.75) {
    color = mix(uColors[2], uColors[3], (t - 0.5) / 0.25);
  } else {
    color = mix(uColors[3], uColors[4], (t - 0.75) / 0.25);
  }

  color = clamp((color - 0.5) * uContrast + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(applyGrain(color), 1.0);
}
`;
