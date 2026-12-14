import { waitFor } from '../mmb/scene-time.mjs';
import {
  actions, dateMarker, dismissChat, element, enterChat, icon, mountChat, questionCard,
  enterFeed, fadeOut, replaceQuestion, showThinking, tap, typeText, userMessage,
} from './chat-shell.mjs';

const balancesRequest = 'Сколько денег на всех счетах?';
const statementRequest = 'Скачать выписку за месяц по всем счетам';
const depositRequest = 'Помоги сформировать выписку с операциями по депозитному счёту.';
const account = 'Депозитный счёт ••9090 — 405 550,25 ₽';
const period = '1–16 декабря';
const depositSummary = 'Счёт\n' + account + '\n\nПериод\nЭтот месяц (' + period + ')\n\nФормат\nPDF';
const depositSteps = [
  { prompt: 'Какой счёт проверить?', options: [account, 'Депозитный счёт ••4723 — 540 500,38 ₽'] },
  { prompt: 'Укажите период', options: ['Сегодня', 'Вчера', 'Этот месяц', 'Прошлый месяц', 'Этот год', 'Выбрать период'] },
  { prompt: 'Укажите формат', options: ['PDF', 'Excel', 'CSV', '1С'] },
];

function balancesAnswer(withSuggestion = true) {
  const box = element('section', 'ksb-chat-answer');
  const title = element('strong', 'ksb-answer-title', 'На четырёх рублёвых счетах компании — 24 649 922,00 ₽');
  const table = element('table', 'ksb-balances');
  table.innerHTML = '<thead><tr><th>Счёт</th><th>Остаток</th></tr></thead><tbody></tbody>' +
    '<tfoot><tr><td>Итого</td><td>24 649 922,00 ₽</td></tr></tfoot>';
  const rows = [
    ['alfa', '6550', '12 400 000,00'], ['alfa', '6553', '7 150 000,00'],
    ['sber', '6322', '3 800 000,00'], ['vtb', '4884', '1 299 922,00'],
  ];
  for (const [bank, digits, balance] of rows) {
    const row = table.tBodies[0].insertRow();
    const label = element('span', 'ksb-account-label');
    const badge = element('i', 'ksb-account-bank ksb-badge-' + bank);
    const mark = document.createElement('img');
    mark.src = new URL('../media/ksb/multibank/' + bank + '-badge.svg', import.meta.url).href;
    mark.alt = { alfa: 'Альфа-Банк', sber: 'Сбер', vtb: 'ВТБ' }[bank];
    badge.append(mark);
    label.append(badge, document.createTextNode('Рублёвый счёт ••' + digits));
    row.insertCell().append(label);
    row.insertCell().textContent = balance + ' ₽';
  }
  const footer = element('div', 'ksb-balances-footer');
  footer.append(actions());
  if (withSuggestion) {
    const suggestion = element('div', 'ksb-chat-suggestion');
    suggestion.append(icon('suggestion'), element('span', '', statementRequest));
    footer.append(suggestion);
  }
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

export function restoreBalances(page, withFormat) {
  const { feed } = mountChat(page);
  feed.append(dateMarker(), userMessage(balancesRequest), balancesAnswer(!withFormat));
  if (withFormat) feed.append(userMessage(statementRequest), formatQuestion());
}

export async function openBalances(page, signal) {
  await tap(page.querySelector('[data-ksb-assistant]'), signal);
  const chat = mountChat(page);
  await enterChat(page, signal);
  await typeText(chat.field, balancesRequest, signal);
  await waitFor(240, signal);
  await tap(chat.send, signal);
  chat.field.textContent = '';
  chat.feed.append(dateMarker());
  const status = await showThinking(chat.feed, 'Считаю остатки', 2000, signal, {
    message: userMessage(balancesRequest),
  });
  const answer = balancesAnswer();
  await enterFeed(chat.feed, answer, signal, { parts: answer.children, replacing: status });
}

export async function requestStatement(page, signal) {
  const { feed } = getChat(page);
  const suggestion = feed.querySelector('.ksb-chat-suggestion');
  await tap(suggestion, signal);
  await fadeOut(suggestion, signal);
  await Promise.all([enterFeed(feed, userMessage(statementRequest), signal, { replacing: suggestion }), waitFor(750, signal)]);
  const question = formatQuestion();
  await enterFeed(feed, question, signal, { parts: question.children });
}

export async function finishStatement(page, signal) {
  const { feed } = getChat(page);
  const question = feed.querySelector('.ksb-format-question');
  await tap(question.querySelector('.ksb-chat-chip'), signal);
  await fadeOut(question, signal);
  const status = await showThinking(feed, 'Формирую выписку', 2000, signal, { replacing: question });
  const answer = statementResult('accounts');
  await enterFeed(feed, answer, signal, { parts: answer.children, replacing: status });
}

export function restoreStatementResult(page) {
  const { feed } = mountChat(page);
  feed.append(dateMarker(), userMessage(balancesRequest), balancesAnswer(false), userMessage(statementRequest), statementResult('accounts'));
}

export function closeResult(page, signal) {
  return dismissChat(page, signal);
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
  survey.remove();
  const chat = mountChat(page);
  chat.field.dataset.placeholder = 'Введите свой вариант';
  chat.feed.append(dateMarker(), userMessage(depositRequest));
  await enterChat(page, signal);
  const question = depositQuestion(0);
  await enterFeed(chat.feed, question, signal, { parts: question.children });
}

async function nextQuestion(feed, index, pick, signal) {
  const current = feed.querySelector('.ksb-chat-question');
  await tap(current.querySelectorAll('[data-chat-option]')[pick], signal);
  await replaceQuestion(feed, current, depositQuestion(index), index, index + 1, depositSteps.length, signal);
}

function statementResult(type) {
  const deposit = type === 'deposit';
  const subject = deposit ? 'по депозитному счёту ••9090' : 'по всем счетам';
  const title = deposit ? 'Выписка по депозиту за декабрь.pdf' : 'Выписка по всем счетам за декабрь.pdf';
  const answer = element('section', 'ksb-chat-answer');
  const copy = element('p', '', 'Выписка ' + subject + ' за ' + period + ' готова.');
  const file = element('a', 'ksb-chat-file');
  file.href = new URL('../media/ksb/chat/' + type + '-december.pdf', import.meta.url).href;
  file.download = title;
  const badge = element('i', '');
  badge.append(icon('pdf'));
  file.append(badge, element('span', '', title));
  answer.append(copy, file, actions());
  return answer;
}

export function restoreDepositResult(page) {
  const { feed } = mountChat(page);
  feed.append(dateMarker(), userMessage(depositRequest), userMessage(depositSummary), statementResult('deposit'));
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
  await enterFeed(feed, userMessage(depositSummary), signal, { replacing: question });
  const status = await showThinking(feed, 'Думаю…', 2000, signal);
  const answer = statementResult('deposit');
  await enterFeed(feed, answer, signal, { parts: answer.children, replacing: status });
}
