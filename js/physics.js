// Weight. Loose parts are real solid bodies: they fall, hit the floor with the corner that comes first, tumble, rub and come to rest.
// A dead body is a set of heavy points joined by bones: it folds where it is limp and lies as it fell.
import * as THREE from 'three';
import { TYPES } from './rig.js';

export const G = 7.4; // a man of 1.75 metres stands about 1.3 squares high here, so things fall as fast as they do in life
const V = () => new THREE.Vector3(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), r = V(), vp = V(), J = V(), t = V(), c = V(), ax = V(), up = new THREE.Vector3(0, 1, 0);
const WAYS = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) WAYS.push(new THREE.Vector3(x, y, z).normalize());

// Finds the middle of a thing, how hard it is to turn, and the corners it can touch the floor with. cuts: planes that hide a part of it.
function weigh(l, cuts) {
  const o = l.o, pts = []; o.updateWorldMatrix(true, true); qi.copy(o.quaternion).invert(); let seen = 0;
  o.traverseVisible((m) => { if (!m.isMesh || !m.geometry.attributes.position) return; const a = m.geometry.attributes.position, step = Math.max(1, Math.floor(a.count / 90)), cut = cuts.find((k) => k.m === m.material); let P, N; if (cut) { cut.o.updateWorldMatrix(true, false); P = cut.o.localToWorld(cut.p.clone()); N = cut.n.clone().applyQuaternion(cut.o.getWorldQuaternion(q)); }
    for (let i = 0; i < a.count; i += step) { const p = V().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (cut && p.clone().sub(P).dot(N) < 0) continue; if (++seen > 4000) return; pts.push(p.sub(o.position).applyQuaternion(qi)); } });
  if (pts.length < 4) pts.push(...WAYS.map((w) => w.clone().multiplyScalar(l.r)));
  const mid = V(); for (const p of pts) mid.add(p); mid.divideScalar(pts.length); let k2 = 0; for (const p of pts) k2 += p.distanceToSquared(mid); k2 = Math.max(2e-4, (k2 / pts.length) * 0.62);
  const corners = new Set(); for (const w of WAYS) { let best = -9, at = null; for (const p of pts) { const h = p.dot(w); if (h > best) { best = h; at = p; } } corners.add(at); }
  l.mid = mid; l.k2 = k2; l.corners = [...corners].map((p) => p.clone().sub(mid)); l.calm = 0;
}
// Moves one loose thing. floor(x, y, z) is the height of what lies under a point. Gives back how hard it struck the ground, or 0.
export function tumble(l, dt, floor, cuts) {
  if (!l.corners) weigh(l, cuts); const o = l.o, v = l.v, w = l.spin; let struck = 0; const n = Math.min(8, Math.max(1, Math.ceil(dt / 0.007))), h = dt / n;
  c.copy(l.mid).applyQuaternion(o.quaternion).add(o.position); if (w.length() > 26) w.setLength(26);
  for (let s = 0; s < n; s++) {
    v.y -= G * h; c.addScaledVector(v, h); const turn = w.length(); if (turn > 1e-4) o.quaternion.premultiply(q.setFromAxisAngle(ax.copy(w).divideScalar(turn), turn * h));
    let deep = 0, touching = 0;
    for (const p of l.corners) {
      r.copy(p).applyQuaternion(o.quaternion); const y = c.y + r.y - floor(c.x + r.x, c.y + r.y, c.z + r.z); if (y >= 0) continue; deep = Math.max(deep, -y); touching++;
      vp.crossVectors(w, r).add(v); if (vp.y >= 0) continue; const arm = (r.x * r.x + r.z * r.z) / l.k2, e = vp.y < -0.9 ? 0.2 : 0, jn = (-(1 + e) * vp.y) / (1 + arm); if (-vp.y > struck) struck = -vp.y;
      t.set(vp.x, 0, vp.z); const slip = t.length(); J.copy(up).multiplyScalar(jn); if (slip > 1e-5) J.addScaledVector(t, -Math.min(0.55 * jn, slip / (1 + r.lengthSq() / l.k2)) / slip);
      v.add(J); w.addScaledVector(ax.crossVectors(r, J), 1 / l.k2);
    }
    if (deep) { c.y += deep * 0.7; w.multiplyScalar(1 - Math.min(0.5, 2.2 * h)); }
    if (touching && v.lengthSq() + w.lengthSq() * l.k2 < 0.012) l.calm += h; else l.calm = 0;
  }
  if (l.calm > 0.12) l.rest = true; o.quaternion.normalize(); o.position.copy(c).sub(r.copy(l.mid).applyQuaternion(o.quaternion)); return struck;
}

