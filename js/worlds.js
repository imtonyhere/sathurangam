// The places the game can be played in. Each has its own sky, light, ground and buildings, made the first time it is chosen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, noiseTexture } from './noise.js';
import { valley } from './pixel.js';

const vec = (...a) => new THREE.Vector3(...a), rnd = (a, b) => a + (b - a) * Math.random(), PI = Math.PI;
// sky: colour at the ground and high up; cloud 0 to 1; sun: colour, strength, place; wet: how strongly the floor mirrors.
export const WORLDS = {
  rain: { sky: { kind: 0, low: [0.05, 0.068, 0.066], a: [0.2, 0.25, 0.27], b: [0.8, 0.88, 0.9], glow: 1 }, fog: [0.05, 0.068, 0.066, 0.03], sun: [0xfff1dc, 3.4, [-7.5, 11, -10.5]], env: 1, rain: 1, wet: 1, sway: 1, yard: 1, green: 1 },
  sun: { sky: { kind: 1, low: [0.62, 0.7, 0.74], a: [0.1, 0.27, 0.62], b: [1, 0.98, 0.95], glow: 1.8 }, fog: [0.62, 0.62, 0.58, 0.008], sun: [0xffdca0, 6.6, [-9.5, 9, 2.5]], env: 0.95, rain: 0, wet: 0.3, sway: 0.7, yard: 1, green: 1, bright: 2.6 },
  storm: { sky: { kind: 0, low: [0.022, 0.028, 0.036], a: [0.035, 0.045, 0.06], b: [0.3, 0.36, 0.44], glow: 0.25 }, fog: [0.022, 0.028, 0.036, 0.042], sun: [0xb9cdf0, 2.7, [-7.5, 11, -10.5]], env: 2.1, rain: 1.9, wet: 1.15, sway: 3.4, yard: 1, green: 1 },
  gallows: { sky: { kind: 2, low: [0.16, 0.12, 0.17], a: [0.09, 0.07, 0.13], b: [0.42, 0.34, 0.4], glow: 1.4, dir: [0.02, 0.3, -1] }, fog: [0.13, 0.1, 0.14, 0.014], sun: [0xffd9b8, 3.8, [-6, 9, -9]], env: 1.1, rain: 0, wet: 0.45, sway: 0.4, out: [0.7, 0.6, 0.66], view: [17, 1.06, 1.7] },
  puppet: { sky: { kind: 3, low: [0.002, 0.002, 0.003], a: [0.002, 0.002, 0.003], b: [0.02, 0.02, 0.024], glow: 0 }, fog: [0.002, 0.002, 0.003, 0.05], sun: [0xfff4e6, 5.2, [-3.5, 13, 1.5]], env: 0, fill: 0.5, rain: 0, wet: 0.7, sway: 0, out: [0.35, 0.35, 0.38], view: [17.4, 1.05, 1.9] },
  blood: { sky: { kind: 3, low: [0.02, 0.014, 0.01], a: [0.03, 0.02, 0.014], b: [0.09, 0.055, 0.03], glow: 0 }, fog: [0.02, 0.014, 0.01, 0.03], sun: [0xffcf96, 4.6, [7.5, 8.5, 5.5]], env: 0, fill: 0.55, rain: 0, wet: 0.35, sway: 0, red: 1, out: [1.05, 0.9, 0.68], bare: 1 },
  comic: { look: 'comic', sky: { kind: 4, low: [0.95, 0.25, 0.3], a: [0.1, 0.06, 0.36], b: [1, 0.55, 0.2], glow: 1 }, fog: [0.3, 0.1, 0.3, 0.006], sun: [0xffe6c4, 3.3, [-7.5, 11, -10.5]], env: 0.5, fill: 0.35, rain: 0, wet: 0.3, sway: 0, out: [0.85, 0.62, 1.7], bare: 1, view: [16.6, 1.0, 1.2] },
  ascii: { look: 'ascii', sky: { kind: 3, low: [0.001, 0.001, 0.002], a: [0.001, 0.001, 0.002], b: [0.004, 0.005, 0.008], glow: 0 }, fog: [0.001, 0.001, 0.002, 0.028], sun: [0xeaf0ff, 4.2, [-10, 8.5, 5.5]], env: 0, fill: 0.4, rain: 0, wet: 1.5, sway: 1, out: [0.05, 0.06, 0.08], bare: 1, water: 1, view: [16, 0.96, 0.8] },
  pixel: { look: 'pixel', sky: { kind: 3, low: [0.02, 0.025, 0.07], a: [0.02, 0.022, 0.07], b: [0.05, 0.06, 0.16], glow: 0 }, fog: [0.02, 0.025, 0.07, 0.012], sun: [0xc4d4ff, 4.4, [-7.5, 11, -10.5]], env: 0.5, fill: 0.85, rain: 0, wet: 0.35, sway: 0, out: [0.3, 0.32, 0.5], bare: 1, view: [16.5, 0.98, 0.9] },
};

