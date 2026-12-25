import { describe, it, expect, afterEach } from 'vitest';
import { createServer, type Server } from 'node:net';
import { createBlenderClient, NV3D_MAGIC } from '../src/blenderClient';
interface Received {
  magic: number;
  payload: { name: string; glb: string } | null;
}
let server: Server | null = null;
let received: Received[] = [];
let closeSignal = false;
afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
  server = null;
  received = [];
  closeSignal = false;
});
function startMockServer(port = 0): Promise<number> {
  return new Promise((resolve) => {
    server = createServer((conn) => {
      let buf = Buffer.alloc(0);
      conn.on('data', (chunk: Buffer) => {
        buf = Buffer.concat([buf, chunk]);
        while (buf.length >= 8) {
          const magic = buf.readUInt32LE(0);
          const len = buf.readUInt32LE(4);
          if (buf.length < 8 + len) break;
          const payloadBytes = buf.subarray(8, 8 + len);
          buf = buf.subarray(8 + len);
          if (len === 0) { closeSignal = true; continue; }
          received.push({ magic, payload: JSON.parse(payloadBytes.toString('utf8')) });
        }
      });
    });
    server.listen(port, () => {
      const addr = server!.address();
      resolve(typeof addr === 'object' && addr ? addr.port : 0);
    });
  });
}
describe('Blender 桥接客户端', () => {
  it('sendGLB 按协议推送 magic + JSON payload，close 发送空包', async () => {
    const port = await startMockServer();
    const client = createBlenderClient({ port });
    const glb = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 1, 2, 3, 4]);           
    await client.sendGLB(glb, '红色小汽车');
    await client.close();
    for (let i = 0; i < 50 && !closeSignal; i++) await new Promise((r) => setTimeout(r, 10));
    expect(received.length).toBe(1);
    expect(received[0].magic).toBe(NV3D_MAGIC);
    expect(received[0].payload!.name).toBe('红色小汽车');
    expect(Buffer.from(received[0].payload!.glb, 'base64')).toEqual(Buffer.from(glb));
    expect(closeSignal).toBe(true);
  });
  it('连接不存在的服务时报错清晰', async () => {
    const client = createBlenderClient({ port: 1, timeoutMs: 500 });
    await expect(client.sendGLB(new Uint8Array([1]))).rejects.toThrow(/Blender/);
  });
});
