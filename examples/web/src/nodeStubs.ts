export function inflateSync(_bytes?: Uint8Array): Uint8Array {
  throw new Error('node:zlib 在浏览器不可用：请改用 createImageBitmap 解码图片');
}
export function deflateSync(_bytes?: Uint8Array): Uint8Array {
  throw new Error('node:zlib 在浏览器不可用');
}
export async function readFile(): Promise<Uint8Array> {
  throw new Error('node:fs/promises 在浏览器不可用：请用 NeuralEngine.fromUrl/fromWeights');
}
