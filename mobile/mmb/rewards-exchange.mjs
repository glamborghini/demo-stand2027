import './scenario-date.mjs';
import { cardRevealProgress, drawCardReveal, measureCardReveal } from '../card-reveal.mjs';
import { afterExchange, beforeExchange, displayAccount, exchangeAmount } from './account-balance.mjs';
import { playBalance } from './character/player.min.mjs';
import { playTapRing } from './login.mjs';
import { clearRewardsChat, setAnsweredChat } from './rewards-chat.mjs';
import { waitFor } from './scene-time.mjs';

const art = new URL('../media/mmb/rewards-exchange/', import.meta.url);
const prepared = new WeakMap();
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)');

function image(name, className = '') {
  return `<img class="${className}" src="${new URL(name, art).href}" alt="" draggable="false">`;
}

const back = `<div class="rx-back rx-glass">${image('back.svg')}</div>`;

function catalog() {
  const types = [
    ['Потратить<br>баллы', 'Выгодные<br>предложения', 'spend'],
    ['Получить<br>баллы', 'Кэшбэк<br>до 50%', 'earn'],
    ['Получить<br>скидки', 'До 100%', 'discount'],
  ];
  const categories = [
    ['Все', 'categories'], ['Транспорт<br>и доставка', 'transport'],
    ['Бухгалтерия<br>и финансы', 'accounting'], ['Управление', 'management'],
  ];
  return `<section class="rx-catalog rx-screen" aria-label="Альфа-Выгодно">
    <header class="rx-nav">${back}<div class="rx-level rx-glass">${image('silver.webp', 'rx-medal')}
      <div><small>Уровень в <scenario-date kind="current-month-in"></scenario-date></small><span class="rx-level-name"><b>Серебряный</b>${image('level-expand.svg')}</span></div>
      <div class="rx-total"><b>${beforeExchange.pointsText}</b>${image('points.svg')}</div></div></header>
    <div class="rx-heading"><h2>Альфа-Выгодно</h2>${image('help.svg')}</div>
    <div class="rx-offers"><div class="rx-widget" data-rx-widget>
      <b>Рубли за баллы</b><span>1 балл = 1 ₽</span><div class="rx-get" data-rx-get data-card><b>Получить</b></div></div>
      <div class="rx-widget"><b>Кэшбэк<br>в <scenario-date kind="current-month-in"></scenario-date></b><span>3 категории</span><div class="rx-partners">${image('cafe.webp')}${image('shop.webp')}${image('delivery.svg')}</div></div>
      <div class="rx-mini-offers"><div><b>Баллы<br>за друга</b>${image('friend.webp')}</div><div><b>Игры<br>с призами</b>${image('prizes.webp')}</div></div>
    </div>
    <div class="rx-list"><h3>Тип предложения</h3>
      <div class="rx-types">${types.map(([title, subtitle, icon]) => `<div><b>${title}</b><span>${subtitle}</span>${image(icon + '.webp')}</div>`).join('')}</div>
      <h3>Категории</h3><div class="rx-categories">${categories.map(([label, icon]) => `<div>${image(icon + '.webp')}<span>${label}</span></div>`).join('')}</div>
      <div class="rx-industry"><b>Для вашей отрасли</b><div class="rx-industry-icons">${image('industry-payment.webp')}${image('industry-shop.webp')}${image('industry-cart.svg')}<b>+8</b></div>${image('briefcase.webp', 'rx-briefcase')}</div>
      <h3>Получить скидки</h3>
    </div></section>`;
}

function exchangeForm() {
  return `<div class="rx-form-mask rx-screen" hidden><section class="rx-form rx-screen" aria-label="Получить рубли">
    <div class="rx-form-scroll"><div class="rx-status"><b><scenario-date kind="clock"></scenario-date></b><div>${image('signal.svg')}${image('wifi.svg')}${image('battery.svg')}</div></div>
    <header class="rx-form-nav">${back}</header>
    <div class="rx-intro"><div class="rx-hero">${image('rubles.webp')}
      <video src="${new URL('rubles-loop.mp4', art).href}" muted loop playsinline preload="${reducedMotion().matches || navigator.connection?.saveData ? 'none' : 'auto'}" disablepictureinpicture aria-hidden="true"></video>
    </div><h2>Получить рубли</h2><p>Деньги поступят на основной счёт. Сумма обмена облагается налогом как доход</p></div>
    <div class="rx-form-cards"><div class="rx-amount"><b>Сумма</b><p>В <scenario-date kind="current-month-in"></scenario-date> можно получить ещё <strong>${exchangeAmount} ₽</strong></p>
      <div class="rx-field"><span>${exchangeAmount}</span><div>${image('minus.svg')}${image('separator.svg')}${image('plus.svg')}</div></div>
      <small>От 3 000, кратно 1 000. 1 балл = 1 ₽</small></div>
      <div class="rx-how"><b>Как это работает</b>${image('expand.svg')}</div>
      <div class="rx-store">${image('coin.webp')}<span>Баллы можно потратить<br>ещё и на витрине</span>${image('chevron.svg')}</div></div></div>
    <div class="rx-footer"><div class="rx-action" data-rx-submit><b>Получить</b></div></div>
    </section></div>`;
}

