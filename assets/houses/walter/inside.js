// The inside of a house from its plan: walls with their openings, floors, ceilings, doors, light, and which walls make way for the camera. inside(P, plan, furniture) ; furniture = tidy.js
// A wall is two faces, one for each room. A face is there as long as the camera is in front of it and it does not stand between the camera and Santa.
import * as T from 'three';
import { indoors } from '../roomlight.js';
import { see } from '../../see.js';
import { INK } from '../../home/lib.js';
import { CAM } from '../../../pieces/corner/santa/camera.js';
import { WALTER, roomAt } from './plan.js';
const HP = Math.PI / 2, WOOD = 0x5b3a20, PANEL = 0x7d4f2a, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
// 1978, and never a stain on it: panels below, above them cream paper with three stripes, always the same three. holes = [[from, to, up to, up from]] along a -> b, seen from inside with a on the left
const PAPER = [[0, .34, 0xd8c08a], [.34, .43, 0x8a4a24], [.43, .52, 0xc96a2c], [.52, .61, 0xdba03c], [.61, .70, 0xd8c08a]];
export function stripes(B, a, b, h, holes = [], e = 0, plain) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = u => [a[0] + (b[0] - a[0]) * u / l, a[1] + (b[1] - a[1]) * u / l], nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, dado = 1.0, cut = [...new Set([0, l, ...holes.flatMap(k => [clamp(k[0], 0, l), clamp(k[1], 0, l)])])].sort((p, q) => p - q);
  const q = (u, v, y0, y1, c, t) => { if (v - u < .004 || y1 - y0 < .004) return; const p = at(u), r = at(v); B.quad([p[0], y0, p[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [p[0], y1, p[1]], { c, t, e, ink: 0 }); }, run = (u, v, y0, y1) => { if (y0 < dado) q(u, v, y0, Math.min(dado, y1), plain ? 0xc9b98c : PANEL, plain ? 'paint' : 'planks'); if (y1 <= dado) return; const lo = Math.max(y0, dado); if (plain) return q(u, v, lo, y1, plain, 'paint'); const n = Math.max(1, Math.round(l / .7)), w = l / n; for (let i = 0; i < n; i++) for (const [s0, s1, c] of PAPER) q(Math.max(u, (i + s0 / .7) * w), Math.min(v, (i + s1 / .7) * w), lo, y1, c, 'cloth'); }, line = (u, v, y, k, c, d = .012) => { if (v - u < .02) return; const p = at(u), r = at(v); B.seg([p[0] + nx * d, y, p[1] + nz * d], [r[0] + nx * d, y, r[1] + nz * d], k, c, 0); };
  for (let i = 0; i + 1 < cut.length; i++) { const u = cut[i], v = cut[i + 1], o = holes.find(k => k[0] <= u + .001 && k[1] >= v - .001); if (!o) run(u, v, 0, h); else { if (o[3]) run(u, v, 0, o[3]); run(u, v, o[2], h); }
    if (!o || o[3] > dado) for (const [y, k] of [[dado, .05], [.05, .09]]) { line(u, v, y, k, WOOD); line(u, v, y + k * .45, .008, INK, .035); } line(u, v, h - .04, .07, WOOD); line(u, v, h - .08, .008, INK, .035); }
  // the frames of the openings
  for (const [u, v, y, y0 = 0] of holes) { const f = .11, bar = (s, t, lo, hi) => { const p = at(s), r = at(t); B.push(p[0], 0, p[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])); B.box(0, t - s, lo, hi, -.02, .05, { c: WOOD, t: 'wood', e: e * .5, ink: .010 }); B.pop(); }; if (y0) continue; bar(u - f, u, 0, y + f); bar(v, v + f, 0, y + f); bar(u, v, y, y + f); }
}
const SIDES = ([x0, x1, z0, z1]) => ({ left: { a: [x0, z1], b: [x0, z0], n: [1, 0] }, right: { a: [x1, z0], b: [x1, z1], n: [-1, 0] }, front: { a: [x1, z1], b: [x0, z1], n: [0, -1] }, back: { a: [x0, z0], b: [x1, z0], n: [0, 1] } });
export function inside(P, plan = WALTER, set, o = {}) {
  const h = plan.h, walls = [], part = (n, at = [0, 0, 0], f, q = {}) => { const B = P.part(n, { at, mat: 'wood', hp: 0, ...q }); f(B); return B; }, F = set(plan);
  // ---- the shell
  for (const r in plan.rooms) { const R = plan.rooms[r], S = SIDES(R), [x0, x1, z0, z1] = R, style = F.rooms[r] || {};
    for (const s in S) { const w = S[s], l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), u = (x, z) => (x - w.a[0]) * (w.b[0] - w.a[0]) / l + (z - w.a[1]) * (w.b[1] - w.a[1]) / l, holes = [];
      if (s === 'front' || s === 'back') { for (const k of plan.ways) if (k[s === 'front' ? 'b' : 'a'] === r) { const c = u(k.x, k.z); holes.push([c - k.w / 2, c + k.w / 2, k.h]); } for (const k of Object.values(plan.outs)) if (k.room === r && (k.face > 0) === (s === 'front')) { const c = u(k.x, k.z); holes.push([c - plan.door.w / 2, c + plan.door.w / 2, plan.door.h]); } }
      const n = `${r}_${s}`; part(n, [0, 0, 0], B => stripes(B, w.a, w.b, h, holes, 0, style.paint)); walls.push({ n, r, s, ...w, l, holes });
      // what stops him: the wall beside, over and under its openings, 20 cm thick, outwards
      const box = (a, b, y0, y1) => { if (b - a < .02) return; const p = [w.a[0] + (w.b[0] - w.a[0]) * a / l, w.a[1] + (w.b[1] - w.a[1]) * a / l], q = [w.a[0] + (w.b[0] - w.a[0]) * b / l, w.a[1] + (w.b[1] - w.a[1]) * b / l], d = -.2; P.box(Math.min(p[0], q[0], p[0] + w.n[0] * d, q[0] + w.n[0] * d), Math.max(p[0], q[0], p[0] + w.n[0] * d, q[0] + w.n[0] * d), y0, y1, Math.min(p[1], q[1], p[1] + w.n[1] * d, q[1] + w.n[1] * d), Math.max(p[1], q[1], p[1] + w.n[1] * d, q[1] + w.n[1] * d), undefined, 'wall'); };
      let c = 0; for (const [a, b, y] of holes.slice().sort((p, q) => p[0] - q[0])) { box(c, a, 0, h); box(a, b, y, h); c = b; } box(c, l, 0, h); }
    part(r + '_floor', [0, 0, 0], B => { B.box(x0, x1, -.12, -.003, z0, z1, { c: 0x33241a, ink: 0 }); (F.floors[style.floor || 'boards'])(B, R); }); part(r + '_ceil', [0, 0, 0], B => B.quad([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], { c: 0xb8a478, t: 'paint', ink: 0 })); P.box(x0, x1, -.5, 0, z0, z1, undefined, 'floor'); }
  // the two doors: the same leaf as outside, hinged on the same side, opening inwards
  for (const n in plan.outs) { const k = plan.outs[n], { w, h: dh } = plan.door, f = k.face; part('leaf_' + n, [k.x - f * (w / 2 - .01), .02, k.z - f * .06], B => { B.push(0, 0, 0, f > 0 ? 0 : Math.PI); B.box(0, w - .02, 0, dh - .03, -.055, 0, { c: F.door, t: 'paint', ink: .012 }); for (const s of [.004, -.059]) for (const [y0, y1] of [[.16, .95], [1.10, dh - .25]]) { const q = [[.18, y0, s], [w - .2, y0, s], [w - .2, y1, s], [.18, y1, s]]; B.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), { c: F.door, t: 'paint', ink: .010 }); } for (const s of [.05, -.10]) { const g = new T.SphereGeometry(.04, 8, 6); g.translate(w - .11, 1.0, s); B.add(g, { c: 0xc9a24a, t: 'metal', gloss: 1, hull: 1, ink: 0 }); } B.pop(); }, { hp: 40 }); P.box(k.x - w / 2, k.x + w / 2, 0, dh, k.z - .1, k.z + .1, 'leaf_' + n, 'door');
    // the night behind it, a little snow on the step
    part('night_' + n, [k.x, 0, k.z + f * .5], B => { B.push(0, 0, 0, f > 0 ? Math.PI : 0); B.quad([-2.4, -.5, -.6], [2.4, -.5, -.6], [2.4, 3.2, -.6], [-2.4, 3.2, -.6], { c: 0x1d4640, e: 1, ink: 0 }); for (let i = 0; i < 26; i++) { const x = -2.2 + (i * 1.37 % 4.4), y = .2 + (i * .83 % 2.8), q = .014 + (i % 3) * .008; B.poly([[x - q, y, -.58], [x, y - q, -.58], [x + q, y, -.58], [x, y + q, -.58]], { c: 0xd8dccb, e: 1, ink: 0 }); } B.pop(); B.box(-2.4, 2.4, -.14, -.02, f > 0 ? -.5 : -.1, f > 0 ? .1 : .5, { c: 0xaebfb0, e: .5, ink: .01 }); }); }
  // ---- the furniture: { n, at, yaw, wall: the wall it leans on, build(B, part) | put, box: [w, h, d] | r, tips }
  const own = {}, tips = [];
  for (const t of F.things) { const yaw = t.yaw || 0, at = [t.at[0], t.at[1] || 0, t.at[2]]; if (t.wall) for (const w of [].concat(t.wall)) (own[w] ||= []).push(t.n); (own['in_' + (t.room || roomAt(plan, at[0], at[2], .05))] ||= []).push(t.n);
    if (t.put) P.put(t.n, t.put, { at, rot: [0, yaw, 0], s: t.s || 1, opt: t.opt || {} }); else { const B = P.part(t.n, { at, rot: [0, yaw, 0], mat: t.mat || 'wood', hp: 0 }); t.build(B, P, t.n); }
    if (t.tips) tips.push({ n: t.n, at, yaw, ...t.tips }); else if (t.r) P.round(at[0], at[2], t.r, at[1], at[1] + (t.h || 1), undefined, t.n); else if (t.box) { const [w, hh, d] = t.box, c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), a = (w * c + d * s) / 2, e = (w * s + d * c) / 2; P.box(at[0] - a, at[0] + a, at[1], at[1] + hh, at[2] - e, at[2] + e, undefined, t.n); } }
  for (const l of F.lights) if (l.patch) P.light(l.at, l.patch, l.color.map(c => c * .5));
  let relight = null, A = null; const flick = { v: 1 };
  return { acts: { front: { time: .8, move: (k, p) => { p.leaf_front.rotation.y = 1.5 * k; } }, back: { time: .8, move: (k, p) => { p.leaf_back.rotation.y = 1.5 * k; } } }, step(dt, t) { if (!A) return; A.busy = relight?.(); F.step?.(A, dt, t); }, ready(a) { A = a; A.tips = tips; A.plan = plan; const cell = R => ({ x0: R[0] - .1, x1: R[1] + .1, y1: h + .1, z0: R[2] - .1, z1: R[3] + .1 });
    relight = indoors(A, { max: .40, self: .42, ambient: F.ambient || [.40, .38, .30], cells: Object.values(plan.rooms).map(cell), split: Object.keys(plan.rooms).flatMap(r => [r + '_floor', r + '_ceil', ...['left', 'right', 'front', 'back'].map(s => r + '_' + s)]), lights: F.lights.map(l => ({ at: l.at, color: l.color, reach: l.reach })) });
    // ---- what makes way
    const all = n => n.map(k => A.parts[k] || A.kids[k]?.root).filter(Boolean), rooms = Object.keys(plan.rooms), of = r => [...['left', 'right', 'front', 'back'].map(s => r + '_' + s), r + '_floor', r + '_ceil'], groups = new Map(walls.map(w => [w.n, all([w.n, ...(own[w.n] || [])])])), was = new Map(), vis = (x, on) => { if (was.get(x) === on) return; was.set(x, on); x.visible = on; };
    const leaves = { front: all(['night_front']), back: all(['night_back']) }, st = { p: new T.Vector3() };
    see(A, { in: [Math.min(...rooms.map(r => plan.rooms[r][0])), Math.max(...rooms.map(r => plan.rooms[r][1])), Math.min(...rooms.map(r => plan.rooms[r][2])) - .4, Math.max(...rooms.map(r => plan.rooms[r][3])) + .4, -.3, h + 2], high: 99, walls: [], look(c, p) {
      const me = roomAt(plan, p.x, p.z, .25) || st.me || 'hall', eye = roomAt(plan, c.x, c.z, -.05); st.me = me;
      const off = new Set(), on = new Set(); for (const r of rooms) { let show = true; if (r !== me && r !== eye) for (const k of plan.ways) if (k.a === r && k.b === me && c.z > k.z || k.b === r && k.a === me && c.z < k.z) show = false; for (const n of of(r)) if (!show) off.add(n); if (!show) for (const n of own['in_' + r] || []) for (const x of all([n])) on.add(x); }
      const hide = new Set(on); for (const n of off) for (const x of groups.get(n) || all([n])) hide.add(x);
      for (const w of walls) { const d = (c.x - w.a[0]) * w.n[0] + (c.z - w.a[1]) * w.n[1], e = (p.x - w.a[0]) * w.n[0] + (p.z - w.a[1]) * w.n[1]; let gone = d < .04;
        if (!gone && e < 0) { const k = d / (d - e), x = c.x + (p.x - c.x) * k, z = c.z + (p.z - c.z) * k, u = ((x - w.a[0]) * (w.b[0] - w.a[0]) + (z - w.a[1]) * (w.b[1] - w.a[1])) / w.l; gone = u > -.4 && u < w.l + .4 && !w.holes.some(q => u > q[0] + .3 && u < q[1] - .3); }
        if (gone) for (const x of groups.get(w.n)) hide.add(x); }
      if (c.y > h - .03) for (const r of rooms) for (const x of all([r + '_ceil', ...(own.ceil || [])])) hide.add(x);
      // a thing in the room that stands right before the lens, or between it and him
      for (const t of st.free) { const q = t.at, dx = q[0] - c.x, dz = q[2] - c.z, l = Math.hypot(p.x - c.x, p.z - c.z) || 1, a = (dx * (p.x - c.x) + dz * (p.z - c.z)) / l, b = Math.abs(dx * (p.z - c.z) - dz * (p.x - c.x)) / l; if (a > -t.w && a < l - t.w - .3 && b < t.w + .15 && t.top > .9) for (const x of t.L) hide.add(x); }
      for (const [, L] of groups) for (const x of L) vis(x, !hide.has(x)); for (const r of rooms) for (const x of all([...of(r), ...(own['in_' + r] || [])])) vis(x, !hide.has(x)); for (const x of all(own.ceil || [])) vis(x, !hide.has(x));
      for (const n in leaves) { const k = plan.outs[n]; for (const x of leaves[n]) vis(x, (c.z - k.z) * k.face < .3); }
      // the camera's room is the one he is in, and glides over when he changes it
      const q = CAM.small; if (!q || q.of !== A) return; const R = plan.rooms[me], t = innerHeight > innerWidth, to = [(R[0] + R[1]) / 2, (R[2] + R[3]) / 2, (R[1] - R[0]) / 2 - .1, (R[3] - R[2]) / 2 - .1, me === 'hall' ? (t ? 3.5 : 3.2) : t ? 4.3 : 3.9], k = st.box ? .06 : 1; st.box = (st.box || to).map((v, i) => v + (to[i] - v) * k); const g = A.root.localToWorld(st.p.set(st.box[0], 0, st.box[1])); q.box.x = g.x; q.box.z = g.z; q.box.hx = st.box[2]; q.box.hz = st.box[3]; q.dist = st.box[4]; },
      enter(here) { const e = new T.Euler().setFromQuaternion(A.root.getWorldQuaternion(new T.Quaternion()), 'YXZ'), p = A.root.getWorldPosition(new T.Vector3()); if (!here) { CAM.small = null; st.box = null; st.me = null; return; } CAM.small = { of: A, dist: 3.6, wide: 1, box: { x: p.x, z: p.z, yaw: e.y, through: true, hx: 1.5, hz: 1.6 } }; } });
    st.free = F.things.filter(t => (t.see || 0) > 0).map(t => ({ at: t.at, w: t.see, top: t.top || 1.5, L: all([t.n]) })); F.ready?.(A);
  } };
}
