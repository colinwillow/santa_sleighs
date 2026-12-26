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

// a mesh is cut in two when at least this much of it is hidden: what is hidden is then not sent to the graphics chip at all. Less than that is only folded away.
const CUT = { fill: 250, hull: 300, ink: 150 }, MOST = 10;

// parts[x].userData.cell = 'kitchen' (on a part or a group above it): what is hidden together is drawn together, apart from the rest, so a hidden cell sends nothing. Each cell costs its own 1 to 4 draws
const cellOf = (m, root) => { for (let p = m.parent; p && p !== root; p = p.parent) if (p.userData.cell !== undefined) return '|' + p.userData.cell; return ''; };
// list: the meshes the kit made, each inside its part. Returns { draws, check, live } or null when there is nothing to win.
export function pack(root, list) {
  root.updateMatrixWorld(true); list = list.filter(m => m.parent && m.geometry.attributes.position && m.matrixWorld.determinant() > 0); const bag = new Map();
  for (const m of list) { const k = m.material.uuid + kindOf(m.geometry) + (m.userData.noShadow ? 1 : 0) + cellOf(m, root); (bag.get(k) || bag.set(k, []).get(k)).push(m); }
  if (bag.size === list.length) return null;
  // the last bone is the drawer for things taken out: far below the world
  const parts = [...new Set(list.map(m => m.parent))], bones = new Bones(parts, parts.map(() => ONE)); bones.bones = [...parts, new T.Bone()]; bones.boneInverses.push(ONE); bones.boneMatrices = new Float32Array(bones.bones.length * 16); bones.computeBoneTexture();
  const F = bones.boneMatrices, last = parts.length, box = new T.Box3(), sph = new T.Sphere(), src = [], idx = new Map(parts.map((p, i) => [p, i])), balls = parts.map(() => new T.Sphere().makeEmpty()), shown = new Uint8Array(last).fill(1); let segs = []; ONE.toArray(F, last * 16); F[last * 16 + 13] = FAR;
  // pours these meshes into one; also used to cut one in two. The first time their numbers become a stretch of the big one; after a cut they keep that memory (somebody may hold on to the array) and changes are copied over
  function pour(L, wide, again) {
    const { m: m0, kind, one } = L[0], N = L.reduce((n, s) => n + s.n, 0), ink = kind === 'ink', g = ink ? new T.InstancedBufferGeometry() : new T.BufferGeometry(), At = ink ? T.InstancedBufferAttribute : T.BufferAttribute;
    for (const k of KEYS[kind]) { const a = L[0].g.attributes[k]; g.setAttribute(k, new At(new a.array.constructor(N * a.itemSize), a.itemSize, a.normalized)); }
    const J = new (last > 255 ? Uint16Array : Uint8Array)(N * 4), W = new Uint8Array(N * 4); g.setAttribute('skinIndex', new At(J, 4)); g.setAttribute('skinWeight', new At(W, 4, true));
    if (ink) { g.setAttribute('position', m0.geometry.attributes.position.clone()); g.setIndex(m0.geometry.index.clone()); g.instanceCount = N; }
    const M = new T.SkinnedMesh(g, boned(L[0].mat)); M.userData.noShadow = m0.userData.noShadow; M.userData.packed = true; Object.defineProperty(M.userData, 'pack', { get: () => root.userData.bones5, enumerable: false }); M.renderOrder = m0.renderOrder; M.bindMode = 'detached'; M.bind(bones, ONE); M.frustumCulled = !wide; let at = 0;
    for (const s of L) { s.M = M; s.at = at; s.copy = !!again; s.vs = KEYS[kind].map(k => { const a = s.g.attributes[k], A = g.attributes[k], z = a.itemSize; A.array.set(a.array, at * z); if (!again) a.array = A.array.subarray(at * z, (at + s.n) * z); return [a, A, a.version, at * z, s.n * z, k]; }); for (let i = at; i < at + s.n; i++) { J[i * 4] = s.free || !s.vis ? last : s.b; W[i * 4] = 255; } at += s.n; }
    M.boundingSphere = sph; M.boundingBox = box; g.boundingSphere = sph; g.boundingBox = box; g.computeBoundingBox = g.computeBoundingSphere = () => {}; root.add(M); return { M, L, kind, key: L[0].key };
  }
  for (const [key, ms] of bag) { const kind = kindOf(ms[0].geometry), one = kind === 'ink' ? 'aA' : 'position', L = ms.map(m => { const b = idx.get(m.parent), g = m.geometry; g.boundingSphere || g.computeBoundingSphere(); balls[b].union(g.boundingSphere); m.layers.mask = 0; return { m, g, b, kind, one, key, n: g.attributes[one].count, mat: m.material, vis: m.visible, free: false }; }); src.push(...L); segs.push(pour(L)); }
  // hidden rooms, walls, lids: a mesh that is hidden altogether is skipped, one that is hidden for a good part is cut
  function sort() {
    for (const S of [...segs]) { const off = [], on = []; let n = 0; for (const s of S.L) if (s.free || !shown[s.b]) { off.push(s); n += s.n / (S.kind === 'ink' ? 1 : 3); } else on.push(s);
      if (on.length && n >= CUT[S.kind] && segs.filter(q => q.key === S.key).length < MOST) { const wide = !S.M.frustumCulled; root.remove(S.M); S.M.geometry.dispose(); const a = pour(on, wide, true), b = pour(off, wide, true); segs.splice(segs.indexOf(S), 1, a, b); a.M.updateMatrixWorld(true); b.M.updateMatrixWorld(true); b.M.layers.mask = 0; } else S.M.layers.mask = on.length ? 1 : 0; }
  }
  const was = new Float32Array(F.length).fill(NaN);
  // where every part stands, seen from the asset; runs with the scene's own matrix update, so whoever moves a part need not know about this
  function sync() {
    const live = root.matrixWorld.determinant() !== 0; if (live) inv.copy(root.matrixWorld).invert(); let ch = false, turn = false;
    for (let i = 0; i < last; i++) { let on = live; for (let g = parts[i]; g && g !== root; g = g.parent) if (!g.visible) { on = false; break; } if (shown[i] !== +on) { shown[i] = +on; turn = true; } if (on) rel.multiplyMatrices(inv, parts[i].matrixWorld); else rel.makeTranslation(0, FAR, 0); const e = rel.elements, o = i * 16; let d = false; for (let j = 0; j < 16; j++) if (!(Math.abs(e[j] - was[o + j]) < 1e-5)) { d = true; break; } if (d) { ch = true; for (let j = 0; j < 16; j++) F[o + j] = was[o + j] = e[j]; } }
    if (turn) sort();
    if (!ch) return; bones.boneTexture.needsUpdate = true; sph.makeEmpty(); for (let i = 0; i < last; i++) if (shown[i] && !balls[i].isEmpty()) sph.union(ball.copy(balls[i]).applyMatrix4(rel.fromArray(F, i * 16))); if (sph.isEmpty()) sph.set(sph.center.set(0, 0, 0), 0); sph.getBoundingBox(box);
  }
  const old = root.updateMatrixWorld; root.updateMatrixWorld = function (f) { old.call(this, f); sync(); };
  // numbers somebody wrote into a part's mesh go up to the phone; a mesh that went its own way is let go
  function check() {
    for (const s of src) { if (s.free) continue; const { m } = s; let moved = false, own = m.onBeforeRender !== T.Object3D.prototype.onBeforeRender || m.visible !== s.vis || m.material !== s.mat || m.geometry !== s.g || m.parent !== parts[s.b] || m.position.x || m.position.y || m.position.z || m.rotation.x || m.rotation.y || m.rotation.z || m.scale.x !== 1 || m.scale.y !== 1 || m.scale.z !== 1;
      for (const v of s.vs) { const [a, A, ver, at, n, k] = v; if (s.g.attributes[k] !== a) own = true; else if (a.version !== ver) { v[2] = a.version; if (s.copy) A.array.set(a.array, at); if (A.updateRanges.length > 24) { A.clearUpdateRanges(); A.addUpdateRange(0, A.array.length); } else if (!A.updateRanges.some(r => r.start === at && r.count === n)) A.addUpdateRange(at, n); A.needsUpdate = true; moved = true; } }
      if (moved && s.M.frustumCulled) for (const S of segs) S.M.frustumCulled = false;
      if (own) { s.free = true; m.layers.mask = 1; const J = s.M.geometry.attributes.skinIndex; for (let i = s.at; i < s.at + s.n; i++) J.array[i * 4] = last; J.needsUpdate = true; } }
  }
  root.updateMatrixWorld(true);
  // a door (fade.js): for one picture each part carries a number in a corner of its bone, only the paint with dots reads it; whole() takes it away again. codeOf(part) = its number, 0 = none
  const dots = codeOf => { sync(); let any = false; for (let i = 0; i < last; i++) if (shown[i]) { const c = codeOf(parts[i]); if (c) { F[i * 16 + 3] = c; any = true; } } if (any) bones.boneTexture.needsUpdate = true; return any; }, whole = () => { let any = false; for (let i = 0; i < last; i++) if (F[i * 16 + 3]) { F[i * 16 + 3] = 0; any = true; } if (any) bones.boneTexture.needsUpdate = true; sync(); };
  const api = { dots, whole, check, get meshes() { return segs.map(S => S.M); }, get draws() { return segs.filter(S => S.M.layers.mask).length + src.filter(s => s.free).length; }, get tris() { return segs.reduce((n, S) => n + (S.M.layers.mask ? S.L.reduce((k, s) => k + s.n / (S.kind === 'ink' ? .5 : 3), 0) : 0), 0); }, free: () => src.filter(s => s.free).map(s => s.m.parent?.name || '?') };
  Object.defineProperty(root.userData, 'bones5', { value: api, enumerable: false, configurable: true, writable: true }); return api;
}
