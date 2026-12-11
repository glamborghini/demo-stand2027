import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { buildPages } from '../pages-build.mjs';

const previousRevision = 'a'.repeat(40);
const currentRevision = 'b'.repeat(40);

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'pages-release-test-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const staging = join(root, 'staging');
  await Promise.all(['assets', 'player', 'staging/mobile'].map(path =>
    mkdir(join(root, path), { recursive: true }),
  ));
  await writeFile(join(staging, 'index.html'), '<html><head></head><body></body></html>');
  await writeFile(join(staging, 'mobile', 'late.mjs'), 'export const release = "current";');
  return { root, staging };
}

test('a publication serves the new manifest and keeps late resources at the previous URLs', async t => {
  const { root, staging } = await fixture(t);
  const previousRelease = join(root, previousRevision);
  await mkdir(join(previousRelease, 'mobile'), { recursive: true });
  await writeFile(join(previousRelease, 'index.html'), '<html>Previous player</html>');
  await writeFile(join(previousRelease, 'mobile', 'late.mjs'), 'export const release = "previous";');

  await buildPages(staging, root, { revision: currentRevision, previousRelease });

  const manifest = JSON.parse(await readFile(join(staging, 'release.json'), 'utf8'));
  assert.equal(manifest.revision, currentRevision);
  const releases = join(staging, 'releases');
  assert.deepEqual((await readdir(releases)).sort(), [previousRevision, currentRevision]);
  assert.equal(await readFile(join(releases, previousRevision, 'index.html'), 'utf8'), '<html>Previous player</html>');
  assert.equal(await readFile(join(releases, previousRevision, 'mobile', 'late.mjs'), 'utf8'),
    'export const release = "previous";');
  assert.equal(await readFile(join(releases, currentRevision, 'mobile', 'late.mjs'), 'utf8'),
    'export const release = "current";');
});

test('an open release can find the fresh release after a failure without navigating mid-scene', async t => {
  const { root, staging } = await fixture(t);
  await buildPages(staging, root, { revision: previousRevision, previousRelease: null });
  const html = await readFile(join(staging, 'releases', previousRevision, 'index.html'), 'utf8');
  const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
  const publicUrl = 'https://example.test/stands/';
  const pageSuffix = '?show=mmb#continue';
  const location = {
    href: publicUrl + 'releases/' + previousRevision + '/' + pageSuffix,
    replace() { assert.fail('Looking up a fresh release must leave the current player visible'); },
  };
  const window = { addEventListener() {} };
  let base;
  const document = {
    createElement() { return {}; },
    head: { prepend(element) { base = element.href; } },
  };
  let published = previousRevision;
  let offline = false;
  let checks = 0;
  runInNewContext(script, {
    URL, document, location, window,
    history: { replaceState(_, __, url) { location.href = url.href; } },
    crypto: { randomUUID: () => String(++checks) },
    fetch: async (url, options) => {
      assert.equal(url.href, publicUrl + 'release.json?check=' + checks);
      assert.equal(options.cache, 'no-store');
      if (offline) throw new Error('Offline');
      return { ok: true, json: async () => ({ revision: published }) };
    },
  });

  assert.equal(location.href, publicUrl + pageSuffix);
  assert.equal(base, publicUrl + 'releases/' + previousRevision + '/');
  assert.equal(await window.getPlayerUpdateUrl(), null);
  published = currentRevision;
  assert.equal(await window.getPlayerUpdateUrl(), publicUrl + 'releases/' + currentRevision + '/' + pageSuffix);
  offline = true;
  assert.equal(await window.getPlayerUpdateUrl(), null);
  assert.equal(checks, 3);
});
