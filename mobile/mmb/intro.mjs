import { playTapRing } from './login.mjs';
import { mountIntroCharacter } from './character/player.min.mjs';

const media = name => new URL('../media/mmb/intro/' + name, import.meta.url).href;

// Script beats and editorial holds from the desktop MMB introSceneTimeline.
const holds = [
  [13.75, .3], [14, .7], [15.4, .5],
  [17.5, .3], [17.8, .35], [18.1, .35], [18.4, .7], [19.8, .5],
  [21.6, .3], [21.9, .7], [23.3, .5], [28.6, .5],
];
function timeAt(seconds) {
  return holds.reduce((time, [beat, hold]) => time + (seconds >= beat ? hold : 0), seconds);
}
const duration = timeAt(36.8);
const steps = [
  { title: 'Введите код', from: 11.69, until: 15.88, promptAt: 12.88,
    prompt: 'Отправил код в сообщении на +7 ··· ··· 82-31', replyAt: 14.6, reply: 'Отлично, код подходит' },
  { title: 'Установите пароль', from: 16.52, until: 20.2, promptAt: 16.86,
    prompt: 'Вы вошли с временным паролем. Для безопасности создайте новый.', replyAt: 19, reply: 'Принято, спасибо' },
  { title: 'Установите кодовое слово', from: 20.9, until: 23.5, promptAt: 21.05,
    prompt: 'Лучше не писать фамилию или другие персональные данные. А вот имя котика вполне подойдёт.', replyAt: 22.5, reply: 'Супер, сохранил' },
  { title: 'Помогу настроить главный экран', from: 23.95, until: 28.96, promptAt: 24.35,
    prompt: 'Выберите один из вариантов. Потом можно будет поменять', replyAt: 28.13, reply: 'Отличный выбор' },
];

