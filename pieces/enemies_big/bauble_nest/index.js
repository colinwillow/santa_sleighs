// THE BAUBLE NEST: a giant ornament somebody cracked open like an egg, carried by four stolen, patched hot-air balloons with little burners. Its cracks make a face, mint light behind them.
// A hatch of four tin petals in the bottom lets the small ones out. Each balloon is a weak spot: hit, it sags and flickers; burst, its rag hangs over the rim and the bauble lists to that side.
// Its measures are the game's flyer hive (05d_hive HFB: the shell 2.3 round, open at the top, centre = the origin); 12pg_nest.js puts it on.
import { THREE, M, Rig, Bits, approach, clamp, rng, expose } from '../_lib/rig.js';
import { puffs } from '../../_kit/kit.js';
const PI = Math.PI, R0 = 2.3, UP = 1.35, LOW = 1.95, Y0 = -1.8;
/* the balloons' middles, in the shell's space, and how big they are */
export const BAL = { r: 2.45, y: 4.55, k: 1.2 }, balAt = t => { const a = (t + .5) / 4 * PI * 2; return [Math.sin(a) * BAL.r, BAL.y + (t % 2 ? .35 : -.15), Math.cos(a) * BAL.r]; };
const rad = y => R0 * Math.sqrt(Math.max(.02, 1 - (y / (y > 0 ? UP : LOW)) ** 2)), on = (a, y, o = 0) => { const r = rad(y) + o; return [Math.sin(a) * r, y, Math.cos(a) * r]; };

