// The limbless sets kill with what they are. Every red eye has its own ray, every glazed face its own power, and each kind of victim ends in its own way.
import * as THREE from 'three';
import { fallHalf } from './moves.js';
import { HUE, strand, stream } from './energy.js';

const clock = { value: 0 }, tube = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), mats = {};
// A ray: white hot inside, a glowing skin outside, and knots of light that race along it.
const light = (name, hue) => (mats[name] ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, uniforms: { t: clock, hue: { value: new THREE.Color(...hue) } },
  vertexShader: 'varying vec3 n,e; varying float z; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize((modelViewMatrix*vec4(position.xy/vec2(dot(modelMatrix[0].xyz,modelMatrix[0].xyz)),0.,0.)).xyz); e=normalize(-p.xyz); z=length(modelMatrix[2].xyz)*position.z; gl_Position=projectionMatrix*p; }',
  fragmentShader: 'varying vec3 n,e; varying float z; uniform float t; uniform vec3 hue; void main(){ float f=abs(dot(normalize(n),normalize(e))), run=.78+.16*sin(z*17.3-t*61.+2.*sin(z*5.1-t*23.))+.13*sin(z*41.7-t*117.+3.*sin(z*9.7+t*31.))+.08*sin(t*173.); float skin=pow(f,2.6)*run, heart=smoothstep(.84,.985,f); gl_FragColor=vec4(hue*skin*1.05+vec3(1.,.80,.62)*heart*1.25*run,min(.9,skin*.85+heart)); }' }));
const RED = ['red', [3.2, 0.16, 0.05]], GOLD = ['gold', [3.4, 1.15, 0.12]], PALE = ['pale', [0.35, 0.95, 1.1]];
function ray(T, [name, hue] = RED) {
  const m = T.prop(tube, undefined, light(name, hue)); m.castShadow = false; m.visible = false; m.frustumCulled = false;
  let skin = null; const X = new THREE.Vector3(), Y = new THREE.Vector3(), W = new THREE.Vector3(); // a strong ray is wrapped in crackling light
  const wrap = (p, q, w) => { if (T.s.skipped || w < 0.016) { skin?.off(); return; } skin ||= strand(T, HUE[name === 'pale' ? 'blue' : name], 48); W.subVectors(q, p); const L = W.length(), t = T.s.t; X.crossVectors(W, T.UP); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Y.crossVectors(X, W).normalize(); skin.set((u, o) => { const a = u * L * 9 - t * 31, k = w * (1.25 + 0.7 * Math.sin(u * L * 13 + t * 47)) * Math.min(1, u * 12); o.lerpVectors(p, q, u).addScaledVector(X, k * Math.cos(a)).addScaledVector(Y, k * Math.sin(a)); }, w * 0.8, 0.5); };
  return { m, set(p, q, w) { wrap(p, q, w); m.visible = w > 0.0005 && p.distanceTo(q) > 0.01; if (!m.visible) return; m.position.copy(p); m.lookAt(q); m.scale.set(w, w, p.distanceTo(q)); }, off() { m.visible = false; skin?.off(); } };
}
const eyeOf = (T) => () => T.where(T.a.eye.ball, 0, 0, T.a.eye.r * 1.06); // the pupil
// The statue never turns. What its eye cannot see it reaches by way of a point of light that hangs in front of it: there the ray turns round.
function aim(T, goal) {
  const E = T.a.eye, at = eyeOf(T); T.a.all.eye.updateWorldMatrix(true, false); const p = T.a.all.eye.worldToLocal(goal().clone()), side = Math.atan2(p.x, p.z), up = Math.atan2(p.y, Math.hypot(p.x, p.z)); let hub = null, lead = null;
  if (Math.abs(side) > 0.85 || up > 0.75 || up < -0.75) { const f = T.vec(Math.sin(T.a.yaw), 0, Math.cos(T.a.yaw)); hub = T.where(T.a.all.eye).addScaledVector(f, 0.95).addScaledVector(T.UP, 0.62).add(T.vec(f.z, 0, -f.x).multiplyScalar(0.42 * (Math.sign(p.x) || 1))); lead = ray(T); T.s.each(() => { if (!T.s.skipped && (E.glow > 0.3 || lead.m.visible)) T.blood.magic(hub, 2, 0.12, 1, { size: 0.015 + 0.03 * E.glow, life: 0.2 }); }); }
  E.goal = hub || goal;
  return { hub, from: () => (hub ? hub.clone() : at()), look(g) { if (!hub) E.goal = g; }, lead(w) { lead?.set(at(), hub, w); }, off() { lead?.off(); } };
}
// The lids fly open and the camera follows the ray.
const loose = (T) => { T.a.eye.wide = 1.25; T.a.eye.squeeze = 0.12; T.follow(); };
const sparks = (T, p, k = 1) => { if (T.s.skipped) return; T.blood.magic(p, Math.ceil(3 * k), 0.9, 1, { size: 0.02, life: 0.3 }); if (Math.random() < 0.3 * k) T.blood.smoke(p, T.UP, 1, 0.5, 0.07); };
const flash = (T, p, k, color = 0xff3018) => { if (T.s.skipped) return; T.world.flash.color.set(color); T.world.flash.position.copy(p); T.world.flash.intensity = k; };
const burn = (T, k = 1) => { if (!T.s.skipped) for (let i = 0; i < 5 * k; i++) { const p = T.mid().add(T.vec(T.rnd(0.13), T.rnd(0.35), T.rnd(0.13))); T.blood.magic(p, 1, 0.3, 1, { size: 0.03, life: 0.5 }); if (i % 2) T.blood.smoke(p, T.UP, 1, 0.7, 0.09); } };
// The pupil closes to a point, light runs together in the eye and the statue shivers with it.
async function charge(T, sec, k = 1) {
  const { s, a, sound } = T, E = a.eye, at = eyeOf(T); sound.charge(sec, k); E.squeeze = 0.07; const g0 = E.glow;
  await s.over(sec, (q) => { E.wide = q < 0.25 ? 1.15 : 0.2 + 0.1 * Math.sin(q * 60); /* it sees its victim, and narrows */ E.glow = g0 + (k - g0) * q * q; flash(T, at(), 3 * k * q); s.shake = 0.006 * k * q; if (!s.skipped) T.blood.magic(at(), 2, 0, 1, { gather: 0.42 * k, life: 0.3, size: 0.012 }); });
}
const rest = async (T) => { const E = T.a.eye; T.world.flash.intensity = 0; E.squeeze = undefined; E.wide = 0.28; T.s.over(0.5, (k) => { E.glow = 0.5 * (1 - k); }); await T.s.over(0.45); if (T.world.cinema) { E.goal = T.world.camera.position; E.wide = 0.5; await T.s.over(0.55); } }; // well pleased, and then a look at you
const tick = (T, dt) => { clock.value += dt; };

