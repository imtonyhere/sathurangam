// What each piece does when it strikes: its own kill for every kind of victim, with the weapon it holds. T is the set of tools made in strike.js.
// Distances are metres from the attacker's own stone; the victim stands 1.02 away.
import { hueOf, stream, coil } from './energy.js';
import { POSES, yaaliPose, trunk } from './rig.js';

const from = (type, name, more) => ({ ...POSES[type][name], ...more });
const legsLunge = { 'hips@': [0, 0.42, 0.12], thighR: [30, 0, -8], shinR: [26, 0, 0], thighL: [-58, 0, 8], shinL: [52, 0, 0] };

// ---- Pawn: sword or axe -----------------------------------------------------------------------------
const P = {
  chop: from('p', 'wind', { 'hips@': [0, 0.45, -0.04], hips: [0, -14, 0], chest: [-20, -8, 4], head: [8, 20, 0], armR: [-196, 0, -10], foreR: [-58, 0, 0], wpn: [-20, 0, 0], armL: [-74, 0, 34] }),
  chopped: from('p', 'hit', { hips: [16, 14, 0], chest: [38, 10, -4], head: [-22, -14, 0], armR: [-62, 0, 14], foreR: [-8, 0, 0], wpn: [52, 0, 8], armL: [24, 0, 44] }),
  bash: from('p', 'guard', { ...legsLunge, hips: [6, 34, 0], chest: [14, 16, 0], head: [-6, -40, 0], armL: [-92, 0, -6], foreL: [-20, -30, 0], shield: [90, 0, 0], armR: [34, 0, -30], foreR: [-96, 0, 0], wpn: [60, 0, 0] }),
  draw: from('p', 'guard', { hips: [0, -52, 0], chest: [4, -14, 0], head: [0, 60, 0], armR: [26, 0, -22], foreR: [-104, 0, 0], wpn: [70, 0, 0], armL: [-70, 0, 20] }),
  stab: from('p', 'guard', { ...legsLunge, hips: [10, 20, 0], chest: [18, 22, 0], head: [-10, -34, 0], armR: [-94, 0, 8], foreR: [-4, 0, 0], wpn: [88, 0, 0], armL: [30, 0, 44] }),
  boot: from('p', 'guard', { 'hips@': [0, 0.5, 0], hips: [-16, 0, 0], chest: [-4, 0, 0], thighL: [-88, 0, 4], shinL: [14, 0, 0], thighR: [14, 0, -4], shinR: [6, 0, 0], armR: [10, 0, -40], foreR: [-70, 0, 0], armL: [-20, 0, 60] }),
};
const pawn = [
  { name: 'Beheading cut', async play(T) {
    const { s, a, v, sound, d } = T;  T.stride(0.36, 0.5); sound.step(); await T.pose(a, 'wind', 0.5); sound.step(); await s.over(0.14);
    sound.whoosh(); T.pose(a, 'hit', 0.17, (k) => T.strong(k) * 0.35 + k * 0.65); await s.over(0.125);
    const n = T.headAt(); T.hit(0.8); T.gush(n, d.clone().multiplyScalar(0.75).addScaledVector(T.UP, 0.55).addScaledVector(T.side, 0.25)); T.behead(); T.drop();
    await s.over(0.06); T.pose(a, 'after', 0.35, T.soft); await T.collapse(); await s.over(0.3);
  } },
  { name: 'Cut through the shoulder', async play(T) {
    const { s, a, v, sound, d, UP } = T;  T.stride(0.2, 0.35); await T.pose(a, P.chop, 0.55); await s.over(0.1);
    s.over(0.3, (k) => T.place(0.2 + 0.24 * k, 0.3 * Math.sin(Math.PI * k))); await s.over(0.17); sound.whoosh(); T.pose(a, P.chopped, 0.17, (k) => k * k); await s.over(0.13);
    const at = T.mid(); at.y += T.tower ? 0.05 : 0.1; T.hit(1.2, 0.6); T.gush(at, d.clone().multiplyScalar(0.4).addScaledVector(UP, 1)); T.drop();
    const halves = T.slice(T.side.clone().multiplyScalar(0.72).addScaledVector(UP, 0.7).normalize(), at);
    if (halves) { T.launch(halves[0], T.side.clone().multiplyScalar(0.75).addScaledVector(UP, 0.55).addScaledVector(d, 0.35), T.vec(d.x * 3.4, 0.6, d.z * 3.4), 0.16, at.clone()); halves[1] && await fallHalf(T, halves[1], at); } else await T.collapse();
    await s.over(0.4);
  } },
  { name: 'Shield, blade and boot', async play(T) {
    const { s, a, v, sound, d, UP, blood } = T; T.arm('sword', null); T.stride(0.4, 0.34); sound.step(); await T.pose(a, P.bash, 0.34, (k) => k * k); sound.hit(0.7); s.shake = 0.03; if (!s.skipped) blood.dust(T.mid(), 6, 0.6); T.pose(v, 'reel', 0.3, T.soft);
    await T.pose(a, P.draw, 0.32); sound.whoosh(); T.stride(0.47, 0.14); await T.pose(a, P.stab, 0.14, (k) => k * k);
    const at = T.mid(); T.hit(0.9, 0.7); T.wound(v, 'chest', 0, T.tower ? 0.34 : 0.1, 0.05, 0.06); T.gush(at.clone().addScaledVector(d, 0.12), d.clone().addScaledVector(UP, 0.15), 0.8); T.jet(v, 'chest', 0, T.tower ? 0.34 : 0.1, 0.1, 1.6, 1); T.drop();
    await s.over(0.2); sound.gore(); s.shake = 0.02; await T.pose(a, { ...P.stab, wpn: [88, 0, 0], armR: [-100, 0, 14], chest: [10, 26, 0] }, 0.28);
    sound.step(); await T.pose(a, P.boot, 0.26); sound.thud(1); s.shake = 0.03; if (!s.skipped) T.gush(T.mid(), d.clone().negate().multiplyScalar(0.5).addScaledVector(UP, 0.4), 0.4);
    T.launch(v, d.clone().multiplyScalar(1.25).addScaledVector(UP, 1), T.vec(d.z * 3, 0, -d.x * 3), T.tower ? 0.2 : 0.13); await s.over(0.25); T.pose(a, 'guard', 0.45); await s.over(1);
  } },
];
// The lower part of a cut body stands a moment, then folds.
export async function fallHalf(T, half, at) {
  const { s, blood, UP } = T; let owed = 0; const p = half.all.chest.worldToLocal(at.clone()), stop = s.each((dt) => { owed += dt * 260; const n = Math.floor(owed); owed -= n; if (n) blood.spray(T.where(half.all.chest, p.x, p.y, p.z), UP, { count: n, speed: 1.3, spread: 0.3, size: 0.0085, amount: 0.4 }); });
  await s.over(0.35); if (half === T.v) await T.collapse(1.1); else await sinkHalf(T, half); stop();
}
async function sinkHalf(T, half) { T.pose(half, 'knees', 0.6); T.s.over(0.6, (k) => { half.root.position.y = T.v.height * (1 - T.smooth(k)); }); await T.s.over(0.6); T.sound.thud(0.7); await T.pose(half, 'down', 0.5, T.strong); T.sound.thud(1); }

// ---- Knight: urumi and lance ------------------------------------------------------------------------
// The faster the ground goes by, the longer the stride: slow legs trot, fast legs stretch.
const stretch = (f) => { const v = f.lean ? Math.hypot(f.lean.v.x, f.lean.v.z) / f.root.scale.x : 0; f.warped = 0.5 + 0.6 * Math.min(1, v / 1.5); return f.warped; };
const gallop = (T, rate = 15) => { let t = 0; return T.each((dt) => { t += dt * rate; const wide = stretch(T.a), g = (n, p, m, c) => { const o = T.a.all[n]; if (o) o.rotation.set((c + m * wide * Math.sin(t + p)) * Math.PI / 180, 0, 0); }; g('foreLegR', 0, 48, -14); g('foreShinR', -1.2, 40, 40); g('foreLegL', 0.6, 48, -14); g('foreShinL', -0.6, 40, 40); g('hindLegR', 3, 42, 6); g('hindShinR', 2, 34, 26); g('hindLegL', 3.6, 42, 6); g('hindShinL', 2.6, 34, 26); }); };
const N = {
  whirl: from('n', 'guard', { 'mount@': [0, 0.54, -0.04], mount: [-10, 0, 0], neck: [6, 0, 0], foreLegR: [-40, 0, 0], foreShinR: [70, 0, 0], chest: [-4, 0, 0], armL: [-40, 0, 20] }),
  lash: from('n', 'hit', { 'mount@': [0, 0.52, 0.08], chest: [26, 26, -10], armR: [-88, 0, 10], foreR: [-8, 0, 0], wpn: [80, 0, 0] }),
  yank: from('n', 'guard', { 'mount@': [0, 0.56, -0.12], mount: [-26, 0, 0], neck: [14, 0, 0], foreLegR: [-60, 0, 0], foreShinR: [90, 0, 0], foreLegL: [-40, 0, 0], foreShinL: [80, 0, 0], hindLegR: [24, 0, 0], hindLegL: [24, 0, 0], hips: [10, 0, 0], chest: [-22, -30, 0], armR: [30, 0, -44], foreR: [-80, 0, 0], wpn: [70, 0, 0] }),
  couch: from('n', 'guard', { 'mount@': [0, 0.52, 0], hips: [4, 0, 0], chest: [16, 6, 0], head: [-12, -6, 0], armR: [22, 0, -14], foreR: [-100, 0, 0], wpn: [70, 0, 0], armL: [-46, 0, 14] }),
  raise: from('n', 'wind', { armR: [-20, 0, -20], foreR: [-96, 0, 0], wpn: [30, 0, 0] }),
};
const circle = (T, speed, h = 0.42, r = 0.2) => { let t = 0; const k = { on: 0 }; T.over(0.25, (q) => { k.on = q; }); const stop = T.each((dt) => { t += dt * speed; const c = T.where(T.a.all.head, 0, h, 0), p = T.vec(c.x + Math.cos(t) * r, c.y, c.z + Math.sin(t) * r); T.reach(T.a, 'R', p, k.on, 1); T.aim(T.a.all.wpn, T.vec(-Math.sin(t) * 0.5 + Math.cos(t), 0.15, Math.cos(t) * 0.5 + Math.sin(t)), k.on); }); return stop; };
const knight = [
  { name: 'Urumi round the neck', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.arm(null, null); s.wide = 1.12; s.lift = 0.12; const u = T.urumi(1.5, 4); T.pose(a, N.whirl, 0.4); const stop = circle(T, 11); sound.whip();
    await s.over(0.5); sound.whip(); await s.over(0.5); sound.whip(); T.stride(0.2, 0.3); await s.over(0.25); stop();
    T.pose(a, N.lash, 0.2); u.goal = T.headAt().setY(T.headAt().y - 0.1); u.pull = 1; sound.whoosh(); await s.over(0.22); sound.crack(0.6); sound.hit(0.5); s.shake = 0.02; T.mark(0.2, 0.5); u.bloody();
    const hold = s.each(() => { u.goal = T.neckAt(); }); T.pose(v, 'reel', 0.4); if (!s.skipped) T.blood.spray(u.goal, UP, { count: 120, speed: 1.2, spread: 0.7, size: 0.008 }); await s.over(0.42); hold();
    T.pose(a, N.yank, 0.2, (k) => k * k); await s.over(0.12); u.pull = 0; const at = T.headAt(); T.hit(0.9, 0.6); T.gush(at, UP); T.behead(d.clone().multiplyScalar(-0.7).addScaledVector(UP, 2.2).addScaledVector(T.side, 0.55)); T.drop();
    await T.collapse(); T.pose(a, 'guard', 0.4); await s.over(0.4); u.end();
  } },
  { name: 'Lance charge', async play(T) {
    const { s, a, v, sound, d, UP, blood } = T; T.arm('lance', null); s.wide = 1.3; s.lift = 0.1; sound.roar(1.5); T.stride(-0.35, 0.55, { hop: 0.22 }); await T.pose(a, N.raise, 0.55); await s.over(0.2);
    T.pose(a, N.couch, 0.25); const run = gallop(T); let aimAt = null; const point = s.each(() => { if (aimAt !== false) T.aim(a.all.wpn, (aimAt || T.mid()).clone().sub(T.hand(a, 'R'))); });
    for (let i = 0; i < 4; i++) s.over(0.1 * i + 0.02).then(() => sound.step()); await T.stride(0.12, 0.42, { hop: 0.03, ease: (k) => k * k });
    const at = T.mid(); aimAt = at.clone().addScaledVector(d, 1); T.hit(1.1, 0.7); T.gush(at.clone().addScaledVector(d, 0.15), d.clone().addScaledVector(UP, 0.2), 1.1); T.wound(v, 'chest', 0, T.tower ? 0.34 : 0.1, 0, 0.09); T.drop(); T.jet(v, 'chest', 0, T.tower ? 0.34 : 0.1, 0.05, 2, 1);
    // Carried on the lance
    T.pose(v, 'reel', 0.3, T.soft); const off = T.vec(), tip = 0.62; let up = 0; const carry = s.each(() => { const h = T.hand(a, 'R'), dir = d.clone().addScaledVector(UP, up).normalize(); aimAt = h.clone().add(dir); T.aim(a.all.wpn, dir); off.copy(h).addScaledVector(dir, tip); const c = T.mid(); v.root.position.add(v.group.worldToLocal(off).sub(v.group.worldToLocal(c)).multiplyScalar(0.55)); });
    await T.stride(0.42, 0.4, { hop: 0.04, ease: T.soft }); run(); T.pose(a, N.raise, 0.5); s.lift = 0.3; await s.over(0.55, (k) => { up = 0.85 * T.smooth(k); }); s.shake = 0.02; sound.gore(); if (!s.skipped) blood.spray(T.mid(), T.vec(0, -1, 0), { count: 160, speed: 1, spread: 0.6, size: 0.009 }); await s.over(0.4);
    T.pose(a, N.lash, 0.24, (k) => k * k); await s.over(0.12, (k) => { up = 0.85 - 0.8 * k; }); carry(); aimAt = false; point(); sound.whoosh(); T.launch(v, d.clone().multiplyScalar(1.9).addScaledVector(UP, 1).addScaledVector(T.side, -0.4), T.vec(d.z * 5, 1, -d.x * 5)); await s.over(1.1); s.lift = 0; T.pose(a, 'guard', 0.4); await s.over(0.4);
  } },
  { name: 'Storm of urumi', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.arm(null, null); s.wide = 1.15; const u = T.urumi(1.5, 5); T.pose(a, N.whirl, 0.4); let stop = circle(T, 14, 0.36, 0.24); sound.whip(); await s.over(0.45); sound.whip(); T.stride(0.24, 0.5); await s.over(0.4);
    const lash = async (target, cut, f = 0.6) => { u.goal = target; u.pull = 1; sound.whip(); await s.over(0.13); cut(); T.hit(f, 0.22); u.bloody(); await s.over(0.05); u.pull = 0; await s.over(0.2); };
    await lash(T.where(v.all.armR), () => { const p = T.where(v.all.armR); T.gush(p, T.side, 0.5); T.tear(v, 'armR', T.kick(0.7)); T.jet(v, 'chest', -0.12, T.tower ? 0.45 : 0.17, 0, 1.6, 1); }); T.pose(v, 'reel', 0.3, T.soft);
    await lash(T.where(v.all.armL), () => { const p = T.where(v.all.armL); T.gush(p, T.side.clone().negate(), 0.5); T.tear(v, 'armL', T.kick(0.7)); T.jet(v, 'chest', 0.12, T.tower ? 0.45 : 0.17, 0, 1.4, 1); });
    stop(); stop = circle(T, 20, 0.36, 0.24); await s.over(0.3); stop(); T.pose(a, N.lash, 0.16); u.goal = T.headAt(); u.pull = 1; sound.whip(); await s.over(0.14);
    T.hit(1, 0.55); T.gush(T.headAt(), d.clone().addScaledVector(UP, 0.8)); T.behead(); const at = T.mid(), h = T.slice(UP.clone().addScaledVector(T.side, 0.25).normalize(), at); u.pull = 0;
    if (h) { T.launch(h[0], d.clone().multiplyScalar(0.6).addScaledVector(UP, 0.7), T.vec(d.z * 3, 0, -d.x * 3), 0.13, at.clone()); await fallHalf(T, h[1], at); }
    T.pose(a, 'guard', 0.4); await s.over(0.4); u.end();
  } },
];

// ---- Bishop: wand and bow ---------------------------------------------------------------------------
const B = {
  call: { hips: [0, -14, 0], chest: [-14, -8, 0], head: [-10, 16, 0], armR: [-168, 0, -12], foreR: [-20, 0, 0], wpn: [98, 0, 0], armL: [-120, 0, 40], foreL: [-30, 0, 0], cape: [-6, 0, 0] },
  cast: { 'hips@': [0, 0.5, 0.06], hips: [8, 16, 0], chest: [20, 18, 0], head: [-12, -24, 0], armR: [-90, 0, 4], foreR: [-8, 0, 0], wpn: [84, 0, 0], armL: [36, 0, 40], foreL: [-30, 0, 0], cape: [22, 0, 0] },
  archer: { hips: [0, -62, 0], chest: [0, -14, 0], head: [0, 76, 0], armR: [-60, 0, -50], foreR: [-100, 0, 0], armL: [-70, 0, 60], foreL: [-6, 0, 0], cape: [8, 0, 0] },
  lefty: { hips: [0, 62, 0], chest: [0, 14, 0], head: [0, -76, 0], armL: [-60, 0, 50], foreL: [-100, 0, 0], armR: [-70, 0, -60], foreR: [-6, 0, 0], cape: [8, 0, 0] },
  lift: { hips: [0, -10, 0], chest: [-8, 0, 0], head: [-14, 8, 0], armR: [-140, 0, -8], foreR: [-20, 0, 0], wpn: [70, 0, 0], armL: [-130, 0, 14], foreL: [-20, 0, 0], cape: [4, 0, 0] },
  spread: { hips: [-8, 0, 0], chest: [-18, 0, 0], head: [-34, 0, 0], armR: [-10, 0, -96], foreR: [-10, 0, 0], armL: [-10, 0, 96], foreL: [-10, 0, 0], thighR: [10, 0, -20], shinR: [30, 0, 0], thighL: [10, 0, 20], shinL: [30, 0, 0] },
};
const tint = (T) => (T.a.color === 'w' ? [1, 0xffc070] : [0, 0x50ffb0]);
const wandOf = (T) => T.held.R || 'wand';
const bishop = [
  { name: 'Bolt from the wand', async play(T) {
    const { s, a, v, sound, d, UP, blood, world } = T, [hue, color] = tint(T); T.arm(wandOf(T), null); s.lift = 0.32; s.wide = 1.3; const tip = () => T.where(a.all.wpn, 0, 0, 0.45);
    sound.magic(1.3); T.pose(a, B.call, 0.6); let power = 0; const glow = s.each(() => { const p = tip(); blood.magic(p, 2, 0, hue, { gather: 0.3 + 0.2 * power, life: 0.4, size: 0.011 }); blood.magic(p, 1, 0.05, hue, { size: 0.035 + 0.06 * power, life: 0.09 }); world.flash.color.set(color); world.flash.position.copy(p); world.flash.intensity = 1.6 * power; });
    await s.over(1.25, (k) => { power = k; }); T.stride(0.16, 0.18); sound.whoosh(); s.lift = 0.05; s.wide = 1.1; await T.pose(a, B.cast, 0.17, (k) => k * k); glow();
    const p0 = tip(), p1 = T.mid(), trail = stream(T, hueOf(hue), 4, 0.085); await s.over(0.16, (k) => { if (s.skipped) return; const p = p0.clone().lerp(p1, k); trail.set(p0, p1, 1.3, 0.09, Math.max(0, k - 0.6), Math.max(0.02, k)); blood.magic(p, 8, 0.9, hue, { size: 0.03, life: 0.4 }); world.flash.position.copy(p); }); s.over(0.3, (k) => trail.set(p0, p1, 1.1 * (1 - k) ** 2, 0.09 + 0.12 * k, 0.4 + 0.5 * k, 1)).then(() => trail.off());
    if (!s.skipped) { blood.magic(p1, 160, 2.4, hue, { size: 0.018, life: 0.8 }); blood.magic(p1, 3, 0, hue, { size: 0.5, life: 0.22 }); } T.flashAt(p1.clone().addScaledVector(T.side, 0.3), color, 9, 0.7); sound.boom(0.6); T.hit(1.2, 0.6); T.shatter(1.5); T.pose(a, { ...B.cast, chest: [6, 10, 0] }, 0.5); await s.over(1.5);
  } },
  null, // the bow has its own set of kills below
  { name: 'Torn apart in the air', async play(T) {
    const { s, a, v, sound, d, UP, blood, world } = T, [hue, color] = tint(T); T.arm(wandOf(T), null); s.wide = 1.42; s.lift = 0.42; sound.magic(2.4); T.pose(a, B.lift, 0.5); T.pose(v, B.spread, 0.6); T.drop();
    const c0 = v.root.position.clone(); let power = 0, twist = 0; const y0 = v.root.rotation.y, tip = () => T.where(a.all.wpn, 0, 0, 0.45);
    const bonds = coil(T, hueOf(hue), tip), air = s.each((dt) => { const p = T.mid(), t = s.t * 5; bonds.set(power, power); if (!s.skipped) blood.magic(T.vec(p.x + Math.cos(t) * 0.3, p.y + T.rnd(0.4), p.z + Math.sin(t) * 0.3), 1, 0.4, hue, { size: 0.02, life: 0.6 }); blood.magic(tip(), 1, 0.05, hue, { size: 0.07, life: 0.1 }); world.flash.color.set(color); world.flash.position.copy(p).addScaledVector(T.side, 0.4); world.flash.intensity = 2.2 * power; twist += dt * power; v.root.rotation.y = y0 + Math.sin(twist * 5) * 0.16 * power; });
    await s.over(0.9, (k) => { power = k; v.root.position.y = c0.y + 0.5 * T.smooth(k); }); await s.over(0.25);
    const rip = async (name, x) => { const p = T.where(v.all[name]); T.hit(0.6, 0.18); sound.tear(); T.gush(p, T.vec(p.x, p.y, p.z).sub(T.mid()).normalize(), 0.5); T.tear(v, name, T.where(v.all[name]).sub(T.mid()).normalize().multiplyScalar(1.3).add(T.vec(0, 0.9, 0))); if (x) T.jet(v, 'chest', x, T.tower ? 0.45 : 0.17, 0, 1.4, 1.2); await s.over(0.24); };
    await rip('armR', -0.12); await rip('armL', 0.12); await s.over(0.3, (k) => { v.root.scale.setScalar(v.root.scale.x * (1 - 0.006 * k)); if (!s.skipped) blood.magic(T.mid(), 5, 0, hue, { gather: 0.6, life: 0.3, size: 0.018 }); });
    air(); bonds.off(); T.flashAt(T.mid(), color, 9, 0.7); sound.boom(0.7); T.hit(1.1, 0.55); if (!s.skipped) blood.magic(T.mid(), 120, 2.2, hue, { size: 0.018, life: 0.8 }); T.shatter(1.25, UP, 0.9); T.pose(a, B.cast, 0.25); await s.over(0.7); s.lift = 0; await s.over(0.7);
  } },
];
import { AdditiveBlending, MeshBasicMaterial, CylinderGeometry, BufferAttribute, SphereGeometry, Mesh } from 'three';
const metalShape = (g) => { const n = g.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = 255; a[i * 4 + 2] = 255; } g.setAttribute('aux', new BufferAttribute(a, 4, true)); return g; };
let stringGeo, ballGeo;
const stringShape = () => (stringGeo ||= metalShape(new CylinderGeometry(0.0022, 0.0022, 1, 5).rotateX(Math.PI / 2).translate(0, 0, 0.5)));
const ballShape = () => (ballGeo ||= metalShape(new SphereGeometry(0.036, 20, 14)));

