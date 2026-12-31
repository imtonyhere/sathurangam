// The ways the whole picture can be drawn: real (nothing here), a printed comic, and letters of a typewriter.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { letterTexture } from './worlds.js';
import { PIXELS } from './pixel.js';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
// Shapes are found from the distance of every point, not from its colour, so the lines follow the statues.
const SHAPE = `uniform sampler2D tDiffuse,tDepth; uniform vec2 uSize; uniform float uDot,uTime,uNear,uFar; varying vec2 vUv;
  float far(vec2 p){ float z=texture2D(tDepth,p).x*2.-1.; return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear)); }
  float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  // How sharply the surface bends or breaks here: x sideways, y up and down.
  vec2 bend(vec2 p,vec2 e){ float d=far(p),k=1./d; float x=1./far(p+vec2(e.x,0.))+1./far(p-vec2(e.x,0.))-2.*k,y=1./far(p+vec2(0.,e.y))+1./far(p-vec2(0.,e.y))-2.*k; return vec2(x,y)*d; }`;

const COMIC = `${SHAPE}
  void main(){
    float beat=floor(uTime*12.); vec2 px=1./uSize; vec2 at=vUv*uSize/uDot; float d=far(vUv);
    // Printed plates that do not quite meet: more so away from the board, where a camera would blur.
    float slip=(.7+2.6*smoothstep(13.,26.,d)+1.6*smoothstep(8.,4.,d))*uDot; vec2 o=vec2(slip,-.45*slip)*px;
    vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
    c=pow(c,vec3(.62))*1.22; float l=lum(c); c=max(vec3(0.),mix(vec3(l),c,1.75)); l=clamp(lum(c),.001,1.);
    // Flat bands of light, as an inker would block them in.
    float q=l*4.6,b=floor(q),f=smoothstep(.36,.64,fract(q)),band=(b+f)/4.6; vec3 flat1=c*(band+.05)/l;
    vec3 ink=vec3(.055,.03,.13); flat1=mix(flat1,flat1*vec3(.62,.60,1.35)+vec3(.05,.0,.10),smoothstep(.55,.12,l)); flat1=mix(flat1,flat1*vec3(1.10,1.02,.84)+vec3(.05,.03,.0),smoothstep(.55,.9,l));
    // Dots in the half tones, strokes in the dark.
    vec2 g=mat2(.707,-.707,.707,.707)*at/5.2; float dots=length(fract(g)-.5),size=.62*sqrt(clamp(1.-l*1.55,0.,1.)); float on=smoothstep(size+.09,size-.09,dots)*smoothstep(.72,.5,l)*smoothstep(.05,.17,l); float hue1=.5+.5*sin(vUv.x*3.1+vUv.y*4.7+.6); flat1=mix(flat1,flat1*mix(vec3(.42,.44,1.),vec3(1.05,.30,.86),hue1),on*.75);
    vec2 g2=mat2(.966,-.259,.259,.966)*at/6.; float hot=smoothstep(.30,.20,length(fract(g2)-.5))*smoothstep(.70,.95,l); flat1=mix(flat1,vec3(1.,.93,.72),hot*.35);
    float line=abs(fract((at.x*.8+at.y+1.6*sin(at.x*.05+beat))/6.4)-.5); flat1=mix(flat1,ink,smoothstep(.17,.10,line)*smoothstep(.20,.09,l)*.8);
    // Ink around every shape, a little different on each drawing.
    vec2 j=(vec2(hash(floor(at/22.)+beat),hash(floor(at/22.)+beat+9.))-.5)*1.1*uDot*px; vec2 e=1.25*uDot*px; vec2 k=abs(bend(vUv+j,e)); float edge=smoothstep(.006,.018,max(k.x,k.y))*(1.-smoothstep(16.,30.,d)*.7);
    vec2 h=1.1*uDot*px; float lx=lum(texture2D(tDiffuse,vUv+vec2(h.x,0.)).rgb)-lum(texture2D(tDiffuse,vUv-vec2(h.x,0.)).rgb),ly=lum(texture2D(tDiffuse,vUv+vec2(0.,h.y)).rgb)-lum(texture2D(tDiffuse,vUv-vec2(0.,h.y)).rgb); edge=max(edge,.75*smoothstep(.17,.32,length(vec2(lx,ly))));
    flat1=mix(flat1,ink,clamp(edge,0.,1.));
    flat1*=.965+.05*hash(floor(at*1.5)); vec2 v=vUv-.5; flat1*=1.-.35*smoothstep(.35,.95,dot(v,v)*2.2);
    gl_FragColor=vec4(flat1,1.); }`;

