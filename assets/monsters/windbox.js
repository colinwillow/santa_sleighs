// The music box on the counter of the toy shop. Its front is the bolted door behind the counter, small: the same boards, the same three bolts. Winding it up draws them, there and here at once (toyshop.js).
// The state is A.box = { w: 0..1 how far it is wound up, open: 0..1, turn: how far the crank has gone }. toyshop.js sets it.
import { gear, ball, deer } from '../houses/tin.js';
const w = (c, o) => ({ c, t: 'wood', ink: .006, ...o }), p = (c, o) => ({ c, t: 'paint', ink: .005, ...o }), m = (c, o) => ({ c, t: 'metal', ink: .005, ...o });
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const W = .15, TOP = .42;
export function windbox(P) {
  const st = { w: 0, open: 0, turn: 0, t: 0 }, B = P.part('box', { mat: 'wood', hp: 60 }), D = .11, red = 0x8a3b2b, must = 0xb38d48;
  // the case like a little house front: base, sides, back, a roof with a brass ball. The front is open, dark behind
  B.box(-W - .03, W + .03, 0, .035, -D - .02, D + .03, w(0x553a24)); B.box(-W, -W + .035, .035, TOP, -D, D, p(red)); B.box(W - .035, W, .035, TOP, -D, D, p(red)); B.box(-W, W, .035, TOP, -D, -D + .02, p(red)); B.box(-W, W, TOP - .035, TOP, -D, D, p(red)); B.quad([-W, .035, -.035], [W, .035, -.035], [W, TOP, -.035], [-W, TOP, -.035], { c: 0x0d110f, e: 1, ink: 0 });
  // the roof is the lid: it hangs at the back and lifts when the door is open; red velvet and a mirror under it
  B.quad([-W + .01, TOP + .002, D - .01], [W - .01, TOP + .002, D - .01], [W - .01, TOP + .002, -D + .01], [-W + .01, TOP + .002, -D + .01], { c: 0x7a2a26, t: 'cloth', ink: 0 });
  const Z = D + .02, R = P.part('lid', { at: [0, TOP + .004, -Z], mat: 'wood' }); R.prism([[-W - .03, 0], [W + .03, 0], [0, .13]], 0, Z + D + .03, p(0x3f625b, { ink: .008 })); R.quad([-W, -.002, .03], [W, -.002, .03], [W, -.002, Z + D], [-W, -.002, Z + D], { c: 0x9fc0b4, e: 1, ink: .004 }); ball(R, 0, .146, Z, .028, m(must, { gloss: 1 })); R.path([[-W + .02, .016, Z + D + .032], [0, .096, Z + D + .032], [W - .02, .016, Z + D + .032]], .008, 0xd6c8a0, 0);
  // the comb and the drum show in the gable: this makes music
  gear(P.part('drum', { at: [0, .041, Z + D + .036], parent: 'lid', mat: 'metal' }), 9, .008, .012, m(must, { ink: .004 }), 0);
  // the door, hinge on the right as over there, three bolts on it
  const w2 = W - .035, L = P.part('leaf', { at: [w2, .035, D - .015], mat: 'wood' }); for (let i = 0; i < 4; i++) L.box(-w2 * 2 + i * w2 / 2 + .001, -w2 * 2 + (i + 1) * w2 / 2 - .001, .003, TOP - .075, -.008, .008, w([0x4f6a62, 0x466058, 0x557068, 0x4a645c][i], { t: 'planks', ink: .004 })); for (const y of [.06, .28]) L.box(-w2 * 2 + .01, -.01, y - .012, y + .012, .008, .016, w(0x3d544d, { ink: .003 }));
  [.11, .2, .3].forEach((y, i) => { B.box(-W - .008, -W + .035, y + .022, y + .048, D - .01, D + .016, m(0x3a3f38)); const K = P.part('b' + i, { at: [-w2 * 2, y, .022], parent: 'leaf', mat: 'metal' }); K.pipe([[-.028, 0, 0], [.075, 0, 0]], .0085, m(0xc9c6a8, { hull: 0, e: .35 }), 5); K.pipe([[.05, 0, 0], [.05, -.018, .014]], .007, m(0xc9c6a8, { hull: 0, e: .35 }), 4); });
  // who comes out and goes round: a reindeer of tin on its plate
  deer(P.part('man', { at: [0, .037, -.03], mat: 'metal' }));
  // the crank on the right side: long, brass, a red knob. That is where a hand goes
  const C = P.part('crank', { at: [W + .012, .2, 0], mat: 'metal' }); C.pipe([[-.02, 0, 0], [.05, 0, 0], [.05, .115, 0], [.115, .115, 0]], .013, m(must, { gloss: 1 }), 6); ball(C, .125, .115, 0, .034, p(0xc04436, { gloss: 1 }), 1, 1, 1, 1);
  return { step(dt, t, q) { st.t += dt; const o = st.open; [0, 1, 2].forEach(i => { q['b' + i].position.x = -w2 * 2 + .055 * sm(i / 3 + .12, i / 3 + .32, Math.max(st.w, o)); }); q.leaf.rotation.y = 1.9 * sm(0, .5, o); q.crank.rotation.x = st.turn; q.drum.rotation.z = -st.t * (st.w > .02 || o > 0 ? 1.4 : 0); q.lid.rotation.x = -1.05 * sm(.3, .75, o); q.man.position.z = -.03 + .24 * sm(.4, .85, o); st.spin = o > .85 ? (st.spin || 0) + dt * 1.6 : 0; q.man.rotation.y = -st.spin; }, ready(A) { A.box = st; } };
}
