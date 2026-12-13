export const balanceKopecks = 157_088_095;
export const balanceText = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB',
}).format(balanceKopecks / 100);
