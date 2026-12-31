// Solid blocks of marble, painted once as 3D textures. Pieces are then "carved" out of a block,
// so the veins run through them, and each pixel costs one lookup instead of hundreds of sums.
import * as THREE from 'three';
import { NOISE, noiseTexture } from './noise.js';

export const BLOCK = 3; // how much stone one block holds; it mirrors beyond that

export function bakeStone(renderer, colour, size = 160) {
  const rt = new THREE.WebGL3DRenderTarget(size, size, size, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  Object.assign(rt.texture, { wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, wrapR: THREE.MirroredRepeatWrapping });
  const mat = new THREE.ShaderMaterial({
    depthTest: false, uniforms: { z: { value: 0 }, tNoise: noiseTexture },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 vUv; uniform float z; ${NOISE}
      void main(){ vec3 p=vec3(vUv,z)*${BLOCK.toFixed(1)}; gl_FragColor=vec4(sqrt(${colour}(p)),fbm(p*2.,5)); }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), cam = new THREE.Camera(), old = renderer.getRenderTarget();
  quad.frustumCulled = false;
  for (let i = 0; i < size; i++) { mat.uniforms.z.value = (i + 0.5) / size; renderer.setRenderTarget(rt, i); renderer.render(quad, cam); }
  renderer.setRenderTarget(old);
  mat.dispose(); quad.geometry.dispose();
  return rt.texture;
}
