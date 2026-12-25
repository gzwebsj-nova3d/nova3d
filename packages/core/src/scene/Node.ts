import { Mat4, MathUtils, Vec3 } from '../math';
import { createSubscription, type Subscription } from '../utils/Subscription';
import { Transform } from './Transform';
export type NodeEventType = 'added' | 'removed' | 'enabled' | 'disabled' | 'destroyed';
export interface NodeEvent {
  type: NodeEventType;
  target: Node;
}
type NodeListener = (e: NodeEvent) => void;
export class Node {
  readonly id: string;
  name: string;
  readonly transform: Transform;
  parent: Node | null = null;
  readonly children: Node[] = [];
  visible = true;
  enabled = true;
  renderOrder = 0;
  userData: Record<string, unknown> = {};
  readonly worldMatrix: Mat4 = new Mat4();
  private _worldDirty = true;
  private _destroyed = false;
  private _listeners: Map<NodeEventType, Set<NodeListener>> | null = null;
  constructor(name = 'Node') {
    this.id = MathUtils.nextId('node');
    this.name = name;
    this.transform = new Transform();
  }
  get destroyed(): boolean {
    return this._destroyed;
  }
  get worldDirty(): boolean {
    return this._worldDirty;
  }
  invalidateWorldMatrix(): void {
    this._worldDirty = true;
    for (let i = 0; i < this.children.length; i++) {
      this.children[i].invalidateWorldMatrix();
    }
  }
  updateWorldMatrix(parentWorld: Mat4 | null): boolean {
    const t = this.transform;
    const localChanged = t.dirty;
    if (!localChanged && !this._worldDirty) return false;
    t.updateLocalMatrix();
    if (parentWorld) {
      this.worldMatrix.multiplyMatrices(parentWorld, t.localMatrix);
    } else {
      this.worldMatrix.copy(t.localMatrix);
    }
    t.clearDirty();
    this._worldDirty = false;
    return true;
  }
  add(child: Node): this {
    if (child === this) {
      throw new Error('[Nova3D] 不能把节点添加到自身');
    }
    if (child.parent === this) return this;
    if (child.parent) child.parent.remove(child);
    child.parent = this;
    this.children.push(child);
    child.invalidateWorldMatrix();
    child.emit({ type: 'added', target: child });
    return this;
  }
  addMany(...children: Node[]): this {
    for (const c of children) this.add(c);
    return this;
  }
  remove(child: Node): this {
    const idx = this.children.indexOf(child);
    if (idx === -1) return this;
    this.children.splice(idx, 1);
    child.parent = null;
    child.invalidateWorldMatrix();
    child.emit({ type: 'removed', target: child });
    return this;
  }
  detach(): this {
    if (this.parent) this.parent.remove(this);
    return this;
  }
  removeAllChildren(): this {
    for (let i = this.children.length - 1; i >= 0; i--) {
      this.remove(this.children[i]);
    }
    return this;
  }
  findByName(name: string): Node | null {
    if (this.name === name) return this;
    for (const c of this.children) {
      const found = c.findByName(name);
      if (found) return found;
    }
    return null;
  }
  traverse(fn: (node: Node) => boolean | void): void {
    if (fn(this) === false) return;
    for (let i = 0; i < this.children.length; i++) {
      this.children[i].traverse(fn);
    }
  }
  getWorldPosition(out: Vec3 = new Vec3()): Vec3 {
    const e = this.worldMatrix.elements;
    return out.set(e[12], e[13], e[14]);
  }
  getWorldDirection(out: Vec3 = new Vec3()): Vec3 {
    const e = this.worldMatrix.elements;
    return out.set(-e[8], -e[9], -e[10]).normalize();
  }
  setEnabled(v: boolean): this {
    if (this.enabled === v) return this;
    this.enabled = v;
    this.emit({ type: v ? 'enabled' : 'disabled', target: this });
    return this;
  }
  setVisible(v: boolean): this {
    this.visible = v;
    return this;
  }
  on(type: NodeEventType, listener: NodeListener): Subscription {
    if (!this._listeners) this._listeners = new Map();
    let set = this._listeners.get(type);
    if (!set) {
      set = new Set();
      this._listeners.set(type, set);
    }
    set.add(listener);
    return createSubscription(() => set!.delete(listener));
  }
  off(type: NodeEventType, listener: NodeListener): void {
    this._listeners?.get(type)?.delete(listener);
  }
  emit(e: NodeEvent): void {
    const set = this._listeners?.get(e.type);
    if (!set) return;
    for (const fn of Array.from(set)) {
      try {
        fn(e);
      } catch (err) {
        console.error(`[Nova3D] 节点事件 "${e.type}" 的监听器抛出异常`, err);
      }
    }
  }
  destroy(): void {
    if (this._destroyed) return;
    for (let i = this.children.length - 1; i >= 0; i--) {
      this.children[i].destroy();
    }
    this._destroyed = true;
    this.emit({ type: 'destroyed', target: this });
    this.detach();
    this._listeners?.clear();
    this._listeners = null;
  }
}