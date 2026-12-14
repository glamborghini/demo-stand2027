import { revealChatReply } from '../chat-reply.mjs';
import { playTapRing } from '../mmb/login.mjs';
import { motion } from '../mmb/rewards-chat.mjs';
import { createThinkingStatus } from '../mmb/rewards-thinking.mjs';
import { waitFor } from '../mmb/scene-time.mjs';

function dashboardDepth(page) {
  return page.querySelector('[data-ksb-depth], .rewards-dashboard-depth');
}

const media = new URL('../media/', import.meta.url);
const existingIcons = {
  close: 'mmb/operations/close.svg',
  info: 'mmb/rewards-chat/information-circle.svg',
  history: 'mmb/rewards-chat/clock-repeat-ccw.svg',
  suggestion: 'mmb/rewards-chat/arrow-right-desc.svg',
  attachment: 'mmb/rewards-chat/paperclip.svg',
  'accounts-chevron': 'mmb/roles/role-down.svg',
};

export function icon(name) {
  const img = document.createElement('img');
  img.alt = '';
  img.draggable = false;
  img.src = new URL(existingIcons[name] ?? 'ksb/chat/' + name + '.svg', media).href;
  return img;
}

export function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function mountChat(page, title = 'Альфа-Интеллект') {
  const sheet = element('section', 'ksb-chat-sheet');
  sheet.setAttribute('aria-label', title);
  const header = element('header', 'ksb-chat-header');
  const buttons = ['close', 'info', 'history'].map(name => {
    const button = element('span', 'ksb-chat-tool');
    button.append(icon(name));
    return button;
  });
  buttons[0].setAttribute('aria-label', 'Закрыть чат');
  header.append(buttons[0], element('strong', 'ksb-chat-title', title), buttons[1], buttons[2]);
  const feed = element('div', 'ksb-chat-feed');
  feed.setAttribute('role', 'log');
  feed.setAttribute('aria-live', 'polite');
  const body = element('div', 'ksb-chat-body');
  body.append(feed);
  const composer = element('div', 'ksb-chat-composer');
  const attachment = element('i', 'ksb-chat-attachment');
  attachment.append(icon('attachment'));
  const field = element('div', 'ksb-chat-field');
  field.dataset.placeholder = 'Спросите что угодно';
  const send = element('span', 'ksb-chat-send');
  send.setAttribute('aria-label', 'Отправить');
  composer.append(attachment, field, send);
  sheet.append(header, body, composer);
  const edge = element('div', 'ksb-chat-edge');
  edge.setAttribute('aria-hidden', 'true');
  page.append(edge, sheet);
  page.classList.add('ksb-chat-open');
  dashboardDepth(page).inert = true;
  return { sheet, feed, composer, field, send, close: buttons[0] };
}

const sheetTravel = [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }];
const depthTravel = [
  { transform: 'none', opacity: 1, borderRadius: '0' },
  { transform: 'translateY(10cqw) scale(.86)', opacity: .83, borderRadius: '6cqw' },
];

function travel(page, signal, reverse) {
  const sheet = page.querySelector('.ksb-chat-sheet');
  const depth = dashboardDepth(page);
  const move = (node, frames) => motion(node, reverse ? frames.slice().reverse() : frames,
    640, signal, 'cubic-bezier(.38,0,.2,1)');
  const edge = page.querySelector('.ksb-chat-edge');
  return Promise.all([
    move(sheet, sheetTravel), move(depth, depthTravel),
    move(edge, [{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }]),
  ]);
}

export function enterChat(page, signal) {
  return travel(page, signal, false);
}

export async function dismissChat(page, signal) {
  await tap(page.querySelector('.ksb-chat-tool'), signal);
  await travel(page, signal, true);
  page.querySelector('.ksb-chat-sheet').remove();
  page.querySelector('.ksb-chat-edge').remove();
  dashboardDepth(page).inert = false;
  page.classList.remove('ksb-chat-open');
}

export function tap(target, signal) {
  return playTapRing(target, signal, { stationaryRelease: true });
}

