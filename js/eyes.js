// The living eyes of the red set: wet eyeballs with lids of their own. They follow what happens on the board, dart about, blink, and now and then all look at you.
import * as THREE from 'three';
import { NOISE, noiseTexture } from './noise.js';
import { TYPES, buildJoints, setPose } from './rig.js';

const live = new Set(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + (b - a) * Math.random();
const balls = new Map(), caps = new Map();
function ballGeo(r) { // the clear front bulges out a little
  if (!balls.has(r)) { const g = new THREE.SphereGeometry(r, 48, 36), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / r, k = 1 + 0.075 * clamp((z - 0.8) / 0.2) ** 1.5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); balls.set(r, g); } return balls.get(r);
}
function lidGeo(r) { // half a shell with folds and a thick wet edge; the pole points up
  if (caps.has(r)) return caps.get(r); const U = 48, V = 18, pos = [], own = [], ao = [], idx = [];
  const prof = []; for (let j = 0; j <= V; j++) { const t = (j / V) * Math.PI * 0.5; prof.push([t, 1.075 + 0.02 * Math.sin(j * 1.5) * Math.sin(t) ** 2 + 0.05 * clamp((j - V + 3) / 3), 1]); } prof.push([Math.PI * 0.525, 1.1, 0.8], [Math.PI * 0.53, 1.04, 0.5], [Math.PI * 0.5, 1.012, 0.25], [Math.PI * 0.4, 1.01, 0.1]);
  for (const [t, k, a] of prof) for (let i = 0; i <= U; i++) { const f = (i / U) * Math.PI * 2, w = 1 + 0.006 * Math.sin(f * 9 + t * 7) * Math.sin(t); const x = Math.sin(t) * Math.sin(f) * r * k * w, y = Math.cos(t) * r * k * w, z = Math.sin(t) * Math.cos(f) * r * k * w; pos.push(x, y, z); own.push(x, y, z); ao.push(255 * a, 0, 0, 0); }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + U + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(), n = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 3)); g.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(ao), 4, true)); g.setAttribute('paint', new THREE.BufferAttribute(new Uint16Array(n).fill(8 + 32 * 4), 1)); g.setIndex(idx); g.computeVertexNormals(); caps.set(r, g); return g;
}
function eyeMaterial(color, slit) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0xffffff }), own = { uPupil: { value: 0.3 }, uGlow: { value: 0 }, uRage: { value: 0.4 }, uSeed: { value: Math.random() * 40 } }; m.userData.eye = own;
  m.customProgramCacheKey = () => 'eye' + slit + color; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, { tNoise: noiseTexture }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP; uniform float uPupil,uGlow,uRage,uSeed; vec3 eyeLight;
      ${NOISE}
      float vein(vec3 p,float f,float w){ p+=.09*(vec3(vn(p*9.),vn(p*9.+7.),vn(p*9.+13.))-.5); return smoothstep(w,.0,abs(vn(p*f+uSeed)-.5)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 p=normalize(vP); float th=acos(clamp(p.z,-1.,1.)), an=atan(p.y,p.x); const float I=.60; float x=th/I;
        // the white: old, yellow and shot with blood that runs towards the iris
        vec3 c=mix(vec3(.86,.78,.66),vec3(.72,.50,.36),smoothstep(.9,2.3,x)); float v=vein(p,7.,.045)+.8*vein(p+3.,15.,.05)*smoothstep(.35,.6,vn(p*5.+uSeed)); c=mix(c,vec3(.50,.015,.01),clamp(v*(.35+uRage)*smoothstep(1.0,1.5,x),0.,1.)); c=mix(c,vec3(.55,.06,.04),.35*uRage*smoothstep(1.35,1.02,x)); eyeLight=vec3(0.);
        if(x<1.){ // the iris: threads that run to the pupil, a dark rim and a ring of fire
          vec2 d=vec2(cos(an),sin(an)); float f=vn(vec3(d*11.,x*2.2)+uSeed)*.55+vn(vec3(d*27.,x*3.)+uSeed)*.45, open=uPupil*(1.+.05*vn(vec3(d*6.,uSeed)));
          vec3 deep=${color === 'w' ? 'vec3(.42,.012,.006)' : 'vec3(.50,.10,.004)'}, hot=${color === 'w' ? 'vec3(1.,.20,.03)' : 'vec3(1.,.62,.08)'}; float ring=smoothstep(.30,.0,abs(x-open-.16));
          vec3 iris=mix(deep,hot,clamp(f*1.15-.25+.55*ring,0.,1.)); iris*=mix(.35,1.,smoothstep(.15,.65,f)); iris*=1.-.85*smoothstep(.80,.99,x);
          float px=${slit ? 'length(vec2(p.x*(1.9+3.2*(1.-uPupil)),p.y*.62))/sin(I)' : 'x'}; float hole=smoothstep(open+.035,open-.015,px); iris=mix(iris,vec3(.002),hole);
          float edge=smoothstep(1.,.93,x); c=mix(c,iris,edge); eyeLight=iris*(1.-hole)*(.10+uGlow*2.4)*edge+hot*hole*uGlow*uGlow*1.6; }
        diffuseColor.rgb=c;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=eyeLight;');
  }; return m;
}
// An eye: the ball turns, two lids of stone slide over it.
export function makeEye(r, stone, color, slit = false) {
  const g = new THREE.Group(), mat = eyeMaterial(color, slit), ball = new THREE.Mesh(ballGeo(r), mat), up = new THREE.Mesh(lidGeo(r), stone), low = new THREE.Mesh(lidGeo(r), stone); for (const m of [ball, up, low]) { m.castShadow = m !== ball; m.receiveShadow = true; g.add(m); }
  const e = { g, r, ball, up, low, u: mat.userData.eye, x: 0, y: 0, tx: 0, ty: 0, wide: 0.55, lid: 0.55, shut: 0, blink: rnd(1, 6), dart: 0, pupil: 0.3, goal: null, fear: 0, glow: 0, seed: Math.random() * 10, bored: Math.random(), tilt: 0, lean: 0 }; for (const m of [up, low]) m.rotation.order = 'ZXY'; g.userData.eye = e; live.add(e); return e;
}
const tense = (e) => e.fear > 0 || e.glow > 0.5;
const lids = (e) => { const c = e.shut, o = e.lid; e.up.rotation.x = -0.1 - 0.62 * o + (0.32 + 0.62 * o) * c + 0.22 * e.y * (1 - c) * -1; e.low.rotation.x = Math.PI + 0.12 + 0.5 * o - (0.2 + 0.5 * o) * c - 0.1 * e.y * (1 - c); e.up.rotation.z = e.tilt; e.low.rotation.z = e.tilt * 0.4; };
// Puts a living eye into a statue, just where its body has it.
export function giveEye(mesh) {
  const type = mesh.userData.design, E = TYPES[type]?.eye; if (!E) return; const { root, all } = buildJoints(type); setPose(all, type, 'rest'); root.position.y = TYPES[type].base[1]; root.updateMatrixWorld(true);
  const e = makeEye(E.r, mesh.material, mesh.userData.color, E.slit); all.eye.matrixWorld.decompose(e.g.position, e.g.quaternion, e.g.scale); e.piece = mesh; mesh.add(e.g); mesh.userData.eye = e;
}
export const lookAt = (e, p, sec = 0) => { e.goal = p; e.hold = sec; };

