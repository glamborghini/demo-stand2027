import { revealChatReply } from '../chat-reply.mjs';
import { mountIntroCharacter } from './character/player.min.mjs';
import { motion } from './rewards-chat.mjs';
import { playTapRing } from './login.mjs';
import { element, typeText } from '../ksb/chat-shell.mjs';
import { waitFor } from './scene-time.mjs';

export const surveyTitle = 'Ваше мнение – это важно';
export const surveyQuestion = 'Поделитесь, насколько вы довольны обменом баллов на рубли';
const fullQuestion = surveyQuestion + '. Ваши отзывы помогают нам улучшать удобство и функциональность для вас';
const reasons = ['наличие нужных функций', 'стабильность', 'полнота информации', 'удобство использования'];
const comment = 'Всё хорошо, но нет предела совершенству) Я вообще забыла про эти баллы. Было бы здорово, если бы они обменивались автоматически';
const reminderTitle = 'Увидел ваш отзыв об обмене баллов';
const reminderText = 'Пока автоматического обмена нет, но я могу напоминать вам, когда накопится нужное количество баллов';
const selected = 3;

class SurveyCharacter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = '<div class="mmb-character"></div>';
    this.player = mountIntroCharacter(this);
    this.player.revealEyes();
  }
  disconnectedCallback() {
    this.player.destroy();
  }
}
customElements.define('voc-character', SurveyCharacter);

function cardCopy(title, description) {
  const copy = element('div', 'voc-copy');
  const lines = element('div', 'voc-lines');
  lines.append(element('p', '', description));
  copy.append(element('strong', '', title), lines);
  return copy;
}

function reminderContent() {
  const content = element('div', 'mmb-voc-content');
  content.append(cardCopy(reminderTitle, reminderText),
    element('span', 'mmb-voc-action', 'Настроить напоминание'));
  return content;
}

function ratingContent() {
  const content = element('div', 'mmb-voc-content');
  const row = element('div', 'voc-stars');
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', 'Оценка не выбрана');
  for (let n = 1; n <= 5; n++) {
    const slot = element('div', 'voc-slot');
    const star = element('span', 'voc-star');
    star.append(element('i', ''), element('b', '', String(n)));
    slot.append(star);
    row.append(slot);
  }
  content.append(cardCopy(surveyTitle, surveyQuestion), row);
  return content;
}

function showCard(page, stage) {
  const card = element('section', 'voc-card mmb-voc');
  card.dataset.stage = stage;
  card.setAttribute('aria-label', 'Опрос об обмене баллов');
  const character = document.createElement('voc-character');
  character.setAttribute('aria-hidden', 'true');
  card.append(character, stage === 'rating' ? ratingContent() : reminderContent());
  page.querySelector('.rewards-dashboard-depth').append(card);
  return card;
}

export async function revealSurvey(page, signal, mount) {
  await waitFor(500, signal);
  const card = mount(page);
  await Promise.all([
    motion(card, [{ opacity: 0, scale: .84 }, { opacity: 1, scale: 1 }], 520, signal, 'cubic-bezier(.25,.05,.22,1)'),
    revealChatReply([card.querySelector('.voc-copy')], signal),
  ]);
}

export function openSurvey(page, signal) {
  return revealSurvey(page, signal, target => showCard(target, 'rating'));
}

export function mountReminderOffer(page) {
  return showCard(page, 'reminder');
}

function sparkle(slot, signal, delay) {
  return [30, 90, 150, 210, 270, 330].map(async angle => {
    const spark = document.createElement('span');
    spark.className = 'voc-spark';
    spark.textContent = '✦';
    slot.append(spark);
    const at = radius => `rotate(${angle}deg) translateX(${radius}em) rotate(${-angle}deg)`;
    try {
      await motion(spark, [{ transform: at(1), opacity: 1 }, { transform: at(3.1), opacity: 0 }],
        450, signal, 'cubic-bezier(.5,1,.89,1)', delay);
    } finally { spark.remove(); }
  });
}

export async function rateStars(row, signal) {
  const tasks = [];
  for (const [i, slot] of Array.from(row.children).slice(0, selected).entries()) {
    const star = slot.firstElementChild;
    const picked = i === selected - 1;
    const delay = 65 * i;
    star.classList.add('filled');
    star.classList.toggle('picked', picked);
    tasks.push(
      motion(star.querySelector('i'), [{ opacity: 0 }, { opacity: 1 }], 75, signal, 'linear', delay),
      motion(star.querySelector('b'), [{ color: '#222' }, { color: 'white' }], 75, signal, 'linear', delay),
      motion(star, [{ transform: 'none' }, { transform: 'translateY(-3em) scale(1.38)' },
        { transform: picked ? 'scale(1.28)' : 'none' }], 340, signal, 'ease-in-out', delay),
    );
    if (picked) tasks.push(...sparkle(slot, signal, delay));
  }
  row.setAttribute('aria-label', 'Оценка 3 из 5');
  await Promise.all(tasks);
}

