import { bindPress, createControls } from './controls.mjs';
import { prepareMusic, startMusic, fadeMusic, stopMusic } from './first-login-music.mjs';
import { createScreens } from './screens.mjs';
import { createSlideLoader, slides } from './slides.mjs';

const slide = document.querySelector('#slide');
const progress = document.querySelector('#progress');
const loadStatus = document.querySelector('#load-status');
const loadText = document.querySelector('#load-text');
const retry = document.querySelector('#retry');
const retryText = retry.firstElementChild;
// Turn off after content review to restore the release playback lock.
const allowAnimationSkip = false;
const showSlideStatus = false;
const legacyStorageKey = 'alfa.board.mobile.completed.v1';

const sessionCompleted = new Set();
const completionKey = role => 'alfa.board.mobile.completed.v2.' + role;

function readCompleted() {
  const result = new Set(sessionCompleted);
  try {
    for (const id of Object.keys(slides)) {
      if (localStorage.getItem(completionKey(id)) === '1') result.add(id);
    }
    const legacy = JSON.parse(localStorage.getItem(legacyStorageKey));
    if (Array.isArray(legacy)) {
      for (const id of legacy) if (Object.hasOwn(slides, id)) result.add(id);
    }
  } catch {
    // Session marks are available when storage is denied or legacy data is invalid.
  }
  return result;
}

const loader = createSlideLoader();
let role = 'mmb';
let mode = 'intro';
let index = -1;
let revision = 0;
let loading = false;
let retryAction = null;
let updateUrl = null;
let failedSelection = false;
let loadingTimer;
let playback = null;
let skipAnimation = null;

const screens = createScreens(document.querySelector('#screens'), { onSelect: selectRole });
const controls = createControls(document.querySelector('#controls'), {
  onNext: next,
  onBack: back,
  onHome: home,
});

function setBusy(busy, canGoBack = false, skip = null) {
  skipAnimation = allowAnimationSkip ? skip : null;
  controls.setBusy(busy, canGoBack, Boolean(skipAnimation));
}

function setMode(value) {
  mode = value;
  slide.setAttribute('aria-hidden', String(value !== 'playing'));
  document.querySelector('#app').dataset.mode = value;
  controls.setMode(value);
}

function clearLoadState() {
  revision++;
  playback?.abort();
  playback = null;
  loading = false;
  clearTimeout(loadingTimer);
  retryAction = null;
  updateUrl = null;
  failedSelection = false;
  loadStatus.hidden = true;
  retry.hidden = true;
  setBusy(false);
}

function warmRoute() {
  const warm = slides[role][index]?.warm;
  if (warm) void warm(slide.lastElementChild.firstElementChild).catch(() => {});
  const nextFrame = slides[role][index + 1];
  if (nextFrame?.continues) {
    // The dashboard stays mounted while each checkpoint can add its own overlay.
    void loader.prepareStyles(nextFrame).catch(() => {});
    return;
  }
  if (nextFrame) void loader.prepare([nextFrame], 0);
  else if (mode === 'playing') void screens.prepareFinal().catch(() => {});
}

function showLoadingAfterDelay(message) {
  loadingTimer = setTimeout(() => {
    loadText.textContent = message;
    loadStatus.hidden = false;
  }, 300);
}

function showError(message, action) {
  retryAction = action;
  retryText.textContent = 'Повторить';
  loadText.textContent = message;
  loadStatus.hidden = false;
  retry.hidden = false;
  void window.getPlayerUpdateUrl?.().then(url => {
    if (!url || retryAction !== action) return;
    updateUrl = url;
    loadText.textContent = 'Доступна новая версия демостенда.';
    retryText.textContent = 'Открыть новую версию';
  });
}

function selectRole(selected) {
  if (mode !== 'intro' || !Object.hasOwn(slides, selected)) return;
  if (selected === role && !loading && !retryAction) return;
  return prepareSelection(selected);
}