function sceneText(step, index) {
  return `<section class="mmb-intro-copy" data-phase="${index}" data-in="${step.from}" data-out="${step.until}">
    <h2>${step.title}</h2><p data-in="${step.promptAt}">${step.prompt}</p>
    <p class="mmb-success" data-in="${step.replyAt}">${step.reply}</p>
  </section>`;
}
function field(label, count, fill) {
  return `<div class="mmb-entry"><span>${label}</span><strong data-in="${fill}">${'•'.repeat(count)}</strong></div>`;
}
function card(id, title, caption) {
  return `<article class="mmb-persona-card" data-card="${id}">
    <h3>${title}</h3><p>${caption}</p>
    <img class="mmb-persona-portrait" src="${media(id + '.webp')}" width="396" height="396" alt="">
    ${id === 'accountant' ? '<span class="mmb-persona-check" data-in="27.57" aria-label="Выбрано">✓</span>' : ''}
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
      <section class="mmb-intro-welcome" data-in="5.43" data-out="6.57"><h2>Добро пожаловать,<br>Анна</h2></section>
      <section class="mmb-intro-copy" data-in="6.98" data-out="8.45"><h2>Я — Альфа-Интеллект</h2></section>
      ${steps.map(sceneText).join('')}
      <div class="mmb-intro-form" data-in="13.52" data-out="14.92">
        <div class="mmb-code" aria-label="Код из шести цифр">${Array.from({ length: 6 }, () => '<i><span data-in="13.82">0</span></i>').join('')}</div>
        <p>Запросить повторно 00:58</p>
      </div>
      <div class="mmb-intro-form" data-in="17.32" data-out="19.32">
        ${field('Временный пароль', 8, 17.62)}${field('Новый пароль', 12, 17.92)}${field('Повторите новый пароль', 12, 18.22)}
        <div class="mmb-submit" data-submit="18.52">Сохранить пароль</div>
      </div>
      <div class="mmb-intro-form" data-in="21.42" data-out="22.82">
        ${field('Кодовое слово', 7, 21.72)}
        <div class="mmb-submit" data-submit="22.02">Сохранить кодовое слово</div>
      </div>
      <div class="mmb-persona-cards" data-in="24.04" data-out="29">
        ${card('accountant', 'Бухгалтер', 'Продвинутый интерфейс для работы с финансами')}
        ${card('entrepreneur', 'Предприниматель', 'Лёгкий интерфейс для ведения бизнеса')}
      </div>
      <div class="mmb-intro-setup" data-in="31.02" data-out="32.27"><h2>Настраиваю главный экран…</h2></div>
      <div class="mmb-intro-setup" data-in="32.45" data-out="34.93"><h2>Готовлю приятные бонусы…</h2></div>
      <div class="mmb-intro-rig" data-bank aria-hidden="true">
        <img class="mmb-orb-surface" src="${media('orb-surface@2x.webp')}" alt="">
        <div class="mmb-character"></div><div class="mmb-bank-morph"></div>
        <img class="mmb-orb-poster" src="${media('bank-sign.svg')}" alt="">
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
function orbFrames() {
  // Keep the vector scene at its original layout size. Move its center and
  // scale its rendered surface instead of resizing every child on each frame.
  const pose = (at, x, y, width) => ({
    transform: `translate(${x}, ${y}) translate(-50%, -50%) scale(${width / 89.32})`,
    easing: ease, offset: timeAt(at) / duration,
  });
  const center = (at, y, width) => pose(at, '50cqw', y, width);
  const dock = at => pose(at, '24.55cqw', '21.82cqw', 10.91);
  return [
    center(0, 'calc(100cqh + 13.3cqw)', 89.32),
    center(1.675, '56cqh', 90), center(2.335, '54cqh', 85),
    center(4.36, '54cqh', 85), center(6, '59cqh', 90),
    center(6.5, '59cqh', 90), dock(8.46), dock(29.57),
    center(30.48, '44cqh', 43), center(35.12, '44cqh', 43),
    center(35.57, '46cqh', 45), center(36.08, '50cqh', 45), center(36.8, '50cqh', 45),
  ];
}

export async function playIntro(page, signal) {
  signal.throwIfAborted();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const rig = page.querySelector('.mmb-intro-rig');
  const characterHost = rig.querySelector('.mmb-character');
  const timed = Array.from(page.querySelectorAll('[data-in]'));
  delete page.dataset.finished;
  rig.dataset.bank = '';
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
  for (const el of page.querySelectorAll('[data-submit], [data-card="accountant"]')) {
    const beat = el.dataset.submit ? Number(el.dataset.submit) : 27.42;
    cue(beat, () => {
      void playTapRing(el, local.signal).catch(error => {
        if (!local.signal.aborted) local.abort(error);
      });
    }, .55);
  }
  cue(4.02, () => character.revealEyes());
  cue(8.46, () => { rig.dataset.pose = 'dock'; });
  // Acknowledge the prompt, then close and turn before the first value
  // appears. Keep both eyes closed until the confirmation beat.
  for (const [index, fill] of [13.82, 17.62, 21.72].entries()) {
    cue(steps[index].from, () => character.lookAt(page.querySelector(`[data-phase="${index}"] h2`)));
    cue(fill, () => character.closeForInput(timeAt(fill) - .6), .6);
  }
  cue(24.04, () => character.lookAt(page.querySelector('[data-card="accountant"]')));
  for (const [i, step] of steps.entries()) {
    cue(step.replyAt, () => character.agree(i + 1, timeAt(step.replyAt)));
  }
  cue(29.57, () => {
    rig.dataset.pose = 'setup';
    character.lookAt(null);
  });
  cue(35.16, () => character.returnToLogo());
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
            movement = rig.animate(orbFrames(), { duration: duration * 1000, fill: 'both' });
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
      let bankFrame;
      function tick(now) {
        try {
          const sec = Math.max(0, (now - start) / 1000);
          if (sec <= 4.02) {
            const logoFrame = preference.matches ? (sec >= 3.52 ? 29 : 0) : Math.max(0, (sec - 3.52) * 60);
            if (logoFrame !== bankFrame) character.showBankFrame(logoFrame);
            bankFrame = logoFrame;
          }
          while (next < events.length && events[next].time <= sec) events[next++].action();
          character.updatePrivacyEyes(sec, preference.matches);
          if (sec >= duration) return resolve();
          const nextCue = Math.min(events[next]?.time ?? duration, sec < 3.52 ? 3.52 : duration);
          const delay = start + nextCue * 1000 - performance.now();
          const animating = !preference.matches && ((sec >= 3.52 && sec < 4.02) || rig.hasAttribute('data-private-eyes'));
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
