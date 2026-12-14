import { mountIntroCharacter } from '../mmb/character/player.min.mjs';
import { playTapRing } from '../mmb/login.mjs';

const art = file => new URL('../media/ksb/onboarding/' + file, import.meta.url).href;
const introMark = new URL('../media/mmb/intro/ai-sign.svg', import.meta.url).href;

const setupAt = 20.75;
const setupDuration = 700 / 100; // Native frames and frame rate of alfie-setup-eyes.json.
const logoAt = setupAt + setupDuration;
const endTime = logoAt + .8;

const benefits = [
  ['Управляйте группой компаний', 'Подписывайте документы и платежи, узнавайте всё о тарифах подключённых продуктов.'],
  ['Следите за статусами ваших заявок', 'Актуальный статус сделки — без звонков и визитов в офис.'],
  ['Индивидуальные предложения', 'Только те продукты, которые подходят вашему бизнесу.'],
  ['Чат с вашим менеджером', 'Решайте любые вопросы в чате с личным менеджером.'],
];

function roleCard(type, title, copy) {
  return `<article class="ksb-role-card" data-role="${type}">
    ${type === 'boss' ? `<span class="ksb-boss-label" aria-label="Альфа-Босс"><i></i><b></b></span>` : ''}
    <h3>${title}</h3><p>${copy}</p><img src="${art(type + '.webp')}" alt="">
  </article>`;
}

