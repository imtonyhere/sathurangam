// Piece shapes (turned profiles, plus a sculpted horse and bishop head) and their wet marble.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { HASH } from './noise.js';
import { BLOCK } from './stone.js';

const { sin, cos, PI, hypot, min, max, abs, sqrt } = Math;

// ---- Turned shapes -------------------------------------------------------------------------
// Each entry is [radius, height] for a corner, or a rounded bead: ['bead', radius, height, size].
function turned(parts, seg = 72) {
  const pts = [];
  for (const p of parts) {
    if (p[0] === 'bead') {
      const [, r, y, s] = p;
      for (let i = 0; i <= 10; i++) { const a = -PI / 2 + (i / 10) * PI; pts.push([r + cos(a) * s, y + sin(a) * s]); }
    } else if (p[0] === 'curve') {
      const c = new THREE.CatmullRomCurve3(p[1].map(([r, y]) => new THREE.Vector3(r, y, 0)));
      for (const v of c.getPoints(26)) pts.push([v.x, v.y]);
    } else pts.push(p);
  }
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(max(r, 0), y)), seg);
  return toCreasedNormals(clean(g), 0.62);
}
const clean = (g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; };
const base = (r, h) => [[0, 0], [r * 0.96, 0], [r, 0.02], ['bead', r - 0.035, 0.07, 0.04], [r - 0.045, 0.115], ['bead', r - 0.075, 0.145, 0.025], ['curve', [[r - 0.06, 0.175], [r - 0.085, 0.21], [r * 0.62, h * 0.75], [r * 0.52, h]]]];
const ball = (cx, r, from = -1.2) => { const a = []; for (let i = 0; i <= 18; i++) { const t = from + ((PI / 2 - from) * i) / 18; a.push([cos(t) * r, cx + sin(t) * r]); } return a; };

// ---- Sculpted shapes: a distance function turned into a smooth surface ---------------------
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const limb = (x, y, z, ax, ay, az, ra, bx, by, bz, rb) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const t = min(1, max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)));
  return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (ra + (rb - ra) * t);
};
function sculpt(f, lo, hi, step) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1);
  const [nx, ny, nz] = n, id = (i, j, k) => i + nx * (j + ny * k);
  const d = new Float32Array(nx * ny * nz), vert = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[id(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const pos = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0;
    const edge = (a, b, p, q) => {
      const u = d[id(i + a[0], j + a[1], k + a[2])], v = d[id(i + b[0], j + b[1], k + b[2])];
      if (u < 0 === v < 0) return;
      const t = u / (u - v);
      c++; x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t;
    };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edge([0, a, b], [1, a, b]); edge([a, 0, b], [a, 1, b]); edge([a, b, 0], [a, b, 1]); }
    if (!c) continue;
    vert[id(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + x / c) * step, lo[1] + (j + y / c) * step, lo[2] + (k + z / c) * step);
  }
  const quad = (a, b, c, e, flip) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; flip ? idx.push(a, c, b, a, e, c) : idx.push(a, b, c, a, c, e); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = d[id(i, j, k)] < 0;
    if (s !== d[id(i + 1, j, k)] < 0) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !s);
    if (s !== d[id(i, j + 1, k)] < 0) quad(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !s);
    if (s !== d[id(i, j, k + 1)] < 0) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !s);
  }
  const nor = new Float32Array(pos.length), e = step * 0.5;
  for (let v = 0; v < pos.length; v += 3) {
    const [x, y, z] = pos.slice(v, v + 3);
    const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
    const l = hypot(...g) || 1;
    for (let q = 0; q < 3; q++) nor[v + q] = g[q] / l;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return clean(geo);
}

