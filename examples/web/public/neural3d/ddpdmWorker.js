"use strict";
(() => {
  // packages/neural3d/src/geometry/ddpdmField.ts
  var DDPDM_C0 = 0.03241826826;
  var DDPDM_K_DENOM = 0.01275921;
  var DEFAULT_PART_DOMAIN_PARAMS = {
    sx: 0.018,
    sy: 0.012,
    P: 1.2,
    Pc: 0.5,
    k: 0.6,
    eta: 0.02,
    rho: 0.35,
    alpha: 1,
    beta: 1,
    S0: 1,
    P0: 1,
    theta: 0,
    fuseRadius: 0.55,
    fusePerStep: 0,
    respawn: false,
    seed: 20261205
  };
  var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  var clamp01 = (v) => clamp(v, 0, 1);
  var finite = (v) => typeof v === "number" && Number.isFinite(v);
  function normalizeParams(input) {
    const num = (v, name) => {
      if (!finite(v)) throw new Error(`DDPDM: \u53C2\u6570 ${name} \u5FC5\u987B\u662F\u6709\u9650\u6570\u503C`);
      return v;
    };
    const sx = num(input.sx, "sx");
    const sy = num(input.sy, "sy");
    const P = num(input.P, "P");
    const Pc = num(input.Pc, "Pc");
    const k = num(input.k, "k");
    const eta = num(input.eta, "eta");
    const rho = num(input.rho, "rho");
    const alpha = num(input.alpha, "alpha");
    const beta = num(input.beta, "beta");
    const S0 = num(input.S0, "S0");
    const P0 = num(input.P0, "P0");
    const theta = num(input.theta, "theta");
    const C0 = input.C0 === void 0 ? DDPDM_C0 : num(input.C0, "C0");
    const maxParticles = input.maxParticles === void 0 ? 8192 : Math.floor(num(input.maxParticles, "maxParticles"));
    const fuseRadius = input.fuseRadius === void 0 ? 1e-3 : num(input.fuseRadius, "fuseRadius");
    const fusePerStep = input.fusePerStep === void 0 ? 1 : Math.max(0, Math.floor(num(input.fusePerStep, "fusePerStep")));
    const targetCount = input.targetCount === void 0 ? 0 : Math.max(0, Math.floor(num(input.targetCount, "targetCount")));
    if (S0 <= 0) throw new Error("DDPDM: S0 \u5FC5\u987B > 0");
    if (P0 <= 0) throw new Error("DDPDM: P0 \u5FC5\u987B > 0");
    if (rho <= 0 || rho > 1) throw new Error("DDPDM: \u03C1 \u5FC5\u987B \u2208 (0,1]");
    if (alpha < 0 || beta < 0) throw new Error("DDPDM: \u03B1\u3001\u03B2 \u5FC5\u987B \u2265 0");
    if (k < 0 || eta < 0) throw new Error("DDPDM: k\u3001\u03B7 \u5FC5\u987B \u2265 0");
    if (fuseRadius < 0) throw new Error("DDPDM: fuseRadius \u5FC5\u987B \u2265 0");
    if (maxParticles < 1) throw new Error("DDPDM: maxParticles \u5FC5\u987B \u2265 1");
    return {
      sx,
      sy,
      P,
      Pc,
      k,
      eta,
      rho,
      alpha,
      beta,
      S0,
      P0,
      theta,
      C0,
      maxParticles,
      fuseRadius,
      fusePerStep,
      respawn: input.respawn !== false,
      targetCount,
      seed: input.seed === void 0 ? 2654435769 : Math.floor(num(input.seed, "seed")),
      strictPressureGate: input.strictPressureGate === true
    };
  }
  function nextRandom(state) {
    state.seed = Math.imul(state.seed, 1664525) + 1013904223 >>> 0;
    return state.seed / 4294967296;
  }
  function createDdpdmState(particles, params) {
    const p = normalizeParams(params);
    if (!Array.isArray(particles)) throw new Error("DDPDM: particles \u5FC5\u987B\u662F\u6570\u7EC4");
    if (particles.length > p.maxParticles) throw new Error(`DDPDM: \u7C92\u5B50\u6570 ${particles.length} \u8D85\u8FC7 N_max=${p.maxParticles}`);
    const seedRef = { seed: p.seed >>> 0 };
    const list = particles.map((src, i) => {
      if (!finite(src.id) || !finite(src.x) || !finite(src.y)) {
        throw new Error(`DDPDM: \u7C92\u5B50 ${i} \u7684 id/x/y \u5FC5\u987B\u662F\u6709\u9650\u6570\u503C`);
      }
      if (src.w !== void 0 && (!finite(src.w) || src.w < 0 || src.w > 1)) {
        throw new Error(`DDPDM: \u7C92\u5B50 ${i} \u7684 w \u5FC5\u987B \u2208 [0,1]`);
      }
      return {
        id: Math.floor(src.id),
        x: src.x,
        y: src.y,
        w: src.w === void 0 ? 0.5 : clamp01(src.w),
        b: src.b ? 1 : 0
      };
    });
    const diag = {
      Ds: 0,
      Dp: 0,
      VoStar: p.C0,
      GP: 0,
      sampleIndex: -1,
      ri: 1,
      K: 0,
      gamma: 0,
      B_OR: 0,
      B_AND: list.length > 0 ? 1 : 0,
      fused: 0,
      split1: 0,
      split2: list.length,
      N: list.length
    };
    return { particles: list, Vo: p.C0, step: 0, seed: seedRef.seed, diag };
  }
  function logicalBits(particles) {
    let or = 0;
    let and = 1;
    for (const p of particles) {
      or = or | p.b;
      and = and & p.b;
    }
    return { B_OR: or, B_AND: and };
  }
  function fuseParticles(a, b) {
    return {
      id: Math.max(a.id, b.id) + 1,
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      w: clamp01((a.w + b.w) / 2),
      b: a.b | b.b
    };
  }
  function splitDomain(particles, theta, sx, sy) {
    const n = particles.length;
    if (n === 0) return { V1: [], V2: [], d: [] };
    let mx = 0, my = 0;
    for (const p of particles) {
      mx += p.x;
      my += p.y;
    }
    mx /= n;
    my /= n;
    const V1 = [];
    const V2 = [];
    const d = new Array(n);
    for (let i = 0; i < n; i++) {
      const p = particles[i];
      d[i] = (p.x - mx) * sx + (p.y - my) * sy;
      (d[i] < theta ? V1 : V2).push(i);
    }
    return { V1, V2, d };
  }
  function sampleRadius(particles, i) {
    let mx = 0, my = 0;
    for (const p of particles) {
      mx += p.x;
      my += p.y;
    }
    mx /= particles.length;
    my /= particles.length;
    const pi = particles[i];
    const dist = Math.hypot(pi.x - mx, pi.y - my);
    return Math.max(1e-6, dist * 0.5 + pi.w);
  }
  function closestPair(particles, seedRef, candidates) {
    const n = particles.length;
    if (n < 2) return null;
    let bestI = -1, bestJ = -1, bestD = Infinity;
    const tries = Math.min(candidates, n * 8);
    for (let t = 0; t < tries; t++) {
      const i = Math.floor(nextRandom(seedRef) * n) % n;
      const j = Math.floor(nextRandom(seedRef) * n) % n;
      if (i === j) continue;
      const a = particles[i], b = particles[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < bestD) {
        bestD = d;
        bestI = i;
        bestJ = j;
      }
    }
    return bestI < 0 ? null : [bestI, bestJ, bestD];
  }
  function stepDdpdm(state, params) {
    const p = normalizeParams(params);
    const source = state.particles;
    const n0 = source.length;
    const seedRef = { seed: state.seed >>> 0 };
    if (n0 === 0) return { ...state, step: state.step + 1, seed: seedRef.seed };
    const Ds = Math.hypot(p.sx, p.sy) / p.S0;
    const Dp = Math.max(p.P - p.Pc, 0) / p.P0;
    const VoStar = p.C0 + p.alpha * Ds + p.beta * Dp;
    const GP = p.P > p.Pc ? 1 : 0;
    const Vo = GP === 1 ? (1 - p.rho) * state.Vo + p.rho * VoStar : state.Vo;
    const i = Math.floor(nextRandom(seedRef) * n0) % n0;
    const wi = clamp01(source[i].w);
    const ri = sampleRadius(source, i);
    const K = Math.max(0, p.k * Vo * wi / (DDPDM_K_DENOM * ri));
    const gamma = clamp(1 - Math.exp(-p.eta * K), 0, 1 - Number.EPSILON);
    const particles = source.map((pj) => ({
      id: pj.id,
      x: pj.x,
      y: pj.y,
      w: GP === 1 || !p.strictPressureGate ? clamp01((1 - gamma) * pj.w + gamma * wi) : pj.w,
      b: pj.b
    }));
    let fused = 0, split1 = 0, split2 = particles.length;
    if (GP === 1) {
      for (const pj of particles) {
        pj.x += p.sx;
        pj.y += p.sy;
      }
      const split = splitDomain(particles, p.theta, p.sx, p.sy);
      split1 = split.V1.length;
      split2 = split.V2.length;
      for (const idx of split.V1) particles[idx].b = 0;
      for (const idx of split.V2) particles[idx].b = 1;
      for (let f = 0; f < p.fusePerStep && particles.length > 2; f++) {
        const pair = closestPair(particles, seedRef, 24);
        if (!pair || pair[2] > p.fuseRadius) break;
        const [a, b] = pair;
        const merged = fuseParticles(particles[a], particles[b]);
        particles.splice(Math.max(a, b), 1);
        particles.splice(Math.min(a, b), 1, merged);
        fused++;
      }
      const target = p.targetCount > 0 ? p.targetCount : n0;
      if (p.respawn && particles.length < target && particles.length < p.maxParticles) {
        const need = Math.min(target - particles.length, p.maxParticles - particles.length);
        for (let r = 0; r < need; r++) {
          const base = particles[Math.floor(nextRandom(seedRef) * particles.length) % particles.length];
          const ang = nextRandom(seedRef) * Math.PI * 2;
          const rad = Math.max(p.fuseRadius * 2, 1e-3) * (0.5 + nextRandom(seedRef));
          let maxId = 0;
          for (const q of particles) maxId = Math.max(maxId, q.id);
          particles.push({
            id: maxId + 1,
            x: base.x + Math.cos(ang) * rad,
            y: base.y + Math.sin(ang) * rad,
            w: clamp01(base.w * (0.85 + nextRandom(seedRef) * 0.3)),
            b: base.b
          });
        }
      }
    }
    const bits = logicalBits(particles);
    return {
      particles,
      Vo: clamp(Vo, 0, Number.MAX_SAFE_INTEGER),
      step: state.step + 1,
      seed: seedRef.seed >>> 0,
      diag: { Ds, Dp, VoStar, GP, sampleIndex: i, ri, K, gamma, ...bits, fused, split1, split2, N: particles.length }
    };
  }
  function partBit(type) {
    return type === "sphere" || type === "icosphere" || type === "capsule" ? 0 : 1;
  }
  function fuseShapeParts(a, b, wa, wb) {
    const sum = wa + wb || 1;
    const t = wa / sum;
    return {
      type: wa >= wb ? a.type : b.type,
      position: [
        a.position[0] * t + b.position[0] * (1 - t),
        a.position[1] * t + b.position[1] * (1 - t),
        a.position[2] * t + b.position[2] * (1 - t)
      ],
      scale: [
        Math.max(a.scale[0], b.scale[0]),
        Math.max(a.scale[1], b.scale[1]),
        Math.max(a.scale[2], b.scale[2])
      ],
      color: [
        clamp01(a.color[0] * t + b.color[0] * (1 - t)),
        clamp01(a.color[1] * t + b.color[1] * (1 - t)),
        clamp01(a.color[2] * t + b.color[2] * (1 - t))
      ],
      presence: clamp01((wa + wb) / 2)
    };
  }
  function refineShapeSpec(spec, options = {}) {
    var _a, _b, _c, _d;
    const steps = Math.max(0, Math.min(256, Math.floor((_a = options.steps) != null ? _a : 8)));
    const N0 = spec.parts.length;
    const emptyDiag = {
      steps: 0,
      N0,
      N1: N0,
      fused: 0,
      split: 0,
      Vo: DDPDM_C0,
      K: 0,
      gamma: 0,
      GP: 0,
      B_OR: 0,
      B_AND: 1,
      surfaceParticles: 0
    };
    if (!options.enabled || options.partDomain === false || N0 === 0) {
      return { spec: { ...spec, parts: spec.parts.map((p2) => ({ ...p2 })) }, diagnostics: emptyDiag };
    }
    const rawParams = {
      ...DEFAULT_PART_DOMAIN_PARAMS,
      ...options.params,
      fusePerStep: 0,
      respawn: false
    };
    const p = normalizeParams(rawParams);
    let state = createDdpdmState(
      spec.parts.map((part, i) => {
        var _a2;
        return {
          id: i,
          x: part.position[0],
          y: part.position[2],
          w: clamp01((_a2 = part.presence) != null ? _a2 : 1),
          b: partBit(part.type)
        };
      }),
      rawParams
    );
    for (let s = 0; s < steps; s++) state = stepDdpdm(state, rawParams);
    let particles = state.particles.slice();
    let parts = spec.parts.map((part) => ({ ...part, position: [...part.position], scale: [...part.scale], color: [...part.color] }));
    for (let i = 0; i < parts.length && i < particles.length; i++) {
      parts[i].position[0] = particles[i].x;
      parts[i].position[2] = particles[i].y;
    }
    let fused = 0;
    const maxParts = Math.max(1, Math.floor((_b = options.maxParts) != null ? _b : 6));
    const maxFuse = Math.max(0, parts.length - 1);
    for (let f = 0; f < maxFuse && parts.length > 1; f++) {
      let bestI = -1, bestJ = -1, bestD = Infinity;
      for (let a = 0; a < particles.length; a++) {
        for (let b = a + 1; b < particles.length; b++) {
          const d = Math.hypot(particles[a].x - particles[b].x, particles[a].y - particles[b].y);
          if (d < bestD) {
            bestD = d;
            bestI = a;
            bestJ = b;
          }
        }
      }
      if (bestI < 0 || bestD > p.fuseRadius) break;
      const mergedParticle = fuseParticles(particles[bestI], particles[bestJ]);
      const mergedPart = fuseShapeParts(parts[bestI], parts[bestJ], particles[bestI].w, particles[bestJ].w);
      parts = parts.filter((_, idx) => idx !== bestI && idx !== bestJ);
      parts.push(mergedPart);
      particles = particles.filter((_, idx) => idx !== bestI && idx !== bestJ);
      particles.push(mergedParticle);
      fused++;
    }
    let split = 0;
    const splitResult = splitDomain(particles, p.theta, p.sx, p.sy);
    const threshold = (_c = options.splitThreshold) != null ? _c : 0.6;
    const offset = (_d = options.splitOffset) != null ? _d : 0.42;
    const additions = [];
    for (const idx of splitResult.V2) {
      if (parts.length + additions.length >= maxParts) break;
      if (particles[idx].w < threshold) continue;
      const src = parts[idx];
      if (!src) continue;
      const d = splitResult.d[idx] >= 0 ? 1 : -1;
      additions.push({
        part: {
          type: src.type === "sphere" ? "icosphere" : src.type,
          position: [src.position[0] + d * offset, src.position[1] + (d > 0 ? offset * 0.5 : -offset * 0.5), src.position[2]],
          scale: [src.scale[0] * 0.55, src.scale[1] * 0.55, src.scale[2] * 0.55],
          color: [clamp01(src.color[0] * 0.85 + 0.12), clamp01(src.color[1] * 0.85 + 0.06), clamp01(src.color[2] * 0.85 + 0.02)],
          presence: clamp01(particles[idx].w * 0.8)
        },
        particle: {
          id: Math.max(...particles.map((q) => q.id), 0) + additions.length + 1,
          x: particles[idx].x + d * offset,
          y: particles[idx].y,
          w: clamp01(particles[idx].w * 0.8),
          b: 0
        }
      });
      split++;
    }
    for (const add of additions) {
      parts.push(add.part);
      particles.push(add.particle);
    }
    parts.sort((a, b) => {
      var _a2, _b2;
      return ((_a2 = b.presence) != null ? _a2 : 0) - ((_b2 = a.presence) != null ? _b2 : 0);
    });
    const finalParts = parts.slice(0, maxParts).map((part) => {
      var _a2;
      return {
        ...part,
        presence: clamp01((_a2 = part.presence) != null ? _a2 : 1)
      };
    });
    const bits = logicalBits(particles);
    return {
      spec: { ...spec, parts: finalParts },
      diagnostics: {
        steps,
        N0,
        N1: finalParts.length,
        fused,
        split,
        Vo: state.Vo,
        K: state.diag.K,
        gamma: state.diag.gamma,
        GP: state.diag.GP,
        B_OR: bits.B_OR,
        B_AND: bits.B_AND,
        surfaceParticles: 0,
        split1: splitResult.V1.length,
        split2: splitResult.V2.length
      }
    };
  }

  // packages/neural3d/src/workers/ddpdmWorker.ts
  self.onmessage = (ev) => {
    var _a;
    const { id, spec, options } = ev.data;
    if (((_a = ev.data) == null ? void 0 : _a.type) !== "refine") return;
    try {
      const result = refineShapeSpec(spec, options);
      self.postMessage({ type: "done", id, spec: result.spec, diagnostics: result.diagnostics });
    } catch (err) {
      self.postMessage({ type: "error", id, message: err instanceof Error ? err.message : String(err) });
    }
  };
})();
//# sourceMappingURL=ddpdmWorker.js.map
