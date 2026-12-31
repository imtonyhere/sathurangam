// How the creatures of the sea cross the board. The marble is water to them: they dive off their stone, swim through it and climb out again.
// The body follows its own path like a dolphin: every joint of the tail passes where the head has been.
import * as THREE from 'three';
import { TYPES, easeToPose, snapshot } from './rig.js';
import * as sound from './sound.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (t) => t * t * (3 - 2 * t), step = (a, b, x) => smooth(clamp((x - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k;
const UP = new THREE.Vector3(0, 1, 0), vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAIL = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'fluke'], DEG = 180 / Math.PI;
// What each of them is: a tail, legs, arms that trail, a horse of the sea, or a great beast that swims on the surface
export const kindOf = (design) => (design[1] !== '5' ? null : { k: 'mer', q: 'mer', p: 'man', b: 'squid', n: 'horse', r: 'croc' }[design[0]]);
const zero = { hips: [0, 0, 0], 'hips@': [0, 0.5, 0], chest: [0, 0, 0], head: [-24, 0, 0], ...Object.fromEntries(TAIL.map((b) => [b, [0, 0, 0]])) }, ahead = { armR: [-168, 0, 9], foreR: [-8, 0, 0], armL: [-168, 0, -9], foreL: [-8, 0, 0], wpn: [86, 0, 0], wpnL: [86, 0, 0], shield: [80, 0, 0] };
const POSE = { mer: { ...zero, ...ahead }, man: { ...zero, ...ahead, thighR: [0, 0, -1], thighL: [0, 0, 1], shinR: [4, 0, 0], shinL: [4, 0, 0] }, squid: { ...zero, armR: [6, 0, -14], foreR: [4, 0, 6], armL: [6, 0, 14], foreL: [4, 0, -6], wpn: [70, 0, 0], wpnL: [70, 0, 0] } };

// A smooth line through points [forward, height], measured along its length.
function line(points) {
  const c = new THREE.CatmullRomCurve3(points.map(([m, y]) => vec(m, y, 0)), false, 'centripetal'), n = points.length * 14, P = c.getPoints(n), S = [0], A = []; for (let i = 1; i <= n; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1]));
  for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)]; let t = Math.atan2(b.x - a.x, b.y - a.y); if (i) { while (t - A[i - 1] > Math.PI) t -= 2 * Math.PI; while (t - A[i - 1] < -Math.PI) t += 2 * Math.PI; } A.push(t); }
  const total = S[n], at = (s, out) => { // before its beginning and after its end the line goes on straight
    if (s <= 0) return out.set(P[0].x + Math.sin(A[0]) * s, P[0].y + Math.cos(A[0]) * s, A[0]); if (s >= total) return out.set(P[n].x + Math.sin(A[n]) * (s - total), P[n].y + Math.cos(A[n]) * (s - total), A[n]);
    let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] > s) b = m; else a = m; } const k = (s - S[a]) / (S[b] - S[a] || 1); return out.set(mix(P[a].x, P[b].x, k), mix(P[a].y, P[b].y, k), mix(A[a], A[b], k)); };
  return { total, at };
}

