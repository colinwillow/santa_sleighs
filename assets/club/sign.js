// What stands on the roof of THE NORTH POLE: the rusty frame with the name in bent glass, the striped pole that turns, a stocking in tubes that slips down it in three goes, and under them the crooked board with loose letters.
import * as T from 'three';
import { INK } from '../../pieces/corner/build.js';
import { layout, dist, loops } from '../../pieces/corner/title/letters.js';
import { HZ, WALL, rnd } from './plan.js';
const Z = HZ + WALL, RU = { c: 0x5b3524, t: 'metal', ink: .012 }, RD = { c: 0x47291c, t: 'metal', ink: .012 }, IR = { c: 0x4b3a2c, t: 'metal', ink: .008 };
export const NAME = { x: .75, y: 4.98, w: 5.0, z: Z - .12 }, PX = -3.05, PZ = Z - .22, PY = 4.42, BOARD = { at: [.35, 4.24, Z + .17], w: 4.5, h: .98, rot: -.028 };
// lamps of the glass: 0 burns, 1 dying, 2 dead, 3 4 5 the three stockings, 6 THE, 7 a bad contact
const WHICH = [0, 0, 7, 0, 2, 0, 0, 1, 0];
export const STAGE = [[PX - .62, 6.42, -.16], [PX - .60, 5.52, .05], [PX - .68, 4.70, .42]];
function word(B, N, text, X, Y, W, z, y1, which, slant = 0) {
  const { letters, w } = layout(text, .30, slant), s = W / w, m = new T.Matrix4().makeTranslation(X, Y, z);
  letters.forEach((l, i) => { const f0 = dist(l.strokes), f = (x, y) => f0(x / s + w / 2, y / s) * s, k = which(i), x0 = (l.x - w / 2) * s, x1 = (l.x + l.w - w / 2) * s, g = .16 * s / .7, r = .11 * s; N.m.copy(m); if (i === 4 && text.length > 4) N.m.multiply(new T.Matrix4().makeTranslation(x0, 0, 0)).multiply(new T.Matrix4().makeRotationZ(-.035)).multiply(new T.Matrix4().makeTranslation(-x0, 0, 0));
    for (const q of l.strokes) B.path(q.map(([x, y]) => [X + (x - w / 2) * s, Y + y * s, z - .012]), r * 1.9, 0x20110c, 0);
    for (const L of loops(f, [x0 - g - .05, -g - .05, x1 + g + .05, s + g + .05], r, .030, .0035)) N.tube(L, .055, .026, k, y1, true, 3);
    N.glow((x, y) => Math.max(0, f(x, y) - r), [x0 - .30, -.32, x1 + .30, s + .32], .20, .004, k, y1, k === 2 ? 0 : .85); }); return s;
}
export function roofsign(P, N) {
  const B = P.part('sign', { mat: 'metal', hp: 200 }), z = NAME.z, x0 = NAME.x - NAME.w / 2 - .24, x1 = NAME.x + NAME.w / 2 + .24, y0 = 4.80, y1 = 6.10;
  // sheets of tin, no two the same rust
  { const R = rnd(5), n = 5; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; B.box(a, b, y0 + (i % 2) * .015, y1 - (i % 3) * .012, z - .08, z, { c: [0x5b3524, 0x523022, 0x613a26, 0x4d2c1e, 0x58331f][i], t: 'metal', ink: .010 }); for (let j = 0; j < 3; j++) { const x = a + .1 + R() * (b - a - .2), l = .15 + R() * .4; B.poly([[x - .02 - R() * .03, y1 - .02, z + .003], [x, y1 - .02 - l, z + .003], [x + .02 + R() * .03, y1 - .02, z + .003]], { c: j % 2 ? 0x34190f : 0x7a4a2a, ink: 0 }); } } }
  B.box(-1.62, -.42, 6.02, 6.62, z - .05, z + .03, { c: 0x6b4a22, t: 'metal', ink: .012 });
  // the frame: posts, a rail, struts to the back, a ladder nobody took down
  for (const x of [x0 - .05, -.9, 1.7, x1 + .05]) { B.box(x - .04, x + .04, 4.05, x < 0 && x > -1 ? 6.45 : 6.32, z - .17, z - .09, IR); B.pipe([[x, 6.1, z - .15], [x, 4.4, z - 1.3]], .025, { ...IR, ink: 0 }, 5); } for (const y of [4.62, 6.24]) B.box(x0 - .12, x1 + .12, y - .03, y + .03, z - .15, z - .09, IR); B.pipe([[x0, 4.2, z - .13], [-.9, 4.8, z - .13]], .02, { ...IR, ink: 0 }, 5); B.pipe([[1.7, 4.2, z - .13], [x1, 4.8, z - .13]], .02, { ...IR, ink: 0 }, 5);
  B.cap([-.40, 6.10, z - .05], [x1, 6.09, z - .05], .19, .10, { drip: 1.2, step: .2, hull: 1 }); B.cap([-1.62, 6.62, z - .02], [-.46, 6.62, z - .02], .15, .07, { step: .2, hull: 1 }); B.cap([x0, 6.10, z - .05], [-1.64, 6.10, z - .05], .17, .06, { step: .2, hull: 1 });
  // three hats of tin on bent arms; one of them still has a bulb, one half of one
  [[-1.02, 6.98, 1], [1.05, 6.62, .4], [2.75, 6.62, 0]].forEach(([x, y, on]) => { B.pipe([[x, y - .5, z - .1], [x, y + .10, z - .05], [x, y + .16, z + .18], [x, y + .05, z + .34]], .018, { ...IR, ink: 0 }, 5); const g = new T.LatheGeometry([[.05, .10], [.07, .04], [.17, -.03], [.21, -.09]].map(p => new T.Vector2(...p)), 12); g.translate(x, y, z + .34); B.add(g, { c: 0x6f6a58, t: 'metal', ink: 0, hull: 1, free: 1 }); const b = new T.IcosahedronGeometry(.075, 1); b.translate(x, y - .07, z + .34); B.add(b, { c: on === 1 ? 0xffe0a0 : on ? 0xd8d2a8 : 0x4a4638, e: on ? 1 : .05, ink: 0, hull: 1 }); B.cap([x - .13, y + .04, z + .30], [x + .13, y + .04, z + .30], .16, .05, { step: .1 }); });
  for (let i = 0; i < 5; i++) { const a = -2 + i * 1.15; B.cable([a, 4.86, z - .1], [a + .8, 4.55, z - .1], .12, .014, .01, 5, 0x15120d); } 
  // glass
  word(B, N, 'NORTH POLE', NAME.x, NAME.y, NAME.w, z + .004, 0, i => WHICH[i]); word(B, N, 'THE', -1.02, 6.14, .92, z + .034, 1, () => 6);
  // ---- the pole: its box, the shaft, the ball. It turns, with a squeak every time round
  B.box(PX - .24, PX + .24, 4.14, PY, PZ - .24, PZ + .24, { c: 0x6a6656, t: 'metal', ink: .012 }); B.cap([PX - .22, PY, PZ + .15], [PX + .22, PY, PZ + .15], .14, .06, { step: .12 }); for (const s of [-1, 1]) B.box(PX + s * .15 - .04, PX + s * .15 + .04, 4.20, 4.32, PZ + .24, PZ + .27, IR);
  const S = P.part('barber', { at: [PX, PY, PZ], mat: 'metal', hp: 200 }), r = .165, h = 2.95, q = .185, lead = q * 4, seg = 12, ring = u => Array.from({ length: seg + 1 }, (_, j) => { const a = j / seg * 6.2832; return [Math.cos(a) * r, Math.min(h, Math.max(0, u + a / 6.2832 * lead)), -Math.sin(a) * r]; });
  for (let i = -4; i < h / q; i++) { const A = ring(i * q), C = ring((i + 1) * q); for (let j = 0; j < seg; j++) { if (C[j][1] - A[j][1] + C[j + 1][1] - A[j + 1][1] < .002) continue; S.quad(A[j], A[j + 1], C[j + 1], C[j], { c: i & 1 ? 0xd9d0b6 : 0xb02c22, t: 'paint', e: .30, ink: 0, hull: 1 }); if (i & 1) { S.seg(A[j], A[j + 1], .010, INK, 0); S.seg(C[j], C[j + 1], .010, INK, 0); } } }
  for (const [y, k] of [[0, .21], [h, .20]]) { const g = new T.CylinderGeometry(k, k, .08, 12); g.translate(0, y, 0); S.add(g, { c: 0x8c836a, t: 'metal', ink: 0, hull: 1 }); } { const g = new T.IcosahedronGeometry(.25, 3); g.translate(0, h + .26, 0); S.add(g, { c: 0xc9c0a4, t: 'paint', e: .12, ink: 0, hull: 1 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = -.12 + (i % 4) * .08, k = Math.sqrt(.0635 - y * y); S.seg([Math.cos(a) * k, h + .26 + y, Math.sin(a) * k], [Math.cos(a + .3) * k, h + .24 + y, Math.sin(a + .3) * k], .035, 0x8a6a44, .01); } S.lump(0, h + .45, 0, .17, .10, .17, 6, 8); }
  // ---- the stocking, three times: up where it belongs, half way, down. Only one of them burns at a time
  const F = PX - .62; for (const x of [F - .40, PX - .26]) B.box(x - .022, x + .022, 4.15, 6.95, PZ - .06, PZ - .02, IR); for (const y of [4.42, 5.3, 6.15, 6.93]) B.box(F - .44, PX, y - .018, y + .018, PZ - .05, PZ - .01, IR);
  STAGE.forEach(([x, y, a], i) => { const k = i === 2 ? .86 : 1, m = new T.Matrix4().makeTranslation(x, y, PZ + .03).multiply(new T.Matrix4().makeRotationZ(a)), leg = i === 0 ? [[.15, .20], [.15, -.12], [.18, -.25], [.13, -.37], [.0, -.42], [-.20, -.44], [-.34, -.39], [-.37, -.29], [-.29, -.20], [-.17, -.16], [-.13, -.07], [-.14, .20]] : i === 1 ? [[.15, .20], [.17, .06], [.14, -.10], [.19, -.24], [.13, -.37], [.0, -.42], [-.20, -.44], [-.34, -.39], [-.37, -.29], [-.29, -.20], [-.18, -.15], [-.12, -.04], [-.16, .06], [-.14, .20]] : [[.16, .12], [.20, .04], [.14, -.05], [.21, -.14], [.15, -.24], [.17, -.33], [.02, -.38], [-.20, -.42], [-.36, -.36], [-.38, -.25], [-.28, -.17], [-.19, -.13], [-.15, -.05], [-.20, .03], [-.14, .12]], u = i === 2 ? .12 : .20, cuff = [[-.20, u + .02], [.21, u + .02], [.22, u + .19], [-.21, u + .19]];
    const soft = L => { let o = L; for (let c = 0; c < 2; c++) o = o.flatMap((p, j) => { const n = o[(j + 1) % o.length]; return [[p[0] * .8 + n[0] * .2, p[1] * .8 + n[1] * .2], [p[0] * .2 + n[0] * .8, p[1] * .2 + n[1] * .8]]; }); return o.map(p => [p[0] * k, p[1] * k]); }, leg2 = soft(leg), cu = soft(cuff);
    B.push(x, y, PZ, 0, 0, a); B.prism(leg2.slice().reverse(), -.02, .02, { c: 0x5e2a1d, t: 'metal', ink: .010, ang: 50 }); B.prism(cu, -.02, .032, { c: 0x6f6d5c, t: 'metal', ink: .010, ang: 50 }); for (let j = 0; j < 3; j++) { const t = j / 3 * Math.PI; B.seg([-Math.cos(t) * .07, -.02 + Math.sin(t) * .07, .024], [Math.cos(t) * .07, -.02 - Math.sin(t) * .07, .024], .014, 0x8f7250, 0); } B.cap([-.17 * k, (u + .19) * k, 0], [.17 * k, (u + .19) * k, 0], .08, .05, { step: .1 }); B.pop();
    N.m.copy(m); N.tube(leg2, .02, .020, 3 + i, 0, true, 3); N.tube(cu, .03, .020, 3 + i, 1, true, 3); const edge = L => { const f = dist([[...L, L[0]]]); return f; }, f = edge(leg2); N.glow((X, Y) => f(X, Y), [-.64, -.68, .46, .62], .22, .004, 3 + i, 0, 1); });
  B.lump(PX - .7, 4.18, PZ, .5, .16, .3, 9, 9);
  P.box(x0, x1, y0, y1, z - .1, z + .03);
}
// ---- the letter board. Every letter only hangs there
export const ROWS = ['LIVE TONIGHT', 'GLORIA AND HER SWEATERS'];
export function letterboard(P) {
  const b = BOARD, w = b.w / 2, h = b.h / 2, B = P.part('board', { at: b.at, rot: [0, 0, b.rot], mat: 'metal', hp: 120 }), names = [];
  B.box(-w, w, -h, h, 0, .20, { c: 0x6a4a30, t: 'metal', ink: .014 }); B.quad([-w + .07, -h + .07, .203], [w - .07, -h + .07, .203], [w - .07, h - .07, .203], [-w + .07, h - .07, .203], { c: 0xd6c89c, t: 'paint', e: .96, ink: .008 });
  for (const y of [-h + .12, -.03, h - .12]) B.box(-w + .07, w - .07, y - .008, y + .008, .20, .212, { c: 0x8f8465, e: .96, ink: 0 }); for (const x of [-w + .035, w - .035]) for (const y of [-h + .035, 0, h - .035]) B.box(x - .014, x + .014, y - .014, y + .014, .2, .212, { c: 0x2f2118, ink: 0 });
  { const R = rnd(17); for (let i = 0; i < 13; i++) { const x = (R() - .5) * (b.w - .4), l = .06 + R() * .22, y = R() < .7 ? h - .08 : -h + .09 + l; B.poly([[x - .02 - R() * .04, y, .206], [x, y - l, .206], [x + .02 + R() * .04, y, .206]], { c: [0xa98a58, 0x8a5c34, 0xb9a470][i % 3], e: .96, ink: 0 }); } }
  B.cap([-w + .05, h, .1], [w - .3, h, .1], .26, .11, { drip: 1.1, step: .2, hull: 1 }); for (const [x, l] of [[-1.9, .2], [-1.2, .12], [1.0, .26], [1.75, .14], [2.1, .22]]) { const g = new T.ConeGeometry(.024, l, 5); g.rotateX(Math.PI); g.translate(x, -h - l / 2, .1); B.add(g, { c: 0xa9c4b8, e: .25, gloss: .6, ink: 0, hull: 1 }); }
  // black strokes, thick as a thumb
  ROWS.forEach((t, k) => { const { letters, w: W } = layout(t, k ? .23 : .24, 0), s = k ? .222 : .265, x0 = k ? 0 : .12, y0 = k ? -.31 : .08, R = rnd(3 + k); letters.forEach((l, i) => { const n = 'lt' + names.length, cx = x0 + (l.x + l.w / 2 - W / 2) * s, L = P.part(n, { at: [cx, y0 + s / 2, .216], rot: [0, 0, (R() - .5) * (R() < .25 ? .22 : .05)], parent: 'board', mat: 'cloth', hp: 1 }); names.push(n); const d = .026;
    for (const q of l.strokes) { const p = q.map(([x, y]) => [(x - l.x - l.w / 2) * s * 1.02, (y - .5) * s]), e = []; for (let j = 0; j < p.length; j++) { const a = p[Math.max(0, j - 1)], c = p[Math.min(p.length - 1, j + 1)], z = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, m = p[j - 1] && p[j + 1] ? Math.min(1.5, 1 / Math.max(.5, Math.cos(Math.acos(Math.max(-1, Math.min(1, ((p[j][0] - a[0]) * (c[0] - p[j][0]) + (p[j][1] - a[1]) * (c[1] - p[j][1])) / (Math.hypot(p[j][0] - a[0], p[j][1] - a[1]) * Math.hypot(c[0] - p[j][0], c[1] - p[j][1]) || 1)))) / 2))) : 1; e.push([p[j], -(c[1] - a[1]) / z * d * m, (c[0] - a[0]) / z * d * m]); }
      const st = p.length > 8 ? 2 : 1, id = e.map((_, j) => j).filter(j => j % st === 0 || j === e.length - 1); for (let j = 1; j < id.length; j++) { const [a, ax, ay] = e[id[j - 1]], [c, cx2, cy] = e[id[j]]; L.quad([a[0] - ax, a[1] - ay, 0], [c[0] - cx2, c[1] - cy, 0], [c[0] + cx2, c[1] + cy, 0], [a[0] + ax, a[1] + ay, 0], { c: 0x1d1a15, ink: 0, free: 1 }); } } }); });
  P.box(b.at[0] - w, b.at[0] + w, b.at[1] - h - .05, b.at[1] + h + .05, b.at[2], b.at[2] + .2); return names;
}
// what the glass does: the dying one, the bad contact, and the stocking that slips. L = the 32 numbers of the glass
export function current(L, die) {
  let u = 0, was = -1; L[2] = 0;
  return (dt, t, say) => { { const k = t % 11, d = die(dt); L[1] = k < 6.5 ? (d > .3 ? .06 : Math.sin(t * 47) > .4 ? 1 : .9) : Math.max(.05, d * .9); } { const k = t % 7.3; L[7] = k > 6.6 ? (Math.sin(k * 71) > .1 ? 1 : .12) : 1; } L[6] = Math.sin(t * 1.3) > .985 ? .35 : 1;
    // up: a while. Half way: a moment. Down: it lies there, goes out, and somebody has pulled it up again
    u = (u + dt) % 7; const at = u < 2.4 ? 0 : u < 3.7 ? 1 : u < 6.1 ? 2 : -1, s = u - [0, 2.4, 3.7][Math.max(0, at)], fl = s < .30 ? (Math.sin(s * 75) > -.1 ? 1 : .15) : 1; for (let i = 0; i < 3; i++) L[3 + i] = i === at ? fl : i === at - 1 && s < .22 ? (Math.sin(s * 60) > .2 ? .55 : 0) : 0; if (at !== was) { was = at; say?.(at); } };
}
// the letters: loose(i) lets one go; they lie in the snow until he has been away
export function letters(names) {
  const st = names.map(() => null), home = []; let P = null; const floor = .035 - BOARD.at[1];
  const drop = (i, vx = 0) => { if (!P || i < 0 || st[i]) return false; const g = P[names[i]]; st[i] = { x: vx + (Math.random() - .5) * .5, y: .3 + Math.random() * .5, z: .55 + Math.random() * .7, a: (Math.random() - .5) * 7, b: -2 - Math.random() * 3, on: true, bounce: 0 }; void g; return true; };
  return { get down() { return st.filter(Boolean).length; }, ready(p) { P = p; for (const n of names) { const g = p[n]; home.push([g.position.clone(), g.rotation.clone()]); } }, drop,
    any() { const l = st.map((s, i) => s ? -1 : i).filter(i => i >= 0); return l.length > names.length - 9 && drop(l[Math.random() * l.length | 0]); },
    // the nearest one to a point on the board, in its own metres
    hit(x, y) { let b = -1, d = .30; home.forEach(([p], i) => { const l = Math.hypot(p.x - x, p.y - y); if (!st[i] && l < d) { d = l; b = i; } }); return drop(b, (Math.random() - .5) * 1.2); },
    back() { st.forEach((s, i) => { if (s) { st[i] = null; P[names[i]].position.copy(home[i][0]); P[names[i]].rotation.copy(home[i][1]); } }); },
    step(dt, land) { st.forEach((s, i) => { if (!s?.on) return; const g = P[names[i]]; s.y -= 9 * dt; g.position.x += s.x * dt; g.position.y += s.y * dt; g.position.z += s.z * dt; g.rotation.z += s.a * dt; g.rotation.x += s.b * dt; if (g.position.y < floor) { g.position.y = floor; if (!s.bounce) { s.bounce = 1; s.y = 1.1; s.x *= .5; s.z *= .5; s.a *= .4; land?.(); } else { s.on = false; g.rotation.x = -Math.PI / 2; } } }); } };
}
