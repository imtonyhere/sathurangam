// Loads the sculpted warriors and gives them wet marble, chain mail, metal and blood.
import * as THREE from 'three';
import { NOISE, noiseTexture } from './noise.js';
import { BLOCK } from './stone.js';
import { DROPS } from './pieces.js';
import { TYPES, SETS, buildJoints, setPose, setBind, skinName, slots, slotMatrix, FOLLOW, settle, settled, tailed, isBeast } from './rig.js';

// What each set is made of: material of the sculpture -> finish. 0 cloth, 1 mail, 2 plate, 3 metal, 4 skin, 5 hair, 6 emblem, 7 leather, 8-10 eye, 11 stone below, 12 trim, 13 fur
const all = (n, more) => ({ ...Object.fromEntries(Array.from({ length: 14 }, (_, i) => [i, n])), ...more });
const FINISH = {
  6: { 0: 1, 1: 15, 2: 15, 3: 15, 4: 3, 5: 16, 6: 2, 7: 5, 8: 9, 9: 10, 10: 11, 11: 12, 12: 17, 13: 16 }, r1: { 6: 2, 12: 17, 3: 15 }, r2: { 6: 2, 7: 5, 12: 17, 3: 15, 13: 16 }, r3: { 6: 11, 7: 5, 3: 15 }, r6: { ...all(1), 3: 17, 7: 11, 11: 12 }, r8: all(6, { 11: 13, 12: 17 }), 7: all(19), 8: all(6, { 11: 13, 12: 17 }), 9: all(4), a: all(14), b: all(7), c: all(8, { 1: 17, 2: 17, 3: 17, 8: 9, 9: 10, 10: 11 }),
};
// A sculpture in the finish of a set. Triangles between two finishes get points of their own, so colours end in a clean line.
const worn = new WeakMap();
const PLAIN = {};
export function wear(shapes, name, design) {
  const g = shapes[name], f = FINISH[design.slice(0, 2)] || FINISH[design[1]] || PLAIN; if (!g || !g.userData.mat) return g;
  let own = worn.get(g); if (!own) worn.set(g, (own = {})); const key = f === PLAIN ? 0 : FINISH[design.slice(0, 2)] ? design.slice(0, 2) : design[1]; if (own[key]) return own[key];
  const mat = g.userData.mat, n = mat.length, idx = g.index.array, smoothed = 'bc'.includes(design[1]), paint = (m0) => { const m = smoothed && m0 === 0 ? 4 : m0; return (f[m0] ?? 0) + 32 * (m & 7) + 256 * (m >> 3); } /* glaze and lacquer have no weave */, extra = [], tint = [], out = new Uint32Array(idx), seen = new Map(); let mixed = false;
  for (let i = 0; i < idx.length; i += 3) {
    const a = mat[idx[i]], b = mat[idx[i + 1]], c = mat[idx[i + 2]]; if (a === b && b === c) continue;
    mixed = true; const p = b === c ? b : a; for (let k = 0; k < 3; k++) { const v = idx[i + k]; if (mat[v] === p) continue; const id = v * 32 + p; if (!seen.has(id)) { seen.set(id, n + extra.length); extra.push(v); tint.push(p); } out[i + k] = seen.get(id); }
  }
  const r = new THREE.BufferGeometry(), N = n + extra.length, P = new Uint16Array(N); for (let i = 0; i < n; i++) P[i] = paint(mat[i]); tint.forEach((m, i) => { P[n + i] = paint(m); });
  for (const k of ['position', 'normal', 'aux', 'own', 'skinIndex', 'skinWeight']) { const q = g.attributes[k]; if (!q) continue; if (!mixed) { r.setAttribute(k, q); continue; } const s = q.itemSize, d = new q.array.constructor(N * s); d.set(q.array); extra.forEach((v, i) => d.set(q.array.subarray(v * s, v * s + s), (n + i) * s)); r.setAttribute(k, new THREE.BufferAttribute(d, s, q.normalized)); }
  r.setAttribute('paint', new THREE.BufferAttribute(P, 1)); r.setIndex(mixed ? new THREE.BufferAttribute(out, 1) : g.index); r.boundingBox = g.boundingBox; r.boundingSphere = g.boundingSphere; r.userData = g.userData; return (own[key] = r);
}
// ---- The statue ----
// It is its own body in the resting pose, joined into one mesh: whoever wakes looks exactly the same as before.
const HIDDEN = /^clay/, HELD = new Set(['wpn', 'wpnL', 'gun']);
const hidden = (type, joint, part) => HIDDEN.test(part) || ('bc'.includes(type[1]) && HELD.has(joint));
export const lowest = (shapes, type) => { settle(type, 0); return carve(shapes, type, 'feet'); };
export const softSlots = (type, joint, g) => (g.attributes.skinIndex ? slots(type, joint) : []);
function carve(shapes, type, far) {
  if (!settled(type)) { settle(type, 0); if (!tailed(type) && !(type[0] === 'r' && !isBeast(type))) { let lo = 9; const g = carve(shapes, type, 'feet'); lo = g; settle(type, Math.max(-0.06, Math.min(0.09, (lo - TYPES[type].base[1] + 0.004) / TYPES[type].scale))); } }
  const feet = far === 'feet';
  const { root, all } = buildJoints(type), t = TYPES[type], m = new THREE.Matrix4(), v = new THREE.Vector3(), bits = [], tail = far ? '~far' : '';
  setPose(all, type, 'rest'); root.position.y = t.base[1]; root.updateMatrixWorld(true);
  const bound = buildJoints(type); bound.root.scale.setScalar(1); setBind(bound.all, type); bound.root.updateMatrixWorld(true);
  for (const [joint, [, , , , part]] of Object.entries(t.joints)) if (part && !hidden(type, joint, part) && !(feet && (HELD.has(joint) || /cape|shield|tail|^t\d|armR|armL|hand|gun/.test(joint) && !isBeast(type) || /^wing|tail|goat/.test(joint)))) {
    const g = wear(shapes, skinName(type, joint) + tail, type); if (!g) throw new Error(`missing sculpture: ${skinName(type, joint) + tail}`);
    const M = [m.identity().clone()]; for (const s of softSlots(type, joint, g)) M.push(slotMatrix(new THREE.Matrix4(), all, type, s, 0.5), slotMatrix(new THREE.Matrix4(), all, type, s, 1)); M.forEach((q) => q.premultiply(all[joint].matrixWorld)); bits.push({ g, M, B: bound.all[joint].matrixWorld });
  }
  const base = shapes[type.slice(0, 2) + '-base' + tail] ? type.slice(0, 2) + '-base' : type[0] + '-base'; if (!feet) bits.push({ g: wear(shapes, base + tail, type), M: [new THREE.Matrix4()], B: m.clone().makeTranslation(0, -2, 0), base: true });
  if (feet) { let lo = 9; for (const { g, M } of bits) { const P = g.attributes.position.array, I = g.attributes.skinIndex?.array, W = g.attributes.skinWeight?.array; for (let i = 0; i < P.length / 3; i++) { let y = 0; for (let q = 0; q < (I ? 4 : 1); q++) { const w = I ? W[i * 4 + q] / 255 : 1; if (w) { const E = M[I ? I[i * 4 + q] : 0].elements; y += w * (E[1] * P[i * 3] + E[5] * P[i * 3 + 1] + E[9] * P[i * 3 + 2] + E[13]); } } if (y < lo) lo = y; } } return lo; }
  let n = 0, ni = 0; for (const { g } of bits) { n += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), aux = new Uint8Array(n * 4), paint = new Uint16Array(n), own = new Float32Array(n * 3), idx = new Uint32Array(ni); let at = 0, ai = 0;
  for (const { g, M, B } of bits) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.attributes.skinIndex?.array, W = g.attributes.skinWeight?.array, c = g.attributes.position.count, e = new Float32Array(16), b = B.elements; let k = 1 / Math.cbrt(M[0].determinant());
    for (let i = 0; i < c; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let E = M[0].elements;
      if (I && W[i * 4] < 255) { e.fill(0); for (let q = 0; q < 4; q++) { const w = W[i * 4 + q] / 255; if (!w) continue; const S = M[I[i * 4 + q]].elements; for (let j = 0; j < 16; j++) e[j] += S[j] * w; } E = e; }
      const o = at + i; pos[o * 3] = E[0] * x + E[4] * y + E[8] * z + E[12]; pos[o * 3 + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; pos[o * 3 + 2] = E[2] * x + E[6] * y + E[10] * z + E[14];
      own[o * 3] = b[0] * x + b[4] * y + b[8] * z + b[12]; own[o * 3 + 1] = b[1] * x + b[5] * y + b[9] * z + b[13]; own[o * 3 + 2] = b[2] * x + b[6] * y + b[10] * z + b[14];
      const a = N[i * 4], f = N[i * 4 + 1], h = N[i * 4 + 2], u = E[0] * a + E[4] * f + E[8] * h, w = E[1] * a + E[5] * f + E[9] * h, r = E[2] * a + E[6] * f + E[10] * h, l = 127 / (Math.hypot(u, w, r) || 1); nor[o * 4] = u * l; nor[o * 4 + 1] = w * l; nor[o * 4 + 2] = r * l;
    }
    aux.set(g.attributes.aux.array, at * 4); paint.set(g.attributes.paint.array, at); const G = g.index.array; for (let i = 0; i < G.length; i++) idx[ai + i] = G[i] + at; at += c; ai += G.length; void k;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(aux, 4, true)); g.setAttribute('paint', new THREE.BufferAttribute(paint, 1)); g.setAttribute('own', new THREE.BufferAttribute(own, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
// Statues are put together the first time somebody asks for them.
function offer(shapes, ids) { for (const id of ids) for (const far of [false, true]) { let g = null; Object.defineProperty(shapes, id + (far ? '-far' : ''), { configurable: true, enumerable: false, get: () => (g ??= carve(shapes, id, far)) }); } }
const got = new Map();
// Fetches one of the new sets, once.
export function loadSet(shapes, id) { if (!SETS.includes(id)) return Promise.resolve(); if (!got.has(id)) { const p = read(shapes, 'set-' + id).then(() => offer(shapes, Object.keys(TYPES).filter((t) => t[1] === id))); p.catch(() => got.delete(id)); got.set(id, p); } return got.get(id); }
export async function loadFigures(sets = [], progress) { const shapes = {}; await read(shapes, 'figures', progress); offer(shapes, Object.keys(TYPES).filter((t) => !SETS.includes(t[1]))); await Promise.all(sets.map((id) => loadSet(shapes, id))); return shapes; }
// Fetches a file, and does not give up at the first fault: a phone loses its connection often. What already came is kept, and the rest is asked for.
// progress(bytes so far, bytes in all or 0).
const QUIET = 20000, TRIES = 5;
async function arrive(url, progress) {
  let parts = [], n = 0, all = 0;
  for (let go = 1; ; go++) try {
    const r = await fetch(url, n ? { headers: { Range: `bytes=${n}-` } } : {}); if (!r.ok) throw new Error(`${url.pathname.split('/').pop()}: answer ${r.status}`);
    if (n && !(r.status === 206 && r.headers.get('Content-Range')?.startsWith(`bytes ${n}-`) && !r.headers.get('Content-Encoding'))) { const whole = r.status === 200; parts = []; n = 0; if (!whole) throw new Error('the rest did not fit'); } // the whole file again
    const packed = r.headers.get('Content-Encoding'), long = packed ? 0 : +r.headers.get('Content-Length') || 0; all = long && n + long;
    if (!r.body) return await r.arrayBuffer();
    for (const from = r.body.getReader(); ;) {
      let late; const { done, value } = await Promise.race([from.read(), new Promise((_, no) => { late = setTimeout(() => { from.cancel().catch(() => {}); no(new Error('the connection went quiet')); }, QUIET); })]).finally(() => clearTimeout(late));
      if (done) break; parts.push(value); n += value.length; progress?.(n, all);
    }
    if (all && n < all) throw new Error('the download broke off');
    const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out.buffer;
  } catch (e) { if (go >= TRIES) throw e; await new Promise((r) => setTimeout(r, 400 * 2 ** go)); }
}
async function read(shapes, file, progress) {
  const [head, bin] = await Promise.all(['json', 'bin'].map(async (e) => { const b = await arrive(new URL(`../models/${file}.${e}`, import.meta.url), e === 'bin' ? progress : null); return e === 'json' ? JSON.parse(new TextDecoder().decode(b)) : b; }));
  for (const [name, h] of Object.entries(head)) {
    const q = new Uint16Array(bin, h.p, h.n * 3), info = new Uint8Array(bin, h.info, h.n * 8), g = new THREE.BufferGeometry();
    const mat = new Uint8Array(h.n), pos = new Float32Array(h.n * 3), nor = new Int8Array(h.n * 4), aux = new Uint8Array(h.n * 4);
    for (let i = 0; i < h.n; i++) {
      for (let a = 0; a < 3; a++) { pos[i * 3 + a] = h.lo[a] + (q[i * 3 + a] / 65535) * (h.hi[a] - h.lo[a]); nor[i * 4 + a] = info[i * 8 + a] - 128; }
      mat[i] = info[i * 8 + 5]; aux[i * 4] = info[i * 8 + 4]; aux[i * 4 + 1] = info[i * 8 + 5] === 1 ? 255 : 0; aux[i * 4 + 2] = info[i * 8 + 5] === 3 ? 255 : 0; aux[i * 4 + 3] = info[i * 8 + 5] === 2 ? 255 : 0;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); const follow = FOLLOW[name.replace('~far', '')]; let own = pos;
    if (h.sk !== undefined) { const sk = new Uint8Array(bin, h.sk, h.n * 8), I = new Uint8Array(h.n * 4), W = new Uint8Array(h.n * 4); for (let i = 0; i < h.n; i++) for (let a = 0; a < 4; a++) { I[i * 4 + a] = sk[i * 8 + a]; W[i * 4 + a] = sk[i * 8 + 4 + a]; } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); }
    else if (follow) { const I = new Uint8Array(h.n * 4), W = new Uint8Array(h.n * 4); for (let i = 0; i < h.n; i++) { let left = 255; follow.w(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).forEach((w, a) => { I[i * 4 + 1 + a] = (w > 0.5 ? 2 : 1) + 2 * a; const b = Math.min(left, Math.round(255 * (w > 0.5 ? w : 2 * w))); W[i * 4 + 1 + a] = b; left -= b; }); W[i * 4] = left; } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); }
    g.setAttribute('own', new THREE.BufferAttribute(own, 3));
    g.setAttribute('aux', new THREE.BufferAttribute(aux, 4, true));
    g.setIndex(new THREE.BufferAttribute(h.s ? new Uint16Array(bin, h.idx, h.i) : new Uint32Array(bin, h.idx, h.i), 1)); g.userData.mat = mat;
    g.computeBoundingSphere(); g.computeBoundingBox();
    shapes[name] = g;
  }
}

export const reliefOn = { value: 1 };
export const inkOn = { value: 0 }; // in the comic every army is printed in its own ink
export const goreOn = { value: 1 }; // 0 when the player wants no blood: cuts then show plain stone
let serial = 0;
// One material per figure: each carries its own blood.
// cut: a body sliced by a sword; the inside of the hollow model is drawn as flesh.
export function warriorMaterial(color, time, blocks, cut) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.05, side: cut ? THREE.DoubleSide : THREE.FrontSide });
  const own = { uSeed: { value: (serial++ % 16) * 3.37 + (color === 'w' ? 0 : 50) }, uBlood: { value: 0 }, uWound: { value: new THREE.Vector4(0, 0, 0, 0) }, uCut: { value: new THREE.Vector4(0, 0, 0, 1) }, uBite: { value: new THREE.Vector4(0, 0, 0, 0) }, uBurn: { value: 0 } };
  m.userData.own = own; m.userData.color = color;
  m.customProgramCacheKey = () => 'warrior-' + color + (cut ? '-cut' : '');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, { uTime: time, tBlock: { value: blocks[color] }, tNoise: noiseTexture, uGore: goreOn, uRelief: reliefOn, uInk: inkOn });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux; attribute vec3 own; attribute float paint; varying float vPaint; varying vec3 vObj,vObjN,vAt,vTex; varying vec4 vAux;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position; vTex=own; vObjN=normal; vAux=aux; vPaint=paint;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vObj,vObjN,vAt,vTex; varying vec4 vAux; varying float vPaint; uniform vec4 uCut,uBite; uniform float uBurn,uInk,uRelief,uGore,uSeed,uTime,uBlood; uniform vec4 uWound; uniform mat3 normalMatrix; uniform sampler3D tBlock;
        ${NOISE}
        ${DROPS}
        // The finishes of the painted, cast and glazed sets: colour, then metal (x), roughness (y)
        void finish(int k,vec3 p,float ao,inout vec3 c,inout float metal,inout float rough1){
          const float W=${color === 'w' ? '1.' : '0.'}; float n=fbm(p*30.,3), low=smoothstep(.2,.9,ao);
          #define PICK(a,b) mix(b,a,W)
          if(k==1){ c=PICK(vec3(.80,.77,.69),vec3(.022,.022,.026))*(.82+.3*n); rough1=.62; c*=mix(.35,1.,low); }
          else if(k==2){ c=PICK(vec3(.56,.012,.016),vec3(.80,.78,.72))*(.85+.25*n); rough1=.5; }
          else if(k==3){ c=mix(vec3(.95,.68,.53),vec3(.92,.50,.38),smoothstep(.5,.8,vn(p*26.)))*(.92+.16*n)*mix(.62,1.,low); rough1=.46; }
          else if(k==4||k==14||k==19||k==6){ // cast metal, dark in the hollows and rubbed bright where hands touch it
            vec3 hi=k==4?PICK(vec3(.80,.80,.78),vec3(.62,.32,.15)):k==14?PICK(vec3(.60,.58,.52),vec3(.33,.21,.11)):k==19?PICK(vec3(.74,.75,.77),vec3(.70,.50,.20)):PICK(vec3(.98,.68,.30),vec3(.55,.24,.12));
            float rub=smoothstep(.35,1.,ao)*(.55+.75*n); c=hi*mix(k==6?.22:.07,1.,rub); metal=1.; rough1=k==6?.2:(k==19?.4:.3)+.22*(1.-rub);
            if((int(vPaint+.5)>>5)==4){ c=mix(c,hi*mix(.45,1.,smoothstep(.1,.6,ao)),.7); metal=.8; rough1=.42; } } // a face must be read under the shadow of its crown: polished matt
          else if(k==5){ c=vec3(.13,.06,.028)*(.6+.8*n); rough1=.5; }
          else if(k==7){ // stoneware glaze: pools dark in the hollows, breaks pale on the edges, fine crackle and specks
            c=PICK(vec3(.66,.54,.42),vec3(.035,.085,.085)); c=mix(c*PICK(vec3(.62,.52,.42),vec3(.45)),c,low); c*=.9+.25*n; float cr=abs(vn(p*34.+3.*vn(p*11.))-.5); c*=1.-.22*smoothstep(.02,.0,cr); c=mix(c,c*.45,smoothstep(.80,.86,vn(p*150.))); rough1=.16; }
          else if(k==8){ // lacquer, worn through to gold leaf and wood
            c=PICK(vec3(.74,.66,.52),vec3(.30,.006,.008))*(.8+.35*n)*mix(.4,1.,low); float w=smoothstep(.66,.70,fbm(vec3(p.x*46.,p.y*15.,p.z*46.)+uSeed,3)+.05*ao); c=mix(c,vec3(.80,.52,.20),w); metal=w*.9; rough1=mix(.12,.34,w); }
          else if(k==9){ c=vec3(.80,.74,.66); c=mix(c,vec3(.6,.10,.07),.55*smoothstep(.035,.0,abs(vn(p*vec3(60.,90.,60.))-.5))*smoothstep(.45,.6,vn(p*22.))); rough1=.06; }
          else if(k==10){ c=mix(vec3(.05,.16,.24),vec3(.20,.42,.50),smoothstep(.3,.7,vn(p*220.))); rough1=.05; }
          else if(k==11){ c=vec3(.004); rough1=.04; }
          else if(k==12){ c=vec3(.27,.265,.25)*(.55+.8*n)*mix(.25,1.,low); rough1=.6; }
          else if(k==13){ float v=fbm(p*vec3(5.,16.,5.)+uSeed,4); c=mix(vec3(.80,.73,.62),PICK(vec3(.62,.34,.18),vec3(.20,.24,.20)),smoothstep(.45,.75,v)); rough1=.12; }
          else if(k==15){ c=vec3(.55,.56,.57)*mix(.14,1.,smoothstep(.3,1.,ao))*(.6+.7*n); metal=1.; rough1=.33; }
          else if(k==16){ c=vec3(.10,.045,.020)*(.55+.9*n)*mix(.3,1.,low); rough1=.5; }
          else if(k==17){ c=vec3(.86,.58,.22)*mix(.25,1.,low); metal=1.; rough1=.25; }
        }
        // The fine work of the sculptor, by material. p is a place on the body as it was carved, q the same place laid flat, w how big a pixel is there.
        float fade(float w,float size){ return smoothstep(size*.55,size*.18,w); }
        float ringsOf(vec2 q){ q*=vec2(105.,120.); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-.5; return smoothstep(.24,.0,abs(length(f*vec2(1.,.9))-.33)); }
        float weave(vec2 q){ q*=1150.; return .5+.5*sin(q.x+q.y)*sin(q.x-q.y); }
        // Leaves on a running stem: engraving on steel, thread on cloth
        float scroll(vec2 q){ q*=16.; float s=.26*sin(q.x*3.14159), stem=smoothstep(.07,.03,abs(q.y-s)); vec2 c=vec2(fract(q.x)-.5,q.y-(mod(floor(q.x),2.)<.5?-.10:.10)); float r=length(c), a=atan(c.y,c.x); return max(stem,max(smoothstep(.05,.02,abs(r-.20-.05*cos(a*5.)))*step(r,.4),smoothstep(.09,.05,r))); }
        float damask(vec2 q){ q*=vec2(13.,10.); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-.5; float a=atan(f.y,f.x), r=length(f); return smoothstep(.03,.0,abs(r-.30-.07*cos(a*4.)))+smoothstep(.12,.08,r*(1.4-.5*cos(a*6.))); }
        float scaly(vec2 q){ q*=vec2(58.,70.); float h=0.; for(int i=0;i<2;i++){ float row=floor(q.y)+float(i); vec2 c=vec2(q.x+.5*mod(row,2.),0.); float x=fract(c.x)-.5, y=q.y-row; float d=length(vec2(x,(y-.55)*.8)); if(d<.62) h=max(h,(1.-d)*(i==1?.7:1.)+.25*smoothstep(.07,.0,abs(x))*step(0.,.4-d)); } return h; }
        int kindOf(){ return int(vPaint+.5)>>5; }
        float relief(vec3 p,vec2 q,float w){
          int k=kindOf(); float c=vn(p*120.+uSeed)*.22+vn(p*47.)*.4, r=c*.8;
          if(k==0) r=c*.35+.35*weave(q)*fade(w,.0055)+.30*damask(q)*fade(w,.03);
          else if(k==1) r=ringsOf(q)*1.6*fade(w,.012);
          else if(k==2) r=c*.22+.8*scroll(q+vec2(0.,.03*sin(p.y*9.)))*fade(w,.03)*smoothstep(.42,.55,vn(p*9.+3.))+.25*vn(p*260.)*fade(w,.008);
          else if(k==3) r=c*.15+.2*vn(vec3(p.x*30.,p.y*400.,p.z*30.))*fade(w,.01);
          else if(k==4) r=.16*vn(p*420.)*fade(w,.006)+.10*vn(p*150.);
          else if(k==5) r=.9*vn(vec3(p.x*330.,p.y*26.,p.z*330.))*fade(w,.01)+.6*vn(vec3(p.x*120.,p.y*14.,p.z*120.));
          else if(k==6) r=c*.3+.7*damask(q*1.3)*fade(w,.024);
          else if(k==7) r=c*.5+.5*vn(p*190.)*fade(w,.012);
          else if(k==12) r=.9*damask(q*1.9)*fade(w,.02);
          else if(k==13) r=1.1*vn(vec3(p.x*240.,p.y*60.,p.z*240.))*fade(w,.012)+.8*vn(p*60.);
          else if(k==14) r=1.5*scaly(q)*fade(w,.03)+c*.2;
          return r; }
        float gore(vec3 p){ // splashes, then runs drawn down by the rain
          float n=fbm(p*17.+uSeed,3), run=fbm(vec3(p.x*46.,p.y*5.+uTime*.05,p.z*46.)+uSeed,2);
          float front=.55+.45*normalize(vObjN).z;
          return (smoothstep(.0,.045,uBlood*.42*(.55+.45*front)+.095-n)+.8*smoothstep(.0,.05,uBlood*.40-run))*step(.001,uBlood); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float edge=dot(vAt,uCut.xyz)+uCut.w; if(uBurn>0.) edge+=.07*(vn(vAt*26.)-.5); if(edge<0.) discard;
        ${cut ? 'float bite=9.; if(uBite.w>0.){ bite=distance(vAt,uBite.xyz)-uBite.w+.11*(vn(vAt*13.)-.5)+.05*(vn(vAt*34.)-.5); if(bite<0.) discard; } // eaten by the crow' : ''}
        float ao=vAux.x, metal=smoothstep(.4,.6,vAux.z);
        vec3 mp=vTex*2.9+uSeed; vec3 stone=texture(tBlock,mp/${BLOCK.toFixed(1)}).rgb; stone*=stone;
        stone*=${color === 'w' ? 'vec3(.86,.81,.72)' : 'vec3(1.35)'};
        stone*=mix(1.,.82,vAux.w)*mix(1.,.62,vAux.y);
        // Years of rain leave dirt in the hollows and bare stone on the edges
        stone*=mix(${color === 'w' ? 'vec3(.30,.25,.18)' : 'vec3(.25,.30,.27)'},vec3(1.),smoothstep(.15,.85,ao));
        vec3 steel=${color === 'w' ? 'vec3(.56,.55,.52)' : 'vec3(.55,.33,.13)'}*(.55+.6*fbm(vTex*30.,3))*mix(.35,1.,ao);
        diffuseColor.rgb=mix(stone,steel,metal); float ownRough=-1.; int coat=int(vPaint+.5)&31; if(coat>0){ metal=0.; finish(coat,vTex,ao,diffuseColor.rgb,metal,ownRough); }
        if(uInk>.5&&(coat<9||coat>11)){ float shade=smoothstep(.02,.5,dot(diffuseColor.rgb,vec3(.3,.55,.15))), bright=max(metal,step(.5,vAux.z));
          vec3 print1=${color === 'w' ? 'mix(vec3(.93,.90,.80),vec3(.38,.80,.95),bright)' : 'mix(vec3(1.05,.05,.09),vec3(.10,.02,.09),bright)'}; diffuseColor.rgb=print1*mix(.55,1.05,shade)*mix(.3,1.,smoothstep(.2,.8,ao)); metal=0.; ownRough=.55; }
        if(ownRough>.4&&metal<.5){ diffuseColor.rgb*=.8; ownRough*=.72; } // everything is soaked
        float bl=clamp(gore(vObj),0.,1.); bl=max(bl,smoothstep(uWound.w,uWound.w*.7,distance(vObj,uWound.xyz))*step(.001,uWound.w)*uGore);
        ${cut ? `bl=max(bl,smoothstep(.09,.0,edge+.07*vn(vObj*40.))*step(.5,length(uCut.xyz))*uGore); bl=max(bl,smoothstep(.05,.0,bite)*uGore);
        bool open=length(uCut.xyz)>.5||uBite.w>0.; bool flesh=!gl_FrontFacing&&open&&uGore>.5; if(flesh){ float n=fbm(vAt*34.,3); diffuseColor.rgb=mix(vec3(.62,.10,.07),vec3(.80,.62,.48),smoothstep(.60,.68,n)); bl=.25+.45*fbm(vAt*17.,2); metal=0.; ao=1.; }` : ''}
        // Thin blood is bright, thick blood nearly black
        diffuseColor.rgb*=exp(-vec3(.9,6.5,7.5)*bl*1.1); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.004,.005),bl*.75);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.55,vAux.y*.6),.27,metal); if(ownRough>=0.) roughnessFactor=ownRough; roughnessFactor=mix(roughnessFactor,.13,bl);')
      .replace('#include <emissivemap_fragment>', 'if(uBurn>0.) totalEmissiveRadiance+=uBurn*(vec3(5.,1.1,.15)*smoothstep(.045,.0,edge)+vec3(1.2,.05,.02)*smoothstep(.16,.0,edge)); // the line of fire that eats a red eye')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal*(1.-bl);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${cut ? 'if(!gl_FrontFacing&&length(uCut.xyz)>.5) normal=normalize((viewMatrix*vec4(-uCut.xyz,0.)).xyz+.35*(vec3(vn(vAt*60.),vn(vAt*60.+9.),vn(vAt*60.+17.))-.5)); else' : ''}
        { vec3 tx=dFdx(vTex), ty=dFdy(vTex); float w=max(length(tx),length(ty)); if(w<.012){ vec3 fn=abs(cross(tx,ty)); int ax=fn.x>fn.y&&fn.x>fn.z?0:fn.y>fn.z?1:2; // lay the place flat on the side it faces
          #define FLAT(v) (ax==0?(v).zy:ax==1?(v).xz:(v).xy)
          float h0=relief(vTex,FLAT(vTex),w); vec2 dH=vec2(relief(vTex+tx,FLAT(vTex+tx),w),relief(vTex+ty,FLAT(vTex+ty),w))-h0; dH*=.0021*uRelief*(1.-metal*.35);
          vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); // heights are measured on the body, slopes on the screen
          vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1); vec3 gr=sign(det)*(dH.x*r1+dH.y*r2); float lim=.75*abs(det)/(length(gr)+1e-12); vec3 nn=abs(det)*normal-gr*min(1.,lim); if(dot(nn,nn)>1e-24) normal=normalize(nn); } }`)
      .replace('#include <opaque_fragment>', 'outgoingLight=min(max(outgoingLight,vec3(0.)),vec3(60.)); // one broken point would spread over the whole reflection\n#include <opaque_fragment>')
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        clearcoatNormal=normalize(mix(clearcoatNormal,normal,.3)); // the film of water is smoother than the carving below it
        { vec3 tx=dFdx(vObj), ty=dFdy(vObj); float wf=smoothstep(.022,.006,max(length(tx),length(ty))); if(wf>0.){ // drops that stand and run
          float h0=drops(vObj); vec2 dH=(vec2(drops(vObj+tx),drops(vObj+ty))-h0)*.005*wf;
          vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,clearcoatNormal), r2=cross(clearcoatNormal,sx); float det=dot(sx,r1); vec3 gr=sign(det)*(dH.x*r1+dH.y*r2); float lim=.9*abs(det)/(length(gr)+1e-12); vec3 nn=abs(det)*clearcoatNormal-gr*min(1.,lim); if(dot(nn,nn)>1e-24) clearcoatNormal=normalize(nn); } }`)
      .replace('#include <aomap_fragment>', '{ float up=smoothstep(.55,.95,inverseTransformDirection(normal,viewMatrix).y); float shut=mix(1.,.3,up); reflectedLight.indirectSpecular*=shut; clearcoatSpecularIndirect*=mix(1.,.6,up); } // the courtyard hides most of the sky\nreflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; clearcoatSpecularIndirect*=ao; reflectedLight.directDiffuse*=mix(.45,1.,ao);');
  };
  return m;
}