// ---- King: legendary weapon, or no weapon at all ----------------------------------------------------
const K = {
  coil: from('k', 'guard', { 'hips@': [0, 0.44, -0.02], hips: [4, -58, 0], chest: [8, -34, 0], head: [0, 84, 0], armR: [-58, 0, -34], foreR: [-46, 0, 0], wpn: [66, 0, -30], armL: [-86, 0, -40], foreL: [-60, 0, 0], cape: [4, 0, 0] }),
  sweep: from('k', 'guard', { ...legsLunge, hips: [6, 36, 0], chest: [12, 38, 0], head: [-4, -60, 0], armR: [-88, 0, 34], foreR: [-10, 0, 0], wpn: [84, 0, 34], armL: [-20, 0, 50], foreL: [-60, 0, 0], cape: [20, 0, 0] }),
  plant: from('k', 'guard', { 'hips@': [0, 0.45, 0], chest: [22, -10, 0], armR: [-40, 0, -30], foreR: [-30, 0, 0], wpn: [150, 0, 0] }),
  grip: from('k', 'guard', { 'hips@': [0, 0.46, 0.08], hips: [4, 0, 0], chest: [14, 0, 0], head: [-6, 0, 0], thighR: [24, 0, -10], shinR: [18, 0, 0], thighL: [-40, 0, 10], shinL: [38, 0, 0], armR: [-90, 0, -10], foreR: [-20, 0, 0], armL: [-90, 0, 10], foreL: [-20, 0, 0] }),
  pull: from('k', 'guard', { 'hips@': [0, 0.47, 0], hips: [-4, 0, 0], chest: [-16, 0, 0], head: [-14, 0, 0], thighR: [10, 0, -14], shinR: [16, 0, 0], thighL: [-30, 0, 14], shinL: [30, 0, 0], armR: [-60, 0, -70], foreR: [-30, 0, 0], armL: [-60, 0, 70], foreL: [-30, 0, 0], cape: [-4, 0, 0] }),
  held: from('k', 'guard', { 'hips@': [0, 0.5, 0], hips: [0, 0, 0], chest: [-8, 0, 0], head: [-14, 0, 0], armR: [-30, 0, -40], foreR: [-60, 0, 0], armL: [-30, 0, 40], foreL: [-60, 0, 0] }),
  trophy: from('k', 'guard', { 'hips@': [0, 0.5, 0], hips: [0, -10, 0], chest: [-16, 6, 0], head: [-26, 6, 0], armR: [-172, 0, -10], foreR: [-8, 0, 0], armL: [-20, 0, 40], foreL: [-60, 0, 0] }),
};
const king = [
  { name: 'Cut in two at the waist', async play(T) {
    const { s, a, sound, d, UP } = T; s.wide = 1.12; sound.step(); T.stride(0.16, 0.5); await T.pose(a, K.coil, 0.55); await s.over(0.12); sound.whoosh();
    T.stride(0.34, 0.42); T.spin(a, Math.PI * 2, 0.42, (k) => k * k * (2 - k)); await s.over(0.22); T.pose(a, K.sweep, 0.2); sound.whoosh(); await s.over(0.13);
    const at = T.mid(); T.hit(1.2, 0.8); T.gush(at, T.side.clone().multiplyScalar(0.7).addScaledVector(d, 0.6).addScaledVector(UP, 0.3), 1.2); T.drop(); const h = T.slice(UP.clone().addScaledVector(d, -0.12).normalize(), at); await s.over(0.1);
    if (h) { T.launch(h[0], T.side.clone().multiplyScalar(0.55).addScaledVector(d, 0.4).addScaledVector(UP, 1.1), T.vec(d.x * 4 + 1, 1.5, d.z * 4), 0.15, at.clone().addScaledVector(UP, 0.12)); await fallHalf(T, h[1], at); } await s.over(0.4);
  } },
  { name: 'Torn in half by hand', async play(T) {
    const { s, a, v, sound, d, UP, side, blood } = T; s.wide = 1.08; sound.step(); const near = T.tower ? 0.26 : v.type === 'n' ? 0.4 : T.yaali ? 0.3 : 0.55; T.stride(near, 0.4); await T.pose(a, K.grip, 0.4);
    // Hands take hold of the shoulders
    const rt = T.vec(d.z, 0, -d.x).multiplyScalar(-1), w = T.tower ? 0.2 : 0.13, top = () => T.where(v.all.chest, 0, T.tower ? 0.5 : T.yaali ? 0.2 : 0.19, 0).addScaledVector(d, -0.05); let k0 = 0, gap = 0, up = 0; const A = T.vec(), C = T.vec(); let fixed = null;
    const grab = s.each(() => { const c = fixed || top(); A.copy(c).addScaledVector(rt, w + gap).addScaledVector(UP, up); C.copy(c).addScaledVector(rt, -w - gap).addScaledVector(UP, up); const flip = T.where(a.all.armR).sub(T.where(a.all.armL)).dot(rt) > 0; T.reach(a, 'R', flip ? A : C, k0, 1); T.reach(a, 'L', flip ? C : A, k0, 1); });
    s.over(0.25, (k) => { k0 = k; }); await s.over(0.3); sound.hit(0.4); const y0 = v.root.position.y; await s.over(0.4, (k) => { v.root.position.y = y0 + 0.14 * T.smooth(k); });
    sound.tear(); T.pose(v, 'reel', 0.5); s.shake = 0.03; const line = T.mid(); await s.over(0.55, () => { if (s.skipped) return; s.shake = 0.012; blood.spray(T.mid().addScaledVector(UP, 0.1 * Math.random()), d.clone().negate().addScaledVector(UP, 0.7), { count: 5, speed: 1.1, spread: 0.5, size: 0.008 }); }); fixed = top(); void line;
    const c = T.mid(); T.hit(1.2, 0.85); T.gush(c, UP, 1.3); T.gush(c, d.clone().negate(), 0.4); const h = T.slice(rt.clone(), c.clone()); T.pose(a, K.pull, 0.3, T.soft); sound.tear();
    if (h) { const p0 = h.map((f) => f.root.position.clone()), u = rt.clone().applyAxisAngle(UP, -v.yaw); await s.over(0.32, (k) => { gap = 0.24 * T.soft(k); h.forEach((f, i) => { f.root.position.copy(p0[i]).addScaledVector(u, (i ? -1 : 1) * gap); f.root.rotation.z = 0; }); blood.spray(c, UP, { count: 8, speed: 1.5, spread: 0.8, size: 0.009 }); }); await s.over(0.25); k0 = 0; grab(); h.forEach((f, i) => { const q = i ? -1 : 1; T.launch(f, rt.clone().multiplyScalar(q * 0.95).addScaledVector(UP, 0.7).addScaledVector(d, 0.25), T.vec(-d.x * 3 * q, 0, -d.z * 3 * q), 0.12); }); } else { grab(); await T.collapse(); }
    T.pose(a, K.trophy, 0.5); sound.roar(1); await s.over(1.2);
  } },
  { name: 'Head and spine', async play(T) {
    const { s, a, v, sound, d, UP, blood } = T; sound.step(); T.stride(T.tower ? 0.28 : v.type === 'n' ? 0.42 : T.yaali ? 0.32 : 0.58, 0.4); await T.pose(a, K.grip, 0.4);
    let k0 = 0, both = 1; const hold = s.each(() => { if (both) { T.reach(a, 'R', T.where(v.all.head, 0, T.tower ? 0.1 : 0.13, 0).addScaledVector(d, -0.06), k0, 1); T.reach(a, 'L', T.neckAt(-0.05).addScaledVector(d, -0.08), k0, 1); } });
    s.over(0.22, (k) => { k0 = k; }); await s.over(0.28); sound.hit(0.4);
    // Forced to the knees, then pulled
    T.pose(v, 'knees', 0.45); const y0 = v.root.position.y; await s.over(0.45, (k) => { v.root.position.y = y0 * (1 - T.smooth(k)); }); sound.thud(0.7); T.mark(0.3, 0.6); sound.tear();
    await s.over(0.6, (k) => { if (s.skipped) return; s.shake = 0.01 + 0.012 * k; v.all.head.rotation.y = Math.sin(s.t * 34) * 0.1; v.all.head.position.y = T.neck + 0.02 * k; blood.spray(T.neckAt(), UP, { count: 4, speed: 0.9, spread: 0.7, size: 0.008 }); });
    const n = T.neckAt(); T.hit(1.1, 0.9); T.gush(n, UP, 1.1); const l = T.behead(T.vec()); both = 0; sound.tear();
    if (l) { l.held = true; l.o.add(T.prop('spine', l.o, v.material)); T.wound(v, 'chest', 0, T.neck, T.neckZ, T.tower ? 0.2 : 0.1); const g = l.o.position.clone(), q0 = l.o.quaternion.clone(), qe = l.o.quaternion.clone().identity(); qe.setFromAxisAngle(UP, Math.atan2(T.side.x, T.side.z)); let lift = 0; const carry = s.each(() => { const up = T.where(a.all.chest).addScaledVector(T.side, 0.34).addScaledVector(d, 0.16).add(T.vec(0, 0.52, 0)); T.reach(a, T.near, g.clone().add(T.vec(0, 0.13, 0)).lerp(up, lift), 1, 1); const hnd = T.hand(a, T.near); l.o.position.lerpVectors(g, hnd.add(T.vec(0, v.type === 'r' ? 0.04 : -0.16 * v.root.scale.x, 0)), lift); l.o.quaternion.slerpQuaternions(q0, qe, lift); if (Math.random() < 0.5) blood.spray(T.where(l.o, 0, -0.2, 0), T.vec(0, -1, 0), { count: 3, speed: 0.3, spread: 0.8, size: 0.008 }); }); s.lift = 0.3; s.wide = 1.12; T.pose(a, K.held, 0.75); s.over(0.6, (k) => { lift = T.smooth(k); }); s.over(0.35).then(() => T.collapse(0.8, true)); await s.over(0.7); sound.roar(1.2); await s.over(1.1); carry(); l.held = false; l.v.copy(T.side).multiplyScalar(0.9).add(T.vec(0, 0.8, 0)); s.lift = 0; } else await T.collapse(1, true);
    hold(); await s.over(0.8);
  } },
];

// ---- Queen: two short swords, or the cannon under her skirt ------------------------------------------
const Q = {
  open: { hips: [0, 0, 0], chest: [-6, 0, 0], head: [4, 0, 0], armR: [-84, 0, -74], foreR: [-20, 0, 0], wpn: [70, 0, 0], armL: [-84, 0, 74], foreL: [-20, 0, 0], wpnL: [70, 0, 0], cape: [4, 0, 0] },
  shears: { 'hips@': [0, 0.49, 0.1], hips: [8, 0, 0], chest: [16, 0, 0], head: [-10, 0, 0], armR: [-98, 0, 32], foreR: [-16, 0, 0], wpn: [82, 0, 40], armL: [-98, 0, -32], foreL: [-16, 0, 0], wpnL: [82, 0, -40], cape: [18, 0, 0] },
  through: { 'hips@': [0, 0.49, 0.08], hips: [10, 0, 0], chest: [20, 0, 0], head: [-14, 0, 0], armR: [-60, 0, 46], foreR: [-20, 0, 0], wpn: [76, 0, 60], armL: [-60, 0, -46], foreL: [-20, 0, 0], wpnL: [76, 0, -60], cape: [12, 0, 0] },
  right: { hips: [4, 20, 0], chest: [8, 26, 0], head: [-4, -40, 0], armR: [-92, 0, 30], foreR: [-12, 0, 0], wpn: [84, 0, 30], armL: [-40, 0, 70], foreL: [-60, 0, 0], wpnL: [50, 0, 0], cape: [22, 0, 0] },
  left: { hips: [4, -20, 0], chest: [8, -26, 0], head: [-4, 40, 0], armL: [-92, 0, -30], foreL: [-12, 0, 0], wpnL: [84, 0, -30], armR: [-40, 0, -70], foreR: [-60, 0, 0], wpn: [50, 0, 0], cape: [22, 0, 0] },
  lunge: { 'hips@': [0, 0.47, 0.14], hips: [12, 0, 0], chest: [14, 0, 0], head: [-12, 0, 0], armR: [-90, 0, 10], foreR: [-4, 0, 0], wpn: [88, 0, 0], armL: [-90, 0, -10], foreL: [-4, 0, 0], wpnL: [88, 0, 0], cape: [20, 0, 0] },
  skirt: { hips: [0, 0, 0], chest: [4, 0, 0], head: [6, 0, 0], armR: [-14, 0, -34], foreR: [-30, 0, 0], armL: [-14, 0, 34], foreL: [-30, 0, 0], cape: [4, 0, 0] },
  ears: { hips: [-4, 0, 0], chest: [-12, 0, 0], head: [12, 0, 0], armR: [-120, 0, -54], foreR: [-138, 0, 0], armL: [-120, 0, 54], foreL: [-138, 0, 0], cape: [0, 0, 0] },
};
const queen = [
  { name: 'Twin blades like shears', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.arm('shortSword', 'shortSword'); T.stride(0.28, 0.45); sound.step(); await T.pose(a, Q.open, 0.45); await s.over(0.16); sound.whoosh(); T.stride(0.5, 0.17); let at = 0; const high = s.each(() => { const p = T.neckAt(); T.aim(a.all.wpn, p.clone().sub(T.hand(a, 'R')), at); T.aim(a.all.wpnL, p.clone().sub(T.hand(a, 'L')), at); }); s.over(0.14, (k) => { at = k; }); await T.pose(a, Q.shears, 0.17, (k) => k * k);
    T.hit(0.9, 0.75); T.gush(T.headAt(), UP.clone().addScaledVector(d, 0.3)); T.behead(d.clone().multiplyScalar(0.25).addScaledVector(UP, 2.3).addScaledVector(T.side, 0.3)); T.drop(); high(); T.pose(a, Q.through, 0.3, T.soft); await T.collapse(); await s.over(0.3);
  } },
  { name: 'Dance of the short swords', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.arm('shortSword', 'shortSword'); T.stride(0.3, 0.4); await T.pose(a, Q.open, 0.4);
    const spin = async (pose, cut, dir) => { sound.whoosh(); T.spin(a, dir * Math.PI * 2, 0.4); T.stride(a.gone + 0.05, 0.4); await s.over(0.2); await T.pose(a, pose, 0.16); T.hit(0.6, 0.25); cut(); await s.over(0.08); };
    await spin(Q.right, () => { T.gush(T.where(v.all.armL), T.side, 0.5); T.tear(v, 'armL', T.kick(0.6)); T.jet(v, 'chest', 0.12, T.tower ? 0.45 : 0.17, 0, 1.5, 1); T.drop(); }, 1); T.pose(v, 'reel', 0.3, T.soft);
    await spin(Q.left, () => { T.gush(T.where(v.all.armR), T.side.clone().negate(), 0.5); T.tear(v, 'armR', T.kick(0.6)); T.jet(v, 'chest', -0.12, T.tower ? 0.45 : 0.17, 0, 1.3, 1); }, -1);
    T.stride(0.44, 0.14); sound.whoosh(); await T.pose(a, Q.lunge, 0.14, (k) => k * k); T.hit(0.8, 0.45); T.gush(T.mid().addScaledVector(d, 0.12), d, 0.7); T.wound(v, 'chest', 0, T.tower ? 0.34 : 0.1, 0, 0.09); await s.over(0.25);
    sound.tear(); await T.pose(a, Q.open, 0.15); const at = T.mid(); T.hit(1, 0.6); T.gush(at, UP, 1); const h = T.slice(T.side.clone().addScaledVector(d, 0.1).normalize(), at); if (h) { h.forEach((f, i) => T.launch(f, T.side.clone().multiplyScalar(i ? -0.8 : 0.8).addScaledVector(UP, 0.9).addScaledVector(d, 0.4), T.vec(d.x * (i ? -3 : 3), 0, d.z * (i ? -3 : 3)), 0.12)); } await s.over(1.2);
  } },
];

// ---- Rook: the yaali. Elephant, tusks or trunk ------------------------------------------------------
const Y = {
  dig: yaaliPose({ chest: [10, 26, 0], head: [22, 26, 0], tail: [-10, 0, 0], ...trunk(-16, [-4, -2, 0, 2, 2, 2], 14) }),
  back: yaaliPose({ hips: [-4, 30, 0], chest: [-6, 34, 0], head: [-8, 38, 0], tail: [0, -30, 0], tail2: [0, -20, 0], ...trunk(-96, [-6, -4, -2, 0, 0, 0], 28, 16) }),
  swept: yaaliPose({ 'hips@': [0, 0.39, -0.1], hips: [4, -22, 0], chest: [4, -30, 0], head: [2, -34, 0], tail: [0, 40, 0], tail2: [0, 20, 0], ...trunk(-82, [-2, 0, 0, 0, 0, 0], -20, -12) }),
  high: { ...POSES.beast.reared, head: [14, 0, 0], ...trunk(-150, [-10, -10, -8, -6, -4, -4]) },
  slam: yaaliPose({ 'hips@': [0, 0.4, -0.08], hips: [8, 0, 0], chest: [10, 0, 0], head: [12, 0, 0], armR: [-20, 0, -5], armL: [-14, 0, 5], tail: [30, 0, 0], ...trunk(-88, [2, 4, 4, 4, 4, 2]) }),
  low: yaaliPose({ jaw: [14, 0, 0], 'hips@': [0, 0.4, -0.14], hips: [10, 0, 0], chest: [12, 0, 0], head: [30, 0, 0], armR: [-24, 0, -5], foreR: [-4, 0, 0], armL: [-24, 0, 5], foreL: [-4, 0, 0], tail: [20, 0, 0], ...trunk(20, [30, 30, 30, 20, 10, 10]) }),
  gore: yaaliPose({ 'hips@': [0, 0.41, -0.06], hips: [2, 0, 0], chest: [4, 0, 0], head: [14, 0, 0], armR: [-30, 0, -5], armL: [10, 0, 5], thighR: [22, 0, -3], thighL: [30, 0, 3], tail: [-20, 0, 0], ...trunk(24, [30, 30, 30, 20, 10, 10]) }),
  heave: yaaliPose({ jaw: [22, 0, 0], hips: [-18, 0, 0], chest: [-20, 0, 0], head: [-34, 0, 0], armR: [2, 0, -5], armL: [8, 0, 5], foreR: [0, 0, 0], tail: [-30, 0, 0], ...trunk(10, [30, 30, 30, 20, 10, 10]) }),
  coil: yaaliPose({ chest: [4, 0, 0], head: [2, 0, 0], ...trunk(-78, [-6, -8, 8, 16, 30, 40]) }),
  up: { ...POSES.beast.reared, head: [4, 0, 0], ...trunk(-140, [-12, -8, 4, 16, 30, 40]) },
  down: yaaliPose({ hips: [6, 0, 0], chest: [12, 0, 0], head: [16, 0, 0], ...trunk(-62, [2, 4, 8, 16, 30, 40]) }),
  stamp: { ...POSES.beast.reared, 'hips@': [0, 0.41, -0.06], ...trunk(-150, [-10, -14, -18, -20, -20, -16]) },
  crush: yaaliPose({ 'hips@': [0, 0.38, 0], hips: [12, 0, 0], chest: [8, 0, 0], head: [10, 0, 0], armR: [-34, 0, 2], foreR: [6, 0, 0], armL: [-30, 0, -2], foreL: [4, 0, 0], ...trunk(-120, [-10, -14, -18, -20, -20, -16]) }),
  roar: yaaliPose({ jaw: [34, 0, 0], chest: [-10, 0, 0], head: [-14, 0, 0], tail: [-24, 12, 0], tail2: [-14, 0, 0], ...trunk(-150, [-10, -14, -18, -22, -20, -14]) }),
};
const paces = (T, rate = 13) => { let t = 0; return T.each((dt) => { t += dt * rate; const wide = stretch(T.a), g = (n, p, m, c) => { const o = T.a.all[n]; if (o) o.rotation.set((c + m * wide * Math.sin(t + p)) * Math.PI / 180, 0, 0); }; g('armR', 0, 28, -6); g('foreR', -1.2, 22, -18); g('armL', 0.7, 28, -6); g('foreL', -0.5, 22, -18); g('thighR', 3.1, 26, 4); g('shinR', 2.1, 18, 22); g('thighL', 3.8, 26, 4); g('shinL', 2.8, 18, 22); }); };
// Keeps the body of the victim at a point that moves.
const carry = (T, point, k = 0.6) => T.each(() => { const { v } = T; v.root.position.add(v.group.worldToLocal(point()).sub(v.group.worldToLocal(T.mid())).multiplyScalar(k)); });
const yaali = [
  { name: 'Gored on the tusks', async play(T) {
    const { s, a, v, sound, d, UP, blood } = T; s.wide = 1.2; s.lift = 0.1; sound.roar(1.2); T.stride(-0.3, 0.55); await T.pose(a, Y.low, 0.6); for (let i = 0; i < 2; i++) { sound.step(); if (!s.skipped) blood.dust(T.where(a.all.handR, 0, -0.05, 0), 4, 0.5, 0.08); await s.over(0.16, (k) => { a.all.armR.rotation.x = (-24 - 34 * Math.sin(Math.PI * k)) * Math.PI / 180; }); }
    const run = paces(T, 17); for (let i = 0; i < 4; i++) s.over(0.09 * i + 0.02).then(() => sound.step()); await T.stride(0.4, 0.4, { hop: 0.03, ease: (k) => k * k }); run(); T.pose(a, Y.gore, 0.1);
    const at = T.mid(), tip = () => T.where(a.all.head, 0, 0.0, 0.27); T.hit(1.3, 0.7); T.gush(at.clone().addScaledVector(d, 0.14), d.clone().addScaledVector(UP, 0.25), 1.2); for (const x of [-0.05, 0.05]) { T.jet(v, 'chest', x, T.tower ? 0.34 : 0.1, 0.05, 2.2, 0.9); } T.wound(v, 'chest', 0, T.tower ? 0.34 : 0.1, 0, 0.1); T.drop(); T.pose(v, 'reel', 0.3, T.soft);
    const y0 = tip(), off = at.clone().sub(y0); let up = 0; const hold = carry(T, () => tip().addScaledVector(off, 1 - up).addScaledVector(d, 0.03 * up)); await s.over(0.2); sound.gore(); T.pose(a, Y.heave, 0.45); s.lift = 0.3; await s.over(0.5, (k) => { up = T.smooth(k); }); s.shake = 0.03;
    for (let i = 0; i < 2; i++) { sound.gore(); if (!s.skipped) blood.spray(T.mid(), T.vec(0, -1, 0), { count: 120, speed: 1, spread: 0.6, size: 0.009 }); await T.pose(a, { ...Y.heave, head: [-30, i ? -26 : 26, 0], chest: [-20, i ? -10 : 10, 0] }, 0.2); s.shake = 0.02; }
    T.pose(a, Y.gore, 0.14); await s.over(0.12); hold(); sound.whoosh(); T.tear(v, 'armR', T.kick(0.8)); T.launch(v, d.clone().multiplyScalar(1.3).addScaledVector(UP, 1.8).addScaledVector(T.side, -0.35), T.vec(d.z * 6, 1, -d.x * 6)); await s.over(1); s.lift = 0; T.pose(a, Y.roar, 0.5); sound.roar(1.2); await s.over(0.9);
  } },
  { name: 'Seized by the trunk', async play(T) {
    const { s, a, v, sound, d, UP, blood } = T; s.wide = 1.3; s.lift = 0.2; T.stride(0.18, 0.5); sound.trumpet(); await T.pose(a, Y.coil, 0.5); sound.hit(0.4); T.pose(v, 'reel', 0.3, T.soft); T.drop();
    const grip = () => T.where(a.all.t6, 0, -0.03, 0.05), off = T.mid().sub(grip()); let near = 0; const hold = carry(T, () => grip().addScaledVector(off, 1 - near)); await s.over(0.25, (k) => { near = k; }); sound.creak(); T.mark(0.1, 0.4);
    await T.pose(a, Y.up, 0.5); s.shake = 0.01; await s.over(0.18); sound.whoosh(); s.lift = 0.05; await T.pose(a, Y.down, 0.2, (k) => k * k); T.hit(1.1, 0.25); T.gush(T.mid(), UP, 0.8); if (!s.skipped) blood.chips(T.mid().setY(0.1), 60, 1.6, v.color === 'w'); T.tear(v, 'armL', T.kick(0.9)); T.jet(v, 'chest', 0.12, T.tower ? 0.45 : 0.17, 0, 1.6, 1);
    await T.pose(a, Y.up, 0.4); await s.over(0.06); sound.whoosh(); await T.pose(a, { ...Y.down, chest: [12, 12, 0] }, 0.18, (k) => k * k); T.hit(1.2, 0.3); T.gush(T.mid(), UP, 0.9); T.behead(T.side.clone().multiplyScalar(0.7).addScaledVector(UP, 1.6)); hold(); s.over(0.25, (k) => { v.root.position.y *= 1 - 0.3 * k; }); T.pose(v, 'down', 0.3); T.stride(0.4, 0.5); await T.pose(a, Y.stamp, 0.55); sound.roar(0.8); await s.over(0.12); T.stride(0.5, 0.16); await T.pose(a, Y.crush, 0.16, (k) => k * k);
    T.hit(1.5, 0.5); s.shake = 0.09; sound.boom(0.5); T.shatter(0.95, UP, 0.8); await s.over(0.9); T.pose(a, Y.roar, 0.5); sound.trumpet(); await s.over(0.8);
  } },
];

// ==== One kill for every pairing ======================================================================
const left = (T) => T.vec(T.d.z, 0, -T.d.x), right = (T) => T.vec(-T.d.z, 0, T.d.x), fast = (k) => k * k, chestY = (T) => (T.tower ? 0.34 : 0.1);
const LEN = { sword: 0.5, axe: 0.33, shortSword: 0.37, legend: 0.68, daneAxe: 0.5, lance: 0.9 };
// A blow: draw back, wait, let go. Ends at the moment it lands.
async function blow(T, back, sec, hit, quick = 0.18, hold = 0.1) { await T.pose(T.a, back, sec); await T.over(hold); T.sound.whoosh(); T.pose(T.a, hit, quick, fast); await T.over(quick * 0.86); }
function sever(T, name, dir, k = 0.5) {
  const o = T.v.all[name]; if (!o || o.userData.loose) return; const p = T.where(o); T.gush(p, dir || T.UP, k);
  T.tear(T.v, name, dir ? dir.clone().multiplyScalar(1.1).addScaledVector(T.UP, 1.1) : T.kick(0.7)); if (/^arm/.test(name)) T.jet(T.v, 'chest', name === 'armR' ? -0.12 : 0.12, T.tower ? 0.45 : 0.17, 0, 1.5, 1);
}
function pierce(T, force = 1, slow = 0.5) { const p = T.mid(); T.hit(force, slow); T.gush(p.addScaledVector(T.d, 0.12), T.d.clone().addScaledVector(T.UP, 0.2), force); T.wound(T.v, 'chest', 0, chestY(T), 0, 0.09); T.jet(T.v, 'chest', 0, chestY(T), 0.06, 1.8, 1); }
// Something heavy meets the floor.
function slam(T, p, force = 1) { T.hit(force, 0.22); T.s.shake = 0.06 * force; T.sound.boom(0.35 * force); if (T.s.skipped) return; const q = p.clone().setY(0.08); T.blood.dust(q, 10, 1, 0.13); T.blood.chips(q, 70, 1.7, T.v.color === 'w'); T.gush(p, T.UP, 0.7 * force); T.blood.pool(q.x, q.z, 0.22, 0.8); }
async function kneel(T, sec = 0.45) { const { v, s } = T, y0 = v.root.position.y; s.over(sec, (k) => { v.root.position.y = y0 * (1 - T.smooth(k)); }); await T.pose(v, 'knees', sec); T.sound.thud(0.7); }
async function halves(T, normal, at, one, two, spin = 3) {
  const h = T.slice(normal.clone().normalize(), at); if (!h) return T.collapse(); T.launch(h[0], one, T.vec(T.d.x * spin, 0.5, T.d.z * spin), 0.13);
  if (two) T.launch(h[1], two, T.vec(-T.d.x * spin, 0, -T.d.z * spin), 0.13); else await fallHalf(T, h[1], at);
}
// The rider leaves the saddle.
const unhorse = (T, vel, spin = T.vec(4, 1, 5)) => T.tear(T.v, 'hips', vel, spin, 0.15);
const saddle = (T) => T.where(T.v.all.mount, 0, 0, 0.05), horseNeck = (T) => T.where(T.v.all.neck, 0, 0.05, 0.05);
function clash(T, p) { T.sound.crack(1); T.sound.hit(0.5); T.s.shake = 0.03; if (T.s.skipped) return; T.blood.magic(p, 40, 1.8, 1, { size: 0.007, life: 0.35 }); T.flashAt(p, 0xffc070, 3, 0.18); }
// A hand and its blade that go exactly where they are told.
function guide(T, w = 'R', part = 'wpn') { const g = { hand: T.hand(T.a, w), dir: T.d.clone(), k: 0 }, H = [g.hand.clone(), g.hand.clone()], D = [g.dir.clone(), g.dir.clone()]; let fresh = true; const stop = T.each((dt) => { // arm and blade have weight: they gather speed and lose it, instead of jumping to it
  if (g.k <= 0) { fresh = true; return; } const e = fresh ? 1 : 1 - Math.exp(-dt * 52); fresh = false; H[0].lerp(g.hand, e); H[1].lerp(H[0], e); D[0].lerp(g.dir, e); D[1].lerp(D[0], e); T.reach(T.a, w, H[1], g.k, 1); T.aim(T.a.all[part], D[1], g.k); }); g.end = async (sec = 0.25) => { await T.over(sec, (k) => { g.k = 1 - k; }); stop(); }; g.stop = stop; return g; }
