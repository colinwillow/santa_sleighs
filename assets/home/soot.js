// soot(light, dark) = other colours, e.g. crumbs
// Soot: ragged lumps in two flat tones, like the chimney smoke but dark. They burst out, tear into holes and are gone in under a second.
// const s = soot(); scene.add(s.mesh); s.puff(at, drift, size); s.step(dt)
import * as T from 'three';
const N = 34;
// soot([light tone], [dark tone]): his own two tones, for the open air at night, for crumbs
export function soot(light = [.43, .385, .305], dark = [.175, .155, .125]) {
  const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5, k = .72 + .5 * (h - Math.floor(h)); p.setXYZ(i, x * k, y * k, z * k); }
  const life = new T.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('aL', life);
  const mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, vertexShader: `in float aL; out vec3 vO,vW; out float vL; flat out float vT; void main(){ vO=position; vL=aL; vT=mod(float(gl_InstanceID),5.)<2.?1.:0.; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    uniforms: { uA: { value: light }, uB: { value: dark } }, fragmentShader: `uniform vec3 uA,uB; in vec3 vO,vW; in float vL; flat in float vT; out vec4 o; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
    float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    void main(){ if(n(vO*2.6)*.65+n(vO*6.)*.35<vL) discard; vec3 m=normalize(cross(dFdx(vW),dFdy(vW))); m*=sign(dot(m,cameraPosition-vW)); o=vec4(dot(m,normalize(vec3(-.45,.8,.35)))>(vT>.5?-.35:.45)?uA:uB,1.); }` });
  const mesh = new T.InstancedMesh(g, mat, N), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), up = new T.Vector3(.3, .8, .5).normalize(); mesh.frustumCulled = false; mesh.visible = false; mesh.userData.noShadow = 1;
  const bit = Array.from({ length: N }, () => ({ p: new T.Vector3(), v: new T.Vector3(), t: 9, s: 1, a: 0 }));
  return { mesh,
    puff(at, drift, size = 1) { mesh.visible = true; bit.forEach((b, i) => { const a = i * 2.4, r = .5 + (i * 7 % 5) * .55; b.p.copy(at); b.v.set(Math.cos(a) * r, .15 + (i * 3 % 7) * .24, Math.sin(a) * r).multiplyScalar(size * 1.25).add(drift); b.t = -(i % 4) * .025; b.s = (.05 + (i * 5 % 6) * .017) * size; b.a = a; }); },
    step(dt) { if (!mesh.visible) return; let on = false; bit.forEach((b, i) => { b.t += dt; const end = .5 + (i % 5) * .11; if (b.t < end) on = true; b.v.multiplyScalar(Math.exp(-3 * dt)); b.v.y += .5 * dt; b.p.addScaledVector(b.v, dt); const k = b.t < 0 || b.t > end ? 1e-4 : Math.min(1, b.t / .1) * (1 + b.t * 1.3); life.array[i] = Math.max(0, (b.t - .03) / (end - .03)) * .5 + (b.t > .03 ? .24 : 0); Q.setFromAxisAngle(up, b.a + b.t * 1.5); mesh.setMatrixAt(i, M.compose(b.p, Q, S.setScalar(k * b.s))); }); life.needsUpdate = mesh.instanceMatrix.needsUpdate = true; mesh.visible = on; } };
}
