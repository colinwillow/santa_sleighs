// What else stands on the lot: two old pumps, the ice box, tires, the cigarette machine, a bench somebody did not come back to.
import * as T from 'three';
import { INK, rnd } from '../../pieces/corner/build.js';
import { layout } from '../../pieces/corner/title/letters.js';
import { PL, turned, soft } from './geo.js';
import { dying } from './sign.js';
import { meet as notice } from './near.js';
const TIN = { c: 0x8b8c79, t: 'metal' }, IRON = { c: 0x4a4c42, t: 'metal' }, CREAM = { c: 0xb9ad86, t: 'metal' }, RED = { c: 0x963829, t: 'metal' }, no = { ink: 0 }, ease = k => k * k * (3 - 2 * k), swing = (k, a) => { const e = 1 - (1 - k) ** 3; return (e + Math.sin(k * 11) * (1 - k) * .1) * a; }, card = (B, x0, x1, y0, y1, z, pl, o) => B.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { pl, c: 0xffffff, ink: .01, ...o });
const paint = (B, word, x, y, z, h, w, c, gap = .24) => { const { letters, w: W } = layout(word, gap, .08); for (const L of letters) for (const s of L.strokes) B.path(s.filter((_, i) => s.length < 9 || i % 2 === 0 || i === s.length - 1).map(([a, b]) => [x + (a - W / 2) * h, y + b * h, z]), w, c, 0); };

