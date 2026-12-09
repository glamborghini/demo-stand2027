import assert from 'node:assert/strict';
import test from 'node:test';
import { createSlideLoader, slides } from '../mobile/slides.mjs';

function stubPage(t, decode) {
  const fonts = [];
  const requests = [];
  const template = { content: { firstElementChild: {} } };
  const doc = {
    fonts: { load: font => { fonts.push(font); return Promise.resolve([]); } },
    getElementById(id) {
      assert.equal(id, slides.mmb[0].template);
      return template;
    },
    importNode(root) {
      assert.equal(root, template.content.firstElementChild);
      const img = {
        src: 'https://example.test/portrait.webp',
        decode() { requests.push(this.src); return decode(); },
      };
      return { querySelectorAll: () => [img] };
    },
  };
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true });
  t.after(() => { delete globalThis.document; });
  return { requests, fonts };
}

test('role selection warms the same dashboard that Start and repeat entry display', async t => {
  const loading = Promise.withResolvers();
  const { requests, fonts } = stubPage(t, () => loading.promise);
  const loader = createSlideLoader();
  const preparation = loader.prepare(slides.ksb, 0);
  const opened = loader.load(slides.mmb[0]);
  assert.equal(opened, loader.load(slides.ksb[0]));
  loading.resolve();
  assert.equal((await preparation)[0].status, 'fulfilled');
  assert.equal(await opened, await loader.load(slides.mmb[0]));
  assert.equal(requests.length, 1);
  assert.equal(fonts.length, 2);
});

test('retry replaces a failed image request and retains the repaired page', async t => {
  let offline = true;
  const { requests } = stubPage(t, async () => {
    if (offline) throw new Error('offline');
  });
  const loader = createSlideLoader();
  assert.equal((await loader.prepare(slides.mmb, 0))[0].status, 'rejected');
  offline = false;
  await loader.load(slides.mmb[0]);
  await loader.prepare(slides.ksb, 0);
  assert.equal(requests.length, 2);
  assert.equal(new URL(requests[1]).searchParams.get('retry'), '1');
});
