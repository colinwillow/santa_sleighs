// THE SHOTGUN: short, two barrels, wood and steel. A plain, heavy, old gun, no real make; every other gun is measured by it (Colin, Dec 26: "in a gun shop there might just be normal guns ... and then Santa takes them back to his shop and upgrades them").
// It breaks open at its hinge: the barrels hang down, two empties fly out smoking, two new shells go in, it snaps shut.
//   got.left = how many are still in it (arm.js writes it: the hammers show it)   got.lay(v) = 1: the barrels stand open however the act runs
// `reload` 0..1 = REL below, the same moments as the hands in hold.js (HOLD.shotgun.reload) and the sounds (buck.js)
import * as T from 'three';
import { C, rod, post, ring, ball, disc, bolts, at, over, in2, out3, hump, once } from './bits.js';
export const REL = { lever: .03, open: [.05, .17], out: .16, in: .56, shut: [.665, .725], cock: [.74, .8] }, OPEN = .82;
const X = Math.PI / 2, Y = .37, HZ = .235, HY = .275, side = { shape: g => g.rotateY(X) }, zy = q => q.map(([z, y]) => [-z, y]);
const steel = { c: 0x4f5b5b, t: 'metal' }, plain = { c: 0x8f9386, t: 'metal' }, wood = { c: 0x99502a, t: 'wood' }, dark = { c: 0x74401f, t: 'wood' }, brass = { c: 0xcf9a44, t: 'metal' }, paper = { c: 0xc0402c, t: 'cloth', e: .06 };
// one shell, its brass end at z = 0, the paper towards +z
export function shell(B, x = 0, y = 0, z = 0, spent = false) { rod(B, x, y, z, z + .012, .046, brass, 12); rod(B, x, y, z + .012, z + .062, .0395, brass, 12); rod(B, x, y, z + .062, z + .168, .0385, paper, 12); if (spent) { ring(B, x, y, z + .168, .034, .006, { ...paper, c: 0x7c2a1d }, 12, 4); disc(B, x, y, z + .164, .033, { c: 0x171812 }, 10); } else disc(B, x, y, z + .1685, .037, { c: 0xd9b98a }, 10); B.push(x, y, z - .0008, 0, Math.PI); disc(B, 0, 0, 0, .017, { c: 0x8a8a7a }, 8); B.pop(); return B; }
export function shotgun(P) {
  const B = P.part('stock', { mat: 'wood', hp: 60 });
  // the grip: one piece of walnut, bent down like the neck of a goose, a round foot with a steel cap
  B.prism(zy([[.03, .315], [-.06, .345], [-.115, .335], [-.165, .285], [-.205, .215], [-.24, .135], [-.268, .07], [-.262, .03], [-.225, .008], [-.18, .016], [-.152, .055], [-.13, .115], [-.1, .175], [-.06, .225], [.03, .245]]), -.043, .043, { ...wood, ink: .005, bev: .016, ...side });
  { B.push(0, .02, -.222, 0, .3); B.box(-.047, .047, -.016, .012, -.052, .052, { ...plain, ink: .004 }); B.pop(); }
  // the checkering where his palm lies: a darker field, scored
  for (const s of [-1, 1]) { const q = [[-.118, .205], [-.176, .235], [-.226, .115], [-.165, .092]].map(([z, y]) => [s * .0438, y, z]); B.poly(s > 0 ? q : q.slice().reverse(), { ...dark, ink: 0 }); for (let i = 1; i < 6; i++) { const u = i / 6, l = (a, b) => a.map((v, k) => v + (b[k] - v) * u); B.seg(l(q[0], q[3]), l(q[1], q[2]), .0035, 0x2c170c, 0); if (i < 4) { const w = i / 4, m = (a, b) => a.map((v, k) => v + (b[k] - v) * w); B.seg(m(q[0], q[1]), m(q[3], q[2]), .003, 0x2c170c, 0); } } }
  // the action: a block of steel with a standing breech, two side plates let into the wood
  B.prism(zy([[-.02, .245], [.27, .235], [.3, .25], [.3, .285], [.135, .298], [.128, .43], [.09, .445], [.03, .405], [-.03, .35], [-.05, .3]]), -.072, .072, { ...plain, ink: .005, bev: .008, ...side });
  for (const s of [-1, 1]) { const f = [[-.075, .3], [.0, .275], [.105, .275], [.118, .34], [.07, .375], [.0, .355]]; B.prism(zy(f), s > 0 ? .07 : -.079, s > 0 ? .079 : -.07, { c: 0xb9b8a4, t: 'metal', ink: .0035, ...side }); const c = s * .0802;
    // engraved by somebody with patience: a sprig, nothing else
    B.seg([c, .315, -.03], [c, .33, .09], .003, 0x3a3d34, 0); for (const [z, u] of [[.0, 1], [.03, -1], [.06, 1]]) B.seg([c, .3185 + (z + .03) * .125, z], [c, .3185 + (z + .03) * .125 + u * .02, z + .018], .003, 0x3a3d34, 0); bolts(B, [[c, .29, .095], [c, .3, -.05]], .0095, { c: 0x5b5f55 }); }
  { B.push(0, HY, HZ, 0, 0, X); post(B, 0, 0, -.079, .079, .02, steel, 10); B.pop(); }
  // breech face: two brass noses where the hammers strike through
  for (const s of [-1, 1]) disc(B, s * .046, Y, .1292, .012, { ...brass }, 8);
  // guard and two triggers
  B.pipe([[0, .243, .1], [0, .185, .098], [0, .158, .05], [0, .162, -.02], [0, .19, -.072]], .0105, steel, 6);
  for (const [i, z] of [.055, .0].entries()) { const Q = P.part('trigger' + i, { at: [i ? .012 : -.012, .243, z], parent: 'stock', mat: 'metal', hp: 5 }); Q.prism(zy([[-.008, 0], [.01, 0], [.004, -.032], [.018, -.062], [.008, -.066], [-.008, -.034]]), -.008, .008, { ...brass, ink: .003, ...side }); }
  // the lever on top that opens it
  const L = P.part('lever', { at: [0, .447, .085], parent: 'stock', mat: 'metal', hp: 5 }); post(L, 0, 0, -.012, .016, .019, plain, 9); L.box(-.011, .011, .002, .016, -.1, .01, { ...plain, ink: .003 }); ball(L, 0, .009, -.1, .019, steel, 8, 5, [1, .6, 1]);
  // two hammers outside, with ears for a thumb in a mitten
  for (const s of [-1, 1]) { const H = P.part(s < 0 ? 'hamR' : 'hamL', { at: [s * .058, .375, .03], parent: 'stock', mat: 'metal', hp: 5 }); H.prism(zy([[-.02, -.012], [.018, -.016], [.028, .03], [.075, .066], [.078, .09], [.045, .088], [.012, .078], [-.03, .112], [-.045, .104], [-.022, .05]]), -.013, .013, { ...steel, c: 0x6d7770, ink: .004, ...side }); H.push(0, 0, 0, 0, 0, X); post(H, 0, 0, -.019, .019, .02, plain, 9); H.pop(); }
  // THE BARRELS, all that swings: origin on the hinge
  const D = P.part('barrels', { at: [0, HY, HZ], parent: 'stock', mat: 'metal', hp: 60 }), y = Y - HY, z = v => v - HZ, Z0 = z(.132), Z1 = z(.86);
  for (const s of [-1, 1]) { rod(D, s * .046, y, Z0, z(.3), .0545, steel, 16, .0545, true); rod(D, s * .046, y, z(.3), Z1 - .02, .0545, steel, 16, .049, true); rod(D, s * .046, y, Z1 - .02, Z1, .054, { ...steel, c: 0x7d8883 }, 16, .054, true);
    // the mouth: a lip with thickness and the dark behind it
    ring(D, s * .046, y, Z1, .0475, .0075, { ...plain }, 16, 6); { const g = new T.CylinderGeometry(.041, .041, .09, 14, 1, true); g.rotateX(X); g.scale(-1, 1, 1); g.translate(s * .046, y, Z1 - .043); D.add(g, { c: 0x23251d, ink: 0 }); } disc(D, s * .046, y, Z1 - .085, .042, { c: 0x0f100c }, 14);
    // the chambers, seen when it is open
    D.push(s * .046, y, Z0 - .001, 0, Math.PI); ring(D, 0, 0, 0, .046, .007, plain, 14, 5); disc(D, 0, 0, .0005, .042, { c: 0x14150f }, 14); D.pop(); }
  D.box(-.013, .013, y + .038, y + .056, Z0 + .01, Z1 - .005, { ...plain, ink: .003 }); D.box(-.016, .016, y - .052, y - .034, z(.3), Z1 - .03, { ...steel, ink: 0 }); ball(D, 0, y + .065, Z1 - .03, .013, { ...brass, gloss: 1 }, 8, 6);
  D.prism(zy([[z(.15), y - .045], [z(.235), y - .05], [z(.235), -.012], [z(.185), -.02]]), -.02, .02, { ...plain, ink: .003, ...side });
  for (const v of [.3, .8]) for (const s of [-1, 1]) ring(D, s * .046, y, z(v), .0535, .006, { ...brass }, 16, 5);
  // the fore-end: a boat of walnut under the barrels, wide enough for his mitten
  D.prism(zy([[z(.3), -.008], [z(.315), -.035], [z(.36), -.045], [z(.56), -.03], [z(.625), .0], [z(.65), .035], [z(.65), .06], [z(.3), .06]]), -.082, .082, { ...wood, ink: .005, bev: .02, ...side });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) D.seg([s * .0835, .0, z(.37 + i * .033)], [s * .0835, .042, z(.385 + i * .033)], .0035, 0x3a1f10, 0);
  // what is in it, and what comes out of his bag
  for (const s of [-1, 1]) { const E = P.part(s < 0 ? 'shellR' : 'shellL', { at: [s * .046, y, Z0], parent: 'barrels', mat: 'cloth', hp: 1 }); shell(E, 0, 0, 0); }
  const F = P.part('fresh', { at: [0, Y, -.1], parent: 'stock', mat: 'cloth', hp: 1 }); shell(F, -.046, 0, -.08); shell(F, .046, 0, -.08);
  P.box(-.1, .1, 0, .46, -.28, .87); P.spot('grip', [0, .15, -.165]); P.spot('second', [0, .275, .47]); P.spot('carry', [0, .33, .16]); P.spot('muzzle', [0, Y, .87]); P.spot('muzzleR', [-.046, Y, .87]); P.spot('muzzleL', [.046, Y, .87]); P.spot('breech', [0, Y + .03, .15]); P.spot('strapA', [0, .24, .28]); P.spot('strapB', [0, .3, -.1]);
  let now = 0, was = 0, v = 0; const got = { left: 2, lay: null, get open() { return now; }, acts: { stow: { time: .2, move() {} }, fire: { time: .3, move() {} }, reload: { time: 1.15, move() {} } },
    step(dt, t, p, st) { once(st, 'reload'); const r = st.reload.k, f = st.fire.k, on = r > 0, s = st.stow.k;
      // open: it falls and bounces once in the hinge; shut: thrown
      let want = got.lay ?? (on ? over(at(r, ...REL.open), 2.2) * (1 - in2(at(r, ...REL.shut))) : 0); now = on || got.lay !== null ? want : Math.max(0, now - dt * 11); p.barrels.rotation.x = OPEN * now;
      v += (-was * 1500 - v * 22) * Math.min(dt, .02); was += v * Math.min(dt, .02); if (on && r >= REL.shut[1] && got.shut !== 1) { got.shut = 1; v += 2.2; } if (!on) got.shut = 0; p.barrels.rotation.x += was;
      p.lever.rotation.y = .62 * Math.max(hump(r, 0, REL.lever, .2, .26), hump(r, .64, .67, .72, .76));
      // a barrel that has been fired: its hammer lies down; he draws both back when it is shut
      const full = on && r > REL.cock[0] ? 2 : got.left; for (const [h, n] of [[p.hamR, 1], [p.hamL, 0]]) { const c = h.rotation.x / -.62, to = full > n ? 1 : 0; h.rotation.x = -.62 * (to > c ? (on ? Math.max(c, out3(at(r, ...REL.cock))) : 1) : Math.max(to, c - dt * 36)); }
      p.trigger0.rotation.x = p.trigger1.rotation.x = 0; p[got.left === 1 ? 'trigger0' : 'trigger1'].rotation.x = -.4 * hump(f, 0, .06, .3, .7);
      const old = on && r < REL.out, neu = on ? r >= REL.in : true, seen = now > .02; p.shellL.visible = p.shellR.visible = seen && (old || neu) && !got.none; p.fresh.visible = false; p.fresh.rotation.x = OPEN * at(r, .34, .48); } };
  return got;
}