// Letters that lie on the stone itself. First every surface is divided into small cells in its own space, and for each point
// of the picture we note where the middle of its cell is on the screen. Then one letter per cell is chosen by the light at that middle.
const CELLS = { vertexShader: `varying vec3 vP,vN; varying float vH; varying float vZ;
    #include <skinning_pars_vertex>
    void main(){ mat4 m=modelMatrix; vec3 transformed=position, objectNormal=normal;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <skinning_vertex>
      #ifdef USE_INSTANCING
        m=modelMatrix*instanceMatrix;
      #endif
      vec3 k=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz)); vP=position*k; vN=normal; vec4 v=viewMatrix*m*vec4(transformed,1.); float d=length((viewMatrix*vec4(m[3].xyz,1.)).xyz); vH=CELL*exp2(clamp(floor(log2(max(d,.5)/13.5)+.5),-3.,1.)); vZ=-v.z; gl_Position=projectionMatrix*v; }`,
  fragmentShader: `varying vec3 vP,vN; varying float vH,vZ;
    void main(){ vec3 n=abs(vN),dx=dFdx(vP),dy=dFdy(vP); vec2 q,a,b; if(n.y>n.x&&n.y>n.z){ q=vec2(vP.x,-vP.z); a=vec2(dx.x,-dx.z); b=vec2(dy.x,-dy.z); if(vN.y<0.){ q.x=-q.x; a.x=-a.x; b.x=-b.x; } } else if(n.x>n.z){ float s=vN.x>0.?-1.:1.; q=vec2(vP.z*s,vP.y); a=vec2(dx.z*s,dx.y); b=vec2(dy.z*s,dy.y); } else { float s=vN.z>0.?1.:-1.; q=vec2(vP.x*s,vP.y); a=vec2(dx.x*s,dx.y); b=vec2(dy.x*s,dy.y); }
      vec2 cell=vec2(vH*.62,vH); q/=cell; a/=cell; b/=cell; vec2 f=fract(q),r=.5-f; float det=a.x*b.y-b.x*a.y; det=abs(det)<1e-7?1e-7:det; vec2 o=vec2(r.x*b.y-b.x*r.y,a.x*r.y-r.x*a.y)/det; float l=length(o); if(l>40.) o*=40./l;
      gl_FragColor=vec4(o,floor(f.x*1023.)+min(f.y,.999),vZ); }` };