function build(q, high) { const rig = new Rig(97, q === 'FAR' ? .22 : 0), eye = rig.lamp('eye', 0x3cf59a), lit = [0, 1, 2, 3].map(i => rig.lamp('lit' + i, 0xffc080)), r = rig.rnd, iron = { m: M.iron, gain: 2 };
  const B = rig.part('shell', null, [0, high, 0]), jag = Array.from({ length: 48 }, (_, i) => .92 + (i % 2 ? .22 : 0) * (.5 + r() * .7) - (i % 7 === 3 ? .22 : 0)), top = u => jag[Math.round(u * 48) % 48];
  const zone = (a, b, nv, o, t = 1) => B.patch(48, nv, (u, v) => on(u * PI * 2, a(u) + (b(u) - a(u)) * v), { tex: (u, v) => [u * 12 * t, v * 1.2 * nv / 4 * t], ...o }), y = k => () => k;
  zone(y(Y0), y(-.98), 4, { m: M.candy }); zone(y(-.98), y(.5), 6, { m: M.red, gain: 1.25 }); zone(y(.5), top, 3, { m: M.stars, gain: 1.1 });
  for (const k of [-.98, .5]) B.ring(rad(k) + .01, .07, { m: M.brass, at: [0, k, 0], rot: [PI / 2, 0, 0], seg: 36 }); B.ring(rad(Y0), .1, { ...iron, at: [0, Y0, 0], rot: [PI / 2, 0, 0], seg: 24 });
  /* bent onto the shell: x runs round it, y up it, z out of it */
  const wrap = (a0, y0) => v => { const p = on(a0 + v.x / R0, y0 + v.y, .035 + v.z); v.set(...p); }, cut = (pts, a, yy, o) => B.plate(pts, .05, { m: M.glass, tint: 0x24785a, lamp: eye.idx, bevel: 0, ink: false, warp: wrap(a, yy), ...o }), rim = (pts, a, yy) => cut(pts.map(([x, z]) => [x * 1.16, z * 1.22 + (z > 0 ? .02 : -.02)]), a, yy, { m: M.coal, tint: 0x55557a, lamp: -1, ink: 1, warp: v => { v.z -= .03; wrap(a, yy)(v); } });
  /* the face, front and back: two slanting eyes and a jagged grin, broken through */
  for (const f of [0, PI]) { for (const s of [-1, 1]) { const sh = [[-.45, -.02], [.05, .1], [.42, .34], [.38, -.12], [.1, -.24], [-.2, -.2]].map(([x, z]) => [x * s, z]), P = s < 0 ? sh.reverse() : sh; rim(P, f + s * .32, .06); cut(P, f + s * .32, .06); }
    const n = 9, up = [], lo = []; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * 1.9, c = (x / .95) ** 2 * .22; up.push([x, c + (i % 2 ? .13 : -.02)]); lo.push([x, c + (i % 2 ? -.1 : -.26) * (1 - (x / 1) ** 2 * .7)]); } const G = [...lo, ...up.reverse()]; rim(G, f, -.62); cut(G, f, -.62); }
  /* cracks that run down from the broken edge */
  for (const [a, l] of [[.95, 1], [1.75, .7], [2.3, 1.15], [4.1, .8], [4.8, 1.2], [5.4, .6]]) { const L = [], Q = []; for (let i = 0; i <= 5; i++) { const x = (i % 2 ? .1 : -.08) + (r() - .5) * .08, w = .07 * (1 - i / 5.2); L.push([x - w, -i / 5 * l]); Q.push([x + w, -i / 5 * l]); } cut([...L, ...Q.reverse()], a, .88, { near: 1 }); }
  /* snow lies in the broken rim, the ornament's own cap hangs from it on a chain */
  for (const a of [.4, 1.5, 3.4, 5.2]) B.snow(.9, .34, .14, { at: on(a, .84, -.04), rot: [0, a, 0], n: 10 });
  const K = rig.part('cap', 'shell', on(2.75, .8, .08)); for (let i = 0; i < 4; i++) K.ring(.07, .02, { m: M.iron, gain: 2, at: [0, -.08 - i * .11, 0], rot: [0, i % 2 * PI / 2, 0], seg: 8, rows: 4 }); K.cyl(.42, .36, .34, { m: M.brass, at: [0, -.85, 0], seg: 14 }).ring(.42, .04, { m: M.brass, at: [0, -1.0, 0], rot: [PI / 2, 0, 0], seg: 14 }).ring(.17, .035, { m: M.brass, at: [0, -.56, 0], seg: 10 });
  /* the hatch */
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, H = rig.part('petal' + i, 'shell', [Math.sin(a) * .84, Y0 - .04, Math.cos(a) * .84], [0, a, 0]); H.plate([[-.84, 0], [.84, 0], [.06, .86], [-.06, .86]], .07, { m: M.tin, tile: .7, rot: [-PI / 2, 0, 0], bevel: .015 }).box(.5, .09, .1, { ...iron, at: [0, 0, 0], bevel: .02 }); }
  /* the balloons: eight gores each in two stolen cloths, a net rope, a tin burner. Pivot = the balloon's middle */
  const CL = [[M.red, M.glass], [M.green, M.stars], [M.candy, M.glass], [M.knit, M.green]];
  for (let t = 0; t < 4; t++) { const p = balAt(t), k = BAL.k, P = rig.part('bal' + t, 'shell', p), prof = v => { const a = v * PI * .93; return [Math.sin(a) * k * (a > PI / 2 ? 1 - .16 * ((a - PI / 2) / 1.35) ** 2 : 1), Math.cos(a) * k * (a > PI / 2 ? 1.28 : 1.04)]; };
    for (let g = 0; g < 8; g++) P.patch(3, 9, (u, v) => { const [d, h] = prof(v), a = (g + u) / 8 * PI * 2, f = 1 + .05 * Math.sin(u * PI); return [Math.sin(a) * d * f, h, Math.cos(a) * d * f]; }, { m: CL[t][g % 2], tex: (u, v) => [u * .7 + g * .3, v * 2.4], lamp: lit[t].idx, gain: 1.05, keep: true });
    P.box(.5, .42, .03, { m: [M.stars, M.red, M.green, M.stars][t], tile: .6, at: [0, .1, k * 1.05], rot: [-.02, 0, .3], bevel: .008 }).box(.42, .36, .03, { m: M.tin, tile: .6, at: [k * 1.0, .35, 0], rot: [0, PI / 2, .2], bevel: .008 });
    P.snow(1.1, 1.1, .16, { at: [0, k * .94, 0], n: 13, over: .06, drip: .2 }).ring(.27, .04, { m: M.wood, at: [0, -k * 1.24, 0], rot: [PI / 2, 0, 0], seg: 12 }).cyl(.15, .11, .22, { m: M.brass, at: [0, -k * 1.45, 0], seg: 8 }); for (let g = 0; g < 3; g++) P.cyl(.016, .016, .34, { ...iron, at: [Math.sin(g * 2.09) * .2, -k * 1.33, Math.cos(g * 2.09) * .2], seg: 4, ink: false });
    /* its rope (1 m long, pulled to length) and what is left when it burst */
    rig.part('rope' + t, 'shell').cyl(.035, .035, 1, { m: M.wood, gain: 1.3, at: [0, .5, 0], seg: 5, ink: .5, keep: true }); const an = (t + .5) / 4 * PI * 2, kn = on(an, .62, .02); B.ball(.13, { m: M.wood, gain: 1.3, at: kn, seg: 7, rows: 5 }).ring(.12, .03, { m: M.brass, at: on(an, .62, .1), rot: [0, an, 0], seg: 10 });
    const G = rig.part('rag' + t, 'shell', on(an, .7, .06), [0, an, 0]); for (let s = 0; s < 3; s++) { const w = .34 + r() * .2, l = 1.1 + r() * .9, x = (s - 1) * .42; G.patch(2, 6, (u, v) => [x + (u - .5) * w * (1 - v * .5) + Math.sin(v * 5 + s) * .08, -v * l, .12 + .1 * Math.sin(v * 4 + s * 2) + v * .1], { m: CL[t][s % 2], tex: (u, v) => [u * .5, v * 1.6] }); } }
  rig.finish({ ink: .02, quality: q, radius: 7.5, center: [0, high + 2.2, 0], share: 'baublenest' + high }); return { rig, eye, lit }; }

