import { build } from 'esbuild';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const TMP_DIR = resolve('output', 'tmp-import');
export async function buildToModuleUrl(entry, options = {}, name = 'module') {
  mkdirSync(TMP_DIR, { recursive: true });
  const outfile = join(TMP_DIR, `${name}.mjs`);
  await build({ entryPoints: [resolve(entry)], outfile, write: true, format: 'esm', platform: 'node', logLevel: 'silent', ...options });
  return pathToFileURL(outfile).href;
}
export async function importBuilt(entry, options = {}, name = 'module') {
  const url = await buildToModuleUrl(entry, options, name);
  return await import(url);
}
export function cleanTmpImports() {
  rmSync(TMP_DIR, { recursive: true, force: true });
}
export function writeOutputToModuleUrl(text, name = 'module') {
  mkdirSync(TMP_DIR, { recursive: true });
  const outfile = join(TMP_DIR, `${name}.mjs`);
  writeFileSync(outfile, text, 'utf8');
  return pathToFileURL(outfile).href;
}
