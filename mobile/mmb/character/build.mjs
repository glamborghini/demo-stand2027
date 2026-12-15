// Rebuild the self-contained browser component against the Alchemy checkout.
// node mobile/mmb/character/build.mjs /path/to/design-system-alchemy
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';

if (!process.argv[2]) throw new Error('Provide the design-system-alchemy checkout path');
const checkout = resolve(process.argv[2]);
const requireAlchemy = createRequire(resolve(checkout, 'package.json'));
const { build } = requireAlchemy('esbuild');
const licenses = await Promise.all(['react', 'react-dom', 'lottie-web'].map(
  name => readFile(resolve(checkout, 'node_modules', name, 'LICENSE' + (name === 'lottie-web' ? '.md' : '')), 'utf8'),
));
const { outputFiles } = await build({
  write: false,
  stdin: {
    contents: "export { mountIntroCharacter } from './adapter.mjs'; export { playBalance } from '../balance.mjs'; export { mountThinkingLabel } from './thinking-label.mjs';",
    resolveDir: fileURLToPath(new URL('.', import.meta.url)),
  },
  outfile: fileURLToPath(new URL('./player.min.mjs', import.meta.url)),
  bundle: true, minify: true, format: 'esm', jsx: 'automatic', target: 'es2020',
  alias: { alchemy: checkout, react: resolve(checkout, 'node_modules/react'), 'react-dom': resolve(checkout, 'node_modules/react-dom') },
  loader: { '.svg': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
  banner: { js: '/* Alchemy AIAssistant with React, React DOM and lottie-web.\n' + licenses.join('\n') + '\n*/' },
});

// Only the demo bundle opts out. "not all" never matches, so Alchemy and Motion
// keep animating without overriding window.matchMedia or changing their sources.
for (const file of outputFiles) {
  const never = file.path.endsWith('.css') ? ' not all' : 'not all';
  await writeFile(file.path, file.text.replace(/\(prefers-reduced-motion(?:\s*:\s*reduce)?\)/g, never));
}
