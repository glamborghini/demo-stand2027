import './scenario-date.mjs';
import { beforeExchange } from './account-balance.mjs';
import { playBalance } from './character/player.min.mjs';

const artwork = new URL('../media/mmb/accountant/', import.meta.url);
const dashboardArt = new URL('../media/dashboard/', import.meta.url);
const taskArt = new URL('../media/mmb/dashboard/', import.meta.url);
const image = (name, base = artwork) => `<img alt="" draggable="false" src="${new URL(name, base).href}">`;

export function createCompanyNav(viewport, role) {
  const nav = document.createElement('header');
  nav.className = 'company-nav';
  nav.innerHTML = `<div class="company-avatars"></div>
    <div class="company-tab" data-company-tab><span></span><span></span></div>
    <div class="company-notifications" aria-label="Уведомления">${image('bell.svg', dashboardArt)}</div>`;
  const rolePortrait = role === 'Предприниматель' ? 'entrepreneur.png' : 'accountant.png';
  for (const file of ['../roles/' + rolePortrait, 'company.webp']) {
    const portrait = document.createElement('img');
    portrait.alt = '';
    portrait.src = new URL(file, artwork).href;
    nav.firstElementChild.append(portrait);
  }
  const [name, subtitle] = nav.querySelectorAll('.company-tab span');
  name.textContent = 'ООО «Умные и свободные»';
  subtitle.textContent = 'Высоцкая Анна Ивановна';
  // CompanyHub's header follows travel since the last frame. Reversing the
  // scroll expands it even when the dashboard is still well below the top.
  let previousOffset = 0;
  let collapse = 0;
  viewport.addEventListener('scroll', () => {
    const offset = viewport.scrollTop;
    const distance = 80 * viewport.clientWidth / 440;
    const next = offset > 0 && distance > 0
      ? Math.min(1, Math.max(0, collapse + (offset - previousOffset) / distance))
      : 0;
    previousOffset = offset;
    if (collapse !== next) {
      collapse = next;
      nav.style.setProperty('--nav-collapse', String(collapse));
    }
  }, { passive: true });
  return nav;
}

function heading(title) {
  return `<div class="accounts-tasks-heading"><h2>${title}</h2><img class="accounts-icon" alt="" src="${new URL('chevron.svg', dashboardArt).href}"></div>`;
}

function workItem(title, subtitle, count) {
  return `<li><div><strong>${title}</strong><b>${count}</b></div><small>${subtitle}</small></li>`;
}

function workCards() {
  return `<div class="accountant-work">
    <div class="accountant-tariff"><div><i>${image('work-tile.svg')}${image('work-controls.svg')}</i>
      <div><mark>Завтра</mark><strong>Платёж по тарифу</strong><small>Счёт ··0012</small></div></div></div>
    <ul>${workItem('Подписать<br>и отправить', 'Ведомости', 6)}${workItem('В работе<br>у банка', 'Платежи и ещё 2', 5)}</ul>
    <ul>${workItem('Отклонённые', 'Реестры, платежи, заявки', 2)}${workItem('Черновики', 'Платежи, заявки', 2)}</ul>
  </div>`;
}

function products() {
  return `${heading('Мои продукты')}<div class="accountant-products">
    <div><strong>115-ФЗ</strong><small>Низкий риск блокировки</small><div class="accountant-risk" aria-hidden="true">${'<i></i>'.repeat(12)}</div></div>
    <div><strong>5 переводов <span>из 8</span></strong><small>Юрлицам без комиссии</small><div class="accountant-transfers" aria-hidden="true">${image('transfer-active.svg').repeat(5)}${image('transfer-unused.svg').repeat(3)}</div></div>
  </div>`;
}

function partners() {
  const names = ['АвтоГарант', 'Интерьер Решения', 'Арт-Флора', 'Инспекция ФНС России…', 'Koven Home'];
  return `${heading('Контрагенты')}<ul class="accountant-partners">${names.map((name, i) =>
    `<li><div>${image(`partner-${i + 1}.${i === 3 ? 'svg' : 'webp'}`)}${i === 3 ? image('eagle.svg') : ''}</div><span>${name}</span></li>`
  ).join('')}</ul>`;
}

function analytics() {
  return `${heading('Финансовая аналитика')}<div class="accountant-analytics">
    <div><span class="accounts-text">Доходы и списания за <scenario-date kind="previous-month"></scenario-date></span>
      <div class="accountant-totals"><strong>158 970,22 ₽</strong><strong>72 309,13 ₽</strong></div>
      <div class="accountant-meter" aria-hidden="true">${'<i></i>'.repeat(20)}</div></div>
    <div><strong>Комиссии за <scenario-date kind="previous-month"></scenario-date></strong><div class="accountant-chart">${image('fees-chart.svg')}<b>4 503</b></div></div>
  </div>`;
}

export function createAccountant() {
  // The account summary, payment actions and offers are shared with the KSB slide.
  const page = document.importNode(document.querySelector('#accounts-frame').content.firstElementChild, true);
  page.classList.add('accountant-dashboard');
  page.setAttribute('aria-label', 'Главная — Бухгалтер');
  const canvas = page.querySelector('.accounts-canvas');
  canvas.querySelector('.accounts-total').textContent = beforeExchange.balanceText;
  canvas.querySelector('.accounts-score strong').textContent = beforeExchange.pointsText;
  const viewport = document.createElement('div');
  viewport.dataset.dashboardScroll = '';
  page.append(viewport);
  viewport.append(canvas);
  canvas.querySelector('.accounts-nav').remove();
  viewport.prepend(createCompanyNav(viewport, 'Бухгалтер'));
  const tasks = canvas.querySelector('.accounts-tasks');
  for (const [title, file] of [['Индикатор риска', 'task-risk.webp'], ['Выберите дополнительный способ…', 'task-extra.webp']]) {
    const item = tasks.firstElementChild.cloneNode(true);
    item.querySelector('img').src = new URL(file, taskArt).href;
    item.querySelector('.accounts-text').textContent = title;
    tasks.append(item);
  }
  canvas.querySelector('.accounts-services').insertAdjacentHTML('beforeend', workCards() + products() + partners() + analytics());
  canvas.insertAdjacentHTML('beforeend', `<footer class="accountant-settings">${image('settings.svg')}<strong>Настроить главный экран</strong></footer>`);
  return page;
}

export function enterAccountantBalance(page, signal) {
  return playBalance(page.querySelector('.accounts-total'), beforeExchange.kopecks, signal);
}
