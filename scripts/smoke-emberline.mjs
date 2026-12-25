import { build } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tempDir = mkdtempSync(join(tmpdir(), 'nova-emberline-smoke-'));
const outfile = join(tempDir, 'smoke.mjs');
const URL = process.env.EMBERLINE_URL ?? 'http://127.0.0.1:5173/emberline.html';
const source = `
import { Browser } from '@nova3d/testing';
export async function smoke(url) {
  const browser = new Browser({ port: 9352, viewport: { width: 1280, height: 720 } });
  try {
    await browser.launch();
    await browser.enableDomains();
    await browser.navigate(url);
    await browser.wait(5000);
    const r = await browser.evaluate(\`(() => {
      const g = window.__emberline;
      const canvas = document.getElementById('gl');
      const gl = canvas && (canvas.getContext('webgl2') || canvas.getContext('webgl'));
      const state = g?.getState?.();
      return {
        ready: !!g,
        status: state?.status ?? null,
        level: state?.levelName ?? null,
        wave: state?.wave?.index ?? 0,
        enemies: state?.enemies?.length ?? 0,
        playerHp: state?.player?.hp ?? null,
        coreHp: state?.core?.hp ?? null,
        stats: g?.getStats?.() ?? null,
        glError: gl ? gl.getError() : -1,
        error: document.getElementById('error')?.textContent ?? '',
        loadingHidden: document.getElementById('loading')?.style.display === 'none'
      };
    })()\`);
    return { ...r, pageErrors: browser.errors.map((x) => JSON.stringify(x)),
      consoleErrors: browser.console.filter((x) => x.type === 'error').map((x) => JSON.stringify(x)) };
  } finally { await browser.close(); }
}
`;
try {
  await build({
    stdin: { contents: source, resolveDir: ROOT, sourcefile: 'emberline-smoke.ts', loader: 'ts' },
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node22'],
    external: ['node:*'],
    logLevel: 'warning',
    plugins: [{
      name: 'nova3d-alias',
      setup(builder) {
        builder.onResolve({ filter: /^@nova3d\/[\w-]+$/ }, (args) => {
          const m = /^@nova3d\/([\w-]+)$/.exec(args.path);
          if (!m) return undefined;
          return { path: join(ROOT, 'packages', m[1], 'src', 'index.ts') };
        });
      }
    }]
  });
  const { smoke } = await import(`${pathToFileURL(outfile).href}?t=${Date.now()}`);
  const result = await smoke(URL);
  console.log(JSON.stringify(result, null, 2));
  const errs = [...(result.pageErrors ?? []), ...(result.consoleErrors ?? [])];
  const ok = result.ready && result.loadingHidden && !result.error && result.glError === 0 && errs.length === 0;
  console.log(`\n判定：${ok ? 'PASS' : 'FAIL'}`);
  process.exit(ok ? 0 : 1);
} catch (err) {
  console.error('冒烟脚本异常：', err?.message ?? err);
  process.exit(1);
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
