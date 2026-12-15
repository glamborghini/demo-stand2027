import { playTapRing } from './login.mjs';
import { mountIntroCharacter } from './character/player.min.mjs';

const media = name => new URL('../media/mmb/intro/' + name, import.meta.url).href;

const flyInEnd = 1.175;
const eyesEnd = flyInEnd + 59 / 60; // Last frame of Alchemy’s 60 fps Logo-to-Idle clip.
// Opening anchors in container units, shared by the keyframes and distance calculation.
const startBelow = 13.3; // cqw below the bottom
const centerHeight = 59; // cqh
const dockX = 24.55; // cqw
const dockY = 21.82; // cqw
// The name appears as docking starts. Rebase the original copy/form beats together.
const openingTrim = 4.98 - eyesEnd;

// Mobile scene beats in seconds, with the editorial holds from the desktop introSceneTimeline.
const holds = [
  [8.03, .3], [8.28, .7], [9.68, .5],
  [11.78, .3], [12.08, .35], [12.38, .35], [12.68, .7], [14.08, .5],
  [15.88, .3], [16.18, .7], [17.58, .5], [22.88, .5],
];
function timeAt(seconds) {
  return holds.reduce((time, [beat, hold]) => time + (seconds >= beat ? hold : 0), seconds - openingTrim);
}
const duration = timeAt(31.08);
const setupArrival = 24.76;
const logoReturn = 29.44;
const winkStart = timeAt(setupArrival);
const winkEnd = timeAt(logoReturn);
const steps = [
  { title: 'Введите код', from: 6.82, until: 10.16, promptAt: 7.16,
    prompt: 'Отправил код в сообщении на +7\u00a0···\u00a0···\u00a082\u201131', replyAt: 8.88, reply: '👌 Отлично, код подходит' },
  { title: 'Установите пароль', from: 10.8, until: 14.48, promptAt: 11.14,
    prompt: 'Замените временный пароль на постоянный', replyAt: 13.28, reply: '🔒 Пароль сохранён' },
  { title: 'Установите кодовое слово', from: 15.18, until: 17.78, promptAt: 15.33,
    prompt: 'Лучше не писать фамилию или другие персональные данные. А вот имя котика вполне подойдёт', replyAt: 16.78, reply: '✅ Кодовое слово сохранено' },
  { title: 'Помогу настроить главный экран', from: 18.23, until: 23.24, promptAt: 18.63,
    prompt: 'Выберите один из вариантов. Потом можно будет поменять', replyAt: 22.41, reply: '👍 Отличный выбор' },
];

function sceneText(step, index) {
  return `<section class="mmb-intro-copy" data-phase="${index}" data-in="${step.from}" data-out="${step.until}">
    <h2>${step.title}</h2><p data-in="${step.promptAt}">${step.prompt}</p>
  </section>`;
}
function replyBubble(step) {
  return `<div class="intro-chat-reply" data-in="${step.replyAt}" role="status">${step.reply}</div>`;
}
function field(label, count, fill) {
  return `<div class="mmb-entry"><span>${label}</span><strong data-in="${fill}">${'•'.repeat(count)}</strong></div>`;
}
function card(id, title, caption) {
  return `<article class="mmb-persona-card" data-card="${id}">
    <h3>${title}</h3><p>${caption}</p>
    <img class="mmb-persona-portrait" src="${media(id + '.webp')}" width="396" height="396" alt="">
    ${id === 'accountant' ? '<span class="mmb-persona-check" data-in="21.85" aria-label="Выбрано">✓</span>' : ''}
  </article>`;
}

