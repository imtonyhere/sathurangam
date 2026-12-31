// The computer player. No imports, so it runs in a web worker and in Node tests.
// Board: 0x88 layout (index = rank * 16 + file). White pieces 1-6, black 9-14.
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
const CH = ' pnbrqk';
const VAL = [0, 100, 320, 330, 500, 900, 0];
const MATE = 100000;
const EP = 1, CASTLE = 2, DOUBLE = 3;

const DIRS = {
  [N]: [-33, -31, -18, -14, 14, 18, 31, 33],
  [B]: [-17, -15, 15, 17],
  [R]: [-16, -1, 1, 16],
  [Q]: [-17, -16, -15, -1, 1, 15, 16, 17],
  [K]: [-17, -16, -15, -1, 1, 15, 16, 17],
};

// Piece-square tables, written as seen by White (first row = rank 8).
const PST = {
  [P]: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5,
    0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  [N]: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
    -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  [B]: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
    -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  [R]: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
    -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  [Q]: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
    0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  [K]: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
};
const KING_END = [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30,
  -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50];

// Repeatable random numbers for position hashing.
let seed = 0x9e3779b9;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
const ZLO = new Int32Array(16 * 128).map(rnd), ZHI = new Int32Array(16 * 128).map(rnd);
const ZX = new Int32Array(300).map(rnd), ZY = new Int32Array(300).map(rnd); // 0: side, 1-16: castling, 20+: en passant

const sqName = (s) => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
const sqOf = (n) => (n.charCodeAt(1) - 49) * 16 + n.charCodeAt(0) - 97;
const from = (m) => m & 127, to = (m) => (m >> 7) & 127, promo = (m) => (m >> 14) & 7, flag = (m) => m >> 17;
export const uci = (m) => sqName(from(m)) + sqName(to(m)) + (promo(m) ? CH[promo(m)] : '');

// Moving from or to one of these squares removes castling rights.
const RIGHTS = new Uint8Array(128).fill(15);
RIGHTS[4] = 12; RIGHTS[0] = 13; RIGHTS[7] = 14; RIGHTS[0x74] = 3; RIGHTS[0x70] = 7; RIGHTS[0x77] = 11;

export class Position {
  constructor(fen) {
    this.b = new Int8Array(128);
    this.kings = [0, 0];
    this.lo = 0; this.hi = 0;
    this.stack = [];
    const [rows, side, castle, ep, half] = fen.split(' ');
    rows.split('/').forEach((row, i) => {
      let f = 0;
      for (const c of row) {
        if (c >= '1' && c <= '8') { f += +c; continue; }
        const t = CH.indexOf(c.toLowerCase());
        const s = (7 - i) * 16 + f++;
        this.b[s] = c === c.toLowerCase() ? t + 8 : t;
        if (t === K) this.kings[this.b[s] >> 3] = s;
        this.toggle(this.b[s], s);
      }
    });
    this.side = side === 'w' ? 0 : 1;
    this.castle = [...castle].reduce((a, c) => a | ({ K: 1, Q: 2, k: 4, q: 8 }[c] || 0), 0);
    this.ep = ep === '-' ? -1 : sqOf(ep);
    this.half = +half || 0;
  }
  toggle(p, s) { this.lo ^= ZLO[p * 128 + s]; this.hi ^= ZHI[p * 128 + s]; }
  // Two 32-bit halves joined into one exact number (53 bits).
  key() {
    // En passant only counts when a pawn can really use it, otherwise repetitions would be missed.
    let e = 0;
    if (this.ep >= 0) {
      const d = this.side ? 16 : -16, pawn = P + (this.side << 3);
      for (const x of [this.ep + d - 1, this.ep + d + 1]) if (!(x & 0x88) && this.b[x] === pawn) e = 20 + this.ep;
    }
    const s = this.side ? 0 : 299;
    const lo = this.lo ^ ZX[s] ^ ZX[1 + this.castle] ^ (e ? ZX[e] : 0);
    const hi = this.hi ^ ZY[s] ^ ZY[1 + this.castle] ^ (e ? ZY[e] : 0);
    return (hi & 0x1fffff) * 4294967296 + (lo >>> 0);
  }
  attacked(s, by) {
    const b = this.b, c = by << 3, d = by ? 16 : -16;
    for (const x of [s + d - 1, s + d + 1]) if (!(x & 0x88) && b[x] === P + c) return true;
    for (const o of DIRS[N]) if (!((s + o) & 0x88) && b[s + o] === N + c) return true;
    for (const o of DIRS[K]) {
      let x = s + o, first = true;
      const diag = (o & 1) && o !== 1 && o !== -1;
      while (!(x & 0x88)) {
        const p = b[x];
        if (p) {
          if (p === Q + c || p === (diag ? B : R) + c || (first && p === K + c)) return true;
          break;
        }
        x += o; first = false;
      }
    }
    return false;
  }
  inCheck(side = this.side) { return this.attacked(this.kings[side], side ^ 1); }

