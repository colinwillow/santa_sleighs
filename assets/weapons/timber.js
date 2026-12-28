// TIMBER (Colin, Dec 28: "We need to give him some stuff like a bat, like a big old block of wood or a baseball bat, something we should build"). Two of them, swung the same way (pieces/corner/santa/fight.js, 'timber'):
//   bat     a baseball bat from somebody's garage: tape round the grip, the barrel full of dents, nails knocked through it
//   lumber  a four-by-four out of a fence: one end hacked thin for a fist, a hinge that still swings on it, a nail bent over, the far end split. Splinters fly off it at every blow
// Both stand up along y. The right fist is at `grip`, the left one goes under it for the big swing (HANDS), so there is handle left down there.
import * as T from 'three';
import { rnd } from '../../pieces/corner/build.js';
import { C, post, ball, lathe, disc } from './bits.js';
const X = Math.PI / 2, iron = { c: 0x8d8b7c, t: 'metal' }, rust = { c: 0x8a5636, t: 'metal' }, TAU = Math.PI * 2;
// rings of points (the same number each), one skin over them, open at both ends unless shut
function loft(B, rings, o, shut = [1, 1]) { const v = [], n = rings[0].length, tri = (a, b, c) => v.push(...a, ...b, ...c); for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][(j + 1) % n], d = rings[i + 1][j]; tri(a, c, b); tri(a, d, c); }
  const cap = (r, up) => { const m = [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / n); for (let j = 0; j < n; j++) up ? tri(m, r[(j + 1) % n], r[j]) : tri(m, r[j], r[(j + 1) % n]); }; if (shut[0]) cap(rings[0], false); if (shut[1]) cap(rings.at(-1), true);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); return B.add(g, { hull: 1, ink: 0, ang: 38, ...o }); }
