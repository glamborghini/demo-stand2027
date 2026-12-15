import { payrollAmount } from './account-balance.mjs';
import { revealChatReply } from '../chat-reply.mjs';
import { actions, dateMarker, element, icon, showThinking, tap, userMessage } from '../ksb/chat-shell.mjs';
import { motion } from './rewards-chat.mjs';
import { waitFor } from './scene-time.mjs';

export const payrollPrompt = 'Составьте план, чтобы выплатить зарплату вовремя';
const suggestions = ['Перевести деньги из другого банка', 'Воспользоваться овердрафтом', 'Оформить кредит'];

function plotImage(part) {
  const img = element('img', 'mmb-payroll-' + part);
  img.src = new URL('../media/mmb/payroll/' + part + '.svg', import.meta.url).href;
  img.alt = '';
  img.draggable = false;
  return img;
}

function forecast() {
  const chart = element('figure', 'mmb-payroll-chart');
  const title = element('figcaption', '', 'Прогноз остатка');
  const period = element('div', 'mmb-payroll-period', '16–22 декабря');
  const plot = element('div', 'mmb-payroll-plot');
  plot.setAttribute('aria-hidden', 'true');
  plot.append(element('i', 'mmb-payroll-negative'), plotImage('zero'), element('span', '', '0 ₽'),
    plotImage('forecast'), plotImage('actual'), plotImage('point'));
  const axis = element('div', 'mmb-payroll-axis');
  for (const day of ['ср', 'чт', 'пт', 'сб', 'вс', 'пн', 'вт']) axis.append(element('span', '', day));
  const result = element('div', 'mmb-payroll-result');
  result.append(element('span', '', 'Четверг, после зарплаты'), element('strong', '', '−' + payrollAmount + ' ₽'));
  const body = element('div', 'mmb-payroll-chart-body');
  body.append(period, plot, axis, result);
  chart.append(title, body);
  return chart;
}

function suggestionList() {
  const list = element('div', 'mmb-payroll-suggestions');
  for (const text of suggestions) {
    const row = element('div', 'ksb-chat-suggestion');
    row.append(icon('suggestion'), element('span', '', text));
    list.append(row);
  }
  return list;
}

// Reveal the original chart artwork in the web demo's order: actual, low point, forecast.
function animateForecast(chart, signal) {
  const find = name => chart.querySelector('.mmb-payroll-' + name);
  const draw = [{ clipPath: 'inset(-2% 102% -2% -2%)' }, { clipPath: 'inset(-2%)' }];
  const fade = [{ opacity: 0 }, { opacity: 1 }];
  return Promise.all([
    motion(find('actual'), draw, 1200, signal, 'cubic-bezier(.22,1,.36,1)', 800),
    motion(find('point'), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 400, signal, 'ease-out', 2000),
    motion(find('negative'), fade, 400, signal, 'ease-out', 2000),
    motion(find('result'), fade, 300, signal, 'ease-out', 2000),
    motion(find('axis').children[1], [{ color: '#85868c' }, { color: '#ec2d20' }], 350, signal, 'ease-out', 2000),
    motion(find('forecast'), draw, 1800, signal, 'cubic-bezier(.65,0,.35,1)', 2150),
  ]);
}

export function scrollToThreadEnd(feed, signal, duration = 800) {
  signal.throwIfAborted();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const from = feed.scrollTop;
  const start = performance.now();
  return new Promise((resolve, reject) => {
    let frame;
    function cancel() {
      cancelAnimationFrame(frame);
      reject(signal.reason);
    }
    function step(now) {
      const end = feed.scrollHeight - feed.clientHeight;
      const t = preference.matches || duration <= 0
        ? 1 : Math.min(1, (now - start) / duration);
      feed.scrollTop = from + (end - from) * (1 - Math.cos(Math.PI * t)) / 2;
      if (t < 1) frame = requestAnimationFrame(step);
      else {
        signal.removeEventListener('abort', cancel);
        resolve();
      }
    }
    signal.addEventListener('abort', cancel, { once: true });
    frame = requestAnimationFrame(step);
  });
}

export async function playPayrollPlan(chat, signal) {
  const feed = chat.querySelector('.mmb-assistant-thread');
  feed.classList.add('mmb-payroll-thread');
  // Scripted scrolling follows the changing heights of the conversation blocks.
  feed.style.overflowAnchor = 'none';
  const date = dateMarker();
  date.classList.add('mmb-payroll-date');
  const prompt = userMessage(payrollPrompt);
  feed.replaceChildren(date, prompt);
  feed.scrollTop = 0;
  await motion(prompt, [
    { opacity: 0, transform: 'translate(0.65em, 1.8em) scale(.94)' },
    { opacity: 1, transform: 'none' },
  ], 470, signal);
  const thinking = await showThinking(feed, 'Составляю план выплаты', 1500, signal);

  const answer = element('article', 'mmb-payroll-answer');
  const intro = element('p', '', `Завтра зарплата. На счёте не хватает ${payrollAmount.replace(' ', ' ')} ₽, а выплата маркетплейса ожидается в субботу. Есть план`);
  const chart = forecast();
  const advice = element('p', '', 'Закрыть разрыв можно тремя способами. Выгоднее всего — свои деньги из другого банка');
  const feedback = actions();
  const list = suggestionList();
  answer.append(intro, chart);
  thinking.replaceWith(answer);

  async function revealSuggestions() {
    await waitFor(1700, signal);
    answer.append(advice, feedback, list);
    await revealChatReply([advice, feedback, ...list.children], signal);
  }
  async function followForecast() {
    // Let the actual line reach the payroll date before following the forecast down the thread.
    await waitFor(2150, signal);
    await scrollToThreadEnd(feed, signal, 1900);
    await waitFor(1000, signal);
  }
  await Promise.all([
    revealChatReply([intro, chart], signal), animateForecast(chart, signal),
    revealSuggestions(), followForecast(),
  ]);
  await tap(list.firstElementChild, signal);
}
