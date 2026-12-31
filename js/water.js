// The marble turns liquid where something swims in it: a small sheet of real waves over the board, worked out on the graphics card.
import * as THREE from 'three';

const SIZE = 512, PUSH = 16, STEP = 1 / 90;
// red: height, green: how fast it moves, blue: how liquid the stone is there
export function createWater(renderer, u, half) {
  const target = () => new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  let now = target(), next = target(), left = 0, owed = 0; const pushes = Array.from({ length: PUSH }, () => new THREE.Vector4()), more = Array.from({ length: PUSH }, () => new THREE.Vector4()), queue = [];
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { tPrev: { value: null }, p: { value: pushes }, m: { value: more }, n: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D tPrev; uniform vec4 p[${PUSH}],m[${PUSH}]; uniform int n;
      void main(){ float e=1./${SIZE}.; vec4 c=texture2D(tPrev,v), l=texture2D(tPrev,v-vec2(e,0.)), r=texture2D(tPrev,v+vec2(e,0.)), d=texture2D(tPrev,v-vec2(0.,e)), t=texture2D(tPrev,v+vec2(0.,e));
        float around=(l.r+r.r+d.r+t.r)*.25; c.g+=(around-c.r)*1.1; c.g*=.988; c.r=mix(c.r+c.g,around,.012)*.985; c.b=max(0.,mix(c.b,(l.b+r.b+d.b+t.b)*.25,.6)*.9925-.0004);
        vec2 at=(v*2.-1.)*${half.toFixed(2)};
        for(int i=0;i<${PUSH};i++){ if(i>=n) break; vec2 q=at-p[i].xy; float k=dot(q,q)/(p[i].z*p[i].z); if(k<9.){ c.g+=p[i].w*(1.-k)*exp(-k); c.b=max(c.b,m[i].x*exp(-k*.35)); } }
        c.r=clamp(c.r,-.12,.12); float rim=smoothstep(1.,.93,max(abs(v.x*2.-1.),abs(v.y*2.-1.))); gl_FragColor=vec4(c.rg*rim,c.b,1.); }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), cam = new THREE.Camera(), stage = new THREE.Scene(); quad.frustumCulled = false; stage.add(quad);
  u.waves = { value: now.texture }; u.wavesOn = { value: 0 };
  const wipe = () => { const was = renderer.getRenderTarget(); for (const t of [now, next]) { renderer.setRenderTarget(t); renderer.clear(); } renderer.setRenderTarget(was); left = 0; u.wavesOn.value = 0; queue.length = 0; };
  return {
    // Something of size r moves the surface at x, z; melt says how liquid the stone becomes.
    push(x, z, r, power, melt = 1) { if (!left) wipe(); left = 7; if (queue.length < 200) queue.push([x, z, r, power, melt]); },
    clear: wipe, get active() { return left > 0; },
    update(dt) {
      if (left <= 0) return; left -= dt; if (left <= 0) { wipe(); return; } u.wavesOn.value = Math.min(1, left); owed = Math.min(owed + dt, 4 * STEP); if (owed < STEP) return;
      const was = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false;
      for (; owed >= STEP; owed -= STEP) { const batch = queue.splice(0, PUSH); batch.forEach((b, i) => { pushes[i].set(b[0], b[1], b[2], b[3]); more[i].x = b[4]; }); mat.uniforms.n.value = batch.length; mat.uniforms.tPrev.value = now.texture; renderer.setRenderTarget(next); renderer.render(stage, cam); [now, next] = [next, now]; }
      u.waves.value = now.texture; renderer.setRenderTarget(was); renderer.autoClear = auto;
    },
  };
}
