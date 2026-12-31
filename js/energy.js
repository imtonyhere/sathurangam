// Living light: tendrils that coil and flicker, and forked lightning. Each one is a ribbon that always faces the camera, white hot in the middle and coloured at the edge.
import * as THREE from 'three';
import { NOISE, noiseTexture } from './noise.js';

export const HUE = { gold: [3.0, 1.35, 0.28], green: [0.16, 2.3, 1.15], red: [3.2, 0.2, 0.06], blue: [0.55, 1.35, 3.4], soul: [0.35, 1.9, 1.7], blood: [2.2, 0.05, 0.03] };
export const hueOf = (h) => (h ? HUE.gold : HUE.green);
const make = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, uniforms: { t: { value: 0 }, hue: { value: new THREE.Color() }, wide: { value: 0.1 }, power: { value: 1 }, seed: { value: 0 }, tNoise: noiseTexture },
  vertexShader: `attribute vec3 dir; attribute vec2 at; uniform float wide; varying vec2 q;
    void main(){ q=at; vec4 p=modelViewMatrix*vec4(position,1.); vec3 d=(modelViewMatrix*vec4(dir,0.)).xyz; vec3 n=cross(d,-p.xyz); float l=length(n); n=l>1e-6?n/l:vec3(1.,0.,0.); p.xyz+=n*at.y*wide; gl_Position=projectionMatrix*p; }`,
  fragmentShader: `varying vec2 q; uniform float t,power,seed; uniform vec3 hue; ${NOISE}
    void main(){ float a=abs(q.y), n=vn(vec3(q.x*2.6-t*2.4,seed*7.,t*1.7)), m=vn(vec3(q.x*8.-t*7.,q.y*1.4+seed*3.,t*2.3));
      float ends=smoothstep(0.,.05,q.x)*smoothstep(1.,.90,q.x), thin=.55+.9*n;
      float core=exp(-a*a*150./(thin*thin)), skin=exp(-a*a*17./thin)*(.35+1.1*m), veil=exp(-a*a*4.5)*(.05+.22*n*m)*(1.-a);
      float k=ends*power; gl_FragColor=vec4((mix(vec3(1.,.95,.88),hue,.22)*core*1.5*(.5+.8*n)+hue*(skin*.72+veil))*k,min(.85,(core+skin*.8+veil)*k)); } // it covers a little of what is behind it, so that it keeps its colour in bright sun` });
