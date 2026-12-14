import { cardRevealProgress, drawCardReveal, measureCardReveal } from '../card-reveal.mjs';
import { afterExchange } from './account-balance.mjs';
import { createDashboard } from './dashboard.mjs';
import { playTapRing } from './login.mjs';
import { motion } from './rewards-chat.mjs';

const art = new URL('../media/mmb/operations/', import.meta.url);

const companies = [
  ['lapas', 'ИП Царева Кристина Дмитриевна', '92,4'],
  ['staya', 'ООО «Стая»', '91,7'],
  ['temp', 'ООО «ТЕМП»', '90,8'],
  ['strelka', 'ООО «Стрелка»', '87,9'],
  ['gravity', 'ООО «Гравити Шлейки»', '82,7'],
];

function rankingRow([logo, name, score], index) {
  const hint = index === 0 ? '<small>LAPA’S в топ-14% магазинов<br>для животных в&nbsp;Москве</small>' : '';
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

function canWarmFilm() {
  return !navigator.connection?.saveData && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function createFilm() {
  const film = document.createElement('video');
  film.defaultMuted = true;
  film.muted = true;
  film.playsInline = true;
  film.loop = true;
  film.disablePictureInPicture = true;
  film.setAttribute('aria-hidden', 'true');
  film.preload = canWarmFilm() ? 'auto' : 'none';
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
  if (cachedFilm || download || !canWarmFilm()) return;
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
    const poster = this.querySelector('.lapas-poster');
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const playback = this.#playback = new AbortController();
    video.muted = true;
    const syncMotion = () => {
      const reduced = preference.matches;
      if (reduced) {
        video.autoplay = false;
        video.pause();
        if (!poster.src) poster.src = video.poster;
      }
      video.hidden = reduced;
      poster.hidden = !reduced;
      if (!reduced) void video.play().catch(() => {
        // Keep the poster visible and let the browser start when it becomes eligible.
        if (!playback.signal.aborted && !preference.matches) video.autoplay = true;
      });
    };
    preference.addEventListener('change', syncMotion, { signal: playback.signal });
    syncMotion();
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
    <div class="lapas-backdrop"><img src="${art}sheet-back.svg" alt=""></div>
    <div class="lapas-window"><section class="lapas-sheet">
      <div class="lapas-film">
        <img class="lapas-poster" alt="" data-optional-art hidden>
      </div>
      <div class="lapas-close" aria-label="Закрыть" data-card><img src="${art}close.svg" alt=""></div>
      <div class="lapas-details">
        <div class="lapas-badge" data-card>
          <picture>
            <source media="(prefers-reduced-motion: no-preference)" srcset="${art}lapas-trophy.webp">
            <img src="${art}lapas-trophy.png" width="120" height="168" alt="LAPA’S, первое место">
          </picture>
        </div>
        <h2 class="lapas-category">Товары для животных</h2>
        <p>Создаём удобную повседневную одежду для собак небольших пород. Шьём локально и выпускаем<br>сезонные коллекции небольшими тиражами.</p>
      </div>
      <section class="lapas-ranking" aria-label="Рейтинг магазинов" ${showRanking ? '' : 'hidden'}>
        <header>Москва</header>
        <ol>${companies.map(rankingRow).join('')}</ol>
      </section>
    </section></div>`;
  if (!download) card.querySelector('.lapas-film').prepend(createFilm());
  return card;
}

export function createCardPage(showRanking) {
  const page = createDashboard(afterExchange);
  page.firstElementChild.inert = true;
  page.append(createCard(showRanking));
  return page;
}

const down = { transform: 'translateY(100%)' };
const up = { transform: 'translateY(0)' };
const clear = { opacity: 0 };
const opaque = { opacity: 1 };

export async function showCard(page, card, logo, signal) {
  signal.throwIfAborted();
  page.firstElementChild.inert = true;
  page.append(card);
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches) return;

  const mask = card.querySelector('.lapas-window');
  const sheet = card.querySelector('.lapas-sheet');
  const backdrop = card.querySelector('.lapas-backdrop');
  // The blue outline extends beyond the transaction's tap target.
  const geometry = measureCardReveal(logo.firstElementChild, mask);
  geometry.radius = geometry.start.width / 3;
  geometry.endRadius = 0; // The sheet supplies its own top corners.
  const cover = document.createElement('div');
  cover.className = 'lapas-logo-cover';
  cover.setAttribute('aria-hidden', 'true');
  cover.style.width = geometry.start.width + 'px';
  cover.style.height = geometry.start.height + 'px';
  cover.append(logo.cloneNode(true));
  mask.append(cover);
  logo.style.visibility = 'hidden';
  sheet.style.transformOrigin = '0 0';

  let frame;
  let abort;
  try {
    await new Promise((resolve, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener('abort', abort, { once: true });
      const start = performance.now();
      function draw(now) {
        const resized = mask.clientWidth !== Math.round(geometry.end.width)
          || mask.clientHeight !== Math.round(geometry.end.height);
        const p = preference.matches || resized ? 1 : cardRevealProgress(now - start);
        drawCardReveal(geometry, p, mask, sheet, cover);
        backdrop.style.opacity = sheet.style.opacity = String(p);
        if (p < 1) frame = requestAnimationFrame(draw);
        else resolve();
      }
      draw(start);
    });
  } finally {
    cancelAnimationFrame(frame);
    signal.removeEventListener('abort', abort);
    logo.style.visibility = mask.style.clipPath = backdrop.style.opacity = '';
    sheet.style.opacity = sheet.style.transform = sheet.style.transformOrigin = '';
    cover.remove();
    if (signal.aborted) {
      card.remove();
      page.firstElementChild.inert = false;
    }
  }
}

export async function showRanking(page, signal) {
  await playTapRing(page.querySelector('.lapas-badge'), signal, { fitToTarget: true });
  signal.throwIfAborted();
  const ranking = page.querySelector('.lapas-ranking');
  ranking.hidden = false;
  await motion(ranking, [
    { opacity: 0, transform: 'translateY(8em) scale(.18,.08)', easing: 'ease-out' },
    { opacity: 1, offset: .2 },
    { transform: 'scale(1.015)', offset: .72, easing: 'ease-out' },
    { opacity: 1, transform: 'none' },
  ], 520, signal, 'linear');
}

export async function dismissCard(page, signal) {
  const card = page.querySelector('lapas-card');
  await playTapRing(card.querySelector('.lapas-close'), signal, { fitToTarget: true, ringOnly: true });
  await Promise.all([
    motion(card.querySelector('.lapas-sheet'), [up, down], 510, signal, 'cubic-bezier(.36,0,.2,1)'),
    motion(card.querySelector('.lapas-backdrop'), [opaque, clear], 510, signal),
  ]);
  card.remove();
  page.firstElementChild.inert = false;
}
