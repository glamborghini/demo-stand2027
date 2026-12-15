import { revealChatReply } from '../chat-reply.mjs';
import { motion, waitFor } from '../mmb/scene-time.mjs';
import { rateStars, revealSurvey, surveyTitle } from '../mmb/voc.mjs';
import { element, revealGroups, tap, typeText } from './chat-shell.mjs';

const surveyQuestion = 'Насколько удобно было получить выписку по всем счетам?';
const comment = 'Не смогла найти в выписке операции по депозитному счёту';
const helpText = 'Вижу, что вы не нашли операции по депозиту. Давайте проверим параметры и сформируем выписку';

function starRow(answered) {
  const row = element('div', 'voc-stars');
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', answered ? 'Оценка 3 из 5' : 'Оценка не выбрана');
  for (let i = 1; i <= 5; i++) {
    const slot = element('div', 'voc-slot');
    const star = element('span', 'voc-star');
    star.classList.toggle('filled', answered && i <= 3);
    star.classList.toggle('picked', answered && i === 3);
    star.append(element('i', ''), element('b', '', String(i)));
    slot.append(star);
    row.append(slot);
  }
  return row;
}

function form() {
  const group = element('div', 'ksb-voc-form');
  const label = element('div', 'ksb-voc-label', 'Расскажите подробнее');
  const field = element('div', 'ksb-voc-entry');
  field.setAttribute('aria-label', 'Комментарий');
  const send = element('span', 'ksb-voc-action', 'Отправить');
  group.append(label, field, send);
  return group;
}

function cardContent(stage) {
  const help = stage === 'help';
  const content = element('div', 'ksb-voc-content');
  const copy = element('div', 'voc-copy');
  const lines = element('div', 'voc-lines');
  lines.append(element('p', '', help ? helpText : surveyQuestion));
  copy.append(element('strong', '', help ? 'Альфа-Интеллект готов помочь' : surveyTitle), lines);
  content.append(copy);
  if (help) content.append(element('span', 'ksb-voc-action', 'Перейти в чат'));
  else {
    content.append(starRow(stage === 'comment'));
    if (stage === 'comment') content.append(form());
  }
  return content;
}

export function mountSurvey(page, stage) {
  const card = element('section', 'voc-card ksb-voc');
  card.dataset.stage = stage;
  card.setAttribute('aria-label', surveyTitle);
  card.append(document.createElement('voc-character'), cardContent(stage));
  page.append(card);
  return card;
}

export function openSurvey(page, signal) {
  return revealSurvey(page, signal, target => mountSurvey(target, 'rate'));
}

export async function rateSurvey(page, signal) {
  const card = page.querySelector('.ksb-voc');
  const row = card.querySelector('.voc-stars');
  await tap(row.children[2], signal);
  const character = card.querySelector('voc-character').player;
  character.agree(1, performance.now() / 1000);
  await rateStars(row, signal);
  await waitFor(520, signal);
  const from = getComputedStyle(card).height;
  const rowTop = getComputedStyle(row).top;
  const picked = row.querySelector('.picked');
  const starTransform = getComputedStyle(picked).transform;
  card.dataset.stage = 'comment';
  const details = form();
  card.querySelector('.ksb-voc-content').append(details);
  await Promise.all([
    motion(card, [{ height: from }, { height: getComputedStyle(card).height }], 520, signal),
    motion(row, [{ top: rowTop }, { top: getComputedStyle(row).top }], 520, signal),
    motion(picked, [{ transform: starTransform }, { transform: 'none' }], 280, signal),
    revealGroups(details.children, signal),
  ]);
}

export async function submitSurvey(page, signal) {
  const card = page.querySelector('.ksb-voc');
  const content = card.querySelector('.ksb-voc-content');
  await typeText(content.querySelector('.ksb-voc-entry'), comment, signal);
  await tap(content.querySelector('.ksb-voc-action'), signal);
  const from = getComputedStyle(card).height;
  await motion(content, [{ opacity: 1 }, { opacity: 0 }], 260, signal);
  const next = cardContent('help');
  content.replaceWith(next);
  card.dataset.stage = 'help';
  await Promise.all([
    motion(card, [{ height: from }, { height: getComputedStyle(card).height }], 520, signal),
    revealChatReply(next.children, signal),
  ]);
}
