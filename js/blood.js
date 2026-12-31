// Blood that behaves: drops fly by formula, land, pool, run along the joints with the rain, and leave stains.
// Also throws the stone chips and dust, which use the same drawing.
import * as THREE from 'three';
import { NOISE, noiseTexture } from './noise.js';

export const BLOOD_HALF = 5.6; // the stained area reaches this far from the middle of the board
const SIZE = 1024, MAX = 3000, SPLATS = 96, G = 6.5;
const BLOOD = 0, CHIP = 1, DUST = 2, MAGIC = 3, FIRE = 4, SMOKE = 5;

export function createBlood(renderer, scene, u) {
  // ---- The film of blood on the floor, redrawn from its own last picture ----
  const target = () => new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false });
  let now = target(), next = target();
  const flow = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { tPrev: { value: null }, uDt: { value: 0 }, uRain: u.rain, uTime: u.time, tNoise: noiseTexture },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tPrev; uniform float uDt,uRain,uTime; ${NOISE}
      // How high the wet floor is: joints are gutters, slabs are slightly uneven, all of it falls away from the middle.
      float ground(vec2 p){ float m=max(abs(p.x),abs(p.y)); vec2 f=fract(p),a=min(f,1.-f);
        float e=m<4.02?min(a.x,a.y):abs(m-4.62); e=min(e,abs(m-4.));
        return -.0030*smoothstep(.045,0.,e)+.010*vn(vec3(p*1.3,7.))+.0035*vn(vec3(p*5.,3.))-.0045*length(p); }
      void main(){ vec2 p=(vUv*2.-1.)*${BLOOD_HALF.toFixed(2)}; vec4 c=texture2D(tPrev,vUv); float px=1./${SIZE}.;
        vec4 l=texture2D(tPrev,vUv-vec2(px,0.)),r=texture2D(tPrev,vUv+vec2(px,0.)),d=texture2D(tPrev,vUv-vec2(0.,px)),t=texture2D(tPrev,vUv+vec2(0.,px));
        float around=max(c.r,max(max(l.r,r.r),max(d.r,t.r)));
        if(around<.0015&&c.g<.002){ gl_FragColor=vec4(0.); return; }
        float e=.012; vec2 slope=vec2(ground(p+vec2(e,0.))-ground(p-vec2(e,0.)),ground(p+vec2(0.,e))-ground(p-vec2(0.,e)))/(2.*e);
        // Thick blood pushes outwards, everything runs downhill, a thin film sticks to the stone
        vec2 v=-slope*9.-vec2(r.r-l.r,t.r-d.r)*.13; float s=length(v); v*=min(1.,.34/(s+1e-5));
        v*=smoothstep(.015,.30,around)*(.55+.45*uRain);
        vec4 b=texture2D(tPrev,vUv-v*uDt/${(BLOOD_HALF * 2).toFixed(2)});
        float wet=mix(b.r,(l.r+r.r+d.r+t.r)*.25,.035);
        float patter=h12(floor(p*24.)+floor(uTime*7.)); // each drop of rain thins it where it lands
        wet*=exp(-uDt*(.028+uRain*(.045+.55*step(.965,patter))));
        float soaked=max(c.g,0.); float pores=.25+.75*vn(vec3(p*9.,1.))*1.3*(.6+.8*vn(vec3(p*31.,5.))); // stone drinks unevenly
        soaked+=max(0.,min(wet*.6,.75)*pores-soaked)*(1.-exp(-uDt*.55)); soaked*=exp(-uDt*.007*(1.+uRain));
        gl_FragColor=vec4(max(wet-.0004,0.),soaked,0.,1.); }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flow), cam = new THREE.Camera();
  quad.frustumCulled = false;
  const splatGeo = new THREE.InstancedBufferGeometry();
  splatGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); splatGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const sA = new THREE.InstancedBufferAttribute(new Float32Array(SPLATS * 4), 4), sB = new THREE.InstancedBufferAttribute(new Float32Array(SPLATS * 4), 4);
  splatGeo.setAttribute('a', sA); splatGeo.setAttribute('b', sB);
  const splat = new THREE.Mesh(splatGeo, new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, uniforms: { tNoise: noiseTexture },
    vertexShader: `attribute vec4 a,b; varying vec2 q; varying vec4 vB; void main(){ q=position.xy*1.5; vB=b; vec2 d=vec2(cos(b.y),sin(b.y));
      vec2 o=q*a.z*vec2(1.+b.z,1.); vec2 p=a.xy+d*o.x+vec2(-d.y,d.x)*o.y; gl_Position=vec4(p/${BLOOD_HALF.toFixed(2)},0.,1.); }`,
    fragmentShader: `varying vec2 q; varying vec4 vB; ${NOISE}
      void main(){ float an=atan(q.y,q.x),r=length(q); float edge=.62+.55*(vn(vec3(cos(an)*2.2,sin(an)*2.2,vB.w))-.4)+.35*pow(vn(vec3(cos(an)*6.,sin(an)*6.,vB.w+9.)),3.);
        float v=smoothstep(edge,edge*.55,r)*vB.x; gl_FragColor=vec4(v,v*.10,0.,0.); }`,
  }));
  splat.frustumCulled = false;
  const stage = new THREE.Scene(); stage.add(quad);
  const drops = new THREE.Scene(); drops.add(splat);
  let queue = [], alive = 0, wait = 0;

  function step(dt) {
    if (!queue.length && alive <= 0) return;
    if (queue.length) alive = 150; // seconds until even a deep stain has stopped changing
    alive -= dt;
    const old = renderer.getRenderTarget(), auto = renderer.autoClear;
    renderer.autoClear = false;
    flow.uniforms.tPrev.value = now.texture; flow.uniforms.uDt.value = dt;
    renderer.setRenderTarget(next); renderer.render(stage, cam);
    const batch = queue.splice(0, SPLATS);
    if (batch.length) {
      batch.forEach((s, i) => { sA.setXYZW(i, s.x, s.z, s.size, 0); sB.setXYZW(i, s.amount, s.angle, s.stretch, Math.random() * 50); });
      sA.needsUpdate = sB.needsUpdate = true; splatGeo.instanceCount = batch.length;
      renderer.render(drops, cam);
    }
    renderer.setRenderTarget(old); renderer.autoClear = auto;
    [now, next] = [next, now]; u.blood.value = now.texture;
  }
  for (const t of [now, next]) { renderer.setRenderTarget(t); renderer.clear(); }
  renderer.setRenderTarget(null); u.blood.value = now.texture;

  // ---- What flies through the air ----
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), V = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), K = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  for (const x of [A, V, K]) x.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < MAX; i++) A.setW(i, -99);
  g.setAttribute('a', A); g.setAttribute('v', V); g.setAttribute('k', K); g.instanceCount = MAX;
  const clock = { value: 0 };
  const flying = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, uniforms: { uClock: clock, tNoise: noiseTexture },
    vertexShader: `attribute vec4 a,v,k; uniform float uClock; varying vec2 q; varying vec3 vK; varying float back,seed;
      void main(){ q=position.xy; seed=k.w; float t=uClock-a.w; vK=vec3(k.x,t/k.y,k.z); gl_Position=vec4(2.,2.,2.,1.); if(t<0.||t>k.y) return;
        bool dust=k.x>1.5; float air=dust?(k.x>2.5&&k.x<3.5?1.2:2.6):.0; float m=dust?(1.-exp(-air*t))/air:t; vec3 vel=dust?v.xyz*exp(-air*t):v.xyz-vec3(0.,${G.toFixed(1)}*t,0.);
        bool light=k.x>2.5&&k.x<4.5, spark=light&&k.x<3.5; float y=vK.y;
        vec3 p=a.xyz+v.xyz*m-(dust?vec3(0.,-.03*t,0.):vec3(0.,${(G / 2).toFixed(2)}*t*t,0.));
        // Embers and flames are carried about by the hot air
        if(light){ float s=seed*61., e=spark?.075*y*(1.-y)*3.*min(1.,length(v.xyz)*2.+.35):.10*y; vec3 w=vec3(sin(s+t*9.+a.y*7.),sin(s*1.7+t*7.),cos(s*2.3+t*8.+a.x*7.)), w2=vec3(cos(s+t*9.+a.y*7.)*9.,cos(s*1.7+t*7.)*7.,-sin(s*2.3+t*8.+a.x*7.)*8.); p+=w*e; vel+=w2*e; if(!spark){ p.y+=.55*t*t+.12*t; vel.y+=1.1*t+.12; } else p.y+=.10*t*t; }
        vec4 c=viewMatrix*vec4(p,1.); vec2 dir=(viewMatrix*vec4(vel,0.)).xy; float sp=length(dir); dir=sp>1e-3?dir/sp:vec2(0.,1.);
        float size=v.w*(spark?(.42+.35*fract(seed*17.))*(1.-.75*y):!dust?1.:k.x>3.5&&k.x<4.5?1.+1.7*sqrt(y):dust?1.+3.2*sqrt(vK.y):1.); float len=spark?1.+min(sp*1.9,5.):light?1.15+min(sp*.35,1.1):dust?1.:k.x>.5?1.:1.+min(sp*.75,2.6);
        c.xy+=dir*position.y*size*len+vec2(-dir.y,dir.x)*position.x*size; gl_Position=projectionMatrix*c;
        back=pow(max(dot(normalize(p-cameraPosition),normalize(vec3(-7.5,11.,-10.5))),0.),3.); }`,
    fragmentShader: `varying vec2 q; varying vec3 vK; varying float back,seed; ${NOISE}
      void main(){ float r=length(q),puff=1.; vec4 c;
        // Clouds are ragged, not round
        if(vK.x>1.5&&(vK.x<2.5||vK.x>3.5)){ float n=.65*vn(vec3(q*1.7+seed*40.,seed*9.+vK.y))+.35*vn(vec3(q*4.6-seed*30.,seed*7.)); puff=smoothstep(.12,.62,n+.35-r*.62); }
        if(vK.x<.5){ float s=smoothstep(1.,.55,r); vec3 n=vec3(q,sqrt(max(0.,1.-r*r))); float hi=pow(max(dot(n,normalize(vec3(-.35,.65,.7))),0.),24.);
          c=vK.z>.5?vec4(mix(vec3(.16,.30,.34),vec3(.86,.96,1.),pow(1.-n.z,1.5)+.35*back+.12)+hi*2.,s*.85):vec4(mix(vec3(.045,.001,.001),vec3(.17,.004,.003),n.z*.6+back)+hi*.30,s); }
        else if(vK.x<1.5){ float s=step(max(abs(q.x)*(1.+.3*q.y),abs(q.y)),.8); c=vec4(mix(vec3(.05,.10,.08),vec3(.55,.52,.45),vK.z)*(.55+.45*q.y),s); }
        else if(vK.x>2.5&&vK.x<3.5){ float s=smoothstep(1.,.75,r), hot=exp(-r*r*26.)*(1.-.7*vK.y), fl=.55+.45*sin(seed*90.+vK.y*(20.+30.*seed)); vec3 h=vK.z<.5?vec3(.12,2.3,1.1):mix(vec3(3.2,1.35,.30),vec3(2.4,.45,.06),vK.y); c=vec4((h*exp(-r*r*5.)+vec3(3.2,2.9,2.4)*hot)*s*fl*(1.-vK.y*vK.y)*1.2,0.); c.a=min(.6,dot(c.rgb,vec3(.16))); }
        else if(vK.x>3.5&&vK.x<4.5){ float n=vn(vec3(q*vec2(2.1,1.2)-vec2(0.,vK.y*2.6)+seed*31.,seed*9.))*.65+vn(vec3(q*vec2(5.,3.)-vec2(0.,vK.y*5.)-seed*17.,seed*5.))*.35, heat=clamp((1.25-r*1.15)*(n*1.5+.15)-vK.y*.85,0.,1.); vec3 col=mix(vec3(1.1,.10,.01),vec3(2.4,.72,.07),smoothstep(.08,.35,heat)); col=mix(col,vec3(2.9,2.0,.85),smoothstep(.45,.95,heat)); float s=smoothstep(.02,.22,heat)*smoothstep(1.,.75,r); c=vec4(col*s*.85,s*.72); }
        else if(vK.x>4.5) c=vec4(vec3(.16,.155,.15)+back*.5,smoothstep(1.,.0,r)*.55*puff*(1.-vK.y)*smoothstep(0.,.05,vK.y));
        else c=vec4(vec3(.42,.43,.41)+back*.8,smoothstep(1.,.0,r)*.17*puff*(1.-vK.y)*smoothstep(0.,.08,vK.y));
        bool glow=vK.x>2.5&&vK.x<4.5; if(glow?dot(c.rgb,vec3(1.))<.01:c.a<.01) discard; gl_FragColor=c;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        if(!glow) gl_FragColor.rgb*=gl_FragColor.a; // light is added to the picture, matter covers it
      }`,
  }));
  flying.frustumCulled = false; flying.renderOrder = 4; scene.add(flying);
  let head = 0, landing = [];
  const throwOne = (kind, p, v, size, life, shade = 0) => {
    A.setXYZW(head, p.x, p.y, p.z, clock.value); V.setXYZW(head, v.x, v.y, v.z, size); K.setXYZW(head, kind, life, shade, Math.random());
    A.needsUpdate = V.needsUpdate = K.needsUpdate = true; head = (head + 1) % MAX;
  };
  const r = (a) => (Math.random() - 0.5) * 2 * a, v = new THREE.Vector3();

  const api = {
    meshes: [flying], on: true,
    // A burst or a jet: count drops from p along dir. spread 0 is a thin jet, 1 goes everywhere.
    spray(p, dir, { count = 40, speed = 2.4, spread = 0.35, size = 0.013, amount = 0.5 } = {}) {
      if (!api.on) return;
      for (let i = 0; i < count; i++) {
        const k = speed * (0.35 + 0.9 * Math.random() ** 0.7); v.copy(dir).multiplyScalar(k); v.x += r(spread * k); v.y += r(spread * k); v.z += r(spread * k);
        const big = size * (0.25 + 1.0 * Math.random() ** 2.2), t = (v.y + Math.sqrt(v.y * v.y + 2 * G * Math.max(0.01, p.y))) / G;
        throwOne(BLOOD, p, v, big, t);
        landing.push({ at: clock.value + t, x: p.x + v.x * t, z: p.z + v.z * t, size: big * (2.2 + 2.4 * Math.random()), amount: amount * (0.35 + 0.65 * Math.random()), angle: Math.atan2(v.z, v.x), stretch: Math.min(3, Math.hypot(v.x, v.z) * 0.8) });
      }
    },
    pool(x, z, size, amount) { if (api.on) queue.push({ x, z, size, amount, angle: Math.random() * 6.28, stretch: Math.random() * 0.4 }); },
    chips(p, count, speed, ivory) { for (let i = 0; i < count; i++) { v.set(r(1), 0.4 + Math.random(), r(1)).multiplyScalar(speed * (0.3 + Math.random())); throwOne(CHIP, p, v, 0.006 + 0.017 * Math.random() ** 3, (v.y + Math.sqrt(v.y * v.y + 2 * G * Math.max(0.01, p.y))) / G, ivory ? 1 : 0); } },
    dust(p, count, speed, size = 0.12) { for (let i = 0; i < count; i++) { const o = new THREE.Vector3(p.x + r(0.12), Math.max(0.05, p.y + r(0.25)), p.z + r(0.12)); v.set(r(1), 0.15 + r(0.35), r(1)).multiplyScalar(speed); throwOne(DUST, o, v, size * (0.6 + 0.8 * Math.random()), 0.9 + Math.random() * 1.1); } },
    // Sparks of magic; hue 0 is green, 1 is gold. in > 0 draws them towards the point.
    magic(p, count, speed, hue, { size = 0.014, life = 0.6, gather = 0 } = {}) { for (let i = 0; i < count; i++) { v.set(r(1), r(1), r(1)).normalize(); const o = p.clone(); if (gather) { o.addScaledVector(v, gather); v.multiplyScalar((-gather * 1.75) / life); } else v.multiplyScalar(speed * (0.2 + Math.random())); throwOne(MAGIC, o, v, size * (0.5 + Math.random()), life * (0.6 + 0.6 * Math.random()), hue); } },
    fire(p, dir, count, speed) { for (let i = 0; i < count; i++) { v.copy(dir).multiplyScalar(speed * Math.random()); v.x += r(speed * 0.16); v.y += r(speed * 0.16); v.z += r(speed * 0.16); throwOne(FIRE, p, v, 0.035 + 0.06 * Math.random(), 0.14 + 0.36 * Math.random()); } },
    water(p, dir, count, speed, spread, size = 0.02) { size *= 0.6; if (count > 6) count = Math.round(count * 1.5); for (let i = 0; i < count; i++) { v.copy(dir).multiplyScalar(speed * (0.75 + 0.35 * Math.random())); v.x += r(spread); v.y += r(spread); v.z += r(spread); throwOne(BLOOD, p, v, size * (0.4 + Math.random()), Math.min(1.2, (v.y + Math.sqrt(v.y * v.y + 2 * G * Math.max(0.01, p.y))) / G), 1); } for (let i = 0; i < count / 14; i++) { v.copy(dir).multiplyScalar(speed * 0.55 * Math.random()); v.x += r(spread * 0.8); v.z += r(spread * 0.8); throwOne(DUST, p, v, 0.05 + size * 7 * Math.random(), 0.5 + 0.7 * Math.random()); } }, // the finest drops hang in the air as mist
    smoke(p, dir, count, speed, size = 0.1) { for (let i = 0; i < count; i++) { v.copy(dir).multiplyScalar(speed * Math.random()); v.x += r(speed * 0.25); v.y += r(speed * 0.25) + 0.12; v.z += r(speed * 0.25); throwOne(SMOKE, p, v, size * (0.6 + 0.8 * Math.random()), 1 + 1.6 * Math.random()); } },
    clear() { api.sea?.clear(); queue = []; landing = []; alive = 0; for (const t of [now, next]) { renderer.setRenderTarget(t); renderer.setClearColor(0, 0); renderer.clear(); } renderer.setRenderTarget(null); },
    speed: 1,
    update(dt) {
      dt = Math.min(dt, 0.05) * api.speed; clock.value += dt;
      if (landing.length) landing = landing.filter((l) => (l.at <= clock.value ? (queue.push(l), false) : true));
      api.sea?.update(dt);
      wait += dt; if (wait > 1 / 45 || queue.length) { step(Math.min(wait, 0.05)); wait = 0; }
    },
  };
  return api;
}
