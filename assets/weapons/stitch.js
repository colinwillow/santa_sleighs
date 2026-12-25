// THE SEWING MACHINE: the quick hand gun. An old black machine from the workshop, gold scrolls on its side, turned into a pistol: the hand wheel at the back looks at him and spins, the needle bar on top hammers up and down, a reel of red thread turns with it. It shoots coat buttons.
// `fire`: one stitch: the needle goes down and up once, the wheel gets a push.
import { C, pl, rod, post, ring, ball, lathe, bolts, at, over, hump, once } from './bits.js';
const X = Math.PI / 2, ink = .005, black = { c: 0x4a5247, t: 'metal', e: .08 }, steel = { c: 0xb9b6a2, t: 'metal' }, brass = { c: 0xc9963f, t: 'metal' }, side = { shape: g => g.rotateY(X) }, zy = q => q.map(([z, y]) => [-z, y]);
const AY = .315;
export function stitch(P) {
  const B = P.part('body', { mat: 'metal', hp: 40 });
  // the handle: the turned leg of a sewing table
  const G = [[-.115, .24], [-.135, .17], [-.165, .10], [-.195, .035], [-.175, .0], [-.105, .0], [-.075, .035], [-.06, .1], [-.04, .17], [-.03, .24]];
  B.prism(zy(G), -.034, .034, { c: 0x9a4a34, t: 'wood', ink, bev: .012, ...side }); B.box(-.04, .04, -.014, .014, -.186, -.1, { ...brass, ink: .004 });
  for (const y of [.075, .105, .135]) B.box(-.038, .038, y, y + .013, -.168 + (y - .075) * .42, -.066 + (y - .075) * .4, { c: 0xe0d0aa, t: 'cloth', ink: 0 });
  // the machine's own swan-necked body: thick at the back, a waist, a square head in front
  const M = [[-.13, .225], [.045, .215], [.095, .235], [.12, .27], [.155, .27], [.165, .18], [.262, .18], [.27, .20], [.27, .385], [.255, .40], [.16, .40], [.13, .385], [-.10, .385], [-.13, .365]];
  B.prism(zy(M), -.058, .058, { ...black, ink, bev: .014, ...side });
  // gold on both sides, a gold line round the head
  for (const s of [-1, 1]) { const x = s * .0595, q = [[x, .272, s > 0 ? .10 : -.10], [x, .272, s > 0 ? -.10 : .10], [x, .368, s > 0 ? -.10 : .10], [x, .368, s > 0 ? .10 : -.10]]; B.quad(...q, pl('scroll', { e: .25 })); const f = [[x, .215, s > 0 ? .25 : .178], [x, .215, s > 0 ? .178 : .25], [x, .287, s > 0 ? .178 : .25], [x, .287, s > 0 ? .25 : .178]]; B.quad(...f, pl('flake', { e: .25 })); bolts(B, [[s * .06, .375, .215], [s * .06, .25, -.115], [s * .06, .24, .06]], .011, brass); }
  // the base plate under the front, a remnant of the table, and the guard
  B.box(-.05, .05, .166, .184, .15, .275, { ...steel, ink: .004 }); B.pipe([[0, .222, .05], [0, .15, .052], [0, .118, .02], [0, .125, -.055]], .0105, steel, 6); const Tr = P.part('trigger', { at: [0, .218, -.008], parent: 'body', mat: 'metal', hp: 5 }); Tr.box(-.011, .011, -.072, 0, -.01, .012, { ...brass, ink: .003 });
  // the muzzle: a fat brass thimble without a tip, its rim and its dimples
  { B.push(0, AY, 0, 0, X); lathe(B, [[.05, .262], [.052, .285], [.058, .29], [.058, .302], [.05, .306], [.046, .365], [.052, .37], [.052, .382], [.038, .384], [.036, .30], [0, .299]], { ...brass, gloss: 1 }, 16); B.pop(); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const a = (i + r * .5) / 9 * 6.2832; ball(B, Math.cos(a) * .0485, AY + Math.sin(a) * .0485, .325 + r * .02, .0055, { c: 0x5b4018, hull: 0 }, 5, 3); } }
  rod(B, 0, AY, .30, .383, .0365, { c: 0x14150f, ink: 0, hull: 0 }, 14);
  // needle bar: a steel rod through the head with a knob on top, a foot below
  post(B, 0, .215, .395, .425, .022, brass, 10); const N = P.part('needle', { at: [0, .0, .215], parent: 'body', mat: 'metal', hp: 8 }); post(N, 0, 0, .13, .50, .0105, { ...steel, gloss: 1 }, 8); ball(N, 0, .505, 0, .023, { c: 0xc8503a }, 9, 6); post(N, 0, 0, .455, .47, .018, brass, 8); post(N, 0, 0, .10, .13, .004, steel, 5);
  // the arm that pulls the thread, beside the head
  const L = P.part('lever', { at: [.062, .33, .235], parent: 'body', mat: 'metal', hp: 3 }); L.box(0, .009, -.009, .009, -.03, .062, { ...brass, ink: .003 }); ball(L, .006, 0, .062, .012, brass, 6, 4);
  // the reel of thread on its pin
  post(B, 0, .055, .38, .50, .006, steel, 6); const R = P.part('reel', { at: [0, .392, .055], parent: 'body', mat: 'cloth', hp: 5 }); post(R, 0, 0, 0, .012, .036, { c: 0xb87a48, t: 'wood' }, 12); post(R, 0, 0, .076, .088, .036, { c: 0xb87a48, t: 'wood' }, 12); post(R, 0, 0, .012, .076, .031, { c: 0xd8543e, t: 'cloth', e: .1 }, 12, .029); for (const [y, a] of [[.026, .3], [.041, 1.4], [.057, 2.6]]) { R.push(0, y, 0, a, X); ring(R, 0, 0, 0, .0315, .0022, { c: 0x8c2f22, t: 'cloth', hull: 0 }, 12, 3); R.pop(); }
  B.pipe([[.028, .435, .06], [.05, .40, .14], [.067, .345, .27]], .0055, { c: 0xe8604a, t: 'cloth', hull: 0, e: .15 }, 4);
  // the hand wheel, towards him: rim, five spokes, a wooden knob
  rod(B, 0, AY, -.158, -.125, .026, brass, 10); const W = P.part('wheel', { at: [0, AY, -.165], parent: 'body', mat: 'metal', hp: 10 }); ring(W, 0, 0, 0, .092, .0165, { ...brass, c: 0xdcae4e, gloss: 1, e: .1 }, 22, 6); for (let i = 0; i < 5; i++) { W.push(0, 0, 0, 0, 0, i / 5 * 6.2832); W.box(-.009, .009, .012, .082, -.007, .007, { c: 0xc8503a, t: 'metal', e: .06, ink: .003 }); W.pop(); } ball(W, 0, 0, -.004, .025, { ...brass, gloss: 1 }, 10, 6); rod(W, .062, .02, -.052, -.006, .013, { c: 0xe0d0aa, t: 'wood' }, 8, .016);
  P.box(-.1, .1, 0, .53, -.22, .39); P.spot('grip', [0, .11, -.118]); P.spot('second', [0, .24, .1]); P.spot('muzzle', [0, AY, .395]); P.spot('strapA', [0, .3, .1]); P.spot('strapB', [0, .3, -.1]);
  let v = 0, a = 0, k0 = 0;
  return { acts: {
    stow: { time: .3, move(k, p) { const e = over(1 - k, 1.7); p.body.scale.setScalar(.5 + .5 * e); } }, fire: { time: .12, move() {} }, reload: { time: .7, move() {} } },
    step(dt, t, p, st) { const f = st.fire.k; if (f > 0 && (k0 === 0 || f < k0)) v = Math.min(34, v + 20); k0 = f; once(st, 'fire', 'reload'); v *= Math.exp(-2.6 * dt); if (v < .05) v = 0; a += v * dt; const d = f > 0 ? hump(f, 0, .22, .4, 1) : 0;
      p.wheel.rotation.z = -a; p.reel.rotation.y = a * .7; p.needle.position.y = .035 - .085 * d; p.lever.rotation.x = .55 - 1.3 * d; p.trigger.rotation.x = .5 * hump(f, 0, .1, .5, .9); } };
}
