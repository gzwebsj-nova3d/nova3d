import type { PrimitiveShape, Vec3Tuple } from '../model/types';
export interface RenderMesh {
  vertices: Vec3Tuple[];
  faces: number[][];
  doubleSided?: boolean;
}
const BOX: RenderMesh = {
  vertices: [
    [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5],
    [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]
  ],
  faces: [
    [0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6],
    [0, 4, 5], [0, 5, 1], [3, 2, 6], [3, 6, 7],
    [1, 5, 6], [1, 6, 2], [0, 3, 7], [0, 7, 4]
  ]
};
const PLANE: RenderMesh = {
  vertices: [[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5]],
  faces: [[0, 1, 2], [0, 2, 3]],
  doubleSided: true
};
function createSphere(segments = 12, rings = 7): RenderMesh {
  const vertices: Vec3Tuple[] = [];
  const faces: number[][] = [];
  for (let y = 0; y <= rings; y++) {
    const phi = Math.PI * y / rings;
    for (let x = 0; x < segments; x++) {
      const theta = Math.PI * 2 * x / segments;
      vertices.push([
        Math.sin(phi) * Math.cos(theta) * 0.5,
        Math.cos(phi) * 0.5,
        Math.sin(phi) * Math.sin(theta) * 0.5
      ]);
    }
  }
  for (let y = 0; y < rings; y++) {
    for (let x = 0; x < segments; x++) {
      const a = y * segments + x;
      const b = y * segments + (x + 1) % segments;
      const c = (y + 1) * segments + (x + 1) % segments;
      const d = (y + 1) * segments + x;
      faces.push([a, b, c], [a, c, d]);
    }
  }
  return { vertices, faces };
}
function createCylinder(segments = 12, cone = false): RenderMesh {
  const vertices: Vec3Tuple[] = [];
  const faces: number[][] = [];
  const topRadius = cone ? 0.02 : 0.5;
  for (let i = 0; i < segments; i++) {
    const angle = Math.PI * 2 * i / segments;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    vertices.push([x * 0.5, -0.5, z * 0.5]);
    vertices.push([x * topRadius, 0.5, z * topRadius]);
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = ((i + 1) % segments) * 2;
    faces.push([a, b, b + 1], [a, b + 1, a + 1]);
  }
  for (let i = 1; i < segments - 1; i++) {
    faces.push([0, i * 2, (i + 1) * 2]);
    const top = segments * 2 - 2;
    faces.push([top, top - i * 2, top - (i + 1) * 2]);
  }
  return { vertices, faces };
}
function createCapsule(segments = 10): RenderMesh {
  const cylinder = createCylinder(segments);
  const vertices = cylinder.vertices.map(([x, y, z]): Vec3Tuple => [x * 0.8, y * 0.7, z * 0.8]);
  const faces = cylinder.faces;
  const topCenter = vertices.length;
  vertices.push([0, 0.85, 0]);
  const bottomCenter = vertices.length;
  vertices.push([0, -0.85, 0]);
  for (let i = 0; i < segments; i++) {
    const a = i * 2 + 1;
    const b = ((i + 1) % segments) * 2 + 1;
    faces.push([a, b, topCenter]);
    const c = i * 2;
    const d = ((i + 1) % segments) * 2;
    faces.push([d, c, bottomCenter]);
  }
  return { vertices, faces };
}
const cache = new Map<PrimitiveShape, RenderMesh>();
export function meshFor(shape: PrimitiveShape): RenderMesh {
  const cached = cache.get(shape);
  if (cached) return cached;
  let mesh: RenderMesh;
  switch (shape) {
    case 'box': mesh = BOX; break;
    case 'plane': mesh = PLANE; break;
    case 'sphere': mesh = createSphere(); break;
    case 'cylinder': mesh = createCylinder(); break;
    case 'cone': mesh = createCylinder(12, true); break;
    case 'capsule': mesh = createCapsule(); break;
    default: mesh = BOX;
  }
  cache.set(shape, mesh);
  return mesh;
}
export function transformMesh(mesh: RenderMesh, position: Vec3Tuple, scale: Vec3Tuple, yaw = 0): Vec3Tuple[] {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return mesh.vertices.map(([x, y, z]) => {
    const sx = x * scale[0];
    const sy = y * scale[1];
    const sz = z * scale[2];
    return [
      sx * cos + sz * sin + position[0],
      sy + position[1],
      -sx * sin + sz * cos + position[2]
    ];
  });
}
