// What makes a body move like a body: one movement runs into the next, and feet stand still until they take a step.
import { Quaternion, Vector3, Matrix4 } from 'three';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), vec = () => new Vector3();

// ---- Momentum ----
// Every joint remembers how fast it was turning. A new pose starts with that speed and lets it die away, so nothing ever stops dead between two poses.
const dq = new Quaternion(), ax = vec(), LAST = 0.05, TOP = 12, DRIFT = 1.6;
const turned = (a, b, out) => { dq.copy(a).invert().premultiply(b); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const n = Math.hypot(dq.x, dq.y, dq.z); return n < 1e-7 ? out.set(0, 0, 0) : out.set(dq.x, dq.y, dq.z).multiplyScalar(2 * Math.atan2(n, dq.w) / n); };
export function remember(f, t) { // after each step of a pose
  const F = (f.flow ||= { t: -1, j: {} }), dt = t - F.t; if (dt <= 0) return; const known = dt < LAST; F.t = t;
  for (const n in f.all) { const o = f.all[n], j = (F.j[n] ||= { q: o.quaternion.clone(), p: o.position.clone(), w: vec(), v: vec() }); if (known) { turned(j.q, o.quaternion, j.w).divideScalar(dt); j.v.copy(o.position).sub(j.p).divideScalar(dt); } else { j.w.set(0, 0, 0); j.v.set(0, 0, 0); } j.q.copy(o.quaternion); j.p.copy(o.position); }
}
// Gives back a function that lays the remaining movement over a pose. sec: how long it takes to die away.
export function momentum(f, t, sec, much = 1) {
  const F = f.flow; if (!F || t - F.t > LAST) return null; const J = [];
  for (const n in F.j) { const j = F.j[n], w = j.w.length() * much, v = j.v.length() * much; if ((w > 0.25 || v > 0.05) && !f.all[n].userData.loose) J.push([f.all[n], j.w.clone().setLength(Math.min(w, TOP)), j.v.clone().setLength(Math.min(v, DRIFT))]); }
  if (!J.length) return null;
  return (x) => { if (x >= sec) return; const k = x * (1 - x / sec) ** 2; for (const [o, w, v] of J) { if (o.userData.loose) continue; const a = w.length() * k; if (a > 1e-5) o.quaternion.premultiply(dq.setFromAxisAngle(ax.copy(w).normalize(), a)); o.position.addScaledVector(v, k); } };
}

