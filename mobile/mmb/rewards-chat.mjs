import { playTapRing } from './login.mjs';
import { createThinkingLoop } from './rewards-thinking.mjs';
import { waitFor } from './scene-time.mjs';

const media = new URL('../media/mmb/rewards-chat/', import.meta.url);
const question = 'У меня накопились баллы. Можно перевести их в рубли?';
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
    <div class="rewards-compact-copy"><strong>Виктор, дела идут хорошо</strong>
      <p>Куда можно потратить баллы лояльности</p>
      <span>${art('neuro-assistant-sign')}Узнать подробнее</span></div>
    <div class="rewards-compact-input"><span>Спросите меня</span><i>${art('compact-mic')}</i></div>
  </div>`;
}

function modalContent() {
  return `<div class="rewards-modal-content">
    <div class="rewards-chat-wash" aria-hidden="true"></div>
    <header class="rewards-chat-header"><i>${art('cross')}</i><b>Альфа-Интеллект</b><i>${art('information-circle')}</i><i>${art('clock-repeat-ccw')}</i></header>
    <div class="rewards-chat-greeting">${character()}<strong>Виктор, дела идут хорошо</strong><span>Куда можно потратить баллы лояльности</span></div>
    <div class="rewards-chat-feed" role="log" aria-label="Переписка" aria-live="polite" hidden>
      <div class="rewards-chat-date">Сегодня</div><div class="rewards-user-message">${question}</div>
      <div class="rewards-thinking-status" role="status" hidden></div>
      <div data-answer-step="chips" hidden><h2>Это может пригодиться:</h2>
        <div class="rewards-chip-row">${['Получить рубли за баллы','Обменять баллы на услуги банка'].map(chip =>
          `<div>${art('points')}<span>${chip}</span></div>`).join('')}</div></div>
      <div data-answer-step="message" hidden><h2>Обмен баллов на рубли</h2>
        <p>Да, накопленные баллы можно обменять на рубли по курсу 1 балл = 1 рубль. Для этого перейдите в раздел <span data-rewards-link>Получить рубли за баллы</span> → Обмен баллов → Получить рубли.</p>
        <div class="rewards-message-actions">${art('thumb-up')}${art('thumb-down')}${art('copy')}</div></div>
      <div data-answer-step="suggestions" hidden>${suggestions.map(text => `<div class="rewards-suggestion">${art('arrow-right-desc')}<span>${text}</span></div>`).join('')}</div>
    </div>
    <div class="rewards-composer"><i>${art('paperclip')}</i><p data-rewards-input></p><i class="rewards-send" data-card="send">${art('send-m')}</i></div>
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
  shell.querySelector('[data-rewards-input]').textContent = 'Спросите что угодно';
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

async function motion(element, frames, duration, signal, easing = 'cubic-bezier(.22,.75,.19,1)') {
  signal.throwIfAborted();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches) return;
  const animation = element.animate(frames, { duration, easing });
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

async function fadeToConversation(shell, signal) {
  signal.throwIfAborted();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    showConversation(shell);
    return;
  }

  // Hold the composed typing view above the live reply. Both views keep their
  // own footer geometry throughout the dissolve, including the wrapped input.
  const outgoing = shell.cloneNode(true);
  outgoing.querySelector('.rewards-chat-feed').remove();
  outgoing.querySelector('.rewards-compact-content').remove();
  outgoing.setAttribute('aria-hidden', 'true');
  outgoing.inert = true;
  shell.after(outgoing);
  try {
    showConversation(shell);
    const fading = motion(outgoing, [{ opacity: 1 }, { opacity: 0 }], 300, signal, 'ease-in-out');
    outgoing.style.opacity = '0';
    await Promise.all([
      fading,
      motion(shell.querySelector('.rewards-user-message'), [
        { opacity: 0, transform: 'translateY(1.4em)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], 460, signal),
    ]);
  } finally { outgoing.remove(); }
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

  await fadeToConversation(shell, signal);

  const status = shell.querySelector('.rewards-thinking-status');
  status.replaceChildren(createThinkingLoop(), document.createTextNode('Считаю баллы'));
  status.hidden = false;
  try {
    await motion(status, [
      { opacity: 0, transform: 'translateY(.35em)' }, { opacity: 1, transform: 'none' },
    ], 260, signal);
    await waitFor(2000, signal);
    await motion(status, [{ opacity: 1 }, { opacity: 0 }], 200, signal);
  } finally {
    status.hidden = true;
    status.replaceChildren();
  }

  const steps = shell.querySelectorAll('[data-answer-step]');
  await Promise.all(Array.from(steps, async (step, index) => {
    if (index) await waitFor(index * 150, signal);
    step.hidden = false;
    await motion(step, [
      { opacity: 0, transform: 'translateY(10em)' }, { opacity: 1, transform: 'none' },
    ], 460, signal);
  }));
}