function resultView() {
  return `<section class="rx-result rx-screen" aria-label="Обмен завершён" hidden>
    <div class="rx-close" aria-label="Закрыть" data-rx-close data-card>${image('close.svg')}</div>
    <div class="rx-result-center"><div class="rx-receipt"><div class="rx-success">${image('success.svg')}
      <svg class="rx-tick" viewBox="0 0 48 48" aria-hidden="true"><defs><mask id="rewards-tick-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
        <path d="M8 23 L20 35 L40 13" fill="none" stroke="white" stroke-width="12" />
      </mask></defs><image href="${new URL('check.svg', art).href}" width="48" height="48" mask="url(#rewards-tick-mask)" /></svg></div>
      <b>Получено ${exchangeAmount} ₽</b><p>Деньги зачислены на основной счёт</p></div></div>
    <div class="rx-footer"><div class="rx-action"><b>Ко всем предложениям</b></div></div></section>`;
}

// The web reference launches two 24-piece fans from behind the checkmark.
async function playSuccessConfetti(badge, signal) {
  if (reducedMotion().matches) return;
  const colors = ['#f888ac', '#c293ef', '#f7de8c', '#8ddcd7', '#759df2'];
  const burst = document.createElement('span');
  burst.className = 'rx-confetti';
  burst.setAttribute('aria-hidden', 'true');
  badge.prepend(burst);
  try {
    await Promise.all(Array.from({ length: 48 }, (_, index) => {
      const piece = document.createElement('i');
      piece.style.backgroundColor = colors[index % colors.length];
      burst.append(piece);

      const side = index % 2 ? 1 : -1;
      const reach = 20 + (index * 70) % 229;
      const lift = 88 + (index * 67) % 157;
      const drop = reach < 130 ? 34 : reach < 222 ? 94 : 200;
      const frames = Array.from({ length: 21 }, (_, frame) => {
        const t = frame / 20;
        const x = side * reach * (1 - (1 - t) ** 3) + 16 * t * Math.sin(index + 10 * t);
        const y = drop * t * t - 4 * lift * t * (1 - t);
        const spin = side * (index * 37 + (240 + (index * 47) % 360) * t);
        const flip = Math.cos(index + t * (7 + index % 6));
        return {
          transform: `translate(${x}em, ${y}em) rotate(${spin}deg) scaleX(${flip})`,
          opacity: Math.min(1, t * 10, (1 - t) * 3),
        };
      });
      return animate(piece, frames, 1180 + (index * 71) % 400, signal, 'linear', 150 + (index * 17) % 110);
    }));
  } finally { burst.remove(); }
}

export function warmExchange(page) {
  if (prepared.has(page)) return prepared.get(page);
  const layer = document.createElement('div');
  layer.className = 'mmb-rewards-exchange';
  layer.innerHTML = catalog() + exchangeForm() + resultView();
  for (const img of layer.querySelectorAll('img')) void img.decode().catch(() => {});
  prepared.set(page, layer);
  return layer;
}

async function animate(element, frames, duration, signal, easing = 'cubic-bezier(.33,0,.2,1)', delay = 0) {
  signal.throwIfAborted();
  const preference = reducedMotion();
  if (preference.matches) return;
  const track = element.animate(frames, { duration, easing, delay, fill: 'backwards' });
  const stop = () => track.cancel();
  const finish = () => track.finish();
  signal.addEventListener('abort', stop, { once: true });
  preference.addEventListener('change', finish, { once: true });
  try { await track.finished; } finally {
    signal.removeEventListener('abort', stop);
    preference.removeEventListener('change', finish);
  }
}

async function unfoldWidget(layer, signal) {
  signal.throwIfAborted();
  const mask = layer.querySelector('.rx-form-mask');
  const form = mask.firstElementChild;
  const source = layer.querySelector('[data-rx-widget]');
  const geometry = measureCardReveal(source, layer);
  const cover = source.cloneNode(true);
  cover.inert = true;
  cover.removeAttribute('data-rx-widget');
  cover.classList.add('rx-widget-cover');
  mask.append(cover);
  layer.querySelector('.rx-catalog').inert = true;
  mask.hidden = false;
  const preference = reducedMotion();
  const start = performance.now();
  await new Promise((resolve, reject) => {
    let raf;
    function abort() { cancelAnimationFrame(raf); reject(signal.reason); }
    function draw(now) {
      const resized = layer.clientWidth !== Math.round(geometry.end.width) || layer.clientHeight !== Math.round(geometry.end.height);
      const p = preference.matches || resized ? 1 : cardRevealProgress(now - start);
      drawCardReveal(geometry, p, mask, form, cover);
      if (p < 1) raf = requestAnimationFrame(draw);
      else { signal.removeEventListener('abort', abort); resolve(); }
    }
    signal.addEventListener('abort', abort, { once: true });
    draw(start);
  });
  layer.querySelector('.rx-catalog').hidden = true;
  cover.remove();
  mask.style.clipPath = form.style.transform = '';
}

