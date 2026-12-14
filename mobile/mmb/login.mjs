import { createButtonMotion } from '../button-motion.mjs';

const artwork = name => new URL('../media/mmb/login/' + name + '.svg', import.meta.url).href;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const methods = [
  ['passcode', 'Быстрый вход'],
  ['login', 'Логин'],
  ['qr', 'QR-код'],
];

// Centers and transforms of the eight exported ellipses within the 1600 × 900 artwork.
const ellipses = [
  [684.544, 935.959, 639.909, -51.83, -8.15, .99],
  [655.595, 979.655, 724.382, -13.73, 0, 1],
  [751.353, 961.608, 693.317, -142.91, 7.86, .99],
  [686.5, 991, 657, 0, 0, 1],
  [870.806, 992.886, 459.163, 27.26, 5.1, 1],
  [788.458, 1018.55, 432.409, 24.55, 0, 1],
  [853.731, 774.213, 294.499, 30.95, 5.86, .99],
  [1176.226, 677.366, 403.844, 27.86, 0, 1],
];

export function createLogin() {
  const page = document.createElement('section');
  page.className = 'mmb-login';
  page.setAttribute('aria-label', 'Альфа ID. Вход по биометрии');
  page.innerHTML = `
    <div class="mmb-login-layout">
      <div class="mmb-login-gradient" aria-hidden="true">
        <div class="mmb-login-ellipses">${ellipses.map(([x, y, width, angle, skew, sy], index) =>
          `<img alt="" src="${artwork('ellipse-' + (index + 1))}" style="left:${x}em;top:${y}em;width:${width}em;transform:translate(-50%,-50%) rotate(${angle}deg) skewX(${skew}deg) scaleY(${sy})">`).join('')}</div>
      </div>
      <div class="mmb-login-main">
        <div class="mmb-login-tile"><img class="mmb-login-glyph" src="${artwork('face-id')}" alt=""></div>
        <h2>Альфа ID</h2>
        <div class="mmb-login-action"><span>Войти по биометрии</span></div>
      </div>
      <ul class="mmb-login-methods">${methods.map(([asset, label]) =>
        `<li><div><img src="${artwork(asset)}" alt=""></div><span>${label}</span></li>`).join('')}</ul>
    </div>`;
  return page;
}

export async function enterLogin(root, signal) {
  signal.throwIfAborted();
  const tile = root.querySelector('.mmb-login-tile');
  tile.querySelector('.mmb-login-scan')?.remove();
  tile.querySelector('img').hidden = false;
  if (reducedMotion()) return;
  const gradient = root.querySelector('.mmb-login-gradient');
  const animation = gradient.animate([
    { offset: 0, opacity: 0, transform: 'translateY(360em) scale(.88)' },
    { offset: .45, opacity: 1 },
    { offset: 1, opacity: 1, transform: 'none' },
  ], { duration: 1900, delay: 200, fill: 'backwards', easing: 'cubic-bezier(.16,1,.3,1)' });
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const finish = () => animation.finish();
  const cancel = () => animation.cancel();
  signal.addEventListener('abort', cancel, { once: true });
  preference.addEventListener('change', finish);
  try {
    await animation.finished;
  } finally {
    signal.removeEventListener('abort', cancel);
    preference.removeEventListener('change', finish);
  }
}

