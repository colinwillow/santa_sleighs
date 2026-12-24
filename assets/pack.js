// Many moving parts, few draws. All parts of an asset are drawn together, one mesh per material (fill, cut-out, outline, ink: 1 to 4 draws), moving or not. kit.js does this for every asset by itself.
// Each part's group is a bone: the meshes inside it stay where they were (switched off, layers = 0) and their numbers ARE a stretch of the big mesh's memory, so writing into an attribute and setting needsUpdate still works.
// What cannot be drawn together takes itself out and is drawn alone again: a mesh that is hidden, turned, or given another material or geometry or its own onBeforeRender (hide or turn the PART instead, that is free).
import * as T from 'three';
const made = new WeakMap(), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('pack.js: look.js has changed at ' + a); return s.split(a).join(b); };
function boned(m) {
  if (made.has(m)) return made.get(m); let v = m.vertexShader;
  v = swap(v, 'void main(){', 'void main(){ mat4 bn=getBoneMatrix(skinIndex.x); ');
  if (v.includes('aA.xyz')) { v = swap(v, 'vec4(pa,1.)', 'bn*vec4(pa,1.)'); v = swap(v, 'vec4(pb,1.)', 'bn*vec4(pb,1.)'); } else { v = swap(v, 'modelMatrix*vec4(position,1.)', 'modelMatrix*bn*vec4(position,1.)'); v = swap(v, 'mat3(modelMatrix)*normal', 'mat3(modelMatrix)*mat3(bn)*normal'); }
  const k = m.clone(); k.uniforms = m.uniforms; k.vertexShader = '#include <skinning_pars_vertex>\n' + v; made.set(m, k); return k;
}
const KEYS = { fill: ['position', 'normal', 'color', 'uv', 'aK'], ink: ['aA', 'aB', 'aC', 'aS'], hull: ['position', 'normal'] }, kindOf = g => g.attributes.aA ? 'ink' : g.attributes.aK ? 'fill' : 'hull';
const inv = new T.Matrix4(), rel = new T.Matrix4(), ball = new T.Sphere(), FAR = -1e5, ONE = new T.Matrix4();
class Bones extends T.Skeleton { update() {} }

