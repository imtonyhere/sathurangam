// Noise shared by every stone surface.
import * as THREE from 'three';

export const HASH = /* glsl */`
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
`;

// Smooth noise comes from a small block of random numbers. Computing it instead made Windows
// spend a minute preparing the shaders on first start.
export const NOISE = HASH + /* glsl */`
uniform sampler3D tNoise;
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return textureLod(tNoise,(i+f+.5)/64.,0.).r; }
float fbm(vec3 p,int n){ float a=.5,s=0.; for(int i=0;i<n;i++){ s+=a*vn(p); p=p*2.03+vec3(17.1,9.2,5.7); a*=.5; } return s; }
// Thin branching lines: 1 on the vein, 0 away from it.
float veins(vec3 p,float w,int n){ vec3 q=p+2.2*vec3(fbm(p,n),fbm(p+4.7,n),fbm(p+9.1,n)); return 1.-smoothstep(0.,w,abs(vn(q)-.5)); }
vec3 ivoryMarble(vec3 p){
  vec3 c=mix(vec3(.60,.565,.48),vec3(.74,.715,.65),fbm(p*1.4,4));
  c=mix(c,vec3(.24,.21,.17),.62*veins(p*.9,.05,4)*smoothstep(.3,.65,fbm(p*.8+3.,3)));
  c=mix(c,vec3(.42,.36,.27),.35*veins(p*2.4+7.,.035,3));
  return c*(.88+.24*fbm(p*9.,2)); }
vec3 greenMarble(vec3 p){
  vec3 c=mix(vec3(.004,.022,.015),vec3(.018,.088,.060),smoothstep(.25,.75,fbm(p*1.7,5)));
  c=mix(c,vec3(.10,.20,.155),.50*veins(p*.9,.035,4)*smoothstep(.35,.7,fbm(p*.9+5.,3)));
  c=mix(c,vec3(.05,.13,.095),.40*veins(p*2.7+3.,.05,3));
  return c*(.75+.5*fbm(p*8.,2)); }
`;

const N = 64, data = new Uint16Array(N ** 3);
for (let i = 0, a = 1234567; i < data.length; i++) { a = (a * 48271) % 2147483647; data[i] = THREE.DataUtils.toHalfFloat(a / 2147483647); }
const texture = new THREE.Data3DTexture(data, N, N, N);
Object.assign(texture, { format: THREE.RedFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, unpackAlignment: 1, needsUpdate: true });
export const noiseTexture = { value: texture };
