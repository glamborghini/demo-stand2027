import './scenario-date.mjs';
import { exchangeAmount, payrollAmount } from './account-balance.mjs';

const artwork = new URL('../media/mmb/operations/feed/', import.meta.url);

function image(file) {
  return `<img alt="" draggable="false" src="${new URL(file, artwork).href}">`;
}

function transactionIcon(logo) {
  if (logo === 'vtb') return '<span class="operations-vtb" aria-hidden="true"></span>';
  if (logo === 'lapas') return `<div class="operations-lapas-logo">${image('lapas-ring.svg')}${image('lapas.png')}</div>`;
  return image(logo + '.png');
}

function transaction(logo, name, amount, description, status) {
  return `<article class="operations-row${status === 'Исполнено' ? ' executed' : ''}">
    ${transactionIcon(logo)}
    <div class="operations-details">
      <p class="operations-amount${amount.startsWith('+') ? ' incoming' : ''}"><strong>${amount}</strong>,00 ₽</p>
      <p>${name}</p>
      <p>${description}</p>
      <p class="operations-status">${status}</p>
    </div>
  </article>`;
}

export function createOperationsFeed() {
  const feed = document.createElement('section');
  feed.className = 'operations-feed';
  feed.setAttribute('aria-label', 'Лента операций');
  const flowers = 'ООО «Ландыш и партнеры»';
  const arrangement = 'Оплата услуг по подготовке флористических композиций';
  feed.innerHTML = `
    <div class="operations-feed-content">
      <header>${image('alfa.png')}<h1>Лента операций</h1></header>
      <div class="operations-statement">${image('statement.svg')}<span>Создать выписку</span></div>
      <div class="operations-history">
        <div class="operations-search"><span>Контрагент, ИНН, назначение</span>${image('search.svg')}</div>
        <div class="operations-filters">
          <div>${image('filter-bg.svg')}${image('filter.svg')}</div>
          <div><span>Входящие</span></div>
          <div><span>Исходящие</span></div>
          <div><span>Период</span>${image('chevron.svg')}</div>
          <div><span>Компания</span>${image('chevron.svg')}</div>
        </div>
        <h2 class="db-title">Сегодня, <scenario-date kind="today"></scenario-date></h2>
        ${transaction('vtb', 'Банк ВТБ', '+' + payrollAmount, 'Перевод между своими счетами', 'Исполнено')}
        ${transaction('alfa', 'Альфа-Банк', '+' + exchangeAmount, 'Рубли за баллы', 'Исполнено')}
        ${transaction('lapas', 'LAPA’S · ИП Царева Кристина Дмитриевна', '–1 234 567', 'Оплата товаров по договору', 'Исполнено')}
        ${transaction('flowers', flowers, '+1 491 180', arrangement, 'Исполнено')}
        <h2 class="db-title"><scenario-date kind="prior-operations"></scenario-date></h2>
        ${transaction('berthold', 'ООО «Бертгольд»', '–200 500', arrangement, 'К отправке')}
      </div>
    </div>`;
  return feed;
}
