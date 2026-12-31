// A crow of black marble with gold in its cracks. It watches the game, moves about the courtyard,
// and once in a while clears away one of the fallen: it eats the body or carries it off in its bill. Weapons it leaves.
import * as THREE from 'three';
import { NOISE, noiseTexture } from './noise.js';
import * as sound from './sound.js';

const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + (b - a) * Math.random(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t) => t * t * (3 - 2 * t), angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)), SIZE = 8.2, SHIN = 0.1, TARSUS = 0.11;

function marble() {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tNoise = noiseTexture;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux; varying vec4 vAux; varying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAux=aux; vObj=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vAux; varying vec3 vObj; ${NOISE}
        // Hair-fine barbs along the feathers, seen from near only.
        float strand(vec3 p){ float near=smoothstep(.0016,.0004,length(fwidth(p))); return near<=0.?0.:near*(vn(vec3(p.x*620.,p.y*620.,p.z*70.))-.5)*2.; }
        // A crack of the same width everywhere: the noise is turned into a real distance from the line.
        float crack(vec3 q,float w){ q+=1.9*vec3(fbm(q,3),fbm(q+4.7,3),fbm(q+9.1,3)); float f=vn(q)-.5,g=length(fwidth(q))*1e-5+length(vec2(dFdx(f),dFdy(f))),px=length(vec2(length(dFdx(vObj)),length(dFdy(vObj)))); float d=abs(f)/g*px*.7; float w1=max(w,px*.75); return (1.-smoothstep(w1*.5,w1,d))*mix(.45,1.,w/w1); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gold=crack(vObj*5.2+3.,.0017)*smoothstep(.56,.66,vn(vObj*6.+7.)); // a few thin veins, not a net
        gold=max(gold,smoothstep(.4,.6,vAux.z)); float ao=vAux.x;
        vec3 black=mix(vec3(.0045,.0048,.006),vec3(.030,.032,.037),smoothstep(.45,.8,fbm(vObj*13.,3))); black*=mix(.35,1.,ao); black+=vec3(.05,.054,.06)*crack(vObj*9.+21.,.0011)*.7; // pale hairlines, as black marble has
        black*=1.+.55*strand(vObj);
        diffuseColor.rgb=mix(black,vec3(.95,.56,.17)*(.75+.5*vn(vObj*90.)),gold);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.24,gold);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gold;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float st=strand(vObj)*(1.-gold)*(1.-vAux.w); vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition); vec3 g=(dFdx(st)*cross(dy,normal)+dFdy(st)*cross(normal,dx))/(dot(dx,cross(dy,normal))+1e-9); g*=.0011; normal=normalize(normal-g*min(1.,.5/(length(g)+1e-5))); }')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{ float v=min(.45,1.1*length(fwidth(normal))); material.roughness=min(1.,material.roughness+v); material.clearcoatRoughness=min(1.,material.clearcoatRoughness+v); } // no glitter on fine feathers')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.16,.08,.018)*gold;') // the gold keeps a faint glint in the dark courtyard
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; clearcoatSpecularIndirect*=ao*ao*.7;');
  };
  return m;
}