// A figure that can move: one mesh per joint, whose edges follow the parts next to it. Made only when a strike needs it.
class Bends extends THREE.Skeleton {
  constructor(all, type, list) { super(Array.from({ length: 1 + list.length * 2 }, () => new THREE.Bone())); this.all = all; this.type = type; this.list = list; this.seen = new Float32Array(list.length * 8).fill(9); this.boneMatrices.fill(0); for (let i = 0; i < this.bones.length; i++) for (const k of [0, 5, 10, 15]) this.boneMatrices[i * 16 + k] = 1; }
  update() {
    if (!this.list) return; let i = 0, moved = !this.boneTexture;
    for (const s of this.list) { const o = this.all[s.j], a = i * 8, q = o.quaternion, p = o.position, n = this.seen, off = o.parent === o.userData.home ? 0 : 1; if (n[a] !== Math.fround(q.x) || n[a + 1] !== Math.fround(q.y) || n[a + 2] !== Math.fround(q.z) || n[a + 3] !== Math.fround(q.w) || n[a + 4] !== Math.fround(p.x) || n[a + 5] !== Math.fround(p.y) || n[a + 6] !== Math.fround(p.z) || n[a + 7] !== off) { n[a] = q.x; n[a + 1] = q.y; n[a + 2] = q.z; n[a + 3] = q.w; n[a + 4] = p.x; n[a + 5] = p.y; n[a + 6] = p.z; n[a + 7] = off; moved = true; slotMatrix(step, this.all, this.type, s, 0.5).toArray(this.boneMatrices, 16 + i * 32); slotMatrix(step, this.all, this.type, s, 1).toArray(this.boneMatrices, 32 + i * 32); } i++; }
    if (moved && this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}
const step = new THREE.Matrix4(), still = new THREE.Matrix4();
const stiff = new WeakMap(); // a part without bends still counts as skin, so that all parts share one program
export function asSkin(g) { if (!g.attributes.skinIndex) { if (!stiff.has(g)) { const n = g.attributes.position.count, c = new THREE.BufferGeometry(), W = new Uint8Array(n * 4); for (let i = 0; i < n; i++) W[i * 4] = 255; for (const [k, a] of Object.entries(g.attributes)) c.setAttribute(k, a); c.setIndex(g.index); c.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(n * 4), 4)); c.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); c.boundingBox = g.boundingBox; c.boundingSphere = g.boundingSphere; c.userData = g.userData; stiff.set(g, c); } g = stiff.get(g); } return g; }
// Cloth hangs on a chain of its own: LINKS pieces below each other, which strike.js lets fall, swing and lie down.
export const LINKS = 6, HEM = 0.64;
export class Cloth extends THREE.Skeleton {
  constructor() { super(Array.from({ length: LINKS + 1 }, () => new THREE.Bone())); this.boneMatrices.fill(0); for (let i = 0; i <= LINKS; i++) for (const k of [0, 5, 10, 15]) this.boneMatrices[i * 16 + k] = 1; this.fresh = true; }
  // at: where link i hangs, rx and rz: how far it is turned back and to the side
  set(i, at, rx, rz) { step.makeRotationFromEuler(turned.set(rx, 0, rz)).multiply(lift.makeTranslation(0, (i * HEM) / LINKS, 0)); const e = step.elements; e[12] += at.x; e[13] += at.y; e[14] += at.z; step.toArray(this.boneMatrices, i * 16); this.fresh = true; }
  copy(o) { for (let i = 0; i < (LINKS + 1) * 16; i++) this.boneMatrices[i] = o.boneMatrices[i]; this.fresh = true; }
  update() { if (this.fresh && this.boneTexture) { this.boneTexture.needsUpdate = true; this.fresh = false; } }
}
const turned = new THREE.Euler(), lift = new THREE.Matrix4(), soft = new WeakMap();
function asCloth(g) {
  if (!soft.has(g)) { const P = g.attributes.position, n = P.count, c = new THREE.BufferGeometry(), I = new Uint8Array(n * 4), W = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const t = Math.min(LINKS, Math.max(0, (-P.getY(i) * LINKS) / HEM)), a = Math.min(LINKS - 1, Math.floor(t)), w = Math.round((t - a) * 255); I[i * 4] = a; I[i * 4 + 1] = a + 1; W[i * 4] = 255 - w; W[i * 4 + 1] = w; } for (const [k, a] of Object.entries(g.attributes)) c.setAttribute(k, a); c.setIndex(g.index); c.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); c.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); if (!g.boundingBox) g.computeBoundingBox(); c.boundingBox = g.boundingBox; c.boundingSphere = g.boundingSphere; c.userData = g.userData; soft.set(g, c); } return soft.get(g);
}
// Every moving part has a small texture of its own on the graphics card. Those that have left the world give theirs back.
const made = new Set();
export function sweep() { for (const m of made) { let top = m; while (top.parent) top = top.parent; if (!top.isScene) { m.skeleton.dispose(); made.delete(m); } } }
export function limbMesh(geometry, material, all, type, joint) {
  const cloth = joint === 'cape' || (joint === 'sign' && all.cape) ? (all.cape.userData.cloth ??= new Cloth()) : null;
  const g = cloth ? asCloth(geometry) : asSkin(geometry), m = new THREE.SkinnedMesh(g, material); m.bindMode = 'detached'; m.bind(cloth || new Bends(all, type, geometry.attributes.skinIndex && joint ? slots(type, joint) : []), still); m.boundingSphere = (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere)).clone(); m.boundingSphere.radius *= cloth ? 2.2 : 1.5; m.boundingBox = g.boundingBox; m.castShadow = m.receiveShadow = true; made.add(m); return m;
}
export function buildFigure(shapes, type, material) {
  const { root, all } = buildJoints(type), group = new THREE.Group(), parts = {};
  for (const [name, [, , , , part]] of Object.entries(TYPES[type].joints)) if (part) { parts[name] = limbMesh(wear(shapes, skinName(type, name), type), material, all, type, name); all[name].add(parts[name]); }
  root.position.y = TYPES[type].base[1];
  const base = new THREE.Mesh(wear(shapes, shapes[type.slice(0, 2) + '-base'] ? type.slice(0, 2) + '-base' : type[0] + '-base', type), material);
  base.castShadow = base.receiveShadow = true;
  group.add(base, root);
  setPose(all, type, 'rest');
  return { type, group, root, all, parts, base, material };
}