export function skyMaterial(u) {
  const w = (u.sky = { uKind: { value: 0 }, uLow: { value: vec() }, uA: { value: vec() }, uB: { value: vec() }, uGlow: { value: 1 }, uDir: { value: vec(-0.42, 0.62, -0.66).normalize() }, uFlash: { value: 0 } });
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: u.time, uSun: u.sun, tNoise: noiseTexture, ...w },
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform float uTime,uSun,uKind,uGlow,uFlash; uniform vec3 uLow,uA,uB,uDir; ${NOISE}
      void main(){ vec3 d=normalize(vD); vec3 col; float s=max(dot(d,uDir),0.);
        if(uKind>3.5){ // a comic city at dusk: flat bands, a huge low sun with rays, floating dots of ink
          float y=d.y+.03*sin(d.x*9.); col=mix(uLow,uB,smoothstep(-.05,.16,y)); col=mix(col,vec3(.85,.12,.55),smoothstep(.14,.34,y)); col=mix(col,uA,smoothstep(.30,.72,y)); col=mix(col,vec3(.03,.35,.62),.5*smoothstep(.55,.75,y)*step(.5,fract(y*9.)));
          vec3 c=normalize(vec3(-.5,.22,-1.)); float r=acos(clamp(dot(d,c),-1.,1.)); vec3 t=normalize(cross(vec3(0.,1.,0.),c)); float a=atan(dot(d,cross(c,t)),dot(d,t)); col=mix(col,vec3(1.,.82,.35),step(.5,fract(a*3.5+uTime*.01))*smoothstep(1.3,.3,r)*.35); col=mix(col,vec3(1.,.93,.62),step(r,.27)); col=mix(col,vec3(.98,.25,.45),step(r,.27)*step(.62,fract((d.y-c.y)*26.))*step(d.y,c.y+.02));
          vec2 g=vec2(atan(d.x,-d.z)*9.,d.y*13.); vec2 id=floor(g); float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5); float dot1=step(length(fract(g)-.5),.42*h*smoothstep(.62,.8,fbm(vec3(id*.21,uTime*.04),3)+.12)); col=mix(col,vec3(.02,.01,.08),dot1*step(.05,d.y)); col*=1.1; }
        else { vec2 p=d.xz/(max(d.y,0.)+.22); float c=fbm(vec3(p*1.1+uTime*(uFlash>-1.?.012:.012),uTime*.008),5);
          if(uKind<.5) col=mix(uA,uB,smoothstep(.30,.72,c));
          else if(uKind<1.5){ col=mix(mix(vec3(.36,.56,.80),uA,smoothstep(.05,.8,d.y)),uB*.95,smoothstep(.52,.74,c)*.85); }
          else if(uKind<2.5) col=mix(uA,uB,smoothstep(.35,.75,c)*.6)+vec3(.55,.42,.40)*exp(-3.5*length(vec2(d.x-uDir.x*.96,(d.y-uDir.y)*1.3)))*step(d.z,0.);
          else col=mix(uA,uB,c*smoothstep(-.1,.8,d.y));
          col+=vec3(1.,.97,.90)*(pow(s,7.)*.60+pow(s,40.)*1.1)*(.45+.8*c)*uSun*uGlow*(uKind>1.5?0.:1.); if(uKind>.5&&uKind<1.5) col+=vec3(1.,.9,.7)*pow(s,900.)*30.;
          col+=vec3(.55,.65,.9)*max(uFlash,0.)*smoothstep(.2,.8,c); }
        gl_FragColor=vec4(mix(uLow,col,smoothstep(uKind>3.5?-.4:.02,uKind>3.5?-.05:.42,d.y)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Pictures painted in code, used on wood, metal and walls.
function paint(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const wood = (base, dark, wear = 0) => paint(1024, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { const y = rnd(0, h), a = rnd(2, 9); g.strokeStyle = `rgba(${dark},${rnd(0.05, 0.38)})`; g.lineWidth = rnd(0.5, 2.6); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + a * Math.sin(x * 0.006 + i) + rnd(-0.6, 0.6)); g.stroke(); }
  for (let i = 0; i < 9; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(5, 15); for (let k = r; k > 0; k -= 2) { g.strokeStyle = `rgba(${dark},.45)`; g.beginPath(); g.ellipse(x, y, k * 1.9, k, 0, 0, 7); g.stroke(); } }
  for (let i = 0; i < 26; i++) { const y = rnd(0, h), x = rnd(0, w); g.strokeStyle = 'rgba(10,5,2,.8)'; g.lineWidth = rnd(0.8, 2.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(60, 300), y + rnd(-4, 4)); g.stroke(); }
  for (let i = 0; i < wear; i++) { g.fillStyle = `rgba(214,196,160,${rnd(0.05, 0.4)})`; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(8, 70), rnd(2, 12), rnd(-0.1, 0.1), 0, 7); g.fill(); }
});
const box = (w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.applyMatrix4(new THREE.Matrix4().compose(vec(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), vec(1, 1, 1))); return g; };
const solid = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
// Rods between two points: ropes and strings.
export function strings(n, material, r) {
  const g = new THREE.CylinderGeometry(r, r, 1, 6, 1); const m = new THREE.InstancedMesh(g, material, n), up = vec(0, 1, 0), d = vec(), q = new THREE.Quaternion(), s = vec(1, 1, 1), p = vec(), M = new THREE.Matrix4(); m.frustumCulled = false; m.castShadow = true;
  m.put = (i, a, b) => { d.subVectors(b, a); s.y = Math.max(1e-4, d.length()); q.setFromUnitVectors(up, d.normalize()); m.setMatrixAt(i, M.compose(p.addVectors(a, b).multiplyScalar(0.5), q, s)); m.instanceMatrix.needsUpdate = true; };
  m.gone = (i) => m.setMatrixAt(i, M.makeScale(0, 0, 0)); return m;
}

// ---- A king on the gallows ----
function gallows(api) {
  const g = new THREE.Group(), t = wood('#4a3322', '18,10,5'), mat = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.5, roughness: 0.85 }), X = 5.7, Z = -5.5, H = 4.9;
  const long = (len, thick, x, y, z, rz, rx = 0) => box(len, thick, thick, x, y, z, 0, rx, rz);
  g.add(solid(mergeGeometries([long(H, 0.3, X, H / 2, Z, PI / 2), long(6.6, 0.27, X - 2.95, H - 0.18, Z, 0), long(1.75, 0.2, X - 0.62, H - 0.82, Z, -PI / 4), box(2.1, 0.26, 0.42, X, 0.13, Z), box(0.42, 0.26, 2.1, X, 0.13, Z), long(1.3, 0.17, X - 0.5, 0.55, Z, PI / 4), long(1.3, 0.17, X + 0.5, 0.55, Z, -PI / 4)]), mat));
  const iron = new THREE.MeshStandardMaterial({ color: 0x2b2624, roughness: 0.55, metalness: 0.8 }); g.add(solid(mergeGeometries([box(0.34, 0.12, 0.34, X, 1.2, Z), box(0.34, 0.12, 0.34, X, H - 0.55, Z), box(0.12, 0.33, 0.33, X - 5.4, H - 0.18, Z)]), iron));
  // The rope is knots on a line; the king swings from it and turns.
  const rope = new THREE.Group(), hemp = new THREE.MeshStandardMaterial({ color: 0x8d7450, roughness: 1 }); rope.position.set(X - 5.4, H - 0.3, Z); g.add(rope);
  const L = 0.85, pts = []; for (let i = 0; i <= 60; i++) pts.push(vec(0.022 * Math.cos(i * 1.05), -(i / 60) * L, 0.022 * Math.sin(i * 1.05))); rope.add(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.026, 6), hemp));
  for (let i = 0; i < 7; i++) { const k = solid(new THREE.TorusGeometry(0.05, 0.026, 8, 18), hemp); k.rotation.x = PI / 2; k.position.y = -L + 0.32 - i * 0.045; rope.add(k); } const loop = solid(new THREE.TorusGeometry(0.15, 0.03, 8, 30), hemp); loop.rotation.x = 1.25; loop.position.y = -L - 0.02; rope.add(loop);
  const hung = new THREE.Group(); hung.position.y = -L; rope.add(hung); let king = null, who = null, t0 = 0, side = 1;
  return { group: g, update(dt) {
    if (api.statue && who !== (who = api.statueOf('k', 'b'))) { hung.clear(); king = api.statue('k', 'b'); if (king) { const body = new THREE.Group(), H1 = (king.geometry.boundingBox?.max.y ?? 1.7) * 1.3; king.scale.setScalar(1.3); king.position.y = -H1 * 0.8; body.rotation.set(0, -0.5, 0.26); body.add(king); hung.add(body); } }
    t0 += dt; const a = api.calm ? 0 : 1; rope.rotation.z = a * (0.085 * Math.sin(t0 * 1.35) + 0.02 * Math.sin(t0 * 2.9)); rope.rotation.x = a * 0.05 * Math.sin(t0 * 1.1 + 1); hung.rotation.y = 0.7 * Math.sin(t0 * 0.33) * a; hung.rotation.z = 0.1 * a * Math.sin(t0 * 1.35 - 0.8); if (a) api.moved();
    const want = api.camera.position.z < -1.5 ? -1 : api.camera.position.z > 1.5 ? 1 : side; if (want !== side) { side = want; g.rotation.y = side < 0 ? PI : 0; api.moved(); } // always at the far side of the board
  } };
}