// The horse looks along +x; z is its thickness.
function horse(x, y, z0) {
  const z = abs(z0);
  const zn = z * 1.22;
  // Neck and chest
  let d = limb(x, y, zn, 0.0, 0.34, 0, 0.255, -0.07, 0.62, 0, 0.215);
  d = smin(d, limb(x, y, zn, -0.07, 0.62, 0, 0.21, -0.05, 0.9, 0, 0.16), 0.08);
  d = smin(d, limb(x, y, zn, -0.05, 0.9, 0, 0.16, 0.05, 1.08, 0, 0.115), 0.08);
  d = smin(d, limb(x, y, zn, 0.13, 0.42, 0, 0.17, 0.07, 0.6, 0, 0.14), 0.1);
  // Muscle down the side of the neck
  d = smin(d, limb(x, y, z, -0.02, 0.92, 0.09, 0.03, 0.1, 0.5, 0.13, 0.05), 0.07);
  // Skull, cheek, muzzle
  let h = limb(x, y, z, 0.07, 1.07, 0, 0.108, 0.30, 0.845, 0, 0.074);
  h = smin(h, limb(x, y, z * 1.15, 0.09, 0.965, 0, 0.148, 0.14, 0.925, 0, 0.122), 0.05);
  h = smin(h, limb(x, y, z, 0.325, 0.84, 0.026, 0.062, 0.35, 0.80, 0.024, 0.058), 0.04);
  h = smin(h, limb(x, y, z, 0.3, 0.765, 0, 0.042, 0.335, 0.752, 0, 0.036), 0.025); // chin
  h = smin(h, limb(x, y, z, 0.13, 1.095, 0.02, 0.03, 0.3, 0.9, 0.012, 0.025), 0.03); // nose bone
  h = smin(h, limb(x, y, z, 0.1, 1.085, 0.092, 0.024, 0.2, 1.035, 0.082, 0.018), 0.016); // brow
  d = smin(d, h, 0.055);
  // Hollow under the jaw, and behind the cheek
  d = smax(d, -(hypot(x - 0.285, y - 0.66, z * 0.55) - 0.125), 0.05);
  d = smax(d, -(limb(x, y, z, 0.02, 1.0, 0.185, 0.045, 0.06, 0.84, 0.19, 0.045)), 0.05);
  // Eye, set into a socket
  d = smax(d, -(hypot((x - 0.162) * 0.8, (y - 1.022) * 1.2, z - 0.112) - 0.036), 0.014);
  d = min(d, hypot(x - 0.16, y - 1.02, z - 0.08) - 0.028);
  // Nostril and mouth
  d = smax(d, -(limb(x, y, z, 0.40, 0.845, 0.066, 0.02, 0.372, 0.822, 0.088, 0.013)), 0.01);
  d = smax(d, -(limb(x, y, z, 0.43, 0.765, 0.05, 0.013, 0.262, 0.818, 0.088, 0.01)), 0.008);
  // Ears
  let ear = limb(x, y, z, 0.015, 1.13, 0.055, 0.042, 0.045, 1.275, 0.07, 0.006);
  ear = smax(ear, -limb(x, y, z, 0.065, 1.17, 0.07, 0.022, 0.072, 1.26, 0.08, 0.004), 0.012);
  d = smin(d, ear, 0.02);
  // Mane: locks swept back along the crest
  const a = Math.atan2(y - 0.72, x - 0.32);
  const crest = hypot(x - 0.32, y - 0.72);
  const sweep = a < 0 ? a + 2 * PI : a;
  if (sweep > 1.9 && sweep < 4.2) {
    const lock = 0.5 + 0.5 * sin(sweep * 34 + crest * 30 - z * 46);
    const ease = min(1, (sweep - 1.9) * 5) * min(1, (4.2 - sweep) * 2.5);
    const m = hypot((crest - 0.5) * 0.55, z * 0.85) - (0.07 + 0.013 * sqrt(lock)) * ease;
    d = smin(d, m, 0.022);
  }
  return smax(d, 0.36 - y, 0.01);
}
const mitre = (x, y, z) => {
  const t = (y - 0.99) / 0.23;
  let d = hypot(x, (y - 1.0) * (y > 1 ? 0.74 : 1), z) - (0.172 - 0.02 * max(0, t));
  const u = (x - 0.075) * 0.80 + (y - 1.08) * -0.60, v = (x - 0.075) * 0.6 + (y - 1.08) * 0.8;
  d = smax(d, -max(abs(u) - 0.021, -v - 0.07), 0.012);
  return smin(d, hypot(x, y - 1.262, z) - 0.042, 0.02);
};