function pollForm() {
  const form = element('div', 'mmb-voc-form');
  const chips = element('div', 'mmb-voc-chips');
  chips.append(...reasons.map(reason => element('span', 'mmb-voc-chip', reason)));
  const entry = element('div', 'mmb-voc-entry');
  entry.setAttribute('aria-label', 'Комментарий');
  form.append(element('strong', 'mmb-voc-prompt', 'Что вас разочаровало?'), chips,
    element('div', 'mmb-voc-label', 'Расскажите подробнее'), entry,
    element('span', 'mmb-voc-action', 'Отправить'));
  return form;
}

const morphEase = 'cubic-bezier(.38,0,.2,1)';

function characterPose(character) {
  const { fontSize, left } = getComputedStyle(character);
  return { fontSize, left };
}

async function expandPoll(card, row, signal) {
  const before = getComputedStyle(card).height;
  const rowStyle = getComputedStyle(row);
  const initialRow = { top: row.offsetTop + 'px', fontSize: rowStyle.fontSize };
  const character = card.querySelector('voc-character');
  const initialCharacter = characterPose(character);
  const content = card.querySelector('.mmb-voc-content');
  const previousCopy = content.querySelector('.voc-copy');
  const expandedCopy = cardCopy(surveyTitle, fullQuestion);
  previousCopy.replaceWith(expandedCopy);
  card.append(previousCopy);
  previousCopy.setAttribute('aria-hidden', 'true');
  previousCopy.style.opacity = '0';
  const details = pollForm();
  content.classList.add('mmb-voc-rated');
  content.append(details);
  card.dataset.stage = 'details';
  await Promise.all([
    motion(card, [{ height: before }, { height: getComputedStyle(card).height }], 580, signal, morphEase),
    motion(character, [initialCharacter, characterPose(character)], 580, signal, morphEase),
    motion(row, [initialRow, { top: rowStyle.top, fontSize: rowStyle.fontSize }], 580, signal, morphEase),
    motion(row.querySelector('.picked'), [{ transform: 'scale(1.28)' }, { transform: 'none' }], 280, signal),
    motion(previousCopy, [{ opacity: 1 }, { opacity: 0 }], 210, signal),
    motion(expandedCopy, [{ opacity: 0 }, { opacity: 1 }], 300, signal, 'ease-out', 80),
    motion(details, [{ opacity: 0 }, { opacity: 1 }], 340, signal, 'ease-out', 220),
  ]);
  previousCopy.remove();
  return details;
}

async function submitPoll(card, signal) {
  const previous = card.querySelector('.mmb-voc-content');
  const next = reminderContent();
  const before = getComputedStyle(card).height;
  const character = card.querySelector('voc-character');
  const initialCharacter = characterPose(character);
  card.append(next);
  card.dataset.stage = 'reminder';
  previous.style.opacity = '0';
  await Promise.all([
    motion(card, [{ height: before }, { height: getComputedStyle(card).height }], 620, signal, morphEase),
    motion(character, [initialCharacter, characterPose(character)], 620, signal, morphEase),
    motion(previous, [{ opacity: 1 }, { opacity: 0 }], 210, signal),
    revealChatReply(next.children, signal, 150, 80),
  ]);
  previous.remove();
}

export async function rateSurvey(page, signal) {
  const card = page.querySelector('.voc-card');
  const row = card.querySelector('.voc-stars');
  await playTapRing(row.children[selected - 1].querySelector('.voc-star'), signal, { stationaryRelease: true, ringOnly: true });
  const player = card.querySelector('voc-character').player;
  player.agree(1, performance.now() / 1000);
  await Promise.all([
    rateStars(row, signal),
    matchMedia('(prefers-reduced-motion: reduce)').matches ? undefined : waitFor(1350, signal),
  ]);
  const form = await expandPoll(card, row, signal);
  await waitFor(600, signal);
  const chip = form.querySelector('.mmb-voc-chip');
  await playTapRing(chip, signal, { stationaryRelease: true, ringOnly: true });
  chip.classList.add('selected');
  await waitFor(600, signal);
  await typeText(form.querySelector('.mmb-voc-entry'), comment, signal);
  await waitFor(300, signal);
  await playTapRing(form.querySelector('.mmb-voc-action'), signal, { stationaryRelease: true, ringOnly: true });
  await submitPoll(card, signal);
}
