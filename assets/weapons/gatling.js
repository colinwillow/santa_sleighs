// CANDY CANE GATLING: a sewing machine stitches sweets into six candy canes. The needle drives every round into the breech, the treadle motor turns the bundle.
// Carried at the right hip: his belly is on the +x side, so motor, belt and lamp all hang on -x.
// Sounds needed: sewing machine running (loop, speed follows the spin), lid and head locking, tin box in / out, heavy clack per shot. Effects needed: flash of sugar dust at `muzzle`, wrappers falling from `eject`, smoke from the canes after a long burst.
import * as T from 'three';
import { C, PL, pl, rod, post, disc, ring, ball, strap, bolts, gauge, bulb, at, over, out3, hump, once, c01 } from './bits.js';
const Y = .37, R = .128, N = 6, iron = { c: 0x8d8c78, t: 'metal' }, red = { c: C.red, t: 'metal' }, cream = { c: 0xecd2a0, t: 'paint' }, ink = .006;
function canes(B, z0, z1, r, v, muzzle) {
  for (let i = 0; i < N; i++) { const a = i / N * 6.2832, x = Math.cos(a) * R, y = Math.sin(a) * R;
    B.push(x, y, 0, 0, 0, i * 1.05); rod(B, 0, 0, z0, z1, r, pl('candy', { uv: [0, 0, 1, v], hull: 1, gloss: 1 }), 7, r, true); B.pop();
    if (muzzle) { rod(B, x, y, z1 - .03, z1 + .035, r * 1.2, { c: 0x9b8a60, t: 'metal' }, 7, r * 1.28, true); disc(B, x, y, z1 + .034, r * 1.28, { c: 0x9b8a60, t: 'metal' }, 7); disc(B, x, y, z1 + .037, r * .85, { c: 0x14150f }, 7); } }
}
export function gatling(P) {
  const B = P.part('body', { mat: 'metal', hp: 80 });
  // the cabinet: red iron box on a cream base, brass corners
  B.box(-.125, .125, .2, .49, -.4, .14, { ...red, ink }); B.box(-.14, .14, .485, .515, -.42, .16, { c: C.wood, t: 'wood', ink });
  for (const z of [-.4, .115]) for (const x of [-.13, .105]) B.box(x, x + .025, .2, .485, z - .005, z + .03, { c: C.brass, t: 'metal', ink: z < 0 ? .004 : 0 });
  B.quad([-.1275, .25, -.33], [-.1275, .25, .08], [-.1275, .45, .08], [-.1275, .45, -.33], pl('scroll')); B.quad([.1275, .25, .08], [.1275, .25, -.33], [.1275, .45, -.33], [.1275, .45, .08], pl('scroll'));
  // front: the big collar the canes run in
  rod(B, 0, Y, .1, .2, .205, iron, 14, .205, true); rod(B, 0, Y, .2, .235, .22, { c: C.brass, t: 'metal' }, 14); disc(B, 0, Y, .237, .196, { c: 0x23241c }, 14); bolts(B, Array.from({ length: 5 }, (_, i) => [Math.cos(i * 1.257 + .5) * .208, Y + Math.sin(i * 1.257 + .5) * .208, .236]), .014);
  // his hands: a thick spade handle behind, a rolling-pin handle across the front on the belly side
  B.box(0.035, 0.135, .43, .47, -.56, -.4, { ...iron, ink }); B.box(0.035, 0.135, .2, .24, -.56, -.4, { ...iron, ink }); post(B, 0.085, -.53, .235, .435, .043, { c: C.wood, t: 'wood' }, 8); for (const y of [.285, .385]) { const g = new T.CylinderGeometry(.047, .047, .012, 8, 1, true); g.translate(0.085, y, -.53); B.add(g, { c: C.dark, ink: 0 }); }
  B.box(0.073, 0.097, .3, .36, -.49, -.4, { c: C.brass, ink: .004 });
  B.pipe([[.12, .46, .0], [.2, .56, .0], [.37, .56, .0]], .022, iron, 6); { const g = new T.CylinderGeometry(.043, .043, .19, 10); g.rotateZ(Math.PI / 2); g.translate(.47, .56, 0); B.add(g, { c: C.wood, t: 'wood', hull: 1, ink: 0 }); ball(B, .57, .56, 0, .038, { c: C.red }, 7, 4); }
  // the motor on the outside, its drive belt up to the hand wheel
  rod(B, -.215, .33, -.3, .0, .088, { c: 0xa3a08c, t: 'metal' }, 12); disc(B, -.215, .33, .001, .086, pl('motor'), 12); for (let i = 0; i < 3; i++) rod(B, -.215, .33, -.245 + i * .06, -.225 + i * .06, .094, { c: 0x6f7265, hull: 0 }, 12, .094, true); B.box(-.16, -.12, .27, .39, -.26, -.04, { ...iron, ink });
  rod(B, -.215, .33, -.345, -.3, .045, { c: C.brass }, 7);
  // cable from the motor, sagging, mended with tape
  B.path([[-.215, .25, -.2], [-.235, .19, -.22], [-.24, .15, -.27], [-.2, .13, -.33], [-.15, .16, -.37], [-.12, .22, -.38]], .016, 0x15180f, .001);
  // strap: hangs under it when nobody carries it
  strap(B, [[-.13, .47, .1], [-.21, .36, .15], [-.27, .2, .12], [-.3, .08, .02], [-.31, .04, -.12], [-.3, .09, -.26], [-.24, .24, -.36], [-.14, .42, -.4]], .055, .012, { c: C.leather }, [.25, 0, .97]); B.box(-.335, -.28, .02, .065, -.16, -.08, { c: C.brass, ink: .004 });
  // tomato pin cushion on the tail, on the outside
  ball(B, -.13, .575, -.36, .085, { c: C.red, t: 'cloth', gloss: 0 }, 9, 5, [1, .8, 1]); for (const [a, l, c] of [[.3, .12, C.brass], [1.7, .1, C.cream], [2.9, .13, C.red], [4.3, .11, C.brass], [5.4, .09, C.cream]]) { const x = -.13 + Math.cos(a) * .035, z = -.36 + Math.sin(a) * .03, X = -.13 + Math.cos(a) * .1, Z = -.36 + Math.sin(a) * .085; B.seg([x, .62, z], [X, .62 + l, Z], .005); ball(B, X, .62 + l, Z, .016, { c, hull: 0, gloss: 1 }, 4, 3); }
  // hood where the belt goes in
  B.prism([[-.2, .47], [-.12, .47], [-.12, .57], [-.17, .57], [-.2, .53]], .0, .12, { c: C.brass, t: 'metal', ink });

  // the canes: two lengths that slide into each other
  const a = P.part('spin', { at: [0, Y, 0], parent: 'body', mat: 'food', hp: 40 }); canes(a, .1, .5, .058, .5); rod(a, 0, 0, .1, .56, .055, { ...iron, hull: 0 }, 6); rod(a, 0, 0, .465, .52, .194, { c: C.brass, t: 'metal' }, 14);
  const b = P.part('tips', { at: [0, 0, 0], parent: 'spin', mat: 'food', hp: 40 }); canes(b, .48, .86, .05, .45, true); rod(b, 0, 0, .735, .81, .186, pl('candy', { uv: [0, 0, 1, .2], hull: 1, gloss: 1 }), 14); rod(b, 0, 0, .5, .84, .035, { ...iron, hull: 0 }, 6);

  // the sewing machine
  const s = P.part('head', { at: [0, .515, 0], parent: 'body', mat: 'metal', hp: 30 }), m = { ...cream, hull: 1, ink: 0, ang: 60 };
  s.prism([[-.36, 0], [-.2, 0], [-.2, .05], [-.225, .1], [-.225, .185], [-.19, .215], [.02, .215], [.03, .11], [.12, .11], [.13, .3], [.1, .335], [.02, .345], [-.1, .325], [-.28, .335], [-.335, .3], [-.35, .2], [-.34, .06]].map(([z, y]) => [-z, y]), -.062, .062, { ...m, bev: .018, shape: g => g.rotateY(Math.PI / 2) });
  for (const k of [-1, 1]) { const x = k * .064, q = [[x, .222, -.27], [x, .222, .0], [x, .318, .0], [x, .318, -.27]]; s.quad(...(k > 0 ? [q[1], q[0], q[3], q[2]] : q), pl('scroll', { uv: [.12, .05, .88, .95] })); }
  s.box(-.075, .075, 0, .014, -.36, .13, { ...iron, ink: .004 });
  rod(s, 0, .23, .128, .142, .032, { c: C.brass }, 10); rod(s, 0, .27, -.385, -.33, .03, iron, 8); bolts(s, [[-.055, .13, .075], [-.055, .29, .075]], .013);
  // red thread: spool, eye, down to the needle
  post(s, 0, -.17, .325, .345, .044, { c: C.wood, t: 'wood' }, 8); post(s, 0, -.17, .345, .43, .036, { c: 0xc24030, t: 'cloth' }, 8, .036, true); post(s, 0, -.17, .43, .45, .044, { c: C.wood, t: 'wood' }, 8); s.seg([0, .44, -.17], [0, .47, -.17], .008); s.seg([0, .335, .06], [0, .41, .06], .008);
  s.path([[.028, .39, -.17], [0, .412, .06], [.03, .3, .145], [.0, .09, .078]], .0045, 0xc24030, .002);
  const w = P.part('wheel', { at: [0, .27, -.4], parent: 'head', mat: 'metal', hp: 20 }); ring(w, 0, 0, 0, .115, .02, { c: 0x6a6d60 }, 12, 4); rod(w, 0, 0, -.022, .022, .03, { c: C.brass }, 8); for (let i = 0; i < 5; i++) { const q = i * 1.2566; w.pipe([[Math.cos(q) * .02, Math.sin(q) * .02, 0], [Math.cos(q) * .11, Math.sin(q) * .11, 0]], .01, { c: 0x6a6d60, ink: 0, hull: 0 }, 3); } rod(w, .078, .06, -.055, -.01, .014, { c: C.wood }, 6);
  const n = P.part('needle', { at: [0, 0, .075], parent: 'head', mat: 'metal', hp: 5 }); post(n, 0, 0, .085, .3, .011, { c: C.steel, gloss: 1 }, 6); post(n, 0, 0, .075, .1, .02, { c: C.brass }, 8); post(n, 0, 0, .0, .08, .003, { c: C.steel, gloss: 1 }, 5, .006);

  // sweets on a ribbon, going up one place per shot. One straight piece, both ends hidden, so it can run for ever
  const f = P.part('belt', { at: [-.165, 0, .06], parent: 'body', mat: 'food', hp: 5 }); f.box(-.004, .004, .12, .5, -.02, .02, { c: C.cream, t: 'cloth', ink: 0 });
  for (let i = 0; i < 7; i++) { const y = .125 + i * .055, c = [0xc0402f, 0xe0d0aa, 0x5c8a5a][i % 3]; const g = new T.CylinderGeometry(.021, .021, .075, 5, 1, true); g.rotateX(Math.PI / 2); g.translate(-.012, y, 0); f.add(g, { c, hull: 0, ink: .003, ang: 80, gloss: 1 }); for (const k of [-1, 1]) { const h = new T.ConeGeometry(.026, .034, 3, 1, true); h.rotateX(-k * Math.PI / 2); h.translate(-.012, y, k * .05); f.add(h, { c, ink: 0 }); } }

  // from the garage: a gauge for how hot the sweets are, and the hall light that flickers with every stitch
  B.box(.05, .11, .515, .56, -.4, -.34, { ...iron, ink: .004 }); gauge(P, 'dial', { at: [.08, .615, -.39], rot: [.35, Math.PI, 0], r: .066, parent: 'body' }); bulb(P, 'bulb', { at: [-.02, .515, -.385], r: .028, parent: 'body' });
  // two old tins with the ammunition; the front one is what he swaps
  const t = P.part('tin', { at: [0, 0, 0], parent: 'body', mat: 'metal', hp: 20 });
  t.box(-.15, .15, .02, .2, -.13, .15, { c: 0xb88440, t: 'metal', ink }); t.box(-.156, .156, .15, .18, -.136, .156, { c: 0x8a7a4a, t: 'metal', ink: .004 }); t.quad([-.1525, .035, -.1], [-.1525, .035, .12], [-.1525, .145, .12], [-.1525, .145, -.1], pl('wrap', { uv: [.02, .35, .98, .85] })); for (const x of [-.12, .12]) t.box(x - .02, x + .02, 0, .02, -.12, .14, { c: C.dark, ink: 0 });
  t.box(-.155, -.13, .17, .25, .02, .1, { c: 0x8a7a4a, t: 'metal', ink: .004 });
  B.box(-.12, .12, .02, .2, -.4, -.15, { ...red, c: 0x9a3c2e, ink }); for (let i = 0; i < 5; i++) B.quad([-.122, .06 + i * .024, -.35], [-.122, .06 + i * .024, -.2], [-.122, .072 + i * .024, -.2], [-.122, .072 + i * .024, -.35], { c: 0x1d1a14, ink: 0 }); for (const x of [-.1, .1]) B.box(x - .02, x + .02, 0, .02, -.39, -.16, { c: C.dark, ink: 0 });

  P.box(-.3, .3, 0, .85, -.55, .95);
  P.spot('grip', [0.085, .335, -.53]); P.spot('second', [.47, .56, 0], [0, 0, -Math.PI / 2]); P.spot('muzzle', [0, Y + R, .92]); P.spot('eject', [-.2, .52, .06]); P.spot('strapA', [-.14, .46, .07]); P.spot('strapB', [-.15, .4, -.38]);
  let v = 0, turn = 0, stitch = 0, heat = 0;
  return {
    acts: {
      // 1 = folded: the head sinks into the cabinet and the canes slide back; run it backwards to take the gun out
      stow: { time: .75, beats: [.2, .5, .88], move(k, p) { const o = 1 - k, q = .62 + .38 * at(o, .28, .4); p.spin.scale.set(q, q, 1); p.head.position.y = .515 - .375 * (1 - over(at(o, .03, .28), 2.6)); p.spin.position.z = -.4 * (1 - over(at(o, .3, .58), 1.9)); p.tips.position.z = -.38 * (1 - over(at(o, .64, .95), 2.2)); } },
      fire: { time: .5, move() {} },
      // tin drops, a new one is slapped in from below, one turn of the hand wheel by hand
      reload: { time: 1.5, move(k, p) { const d = hump(k, .06, .3, .42, .62); p.tin.position.y = -.34 * d; p.tin.position.x = -.16 * d; p.tin.rotation.z = .35 * hump(k, .06, .34, .4, .6); p.body.rotation.z = -.12 * hump(k, 0, .12, .66, .85) + .05 * hump(k, .6, .64, .66, .8); p.wheel.rotation.z = turn * 1.7 - 6.2832 * out3(at(k, .72, .98)); } },
    },
    step(dt, t, p, st) { once(st, 'reload'); const on = st.fire.to && st.stow.k === 0 ? 1 : 0; v += (on - v) * (1 - Math.exp(-(on ? 5 : 1.6) * dt)); if (v < .002) v = 0; turn += v * 17 * dt; stitch += v * 17 * 6 / 6.2832 * dt; const f = stitch % 1, hot = on && v > .7 ? 1 : 0, kick = hot * (1 - f) ** 2;
      heat += ((on ? 1 : 0) - heat) * (1 - Math.exp(-(on ? .7 : .4) * dt)); p.dialhand.rotation.z = 2.2 - 4 * Math.min(1, .15 * v + .85 * heat) + (Math.sin(t * 51) * .14 + Math.sin(t * 29) * .1) * v; p.bulblit.visible = v > .1 && (f < .62 || heat > .8);
      p.spin.rotation.z = turn; if (!st.reload.k) p.wheel.rotation.z = turn * 1.7; p.needle.position.y = .045 * Math.cos(f * 6.2832) * (v > .05 ? 1 : 0); p.belt.position.y = .055 * (hot ? out3(c01(f * 1.6)) : 0) * 1; p.body.position.z = -.05 * kick; if (!st.reload.k) { p.body.rotation.z = Math.sin(t * 61) * .016 * v; p.tin.rotation.z = Math.sin(t * 47) * .012 * v; } p.head.rotation.x = Math.sin(t * 73) * .01 * v; },
  };
}
