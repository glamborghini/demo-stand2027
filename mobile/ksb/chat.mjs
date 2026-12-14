import { waitFor } from '../mmb/scene-time.mjs';
import {
  actions, dateMarker, dismissChat, element, enterChat, icon, mountChat, questionCard,
  enterFeed, fadeOut, replaceQuestion, showThinking, tap, typeText, userMessage,
} from './chat-shell.mjs';

const balancesRequest = 'Сколько денег на всех счетах?';
const statementRequest = 'Скачать выписку за месяц по всем счетам';
const depositRequest = 'Помоги сформировать выписку с операциями по депозитному счёту.';
const account = 'Депозитный счёт ••9090 — 405 550,25 ₽';
const depositSteps = [
  { prompt: 'Какой счёт проверить?', options: [account, 'Депозитный счёт ••4723 — 540 500,38 ₽'] },
  { prompt: 'Укажите период', options: ['Сегодня', 'Вчера', 'Этот месяц', 'Прошлый месяц', 'Этот год', 'Выбрать период'] },
  { prompt: 'Укажите формат', options: ['PDF', 'Excel', 'CSV', '1С'] },
];

function balancesAnswer() {
  const box = element('section', 'ksb-chat-answer');
  const title = element('strong', 'ksb-answer-title', 'На четырёх рублёвых счетах компании — 24 649 922,00 ₽');
  const table = element('table', 'ksb-balances');
  table.innerHTML = '<thead><tr><th>Счёт</th><th>Остаток</th></tr></thead><tbody></tbody>' +
    '<tfoot><tr><td>Итого</td><td>24 649 922,00 ₽</td></tr></tfoot>';
  const rows = [
    ['6550', '12 400 000,00'], ['6553', '7 150 000,00'],
    ['6322', '3 800 000,00'], ['4884', '1 299 922,00'],
  ];
  for (const [digits, balance] of rows) {
    const row = table.tBodies[0].insertRow();
    row.insertCell().textContent = 'Рублёвый счёт ••' + digits;
    row.insertCell().textContent = balance + ' ₽';
  }
  const footer = element('div', 'ksb-balances-footer');
  const suggestion = element('div', 'ksb-chat-suggestion');
  suggestion.append(icon('suggestion'), element('span', '', statementRequest));
  footer.append(actions(), suggestion);
  box.append(title, table, footer);
  return box;
}

function formatQuestion() {
  const box = element('section', 'ksb-chat-answer ksb-format-question');
  const prompt = element('p', '', 'Для формирования выписки понадобится уточнить несколько деталей. Выберите параметры далее');
  const title = element('strong', 'ksb-question-title', 'Остался только формат');
  const choices = element('div', 'ksb-chat-choices');
  for (const text of ['PDF', 'Excel', '1С']) choices.append(element('span', 'ksb-chat-chip', text));
  box.append(prompt, title, choices);
  return box;
}

function depositQuestion(index) {
  return questionCard({ step: index + 1, total: depositSteps.length, ...depositSteps[index] });
}

function getChat(page) {
  const sheet = page.querySelector('.ksb-chat-sheet');
  return {
    feed: sheet.querySelector('.ksb-chat-feed'),
    field: sheet.querySelector('.ksb-chat-field'),
    send: sheet.querySelector('.ksb-chat-send'),
  };
}

async function sendRequest(chat, text, signal, replyDelay, thinkingLabel) {
  await typeText(chat.field, text, signal);
  await waitFor(240, signal);
  await tap(chat.send, signal);
  chat.field.textContent = '';
  if (!chat.feed.firstElementChild) chat.feed.append(dateMarker());
  await Promise.all([
    enterFeed(chat.feed, userMessage(text), signal),
    thinkingLabel ? showThinking(chat.feed, thinkingLabel, replyDelay, signal) : waitFor(replyDelay, signal),
  ]);
}

export function restoreBalances(page, withFormat) {
  const { feed } = mountChat(page);
  feed.append(dateMarker(), userMessage(balancesRequest), balancesAnswer());
  if (withFormat) feed.append(userMessage(statementRequest), formatQuestion());
}

