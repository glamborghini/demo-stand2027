import type { CSSProperties } from 'react';

// Original notification-card.css loop timings; speed is the supplied 30% increase.
export const VOC_AMBIENT_MOTION = {
  speed: 1.3,
  easing: 'ease-in-out',
  swapSeconds: 44,
  miniSwapDelaySeconds: -22,
  largeHueSeconds: 7,
  largePulseSeconds: 5,
  miniDriftSeconds: 8,
  aHueSeconds: 5.5,
  bDriftSeconds: 10,
  bDriftDelaySeconds: -3.5,
  bHueSeconds: 6.5,
  bHueDelaySeconds: -2.5,
  cDriftSeconds: 7,
  cDriftDelaySeconds: -5,
  cHueSeconds: 4.5,
  cHueDelaySeconds: -1.5,
} as const;

// Supplied positional wave; dot size stays at the original Figma geometry.
export const VOC_HALFTONE_MOTION = {
  waveAmplitudeRatio: 0.3,
  wavePhase: 0.024,
  waveTimeSpeed: 1.35,
  waveLateralRatio: 0.22,
  gridPitch: 26,
} as const;

const ambient = VOC_AMBIENT_MOTION;
const seconds = (value: number) => `${value / ambient.speed}s`;

export const VOC_DECORATION_CSS_VARIABLES = {
  '--glow-easing': ambient.easing,
  '--glow-swap-duration': seconds(ambient.swapSeconds),
  '--glow-mini-swap-delay': seconds(ambient.miniSwapDelaySeconds),
  '--glow-large-hue-duration': seconds(ambient.largeHueSeconds),
  '--glow-large-pulse-duration': seconds(ambient.largePulseSeconds),
  '--glow-mini-drift-duration': seconds(ambient.miniDriftSeconds),
  '--glow-a-hue-duration': seconds(ambient.aHueSeconds),
  '--glow-b-drift-duration': seconds(ambient.bDriftSeconds),
  '--glow-b-drift-delay': seconds(ambient.bDriftDelaySeconds),
  '--glow-b-hue-duration': seconds(ambient.bHueSeconds),
  '--glow-b-hue-delay': seconds(ambient.bHueDelaySeconds),
  '--glow-c-drift-duration': seconds(ambient.cDriftSeconds),
  '--glow-c-drift-delay': seconds(ambient.cDriftDelaySeconds),
  '--glow-c-hue-duration': seconds(ambient.cHueSeconds),
  '--glow-c-hue-delay': seconds(ambient.cHueDelaySeconds),
} as CSSProperties;

export interface HalftoneDot {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  centerX: number;
  centerY: number;
  distance: number;
  weight: number;
  envelope: number;
}

/** Floating translation preserves each dot's authored, constant SVG scale. */
export function halftoneFrame(dot: HalftoneDot, elapsedSeconds: number) {
  const motion = VOC_HALFTONE_MOTION;
  if (dot.envelope <= 0.001) return { dx: 0, dy: 0 };

  const phase = dot.centerX * motion.wavePhase - elapsedSeconds * motion.waveTimeSpeed;
  const maximum = motion.gridPitch * motion.waveAmplitudeRatio * dot.envelope;
  const dx = Math.sin(phase * 0.65 + dot.centerY * 0.008) * maximum * motion.waveLateralRatio;
  const dy = Math.sin(phase) * maximum;
  const magnitude = Math.hypot(dx, dy);
  const cap = magnitude <= maximum || magnitude === 0 ? 1 : maximum / magnitude;
  return { dx: dx * cap, dy: dy * cap };
}
