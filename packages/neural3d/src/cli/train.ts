import { resolve } from 'node:path';
import { trainTextModel, trainImageModel } from '../train';
function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
function num(name: string, fallback: number): number {
  const v = arg(name, String(fallback));
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
const ROOT = resolve(process.cwd());
const kind = process.argv[2] ?? 'text';
const onProgress = (info: { epoch: number; loss: number }) => {
  if (info.epoch === 1 || info.epoch % 10 === 0) {
    console.log(`  epoch ${String(info.epoch).padStart(3)}  loss=${info.loss.toFixed(5)}`);
  }
};
if (kind === 'text') {
  const out = resolve(ROOT, arg('--out', 'packages/neural3d/weights/text.json'));
  const modelConfig = {
    embedDim: num('--embed-dim', 32),
    hidden: num('--hidden', 128),
    layers: num('--layers', 2)
  };
  const resumeText = arg('--resume', '');
  console.log(`训练文生3D模型：${resumeText ? '架构沿用续训权重' : `embed=${modelConfig.embedDim} hidden=${modelConfig.hidden} layers=${modelConfig.layers}`} ` +
    `data=${num('--dataset', 480)} epochs=${num('--epochs', 60)} batch=${num('--batch', 8)} → ${out}`);
  const r = trainTextModel(out, {
    epochs: num('--epochs', 60), lr: num('--lr', 0.008),
    batchSize: num('--batch', 8), datasetSize: num('--dataset', 480),
    modelConfig, resumeFrom: arg('--resume', ''), onProgress
  });
  console.log(`完成：loss ${r.firstLoss.toFixed(5)} → ${r.finalLoss.toFixed(5)}，` +
    `参数 ${r.parameters.toLocaleString()}，权重 ${r.weightPath}`);
} else if (kind === 'image') {
  const out = resolve(ROOT, arg('--out', 'packages/neural3d/weights/image.json'));
  const modelConfig = {
    baseChannels: num('--base-channels', 16),
    hidden: num('--hidden', 128)
  };
  const resumeImage = arg('--resume', '');
  console.log(`训练图生3D模型：${resumeImage ? '架构沿用续训权重' : `base=${modelConfig.baseChannels} hidden=${modelConfig.hidden}`} ` +
    `data=${num('--dataset', 320)} epochs=${num('--epochs', 40)} batch=${num('--batch', 4)} → ${out}`);
  const r = trainImageModel(out, {
    epochs: num('--epochs', 40), lr: num('--lr', 0.004),
    batchSize: num('--batch', 4), datasetSize: num('--dataset', 320),
    modelConfig, resumeFrom: arg('--resume', ''), onProgress
  });
  console.log(`完成：loss ${r.firstLoss.toFixed(5)} → ${r.finalLoss.toFixed(5)}，` +
    `参数 ${r.parameters.toLocaleString()}，权重 ${r.weightPath}`);
} else {
  console.error('用法：train.mjs <text|image> [--epochs N] [--lr X] [--dataset N] [--batch N] ' +
    '[--embed-dim N|--base-channels N] [--hidden N] [--layers N] [--resume weights.json] [--out path]');
  process.exit(1);
}
