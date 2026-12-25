// One monster = many parts that move, but only three or four draws: all its parts are poured into one skinned mesh per material, each part a bone.
// The groups the kit made stay what they are (they are the bones), so everything still moves by turning a part.
import * as T from 'three';
const made = new WeakMap(), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('look.js changed, skin.js does not know its shader any more: ' + a); return s.split(a).join(b); };
const POS = 'vec3 transformed=position, objectNormal=normal;\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>\n';
function skinned(m) {
  if (made.has(m)) return made.get(m); let v = m.vertexShader;
  if (v.includes('aA.xyz')) { v = swap(v, 'void main(){', 'vec3 at2(vec3 p,vec2 j,float k){ vec4 q=bindMatrix*vec4(p,1.); return (bindMatrixInverse*(getBoneMatrix(j.x)*q*(1.-k)+getBoneMatrix(j.y)*q*k)).xyz; }\nvoid main(){'); v = swap(v, 'vec3 pa=aA.xyz,pb=aB.xyz;', 'vec3 pa=at2(aA.xyz,aJ.xy,aW.x),pb=at2(aB.xyz,aJ.zw,aW.y);'); v = '#include <skinning_pars_vertex>\nin vec4 aJ; in vec2 aW;\n' + v; }
  else { v = swap(v, 'void main(){', 'void main(){ ' + POS); v = swap(v, 'vec4(position,1.)', 'vec4(transformed,1.)'); v = swap(v, 'mat3(modelMatrix)*normal', 'mat3(modelMatrix)*objectNormal'); v = '#include <skinning_pars_vertex>\n' + v; }
  // white where it was hit, broken where it was hit before (hitfeel.js; uScar: on the resting body, so it goes along with the part): xyz the place in the world, w how far around it
  let f = m.fragmentShader, u = m.uniforms; if (f.includes('vP,vN,vCol')) { u = { ...u, uHit: { value: new T.Vector4(0, 0, 0, 0) }, uScar: { value: Array.from({ length: 4 }, () => new T.Vector4()) } }; const e = f.lastIndexOf('}'); f = f.slice(0, e) + ' for(int i=0;i<4;i++){ vec4 s=uScar[i]; if(s.w<=0.) continue; vec3 e=vRest-s.xyz; float l=length(e)/s.w; if(l>1.5) continue; float a=atan(e.y,e.x+e.z), n=sin(a*3.+s.x*40.)*.16+sin(a*7.+s.y*60.)*.12+sin(a*13.)*.06, r=l+n; float k=smoothstep(.06,.0,abs(fract(a*1.115+s.x*9.+sin(l*7.+s.z*30.)*.13)-.5)*l)*(1.-smoothstep(.9,1.45,l+n)); o.rgb*=1.-.8*k; o.rgb=mix(o.rgb,o.rgb*vec3(.3,.25,.22),1.-smoothstep(.42,.48,r)); o.rgb*=1.-.75*smoothstep(.1,.02,abs(r-.47)); }' +
    ' if(uHit.w>0.) o.rgb=mix(o.rgb,vec3(1.,.95,.84),smoothstep(1.,.82,distance(vP,uHit.xyz)/uHit.w)); }' + f.slice(e + 1); f = swap(f, 'in vec3 vP,vN,vCol;', 'uniform vec4 uHit,uScar[4]; in vec3 vRest,vP,vN,vCol;'); }
  if (f.includes('uScar')) v = swap(v, 'void main(){ vec3 transformed', 'out vec3 vRest; void main(){ vRest=position; vec3 transformed');
  const k = new T.ShaderMaterial({ glslVersion: m.glslVersion, uniforms: u, vertexShader: v, fragmentShader: f, side: m.side }); made.set(m, k); return k;
}
const cat = (list, C) => { const o = new C(list.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of list) { o.set(a, i); i += a.length; } return o; };
// soft: { part: (point in the monster's rest axes) => [other part, weight 0..1, first part when it is not this one] }  bends a part between two bones
export function pack(A, soft = {}) {
  const names = Object.keys(A.parts), bones = names.map(n => A.parts[n]), back = A.root.parent, bag = new Map(), v = new T.Vector3(), box = new T.Box3(), info = {};
  if (back) back.remove(A.root); const keep = [A.root.position.clone(), A.root.quaternion.clone(), A.root.scale.clone()]; A.root.position.set(0, 0, 0); A.root.quaternion.identity(); A.root.scale.set(1, 1, 1); A.root.updateMatrixWorld(true);
  const inv = bones.map(b => b.matrixWorld.clone().invert());
  bones.forEach((g, i) => { const own = new T.Box3(), nm = new T.Matrix3().getNormalMatrix(g.matrixWorld), sf = soft[names[i]], plain = [i, i, 0], E = g.matrixWorld.elements, F = nm.elements, lo = own.min, hi = own.max;
    // a point of the part into the monster's axes, in place (plain numbers: thousands of points for each monster)
    const move = (a, k) => { const x = a[k], y = a[k + 1], z = a[k + 2]; if (x < lo.x) lo.x = x; if (y < lo.y) lo.y = y; if (z < lo.z) lo.z = z; if (x > hi.x) hi.x = x; if (y > hi.y) hi.y = y; if (z > hi.z) hi.z = z; const w = 1 / (E[3] * x + E[7] * y + E[11] * z + E[15]); a[k] = v.x = (E[0] * x + E[4] * y + E[8] * z + E[12]) * w; a[k + 1] = v.y = (E[1] * x + E[5] * y + E[9] * z + E[13]) * w; a[k + 2] = v.z = (E[2] * x + E[6] * y + E[10] * z + E[14]) * w; };
    for (const m of g.children.filter(c => c.isMesh)) { g.remove(m); const G = m.geometry, a = G.attributes, key = m.material.uuid + (m.userData.noShadow ? 1 : 0); if (!bag.has(key)) bag.set(key, { m, line: !!a.aA, c: {} }); const c = bag.get(key).c, put = (k, x) => (c[k] ||= []).push(x);
      const bone = p => { const r = sf?.(p); return r ? [r[2] ? names.indexOf(r[2]) : i, names.indexOf(r[0]), r[1]] : [i, i, 0]; };
      if (a.aA) { const N = a.aA.count, J = new Uint8Array(N * 4), W = new Float32Array(N * 2); for (const [k, e] of [['aA', 0], ['aB', 1]]) { const x = a[k].array.slice(); for (let j = 0; j < N; j++) { move(x, j * 4); const b = sf ? bone(v) : plain; J[j * 4 + e * 2] = b[0]; J[j * 4 + e * 2 + 1] = b[1]; W[j * 2 + e] = b[2]; } put(k, x); } put('aC', a.aC.array); put('aS', a.aS.array); put('aJ', J); put('aW', W); }
      else { const N = a.position.count, x = a.position.array.slice(), q = a.normal.array.slice(), J = new Uint8Array(N * 4), W = new Float32Array(N * 4); for (let j = 0; j < N; j++) { move(x, j * 3); const r = j * 4, a0 = q[r], a1 = q[r + 1], a2 = q[r + 2], nx = F[0] * a0 + F[3] * a1 + F[6] * a2, ny = F[1] * a0 + F[4] * a1 + F[7] * a2, nz = F[2] * a0 + F[5] * a1 + F[8] * a2, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); q[r] = Math.round(nx * l * 127); q[r + 1] = Math.round(ny * l * 127); q[r + 2] = Math.round(nz * l * 127); const b = sf ? bone(v) : plain; J[j * 4] = b[0]; J[j * 4 + 1] = b[1]; W[j * 4] = 1 - b[2]; W[j * 4 + 1] = b[2]; }
        put('position', x); put('normal', q); if (a.color) { put('color', a.color.array); put('uv', a.uv.array); put('aK', a.aK.array); } put('skinIndex', J); put('skinWeight', W); }
      G.dispose(); }
    if (own.isEmpty()) own.expandByPoint(v.set(0, 0, 0)); info[names[i]] = { c: own.getCenter(new T.Vector3()), h: own.getSize(new T.Vector3()).multiplyScalar(.5) }; box.union(own.clone().applyMatrix4(g.matrixWorld)); });
  const sk = new T.Skeleton(bones, inv), ball = new T.Sphere(new T.Vector3(), 3), out = [], size = { position: 3, normal: 4, uv: 2, color: 4, aK: 4, skinIndex: 4, skinWeight: 4, aA: 4, aB: 4, aC: 4, aS: 2, aJ: 4, aW: 2 }, unit = { normal: 1, color: 1, aC: 1 };
  for (const { m, line, c } of bag.values()) {
    const g = line ? new T.InstancedBufferGeometry() : new T.BufferGeometry(); for (const k in c) { const x = cat(c[k], c[k][0].constructor); g.setAttribute(k, line ? new T.InstancedBufferAttribute(x, size[k], !!unit[k]) : new T.BufferAttribute(x, size[k], !!unit[k])); }
    if (line) { g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = g.attributes.aA.count; }
    const s = new T.SkinnedMesh(g, skinned(m.material)); s.userData.noShadow = m.userData.noShadow; s.renderOrder = m.renderOrder; s.bind(sk, new T.Matrix4()); s.boundingBox = box.clone(); s.boundingSphere = ball; g.boundingSphere = ball; g.boundingBox = s.boundingBox; A.root.add(s); out.push(s); }
  A.root.position.copy(keep[0]); A.root.quaternion.copy(keep[1]); A.root.scale.copy(keep[2]); if (back) back.add(A.root);
  A.draws = out.length; A.meshes = out; A.ball = ball; A.info = info; A.frame = b => { for (const s of out) s.boundingBox.copy(b); }; return A;
}