function crown(g, y0, y1, count, depth, flare) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < y0) continue;
    const w = min(1, (y - y0) / (y1 - y0)), n = abs(cos((Math.atan2(z, x) * count) / 2));
    p.setXYZ(i, x * (1 + flare * w * n), y - depth * w * (1 - Math.pow(n, 0.7)), z * (1 + flare * w * n));
  }
  g.deleteAttribute('normal');
  return toCreasedNormals(g, 0.7);
}
function battlements(r0, r1, y, h, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI, w = (PI / n) * 0.66, s = new THREE.Shape();
    s.absarc(0, 0, r1, a - w, a + w, false); s.absarc(0, 0, r0, a + w, a - w, true);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 10 });
    g.rotateX(-PI / 2); g.translate(0, y, 0); out.push(clean(g));
  }
  return out;
}
function cross() {
  const a = 0.036, b = 0.105, s = new THREE.Shape();
  [[-a * 1.3, -0.1], [a * 1.3, -0.1], [a, -a], [b, -a * 1.35], [b, a * 1.35], [a, a], [a * 1.35, b], [-a * 1.35, b], [-a, a], [-b, a * 1.35], [-b, -a * 1.35], [-a, -a]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.036, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 3 });
  g.translate(0, 1.63, -0.018);
  return clean(g);
}

export function buildShapes() {
  const join = (...g) => mergeGeometries(g.flat());
  const knight = sculpt(horse, [-0.42, 0.33, -0.3], [0.46, 1.32, 0.3], 0.0105);
  knight.rotateY(PI / 2); // face away from the player who owns it
  knight.translate(0, -0.06, 0);
  const head = sculpt(mitre, [-0.22, 0.79, -0.22], [0.22, 1.34, 0.22], 0.0105);
  head.rotateY(-PI / 4);
  const all = {
    p: turned([...base(0.29, 0.36), ['curve', [[0.151, 0.36], [0.11, 0.47], [0.092, 0.6]]], [0.15, 0.612], ['bead', 0.152, 0.632, 0.02], [0.09, 0.655], ...ball(0.785, 0.158, -0.95), [0, 0.943]]),
    r: join(
      turned([...base(0.335, 0.4), ['curve', [[0.174, 0.4], [0.168, 0.55], [0.175, 0.72]]], ['bead', 0.198, 0.745, 0.022], [0.19, 0.77], ['curve', [[0.19, 0.772], [0.2, 0.81], [0.245, 0.845]]], [0.262, 0.85], [0.262, 0.965], [0.175, 0.965], [0.17, 0.9], [0, 0.89]]),
      battlements(0.178, 0.256, 0.955, 0.105, 6)),
    n: join(turned([...base(0.335, 0.32).slice(0, -1), ['curve', [[0.275, 0.175], [0.262, 0.21], [0.262, 0.25], [0.285, 0.275]]], [0.29, 0.3], [0.27, 0.32], [0, 0.325]]), knight),
    b: join(turned([...base(0.32, 0.45), ['curve', [[0.166, 0.45], [0.115, 0.58], [0.092, 0.74]]], [0.165, 0.752], ['bead', 0.167, 0.772, 0.02], [0.112, 0.795], ['bead', 0.118, 0.817, 0.018], [0.1, 0.84], [0, 0.85]]), head),
    q: join(
      crown(turned([...base(0.355, 0.5), ['curve', [[0.185, 0.5], [0.128, 0.7], [0.103, 0.96]]], [0.182, 0.972], ['bead', 0.184, 0.994, 0.022], [0.118, 1.018], ['bead', 0.132, 1.042, 0.02], [0.11, 1.066], ['curve', [[0.11, 1.068], [0.128, 1.17], [0.17, 1.27], [0.222, 1.36]]], [0.216, 1.372], [0.196, 1.368], ['curve', [[0.19, 1.36], [0.155, 1.315], [0.09, 1.3]]], [0, 1.3]], 144), 1.275, 1.36, 9, 0.05, 0.05),
      turned([['curve', [[0.165, 1.3], [0.13, 1.365], [0.06, 1.405]]], ['bead', 0.0, 1.435, 0.052], [0, 1.488]])),
    k: join(
      turned([...base(0.37, 0.52), ['curve', [[0.193, 0.52], [0.138, 0.75], [0.112, 1.05]]], [0.195, 1.062], ['bead', 0.197, 1.086, 0.024], [0.128, 1.112], ['bead', 0.143, 1.138, 0.022], [0.12, 1.164], ['curve', [[0.12, 1.166], [0.14, 1.28], [0.19, 1.41]]], ['bead', 0.192, 1.427, 0.017], ['curve', [[0.18, 1.445], [0.12, 1.495], [0.055, 1.525]]], ['bead', 0.03, 1.54, 0.02], [0, 1.56]]),
      cross()),
  };
  // The rook is the largest piece here too.
  const top = (k) => { all[k].computeBoundingBox(); return all[k].boundingBox.max.y; }; all.r.scale(1.2, (top('k') * 1.02) / top('r'), 1.2);
  for (const k in all) all[k] = mergeVertices(all[k], 1e-4); // shared corners: a fifth of the work for the graphics chip
  return all;
}

