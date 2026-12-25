export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  colors: Float32Array;           
}
interface Builder {
  pos: number[];
  nor: number[];
  idx: number[];
  col: number[];
}
function builder(): Builder { return { pos: [], nor: [], idx: [], col: [] }; }
function vertex(b: Builder, x: number, y: number, z: number, nx: number, ny: number, nz: number, color: [number, number, number]): number {
  const i = b.pos.length / 3;
  b.pos.push(x, y, z);
  b.nor.push(nx, ny, nz);
  b.col.push(color[0], color[1], color[2]);
  return i;
}
function tri(b: Builder, a: number, c: number, d: number): void { b.idx.push(a, c, d); }
function quad(b: Builder, a: number, c: number, d: number, e: number): void { tri(b, a, c, d); tri(b, a, d, e); }
function done(b: Builder): MeshData {
  return {
    positions: Float32Array.from(b.pos),
    normals: Float32Array.from(b.nor),
    indices: Uint32Array.from(b.idx),
    colors: Float32Array.from(b.col),
  };
}
function norm(v: [number, number, number]): [number, number, number] {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function box(color: [number, number, number]): MeshData {
  const b = builder();
  const faces: Array<{ n: [number, number, number]; u: [number, number, number]; v: [number, number, number] }> = [
    { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
    { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
    { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
    { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
    { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
    { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  ];
  for (const f of faces) {
    const base = b.pos.length / 3;
    const corners: Array<[number, number, number]> = [
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
    ];
    for (const [cu, cv] of corners) {
      const x = (f.u[0] * cu + f.v[0] * cv + f.n[0]) * 0.5;
      const y = (f.u[1] * cu + f.v[1] * cv + f.n[1]) * 0.5;
      const z = (f.u[2] * cu + f.v[2] * cv + f.n[2]) * 0.5;
      vertex(b, x, y, z, f.n[0], f.n[1], f.n[2], color);
    }
    quad(b, base, base + 1, base + 2, base + 3);
  }
  return done(b);
}
function sphere(color: [number, number, number], seg = 32, rings = 20): MeshData {
  const b = builder();
  const grid: number[][] = [];
  for (let r = 0; r <= rings; r++) {
    const theta = Math.PI * r / rings;
    const row: number[] = [];
    for (let s = 0; s <= seg; s++) {
      const phi = 2 * Math.PI * s / seg;
      const nx = Math.sin(theta) * Math.cos(phi);
      const ny = Math.cos(theta);
      const nz = Math.sin(theta) * Math.sin(phi);
      row.push(vertex(b, nx * 0.5, ny * 0.5, nz * 0.5, nx, ny, nz, color));
    }
    grid.push(row);
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
    quad(b, grid[r][s], grid[r][s + 1], grid[r + 1][s + 1], grid[r + 1][s]);
  }
  return done(b);
}
function icosphere(color: [number, number, number], subdiv = 2): MeshData {
  const t = (1 + Math.sqrt(5)) / 2;
  let verts: [number, number, number][] = ([
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ] as [number, number, number][]).map(norm);
  let faces: number[][] = [
    [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
    [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
    [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
    [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1],
  ];
  const midCache = new Map<string, number>();
  const midpoint = (a: number, c: number): number => {
    const key = a < c ? `${a}_${c}` : `${c}_${a}`;
    const hit = midCache.get(key);
    if (hit !== undefined) return hit;
    const va = verts[a], vc = verts[c];
    const m = norm([(va[0] + vc[0]) / 2, (va[1] + vc[1]) / 2, (va[2] + vc[2]) / 2]);
    const idx = verts.push(m) - 1;
    midCache.set(key, idx);
    return idx;
  };
  for (let it = 0; it < subdiv; it++) {
    const next: number[][] = [];
    for (const [a, c, d] of faces) {
      const ab = midpoint(a, c), bc = midpoint(c, d), ca = midpoint(d, a);
      next.push([a, ab, ca], [c, bc, ab], [d, ca, bc], [ab, bc, ca]);
    }
    faces = next;
  }
  const b = builder();
  const ids = verts.map((v) => vertex(b, v[0] * 0.5, v[1] * 0.5, v[2] * 0.5, v[0], v[1], v[2], color));
  for (const [a, c, d] of faces) tri(b, ids[a], ids[c], ids[d]);
  return done(b);
}
function cylinder(color: [number, number, number], seg = 32, topR = 0.5, botR = 0.5, height = 1): MeshData {
  const b = builder();
  const bottom: number[] = [], top: number[] = [];
  for (let s = 0; s <= seg; s++) {
    const phi = 2 * Math.PI * s / seg;
    const cx = Math.cos(phi), cz = Math.sin(phi);
    bottom.push(vertex(b, cx * botR, -height / 2, cz * botR, cx, 0, cz, color));
    top.push(vertex(b, cx * topR, height / 2, cz * topR, cx, 0, cz, color));
  }
  for (let s = 0; s < seg; s++) quad(b, bottom[s], bottom[s + 1], top[s + 1], top[s]);
  const tc = vertex(b, 0, height / 2, 0, 0, 1, 0, color);
  for (let s = 0; s < seg; s++) tri(b, tc, top[s], top[s + 1]);
  const bc = vertex(b, 0, -height / 2, 0, 0, -1, 0, color);
  for (let s = 0; s < seg; s++) tri(b, bc, bottom[s + 1], bottom[s]);
  return done(b);
}
function cone(color: [number, number, number]): MeshData { return cylinder(color, 16, 0, 0.5, 1); }
function capsule(color: [number, number, number]): MeshData {
  const b = builder();
  const body = cylinder(color, 16, 0.35, 0.35, 0.5);
  appendMesh(b, body, [0, 0, 0]);
  const top = sphere(color, 16, 6);
  appendMesh(b, scaleMesh(top, [0.7, 0.7, 0.7]), [0, 0.25, 0]);
  const bot = sphere(color, 16, 6);
  appendMesh(b, scaleMesh(bot, [0.7, 0.7, 0.7]), [0, -0.25, 0]);
  return done(b);
}
function pyramid(color: [number, number, number]): MeshData {
  const b = builder();
  const base = [
    vertex(b, -0.5, -0.5, -0.5, 0, -1, 0, color),
    vertex(b, 0.5, -0.5, -0.5, 0, -1, 0, color),
    vertex(b, 0.5, -0.5, 0.5, 0, -1, 0, color),
    vertex(b, -0.5, -0.5, 0.5, 0, -1, 0, color),
  ];
  quad(b, base[0], base[1], base[2], base[3]);
  const apex = vertex(b, 0, 0.6, 0, 0, 1, 0, color);
  for (let i = 0; i < 4; i++) {
    const p0 = base[i], p1 = base[(i + 1) % 4];
    tri(b, p0, p1, apex);
  }
  return done(b);
}
function wedge(color: [number, number, number]): MeshData {
  const b = builder();
  const v = [
    vertex(b, -0.5, -0.5, -0.5, 0, -1, 0, color),
    vertex(b, 0.5, -0.5, -0.5, 0, -1, 0, color),
    vertex(b, 0.5, -0.5, 0.5, 0, -1, 0, color),
    vertex(b, -0.5, -0.5, 0.5, 0, -1, 0, color),
    vertex(b, -0.5, 0.5, -0.5, 0, 0, -1, color),
    vertex(b, 0.5, -0.5, -0.5, 0, 0, -1, color),
  ];
  quad(b, v[0], v[1], v[2], v[3]);
  tri(b, v[0], v[4], v[5]);
  tri(b, v[0], v[5], v[1]);
  tri(b, v[4], v[3], v[2]);
  tri(b, v[4], v[2], v[5]);
  return done(b);
}
function torus(color: [number, number, number], seg = 48, tubeSeg = 24, R = 0.35, r = 0.14): MeshData {
  const b = builder();
  const grid: number[][] = [];
  for (let i = 0; i <= seg; i++) {
    const u = 2 * Math.PI * i / seg;
    const row: number[] = [];
    for (let j = 0; j <= tubeSeg; j++) {
      const v = 2 * Math.PI * j / tubeSeg;
      const nx = Math.cos(u) * Math.cos(v), ny = Math.sin(v), nz = Math.sin(u) * Math.cos(v);
      row.push(vertex(b, (R + r * Math.cos(v)) * Math.cos(u) * 2, r * Math.sin(v) * 2, (R + r * Math.cos(v)) * Math.sin(u) * 2, nx, ny, nz, color));
    }
    grid.push(row);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < tubeSeg; j++) {
    quad(b, grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
  }
  return done(b);
}
function ribbon(color: [number, number, number], waves = 8): MeshData {
  const b = builder();
  const grid: number[][] = [];
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = (t - 0.5);
    const z = Math.sin(t * Math.PI * waves) * 0.15;
    const y = Math.cos(t * Math.PI * waves) * 0.05;
    const row: number[] = [];
    row.push(vertex(b, x, y, z - 0.15, 0, 1, 0, color));
    row.push(vertex(b, x, y, z + 0.15, 0, 1, 0, color));
    grid.push(row);
  }
  for (let i = 0; i < steps; i++) quad(b, grid[i][0], grid[i + 1][0], grid[i + 1][1], grid[i][1]);
  return done(b);
}
function scaleMesh(m: MeshData, s: [number, number, number]): MeshData {
  const p = new Float32Array(m.positions.length);
  for (let i = 0; i < m.positions.length; i += 3) {
    p[i] = m.positions[i] * s[0]; p[i + 1] = m.positions[i + 1] * s[1]; p[i + 2] = m.positions[i + 2] * s[2];
  }
  return { ...m, positions: p };
}
function appendMesh(b: Builder, m: MeshData, offset: [number, number, number]): void {
  const base = b.pos.length / 3;
  for (let i = 0; i < m.positions.length; i += 3) {
    vertex(b, m.positions[i] + offset[0], m.positions[i + 1] + offset[1], m.positions[i + 2] + offset[2],
      m.normals[i], m.normals[i + 1], m.normals[i + 2], [m.colors[i], m.colors[i + 1], m.colors[i + 2]]);
  }
  for (let i = 0; i < m.indices.length; i++) b.idx.push(base + m.indices[i]);
}
export function generatePrimitive(type: string, color: [number, number, number]): MeshData {
  switch (type) {
    case 'box': return box(color);
    case 'sphere': return sphere(color);
    case 'icosphere': return icosphere(color, 1);
    case 'capsule': return capsule(color);
    case 'cylinder': return cylinder(color);
    case 'cone': return cone(color);
    case 'pyramid': return pyramid(color);
    case 'wedge': return wedge(color);
    case 'torus': return torus(color);
    case 'ribbon': return ribbon(color);
    default: return box(color);
  }
}
export function transformMesh(m: MeshData, position: [number, number, number], scale: [number, number, number]): MeshData {
  const p = new Float32Array(m.positions.length);
  for (let i = 0; i < m.positions.length; i += 3) {
    p[i] = m.positions[i] * scale[0] + position[0];
    p[i + 1] = m.positions[i + 1] * scale[1] + position[1];
    p[i + 2] = m.positions[i + 2] * scale[2] + position[2];
  }
  return { ...m, positions: p };
}
export function mergeMeshes(meshes: MeshData[]): MeshData {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], col: number[] = [];
  for (const m of meshes) {
    const base = pos.length / 3;
    for (let i = 0; i < m.positions.length; i++) { pos.push(m.positions[i]); nor.push(m.normals[i]); col.push(m.colors[i]); }
    for (let i = 0; i < m.indices.length; i++) idx.push(base + m.indices[i]);
  }
  return {
    positions: Float32Array.from(pos), normals: Float32Array.from(nor),
    indices: Uint32Array.from(idx), colors: Float32Array.from(col),
  };
}
