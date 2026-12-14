import { afterExchange } from './account-balance.mjs';
import { createDashboard } from './dashboard.mjs';
import { mountIntroCharacter } from './character/player.min.mjs';
import { motion } from './rewards-chat.mjs';
import { playTapRing } from './login.mjs';
import { waitFor } from './scene-time.mjs';

export const surveyTitle = 'Ваше мнение – это важно';
export const surveyQuestion = 'Поделитесь, насколько вы довольны обменом баллов на рубли';
const reply = 'Спасибо за оценку! Учтём её, когда будем улучшать обмен баллов.';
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

function showCard(page, answered) {
  const card = document.createElement('section');
  card.className = 'voc-card';
  card.setAttribute('aria-label', 'Опрос об обмене баллов');
  card.toggleAttribute('data-reply', answered);
  card.innerHTML = `<voc-character aria-hidden="true"></voc-character>
    <div class="voc-copy"><strong>${surveyTitle}</strong>
    <div class="voc-lines" aria-live="polite"><p>${answered ? reply : surveyQuestion}</p></div></div>
    <div class="voc-stars" role="img" aria-label="Оценка не выбрана" ${answered ? 'hidden' : ''}>
    ${[1,2,3,4,5].map(n => `<div class="voc-slot"><span class="voc-star"><i></i><b>${n}</b></span></div>`).join('')}</div>`;
  page.append(card);
  return card;
}

export function createSurveyPage(answered) {
  const page = createDashboard(afterExchange);
  showCard(page, answered);
  return page;
}

export async function revealSurvey(page, signal, mount) {
  await waitFor(500, signal);
  const card = mount(page);
  await motion(card, [{ opacity: 0, scale: .84 }, { opacity: 1, scale: 1 }], 520, signal, 'cubic-bezier(.25,.05,.22,1)');
}

export function openSurvey(page, signal) {
  return revealSurvey(page, signal, target => showCard(target, false));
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

// Read the browser's line breaks before replacing either paragraph's content.
function splitLines(paragraph) {
  const range = document.createRange();
  const lines = [];
  let top;
  for (const node of paragraph.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    for (const match of node.textContent.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const wordTop = range.getBoundingClientRect().top;
      if (!lines.length || Math.abs(wordTop - top) > 1) {
        lines.push([]);
        top = wordTop;
      }
      lines.at(-1).push(match[0]);
    }
  }
  const spans = lines.map(words => {
    const span = document.createElement('span');
    span.textContent = words.join(' ');
    return span;
  });
  paragraph.replaceChildren(...spans);
  return spans;
}

const lineEase = 'cubic-bezier(.22,.65,.3,1)';
const lineStagger = 85;
function animateLines(lines, entering, start, signal) {
  const visible = { opacity: 1, transform: 'translateY(0)' };
  const hidden = { opacity: 0, transform: `translateY(${entering ? .35 : -.25}em)` };
  return lines.map((line, index) => {
    line.style.opacity = entering ? 1 : 0;
    return motion(line, entering ? [hidden, visible] : [visible, hidden],
      entering ? 480 : 340, signal, lineEase, start + lineStagger * index);
  });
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
  await motion(row, [{ opacity: 1 }, { opacity: 0 }], 240, signal);
  row.hidden = true;
  const previous = card.querySelector('p');
  const next = document.createElement('p');
  next.innerHTML = reply;
  previous.setAttribute('aria-hidden', 'true');
  previous.after(next);
  const from = getComputedStyle(card).height;
  card.setAttribute('data-reply', '');
  const outgoing = splitLines(previous);
  const incoming = splitLines(next);
  await Promise.all([
    motion(card, [{ height: from }, { height: getComputedStyle(card).height }], 480, signal, lineEase),
    ...animateLines(outgoing, false, 0, signal),
    ...animateLines(incoming, true, 200, signal),
  ]);
  previous.remove();
  next.innerHTML = reply;
}

export async function closeSurvey(page, signal) {
  const card = page.querySelector('.voc-card');
  await motion(card, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: .84 }], 400, signal);
  card.remove();
}
