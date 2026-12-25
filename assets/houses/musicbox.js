// The music box on the counter of the toy repair shop. Every tap is one turn of its key, and one bolt of the back door goes back with it (clock.drawn), the others twitch (clock.tug). After TURNS the lid opens,
// a tin reindeer goes round on its plate, the tune runs down slower and slower, and with the last note clock.sung goes up by one: whoever has to do with it does his part (repairs.js opens the bolted door).
// The tune is a recorded one (audio/CREDITS.txt, hm_music_loop). Its own axes: looks to +z, the key sticks out on the right.
import * as T from 'three';
import { addSounds, say, hum } from '../sound.js';
import { ball, disc, rod, key } from './tin.js';
import { smooth } from './bend.js';
export const TURNS = 4, LONG = 13;
const C = { red: 0x8a3b2b, dark: 0x5f281e, teal: 0x3f7a70, brass: 0xc79a45, wood: 0x7a5636, tin: 0xb98a55, tinD: 0x7c5432, cream: 0xe6d6a6 };
const p = (c, o) => ({ c, t: 'paint', ink: .005, ...o }), m = (c, o) => ({ c, t: 'metal', ink: .004, ...o });
export function musicbox(P, o = {}) {
  addSounds('musicbox', { one: { mb_turn: 'st_ratchet', mb_lid: 'fi_keys_1' }, loop: { mb_tune: ['hm_music_loop', 34] } });
  const ck = o.clock || {}, W = .15, D = .11, H = .13, B = P.part('box', { mat: 'wood', hp: 4 });
  // the box: feet, painted sides with a brass rail, red velvet inside
  for (const x of [-1, 1]) for (const z of [-1, 1]) ball(B, x * (W - .02), .012, z * (D - .02), .016, m(C.brass, { ink: 0 }), 1, .8, 1, 0);
  B.box(-W, W, .02, H, -D, D, p(C.red, { ink: .008 })); B.box(-W - .008, W + .008, .02, .036, -D - .008, D + .008, m(C.brass)); B.box(-W - .006, W + .006, H - .012, H, -D - .006, D + .006, m(C.brass));
  B.quad([-W + .014, H + .002, D - .014], [W - .014, H + .002, D - .014], [W - .014, H + .002, -D + .014], [-W + .014, H + .002, -D + .014], { c: 0x4a1c1c, t: 'cloth', ink: 0 });
  // on the front a small painted night: a hill, a fir, three stars
  B.quad([-.1, .045, D + .002], [.1, .045, D + .002], [.1, .11, D + .002], [-.1, .11, D + .002], p(C.teal, { ink: .004 })); B.poly([[-.1, .045, D + .004], [.1, .045, D + .004], [.1, .062, D + .004], [.03, .074, D + .004], [-.04, .06, D + .004], [-.1, .068, D + .004]], p(C.cream, { ink: 0 })); B.poly([[-.075, .064, D + .006], [-.035, .064, D + .006], [-.055, .104, D + .006]], p(0x244a40, { ink: 0 })); for (const [x, y] of [[.0, .095], [.045, .088], [.08, .1]]) disc(B, x, y, D + .006, .006, { c: 0xffe39a, e: 1, ink: 0 });
  // the lid, hinged at the back, a mirror inside
  const L = P.part('lid', { at: [0, H, -D], mat: 'wood', hp: 2 }); L.box(-W, W, 0, .03, 0, D * 2, p(C.red, { ink: .008 })); L.box(-W - .006, W + .006, 0, .01, -.004, D * 2 + .006, m(C.brass)); L.poly([[-.03, .031, D], [0, .031, D + .034], [.03, .031, D], [0, .031, D - .034]], m(C.brass, { ink: 0 })); L.quad([-W + .02, -.002, .02], [W - .02, -.002, .02], [W - .02, -.002, D * 2 - .02], [-W + .02, -.002, D * 2 - .02], { c: 0x9fc0b4, e: 1, ink: .004 });
  // the plate and the reindeer: flat tin, both sides painted, one foreleg up
  const R = P.part('deer', { at: [0, H + .004, 0], mat: 'metal' }); { const g = new T.CylinderGeometry(.062, .068, .012, 14); g.translate(0, .006, 0); R.add(g, m(C.brass, { hull: 1, ink: 0 })); } rod(R, 0, .012, .05, .004, .004, m(0x8f9080, { ink: 0 }), 0, 5);
  const tin = (x0, x1, y0, y1, a, c, w = .012) => { R.push((x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, a); R.box(-(x1 - x0) / 2, (x1 - x0) / 2, -(y1 - y0) / 2, (y1 - y0) / 2, -w / 2, w / 2, p(c, { ink: .004 })); R.pop(); };
  tin(-.045, .042, .062, .092, .08, C.tin, .022); tin(.03, .052, .08, .125, -.35, C.tin, .016); tin(.045, .085, .115, .135, -.12, C.tin, .016); tin(-.04, -.03, .022, .066, .12, C.tinD); tin(-.028, -.018, .022, .066, -.1, C.tinD); tin(.022, .032, .022, .066, .05, C.tinD); tin(.034, .066, .058, .068, .3, C.tinD); tin(-.058, -.044, .084, .1, .5, C.cream);
  ball(R, .088, .124, 0, .008, { c: 0xe0482f, e: 1, ink: 0 }, 1, 1, 1, 0); for (const s of [-1, 1]) { disc(R, .06, .128, s * .0095, .004, p(0x1c150e, { ink: 0 })); R.pipe([[.044, .132, s * .006], [.034, .16, s * .016], [.05, .182, s * .02]], .0035, m(C.tinD, { hull: 0, ink: 0 }), 3); R.pipe([[.036, .152, s * .013], [.016, .17, s * .018]], .003, m(C.tinD, { hull: 0, ink: 0 }), 3); } R.box(-.018, .018, .058, .097, -.0125, .0125, p(C.teal, { ink: .003 }));
  // the key: big enough for his fingers
  const K = P.part('key', { at: [W + .004, .078, 0], mat: 'metal' }); key(K, .085, { c: C.brass }); { const e = new T.TorusGeometry(.024, .009, 4, 10); for (const s of [-1, 1]) { const g = e.clone(); g.translate(.082, s * .026, 0); K.add(g, m(C.brass, { hull: 1, ink: 0 })); } }
  P.spot('stand', [0, 0, .5], [0, Math.PI, 0]);
  let last = 0, turns = 0, ang = 0, to = 0, play = -1, spin = 0, lid = 0; const acts = { wind: { time: .7, move() {} } };
  return { acts, step(dt, t, q, st) {
    const now = st?.wind?.to ?? 0; if (now !== last) { last = now; if (play < 0) { turns++; to -= Math.PI; ck.tug = 1; say(q.box, 'mb_turn', .8, .9 + turns * .08); if (turns === TURNS) { play = 0; say(q.box, 'mb_lid', .5); } } }
    ang += (to - ang) * (1 - Math.exp(-9 * dt)); ck.drawn ||= [0, 0, 0]; for (let i = 0; i < 3; i++) if (turns > i || play >= 0 || ck.sung) ck.drawn[i] += (1 - ck.drawn[i]) * (1 - Math.exp(-7 * dt)); ck.tug = Math.max(0, (ck.tug || 0) - dt * 1.6); let v = 0;
    if (play >= 0) { play += dt; const u = play / LONG; v = u < 1 ? smooth(0, .06, u) * (1 - .72 * smooth(.45, 1, u)) : 0; ck.sings = u < 1; if (u < 1) { hum(q.box, 'mb_tune', .8 * smooth(0, .03, u), Math.max(.3, v)); ang += dt * v * TURNS * Math.PI / (LONG * .66); to = ang; } else { play = -1; turns = 0; ck.sung = (ck.sung || 0) + 1; } }
    spin += dt * v * 2.1; lid += ((play >= 0 || ck.sung ? 1 : 0) - lid) * (1 - Math.exp(-4 * dt)); q.key.rotation.x = ang; q.lid.rotation.x = -1.75 * lid; q.deer.rotation.y = -.5 + spin; const up = smooth(.35, 1, lid); q.deer.scale.set(1, Math.max(.02, up), 1); q.deer.visible = lid > .05; } };
}
