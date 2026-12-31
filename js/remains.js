// What is left of the fallen: bodies break into pieces that stay on the board with their weapons.
// Statues that slide past push the pieces aside, so they come to rest in the gaps between the squares.
import * as THREE from 'three';
import { TYPES, easeToPose, snapshot, isBeast } from './rig.js';
import { buildFigure, warriorMaterial, wear, sweep } from './figures.js';

const UP = new THREE.Vector3(0, 1, 0), D = Math.PI / 180, EDGE = 4.05;
const ease = (t) => t * t * (3 - 2 * t);
// Where a body comes apart, and how its limbs fold so that a piece fits between the stones.
const WEAPONS = ['wpn', 'wpnL', 'shield', 'gun'], JOINTS = ['mount', 'neck', 'hips', 'chest', 'head', ...WEAPONS];
const GIANT = ['chest', 'head', 'armR', 'armL', 'thighR', 'thighL'];
const FOLD = { thighR: [-74, 0, -14], shinR: [104, 0, 0], thighL: [-46, 0, 16], shinL: [88, 0, 0], armR: [-34, 0, -8], foreR: [-84, 0, 26], armL: [-20, 0, 12], foreL: [-100, 0, -22], cape: [4, 0, 0],
  foreLegR: [-70, 0, 0], foreShinR: [120, 0, 0], foreLegL: [-50, 0, 0], foreShinL: [110, 0, 0], hindLegR: [-60, 0, 0], hindShinR: [110, 0, 0], hindLegL: [-40, 0, 0], hindShinL: [96, 0, 0], tail: [10, 0, 0] };
const FOUR = { thighR: [-70, 0, -8], shinR: [96, 0, 0], thighL: [-44, 0, 8], shinL: [80, 0, 0], armR: [-66, 0, -8], foreR: [110, 0, 0], armL: [-40, 0, 8], foreL: [96, 0, 0], tail: [40, 0, 0], tail2: [40, 0, 0], wingR: [-58, 0, 2], wingL: [-58, 0, -2] };
const e = new THREE.Euler(), v = new THREE.Vector3();

