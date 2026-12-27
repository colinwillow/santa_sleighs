// THE FAT PISTOL, and its twin: a slide as thick as a brick, a short wide barrel, walnut grips. Nobody's make. Its one special thing: the head of the hammer is a brass sleigh bell, right before his eyes.
// opt.left = the twin for the left hand: everything mirrored (cases fly to ITS outside), a star in the grip instead of a snowflake
//   got.left = rounds in it, of got.full   got.shots = raise it by 1 for every round (or the act `fire`)   got.cases = false: no cases of its own; the place is the spot `eject`
// `reload` 0..1 = REL below; the part that comes out and goes in is `mag`
import * as T from 'three';
import { C, pl, rod, ring, ball, disc, bolts, at, over, in2, out3, hump, once } from './bits.js';
export const REL = { out: [.06, .2], gone: .3, back: .42, in: [.48, .62], go: [.72, .77] }, SLIDE = { time: .13, back: .1 };
const X = Math.PI / 2, UP = .055, Y = .335, side = { shape: g => g.rotateY(X) }, zy = q => q.map(([z, y]) => [-z, y]), G = 9.8, ink = .005;
const steel = { c: 0x4a5555, t: 'metal' }, plain = { c: 0x8f9386, t: 'metal' }, slab = { c: 0x687370, t: 'metal' }, wood = { c: 0x6b3820, t: 'wood' }, dark = { c: 0x4d2a18, t: 'wood' }, gold = { c: 0xcf9a44, t: 'metal' }, red = { c: 0xa63a2a, t: 'metal' };
export function pistol(P, opt = {}) {
  const s = opt.left ? 1 : -1, far = !!opt.far, B = P.part('body', { at: [0, UP, 0], mat: 'metal', hp: 40 });
  // frame: one steel piece from the web over his thumb to under the muzzle, and down through the grip
  B.prism(zy([[-.19, .262], [-.215, .245], [-.15, .215], [-.12, .235], [-.05, .205], [.03, .205], [.06, .19], [.24, .19], [.255, .215], [.255, .262]]), -.052, .052, { ...steel, ink: far ? 0 : ink, ...side });
  B.prism(zy([[-.13, .225], [-.165, .12], [-.2, .02], [-.085, .0], [-.055, .1], [-.03, .215]]), -.036, .036, { ...steel, ink: far ? 0 : ink, ...side });
  for (const k of [-1, 1]) B.prism(zy([[-.125, .215], [-.16, .12], [-.19, .032], [-.092, .014], [-.064, .1], [-.045, .205]]), k > 0 ? .034 : -.056, k > 0 ? .056 : -.034, { ...wood, ink: far ? 0 : ink, ...(far ? {} : { bev: .009 }), ...side });
  if (!far) {
    // a medal let into each grip, two screws, a worn field
    for (const k of [-1, 1]) { B.push(k * .0565, .115, -.115, k * X); disc(B, 0, 0, 0, .031, gold, 12); disc(B, 0, 0, .001, .026, pl(opt.left ? 'star' : 'flake'), 12); B.pop(); bolts(B, [[k * .056, .19, -.09], [k * .056, .038, -.142]], .008, gold); for (const y of [.055, .07, .16, .173]) B.seg([k * .0568, y, -.165 + (y - .05) * .3], [k * .0568, y - .008, -.095 + (y - .05) * .3], .0032, 0x2c170c, 0); }
    B.pipe([[0, .205, .085], [0, .145, .088], [0, .112, .06], [0, .112, .01], [0, .135, -.045]], .0125, steel, 6);
    for (const k of [-1, 1]) { B.box(k > 0 ? .052 : -.058, k > 0 ? .058 : -.052, .222, .24, -.09, -.02, { ...plain, ink: .003 }); bolts(B, [[k * .053, .226, .02]], .012, plain); B.seg([k * .0525, .196, .07], [k * .0525, .196, .24], .004, 0xa3a899, .001); }
    // the end of the barrel, seen when the slide is back
    rod(B, 0, Y, -.03, .24, .037, plain, 12); disc(B, 0, Y, .2405, .024, { c: 0x0f100c }, 10);
  }
  // THE SLIDE: eight-sided, too big, with a red nose that has been in a thousand holsters
  const S = P.part('slide', { at: [0, Y, 0], parent: 'body', mat: 'metal', hp: 20 }), sh = (w, h, c) => [[-w, -.074], [w, -.074], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c]];
  if (far) { S.prism(sh(.066, .078, .026), -.2, .235, { ...slab, ink: 0 }); S.prism(sh(.073, .086, .028), .235, .3, { ...red, ink: 0 }); }
  else {
    // the walls stand apart where the case comes out: behind the window, before it, floor and far wall beside it
    S.prism(sh(.066, .078, .026), -.2, -.03, { ...slab, ink }); S.prism(sh(.066, .078, .026), .095, .235, { ...slab, ink }); S.box(s > 0 ? -.066 : -.03, s > 0 ? .03 : .066, -.074, .05, -.03, .095, { ...slab, ink: .003 }); S.box(-.066, .066, -.074, -.018, -.03, .095, { ...slab, ink: .003 }); S.box(s > 0 ? .03 : -.034, s > 0 ? .034 : -.03, -.018, .05, -.03, .095, { c: 0x14160f, ink: 0 });
    S.prism(sh(.073, .086, .028), .235, .305, { ...red, ink }); for (const k of [-1, 1]) { for (let i = 0; i < 5; i++) S.box(k > 0 ? .064 : -.0715, k > 0 ? .0715 : -.064, -.06, .042, -.185 + i * .025, -.173 + i * .025, { ...steel, ink: .0025 }); S.seg([k * .0415, .0785, -.195], [k * .0415, .0785, -.035], .0045, 0xc9cabb, .001); S.seg([k * .067, -.071, -.19], [k * .067, -.071, .23], .004, 0xa9ab9c, .001); }
    ring(S, 0, 0, .305, .043, .0105, { ...plain, hull: 0 }, 14, 5); disc(S, 0, 0, .3055, .042, { c: 0x0f100c }, 14);
    // three breathing holes on top, a worn plate on each side with a sprig scratched into it, a brass band behind the nose
    for (let i = 0; i < 3; i++) S.box(-.026, .026, .0775, .0795, .115 + i * .036, .133 + i * .036, { c: 0x14160f, ink: .0025 }); S.prism(sh(.0695, .082, .027), .222, .236, { ...gold, ink: .003 });
    for (const k of [-1, 1]) { const x = k * .0672; S.box(k > 0 ? .066 : -.0672, k > 0 ? .0672 : -.066, -.02, .036, .104, .214, { ...plain, c: 0xa9aa9a, ink: .003 }); const e = k * .0678; S.seg([e, .0, .114], [e, .016, .204], .0035, 0x3a3d34, 0); for (const [z, u] of [[.13, 1], [.15, -1], [.17, 1], [.186, -1]]) S.seg([e, .0 + (z - .114) * .178, z], [e, .0 + (z - .114) * .178 + u * .016, z + .017], .0035, 0x3a3d34, 0); }
    // notch and bead
    for (const k of [-1, 1]) S.box(k > 0 ? .012 : -.034, k > 0 ? .034 : -.012, .075, .106, -.185, -.15, { ...steel, ink: .003 }); S.prism(zy([[.235, .083], [.29, .083], [.28, .108], [.262, .11]]), -.0095, .0095, { ...steel, ink: .003, ...side }); ball(S, 0, .108, .262, .011, { ...gold, hull: 0, gloss: 1 }, 6, 4);
  }
  if (far) { disc(S, 0, 0, .301, .044, { c: 0x0f100c }, 8); ball(B, 0, .4, -.24, .034, gold, 7, 5); }
  else {
    // THE HAMMER: an iron arm, a sleigh bell on its end, with its slit and its belt
    const H = P.part('hammer', { at: [0, .285, -.195], parent: 'body', mat: 'metal', hp: 5 }); H.prism(zy([[.02, -.03], [.02, .02], [-.02, .075], [-.045, .07], [-.022, -.03]]), -.014, .014, { ...steel, c: 0x6d7770, ink: .004, ...side });
    H.push(0, .096, -.04, 0, -.35); ball(H, 0, 0, 0, .037, { ...gold, c: 0xe0ac50, gloss: 1 }, 12, 8); { const g = new T.TorusGeometry(.037, .005, 4, 14); g.rotateX(X); H.add(g, { ...gold, hull: 0, ink: 0 }); } for (let i = 0; i < 5; i++) { const a = -2.6 + i * .3; H.seg([0, Math.sin(a) * .0385, Math.cos(a) * .0385], [0, Math.sin(a + .3) * .0385, Math.cos(a + .3) * .0385], .009, 0x241a0e, 0); } H.pop();
    const Q = P.part('trigger', { at: [0, .205, .03], parent: 'body', mat: 'metal', hp: 5 }); Q.prism(zy([[-.01, 0], [.012, 0], [.002, -.034], [.014, -.06], [.002, -.062], [-.012, -.034]]), -.012, .012, { ...gold, ink: .003, ...side });
    const M = P.part('mag', { at: [0, .004, -.142], rot: [.33, 0, 0], parent: 'body', mat: 'metal', hp: 5 }); M.box(-.026, .026, 0, .17, -.036, .036, { ...plain, ink: .003 }); M.box(-.046, .046, -.03, .002, -.066, .066, { ...red, ink: .004 }); { M.push(0, .172, -.02); rod(M, 0, 0, 0, .05, .02, gold, 8); rod(M, 0, 0, .05, .072, .018, { c: 0xa8562f, t: 'metal' }, 8, .006); M.pop(); }
    for (let i = 0; i < 2; i++) { const E = P.part('case' + i, { at: [s * .05, Y, .03], parent: 'body', mat: 'metal', hp: 1 }); rod(E, 0, 0, -.032, -.02, .024, { ...gold, hull: 0 }, 7); rod(E, 0, 0, -.02, .034, .021, gold, 7); }
  }
  P.box(-.075, .075, 0, .5, -.28, .31); for (const [n, x, y, z] of [['grip', 0, .11, -.118], ['carry', 0, .24, .1], ['muzzle', 0, Y, .32], ['eject', s * .066, Y + .02, .033], ['mag', 0, -.01, -.142], ['rest', 0, .25, .05], ['strapA', 0, .2, .15], ['strapB', 0, .2, -.1]]) P.spot(n, [x, y + UP, z]);
  let seen = 0, fired = 0, k0 = 9, next = 0, ding = 0, dv = 0; const fly = [{ t: 9 }, { t: 9 }], got = { full: 10, left: 10, shots: 0, cases: true, acts: { stow: { time: .2, move() {} }, fire: { time: .22, move() {} }, reload: { time: 1.2, move() {} } } };
  const shot = () => { k0 = 0; dv += 14; if (got.cases) { const c = fly[next++ % 2], r = Math.random; c.t = 0; c.v = [s * (1.3 + r() * .5), 2 + r() * .5, -.5 - r() * .4]; c.s = [10 + r() * 6, 12 + r() * 8]; } };
  got.step = (dt, t, p, st) => {
    const r = st.reload.k, on = r > 0; once(st, 'reload', 'fire'); if (st.fire.k > 0 && !fired) shot(); fired = st.fire.k > 0; if (got.shots > seen) shot(); seen = got.shots; if (far) return;
    k0 += dt; const f = k0 / SLIDE.time, open = got.left <= 0 || on && r < REL.go[0] && got.open, run = f < 1 ? Math.max(hump(f, 0, .3, .4, 1), open ? at(f, 0, .3) : 0) : open ? 1 : 0; got.open = open; p.slide.position.z = -SLIDE.back * (on && got.left > 0 && r > REL.go[0] - .1 && r < REL.go[1] ? Math.max(run, out3(at(r, REL.go[0] - .1, REL.go[0])) * (1 - in2(at(r, ...REL.go)))) : run);
    // cocked it leans back; it falls with the shot, the slide throws it back; the bell shivers on
    dv += (-ding * 2600 - dv * 9) * Math.min(dt, .016); ding = Math.max(-.12, Math.min(.12, ding + dv * Math.min(dt, .016))); p.hammer.rotation.x = -.42 + (f < .12 ? .42 : 0) - .45 * run; p.hammer.rotation.z = f < 8 ? ding : 0;
    p.trigger.rotation.x = f < 1.2 ? -.35 : 0;
    const u = in2(at(r, ...REL.out)), i = over(at(r, ...REL.in), 1.2), d = !on ? 0 : r < REL.back ? u : 1 - i; p.mag.visible = !on || r < REL.gone || r >= REL.back; p.mag.position.set(0, .004 - .3 * d, -.142 - .11 * d);
    fly.forEach((c, j) => { const E = p['case' + j]; c.t += dt; E.visible = c.t < .42; if (!E.visible) return; const q = c.t; E.position.set(s * .05 + c.v[0] * q, Y + .02 + c.v[1] * q - G / 2 * q * q, .03 + c.v[2] * q); E.rotation.set(c.s[0] * q, c.s[1] * q, 0); }); };
  return got;
}
