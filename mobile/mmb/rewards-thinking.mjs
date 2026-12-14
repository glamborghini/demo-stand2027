import { buildLoopFrame, LOOP_DEFAULTS } from '../vendor/alfy-loop.mjs';

import { mountThinkingLabel } from './character/player.min.mjs';

class ThinkingLabel extends HTMLElement {
  connectedCallback() {
    this.unmount = mountThinkingLabel(this, this.getAttribute('label'));
  }

  disconnectedCallback() {
    this.unmount();
  }
}
customElements.define('thinking-label', ThinkingLabel);

export function createThinkingStatus(label) {
  const text = document.createElement('thinking-label');
  text.setAttribute('label', label);
  return [createThinkingLoop(), text];
}

const svgNS = 'http://www.w3.org/2000/svg';
let instance = 0;

function svgElement(name, attributes) {
  const element = document.createElementNS(svgNS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function addStroke(svg, defs, id) {
  const gradient = svgElement('linearGradient', { id, gradientUnits: 'userSpaceOnUse' });
  const start = svgElement('stop', { offset: 0 });
  const end = svgElement('stop', { offset: 1 });
  gradient.append(start, end);
  defs.append(gradient);
  const path = svgElement('path', {
    fill: 'none',
    stroke: `url(#${id})`,
    'stroke-width': LOOP_DEFAULTS.strokeWidth,
    'stroke-linejoin': 'round',
  });
  svg.append(path);
  return { path, gradient, start, end };
}

// Keep Alchemy's artwork scale and screen-space gradients at any player width.
function createThinkingLoop() {
  const svg = svgElement('svg', {
    viewBox: '0 0 256 256', width: 24, height: 24,
    'aria-hidden': 'true', class: 'mmb-rewards-thinking-logo',
  });
  svg.style.transform = 'scale(1.7)';
  svg.style.overflow = 'visible';
  const defs = svgElement('defs', {});
  svg.append(defs);
  const prefix = 'rewards-alfy-' + ++instance;
  const pieces = [];
  let visibleCount = 0;
  function draw(phase) {
    const { strokes } = buildLoopFrame(phase);
    for (let i = 0; i < strokes.length; i++) {
      const stroke = strokes[i];
      if (!pieces[i]) pieces.push(addStroke(svg, defs, `${prefix}-${i}`));
      const { path, gradient, start, end } = pieces[i];
      if (i >= visibleCount) path.removeAttribute('display');
      path.setAttribute('d', stroke.d);
      path.setAttribute('stroke-linecap', stroke.capStart || stroke.capEnd ? 'round' : 'butt');
      const [, x1, y1, , x2, y2] = stroke.d.split(' ');
      gradient.setAttribute('x1', x1);
      gradient.setAttribute('y1', y1);
      gradient.setAttribute('x2', x2);
      gradient.setAttribute('y2', y2);
      start.setAttribute('stop-color', stroke.start);
      end.setAttribute('stop-color', stroke.end);
    }
    for (let i = strokes.length; i < visibleCount; i++) pieces[i].path.setAttribute('display', 'none');
    visibleCount = strokes.length;
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let started;
  function tick(now) {
    if (!svg.isConnected) return;
    if (reduced.matches || document.hidden) {
      if (started !== undefined) draw(0);
      started = undefined;
    } else {
      started ??= now;
      draw((now - started) / (1000 * LOOP_DEFAULTS.duration));
    }
    requestAnimationFrame(tick);
  }
  draw(0);
  requestAnimationFrame(tick);
  return svg;
}
