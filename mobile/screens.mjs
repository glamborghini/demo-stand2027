import { bindPress } from './controls.mjs';

const segments = { mmb: 'ММБ', ksb: 'КСБ' };
const asset = name => new URL('./media/screens/' + name + '.webp', import.meta.url).href;

const imageStates = new WeakMap();
const imageTimeoutMs = 30_000;

function artwork(className, name) {
  const img = document.createElement('img');
  img.className = className;
  img.alt = '';
  img.draggable = false;
  img.decoding = 'async';
  imageStates.set(img, { url: asset(name), ready: null, failures: 0 });
  return img;
}

function prepareImage(img) {
  const state = imageStates.get(img);
  if (state.ready) return state.ready;
  // A retry also bypasses a cached corrupt file. Other, healthy assets stay in place.
  img.src = state.failures ? state.url + '?retry=' + state.failures : state.url;
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Artwork timed out: ' + state.url)), imageTimeoutMs);
  });
  state.ready = Promise.race([img.decode(), timeout]).catch(error => {
    state.ready = null;
    state.failures++;
    img.removeAttribute('src');
    throw error;
  }).finally(() => clearTimeout(timer));
  return state.ready;
}

export function createScreens(root, { onSelect }) {
  root.innerHTML = `
    <section class="segment-screen" aria-labelledby="segment-heading" hidden>
      <div class="segment-sheet" aria-hidden="true"></div>
      <div class="segment-layout">
        <h1 id="segment-heading"><span class="title-line">Выберите свою роль</span><span class="title-line">в мире финансов</span></h1>
        <div class="segment-portraits" aria-hidden="true"></div>
        <div class="segment-cards" role="group" aria-labelledby="segment-heading"></div>
      </div>
    </section>
    <section class="finish-screen" aria-labelledby="finish-heading" hidden>
      <h1 id="finish-heading" aria-label="Продолжите знакомство с Альфа-Бизнес"></h1>
    </section>`;
  const intro = root.querySelector('.segment-screen');
  const finish = root.querySelector('.finish-screen');
  const backgrounds = intro.querySelector('.segment-sheet');
  const portraits = intro.querySelector('.segment-portraits');
  const cards = intro.querySelector('.segment-cards');
  const entries = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let visibleRole = null;
  let presentation = 0;

  for (const [id, label] of Object.entries(segments)) {
    const background = artwork('segment-color', id + '-background');
    const portrait = artwork('segment-portrait', id + '-portrait');
    portrait.dataset.role = id;
    backgrounds.append(background);
    portraits.append(portrait);

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'segment-card';
    card.dataset.role = id;
    card.setAttribute('aria-label', label);
    const surface = document.createElement('span');
    surface.className = 'segment-card-surface';
    const fallback = document.createElement('span');
    fallback.className = 'segment-card-fallback';
    fallback.setAttribute('aria-hidden', 'true');
    fallback.textContent = label;
    const cardArt = artwork('', id + '-card');
    const edge = artwork('segment-edge', id + '-edge');
    const glowLayer = document.createElement('div');
    glowLayer.className = 'segment-glow-layer';
    glowLayer.dataset.role = id;
    glowLayer.setAttribute('aria-hidden', 'true');
    const glow = artwork('segment-edge', id + '-edge');
    glowLayer.append(glow);
    const badge = artwork('segment-viewed', 'viewed');
    badge.hidden = true;
    surface.append(fallback, edge, badge);
    card.append(surface);
    cards.append(card, glowLayer);
    bindPress(card, scale => {
      const transform = 'scale(' + scale + ')';
      surface.style.transform = transform;
      glowLayer.style.transform = transform;
    });
    for (const event of ['pointerdown', 'focus']) {
      card.addEventListener(event, () => { void prepareRole(id); });
    }
    card.addEventListener('click', () => onSelect(id));
    entries.set(id, { background, portrait, card, cardArt, surface, fallback, edge, glow, badge });
  }

  const finalColor = artwork('finish-color', 'finish-background');
  const sphere = artwork('finish-sphere', 'finish-sphere');
  finish.prepend(finalColor, sphere);
  const title = finish.querySelector('h1');
  // Use the TextLabel spring to reveal each line as a single unit.
  const omega = Math.sqrt(3789.1521967606654) * 150 / 400;
  const springStops = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const phase = omega * 0.4 * t;
    return (i === 24 ? 1 : 1 - (1 + phase) * Math.exp(-phase)).toFixed(5);
  });
  const curve = 'linear(' + springStops.join(',') + ')';
  if (CSS.supports('animation-timing-function', curve)) root.style.setProperty('--line-ease', curve);
  for (const text of ['Продолжите', 'знакомство', 'с Альфа-Бизнес']) {
    const row = document.createElement('span');
    row.className = 'title-line';
    row.setAttribute('aria-hidden', 'true');
    row.textContent = text;
    title.append(row);
  }

  intro.addEventListener('animationend', event => {
    if (event.target === intro && event.animationName === 'screen-fade') finish.hidden = true;
  });

  async function prepareCard({ cardArt, surface, fallback }) {
    await prepareImage(cardArt);
    surface.style.backgroundImage = `url("${cardArt.src}")`;
    fallback.hidden = true;
  }

  function prepareRole(id) {
    const entry = entries.get(id);
    const { background, portrait, edge, glow } = entry;
    // The card has a text fallback when its artwork is unavailable.
    void prepareCard(entry).catch(() => {});
    return Promise.all([background, portrait, edge, glow].map(prepareImage)).then(() => true, () => false);
  }

  function stopPortraitAnimations() {
    for (const entry of entries.values()) entry.scaleAnimation?.cancel();
  }

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) stopPortraitAnimations();
  });

  function selectRole(id, immediate = false) {
    const version = ++presentation;
    const present = () => {
      const previous = visibleRole;
      visibleRole = id;
      for (const [key, entry] of entries) {
        const active = key === id;
        entry.card.setAttribute('aria-pressed', String(active));
        entry.background.classList.toggle('is-selected', active);
        const { portrait, scaleAnimation } = entry;
        const switching = previous && previous !== id && !immediate && !reducedMotion.matches;
        const style = switching && scaleAnimation?.playState === 'running' && getComputedStyle(portrait);
        const from = style && Number(style.opacity) > 0
          ? style.transform
          : active ? 'scale(1.05)' : 'scale(1)';
        portrait.classList.toggle('is-selected', active);
        if (!switching) continue;
        scaleAnimation?.cancel();
        entry.scaleAnimation = portrait.animate(
          [{ transform: from }, { transform: active ? 'scale(1)' : 'scale(.95)' }],
          { duration: 380, easing: 'ease-out' },
        );
      }
    };
    if (immediate && (!visibleRole || visibleRole === id)) present();
    return prepareRole(id).then(ready => {
      if (!ready || version !== presentation || intro.hidden) return false;
      present();
      return true;
    });
  }

  function prepareFinal() {
    return Promise.all([prepareImage(finalColor), prepareImage(sphere)]);
  }

  function updateViewed(viewed) {
    for (const [id, { card, badge }] of entries) {
      const done = viewed.has(id);
      badge.hidden = !done;
      card.setAttribute('aria-label', segments[id] + (done ? ', просмотрено' : ''));
      if (done) void prepareImage(badge).catch(() => {});
    }
  }

  async function transitionDashboard(id, slide, drawControls, closing = false) {
    intro.classList.remove('is-returning');
    cards.classList.remove('is-entering');
    intro.hidden = false;
    if (reducedMotion.matches) return;
    const { surface } = entries.get(id);
    const start = surface.getBoundingClientRect();
    const end = slide.getBoundingClientRect();
    if (!start.width || !end.height) return;

    // Start can be pressed while the role-selection animation is still moving.
    for (const { portrait, scaleAnimation } of entries.values()) {
      if (scaleAnimation?.playState === 'running') {
        portrait.style.transform = getComputedStyle(portrait).transform;
        scaleAnimation.cancel();
      }
    }

    const x = start.left - end.left;
    const y = start.top - end.top;
    const radius = parseFloat(getComputedStyle(surface).borderTopLeftRadius);
    const endRadius = parseFloat(getComputedStyle(slide.parentElement).borderBottomLeftRadius);
    const dashboard = slide.firstElementChild;
    const cover = surface.cloneNode(true);
    cover.className = 'opening-card';
    cover.setAttribute('aria-hidden', 'true');
    Object.assign(cover.style, { width: start.width + 'px', height: start.height + 'px' });
    cover.style.setProperty('--edge-padding', Math.abs(parseFloat(getComputedStyle(surface.querySelector('.segment-edge')).left)) + 'px');
    slide.append(cover);
    intro.inert = true;
    const initialScale = Math.max(start.width / end.width, start.height / end.height);
    const started = performance.now();

    function draw(p) {
      const remaining = 1 - p;
      const left = x * remaining;
      const top = y * remaining;
      const right = (end.width - x - start.width) * remaining;
      const bottom = (end.height - y - start.height) * remaining;
      const width = end.width - left - right;
      const height = end.height - top - bottom;
      const corner = radius * remaining + endRadius * p;
      slide.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round ${corner}px)`;
      const scale = initialScale * remaining + p;
      const dx = left + (width - end.width * scale) / 2;
      dashboard.style.transform = `translate(${dx}px, ${top}px) scale(${scale})`;
      const zoom = Math.max(width / start.width, height / start.height) * (1 + .16 * p);
      cover.style.transform = `translate(${left + width / 2}px, ${top + height / 2}px) scale(${zoom}) translate(-50%, -50%)`;
      cover.style.opacity = String(Math.max(0, 1 - p * 1.28));
      intro.style.opacity = String(1 - p);
      drawControls(p);
    }

    try {
      draw(closing ? 1 : 0);
      await new Promise(resolve => {
        function advance(now) {
          const t = Math.min(1, Math.max(0, (now - started) / 350));
          if (t === 1 || reducedMotion.matches || slide.clientWidth !== Math.round(end.width)
              || slide.clientHeight !== Math.round(end.height)) return resolve();
          const remaining = (1 - t) ** 3;
          draw(closing ? remaining : 1 - remaining);
          requestAnimationFrame(advance);
        }
        requestAnimationFrame(advance);
      });
    } finally {
      intro.style.opacity = '';
      for (const { portrait } of entries.values()) portrait.style.transform = '';
      cover.remove();
      slide.style.clipPath = dashboard.style.transform = '';
      intro.inert = false;
    }
  }

  return {
    transitionDashboard,
    selectRole,
    prepareFinal,
    updateViewed,
    prepareArtwork() {
      const tasks = [];
      for (const [id, { badge }] of entries) {
        tasks.push(prepareRole(id));
        tasks.push(prepareImage(badge));
      }
      return Promise.allSettled(tasks);
    },
    async showIntro(id, viewed, animate) {
      // Keep the outgoing finish behind the fading intro until its backdrop is opaque.
      const returning = animate && !reducedMotion.matches;
      intro.classList.toggle('is-returning', returning);
      if (!returning) finish.hidden = true;
      finish.inert = true;
      finish.setAttribute('aria-hidden', 'true');
      intro.hidden = false;
      updateViewed(viewed);
      cards.hidden = true;
      const selection = selectRole(id, true);
      // Reveal both choices in one paint, using the text fallback for a failed image.
      await Promise.allSettled(Array.from(entries.values(), prepareCard));
      cards.classList.add('is-entering');
      cards.hidden = false;
      return selection;
    },
    showFinal() {
      ++presentation;
      stopPortraitAnimations();
      intro.hidden = true;
      finish.inert = false;
      finish.removeAttribute('aria-hidden');
      finish.hidden = false;
    },
    hide() {
      ++presentation;
      stopPortraitAnimations();
      intro.hidden = true;
      finish.hidden = true;
    },
  };
}
