import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { NativeXiaomoClient } from '../src/clients/NativeXiaomoClient';
const ADDON = resolve(process.cwd(), 'native', 'xiaomo-addon', 'bin', 'xiaomo.node');
describe('NativeXiaomoClient', () => {
  it('通过 addon 执行 .mo 源码，输出与 C 版一致', async () => {
    const client = new NativeXiaomoClient({ nativeModule: ADDON });
    const result = await client.runMo('void x : int = 1 + 2\n>> print >> x\n');
    expect(result.exitCode).toBe(0);
    expect(result.stdout.replace(/\r/g, '').trim()).toBe('3');
    expect(result.command).toBe(ADDON);
  });
  it('parse / tokens 返回 dump 文本', async () => {
    const client = new NativeXiaomoClient({ nativeModule: ADDON });
    const source = 'void a : int = tensor([1,2])\n>> print >> a\n';
    const parsed = await client.parse(source);
    const tokens = await client.tokens(source);
    expect(parsed.stdout).toContain('VarDecl');
    expect(tokens.stdout).toContain('IDENT');
  });
  it('tensor 走与 XiaomoClient 相同的脚本构造与解析', async () => {
    const client = new NativeXiaomoClient({ nativeModule: ADDON });
    const result = await client.tensor({ op: 'matmul', inputs: [[[1, 2], [3, 4]], [[5, 6], [7, 8]]] });
    expect(result.data).toEqual([[19, 22], [43, 50]]);
  });
  it('执行失败时抛出带结果的 XiaomoError', async () => {
    const client = new NativeXiaomoClient({ nativeModule: ADDON });
    await expect(client.runMo('void x : int =\n')).rejects.toMatchObject({ name: 'XiaomoError' });
  });
  it('模块不存在时给出明确构建提示', () => {
    expect(() => new NativeXiaomoClient({ nativeModule: 'no-such-addon.node' })).toThrow('xiaomo.node 不存在');
  });
});