async function dismissChatToCatalog(page, layer, signal) {
  const backdrop = page.querySelector('.rewards-dashboard-depth');
  const panel = page.querySelector('.rewards-chat-panel');
  const { transform, borderRadius, opacity } = getComputedStyle(backdrop);
  page.querySelector('.rewards-chat-shell').inert = true;
  backdrop.append(layer);

  const move = (element, frames) => animate(element, frames, 740, signal, 'cubic-bezier(.38,0,.2,1)');
  await Promise.all([
    move(panel, [{ transform: 'none' }, { transform: 'translateY(100%)' }]),
    move(backdrop, [{ transform, borderRadius, opacity }, { transform: 'none', borderRadius: '0px', opacity: 1 }]),
    animate(layer, [{ opacity: 0 }, { opacity: 1 }], 400, signal),
  ]);
  signal.throwIfAborted();
  clearRewardsChat(page);
}

function playExchangeHero(layer, signal) {
  const hero = layer.querySelector('.rx-hero');
  const video = hero.querySelector('video');
  const preference = reducedMotion();
  const showVideo = () => hero.toggleAttribute('data-playing', !signal.aborted && !video.paused && !preference.matches);
  const showPoster = () => hero.removeAttribute('data-playing');
  const syncMotion = () => {
    if (preference.matches) {
      video.pause();
      showPoster();
    } else {
      void video.play().catch(showPoster);
    }
  };
  video.addEventListener('playing', showVideo, { signal });
  video.addEventListener('error', showPoster, { signal });
  preference.addEventListener('change', syncMotion, { signal });
  signal.addEventListener('abort', () => video.pause(), { once: true });
  syncMotion();
}

export async function playExchange(page, signal) {
  const tap = target => playTapRing(target, signal, { stationaryRelease: true });
  signal.throwIfAborted();
  const layer = warmExchange(page);
  const heroPlayback = new AbortController();
  prepared.delete(page);
  try {
    const link = page.querySelector('[data-rewards-link]');
    await playTapRing(link, signal, { stationaryRelease: true, ringOnly: true });
    signal.throwIfAborted();
    await dismissChatToCatalog(page, layer, signal);
    await waitFor(1100, signal);
    await tap(layer.querySelector('[data-rx-get]'));
    signal.throwIfAborted();
    playExchangeHero(layer, heroPlayback.signal);
    await unfoldWidget(layer, signal);
    await waitFor(1350, signal);
    await tap(layer.querySelector('[data-rx-submit]'));
    signal.throwIfAborted();
    const result = layer.querySelector('.rx-result');
    layer.querySelector('.rx-form-mask').inert = true;
    result.hidden = false;
    const tick = result.querySelector('.rx-tick path');
    const length = tick.getTotalLength();
    tick.setAttribute('stroke-dasharray', String(length));
    await Promise.all([
      playSuccessConfetti(result.querySelector('.rx-success'), signal),
      animate(result, [{ opacity: 0 }, { opacity: 1 }], 600, signal, 'ease-in-out'),
      animate(result.querySelector('.rx-receipt'), [{ scale: .97 }, { scale: 1 }], 720, signal, 'cubic-bezier(.22,.65,.25,1)'),
      animate(tick, [{ strokeDashoffset: length }, { strokeDashoffset: 0 }], 620, signal, 'ease-in-out', 340)
        .then(() => waitFor(750, signal)),
    ]);
    heroPlayback.abort();
    await tap(result.querySelector('[data-rx-close]'));
    signal.throwIfAborted();
    displayAccount(page, afterExchange);
    const total = page.querySelector('.mmb-funds-total');
    // Let the reels settle on the dashboard while its survey timer is already running.
    void playBalance(total, afterExchange.kopecks, signal, 0, beforeExchange.kopecks).catch(error => {
      if (!signal.aborted) {
        displayAccount(page, afterExchange);
        console.error('Unable to animate the credited balance', error);
      }
    });
    await animate(layer, [{ opacity: 1 }, { opacity: 0 }], 400, signal);
    page.querySelector('.rewards-dashboard-content').inert = false;
  } catch (error) {
    if (!signal.aborted) {
      displayAccount(page, beforeExchange);
      setAnsweredChat(page);
    }
    throw error;
  } finally {
    heroPlayback.abort();
    layer.remove();
  }
}
