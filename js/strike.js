// The stage for a strike: two statues wake, one kills the other, the winner turns back to stone.
// What each piece actually does is written in moves.js; this file gives it bodies, ropes, wounds, camera and time.
import * as THREE from 'three';
import { TYPES, POSES, easeToPose, snapshot, isBeast, swims, tailed, still, formsOf, limbless, inTurn } from './rig.js';
import { createSwimming } from './swim.js';
import { buildFigure, warriorMaterial, wear, limbMesh, asSkin, sweep, LINKS, HEM } from './figures.js';
import { MOVES, POWERS } from './ways.js';
import { sample } from './energy.js';
import { remember, momentum, plant, unplant, beneath, soften, unsoften, lean } from './flow.js';
import { makeEye } from './eyes.js';
import { createRemains } from './remains.js';
import * as sound from './sound.js';
import { tumble, createBody, PARTS_OF } from './physics.js';

export const smooth = (t) => t * t * (3 - 2 * t), strong = (t) => t * t * t, soft = (t) => 1 - (1 - t) ** 3;
const UP = new THREE.Vector3(0, 1, 0), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (a) => (Math.random() - 0.5) * 2 * a;
const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function createStrikes(world, shapes) {
  const { scene, camera, blood } = world;
  const stage = new THREE.Group(); scene.add(stage);
  const remains = createRemains(world, shapes);
  let run = null, closeUp = true; const spare = [], last = {};

  // ---- Swimming in marble ----
  // Rings that run outwards where something breaks through the floor.
  const ringGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), rings = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(ringGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 }, a: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 v; uniform float k,a; void main(){ float d=length(v), w=sin((d-k)*34.)*smoothstep(.34,.0,abs(d-k*.86))*(1.-k)*smoothstep(1.,.85,d); float lit=w*(.55+.45*dot(normalize(v+1e-4),vec2(-.5,.86))); gl_FragColor=vec4(vec3(step(0.,lit))*vec3(.95,.93,.86),abs(lit)*a*.62); }' })); m.visible = false; m.renderOrder = 3; scene.add(m); return m; });
  let ringAt = 0; const now = [];
  function ripple(x, z, size = 1.3, a = 1) { const m = rings[ringAt++ % rings.length]; m.position.set(x, 0.012 + 0.0006 * (ringAt % 16), z); m.scale.setScalar(size); m.material.uniforms.a.value = a; m.material.uniforms.k.value = 0; m.visible = true; if (!now.includes(m)) now.push(m); }
  const rippling = (dt) => { for (let i = now.length; i--;) { const k = (now[i].material.uniforms.k.value += dt * 0.95); if (k >= 1) { now[i].visible = false; now.splice(i, 1); } } return now.length > 0; };
  const TAIL = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'fluke'], swimmer = createSwimming(blood, blood.sea);
  // A plain move of one of the sea folk: gives the time it takes, the steps and the end.
  function swim(mesh, to) {
    const f = wakeUp(mesh, mesh.userData.color), A = mesh.position.clone(), step = swimmer(f, A, to.clone(), { yA: f.height, yB: f.height, base: f.base });
    let over = false; const w = { sec: step.sec, step(k) { if (!over) { step(k); mesh.position.lerpVectors(A, to, k); } }, done() { if (over) return; over = true; stage.remove(f.group); sweep(); mesh.position.copy(to); mesh.visible = true; swimming.delete(w); } }; swimming.add(w); return w;
  }
  const swimming = new Set();
  // ---- The red eyes ----
  // They never walk. A line of fire runs down the closed eye and its stone until nothing is left, and up again on another square.
  function burnAcross(o, mat, eye, A, B, H, loud) {
    const u = mat.userData.own, seen = {}, once = (n, fn) => { if (!seen[n]) { seen[n] = 1; fn(); } }, p = vec(), spot = vec(), light = (at, y, k) => { if (!loud) return; world.flash.color.set(0xff3018); world.flash.position.copy(at).setY(y); world.flash.intensity = k; };
    const cut = (h) => { u.uCut.value.set(0, -1, 0, h); u.uBurn.value = 1; if (eye) eye.ball.visible = eye.g.getWorldPosition(p).y + eye.r * o.scale.x < h; }, embers = (at, h, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 0.1 + 0.2 * Math.random(); blood.magic(spot.set(at.x + Math.cos(a) * r, h, at.z + Math.sin(a) * r), 1, 0.22, 1, { size: 0.02, life: 0.45 }); } };
    const parts = []; o.traverse((m) => { if (m.isMesh && m.castShadow) parts.push(m); }); const shade = (on) => parts.forEach((m) => { m.castShadow = on; }); // what is burning away throws no whole shadow
    return (k) => {
      shade(k < 0.32 || k > 0.74); if (k >= 1) { u.uCut.value.set(0, 0, 0, 1); u.uBurn.value = 0; o.visible = true; o.position.copy(B); if (eye) { eye.ball.visible = true; eye.close = 0; } light(B, 0.8, 0); return; }
      if (eye) eye.close = k < 0.9 ? 1 : 0;
      if (k < 0.16) return; once('go', () => { sound.warp(); });
      if (k < 0.48) { const h = H * (1 - smooth((k - 0.16) / 0.32)); cut(h); embers(A, h, 4); light(A, h, 8); }
      else if (k < 0.58) { o.visible = false; const e = (k - 0.48) / 0.1; embers(spot.clone().lerpVectors(A, B, e), 0.05, 5); light(A.clone().lerp(B, e), 0.2, 5); }
      else { once('there', () => { o.position.copy(B); o.visible = true; sound.boom(loud ? 0.35 : 0.14); ripple(B.x, B.z, 1.5, 0.8); }); const h = H * smooth(Math.min(1, (k - 0.58) / 0.32)); cut(h + 0.001 + (h >= H ? 1 : 0)); if (h < H) embers(B, h, 4); light(B, h, 9 * (1 - k)); }
    };
  }
  const tallOf = (mesh) => { const g = mesh.userData.shape || mesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.max.y + 0.03; };
  function jump(mesh, to) {
    const A = mesh.position.clone(), B = to.clone(), step = burnAcross(mesh, mesh.material, mesh.userData.eye, A, B, tallOf(mesh), false);
    let over = false; const w = { sec: 1.15, step(k) { if (!over) step(k); }, done() { if (over) return; over = true; step(1); swimming.delete(w); } }; swimming.add(w); return w;
  }

  const waveGeo = new THREE.PlaneGeometry(2, 2), waveMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { a: { value: 0.7 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float a; void main(){ float d=length(v), w=smoothstep(.72,.86,d)*smoothstep(1.,.9,d); gl_FragColor=vec4(vec3(.9,.95,.96)*(.7+.3*v.y),w*a*.55); }' });
  function begin() {
    const s = { t: 0, jobs: [], loose: [], hooks: [], cuts: [], junk: new Set(), speed: 1, skipped: false, shake: 0, jets: [], ends: [], twins: [], entry: null, wide: 1, wideNow: 1, lift: 0, liftNow: 0 };
    // Runs fn from 0 to 1 over sec seconds of fight time.
    s.over = (sec, fn = () => {}) => (s.skipped ? (fn(1), Promise.resolve()) : new Promise((done) => s.jobs.push({ t: 0, sec, fn, done })));
    // Runs fn on every frame until the returned function is called.
    s.each = (fn) => { if (s.skipped) return () => {}; s.hooks.push(fn); return () => { const i = s.hooks.indexOf(fn); if (i >= 0) s.hooks.splice(i, 1); }; };
    return s;
  }
  const facing = (d) => Math.atan2(d.x, d.z);
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const where = (o, x = 0, y = 0, z = 0) => { o.updateWorldMatrix(true, false); return o.localToWorld(vec(x, y, z)); };

  // The turned pieces are one with their stone: it goes wherever they go.
  const carry = (f) => { f.base.position.set(f.root.position.x, f.root.position.y - f.height, f.root.position.z); };

  // Everything a strike can do. One of these is made for each fight.
  function tools(s, a, v, d, side) {
    const T = { s, a, v, d, side, facing, blood, sound, world, over: s.over, each: s.each, where, smooth, strong, soft, vec, rnd, UP, clamp };
    const own = (f) => f.material.userData.own;
    T.near = d.clone().cross(UP).dot(side) > 0 ? 'R' : 'L'; // the attacker's hand on the camera's side
    T.tower = v.type === 'r' && !isBeast(v.design); T.yaali = isBeast(v.design); T.horse = v.type === 'n';
    T.neck = TYPES[v.design].joints.head[2]; T.neckZ = TYPES[v.design].joints.head[3]; T.shapes = shapes;
    T.neckAt = (up = 0) => where(v.all.chest, 0, T.neck + up, T.neckZ);
    T.mid = () => where(v.all.chest, 0, T.tower ? 0.34 : 0.1, 0);
    T.headAt = () => where(v.all.head, 0, T.tower ? 0.05 : 0.08, 0);

    // Moves a figure from wherever it is into a pose. A newer pose takes over from an older one.
    T.pose = (f, to, sec, ease = smooth) => { if (f.limp || (still(f.design) && (f === a || ['flinch', 'guard', 'rest'].includes(to)))) return s.over(sec); // a red eye is stone but for its eye: only a blow can tip it over
      const from = beneath(f, snapshot(f.all)), id = (f.anim = (f.anim || 0) + 1); const on = s.skipped ? null : momentum(f, s.t, clamp(sec, 0.12, 0.3));
      return s.over(sec, (k) => { if (f.anim !== id) return; easeToPose(f.all, f.design, from, to, inTurn(k, ease)); if (s.skipped) return; on?.(k * sec); remember(f, s.t);
        if (k >= 1) { const rest = momentum(f, s.t, 0.2, 0.75); if (rest) { const end = snapshot(f.all); s.over(0.2, (q) => { if (f.anim !== id || s.skipped || f.limp) return; for (const n in end) if (!f.all[n].userData.loose) { f.all[n].quaternion.copy(end[n].q); f.all[n].position.copy(end[n].p); } rest(q * 0.2); remember(f, s.t); }); } } }); }; // a fast blow swings on a little and settles
    // Walks the attacker to a distance from the middle of its own stone, stepping off the edge on the way.
    const local = d.clone().applyAxisAngle(UP, -a.yaw), stays = limbless(a.design); a.gone = 0;
    T.place = (m, up = 0) => { a.gone = m; a.root.position.copy(local).multiplyScalar(m); if (stays) { a.root.position.y = a.height + up; carry(a); } else a.root.position.y = a.height * (1 - smooth(clamp((Math.abs(m) - 0.12) / 0.22))) + up; };
    T.stride = (m, sec, { hop = 0.05, ease = smooth } = {}) => { const m0 = a.gone, id = (a.way = (a.way || 0) + 1), v0 = s.skipped || s.t - (a.pace?.t ?? -9) > 0.05 ? 0 : clamp(a.pace.v, -3, 3), D = Math.min(0.3, sec); let was = m0;
      return s.over(sec, (k) => { if (a.way !== id && !s.skipped) return; const x = k * sec, now = m0 + (m - m0) * ease(k) + (x < D ? v0 * x * (1 - x / D) ** 2 : 0), dt = s.t - (a.pace?.t ?? s.t); a.pace = { t: s.t, v: dt > 0 && dt < 0.05 ? (now - was) / dt : v0 }; was = now; const leap = hop > 0.1; T.place(now, hop * (leap ? 4 * k * (1 - k) : Math.sin(Math.PI * k) ** 2)); if (leap && k >= 1) a.thud = (4 * hop) / sec; }); }; // a leap is thrown and falls; a step is lifted and set down
    T.spin = (f, angle, sec, ease = smooth) => { const y0 = f.root.rotation.y; return s.over(sec, (k) => { f.root.rotation.y = y0 + angle * ease(k); }); };

    // Arms that reach for a real point in the world: which is 'R' or 'L'. Call it from each().
    const S = vec(), P = vec(), N = vec(), X = vec(), Y = vec(), Z = vec(), pole = vec(), E = vec(), M = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
    T.reach = (f, which, target, k = 1, out = 0.6) => {
      f.reached = s.t; const arm = f.all['arm' + which], fore = f.all['fore' + which]; if (!arm || arm.userData.loose || f.type === 'r') return;
      arm.parent.updateWorldMatrix(true, false); S.copy(arm.position); P.copy(target); arm.parent.worldToLocal(P).sub(S);
      const L1 = 0.16, L2 = 0.163, c0 = P.length(), far = L1 + L2 - 0.035, c = Math.max(0.07, c0 > far ? far + 0.032 * (1 - Math.exp((far - c0) / 0.035)) : c0); N.copy(P).normalize();
      pole.set(which === 'R' ? -out : out, -1, -0.45); pole.addScaledVector(N, -pole.dot(N)); if (pole.lengthSq() < 1e-6) pole.set(1, 0, 0); pole.normalize();
      const cosA = clamp((L1 * L1 + c * c - L2 * L2) / (2 * L1 * c), -1, 1); Y.copy(N).multiplyScalar(cosA).addScaledVector(pole, Math.sqrt(1 - cosA * cosA)); // upper arm
      E.copy(N).multiplyScalar(c).addScaledVector(Y, -L1).normalize(); // forearm
      const cosB = clamp(E.dot(Y), -1, 1); Z.copy(E).addScaledVector(Y, -cosB); if (Z.lengthSq() < 1e-8) Z.copy(pole).negate(); Z.normalize();
      Y.negate(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); qa.setFromRotationMatrix(M); qb.setFromAxisAngle(X.set(1, 0, 0), -Math.acos(cosB));
      arm.quaternion.slerp(qa, k); fore.quaternion.slerp(qb, k);
    };
    // A great axe wants both hands: the left one slides along the shaft and holds on wherever it can reach.
    if (TYPES[a.design].joints.wpn?.[4] === 'daneAxe') { let at = null, hold = 0; const near = vec();
      s.each((dt) => { const o = a.all.wpn, arm = a.all.armL; if (!o || !arm || dt <= 0 || o.userData.loose || arm.userData.loose || a.all.foreL.userData.loose) return; o.updateWorldMatrix(true, false); near.copy(where(a.all.foreL, 0, -0.163, 0)); o.worldToLocal(near); let z = clamp(near.z, -0.17, 0.3); if (Math.abs(z) < 0.08) z = z < 0 ? -0.08 : 0.08;
        at = at === null ? z : at + (z - at) * (1 - Math.exp(-dt * 9)); const p = o.localToWorld(near.set(0, 0, at)), S1 = a.root.scale.x, far = p.distanceTo(where(arm)) / S1, want = a.calm ? 0 : smooth(clamp((0.36 - far) / 0.05)); hold += clamp(want - hold, -dt * 7, dt * 5); if (hold > 0.01) { const was = a.reached; T.reach(a, 'L', p, smooth(hold), 0.8); a.reached = was; a.both = hold; } }); }
    // Turns a weapon so that it points along a direction in the world.
    T.aim = (o, dir, k = 1) => { if (!o || o.userData.loose) return; o.parent.updateWorldMatrix(true, false); o.parent.getWorldQuaternion(qb).invert(); N.copy(dir).normalize().applyQuaternion(qb); qa.setFromUnitVectors(Z.set(0, 0, 1), N); o.quaternion.slerp(qa, k); };
    T.hand = (f, which) => where(f.all['fore' + which], 0, -0.163, 0.004);

    // Weapons. arm(R, L) puts other weapons in the attacker's hands; null empties a hand.
    const held = {}; for (const [k, j] of [['R', 'wpn'], ['L', 'wpnL']]) held[k] = TYPES[a.design].joints[j]?.[4] || null;
    const kit = { n5: { lance: 'trident' } }[a.design.slice(0, 2)] || {}, dress = (n) => wear(shapes, n, a.design);
    T.arm = (R, L) => { for (const [name, j] of [[R, 'wpn'], [L, 'wpnL']]) { const part = kit[name] || name;
      const o = a.all[j]; if (!o) continue; let m = a.parts[j]; if (part && !shapes[part]) throw new Error('no such weapon: ' + part);
      if (!m) { if (!part) continue; m = a.parts[j] = limbMesh(dress(part), a.material, a.all, a.design); o.add(m); }
      if (part) m.geometry = asSkin(dress(part)); m.visible = !!part;
    } };
    T.held = held; T.rearm = () => T.arm(held.R, held.L);
    T.hideShield = (on = true) => { if (a.parts.shield) a.parts.shield.visible = !on; };
    // A loose thing in the world, made of the attacker's own metal.
    T.prop = (name, parent = stage, mat = a.material) => { const m = new THREE.Mesh(shapes[name] ? dress(name) : name, mat); m.castShadow = true; if (parent === stage) { m.scale.setScalar(a.root.scale.x); s.junk.add(m); } parent.add(m); return m; };
    // A conjured thing falls to dust.
    T.crumble = (o) => { if (!s.skipped) { const p = where(o, 0, -0.2, -0.06); blood.dust(p, 14, 0.6, 0.14); blood.chips(p, 60, 0.9, a.color === 'w'); sound.rubble(); } o.visible = false; };
    T.free = (o) => { stage.attach(o); o.userData.loose = true; s.junk.add(o); return o; };

    // Blood and injuries
    T.mark = (k = 0.62, kv = 0.8) => { if (!blood.on) return; own(a).uBlood.value = Math.max(own(a).uBlood.value, k); own(v).uBlood.value = Math.max(own(v).uBlood.value, kv); };
    T.wound = (f, part, x, y, z, r) => {
      const m = f.parts[part]; if (!m || !blood.on || m.material !== f.material) return;
      const c = warriorMaterial(f.color, world.u.time, world.blocks); c.userData.own.uSeed.value = own(f).uSeed.value; c.userData.own.uBlood.value = 0.75; c.userData.own.uWound.value.set(x, y, z, r);
      m.material = c; spare.push(c);
    };
    T.jet = (f, joint, x, y, z, sec, power) => { if (!s.skipped) s.jets.push({ f, joint, x, y, z, left: sec, power }); };
    T.gush = (at, dir, k = 1) => {
      if (s.skipped) return;
      blood.spray(at, dir, { count: Math.round(420 * k), speed: 2.7, spread: 0.42, size: 0.0085 }); blood.spray(at, dir, { count: Math.round(90 * k), speed: 3.6, spread: 0.12, size: 0.012, amount: 0.7 });
    };
    // The moment of a blow: time almost stops, the picture shakes.
    T.hit = (force = 1, slow = 0.5) => { T.mark(); if (v.sway) for (const n of ['head', 'neck', 'tail', 'foreR', 'foreL', 'skirt']) if (v.sway[n]) v.sway[n].v.x -= 5.5 * Math.min(1.4, force) * (n === 'head' ? 1 : 0.6); /* the blow runs on through the body */ if (blood.on) sound.gore(); sound.hit(force); if (!s.skipped) world.shout?.(T.mid(), force); if (s.skipped) { if (!T.stained) { T.stained = true; const p = T.mid(); blood.pool(p.x + d.x * 0.1, p.z + d.z * 0.1, 0.3, 1.1); blood.pool(p.x + d.x * 0.4, p.z + d.z * 0.4, 0.13, 0.7); } return; } s.shake = 0.05 * force; if (slow) { s.speed = 0.13; s.slow = slow; } };

    // Tears a part off, to fly and bounce on its own.
    T.tear = (f, name, vel, spin = vec(rnd(6), rnd(6), rnd(6)), r = 0.075) => {
      const o = f.all[name]; if (!o || o.userData.loose || s.skipped) return null;
      stage.attach(o); o.userData.loose = true; s.junk.add(o); const l = { o, v: vel, spin, r, rest: false }; s.loose.push(l); return l;
    };
    // The height of what lies under a point: the floor, or the top of one of the two stones.
    const stones = [v, a].map((f) => [f, TYPES[f.design].base[0] - 0.02, TYPES[f.design].base[1]]), under = (x, y, z) => { for (const [f, R, h] of stones) if (f.gone !== true && !(f.base && (!f.base.visible || f.base.position.y < -0.02)) && y > h - 0.07 && Math.hypot(x - f.group.position.x, z - f.group.position.z) < R) return h; return 0.004; }; T.under = under;
    T.ground = (x, y, z) => { for (const [f, R, h] of stones) if (f.gone !== true && !(f.base && (!f.base.visible || f.base.position.y < -0.02)) && y > h - 0.07 && Math.hypot(x - f.group.position.x, z - f.group.position.z) < R + 0.07) return h; return 0.004; }; // a foot may stand on the very edge
    // Life goes out of the victim: from here on only weight moves it. pin holds a place of the body where a hand or a jaw has it.
    T.canFall = !T.horse && !T.tower && !T.yaali && !limbless(v.design) && !tailed(v.design);
    T.limp = (vel, spin) => {
      if (!T.canFall || s.skipped || s.twins.length) return null; if (v.limp) { if (vel) v.limp.push(vel, spin); return v.limp; }
      const B = (v.limp = createBody(v, under)); B.speed(v.track?.was, v.track?.dt || 0); if (vel) B.push(vel, spin); let heard = 0, owed = 0;
      s.each((dt) => { B.step(dt); B.pose(); const h = B.hit; if (h > 1.1 && s.t > heard) { heard = s.t + 0.16; sound.thud(Math.min(1.1, 0.35 + h * 0.22)); s.shake = Math.max(s.shake, 0.008 * h); const p = T.mid(); blood.dust(p.clone().setY(0.06), 5, 0.4, 0.12); blood.spray(p.setY(0.08), UP, { count: Math.round(26 * h), speed: 0.4 * h, spread: 0.9, size: 0.008 }); }
        if ((owed += dt) > 0.07) { owed = 0; const p = T.mid(); if (p.y < 0.3) blood.pool(p.x + rnd(0.06), p.z + rnd(0.06), 0.05 + 0.06 * Math.random(), 0.09); } });
      B.pin = (part, at, k = 0.8) => { const of = PARTS_OF[part], c = vec(); of.forEach((i) => c.add(B.p[i])); c.divideScalar(of.length); const pin = { of, at, k, off: Object.fromEntries(of.map((i) => [i, B.p[i].clone().sub(c)])) }; B.pins.push(pin); return () => { const i = B.pins.indexOf(pin); if (i >= 0) B.pins.splice(i, 1); }; };
      return B;
    };
    const kick = (k, up = 1.3) => d.clone().multiplyScalar(k * (0.5 + Math.random())).add(vec(rnd(0.5 * k), up * (0.6 + 0.8 * Math.random()), rnd(0.5 * k)));
    T.kick = kick;
    T.behead = (vel) => {
      const l = T.tear(v, 'head', vel || d.clone().multiplyScalar(0.55).addScaledVector(side, 0.75).addScaledVector(UP, 1.75), vec(5 * side.x + 2, 4, 7 * side.z - 3), T.tower ? 0.13 : 0.075);
      T.wound(v, 'head', 0, -0.02, 0, 0.075); T.wound(v, 'chest', 0, T.neck, T.neckZ, T.tower ? 0.2 : T.yaali ? 0.12 : 0.075); T.jet(v, 'chest', 0, T.neck, T.neckZ, 1.9, 1.9); return l;
    };
    T.drop = (vel) => { if (v.type !== 'n' && TYPES[v.design].joints.wpn?.[4]) T.tear(v, 'wpn', vel || d.clone().multiplyScalar(0.4).addScaledVector(side, -0.7).addScaledVector(UP, 1), vec(3, 6, 2)); };
    // Every part of the victim flies away.
    T.shatter = (power = 1.6, dir = d, up = 1.4) => {
      if (s.skipped) return; const c = T.mid(), names = Object.keys(TYPES[v.design].joints).reverse();
      blood.chips(c, 150, 2.4 * power * 0.7, v.color === 'w'); blood.dust(c, 11, 1.1, 0.13); T.gush(c, dir.clone().multiplyScalar(0.8).addScaledVector(UP, 0.6), 0.8); blood.spray(c, UP, { count: 160, speed: 2.4, spread: 0.8, size: 0.009 });
      for (const n of names) {
        const o = v.all[n]; if (!v.parts[n]) continue;
        const out = where(o).sub(c).multiplyScalar(2.2 * power); T.tear(v, n, out.addScaledVector(dir, power * (0.3 + Math.random() * 0.9)).add(vec(rnd(0.5), up * (0.3 + Math.random()), rnd(0.5))), vec(rnd(11), rnd(11), rnd(11)), T.tower ? 0.11 : 0.06);
      }
      for (let i = 0; i < 4; i++) blood.pool(c.x + dir.x * 0.25 * i + rnd(0.2), c.z + dir.z * 0.25 * i + rnd(0.2), 0.12 + 0.12 * Math.random(), 0.6);
    };
    // Slices the victim along a plane. Gives back both halves: [the side the normal points to, the other side].
    const torn = (o) => { for (; o; o = o.parent) if (o.userData.loose) return true; return false; };
    T.slice = (normal, at, on = 'chest') => {
      if (s.skipped) return null; bare(v); // both halves start from the same body
      const twin = body(v.design, v.material, v.color, v.eye); if (twin.eye) twin.eye.dead = true; twin.group.position.copy(v.group.position); twin.group.rotation.copy(v.group.rotation); twin.base.visible = false;
      twin.root.position.copy(v.root.position); twin.root.quaternion.copy(v.root.quaternion); twin.root.scale.copy(v.root.scale); stage.add(twin.group); s.junk.add(twin.group);
      for (const n in v.all) { if (v.all[n].userData.loose) { twin.all[n].visible = false; twin.all[n].userData.loose = true; } else { twin.all[n].position.copy(v.all[n].position); twin.all[n].quaternion.copy(v.all[n].quaternion); } }
      if (v.all.cape?.userData.cloth) twin.all.cape.userData.cloth.copy(v.all.cape.userData.cloth);
      twin.color = v.color; twin.type = v.type; twin.design = v.design; s.twins.push(twin);
      return [v, twin].map((f, i) => {
        const m = warriorMaterial(f.color, world.u.time, world.blocks, true); spare.push(m); Object.assign(m.userData.own.uSeed, { value: own(v).uSeed.value }); m.userData.own.uBlood.value = own(v).uBlood.value;
        for (const n in f.parts) { // what came off before is not cut, and a weapon stays whole, with the half that holds it
          if (torn(f.all[n])) continue; if (['wpn', 'wpnL', 'shield', 'gun'].includes(n)) { if (where(v.all[n]).sub(at).dot(normal) > 0 === !!i) f.all[n].visible = false; } else f.parts[n].material = m;
        }
        const o = f.all[on]; o.updateWorldMatrix(true, false);
        s.cuts.push({ m, o, p: o.worldToLocal(at.clone()), n: normal.clone().multiplyScalar(i ? -1 : 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()).invert()) });
        return f;
      });
    };
    // Lets a whole body fly, turning about a centre.
    T.launch = (f, vel, spin, r = 0.17, centre = where(f.all.chest, 0, T.tower ? 0.3 : 0.05, 0)) => {
      if (s.skipped) return null; if (f === v && T.limp(vel, spin.clone().multiplyScalar(0.8))) return { o: f.root, v: vel, spin, r, rest: true, heavy: true }; const o = new THREE.Group(); o.position.copy(centre); stage.add(o); o.attach(f.root); s.junk.add(o);
      const l = { o, v: vel, spin, r, rest: false, heavy: true }; s.loose.push(l); return l;
    };
    // Lets half a body fall over sideways, about a point on the ground.
    T.topple = (f, foot, axis, angle, sec, marks = true) => { if (s.skipped) return Promise.resolve(); const o = new THREE.Group(); o.position.copy(foot); stage.add(o); o.attach(f.root); s.junk.add(o); return s.over(sec, (k) => { o.quaternion.setFromAxisAngle(axis, angle * strong(k)); }).then(() => { if (!s.skipped && marks) { sound.thud(0.9); s.shake = 0.02; const p = where(f.all.chest); blood.pool(p.x, p.z, 0.2, 0.9); } }); };
    // Reel, knees, ground. A victim already on its knees only falls.
    T.collapse = async (quick = 1, kneeling = false) => {
      if (T.canFall && !s.skipped && !s.twins.length) { // the knees give way and the body goes where it was pushed
        const B = v.limp || T.limp(d.clone().multiplyScalar(kneeling ? 0.25 : 0.55)), sec = kneeling ? 0.95 : 1.35; B.push(T.side.clone().multiplyScalar(rnd(0.12))); await s.over(sec); if (s.skipped && !v.limp) return; for (let i = 0; i < 6 && !s.skipped && B.slow() > 0.5; i++) await s.over(0.1); return; }
      if (T.tower && !s.skipped && !limbless(v.design)) { // a tower goes over its own edge like a felled tree, slowly at first, and breaks where it lands
        const foot = v.group.position.clone().addScaledVector(d, TYPES[v.design].base[0] * 0.62).setY(v.height); sound.creak(); sound.rubble(); await s.over(0.25, (k) => { s.shake = 0.01 * k; }); await T.topple(v, foot, vec(d.z, 0, -d.x), 1.42, 1.05, false); s.shake = 0.09; sound.boom(0.6); T.shatter(0.55, d, 0.45); await s.over(0.9); return; }
      const back = d.clone().applyAxisAngle(UP, -v.yaw), go = (k, y) => { v.root.position.copy(back).multiplyScalar(k); v.root.position.y = y; };
      if (!kneeling) {
      s.over(0.34 * quick, (k) => go(0.1 * k, v.height)); await T.pose(v, 'reel', 0.34 * quick, soft);
      s.over(0.55 * quick, (k) => go(0.1 + 0.16 * smooth(k), v.height * (1 - smooth(k)))); await T.pose(v, 'knees', 0.55 * quick);
      sound.thud(0.7); }
      s.over(0.2).then(pooling); const g0 = kneeling ? 0 : 0.26;
      s.over(0.55 * quick, (k) => go(g0 + 0.12 * k, 0)); await T.pose(v, 'down', 0.55 * quick, strong);
      sound.thud(1); s.shake = 0.02;
      if (!s.skipped) blood.spray(where(v.all.chest, 0, 0.2, 0).setY(0.08), UP, { count: 50, speed: 0.9, spread: 0.9, size: 0.008 });
    };
    function pooling() { let last = s.t; s.over(1.5, () => { if (s.skipped || s.t - last < 0.05) return; last = s.t; const p = where(v.all.chest, 0, 0.24, 0); blood.pool(p.x + rnd(0.06), p.z + rnd(0.06), 0.06 + 0.07 * Math.random(), 0.09); }); }
    T.ripple = ripple; T.swimmer = swimmer;
    // An arm that grows out of the attacker and reaches for a point: a tapered tube, bending as it goes.
    T.tentacle = (root, goal) => {
      const n = 26, m1 = 9, g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * (m1 + 1) * 3), nor = new Float32Array(pos.length), idx = []; for (let i = 0; i < n; i++) for (let j = 0; j < m1; j++) { const q0 = i * (m1 + 1) + j, q1 = q0 + m1 + 1; idx.push(q0, q0 + 1, q1, q0 + 1, q1 + 1, q1); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
      const mat = new THREE.MeshPhysicalMaterial({ color: a.color === 'w' ? 0xb8a98c : 0x0a2a1e, roughness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.1, side: THREE.DoubleSide }), m = new THREE.Mesh(g, mat); spare.push(mat); m.frustumCulled = false; m.castShadow = true; stage.add(m); s.junk.add(m);
      const R = { k: 0, wrap: 0, goal, phase: Math.random() * 6 }, p0 = vec(), p1 = vec(), c = vec(), u = vec(), x = vec(), y = vec(), last = vec(), at = (t, o) => { const q = 1 - t; o.copy(p0).multiplyScalar(q * q).addScaledVector(c, 2 * q * t).addScaledVector(p1, t * t); const w = R.wrap * smooth(clamp((t - 0.72) / 0.28)), an = t * 30 + R.phase; o.x += Math.cos(an) * 0.1 * w + 0.03 * Math.sin(t * 9 + s.t * 5 + R.phase) * t * (1 - R.wrap); o.z += Math.sin(an) * 0.1 * w; o.y += 0.03 * Math.cos(t * 8 + s.t * 4 + R.phase) * t; return o; };
      const draw1 = () => { p0.copy(root()); p1.copy(R.goal()); p1.lerpVectors(p0, p1, Math.max(0.02, R.k)); c.copy(p0).add(p1).multiplyScalar(0.5); c.y += 0.32 * R.k * Math.sin(R.phase) + 0.12; c.addScaledVector(T.side, 0.28 * R.k * Math.cos(R.phase * 1.7)); at(0, last);
        for (let i = 0; i <= n; i++) { const t = i / n; at(t, v3b); at(Math.min(1, t + 0.02), u).sub(i < n ? v3b : at(t - 0.02, x)); u.normalize(); x.set(0, 1, 0).cross(u); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); y.crossVectors(u, x); const r = (0.05 * (1 - t) + 0.012) * a.root.scale.x * 0.85 * Math.min(1, R.k * 4); for (let j = 0; j <= m1; j++) { const an = (j / m1) * Math.PI * 2, cx = Math.cos(an), sy = Math.sin(an), o = (i * (m1 + 1) + j) * 3; for (const [b, ax] of [['x', 0], ['y', 1], ['z', 2]]) { const nn = x[b] * cx + y[b] * sy; nor[o + ax] = nn; pos[o + ax] = v3b[b] + nn * r; } } }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
      const v3b = vec(), stop = s.each(draw1); draw1(); R.end = () => { stop(); m.removeFromParent(); g.dispose(); s.junk.delete(m); }; s.ends.push(R.end); return R;
    };
    // A see-through likeness of a body, as it stands now.
    T.ghost = (f) => {
      const g = new THREE.Group(), mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, k: { value: 0 }, t: { value: 0 } }, vertexShader: 'uniform float k,t; varying vec3 n,e; varying float y; void main(){ vec4 w=modelMatrix*vec4(position,1.); y=w.y; w.x+=.03*sin(w.y*16.+t*5.)*(1.+2.*k); w.z+=.03*cos(w.y*13.+t*4.)*(1.+2.*k); vec4 p=viewMatrix*w; n=normalize(normalMatrix*normal); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float a,t; varying vec3 n,e; varying float y; void main(){ float r=pow(1.-abs(dot(normalize(n),normalize(e))),1.6); gl_FragColor=vec4(vec3(.25,1.,.78)*(r*1.1+.05)*a*(.8+.2*sin(y*40.-t*9.)),1.); }' }); spare.push(mat);
      g.fade = (x) => { mat.uniforms.a.value = x; }; g.stretch = (x) => { mat.uniforms.k.value = x; }; f.root.updateWorldMatrix(true, true);
      if (!s.skipped) for (const m of Object.values(f.parts)) { if (!m.visible) continue; const o = new THREE.Mesh(m.geometry, mat); o.matrixAutoUpdate = false; o.matrix.copy(m.matrixWorld); o.frustumCulled = false; g.add(o); }
      stage.add(g); s.junk.add(g); const stop = s.each((dt) => { mat.uniforms.t.value += dt; }); g.end = () => { stop(); g.removeFromParent(); s.junk.delete(g); }; s.ends.push(g.end); return g;
    };
    // A ring of pressed air that flies along a direction and bends the light a little.
    T.wave = (p, dir, power = 1) => { const mat = waveMat(), m = new THREE.Mesh(waveGeo, mat); spare.push(mat); m.position.copy(p); m.lookAt(p.clone().add(dir)); m.renderOrder = 4; stage.add(m); s.junk.add(m); let k = 0; return { go(dt) { if (k >= 1) return; k = Math.min(1, k + dt * 2.6); m.position.addScaledVector(dir, dt * 3.4 * power); m.scale.setScalar(0.06 + 0.42 * power * k); mat.uniforms.a.value = (1 - k) * 0.75; if (k >= 1) { m.removeFromParent(); s.junk.delete(m); } } }; };
    T.flashAt = (p, color, power, sec) => { if (s.skipped) return; world.flash.color.set(color); world.flash.position.copy(p); s.over(sec, (k) => { world.flash.intensity = power * (1 - k) ** 2; }); };

    // Flexible blades that follow the hand: position-based rope, three ribbons.
    T.urumi = (len = 1.15, blades = 4) => {
      const n = 24, step = len / n, mat = new THREE.MeshStandardMaterial({ color: a.color === 'w' ? 0xdfe3e4 : 0xe6bd6a, metalness: 0.92, roughness: 0.2, side: THREE.DoubleSide, vertexColors: true }); spare.push(mat);
      const h0 = T.hand(a, 'R'), ropes = Array.from({ length: blades }, (_, b) => {
        const g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 6), nor = new Float32Array((n + 1) * 6), idx = [];
        for (let i = 0; i <= n; i++) { if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array((n + 1) * 6).fill(1), 3));
        const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = true; stage.add(m); s.junk.add(m);
        return { m, g, w: 0.0062 + 0.0016 * (b & 1), wet: Array.from({ length: n + 1 }, () => 0), p: Array.from({ length: n + 1 }, (_, i) => h0.clone().add(vec(rnd(0.02), -i * step * 0.5, rnd(0.02)))), o: Array.from({ length: n + 1 }, () => vec()), first: true, k: b };
      });
      const R = { goal: null, pull: 0, ropes, bloody() { if (!blood.on) return; for (const r of ropes) { r.wet = r.wet.map((x, i) => Math.max(x, i / n > 0.45 && Math.random() < 0.62 ? 0.5 + 0.5 * Math.random() : 0)); const C = r.g.attributes.color; for (let i = 0; i <= n; i++) for (const e of [0, 1]) { const w = r.wet[i] * (e ? 1 : 0.55); C.setXYZ(i * 2 + e, 1 - 0.55 * w, 1 - 0.96 * w, 1 - 0.95 * w); } C.needsUpdate = true; } } /* it hangs in streaks near the tips; the rest stays bright steel */ }; const t = vec(), u = vec(), c = vec();
      const stop = s.each((dt) => {
        const h = T.hand(a, 'R'), out = t.set(0, 0, 1).applyQuaternion(a.all.wpn.getWorldQuaternion(qa)).clone(), sub = 2, ddt = Math.min(dt, 0.033) / sub;
        for (const r of ropes) {
          if (r.first) { r.o.forEach((q, i) => q.copy(r.p[i])); r.first = false; }
          for (let z = 0; z < sub; z++) {
            for (let i = 1; i <= n; i++) { const p = r.p[i]; u.copy(p).sub(r.o[i]).multiplyScalar(0.985 - 0.012 * r.k); r.o[i].copy(p); p.add(u); p.y -= 2.2 * ddt * ddt * (1 + r.k * 0.5);
              if (R.goal && R.pull) { const w = R.pull * (i / n) ** 1.5 * Math.min(1, ddt * 26); c.copy(R.goal); c.y += (r.k - 1.5) * 0.045; p.lerp(c, w); } }
            for (let it = 0; it < 7; it++) { r.p[0].copy(h); r.p[1].copy(h).addScaledVector(out, step); for (let i = 1; i < n; i++) { u.copy(r.p[i + 1]).sub(r.p[i]); const L = u.length() || 1e-5; u.multiplyScalar((L - step) / L); if (i > 1) { r.p[i].addScaledVector(u, 0.5); r.p[i + 1].addScaledVector(u, -0.5); } else r.p[i + 1].addScaledVector(u, -1); } }
            for (const p of r.p) if (p.y < 0.012) p.y = 0.012;
          }
          const P0 = r.g.attributes.position, N0 = r.g.attributes.normal;
          for (let i = 0; i <= n; i++) { u.copy(r.p[Math.min(n, i + 1)]).sub(r.p[Math.max(0, i - 1)]).normalize(); c.set(0, 1, 0).addScaledVector(u, -u.y); if (c.lengthSq() < 1e-4) c.set(1, 0, 0); c.normalize().applyAxisAngle(u, 0.9 * Math.sin(i * 0.42 + r.k * 1.7 + s.t * 3)); const w = r.w * (i > n - 3 ? (n - i) / 3 + 0.05 : 1), p = r.p[i]; P0.setXYZ(i * 2, p.x + c.x * w, p.y + c.y * w, p.z + c.z * w); P0.setXYZ(i * 2 + 1, p.x - c.x * w, p.y - c.y * w, p.z - c.z * w); c.cross(u); N0.setXYZ(i * 2, c.x, c.y, c.z); N0.setXYZ(i * 2 + 1, c.x, c.y, c.z); }
          P0.needsUpdate = N0.needsUpdate = true;
        }
      });
      R.end = () => { stop(); ropes.forEach((r) => { r.m.removeFromParent(); r.g.dispose(); s.junk.delete(r.m); }); }; s.ends.push(R.end);
      return R;
    };
    return T;
  }

  // A body, with a living eye where it has one.
  function body(type, material, color, old) {
    const f = buildFigure(shapes, type, material), E = TYPES[type].eye; if (!E) return f;
    f.eye = makeEye(E.r, material, color, E.slit); f.all.eye.add(f.eye.g); if (old) for (const n of ['x', 'y', 'lid', 'pupil', 'jx', 'jy']) f.eye[n] = old[n]; return f;
  }
  function wakeUp(mesh, color) {
    const type = mesh.userData.design, f = body(type, mesh.material, color, mesh.userData.eye);
    f.design = type; f.type = type[0]; f.group.position.copy(mesh.position); f.group.rotation.y = mesh.rotation.y; f.yaw = mesh.rotation.y; f.color = color;
    stage.add(f.group); mesh.visible = false; f.height = TYPES[type].base[1]; return f;
  }
  function wake(mesh, color) {
    const f = wakeUp(mesh, color);
    const mid = f.group.position.clone(); mid.y = 0.6;
    if (!run.skipped && !still(f.design)) { blood.chips(mid, 46, 1.1, color === 'w'); blood.dust(mid, 16, 0.5); }
    return f;
  }

  // Hide any piece standing between the camera and the fight.
  function clearView(s, others, eye, look) {
    s.hidden = others.filter((m) => {
      const a = new THREE.Vector2(m.position.x - eye.x, m.position.z - eye.z), d = new THREE.Vector2(look.x - eye.x, look.z - eye.z), l = d.length(); d.divideScalar(l);
      const along = a.dot(d), off = Math.abs(a.x * d.y - a.y * d.x);
      return m.visible && along < l - 0.35 && off < (m.userData.type === 'r' ? 1.05 : 0.62) + 0.1 * along;
    });
    s.hidden.forEach((m) => (m.visible = false));
  }

  // The camera comes down beside a place on the board, on the side it is already on.
  function approach(s, mid, d, others, tall = 1, near = 1, front = false) { // front: from the side of the victim, to see the face of the killer
    const side = vec(-d.z, 0, d.x); if (side.dot(camera.position) < 0) side.negate();
    if (!closeUp) return side; // the player keeps the view of the whole board
    s.home = { p: camera.position.clone(), q: camera.quaternion.clone() }; world.cinema = true; world.controls.enabled = false;
    const wide = Math.max(1, 0.4 / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect));
    s.look = mid.clone().setY(0.62 + 0.7 * (tall - 1)); const eye = mid.clone().addScaledVector(side, 2.75 * tall * wide * near).addScaledVector(d, (front ? 1.5 : -1.25) * wide * near).setY(1.35 * tall);
    s.camera = { from: s.home.p, lookFrom: vec(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(camera.position.length()).add(camera.position), to: eye, k: 0, side, d, front };
    s.over(1.25, (k) => { s.camera.k = smooth(k); if (k > 0.55 && !s.hidden) clearView(s, others, eye, s.look); });
    return side;
  }
  async function retreat(s) {
    (s.hidden || []).forEach((m) => (m.visible = true)); s.hidden = null;
    s.jobs.length = 0; if (!s.camera) return;
    const p = camera.position.clone(), q = camera.quaternion.clone(); s.camera = null;
    await s.over(0.9, (k) => { camera.position.lerpVectors(p, s.home.p, smooth(k)); camera.position.y += 1.1 * Math.sin(Math.PI * smooth(k)); // over the heads of the pieces
       camera.quaternion.slerpQuaternions(q, s.home.q, smooth(k)); });
  }
  // Turns the dead to stone: they break, and the pieces find their place on the board while the stone they stood on is gone.
  function fall(s, v, stones, sec = 0.6, keep = false) {
    bare(v); v.gone = true; for (const f of [v, ...s.twins]) if (f.eye) f.eye.dead = true; 
    s.ends.forEach((e) => e()); s.hooks.length = 0; s.jets.length = 0; world.flash.intensity = 0; s.loose.length = 0;
    const entry = (s.entry = remains.gather([v, ...s.twins], s.cuts)); s.cuts.length = 0; sound.rubble(); sound.crack(0.8);
    if (!s.skipped) for (const i of entry.items) { blood.dust(i.o.position, 3, 0.4, 0.1); blood.chips(i.o.position, 12, 0.8, v.color === 'w'); }
    const down = remains.settle(entry, stones);
    s.over(sec, down).then(() => { if (!s.skipped) sound.thud(0.8); if (blood.on && !s.skipped) for (const i of entry.items) if (i.r > 0.15) blood.pool(i.x, i.z, 0.12 + 0.06 * Math.random(), 0.5); });
    if (keep) stage.attach(v.base);
    const sinking = [v.group, ...[...s.junk].filter((o) => o.parent === stage)], y0 = sinking.map((o) => o.position.y); let last = 0;
    return s.over(0.7, (k) => { sinking.forEach((o, i) => { o.position.y = y0[i] - 0.9 * strong(k); }); if (!s.skipped && k - last > 0.12) { last = k; blood.dust(v.group.position.clone().setY(0.08), 5, 0.6, 0.12); } }).then(() => sinking.forEach((o) => stage.remove(o)));
  }

  const killsOf = (design, victim) => { const arm = TYPES[design].arm; return [(MOVES[isBeast(design) ? 'beast' : design[0]][arm === 'beast' && !TYPES[design].joints.t1 ? 'maul' : arm] || POWERS[design[0]][arm])[victim]].flat(); };
  // Every weapon has its own way to kill each kind of piece. Where there are two ways, they take turns.
  function draw(design, victim, move) {
    const list = killsOf(design, victim), key = design + victim;
    return list[(move ?? (last[key] = (last[key] ?? Math.floor(Math.random() * list.length)) + 1)) % list.length];
  }

  // The red eye is not where it was: it burns away on its own square and stands on the other.
  async function teleport(s, a, mesh, to) {
    const m = a.group, go = burnAcross(m, a.material, a.eye, m.position.clone(), to.clone(), tallOf(mesh), true); s.ends.push(() => go(1)); a.eye.goal = null; sound.charge(0.5, 0.7);
    if (s.back && s.camera) { // far away the camera first goes back to see it burn, then follows it over
      const [l1, c1] = s.back, l0 = s.look.clone(), c0 = s.camera.to.clone(), pan = (e, k) => { s.look.lerpVectors(l0, l1, e); if (s.camera) s.camera.to.lerpVectors(c0, c1, e).setY(c0.y + (c1.y - c0.y) * e + 0.7 * Math.sin(Math.PI * k)); };
      await s.over(0.5, (k) => pan(smooth(k), k)); s.over(1.7, (k) => { const q = clamp((k - 0.42) / 0.2); if (q) pan(1 - smooth(q), q); }); }
    await s.over(1.7, go); a.eye.wide = 1.2; await s.over(0.35);
  }

  async function play({ killer, victim, others, end, moveTo, stones = [], move }) {
    const s = (run = begin()), kt = killer.userData.type, kd = killer.userData.design, act = draw(kd, victim.userData.type, move);
    const V = victim.position.clone(), from = killer.position.clone(), distant = still(kd); // the red eyes kill from where they stand
    const big = kt === 'r' || victim.userData.type === 'r', GAP = distant ? from.distanceTo(V) : isBeast(kd) || isBeast(victim.userData.design) ? 1.36 : big ? 1.24 : 1.02; // how far apart the two stones stand before the fight
    const d = V.clone().sub(from).setY(0).normalize(), stop = distant ? from.clone() : V.clone().addScaledVector(d, -GAP);
    const far = distant && GAP > 2.4; s.far = far; const side = approach(s, V.clone().addScaledVector(d, far ? 0.75 - GAP : -GAP * 0.42), d, others, distant ? 1.45 : big ? 1.3 : [kd, victim.userData.design].some((x) => limbless(x) && 'kqb'.includes(x[0])) ? 1.24 : kt === 'n' || kt === 'k' ? 1.12 : 1, 1, limbless(kd)), wide = Math.max(1, 0.4 / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect));
    if (far && s.camera) { const face = vec(Math.sin(killer.rotation.y), 0, Math.cos(killer.rotation.y)); s.look.copy(from).setY(tallOf(killer) * 0.72); s.camera.to.copy(from).addScaledVector(face, 2.3 * wide).addScaledVector(side, 1.1 * wide).setY(tallOf(killer) * 0.95); } // first the eye itself

    // Glide in like any chess piece.
    const way = from.distanceTo(stop);
    if (way > 0.03) {
      const sec = Math.max(0.6, 0.32 + 0.1 * way); if (swims(kd) && way > 0.9) { const w = swim(killer, stop); await s.over(w.sec, w.step); w.done(); } else { if (kt !== 'n') sound.slide(sec);
      await s.over(sec, (k) => { killer.position.lerpVectors(from, stop, smooth(k)); killer.position.y = kt === 'n' ? Math.sin(Math.PI * smooth(k)) * 1.4 : 0; });
      sound.land(0.7); }
    } else await s.over(0.55);

    // Stone wakes.
    if (!distant) { sound.crack(); s.shake = 0.012; } const a = wake(killer, killer.userData.color);
    const aYaw = a.yaw, toV = facing(d); if (!distant) s.over(0.75, (k) => { a.root.rotation.y = turn(0, toV - aYaw, smooth(k)); });
    const v = wakeLater(); const T = tools(s, a, v, d, side); s.tools = T;
    const rise = T.pose(a, 'guard', 0.75);
    await s.over(0.32); sound.crack(0.7); v.show();
    const vYaw = v.yaw, toK = facing(d.clone().negate());
    T.pose(v, 'flinch', 0.5); if (!still(v.design)) s.over(0.5, (k) => { v.root.rotation.y = turn(0, toK - vYaw, soft(k)); });
    await rise;
    // The victim is built now, so that every tool can use it, but stays stone a moment longer.
    function wakeLater() { const f = wake(victim, victim.userData.color); f.group.visible = false; victim.visible = true; f.show = () => { f.group.visible = true; victim.visible = false; }; return f; }

    // When the victim is far away, the camera runs along the ray to it.
    T.follow = () => { if (!far || s.followed || !s.camera) return; s.followed = true; s.back = [s.look.clone(), s.camera.to.clone()]; const l0 = s.look.clone(), c0 = s.camera.to.clone(), l1 = V.clone().addScaledVector(d, -0.25).setY(0.75), c1 = l1.clone().addScaledVector(side, 3.5 * wide).addScaledVector(d, -1.5 * wide).setY(1.6); (s.hidden || []).forEach((m) => (m.visible = true)); clearView(s, others, c1, l1); s.over(0.42, (k) => { const e = smooth(k); s.look.lerpVectors(l0, l1, e); if (s.camera) s.camera.to.lerpVectors(c0, c1, e).setY(c0.y + (c1.y - c0.y) * e + 0.7 * Math.sin(Math.PI * k)); }); };
    T.gap = GAP; T.arms = TYPES[kd].arm; if (a.eye) { a.eye.goal = () => T.headAt(); a.eye.wide = 0.8; } if (v.eye) { v.eye.goal = () => where(a.all.head, 0, 0.08, 0.05); v.eye.fear = 1; } await act.play(T);
    await s.over(0.35);

    // The dead stay on the board in pieces. People walk over to the stone of the loser and take it; horses, giants, beasts and turned pieces keep their own.
    if ('pbqk'.includes(kt) && !limbless(kd)) { await takeOver(s, T, a, v, d, V, moveTo, [...stones, { x: moveTo.x, z: moveTo.z, r: TYPES[kd].base[0] }], victim, killer); return close(); }
    s.wide = 1; s.lift = 0; const mine = { x: moveTo.x, z: moveTo.z, r: TYPES[kd].base[0] };
    const gone = fall(s, v, [...stones, mine]); victim.visible = false; victim.removeFromParent();
    T.rearm(); T.hideShield(false);
    const spot = a.root.position.clone(), yaw = a.root.rotation.y;
    if (distant) { await gone; await teleport(s, a, killer, moveTo); killer.position.copy(moveTo); return close(); }
    sound.step(); T.pose(a, 'guard', 0.7);
    await Promise.all([gone, s.over(0.7, (k) => { const e = smooth(k); a.root.position.lerpVectors(spot, vec(0, a.height, 0), e); a.root.position.y += 0.05 * Math.sin(Math.PI * k); if (limbless(kd)) carry(a); })]);
    if (swims(kd)) { const w = swimmer(a, a.group.position.clone(), moveTo.clone().setY(0), { yA: a.height, yB: a.height, base: a.base }); await s.over(w.sec, w); return close(); }
    if (kt !== 'n') sound.slide(0.6);
    a.calm = true; T.pose(a, 'rest', 0.75);
    await s.over(0.75, (k) => { const e = smooth(k); a.root.rotation.y = turn(yaw, 0, e); a.group.position.lerpVectors(way > 0.03 ? stop : from, moveTo, e); killer.position.copy(a.group.position); });
    sound.land(1);

    return close();
    async function close() {
    killer.position.copy(moveTo); killer.visible = true; killer.rotation.y = a.yaw; stage.remove(a.group);
    if (!s.skipped) blood.dust(moveTo.clone().setY(0.4), 8, 0.35);
    end?.(); await retreat(s); // back to where the player was looking from
    const entry = s.entry; s.entry = null; finish(); return entry; }
  }

  // One foot after the other. k is how far along the walk is, in steps; much is how strong the movement is.
  // reach is how far the thighs swing, so that a step is as long as the way it covers.
  function gait(f, k, much, still, reach = 0.5) {
    for (const n in still) if (!f.all[n].userData.loose) f.all[n].rotation.copy(still[n]); // every picture starts from the standing pose
    const g = (n, x, z = 0) => { const o = f.all[n]; if (o && !o.userData.loose) { o.rotation.x += x * much; o.rotation.z += z * much; } }, w = Math.PI * k, swing = Math.sin(w), lift = (p) => 1.06 * Math.max(0, Math.cos(w + p)) ** 2;
    const set = (n, x) => { const o = f.all[n]; if (o) o.rotation.x += (x - o.rotation.x) * much; };
    if (f.all.thighR) { set('thighR', reach * swing - 0.12); set('thighL', -reach * swing - 0.12); set('shinR', 0.16 + 0.95 * lift(Math.PI)); set('shinL', 0.16 + 0.95 * lift(0)); }
    g('hips', 0.04, 0.035 * swing); g('chest', 0.05, -0.04 * swing); if (f.all.chest) f.all.chest.rotation.y += 0.13 * swing * much; if (f.all.hips) f.all.hips.rotation.y -= 0.1 * swing * much; g('head', -0.05, 0.015 * swing); g('armR', -0.22 * swing); g('armL', 0.22 * swing);
    return 0.02 * Math.cos(w) ** 2 * much;
  }
  // The winner leaves its own stone, walks to the stone of the loser and steps up. The stone turns to the colour of its new master.
  async function takeOver(s, T, a, v, d, V, moveTo, stones, victim, killer) {
    s.wide = 1; s.lift = 0; const own = (m) => m.userData.own, copyOf = (f, color) => { const m = warriorMaterial(color, world.u.time, world.blocks); spare.push(m); own(m).uSeed.value = own(f.material).uSeed.value; own(m).uBlood.value = own(f.material).uBlood.value; return m; };
    const gone = fall(s, v, stones, 0.6, true); victim.visible = false; victim.removeFromParent(); T.rearm(); T.hideShield(false);
    const theirs = v.base, mine = a.base, left = copyOf(v, v.color); theirs.material = left;
    // It looks at what it has done, then goes.
    const at = a.group.position, D = Math.hypot(V.x - at.x, V.z - at.z), dir = d.clone().applyAxisAngle(UP, -a.yaw), p0 = a.root.position.clone(), m0 = p0.x * dir.x + p0.z * dir.z, off = p0.clone().addScaledVector(dir, -m0), y0 = p0.y, yaw = a.root.rotation.y, straight = facing(d) - a.yaw;
    sound.step(); await T.pose(a, { ...POSES[a.design[0]].guard, ...(POSES[a.design]?.rest && a.type === 'b' ? POSES[a.design].rest : {}) }, 0.45);
    const way = D - m0, steps = Math.max(2, Math.round(way / 0.24)), fish = swims(a.design) && swimmer(a, a.group.position.clone().add(p0.clone().applyAxisAngle(UP, a.yaw)).setY(0), V.clone().setY(0), { yA: 0, yB: v.height }), sec = fish ? fish.sec : 0.36 * steps, on = v.height, floorAt = (m) => a.height * (1 - smooth(clamp((Math.abs(m) - 0.16) / 0.2))) + on * smooth(clamp((m - (D - 0.42)) / 0.2)); let heard = 0, k = 0, much = 0; const still = Object.fromEntries(Object.entries(beneath(a, snapshot(a.all))).map(([n, o]) => [n, new THREE.Euler().setFromQuaternion(o.q)]));
    const reach = Math.asin(clamp(way / steps / (0.92 * a.root.scale.x), 0.12, 0.62)); a.warped = reach; const walk = fish ? () => {} : s.each(() => { a.root.position.y += gait(a, k * steps, much, still, reach); });
    s.over(sec, fish || ((q) => { k = q; much = smooth(clamp(Math.min(q, 1 - q) * 7)); const m = m0 + way * q, e = 1 - smooth(clamp(q * 3)); a.root.position.copy(dir).multiplyScalar(m).addScaledVector(off, e); a.root.position.y = Math.max(floorAt(m), y0 * e * (q < 0.05)); a.root.rotation.y = turn(yaw, straight, smooth(clamp(q * 3))); if (q * steps >= heard + 0.5) { heard++; if (!s.skipped) sound.step(); } }));
    await s.over(sec * 0.42); // its own empty stone sinks behind it
    stage.attach(mine); const b0 = mine.position.y; s.over(0.7, (q) => { mine.position.y = b0 - 0.6 * strong(q); if (!s.skipped && Math.random() < 0.2) blood.dust(mine.position.clone().setY(0.06), 2, 0.5, 0.1); }).then(() => stage.remove(mine)); if (!s.skipped) sound.rubble();
    await s.over(sec * 0.42);
    // From the foot that touches it the new colour runs through the stone.
    const right1 = copyOf(a, a.color), fresh = new THREE.Mesh(mine.geometry, right1); fresh.castShadow = fresh.receiveShadow = true; fresh.position.copy(V); fresh.rotation.y = a.yaw; stage.add(fresh); s.junk.add(fresh); const R = 0.52, c0 = V.dot(d), [hue, glow] = a.color === 'w' ? [1, 0xffc070] : [0, 0x50ffb0]; sound.magic(1); T.flashAt(V.clone().setY(0.5).addScaledVector(d, -0.3), glow, 1.6, 0.9);
    const turned = s.over(0.85, (q) => {
      const x = c0 - R + 2 * R * smooth(q); own(right1).uCut.value.set(-d.x, 0, -d.z, x); own(left).uCut.value.set(d.x, 0, d.z, -x); if (q >= 1) { stage.remove(theirs); own(right1).uCut.value.set(0, 0, 0, 1); }
      if (!s.skipped) for (let i = 0; i < 3; i++) { const u = rnd(1), off1 = x - c0, half = Math.sqrt(Math.max(0, 0.36 ** 2 - off1 * off1)); if (half) blood.magic(V.clone().addScaledVector(d, off1).addScaledVector(vec(-d.z, 0, d.x), u * half).setY(on * (0.4 + 0.7 * Math.random())), 1, 0.12, hue, { size: 0.016, life: 0.35 }); }
    });
    await s.over(sec * 0.16); walk(); if (!s.skipped) sound.land(0.5); a.root.position.copy(dir).multiplyScalar(D).setY(on); if (fish) a.root.rotation.set(0, 0, 0);
    // On its new stone it takes its old stance and turns to stone again.
    T.pose(a, 'rest', 0.75); const lie = a.height - on, slide = Math.hypot(moveTo.x - V.x, moveTo.z - V.z) > 0.03, from = at.clone(), shift = moveTo.clone().sub(V).setY(0), spinning = Math.abs(turn(straight, 0, 1) - straight) > 0.15 && !fish, round = spinning ? 0.95 : 0.75; a.calm = true; a.steps = spinning; // it steps round on its stone; the feet settle last
    await Promise.all([gone, turned, s.over(round, (q) => { if (q > 0.76) a.steps = false; a.root.rotation.y = fish ? 0 : turn(straight, 0, smooth(clamp(q / (spinning ? 0.76 : 1)))); a.root.position.y = on + lie * smooth(q); })]);
    if (slide) { sound.slide(0.6); await s.over(0.6, (q) => { a.group.position.copy(from).addScaledVector(shift, smooth(q)); fresh.position.copy(V).addScaledVector(shift, smooth(q)); }); sound.land(1); }
    void killer;
  }
  // Life between the poses: breath, and loose parts that come after the body and swing past it when it stops. It is laid over the pose and taken off again before the next picture is worked out.
  const LOOSE = { head: ['chest', 0.5], neck: ['mount', 0.5], skirt: ['hips', 0.8], tail: ['hips', 0.9], tail2: ['tail', 0.9], b2: ['b1', 0.35], b3: ['b2', 0.4], b4: ['b3', 0.45], b5: ['b4', 0.5], b6: ['b5', 0.55], fluke: ['b6', 0.8], shield: ['foreL', 0.35], foreR: ['armR', 0.12], foreL: ['armL', 0.12] }, lq = new THREE.Quaternion(), lv = vec(), lw = vec();
  function plain(f) { for (const l of f.life?.values() || []) if (l.on && !l.o.userData.loose && l.o.quaternion.equals(l.set)) l.o.quaternion.copy(l.base); }
  function liven(f, dt, t) {
    f.life ||= new Map(); f.lively = (f.lively ?? 0) + ((f.calm || f.gone === true ? 0 : 1) - (f.lively ?? 0)) * (1 - Math.exp(-dt * 6)); if (dt <= 0) return; const A = f.lively, fast = f === run?.tools?.v ? 1.9 : 1.15;
    const put = (n, x, y, z) => { const o = f.all[n]; if (!o || o.userData.loose) return; let l = f.life.get(n); if (!l) f.life.set(n, (l = { o, base: new THREE.Quaternion(), set: new THREE.Quaternion() })); l.base.copy(o.quaternion); l.on = A > 0.002; if (!l.on) return; lv.set(x, y, z); const a = lv.length() * A; if (a > 1e-6) o.quaternion.multiply(lq.setFromAxisAngle(lv.normalize(), a)); l.set.copy(o.quaternion); };
    const b = Math.sin(t * fast * 2.1 + (f === run?.tools?.v ? 2 : 0)), add = {};
    for (const [n, [up, much]] of Object.entries(LOOSE)) { const o = f.all[n], P = f.all[up]; if (!o || !P || o.userData.loose || P.userData.loose) continue; f.sway ||= {}; const w = (f.sway[n] ||= { q: P.quaternion.clone(), a: vec(), v: vec() }); lq.copy(w.q).invert().multiply(P.quaternion); w.q.copy(P.quaternion); if (lq.w < 0) lq.set(-lq.x, -lq.y, -lq.z, -lq.w); lv.set(lq.x, lq.y, lq.z).multiplyScalar(2); if (lv.length() > 0.5) lv.setLength(0.5);
      w.a.addScaledVector(lv, -much); for (let left = Math.min(dt, 0.1); left > 1e-4; left -= 0.02) { const h = Math.min(left, 0.02); w.v.addScaledVector(w.a, -170 * h).multiplyScalar(Math.exp(-11 * h)); w.a.addScaledVector(w.v, h); } if (w.a.length() > 0.45) w.a.setLength(0.45); add[n] = w.a; }
    const Q = lean(f, dt); const tw = f.twist || 0; put('chest', -0.018 * b + Q.x, f.all.mount ? 0.5 * tw : tw, 0.006 * Math.sin(t * 0.9) + Q.z); /* the eyes stay level, neck and tail turn the other way */ const over = { head: [-0.6 * Q.x, -0.7 * tw, -0.6 * Q.z], neck: [0, -0.8 * tw, 0], tail: [0, -1.4 * tw, 0] }; for (const n in add) { const i = TAIL.indexOf(n), a = lw.copy(add[n]); if (over[n]) { a.x += over[n][0]; a.y += over[n][1]; a.z += over[n][2]; } put(n, a.x + (n === 'head' ? 0.014 * b : i >= 0 ? 0.045 * Math.sin(t * 2.2 - i * 0.7) : n === 'tail' ? 0.05 * Math.sin(t * 1.7) : 0), a.y, a.z + (i > 0 ? 0.03 * Math.sin(t * 1.4 - i * 0.6) : n === 'tail' ? 0.09 * Math.sin(t * 2.3) : n === 'tail2' ? 0.13 * Math.sin(t * 2.3 - 1) : 0)); }
  }
  // Cloaks and veils hang by their own weight: they trail behind a runner, swing on after a stop and never stand out like boards.
  // Cloth is a chain with weight: it hangs from the shoulders, trails behind, cannot pass through the back or the floor, and lies where it falls.
  function drape(f, time) { const o = f.all.cape, cloth = o?.userData.cloth; if (!cloth || o.userData.loose || f.gone === true || !(time > 0)) return; for (let left = Math.min(time, 0.1); left > 1e-4; left -= 1 / 60) hang(f, o, cloth, Math.min(left, 1 / 60)); }
  const link = new THREE.Vector3(), link2 = new THREE.Vector3();
  function hang(f, o, cloth, dt) {
    o.updateWorldMatrix(true, false); const k = o.matrixWorld.getMaxScaleOnAxis(), len = HEM / LINKS, hips = f.all.hips, rider = f.type === 'n' && !f.limp, under = s0()?.tools?.under;
    const home = (i) => o.localToWorld(link.set(0, -len * i, 0)), c = (f.cloth ??= { p: Array.from({ length: LINKS + 1 }, (_, i) => home(i).clone()), much: 0, dt }); c.was ??= c.p.map((p) => p.clone()); if (home(0).distanceTo(c.p[0]) > 0.6) c.p.forEach((p, i) => c.was[i].copy(p.copy(home(i))));
    hips.updateWorldMatrix(true, false); const legs = f.limp ? -0.12 : -0.12 - 0.38 * clamp((hips.matrixWorld.elements[5] / k - 0.86) / 0.12), keep = Math.exp(-dt * (f.limp ? 5 : 3.2)), same = dt / c.dt; c.dt = dt; const flat = f.limp && -o.matrixWorld.elements[9] < 0.25 * k, stiff = (f.limp ? 0.008 : 0.028) * Math.min(1, dt * 60) ** 2 /* like weight, it works through time: slow motion may not turn cloth into board */, neck = f.limp ? 0.06 : 0.5; // on the dead it is a rag; under a body that lies on its back it stays where it is
    for (let i = 1; i <= LINKS; i++) { const p = c.p[i], w = c.was[i]; link.copy(p).sub(w).multiplyScalar(same * keep); if (link.length() > 0.09) link.setLength(0.09); w.copy(p); p.add(link); p.y -= (f.limp || p.y < c.p[0].y ? 7.4 : 19) * dt * dt; }
    c.p[0].copy(home(0));
    for (let n = 0; n < 7; n++) for (let i = 1; i <= LINKS; i++) {
      const p = c.p[i], up = c.p[i - 1]; if (!n) { if (i > 1) p.lerp(link.copy(up).multiplyScalar(2).sub(c.p[i - 2]), stiff); else p.lerp(home(1), neck); } // thick cloth bends slowly, and lies flat on the shoulders
      link.copy(p).sub(up); const d = link.length() || 1e-6, e = (len * k - d) / d; if (i > 1) { p.addScaledVector(link, e * 0.5); up.addScaledVector(link, -e * 0.5); } else p.addScaledVector(link, e);
      o.worldToLocal(link2.copy(p)); if (!flat && link2.y > -0.3 && link2.z > 0.0 && link2.z < 0.16) { link2.z = 0; p.copy(o.localToWorld(link2)); }
      hips.worldToLocal(link2.copy(p)); if (!flat && link2.y < 0.14 && link2.y > legs && link2.z > -0.1 && link2.z < 0.14 && Math.abs(link2.x) < 0.25) { link2.z = -0.1; p.copy(hips.localToWorld(link2)); } if (rider && link2.y < 0.03 && link2.z > -0.44) { link2.y = 0.03; link2.z -= 0.004; p.copy(hips.localToWorld(link2)); if (!n) c.was[i].lerp(p, 0.5); } // it lies over the back of the horse
      const y = (under ? under(p.x, p.y, p.z) : 0.004) + 0.014; if (p.y < y) { p.y = y; p.x += (c.was[i].x - p.x) * 0.25; p.z += (c.was[i].z - p.z) * 0.25; c.was[i].y = Math.max(c.was[i].y, y); }
    }
    c.much += ((f.calm ? 0 : 1) - c.much) * (1 - Math.exp(-dt * (f.calm ? 7 : 5)));
    let rx = 0, rz = 0; for (let i = 0; i <= LINKS; i++) { // each link points halfway between its two neighbours
      o.worldToLocal(link.copy(c.p[Math.min(LINKS, i + 1)])).sub(o.worldToLocal(link2.copy(c.p[Math.max(0, i - 1)]))).normalize(); if (!i) link.lerp(link2.set(0, -1, 0), 0.6).normalize(); if (link.lengthSq() > 0.5) { rx = Math.atan2(-link.z, -link.y); rz = Math.asin(clamp(link.x, -1, 1)); }
      o.worldToLocal(link2.copy(c.p[i])); link.set(0, -len * i, 0).lerp(link2, c.much); cloth.set(i, link, rx * c.much, rz * c.much);
    }
  }
  const s0 = () => run;

  // A pawn that reaches the last row dies for its promotion: a spike comes up through the floor, and the new piece rises in its place.
  async function promote({ pawn, piece, others, stones = [] }) {
    const s = (run = begin()), V = pawn.position.clone(), d = vec(Math.sin(pawn.rotation.y), 0, Math.cos(pawn.rotation.y)), r = TYPES[pawn.userData.design].base[0], [hue, color] = pawn.userData.color === 'w' ? [1, 0xffc070] : [0, 0x50ffb0];
    piece.visible = false; const side = approach(s, V.clone(), d, others, 1, 0.92); await s.over(0.7);
    const f = wake(pawn, pawn.userData.color), T = tools(s, f, f, d, side); s.tools = T; sound.crack(); s.shake = 0.012; await T.pose(f, 'guard', 0.5);
    // The floor trembles under it.
    sound.rubble(); T.pose(f, { ...POSES.p.flinch, head: [34, 0, 0], armR: [-20, 0, -50], foreR: [-50, 0, 0], armL: [-20, 0, 50], foreL: [-50, 0, 0] }, 0.35); let owed = 0;
    await s.over(0.8, (k) => { if (s.skipped) return; s.shake = 0.006 + 0.02 * k; f.root.position.x = 0.008 * Math.sin(s.t * 80) * k; if ((owed += 0.3 + k) > 2) { owed = 0; const a = Math.random() * 6.28, p = V.clone().add(vec(Math.cos(a) * r, 0.02, Math.sin(a) * r)); blood.dust(p, 2, 0.5, 0.09); blood.chips(p, 5, 0.9 + k, f.color === 'w'); } });
    const iron = warriorMaterial(f.color, world.u.time, world.blocks); spare.push(iron); const spike = T.prop('spike', stage, iron), shards = T.prop('shards', stage, iron); for (const o of [spike, shards]) { o.scale.setScalar(1.08); o.position.copy(V).setY(-2); o.rotation.y = Math.random() * 6; }
    // Up through the stone and out at the neck.
    sound.whoosh(); s.over(0.09, (k) => { spike.position.y = -1.62 + 1.62 * k; }); s.over(0.2, (k) => { shards.position.y = -0.3 + 0.3 * soft(k); }); await s.over(0.05);
    T.hit(1.5, 0.75); s.shake = 0.08; if (blood.on) iron.userData.own.uBlood.value = 0.85; const c = T.mid(); T.gush(c, UP, 1.3); T.gush(c.clone().addScaledVector(d, 0.1), d.clone().addScaledVector(UP, 0.5), 0.7); T.drop(side.clone().multiplyScalar(-0.9).addScaledVector(UP, 1.1)); T.wound(f, 'chest', 0, 0.12, 0.04, 0.09); T.jet(f, 'chest', 0, 0.12, 0.08, 2.4, 1.1); T.jet(f, 'chest', 0, 0.2, -0.05, 2, 1);
    if (!s.skipped) { blood.chips(V.clone().setY(0.12), 110, 2.2, f.color === 'w'); blood.dust(V.clone().setY(0.1), 14, 1.1, 0.14); }
    const y0 = f.root.position.y; s.over(0.12, (k) => { f.root.position.y = y0 + 0.3 * soft(k); });
    await T.pose(f, { 'hips@': [0, 0.5, 0], hips: [-12, 0, 0], chest: [-24, 0, 6], head: [-44, 12, 0], armR: [-20, 0, -78], foreR: [-20, 0, 0], armL: [-14, 0, 84], foreL: [-24, 0, 0], thighR: [16, 0, -12], shinR: [30, 0, 0], thighL: [-20, 0, 10], shinL: [44, 0, 0] }, 0.14, soft);
    // It hangs there and stops moving.
    await s.over(0.6, (k) => { f.root.position.y = y0 + 0.3 - 0.12 * k; if (!s.skipped && Math.random() < 0.5) blood.spray(where(f.all.chest, 0, 0, 0), vec(0, -1, 0), { count: 4, speed: 0.5, spread: 0.7, size: 0.009 }); });
    s.over(0.7, (k) => { f.root.position.y = y0 + 0.18 - 0.16 * smooth(k); }); await T.pose(f, { 'hips@': [0, 0.5, 0], hips: [8, 0, 0], chest: [16, 0, 8], head: [46, 0, 10], armR: [6, 0, -16], foreR: [-8, 0, 0], armL: [8, 0, 18], foreL: [-10, 0, 0], thighR: [4, 0, -8], shinR: [12, 0, 0], thighL: [-4, 0, 8], shinL: [18, 0, 0] }, 0.7);
    await s.over(0.25);
    // Light, and the change.
    sound.magic(1.4); const glow = s.each(() => { const a = s.t * 9; for (let i = 0; i < 3; i++) blood.magic(vec(V.x + Math.cos(a + i * 2.09) * 0.42, 0.1 + ((s.t * 1.3 + i * 0.4) % 1.3), V.z + Math.sin(a + i * 2.09) * 0.42), 2, 0.1, hue, { size: 0.02, life: 0.5 }); world.flash.color.set(color); world.flash.position.copy(V).setY(0.8).addScaledVector(side, 0.5); world.flash.intensity = 1.3; });
    await s.over(0.55); glow(); T.flashAt(V.clone().setY(0.9).addScaledVector(side, 0.5), color, 5, 0.9); sound.boom(0.8); s.wide = 1.25; s.lift = 0.22; s.shake = 0.06; if (!s.skipped) blood.magic(T.mid(), 150, 2.3, hue, { size: 0.018, life: 0.9 }); T.shatter(1.05, UP, 0.7);
    // The spike is dragged back down while the new piece grows out of the floor.
    const y1 = -1.7; s.over(0.45, (k) => { spike.position.y = y1 * strong(k); shards.position.y = -0.3 * k; });
    piece.position.copy(V).setY(-1.9); piece.visible = true; world.moved(); sound.slide(1); await s.over(1, (k) => { piece.position.y = -1.9 * (1 - soft(k)); if (!s.skipped && Math.random() < 0.4) { const a = Math.random() * 6.28; blood.dust(V.clone().add(vec(Math.cos(a) * 0.36, 0.05, Math.sin(a) * 0.36)), 2, 0.4, 0.1); } });
    piece.position.copy(V); sound.land(1); s.shake = 0.03; if (!s.skipped) blood.dust(V.clone().setY(0.08), 14, 0.9, 0.12); await s.over(0.2);
    await fall(s, f, [...stones, { x: V.x, z: V.z, r: TYPES[piece.userData.design]?.base[0] || 0.36 }]); pawn.removeFromParent(); await s.over(0.4); await retreat(s);
    const entry = s.entry; s.entry = null; finish(); return entry;
  }

  function finish() { run?.ends.forEach((e) => e()); if (run?.entry) remains.remove(run.entry); run = null; world.flash.intensity = 0; world.moved(); stage.clear(); sweep(); spare.splice(0).forEach((m) => m.dispose()); world.cinema = false; world.controls.enabled = true; blood.speed = 1; }

  // Build the sliced-body material before the first fight needs it, so that no fight stutters.
  const warm = new THREE.Group(); for (const c of 'wb') { const m = new THREE.Mesh(shapes['p-base'], warriorMaterial(c, world.u.time, world.blocks, true)); m.position.set(0, -50, 0); m.receiveShadow = true; const k = new THREE.SkinnedMesh(asSkin(shapes['p-base']), m.material); k.bindMode = 'detached'; k.bind(new THREE.Skeleton([new THREE.Bone()])); k.position.y = -50; k.receiveShadow = k.castShadow = true; warm.add(k); for (const cut of [false]) { const u = k.clone(); u.skeleton = k.skeleton; u.material = warriorMaterial(c, world.u.time, world.blocks, cut); warm.add(u); } warm.add(m); }
  warm.add(new THREE.Mesh(shapes['p-base'], new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: true }))); // the urumi
  { const m = sample(); m.position.y = -50; warm.add(m); } warm.traverse((m) => { m.frustumCulled = false; }); scene.add(warm); const R = world.renderer, was = R.getRenderTarget(); R.setRenderTarget(world.target || null); // the same kind of picture as in the game, or it would all be prepared again at the first strike
  const ready = R.compileAsync(warm, camera, scene); R.setRenderTarget(was); ready.catch(() => {}).finally(() => { world.moved(); let n = 0; const wait = () => (++n > 4 ? scene.remove(warm) : requestAnimationFrame(wait)); wait(); }); // drawn a few times, far below the floor; the programs stay in memory

  const shaken = vec(), look = vec(), v3 = vec(), q = new THREE.Quaternion(), n3 = vec();
  // Nobody stays frozen in the last inch of a blow: a fighter who has nothing to do for a moment takes his weight back and lets the weapon come out.
  const bare = (f) => { plain(f); unsoften(f); unplant(f); }; // the pose alone, without breath, softness and footwork
  function settle(s, f) { if (f === s.tools.v || f.calm || f.gone === true || f.limp || !f.flow || isBeast(f.design) || still(f.design) || limbless(f.design) || f.type === 'r' || f.eased === f.anim || s.t - f.flow.t < 0.3 || s.t - (f.reached ?? -9) < 0.4) return; s.tools.pose(f, 'guard', 1.2, (k) => 0.5 * smooth(k)); f.eased = f.anim; }
  function advance(real) {
    const s = run; if (!s) return;
    if (s.slow > 0) { s.slow -= real; if (s.slow <= 0) s.speed = 1; else if (s.slow < 0.2) s.speed = 0.13 + 0.87 * (1 - s.slow / 0.2); }
    const dt = real * s.speed; blood.speed = s.speed; s.t += dt; world.moved();
    if (s.tools) for (const f of [s.tools.a, s.tools.v]) bare(f);
    for (const j of [...s.jobs]) { if (!s.jobs.includes(j)) continue; j.t = Math.min(1, j.t + dt / j.sec); j.fn(j.t); if (j.t >= 1) { const i = s.jobs.indexOf(j); if (i >= 0) s.jobs.splice(i, 1); j.done(); } }
    for (const h of [...s.hooks]) if (s.hooks.includes(h)) h(dt);
    if (s.tools && !s.skipped) settle(s, s.tools.a);
    if (s.tools) for (const f of new Set([s.tools.a, s.tools.v])) { const whole = !s.skipped && !f.limp && f.gone !== true; if (whole && !(s.twins.length && f === s.tools.v)) { plant(f, dt, s.tools.ground, f.calm && !f.steps, (p, v) => { if (dt > 0 && p.y < 0.05) blood.dust(p, v > 1.2 ? 2 : 1, 0.14, 0.05); }); soften(f, dt); } drape(f, dt); if (whole && !still(f.design)) liven(f, dt, s.t); }
    // Where the victim is now, so that a body that goes limp keeps the speed it has.
    if (s.tools?.canFall && !s.tools.v.limp && !s.skipped && dt > 0 && !s.tools.v.gone) { const f = s.tools.v; f.track = { was: f.track?.now, now: createBody(f, null).p, dt }; }
    for (const l of s.loose) {
      if (l.rest || l.held) continue;
      const struck = dt > 0 ? tumble(l, dt, s.tools?.under || (() => 0), s.cuts) : 0;
      if (struck) {
        if (struck > 0.9 && s.t > (l.heard || 0)) { l.heard = s.t + 0.1; sound.thud(l.heavy ? 1 : 0.3); if (l.heavy) { s.shake = 0.03; blood.spray(l.o.position, UP, { count: 90, speed: 1.4, spread: 0.9, size: 0.009 }); blood.dust(l.o.position, 6, 0.5, 0.14); } blood.pool(l.o.position.x, l.o.position.z, (l.heavy ? 0.2 : 0.07) + 0.04 * Math.random(), l.heavy ? 0.9 : 0.5); }
      }
    }
    for (const c of s.cuts) { c.o.updateWorldMatrix(true, false); n3.copy(c.n).applyQuaternion(c.o.getWorldQuaternion(q)); const p = c.o.localToWorld(v3.copy(c.p)); c.m.userData.own.uCut.value.set(n3.x, n3.y, n3.z, -n3.dot(p)); }
    for (const j of s.jets) if ((j.left -= dt) > 0) {
      const beat = 0.45 + 0.55 * Math.max(0, Math.sin(s.t * 17)) ** 2, o = j.f.all[j.joint]; j.owed = (j.owed || 0) + dt * 420 * beat;
      const n = Math.floor(j.owed); j.owed -= n; if (!n) continue;
      const p = where(o, j.x, j.y, j.z), dir = where(o, j.x * 2, j.y + 0.3, j.z * 6).sub(p).normalize();
      blood.spray(p, dir, { count: n, speed: j.power * beat * Math.min(1, j.left + 0.3), spread: 0.15, size: 0.0088, amount: 0.4 });
    }
    if (s.camera) {
      const c = s.camera, drift = Math.min(1, s.t / 7), e = 1 - Math.exp(-real * 2.6); s.shake *= Math.exp(-real * 7); s.wideNow += (s.wide - s.wideNow) * e; s.liftNow += (s.lift - s.liftNow) * e;
      shaken.set(Math.sin(s.t * 91), Math.sin(s.t * 77 + 1), Math.sin(s.t * 83 + 2)).multiplyScalar(s.shake);
      n3.copy(s.look); n3.y += s.liftNow; v3.copy(c.to).sub(s.look).multiplyScalar(s.wideNow).add(s.look).addScaledVector(c.d, (c.front ? -0.5 : 0.75) * drift).addScaledVector(c.side, -0.35 * drift);
      camera.position.lerpVectors(c.from, v3, c.k).add(shaken); look.lerpVectors(c.lookFrom, n3, c.k); camera.lookAt(look);
    }
  }

  return {
    // A fault inside a fight, wherever it happens, ends this promise instead of stopping the picture.
    play: (o) => new Promise((done, fail) => { play(o).then(done, fail); run.fail = fail; }),
    promote: (o) => new Promise((done, fail) => { promote(o).then(done, fail); run.fail = fail; }),
    remains, swim, rippling,
    // Those that have a way of their own to go: gives the time, the steps and the end of it, or nothing.
    travel: (m, to) => (swims(m.userData.design) ? swim(m, to) : still(m.userData.design) ? jump(m, to) : null), travels: (m) => swims(m.userData.design) || still(m.userData.design),
    figure: (type, material, pose) => { const f = buildFigure(shapes, type, material); if (pose) easeToPose(f.all, type, snapshot(f.all), pose, 1); return f; },
    forms: formsOf, weapon: (design) => TYPES[design].arm,
    moves: (design, victim) => killsOf(design, victim[0]),
    arms: (design) => ['wpn', 'wpnL', 'shield', 'gun'].filter((j) => TYPES[design].joints[j]?.[4] && !(j === 'gun' && design[0] === 'r')).length, // the gun of a tower stays inside it
    set closeUp(on) { closeUp = on; },
    get bodies() { return run?.tools ? { a: run.tools.a, v: run.tools.v, t: run.t, under: run.tools.under } : null; }, // for the tests
    get active() { return !!run; }, get now() { return run; }, get spot() { return run?.tools && !run.tools.v.gone ? run.tools.mid() : null; }, get filming() { return !!run?.home; },
    skip() { const s = run; if (!s || s.skipped) return; s.skipped = true; s.speed = 1; blood.speed = 1; s.loose.length = 0; s.hooks.length = 0; s.jets.length = 0; for (const j of s.jobs.splice(0)) { j.fn(1); j.done(); } },
    // Undo or a new game in the middle of a fight.
    abort() { for (const w of [...swimming]) w.done(); const s = run; if (!s) return; if (s.home) { camera.position.copy(s.home.p); camera.quaternion.copy(s.home.q); } (s.hidden || []).forEach((m) => (m.visible = true)); finish(); },
    update(real) { try { advance(real); } catch (e) { const s = run; if (!s) throw e; this.abort(); s.fail(e); } },
  };
}
