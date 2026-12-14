import './scenario-date.mjs';
import { beforeExchange } from './account-balance.mjs';
import { createCompanyNav } from './accountant.mjs';
import { playBalance } from './character/player.min.mjs';

const artwork = new URL('../media/mmb/dashboard/', import.meta.url);
const sharedArtwork = new URL('../media/dashboard/', import.meta.url);

export function enterDashboard(page, signal, revealDuration = 0) {
  return playBalance(page.querySelector('.mmb-funds-total'), beforeExchange.kopecks, signal, revealDuration);
}

function image(name, className = '', base = artwork) {
  return `<img alt="" draggable="false" class="${className}" src="${new URL(name, base).href}">`;
}

// Slides are prepared off-DOM and can be reattached on Back.
class FoundationCard extends HTMLElement {
  #visibility;
  #overlays;

  connectedCallback() {
    const video = this.querySelector('video');
    video.muted = true;
    let inViewport = false;
    const syncPlayback = () => {
      if (inViewport && !this.closest('[inert]')) {
        video.autoplay = true;
        void video.play().catch(() => {
          // Native autoplay can retry when the browser permits playback.
        });
      } else {
        video.autoplay = false;
        video.pause();
      }
    };
    const visibility = this.#visibility = new IntersectionObserver(entries => {
      if (this.#visibility !== visibility) return;
      inViewport = entries.at(-1).isIntersecting;
      syncPlayback();
    });
    this.#overlays = new MutationObserver(syncPlayback);
    // An open chat or company sheet can cover a video that still intersects the viewport.
    for (const selector of ['.rewards-dashboard-content', '.rewards-dashboard-depth']) {
      this.#overlays.observe(this.closest(selector), { attributeFilter: ['inert'] });
    }
    visibility.observe(video);
  }

  disconnectedCallback() {
    this.#overlays.disconnect();
    this.#visibility.disconnect();
    this.#visibility = undefined;
    const video = this.querySelector('video');
    video.autoplay = false;
    video.pause();
  }
}
customElements.define('foundation-card', FoundationCard);

function task(title, file, base = sharedArtwork) {
  return `<li>${image(file, 'mmb-task-art', base)}
    <div><span class="db-body">${title}</span>
      <div class="mmb-task-meta"><span>+500</span>${image('task-point.svg', '', sharedArtwork)}<span>· 1 мин</span></div>
    </div></li>`;
}

function recommendation(title, points, art) {
  return `<li>${image(art)}<b>${points}${image('task-point.svg', '', sharedArtwork)}</b><span>${title}</span></li>`;
}

export function createDashboard(account = beforeExchange) {
  const page = document.createElement('div');
  page.className = 'mmb-dashboard';
  // The catalog shares the depth animation but stays accessible above the inert dashboard.
  const depth = document.createElement('div');
  depth.className = 'mmb-dashboard rewards-dashboard-depth';
  const surface = document.createElement('section');
  surface.className = 'mmb-dashboard rewards-dashboard-content';
  surface.setAttribute('aria-label', 'Главная — Предприниматель');
  const viewport = document.createElement('div');
  viewport.dataset.dashboardScroll = '';
  viewport.innerHTML = `
    <div class="mmb-dashboard-content">
      <header class="mmb-funds">
        <div class="mmb-account-line">
          <div class="mmb-card-pair">${image('black-card.webp')}${image('red-card.webp')}</div>
          <div class="mmb-score"><b>${account.pointsText}</b>${image('points.svg', '', sharedArtwork)}</div>
          <span class="db-body db-secondary">4 счёта</span>
        </div>
        <h1 class="mmb-funds-total" aria-label="${account.balanceText}">${account.balanceText}</h1>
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
        <div class="mmb-foundation"><foundation-card class="mmb-foundation-card">
          <span class="mmb-foundation-media" aria-hidden="true">
            ${image('business-foundation.webp')}
            <video class="mmb-foundation-portrait" muted playsinline loop disablepictureinpicture preload="none"
              poster="${artwork}business-foundation.webp">
              <source src="${artwork}business-foundation.webm" type='video/webm; codecs="vp9"'>
              <source src="${artwork}business-foundation.mp4" type="video/mp4">
            </video>
          </span>
          <h2 class="db-title">Фонд немалого<br>бизнеса</h2><p>Поддержка бизнеса<br>по всей стране</p>
        </foundation-card></div>
        <div class="mmb-guarantee"><div class="mmb-guarantee-art">${image('guarantee.webp')}</div>
          <h2 class="db-title">До 300 000 000 ₽</h2><p class="db-body">Онлайн-гарантия<br>до 10 лет</p>
        </div>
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
          <div class="mmb-loan-item"><i>${image('tax.svg')}</i><b>3</b><div><em>Завтра платёж</em><strong>Кредит</strong><small>от <scenario-date kind="loan-issued"></scenario-date></small></div></div>
          <div><strong>Подписать<br>и отправить</strong><small>Платежи</small><b>2</b></div>
          <div><strong>В работе<br>у банка</strong><small>Платежи</small><b>4</b></div>
          <div><strong>Черновики</strong><small>Платежи, заявки</small><b>2</b></div>
          <div><strong>Отклонённые</strong><small>Реестры, платежи, заявки</small><b>2</b></div>
        </div>
      </section>
      <div class="mmb-insights">
        <section class="mmb-accounting">
          <h2>Бухгалтерия${image('chevron.svg', '', sharedArtwork)}</h2>
          <p class="db-caption db-secondary">К оплате</p><strong class="mmb-insight-amount">58 305,00 ₽</strong>
          <div class="mmb-tax-meter"></div>
          <div class="mmb-tax-row"><span>Налог УСН</span><span class="db-secondary">до <scenario-date kind="tax-due"></scenario-date></span><strong>45 610,00 ₽</strong></div>
          <div class="mmb-tax-row"><span>Страховой взнос</span><span class="db-secondary">до <scenario-date kind="contribution-due"></scenario-date></span><strong>12 695,00 ₽</strong></div>
        </section>
        <section class="mmb-orders">
          <div><h2>Доля онлайн-заказов</h2>
            <p><strong class="mmb-insight-amount">9%</strong><span class="db-caption">у вас</span></p><div class="mmb-orders-meter"></div>
            <p><strong class="mmb-insight-amount">27%</strong><span class="db-caption">в среднем по отрасли</span></p><div class="mmb-orders-meter industry"></div>
          </div>
          <footer><span class="db-caption">Есть потенциал роста. Посмотрите, как увеличить долю онлайн-заказов до 27%</span>${image('chevron.svg', '', sharedArtwork)}</footer>
        </section>
        <section class="mmb-recommend">
          <h2>Платим за рекомендации${image('chevron.svg', '', sharedArtwork)}</h2>
          <ul>
            ${recommendation('Регистрация бизнеса', '4 000', 'refer-business.webp')}
            ${recommendation('Расчётный счёт', '1 500', 'refer-account.webp')}
            ${recommendation('Alfa Only', '7 000', 'refer-only.webp')}
            ${recommendation('Интернет-эквайринг', '3 000', 'refer-acquiring.webp')}
            ${recommendation('Карта для бизнеса', '1 500', 'refer-card.webp')}
          </ul>
        </section>
      </div>
    </div>`;
  viewport.prepend(createCompanyNav(viewport, 'Предприниматель'));
  surface.append(viewport);
  surface.insertAdjacentHTML('beforeend', image('assistant.svg', 'mmb-assistant'));
  depth.append(surface);
  page.append(depth);
  return page;
}
