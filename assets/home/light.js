// Light for a room, painted into the colours of everything in it: dark corners, warm pools round what glows. Runs once, when the room is made (`ready`), costs nothing after that.
// The street's lamp stays outside: inside, a copy of the street's surface (look.js) shows only this painted light, in torn bands, and the six patches on top. So it looks the same wherever the room stands and whichever walls are taken away.
// indoors(A, { cells: [{ x0, x1, y1, z0, z1 }], doors: [{ x, z0, z1, y1 }], lights: [{ at, color, reach }], ambient, split: [part names whose big faces are cut small] })
import { T, clamp } from './lib.js';
const own = new Map(), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('home/light.js: look.js has changed at ' + a); return s.replace(a, b); }, RIMC = [74, 204, 186];
function inside(m) {
  if (own.has(m)) return own.get(m); const k = m.clone(); k.uniforms = m.uniforms; let v = m.vertexShader, f = m.fragmentShader;
  v = swap(swap(v, 'out float vD;', 'out float vD; out float vL;'), 'vCol=color.rgb;', 'vCol=color.rgb; vL=color.a;');
  f = swap(f, 'in float vD;', 'in float vD; in float vL;'); f = f.replace(/a\*=mix\(vCol,vec3\(1\.\),[^;]*;/, 'a*=vCol;'); f = swap(f, '*vK.z*.01)', '*0.)');
  // the light in steps with torn edges, softened a little so that nothing jumps
  f = swap(f, 'c=mix(sd,a,lit); vec3 H', 'float q0=sqrt(max(vL,.001))*5.2+(j-.5)*1.1, q1=floor(q0)+st(.5,fract(q0)), q2=q1/5.2; c=a*mix(1.,clamp(q2*q2/max(vL,.02),.55,1.6),.62)*mix(.55,1.,hm); lit=0.; vec3 H');
  k.vertexShader = v; k.fragmentShader = f; own.set(m, k); return k;
}
// cuts triangles in two until no edge is longer than `max`
function fine(g, max, inside) {
  const names = Object.keys(g.attributes), at = names.map(n => g.attributes[n]), out = at.map(() => []), P = g.attributes.position, V = [];
  const vert = i => at.map(a => Array.from(a.array.subarray(i * a.itemSize, (i + 1) * a.itemSize))), mid = (a, b) => a.map((x, k) => x.map((v, i) => names[k] === 'aK' ? v : (v + b[k][i]) / 2)), pi = names.indexOf('position');
  const cut = (a, b, c, n) => { const d = (p, q) => Math.hypot(p[pi][0] - q[pi][0], p[pi][1] - q[pi][1], p[pi][2] - q[pi][2]), e = [d(a, b), d(b, c), d(c, a)], m = Math.max(...e); if (m <= max || n > 9 || Math.min(...e) < .16) { for (const v of [a, b, c]) v.forEach((x, k) => out[k].push(...x)); return; } const k = e.indexOf(m), [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][k], h = mid(p, q); cut(p, h, r, n + 1); cut(h, q, r, n + 1); };
  for (let i = 0; i < P.count; i += 3) { const v = [vert(i), vert(i + 1), vert(i + 2)]; if (inside(v.map(x => x[pi]))) cut(...v, 0); else for (const x of v) x.forEach((y, k) => out[k].push(...y)); }
  names.forEach((n, k) => { const a = at[k]; g.setAttribute(n, new T.BufferAttribute(new a.array.constructor(out[k]), a.itemSize, a.normalized)); }); return (out[pi].length - P.array.length) / 9;
}
export function indoors(A, o) {
  A.root.updateMatrixWorld(true); const { cells, doors = [], lights } = o, amb = o.ambient || [.16, .21, .2], e = .05, p = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3(), at = (x, y, z) => cells.findIndex(c => x > c.x0 - e && x < c.x1 + e && y > -e && y < c.y1 + e && z > c.z0 - e && z < c.z1 + e);
  const things = A.solids.filter(s => (s.hx != null || s.r != null) && s.y0 < .4 && s.y1 > .2), home = lights.map(l => at(...l.at)), split = new Set((o.split || []).flatMap(k => A.parts[k] ? [A.parts[k]] : []));
  const L = [0, 0, 0], under = (x, z) => { let k = 1; for (const s of things) { let d; if (s.r != null) d = Math.hypot(x - s.x, z - s.z) - s.r; else { const c = Math.cos(s.yaw || 0), i = Math.sin(s.yaw || 0), a = x - s.x, b = z - s.z, u = Math.abs(a * c - b * i) - s.hx, w = Math.abs(a * i + b * c) - s.hz; d = Math.hypot(Math.max(u, 0), Math.max(w, 0)) + Math.min(0, Math.max(u, w)); } k = Math.min(k, .38 + .62 * clamp(d / .28 + .2)); } return k; };
  function light(cell) { const c = cells[cell]; let ao = 1; for (const [d, q] of [[p.x - c.x0, n.x], [c.x1 - p.x, n.x], [p.z - c.z0, n.z], [c.z1 - p.z, n.z], [p.y, n.y], [c.y1 - p.y, n.y]]) if (Math.abs(q) < .6) ao *= 1 - .5 * Math.exp(-Math.max(0, d) / .42);
    for (let i = 0; i < 3; i++) L[i] = amb[i];
    lights.forEach((l, k) => { let x = l.at[0] - p.x, y = l.at[1] - p.y, z = l.at[2] - p.z, d = Math.hypot(x, y, z) + 1e-4, w = .3 + .7 * Math.max(0, (x * n.x + y * n.y + z * n.z) / d); if (l.down) w *= clamp((y / d + .25) * 1.4); if (home[k] !== cell) { let f = 0; for (const g of doors) { const t = (g.x - p.x) / x; if (t > 0 && t < 1) { const zz = p.z + z * t, yy = p.y + y * t; f = Math.max(f, clamp((Math.min(zz - g.z0, g.z1 - zz, g.y1 - yy) + .12) / .24)); } } w *= f; } const r = d / l.reach, q = w / (1 + r * r) ** 1.6; for (let i = 0; i < 3; i++) L[i] += l.color[i] * q; });
    if (n.y > .7 && p.y < .1) ao *= under(p.x, p.z); for (let i = 0; i < 3; i++) L[i] *= ao; }
  let more = 0; A.root.traverse(m => {
    if (!m.isMesh || !m.geometry.attributes.aK) return; const g = m.geometry, M = m.matrixWorld;
    if (split.has(m.parent)) more += fine(g, o.max || .5, v => { p.set(0, 0, 0); for (const q of v) p.x += q[0] / 3, p.y += q[1] / 3, p.z += q[2] / 3; p.applyMatrix4(M); return at(p.x, p.y, p.z) >= 0; });
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, K = g.attributes.aK, c = new Float32Array(P.count * 4); nm.getNormalMatrix(M);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); const q = at(p.x, p.y, p.z), g = Math.min(1, K.getY(i) * .01); let l = 1; if (q >= 0 && g < 1) { light(q); l = g + (1 - g) * (L[0] * .35 + L[1] * .5 + L[2] * .15); for (let k = 0; k < 3; k++) c[i * 4 + k] = C.array[i * 4 + k] / 255 * (g + (1 - g) * L[k]); } else for (let k = 0; k < 3; k++) c[i * 4 + k] = C.array[i * 4 + k] / 255 * (q < 0 ? .5 : 1); c[i * 4 + 3] = l; }
    g.setAttribute('color', new T.BufferAttribute(c, 4)); m.material = inside(m.material); });
  // coloured strokes (fringes, pencil marks) stand in the same light; the moon's edge has no business in here
  A.root.traverse(m => { const a = m.isMesh && m.geometry.attributes; if (!a?.aC) return; const M = m.matrixWorld, C = a.aC; n.set(0, .6, .8); for (let i = 0; i < C.count; i++) { const o = i * 4, u = C.array; if (u[o] + u[o + 1] + u[o + 2] < 130) continue; p.set(a.aA.getX(i), a.aA.getY(i), a.aA.getZ(i)).applyMatrix4(M); const q = at(p.x, p.y, p.z); if (q < 0) continue; light(q); const t = Math.abs(u[o] - RIMC[0]) + Math.abs(u[o + 1] - RIMC[1]) + Math.abs(u[o + 2] - RIMC[2]) < 24 ? .25 : 1; for (let k = 0; k < 3; k++) u[o + k] = Math.min(255, u[o + k] * L[k] * t); } });
  A.tris = Math.round(A.tris + more);
}
