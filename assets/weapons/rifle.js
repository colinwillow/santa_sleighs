// THE AUTOMATIC RIFLE: short and thick, stamped steel, a club of dark walnut, a bandaged grip in front. Nobody's make. Its one special thing: the magazine is a cookie tin with a wind-up key; the lid and the key turn on by one notch with every round, towards whoever stands behind it.
//   got.left = rounds in it, of got.full   got.shots = raise it by 1 for every round: the bolt runs once, a case flies out on his right (-x). The act `fire` does the same for one round
//   got.cases = false: no cases of its own (whoever throws real ones: the moment is the raise, the place is the spot `eject`, the model is brass())
// `reload` 0..1 = REL below. The part `drum` is the tin that comes out and goes in: a hand may carry it (hold.js, carry) from `out` to `in`
import * as T from 'three';
import { C, pl, rod, post, ring, ball, disc, bolts, strap, key, at, over, in2, out3, hump, once } from './bits.js';
export const REL = { out: [.08, .2], gone: .26, back: .4, in: [.46, .58], pull: [.7, .79], go: [.8, .83] }, BOLT = { time: .085, back: .13 };
// UP = how far the whole gun stands above its zero, so that the tin does not go through a floor; the spots have it in them
const X = Math.PI / 2, UP = .09, Y = .37, side = { shape: g => g.rotateY(X) }, zy = q => q.map(([z, y]) => [-z, y]), G = 9.8;
const steel = { c: 0x4a5555, t: 'metal' }, plain = { c: 0x8f9386, t: 'metal' }, black = { c: 0x343a38, t: 'metal' }, wood = { c: 0x5f321d, t: 'wood' }, dark = { c: 0x3f2315, t: 'wood' }, gold = { c: 0xcf9a44, t: 'metal' }, red = { c: 0xa63a2a, t: 'metal' }, tape = { c: 0xb9ab88, t: 'cloth' };
// one case, its foot at z = 0, the mouth towards +z; live = with its bullet
export function brass(B, x = 0, y = 0, z = 0, live = false, n = 8) { rod(B, x, y, z, z + .012, .021, gold, n); rod(B, x, y, z + .012, z + .066, .0185, gold, n, .0185); rod(B, x, y, z + .066, z + .084, .0185, gold, n, .012); if (live) rod(B, x, y, z + .084, z + .112, .012, { c: 0xa8562f, t: 'metal' }, n, .003); else disc(B, x, y, z + .0845, .009, { c: 0x171812 }, n); return B; }
export function rifle(P, opt = {}) {
  const far = !!opt.far, n = far ? 7 : 14, ink = far ? 0 : .005;
  const B = P.part('stock', { at: [0, UP, 0], mat: 'wood', hp: 60 });
  // the grip, and behind it the club: high comb, deep belly, a steel shoe on its end
  B.prism(zy([[.02, .29], [-.1, .3], [-.128, .235], [-.165, .15], [-.205, .055], [-.2, .02], [-.16, .0], [-.118, .012], [-.09, .09], [-.05, .19], [.02, .235]]), -.043, .043, { ...wood, ink, ...(far ? {} : { bev: .014 }), ...side });
  B.prism(zy([[-.08, .29], [-.08, .43], [-.17, .425], [-.25, .455], [-.5, .46], [-.5, .19], [-.42, .2], [-.27, .285]]), -.052, .052, { ...wood, ink, ...(far ? {} : { bev: .018 }), ...side });
  B.prism(zy([[-.495, .185], [-.495, .468], [-.53, .474], [-.545, .33], [-.535, .172]]), -.06, .06, { ...red, ink, ...(far ? {} : { bev: .008 }), ...side });
  // THE RECEIVER: one bent sheet, narrow on top, a rib pressed into each flank
  B.prism([[-.05, .245], [.05, .245], [.068, .27], [.068, .405], [.044, .452], [-.044, .452], [-.068, .405], [-.068, .27]], -.12, .37, { ...steel, ink });
  B.prism([[-.052, .24], [.052, .24], [.078, .27], [.078, .41], [.05, .464], [-.05, .464], [-.078, .41], [-.078, .27]], .33, .385, { ...plain, ink });
  // jacket, barrel
  rod(B, 0, Y, .38, .7, .072, steel, n, .066); rod(B, 0, Y, .68, .86, .034, black, far ? 6 : 10);
  if (!far) {
    for (const s of [-1, 1]) { for (const y of [.29, .325]) B.box(s > 0 ? .068 : -.0745, s > 0 ? .0745 : -.068, y - .009, y + .009, -.08, y < .3 ? .3 : .1, { ...plain, c: 0x6a746f, ink: .003 }); bolts(B, [[s * .068, .272, -.095], [s * .068, .272, .31], [s * .068, .385, -.095]], .011, plain); bolts(B, [[s * .0605, .245, -.515], [s * .0605, .4, -.515]], .011, gold); }
    // worn blank along its edges
    for (const s of [-1, 1]) { B.seg([s * .0455, .4535, -.115], [s * .0455, .4535, .325], .005, 0xb9bcae, .001); B.seg([s * .0685, .27, -.11], [s * .0685, .27, .32], .004, 0xa3a899, .001); }
    // the window on his right, where the cases come out: dark inside, a lip round it, a slot for the handle
    B.box(-.0705, -.066, .335, .4, .1, .27, { c: 0x11130f, ink: 0 }); for (const y of [.328, .4]) B.box(-.079, -.066, y, y + .008, .09, .28, { ...plain, ink: .003 }); for (const z of [.088, .272]) B.box(-.079, -.066, .33, .406, z, z + .01, { ...plain, ink: .003 }); B.box(-.0705, -.066, .36, .376, -.05, .1, { c: 0x11130f, ink: 0 });
    // guard, a lever before it that lets the tin go
    B.pipe([[0, .248, .13], [0, .19, .13], [0, .162, .09], [0, .16, .0], [0, .19, -.075]], .0115, steel, 6); B.box(-.014, .014, .2, .25, .142, .152, { ...gold, ink: .003 });
    // holes down the jacket, three rows seen from outside
    for (let i = 0; i < 4; i++) for (const a of [.0, .9, Math.PI - .9, Math.PI]) { const z = .44 + i * .064, r = .0728 - (z - .38) * .0187; B.push(Math.cos(a) * r, Y + Math.sin(a) * r, z, 0, 0, a); B.push(0, 0, 0, X); disc(B, 0, 0, .0005, .017, { c: 0x10120f }, 8); B.pop(); B.pop(); }
    ring(B, 0, Y, .695, .066, .01, { ...plain, hull: 0 }, 14, 5);
    // sights: a notch behind, a hooded post in front. Fat, they are what one sees over his shoulder
    for (const s of [-1, 1]) B.prism(zy([[-.1, .45], [-.02, .45], [-.045, .505], [-.085, .51]]), s > 0 ? .016 : -.036, s > 0 ? .036 : -.016, { ...plain, ink: .004, ...side });
    B.prism(zy([[.59, .425], [.71, .425], [.69, .465], [.63, .465]]), -.017, .017, { ...steel, ink: .004, ...side }); ring(B, 0, .496, .66, .036, .0115, plain, 10, 5); B.box(-.007, .007, .45, .5, .655, .665, { ...gold, ink: 0 });
    // a rag of tape round the neck of the stock too: it was broken once
    for (let i = 0; i < 3; i++) B.box(-.0545 - i % 2 * .002, .0545 + i % 2 * .002, .284 - i * .0, .433 + i * .004, -.152 - i * .024, -.13 - i * .024, { ...tape, c: i % 2 ? 0xa89a78 : 0xb9ab88, ink: .003 });
  }
  // THE BRAKE: a fat block with three cuts right through it; between them the barrel is seen
  const oct = r => Array.from({ length: 8 }, (_, i) => [Math.cos((i + .5) * Math.PI / 4) * r, Y + Math.sin((i + .5) * Math.PI / 4) * r]);
  if (far) B.prism(oct(.092), .72, .888, { ...plain, ink: 0 }); else { for (const [a, b] of [[.715, .745], [.768, .79], [.813, .835], [.858, .888]]) B.prism(oct(a > .85 ? .088 : .096), a, b, { ...plain, ink: .004 }); for (const s of [-1, 1]) B.box(-.026, .026, Y + s * .064 - .016, Y + s * .064 + .016, .72, .88, { ...plain, c: 0x767c72, ink: 0 }); ring(B, 0, Y, .888, .05, .01, { ...steel, hull: 0 }, 12, 5); }
  disc(B, 0, Y, .8895, .048, { c: 0x0f100c }, far ? 7 : 12);
  // the grip for his left hand: a broomstick's end, wrapped in tape again and again
  B.push(0, .31, .5, 0, .16); post(B, 0, 0, -.035, .01, .05, steel, far ? 6 : 10); post(B, 0, 0, -.235, -.03, .039, wood, far ? 6 : 10, .036); if (!far) { for (let i = 0; i < 6; i++) { B.push(0, -.195 + i * .026, 0, 0, 0, i % 2 ? .1 : -.07); post(B, 0, 0, -.0145, .0145, .0435 + (i * 7 % 3) * .0014, { ...tape, c: [0xb9ab88, 0xa79973, 0xc4b795][i % 3], ink: .0025 }, 9, .0435); B.pop(); } strap(B, [[.03, -.19, -.03], [.045, -.215, -.045], [.05, -.25, -.04]], .024, .004, { ...tape, ink: .003 }); } ball(B, 0, -.24, 0, .042, dark, far ? 6 : 9, 5, [1, .55, 1]); B.pop();

  // THE TIN: gold band, red rims. Its middle hangs under the receiver, the lid looks back at him
  const R = .172, D = P.part('drum', { at: [0, .098, .24], parent: 'stock', mat: 'metal', hp: 20 });
  rod(D, 0, 0, -.062, .062, R, far ? gold : pl('band', { hull: 1, gloss: .6, uv: [0, .08, 1, .92] }), far ? 10 : 20, R, true); disc(D, 0, 0, .062, R, red, far ? 10 : 20);
  D.box(-.042, .042, R - .02, R + .012, -.045, .045, { ...plain, ink });
  if (!far) { ring(D, 0, 0, .06, R - .002, .0085, { ...red, hull: 0 }, 20, 4); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .3; ball(D, Math.cos(a) * .115, Math.sin(a) * .115, .062, .014, gold, 5, 3, [1, 1, .5]); } disc(D, 0, 0, .064, .05, plain, 12); }
  const L = P.part('lid', { at: [0, 0, -.062], parent: 'drum', mat: 'metal', hp: 5 }); L.push(0, 0, 0, Math.PI);
  disc(L, 0, 0, .004, R - .004, pl('tin'), far ? 10 : 20); if (!far) { ring(L, 0, 0, 0, R - .002, .0105, { ...red, hull: 0 }, 20, 4); for (let i = 0; i < 10; i++) { const a = i * .6283; L.push(Math.cos(a) * (R + .004), Math.sin(a) * (R + .004), .0, 0, 0, a); L.box(-.008, .007, -.013, .013, -.006, .009, { ...gold, ink: 0 }); L.pop(); } } L.pop();
  const K = P.part('key', { at: [0, 0, -.004], parent: 'lid', mat: 'metal', hp: 5 }); K.push(0, 0, 0, Math.PI); if (far) K.box(-.05, .05, -.012, .012, .02, .09, { ...gold, ink: 0 }); else { rod(K, 0, 0, 0, .014, .028, gold, 10); key(K, .125, { ...gold, c: 0xdca84c }); } K.pop();
  if (!far) {
    // bolt with its handle, a fat steel knob on his right
    const S = P.part('bolt', { at: [0, .367, .185], parent: 'stock', mat: 'metal', hp: 5 }); S.box(-.0765, -.06, -.028, .03, -.082, .082, { ...plain, c: 0xb4b5a4, ink: .003 }); S.seg([-.077, -.012, -.05], [-.077, -.012, .07], .0035, 0x565b50, 0); { S.push(-.07, 0, -.078, -X); rod(S, 0, 0, 0, .058, .0115, plain, 7); S.pop(); ball(S, -.135, 0, -.078, .025, { ...red }, 8, 6); }
    const Q = P.part('trigger', { at: [0, .246, .035], parent: 'stock', mat: 'metal', hp: 5 }); Q.prism(zy([[-.01, 0], [.012, 0], [.002, -.034], [.014, -.064], [.002, -.066], [-.012, -.034]]), -.011, .011, { ...gold, ink: .003, ...side });
    for (let i = 0; i < 3; i++) { const E = P.part('case' + i, { at: [-.08, .37, .15], parent: 'stock', mat: 'metal', hp: 1 }); rod(E, 0, 0, -.042, -.028, .021, { ...gold, hull: 0 }, 6); rod(E, 0, 0, -.028, .042, .0185, gold, 6, .014); }
    // THE SLING, buckled back into a loop so that it is out of the way: it hangs from two eyes under the stock
    for (const [y, z] of [[.232, -.345], [.182, -.478]]) ring(B, 0, y, z, .02, .006, plain, 9, 4);
    const W = P.part('sling', { at: [0, .195, -.41], parent: 'stock', mat: 'cloth', hp: 5 }); strap(W, [[0, .03, .065], [0, -.05, .078], [0, -.15, .072], [0, -.225, .038], [0, -.25, -.005], [0, -.22, -.048], [0, -.14, -.074], [0, -.06, -.072], [0, -.02, -.068]], .046, .011, { c: 0x6b4128 }); W.box(-.031, .031, -.135, -.095, .066, .088, { ...gold, ink: .003 }); W.box(-.026, .026, -.075, -.055, .066, .086, { c: 0x4d2c1a, t: 'cloth', ink: .003 });
  }
  P.box(-.17, .17, 0, .62, -.54, .89); for (const [name, x, y, z] of [['grip', 0, .15, -.145], ['second', 0, .2, .482], ['carry', 0, .3, 0], ['muzzle', 0, Y, .9], ['eject', -.08, .37, .185], ['mag', 0, .098, .24], ['bolt', -.135, .367, .107], ['rest', 0, .45, .2], ['strapA', 0, .25, .36], ['strapB', 0, .2, -.46]]) P.spot(name, [x, y + UP, z]);
  let seen = 0, fired = 0, bolt = 9, lid = 0, want = 0, next = 0; const fly = [{ t: 9 }, { t: 9 }, { t: 9 }], got = { full: 30, left: 30, shots: 0, cases: true, acts: { stow: { time: .2, move() {} }, fire: { time: .16, move() {} }, reload: { time: 1.7, move() {} } } };
  const shot = () => { bolt = 0; want += Math.PI / 5; if (got.cases) { const c = fly[next++ % 3], r = Math.random; c.t = 0; c.v = [-1.7 - r() * .5, 1.5 + r() * .5, -.35 - r() * .4]; c.s = [9 + r() * 6, 14 + r() * 8]; } };
  // the sling is a weight on a string: q = swung to the side, w = ahead and back, both against the gun
  const a = new T.Vector3(), b = new T.Vector3(), o = new T.Vector3(), acc = new T.Vector3(), q = new T.Quaternion(), sw = { x: 0, z: 0, vx: 0, vz: 0, on: 0 };
  const swing = (dt, p) => { if (dt <= 0) return; p.stock.getWorldQuaternion(q).invert(); a.setFromMatrixPosition(p.sling.matrixWorld); if (!sw.on) { sw.on = 1; o.copy(a); b.set(0, 0, 0); } const v = acc.copy(a).sub(o).divideScalar(dt); o.copy(a); if (v.lengthSq() > 400) v.copy(b); const dv = v.clone().sub(b).divideScalar(Math.max(dt, .008)).clampLength(0, 25); b.copy(v); const g = dv.multiplyScalar(-.6); g.y -= G; g.applyQuaternion(q);
    // where it would hang, never up through the stock
    const lim = (x, m) => Math.max(-m, Math.min(m, x)), tx = lim(Math.atan2(-g.z, Math.max(-g.y, .5)), 1.1), tz = lim(Math.atan2(g.x, Math.max(-g.y, .5)), 1.2), d = Math.min(dt, .033); for (const [k, w, t] of [['x', 'vx', tx], ['z', 'vz', tz]]) { sw[w] += (t - sw[k]) * 60 * d; sw[w] *= Math.exp(-2.6 * d); sw[k] = lim(sw[k] + sw[w] * d, 1.3); } p.sling.rotation.x = sw.x; p.sling.rotation.z = sw.z; };
  got.step = (dt, t, p, st) => {
    const r = st.reload.k, on = r > 0; once(st, 'reload'); once(st, 'fire'); if (st.fire.k > 0 && !fired) shot(); fired = st.fire.k > 0; if (got.shots > seen) shot(); seen = got.shots;
    lid += (want - lid) * (1 - Math.exp(-38 * dt)); p.lid.rotation.z = lid; if (far) return;
    // out: it drops off its lip and falls; in: rocked up from the front, home with a knock
    const u = in2(at(r, ...REL.out)), i = over(at(r, ...REL.in), 1.2), k = !on ? 0 : r < REL.back ? u : 1 - i; p.drum.visible = !on || r < REL.gone || r >= REL.back; p.drum.position.set(0, .098 - .42 * k, .24 + .05 * k); p.drum.rotation.x = .55 * k; p.key.rotation.z = on ? -6.283 * out3(at(r, .6, .7)) : 0;
    bolt += dt; const f = bolt / BOLT.time, run = f < 1 ? hump(f, 0, .4, .4, 1) : got.left <= 0 && !on ? 1 : 0, pull = on ? Math.max(got.left <= 0 && r < REL.pull[0] ? 1 : 0, out3(at(r, ...REL.pull)) * (1 - in2(at(r, ...REL.go)))) : 0; p.bolt.position.z = .185 - BOLT.back * Math.max(run, pull);
    p.trigger.rotation.x = f < 1.6 ? -.35 : 0;
    fly.forEach((c, j) => { const E = p['case' + j]; c.t += dt; E.visible = c.t < .42; if (!E.visible) return; const s = c.t; E.position.set(-.08 + c.v[0] * s, .37 + c.v[1] * s - G / 2 * s * s, .15 + c.v[2] * s); E.rotation.set(c.s[0] * s, c.s[1] * s, 0); });
    swing(dt, p); };
  return got;
}
