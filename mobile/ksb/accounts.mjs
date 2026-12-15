// Available balances in kopecks, in the desktop scenario's order within each bank.
const accountsByBank = {
  alfa: [
    ['5250', 1_248_021_540], ['1376', 931_576_025],
    ['3815', 784_213_000], ['2418', 620_548_075],
  ],
  vtb: [
    ['7184', 666_500_000], ['9036', 556_000_000], ['3742', 270_000_000],
  ],
  sber: [
    ['8902', 170_000_000], ['1154', 148_000_000], ['8571', 164_000_000],
    ['6524', 136_538_880], ['6433', 210_000_000], ['2903', 511_890_430],
    ['7362', 128_000_000], ['4627', 436_725_000], ['4728', 115_000_000],
    ['0315', 295_431_860], ['8012', 68_000_000], ['6208', 158_626_220], ['2286', 76_000_000],
  ],
};

const banks = Object.entries(accountsByBank).map(([bank, entries]) =>
  entries.map(([digits, balance]) => ({ bank, digits, balance })));
export const balanceRows = [
  ...banks.flatMap(rows => rows.slice(0, 2)),
  ...banks.flatMap(rows => rows.slice(2)),
];
export const connectedBalance = balanceRows.reduce((total, row) => total + row.balance, 0);

const companyNames = ['ООО «АНАЛИТИК РЕСЕЧ ГРУП»', 'ООО «АУДИТОРСКИЕ РЕШЕНИЯ»',
  'ООО «ПРАВОВАЯ ПОДДЕРЖКА»', 'ООО «УЧЁТ И ОТЧЁТНОСТЬ»'];
export const openingCompanies = accountsByBank.alfa.map(([, balance], index) => ({
  name: companyNames[index], balance, count: 1, bankCount: 1,
}));

const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
export const formatBalance = kopecks => rubles.format(kopecks / 100);