// ---- How each kind of victim ends --------------------------------------------------------------
const END = {
  // A pawn burns to nothing but stones and ash.
  async p(T) { const { s, v, d, sound, UP } = T; const y = v.root.position.y; T.pose(v, 'reel', 0.4); sound.flame(0.8); await s.over(0.6, (k) => { burn(T, 1); v.root.rotation.z = 0.04 * Math.sin(k * 60); v.root.position.y = y; }); T.hit(0.7, 0.25); T.flashAt(T.mid(), 0xff7a30, 6, 0.5); T.shatter(0.75, d, 1); await s.over(0.9); void UP; },
  // Horse and rider are parted at the waist.
  async n(T) { const { s, a, v, d, UP } = T; const c = T.mid(); T.hit(1.1, 0.5); T.gush(c, UP, 1); const h = T.slice(UP.clone().addScaledVector(T.side, 0.35).normalize(), c); if (!h) return T.collapse(); T.launch(h[0], T.side.clone().multiplyScalar(0.75).addScaledVector(UP, 1).addScaledVector(d, 0.4), T.vec(d.x * 3, 1, d.z * 3), 0.14, c.clone()); await fallHalf(T, h[1], c); void a; },
  // A bishop is split from the crown down, and both halves fall open.
  async b(T) { const { s, v, d, sound, UP } = T, c = T.mid(), foot = v.group.position.clone().setY(v.height); T.hit(1.1, 0.7); T.gush(T.headAt(), UP, 1); const h = T.slice(T.side, c); if (!h) return T.collapse(); sound.tear(); const o = foot.clone().addScaledVector(T.side, 0.05), u = foot.clone().addScaledVector(T.side, -0.05), ax = d.clone().negate(); T.topple(h[0], o, ax, -1.45, 0.75); await s.over(0.12); await T.topple(h[1], u, ax, 1.45, 0.8); await s.over(0.3); },
  // The rook goes up like a powder tower.
  async r(T) { const { s, d, sound, UP } = T; let n = 0; await s.over(0.7, (k) => { s.shake = 0.02 * k; if (k * 6 > n) { n++; sound.crack(0.7); if (!s.skipped) { T.blood.chips(T.mid().add(T.vec(T.rnd(0.2), T.rnd(0.4), T.rnd(0.2))), 26, 1.4, T.v.color === 'w'); burn(T, 1); } } }); sound.boom(1.1); T.flashAt(T.mid(), 0xff9040, 14, 0.8); T.hit(1.5, 0.6); T.shatter(1.7, d, 1.8); await s.over(1.3); void UP; },
  // The queen loses her head; the body stands a moment, then goes down.
  async q(T) { const { s, d, UP } = T; T.hit(1, 0.6); T.gush(T.neckAt(), UP, 1.2); T.behead(UP.clone().multiplyScalar(2.1).addScaledVector(T.side, 0.55).addScaledVector(d, 0.3)); await s.over(0.55); await T.collapse(1.1); await s.over(0.2); },
  // The king is made to kneel first. Then his head bursts.
  async k(T) { const { s, v, sound, UP, d } = T; T.pose(v, 'knees', 0.7); s.over(0.7, (k) => { v.root.position.y = v.height * (1 - T.smooth(k)); }); await s.over(0.7); sound.thud(1); await s.over(0.45, (k) => { v.all.head.rotation.z = 0.08 * Math.sin(k * 70); s.shake = 0.008; }); const p = T.headAt(); T.hit(1.3, 0.7); T.flashAt(p, 0xff5030, 7, 0.4); T.gush(p, UP, 1.6); T.gush(p, T.side, 0.8); if (!s.skipped) T.blood.chips(p, 110, 2.2, v.color === 'w'); T.behead(UP.clone().multiplyScalar(2.6).addScaledVector(d, 0.7)); await s.over(0.5); await T.collapse(1, true); },
};
const each = (name, play) => Object.fromEntries('pnbrqk'.split('').map((v) => [v, { name, async play(T) { const stop = T.each((dt) => tick(T, dt)); await play(T); if (!T.done) await END[v](T); if (T.a.eye) await rest(T); else { T.pose(T.a, 'guard', 0.5); await T.s.over(0.5); } stop(); } }]));