export function createRemains(world, shapes) {
  const group = new THREE.Group(), entries = new Set(); world.scene.add(group);

  // Takes the bodies out of the stage. cuts are the planes that sliced them. Gives back an entry that is still to be settled.
  function gather(bodies, cuts = []) {
    const entry = { items: [], mats: new Map(), color: bodies[0].color, big: bodies[0].type === 'r' }; entries.add(entry);
    const copy = (m, item) => { // every entry has its own stone, so that later figures cannot change it
      const own = m.userData.own, sliced = !!item.cut && m === item.cut.m, key = sliced ? m.uuid + item.id : m.uuid; if (!own) return m;
      if (!entry.mats.has(key)) { const c = warriorMaterial(m.userData.color, world.u.time, world.blocks, sliced), to = c.userData.own; to.uSeed.value = own.uSeed.value; to.uBlood.value = own.uBlood.value; to.uWound.value.copy(own.uWound.value); entry.mats.set(key, c); }
      return entry.mats.get(key);
    };
    for (const f of bodies) {
      const cut = cuts.find((c) => Object.values(f.parts).some((p) => p.material === c.m)), plane = cut?.m.userData.own.uCut.value, giant = f.type === 'r' && !isBeast(f.design), fold = isBeast(f.design) ? FOUR : giant ? {} : FOLD;
      const names = Object.keys(f.all).filter((n) => (giant ? GIANT : JOINTS).includes(n) || f.all[n].userData.loose);
      if (giant && f.parts.chest) breakTower(f); // a whole tower is too big to lie between the squares
      // Children first, so that each piece leaves before the one it hangs from.
      for (const n of names.reverse()) {
        const roots = n === 'chest' && f.chunks ? f.chunks : [f.all[n]];
        for (const o of roots) {
          if (!o.parent || unseen(o)) continue; o.updateWorldMatrix(true, true); let any = false; o.traverseVisible((x) => { any ||= x.isMesh; }); if (!any) continue;
          const item = { id: entry.items.length, weapon: WEAPONS.includes(n) && !(giant && n === 'gun'), o: new THREE.Group(), folds: [], r: 0.1 };
          // Fold, measure, unfold: the folding itself is shown while the piece settles.
          for (const [k, r] of Object.entries(fold)) { const j = f.all[k]; if (!j || j === o || !under(j, o)) continue; const to = new THREE.Quaternion().setFromEuler(e.set(r[0] * D, r[1] * D, r[2] * D, 'YXZ')); item.folds.push({ j, from: j.quaternion.clone(), to }); j.quaternion.copy(to); }
          o.updateWorldMatrix(true, true);
          const pts = []; let gone = 0, all = 0;
          o.traverseVisible((x) => { if (!x.isMesh) return; const a = x.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 130)); for (let i = 0; i < a.count; i += st) { v.fromBufferAttribute(a, i).applyMatrix4(x.matrixWorld); all++; if (plane && x.material === cut.m && plane.x * v.x + plane.y * v.y + plane.z * v.z + plane.w < 0) gone++; else pts.push(v.clone()); } });
          if (pts.length < Math.max(4, all * 0.04)) { item.folds.forEach((k) => k.j.quaternion.copy(k.from)); o.visible = false; continue; } // the other half has this part
          const box = new THREE.Box3().setFromPoints(pts), c = box.getCenter(new THREE.Vector3()); pts.forEach((p) => p.sub(c)); item.o.position.copy(c); group.add(item.o); item.o.updateMatrixWorld(true);
          // Lies down on whichever side makes it lowest, turning as little as possible.
          let best = 1e9; const turn = new THREE.Quaternion(), wq = o.getWorldQuaternion(new THREE.Quaternion());
          for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (const s of [1, -1]) { const u = new THREE.Vector3(...ax).multiplyScalar(s).applyQuaternion(wq); let lo = 9, hi = -9; for (const p of pts) { const h = p.dot(u); lo = Math.min(lo, h); hi = Math.max(hi, h); } const cost = hi - lo + 0.05 * Math.acos(Math.min(1, Math.max(-1, u.y))); if (cost < best) { best = cost; turn.setFromUnitVectors(u, UP); item.low = lo; } }
          for (const p of pts) { p.applyQuaternion(turn); item.r = Math.max(item.r, 0.86 * Math.hypot(p.x, p.z)); } item.r = Math.min(item.r, 0.42); item.reach = Math.max(...pts.map((p) => p.length())); item.tall = best;
          item.o.attach(o); item.folds.forEach((k) => k.j.quaternion.copy(k.from)); item.q1 = turn; item.x = c.x; item.z = c.z; item.y = -item.low - 0.006;
          if (plane && gone) { const nrm = new THREE.Vector3(plane.x, plane.y, plane.z); item.cut = { m: cut.m, n: nrm, w: plane.w + nrm.dot(c) }; }
          o.traverse((x) => { if (x.isMesh) { x.material = copy(x.material, item); if (item.cut && x.material === entry.mats.get(item.cut.m.uuid + item.id)) item.cutMat = x.material; } });
          entry.items.push(item);
        }
      }
    }
    return entry;
  }
  const unseen = (o) => { for (; o; o = o.parent) if (!o.visible) return true; return false; }; // the other half of a body has no copy of a part that was torn off
  const under = (j, o) => { for (let p = j.parent; p; p = p.parent) if (p === o) return true; return false; };
  function breakTower(f) {
    const old = f.parts.chest, names = [1, 2, 3].map((i) => TYPES[f.design].joints.chest[4] + i); if (!names.every((n) => shapes[n])) return;
    f.chunks = names.map((n) => { const m = new THREE.Mesh(wear(shapes, n, f.design), old.material); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); f.all.chest.add(g); return g; }); old.removeFromParent(); delete f.parts.chest;
  }

  // Finds a free place for every piece. stones: [{ x, z, r }] are the statues standing on the board.
  function spread(items, stones, rounds) {
    let moved = false;
    for (let n = 0; n < rounds; n++) for (const i of items) { if (i.held) continue;
      const x0 = i.x, z0 = i.z;
      for (const s of stones) { let dx = i.x - s.x, dz = i.z - s.z, l = Math.hypot(dx, dz); const need = s.r + i.r * 0.72; if (l >= need) continue; if (l < 1e-3) { dx = Math.cos(i.id * 2.4); dz = Math.sin(i.id * 2.4); l = 1; } i.x += (dx / l) * (need - Math.min(l, need)) * 0.7; i.z += (dz / l) * (need - Math.min(l, need)) * 0.7; }
      i.x = Math.min(EDGE, Math.max(-EDGE, i.x)); i.z = Math.min(EDGE, Math.max(-EDGE, i.z)); if (Math.abs(i.x - x0) + Math.abs(i.z - z0) > 5e-4) moved = true;
    }
    return moved;
  }
  const slice = (i) => { if (i.bite) for (const m of i.bite.mats) { const b = m.userData.own.uBite.value; b.x = i.o.position.x + i.bite.x; b.z = i.o.position.z + i.bite.z * i.o.scale.x; b.x = i.o.position.x + i.bite.x * i.o.scale.x; b.y = i.o.position.y + 0.02; b.w = i.bite.w * i.o.scale.x; } if (!i.cutMat) return; const n = v.copy(i.cut.n).applyQuaternion(i.o.quaternion); i.cutMat.userData.own.uCut.value.set(n.x, n.y, n.z, i.cut.w - n.dot(i.o.position)); };
  // Prepares the way down; the function it gives back moves the pieces from 0 to 1.
  function settle(entry, stones) {
    for (const i of entry.items) { const t = i.id * 2.4; i.x += 0.05 * Math.cos(t); i.z += 0.05 * Math.sin(t); }
    for (let n = 0; n < 30; n++) { // pieces of one body keep a little apart
      for (const a of entry.items) for (const b of entry.items) if (a !== b) { const dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1e-3, need = (a.r + b.r) * 0.55; if (l < need) { a.x += (dx / l) * (need - l) * 0.3; a.z += (dz / l) * (need - l) * 0.3; } }
      spread(entry.items, stones, 1);
    }
    spread(entry.items, stones, 12); entry.busy = true; const q0 = new THREE.Quaternion(), from = entry.items.map((i) => i.o.position.clone());
    return (k) => {
      const s = ease(k);
      entry.items.forEach((i, n) => { i.o.position.set(from[n].x + (i.x - from[n].x) * s, from[n].y + (i.y - from[n].y) * k * k + 0.025 * Math.sin(Math.PI * k), from[n].z + (i.z - from[n].z) * s); i.o.quaternion.copy(q0.identity()).slerp(i.q1, s); i.folds.forEach((f) => f.j.quaternion.slerpQuaternions(f.from, f.to, s)); slice(i); });
      if (k >= 1) entry.busy = false;
    };
  }
  return {
    group, gather, settle,
    get count() { return entries.size; },
    // Makes the remains of a piece at once, for a fight that was left half-way or a game that is set up again.
    ready(design, color, at, material, stones) {
      const f = buildFigure(shapes, design, material); f.design = design; f.type = design[0]; f.color = color; easeToPose(f.all, design, snapshot(f.all), 'down', 1); f.root.position.y = 0; f.group.position.copy(at); f.group.rotation.y = at.x * 7 + at.z * 3;
      const en = gather([f]); for (const m of en.mats.values()) if (world.blood.on) m.userData.own.uBlood.value = 0.6; settle(en, stones)(1); return en;
    },
    // For the crow. meals: the dead that still have something besides their weapons.
    meals: () => [...entries].filter((en) => !en.busy && en.items.some((i) => !i.weapon)), has: (en) => entries.has(en), follow(i) { slice(i); world.moved(); },
    // Eats into a piece from the side where the crow stands; k goes from 0 to 1.
    bite(i, from, k) {
      if (!i.bite) {
        const en = [...entries].find((x) => x.items.includes(i)), swap = new Map(), d = v.set(from.x - i.x, 0, from.z - i.z).normalize().multiplyScalar(i.reach * 0.95); i.bite = { x: d.x, z: d.z, mats: [] };
        i.o.traverse((x) => { const old = x.material, own = old?.userData.own; if (!x.isMesh || !own) return; if (!swap.has(old)) { let m = old; if (old !== i.cutMat) { m = warriorMaterial(old.userData.color, world.u.time, world.blocks, true); const to = m.userData.own; to.uSeed.value = own.uSeed.value; to.uBlood.value = own.uBlood.value; to.uWound.value.copy(own.uWound.value); en.mats.set(m.uuid, m); } i.bite.mats.push(m); swap.set(old, m); } x.material = swap.get(old); });
      }
      k = i.bite.k = Math.max(i.bite.k || 0, k); i.bite.w = 0.03 + (i.reach * 2.05 + 0.05) * k;
      for (const m of i.bite.mats) m.userData.own.uBite.value.set(i.o.position.x + i.bite.x, i.o.position.y + 0.02, i.o.position.z + i.bite.z, i.bite.w);
    },
    drop(entry, i) { const n = entry.items.indexOf(i); if (n < 0) return; entry.items.splice(n, 1); group.remove(i.o); world.moved(); },
    free() { for (const en of entries) for (const i of en.items) if (i.held) { i.held = false; i.o.scale.setScalar(1); i.o.position.set(i.x, i.y, i.z); slice(i); world.moved(); } },
    remove(entry) { if (!entries.delete(entry)) return; entry.items.forEach((i) => group.remove(i.o)); sweep(); entry.mats.forEach((m) => m.dispose()); world.moved(); },
    clean() { for (const en of entries) for (const m of en.mats.values()) m.userData.own.uBlood.value = 0; world.moved(); },
    // Called on every frame: rain washes them, stones that move push them aside.
    update(dt, stones) {
      for (const en of entries) { for (const m of en.mats.values()) { const b = m.userData.own.uBlood; if (b.value > 0.35) b.value = Math.max(0.35, b.value - dt * 0.006 * b.value); }
        if (!stones || en.busy || !spread(en.items, stones, 2)) continue; world.moved(); for (const i of en.items) { if (i.held) continue; i.o.position.x = i.x; i.o.position.z = i.z; slice(i); } }
    },
  };
}
