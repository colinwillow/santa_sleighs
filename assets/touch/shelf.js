// A pantry shelf: three columns, four heights, near the edge and at the back. Bottle, tin, cookie on its plate, present, and a box for both hands. He takes a thing out, looks at it, keeps it until he puts it back.
import { T, K as C, cyl, lathe, ball, torus, rod, disc, milk, cookie } from '../home/lib.js';
import { THINGS } from './data.js';
import { toucher } from './reach.js';
import { use } from '../use.js';
const WD = 0x6f4a2c, TEAL = 0x5d8279, TEALD = 0x3f5f59, CREAM = 0xd9cda4, RED = 0xb8392c, wood = (c = WD, o) => ({ c, t: 'wood', ink: .008, ...o });
export const W = 1.20, D = .42, BOARD = [.10, .78, 1.20, 1.66], TOP = 2.16;
// column -1 0 1 (his left, middle, right as he stands before it are 1, 0, -1), board, how far behind the front edge its middle lies, what
export const PLACES = [[-1, 0, .22, 'tin'], [0, 0, .30, 'box'], [1, 0, .20, 'present'], [-1, 1, .28, 'bottle'], [0, 1, .10, 'cookie'], [1, 1, .16, 'box'], [-1, 2, .15, 'present'], [0, 2, .29, 'tin'], [1, 2, .10, 'bottle'], [-1, 3, .10, 'cookie'], [0, 3, .11, 'bottle'], [1, 3, .27, 'tin']];
const make = { bottle: B => milk(B, 0, 0, 0, 1, .85),
  tin: B => { cyl(B, 0, 0, 0, .056, .20, { c: RED, t: 'metal', ink: .005, seg: 14 }); for (const y of [.004, .194]) torus(B, 0, y, 0, .056, .005, { c: 0xb9b6a2, t: 'metal', rx: Math.PI / 2 }, 14); cyl(B, 0, .050, 0, .0572, .100, { c: CREAM, ink: 0, seg: 14, open: 1, hull: 0 }); for (const s of [-.3, .3, 1.2, -1.2]) { B.push(Math.sin(s) * .0578, .10, Math.cos(s) * .0578, s); B.poly([[-.011, -.012, 0], [.011, -.012, 0], [0, .017, 0]], { c: 0x3f6b50, ink: 0 }); B.pop(); } },
  present: B => { const a = .078, h = .160; B.box(-a, a, 0, h, -a, a, { c: 0x4c7a6e, t: 'cloth', ink: .008 }); for (const [x, z] of [[1, 0], [0, 1]]) { const p = x ? [-.013, .013, -a - .002, a + .002] : [-a - .002, a + .002, -.013, .013]; B.box(p[0], p[1], .001, h + .002, p[2], p[3], { c: 0xc9402f, t: 'cloth', ink: .004 }); } for (const s of [-1, 1]) { B.push(s * .024, h + .012, 0, 0, 0, s * -.45); torus(B, 0, 0, 0, .019, .007, { c: 0xc9402f, t: 'cloth', sc: 1 }, 9); B.pop(); } ball(B, 0, h + .008, 0, .011, { c: 0xb13325, t: 'cloth' }, 7); },
  cookie: B => cookie(B, 0, 0, 0, .066, .4),
  box: B => { const [w, h, d] = [.168, .185, .118], o = { c: 0xb08a5a, t: 'paint', ink: .009 }; B.box(-w, w, 0, h, -d, d, o); B.box(-w - .001, w + .001, h - .002, h + .003, -.022, .022, { c: 0xd8c69a, ink: .004 }); for (const s of [-1, 1]) B.box(-.022, .022, h - .05, h + .001, s * d - .002, s * d + .002, { c: 0xd8c69a, ink: .003 }); B.push(-.08, .07, d + .003); for (const s of [0, .035]) { B.poly([[s - .012, 0, 0], [s - .012, .03, 0], [s - .02, .03, 0], [s, .052, 0], [s + .02, .03, 0], [s + .012, .03, 0], [s + .012, 0, 0]].reverse(), { c: 0x5a3a24, ink: 0 }); } B.pop(); } };
