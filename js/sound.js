// Every sound is made in code: rain, stone sliding, stone landing.
let ctx, master, noise, bus, echo, wetGain, air, on = true;

export function startSound() {
  if (ctx) { ctx.resume(); return; }
  ctx = new AudioContext();
  master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
  noise = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = noise.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  // The echo of stone walls: every sound of the game goes partly through it.
  echo = ctx.createConvolver(); const N = Math.floor(ctx.sampleRate * 1.9), room = ctx.createBuffer(2, N, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let low = 0; for (let i = 0; i < N; i++) { const t = i / ctx.sampleRate; low += (0.55 * Math.exp(-t * 1.6) + 0.06) * (Math.random() * 2 - 1 - low); d[i] = low * Math.exp(-t * 3.6); } for (let e = 0; e < 7; e++) d[Math.floor((0.011 + e * 0.013 + 0.006 * Math.random()) * ctx.sampleRate)] += 0.5 * (1 - e / 8) * (e & 1 ? -1 : 1); }
  echo.buffer = room; wetGain = ctx.createGain(); wetGain.gain.value = 0.3; echo.connect(wetGain).connect(master);
  bus = ctx.createGain(); bus.connect(master); bus.connect(echo);
  air = ctx.createGain(); air.connect(master); weather(place);
}