async function thrust(T, { to = () => T.mid(), ready = 0.35, sec = 0.13, w = 'R', part = 'wpn', len = 0.5, deep = 0.55, over = 0.05, wait = 0.08, g = guide(T, w, part) } = {}) {
  const S = T.a.root.scale.x, out = (w === 'R' ? right(T) : left(T)).multiplyScalar(0.06 * S), back = () => T.where(T.a.all['arm' + w]).addScaledVector(T.d, -0.1 * S).addScaledVector(T.UP, over * S).add(out);
  const h0 = g.hand.clone(), d0 = g.dir.clone(), k0 = g.k; T.sound.slide(0.2); await T.over(ready, (k) => { const e = T.smooth(k), b = back(); g.k = Math.max(k0, e); g.hand = h0.clone().lerp(b, e); g.dir = d0.clone().lerp(to().sub(b).normalize(), e); }); await T.over(wait); T.sound.whoosh();
  await T.over(sec, (k) => { const b = back(), t = to(), dir = t.clone().sub(b).normalize(); g.hand = b.lerp(t.addScaledVector(dir, -len * S * deep), k * k); g.dir = dir; }); return g;
}
// Down into the knees, then thrown: on the way nothing pushes but the ground that was left, and the landing goes back into the knees.
const jump = (T, to, up, sec, ease = (k) => 0.75 * k + 0.25 * T.smooth(k)) => { const m0 = T.a.gone, y0 = Math.max(0, T.a.air || 0); T.sound.whoosh(); const dip = 0.2; return T.over(sec, (q) => { const k = Math.max(0, (q - dip) / (1 - dip)); T.a.brace = q < dip ? 0.08 : 0; T.place(m0 + (to - m0) * ease(k), y0 + (up - y0) * k + 1.12 * k * (1 - k)); T.a.air = up * k + y0 * (1 - k); if (q >= 1) T.a.thud = (1.12 + y0 - up) / (sec * (1 - dip)); }); };

// ---- Pawn ----
Object.assign(P, {
  crouch: from('p', 'wind', { 'hips@': [0, 0.36, -0.06], hips: [14, -46, 0], chest: [22, -26, 0], head: [-24, 60, 0], thighR: [-30, 0, -14], shinR: [84, 0, 0], thighL: [-74, 0, 10], shinL: [88, 0, 0], armR: [-56, 0, -64], foreR: [-50, 0, 0], wpn: [60, 0, -40] }),
  reap: from('p', 'hit', { 'hips@': [0, 0.35, 0.1], hips: [16, 40, 0], chest: [36, 34, -6], head: [-34, -44, 0], thighR: [10, 0, -10], shinR: [76, 0, 0], thighL: [-80, 0, 8], shinL: [84, 0, 0], armR: [-66, 0, 40], foreR: [-6, 0, 0], wpn: [66, 0, 40] }),
  backhand: from('p', 'hit', { hips: [6, 40, 0], chest: [10, 40, 0], head: [-6, -60, 0], armR: [-92, 0, 60], foreR: [-70, 0, 0], wpn: [70, 0, 40] }),
  perched: from('p', 'guard', { 'hips@': [0, 0.4, 0], hips: [26, 0, 0], chest: [26, 0, 0], head: [-10, 0, 0], thighR: [-60, 0, -26], shinR: [96, 0, 0], thighL: [-64, 0, 26], shinL: [98, 0, 0], armL: [-80, 0, 30] }),
  thrown: from('p', 'hit', { hips: [12, 30, 0], chest: [34, 26, 0], head: [-22, -30, 0], armR: [-104, 0, 10], foreR: [-2, 0, 0] }),
});
const pawnSword = {
  p: pawn[2],
  n: { name: 'The horse first, then the rider', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.stride(0.34, 0.42); sound.step(); await blow(T, P.crouch, 0.5, P.reap, 0.2); T.hit(0.9, 0.35); sever(T, 'foreLegR', left(T)); sever(T, 'foreLegL', left(T), 0.7); sound.roar(1.7); T.pose(a, P.backhand, 0.35, T.soft);
    await kneel(T, 0.5); s.shake = 0.03; T.pose(v, { ...POSES.n.knees, chest: [44, 0, 10], head: [20, 0, 0] }, 0.3); await s.over(0.25); sound.step(); T.stride(0.46, 0.4); await blow(T, 'wind', 0.42, 'hit', 0.16); T.hit(0.9, 0.55); T.gush(T.headAt(), d.clone().addScaledVector(UP, 0.7)); T.behead(); T.drop(); T.pose(a, 'after', 0.35, T.soft); await T.collapse(0.9, true); await s.over(0.3);
  } },
  b: { ...pawn[1] },
  r: { name: 'Down through the neck', async play(T) {
    const { s, a, v, sound, UP } = T, top = () => T.neckAt(), up = top().y - (T.tower ? 0.12 : 0.32); s.wide = 1.35; s.lift = 0.25; T.pose(a, P.crouch, 0.35); await T.stride(0.1, 0.35); T.pose(a, P.perched, 0.4); await jump(T, T.gap - 0.28, up, 0.46); a.gone = T.gap - 0.28; sound.step(); s.shake = 0.03; T.pose(v, 'flinch', 0.3);
    const g = guide(T); await s.over(0.4, (k) => { g.k = k; const n = top(); g.hand = n.addScaledVector(UP, 0.62 * T.smooth(k)); g.dir = T.vec(0, -1, 0).addScaledVector(T.d, 0.2); }); await s.over(0.16); sound.whoosh(); await s.over(0.1, (k) => { g.hand = top().addScaledVector(UP, 0.62 - 0.44 * k * k); }); T.hit(1.2, 0.7); T.gush(top(), UP, 1.3); T.jet(v, 'chest', 0, T.neck, T.neckZ, 2, 1.6); sound.gore(); if (!s.skipped && T.tower) T.blood.chips(top(), 90, 1.6, v.color === 'w');
    await s.over(0.45, (k) => { g.dir = T.vec(0.25 * Math.sin(k * 14), -1, 0.25 * Math.cos(k * 9)); }); T.behead(); await s.over(0.12, (k) => { g.hand = top().addScaledVector(UP, 0.18 + 0.4 * k); }); g.end(0.3); T.pose(a, 'guard', 0.5); jump(T, 0.05, 0, 0.55); await s.over(0.4); a.air = 0;
    if (T.tower) { sound.rubble(); await s.over(0.2); T.shatter(0.75, T.d, 0.5); await s.over(0.9); } else { T.drop(); await T.collapse(1.1); await s.over(0.3); }
  } },
  q: { name: 'Parry, wrist, throat', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.stride(0.24, 0.3); await T.pose(a, P.bash, 0.3); T.pose(v, 'wind', 0.3); await s.over(0.32); sound.whoosh(); T.pose(v, 'hit', 0.14, fast); await s.over(0.12); clash(T, T.where(a.all.foreL)); a.root.position.y += 0; T.pose(a, { ...P.bash, chest: [2, 10, 0], hips: [-4, 30, 0] }, 0.12); await s.over(0.25);
    await blow(T, P.chop, 0.3, P.chopped, 0.15, 0.03); T.hit(0.8, 0.35); sever(T, 'armR', left(T), 0.7); T.pose(v, 'reel', 0.3, T.soft); await s.over(0.2); T.stride(0.42, 0.3); sound.step(); await blow(T, 'wind', 0.36, 'hit', 0.15); T.hit(0.9, 0.6); T.gush(T.headAt(), left(T).addScaledVector(UP, 0.7)); T.behead(); T.pose(a, 'after', 0.35, T.soft); await T.collapse(); await s.over(0.3);
  } },
};
const pawnAxe = {
  p: pawn[0],
  n: { name: 'Through the horse’s neck', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.stride(0.3, 0.4); sound.step(); await blow(T, P.chop, 0.55, P.chopped, 0.18); T.hit(1.1, 0.6); const n = horseNeck(T); T.gush(n, UP, 1.3); T.tear(v, 'neck', left(T).multiplyScalar(0.7).addScaledVector(UP, 0.9), undefined, 0.1); T.jet(v, 'mount', 0, 0.09, 0.2, 2.2, 1.8);
    T.pose(v, 'reel', 0.25, T.soft); await s.over(0.3); T.stride(0.1, 0.35); unhorse(T, d.clone().multiplyScalar(-0.55).addScaledVector(UP, 1.1).addScaledVector(right(T), 0.7), T.vec(-5 * d.z, 0, 5 * d.x)); await T.collapse(0.8); T.pose(a, P.crouch, 0.35); await s.over(0.3); const p = T.mid(); sound.whoosh(); T.pose(a, P.chopped, 0.16, fast); await s.over(0.13); slam(T, p.setY(0.12), 0.7); await s.over(0.5);
  } },
  b: { name: 'Split to the hips', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.stride(0.38, 0.4); sound.step(); await blow(T, P.chop, 0.6, P.chopped, 0.17, 0.16); const at = T.headAt(); T.hit(1.2, 0.8); T.gush(at, UP, 1.4); T.drop(); await s.over(0.05); const w = right(T); await halves(T, w, at, w.clone().multiplyScalar(0.75).addScaledVector(UP, 0.5), w.clone().multiplyScalar(-0.75).addScaledVector(UP, 0.45), 2); T.pose(a, 'after', 0.4); await s.over(1);
  } },
  r: { name: 'Felled like a tree', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.stride(0.4, 0.45); sound.step(); s.wide = 1.25; const foot = () => T.where(v.all[T.tower ? 'thighR' : 'armR'], 0, -0.05, 0);
    for (let i = 0; i < 2; i++) { await blow(T, P.crouch, i ? 0.3 : 0.45, P.reap, 0.16, 0.03); T.hit(0.8, 0.12); if (!s.skipped) T.blood.chips(foot(), 80, 1.6, v.color === 'w'); T.gush(foot(), left(T), 0.5); T.pose(v, i ? 'reel' : 'flinch', 0.2); }
    await blow(T, P.crouch, 0.34, P.reap, 0.15, 0.05); T.hit(1.1, 0.4); sever(T, T.tower ? 'thighR' : 'armR', left(T), 1); sound.creak(); T.pose(a, 'guard', 0.5); T.stride(0.1, 0.5); T.drop(); const p = v.group.position.clone().addScaledVector(d, 0.2); await T.topple(v, p, T.vec(d.z, 0, -d.x), 1.5, 0.85); slam(T, p.clone().addScaledVector(d, 0.5), 1.1); if (T.tower) T.shatter(0.5, d, 0.4); else T.behead(d.clone().multiplyScalar(0.8).addScaledVector(UP, 0.8)); await s.over(1);
  } },
  q: { name: 'The thrown axe', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.stride(-0.05, 0.4); await T.pose(a, P.chop, 0.5); await s.over(0.15); sound.whoosh(); T.pose(a, P.thrown, 0.16, fast); await s.over(0.1);
    const axe = T.prop('axe'), p0 = T.hand(a, 'R'), aim = () => T.mid().addScaledVector(UP, 0.05); T.arm(null, null); let k1 = 0; await s.over(0.3, (k) => { k1 = k; const t = aim(); axe.position.lerpVectors(p0, t.addScaledVector(d, -0.26), k); axe.position.y += 0.14 * Math.sin(Math.PI * k); axe.rotation.set(0, Math.atan2(d.x, d.z), 0); axe.rotateX(k * 12.57); }); void k1;
    pierce(T, 1.1, 0.6); T.drop(); if (!s.skipped) v.all.chest.attach(axe); T.pose(v, 'reel', 0.3, T.soft); await s.over(0.4); await kneel(T); for (const m of [0.25, 0.5]) { sound.step(); await T.stride(m, 0.3); }
    let k0 = 0; const hold = s.each(() => T.reach(a, 'R', T.where(axe), k0, 1)); T.pose(a, 'guard', 0.3); await s.over(0.3, (k) => { k0 = k; }); await s.over(0.12); sound.gore(); T.gush(T.mid(), d.clone().negate().addScaledVector(UP, 0.6), 0.8); hold(); if (!s.skipped) axe.removeFromParent(); T.rearm(); T.pose(a, P.chop, 0.2); await s.over(0.25); await T.pose(a, P.boot, 0.18); sound.thud(1); s.shake = 0.03; await T.collapse(0.8, true); await s.over(0.3);
  } },
};

// ---- Knight ----
Object.assign(N, {
  kick: from('n', 'guard', { 'mount@': [0, 0.55, 0.02], mount: [30, 0, 0], neck: [26, 0, 0], hindLegR: [84, 0, 0], hindShinR: [6, 0, 0], hindLegL: [78, 0, 0], hindShinL: [10, 0, 0], foreLegR: [-30, 0, 0], foreLegL: [-24, 0, 0], chest: [-22, 0, 0] }),
  tuck: from('n', 'guard', { 'mount@': [0, 0.5, 0.04], mount: [14, 0, 0], hindLegR: [-34, 0, 0], hindShinR: [70, 0, 0], hindLegL: [-28, 0, 0], hindShinL: [64, 0, 0], chest: [-8, 0, 0] }),
});
const canter = (T, f, rate = 15) => { let t = 0; return T.each((dt) => { t += dt * rate; const wide = stretch(f), g = (n, p, m, c) => { const o = f.all[n]; if (o && !o.userData.loose) o.rotation.set((c + m * wide * Math.sin(t + p)) * Math.PI / 180, 0, 0); }; g('foreLegR', 0, 48, -14); g('foreShinR', -1.2, 40, 40); g('foreLegL', 0.6, 48, -14); g('foreShinL', -0.6, 40, 40); g('hindLegR', 3, 42, 6); g('hindShinR', 2, 34, 26); g('hindLegL', 3.6, 42, 6); g('hindShinL', 2.6, 34, 26); }); };
const lance = {
  p: knight[1],
  n: { name: 'The joust', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.4; const back = T.vec(0, 0, -1), z0 = v.root.position.clone(), away = d.clone().applyAxisAngle(UP, -v.yaw); s.over(0.55, (k) => { v.root.position.copy(z0).addScaledVector(away, 0.35 * T.smooth(k)); v.root.position.y = z0.y * (1 - T.smooth(k)); }); void back; T.stride(-0.45, 0.55); T.pose(v, 'wind', 0.55); sound.roar(1.6); await T.pose(a, N.raise, 0.55); await s.over(0.2);
    T.pose(a, N.couch, 0.22); T.pose(v, N.couch, 0.22); const r1 = canter(T, a), r2 = canter(T, v), aim = s.each(() => { T.aim(a.all.wpn, T.mid().sub(T.hand(a, 'R'))); }); for (let i = 0; i < 4; i++) s.over(0.1 * i).then(() => sound.step()); s.over(0.42, (k) => { v.root.position.copy(z0).addScaledVector(away, 0.35 - 0.3 * k * k).setY(0); }); await T.stride(0.06, 0.42, { ease: fast });
    pierce(T, 1.3, 0.8); T.drop(); r1(); r2(); if (!s.skipped) T.blood.chips(T.mid(), 60, 2, v.color === 'w'); unhorse(T, d.clone().multiplyScalar(1.5).addScaledVector(UP, 1.7), T.vec(d.z * 5, 0, -d.x * 5)); T.pose(v, 'reel', 0.35, T.soft); T.pose(a, N.raise, 0.5); await s.over(0.15); aim(); await s.over(0.75); sound.roar(1.8); await T.collapse(1.1); T.pose(a, 'guard', 0.4); await s.over(0.4);
  } },
  b: { name: 'Nailed to the floor', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.2; T.stride(-0.2, 0.4); await T.pose(a, 'guard', 0.4); const run = canter(T, a, 18); await T.stride(0.3, 0.35, { ease: fast }); run(); T.hit(0.6, 0.12); T.drop(); s.shake = 0.04; T.pose(a, 'guard', 0.3); T.stride(0.1, 0.45); await T.collapse(0.75);
    T.pose(a, 'wind', 0.5); sound.roar(1.5); await T.stride(0.4, 0.5); const g = guide(T), t = () => T.mid(); await s.over(0.3, (k) => { g.k = k; g.hand = T.where(a.all.armR).addScaledVector(UP, 0.26); g.dir = t().sub(g.hand).normalize(); }); await s.over(0.1); T.pose(a, 'hit', 0.2, fast); await s.over(0.14, (k) => { g.hand = T.where(a.all.armR).addScaledVector(UP, 0.26 - 0.3 * k).addScaledVector(d, 0.14 * k); g.dir = t().sub(g.hand).normalize(); });
    slam(T, t(), 1.1); T.wound(v, 'chest', 0, 0.1, 0, 0.09); sound.crack(1); for (let i = 0; i < 3; i++) { T.pose(v, { ...POSES.b.down, armR: [-150, 0, -34 - 20 * (i & 1)], armL: [-30 - 30 * (i & 1), 0, 50], head: [10 + 16 * (i & 1), 30, 0] }, 0.14); await s.over(0.17); } await s.over(0.2); sound.gore(); T.gush(t(), UP, 0.7); g.end(0.3); await T.pose(a, 'guard', 0.45); await s.over(0.3);
  } },
  r: { name: 'Kicked to rubble', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.3; T.stride(-0.15, 0.4); await T.pose(a, N.couch, 0.4); const run = canter(T, a), g = s.each(() => T.aim(a.all.wpn, T.headAt().sub(T.hand(a, 'R')))); await T.stride(0.16, 0.34, { ease: fast }); run(); T.hit(1, 0.45); T.gush(T.headAt(), d.clone().addScaledVector(UP, 0.6)); T.behead(d.clone().multiplyScalar(1).addScaledVector(UP, 1.4)); T.drop(); T.pose(v, 'reel', 0.3, T.soft); await s.over(0.25); g();
    T.pose(a, N.tuck, 0.4); T.spin(a, Math.PI, 0.45); T.stride(0.02, 0.45); await s.over(0.5); sound.roar(1.6); for (let i = 0; i < 2; i++) { await T.pose(a, N.tuck, i ? 0.22 : 0.1); sound.whoosh(); T.stride(0.14 + 0.08 * i, 0.13); await T.pose(a, N.kick, 0.13, fast); T.hit(1.2, i ? 0.6 : 0.2); sound.boom(0.4); if (!s.skipped) T.blood.chips(T.mid(), 90, 2, v.color === 'w'); T.gush(T.mid(), d, 0.7); if (!i) { sever(T, 'armL', left(T)); await s.over(0.1); } }
    T.shatter(1.4, d, 0.9); await T.pose(a, 'guard', 0.5); T.spin(a, Math.PI, 0.5); await s.over(0.8);
  } },
  q: { name: 'Under the hooves', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.15; T.stride(0.1, 0.4); sound.roar(1.6); for (let i = 0; i < 3; i++) { await T.pose(a, 'wind', i ? 0.34 : 0.55); await s.over(0.08); T.stride(0.24 + 0.1 * i, 0.2); sound.whoosh(); await T.pose(a, 'hit', 0.17, fast); if (i === 0) { T.hit(1, 0.35); sever(T, 'armL', left(T), 0.6); T.drop(); T.pose(v, 'reel', 0.2); s.over(0.2).then(() => kneel(T, 0.3)); await s.over(0.3); } else if (i === 1) { slam(T, T.mid(), 0.9); T.pose(v, 'down', 0.25, T.strong); await s.over(0.1); } }
    slam(T, T.mid(), 1.3); T.shatter(0.8, UP, 0.7); await s.over(0.5); await T.pose(a, 'guard', 0.45); await s.over(0.4);
  } },
};
const lashAt = (T, u) => async (target, cut, force = 0.6) => { const { s, sound } = T; u.goal = target; u.pull = 1; sound.whip(); await s.over(0.14); cut(); T.hit(force, 0.22); u.bloody(); await s.over(0.06); u.pull = 0; await s.over(0.22); };
const urumi = {
  p: knight[2],
  n: { name: 'The blades take the legs', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.arm(null, null); s.wide = 1.25; const u = T.urumi(1.6, 5), lash = lashAt(T, u); T.pose(a, N.whirl, 0.4); let stop = circle(T, 12); sound.whip(); await s.over(0.9); sound.whip(); T.stride(0.22, 0.3); await s.over(0.3); stop(); T.pose(a, { ...N.lash, chest: [44, 26, -10] }, 0.18);
    await lash(T.where(v.all.foreShinR || v.all.mount), () => { sever(T, 'foreLegR', left(T), 0.7); sever(T, 'foreLegL', left(T), 0.7); }, 0.9); sound.roar(1.8); await kneel(T, 0.45); T.pose(a, N.whirl, 0.3); stop = circle(T, 16); await s.over(0.55); stop(); T.pose(a, N.lash, 0.18); u.goal = T.neckAt(); u.pull = 1; sound.whip(); await s.over(0.2); T.mark(0.2, 0.5); const on = s.each(() => { u.goal = T.neckAt(); }); await s.over(0.2); T.pose(a, N.yank, 0.2, fast); await s.over(0.1); on(); u.pull = 0;
    T.hit(0.9, 0.55); T.gush(T.neckAt(), UP); T.behead(d.clone().multiplyScalar(-0.6).addScaledVector(UP, 1.7).addScaledVector(T.side, 0.4)); unhorse(T, d.clone().multiplyScalar(-0.35).addScaledVector(right(T), 0.8).addScaledVector(UP, 0.9)); await T.collapse(0.9, true); T.pose(a, 'guard', 0.4); await s.over(0.4); u.end();
  } },
  b: knight[0],
  r: { name: 'Stripped piece by piece', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.arm(null, null); s.wide = 1.3; const u = T.urumi(1.7, 5), lash = lashAt(T, u); T.pose(a, N.whirl, 0.4); let stop = circle(T, 14); sound.whip(); await s.over(0.8); T.stride(0.18, 0.4); stop(); const parts = T.tower ? ['armR', 'armL', 'thighR'] : [v.all.t2 ? 't2' : v.all.wingR ? 'wingR' : 'tail', 'armR', 'thighL'];
    for (const [i, n] of parts.entries()) { T.pose(a, i & 1 ? N.yank : N.lash, 0.16); await lash(T.where(v.all[n]), () => { if (!s.skipped) T.blood.chips(T.where(v.all[n]), 60, 1.6, v.color === 'w'); sever(T, n, i & 1 ? right(T) : left(T), 0.7); }, 0.8); T.pose(v, i & 1 ? 'reel' : 'flinch', 0.25); }
    T.pose(a, N.whirl, 0.25); stop = circle(T, 20); await s.over(0.45); stop(); T.pose(a, N.lash, 0.16); u.goal = T.headAt(); u.pull = 1; sound.whip(); await s.over(0.15); T.hit(1.1, 0.6); T.gush(T.headAt(), UP, 1.2); T.behead(); T.drop(); u.pull = 0; if (T.tower) { await s.over(0.3); T.shatter(0.9, d, 0.8); await s.over(0.8); } else await T.collapse(); T.pose(a, 'guard', 0.4); await s.over(0.4); u.end();
  } },
  q: { name: 'Three slices, one after the other', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.arm(null, null); s.wide = 1.2; const u = T.urumi(1.5, 5), lash = lashAt(T, u); T.pose(a, N.whirl, 0.4); let stop = circle(T, 13); sound.whip(); await s.over(0.7); T.stride(0.24, 0.4); await s.over(0.4); stop(); T.pose(a, N.lash, 0.16);
    await lash(T.headAt(), () => { T.gush(T.headAt(), UP); T.behead(); }, 0.8); T.pose(a, N.yank, 0.16); await lash(T.mid(), () => { sever(T, 'armR', right(T)); sever(T, 'armL', left(T)); T.drop(); }, 0.9); T.pose(a, N.whirl, 0.2); stop = circle(T, 22); await s.over(0.4); stop(); T.pose(a, N.lash, 0.15); const at = T.mid(); u.goal = at.clone(); u.pull = 1; sound.whip(); await s.over(0.14); T.hit(1.2, 0.7); T.gush(at, UP, 1.2); u.pull = 0;
    await halves(T, UP.clone().addScaledVector(right(T), 0.6), at, right(T).multiplyScalar(0.6).addScaledVector(d, 0.3).addScaledVector(UP, 0.7)); T.pose(a, 'guard', 0.4); await s.over(0.4); u.end();
  } },
};