export function createOnboarding() {
  const page = document.createElement('section');
  page.className = 'mmb-intro ksb-intro';
  page.setAttribute('aria-label', 'Первый вход — Альфа-Босс');
  page.innerHTML = `
    <div class="mmb-intro-bank"><img src="${art('bank-disc.svg')}" alt=""><img src="${art('bank-sign.svg')}" alt=""></div>
    <strong class="ksb-intro-mode" data-in="19.9">Альфа-Босс</strong>
    <section class="ksb-intro-heading" data-in=".55" data-out="3.3"><h2>Добро пожаловать,<br>Анна</h2></section>
    <section class="ksb-intro-heading" data-in="3.5" data-out="8.05">
      <h2>Для кого настроить<br>интернет-банк?</h2>
      <p>Настроим интерфейс под ваши задачи.<br>Выбор можно изменить позднее</p>
    </section>
    <section class="ksb-role-cards" data-in="3.95" data-out="8.05">
      ${roleCard('boss', 'Для руководителя', 'Делегируйте задачи, следите за финансами и решайте любые вопросы в чате с менеджером')}
      ${roleCard('expert', 'Для эксперта', 'Ведите операционный учёт, готовьте документы, отправляйте ведомости и платежи')}
    </section>
    <div class="ksb-intro-submit" data-in="4.25" data-out="8.05" data-continue>Продолжить</div>
    <section class="ksb-intro-heading" data-in="8.4" data-out="14.8">
      <h2>Повысьте защиту</h2><p>Надёжнее и безопаснее, когда у сотрудника есть свой доступ. Укажите телефон — отправлю ему приглашение.</p>
    </section>
    <section class="ksb-phone-form" data-in="9.05" data-out="14.8">
      <div class="intro-chat-reply" data-in="12.6" role="status">Я отправил приглашение. После того, как сотрудник его примет, добавлю его в систему.</div>
      <label>Телефон<strong data-phone></strong></label><div data-phone-send aria-label="Отправить">→</div>
    </section>
    <section class="ksb-benefits" data-in="15.1" data-out="19.8"><h2>Встречайте,<br>Альфа-Босс</h2>
      <div>${benefits.map(([title, copy]) => `<article><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div>
    </section>
    <div class="ksb-intro-submit ksb-enter" data-in="15.7" data-out="19.8"><span>Перейти в Альфа-Босс</span><i>→</i></div>
    <section class="mmb-intro-setup" data-in="20.7" data-out="${logoAt + .1}"><h2>Настраиваю главный<br>экран…</h2></section>
    <div class="mmb-intro-rig" data-intro-logo aria-hidden="true">
      <div class="ksb-orb-surface"><img src="${art('orb-light.svg')}" alt=""><img src="${art('orb-reflection.svg')}" alt=""></div>
      <div class="mmb-character"></div><img class="mmb-orb-poster" src="${introMark}" alt="">
    </div>`;
  return page;
}

const flyIn = 1.175;
const openingEyesAt = flyIn + .35;
const eyesEnd = openingEyesAt + 59 / 60;
function rigFrames(dockTime) {
  const frame = (time, x, y, scale) => ({
    transform: `translate(${x},${y}) translate(-50%,-50%) scale(${scale})`,
    easing: 'cubic-bezier(.45,0,.55,1)', offset: time / endTime,
  });
  const center = time => frame(time, '50cqw', '55cqh', 1);
  const dock = time => frame(time, '27.48cqw', 'var(--ksb-dock-y)', 'var(--ksb-dock-scale)');
  const setup = time => frame(time, '50cqw', 'var(--ksb-setup-y)', 'var(--ksb-setup-scale)');
  return [frame(0, '50cqw', 'calc(100cqh + 13.3cqw)', 1), center(flyIn), center(eyesEnd),
    dock(dockTime), dock(19.8), setup(setupAt), setup(logoAt), frame(endTime, '50cqw', '50cqh', 45 / 89.32)];
}

export async function playOnboarding(page, signal) {
  signal.throwIfAborted();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const rig = page.querySelector('.mmb-intro-rig');
  const character = mountIntroCharacter(rig);
  const role = page.querySelector('[data-role="boss"]');
  const phone = page.querySelector('[data-phone]');
  const fields = [...page.querySelectorAll('[data-in]')];
  const {width, height} = page.getBoundingClientRect();
  const dockY = page.querySelector('.ksb-intro-heading').offsetTop / 2;
  const distance = Math.hypot(.2252 * width, .55 * height - dockY);
  const dockTime = eyesEnd + flyIn * distance / (.45 * height + .133 * width);
  let frameId, wake, movement;
  const local = new AbortController();
  function tap(at, target) {
    return [at, sec => {
      // On resume, restore the form but skip a tap whose contact beat has passed.
      if (sec >= at + .55) return;
      void playTapRing(target, local.signal).catch(error => local.abort(error));
    }];
  }
  const cues = [
    [eyesEnd, () => character.revealEyes()],
    [dockTime, () => { rig.dataset.pose = 'dock'; character.lookAt(role); }],
    tap(5.45, role),
    [6, () => { role.classList.add('selected'); character.agree(1, 6); }],
    tap(7.3, page.querySelector('[data-continue]')),
    [8.6, () => character.lookAt(phone)],
    [9.85, () => character.closeForInput(9.85)],
    tap(11.65, page.querySelector('[data-phone-send]')),
    [12.5, () => { character.agree(2, 12.5); page.querySelector('[data-phone-send]').textContent = '✓'; }],
    [15.3, () => character.lookAt(page.querySelector('.ksb-enter'))],
    [18.3, () => page.querySelector('.ksb-enter').classList.add('swiping')],
    [19.8, () => { rig.dataset.pose = 'setup'; character.prepareSetup(); }],
    [logoAt, () => character.returnToLogo()],
  ];
  for (const field of fields) {
    const setVisible = visible => {
      field.classList.toggle('mmb-shown', visible);
      field.setAttribute('aria-hidden', String(!visible));
    };
    setVisible(false);
    cues.push([Number(field.dataset.in), () => setVisible(true)],
      [Number(field.dataset.out ?? endTime), () => setVisible(false)]);
  }
  const phoneNumber = '+7 (926) 322-65-67';
  for (let length = 1; length <= phoneNumber.length; length++) {
    cues.push([10.4 + length / 15, () => { phone.textContent = phoneNumber.slice(0, length); }]);
  }
  cues.sort(([a], [b]) => a - b);
  let next = 0;
  let completed = false;
  try {
    await new Promise((resolve, reject) => {
      const start = Number(document.timeline.currentTime ?? performance.now());
      local.signal.addEventListener('abort', () => reject(local.signal.reason), { once: true });
      signal.addEventListener('abort', () => local.abort(signal.reason), { once: true, signal: local.signal });
      function syncMotion() {
        try {
          movement?.cancel();
          movement = null;
          if (!preference.matches) {
            movement = rig.animate(rigFrames(dockTime), { duration: endTime * 1000, fill: 'both' });
            movement.startTime = start;
          }
          clearTimeout(wake);
          cancelAnimationFrame(frameId);
          frameId = requestAnimationFrame(tick);
        } catch (error) {
          reject(error);
        }
      }
      function tick(now) {
        try {
          const sec = (now - start) / 1000;
          while (next < cues.length && cues[next][0] <= sec) cues[next++][1](sec);
          const opening = sec >= openingEyesAt && sec < eyesEnd;
          const setup = sec >= setupAt && sec < logoAt;
          const reduced = preference.matches;
          if (opening) character.showOpeningEyes(reduced ? 1 : (sec - openingEyesAt) / (eyesEnd - openingEyesAt));
          character.updatePrivacyEyes(sec, reduced);
          if (setup) character.showSetupEyes(reduced ? 0 : (sec - setupAt) / setupDuration);
          if (sec >= endTime) return resolve();

          // The orb moves on its own timeline. Wake just before the next cue or eye animation.
          const nextMotion = sec < openingEyesAt ? openingEyesAt : sec < setupAt ? setupAt : endTime;
          const nextCue = Math.min(cues[next]?.[0] ?? endTime, nextMotion);
          const delay = start + nextCue * 1000 - performance.now();
          const animating = !reduced && (opening || setup || rig.hasAttribute('data-private-eyes'));
          if (animating || delay <= 32) frameId = requestAnimationFrame(tick);
          else wake = setTimeout(() => { frameId = requestAnimationFrame(tick); }, delay - 32);
        } catch (error) {
          reject(error);
        }
      }
      preference.addEventListener('change', syncMotion, { signal: local.signal });
      syncMotion();
    });
    completed = true;
  } finally {
    local.abort();
    clearTimeout(wake);
    cancelAnimationFrame(frameId);
    movement?.cancel();
    character.destroy();
    if (completed) {
      page.dataset.finished = '';
      rig.dataset.introLogo = '';
      delete rig.dataset.pose;
    }
  }
}
