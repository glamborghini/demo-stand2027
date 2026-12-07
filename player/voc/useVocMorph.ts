import { useLayoutEffect } from 'react';
import { animate, cubicBezier, useMotionValue, useTransform } from 'motion/react';
import { botReply, opening, send } from './motion';

export type VocGeometry = {
  left: number;
  bottom: number;
  width: number;
  height: number;
  radius: number;
};

const geometryTransitions = {
  opening,
  send: { duration: send.flightDuration, easing: send.easing },
  reply: botReply,
};

function interpolate(start: number, end: number, progress: number) {
  return start + (end - start) * progress;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

// Ported from Alchemy's VoC geometry owner. The surface, shadow, clip,
// and the stationary shader all sample the same left/bottom/width/height.
export function useVocMorph(initial: VocGeometry, target: VocGeometry, targetFooterHeight: number, isOpen: boolean, immediate: boolean, transition: keyof typeof geometryTransitions) {
  const left = useMotionValue(initial.left);
  const bottom = useMotionValue(initial.bottom);
  const width = useMotionValue(initial.width);
  const height = useMotionValue(initial.height);
  const borderRadius = useMotionValue(initial.radius);
  const footerHeight = useMotionValue(targetFooterHeight);
  const emphasis = useMotionValue(0);
  const contentOpacity = useMotionValue(0);
  const sourceOpacity = useMotionValue(1);
  const sendProgress = useMotionValue(0);
  const botReplyProgress = useMotionValue(0);

  const contentFilter = useTransform(contentOpacity, value => immediate || value === 1 ? 'none' : `blur(${(1 - value) * opening.blur}px)`);
  const sourceFilter = useTransform(sourceOpacity, value => immediate || value === 1 ? 'none' : `blur(${(1 - value) * opening.blur}px)`);

  useLayoutEffect(() => {
    const from = { left: left.get(), bottom: bottom.get(), width: width.get(), height: height.get(), radius: borderRadius.get() };
    const fromEmphasis = emphasis.get();
    const fromFooterHeight = footerHeight.get();
    const toEmphasis = Number(isOpen);
    const messageProgress = transition === 'send' ? sendProgress : transition === 'reply' ? botReplyProgress : undefined;
    const fromProgress = messageProgress?.get() ?? 0;

    const paint = (progress: number) => {
      left.set(interpolate(from.left, target.left, progress));
      bottom.set(interpolate(from.bottom, target.bottom, progress));
      width.set(interpolate(from.width, target.width, progress));
      height.set(interpolate(from.height, target.height, progress));
      borderRadius.set(interpolate(from.radius, target.radius, progress));
      footerHeight.set(interpolate(fromFooterHeight, targetFooterHeight, progress));
      emphasis.set(interpolate(fromEmphasis, toEmphasis, progress));
      messageProgress?.set(interpolate(fromProgress, 1, progress));
    };

    if (transition !== 'send') sendProgress.jump(0);
    if (transition !== 'reply') botReplyProgress.jump(0);
    if (immediate || fromProgress === 1) {
      paint(1);
      return;
    }

    const { duration, easing } = geometryTransitions[transition];
    const shape = animate(0, 1, {
      duration: duration * (1 - fromProgress) / 1000,
      ease: easing,
      onUpdate: paint,
    });
    return () => shape.stop();
  }, [target.left, target.bottom, target.width, target.height, target.radius, targetFooterHeight, isOpen, immediate, transition,
    left, bottom, width, height, borderRadius, footerHeight, emphasis, sendProgress, botReplyProgress]);

  useLayoutEffect(() => {
    const fromContent = contentOpacity.get();
    const fromSource = sourceOpacity.get();

    if (immediate) {
      contentOpacity.set(Number(isOpen));
      sourceOpacity.set(Number(!isOpen));
      return;
    }

    const { crossfadeDelay, crossfadeDuration, crossfadeEasing } = opening;
    const ease = cubicBezier(...crossfadeEasing);
    const dissolve = animate(0, crossfadeDuration + crossfadeDelay, {
      duration: (crossfadeDuration + crossfadeDelay) / 1000,
      ease: 'linear',
      onUpdate: elapsed => {
        const outgoing = 1 - ease(clamp(elapsed / crossfadeDuration));
        const incoming = ease(clamp((elapsed - crossfadeDelay) / crossfadeDuration));
        contentOpacity.set(isOpen ? interpolate(fromContent, 1, incoming) : fromContent * outgoing);
        sourceOpacity.set(isOpen ? fromSource * outgoing : interpolate(fromSource, 1, incoming));
      },
    });
    return () => dissolve.stop();
  }, [isOpen, immediate, contentOpacity, sourceOpacity]);

  return { geometry: { left, bottom, width, height, borderRadius }, footerHeight, emphasis, contentOpacity, sourceOpacity, contentFilter, sourceFilter, sendProgress, botReplyProgress };
}
