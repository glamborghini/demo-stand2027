import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { AnimatedAmount } from 'alchemy/src/components/AnimaAmount/AnimatedAmount.tsx';

// Preserve the starting slope and flatten the tangent at the resting digit.
const balanceRollEase = [0.36, 0.305, 0.34, 1];

export async function playBalance(heading, kopecks, signal, revealDuration = 0, fromKopecks) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (signal.aborted || reduced.matches) return;

  const settledText = heading.textContent;
  const root = createRoot(heading);
  const render = value => flushSync(() => root.render(createElement(AnimatedAmount, {
    value, currency: 'RUB', minority: 100, view: 'withZeroMinorPart', transparentMinor: false,
    duration: 750 + revealDuration, ease: balanceRollEase, trend: 'up',
  })));

  // Each reel needs a different starting digit, including reels that end on zero.
  const startingDigits = String(kopecks).replace(/\d/g, digit => digit === '1' ? '2' : '1');
  render(fromKopecks ?? Number(startingDigits));
  render(kopecks);
  const animations = heading.getAnimations({ subtree: true });
  const settle = () => {
    for (const animation of animations) animation.finish();
  };
  const dispose = () => {
    settle();
    root.unmount();
    heading.textContent = settledText;
  };
  signal.addEventListener('abort', dispose, { once: true });
  reduced.addEventListener('change', settle, { once: true });
  try {
    await Promise.allSettled(animations.map(animation => animation.finished));
  } finally {
    reduced.removeEventListener('change', settle);
  }
}
