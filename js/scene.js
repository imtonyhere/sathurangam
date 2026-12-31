// The rainy marble courtyard: floor, sky, rain, plants, light, reflections and camera.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, HASH, noiseTexture } from './noise.js';
import { bakeStone } from './stone.js';
import { createWater } from './water.js';
import { createBlood, BLOOD_HALF } from './blood.js';
import { createLooks } from './looks.js';
import { createWorlds, skyMaterial } from './worlds.js';

const FOG = new THREE.Color(0.050, 0.068, 0.066);
const BOARD_EDGE = 4.62;
const rand = ((s) => () => (s = (s * 48271) % 2147483647) / 2147483647)(90210);
const between = (a, b) => a + (b - a) * rand();

// Paint the stone once into textures, so its detail costs nothing while playing.
// style: 0 the marble of the rainy yard, 1 old red paint, and one for each other world (BOARDS).
const BOARDS = { rain: 0, blood: 1, sun: 2, storm: 3, gallows: 4, puppet: 5, comic: 6, ascii: 7, pixel: 8 };
function bakeFloor(renderer, half, size, inner, style = 0) {
  const rt = new THREE.WebGLRenderTarget(size, size, { count: 2, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  for (const t of rt.textures) t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false,
    uniforms: { uHalf: { value: half }, tNoise: noiseTexture },
    vertexShader: 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `precision highp float; precision highp sampler3D; in vec2 vUv; uniform float uHalf;
      layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
      ${NOISE}
      ${inner ? '#define INNER' : ''}
      ${style === 1 ? '#define RED' : ''}
      #define STYLE ${style}
      float edge(vec2 f){ vec2 a=min(f,1.-f); return min(a.x,a.y); }
      // x: distance to the joint, yz: tile number, w: 0 light, 1 dark, 2 frame, 3 brass, 4 paving
      vec4 tile(vec2 p){
        #ifdef INNER
        float m=max(abs(p.x),abs(p.y));
        if(m<4.){ vec2 c=floor(p); return vec4(edge(fract(p)),c,mod(c.x+c.y,2.)); }
        if(abs(m-4.045)<.022||abs(m-4.53)<.014) return vec4(min(.022-abs(m-4.045)>0.?.022-abs(m-4.045):1.,.014-abs(m-4.53)>0.?.014-abs(m-4.53):1.),0.,0.,3.);
        return vec4(min(abs(m-4.),abs(m-4.62)),step(abs(p.x),abs(p.y))*3.+sign(p.x+p.y),9.,2.);
        #else
        vec2 q=p/vec2(2.4,1.5); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q);
        vec2 a=min(f,1.-f)*vec2(2.4,1.5); return vec4(min(a.x,a.y),floor(q),4.);
        #endif
      }
      // Runs along the frame and across it, both from 0 at the edge of the squares.
      vec2 rim(vec2 p){ float m=max(abs(p.x),abs(p.y)); return vec2(abs(p.x)>abs(p.y)?p.y:p.x,(m-4.067)/.449); }
      // Two ropes that go over and under each other, as on a rune stone. x: how much of a rope, y: the line between them.
      vec2 knot(vec2 p){ vec2 e=rim(p); float a=e.x*7.854,k=(e.y-.5)*2.4; float d1=abs(k-sin(a)),d2=abs(k+sin(a)),over=step(0.,cos(a*.5+.785)*sin(a*.5+.785)); float r1=smoothstep(.30,.22,d1),r2=smoothstep(.30,.22,d2); float cut1=smoothstep(.30,.40,d2),cut2=smoothstep(.30,.40,d1); return vec2(max(r1*mix(cut1,1.,over),r2*mix(1.,cut2,over)),min(d1,d2)); }
      float planks(vec2 p,vec2 id,out float n){ bool turn=mod(id.x+id.y,2.)>.5; vec2 f=turn?p.yx:p; float k=f.x*4.; n=floor(k); return min(fract(k),1.-fract(k))*.25; }
      float grain(vec2 p,vec2 id,float n){ bool turn=mod(id.x+id.y,2.)>.5; vec2 f=turn?p.yx:p; float o=h12(id+n*3.1)*20.; return fbm(vec3(f.x*26.+o,f.y*1.7,o),5); }
      float height(vec2 p){
        #if STYLE==8
        p=(floor(p*16.)+.5)/16.;
        #endif
        vec4 t=tile(p); vec3 q=vec3(p,1.);
        #if STYLE==3
        if(t.w==2.) return .009*knot(p).x+.002*fbm(q*30.,3);
        #elif STYLE==4
        if(t.w<2.){ float n; float j=planks(p,t.yz,n); return .010*smoothstep(0.,.016,min(j,t.x))+.0045*grain(p,t.yz,n)+.002*fbm(q*9.,3); }
        if(t.w==3.) return .012+.002*fbm(q*40.,2);
        #elif STYLE==2
        if(t.w==0.) return .010*smoothstep(0.,.018,t.x)-.006*smoothstep(.56,.70,fbm(vec3(p.x*3.,p.y*15.,h12(t.yz)*9.),4));
        #elif STYLE==6
        return .008*smoothstep(0.,.02,t.x);
        #elif STYLE==7
        return .010*smoothstep(0.,.05,t.x)+(t.w<2.?.004*sin(length(p-floor(p)-.5+vec2(.0,.9))*46.):0.);
        #endif
        float joint=t.w==4.?.045:.018;
        float h=.010*smoothstep(0.,joint,t.x+.010*(fbm(q*14.,3)-.5));
        h+=.0045*fbm(q*2.3+h12(t.yz)*9.,3);
        h-=.0016*smoothstep(.55,1.,vn(q*31.))*smoothstep(.45,.7,fbm(q*2.,3));
        if(t.w==4.) h+=.010*fbm(q*6.,5);
        else h+=.0007*fbm(q*46.,2);
        return h; }
      void main(){
        vec2 p=(vUv*2.-1.)*uHalf; p.y=-p.y;
        #if STYLE==8
        p=(floor(p*16.)+.5)/16.;
        #endif
        vec4 t=tile(p); float id=h12(t.yz+3.7), turn=floor(id*4.)*1.5708;
        vec3 q=vec3(mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p, id*40.);
        vec3 c; float rough;
        if(t.w==0.){ c=ivoryMarble(q*.8)*mix(.80,1.,id); rough=.30; }
        else if(t.w==1.){ c=greenMarble(q*.8)*mix(.8,1.25,id); rough=.22; }
        else if(t.w==2.){ c=greenMarble(q*.9)*.55; rough=.24; }
        else if(t.w==3.){ c=vec3(.30,.205,.085)*(.55+.7*fbm(q*7.,3)); rough=.3; }
        else { c=mix(vec3(.030,.040,.037),vec3(.085,.098,.090),fbm(q*1.3,5))*mix(.65,1.1,id); c=mix(c,vec3(.03,.055,.03),.5*smoothstep(.5,.75,fbm(vec3(p*.5,2.),4))); rough=.42; }
        #ifdef RED // old paint, chipped down to the ground, with blood long dried into it
        { float chip=smoothstep(.61,.66,fbm(vec3(p*3.4,id*9.),5)+.16*fbm(vec3(p*24.,2.),3)-.07); float old=fbm(vec3(p*5.,id*3.),4);
          vec3 cream=mix(vec3(.50,.42,.30),vec3(.68,.60,.46),old),paint=mix(vec3(.15,.012,.010),vec3(.27,.024,.018),old); if(t.w==0.) c=mix(cream,vec3(.30,.23,.16),chip); else if(t.w==1.) c=mix(paint,vec3(.42,.34,.25),chip*.85); else if(t.w==2.) c=mix(vec3(.34,.27,.19),vec3(.46,.38,.27),old); else c=vec3(.16,.10,.06); rough=mix(.42,.8,chip);
          float near=smoothstep(.40,.60,fbm(vec3(p*.45+3.,5.),4)),splash=smoothstep(.635,.665,fbm(vec3(p*1.1+7.,5.),5)+.06*fbm(vec3(p*13.,1.),3)),spot=near*smoothstep(.80,.83,vn(vec3(p*15.,3.))+.06*vn(vec3(p*47.,3.))); float bl=max(splash*.9,spot); c=mix(c,vec3(.12,.006,.005)*(.6+old),bl*.88); rough=mix(rough,.3,bl); }
        #endif
        { float a=fbm(vec3(p*3.,id*9.),5),b=fbm(vec3(p*22.,id*3.),4);
        #if STYLE==2 // honey travertine and rose marble, with gold between them
          float bands=fbm(vec3(p.x*1.4+id*9.,p.y*9.,id*5.),5),vein=smoothstep(.035,.0,abs(fbm(q*1.7,5)-.5)); if(t.w==0.){ c=mix(vec3(.60,.43,.24),vec3(.86,.72,.50),bands)*mix(.86,1.08,id); c*=1.-.45*smoothstep(.56,.70,fbm(vec3(p.x*3.,p.y*15.,h12(t.yz)*9.),4)); rough=.34; } else if(t.w==1.){ c=mix(vec3(.24,.055,.045),vec3(.46,.15,.11),a)*mix(.8,1.15,id); c=mix(c,vec3(.80,.58,.42),vein*.6); rough=.2; } else if(t.w==2.){ c=mix(vec3(.20,.05,.04),vec3(.34,.10,.07),a); vec2 e=rim(p); float u=abs(fract(e.x*4.)-.5),v=abs(e.y-.5); float leaf=min(abs(length(vec2(u*1.6,v*1.8)-vec2(.0,.0))-.42),max(u*2.2+v*1.4-.28,0.)); c=mix(c,vec3(.86,.58,.18),smoothstep(.05,.02,leaf)); rough=.25; } else c=vec3(.95,.66,.22);
        #elif STYLE==3 // pale granite and split slate; two ropes knotted round the edge
          float specks=vn(vec3(p*70.,2.)),slab=fbm(vec3(p.x*2.+id*7.,p.y*7.,id*3.),5); if(t.w==0.){ c=mix(vec3(.36,.38,.40),vec3(.60,.62,.62),a)*mix(.7,1.12,specks); rough=.5; } else if(t.w==1.){ c=mix(vec3(.030,.042,.056),vec3(.085,.105,.125),slab)*mix(.8,1.25,id); rough=.34; } else if(t.w==2.){ vec2 k=knot(p); c=mix(vec3(.018,.024,.030),mix(vec3(.26,.28,.29),vec3(.42,.44,.44),b),k.x); rough=.45; } else c=vec3(.15,.17,.19);
        #elif STYLE==4 // old boards: ash and tarred oak, held down with iron
          float n; float j=planks(p,t.yz,n); float g=grain(p,t.yz,n),tone=h12(t.yz*3.+n); vec2 cell=fract(p); bool turn=mod(t.y+t.z,2.)>.5; vec2 f=turn?cell.yx:cell; float nail=length(vec2((fract(f.x*4.)-.5)*.25,min(f.y,1.-f.y)-.07)); if(t.w<2.){ c=t.w==0.?mix(vec3(.34,.24,.145),vec3(.62,.47,.30),g)*mix(.75,1.1,tone):mix(vec3(.035,.022,.014),vec3(.135,.078,.042),g)*mix(.7,1.3,tone); c*=mix(.55,1.,smoothstep(.0,.020,j)); c=mix(c,vec3(.02,.018,.016),smoothstep(.017,.012,nail)); rough=.62; } else if(t.w==2.){ float g2=fbm(vec3(rim(p).yx*vec2(9.,1.2),4.),5); c=mix(vec3(.06,.036,.02),vec3(.17,.10,.055),g2); vec2 e=rim(p); float stud=length(vec2((fract(e.x)-.5),(e.y-.5)*.449)); c=mix(c,vec3(.10,.10,.105),smoothstep(.05,.04,stud)); rough=.6; } else c=vec3(.085,.082,.08)+.06*vec3(1.,.42,.16)*smoothstep(.5,.7,b);
        #elif STYLE==5 // lacquer and old bone, crazed all over
          float crack=smoothstep(.016,.0,abs(fbm(vec3(p*7.,id*5.),3)-.5)); if(t.w==0.){ c=mix(vec3(.62,.55,.42),vec3(.82,.77,.64),a); c=mix(c,vec3(.17,.11,.07),crack*.8); rough=.30; } else if(t.w==1.){ c=mix(vec3(.010,.009,.010),vec3(.030,.022,.022),a); c=mix(c,vec3(.20,.022,.014),smoothstep(.62,.72,fbm(vec3(p*2.6,id*7.),5))*.8); rough=.10; } else if(t.w==2.){ c=mix(vec3(.17,.012,.010),vec3(.30,.028,.018),a); vec2 e=rim(p); float cloud=abs(length(vec2(fract(e.x*2.)-.5,(e.y-.25)*.7))-.32); c=mix(c,vec3(.70,.47,.16),smoothstep(.035,.02,min(cloud,abs(length(vec2(fract(e.x*2.+.5)-.5,(e.y-.75)*.7))-.2)))); rough=.12; } else c=vec3(.62,.42,.15);
        #elif STYLE==6 // printed ink: flat colours and dots that grow towards one corner
          vec2 f=fract(p); float g=(f.x+1.-f.y)*.5,dots=length(fract(mat2(.7071,.7071,-.7071,.7071)*p*11.)-.5); if(t.w==0.) c=mix(vec3(1.,.80,.16),vec3(1.,.45,.10),step(dots,.46*g*g+.02)); else if(t.w==1.) c=mix(vec3(.10,.06,.42),vec3(.03,.42,.75),step(dots,.5*(1.-g)*(1.-g)+.02)); else if(t.w==2.) c=mix(vec3(.02,.01,.04),vec3(.85,.04,.22),step(.5,fract((rim(p).x+rim(p).y*.45)*2.2))); else c=vec3(.95,.93,.88); c=mix(c,vec3(.01),smoothstep(.035,.028,t.x)*step(t.w,1.5)); rough=.45;
        #elif STYLE==7 // glass of the deep: pale foam and black water, with waves cut into it
          float wave=.5+.5*sin(length(fract(p)-.5+vec2(.0,.9))*46.); if(t.w==0.) c=mix(vec3(.55,.80,.80),vec3(.88,.97,.95),wave); else if(t.w==1.) c=mix(vec3(.004,.016,.026),vec3(.012,.055,.075),wave); else if(t.w==2.) c=mix(vec3(.01,.03,.04),vec3(.10,.30,.33),step(.0,sin(rim(p).x*12.566)*.32-(rim(p).y-.5))); else c=vec3(.75,.9,.9); rough=.12;
        #elif STYLE==8 // sixteen by sixteen: meadow and sandstone, in five shades each
          vec2 px=floor(p*16.); vec2 in1=floor(fract(p)*16.); float n=h12(px+3.),n2=h12(floor(px/2.)+9.); if(t.w==1.){ c=n<.18?vec3(.030,.15,.055):n<.72?vec3(.045,.21,.07):n<.94?vec3(.08,.30,.085):vec3(.17,.42,.10); if(n>.985) c=vec3(.95,.82,.25); if(in1.x<1.||in1.y>14.) c*=.62; } else if(t.w==0.){ float brick=mod(floor(in1.y/4.),2.); bool gap=mod(in1.y,4.)<1.||mod(in1.x+brick*4.,8.)<1.; c=gap?vec3(.34,.23,.13):n2<.3?vec3(.62,.45,.26):n2<.8?vec3(.74,.57,.34):vec3(.86,.70,.45); } else if(t.w==2.){ bool m=mod(floor(px.x/4.)+floor(px.y/4.),2.)<1.; c=m?vec3(.085,.075,.17):vec3(.13,.115,.24); if(n>.9) c*=1.4; } else c=vec3(.95,.68,.16); rough=.6;
        #endif
        }
        // Grime: joints, corners, worn patches
        float grime=smoothstep(.10,0.,t.x)*(.25+.6*fbm(vec3(p*5.,4.),3));
        c*=1.-.6*grime; c*=mix(.72,1.05,smoothstep(.25,.6,fbm(vec3(p*.9,8.),4)));
        c=mix(c,vec3(.012,.014,.012),smoothstep(t.w==4.?.03:.010,0.,t.x)*(t.w==3.?.3:.85));
        // Standing water sits in broad shallow dips
        float w=smoothstep(.44,.60,fbm(vec3(p*.42+11.,3.),4)+.05*fbm(vec3(p*3.,1.),3));
        c*=mix(1.,.80,w);
        rough=mix(rough+.16*(fbm(vec3(p*6.,6.),3)-.4),.025,w);
        float e=uHalf*1.2/float(textureSizeHint); float h0=height(p);
        vec2 n=vec2(h0-height(p+vec2(e,0.)),h0-height(p+vec2(0.,e)))/e;
        n*=mix(1.,.12,w);
        o0=vec4(sqrt(c),clamp(rough,.02,1.)); o1=vec4(clamp(n*.5+.5,0.,1.),w,1.);
      }`.replace('float(textureSizeHint)', size.toFixed(1)),
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const old = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(quad, new THREE.Camera());
  renderer.setRenderTarget(old);
  mat.dispose(); quad.geometry.dispose();
  return Object.assign([...rt.textures], { free: () => rt.dispose() });
}

function floorMaterial(tex, half, u, hole) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), own = (m.userData.own = { tA: { value: tex[0] }, tB: { value: tex[1] }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uWater: { value: 0 } });
  m.customProgramCacheKey = () => 'floor' + hole;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, { uWet: u.wet, uHalf: { value: half }, uTime: u.time, uRain: u.rain, tMirror: u.mirror, uMirror: u.mirrorMatrix, uMirrorOn: u.mirrorOn, tBlood: u.blood, uBH: u.bloodHalf, tWaves: u.waves, uWaves: u.wavesOn });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vW; uniform sampler2D tA,tB,tMirror; uniform sampler2D tBlood; uniform float uBH; uniform mat4 uMirror; uniform float uHalf,uTime,uRain,uMirrorOn,uWet,uWater; uniform vec3 uTint; uniform sampler2D tWaves; uniform float uWaves; ${HASH}
        // Rings from raindrops: each grid cell holds one drop that restarts in a new place.
        vec2 ripples(vec2 uv,float speed){ vec2 g=floor(uv),n=vec2(0.);
          for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 c=g+vec2(i,j); float k=uTime*speed+h12(c); float t=fract(k);
            vec2 v=uv-c-h22(c+floor(k)*7.13); float l=length(v)+1e-4; float d=l-t*1.35;
            float env=smoothstep(-.32,-.06,d)*smoothstep(.05,-.02,d);
            n+=v/l*cos(d*44.)*env*(1.-t)*(1.-t); }
          return n; }`)
      .replace('#include <map_fragment>', `${hole ? `if(max(abs(vW.x),abs(vW.z))<${BOARD_EDGE.toFixed(3)}) discard;` : ''}
        // Where the sea folk swim the marble is liquid: it heaves, bends the picture below it and shines.
        vec2 heave=vec2(0.); float melt=0., high=0.; if(uWaves>0.){ vec2 q=vW.xz/uBH*.5+.5; if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))){ float e=1./512.; vec4 w=textureLod(tWaves,q,0.); high=w.r*uWaves; melt=clamp(w.b*1.4,0.,1.)*uWaves;
          heave=vec2(textureLod(tWaves,q+vec2(e,0.),0.).r-textureLod(tWaves,q-vec2(e,0.),0.).r,textureLod(tWaves,q+vec2(0.,e),0.).r-textureLod(tWaves,q-vec2(0.,e),0.).r)*uWaves/(4.*uBH*e); } }
        vec2 fuv=(vec2(vW.x,-vW.z)-vec2(heave.x,-heave.y)*.22)/uHalf*.5+.5; vec4 ta=texture2D(tA,fuv); vec4 tb=texture2D(tB,fuv);
        diffuseColor.rgb=ta.rgb*ta.rgb*uTint; diffuseColor.rgb*=(1.-.28*melt)*(1.+clamp(high*5.,-.3,.25)); diffuseColor.rgb+=vec3(.5,.56,.55)*smoothstep(.035,.08,high)*.3; float puddle=mix(tb.z,1.,uWater);
        // Blood: .r still wet and running, .g soaked into the stone
        vec2 buv=vW.xz/uBH*.5+.5+(ta.rg-.5)*.004; vec2 bl=vec2(0.),bn=vec2(0.);
        if(all(greaterThan(buv,vec2(0.)))&&all(lessThan(buv,vec2(1.)))){ bl=textureLod(tBlood,buv,0.).rg;
          if(bl.r>.004){ float q=1.6/1024.; bn=vec2(bl.r-textureLod(tBlood,buv+vec2(q,0.),0.).r,bl.r-textureLod(tBlood,buv+vec2(0.,q),0.).r); } }
        float wet=smoothstep(.03,.30,bl.r), depth=bl.r*1.5*smoothstep(.0,.10,bl.r)+bl.g*.78;
        diffuseColor.rgb*=exp(-vec3(.75,5.2,6.)*depth); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.003,.004),clamp(depth*.62,0.,.94));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(mix(.62,ta.a,clamp(uWet,0.,1.)),.045,wet),.05,max(uWater*.9,melt));')
      .replace('#include <normal_fragment_maps>', `
        float far=length(vViewPosition);
        vec2 rp=vec2(0.); if(far<24.) rp=(ripples(vW.xz*1.7,.75)+.7*ripples(vW.zx*2.9+5.,1.05))*max(min(uRain,1.4),uWater*.35)*smoothstep(24.,9.,far);
        vec2 tilt=-clamp(heave*1.5,-.8,.8)+(tb.xy*2.-1.)*.9*(1.-max(uWater,melt)) *(1.-.8*wet) + rp*mix(mix(.045,.17,puddle),.10,wet) + clamp(bn*1.1,-.35,.35);
        vec3 wn=normalize(vec3(tilt.x,1.,tilt.y)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        { vec4 mp=uMirror*vec4(vW,1.); vec2 muv=mp.xy/mp.w+tilt*vec2(.22,.30)/(1.+.05*far);
          float lod=clamp(roughnessFactor*7.5,0.,5.5);
          // Rough stone smears reflections downwards, like a wet street.
          vec3 mr=vec3(0.); float ws=0.;
          for(int i=-1;i<=1;i++){ float k=float(i)*1.6; float g=exp(-k*k*.3); mr+=g*textureLod(tMirror,muv+vec2(0.,k*roughnessFactor*.035),lod).rgb; ws+=g; }
          radiance=mix(radiance,min(mr/ws*1.45,vec3(1.9))*uWet,uMirrorOn);
          reflectedLight.directSpecular*=.32; } // wet, but never so bright that a piece gets lost`);
  };
  return m;
}

