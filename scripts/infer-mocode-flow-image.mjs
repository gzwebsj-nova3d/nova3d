import { build } from 'esbuild';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'output', 'mocode-flow', 'image-test');
const RGB = join(OUT_DIR, 'image64.rgb');
const PNG = join(OUT_DIR, 'image64.png');
const PARAMS = join(ROOT, 'output', 'mocode-flow', 'flow-params.json');
const tempDir = mkdtempSync(join(tmpdir(), 'nova-flow-img-'));
const outfile = join(tempDir, 'run.mjs');
const steps = Number(process.argv[2] ?? 40);
const source = `
import { readFileSync } from 'node:fs';
import {
  createDomain,
  createParticle,
  createLoopState,
  loopStep,
  computeGradients,
  calcE,
  calcK,
  parsePackage,
  DEFAULT_PACKAGE,
  type FlowDomain,
  type FlowParticle,
  type Vec3
} from '@nova3d/mocode-flow';

const W = 64;
const H = 64;
const SPACING = 0.5;
const EDGE_THRESHOLD = 0.15;

function buildParticles(rgbPath: string): { particles: FlowParticle[]; luma: number[]; edge: number[] } {
  const bytes = readFileSync(rgbPath);
  if (bytes.length !== W * H * 3) throw new Error('RGB 原始字节长度不符（期望 64×64×3，BGR 顺序）');
  const luma: number[] = new Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const b = bytes[i * 3];
    const g = bytes[i * 3 + 1];
    const r = bytes[i * 3 + 2];
    luma[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  const at = (x: number, y: number) => luma[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
  const edge: number[] = new Array(W * H);
  const particles: FlowParticle[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const gx =
        -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) +
        at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1);
      const gy =
        -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) +
        at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
      const mag = Math.min(1, Math.sqrt(gx * gx + gy * gy) / 4);
      const id = y * W + x;
      edge[id] = mag;
      particles.push(
        createParticle({
          id,
          tags: ['image'],
          x: [x * SPACING, y * SPACING, 0] as Vec3,
          v: [mag, 0, 0] as Vec3,
          weight: luma[id],
          binary: mag >= EDGE_THRESHOLD ? 1 : 0,
          t: luma[id]
        })
      );
    }
  }
  return { particles, luma, edge };
}

export function runImageTest(rgbPath: string, pkgJson: string | null, runSteps: number) {
  const pkg = pkgJson === null ? DEFAULT_PACKAGE : parsePackage(pkgJson);
  const { particles, luma, edge } = buildParticles(rgbPath);
  const domain: FlowDomain = createDomain(particles, []);
  const pool: FlowParticle[] = Array.from({ length: 200 }, (_, i) =>
    createParticle({ id: 500_000 + i, tags: ['pool'], x: [0, 0, 0] as Vec3, weight: 0.5 })
  );
  const snapshotSteps = new Set([1, 5, 10, 20, runSteps]);

  const fieldSnapshot = (tag: number) => {
    const grads = computeGradients(domain.particles, pkg.r0Sq);
    const E = new Array(W * H).fill(null);
    const K = new Array(W * H).fill(null);
    for (const p of domain.particles) {
      if (p.id >= W * H) continue;
      const grad = grads.get(p.id) ?? 0;
      E[p.id] = Number(calcE(grad, pkg.params).toFixed(4));
      K[p.id] = Number(calcK(grad, pkg.params.lambda1).toFixed(4));
    }
    const added = domain.particles
      .filter((p) => p.id >= 500_000)
      .map((p) => [Math.round(p.x[0] / SPACING), Math.round(p.x[1] / SPACING)]);
    return { tag, E, K, added };
  };

  const snapshots = [fieldSnapshot(0)];
  let state = createLoopState();
  let faces: number[][] = [];
  const traces = [];
  for (let i = 0; i < runSteps; i++) {
    const r = loopStep(
      { domain, faces, pool, params: pkg.params, thresholds: pkg.thresholds, r0Sq: pkg.r0Sq },
      state
    );
    faces = r.faces;
    state = r.state;
    traces.push(r.trace);
    if (snapshotSteps.has(r.trace.step)) snapshots.push(fieldSnapshot(r.trace.step));
  }

  const first = new FlowInferenceEngineDeterminismCheck(pkg, rgbPath, runSteps);
  return {
    pkg,
    grid: { W, H, spacing: SPACING },
    luma: luma.map((v) => Number(v.toFixed(4))),
    edge: edge.map((v) => Number(v.toFixed(4))),
    traces,
    snapshots,
    determinism: first
  };
}

// 确定性双跑：同输入两次闭环必须逐字节一致
class FlowInferenceEngineDeterminismCheck {
  constructor(pkg: any, rgbPath: string, runSteps: number) {
    const once = (seedRun: number) => {
      const { particles } = buildParticles(rgbPath);
      const d = createDomain(particles, []);
      const pool2: FlowParticle[] = Array.from({ length: 200 }, (_, i) =>
        createParticle({ id: 500_000 + i, tags: ['pool'], x: [0, 0, 0] as Vec3, weight: 0.5 })
      );
      let st = createLoopState();
      let fs: number[][] = [];
      const out = [];
      for (let i = 0; i < runSteps; i++) {
        const r = loopStep({ domain: d, faces: fs, pool: pool2, params: pkg.params, thresholds: pkg.thresholds, r0Sq: pkg.r0Sq }, st);
        fs = r.faces;
        st = r.state;
        out.push(r.trace);
      }
      return JSON.stringify(out) + '#' + seedRun;
    };
    this.identical = once(1).slice(0, -2) === once(2).slice(0, -2);
  }
  identical: boolean;
}
`;
try {
  await build({
    stdin: { contents: source, resolveDir: ROOT, sourcefile: 'infer-mocode-flow-image.ts', loader: 'ts' },
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node22'],
    external: ['node:*'],
    logLevel: 'silent',
    plugins: [{
      name: 'nova3d-alias',
      setup(builder) {
        builder.onResolve({ filter: /^@nova3d\/[\w-]+(?:\/(?:data|operators))?$/ }, (args) => {
          const match = /^@nova3d\/([\w-]+)(?:\/(data|operators))?$/.exec(args.path);
          if (!match) return undefined;
          return { path: join(ROOT, 'packages', match[1], 'src', 'index.ts') };
        });
      }
    }]
  });
  const { runImageTest } = await import(pathToFileURL(outfile).href);
  const useTrained = existsSync(PARAMS);
  const report = runImageTest(RGB, useTrained ? readFileSync(PARAMS, 'utf8') : null, steps);
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, 'flow-image-trace.json'), JSON.stringify(report, null, 2));
  const pngBase64 = existsSync(PNG) ? readFileSync(PNG).toString('base64') : '';
  writeFileSync(join(OUT_DIR, 'flow-image-report.html'), buildHtml(report, pngBase64, useTrained));
  const last = report.traces[report.traces.length - 1];
  const removed = report.traces.reduce((s, t) => s + t.topology.removed.length, 0);
  const added = report.traces.reduce((s, t) => s + t.topology.added.length, 0);
  const merged = report.traces.reduce((s, t) => s + t.topology.merged.length, 0);
  console.log(`参数包: ${useTrained ? 'trained' : 'default'}`);
  console.log(`确定性双跑一致: ${report.determinism.identical}`);
  console.log(`闭环 ${steps} 步：Q/F 终值 ${last.F.toFixed(4)}，avgE ${last.avgE.toFixed(4)}，avgGrad ${last.avgGrad.toFixed(4)}`);
  console.log(`拓扑演算：消除 ${removed}，追加 ${added}，重聚合 ${merged}`);
  console.log(`产物: ${join(OUT_DIR, 'flow-image-report.html')}`);
  if (!report.determinism.identical) process.exitCode = 1;
} catch (error) {
  console.error('图像推理测试失败:', error);
  process.exitCode = 1;
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
function buildHtml(report, pngBase64, useTrained) {
  const data = JSON.stringify(report);
  return `<!DOCTYPE html>
<html lang="zh"><head><meta charset="utf-8"><title>mocode-flow 图像推理测试报告</title>
<style>
  body{background:#0d1117;color:#e6edf3;font-family:"Segoe UI",system-ui,sans-serif;margin:0;padding:32px}
  h1{font-size:22px;margin:0 0 4px} h2{font-size:15px;margin:28px 0 10px;color:#79c0ff}
  .sub{color:#8b949e;font-size:13px;margin-bottom:20px}
  .grid{display:flex;flex-wrap:wrap;gap:18px}
  .card{background:#161b22;border:1px solid #30363d;border-radius:10px;padding:14px}
  .card h3{margin:0 0 8px;font-size:13px;font-weight:600;color:#c9d1d9}
  canvas{image-rendering:pixelated;border-radius:6px;background:#000}
  .kv{font-size:12px;color:#8b949e;margin-top:8px;line-height:1.7}
  .ok{color:#3fb950}.bad{color:#f85149}
  table{border-collapse:collapse;font-size:12px} td,th{padding:4px 10px;border-bottom:1px solid #21262d;text-align:right}
  th{color:#8b949e;font-weight:500}
</style></head><body>
<h1>统计粒子流 · 图像推理测试</h1>
<div class="sub">输入：哈佛校园河景 64×64 粒子域（w=亮度，b=Sobel 边缘，T=亮度，V=边缘活动度）· 参数包：${useTrained ? 'trained（残差标定）' : 'default'} · 论文1 §9 六步闭环</div>
<div class="grid" id="heatmaps"></div>
<h2>闭环时间演化（E / K / Q_int / Q=F / avgGrad）</h2>
<div class="card"><canvas id="curve" width="900" height="260"></canvas>
<div class="kv" id="curveLegend"></div></div>
<h2>拓扑演算与状态</h2>
<div class="grid"><div class="card"><div id="stats"></div></div>
<div class="card"><h3>标定参数</h3><div class="kv" id="params"></div><h3>确定性双跑</h3><div class="kv" id="det"></div></div></div>
<script>
const R = ${data};
const S = R.snapshots, G = R.grid;
function cmap(v){ // 深蓝 → 青 → 黄 → 白
  if(v===null) return '#000';
  const t=Math.max(0,Math.min(1,v));
  const stops=[[8,18,64],[26,140,160],[240,200,60],[255,255,255]];
  const x=t*(stops.length-1), i=Math.min(stops.length-2,Math.floor(x)), f=x-i;
  const c=stops[i].map((a,k)=>Math.round(a+(stops[i+1][k]-a)*f));
  return 'rgb('+c.join(',')+')';
}
function drawGrid(canvas, values, opts){
  const ctx=canvas.getContext('2d'); const s=canvas.width/G.W;
  for(let y=0;y<G.H;y++)for(let x=0;x<G.W;x++){
    ctx.fillStyle=cmap(values[y*G.W+x]);
    ctx.fillRect(x*s,y*s,s,s);
  }
  if(opts&&opts.added){ctx.fillStyle='#3fb950';
    for(const[a,b]of opts.added)ctx.fillRect(a*s,b*s,s,s);}
}
function card(title, sub, draw, w){
  const d=document.createElement('div');d.className='card';
  d.innerHTML='<h3>'+title+'</h3>';
  const cv=document.createElement('canvas');cv.width=w||320;cv.height=w||320;
  d.appendChild(cv);draw(cv);
  if(sub){const k=document.createElement('div');k.className='kv';k.textContent=sub;d.appendChild(k);}
  document.getElementById('heatmaps').appendChild(d);
}
card('输入图像（降采样 64×64）','原图 → 粒子域',cv=>{
  const img=new Image();img.onload=()=>cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
  img.src='data:image/png;base64,${pngBase64}';
});
card('亮度场 = 权重 w / T 场','w∈[0,1] 直接来自归一化亮度',cv=>drawGrid(cv,R.luma));
card('Sobel 边缘 = 二值标记 b','b=1 当 mag≥0.15',cv=>drawGrid(cv,R.edge));
for(const s of S){
  card('E 响应强度场 · 第 '+s.tag+' 步','clamp01((λ₁+λ₂^(α·tᵇ/√(∇(K+T)+ε)))²) 逐粒子',
    cv=>drawGrid(cv,s.E,{added:s.added}));
}
const lastS=S[S.length-1];
card('K 传播强度场 · 第 '+lastS.tag+' 步','clamp01(√(∇(K+T)+ε)/λ₁)',cv=>drawGrid(cv,lastS.K));
// 曲线
(function(){
  const cv=document.getElementById('curve'),ctx=cv.getContext('2d');
  const series=[['q/F','#f85149'],['avgE','#d29922'],['avgK','#3fb950'],['qint','#a371f7'],['avgGrad','#58a6ff']];
  const max=Math.max(1,...R.traces.flatMap(t=>series.map(([k])=>t[k])));
  ctx.strokeStyle='#30363d';for(let i=0;i<=4;i++){const y=20+i*(cv.height-40)/4;ctx.beginPath();ctx.moveTo(40,y);ctx.lineTo(cv.width-10,y);ctx.stroke();ctx.fillStyle='#8b949e';ctx.fillText((max-(max*i/4)).toFixed(2),4,y+4);}
  for(const[k,color]of series){ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.beginPath();
    R.traces.forEach((t,i)=>{const x=40+i*(cv.width-50)/(R.traces.length-1);const y=20+(1-t[k]/max)*(cv.height-40);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
    ctx.stroke();}
  document.getElementById('curveLegend').innerHTML=series.map(([k,c])=>'<span style="color:'+c+'">■ '+k+'</span>').join('  ');
})();
// 统计
(function(){
  const sum=k=>R.traces.reduce((s,t)=>s+t.topology[k],0);
  const removed=sum('removed'),added=sum('added'),merged=sum('merged');
  const last=R.traces[R.traces.length-1];
  document.getElementById('stats').innerHTML='<table><tr><th>项</th><th>值</th></tr>'+
   '<tr><td>步数</td><td>'+R.traces.length+'</td></tr>'+
   '<tr><td>粒子数（初始→最终）</td><td>'+(G.W*G.H)+' → '+lastS.E.filter(v=>v!==null).length+' + '+lastS.added.length+' 追加</td></tr>'+
   '<tr><td>拓扑消除</td><td>'+removed+'</td></tr>'+
   '<tr><td>拓扑追加</td><td>'+added+'</td></tr>'+
   '<tr><td>重聚合</td><td>'+merged+'</td></tr>'+
   '<tr><td>最终 Q = F</td><td>'+last.F.toFixed(4)+'</td></tr>'+
   '<tr><td>gate（场景人工参数）</td><td>'+R.pkg.gate+'</td></tr>'+
   '<tr><td>F ≥ gate</td><td>'+(last.F>=R.pkg.gate?'✅ 放行':'⏸ 驻留')+'</td></tr></table>';
  document.getElementById('params').textContent=JSON.stringify(R.pkg.params,null,1).replace(/\\s+/g,' ');
  document.getElementById('det').innerHTML=R.determinism.identical?'<span class="ok">两次独立闭环轨迹逐字节一致</span>':'<span class="bad">确定性被破坏</span>';
})();
</script></body></html>`;
}
