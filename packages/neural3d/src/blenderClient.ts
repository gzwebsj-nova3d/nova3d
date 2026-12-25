import { connect } from 'node:net';
export const NV3D_MAGIC = 0x4433_564e;             
export interface BlenderClientOptions {
  host?: string;
  port?: number;
  timeoutMs?: number;
}
export interface BlenderClient {
  sendGLB(glb: Uint8Array, name?: string): Promise<void>;
  close(): Promise<void>;
}
export function createBlenderClient(options: BlenderClientOptions = {}): BlenderClient {
  const host = options.host ?? '127.0.0.1';
  const port = options.port ?? 9571;
  const timeoutMs = options.timeoutMs ?? 10_000;
  let socket: ReturnType<typeof connect> | null = null;
  function ensureSocket(): Promise<void> {
    if (socket && !socket.destroyed) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = connect({ host, port }, () => resolve());
      s.setTimeout(timeoutMs, () => {
        s.destroy();
        reject(new Error(`Blender 连接超时（${host}:${port}）——请确认插件服务已启动`));
      });
      s.on('error', (err) => reject(new Error(`Blender 连接失败（${host}:${port}）：${err.message}`)));
      socket = s;
    });
  }
  return {
    async sendGLB(glb: Uint8Array, name = 'Nova3D'): Promise<void> {
      await ensureSocket();
      const s = socket!;
      const payload = Buffer.from(
        JSON.stringify({ name, glb: Buffer.from(glb.buffer, glb.byteOffset, glb.byteLength).toString('base64') }),
        'utf8'
      );
      const header = Buffer.alloc(8);
      header.writeUInt32LE(NV3D_MAGIC, 0);
      header.writeUInt32LE(payload.length, 4);
      await new Promise<void>((resolve, reject) => {
        s.write(Buffer.concat([header, payload]), (err) => (err ? reject(err) : resolve()));
      });
    },
    async close(): Promise<void> {
      const s = socket;
      socket = null;
      if (!s) return;
      const header = Buffer.alloc(8);
      header.writeUInt32LE(NV3D_MAGIC, 0);
      header.writeUInt32LE(0, 4);
      await new Promise<void>((resolve) => {
        s.write(header, () => s.end(resolve));
      });
    },
  };
}
