import { createAccountant as createAccountantDashboard } from './accountant.mjs';
import { warmRoleTransition } from './role-transition.mjs';
import { waitFor } from './scene-time.mjs';

export function createAccountant() {
  const page = createAccountantDashboard();
  warmRoleTransition(page);
  return page;
}

function scrollDashboard(viewport, toBottom, signal) {
  signal.throwIfAborted();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const distance = viewport.scrollHeight - viewport.clientHeight;
  const duration = Math.min(5200, Math.max(2200, 1700 + 1000 * distance / viewport.clientHeight));
  const started = performance.now();

  return new Promise((resolve, reject) => {
    let frame;
    function cleanup() {
      cancelAnimationFrame(frame);
      signal.removeEventListener('abort', cancel);
    }
    function cancel() {
      cleanup();
      reject(signal.reason);
    }
    function draw(now) {
      const t = preference.matches || distance <= 0 ? 1 : Math.min(1, (now - started) / duration);
      const progress = (1 - Math.cos(Math.PI * Math.max(0, t))) / 2;
      // Read the current limit so a resize still lands at the true end of the page.
      viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) * (toBottom ? progress : 1 - progress);
      if (t < 1) frame = requestAnimationFrame(draw);
      else {
        cleanup();
        resolve();
      }
    }
    signal.addEventListener('abort', cancel, { once: true });
    frame = requestAnimationFrame(draw);
  });
}

async function showSwipe(page, direction, signal) {
  signal.throwIfAborted();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cue = document.createElement('img');
  cue.src = new URL('../media/mmb/login/tap-ring.svg', import.meta.url).href;
  cue.alt = '';
  cue.className = 'mmb-scroll-cue';
  cue.dataset.direction = direction;
  const sign = direction === 'up' ? -1 : 1;
  page.append(cue);
  const animation = cue.animate([
    { offset: 0, opacity: 0, transform: 'translate(-50%, 0) scale(1.25)' },
    { offset: .19, opacity: 1, transform: 'translate(-50%, 0) scale(.8)', easing: 'ease-in-out' },
    { offset: .76, opacity: 1, transform: `translate(-50%, ${sign * 105}%) scale(.8)`, easing: 'ease-out' },
    { offset: 1, opacity: 0, transform: `translate(-50%, ${sign * 125}%) scale(1)` },
  ], { duration: 720 });
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const cancel = () => animation.cancel();
  signal.addEventListener('abort', cancel, { once: true });
  preference.addEventListener('change', cancel);
  try {
    await animation.finished.catch(() => signal.throwIfAborted());
  } finally {
    signal.removeEventListener('abort', cancel);
    preference.removeEventListener('change', cancel);
    cue.remove();
  }
}

export async function playDashboardTour(page, signal) {
  const viewport = page.querySelector('[data-dashboard-scroll]');
  try {
    await Promise.all([showSwipe(page, 'up', signal), scrollDashboard(viewport, true, signal)]);
    await waitFor(2000, signal);
    await Promise.all([showSwipe(page, 'down', signal), scrollDashboard(viewport, false, signal)]);
  } finally {
    // Next can skip the tour mid-scroll. Both exits land at the company tab.
    viewport.scrollTop = 0;
  }
}