// ---- The red eyes --------------------------------------------------------------------------------
// Pawn: three thin needles of light, one after another.
const needles = each('Three needles', async (T) => {
  const { s, v, sound, d, UP } = T, r = ray(T), h = T.tower ? 0.34 : 0.1, A = aim(T, () => T.where(v.all.chest, 0, h, 0.02)); await charge(T, 0.6, 0.6);
  for (const [i, [j, x, y]] of [['chest', -0.05, h - 0.05], ['chest', 0.05, h + 0.05], ['chest', 0, h]].entries()) {
    const spot = () => T.where(v.all[j], x, y, 0.02); A.look(spot); if (i) await charge(T, 0.22, 0.7); sound.laser(0.16, 1.5); loose(T); const q = spot(), far = q.clone().sub(A.from()).normalize().multiplyScalar(2.2).add(q); if (far.y < 0.02) far.lerp(q, (0.02 - far.y) / Math.max(0.01, q.y - far.y)); T.hit(0.5, 0.12); T.wound(v, 'chest', x, y, 0.05, 0.04); T.gush(q.clone().addScaledVector(d, 0.1), d.clone().addScaledVector(UP, 0.2), 0.35); T.jet(v, 'chest', x, y, 0.08, 1, 0.8); T.pose(v, 'reel', 0.2, T.soft); if (!i) T.drop();
    await s.over(0.2, (k) => { r.set(A.from(), far, 0.02 * (1 - k) ** 1.5); A.lead(0.02 * (1 - k) ** 1.5); flash(T, q, 6 * (1 - k)); sparks(T, q, 1.4 * (1 - k)); }); r.off(); A.off();
  }
});
// Knight: the ray flies as the knight moves: up and along, then round the corner and down. Whoever it kills is far away.
const bent = each('The ray that turns the corner', async (T) => {
  const { s, a, v, sound, d } = T, r1 = ray(T), r2 = ray(T), A = a.group.position, V = v.group.position, dx = V.x - A.x, dz = V.z - A.z, far = Math.abs(dx) > Math.abs(dz), corner = T.vec(far ? V.x : A.x, 1.95, far ? A.z : V.z); if (Math.hypot(dx, dz) < 1.6) corner.copy(A).addScaledVector(T.side, 0.8).setY(1.95);
  s.wide = 1.35; s.lift = 0.25; const W = aim(T, () => corner), at = W.from; await charge(T, 0.85, 0.9);
  sound.laser(1.2, 1); loose(T); await s.over(0.16, (k) => { W.lead(0.024); r1.set(at(), at().lerp(corner, k), 0.024); flash(T, at(), 5); }); sound.ping(); if (!s.skipped) T.blood.magic(corner, 40, 1.3, 1, { size: 0.03, life: 0.5 });
  const goal = () => T.mid(); await s.over(0.14, (k) => { r1.set(at(), corner, 0.024); r2.set(corner, corner.clone().lerp(goal(), k), 0.024); flash(T, corner, 7); });
  T.hit(0.8, 0.3); T.drop(); T.pose(v, 'reel', 0.4, T.soft); await s.over(0.8, (k) => { const w = 0.026 + 0.006 * Math.sin(k * 90), q = goal().addScaledVector(T.side, 0.16 * Math.sin(k * 7)).setY(goal().y + 0.22 - 0.4 * k); r1.set(at(), corner, w); r2.set(corner, q, w); sparks(T, q, 1.5); sparks(T, corner, 0.5); flash(T, q, 5); s.shake = 0.012; if (Math.random() < 0.25) T.gush(q, d, 0.12); });
  s.over(0.12, (k) => { r1.set(at(), corner, 0.026 * (1 - k)); r2.set(corner, goal(), 0.026 * (1 - k)); W.lead(0.026 * (1 - k)); });
});
// Bishop: the ray splits on two points of light and crosses itself in the body, along both diagonals.
const crossed = each('The crossed rays', async (T) => {
  const { s, v, sound, side, UP, d } = T, R = [ray(T), ray(T), ray(T), ray(T)], W = aim(T, () => T.headAt()), at = W.from; const P = [1, -1].map((x) => T.mid().addScaledVector(side, 0.72 * x).addScaledVector(d, -0.25).setY(1.5));
  let on = 0; const mirrors = s.each(() => { if (!s.skipped) for (const p of P) T.blood.magic(p, 2, 0.1, 1, { size: 0.03 + 0.04 * on, life: 0.18 }); }); await charge(T, 0.9, 0.85); on = 1; sound.laser(1.3, 0.8); loose(T); W.lead(0.024);
  await s.over(0.14, (k) => { P.forEach((p, i) => R[i].set(at(), at().lerp(p, k), 0.017)); flash(T, at(), 5); }); sound.ping(); T.hit(0.7, 0.25); T.drop(); T.pose(v, 'reel', 0.5, T.soft); const top = T.mid().y + 0.36, low = top - 0.62;
  await s.over(0.95, (k) => { P.forEach((p, i) => { const x = i ? 1 : -1, q = T.mid().addScaledVector(side, x * 0.24 * (2 * k - 1)).setY(top + (low - top) * k); R[i].set(at(), p, 0.017); R[2 + i].set(p, q, 0.02); sparks(T, q, 1.1); if (Math.random() < 0.12) T.gush(q, UP, 0.12); }); flash(T, T.mid(), 6); s.shake = 0.012; });
  mirrors(); W.off(); R.forEach((r) => r.off());
});
// Rook: one straight ray as thick as an arm. Nothing stands in its way.
const great = each('The great ray', async (T) => {
  const { s, a, v, sound, d, UP } = T, r = ray(T), halo = ray(T, GOLD), W = aim(T, () => T.mid()), at = W.from; s.wide = 1.35; s.lift = 0.15; let n = 0;
  const lift = s.each(() => { if (!s.skipped && (n += 1) % 5 === 0) { const q = a.group.position.clone().add(T.vec(T.rnd(0.6), 0.03, T.rnd(0.6))); T.blood.dust(q, 1, 0.8, 0.09); T.blood.chips(q, 2, 1.2, a.color === 'w'); } }); await charge(T, 1.35, 1.25); sound.boom(0.8); sound.laser(1.5, 0.45); loose(T); await s.over(0.05); T.hit(1.2, 0.2); T.drop(); T.pose(v, 'reel', 0.3, T.soft);
  const p0 = v.root.position.clone(), back = d.clone().applyAxisAngle(UP, -v.yaw), end = () => { const p = at(), q = T.mid(), w = q.sub(p).normalize(); return p.clone().addScaledVector(w, Math.min(7, w.y < -0.01 ? (p.y - 0.02) / -w.y : 7)); };
  await s.over(1.15, (k) => { const w = 0.085 * Math.min(1, k * 9) * Math.min(1, (1 - k) * 6) * (1 + 0.08 * Math.sin(k * 160)), e = end(); r.set(at(), e, w); W.lead(w); halo.set(at(), e, w * 0.45); v.root.position.copy(p0).addScaledVector(back, 0.34 * k); flash(T, T.mid(), 13); s.shake = 0.03; sparks(T, T.mid(), 3); sparks(T, e, 2); burn(T, 0.6); if (Math.random() < 0.35) T.gush(T.mid().addScaledVector(d, 0.15), d, 0.25); });
  r.off(); halo.off(); W.off(); lift();
});
// Queen: a crown of eight rays, one for each way she may go, that bend in the air and close on one point.
const crown = each('The crown of eight rays', async (T) => {
  const { s, v, sound, UP, vec } = T, W = aim(T, () => T.headAt()), at = W.from, N = 8, up = Array.from({ length: N }, () => ray(T)), down = Array.from({ length: N }, () => ray(T)), top = v.type === 'r' ? 2.5 : 2.1; s.wide = 1.25; s.lift = 0.35; await charge(T, 0.9, 1); loose(T);
  const P = Array.from({ length: N }, (_, i) => { const w = (i / N) * Math.PI * 2; return v.group.position.clone().add(vec(Math.cos(w) * 0.95, top, Math.sin(w) * 0.95)); }), on = Array(N).fill(0); let spin = 0, w = 1; const ring = P.map((p) => p.clone());
  const draw = s.each((dt) => { spin += dt * 0.9; if (on.some(Boolean)) W.lead(0.024 * w); P.forEach((p, i) => { const an = (i / N) * Math.PI * 2 + spin; ring[i].set(v.group.position.x + Math.cos(an) * 0.95, top, v.group.position.z + Math.sin(an) * 0.95); if (!on[i]) return; const c = T.mid(); up[i].set(at(), at().lerp(ring[i], Math.min(1, on[i] * 2)), 0.009 * w); if (on[i] > 0.5) { const q = ring[i].clone().lerp(c, Math.min(1, on[i] * 2 - 1)); down[i].set(ring[i], q, 0.015 * w); sparks(T, q, 0.35); } sparks(T, ring[i], 0.2); }); flash(T, T.mid(), 5 + 4 * Math.random()); });
  for (let i = 0; i < N; i++) { const j = (i * 3) % N; sound.laser(0.3, 1.1 + 0.08 * i); s.over(0.24, (k) => { on[j] = k; }); await s.over(0.085); } await s.over(0.16); T.hit(0.8, 0.3); T.drop(); T.pose(v, 'flinch', 0.4); sound.laser(1.2, 0.7);
  const y = v.root.position.y; await s.over(1.1, (k) => { v.root.position.y = y + 0.42 * T.smooth(k); v.root.rotation.y += 0.02; s.shake = 0.012; burn(T, 0.5); if (Math.random() < 0.2) T.gush(T.mid(), vec(T.rnd(1), 0.6, T.rnd(1)), 0.14); });
  await s.over(0.16, (k) => { w = 1 + 2.5 * k; }); draw(); W.off(); [...up, ...down].forEach((r) => r.off()); for (const n of ['armR', 'armL']) if (v.parts[n]) { sound.tear(); T.gush(T.where(v.all[n]), UP, 0.5); T.tear(v, n, T.kick(1.2, 2)); } s.over(0.22, (k) => { v.root.position.y = y + 0.42 * (1 - k * k); }).then(() => sound.thud(1)); await s.over(0.24);
});
// King: the eye closes. When it opens, judgement comes down from the sky.
const judged = each('Judgement', async (T) => {
  const { s, a, v, sound, UP, vec, world } = T, E = a.eye, V = v.group.position, r = ray(T), halo = ray(T, GOLD), thin = ray(T); s.wide = 1.3; s.lift = 0.3; const W = aim(T, () => T.headAt()); E.close = 1; sound.creak(); await s.over(0.7); E.close = 0; E.wide = 1.25; await charge(T, 0.8, 1.1); loose(T);
  sound.laser(0.5, 1.2); await s.over(0.35, (k) => { const an = k * Math.PI * 2, q = vec(V.x + Math.cos(an) * 0.55, 0.03, V.z + Math.sin(an) * 0.55); thin.set(W.from(), q, 0.012); W.lead(0.012); sparks(T, q, 1.6); flash(T, q, 4); }); thin.off(); W.off(); T.ripple(V.x, V.z, 1.5, 1); T.pose(v, 'flinch', 0.3); await s.over(0.4);
  const M = T.mid(), sky = vec(M.x, 11, M.z), base = vec(M.x, 0.02, M.z); sound.boom(1); sound.laser(1.7, 0.35); T.hit(1.2, 0.3); T.drop(); await s.over(0.1, (k) => { r.set(sky, sky.clone().lerp(base, k), 0.12); });
  await s.over(1.25, (k) => { const w = 0.2 * Math.min(1, (1 - k) * 5) * (1 + 0.06 * Math.sin(k * 170)); r.set(sky, base, w * 0.62); halo.set(sky, base, w * 1.35); flash(T, vec(V.x, 1, V.z), 15); s.shake = 0.028; burn(T, 1.4); if (!s.skipped) { const an = Math.random() * 6.28; T.blood.dust(vec(V.x + Math.cos(an) * 0.4, 0.05, V.z + Math.sin(an) * 0.4), 1, 1, 0.1); } if (Math.random() < 0.2) T.gush(T.mid(), UP, 0.2); });
  r.off(); halo.off(); void world;
});

