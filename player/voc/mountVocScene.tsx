import type { ComponentType } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { Point, Pose } from './conversation';
import { botReply, opening, send, stars, typingDuration } from './motion';

const initialPose: Pose = { step: 0, phase: 'rest', animate: false, draft: '' };

function wait(duration: number, signal: AbortSignal) {
  return new Promise<void>(resolve => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const timer = setTimeout(finish, duration);
    signal.addEventListener('abort', finish, { once: true });
  });
}

function typeComment(text: string, render: (part: string) => void, signal: AbortSignal) {
  return new Promise<void>(resolve => {
    const started = performance.now();
    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const tick = (now: number) => {
      const length = Math.min(text.length, Math.max(1, Math.round((now - started) / typingDuration * text.length)));
      render(text.slice(0, length));
      if (length === text.length || signal.aborted) finish();
      else frame = requestAnimationFrame(tick);
    };
    signal.addEventListener('abort', finish, { once: true });
    frame = requestAnimationFrame(tick);
  });
}

function captureOrigin(container: HTMLElement, step: number): Point | undefined {
  const element = container.querySelector(step === 2 ? '[data-voc-stars]' : '[data-voc-field]');
  if (!element) return;
  const box = element.getBoundingClientRect();
  if (box.width > 0 && box.height > 0) return { left: box.left, top: box.top };
}

export function mountVocScene(container: HTMLElement, Scene: ComponentType<{ pose: Pose }>, comment: string) {
  const root = createRoot(container);
  let current = new AbortController();
  let destroyed = false;

  function show(pose: Pose) {
    flushSync(() => root.render(<Scene pose={pose} />));
  }

  show(initialPose);
  const homeImages = container.querySelectorAll<HTMLImageElement>('[data-voc-home], [data-voc-tab-bar]');

  async function showStep(step: number, { animate = true } = {}) {
    if (destroyed) return;
    current.abort();
    current = new AbortController();
    const { signal } = current;
    const playMotion = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rest: Pose = { step, phase: 'rest', animate: playMotion, draft: step === 3 ? comment : '' };
    const render = (pose: Pose) => {
      if (!signal.aborted) show(pose);
    };

    if (step < 2 || !animate) {
      render(rest);
      if (step === 0) await Promise.all(Array.from(homeImages, image => image.decode()));
      if (step === 1 && playMotion) await wait(opening.duration, signal);
      return;
    }

    if (step === 3) {
      if (playMotion) {
        await typeComment(comment, draft => render({ ...rest, phase: 'typing', draft }), signal);
      }
      render(rest);
      return;
    }

    if (step === 2 && playMotion) {
      render({ ...rest, phase: 'rating' });
      await wait(Math.max(stars.pickMinDuration, (4 - 1) * stars.staggerDuration + stars.popDuration), signal);
    }
    if (signal.aborted) return;

    const rating = step === 2;
    const sending: Pose = {
      ...rest,
      phase: rating ? 'send-rating' : 'send-comment',
      draft: rating ? '' : comment,
    };
    const origin = playMotion ? captureOrigin(container, step) : undefined;
    if (origin) {
      await new Promise<void>(resolve => {
        const finish = () => {
          signal.removeEventListener('abort', finish);
          resolve();
        };
        signal.addEventListener('abort', finish, { once: true });
        render({ ...sending, flightOrigin: origin, onFlightComplete: finish });
      });
    } else {
      render(sending);
      if (playMotion) await wait(send.flightDuration, signal);
    }
    render({ ...rest, phase: rating ? 'wait-rating' : 'wait-comment' });
    await wait(botReply.delay, signal);
    render(rest);
    if (playMotion) await wait(botReply.duration, signal);
  }

  return {
    showStep,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      current.abort();
      root.unmount();
    },
  };
}