export const sample = () => { const s = blank(2); s.frustumCulled = false; return s; }; // for preparing the program before the first fight
function blank(n) {
  const g = new THREE.BufferGeometry(), N = (n + 1) * 2, at = new Float32Array(N * 2), ix = [];
  for (let i = 0; i <= n; i++) { at.set([i / n, -1, i / n, 1], i * 4); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  for (const k of ['position', 'dir']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('at', new THREE.BufferAttribute(at, 2)); g.setIndex(ix); return new THREE.Mesh(g, make());
}
// One tendril. set(f, wide, power): f(u, out) says where it runs, u from 0 to 1.
export function strand(T, hue, n = 36) {
  if (T.s.skipped) return { set() {}, off() {} };
  const m = blank(n), P = m.geometry.attributes.position, D = m.geometry.attributes.dir, pts = Array.from({ length: n + 1 }, () => new THREE.Vector3()), d = new THREE.Vector3(); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; m.material.uniforms.hue.value.setRGB(...hue); m.material.uniforms.seed.value = Math.random() * 9; T.v.group.parent.add(m); T.s.junk.add(m); T.s.ends.push(() => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); });
  return { m, off() { m.visible = false; },
    set(f, wide, power = 1) { m.visible = power > 0.003 && wide > 0.0005 && !T.s.skipped; if (!m.visible) return; const U = m.material.uniforms; U.t.value = T.s.t; U.wide.value = wide; U.power.value = power;
      for (let i = 0; i <= n; i++) f(i / n, pts[i]);
      for (let i = 0; i <= n; i++) { const p = pts[i]; d.subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]); if (d.lengthSq() > 1e-12) d.normalize(); else d.set(0, 1, 0); for (const j of [i * 2, i * 2 + 1]) { P.setXYZ(j, p.x, p.y, p.z); D.setXYZ(j, d.x, d.y, d.z); } } P.needsUpdate = D.needsUpdate = true; } };
}
const wave = (u, t, k) => Math.sin(u * 7 - t * 9 + k * 2.1) * 0.7 + Math.sin(u * 17 - t * 15 + k * 4.7) * 0.3;
// Tendrils that leave one place, sway through the air and end in another.
export function stream(T, hue, many = 3, wide = 0.05) {
  const S = Array.from({ length: many }, () => strand(T, hue)), w = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3();
  return { off() { S.forEach((o) => o.off()); }, set(p, q, power = 1, sway = 0.07, from = 0, to = 1) { w.subVectors(q, p); x.crossVectors(w, T.UP); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); y.crossVectors(x, w).normalize(); const t = T.s.t;
    S.forEach((o, i) => o.set((u, out) => { const e = from + (to - from) * u, b = Math.sin(Math.PI * e) * sway; out.lerpVectors(p, q, e).addScaledVector(x, b * wave(e, t, i)).addScaledVector(y, b * wave(e, t * 0.83, i + 5)); }, wide * (i ? 0.7 : 1), power * (i ? 0.75 : 1))); } };
}
// Tendrils that fly from a wand to a body and wind themselves round it.
export function coil(T, hue, from, { r = 0.27, tall = 0.95, many = 3, wide = 0.055 } = {}) {
  const S = Array.from({ length: many }, () => strand(T, hue, 56)), g = new THREE.Vector3();
  return { off() { S.forEach((o) => o.off()); }, set(power, grip = 1) { const t = T.s.t, c = T.mid(), p = from ? from() : null, R = r * (1.25 - 0.25 * grip); S.forEach((o, i) => o.set((u, out) => {
    const e = from ? Math.max(0, (u - 0.32) / 0.68) : u, an = i * 2.094 + t * 3.4 + e * 5.2, rr = R * (1 + 0.14 * wave(e * 1.5, t, i)) * (1 - 0.25 * e); g.set(c.x + Math.cos(an) * rr, c.y + tall * (0.42 - 0.95 * e) + 0.03 * wave(e, t, i + 3), c.z + Math.sin(an) * rr); if (!p || u >= 0.32) { out.copy(g); return; }
    const k = u / 0.32, s = k * k * (3 - 2 * k); out.lerpVectors(p, g, s); const b = Math.sin(Math.PI * k) * 0.09; out.x += b * wave(k, t, i); out.y += b * wave(k, t, i + 4) + 0.1 * Math.sin(Math.PI * k); out.z += b * wave(k, t, i + 8); }, wide * (0.75 + 0.25 * grip), power * (0.7 + 0.3 * Math.sin(t * 23 + i * 2) ** 2))); } };
}
// Forked lightning. It finds a new way some twenty times a second, like the real thing.
export function lightning(T, hue = HUE.blue, forks = 4) {
  const N = 40, main = strand(T, hue, N), F = Array.from({ length: forks }, () => ({ o: strand(T, hue, 14), at: 0, to: new THREE.Vector3(), j: [] })), way = [], x = new THREE.Vector3(), y = new THREE.Vector3(), w = new THREE.Vector3(); let last = -1;
  const jag = (n, rough) => { const a = new Float32Array(n + 1); for (let step = n, k = rough; step > 1; step = Math.ceil(step / 2), k *= 0.55) for (let i = 0; i < n; i += step) { const m = i + (step >> 1); if (m < n) { const s = (Math.random() - 0.5) * 2 * k; for (let j = i; j <= Math.min(n, i + step); j++) a[j] += s * (1 - Math.abs(j - m) / (step / 2 + 0.01)); } } a[0] = a[n] = 0; return a; };
  let ax = jag(N, 0.3), ay = jag(N, 0.3);
  return { off() { main.off(); F.forEach((f) => f.o.off()); }, set(p, q, w0, power = 1) {
    w.subVectors(q, p); const L = w.length(); x.set(w.z, 0, -w.x); if (x.lengthSq() < 1e-3) x.set(1, 0, 0); x.normalize(); y.crossVectors(x, w).normalize();
    if (T.s.t - last > 0.045) { last = T.s.t; const k = Math.min(0.42, 0.07 * L); ax = jag(N, k); ay = jag(N, k); F.forEach((f, i) => { f.at = 0.35 + 0.6 * ((i + Math.random()) / forks); f.to.set(Math.random() - 0.5, 0, Math.random() - 0.5).normalize().multiplyScalar(0.25 + 0.5 * Math.random()).addScaledVector(w, (0.1 + 0.12 * Math.random()) * Math.min(1, 3 / L)); f.j = jag(14, 0.09); }); }
    const spot = (u, out) => { const i = Math.round(u * N); return out.lerpVectors(p, q, u).addScaledVector(x, ax[i]).addScaledVector(y, ay[i]); }; main.set(spot, w0 * 7, power * (0.75 + 0.5 * Math.random()));
    F.forEach((f) => { const b = spot(Math.round(f.at * N) / N, way[0] ||= new THREE.Vector3()).clone(); f.o.set((u, out) => { const i = Math.round(u * 14); out.copy(b).addScaledVector(f.to, u).addScaledVector(x, f.j[i]).addScaledVector(y, f.j[14 - i] * 0.6); }, w0 * 3.6, power * 0.6 * Math.random()); }); } };
}