// The desktop TapCue ring starts the next animation at maximum pressure (550 ms).
// Its release stays visible above the incoming state until the 1300 ms mark.
export function playTapRing(target, signal, { stationaryRelease = false, ringOnly = false, fitToTarget = false } = {}) {
  signal.throwIfAborted();
  if (reducedMotion()) return Promise.resolve();
  const overlay = document.createElement('div');
  overlay.className = 'mmb-tap-ring';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = '<i></i><i></i>';
  const [wave, ring] = overlay.children;
  const stage = target.closest('#slide') || target.parentElement;
  // Position this cue in the icon's own coordinate system, above its paint layer.
  const localHost = fitToTarget ? target.offsetParent : null;
  overlay.classList.toggle('mmb-tap-ring-on-icon', Boolean(localHost));
  const place = () => {
    if (localHost) {
      overlay.style.left = target.offsetLeft + target.offsetWidth / 2 + 'px';
      overlay.style.top = target.offsetTop + target.offsetHeight / 2 + 'px';
      overlay.style.width = target.offsetWidth * 1.14 + 'px';
      return;
    }
    const rect = target.getBoundingClientRect();
    overlay.style.left = rect.left + rect.width / 2 + 'px';
    overlay.style.top = rect.top + rect.height / 2 + 'px';
    overlay.style.width = 79 / 440 * stage.getBoundingClientRect().width + 'px';
  };
  place();
  (localHost ?? document.body).append(overlay);
  const easeOut = 'cubic-bezier(.22,1,.36,1)';
  const press = 'cubic-bezier(.4,0,.6,1)';
  const spring = 'cubic-bezier(.34,1.56,.64,1)';
  const total = 1300;
  const fadeIn = 150;
  const release = stationaryRelease ? [
    { offset: 1, opacity: 0, transform: 'scale(.78)' },
  ] : [
    { offset: 620 / total, opacity: 1, transform: 'scale(.78)', easing: spring },
    { offset: 1040 / total, opacity: 1, transform: 'scale(1)', easing: 'ease-in' },
    { offset: 1, opacity: 0, transform: 'scale(1.08)' },
  ];
  const ringAnimation = ring.animate([
    { offset: 0, opacity: 0, easing: 'ease-in-out' },
    { offset: 0, transform: 'scale(1.45)', easing: easeOut },
    { offset: fadeIn / total, opacity: 1 },
    { offset: 280 / total, transform: 'scale(1)' },
    { offset: 420 / total, opacity: 1, transform: 'scale(1)', easing: press },
    { offset: 550 / total, opacity: 1, transform: 'scale(.78)' },
    ...release,
  ], { duration: total });
  const waveAnimation = wave.animate([
    { offset: 0, opacity: 0, easing: 'ease-in-out' },
    { offset: 0, transform: 'scale(.8)', easing: easeOut },
    { offset: fadeIn / 560, opacity: .55, easing: easeOut },
    { offset: 1, opacity: 0, transform: 'scale(2)' },
  ], { duration: 560, delay: 498 });
  const motion = ringOnly ? null : createButtonMotion();
  const tintOnPress = !target.closest('[data-preserve-tap-fill]');
  const originalScale = target.style.scale;
  const originalFill = target.style.backgroundColor;
  const restingFill = getComputedStyle(target).backgroundColor;
  // Primary buttons use accent-secondary-press. A picture card receives the
  // translucent tertiary overlay over its own surface.
  const pressedFill = target.matches('[data-card]')
    ? `color-mix(in srgb, ${restingFill}, rgb(30 43 68) 8%)`
    : '#353539';
  return new Promise((resolve, reject) => {
    let raf;
    let pressed = false;
    let released = false;
    const start = performance.now();
    const teardown = () => {
      cancelAnimationFrame(raf);
      signal.removeEventListener('abort', abort);
      if (motion) {
        target.style.scale = originalScale;
        if (tintOnPress) target.style.backgroundColor = originalFill;
      }
      ringAnimation.cancel();
      waveAnimation.cancel();
      overlay.remove();
    };
    const abort = () => {
      teardown();
      reject(signal.reason);
    };
    const frame = now => {
      if (now - start >= total || reducedMotion()) {
        teardown();
        resolve();
        return;
      }
      const elapsed = now - start;
      if (motion && elapsed >= 420) {
        if (!pressed) {
          motion.set(true, 420);
          pressed = true;
        }
        if (!released && elapsed >= 620) {
          motion.set(false, 620);
          released = true;
        }
        motion.advance(elapsed);
        target.style.scale = String(motion.scale);
        if (tintOnPress) {
          target.style.backgroundColor = `color-mix(in srgb, ${restingFill}, ${pressedFill} ${motion.appearance * 100}%)`;
        }
      }
      // A morph can move or hide its trigger. Leave the released cue at contact.
      if (!stationaryRelease || elapsed < 550) place();
      if (elapsed >= 550) resolve();
      raf = requestAnimationFrame(frame);
    };
    signal.addEventListener('abort', abort, { once: true });
    raf = requestAnimationFrame(frame);
  });
}

// Scan geometry and per-frame motion from the desktop FaceId component.
const C = { x: 32, y: 32.6 };
const S = 39.76;
const R0 = 5.4;
const ARM = 5.3;
const CIRCLE = .86;
const SCAN = 1150;
const MORPH = 520;
const CHECK = 380;
const CHECK_AT = SCAN + MORPH - 140;
const checkCompleteAt = CHECK_AT + CHECK;
const rippleStartsAt = CHECK_AT + CHECK * 0.4;
const rippleDuration = 620;
const rippleEndsAt = rippleStartsAt + rippleDuration;
const holdCheckMs = 650;

