import { playTapRing } from './login.mjs';
import { createThinkingStatus } from './rewards-thinking.mjs';
import { waitFor } from './scene-time.mjs';
import { beforeExchange, exchangeAmount } from './account-balance.mjs';

const media = new URL('../media/mmb/rewards-chat/', import.meta.url);
const question = 'У меня накопились баллы. Можно перевести их в рубли?';
const rewardTitle = `У тебя накопилось ${beforeExchange.pointsText} баллов`;
const rewardOffer = `${exchangeAmount} из них можно обменять на ${exchangeAmount} ₽`;
const suggestions = [
  'Как обменять баллы на предложения партнёров?',
  'Сколько баллов я могу обменять?',
  'Когда рубли поступят на счёт?',
];

function art(name, className = '') {
  return `<img data-optional-art alt="" draggable="false" class="${className}" src="${new URL(name + '.svg', media)}">`;
}

function character() {
  return `<span class="rewards-character">${art('character-gradient')}${art('ai-character')}</span>`;
}

function compactContent() {
  return `<div class="rewards-compact-content">
    ${character()}
    <span class="rewards-expand" data-card="expand" aria-label="Развернуть чат">${art('expand')}</span>
    <div class="rewards-compact-copy"><strong>${rewardTitle}</strong>
      <p>${rewardOffer}</p>
      <span>Обменять на рубли</span></div>
    <div class="rewards-compact-input"><span>Спросите меня</span><i>${art('compact-mic')}</i></div>
  </div>`;
}

function modalContent() {
  return `<div class="rewards-modal-content">
    <header class="rewards-chat-header">
      <i>${art('back')}</i>
      <div class="rewards-chat-title"><b>Альфа-Интеллект</b><div><b>Обмен баллов</b><span>Диалог</span></div></div>
      <i>${art('kebab')}</i><i>${art('cross')}</i>
    </header>
    <div class="rewards-chat-body">
      <div class="rewards-chat-greeting"><strong>${rewardTitle}</strong><span>${rewardOffer}</span></div>
      <div class="rewards-chat-feed" role="log" aria-label="Переписка" aria-live="polite" hidden>
        <div class="rewards-chat-date">Сегодня</div><div class="rewards-user-message">${question}</div>
        <div class="rewards-thinking-status" role="status" hidden></div>
        <div data-answer-step="chips" hidden><h2>Это может пригодиться:</h2>
          <div class="rewards-chip-row">${['Получить рубли за баллы','Обменять баллы на услуги банка'].map(chip =>
            `<div>${art('points')}<span>${chip}</span></div>`).join('')}</div></div>
        <div data-answer-step="message" hidden><h2>Обмен баллов на рубли</h2>
          <p>Да, накопленные баллы можно обменять на рубли по курсу 1 балл = 1 рубль. Перейдите по ссылке <span data-rewards-link>Получить рубли за баллы</span> и нажмите «Получить» в карточке «Рубли за баллы».</p>
          <div class="rewards-message-actions">${art('thumb-up')}${art('thumb-down')}${art('copy')}</div></div>
        <div data-answer-step="suggestions" hidden>${suggestions.map(text => `<div class="rewards-suggestion">${art('arrow-dark')}<span>${text}</span></div>`).join('')}</div>
      </div>
    </div>
    <div class="rewards-composer">
      ${art('input-plus')}<p data-rewards-input></p>
      <i class="rewards-send" data-card="send">${art('input-send')}</i>
    </div>
  </div>`;
}

const prepared = new WeakMap();

export function warmRewardsChat(page) {
  if (prepared.has(page)) return prepared.get(page);
  const shell = document.createElement('section');
  shell.className = 'rewards-chat-shell';
  shell.setAttribute('aria-label', 'Альфа-Интеллект');
  shell.innerHTML = `<div class="rewards-chat-panel">${modalContent()}</div>${compactContent()}`;
  for (const img of shell.querySelectorAll('img')) void img.decode().catch(() => {});
  prepared.set(page, shell);
  return shell;
}

function ensureChat(page) {
  let shell = page.querySelector('.rewards-chat-shell');
  if (shell) return shell;
  shell = warmRewardsChat(page);
  prepared.delete(page);
  page.append(shell);
  return shell;
}

export function clearRewardsChat(page) {
  page.querySelector('.rewards-chat-shell')?.remove();
  page.classList.remove('rewards-chat-open');
}