// ---- an old pump: round shoulders, a lit globe, and numbers on wheels that really roll. o.word on the globe, o.c the paint, o.n when two stand together
export function pump(K, o = {}) {
  const n = o.n || '', B = K.B, w = .29, d = .2, paintc = { c: o.c ?? 0x963829, t: 'metal' }, tilt = o.lean || 0, S = [[-w, .16], [w, .16], [w, 1.30], [w * .82, 1.46], [w * .45, 1.52], [-w * .45, 1.52], [-w * .82, 1.46], [-w, 1.30]];
  B.push(0, 0, 0, 0, 0, tilt); B.prism(S, -d, d, { ...paintc, bev: .03, hull: 1, ang: 60, ink: .012 }); B.box(-w - .03, w + .03, .08, .22, -d - .03, d + .03, { ...IRON, ink: .012 });
  B.box(-.23, .23, .93, 1.33, d - .02, d + .015, { c: 0xb7ae8c, t: 'metal', ink: .011 }); B.box(-.18, .18, 1.14, 1.26, d + .013, d + .017, { c: 0x1d1f1a, ink: .008 }); B.box(-.18, .18, .99, 1.09, d + .013, d + .017, { c: 0x1d1f1a, ink: .008 }); for (const y of [1.275, 1.105]) for (const x of [-.12, -.02, .08]) B.seg([x, y, d + .018], [x + .05, y, d + .018], .008, 0x7a3428, 0);
  B.box(-.20, .20, .34, .78, d - .01, d + .008, { c: 0xb9ad86, t: 'metal', ink: .01 }); paint(B, o.word || 'GAS', 0, .51, d + .012, .125, .022, 0x7a2f24); for (let i = 0; i < 3; i++) B.seg([-.15, .44 - i * .025, d + .012], [.15, .44 - i * .025, d + .012], .008, 0x5f5a45, 0); B.box(-.16, .16, .5, 1.2, -d - .008, -d + .01, { ...IRON, ink: .01 });
  // the numbers: two rows of wheels, ten faces each
  const wheel = (B, r, w) => { for (let i = 0; i < 10; i++) { const a = -i * Math.PI / 5, h = Math.PI / 10, p = (x, q) => [x, Math.sin(q) * r, Math.cos(q) * r]; B.quad(p(-w, a - h), p(w, a - h), p(w, a + h), p(-w, a + h), { pl: PL.digits, uv: [i / 10 + .012, .04, (i + 1) / 10 - .012, .96], c: 0xffffff, e: .35, ink: 0 }); } }, V = [[], []];
  for (const [k, y, r] of [[0, 1.20, .066], [1, 1.04, .056]]) for (let i = 0; i < 4; i++) { const nm = `num${n}_${k}${i}`, D = K.part(nm, { at: [(i - 1.5) * .083 - Math.sin(tilt) * y, y, d - .04 + .066 - r], rot: [0, 0, tilt], mat: 'metal' }); wheel(D, r, .036); V[k].push(nm); }
  // hose and nozzle on the right
  B.box(w, w + .06, .86, 1.12, -.05, .07, { ...IRON, ink: .009 }); B.pop(); const N = K.part('nozzle' + n, { at: [w + .09, 1.12, .02], mat: 'metal', hp: 5 }); N.box(-.022, .022, -.10, .06, -.04, .04, { ...IRON, ink: .008 }); N.pipe([[0, .05, .02], [0, .09, .09], [0, .02, .17], [0, -.10, .2]], .016, { ...TIN, ...no }, 5); const Hs = K.part('hose' + n, { mat: 'cloth' }), q = []; for (let i = 0; i <= 8; i++) { const t = i / 8; q.push([w + .09 - .07 * t + Math.sin(t * Math.PI) * .16, 1.02 - .62 * t - Math.sin(t * Math.PI) * .34, .0 - .1 * t + Math.sin(t * 3.14) * .1]); } Hs.pipe(q, .018, { c: 0x23241f, ...no, gloss: .3 }, 5);
  // the globe on its neck, milk glass; words on both sides
  const G = K.part('globe' + n, { at: [-Math.sin(tilt) * 1.52, 1.52, 0], rot: [0, 0, tilt * 1.6], mat: 'glass', hp: 2 }); G.box(-.07, .07, 0, .07, -.07, .07, { ...IRON, ink: .008 }); G.push(0, .30, 0, 0, Math.PI / 2); turned(G, [[0, -.09], [.17, -.085], [.235, -.05], [.245, 0], [.235, .05], [.17, .085], [0, .09]], { c: o.dead ? 0x8d8c76 : 0xe8d9a4, e: o.dead ? 0 : .82, ink: 0 }, 14); G.pop(); G.push(0, .30, 0, 0, Math.PI / 2); turned(G, [[.24, -.025], [.262, -.02], [.262, .02], [.24, .025]], { ...RED, ...no }, 14); G.pop();
  for (const s of [0, Math.PI]) { G.push(0, 0, 0, s); paint(G, o.word || 'GAS', 0, .225, .098, .15, .03, 0x7a2f24, .22); G.pop(); } G.cap([-.14, .515, 0], [.13, .525, 0], .2, .09, { drip: .9 }); B.cap([-w + .05, 1.42, .05], [-.12, 1.50, .05], .22, .07);
  // what it shows. It rolls one odd click by itself now and then, faster when somebody stands before it
  let v = o.v ?? 1948, show = v, run = 0, here = false, t0 = 2, wob = 0; const die = dying(); K.act('pour' + n, { time: 1.8, start(to) { run = to ? 1 : 0; }, move(k, p) { const u = ease(Math.min(1, k * 3)), g = K.of(p, 'nozzle' + n), c = Math.cos(K.ry), s = Math.sin(K.ry), at = K.org || [0, 0, 0], x = w + .09 + u * .06, y = 1.12 + u * .1, z = .02 + u * .14; g.position.set(at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c); g.rotation.x = u * .5; } });
  const set = (p, names, val) => { for (let i = 3, c = val; i >= 0; i--) { const d = i === 3 ? c % 10 : Math.floor(c) % 10 + Math.max(0, (c - Math.floor(c)) * 10 - 9 + (0)) * (i < 3 ? 1 : 0); K.of(p, names[i]).rotation.x = -d * Math.PI / 5; c = c / 10; } };
  K.step((dt, t, p, st) => { if (st['pour' + n]?.k > .3 && run) { v += dt * 43; wob = Math.min(1, wob + dt * 3); } else wob = Math.max(0, wob - dt * 2); if ((t0 -= dt) < 0) { t0 = here ? .5 + Math.random() : 5 + Math.random() * 9; if (!o.dead) v = Math.floor(v) + 1; } show += (v - show) * (1 - Math.exp(-10 * dt)); set(p, V[0], show); set(p, V[1], show * .317); const g = K.of(p, 'globe' + n); g.rotation.x = Math.sin(t * 40) * .02 * wob; if (!o.dead && o.sick) g.visible = true; });
  return { at: [0, 0, .2], r: 1.7, go(x) { here = x; if (x) t0 = .15; } };
}
export const pumpAlone = o0 => (K, o) => { const s = pump(K, { ...o0, ...o }); K.box(-.33, .33, 0, 1.6, -.24, .24); K.spot('front', [0, 0, .8]); K.light([0, 1.7, .5], 1.5, [1.05, .92, .66]); return [s]; };
// both on their island, under one leaning post light that is gone; snow, a bucket for the windows, frozen with its brush
export function pumps(K, o = {}) {
  const B = K.B, near = []; B.prism([[-1.35, -.42], [1.35, -.42], [1.5, -.2], [1.5, .2], [1.35, .42], [-1.35, .42], [-1.5, .2], [-1.5, -.2]].map(([x, z]) => [x, z]), 0, .16, { c: 0x8a8672, t: 'metal', ink: .014, shape(g) { g.rotateX(-Math.PI / 2); } }); for (let i = 0; i < 9; i++) if (i !== 3) B.box(-1.3 + i * .29, -1.16 + i * .29, .02, .14, .42, .424, { c: i % 2 ? 0xb48a34 : 0x2b2d26, ...no });
  const subs = [['A', -.72, 'GAS', 0x963829, .035, 1948], ['B', .68, 'MILK', 0x3f6e66, -.05, 24]]; for (const [n, x, word, c, lean, v] of subs) { const at = [x, .1, 0], Q = K.sub(at); Q.org = at; const s = pump(Q, { n, word, c, lean, v }); near.push({ at, r: s.r, go: s.go }); B.pop(); K.box(x - .33, x + .33, .1, 1.7, -.24, .24); K.spot('front' + n, [x, 0, .95]); }
  K.box(-1.5, 1.5, 0, .16, -.42, .42); B.push(-.02, .16, .18); turned(B, [[.11, 0], [.14, .24]], { ...TIN, ink: .009 }, 9); B.poly(Array.from({ length: 9 }, (_, i) => { const a = -i / 9 * 6.2832; return [Math.cos(a) * .135, .21, Math.sin(a) * .135]; }), { c: 0x9ccabd, ink: 0, gloss: .6 }); B.pipe([[.03, .2, 0], [.13, .66, -.08]], .014, { c: 0x94693c, t: 'wood', ...no }, 5); B.pop();
  B.cap([-1.35, .155, .2], [-1.0, .155, .22], .4, .13); B.cap([-.35, .155, -.15], [.3, .155, -.2], .3, .13); B.cap([1.05, .155, .12], [1.4, .155, .05], .5, .16); B.lump(-1.5, 0, .5, .55, .22, .34, 31, 9); B.lump(1.3, 0, -.55, .7, .26, .34, 32, 9);
  K.light([-.4, 1.7, .7], 2.4, [1.05, .92, .66]); return near;
}

