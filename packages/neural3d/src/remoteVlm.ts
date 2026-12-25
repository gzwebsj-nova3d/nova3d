import { SHAPE_TYPES, MAX_PARTS, type ShapePart, type ShapeSpec, type ShapeType } from './models/shapeSpec';
export const NOVA3D_VLM_PROMPT =
  '识别图片中的物体，输出 nova3d ShapeSpec JSON：{"parts":[{"type":"box|sphere|icosphere|capsule|cylinder|cone|pyramid|wedge|torus|ribbon","position":[x,y,z],"scale":[x,y,z],"color":[r,g,b]}]}，1~3个部件，数值保留2位小数，只输出JSON。';
export interface RemoteVlmOptions {
  url: string;
  model: string;
  timeoutMs?: number;
  temperature?: number;
  maxTokens?: number;
  fallback?: boolean;
}
function num(v: unknown, lo: number, hi: number, dflt: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : Number(v);
  if (!Number.isFinite(n)) return dflt;
  return Math.min(hi, Math.max(lo, n));
}
function vec3(v: unknown, lo: readonly [number, number, number], hi: readonly [number, number, number], dflt: [number, number, number]): [number, number, number] {
  if (!Array.isArray(v) || v.length !== 3) return [...dflt] as [number, number, number];
  return [num(v[0], lo[0], hi[0], dflt[0]), num(v[1], lo[1], hi[1], dflt[1]), num(v[2], lo[2], hi[2], dflt[2])] as [number, number, number];
}
export function parseShapeSpecJson(text: string): ShapeSpec {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('VLM 输出未包含 JSON');
  let obj: { parts?: unknown };
  try {
    obj = JSON.parse(text.slice(start, end + 1)) as { parts?: unknown };
  } catch (err) {
    throw new Error(`VLM JSON 解析失败: ${(err as Error).message}`);
  }
  const rawParts = Array.isArray(obj?.parts) ? obj.parts : [];
  const parts: ShapePart[] = [];
  for (const rp of rawParts.slice(0, MAX_PARTS)) {
    const p = (rp ?? {}) as Record<string, unknown>;
    const type = SHAPE_TYPES.includes(p.type as ShapeType) ? (p.type as ShapeType) : 'sphere';
    parts.push({
      type,
      position: vec3(p.position, [-2, -1.5, -2], [2, 1.5, 2], [0, 0, 0]),
      scale: vec3(p.scale, [0.12, 0.12, 0.12], [3, 3, 3], [0.5, 0.5, 0.5]),
      color: vec3(p.color, [0, 0, 0], [1, 1, 1], [0.6, 0.6, 0.6]),
      presence: 1,
    });
  }
  if (!parts.length) throw new Error('VLM 输出不含有效 parts');
  return { parts, source: 'image' };
}
export async function remoteSpecFromPng(pngBytes: Uint8Array, opts: RemoteVlmOptions): Promise<ShapeSpec> {
  const b64 = typeof Buffer !== 'undefined'
    ? Buffer.from(pngBytes).toString('base64')
    : btoa(String.fromCharCode(...pngBytes));
  const body = {
    model: opts.model,
    messages: [{
      role: 'user',
      content: [
        { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
        { type: 'text', text: NOVA3D_VLM_PROMPT },
      ],
    }],
    temperature: opts.temperature ?? 0.1,
    max_tokens: opts.maxTokens ?? 640,
    stream: false,
  };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 30000);
  try {
    const res = await fetch(opts.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`VLM HTTP ${res.status}`);
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content ?? '';
    return parseShapeSpecJson(content);
  } finally {
    clearTimeout(timer);
  }
}
