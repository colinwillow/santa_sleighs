// SANTA'S NEW HEAD (Colin's own model, Dec 28: models/raw/santa_head.glb, laid onto his body by tools/rig/santa_head/). ?head=new until Colin has said yes.
// Only the head: body, hands, clips and the big beard are the old ones. His model is not touched, hatoff.js leaves the old face out and puts this one in, for his paint and his ink alike.
//   const H = await head(on)      null without ?head=new
//   H.set({ open: -1 shut (he is a grump, that is how he looks) .. 0 a finger open .. 1 wide, left, right: his brows, -1 down .. 1 up })   costs nothing while nothing changes; eyes and lids never move
//   H.flat(k)   1: his hair lies under the hat, 0: it stands
import * as T from 'three';
import { picture } from '../strips.js';
export const NEWHEAD = typeof location !== 'undefined' && new URLSearchParams(location.search).get('head') === 'new';
// rest: his brows are a little higher than Colin's model has them, as soon as he lowers his head they would hide his pupils otherwise
const REST = .28;
const at = f => new URL('./head/' + f, import.meta.url).href;
export async function head() {
  const [J, map, lit] = await Promise.all([fetch(at('head.json')).then(r => r.json()), picture(at('head.webp'), { type: T.UnsignedShort5551Type }), picture(at('head_lit.webp'), { type: T.UnsignedShort5551Type })]);
  const v = new T.Vector3(), flags = (n, l) => { const f = new Uint8Array(n); for (let i = 0; i < l.length; i += 2) f.fill(1, l[i], l[i] + l[i + 1]); return f; }, parts = [];
  // every point that ever moves, and by how much in each shape
  const SH = ['press', 'shut', 'wide', 'up', 'down'], moves = new Map(); SH.forEach((k, s) => { const a = J[k]; for (let i = 0; i < a.length; i += 4) { let m = moves.get(a[i]); if (!m) moves.set(a[i], m = new Float32Array(15)); for (let c = 0; c < 3; c++) m[s * 3 + c] = a[i + 1 + c] * 1e-4; } });
  const S = [1, 1, 0, 0, 0, 0, 0], was = S.map(() => 9), clamp = x => Math.min(1, Math.max(-1, x || 0)); let open = -1, left = 0, right = 0;
  function lay() { let same = true; for (let i = 0; i < 7; i++) if (Math.abs(S[i] - was[i]) > .003) same = false; if (same) return; for (let i = 0; i < 7; i++) was[i] = S[i];
    for (const p of parts) { const P = p.P, a = P.array; let lo = 1e9, hi = 0; for (const { i, x, y, z, m, s } of p.list) { const u = s === 2 ? 5 : 3, k0 = S[0], k1 = S[1], k2 = S[2], k3 = s ? S[u] : 0, k4 = s ? S[u + 1] : 0, j = i * 3; for (let c = 0; c < 3; c++) a[j + c] = (c ? c > 1 ? z : y : x) + m[c] * k0 + m[3 + c] * k1 + m[6 + c] * k2 + m[9 + c] * k3 + m[12 + c] * k4; if (j < lo) lo = j; if (j > hi) hi = j; } P.addUpdateRange(lo, hi + 3 - lo); P.needsUpdate = true; } }
  const put = () => { S[1] = Math.max(0, -open); S[2] = Math.max(0, open); const l = Math.min(1, left + REST), r = Math.min(1, right + REST); S[3] = Math.max(0, l); S[4] = Math.max(0, -l); S[5] = Math.max(0, r); S[6] = Math.max(0, -r); lay(); };
  return { map, lit, J, parts,
    // what hatoff.js needs for one of his two meshes. ink: is it the ink; back: from the axes of his head into those of the mesh
    part(ink, tris, back) { const [n, l] = ink ? J.inkGone : J.body; if (n !== tris) { console.warn('head: made for ' + n + ' triangles, he has ' + tris); return null; }
      const nb = new T.Matrix3().getNormalMatrix(back), E = { p: [], n: [], u: [], ix: ink ? J.ink.i.slice() : J.i.slice(), k: 0 }, own = ink ? J.ink.v : J.side.map((_, i) => i), N = ink ? J.ink.n : J.n; own.forEach((b, i) => { v.fromArray(J.p, b * 3).multiplyScalar(1e-4).applyMatrix4(back); E.p.push(v.x, v.y, v.z); v.fromArray(N, i * 3).applyMatrix3(nb).normalize(); E.n.push(v.x, v.y, v.z); E.u.push(J.u[b * 2] * 1e-4 + 2, J.u[b * 2 + 1] * 1e-4); }); E.k = own.length;
      return { E, gone: flags(tris, l), rim: flags(tris, ink ? J.inkRim : J.rim), back: ink ? [] : J.back,
        // out: the finished geometry, from: where the head begins in it, bones: the names of the mesh's bones
        join(out, from, bones) { const SI = out.attributes.skinIndex, SW = out.attributes.skinWeight, id = J.bones.map(b => bones.indexOf(b)), at2 = new Map(own.map((b, i) => [b, i])), b3 = new T.Matrix3().setFromMatrix4(back), list = [], P = out.attributes.position;
          for (const [b, ...w] of J.w) { const i = at2.get(b); if (i === undefined) continue; for (let c = 0; c < 4; c++) { const has = c * 2 < w.length; SI.setComponent(from + i, c, has ? id[w[c * 2]] : 0); SW.setComponent(from + i, c, has ? w[c * 2 + 1] / 200 : 0); } let s = 0; for (let c = 0; c < 4; c++) s += SW.getComponent(from + i, c); for (let c = 0; c < 4; c++) SW.setComponent(from + i, c, SW.getComponent(from + i, c) / s); }
          own.forEach((b, i) => { const m = moves.get(b); if (!m) return; const q = new Float32Array(15); for (let s = 0; s < 5; s++) v.fromArray(m, s * 3).applyMatrix3(b3).toArray(q, s * 3); list.push({ i: from + i, x: P.getX(from + i), y: P.getY(from + i), z: P.getZ(from + i), m: q, s: J.side[b] }); }); parts.push({ P, list }); was[0] = 9; put(); } }; },
    set(o) { if ('open' in o) open = clamp(o.open); if ('left' in o) left = clamp(o.left); if ('right' in o) right = clamp(o.right); put(); },
    get open() { return open; }, flat(k) { k = Math.min(1, Math.max(0, k)); if (Math.abs(k - S[0]) < .003 && k > 0 && k < 1) return; S[0] = k; lay(); } };
}
