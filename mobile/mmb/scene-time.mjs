export function waitFor(ms, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', cancel);
      resolve();
    }, ms);
    function cancel() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener('abort', cancel, { once: true });
  });
}

export async function motion(element, frames, duration, signal, easing = 'cubic-bezier(.22,.75,.19,1)', delay = 0) {
  signal.throwIfAborted();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches) return;
  const animation = element.animate(frames, { duration, easing, delay, fill: 'backwards' });
  const cancel = () => animation.cancel();
  const finish = () => { if (preference.matches) animation.finish(); };
  signal.addEventListener('abort', cancel, { once: true });
  preference.addEventListener('change', finish);
  try {
    await animation.finished;
  } finally {
    signal.removeEventListener('abort', cancel);
    preference.removeEventListener('change', finish);
  }
}