  // Every move that follows piece movement; king safety is tested after making it.
  pseudo(capsOnly = false) {
    const out = [], b = this.b, me = this.side;
    const add = (f, t, fl = 0, pr = 0) => out.push(f | (t << 7) | (pr << 14) | (fl << 17));
    const pawnTo = (f, t, fl) => {
      const r = t >> 4;
      if (r === 0 || r === 7) for (const pr of [Q, N, R, B]) add(f, t, fl, pr);
      else add(f, t, fl);
    };
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p || p >> 3 !== me) continue;
      const t = p & 7;
      if (t === P) {
        const d = me ? -16 : 16, one = s + d;
        if (!b[one] && !(one & 0x88)) {
          const last = one >> 4 === 0 || one >> 4 === 7;
          if (!capsOnly || last) pawnTo(s, one);
          if (!capsOnly && s >> 4 === (me ? 6 : 1) && !b[one + d]) add(s, one + d, DOUBLE);
        }
        for (const x of [one - 1, one + 1]) {
          if (x & 0x88) continue;
          if (b[x] && b[x] >> 3 !== me) pawnTo(s, x);
          else if (x === this.ep) add(s, x, EP);
        }
        continue;
      }
      for (const o of DIRS[t]) {
        let x = s + o;
        while (!(x & 0x88)) {
          if (b[x]) { if (b[x] >> 3 !== me) add(s, x); break; }
          if (!capsOnly) add(s, x);
          if (t === N || t === K) break;
          x += o;
        }
      }
      if (t === K && !capsOnly) {
        const rights = me ? this.castle >> 2 : this.castle & 3;
        if (rights && !this.attacked(s, me ^ 1)) {
          if ((rights & 1) && !b[s + 1] && !b[s + 2] && !this.attacked(s + 1, me ^ 1)) add(s, s + 2, CASTLE);
          if ((rights & 2) && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.attacked(s - 1, me ^ 1)) add(s, s - 2, CASTLE);
        }
      }
    }
    return out;
  }
  // Returns false, and undoes itself, when the move leaves its own king in check.
  make(m) {
    const b = this.b, f = from(m), t = to(m), fl = flag(m), me = this.side, p = b[f];
    let cap = b[t], capSq = t;
    if (fl === EP) { capSq = t + (me ? 16 : -16); cap = b[capSq]; }
    this.stack.push([m, cap, capSq, this.castle, this.ep, this.half, this.lo, this.hi]);
    if (cap) { b[capSq] = 0; this.toggle(cap, capSq); }
    const np = promo(m) ? promo(m) + (me << 3) : p;
    b[f] = 0; b[t] = np; this.toggle(p, f); this.toggle(np, t);
    if ((p & 7) === K) this.kings[me] = t;
    if (fl === CASTLE) {
      const [rf, rt] = t > f ? [t + 1, t - 1] : [t - 2, t + 1];
      const r = b[rf]; b[rf] = 0; b[rt] = r; this.toggle(r, rf); this.toggle(r, rt);
    }
    this.castle &= RIGHTS[f] & RIGHTS[t];
    this.ep = fl === DOUBLE ? (f + t) >> 1 : -1;
    this.half = cap || (p & 7) === P ? 0 : this.half + 1;
    this.side ^= 1;
    if (this.attacked(this.kings[me], me ^ 1)) { this.unmake(); return false; }
    return true;
  }
  unmake() {
    const [m, cap, capSq, castle, ep, half, lo, hi] = this.stack.pop();
    const b = this.b, f = from(m), t = to(m);
    this.side ^= 1;
    const me = this.side;
    b[f] = promo(m) ? P + (me << 3) : b[t];
    b[t] = 0;
    if (cap) b[capSq] = cap;
    if ((b[f] & 7) === K) this.kings[me] = f;
    if (flag(m) === CASTLE) {
      const [rf, rt] = t > f ? [t + 1, t - 1] : [t - 2, t + 1];
      b[rf] = b[rt]; b[rt] = 0;
    }
    this.castle = castle; this.ep = ep; this.half = half; this.lo = lo; this.hi = hi;
  }
  makeNull() { this.stack.push([this.ep, this.half]); this.ep = -1; this.half++; this.side ^= 1; }
  unmakeNull() { [this.ep, this.half] = this.stack.pop(); this.side ^= 1; }
  legal() { return this.pseudo().filter((m) => this.make(m) && (this.unmake(), true)); }

  // Score in centipawns, from the side to move.
  evaluate() {
    const b = this.b;
    let mid = 0, end = 0, phase = 0;
    const bishops = [0, 0], minors = [0, 0], heavy = [0, 0];
    const pawnFiles = [new Uint8Array(10), new Uint8Array(10)];
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p) continue;
      const c = p >> 3, t = p & 7, i = (c ? s >> 4 : 7 - (s >> 4)) * 8 + (s & 7), sg = c ? -1 : 1;
      mid += sg * (VAL[t] + PST[t][i]);
      if (t === K) end += sg * KING_END[i];
      else if (t === P) end += sg * (VAL[P] + (6 - (i >> 3)) * (6 - (i >> 3)) * 4);
      else end += sg * (VAL[t] + PST[t][i]);
      if (t === N || t === B) { phase++; minors[c]++; } else if (t === R) { phase += 2; heavy[c]++; } else if (t === Q) { phase += 4; heavy[c]++; }
      if (t === B) bishops[c]++;
      if (t === P) { pawnFiles[c][(s & 7) + 1]++; heavy[c]++; }
    }
    if (!heavy[0] && !heavy[1] && minors[0] < 2 && minors[1] < 2) return 0; // nobody can win
    let extra = 0;
    for (let c = 0; c < 2; c++) {
      const sg = c ? -1 : 1, pf = pawnFiles[c];
      if (bishops[c] > 1) extra += sg * 30;
      for (let f = 1; f < 9; f++) if (pf[f]) {
        if (pf[f] > 1) extra -= sg * 12 * (pf[f] - 1);
        if (!pf[f - 1] && !pf[f + 1]) extra -= sg * 12;
      }
    }
    phase = Math.min(24, phase);
    const v = Math.round((mid * phase + end * (24 - phase)) / 24 + extra);
    return (this.side ? -v : v) + 8;
  }
}

