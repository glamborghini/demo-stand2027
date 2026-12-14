import { revealChatReply } from '../chat-reply.mjs';
import { afterExchange, afterTransfer, displayAccount } from './account-balance.mjs';
import { createDashboard } from './dashboard.mjs';
import { attachTabs } from './operations.mjs';
import { payrollPrompt, playPayrollPlan, scrollToThreadEnd } from './payroll-plan.mjs';
import { playPayrollTransfer } from './payroll-transfer.mjs';
import { playTapRing } from './login.mjs';
import { motion } from './rewards-chat.mjs';
import { waitFor } from './scene-time.mjs';
import { actions, dateMarker, dismissChat, element, enterChat, icon, mountChat,
  revealGroups, tap, userMessage } from '../ksb/chat-shell.mjs';

const request = 'Настроить автоматический обмен баллов на рубли';
const threshold = 'Когда накопится 3 000 баллов';

function mountReminder(page) {
  const { feed, sheet } = mountChat(page);
  feed.classList.add('mmb-assistant-thread');
  sheet.classList.add('mmb-assistant-sheet');
  sheet.dataset.preserveTapFill = '';
  const history = element('div', 'mmb-reminder-history');
  history.append(dateMarker(), userMessage(request));
  feed.append(history);
  return history;
}

function quickLinks() {
  const box = element('section', 'mmb-reminder-links');
  const chips = element('div', 'mmb-reminder-links-row');
  for (const text of ['Обмен баллов на рубли', 'Предложения партнёров']) {
    const chip = element('span', 'mmb-reminder-chip', text);
    const points = element('img', '');
    points.alt = '';
    points.src = new URL('../media/mmb/rewards-chat/points.svg', import.meta.url).href;
    chip.prepend(points);
    chips.append(chip);
  }
  box.append(element('h2', '', 'Это может пригодиться:'), chips);
  return box;
}

function reminderOptions() {
  const box = element('div', 'mmb-reminder-options');
  box.append(element('h2', '', 'Когда вам напомнить?'));
  for (const text of [threshold, 'Когда накопится 4 000 баллов', 'Указать другое количество']) {
    box.append(element('span', 'mmb-reminder-chip', text));
  }
  return box;
}

function explanation() {
  const answer = element('section', 'mmb-reminder-answer');
  const exchange = element('p', '', 'Пока такой возможности нет. Баллы можно обменять на рубли или потратить на ');
  exchange.append(element('span', 'mmb-reminder-link', 'подписки'), ', сервисы банка и предложения партнёров.');
  answer.append(quickLinks(),
    element('p', '', 'Вы писали в комментарии к отзыву, что хотели бы обменивать баллы автоматически.'),
    exchange, element('p', '', 'Могу следить за балансом и напоминать вам, когда накопится нужная сумма.'));
  return answer;
}

function confirmation() {
  const answer = element('section', 'mmb-reminder-answer mmb-reminder-confirmation');
  const suggestion = element('div', 'ksb-chat-suggestion');
  suggestion.append(icon('suggestion'), element('span', '', payrollPrompt));
  const footer = element('div', 'mmb-reminder-footer');
  footer.append(actions(), suggestion);
  answer.append(element('h2', '', 'Напоминание настроено'),
    element('p', '', 'Как только накопится 3 000 баллов, я напишу вам и предложу варианты, на что их потратить.'),
    element('p', '', 'Я заметил, что на счёте не хватает денег, чтобы завтра выплатить заработную плату.'),
    element('p', '', 'Хотите, составим план, чтобы выплатить всё вовремя?'),
    footer);
  return answer;
}

export function createReminderPage() {
  const page = createDashboard(afterExchange);
  const history = mountReminder(page);
  history.parentElement.classList.add('mmb-reminder-reading');
  const reply = explanation();
  reply.append(actions());
  history.append(reply, userMessage(threshold), confirmation());
  return page;
}

export function alignReminder(page) {
  const thread = page.querySelector('.mmb-assistant-thread');
  thread.scrollTop = thread.scrollHeight;
}

async function showThresholds(history, signal) {
  const thread = history.parentElement;
  const previousTop = history.getBoundingClientRect().top;
  thread.classList.add('mmb-reminder-reading');
  const offset = previousTop - history.getBoundingClientRect().top;
  await motion(history, [{ transform: 'translateY(' + offset + 'px)' }, { transform: 'none' }], 520, signal);

  const reply = explanation();
  const options = reminderOptions();
  // Reserve the entire reply. Reactions and choices enter as one final group.
  const footer = element('div', 'mmb-reminder-footer');
  footer.append(options, actions());
  reply.append(footer);
  history.append(reply);
  await revealChatReply(reply.children, signal, 95);
  await waitFor(500, signal);
  await scrollToThreadEnd(thread, signal, 1100);
  await waitFor(1000, signal);
  await tap(options.querySelector('.mmb-reminder-chip'), signal);

  // The reactions stay in the transcript when the choices give way to the user's bubble.
  const style = getComputedStyle(options);
  const expanded = { height: style.height, marginTop: style.marginTop, marginBottom: style.marginBottom, opacity: 1 };
  options.style.overflow = 'hidden';
  await motion(options, [expanded, { height: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 }], 420, signal);
  options.remove();
}

export async function playReminder(page, signal) {
  const card = page.querySelector('.mmb-voc');
  await playTapRing(card.querySelector('.mmb-voc-action'), signal, { stationaryRelease: true, ringOnly: true });
  const history = mountReminder(page);
  await enterChat(page, signal);
  card.remove();
  await waitFor(650, signal);
  await showThresholds(history, signal);

  const thread = history.parentElement;
  const selection = userMessage(threshold);
  history.append(selection);
  await Promise.all([scrollToThreadEnd(thread, signal, 420), revealGroups([selection], signal)]);
  await waitFor(520, signal);
  const reply = confirmation();
  reply.style.visibility = 'hidden';
  history.append(reply);
  await scrollToThreadEnd(thread, signal, 850);
  reply.style.visibility = '';
  await revealChatReply(reply.children, signal, 95);
}

export async function playPayroll(page, signal) {
  const chat = page.querySelector('.mmb-assistant-sheet');
  const thread = chat.querySelector('.mmb-assistant-thread');
  await tap(thread.querySelector('.ksb-chat-suggestion'), signal);
  await motion(thread, [{ opacity: 1 }, { opacity: 0 }], 260, signal);
  thread.replaceChildren();
  await playPayrollPlan(chat, signal);
  await playPayrollTransfer(chat, signal);
  displayAccount(page, afterTransfer);
  attachTabs(page);
  await dismissChat(page, signal);
}