// ---- The sound of the place ----
// Everything here is made of single events: one drop, one leaf hit, one cricket call. A steady hiss is what a television makes, so there is none.
const made = {}, R = Math.random, pan = (p) => [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)];
function loopOf(name, sec, fill) { // a stretch of sound whose end runs into its start
  if (made[name]) return made[name]; const r = ctx.sampleRate, n = Math.floor(sec * r), b = ctx.createBuffer(2, n, r), L = b.getChannelData(0), Q = b.getChannelData(1);
  fill({ r, n, put(at, len, side, f) { const [a, c] = pan(side); let i0 = Math.floor(at * r); for (let i = 0, m = Math.floor(len * r); i < m; i++) { const v = f(i / r, i), j = (i0 + i) % n; L[j] += v * a; Q[j] += v * c; } } });
  let top = 0; for (const d of [L, Q]) for (const v of d) top = Math.max(top, Math.abs(v)); for (const d of [L, Q]) for (let i = 0; i < n; i++) d[i] /= top || 1; return (made[name] = b);
}
// A drop falling in water: a small tick, then the ringing of the bubble it traps, which rises in pitch.
const plop = (put, sec, count, lo, hi, loud) => { for (let k = 0; k < count; k++) { const f = lo * (hi / lo) ** R(), a = loud * R() ** 2.6, len = 0.012 + 26 / f, up = 1 + 0.35 * R(); let ph = 0; const wait = 0.002 + 0.006 * R(); put(R() * sec, len + wait, R() * 1.7 - 0.85, (t) => { const u = t - wait; if (u < 0) return 0; ph += (6.283 * f * (1 + (up - 1) * (u / len))) / ctx.sampleRate; return a * Math.sin(ph) * Math.exp((-u * 5.5) / len) * Math.min(1, u * 1500); }); } };
// A drop on stone or a leaf: a very short dull tap; every one has its own weight and colour.
const taps = (put, sec, count, soft, loud) => { for (let k = 0; k < count; k++) { const a = loud * R() ** 3.2, c = soft * (0.5 + R()), len = 0.004 + 0.012 * R(); let y = 0, z = 0; put(R() * sec, len * 3, R() * 2 - 1, (t) => { y += c * (R() * 2 - 1 - y); z += c * (y - z); return a * z * Math.exp(-t / len) * 3; }); } };
const LOOPS = {
  drops: [11.3, ({ put }) => { taps(put, 11.3, 9000, 0.34, 0.5); taps(put, 11.3, 1500, 0.6, 0.9); plop(put, 11.3, 420, 700, 3200, 0.55); }],
  leaves: [8.7, ({ put }) => { taps(put, 8.7, 1700, 0.09, 2.6); taps(put, 8.7, 260, 0.05, 5); }],
  gutter: [6.1, ({ put }) => { plop(put, 6.1, 900, 320, 1100, 0.7); plop(put, 6.1, 36, 240, 520, 1.6); }],
  wind: [13.7, ({ put, r }) => { for (let s = 0; s < 2; s++) { let a = 0, b = 0, y = 0; const p = R() * 6; put(0, 13.7, s ? 0.8 : -0.8, (t) => { const g = 0.5 + 0.28 * Math.sin((6.283 * t) / 13.7 + p) + 0.22 * Math.sin((6.283 * 3 * t) / 13.7 + p * 2), f = (170 + 420 * g) / r; a += 6.283 * f * (R() * 2 - 1 - a); y += 6.283 * f * b; b += 6.283 * f * (a - y - 0.22 * b); return y * g * g; }); } }],
  crickets: [9.4, ({ put }) => { for (let c = 0; c < 7; c++) { const f = 3900 + 900 * R(), side = R() * 1.8 - 0.9, a = 0.15 + 0.3 * R(), every = 0.62 + 0.4 * R(); for (let t0 = R(); t0 < 9.2; t0 += every) if (R() < 0.86) for (let p = 0; p < 4; p++) put(t0 + p * 0.034, 0.026, side, (t) => a * Math.sin(6.283 * f * t) * Math.sin((3.1416 * t) / 0.026) ** 2); } for (let k = 0; k < 5; k++) { const f = 210 + 60 * R(), side = R() * 1.6 - 0.8; put(9 * R(), 0.5, side, (t) => 0.16 * Math.sin(6.283 * f * t) * (0.5 + 0.5 * Math.sin(6.283 * 23 * t)) * Math.sin((3.1416 * t) / 0.5)); } }],
  birds: [17.3, ({ put }) => { for (let k = 0; k < 15; k++) { const at = 16 * R(), side = R() * 1.8 - 0.9, base = 2300 + 2100 * R(), n = 2 + Math.floor(5 * R()), a = 0.12 + 0.35 * R(), way = R() < 0.5 ? -1 : 1, trill = R() < 0.3; for (let j = 0; j < n; j++) { const len = trill ? 0.045 : 0.07 + 0.09 * R(), f0 = base * (1 + 0.12 * j * way * R()), f1 = f0 * (1 + way * (0.15 + 0.35 * R())); let ph = 0; put(at + j * (trill ? 0.062 : 0.15), len, side, (t) => { const u = t / len; ph += (6.283 * (f0 + (f1 - f0) * u + 90 * Math.sin(t * 190))) / ctx.sampleRate; return a * (Math.sin(ph) + 0.12 * Math.sin(2 * ph)) * Math.sin(3.1416 * u) ** 1.4; }); } } }],
  fire: [7.9, ({ put }) => { for (let k = 0; k < 95; k++) { const a = R() ** 3, c = 0.3 + 0.5 * R(), len = 0.002 + 0.01 * R(); let y = 0; put(7.8 * R(), len * 4, R() - 0.5, (t) => { y += c * (R() * 2 - 1 - y); return a * y * Math.exp(-t / len); }); } let q = 0; put(0, 7.9, 0, (t) => { q += 0.012 * (R() * 2 - 1 - q); return q * 0.12 * (0.7 + 0.3 * Math.sin((6.283 * t) / 7.9)); }); }],
  city: [14.9, ({ put }) => { for (const s of [-0.7, 0.7]) { let a = 0, b = 0; put(0, 14.9, s, () => { a += 0.02 * (R() * 2 - 1 - a); b += 0.02 * (a - b); return b * 2.2; }); } const horn = (at, f, len, side, a) => put(at, len, side, (t) => { const e = Math.min(1, t * 25, (len - t) * 12); let v = 0; for (const [m, g] of [[1, 1], [1.26, 0.8], [2, 0.5], [2.52, 0.35], [3, 0.2]]) v += g * Math.sin(6.283 * f * m * t); return a * v * e; }); horn(3.1, 330, 0.28, -0.8, 0.018); horn(3.5, 330, 0.5, -0.8, 0.018); horn(9.7, 262, 0.8, 0.7, 0.014); let ph = 0; put(6, 5.5, 0.4, (t) => { ph += (6.283 * (620 + 170 * Math.sin(t * 3.3))) / ctx.sampleRate; return 0.011 * Math.sin(ph) * Math.sin((3.1416 * t) / 5.5); }); }],
  creaks: [12.1, ({ put }) => { for (let k = 0; k < 7; k++) { const f = 190 + 260 * R(), len = 0.35 + 0.5 * R(); let ph = 0, y = 0, z = 0; put(1.7 * k * (0.85 + 0.3 * R()), len, 0.2, (t) => { const u = t / len; ph += (24 + 60 * Math.sin(3.14 * u)) / ctx.sampleRate; const pulse = ph % 1 < 0.07 ? R() : 0, w = (6.283 * f * (1 + 0.3 * u)) / ctx.sampleRate; y += w * z; z += w * (pulse * 6 - y - 0.12 * z); return z * Math.sin(3.14 * u); }); } }],
  hall: [9.9, ({ put }) => { for (const s of [-0.6, 0.6]) { let a = 0, b = 0; put(0, 9.9, s, () => { a += 0.008 * (R() * 2 - 1 - a); b += 0.008 * (a - b); return b; }); } }],
};
// name, how loud, and a gentle ceiling on its pitch
const AIR = { rain: [['drops', 0.3, 5200], ['leaves', 0.2, 1800], ['gutter', 0.12, 2600]], storm: [['drops', 0.46, 6000], ['leaves', 0.32, 2000], ['gutter', 0.2, 2600], ['wind', 0.42, 1500]], sun: [['birds', 0.13, 9000], ['wind', 0.08, 900], ['gutter', 0.03, 2200]], gallows: [['wind', 0.3, 1100], ['creaks', 0.2, 2600]], puppet: [['hall', 0.13, 500], ['creaks', 0.05, 2200]], blood: [['fire', 0.22, 5000], ['hall', 0.1, 400]], comic: [['city', 0.17, 4000], ['wind', 0.07, 800]], pixel: [['crickets', 0.07, 8000], ['fire', 0.1, 4000], ['wind', 0.08, 900]], ascii: [['crickets', 0.1, 8000], ['wind', 0.13, 900], ['gutter', 0.03, 1800]] };
let place = 'rain', playing = [], turn = 0;
export async function weather(name) {
  place = name; if (!ctx) return; const mine = ++turn, t0 = ctx.currentTime, old = playing; playing = []; for (const { s, g, depth } of old) { depth.disconnect(); g.gain.setTargetAtTime(0, t0, 0.5); s.stop(t0 + 3); }
  for (const [n, level, top] of AIR[name] || []) {
    await new Promise((ok) => setTimeout(ok, 30)); if (mine !== turn) return; const [sec, fill] = LOOPS[n], s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), swell = ctx.createOscillator(), depth = ctx.createGain(), t = ctx.currentTime;
    s.buffer = loopOf(n, sec, fill); s.loop = true; f.type = 'lowpass'; f.frequency.value = top; f.Q.value = 0.3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 1.6); swell.frequency.value = 0.05 + 0.06 * R(); depth.gain.value = level * 0.22; swell.connect(depth).connect(g.gain); s.connect(f).connect(g).connect(air); s.start(0, R() * sec); swell.start(); s.onended = () => swell.stop(); playing.push({ s, g, depth });
  }
}
// Thunder: a tearing crack if it is near, then rolls that come back from the hills, each lower than the last.
export function thunder() {
  if (!ctx) return; const far = R(), wait = 0.15 + far * 1.5;
  setTimeout(() => { if (far < 0.5) for (let i = 0; i < 9; i++) later(i * 24 + R() * 30, () => burst(1400 + 2600 * R(), 0.7, 0.34 * (1 - far), 0.001, 0.07 + 0.1 * R()));
    for (let i = 0; i < 9; i++) later(i * 330 + R() * 260, () => { const k = Math.exp(-i * 0.3) * (1 - 0.4 * far); burst(70 + 90 * R(), 0.6, 1.5 * k, 0.05 + 0.1 * R(), 1.1 + R()); tone(62 - i * 3, 26, 0.34 * k, 0.9 + 0.5 * R()); }); }, wait * 1000);
}
const later = (ms, fn) => setTimeout(fn, ms);
function burst(freq, q, level, attack, length) {
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 2, length + 0.05);
}
// Stone dragged over stone: hundreds of tiny catches, and the low hum of the weight.
// The marble closes over a swimmer: a deep gulp, then a ring of falling drops of stone.
export function plunge(k = 1) { if (!ctx) return; tone(210, 48, 0.5 * k, 0.34); burst(420, 0.8, 0.4 * k, 0.01, 0.24); for (let i = 0; i < 16; i++) later(60 + i * 26 + R() * 60, () => { const f = 380 + 900 * R(); tone(f, f * 1.5, 0.05 * k * R(), 0.05); burst(1200 + 1500 * R(), 3, 0.05 * k * R(), 0.001, 0.03); }); }
export function flame(sec) { if (!ctx) return; for (let i = 0; i < sec * 26; i++) later(i * 38 + R() * 20, () => burst(180 + 420 * R(), 0.7, 0.3 * R() + 0.08, 0.02, 0.1 + 0.08 * R())); }
export const slide = (sec) => { if (!ctx) return; const n = Math.floor(sec * 46); for (let i = 0; i < n; i++) { const u = i / n; later(u * sec * 1000 + R() * 14, () => burst(380 + 900 * R(), 2.2, 0.085 * Math.sin(Math.PI * (0.12 + 0.88 * u)) * (0.4 + R()), 0.002, 0.02 + 0.03 * R())); } tone(74, 58, 0.09, sec); };
// Struck steel rings on several notes that do not belong together.
const ring = (f, level, sec) => { for (const [m, a] of [[1, 1], [1.51, 0.7], [2.32, 0.6], [3.17, 0.4], [4.45, 0.3], [5.9, 0.18]]) tone(f * m * (0.995 + 0.01 * R()), f * m * 0.996, level * a, sec * (1.1 - m * 0.13)); };
// Wet flesh: soft pops that slide down in pitch, over a dull tear.
let dry = false; export const goreSound = (on) => { dry = !on; }; // without gore, stone only breaks
const wetly = (n, gap, level) => { if (dry) return; for (let i = 0; i < n; i++) later(i * gap + R() * gap, () => { const f = 260 + 620 * R(); tone(f, f * 0.38, level * (0.4 + 0.6 * R()), 0.035 + 0.05 * R()); burst(f * 2.4, 2.4, level * 0.9, 0.004, 0.05 + 0.05 * R()); }); };
export function land(hard = 1) {
  if (!ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
  g.gain.setValueAtTime(0.35 * hard, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g).connect(bus); o.start(t); o.stop(t + 0.18);
  burst(2400, 1.6, 0.3 * hard, 0.002, 0.06);
}
export function toggleSound() { on = !on; if (ctx) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.08); return on; }