export function perft(pos, d) {
  let n = 0;
  for (const m of pos.pseudo()) if (pos.make(m)) { n += d > 1 ? perft(pos, d - 1) : 1; pos.unmake(); }
  return n;
}

const TIME_UP = Symbol('time');

export class Searcher {
  constructor(fen, pastFens = []) {
    this.pos = new Position(fen);
    // Positions already seen in the game: going back to one is scored as a draw.
    this.path = pastFens.map((f) => new Position(f).key());
    this.tt = new Map();
    this.hist = new Int32Array(16 * 128);
    this.killers = [];
    this.nodes = 0;
    this.stop = Infinity;
  }
  order(moves, best, ply) {
    const b = this.pos.b, k = this.killers[ply];
    const score = (m) => {
      if (m === best) return 1e9;
      const v = b[to(m)] & 7;
      if (v || promo(m) || flag(m) === EP) return 1e8 + VAL[v || (flag(m) === EP ? P : 0)] * 10 + (promo(m) ? VAL[promo(m)] * 10 : 0) - (b[from(m)] & 7);
      if (m === k) return 9e7;
      return this.hist[b[from(m)] * 128 + to(m)];
    };
    return moves.map((m) => [score(m), m]).sort((x, y) => y[0] - x[0]).map((x) => x[1]);
  }
  tick() { if ((++this.nodes & 1023) === 0 && performance.now() > this.stop) throw TIME_UP; }
  quiet(alpha, beta, ply) {
    this.tick();
    const pos = this.pos, check = ply < 40 && pos.inCheck();
    if (!check) {
      const stand = pos.evaluate();
      if (stand >= beta || ply > 60) return stand;
      if (stand > alpha) alpha = stand;
    }
    let any = false;
    for (const m of this.order(pos.pseudo(!check), 0, ply)) {
      if (!pos.make(m)) continue;
      any = true;
      const v = -this.quiet(-beta, -alpha, ply + 1);
      pos.unmake();
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return check && !any ? -MATE + ply : alpha;
  }
  search(depth, alpha, beta, ply, nullOk = true) {
    const pos = this.pos;
    this.tick();
    const key = pos.key();
    if (ply && (pos.half >= 100 || this.path.includes(key))) return 0;
    const check = pos.inCheck();
    if (check) depth++;
    if (depth <= 0 || ply > 50) return this.quiet(alpha, beta, ply);
    const hit = this.tt.get(key);
    if (hit && ply && hit.d >= depth && Math.abs(hit.v) < MATE - 200) {
      if (hit.t === 0 || (hit.t === 1 && hit.v >= beta) || (hit.t === 2 && hit.v <= alpha)) return hit.v;
    }
    const me = pos.side << 3;
    if (nullOk && !check && depth >= 3 && beta < MATE - 200 && pos.b.some((p) => p >> 3 === pos.side && (p & 7) > P && (p & 7) < K)) {
      pos.makeNull();
      const v = -this.search(depth - 3, -beta, -beta + 1, ply + 1, false);
      pos.unmakeNull();
      if (v >= beta && v < MATE - 200) return v;
    }
    let best = -Infinity, bestMove = 0, n = 0;
    const a0 = alpha;
    this.path.push(key);
    for (const m of this.order(pos.pseudo(), hit ? hit.m : 0, ply)) {
      const quietMove = !pos.b[to(m)] && !promo(m);
      if (!pos.make(m)) continue;
      n++;
      let v;
      if (n === 1) v = -this.search(depth - 1, -beta, -alpha, ply + 1);
      else {
        const cut = quietMove && depth >= 3 && n > 4 && !check ? 1 : 0; // look less deeply at unlikely moves
        v = -this.search(depth - 1 - cut, -alpha - 1, -alpha, ply + 1);
        if (v > alpha && (cut || v < beta)) v = -this.search(depth - 1, -beta, -alpha, ply + 1);
      }
      pos.unmake();
      if (v > best) { best = v; bestMove = m; }
      if (v > alpha) alpha = v;
      if (alpha >= beta) {
        if (quietMove) { this.killers[ply] = m; this.hist[(me + (pos.b[from(m)] & 7)) * 128 + to(m)] += depth * depth; }
        break;
      }
    }
    this.path.pop();
    if (!n) return check ? -MATE + ply : 0;
    if (this.tt.size > 400000) this.tt.clear();
    this.tt.set(key, { d: depth, v: best, m: bestMove, t: best >= beta ? 1 : best <= a0 ? 2 : 0 });
    return best;
  }
  // noise > 0 makes a gentler opponent: it picks among moves that look nearly as good.
  best({ depth = 30, time = 1500, noise = 0, random = Math.random } = {}) {
    const pos = this.pos;
    let moves = pos.legal();
    if (!moves.length) return null;
    const start = performance.now();
    this.stop = start + time;
    let done = { move: moves[0], score: 0, depth: 0 };
    const rootStack = pos.stack.length, rootPath = this.path.length;
    try {
      for (let d = 1; d <= depth; d++) {
        const scored = [];
        let alpha = -Infinity;
        this.path.push(pos.key());
        for (const m of moves) {
          pos.make(m);
          const floor = alpha === -Infinity ? -MATE * 2 : alpha - noise - 1;
          const v = -this.search(d - 1, -MATE * 2, -floor, 1);
          pos.unmake();
          scored.push([v, m]);
          if (v > alpha) alpha = v;
        }
        this.path.pop();
        scored.sort((a, b) => b[0] - a[0]);
        moves = scored.map((x) => x[1]);
        const near = noise ? scored.filter((x) => x[0] >= scored[0][0] - noise) : [scored[0]];
        const pick = near[Math.floor(random() * near.length)];
        done = { move: pick[1], score: pick[0], depth: d };
        if (Math.abs(scored[0][0]) > MATE - 200 || performance.now() - start > time * 0.6) break;
      }
    } catch (e) {
      if (e !== TIME_UP) throw e;
      while (pos.stack.length > rootStack) (pos.stack.at(-1).length === 2 ? pos.unmakeNull() : pos.unmake());
      this.path.length = rootPath;
    }
    return { ...done, uci: uci(done.move), nodes: this.nodes };
  }
}

export const LEVELS = {
  easy: { depth: 1, time: 500, noise: 90 },
  medium: { depth: 3, time: 1200, noise: 18 },
  hard: { depth: 30, time: 2000, noise: 0 },
};
