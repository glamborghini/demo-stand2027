import { playBalance } from './character/player.min.mjs';

const artwork = new URL('../media/mmb/dashboard/', import.meta.url);
const sharedArtwork = new URL('../media/dashboard/', import.meta.url);

const balanceKopecks = 57_088_095;
const balanceText = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB',
}).format(balanceKopecks / 100);

export function enterDashboard(page, signal) {
  return playBalance(page.querySelector('.mmb-funds-total'), balanceKopecks, signal);
}

function image(name, className = '', base = artwork) {
  return `<img alt="" draggable="false" class="${className}" src="${new URL(name, base).href}">`;
}

function task(title, file, base = sharedArtwork) {
  return `<li>${image(file, 'mmb-task-art', base)}
    <div><span class="db-body">${title}</span>
      <div class="mmb-task-meta"><span>+500</span>${image('task-point.svg', '', sharedArtwork)}<span>· 1 мин</span></div>
    </div></li>`;
}

export function createDashboard() {
  const page = document.createElement('section');
  page.className = 'mmb-dashboard';
  page.setAttribute('aria-label', 'Главная — Предприниматель');
  page.innerHTML = `
    <div class="mmb-dashboard-content">
      <header class="mmb-funds">
        <div class="mmb-account-line">
          <div class="mmb-card-pair">${image('black-card.webp')}${image('red-card.webp')}</div>
          <div class="mmb-score"><b>100</b>${image('points.svg', '', sharedArtwork)}</div>
          <span class="db-body db-secondary">2 счёта</span>
        </div>
        <h1 class="mmb-funds-total" aria-label="${balanceText}">${balanceText}</h1>
        <div class="mmb-credit">${image('credit-percent.svg')}<span class="db-body">Кредит наличными 5 000 000 ₽</span>${image('credit-close.svg')}</div>
      </header>
      <div class="mmb-pay-actions">
        <div>${image('plus.svg')}<span class="db-body">Пополнить</span></div>
        <div>${image('transfer.svg')}<span class="db-body">Перевести</span></div>
        <div class="mmb-sbp" aria-label="Система быстрых платежей">
          ${image('glow-green.svg')}${image('glow-blue.svg')}${image('glow-orange.svg')}${image('sbp.svg')}
        </div>
        <div aria-label="QR-код">${image('qr.svg')}</div>
      </div>
      <section class="mmb-limits" aria-label="Мои продукты">
        <div><h2 class="db-title">115-ФЗ</h2><p class="db-caption db-secondary">Низкий риск блокировки</p>
          <div class="mmb-risk-meter" aria-hidden="true">${'<i></i>'.repeat(12)}</div>
        </div>
        <div><h2 class="db-title">20 000 ₽ <span class="db-secondary">из 100 000 ₽</span></h2>
          <p class="db-caption db-secondary">Себе без комиссии</p><div class="mmb-transfer-meter"></div>
        </div>
      </section>
      <section class="mmb-offers" aria-label="Предложения">
        <div class="mmb-guarantee"><div class="mmb-guarantee-art">${image('guarantee.webp')}</div>
          <h2 class="db-title">До 300 000 000 ₽</h2><p class="db-body">Онлайн-гарантия<br>до 10+ лет</p>
        </div>
        <div class="mmb-discount"><h2 class="db-title">Скидка 33%</h2><p class="db-body">Активные расчёты<br>3 месяца — 2690 ₽</p></div>
      </section>
      <section class="mmb-shortcuts" aria-label="Быстрые действия">
        <div class="mmb-shortcut"><div class="mmb-shortcut-card"><i>${image('card-mark.svg')}</i><b>••0980</b></div>
          ${image('close-shortcut.svg', 'mmb-shortcut-close')}<div><span class="db-body db-secondary">25 000 ₽</span><strong>Перевод себе</strong></div>
        </div>
        <div class="mmb-shortcut">${image('invoice.webp', 'mmb-invoice')}${image('close-shortcut.svg', 'mmb-shortcut-close')}
          <div><span class="db-body db-secondary">320 000 ₽</span><strong>Создать счёт</strong></div>
        </div>
        <div class="mmb-quick-links"><div>${image('statement.svg')}<strong>Выписка</strong></div><div>${image('arrow.svg')}<strong>Все</strong></div></div>
      </section>
      <section class="mmb-tasks">
        <h2>Ваши дела${image('chevron.svg', '', sharedArtwork)}</h2>
        <ul>
          ${task('Изучить условия тарифа', 'task-tariff.webp')}
          ${task('Принять платёж онлайн', 'task-payment.webp')}
          ${task('Добавить нового пользователя', 'task-user.webp')}
          ${task('Пополнить счёт', 'task-deposit.webp')}
          ${task('Индикатор риска', 'task-risk.webp', artwork)}
          ${task('Выберите дополнительный способ…', 'task-extra.webp', artwork)}
        </ul>
        <div class="mmb-work-items">
          <div><i>${image('tax.svg')}</i><b>3</b></div>
          <div><strong>Подписать<br>и отправить</strong><small>Платежи</small><b>2</b></div>
          <div><strong>Черновики</strong><small>Платежи, заявки</small></div>
        </div>
      </section>
    </div>`;
  return page;
}
