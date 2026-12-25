import * as esbuild from 'esbuild';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const PKG = join(ROOT, 'packages', 'neural3d');
mkdirSync(join(PKG, 'dist', 'esm'), { recursive: true });
mkdirSync(join(PKG, 'dist', 'cli'), { recursive: true });
const entries = [
  ['src/index.ts', 'dist/esm/index.js'],
  ['src/cli/train.ts', 'dist/cli/train.mjs'],
  ['src/cli/generate.ts', 'dist/cli/generate.mjs'],
];
for (const [src, out] of entries) {
  await esbuild.build({
    entryPoints: [join(PKG, src)],
    outfile: join(PKG, out),
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node18',
    packages: 'external',                              
    logLevel: 'warning',
  });
  console.log(`  built ${out}`);
}
console.log('neural3d 构建完成');
