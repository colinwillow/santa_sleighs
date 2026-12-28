// THE WORKS over the head of Main Street (Colin loves the factory over the street): one flat picture with lit windows, far behind the North Pole, seen from the sign on. The picture itself: ../corner/place/horizon.js; here its size and its smoke.
//   works(S) once the ground is laid
import * as T from 'three';
import { U } from '../corner/look.js';
// big: so much larger than at the end of the old street; chimneys: where smoke comes out, in the picture's own metres (x, y), how much of it
export const WORKS = { big: 1.9, chimneys: [[-14, 25.4, 1], [-8.6, 23.2, .7]], puffs: 22, z: -141.5 };
export function works(S) {
  let W = null; S.rim.traverse(o => { if (o.userData.rise) W = o; }); if (!W) return null; W.name = 'works'; W.scale.set(WORKS.big, WORKS.big, 1); W.updateMatrixWorld(true);
  const n = WORKS.puffs, a = new Float32Array(n * WORKS.chimneys.length * 4), c = new Float32Array(n * WORKS.chimneys.length * 3), r = Math.random; WORKS.chimneys.forEach((q, k) => { for (let i = 0; i < n; i++) { a.set([(i + k * .5) / n, r(), r(), q[2]], (k * n + i) * 4); c.set([q[0], q[1], WORKS.z], (k * n + i) * 3); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(c, 3)); g.setAttribute('aD', new T.BufferAttribute(a, 4));
  // it leans with the wind, grows and goes over into the sky's own green
  const m = new T.Points(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: `in vec4 aD; uniform float uT; uniform vec3 uPx; out float vF;
    void main(){ float t=fract(aD.x+uT*.012); vec3 p=position+vec3(t*22.+sin(t*8.+aD.y*3.)*1.2,t*15.+(aD.z-.5)*3.*t,0.); vec4 q=viewMatrix*modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; vF=t; gl_PointSize=(2.2+9.*sqrt(t)*(.6+.6*aD.y))*aD.w*${WORKS.big.toFixed(2)}*.62*(1.-t*t*.8)*projectionMatrix[1][1]*uPx.y*.5/max(-q.z,1.); }`,
    fragmentShader: `in float vF; out vec4 o; void main(){ vec2 c=gl_PointCoord-.5; if(length(c)>.48) discard; o=vec4(mix(vec3(.34,.47,.41),vec3(.23,.39,.34),vF)*(c.x+c.y>.2?.9:1.),1.); }` })); m.frustumCulled = false; m.renderOrder = -1; m.userData.noShadow = 1; W.add(m); return W;
}
