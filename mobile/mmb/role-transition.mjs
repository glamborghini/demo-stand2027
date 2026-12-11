import { cardRevealProgress, drawCardReveal, measureCardReveal } from '../card-reveal.mjs';
import { playTapRing } from './login.mjs';
import { waitFor } from './scene-time.mjs';

const media = new URL('../media/mmb/roles/', import.meta.url);

function image(name, className) {
  return `<img alt="" draggable="false" class="${className}" src="${new URL(name, media)}">`;
}

function company(name, selected) {
  const logo = selected ? 'smart-company.webp' : 'centre-company.webp';
  return `<div class="mmb-company-entry">
    <span class="mmb-company-logo ${selected ? '' : 'centresvet'}">${image(logo, '')}</span>
    <span class="menu-body">ООО «${name}»</span>${selected ? image('role-check.svg', 'menu-icon') : ''}
  </div>`;
}

function roleRow(title, description, portrait, selected) {
  return `<div class="mmb-role-row" data-card="${selected ? 'accountant' : 'entrepreneur'}">
    ${image(portrait, 'mmb-role-portrait')}
    <div class="mmb-role-details"><div class="mmb-role-label">
      <span class="menu-body">${title}</span>${selected ? image('role-check.svg', 'menu-icon') : ''}
    </div><span class="mmb-role-description">${description}</span></div>
  </div>`;
}