export async function openBalances(page, signal) {
  await tap(page.querySelector('[data-ksb-assistant]'), signal);
  const chat = mountChat(page);
  await enterChat(page, signal);
  await sendRequest(chat, balancesRequest, signal, 2000, 'Считаю остатки');
  const answer = balancesAnswer();
  await enterFeed(chat.feed, answer, signal, answer.children);
}

export async function requestStatement(page, signal) {
  const chat = getChat(page);
  await sendRequest(chat, statementRequest, signal, 750);
  const question = formatQuestion();
  await enterFeed(chat.feed, question, signal, question.children);
}

export async function finishStatement(page, signal) {
  const { feed } = getChat(page);
  const question = feed.querySelector('.ksb-format-question');
  await tap(question.querySelector('.ksb-chat-chip'), signal);
  await fadeOut(question, signal);
  await showThinking(feed, 'формирую выписку', 2000, signal);
  const answer = element('section', 'ksb-chat-answer');
  const copy = element('p', '', 'Выписка в PDF по всем счетам за период с 1 по 12 декабря 2026 года сформирована. Она доступна в разделе ');
  copy.append(element('span', 'ksb-chat-link', 'Готовые выписки'));
  answer.append(copy);
  await enterFeed(feed, answer, signal);
  await waitFor(1000, signal);
  await dismissChat(page, signal);
}

export function restoreDeposit(page) {
  const chat = mountChat(page);
  chat.field.dataset.placeholder = 'Введите свой вариант';
  chat.feed.append(dateMarker(), userMessage(depositRequest), depositQuestion(0));
}

export async function openDeposit(page, signal) {
  const survey = page.querySelector('.ksb-voc');
  await tap(survey.querySelector('.ksb-voc-action'), signal);
  await fadeOut(survey, signal);
  const chat = mountChat(page);
  chat.field.dataset.placeholder = 'Введите свой вариант';
  chat.feed.append(dateMarker(), userMessage(depositRequest));
  await enterChat(page, signal);
  const question = depositQuestion(0);
  await enterFeed(chat.feed, question, signal, question.children);
}

async function nextQuestion(feed, index, pick, signal) {
  const current = feed.querySelector('.ksb-chat-question');
  await tap(current.querySelectorAll('[data-chat-option]')[pick], signal);
  await replaceQuestion(feed, current, depositQuestion(index), index, index + 1, depositSteps.length, signal);
}

function depositResult() {
  const answer = element('div', 'ksb-chat-answer');
  const copy = element('p', '', 'Выписка в PDF по счёту Депозитный счёт ••9090 за 1–11 ноября готова.');
  copy.append(document.createElement('br'), 'Если появятся вопросы — обращайтесь в любое время!');
  const file = element('div', 'ksb-chat-file');
  const badge = element('i', '');
  badge.append(icon('pdf'));
  file.append(badge, element('span', '', 'Выписка за ноябрь.pdf'));
  answer.append(copy, file, actions());
  return answer;
}

export async function finishDeposit(page, signal) {
  const { feed, field } = getChat(page);
  await nextQuestion(feed, 1, 0, signal);
  await waitFor(2000, signal);
  await nextQuestion(feed, 2, 2, signal);
  await waitFor(1500, signal);
  const question = feed.querySelector('.ksb-chat-question');
  await tap(question.querySelector('[data-chat-option]'), signal);
  await fadeOut(question, signal);
  field.dataset.placeholder = 'Спросите что угодно';
  await enterFeed(feed, userMessage('Счёт\n' + account + '\n\nПериод\nЭтот месяц (1–11 ноября)\n\nФормат\nPDF'), signal);
  await showThinking(feed, 'Думаю…', 2000, signal);
  const answer = depositResult();
  await enterFeed(feed, answer, signal, answer.children);
  await waitFor(1500, signal);
  await dismissChat(page, signal);
}