export function userMessage(text) {
  return element('div', 'ksb-user-message', text);
}

export function dateMarker() {
  return element('div', 'ksb-chat-date', 'Сегодня');
}

export function revealGroups(nodes, signal, stagger = 190) {
  return Promise.all(Array.from(nodes, (node, index) => motion(node, [
    { opacity: 0, transform: 'translateY(.65em)', filter: 'blur(3px)' },
    { opacity: 1, transform: 'none', filter: 'blur(0px)' },
  ], 460, signal, 'cubic-bezier(.22,.75,.19,1)', index * stagger)));
}

// The feed is bottom-aligned. Measure across the whole replacement so the
// surviving messages start at their last painted position.
function moveFeed(feed, update, signal, duration = 620) {
  const before = feed.getBoundingClientRect().top;
  update();
  const delta = before - feed.getBoundingClientRect().top;
  if (!delta) return;
  return motion(feed, [{ transform: 'translateY(' + delta + 'px)' }, { transform: 'none' }], duration, signal);
}

export async function showThinking(feed, label, ms, signal, { replacing, message } = {}) {
  const status = element('div', 'ksb-chat-thinking');
  status.setAttribute('role', 'status');
  status.append(...createThinkingStatus(label));
  try {
    await Promise.all([
      moveFeed(feed, () => {
        replacing?.remove();
        if (message) feed.append(message);
        feed.append(status);
      }, signal),
      revealGroups(message ? [message, status] : [status], signal, 0), waitFor(ms, signal),
    ]);
    return status;
  } catch (error) {
    status.remove();
    throw error;
  }
}

export function questionCard({ step, total, prompt, options }) {
  const card = element('section', 'ksb-chat-question');
  const progress = element('div', 'ksb-chat-progress');
  const ring = element('i', 'ksb-progress-ring');
  ring.style.setProperty('--sweep', (step / total * 100) + '%');
  progress.append(ring, document.createTextNode('Уточняю данные. Шаг ' + step + ' из ' + total));
  const title = element('strong', 'ksb-question-title', prompt);
  const choices = element('div', 'ksb-chat-choices');
  for (const option of options) {
    const chip = element('span', 'ksb-chat-chip', option);
    chip.dataset.chatOption = '';
    if (option === 'Выбрать период') chip.prepend(icon('calendar'));
    choices.append(chip);
  }
  card.append(progress, title, choices);
  return card;
}

export async function typeText(field, text, signal) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (let i = 1; i < text.length && !reduced.matches; i++) {
    field.textContent = text.slice(0, i);
    await waitFor(34, signal);
  }
  field.textContent = text;
}

export function actions() {
  const row = element('div', 'ksb-chat-actions');
  row.append(...['thumb-up', 'thumb-down', 'copy'].map(icon));
  return row;
}

export function enterFeed(feed, node, signal, { parts = [node], replacing } = {}) {
  return Promise.all([
    moveFeed(feed, () => {
      replacing?.remove();
      feed.append(node);
    }, signal),
    node.matches('.ksb-user-message') ? revealGroups(parts, signal) : revealChatReply(parts, signal),
  ]);
}

export async function fadeOut(node, signal) {
  node.style.opacity = '0';
  await motion(node, [{ opacity: 1 }, { opacity: 0 }], 240, signal);
}

export async function replaceQuestion(feed, current, next, fromStep, toStep, total, signal) {
  // Keep the progress indicator in place while replacing the question and its options.
  await Promise.all([...current.children].slice(1).map(node =>
    motion(node, [{ opacity: 1 }, { opacity: 0 }], 240, signal)));
  const ring = next.querySelector('.ksb-progress-ring');
  await Promise.all([
    moveFeed(feed, () => current.replaceWith(next), signal, 500),
    motion(ring, [{ '--sweep': fromStep / total * 100 + '%' }, { '--sweep': toStep / total * 100 + '%' }], 480, signal),
    revealChatReply([...next.children].slice(1), signal),
  ]);
}