// ---- The fight ----
const tone = (f0, f1, level, sec, type = 'sine') => {
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sec);
  g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + sec); o.connect(g).connect(bus); o.start(t); o.stop(t + sec + 0.02);
};

export function crack(k = 1) { if (!ctx) return; for (let i = 0; i < 7; i++) later(i * 38 + Math.random() * 60, () => burst(900 + Math.random() * 3200, 2.5, 0.35 * k * (1 - i / 9), 0.001, 0.05 + Math.random() * 0.08)); burst(260, 0.7, 0.35 * k, 0.05, 0.7); }
export const step = () => { if (ctx) { burst(1500, 1.2, 0.1, 0.004, 0.09); tone(110, 60, 0.2, 0.1); } };
export const whoosh = () => { if (!ctx) return; const t = ctx.currentTime, x = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); x.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(320, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.13); f.frequency.exponentialRampToValueAtTime(380, t + 0.3); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 0.13); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32); x.connect(f).connect(g).connect(bus); x.start(t, R() * 2, 0.35); };
export function hit(k = 1) { if (!ctx) return; tone(150, 42, 0.6 * k, 0.28); burst(3600, 1.6, 0.3 * k, 0.001, 0.05); burst(900, 1, 0.3 * k, 0.002, 0.12); ring(620 + 500 * R(), 0.05 * k, 1.1); }
export function gore() { if (!ctx) return; if (dry) { crack(0.7); return; } burst(300, 0.9, 0.6, 0.006, 0.2); tone(120, 46, 0.4, 0.2); wetly(12, 42, 0.13); for (let i = 0; i < 10; i++) later(330 + i * 90 + R() * 90, () => { const f = 700 + 900 * R(); tone(f, f * 1.35, 0.03 * R(), 0.03); }); }
export function thud(k = 1) { if (!ctx) return; tone(95, 34, 0.6 * k, 0.28); burst(210, 0.7, 0.4 * k, 0.003, 0.18); burst(1300, 1.1, 0.09 * k, 0.001, 0.05); for (let i = 0; i < 5; i++) later(40 + 160 * R(), () => burst(1600 + 1800 * R(), 4, 0.04 * k, 0.001, 0.03)); }
export function rubble() { if (!ctx) return; for (let i = 0; i < 16; i++) later(i * 45 + Math.random() * 40, () => burst(500 + Math.random() * 2400, 2, 0.2 * (1 - i / 18), 0.002, 0.05 + Math.random() * 0.1)); burst(200, 0.6, 0.35, 0.05, 0.9); }
export const whip = () => { if (!ctx) return; burst(2600, 1.4, 0.22, 0.09, 0.16); later(110, () => burst(5200, 1, 0.3, 0.001, 0.05)); };
export function boom(k = 1) { if (!ctx) return; tone(120, 24, 0.9 * k, 0.9); burst(240, 0.5, 0.9 * k, 0.002, 0.7); burst(2400, 0.7, 0.4 * k, 0.001, 0.18); burst(90, 0.6, 0.5 * k, 0.05, 1.8); }
export function magic(sec = 1) { if (!ctx) return; for (let i = 0; i < sec * 11; i++) later(i * 90, () => tone(500 + 900 * Math.random() + i * 40, 900 + 1200 * Math.random(), 0.045, 0.35)); tone(90, 210, 0.16, sec); }
export const bow = () => { if (ctx) { tone(310, 120, 0.35, 0.14, 'triangle'); burst(3000, 1.2, 0.2, 0.002, 0.09); } };
export const creak = () => { if (ctx) for (let i = 0; i < 6; i++) later(i * 55, () => burst(500 + i * 60, 9, 0.12, 0.004, 0.05)); };
export function tear() { if (!ctx) return; for (let i = 0; i < 26; i++) later(i * 19 + R() * 12, () => burst(420 + 1100 * R() + i * 22, 2.4, 0.2, 0.002, 0.03 + 0.03 * R())); wetly(14, 38, 0.12); later(430, () => { crack(0.7); tone(140, 50, 0.4, 0.2); }); }
// Rays: a hum that climbs while the eye gathers light, and the tearing tone of the ray itself. pitch below 1 is heavier.
export function charge(sec = 1, k = 1) { if (!ctx) return; tone(70, 420 * k + 120, 0.16 * k, sec, 'sawtooth'); tone(140, 1500, 0.05 * k, sec); for (let i = 0; i < sec * 16; i++) later((i / 16) * 1000, () => burst(2200 + 2600 * R(), 5, 0.03 + 0.05 * (i / (sec * 16)), 0.002, 0.04)); }
export function laser(sec = 1, pitch = 1) { if (!ctx) return; tone(1500 * pitch, 260 * pitch, 0.24, 0.16, 'sawtooth'); tone(178 * pitch, 160 * pitch, 0.2, sec, 'sawtooth'); tone(181.5 * pitch, 164 * pitch, 0.16, sec, 'square'); burst(3400 * pitch, 1.2, 0.2, 0.004, sec); for (let i = 0; i < sec * 22; i++) later(i * 45 + R() * 20, () => burst(1500 + 4200 * R(), 4, 0.12 * R(), 0.001, 0.03)); }
export const ping = () => { if (ctx) { ring(1320, 0.12, 0.9); burst(5200, 3, 0.14, 0.001, 0.05); } };
export const warp = () => { if (ctx) { tone(1400, 50, 0.3, 0.42); tone(60, 900, 0.12, 0.3, 'triangle'); burst(1200, 0.7, 0.3, 0.02, 0.4); } };
export const breath = (sec = 1) => { if (ctx) { burst(520, 0.9, 0.3, sec * 0.7, sec * 0.4); burst(1500, 0.8, 0.12, sec * 0.8, sec * 0.3); } };
export const scream = (sec = 1, k = 1) => { if (ctx) { voice(620, 1480, 1180, sec, 0.34 * k, 2300); later(40, () => voice(655, 1560, 1230, sec * 0.95, 0.2 * k, 3100)); burst(3600, 1.2, 0.12 * k, 0.1, sec); } };
export const wheels = () => { if (ctx) for (let i = 0; i < 9; i++) later(i * 62, () => { burst(300 + 60 * (i % 2), 2, 0.2, 0.004, 0.07); }); };
export const fuse = () => ctx && burst(6200, 0.8, 0.13, 0.1, 0.8);
// Throats: a buzzing source through two moving resonances.
function voice(f0, f1, f2, sec, level, form) {
  const t = ctx.currentTime, o = ctx.createOscillator(), w = ctx.createOscillator(), wg = ctx.createGain(), b = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; w.frequency.value = 27; wg.gain.value = f0 * 0.09; w.connect(wg).connect(o.frequency);
  o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + sec * 0.3); o.frequency.linearRampToValueAtTime(f2, t + sec); b.type = 'bandpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(form * 0.7, t); b.frequency.linearRampToValueAtTime(form, t + sec * 0.4);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level, t + sec * 0.12); g.gain.setValueAtTime(level, t + sec * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + sec); o.connect(b).connect(g).connect(bus); for (const x of [o, w]) { x.start(t); x.stop(t + sec + 0.02); }
}
export const caw = () => { if (ctx) { const k = 0.9 + 0.2 * Math.random(); voice(430 * k, 560 * k, 400 * k, 0.24, 0.2, 1500); burst(1700, 1.6, 0.16, 0.02, 0.22); } };
export const flap = (k = 1) => ctx && burst(420, 0.8, 0.16 * k, 0.03, 0.11);
export const claws = (k = 1) => { if (ctx) { burst(2100, 2, 0.07 * k, 0.001, 0.05); tone(120, 60, 0.12 * k, 0.12); } };
export const gulp = () => { if (ctx) { tone(210, 90, 0.25, 0.16); later(90, () => burst(380, 3, 0.2, 0.01, 0.12)); } };
export const peck = () => { if (ctx) { burst(2900, 3, 0.16, 0.001, 0.05); burst(620, 3, 0.16, 0.004, 0.09); } };
export const trumpet = () => { if (ctx) { voice(420, 860, 520, 0.75, 0.3, 1500); later(60, () => voice(630, 1290, 760, 0.65, 0.12, 2400)); } };
export const roar = (k = 1) => { if (ctx) { voice(70, 105, 55, 0.9 * k, 0.55, 420); burst(320, 0.7, 0.3, 0.15, 0.7 * k); } };
