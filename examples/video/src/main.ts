import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VideoEngine, type VideoStorage } from '@nova3d/video';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
class NodeStorage implements VideoStorage {
  join(...parts: string[]): string {
    return resolve(ROOT, ...parts);
  }
  async mkdir(path: string): Promise<void> {
    await mkdir(path, { recursive: true });
  }
  async writeBytes(path: string, data: Uint8Array): Promise<void> {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  }
  async writeText(path: string, text: string): Promise<void> {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text, 'utf8');
  }
}
const SCRIPT = `# 霓虹夜巡：一桩消失的案卷
EXT. 旧城区街道 - 夜
雨后的街面映着招牌。侦探林从街角走入画面。
林：这案子今晚必须结。
同事周站在车旁，手里拿着一份文件。
周：可卷宗不见了。

INT. 侦探事务所 - 夜
台灯照着桌面。林把文件摊开。
林：看这里，时间戳被改过。
周：那我们就去现场。

EXT. 旧城区街道 - 黄昏
两人并肩走过长街。
# 导演备注：结尾留一个缓慢的推镜
`;
async function main(): Promise<void> {
  const engine = new VideoEngine({ storage: new NodeStorage(), seed: 7331 });
  const events: string[] = [];
  engine.on('log', ({ message }) => events.push(message));
  const result = await engine.produce({
    script: SCRIPT,
    title: '霓虹夜巡',
    director: '林导',
    producer: '周制片',
    fps: 12,
    width: 320,
    height: 180,
    frames: 48,
    container: 'avi',
    outputDir: 'output/video/demo',
    writeFrames: true
  });
  console.log('\n[Nova3D Video] 生成完成');
  console.log(`  场次 ${result.project.scenes.length} / 镜头 ${result.project.shots.length} / 演员 ${result.project.actors.length} / 道具 ${result.project.props.length}`);
  console.log(`  导演指令 ${result.cues.length} 条 / 时间线 ${result.project.timeline.duration} 帧`);
  console.log(`  成片 ${result.exportReport.videoPath ?? '(帧序列)'}`);
  console.log(`  帧数 ${result.exportReport.frameCount} / 体积 ${Math.round(result.exportReport.totalBytes / 1024)}KB`);
  console.log(`  清单 ${result.exportReport.manifestPath}`);
  console.log(`  播放器 ${result.exportReport.playerPath}`);
  if (result.exportReport.ffmpegCommand) console.log(`  精修命令 ${result.exportReport.ffmpegCommand}`);
  if (result.warnings.length) console.log(`  告警 ${result.warnings.length} 条：${result.warnings.slice(0, 3).join(' / ')}`);
  console.log('\n' + result.plan);
  console.log('\n事件摘录：');
  events.slice(0, 12).forEach((event) => console.log('  - ' + event));
}
main().catch((error) => {
  console.error('[Nova3D Video] 生成失败：', error);
  process.exitCode = 1;
});