// ---- Footwork ----
// [upper, lower, end, length, length, height of the ankle over the sole, which way the joint bends]
const LEGS = {
  human: [['thighR', 'shinR', null, 0.23, 0.23, 0.03, 1], ['thighL', 'shinL', null, 0.23, 0.23, 0.03, 1]],
  horse: [['foreLegR', 'foreShinR', null, 0.21, 0.21, 0.07, 1], ['foreLegL', 'foreShinL', null, 0.21, 0.21, 0.07, 1], ['hindLegR', 'hindShinR', null, 0.21, 0.21, 0.07, 1], ['hindLegL', 'hindShinL', null, 0.21, 0.21, 0.07, 1]],
  beast: [['armR', 'foreR', 'handR', 0.19, 0.145, 0.06, 1], ['armL', 'foreL', 'handL', 0.19, 0.145, 0.06, 1], ['thighR', 'shinR', 'pawR', 0.18, 0.145, 0.06, 1], ['thighL', 'shinL', 'pawL', 0.18, 0.145, 0.06, 1]],
};
const kindOf = (f) => (f.all.handR && f.parts.handR ? 'beast' : f.all.foreShinR && f.parts.foreShinR ? 'horse' : f.all.mount ? null : f.all.shinR && f.parts.shinR ? 'human' : null);
const W = vec(), P = vec(), N = vec(), U = vec(), E = vec(), X = vec(), Y = vec(), Z = vec(), pole = vec(), goal = vec(), M = new Matrix4(), qa = new Quaternion(), qb = new Quaternion(), RIGHT = new Vector3(1, 0, 0);
// Takes the legs back to what the pose says; done before the next picture is worked out.
export function unplant(f) { if (f.hem) { f.hem.o.scale.y /= f.hem.k; f.hem = null; } if (f.hipAt) { if (f.hipAt.o.position.y === f.hipAt.set) f.hipAt.o.position.y = f.hipAt.y; f.hipAt = null; } for (const l of f.feet || []) if (l.on) { if (!l.up.userData.loose && l.up.quaternion.equals(l.set1)) l.up.quaternion.copy(l.base1); if (!l.low.userData.loose && l.low.quaternion.equals(l.set2)) l.low.quaternion.copy(l.base2); if (l.end && !l.end.userData.loose && l.end.quaternion.equals(l.set3)) l.end.quaternion.copy(l.base3); l.on = false; } }
// ---- Weight ----
// The last touch: when a joint would change its speed from one picture to the next, it keeps its speed and is led back within a tenth of a second.
// A limb that is set going lags a little; a blow that lands may only swing on by a little.
const SOFT = /^(b\d|fluke|cape|sign|skirt|tail|wing|t\d|gun|eye|jaw)/, wt = vec(), dv = vec(), GIVE = 5, OVER = 9;
export function soften(f, dt) {
  const F = (f.soft ||= {}); if (dt <= 0) return; const fresh = dt > 0.09;
  for (const n in f.all) {
    if (SOFT.test(n)) continue; const o = f.all[n], j = (F[n] ||= { q: o.quaternion.clone(), v: vec(), o: vec(), w: vec(), base: new Quaternion(), set: new Quaternion(), n: 0, on: false });
    if (o.userData.loose || fresh) { j.n = 0; j.o.set(0, 0, 0); j.w.set(0, 0, 0); j.q.copy(o.quaternion); continue; }
    turned(j.q, o.quaternion, wt).divideScalar(dt); const speed = j.v.length();
    if (j.n++ > 1) {
      dv.copy(wt).sub(j.v); const jump = dv.length(); if (jump > GIVE) { j.w.addScaledVector(dv, -(1 - GIVE / jump)); if (speed > 0.5) { const on = j.w.dot(j.v) / speed; if (on > OVER) j.w.addScaledVector(j.v, (OVER - on) / speed); } j.w.clampLength(0, 130); }
      const K = /^(thigh|shin|foreLeg|foreShin|hind|paw)/.test(n) ? 30 : 25; for (let left = dt; left > 1e-5; left -= 0.008) { const h = Math.min(left, 0.008); dv.copy(j.o).multiplyScalar(-K * K).addScaledVector(j.w, -2 * K); j.w.addScaledVector(dv, h); j.o.addScaledVector(j.w, h); } j.o.clampLength(0, 1.8);
    }
    j.v.copy(wt); j.q.copy(o.quaternion); const a = j.o.length(); if (a > 0.0015) { j.base.copy(o.quaternion); o.quaternion.premultiply(dq.setFromAxisAngle(ax.copy(j.o).divideScalar(a), a)); j.set.copy(o.quaternion); j.on = true; }
  }
}
export function unsoften(f) { for (const n in f.soft || {}) { const j = f.soft[n], o = f.all[n]; if (j.on && o && !o.userData.loose && o.quaternion.equals(j.set)) o.quaternion.copy(j.base); j.on = false; } }
// ---- Lean ----
// The body leans into its speed and against its braking. Gives back [forward, sideways] in radians, to be laid over the pose.
export function lean(f, dt) {
  const L = (f.lean ||= { p: null, v: vec(), x: 0, z: 0, vx: 0, vz: 0 }); f.root.updateWorldMatrix(true, false); P.setFromMatrixPosition(f.root.matrixWorld);
  if (L.p) { const e = 1 - Math.exp(-dt * 14); W.copy(P).sub(L.p).divideScalar(dt).setY(0); if (W.length() > 6) W.set(0, 0, 0); N.copy(L.v); L.v.lerp(W, e); N.subVectors(L.v, N).divideScalar(dt).clampLength(0, 9); W.copy(L.v).multiplyScalar(0.07).addScaledVector(N, 0.022); qa.setFromRotationMatrix(M.extractRotation(f.root.matrixWorld)).invert(); W.applyQuaternion(qa); }
  else W.set(0, 0, 0);
  (L.p ||= vec()).copy(P); const gx = clamp(W.z, -0.2, 0.24), gz = clamp(-W.x - (f.roll || 0), -0.14, 0.14);
  for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 0.01) { const h = Math.min(left, 0.01); L.vx += ((gx - L.x) * 150 - 20 * L.vx) * h; L.vz += ((gz - L.z) * 150 - 20 * L.vz) * h; L.x += L.vx * h; L.z += L.vz * h; }
  return L;
}
// A new pose starts from the body itself, without the breath and the footwork that were laid over it.
export function beneath(f, snap) {
  for (const [n, l] of f.life || []) if (l.on && snap[n] && l.o.quaternion.equals(l.set)) snap[n].q.copy(l.base);
  for (const n in f.soft || {}) { const j = f.soft[n]; if (j.on && snap[n]?.q.equals(j.set)) snap[n].q.copy(j.base); }
  for (const l of f.feet || []) if (l.on) { const put = (o, n, set, base) => { if (o && snap[n] && snap[n].q.equals(set)) snap[n].q.copy(base); }; put(l.up, l.names[0], l.set1, l.base1); put(l.low, l.names[1], l.set2, l.base2); put(l.end, l.names[2], l.set3, l.base3); }
  if (f.hipAt?.o.position.y === f.hipAt?.set && f.hipAt) snap[f.all.mount ? 'mount' : 'hips'].p.y = f.hipAt.y; return snap;
}
// How the ground lies under a paw: the turn that lays it down, as seen by the leg.
const tilt = new Quaternion(), UPW = new Vector3(0, 1, 0), nrm = vec();
function slope(l, under, base, S) {
  const r = 0.03 * S, y = Math.max(base, l.at.y) + 0.01, { x, z } = l.at; nrm.set(under(x - r, y, z) - under(x + r, y, z), 2 * r, under(x, y, z - r) - under(x, y, z + r)).normalize(); if (nrm.y < 0.97) nrm.setY(0).setLength(0.243).setY(0.97);
  l.nrm = (l.nrm || UPW.clone()).lerp(nrm, 0.25).normalize(); l.up.parent.getWorldQuaternion(qb); nrm.copy(l.nrm).applyQuaternion(qb.invert()); return tilt.setFromUnitVectors(E.copy(UPW).applyQuaternion(qb), nrm).slerp(qb.identity(), 1 - l.w);
}
// How deep the hips go: aim is where the pose or the ground wants them, a landing pushes them further.
function give(f, dt, need) {
  f.sink ??= 0; f.fall ??= 0; const aim = clamp(Math.max(need, f.brace || 0), 0, 0.09); if (f.thud) { f.fall += Math.min(3.6, f.thud); f.thud = 0; f.soak = 0.3; } f.soak = Math.max(0, (f.soak || 0) - dt); for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 0.01) { const h = Math.min(left, 0.01); f.fall += ((aim - f.sink) * 420 - 41 * f.fall) * h; f.sink += f.fall * h; }
  const hips = f.all.mount || f.all.hips; if (Math.abs(f.sink) > 0.0003) { f.hipAt = { o: hips, y: hips.position.y, set: hips.position.y - f.sink }; hips.position.y = f.hipAt.set; }
  return hips;
}
export function plant(f, dt, under, still, stepped) {
  const kind = kindOf(f); if (dt <= 0) return;
  if (!kind) { // under a long gown there are knees too: the hips go down and the cloth folds, its hem stays where it was
    const hem = f.all.skirt || f.parts.hips; if (!hem || !f.all.hips || f.all.mount || f.all.b1 || hem.userData.loose || (!f.brace && !f.thud && Math.abs(f.sink || 0) < 0.0003)) return; give(f, dt, 0); const k = 1 - clamp(f.sink, -0.02, 0.12) / 0.48; hem.scale.y *= k; f.hem = { o: hem, k }; return;
  }
  f.feet ||= LEGS[kind].map(([a, b, c, L1, L2, ankle, bend]) => ({ names: [a, b, c], up: f.all[a], low: f.all[b], end: c && f.all[c], L1, L2, ankle, bend, pair: a.slice(0, -1), goal: vec(), H: vec(), w: 0, at: vec(), was: vec(), from: vec(), base1: new Quaternion(), base2: new Quaternion(), base3: new Quaternion(), set3: new Quaternion(), world: vec(), r: 0, set1: new Quaternion(), set2: new Quaternion(), t: 1, sec: 0.2, on: false }));
  f.root.updateWorldMatrix(true, true); const e = f.root.matrixWorld.elements, S = f.root.matrixWorld.getMaxScaleOnAxis(), upright = e[5] / S, base = e[13];
  let need = 0;
  for (const l of f.feet) {
    l.go = false; if (l.up.userData.loose || l.low.userData.loose || !l.up.visible) { l.w = 0; continue; }
    W.set(0, -l.L2, 0); l.low.localToWorld(W); const g = under(W.x, Math.max(W.y, base), W.z), lifted = (W.y - base) / S - l.ankle, off = (base - g) / S;
    const want = still || upright < 0.94 || base < -0.03 ? 0 : (1 - clamp((lifted - 0.06) / 0.08)) * (1 - clamp((off - 0.1) / 0.08)); l.r = clamp(l.r + clamp(want - l.r, -dt * 6, dt * (f.soak ? 16 : still ? 6 : 4.5))); l.w = l.r * l.r * (3 - 2 * l.r);
    if (!l.seen) { l.was.copy(W); if (Math.abs(lifted) < 0.035) l.ankle += lifted; } const e1 = 1 - Math.exp(-dt * 25); l.vx = (l.vx || 0) + (clamp((W.x - l.was.x) / dt, -4, 4) - (l.vx || 0)) * e1; l.vz = (l.vz || 0) + (clamp((W.z - l.was.z) / dt, -4, 4) - (l.vz || 0)) * e1; const speed = Math.hypot(l.vx, l.vz); l.was.copy(W);
    if (!l.seen || (want < 0.05 && l.w < 0.04)) { l.at.set(W.x, g, W.z); l.t = 1; l.seen = true; }
    const drift = Math.hypot(W.x - l.at.x, W.z - l.at.z) / S, other = f.feet.some((o) => o !== l && o.pair === l.pair && o.t < 0.8);
    if (l.t >= 1 && (drift > (kind === 'human' ? 0.24 : 0.32) || (drift > (kind === 'human' ? 0.06 : 0.085) && !other))) { l.t = 0; l.from.copy(l.at); l.sec = kind === 'human' ? clamp(0.27 - 0.06 * speed, 0.15, 0.27) : clamp(0.34 - 0.07 * speed, 0.18, 0.34); }
    goal.copy(l.at);
    if (l.t < 1) { // the foot swings to where the body will need it
      l.t = Math.min(1, l.t + dt / l.sec); const u = l.t, k = u * u * u * (u * (6 * u - 15) + 10), lead = (1 - u) * l.sec * 0.8 + 0.03; goal.set(W.x + l.vx * lead, 0, W.z + l.vz * lead); goal.y = under(goal.x, Math.max(base, g), goal.z);
      const rise = goal.y - l.from.y, far = Math.hypot(goal.x - l.from.x, goal.z - l.from.z) / S; goal.lerpVectors(l.from, goal, k); goal.y = l.from.y + rise * (rise > 0 ? Math.min(1, k * 1.8) : Math.max(0, k * 1.8 - 0.8)) + S * clamp(0.02 + far * 0.24, 0.02, 0.09) * Math.sin(Math.PI * u) ** 2; l.at.copy(goal); if (u >= 1) { l.at.y = under(l.at.x, Math.max(base, l.at.y), l.at.z); stepped?.(l.at, speed); }
    }
    if (l.w < 0.01) continue; l.go = true; goal.y += l.ankle * S; l.world.copy(goal); l.up.parent.worldToLocal(l.goal.copy(goal)); const c = l.H.copy(l.goal).sub(l.up.position).length(); need = Math.max(need, (c - (l.L1 + l.L2) * 0.965) * clamp(l.w * 1.3 - 0.3));
  }
  // One foot high and one low: the body tips towards the high side to stay over its feet.
  { let l = 0, r = 0, n = 0, w = 1; for (const o of f.feet) { if (o.names[0].endsWith('R')) r += o.at.y; else l += o.at.y; n++; w = Math.min(w, o.w); } f.roll = (f.roll || 0) + ((n ? clamp(((l - r) / (n * S)) * 0.9, -0.12, 0.12) * w : 0) - (f.roll || 0)) * (1 - Math.exp(-dt * 10)); }
  // The hips sink as deep as the longer step needs them to, before a leap, and under the weight of a landing.
  if (Math.abs(f.sink || 0) > 0.0003 || need || f.brace || f.thud) give(f, dt, need).updateWorldMatrix(false, true);
  // The shoulders turn against the leg that goes forward.
  { let go = 0; for (const o of f.feet) if (o.go && o.t < 1 && !/^(thigh|hind)/.test(o.names[0]) !== (kind === 'human')) go += (o.names[0].endsWith('R') ? 1 : -1) * Math.sin(Math.PI * o.t); const h = Math.min(dt, 0.03); f.twist ??= 0; f.twisting = (f.twisting || 0) + ((clamp(go, -1, 1) * 0.11 - f.twist) * 200 - 22 * (f.twisting || 0)) * h; f.twist += f.twisting * h; }
  for (const l of f.feet) {
    if (!l.go) continue; if (f.hipAt) l.up.parent.worldToLocal(l.goal.copy(l.world));
    const full = l.L1 + l.L2, soft = 0.05; P.copy(l.goal).sub(l.up.position); let c = P.length(); N.copy(P).normalize(); if (c > full - soft) c = full - soft + (soft - 0.002) * (1 - Math.exp(-(c - full + soft) / soft)); c = Math.max(c, 0.12); // a knee never locks
    pole.set(0, -1, 0).applyQuaternion(l.up.quaternion); U.set(0, -1, 0).applyQuaternion(qa.copy(l.up.quaternion).multiply(l.low.quaternion)); pole.sub(U); pole.set(clamp(pole.x, -0.5, 0.5) * 0.6, 0, l.bend); pole.addScaledVector(N, -pole.dot(N)); if (pole.lengthSq() < 1e-6) pole.set(0, 0, l.bend); pole.normalize();
    const cosA = clamp((l.L1 * l.L1 + c * c - l.L2 * l.L2) / (2 * l.L1 * c), -1, 1); U.copy(N).multiplyScalar(cosA).addScaledVector(pole, Math.sqrt(1 - cosA * cosA)); E.copy(N).multiplyScalar(c).addScaledVector(U, -l.L1).normalize();
    const cosB = clamp(E.dot(U), -1, 1); Z.copy(E).addScaledVector(U, -cosB); if (Z.lengthSq() < 1e-7) Z.copy(pole).multiplyScalar(-1); Z.normalize().multiplyScalar(-l.bend); Y.copy(U).negate(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); qa.setFromRotationMatrix(M); qb.setFromAxisAngle(RIGHT, Math.acos(cosB) * l.bend);
    l.base1.copy(l.up.quaternion); l.base2.copy(l.low.quaternion); l.up.quaternion.slerp(qa, l.w); l.low.quaternion.slerp(qb, l.w); l.set1.copy(l.up.quaternion); l.set2.copy(l.low.quaternion); l.on = true;
    if (l.end && !l.end.userData.loose) { l.base3.copy(l.end.quaternion); qa.copy(l.base1).multiply(l.base2).multiply(l.base3).premultiply(slope(l, under, base, S)); qb.copy(l.up.quaternion).multiply(l.low.quaternion).invert(); l.end.quaternion.copy(qb.multiply(qa)); l.set3.copy(l.end.quaternion); } // the paw lies on what is under it, flat or sloping
  }
}
