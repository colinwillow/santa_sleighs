// THE NAUGHTY TOY FACTORY: planks, boiler plate and stolen wrapping paper, a saw-tooth roof under snow, two chimneys that smoke, a wind-up key that runs the works. From the front it is a face:
// two slanting windows and a jaw of a door. Inside, seen only through the door, stands the BOILER (its weak spot).
// Its measures are the game's walker hive (05d_hive HWB: 5.2 wide, 4.6 deep, 3.6 high, a door 2.1 x 2.6 in the middle of the front, +z); 05dz_toyfactory.js puts it on.
import { THREE, M, Rig, Bits, clamp, rng, expose } from '../_lib/rig.js';
import { puffs } from '../../_kit/kit.js';
const PI = Math.PI, W = 5.2, D = 4.6, H = 3.6, DW = 2.1, DH = 2.6, F = D / 2;
export const STACKS = [[-1.55, 7.35, -1.35, .5], [1.62, 6.3, -1.1, .24]];   /* the chimneys' mouths: x, y, z, radius */

function build(q) { const rig = new Rig(83, q === 'FAR' ? .2 : 0), eye = rig.lamp('eye', 0x3cf59a), fire = rig.lamp('fire', 0x46ff9a), warn = rig.lamp('warn', 0xffa030), r = rig.rnd;
  const iron = { m: M.iron, gain: 2 }, P = rig.part('walls');
  /* a wall = a boiler-plate foot, planks above */
  const wall = (w, x, z, ry) => { P.box(w, 1.05, .34, { m: M.plate, gain: 1.5, tile: 1.05, at: [x, .52, z], rot: [0, ry, 0], bevel: .05 }).box(w - .08, H - 1.05, .28, { m: M.wood, tile: 1.1, at: [x, 1.05 + (H - 1.05) / 2, z], rot: [0, ry, 0], bevel: .03 }); };
  wall(W, 0, -F + .17, 0); wall(D - .5, -W / 2 + .17, 0, PI / 2); wall(D - .5, W / 2 - .17, 0, PI / 2); const sw = (W - DW) / 2; for (const s of [-1, 1]) wall(sw, s * (DW / 2 + sw / 2), F - .17, 0);
  P.box(DW + .3, H - DH, .3, { m: M.wood, tile: 1.1, at: [0, DH + (H - DH) / 2, F - .17], bevel: .03 });
  /* corner posts, a belt of iron, riveted */
  for (const x of [-1, 1]) for (const z of [-1, 1]) P.box(.34, H + .1, .34, { m: M.plate, gain: 1.6, tile: .7, at: [x * (W / 2 - .08), H / 2, z * (F - .08)], bevel: .05 });
  for (const s of [-1, 1]) P.box(.1, .16, D, { ...iron, at: [s * (W / 2 + .02), 1.12, 0], bevel: .03 }); P.box(W, .16, .1, { ...iron, at: [0, 1.12, -F - .02], bevel: .03 });
  /* patches: stolen paper and tin nailed over the holes */
  P.box(1.2, .9, .05, { m: M.stars, tile: .9, at: [W / 2 + .02, 2.55, -.9], rot: [0, PI / 2, .12], bevel: .015 }).box(.8, 1.0, .05, { m: M.green, tile: .9, at: [-W / 2 - .02, 2.2, 1.0], rot: [0, PI / 2, -.14], bevel: .015 }).box(1.4, .8, .05, { m: M.stars, tile: 1, at: [.8, 2.4, -F - .02], rot: [0, 0, .1], bevel: .015 }).box(.9, .9, .05, { m: M.tin, tile: .9, at: [-1.3, 2.1, -F - .02], rot: [0, 0, -.2], bevel: .015 });
  /* the face: two slanting windows, mint inside, iron brows */
  for (const s of [-1, 1]) { const x = s * 1.82, y = 2.3, z = F + .02, sl = [[-.5, .3], [.5, .3 - .34], [.42, -.36], [-.42, -.36]].map(([a, b]) => [a * -s, b]); P.plate(s < 0 ? sl.reverse() : sl, .06, { m: M.glass, tint: 0x24785a, at: [x, y, z], lamp: eye.idx, bevel: .01, ink: false });
    P.box(1.24, .2, .22, { ...iron, at: [x, y + .22, z + .06], rot: [0, 0, s * .325], bevel: .05 }).box(1.0, .12, .14, { ...iron, at: [x, y - .4, z + .03], bevel: .03 }); for (const k of [-.24, .02, .27]) P.box(.06, .62, .06, { ...iron, at: [x + k, y - .08, z + .05], bevel: .015 });
    P.snow(.9, .2, .1, { at: [x, y - .34, z + .06], n: 10 }); }
  /* the jaw: an iron frame, teeth from the lintel */
  for (const s of [-1, 1]) P.box(.24, DH + .2, .24, { m: M.plate, gain: 1.6, tile: .6, at: [s * (DW / 2 + .1), DH / 2, F + .04], bevel: .05 }); P.box(DW + .6, .26, .28, { m: M.plate, gain: 1.6, tile: .6, at: [0, DH + .1, F + .05], bevel: .05 });
  for (let i = 0; i < 6; i++) P.geo(new THREE.ConeGeometry(.15, .34 + (i % 2) * .08, 4).rotateX(PI), { m: M.tin, gain: 1.1, at: [(i - 2.5) * .35, DH - .16, F + .06], rot: [0, PI / 4, 0] });
  /* its warning bulbs, in cages at the door's corners */
  for (const s of [-1, 1]) P.cyl(.13, .13, .1, { ...iron, at: [s * (DW / 2 + .1), DH + .3, F + .16], seg: 8 }).ball(.12, { m: M.glass, tint: 0x9a5a20, lamp: warn.idx, ink: false, at: [s * (DW / 2 + .1), DH + .42, F + .16], seg: 9, rows: 6 });
  /* inside: a floor, a roof of dark boards seen from below */
  P.box(W - .5, .06, D - .5, { m: M.wood, tint: 0x9088a8, tile: 1.2, at: [0, .03, 0], bevel: .01 });
  /* the sign: a board, four fat letters; the S hangs by one nail */
  const S = rig.part('sign', null, [0, 3.36, F + .12]); S.box(2.5, .74, .1, { m: M.wood, tint: 0xd8c8c0, tile: .8, at: [0, .05, 0], rot: [0, 0, .035], bevel: .03 });
  const L = (P, x, bars, o = {}) => { for (const [bx, by, w, h, a = 0] of bars) P.box(w, h, .11, { m: M.red, gain: 1.6, tile: .5, at: [x + bx, .06 + by, .1], rot: [0, 0, a], bevel: .025, ...o }); };
  L(S, -.86, [[0, .19, .46, .13], [0, -.05, .14, .5]]); L(S, -.29, [[-.17, 0, .13, .5], [.17, 0, .13, .5], [0, .2, .3, .13], [0, -.2, .3, .13]]); L(S, .3, [[-.12, .14, .12, .3, .5], [.12, .14, .12, .3, -.5], [0, -.12, .13, .3]]);
  S.snow(2.5, .16, .13, { at: [0, .42, 0], rot: [0, 0, .035], n: 16 });
  const Z = rig.part('esse', 'sign', [.72, .24, .12]); L(Z, .16, [[0, -.06, .4, .12], [-.14, -.17, .12, .2], [0, -.28, .4, .12], [.14, -.39, .12, .2], [0, -.5, .4, .12]].map(b => [b[0], b[1] - .06, b[2], b[3]]));
  /* doors: plate halves with teeth down the seam */
  for (const s of [-1, 1]) { const N = rig.part(s < 0 ? 'doorL' : 'doorR', null, [s * DW / 4, DH / 2, F - .17]); N.box(DW / 2, DH, .16, { m: M.plate, gain: 1.5, tile: .9, bevel: .04 }).box(DW / 2 - .1, .34, .05, { m: M.candy, tile: .5, at: [0, -.5, .1], bevel: .012 }).box(DW / 2 - .1, .34, .05, { m: M.candy, tile: .5, at: [0, .62, .1], bevel: .012 });
    for (let i = 0; i < 5; i++) N.geo(new THREE.ConeGeometry(.17, .22, 4).rotateZ(s * PI / 2), { m: M.tin, at: [-s * (DW / 4 - .02), -1.0 + i * .5 + (s < 0 ? .25 : 0) - .1, .08], scale: [1, 1, .45] }); }
  /* the saw-tooth roof: three teeth, shingle slopes under snow, a mint skylight in each upright */
  const tw = (W + .3) / 3; rig.part('deck').box(W + .3, .22, D + .3, { m: M.plate, gain: 1.4, tile: .9, at: [0, H + .06, 0], bevel: .05 });
  for (let i = 0; i < 3; i++) { const R = rig.part('roof' + i, null, [(i - 1) * tw, H + .16, 0]), h = .98, a = Math.atan2(h, tw), l = Math.hypot(h, tw), n = 7; for (const z of [-1, 1]) R.plate([[-tw / 2, 0], [tw / 2, 0], [tw / 2 - .02, h]], .1, { m: M.wood, tile: 1, at: [0, 0, z * (F + .02)], bevel: .02 });
    R.patch(4, 8, (u, v) => [-tw / 2 + u * tw, u * h + .05, (.5 - v) * (D + .24)], { m: M.shingle, tex: (u, v) => [v * 4, u * 1.3] }); R.box(l * .8, .16, D + .12, { m: M.snow, tile: 1.2, at: [-.1 * tw, h * .42 + .13, 0], rot: [0, 0, a], bevel: .07, edge: 1.1 });
    R.snow(.3, D + .2, .13, { at: [tw / 2 - .12, h + .02, 0], n: 18 }); R.box(.06, h * .62, D * .8, { m: M.glass, tint: 0x24785a, lamp: eye.idx, at: [tw / 2 + .01, h * .48, 0], bevel: .01, ink: false }); for (let k = 0; k <= n; k++) R.box(.09, h * .8, .07, { ...iron, at: [tw / 2 + .03, h * .48, (k / n - .5) * D * .82], bevel: .015 }); }
  /* the big stack: riveted drums, each a little askew, a candy ring near the top, a crown of soot */
  const C = rig.part('stack', null, [STACKS[0][0], H, STACKS[0][2]]); for (let i = 0; i < 4; i++) { const y = .45 + i * .93, x = [0, .05, -.03, .04][i], k = .6 - i * .035; C.cyl(k, k - .02, .96, { m: i === 2 ? M.candy : M.plate, gain: i === 2 ? 1 : 1.6, tile: .8, at: [x, y, 0], rot: [0, i, [0, .03, -.035, .02][i]], seg: 12 }).ring(k, .055, { ...iron, at: [x, y + .47, 0], rot: [PI / 2, 0, 0], seg: 14 }); }
  C.cyl(.52, .6, .22, { ...iron, at: [.03, 3.72, 0], seg: 12 }).cyl(.42, .42, .06, { m: M.coal, at: [.03, 3.82, 0], seg: 10 }); C.snow(.7, .5, .12, { at: [.42, .95, .3], n: 9 });
  /* the crooked one: a stove pipe with a tin hat */
  const K = rig.part('pipe', null, [STACKS[1][0], H, STACKS[1][2]]); K.tube([[0, 0, 0], [0, 1.0, 0], [.18, 1.45, 0], [-.06, 1.9, 0], [0, 2.6, 0]], .2, { m: M.tin, tile: .7, seg: 14, sides: 9 }).geo(new THREE.ConeGeometry(.42, .3, 9, 1, true), { m: M.red, gain: 1.4, at: [0, 2.92, 0], rot: [.1, 0, .16] }); for (const s of [-1, 1]) K.box(.04, .3, .04, { ...iron, at: [s * .17, 2.7, 0], ink: false }); K.ring(.21, .045, { m: M.brass, at: [0, .95, 0], rot: [PI / 2, 0, 0], seg: 12 });
  /* the key in its side, and a chute with a parcel nobody let out */
  const Y = rig.part('key', null, [W / 2 + .1, 1.95, .75]); Y.cyl(.11, .11, .7, { m: M.brass, at: [.3, 0, 0], rot: [0, 0, PI / 2], seg: 9 }).cyl(.26, .26, .1, { m: M.brass, at: [.02, 0, 0], rot: [0, 0, PI / 2], seg: 10 }); for (const s of [-1, 1]) Y.ring(.3, .095, { m: M.brass, at: [.68, s * .34, 0], rot: [0, PI / 2, 0], seg: 14 });
  P.box(.7, .1, .9, { m: M.tin, at: [-W / 2 - .3, 1.3, -.9], rot: [0, 0, .5], bevel: .03 }); for (const z of [-1, 1]) P.box(.72, .3, .06, { m: M.tin, at: [-W / 2 - .3, 1.42, -.9 + z * .44], rot: [0, 0, .5], bevel: .02 }); P.box(.5, .44, .5, { m: M.stars, tile: .6, at: [-W / 2 - .22, 1.66, -.88], rot: [.1, .3, .5], bevel: .04 }).box(.53, .46, .09, { m: M.brass, at: [-W / 2 - .22, 1.66, -.88], rot: [.1, .3, .5], bevel: .02, ink: false });
  /* THE BOILER: a pot belly on three feet, its fire behind a round window as wide as a plate */
  const B = rig.part('boiler', null, [0, .06, -F + 1]); B.lathe([[.3, .16], [.52, .3], [.66, .75], [.66, 1.1], [.5, 1.5], [.3, 1.66], [.3, 1.72]], { m: M.plate, gain: 1.7, seg: 14 }).cyl(.24, .24, 1.9, { m: M.tin, at: [0, 2.6, -.05], seg: 9 }).ring(.62, .05, { m: M.brass, at: [0, .45, 0], rot: [PI / 2, 0, 0], seg: 16 }).ring(.54, .05, { m: M.brass, at: [0, 1.46, 0], rot: [PI / 2, 0, 0], seg: 16 });
  B.cyl(.4, .4, .12, { m: M.brass, at: [0, .95, .62], rot: [PI / 2, 0, 0], seg: 14 }).geo(new THREE.CircleGeometry(.33, 14), { m: M.glass, tint: 0x4aa078, lamp: fire.idx, ink: false, at: [0, .95, .7], uv: [.8, .8] }); for (let k = 0; k < 3; k++) B.box(.05, .7, .05, { ...iron, at: [(k - 1) * .2, .95, .72], bevel: .01 }); for (let k = 0; k < 3; k++) B.box(.12, .3, .12, { ...iron, at: [Math.sin(k * 2.09) * .4, .12, Math.cos(k * 2.09) * .4], bevel: .03 });
  /* what is left: charred rafters, a heap of coal. Folded away until then */
  const X = rig.part('burnt', null, [0, H, 0]); for (let i = 0; i < 5; i++) X.box(.2, .2, D * (.4 + r() * .5), { m: M.wood, tint: 0x3a3340, tile: 1, at: [(i - 2) * 1.05, .02 - r() * .25, (r() - .5) * 1.2], rot: [(r() - .5) * .5, (r() - .5) * .3, 0], bevel: .04 }); for (let i = 0; i < 4; i++) X.box(.16, .9 + r() * .5, .16, { m: M.wood, tint: 0x3a3340, at: [(i - 1.5) * 1.5, .35, (i % 2 ? 1 : -1) * (F - .3)], rot: [0, 0, (r() - .5) * .7], bevel: .04 });
  rig.finish({ ink: .02, quality: q, radius: 6, center: [0, 3.4, 0], share: 'toyfactory' }); return { rig, eye, fire, warn }; }

