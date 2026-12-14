import { spring } from './vendor/motion-spring.mjs';

import { createButtonMotion } from './button-motion.mjs';

const MORPH_MS = 650 / 1.5;
const FINAL_CAPTION_MS = 150;
const morphSpring = spring({ keyframes: [0, 1], duration: MORPH_MS, bounce: .18 });
const SVG_NS = 'http://www.w3.org/2000/svg';
const icons = new URL('./media/controls/', import.meta.url);

const clamp = value => Math.max(0, Math.min(1, value));
const mix = (start, end, amount) => start + (end - start) * amount;

function smooth(value) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

function svg(tag, attributes = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function gradient(defs, id, attributes, colors) {
  const node = svg('linearGradient', { id, ...attributes });
  colors.forEach(([offset, color, opacity]) => {
    node.append(svg('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }));
  });
  defs.append(node);
  return node;
}

function makeIcon(name) {
  const image = new Image();
  image.src = new URL(name + '.svg', icons).href;
  image.alt = '';
  image.draggable = false;
  return image;
}

function capsule(left, right, radius) {
  return { left: left + radius, right: right - radius, radius };
}

function distance(shape, x, y) {
  const dx = Math.max(shape.left - x, 0, x - shape.right);
  return Math.sqrt(dx * dx + y * y) - shape.radius;
}

// A polynomial smooth union keeps the glass neck attached as either surface scales.
// Every shape is symmetric around the same horizontal axis, so its vertical section
// needs only the upper boundary. Disjoint groups become separate closed subpaths.
function outline(primary, drops, rowWidth) {
  const shapes = [primary, ...drops];
  const field = (x, y) => {
    let d = distance(primary, x, y);
    for (const drop of drops) {
      const other = distance(drop, x, y);
      const join = Math.max(drop.softness - Math.abs(d - other), 0);
      d = Math.min(d, other) - join * join / (4 * drop.softness);
    }
    return d;
  };
  const path = [];
  let top = [];
  let bottom = [];
  const close = () => {
    if (top.length) path.push('M' + top.join('L') + 'L' + bottom.reverse().join('L') + 'Z');
    top = [];
    bottom = [];
  };

  // Include exact extrema and extra samples close to the round ends.
  const positions = new Set();
  for (let x = 0; x <= rowWidth; x += 2) positions.add(x);
  for (const shape of shapes) {
    for (const inset of [0, .04, .2, .5, 1]) {
      positions.add(shape.left - shape.radius + inset);
      positions.add(shape.right + shape.radius - inset);
    }
  }
  for (const x of [...positions].sort((a, b) => a - b)) {
    if (field(x, 0) > .00001) {
      close();
      continue;
    }
    let low = 0;
    let high = 32;
    for (let i = 0; i < 10; i++) {
      const middle = (low + high) / 2;
      if (field(x, middle) > 0) high = middle;
      else low = middle;
    }
    const px = x.toFixed(2);
    top.push(px + ',' + (31.9 - low).toFixed(2));
    bottom.push(px + ',' + (31.9 + low).toFixed(2));
  }
  close();
  return path.join('');
}

function rect(button, left, width, rowWidth) {
  button.style.left = (100 * left / rowWidth) + '%';
  button.style.width = (100 * width / rowWidth) + '%';
}

// Toolbar springs use its shared frame clock; standalone buttons own their clock.
export function bindPress(button, onScale = value => {
  if (button.firstElementChild) button.firstElementChild.style.scale = String(value);
}, wakeToolbar, accentPress) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = createButtonMotion();
  let frame = 0;
  let animating = false;
  let pointer = null;
  let key = null;
  let accented = false;
  let releaseTimer;
  let pressedAt = 0;
  let cancelledKey = null;
  let cancelledPointer = null;
  const blocked = () => button.disabled || button.getAttribute('aria-disabled') === 'true';

  function advance(now) {
    if (!animating) return false;
    animating = motion.advance(now, reduced.matches);
    onScale(motion.scale, motion.appearance, accented);
    button.style.setProperty('--press-appearance', String(motion.appearance));
    return animating;
  }
  function tick(now) {
    frame = advance(now) ? requestAnimationFrame(tick) : 0;
  }
  function target(held) {
    const now = performance.now();
    if (!motion.set(held, now, accented)) return;
    animating = true;
    if (reduced.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      advance(now);
      wakeToolbar?.();
      return;
    }
    if (wakeToolbar) wakeToolbar();
    else if (!frame) frame = requestAnimationFrame(tick);
  }
  function begin() {
    clearTimeout(releaseTimer);
    accented = Boolean(accentPress?.());
    pressedAt = performance.now();
    if (accented) button.dataset.pressed = 'true';
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', checkVisibility);
    target(true);
  }
  function settle() {
    delete button.dataset.pressed;
    target(false);
    wakeToolbar?.();
  }
  function release(accepted = true) {
    pointer = null;
    key = null;
    clearTimeout(releaseTimer);
    const remaining = accented && accepted ? 160 - (performance.now() - pressedAt) : 0;
    if (remaining > 0) releaseTimer = setTimeout(settle, remaining);
    else settle();
    window.removeEventListener('blur', cancel);
    document.removeEventListener('visibilitychange', checkVisibility);
  }
  function cancel() {
    if (pointer !== null) cancelledPointer = pointer;
    if (key !== null) cancelledKey = key;
    release(false);
  }
  function checkVisibility() {
    if (document.hidden) cancel();
  }
  function contains(event) {
    const bounds = button.getBoundingClientRect();
    return event.clientX >= bounds.left && event.clientX < bounds.right &&
      event.clientY >= bounds.top && event.clientY < bounds.bottom;
  }
  function cancelPointer(event) {
    if (pointer === event.pointerId) cancel();
  }

  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || pointer !== null) return;
    cancelledPointer = blocked() || key !== null ? event.pointerId : null;
    if (cancelledPointer !== null) return;
    pointer = event.pointerId;
    button.setPointerCapture(pointer);
    begin();
  });
  button.addEventListener('pointermove', event => {
    if (pointer === event.pointerId) target(contains(event));
  });
  button.addEventListener('pointerup', event => {
    if (pointer !== event.pointerId) return;
    const inside = contains(event);
    if (!inside) cancelledPointer = pointer;
    release(inside);
  });
  button.addEventListener('lostpointercapture', cancelPointer);
  button.addEventListener('pointercancel', cancelPointer);
  button.addEventListener('blur', cancel);
  button.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.repeat || key !== null || pointer !== null || blocked()) {
      if (!event.repeat && key === null) cancelledKey = event.key;
      event.preventDefault();
      return;
    }
    key = event.key;
    cancelledKey = null;
    begin();
  });
  button.addEventListener('keyup', event => {
    if (cancelledKey === event.key) {
      event.preventDefault();
      cancelledKey = null;
    }
    if (key === event.key) release();
  });
  button.addEventListener('click', event => {
    // Older browsers deliver a MouseEvent without a pointer ID for a touch click.
    const cancelled = event.detail > 0 && cancelledPointer !== null &&
      (event.pointerId == null || event.pointerId === cancelledPointer);
    if (cancelled) cancelledPointer = null;
    if (blocked() || cancelled) {
      event.preventDefault();
      event.stopImmediatePropagation();
    } else if (accentPress?.() && key === null && !button.dataset.pressed && event.detail === 0) {
      // Assistive technology can activate a button without a pointer/key press.
      begin();
      release();
    }
  }, true);
  return advance;
}