// Build with the dashboard so the slide loader can decode its menu artwork.
export function warmRoleTransition(page) {
  const existing = page.querySelector('.mmb-role-transition');
  if (existing) return existing;
  const overlay = document.createElement('section');
  overlay.className = 'mmb-role-transition';
  overlay.setAttribute('aria-label', 'Смена режима главной');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="mmb-role-menus">
      <div class="mmb-menu-underlay"></div>
      <section class="mmb-company-menu" aria-label="Меню компании">
        <div class="mmb-company-menu-content">
          <div class="mmb-profile-title"><span>Анна Щиплецова</span>${image('profile-chevron.svg', 'menu-icon')}</div>
          <div class="mmb-current-role" data-card="current-role">
            ${image('current-accountant.png', 'mmb-role-portrait')}
            <span class="menu-body">Бухгалтер</span>${image('company-down.svg', 'menu-icon')}
          </div>
          <div class="mmb-companies-label"><i class="mmb-companies-divider" aria-hidden="true"></i><span class="menu-body menu-secondary">Компании</span></div>
          ${company('Умные и свободные', true)}
          ${company('Центрсвет Пулково', false)}
          ${company('Центрсвет Медведково', false)}
          <div class="mmb-company-all"><span class="menu-body">Все 3</span></div>
        </div>
        <div class="mmb-role-wash" hidden></div>
      </section>
      <section class="mmb-role-menu" aria-label="Режим главной" hidden>
        <div class="mmb-mode-title"><span class="menu-body menu-secondary">Режим главной</span>${image('role-down.svg', 'menu-icon')}</div>
        <div class="mmb-role-options">
          ${roleRow('Предприниматель', 'Для ведения бизнеса', 'entrepreneur.png', false)}
          ${roleRow('Бухгалтер', 'Для работы с финансами', 'accountant.png', true)}
        </div>
      </section>
    </div>
    <div class="mmb-role-film" hidden><div class="mmb-role-video-window">
      <video muted playsinline preload="auto" aria-label="Переход в режим предпринимателя"></video>
    </div></div>`;
  const video = overlay.querySelector('video');
  video.muted = true;
  video.src = new URL('../media/mmb/portrait-transition-teal.mp4', import.meta.url);
  page.append(overlay);
  return overlay;
}

// CompanyHubUIKit's opening preset uses a 600 ms perceptual spring with 0.25 bounce.
// CASpringAnimation reports a 976 ms settling duration for these coefficients.
const companySpringMs = 976;
function companyExpansion(ms) {
  if (ms >= companySpringMs) return 1;
  const frequency = 2 * Math.PI / .6;
  const decay = frequency * .75;
  const oscillation = Math.sqrt(frequency ** 2 - decay ** 2);
  const t = ms / 1000;
  return 1 - Math.exp(-decay * t) * (Math.cos(oscillation * t) + decay / oscillation * Math.sin(oscillation * t));
}

function companyTracks(menu, source, start, end, animate) {
  const panel = [];
  const content = [];
  const underlay = [];
  const unit = parseFloat(getComputedStyle(menu).fontSize);
  const mix = (a, b, p) => a + (b - a) * p;
  const samples = 64;
  for (let i = 0; i <= samples; i++) {
    const p = companyExpansion(companySpringMs * i / samples);
    const open = Math.min(1, Math.max(0, p));
    const merge = Math.min(1, open / .18);
    const join = merge ** 2 * (3 - 2 * merge);
    const edge = (1 - open) * 6 * unit;
    const left = mix(start.left, end.left + edge, join);
    const right = mix(start.right, end.right - edge, join);
    const y = mix(start.top - end.top, 0, open);
    const x = left - end.left;
    const height = mix(start.height, end.height, p);
    const radius = mix(start.height / 2, 40 * unit, Math.min(1, open / .42));
    panel.push({ width: (right - left) + 'px', height: height + 'px', borderRadius: radius + 'px',
      transform: `translate(${x}px, ${y}px)` });
    content.push({ transform: `translateX(${-x}px)` });
    underlay.push({ height: `calc(62em + ${y + height}px)`, opacity: open });
  }
  animate(menu, panel, companySpringMs);
  animate(menu.querySelector('.mmb-company-menu-content'), content, companySpringMs);
  animate(menu.parentNode.querySelector('.mmb-menu-underlay'), underlay, companySpringMs);
  const fade = [{ opacity: 0 }, { opacity: 1 }];
  animate(menu.querySelector('.mmb-profile-title'), fade, 200, 75, 'ease-out');
  animate(menu.querySelector('.mmb-current-role'), fade, 200, 50, 'ease-out');
  animate(menu.querySelector('.mmb-companies-divider'), fade, 200, 50, 'ease-out');
  animate(menu.querySelector('.mmb-companies-label span'), fade, 200, 85, 'ease-out');
  menu.querySelectorAll('.mmb-company-entry').forEach((row, i) => animate(row, [
    { opacity: 0, transform: 'translateY(-12em)' }, { opacity: 1, transform: 'none' },
  ], 200, 50 + 35 * i, 'ease-out'));
  animate(menu.querySelector('.mmb-company-all'), fade, 200, 100, 'ease-out');
  for (const side of source.parentElement.children) {
    if (side !== source) animate(side, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: .9 }], 200, 0, 'ease-out');
  }
}

async function openMenu(overlay, menu, source, signal) {
  signal.throwIfAborted();
  const start = source.getBoundingClientRect();
  overlay.hidden = menu.hidden = false;
  const end = menu.getBoundingClientRect();
  const isCompany = menu.classList.contains('mmb-company-menu');
  const wash = overlay.querySelector('.mmb-role-wash');
  const ink = source.cloneNode(true);
  ink.removeAttribute('style');
  ink.removeAttribute('data-company-tab');
  ink.removeAttribute('data-card');
  ink.setAttribute('aria-hidden', 'true');
  ink.classList.add('mmb-menu-source-ink');
  const host = isCompany ? menu.parentElement : menu;
  const bounds = host.getBoundingClientRect();
  Object.assign(ink.style, { left: (isCompany ? start.left - bounds.left : 0) + 'px',
    top: (isCompany ? start.top - bounds.top : 0) + 'px', width: start.width + 'px', height: start.height + 'px' });
  host.append(ink);
  source.classList.add('mmb-menu-source-hidden');
  const tracks = [];
  const origin = document.timeline.currentTime;
  function animate(element, frames, duration, delay = 0, easing = 'linear') {
    const track = element.animate(frames, { duration, delay, easing, fill: 'both' });
    if (origin != null) track.startTime = origin;
    tracks.push(track);
  }
  if (isCompany) {
    companyTracks(menu, source, start, end, animate);
    animate(ink, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: .9 }], 200, 0, 'ease-out');
  } else {
    // The native role picker animates frame, chip, options and wash on one 250 ms curve.
    const transition = (el, frames) => animate(el, frames, 250, 0, 'cubic-bezier(.22,.72,.23,1)');
    transition(menu, [
      { transform: `translate(${start.left - end.left}px,${start.top - end.top}px)`, width: start.width + 'px',
        height: start.height + 'px', borderRadius: start.height / 2 + 'px' },
      { transform: 'none', width: end.width + 'px', height: end.height + 'px', borderRadius: '32em' },
    ]);
    transition(ink, [{ opacity: 1 }, { opacity: 0 }]);
    transition(menu.querySelector('.mmb-mode-title'), [{ opacity: 0 }, { opacity: 1 }]);
    transition(menu.querySelector('.mmb-role-options'), [
      { opacity: 0, transform: 'translateY(-6em)' }, { opacity: 1, transform: 'none' },
    ]);
    wash.hidden = false;
    transition(wash, [{ opacity: 0 }, { opacity: 1 }]);
  }
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const cancel = () => tracks.forEach(track => track.cancel());
  const settle = () => tracks.forEach(track => track.finish());
  const originalWidth = overlay.clientWidth;
  const resize = new ResizeObserver(() => { if (overlay.clientWidth !== originalWidth) settle(); });
  resize.observe(overlay);
  preference.addEventListener('change', settle, { once: true });
  signal.addEventListener('abort', cancel, { once: true });
  try {
    if (preference.matches) settle();
    await Promise.all(tracks.map(track => track.finished));
    if (isCompany) source.parentElement.classList.add('mmb-menu-source-hidden');
  } finally {
    signal.removeEventListener('abort', cancel);
    preference.removeEventListener('change', settle);
    resize.disconnect();
    cancel();
    ink.remove();
  }
}

// Arm both the end listener and the buffering watchdog before calling play().
function playFilm(video, beginReveal, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    let stallTimer;
    function cleanup() {
      clearTimeout(stallTimer);
      listeners.abort();
    }
    function fail(error) {
      cleanup();
      video.pause();
      reject(error);
    }
    function watch() {
      clearTimeout(stallTimer);
      stallTimer = setTimeout(() => fail(new Error('Role transition video stalled')), 30_000);
    }
    video.addEventListener('timeupdate', watch, options);
    video.addEventListener('ended', () => { cleanup(); resolve(); }, options);
    video.addEventListener('error', () => fail(video.error), options);
    signal.addEventListener('abort', () => fail(signal.reason), options);
    watch();
    video.play().then(beginReveal).catch(fail);
  });
}

function revealFilm(overlay, row, signal) {
  const film = overlay.querySelector('.mmb-role-film');
  const incoming = film.firstElementChild;
  const menus = overlay.querySelector('.mmb-role-menus');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const geometry = measureCardReveal(row, overlay);
  const cover = row.cloneNode(true);
  cover.classList.add('mmb-role-cover');
  cover.removeAttribute('style');
  cover.setAttribute('aria-hidden', 'true');
  Object.assign(cover.style, { width: geometry.start.width + 'px', height: geometry.start.height + 'px' });
  film.append(cover);
  film.hidden = false;
  drawCardReveal(geometry, 0, film, incoming, cover);

  function animate() {
    signal.throwIfAborted();
    const started = performance.now();
    return new Promise((resolve, reject) => {
      let raf;
      function cancel() {
        cancelAnimationFrame(raf);
        reject(signal.reason);
      }
      function draw(now) {
        const resized = overlay.clientHeight !== Math.round(geometry.end.height)
          || overlay.clientWidth !== Math.round(geometry.end.width);
        const p = preference.matches || resized ? 1 : cardRevealProgress(now - started);
        drawCardReveal(geometry, p, film, incoming, cover);
        menus.style.opacity = String(1 - p);
        overlay.style.backgroundColor = `rgb(16 16 16 / ${p})`;
        if (p < 1) {
          raf = requestAnimationFrame(draw);
        } else {
          menus.hidden = true;
          film.classList.add('is-showing-film');
          cover.remove();
          film.style.clipPath = incoming.style.transform = '';
          signal.removeEventListener('abort', cancel);
          resolve();
        }
      }
      signal.addEventListener('abort', cancel, { once: true });
      draw(started);
    });
  }
  return playFilm(incoming.querySelector('video'), animate, signal);
}

export async function playRoleTransition(page, signal) {
  const overlay = warmRoleTransition(page);
  const tab = page.querySelector('[data-company-tab]');
  const viewport = page.querySelector('[data-dashboard-scroll]');
  const companyMenu = overlay.querySelector('.mmb-company-menu');
  const tap = target => playTapRing(target, signal, { stationaryRelease: true });
  try {
    await tap(tab);
    viewport.inert = true;
    await openMenu(overlay, companyMenu, tab, signal);
    await waitFor(750, signal);
    const currentRole = companyMenu.querySelector('.mmb-current-role');
    await tap(currentRole);
    companyMenu.inert = true;
    await openMenu(overlay, overlay.querySelector('.mmb-role-menu'), currentRole, signal);
    await waitFor(750, signal);
    const row = overlay.querySelector('[data-card="entrepreneur"]');
    await tap(row);
    signal.throwIfAborted();
    await revealFilm(overlay, row, signal);
  } catch (error) {
    if (!signal.aborted) {
      // Retry can replay onNext on this same dashboard after a failed movie load.
      tab.classList.remove('mmb-menu-source-hidden');
      tab.parentElement.classList.remove('mmb-menu-source-hidden');
      viewport.inert = false;
      overlay.remove();
    }
    throw error;
  }
}
