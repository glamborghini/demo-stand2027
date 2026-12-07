import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const source = fileURLToPath(new URL('.', import.meta.url));

export async function buildVoc(staging) {
  const destination = join(staging, 'voc');
  await build({
    absWorkingDir: source,
    entryPoints: ['desktop.tsx', 'mobile.tsx'],
    outdir: destination,
    outExtension: { '.js': '.mjs' },
    assetNames: 'assets/[name]-[hash]',
    // A module retry must fetch only the entry URL, with no shared chunks to retry separately.
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    loader: { '.png': 'file', '.svg': 'dataurl', '.webp': 'file', '.woff2': 'file' },
    minify: true,
    target: 'safari16.4',
    define: { 'process.env.NODE_ENV': '"production"' },
  });
}