function sky(u) { return new THREE.Mesh(new THREE.SphereGeometry(92, 48, 28), skyMaterial(u)); }

function stoneMaterial(block) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tBlock = { value: block };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        #else
          vW=(modelMatrix*vec4(position,1.)).xyz;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform sampler3D tBlock;`)
      .replace('#include <color_fragment>', `float f1=texture(tBlock,vW*.27).a; vec3 st=mix(vec3(.15,.15,.13),vec3(.36,.35,.31),f1);
        st*=.65+.7*texture(tBlock,vW*vec3(1.1,.18,1.1)).a; // rain streaks
        st=mix(st,vec3(.035,.060,.030),.75*smoothstep(1.6,.0,vW.y+1.8*(f1-.5)));
        diffuseColor.rgb=st;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.28,.65,f1);');
  };
  return m;
}

function colonnade(scene, block) {
  const mat = stoneMaterial(block), D = 14.5, gap = 3.4, H = 6.2;
  const prof = [[0, 0], [0.62, 0], [0.62, 0.22], [0.54, 0.24], [0.57, 0.33], [0.52, 0.42], [0.44, 0.46], [0.43, 1.6], [0.41, 3.4], [0.36, 5.4], [0.4, 5.45], [0.4, 5.52], [0.37, 5.55], [0.42, 5.7], [0.56, 5.84], [0.56, 5.9]];
  const lathe = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 40);
  const pos = lathe.attributes.position;
  for (let i = 0; i < pos.count; i++) { // flutes
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y > 0.5 && y < 5.42) { const k = 1 - 0.05 * Math.abs(Math.sin(Math.atan2(z, x) * 10)); pos.setX(i, x * k); pos.setZ(i, z * k); }
  }
  lathe.computeVertexNormals();
  const spots = [];
  for (let s = 0; s < 4; s++) for (let i = -4; i <= 4; i++) {
    if (i === 4) continue;
    const a = (s * Math.PI) / 2, x = i * gap + gap / 2 - 0, z = -D;
    spots.push([x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a), a]);
  }
  const cols = new THREE.InstancedMesh(lathe, mat, spots.length), m4 = new THREE.Matrix4();
  spots.forEach(([x, z], i) => cols.setMatrixAt(i, m4.makeTranslation(x, 0, z)));
  cols.castShadow = true;
  scene.add(cols);
  const parts = [];
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 2;
    for (const [w, h, d, y, z] of [[31, 0.5, 1.15, H - 0.05, -D], [31.6, 0.22, 1.5, H + 0.32, -D], [31, 0.9, 0.9, H + 0.85, -D - 0.1], [38, 9, 0.5, 4.2, -D - 4.2], [38, 0.4, 5, H + 1.2, -D - 2.2]]) {
      const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y, z); g.rotateY(a); parts.push(g);
    }
  }
  const halls = new THREE.Mesh(mergeGeometries(parts), mat); scene.add(halls);
  // Two old pillars beside the board have broken off low. The crow likes to sit on them, and on the ledge above the tall ones.
  const low = [[-7.35, -1.7, 1.25], [7.35, 1.7, 1.25]];
  for (const [x, z, h] of low) {
    const g = new THREE.LatheGeometry([[0, 0], [0.78, 0], [0.78, 0.2], [0.7, 0.23], [0.73, 0.31], [0.66, 0.39], [0.59, 0.43], [0.58, 0.8], [0.57, h - 0.02], [0.53, h], [0.4, h], [0.2, h], [0, h]].map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), 72), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), y = p.getY(i), Z = p.getZ(i), r = Math.hypot(X, Z), a = Math.atan2(Z, X); if (y > 0.45 && r > 0.4 && y < h - 0.1) { const k = 1 - 0.05 * Math.abs(Math.sin(a * 10)); p.setX(i, X * k); p.setZ(i, Z * k); } if (y > h - 0.1) { const chip = Math.max(0, Math.sin(a * 3 + x) * 0.6 + Math.sin(a * 7 + 1) * 0.3 + Math.sin(a * 17) * 0.2); p.setY(i, y - (r > 0.45 ? 0.3 * chip : r > 0.3 ? 0.05 * chip : 0) + 0.012 * Math.sin(X * 31 + Z * 23)); } }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  const ledge = []; for (let s = 0; s < 4; s++) for (const k of [-6.8, -3.4, 0, 3.4, 6.8]) { const a = (s * Math.PI) / 2, z = -D - 0.1; ledge.push(new THREE.Vector3(k * Math.cos(a) + z * Math.sin(a), H + 1.3, -k * Math.sin(a) + z * Math.cos(a))); }
  return { low: low.map(([x, z, h]) => new THREE.Vector3(x, h, z)), ledge, yard: [cols, halls] };
}

