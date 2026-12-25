import { build } from 'esbuild';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const ENTRY = join(ROOT, 'packages', 'testing', 'src', 'index.ts');
const tempDir = mkdtempSync(join(tmpdir(), 'nova-verify-'));
const outfile = join(tempDir, 'testing.mjs');
try {
  await build({
    entryPoints: [ENTRY],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node22'],
    external: ['node:*'],
    logLevel: 'silent'
  });
  const { validateRender, printValidationReport } = await import(`file://${outfile.replace(/\\/g, '/')}`);
  const result = await validateRender({
    url: process.argv[2] ?? 'http://localhost:5173/',
    waitMs: 4500,
    screenshotPath: join(ROOT, 'output', 'nova3d-web-demo.png'),
    printAscii: false
  });
  printValidationReport(result);
  process.exit(result.passed ? 0 : 1);
} catch (err) {
  console.error('[verify] 验证失败:', err);
  process.exit(1);
} finally {
  try {
    rmSync(tempDir, { recursive: true, force: true });
  } catch {
  }
}
