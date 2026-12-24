// The child's bedroom, upstairs under the roof. Same axes and names as the living room (room.js): the door is in wall_front (+z), walls, slope and ceiling are parts of their own and make way for the camera (A.see).
import { K, T, A, INK, frame, pic, patch, swing, ball, cyl, shape, arc } from './lib.js';
import { papered } from './things.js';
import { wall, casing, TR } from './room.js';
import { indoors, makeWay } from './light.js';
export const ROOM = { x0: -1.85, x1: 1.85, z0: -1.8, z1: 1.75, h: 2.45, low: 1.2, in: 1.05 };
export function bedroom(P, opt = {}) {
  const { x0, x1, z0, z1, h, low } = ROOM, xs = x0 + ROOM.in, H = Math.PI / 2, part = (n, o = {}) => P.part(n, { mat: 'wood', hp: 200, ...o }), pl = { pl: 'stars', m: .95 }, tilt = Math.atan2(ROOM.in, h - low), L = Math.hypot(ROOM.in, h - low);
  const F = part('floor'); F.box(x0 - .1, x1 + .1, -.1, 0, z0 - .1, z1 + .1, { c: 0x7a6048, t: 'planks', ink: 0 }); for (const [x, z, w] of [[-.4, .9, .8], [.7, -.6, .6], [.2, 1.3, .7]]) F.box(x, x + w, 0, .008, z, z + .17, { c: 0x8a6c4e, t: 'wood', ink: .008 });
  // under the slope the end walls are cut in steps, the slope hides them
  const under = (B, s) => { const n = 10; for (let i = 0; i < n; i++) { const a = i / n * ROOM.in, b = a + ROOM.in / n, y = low + (h - low) * (i + .5) / n, p = s > 0 ? [x0 + a, x0 + b] : [-x0 - b, -x0 - a]; B.box(p[0], p[1], 0, y, -.12, -.004, { c: 0x7d7a66, t: 'siding', ink: 0 }); papered(B, p[0], p[1], 0, y, 0, 'stars', .95); } B.push(s * x0, low, 0, 0, 0, -s * tilt); B.box(-.09, .09, -.05, L + .05, -.13, .03, { ...TR, c: 0x6b4a32, t: 'wood', ink: .01 }); B.pop(); const e = s > 0 ? [x0, xs] : [-xs, -x0]; B.box(e[0], e[1], 0, .14, 0, .022, { ...TR, ink: .009 }); };
  const WB = part('wall_back', { at: [0, 0, z0] }), win = [-.45, .75, .95, 1.95]; wall(WB, xs, x1, h, [win], pl); under(WB, 1); pic(WB, 'crack', 1.0, 1.5, 1.7, 2.25, .004, { cut: 1, ink: 0 });
  const dr = [.45, 1.35], WF = part('wall_front', { at: [0, 0, z1], rot: [0, Math.PI, 0] }); wall(WF, -x1, -xs, h, [[-dr[1], -dr[0], 0, 2.05]], pl); under(WF, -1); casing(WF, -dr[1], -dr[0], 2.05);
  const WL = part('wall_left', { at: [x0, 0, 0], rot: [0, H, 0] }); wall(WL, -z1, -z0, low, [], { ...pl, bare: 1 });
  const S = part('slope', { at: [x0, low, 0], rot: [0, H, 0] }); S.push(0, 0, 0, 0, tilt); S.box(-z1 - .1, -z0 + .1, -.05, L + .05, -.16, -.004, { c: 0x5c6a62, t: 'planks', ink: 0 }); papered(S, -z1, -z0, 0, L, 0, 'stars', .95); for (const x of [-.95, .55]) S.box(x - .05, x + .05, 0, L, 0, .05, { ...TR, c: 0x6b4a32, t: 'wood', ink: .01 }); pic(S, 'draw', -.4, -.08, .35, .78, .006, { ink: .007 }); pic(S, 'mag1', .05, .3, .5, .82, .006, { ink: .007 }); pic(S, 'ph1', .08, .26, .2, .38, .006, { ink: .007 }); for (const [x, y] of [[-.24, .77], [.17, .81]]) ball(S, x, y, .01, .012, { c: K.red, hull: 0 }, 5); S.pop();
  const WR = part('wall_right', { at: [x1, 0, 0], rot: [0, -H, 0] }); wall(WR, z0, z1, h, [], pl); patch(WR, 1.2, .5, .003, .5, .6, 8, { c: 0x4f625c, t: 'none' });
  // height marks, and the last one near the ceiling, as downstairs
  const C = part('ceiling', { at: [0, h, 0] }); C.box(xs - .03, x1 + .1, 0, .1, z0 - .1, z1 + .1, { c: 0x5c7a70, t: 'paint', ink: 0 }); for (let i = 1; i < 4; i++) C.seg([xs, -.001, z0 + i * .9], [x1, -.001, z0 + i * .9], .009); C.seg([xs, -.002, z0], [xs, -.002, z1], .016);
  // the door stands ajar; light from the landing
  const D = part('door', { at: [dr[1], 0, z1], mat: 'wood', hp: 30 }), dw = dr[1] - dr[0], dc = { c: 0x5f7d72, t: 'paint' }; D.box(-dw + .01, -.01, .025, 2.04, -.03, .015, { ...dc, ink: .012 }); for (const z of [-1, 1]) { for (const [c, d] of [[.2, .9], [1.05, 1.85]]) frame(D, [[-dw + .12, c], [-.12, c], [-.12, d], [-dw + .12, d]], [[-dw + .15, c + .03], [-.15, c + .03], [-.15, d - .03], [-dw + .15, d - .03]], z > 0 ? .013 : -.038, z > 0 ? .025 : -.026, { ...dc, ink: .008 }); ball(D, -dw + .08, 1.0, z * .07 - .007, .032, { c: K.brass, gloss: 1 }, 8); }
  const G = part('landing', { at: [0, 0, z1 + .02] }); G.quad([dr[1], 0, .5], [dr[0], 0, .5], [dr[0], 2.05, .5], [dr[1], 2.05, .5], { c: 0xc98f4a, e: .75, ink: 0 }); G.quad([dr[0], 0, .5], [dr[1], 0, .5], [dr[1], 0, .0], [dr[0], 0, 0], { c: 0xa8703a, e: .6, ink: 0 });
  const put = (n, id, x, z, ry = 0, o = {}) => P.put(n, 'home/' + id, { at: [x, o.y || 0, z], rot: [0, ry, 0], ...o });
  put('stool', 'stool', -.62, z0 + .3, .1); put('moon', 'night_light', -.62, z0 + .3, .35, { y: .5, opt: { reach: 1.5, glow: [1.15, .86, .46] } }); put('bed', 'child_bed', x0 + .6, -.72, 0); put('chest', 'toy_chest', .38, z0 + .34, -.05); put('closet', 'closet', x1 - .38, -.75, -H + .1);
  P.put('window', 'home/window', { at: [.15, .95, 0], parent: 'wall_back', opt: { w: 1.2, h: 1.0 } }); P.put('curtains', 'home/curtains', { at: [.15, .72, .1], parent: 'wall_back', opt: { w: 1.1, h: 1.42 } }); put('rug', 'rug_round', .3, .35); P.put('mobile', 'home/paper_stars', { at: [.25, 0, .3], parent: 'ceiling', opt: { l: .22 } });
  put('chair', 'chair', -.35, 1.35, 2.6, { s: .8, opt: { c: 0x9c4a34 } }); put('books', 'books', -.2, -.55, .5, { still: true, opt: { n: 4 } }); put('train', 'train_engine', .75, .1, -.7);
  // one slipper: the other one is on its way downstairs
  const Q = part('slipper', { at: [-.5, 0, .0], rot: [0, .5, 0], mat: 'cloth' }); Q.add(new T.SphereGeometry(.05, 8, 5).scale(1, .55, 2.3).translate(0, .02, 0), { c: K.red, t: 'cloth', hull: 1, ink: 0 }); Q.poly(arc(0, 0, .034, 0, 6.2832, 7).slice(0, 7).map(q => [q[0], .05 - Math.max(0, q[1]) * .25, -.045 - q[1] * 1.3]), { c: 0x2a2018, ink: 0 });
  P.light([.15, 1.1, z0 + .5], 1.3, [.3, .5, .55]);
  const hit = (a, b, c, d, y1, p, y0 = 0) => P.box(a, b, y0, y1, c, d, p); hit(x0 - .1, x0, z0, z1, h); hit(x0, x0 + .5, z0, z1, h, undefined, 1.75); hit(x1, x1 + .1, z0, z1, h); hit(x0, x1, z0 - .1, z0, h); hit(x0, dr[0], z1, z1 + .12, h); hit(dr[1], x1, z1, z1 + .12, h); P.box(xs, x1, h, h + .1, z0, z1, undefined, 'roof');
  P.spot('enter', [.9, 0, 1.3], [0, Math.PI, 0]); P.spot('kid', [.1, 0, .5], [0, .4, 0]); let relight;
  return { step() { relight?.(); }, ready(A) {
    const st = A.state; relight = indoors(A, { cells: [{ x0, x1, y1: h, z0, z1 }], ambient: [.32, .43, .43], max: .5, split: ['floor', 'wall_back', 'wall_front', 'wall_left', 'wall_right', 'slope', 'ceiling'],
      lights: [{ at: [-.62, .72, z0 + .5], color: [2.0, 1.4, .66], reach: 1.3, on: () => st['moon.light'].k > .5 ? 0 : 1 }, { at: [.15, 1.5, z0 + .6], color: [.4, .72, .82], reach: 1.1 }, { at: [.6, .5, z1 - .25], color: [1.3, .85, .42], reach: .75 }] });
    const kd = A.kids, G = (...n) => n.map(k => A.parts[k] || kd[k].root); A.walls = [{ n: [0, 1], d: z1, g: G('wall_front', 'door', 'landing') }, { n: [0, -1], d: -z0, g: G('wall_back') }, { n: [-1, 0], d: -x0 - .3, g: G('wall_left', 'slope') }, { n: [1, 0], d: x1, g: G('wall_right', 'closet') }, { up: h - .1, g: G('ceiling') }]; makeWay(A, [[x0, x1, z0, z1, h]]); if (opt.open) for (const n of ['wall_front', 'ceiling', 'door', 'landing']) A.parts[n].visible = false;
  }, acts: { door: { time: 1.1, move(k, p) { p.door.rotation.y = .28 + 1.4 * swing(k); } } } };
}
