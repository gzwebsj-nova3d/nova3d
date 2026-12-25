import { Geometry, GeometryData, VertexAttribute } from '../render/Geometry';
function buildNormals(
  positions: Float32Array,
  indices: Uint16Array | Uint32Array | undefined
): Float32Array {
  const count = positions.length / 3;
  const normals = new Float32Array(positions.length);
  const accumulate = (ia: number, ib: number, ic: number) => {
    const ax = positions[ia * 3], ay = positions[ia * 3 + 1], az = positions[ia * 3 + 2];
    const bx = positions[ib * 3], by = positions[ib * 3 + 1], bz = positions[ib * 3 + 2];
    const cx = positions[ic * 3], cy = positions[ic * 3 + 1], cz = positions[ic * 3 + 2];
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    normals[ia * 3] += nx; normals[ia * 3 + 1] += ny; normals[ia * 3 + 2] += nz;
    normals[ib * 3] += nx; normals[ib * 3 + 1] += ny; normals[ib * 3 + 2] += nz;
    normals[ic * 3] += nx; normals[ic * 3 + 1] += ny; normals[ic * 3 + 2] += nz;
  };
  if (indices) {
    for (let i = 0; i < indices.length; i += 3) {
      accumulate(indices[i], indices[i + 1], indices[i + 2]);
    }
  } else {
    for (let i = 0; i < count; i += 3) {
      accumulate(i, i + 1, i + 2);
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    normals[i] /= len;
    normals[i + 1] /= len;
    normals[i + 2] /= len;
  }
  return normals;
}
function attr(size: number, data: Float32Array | Uint16Array | Uint32Array): VertexAttribute {
  return { size, data };
}
export interface BoxOptions {
  width?: number;
  height?: number;
  depth?: number;
  segments?: number;
}
export interface RoundedBoxOptions {
  width?: number;
  height?: number;
  depth?: number;
  radius?: number;
  segments?: number;
}
export const GeometryFactory = {
  box(opts: BoxOptions = {}): Geometry {
    const w = (opts.width ?? 1) / 2;
    const h = (opts.height ?? 1) / 2;
    const d = (opts.depth ?? 1) / 2;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const faces: Array<[number[], number[], number[][]]> = [
      [[0, 0, 1], [0, 0, d], [[-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]]],
      [[0, 0, -1], [0, 0, -d], [[w, -h, -d], [-w, -h, -d], [-w, h, -d], [w, h, -d]]],
      [[1, 0, 0], [w, 0, 0], [[w, -h, d], [w, -h, -d], [w, h, -d], [w, h, d]]],
      [[-1, 0, 0], [-w, 0, 0], [[-w, -h, -d], [-w, -h, d], [-w, h, d], [-w, h, -d]]],
      [[0, 1, 0], [0, h, 0], [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]]],
      [[0, -1, 0], [0, -h, 0], [[-w, -h, -d], [w, -h, -d], [w, -h, d], [-w, -h, d]]]
    ];
    const faceUV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const [n, , verts] of faces) {
      const base = positions.length / 3;
      for (let i = 0; i < 4; i++) {
        positions.push(verts[i][0], verts[i][1], verts[i][2]);
        normals.push(n[0], n[1], n[2]);
        uvs.push(faceUV[i][0], faceUV[i][1]);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(positions)),
        normal: attr(3, new Float32Array(normals)),
        uv: attr(2, new Float32Array(uvs))
      },
      indices: new Uint16Array(indices)
    });
  },
  roundedBox(opts: RoundedBoxOptions = {}): Geometry {
    const w = opts.width ?? 1;
    const h = opts.height ?? 1;
    const d = opts.depth ?? 1;
    const halfW = w / 2;
    const halfH = h / 2;
    const halfD = d / 2;
    const radius = Math.min(
      opts.radius ?? Math.min(w, h, d) * 0.06,
      Math.min(halfW, halfH, halfD) * 0.98
    );
    if (radius <= 1e-4) return GeometryFactory.box({ width: w, height: h, depth: d });
    const ext = [halfW - radius, halfH - radius, halfD - radius];
    const half = [halfW, halfH, halfD];
    const seg = Math.max(1, Math.round(opts.segments ?? 3));
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const addVertex = (
      x: number, y: number, z: number,
      nx: number, ny: number, nz: number,
      u: number, v: number
    ): number => {
      positions.push(x, y, z);
      normals.push(nx, ny, nz);
      uvs.push(u, v);
      return positions.length / 3 - 1;
    };
    const addTriangle = (ia: number, ib: number, ic: number): void => {
      const ax = positions[ia * 3], ay = positions[ia * 3 + 1], az = positions[ia * 3 + 2];
      const bx = positions[ib * 3], by = positions[ib * 3 + 1], bz = positions[ib * 3 + 2];
      const cx = positions[ic * 3], cy = positions[ic * 3 + 1], cz = positions[ic * 3 + 2];
      const fx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
      const fy = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      const fz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      const dot = fx * (normals[ia * 3] + normals[ib * 3] + normals[ic * 3])
        + fy * (normals[ia * 3 + 1] + normals[ib * 3 + 1] + normals[ic * 3 + 1])
        + fz * (normals[ia * 3 + 2] + normals[ib * 3 + 2] + normals[ic * 3 + 2]);
      if (dot >= 0) indices.push(ia, ib, ic);
      else indices.push(ia, ic, ib);
    };
    const addQuad = (a: number, b: number, c: number, e: number): void => {
      addTriangle(a, b, c);
      addTriangle(a, c, e);
    };
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      for (const sign of [-1, 1]) {
        const corners: Array<[number, number]> = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        const faceUv: Array<[number, number]> = [[0, 0], [1, 0], [1, 1], [0, 1]];
        const ids = corners.map(([su, sv], index) => {
          const p = [0, 0, 0];
          p[axis] = half[axis] * sign;
          p[u] = ext[u] * su;
          p[v] = ext[v] * sv;
          const n = [0, 0, 0];
          n[axis] = sign;
          return addVertex(p[0], p[1], p[2], n[0], n[1], n[2], faceUv[index][0], faceUv[index][1]);
        });
        addQuad(ids[0], ids[1], ids[2], ids[3]);
      }
    }
    for (let axis = 0; axis < 3; axis++) {
      const b = (axis + 1) % 3;
      const c = (axis + 2) % 3;
      for (const sb of [-1, 1]) {
        for (const sc of [-1, 1]) {
          const rows: number[][] = [];
          for (let i = 0; i <= seg; i++) {
            const angle = (i / seg) * (Math.PI / 2);
            const cb = Math.cos(angle);
            const cc = Math.sin(angle);
            const row: number[] = [];
            for (const sa of [-1, 1]) {
              const p = [0, 0, 0];
              p[axis] = ext[axis] * sa;
              p[b] = (ext[b] + radius * cb) * sb;
              p[c] = (ext[c] + radius * cc) * sc;
              const n = [0, 0, 0];
              n[b] = cb * sb;
              n[c] = cc * sc;
              row.push(addVertex(
                p[0], p[1], p[2],
                n[0], n[1], n[2],
                i / seg, sa > 0 ? 1 : 0
              ));
            }
            rows.push(row);
          }
          for (let i = 0; i < seg; i++) {
            addQuad(rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]);
          }
        }
      }
    }
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const center = [ext[0] * sx, ext[1] * sy, ext[2] * sz];
          const grid: number[][] = [];
          for (let i = 0; i <= seg; i++) {
            const theta = (i / seg) * (Math.PI / 2);
            const ct = Math.cos(theta);
            const st = Math.sin(theta);
            const row: number[] = [];
            for (let j = 0; j <= seg; j++) {
              const phi = (j / seg) * (Math.PI / 2);
              const cp = Math.cos(phi);
              const sp = Math.sin(phi);
              const dx = ct * cp * sx;
              const dy = st * cp * sy;
              const dz = sp * sz;
              row.push(addVertex(
                center[0] + radius * dx,
                center[1] + radius * dy,
                center[2] + radius * dz,
                dx, dy, dz,
                i / seg, j / seg
              ));
            }
            grid.push(row);
          }
          for (let i = 0; i < seg; i++) {
            for (let j = 0; j < seg; j++) {
              addQuad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
            }
          }
        }
      }
    }
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(positions)),
        normal: attr(3, new Float32Array(normals)),
        uv: attr(2, new Float32Array(uvs))
      },
      indices: new Uint16Array(indices)
    });
  },
  sphere(radius = 0.5, widthSegments = 32, heightSegments = 16): Geometry {
    const ws = Math.max(3, widthSegments);
    const hs = Math.max(2, heightSegments);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let y = 0; y <= hs; y++) {
      const v = y / hs;
      const phi = v * Math.PI;
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);
      for (let x = 0; x <= ws; x++) {
        const u = x / ws;
        const theta = u * Math.PI * 2;
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);
        const nx = sinPhi * cosTheta;
        const ny = cosPhi;
        const nz = sinPhi * sinTheta;
        positions.push(nx * radius, ny * radius, nz * radius);
        normals.push(nx, ny, nz);
        uvs.push(u, 1 - v);
      }
    }
    for (let y = 0; y < hs; y++) {
      for (let x = 0; x < ws; x++) {
        const a = y * (ws + 1) + x;
        const b = a + ws + 1;
        if (y !== 0) indices.push(a, a + 1, b);
        if (y !== hs - 1) indices.push(b, a + 1, b + 1);
      }
    }
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(positions)),
        normal: attr(3, new Float32Array(normals)),
        uv: attr(2, new Float32Array(uvs))
      },
      indices: new Uint16Array(indices)
    });
  },
  icosphere(radius = 0.5): Geometry {
    const t = (1 + Math.sqrt(5)) / 2;
    const vertices = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
    ].map(([x, y, z]) => {
      const length = Math.hypot(x, y, z);
      return [x / length * radius, y / length * radius, z / length * radius];
    });
    const faces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
    ];
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (const face of faces) {
      const [a, b, c] = face.map((index) => vertices[index]);
      const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let nx = ab[1] * ac[2] - ab[2] * ac[1];
      let ny = ab[2] * ac[0] - ab[0] * ac[2];
      let nz = ab[0] * ac[1] - ab[1] * ac[0];
      const length = Math.hypot(nx, ny, nz) || 1;
      nx /= length;
      ny /= length;
      nz /= length;
      const ordered = nx * a[0] + ny * a[1] + nz * a[2] < 0 ? [a, c, b] : [a, b, c];
      if (ordered[1] !== b) [nx, ny, nz] = [-nx, -ny, -nz];
      const base = positions.length / 3;
      for (const vertex of ordered) {
        positions.push(...vertex);
        normals.push(nx, ny, nz);
        uvs.push(0, 0);
      }
      indices.push(base, base + 1, base + 2);
    }
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(positions)),
        normal: attr(3, new Float32Array(normals)),
        uv: attr(2, new Float32Array(uvs))
      },
      indices: new Uint16Array(indices)
    });
  },
  capsule(radius = 0.35, length = 0.3, capSegments = 4, radialSegments = 10): Geometry {
    const caps = Math.max(2, capSegments);
    const sides = Math.max(3, radialSegments);
    const profile: Array<{ y: number; radius: number; latitude: number }> = [];
    for (let index = 0; index <= caps; index++) {
      const latitude = -Math.PI / 2 + index / caps * Math.PI / 2;
      profile.push({ y: -length / 2 + radius * Math.sin(latitude), radius: radius * Math.cos(latitude), latitude });
    }
    for (let index = 1; index <= caps; index++) {
      const latitude = index / caps * Math.PI / 2;
      profile.push({ y: length / 2 + radius * Math.sin(latitude), radius: radius * Math.cos(latitude), latitude });
    }
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let row = 0; row < profile.length; row++) {
      const ring = profile[row];
      for (let column = 0; column <= sides; column++) {
        const angle = column / sides * Math.PI * 2;
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
        positions.push(ring.radius * sin, ring.y, ring.radius * cos);
        normals.push(Math.cos(ring.latitude) * sin, Math.sin(ring.latitude), Math.cos(ring.latitude) * cos);
        uvs.push(column / sides, row / (profile.length - 1));
      }
    }
    for (let row = 0; row < profile.length - 1; row++) {
      for (let column = 0; column < sides; column++) {
        const a = row * (sides + 1) + column;
        const b = a + sides + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(positions)),
        normal: attr(3, new Float32Array(normals)),
        uv: attr(2, new Float32Array(uvs))
      },
      indices: new Uint16Array(indices)
    });
  },
  ribbon(segments = 10): Geometry {
    const count = Math.max(4, segments);
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const thickness = 0.018;
    for (let row = 0; row <= count; row++) {
      const t = row / count;
      const centerX = Math.sin(t * Math.PI * 2) * 0.24;
      const halfWidth = 0.055 + Math.pow(Math.sin(t * Math.PI), 0.7) * 0.24;
      const y = t - 0.5;
      const z = Math.sin(t * Math.PI * 2) * 0.07;
      for (const [x, depth] of [
        [centerX - halfWidth, thickness],
        [centerX + halfWidth, thickness],
        [centerX - halfWidth, -thickness],
        [centerX + halfWidth, -thickness]
      ]) {
        positions.push(x, y, z + depth);
        uvs.push(x + 0.5, t);
      }
    }
    for (let row = 0; row < count; row++) {
      const a = row * 4;
      const b = (row + 1) * 4;
      indices.push(
        a, a + 1, b, a + 1, b + 1, b,
        a + 2, b + 2, a + 3, a + 3, b + 2, b + 3,
        a, b, a + 2, a + 2, b, b + 2,
        a + 1, a + 3, b + 1, a + 3, b + 3, b + 1
      );
    }
    indices.push(0, 2, 1, 1, 2, 3);
    const end = count * 4;
    indices.push(end, end + 1, end + 2, end + 1, end + 3, end + 2);
    const flatPositions: number[] = [];
    const flatNormals: number[] = [];
    const flatUvs: number[] = [];
    for (let offset = 0; offset < indices.length; offset += 3) {
      const [ia, ib, ic] = indices.slice(offset, offset + 3);
      const ax = positions[ia * 3], ay = positions[ia * 3 + 1], az = positions[ia * 3 + 2];
      const bx = positions[ib * 3], by = positions[ib * 3 + 1], bz = positions[ib * 3 + 2];
      const cx = positions[ic * 3], cy = positions[ic * 3 + 1], cz = positions[ic * 3 + 2];
      const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
      const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      const length = Math.hypot(nx, ny, nz) || 1;
      for (const index of [ia, ib, ic]) {
        flatPositions.push(positions[index * 3], positions[index * 3 + 1], positions[index * 3 + 2]);
        flatNormals.push(nx / length, ny / length, nz / length);
        flatUvs.push(uvs[index * 2], uvs[index * 2 + 1]);
      }
    }
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(flatPositions)),
        normal: attr(3, new Float32Array(flatNormals)),
        uv: attr(2, new Float32Array(flatUvs))
      }
    });
  },
  plane(width = 1, height = 1, widthSegments = 1, heightSegments = 1): Geometry {
    const ws = Math.max(1, widthSegments);
    const hs = Math.max(1, heightSegments);
    const hw = width / 2;
    const hh = height / 2;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let iy = 0; iy <= hs; iy++) {
      const y = iy / hs;
      for (let ix = 0; ix <= ws; ix++) {
        const x = ix / ws;
        positions.push(x * width - hw, 0, y * height - hh);
        normals.push(0, 1, 0);
        uvs.push(x, y);
      }
    }
    for (let iy = 0; iy < hs; iy++) {
      for (let ix = 0; ix < ws; ix++) {
        const a = ix + (ws + 1) * iy;
        const b = ix + (ws + 1) * (iy + 1);
        const c = ix + 1 + (ws + 1) * (iy + 1);
        const d = ix + 1 + (ws + 1) * iy;
        indices.push(a, b, d, b, c, d);
      }
    }
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(positions)),
        normal: attr(3, new Float32Array(normals)),
        uv: attr(2, new Float32Array(uvs))
      },
      indices: new Uint16Array(indices)
    });
  },
  cylinder(radiusTop = 0.5, radiusBottom = 0.5, height = 1, radialSegments = 32): Geometry {
    const rs = Math.max(3, radialSegments);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const halfH = height / 2;
    for (let y = 0; y <= 1; y++) {
      const radius = y === 0 ? radiusBottom : radiusTop;
      const py = y === 0 ? -halfH : halfH;
      const v = y;
      for (let x = 0; x <= rs; x++) {
        const u = x / rs;
        const theta = u * Math.PI * 2;
        const sin = Math.sin(theta);
        const cos = Math.cos(theta);
        positions.push(radius * sin, py, radius * cos);
        const slope = (radiusBottom - radiusTop) / height;
        const nx = sin;
        const ny = slope;
        const nz = cos;
        const len = Math.hypot(nx, ny, nz) || 1;
        normals.push(nx / len, ny / len, nz / len);
        uvs.push(u, v);
      }
    }
    for (let x = 0; x < rs; x++) {
      const a = x;
      const b = x + rs + 1;
      indices.push(a, a + 1, b);
      indices.push(b, a + 1, b + 1);
    }
    const addCap = (radius: number, py: number, ny: number) => {
      if (radius <= 0) return;
      const centerIdx = positions.length / 3;
      positions.push(0, py, 0);
      normals.push(0, ny, 0);
      uvs.push(0.5, 0.5);
      const startIdx = positions.length / 3;
      for (let x = 0; x <= rs; x++) {
        const theta = (x / rs) * Math.PI * 2;
        positions.push(radius * Math.sin(theta), py, radius * Math.cos(theta));
        normals.push(0, ny, 0);
        uvs.push(Math.sin(theta) * 0.5 + 0.5, Math.cos(theta) * 0.5 + 0.5);
      }
      for (let x = 0; x < rs; x++) {
        if (ny > 0) indices.push(centerIdx, startIdx + x, startIdx + x + 1);
        else indices.push(centerIdx, startIdx + x + 1, startIdx + x);
      }
    };
    addCap(radiusTop, halfH, 1);
    addCap(radiusBottom, -halfH, -1);
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(positions)),
        normal: attr(3, new Float32Array(normals)),
        uv: attr(2, new Float32Array(uvs))
      },
      indices: positions.length / 3 > 65535
        ? new Uint32Array(indices)
        : new Uint16Array(indices)
    });
  },
  cone(radius = 0.5, height = 1, radialSegments = 32): Geometry {
    return GeometryFactory.cylinder(0, radius, height, radialSegments);
  },
  wedge(width = 1, height = 1, depth = 1): Geometry {
    const w = width / 2;
    const h = height / 2;
    const d = depth / 2;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const faceUV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const addFace = (normal: number[], vertices: number[][]): void => {
      const base = positions.length / 3;
      for (let i = 0; i < vertices.length; i++) {
        positions.push(vertices[i][0], vertices[i][1], vertices[i][2]);
        normals.push(normal[0], normal[1], normal[2]);
        uvs.push(faceUV[i][0], faceUV[i][1]);
      }
      for (let i = 1; i < vertices.length - 1; i++) {
        indices.push(base, base + i, base + i + 1);
      }
    };
    addFace([0, 0, 1], [[-w, -h, d], [w, -h, d], [0, h, d]]);
    addFace([0, 0, -1], [[w, -h, -d], [-w, -h, -d], [0, h, -d]]);
    const slope = Math.hypot(w, h);
    addFace([h / slope, w / slope, 0], [
      [w, -h, d], [w, -h, -d], [0, h, -d], [0, h, d]
    ]);
    addFace([-h / slope, w / slope, 0], [
      [-w, -h, -d], [-w, -h, d], [0, h, d], [0, h, -d]
    ]);
    addFace([0, -1, 0], [[-w, -h, -d], [w, -h, -d], [w, -h, d], [-w, -h, d]]);
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(positions)),
        normal: attr(3, new Float32Array(normals)),
        uv: attr(2, new Float32Array(uvs))
      },
      indices: new Uint16Array(indices)
    });
  },
  torus(radius = 0.5, tube = 0.15, radialSegments = 16, tubularSegments = 48): Geometry {
    const rs = Math.max(3, radialSegments);
    const ts = Math.max(3, tubularSegments);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let j = 0; j <= rs; j++) {
      for (let i = 0; i <= ts; i++) {
        const u = (i / ts) * Math.PI * 2;
        const v = (j / rs) * Math.PI * 2;
        const cx = radius * Math.cos(u);
        const cy = radius * Math.sin(u);
        const x = (radius + tube * Math.cos(v)) * Math.cos(u);
        const y = (radius + tube * Math.cos(v)) * Math.sin(u);
        const z = tube * Math.sin(v);
        positions.push(x, y, z);
        normals.push(x - cx, y - cy, z);
        uvs.push(i / ts, j / rs);
      }
    }
    for (let j = 1; j <= rs; j++) {
      for (let i = 1; i <= ts; i++) {
        const a = (ts + 1) * (j - 1) + (i - 1);
        const b = (ts + 1) * j + (i - 1);
        const c = (ts + 1) * j + i;
        const d = (ts + 1) * (j - 1) + i;
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }
    const n = new Float32Array(normals);
    for (let i = 0; i < n.length; i += 3) {
      const len = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= len; n[i + 1] /= len; n[i + 2] /= len;
    }
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(positions)),
        normal: attr(3, n),
        uv: attr(2, new Float32Array(uvs))
      },
      indices: new Uint16Array(indices)
    });
  },
  flatNormals(geometry: Geometry): Geometry {
    const data = geometry.data;
    const position = data.attributes.position;
    if (!position || (data.drawMode ?? 'triangles') !== 'triangles') return geometry;
    const source = position.data as Float32Array;
    const stride = position.stride ? position.stride / 4 : position.size;
    const offset = position.offset ? position.offset / 4 : 0;
    const uvSource = data.attributes.uv?.data as Float32Array | undefined;
    const indices = data.indices;
    const vertexCount = source.length / stride;
    const triangleCount = indices ? indices.length / 3 : vertexCount / 3;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const push = (index: number, nx: number, ny: number, nz: number): void => {
      const base = offset + index * stride;
      positions.push(source[base], source[base + 1], source[base + 2]);
      normals.push(nx, ny, nz);
      if (uvSource) uvs.push(uvSource[index * 2], uvSource[index * 2 + 1]);
    };
    for (let triangle = 0; triangle < triangleCount; triangle++) {
      const ia = indices ? indices[triangle * 3] : triangle * 3;
      const ib = indices ? indices[triangle * 3 + 1] : triangle * 3 + 1;
      const ic = indices ? indices[triangle * 3 + 2] : triangle * 3 + 2;
      const a = offset + ia * stride;
      const b = offset + ib * stride;
      const c = offset + ic * stride;
      const e1x = source[b] - source[a], e1y = source[b + 1] - source[a + 1], e1z = source[b + 2] - source[a + 2];
      const e2x = source[c] - source[a], e2y = source[c + 1] - source[a + 1], e2z = source[c + 2] - source[a + 2];
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const length = Math.hypot(nx, ny, nz) || 1;
      nx /= length;
      ny /= length;
      nz /= length;
      push(ia, nx, ny, nz);
      push(ib, nx, ny, nz);
      push(ic, nx, ny, nz);
    }
    return new Geometry({
      attributes: {
        position: attr(3, new Float32Array(positions)),
        normal: attr(3, new Float32Array(normals)),
        ...(uvSource ? { uv: attr(2, new Float32Array(uvs)) } : {})
      }
    });
  },
  fromData(data: GeometryData, generateNormals = true): Geometry {
    if (generateNormals && !data.attributes.normal && data.attributes.position) {
      const pos = data.attributes.position.data as Float32Array;
      data = {
        ...data,
        attributes: {
          ...data.attributes,
          normal: attr(3, buildNormals(pos, data.indices))
        }
      };
    }
    return new Geometry(data);
  }
};