// ---- Bishop ----
const wandTip = (T, f = T.a) => T.where(f.all.wpn, 0, 0, 0.45);
// Light at the tip of the wand; around: also circles the victim.
function sorcery(T, f = T.a) { const [hue, color] = f.color === 'w' ? [1, 0xffc070] : [0, 0x50ffb0], m = { power: 0, around: 0, hue, color }, bonds = coil(T, hueOf(hue), () => wandTip(T, f)); const quit = T.each(() => { const p = wandTip(T, f), { blood, world } = T; blood.magic(p, 2, 0, hue, { gather: 0.3, life: 0.4, size: 0.011 }); blood.magic(p, 1, 0.05, hue, { size: 0.035 + 0.05 * m.power, life: 0.09 }); if (m.around) { bonds.set(m.power, m.power); const c = T.mid(), t = T.s.t * 5; blood.magic(T.vec(c.x + Math.cos(t) * 0.3, c.y + T.rnd(0.4), c.z + Math.sin(t) * 0.3), 1, 0.4, hue, { size: 0.02, life: 0.6 }); } if (f === T.a) { world.flash.color.set(color); world.flash.position.copy(m.around ? T.mid().addScaledVector(T.side, 0.4) : p); world.flash.intensity = 2 * m.power; } }); m.stop = () => { quit(); bonds.off(); }; return m; }
const wands = {
  p: bishop[0],
  n: { name: 'Dropped from the sky', async play(T) {
    const { s, a, v, sound, UP } = T; s.wide = 1.55; s.lift = 0.4; sound.magic(2); const m = sorcery(T); m.around = 1; T.pose(a, B.lift, 0.5); sound.roar(1.7); T.pose(v, 'reel', 0.6); const y0 = v.root.position.y, r0 = v.root.rotation.y; await s.over(1, (k) => { m.power = k; v.root.position.y = y0 + 0.85 * T.smooth(k); v.root.rotation.y = r0 + 0.5 * k; }); await s.over(0.25);
    for (let i = 0; i < 2; i++) { sound.whoosh(); T.pose(a, B.cast, 0.14, fast); const y1 = v.root.position.y; T.pose(v, i ? 'down' : 'knees', 0.16); await s.over(0.16, (k) => { v.root.position.y = y1 * (1 - k * k); }); slam(T, T.mid(), 1.1 + 0.3 * i); if (!i) { T.drop(); sever(T, 'foreLegL'); sever(T, 'hindLegR'); await s.over(0.25); T.pose(a, B.lift, 0.4); T.pose(v, 'reel', 0.4); await s.over(0.55, (k) => { v.root.position.y = 1 * T.smooth(k); }); await s.over(0.15); } }
    m.stop(); T.world.flash.intensity = 0; T.shatter(1.1, UP, 0.9); await s.over(0.9); T.pose(a, 'guard', 0.4); await s.over(0.4);
  } },
  b: { name: 'Wand against wand', async play(T) {
    const { s, a, v, sound, d, UP, blood } = T; s.wide = 1.25; const m = sorcery(T), w = sorcery(T, v); sound.magic(1.6); T.pose(v, B.call, 0.6); T.pose(a, B.call, 0.6); await s.over(0.8, (k) => { m.power = w.power = k; }); T.pose(v, B.cast, 0.2, fast); await T.pose(a, B.cast, 0.2, fast); sound.boom(0.3); let x = 0.5;
    const mine = stream(T, hueOf(m.hue), 4, 0.075), theirs = stream(T, hueOf(w.hue), 4, 0.075), clear = s.each(() => { const p = wandTip(T), q = wandTip(T, v), c = p.clone().lerp(q, x); mine.set(p, c, 1.2, 0.05); theirs.set(q, c, 1.2, 0.05); }), beam = () => { fizz(); clear(); mine.off(); theirs.off(); }, fizz = s.each(() => { const p = wandTip(T), q = wandTip(T, v), c = p.clone().lerp(q, x); blood.magic(c, 5, 1.5, Math.random() < 0.5 ? m.hue : w.hue, { size: 0.012, life: 0.35 }); T.world.flash.position.copy(c); s.shake = 0.008; });
    await s.over(0.5, (k) => { x = 0.5 - 0.22 * T.smooth(k); }); sound.magic(0.9); await s.over(0.3); await s.over(0.55, (k) => { x = 0.28 + 0.7 * k * k; }); beam(); w.stop(); T.hit(1.1, 0.7); sound.crack(1); T.flashAt(wandTip(T, v), m.color, 8, 0.5); if (!s.skipped) blood.magic(wandTip(T, v), 130, 2.3, m.hue, { size: 0.016, life: 0.8 }); T.drop(d.clone().addScaledVector(UP, 1.6)); sever(T, 'armR', right(T), 0.9); T.pose(v, 'reel', 0.3, T.soft); await s.over(0.45); m.stop(); T.gush(T.headAt(), UP, 1.3); sound.boom(0.4); T.hit(0.8, 0.4); T.behead(UP.clone().multiplyScalar(2.6).addScaledVector(d, 0.4)); await T.collapse(); T.pose(a, 'guard', 0.4); await s.over(0.3);
  } },
  r: bishop[2],
  q: { name: 'Crushed from within', async play(T) {
    const { s, a, v, sound, UP, blood } = T; s.wide = 1.3; s.lift = 0.3; sound.magic(2.2); const m = sorcery(T); m.around = 1; T.pose(a, { ...B.lift, armL: [-96, 0, 10], foreL: [-40, 0, 0] }, 0.5); T.pose(v, B.spread, 0.6); T.drop(); const y0 = v.root.position.y, S = v.root.scale.x; await s.over(0.8, (k) => { m.power = k; v.root.position.y = y0 + 0.4 * T.smooth(k); });
    for (let i = 0; i < 3; i++) { sound.crack(0.8); sound.creak(); s.shake = 0.025; T.mark(0.1, 0.4 + 0.2 * i); const x0 = 1 - 0.13 * i; T.pose(v, i & 1 ? B.spread : { ...B.spread, armR: [-60, 0, -10], foreR: [-120, 0, 0], armL: [-60, 0, 10], foreL: [-120, 0, 0], chest: [40, 0, 0], head: [30, 0, 0] }, 0.2); await s.over(0.16, (k) => { const q = S * (x0 - 0.13 * k); v.root.scale.set(q, S * (1 + 0.05 * i), q); }); T.gush(T.mid(), UP, 0.5); T.gush(T.mid(), T.side, 0.3); await s.over(0.32); }
    sound.magic(0.6); await s.over(0.35, (k) => { v.root.scale.multiplyScalar(1 - 0.02 * k); if (!s.skipped) blood.magic(T.mid(), 6, 0, m.hue, { gather: 0.7, life: 0.3, size: 0.02 }); }); m.stop(); v.root.scale.setScalar(S); T.flashAt(T.mid(), m.color, 10, 0.7); sound.boom(0.9); T.hit(1.3, 0.7); if (!s.skipped) blood.magic(T.mid(), 150, 2.6, m.hue, { size: 0.018, life: 0.9 }); T.shatter(1.7, UP, 1.7); T.pose(a, B.cast, 0.3); await s.over(0.8); s.lift = 0; T.pose(a, 'guard', 0.4); await s.over(0.6);
  } },
};
// The bow hand holds the bow out, the other draws the string to the cheek.
async function archer(T) {
  const { s, a, v, sound, d } = T, L = 'R', D = 'L'; T.arm('bow', null); T.pose(a, B.lefty, 0.5); sound.step(); const S = a.root.scale.x, b = { pull: 0, goal: T.mid(), nocked: null };
  T.prop('arrow').visible = false; const line = [0, 1].map(() => { const m = T.prop(stringShape()); m.scale.setScalar(1); return m; });
  const hold = s.each(() => {
    const sh = T.where(a.all['arm' + L]), dir = b.goal.clone().sub(sh).normalize(); T.reach(a, L, sh.clone().addScaledVector(dir, 0.3 * S), 1, 0.3); const o = a.all.wpn; T.aim(o, dir);
    o.updateWorldMatrix(true, false); const top = o.localToWorld(T.vec(0, 0.355, -0.08)), bot = o.localToWorld(T.vec(0, -0.355, -0.08)), nock = o.localToWorld(T.vec(0, 0, -0.08 - 0.24 * b.pull)); if (b.pull > 0.02 || b.nocked) T.reach(a, D, nock, 1, 1.2);
    [top, bot].forEach((q, i) => { line[i].position.copy(q); line[i].lookAt(nock); line[i].scale.set(1, 1, q.distanceTo(nock)); }); if (b.nocked) { b.nocked.position.copy(nock).addScaledVector(dir, 0.37 * S); b.nocked.lookAt(b.nocked.position.clone().add(dir)); }
  });
  b.draw = async (at, sec) => { b.goal = at(); b.nocked = T.prop('arrow'); sound.creak(); await s.over(sec, (k) => { b.pull = T.smooth(k); b.goal = at(); }); };
  b.loose = () => { const arrow = b.nocked; b.nocked = null; sound.bow(); s.over(0.07, (k) => { b.pull = 1 - k; }); return arrow; };
  b.stick = (arrow, joint) => { const o = v.all[joint]; if (!s.skipped && !o.userData.loose) { o.attach(arrow); s.junk.delete(arrow); } sound.thud(0.5); };
  b.shoot = async (at, joint, sec, after) => { await b.draw(at, sec); await s.over(0.1); const arrow = b.loose(), p0 = arrow.position.clone(), p1 = at().addScaledVector(d, -0.04); await s.over(0.085, (k) => { arrow.position.lerpVectors(p0, p1, k); }); b.stick(arrow, joint); after(p1); return arrow; };
  b.end = () => { hold(); line.forEach((m) => { m.visible = false; }); }; await s.over(0.45); return b;
}
const bows = {
  p: { name: 'One arrow is enough', async play(T) {
    const { s, v, d, UP } = T, b = await archer(T); T.pose(v, { ...POSES.p.guard, armL: [-96, 0, 0], foreL: [-60, -20, 0], shield: [90, 0, 0] }, 0.4); await b.shoot(() => T.headAt(), 'head', 0.75, (p) => { T.hit(1.1, 0.8); T.gush(p.addScaledVector(d, 0.14), d.clone().addScaledVector(UP, 0.2), 1.2); T.wound(v, 'head', 0, 0.08, -0.05, 0.05); T.drop(); }); T.launch(v, d.clone().multiplyScalar(1.5).addScaledVector(UP, 0.9), T.vec(d.z * 3.4, 0, -d.x * 3.4), 0.13); await s.over(1); b.end(); await s.over(0.4);
  } },
  n: { name: 'Two for the horse, one for the rider', async play(T) {
    const { s, v, sound, d, UP } = T; s.wide = 1.2; const b = await archer(T); for (let i = 0; i < 2; i++) await b.shoot(() => (i ? T.where(v.all.mount, 0.02, 0, 0.2) : horseNeck(T)), i ? 'mount' : 'neck', i ? 0.3 : 0.5, (p) => { T.mark(0.1, 0.5); T.gush(p, d.clone().negate().addScaledVector(UP, 0.4), 0.5); T.jet(v, 'mount', 0.02, 0, 0.24, 1.8, 1); sound.gore(); sound.roar(1.8); T.pose(v, i ? 'reel' : 'flinch', 0.25); s.shake = 0.015; });
    await kneel(T, 0.5); T.pose(v, { ...POSES.n.knees, chest: [-6, 0, 0], head: [-10, 0, 0], armR: [-90, 0, -20], armL: [-100, 0, 20] }, 0.3); await b.shoot(() => T.headAt(), 'head', 0.5, (p) => { T.hit(0.9, 0.7); T.gush(p.addScaledVector(d, 0.14), d.clone().addScaledVector(UP, 0.3), 1); T.wound(v, 'head', 0, 0.08, -0.05, 0.05); T.drop(); }); unhorse(T, d.clone().multiplyScalar(0.8).addScaledVector(UP, 0.9)); await T.collapse(1, true); b.end(); await s.over(0.3);
  } },
  b: { name: 'Three arrows', async play(T) {
    const { s, v, sound, d, UP } = T, b = await archer(T);
    await b.shoot(() => T.mid().addScaledVector(T.side, 0.05), 'chest', 0.42, (p) => { T.mark(0.1, 0.45); sound.gore(); s.shake = 0.015; T.gush(p.addScaledVector(d, 0.15), d, 0.25); T.pose(v, 'reel', 0.25, T.soft); });
    await b.shoot(() => T.mid().addScaledVector(T.side, -0.05).addScaledVector(UP, -0.12), 'chest', 0.3, (p) => { T.mark(0.1, 0.65); sound.gore(); T.gush(p.addScaledVector(d, 0.15), d, 0.3); T.pose(v, 'flinch', 0.25, T.soft); T.jet(v, 'chest', 0, 0.08, 0.08, 1.6, 0.8); });
    await b.shoot(() => T.headAt(), 'head', 0.55, (p) => { T.hit(0.9, 0.6); T.mark(0.15, 0.85); T.gush(p.addScaledVector(d, 0.14), d.clone().addScaledVector(UP, 0.25), 1); T.wound(v, 'head', 0, 0.08, -0.05, 0.05); T.drop(); }); await T.collapse(); await s.over(0.2); b.end();
  } },
  r: { name: 'The fire arrow', async play(T) {
    const { s, a, v, sound, d, UP, blood } = T; s.wide = 1.35; const b = await archer(T); let lit = null; const fire = s.each(() => { if (!lit) return; const p = T.where(lit, 0, 0, 0.03); blood.magic(p, 4, 0.35, 1, { size: 0.03, life: 0.3 }); blood.magic(p, 1, 0, 1, { size: 0.12, life: 0.08 }); T.world.flash.color.set(0xff8030); T.world.flash.position.copy(p); T.world.flash.intensity = 1.6 + Math.random(); });
    s.over(0.3).then(() => { lit = b.nocked; sound.fuse(); }); await b.draw(() => T.mid(), 0.95); await s.over(0.25); const arrow = b.loose(), p0 = arrow.position.clone(), p1 = T.mid().addScaledVector(d, -0.1); lit = arrow; await s.over(0.11, (k) => { arrow.position.lerpVectors(p0, p1, k); }); b.stick(arrow, 'chest'); T.hit(0.6, 0.15); T.pose(v, 'reel', 0.4); sound.fuse(); let owed = 0; await s.over(0.85, (k) => { s.shake = 0.012 * k; if ((owed += k) > 1.5 && !s.skipped) { owed = 0; T.gush(T.mid(), T.vec(Math.random() - 0.5, 0.6, Math.random() - 0.5), 0.08); } });
    fire(); const c = T.mid(); sound.boom(1.4); s.shake = 0.09; T.flashAt(c.clone().addScaledVector(T.side, 0.4), 0xffa040, 16, 0.6); if (!s.skipped) for (let i = 0; i < 6; i++) blood.fire(c, T.vec(Math.cos(i), 0.6, Math.sin(i)), 9, 2.6); T.hit(1.5, 0.6); T.shatter(2, d, 1.6); if (!s.skipped) s.over(0.2).then(() => !s.skipped && blood.smoke(c, UP, 24, 1.1, 0.09)); await s.over(1.3); b.end(); T.pose(a, 'guard', 0.3); await s.over(0.3);
  } },
  q: { name: 'A rain of arrows', async play(T) {
    const { s, a, v, sound, d, UP, blood } = T; s.wide = 1.45; s.lift = 0.35; const b = await archer(T), sky = () => a.group.position.clone().addScaledVector(d, 0.8).setY(4);
    for (let i = 0; i < 3; i++) { await b.draw(sky, i ? 0.22 : 0.45); const arrow = b.loose(), p0 = arrow.position.clone(), dir = sky().sub(p0).normalize(); s.over(0.5, (k) => { arrow.position.copy(p0).addScaledVector(dir, 5 * k); if (k >= 1) arrow.visible = false; }); await s.over(0.1); } b.goal = T.mid(); T.pose(v, { ...POSES.q.guard, head: [-50, 0, 0], chest: [-14, 0, 0], armR: [-130, 0, -20], foreR: [-60, 0, 0], armL: [-130, 0, 20], foreL: [-60, 0, 0] }, 0.5); await s.over(0.65); T.drop();
    const spots = ['chest', 'armR', 'chest', 'armL', 'hips', 'head', 'chest', 'hips']; for (let i = 0; i < 14; i++) { const miss = i % 3 === 2, j = spots[i % 8], q = miss ? v.group.position.clone().add(T.vec(T.rnd(0.5), 0.12, T.rnd(0.5))) : T.where(v.all[j], T.rnd(0.03), 0.06, 0).add(T.vec(T.rnd(0.03), 0, T.rnd(0.03))), arrow = T.prop('arrow'), from1 = q.clone().add(T.vec(T.rnd(0.3), 3.2, T.rnd(0.3))); arrow.position.copy(from1); arrow.lookAt(q); s.over(0.16, (k) => { arrow.position.lerpVectors(from1, q, k); if (k >= 1) { sound.thud(0.4); if (miss) { if (!s.skipped) blood.chips(q, 8, 0.8, false); } else { b.stick(arrow, j); T.gush(q, UP, 0.22); sound.gore(); T.mark(0.1, 0.35 + 0.05 * i); } } }); if (i === 3) T.pose(v, 'reel', 0.3); if (i === 7) { T.hit(0.7, 0.4); kneel(T, 0.5); } await s.over(i < 3 ? 0.12 : 0.055); }
    await s.over(0.4); s.lift = 0; await T.collapse(1, true); b.end(); T.pose(a, 'guard', 0.3); await s.over(0.4);
  } },
};

