// Fixed playback settings from Alchemy's VoC and Alfa AI presets (a111196).
type Easing = [number, number, number, number];

const inOutCubic: Easing = [0.645, 0.045, 0.355, 1];
const outCubic: Easing = [0.215, 0.61, 0.355, 1];

export const opening = {
  duration: 350,
  easing: inOutCubic,
  crossfadeDelay: 50,
  crossfadeDuration: 250,
  crossfadeEasing: outCubic,
  blur: 4,
};

export const send = {
  dissolveDuration: 150,
  flightDuration: 300,
  contextDuration: 200,
  easing: outCubic,
};

export const botReply = {
  delay: 750,
  duration: 350,
  offsetY: 8,
  blur: 4,
  easing: outCubic,
};

export const stars = {
  fillDuration: 75,
  popDuration: 340,
  pickMinDuration: 300,
  staggerDuration: 65,
  peakScale: 1.38,
  pickedScale: 1.28,
  popY: -3,
  sparkDuration: 0.45,
  sparkEasing: [0.5, 1, 0.89, 1] as Easing,
  sparkAngles: [30, 90, 150, 210, 270, 330],
  sparkStartRadius: 10,
  sparkEndRadius: 31,
  sparkStartScale: 0.9,
};

export const typingDuration = 1500;

export const shader = {
  mode: 'gloss',
  colors: ['#c7bfff', '#d0b6ee', '#e8aad5', '#f4b6ce', '#fff5f4'],
  seed: 7,
  speed: 0.3,
  amplitude: 6,
  scale: 0.35,
  opacity: 0.4,
  width: '60%',
  softness: '40%',
  grainIntensity: 60,
  grainContrast: 50,
} as const;