// ---- the ice box. Somebody keeps a friend in there until next winter
export function icebox(K, o = {}) {
  const B = K.B, w = .88, d = .36, W = { c: 0xa9ab98, t: 'metal' }; for (const x of [-w + .1, w - .1]) for (const z of [-d + .08, d - .08]) B.box(x - .05, x + .05, 0, .12, z - .04, z + .04, { ...IRON, ...no });
  B.box(-w, w, .12, .2, -d, d, { ...W, ink: .012 }); B.box(-w, w, .2, 1.32, -d, -d + .05, { ...W, ink: .012 }); for (const x of [-w, w - .05]) B.box(x, x + .05, .2, 1.32, -d, d, { ...W, ink: .012 }); B.box(-.03, .03, .2, 1.32, d - .06, d, { ...W, ink: .01 }); B.box(-w, w, 1.32, 1.74, -d, d - .02, { ...W, ink: .014 }); B.box(-w + .05, w - .05, .2, 1.32, -d + .05, -d + .06, { c: 0x24393a, ...no }); B.box(-w + .05, w - .05, .2, .22, -d + .05, d - .03, { c: 0x5f8580, ...no });
  card(B, -.56, .56, 1.355, 1.705, d - .015, PL.ice, { uv: [0, .15, 1, 1], ink: .01 }); for (const x of [-.72, .72]) B.poly([[x, 1.66, d - .014], [x - .09, 1.53, d - .014], [x, 1.40, d - .014], [x + .09, 1.53, d - .014]], { c: 0x7fb8ae, ink: .008 });
  for (const [x, y, z, r] of [[-.62, .22, .02, .2], [-.28, .22, -.06, .18], [-.48, .5, -.04, .19]]) { const g = new T.DodecahedronGeometry(r, 0); g.scale(1, .8, .8); g.translate(x, y + r * .7, z); B.add(g, { c: 0x9fcfc4, e: .15, ink: .008, gloss: .8 }); B.seg([x - .05, y + r * 1.4, z + r * .5], [x + .05, y + r * 1.45, z + r * .5], .02, 0x963829, 0); }
  // the friend
  const F = K.part('friend', { at: [.42, .22, -.06], mat: 'snow', hp: 6 }); for (const [y, r] of [[.17, .23], [.50, .175], [.76, .125]]) { const g = new T.SphereGeometry(r, 10, 7); g.scale(1, .9, .9); g.translate(0, y, 0); F.add(g, { c: 0xd2c8aa, snow: 1, ink: 0, hull: 1 }); } for (const x of [-.045, .045]) F.box(x - .014, x + .014, .775, .803, .105, .118, { c: 0x1d1a14, ...no }); F.seg([-.05, .70, .108], [.05, .70, .108], .012); { const g = new T.ConeGeometry(.02, .15, 6); g.rotateX(Math.PI / 2); g.translate(0, .755, .17); F.add(g, { c: 0xc4622c, ink: .005 }); } F.pipe([[-.15, .54, 0], [-.28, .72, .06], [-.33, .84, .08]], .011, { c: 0x4f3a22, ...no }, 4); turned(F, [[.13, .60], [.15, .64], [.12, .68]], { ...RED, t: 'cloth', ...no }, 10);
  for (const [s, n] of [[-1, 'doorL'], [1, 'doorR']]) { const D = K.part(n, { at: [s * (w - .02), .22, d], mat: 'metal', hp: 12 }), a = s < 0 ? 0 : -(w - .04), b = a + w - .04; D.box(a, b, 0, 1.08, 0, .05, { ...W, c: 0xb4b29a, ink: .013 }); D.box(a + .08, b - .08, .1, .98, .05, .058, { c: 0x9da08c, t: 'metal', ink: .009 }); const h = s < 0 ? b - .07 : a + .07; D.box(h - .02, h + .02, .5, .72, .055, .1, { ...TIN, ink: .008 }); if (s < 0) paint(D, 'SHUT IT', (a + b) / 2, .60, .062, .11, .02, 0x7a2f24); else { D.quad([a + .2, .3, .062], [a + .5, .27, .062], [a + .52, .48, .062], [a + .22, .51, .062], { c: 0xcfc49c, ink: .006 }); paint(D, 'NAP', a + .36, .35, .066, .08, .013, 0x33352c); } }
  B.cap([-w + .05, 1.74, 0], [w - .05, 1.74, -.04], .66, .22, { drip: .12 }); B.lump(-.95, 0, .3, .5, .25, .4, 51, 9); B.lump(1.0, 0, .0, .4, .3, .5, 52, 9); K.box(-w, w, 0, 1.75, -d, d); K.spot('front', [.3, 0, .95]);
  let near = false, k = 0; K.act('open', { time: .9, move(q, p) { K.of(p, 'doorR').userData.k = q; } }); K.act('left', { time: .8, move(q, p) { K.of(p, 'doorL').rotation.y = K.ry - swing(q, 1.9); } });
  // somebody walks past: the right door opens by a hand, it looks, the door shuts again. sounds wanted: rubber seal, a small cold cough
  let peek = 0; K.step((dt, t, p) => { const D = K.of(p, 'doorR'), q = D.userData.k || 0; peek = Math.max(0, peek - dt); const a = peek > 0 ? Math.min(1, (2.6 - peek) * 3, peek * 4) : 0; D.rotation.y = K.ry + swing(q, 1.9) + (1 - Math.min(1, q * 4)) * a * .42; const f = K.of(p, 'friend'), up = Math.max(q, a); f.rotation.y += ((up > .3 ? .5 * Math.sin(t * .9) + (a > 0 ? -.35 : 0) : 0) + K.ry - f.rotation.y) * (1 - Math.exp(-4 * dt)); f.rotation.z = Math.sin(t * 24) * .012 * Math.min(1, up); });
  return [{ at: [0, 0, .3], r: 2.1, go(x) { if (x) peek = 2.6; } }];
}

