import { bindPress, createControls } from './controls.mjs';
import { createScreens } from './screens.mjs';
import { createSlideLoader, slides } from './slides.mjs';

const slide = document.querySelector('#slide');
const progress = document.querySelector('#progress');
const loadStatus = document.querySelector('#load-status');
const loadText = document.querySelector('#load-text');
const retry = document.querySelector('#retry');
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
let role = 'ksb';
let mode = 'intro';
let index = -1;
let revision = 0;
let loading = false;
let retryAction = null;
let failedSelection = false;
let loadingTimer;

const screens = createScreens(document.querySelector('#screens'), { onSelect: selectRole });
const controls = createControls(document.querySelector('#controls'), {
  onNext: next,
  onBack: back,
  onHome: home,
});

function setMode(value) {
  mode = value;
  slide.setAttribute('aria-hidden', String(value !== 'playing'));
  document.querySelector('#app').dataset.mode = value;
  controls.setMode(value);
}

function clearLoadState() {
  revision++;
  loading = false;
  clearTimeout(loadingTimer);
  retryAction = null;
  failedSelection = false;
  loadStatus.hidden = true;
  retry.hidden = true;
  controls.setBusy(false);
}

async function warmRoute() {
  const token = revision;
  const route = slides[role];
  const start = index + 1;
  await loader.prepare(route.slice(start, start + 2), 0);
  if (token !== revision) return;
  if (start + 2 >= route.length) await screens.prepareFinal().catch(() => {});
  if (token === revision && mode === 'intro') void screens.prepareArtwork();
}

function showLoadingAfterDelay(message) {
  loadingTimer = setTimeout(() => {
    loadText.textContent = message;
    loadStatus.hidden = false;
  }, 300);
}

function showError(message, action) {
  retryAction = action;
  loadText.textContent = message;
  loadStatus.hidden = false;
  retry.hidden = false;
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
  controls.setBusy(true);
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
  controls.setBusy(false);
  role = selected;
  void warmRoute();
}

function home() {
  const returning = mode !== 'intro';
  index = -1;
  setMode('intro');
  void prepareSelection(role, returning);
  progress.textContent = '';
}

async function showStep(target) {
  if (loading) return;
  clearLoadState();
  const token = revision;
  const route = slides[role];
  const finalStep = target === route.length;
  loading = true;
  controls.setBusy(true);
  showLoadingAfterDelay('Загружаем кадр…');
  try {
    if (finalStep) {
      await screens.prepareFinal();
      if (token === revision) finish();
      return;
    }
    const frame = route[target];
    const content = await loader.load(frame);
    if (token !== revision) return;
    if (content instanceof HTMLImageElement) content.alt = frame.alt;
    slide.replaceChildren(content);
    controls.setStatus(frame.status);
    index = target;
    if (mode === 'intro') {
      clearTimeout(loadingTimer);
      loadStatus.hidden = true;
      setMode('opening');
      await screens.transitionDashboard(role, slide, controls.setDashboardProgress);
    }
    if (mode !== 'playing') {
      screens.hide();
      setMode('playing');
    }
    progress.textContent = `Кадр ${index + 1} из ${route.length}. ${frame.alt}`;
    void warmRoute();
  } catch {
    if (token !== revision) return;
    const message = finalStep ? 'Не удалось загрузить финальный экран.' : 'Не удалось загрузить кадр.';
    showError(message, () => showStep(target));
  } finally {
    if (token === revision) {
      clearTimeout(loadingTimer);
      if (!retryAction) loadStatus.hidden = true;
      loading = false;
      controls.setBusy(false);
    }
  }
}

function finish() {
  clearLoadState();
  sessionCompleted.add(role);
  try {
    localStorage.setItem(completionKey(role), '1');
  } catch {
    // The in-memory mark still works when browser storage is unavailable.
  }
  setMode('final');
  screens.showFinal(role);
  progress.textContent = 'Просмотр завершён';
}

function next() {
  if (loading || failedSelection) return;
  if (mode === 'final') return home();
  void showStep(index + 1);
}

async function back() {
  if (mode !== 'playing') return;
  if (index > 0) return showStep(index - 1);

  clearLoadState();
  loading = true;
  setMode('closing');
  screens.updateViewed(readCompleted());
  try {
    await screens.transitionDashboard(role, slide, controls.setDashboardProgress, true);
  } finally {
    index = -1;
    loading = false;
    setMode('intro');
    progress.textContent = '';
  }
}

window.addEventListener('online', () => {
  if (failedSelection) {
    void retryAction();
  } else {
    if (!loading) void warmRoute();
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
  if (retryAction) void retryAction();
});
home();