// list: the meshes the kit made, each inside its part. Returns { draws, check } or null when there is nothing to win.
export function pack(root, list) {
  root.updateMatrixWorld(true); list = list.filter(m => m.parent && m.geometry.attributes.position && m.matrixWorld.determinant() > 0); const bag = new Map();
  for (const m of list) { const k = m.material.uuid + kindOf(m.geometry) + (m.userData.noShadow ? 1 : 0); (bag.get(k) || bag.set(k, []).get(k)).push(m); }
  if (bag.size === list.length) return null;
  // the last bone is the drawer for things taken out: far below the world
  const parts = [...new Set(list.map(m => m.parent))], out = [], bones = new Bones(parts, parts.map(() => ONE)); bones.bones = [...parts, new T.Bone()]; bones.boneInverses.push(ONE); bones.boneMatrices = new Float32Array(bones.bones.length * 16); bones.computeBoneTexture();
  const F = bones.boneMatrices, last = parts.length, box = new T.Box3(), sph = new T.Sphere(), src = [], idx = new Map(parts.map((p, i) => [p, i])), balls = parts.map(() => new T.Sphere().makeEmpty()); ONE.toArray(F, last * 16); F[last * 16 + 13] = FAR;
  for (const ms of bag.values()) {
    const kind = kindOf(ms[0].geometry), one = kind === 'ink' ? 'aA' : 'position', N = ms.reduce((n, m) => n + m.geometry.attributes[one].count, 0), g = kind === 'ink' ? new T.InstancedBufferGeometry() : new T.BufferGeometry(), At = kind === 'ink' ? T.InstancedBufferAttribute : T.BufferAttribute;
    for (const k of KEYS[kind]) { const a = ms[0].geometry.attributes[k]; g.setAttribute(k, new At(new a.array.constructor(N * a.itemSize), a.itemSize, a.normalized)); }
    const J = new (last > 255 ? Uint16Array : Uint8Array)(N * 4), W = new Uint8Array(N * 4); let at = 0; g.setAttribute('skinIndex', new At(J, 4)); g.setAttribute('skinWeight', new At(W, 4, true));
    if (kind === 'ink') { g.setAttribute('position', ms[0].geometry.attributes.position.clone()); g.setIndex(ms[0].geometry.index.clone()); g.instanceCount = N; }
    const M = new T.SkinnedMesh(g, boned(ms[0].material)); M.userData.noShadow = ms[0].userData.noShadow; M.userData.packed = true; M.renderOrder = ms[0].renderOrder; M.bindMode = 'detached'; M.bind(bones, ONE);
    for (const m of ms) { const n = m.geometry.attributes[one].count, b = idx.get(m.parent), s = { m, M, at, n, b, g: m.geometry, mat: m.material, vis: m.visible, vs: [] };
      for (const k of KEYS[kind]) { const a = m.geometry.attributes[k], A = g.attributes[k], z = a.itemSize; A.array.set(a.array, at * z); a.array = A.array.subarray(at * z, (at + n) * z); s.vs.push([a, A, a.version, at * z, n * z, k]); }
      for (let i = at; i < at + n; i++) { J[i * 4] = m.visible ? b : last; W[i * 4] = 255; } at += n; m.layers.mask = 0; src.push(s); m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); balls[b].union(m.geometry.boundingSphere); }
    M.boundingSphere = sph; M.boundingBox = box; g.boundingSphere = sph; g.boundingBox = box; g.computeBoundingBox = g.computeBoundingSphere = () => {}; out.push(M); root.add(M);
  }
  const was = new Float32Array(F.length).fill(NaN);
  // where every part stands, seen from the asset; runs with the scene's own matrix update, so whoever moves a part need not know about this
  function sync() {
    const live = root.matrixWorld.determinant() !== 0; if (live) inv.copy(root.matrixWorld).invert(); let ch = false;
    for (let i = 0; i < last; i++) { let on = live; for (let g = parts[i]; g && g !== root; g = g.parent) if (!g.visible) { on = false; break; } if (on) rel.multiplyMatrices(inv, parts[i].matrixWorld); else rel.makeTranslation(0, FAR, 0); const e = rel.elements, o = i * 16; let d = false; for (let j = 0; j < 16; j++) if (!(Math.abs(e[j] - was[o + j]) < 1e-5)) { d = true; break; } if (d) { ch = true; for (let j = 0; j < 16; j++) F[o + j] = was[o + j] = e[j]; } }
    if (!ch) return; bones.boneTexture.needsUpdate = true; sph.makeEmpty(); for (let i = 0; i < last; i++) if (F[i * 16 + 13] > FAR / 2 && !balls[i].isEmpty()) sph.union(ball.copy(balls[i]).applyMatrix4(rel.fromArray(F, i * 16))); if (sph.isEmpty()) sph.set(sph.center.set(0, 0, 0), 0); sph.getBoundingBox(box);
  }
  const old = root.updateMatrixWorld; root.updateMatrixWorld = function (f) { old.call(this, f); sync(); };
  // numbers somebody wrote into a part's mesh go up to the phone; a mesh that went its own way is let go
  function check() {
    for (const s of src) { if (s.free) continue; const { m } = s; let own = m.onBeforeRender !== T.Object3D.prototype.onBeforeRender || m.visible !== s.vis || m.material !== s.mat || m.geometry !== s.g || m.parent !== parts[s.b] || m.position.x || m.position.y || m.position.z || m.rotation.x || m.rotation.y || m.rotation.z || m.scale.x !== 1 || m.scale.y !== 1 || m.scale.z !== 1;
      for (const v of s.vs) { const [a, A, ver, at, n, k] = v; if (s.g.attributes[k] !== a) own = true; else if (a.version !== ver) { v[2] = a.version; if (A.updateRanges.length > 24) { A.clearUpdateRanges(); A.addUpdateRange(0, A.array.length); } else if (!A.updateRanges.some(r => r.start === at && r.count === n)) A.addUpdateRange(at, n); A.needsUpdate = true; s.moved = true; } }
      if (s.moved && !s.wide) { s.wide = true; for (const M of out) M.frustumCulled = false; }
      if (own) { s.free = true; m.layers.mask = 1; const J = s.M.geometry.attributes.skinIndex; for (let i = s.at; i < s.at + s.n; i++) J.array[i * 4] = last; J.needsUpdate = true; R.draws++; R.alone?.(); } }
  }
  const R = { meshes: out, draws: out.length + 0, check, free: () => src.filter(s => s.free).map(s => s.m.parent?.name || '?') }; root.updateMatrixWorld(true); return R;
}
