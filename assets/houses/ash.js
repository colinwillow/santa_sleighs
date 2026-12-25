// Soot out of a chimney, drawn like the chimney smoke: a few round puffs that swell, drift up and shrink away, two soft dark tones and one lighter edge.
// const s = ashes(); scene.add(s.mesh); s.puff(at, drift, size); s.step(dt)     (used like assets/home/soot.js)
import * as T from 'three';
import { U, COMMON } from '../../pieces/corner/look.js';
const N = 16;
export function ashes() {
  const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .09 * Math.sin(x * 3.1 + 1) * Math.sin(y * 2.7 + z * 3.3); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals();
  const mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U }, vertexShader: 'out vec3 vN; flat out float vT; void main(){ mat4 m=modelMatrix*instanceMatrix; vec4 q=viewMatrix*m*vec4(position,1.); vN=normalize(mat3(viewMatrix)*mat3(m)*position); vT=mod(float(gl_InstanceID),3.); gl_Position=projectionMatrix*q; }',
    fragmentShader: COMMON + 'in vec3 vN; flat in float vT; out vec4 o; void main(){ vec3 n=normalize(vN); float w=.10*sin(n.y*9.+vT*2.)+.07*sin(n.x*13.+vT); vec3 c=mix(vec3(.205,.20,.17),vec3(.262,.256,.22),st(-.15+w,n.y)); c=mix(c,vec3(.43,.44,.375),st(.80+w*.6,dot(n.xy,normalize(vec2(-.6,.8))))); o=vec4(paper(c),1.); }' });
  const mesh = new T.InstancedMesh(g, mat, N), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(); mesh.frustumCulled = false; mesh.visible = false; mesh.userData.noShadow = 1;
  const bit = Array.from({ length: N }, () => ({ p: new T.Vector3(), v: new T.Vector3(), t: 9, s: 1, end: 1 }));
  return { mesh,
    puff(at, drift, size = 1) { mesh.visible = true; bit.forEach((b, i) => { const a = i * 2.4, r = i < 4 ? .5 : 1.1 + (i % 3) * .5; b.p.copy(at); b.v.set(Math.cos(a) * r, .3 + (i * 3 % 5) * .42, Math.sin(a) * r).multiplyScalar(size * 1.1).add(drift); b.t = -(i % 5) * .035; b.s = (i < 4 ? .19 : .075 + (i * 5 % 4) * .03) * size; b.end = .85 + (i * 7 % 5) * .13; }); },
    step(dt) { if (!mesh.visible) return; let on = false; bit.forEach((b, i) => { b.t += dt; if (b.t < b.end) on = true; b.v.multiplyScalar(Math.exp(-3.2 * dt)); b.v.y += .55 * dt; b.p.addScaledVector(b.v, dt); const u = b.t / b.end, k = u <= 0 || u >= 1 ? 1e-4 : (1 - (1 - Math.min(1, u / .28)) ** 2) * (1 - Math.max(0, (u - .4) / .6) ** 1.6); mesh.setMatrixAt(i, M.compose(b.p, Q, S.setScalar(Math.max(1e-4, k * b.s)))); }); mesh.instanceMatrix.needsUpdate = true; mesh.visible = on; } };
}
