import { motion } from './scene-time.mjs';
import { afterTransfer } from './account-balance.mjs';
import { createDashboard } from './dashboard.mjs';
import { playTapRing } from './login.mjs';
import { spring } from '../vendor/motion-spring.mjs';

const art = new URL('../media/mmb/operations/', import.meta.url);

const companies = [
  ['lapas', 'ИП Царева Кристина Дмитриевна', '92.4'],
  ['staya', 'ООО «Стая»', '91.7'],
  ['temp', 'ООО «ТЕМП»', '90.8'],
  ['strelka', 'ООО «Стрелка»', '87.9'],
  ['gravity', 'ООО «Гравити Шлейки»', '82.7'],
];

function rankingRow([logo, name, score], index) {
  const hint = index === 0 ? '<small>Входит в топ магазинов по Москве</small>' : '';
  const medal = index < 3 ? `<div class="lapas-medal"><span>${index + 1}</span></div>` : '';
  return `<li><img src="${art}rank-${logo}.png" alt="">
    <div class="lapas-company"><span>${name}</span>${hint}</div>
    <div class="lapas-score"><span>${score}</span>${medal}</div></li>`;
}

const films = [
  ['lapas.webm', 'video/webm; codecs="vp9"'],
  ['lapas.mp4', 'video/mp4'],
];
let cachedFilm;
let download;

function createFilm() {
  const film = document.createElement('video');
  film.defaultMuted = true;
  film.muted = true;
  film.playsInline = true;
  film.loop = true;
  film.disablePictureInPicture = true;
  film.setAttribute('aria-hidden', 'true');
  film.preload = 'auto';
  film.poster = new URL('poster.jpg', art).href;
  for (const [file, type] of films) {
    const source = document.createElement('source');
    source.type = type;
    source.src = cachedFilm?.file === file ? cachedFilm.url : new URL(file, art).href;
    film.append(source);
  }
  return film;
}

export async function warmLapasVideo() {
  if (cachedFilm || download) return;
  const probe = document.createElement('video');
  const supported = films.find(([, type]) => probe.canPlayType(type));
  if (!supported) return;
  const [file] = supported;
  const controller = download = new AbortController();
  try {
    // A full response can be reused by the HTTP cache across visits. Native
    // media range responses are not consistently cached across browsers.
    const response = await fetch(new URL(file, art), { priority: 'low', signal: controller.signal });
    if (!response.ok) return;
    const blob = await response.blob();
    if (!controller.signal.aborted && blob.size) cachedFilm = { file, url: URL.createObjectURL(blob) };
  } catch {
    // On a miss or interruption the card streams from its normal sources.
  } finally {
    download = undefined;
  }
}

// The same element stays connected across both presenter checkpoints.
class LapasCard extends HTMLElement {
  #playback;

  connectedCallback() {
    let video = this.querySelector('video');
    if (!video) {
      download?.abort();
      video = createFilm();
      this.querySelector('.lapas-film').prepend(video);
    }
    const playback = this.#playback = new AbortController();
    video.muted = true;
    void video.play().catch(() => {
      // Keep the native poster visible until the browser allows playback.
      if (!playback.signal.aborted) video.autoplay = true;
    });
  }

  disconnectedCallback() {
    this.#playback.abort();
    const video = this.querySelector('video');
    video.autoplay = false;
    video.pause();
  }
}
customElements.define('lapas-card', LapasCard);