export function createIntro() {
  const page = document.createElement('section');
  page.className = 'mmb-intro';
  page.setAttribute('aria-label', 'Первый вход. Настройка главного экрана');
  page.innerHTML = `
    <img class="mmb-intro-bg" src="${media('welcome-gradient.webp')}" alt="">
    <div class="mmb-intro-body">
      <div class="mmb-intro-bank" aria-hidden="true"><img src="${media('bank-disc.svg')}" alt=""><img src="${media('bank-sign.svg')}" alt=""></div>
      <section class="mmb-intro-welcome" data-in="3.43" data-out="4.57"><h2>Добро пожаловать,<br>Анна</h2></section>
      <section class="mmb-intro-copy" data-in="4.98" data-out="6.45"><h2>Я — Альфа-Интеллект</h2></section>
      ${steps.map(sceneText).join('')}
      <div class="mmb-intro-form" data-in="7.8" data-out="${steps[0].until}">
        ${replyBubble(steps[0])}
        <div class="mmb-code" aria-label="Код из шести цифр">${Array.from({ length: 6 }, () => '<i><span data-in="8.1">0</span></i>').join('')}</div>
        <p>Запросить код повторно через <span data-resend-countdown>00:58</span></p>
      </div>
      <div class="mmb-intro-form" data-in="11.6" data-out="${steps[1].until}">
        ${replyBubble(steps[1])}
        ${field('Временный пароль', 8, 11.9)}${field('Новый пароль', 12, 12.2)}${field('Повторите новый пароль', 12, 12.5)}
        <div class="mmb-submit" data-submit="12.8">Сохранить пароль</div>
      </div>
      <div class="mmb-intro-form" data-in="15.7" data-out="${steps[2].until}">
        ${replyBubble(steps[2])}
        ${field('Кодовое слово', 7, 16)}
        <div class="mmb-submit" data-submit="16.3">Сохранить кодовое слово</div>
      </div>
      <div class="mmb-persona-cards" data-in="18.32" data-out="${steps[3].until}">
        ${replyBubble(steps[3])}
        ${card('accountant', 'Бухгалтер', 'Продвинутый интерфейс для работы с финансами')}
        ${card('entrepreneur', 'Предприниматель', 'Лёгкий интерфейс для ведения бизнеса')}
      </div>
      <div class="mmb-intro-setup" data-in="25.3" data-out="26.55"><h2>Настраиваю главный экран…</h2></div>
      <div class="mmb-intro-setup" data-in="26.73" data-out="29.21"><h2>Готовлю приятные бонусы…</h2></div>
      <div class="mmb-intro-rig" data-intro-logo aria-hidden="true">
        <img class="mmb-orb-surface" src="${media('orb-surface@2x.webp')}" alt="">
        <div class="mmb-character"></div>
        <img class="mmb-orb-poster" src="${media('ai-sign.svg')}" alt="">
      </div>
    </div>`;
  for (const element of page.querySelectorAll('[data-in]')) setVisible(element, false);
  return page;
}

function setVisible(element, visible) {
  element.classList.toggle('mmb-shown', visible);
  element.setAttribute('aria-hidden', String(!visible));
}

const ease = 'cubic-bezier(.45,0,.55,1)';
function dockArrivalTime(page) {
  const { width, height } = page.getBoundingClientRect();
  const cqw = width / 100;
  const centerY = height * centerHeight / 100;
  const flyDistance = height + startBelow * cqw - centerY;
  const dockDistance = Math.hypot((50 - dockX) * cqw, centerY - dockY * cqw);
  return eyesEnd + flyInEnd * dockDistance / flyDistance;
}

function orbFrames(dockArrival) {
  // Keep the vector scene at its original layout size. Move its center and
  // scale its rendered surface instead of resizing every child on each frame.
  const pose = (at, x, y, width) => ({
    transform: `translate(${x}, ${y}) translate(-50%, -50%) scale(${width / 89.32})`,
    easing: ease, offset: at / duration,
  });
  const center = (at, y, width) => pose(at, '50cqw', y, width);
  const dock = at => pose(at, `${dockX}cqw`, `${dockY}cqw`, 10.91);
  return [
    center(0, `calc(100cqh + ${startBelow}cqw)`, 89.32),
    center(flyInEnd, `${centerHeight}cqh`, 90),
    center(eyesEnd, `${centerHeight}cqh`, 90),
    dock(dockArrival), dock(timeAt(23.85)),
    center(winkStart, '44cqh', 43), center(timeAt(29.4), '44cqh', 43),
    center(timeAt(29.85), '46cqh', 45), center(timeAt(30.36), '50cqh', 45), center(duration, '50cqh', 45),
  ];
}