const clamp = (v) => Math.min(1, Math.max(0, v));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

const bell = (t) => Math.sin(clamp(t) * Math.PI);

function frameAt(m) {
  const size = S * (1 - (1 - CIRCLE) * m);
  const r = R0 + (size / 2 - R0) * m;
  const straight = size - 2 * r;
  const arc = (Math.PI * r) / 2;
  const quarter = straight + arc;
  const gap0 = Math.max(0, straight - 2 * ARM);
  const gap = gap0 * (1 - m);
  const vis = quarter - gap;
  return { size, r, dash: `${vis} ${gap}`, offset: (arc + vis) / 2 };
}

function renderScan(p, t) {
  const scan = clamp(t / SCAN);
  const look = Math.sin(scan * Math.PI * 2) * bell(scan);
  const nod = Math.sin(scan * Math.PI * 3) * bell(scan) * 0.6;
  const breathe = 1 - 0.05 * bell(scan);
  p.eyes.style.transform = `translate(${look * 2.4}px, ${nod * 0.8}px)`;
  p.nose.style.transform = `translate(${look * 3.4}px, ${nod * 1.1}px)`;
  p.mouth.style.transform = `translate(${look * 1.8}px, ${nod * 0.6}px) scale(${1 - Math.abs(look) * 0.08}, 1)`;
  const sweep = 0.5 - 0.5 * Math.cos(scan * Math.PI * 2);
  p.beam.style.transform = `translateY(${-17 + 34 * sweep}px)`;
  p.beam.style.opacity = String(0.9 * bell(scan) ** 0.6);
  const m = easeInOut(clamp((t - SCAN) / MORPH));
  const f = frameAt(m);
  p.frame.setAttribute("x", String(C.x - f.size / 2));
  p.frame.setAttribute("y", String(C.y - f.size / 2));
  p.frame.setAttribute("width", String(f.size));
  p.frame.setAttribute("height", String(f.size));
  p.frame.setAttribute("rx", String(f.r));
  p.frame.setAttribute("stroke-dasharray", f.dash);
  p.frame.setAttribute("stroke-dashoffset", String(f.offset));
  p.frame.style.transform = `rotate(${-120 * m}deg)`;
  const fade = easeOut(clamp((t - SCAN) / (MORPH * 0.55)));
  p.face.style.opacity = String(1 - fade);
  p.face.style.transform = `scale(${1 - 0.5 * fade})`;
  const c = easeOut(clamp((t - CHECK_AT) / CHECK));
  p.check.style.strokeDashoffset = String(1 - c);
  p.check.style.opacity = c > 0 ? "1" : "0";
  const pop = clamp((t - CHECK_AT - CHECK * 0.6) / 260);
  const popScale = pop > 0 && pop < 1 ? 1 + 0.08 * Math.sin(easeBack(pop) * Math.PI) : 1;
  p.root.style.transform = `scale(${breathe * popScale})`;
  const w = clamp((t - rippleStartsAt) / rippleDuration);
  p.ripple.setAttribute("r", String(17 + 26 * easeOut(w)));
  p.ripple.style.opacity = w > 0 && w < 1 ? String(0.5 * (1 - w)) : "0";
  const glow = bell(scan) * 0.7 + (pop > 0 ? 0.55 * (1 - pop) : 0);
  p.tile.style.boxShadow = glow
    ? `0 0 0 ${2 * glow}px rgba(255, 72, 201, ${0.12 * glow}), 0 10px 36px rgba(255, 40, 110, ${0.28 * glow})`
    : "";
  const haptic = pop > 0 && pop < 1 ? 1 + 0.06 * Math.sin(easeBack(pop) * Math.PI) - 0.03 * Math.sin(pop * Math.PI * 3) * (1 - pop) : 1;
  p.tile.style.transform = haptic === 1 ? "" : `scale(${haptic})`;
}

let scanId = 0;

