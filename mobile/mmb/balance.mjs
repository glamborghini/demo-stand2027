import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { AnimatedAmount } from 'alchemy/src/components/AnimaAmount/AnimatedAmount.tsx';

// Preserve the starting slope and flatten the tangent at the resting digit.
const balanceRollEase = [0.36, 0.305, 0.34, 1];

// A dashboard can stay visible across several playback signals.
class BalanceRoll extends HTMLElement {
  connectedCallback() {
    this.root = createRoot(this);
  }

  disconnectedCallback() {
    this.root.unmount();
  }
}
customElements.define('balance-roll', BalanceRoll);

export async function playBalance(heading, kopecks, signal, revealDuration = 0, fromKopecks) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (signal.aborted || reduced.matches) return;

  const roll = document.createElement('balance-roll');
  roll.style.display = 'contents';
  heading.replaceChildren(roll);
  const render = value => flushSync(() => roll.root.render(createElement(AnimatedAmount, {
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
  signal.addEventListener('abort', settle, { once: true });
  reduced.addEventListener('change', settle, { once: true });
  try {
    await Promise.allSettled(animations.map(animation => animation.finished));
  } finally {
    signal.removeEventListener('abort', settle);
    reduced.removeEventListener('change', settle);
  }
}
