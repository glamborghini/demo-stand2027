/**
 * Adapted from Paper Shaders, Copyright 2026 Paper, Apache-2.0.
 * Source commit: 2259e4c10fa2c0271aaea90731511fd1f49702fc.
 * https://github.com/paper-design/shaders/tree/2259e4c10fa2c0271aaea90731511fd1f49702fc
 *
 * Modifications: GLSL ES 1.00, five opaque colors with constant array indices,
 * shared CSS-pixel grain instead of Paper grain/dithering, and screen-derived UVs.
 * Mesh uses Paper's square object-cover coordinates: at a 1.6:1 aspect ratio,
 * x spans [-0.5, 0.5] and y spans [-0.3125, 0.3125], preserving physical proportions.
 * Mesh retains Paper's time offset and deformation formulas; uTime is integrated
 * animation phase. Pattern zoom, RGB contrast, and grain are adjustable.
 */

import { LIQUID_GRAIN_SHADER } from './grainShader';

const PAPER_FRAGMENT_HEADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uResolution;
uniform float uTime;
uniform float uPixelRatio;
uniform float uPatternZoom;
uniform float uContrast;
uniform float uDistortion;
uniform float uSwirl;
uniform vec3 uColors[5];

${LIQUID_GRAIN_SHADER}

vec2 coverUV() {
  return (gl_FragCoord.xy / uResolution - 0.5)
    * uResolution / max(uResolution.x, uResolution.y);
}
`;

export const MESH_FRAGMENT_SHADER = `${PAPER_FRAGMENT_HEADER}
vec2 position(float i, float t) {
  float a = i * 0.37;
  float b = 0.6 + fract(i / 3.0) * 0.9;
  float c = 0.8 + fract((i + 1.0) / 4.0);
  return 0.5 + 0.5 * vec2(sin(t * b + a), cos(t * c + a * 1.5));
}

float weight(vec2 uv, float i, float t) {
  return 1.0 / (pow(length(uv - position(i, t)), 3.5) + 0.001);
}

void main() {
  vec2 uv = coverUV() / uPatternZoom + 0.5;
  float t = 0.5 * (uTime + 41.5);
  float radius = smoothstep(0.0, 1.0, length(uv - 0.5));
  float center = 1.0 - radius;

  for (int pass = 1; pass <= 2; pass++) {
    float i = float(pass);
    uv.x += uDistortion * center / i
      * sin(t + i * 0.4 * smoothstep(0.0, 1.0, uv.y))
      * cos(0.2 * t + i * 2.4 * smoothstep(0.0, 1.0, uv.y));
    uv.y += uDistortion * center / i
      * cos(t + i * 2.0 * smoothstep(0.0, 1.0, uv.x));
  }

  float angle = -3.0 * uSwirl * radius;
  uv -= 0.5;
  uv = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * uv;
  uv += 0.5;

  float w0 = weight(uv, 0.0, t);
  float w1 = weight(uv, 1.0, t);
  float w2 = weight(uv, 2.0, t);
  float w3 = weight(uv, 3.0, t);
  float w4 = weight(uv, 4.0, t);
  vec3 color = (uColors[0] * w0 + uColors[1] * w1 + uColors[2] * w2
    + uColors[3] * w3 + uColors[4] * w4) / max(0.0001, w0 + w1 + w2 + w3 + w4);
  color = clamp((color - 0.5) * uContrast + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(applyGrain(color), 1.0);
}
`;