// ---- tires, one of them wearing the snow like a hat
export function tires(K, o = {}) {
  const tire = (B, r = .33) => { turned(B, [[r * .56, -.085], [r * .8, -.1], [r * .97, -.075], [r, -.03], [r, .03], [r * .97, .075], [r * .8, .1], [r * .56, .085]], { c: 0x33362f, t: 'metal', ink: 0, ang: 80 }, 12); turned(B, [[r * .78, .1015], [r * .72, .0995]], { c: 0xa39c82, ...no, hull: 0 }, 12); for (let i = 0; i < 9; i++) { const a = i * .7, c = Math.cos(a) * r * 1.003, s = Math.sin(a) * r * 1.003; B.seg([c, -.06, s], [c, .06, s], .013, INK, 0); } };
  const n = o.n ?? 4, R = rnd(6); for (let i = 0; i < n; i++) { const P = K.part('tire' + i, { at: [(R() - .5) * .1, .1 + i * .2, (R() - .5) * .1], rot: [0, i, i === n - 1 ? .06 : 0], mat: 'cloth', hp: 20 }); tire(P); if (i === n - 1) { P.cap([-.24, .09, .02], [.24, .09, 0], .5, .16, { drip: .3 }); } } const L = K.part('lean', { at: [.52, .32, .12], rot: [0, .5, 1.24], mat: 'cloth', hp: 20 }); tire(L);
  K.B.push(-.02, 0, .36, -.1, -.22); K.B.box(-.2, .2, .0, .3, 0, .02, { c: 0xb9ad86, t: 'wood', ink: .01 }); paint(K.B, 'ROUND', 0, .16, .024, .085, .016, 0x7a2f24); paint(K.B, '-MOSTLY-'.replace(/-/g, ''), 0, .05, .024, .07, .013, 0x33352c); K.B.pop(); K.B.lump(.45, 0, -.2, .5, .2, .4, 61, 9); K.B.lump(-.4, 0, .1, .28, .14, .3, 62, 8);
  K.round(0, 0, .36, 0, n * .2); K.round(.5, .12, .2, 0, .6); let v = 0, a = 0; K.act('kick', { time: .1, start() { v += 3.4; }, move() {} }); K.step((dt, t, p) => { v += (-90 * a - 3.2 * v) * dt; a += v * dt; for (let i = 0; i < n; i++) { const g = K.of(p, 'tire' + i); g.rotation.z = (i === n - 1 ? .06 : 0) + a * .05 * i; g.position.x = g.userData.x ??= g.position.x; g.position.x = g.userData.x + a * -.05 * i * i * .5; } });
}