let nextId = 0;
export function createControls(root, {onNext, onBack, onHome}) {
  root.classList.add('player-controls');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Управление показом');
  const id = 'player-glass-' + ++nextId;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const glass = document.createElement('div');
  glass.className = 'player-controls__glass';
  glass.setAttribute('aria-hidden', 'true');
  glass.style.clipPath = 'url(#' + id + '-clip)';
  const surface = svg('svg', {class:'player-controls__rim', 'aria-hidden':'true', preserveAspectRatio:'none'});
  const defs = svg('defs');
  const clip = svg('clipPath', {id:id + '-clip', clipPathUnits:'objectBoundingBox'});
  const maskPath = svg('path');
  clip.append(maskPath);
  defs.append(clip);
  const frost = gradient(defs, id + '-frost', {gradientUnits:'userSpaceOnUse'}, [
    [0, '#fff', 0], [1, '#fff', 1]
  ]);
  gradient(defs, id + '-rim', {x1:'0%', y1:'0%', x2:'42%', y2:'100%'}, [
    [0, '#fff', .74], [.20, '#fff', .22], [.43, '#fff', .025],
    [.64, '#fff', .025], [.87, '#fff', .28], [1, '#fff', .12]
  ]);
  const body = svg('path', {fill:'url(#' + id + '-frost)', stroke:'url(#' + id + '-rim)', 'stroke-width':.85});
  surface.append(defs, body);
  const badge = document.createElement('span');
  badge.className = 'player-controls__badge';
  badge.hidden = true;
  root.append(glass, badge, surface);

  let mode;
  let busy = false;
  let allowBack = false;
  let allowNext = false;
  let progress = 0;
  let morphTime = 0;
  let opening = 0;
  let morphStart = null;
  let frame = 0;
  let rowWidth = 440;
  const buttons = {};
  const scales = {home:1, back:1, next:1};
  let nextAppearance = 0;
  let nextAccented = false;
  const pressSprings = [];
  const handlers = {home:onHome, back:onBack, next:() => mode === 'final' ? onHome() : onNext()};
  const labels = {home:'На главную', back:'Назад', next:'Начать'};

  function wake() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  for (const name of ['home', 'back', 'next']) {
    const button = document.createElement('button');
    button.className = 'player-controls__button';
    button.type = 'button';
    button.dataset.action = name;
    button.setAttribute('aria-label', labels[name]);
    pressSprings.push(bindPress(button, (scale, appearance, accented) => {
      scales[name] = scale;
      if (name === 'next') {
        nextAppearance = appearance;
        nextAccented = accented;
      } else {
        button.style.setProperty('--press-scale', String(scale));
      }
    }, wake, name === 'next' ? () => mode === 'playing' : undefined));
    button.addEventListener('click', () => handlers[name]());
    if (name !== 'next') button.append(makeIcon(name));
    buttons[name] = button;
    root.append(button);
  }

  const caption = document.createElement('span');
  caption.className = 'player-controls__caption';
  const word = document.createElement('span');
  caption.append(word);
  caption.classList.add('player-controls__caption--forward');
  const finalCaption = document.createElement('span');
  finalCaption.className = 'player-controls__caption';
  finalCaption.textContent = 'На главную';
  buttons.next.append(caption, finalCaption);

  function draw() {
    const w = rowWidth;
    const p = progress;
    const intro = mode === 'intro';
    const inset = mix(8, 18, intro ? p : smooth((p - .70) / .30));
    const right = w - inset;
    const transitioning = mode === 'opening' || mode === 'closing';
    const compactLeft = w - (intro ? 128 : 123);
    const left = transitioning ? w - 128 + 5 * opening : mix(compactLeft, 17, p);
    const scale = Math.min(1.07, scales.next);
    const center = (left + right) / 2;
    const halfWidth = (right - left) * scale / 2;
    const start = center - halfWidth;
    const primary = capsule(start, center + halfWidth, 29 * scale);
    const drops = [];

    for (const [name, restingX] of [['home', 37], ['back', w - 161]]) {
      const homeEntering = transitioning && name === 'home';
      const emerging = transitioning && name === 'back';
      const cx = emerging ? mix(w - 80, restingX, opening) : restingX;
      const strength = intro ? 0 : emerging ? .45 + .55 * opening : smooth((start - cx + 16) / 32);
      const buttonScale = scales[name];
      const r = 29 * buttonScale * strength * (homeEntering ? .95 + .05 * opening : 1);
      if (r > .02) drops.push({left:cx, right:cx, radius:r, softness:20 * strength});
      buttons[name].firstChild.style.scale = String(buttonScale);
      const opacity = homeEntering ? opening : smooth((start - cx + 5) / 30);
      buttons[name].style.opacity = String(intro ? 0 : opacity);
      if (name === 'home') {
        buttons.home.style.scale = homeEntering ? String(.95 + .05 * opening) : '';
        buttons.home.style.filter = homeEntering ? `blur(${4 * (1 - opening)}px)` : '';
      }
      rect(buttons[name], cx - 29, 58, w);
    }
    badge.style.opacity = transitioning ? String(opening) : '1';
    // Fade the home part of the same clipped backdrop and rim used at rest.
    // The mask boundary sits in the empty space to the right of the home lens.
    if (transitioning) root.style.setProperty('--home-opacity', String(opening));
    rect(buttons.next, left, right - left, w);
    const fade = mode === 'final' ? smooth(morphTime * MORPH_MS / FINAL_CAPTION_MS) : smooth(morphTime);
    caption.style.opacity = String(1 - fade);
    finalCaption.style.opacity = String(fade);
    caption.style.scale = finalCaption.style.scale = String(scale);

    const d = outline(primary, drops, w);
    const pressedColor = nextAccented ? [217, 236, 255] : [220, 221, 225];
    const fill = pressedColor.map(channel => Math.round(mix(255, channel, nextAppearance)));
    frost.lastElementChild.setAttribute('stop-color', 'rgb(' + fill.join(',') + ')');
    body.setAttribute('d', d);
    maskPath.setAttribute('d', d);
    // White next surface turns clear across the throat of the adjoining back lens.
    const white = intro ? 1 : transitioning ? 1 - opening : smooth((p - .84) / .16);
    frost.setAttribute('x1', String(start + mix(-15.44, -2, white)));
    frost.setAttribute('x2', String(start + mix(.58, -1, white)));
  }

  function advancePress(now) {
    let moving = false;
    for (const advance of pressSprings) {
      if (advance(now)) moving = true;
    }
    return moving;
  }

  function tick(now) {
    frame = 0;
    // The card transition draws the contour and advances its springs on the same frame.
    if (mode === 'opening' || mode === 'closing') return;
    let moving = advancePress(now);
    if (morphStart !== null) {
      const elapsed = reduced.matches ? MORPH_MS : Math.max(0, now - morphStart);
      const time = clamp(elapsed / MORPH_MS);
      const state = morphSpring.next(elapsed);
      const returning = mode === 'intro';
      morphTime = returning ? 1 - time : time;
      progress = returning ? 1 - state.value : state.value;
      if (state.done) {
        morphStart = null;
        updateInput();
      } else moving = true;
    }
    draw();
    if (moving) frame = requestAnimationFrame(tick);
  }

  function updateInput() {
    for (const [name, button] of Object.entries(buttons)) {
      const active = name === 'next' || mode === 'playing';
      button.hidden = name !== 'next' && mode === 'intro';
      button.disabled = !active;
      const busyLock = busy && ((name === 'next' && !allowNext) || (name === 'back' && !allowBack));
      const locked = mode === 'opening' || mode === 'closing' || !active || busyLock || morphStart !== null;
      button.setAttribute('aria-disabled', String(locked));
      button.setAttribute('aria-hidden', String(!active));
    }
  }

  function resize() {
    const bounds = root.getBoundingClientRect();
    if (bounds.height && bounds.width) rowWidth = bounds.width * 58 / bounds.height;
    maskPath.setAttribute('transform', 'scale(' + 1/rowWidth + ' ' + 1/63.8 + ')');
    surface.setAttribute('viewBox', '0 0 ' + rowWidth + ' 63.8');
    draw();
  }
  new ResizeObserver(resize).observe(root);
  reduced.addEventListener('change', wake);
  function setMode(nextMode) {
    if (mode === nextMode) return;
    const leavingCard = mode === 'opening' || mode === 'closing';
    const returning = mode === 'final' && nextMode === 'intro';
    const expanding = mode === 'playing' && nextMode === 'final';
    const morph = (returning || expanding) && !reduced.matches;
    mode = nextMode;
    badge.hidden = mode === 'intro' || !badge.textContent;
    badge.setAttribute('aria-hidden', String(mode !== 'playing'));
    opening = mode === 'closing' ? 1 : 0;
    morphStart = morph ? performance.now() : null;
    const startsWide = morph ? returning : mode === 'final';
    progress = morphTime = startsWide ? 1 : 0;
    word.textContent = mode === 'intro' || mode === 'closing' ? 'Начать' : 'Далее';
    buttons.next.setAttribute('aria-label', mode === 'final' ? 'На главную' : word.textContent);
    updateInput();
    resize();
    if (morph || leavingCard) wake();
  }
  setMode('intro');
  return {
    setMode,
    setStatus(status) {
      badge.dataset.status = status ?? '';
      badge.textContent = status === 'done' ? 'Сделано' : status === 'planned' ? 'В 2027' : '';
      badge.hidden = mode === 'intro' || !badge.textContent;
    },
    setCardProgress(value) {
      opening = value;
      advancePress(document.timeline?.currentTime ?? performance.now());
      draw();
    },
    setBusy(value, canGoBack = false, canGoNext = false) {
      busy = value;
      allowBack = canGoBack;
      allowNext = canGoNext;
      updateInput();
    }
  };
}
