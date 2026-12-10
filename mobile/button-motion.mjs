import { spring } from './vendor/motion-spring.mjs';

// Figma ButtonView · Interactive, code layer 4376:6122. Each phase has a
// separate critically damped Apple spring (150 ms press, 250 ms release).
const press = { stiffness: 3789.1521967606654, damping: 123.11217968601913 };
const release = { stiffness: 1364.0947908338392, damping: 73.86730781161147 };

export function createButtonMotion() {
  let phase = false;
  let start = 0;
  let targetScale = 1;
  let targetAppearance = 0;
  let scaleSpring;
  let colorSpring;

  const motion = {
    scale: 1,
    appearance: 0,
    advance(now, immediate = false) {
      if (!scaleSpring) return false;
      const elapsed = Math.max(0, now - start);
      const scale = scaleSpring.next(elapsed);
      const appearance = colorSpring.next(elapsed);
      if (immediate || (scale.done && appearance.done)) {
        scaleSpring = colorSpring = null;
        motion.scale = targetScale;
        motion.appearance = targetAppearance;
        return false;
      }
      motion.scale = scale.value;
      // The fill cannot overshoot either end even for the heavier Next spring.
      const color = Math.max(0, Math.min(1, appearance.value));
      motion.appearance = phase ? Math.max(motion.appearance, color) : Math.min(motion.appearance, color);
      return true;
    },
    set(pressed, now, accent = false) {
      if (phase === pressed) return false;
      motion.advance(now);
      const elapsed = Math.max(0, now - start);
      const velocity = scaleSpring?.velocity(elapsed) ?? 0;
      const colorVelocity = colorSpring?.velocity(elapsed) ?? 0;
      phase = pressed;
      start = now;
      targetScale = pressed ? (accent ? 1.07 : 1.02) : 1;
      targetAppearance = Number(pressed);
      const preset = {
        ...(pressed ? press : release), mass: accent ? 1.6 : 1,
        restDelta: .00001, restSpeed: .0001,
      };
      const distance = targetAppearance - motion.appearance;
      const direction = Math.sign(distance);
      const boundedVelocity = direction * Math.min(
        Math.sqrt(preset.stiffness / preset.mass) * Math.abs(distance),
        Math.max(0, direction * colorVelocity),
      );
      scaleSpring = spring({ ...preset, keyframes: [motion.scale, targetScale], velocity });
      colorSpring = spring({ ...preset, keyframes: [motion.appearance, targetAppearance], velocity: boundedVelocity });
      return true;
    },
  };
  return motion;
}
