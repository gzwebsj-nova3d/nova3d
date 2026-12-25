import { XiaomoClient } from '@nova3d/xiaomo';
const client = new XiaomoClient({
  executable: process.env.XIAOMO_BIN,
  operatorExecutable: process.env.XIAOMO_CORE_BIN,
  cwd: process.env.XIAOMO_CWD
});
const product = await client.tensor({
  op: 'matmul',
  inputs: [
    [[1, 2], [3, 4]],
    [[5, 6], [7, 8]]
  ]
});
console.log('matmul =', JSON.stringify(product.data));
console.log(`elapsed = ${product.elapsedMs}ms`);
if (process.env.XIAOMO_MODEL) {
  const inference = await client.infer(process.env.XIAOMO_MODEL, process.env.XIAOMO_INPUT ?? 'hello');
  console.log('inference =', inference.outputs);
}
