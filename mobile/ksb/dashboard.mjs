import { createAccountant, createCompanyNav } from '../mmb/accountant.mjs';
import { playRoleTransition, warmRoleTransition } from '../mmb/role-transition.mjs';
import { playBalance } from '../mmb/character/player.min.mjs';
import { formatBalance, openingCompanies } from './accounts.mjs';

const media = new URL('../media/ksb/dashboard/', import.meta.url);
const bankArt = new URL('../media/ksb/multibank/', import.meta.url);
const shared = new URL('../media/dashboard/', import.meta.url);
const accountant = new URL('../media/mmb/accountant/', import.meta.url);
const owner = new URL('../media/mmb/dashboard/', import.meta.url);
const image = (name, base = media) => `<img alt="" draggable="false" src="${new URL(name, base)}">`;

function wrapDashboard(page) {
  const surface = document.createElement('div');
  surface.dataset.ksbSurface = '';
  surface.dataset.ksbDepth = '';
  surface.append(...page.childNodes);
  page.append(surface);
  return surface;
}

function applyCompanyNav(nav, boss) {
  const avatar = nav.querySelector('.company-avatars');
  avatar.innerHTML = image(boss ? 'boss-portrait.webp' : 'company-avatar.webp');
  if (boss) avatar.insertAdjacentHTML('beforeend', '<i class="ksb-profile-orb"></i>');
  const [title, subtitle] = nav.querySelectorAll('.company-tab span');
  title.textContent = 'Филиалы северо-запад';
  subtitle.textContent = boss ? 'Высоцкая Анна Ивановна' : 'Финансовый эксперт';
}

function heading(text, arrow = true) {
  return `<div class="accounts-tasks-heading"><h2>${text}</h2>${arrow ? image('chevron.svg', shared) : ''}</div>`;
}

function statusBar() {
  return `<div class="ksb-status" aria-hidden="true"><b><scenario-date kind="clock"></scenario-date></b><i></i><div>${['signal','wifi','battery'].map(file => image(file + '.svg')).join('')}</div></div>`;
}

function bossContent() {
  const stories = [
    ['story-business', 'Как получить деньги на бизнес'], ['story-april', 'Аналитика расходов в апреле'],
    ['story-summit', ''], ['story-rate', 'Изменение ключевой ставки'],
  ];
  const actions = [
    ['payments','Платежи<br>и операции'], ['products','Мои<br>продукты'],
    ['statement','Скачать<br>выписку'], ['more','Больше<br>действий'],
  ];
  return `<div class="ksb-stories">${stories.map(([art, title]) =>
    `<article>${image(art + '.webp')}<span>${title}</span></article>`).join('')}</div>
    <div class="ksb-balance"><div>Остаток на 8 рублёвых счетах <i>${image('vtb-badge.svg', bankArt)}${image('alfa-badge.svg', bankArt)}</i></div>
      <strong data-boss-total>49 870 321,50 ₽</strong><span aria-hidden="true"><i></i><i></i><i></i></span></div>
    <div class="ksb-actions">${actions.map(([art, text]) => `<div><i>${image(art+'.svg')}</i><span>${text}</span></div>`).join('')}</div>
    <div class="ksb-offers"><article><strong>Аккредитив</strong><small>Безопасные расчёты<br>по крупным сделкам</small>${image('letter-credit.webp')}</article>
      <article><strong>Банковская гарантия</strong><small>Гарантия без залога<br>до 10 лет</small>${image('bank-guarantee.webp')}</article></div>
    ${heading('5 дел в работе')}
    <div class="ksb-work"><article><i>${image('add-user.svg')}</i><span>Подключить<br>сотрудника</span></article><div>
      <article><span>Подписать<br>и отправить</span><b>3</b><small>Сделки, ведомость</small></article>
      <article><span>Принять<br>предложение</span><b>1</b><small>Инкассация</small></article></div>
      <article><i>${image('clock.svg')}</i><span>В работе<br>у банка</span><small>Сделки</small></article></div>
    ${heading('Показатели надёжности', false)}
    <div class="ksb-risk"><div>${image('risk-arc.svg')}<section>${image('risk-cup.svg')}<strong>Низкий риск</strong>
      <span>Действия компании не нарушают требования 115-ФЗ</span></section></div><b>Подробнее</b></div>`;
}

