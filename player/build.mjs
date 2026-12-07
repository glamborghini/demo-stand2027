import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { roles } from './catalog.mjs';
import { buildVoc } from './voc/build.mjs';

const sourceDirectory = dirname(fileURLToPath(import.meta.url));
const root = resolve(sourceDirectory, '..');
const destination = join(root, 'dist');
const staging = await mkdtemp(join(root, '.player-build-'));

const roleImages = new Set(roles.flatMap(({ portrait, hero, avatar }) => [portrait, hero, avatar]));
const sources = [
  'index.html', 'player.css', 'player.mjs', 'catalog.mjs', 'controls.mjs', 'device.mjs', 'footer-glass.mjs',
  'footer-mesh.mjs', 'role-picker.mjs', 'media/arrow-back.svg', 'media/arrow-next.svg',
  ...roleImages,
  'media/alfa-interface-sans_regular.woff2', 'media/alfa-interface-sans_medium.woff2', 'vendor/liquid-glass/LICENSE', 'vendor/alchemy/LICENSE',
];
const assets = [
  'assets/fonts/styrenealc-regular.woff2',
  'assets/fonts/styrenealc-medium.woff2',
];

try {
  for (const [directory, files] of [[sourceDirectory, sources], [root, assets]]) {
    for (const file of files) {
      const target = join(staging, file);
      await mkdir(dirname(target), { recursive: true });
      await copyFile(join(directory, file), target);
    }
  }

  // The upstream WebGL engine is kept verbatim. Strip only its types for the browser.
  const engine = 'vendor/liquid-glass/engine';
  const upstream = await readFile(join(sourceDirectory, `${engine}.ts`), 'utf8');
  await writeFile(join(staging, `${engine}.mjs`), stripTypeScriptTypes(upstream));

  const grain = await readFile(join(sourceDirectory, 'vendor/alchemy/grainShader.ts'), 'utf8');
  const mesh = await readFile(join(sourceDirectory, 'vendor/alchemy/meshShader.ts'), 'utf8');
  await writeFile(join(staging, 'vendor/alchemy/grainShader.mjs'), stripTypeScriptTypes(grain));
  await writeFile(join(staging, 'vendor/alchemy/meshShader.mjs'),
    stripTypeScriptTypes(mesh.replace("'./grainShader'", "'./grainShader.mjs'")));
  await buildVoc(staging);

  await rm(destination, { recursive: true, force: true });
  await rename(staging, destination);
  console.log(`Built ${sources.length} source files and ${assets.length} assets in ${destination}`);
} finally {
  await rm(staging, { recursive: true, force: true });
}
