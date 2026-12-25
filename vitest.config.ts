import { defineConfig } from 'vitest/config';
import { join } from 'node:path';
export default defineConfig({
  resolve: {
    alias: {
      '@nova3d/core': join(process.cwd(), 'packages/core/src/index.ts'),
      '@nova3d/platform': join(process.cwd(), 'packages/platform/src/index.ts'),
      '@nova3d/renderer-webgl': join(process.cwd(), 'packages/renderer-webgl/src/index.ts'),
      '@nova3d/engine': join(process.cwd(), 'packages/engine/src/index.ts'),
      '@nova3d/testing': join(process.cwd(), 'packages/testing/src/index.ts'),
      '@nova3d/accel': join(process.cwd(), 'packages/accel/src/index.ts'),
      '@nova3d/xiaomo/operators': join(process.cwd(), 'packages/xiaomo/src/operators/index.ts'),
      '@nova3d/xiaomo/spatial': join(process.cwd(), 'packages/xiaomo/src/spatial/entry.ts'),
      '@nova3d/xiaomo/native': join(process.cwd(), 'packages/xiaomo/src/clients/NativeXiaomoClient.ts'),
      '@nova3d/xiaomo/data': join(process.cwd(), 'packages/xiaomo/src/data/sceneSchema.ts'),
      '@nova3d/xiaomo': join(process.cwd(), 'packages/xiaomo/src/index.ts'),
      '@nova3d/mocode-flow': join(process.cwd(), 'packages/mocode-flow/src/index.ts'),
      '@nova3d/video': join(process.cwd(), 'packages/video/src/index.ts'),
      '@nova3d/neural': join(process.cwd(), 'packages/neural/src/index.ts')
    }
  },
  test: {
    environment: 'node',
    include: [
      'packages/**/__tests__/**/*.test.ts',
      'examples/**/__tests__/**/*.test.ts',
      'scripts/**/*.test.mjs'
    ],
    globals: false,
    reporters: ['default']
  }
});