// WREATH LAUNCHER: a rain barrel on a red sledge that throws Christmas wreaths. They land over people's heads and shoulders and hold their arms. Three more wait on the barrel like rings on a stick.
// Bulky side outside (-x), belly side flat, as on the other hip guns.
// Sounds needed: deep barrel thump, rustle of fir, wreath sliding forward, ratchet. Effects needed: a few needles and berries at `muzzle`, a tail of needles behind the flying wreath.
import * as T from 'three';
import { rnd } from '../../pieces/corner/build.js';
import { C, pl, rod, post, disc, ring, ball, strap, bow, bolts, gear, at, over, out3, in2, hump, once, c01 } from './bits.js';
const iron = { c: 0x94917a, t: 'metal' }, red = { c: 0xb84634, t: 'metal' }, brass = { c: C.brass, t: 'metal' }, ink = .006, X = Math.PI / 2, Y = .38;
// a wreath round the z axis, rag-edged. full = berries, cones and hard outline
export function wreath(B, R, r, seed, full = true, seg = 18, sides = 7) {
  const g = new T.TorusGeometry(R, r, sides, seg), q = g.attributes.position, h = rnd(seed), k = Array.from({ length: seg * sides }, () => 1 + (h() - .35) * .42), v = new T.Vector3();
  for (let i = 0; i < q.count; i++) { const j = Math.floor(i / (seg + 1)) % sides, a = i % (seg + 1) % seg, u = a / seg * 6.28318, c = [Math.cos(u) * R, Math.sin(u) * R], m = k[j * seg + a]; v.fromBufferAttribute(q, i); q.setXYZ(i, c[0] + (v.x - c[0]) * m, c[1] + (v.y - c[1]) * m, v.z * m); }
  const f = g.toNonIndexed(); f.computeVertexNormals(); const u = f.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), u.getY(i)); B.add(f, pl('fir', { hull: 1, uv: [0, 0, 1, .55], ink: full ? .005 : 0, ang: 62 }));
  if (full) for (let i = 0; i < 6; i++) { const a = i * 1.047 + .5 + h() * .3; if (Math.abs(a - 4.71) < .4) continue; for (let j = 0; j < 2; j++) ball(B, Math.cos(a + j * .13) * (R + (j - .5) * r * .6), Math.sin(a + j * .13) * (R + (j - .5) * r * .6), r * 1.02, .019, { c: i % 2 ? 0xc8402e : 0xd8a03a, hull: 0, gloss: .6 }, 6, 4); }
}
export function wreathLauncher(P) {
  const B = P.part('body', { mat: 'wood', hp: 60 });
  B.box(-.16, .13, .02, .13, -.36, .22, { ...red, ink }); for (const z of [-.365, .185]) B.box(-.166, .136, .015, .136, z, z + .04, { ...iron, ink: .004 }); for (const x of [-.13, .07]) B.box(x, x + .05, 0, .02, -.34, .2, { c: C.dark, ink: 0 }); B.quad([-.162, .03, -.32], [-.162, .03, .18], [-.162, .12, .18], [-.162, .12, -.32], pl('scroll', { uv: [0, .06, 1, .94] }));
  for (const x of [-.19, .165]) B.prism([[-.13, .1], [.11, .1], [.055, .4], [.03, .43], [-.03, .43], [-.055, .4]].map(([z, y]) => [-z, y]), x, x + .025, { ...iron, c: 0xb0a582, ink, shape: g => g.rotateY(X) }); bolts(B, [[-.2, Y, 0], [.198, Y, 0]], .036);
  // hands
  B.box(-.04, .04, .43, .465, -.62, -.36, { ...iron, ink }); B.box(-.045, .045, .12, .16, -.62, -.34, { ...iron, ink }); B.box(-.045, .045, .15, .45, -.4, -.36, { ...iron, ink }); post(B, 0, -.575, .155, .435, .043, { c: C.wood, t: 'wood' }, 9); B.box(-.012, .012, .32, .38, -.53, -.47, { c: C.red, ink: .003 });
  B.pipe([[.18, .2, .1], [.2, .3, .16]], .02, iron, 6); { const g = new T.CylinderGeometry(.042, .042, .17, 9); g.rotateZ(X); g.translate(.29, .3, .16); B.add(g, { c: C.wood, t: 'wood', hull: 1, ink: 0 }); }
  // three lengths of barrel that go into each other
  const a = P.part('barrel', { at: [0, Y, 0], parent: 'body', mat: 'metal', hp: 40 }); rod(a, 0, 0, -.32, .06, .15, { c: 0x5f7a72, t: 'metal' }, 15, .15, true); disc(a, 0, 0, -.318, .15, iron, 15); ball(a, 0, 0, -.318, .06, brass, 9, 5, [1, 1, .6]); rod(a, 0, 0, -.29, -.25, .16, brass, 15, .16, true); rod(a, 0, 0, .02, .065, .16, brass, 15, .16, true);
  a.quad([-.152, -.045, -.2], [-.152, -.045, -.02], [-.152, .045, -.02], [-.152, .045, -.2], pl('band', { uv: [.1, .28, .6, .72] })); a.pipe([[-.03, .155, -.14], [-.03, .215, -.12], [-.03, .215, .0], [-.03, .155, .02]], .014, iron, 5);
  const b = P.part('barrel2', { at: [0, 0, 0], parent: 'barrel', mat: 'metal', hp: 30 }); rod(b, 0, 0, .04, .3, .135, { c: 0xc89a3e, t: 'metal' }, 15, .135, true); rod(b, 0, 0, .27, .305, .144, iron, 15, .144, true);
  const c = P.part('barrel3', { at: [0, 0, 0], parent: 'barrel2', mat: 'metal', hp: 30 }); rod(c, 0, 0, .28, .5, .12, { c: 0x5f7a72, t: 'metal' }, 15, .135, true); disc(c, 0, 0, .4, .124, { c: 0x14150f }, 13); ring(c, 0, 0, .5, .133, .013, brass, 15, 4);
  const w = P.part('wreath', { at: [0, Y, .5], parent: 'body', mat: 'cloth', hp: 5 }); wreath(w, .165, .07, 4); w.push(0, -.15, .085, 0, -.35); bow(w, .165, { c: 0xe0604a }); w.pop();
  // the ones that wait, on the barrel, pushed by a spring plate
  const m = P.part('spare', { at: [0, Y, 0], parent: 'body', mat: 'cloth', hp: 5 }); for (const [z, s] of [[-.02, 9], [.085, 12]]) { m.push(0, 0, z, 0, 0, s); wreath(m, .178, .045, s, false, 13, 5); m.pop(); }
  P.box(-.24, .24, 0, .66, -.62, .62); P.spot('grip', [0, .3, -.575]); P.spot('second', [.29, .3, .16], [0, 0, -X]); P.spot('muzzle', [0, Y, .56]); P.spot('strapA', [-.16, .13, .2]); P.spot('strapB', [-.16, .13, -.34]);
  let s = 0, sv = 0;
  return { acts: {
    stow: { time: .5, move(k, p) { const e = i => over(at(1 - k, i * .16, .55 + i * .16), 1.5); p.barrel3.position.z = -.24 * (1 - e(2)); p.barrel2.position.z = -.22 * (1 - e(1)); } },
    fire: { time: .7, move() {} }, reload: { time: .9, move() {} } },
    step(dt, t, p, st) { const f = st.fire.k, r = st.reload.k, e = 1 - st.stow.k; if (st.reload.to && f) st.fire.k = st.fire.to = 0; once(st, 'reload'); const go = f > 0 && st.fire.to, kick = go ? hump(f, 0, .05, .1, .8) : 0; if (!st.stow.k) { p.barrel.position.z = -.09 * kick; p.barrel2.position.z = -.05 * kick; } p.body.position.z = -.03 * kick; p.body.rotation.x = -.1 * kick;
      const z0 = .5 - .46 * st.stow.k, W = p.wreath; W.scale.setScalar(1 - .1 * st.stow.k); if (r > 0) { const q = at(r, .1, .8); W.visible = true; W.position.set(0, Y, .1 + (z0 - .1) * over(q, 1.6)); W.rotation.z = -3 * (1 - q); } else { W.visible = f < .6; W.position.set(0, Y + (go ? .1 * f : 0), z0 + (go ? f * 5.5 : 0)); W.rotation.set(0, 0, go ? f * 9 : 0); }
      sv += ((go ? 50 * hump(f, 0, .04, .05, .1) : 0) - s * 300 - sv * 8) * Math.min(dt, .03); s += sv * Math.min(dt, .03); p.spare.position.z = -.0 - Math.min(.05, Math.abs(s)) - .1 * st.stow.k * 0; p.spare.rotation.z = s * .8; } };
}
