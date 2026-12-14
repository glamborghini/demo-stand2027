import { cardRevealDuration, cardRevealProgress, drawCardReveal, measureCardReveal } from '../card-reveal.mjs';
import { enterDashboard } from './dashboard.mjs';
import { playTapRing } from './login.mjs';
import { waitFor } from './scene-time.mjs';

const media = new URL('../media/mmb/roles/', import.meta.url);

function image(name, className) {
  return `<img alt="" draggable="false" class="${className}" src="${new URL(name, media)}">`;
}

function company(name, selected) {
  const logo = selected ? '../accountant/company.webp' : 'centre-company.webp';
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
          <div class="mmb-profile-title"><span>Высоцкая Анна Ивановна</span>${image('profile-chevron.svg', 'menu-icon')}</div>
          <div class="mmb-current-role" data-card="current-role">
            ${image('accountant.png', 'mmb-role-portrait')}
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
    </div>`;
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
    underlay.push({ height: `calc(var(--company-menu-top) + ${y + height}px)`, opacity: open });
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
  Object.assign(ink.style, { width: start.width + 'px', height: start.height + 'px' });
  // Carry the pressed pill's material and text inside the expanding contour.
  const surface = document.createElement('div');
  surface.className = 'mmb-menu-source-surface';
  const material = getComputedStyle(source);
  surface.style.background = material.background;
  surface.style.boxShadow = material.boxShadow;
  surface.append(ink);
  menu.append(surface);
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
    animate(surface, [{ opacity: 1 }, { opacity: 0 }], 200, 0, 'ease-out');
    animate(ink, [{ scale: 1 }, { scale: .9 }], 200, 0, 'ease-out');
  } else {
    // The native role picker animates frame, chip, options and wash on one 250 ms curve.
    const transition = (el, frames) => animate(el, frames, 250, 0, 'cubic-bezier(.22,.72,.23,1)');
    transition(menu, [
      { transform: `translate(${start.left - end.left}px,${start.top - end.top}px)`, width: start.width + 'px',
        height: start.height + 'px', borderRadius: start.height / 2 + 'px' },
      { transform: 'none', width: end.width + 'px', height: end.height + 'px', borderRadius: '32em' },
    ]);
    transition(surface, [{ opacity: 1 }, { opacity: 0 }]);
    // At its new Figma position the picker leaves part of the role chip visible.
    source.classList.remove('mmb-menu-source-hidden');
    transition(source, [{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }]);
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
    surface.remove();
  }
}

function revealDashboard(row, layer, incoming, signal, amountSelector) {
  signal.throwIfAborted();
  const geometry = measureCardReveal(row, layer);
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const menus = row.closest('.mmb-role-menus');
  // Keep the cover in the picker typography while the live dashboard opens underneath.
  const coverLayer = document.createElement('div');
  coverLayer.className = 'mmb-role-transition';
  coverLayer.setAttribute('aria-hidden', 'true');
  const cover = row.cloneNode(true);
  cover.classList.add('mmb-role-cover');
  cover.removeAttribute('style');
  Object.assign(cover.style, { width: geometry.start.width + 'px', height: geometry.start.height + 'px' });
  coverLayer.append(cover);
  layer.append(coverLayer);
  incoming.style.transformOrigin = '0 0';

  // Layout can take a frame. Give the prepared reels and the reveal the same time origin.
  const reels = incoming.querySelector(amountSelector).getAnimations({ subtree: true });
  const started = performance.now();
  for (const reel of reels) reel.startTime = started;
  return new Promise((resolve, reject) => {
    let frame;
    function cleanup() {
      cancelAnimationFrame(frame);
      signal.removeEventListener('abort', cancel);
      coverLayer.remove();
      layer.style.clipPath = incoming.style.transform = incoming.style.transformOrigin = '';
    }
    function cancel() {
      cleanup();
      reject(signal.reason);
    }
    function draw(now) {
      const resized = layer.clientHeight !== Math.round(geometry.end.height)
        || layer.clientWidth !== Math.round(geometry.end.width);
      const p = preference.matches || resized ? 1 : cardRevealProgress(now - started);
      drawCardReveal(geometry, p, layer, incoming, cover);
      menus.style.opacity = String(1 - p);
      if (p < 1) frame = requestAnimationFrame(draw);
      else {
        cleanup();
        resolve();
      }
    }
    signal.addEventListener('abort', cancel, { once: true });
    draw(started);
  });
}

export async function playRoleTransition(page, signal, {
  destination = '[data-card="entrepreneur"]',
  amountSelector = '.mmb-funds-total',
  enter = enterDashboard,
} = {}) {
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
    const row = overlay.querySelector(destination);
    await tap(row);
    signal.throwIfAborted();
    return {
      enter: (incoming, entranceSignal) => enter(incoming, entranceSignal, cardRevealDuration),
      reveal: (layer, incoming, entranceSignal) => revealDashboard(row, layer, incoming, entranceSignal, amountSelector),
    };
  } catch (error) {
    if (!signal.aborted) {
      // Retry can replay onNext on this same dashboard after a failed scene.
      tab.classList.remove('mmb-menu-source-hidden');
      tab.parentElement.classList.remove('mmb-menu-source-hidden');
      viewport.inert = false;
      overlay.remove();
    }
    throw error;
  }
}