// ---- The glazed faces -----------------------------------------------------------------------------
const mouth = (T) => T.where(T.a.all.head, 0, T.a.type === 'p' ? 0.0735 : 0.027, 0.1), jaw = (deg, more) => ({ ...more, crest: [-deg, 0, 0] });
// Pawn: hops over, opens far too wide and bites.
const bite = each('The bite', async (T) => {
  const { s, a, v, sound, d, UP } = T; T.done = v.type !== 'k'; for (const m of [0.1, 0.2]) { sound.land(0.4); await T.stride(m, 0.2, { hop: 0.12 }); } T.pose(a, jaw(58, { hips: [-16, 0, 0] }), 0.4); sound.creak(); await s.over(0.45);
  const up = T.headAt().y - mouth(T).y, m0 = a.gone, to = T.gap - 0.2; sound.roar(0.5); await s.over(0.3, (k) => T.place(m0 + (to - m0) * k, up * T.smooth(k) + 0.25 * Math.sin(Math.PI * k)));
  T.pose(a, jaw(4, { hips: [10, 0, 0] }), 0.08); await s.over(0.06); T.hit(1.1, 0.6); sound.tear(); const neck = T.neckAt(); T.gush(neck, UP, 1.2); T.drop(); const l = T.behead(UP.clone()); if (l) l.held = true;
  const hold = l ? s.each(() => l.o.position.copy(mouth(T)).addScaledVector(UP, -0.05)) : () => {}; for (let i = 0; i < 2; i++) { T.pose(a, jaw(6, { hips: [4, 0, 22 * (i ? -1 : 1)] }), 0.12); sound.gore(); T.gush(mouth(T), T.side.clone().multiplyScalar(i ? -1 : 1).addScaledVector(UP, 0.3), 0.4); await s.over(0.14); }
  const fall = T.collapse(); s.over(0.4, (k) => T.place(to + (0.2 - to) * k, up * (1 - T.smooth(k)))).then(() => { sound.thud(0.8); }); await s.over(0.45); for (let i = 0; i < 3; i++) { T.pose(a, jaw(26), 0.13); await s.over(0.15); T.pose(a, jaw(0), 0.08); sound.crack(0.5); T.gush(mouth(T), d.clone().addScaledVector(UP, -0.2), 0.2); await s.over(0.12); } await fall;
  T.pose(a, jaw(46, { hips: [14, 0, 0] }), 0.16); sound.whoosh(); hold(); if (l) { l.held = false; l.v.copy(d).multiplyScalar(1.2).addScaledVector(UP, 0.9).addScaledVector(T.side, 0.7); } T.gush(mouth(T), d, 0.5); await s.over(0.4); T.pose(a, jaw(0), 0.3);
});
// Knight: leaps as high as a house and comes down on top.
const slam = each('The falling horse', async (T) => {
  const { s, a, v, sound, d, UP } = T; T.done = true; s.wide = 1.3; s.lift = 0.3; for (const [m, h] of [[0.12, 0.18], [0.2, 0.34]]) { T.pose(a, 'wind', 0.14); await T.stride(m, 0.34, { hop: h }); sound.land(0.6 + h); s.shake = 0.02; if (!s.skipped) T.blood.dust(a.group.position.clone().setY(0.06), 6, 0.8, 0.12); }
  T.pose(a, 'hit', 0.22); await s.over(0.22, (k) => { a.root.scale.y = a.root.scale.x * (1 - 0.16 * T.smooth(k)); }); a.root.scale.y = a.root.scale.x; sound.whoosh(); const m0 = a.gone, H = T.tower || T.yaali ? 1.9 : 1.5, sq = v.root.scale.x; T.pose(a, 'wind', 0.3); T.pose(v, 'flinch', 0.3); await s.over(0.55, (k) => T.place(m0 + (T.gap - m0) * k, H * T.soft(k))); await s.over(0.12); T.pose(a, 'rest', 0.15);
  let flat = 0; await s.over(0.2, (k) => { const y = H + (0.12 - H) * k * k; T.place(T.gap, y); const top = (T.tower || T.yaali ? 1.35 : 1.05); flat = Math.min(1, Math.max(0.12, y / top)); v.root.scale.set(sq * (1 + 0.55 * (1 - flat)), sq * flat, sq * (1 + 0.55 * (1 - flat))); });
  T.hit(1.7, 0.5); sound.boom(0.7); T.drop(); const c = v.group.position.clone().setY(0.15); if (!s.skipped) { T.blood.dust(c, 26, 1.6, 0.16); T.blood.chips(c, 160, 2.2, v.color === 'w'); for (let i = 0; i < 8; i++) { const w = i * 0.785; T.gush(c, T.vec(Math.cos(w), 0.35, Math.sin(w)), 0.35); T.blood.pool(c.x + Math.cos(w) * 0.35, c.z + Math.sin(w) * 0.35, 0.2, 0.7); } } T.ripple(c.x, c.z, 2.4, 1);
  await s.over(0.55); for (let i = 0; i < 2; i++) { await s.over(0.3, (k) => T.place(T.gap, 0.12 + 0.3 * Math.sin(Math.PI * k))); T.hit(0.8, 0.1); T.gush(c, UP, 0.5); }
  s.over(0.5, (k) => T.place(T.gap + (0.1 - T.gap) * k, 0.12 * (1 - k) + 0.55 * Math.sin(Math.PI * k))); await s.over(0.12); v.root.scale.setScalar(sq * 0.8); T.shatter(0.75, d, 0.8); await s.over(0.6); sound.land(0.8); await s.over(0.5);
});
// Bishop: draws the soul out through the mouth and swallows it. What is left is only stone.
const soul = each('The soul is drawn out', async (T) => {
  const { s, a, v, sound, UP } = T; s.lift = 0.2; s.wide = 1.12; T.pose(a, jaw(30, { hips: [-8, 0, 0] }), 0.7); sound.breath(2.4); let t = 0, on = 0; const air = stream(T, HUE.soul, 4, 0.06), pull = s.each((dt) => { t += dt; if (s.skipped) return; const p = mouth(T), q = T.headAt(), w = p.clone().sub(q); air.set(q, p, 0.75 * on, 0.13, 0, on); for (let i = 0; i < 2; i++) T.blood.magic(q.clone().addScaledVector(w, Math.random() * on).add(T.vec(T.rnd(0.05), T.rnd(0.07) + 0.12 * Math.sin(on * 3), T.rnd(0.05))), 1, 0.12, 0, { size: 0.03, life: 0.4 }); flash(T, p, 1.5 + 2 * on, 0x60ffd0); }); T.pose(v, 'reel', 0.8); await s.over(0.8, (k) => { on = k; });
  T.drop(); const g = T.ghost(v), y = v.root.position.y; const from = g.position.clone(), goal = new THREE.Vector3(), c = T.mid(); T.pose(v, 'flinch', 0.4); await s.over(0.9, (k) => { g.position.copy(from).addScaledVector(UP, 0.42 * T.smooth(k)).addScaledVector(T.side, 0.05 * Math.sin(k * 14)); g.fade(0.9 * Math.min(1, k * 3)); v.root.rotation.z = 0.03 * Math.sin(k * 50); v.root.position.y = y; });
  const p1 = g.position.clone(); T.pose(a, jaw(52, { hips: [6, 0, 0] }), 0.5); sound.scream(0.9, 0.5); await s.over(0.75, (k) => { const e = k * k, m = mouth(T); g.scale.setScalar(1 - 0.94 * e); goal.copy(m).addScaledVector(c, -(1 - 0.94 * e)); g.position.lerpVectors(p1, goal, e).addScaledVector(UP, 0.12 * Math.sin(Math.PI * k)); g.stretch(k); }); g.end(); pull(); air.off(); T.pose(a, jaw(0, { hips: [-6, 0, 0] }), 0.12); sound.gulp(); T.flashAt(mouth(T), 0x60ffd0, 5, 0.6); T.world.flash.intensity = 0; await s.over(0.45);
});
// Queen: a scream that breaks stone.
const shriek = each('The scream', async (T) => {
  const { s, a, v, sound, d, UP } = T; s.wide = 1.15; T.pose(a, jaw(8, { hips: [-14, 0, 0] }), 0.6); sound.breath(0.6); await s.over(0.65); T.pose(a, jaw(48, { hips: [12, 0, 0] }), 0.16); sound.scream(1.9, 1); T.pose(v, 'reel', 0.5); T.drop(); let n = 0, c = 0; const rings = []; T.each((dt) => { for (const r of rings) r.go(dt); });
  await s.over(1.7, (k) => { s.shake = 0.012 + 0.02 * k; if (k * 15 > n && !s.skipped) { n++; rings.push(T.wave(mouth(T), T.headAt().sub(mouth(T)).normalize())); } v.root.rotation.z = 0.03 * k * Math.sin(k * 190); if (k * 7 > c) { c++; sound.crack(0.4 + 0.08 * c); if (!s.skipped) { const p = T.mid().add(T.vec(T.rnd(0.1), T.rnd(0.3), T.rnd(0.1))); T.blood.chips(p, 18 + 6 * c, 1.5, v.color === 'w'); T.gush(p, d.clone().addScaledVector(UP, 0.3), 0.08 * c); } } });
  T.pose(a, jaw(0), 0.25);
});
// King: draws one long breath, and roars. The storm takes the victim to pieces.
const roar = each('The roar', async (T) => {
  const { s, a, v, sound, d, UP } = T; T.done = true; s.wide = 1.35; s.lift = 0.15; T.pose(a, jaw(22, { hips: [-18, 0, 0] }), 0.9); sound.breath(1.2); const p0 = v.root.position.clone(), back = d.clone().applyAxisAngle(UP, -v.yaw); T.pose(v, 'flinch', 0.4);
  await s.over(1.15, (k) => { v.root.position.copy(p0).addScaledVector(back, -0.16 * T.smooth(k)); if (!s.skipped) if (Math.random() < 0.5) { const q = T.mid().add(T.vec(T.rnd(0.5), T.rnd(0.6), T.rnd(0.5))), w = mouth(T).sub(q); T.blood.smoke(q, w.normalize(), 1, 1.6, 0.05); } }); T.pose(a, jaw(56, { hips: [16, 0, 0] }), 0.14); sound.roar(2); sound.boom(0.8); T.hit(0.9, 0.2); T.drop(); T.pose(v, 'reel', 0.3, T.soft); const rings = []; T.each((dt) => { for (const r of rings) r.go(dt); });
  const parts = Object.keys(v.parts).filter((n) => !['chest', 'hips', 'mount', 'wpn', 'wpnL'].includes(n)).reverse(), many = parts.length || 1; let n = 0, w = 0; await s.over(1.5, (k) => { s.shake = 0.035 * (1 - 0.5 * k); v.root.position.copy(p0).addScaledVector(back, -0.16 + 0.42 * k); if (s.skipped) return; const m = mouth(T); if (k * 13 > w) { w++; rings.push(T.wave(m, d, 1.5)); } if (Math.random() < 0.4) T.blood.dust(m.clone().addScaledVector(d, 0.3 + Math.random()), 1, 2.4, 0.09); const due = Math.floor((k - 0.15) / 0.8 * many); while (n < due && n < many) { const j = parts[n++], o = v.all[j]; if (!o || o.userData.loose) continue; T.gush(T.where(o), d, 0.3); sound.crack(0.5); if (j === 'head') T.behead(d.clone().multiplyScalar(2.6).addScaledVector(UP, 1.6)); else T.tear(v, j, d.clone().multiplyScalar(2 + Math.random()).add(T.vec(T.rnd(0.7), 0.8 + Math.random(), T.rnd(0.7)))); } });
  T.pose(a, jaw(0), 0.3); T.hit(1.1, 0.3); T.shatter(1.1, d, 1); await s.over(1);
});
// Rook: lifts its lid, sucks the victim in, chews with its battlements and spits out the bones.
const swallow = each('Swallowed whole', async (T) => {
  const { s, a, v, sound, d, UP } = T; T.done = true; s.wide = 1.4; s.lift = 0.4; const lid = a.all.head, L0 = lid.position.y; let open = 0, tip = 0; const keep = s.each(() => { lid.position.y = L0 + 0.34 * open; lid.rotation.set(-0.5 * open, 0.12 * tip, 0); }), throat = () => T.where(a.all.chest, 0, L0 - 0.02, 0);
  sound.creak(); T.pose(a, { chest: [6, 0, 0] }, 0.6); await s.over(0.6, (k) => { open = T.soft(k); }); sound.breath(2); const sz = v.root.scale.x, p0 = v.root.position.clone(), y0 = v.root.rotation.y, inv = (p) => v.group.worldToLocal(p.clone()); T.drop(); T.pose(v, 'flinch', 0.4); s.over(0.5, (k) => { v.root.rotation.y = y0 + k * k * 1.6; v.root.position.y = p0.y + 0.1 * k; }); await s.over(0.5);
  const p1 = v.root.position.clone(), q = new THREE.Vector3(); await s.over(1.15, (k) => { const e = T.smooth(k), t = inv(throat()); q.lerpVectors(p1, t, e); q.y += 0.75 * Math.sin(Math.PI * Math.min(1, k * 1.05)); const w = 0.28 * Math.sin(Math.PI * k), an = k * 9; q.x += w * Math.cos(an) * 0.6; q.z += w * Math.sin(an) * 0.6; v.root.position.copy(q); v.root.rotation.set(2.6 * e, y0 + 1.6 + 7 * e, 0, 'YXZ'); v.root.scale.setScalar(sz * (1 - 0.8 * e)); s.shake = 0.01; if (!s.skipped) { const m = throat(), o = m.clone().add(T.vec(T.rnd(0.7), 0.3 + 0.5 * Math.random(), T.rnd(0.7))); T.blood.smoke(o, m.sub(o).normalize(), 1, 1.5, 0.07); } });
  v.root.visible = false; await s.over(0.09, (k) => { open = 1 - k; }); T.hit(1.3, 0.4); for (let i = 0; i < 4; i++) { await s.over(0.13, (k) => { open = 0.2 * Math.sin(Math.PI * k); }); tip = i % 2 ? 1 : -1; sound.crack(0.9); s.shake = 0.03; for (let j = 0; j < 4; j++) T.gush(throat(), T.vec(Math.cos(j * 1.57 + i), 0.3, Math.sin(j * 1.57 + i)), 0.3); await s.over(0.1); }
  sound.gulp(); await s.over(0.45); T.pose(a, { chest: [20, 0, 0] }, 0.25); await s.over(0.16, (k) => { open = k; }); sound.boom(0.5); v.root.visible = true; v.root.scale.setScalar(sz * 0.8); v.root.rotation.set(0, y0, 0); v.root.position.copy(inv(throat().addScaledVector(d, 0.3))); v.root.position.y -= 0.4; T.gush(throat(), d, 1.2); T.shatter(1, d, 1.1); if (s.skipped) v.root.position.copy(p0); await s.over(0.5); s.over(0.4, (k) => { open = 1 - k; }).then(() => { sound.land(0.5); }); T.pose(a, { chest: [0, 0, 0] }, 0.4); await s.over(0.6); keep(); void UP;
});
export const POWERS = { p: { eye: needles, voice: bite }, n: { eye: bent, voice: slam }, b: { eye: crossed, voice: soul }, r: { eye: great, voice: swallow }, q: { eye: crown, voice: shriek }, k: { eye: judged, voice: roar } };
export { ray, GOLD, PALE, tick, aim, charge, loose, flash, sparks, each, mouth, jaw };
