import { playTapRing } from './login.mjs';
import { afterExchange } from './account-balance.mjs';
import { createDashboard } from './dashboard.mjs';
import { motion } from './rewards-chat.mjs';
import { waitFor } from './scene-time.mjs';
import { createOperationsFeed } from './operations-feed.mjs';
import { createCard, showCard } from './lapas-card.mjs';
import { closeSurvey } from './voc.mjs';

const art = new URL('../media/mmb/operations/', import.meta.url);
const prepared = new WeakMap();

function createTabs() {
  const tabs = document.createElement('nav');
  tabs.className = 'operations-tabs';
  tabs.innerHTML = `<div class="operations-lens"></div>
    <div class="operations-tab" aria-current="page">
      <img src="${art}home.svg" alt=""><i class="operations-selected"></i>
      <span>Главный</span>
    </div>
    <div class="operations-tab">
      <img class="operations-clock" src="${art}history.svg" alt="">
      <img class="operations-selected" src="${art}history-active.svg" alt="">
      <span>Операции</span>
    </div>
    <div class="operations-tab"><i class="operations-payments"></i><span>Платежи</span></div>
    <div class="operations-tab"><i class="operations-services"></i><span>Сервисы</span></div>`;
  return tabs;
}

export function warmOperations(page) {
  if (!prepared.has(page)) {
    const scene = { tabs: createTabs(), feed: createOperationsFeed(), card: createCard() };
    prepared.set(page, scene);
    for (const layer of Object.values(scene)) {
      for (const img of layer.querySelectorAll('img[src]')) void img.decode().catch(() => {});
    }
    void document.fonts.load('700 30px "Operations Styrene"').catch(() => {});
  }
  return prepared.get(page);
}

async function switchTab(tabs, feed, signal) {
  const [home, history] = tabs.querySelectorAll('.operations-tab');
  await playTapRing(history, signal, { ringOnly: true });
  signal.throwIfAborted();
  tabs.before(feed);
  home.removeAttribute('aria-current');
  history.setAttribute('aria-current', 'page');
  tabs.classList.add('operations-active');

  // Stretch the lens in transit, then settle it over the second tab.
  const duration = 560;
  const normal = 'rgb(3 3 6 / 88%)';
  const accent = '#ef3124';
  await Promise.all([
    motion(tabs.parentElement.querySelector('[data-dashboard-scroll]'), [
      { opacity: 1 }, { opacity: 0, offset: .36 }, { opacity: 0 },
    ], duration, signal, 'linear'),
    motion(tabs.querySelector('.operations-lens'), [
      { transform: 'translateX(0)', easing: 'ease-in' },
      { transform: 'translateX(31em) scale(1.34,1.08)', offset: .31, easing: 'cubic-bezier(.15,.55,.3,1)',
        backgroundColor: 'rgb(255 255 255 / 54%)', boxShadow: 'inset 0 0 0 1.5em white, 0 4em 12em #0002' },
      { transform: 'translateX(86em) scale(.98,1.03)', offset: .69, easing: 'ease-out' },
      { transform: 'translateX(83.5em)' },
    ], duration, signal, 'linear'),
    motion(home, [{ color: accent }, { color: normal }], 200, signal, 'ease', 85),
    motion(history, [{ color: normal }, { color: accent }], 210, signal, 'ease', 115),
    motion(home.querySelector('.operations-selected'), [{ opacity: 1 }, { opacity: 0 }], 180, signal, 'ease', 85),
    motion(history.querySelector('.operations-selected'), [{ opacity: 0 }, { opacity: 1 }], 180, signal, 'ease', 115),
    motion(feed, [{ opacity: 0 }, { opacity: 1 }], duration * .6, signal, 'cubic-bezier(.32,.08,.28,1)'),
    motion(feed, [{ transform: 'translateX(16%)' }, { transform: 'translateX(0)' }],
      duration, signal, 'cubic-bezier(.22,.74,.22,1)'),
  ]);
}

function attachTabs(page) {
  const { tabs } = warmOperations(page);
  page.querySelector('.mmb-assistant').before(tabs);
  return tabs;
}

export function createOperationsDashboard() {
  const page = createDashboard(afterExchange);
  attachTabs(page);
  return page;
}

export async function revealOperationsTabs(page, signal) {
  await closeSurvey(page, signal);
  signal.throwIfAborted();
  await motion(attachTabs(page), [
    { opacity: 0, filter: 'blur(8em)' },
    { opacity: 1, filter: 'blur(0)' },
  ], 500, signal, 'cubic-bezier(.33,1,.67,1)');
}

export async function prepareOperations(page, signal) {
  signal.throwIfAborted();
  const scene = warmOperations(page);
  const images = [...scene.feed.querySelectorAll('.operations-lapas-logo img')];
  if (scene.logoRetry) {
    for (const img of images) {
      if (img.complete && img.naturalWidth) continue;
      const url = new URL(img.src);
      url.searchParams.set('retry', scene.logoRetry);
      img.src = url.href;
    }
  }
  const waiting = new AbortController();
  const stop = () => waiting.abort(signal.reason);
  signal.addEventListener('abort', stop, { once: true });
  try {
    await Promise.race([
      Promise.all(images.map(img => img.decode())),
      waitFor(30_000, waiting.signal).then(() => { throw new Error('Logo preparation timed out'); }),
    ]);
  } catch (error) {
    if (!signal.aborted) scene.logoRetry = (scene.logoRetry ?? 0) + 1;
    throw error;
  } finally {
    waiting.abort();
    signal.removeEventListener('abort', stop);
  }
}

export async function playOperations(page, signal) {
  const { feed, tabs, card } = warmOperations(page);
  await switchTab(tabs, feed, signal);
  await waitFor(500, signal);
  const logo = feed.querySelector('.operations-lapas-logo');
  await playTapRing(logo, signal, { fitToTarget: true, ringOnly: true });
  await showCard(page, card, logo, signal);
  tabs.remove();
  feed.remove();
  prepared.delete(page);
}