// ---- the cigarette machine: eight knobs, two of them honest
export function cigs(K, o = {}) {
  const B = K.B, w = .46, d = .2, C = { c: 0x7b5a34, t: 'wood' }; for (const x of [-w + .07, w - .07]) for (const z of [-d + .06, d - .06]) B.pipe([[x * 1.05, 0, z * 1.2], [x, .32, z]], .02, { ...TIN, ...no }, 5);
  B.prism([[-d, .30], [d, .30], [d, .86], [d - .1, 1.5], [-d, 1.5]], -w, w, { ...C, ink: .013, shape(g) { g.rotateY(-Math.PI / 2); } });
  const f = (x, y, e = .006) => [x, y, (y < .86 ? d : d - .1 * (y - .86) / .64) + e], face = (x0, x1, y0, y1, e, q) => B.quad(f(x0, y0, e), f(x1, y0, e), f(x1, y1, e), f(x0, y1, e), q); face(-.43, .43, .90, 1.46, .008, { pl: PL.cig, c: 0xffffff, e: o.dead ? 0 : .42, ink: .012 }); for (const x of [-.44, .44]) B.pipe([f(x, .88, .012), f(x, 1.48, .012)], .014, { ...TIN, ...no }, 4); B.pipe([f(-.44, .885, .014), f(.44, .885, .014)], .014, { ...TIN, ...no }, 4);
  B.box(-.42, .42, .68, .84, d, d + .012, { ...TIN, ink: .009 }); const at = i => -.367 + i * .105; for (let i = 0; i < 8; i++) if (i !== 4) { B.pipe([[at(i), .76, d + .01], [at(i), .76, d + .06]], .008, { ...IRON, ...no }, 4); B.box(at(i) - .022, at(i) + .022, .742, .778, d + .055, d + .075, { ...RED, c: i === 6 ? 0x4a4c42 : 0xa9a996, ink: .005 }); }
  const N = K.part('knob', { at: [at(4), .76, d + .01], mat: 'metal', hp: 2 }); N.pipe([[0, 0, -.12], [0, 0, .05]], .008, { ...IRON, ...no }, 4); N.box(-.024, .024, -.02, .02, .045, .068, { ...RED, ink: .005 });
  B.box(-.34, .34, .40, .56, d, d + .006, { c: 0x1d1f1a, ink: .009 }); B.box(-.36, .36, .37, .40, d - .01, d + .07, { ...TIN, ink: .008 }); const Q = K.part('pack', { at: [at(4) - .02, .404, d + .035], rot: [0, .4, 0], mat: 'cloth', hp: 1 }); Q.box(-.035, .035, 0, .022, -.05, .05, { c: 0x585c50, ink: .006 }); Q.box(-.035, .035, .0, .0225, .02, .0505, { c: 0xd8cfae, ...no });
  { const x = .30, y = .62; B.box(x - .05, x + .05, y - .03, y + .02, d, d + .015, { ...TIN, ink: .006 }); B.seg([x - .02, y, d + .017], [x + .02, y, d + .017], .008); } B.cap([-w + .03, 1.5, -.03], [w - .03, 1.5, -.05], .34, .17, { drip: .8 }); B.lump(-.45, 0, .1, .36, .2, .36, 71, 9); K.box(-w, w, 0, 1.5, -d, d); K.spot('front', [0, 0, .8]); K.light([0, 1.1, .7], 1.2, [1.0, .88, .62]);
  // a pull, it sticks, a harder pull, it gives; the pack comes when you have stopped waiting. sounds wanted: spring, clunk, a small cardboard drop
  let back = false; K.act('pull', { time: 1.7, start(to) { back = !to; }, move(k, p) { const e = back ? 0 : k < .2 ? k * 1.5 : k < .45 ? .3 + Math.sin(k * 90) * .05 : k < .55 ? .3 + (k - .45) * 7 : Math.max(0, 1 - (k - .55) * 8), g = K.of(p, 'knob'), c = Math.cos(K.ry), s = Math.sin(K.ry), o = K.org || [0, 0, 0], x = at(4), z = d + .01 + e * .13; g.position.set(o[0] + x * c + z * s, o[1] + .76, o[2] - x * s + z * c); const q = K.of(p, 'pack'), u = Math.min(1, Math.max(0, (k - .8) / .14)); q.visible = u > 0 && !back; q.position.y = (K.org?.[1] || 0) + .404 + (1 - u * u) * .12; } });
  K.step((dt, t, p, st) => { if (!st[K.pre + 'pull']?.k) K.of(p, 'pack').visible = false; });
}

