// A night valley made of pixels: cubes for the land, and living pictures from the pixelfx library (MIT, see js/pixelfx) for fire, water, sky and creatures.
import * as THREE from 'three';

const PI = Math.PI, vec = (...a) => new THREE.Vector3(...a), rnd = (a, b) => a + (b - a) * Math.random(), pick = (l) => l[Math.floor(Math.random() * l.length)];
// file, width, height, and the point it stands on
const LIVE = { brazier: ['fire/brazier', 112, 148, 56, 136], campfire: ['fire/campfire', 128, 128, 64, 112], waterfall: ['water/waterfall', 144, 136, 72, 118], clouds: ['weather/clouds', 320, 180, 160, 180], aurora: ['weather/aurora', 320, 180, 160, 180], fireflies: ['weather/fireflies', 320, 180, 160, 170], bat: ['critters/bat', 112, 80, 56, 40], ghost: ['critters/ghost', 96, 100, 48, 90], wisp: ['critters/wisp', 128, 104, 64, 96], portal: ['arcane/portal', 152, 116, 76, 106], 'big-explosion': ['explosions/big-explosion', 360, 300, 180, 262], 'small-explosion': ['explosions/small-explosion', 300, 240, 150, 196], 'crit-hit': ['impacts/crit-hit', 216, 136, 84, 106], 'ground-slam': ['impacts/ground-slam', 288, 208, 144, 164] };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const hill = (x, z) => { const f = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, s = (t) => t * t * (3 - 2 * t), m = (p, q, t) => p + (q - p) * t; return m(m(hash(i, j), hash(i + 1, j), s(u)), m(hash(i, j + 1), hash(i + 1, j + 1), s(u)), s(v)); }; return 0.65 * f(x * 0.35, z * 0.35) + 0.35 * f(x * 0.9 + 9, z * 0.9); };

