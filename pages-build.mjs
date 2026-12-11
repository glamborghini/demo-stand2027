import { randomUUID } from 'node:crypto';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

// This function runs inline in the public entry and each immutable player page.
function enterRelease(release) {
  const page = new URL(location.href);
  const root = new URL(release ? '../../' : './', page);
  root.search = page.search;
  root.hash = page.hash;

  async function getPlayerUpdateUrl() {
    try {
      const manifest = new URL('release.json', root);
      manifest.searchParams.set('check', crypto.randomUUID());
      const response = await fetch(manifest, { cache: 'no-store' });
      if (!response.ok) throw new Error('Release unavailable');
      const { revision } = await response.json();
      if (!/^[a-f0-9-]{32,64}$/.test(revision)) throw new Error('Invalid release');
      if (revision === release) return null;
      const next = new URL('releases/' + revision + '/', root);
      next.search = page.search;
      next.hash = page.hash;
      return next.href;
    } catch {
      return null;
    }
  }

  async function check() {
    const update = await getPlayerUpdateUrl();
    if (update) location.replace(update);
    else if (!release) document.querySelector('#retry').hidden = false;
  }

  if (release) {
    // Keep relative imports, CSS URLs and images rooted in this release after
    // restoring the public address. This runs before any resource tags.
    const base = document.createElement('base');
    base.href = new URL('./', page).href;
    document.head.prepend(base);
    history.replaceState(history.state, '', root);
    window.getPlayerUpdateUrl = getPlayerUpdateUrl;
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      document.querySelector('#retry').addEventListener('click', check);
      void check();
    });
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted) void check();
  });
}

export async function buildPages(directory, sourceRoot, {
  revision = process.env.GITHUB_SHA ?? randomUUID(),
  previousRelease = process.env.PAGES_PREVIOUS_RELEASE,
} = {}) {
  if (!/^[a-f0-9-]{32,64}$/.test(revision)) throw new Error('Invalid build revision');
  const release = join(directory, 'releases', revision);
  await mkdir(release, { recursive: true });

  if (previousRelease) {
    const previousRevision = basename(previousRelease);
    if (!/^[a-f0-9-]{32,64}$/.test(previousRevision)) throw new Error('Invalid previous release revision');
    if (previousRevision !== revision) {
      await cp(previousRelease, join(directory, 'releases', previousRevision), { recursive: true });
    }
  }

  const html = await readFile(join(directory, 'index.html'), 'utf8');
  const inlineCheck = value =>
    '<script>(' + enterRelease.toString() + ')(' + JSON.stringify(value) + ')</script>';
  await Promise.all([
    writeFile(join(release, 'index.html'), html.replace('<head>', '<head>' + inlineCheck(revision))),
    cp(join(directory, 'mobile'), join(release, 'mobile'), { recursive: true }),
    // These routes were publicly served by the previous branch-based deployment.
    cp(join(sourceRoot, 'player'), join(directory, 'player'), { recursive: true }),
    cp(join(sourceRoot, 'assets'), join(directory, 'assets'), { recursive: true }),
    writeFile(join(directory, 'release.json'), JSON.stringify({ revision })),
    writeFile(join(directory, 'index.html'), `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#111111"><title>Демостенд · Альфа-Бизнес</title>
<style>body{background:#111;color:white;font:16px system-ui}button{font:inherit}</style>
${inlineCheck(null)}
</head><body><button id="retry" hidden>Повторить загрузку</button>
<noscript>Для просмотра включите JavaScript в браузере.</noscript></body></html>\n`),
  ]);
}