// ---- the bench: somebody read half a newspaper here and the snow read the rest
export function bench(P, o = {}) {
  const B = P.part('snowed', { mat: 'snow' }); P.put('bench', 'street/bench', { at: [0, 0, 0] }); P.put('paper', 'finds/newspaper', { at: [-.36, .53, .06], rot: [.12, .35, 0], s: 1.35 });
  B.cap([-.72, .50, -.10], [-.42, .52, -.12], .22, .09, { drip: .1, step: .1 }); B.cap([.02, .47, -.08], [.5, .47, -.1], .24, .07, { drip: .1, step: .12 });
  // the shape of somebody: two dents where he sat, his cup
  B.push(.66, .47, .08); turned(B, [[.03, 0], [.042, .09]], { c: 0xb9ad86, ink: .006 }, 8); turned(B, [[.043, .09], [.046, .1], [0, .125]], { c: 0xd2c8aa, snow: 1, ink: 0 }, 8); B.pop(); return {};
}

// ---- the street's phone booth, only this one knows when somebody walks past. It waits a moment first, so he has to turn round for it
export function phone(P, o = {}) {
  P.put('booth', 'street/booth', { opt: o }); let left = -1, calm = 0, A0 = null;
  return { ready(A) { A0 = A; A.meet = null; notice(A, [{ at: [0, 0, .4], r: 2.6, go(x) { if (x && calm <= 0) { left = .7; calm = 9; } } }]); }, step(dt, t, p, st) { calm = Math.max(0, calm - dt); if (left > 0 && (left -= dt) <= 0) { if (!A0.state['booth.phone'].to) A0.hit('booth.ring'); } } };
}
