import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after } from 'node:test';
import { pathToFileURL } from 'node:url';

// Keep the real scene clock and replace only the browser renderers.
const dir = await mkdtemp(join(tmpdir(), 'ksb-onboarding-'));
after(() => rm(dir, { recursive: true, force: true }));
await mkdir(join(dir, 'ksb'));
await mkdir(join(dir, 'mmb/character'), { recursive: true });
const scene = join(dir, 'ksb/onboarding.mjs');
await copyFile(new URL('../mobile/ksb/onboarding.mjs', import.meta.url), scene);
await writeFile(join(dir, 'mmb/character/player.min.mjs'), 'export const mountIntroCharacter = rig => rig.player');
await writeFile(join(dir, 'mmb/login.mjs'), 'export const playTapRing = async target => target.tap()');
const { playOnboarding } = await import(pathToFileURL(scene));

function playback(t, reduced = false) {
  let now = 0;
  const frames = new Map();
  const preference = Object.assign(new EventTarget(), { matches: reduced });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(performance, 'now', () => now);
  globalThis.document = { timeline: { currentTime: 0 } };
  globalThis.matchMedia = () => preference;
  globalThis.requestAnimationFrame = fn => {
    const id = Symbol();
    frames.set(id, fn);
    return id;
  };
  globalThis.cancelAnimationFrame = id => frames.delete(id);
  t.after(() => {
    delete globalThis.document;
    delete globalThis.matchMedia;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  const taps = [];
  const player = {
    revealEyes() {}, lookAt() {}, prepareSetup() {}, returnToLogo() {},
    destroy() { this.destroyed = true; },
    showOpeningEyes(progress) { this.opening = progress; },
    showSetupEyes(progress) { this.setup = progress; },
    closeForInput() { this.private = true; },
    agree(id, at) { if (this.private) this.release = at + .15; },
    updatePrivacyEyes(sec) { if (sec >= this.release) this.private = false; },
  };
  const rig = {
    dataset: {}, player, hasAttribute: () => player.private,
    animate: t.mock.fn(() => ({ cancel: t.mock.fn() })),
  };
  const phone = {};
  const page = {
    dataset: {},
    getBoundingClientRect: () => ({ width: 440, height: 846 }),
    querySelectorAll: () => [],
    querySelector(selector) {
      if (selector === '.mmb-intro-rig') return rig;
      if (selector === '[data-phone]') return phone;
      return { offsetTop: 140, classList: { add() {} }, tap: () => taps.push(now) };
    },
  };
  const stop = new AbortController();
  const done = playOnboarding(page, stop.signal);
  function advance(ms) {
    const elapsed = ms - now;
    now = ms;
    t.mock.timers.tick(elapsed);
    const pending = [...frames.values()];
    frames.clear();
    for (const tick of pending) tick(ms);
    return pending.length;
  }
  return { advance, done, stop, page, taps, player, phone, preference, rig };
}

test('KSB wakes for taps and eye motion and ends on the original timeline', async t => {
  const { advance, done, taps, page, player } = playback(t);
  assert.equal(advance(0), 1);
  assert.equal(advance(1000), 0);
  for (let ms = 1010; ms < 28550; ms += 10) advance(ms);
  assert.deepEqual(taps, [5450, 7300, 11650]);
  assert.ok(player.opening > .98 && player.setup > .99);
  assert.equal(page.dataset.finished, undefined);
  advance(28550);
  await done;
  assert.equal(page.dataset.finished, '');
  assert.equal(advance(29000), 0);
});

test('resuming after phone entry restores the face and skips obsolete taps', async t => {
  const { advance, done, player, phone, taps } = playback(t);
  advance(4000);
  advance(10500);
  assert.equal(player.private, true);
  advance(15500);
  assert.equal(player.private, false);
  assert.equal(phone.textContent, '+7 (926) 322-65-67');
  advance(29000);
  await done;
  assert.deepEqual(taps, []);
});

test('motion preferences never interrupt the orb or eyes, but abort stops both', async t => {
  const { advance, done, stop, preference, player, rig } = playback(t, true);
  const movement = rig.animate.mock.calls[0];
  assert.equal(movement.arguments[1].duration, 28550);
  advance(1600);
  assert.ok(player.opening > 0 && player.opening < 1);
  advance(22000);
  assert.equal(player.setup, 1.25 / 7);
  preference.matches = false;
  preference.dispatchEvent(new Event('change'));
  advance(22500);
  assert.equal(player.setup, .25);
  preference.matches = true;
  preference.dispatchEvent(new Event('change'));
  advance(23000);
  assert.equal(player.setup, 2.25 / 7);
  assert.equal(rig.animate.mock.callCount(), 1);
  assert.equal(movement.result.cancel.mock.callCount(), 0);
  stop.abort();
  await assert.rejects(done, { name: 'AbortError' });
  assert.equal(player.destroyed, true);
  assert.equal(movement.result.cancel.mock.callCount(), 1);
  preference.dispatchEvent(new Event('change'));
  assert.equal(advance(29000), 0);
});