let mood = 'watch', left = 3, spot = new THREE.Vector3(), all = 0;
const p = new THREE.Vector3();
// world: { camera, pointer: a place on the board or null, busy: the place where something moves or null }
export function stir(dt, time, { camera, pointer, busy, calm }) {
  if (!live.size) return false; left -= dt; if (left <= 0) { const k = Math.random(); mood = calm ? 'watch' : k < 0.24 ? 'you' : k < 0.5 ? 'wander' : 'watch'; left = mood === 'you' ? rnd(1.8, 3.6) : rnd(3, 8); spot.set(rnd(-4, 4), rnd(0, 1.2), rnd(-4, 4)); }
  let n = 0; for (const e of live) {
    let o = e.g, on = true; while (o.parent) { on &&= o.visible; o = o.parent; } if (!o.isScene) { if ((e.lost = (e.lost || 0) + dt) > 20) live.delete(e); continue; } e.lost = 0; if (!on) continue; n++; if (e.dead) { e.lid += (0.75 - e.lid) * 0.1; e.shut = 0; e.u.uGlow.value = 0; e.u.uPupil.value = 0.5; e.u.uRage.value = 1; lids(e); continue; }
    const T = e.goal ? (typeof e.goal === 'function' ? e.goal() : e.goal) : busy || (mood === 'you' ? camera.position : mood === 'watch' && pointer ? pointer : null);
    e.dart -= calm ? 0 : dt; if (e.dart <= 0) { e.dart = T ? rnd(0.12, 0.9) : rnd(0.35, 2.6); e.jx = rnd(-1, 1) * (T ? 0.035 : 0.55); e.jy = rnd(-1, 1) * (T ? 0.03 : 0.32); if (!T && Math.random() < 0.3) e.jx = e.jy = 0; if (Math.random() < 0.4) e.lean = calm || Math.random() < 0.5 ? 0 : rnd(-0.3, 0.3); /* a crooked lid: doubt, scorn */ }
    e.tilt += ((tense(e) ? 0.1 * Math.sin(time * 47) : e.lean) - e.tilt) * (1 - Math.exp(-dt * 6));
    if (T) { p.copy(T); e.g.worldToLocal(p); const L = Math.hypot(p.x, p.z) || 1; e.tx = clamp(Math.atan2(p.x, Math.max(0.05, p.z)), -0.78, 0.78); e.ty = clamp(Math.atan2(p.y, L), -0.75, e.goal ? 0.72 : 0.5); if (p.z < 0) e.tx = 0.78 * Math.sign(p.x || 1); } else { e.tx = 0; e.ty = -0.12; }
    const tx = e.tx + (e.jx || 0), ty = e.ty + (e.jy || 0), k = 1 - Math.exp(-dt * (busy || e.goal ? 26 : 34)); e.x += (tx - e.x) * k; e.y += (ty - e.y) * k; const f = e.fear, tr = calm ? 0 : 0.004 + 0.03 * f;
    e.ball.rotation.set(-e.y + tr * Math.sin(time * 61 + e.seed), e.x + tr * Math.sin(time * 53 + e.seed * 3), 0, 'YXZ');
    e.blink -= dt; if (e.blink <= 0) { e.blink = f ? rnd(0.5, 1.5) : mood === 'you' ? rnd(4, 9) : rnd(1.6, 8); e.b = 0; if (Math.random() < 0.2) e.blink = 0.28; } if (e.b !== undefined) { e.b += dt / 0.2; e.shut = Math.sin(Math.PI * clamp(e.b)) ** 0.7; if (e.b >= 1) { e.b = undefined; e.shut = 0; } } if (e.close !== undefined) { e.shown = (e.shown ?? 0) + (e.close - (e.shown ?? 0)) * (1 - Math.exp(-dt * 14)); e.shut = Math.max(e.shut, e.shown); if (!e.close && e.shown < 0.02) { e.close = undefined; e.shown = 0; e.shut = 0; } }
    const want = clamp((e.goal ? e.wide : mood === 'you' && !busy ? 0.95 : busy ? 0.8 : 0.42 + 0.14 * Math.sin(time * 0.6 + e.seed)) + f, 0, 1.25); e.lid += (want - e.lid) * (1 - Math.exp(-dt * 7)); lids(e);
    const pw = clamp((mood === 'you' && !e.goal ? 0.14 : busy ? 0.22 : 0.34 + 0.05 * Math.sin(time * 1.7 + e.seed)) - 0.2 * f, 0.07, 0.6); e.pupil += ((e.squeeze ?? pw) - e.pupil) * (1 - Math.exp(-dt * 5)); e.u.uPupil.value = e.pupil; e.u.uGlow.value = e.glow; e.u.uRage.value = clamp(0.35 + e.glow + 0.5 * f, 0, 1);
  } all = n; return n > 0;
}
export const eyesOpen = () => all;