const ASCII = `${SHAPE} uniform sampler2D tFont,tCells; uniform vec2 uFull; uniform mat4 uBack;
  float glyph(float n,vec2 q){ return textureLod(tFont,vec2((n+clamp(q.x,.02,.98))/32.,q.y),1.6).r; }
  void main(){
    vec4 k=texture2D(tCells,vUv); float d=far(vUv); vec3 raw=texture2D(tDiffuse,vUv).rgb;
    vec4 w=uBack*vec4(vUv*2.-1.,texture2D(tDepth,vUv).x*2.-1.,1.); w.xyz/=w.w; float up=smoothstep(.02,.10,w.y);
    if(k.w<=0.||d<k.w*.975-.06){ // grass, sparks and strings are drawn as they are
      gl_FragColor=vec4(pow(raw,vec3(.85))*1.15,1.); return; }
    vec2 q=vec2(floor(k.z)/1023.,fract(k.z)),mid=vUv+k.xy/uFull; if(any(lessThan(mid,vec2(.002)))||any(greaterThan(mid,vec2(.998)))) mid=vUv;
    if(abs(texture2D(tCells,mid).w-k.w)>k.w*.04+.03) mid=vUv; // the middle of this cell lies behind something else
    vec2 e=vec2(1.2)/uSize; vec3 c=(texture2D(tDiffuse,mid).rgb*2.+texture2D(tDiffuse,mid+e).rgb+texture2D(tDiffuse,mid-e).rgb+texture2D(tDiffuse,mid+vec2(e.x,-e.y)).rgb+texture2D(tDiffuse,mid+vec2(-e.x,e.y)).rgb)/6.;
    float l=clamp(lum(c),0.,1.); float board=(1.-up)*step(max(abs(w.x),abs(w.z)),4.);
    vec3 hue=c/max(.03,max(c.r,max(c.g,c.b))); hue=mix(vec3(lum(hue)),hue,1.55); hue=clamp(hue,0.,1.35); float red=smoothstep(.25,.6,c.r-max(c.g,c.b)*1.6+.12);
    float cool=smoothstep(.02,.12,hue.g-hue.r); float v=pow(l,mix(.80,mix(.74,.5,cool),up)); v=clamp((v-.05)*mix(1.05,mix(1.12,1.9,cool),up),0.,1.); float n; vec3 o=vec3(0.);
    if(board>.5){ float light=step(.5,mod(floor(w.x+4.)+floor(w.z+4.),2.)); n=v<.06?0.:light<.5?(v>.55?6.:v>.3?5.:4.):(v>.6?5.:v>.25?2.:1.); o=hue*glyph(n,q)*mix(.55,.42,light)*(.35+v); o+=raw*mix(.13,.05,light); if(red>.4){ n=v>.3?12.:9.; o=vec3(1.,.09,.07)*glyph(n,q)*(.5+v); } vec2 g=abs(fract(w.xz)-.5); o+=vec3(.16,.19,.18)*smoothstep(.478,.492,max(g.x,g.y)); }
    else { n=floor(v*13.2+.35*(fract(sin(dot(floor(mid*uFull/3.),vec2(12.9,78.2)))*437.5)-.5)); n=clamp(n,0.,13.); float ink=glyph(n,q); vec3 col=mix(hue,vec3(1.,.10,.07),red*.8); o=col*ink*mix(.35+.75*v,.62+.75*v,up)+raw*.05*up; }
    // A thin line of light around everything that stands
    float z=1./max(k.w,.01); vec2 p1=1.3/uFull; float z1=texture2D(tCells,vUv+vec2(p1.x,0.)).w,z2=texture2D(tCells,vUv-vec2(p1.x,0.)).w,z3=texture2D(tCells,vUv+vec2(0.,p1.y)).w,z4=texture2D(tCells,vUv-vec2(0.,p1.y)).w; float gap=max(max(z1,z2),max(z3,z4))-k.w; o=max(o,mix(vec3(.5),hue,.6)*smoothstep(.12,.3,gap)*.55*up);
    o+=max(raw-.75,0.)*.8; gl_FragColor=vec4(o,1.); }`;