export function createSwimming(blood, water) {
  // Drops thrown up in a crown where something breaks through.
  function splash(x, z, k, dir, quiet) { water.push(x, z, 0.2 * Math.sqrt(k), -0.05 * k); if (quiet) return; const n = Math.round(16 * k), p = vec(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 0.13 * Math.sqrt(k); blood.water(p.set(x + Math.cos(a) * r, 0.03, z + Math.sin(a) * r), vec(Math.cos(a) * 0.42 + dir.x * 0.3, 1, Math.sin(a) * 0.42 + dir.z * 0.3), 2, 1.5 * Math.sqrt(k) * (0.5 + 0.7 * Math.random()), 0.22, 0.017); } sound.plunge(0.55 * Math.min(1.3, k)); }
  // The way for k from 0 to 1. yA, yB: how high the stones are at both ends; base: its own stone, which sinks here and comes up there.
  return function swimmer(f, A, B, { yA = 0, yB = 0, base = null, rise = true, mute = false } = {}) {
    const way = B.clone().sub(A).setY(0), L = way.length(), dir = L > 0.01 ? way.clone().divideScalar(L) : vec(Math.sin(f.yaw), 0, Math.cos(f.yaw)), kind = kindOf(f.design), sz = TYPES[f.design].scale, all = f.all, root = f.root, yaw0 = root.rotation.y, yaw = Math.atan2(dir.x, dir.z) - f.yaw, turn = (k, a = yaw0) => a + Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a)) * k;
    const start = snapshot(all); easeToPose(all, f.design, start, 'rest', 1); const rest = snapshot(all); easeToPose(all, f.design, rest, 'rest', 0); for (const n in start) if (!all[n].userData.loose) { all[n].quaternion.copy(start[n].q); all[n].position.copy(start[n].p); }
    const p = vec(), q = vec(), a = vec(), b = vec(), wet = {}; let last = 0, dripping = 0; const bend = (n, x, z = 0, y = 0) => { const o = all[n]; if (o && !o.userData.loose) { o.rotation.x += x; o.rotation.y += y; o.rotation.z += z; } };
    const put = (m, y) => { f.group.updateWorldMatrix(true, false); root.position.copy(f.group.worldToLocal(p.copy(A).addScaledVector(dir, m).setY(y))); }, setBase = (k) => { if (!base) return; const down = step(0.1, 0.32, k), up = step(rise ? 0.66 : 2, 0.84, k); p.copy(up > 0 ? B : A).setY(up > 0 ? -0.5 * (1 - up) : -0.5 * down); base.position.copy(f.group.worldToLocal(p)); base.visible = down < 1 || up > 0; };
    // A place on the body that goes through the surface throws up water; one that moves along it draws waves.
    const touch = (name, m, y, size, dk) => { const x = A.x + dir.x * m, z = A.z + dir.z * m, was = wet[name]; wet[name] = y; if (was === undefined) return; if (was > 0 !== y > 0 && Math.abs(was - y) < 1) splash(x, z, size, dir, mute); else if (Math.abs(y) < 0.16 && dk > 0) water.push(x + (Math.random() - 0.5) * 0.06, z + (Math.random() - 0.5) * 0.06, 0.13 * Math.sqrt(size), -0.011 * size); };
    const drip = (dk, sec) => { dripping += dk * sec * 60; for (; dripping > 1; dripping--) { const n = ['chest', 'head', 'foreR', 'foreL', 'hips'][Math.floor(Math.random() * 5)], o = all[n]; if (!o || mute) continue; o.updateWorldMatrix(true, false); o.localToWorld(q.set((Math.random() - 0.5) * 0.12, -0.06, (Math.random() - 0.5) * 0.12)); if (q.y > 0.1) blood.water(q, UP, 1, -0.1, 0.12, 0.012); } };

    if (kind === 'croc') { // the great beast lies in the marble up to its eyes; its stone lets it down and lifts it out again
      const float = -0.405 * sz + 0.01, sec = 1.9 + 0.55 * L;
      return Object.assign((k) => {
        const dk = k - last; last = k; const down = step(0.04, 0.26, k), up = rise ? step(0.72, 0.95, k) : 0, w = down * (1 - up), m = L * step(0.12, 0.84, k), t = k * sec * 5.2, g = w * smooth(clamp(Math.min(k - 0.1, 0.9 - k) * 8));
        put(m, mix(yA, yB, step(0.4, 0.6, k)) * (1 - w) + (float + 0.03 * Math.sin(t * 0.5)) * w); root.rotation.set((step(0.05, 0.16, k) - step(0.16, 0.28, k)) * 0.16 - (step(0.72, 0.82, k) - step(0.82, 0.95, k)) * 0.15, turn(step(0, 0.22, k)) * (1 - step(0.8, 1, k)), 0, 'YXZ');
        easeToPose(all, f.design, k < 0.5 ? start : rest, 'guard', w); bend('hips', 0, 0, 0.13 * Math.sin(t) * g); bend('chest', 0.05 * g, 0, -0.24 * Math.sin(t - 0.6) * g); bend('head', -0.32 * g, 0, 0.14 * Math.sin(t - 1) * g); bend('jaw', (0.2 + 0.12 * Math.sin(t * 0.6)) * g); bend('tail', 0.75 * g, 0, 0.5 * Math.sin(t + 0.9) * g); bend('tail2', 0.45 * g, 0, 0.75 * Math.sin(t + 0.1) * g);
        for (const [n, o] of [['arm', 0], ['thigh', 1.6]]) for (const s of ['R', 'L']) { const r = Math.sin(t + o + (s === 'R' ? 0 : Math.PI)); bend(n + s, (0.45 + 0.6 * r) * g, (s === 'R' ? -1 : 1) * 0.35 * g); }
        if (base) { p.copy(k < 0.5 ? A : B).setY(k < 0.5 ? -0.5 * down : -0.5 * (1 - up)); base.position.copy(f.group.worldToLocal(p)); base.visible = k < 0.5 ? down < 1 : up > 0; }
        if (dk > 0 && down > 0.25 && up < 0.98) { const s = 0.09 * sz; for (const [z, r, c] of [[0.42 * sz, 0.2, 1.5], [0.1 * sz, 0.26, 1.1], [-0.25 * sz, 0.2, 0.8]]) for (const e of [-1, 1]) water.push(A.x + dir.x * (m + z) + dir.z * e * s, A.z + dir.z * (m + z) - dir.x * e * s, r, -0.011 * c * (0.5 + Math.random())); if (!mute && Math.random() < dk * sec * 26 && g > 0.5) blood.water(p.set(A.x + dir.x * (m + 0.5 * sz), 0.03, A.z + dir.z * (m + 0.5 * sz)), vec(dir.x * 0.6, 1, dir.z * 0.6), 4, 1.1, 0.5, 0.015); }
        for (const [n, at, force] of [['in', 0.1, 2.4], ['mid', 0.2, 1.5], ['out', 0.76, 2.4], ['out2', 0.86, 1.4]]) if (k > at && !wet[n] && (rise || at < 0.5)) { wet[n] = 1; if (dk > 0.3) continue; const c = at < 0.5 ? 0 : L; for (const e of [-0.4, 0.4]) splash(A.x + dir.x * (c + e), A.z + dir.z * (c + e), force, dir, mute); } if (up > 0.1) drip(dk, sec);
      }, { sec });
    }

    const horse = kind === 'horse', H = (horse ? 0.52 : 0.5) * sz, y0 = yA + H, y1 = yB + H, close = L < 1.5, x0 = close ? 0.44 : 0.62, breaches = horse ? 0 : Math.max(0, Math.floor((L - 1.0) / 1.45)), deep = horse ? -1.75 : -1.3;
    const pts = [[0, y0], [0.03, y0 + 0.14], [x0 * 0.5, y0 + 0.24], [x0 * 0.92, y0 - 0.12], [x0 * 1.1, -0.05], [x0 * 1.2, -0.62]]; const x1 = Math.max(L - 0.5, x0 * 1.2 + 0.12);
    if (breaches) { const a0 = x0 * 1.2 + 0.25, w = (x1 - 0.2 - a0) / breaches; for (let i = 0; i < breaches; i++) { const c = a0 + w * (i + 0.5), h = Math.min(0.5, w * 0.36); pts.push([c - w * 0.42, -0.72], [c - w * 0.17, h * 0.45], [c, h * 0.8], [c + w * 0.17, h * 0.45], [c + w * 0.4, -0.72]); } } else pts.push([x0 * 1.2 + 0.03, deep * 0.85]);
    pts.push([mix(pts.at(-1)[0], x1, 0.55), deep]); if (rise) pts.push([x1 - 0.02, deep * 0.72], [x1, -0.3], [x1, y1 - 0.2], [x1 + (L - x1) * 0.35, y1 + 0.2], [L, y1]); else pts.push([L, deep - 0.4]);
    const P = line(pts), sec = 0.55 + P.total / (horse ? 2.7 : 2.55), ease = (k) => (rise ? 0.82 * k + 0.18 * smooth(k) - 0.035 * Math.sin(Math.PI * 2 * k) : k * (0.6 + 0.4 * k)), lean = horse ? 0.5 : 1;
    return Object.assign((k) => {
      const dk = k - last; last = k; const s = P.total * ease(clamp(k)), g = step(0, 0.16, k) * (rise ? 1 - step(0.84, 1, k) : 1), t = k * sec * 7.6, here = P.at(s, a), R = here.z * lean * g * (rise ? 1 - 0.75 * step(0.66, 0.84, k) : 1), y = here.y, m = here.x; // R: how far it leans forward from standing
      root.rotation.set(R, turn(step(0, 0.14, k)) * (1 - (rise ? step(0.84, 1, k) : 0)), 0, 'YXZ'); put(m - H * Math.sin(R), y - H * Math.cos(R));
      if (horse) { easeToPose(all, f.design, k < 0.5 ? start : rest, 'rest', 1); const w = Math.sin(t * 2.2); bend('neck', (-0.35 * here.z + 0.12 * w) * g); bend('chest', 0.3 * g); bend('head', -0.25 * g); bend('mount', 0.06 * Math.sin(t) * g); for (const [n, e] of [['foreLegR', 1], ['foreLegL', -1]]) bend(n, 0.3 * w * g, 0, e * (0.35 + 0.5 * Math.sin(t * 3.4)) * g); bend('tail', 0, 0, 0.35 * Math.sin(t * 2.6) * g); } else {
        easeToPose(all, f.design, k < 0.5 ? start : rest, POSE[kind], g); const at = (o) => P.at(s + o * sz, b).z, beat = (i, e) => e * Math.sin(t - i) * g, back = step(0.95, 1.9, Math.PI / 2 - Math.abs(here.z - Math.PI / 2)) * g, sweep = clamp((Math.PI / 2 - here.z) * 0.9 + 0.5) * g; void back;
        bend('chest', clamp(at(0.16) - here.z, -0.6, 0.6) * g + beat(-0.4, 0.09)); bend('head', clamp(at(0.4) - at(0.16), -0.5, 0.5) * g - beat(-0.8, 0.07));
        if (kind === 'mer') { let was = here.z; TAIL.forEach((n, i) => { const z = at(-0.075 - 0.108 * i); bend(n, clamp(z - was, -0.62, 0.62) * g + beat(0.7 + i * 0.75, 0.05 + 0.035 * i)); was = z; }); }
        if (kind === 'man') { const z1 = at(-0.12), z2 = at(-0.36); for (const [n, e] of [['R', 1], ['L', -1]]) { bend('thigh' + n, clamp(z1 - here.z, -0.8, 1) * g + e * 0.26 * Math.sin(t * 2) * g); bend('shin' + n, clamp(z2 - z1, -0.15, 1) * g + (0.16 + e * 0.2 * Math.sin(t * 2 - 0.9)) * g); } }
        if (kind === 'squid') { const jet = Math.max(0, Math.sin(t * 1.1)) ** 2; root.scale.set(sz * (1 - 0.1 * jet * g), sz * (1 + 0.13 * jet * g), sz * (1 - 0.1 * jet * g)); for (const [n, e] of [['R', 1], ['L', -1]]) { bend('arm' + n, 0.35 * Math.sin(t + e) * g, e * -0.28 * (1 - jet) * g); bend('fore' + n, 0.5 * Math.sin(t - 0.9 + e) * g, e * 0.3 * (1 - jet) * g); } }
        else for (const [n, e] of [['R', 1], ['L', -1]]) { bend('arm' + n, 2.3 * sweep + 0.12 * Math.sin(t + e) * g, e * -0.28 * Math.sin(Math.PI * sweep)); bend('fore' + n, -0.3 * Math.sin(Math.PI * sweep)); } // both hands lead into the dive and sweep back on the way up
      }
      setBase(k); if (dk > 0) { for (const [n, o, size] of horse ? [['front', 0.32, 1.1], ['mid', -0.05, 1.7], ['end', -0.35, 0.9]] : [['front', 0.42, 0.8], ['mid', 0, 1.3], ['end', -0.55, kind === 'mer' ? 1.1 : 0.7]]) { const c = P.at(s + o * sz, b); if (horse) touch(n, m, y + o * sz, size, dk); else touch(n, c.x, c.y, size, dk); } if (k > 0.72 && y > 0.1) drip(dk, sec); }
      if (k >= 1 && rise) root.scale.setScalar(sz);
    }, { sec });
  };
}