// ---- The dead body ----
const R = 0, L = 1, SH = 2, SL = 3, S = 4, HD = 5, ER = 6, EL = 7, HR = 8, HL = 9, KR = 10, KL = 11, FR = 12, FL = 13; // hips, shoulders, waist, head, elbows, hands, knees, feet
const RAD = [0.085, 0.085, 0.07, 0.07, 0.085, 0.07, 0.036, 0.036, 0.034, 0.034, 0.05, 0.05, 0.045, 0.045], HEAVY = [3, 3, 3, 3, 4, 1.4, 0.8, 0.8, 0.6, 0.6, 1.5, 1.5, 1, 1];
export function createBody(f, floor) {
  const all = f.all, J0 = TYPES[f.design].joints, gown = !J0.thighR, k = f.root.scale.x, at = (n, x, y, z) => { const o = all[n]; o.updateWorldMatrix(true, false); return o.localToWorld(new THREE.Vector3(x, y, z)); };
  const read = () => [at('hips', -0.07, 0, 0), at('hips', 0.07, 0, 0), at('chest', -0.128, 0.172, 0), at('chest', 0.128, 0.172, 0), at('chest', 0, 0, 0), at('head', 0, 0.1, 0), at('foreR', 0, 0, 0), at('foreL', 0, 0, 0), at('foreR', 0, -0.163, 0), at('foreL', 0, -0.163, 0),
    ...(gown ? [at('hips', -0.12, -0.24, 0.02), at('hips', 0.12, -0.24, 0.02), at('hips', -0.14, -0.46, 0.0), at('hips', 0.14, -0.46, 0.0)] : [at('shinR', 0, 0, 0), at('shinL', 0, 0, 0), at('shinR', 0, -0.2, 0.02), at('shinL', 0, -0.2, 0.02)])];
  const here = (n) => all[n] && !all[n].userData.loose, live = () => { const g = new Array(14).fill(true); if (!here('head')) g[HD] = false; for (const [a, e, h] of [['armR', ER, HR], ['armL', EL, HL]]) { if (!here(a)) g[e] = g[h] = false; else if (!here(a.replace('arm', 'fore'))) g[h] = false; } if (!gown) for (const [a, e, h] of [['thighR', KR, FR], ['thighL', KL, FL]]) { if (!here(a)) g[e] = g[h] = false; else if (!here(a.replace('thigh', 'shin'))) g[h] = false; } return g; };
  const p = read(), old = p.map((x) => x.clone()); let on = live();
  const D = (a, b, s = 1) => [a, b, p[a].distanceTo(p[b]), s], fix = (a, b, d) => [a, b, d * k, 1], bones = [fix(R, L, 0.14), fix(SH, SL, 0.256), fix(S, R, 0.114), fix(S, L, 0.114), fix(S, SH, 0.214), fix(S, SL, 0.214), fix(SH, ER, 0.16), fix(SL, EL, 0.16), fix(ER, HR, 0.163), fix(EL, HL, 0.163), fix(HD, SH, Math.hypot(0.128, 0.163)), fix(HD, SL, Math.hypot(0.128, 0.163))];
  if (gown) for (const a of [KR, KL, FR, FL]) bones.push(D(a, R), D(a, L), D(a, S, 0.35)); if (gown) bones.push(D(KR, KL), D(FR, FL), D(KR, FR), D(KL, FL), D(KR, FL), D(KL, FR)); else bones.push(fix(R, KR, Math.hypot(...J0.shinR.slice(1, 4))), fix(L, KL, Math.hypot(...J0.shinL.slice(1, 4))), fix(KR, FR, 0.2), fix(KL, FL, 0.2));
  // How close two places may come: a body does not fold through itself.
  const near = [[R, SH, 0.2], [L, SL, 0.2], [R, SL, 0.22], [L, SH, 0.22], [HD, S, 0.27], [HR, SH, 0.12], [HL, SL, 0.12], [HR, S, 0.12], [HL, S, 0.12], [ER, S, 0.17], [EL, S, 0.17], [HR, HL, 0.06], ...(gown ? [] : [[FR, R, 0.17], [FL, L, 0.17], [KR, KL, 0.11], [FR, FL, 0.08], [KR, S, 0.16], [KL, S, 0.16], [KR, SH, 0.18], [KL, SL, 0.18], [HD, KR, 0.14], [HD, KL, 0.14]])].map(([a, b, d]) => [a, b, d * k]);
  const x = V(), y = V(), z = V(), m = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), H = new THREE.Quaternion(), C = new THREE.Quaternion(), A = new THREE.Quaternion(), T = new THREE.Quaternion(), down = new THREE.Vector3(0, -1, 0);
  const frame = (right, upw, out) => { y.copy(upw).normalize(); x.copy(right).addScaledVector(y, -right.dot(y)); if (x.lengthSq() < 1e-9) x.set(1, 0, 0); x.normalize(); z.crossVectors(x, y); M.makeBasis(x, y, z); return out.setFromRotationMatrix(M); };
  const mid = (a, b, o) => o.copy(p[a]).add(p[b]).multiplyScalar(0.5), u = V(), w = V(), g = V();
  let hit = 0;
  // The last strength: for half a second the muscles still hold the shape the body had, so it staggers and gives way instead of dropping like a cloth. Without a head there is nothing left to hold it.
  const held = [[HD, S], [HD, R], [HD, L], [SH, R], [SL, L], [HR, SH], [HL, SL], [HR, S], [HL, S], ...(gown ? [] : [[FR, R], [FL, L], [KR, S], [KL, S]])].map(([a, b]) => [a, b, p[a].distanceTo(p[b])]);
  const B = {
    tone: 1, p, pins: [], floor, get hit() { const x1 = hit; hit = 0; return x1; },
    push(vel, spin, dt = 1 / 60) { mid(SH, R, u); const keep = dt / B.dt; for (let i = 0; i < 14; i++) { old[i].sub(p[i]).multiplyScalar(keep).add(p[i]); w.copy(vel); if (spin) w.add(g.copy(p[i]).sub(u).cross(spin).negate()); old[i].addScaledVector(w, -dt); } B.dt = dt;
      let vx = 0, vy = 0, vz = 0, kg = 0; for (let i = 0; i < 14; i++) { const m = HEAVY[i] / dt; kg += HEAVY[i]; vx += (p[i].x - old[i].x) * m; vy += (p[i].y - old[i].y) * m; vz += (p[i].z - old[i].z) * m; } const flat = Math.hypot(vx, vz) / kg, a = Math.min(1, 1 / (flat || 1)) - 1, b = Math.min(0, 2.4 - vy / kg); // a body is heavy: no blow throws it further than about a square
      for (let i = 0; i < 14; i++) { old[i].x -= (a * vx * dt) / kg; old[i].z -= (a * vz * dt) / kg; old[i].y -= b * dt; } },
    dt: 1 / 60,
    // before: where the points were a moment ago, so that the body keeps the speed it had
    speed(before, dt) { if (!before || dt <= 0) return; before.forEach((b, i) => { g.copy(p[i]).sub(b).multiplyScalar(1 / dt); if (g.length() > 5) g.setLength(5); old[i].copy(p[i]).addScaledVector(g, -B.dt); }); },
    step(time) {
      on = live(); const all = Math.min(time, 3), n = all > 1e-5 ? Math.ceil(all * 110) : 0, h = all / n; for (let k = 0; k < n; k++) { const same = h / B.dt; B.dt = h; let before = 0, after = 0, kg = 0, touched = false; for (let i = 0; i < 14; i++) if (on[i]) { kg += HEAVY[i]; before += (HEAVY[i] * (p[i].y - old[i].y)) / h * same; }
        for (let i = 0; i < 14; i++) { if (!on[i]) continue; u.copy(p[i]).sub(old[i]).multiplyScalar(same * 0.9985); old[i].copy(p[i]); p[i].add(u); p[i].y -= G * h * h; }
        B.tone = on[HD] ? Math.max(0, B.tone - h / 0.55) : 0;
        for (let it = 0; it < 9; it++) {
          if (B.tone > 0) for (const [a, b, d] of held) { if (!on[a] || !on[b]) continue; u.copy(p[b]).sub(p[a]); const l = u.length() || 1e-6, wa = HEAVY[b] / (HEAVY[a] + HEAVY[b]); u.multiplyScalar(((l - d) / l) * 0.07 * B.tone); p[a].addScaledVector(u, wa); p[b].addScaledVector(u, wa - 1); }
          for (const pin of B.pins) { const goal = pin.at(); for (const i of pin.of) p[i].lerp(w.copy(goal).add(pin.off?.[i] || g.set(0, 0, 0)), pin.k ?? 0.8); }
          for (const [a, b, d, s] of bones) { if (!on[a] || !on[b]) continue; u.copy(p[b]).sub(p[a]); const l = u.length() || 1e-6, wa = HEAVY[b] / (HEAVY[a] + HEAVY[b]); u.multiplyScalar(((l - d) / l) * s); p[a].addScaledVector(u, wa); p[b].addScaledVector(u, wa - 1); }
          for (const [a, b, d] of near) { if (!on[a] || !on[b]) continue; u.copy(p[b]).sub(p[a]); const l = u.length() || 1e-6; if (l >= d) continue; const wa = HEAVY[b] / (HEAVY[a] + HEAVY[b]); u.multiplyScalar(((l - d) / l) * 0.7); p[a].addScaledVector(u, wa); p[b].addScaledVector(u, wa - 1); }
          if (it % 3 === 0) { // knees bend forward and elbows back
            x.copy(p[L]).sub(p[R]).normalize(); y.copy(p[S]).sub(mid(R, L, g)).normalize(); z.crossVectors(x, y);
            for (const [a, b, e, s] of [...(gown ? [] : [[R, KR, FR, 1], [L, KL, FL, 1]]), [SH, ER, HR, -1], [SL, EL, HL, -1]]) { if (!on[b] || !on[e]) continue; mid(a, e, u); w.copy(p[b]).sub(u); const f = w.dot(z) * s; if (f < 0) { p[b].addScaledVector(z, -f * s * 0.6); p[e].addScaledVector(z, f * s * 0.25); } }
          }
          for (let i = 0; i < 14; i++) { if (!on[i]) continue; const rad = RAD[i] * k * (gown && i >= KR ? 0.9 : 1), y0 = floor(p[i].x, p[i].y - rad, p[i].z) + rad; if (p[i].y >= y0) continue; touched = true;
            const fall = (old[i].y - p[i].y) / h; if (it === 0 && fall > hit && i <= HD) hit = fall; p[i].y = y0; const rub = it === 0 ? 0.42 : 0.1; p[i].x += (old[i].x - p[i].x) * rub; p[i].z += (old[i].z - p[i].z) * rub; if (old[i].y > y0) old[i].y = y0 + (old[i].y - y0) * 0.0; else old[i].y = Math.max(old[i].y, y0); }
        }
        // Flesh does not bounce: what comes back up is at most a tenth of the fall.
        if (touched && !B.pins.length) { for (let i = 0; i < 14; i++) if (on[i]) after += (HEAVY[i] * (p[i].y - old[i].y)) / h; before /= kg; after /= kg; const most = Math.max(before, 0.05 - 0.1 * Math.min(0, before)); if (after > most) for (let i = 0; i < 14; i++) old[i].y += (after - most) * h; }
        for (let i = 0; i < 14; i++) { u.copy(p[i]).sub(old[i]); const l = u.length() / h; if (l > 9) old[i].copy(p[i]).addScaledVector(u, -9 / l); }
      }
    },
    slow() { let e = 0; for (let i = 0; i < 14; i++) if (on[i]) e = Math.max(e, p[i].distanceTo(old[i]) / B.dt); return e; },
    // Puts the statue's joints where the points are.
    pose() {
      const root = f.root; root.updateWorldMatrix(true, false); root.getWorldQuaternion(Q).invert(); mid(R, L, m); x.copy(p[L]).sub(p[R]); u.copy(x); frame(u, w.copy(p[S]).sub(m), H); all.hips.quaternion.copy(Q).multiply(H); all.hips.position.copy(root.worldToLocal(m));
      if (all.skirt && !gown) all.skirt.quaternion.identity(); mid(SH, SL, m); u.copy(p[SL]).sub(p[SH]); frame(u, w.copy(m).sub(p[S]), C); T.copy(H).invert().multiply(C); all.chest.quaternion.copy(T); all.chest.position.set(...J0.chest.slice(1, 4));
      if (on[HD]) { frame(u.copy(p[SL]).sub(p[SH]), w.copy(p[HD]).sub(m).addScaledVector(g.set(0, 1, 0).applyQuaternion(C), 0.02 * k), A); all.head.quaternion.copy(T.copy(C).invert().multiply(A)); all.head.position.set(...J0.head.slice(1, 4)); }
      const limb = (o1, o2, a, b, e, base) => { if (!on[b]) return; Q.copy(base).invert(); u.copy(p[b]).sub(p[a]).normalize().applyQuaternion(Q); all[o1].quaternion.setFromUnitVectors(down, u); all[o1].position.set(...J0[o1].slice(1, 4)); if (!on[e]) return; A.copy(base).multiply(all[o1].quaternion).invert(); u.copy(p[e]).sub(p[b]).normalize().applyQuaternion(A); all[o2].quaternion.setFromUnitVectors(down, u); all[o2].position.set(...J0[o2].slice(1, 4)); };
      limb('armR', 'foreR', SH, ER, HR, C); limb('armL', 'foreL', SL, EL, HL, C); if (!gown) { limb('thighR', 'shinR', R, KR, FR, H); limb('thighL', 'shinL', L, KL, FL, H); }
    },
  };
  return B;
}
export const PARTS_OF = { hips: [R, L], chest: [SH, SL, S], neck: [SH, SL], head: [HD], hand: [HR], feet: [FR, FL] };
