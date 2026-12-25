import { build } from 'esbuild';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
await build({
  entryPoints: ['packages/testing/src/index.ts'],
  outfile: 'output/tmp-testing.mjs', bundle: true, format: 'esm',
  platform: 'node', target: ['node22'], external: ['node:*'], logLevel: 'silent'
});
const { Browser } = await import('file://' + join(process.cwd(), 'output/tmp-testing.mjs').replaceAll('\\', '/'));
let failed = 0;
function check(name, ok, detail = '') {
  if (!ok) failed++;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const b = new Browser();
await b.launch();
try {
  await b.navigate('http://127.0.0.1:5173/?gpu=default');
  await b.wait(3200);
  const hasBridge = await b.evaluate(`typeof window.__novaSpatial?.runDDPDM === 'function'`);
  check('沙盒 runDDPDM 桥接可用', hasBridge === true);
  const run = JSON.parse(await b.evaluate(`JSON.stringify(window.__novaSpatial.runDDPDM({
    P: 1.4, Pc: 0.5, sx: 0.02, sy: 0.01, k: 1.5, eta: 0.02, rho: 0.3,
    theta: 0, fuseRadius: 0.05, seed: 99
  }, 40, 96))`));
  check('DDPDM 批量演化成功', run.ok === true && run.frames.length > 3,
    `frames=${run.frames.length} finalN=${run.finalN}`);
  const f0 = run.frames[0];
  const fLast = run.frames[run.frames.length - 1];
  check('Vo 由 C0 基准演化', f0.Vo > 0 && fLast.Vo > 0 && run.finalVo > 0,
    `Vo ${f0.Vo.toFixed(5)}→${run.finalVo.toFixed(5)}`);
  check('K 复合与 γ∈[0,1)', fLast.K >= 0 && fLast.gamma >= 0 && fLast.gamma < 1,
    `K=${fLast.K.toFixed(3)} γ=${fLast.gamma.toFixed(4)}`);
  check('投影分裂产生 V1/V2 子域', fLast.split1 > 0 && fLast.split2 > 0,
    `V1=${fLast.split1} V2=${fLast.split2}`);
  check('逻辑 OR/AND 输出合法', (fLast.B_OR === 0 || fLast.B_OR === 1) &&
    (fLast.B_AND === 0 || fLast.B_AND === 1), `OR=${fLast.B_OR} AND=${fLast.B_AND}`);
  const frozen = JSON.parse(await b.evaluate(`JSON.stringify(window.__novaSpatial.runDDPDM({
    P: 0.1, Pc: 0.5, sx: 0.05, sy: 0.03, strictPressureGate: true, seed: 5
  }, 12, 40))`));
  const fp0 = frozen.frames[0].positions;
  const fp1 = frozen.frames[frozen.frames.length - 1].positions;
  let same = fp0.length === fp1.length;
  for (let i = 0; same && i < fp0.length; i++) if (Math.abs(fp0[i] - fp1[i]) > 1e-9) same = false;
  check('P≤Pc 严格门控冻结粒子域', same === true, `positionsEqual=${same}`);
  check('压力不足时 G_P=0', frozen.frames.every(fr => fr.GP === 0));
  await b.evaluate(`window.nova.setDdpdmEnabled(true)`);
  await b.wait(1400);
  const findFx = `(() => {
    const nova = window.nova;
    const roots = [nova.activeModel?.root, nova.engine?.world?.root].filter(Boolean);
    let found = null;
    for (const root of roots) root.traverse(n => { if (n.userData?.isDdpdmFX) found = n; });
    if (!found) return null;
    const g = found.geometry;
    const a = g.data.attributes.position;
    const c = g.data.attributes.color;
    let sum=0, csum=0;
    for (let i=0;i<a.data.length;i++) sum+=a.data[i];
    for (let i=0;i<c.data.length;i++) csum+=c.data[i];
    return { visible: found.visible, drawMode: g.drawMode, matType: found.material?.type,
      points: a.data.length/3, hasColor: !!c, sum, csum, version: g.version };
  })()`;
  const fx1 = JSON.parse(await b.evaluate(`JSON.stringify(${findFx})`));
  check('DDPDM 粒子域 Mesh 真实存在且可见', !!fx1 && fx1.visible === true,
    JSON.stringify(fx1 && { drawMode: fx1.drawMode, points: fx1.points, type: fx1.matType }));
  check('使用 points 图元 + pointcloud 材质 + 顶点色',
    !!fx1 && fx1.drawMode === 'points' && fx1.matType === 'pointcloud' && fx1.hasColor === true);
  const st1 = JSON.parse(await b.evaluate(`JSON.stringify(window.nova.ddpdmStats)`));
  await b.wait(1200);
  const fx2 = JSON.parse(await b.evaluate(`JSON.stringify(${findFx})`));
  const st2 = JSON.parse(await b.evaluate(`JSON.stringify(window.nova.ddpdmStats)`));
  check('粒子域逐帧演化（位置/颜色在变）',
    Math.abs(fx2.sum - fx1.sum) > 1e-4 || Math.abs(fx2.csum - fx1.csum) > 1e-4,
    `sum ${fx1?.sum.toFixed(2)}→${fx2?.sum.toFixed(2)} v ${fx1?.version}→${fx2?.version}`);
  check('DDPDM 步数推进', st2 && st2.step > (st1?.step ?? 0), `step ${st1?.step}→${st2?.step}`);
  check('实时读数含 Vo/K/γ/分裂/融合',
    st2 && typeof st2.Vo === 'number' && typeof st2.K === 'number' &&
    typeof st2.gamma === 'number' && typeof st2.split1 === 'number' && typeof st2.fused === 'number',
    `Vo=${st2?.Vo?.toFixed(5)} N=${st2?.N}`);
  const panel = await b.evaluate(`(() => {
    const p = document.querySelector('.ddpdm-panel');
    const sliders = p ? p.querySelectorAll('input[type=range]') : [];
    const readout = p?.querySelector('.ddpdm-readout')?.textContent || '';
    return { exists: !!p, sliders: sliders.length, readout };
  })()`);
  check('参数面板与滑块已挂载', panel && panel.exists && panel.sliders >= 8,
    `sliders=${panel?.sliders}`);
  check('实时读数面板已刷新', !!panel && /Vo/.test(panel.readout), panel?.readout?.slice(0, 60));
  await b.evaluate(`(() => {
    const input = document.querySelector('.ddpdm-panel input[data-ddpdm-key="P"]');
    if (input) { input.value = '0'; input.dispatchEvent(new Event('input', { bubbles: true })); }
  })()`);
  await b.wait(700);
  const st3 = JSON.parse(await b.evaluate(`JSON.stringify(window.nova.ddpdmStats)`));
  check('压力滑块生效（P 可调）', st3 && st3.P === 0, `P=${st3?.P}`);
  await b.evaluate(`window.nova.setDdpdmEnabled(false)`);
  const off = await b.evaluate(`(() => {
    const nova = window.nova; let found=null;
    [nova.activeModel?.root, nova.engine?.world?.root].filter(Boolean).forEach(r => r.traverse(n => { if (n.userData?.isDdpdmFX) found=n; }));
    return { visible: found?.visible, enabled: nova.ddpdmStats?.enabled };
  })()`);
  check('关闭后粒子域隐藏', off && off.visible === false && off.enabled === false);
  const errs = b.errors ? b.errors.filter(e => !/favicon|webgl.*deprecated/i.test(String(e))) : [];
  check('零控制台错误', errs.length === 0, errs.slice(0, 3).map(String).join(' | '));
  await b.evaluate(`window.nova.setDdpdmEnabled(true)`);
  await b.wait(900);
  const shotB64 = await b.screenshot('png');
  const shot = 'D:/work/nova3d/output/ddpdm.png';
  writeFileSync(shot, Buffer.from(shotB64, 'base64'));
  console.log(`\nscreenshot -> ${shot}`);
} finally {
  await b.close();
}
console.log(`\n${failed === 0 ? 'ALL PASS' : failed + ' FAILED'}`);
process.exit(failed === 0 ? 0 : 1);