export function shelf(P) {
  const B = P.part('case', { mat: 'wood' }), F = 0, bk = -D;
  for (const s of [-1, 1]) { B.box(s * W, s * (W + .05), 0, TOP, bk, F, wood(TEAL, { t: 'paint' })); B.box(s * (W - .012), s * (W + .062), 0, .09, bk - .01, F - .03, wood(TEALD, { t: 'paint' })); }
  // the back: planks, some lighter, a knot here and there
  for (let i = 0; i < 10; i++) { const w = 2 * W / 10, x = -W + i * w; B.box(x + .003, x + w - .003, .05, TOP - .02, bk - .02, bk, wood([0x7b5535, 0x6b4529, 0x74502f][i * 7 % 3], { ink: .005 })); }
  // boards; the lowest stands back, his boots go under its edge
  BOARD.forEach((y, i) => { const z = i ? F : F - .10; B.box(-W, W, y - .034, y, bk, z, wood(0x8a6038)); if (i) { for (let k = 0; k < 24; k++) { const w = 2 * W / 24, x = -W + k * w; B.poly([[x, y - .002, z + .004], [x, y - .038, z + .004], [x + w * .25, y - .058, z + .004], [x + w * .75, y - .058, z + .004], [x + w, y - .038, z + .004], [x + w, y - .002, z + .004]], { c: CREAM, t: 'cloth', ink: .0035 }); cyl(B, x + w / 2, y - .034, z + .0045, .008, .001, { c: RED, rx: Math.PI / 2, seg: 6, ink: 0, hull: 0 }); } } });
  for (const x of [-W / 3, W / 3]) for (const y of BOARD.slice(1)) rod(B, [[x, y - .034, bk + .02], [x, y - .15, bk + .02], [x, y - .034, F - .12]], .010, { c: 0x4a4f48, t: 'metal', seg: 5 });
  // the crown, with a star cut into it and a few fir twigs
  B.box(-W - .09, W + .09, TOP - .02, TOP + .04, bk - .03, F + .05, wood(TEALD, { t: 'paint' })); B.prism([[-W * .7, TOP + .04], [W * .7, TOP + .04], [W * .52, TOP + .15], [.16, TOP + .24], [-.16, TOP + .24], [-W * .52, TOP + .15]], F - .06, F - .02, wood(TEAL, { t: 'paint', ink: .010 })); { const st = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .034 : .08; st.push([Math.cos(a) * r, TOP + .135 + Math.sin(a) * r, F - .016]); } B.poly(st, { c: 0xd8a63c, ink: .006 }); for (let i = 0; i < 10; i += 2) B.poly([st[i], st[(i + 1) % 10], [0, TOP + .135, F - .016], st[(i + 9) % 10]], { c: i % 4 ? 0xe4b64a : 0xc8932c, ink: 0 }); }
  // the plates the cookies lie on: small ones, a cookie reaches over the edge towards him
  PLACES.forEach(([c, b, d, k]) => { if (k !== 'cookie') return; B.push(c * .8, BOARD[b], F - d - .026); lathe(B, [[0, .002], [.040, .002], [.058, .011], [.060, .013], [.056, .013], [.038, .006], [0, .006]], { c: 0xe2dcc4, gloss: 1 }, 16); B.pop(); });
  P.box(-W - .05, W + .05, 0, TOP, bk - .02, F - .24, null, 'shelf');
  PLACES.forEach(([c, b, d, k], i) => make[k](P.part('t' + i, { at: [c * .8, BOARD[b] + (k === 'cookie' ? .012 : 0), F - d], mat: k === 'bottle' ? 'glass' : 'cloth' })));
  P.spot('front', [0, 0, 1.6], Math.PI);
  let TH = null, near = null; const v = new T.Vector3(), d = new T.Vector3();
  return { async ready(A) { const n = [...Array(PLACES.length).keys()]; A.things = n.map(i => ({ g: A.parts['t' + i], kind: PLACES[i][3], T: THINGS[PLACES[i][3]], depth: PLACES[i][2] }));
    const wait = setInterval(async () => { const H = window.CORNER?.H; if (!H || !A.root.parent) return; clearInterval(wait); A.root.updateMatrixWorld(true); TH = await toucher(H); A.TH = TH; for (const t of A.things) { t.home = t.g.matrixWorld.clone(); t.face = new T.Vector3(0, 0, 1).transformDirection(A.root.matrixWorld); t.say = (i, vol, r) => A.say(t.T.sound[i], vol, r); }
      // the one he looks at: nearest to the middle of the picture, sideways also nearest to him
      const look = () => { const c = window.CORNER.cam, P = H.P; let b = null, bd = 9; for (const t of A.things) { if (t.held) continue; v.setFromMatrixPosition(t.home); const side = Math.abs((v.x - P.pos.x) * t.face.z - (v.z - P.pos.z) * t.face.x); v.y += .08; d.copy(v).project(c); if (d.z > 1) continue; const e = Math.hypot(d.x * c.aspect, (d.y - .12)) + side * .5 - (t === near ? .10 : 0); if (e < bd) { bd = e; b = t; } } return near = b; };
      use({ of: A, r: 1.7, up: 9, icon: 'hand', at: () => { const t = TH.held || look(); return t && v.setFromMatrixPosition(t.home); }, when: () => !TH.busy && (!TH.held || A.things.includes(TH.held)), edge: () => TH.held ? null : near?.g, go: () => TH.held ? TH.put() : near && TH.take(near) }); }, 100); } };
}