const WORDS = [['THUD!', 'KRAK!', 'SHNK!'], ['SLASH!', 'KRAKK!', 'CRUNCH!', 'WHAM!'], ['BOOM!', 'KRA-KOOM!', 'SMASH!']];
// The big letters of a comic: they jump out of the blow and are gone.
function shouts(scene, camera) {
  let live = [], last = -9, t = 0; const box = new THREE.Group(); scene.add(box);
  const draw = (word, hue) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d'); g.translate(256, 160); g.rotate(-0.12); const n = 22;
    for (const [k, fill] of [[1, '#160a26'], [0.93, hue], [0.74, '#fff3c4']]) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, r = (i & 1 ? 0.72 : 0.92 + 0.08 * Math.sin(i * 5.1)) * k; g.lineTo(Math.cos(a) * 240 * r, Math.sin(a) * 140 * r); } g.closePath(); g.fillStyle = fill; g.fill(); }
    let size = 104; g.font = `900 italic ${size}px Impact, "Arial Black", sans-serif`; size *= Math.min(1, 330 / g.measureText(word).width); g.font = `900 italic ${size}px Impact, "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = '#160a26'; g.strokeText(word, 5, 7); g.fillStyle = '#e8203c'; g.fillText(word, 0, 0);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  };
  return {
    say(p, force) {
      if (t - last < 0.35) return; last = t; const list = WORDS[force < 0.75 ? 0 : force < 1.25 ? 1 : 2], m = new THREE.Sprite(new THREE.SpriteMaterial({ map: draw(list[Math.floor(Math.random() * list.length)], ['#ffd21f', '#ff4f8b', '#29c5f6'][Math.floor(Math.random() * 3)]), depthTest: false, depthWrite: false, fog: false }));
      m.renderOrder = 99; m.position.copy(p); m.position.y += 0.6; m.position.x += (Math.random() - 0.5) * 0.7; const q = m.position.clone().project(camera); q.x = Math.max(-0.7, Math.min(0.7, q.x)); q.y = Math.max(-0.6, Math.min(0.68, q.y)); m.position.copy(q.unproject(camera)); // always whole in the picture
      m.userData = { t: 0, size: camera.position.distanceTo(p) * (0.1 + 0.05 * Math.min(1.6, force)) }; box.add(m); live.push(m);
    },
    update(dt) { t += dt; live = live.filter((m) => { const k = (m.userData.t += dt) / 0.95, s = m.userData.size * Math.min(1, k * 9) * (1 + 0.25 * Math.max(0, 1 - k * 7)); m.scale.set(s * 1.6, s, 1); m.material.opacity = Math.min(1, (1 - k) * 5); if (k < 1) return true; m.removeFromParent(); m.material.map.dispose(); m.material.dispose(); return false; }); },
    box, get count() { return box.children.length; },
    clear() { live.forEach((m) => { m.userData.t = 9; }); this.update(0.01); },
  };
}

export function createLooks(composer, scene, camera, u, renderer, calm) {
  let look = 'real', depth = false, cells = null; const passes = {}, words = shouts(scene, camera), still = { value: 0 }, size = new THREE.Vector2(), clear = new THREE.Color();
  const V2 = () => ({ value: new THREE.Vector2() });
  const pass = (name) => {
    if (passes[name]) return passes[name]; const ascii = name === 'ascii';
    const p = (passes[name] = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, tFont: { value: null }, tCells: { value: null }, uBack: { value: new THREE.Matrix4() }, uSize: V2(), uFull: V2(), uDot: { value: 1 }, uTime: { value: 0 }, uNear: { value: camera.near }, uFar: { value: camera.far } }, vertexShader: VERT, fragmentShader: ascii ? ASCII : name === 'pixel' ? PIXELS(SHAPE) : COMIC }));
    p.uniforms.uTime = p.material.uniforms.uTime = calm ? still : u.time; if (ascii) p.uniforms.tFont.value = letterTexture(); return p; // the clock is shared, not copied
  };
  const plan = new THREE.ShaderMaterial({ ...CELLS, vertexShader: CELLS.vertexShader.replace('CELL', '.108'), side: THREE.DoubleSide, extensions: {} });
  function layCells() {
    renderer.getDrawingBufferSize(size); cells ||= new THREE.WebGLRenderTarget(4, 4, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); if (cells.width !== size.x || cells.height !== size.y) cells.setSize(size.x, size.y);
    scene.traverse((o) => { if (o.isMesh) { const m = o.material; if (!m.transparent && m.depthWrite && !o.userData.direct && m.side !== THREE.BackSide) o.layers.enable(5); else o.layers.disable(5); } });
    const mask = camera.layers.mask, a = renderer.getClearAlpha(); renderer.getClearColor(clear); camera.layers.set(5); scene.overrideMaterial = plan; renderer.setRenderTarget(cells); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.setClearColor(clear, a); scene.overrideMaterial = null; camera.layers.mask = mask;
  }
  return {
    get now() { return look; }, get shouting() { return words.count; }, get sharp() { return look === 'ascii'; }, words: words.box,
    // real | comic | ascii. The distance of every point is kept only while a drawn look needs it.
    set(name, last) {
      if (name === look) return; if (passes[look]) composer.removePass(passes[look]); look = name; words.clear(); last.enabled = name === 'real';
      const drawn = name !== 'real'; if (drawn) composer.addPass(pass(name));
      if (drawn !== depth) { for (const rt of [composer.renderTarget1, composer.renderTarget2]) { rt.dispose(); rt.depthTexture?.dispose(); rt.depthTexture = drawn ? new THREE.DepthTexture(rt.width, rt.height, THREE.UnsignedIntType) : null; } depth = drawn; }
      if (name !== 'ascii' && cells) { cells.dispose(); cells = null; }
    },
    shout(p, force) { if (look === 'comic') words.say(p, force); },
    before(dt, quality) {
      if (look === 'real') return; const q = passes[look].uniforms, rt = composer.readBuffer; q.tDepth.value = rt.depthTexture; q.uSize.value.set(rt.width, rt.height); q.uDot.value = quality * Math.max(1, Math.min(1.25, rt.height / quality / 900)); words.update(dt);
      if (look === 'ascii') { layCells(); q.tCells.value = cells.texture; q.uFull.value.copy(size); q.uBack.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); }
    },
  };
}