export async function playIntro(page, signal) {
  signal.throwIfAborted();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const rig = page.querySelector('.mmb-intro-rig');
  const dockArrival = dockArrivalTime(page);
  const characterHost = rig.querySelector('.mmb-character');
  const timed = Array.from(page.querySelectorAll('[data-in]'));
  delete page.dataset.finished;
  rig.dataset.introLogo = '';
  rig.dataset.pose = 'welcome';
  characterHost.replaceChildren();
  for (const el of timed) setVisible(el, false);
  const character = mountIntroCharacter(rig);
  const local = new AbortController();
  const events = [];
  function cue(at, action, lead = 0) {
    events.push({ time: timeAt(at) - lead, action });
  }
  for (const el of timed) {
    cue(Number(el.dataset.in), () => setVisible(el, true));
    if (el.dataset.out !== undefined) {
      cue(Number(el.dataset.out), () => {
        setVisible(el, false);
        for (const child of el.querySelectorAll('.mmb-shown')) setVisible(child, false);
      });
    }
  }
  const countdown = page.querySelector('[data-resend-countdown]');
  const countdownStart = timeAt(7.8);
  for (let elapsed = 0; countdownStart + elapsed < timeAt(steps[0].until); elapsed++) {
    events.push({ time: countdownStart + elapsed, action: () => {
      countdown.textContent = '00:' + String(58 - elapsed).padStart(2, '0');
    } });
  }
  for (const el of page.querySelectorAll('[data-submit], [data-card="accountant"]')) {
    const beat = el.dataset.submit ? Number(el.dataset.submit) : 21.7;
    cue(beat, sceneTime => {
      // A late frame restores the form, but a tap whose contact beat has passed is stale.
      if (sceneTime >= timeAt(beat)) return;
      void playTapRing(el, local.signal).catch(error => {
        if (!local.signal.aborted) local.abort(error);
      });
    }, .55);
  }
  // One clock drives the logo contour and the orb position through their shared endpoints.
  events.push({ time: eyesEnd, action: () => character.revealEyes() },
    { time: dockArrival, action: () => { rig.dataset.pose = 'dock'; } });
  // Acknowledge the prompt, then close and turn before the first value
  // appears. Keep both eyes closed until the confirmation beat.
  for (const [index, fill] of [8.1, 11.9, 16].entries()) {
    cue(steps[index].from, () => character.lookAt(page.querySelector(`[data-phase="${index}"] h2`)));
    cue(fill, () => character.closeForInput(timeAt(fill) - .6), .6);
  }
  cue(18.32, () => character.lookAt(page.querySelector('[data-card="accountant"]')));
  for (const [i, step] of steps.entries()) {
    cue(step.replyAt, () => character.agree(i + 1, timeAt(step.replyAt)));
  }
  cue(23.85, () => {
    rig.dataset.pose = 'setup';
    character.prepareSetup();
  });
  cue(logoReturn, () => character.returnToLogo());
  events.sort((a, b) => a.time - b.time);
  let frame = 0;
  let wake;
  let movement;
  let completed = false;
  try {
    await new Promise((resolve, reject) => {
      local.signal.addEventListener('abort', () => reject(local.signal.reason), { once: true });
      const stop = () => local.abort(signal.reason);
      signal.addEventListener('abort', stop, { once: true, signal: local.signal });
      const start = Number(document.timeline.currentTime ?? performance.now());
      function syncMotion() {
        try {
          movement?.cancel();
          movement = null;
          if (!preference.matches) {
            movement = rig.animate(orbFrames(dockArrival), { duration: duration * 1000, fill: 'both' });
            movement.startTime = start;
          }
          clearTimeout(wake);
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(tick);
        } catch (error) {
          reject(error);
        }
      }
      preference.addEventListener('change', syncMotion, { signal: local.signal });
      syncMotion();
      let next = 0;
      function tick(now) {
        try {
          const sec = Math.max(0, (now - start) / 1000);
          while (next < events.length && events[next].time <= sec) events[next++].action(sec);
          const duringOpening = sec >= flyInEnd && sec < eyesEnd;
          if (duringOpening) character.showOpeningEyes(preference.matches ? 1 : (sec - flyInEnd) / (eyesEnd - flyInEnd));
          character.updatePrivacyEyes(sec, preference.matches);
          const duringWink = sec >= winkStart && sec < winkEnd;
          if (duringWink) {
            character.showSetupEyes(preference.matches ? 0 : (sec - winkStart) / (winkEnd - winkStart));
          }
          if (sec >= duration) return resolve();
          const nextMotion = sec < flyInEnd ? flyInEnd : sec < winkStart ? winkStart : duration;
          const nextCue = Math.min(events[next]?.time ?? duration, nextMotion);
          const delay = start + nextCue * 1000 - performance.now();
          const animating = !preference.matches && (duringOpening || duringWink || rig.hasAttribute('data-private-eyes'));
          // Wake ahead of the next cue and use the frame clock for the exact beat.
          if (animating || delay <= 32) frame = requestAnimationFrame(tick);
          else wake = setTimeout(() => { frame = requestAnimationFrame(tick); }, delay - 32);
        } catch (error) {
          reject(error);
        }
      }
    });
    completed = true;
  } finally {
    local.abort();
    clearTimeout(wake);
    cancelAnimationFrame(frame);
    movement?.cancel();
    // The live component is no longer needed, but the outgoing fade needs its
    // last painted vectors. Keep a static snapshot until the player replaces it.
    const still = completed ? characterHost.firstElementChild?.cloneNode(true) : null;
    character.destroy();
    if (still) characterHost.append(still);
    for (const el of timed) setVisible(el, false);
    if (completed) page.dataset.finished = '';
  }
}
