// Light for a room, painted into the colours of everything in it: dark corners, warm pools round what glows. Runs once, when the room is made (`ready`), costs nothing after that.
// The street's lamp stays outside: inside, a copy of the street's surface (look.js) shows only this painted light, in torn bands, and the six patches on top. So it looks the same wherever the room stands and whichever walls are taken away.
// A light with `on: () => 0..1` may go out: call the function indoors() gives back every step, and the room darkens bit by bit over a few frames.
// indoors(A, { cells: [{ x0, x1, y1, z0, z1 }], doors: [{ x, z0, z1, y1 }], lights: [{ at, color, reach }], ambient, split: [part names whose big faces are cut small] })
import { T, clamp } from './lib.js';
const own = new Map(), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('home/light.js: look.js has changed at ' + a); return s.replace(a, b); }, RIMC = [74, 204, 186];
function inside(m) {
  if (own.has(m)) return own.get(m); const k = m.clone(); /* in a room it is never day, its own lamps burn (corner/day.js) */ k.uniforms = { ...m.uniforms, uDay: { value: 0 } }; let v = m.vertexShader, f = m.fragmentShader;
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
  const lv = lights.map(l => l.on ? l.on() : 1), jobs = [], L = [0, 0, 0], under = (x, z) => { let k = 1; for (const s of things) { let d; if (s.r != null) d = Math.hypot(x - s.x, z - s.z) - s.r; else { const c = Math.cos(s.yaw || 0), i = Math.sin(s.yaw || 0), a = x - s.x, b = z - s.z, u = Math.abs(a * c - b * i) - s.hx, w = Math.abs(a * i + b * c) - s.hz; d = Math.hypot(Math.max(u, 0), Math.max(w, 0)) + Math.min(0, Math.max(u, w)); } k = Math.min(k, .38 + .62 * clamp(d / .28 + .2)); } return k; };
  function light(cell) { const c = cells[cell]; let ao = 1; for (const [d, q] of [[p.x - c.x0, n.x], [c.x1 - p.x, n.x], [p.z - c.z0, n.z], [c.z1 - p.z, n.z], [p.y, n.y], [c.y1 - p.y, n.y]]) if (Math.abs(q) < .6) ao *= 1 - .42 * Math.exp(-Math.max(0, d) / .42);
    for (let i = 0; i < 3; i++) L[i] = amb[i];
    lights.forEach((l, k) => { if (!lv[k]) return; let x = l.at[0] - p.x, y = l.at[1] - p.y, z = l.at[2] - p.z, d = Math.hypot(x, y, z) + 1e-4, w = .3 + .7 * Math.max(0, (x * n.x + y * n.y + z * n.z) / d); if (l.down) w *= clamp((y / d + .25) * 1.4); if (home[k] !== cell) { let f = 0; for (const g of doors) { const t = (g.x - p.x) / x; if (t > 0 && t < 1) { const zz = p.z + z * t, yy = p.y + y * t; f = Math.max(f, clamp((Math.min(zz - g.z0, g.z1 - zz, g.y1 - yy) + .12) / .24)); } } w *= f; } const r = d / l.reach, q = w / (1 + r * r) ** 1.6; for (let i = 0; i < 3; i++) L[i] += l.color[i] * q * lv[k]; });
    if (n.y > .7 && p.y < .1) ao *= under(p.x, p.z); for (let i = 0; i < 3; i++) L[i] *= ao; }
  function paint({ m, g: G, c0, a }, from, to) { const M = m.matrixWorld, P = G.attributes.position, N = G.attributes.normal, K = G.attributes.aK, c = a.array; nm.getNormalMatrix(M);
    for (let i = from; i < to; i++) { p.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); if (room) p.applyMatrix4(room), n.transformDirection(room); const q = at(p.x, p.y, p.z), g = Math.min(1, K.getY(i) * .01), o = i * 4, out = K.getX(i) === 100 ? .85 : .16; let l = 1; if (q >= 0 && g < 1) { light(q); l = g + (1 - g) * (L[0] * .35 + L[1] * .5 + L[2] * .15); for (let k = 0; k < 3; k++) c[o + k] = c0[o + k] / 255 * (g + (1 - g) * L[k]); } else for (let k = 0; k < 3; k++) c[o + k] = c0[o + k] / 255 * (q < 0 ? out : 1); c[o + 3] = q < 0 ? out : l; } }
  let more = 0, room = null; A.root.traverse(m => {
    if (!m.isMesh || !m.geometry.attributes.aK) return; const g = m.geometry, M = m.matrixWorld;
    if (split.has(m.parent)) more += fine(g, o.max || .5, v => { p.set(0, 0, 0); for (const q of v) p.x += q[0] / 3, p.y += q[1] / 3, p.z += q[2] / 3; p.applyMatrix4(M); return at(p.x, p.y, p.z) >= 0; });
    const n0 = g.attributes.position.count, c0 = g.attributes.color.array.slice(), at0 = new T.BufferAttribute(new Float32Array(n0 * 4), 4), job = { m, g, c0, a: at0, n: n0 }; if (!o.later) paint(job, 0, n0); jobs.push(job);
    g.setAttribute('color', at0); m.material = inside(m.material); });
  // coloured strokes (fringes, pencil marks) stand in the same light; the moon's edge has no business in here
  A.root.traverse(m => { const a = m.isMesh && m.geometry.attributes; if (!a?.aC) return; const M = m.matrixWorld, C = a.aC; n.set(0, .6, .8); for (let i = 0; i < C.count; i++) { const o = i * 4, u = C.array; if (u[o] + u[o + 1] + u[o + 2] < 130) continue; p.set(a.aA.getX(i), a.aA.getY(i), a.aA.getZ(i)).applyMatrix4(M); const q = at(p.x, p.y, p.z); if (q < 0) continue; light(q); const t = Math.abs(u[o] - RIMC[0]) + Math.abs(u[o + 1] - RIMC[1]) + Math.abs(u[o + 2] - RIMC[2]) < 24 ? .25 : 1; for (let k = 0; k < 3; k++) u[o + k] = Math.min(255, u[o + k] * L[k] * t); } });
  A.tris = Math.round(A.tris + more); let j = o.later ? 0 : -1, i0 = 0, want = null;
  // o.later: nothing is painted yet, it comes in slices with the first calls; the answer is true while there is something left
  return () => { const w = lights.map(l => l.on ? l.on() : 1); if (w.some((v, i) => Math.abs(v - (want || lv)[i]) > .02)) { want = w; j = 0; i0 = 0; w.forEach((v, i) => lv[i] = v); } if (j < 0) return; room = (room || new T.Matrix4()).copy(A.root.matrixWorld).invert();
    for (let left = 9000; left > 0;) { const q = jobs[j]; if (!q) { j = -1; break; } const e = Math.min(q.n, i0 + left); paint(q, i0, e); left -= e - i0; i0 = e; if (e >= q.n) { q.a.needsUpdate = true; j++; i0 = 0; } } return j >= 0; };
}
// Gives a room A.see(camera, him), both places in the world: call it every step; it answers true while he is in the room (same call as assets/see.js, which knows only one room; here a wall may stand between two).
// While he is inside, a plain dark shell stands round the whole room, so neither street nor sky shows over the walls that are gone. b = [x0, x1, z0, z1, h], one per room.
// A wall of A.walls that stands between the two is not drawn, with all of its group.
export function makeWay(A, rooms) {
  const c = new T.Vector3(), m = new T.Vector3(); let shell = null;
  const dark = on => { if (on && !shell) { const q = [0, 1, 2, 3].map(i => Math[i % 2 ? 'max' : 'min'](...rooms.map(b => b[i]))), g = new T.BoxGeometry(q[1] - q[0] + 16, 13, q[3] - q[2] + 16); g.translate((q[0] + q[1]) / 2, 6.2, (q[2] + q[3]) / 2); shell = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x1c302c, side: T.BackSide })); shell.name = 'shell'; shell.userData.noShadow = 1; shell.userData.packed = 1; A.root.add(shell); } if (shell) shell.visible = on; };
  A.see = (cam, him) => { A.root.worldToLocal(c.copy(cam)); A.root.worldToLocal(m.copy(him)); for (const w of A.walls) { const e = w.off ? -.3 : 0; let off; if (w.up) off = c.y > w.up + e && m.y < w.up; else { const a = c.x * w.n[0] + c.z * w.n[1] - w.d, b = m.x * w.n[0] + m.z * w.n[1] - w.d; off = (a > e && b < 0) || (a < -e && b > 0); if (w.x && c.x < w.x) off = false; } if (off !== !!w.off) { w.off = off; for (const g of w.g) g.visible = !off; } } const here = rooms.some(b => m.x > b[0] && m.x < b[1] && m.z > b[2] && m.z < b[3] && m.y > -.3 && m.y < b[4]); if (here !== (shell?.visible || false)) dark(here); return here; };
}