// ---- Two hands that move the opponent's pieces on strings ----
function puppets(api) {
  const g = new THREE.Group(), skin = new THREE.MeshPhysicalMaterial({ color: 0xb98d74, roughness: 0.62, sheen: 0.4, sheenColor: new THREE.Color(0.5, 0.2, 0.15) }), thread = new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.6, emissive: 0x4a463d });
  skin.onBeforeCompile = (s) => { s.uniforms.tNoise = noiseTexture; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux; varying vec3 vO; varying vec4 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vA=aux;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying vec4 vA; ${NOISE}`).replace('#include <color_fragment>', '#include <color_fragment>\n{ float n=fbm(vO*9.,4); diffuseColor.rgb*=mix(.72,1.18,n); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.24,.18),.28*smoothstep(.5,.75,fbm(vO*4.+3.,3))); diffuseColor.rgb*=mix(vec3(.34,.20,.16),vec3(1.),smoothstep(.1,.9,vA.x)); if(vA.w>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.62,.52),.7); }').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.32,vA.w);'); };
  const lines = strings(10, thread, 0.011), rings = []; g.add(lines); const hands = [], tip = vec(), top = vec(), q = new THREE.Quaternion();
  const build = () => { const S = api.shapes; if (!S?.handPalm) return false;
    for (const s of [-1, 1]) { const o = new THREE.Group(), inner = new THREE.Group(); inner.scale.set(s, 1, 1).multiplyScalar(1.5); o.add(inner); inner.add(solid(S.handPalm, skin)); const fingers = [];
      [[0.33, -0.01, 0.94, 0.2, 0.96, 1], [0.115, 0.03, 1.03, 0.06, 1.06, 1], [-0.1, 0.02, 1.0, -0.07, 1, 1], [-0.3, -0.02, 0.9, -0.22, 0.8, 0.86], [0.36, -0.08, 0.36, 0.86, 0.92, 1.12]].forEach(([x, y, z, yaw, len, fat], i) => { let at = inner; const joints = []; ['handF1', 'handF2', 'handF3'].forEach((n, k) => { const j = new THREE.Group(); j.position.set(...(k ? [0, 0, [0.46, 0.3][k - 1] * (1)] : [x, y, z])); if (!k) j.scale.set(fat, fat, len); j.rotation.order = 'YXZ'; if (!k) j.rotation.y = yaw; j.add(solid(S[n], skin)); at.add(j); at = j; joints.push(j); }); const end = new THREE.Object3D(); end.position.set(0, -0.03, 0.17); at.add(end);
        const r = solid(new THREE.TorusGeometry(0.083, 0.012, 8, 24), thread); r.position.set(0, 0, 0.13); at.add(r); fingers.push({ joints, end, thumb: i === 4, curl: 0.4, want: 0.4, mesh: null, slack: 0 }); });
      g.add(o); hands.push({ o, s, fingers, at: vec(s * 2.4, 5, 0), want: vec(s * 2.4, 5, 0), v: vec() }); }
    return true; };
  let t = 0, carry = null, sort = 0; const spot = vec();
  return { group: g, cast: true,
    // A piece on its way: the nearest finger takes it.
    lift(mesh, sec) { if (!hands.length) return; const h = hands.reduce((a, b) => (Math.abs(b.at.x - mesh.position.x) < Math.abs(a.at.x - mesh.position.x) ? b : a)), f = h.fingers[0]; for (const x of hands) for (const y of x.fingers) if (y.mesh === mesh) y.mesh = null; f.mesh = mesh; carry = { mesh, h, f, left: sec + 0.15 }; },
    update(dt) {
      if (!hands.length && !build()) return; t += dt; const foe = api.foe?.() || 'b', far = foe === 'b' ? -1 : 1, fight = api.fighting?.(); if (carry && (carry.left -= dt) < 0) { carry = null; sort = 0; }
      const men = (api.army?.children || []).filter((m) => m.visible && m.userData.color === foe && Math.max(Math.abs(m.position.x), Math.abs(m.position.z)) < 4);
      for (const h of hands) { // hands drift a little; the one that carries follows its piece exactly
        const mine = carry?.h === h; h.want.set(h.s * 2.35 + 0.18 * Math.sin(t * 0.5 + h.s), (fight ? 8.2 : 4.75) + 0.12 * Math.sin(t * 0.8 + h.s * 2), far * (fight ? 7.4 : 5.5)); if (mine && !fight) { const f = carry.f; f.end.getWorldPosition(tip); spot.copy(h.at).sub(tip); h.want.set(carry.mesh.position.x + spot.x, 4.9, carry.mesh.position.z + spot.z); }
        else if (carry && !fight) h.want.y += 0.5; const k = 1 - Math.exp(-dt * (mine ? 11 : 2.2)); h.at.lerp(h.want, k); h.o.position.copy(h.at); h.o.rotation.set(0.32 + 0.03 * Math.sin(t * 0.6 + h.s), far < 0 ? 0 : PI, h.s * 0.08 + 0.03 * Math.sin(t * 0.7), 'YXZ'); h.o.rotation.y += -h.s * 0.12 * (far < 0 ? 1 : -1); }
      if ((sort -= dt) < 0) { sort = 0.5; const free = new Set(men); for (const h of hands) for (const f of h.fingers) { if (f.mesh && free.has(f.mesh) && !(carry && f.mesh !== carry.mesh && false)) free.delete(f.mesh); else f.mesh = null; }
        for (const h of hands) for (const f of h.fingers) if (!f.mesh && free.size) { f.end.getWorldPosition(tip); let best = null, bd = 9; for (const m of free) { const d = Math.hypot(m.position.x - tip.x, (m.position.z - tip.z) * 0.6); if (d < bd) { bd = d; best = m; } } if (best) { f.mesh = best; free.delete(best); } } }
      let i = 0; for (const h of hands) h.fingers.forEach((f, n) => { const mine = carry?.f === f; f.want = mine ? 0.3 + 0.32 * Math.min(1, f.mesh.position.y * 1.6) * -1 : 0.3 + 0.1 * Math.sin(t * (0.9 + n * 0.13) + n * 1.7 + h.s) + (carry ? 0.12 : 0); f.curl += (f.want - f.curl) * (1 - Math.exp(-dt * 9)); f.joints[0].rotation.x = f.thumb ? 0.35 + f.curl * 0.5 : f.curl * 0.85; f.joints[1].rotation.x = 0.2 + f.curl * 1.05; f.joints[2].rotation.x = 0.12 + f.curl * 0.7; });
      g.updateMatrixWorld(true);
      for (const h of hands) for (const f of h.fingers) { f.end.getWorldPosition(tip); if (f.mesh && !fight && f.mesh.visible) { const m = f.mesh, b = (m.userData.shape || m.geometry).boundingBox; top.set(m.position.x, m.position.y + (b?.max.y ?? 1.5) * 0.97, m.position.z); } else top.set(tip.x + 0.1 * Math.sin(t + i), tip.y - 0.9, tip.z + 0.06 * Math.cos(t * 1.3 + i)); lines.put(i++, tip, top); }
      if (!api.calm) api.moved();
    } };
}

// ---- An old blood-stained board on a table of gold ----
function table() {
  const g = new THREE.Group(), t = wood('#8b7a5e', '40,28,16', 150); t.wrapS = t.wrapT = THREE.RepeatWrapping; const mat = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 3, roughness: 0.8 }), beams = [];
  for (const s of [-1, 1]) for (const [o, h, w] of [[4.95, 0.2, 0.62], [5.5, 0.12, 0.44]]) { beams.push(box(2 * o + w, h, w, 0, h / 2 - 0.02, s * o), box(2 * o - w, h, w, s * o, h / 2 - 0.02, 0, PI / 2)); } beams[0].translate(0, 0, 0);
  const frame = solid(mergeGeometries(beams), mat); g.add(frame);
  // Coins: worn gold with a head, a sun, a ship or a crown, never two quite alike.
  const face = paint(512, 512, (c) => { c.fillStyle = '#777'; c.fillRect(0, 0, 512, 512); [[0, 0], [256, 0], [0, 256], [256, 256]].forEach(([x, y], n) => { c.save(); c.translate(x + 128, y + 128); c.strokeStyle = '#eee'; c.fillStyle = '#eee'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 112, 0, 7); c.stroke(); for (let i = 0; i < 44; i++) { c.beginPath(); c.arc(98 * Math.cos(i / 7), 98 * Math.sin(i / 7), 3.4, 0, 7); c.fill(); }
    if (n === 0) { c.beginPath(); c.ellipse(4, -8, 33, 44, 0.1, 0, 7); c.fill(); c.fillRect(-22, 26, 48, 26); c.beginPath(); c.moveTo(-34, -40); for (let i = 0; i < 5; i++) { c.lineTo(-34 + i * 17, -74 + 14 * (i % 2)); } c.lineTo(38, -40); c.fill(); } else if (n === 1) { c.beginPath(); c.arc(0, 0, 32, 0, 7); c.fill(); for (let i = 0; i < 12; i++) { c.rotate(PI / 6); c.beginPath(); c.moveTo(-7, 40); c.lineTo(7, 40); c.lineTo(0, 78); c.fill(); } } else if (n === 2) { c.beginPath(); c.arc(0, 8, 58, 0.2, PI - 0.2); c.fill(); c.fillRect(-4, -70, 8, 90); c.beginPath(); c.moveTo(8, -64); c.lineTo(54, 4); c.lineTo(8, 4); c.fill(); } else { c.lineWidth = 13; c.beginPath(); c.moveTo(-50, 0); c.lineTo(50, 0); c.moveTo(0, -64); c.lineTo(0, 64); c.stroke(); } c.restore(); }); }, false);
  const prof = [[0, 0.035], [0.3, 0.035], [0.335, 0.05], [0.36, 0.045], [0.365, 0], [0.33, -0.01], [0, -0.01]], coin = new THREE.LatheGeometry(prof.reverse().map(([x, y]) => new THREE.Vector2(Math.max(1e-4, x), y)), 48), p = coin.attributes.position, uv = coin.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.25 + (p.getX(i) / 0.365) * 0.235, 0.25 + (p.getZ(i) / 0.365) * 0.235);
  const gold = new THREE.MeshStandardMaterial({ color: 0xc08a35, metalness: 1, roughness: 0.42, bumpMap: face, bumpScale: 6, envMapIntensity: 1.5 }); gold.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n{ float h=fract(instanceMatrix[3].x*7.31+instanceMatrix[3].z*3.7)*4.; vBumpMapUv+=vec2(step(1.,mod(h,2.)),step(2.,h))*.5; }'); };
  const N = 330, coins = new THREE.InstancedMesh(coin, gold, N), o = new THREE.Object3D(), col = new THREE.Color(); let i = 0;
  while (i < N) { const a = rnd(0, 2 * PI), r = 6.15 + 7 * Math.random() ** 1.7, x = r * Math.cos(a) * 1.1, z = r * Math.sin(a) * 1.1; if (Math.max(Math.abs(x), Math.abs(z)) < 6.15) continue; const pile = Math.random() < 0.3 ? 1 + Math.floor(rnd(1, 6)) : 1; for (let k = 0; k < pile && i < N; k++) { o.position.set(x + rnd(-0.05, 0.05), 0.012 + k * 0.052, z + rnd(-0.05, 0.05)); o.rotation.set(k ? rnd(-0.03, 0.03) : pile === 1 && Math.random() < 0.2 ? 0.14 : 0, rnd(0, 6), 0); o.scale.setScalar(rnd(0.8, 1.35)); o.updateMatrix(); coins.setMatrixAt(i, o.matrix); coins.setColorAt(i++, col.setHSL(rnd(0.085, 0.125), rnd(0.35, 0.75), rnd(0.42, 0.7))); } }
  coins.castShadow = coins.receiveShadow = true; g.add(coins);
  const stain = paint(2048, 2048, (c) => { for (let n = 0; n < 60; n++) { const x = rnd(0, 2048), y = rnd(0, 2048), R = rnd(8, 90) * (n < 12 ? 1.8 : 1); if (Math.max(Math.abs(x - 1024), Math.abs(y - 1024)) < 560 && R > 30) continue; c.fillStyle = `rgba(${rnd(70, 120)},${rnd(4, 14)},8,${rnd(0.5, 0.9)})`; c.beginPath(); for (let i = 0; i <= 30; i++) { const a = (i / 30) * 2 * PI, r = R * (0.7 + 0.3 * Math.sin(a * 3 + n) + 0.16 * Math.sin(a * 7 + n * 3)); c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } c.fill(); for (let k = 0; k < 14; k++) { const a = rnd(0, 7), d = R * rnd(1, 2.6); c.beginPath(); c.arc(x + d * Math.cos(a), y + d * Math.sin(a), rnd(1, R * 0.12 + 1), 0, 7); c.fill(); } } });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshStandardMaterial({ map: stain, transparent: true, depthWrite: false, roughness: 0.28 })); s.rotation.x = -PI / 2; s.position.y = 0.006; s.receiveShadow = true; g.add(s);
  const candles = []; for (const [x, z, h] of [[-7.4, -4.6, 1.5], [-6.9, -5.4, 0.9], [7.5, 5.1, 1.2]]) { const wax = solid(new THREE.CylinderGeometry(0.2, 0.25, h, 28), new THREE.MeshStandardMaterial({ color: 0xe6d3a8, roughness: 0.5, emissive: 0x3a1c06 })); wax.position.set(x, h / 2, z); g.add(wax); const f = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.4, 1.2) })); f.scale.y = 2.3; f.position.set(x, h + 0.2, z); g.add(f); candles.push(f); }
  const glow = new THREE.PointLight(0xff9440, 26, 14, 1.7); glow.position.set(-7.1, 2.1, -4.8); g.add(glow); let time = 0;
  return { group: g, update(dt, calm) { if (calm) return; time += dt; const k = 1 + 0.09 * Math.sin(time * 9) + 0.07 * Math.sin(time * 23.7); glow.intensity = 26 * k; candles.forEach((f, n) => { f.scale.set(1, 2.3 * (0.9 + 0.16 * Math.sin(time * 11 + n * 2)), 1); f.position.x += 0; }); } };
}

// ---- A rooftop in a comic city ----
function city() {
  const g = new THREE.Group(), ink = 0x160a26;
  // Towers all around, far below and far above, their windows lit in blocks of colour.
  const N = 210, m = new THREE.ShaderMaterial({ uniforms: {}, vertexShader: 'varying vec3 vP,vN,vC; varying float vS; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(instanceMatrix)*normal); vC=instanceColor; vS=instanceMatrix[3].x*3.1+instanceMatrix[3].z; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vP,vN,vC; varying float vS; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec3 n=normalize(vN); float side=abs(n.x)>.5?vP.z:vP.x; vec2 q=vec2(side/.62+vS,vP.y/.95),id=floor(q),f=fract(q); float lit=step(.58,h(id+floor(vS))),win=step(.18,f.x)*step(f.x,.82)*step(.22,f.y)*step(f.y,.8);
        vec3 wall=vC*(abs(n.y)>.5?.5:abs(n.x)>.5?.62:1.); float far=smoothstep(20.,62.,length(vP.xz)); vec3 hue=mix(vec3(1.9,1.25,.3),vec3(.25,1.4,1.7),step(.6,h(id*1.7+3.))); hue=mix(hue,vec3(2.,.35,1.),step(.86,h(id*2.3+9.)));
        vec3 c=wall; if(abs(n.y)<.5) c=mix(wall,mix(wall*.45,hue,lit),win); c=mix(c,vec3(.85,.28,.42),far*.6); c=mix(c,vec3(.9,.35,.4),smoothstep(-2.,-26.,vP.y)*.7); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, N), o = new THREE.Object3D(), c = new THREE.Color(), hues = [0x2b1a6b, 0x4a1f86, 0x12386e, 0x7a1c66, 0x20205a, 0x0f4a6a]; let n = 0;
  while (n < N) { const a = rnd(0, 2 * PI), r = rnd(23, 66), h = rnd(20, 34) + (r > 32 ? rnd(0, 26) : 0), w = rnd(4, 9); o.position.set(Math.cos(a) * r, h / 2 - 28, Math.sin(a) * r); o.scale.set(w, h, rnd(4, 9)); o.rotation.y = 0; o.updateMatrix(); towers.setMatrixAt(n, o.matrix); towers.setColorAt(n++, c.setHex(hues[n % 6])); }
  towers.frustumCulled = false; g.add(towers);
  const flat = (color, e = 0) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, emissive: color, emissiveIntensity: e }), brick = paint(512, 512, (x) => { x.fillStyle = '#2c1030'; x.fillRect(0, 0, 512, 512); for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) { x.fillStyle = ['#b3344e', '#a02a4a', '#c44455', '#8c2447'][Math.floor(rnd(0, 4))]; x.fillRect(i * 64 + (r % 2) * 32 + 2, r * 32 + 2, 59, 27); } }); brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(9, 0.6);
  const wall = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 }), W = 12.4, top = flat(0x5b3f8f);
  for (let s = 0; s < 4; s++) { const a = (s * PI) / 2, w = solid(new THREE.BoxGeometry(2 * W, 1.15, 0.5), wall), cap = solid(new THREE.BoxGeometry(2 * W + 0.8, 0.16, 0.8), top); for (const [k, y] of [[w, 0.57], [cap, 1.22]]) { k.position.set(Math.sin(a) * W, y, Math.cos(a) * W); k.rotation.y = a; g.add(k); } }
  // Machines, a water tower, dishes and lamps of a lived-in roof.
  const steel = flat(0x7b86c9), dark = flat(0x2a1c52), rust = flat(0xd0552f); const unit = (x, z, r) => { const u = new THREE.Group(); u.add(solid(new THREE.BoxGeometry(2, 1.15, 1.5).translate(0, 0.72, 0), steel)); u.add(solid(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 32).translate(0, 1.34, 0), dark)); const fan = solid(mergeGeometries([0, 1, 2, 3].map((i) => box(0.9, 0.03, 0.18, 0, 0, 0, (i * PI) / 4, 0.0))), steel); fan.position.y = 1.43; u.add(fan); for (let i = 0; i < 7; i++) u.add(solid(box(1.7, 0.05, 0.05, 0, 0.35 + i * 0.13, 0.76), dark)); for (const [a, b] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) u.add(solid(box(0.14, 0.2, 0.14, a, 0.1, b), dark)); u.position.set(x, 0, z); u.rotation.y = r; g.add(u); return fan; };
  const fans = [unit(-7.8, -7.4, 0.3), unit(8.1, -7.2, -0.35), unit(-8, 7.3, 2.8), unit(8.2, 7.6, 3.6)];
  const tank = new THREE.Group(); tank.add(solid(new THREE.CylinderGeometry(1.5, 1.6, 2.5, 26).translate(0, 4.6, 0), rust), solid(new THREE.ConeGeometry(1.75, 1.1, 26).translate(0, 6.4, 0), dark)); for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; tank.add(solid(box(0.16, 3.4, 0.16, Math.cos(a) * 1.35, 1.7, Math.sin(a) * 1.35), dark)); } for (const y of [3.7, 4.6, 5.5]) { const r = solid(new THREE.TorusGeometry(1.58, 0.05, 6, 40).rotateX(PI / 2).translate(0, y, 0), dark); tank.add(r); } tank.position.set(10.4, 0, -10.2); g.add(tank);
  const sign = (text, w, h, hue, x, y, z, ry) => { const t = paint(1024, Math.round((1024 * h) / w), (k, a, b) => { k.fillStyle = '#1a0a33'; k.fillRect(0, 0, a, b); k.strokeStyle = hue; k.lineWidth = 16; k.strokeRect(18, 18, a - 36, b - 36); let s = b * 0.62; k.textAlign = 'center'; k.textBaseline = 'middle'; const f = () => (k.font = `900 ${s}px "Nirmala UI", Impact, "Arial Black", sans-serif`); f(); s *= Math.min(1, (a * 0.84) / k.measureText(text).width); f(); k.lineWidth = s * 0.09; k.strokeStyle = hue; k.strokeText(text, a / 2, b / 2 + s * 0.05); k.fillStyle = '#fff6d8'; k.fillText(text, a / 2, b / 2 + s * 0.05); }); const u = new THREE.Group(), p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.7, 1.7, 1.7), side: THREE.DoubleSide })); u.add(p); p.position.z = 0.09; u.add(solid(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.12), dark)); for (const s of [-1, 1]) u.add(solid(box(0.16, y + h / 2, 0.16, s * w * 0.4, -(y + h / 2) / 2, -0.12), dark)); u.position.set(x, y, z); u.rotation.y = ry; g.add(u); };
  sign('சதுரங்கம்', 8.4, 2.3, '#ff2f7d', -3.6, 4.2, -11.6, 0.06); sign('KRAK!', 4, 1.9, '#ffd21f', 5.6, 3.5, -11.7, -0.1); sign('சதுரங்கம்', 8.4, 2.3, '#29c5f6', 3.6, 4.2, 11.6, PI + 0.06); sign('CHECK!', 4.2, 1.9, '#ff2f7d', -5.6, 3.5, 11.7, PI - 0.1); sign('NIGHT CHESS', 6, 1.6, '#29c5f6', -11.7, 3.3, 1, PI / 2); sign('NO DRAWS', 5, 1.6, '#ffd21f', 11.7, 3.3, 2, -PI / 2);
  // Graffiti sprayed on the roof round the board.
  const art = paint(2048, 2048, (k) => { const spray = (x, y, r, hue, d = 900) => { k.fillStyle = hue; for (let i = 0; i < d; i++) { const a = rnd(0, 7), q = r * Math.sqrt(Math.random()) * rnd(0.6, 1.15); k.globalAlpha = rnd(0.25, 0.8); k.fillRect(x + q * Math.cos(a), y + q * Math.sin(a), rnd(1, 4), rnd(1, 4)); } k.globalAlpha = 1; };
    const star = (x, y, r, hue, n = 9) => { k.fillStyle = '#160a26'; for (const e of [1.14, 1]) { k.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * PI) / n + 0.2, q = r * e * (i & 1 ? 0.52 : 1); k.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } k.closePath(); k.fill(); k.fillStyle = hue; } };
    const word = (s, x, y, size, rot, a, b) => { k.save(); k.translate(x, y); k.rotate(rot); k.font = `900 italic ${size}px "Nirmala UI", Impact, "Arial Black", sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round'; k.fillStyle = '#160a26'; k.fillText(s, size * 0.07, size * 0.08); k.lineWidth = size * 0.2; k.strokeStyle = '#160a26'; k.strokeText(s, 0, 0); k.lineWidth = size * 0.09; k.strokeStyle = b; k.strokeText(s, 0, 0); k.fillStyle = a; k.fillText(s, 0, 0); for (let i = 0; i < 9; i++) { const dx = rnd(-size, size) * s.length * 0.22; k.fillStyle = b; k.fillRect(dx, size * 0.25, size * 0.035, rnd(size * 0.2, size * 0.7)); } k.restore(); };
    spray(270, 1000, 210, '#29c5f6', 5000); spray(1780, 980, 230, '#ff2f7d', 5000); spray(1000, 250, 200, '#ffd21f', 4000); spray(1040, 1800, 220, '#8c4bff', 5000); star(300, 620, 120, '#ff2f7d'); star(1770, 640, 110, '#ffd21f', 11); star(290, 1480, 105, '#ffd21f', 8); star(1760, 1450, 125, '#29c5f6', 10);
    word('சதுரங்கம்', 290, 1040, 104, -PI / 2, '#fff3c4', '#ff2f7d'); word('சதுரங்கம்', 1772, 1040, 104, PI / 2, '#fff3c4', '#29c5f6'); word('WHAM', 1000, 258, 170, 0.04, '#ffd21f', '#ff2f7d'); word('MATE!', 1030, 1800, 170, -0.04, '#29c5f6', '#fff3c4'); });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(24.4, 24.4), new THREE.MeshStandardMaterial({ map: art, transparent: true, depthWrite: false, roughness: 0.75 })); p.rotation.x = -PI / 2; p.position.y = 0.007; p.receiveShadow = true; g.add(p);
  // A string of coloured lamps round the roof.
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial(), 88), wire = []; let b = 0; for (let s = 0; s < 4; s++) { const a = (s * PI) / 2; for (let i = 0; i < 22; i++) { const x = -W + (i * 2 * W) / 21, y = 3.2 - 0.55 * Math.abs(Math.sin((i * PI) / 7)), v = vec(x, y, W - 0.4).applyAxisAngle(vec(0, 1, 0), a); o.position.copy(v); o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.updateMatrix(); bulbs.setMatrixAt(b, o.matrix); bulbs.setColorAt(b++, c.set(['#ff2f7d', '#ffd21f', '#29c5f6', '#7dff6a'][i % 4]).multiplyScalar(2.2)); wire.push(v); } } g.add(bulbs, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire, true), 300, 0.02, 5), new THREE.MeshBasicMaterial({ color: ink })));
  for (const [x, z] of [[-W, -W], [W, -W], [-W, W], [W, W]]) g.add(solid(box(0.16, 3.6, 0.16, x * 0.97, 1.8, z * 0.97), dark));
  for (const [x, z, hue] of [[-8, -8, 0xff2f7d], [8, 8, 0x29c5f6]]) { const l = new THREE.PointLight(hue, 24, 9, 1.6); l.position.set(x, 3.4, z); g.add(l); }
  return { group: g, ledge: [vec(-7.8, 1.46, -7.4), vec(8.1, 1.46, -7.2), vec(-8, 1.46, 7.3), vec(8.2, 1.46, 7.6)], update(dt, calm) { if (!calm) fans.forEach((f, i) => (f.rotation.y += dt * (2 + i))); } };
}

