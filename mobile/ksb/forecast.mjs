import { motion } from '../mmb/rewards-chat.mjs';
import { waitFor } from '../mmb/scene-time.mjs';
import {
  actions, dateMarker, enterChat, enterFeed, fadeOut, mountChat, questionCard,
  replaceQuestion, showThinking, tap, userMessage,
} from './chat-shell.mjs';

const question = 'Как подготовиться к платежу по кредиту с учётом автопродления депозита?';
const suggestion = 'Напомни позднее, когда депозит вернётся';
const steps = [
  { prompt: 'Что нужно сделать после возврата депозита',
    options: ['Отложить 4,5 млн ₽ на кредит', 'Разместить 18,5 млн ₽', 'Оба действия'], pick: 0 },
  { prompt: 'Когда вам напомнить',
    options: ['Завтра', '28 ноября', 'В конце срока депозита'], pick: 2 },
  { prompt: 'Как вам напомнить',
    options: ['В этом чате', 'Пуш-уведомлением', 'По электронной почте'], pick: 0 },
];

const art = name => new URL('../media/ksb/forecast/' + name + '.svg', import.meta.url).href;
const sharedArt = name => new URL('../media/mmb/rewards-chat/' + name + '.svg', import.meta.url).href;

export function addNotice(page) {
  const notice = document.createElement('aside');
  notice.className = 'ksb-forecast-notice';
  notice.innerHTML = `<div class="ksb-forecast-avatar" aria-hidden="true">
      <img src="${art('character-gradient')}" alt=""><img src="${sharedArt('ai-character')}" alt="">
    </div><strong>Через три дня продлятся 23 млн ₽</strong>
    <p>Рассчитал, как сохранить деньги для погашения кредита</p>`;
  page.querySelector('[data-ksb-depth]').append(notice);
  return notice;
}

export async function showNotice(page, signal) {
  await motion(addNotice(page), [
    { opacity: 0, transform: 'translateY(16%) scale(.91)' },
    { opacity: 1, transform: 'none' },
  ], 520, signal);
}

function answer() {
  const reply = document.createElement('article');
  reply.className = 'ksb-forecast-answer';
  reply.innerHTML = `<div><h2>Сверил депозит с графиком платежей</h2>
      <p>Если ничего не менять, в пятницу, 27 ноября, снова разместятся все 23 млн ₽, а в понедельник, 30 ноября, на погашение кредита нужны 4,5 млн ₽.</p></div>
    <p>Я уже подготовил уведомление об отключении автопродления. Останется подписать его не позднее 26 ноября.</p>
    <div><p>Когда деньги вернутся, оставьте на счёте 4,5 млн ₽ на кредит. Остальные 18,5 млн ₽ можно снова разместить, если они не нужны на другие платежи.</p>
      <div class="ksb-forecast-suggestions">${[suggestion, 'Составь план размещения 18,5 млн ₽'].map(text =>
        `<div><img src="${sharedArt('arrow-right-desc')}" alt=""><span>${text}</span></div>`).join('')}</div></div>`;
  reply.querySelector('.ksb-forecast-suggestions').before(actions());
  return reply;
}

function mountThread(page) {
  const chat = mountChat(page, 'Альфа-Интеллект');
  chat.feed.classList.add('ksb-forecast-feed');
  chat.feed.append(dateMarker(), userMessage(question));
  return chat;
}

function reminderQuestion(index) {
  const { prompt, options } = steps[index];
  const card = questionCard({ step: index + 1, total: steps.length, prompt, options });
  card.classList.add('ksb-forecast-step');
  if (index === steps.length - 1) {
    const submit = document.createElement('div');
    submit.className = 'ksb-forecast-submit';
    submit.textContent = 'Создать напоминание';
    card.append(submit);
  }
  return card;
}

async function tapOption(card, index, signal) {
  const choice = card.querySelectorAll('[data-chat-option]')[steps[index].pick];
  await tap(choice, signal);
  choice.classList.add('ksb-forecast-picked');
}

function summaryMessage() {
  const bubble = userMessage('');
  const summary = document.createElement('dl');
  summary.className = 'ksb-forecast-summary';
  const labels = ['Что сделать', 'Когда', 'Как'];
  steps.forEach(({ options, pick }, index) => {
    const term = document.createElement('dt');
    term.textContent = labels[index];
    const value = document.createElement('dd');
    value.textContent = options[pick];
    summary.append(term, value);
  });
  bubble.append(summary);
  return bubble;
}

function reminderResult() {
  const result = document.createElement('article');
  result.className = 'ksb-forecast-result';
  result.setAttribute('aria-label', 'Напоминание создано');
  result.innerHTML = `<strong>Напоминание создано</strong>
    <div class="ksb-forecast-reminder"><span class="ksb-forecast-clock" aria-hidden="true"></span>
      <div><b>${steps[0].options[0]}</b><span>27 ноября · В этом чате</span></div>
      <span class="ksb-forecast-open">Открыть</span>
    </div>`;
  return result;
}

export function settleThread(page, state) {
  const { feed } = mountThread(page);
  const reply = answer();
  feed.append(reply);
  if (state === 'answer') return;
  reply.querySelector('.ksb-forecast-suggestions').remove();
  feed.append(userMessage(suggestion));
  if (state === 'confirm') {
    feed.append(reminderQuestion(steps.length - 1));
    return;
  }
  feed.append(summaryMessage(), reminderResult());
}

export async function openForecast(page, signal) {
  const notice = page.querySelector('.ksb-forecast-notice');
  await tap(notice, signal);
  const { feed } = mountThread(page);
  await enterChat(page, signal);
  notice.remove();
  const reply = answer();
  await enterFeed(feed, reply, signal, reply.children);
}

export async function chooseReminder(page, signal) {
  const feed = page.querySelector('.ksb-forecast-feed');
  const suggestions = feed.querySelector('.ksb-forecast-suggestions');
  await tap(suggestions.firstElementChild, signal);
  await fadeOut(suggestions, signal);
  await enterFeed(feed, userMessage(suggestion), signal);
  let card = reminderQuestion(0);
  await enterFeed(feed, card, signal);
  for (let index = 0; index < steps.length - 1; index++) {
    await waitFor(index === 0 ? 1400 : 1500, signal);
    await tapOption(card, index, signal);
    await waitFor(450, signal);
    const next = reminderQuestion(index + 1);
    await replaceQuestion(feed, card, next, index + 1, index + 2, steps.length, signal);
    card = next;
  }
}

export async function confirmReminder(page, signal) {
  const feed = page.querySelector('.ksb-forecast-feed');
  const card = feed.querySelector('.ksb-forecast-step');
  const submit = card.querySelector('.ksb-forecast-submit');
  await tapOption(card, steps.length - 1, signal);
  await Promise.all([
    motion(submit, [{ opacity: 0 }, { opacity: 1 }], 400, signal),
    waitFor(800, signal),
  ]);
  await tap(submit, signal);
  await fadeOut(card, signal);
  await enterFeed(feed, summaryMessage(), signal);
  await showThinking(feed, 'Создаю напоминание…', 2000, signal);
  await enterFeed(feed, reminderResult(), signal);
}
