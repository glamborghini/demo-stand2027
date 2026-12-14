const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const points = new Intl.NumberFormat('ru-RU', { useGrouping: 'always' });
const formatPoints = value => points.format(value).replaceAll('\u00a0', ' ');

const openingKopecks = 157_088_095;
const openingPoints = 12_000;
const exchangePoints = 4_000;
const exchangeRubles = exchangePoints; // One point buys one ruble in this offer.
export const exchangeAmount = formatPoints(exchangeRubles);

function account(kopecks, availablePoints) {
  return { kopecks, balanceText: rubles.format(kopecks / 100), pointsText: formatPoints(availablePoints) };
}

// Each checkpoint is deterministic when the presenter skips, goes back or starts over.
export const beforeExchange = account(openingKopecks, openingPoints);
export const afterExchange = account(openingKopecks + exchangeRubles * 100, openingPoints - exchangePoints);

export function displayAccount(page, snapshot) {
  page.querySelector('.mmb-score b').textContent = snapshot.pointsText;
  const heading = page.querySelector('.mmb-funds-total');
  heading.textContent = snapshot.balanceText;
  heading.setAttribute('aria-label', snapshot.balanceText);
}
