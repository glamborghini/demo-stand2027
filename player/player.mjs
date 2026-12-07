import { roles, vocSteps } from './catalog.mjs';
import { createPlaybackButton } from './controls.mjs';
import { detectDevice } from './device.mjs';
import { connectFooterGlass } from './footer-glass.mjs';
import { createRoleBackdrop, createRolePicker } from './role-picker.mjs';

const device = detectDevice(navigator);
const layout = device === 'phone' ? 'mobile' : 'desktop';
document.documentElement.dataset.layout = layout;

const views = {
  roles: document.querySelector('#roles'),
  playback: document.querySelector('#playback'),
};
const playbackTitle = document.querySelector('#playback-title');
const playbackFooter = document.querySelector('.playback-footer');
const playbackAvatar = playbackFooter.querySelector('.playback-avatar img');
const playbackSegment = playbackFooter.querySelector('.playback-segment');
const frame = document.querySelector('.frame');
const loadMessage = document.querySelector('.load-message');
const loadStatus = loadMessage.querySelector('[role="status"]');
const retryButton = document.querySelector('.retry-button');
const progress = document.querySelector('.progress');

const playbackBack = createPlaybackButton('back');
const nextButton = createPlaybackButton('next');
document.querySelector('.playback-controls').append(playbackBack, nextButton);

const rolePicker = createRolePicker(views.roles, roles, startPlayback);
rolePicker.select(roles[0]);
rolePicker.afterOpening();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const fadeDuration = 150;

let currentView = views.roles;
let playback;
let selectFooterRole;
let switchingView = false;
let vocModule;
let vocStyles;
let vocModuleFailures = 0;
let vocStyleFailures = 0;

function show(view, focusTarget = view.querySelector('h1')) {
  for (const section of Object.values(views)) section.hidden = section !== view;
  currentView = view;
  window.scrollTo(0, 0);
  view.inert = switchingView;
  if (!switchingView) focusTarget.focus({ preventScroll: true });
  return focusTarget;
}

function fade(element, entering) {
  if (reducedMotion.matches) return;
  return element.animate(
    { opacity: entering ? [0, 1] : [1, 0] },
    { duration: fadeDuration, easing: 'ease-in-out' },
  ).finished;
}

async function switchView(update) {
  const previous = currentView;
  switchingView = true;
  previous.inert = true;
  let focusTarget;
  try {
    await fade(previous, false);
    focusTarget = update();
    await fade(currentView, true);
  } finally {
    previous.inert = false;
    currentView.inert = false;
    switchingView = false;
    focusTarget?.focus({ preventScroll: true });
  }
}

function showRoles(role) {
  playback?.scene?.destroy();
  playback = undefined;
  frame.replaceChildren();
  rolePicker.select(role);
  const focusTarget = show(views.roles, rolePicker.cardFor(role));
  rolePicker.afterOpening();
  return focusTarget;
}

function createTitle(role) {
  const title = document.createElement('div');
  title.className = 'voc-title';
  const backdrop = createRoleBackdrop(role);
  backdrop.classList.add('is-current');
  const label = document.createElement('h2');
  label.textContent = vocSteps[0];
  title.append(backdrop, label);
  return title;
}

function updateStep(session, index) {
  session.index = index;
  const title = vocSteps[index];
  const isLast = index === vocSteps.length - 1;
  views.playback.dataset.step = String(index + 1);
  playbackTitle.textContent = title;
  progress.textContent = `${title}, ${index + 1} из ${vocSteps.length}`;
  nextButton.classList.toggle('nav-finish', isLast);
  nextButton.setAttribute('aria-label', isLast ? 'Завершить' : 'Далее');
}

function setPlaybackBusy(session, busy) {
  session.busy = busy;
  for (const button of [playbackBack, nextButton]) {
    if (busy) button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');
  }
}

function loadVocModule() {
  if (!vocModule) {
    const url = new URL(`./voc/${layout}.mjs`, import.meta.url);
    if (vocModuleFailures) url.searchParams.set('retry', vocModuleFailures);
    vocModule = import(url).catch((error) => {
      // A module fetch failure is cached for its URL until the page reloads.
      vocModuleFailures++;
      vocModule = undefined;
      throw error;
    });
  }
  return vocModule;
}

