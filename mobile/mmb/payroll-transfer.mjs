import { payrollAmount } from './account-balance.mjs';
import { revealChatReply } from '../chat-reply.mjs';
import { actions, element, questionCard, revealGroups, tap, userMessage } from '../ksb/chat-shell.mjs';
import { motion } from './rewards-chat.mjs';
import { scrollToThreadEnd } from './payroll-plan.mjs';
import { waitFor } from './scene-time.mjs';

const amount = payrollAmount + ' ₽';
const banks = ['Альфа-Банк', 'Банк ВТБ', 'Совкомбанк'];
const accounts = ['Счёт ••9090 — 1 340 005,10 ₽', 'Счёт ••4723 — 405 550,25 ₽', 'Счёт ••5678 — 540 500,38 ₽'];
const sourceBank = 1;
const questions = [
  { prompt: 'Выберите, из какого банка переведём\nсредства', options: banks, pick: sourceBank },
  { prompt: 'С какого счёта перевести средства?', options: accounts },
  { prompt: 'Перевести всю сумму сразу?', options: ['Да, перевести сразу ' + amount, 'Нет, перевести только часть'] },
];

function transferQuestion(index) {
  const card = questionCard({ ...questions[index], step: index + 1, total: questions.length });
  card.classList.add('mmb-transfer-question');
  card.dataset.step = String(index + 1);
  if (index === 0) {
    const marks = ['alfa', 'vtb', 'sovcombank'];
    card.querySelectorAll('.ksb-chat-chip').forEach((choice, i) => {
      choice.prepend(element('i', 'mmb-transfer-mark mark-' + marks[i]));
    });
  }
  return card;
}

// Animate occupied space as well as opacity so removing a taller question or the
// suggestions above it never clamps the scroller to a shorter conversation in one frame.
async function resizeBlock(node, entering, duration, signal) {
  const style = getComputedStyle(node);
  const full = {
    height: style.height, marginTop: style.marginTop, marginBottom: style.marginBottom,
    paddingTop: style.paddingTop, paddingBottom: style.paddingBottom,
  };
  const empty = { height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' };
  const previousOverflow = node.style.overflow;
  node.style.overflow = 'hidden';
  try {
    await motion(node, entering ? [empty, full] : [full, empty], duration, signal, 'cubic-bezier(.45,0,.25,1)');
  } finally {
    node.style.overflow = previousOverflow;
  }
  if (!entering) node.remove();
}

async function appendMessage(thread, message, signal, parts = [message], outgoing = []) {
  if (outgoing.length) {
    await Promise.all(outgoing.map(node => motion(node, [{ opacity: 1 }, { opacity: 0 }], 200, signal)));
    outgoing.forEach(node => { node.style.opacity = '0'; });
  }
  // Keep the new reply attached to the same preceding bubble while the old
  // reply releases its space below. Suggestions can also leave higher up.
  const previousReply = outgoing.find(node => node.parentElement === thread);
  thread.insertBefore(message, previousReply ?? null);
  const duration = 660;
  const reveal = message.matches('.mmb-transfer-question, .mmb-transfer-result') ? revealChatReply : revealGroups;
  await Promise.all([
    ...outgoing.map(node => resizeBlock(node, false, duration, signal)),
    resizeBlock(message, true, duration, signal),
    scrollToThreadEnd(thread, signal, duration), reveal(parts, signal),
  ]);
}

function transferSummary() {
  const summary = userMessage(['Банк', banks[sourceBank], '', 'Счёт', accounts[0], '', 'Сумма перевода', amount].join('\n'));
  summary.classList.add('mmb-transfer-summary');
  return summary;
}

export async function playPayrollTransfer(chat, signal) {
  const thread = chat.querySelector('.mmb-assistant-thread');
  const field = chat.querySelector('.ksb-chat-field');
  const proposal = userMessage('Перевести деньги из другого банка');
  proposal.classList.add('mmb-transfer-proposal');
  await appendMessage(thread, proposal, signal);

  let card;
  for (let index = 0; index < questions.length; index++) {
    const suggestions = index === 2 ? thread.querySelector('.mmb-payroll-suggestions') : null;
    const outgoing = [card, suggestions].filter(Boolean);
    field.dataset.placeholder = index === 2 ? 'Укажите другой размер перевода' : 'Введите свой вариант';
    card = transferQuestion(index);
    await appendMessage(thread, card, signal, card.children, outgoing);
    await waitFor(2000, signal);
    await tap(card.querySelectorAll('[data-chat-option]')[questions[index].pick ?? 0], signal);
  }

  field.dataset.placeholder = 'Спросите что угодно';
  const summary = transferSummary();
  await appendMessage(thread, summary, signal, [summary], [card]);

  const thinking = element('div', 'mmb-transfer-thinking', 'Думаю...');
  thinking.setAttribute('role', 'status');
  await Promise.all([
    appendMessage(thread, thinking, signal), waitFor(1500, signal),
  ]);

  const result = element('article', 'ksb-chat-answer mmb-transfer-result');
  result.append(element('p', '', 'Поступило ' + amount + ' из ВТБ.\nНа зарплату в четверг теперь хватает!'), actions());
  await appendMessage(thread, result, signal, result.children, [thinking]);
  await waitFor(1500, signal);
}
