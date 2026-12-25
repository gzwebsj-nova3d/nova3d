import { existsSync } from 'node:fs';
import { mkdir, readdir, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir, platform } from 'node:os';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const SOURCES = [
  'src/lexer.c',
  'src/parser.c',
  'src/ast.c',
  'src/vm.c',
  'src/tensor.c',
  'src/nd_tensor.c',
  'src/weights.c',
  'xiaomo_napi.cpp'
].map((item) => join(HERE, item));
function fail(message) {
  console.error(`[xiaomo-addon] ${message}`);
  process.exit(1);
}
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', shell: false, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} 退出码 ${result.status}\n${result.stdout ?? ''}\n${result.stderr ?? ''}`);
  }
  return result;
}
async function findCxx() {
  if (process.env.MINGW_CXX) return process.env.MINGW_CXX;
  if (platform() !== 'win32') return process.env.CXX ?? 'g++';
  const candidates = [
    'g++',
    'x86_64-w64-mingw32-g++',
    'C:\\xiaomo\\nova3d\\native\\mingw64\\bin\\g++.exe',
    process.cwd() + '\\native\\mingw64\\bin\\g++.exe'
  ];
  for (const name of candidates) {
    try {
      const result = spawnSync(name, ['--version'], { 
        encoding: 'utf8', 
        shell: false,
        windowsVerifyChecksums: false
      });
      if (result.status === 0) {
        const fullPath = name.includes('.') ? name.replace('.exe', '') : name;
        return fullPath;
      }
    } catch (e) {
    }
  }
  fail('未找到 MinGW-W64 g++，请在 build.mjs 中配置 g++ 路径或安装 MinGW 并加入 PATH');
}
async function findNodeGypCache() {
  if (process.env.NODE_GYP_CACHE) return process.env.NODE_GYP_CACHE;
  const bases = [join(homedir(), 'AppData', 'Local', 'node-gyp', 'Cache'), join(homedir(), '.cache', 'node-gyp'), join(homedir(), '.node-gyp')];
  for (const base of bases) {
    if (!existsSync(base)) continue;
    const versions = (await readdir(base)).filter((name) => /^\d+\.\d+\.\d+$/.test(name));
    versions.sort((a, b) => (a === process.versions.node ? -1 : b === process.versions.node ? 1 : 0));
    for (const version of versions) {
      const includeDir = join(base, version, 'include', 'node');
      const libFile = join(base, version, platform() === 'win32' ? 'x64' : 'lib', 'node.lib');
      if (existsSync(join(includeDir, 'node_api.h')) && existsSync(libFile)) {
        return { includeDir, libFile, version };
      }
    }
  }
  fail('未找到 node-gyp 头文件/node.lib。请先运行: npx node-gyp install');
}
async function main() {
  const missing = SOURCES.filter((item) => !existsSync(item));
  if (missing.length) fail(`缺少源码文件: ${missing.join(', ')}`);
  const cxx = await findCxx();
  const { includeDir, libFile, version } = await findNodeGypCache();
  const outputDir = join(HERE, 'bin');
  await mkdir(outputDir, { recursive: true });
  const output = join(outputDir, 'xiaomo.node');
  const args = [
    '-shared',
    '-fPIC',
    '-std=c++17',
    '-O2',
    '-static',
    `-DNODE_GYP_MODULE_NAME=xiaomo`,
    `-I${join(HERE, 'include')}`,
    `-I${includeDir}`,
    ...SOURCES,
    libFile,
    '-o',
    output
  ];
  console.log(`[xiaomo-addon] C++: ${cxx}`);
  console.log(`[xiaomo-addon] Node headers: v${version} (${includeDir})`);
  console.log(`[xiaomo-addon] node.lib: ${libFile}`);
  console.log(`[xiaomo-addon] 编译 ${SOURCES.length} 个源文件 -> ${output}`);
  run(cxx, args);
  const info = await stat(output);
  console.log(`[xiaomo-addon] 完成: ${output} (${(info.size / 1024).toFixed(1)} KB)`);
  const probe = spawnSync(process.execPath, ['-e', `const m=require(${JSON.stringify(output)}); if(typeof m.run!=='function'||typeof m.parse!=='function'||typeof m.tokens!=='function') throw new Error('导出缺失'); const r=m.run('void x : int = 1 + 2\\n>> print >> x\\n'); if(r.stdout.trim()!=='3') throw new Error('自检失败: '+JSON.stringify(r)); console.log('[xiaomo-addon] 加载自检通过');`], { encoding: 'utf8' });
  if (probe.status !== 0) fail(`加载自检失败:\n${probe.stdout ?? ''}\n${probe.stderr ?? ''}`);
  process.stdout.write(probe.stdout);
}
main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
