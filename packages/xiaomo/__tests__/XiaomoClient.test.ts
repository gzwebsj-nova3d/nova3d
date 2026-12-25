import { describe, expect, it } from 'vitest';
import { XiaomoClient } from '../src/clients/XiaomoClient';
describe('XiaomoClient', () => {
  it('rejects oversized inference input before spawning a process', async () => {
    const client = new XiaomoClient({ executable: 'definitely-missing-xiaomo' });
    await expect(client.infer('model.kbc', 'x'.repeat(2048))).rejects.toThrow('2047 字节');
  });
  it('rejects multiline inference input', async () => {
    const client = new XiaomoClient({ executable: 'definitely-missing-xiaomo' });
    await expect(client.infer('model.kbc', 'first\nsecond')).rejects.toThrow('换行符');
  });
  it('reports a missing executable as a XiaomoError', async () => {
    const client = new XiaomoClient({ executable: 'definitely-missing-xiaomo', timeoutMs: 5_000 });
    await expect(client.runFile('no-op.mo')).rejects.toMatchObject({ name: 'XiaomoError' });
  });
});