// ---- A night field made of letters ----
export const LETTERS = ' .\u00b7-:+=xoesSZNG#|_/\\*IlT7f!^~zB';
export const letterSheet = () => { const w = 64, h = 96, t = paint(w * 32, h, (g, W) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...LETTERS].forEach((ch, i) => { g.font = `bold ${'.\u00b7-:'.includes(ch) ? 96 : 88}px Consolas, "Courier New", monospace`; g.save(); g.beginPath(); g.rect(i * w, 0, w, h); g.clip(); g.fillText(ch, i * w + w / 2, h / 2 + 4); g.restore(); }); }, false); t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
let sheet = null; export const letterTexture = () => (sheet ||= letterSheet());
function field(api) {
  const g = new THREE.Group(), N = 9000, blade = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), kind = new Float32Array(N);
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uTime = api.u.time; s.uniforms.uSway = api.u.sway; s.uniforms.tFont = { value: letterTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; varying vec2 vQ; varying float vK; uniform float uTime,uSway;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv; vK=kind; float ph=instanceMatrix[3].x*.6+instanceMatrix[3].z*.4; transformed.x+=uSway*uv.y*uv.y*(1.1*sin(uTime*1.1+ph)+.6*sin(uTime*2.3+ph*2.1));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; varying float vK; uniform sampler2D tFont;').replace('#include <color_fragment>', '#include <color_fragment>\nif(texture2D(tFont,vec2((vK+clamp(mix(.2,.8,vQ.x),.03,.97))/32.,mix(.14,.86,vQ.y))).r<.45) discard; diffuseColor.rgb*=.35+.9*vQ.y;'); };
  const grass = new THREE.InstancedMesh(blade, m, N), o = new THREE.Object3D(), c = new THREE.Color(); let n = 0; const pond = (x, z) => Math.hypot(x * 0.92, z) < 6.7 + 0.7 * Math.sin(Math.atan2(z, x) * 3 + 1) + 0.4 * Math.sin(Math.atan2(z, x) * 7);
  while (n < N) { const a = rnd(0, 2 * PI), r = 6 + 10.5 * Math.random() ** 0.75, x = Math.cos(a) * r, z = Math.sin(a) * r; if (pond(x, z) || Math.max(Math.abs(x), Math.abs(z)) < 5.4) continue; o.position.set(x, -0.03, z); o.rotation.set(rnd(-0.35, 0.35), rnd(-0.7, 0.7) + (Math.random() < 0.5 ? PI : 0), rnd(-0.32, 0.32)); const h = rnd(0.45, 1.15) * (r < 8 ? 0.7 : 1); o.scale.set(rnd(0.07, 0.12), h, 1); o.updateMatrix(); grass.setMatrixAt(n, o.matrix); kind[n] = 21 + Math.floor(rnd(0, 5)); const k = rnd(0.5, 1.25); grass.setColorAt(n++, Math.random() < 0.04 ? c.setRGB(0.12, 0.09, 0.035) : c.setRGB(0.018 * k, 0.036 * k, 0.036 * k)); }
  blade.setAttribute('kind', new THREE.InstancedBufferAttribute(kind, 1)); grass.frustumCulled = false; grass.userData.direct = true; g.add(grass);
  const stone = new THREE.MeshStandardMaterial({ color: 0x9a9487, roughness: 0.9 }), moss = new THREE.MeshStandardMaterial({ color: 0x5f6b3a, roughness: 1 }), bark = new THREE.MeshStandardMaterial({ color: 0x8a6748, roughness: 1 });
  const rock = (x, z, s, col = 0x9a9487) => { const q = new THREE.IcosahedronGeometry(1, 5), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const v = vec().fromBufferAttribute(p, i), k = 0.86 + 0.13 * Math.sin(v.x * 3.1 + x) * Math.sin(v.y * 3.7 + z) + 0.05 * Math.sin(v.z * 9 + x) + 0.03 * Math.sin(v.x * 17); v.multiplyScalar(k); v.x = Math.max(-0.8, Math.min(0.82, v.x)); v.y = Math.min(0.62, v.y); p.setXYZ(i, v.x, v.y, v.z); } q.computeVertexNormals(); const r = solid(q, col === 0x9a9487 ? stone : new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })); r.position.set(x, 0.12 * s, z); r.scale.set(s * 1.15, s * 0.75, s); r.rotation.y = x * 3; g.add(r); };
  rock(-7.6, 3.9, 0.85, 0xa8826e); rock(7.3, 4.8, 1.05); rock(-8.4, -5.6, 0.9); rock(7.9, -5.4, 0.75, 0xa8826e); rock(-6.9, 7.4, 0.7); rock(4.6, 8.4, 0.8); rock(-4.8, -8.6, 0.8);
  // Standing stones with the old names of the game cut into them, and dead trees.
  const stele = (x, z, ry, h) => { const u = new THREE.Group(); u.add(solid(new THREE.BoxGeometry(2.1, 0.35, 1.5).translate(0, 0.17, 0), stone), solid(new THREE.BoxGeometry(1.6, 0.3, 1.1).translate(0, 0.5, 0), stone), solid(new THREE.BoxGeometry(1.15, h, 0.7).translate(0, 0.65 + h / 2, 0), moss), solid(new THREE.BoxGeometry(1.4, 0.22, 0.95).translate(0, 0.76 + h, 0), stone)); u.position.set(x, 0, z); u.rotation.y = ry; g.add(u); };
  stele(0.4, -9.4, 0, 2.6); stele(-0.4, 9.4, PI, 2.6); stele(-10.4, -1.2, PI / 2, 2); stele(10.4, 1.4, -PI / 2, 2);
  const tree = (x, z, s) => { const parts = [], grow = (a, d, len, r, k) => { const b = a.clone().addScaledVector(d, len), q = new THREE.CylinderGeometry(r * 0.66, r, len, k > 2 ? 12 : 7, 4); q.translate(0, len / 2, 0); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), d)); q.translate(a.x, a.y, a.z); parts.push(q); if (k) for (let i = 0; i < 2 + (k > 2); i++) grow(b, d.clone().add(vec(rnd(-0.75, 0.75), rnd(-0.12, 0.5), rnd(-0.75, 0.75))).normalize(), len * rnd(0.6, 0.8), r * 0.62, k - 1); }; grow(vec(0, -0.1, 0), vec(rnd(-0.1, 0.1), 1, 0).normalize(), 1.9 * s, 0.3 * s, 4); const t = solid(mergeGeometries(parts), bark); t.position.set(x, 0, z); g.add(t); };
  tree(-9.2, -9, 1.15); tree(9.6, -8.6, 1.25); tree(-9.6, 8.6, 1.2); tree(9.1, 9.4, 1.1); tree(-13, 2.4, 1.3); tree(13, -2.6, 1.3);
  // Sparks made of letters: fire, ice, lightning and light.
  const P = 900, geo = new THREE.BufferGeometry(), arr = (n) => new THREE.BufferAttribute(new Float32Array(P * n), n).setUsage(THREE.DynamicDrawUsage); for (const [k, s] of [['position', 3], ['vel', 3], ['born', 3], ['hue', 3]]) geo.setAttribute(k, arr(s)); geo.attributes.born.array.fill(-99);
  const sparks = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: { uTime: api.u.time, tFont: { value: letterTexture() }, uPx: { value: 700 } }, vertexShader: 'attribute vec3 vel,born,hue; uniform float uTime,uPx; varying vec3 vH; varying float vG,vK; void main(){ float t=uTime-born.x; vK=t/born.y; vG=born.z; vH=hue; vec3 p=position+vel*t; if(born.z>28.5){ p.x+=.12*sin(t*40.+position.x*50.); } else p.x+=.07*sin(t*5.+position.z*30.); vec4 v=viewMatrix*vec4(p,1.); gl_Position=vK<0.||vK>1.?vec4(2.,2.,2.,1.):projectionMatrix*v; gl_PointSize=max(7.,uPx*.13/-v.z)*(1.-.35*vK); }',
    fragmentShader: 'uniform sampler2D tFont; varying vec3 vH; varying float vG,vK; void main(){ vec2 q=gl_PointCoord; q.x=(q.x-.5)*1.4+.5; if(q.x<0.||q.x>1.||texture2D(tFont,vec2((vG+clamp(q.x,.03,.97))/32.,1.-q.y)).r<.45) discard; gl_FragColor=vec4(mix(vH*1.6,vH*vH*.6,vK),1.); }' })); sparks.frustumCulled = false; sparks.userData.direct = true; g.add(sparks); let at = 0, drip = 0;
  const KINDS = [{ g: [20, 27, 15], hue: [[1, 0.75, 0.15], [1, 0.36, 0.05], [0.95, 0.12, 0.03]], up: 1.5, life: 0.9 }, { g: [20, 5, 15], hue: [[0.55, 0.9, 1], [0.8, 0.97, 1], [0.2, 0.5, 1]], up: 0.8, life: 1.3 }, { g: [29, 18, 24], hue: [[1, 1, 0.25], [0.95, 1, 0.6], [1, 0.9, 0.1]], up: 2.2, life: 0.5 }, { g: [5, 16, 20], hue: [[1, 0.93, 0.7], [1, 1, 0.92], [1, 0.8, 0.4]], up: 1.9, life: 1.1 }];
  const emit = (p, k, n, r, v) => { const K = KINDS[k], a = geo.attributes; for (let i = 0; i < n; i++) { const j = at++ % P, th = rnd(0, 2 * PI), q = r * Math.sqrt(Math.random()), h = K.hue[Math.floor(rnd(0, 3))]; a.position.setXYZ(j, p.x + q * Math.cos(th), p.y + rnd(-r, r) * 0.5, p.z + q * Math.sin(th)); a.vel.setXYZ(j, v * Math.cos(th) * rnd(0.2, 1), K.up * rnd(0.3, 1) + v * rnd(0, 0.5), v * Math.sin(th) * rnd(0.2, 1)); a.born.setXYZ(j, api.u.time.value, K.life * rnd(0.5, 1.2), K.g[Math.floor(rnd(0, 3))]); a.hue.setXYZ(j, ...h); } for (const x of Object.values(a)) x.needsUpdate = true; };
  let element = 0; const top = vec();
  return { group: g, ledge: [vec(0.4, 3.48, -9.4), vec(-0.4, 3.48, 9.4)], shout(p, force) { emit(p, element, 34 + 30 * force, 0.16, 1.7 * force); element = (element + 1) % 4; },
    update(dt, calm) { sparks.material.uniforms.uPx.value = api.canvas.height; if (calm || (drip -= dt) > 0) return; drip = 0.045; for (const m of api.army?.children || []) if (m.userData.type === 'k' && m.visible) { const h = (m.userData.shape?.boundingBox?.max.y ?? 1.6); top.set(m.position.x, m.position.y + h * 0.94, m.position.z); emit(top, m.userData.color === 'w' ? 3 : 0, 2, 0.17, 0.05); } } };
}

