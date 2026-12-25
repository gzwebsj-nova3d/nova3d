import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const ADDON = join(HERE, 'bin', 'xiaomo.node');
const EXE = join(ROOT, 'output', 'xiaomo-core.exe');
const addon = createRequire(import.meta.url)(ADDON);
const tempDir = mkdtempSync(join(tmpdir(), 'xm-diff-'));
let caseIndex = 0;
let passed = 0;
const failures = [];
function exeRun(mode, source) {
  const file = join(tempDir, `case-${caseIndex++}.mo`);
  writeFileSync(file, source, 'utf8');
  return spawnSync(EXE, [mode, file], { encoding: 'utf8', shell: false });
}
function addonRun(mode, source) {
  return addon[mode](source);
}
function compare(name, mode, source) {
  const exeResult = exeRun(mode, source);
  const addonResult = addonRun(mode, source);
  const expected = {
    stdout: exeResult.stdout ?? '',
    stderr: exeResult.stderr ?? '',
    exitCode: exeResult.status ?? 0
  };
  const actual = {
    stdout: addonResult.stdout,
    stderr: addonResult.stderr,
    exitCode: addonResult.exitCode
  };
  const ok =
    expected.stdout === actual.stdout &&
    expected.stderr === actual.stderr &&
    expected.exitCode === actual.exitCode;
  if (ok) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failures.push({ name, mode, expected, actual });
    console.log(`  ✗ ${name}`);
    console.log(`      exe  : ${JSON.stringify(expected)}`);
    console.log(`      addon: ${JSON.stringify(actual)}`);
  }
}
const tensor = (name, expr, extra = '') => `${extra}void __nova_output : int = ${expr}\n>> print >> tensor_to_array(__nova_output)\n`;
const decl = (name, value) => `void ${name} : int = tensor(${value})\n`;
console.log('=== 差分测试：基础语言 ===');
compare('算术与变量', 'run', 'void x : int = 1 + 2 * 3\n>> print >> x\n');
compare('数组与 print', 'run', 'void a : int = tensor([1,2,3])\n>> print >> a\n');
compare('多输出', 'run', 'void a : int = 3\nvoid b : int = a + 1\n>> print >> a\n>> print >> b\n');
compare('解析错误', 'run', 'void x : int =\n');
compare('解析错误(parse)', 'parse', 'void x : int =\n');
compare('tokens 基础', 'tokens', 'void x : int = 1 + 2\n>> print >> x\n');
console.log('=== 差分测试：21 个张量算子 ===');
const a2 = decl('a', '[[1,2],[3,4]]');
const b2 = decl('b', '[[5,6],[7,8]]');
const a1 = decl('a', '[1,2,3,4]');
const b1 = decl('b', '[4,3,2,1]');
const cases = [
  ['relu', tensor('relu', 'nd_relu(a)', a1)],
  ['tanh', tensor('tanh', 'nd_tanh(a)', a1)],
  ['sigmoid', tensor('sigmoid', 'nd_sigmoid(a)', a1)],
  ['exp', tensor('exp', 'nd_exp(a)', a1)],
  ['log', tensor('log', 'nd_log(a)', decl('a', '[1,2,3,4]'))],
  ['abs', tensor('abs', 'nd_abs(a)', decl('a', '[-1,2,-3,4]'))],
  ['sqrt', tensor('sqrt', 'nd_sqrt(a)', a1)],
  ['softmax', tensor('softmax', 'nd_softmax(a, -1)', a1)],
  ['sum', tensor('sum', 'nd_sum(a, -1)', a1)],
  ['mean', tensor('mean', 'nd_mean(a, -1)', a1)],
  ['min', tensor('min', 'nd_min(a, -1)', a1)],
  ['max', tensor('max', 'nd_max(a, -1)', a1)],
  ['add', tensor('add', 'nd_add(a, b)', a1 + b1)],
  ['sub', tensor('sub', 'nd_sub(a, b)', a1 + b1)],
  ['mul', tensor('mul', 'nd_mul(a, b)', a1 + b1)],
  ['div', tensor('div', 'nd_div(a, b)', a1 + b1)],
  ['matmul', tensor('matmul', 'nd_matmul(a, b)', a2 + b2)],
  ['transpose', tensor('transpose', 'nd_transpose(a)', a2)],
  ['reshape', tensor('reshape', 'nd_reshape(a, [2,2])', a1)],
  ['conv2d', tensor('conv2d', 'nd_conv2d(a, k, 0, 0, 1, 1)', decl('a', '[[[[1,2],[3,4]]]]') + decl('k', '[[[[1,1],[1,1]]]]'))],
  ['maxpool2d', tensor('maxpool2d', 'nd_maxpool2d(a, 2, 2, 0, 0, 2, 2)', decl('a', '[[[[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16]]]]'))]
];
for (const [name, source] of cases) {
  compare(name, 'run', source);
}
console.log('=== 差分测试：parse 结构 ===');
compare('parse 张量', 'parse', a2 + 'void c : int = nd_matmul(a, a)\n>> print >> c\n');
rmSync(tempDir, { recursive: true, force: true });
const total = passed + failures.length;
console.log(`\n=== 结果: ${passed}/${total} 通过 ===`);
if (failures.length) {
  console.log('失败项:', failures.map((item) => item.name).join(', '));
  process.exit(1);
}
