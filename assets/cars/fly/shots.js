// The sleigh's two guns: bright strokes in the air, snow and splinters where they land. Two draws, only while something flies.
import * as T from 'three';
import { U, COMMON } from '../../../pieces/corner/look.js';
const N = 28, K = 70, EVERY = .075, SPEED = 95;
// many small things in one draw. kind 0: one colour each; 1: the geometry's own colours (vc; below 0 = the one's own colour); 2: the ink round it; 3: a light, flat colour
export function pool(S, g, n, kind, both) {
  const m = new T.InstancedMesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, side: kind === 2 ? T.BackSide : both ? T.DoubleSide : T.FrontSide, defines: { USE_INSTANCING_COLOR: '', KIND: kind }, vertexShader: `
#if KIND==1
in vec3 vc;
#endif
out vec3 n; out vec3 c; out float vD; void main(){ mat4 m=modelMatrix*instanceMatrix; n=mat3(m)*normal; c=instanceColor;
#if KIND==1
if(vc.x>=0.) c=vc;
#endif
vec4 q=viewMatrix*m*vec4(position,1.); vD=-q.z; gl_Position=projectionMatrix*q; }`, fragmentShader: COMMON + (kind === 3 ? 'in vec3 n,c; in float vD; out vec4 o; void main(){ o=vec4(paper(mix(c,fog(c,vD,0.),.5)),1.); }' : kind === 2 ? 'in vec3 n,c; in float vD; out vec4 o; void main(){ o=vec4(paper(fog(vec3(.075,.095,.075),vD,0.)),1.); }' : 'in vec3 n,c; in float vD; out vec4 o; void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; vec3 k=mix(c*vec3(.43,.62,.62),c,st(.15,dot(N,normalize(vec3(.3,.8,.35))))); o=vec4(paper(fog(k,vD,0.)),1.); }') }), n);
  m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceMatrix.array.fill(0); m.frustumCulled = false; m.visible = false; m.userData.noShadow = 1; S.scene.add(m); return m;
}
export function shots(S, W, snd) {
  const mk = (g, n, f) => { const m = new T.InstancedMesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: 'out vec3 n; out vec3 c; out float vD; void main(){ mat4 m=modelMatrix*instanceMatrix; n=normalize(mat3(m)*normal); c=instanceColor; vec4 q=viewMatrix*m*vec4(position,1.); vD=-q.z; gl_Position=projectionMatrix*q; }', fragmentShader: COMMON + f, defines: { USE_INSTANCING_COLOR: '' } }), n); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.frustumCulled = false; m.visible = false; m.userData.noShadow = 1; m.count = n; S.scene.add(m); return m; };
  const L = mk(new T.BoxGeometry(.045, .045, 1), N, 'in vec3 n,c; in float vD; out vec4 o; void main(){ o=vec4(c,1.); }'), G = mk(new T.IcosahedronGeometry(1, 0), K, 'in vec3 n,c; in float vD; out vec4 o; void main(){ vec3 k=mix(c*vec3(.43,.62,.62),c,st(.15,dot(n,normalize(vec3(.3,.8,.35))))); o=vec4(paper(fog(k,vD,0.)),1.); }');
  const l = Array.from({ length: N }, () => ({ t: 0, p: new T.Vector3(), d: new T.Vector3(), far: 0, go: 0 })), g = Array.from({ length: K }, () => ({ t: 0, len: 1, p: new T.Vector3(), v: new T.Vector3(), s: 0 })), m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), z = new T.Vector3(0, 0, 1), a = new T.Vector3(), d = new T.Vector3(), up = new T.Vector3(), col = new T.Color(); let li = 0, gi = 0, wait = 0, side = 0;
  const hit = {}, puff = (p, snow) => { for (let i = 0; i < 5; i++) { const o = g[gi]; o.t = o.len = .35 + Math.random() * .3; o.p.copy(p); o.v.set(Math.random() * 3 - 1.5, 1.4 + Math.random() * 2.6, Math.random() * 3 - 1.5); o.s = .035 + Math.random() * .055; G.setColorAt(gi, col.setRGB(...(snow || i < 2 ? [.80, .77, .65] : [.62, .42, .22]))); gi = (gi + 1) % K; } G.instanceColor.needsUpdate = true; };
  const E = { fired: 0 }; E.step = (dt, J, A, X) => {
    wait -= dt; if (J.fire && X.fire > .55 && wait <= 0) { wait = EVERY; side ^= 1; E.fired++; const sp = A.spots[side ? 'muzzleL' : 'muzzleR'], at = sp.at || sp; if (sp.isObject3D) sp.getWorldPosition(a); else A.parts.body.localToWorld(a.set(at[0], at[1], at[2])); const p = J.aim, y = J.yaw; d.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)); d.x += (Math.random() - .5) * .02; d.y += (Math.random() - .5) * .02; d.z += (Math.random() - .5) * .02; d.normalize(); hit.n = null; let far = W.ray(a, d, 60, 0, hit); if (d.y < -.01) { const f = (a.y - W.floor(a.x, a.z)) / -d.y; if (f < far) { far = f; hit.n = 'snow'; } } const o = l[li]; li = (li + 1) % N; o.p.copy(a); o.d.copy(d); o.far = far; o.go = 0; o.t = 1; o.snow = hit.n === 'snow'; o.hit = !!hit.n; snd.shot(); J.vp -= .05; J.vel.addScaledVector(d, -.04); }
    let on = false; for (let i = 0; i < N; i++) { const o = l[i]; if (o.t > 0) { on = true; o.go += SPEED * dt; if (o.go >= o.far) { o.t = 0; if (o.hit) puff(a.copy(o.p).addScaledVector(o.d, o.far - .05), o.snow); } } const len = o.t > 0 ? Math.min(2.6, o.far - Math.max(0, o.go - 2.6)) : 0; m.compose(a.copy(o.p).addScaledVector(o.d, o.go - len * .5), q.setFromUnitVectors(z, o.t > 0 ? o.d : z), s.set(len ? 1 : 0, len ? 1 : 0, len)); L.setMatrixAt(i, m); L.setColorAt(i, col.setRGB(.97, .86, .48)); } L.visible = on; if (on) L.instanceMatrix.needsUpdate = L.instanceColor.needsUpdate = true;
    on = false; for (let i = 0; i < K; i++) { const o = g[i]; if (o.t > 0) { on = true; o.t -= dt; o.v.y -= 9 * dt; o.p.addScaledVector(o.v, dt); } const k = o.t > 0 ? o.s * (.4 + .6 * o.t / o.len) : 0; m.compose(o.p, q.setFromAxisAngle(up.set(.6, .8, 0), o.t * 9 + i), s.set(k, k, k)); G.setMatrixAt(i, m); } G.visible = on; if (on) G.instanceMatrix.needsUpdate = true; };
  return E;
}