async function prepareSelection(selected, returning) {
  clearLoadState();
  const token = revision;
  loading = true;
  setBusy(true);
  showLoadingAfterDelay('Загружаем оформление…');
  const ready = returning === undefined
    ? screens.selectRole(selected)
    : screens.showIntro(selected, readCompleted(), returning);

  const available = await ready;
  if (token !== revision) return;
  clearTimeout(loadingTimer);
  loading = false;
  if (!available) {
    failedSelection = true;
    showError('Не удалось загрузить оформление сегмента.', () => prepareSelection(selected));
    return;
  }
  loadStatus.hidden = true;
  setBusy(false);
  role = selected;
  warmRoute();
}

function home() {
  stopMusic();
  slide.replaceChildren();
  const returning = mode !== 'intro';
  index = -1;
  setMode('intro');
  void prepareSelection(role, returning);
  progress.textContent = '';
}

function dismissLoadStatus() {
  clearTimeout(loadingTimer);
  loadStatus.hidden = true;
}

function mountPage(page) {
  const layer = document.createElement('div');
  layer.className = 'slide-page';
  layer.toggleAttribute('data-preserve-tap-fill', role === 'ksb');
  layer.append(page);
  slide.append(layer);
  return layer;
}

async function reveal(layer, page, signal, transition) {
  const previous = layer.previousElementSibling;
  if (!previous) return;

  previous.inert = true;
  previous.setAttribute('aria-hidden', 'true');
  if (transition) {
    try {
      await transition(layer, page, signal);
    } finally {
      previous.remove();
    }
    return;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) {
    previous.remove();
    return;
  }
  const fade = layer.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 450, easing: 'cubic-bezier(.33,0,.2,1)',
  });
  const cancel = () => fade.cancel();
  const skip = () => { if (reduced.matches) fade.finish(); };
  signal.addEventListener('abort', cancel, { once: true });
  reduced.addEventListener('change', skip);
  try {
    await fade.finished;
  } finally {
    previous.remove();
    signal.removeEventListener('abort', cancel);
    reduced.removeEventListener('change', skip);
  }
}

async function showStep(target, playCurrent = false) {
  const route = slides[role];
  // Returning from an idle checkpoint needs no fade or repeated balance roll.
  // A checkpoint interrupted during its exit may already have a menu over it.
  const reuseOnBack = !loading && !retryAction && target === index - 1
    && route[index]?.continues === route[target] && route[index].create === route[target].create;
  clearLoadState();
  const token = revision;
  playback = new AbortController();
  const { signal } = playback;
  loading = true;
  setBusy(true);
  let transition;
  let retryStep = target;
  let retryPress = playCurrent;
  try {
    const current = route[index];
    if (playCurrent && current?.onNext) {
      const page = slide.lastElementChild.firstElementChild;
      if (current.prepareNext) {
        setBusy(true, true);
        showLoadingAfterDelay('Загружаем кадр…');
        await current.prepareNext(page, signal);
        if (signal.aborted) return;
        dismissLoadStatus();
      }
      setBusy(true, true, current.lockPlayback ? null : () => showStep(target));
      transition = await current.onNext(page, signal);
      if (signal.aborted) return;
    }
    // A single accepted press owns the whole sequence, including both fades.
    for (let step = target; step <= route.length; step++) {
      retryStep = step;
      retryPress = false;
      setBusy(true);
      showLoadingAfterDelay('Загружаем кадр…');
      if (step === route.length) {
        await screens.prepareFinal();
        if (!signal.aborted) finish();
        return;
      }
      const frame = route[step];
      // When a morph is skipped, restore its destination from that checkpoint's
      // factory. Only a completed transition or an identical view can reuse DOM.
      const continued = frame.continues && frame.continues === route[index]
        && ((step === target && playCurrent) || frame.create === frame.continues.create);
      const samePage = continued || (step === target && reuseOnBack);
      if (samePage) await loader.prepareStyles(frame);
      const content = samePage ? slide.lastElementChild.firstElementChild : await loader.load(frame);
      if (signal.aborted) return;
      if (!samePage) loader.consume(frame);
      dismissLoadStatus();
      if (content instanceof HTMLImageElement) content.alt = frame.alt;
      controls.setStatus(showSlideStatus ? frame.status : null);
      if (frame.firstLogin) startMusic();
      else if (route[index]?.firstLogin) {
        if (step > index) fadeMusic();
        else stopMusic();
      }
      index = step;
      const change = step === target ? transition : undefined;
      const layer = samePage ? null : mountPage(content);
      // Start the digit reels at full-size geometry before the role card scales the dashboard.
      const transitionEntry = layer && change?.enter(content, signal);
      const entering = layer ? reveal(layer, content, signal, change?.reveal) : undefined;
      const opening = mode === 'intro';
      if (opening) setMode('opening');
      const openCard = opening
        ? screens.transitionCard(role, slide, controls.setCardProgress).then(() => {
          if (signal.aborted) return;
          screens.hide();
          setMode('playing');
        })
        : undefined;
      progress.textContent = `Кадр ${step + 1} из ${route.length}. ${frame.alt}`;
      // Skip an entrance with the same action as Next on its settled frame.
      const enter = samePage ? undefined : frame.enter;
      const skip = enter ? () => showStep(step + 1, Boolean(frame.onNext)) : null;
      setBusy(true, false, skip);
      const entrance = Promise.all([entering, openCard]).then(() => {
        if (signal.aborted) return;
        setBusy(true, true, skip);
        warmRoute();
      });
      // A proactive overlay also runs when the preceding scene keeps its dashboard mounted.
      await Promise.all([entrance, transitionEntry ?? enter?.(content, signal), frame.arrive?.(content, signal)]);
      if (signal.aborted || !frame.autoAdvance) break;
    }
  } catch (error) {
    if (signal.aborted) return;
    stopMusic();
    console.error('Unable to play scene', retryStep, error);
    showError('Не удалось показать кадр.', () => showStep(retryStep, retryPress));
  } finally {
    if (token === revision) {
      clearTimeout(loadingTimer);
      if (!retryAction) loadStatus.hidden = true;
      loading = false;
      setBusy(Boolean(retryAction));
    }
  }
}