function plants(scene, u) {
  // One leaf: pointed, folded along the middle and curling down.
  const n = 8, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = 0.36 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.9), y = -0.3 * t * t;
    pos.push(-w, y + w * 0.32, t, 0, y, t, w, y + w * 0.32, t);
    if (i < n) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
  }
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leaf.setIndex(idx); leaf.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.16 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = u.time; s.uniforms.uSway = u.sway;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uSway; varying vec3 vL;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vL=position; vec3 ip=instanceMatrix[3].xyz; float ph=ip.x*1.7+ip.z*2.3+ip.y;
        float gust=.6+.4*sin(uTime*.35+ip.x*.2);
        float tap=pow(max(sin(uTime*(2.2+fract(ph*3.7))+ph*9.),0.),24.); // a drop hits the leaf
        transformed.y+=uSway*position.z*position.z*(.09*sin(uTime*1.7+ph)*gust-.16*tap);
        transformed.x+=uSway*position.z*.06*sin(uTime*1.2+ph*1.3)*gust;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float rib=smoothstep(.035,.0,abs(vL.x)); float side=smoothstep(.12,.0,abs(fract((vL.z-abs(vL.x)*.8)*7.)-.5));
        diffuseColor.rgb*=1.+.9*rib+.22*side;`);
  };
  const shrubs = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shrubs.push([sx * 7.7, 0.15, sz * 7.3, 1.5, 1.75, 620], [sx * 9.4, 0.1, sz * 5.6, 1.1, 1.2, 300], [sx * 6.0, 0.1, sz * 9.0, 1.0, 1.1, 280]);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * Math.PI + 0.2; shrubs.push([Math.sin(a) * 12.6, 0, Math.cos(a) * 12.6, between(0.8, 1.4), between(0.9, 1.9), 150]); }
  const total = shrubs.reduce((a, s) => a + s[5], 0);
  const mesh = new THREE.InstancedMesh(leaf, mat, total), o = new THREE.Object3D(), col = new THREE.Color();
  let k = 0;
  for (const [x, y, z, r, h, count] of shrubs) for (let i = 0; i < count; i++) {
    const a = between(0, 2 * Math.PI), e = Math.asin(between(0.02, 1)), depth = Math.pow(rand(), 0.35);
    const dir = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
    const lump = 0.82 + 0.18 * Math.sin(a * 5 + e * 7);
    o.position.set(x + dir.x * r * depth * lump, y + dir.y * h * depth * lump, z + dir.z * r * depth * lump);
    o.lookAt(o.position.clone().add(dir).add(new THREE.Vector3(between(-0.5, 0.5), between(-0.5, 0.25), between(-0.5, 0.5))));
    o.rotateZ(between(-0.6, 0.6));
    o.scale.setScalar(between(0.26, 0.5));
    o.updateMatrix(); mesh.setMatrixAt(k, o.matrix);
    mesh.setColorAt(k++, col.setRGB(between(0.012, 0.035), between(0.055, 0.115), between(0.022, 0.04)).multiplyScalar(0.25 + 0.75 * depth));
  }
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh); return mesh;
}

function rainfall(scene, u) {
  const quad = (count, vertexShader, fragmentShader) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.instanceCount = count;
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(count * 4).map(rand), 4));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: u.time, uRain: u.rain }, vertexShader, fragmentShader }));
    m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    return m;
  };
  const streaks = quad(5200, `attribute vec4 seed; uniform float uTime; varying vec2 q; varying float a;
    void main(){ q=position.xy; float sp=11.+5.*seed.w; float y=13.*(1.-fract(seed.y+uTime*sp/13.));
      vec3 w=vec3((seed.x-.5)*26.,y,(seed.z-.5)*26.); vec3 side=normalize(cross(vec3(0,1,0),cameraPosition-w));
      float d=distance(w,cameraPosition);
      w+=side*position.x*(.0035+.0005*d)+vec3(.05,1.,.02)*position.y*(.30+.35*seed.w);
      a=smoothstep(1.5,4.,d)*smoothstep(24.,10.,d)*(.45+.55*seed.x); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
  `uniform float uRain; varying vec2 q; varying float a; void main(){ gl_FragColor=vec4(vec3(.62,.70,.72),a*uRain*.20*(1.-abs(q.x))*smoothstep(0.,.25,q.y)*smoothstep(1.,.6,q.y));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`);
  const splashes = quad(900, `attribute vec4 seed; uniform float uTime; varying vec2 q; varying float t; varying float r;
    float h(float n){ return fract(sin(n)*43758.5453); }
    void main(){ q=position.xy; float k=uTime*(2.2+seed.w)+seed.x*9.; t=fract(k); r=floor(k)+seed.y*77.;
      vec3 w=vec3((h(r)-.5)*20.,0.,(h(r+3.1)-.5)*20.); vec3 side=normalize(cross(vec3(0,1,0),cameraPosition-w));
      w+=side*position.x*.085+vec3(0,1,0)*position.y*.13; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
  `uniform float uRain; varying vec2 q; varying float t; varying float r; float h(float n){ return fract(sin(n)*43758.5453); }
    void main(){ float a=0.; for(int i=0;i<6;i++){ float f=float(i); float vx=(h(r+f)-.5)*1.7,vy=1.6+1.6*h(r+f+9.); vec2 p=vec2(vx*t,vy*t-2.9*t*t); a+=smoothstep(.10,.02,length((q-p)*vec2(1.,1.5))); }
      gl_FragColor=vec4(vec3(.70,.77,.78),min(a,1.)*(1.-t)*.42*uRain);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);
  return [streaks, splashes];
}