// ---- King ----
Object.assign(K, {
  high: from('k', 'wind', { hips: [0, -8, 0], chest: [-18, 0, 0], head: [8, 8, 0], armR: [-190, 0, 14], foreR: [-40, 0, 14], wpn: [-30, 0, 0], armL: [-186, 0, -24], foreL: [-44, 0, -22] }),
  low: from('k', 'guard', { 'hips@': [0, 0.42, -0.02], hips: [10, -50, 0], chest: [26, -30, 0], head: [-20, 70, 0], thighR: [-8, 0, -14], shinR: [54, 0, 0], thighL: [-56, 0, 10], shinL: [62, 0, 0], armR: [-20, 0, -50], foreR: [-20, 0, 0], wpn: [100, 0, -20], armL: [-50, 0, -20], foreL: [-60, 0, 0] }),
  rise: from('k', 'guard', { 'hips@': [0, 0.52, 0.06], hips: [-8, 26, 0], chest: [-20, 30, 0], head: [-14, -40, 0], armR: [-168, 0, 20], foreR: [-6, 0, 0], wpn: [30, 0, 0], armL: [-20, 0, 50], cape: [30, 0, 0] }),
  punch: from('k', 'hit', { chest: [18, 40, 0], armR: [-92, 0, 6], foreR: [-2, 0, 0], armL: [20, 0, 34], foreL: [-90, 0, 0] }),
  cock: from('k', 'guard', { hips: [0, -40, 0], chest: [-6, -34, 0], head: [0, 66, 0], armR: [10, 0, -70], foreR: [-120, 0, 0], armL: [-80, 0, -10], foreL: [-40, 0, 0] }),
  smash: from('k', 'hit', { 'hips@': [0, 0.38, 0.06], hips: [22, 0, 0], chest: [46, 0, 0], head: [-30, 0, 0], armR: [-70, 0, -8], foreR: [-4, 0, 0], armL: [-70, 0, 8], foreL: [-4, 0, 0] }),
});
const kingSword = {
  p: king[0],
  n: { name: 'Horse and rider in one blow', async play(T) {
    const { s, a, sound, d, UP } = T; s.wide = 1.35; s.lift = 0.2; sound.step(); await T.pose(a, K.high, 0.6); await s.over(0.15); sound.roar(0.9); jump(T, 0.36, 0, 0.42).then(() => { a.air = 0; }); await s.over(0.26); sound.whoosh(); T.pose(a, 'hit', 0.17, fast); await s.over(0.15); const at = saddle(T), w = right(T); T.hit(1.5, 0.9); s.shake = 0.08; T.gush(T.mid(), UP, 1.5); T.gush(horseNeck(T), UP, 1); T.drop(); await halves(T, w, at, w.clone().multiplyScalar(0.85).addScaledVector(UP, 0.5), w.clone().multiplyScalar(-0.85).addScaledVector(UP, 0.45), 2.2); T.pose(a, 'after', 0.4); await s.over(1.1);
  } },
  b: { name: 'On his knees', async play(T) {
    const { s, a, v, sound, d, UP } = T; T.stride(0.4, 0.45); sound.step(); await blow(T, K.cock, 0.4, K.punch, 0.14, 0.05); T.hit(0.7, 0.15); T.gush(T.headAt(), d, 0.3); T.pose(v, 'reel', 0.25, T.soft); T.drop(); await s.over(0.25); await kneel(T, 0.5); T.pose(v, { ...POSES.b.knees, chest: [34, 0, 0], head: [38, 0, 0] }, 0.5); T.stride(0.34, 0.3); await T.pose(a, K.high, 0.75); await s.over(0.4); sound.whoosh(); T.pose(a, K.smash, 0.17, fast); await s.over(0.145); T.hit(1.2, 0.9); T.gush(T.neckAt(), d.clone().addScaledVector(UP, 0.6), 1.3); T.behead(d.clone().multiplyScalar(-0.35).addScaledVector(T.side, 0.5).addScaledVector(UP, 0.7)); await s.over(0.7); await T.collapse(1.2, true); await s.over(0.3);
  } },
  r: { name: 'The sword wakes the ground', async play(T) {
    const { s, a, v, sound, d, UP, blood } = T; s.wide = 1.45; s.lift = 0.2; T.stride(0.05, 0.3); await T.pose(a, K.high, 0.55); await s.over(0.2); sound.whoosh(); const g = guide(T); T.pose(a, K.plant, 0.2, fast); await s.over(0.18, (k) => { g.k = k; g.hand = T.where(a.all.armR).addScaledVector(d, 0.2).addScaledVector(UP, 0.05 - 0.12 * k); g.dir = T.vec(0, -1, 0); }); sound.crack(1); sound.boom(0.6); s.shake = 0.06; const p0 = T.hand(a, 'R').setY(0); if (!s.skipped) { blood.chips(p0, 60, 1.6, false); blood.dust(p0, 10, 0.9); } await s.over(0.3);
    const V = v.group.position, up = (p, size, sec) => { const m = T.prop('spike'); m.scale.setScalar(size); m.position.copy(p).setY(-1.7 * size); m.rotation.y = Math.random() * 6; if (!s.skipped) { blood.chips(p.clone().setY(0.05), 40, 1.6, false); blood.dust(p.clone().setY(0.1), 6, 0.8, 0.11); } sound.hit(0.5); return s.over(sec, (k) => { m.position.y = -1.7 * size * (1 - T.soft(k)); }).then(() => m); }; for (const [i, k] of [0.35, 0.62].entries()) { up(p0.clone().lerp(V, k), 0.28 + 0.12 * i, 0.12); s.shake = 0.04; await s.over(0.13); }
    const big = up(V.clone(), T.tower ? 0.95 : 0.85, 0.1); await s.over(0.05); T.hit(1.6, 0.9); s.shake = 0.09; T.gush(T.mid(), UP, 1.6); T.wound(v, 'chest', 0, chestY(T), 0, 0.12); T.jet(v, 'chest', 0, chestY(T), 0.08, 2.4, 1.6); T.drop(); const y0 = v.root.position.y; T.pose(v, 'reel', 0.2, T.soft); s.over(0.14, (k) => { v.root.position.y = y0 + 0.32 * T.soft(k); }); await big; await s.over(0.7); sever(T, 'armL', left(T)); sever(T, 'armR', right(T)); await s.over(0.3); T.behead(); T.shatter(1, UP, 0.8); g.end(0.35); T.pose(a, 'guard', 0.5); await s.over(1);
  } },
  q: { name: 'Lifted on the blade', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.25; T.stride(0.2, 0.35); await T.pose(a, K.coil, 0.3); T.pose(v, 'wind', 0.25); await s.over(0.28); T.pose(v, 'hit', 0.14, fast); T.pose(a, K.sweep, 0.15, fast); await s.over(0.12); clash(T, T.hand(v, 'R')); sever(T, 'wpn', left(T), 0.05); await s.over(0.3); T.pose(a, K.cock, 0.3); T.stride(0.3, 0.3); const g = await thrust(T, { len: LEN.legend, ready: 0.32, deep: 0.5 }); pierce(T, 1.2, 0.8); T.drop(); T.pose(v, 'reel', 0.4, T.soft); await s.over(0.35);
    let up = 0; const h0 = g.hand.clone(), hang = carry(T, () => g.hand.clone().addScaledVector(g.dir, LEN.legend * a.root.scale.x * 0.5), 0.6), e0 = g.dir.clone(); T.pose(a, K.held, 0.7); s.lift = 0.3; const raise = s.each(() => { g.dir = e0.clone().multiplyScalar(1 - 0.55 * up).addScaledVector(UP, up).normalize(); g.hand = h0.clone().lerp(T.where(a.all.armR).addScaledVector(UP, 0.18).addScaledVector(d, 0.3), up); }); await s.over(0.75, (k) => { up = T.smooth(k); }); if (!s.skipped) T.blood.spray(T.mid(), T.vec(0, -1, 0), { count: 160, speed: 1, spread: 0.6, size: 0.009 }); await s.over(0.55); sound.gore(); await s.over(0.16, (k) => { up = 1 - 0.9 * k * k; }); hang(); raise(); T.launch(v, d.clone().multiplyScalar(1.6).addScaledVector(UP, 0.8), T.vec(d.z * 4, 0, -d.x * 4)); g.end(0.3); s.lift = 0; T.pose(a, 'guard', 0.5); await s.over(1.1);
  } },
};
const kingAxe = {
  p: { name: 'Under the chin', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.3; s.lift = 0.25; T.stride(0.34, 0.45); sound.step(); await blow(T, K.low, 0.5, K.rise, 0.2, 0.14); T.hit(1.3, 0.8); T.gush(T.headAt(), UP, 1.4); T.drop(); T.behead(UP.clone().multiplyScalar(3.1).addScaledVector(d, 0.35)); T.launch(v, UP.clone().multiplyScalar(1.7).addScaledVector(d, 1), T.vec(d.z * 6, 0, -d.x * 6), 0.13); await s.over(1.2); s.lift = 0; T.pose(a, 'guard', 0.4); await s.over(0.4);
  } },
  n: { name: 'The horse’s head, the rider’s waist', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.3; T.stride(0.26, 0.45); sound.step(); await blow(T, K.high, 0.5, 'hit', 0.18); T.hit(1, 0.35); T.gush(horseNeck(T), UP, 1.2); T.tear(v, 'neck', left(T).addScaledVector(UP, 0.8), undefined, 0.1); T.jet(v, 'mount', 0, 0.09, 0.2, 1.8, 1.8); T.pose(v, 'reel', 0.3); await s.over(0.15); await T.pose(a, K.coil, 0.32); sound.whoosh(); T.spin(a, Math.PI * 2, 0.4, (k) => k * k * (2 - k)); T.stride(0.4, 0.4); await s.over(0.22); T.pose(a, K.sweep, 0.18); await s.over(0.13);
    const at = T.where(v.all.chest, 0, 0.02, 0); T.hit(1.2, 0.7); T.gush(at, UP, 1.2); T.drop(); await halves(T, UP, at, left(T).multiplyScalar(0.8).addScaledVector(UP, 0.9).addScaledVector(d, 0.3)); await s.over(0.3);
  } },
  b: { name: 'Cloven from neck to hip', async play(T) {
    const { s, a, v, d, UP, sound } = T; T.stride(0.38, 0.45); sound.step(); await blow(T, K.high, 0.55, 'hit', 0.18, 0.15); const at = T.mid(), w = right(T); T.hit(1.3, 0.9); T.gush(at, UP.clone().addScaledVector(w, 0.4), 1.4); T.drop(); await halves(T, w.clone().multiplyScalar(-0.75).addScaledVector(UP, 0.62), at, w.clone().multiplyScalar(-0.7).addScaledVector(UP, 0.6).addScaledVector(d, 0.2)); T.pose(a, 'after', 0.3); await s.over(0.4);
  } },
  r: { name: 'Three great cuts', async play(T) {
    const { s, a, v, d, UP, sound } = T; s.wide = 1.35; T.stride(0.4, 0.45); sound.step(); await blow(T, K.coil, 0.45, K.sweep, 0.17); T.hit(1, 0.25); if (!s.skipped) T.blood.chips(T.where(v.all.armR), 80, 1.8, v.color === 'w'); sever(T, 'armR', left(T), 0.8); T.pose(v, 'flinch', 0.2); await blow(T, K.low, 0.36, K.rise, 0.17, 0.04); T.hit(1, 0.25); sever(T, 'armL', UP.clone().addScaledVector(left(T), 0.6), 0.8); T.drop(); T.pose(v, 'reel', 0.25); await T.pose(a, K.high, 0.4); await s.over(0.2); sound.whoosh(); T.pose(a, 'hit', 0.17, fast); await s.over(0.14); const at = T.mid(), w = right(T); T.hit(1.5, 0.9); s.shake = 0.08; T.gush(at, UP, 1.6);
    if (T.tower) { T.behead(UP.clone().multiplyScalar(1.6)); T.shatter(1, w, 0.8); } else await halves(T, w, at, w.clone().multiplyScalar(0.7).addScaledVector(UP, 0.4), w.clone().multiplyScalar(-0.7).addScaledVector(UP, 0.4), 2); await s.over(1.1);
  } },
  q: { name: 'The whirl', async play(T) {
    const { s, a, v, d, UP, sound } = T; s.wide = 1.2; T.stride(0.06, 0.35); await T.pose(a, K.coil, 0.4); for (let i = 0; i < 2; i++) { sound.whoosh(); T.spin(a, Math.PI * 2, 0.42 - 0.06 * i); T.stride(0.2 + 0.18 * i, 0.4); T.pose(a, K.sweep, 0.3); await s.over(0.28); if (!i) { T.hit(0.7, 0.12); sever(T, 'armR', left(T)); T.drop(); T.pose(v, 'reel', 0.2); await s.over(0.12); T.pose(a, K.coil, 0.1); } } T.hit(1.1, 0.8); T.gush(T.headAt(), left(T).addScaledVector(UP, 0.8), 1.2); T.behead(left(T).multiplyScalar(0.9).addScaledVector(UP, 1.3)); await s.over(0.45); await T.pose(a, from('k', 'guard', { hips: [-14, 0, 0], thighL: [-88, 0, 4], shinL: [12, 0, 0], 'hips@': [0, 0.5, 0] }), 0.2); sound.thud(1); s.shake = 0.03; T.launch(v, d.clone().multiplyScalar(1.4).addScaledVector(UP, 0.7), T.vec(d.z * 3, 0, -d.x * 3), 0.13); T.pose(a, 'guard', 0.5); await s.over(1);
  } },
};
// The king drives his sword into the board, lets go of it and gets down to use his hands. Gives back the way he takes it again.
async function plantSword(T) {
  const { s, a, sound, d, UP, blood } = T; s.wide = 1.3; await T.pose(a, K.high, 0.55); await s.over(0.12); const foot = a.group.position.clone().addScaledVector(d, 0.3).addScaledVector(right(T), 0.32).setY(0), g = guide(T), top = foot.clone().setY(1.02), h0 = T.hand(a, 'R'); T.pose(a, { ...K.plant, chest: [10, -14, 0] }, 0.3);
  await s.over(0.22, (k) => { g.k = T.smooth(k); g.hand = h0.clone().lerp(top, k); g.dir = T.vec(0, -1, 0); }); sound.whoosh(); T.pose(a, K.plant, 0.16, fast); await s.over(0.13, (k) => { g.k = 1; g.hand = top.clone().setY(1.02 - 0.36 * k * k); }); sound.crack(1); sound.hit(0.8); sound.boom(0.35); s.shake = 0.05; if (!s.skipped) { blood.chips(foot.clone().setY(0.03), 70, 1.5, false); blood.dust(foot.clone().setY(0.06), 9, 0.8, 0.1); T.ripple(foot.x, foot.z, 0.8); }
  const w = a.all.wpn; w.updateWorldMatrix(true, false); const m = T.prop(T.held.R || 'legend'); w.matrixWorld.decompose(m.position, m.quaternion, m.scale); T.arm(null, null); let hum = 0.05; const q0 = m.quaternion.clone(), ring = s.each((dt) => { hum *= Math.exp(-dt * 4); m.quaternion.copy(q0); m.rotateX(hum * Math.sin(s.t * 60)); }); await s.over(0.16); g.end(0.25); T.pose(a, { ...POSES.k.guard, armR: [-10, 0, -34], foreR: [-20, 0, 0], armL: [-10, 0, 34], foreL: [-20, 0, 0], chest: [-8, 0, 0], head: [10, 0, 0] }, 0.35); await s.over(0.3); sound.step();
  return async () => { ring(); m.quaternion.copy(q0); T.pose(a, 'guard', 0.4); await T.stride(0.26, 0.45); let k0 = 0; const grip = m.position.clone(), hold = s.each(() => T.reach(a, 'R', grip, k0, 1)); await s.over(0.28, (k) => { k0 = T.smooth(k); }); sound.creak(); const p0 = m.position.clone(); await s.over(0.3, (k) => { m.position.copy(p0).addScaledVector(UP, 0.34 * T.smooth(k)); grip.copy(m.position); }); m.visible = false; T.rearm(); hold(); T.pose(a, 'guard', 0.35); await s.over(0.3); };
}
const byHand = (k) => ({ name: k.name, async play(T) { const take = await plantSword(T); await k.play(T); await take(); } });
const kingHands = {
  p: king[1],
  n: { name: 'Dragged from the saddle', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.35; T.stride(0.34, 0.45); sound.step(); await blow(T, K.cock, 0.45, K.punch, 0.14, 0.12); T.hit(1.2, 0.5); sound.boom(0.3); T.gush(horseNeck(T), d, 1); T.tear(v, 'neck', d.clone().multiplyScalar(0.8).addScaledVector(left(T), 0.7).addScaledVector(UP, 1), undefined, 0.1); T.jet(v, 'mount', 0, 0.09, 0.2, 1.8, 1.8); T.pose(v, 'reel', 0.25); await s.over(0.25); s.over(0.55, (k) => { v.root.position.y = v.height * (1 - k); }); T.pose(v, { ...POSES.n.knees, chest: [10, 0, 0] }, 0.5); T.pose(a, K.grip, 0.4); T.stride(0.4, 0.4); await s.over(0.5);
    let k0 = 0, lift = 0; const l = unhorse(T, T.vec()); if (l) l.held = true; const p0 = l ? l.o.position.clone() : T.vec(), q0 = l?.o.quaternion.clone(), up = () => T.where(a.all.chest).addScaledVector(UP, 0.78).addScaledVector(d, 0.1); const hold = s.each(() => { if (l?.held) { l.o.position.lerpVectors(p0, up(), lift); l.o.quaternion.copy(q0); l.o.rotateX(-1.5 * lift); } const c = T.where(v.all.hips); T.reach(a, 'R', c.clone().addScaledVector(right(T), 0.12), k0, 1); T.reach(a, 'L', c.clone().addScaledVector(left(T), 0.12), k0, 1); }); await s.over(0.25, (k) => { k0 = k; }); sound.gore(); T.drop(); T.pose(a, K.held, 0.6); s.lift = 0.35; await s.over(0.7, (k) => { lift = T.smooth(k); }); sound.roar(1); await s.over(0.4); sound.whoosh(); hold(); T.pose(a, K.smash, 0.18, fast); if (l) { const q1 = l.o.position.clone(), q2 = a.group.position.clone().addScaledVector(d, a.gone + 0.5).setY(0.14); await s.over(0.17, (k) => { l.o.position.lerpVectors(q1, q2, k * k); }); }
    slam(T, T.mid(), 1.4); s.lift = 0; T.behead(right(T).addScaledVector(UP, 1.1)); if (l) { l.held = false; l.v.copy(UP).multiplyScalar(0.7); } sever(T, 'armR'); await T.collapse(0.7, true); T.pose(a, K.trophy, 0.5); await s.over(0.8);
  } },
  b: king[2],
  r: { name: 'Its own limb for a club', async play(T) {
    const { s, a, v, sound, d, UP } = T, w = left(T); s.wide = 1.35; T.stride(0.44, 0.45); sound.step(); T.pose(a, K.grip, 0.4); let k0 = 0; const limb = v.all.armR, grab = s.each(() => { const p = T.where(limb, 0, -0.1, 0); T.reach(a, 'R', p, k0, 1); T.reach(a, 'L', p.clone().addScaledVector(UP, 0.12), k0, 1); }); await s.over(0.45, (k) => { k0 = k; }); T.pose(v, 'flinch', 0.3); sound.creak(); await s.over(0.45, (k) => { s.shake = 0.012 * k; limb.rotation.z += Math.sin(s.t * 30) * 0.02; }); T.hit(0.9, 0.4); sound.tear(); T.gush(T.where(limb), UP, 1); T.jet(v, 'chest', -0.12, T.tower ? 0.45 : 0.05, 0, 2, 1.6); const l = T.tear(v, 'armR', T.vec()); grab(); if (l) l.held = true; T.pose(v, 'reel', 0.3);
    const q = l?.o.quaternion.clone(), on = s.each(() => { if (!l?.held) return; const h = T.hand(a, 'R'), dir = h.clone().sub(T.where(a.all.armR)).normalize(); l.o.position.copy(h); l.o.quaternion.copy(q.setFromUnitVectors(T.vec(0, -1, 0), dir)); }); await blow(T, K.high, 0.5, 'hit', 0.18); T.hit(1.2, 0.4); if (!s.skipped) T.blood.chips(T.headAt(), 100, 2, v.color === 'w'); T.gush(T.headAt(), w, 1); T.behead(w.clone().addScaledVector(UP, 1.2)); T.drop(); await s.over(0.1); await blow(T, K.coil, 0.45, K.sweep, 0.18); T.hit(1.5, 0.6); sound.boom(0.4); T.shatter(1.4, w, 0.9); await s.over(0.3); on(); if (l) { l.held = false; l.v.copy(T.side).multiplyScalar(0.7).addScaledVector(UP, 0.6); } T.pose(a, K.trophy, 0.5); sound.roar(1); await s.over(1.1);
  } },
  q: { name: 'By the throat', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.3; T.stride(0.4, 0.4); sound.step(); T.pose(a, K.grip, 0.35); let k0 = 0, k1 = 0, at = T.neckAt(); const hold = s.each(() => { T.reach(a, 'R', T.neckAt(-0.03).addScaledVector(d, -0.05), k0, 1); if (k1) v.root.position.add(v.group.worldToLocal(at.clone()).sub(v.group.worldToLocal(T.neckAt())).multiplyScalar(0.7 * k1)); }); await s.over(0.4, (k) => { k0 = k; }); T.drop(); sound.hit(0.4); const n0 = T.neckAt(), high = n0.clone().addScaledVector(UP, 0.42).addScaledVector(d, -0.06); T.pose(a, K.held, 0.6); T.pose(v, B.spread, 0.5); s.lift = 0.3; k1 = 1; await s.over(0.6, (k) => { at = n0.clone().lerp(high, T.smooth(k)); }); sound.creak();
    for (let i = 0; i < 4; i++) { T.pose(v, { ...B.spread, thighR: [i & 1 ? -40 : 30, 0, -10], armR: [-120, 0, i & 1 ? -20 : -50], armL: [-120, 0, i & 1 ? 50 : 20], head: [-30, i & 1 ? 20 : -20, 0] }, 0.16); await s.over(0.17); } T.mark(0.2, 0.4); s.lift = 0.05; for (let i = 0; i < 2; i++) { sound.whoosh(); const p = at.clone(), low = n0.clone().addScaledVector(i ? right(T) : left(T), 0.25).setY(0.24); T.pose(a, K.smash, 0.17, fast); T.pose(v, 'down', 0.17); await s.over(0.17, (k) => { at = p.clone().lerp(low, k * k); }); slam(T, T.mid(), 1 + 0.3 * i); if (!i) { sever(T, 'armL'); await s.over(0.12); T.pose(a, K.held, 0.32); await s.over(0.34, (k) => { at = low.clone().lerp(high, T.smooth(k)); }); } }
    k1 = 0; hold(); T.behead(T.side.clone().multiplyScalar(0.7).addScaledVector(UP, 1.1)); T.shatter(0.6, UP, 0.5); await s.over(0.4); T.pose(a, K.trophy, 0.5); sound.roar(1.1); await s.over(0.8);
  } },
};

// ---- Queen ----
Object.assign(Q, {
  slide: { 'hips@': [0, 0.34, 0.06], hips: [4, 0, 0], chest: [30, 0, 0], head: [-26, 0, 0], armR: [-60, 0, -70], foreR: [-10, 0, 0], wpn: [80, 0, -30], armL: [-60, 0, 70], foreL: [-10, 0, 0], wpnL: [80, 0, 30], cape: [30, 0, 0] },
  shut: { 'hips@': [0, 0.36, 0.1], hips: [8, 0, 0], chest: [34, 0, 0], head: [-28, 0, 0], armR: [-74, 0, 40], foreR: [-10, 0, 0], wpn: [80, 0, 40], armL: [-74, 0, -40], foreL: [-10, 0, 0], wpnL: [80, 0, -40], cape: [24, 0, 0] },
});
const queenSwords = {
  p: queen[0],
  n: { name: 'Under the horse', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.3; T.stride(0.1, 0.35); await T.pose(a, Q.slide, 0.4); await s.over(0.1); sound.whoosh(); T.stride(0.5, 0.2, { hop: 0 }); await s.over(0.1); T.pose(a, Q.shut, 0.12, fast); await s.over(0.1); T.hit(0.9, 0.45); sever(T, 'foreLegR', right(T), 0.7); sever(T, 'foreLegL', left(T), 0.7); T.jet(v, 'mount', 0, -0.03, 0.2, 1.8, 1.2); sound.roar(1.8); T.stride(0.2, 0.35); T.pose(a, Q.open, 0.45); await kneel(T, 0.45); T.pose(v, { ...POSES.n.knees, chest: [6, 0, 0] }, 0.2); await s.over(0.1); jump(T, 0.5, 0, 0.4).then(() => { a.air = 0; }); T.spin(a, Math.PI * 2, 0.4); await s.over(0.3); T.pose(a, Q.shears, 0.13, fast); await s.over(0.11);
    T.hit(1.1, 0.7); T.gush(T.headAt(), UP, 1.2); sever(T, 'armR', right(T)); sever(T, 'armL', left(T)); T.behead(UP.clone().multiplyScalar(2).addScaledVector(d, 0.4)); T.pose(a, Q.through, 0.3, T.soft); await s.over(0.25); await T.collapse(0.9, true); await s.over(0.3);
  } },
  b: queen[1],
  r: { name: 'Up the wall, hanging from one blade', async play(T) {
    const { s, a, v, sound, d, UP } = T, y = T.neckAt().y - (T.tower ? 0.62 : 0.72); s.wide = 1.35; s.lift = 0.2; T.stride(0.1, 0.3); await T.pose(a, Q.slide, 0.3); T.pose(a, Q.open, 0.35); await jump(T, T.gap - 0.46, y, 0.42); const stay = s.each(() => T.place(T.gap - 0.46, y)); s.shake = 0.03; sound.step(); T.pose(v, 'flinch', 0.3); const gs = [guide(T), guide(T, 'L', 'wpnL')], nail = T.mid().add(left(T).multiplyScalar(0.07)).addScaledVector(UP, 0.16); const spot = () => T.mid().add(T.vec(T.rnd(0.08), 0.05 + T.rnd(0.14), T.rnd(0.08)));
    for (let i = 0; i < 8; i++) { const first = !i, w = first ? 'L' : 'R', q = first ? nail : spot(); await thrust(T, { g: gs[first ? 1 : 0], w, part: first ? 'wpnL' : 'wpn', to: () => q.clone(), // the first blade stays in the wall: she hangs from it and stabs with the other
      len: LEN.shortSword, ready: 0.075, sec: 0.055, wait: 0, over: 0.12 }); T.hit(0.45, 0); if (!s.skipped) T.blood.chips(q, 14, 1.2, v.color === 'w'); T.gush(q, d.clone().negate().addScaledVector(UP, 0.7), 0.3); }
    T.wound(v, 'chest', 0, chestY(T), 0.05, 0.14); stay(); gs.forEach((g) => g.end(0.2)); T.pose(a, Q.open, 0.2); await s.over(0.15); T.pose(a, Q.shears, 0.12, fast); await s.over(0.1); T.hit(1.1, 0.6); T.gush(T.headAt(), UP, 1.2); T.behead(); T.drop(); a.air = y; jump(T, 0.02, 0, 0.55).then(() => { a.air = 0; }); T.pose(a, Q.through, 0.5); await s.over(0.35); if (T.tower) { T.shatter(0.8, d, 0.5); await s.over(1); } else await T.collapse(1.1); await s.over(0.3);
  } },
  q: { name: 'Blade against blade', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.15; T.stride(0.26, 0.35); await T.pose(a, 'guard', 0.35); for (let i = 0; i < 3; i++) { const A = i & 1 ? Q.left : Q.right; T.pose(v, i & 1 ? Q.right : Q.left, 0.2); sound.whoosh(); await T.pose(a, A, 0.2, fast); clash(T, a.root.localToWorld(T.vec(i & 1 ? 0.1 : -0.1, 0.72, 0.36))); T.stride(0.26 + 0.05 * (i + 1), 0.12); await s.over(0.1); } sound.whoosh(); T.spin(a, Math.PI * 2, 0.34); T.pose(v, 'wind', 0.3); await s.over(0.2); await T.pose(a, Q.right, 0.13, fast); T.hit(0.8, 0.35); sever(T, 'armR', left(T), 0.7); T.drop(); T.pose(v, 'reel', 0.3, T.soft); await s.over(0.15);
    await T.pose(a, Q.open, 0.25); T.stride(0.46, 0.16); sound.whoosh(); await T.pose(a, Q.lunge, 0.13, fast); pierce(T, 1.1, 0.7); await s.over(0.4); sound.tear(); await T.pose(a, Q.open, 0.16, fast); const at = T.mid(); T.hit(1.2, 0.7); T.gush(at, UP, 1.3); await halves(T, UP, at, UP.clone().multiplyScalar(1.1).addScaledVector(d, 0.6)); await s.over(0.3);
  } },
};
// The cannon rolls out, fires as often as it is told, and rolls back.
async function cannon(T) {
  const { s, a, sound, blood, UP } = T; await s.over(0.01); s.wide = 1.15; sound.step(); T.stride(-0.1, 0.35, { hop: 0.03 }); await T.pose(a, Q.skirt, 0.4); const gun = T.prop('cannon', a.root); gun.scale.setScalar(0.96); gun.position.set(0, 0, 0.1); const legs = [-1, 1].map((x) => { const m = T.prop(a.design[1] === '3' ? 'boneShin' : 'shin', a.root); m.position.set(x * 0.09, 0.235, -0.09); return m; }), gown = a.parts.hips, c = { gun, rest: 0.33 }; let k0 = 0, grip = true;
  const lift = s.each(() => { gown.scale.set(1 + 0.12 * k0, 1 - 0.5 * k0, 1 + 0.12 * k0); if (grip) for (const w of ['R', 'L']) T.reach(a, w, T.where(a.all.hips, (w === 'R' ? -1 : 1) * 0.17, -0.2 + 0.1 * k0, 0.02), Math.min(1, k0 * 3), 1); }); s.ends.push(() => { gown.scale.set(1, 1, 1); gun.removeFromParent(); legs.forEach((m) => m.removeFromParent()); });
  sound.slide(0.5); await s.over(0.4, (k) => { k0 = T.smooth(k); }); sound.wheels(); await s.over(0.5, (k) => { gun.position.z = 0.1 + 0.23 * T.smooth(k); }); grip = false; s.over(0.35, (k) => { k0 = 1 - 0.75 * T.smooth(k); }); T.pose(a, Q.ears, 0.4);
  c.aim = (x, sec = 0.25) => { const x0 = gun.rotation.x; return s.over(sec, (k) => { gun.rotation.x = x0 + (x - x0) * T.smooth(k); }); };
  c.fire = async (target, fuse = 0.5) => { const muzzle = () => T.where(gun, 0, 0.1, 0.24), vent = () => T.where(gun, 0, 0.17, -0.15), burn = s.each(() => blood.magic(vent(), 2, 0.6, 1, { size: 0.008, life: 0.25 })); sound.fuse(); await s.over(fuse); burn(); const m = muzzle(), aim = target(), dir = aim.clone().sub(m).normalize(); sound.boom(1.3); s.shake = 0.08; if (!s.skipped) { for (let i = 0; i < 8; i++) blood.fire(m.clone().addScaledVector(dir, 0.05 * i), dir, 10 - i, 3.4); blood.smoke(vent(), UP, 6, 0.7, 0.05); s.over(0.13).then(() => { if (!s.skipped) blood.smoke(m, dir, 18, 1.6, 0.07); }); } T.flashAt(m.clone().addScaledVector(dir, 0.15).addScaledVector(UP, 0.1), 0xffa040, 13, 0.4); s.over(0.12, (k) => { gun.position.z = c.rest - 0.17 * T.soft(k); }).then(() => s.over(0.35, (k) => { gun.position.z = c.rest - 0.17 * (1 - T.smooth(k)); })); const ball = T.prop(ballShape()); await s.over(0.055, (k) => { ball.position.lerpVectors(m, aim, k); }); ball.visible = false; };
  // The skirt falls shut, she steps back from the gun, and the marble takes it. She never walks with it.
  c.away = async () => { T.pose(a, Q.skirt, 0.35); await s.over(0.35, (k) => { k0 = 0.25 * (1 - k); }); lift(); gown.scale.set(1, 1, 1); legs.forEach((q) => { q.visible = false; }); if (!s.skipped) { T.v.group.parent.attach(gun); s.junk.add(gun); } const y0 = gun.position.y, q0 = gun.quaternion.clone(); T.stride(-0.22, 0.45, { hop: 0.02 }); T.pose(a, 'guard', 0.6); sound.rubble(); await s.over(0.65, (k) => { gun.position.y = y0 - 0.75 * k * k; gun.quaternion.copy(q0); gun.rotateX(0.25 * k); if (!s.skipped && Math.random() < 0.3) blood.dust(T.where(gun).setY(0.06), 2, 0.6, 0.1); }); gun.visible = false; }; return c;
}
const queenCannon = {
  p: { name: 'Blown to pieces', async play(T) { const { s, d } = T, c = await cannon(T); await c.fire(() => T.mid(), 0.7); T.hit(1.4, 0.7); T.shatter(2.1, d, 1.3); await s.over(1); await c.away(); await s.over(0.2); } },
  n: { name: 'First the rider, then the horse', async play(T) {
    const { s, v, sound, d, UP } = T, c = await cannon(T); s.wide = 1.35; await c.aim(-0.3); await c.fire(() => T.mid(), 0.5); T.hit(1.3, 0.6); T.gush(T.mid(), d, 1.3); T.drop(); sever(T, 'armL', left(T)); T.behead(d.clone().addScaledVector(UP, 1.8)); unhorse(T, d.clone().multiplyScalar(2.3).addScaledVector(UP, 1.2), T.vec(d.z * 8, 0, -d.x * 8)); sound.roar(1.8); T.pose(v, 'reel', 0.35); await s.over(0.5); T.pose(v, 'guard', 0.4); await c.aim(-0.05); await c.fire(() => saddle(T), 0.45); T.hit(1.4, 0.6); T.gush(saddle(T), UP, 1.4); if (!s.skipped) T.blood.chips(saddle(T), 100, 2, v.color === 'w'); for (const n of ['neck', 'foreLegR', 'foreLegL', 'hindLegR', 'hindLegL', 'tail', 'mount']) if (v.all[n] && !v.all[n].userData.loose) T.tear(v, n, T.kick(1.4, 1.6), T.vec(T.rnd(9), T.rnd(9), T.rnd(9)), 0.09); await s.over(1.1); await c.away();
  } },
  b: { name: 'Nothing above the belt', async play(T) {
    const { s, v, d, UP } = T, c = await cannon(T); await c.fire(() => T.mid(), 0.6); T.hit(1.4, 0.8); const at = T.where(v.all.chest, 0, -0.01, 0); T.gush(T.mid(), d, 1.4); T.gush(at, UP, 1.3); T.drop(); sever(T, 'armR', right(T)); sever(T, 'armL', left(T)); T.behead(UP.clone().multiplyScalar(2.6).addScaledVector(d, 0.6)); await halves(T, UP, at, d.clone().multiplyScalar(2.6).addScaledVector(UP, 0.8), null, 6); await s.over(0.4); await c.away();
  } },
  r: { name: 'Three rounds', async play(T) {
    const { s, v, d, UP } = T, c = await cannon(T); s.wide = 1.4; const hit = (p) => { if (!s.skipped) T.blood.chips(p, 110, 2, v.color === 'w'); T.gush(p, d, 0.9); }; await c.aim(-0.2); let p = T.where(v.all.armL); await c.fire(() => T.where(v.all.armL), 0.45); T.hit(1.1, 0.25); hit(p); sever(T, 'armL', d); T.drop(); T.pose(v, 'flinch', 0.25); await c.aim(-0.34, 0.2); p = T.headAt(); await c.fire(() => T.headAt(), 0.35); T.hit(1.1, 0.3); hit(p); T.behead(d.clone().multiplyScalar(1.6).addScaledVector(UP, 1)); T.pose(v, 'reel', 0.25); await c.aim(-0.12, 0.2); await c.fire(() => T.mid(), 0.45); T.hit(1.6, 0.7); T.shatter(1.9, d, 1.1); await s.over(1); await c.away();
  } },
  q: { name: 'Point blank', async play(T) {
    const { s, v, sound, d, UP } = T, c = await cannon(T); s.wide = 1.45; s.lift = 0.35; await T.stride(0.3, 0.4); T.pose(v, 'flinch', 0.3); await c.aim(-0.75, 0.35); await c.fire(() => T.mid(), 0.6); T.hit(1.5, 0.8); T.gush(T.mid(), UP, 1.5); T.drop(); sever(T, 'armR', right(T)); T.wound(v, 'chest', 0, 0.1, 0, 0.12); T.jet(v, 'chest', 0, 0.1, 0, 1.6, 1.4); T.launch(v, UP.clone().multiplyScalar(4.1).addScaledVector(d, 0.55), T.vec(d.z * 7, 1, -d.x * 7), 0.14); await s.over(1.25); T.behead(d.clone().multiplyScalar(0.8).addScaledVector(UP, 1.2)); sound.boom(0.3); s.lift = 0; await s.over(0.7); await c.away();
  } },
};