export async function make(ctx = {}) {
  const high = ctx.showroom === false ? 0 : 3.4, { rig, eye, lit } = build(ctx.quality, high), b = rig.bones, bits = new Bits(rig), r = rng(6), own = ctx.puff ? null : puffs({ max: 40, floor: 0 }); if (own) rig.root.add(own.root); const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V3(), C = V3(), UPV = V3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
  const N = [0, 1, 2, 3].map(t => ({ hp: 1, on: true, flash: 0, sag: 0, p: V3(...balAt(t)), k: V3(...on((t + .5) / 4 * PI * 2, .62, .1)) })); let T = 0, t = 0, hatch = 0, demo = 'HOVER', dead = false, cap = 0, y = 0, vy = 0;
  const out = (p, n, v, hex) => own ? own.smoke(p, 1, { dir: v, hex, size: n, speed: 1.2 }) : ctx.puff(p, v, hex, n);
  const pop = (i, quiet) => { const o = N[i]; if (!o.on) return; o.on = false; if (!quiet && own) for (let k = 0; k < 8; k++) out([o.p.x + (r() - .5), high + y + o.p.y + (r() - .5), o.p.z + (r() - .5)], .5, [(r() - .5) * 2, r(), (r() - .5) * 2], k % 2 ? 0xb3202e : 0xf0d8b0); }, whole = () => { bits.clear(); rig.rest(); dead = false; y = vy = 0; b.shell.rotation.set(0, 0, 0); for (const o of N) { o.on = true; o.hp = 1; o.sag = 0; } };
  const api = { root: rig.root, parts: b, rig, balloons: N, moves: ['HOVER', 'HATCH', 'POP', 'FALL'], get state() { return dead ? 'WRECK' : 'HOVER'; }, get tris() { return rig.tris; },
    play(m) { whole(); demo = m; t = 0; }, pop, whole,
    /* the game drives it: hatch 0..1, a balloon's strength 0..1 and a flash when it is hit */
    set(o) { demo = ''; hatch = o.hatch; o.hp.forEach((h, i) => { if (h <= 0) pop(i, true); else N[i].hp = h; }); o.flash.forEach((f, i) => { if (f) N[i].flash = 1; }); },
    wreck() { dead = true; for (let i = 0; i < 4; i++) { N[i].on = false; b['petal' + i].scale.setScalar(1e-4); } }, far(on) { if (rig.isFar !== on) { rig.isFar = on; rig.setFar(on, () => build('FAR', high).rig); } },
    hit() { N[0].flash = 1; }, tick(dt) { T += dt; t += dt; if (own) own.tick(dt);
      if (demo) { const n = N.filter(o => o.on).length; hatch = demo === 'HATCH' ? clamp(Math.sin(t * 1.6) * 2) : 0; if (demo === 'POP' && t > 1 && n > 2) pop(t > 2.2 ? 1 : 0); if (demo === 'FALL') { for (let i = 0; i < 4; i++) if (t > .4 + i * .5) pop(i); }
        const L = N.reduce((s, o) => o.on ? s : A.copy(o.p).setY(0).normalize().add(s).clone(), V3()); const want = dead ? .5 : .2 * (4 - n); if (L.lengthSq() < .01) L.set(1, 0, 0); q.setFromAxisAngle(A.set(L.z, 0, -L.x).normalize(), n < 4 ? want : 0); b.shell.quaternion.slerp(q, 1 - Math.exp(-2.5 * dt));
        if (!n && !dead) { vy -= 14 * dt; y += vy * dt; if (high + y < 1.1) { y = 1.1 - high; api.wreck(); } } else if (!dead) y = Math.sin(T * 1.1) * .15 - (4 - n) * .35; b.shell.position.y = high + y; }
      eye.set(dead ? 0 : 1 + .3 * Math.sin(T * 6) * Math.sin(T * 1.7) + hatch * .9); cap = Math.sin(T * 1.7) * .16; b.cap.rotation.set(cap * .6, 0, cap);
      for (let i = 0; i < 4; i++) { const o = N[i], B = b['bal' + i], R = b['rope' + i], G = b['rag' + i]; o.flash *= Math.exp(-9 * dt); o.sag = approach(o.sag, 1 - o.hp, 6, dt); lit[i].set(o.on ? .22 + .08 * Math.sin(T * 9 + i * 2) + o.flash * 2.2 - (o.hp < .4 && Math.sin(T * 40) > 0 ? .2 : 0) : 0);
        if (!dead) { b['petal' + i].rotation.x = 0; b['petal' + i].rotation.order = 'YXZ'; b['petal' + i].rotation.y = i * PI / 2; b['petal' + i].rotation.x = -hatch * 1.35; }
        G.scale.setScalar(o.on ? 1e-4 : 1); if (!o.on) { B.scale.setScalar(1e-4); R.scale.setScalar(1e-4); G.rotation.x = .1 * Math.sin(T * 2 + i); continue; }
        const s = o.sag, w = o.flash * .12; B.scale.set(1 - s * .22 + w, 1 - s * .1 - w, 1 - s * .22 + w); B.position.set(o.p.x + .14 * Math.sin(T * .9 + i * 1.7), o.p.y - s * .5 + .1 * Math.sin(T * 1.3 + i), o.p.z + .14 * Math.cos(T * .8 + i)); B.rotation.set(.05 * Math.sin(T * .8 + i) + o.p.z * .05, i * .9, -o.p.x * .05 + s * .12 * Math.sin(T * 11));
        /* the rope, from the knot on the rim to the burner */
        A.set(0, -BAL.k * 1.55, 0).multiply(B.scale).applyEuler(B.rotation).add(B.position); R.position.copy(o.k); C.copy(A).sub(o.k); const l = C.length(); R.quaternion.setFromUnitVectors(UPV, C.divideScalar(l)); R.scale.set(1, l, 1); } },
    dispose() { if (own) own.root.geometry.dispose(); rig.dispose(); } };
  return expose(api); }
