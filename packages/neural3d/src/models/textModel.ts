import { Tensor, tensor } from '../tensor/Tensor';
import * as O from '../tensor/ops';
import { Module, Embedding, Linear, ReLU, seedRng } from '../nn';
import { VOCAB_SIZE, MAX_TOKENS } from '../data/text';
import { CODE_DIM, MAX_PARTS } from './shapeSpec';
export interface TextModelConfig {
  embedDim?: number;
  hidden?: number;
  layers?: number;
  slotHeads?: boolean;
}
export class TextTo3DModel extends Module {
  embed: Embedding;
  fc1: Linear;
  fc2: Linear;
  fc3: Linear;
  act1: ReLU;
  act2: ReLU;
  extra: Linear[] = [];
  extraActs: ReLU[] = [];
  readonly embedDim: number;
  readonly hidden: number;
  readonly layers: number;
  constructor(cfg: TextModelConfig = {}) {
    super();
    seedRng(0x51a7c0de);                  
    this.embedDim = cfg.embedDim ?? 32;
    this.hidden = cfg.hidden ?? 128;
    this.layers = Math.max(2, Math.floor(cfg.layers ?? 2));
    this.embed = this.add('embed', new Embedding(VOCAB_SIZE, this.embedDim)) as Embedding;
    this.fc1 = this.add('fc1', new Linear(MAX_TOKENS * this.embedDim, this.hidden)) as Linear;
    this.act1 = this.add('act1', new ReLU()) as ReLU;
    this.fc2 = this.add('fc2', new Linear(this.hidden, this.hidden)) as Linear;
    this.act2 = this.add('act2', new ReLU()) as ReLU;
    for (let i = 0; i < this.layers - 2; i++) {
      this.extra.push(this.add(`fcx${i}`, new Linear(this.hidden, this.hidden)) as Linear);
      this.extraActs.push(this.add(`actx${i}`, new ReLU()) as ReLU);
    }
    this.fc3 = this.add('fc3', new Linear(this.hidden, CODE_DIM)) as Linear;
  }
  override forward(tokenIds: Tensor): Tensor {
    const embedded = this.embed.forward(tokenIds);             
    const b = embedded.shape[0];
    const flat = O.reshape(embedded, [b, embedded.size / b]);            
    let h = this.act1.forward(this.fc1.forward(flat));
    h = this.act2.forward(this.fc2.forward(h));
    for (let i = 0; i < this.extra.length; i++) h = this.extraActs[i].forward(this.extra[i].forward(h));
    return this.fc3.forward(h);                                   
  }
}
class SlotHead extends Module {
  fc1: Linear;
  act: ReLU;
  fc2: Linear;
  constructor(inDim: number, hidden: number) {
    super();
    this.fc1 = this.add('fc1', new Linear(inDim, hidden)) as Linear;
    this.act = this.add('act', new ReLU()) as ReLU;
    this.fc2 = this.add('fc2', new Linear(hidden, CODE_DIM / MAX_PARTS)) as Linear;
  }
  override forward(x: Tensor): Tensor {
    return this.fc2.forward(this.act.forward(this.fc1.forward(x)));
  }
}
export class SlotHeadTextModel extends Module {
  embed: Embedding;
  fc1: Linear;
  fc2: Linear;
  act1: ReLU;
  act2: ReLU;
  extra: Linear[] = [];
  extraActs: ReLU[] = [];
  heads: SlotHead[] = [];
  readonly embedDim: number;
  readonly hidden: number;
  readonly layers: number;
  constructor(cfg: TextModelConfig = {}) {
    super();
    seedRng(0x51a7c0de);                                                  
    this.embedDim = cfg.embedDim ?? 32;
    this.hidden = cfg.hidden ?? 128;
    this.layers = Math.max(2, Math.floor(cfg.layers ?? 2));
    this.embed = this.add('embed', new Embedding(VOCAB_SIZE, this.embedDim)) as Embedding;
    this.fc1 = this.add('fc1', new Linear(MAX_TOKENS * this.embedDim, this.hidden)) as Linear;
    this.act1 = this.add('act1', new ReLU()) as ReLU;
    this.fc2 = this.add('fc2', new Linear(this.hidden, this.hidden)) as Linear;
    this.act2 = this.add('act2', new ReLU()) as ReLU;
    for (let i = 0; i < this.layers - 2; i++) {
      this.extra.push(this.add(`fcx${i}`, new Linear(this.hidden, this.hidden)) as Linear);
      this.extraActs.push(this.add(`actx${i}`, new ReLU()) as ReLU);
    }
    for (let k = 0; k < MAX_PARTS; k++) {
      this.heads.push(this.add(`head${k}`, new SlotHead(2 * this.embedDim + this.hidden, this.hidden)) as SlotHead);
    }
  }
  override forward(tokenIds: Tensor): Tensor {
    const embedded = this.embed.forward(tokenIds);             
    const b = embedded.shape[0];
    const flat = O.reshape(embedded, [b, embedded.size / b]);            
    let h = this.act1.forward(this.fc1.forward(flat));
    h = this.act2.forward(this.fc2.forward(h));
    for (let i = 0; i < this.extra.length; i++) h = this.extraActs[i].forward(this.extra[i].forward(h));
    const tok = tokenIds.data;
    const outs: Tensor[] = [];
    for (let k = 0; k < this.heads.length; k++) {
      const ids0 = new Float64Array(b);
      const ids1 = new Float64Array(b);
      for (let i = 0; i < b; i++) {
        ids0[i] = tok[i * MAX_TOKENS + 2 * k];
        ids1[i] = tok[i * MAX_TOKENS + 2 * k + 1];
      }
      const e0 = O.reshape(O.embedding(tensor(ids0, [b, 1]), this.embed.weight), [b, this.embedDim]);
      const e1 = O.reshape(O.embedding(tensor(ids1, [b, 1]), this.embed.weight), [b, this.embedDim]);
      outs.push(this.heads[k].forward(O.concat([e0, e1, h], 1)));
    }
    return O.concat(outs, 1);                                    
  }
}
export function createTextModel(cfg?: TextModelConfig): TextTo3DModel | SlotHeadTextModel {
  return cfg?.slotHeads ? new SlotHeadTextModel(cfg) : new TextTo3DModel(cfg);
}