function letters() {
  const S = 2048, half = BOARD_EDGE, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = S;
  g.font = `600 ${S * 0.021}px "Palatino Linotype", Palatino, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  for (let side = 0; side < 2; side++) {
    g.save(); g.translate(S / 2, S / 2); g.rotate(side * Math.PI);
    const px = S / 2 / half;
    for (let i = 0; i < 8; i++) {
      const at = (i - 3.5) * px;
      g.fillText('abcdefgh'[side ? 7 - i : i], at, 4.3 * px);
      g.fillText(side ? i + 1 : 8 - i, -4.3 * px, at);
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 16;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), new THREE.MeshStandardMaterial({ alphaMap: t, map: null, transparent: true, depthWrite: false, color: 0xc9a45c, metalness: 0.75, roughness: 0.38 }));
  // The canvas is opaque where text is drawn; alphaMap reads its green channel.
  m.rotation.x = -Math.PI / 2; m.position.y = 0.003; m.receiveShadow = true;
  return m;
}

export function createScene(canvas, { calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn only while something moves

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(FOG, 0.03);
  const camera = new THREE.PerspectiveCamera(33, 1, 0.3, 120);
  const mirrorRT = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 2 });
  const u = {
    wet: { value: 1 }, time: { value: 0 }, rain: { value: calm ? 0.35 : 1 }, sway: { value: calm ? 0 : 1 }, sun: { value: 1 },
    mirror: { value: mirrorRT.texture }, mirrorMatrix: { value: new THREE.Matrix4() }, mirrorOn: { value: 0 }, blood: { value: null }, bloodHalf: { value: BLOOD_HALF },
  };

  const plane = (half, tex, hole) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), floorMaterial(tex, half, u, hole));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
    return m;
  };
  const water = createWater(renderer, u, BLOOD_HALF), blood = createBlood(renderer, scene, u); blood.sea = water;
  const flash = new THREE.PointLight(0xffffff, 0, 6, 1.6); scene.add(flash); // cannon fire and magic; dark the rest of the time
  const floors = [plane(BOARD_EDGE, bakeFloor(renderer, BOARD_EDGE, 4096, true), false), plane(20, bakeFloor(renderer, 20, 4096, false), true)];
  const text = letters(); scene.add(text);
  const dome = sky(u); scene.add(dome);
  const blocks = { w: bakeStone(renderer, 'ivoryMarble'), b: bakeStone(renderer, 'greenMarble') };
  const pillars = colonnade(scene, blocks.w);
  const green = plants(scene, u);
  const rain = rainfall(scene, u);

  const sun = new THREE.DirectionalLight(0xfff1dc, 3.4);
  sun.position.set(-7.5, 11, -10.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
  sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun);

  // Soft light with no source, for the places that are too dark to light themselves.
  const fill = new THREE.HemisphereLight(0xdfe6ff, 0x4a4038, 0); scene.add(fill);
  const lights = {}; let worlds = null, sunny = 3.4, boost = 1;
  // Everything is lit from the place itself: a small picture of it, taken from the middle of the board.
  function lightFrom(name) {
    if (!lights[name]) {
      const place = new Set([...floors, dome, sun, fill, green, ...pillars.yard]), away = scene.children.filter((o) => o.visible && !place.has(o) && !o.userData.place); away.forEach((o) => (o.visible = false));
      const auto = renderer.getRenderTarget(); renderer.shadowMap.needsUpdate = true; u.mirrorOn.value = 0; const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = null; lights[name] = pmrem.fromScene(scene, 0, 0.1, 130, { position: new THREE.Vector3(0, 1.4, 0) }).texture; pmrem.dispose(); renderer.setRenderTarget(auto); away.forEach((o) => (o.visible = true));
    }
    scene.environment = lights[name]; u.mirrorOn.value = 1; renderer.shadowMap.needsUpdate = true;
  }
  let own1 = null, own1Of = 0; const plain = { ...floors[0].material.userData.own };  const stoneA = plain.tA.value, stoneB = plain.tB.value;
  function dress(W, name) {
    const [r, g, b, d] = W.fog; scene.fog.color.setRGB(r, g, b); scene.fog.density = d; sun.color.set(W.sun[0]); sunny = W.sun[1]; sun.position.set(...W.sun[2]); fill.intensity = (W.fill || 0) * 2; boost = W.bright || 1;
    u.rain.value = (calm ? 0.35 : 1) * W.rain; rain.forEach((o) => { o.visible = W.rain > 0; }); u.sway.value = calm ? 0 : W.sway; u.wet.value = W.wet; scene.environmentIntensity = W.env;
    pillars.yard.forEach((o) => { o.visible = !!W.yard; }); green.visible = !!W.green; const own = floors[1].material.userData.own; own.uTint.value.set(...(W.out || [1, 1, 1])).multiplyScalar(boost); floors[0].material.userData.own.uTint.value.setScalar(boost === 1 ? 1 : 1.12); own.uWater.value = W.water || 0;
    const f = floors[0].material.userData.own, style = BOARDS[name] || 0; if (style && style !== own1Of) { const was = own1; own1 = bakeFloor(renderer, BOARD_EDGE, 4096, true, style); own1Of = style; was?.free(); } f.tA.value = style ? own1[0] : stoneA; f.tB.value = style ? own1[1] : stoneB;
    if (W.env) lightFrom(name); else { scene.environment = lights.rain; scene.environmentIntensity = 0.16; }
    looks.set(W.look || 'real', grade); resize();
  }

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.10, 0.6, 1.0);
  // One very bright pixel, such as sun on a raindrop, must not bloom into a star.
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace('65504.0', '6.0');
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: u.time },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
      void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; float l=dot(c,vec3(.21,.72,.07));
        c=mix(vec3(l),c,.96); c=mix(c,c*c*(3.-2.*c),.25);
        vec2 q=vUv-.5; c*=1.-.75*pow(dot(q,q)*1.7,1.4);
        c+=(fract(sin(dot(vUv*917.+fract(uTime),vec2(12.99,78.23)))*43758.5)-.5)*.018;
        gl_FragColor=vec4(c,1.); }`,
  });
  composer.addPass(grade); grade.uniforms.uTime = u.time; const looks = createLooks(composer, scene, camera, u, renderer, calm);

  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enablePan: false, enableDamping: true, dampingFactor: 0.07, minPolarAngle: 0.02, maxPolarAngle: 1.36, rotateSpeed: 0.6 });
  controls.target.set(0, 0.1, 0);

  // Draw the scene from below the floor's surface, for the wet reflections.
  const mirrorCam = new THREE.PerspectiveCamera(), target = new THREE.Vector3(), dir = new THREE.Vector3();
  function renderMirror() {
    camera.updateMatrixWorld();
    camera.getWorldDirection(dir);
    mirrorCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
    mirrorCam.up.set(0, 1, 0).applyQuaternion(camera.quaternion); mirrorCam.up.y *= -1;
    mirrorCam.lookAt(target.copy(mirrorCam.position).add(dir.set(dir.x, -dir.y, dir.z)));
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix); mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    mirrorCam.updateMatrixWorld();
    u.mirrorMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    const hidden = [...floors, text, ...rain, ...blood.meshes, looks.words, ...api.hideInMirror].filter((o) => o.visible);
    hidden.forEach((o) => (o.visible = false));
    renderer.setRenderTarget(mirrorRT);
    renderer.clear();
    api.far(true); // light copies of the statues; the shadows are drawn in this pass too
    renderer.render(scene, mirrorCam);
    api.far(false);
    renderer.setRenderTarget(null);
    hidden.forEach((o) => (o.visible = true));
  }

  let quality = Math.min(devicePixelRatio, 2), w = 1, h = 1, offset = 0;
  function resize() {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
    camera.aspect = w / h;
    // Narrow windows need a wider view to keep the whole board in sight.
    camera.fov = camera.aspect > 1.25 ? 33 : Math.min(78, 2 * Math.atan(Math.tan((33 * Math.PI) / 360) * (1.25 / camera.aspect)) * (180 / Math.PI));
    // Keep the board centred in the part of the window the start panel leaves free.
    if (offset && w > 900) camera.setViewOffset(w, h, -offset / 2, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    const grain = looks.now === 'pixel' ? Math.max(2, Math.round(h / 300)) : 0; canvas.style.imageRendering = grain ? 'pixelated' : ''; // in the pixel world one point of the canvas is one large square on the screen
    renderer.setPixelRatio(grain ? 1 / grain : looks.sharp ? Math.min(devicePixelRatio, 1.5) : quality); renderer.setSize(w, h, false); // letters stay sharp, whatever the rest costs
    composer.setPixelRatio(grain ? 2 / grain : quality); composer.setSize(w, h);
    mirrorRT.setSize(Math.max(1, Math.round(w * quality * 0.5)), Math.max(1, Math.round(h * quality * 0.5)));
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  // Lower the picture size a little if the graphics chip cannot keep up.
  // If a cut does not make things faster, something else is the limit (a hidden or
  // power-saving window), so the sharper picture comes back.
  // When there is room to spare, the sharpness climbs back; a level that proved too slow is not tried again.
  const best = quality; let spent = 0, frames = 0, tried = null, rest = 2, easy = 0, limit = quality;
  function adapt(dt) {
    if (dt >= 0.5 || document.hidden || api.cinema || looks.now === 'pixel') { spent = frames = 0; return; }
    if (dt > 0.09) return; // a one-off hiccup, such as something being loaded, says nothing about speed
    spent += dt; frames++;
    if (spent < 1.5) return;
    const fps = frames / spent;
    spent = frames = 0;
    if (tried) {
      if (fps < tried.fps * 1.12) { quality = tried.quality; limit = Math.max(limit, quality); rest = 20; resize(); }
      tried = null;
    } else if (rest > 0) rest--;
    else if (fps < 40 && quality > 0.6) {
      limit = Math.min(limit, quality - 0.02); easy = 0;
      tried = { fps, quality };
      quality = Math.max(0.6, quality * Math.max(0.7, Math.sqrt(fps / 52)));
      resize();
    } else if (fps > 54 && quality < Math.min(best, limit) - 0.03 && ++easy > 3) { easy = 0; quality = Math.min(best, limit, quality * 1.12); resize(); }
  }

  const api = {
    renderer, scene, camera, controls, canvas, u, blocks, blood, flash, get target() { return composer.renderTarget1; }, pillars, cinema: false, far() {}, hideInMirror: [],
    moved() { renderer.shadowMap.needsUpdate = true; },
    get quality() { return quality; }, get look() { return worlds.now; }, set look(name) { worlds.set(name); }, get drawn() { return looks.now; }, get shouting() { return looks.shouting; }, shout(p, f) { looks.shout(p, f); worlds.shout(p, f); }, calm, lift(m, sec) { worlds.lift(m, sec); }, get strings() { return worlds.strings; }, get view() { return worlds.view; },
    panel(px) { offset = px; resize(); },
    frame(dt) {
      adapt(dt);
      u.time.value += Math.min(dt, 0.1);
      const t = u.time.value;
      u.sun.value = 0.92 + 0.16 * Math.sin(t * 0.11) + 0.08 * Math.sin(t * 0.27 + 2); // clouds passing
      worlds.update(Math.min(dt, 0.05)); sun.intensity = sunny * u.sun.value + worlds.flash * 9;
      if (!api.cinema) controls.update();
      blood.update(dt);
      renderMirror();
      looks.before(dt, quality, w, h); composer.render(dt);
    },
  };
  worlds = createWorlds(api, dress); worlds.set('rain'); u.mirrorOn.value = 1;
  return api;
}
