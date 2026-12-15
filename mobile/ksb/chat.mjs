import { balanceRows, connectedBalance, formatBalance } from './accounts.mjs';
import { waitFor } from '../mmb/scene-time.mjs';
import {
  actions, dateMarker, dismissChat, element, enterChat, icon, mountChat, questionCard,
  enterFeed, fadeOut, replaceQuestion, showThinking, tap, typeText, userMessage,
} from './chat-shell.mjs';

const balancesRequest = 'Сколько денег на всех счетах?';
const statementRequest = 'Скачать выписку за месяц по всем счетам';
const depositRequest = 'Помогите сформировать выписку с операциями по депозитному счёту';
const account = 'Депозитный счёт ••9090 — 405 550,25 ₽';
const period = '1–16 декабря';
const depositSummary = 'Счёт\n' + account + '\n\nПериод\nЭтот месяц (' + period + ')\n\nФормат\nPDF';
const depositSteps = [
  { prompt: 'Какой счёт проверить?', options: [account, 'Депозитный счёт ••4723 — 540 500,38 ₽'] },
  { prompt: 'Укажите период', options: ['Сегодня', 'Вчера', 'Этот месяц', 'Прошлый месяц', 'Этот год', 'Выбрать период'] },
  { prompt: 'Укажите формат', options: ['PDF', 'Excel', 'CSV', '1С'] },
];

const visibleBalanceCount = 6;
const bankNames = { alfa: 'Альфа-Банк', vtb: 'ВТБ', sber: 'Сбер' };

function accountTable() {
  const table = element('table', 'ksb-balances');
  table.setAttribute('aria-label', 'Остатки на рублёвых счетах');
  table.innerHTML = '<thead><tr><th scope="col">Счёт</th><th scope="col">Остаток</th></tr></thead>';
  const preview = table.createTBody();
  const rest = table.createTBody();
  rest.hidden = true;
  balanceRows.forEach(({ bank, digits, balance }, index) => {
    const row = (index < visibleBalanceCount ? preview : rest).insertRow();
    const cell = element('th', '');
    cell.scope = 'row';
    const label = element('span', 'ksb-account-label');
    const badge = element('span', 'ksb-account-bank');
    badge.dataset.bank = bank;
    const mark = icon('balance-' + bank);
    mark.alt = bankNames[bank];
    badge.append(mark);
    label.append(badge, document.createTextNode('Рублёвый счёт ••' + digits));
    cell.append(label);
    row.append(cell);
    row.insertCell().textContent = formatBalance(balance);
  });
  if (rest.rows.length) {
    const footer = table.createTFoot().insertRow().insertCell();
    footer.colSpan = 2;
    const more = element('button', 'ksb-accounts-more');
    more.type = 'button';
    more.setAttribute('aria-expanded', 'false');
    const moreText = 'Ещё ' + rest.rows.length + ' счетов';
    const caption = element('span', '', moreText);
    more.append(caption, icon('accounts-chevron'));
    footer.append(more);
    more.addEventListener('click', () => {
      const expand = rest.hidden;
      rest.hidden = !expand;
      more.setAttribute('aria-expanded', String(expand));
      caption.textContent = expand ? 'Свернуть' : moreText;
      if (expand) {
        const body = table.closest('.ksb-chat-body');
        const header = table.closest('.ksb-chat-sheet').querySelector('.ksb-chat-header');
        body.scrollBy(0, rest.getBoundingClientRect().top - header.getBoundingClientRect().bottom);
      }
    });
  }
  return table;
}

function balancesAnswer(withSuggestion = true) {
  const box = element('section', 'ksb-chat-answer ksb-balances-answer');
  const summary = element('div', 'ksb-balances-summary');
  summary.append(element('strong', '', 'Всего на ' + balanceRows.length + ' рублёвых счетах'),
    element('strong', '', formatBalance(connectedBalance)));
  const footer = element('div', 'ksb-balances-footer');
  footer.append(actions());
  if (withSuggestion) {
    const suggestion = element('div', 'ksb-chat-suggestion');
    suggestion.append(icon('suggestion'), element('span', '', statementRequest));
    footer.append(suggestion);
  }
  box.append(summary, accountTable(), footer);
  return box;
}

function formatQuestion() {
  const box = element('section', 'ksb-chat-answer ksb-format-question');
  const prompt = element('p', '', 'Для формирования выписки понадобится уточнить несколько деталей. Выберите параметры далее');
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

function mountAccountChat(page) {
  const chat = mountChat(page);
  chat.sheet.classList.add('ksb-accounts-chat');
  return chat;
}

export function restoreBalances(page, withFormat) {
  const { feed, field } = mountAccountChat(page);
  if (withFormat) field.dataset.placeholder = 'Введите свой вариант';
  feed.append(dateMarker(), userMessage(balancesRequest), balancesAnswer(!withFormat));
  if (withFormat) feed.append(userMessage(statementRequest), formatQuestion());
}

export async function openBalances(page, signal) {
  await tap(page.querySelector('[data-ksb-assistant]'), signal);
  const chat = mountAccountChat(page);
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
  const { feed, field } = getChat(page);
  const more = feed.querySelector('.ksb-accounts-more[aria-expanded="true"]');
  more?.click();
  feed.parentElement.scrollTop = 0;
  const suggestion = feed.querySelector('.ksb-chat-suggestion');
  await tap(suggestion, signal);
  await fadeOut(suggestion, signal);
  await Promise.all([enterFeed(feed, userMessage(statementRequest), signal, { replacing: suggestion }), waitFor(750, signal)]);
  field.dataset.placeholder = 'Введите свой вариант';
  const question = formatQuestion();
  await enterFeed(feed, question, signal, { parts: question.children });
}

export async function finishStatement(page, signal) {
  const { feed, field } = getChat(page);
  feed.parentElement.scrollTop = 0;
  const question = feed.querySelector('.ksb-format-question');
  await tap(question.querySelector('.ksb-chat-chip'), signal);
  await fadeOut(question, signal);
  field.dataset.placeholder = 'Спросите что угодно';
  const status = await showThinking(feed, 'Формирую выписку', 2000, signal, { replacing: question });
  const answer = statementResult('accounts');
  await enterFeed(feed, answer, signal, { parts: answer.children, replacing: status });
}

export function restoreStatementResult(page) {
  const { feed } = mountAccountChat(page);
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
  const subject = deposit ? 'по депозитному счёту ••9090' : 'по всем счетам';
  const title = deposit ? 'Выписка по депозиту за декабрь.pdf' : 'Выписка по всем счетам за декабрь.pdf';
  const answer = element('section', 'ksb-chat-answer');
  const copy = element('p', '', 'Выписка ' + subject + ' за ' + period + ' готова');
  const file = element('a', 'ksb-chat-file');
  file.href = new URL('../media/ksb/chat/' + type + '-december.pdf', import.meta.url).href;
  file.download = title.replaceAll('\u00a0', ' ');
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
