const artwork = new URL('../media/mmb/operations/feed/', import.meta.url);

function image(file) {
  return `<img alt="" draggable="false" src="${new URL(file, artwork).href}">`;
}

function transaction(logo, name, amount, description, status) {
  const icon = logo === 'lapas'
    ? `<div class="operations-lapas-logo">${image('lapas-ring.svg')}${image('lapas.png')}</div>`
    : image(logo + '.png');
  return `<article class="operations-row${status === 'Исполнено' ? ' executed' : ''}">
    ${icon}
    <div class="operations-details">
      <p class="operations-amount"><strong>${amount}</strong>,00 ₽</p>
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
        <h2 class="db-title">Сегодня, 5 января</h2>
        ${transaction('flowers', flowers, '–2 550', 'Комиссия за обслуживание карты 428...', 'На подпись')}
        ${transaction('lapas', 'ООО «LAPA’S»', '–1 234 567', 'Оплата услуг по договору  №12-09-202...', 'Исполнено')}
        ${transaction('flowers', flowers, '+4 491 180', arrangement, 'Исполнено')}
        <h2 class="db-title">30 декабря</h2>
        ${transaction('berthold', 'ООО «Бертгольд»', '–200 500', arrangement, 'К отправке')}
      </div>
    </div>`;
  return feed;
}
