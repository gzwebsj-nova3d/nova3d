import type { PrimitiveShape, Vec3Tuple } from '../model/types';
import { colorToRgb, clamp } from './time';
import { createImageBuffer, type ImageBuffer } from './image';
import { meshFor, transformMesh, type RenderMesh } from './geometry';
export interface RasterCamera {
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
  roll?: number;
}
export interface RasterLight {
  position: Vec3Tuple;
  color: string;
  intensity: number;
}
export interface RasterObject {
  shape: PrimitiveShape;
  position: Vec3Tuple;
  scale: Vec3Tuple;
  rotation?: Vec3Tuple;
  color: string;
  emissive?: number;
  shadow?: boolean;
}
export interface RasterOptions {
  width: number;
  height: number;
  background: string;
  fogColor?: string;
  ambient: number;
  ambientColor: string;
  lights: RasterLight[];
  grid?: boolean;
}
interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
}
function normalize(v: Vec3Tuple): Vec3Tuple {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}
function cross(a: Vec3Tuple, b: Vec3Tuple): Vec3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}
function dot(a: Vec3Tuple, b: Vec3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function subtract(a: Vec3Tuple, b: Vec3Tuple): Vec3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function colorMix(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
export function renderRaster(objects: readonly RasterObject[], camera: RasterCamera, options: RasterOptions): ImageBuffer {
  const width = Math.max(2, Math.floor(options.width));
  const height = Math.max(2, Math.floor(options.height));
  const image = createImageBuffer(width, height, [0, 0, 0]);
  const data = image.data;
  const depth = new Float32Array(width * height).fill(Number.POSITIVE_INFINITY);
  const bgTop = colorToRgb(options.background);
  const bgBottom = colorMix(bgTop, [8, 10, 18], 0.62);
  for (let y = 0; y < height; y++) {
    const t = y / (height - 1);
    const rgb = colorMix(bgTop, bgBottom, t);
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      data[index] = rgb[0];
      data[index + 1] = rgb[1];
      data[index + 2] = rgb[2];
      data[index + 3] = 255;
    }
  }
  const forward = normalize(subtract(camera.target, camera.position));
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const aspect = width / height;
  const focal = 1 / Math.tan(clamp(camera.fov ?? 50, 12, 120) * Math.PI / 360);
  const roll = (camera.roll ?? 0) * Math.PI / 180;
  const cosRoll = Math.cos(roll);
  const sinRoll = Math.sin(roll);
  const project = (point: Vec3Tuple): ProjectedPoint | null => {
    const delta = subtract(point, camera.position);
    const cz = dot(delta, forward);
    if (cz < 0.05) return null;
    const cx = dot(delta, right);
    const cy = dot(delta, up);
    let sx = (cx * focal / cz / aspect + 1) * 0.5 * width;
    let sy = (1 - cy * focal / cz) * 0.5 * height;
    if (roll !== 0) {
      const dx = sx - width * 0.5;
      const dy = sy - height * 0.5;
      sx = width * 0.5 + dx * cosRoll - dy * sinRoll;
      sy = height * 0.5 + dx * sinRoll + dy * cosRoll;
    }
    return { x: sx, y: sy, z: cz };
  };
  if (options.grid !== false) {
    const floor = colorMix(bgTop, [18, 20, 26], 0.7);
    for (let y = Math.floor(height * 0.52); y < height; y++) {
      const t = (y - height * 0.52) / (height * 0.48);
      const rgb = colorMix(floor, [10, 11, 16], t * 0.7);
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4;
        data[index] = rgb[0];
        data[index + 1] = rgb[1];
        data[index + 2] = rgb[2];
      }
    }
    for (let line = -10; line <= 10; line++) {
      const a = project([line, 0.01, -10]);
      const b = project([line, 0.01, 10]);
      const c = project([-10, 0.01, line]);
      const d = project([10, 0.01, line]);
      if (a && b) drawLine(image, a.x, a.y, b.x, b.y, floor[0] + 22, floor[1] + 24, floor[2] + 28, 0.5);
      if (c && d) drawLine(image, c.x, c.y, d.x, d.y, floor[0] + 18, floor[1] + 20, floor[2] + 24, 0.45);
    }
  }
  const ambientColor = colorToRgb(options.ambientColor);
  const ambient = clamp(options.ambient, 0, 1);
  const lights = options.lights.map((light) => ({
    position: light.position,
    color: colorToRgb(light.color),
    intensity: Math.max(0, light.intensity)
  }));
  for (const object of objects) {
    const mesh: RenderMesh = meshFor(object.shape);
    const rotation = object.rotation ?? [0, 0, 0];
    const vertices = transformMesh(mesh, object.position, object.scale, rotation[1] * Math.PI / 180);
    if (object.shadow !== false) drawShadow(image, project, object.position, object.scale, rotation[1]);
    const base = colorToRgb(object.color);
    for (const face of mesh.faces) {
      if (face.length < 3) continue;
      const indices = face.length === 3 ? face : [face[0], face[1], face[2]];
      const world = indices.map((index) => vertices[index]);
      const p0 = project(world[0]);
      const p1 = project(world[1]);
      const p2 = project(world[2]);
      if (!p0 || !p1 || !p2) continue;
      const near = 0.5;
      const margin = width * 2;
      if (p0.z < near || p1.z < near || p2.z < near) continue;
      if ([p0, p1, p2].some((p) => p.x < -margin || p.x > width + margin || p.y < -margin || p.y > height + margin)) continue;
      const normal = normalize(cross(subtract(world[1], world[0]), subtract(world[2], world[0])));
      const center: Vec3Tuple = [
        (world[0][0] + world[1][0] + world[2][0]) / 3,
        (world[0][1] + world[1][1] + world[2][1]) / 3,
        (world[0][2] + world[1][2] + world[2][2]) / 3
      ];
      if (!mesh.doubleSided && dot(normal, subtract(camera.position, center)) < 0) continue;
      let shade = ambient;
      let lightR = ambientColor[0] * ambient;
      let lightG = ambientColor[1] * ambient;
      let lightB = ambientColor[2] * ambient;
      for (const light of lights) {
        const direction = normalize(subtract(light.position, center));
        const lambert = Math.max(0, dot(normal, direction));
        if (lambert <= 0) continue;
        const distance = Math.hypot(
          light.position[0] - center[0],
          light.position[1] - center[1],
          light.position[2] - center[2]
        );
        const falloff = light.intensity * lambert / (1 + distance * 0.025);
        lightR += light.color[0] * falloff / 255;
        lightG += light.color[1] * falloff / 255;
        lightB += light.color[2] * falloff / 255;
        shade += falloff * 0.15;
      }
      const emissive = clamp(object.emissive ?? 0, 0, 1);
      const rgb: [number, number, number] = [
        clamp(base[0] * (0.18 + lightR) / 1.2 + base[0] * emissive, 0, 255),
        clamp(base[1] * (0.18 + lightG) / 1.2 + base[1] * emissive, 0, 255),
        clamp(base[2] * (0.18 + lightB) / 1.2 + base[2] * emissive, 0, 255)
      ];
      const averageDepth = (p0.z + p1.z + p2.z) / 3;
      const fogT = clamp((averageDepth - 12) / 22, 0, 0.72);
      if (fogT > 0) {
        const fog = colorToRgb(options.fogColor ?? options.background);
        rgb[0] += (fog[0] - rgb[0]) * fogT;
        rgb[1] += (fog[1] - rgb[1]) * fogT;
        rgb[2] += (fog[2] - rgb[2]) * fogT;
      }
      rasterTriangle(image, depth, p0, p1, p2, rgb, shade);
    }
  }
  return image;
}
function drawLine(
  image: ImageBuffer,
  x0: number, y0: number, x1: number, y1: number,
  r: number, g: number, b: number, alpha: number
): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (let guard = 0; guard < 4096; guard++) {
    const index = (Math.round(y) * image.width + Math.round(x)) * 4;
    if (x >= 0 && y >= 0 && x < image.width && y < image.height) {
      image.data[index] += (r - image.data[index]) * alpha;
      image.data[index + 1] += (g - image.data[index + 1]) * alpha;
      image.data[index + 2] += (b - image.data[index + 2]) * alpha;
    }
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function drawShadow(
  image: ImageBuffer,
  project: (point: Vec3Tuple) => ProjectedPoint | null,
  position: Vec3Tuple,
  scale: Vec3Tuple,
  yaw: number
): void {
  const center = project([position[0], 0.015, position[2]]);
  const edge = project([position[0] + Math.max(scale[0], scale[2]) * 0.5, 0.015, position[2]]);
  if (!center || !edge) return;
  const radius = Math.min(image.width * 0.5, Math.max(3, Math.abs(edge.x - center.x) * 1.3));
  const ry = Math.max(2, radius * 0.35);
  const ix = Math.round(center.x);
  const iy = Math.round(center.y);
  for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
    for (let x = -Math.ceil(radius); x <= Math.ceil(radius); x++) {
      const d = (x * x) / (radius * radius) + (y * y) / (ry * ry);
      if (d > 1) continue;
      const px = ix + x;
      const py = iy + y;
      if (px < 0 || py < 0 || px >= image.width || py >= image.height) continue;
      const index = (py * image.width + px) * 4;
      const alpha = (1 - d) * 0.32 * (1 - Math.abs(Math.sin(yaw)) * 0.2);
      image.data[index] *= 1 - alpha;
      image.data[index + 1] *= 1 - alpha;
      image.data[index + 2] *= 1 - alpha;
    }
  }
}
function rasterTriangle(
  image: ImageBuffer,
  depth: Float32Array,
  p0: ProjectedPoint,
  p1: ProjectedPoint,
  p2: ProjectedPoint,
  rgb: [number, number, number],
  shade: number
): void {
  const minX = Math.max(0, Math.floor(Math.min(p0.x, p1.x, p2.x)));
  const maxX = Math.min(image.width - 1, Math.ceil(Math.max(p0.x, p1.x, p2.x)));
  const minY = Math.max(0, Math.floor(Math.min(p0.y, p1.y, p2.y)));
  const maxY = Math.min(image.height - 1, Math.ceil(Math.max(p0.y, p1.y, p2.y)));
  const area = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
  if (Math.abs(area) < 0.0001) return;
  const inv = 1 / area;
  const brightness = clamp(0.82 + shade * 0.18, 0, 1.35);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const w0 = ((p1.x - px) * (p2.y - py) - (p1.y - py) * (p2.x - px)) * inv;
      const w1 = ((p2.x - px) * (p0.y - py) - (p2.y - py) * (p0.x - px)) * inv;
      const w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const z = w0 * p0.z + w1 * p1.z + w2 * p2.z;
      const index = y * image.width + x;
      if (z >= depth[index]) continue;
      depth[index] = z;
      dataSet(image, index, rgb[0] * brightness, rgb[1] * brightness, rgb[2] * brightness);
    }
  }
}
function dataSet(image: ImageBuffer, pixelIndex: number, r: number, g: number, b: number): void {
  const index = pixelIndex * 4;
  image.data[index] = r;
  image.data[index + 1] = g;
  image.data[index + 2] = b;
  image.data[index + 3] = 255;
}
