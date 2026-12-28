// Who sits behind the diner's windows as long as there is no real room: people in coats and hats, one side of them in the light of the lamps, the other in shadow, in profile because they talk to each other. Flat shapes that shine by themselves, all in the draw of the building.
// Only heads and one arm are parts of their own (named gaze_w..., inside 'guests': whatever hides the painted room hides them too).
const L0 = 0x1c1810, SKIN = [[0x8b5234, 0xd09a66], [0x7a4630, 0xbf8558], [0x5e3a28, 0x96633f]];
// coat [shadow, light], scarf or collar, hair, hat
const WEAR = [
  { c: [0x33403a, 0x64755f], s: [0x6b2a20, 0x9c4632], h: 0x33251a, hat: 'cap', hc: [0x4e3a22, 0x85683e] },
  { c: [0x5a2a20, 0x91452f], s: [0x7d6c48, 0xbcab7c], h: 0x9c7844, hat: 'bun' },
  { c: [0x4d3c26, 0x8a6e42], s: [0x2c3a34, 0x4a6156], h: 0x3a2d22, hat: 'fedora', hc: [0x2b2a24, 0x56513e] },
  { c: [0x3a4340, 0x6c7a6c], s: [0x7a5c26, 0xb08a42], h: 0x7b7a68, hat: 'wool', hc: [0x6b2a20, 0x9c4632] },
  { c: [0x54492f, 0x948358], s: [0x3a2a20, 0x5d4632], h: 0x2a2015, hat: '' },
  { c: [0x4a3230, 0x7d5748], s: [0x85784f, 0xc4b684], h: 0x5e351e, hat: '' } ];
