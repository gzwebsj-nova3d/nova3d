export function tokenize(text: string): string[] {
  const normalized = text.toLowerCase();
  const tokens: string[] = [];
  const latin = normalized.match(/[a-z0-9_]+/g);
  if (latin) tokens.push(...latin);
  for (const ch of normalized) {
    const code = ch.codePointAt(0) ?? 0;
    if (code > 0x2e80 && !/\s/.test(ch)) tokens.push(ch);
  }
  return tokens;
}
export function jaccard(a: readonly string[], b: readonly string[]): number {
  if (a.length === 0 && b.length === 0) return 1;
  const setB = new Set(b);
  const setA = new Set(a);
  let intersection = 0;
  for (const t of setA) if (setB.has(t)) intersection++;
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
export function textSimilarity(a: string, b: string): number {
  return jaccard(tokenize(a), tokenize(b));
}
export interface Recommendable {
  id: string;
  tags: readonly string[];
  text: string;
  importance: number;
}
export interface Scored<T extends Recommendable> {
  item: T;
  score: number;
}
export interface RecommendWeights {
  tag: number;
  text: number;
  importance: number;
}
export const DEFAULT_RECOMMEND_WEIGHTS: RecommendWeights = {
  tag: 0.3,
  text: 0.4,
  importance: 0.3
};
export interface RecommendOptions<T extends Recommendable> {
  source: T;
  candidates: readonly T[];
  weights?: Partial<RecommendWeights>;
  threshold?: number;
  limit?: number;
}
export function recommend<T extends Recommendable>(
  options: RecommendOptions<T>
): Scored<T>[] {
  const { source, candidates } = options;
  const weights = { ...DEFAULT_RECOMMEND_WEIGHTS, ...options.weights };
  const threshold = options.threshold ?? 0.5;
  const limit = Math.max(0, options.limit ?? 5);
  const sourceTags = new Set(source.tags);
  const scored: Scored<T>[] = [];
  for (const item of candidates) {
    if (item.id === source.id) continue;
    const commonTags = item.tags.filter((t) => sourceTags.has(t)).length;
    const tagScore = sourceTags.size === 0
      ? 0
      : commonTags / Math.max(sourceTags.size, item.tags.length);
    const textScore = textSimilarity(source.text, item.text);
    const importanceScore = (source.importance + item.importance) * 0.5;
    const score =
      tagScore * weights.tag +
      textScore * weights.text +
      importanceScore * weights.importance;
    if (score >= threshold) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
export interface TagStats {
  counts: Array<{ tag: string; count: number }>;
  top: string[];
}
export function tagStats(items: readonly Recommendable[], topN = 5): TagStats {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const sorted = Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
  return { counts: sorted, top: sorted.slice(0, topN).map((e) => e.tag) };
}