export function createCrow(world, shapes, { remains, stones, calm }) {
  const { blood } = world, mat = marble(), root = new THREE.Group(), body = new THREE.Group(); root.scale.setScalar(SIZE); root.add(body); const stage = new THREE.Group(); stage.add(root); world.scene.add(stage);
  const part = (name, parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(), m = new THREE.Mesh(shapes[name], mat); m.castShadow = m.receiveShadow = true; g.add(m); g.position.set(x, y, z); parent.add(g); return g; };
  part('crowBody', body); const neck = part('crowHead', body, 0, 0.066, 0.155), jaw = part('crowJaw', neck, 0, 0.0545, 0.085), tail = part('crowTail', body, 0, 0.012, -0.185);
  neck.scale.setScalar(1.14); const wings = [1, -1].map((side) => { const hold = new THREE.Group(); hold.scale.x = side; hold.position.set(side * 0.062, 0.036, 0.085); body.add(hold); const inner = part('crowInner', hold), outer = part('crowOuter', inner, 0.27, 0, 0.004), fold = part('crowFold', hold, 0.018, -0.022, -0.05); inner.rotation.order = outer.rotation.order = 'YZX'; return { side, inner, outer, fold }; });
  const legs = [1, -1].map((side) => { const shin = part('crowShin', root), tarsus = part('crowTarsus', shin, 0, -SHIN, 0), toes = part('crowToes', tarsus, 0, -TARSUS, 0); return { side, shin, tarsus, toes }; });

  // The pose is a handful of numbers that glide towards their goals.
  const now = { tilt: -0.55, high: 0.235, spread: 0, air: 0, look: 0, turn: 0, roll: 0, jaw: 0, bank: 0, fan: 1, hang: 0, fore: 0 }, goal = { ...now }, rate = { look: 16, turn: 16, roll: 12, jaw: 30, spread: 13, air: 9, tilt: 12, high: 16, bank: 6, fan: 8, hang: 9, fore: 12 };
  let beat = 0, power = 0, t = 0, act = null, shadow = 0, gaze = null, gazeFor = 0, meal = 45, scared = 0; const at = root.position, last = vec(9, 9, 9), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), X = vec(1, 0, 0), p = vec();

  function place(dt) {
    for (const k in now) now[k] += (goal[k] - now[k]) * (1 - Math.exp(-dt * rate[k]));
    const s = Math.sin(beat), lag = Math.sin(beat - 0.9), rise = Math.max(0, Math.cos(beat)), breath = 0.0025 * Math.sin(t * 2.4) * (1 - now.air);
    body.position.set(0, now.high + breath - 0.022 * s * power * now.air, now.fore); body.rotation.set(now.tilt, 0, now.bank, 'YXZ');
    neck.quaternion.copy(qa.setFromAxisAngle(X, -now.tilt)).multiply(qb.setFromEuler(e.set(now.look, now.turn, now.roll))); jaw.rotation.x = 0.03 + now.jaw;
    tail.rotation.x = -0.12 * now.tilt + 0.25 * now.hang * now.air - 0.05 * s * power; tail.scale.x = now.fan;
    const open = now.spread > 0.22;
    for (const w of wings) {
      w.inner.visible = open; w.fold.visible = !open; const k = clamp((now.spread - 0.15) / 0.85), shut = 1 - k;
      w.inner.rotation.set(-0.1 * s * power, 1.25 * shut + 0.05 + 0.16 * rise * power, 0.12 + 0.62 * s * power - 0.1 * shut); w.outer.rotation.set(0.16 * lag * power, 0.75 * shut + 0.1 + 0.42 * rise * power, 0.06 + 0.42 * lag * power); w.inner.scale.setScalar(0.55 + 0.45 * k);
    }
    for (const l of legs) {
      l.shin.position.set(l.side * 0.043, -0.062, -0.012).applyAxisAngle(X, now.tilt * (1 - 0.35 * (1 - now.air))).add(body.position);
      const dy = Math.max(0.03, l.shin.position.y - 0.013), dz = 0.026 - l.shin.position.z, D = Math.min(SHIN + TARSUS - 0.002, Math.hypot(dy, dz)), hip = Math.acos(clamp((SHIN * SHIN + D * D - TARSUS * TARSUS) / (2 * SHIN * D), -1, 1)) - Math.atan2(dz, dy), knee = -(Math.PI - Math.acos(clamp((SHIN * SHIN + TARSUS * TARSUS - D * D) / (2 * SHIN * TARSUS), -1, 1)));
      const a = now.air, down = now.hang; l.shin.rotation.x = hip + ((1.15 + now.tilt) * (1 - down) - 0.15 * down - hip) * a; l.tarsus.rotation.x = knee + ((0.2 - 0.5 * down) - knee) * a; l.toes.rotation.x = -(l.shin.rotation.x + l.tarsus.rotation.x) * (1 - a) + (0.9 - 0.55 * down) * a; l.shin.rotation.z = l.side * 0.05;
    }
    // Its shadow is redrawn only while it really moves, every other picture.
    if (last.distanceToSquared(at) > 4e-4 || power > 0.05 || Math.abs(goal.tilt - now.tilt) > 0.08) { if (++shadow % 2) { world.moved(); last.copy(at); } }
  }

  // ---- What it can do; every action runs a little further on each picture ----
  // Next to the board it is as large as a real crow beside a real chess set: S is its size, distances below are in squares.
  const S = SIZE, STAND = { tilt: -0.5, high: 0.24 }, OVER = { tilt: -0.1, high: 0.264 }; // OVER: high on its legs, above the statues
  let dt = 0, over = false, placed = false, moved = 0, floor = 0, idle = 0; const facing = (q) => Math.atan2(q.x - at.x, q.z - at.z), rest = () => Object.assign(goal, over ? OVER : STAND, { look: 0, turn: 0, roll: 0, jaw: 0, fore: 0 });
  function* wait(sec, each) { for (let k = 0; k < sec; k += dt) { each?.(k / sec); yield; } }
  function* turnTo(q, exact = 0.4) { // in little hops, as crows do
    let d = angle(facing(q) - root.rotation.y); while (Math.abs(d) > exact) { const y0 = root.rotation.y, s = clamp(d, -0.8, 0.8); yield* wait(0.2, (k) => { root.rotation.y = y0 + s * smooth(k); at.y = floor + 0.03 * S * Math.sin(Math.PI * k); }); root.rotation.y = y0 + s; at.y = floor; sound.claws(0.5); d = angle(facing(q) - root.rotation.y); yield* wait(0.07); }
  }
  function* hopTo(q) {
    yield* turnTo(q);
    for (let n = 0; n < 8; n++) {
      const l = Math.hypot(q.x - at.x, q.z - at.z); if (l < 0.05) return; const from = at.clone(), step = Math.min(l, 0.3 * S), to = from.clone().add(p.set(q.x - at.x, 0, q.z - at.z).multiplyScalar(step / l)), y0 = root.rotation.y, dy = l > 0.6 ? angle(facing(q) - y0) : 0;
      goal.high = 0.2; goal.tilt = -0.3; yield* wait(0.1); goal.high = 0.245; const up = 0.04 * S + 0.1 * step; yield* wait(0.2 + 0.05 * step, (k) => { at.lerpVectors(from, to, k); at.y = 4 * up * k * (1 - k); root.rotation.y = y0 + dy * k; }); at.copy(to).setY(0); sound.claws(1); goal.high = 0.205; yield* wait(0.08); rest(); yield* wait(rnd(0.08, 0.3));
    }
  }
  // Flies along a smooth line through the points; carry runs on every picture.
  function* fly(points, { fast = 10, carry, land = true } = {}) {
    const a = at.clone(), first = points[0].clone().sub(a).setY(0).normalize(), end = points.at(-1), prev = points.length > 1 ? points.at(-2) : a, into = end.clone().sub(prev).setY(0).normalize();
    const line = new THREE.CatmullRomCurve3([a, a.clone().addScaledVector(first, 1.3).setY(a.y + 2.8), ...points.slice(0, -1), ...(land ? [end.clone().addScaledVector(into, -2).setY(end.y + 2.7)] : []), end], false, 'centripetal'); line.arcLengthDivisions = 80;
    const len = line.getLength(), tan = vec(); let gone = 0, v = 2.5, turn = 0, wing = 1.1, flap = 0; goal.high = 0.17; goal.tilt = -0.2; goal.fore = 0; yield* wait(0.13); goal.spread = goal.air = 1; goal.look = goal.turn = goal.roll = goal.hang = 0; goal.high = 0.24; let y1 = root.rotation.y;
    while (gone < len) {
      const left = len - gone, slow = land ? clamp(0.24 + left / 6.5, 0.24, 1) : 1; v += (fast * slow - v) * (1 - Math.exp(-dt * 2.6)); gone = Math.min(len, gone + v * dt); const u = gone / len; line.getPointAt(u, at); line.getTangentAt(Math.min(0.999, u), tan);
      const want = Math.hypot(tan.x, tan.z) > 0.05 ? Math.atan2(tan.x, tan.z) : y1, d = angle(want - y1) * (1 - Math.exp(-dt * 6)); y1 += d; root.rotation.y = y1; turn += (d / Math.max(dt, 1e-3) - turn) * 0.1; goal.bank = clamp(-turn * 0.32, -0.8, 0.8);
      const near = land && left < 3.4, early = gone < 4.5, pace = near ? 4 : early ? 3.8 : 2.8; goal.tilt = near ? -0.95 : clamp(-tan.y * 0.75, -0.7, 0.55); goal.fan = near ? 1.9 : 1.25; if (near) goal.hang = 1; goal.look = near ? 0.4 : 0.05;
      const cruise = !early && !near && tan.y < 0.12; wing += ((cruise && Math.sin(t * 1.9) > 0.1 ? 0.12 : near ? 0.85 : early ? 1.1 : 0.8) - wing) * (1 - Math.exp(-dt * 6)); power = wing;
      beat += dt * 6.283 * pace; if ((flap += dt * pace) > 1) { flap -= 1; if (wing > 0.4) sound.flap(wing); }
      carry?.(); yield;
    }
    if (!land) return; at.copy(end); floor = end.y; goal.air = goal.hang = goal.bank = 0; goal.high = 0.18; goal.tilt = -0.3; sound.claws(1.4); yield* wait(0.12, (k) => { power = wing * (1 - k); }); power = 0; beat = 0; goal.spread = 0; goal.fan = 1; rest(); yield* wait(0.3);
  }
  const bound = vec(); // where it is going
  function* flyTo(q, step = false) { const d = Math.hypot(q.x - at.x, q.z - at.z); over = step; bound.copy(q); yield* fly([at.clone().lerp(q, 0.5).setY(Math.max(floor, q.y) + clamp(3.2 + 0.14 * d, 3.4, 5)), q.clone()]); }
  function* round(q) { // a turn above the courtyard before it settles, on the far side of the board
    const c = eye(), dir = Math.random() < 0.5 ? 1 : -1, pts = [], mx = -c.x * 2.5, mz = -c.y * 2.5, a0 = Math.atan2(at.x - mx, at.z - mz); for (let i = 1, n = Math.ceil(rnd(5, 9)); i <= n; i++) { const a = a0 + dir * i * 0.9, r = rnd(5, 6.5); pts.push(vec(mx + Math.sin(a) * r, rnd(4.2, 6), mz + Math.cos(a) * r)); }
    over = false; yield* fly([...pts, q.clone()], { fast: 11 });
  }
  function* caw() { goal.tilt = -0.2; goal.look = -0.12; yield* wait(0.14); for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++) { sound.caw(); goal.jaw = 0.42; goal.tilt = 0.02; yield* wait(0.28); goal.jaw = 0; goal.tilt = -0.2; yield* wait(0.18); } rest(); }
  function* preen() { const s = Math.random() < 0.5 ? 1 : -1; goal.turn = 2.1 * s; goal.look = 0.5; goal.roll = 0.3 * s; yield* wait(0.4); for (let i = 0; i < 5; i++) { goal.look = 0.62; yield* wait(0.1); goal.look = 0.42; yield* wait(0.13); } rest(); yield* wait(0.3); }
  // Birds hold their eyes still and then turn the head all at once.
  function* watch(sec, away = false) { // away: it may sit where the player does not see it
    for (let left = sec; left > 0 && !scared && !(!away && !calm && t > moved && (blocks(at) || (!world.fighting?.() && unseen(at) > 0.25)));) {
      const h = rnd(0.45, 1.5); left -= h; const q = gazeFor > 0 && gaze ? gaze : Math.random() < 0.75 ? p.set(rnd(-3, 3), 0.5, rnd(-3, 3)) : world.camera.position; let a = angle(facing(q) - root.rotation.y);
      if (Math.abs(a) > 1.5) { yield* turnTo(q.clone()); a = angle(facing(q) - root.rotation.y); } goal.turn = clamp(a, -1.5, 1.5); goal.look = clamp(-Math.atan2(q.y - 0.38 * S, Math.hypot(q.x - at.x, q.z - at.z)), -0.5, 0.7); goal.roll = Math.random() < 0.35 ? rnd(-0.5, 0.5) : 0; yield* wait(h);
    }
    rest();
  }

  // ---- Places ----
  const free = (q, r) => { let c = 9; for (const s of stones()) c = Math.min(c, Math.hypot(q.x - s.x, q.z - s.z) - s.r - r); return c; };
  const eye = () => { const c = new THREE.Vector2(world.camera.position.x, world.camera.position.z), l = c.length(); return l > 2.5 ? c.divideScalar(l) : c.set(0, 0); }; // where the player looks from; nothing when straight above
  const blocks = (q) => { const c = eye(); return (q.x * c.x + q.z * c.y) / (Math.hypot(q.x, q.z) + 0.01) > 0.5; }; // it would stand between the player and the board
  const off = (q, h) => { p.set(q.x, q.y + h, q.z).project(world.camera); return Math.max(0, Math.abs(p.x) - 0.9) + Math.max(0, Math.abs(p.y) - 0.94) + (innerWidth > 760 && ((p.x > 0.62 && p.y > 0.15) || (p.x < -0.72 && p.y < -0.25)) ? 0.3 : 0); }; // not behind the list of moves or the buttons either
  const unseen = (q) => off(q, 0.2) + off(q, 0.42 * S);
  function perch(far = 0) {
    let best = null, score = -99; const c = eye(), low = (world.pillars?.low || []).filter((q) => q.distanceTo(at) > 1 && unseen(q) < 0.25 && !blocks(q));
    if (low.length && Math.random() < 0.6) return low[Math.floor(Math.random() * low.length)].clone(); // on a pillar
    for (let i = 0; i < 60; i++) {
      const s = i % 4, k = rnd(-3, 3), o = rnd(6.1, 7.2), q = s < 2 ? vec(s ? o : -o, 0, k) : vec(k, 0, s === 2 ? -o : o), view = Math.max(0, (q.x * c.x + q.z * c.y) / Math.hypot(q.x, q.z) - 0.15);
      const v = 0.6 * Math.random() - 12 * view - 4 * Math.min(1.5, unseen(q)) - (free(q, 0.7) < 0 || (world.pillars?.low || []).some((l) => Math.hypot(l.x - q.x, l.z - q.z) < 1.9) ? 2 : 0) + (q.distanceTo(at) > far ? 0.6 : 0); if (v > score) { score = v; best = q; }
    }
    return best;
  }
  const REACH = 0.327 * S; // how far in front of its feet the bill comes down
  // Where to stand to reach a place on the board: feet on bare squares, no tall statue under the belly, and not in the player's way.
  function stance(x, z) {
    let best = null, score = -99; const c = eye(), all = stones();
    for (let k = 0; k < 28; k++) for (const D of [0.94, 1, 1.1]) {
      const a = (k / 28) * 6.283, dx = Math.sin(a), dz = Math.cos(a), q = vec(x - dx * D * REACH, 0, z - dz * D * REACH); let v = -1.6 * ((q.x - x) * c.x + (q.z - z) * c.y) / REACH - 0.03 * q.distanceTo(at);
      for (const s of [1, -1]) { let room = 0.15; for (const o of all) room = Math.min(room, Math.hypot(q.x + dz * s * 0.043 * S + dx * 0.04 * S - o.x, q.z - dx * s * 0.043 * S + dz * 0.04 * S - o.z) - o.r - 0.3); v += 8 * room; }
      for (const o of all) { const along = (o.x - q.x) * dx + (o.z - q.z) * dz, side = Math.abs((o.x - q.x) * dz - (o.z - q.z) * dx); if (o.h > 1.15 && side < 0.8 && along > -0.3 * S && along < 0.2 * S) v -= 2 * (o.h - 1.15); }
      if (v > score) { score = v; best = q; }
    }
    return best;
  }

  // ---- The meal ----
  const tip = new THREE.Vector3(), bill = () => neck.localToWorld(tip.set(0, 0.048, 0.165)); // the place between the ends of the bill
  const bodies = (en) => (remains.has(en) ? en.items.filter((i) => !i.weapon) : []);
  function* go(i) { const q = stance(i.x, i.z), l = Math.hypot(q.x - at.x, q.z - at.z); if (l > 0.5) { if (over && l < 2.2) yield* hopTo(q); else yield* flyTo(q, true); } over = true; rest(); yield* turnTo(vec(i.x, 0, i.z), 0.04); }
  // The bill comes down on a piece.
  function* stoop(i) { goal.tilt = 0.78; goal.look = 1; goal.high = 0.235; goal.turn = goal.roll = 0; goal.fore = clamp((Math.hypot(i.x - at.x, i.z - at.z) - REACH) / S, -0.07, 0.07); goal.jaw = 0.3; yield* wait(0.3); }
  function morsel(en, i) { const m = vec(i.x, 0.12, i.z); sound.peck(); blood.spray(m, vec(0, 1, 0), { count: 60, speed: 1.3, spread: 0.8, size: 0.009, amount: 0.5 }); blood.chips(m, 16, 1, en.color === 'w'); }
  // Takes a piece in its bill, with whatever lies right beside it. Gives back what holds them there.
  function grip(en, i, wide) {
    const load = bodies(en).filter((x) => x === i || Math.hypot(x.x - i.x, x.z - i.z) < wide), start = load.map((x) => x.o.position.clone()); let held = 0; load.forEach((x) => { x.held = true; }); morsel(en, i); goal.jaw = 0.12;
    return { load, hold(size = 1) { held = Math.min(1, held + dt * 7); if (!remains.has(en)) return; const b = bill(); load.forEach((x, n) => { const a = n * 2.4, l = n ? 0.16 * size : 0; p.set(b.x + Math.sin(a) * l, b.y - (0.12 + 0.06 * n) * size, b.z + Math.cos(a) * l); x.o.position.lerpVectors(start[n], p, smooth(held)); x.o.scale.setScalar(size); remains.follow(x); }); }, gone() { load.forEach((x) => { if (remains.has(en)) remains.drop(en, x); }); } };
  }
  const nearest = (en) => bodies(en).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0];
  function* eat(en) {
    sound.caw();
    for (let i; (i = nearest(en));) {
      yield* go(i); if (!remains.has(en)) break; const bites = i.r > 0.3 ? 3 : i.r > 0.17 ? 2 : 1;
      for (let k = 1; k <= bites; k++) { // tears at the large pieces first
        yield* stoop(i); if (!remains.has(en)) break; remains.bite(i, at, 0.17 * k); morsel(en, i); goal.jaw = 0; goal.turn = rnd(-0.3, 0.3); goal.roll = rnd(-0.4, 0.4); yield* wait(0.14); goal.tilt = 0.1; goal.look = 0.3; yield* wait(rnd(0.2, 0.35)); goal.jaw = 0.2; goal.look = -0.3; yield* wait(0.12); goal.jaw = 0; yield* wait(rnd(0.12, 0.4));
      }
      if (!remains.has(en)) break; yield* stoop(i); if (!remains.has(en)) break;
      const g = grip(en, i, 0.45); yield* wait(0.12, () => g.hold()); goal.tilt = -0.35; goal.look = -0.1; goal.high = 0.262; goal.fore = 0; yield* wait(0.42, () => g.hold()); if (Math.random() < 0.6) for (const s of [1, -1, 0]) { goal.roll = 0.5 * s; yield* wait(0.1, () => g.hold()); } // shakes it
      goal.look = -0.95; goal.jaw = 0.34; yield* wait(0.2, () => g.hold()); yield* wait(0.3, (k) => g.hold(1 - 0.9 * k)); g.gone(); sound.gulp(); goal.jaw = 0; yield* wait(0.2); goal.look = -0.7; yield* wait(0.12); goal.look = -0.95; yield* wait(0.12); rest(); yield* wait(rnd(0.1, 0.35)); // tossed back and swallowed
    }
    yield* wait(0.4); yield* flyTo(perch(3)); yield* caw();
  }
  // It drops in, takes what lies together in its bill, and is gone over the roofs; then it comes back for the rest.
  function* carryOff(en) {
    for (let i; (i = bodies(en).sort((a, b) => b.r - a.r)[0]);) {
      yield* go(i); if (!remains.has(en)) break; yield* stoop(i); if (!remains.has(en)) break;
      const g = grip(en, i, 1.2); yield* wait(0.15, () => g.hold()); goal.tilt = -0.2; goal.look = 0.1; goal.fore = 0; yield* wait(0.4, () => g.hold());
      const c = eye(), out = Math.atan2(-c.x, -c.y) + rnd(-1.1, 1.1), way = (r, h) => vec(Math.sin(out) * r, h, Math.cos(out) * r); over = false; yield* fly([way(6, 5.5).add(p.copy(at).setY(0).multiplyScalar(0.4)), way(14, 11), way(27, 14)], { fast: 13, land: false, carry: () => g.hold() });
      g.gone(); power = 0; root.visible = false; yield* wait(rnd(1.5, 3.5)); const back = out + rnd(-0.7, 0.7); at.set(Math.sin(back) * 26, 13, Math.cos(back) * 26); root.rotation.y = back + Math.PI; root.visible = true;
    }
    root.visible = true; yield* flyTo(perch()); yield* caw();
  }
  const release = () => { remains.free(); over = false; }; // whatever it held falls back into place
  function* live() {
    for (;;) {
      yield; // whatever happens below, the picture always goes on
      if (calm && (blocks(at) || unseen(at) > 0.25) && t > moved) { moved = t + 3; at.copy(perch()); floor = at.y; root.rotation.y = Math.atan2(-at.x, -at.z); world.moved(); }
      if (scared) { scared = 0; yield* flyTo(perch(3)); yield* watch(3); continue; }
      if (!calm && t > moved && (blocks(at) || (!world.fighting?.() && unseen(at) > 0.25))) { moved = t + 3; const q = perch(); if (blocks(at) || unseen(q) < unseen(at) - 0.15) { yield* flyTo(q); continue; } }
      const food = calm ? [] : remains.meals();
      if (food.length && meal <= 0 && !world.fighting?.()) { meal = rnd(12, 26); const en = food[Math.floor(Math.random() * food.length)]; if (en.big || Math.random() < 0.55) yield* eat(en); else yield* carryOff(en); continue; }
      yield* watch(calm ? 6 : rnd(3, 8)); if (calm || scared || (food.length && meal <= 0)) continue; const x = Math.random();
      if (x < 0.13 && world.pillars?.ledge.length && !world.fighting?.()) { const l = world.pillars.ledge, q = l[Math.floor(Math.random() * l.length)].clone(); yield* flyTo(q); for (const end = t + rnd(9, 20); t < end && !scared && !(meal <= 0 && remains.meals().length);) yield* watch(2, true); yield* flyTo(perch(3)); } // up on the ledge of the colonnade
      else if (x < 0.25 && !floor) { const q = at.clone(); if (Math.abs(q.x) > Math.abs(q.z)) q.z = clamp(q.z + rnd(-2, 2), -3.2, 3.2); else q.x = clamp(q.x + rnd(-2, 2), -3.2, 3.2); if (free(q, 0.7) > 0 && !blocks(q) && off(q, 1) < 0.1) yield* hopTo(q); } else if (x < 0.42) yield* preen(); else if (x < 0.54) yield* caw(); else if (x < 0.74) yield* flyTo(perch(3)); else if (x < 0.84 && !world.fighting?.()) yield* round(perch());
    }
  }

  act = live(); const start = (a) => { release(); rest(); root.visible = true; act = a; };
  return {
    root,
    // A statue moves from a to b. If the crow stands over the board near there, it takes off.
    see(stone, a, b, near = 3.2) { gaze = stone.position; gazeFor = 7; idle = 0; const l = p.subVectors(b, a).lengthSq(), k = l ? clamp(((at.x - a.x) * p.x + (at.z - a.z) * p.z) / l) : 0; const k2 = l ? clamp(((bound.x - a.x) * p.x + (bound.z - a.z) * p.z) / l) : 0; if (over && !calm && Math.min(Math.hypot(a.x + p.x * k - at.x, a.z + p.z * k - at.z), Math.hypot(a.x + p.x * k2 - bound.x, a.z + p.z * k2 - bound.z)) < near) { start(live()); scared = 1; meal = Math.max(meal, rnd(5, 9)); } },
    // The board is set up anew: whatever it was doing there is over.
    reset() { if (!over) return; start(live()); scared = 1; meal = Math.max(meal, 6); },
    // Used by the tests, and to look at it.
    send(what, en) { start((function* () { if (what === 'eat') yield* eat(en); else if (what === 'carry') yield* carryOff(en); else if (what === 'round') yield* round(perch(3)); else if (what === 'caw') yield* caw(); else yield* flyTo(perch(3)); yield* live(); })()); },
    wait(sec) { meal = sec; }, get hungry() { return meal; },
    update(d) { if (!placed) { placed = true; at.set(-6.6, 0, -1); at.copy(perch()); floor = at.y; root.rotation.y = Math.atan2(-at.x, -at.z); } if (!world.filming?.()) stage.visible = true; else if (at.distanceTo(world.camera.position) < 7.5) stage.visible = false; dt = d; t += d; gazeFor -= d; if (remains.count && !world.fighting?.()) { idle += d; meal -= d * (idle > 2 ? 4 : 1); /* while a player thinks, it grows bold */ } act.next(); place(d); },
  };
}