const cos = Math.cos, sin = Math.sin, arc = (a, b, rx, ry, x, y, n) => Array.from({ length: n + 1 }, (_, i) => { const w = (a + (b - a) * i / n) * Math.PI / 180; return [x + cos(w) * rx, y + sin(w) * ry]; });
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
// at(x, y, n) = a point of the drawing in the asset, n = how far before the first layer. Every shape is bulging, seen from +z
const pen = (B, at) => { let n = 0; return { fill(p, c, up = 1) { n += up; B.poly((area(p) < 0 ? [...p].reverse() : p).map(q => at(q[0], q[1], n)), { c, e: 1, ink: 0 }); }, line(p, w = .013, c = L0, shut = 0) { const q = shut ? [...p, p[0]] : p; for (let i = 1; i < q.length; i++) B.seg(at(q[i - 1][0], q[i - 1][1], n + .4), at(q[i][0], q[i][1], n + .4), w, c, 0); } }; };
// l = the side the light comes from, f = where he looks
export function coat(B, at, W, l = 1, wide = 1) {
  const D = pen(B, at), T = [[-.33 * wide, -.62], [.33 * wide, -.62], [.36 * wide, -.32], [.31 * wide, -.13], [.19, -.03], [-.19, -.03], [-.31 * wide, -.13], [-.36 * wide, -.32]]; D.fill(T, W.c[0]); D.fill([[l * .33 * wide, -.62], [l * .36 * wide, -.32], [l * .31 * wide, -.13], [l * .19, -.03], [l * .04, -.04], [l * .11, -.30], [l * .06, -.62]], W.c[1]);
  D.line(T, .016, L0, 1); D.line([[l * .20 * wide, -.24], [l * .235 * wide, -.42], [l * .21 * wide, -.62]], .010); D.line([[-l * .2 * wide, -.28], [-l * .23 * wide, -.62]], .010);
  D.fill([[-.15, -.075], [.15, -.075], [.115, .055], [-.115, .055]], W.s[0]); D.fill([[l * .15, -.075], [l * .115, .055], [l * .01, .055], [l * .03, -.075]], W.s[1]); D.fill([[l * .02, -.07], [l * .10, -.07], [l * .12, -.30], [l * .05, -.29]], W.s[1]); D.line([[-.15, -.075], [.15, -.075]], .012); D.line([[l * .02, -.07], [l * .05, -.29], [l * .12, -.30], [l * .10, -.07]], .008);
}
export function head(B, at, W, f, l = 1, skin = SKIN[0], horns = 0) {
  const D = pen(B, (x, y, n) => at(x, y, n + 6)), cy = .225, S = (x, y) => [f * x, cy + y], sk = horns ? [0x5a3a22, 0x93683c] : skin; D.fill([[-.07, -.02], [.07, -.02], [.065, .11], [-.065, .11]], sk[0]);
  const O = arc(0, 360, .150, .180, 0, cy, 14).slice(0, 14); D.fill(O, sk[0]); if (horns) D.fill([S(.02, .03), S(.14, .01), S(.265, -.045), S(.27, -.10), S(.15, -.125), S(.02, -.13)], sk[0]); else D.fill([S(.135, .035), S(.195, -.035), S(.135, -.05)], sk[f === l ? 1 : 0]);
  // the light half of the head, cut slanting across the cheek
  D.fill([...arc(-72, 78, .148, .176, 0, cy, 7).map(([x, y]) => [l * x, y]), [l * .02, cy + .05], [l * .055, cy - .06]], sk[1]);
  if (horns) { D.fill([S(.225, -.045), S(.275, -.05), S(.275, -.09), S(.235, -.085)], 0x20160e); D.fill([S(-.10, .10), S(-.24, .15), S(-.22, .07), S(-.12, .03)], sk[0]); for (const g of [-1, 1]) for (const [a, b] of [[[.05, .37], [.16, .62]], [[.16, .62], [.13, .82]], [[.14, .56], [.3, .7]], [[.15, .68], [.27, .84]]]) { B.seg(at(a[0] * g, a[1], 3), at(b[0] * g, b[1], 3), .046, L0, 0); B.seg(at(a[0] * g, a[1], 4), at(b[0] * g, b[1], 4), .026, 0xa08454, 0); } }
  // hair at the back of the head, ear, eye, brow, mouth
  else { D.fill([S(.03, .175), S(-.09, .15), S(-.155, .05), S(-.16, -.05), S(-.10, -.10), S(-.035, -.02), S(.01, .09)], W.h); D.fill(arc(0, 300, .028, .036, -f * .012, cy - .02, 5), sk[1]); if (W === WEAR[4]) D.fill([S(.0, -.06), S(.14, -.075), S(.13, -.16), S(.05, -.19), S(-.02, -.15)], W.h); }
  D.line(O, .013, L0, 1); D.fill(arc(0, 300, .012, .017, f * .085, cy + .02, 5), L0); D.line([S(.055, .058), S(.12, .050)], .011); if (!horns) D.line([S(.07, -.085), S(.125, -.08)], .009);
  const [a, b] = W.hc || [W.h, W.h]; if (horns) return;
  if (W.hat === 'bun') { D.fill(arc(20, 200, .155, .19, 0, cy + .005, 8), W.h); D.fill(arc(0, 330, .065, .062, -f * .11, cy + .19, 9), W.h); D.fill(arc(40, 120, .13, .165, 0, cy + .01, 4).concat([[.0, cy + .10]]), 0xcfa562); return; }
  if (!W.hat) { D.fill(arc(10, 195, .157, .188, 0, cy + .01, 8), W.h); return; }
  if (W.hat === 'fedora') { const H = [[-.12, cy + .07], [.12, cy + .07], [.10, cy + .25], [.0, cy + .225], [-.105, cy + .245]]; D.fill(H, a); D.fill([[l * .12, cy + .07], [l * .10, cy + .25], [l * .01, cy + .226], [l * .035, cy + .07]], b); D.line(H, .012, L0, 1); D.fill([[-.13, cy + .07], [.13, cy + .07], [.125, cy + .11], [-.125, cy + .11]], 0x6b2a20); D.fill([S(-.23, .055), S(.25, .045), S(.22, .085), S(-.2, .09)], a); D.line([S(-.23, .055), S(.25, .045)], .012); return; }
  const dome = arc(0, 180, .165, W.hat === 'wool' ? .20 : .165, 0, cy + .055, 9); D.fill(dome, a); D.fill([...arc(0, 78, .163, W.hat === 'wool' ? .197 : .162, 0, cy + .055, 5).map(([x, y]) => [l * x, y]), [l * .04, cy + .055]], b); D.line(dome, .012);
  if (W.hat === 'wool') { D.fill([[-.175, cy + .03], [.175, cy + .03], [.17, cy + .095], [-.17, cy + .095]], W.s[1]); D.line([[-.175, cy + .03], [.175, cy + .03]], .011); D.fill(arc(0, 330, .052, .05, -f * .02, cy + .275, 8), W.s[1]); } else { D.fill([S(-.15, .05), S(.16, .05), S(.27, .025), S(.26, .06), S(.15, .09), S(-.15, .085)], a); D.line([S(-.15, .05), S(.16, .05), S(.27, .025)], .012); }
}
// arm with a cup, its elbow at 0, 0; held towards f
export function arm(B, at, W, f, skin = SKIN[0]) { const D = pen(B, (x, y, n) => at(f * x, y, n + 22)); D.fill([[-.07, -.02], [.05, -.09], [.17, .16], [.08, .2]], W.c[1]); D.line([[-.07, -.02], [.08, .2]], .012); D.line([[.05, -.09], [.17, .16]], .012); D.fill([[.08, .19], [.17, .15], [.2, .23], [.13, .27]], skin[1]); D.fill([[.12, .2], [.24, .2], [.25, .33], [.11, .33]], 0xd8cba4); D.fill([[.2, .2], [.24, .2], [.25, .33], [.2, .33]], 0xa3966e); D.line([[.12, .2], [.24, .2], [.25, .33], [.11, .33]], .010, L0, 1); }