function finish() {
  const outgoing = slide.lastElementChild;
  if (outgoing) outgoing.inert = true;
  clearLoadState();
  sessionCompleted.add(role);
  try {
    localStorage.setItem(completionKey(role), '1');
  } catch {
    // The in-memory mark still works when browser storage is unavailable.
  }
  setMode('final');
  void screens.showFinal().then(() => outgoing?.remove());
  progress.textContent = 'Просмотр завершён';
}

function next() {
  if (retryAction || failedSelection) return;
  if (mode === 'intro' || slides[role][index + 1]?.firstLogin) prepareMusic();
  if (loading) {
    if (mode === 'playing') skipAnimation?.();
    return;
  }
  if (mode === 'final') return home();
  void showStep(index + 1, mode === 'playing');
}

async function back() {
  if (mode !== 'playing') return;
  if (index > 0) {
    if (slides[role][index - 1].firstLogin) prepareMusic();
    const outgoing = slide.lastElementChild;
    outgoing.inert = true;
    try {
      await showStep(index - 1);
    } finally {
      // A load failure leaves the outgoing frame on screen for retry.
      if (outgoing.isConnected) outgoing.inert = false;
    }
    return;
  }

  clearLoadState();
  loading = true;
  setMode('closing');
  screens.updateViewed(readCompleted());
  try {
    await screens.transitionCard(role, slide, controls.setCardProgress, true);
  } finally {
    slide.replaceChildren();
    index = -1;
    loading = false;
    setMode('intro');
    progress.textContent = '';
  }
}

window.addEventListener('pagehide', stopMusic);
window.addEventListener('online', () => {
  if (failedSelection) {
    if (!updateUrl) void retryAction();
  } else {
    if (!loading) warmRoute();
  }
});
window.addEventListener('storage', event => {
  if (mode === 'intro' && (event.key === null || event.key === legacyStorageKey ||
      Object.keys(slides).some(id => event.key === completionKey(id)))) {
    screens.updateViewed(readCompleted());
  }
});
bindPress(retry);
retry.addEventListener('click', () => {
  if (updateUrl) location.replace(updateUrl);
  else if (retryAction) void retryAction();
});
home();