export function setCompactChat(page) {
  const shell = ensureChat(page);
  const compact = shell.querySelector('.rewards-compact-content');
  page.querySelector('.rewards-dashboard-content').inert = false;
  shell.inert = false;
  shell.dataset.state = 'compact';
  compact.hidden = false;
  compact.inert = false;
  page.classList.remove('rewards-chat-open');
  shell.querySelector('.rewards-chat-feed').hidden = true;
  shell.querySelector('.rewards-thinking-status').replaceChildren();
  shell.querySelector('.rewards-thinking-status').hidden = true;
  for (const step of shell.querySelectorAll('[data-answer-step]')) step.hidden = true;
  shell.querySelector('[data-rewards-input]').textContent = '';
  return page;
}

function showConversation(shell) {
  shell.dataset.state = 'conversation';
  shell.querySelector('.rewards-compact-content').hidden = true;
  shell.querySelector('.rewards-chat-feed').hidden = false;
  shell.querySelector('[data-rewards-input]').textContent = '';
}

export function setAnsweredChat(page) {
  const shell = ensureChat(page);
  shell.inert = false;
  page.querySelector('.rewards-dashboard-content').inert = true;
  page.classList.add('rewards-chat-open');
  showConversation(shell);
  shell.querySelector('.rewards-thinking-status').replaceChildren();
  shell.querySelector('.rewards-thinking-status').hidden = true;
  for (const step of shell.querySelectorAll('[data-answer-step]')) step.hidden = false;
  return page;
}

export async function motion(element, frames, duration, signal, easing = 'cubic-bezier(.22,.75,.19,1)', delay = 0) {
  signal.throwIfAborted();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches) return;
  const animation = element.animate(frames, { duration, easing, delay, fill: 'backwards' });
  const cancel = () => animation.cancel();
  const finish = () => { if (preference.matches) animation.finish(); };
  signal.addEventListener('abort', cancel, { once: true });
  preference.addEventListener('change', finish);
  try {
    await animation.finished;
  } finally {
    signal.removeEventListener('abort', cancel);
    preference.removeEventListener('change', finish);
  }
}

export async function openCompactChat(page, signal) {
  warmRewardsChat(page);
  await playTapRing(page.querySelector('.mmb-assistant'), signal, { fitToTarget: true });
  signal.throwIfAborted();
  setCompactChat(page);
  const card = page.querySelector('.rewards-compact-content');
  await motion(card, [
    { opacity: 0, transform: 'scale(.84)' }, { opacity: 1, transform: 'scale(1)' },
  ], 520, signal, 'cubic-bezier(.25,.05,.22,1)');
}

async function expand(page, shell, signal) {
  const panel = shell.querySelector('.rewards-chat-panel');
  const compact = shell.querySelector('.rewards-compact-content');
  const from = compact.getBoundingClientRect();
  shell.dataset.state = 'typing';
  compact.inert = true;
  page.querySelector('.rewards-dashboard-content').inert = true;
  page.classList.add('rewards-chat-open');
  const to = panel.getBoundingClientRect();
  const top = from.top - to.top;
  const left = from.left - to.left;
  const radius = getComputedStyle(compact).borderTopLeftRadius;
  const mask = `inset(${top}px ${to.right - from.right}px ${to.bottom - from.bottom}px ${left}px round ${radius})`;
  const backdrop = page.querySelector('.rewards-dashboard-depth');
  const depth = getComputedStyle(backdrop);
  const transition = (element, frames) =>
    motion(element, frames, 740, signal, 'cubic-bezier(.38,0,.2,1)');

  // Both layouts keep their resting dimensions. Only the reveal boundary and
  // composited layers move, so WebKit never reflows text inside the opening card.
  try {
    await Promise.all([
      transition(panel, [{ clipPath: mask }, { clipPath: 'inset(0px round 24em 24em 0 0)' }]),
      transition(compact, [
        { opacity: 1, transform: 'translate(0,0)' },
        { opacity: 0, offset: .62 },
        { opacity: 0, transform: `translate(${-left}px,${-top}px)` },
      ]),
      transition(panel.firstElementChild, [
        { opacity: 0, transform: `translateY(${top}px)` },
        { opacity: 0, offset: .12 },
        { opacity: 1, transform: 'translateY(0)' },
      ]),
      transition(backdrop, [
        { transform: 'none', borderRadius: '0px', opacity: 1 },
        { transform: depth.transform, borderRadius: depth.borderRadius, opacity: depth.opacity },
      ]),
    ]);
  } finally { compact.hidden = true; }
}

