// WREATH LAUNCHER: a rain barrel on a red sledge that throws Christmas wreaths. They land over people's heads and shoulders and hold their arms. One more waits on the barrel like a ring on a stick.
// Bulky side outside (-x), belly side flat, as on the other hip guns.
// Sounds needed: deep barrel thump, rustle of fir, wreath sliding forward, ratchet. Effects needed: a few needles and berries at `muzzle`, a tail of needles behind the flying wreath.
import * as T from 'three';
import { rnd } from '../../pieces/corner/build.js';
import { C, pl, rod, post, disc, ring, ball, strap, bow, bolts, gear, at, over, out3, in2, hump, once, c01 } from './bits.js';
const iron = { c: 0x94917a, t: 'metal' }, red = { c: 0xb84634, t: 'metal' }, brass = { c: C.brass, t: 'metal' }, ink = .006, X = Math.PI / 2, Y = .43;
// a wreath round the z axis, rag-edged. full = berries, cones and hard outline
export function wreath(B, R, r, seed, full = true, seg = 18, sides = 7) {
  const g = new T.TorusGeometry(R, r, sides, seg), q = g.attributes.position, h = rnd(seed), k = Array.from({ length: seg * sides }, () => 1 + (h() - .35) * .42), v = new T.Vector3();
  for (let i = 0; i < q.count; i++) { const j = Math.floor(i / (seg + 1)) % sides, a = i % (seg + 1) % seg, u = a / seg * 6.28318, c = [Math.cos(u) * R, Math.sin(u) * R], m = k[j * seg + a]; v.fromBufferAttribute(q, i); q.setXYZ(i, c[0] + (v.x - c[0]) * m, c[1] + (v.y - c[1]) * m, v.z * m); }
  const f = g.toNonIndexed(); f.computeVertexNormals(); const u = f.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), u.getY(i)); B.add(f, pl('fir', { hull: 1, uv: [0, 0, 1, .55], ink: full ? .005 : 0, ang: 62 }));
  if (full) for (let i = 0; i < 6; i++) { const a = i * 1.047 + .5 + h() * .3; if (Math.abs(a - 4.71) < .4) continue; for (let j = 0; j < 2; j++) ball(B, Math.cos(a + j * .13) * (R + (j - .5) * r * .6), Math.sin(a + j * .13) * (R + (j - .5) * r * .6), r * 1.02, .019, { c: i % 2 ? 0xc8402e : 0xd8a03a, hull: 0, gloss: .6 }, 6, 4); }
}
export function wreathLauncher(P) {
  const B = P.part('body', { mat: 'wood', hp: 60 });
  B.box(-.23, .23, .02, .13, -.3, .22, { ...red, ink }); for (const z of [-.305, .185]) B.box(-.236, .236, .015, .136, z, z + .04, { ...iron, ink: .004 }); for (const x of [-.2, .15]) B.box(x, x + .05, 0, .02, -.28, .2, { c: C.dark, ink: 0 }); B.quad([-.232, .03, -.26], [-.232, .03, .18], [-.232, .12, .18], [-.232, .12, -.26], pl('scroll', { uv: [0, .06, 1, .94] }));
  for (const x of [-.255, .23]) B.prism([[-.14, .06], [.12, .06], [.06, .45], [.035, .49], [-.035, .49], [-.06, .45]].map(([z, y]) => [-z, y]), x, x + .025, { ...iron, c: 0xb0a582, ink, shape: g => g.rotateY(X) }); bolts(B, [[-.262, Y, 0], [.262, Y, 0]], .05);
  // hands
  B.box(0.09, 0.17, .43, .465, -.62, -.3, { ...iron, ink }); B.box(0.085, 0.175, .12, .16, -.62, -.34, { ...iron, ink }); B.box(0.085, 0.175, .15, .45, -.4, -.355, { ...iron, ink }); post(B, 0.13, -.575, .155, .435, .043, { c: C.wood, t: 'wood' }, 9); B.box(0.118, 0.142, .32, .38, -.53, -.47, { c: C.red, ink: .003 });
  B.pipe([[.25, .4, .03], [.31, .5, -.02], [.42, .5, -.02]], .02, iron, 6); { const g = new T.CylinderGeometry(.042, .042, .17, 9); g.rotateZ(X); g.translate(.51, .5, -.02); B.add(g, { c: C.wood, t: 'wood', hull: 1, ink: 0 }); }
  // the barrel: fat and short, two lengths that go into each other
  const teal = { c: 0x5f7a72, t: 'metal' }, a = P.part('barrel', { at: [0, Y, 0], parent: 'body', mat: 'metal', hp: 40 }); rod(a, 0, 0, -.34, .08, .2, teal, 17, .2, true); disc(a, 0, 0, -.338, .2, iron, 17); ball(a, 0, 0, -.338, .1, { c: 0x6f7265, t: 'metal' }, 10, 5, [1, 1, .5]); for (const [z0, z1] of [[-.345, -.3], [-.15, -.115], [.04, .085]]) rod(a, 0, 0, z0, z1, .211, brass, 17, .211, true);
  bolts(a, Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.047 + .5) * .168, Math.sin(i * 1.047 + .5) * .168, -.342]), .013); a.quad([-.203, -.05, -.29], [-.203, -.05, -.16], [-.203, .05, -.16], [-.203, .05, -.29], pl('band', { uv: [.1, .28, .5, .72] })); a.pipe([[-.03, .2, -.3], [-.03, .27, -.27], [-.03, .27, -.15], [-.03, .2, -.12]], .016, iron, 5);
  const b = P.part('barrel2', { at: [0, 0, 0], parent: 'barrel', mat: 'metal', hp: 30 }); rod(b, 0, 0, .05, .24, .188, { c: 0xc89a3e, t: 'metal' }, 17, .188, true); rod(b, 0, 0, .2, .235, .196, iron, 17, .196, true);
  const c = P.part('barrel3', { at: [0, 0, 0], parent: 'barrel2', mat: 'metal', hp: 30 }); rod(c, 0, 0, .22, .4, .18, teal, 17, .222, true); disc(c, 0, 0, .26, .18, { c: 0x14150f }, 15); { const g = new T.CylinderGeometry(.214, .176, .14, 17, 1, true); g.rotateX(X); g.translate(0, 0, .33); c.add(g, { c: 0x24261e, ink: 0 }); } ring(c, 0, 0, .4, .22, .015, brass, 17, 4);
  // as big as the mouth
  const w = P.part('wreath', { at: [0, Y, .42], parent: 'body', mat: 'cloth', hp: 5 }); wreath(w, .205, .085, 4, true, 20); w.push(0, -.19, .1, 0, -.35); bow(w, .19, { c: 0xe0604a }); w.pop();
  // the one that waits, on the barrel, pushed by a spring plate
  const m = P.part('spare', { at: [0, Y, 0], parent: 'body', mat: 'cloth', hp: 5 }); wreath(m, .232, .046, 9, false, 15, 5);
  P.box(-.3, .3, 0, .74, -.62, .52); P.spot('grip', [0.13, .3, -.575]); P.spot('second', [.51, .5, -.02], [0, 0, -X]); P.spot('muzzle', [0, Y, .46]); P.spot('strapA', [-.16, .13, .2]); P.spot('strapB', [-.16, .13, -.34]);
  let s = 0, sv = 0;
  return { acts: {
    stow: { time: .5, move(k, p) { const e = i => over(at(1 - k, i * .16, .55 + i * .16), 1.5); p.barrel3.position.z = -.17 * (1 - e(2)); p.barrel2.position.z = -.14 * (1 - e(1)); } },
    fire: { time: .7, move() {} }, reload: { time: .9, move() {} } },
    step(dt, t, p, st) { const f = st.fire.k, r = st.reload.k, e = 1 - st.stow.k; if (st.reload.to && f) st.fire.k = st.fire.to = 0; once(st, 'reload'); const go = f > 0 && st.fire.to, kick = go ? hump(f, 0, .05, .1, .8) : 0; if (!st.stow.k) { p.barrel.position.z = -.09 * kick; p.barrel2.position.z = -.05 * kick; } p.body.position.z = -.03 * kick; p.body.rotation.x = -.1 * kick;
      const z0 = .42 - .3 * st.stow.k, W = p.wreath; W.scale.setScalar(1 - .1 * st.stow.k); if (r > 0) { const q = at(r, .1, .8); W.visible = true; W.position.set(0, Y, .1 + (z0 - .1) * over(q, 1.6)); W.rotation.z = -3 * (1 - q); } else { W.visible = f < .6; W.position.set(0, Y + (go ? .1 * f : 0), z0 + (go ? f * 5.5 : 0)); W.rotation.set(0, 0, go ? f * 9 : 0); }
      sv += ((go ? 50 * hump(f, 0, .04, .05, .1) : 0) - s * 300 - sv * 8) * Math.min(dt, .03); s += sv * Math.min(dt, .03); p.spare.position.z = -.0 - Math.min(.05, Math.abs(s)) - .1 * st.stow.k * 0; p.spare.rotation.z = s * .8; } };
}
