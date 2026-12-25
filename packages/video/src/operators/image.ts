export interface ImageBuffer {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
export function createImageBuffer(width: number, height: number, color: [number, number, number] = [0, 0, 0]): ImageBuffer {
  const w = Math.max(1, Math.floor(width));
  const h = Math.max(1, Math.floor(height));
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = color[0];
    data[i * 4 + 1] = color[1];
    data[i * 4 + 2] = color[2];
    data[i * 4 + 3] = 255;
  }
  return { width: w, height: h, data };
}
export function cloneImage(image: ImageBuffer): ImageBuffer {
  return { width: image.width, height: image.height, data: new Uint8ClampedArray(image.data) };
}
export function getPixel(image: ImageBuffer, x: number, y: number): [number, number, number, number] {
  const ix = Math.max(0, Math.min(image.width - 1, Math.floor(x)));
  const iy = Math.max(0, Math.min(image.height - 1, Math.floor(y)));
  const index = (iy * image.width + ix) * 4;
  return [image.data[index], image.data[index + 1], image.data[index + 2], image.data[index + 3]];
}
export function setPixel(image: ImageBuffer, x: number, y: number, r: number, g: number, b: number, a = 255): void {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return;
  const index = (Math.floor(y) * image.width + Math.floor(x)) * 4;
  image.data[index] = r;
  image.data[index + 1] = g;
  image.data[index + 2] = b;
  image.data[index + 3] = a;
}
export function blendPixel(
  image: ImageBuffer,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  alpha: number
): void {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height || alpha <= 0) return;
  const index = (Math.floor(y) * image.width + Math.floor(x)) * 4;
  const a = Math.min(1, alpha);
  image.data[index] += (r - image.data[index]) * a;
  image.data[index + 1] += (g - image.data[index + 1]) * a;
  image.data[index + 2] += (b - image.data[index + 2]) * a;
}
