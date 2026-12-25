import { describe, expect, it } from 'vitest';
import { GeometryFactory } from '../src/render/GeometryFactory';
import type { Geometry } from '../src/render/Geometry';
function expectOutwardWinding(geometry: Geometry, name: string): void {
  const position = geometry.data.attributes.position;
  const normal = geometry.data.attributes.normal;
  expect(position).toBeDefined();
  expect(normal).toBeDefined();
  const positions = position!.data as Float32Array;
  const normals = normal!.data as Float32Array;
  const indices = geometry.data.indices;
  const count = indices?.length ?? positions.length / 3;
  for (let offset = 0; offset < count; offset += 3) {
    const ia = (indices?.[offset] ?? offset) * 3;
    const ib = (indices?.[offset + 1] ?? offset + 1) * 3;
    const ic = (indices?.[offset + 2] ?? offset + 2) * 3;
    const e1x = positions[ib] - positions[ia];
    const e1y = positions[ib + 1] - positions[ia + 1];
    const e1z = positions[ib + 2] - positions[ia + 2];
    const e2x = positions[ic] - positions[ia];
    const e2y = positions[ic + 1] - positions[ia + 1];
    const e2z = positions[ic + 2] - positions[ia + 2];
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    const alignment = nx * (normals[ia] + normals[ib] + normals[ic])
      + ny * (normals[ia + 1] + normals[ib + 1] + normals[ic + 1])
      + nz * (normals[ia + 2] + normals[ib + 2] + normals[ic + 2]);
    expect(alignment, `${name} triangle ${offset / 3}`).toBeGreaterThanOrEqual(-1e-6);
  }
}
describe('GeometryFactory winding', () => {
  it('keeps every built-in primitive outward-facing', () => {
    const geometries: Array<[string, Geometry]> = [
      ['box', GeometryFactory.box()],
      ['sphere', GeometryFactory.sphere(0.5, 12, 8)],
      ['icosphere', GeometryFactory.icosphere()],
      ['capsule', GeometryFactory.capsule()],
      ['ribbon', GeometryFactory.ribbon()],
      ['plane', GeometryFactory.plane()],
      ['cylinder', GeometryFactory.cylinder()],
      ['cone', GeometryFactory.cone()],
      ['wedge', GeometryFactory.wedge()],
      ['torus', GeometryFactory.torus()]
    ];
    for (const [name, geometry] of geometries) expectOutwardWinding(geometry, name);
  });
  it('builds a wedge roof with a centered ridge and flat base', () => {
    const geometry = GeometryFactory.wedge(2, 1, 4);
    const box = geometry.boundingBox;
    expect(box.min.x).toBeCloseTo(-1);
    expect(box.max.x).toBeCloseTo(1);
    expect(box.min.y).toBeCloseTo(-0.5);
    expect(box.max.y).toBeCloseTo(0.5);
    expect(box.min.z).toBeCloseTo(-2);
    expect(box.max.z).toBeCloseTo(2);
  });
  it('builds an outward-facing rounded box without changing its bounding size', () => {
    const geometry = GeometryFactory.roundedBox({ width: 2, height: 1, depth: 3, radius: 0.08, segments: 3 });
    expectOutwardWinding(geometry, 'roundedBox');
    const box = geometry.boundingBox;
    expect(box.min.x).toBeCloseTo(-1, 4);
    expect(box.max.x).toBeCloseTo(1, 4);
    expect(box.min.y).toBeCloseTo(-0.5, 4);
    expect(box.max.y).toBeCloseTo(0.5, 4);
    expect(box.min.z).toBeCloseTo(-1.5, 4);
    expect(box.max.z).toBeCloseTo(1.5, 4);
  });
  it('converts smooth primitives to one normal per triangle', () => {
    const geometry = GeometryFactory.flatNormals(GeometryFactory.cone(0.5, 1, 4));
    const positions = geometry.data.attributes.position!.data as Float32Array;
    const normals = geometry.data.attributes.normal!.data as Float32Array;
    const count = positions.length / 3;
    expect(count % 3).toBe(0);
    for (let vertex = 0; vertex < count; vertex += 3) {
      for (let axis = 0; axis < 3; axis++) {
        expect(normals[vertex * 3 + axis]).toBeCloseTo(normals[(vertex + 1) * 3 + axis], 5);
        expect(normals[vertex * 3 + axis]).toBeCloseTo(normals[(vertex + 2) * 3 + axis], 5);
      }
    }
    expectOutwardWinding(geometry, 'flatCone');
  });
});