// a nail knocked in: from the skin outwards, head at the end, or out through the other side with its point
function nail(B, x, y, z, a, out, len, o = rust, head = true, tip = 0) { B.push(x, y, z, -a, 0, 0); B.push(0, 0, 0, 0, 0, -X + tip); const r = .0085; post(B, 0, 0, -.02, out + len, r, { ...o, gloss: 1 }, 6, head ? r : r * .25); if (head) post(B, 0, 0, out + len - .004, out + len + .009, .021, { ...o, gloss: 1 }, 7, .019); B.pop(); B.pop(); }
export const HANDS = { bat: { top: 1.14 }, lumber: { top: 1.3 } };
export function bat(P) {
  const B = P.part('bat', { mat: 'wood', hp: 60 }), H = HANDS.bat.top, ash = { c: 0xbf8a50, t: 'wood', gloss: .35 }, dark = { c: 0x9a6a3c, t: 'wood', gloss: .3 };
  // knob, then the grip wound with old cloth tape, one end of it come loose
  lathe(B, [[0, 0], [.03, .002], [.05, .014], [.052, .03], [.036, .046], [.029, .058]], dark, 14);
  for (let i = 0; i < 13; i++) { const y = .056 + i * .026, g = new T.CylinderGeometry(.0335 + (i % 2) * .0018, .035 - (i % 3) * .001, .0285, 11); g.rotateZ(i % 2 ? .085 : .06); g.translate(0, y + .013, 0); B.add(g, { c: [0x34352f, 0x3f3f37, 0x2b2c27][i % 3], t: 'cloth', hull: 1, ink: 0, gloss: .15 }); }
  // the wood itself: rings of 16, the dents pressed into them
  const R = rnd(5), r = y => { const u = Math.max(0, Math.min(1, (y - .38) / .42)); return .0305 + (.066 - .0305) * (u * u * (3 - 2 * u)); }, dents = [[.86, .3, .024], [.93, 2.0, .02], [.72, 3.4, .018], [1.0, 4.3, .022], [.80, 5.3, .021], [.66, 1.2, .014], [1.03, .9, .018], [.9, 3.6, .016]];
  const ring = (y, k = 1) => Array.from({ length: 16 }, (_, j) => { const a = j / 16 * TAU; let q = r(y) * k; for (const [dy, da, dp] of dents) { const l = Math.hypot((y - dy) / .055, Math.atan2(Math.sin(a - da), Math.cos(a - da)) / .62); if (l < 1) q -= dp * (1 - l * l); } return [Math.cos(a) * q, y, -Math.sin(a) * q]; }).reverse();
  const cuts = (a, b, n) => Array.from({ length: n }, (_, i) => ring(a + (b - a) * i / (n - 1)));
  loft(B, cuts(.385, .60, 5), ash, [0, 0]); loft(B, cuts(.60, .625, 2), { c: 0x9c4434, t: 'paint' }, [0, 0]); loft(B, cuts(.625, .64, 2), ash, [0, 0]); loft(B, cuts(.64, .652, 2), { c: 0x9c4434, t: 'paint' }, [0, 0]);
  loft(B, cuts(.652, 1.075, 13), ash, [0, 0]); loft(B, [ring(1.075), ring(1.105, .93), ring(1.125, .74), ring(H, .42)], dark, [0, 1]);
  // a long crack up the barrel, wired shut
  B.path([[.012, .70, .062], [.02, .78, .064], [.011, .85, .062], [.024, .92, .062], [.016, .985, .064]], .0035, 0x2c1d12, 0); for (const y of [.745, .757, .769]) { const g = new T.TorusGeometry(.0635, .0055, 5, 16); g.rotateX(X); g.translate(0, y, 0); B.add(g, { ...iron, hull: 1, ink: 0, gloss: 1 }); } ball(B, .045, .757, .052, .013, iron, 6, 4);
  // nails: three through the barrel, heads out, one with the point out on the other side, one crooked
  nail(B, 0, .99, 0, .5, .066, .026); nail(B, 0, .90, 0, 2.7, .066, .03, iron); nail(B, 0, 1.045, 0, 3.9, .062, .022); nail(B, 0, .84, 0, 5.8, .066, .05, rust, false, .16); nail(B, 0, .955, 0, 5.0, .066, .062, iron, true, -.32);
  // the loose end of the tape
  const S = P.part('end', { at: [.02, .39, -.028], parent: 'bat', mat: 'cloth', hp: 1 }); S.box(-.012, .012, -.085, 0, -.003, .003, { c: 0x3f3f37, t: 'cloth', ink: .003 });
  P.round(0, 0, .06, 0, 1.12); spots(P, H); return moves('end', .07);
}
export function lumber(P) {
  const B = P.part('beam', { mat: 'wood', hp: 80 }), H = HANDS.lumber.top, R = rnd(11), raw = { c: 0xa9794a, t: 'wood', gloss: .2 }, fresh = { c: 0xcf9d62, t: 'wood', gloss: .15 }, w = .069, W = (y, k = 1, o = [0, 0]) => { const c = .011, q = w * k, L = [[q, -q + c], [q, q - c], [q - c, q], [-q + c, q], [-q, q - c], [-q, -q + c], [-q + c, -q], [q - c, -q]]; return L.map(([x, z]) => [x + o[0] + (R() - .5) * .006, y + (R() - .5) * .004, z + o[1] + (R() - .5) * .006]).reverse(); };
  // the end for the fists, hacked down with an axe: eight crooked faces, lighter wood, a rag wound round it
  const hew = (y, r) => Array.from({ length: 8 }, (_, j) => { const a = (j + .5) / 8 * TAU, q = r * (.9 + R() * .2); return [Math.cos(a) * q, y + (R() - .5) * .008, -Math.sin(a) * q]; }).reverse();
  loft(B, [hew(0, .040), hew(.02, .045), hew(.05, .037), hew(.38, .036)], fresh, [1, 0]); { const a = hew(.375, .037), b = W(.47); b.unshift(b.pop()); loft(B, [a, b], fresh, [0, 0]); }
  for (let i = 0; i < 9; i++) { const g = new T.CylinderGeometry(.043 + (i % 2) * .002, .0445, .034, 9); g.rotateZ(i % 2 ? .13 : -.06); g.rotateY(i); g.translate(0, .085 + i * .029, 0); B.add(g, { c: [0x8f4334, 0xa3513f, 0x7f3b2e][i % 3], t: 'cloth', hull: 1, ink: 0, gloss: .1 }); }
  // the four-by-four, with what is left of its white paint on two sides
  loft(B, [W(.47), W(.62), W(.8, .985), W(.98), W(1.12, .98)], raw, [0, 0]);
  // split at the far end: long crooked spikes of it, fresh inside
  loft(B, [W(1.12, .98), W(1.15, .9)], fresh, [0, 1]); for (const [x, z, a, l] of [[.041, .036, .030, .18], [-.036, .040, .028, .11], [.036, -.038, .026, .09], [-.040, -.036, .031, .15], [0, .002, .027, .12], [-.002, .046, .018, .15], [.046, -.002, .018, .07]]) { const s = [[-a, -a], [a, -a * .8], [a * .9, a], [-a * .8, a * .9]].map(([p, q]) => [x + p, 1.10, z + q]).reverse(), e = s.map(([p, , q]) => [x + (p - x) * .16 + x * .12, 1.10 + l, z + (q - z) * .2 + z * .1]); loft(B, [s, e], l > .13 ? fresh : raw, [0, 1]); }
  for (const [x, y, l, s] of [[w + .001, .62, .11, 1], [w + .001, .95, .10, 1], [w + .001, .79, .05, 1]]) B.poly([[x + .001, y, -.034], [x + .001, y + l * .2, .028], [x + .001, y + l, .036], [x + .001, y + l * .8, -.012], [x + .001, y + l * 1.1, -.036]].reverse(), { c: 0xd9d4bf, t: 'paint', ink: 0 });
  // long splinters that stand off its edges
  for (const [x, z, y, l, a] of [[w, w, .70, .13, .7], [-w, w, .92, .11, 2.4], [w, -w, 1.0, .10, -.7], [-w, -w, .74, .09, -2.3]]) { B.push(x * .96, y, z * .96, -a, 0, 0); B.push(0, 0, 0, 0, 0, -.24); post(B, 0, 0, 0, l, .011, fresh, 4, .001); B.pop(); B.pop(); }
  // a knot, two old nail holes, a crack along it
  disc(B, .012, .70, w + .0035, .019, { c: 0x5f3c20, t: 'wood' }, 9); disc(B, .012, .70, w + .0045, .009, { c: 0x2c1d12 }, 7); for (const [x, y] of [[-.03, .64], [.032, .90]]) disc(B, x, y, w + .004, .0065, { c: 0x20150d }, 6); B.path([[-.012, .76, w + .003], [-.004, .84, w + .003], [-.016, .93, w + .003], [-.006, 1.03, w + .003], [-.014, 1.10, w + .002]], .003, 0x2c1d12, 0);
  // the nail that was bent over instead of pulled
  B.pipe([[-w + .01, .90, .012], [-w - .05, .905, .012], [-w - .072, .93, .014], [-w - .068, .975, .016]], .0085, { ...rust, ink: 0 }, 6); B.push(-w - .067, .978, .016, 0, 0, .1); post(B, 0, 0, 0, .011, .021, rust, 7); B.pop(); nail(B, 0, 1.03, 0, 3.0, .069, .02);
  // the hinge: one leaf screwed on, the other one swings
  B.box(-.052, .012, .985, 1.095, w + .001, w + .009, { ...rust, ink: .004 }); for (const [x, y] of [[-.036, 1.005], [-.036, 1.075], [-.012, 1.04]]) ball(B, x, y, w + .011, .0085, { ...iron, gloss: 1 }, 6, 4); post(B, .018, w + .012, .98, 1.10, .0105, rust, 7);
  const L = P.part('leaf', { at: [.018, 1.04, w + .012], parent: 'beam', mat: 'metal', hp: 6 }); for (const y of [-.038, .038]) post(L, 0, 0, y - .016, y + .016, .0135, iron, 7); L.box(.006, .084, -.052, .052, -.004, .005, { ...rust, ink: .004 }); for (const [x, y] of [[.066, -.032], [.066, .032], [.036, 0]]) disc(L, x, y, .0065, .0085, { c: 0x17130e }, 7);
  P.round(0, 0, .095, 0, 1.25); spots(P, H); return moves('leaf', .5, 'y');
}
function spots(P, H) { P.spot('grip', [0, .245, 0]); P.spot('second', [0, .10, 0]); P.spot('muzzle', [0, H - .06, 0]); P.spot('strapA', [0, .24, -.04]); P.spot('strapB', [0, .74, -.06]); }
// nothing works on them; what hangs loose swings after the blow, by where the thing itself went
function moves(loose, ease, ax = 'x') { let a = 0, v = 0, last = null; const p0 = new T.Vector3(), q0 = new T.Vector3(); return { acts: { stow: { time: .4, move() {} }, fire: { time: .5, move() {} }, reload: { time: .3, move() {} } }, step(dt, t, p, st) { for (const n of ['fire', 'reload']) if (st[n].k >= 1) st[n].k = st[n].to = 0; const g = p[loose]; if (dt <= 0) return; g.parent.getWorldPosition(p0); const f = last ? Math.min(9, p0.distanceTo(q0) / dt) : 0; q0.copy(p0); last = true; const d = Math.min(dt, .03), rest = ax === 'y' ? -.5 + .1 * Math.sin(t * 1.3) : .1 * Math.sin(t * 2.1); v += ((rest + (Math.sin(t * 31) * .5 + .7) * Math.min(1, f / 5) * (ax === 'y' ? -1.4 : 1.1) - a) * 170 - v * 9) * d; a += v * d; a = Math.max(ax === 'y' ? -2.9 : -1.5, Math.min(ax === 'y' ? .1 : 1.5, a)); g.rotation[ax] = a; } }; }
