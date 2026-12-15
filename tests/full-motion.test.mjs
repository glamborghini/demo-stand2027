import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { motion } from '../mobile/mmb/scene-time.mjs';

test('mobile playback has no motion or data-saving gates, including the shipped Alchemy bundle', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const files = await readdir(join(root, 'mobile'), { recursive: true });
  const gates = /prefers-reduced-(?:motion|data)|\bsaveData\b|\bgetBattery\b/i;
  const offenders = [];
  for (const file of ['index.html', ...files.map(name => join('mobile', name))]) {
    if (!/\.(?:html|css|m?js)$/.test(file) || file === 'mobile/mmb/character/build.mjs') continue;
    if (gates.test(await readFile(join(root, file), 'utf8'))) offenders.push(file);
  }
  assert.deepEqual(offenders, []);
});

test('a scene keeps its delay and duration under Reduce Motion and cancels on exit', async t => {
  const preference = Object.assign(new EventTarget(), { matches: true });
  globalThis.matchMedia = () => preference;
  t.after(() => { delete globalThis.matchMedia; });
  const stop = new AbortController();
  const track = Promise.withResolvers();
  const element = {
    animate(frames, options) {
      assert.equal(options.duration, 550);
      assert.equal(options.delay, 25);
      return { finished: track.promise, cancel: () => track.reject(stop.signal.reason) };
    },
  };
  const playing = motion(element, [{ opacity: 0 }, { opacity: 1 }], 550, stop.signal, 'ease-out', 25);
  stop.abort();
  await assert.rejects(playing, { name: 'AbortError' });
});
