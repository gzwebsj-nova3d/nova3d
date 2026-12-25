import {
  Mat4,
  Quat,
  Vec3,
  type Geometry
} from '@nova3d/core';
export interface EditMeshSnapshot {
  positions: Float32Array;
  indices: Uint32Array;
}
export interface EditFace {
  dead: boolean;
  a: number;
  b: number;
  c: number;
}
export interface EditEdge {
  a: number;
  b: number;
  faces: number[];
}
export interface ExtrudeResult {
  clonedVertices: number[];
  sideFaceIds: number[];
}
const VERTEX_KEY_MUL = 0x10000000;                              
function vertexPairKey(u: number, v: number): number {
  return u < v ? u * VERTEX_KEY_MUL + v : v * VERTEX_KEY_MUL + u;
}
export class EditMesh {
  positions: Float32Array;
  faces: EditFace[];
  edges: EditEdge[];
  edgesByVertex: number[][];
  customNormals: Map<number, Vec3> = new Map();
  private indices: Uint32Array;
  private constructor(positions: Float32Array, indices: Uint32Array) {
    this.positions = positions;
    this.indices = indices;
    this.edgesByVertex = [];
    this.faces = new Array(indices.length / 3);
    for (let i = 0; i < this.faces.length; i++) {
      this.faces[i] = {
        dead: false,
        a: indices[i * 3],
        b: indices[i * 3 + 1],
        c: indices[i * 3 + 2]
      };
    }
    this.edges = [];
    this.rebuildTopology();
  }
  static fromGeometry(geometry: Geometry): EditMesh {
    const attr = geometry.data.attributes.position;
    const indices = geometry.data.indices;
    if (!attr || attr.data.length < 9 || !indices || indices.length < 3) {
      throw new Error('网格必须包含 position 属性与三角形索引');
    }
    const positions = attr.data.slice(0, attr.data.length) as Float32Array;
    const editIndices = new Uint32Array(indices.length);
    for (let i = 0; i < indices.length; i++) {
      editIndices[i] = indices[i];
    }
    return new EditMesh(positions, editIndices);
  }
  get vertexCount(): number {
    return this.positions.length / 3;
  }
  get triangleCount(): number {
    return this.faces.reduce((acc, f) => (f.dead ? acc : acc + 1), 0);
  }
  rebuildTopology(): void {
    const edgeMap = new Map<number, EditEdge>();
    this.edges = [];
    this.edgesByVertex = new Array(this.vertexCount);
    for (let fi = 0; fi < this.faces.length; fi++) {
      const f = this.faces[fi];
      if (f.dead) continue;
      const trips: [number, number][] = [[f.a, f.b], [f.b, f.c], [f.c, f.a]];
      for (const [u, v] of trips) {
        const k = vertexPairKey(u, v);
        let edge = edgeMap.get(k);
        if (!edge) {
          edge = { a: u, b: v, faces: [] };
          edgeMap.set(k, edge);
          this.edges.push(edge);
        }
        edge.faces.push(fi);
      }
    }
    for (let v = 0; v < this.edges.length; v++) {
      const edge = this.edges[v];
      (this.edgesByVertex[edge.a] ?? (this.edgesByVertex[edge.a] = [])).push(v);
      (this.edgesByVertex[edge.b] ?? (this.edgesByVertex[edge.b] = [])).push(v);
    }
    for (let fi = 0; fi < this.faces.length; fi++) {
      const f = this.faces[fi];
      if (f.dead) continue;
      this.indices[fi * 3] = f.a;
      this.indices[fi * 3 + 1] = f.b;
      this.indices[fi * 3 + 2] = f.c;
    }
  }
  buildRenderIndices(): Uint32Array {
    let alive = 0;
    for (const f of this.faces) if (!f.dead) alive++;
    const out = new Uint32Array(alive * 3);
    let k = 0;
    for (const f of this.faces) {
      if (f.dead) continue;
      out[k++] = f.a;
      out[k++] = f.b;
      out[k++] = f.c;
    }
    return out;
  }
  snapshot(): EditMeshSnapshot {
    return {
      positions: this.positions.slice(0, this.positions.length),
      indices: this.indices.slice(0, this.indices.length)
    };
  }
  restore(snapshot: EditMeshSnapshot): void {
    this.positions = snapshot.positions.slice(0, snapshot.positions.length);
    this.indices = snapshot.indices.slice(0, snapshot.indices.length);
    const faceCount = this.indices.length / 3;
    this.faces.length = faceCount;
    for (let fi = 0; fi < faceCount; fi++) {
      const f = this.faces[fi];
      f.dead = false;
      f.a = this.indices[fi * 3];
      f.b = this.indices[fi * 3 + 1];
      f.c = this.indices[fi * 3 + 2];
    }
    this.rebuildTopology();
  }
  position(index: number, out: Vec3 = new Vec3()): Vec3 {
    return out.set(
      this.positions[index * 3],
      this.positions[index * 3 + 1],
      this.positions[index * 3 + 2]
    );
  }
  setPosition(index: number, value: Vec3): void {
    this.positions[index * 3] = value.x;
    this.positions[index * 3 + 1] = value.y;
    this.positions[index * 3 + 2] = value.z;
  }
  growPositions(extra: number): Float32Array {
    if (extra <= 0) return this.positions;
    const newV = this.vertexCount + extra;
    const next = new Float32Array(newV * 3);
    next.set(this.positions);
    this.positions = next;
    return next;
  }
  appendFace(v0: number, v1: number, v2: number): number {
    this.faces.push({ dead: false, a: v0, b: v1, c: v2 });
    const fi = this.faces.length - 1;
    this.indices[fi * 3] = v0;
    this.indices[fi * 3 + 1] = v1;
    this.indices[fi * 3 + 2] = v2;
    return fi;
  }
}
export function selectCoplanarFaces(
  mesh: EditMesh,
  seedTriangleId: number,
  angleEps = 1e-4
): number[] {
  const seed = mesh.faces[seedTriangleId];
  if (!seed || seed.dead) return [];
  const group = new Set<number>([seedTriangleId]);
  const normals = new Map<number, Vec3>();
  const normalOf = (fi: number): Vec3 => {
    let n = normals.get(fi);
    if (!n) {
      const f = mesh.faces[fi];
      n = mesh.position(f.b).clone().sub(mesh.position(f.a))
        .cross(mesh.position(f.c).clone().sub(mesh.position(f.a))).normalize();
      normals.set(fi, n);
    }
    return n;
  };
  const fans: number[][] = new Array(mesh.vertexCount);
  for (let fi = 0; fi < mesh.faces.length; fi++) {
    if (mesh.faces[fi].dead) continue;
    for (const v of [mesh.faces[fi].a, mesh.faces[fi].b, mesh.faces[fi].c]) {
      (fans[v] ?? (fans[v] = [])).push(fi);
    }
  }
  const pending = [seedTriangleId];
  const seedNormal = normalOf(seedTriangleId);
  while (pending.length) {
    const fi = pending.pop()!;
    for (const v of [mesh.faces[fi].a, mesh.faces[fi].b, mesh.faces[fi].c]) {
      const neighbours = fans[v] ?? [];
      for (const other of neighbours) {
        if (group.has(other)) continue;
        const n = normalOf(other);
        if (n.dot(seedNormal) < 1 - angleEps) continue;
        group.add(other);
        pending.push(other);
      }
    }
  }
  return [...group];
}
export function boundaryLoopOf(mesh: EditMesh, triangleIds: Set<number>): number[][] {
  const fullKey = (u: number, v: number) => u * VERTEX_KEY_MUL + v;                          
  const directed = new Map<number, number[]>();
  for (const fi of triangleIds) {
    const f = mesh.faces[fi];
    if (!f || f.dead) continue;
    const trips: [number, number][] = [[f.a, f.b], [f.b, f.c], [f.c, f.a]];
    for (const [u, v] of trips) {
      directed.set(fullKey(u, v), [u, v]);
    }
  }
  const nextOf = new Map<number, number>();
  for (const [, [u, v]] of directed) {
    if (directed.has(fullKey(v, u))) continue;       
    nextOf.set(u, v);
  }
  const usedV = new Set<number>();
  const loops: number[][] = [];
  for (const [u, v] of nextOf.entries()) {
    if (usedV.has(u)) continue;
    const loop: number[] = [u];
    usedV.add(u);
    let cur: number | undefined = v;
    while (cur !== undefined && cur !== u && !usedV.has(cur) && nextOf.has(cur)) {
      loop.push(cur);
      usedV.add(cur);
      cur = nextOf.get(cur);
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}
export function extrudeFaces(mesh: EditMesh, triangleIds: Set<number>): ExtrudeResult | null {
  const alive = [...triangleIds].filter((fi) => !mesh.faces[fi]?.dead);
  if (!alive.length) return null;
  const aliveSet = new Set(alive);
  const vertexList: number[] = [];
  const seen = new Set<number>();
  for (const fi of alive) {
    const f = mesh.faces[fi];
    for (const v of [f.a, f.b, f.c]) {
      if (seen.has(v)) continue;
      seen.add(v);
      vertexList.push(v);
    }
  }
  const clonedVertices: number[] = [];
  {
    const base = mesh.vertexCount;
    mesh.growPositions(vertexList.length);
    for (let k = 0; k < vertexList.length; k++) {
      const c = base + k;
      clonedVertices.push(c);
      mesh.positions[c * 3] = mesh.positions[vertexList[k] * 3];
      mesh.positions[c * 3 + 1] = mesh.positions[vertexList[k] * 3 + 1];
      mesh.positions[c * 3 + 2] = mesh.positions[vertexList[k] * 3 + 2];
    }
  }
  const mapOldToClone = new Map<number, number>();
  for (let k = 0; k < vertexList.length; k++) mapOldToClone.set(vertexList[k], clonedVertices[k]);
  const boundaryPairs: number[][] = [];
  for (const edge of mesh.edges) {
    const f0In = edge.faces.some((fi) => aliveSet.has(fi) && !mesh.faces[fi].dead);
    if (edge.faces.length === 1) {
      const fi = edge.faces[0];
      const f = mesh.faces[fi];
      const pair = orientedTriplet(f, edge);
      if (pair) boundaryPairs.push(pair);
    } else if (edge.faces.length === 2) {
      const oneIn = edge.faces.filter((fib) => aliveSet.has(fib) && !mesh.faces[fib].dead).length;
      if (oneIn === 1) {
        const fi = edge.faces.find((fib) => aliveSet.has(fib) && !mesh.faces[fib].dead)!;
        const f = mesh.faces[fi];
        const pair = orientedTriplet(f, edge);
        if (pair) boundaryPairs.push(pair);
      }
    } else {
      void f0In;
    }
  }
  for (const fi of alive) {
    const f = mesh.faces[fi];
    f.a = mapOldToClone.get(f.a) ?? f.a;
    f.b = mapOldToClone.get(f.b) ?? f.b;
    f.c = mapOldToClone.get(f.c) ?? f.c;
  }
  const sideFaceIds: number[] = [];
  for (const [u, v] of boundaryPairs) {
    const cu = mapOldToClone.get(u) ?? u;
    const cv = mapOldToClone.get(v) ?? v;
    sideFaceIds.push(mesh.appendFace(u, v, cv));
    sideFaceIds.push(mesh.appendFace(u, cv, cu));
  }
  mesh.rebuildTopology();
  return { clonedVertices, sideFaceIds };
}
function orientedTriplet(f: EditFace, edge: EditEdge): number[] | null {
  const trips: [number, number][] = [[f.a, f.b], [f.b, f.c], [f.c, f.a]];
  for (const [u, v] of trips) {
    if ((u === edge.a && v === edge.b) || (u === edge.b && v === edge.a)) return [u, v];
  }
  return null;
}
export function subdivideFaces(mesh: EditMesh, triangleIds: Set<number>): void {
  const alive = [...triangleIds].filter((fi) => !mesh.faces[fi]?.dead);
  if (!alive.length) return;
  const triangles: [number, number, number][] = alive.map((fi) => {
    const f = mesh.faces[fi];
    return [f.a, f.b, f.c];
  });
  const edgeList: [number, number][] = [];
  const edgeSeen = new Set<number>();
  for (const [a, b, c] of triangles) {
    for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
      const k = vertexPairKey(u, v);
      if (edgeSeen.has(k)) continue;
      edgeSeen.add(k);
      edgeList.push([u, v]);
    }
  }
  const base = mesh.vertexCount;
  mesh.growPositions(edgeList.length);
  edgeList.forEach(([u, v], k) => {
    const mid = base + k;
    mesh.positions[mid * 3] = (mesh.positions[u * 3] + mesh.positions[v * 3]) / 2;
    mesh.positions[mid * 3 + 1] = (mesh.positions[u * 3 + 1] + mesh.positions[v * 3 + 1]) / 2;
    mesh.positions[mid * 3 + 2] = (mesh.positions[u * 3 + 2] + mesh.positions[v * 3 + 2]) / 2;
  });
  const midOf = new Map<number, number>();
  edgeList.forEach(([u, v], k) => {
    midOf.set(vertexPairKey(u, v), base + k);
  });
  const midpointOf = (u: number, v: number) => midOf.get(vertexPairKey(u, v))!;
  alive.forEach((fi, index) => {
    const [a, b, c] = triangles[index];
    const ab = midpointOf(a, b);
    const bc = midpointOf(b, c);
    const ca = midpointOf(c, a);
    const f = mesh.faces[fi];
    f.a = ab;
    f.b = bc;
    f.c = ca;
    mesh.appendFace(a, ab, ca);
    mesh.appendFace(ab, b, bc);
    mesh.appendFace(ca, bc, c);
  });
  mesh.rebuildTopology();
}
export function deleteFacesMesh(mesh: EditMesh, triangleIds: Set<number>): void {
  for (const fi of triangleIds) {
    const f = mesh.faces[fi];
    if (f) f.dead = true;
  }
  mesh.rebuildTopology();
}
export function applyTransformToVertices(
  mesh: EditMesh,
  vertexIds: Iterable<number>,
  matrix: Mat4
): void {
  for (const v of vertexIds) {
    mesh.setPosition(v, matrix.transformPoint(mesh.position(v)));
  }
}
export function weldVertices(mesh: EditMesh, eps: number, onlyIds?: Set<number>): number {
  const inv = eps > 0 ? 1 / eps : 1e9;
  const bucket = new Map<string, number>();
  const remap = new Map<number, number>();
  const quant = (x: number) => Math.round(x * inv);
  for (let v = mesh.vertexCount - 1; v >= 0; v--) {
    if (onlyIds && !onlyIds.has(v)) continue;
    const x = mesh.positions[v * 3];
    const y = mesh.positions[v * 3 + 1];
    const z = mesh.positions[v * 3 + 2];
    const k = `${quant(x)},${quant(y)},${quant(z)}`;
    const existing = bucket.get(k);
    if (existing === undefined) {
      bucket.set(k, v);
    } else {
      remap.set(v, existing);
    }
  }
  const merged = remap.size;
  if (merged === 0) return 0;
  for (const f of mesh.faces) {
    if (f.dead) continue;
    if (remap.has(f.a)) f.a = remap.get(f.a)!;
    if (remap.has(f.b)) f.b = remap.get(f.b)!;
    if (remap.has(f.c)) f.c = remap.get(f.c)!;
  }
  mesh.rebuildTopology();
  return merged;
}
export function recomputeNormals(mesh: EditMesh): Float32Array {
  const normals = new Float32Array(mesh.positions.length);
  const accumulate = (ia: number, ib: number, ic: number) => {
    const ax = mesh.positions[ia * 3], ay = mesh.positions[ia * 3 + 1], az = mesh.positions[ia * 3 + 2];
    const bx = mesh.positions[ib * 3], by = mesh.positions[ib * 3 + 1], bz = mesh.positions[ib * 3 + 2];
    const cx = mesh.positions[ic * 3], cy = mesh.positions[ic * 3 + 1], cz = mesh.positions[ic * 3 + 2];
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    normals[ia * 3] += nx; normals[ia * 3 + 1] += ny; normals[ia * 3 + 2] += nz;
    normals[ib * 3] += nx; normals[ib * 3 + 1] += ny; normals[ib * 3 + 2] += nz;
    normals[ic * 3] += nx; normals[ic * 3 + 1] += ny; normals[ic * 3 + 2] += nz;
  };
  for (const f of mesh.faces) {
    if (f.dead) continue;
    accumulate(f.a, f.b, f.c);
  }
  for (let i = 0; i < normals.length; i += 3) {
    const v = i / 3;
    const custom = mesh.customNormals.get(v);
    if (custom) {
      const len = Math.hypot(custom.x, custom.y, custom.z) || 1;
      normals[i] = custom.x / len;
      normals[i + 1] = custom.y / len;
      normals[i + 2] = custom.z / len;
      continue;
    }
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    normals[i] /= len;
    normals[i + 1] /= len;
    normals[i + 2] /= len;
  }
  return normals;
}
export function deleteVerticesMesh(mesh: EditMesh, vertexIds: Set<number>): number {
  let removed = 0;
  for (let fi = 0; fi < mesh.faces.length; fi++) {
    const f = mesh.faces[fi];
    if (f.dead) continue;
    if (vertexIds.has(f.a) || vertexIds.has(f.b) || vertexIds.has(f.c)) {
      f.dead = true;
      removed++;
      for (const v of [f.a, f.b, f.c]) mesh.customNormals.delete(v);
    }
  }
  mesh.rebuildTopology();
  return removed;
}
export function rotateNormals(mesh: EditMesh, vertexIds: Iterable<number>, axis: Vec3, angle: number, center?: Vec3): void {
  const q = new Quat().setFromAxisAngle(axis, angle);
  for (const v of vertexIds) {
    const n = mesh.customNormals.get(v);
    if (!n) continue;
    if (center) {
      const rel = n.clone().sub(center).applyQuat(q).add(center);
      n.copy(rel);
    } else {
      n.applyQuat(q);
    }
  }
}