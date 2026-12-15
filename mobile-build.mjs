import { createHash } from 'node:crypto';
import { statSync } from 'node:fs';
import { cp, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { enterMobile } from './mobile-entry.mjs';
import { buildPages } from './pages-build.mjs';
import { slides } from './mobile/slides.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const staging = await mkdtemp(join(root, '.player-build-'));
const destination = join(root, 'dist');

try {
  // The committed ESM bundle also serves the unbuilt repository without node_modules.
  // Refresh only when the locked Motion version changes: npm ci && npm run build -- --refresh-motion.
  if (process.argv.includes('--refresh-motion')) {
    const { build } = await import('esbuild');
    const license = await readFile(join(root, 'node_modules/motion-dom/LICENSE.md'), 'utf8');
    await build({
      stdin: { contents: "export { spring } from 'motion';", resolveDir: root },
      outfile: join(root, 'mobile/vendor/motion-spring.mjs'),
      bundle: true,
      minify: true,
      format: 'esm',
      target: 'es2020',
      banner: { js: '/* Generated from the locked Motion package.\n' + license.trim() + '\n*/' },
    });
  }
  await cp(join(root, 'mobile'), join(staging, 'mobile'), {
    recursive: true,
    filter: path => !path.endsWith('.DS_Store'),
  });
  await cp(join(root, 'index.html'), join(staging, 'index.html'));
  const media = 'mobile/media/';
  const screenNames = [
    'viewed', 'finish-background', 'finish-sphere',
    ...Object.keys(slides).flatMap(role =>
      ['background', 'portrait', 'card', 'edge'].map(part => role + '-' + part)),
  ];
  const html = await readFile(join(staging, 'index.html'), 'utf8');
  const artwork = html.matchAll(/src="\.\/(mobile\/media\/dashboard\/[^"?#]+)"/g);
  const required = new Set([
    ...Array.from(html.matchAll(/<link rel="stylesheet" href="\.\/(mobile\/[^"]+)"/g), match => match[1]),
    ...Object.values(slides).flat().flatMap(frame => frame.styles ?? []).map(path => join('mobile', path)),
    media + 'first-login.m4a',
    media + 'ksb/chat/accounts-december.pdf',
    media + 'ksb/chat/deposit-december.pdf',
    media + 'mmb/dashboard/business-foundation.webm',
    media + 'mmb/dashboard/business-foundation.mp4',
    media + 'mmb/rewards-exchange/rubles-loop.mp4',
    media + 'mmb/operations/lapas.webm',
    media + 'mmb/operations/lapas.mp4',
    ...['badge-cup.svg', 'brand.png', 'brand-line.svg', 'laurel-left.svg',
      'laurel-right.svg', 'arrow.svg', 'stats-line.svg', 'receipt-info.svg', 'lapas-close.svg',
      'star.svg', 'phone.svg', 'dots-horizontal.svg']
      .map(file => media + 'mmb/operations/' + file),
    media + 'mmb/operations/poster.jpg',
    media + 'mmb/operations/feed/styrenealc-bold.woff2',
    ...['login', 'intro', 'dashboard', 'accountant', 'dashboard-tour', 'role-transition',
      'rewards-chat', 'rewards-thinking', 'rewards-exchange', 'voc', 'reminder-chat', 'payroll-plan', 'payroll-transfer', 'operations', 'operations-feed',
      'lapas-card'].map(scene => 'mobile/mmb/' + scene + '.mjs'),
    ...screenNames.map(name => media + 'screens/' + name + '.webp'),
    ...['home', 'back', 'forward'].map(name => media + 'controls/' + name + '.svg'),
    ...['styrenealc-medium', 'alfa-interface-sans_medium', 'alfa-interface-sans_regular'].map(name => media + 'fonts/' + name + '.woff2'),
    ...Object.values(slides).flat().filter(frame => frame.src).map(frame => relative(root, fileURLToPath(frame.src))),
    ...Array.from(artwork, match => match[1]),
  ]);
  for (const path of required) {
    const file = statSync(join(staging, path), { throwIfNoEntry: false });
    if (!file?.isFile() || !file.size) throw new Error('Missing or empty player asset: ' + path);
  }
  if (process.argv.includes('--pages')) {
    await buildPages(staging, root);
  } else {
    const entry = html.replace('</title>', '</title><script>(' + enterMobile.toString() + ')()</script>');
    await writeFile(join(staging, 'index.html'), entry);
    const worker = await readFile(join(root, 'mobile-worker.js'), 'utf8');
    const hash = createHash('sha256').update(worker).update(entry);
    const files = ['./'];
    const paths = await readdir(join(staging, 'mobile'), { recursive: true, withFileTypes: true });
    for (const path of paths.filter(item => item.isFile()).map(item => join(item.parentPath, item.name)).sort()) {
      const file = relative(staging, path).replaceAll('\\', '/');
      files.push(file);
      hash.update(file).update(await readFile(path));
    }
    const manifest = `const revision = '${hash.digest('hex')}';\nconst files = ${JSON.stringify(files)};\n`;
    await writeFile(join(staging, 'sw.js'), manifest + worker);
  }
  await rm(destination, { recursive: true, force: true });
  await rename(staging, destination);
} finally {
  await rm(staging, { recursive: true, force: true });
}
