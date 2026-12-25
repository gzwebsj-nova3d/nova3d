import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { encodeNbw, decodeNbw, isNbw } from '../src/weights.ts';
const ROOT = resolve(import.meta.dirname, '..', '..', '..');       
const args = process.argv.slice(2).filter((a) => a !== '--f16');
const useF16 = process.argv.includes('--f16');
const src = resolve(args[0] ?? 'packages/neural3d/weights/image.json');
const dst = src.replace(/\.json$/, useF16 ? '.f16.nbw' : '.nbw');
const json = JSON.parse(await readFile(src, 'utf8'));
const architecture = json.architecture
  ? { ...json.architecture, model: json.architecture.model === 'image' ? 'image-to-3d' : json.architecture.model }
  : undefined;
if (!architecture?.model) {
  console.error(`警告：${src} 缺少 architecture 元数据，按 text-to-3d 处理`);
}
const bytes = encodeNbw(json.params, architecture, { float16: useF16 });
await writeFile(dst, bytes);
const back = decodeNbw(new Uint8Array(await readFile(dst)));
const n = Object.keys(back.params).length;
console.log(`完成：${src} (${(await readFile(src)).byteLength} B) → ${dst} (${bytes.byteLength} B)` +
  `${useF16 ? ' [Float16]' : ''}，参数 ${n} 个，回读校验通过`);