// ---- Yaali ----
Object.assign(Y, {
  butt: yaaliPose({ 'hips@': [0, 0.4, -0.02], hips: [6, 0, 0], chest: [10, 0, 0], head: [24, 0, 0], armR: [-26, 0, -5], armL: [-20, 0, 5], thighR: [26, 0, -3], thighL: [30, 0, 3], ...trunk(26, [30, 30, 30, 20, 10, 10]) }),
  // The hunter: belly low, shoulders up, then the whole weight forward.
  stalk: yaaliPose({ jaw: [9, 0, 0], 'hips@': [0, 0.36, -0.12], hips: [-4, 0, 0], chest: [14, 0, 0], head: [-6, 0, 0], armR: [-34, 0, -9], foreR: [44, 0, 0], armL: [-10, 0, 9], foreL: [36, 0, 0], thighR: [-26, 0, -6], shinR: [44, 0, 0], thighL: [-14, 0, 6], shinL: [38, 0, 0], tail: [14, 0, 0], tail2: [-22, 0, 0], ...trunk(24, [30, 26, 22, 14, 8, 8]) }),
  leap: { ...POSES.beast.reared, jaw: [34, 0, 0], 'hips@': [0, 0.44, 0.04], head: [16, 0, 0], armR: [-84, 0, -14], foreR: [16, 0, 0], armL: [-78, 0, 14], foreL: [22, 0, 0], ...trunk(20, [30, 30, 30, 20, 10, 10]) },
  pin: yaaliPose({ jaw: [28, 0, 0], 'hips@': [0, 0.4, 0], hips: [12, 0, 0], chest: [14, 0, 0], head: [30, 0, 0], armR: [-38, 0, -4], foreR: [8, 0, 0], armL: [-32, 0, 4], foreL: [6, 0, 0], thighR: [18, 0, -4], thighL: [10, 0, 4], tail: [-14, 0, 0], ...trunk(30, [34, 30, 24, 14, 8, 8]) }),
  tuskDown: yaaliPose({ jaw: [6, 0, 0], 'hips@': [0, 0.38, 0.02], hips: [14, 0, 0], chest: [20, 0, 0], head: [46, 0, 0], armR: [-42, 0, -6], foreR: [18, 0, 0], armL: [-36, 0, 6], foreL: [16, 0, 0], tail: [-20, 0, 0], ...trunk(34, [40, 34, 24, 14, 8, 8]) }),
  rakeUp: yaaliPose({ 'hips@': [0, 0.41, -0.04], hips: [-6, -10, 0], chest: [-8, -22, 0], head: [6, 26, 0], armR: [-88, 0, -40], foreR: [-20, 0, 0], armL: [-8, 0, 6], tail: [-6, 24, 0], ...trunk(24, [30, 28, 24, 14, 8, 8]) }),
  rake: yaaliPose({ 'hips@': [0, 0.4, 0], hips: [4, 14, 0], chest: [8, 24, 0], head: [8, -30, 0], armR: [-56, 0, 26], foreR: [6, 0, 0], armL: [-4, 0, 6], tail: [-6, -24, 0], ...trunk(24, [30, 28, 24, 14, 8, 8]) }),
});
const charge = async (T, to = 0.4, sec = 0.4) => { const { s, a, sound, blood } = T; T.stride(-0.3, 0.5); sound.roar(1.2); await T.pose(a, Y.low, 0.5); sound.step(); if (!s.skipped) blood.dust(T.where(a.all.handR, 0, -0.05, 0), 5, 0.5, 0.08); await s.over(0.12); const run = paces(T, 17); for (let i = 0; i < 4; i++) s.over(0.09 * i + 0.02).then(() => sound.step()); await T.stride(to, sec, { hop: 0.03, ease: fast }); run(); };
const swing = async (T, pose, sec = 0.26) => { T.sound.whoosh(); T.pose(T.a, pose, sec, fast); await T.over(sec * 0.62); };
// It sinks low, creeps closer, and springs. Ends when the paws land.
async function pounce(T, to = 0.44, back = 0.2) {
  const { s, a, sound } = T; await T.pose(a, Y.stalk, 0.7); for (let i = 0; i < 2; i++) { T.pose(a, { ...Y.stalk, armR: i ? [-34, 0, -9] : [-8, 0, -9], armL: i ? [-8, 0, 9] : [-36, 0, 9], chest: [14, i ? 5 : -5, 0], tail2: [-22, i ? 20 : -20, 0] }, 0.34); await T.stride(-back + 0.07 * (i + 1), 0.36, { hop: 0 }); sound.step(); }
  await s.over(0.22, (k) => { a.all.hips.rotation.z = 0.03 * Math.sin(k * 26); }); sound.roar(1.1); T.stride(to, 0.34, { hop: 0.17, ease: (k) => k ** 1.5 }); await T.pose(a, Y.leap, 0.2); await s.over(0.06); T.pose(a, Y.pin, 0.12, fast); await s.over(0.08); s.shake = 0.07; sound.thud(1); if (!s.skipped) T.blood.dust(T.mid().setY(0.1), 8, 0.7, 0.1);
}
// The tusks go in and the head shakes, as a dog shakes a rat; the body goes with it.
async function worry(T, times = 4, off = {}) {
  const { s, a, v, sound, UP } = T; T.pose(a, Y.tuskDown, 0.16, fast); await s.over(0.14); T.hit(0.9, 0.2); T.wound(v, 'chest', 0, chestY(T), 0.03, 0.12); const r0 = v.root.rotation.y;
  for (let i = 0; i < times; i++) { const w = i & 1 ? 1 : -1; s.over(0.17, (k) => { v.root.rotation.y = r0 + 0.16 * w * Math.sin(Math.PI * k); }); T.pose(a, { ...Y.tuskDown, head: [44, 6 * w, 20 * w], chest: [20, 12 * w, 0], hips: [14, 5 * w, 0] }, 0.15); await s.over(0.1); sound.gore(); T.gush(T.mid(), T.side.clone().multiplyScalar(w * 0.6).addScaledVector(UP, 0.7), 0.35); s.shake = 0.022; if (off[i]) sever(T, off[i], T.side.clone().multiplyScalar(w), 0.5); await s.over(0.07); }
}
const standOver = async (T) => { const { s, a, sound } = T; await T.pose(a, 'guard', 0.55); await s.over(0.15); T.pose(a, Y.roar, 0.45); sound.roar(1.1); await s.over(0.85); };
// ---- Taken by the trunk ----
const MAW = [24, 26, 34, 44, 48, 44];
Object.assign(Y, {
  open: yaaliPose({ hips: [-6, 0, 0], chest: [-8, 0, 0], head: [-10, 0, 0], jaw: [38, 0, 0], ...trunk(-86, MAW) }),
  shut: yaaliPose({ hips: [-4, 0, 0], chest: [2, 0, 0], head: [16, 0, 0], jaw: [3, 0, 0], ...trunk(-92, MAW) }),
  chew: yaaliPose({ hips: [-6, 0, 0], chest: [-8, 0, 0], head: [-16, 0, 0], jaw: [16, 0, 0], ...trunk(-60, [10, 16, 26, 36, 40, 40]) }),
  lift: yaaliPose({ hips: [-10, 0, 0], chest: [-12, 0, 0], head: [-8, 0, 0], armR: [-2, 0, -5], armL: [10, 0, 5], jaw: [14, 0, 0], tail: [-24, 0, 0], ...trunk(-112, [-8, -4, 14, 40, 54, 54]) }),
  stand: { ...POSES.beast.reared, 'hips@': [0, 0.43, -0.08], hips: [-60, 0, 0], head: [30, 0, 0], jaw: [30, 0, 0], armR: [-74, 0, -14], foreR: [-34, 0, 0], armL: [-62, 0, 14], foreL: [-52, 0, 0], ...trunk(-140, [-12, -14, -18, -20, -20, -16]) },
  hug: { ...POSES.beast.reared, 'hips@': [0, 0.42, 0.02], hips: [-44, 0, 0], chest: [6, 0, 0], head: [30, 0, 0], jaw: [12, 0, 0], armR: [-66, 0, 22], foreR: [-24, 0, 0], armL: [-66, 0, -22], foreL: [-24, 0, 0], ...trunk(-140, [-12, -14, -18, -20, -20, -16]) },
  reach: yaaliPose({ 'hips@': [0, 0.4, -0.05], hips: [2, 0, 0], chest: [4, 0, 0], head: [2, 0, 0], armR: [-30, 0, -5], foreR: [16, 0, 0], armL: [14, 0, 5], jaw: [8, 0, 0], ...trunk(-84, [-4, -4, 6, 20, 34, 44]) }),
});
const maw = (T) => T.where(T.a.all.head, 0, -0.02, 0.12);
// The trunk goes round the waist. Gives back a hold: on is how firmly, goal where the middle of the body should be, tilt how far it is laid over.
async function seize(T) {
  const { s, a, v, sound, UP } = T; s.wide = 1.35; s.lift = 0.15; T.stride(0.1, 0.6); sound.roar(0.7); await T.pose(a, 'guard', 0.4); T.stride(0.24, 0.4); sound.whoosh(); T.pose(v, 'flinch', 0.3); await T.pose(a, Y.reach, 0.34, T.soft); sound.creak(); T.pose(v, 'reel', 0.3, T.soft); T.drop();
  const ring = () => T.where(a.all.t6, 0, -0.03, 0.055), off = T.mid().sub(ring()), h = { ring, near: 0, bite: 0, tilt: 0, twist: 0 }, rx = v.root.rotation.x, ry = v.root.rotation.y, neck = () => T.neckAt(0.02);
  h.stop = s.each(() => { v.root.rotation.x = rx + h.tilt; v.root.rotation.y = ry + h.twist; v.root.updateWorldMatrix(true, true); const pull = (at, to, k) => v.root.position.add(v.group.worldToLocal(to.clone()).sub(v.group.worldToLocal(at.clone())).multiplyScalar(k)); const p = T.mid(), at = ring().addScaledVector(off, 1 - h.near), q = maw(T).sub(neck()).add(p); pull(p, at.lerp(q, h.bite), 0.75); });
  h.kick = (n, amp = 1) => { let i = 0; const go = () => { if (i++ >= n || s.skipped) return; const w = i & 1 ? 1 : -1; T.pose(v, { ...(T.horse || T.tower || T.yaali ? {} : B.spread), chest: [-12, 10 * w * amp, 0], head: [-20, 24 * w * amp, 0], armR: [w > 0 ? -140 : -50, 0, -40], foreR: [-50, 0, 0], armL: [w > 0 ? -50 : -140, 0, 40], foreL: [-50, 0, 0], thighR: [w > 0 ? -64 : 22, 0, -8], shinR: [w > 0 ? 70 : 10, 0, 0], thighL: [w > 0 ? 22 : -64, 0, 8], shinL: [w > 0 ? 10 : 70, 0, 0] }, 0.2).then(go); }; go(); };
  await s.over(0.25, (k) => { h.near = T.smooth(k); }); return h;
}
// The jaws close. What is in them is torn by shaking the head.
async function snap(T, force = 1.2) { const { a, s, sound } = T; T.pose(a, Y.shut, 0.09, fast); await s.over(0.075); T.hit(force, 0.55); sound.crack(1); sound.gore(); T.gush(maw(T), T.d.clone().addScaledVector(T.UP, 0.2), 0.9); T.jet(a, 'jaw', 0, -0.06, 0.09, 1.6, 0.8); }
async function rend(T, n = 3, amp = 1) { const { a, s, sound } = T; for (let i = 0; i < n; i++) { const w = i & 1 ? 1 : -1; sound.gore(); T.gush(maw(T), T.side.clone().multiplyScalar(w).addScaledVector(T.UP, 0.3), 0.3); s.shake = 0.02; await T.pose(a, { ...Y.shut, head: [14, 22 * w * amp, 14 * w * amp], chest: [2, 12 * w * amp, 0] }, 0.17); } }
const chew = async (T, n = 3) => { const { a, s, sound } = T; for (let i = 0; i < n; i++) { T.pose(a, { ...Y.chew, jaw: [i & 1 ? 20 : 26, 5, 0] }, 0.13); await s.over(0.14); sound.crack(0.6); sound.gore(); if (!s.skipped) T.blood.spray(maw(T), T.vec(T.d.x * 0.4, -1, T.d.z * 0.4), { count: 60, speed: 0.8, spread: 0.6, size: 0.008 }); await T.pose(a, { ...Y.chew, jaw: [2, -4, 0], head: [-14, i & 1 ? 5 : -5, 0] }, 0.11, fast); await s.over(0.06); } };
// A torn-off part stays between the teeth until it is let go.
const between = (T, l) => { if (!l) return () => {}; l.held = true; const stop = T.each(() => { if (l.held) l.o.position.copy(maw(T)); }); return (vel) => { stop(); l.held = false; if (vel) l.v.copy(vel); }; };
const yaaliGrasp = {
  p: { name: 'The head bitten off', async play(T) {
    const { s, a, v, sound, d, UP, side } = T, h = await seize(T); h.kick(9); await T.pose(a, Y.lift, 0.55); s.lift = 0.25; await s.over(0.45); sound.roar(0.9);
    s.over(0.55, (k) => { h.tilt = 1.15 * T.smooth(k); h.bite = T.smooth(k); }); await T.pose(a, Y.open, 0.55); await s.over(0.22); await snap(T, 1.3); await rend(T, 3, 0.8);
    sound.tear(); T.hit(1.1, 0.5); const l = T.behead(T.vec()), spit = between(T, l); T.gush(T.neckAt(), d.clone().addScaledVector(UP, 0.5), 1.5); h.bite = 0; s.over(0.3, (k) => { h.tilt = 1.15 * (1 - k); }); await T.pose(a, Y.lift, 0.3, T.soft); h.stop();
    T.launch(v, d.clone().multiplyScalar(0.6).addScaledVector(side, -0.8).addScaledVector(UP, 0.5), T.vec(d.z * 4, 1, -d.x * 4), 0.13); await s.over(0.35); await chew(T, 3); sound.whoosh(); T.pose(a, { ...Y.chew, head: [10, -30, 0], jaw: [34, 0, 0] }, 0.16, fast); await s.over(0.1); spit(side.clone().multiplyScalar(-1.2).addScaledVector(d, 0.5).addScaledVector(UP, 0.8)); await s.over(0.5); T.pose(a, { ...Y.roar, jaw: [36, 0, 0] }, 0.4); sound.roar(1.2); await s.over(0.9);
  } },
  n: { name: 'Trampled', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.5; s.lift = 0.2; T.pose(v, 'wind', 0.8); s.over(0.5).then(() => sound.roar(1.8)); T.stride(0.16, 0.7); await T.pose(a, Y.stand, 0.75); sound.roar(1.3); await s.over(0.3); T.stride(0.4, 0.24); T.pose(a, Y.crush, 0.2, fast); await s.over(0.16);
    slam(T, saddle(T), 1.5); s.shake = 0.09; T.gush(saddle(T), UP, 1.2); T.drop(); unhorse(T, T.side.clone().multiplyScalar(0.8).addScaledVector(d, 0.3).addScaledVector(UP, 0.8), T.vec(2, 1, 4)); sever(T, 'foreLegL', left(T), 0.5); await kneel(T, 0.3); sound.roar(1.8);
    for (let i = 0; i < 2; i++) { T.stride(0.34, 0.36); await T.pose(a, { ...Y.stand, chest: [-6, i ? 8 : -8, 0] }, 0.42); await s.over(0.07); T.stride(0.5, 0.18); await T.pose(a, { ...Y.crush, [i ? 'armL' : 'armR']: [-44, 0, 0] }, 0.17, fast); slam(T, i ? T.where(v.all.neck) : T.mid(), 1.5); sound.crack(1); if (i) sever(T, 'neck', left(T), 1); else { sever(T, 'hindLegR', right(T), 0.5); T.pose(v, 'down', 0.3, T.strong); } await s.over(0.16); }
    await grind(T); await T.collapse(0.4, true); await standOver(T);
  } },
  b: { name: 'The life squeezed out', async play(T) {
    const { s, a, v, sound, d, UP, side } = T, h = await seize(T); h.kick(14, 0.8); await T.pose(a, Y.lift, 0.6); s.lift = 0.3; const S = v.root.scale.clone(); let pressed = 0;
    for (let i = 0; i < 4; i++) { const p0 = pressed, p1 = (i + 1) * 0.085; T.pose(a, { ...Y.lift, ...trunk(-112 - 3 * i, [-8, -4, 16 + 2 * i, 44 + 3 * i, 58 + 3 * i, 60 + 3 * i]) }, 0.3); sound.creak(); await s.over(0.32, (k) => { pressed = p0 + (p1 - p0) * T.soft(k); s.shake = 0.006 + 0.004 * i; v.root.scale.set(S.x * (1 - pressed), S.y * (1 + 0.35 * pressed), S.z * (1 - pressed)); h.twist = 0.05 * Math.sin(s.t * 40); }); sound.crack(0.5 + 0.2 * i); T.hit(0.45 + 0.1 * i, 0.12); T.gush(T.neckAt(), UP, 0.25 + 0.2 * i); if (i > 0) T.jet(v, 'chest', i & 1 ? 0.08 : -0.08, 0.02, 0.06, 1.4, 0.6 + 0.3 * i); if (!s.skipped) T.blood.spray(T.mid(), T.vec(0, -1, 0), { count: 90 + 40 * i, speed: 0.9, spread: 0.8, size: 0.008 }); await s.over(0.12); }
    T.pose(v, { ...B.spread, head: [-40, 0, 0], armR: [-100, 0, -80], armL: [-100, 0, 80] }, 0.2); await s.over(0.25); T.hit(1.5, 0.8); sound.boom(0.4); sound.tear(); T.gush(T.mid(), UP, 1.7); T.gush(T.mid(), d, 0.9); T.behead(UP.clone().multiplyScalar(2.7).addScaledVector(side, 0.35)); sever(T, 'armR', right(T), 0.8); sever(T, 'armL', left(T), 0.8); await s.over(0.5); T.pose(a, Y.reach, 0.4); await s.over(0.3); h.stop(); v.root.scale.copy(S);
    T.launch(v, d.clone().multiplyScalar(0.35).addScaledVector(UP, 0.15), T.vec(d.z * 2, 0, -d.x * 2), 0.13); await s.over(0.8); await standOver(T);
  } },
  r: { name: 'The embrace', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.6; s.lift = 0.25; T.stride(0.1, 0.6); await T.pose(a, Y.stand, 0.7); sound.roar(1.2); await s.over(0.2); T.stride(0.42, 0.3); await T.pose(a, Y.hug, 0.28, fast); T.hit(1, 0.25); sound.boom(0.4); T.drop(); T.pose(v, 'flinch', 0.3); const z0 = v.root.position.clone(), S = v.root.scale.clone(), dust = (n) => { if (!s.skipped) { T.blood.chips(T.mid().addScaledVector(UP, T.rnd(0.3)), n, 1.6, v.color === 'w'); T.blood.dust(T.mid(), 5, 0.6, 0.1); } };
    for (let i = 0; i < 3; i++) { sound.creak(); T.pose(a, { ...Y.hug, armR: [-66, 0, 26 + 4 * i], armL: [-66, 0, -26 - 4 * i], hips: [-44 + 3 * i, 0, 0] }, 0.35); await s.over(0.36, (k) => { s.shake = 0.01 + 0.006 * i; v.root.position.x = z0.x + 0.012 * Math.sin(k * 40); v.root.scale.set(S.x * (1 - 0.04 * (i + k)), S.y, S.z * (1 - 0.04 * (i + k))); }); sound.crack(1); T.hit(0.7, 0.12); dust(50 + 30 * i); T.gush(T.mid().addScaledVector(UP, 0.1 * i), i & 1 ? left(T) : right(T), 0.6); if (i) sever(T, i === 1 ? 'armR' : 'armL', i === 1 ? right(T) : left(T), 0.7); }
    v.root.position.x = z0.x; await T.pose(a, { ...Y.hug, chest: [-14, 0, 0], head: [-6, 0, 0], jaw: [40, 0, 0] }, 0.4); await s.over(0.12); T.stride(0.5, 0.12); T.pose(a, { ...Y.hug, chest: [14, 0, 0], head: [44, 0, 0], jaw: [4, 0, 0] }, 0.12, fast); await s.over(0.1); T.hit(1.4, 0.55); sound.crack(1); dust(90); T.gush(T.headAt(), UP, 1.3); T.behead(right(T).multiplyScalar(1.1).addScaledVector(UP, 1.2)); await s.over(0.25); T.stride(0.3, 0.4); await T.pose(a, Y.stand, 0.45); await s.over(0.06); T.stride(0.48, 0.2); await T.pose(a, Y.crush, 0.18, fast); s.shake = 0.1; sound.boom(0.8); T.hit(1.7, 0.6); v.root.scale.copy(S); T.shatter(1.1, UP, 0.7); await s.over(0.6); await standOver(T);
  } },
  q: { name: 'Bitten in two', async play(T) {
    const { s, a, v, sound, d, UP, side } = T, h = await seize(T); h.kick(8); await T.pose(a, Y.lift, 0.5); s.lift = 0.25; await s.over(0.3); s.over(0.5, (k) => { h.tilt = 1.3 * T.smooth(k); h.bite = T.smooth(k); }); await T.pose(a, Y.open, 0.5); await s.over(0.15); await snap(T, 1.2); sever(T, 'armR', right(T), 0.6); await rend(T, 5, 1.1); sever(T, 'armL', left(T), 0.6);
    const at = T.where(v.all.chest, 0, -0.01, 0), axis = T.neckAt().sub(at).normalize(); T.hit(1.4, 0.8); sound.tear(); T.gush(at, UP, 1.6); T.gush(at, d, 0.8); const half = T.slice(axis, at); h.stop();
    if (half) { T.launch(half[1], d.clone().multiplyScalar(0.9).addScaledVector(UP, 0.35).addScaledVector(side, -0.3), T.vec(d.z * 3, 0, -d.x * 3), 0.13, at.clone()); const f = half[0], stay = s.each(() => { f.root.position.add(f.group.worldToLocal(maw(T)).sub(f.group.worldToLocal(T.neckAt(0.02))).multiplyScalar(0.8)); }); await s.over(0.25); await rend(T, 2, 1); await T.pose(a, { ...Y.shut, head: [-12, 26, 0], chest: [-6, 16, 0] }, 0.3); sound.whoosh(); T.pose(a, { ...Y.open, head: [6, -34, 0], chest: [2, -18, 0] }, 0.18, fast); await s.over(0.13); stay(); T.launch(f, side.clone().multiplyScalar(-1.1).addScaledVector(d, 0.6).addScaledVector(UP, 0.7), T.vec(3, 5, 2), 0.13); await s.over(0.7); } else await T.collapse();
    await chew(T, 2); T.pose(a, { ...Y.roar, jaw: [36, 0, 0] }, 0.4); sound.roar(1.2); await s.over(0.9);
  } },
};
// The whole weight on one paw, turning.
async function grind(T) { const { s, a, sound } = T, x0 = a.all.armR.rotation.x, y0 = a.all.armR.rotation.y; sound.creak(); await s.over(0.6, (k) => { a.all.armR.rotation.x = x0 + 0.05 * Math.sin(k * 20); a.all.armR.rotation.y = y0 + 0.35 * Math.sin(k * 9); s.shake = 0.012; if (!s.skipped && Math.random() < 0.3) T.gush(T.where(a.all.handR), T.UP, 0.12); }); sound.crack(0.8); }
const yaaliBeast = {
  p: { name: 'The pounce', async play(T) {
    const { s, a, v, sound, UP } = T; s.wide = 1.3; T.pose(v, { ...POSES.p.guard, armL: [-90, 0, 0], foreL: [-70, 0, 0] }, 0.6); s.over(1.9).then(() => { if (!s.skipped) { T.pose(v, 'down', 0.24, T.strong); s.over(0.24, (k) => { v.root.position.y = v.height * (1 - k); }); } }); await pounce(T, 0.46); T.hit(1, 0.3); T.drop(); T.pose(v, 'down', 0.1); v.root.position.y = 0; T.gush(T.mid(), UP, 0.6); T.pose(v, { ...POSES.p.down, armR: [-140, 0, -40], thighL: [-50, 0, 10], shinL: [70, 0, 0] }, 0.25); await s.over(0.35);
    await worry(T, 5, { 2: 'armR' }); T.hit(1, 0.4); sound.tear(); T.pose(a, { ...Y.pin, head: [-8, 26, 0], chest: [0, 12, 0] }, 0.24, T.soft); T.gush(T.neckAt(), UP, 1.2); T.behead(T.side.clone().multiplyScalar(0.8).addScaledVector(UP, 1)); await s.over(0.35); await T.collapse(0.4, true); await standOver(T);
  } },
  n: { name: 'Pulled down', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.5; s.lift = 0.1; T.pose(v, 'wind', 1.4); s.over(0.9).then(() => sound.roar(1.8)); await pounce(T, 0.42); T.hit(1.1, 0.35); T.gush(horseNeck(T), UP, 0.8); T.drop(); T.jet(v, 'mount', 0, 0.09, 0.2, 2.2, 1.4); unhorse(T, d.clone().multiplyScalar(0.6).addScaledVector(T.side, 0.5).addScaledVector(UP, 0.9), T.vec(d.z * 4, 0, -d.x * 4));
    T.pose(v, 'reel', 0.25, T.soft); s.over(0.7, (k) => { v.root.position.y = v.height * (1 - T.smooth(k)); v.root.rotation.z = 0.5 * T.smooth(k); }); await s.over(0.3); T.pose(v, 'knees', 0.45); T.stride(0.5, 0.5); await s.over(0.4); sound.thud(1); s.shake = 0.04; await worry(T, 5, { 1: 'foreLegR', 3: 'hindLegL' }); T.hit(1, 0.4); sound.tear(); T.gush(horseNeck(T), UP, 1.3); T.pose(a, { ...Y.pin, head: [-10, -26, 0], chest: [0, -12, 0] }, 0.24, T.soft); T.tear(v, 'neck', T.side.clone().multiplyScalar(-0.6).addScaledVector(UP, 0.9), undefined, 0.1); await s.over(0.3); await T.collapse(0.6, true); await standOver(T);
  } },
  b: yaali[0],
  r: { name: 'Head to head', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.6; for (let i = 0; i < 2; i++) { const away = d.clone().applyAxisAngle(UP, -v.yaw), z = v.root.position.clone(); if (T.yaali) T.pose(v, Y.low, 0.4); s.over(0.5, (k) => { v.root.position.copy(z).addScaledVector(away, (i ? 0.05 : 0.14) * T.smooth(k)); }); await charge(T, 0.3 + 0.08 * i, 0.34); T.pose(a, Y.butt, 0.08); T.hit(1.3, i ? 0.5 : 0.2); sound.boom(0.5); s.shake = 0.08; const c = T.headAt(); if (!s.skipped) { T.blood.chips(c, 120, 2.2, v.color === 'w'); T.blood.dust(c, 8, 0.8); } T.gush(c, d.clone().addScaledVector(UP, 0.4), 0.8); T.pose(v, 'reel', 0.3); if (!i) { sever(T, T.tower ? 'armR' : v.all.t2 ? 't2' : 'tail', left(T)); await s.over(0.25); } }
    T.drop(); await T.pose(a, Y.rakeUp, 0.42); await s.over(0.06); await swing(T, Y.rake, 0.2); T.hit(1.2, 0.4); T.gush(T.headAt(), left(T).addScaledVector(UP, 0.4), 1.2); T.behead(left(T).multiplyScalar(1.1).addScaledVector(d, 0.4).addScaledVector(UP, 0.9)); await s.over(0.25); T.pose(a, Y.leap, 0.3); await s.over(0.3); const foot = v.group.position.clone().addScaledVector(d, 0.25); T.pose(a, Y.pin, 0.2, fast); T.stride(0.5, 0.6); await s.over(0.12); T.hit(1, 0.15); await T.topple(v, foot, T.vec(d.z, 0, -d.x), 1.5, 0.7); slam(T, foot.clone().addScaledVector(d, 0.5), 1.3); if (T.tower) T.shatter(0.7, d, 0.5); await s.over(0.4); await standOver(T);
  } },
  q: yaali[1],
};