const screenEase = 'cubic-bezier(.30,.16,.18,1)';

async function sendQuestion(shell, signal) {
  const composer = shell.querySelector('.rewards-composer');
  const greeting = shell.querySelector('.rewards-chat-greeting');
  const previousHeight = getComputedStyle(composer).height;
  const status = shell.querySelector('.rewards-thinking-status');
  status.hidden = false;
  showConversation(shell);
  status.replaceChildren(...createThinkingStatus('Считаю баллы'));
  const height = getComputedStyle(composer).height;
  const enter = (element, distance) => motion(element, [
    { opacity: 0, transform: `translateY(${distance})` },
    { opacity: 1, transform: 'none' },
  ], 460, signal, screenEase);

  await Promise.all([
    motion(composer, [{ height: previousHeight }, { height }], 460, signal, screenEase),
    motion(greeting, [{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'hidden' }], 460, signal, screenEase),
    enter(shell.querySelector('.rewards-chat-title > div'), '4em'),
    enter(shell.querySelector('.rewards-chat-date'), '.6em'),
    enter(shell.querySelector('.rewards-user-message'), '1.4em'),
    enter(status, '.5em'),
  ]);
}

// Split only the copy, preserving whitespace and the inline exchange target.
function splitWords(container) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const words = [];
  for (const node of nodes) {
    node.replaceWith(...node.data.split(/(\s+)/).map(part => {
      if (!part.trim()) return part;
      const word = document.createElement('span');
      word.textContent = part;
      words.push(word);
      return word;
    }));
  }
  return words;
}

async function revealAnswer(feed, top, signal) {
  const [chips, message, prompts] = feed.querySelectorAll('[data-answer-step]');
  const words = [...splitWords(message.querySelector('h2')), ...splitWords(message.querySelector('p'))];
  chips.hidden = message.hidden = prompts.hidden = false;
  // Measure the full reply once. Slide the bottom-aligned history up as it grows.
  const shift = top - feed.getBoundingClientRect().top;
  const fade = [{ opacity: 0 }, { opacity: 1 }];
  const firstWord = 200;
  const wordInterval = 34;
  const actionsStart = firstWord + words.length * wordInterval;
  try {
    await Promise.all([
      motion(feed, [{ transform: `translateY(${shift}px)` }, { transform: 'none' }], 800, signal, 'cubic-bezier(.65,0,.35,1)'),
      motion(chips, fade, 460, signal),
      ...words.map((word, index) => motion(word, [
        { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)' },
      ], 720, signal, 'cubic-bezier(.22,1,.36,1)', firstWord + index * wordInterval)),
      motion(message.querySelector('.rewards-message-actions'), fade, 240, signal, 'ease-out', actionsStart),
      motion(prompts, fade, 460, signal, 'ease-out', actionsStart + 150),
    ]);
  } finally {
    for (const word of words) word.replaceWith(word.textContent);
    message.normalize();
  }
}

export async function expandChatAndReply(page, signal) {
  setCompactChat(page);
  const shell = page.querySelector('.rewards-chat-shell');
  await playTapRing(shell.querySelector('.rewards-expand'), signal, { stationaryRelease: true });
  await expand(page, shell, signal);
  const field = shell.querySelector('[data-rewards-input]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (let i = 1; i < question.length && !reduced.matches; i++) {
    field.textContent = question.slice(0, i);
    await waitFor(34, signal);
  }
  field.textContent = question;
  await waitFor(500, signal);
  await playTapRing(shell.querySelector('.rewards-send'), signal, { stationaryRelease: true });

  const feed = shell.querySelector('.rewards-chat-feed');
  const status = feed.querySelector('.rewards-thinking-status');
  let previousTop;
  try {
    await sendQuestion(shell, signal);
    await waitFor(2000, signal);
    await motion(status, [{ opacity: 1 }, { opacity: 0 }], 200, signal);
    previousTop = feed.getBoundingClientRect().top;
  } finally {
    status.hidden = true;
    status.replaceChildren();
  }
  await revealAnswer(feed, previousTop, signal);
}
