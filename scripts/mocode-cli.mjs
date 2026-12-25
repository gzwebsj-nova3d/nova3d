#!/usr/bin/env node
import { resolve } from 'node:path';
import { MocodeEngine } from './mocode-engine.mjs';
const argv = process.argv.slice(2);
let key = 'intent';
let all = false;
let top = 3;
let text = '';
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--key' || a === '-k') key = argv[++i];
  else if (a === '--all' || a === '-a') all = true;
  else if (a === '--top') top = Number(argv[++i]) || 3;
  else if (a === '--help' || a === '-h') {
    console.log('用法: mocode-cli.mjs [--key K|--all] [--top N] "文本"');
    console.log('子模型: deepseek, disclaw, intent, math, muice, qiaojie, wikitext');
    process.exit(0);
  } else text = a;
}
if (!text) { console.error('请提供文本'); process.exit(1); }
const engine = new MocodeEngine(resolve('models/mocode_1b.gguf'));
const keys = all ? Object.keys(engine.submodels) : [key];
for (const k of keys) {
  const r = engine.classify(k, text);
  console.log(`\n[${k}] ${r.task} · ${r.tokens} tokens`);
  for (const item of r.results.slice(0, top)) {
    console.log(`  ${(item.score * 100).toFixed(2).padStart(7)}%  ${item.label}`);
  }
}
engine.close();