// ---- The cannon tower. It never leaves its stone: the great gun rolls out of the gate, and there are small ones in the wall. ----
const PORTS = [[-0.62, 0.42], [0.62, 0.42], [0, 0.45]];
async function guns(T) {
  const { s, a, sound, blood, UP } = T, gun = a.all.gun, c = { gun, out: 0.2 }, vent = () => T.where(gun, 0, 0.17, -0.15); s.wide = 1.25; let kick = 0; await s.over(0.25);
  const shock = s.each((dt) => { kick *= Math.exp(-dt * 5); a.all.hips.rotation.x = -0.055 * kick * Math.cos(s.t * 24); a.root.position.y = a.height; }); s.ends.push(() => { gun.position.z = 0; gun.rotation.x = 0; });
  sound.creak(); await s.over(0.2); sound.wheels(); await s.over(0.55, (k) => { gun.position.z = c.out * T.smooth(k); });
  const bang = (m, dir, size) => { sound.boom(1.3 * size); s.shake = Math.max(s.shake, 0.08 * size); if (!s.skipped) { for (let i = 0; i < 8 * size; i++) blood.fire(m.clone().addScaledVector(dir, 0.05 * i * size), dir, 10 - i, 3.4 * size); s.over(0.1).then(() => { if (!s.skipped) blood.smoke(m, dir, Math.round(18 * size), 1.6, 0.075 * size); }); } T.flashAt(m.clone().addScaledVector(dir, 0.15).addScaledVector(UP, 0.1), 0xffa040, 13 * size, 0.4); };
  const fly = async (m, aim, size) => { const ball = T.prop(ballShape()); ball.scale.multiplyScalar(size); await s.over(0.06, (k) => { ball.position.lerpVectors(m, aim, k); }); ball.visible = false; };
  c.aim = (x, sec = 0.3) => { const x0 = gun.rotation.x; sound.creak(); return s.over(sec, (k) => { gun.rotation.x = x0 + (x - x0) * T.smooth(k); }); };
  c.fire = async (target, fuse = 0.5, size = 1.15) => { const burn = s.each(() => blood.magic(vent(), 2, 0.6, 1, { size: 0.008, life: 0.25 })); sound.fuse(); await s.over(fuse); burn(); const m = T.where(gun, 0, 0.1, 0.24), aim = target(), dir = aim.clone().sub(m).normalize(); bang(m, dir, 1); kick = 1; s.over(0.1, (k) => { gun.position.z = c.out - 0.2 * T.soft(k); }).then(() => s.over(0.55, (k) => { gun.position.z = c.out * T.smooth(k); })); await fly(m, aim, size); };
  c.small = async (i, target) => { const [t, h] = PORTS[i], m = T.where(a.all.chest, Math.sin(t) * 0.28, h, Math.cos(t) * 0.28), aim = target(), dir = aim.clone().sub(m).normalize(); bang(m, dir, 0.5); kick = Math.max(kick, 0.35); await fly(m, aim, 0.55); };
  c.away = async () => { sound.wheels(); await s.over(0.5, (k) => { gun.position.z = c.out * (1 - T.smooth(k)); gun.rotation.x *= 1 - k; }); shock(); a.all.hips.rotation.x = 0; }; return c;
}
const chipped = (T, p, n = 90) => { if (!T.s.skipped) T.blood.chips(p, n, 2, T.v.color === 'w'); };
const battery = {
  p: { name: 'Grapeshot', async play(T) { // small shot from every gun at once
    const { s, v, d, UP } = T, c = await guns(T); T.pose(v, { ...POSES.p.guard, shield: [90, 0, 0], armL: [-80, 0, -10] }, 0.4); await s.over(0.4); const j = ['armL', 'thighR', 'head'];
    for (let i = 0; i < 3; i++) { const at = () => T.where(v.all[j[i]] || v.all.chest); await c.small(i, at); const p = at(); T.hit(0.6, 0.12); T.gush(p, d, 0.6); chipped(T, p, 50); if (i === 0) { sever(T, 'armL', d); T.pose(v, 'reel', 0.3); } else if (i === 1) { sever(T, 'shinR', d); T.limp(d.clone().multiplyScalar(0.5)); } await s.over(0.2); }
    await c.aim(0.1, 0.2); await c.fire(() => T.mid(), 0.3); T.hit(1.4, 0.7); T.gush(T.mid(), d, 1.4); T.behead(d.clone().addScaledVector(UP, 1.8)); T.launch(v, d.clone().multiplyScalar(2.4).addScaledVector(UP, 1), T.vec(d.z * 4, 0, -d.x * 4)); await s.over(1.1); await c.away();
  } },
  n: { name: 'The legs shot away', async play(T) {
    const { s, v, sound, d, UP } = T, c = await guns(T); T.pose(v, 'wind', 0.5); sound.roar(1.8); await c.aim(0.12, 0.3); await c.fire(() => T.where(v.all.foreShinR || v.all.mount), 0.35); T.hit(1.2, 0.5); if (!v.all.foreLegR) { const p = T.where(v.all.mount); chipped(T, p, 120); T.gush(p, d, 1.2); } for (const n of ['foreLegR', 'foreLegL'].filter((n) => v.all[n])) { const p = T.where(v.all[n]); chipped(T, p, 60); T.gush(p, d, 0.7); T.tear(v, n, d.clone().multiplyScalar(1.8).addScaledVector(UP, 0.9 + T.rnd(0.3)), T.vec(T.rnd(9), T.rnd(4), T.rnd(9)), 0.05); T.jet(v, 'mount', n.endsWith('R') ? -0.08 : 0.08, -0.05, 0.14, 2.2, 1); }
    T.pose(v, 'knees', 0.35, fast); s.over(0.35, (k) => { v.root.position.y = v.height * (1 - k * k); }); await s.over(0.33); sound.thud(1); T.drop(); unhorse(T, d.clone().multiplyScalar(-1.1).addScaledVector(T.side, 0.5).addScaledVector(UP, 1.1), T.vec(-d.z * 7, 0, d.x * 7)); await s.over(0.7); await c.aim(0.06, 0.25); await c.fire(() => T.where(v.all.mount), 0.45); T.hit(1.5, 0.7); T.gush(T.where(v.all.mount), d, 1.5); T.shatter(1.7, d, 1); await s.over(1); await c.away();
  } },
  b: { name: 'Ricochet', async play(T) { // the ball strikes the floor before it, and comes up
    const { s, v, d, UP, sound } = T, c = await guns(T); await c.aim(0.22, 0.35); const floor = T.v.group.position.clone().addScaledVector(d, -0.62).setY(0.05); await c.fire(() => floor, 0.55); sound.crack(1); if (!s.skipped) { T.blood.chips(floor, 80, 2.4, true); T.blood.dust(floor, 10, 1, 0.12); }
    const at = T.where(v.all.chest, 0, 0.0, 0), ball = T.prop(ballShape()); await s.over(0.05, (k) => ball.position.lerpVectors(floor, at, k)); T.hit(1.5, 0.9); T.gush(at, UP, 1.5); T.drop(); sever(T, 'armR', right(T)); const b0 = ball.position.clone(); s.over(0.9, (k) => { ball.position.copy(b0).addScaledVector(d, 2.6 * k).addScaledVector(UP, 3 * k - 3 * k * k); });
    await halves(T, UP, at, UP.clone().multiplyScalar(3.1).addScaledVector(d, 0.7), null, 5); await s.over(0.6); await c.away();
  } },
  r: { name: 'The siege', async play(T) {
    const { s, v, sound, d, UP } = T, c = await guns(T); s.wide = 1.55; T.pose(v, T.yaali ? 'reared' : 'wind', 0.5); if (T.yaali) sound.roar(1.3);
    for (let i = 0; i < 3; i++) { const p = T.where(v.all.chest, 0.09 * (i - 1), chestY(T) + 0.08 * (i - 1), 0); await c.small(i, () => p); T.hit(0.6, 0.08); chipped(T, p, 60); T.gush(p, d.clone().negate().addScaledVector(UP, 0.4), 0.4); T.pose(v, 'flinch', 0.12); await s.over(0.24); }
    await c.aim(-0.12, 0.3); await c.fire(() => T.headAt(), 0.4); const h = T.headAt(); T.hit(1.3, 0.4); chipped(T, h, 120); T.gush(h, d, 1.1); T.behead(d.clone().multiplyScalar(1.6).addScaledVector(UP, 0.9)); T.pose(v, 'reel', 0.3); await s.over(0.5);
    await c.aim(0.1, 0.3); await c.fire(() => T.where(v.all.chest, 0, 0.05, 0), 0.5); T.hit(1.6, 0.6); chipped(T, T.mid(), 120); if (T.yaali) { sever(T, 'armR', right(T)); await T.collapse(); } else await T.collapse(); await s.over(0.3); await c.away();
  } },
  q: { name: 'Chain shot', async play(T) { // two small balls on one chain, turning
    const { s, v, d, UP, sound } = T, c = await guns(T); T.pose(v, 'guard', 0.4); await c.aim(-0.05, 0.3); const n = T.neckAt(); await c.fire(() => n.clone().addScaledVector(T.side, 0.09), 0.6, 0.8); s.over(0.03).then(() => sound.whip()); T.hit(1.3, 0.9); T.gush(n, UP, 1.6); T.behead(d.clone().multiplyScalar(1.5).addScaledVector(UP, 1.5).addScaledVector(T.side, 0.3)); T.drop(); sever(T, 'armL', left(T)); await s.over(0.55);
    await c.aim(0.04, 0.2); await c.fire(() => T.mid(), 0.35); T.hit(1.5, 0.6); T.gush(T.mid(), d, 1.5); T.wound(v, 'chest', 0, 0.1, 0, 0.12); T.launch(v, d.clone().multiplyScalar(2.9).addScaledVector(UP, 1.3), T.vec(d.z * 5, 0.5, -d.x * 5)); await s.over(1.3); await c.away();
  } },
};