// Tiles painted pixel by pixel: 16 to a metre.
function ground() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), img = g.createImageData(N, N), D = img.data, put = (x, y, h, a = 255) => { const i = (y * N + x) * 4; D[i] = h >> 16; D[i + 1] = (h >> 8) & 255; D[i + 2] = h & 255; D[i + 3] = a; };
  const GRASS = [0x1c4a34, 0x25603c, 0x2f7a43, 0x163c30], STONE = [0x59607a, 0x6b7390, 0x4a4f68, 0x7d86a4], DIRT = [0x5a3f38, 0x6d4c3e, 0x493330];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = (x - N / 2) / 16, Z = (y - N / 2) / 16, r = Math.max(Math.abs(X), Math.abs(Z)), path = Math.min(Math.abs(X), Math.abs(Z)) + 0.35 * (hill(X * 2, Z * 2) - 0.5), h = hash(x, y); let col; if (r < 4.62) { put(x, y, 0, 0); continue; } // the real board lies here
    if (r < 6.1 + 0.5 * hill(X * 3, Z * 3) || (path < 0.85 && r < 11)) { // paving: stones of different length, moss in the joints
      const row = Math.floor(y / 10), off = (row * 7) % 16, bx = Math.floor((x + off) / 16), ex = (x + off) % 16, ey = y % 10, k = hash(bx, row); col = ex === 0 || ey === 0 ? (h < 0.3 ? 0x1c4a34 : 0x2b2d42) : ex === 1 || ey === 1 ? STONE[k > 0.5 ? 3 : 1] : ex === 15 || ey === 9 ? STONE[2] : STONE[h < 0.1 ? 2 : k > 0.72 ? 1 : 0]; if (k < 0.1 && h < 0.45) col = GRASS[1];
    } else if (path < 1.25 && r < 11) col = DIRT[Math.floor(h * 3)];
    else { const n = hill(X * 1.6, Z * 1.6); col = GRASS[n > 0.62 ? 2 : n > 0.42 ? 1 : n > 0.3 ? 0 : 3]; if (h < 0.09) col = GRASS[2]; if (h > 0.985 && n > 0.45) col = pick([0xf4e285, 0xe86a92, 0xcfe8ff, 0xe86a92]); if (hash(x, Math.floor(y / 3)) < 0.06) col = 0x3f9a4c; }
    put(x, y, col);
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.anisotropy = 4; return t;
}
// A tile of 16 by 16 points for the sides of the cubes: light from above left, a dark lower edge.
function tile(speck) { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let v = 200 + (hash(x * 3 + speck, y * 5) < 0.28 ? -34 : 0) + (hash(x + 40, y + speck) < 0.12 ? 34 : 0); if (y === 0 || x === 0) v += 34; if (y === 15 || x === 15) v -= 62; v = Math.max(0, Math.min(255, v)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 1, 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; }

export function valley(api) {
  const g = new THREE.Group(), o = new THREE.Object3D(), col = new THREE.Color(), cubes = [[], []];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), new THREE.MeshStandardMaterial({ map: ground(), roughness: 0.95, alphaTest: 0.5 })); floor.rotation.x = -PI / 2; floor.position.y = 0.004; floor.receiveShadow = true;
  g.add(floor);
  const cube = (x, y, z, sx, sy, sz, c, kind = 0) => cubes[kind].push([x, y, z, sx, sy, sz, c]);
  // Terraces of rock with grass on top, open towards the four paths; behind them mountains.
  const open = (x, z) => Math.min(Math.abs(x), Math.abs(z)) < 1.6, S = 0.8, fall = [[-4.6, -11.4, 0], [11.4, 4.6, -PI / 2]];
  for (let i = -22; i <= 22; i++) for (let j = -22; j <= 22; j++) { const x = i * S, z = j * S, r = Math.max(Math.abs(x), Math.abs(z)) * 0.6 + Math.hypot(x, z) * 0.4; if (r < 9.6 || r > 17.4 || (open(x, z) && r < 13)) continue; if (fall.some(([a, b]) => Math.hypot(x - a, z - b) < 1.7)) continue;
    const h = Math.max(0, Math.round((((r - 9.6) * 0.34) + (hill(x + 30, z) - 0.42) * 2.6) / 0.4) * 0.4); if (h < 0.3) continue; const k = 0.8 + 0.35 * hash(i, j); cube(x, h / 2, z, S, h, S, [0.20 * k, 0.21 * k, 0.32 * k]); const snow = h > 3.4; cube(x, h + 0.07, z, S * 1.02, 0.15, S * 1.02, snow ? [0.66, 0.74, 0.92] : [0.07 * k, 0.27 * k, 0.13 * k], 1); if (!snow && hash(j, i) > 0.8) cube(x + rnd(-0.2, 0.2), h + 0.24, z + rnd(-0.2, 0.2), 0.12, 0.2, 0.12, pick([[0.8, 0.12, 0.3], [0.9, 0.7, 0.15], [0.35, 0.6, 1]]), 1); }
  // Trees: a stem of blocks and a crown that thins out towards its edge.
  const tree = (x, z, s, kind) => { const y0 = 0, H = Math.round(4 + 3 * Math.random()), q = 0.3 * s; for (let i = 0; i < H; i++) cube(x + (i > H - 3 ? q * 0.3 : 0), y0 + (i + 0.5) * q, z, q * (i ? 0.9 : 1.5), q, q * (i ? 0.9 : 1.5), [0.16, 0.085, 0.065]);
    if (kind === 'pine') for (let i = 0; i < 9; i++) { const w = Math.max(1, Math.round((9 - i) * 0.55 + (i % 3 === 0 ? 1 : 0))); for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (Math.abs(a) + Math.abs(b) <= w + 0.5 && (Math.abs(a) + Math.abs(b) > w - 2 || i === 8) && Math.random() < 0.94) { const k = 0.75 + 0.5 * Math.random(); cube(x + a * q, y0 + (H * 0.5 + i) * q, z + b * q, q, q, q, [0.035 * k, 0.17 * k, 0.13 * k], 1); } }
    else { const R = 3.1 + Math.random(), hue = kind === 'pink' ? [0.62, 0.13, 0.28] : [0.07, 0.27, 0.10]; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (let c = -3; c <= 3; c++) { const d = Math.hypot(a, b, c * 1.25) + 0.7 * hash(a * 7 + x, b * 11 + c * 3); if (d > R || d < R - 1.35) continue; const k = 0.7 + 0.16 * (c + 2) + 0.3 * Math.random(); cube(x + a * q, y0 + (H + 1.5 + c) * q, z + b * q, q, q, q, hue.map((v) => v * k), 1); } } };
  const spots = [[-8.3, -8, 'pink'], [8.4, -8.3, 'pine'], [-8.6, 7.9, 'pine'], [8.2, 8.5, 'pink'], [-9, -3.4, 'pine'], [9, -3.6, 'oak'], [-9, 4, 'oak'], [8.9, 2.4, 'pine'], [-3.6, 9, 'pine'], [3.9, 9.1, 'oak'], [4.2, -9, 'pine'], [-7, -9.4, 'oak']]; for (const [x, z, k] of spots) tree(x + rnd(-0.3, 0.3), z + rnd(-0.3, 0.3), rnd(0.85, 1.2), k);
  // Four gates of old stone where the paths leave, and a pillar with a fire bowl on every corner of the terrace.
  for (let s = 0; s < 4; s++) { const a = (s * PI) / 2, at = (x, y, z, w, h, d, c) => { const c1 = Math.cos(a), s1 = Math.sin(a), turn = s % 2; cube(x * c1 + z * s1, y, z * c1 - x * s1, turn ? d : w, h, turn ? w : d, c); }, st = () => { const k = rnd(0.85, 1.2); return [0.27 * k, 0.28 * k, 0.40 * k]; };
    for (const q of [-1.5, 1.5]) { for (let i = 0; i < 6; i++) at(q, 0.22 + i * 0.44, -9.2, 0.5, 0.44, 0.5, st()); at(q, 0.1, -9.2, 0.8, 0.24, 0.8, st()); } for (let i = -4; i <= 4; i++) if (!(s === 1 && i > 1)) at(i * 0.47, 2.84 + (Math.abs(i) === 4 ? 0.14 : 0), -9.2, 0.47, 0.42, 0.66, i % 2 ? [0.42, 0.06, 0.09] : [0.5, 0.09, 0.1]); }
  const bowls = [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]]; for (const [x, z] of bowls) { cube(x, 0.14, z, 0.9, 0.28, 0.9, [0.3, 0.31, 0.43]); cube(x, 0.52, z, 0.56, 0.5, 0.56, [0.24, 0.25, 0.36]); cube(x, 0.83, z, 0.78, 0.14, 0.78, [0.34, 0.35, 0.48]); const l = new THREE.PointLight(0xff8a35, 11, 6.5, 1.7); l.position.set(x * 0.95, 2, z * 0.95); g.add(l); }
  const maps = [tile(1), tile(7)], geo = new THREE.BoxGeometry(1, 1, 1); cubes.forEach((list, kind) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: maps[kind], roughness: 0.95 }), list.length); list.forEach(([x, y, z, a, b, c, h], i) => { o.position.set(x, y, z); o.scale.set(a, b, c); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.setRGB(...h)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); });

  // ---- Living pictures ----
  let live = [], shots = [], turn = 0, ids = 0; const eye = vec(), byId = new Map(), painter = new Worker(new URL('./pixel-worker.js', import.meta.url), { type: 'module' });
  painter.onmessage = ({ data }) => { const p = byId.get(data.id); if (!p) return; if (data.failed) { console.warn('A picture of the pixel world could not be drawn.', data.failed); p.done = true; return; } p.tex.image.data.set(new Uint8Array(data.bytes)); p.tex.needsUpdate = true; p.waiting = false; p.done = data.done; p.mesh.visible = true; };
  class Picture { // one effect on a flat card. m: metres per point
    constructor(name, m, { x = 0, y = 0, z = 0, face = true, ry = 0, opts = {}, bright = 1.5, fps = 12, geometry, light = 1, move } = {}) {
      const [file, w, h, ox, oy] = LIVE[name]; Object.assign(this, { id: ++ids, face, fps, move, owed: 0, done: false, waiting: false }); byId.set(this.id, this);
      this.tex = new THREE.DataTexture(new Uint8Array(w * h * 4), w, h); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter;
      let G = geometry; if (!G) { G = new THREE.PlaneGeometry(w * m, h * m).translate((w / 2 - ox) * m, (oy - h / 2) * m, 0); const uv = G.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, 1 - uv.getY(i)); }
      this.mesh = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, color: new THREE.Color(bright, bright, bright) })); this.mesh.position.set(x, y, z); this.mesh.rotation.y = ry; this.mesh.renderOrder = 2; this.mesh.visible = false; this.mesh.frustumCulled = false; g.add(this.mesh); this.first = { name: file, opts, light }; this.draw(0.02);
    }
    draw(dt) { this.waiting = true; painter.postMessage({ id: this.id, dt, ...this.first }); this.first = null; }
    update(dt) { this.move?.(this, dt); if (this.face) { const p = this.mesh.position; this.mesh.rotation.y = Math.atan2(eye.x - p.x, eye.z - p.z); } this.owed += dt; }
    end() { byId.delete(this.id); painter.postMessage({ id: this.id, end: true }); this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.tex.dispose(); }
  }
  const sky = (a, w, h, y) => { const G = new THREE.CylinderGeometry(30, 30, h, 24, 1, true, a - w / 2, w).translate(0, y, 0), uv = G.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i)); return G; };
  const add = (...a) => live.push(new Picture(...a));
  for (const a of [0, PI]) { add('aurora', 1, { geometry: sky(a, 1.72, 20, 11), face: false, bright: 0.9, fps: 8, opts: { seed: a ? 3 : 1 } }); add('clouds', 1, { geometry: sky(a + PI / 2, 1.42, 19, 10.5), face: false, bright: 0.9, fps: 6, opts: { seed: a ? 5 : 2 } }); }
  for (const [x, z] of bowls) add('brazier', 0.0135, { x, y: 0.9, z, bright: 2, opts: { seed: x + 2 * z + 30 } });
  add('campfire', 0.018, { x: 3.4, y: 0.02, z: -7.6, bright: 2 }); add('campfire', 0.018, { x: -3.4, y: 0.02, z: 7.6, bright: 2, opts: { seed: 4 } });
  for (const [x, z, ry] of fall) add('waterfall', 0.031, { x, y: 0.25, z, ry, face: false, bright: 1.25, light: 0.8 });
  add('portal', 0.02, { x: 9.2, y: 0.1, z: 0, ry: -PI / 2, face: false, bright: 1.7 });
  for (const [x, z] of [[-7.6, -5], [7.4, 5.6], [-5, 8.2], [6, -8]]) add('fireflies', 0.0125, { x, y: 0.06, z, bright: 1.5, fps: 10, opts: { seed: Math.round(x * 3 + 60) } });
  for (const i of [0, 1, 2]) add('bat', 0.013, { bright: 1.5, fps: 15, opts: { seed: i + 1 }, move(p) { const t = api.u.time.value * (0.32 + 0.06 * i) + i * 2.1; p.mesh.position.set(Math.cos(t) * (9 + i), 5.2 + 0.7 * i + 0.5 * Math.sin(t * 3), Math.sin(t) * (9 + i)); } });
  add('ghost', 0.013, { bright: 1.3, move(p) { const t = api.u.time.value * 0.09; p.mesh.position.set(-8 + 0.8 * Math.sin(t * 3), 0.05, 6 * Math.sin(t)); } });
  for (const i of [0, 1]) add('wisp', 0.012, { bright: 1.8, opts: { seed: i + 5 }, move(p) { const t = api.u.time.value * 0.13 + i * 3; p.mesh.position.set(Math.cos(t) * 5.7, 0.5 + 0.2 * Math.sin(t * 5), Math.sin(t) * 5.7); } });
  return {
    group: g, ledge: [vec(0, 3.06, -9.2), vec(0, 3.06, 9.2), vec(-9.2, 3.06, 0)],
    // A blow is answered by a pixel explosion, as large as the blow was hard.
    shout(p, force) { if (shots.length > 5) return; const [n, m, y] = force < 0.75 ? ['crit-hit', 0.012, 0] : force < 1.25 ? ['small-explosion', 0.0115, -0.75] : ['big-explosion', 0.0125, -0.95], s = new Picture(n, m, { x: p.x, y: Math.max(0.02, p.y + y), z: p.z, bright: 1.7, fps: 24, opts: { seed: Math.floor(Math.random() * 99) } }); s.mesh.renderOrder = 5; s.mesh.material.depthTest = false; shots.push(s); if (force >= 1.25) { const q = new Picture('ground-slam', 0.009, { x: p.x, y: 0.03, z: p.z, bright: 1.4, fps: 20 }); shots.push(q); } },
    update(dt, calm) {
      eye.copy(api.camera.position);
      for (const s of live) if (!calm || !s.move) s.update(calm ? 0 : dt); else s.update(0);
      // Only a few pictures are asked for in one frame, so the work is spread evenly.
      let left = 3; for (let i = 0; i < live.length && left; i++) { const s = live[(turn + i) % live.length]; if (s.waiting || s.owed < 1 / s.fps) continue; s.draw(Math.min(s.owed, 0.25)); s.owed = 0; left--; if (left === 0) turn = (turn + i + 1) % live.length; }
      shots = shots.filter((s) => { s.update(dt); if (!s.waiting && !s.done && s.owed >= 1 / s.fps) { s.draw(s.owed); s.owed = 0; } if (!s.done) return true; s.end(); return false; });
    },
    get shots() { return shots.length; },
  };
}
// The picture is drawn again in large points with few colours, a dark line round everything that stands, and a pattern of points where two colours meet.
const PALETTE = [0x07070f, 0x12122a, 0x1e2145, 0x2e3566, 0x475390, 0x6c7fbe, 0x9db4e4, 0xd6e6ff, 0xffffff, 0x0d2024, 0x123a34, 0x1b5a40, 0x2c8249, 0x58b04f, 0xa3d65c, 0xe6f58c, 0x1d5f78, 0x2f97a8, 0x6fd6cc, 0x23101c, 0x4a1626, 0x8a1c2c, 0xd12f38, 0xf4683c, 0xfba23f, 0xffd75e, 0xfff3b8, 0x3a231f, 0x6a4030, 0x9c6a45, 0xcf9c68, 0xf0cfa0, 0x55507a, 0x8a84a6, 0xbdb8cc, 0x6a2a7c, 0xb0489e, 0xf088b8, 0x8d877c, 0xc9c2b4];
const lin = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => (v / 255).toFixed(3)).join(',');
export const PIXELS = (SHAPE) => `${SHAPE}
  const int N=${PALETTE.length}; const vec3 PAL[N]=vec3[N](${PALETTE.map((h) => `vec3(${lin(h)})`).join(',')});
  float bayer(vec2 p){ ivec2 q=ivec2(mod(p,4.)); int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[q.y*4+q.x])+.5)/16.; }
  float way(vec3 a,vec3 b){ vec3 d=(a-b)*vec3(.9,1.15,.8); float l=lum(a)-lum(b); return dot(d,d)+1.6*l*l; }
  void main(){
    vec2 cell=floor(gl_FragCoord.xy), px=2./uSize, mid=vUv; vec3 c=texture2D(tDiffuse,mid).rgb*.5; vec2 h=px*.27; c+=(texture2D(tDiffuse,mid+h).rgb+texture2D(tDiffuse,mid-h).rgb+texture2D(tDiffuse,mid+vec2(h.x,-h.y)).rgb+texture2D(tDiffuse,mid+vec2(-h.x,h.y)).rgb)*.125;
    c=clamp(c,0.,1.); float g=lum(c); c=mix(vec3(g),c,1.32); c=clamp(pow(max(c,0.),vec3(.86))*1.08,0.,1.);
    float a1=9.,a2=9.; vec3 one=PAL[0],two=PAL[0]; for(int i=0;i<N;i++){ float d=way(c,PAL[i]); if(d<a1){ a2=a1; two=one; a1=d; one=PAL[i]; } else if(d<a2){ a2=d; two=PAL[i]; } }
    vec3 ab=two-one; float t=clamp(dot(c-one,ab)/max(dot(ab,ab),1e-4),0.,.5); vec3 o=(t>bayer(cell)*.5+.10&&a2<.09)?two:one;
    float d=far(mid),e1=far(mid+vec2(px.x,0.)),e2=far(mid-vec2(px.x,0.)),e3=far(mid+vec2(0.,px.y)),e4=far(mid-vec2(0.,px.y)); float gap=max(max(e1,e2),max(e3,e4))-d; vec2 b=bend(mid,px);
    if(gap>.05*d+.10&&d<24.&&(c.r+c.g<1.6||c.b>.7)) o=mix(o,PAL[0],.86); else if(max(b.x,b.y)>.035&&d<14.) o=min(vec3(1.),o*1.28+.03); else if(min(b.x,b.y)<-.045&&d<14.) o*=.62;
    vec2 v=vUv-.5; o*=1.-.28*smoothstep(.45,1.,dot(v,v)*2.2); gl_FragColor=vec4(o,1.); }`;
