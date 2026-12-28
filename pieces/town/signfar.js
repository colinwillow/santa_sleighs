// THE STREET WITH THE SIGN FROM AFAR (Dec 28, for his phone): seen from Main Street it was 62 draws and 34,000 triangles, 60 metres and more away. Here it is one small shape in a few draws, worked out beforehand: signfar.bin, written by  node tools/signfar.mjs  (again whenever something in that street has changed).
//   const F = await signfar(S)      F.root = what is shown instead        F.man(on) = with or without its snowman
import * as T from 'three';
import { simpler } from '../corner/afar.js';
// cut: up to so many metres into the street (z in the town) pieces of the first size, behind that of the second. stroke: the shortest line that stays (metres); wire: above this height the lines hang between the poles, they are many short ones. part: never more than this part of a thing's own size
export const FORM = { cut: 34, cell: [.3, .5], stroke: 1.6, wire: [4.2, .24], part: .1, crumb: .5, unit: 200 };
const KEYS = { position: 3, normal: 4, color: 4, uv: 2, aK: 4 }, INK = { aA: 4, aB: 4, aC: 4, aS: 2 }, TYPES = { Float32Array, Int8Array, Uint8Array, Int16Array };
const LONG = new Set(['position', 'aA', 'aB']);
// in the tool's browser: everything that is to be seen of the street, poured together by its paint; the snowman last, so that he can be left out
export function bake(S) {
  const { root, man } = S.sign, bags = new Map(), v = new T.Vector3(), n3 = new T.Matrix3(), home = new T.Matrix4().compose(new T.Vector3(-5.02 + S.at[0], .32, -11.1 + S.at[1]), new T.Quaternion().setFromEuler(new T.Euler(0, .46, -.02)), new T.Vector3(1.04, .88, 1.04)); root.updateMatrixWorld(true);
  const inv = man.matrixWorld.clone().invert(), all = []; root.traverse(m => { if (!m.isMesh) return; const his = (() => { for (let q = m; q; q = q.parent) if (q === man) return true; return false; })(); if (his) for (let q = m; q !== man; q = q.parent) if (!q.visible) return; const paint = Object.keys(S.mats).find(k => S.mats[k] === m.material); if (paint !== 'solid' && paint !== 'cut' && paint !== 'line') return; all.push({ m, his, paint, land: m.parent.name === 'signland' }); });
  // the big sign, seen from behind: with its own paint, so it is known by its number among the sign's meshes; the neon only shines to the front
  { let i = 0; S.sign.board.updateMatrixWorld(true); S.sign.board.traverse(m => { if (!m.isMesh) return; const n = i++, g = m.geometry; if (g.attributes.aL || !g.attributes.aK && !g.attributes.aA) return; all.push({ m, his: false, paint: '@' + n, land: false }); }); }
  all.sort((a, b) => a.his - b.his);
  for (const { m, his, paint, land } of all) {
    let g = m.geometry; const ink = !!g.attributes.aA; if (g.index && !ink) g = g.toNonIndexed(); const M = his ? new T.Matrix4().multiplyMatrices(home, inv).multiply(m.matrixWorld) : m.matrixWorld; g.computeBoundingSphere(); const z = ink ? 0 : v.copy(g.boundingSphere.center).applyMatrix4(M).z;
    if (!land) { const it = simpler(g, FORM.cell[z < FORM.cut ? 0 : 1], ink ? FORM.wire[1] : FORM.stroke, FORM.part, FORM.crumb); let r; do r = it.next(); while (!r.done); g = r.value || g; }
    if (ink) { const A = g.attributes.aA.array, B = g.attributes.aB.array, keep = []; for (let i = 0; i < g.instanceCount; i++) { const e = i * 4, l = Math.hypot(A[e] - B[e], A[e + 1] - B[e + 1], A[e + 2] - B[e + 2]); if (l >= FORM.stroke || l >= FORM.wire[1] && Math.min(A[e + 1], B[e + 1]) > FORM.wire[0]) keep.push(i); } const o = new T.InstancedBufferGeometry(); for (const k in INK) { const a = g.attributes[k], w = INK[k], b = new a.array.constructor(keep.length * w); keep.forEach((q, i) => b.set(a.array.subarray(q * w, q * w + w), i * w)); o.setAttribute(k, new T.InstancedBufferAttribute(b, w, a.normalized)); } o.instanceCount = keep.length; g = o; }
    const n = ink ? g.instanceCount : g.attributes.position.count; if (!n || n === Infinity) continue; const list = ink ? INK : KEYS, bag = bags.get(paint) || bags.set(paint, { paint, ink, n: 0, his: 0, d: {} }).get(paint); n3.getNormalMatrix(M);
    for (const k in list) { const a = g.attributes[k], w = list[k], out = bag.d[k] ||= { type: LONG.has(k) ? 'Int16Array' : a.array.constructor.name, w, norm: a.normalized, l: [] }; for (let i = 0; i < n; i++) { const e = [...a.array.subarray(i * w, i * w + w)]; if (LONG.has(k)) { v.fromArray(e).applyMatrix4(M).toArray(e); for (let j = 0; j < 3; j++) e[j] = Math.round(e[j] * FORM.unit); if (w > 3) e[3] = Math.round(e[3] * 10000); } else if (k === 'normal') { v.fromArray(e).applyMatrix3(n3).normalize(); for (let j = 0; j < 3; j++) e[j] = Math.round([v.x, v.y, v.z][j] * 127); } out.l.push(...e); } }
    bag.n += n; if (his) bag.his += n;
  }
  const head = [], bytes = []; for (const b of bags.values()) { const at = {}; for (const k in b.d) { const d = b.d[k], a = new TYPES[d.type](d.l); at[k] = [d.type, d.w, d.norm]; bytes.push(new Uint8Array(a.buffer)); } head.push({ paint: b.paint, ink: b.ink, n: b.n, his: b.his, at }); }
  return { head, bytes };
}
export async function signfar(S) {
  const r = await fetch(new URL('./signfar.bin', import.meta.url)); if (!r.ok) throw new Error('no signfar.bin'); const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let o = 4 + n;
  const board = []; S.sign.board.traverse(m => { if (m.isMesh) board.push(m); });
  const root = new T.Group(), L = []; root.name = 'signfar'; root.userData.unshelved = true; const inner = new T.Group(); root.add(inner);
  for (const h of head) {
    const g = h.ink ? new T.InstancedBufferGeometry() : new T.BufferGeometry(), At = h.ink ? T.InstancedBufferAttribute : T.BufferAttribute, box = new T.Box3(), v = new T.Vector3(); if (h.ink) { g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); }
    for (const k in h.at) { const [type, w, norm] = h.at[k], C = TYPES[type], z = h.n * w * C.BYTES_PER_ELEMENT; let a = new C(buf.slice(o, o + z)); o += z; if (LONG.has(k)) { const f = new Float32Array(a.length); for (let i = 0; i < f.length; i++) f[i] = a[i] / (w > 3 && i % 4 === 3 ? 10000 : FORM.unit); a = f; for (let i = 0; i < a.length; i += w) box.expandByPoint(v.fromArray(a, i)); } g.setAttribute(k, new At(a, w, norm)); }
    g.boundingSphere = box.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += 1; g.boundingBox = box; if (h.ink) g.instanceCount = h.n; const m = new T.Mesh(g, S.mats[h.paint] || board[+h.paint.slice(1)].material); if (h.ink) m.renderOrder = 2; m.userData.noShadow = 1; /* one level down, as in the street itself: lines right under a root are left out from afar (wide.js), and the wires would go */ inner.add(m); L.push([g, h]);
  }
  return { root, man(on) { for (const [g, h] of L) { const n = h.n - (on ? 0 : h.his); if (h.ink) g.instanceCount = n; else g.setDrawRange(0, n); } } };
}