function mountScan(tile) {
  const id = 'mmb-face-' + ++scanId;
  tile.querySelector('.mmb-login-scan')?.remove();
  tile.querySelector('img').hidden = true;
  tile.insertAdjacentHTML('beforeend', `<svg class="mmb-login-scan" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="${id}" x1="32" y1="10.94" x2="32" y2="54.26" gradientUnits="userSpaceOnUse">
        <stop stop-color="#ff48c9"/><stop offset="1" stop-color="#ff1418"/>
      </linearGradient>
      <linearGradient id="${id}-beam" x1="14" x2="50" y1="0" y2="0" gradientUnits="userSpaceOnUse">
        <stop stop-color="#ff48c9" stop-opacity="0"/><stop offset=".5" stop-color="#ff48c9"/>
        <stop offset="1" stop-color="#ff48c9" stop-opacity="0"/>
      </linearGradient>
      <filter id="${id}-glow" x="-50%" y="-400%" width="200%" height="900%"><feGaussianBlur stdDeviation="1.6"/></filter>
      <clipPath id="${id}-clip"><rect x="13.12" y="13.72" width="37.76" height="37.76" rx="5.4"/></clipPath>
    </defs>
    <circle data-part="ripple" cx="32" cy="32.6" r="17" stroke="url(#${id})" stroke-width="1.6"/>
    <g clip-path="url(#${id}-clip)"><g data-part="beam">
      <rect x="14" y="29.6" width="36" height="6" rx="3" fill="url(#${id}-beam)" opacity=".35" filter="url(#${id}-glow)"/>
      <rect x="16" y="32" width="32" height="1.2" rx=".6" fill="url(#${id}-beam)"/>
    </g></g>
    <g data-part="root" data-centered stroke="url(#${id})" stroke-width="3.56" stroke-linecap="round" stroke-linejoin="round">
      <rect data-part="frame" data-centered/>
      <g data-part="face" data-centered>
        <g data-part="eyes"><path d="M23.57 26.3V29.31M40.36 26.3V29.31"/></g>
        <g data-part="nose"><path d="M32.43 25.9V32.9C32.43 34.27 31.75 34.87 30.4 34.87H29.9"/></g>
        <g data-part="mouth" data-centered><path d="M25.6 39.63C27.2 41.5 29.6 42.34 31.88 42.34C34.2 42.34 36.6 41.4 38.14 39.63"/></g>
      </g>
      <path data-part="check" d="M23.2 33.4L29.4 39.4L41.2 26.4" pathLength="1" stroke-dasharray="1 1"/>
    </g></svg>`);
  const parts = { tile };
  for (const element of tile.querySelectorAll('[data-part]')) parts[element.dataset.part] = element;
  return parts;
}

export async function playLogin(root, signal) {
  const target = root.querySelector('.mmb-login-action');
  await playTapRing(target, signal);
  signal.throwIfAborted();
  const tile = root.querySelector('.mmb-login-tile');
  const parts = mountScan(tile);
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  await new Promise((resolve, reject) => {
    let raf;
    let hold;
    let paintedAt;
    let checkShownAt;
    let start = performance.now();
    const cleanup = () => {
      cancelAnimationFrame(raf);
      clearTimeout(hold);
      preference.removeEventListener('change', sync);
      signal.removeEventListener('abort', abort);
    };
    const abort = () => {
      cleanup();
      tile.style.transform = tile.style.boxShadow = '';
      tile.querySelector('.mmb-login-scan')?.remove();
      tile.querySelector('img').hidden = false;
      reject(signal.reason);
    };
    function tick(now) {
      // Jump to the resting pose, even if motion is enabled again during the hold.
      if (preference.matches) start = Math.min(start, now - rippleEndsAt);
      const sceneTime = Math.min(now - start, rippleEndsAt);
      if (sceneTime !== paintedAt) {
        renderScan(parts, sceneTime);
        paintedAt = sceneTime;
      }
      if (sceneTime >= checkCompleteAt) checkShownAt ??= now;
      if (sceneTime < rippleEndsAt) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const remaining = checkShownAt + holdCheckMs - now;
      if (remaining <= 0) {
        cleanup();
        resolve();
      } else if (remaining <= 32) {
        raf = requestAnimationFrame(tick);
      } else {
        hold = setTimeout(() => { raf = requestAnimationFrame(tick); }, remaining - 32);
      }
    }
    function sync() {
      clearTimeout(hold);
      cancelAnimationFrame(raf);
      tick(performance.now());
    }
    signal.addEventListener('abort', abort, { once: true });
    preference.addEventListener('change', sync);
    tick(start);
  });
}
