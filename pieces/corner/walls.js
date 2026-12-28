// The long side walls you walk along: windows, side doors, meters, pipes, bins, ladders, snow piled against them.
// Each wall has its own axes: x to the right as you face it, y up, z out towards you.
import * as T from 'three';
import { C } from './porch.js';
import { RIM } from './build.js';
import { box as hit, round as hitR } from './solids.js';
const TR = { c: C.trim, t: 'paint' }, TIN = { c: C.tin, t: 'metal' };
const wall = (B, x, z, ry, f) => { B.push(x, 0, z, ry); f(); B.pop(); };
const LEFT = (B, f) => wall(B, -4.8, 0, Math.PI / 2, f), RIGHT = (B, f) => wall(B, 5.5, 0, -Math.PI / 2, f), END = (B, f) => wall(B, 0, -11.5, Math.PI, f), PEND = (B, f) => wall(B, 0, -10.3, Math.PI, f);
export function win(B, a, b, y0, y1, lit = .9) { B.quad([a, y0, .03], [b, y0, .03], [b, y1, .03], [a, y1, .03], { pl: 'win', c: 0xfff4dc, e: lit || .85, asleep: !lit, ink: .016 }); B.box(a - .1, b + .1, y0 - .1, y0, 0, .16, TR); B.box(a - .08, b + .08, y1, y1 + .11, 0, .1, TR); B.cap([a - .06, y0 - .01, .1], [b + .06, y0 - .01, .1], .15, .07, { drip: .9 }); }
function shutters(B, a, b, y0, y1, c) { for (const [p, q] of [[a - .42, a - .06], [b + .06, b + .42]]) { B.box(p, q, y0, y1, 0, .05, { c, t: 'paint', ink: .014 }); for (let i = 1; i < 6; i++) { const y = y0 + (y1 - y0) * i / 6; B.seg([p + .05, y, .056], [q - .05, y, .056], .014); } } }
function door(B, a, b, y0, c) { const h = 2.1; B.box(a - .1, b + .1, y0, y0 + h + .1, 0, .06, TR); B.quad([a, y0, .07], [b, y0, .07], [b, y0 + h, .07], [a, y0 + h, .07], { pl: 'door', c, ink: .018 }); B.box(a - .2, b + .2, y0 - .7, y0 - .02, 0, .75, { c: C.conc, t: 'metal' }); B.cap([a - .15, y0 - .03, .5], [b + .15, y0 - .03, .5], .42, .08, { drip: 1 }); hit(B, a - .2, b + .2, -.5, y0 - .02, 0, .75, 'step');
  B.push(0, y0 + h + .32, 0, 0, .38); B.box(a - .3, b + .3, 0, .06, 0, .75, { c: C.soffit, t: 'planks' }); B.cap([a - .28, .05, .4], [b + .28, .05, .4], .66, .12, { drip: .8 }); B.pop(); }