// Water on stone, shared by every piece on the board.
export const DROPS = /* glsl */`
          // Beads that stand on the stone, and heavy drops that run down it, wait a moment and run on, each with a thin wet trail behind it.
          float bead(vec3 p,float f,float few){ vec3 g=p*f,c=floor(g); float r=h13(c+3.); vec3 o=vec3(h13(c),h13(c+7.),h13(c+13.))*.4+.3; float d=length(g-c-o)/(.16+.16*r); return step(few,r)*sqrt(max(0.,1.-d*d))*(.5+.5*r); }
          float runs(vec3 p,float n,float seed){
            float r2=length(p.xz); vec2 dir=p.xz/max(r2,1e-4); float ang=(atan(dir.y,dir.x)/6.28318+.5)*n, col=floor(ang), h=h12(vec2(col,seed)); if(h<.42||r2<.02) return 0.;
            float fall=uTime*(.05+.09*h)+h*7.; fall+=.16*sin(fall*9.); // it sticks and slips
            float y=fract(p.y*.9+fall), wob=.13*sin(p.y*26.+col*5.)+.07*sin(p.y*61.+col), w=(fract(ang)-.5+wob*.6)*6.28318*r2/n;
            float head=1.-length(vec2(w/.0085,(y-.05)/.017)); float tail=(1.-abs(w)/.0045)*smoothstep(.04,.07,y)*smoothstep(.34,.07,y)*.55; return sqrt(max(0.,head))+max(0.,tail); }
          float drops(vec3 p){ return max(max(bead(p,30.,.62),.7*bead(p+3.1,57.,.7)),max(runs(p,17.,uSeed),runs(p*vec3(1.,1.07,1.)+vec3(0.,.4,0.),11.,uSeed+4.))); }`;

// ---- Wet marble ----------------------------------------------------------------------------
export function buildMaterials(time, blocks) {
  const make = (color, i) => {
    const m = new THREE.MeshPhysicalMaterial({
      roughness: color === 'w' ? 0.34 : 0.28, clearcoat: 1, clearcoatRoughness: 0.05,
    });
    const seed = { value: i * 5.37 + (color === 'w' ? 0 : 50) };
    m.customProgramCacheKey = () => 'marble-' + color;
    m.onBeforeCompile = (s) => {
      s.uniforms.uSeed = seed; s.uniforms.uTime = time; s.uniforms.tBlock = { value: blocks[color] };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vObjN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position; vObjN = normal;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vObj; varying vec3 vObjN; uniform float uSeed; uniform float uTime; uniform mat3 normalMatrix; uniform sampler3D tBlock;${HASH}
${DROPS}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 mp = vObj*1.5 + uSeed;
          vec3 stone = texture(tBlock, mp*${color === 'w' ? '1.25' : '1.'}/${BLOCK.toFixed(1)}).rgb;
          diffuseColor.rgb = stone*stone*${color === 'w' ? 'vec3(.80,.76,.68)' : '1.15'};
          // Dirt and shade gather low down and on undersides.
          float under = smoothstep(.2,-.8,normalize(vObjN).y);
          diffuseColor.rgb *= mix(1.,.55,under)*mix(.72,1.,smoothstep(0.,.22,vObj.y));`)
        .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
          { float fade = smoothstep(.022,.006,length(fwidth(vObj)));
            if(fade>0.){ vec3 on=normalize(vObjN); float e=.0016, h0=drops(vObj);
              vec3 gr=vec3(drops(vObj+vec3(e,0.,0.)),drops(vObj+vec3(0.,e,0.)),drops(vObj+vec3(0.,0.,e)))-h0;
              gr=gr/e*.005*fade; gr-=on*dot(gr,on); gr*=min(1.,.9/(length(gr)+1e-5));
              clearcoatNormal=normalize(clearcoatNormal-normalMatrix*gr); } }`);
    };
    return m;
  };
  return { w: Array.from({ length: 8 }, (_, i) => make('w', i)), b: Array.from({ length: 8 }, (_, i) => make('b', i)) };
}
