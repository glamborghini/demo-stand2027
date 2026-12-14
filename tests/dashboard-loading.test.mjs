import assert from 'node:assert/strict';
import test from 'node:test';
import { createSlideLoader, slides } from '../mobile/slides.mjs';

function stubPage(t, decode, attachStylesheet = link => queueMicrotask(() => link.onload())) {
  const fonts = [];
  const requests = [];
  const doc = {
    createElement(tag) {
      if (tag === 'link') return { remove() { this.removed = true; } };
      assert.equal(tag, 'section');
      const img = {
        src: 'https://example.test/portrait.webp',
        decode() { requests.push(this.src); return decode(); },
      };
      return { setAttribute() {}, querySelectorAll: () => [img] };
    },
    head: { append: attachStylesheet },
    fonts: { load: font => { fonts.push(font); return Promise.resolve([]); } },
  };
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true });
  t.after(() => { delete globalThis.document; });
  return { requests, fonts };
}

test('KSB selection warms the biometric login shown by Start', async t => {
  const loading = Promise.withResolvers();
  const { requests, fonts } = stubPage(t, () => loading.promise);
  const loader = createSlideLoader();
  const preparation = loader.prepare([slides.ksb[0]], 0);
  const opened = loader.load(slides.ksb[0]);
  loading.resolve();
  assert.equal((await preparation)[0].status, 'fulfilled');
  assert.equal(await opened, await loader.load(slides.ksb[0]));
  assert.equal(requests.length, 1);
  assert.equal(fonts.length, 2);
});

test('retry replaces a failed image request and retains the repaired page', async t => {
  let offline = true;
  const { requests } = stubPage(t, async () => {
    if (offline) throw new Error('offline');
  });
  const loader = createSlideLoader();
  assert.equal((await loader.prepare([slides.ksb[0]], 0))[0].status, 'rejected');
  offline = false;
  await loader.load(slides.ksb[0]);
  await loader.prepare([slides.ksb[0]], 0);
  assert.equal(requests.length, 2);
  assert.equal(new URL(requests[1]).searchParams.get('retry'), '1');
});

test('animated frames are prepared once and recreated for a replay', async t => {
  stubPage(t, async () => {});
  let builds = 0;
  const frame = {
    create() {
      builds++;
      return { querySelectorAll: () => [] };
    },
    enter() {},
  };
  const loader = createSlideLoader();
  const preloading = loader.prepare([frame], 0);
  const first = await loader.load(frame);
  await preloading;
  assert.equal(first, await loader.load(frame));
  loader.consume(frame);
  assert.notEqual(first, await loader.load(frame));
  assert.equal(builds, 2);
});

test('a stalled scene factory times out and a retry keeps the recovered page', async t => {
  const { fonts } = stubPage(t, async () => {});
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const delayed = Promise.withResolvers();
  const page = { querySelectorAll: () => [] };
  const frame = { create: () => delayed.promise };
  const loader = createSlideLoader();
  const warm = loader.prepare([frame], 0);
  const opening = loader.load(frame);
  t.mock.timers.tick(30_000);
  await assert.rejects(opening, /preparation timed out/);
  assert.equal((await warm)[0].status, 'rejected');

  frame.create = () => page;
  assert.equal(await loader.load(frame), page);
  delayed.resolve({ querySelectorAll: () => [] });
  assert.equal(await loader.load(frame), page);
  assert.equal(fonts.length, 2);
});

test('scene preparation waits for CSS, shares the request and retries a failed sheet', async t => {
  const links = [];
  stubPage(t, async () => {}, link => links.push(link));
  const loader = createSlideLoader();
  const frame = slides.ksb[0];
  const preparation = loader.prepare([frame], 0);
  const opening = loader.load(frame);
  assert.equal(links.length, 1);
  assert.ok(links[0].href.endsWith('/mobile/mmb/login.css'));
  links[0].onerror();
  await assert.rejects(opening, /stylesheet/);
  assert.equal((await preparation)[0].status, 'rejected');
  assert.equal(links[0].removed, true);

  const retry = loader.load(frame);
  assert.equal(links.length, 2);
  links[1].onload();
  const page = await retry;
  assert.equal(await loader.load(frame), page);
  assert.equal(links.length, 2);
});

test('continuing from the dashboard loads overlay styles without recreating the page', async t => {
  const links = [];
  stubPage(t, async () => {}, link => {
    links.push(link);
    queueMicrotask(() => link.onload());
  });
  const loader = createSlideLoader();
  const offer = slides.ksb.find(frame => frame.alt === 'Предложение подключить мультибанк');
  const chat = slides.ksb[slides.ksb.indexOf(offer) + 1];
  assert.equal(chat.continues, offer);
  await loader.prepareStyles(offer);
  await loader.prepareStyles(chat);
  assert.ok(links.some(link => link.href.endsWith('/ksb/chat.css')));
  assert.equal(new Set(links.map(link => link.href)).size, links.length);
});
