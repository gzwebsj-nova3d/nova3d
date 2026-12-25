export interface GridCell<T> {
  position: readonly [number, number];
  data: T;
  score: number;
}
export interface CompressedGrid<T> {
  positions: Array<[number, number]>;
  data: T[];
  scores: number[];
  bounds: readonly [number, number];
}
function key(row: number, col: number): string {
  return `${row},${col}`;
}
export class SparseGrid<T> {
  private readonly _cells = new Map<string, GridCell<T>>();
  private readonly _byScore = new Map<number, Set<string>>();
  private readonly _byTag = new Map<string, Set<string>>();
  private readonly _tagsOf = new Map<string, Set<string>>();
  get size(): number {
    return this._cells.size;
  }
  set(row: number, col: number, data: T, score = 0, tags: readonly string[] = []): this {
    const k = key(row, col);
    const prev = this._cells.get(k);
    if (prev) this._unindex(k, prev.score);
    const cell: GridCell<T> = { position: [row, col], data, score };
    this._cells.set(k, cell);
    let scoreSet = this._byScore.get(score);
    if (!scoreSet) this._byScore.set(score, (scoreSet = new Set()));
    scoreSet.add(k);
    const cellTags = new Set<string>();
    for (const tag of tags) {
      cellTags.add(tag);
      let tagSet = this._byTag.get(tag);
      if (!tagSet) this._byTag.set(tag, (tagSet = new Set()));
      tagSet.add(k);
    }
    this._tagsOf.set(k, cellTags);
    return this;
  }
  get(row: number, col: number): GridCell<T> | null {
    return this._cells.get(key(row, col)) ?? null;
  }
  has(row: number, col: number): boolean {
    return this._cells.has(key(row, col));
  }
  delete(row: number, col: number): boolean {
    const k = key(row, col);
    const cell = this._cells.get(k);
    if (!cell) return false;
    this._cells.delete(k);
    this._unindex(k, cell.score);
    return true;
  }
  setTags(row: number, col: number, tags: readonly string[]): this {
    const k = key(row, col);
    if (!this._cells.has(k)) return this;
    const oldTags = this._tagsOf.get(k);
    if (oldTags) {
      for (const tag of oldTags) this._byTag.get(tag)?.delete(k);
    }
    const next = new Set(tags);
    for (const tag of next) {
      let tagSet = this._byTag.get(tag);
      if (!tagSet) this._byTag.set(tag, (tagSet = new Set()));
      tagSet.add(k);
    }
    this._tagsOf.set(k, next);
    return this;
  }
  queryRange(
    row0: number,
    col0: number,
    row1: number,
    col1: number,
    filter?: (cell: GridCell<T>) => boolean
  ): GridCell<T>[] {
    const out: GridCell<T>[] = [];
    const minR = Math.min(row0, row1);
    const maxR = Math.max(row0, row1);
    const minC = Math.min(col0, col1);
    const maxC = Math.max(col0, col1);
    for (const cell of this._cells.values()) {
      const [r, c] = cell.position;
      if (r < minR || r > maxR || c < minC || c > maxC) continue;
      if (filter && !filter(cell)) continue;
      out.push(cell);
    }
    return out;
  }
  queryScore(min: number, max: number): GridCell<T>[] {
    const out: GridCell<T>[] = [];
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    for (const [score, keys] of this._byScore) {
      if (score < lo || score > hi) continue;
      for (const k of keys) {
        const cell = this._cells.get(k);
        if (cell) out.push(cell);
      }
    }
    return out.sort((a, b) => a.score - b.score);
  }
  queryTag(tag: string): GridCell<T>[] {
    const keys = this._byTag.get(tag);
    if (!keys) return [];
    const out: GridCell<T>[] = [];
    for (const k of keys) {
      const cell = this._cells.get(k);
      if (cell) out.push(cell);
    }
    return out;
  }
  sortByScore(): GridCell<T>[] {
    return Array.from(this._cells.values()).sort((a, b) => a.score - b.score);
  }
  forEach(cb: (cell: GridCell<T>) => void): void {
    for (const cell of this._cells.values()) cb(cell);
  }
  compress(): CompressedGrid<T> {
    const positions: Array<[number, number]> = [];
    const data: T[] = [];
    const scores: number[] = [];
    let maxRow = -1;
    let maxCol = -1;
    for (const cell of this._cells.values()) {
      const [r, c] = cell.position;
      positions.push([r, c]);
      data.push(cell.data);
      scores.push(cell.score);
      if (r > maxRow) maxRow = r;
      if (c > maxCol) maxCol = c;
    }
    return { positions, data, scores, bounds: [maxRow, maxCol] };
  }
  static decompress<T>(compressed: CompressedGrid<T>): SparseGrid<T> {
    const grid = new SparseGrid<T>();
    const { positions, data, scores } = compressed;
    for (let i = 0; i < positions.length; i++) {
      const [r, c] = positions[i];
      grid.set(r, c, data[i], scores[i]);
    }
    return grid;
  }
  clear(): void {
    this._cells.clear();
    this._byScore.clear();
    this._byTag.clear();
    this._tagsOf.clear();
  }
  rebuildIndexes(): void {
    this._byScore.clear();
    this._byTag.clear();
    this._tagsOf.clear();
    for (const [k, cell] of this._cells) {
      let scoreSet = this._byScore.get(cell.score);
      if (!scoreSet) this._byScore.set(cell.score, (scoreSet = new Set()));
      scoreSet.add(k);
    }
  }
  private _unindex(k: string, score: number): void {
    const set = this._byScore.get(score);
    if (set) {
      set.delete(k);
      if (set.size === 0) this._byScore.delete(score);
    }
    const tags = this._tagsOf.get(k);
    if (tags) {
      for (const tag of tags) {
        const tagSet = this._byTag.get(tag);
        if (tagSet) {
          tagSet.delete(k);
          if (tagSet.size === 0) this._byTag.delete(tag);
        }
      }
      this._tagsOf.delete(k);
    }
  }
}
