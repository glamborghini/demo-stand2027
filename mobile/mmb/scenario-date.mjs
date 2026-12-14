const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long' });
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
const fullDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const numericDate = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
const clock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const monthsIn = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне',
  'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];

export function formatScenarioDate(kind, now) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const dueMonth = day <= 28 ? month : month + 1;
  switch (kind) {
    case 'clock': return clock.format(now);
    case 'current-month-in': return monthsIn[month];
    case 'previous-month': return monthName.format(new Date(year, month - 1, 1));
    case 'loan-issued': return numericDate.format(new Date(year - 2, month, 3));
    case 'tax-due': return numericDate.format(new Date(year, dueMonth, 28));
    case 'contribution-due': return numericDate.format(new Date(year, dueMonth + 1, 3));
    case 'today': return shortDate.format(now);
    case 'prior-operations': {
      const earlier = new Date(year, month, day - 6);
      return (earlier.getFullYear() === year ? shortDate : fullDate).format(earlier);
    }
    default: throw new Error('Unknown scenario date: ' + kind);
  }
}

// Prepared and replayed pages can enter the DOM on a different day.
class ScenarioDate extends HTMLElement {
  #timer;

  connectedCallback() {
    this.#refresh();
  }

  #refresh() {
    const now = new Date();
    const kind = this.getAttribute('kind');
    this.textContent = formatScenarioDate(kind, now);
    const delay = kind === 'clock'
      ? 60_000 - (now.getSeconds() * 1_000 + now.getMilliseconds())
      : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now;
    this.#timer = setTimeout(() => this.#refresh(), delay);
  }

  disconnectedCallback() {
    clearTimeout(this.#timer);
  }
}
customElements.define('scenario-date', ScenarioDate);