function loadVocStyles() {
  if (!vocStyles) {
    const url = new URL(`./voc/${layout}.css`, import.meta.url);
    if (vocStyleFailures) url.searchParams.set('retry', vocStyleFailures);
    vocStyles = new Promise((resolve, reject) => {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = url.href;
      stylesheet.addEventListener('load', resolve, { once: true });
      stylesheet.addEventListener('error', () => {
        stylesheet.remove();
        vocStyleFailures++;
        vocStyles = undefined;
        reject(new Error(`Could not load stylesheet: ${url.href}`));
      }, { once: true });
      document.head.append(stylesheet);
    });
  }
  return vocStyles;
}

async function startPlayback(role) {
  if (switchingView) return;
  const title = createTitle(role);
  const session = { role, title, index: 0, busy: false, failedStep: null };
  playback = session;
  playbackAvatar.src = role.avatar;
  playbackAvatar.alt = role.title;
  playbackAvatar.parentElement.dataset.role = role.id;
  playbackSegment.textContent = role.segment;
  loadMessage.hidden = true;
  updateStep(session, 0);
  frame.replaceChildren(title);

  await switchView(() => {
    const focusTarget = show(views.playback);
    selectFooterRole ??= connectFooterGlass(playbackFooter);
    selectFooterRole(role);
    return focusTarget;
  });
}

async function showVocStep(session, index) {
  const forward = index > session.index;
  if (index === 0) {
    await fade(session.surface, false);
    session.scene.destroy();
    session.scene = null;
    session.surface.remove();
    session.surface = null;
    session.title.hidden = false;
    await fade(session.title, true);
    return;
  }

  if (session.scene) {
    await session.scene.showStep(index - 1, { animate: forward });
    return;
  }

  // Size the new scene inside the stage while the title still covers it.
  const [{ mountVoc }] = await Promise.all([loadVocModule(), loadVocStyles()]);
  const surface = document.createElement('div');
  surface.className = 'voc-scene';
  surface.style.visibility = 'hidden';
  frame.append(surface);
  let scene;
  try {
    scene = mountVoc(surface);
    await scene.showStep(index - 1, { animate: false });
  } catch (error) {
    scene?.destroy();
    surface.remove();
    throw error;
  }

  session.scene = scene;
  session.surface = surface;
  await fade(session.title, false);
  session.title.hidden = true;
  surface.style.removeProperty('visibility');
  await fade(surface, true);
}

async function requestStep(index) {
  const session = playback;
  if (!session || session.busy || switchingView) return;

  loadMessage.hidden = true;
  session.failedStep = null;
  setPlaybackBusy(session, true);

  try {
    await showVocStep(session, index);
    updateStep(session, index);
  } catch (error) {
    session.failedStep = index;
    loadStatus.textContent = `Не удалось открыть этап «${vocSteps[index]}»`;
    loadMessage.hidden = false;
    console.error('VoC playback failed', error);
  } finally {
    setPlaybackBusy(session, false);
  }
}

function finishPlayback() {
  const { role } = playback;
  return switchView(() => {
    rolePicker.markViewed(role);
    return showRoles(role);
  });
}

playbackBack.addEventListener('click', () => {
  if (!playback || playback.busy || switchingView) return;
  if (playback.index === 0) {
    const { role } = playback;
    void switchView(() => showRoles(role));
  } else {
    void requestStep(playback.index - 1);
  }
});
retryButton.addEventListener('click', () => {
  if (playback?.failedStep != null) void requestStep(playback.failedStep);
});
nextButton.addEventListener('click', () => {
  if (!playback || playback.busy || switchingView) return;
  if (playback.index === vocSteps.length - 1) {
    void finishPlayback();
  } else {
    void requestStep(playback.index + 1);
  }
});

if (device === 'tablet' || device === 'phone') {
  const blockedOrientation = window.matchMedia(
    device === 'tablet' ? '(orientation: portrait)' : '(orientation: landscape)'
  );
  const app = document.querySelector('#app');
  const notice = document.querySelector('.orientation');
  const orientationTitle = notice.querySelector('h1');
  if (device === 'phone') orientationTitle.textContent = 'Переверните устройство';
  let previousFocus;

  function updateOrientation() {
    const blocked = blockedOrientation.matches;
    if (blocked) {
      previousFocus = currentView.contains(document.activeElement) ? document.activeElement : null;
    }
    app.hidden = blocked;
    notice.hidden = !blocked;

    const focusTarget = blocked ? orientationTitle : previousFocus ?? currentView.querySelector('h1');
    focusTarget.focus({ preventScroll: true });
  }

  blockedOrientation.addEventListener('change', updateOrientation);
  if (blockedOrientation.matches) updateOrientation();
}
