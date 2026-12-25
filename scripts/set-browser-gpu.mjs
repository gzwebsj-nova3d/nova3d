#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
void ROOT;                       
const REG_KEY = 'HKCU\\SOFTWARE\\Microsoft\\DirectX\\UserGpuPreferences';
const MODES = {
  high: { value: 2, label: '高性能（独立显卡）' },
  low: { value: 1, label: '省电（集成显卡）' },
  auto: { value: 0, label: '让 Windows 决定' }
};
function parseArgs(argv) {
  const args = { mode: 'status', dryRun: false, browsers: ['chrome', 'edge'], all: false };
  for (const arg of argv) {
    if (arg === '--dry-run' || arg === '-n') args.dryRun = true;
    else if (arg === '--all') args.all = true;
    else if (arg.startsWith('--browser=')) {
      args.browsers = arg.slice('--browser='.length).split(',').map((s) => s.trim()).filter(Boolean);
    } else if (!arg.startsWith('-')) {
      if (arg in MODES || arg === 'status') args.mode = arg;
    }
  }
  return args;
}
function envPath(...parts) {
  if (parts.length === 0) return '';
  return join(parts[0], ...parts.slice(1));
}
function discoverBrowsers() {
  const pf = process.env.PROGRAMFILES || 'C:\\Program Files';
  const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
  const local = process.env.LOCALAPPDATA || join(process.env.USERPROFILE || 'C:\\Users\\default', 'AppData', 'Local');
  const candidates = {
    chrome: [
      envPath(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      envPath(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      envPath(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe')
    ],
    edge: [
      envPath(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      envPath(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
    ],
    chromium: [
      envPath(local, 'Chromium', 'Application', 'chrome.exe'),
      envPath(pf, 'Chromium', 'Application', 'chrome.exe')
    ],
    brave: [
      envPath(pf, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
      envPath(pf86, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
      envPath(local, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe')
    ]
  };
  const found = [];
  const seen = new Set();
  for (const [name, paths] of Object.entries(candidates)) {
    const exe = paths.find((p) => p && existsSync(p));
    if (exe && !seen.has(exe.toLowerCase())) {
      seen.add(exe.toLowerCase());
      found.push({ name, exe });
    }
  }
  return found;
}
function queryRegistry() {
  const result = spawnSync('reg', ['query', REG_KEY], { encoding: 'utf8', shell: false });
  if (result.status !== 0) return {};                 
  const entries = {};
  for (const line of result.stdout.split(/\r?\n/)) {
    const match = line.match(/^\s*(.+?)\s+REG_SZ\s+(.*)$/i);
    if (!match) continue;
    entries[match[1].trim()] = match[2].trim();
  }
  return entries;
}
function parsePreference(raw) {
  const match = raw && raw.match(/GpuPreference\s*=\s*(\d+)/i);
  return match ? Number(match[1]) : null;
}
function setPreference(exe, value, dryRun) {
  const current = queryRegistry()[exe] || '';
  const withoutGpu = current.replace(/(?:^|;)GpuPreference=\d+;?/gi, '').replace(/^;+/, '').replace(/;+$/, '');
  const pieces = withoutGpu ? withoutGpu.split(';').filter(Boolean) : [];
  pieces.push(`GpuPreference=${value}`);
  const data = `${pieces.join(';')};`;
  const args = ['add', REG_KEY, '/v', exe, '/t', 'REG_SZ', '/d', data, '/f'];
  const command = `reg ${args.map((a) => (/\\s|\\s/.test(a) ? `"${a}"` : a)).join(' ')}`;
  if (dryRun) {
    console.log(`   [预览] ${command}`);
    return true;
  }
  const result = spawnSync('reg', args, { encoding: 'utf8', shell: false });
  if (result.status !== 0) {
    console.error(`   [失败] ${exe}: ${(result.stderr || result.stdout || '').trim()}`);
    return false;
  }
  console.log(`   [完成] ${exe} → GpuPreference=${value}`);
  return true;
}
function printStatus(browsers, entries) {
  console.log('\n=== 浏览器 GPU 偏好状态 ===');
  console.log(`注册表: ${REG_KEY}\n`);
  if (browsers.length === 0) {
    console.log('未发现受支持的浏览器（Chrome / Edge / Chromium / Brave）。');
    return;
  }
  for (const { name, exe } of browsers) {
    const raw = entries[exe];
    const pref = parsePreference(raw);
    const label = pref === null ? '未设置（让 Windows 决定）' :
      (Object.values(MODES).find((m) => m.value === pref)?.label ?? `GpuPreference=${pref}`);
    console.log(`[${name}] ${exe}`);
    console.log(`   偏好: ${label}`);
    if (raw) console.log(`   原始值: ${raw}`);
  }
  console.log('\n提示: 修改偏好后需完全退出浏览器再重新打开才会生效。');
}
function main() {
  const args = parseArgs(process.argv.slice(2));
  if (process.platform !== 'win32') {
    console.error('此脚本仅支持 Windows（注册表 UserGpuPreferences 为 Windows 机制）。');
    console.error('macOS / Linux 上浏览器通常按 WebGL powerPreference 自动选卡，无需此脚本。');
    process.exitCode = 1;
    return;
  }
  const browsers = discoverBrowsers();
  const entries = queryRegistry();
  if (args.mode === 'status') {
    printStatus(browsers, entries);
    return;
  }
  const mode = MODES[args.mode];
  let targets = browsers;
  if (!args.all) {
    targets = browsers.filter((b) => args.browsers.includes(b.name));
  }
  if (targets.length === 0) {
    console.error(`未找到目标浏览器（请求: ${args.browsers.join(', ')}）。`);
    console.error('可用: ' + (browsers.map((b) => b.name).join(', ') || '(无)'));
    console.error('可用 --all 处理所有已发现的浏览器。');
    process.exitCode = 1;
    return;
  }
  console.log(`\n=== 设置浏览器 GPU 偏好: ${mode.label} (GpuPreference=${mode.value}) ===`);
  if (args.dryRun) console.log('（--dry-run：仅预览，不修改注册表）\n');
  let ok = true;
  for (const { name, exe } of targets) {
    console.log(`[${name}] ${exe}`);
    if (!setPreference(exe, mode.value, args.dryRun)) ok = false;
  }
  if (!ok) process.exitCode = 1;
  if (!args.dryRun) {
    console.log('\n完成。请完全退出所有浏览器窗口后重新打开，新偏好方可生效。');
    console.log('可用 npm run gpu:status 复查；用浏览器打开页面查看 HUD 里的实际显卡型号。');
  }
}
main();
