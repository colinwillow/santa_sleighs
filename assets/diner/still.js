// Few draws while nothing moves. All parts of an asset lie together in one mesh per material; a part that leaves its resting place (or is hidden) drops out of it and shows its own meshes until it is back.
// It looks by itself which part that is, every frame, so acts and step need to know nothing about it. Works with everything the kit makes. Call it from ready(A), then its check() at the end of step.
import * as T from 'three';
const cat = (L, C, n) => { const o = new C(n); let i = 0; for (const a of L) { o.set(a, i); i += a.length; } return o; };
export function still(A) {
  const root = A.root, inv = new T.Matrix4(), m = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3(), bags = new Map(), list = []; root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  for (const n in A.parts) { const g = A.parts[n], own = g.children.filter(c => c.isMesh && !c.userData.neon); if (own.length) list.push({ g, own, p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), up: null, home: true, was: null }); }
  for (const e of list) { for (let g = e.g.parent; g && g !== root; g = g.parent) { const u = list.find(x => x.g === g); if (u) { e.up = u; break; } } m.multiplyMatrices(inv, e.g.matrixWorld); nm.getNormalMatrix(m);
    for (const w of e.own) { const a = w.geometry.attributes, line = !!a.aA, key = w.material.uuid + !!w.userData.noShadow; if (!bags.has(key)) bags.set(key, { w, line, L: {}, len: {}, seg: [], n: 0 }); const b = bags.get(key), put = (k, x) => { (b.L[k] ||= []).push(x); b.len[k] = (b.len[k] || 0) + x.length; };
      const move = (k, st) => { const x = a[k].array.slice(); for (let i = 0; i < x.length; i += st) { v.fromArray(x, i).applyMatrix4(m); x[i] = v.x; x[i + 1] = v.y; x[i + 2] = v.z; } put(k, x); }, cnt = line ? a.aA.count : a.position.count;
      if (line) { move('aA', 4); move('aB', 4); put('aC', a.aC.array); put('aS', a.aS.array); } else { move('position', 3); const x = a.normal.array.slice(), k = 127; for (let i = 0; i < x.length; i += 4) { v.set(x[i], x[i + 1], x[i + 2]).applyMatrix3(nm).normalize(); x[i] = Math.round(v.x * k); x[i + 1] = Math.round(v.y * k); x[i + 2] = Math.round(v.z * k); } put('normal', x); for (const q of ['color', 'uv', 'aK']) if (a[q]) put(q, a[q].array); }
      b.seg.push({ e, i: b.n, n: cnt }); b.n += cnt; } }
  const all = [], SZ = { aA: 4, aB: 4, aC: 4, aS: 2, position: 3, normal: 4, color: 4, uv: 2, aK: 4 }, NORM = { aC: 1, normal: 1, color: 1 };
  for (const b of bags.values()) { const g = b.line ? new T.InstancedBufferGeometry() : new T.BufferGeometry(); b.full = {}; for (const k in b.L) { const C = b.L[k][0].constructor, x = cat(b.L[k], C, b.len[k]); if (b.line) b.full[k] = x; g.setAttribute(k, new (b.line ? T.InstancedBufferAttribute : T.BufferAttribute)(b.line ? x.slice() : x, SZ[k], !!NORM[k])); } b.L = null;
    if (b.line) { const o = b.w.geometry; g.setAttribute('position', o.attributes.position); g.setIndex(o.index); } else { b.ix = new T.BufferAttribute(new Uint32Array(b.n), 1); g.setIndex(b.ix); g.computeBoundingBox(); }
    b.mesh = new T.Mesh(g, b.w.material); b.mesh.userData = { ...b.w.userData }; b.mesh.renderOrder = b.w.renderOrder; b.mesh.name = 'still'; root.add(b.mesh); all.push(b); }
  // one ball round everything, the strokes included
  const ball = new T.Box3(); for (const b of all) if (!b.line) ball.union(b.mesh.geometry.boundingBox); for (const b of all) { b.mesh.geometry.boundingSphere = ball.getBoundingSphere(new T.Sphere()); b.mesh.geometry.boundingSphere.radius += 1; }
  const seen = e => { for (let g = e.g; g && g !== root; g = g.parent) if (!g.visible) return false; return true; }, rests = e => (!e.up || rests(e.up)) && e.g.position.distanceToSquared(e.p) < 1e-8 && Math.abs(e.g.quaternion.dot(e.q)) > 1 - 1e-8 && e.g.scale.distanceToSquared(e.s) < 1e-8;
  const check = () => { let ch = false; for (const e of list) { const h = rests(e), s = h && seen(e); if (s !== e.was) { e.was = s; ch = true; } if (h !== e.home || ch) { e.home = h; for (const w of e.own) w.visible = !h; } } if (!ch) return;
    for (const b of all) { let n = 0; const G = b.mesh.geometry; if (b.line) { for (const s of b.seg) if (s.e.was) { for (const k in b.full) { const z = SZ[k]; G.attributes[k].array.set(b.full[k].subarray(s.i * z, (s.i + s.n) * z), n * z); } n += s.n; } for (const k in b.full) G.attributes[k].needsUpdate = true; G.instanceCount = n; } else { const x = b.ix.array; for (const s of b.seg) if (s.e.was) for (let i = 0; i < s.n; i++) x[n++] = s.i + i; b.ix.needsUpdate = true; G.setDrawRange(0, n); } b.mesh.visible = n > 0; } };
  for (const e of list) for (const w of e.own) w.visible = false; check(); A.draws = count(root); return { check, count: () => count(root) };
}
// what the machine really draws now
export function count(root) { let n = 0; const f = o => { if (!o.visible) return; if (o.isMesh && !(o.geometry.isInstancedBufferGeometry && !o.geometry.instanceCount)) n++; o.children.forEach(f); }; f(root); return n; }