function prepareRoleMenu(page) {
  const overlay = warmRoleTransition(page);
  // The KSB exports already include the Figma portrait mask.
  for (const portrait of overlay.querySelectorAll('.mmb-role-portrait')) portrait.classList.add('ksb-role-portrait');
  const chip = overlay.querySelector('.mmb-current-role');
  chip.querySelector('img').src = new URL('boss-role.png', media);
  chip.querySelector('.menu-body').textContent = 'Альфа-Босс';
  const options = overlay.querySelector('.mmb-role-options');
  const [expert, boss] = options.children;
  options.prepend(boss);
  for (const [row, id, label, detail] of [[boss,'boss','Альфа-Босс','Для руководителя'],[expert,'expert','Финансовый эксперт','Для финансиста']]) {
    row.dataset.card = id;
    row.querySelector('.mmb-role-portrait').src = new URL(id + '-role.png', media);
    row.querySelector('.menu-body').textContent = label;
    row.querySelector('.mmb-role-description').textContent = detail;
  }
  const logos = ['pulkovo.webp', 'medvedkovo.webp', 'butovo.webp'];
  for (const [i, row] of [...overlay.querySelectorAll('.mmb-company-entry')].entries()) {
    row.querySelector('.menu-body').textContent = ['Центрсвет Пулково','Центрсвет Медведково','Центрсвет Бутово'][i];
    row.querySelector('.mmb-company-logo').innerHTML = image(logos[i]);
    row.querySelector('.menu-icon')?.remove();
  }
  const all = overlay.querySelector('.mmb-company-all');
  all.querySelector('span').textContent = 'Все 4';
  all.insertAdjacentHTML('beforebegin', `<div class="mmb-companies-label"><span class="menu-body menu-secondary">Группы</span></div>
    <div class="mmb-company-entry"><span class="mmb-company-logo">${image('company-avatar.webp')}</span>
    <span class="menu-body">Филиалы северо-запад</span><b>✓</b></div>`);
}

export function createBossDashboard() {
  const page = document.createElement('section');
  page.className = 'ksb-dashboard ksb-boss';
  page.setAttribute('aria-label', 'Альфа-Босс');
  page.innerHTML = `<div data-dashboard-scroll><div class="ksb-boss-content">${bossContent()}</div></div>`;
  const viewport = page.firstElementChild;
  const nav = createCompanyNav(viewport, 'Альфа-Босс');
  applyCompanyNav(nav, true);
  viewport.prepend(nav);
  prepareRoleMenu(page);
  wrapDashboard(page);
  return page;
}

export function enterBoss(page, signal) {
  return playBalance(page.querySelector('[data-boss-total]'), 4987032150, signal);
}
export function enterExpert(page, signal, revealDuration = 0) {
  return playBalance(page.querySelector('.accounts-total'), openingCompanies[0].balance, signal, revealDuration);
}
export function switchToExpert(page, signal) {
  return playRoleTransition(page, signal, { destination: '[data-card="expert"]', amountSelector: '.accounts-total', enter: enterExpert });
}