// ---- Kills that belong to one piece of the new sets only ---------------------------------------------
const every = (name, play) => { play.own = true; const m = { name, play }; return { p: m, n: m, b: m, r: m, q: m, k: m }; };
// The mermaid goes under, circles below the stone, takes her victim by the shoulders and pulls it down.
const dive = every('Dragged under the marble', async (T) => {
  const { s, a, v, sound, d, UP, vec } = T, A = a.group.position.clone(), V = v.group.position.clone(), front = V.clone().addScaledVector(d, -0.42); T.arm(null, null); s.wide = 1.2; s.lift = 0.1;
  const under = T.swimmer(a, A, front, { yA: a.height, rise: false }), size0 = a.root.scale.clone(); await s.over(Math.min(1.5, under.sec), under); a.root.scale.copy(size0);
  T.pose(v, 'guard', 0.4); let turned = 0; const y0 = v.root.rotation.y; await s.over(1, (k) => { v.root.rotation.y = y0 + 0.5 * Math.sin(k * 9); const n = Math.floor(k * 13); if (n !== turned && !s.skipped) { turned = n; const q = k * 11; T.ripple(V.x + Math.cos(q) * 0.62, V.z + Math.sin(q) * 0.62, 0.8, 0.9); } });
  const hold = s.each(() => { for (const w of ['R', 'L']) T.reach(a, w, T.where(v.all.chest, (w === 'R' ? 1 : -1) * 0.11, T.tower ? 0.4 : 0.17, 0.04), 1); }), place = (m, y) => { const p = a.group.worldToLocal(V.clone().addScaledVector(d, -m).setY(y)); a.root.position.copy(p); a.root.rotation.set(0, T.facing(d) - a.yaw, 0, 'YXZ'); };
  T.pose(a, { chest: [10, 0, 0], head: [-20, 0, 0], armR: [-120, 0, -10], foreR: [-20, 0, 0], armL: [-120, 0, 10], foreL: [-20, 0, 0] }, 0.05); sound.plunge(1.2); T.ripple(front.x, front.z, 2, 1); if (!s.skipped) T.blood.chips(front.clone().setY(0.05), 70, 2, a.color === 'w'); T.pose(v, 'flinch', 0.25); await s.over(0.32, (k) => place(0.42, -1.5 + 1.62 * T.soft(k))); T.hit(0.7, 0.35); T.drop(); await s.over(0.25);
  T.pose(v, { ...POSES[T.horse ? 'n' : T.tower ? 'r' : 'q'].reel, armR: [-150, 0, -40], armL: [-150, 0, 40] }, 0.4); sound.tear(); T.gush(T.neckAt(), UP, 0.8);
  const x0 = v.root.position.clone(), sink = v.root.scale.x * (T.tower || T.yaali ? 1.05 : 0.8); let last = 0;
  await s.over(1.3, (k) => { const q = k * k * (3 - 2 * k), jerk = 0.05 * Math.sin(k * 34) * (1 - k); v.root.position.y = x0.y - sink * q + jerk; v.root.rotation.y = y0 + 2.6 * q; place(0.42 - 0.2 * q, 0.12 - (sink + 0.5) * q + jerk); if (k - last > 0.08 && !s.skipped) { last = k; T.ripple(V.x, V.z, 1.5, 1); T.gush(vec(V.x, 0.1, V.z), UP, 0.35); sound.plunge(0.35); } });
  hold(); T.hit(1.1, 0.4); sound.crack(); T.gush(vec(V.x, 0.08, V.z), UP, 1.3); T.tear(v, 'armR', T.kick(0.8, 2.2)); T.tear(v, 'armL', T.kick(0.8, 2)); T.behead(UP.clone().multiplyScalar(2.6).addScaledVector(T.side, 0.5)); s.over(0.9, (k) => { v.root.position.y = x0.y - sink - 0.5 * k; }); await s.over(0.9);
  T.pose(a, 'guard', 0.01); await s.over(0.01); sound.plunge(0.8); T.ripple(front.x, front.z, 1.6); s.over(0.4, (k) => { v.root.position.y = x0.y - (sink + 0.5) * (1 - T.soft(k)); }).then(() => T.launch(v, T.side.clone().multiplyScalar(-0.8).addScaledVector(UP, 0.9).addScaledVector(d, 0.3), vec(d.x * 3, 0.6, d.z * 3), 0.12)); T.ripple(V.x, V.z, 2, 1); T.gush(vec(V.x, 0.08, V.z), UP, 0.8); await s.over(0.7, (k) => place(0.62, -1.7 + 1.7 * T.soft(k))); await s.over(0.55); a.gone = T.gap - 0.62; await s.over(0.3);
});
// The octopus needs no weapon.
const grip = every('Eight arms', async (T) => {
  const { s, a, v, sound, d, UP, vec } = T, hip = (x, z) => () => T.where(a.all.hips, x, 0.02, z); T.arm(null, null); s.wide = 1.15; T.stride(0.16, 0.5); T.pose(a, { chest: [-12, 0, 0], head: [-6, 0, 0], armR: [-110, 0, -50], foreR: [-30, 0, 0], armL: [-110, 0, 50], foreL: [-30, 0, 0] }, 0.5); sound.creak();
  const arms = [['armR', -0.07, 0.05], ['armL', 0.07, 0.05], ['hips', -0.03, 0.08], ['head', 0.03, 0.08]].map(([j, x, z]) => { const t = T.tentacle(hip(x, z), () => T.where(v.all[j] || v.all.chest, 0, j === 'head' ? -0.02 : -0.05, 0)); t.j = j; return t; });
  for (const [i, t] of arms.entries()) s.over(0.12 * i).then(() => { sound.whip(); return s.over(0.28, (k) => { t.k = T.soft(k); }); }).then(() => { sound.gore(); s.over(0.3, (k) => { t.wrap = k; }); }); await s.over(0.95); T.hit(0.4, 0.2); T.drop(); T.pose(v, 'reel', 0.4);
  const y0 = v.root.position.y, r0 = v.root.rotation.y; await s.over(0.8, (k) => { v.root.position.y = y0 + 0.55 * T.smooth(k); v.root.rotation.y = r0 + 0.25 * Math.sin(k * 14); }); s.lift = 0.3; let beat = 0; await s.over(0.9, (k) => { s.shake = 0.012; v.root.rotation.z = 0.05 * Math.sin(k * 46); if (k - beat > 0.2) { beat = k; sound.crack(0.6); if (!s.skipped) T.gush(T.mid(), vec(T.rnd(1), 0.4, T.rnd(1)), 0.2); } });
  const pull = (t, way) => { const p = t.goal().clone(); t.goal = () => p; s.over(0.4, (k) => { p.addScaledVector(way, 0.02 + 0.02 * k); }); };
  T.hit(1, 0.5); sound.tear(); for (const [t, n, x] of [[arms[0], 'armR', -0.12], [arms[1], 'armL', 0.12]]) { const p = T.where(v.all[n] || v.all.chest), w = p.clone().sub(T.mid()).normalize().addScaledVector(UP, 0.3); T.gush(p, w, 0.7); T.tear(v, n, w.clone().multiplyScalar(1.6).addScaledVector(UP, 1)); T.jet(v, 'chest', x, T.tower ? 0.45 : 0.17, 0, 1.4, 1.2); pull(t, w); } await s.over(0.45);
  T.hit(0.9, 0.35); T.gush(T.neckAt(), UP, 1); T.behead(UP.clone().multiplyScalar(1.7).addScaledVector(T.side, 0.9)); pull(arms[3], UP); await s.over(0.35); sound.whoosh(); const t = arms[2]; s.over(0.35, (k) => { t.wrap = 1 - k; t.k = 1 - k; }); T.launch(v, d.clone().multiplyScalar(1).addScaledVector(UP, 0.5), vec(d.z * 5, 0, -d.x * 5), 0.15); for (const o of arms) if (o !== t) s.over(0.6, (k) => { o.wrap = 1 - k; o.k = 1 - k; }); await s.over(1); arms.forEach((o) => o.end()); T.pose(a, 'guard', 0.4); await s.over(0.4);
});
// The gold court's foot soldiers carry crossbows.
const bolt = every('Two bolts', async (T) => {
  const { s, a, v, sound, d, UP } = T; const aimed = from('p', 'guard', { 'hips@': [0, 0.36, 0], hips: [0, -10, 0], thighR: [20, 0, -6], shinR: [70, 0, 0], thighL: [-70, 0, 6], shinL: [66, 0, 0], chest: [8, 0, 0], head: [8, 12, 6], armR: [-62, 0, 4], foreR: [-46, 0, 10], armL: [-78, 0, -14], foreL: [-20, 0, -16] }); T.stride(-0.1, 0.4); await T.pose(a, aimed, 0.6); let at = () => T.mid(); const sight = s.each(() => T.aim(a.all.wpn, at().sub(T.hand(a, 'R'))));
  const shoot = async (target, joint) => { at = target; sound.creak(); await s.over(0.45); const b = T.prop('arrow'), p0 = T.where(a.all.wpn, 0, 0.02, 0.2), p1 = target(); b.scale.multiplyScalar(0.62); b.position.copy(p0); b.lookAt(p1); sound.bow(); sound.crack(0.3); const y1 = a.root.position.y; s.over(0.18, (k) => { a.root.position.y = y1 + 0.02 * Math.sin(Math.PI * k); }); await s.over(0.07, (k) => b.position.lerpVectors(p0, p1, k)); const o = v.all[joint]; if (!s.skipped && !o.userData.loose) { o.attach(b); s.junk.delete(b); } sound.thud(0.6); return p1; };
  let p = await shoot(() => T.mid(), 'chest'); T.hit(0.6, 0.3); T.gush(p, d.clone().negate().addScaledVector(UP, 0.3), 0.6); T.jet(v, 'chest', 0, T.tower ? 0.34 : 0.1, 0.1, 1.6, 0.8); T.drop(); T.pose(v, 'reel', 0.4, T.soft); T.pose(a, { ...aimed, armL: [-40, 0, 0], foreL: [-90, 0, -20] }, 0.35); await s.over(0.4); sound.wheels(0.4); await s.over(0.35); await T.pose(a, aimed, 0.35);
  p = await shoot(() => T.headAt(), 'head'); T.hit(1, 0.6); T.gush(p, d.clone().addScaledVector(UP, 0.4), 1); if (T.tower || T.yaali || T.horse) T.behead(d.clone().multiplyScalar(1.6).addScaledVector(UP, 1.2)); else T.launch(v, d.clone().multiplyScalar(1.1).addScaledVector(UP, 0.9), T.vec(d.z * 3.2, 0, -d.x * 3.2)); sight(); if (T.tower || T.yaali || T.horse) await T.collapse(); else await s.over(1); T.pose(a, 'guard', 0.4); await s.over(0.4);
});
// ---- The beasts without a trunk hunt with their jaws ----
// The jaws have the victim by one place. A body hangs from them with its whole weight; a horse or a tower is only held.
function inJaws(T, part = 'chest', at = () => maw(T)) {
  const B = T.limp(); if (B) return B.pin(part, at); if (T.tower || T.s.skipped) return () => {};
  let k = 0; T.over(0.25, (q) => { k = q; }); const p0 = T.v.root.position.clone(), m0 = at().clone(); return T.each(() => { const now = T.v.group.worldToLocal(at().clone()).sub(T.v.group.worldToLocal(m0.clone())); T.v.root.position.copy(p0).addScaledVector(now, 0.6 * k); T.v.root.position.y = Math.max(0, T.v.root.position.y); });
}
const shake = async (T, n = 4, amp = 1, sec = 0.17) => { const { a, s, sound } = T; for (let i = 0; i < n; i++) { const w = i & 1 ? 1 : -1; T.pose(a, { ...Y.shut, chest: [6, 16 * w * amp, 0], head: [16, 26 * w * amp, 16 * w * amp], tail: [-12, -26 * w, 0] }, sec); await s.over(sec * 0.75); sound.gore(); s.shake = 0.018; T.gush(maw(T), T.side.clone().multiplyScalar(w).addScaledVector(T.UP, 0.3), 0.3); await s.over(sec * 0.25); } };
const bite = async (T, to, reach = 0.44, low = 0) => { const { a, s, sound } = T; await T.pose(a, { ...Y.open, head: [-6 + low, 0, 0], hips: [-4, 0, 0] }, 0.3); sound.whoosh(); T.stride(reach, 0.16, { hop: 0.03, ease: fast }); T.pose(a, { ...Y.shut, chest: [10 + low * 0.7, 0, 0], head: [10 + low * 0.4, 0, 0], jaw: [26, 0, 0] }, 0.14, fast); await s.over(0.14); T.pose(a, { ...Y.shut, chest: [10 + low * 0.7, 0, 0], head: [14 + low * 0.4, 0, 0] }, 0.07); await s.over(0.05); T.hit(1.1, 0.4); sound.crack(1); T.gush(to(), T.d.clone().addScaledVector(T.UP, 0.4), 1); };
const maul = { ...yaaliBeast,
  p: { name: 'Snatched', async play(T) {
    const { s, a, v, sound, d, UP, side } = T; s.wide = 1.3; T.pose(v, 'guard', 0.4); await pounce(T, 0.34, 0.24); T.pose(a, { ...Y.pin, jaw: [36, 0, 0] }, 0.1); await bite(T, () => T.neckAt(), 0.42); T.drop(); const let1 = inJaws(T, 'neck'); await T.pose(a, { ...Y.open, jaw: [4, 0, 0], head: [-22, 0, 0], chest: [-14, 0, 0] }, 0.4); s.lift = 0.15; await s.over(0.25);
    await shake(T, 5, 1.1); sever(T, 'armL', left(T), 0.7); await shake(T, 2, 1.3, 0.2); T.hit(1, 0.3); sound.tear(); const l = T.behead(T.vec()), spit = between(T, l); let1(); T.gush(maw(T), UP, 1); v.limp?.push(side.clone().multiplyScalar(-1.3).addScaledVector(d, 0.6).addScaledVector(UP, 0.4)); await s.over(0.45); await chew(T, 2); T.pose(a, { ...Y.open, head: [8, -30, 0] }, 0.15, fast); await s.over(0.1); spit(side.clone().multiplyScalar(-1).addScaledVector(UP, 0.7)); await s.over(0.4); if (!v.limp) await T.collapse(0.6); await standOver(T);
  } },
  q: { name: 'Dragged down', async play(T) {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.35; T.pose(v, 'flinch', 0.4); await T.pose(a, Y.stalk, 0.5); sound.roar(1.1); await s.over(0.15); await bite(T, () => T.where(v.all.hips, 0, -0.2, 0), 0.4, 34); T.drop(); T.pose(v, 'reel', 0.2); const let1 = inJaws(T, 'feet'); v.limp?.push(d.clone().multiplyScalar(0.7)); const run = paces(T, 11); await T.stride(0.06, 0.75, { hop: 0 }); run(); await shake(T, 4, 1.2, 0.2);
    let1(); T.stride(0.3, 0.3); await T.pose(a, Y.leap, 0.3); T.stride(0.52, 0.2); await T.pose(a, Y.pin, 0.16, fast); slam(T, T.mid(), 1.1); await worry(T, 3, { 1: 'armR' }); T.hit(1.1, 0.4); sound.tear(); T.gush(T.neckAt(), UP, 1.2); T.behead(T.side.clone().multiplyScalar(-0.8).addScaledVector(UP, 1.1)); T.pose(a, { ...Y.pin, head: [-10, 24, 0] }, 0.22); await s.over(0.4); if (!v.limp) await T.collapse(0.6, true); await standOver(T);
  } },
};
// Fire from a mouth. mouth and target are asked again on every frame.
function flames(T, mouth, target, wide = 1) {
  const { s, blood, world, vec, rnd } = T, f = { on: 0 }; const stop = s.each(() => { const p = mouth(); if (s.skipped) return; blood.magic(p, 2, 0, 1, { gather: 0.35, life: 0.35, size: 0.02 }); world.flash.color.set(0xff7a20); world.flash.position.copy(p); world.flash.intensity = 1.5 + 6 * f.on + Math.sin(s.t * 40) * f.on; if (!f.on) return; const w = target().sub(p), L = w.length(); w.normalize(); blood.fire(p, w, 4, 4.2);
    for (let i = 0; i < 9; i++) { const q = Math.random(), at = p.clone().addScaledVector(w, q * L).add(vec(rnd(0.12 * q * wide), rnd(0.12 * q * wide), rnd(0.12 * q * wide))); blood.fire(at, w, 1, 3.2 * (1 - 0.6 * q)); if (i < 2) blood.magic(at, 1, 1.1, 1, { size: 0.02, life: 0.6 }); } if (Math.random() < 0.4) blood.smoke(target(), T.UP, 1, 0.9, 0.1); });
  f.stop = () => { stop(); world.flash.intensity = 0; }; return f;
}
async function burning(T, sec) { const { s, v, sound } = T; T.drop(); T.pose(v, 'reel', 0.4); let i = 0, last = 0; T.mark(0.1, 1); await s.over(sec, (k) => { s.shake = 0.012; if (k - last > 0.24) { last = k; i++; if (!T.horse && !T.tower && !T.yaali) T.pose(v, { ...POSES[v.type].reel, head: [-20, i & 1 ? 30 : -30, 0], armR: [i & 1 ? -150 : -60, 0, -50], armL: [i & 1 ? -60 : -150, 0, 50] }, 0.2); if (!s.skipped) T.blood.dust(T.mid(), 2, 0.7, 0.12); } }); sound.crack(0.7); }
// One wing beat after another. much is how wide they open.
const beatWings = (T, w) => T.each((dt) => { w.t = (w.t || 0) + dt * w.rate; const { all } = T.a; if (!all.wingR) return; const up = Math.sin(w.t), y = 60 * w.much, z = -30 * w.much + 46 * w.much * up; for (const [n, m] of [['wingL', 1], ['wingR', -1]]) all[n].rotation.set((-10 + 14 * up * w.much) * Math.PI / 180, m * y * Math.PI / 180, m * z * Math.PI / 180); if (up > 0.95 && !w.high) { w.high = 1; T.sound.flap(3); if (!T.s.skipped && T.a.root.position.y < 0.8) T.blood.dust(T.a.group.position.clone().setY(0.06).addScaledVector(T.d, T.a.gone), 4, 1.2, 0.1); } else if (up < 0) w.high = 0; });
const signature = {
  // Makara: a wave knocks the victim down; then the crocodile's own way of killing.
  tide: every('The death roll', async (T) => {
    const { s, a, v, sound, d, UP, blood } = T; s.wide = 1.45; s.lift = 0.1; T.stride(-0.12, 0.5); sound.roar(0.9); await T.pose(a, { ...Y.roar, hips: [-8, 0, 0], head: [-24, 0, 0], jaw: [12, 0, 0] }, 0.6); T.pose(v, 'guard', 0.3); sound.breath(0.6); await s.over(0.35);
    T.pose(a, { ...Y.open, chest: [8, 0, 0], head: [12, 0, 0], jaw: [40, 0, 0] }, 0.2); sound.plunge(1.3); sound.breath(1); let wet = 0, last = 0; const away = d.clone().applyAxisAngle(UP, -v.yaw), p0 = v.root.position.clone(); T.pose(v, 'reel', 0.35); T.drop();
    await s.over(0.95, (k) => { wet += 1; const m = maw(T), w = T.mid().sub(m).normalize(); s.shake = 0.014; if (!s.skipped) { blood.water(m, w, 34, 5.2, 0.3, 0.02); blood.water(T.mid(), w.clone().negate().addScaledVector(UP, 0.9), 16, 1.3, 0.9, 0.013); blood.smoke(m, w, 1, 4, 0.05); blood.smoke(T.mid(), UP, 1, 1.2, 0.09); } if (k - last > 0.16) { last = k; T.ripple(v.group.position.x + T.rnd(0.4), v.group.position.z + T.rnd(0.4), 1.6, 1); } if (!v.limp) v.root.position.copy(p0).addScaledVector(away, 0.1 * T.smooth(k)); if (k > 0.45 && T.canFall && !s.skipped) (v.limp || T.limp())?.push(w.clone().multiplyScalar(0.05)); });
    T.hit(0.7, 0.2); if (T.horse) await kneel(T, 0.35); const run = paces(T, 15); await T.stride(0.3, 0.45, { hop: 0.02 }); run(); await bite(T, () => T.mid(), 0.46, 26); const let1 = inJaws(T, 'chest'); T.jet(v, 'chest', 0, chestY(T), 0.05, 2.4, 1.2); await T.pose(a, { ...Y.shut, chest: [12, 0, 0], head: [20, 0, 0] }, 0.25);
    const twist = v.root.rotation.z; for (let i = 0; i < 3; i++) { s.over(0.42, (k) => { const q = T.smooth(k) * Math.PI * 2; a.all.chest.rotation.z = 0.5 * Math.sin(q); a.all.head.rotation.z = q; if (v.limp) { const c = maw(T); for (const p of v.limp.p) { const r = p.clone().sub(c); if (r.length() < 0.05) continue; p.addScaledVector(r.cross(d), 0.045); } } else if (!T.tower) v.root.rotation.z = twist + 0.35 * Math.sin(q); }); await s.over(0.2); sound.gore(); sound.crack(0.7); T.gush(maw(T), i & 1 ? T.side : T.side.clone().negate(), 0.7); s.shake = 0.03; sever(T, [T.horse || T.yaali ? 'neck' : 'armR', T.yaali ? 'armL' : T.horse ? 'foreLegL' : 'armL', T.horse ? 'hindLegR' : 'thighL'][i], i & 1 ? left(T) : right(T), 0.8); await s.over(0.24); }
    let1(); T.hit(1.2, 0.5); sound.tear(); T.gush(T.neckAt(), UP, 1.4); T.behead(T.side.clone().multiplyScalar(0.9).addScaledVector(UP, 1.2)); if (!v.limp) await T.collapse(0.7, T.horse); else await s.over(0.6); await standOver(T);
  }),
  // Griffin: what it takes up it does not carry down.
  talons: every('Dropped from the sky', async (T) => {
    const { s, a, v, sound, d, UP } = T, w = { rate: 10, much: 0.2 }; s.wide = 1.6; const stop = beatWings(T, w); sound.scream(0.7, 0.8); T.pose(a, { ...Y.stalk, head: [-10, 0, 0] }, 0.5); s.over(0.6, (k) => { w.much = 0.2 + 0.8 * k; }); await s.over(0.65); w.rate = 15; T.pose(v, 'flinch', 0.3);
    const fly = (m, y, sec, ease = T.smooth) => { const m0 = a.gone, y0 = Math.max(0, a.air || 0), h = a.root.position.y; a.air = y; return s.over(sec, (k) => { const e = ease(k); T.place(m0 + (m - m0) * e, 0); a.root.position.y = Math.max(a.root.position.y, y0 + (y - y0) * e); }); };
    const grab = { ...Y.leap, hips: [-14, 0, 0], chest: [-4, 0, 0], armR: [-58, 0, 4], foreR: [6, 0, 0], handR: [50, 0, 0], armL: [-58, 0, -4], foreL: [6, 0, 0], handL: [50, 0, 0], thighR: [40, 0, -4], thighL: [46, 0, 4] }, claw = () => T.where(a.all.handR, 0, -0.05, 0.04).add(T.where(a.all.handL, 0, -0.05, 0.04)).multiplyScalar(0.5);
    fly(0.2, 0.75, 0.5); await T.pose(a, grab, 0.45); await fly(0.52, 0.42, 0.24, fast); T.hit(1, 0.35); sound.gore(); T.gush(T.neckAt(), UP, 0.8); T.drop(); const heavy = !T.canFall, B = T.limp(); let let1 = () => {}, k1 = 0;
    if (B) let1 = B.pin('neck', claw); else { const c0 = claw(), p0 = v.root.position.clone(); let1 = s.each(() => { const e = v.group.worldToLocal(claw()).sub(v.group.worldToLocal(c0.clone())); v.root.position.copy(p0).addScaledVector(e, k1); v.root.position.y = Math.max(0, v.root.position.y); }); s.over(0.2, (k) => { k1 = k; }); T.pose(v, 'reel', 0.5); }
    s.lift = 0.5; w.rate = 19; const top = heavy ? 1.15 : 1.75; await fly(0.5, top, heavy ? 1.5 : 1.2); if (B) for (let i = 0; i < 3; i++) { B.push(T.vec(T.rnd(1.6), 0, T.rnd(1.6))); await s.over(0.16); } else await s.over(0.25);
    sound.scream(0.5, 1); T.pose(a, { ...grab, handR: [-20, 0, 0], handL: [-20, 0, 0] }, 0.12); let1(); T.gush(T.neckAt(), UP, 0.7); if (B) { B.push(T.vec(0, -0.6, 0), T.vec(d.z * 2, 0, -d.x * 2)); await s.over(0.62); } else { const y0 = v.root.position.y, z0 = v.root.rotation.x; await s.over(Math.sqrt((2 * Math.max(0.1, y0)) / 7.4), (k) => { v.root.position.y = y0 * (1 - k * k); v.root.rotation.x = z0 - 0.5 * k * k; }); }
    slam(T, T.mid(), 1.6); s.shake = 0.1; T.gush(T.mid(), UP, 1.3); if (T.tower) { T.shatter(1.1, UP, 0.8); await s.over(0.5); } else { sever(T, T.horse ? 'foreLegR' : 'armR', right(T)); if (T.horse) { unhorse(T, T.side.clone().addScaledVector(UP, 1.2)); T.pose(v, 'down', 0.25, T.strong); } await s.over(0.35); }
    if (!T.tower) { s.lift = 0; T.pose(a, { ...grab, armR: [-30, 0, 0], armL: [-30, 0, 0] }, 0.25); await fly(0.5, 0, 0.42, fast); T.pose(a, Y.pin, 0.1); slam(T, T.mid(), 1.2); await s.over(0.3); for (let i = 0; i < 3; i++) { await T.pose(a, { ...Y.pin, head: [-6, 0, 0], jaw: [20, 0, 0] }, 0.18); await T.pose(a, { ...Y.pin, chest: [20, 0, 0], head: [50, i * 8 - 8, 0], jaw: [2, 0, 0] }, 0.09, fast); sound.peck(); T.hit(0.5, 0.06); T.gush(T.mid(), UP, 0.5); } T.hit(1, 0.35); sound.tear(); T.behead(T.side.clone().multiplyScalar(0.8).addScaledVector(UP, 1.2)); T.pose(a, { ...Y.pin, head: [-14, 20, 0] }, 0.2); await s.over(0.4); if (!v.limp) await T.collapse(0.6, true); } else await fly(0.2, 0, 0.5);
    s.over(0.5, (k) => { w.rate = 19 - 12 * k; w.much = 1 - 0.8 * k; }); await standOver(T); stop();
  }),
  // The dragon: fire, and then ash.
  breath: every('Dragon fire', async (T) => {
    const { s, a, v, sound, d, UP } = T, mouth = () => T.where(a.all.head, 0, 0.01, 0.17), w = { rate: 5, much: 0.6 }; s.wide = 1.45; s.lift = 0.3; const stop = beatWings(T, w); T.stride(-0.16, 0.7); sound.roar(1); T.pose(a, { ...POSES.beast.reared, head: [10, 0, 0], jaw: [10, 0, 0] }, 0.8); const f = flames(T, mouth, () => T.mid()); sound.breath(0.8); await s.over(0.9); T.pose(v, 'flinch', 0.25);
    T.pose(a, { ...Y.open, 'hips@': [0, 0.4, 0], chest: [12, 0, 0], head: [10, 0, 0], jaw: [42, 0, 0] }, 0.25, fast); await s.over(0.2); f.on = 1; sound.flame(1.9); w.rate = 9; await burning(T, 1.15); if (T.canFall) T.limp(d.clone().multiplyScalar(0.7)); else T.pose(v, 'knees', 0.6); T.pose(a, { ...Y.open, chest: [16, 0, 0], head: [24, 0, 0], jaw: [42, 0, 0] }, 0.5); await s.over(0.75);
    T.flashAt(T.mid(), 0xff8a30, 10, 0.8); f.on = 0; f.stop(); if (T.canFall) { sound.boom(0.4); T.hit(0.9, 0.3); if (!s.skipped) for (let i = 0; i < 5; i++) T.blood.smoke(T.mid(), UP, 3, 0.8, 0.12); T.stride(0.4, 0.6); await T.pose(a, Y.stamp, 0.55); await T.pose(a, Y.crush, 0.16, fast); T.stride(0.5, 0.1); slam(T, T.mid(), 1.4); sever(T, 'head', right(T), 0.8); sever(T, 'armL', left(T), 0.5); await s.over(0.35); } else { sound.boom(0.9); T.hit(1.3, 0.6); T.shatter(1.2); await s.over(1); } s.over(0.4, (k) => { w.much = 0.6 * (1 - k) + 0.1; }); await standOver(T); stop();
  }),
  // The chimera has three heads, and each takes its turn.
  three: every('Three deaths', async (T) => {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.4; s.lift = 0.1; T.stride(0.12, 0.6); sound.roar(1); await T.pose(a, { ...Y.roar, tail: [40, 0, 0], tail2: [-30, 0, 0] }, 0.55); await s.over(0.2);
    // The serpent strikes over the back.
    const over = { ...Y.low, chest: [6, 0, 0], head: [20, 0, 0], tail: [150, 0, 0], tail2: [-44, 0, 0], goat: [30, 0, 0] }; T.pose(a, over, 0.3); sound.breath(0.4); const fang = () => T.where(a.all.tail2, 0, 0.34, 0.12); await s.over(0.32); T.stride(0.3, 0.16); await T.pose(a, { ...over, tail: [166, 0, 0], tail2: [-84, 0, 0] }, 0.12, fast); const n = T.neckAt(); T.hit(0.7, 0.35); sound.whip(); T.gush(n, d, 0.4); if (!s.skipped) T.blood.magic(n, 60, 0.7, 0, { size: 0.016, life: 0.9 }); T.wound(v, 'chest', 0.03, T.neck - 0.04, 0.03, 0.05); T.pose(a, over, 0.3); T.pose(v, 'reel', 0.5); T.drop(); await s.over(0.5);
    // The goat breathes fire.
    T.stride(0.05, 0.3); T.pose(a, { ...Y.low, chest: [2, 0, 0], head: [34, 0, 0], goat: [-24, 0, 0] }, 0.35); const f = flames(T, () => T.where(a.all.goat, 0, 0.0, 0.1), () => T.mid(), 0.7); sound.creak(); await s.over(0.4); T.pose(a, { ...Y.low, head: [34, 0, 0], goat: [22, 0, 0] }, 0.15); f.on = 1; sound.flame(0.9); await burning(T, 0.75); f.on = 0; f.stop();
    // The lion ends it.
    if (T.horse) kneel(T, 0.4); sound.roar(1.2); await pounce(T, 0.44, 0.05); T.hit(1.1, 0.3); const B = T.limp(d.clone().multiplyScalar(0.9)); if (!B) T.pose(v, T.tower ? 'reel' : 'knees', 0.3); await s.over(0.25); await worry(T, 4, { 1: T.horse ? 'foreLegL' : 'armR' }); T.hit(1.1, 0.4); sound.tear(); T.gush(T.neckAt(), UP, 1.3); T.behead(T.side.clone().multiplyScalar(0.9).addScaledVector(UP, 1)); T.pose(a, { ...Y.pin, head: [-10, 26, 0] }, 0.22); await s.over(0.4); if (!v.limp) await T.collapse(0.7, T.horse); await standOver(T);
  }),
  // Fenrir hunts as wolves do: first the legs, then the throat.
  hunt: every('Hamstrung', async (T) => {
    const { s, a, v, sound, d, UP } = T; s.wide = 1.35; sound.roar(0.7); await T.pose(a, { ...Y.stalk, jaw: [20, 0, 0] }, 0.6); T.pose(v, 'guard', 0.4); for (let i = 0; i < 2; i++) { const w = i ? 1 : -1, run = paces(T, 12); await s.over(0.42, (k) => { T.place(0.06 * (i + 1) * k + a.gone * (1 - k), 0); const e = T.v.group.position.clone(), q = 0.16 * w * Math.sin(Math.PI * k); a.root.position.add(a.group.worldToLocal(a.group.position.clone().addScaledVector(T.side, q))); a.all.chest.rotation.y = 0.3 * w * Math.sin(Math.PI * k); }); run(); sound.claws(1); }
    const leg = T.horse ? 'foreShinR' : T.yaali ? 'foreR' : 'shinR'; await T.pose(a, { ...Y.stalk, jaw: [30, 0, 0] }, 0.16); await bite(T, () => T.where(v.all[leg] || v.all.hips, 0, -0.06, 0), 0.42, 40); if (v.parts[leg]) sever(T, leg, left(T), 0.8); else { chipped(T, T.where(v.all.hips), 90); s.shake = 0.03; } sound.tear(); T.pose(v, T.canFall ? 'knees' : 'reel', 0.4); s.over(0.35, (k) => { v.root.position.y = v.height * (1 - T.smooth(k) * (T.tower ? 0 : 1)); }); T.stride(0.16, 0.35); await T.pose(a, Y.stalk, 0.35); T.drop(); if (T.horse) { sound.roar(1.8); await kneel(T, 0.3); unhorse(T, d.clone().multiplyScalar(-0.5).addScaledVector(T.side, 0.8).addScaledVector(UP, 0.9)); } await s.over(0.35);
    sound.roar(1.1); T.stride(0.36, 0.3, { hop: 0.13 }); await T.pose(a, { ...Y.leap, hips: [-20, 0, 0] }, 0.26); await bite(T, () => (T.horse ? horseNeck(T) : T.neckAt()), 0.46, 6); const let1 = inJaws(T, 'neck'); T.jet(v, T.horse ? 'mount' : 'chest', 0, T.horse ? 0.09 : T.neck - 0.03, 0.05, 2.4, 1.5); v.limp?.push(d.clone().multiplyScalar(0.9)); await T.pose(a, { ...Y.shut, chest: [12, 0, 0], head: [14, 0, 0] }, 0.25); await shake(T, 6, 1.2, 0.16); T.hit(1.2, 0.45); sound.tear(); sound.crack(1); let1(); if (T.horse) T.tear(v, 'neck', T.side.clone().multiplyScalar(-0.8).addScaledVector(UP, 0.9)); T.gush(T.neckAt(), UP, 1.4); T.behead(T.side.clone().multiplyScalar(-0.9).addScaledVector(UP, 1)); await T.pose(a, { ...Y.open, head: [-10, 20, 0] }, 0.25); await s.over(0.3); if (!v.limp) await T.collapse(0.7, T.horse); await T.pose(a, 'guard', 0.35); T.pose(a, { ...Y.roar, head: [-56, 0, 0], jaw: [16, 0, 0] }, 0.6); sound.scream(1.1, 0.5); await s.over(1.1);
  }),
  // The bull: head down, up, and under the hooves.
  horns: every('Tossed and trampled', async (T) => {
    const { s, a, v, sound, d, UP, blood } = T; s.wide = 1.5; const snort = () => { sound.breath(0.35); if (!s.skipped) for (const x of [-0.02, 0.02]) blood.smoke(T.where(a.all.head, x, 0.01, 0.2), d.clone().addScaledVector(UP, -0.3), 5, 1.2, 0.05); }; T.stride(-0.34, 0.6); await T.pose(a, { ...Y.low, head: [40, 0, 0], jaw: [0, 0, 0] }, 0.6); T.pose(v, 'guard', 0.3);
    for (let i = 0; i < 3; i++) { snort(); sound.claws(1.2); if (!s.skipped) blood.dust(T.where(a.all.handR, 0, -0.05, 0), 5, 0.7, 0.09); await s.over(0.26, (k) => { a.all.armR.rotation.x = (-24 - 40 * Math.sin(Math.PI * k)) * Math.PI / 180; a.all.foreR.rotation.x = 0.8 * Math.sin(Math.PI * k); }); }
    const run = paces(T, 20); for (let i = 0; i < 5; i++) s.over(0.08 * i).then(() => { sound.step(); s.shake = 0.02; }); await T.stride(0.42, 0.42, { hop: 0.03, ease: fast }); run(); T.pose(a, { ...Y.low, head: [48, 0, 0], jaw: [0, 0, 0] }, 0.05); T.hit(1.4, 0.45); sound.boom(0.4); const p = T.mid(); T.gush(p, d.clone().addScaledVector(UP, 0.4), 1.3); chipped(T, p, 70); T.wound(v, 'chest', 0, chestY(T), 0.03, 0.12); T.jet(v, 'chest', 0, chestY(T), 0, 2.2, 1.2); T.drop();
    const up = { ...Y.heave, jaw: [8, 0, 0], head: [-44, 0, 0] }; T.pose(a, up, 0.22, fast); await s.over(0.07);
    if (T.canFall && !s.skipped) { T.limp(UP.clone().multiplyScalar(4.4).addScaledVector(d, 0.2), T.vec(d.z * 5, 0.5, -d.x * 5)); s.lift = 0.4; await s.over(1.1); } else if (T.tower) { T.pose(v, 'reel', 0.3); sound.rubble(); await s.over(0.5); T.stride(0.12, 0.4); await T.pose(a, { ...Y.low, head: [44, 0, 0] }, 0.4); T.stride(0.46, 0.2, { ease: fast }); await s.over(0.18); T.hit(1.4, 0.35); s.shake = 0.08; sound.boom(0.7); chipped(T, T.mid(), 120); }
    else { if (T.horse) unhorse(T, UP.clone().multiplyScalar(3.4).addScaledVector(d, 0.5), T.vec(d.z * 6, 1, -d.x * 6)); T.pose(v, 'reel', 0.25); await s.over(0.4); await T.pose(a, { ...Y.gore, head: [20, 20, 30] }, 0.2); sever(T, T.horse ? 'foreLegL' : 'armL', left(T), 0.9); T.pose(v, 'knees', 0.4); s.over(0.4, (k) => { v.root.position.y = v.height * (1 - k); }); await s.over(0.45); }
    s.lift = 0; if (T.tower) await T.collapse(); else { for (let i = 0; i < 3; i++) { T.stride(0.3 + 0.03 * i, 0.26); await T.pose(a, { ...Y.stamp, 'hips@': [0, 0.41, -0.06] }, 0.3); T.stride(0.48, 0.14); await T.pose(a, { ...Y.crush, [i & 1 ? 'armL' : 'armR']: [-46, 0, 0] }, 0.14, fast); slam(T, i === 1 ? T.where(v.all.head) : T.mid(), 1.2); sound.crack(1); v.limp?.push(T.vec(T.rnd(0.5), -0.6, T.rnd(0.5))); if (i === 1) sever(T, T.horse ? 'neck' : 'head', left(T), 0.9); if (i === 2) sever(T, T.horse ? 'hindLegR' : 'thighR', right(T), 0.6); await s.over(0.1); } if (!v.limp) await T.collapse(0.6, true); }
    await T.pose(a, 'guard', 0.4); snort(); T.pose(a, { ...Y.roar, jaw: [20, 0, 0] }, 0.4); sound.roar(0.9); await s.over(0.8);
  }),
};
export const MOVES = { p: { sword: pawnSword, axe: pawnAxe, bolt }, n: { lance, urumi }, b: { wand: wands, bow: bows, grip }, k: { sword: kingSword, axe: kingAxe, hands: Object.fromEntries(Object.entries(kingHands).map(([k, m]) => [k, byHand(m)])) }, q: { swords: queenSwords, cannon: queenCannon, dive }, r: { cannon: battery }, beast: { grasp: yaaliGrasp, beast: yaaliBeast, maul, ...signature } };
export { every, left, right, fast, LEN, blow, sever, pierce, slam, kneel, halves, clash, guide, thrust, jump, canter, paces, chipped, standOver, burning, pounce, guns, grind, P, Q, B, Y, yaali, yaaliBeast };