const MAKE = { gallows, puppet: puppets, blood: table, comic: city, ascii: field, pixel: valley };
export function createWorlds(api, set) {
  const made = {}, { scene, u } = api; let now = null, time = 0, strike = 6, bolt = null, flash = 0; const ledge0 = api.pillars.ledge.slice();
  const lightning = () => { if (!bolt) { bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 8.5, 12), fog: false, side: THREE.DoubleSide })); scene.add(bolt); bolt.frustumCulled = false; }
    const a = rnd(0, 2 * PI), pos = [], line = (p, d, n, w) => { for (let i = 0; i < n; i++) { const q = p.clone().add(d).add(vec(rnd(-1.2, 1.2), 0, rnd(-1.2, 1.2))); pos.push(p.x - w, p.y, p.z, p.x + w, p.y, p.z, q.x, q.y, q.z, p.x, p.y, p.z - w, p.x, p.y, p.z + w, q.x, q.y, q.z); if (n > 6 && Math.random() < 0.3) line(q, vec(rnd(-1.6, 1.6), -1.3, rnd(-1.6, 1.6)), 4, w * 0.5); p = q; } }; line(vec(Math.cos(a) * 30, 27, Math.sin(a) * 30), vec(0, -2.2, 0), 13, 0.11); bolt.geometry.dispose(); bolt.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); };
  return {
    get now() { return now; }, get flash() { return flash; },
    set(name) { const W = WORLDS[name]; if (!W || name === now) return false; if (made[now]) made[now].group.visible = false; now = name;
      if (MAKE[name]) { made[name] ||= (() => { const w = MAKE[name](api); w.group.userData.place = true; scene.add(w.group); return w; })(); made[name].group.visible = true; }
      const s = u.sky; s.uKind.value = W.sky.kind; s.uLow.value.set(...W.sky.low); s.uA.value.set(...W.sky.a); s.uB.value.set(...W.sky.b); s.uGlow.value = W.sky.glow; s.uDir.value.set(...(W.sky.dir || [-0.42, 0.62, -0.66])).normalize(); s.uFlash.value = 0; flash = 0; if (bolt) bolt.visible = false;
      api.pillars.ledge.length = 0; api.pillars.ledge.push(...(made[name]?.ledge || (W.yard ? ledge0 : []))); set(W, name); return true; },
    update(dt) { made[now]?.update(dt, api.calm); time += dt;
      if (now === 'storm' && !api.calm) { strike -= dt; if (strike < 0) { strike = rnd(9, 22); lightning(); bolt.visible = true; flash = 1; api.thunder?.(); } else if (flash > 0) { flash = Math.max(0, flash - dt * 2.4); if (flash < 0.72) bolt.visible = false; } u.sky.uFlash.value = flash; } },
    lift(m, sec) { made[now]?.lift?.(m, sec); }, get view() { return WORLDS[now].view; }, get strings() { return now === 'puppet'; }, get shots() { return made[now]?.shots || 0; }, shout(p, f) { made[now]?.shout?.(p, f); },
  };
}