export function createCard(showRanking = false) {
  const card = document.createElement('lapas-card');
  card.setAttribute('aria-label', 'LAPA’S');
  card.setAttribute('role', 'dialog');
  card.innerHTML = `
    <section class="lapas-sheet">
      <div class="lapas-film"></div>
      <div class="lapas-close" aria-label="Закрыть"><img src="${art}lapas-close.svg" alt=""></div>
      <div class="lapas-details">
        <div class="lapas-identity">
          <h2><img src="${art}brand.png" alt=""><span>LAPA’S</span></h2>
          <div class="lapas-award">
            <img src="${art}laurel-left.svg" alt="">
            <div><b>Победитель</b><small>фонда немалого бизнеса</small></div>
            <img src="${art}laurel-right.svg" alt="">
          </div>
        </div>
        <p>Создаём удобную повседневную одежду для собак небольших пород</p>
        <div class="lapas-stats">
          <div><b>Рейтинг контрагента</b><span><img src="${art}arrow.svg" alt="">Надёжный</span></div>
          <div><b>Виды деятельности</b><span><img src="${art}receipt-info.svg" alt="">47.91.2 — Торговля розничная, осуществляемая непосредственно при помощи информационно-коммуникационной сети Интернет</span></div>
        </div>
      </div>
      <div class="lapas-actions">
        <div><img src="${art}star.svg" alt=""><span>Шаблоны</span></div>
        <div><img src="${art}phone.svg" alt=""><span>Контакты</span></div>
        <div><img src="${art}dots-horizontal.svg" alt=""><span>Ещё</span></div>
      </div>
      <div class="lapas-panel" ${showRanking ? 'data-expanded' : ''}>
        <div class="lapas-badge" data-card aria-hidden="${showRanking}">
          <div><img src="${art}badge-cup.svg" alt=""><b>1</b></div>
          <span>товары для животных</span>
        </div>
        <section class="lapas-ranking" aria-label="Рейтинг магазинов" aria-hidden="${!showRanking}">
          <header>Москва<span> · товары для животных</span></header>
          <ol>${companies.map(rankingRow).join('')}</ol>
        </section>
      </div>
    </section>`;
  if (!download) card.querySelector('.lapas-film').prepend(createFilm());
  return card;
}

function mountCard(page, card) {
  const depth = page.querySelector('.rewards-dashboard-depth');
  depth.inert = true;
  page.classList.add('lapas-open');
  page.append(card);
  return depth;
}

export function createCardPage(showRanking) {
  const page = createDashboard(afterTransfer);
  mountCard(page, createCard(showRanking));
  return page;
}

export async function showCard(page, card, signal) {
  signal.throwIfAborted();
  const depth = mountCard(page, card);
  const move = (element, frames) => motion(element, frames, 350, signal, 'cubic-bezier(.32,0,.2,1)');
  try {
    await Promise.all([
      move(card.querySelector('.lapas-sheet'), [{ transform: 'translateY(100%)' }, { transform: 'none' }]),
      move(depth, [
        { transform: 'none', borderRadius: '0', opacity: 1 },
        { opacity: .8, offset: .7 },
        { transform: 'translateY(10cqw) scale(.86)', borderRadius: '6cqw', opacity: 0 },
      ]),
    ]);
  } finally {
    if (signal.aborted) {
      card.remove();
      page.classList.remove('lapas-open');
      depth.inert = false;
    }
  }
}

export async function showRanking(page, signal) {
  const panel = page.querySelector('.lapas-panel');
  const badge = panel.querySelector('.lapas-badge');
  await playTapRing(badge, signal);
  signal.throwIfAborted();

  // Keep the tap anchored at the top while the same glass surface grows around it.
  const duration = 520;
  const expansion = spring({ keyframes: [0, 1], duration, bounce: .25 });
  const start = performance.now();
  return new Promise((resolve, reject) => {
    let frame;
    function abort() {
      cancelAnimationFrame(frame);
      reject(signal.reason);
    }
    function draw(now) {
      const elapsed = Math.max(0, now - start);
      if (elapsed < duration) {
        panel.style.setProperty('--expand', expansion.next(elapsed).value);
        // Keep the crossfade monotonic through the spring's overshoot.
        panel.style.setProperty('--fade', Math.min(1, elapsed / 240));
        frame = requestAnimationFrame(draw);
        return;
      }
      signal.removeEventListener('abort', abort);
      panel.setAttribute('data-expanded', '');
      panel.style.removeProperty('--expand');
      panel.style.removeProperty('--fade');
      badge.setAttribute('aria-hidden', 'true');
      panel.querySelector('.lapas-ranking').setAttribute('aria-hidden', 'false');
      resolve();
    }
    signal.addEventListener('abort', abort, { once: true });
    frame = requestAnimationFrame(draw);
  });
}
