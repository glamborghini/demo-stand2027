import { createFooterMesh, getRoleMesh } from './footer-mesh.mjs';

const meshFrameInterval = 1 / 30;
const meshTimeStep = 0.004;

function createLens(host, footer, background, onContextLost) {
  const button = host instanceof HTMLButtonElement;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  canvas.className = 'glass-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const hide = () => { delete host.dataset.glass; };

  return {
    canvas,
    ctx,
    dirty: true,
    visible: false,
    button,
    step: () => false,
    drawn: () => { host.dataset.glass = 'webgl'; },
    hide,
    lost() {
      hide();
      onContextLost();
    },
    lens() {
      const area = host.getBoundingClientRect();
      if (!area.width || !area.height) return null;

      const backdrop = footer.getBoundingClientRect();
      const padding = 28;
      const width = area.width + padding * 2;
      const height = area.height + padding * 2;
      return {
        left: -padding, top: -padding, width, height,
        unit: area.height / 120,
        cx: width / 2, cy: height / 2, hx: area.width / 2, hy: area.height / 2,
        radius: Number.parseFloat(getComputedStyle(host).borderTopLeftRadius),
        screenX: area.left + area.width / 2, screenY: area.top + area.height / 2,
        bodyX: 0, bevel: 35, shadow: 0, shadowSoftness: 0, shadowOffset: 0,
        strength: .8, color: [1, 1, 1], surface: [0, 0, 0], edgeClear: 0,
        cursorLight: false, border: [1, 1, 1], borderAlpha: .16, borderWidth: 1,
        tune: { rim: .35, fresnel: .25, reflection: .15, inner: .2, caustic: 0 },
        refraction: {
          refract: 0, magnify: 0, dispersion: 0, blurCenter: 0, blurEdge: 0,
          frost: .16, blur: button ? 4 : 21,
          bezel: { depth: 20, bend: 16, split: .1, shine: .55 },
          paint(back) {
            back.fillStyle = '#000';
            back.fillRect(0, 0, width, height);
            back.drawImage(background, backdrop.left - area.left + padding, backdrop.top - area.top + padding,
              backdrop.width, backdrop.height);
          },
        },
      };
    },
  };
}

export function connectFooterGlass(footer) {
  const canvas = footer.querySelector('.footer-mesh');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hosts = [...footer.querySelectorAll('.glass-surface')];
  let mesh = createFooterMesh(canvas);
  let preset;
  let getEngine;
  let engine;
  let lenses = [];
  let attached = false;
  let wasVisible = false;
  let stopClock;
  let phase = 0;
  let elapsed = 0;
  let lastDrawnTime;

  function draw(force = false) {
    const time = preset.seed + Math.sin(phase) * 0.4;
    // Keep both lenses on the same frame and skip small changes in shader time.
    if (!force && Math.abs(time - lastDrawnTime) < meshTimeStep) return;
    mesh.draw(preset.colors, time);
    lastDrawnTime = time;
    if (footer.dataset.background !== 'mesh') footer.dataset.background = 'mesh';
    for (const lens of lenses) lens.repaint = true;
  }

  function tick(delta) {
    phase += delta * 0.2;
    elapsed += delta;
    if (elapsed >= meshFrameInterval) {
      elapsed %= meshFrameInterval;
      draw();
    }
    return true;
  }

  // With the lenses active, both effects use the glass engine's frame clock.
  // WebGL1 can still render the backdrop when the WebGL2 lens engine is unavailable.
  function startClock() {
    if (engine) return engine.drive(tick);
    let frame;
    let previous = performance.now();
    function animate(now) {
      tick(Math.min((now - previous) / 1000, 0.05));
      previous = now;
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }

  function attachEngine() {
    if (engine || !getEngine) return;
    engine = getEngine();
    if (engine && !lenses.length) {
      lenses = hosts.map((host) => createLens(host, footer, canvas, onGlassContextLost)).filter(Boolean);
    }
  }

  function detachLenses() {
    if (!attached) return;
    for (const lens of lenses) {
      lens.visible = false;
      lens.hide();
      engine.remove(lens);
    }
    attached = false;
  }

  function onGlassContextLost() {
    const lostEngine = engine;
    // The library clears its singleton after notifying both lenses.
    queueMicrotask(() => {
      if (!lostEngine || engine !== lostEngine) return;
      detachLenses();
      engine = undefined;
      update();
    });
  }

  function update() {
    stopClock?.();
    stopClock = undefined;
    const visible = Boolean(preset && mesh && footer.offsetHeight && !document.hidden);
    if (visible && !wasVisible) attachEngine();
    wasVisible = visible;
    if (!visible) {
      detachLenses();
      return;
    }

    if (engine && !attached) {
      for (const lens of lenses) {
        lens.visible = true;
        engine.add(lens);
      }
      attached = lenses.length > 0;
    }
    if (attached) for (const lens of lenses) lens.dirty = true;

    mesh.resize(footer.clientWidth, footer.clientHeight);
    draw(true);
    engine?.wake();
    if (!reducedMotion.matches) stopClock = startClock();
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    delete footer.dataset.background;
    mesh = null;
    update();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    mesh = createFooterMesh(canvas);
    update();
  });
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', update);
  const observer = new ResizeObserver(update);
  observer.observe(footer);
  for (const host of hosts) observer.observe(host);

  import('./vendor/liquid-glass/engine.mjs').then(({ getGlassEngine }) => {
    getEngine = getGlassEngine;
    attachEngine();
    update();
  }).catch(() => { /* Keep the same colors with CSS glass if the engine cannot load. */ });

  return function selectRole(role) {
    preset = getRoleMesh(role);
    phase = 0;
    elapsed = 0;
    footer.style.setProperty('--mesh-accent', role.color);
    footer.style.setProperty('--mesh-left', preset.red ?? role.color);
    attachEngine();
    update();
  };
}