function updateExpertServices(page) {
  const actions = page.querySelector('.accounts-actions');
  const [person, statement, company, personTransfer, qr] = actions.children;
  person.remove();
  personTransfer.remove();
  actions.append(statement, qr, company);
  actions.insertAdjacentHTML('beforeend', `<li><div class="accounts-action-icon">${image('settings.svg', accountant)}</div><span class="accounts-action-label">Настроить</span></li>`);
  const promos = [
    ['promo-payroll', 'Зарплатный проект — Новые условия онлайн-инкассации'],
    ['promo-acquiring', 'Снижаем ставку по торговому эквайрингу'],
    ['promo-plan', 'Вам — индивидуальный тариф'],
  ];
  for (const [index, cell] of [...page.querySelectorAll('.accounts-promos li')].entries()) {
    cell.querySelector('.accounts-promo-art').src = new URL(promos[index][0] + '.webp', media);
    cell.querySelector('.accounts-promo-copy strong').textContent = promos[index][1];
    cell.querySelector('.accounts-promo-copy span').remove();
  }
  const taskArt = ['tariff', 'payment', 'user', 'deposit', 'risk', 'additional'];
  for (const [index, icon] of [...page.querySelectorAll('.accounts-tasks li > img')].entries()) {
    icon.src = new URL('task-' + taskArt[index] + '.webp', media);
  }
  const work = page.querySelector('.accountant-work');
  work.querySelector('.accountant-tariff small').textContent = 'Счёт ··5250';
  const jobs = work.querySelectorAll('li');
  jobs[0].querySelector('small').textContent = 'Платежи и ещё 2';
  jobs[0].querySelector('b').textContent = '8';
  const partners = page.querySelector('.accountant-partners');
  partners.prepend(partners.lastElementChild);
  const analytics = page.querySelector('.accountant-analytics');
  const rewards = [
    ['reward-refer.webp','За ваши рекомендации'], ['reward-account.webp','За открытие счёта'], ['reward-game.webp','В игре Акула бизнеса'],
  ];
  analytics.previousElementSibling.insertAdjacentHTML('beforebegin', heading('Баллы вам и друзьям') +
    `<div class="ksb-rewards">${rewards.map(([file, label]) => `<article><span>${label}</span>${image(file)}${file === 'reward-account.webp' ? `<b>4000 ${image('points.svg', shared)}</b>` : ''}</article>`).join('')}</div>`);
  analytics.querySelector('.accountant-chart b').textContent = '40 503';
  analytics.querySelector('.accountant-totals').innerHTML = '<strong>10 158 970,22 ₽</strong><strong>572 309,13 ₽</strong>';
  analytics.insertAdjacentHTML('afterend', heading('Для вашей отрасли') + `<div class="ksb-industry">
    <div class="ksb-logistics"><span class="accounts-text">Расходы на логистику</span>
      <div class="ksb-logistics-values">
        <div><strong>3,81 <span>млн ₽</span></strong><small>У вас</small></div>
        <div><strong>2,25 <span>млн ₽</span></strong><small>В отрасли</small></div>
      </div>
      <figure>${image('industry-reference.svg')}${image('industry-line.svg')}</figure>
    </div>
    <footer>Как экономить до 20% в месяц на доставке ${image('chevron.svg', shared)}</footer></div>`);
}

function showCompanyGroups(page) {
  page.querySelector('.accounts-balance').remove();
  const rows = page.querySelector('.accounts-rows');
  rows.dataset.ksbAccounts = '';
  const [sample, credit] = rows.children;
  const portraits = ['butovo.webp', 'pulkovo.webp', 'medvedkovo.webp'];
  const groups = openingCompanies.slice(0, portraits.length).map((company, index) => {
    const row = sample.cloneNode(true);
    row.dataset.ksbGroup = '';
    const icon = row.querySelector('.accounts-currency');
    icon.className = 'ksb-company-icon';
    icon.innerHTML = image(portraits[index]);
    icon.firstElementChild.alt = company.name;
    const amount = row.querySelector('.accounts-amount');
    const [major, minor] = formatBalance(company.balance).split(',');
    amount.innerHTML = `<strong>${major}</strong>,${minor}`;
    if (index === 0) amount.classList.add('accounts-total');
    row.querySelector('.accounts-text').textContent = `${company.count} счёт в ${company.bankCount} банке`;
    row.lastElementChild.remove();
    row.insertAdjacentHTML('beforeend', `<div class="ksb-card-stack" aria-hidden="true">${image('card-black.svg', shared)}</div>`);
    return row;
  });
  sample.replaceWith(...groups);
  credit.dataset.ksbCredit = '';
  credit.querySelector('.accounts-amount').innerHTML = '<strong>10 000 000</strong>,00 ₽';
}

export function createExpertDashboard() {
  const page = createAccountant();
  page.classList.add('ksb-dashboard', 'ksb-expert');
  page.setAttribute('aria-label', 'Главная — Финансовый эксперт');
  applyCompanyNav(page.querySelector('.company-nav'), false);
  showCompanyGroups(page);
  updateExpertServices(page);
  const surface = wrapDashboard(page);
  surface.insertAdjacentHTML('beforeend', statusBar());
  surface.insertAdjacentHTML('beforeend', `<div class="ksb-assistant" data-ksb-assistant aria-label="Альфа-Интеллект" hidden>${image('assistant.svg',owner)}</div>`);
  return page;
}