export async function make(ctx = {}) {
  const { rig, eye, fire, warn } = build(ctx.quality), b = rig.bones, bits = new Bits(rig), r = rng(4), own = ctx.puff ? null : puffs({ max: 48, floor: 0 }); if (own) rig.root.add(own.root);
  let T = 0, t = 0, open = 0, want = 0, lamps = 0, flash = 0, jolt = 0, busy = 0, dead = false, demo = true, smoke = 0, key = 0, thump = 0; const FLY = ['doorL', 'doorR', 'sign', 'deck', 'roof0', 'roof1', 'roof2', 'stack', 'pipe', 'key', 'boiler'];
  const seat = () => { b.burnt.scale.setScalar(1e-4); }, out = (p, n, v, hex) => { if (ctx.puff) ctx.puff(p, v, hex, n); else own.smoke(p, 1, { dir: v, hex, size: n, speed: 1.2 }); };
  const whole = () => { bits.clear(); rig.rest(); dead = false; for (const n of FLY) b[n].scale.setScalar(1); seat(); };
  const api = { root: rig.root, parts: b, rig, moves: ['SHUT', 'WARN', 'OPEN', 'BREAK'], get state() { return dead ? 'BREAK' : open > .5 ? 'OPEN' : 'SHUT'; }, get tris() { return rig.tris; },
    play(m) { if (m === 'BREAK') return api.breakUp(); whole(); demo = true; t = m === 'WARN' ? 2 : m === 'OPEN' ? 3.1 : 0; },
    /* the game drives it: door 0..1, bulbs 0 / 1, the boiler's flash and jolt, how hard the works run */
    set(o) { demo = false; want = open = o.door; lamps = o.lamps; flash = Math.max(flash, o.flash || 0); jolt = o.jolt || 0; busy = o.busy ?? 0; },
    /* quiet = it was dead already when he got here. The game throws its own rubble: ctx.puff given = the parts just go */
    breakUp(quiet) { if (dead) return; dead = true; t = 0; b.burnt.scale.setScalar(1); if (quiet || ctx.puff) { for (const n of FLY) b[n].scale.setScalar(1e-4); return; } for (const n of FLY) { const p = b[n].position, k = 2 + r() * 2; bits.loose(b[n], [p.x * k * .7 + (r() - .5), 3 + r() * 4, p.z * k * .5 + (r() - .5)], [(r() - .5) * 5, (r() - .5) * 3, (r() - .5) * 5]); } },
    far(on) { if (rig.isFar !== on) { rig.isFar = on; rig.setFar(on, () => build('FAR').rig); } },
    hit() { flash = 1; }, tick(dt) { T += dt; t += dt; flash *= Math.exp(-9 * dt); if (own) own.tick(dt); bits.tick(dt); smoke -= dt;
      if (dead) { eye.set(0); warn.set(0); fire.set(0); if (smoke < 0 && t < 9) { smoke = .16; out([(r() - .5) * 3, 1.6 + r() * 2, (r() - .5) * 2], .5, [0, 1.2, 0], 0x3a3648); } return; }
      if (demo) { const u = t % 6; lamps = u > 2 && u < 5 ? (u < 3.1 ? +((u * 8) % 1 < .5) : 1) : 0; want = u > 3.1 && u < 5 ? 1 : 0; open += clamp(want - open, -dt / .45, dt / .45); busy = u > 2 ? 1 : .35; }
      /* the works: the key turns in clicks, every beat thumps through walls and stacks */
      thump *= Math.exp(-7 * dt); key += dt * (.9 + busy * 2.2); const st = Math.floor(key), f = clamp((key - st) / .3); if (st !== api.kb) { api.kb = st; thump = 1; } b.key.rotation.x = -(st + f * f * (3 - 2 * f)) * PI / 4;
      const o = open * DW / 2; b.doorL.position.x = -DW / 4 - o; b.doorR.position.x = DW / 4 + o; b.stack.rotation.z = .03 * Math.sin(T * 1.3) + thump * .012; b.stack.scale.set(1 + thump * .035, 1 - thump * .02, 1 + thump * .035); b.pipe.rotation.z = -.05 + .05 * Math.sin(T * 1.9) - thump * .03; b.pipe.rotation.x = .03 * Math.sin(T * 1.4); b.esse.rotation.z = -.38 + .1 * Math.sin(T * 2.1) * (1 + thump);
      for (let i = 0; i < 3; i++) b['roof' + i].scale.y = 1 + thump * .02 * (i + 1) / 2; b.boiler.position.x = (r() - .5) * jolt * .5; b.boiler.scale.set(1 + thump * .03 + flash * .06, 1, 1 + thump * .03 + flash * .06);
      eye.set(1 + .25 * Math.sin(T * 7) * Math.sin(T * 2.3) + thump * .35 + flash); fire.set(1.7 + .4 * Math.sin(T * 11) + flash * 4); warn.set(lamps ? 2.4 : .12);
      if (smoke < 0) { smoke = .32 - busy * .12; const [x, y, z, w] = STACKS[0]; out([x, y + .1, z], w * 1.5, [.25, 1.5, .1], 0x4a4560); if (st % 2) { const [X, Y, Z, w2] = STACKS[1]; out([X, Y + .3, Z], w2 * 1.5, [.2, 1, 0], 0x6a6484); } } },
    dispose() { if (own) own.root.geometry.dispose(); rig.dispose(); } };
  seat(); return expose(api); }
