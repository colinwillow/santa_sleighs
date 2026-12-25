// Two flats, one staircase, and it is on the outside. All the snow on the roof leans over it (act 'slide').
import * as T from 'three';
import { House, C, TH } from './parts.js';
export function stairhouse(P, opt) {
  const H = new House(P, opt, { number: 18, seed: 11 }), B = H.B, far = H.far, x0 = -2.8, x1 = 2.8, z0 = -2.9, z1 = 1.7, W = x1 - x0, D = z1 - z0, zm = (z0 + z1) / 2, f2 = 3.1, ang = .085, yf = 5.95, yb = yf + Math.tan(ang) * D, sd = D - 2 * TH, m = TH * Math.tan(ang), up = { c: H.o.wall, t: 'siding', turn: 1, off: .3 }, dn = { c: H.o.wall, t: 'planks', off: .1 };
  H.base(x0, x1, z0, z1, .16);
  // with the hallway joined on (flat.js) the walls round it stop him only where they really are; the rest stays deep for the camera
  const hall = H.o.room ? { deep: .18 } : {}, solid = H.o.room ? { deep: .85 } : {};
  const bl = { blinds: .42, curtains: false };
  H.wall('front1', 0, z1, 0, W, .12, f2, [{ kind: 'door', name: H.o.room ? undefined : 'door', hinge: H.o.room ? 'R' : 'L', angle: H.o.room ? 1.56 : 1.5, x: 2.0, y: .14, w: 1.0, h: 2.12, style: 'doorglass' }, { x: .3, y: 1.15, w: .7, h: .7, room: 'attic', look: 'boarded' }], { skin: dn, ...hall });
  H.wall('front2', 0, z1, 0, W, f2, yf, [{ kind: 'door', name: 'upstairs', x: 1.45, y: f2 + .02, w: 1.0, h: 2.12, style: 'doorglass' }, { x: -.35, y: 4.05, w: .85, h: 1.25, room: 'pots', bars: [2, 2], ...bl }], { skin: up, ...solid });
  H.wall('left1', x0, zm, -Math.PI / 2, sd, .12, f2, [{ x: .1, y: .95, w: 1.6, h: 1.3, room: 'gifts' }], { skin: dn, ...solid });
  H.wall('left2', x0, zm, -Math.PI / 2, sd, f2, yf, [{ x: .1, y: 3.95, w: 1.95, h: 1.3, room: 'pots', bars: [2, 2], uv: [0, 0, 1, .67], ...bl }], { skin: up, ...solid, shape: [[-sd / 2, f2], [sd / 2, f2], [sd / 2, yf + m], [-sd / 2, yb - m]] });
  H.wall('right1', x1, zm, Math.PI / 2, sd, .12, f2, [{ x: .9, y: 1.1, w: .9, h: 1.1, room: 'lamp' }], { skin: dn, thin: 1, ...hall });
  H.wall('right2', x1, zm, Math.PI / 2, sd, f2, yf, [{ x: -.6, y: 4.0, w: 1.0, h: 1.2, look: 'peek' }, { x: 1.2, y: 4.4, w: .5, h: .5, room: 'attic', bars: [1, 1] }], { skin: up, ...solid, shape: [[-sd / 2, f2], [sd / 2, f2], [sd / 2, yb - m], [-sd / 2, yf + m]] });
  H.wall('back1', 0, z0, Math.PI, W, .12, f2, [{ x: -1.3, y: 1.0, w: 1.0, h: 1.2, room: 'pots' }], { skin: dn, ...hall }); H.wall('back2', 0, z0, Math.PI, W, f2, yb, [{ x: 1.1, y: 4.05, w: 1.2, h: 1.2, room: 'lamp' }, { x: -1.4, y: 4.05, w: .8, h: 1.1, look: 'dark' }], { skin: up, ...solid });
  for (const x of [x0, x1]) for (const z of [z0, z1]) H.post(x, z, .1, z > 0 ? yf : yb);
  // the board between the floors, with its line of snow
  for (const [a, b, c, d] of [[x0 - .1, x1 + .1, z1 - .02, z1 + .09], [x0 - .1, x1 + .1, z0 - .09, z0 + .02], [x0 - .09, x0 + .02, z0, z1], [x1 - .02, x1 + .09, z0, z1]]) B.box(a, b, f2 - .16, f2 + .02, c, d, { ...H.tr, ink: far ? .02 : .014 });
  if (H.sn > .1 && !far) for (const [a, b] of [[[x0 - .03, f2 + .01, z1], [x0 - .03, f2 + .01, z0]], [[x0, f2 + .01, z1 + .04], [.4, f2 + .01, z1 + .04]], [[x1 + .03, f2 + .01, z0], [x1 + .03, f2 + .01, z1]]]) B.cap(a, b, .14, .08 * H.sn, { step: .5, drip: 1 });
  // roof: one slab, a little lower at the front
  const ov = .6, L = (D + 2 * ov) / Math.cos(ang); H.lean('roof', { o: [0, yf + .16 - Math.tan(ang) * ov + .02, z1 + ov], w: W + 2 * ov, l: L, ang, side: 0, th: .17, snow: H.sn * 1.25 }); P.box(x0 - ov, x1 + ov, yf - .1, yb + .3, z0 - ov, z1 + ov);
  if (!far) { const e = (x, z) => [x, yf + .1 + Math.tan(ang) * (z1 - z), z]; H.icicles(e(x0 - ov, z1 + .4), e(x0 - ov, z0), 4, .35); }
  H.chimney('square', -1.7, -1.6, yf + .1, 7.75); H.antenna(1.6, yf + .3, -.9, 1.6, 1.8, .3, .1);
  // staircase: landing on posts, two cheeks, thirteen steps that you climb one by one
  const lx = .55, n = 13, run = .265, zi = z1 + .1, zo = z1 + 1.3, x3 = 3.0, bx = lx - n * run, wd = { c: 0x9d927a, t: 'planks', ink: far ? .02 : .013 }, ir = { c: 0x4d5148, t: 'metal', ink: .013 };
  B.box(lx, x3, f2 - .2, f2 - .02, z1 + .08, zo, wd); P.box(lx, x3, f2 - .25, f2, z1, zo); if (H.sn > .1) B.cap([lx + .15, f2 - .03, zo - .3], [x3 - .1, f2 - .03, zo - .3], .55, .08 * H.sn, { step: .32, drip: .2 });
  for (const [x, z] of [[x3 - .08, zo - .08], [lx + .1, zo - .08]]) { B.box(x - .07, x + .07, 0, f2 - .2, z - .07, z + .07, { ...H.tr, ink: .014 }); P.box(x - .1, x + .1, 0, f2, z - .1, z + .1); }
  for (const z of far ? [zo - .06] : [zi, zo - .08]) B.prism([[bx - .1, 0], [bx + .28, 0], [lx, f2 - .32], [lx, f2 - .02]], z, z + .07, { ...ir, ink: far ? .02 : .014 });
  for (let i = 0; i < n; i++) { const y = f2 * (i + 1) / (n + 1), x = bx + i * run; P.box(x, x + run, Math.max(0, y - .5), y, zi, zo); if (far && i % 2) continue; const k = !far && i === 8 ? .06 : 0; B.push(x, y, zi + .07, 0, 0, k); B.box(-.03, far ? .3 : run + .02, -.055, 0, 0, zo - zi - .15, { ...wd, t: 'wood', turn: 1 }); if (H.sn > .1 && !far) B.cap([.11, -.01, .04], [.11, -.01, zo - zi - .2], .21, (.05 + .02 * (i % 3)) * H.sn, { step: .4, drip: 1.1 }); B.pop(); }
  const rh = .92, al = { c: 0xa9a68e, t: 'metal', gloss: 1, ink: .011 }; for (const z of far ? [zo - .03] : [zi + .02, zo - .03]) { B.pipe([[bx - .12, .12, z], [bx - .12, .12 + rh, z], [lx, f2 + rh, z], ...(z > zi + .1 ? [[x3 - .06, f2 + rh, z]] : [])], .032, far ? { ...al, hull: 0, ink: 0 } : al, far ? 4 : 6); if (!far) for (const f of [.33, .68]) B.pipe([[bx + (lx - bx) * f, f2 * f, z], [bx + (lx - bx) * f, f2 * f + rh + .04, z]], .02, { ...al, hull: 0 }, 5); }
  P.box(lx, x3, f2, f2 + rh, zo - .08, zo); P.box(x3 - .1, x3, f2, f2 + rh, z1, zo); if (!far) { for (let i = 0; i < 9; i++) { const x = lx + (x3 - lx - .08) * i / 8; B.box(x - .014, x + .014, f2 - .02, f2 + rh, zo - .045, zo - .017, { ...al, ink: 0, c: 0x6d6e60 }); } H.at(x3 - .05, (z1 + zo) / 2, Math.PI / 2, () => { B.pipe([[-.6, f2 + rh, 0], [.6, f2 + rh, 0]], .032, al, 6); for (let i = 0; i < 4; i++) B.box(-.45 + i * .28, -.42 + i * .28, f2, f2 + rh, -.014, .014, { ...al, ink: 0, c: 0x6d6e60 }); }); if (H.sn > .1) B.cap([lx + .1, f2 + rh + .02, zo - .03], [x3 - .05, f2 + rh + .02, zo - .03], .11, .07 * H.sn, { step: .32, drip: .8 }); }
  P.spot('top', [1.45, f2, z1 + .7]); P.spot('bottom', [bx - .4, 0, (zi + zo) / 2]);
  H.at(0, z1, 0, () => { H.glow(B, 1.45, 5.1, 1.3, .95); H.tube(B, 1.45, 5.56, .2, 1.15, 3.0); H.number(B, 2.35, 4.75); H.number(B, 1.15, 1.75, String(H.o.number) + (far ? '' : '5')); H.drain(B, -2.55, 5.85, .3, .45); H.crack(B, -1.3, 5.6, .9); H.crack(B, -1.6, 2.6, .8); H.stain(B, -1.0, f2 - .16, .7, .08); H.stain(B, -2.2, f2 - .16, .5, .06); H.scar(B, -1.7, 4.4, .16); H.scar(B, -.9, 1.5, .2); });
  if (H.lit) P.light([2.0, 2.6, z1 + .6], 1.9, [1.0, .8, .42]);
  H.at(2.0, z1, 0, () => { H.lantern(B, .72, 2.35, .2, .9); H.stairs(B, 0, .14, 1.3, 0, 1, .3); });
  // left side: big fuse box, oil drum, pipes
  H.at(x0, zm, -Math.PI / 2, () => { H.drain(B, 2.05, 5.85, .3, .5); H.meter(B, -1.5, 1.35, 3.0, 1.7); H.pipes(B, [[-1.95, .1, .1], [-1.95, 2.9, .1]], .055); H.crack(B, 1.5, 5.5, .8); H.stain(B, 1.5, f2 - .16, .5, .07); H.stain(B, -.6, f2 - .16, .4, .05); H.scar(B, 1.55, 1.5, .18); });
  if (!far) { const g = new T.LatheGeometry([[0, 0], [.3, 0], [.31, .04], [.3, .08], [.3, .3], [.325, .33], [.3, .36], [.3, .6], [.325, .63], [.3, .66], [.3, .9], [.31, .94], [0, .92]].map(p => new T.Vector2(...p)), 10); g.translate(-3.4, 0, 1.15); B.add(g, { c: 0x9a4b32, t: 'metal', hull: 1, ink: 0 }); if (H.sn > .1) B.lump(-3.4, .86, 1.15, .28, .15 * H.sn, .28, 3, 7); P.round(-3.4, 1.15, .32, 0, .95); }
  // under the stairs: a bench with somebody's half finished toy parts
  if (!far) { B.push(-.15, 0, z1 + .45); const o = { c: C.wood, t: 'wood', ink: .012 }; B.box(-.6, .6, .68, .75, -.25, .25, o); for (const x of [-.52, .45]) for (const z of [-.2, .14]) B.box(x, x + .07, 0, .68, z, z + .06, o); B.box(-.5, .5, .2, .25, -.2, .2, o); B.rbox(-.42, -.1, .25, .5, -.15, .12, .02, { c: 0x6d7a5c, t: 'paint', ink: .011 }); const g = new T.TorusGeometry(.12, .035, 5, 10); g.translate(.25, .4, 0); B.add(g, { c: 0x2a2d26, ink: 0, hull: 1 }); B.box(.1, .34, .75, .96, -.1, .1, { c: 0xa04330, t: 'paint', ink: .011 }); B.pipe([[.22, .96, 0], [.22, 1.1, 0]], .02, { c: 0xb0a080, hull: 0 }, 5); B.pop(); P.box(-.75, .45, 0, .75, z1 + .2, z1 + .7); }
  // a sledge by the upstairs door: the quick way down
  if (!far) { B.push(2.62, f2, z1 + .32, .25, 0, -.13); const o = { c: 0xa04330, t: 'wood', ink: .011 }; for (const s of [-.17, .17]) { B.box(s - .02, s + .02, .02, 1.05, -.03, .06, { ...o, c: 0x6b4a30 }); } for (let i = 0; i < 3; i++) B.box(-.09 + i * .09 - .035, -.09 + i * .09 + .035, .1, 1.0, .06, .085, o); for (const y of [.25, .8]) B.box(-.2, .2, y, y + .06, .03, .06, { ...o, c: 0x6b4a30 }); B.pop(); }
  H.at(x1, zm, Math.PI / 2, () => { H.drain(B, -2.05, 5.85, .3, .5); H.meter(B, -1.2, 1.3, 2.9, 1.1); H.pipes(B, [[0, .1, .1], [0, 2.7, .1], [.4, 2.85, .1], [.4, 5.7, .1]], .05); H.crack(B, 1.7, 5.4, .8); H.scar(B, .3, 1.9, .18); });
  H.at(0, z0, Math.PI, () => { H.meter(B, .4, 1.3, 2.9); H.pipes(B, [[2.3, .1, .1], [2.3, 6.0, .1]], .06); H.crack(B, 0, 5.7, .9); H.scar(B, 1.4, 1.7, .24); });
  H.drift(x0 - .05, x1 + .05, z0 - .05, z1 + 1.2, [[1.3, 2.7, 2.6, 4], [-4, -2.6, 2.4, 3.4], [-3.8, -2.7, .7, 1.7]]);
  H.bent = { sag: .2, lean: [.03, 0], ridge: { x0, x1, z0, z1, ye: 5, yp: 6, flat: 1 } };
  return H.done();
}
