// Nothing in this town stands straight. When a house is finished every point of it goes through one bend: walls lean, ridges hang through, floors have settled.
// Long triangles and ink lines are cut only where the bend would show, and only by looking at their edge, so neighbours stay closed.
import * as T from 'three';
export const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const v = new T.Vector3(), Y = .3;

// o: lean [x, z] metres per metre, curve = how much more at the top, sag = metres the ridge hangs through, settle = how uneven the floors are; also = one more bend of the house's own
export function bender({ lean = [0, 0], curve = 0, sag = 0, settle = 0, ridge, also, tol, seed = 1 }) {
  const s1 = seed * 1.7, r = ridge;
  const f = p => {
    let [x, y, z] = p; if (also) [x, y, z] = also(x, y, z); const h = Math.max(0, y - Y), k = h + curve * h * h * .1;
    let dy = -settle * Math.min(1, h / 2.4) * (Math.sin(x * .75 + s1) + .6 * Math.sin(z * .9 + s1 * 2));
    if (r && sag) { const u = (z - (r.z0 + r.z1) / 2) / ((r.z1 - r.z0) / 2), w = (x - (r.x0 + r.x1) / 2) / ((r.x1 - r.x0) / 2 + .4), f = Math.max(0, 1 - u * u) * (r.flat ? Math.max(0, 1 - w * w) : 1); dy -= sag * f * smooth(r.ye - .7, r.yp, y); }
    return [x + lean[0] * k, y + dy, z + lean[1] * k];
  }; f.tol = tol; return f;
}

// skip = parts whose own action puts them in place in metres: their hinge stays, only their shape bends
const FIX = /^(snow_|leaf|eyes|awn)/, NOT = /^(smoke|pile_|spark)/;
export function bend(P, W) {
  const was = new Map(), seen = new Set(), move = a => { if (!a || seen.has(a)) return; seen.add(a); const q = W(a); a[0] = q[0]; a[1] = q[1]; a[2] = q[2]; };
  // is this edge bent so much that it needs a joint?
  const off = (a, b) => { const p = W([a[0], a[1], a[2]]), q = W([b[0], b[1], b[2]]), m = W([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); return Math.max(Math.hypot(m[0] - (p[0] + q[0]) / 2, m[2] - (p[2] + q[2]) / 2) * 1.6, Math.abs(m[1] - (p[1] + q[1]) / 2)); }, TOL = .010; let tol = W.tol || TOL;
  for (const part of P.list.values()) {
    if (NOT.test(part.name)) { if (/^(smoke|spark)/.test(part.name)) move(part.at); continue; }
    // a part that hangs on another part is bent where it stands in the house, and hung back on its parent's new place
    const q = new T.Quaternion().setFromEuler(new T.Euler(...part.rot, 'YXZ')), one = new T.Vector3(1, 1, 1), up = part.parent && was.get(part.parent), here = () => new T.Matrix4().compose(new T.Vector3(...part.at), q, one), M = here(); if (up) M.premultiply(up[0]);
    if (up) { if (!FIX.test(part.name)) { const w = W([M.elements[12], M.elements[13], M.elements[14]]); v.set(...w).applyMatrix4(up[1].clone().invert()); part.at = [v.x, v.y, v.z]; } } else if (!FIX.test(part.name)) move(part.at); const N0 = here(); if (up) N0.premultiply(up[1]); was.set(part.name, [M, N0]); const I = N0.clone().invert(), B = part.B;
    const go = (p, i) => { v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(M); return [v.x, v.y, v.z]; }, back = a => { const w = W(a); return v.set(w[0], w[1], w[2]).applyMatrix4(I); };
    // a triangle = three corners, a corner = [x, y, z, then every other number of it]
    const cut = (tri, out, d) => { let n = -1, best = tol; if (d < 5) for (let i = 0; i < 3; i++) { const a = tri[i], b = tri[(i + 1) % 3]; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < .5) continue; const f = off(a, b); if (f > best) { best = f; n = i; } } if (n < 0) { out.push(tri); return; } const a = tri[n], b = tri[(n + 1) % 3], c = tri[(n + 2) % 3], m = a.map((x, i) => (x + b[i]) / 2); cut([a, m, c], out, d + 1); cut([m, b, c], out, d + 1); };
    const all = (p, more, put) => { for (let i = 0; i < p.length / 3; i += 3) { const out = []; cut([0, 1, 2].map(j => [...go(p, (i + j) * 3), ...more(i + j)]), out, 0); for (const t of out) for (const c of t) { back(c); put(v, c); } } };
    for (const k of ['solid', 'free', 'cut']) { const D = B[k], N = { p: [], n: [], c: [], u: [], k: [] }; if (!D.p.length) continue; all(D.p, i => [D.n[i * 4], D.n[i * 4 + 1], D.n[i * 4 + 2], D.c[i * 4], D.c[i * 4 + 1], D.c[i * 4 + 2], D.u[i * 2], D.u[i * 2 + 1], D.k[i * 4], D.k[i * 4 + 1], D.k[i * 4 + 2], D.k[i * 4 + 3]], (w, c) => { N.p.push(w.x, w.y, w.z); N.n.push(c[3], c[4], c[5], 0); N.c.push(c[6], c[7], c[8], 255); N.u.push(c[9], c[10]); N.k.push(c[11], c[12], c[13], c[14]); }); Object.assign(D, N); }
    tol = .035; { const D = B.hull, p = [], n = []; all(D.p, i => [D.n[i * 4], D.n[i * 4 + 1], D.n[i * 4 + 2]], (w, c) => { p.push(w.x, w.y, w.z); n.push(Math.round(c[3]), Math.round(c[4]), Math.round(c[5]), 0); }); B.hull = { p, n }; } tol = W.tol || TOL;
    { const L = B.L, N = { a: [], b: [], c: [], s: [] }, line = (a, b, i, d) => { if (d < 5 && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > .5 && off(a, b) > TOL) { const m = a.map((x, j) => (x + b[j]) / 2); line(a, m, i, d + 1); line(m, b, i, d + 1); return; } back(a); N.a.push(v.x, v.y, v.z, a[3]); back(b); N.b.push(v.x, v.y, v.z, b[3]); N.c.push(...L.c.slice(i * 4, i * 4 + 4)); N.s.push(a[4], b[4]); }; for (let i = 0; i < L.a.length / 4; i++) line([...go(L.a, i * 4), L.a[i * 4 + 3], L.s[i * 2]], [...go(L.b, i * 4), L.b[i * 4 + 3], L.s[i * 2 + 1]], i, 0); B.L = N; }
  }
  for (const l of P.lights) move(l.at); for (const k in P.spots) if (P.spots[k].at[1] > .05) move(P.spots[k].at);
  // what stops him goes along: tall walls as they stand at his height, everything else as its top stands
  for (const s of P.solids) { if (s.y1 < .4) continue; const mid = s.r != null || s.hx != null, x = mid ? s.x : (s.x0 + s.x1) / 2, z = mid ? s.z : (s.z0 + s.z1) / 2, up = s.y0 > 3, tall = s.y1 - s.y0 > 1.6 && !up, y = tall ? s.y0 + 1 : s.y1, w = W([x, y, z]), dx = w[0] - x, dz = w[2] - z; if (mid) { s.x += dx; s.z += dz; } else { s.x0 += dx; s.x1 += dx; s.z0 += dz; s.z1 += dz; } if (!tall && s.y1 > .9) { const d = W([x, s.y1, z])[1] - s.y1; s.y0 += s.y0 > .5 && s.y1 - s.y0 < 1.6 ? d : 0; s.y1 += d; } }
}