// small things: they are left out when you are far away
function meter(B, x, y, top) { B.rbox(x - .2, x + .2, y, y + .55, 0, .17, .02, { c: 0x9d9880, t: 'metal', ink: .014 }); B.quad([x - .18, y + .02, .175], [x + .18, y + .02, .175], [x + .18, y + .53, .175], [x - .18, y + .53, .175], { pl: 'meter', uv: [0, .44, 1, 1], c: 0xe8e0c8, e: .2, ink: 0 }); B.pipe([[x - .08, y + .55, .07], [x - .08, top, .07]], .024, TIN, 6); B.pipe([[x + .08, y, .07], [x + .08, y - .5, .07], [x + .08, y - .6, 0]], .024, TIN, 6); B.cap([x - .2, y + .54, .08], [x + .2, y + .54, .08], .17, .06); }
function drain(B, x, top, bot) { B.pipe([[x, top, .2], [x, top - .18, .09], [x, bot + .15, .09], [x, bot, .22]], .05, TIN, 7); for (const k of [.3, .7]) B.box(x - .08, x + .08, bot + (top - bot) * k, bot + (top - bot) * k + .06, 0, .15, TIN); }
function bin(B, x, z, y, lid = 1) { hitR(B, x, z, .31, -.5, y + .85, 'bin'); let g = new T.CylinderGeometry(.29, .25, .8, 12); g.translate(x, y + .4, z); B.add(g, { c: 0x8a8a78, t: 'metal', hull: 1, ink: .012, ang: 50 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + .2; B.seg([x + Math.cos(a) * .255, y + .06, z + Math.sin(a) * .255], [x + Math.cos(a) * .29, y + .74, z + Math.sin(a) * .29], .012); } B.push(x, y + .8, z, .4, 0, lid ? .05 : .3); g = new T.CylinderGeometry(.24, .32, .1, 12); g.translate(0, .05, 0); B.add(g, { c: 0x9a9984, t: 'metal', hull: 1, ink: .012, ang: 50 }); B.cap([-.22, .1, 0], [.22, .1, 0], .44, .13, { drip: .5 }); B.pop(); }
function ladder(B, x, y, len, out) { B.push(x, y, out, 0, -Math.asin((out - .04) / len)); const o = { c: 0x8a6440, t: 'wood', ink: .012 }; for (const s of [-.22, .22]) B.box(s - .03, s + .03, 0, len, -.035, .035, o); for (let q = .3; q < len - .1; q += .33) B.box(-.2, .2, q, q + .045, -.02, .03, o); B.pop(); }
function hungLadder(B, x, y, len) { const o = { c: 0x8a6440, t: 'wood', ink: .012 }; for (const s of [0, .4]) B.box(x, x + len, y + s, y + s + .06, .05, .11, o); for (let q = .2; q < len - .1; q += .34) B.box(x + q, x + q + .045, y + .05, y + .42, .06, .1, o); for (const q of [.4, len - .4]) B.box(x + q, x + q + .05, y + .36, y + .52, 0, .13, TIN); B.cap([x, y + .455, .08], [x + len, y + .455, .08], .09, .05, { drip: .5 }); }
const drift = (B, a, b, y, n, z = .22) => { for (let i = 0; i < n; i++) { const k = (i * 37 % 10) / 10, x = a + (b - a) * (i + .5) / n; B.lump(x, y - .12, z + k * .12, .34 + k * .2, .34 + .24 * ((i * 53 % 10) / 10), .4 + k * .14, 700 + i + Math.round(a * 10), 9); } };
// the porch house's own side of it: here, and in the town (assets/homestreet/porch.js)
export function porchFront(B) {
  LEFT(B, () => {
    B.box(.6, 5.3, .2, .95, 0, .035, { c: C.brick, t: 'brick' }); for (const [a, b] of [[.58, .74], [5.17, 5.31]]) B.box(a, b, .95, 3.78, 0, .045, TR);
    door(B, 1.0, 1.85, 1.15, 0xb9c4b0); win(B, 2.75, 4.35, 1.95, 3.15); shutters(B, 2.75, 4.35, 1.9, 3.2, 0x5f7a6c); drift(B, 2.0, 5.2, .7, 6);
  });
}
export function walls(B) {
  porchFront(B);
  RIGHT(B, () => {
    B.box(-11.5, -3, 0, .75, 0, .035, { c: C.brick, t: 'brick' }); for (const [a, b] of [[-3.16, -2.98], [-11.52, -11.36]]) B.box(a, b, .75, 4.55, 0, .045, TR);
    win(B, -6.0, -4.3, 1.75, 3.15); shutters(B, -6.0, -4.3, 1.7, 3.2, 0x7d3f33); win(B, -7.75, -6.95, 2.2, 3.1, .85); drift(B, -8.6, -3.2, .42, 8);
    B.box(-5.6, -4.7, 3.75, 4.1, 0, .05, { c: 0x5b4426, t: 'planks' });
  });
  END(B, () => {
    B.box(-11, -5.5, 0, .75, 0, .035, { c: C.brick, t: 'brick' }); B.box(-5.64, -5.48, .75, 4.6, 0, .045, TR); door(B, -7.3, -6.45, .95, 0xd8c8a4); win(B, -9.6, -8.2, 1.7, 3.05); B.box(-8.75, -8.05, 4.35, 4.95, 0, .06, TR); B.quad([-8.68, 4.42, .07], [-8.12, 4.42, .07], [-8.12, 4.88, .07], [-8.68, 4.88, .07], { pl: 'win', c: 0xffffff, e: .8, ink: .012 }); drift(B, -10.4, -7.6, .4, 5);
  });
  PEND(B, () => { B.box(5.84, 6.0, .5, 4.3, 0, .045, TR); win(B, 6.35, 7.35, 1.9, 3.1, .85); });
}
export function porchSmall(B) {
  LEFT(B, () => { meter(B, 4.87, 1.75, 3.75); B.pipe([[2.2, 3.75, .06], [2.2, 1.3, .06]], .03, TIN, 6); bin(B, .75, .75, .7); B.box(1.12, 1.72, 3.42, 3.5, .02, .14, { c: C.tube, e: 1, ink: .01 }); });
}
export function small(B) {
  porchSmall(B);
  RIGHT(B, () => { drain(B, -3.45, 4.6, .5); meter(B, -8.3, 1.75, 4.55); hungLadder(B, -8.6, 3.5, 2.5); bin(B, -3.75, .6, .42); bin(B, -4.4, .55, .42, 0); for (let i = 0; i < 14; i++) { const l = .1 + (i * 7 % 5) * .05, g = new T.ConeGeometry(.02, l, 4); g.rotateX(Math.PI); g.translate(-3.2 - i * .6, 4.55 - l / 2, .42); B.add(g, { c: 0x9adbcd, e: .75, ink: 0 }); } });
  END(B, () => { drain(B, -5.85, 4.6, .5); ladder(B, -7.85, .35, 3.3, .75); bin(B, -8.75, .6, .4); });
  // the vending machine's far side: a riveted panel with a grille, paint gone in patches, a cable into the snow
  B.push(4.0, .7, -10.1, -1.2, 0, 0, 1.12); B.push(-.66, 0, -.475, -Math.PI / 2); B.path([[-.4, .1, .012], [.4, .1, .012], [.4, 2.2, .012], [-.4, 2.2, .012], [-.4, .1, .012]], .016); for (let i = 0; i < 8; i++) B.box(-.28, .28, .26 + i * .075, .295 + i * .075, 0, .025, { c: 0x3f211b, ink: .008 }); for (const [x, y] of [[-.36, .15], [.36, .15], [-.36, 1.15], [.36, 1.15], [-.36, 2.15], [.36, 2.15]]) B.box(x - .015, x + .015, y - .015, y + .015, 0, .02, { c: 0x2a2620, ink: 0 });
  for (const [x, y, w, h, q] of [[-.2, 1.72, .15, .26, 3], [.22, 1.4, .11, .2, 5], [.26, 2.02, .09, .1, 8], [-.27, 1.2, .07, .13, 11]]) B.poly(Array.from({ length: 11 }, (_, i) => { const t = i / 11 * 6.2832, k = .72 + .5 * Math.abs(Math.sin(i * 2.3 + q)); return [x + Math.cos(t) * w * k, y + Math.sin(t) * h * k, .008]; }), { c: 0x8b8e7e, t: 'metal', ink: .006 });
  B.box(.12, .32, 1.62, 1.86, 0, .07, { c: 0x9d9880, t: 'metal', ink: .012 }); B.cable([.22, 1.62, .05], [.5, -.45, .4], .08, .028, 0, 7); B.seg([-.44, 2.27, .02], [.44, 2.27, .02], .03, RIM); B.pop(); B.pop();
  // the mast on the right house where the cables come in
  B.pipe([[5.7, 4.6, -3.7], [5.7, 6.2, -3.7]], .05, TIN, 6); B.box(5.4, 6.0, 5.95, 6.03, -3.74, -3.66, { c: 0x7a5a3e, t: 'wood' });
}