// all of them: s = place along the wall, off = behind the glass, y = height of the neck, k = size, w = what he wears, f = where he looks, l = where the light is, t = how he passes the time
export const LIST = [
  { s: -.9, off: -.6, y: 1.82, k: .82, w: 5, f: -1, l: 1, t: 'eat' }, { s: .36, off: -.62, y: 1.84, k: .84, w: 0, f: 1, l: 1, t: 'talk' }, { s: .92, off: -.72, y: 1.79, k: .76, w: 1, f: -1, l: 1, t: 'nod' }, { s: 1.95, off: -.6, y: 1.86, k: .86, w: 2, f: 1, l: -1, t: 'cup' },
  { s: 4.88, off: -.62, y: 1.86, k: .84, w: 3, f: 1, l: 1, t: 'nod' }, { s: 5.52, off: -.78, y: 1.78, k: .76, w: 5, f: -1, l: 1, t: 'talk' }, { s: 6.0, off: -.62, y: 1.80, k: .78, w: 4, f: -1, l: -1, t: 'eat' },
  { s: 8.42, off: -.62, y: 1.83, k: .86, w: 0, f: 1, l: 1, t: 'cup', wide: 1.18 }, { s: 9.28, off: -.72, y: 1.80, k: .78, w: 1, f: -1, l: -1, t: 'talk' }, { s: 10.7, off: -.6, y: 1.82, k: .8, w: 2, f: -1, l: 1, t: 'nod' }, { s: 14.1, off: -.7, y: 1.84, k: .82, w: 3, f: 1, l: -1, t: 'eat' } ];
// pt(s, off, y) = a point along the wall (shell.js). Gives step(t, parts)
export function crowd(P, G, pt) {
  const moves = LIST.map((g, i) => { const W = WEAR[g.w], z = .0035, base = pt(g.s, g.off, g.y), to = (dx, dy, o = [0, 0, 0]) => (x, y, n) => { const p = pt(g.s + (x + dx) * g.k, g.off + n * z, g.y + (y + dy) * g.k); return [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; }, skin = SKIN[i % 3]; coat(G, to(0, 0), W, g.l, g.wide);
    const name = 'gaze_w' + i, N = P.part(name, { parent: 'guests', at: base, mat: 'wood' }); head(N, to(0, 0, base), W, g.f, g.l, skin); let A = null; if (g.t === 'cup') { const e = pt(g.s + g.f * .12 * g.k, g.off, g.y - .42 * g.k); A = 'gaze_a' + i; const M = P.part(A, { parent: 'guests', at: e, mat: 'wood' }); arm(M, to(g.f * .12, -.42, e), W, g.f, skin); }
    return { ...g, name, A, y0: base[1], a0: A && g.y - .42 * g.k, p: i * 1.7 }; });
  // slow, each in his own time: who talks bobs in bursts, who listens nods now and then, who eats goes down to his plate, who drinks lifts the cup and leans back
  return (t, p) => { for (const m of moves) { const h = p[m.name], u = t + m.p; if (!h) return; let r = 0, d = 0; if (m.t === 'talk') { const on = Math.max(0, sin(u * .7)); r = m.f * (.05 * sin(u * 6.1) * on - .04 * on); } else if (m.t === 'nod') { const on = sin(u * .55) > .72 ? 1 : 0; r = -m.f * (.03 + .06 * on * Math.abs(sin(u * 4.4))); } else if (m.t === 'eat') { const q = Math.max(0, sin(u * .9)) ** 3; r = -m.f * .16 * q; d = -.035 * q; } else { const q = Math.max(0, sin(u * .45) * 3 - 2), k = Math.min(1, q * 1.6); r = m.f * .12 * k; p[m.A].position.y = m.a0 + .16 * k; p[m.A].rotation.z = m.f * .22 * k; } h.rotation.z = r + .012 * sin(u * 1.1); h.position.y = m.y0 + d + .004 * sin(u * 1.6); } };
}
export { WEAR, SKIN };
