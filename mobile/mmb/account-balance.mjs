const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const integers = new Intl.NumberFormat('ru-RU', { useGrouping: 'always' });
const formatInteger = value => integers.format(value).replaceAll('\u00a0', ' ');

const openingKopecks = 157_088_095;
const openingPoints = 4_100;
const exchangePoints = 4_000;
const payrollRubles = 380_000;
const exchangeRubles = exchangePoints; // One point buys one ruble in this offer.
export const payrollAmount = formatInteger(payrollRubles);
export const exchangeAmount = formatInteger(exchangeRubles);

function account(kopecks, availablePoints) {
  return { kopecks, balanceText: rubles.format(kopecks / 100), pointsText: formatInteger(availablePoints) };
}

// Each checkpoint is deterministic when the presenter skips, goes back or starts over.
export const beforeExchange = account(openingKopecks, openingPoints);
export const afterExchange = account(openingKopecks + exchangeRubles * 100, openingPoints - exchangePoints);
export const afterTransfer = account(afterExchange.kopecks + payrollRubles * 100, openingPoints - exchangePoints);

export function displayAccount(page, snapshot) {
  page.querySelector('.mmb-score b').textContent = snapshot.pointsText;
  const heading = page.querySelector('.mmb-funds-total');
  heading.textContent = snapshot.balanceText;
  heading.setAttribute('aria-label', snapshot.balanceText);
}
