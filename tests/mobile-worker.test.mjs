import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const script = await readFile(new URL('../mobile-worker.js', import.meta.url), 'utf8');
const scope = 'https://alfadigitalcorp.ru/mobile/';

function setup(status = 200) {
  const handlers = {};
  const data = new Map();
  const deleted = [];
  const cache = {
    put(url, response) { data.set(url.href, response); },
    match(url) { return data.get(url)?.clone(); },
  };
  runInNewContext(script, {
    URL, Response, revision: 'new', files: ['./', 'mobile/movie.mp4'],
    self: {
      registration: { scope },
      addEventListener(type, handle) { handlers[type] = handle; },
      clients: { claim() {} },
    },
    caches: {
      open: async () => cache,
      keys: async () => ['alfa-mobile-old', 'web', 'alfa-mobile-new'],
      delete: key => deleted.push(key),
    },
    fetch: async url => new Response(url.href === scope ? 'entry' : 'abcdef', { status }),
  });
  function fire(type, request) {
    let result;
    const capture = promise => { result = promise; };
    handlers[type]({ request, waitUntil: capture, respondWith: capture });
    return result;
  }
  return { fire, deleted };
}

test('failed downloads prevent installation', async () => {
  const { fire } = setup(404);
  await assert.rejects(fire('install'), /Failed to cache/);
});

test('offline entry ignores query parameters and updates preserve web caches', async () => {
  const { fire, deleted } = setup();
  await fire('install');
  await fire('activate');
  assert.deepEqual(deleted, ['alfa-mobile-old']);
  for (const path of ['', '?source=qr', 'index.html']) {
    assert.equal(await (await fire('fetch', new Request(scope + path))).text(), 'entry');
  }
  for (const path of ['../', '../?desktop=1', 'mobile/movie.mp4?retry=1']) {
    assert.equal(fire('fetch', new Request(new URL(path, scope))), undefined);
  }
});

test('cached media supports bounded, open, suffix and unsatisfiable ranges', async () => {
  const { fire } = setup();
  await fire('install');
  for (const [range, text, span] of [['1-3', 'bcd', '1-3'], ['4-', 'ef', '4-5'], ['-2', 'ef', '4-5'], ['6-', '', '*']]) {
    const response = await fire('fetch', new Request(scope + 'mobile/movie.mp4', { headers: { Range: 'bytes=' + range } }));
    assert.equal(response.status, text ? 206 : 416);
    assert.equal(response.headers.get('Content-Range'), 'bytes ' + span + '/6');
    assert.equal(await response.text(), text);
  }
});
