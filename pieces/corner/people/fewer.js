// People in fewer triangles, from the lists made beforehand (far.bin, far_all.mjs), where the old street's afar.js does not run.
//   const F = fewer(B)  the body of a person;  F.at(d) every frame, d = metres to the camera (0 = whole). Nothing is fetched before it is needed
import * as T from 'three';
// from where the first and the second list, metres; back: so much nearer until it is whole again
export const FEWER = { from: [3.2, 9], back: .5 };
let lists = null; const load = () => lists ||= fetch(new URL('./far.bin', import.meta.url)).then(r => r.arrayBuffer()).then(b => { const D = new DataView(b), n = D.getUint32(0, true), out = {}; let o = 4 + n; o += o % 2; for (const [who, body, ink, points, inked] of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) { (out[who] ||= []).push({ body: new Uint16Array(b, o, body), ink: new Uint16Array(b, o + body * 2, ink), points, inked }); o += (body + ink) * 2; } return out; }).catch(() => ({}));
export function fewer(B) {
  let lv = 0, asked = false, forms = null;
  const less = (g, ids, n) => { if (g.attributes.position.count !== n) return g; const f = new T.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(new T.BufferAttribute(ids, 1)); f.boundingSphere = g.boundingSphere; f.boundingBox = g.boundingBox; return f; };
  const get = async () => { const L = (await load())[B.who]; if (!L) return; const ink = B.kit.ink, l = [{ m: B.skin, g: [B.skin.geometry, ...L.map(q => less(B.skin.geometry, q.body, q.points))] }], G = ink?.geometry; if (ink) { const s = L.map(q => less(G, q.ink, q.inked)); l.push({ m: ink, g: [G, ...s] }); B.root.traverse(m => { if (m.isSkinnedMesh && m !== ink && m.geometry === G) l.push({ m, g: [G, s[1], s[1]] }); }); } forms = l; };
  return { get level() { return lv; }, at(d) { if (!asked && d > FEWER.from[0]) { asked = true; get(); } if (!forms) return; const [a, b] = FEWER.from, c = FEWER.back, n = d > b - (lv > 1 ? c : 0) ? 2 : d > a - (lv ? c : 0) ? 1 : 0; if (n === lv) return; lv = n; for (const f of forms) f.m.geometry = f.g[n]; } };
}
