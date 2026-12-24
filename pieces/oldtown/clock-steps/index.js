// OLD TOWN 3: THE CLOCK TOWER STEPS. 24 x 24 m, mouths south (x 3) and west (z -3); a third, north, through the tower itself.
// The stair IS the clock: twelve steps slide out of the tower's wall, one for each hour. The clock runs backwards, and with every tick the lowest step slides back in.
// At the strike all twelve shoot out: that is when you run. On the ledge a crowbar is jammed in the gears. Knock it out: the hands fly to twelve, the stair stays, the figures parade, the great doors open.
import { THREE, mergeGeometries, clamp, span, settle, ease } from '../../_kit/kit.js';
import { Town, Movers, Bulbs, Bits, townLook, townActor, settleIn, hang, noise, cutGeo, starGeo, SHAPES, drop, HUES } from '../_town/town.js';
import { house, icicles, win } from '../_town/houses.js';
import { crate, barrel, sign, lantern, lamp, pipe, Keep, aim, floor, boots, RED, CREAM, GREEN, DK, IRON } from '../_town/props.js';
const PX = -4.75, PY = 4.4; const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, TX = -3, TZ = -3.8, TB = .6, RISE = .54, FACE = V(TX, 10.4, TZ + .3), OUT = 1.45;
/* step k (1..12): six along the east side going south, then six along the front going west, over the great door */
const STEP = k => k <= 6 ? { x: OUT / 2, z: -9.3 + (k - 1) * .98, w: OUT, d: 1.0, dir: [-1, 0] } : { x: -.45 - (k - 7) * 1.0, z: TZ + OUT / 2, w: 1.02, d: OUT, dir: [0, -1] }, TOP = k => TB + RISE * k;
const HOLD = 1.2, TICK = .45, GONE = 1.4;      // all twelve stay out this long after the strike, then one goes per tick, then the wall is bare

function gear(t, r, n, th = .16) { t.cyl(r, r, th, 'brass', { rot: [PI / 2, 0, 0], seg: 18, snow: 0 }); for (let i = 0; i < n; i++) { const a = i * 2 * PI / n; t.box(r * .24, r * .2, th, 'brass', { at: [Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0], rot: [0, 0, a], c: 0, snow: 0 }); } t.ring(r * .62, .05, 'iron', { at: [0, 0, th / 2], seg: 16, rows: 5, tint: IRON, snow: 0 }); for (let i = 0; i < 4; i++) t.box(r * 1.1, r * .12, .05, 'iron', { at: [0, 0, th / 2], rot: [0, 0, i * PI / 4], c: 0, tint: IRON, snow: 0 }); t.ball(r * .16, 'iron', { at: [0, 0, th / 2 + .03], seg: 8, rows: 5, tint: IRON, snow: 0 }); }

export async function make(ctx = {}) {
  const HI = ctx.quality !== 'LOW', root = new THREE.Group(), look = townLook(), bulbs = new Bulbs(), lights = [], KP = new Keep(), F = new Town(71), M = new Town(73), K = new Town(75);
  await ctx.rest?.();
  const side = (x, z, ry, fn) => { const o = V(0, 0, -1).applyAxisAngle(V(0, 1, 0), ry); F.in([x, 0, z], [0, ry, 0]); F.def = { cut: o.toArray() }; fn(); F.def = {}; F.out(); };
  /* ---- 1. the square's houses */
  await ctx.rest?.();
  side(0, -9, 0, () => { house(F, .4, 5, 0, { floors: [3.4, 3], wall: ['plank', 'plaster'], win: [2, 2], jet: .25, lean: [.02, .01], lit: { '1,0': { wake: .8 }, attic: { wake: .8 } }, chimney: 1.2 }); house(F, 5, 9.3, -.1, { floors: [3.5, 3, 2.6], wall: ['brick', 'green', 'green'], win: [1, 2, 2], top: 'eave', rise: 2.4, lit: { '1,1': { wake: .8 }, '2,0': { wake: .7 }, '0,0': { base: .7 } }, shut: ['1,0'] }); house(F, -9.3, -6.05, 0, { floors: [3.6, 3.2], wall: ['brick', 'plaster'], win: [1, 1], top: 'eave', rise: 2.6, lit: { '1,0': { wake: .8 } } }); });
  await ctx.rest?.();
  side(9, 0, -PI / 2, () => { house(F, -9.3, -3.6, -.1, { floors: [3.3, 2.9], wall: ['brick', 'plaster'], win: [2, 2], jet: .3, lean: [.03, .01], lit: { '1,0': { wake: .8 }, attic: { wake: .7 } }, shut: ['1,1'], chimney: -1.4 }); house(F, -3.6, 2.4, 0, { floors: [3.4, 3, 2.8], wall: ['plaster', 'brick', 'brick'], timber: false, win: [2, 3, 2], door: -1.7, top: 'step', steps: 4, lit: { '1,1': { wake: .9 }, '2,0': { wake: .8 }, '0,1': { base: .8 } }, board: ['1,2'] }); house(F, 2.4, 9.3, -.15, { floors: [3.2, 2.8], wall: ['red', 'plaster'], win: [2, 3], top: 'eave', rise: 2.8, dormer: .6, lit: { '1,1': { wake: .8 }, dormer: { wake: .9 } }, chimney: -2 }); });
  await ctx.rest?.();
  side(0, 9, PI, () => { house(F, -9.3, -6, 0, { floors: [3.4, 3], wall: ['brick', 'plaster'], win: [1, 1], top: 'eave', rise: 2.6, lit: { '1,0': { wake: .8 } } }); house(F, 0, 5, 0, { floors: [3.3, 2.8], wall: ['plaster', 'red'], win: [2, 2], door: 1.6, jet: .25, lit: { '1,0': { wake: .8 }, '0,0': { wake: .6 } }, lean: [.02, 0], chimney: 1.3 }); house(F, 5, 9.3, -.1, { floors: [3.5, 3, 2.4], wall: 'brick', timber: false, tint: 0xd0c0d8, win: [1, 2, 2], top: 'eave', rise: 2.3, lit: { '2,1': { wake: .8 } } }); });
  await ctx.rest?.();
  side(-9, 0, PI / 2, () => { house(F, -9.3, -4.4, 0, { floors: [3.4, 2.9], wall: ['green', 'plaster'], win: [2, 2], jet: .3, lit: { '1,1': { wake: .8 }, attic: { wake: .8 } }, lean: [.03, -.01] }); house(F, -4.4, 0, -.1, { floors: [3.4, 3, 2.5], wall: ['brick', 'plaster', 'plaster'], win: [1, 1, 1], top: 'eave', rise: 2.2, lit: { '2,0': { wake: .8 }, '1,0': { wake: .6 } }, board: ['0,0'] }); house(F, 6, 9.3, 0, { floors: [3.6, 3.2], wall: ['brick', 'plaster'], win: [0, 1], top: 'eave', rise: 2.6 }); });
  await ctx.rest?.();
  F.def = {}; KP.gate(K, F, 3, 9, PI, 'plaster'); KP.gate(K, F, -9, -3, PI / 2, 'red');
  await ctx.rest?.();
  KP.box(5, 0, -10.6, 10, 9, 3.2).box(-8, 0, -10.6, 3.9, 9, 3.2).box(10.6, 0, 0, 3.2, 9, 24).box(-4.9, 0, 10.6, 9.8, 9, 3.2).box(8.9, 0, 10.6, 5.8, 9, 3.2).box(-10.6, 0, 4.9, 3.2, 9, 9.8).box(-10.6, 0, -8.9, 3.2, 9, 5.8);
  /* ---- 2. the ground */
  await ctx.rest?.();
  const inTower = (x, z) => x > -5.9 && x < -.1 && z < TZ - .1, inside = (x, z) => (Math.abs(x) < 9.2 && Math.abs(z) < 9.2 && !inTower(x, z)) || (x > -.2 && x < 6.2 && z > 9) || (z > -6.2 && z < .2 && x < -9), lift = (x, z) => { const e = Math.min(9 - Math.abs(x), 9 - Math.abs(z)), m = Math.min(clamp((Math.abs(x - 3) - 2.4) / 1.2 + (z < 5 ? 1 : 0)), clamp((Math.abs(z + 3) - 2.4) / 1.2 + (x > -5 ? 1 : 0))); return m * clamp(1 - e / 1.6) * .32 * noise(x * .8 + 9, z * .8) + .05 * noise(x, z) * clamp((11.5 - Math.max(Math.abs(x), Math.abs(z))) * 2); };
  await ctx.rest?.();
  const G = new Town(5); floor(G, 24, 24, inside, (x, z) => Math.max(clamp(1 - Math.abs(Math.hypot(x - 2.8, z - 2) - 3.7) / 1.8), clamp(1 - Math.abs(x - 3) / 2.2) * (z > 4 ? 1 : 0), clamp(1 - Math.abs(z + 2 - x * .15) / 2) * (x < 0 ? 1 : 0)), lift, noise);
  await ctx.rest?.();
  boots(G, [[3.4, 11.4], [4.6, 7], [6.7, 3], [5.6, -2.6], [3.2, -6], [2.2, -8.6]], lift);
  /* ---- 3. the tower */
  await ctx.rest?.();
  const tw = (w, h, d, tile, at, o = {}) => M.box(w, h, d, tile, { at, c: 0, j: 0, grain: 0, snow: 0, ...o });
  // terrace with two broad steps in front of the door
  await ctx.rest?.();
  for (const [y, g] of [[.3, .9], [.6, .3]]) { M.box(4.2 + g * 2, .3, 1.5 + g, 'cobble', { at: [TX, y - .15, TZ + (1.5 + g) / 2 - .1], snow: .62, tint: 0xe0d8f0 }); KP.box(TX, 0, TZ + (1.5 + g) / 2 - .1, 4.2 + g * 2, y, 1.5 + g); }
  await ctx.rest?.();
  tw(1.5, 4, .7, 'brick', [TX - 2.25, 2, TZ - .35]); tw(1.5, 4, .7, 'brick', [TX + 2.25, 2, TZ - .35]); for (const s of [-1, 1]) { tw(.1, 4, 6, 'brick', [TX + s * 2.97, 2, TZ - 3]); tw(.1, 3.6, 5.4, 'plank', [TX + s * 1.5, 2.2, TZ - 3.3], { grain: 2 }); }
  await ctx.rest?.();
  tw(3, .5, 8, 'plank', [TX, .35, TZ - 4], { snow: .1, grain: 2 }); tw(3.1, .16, 6, 'plank', [TX, 3.95, TZ - 3], { grain: 0 }); for (let i = 0; i < 3; i++) M.box(3.0, .24, .24, 'bare', { at: [TX, 3.75, TZ - 1.2 - i * 1.9], tint: DK });
  await ctx.rest?.();
  for (const s of [-1, 1]) { M.box(.34, 3.5, .5, 'bare', { at: [TX + s * 1.55, 2.2, TZ + .1], tint: DK }); M.beam([TX + s * 1.5, 3.0, TZ + .14], [TX + s * .7, 3.9, TZ + .14], .26, .3, 'bare', { tint: DK }); } M.box(3.7, .4, .56, 'bare', { at: [TX, 4.02, TZ + .1], tint: DK });
  await ctx.rest?.();
  M.wall(6, 4.4, 6, 'brick', { at: [TX, 6.2, TZ - 3], grain: 0, snow: 0 }); M.box(6.4, .34, 6.3, 'bare', { at: [TX, 8.35, TZ - 2.95], tint: DK, snow: .8 }); M.wall(6, 5.4, 6, 'plaster', { at: [TX, 11.1, TZ - 3], grain: 0, snow: 0 }); M.box(6.6, .34, 6.5, 'bare', { at: [TX, 13.75, TZ - 2.95], tint: DK, snow: .8 });
  await ctx.rest?.();
  for (const s of [-1, 1]) { for (const z of [TZ + .06, TZ - 5.9]) M.box(.34, 5.3, .3, 'bare', { at: [TX + s * 2.9, 11.1, z], tint: DK, c: .04 }); M.beam([TX + s * 2.8, 8.6, TZ + .05], [TX + s * 1.9, 10, TZ + .05], .2, .14, 'bare', { tint: DK, c: 0 }); M.beam([TX + s * 2.8, 13.5, TZ + .05], [TX + s * 1.9, 12.4, TZ + .05], .2, .14, 'bare', { tint: DK, c: 0 }); M.in([TX + s * 3, 0, TZ - 3], [0, s * PI / 2, 0]); win(M, 0, 11, .05, { wake: .9, ww: 1.2, hh: 1.8 }); M.beam([-2.8, 8.6, .04], [-1.2, 13.5, .04], .18, .12, 'bare', { tint: DK, c: 0 }); M.beam([2.8, 8.6, .04], [1.2, 13.5, .04], .18, .12, 'bare', { tint: DK, c: 0 }); M.out(); }
  // the belfry: open arches, a steep roof
  await ctx.rest?.();
  for (const x of [-1, 1]) for (const z of [-1, 1]) M.box(.5, 2.9, .5, 'red', { at: [TX + x * 2.1, 15.3, TZ - 3 + z * 2.1], grain: 1, snow: 0 }); M.box(5.2, .3, 5.2, 'bare', { at: [TX, 16.85, TZ - 3], tint: DK }); { const g = new THREE.ConeGeometry(4.3, 5.4, 4, 1, true); M.add(g.toNonIndexed(), 'shingle', { at: [TX, 19.6, TZ - 3], rot: [0, PI / 4, 0], snow: 0 }); const q = new THREE.ConeGeometry(4.42, 5.5, 4, 8, true).toNonIndexed(), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const n = noise(p.getX(i) * 1.1 + 30, p.getZ(i) * 1.1 + 30 + p.getY(i)); p.setXYZ(i, p.getX(i) * (1.02 + .05 * n), p.getY(i) + (p.getY(i) < -2.4 ? -.5 * n * n + .35 : .1), p.getZ(i) * (1.02 + .05 * n)); } q.computeVertexNormals(); M.add(q, 'snow', { at: [TX, 19.65, TZ - 3], rot: [0, PI / 4, 0], snow: 1, ao: 0, dim: 1.08 }); M.add(starGeo(.6, .27, .15), 'brass', { at: [TX, 22.9, TZ - 3] }); }
  // the dial: an amber drum, twelve lamps, a brass rim
  await ctx.rest?.();
  M.cyl(2.25, 2.25, .3, 'bare', { at: [TX, 10.4, TZ + .1], rot: [PI / 2, 0, 0], seg: 28, tint: DK, snow: 0 }); M.cyl(2.0, 2.0, .08, 'plain', { at: [TX, 10.4, TZ + .26], rot: [PI / 2, 0, 0], seg: 28, tint: 0xffc470, lit: 1, base: 1, snow: 0, ao: 0, dim: .8 }); M.ring(2.12, .17, 'brass', { at: [TX, 10.4, TZ + .28], seg: 32, rows: 7, snow: .5 }); M.ring(1.18, .035, 'plain', { at: [TX, 10.4, TZ + .31], seg: 26, rows: 4, tint: 0x5a3a20, snow: 0 });
  await ctx.rest?.();
  for (let h = 1; h <= 12; h++) { const a = h * PI / 6, x = TX + Math.sin(a), y = Math.cos(a); M.in([TX, 10.4, TZ + .31], [0, 0, -a]); M.box(h % 3 ? .1 : .2, .42, .06, 'plain', { at: [0, 1.5, 0], tint: 0x3a2018, c: 0, snow: 0 }); M.out(); bulbs.one([TX + Math.sin(a) * 2.12, 10.4 + Math.cos(a) * 2.12 + .18, TZ + .56], 1 + ((h - 1) / 4 | 0), (4 - ((h - 1) % 4) - 1) / 4 + .02, HUES[0], 1.5); }
  await ctx.rest?.();
  M.snow(1.9, .5, .3, { at: [TX, 12.42, TZ + .34], cell: .35, drop: .1 });
  // the great door's lamps, the ledge at the top with the gears beside it, small lamps by each step
  await ctx.rest?.();
  for (const s of [-1, 1]) { M.in([TX + s * 2.25, 2.55, TZ + .3]); lantern(M, 0, { base: .55, wake: .6 }); M.out(); } lights.push({ p: [TX, 2.8, TZ + 1.4], ch: 'base', k: .5, r: 5.5 }, { p: [TX, 10.4, TZ + 3], ch: 'base', k: .85, r: 9 }, { p: [TX + 1.5, 7, TZ + 6.5], ch: 'base', k: .8, r: 12 });
  await ctx.rest?.();
  const LY = TOP(12); M.box(1.55, .2, 4.7, 'plank', { at: [TX - 3.75, LY - .1, TZ - 1.0], grain: 2, snow: .7 }); for (const z of [TZ + .9, TZ - 1.2, TZ - 3.0]) M.beam([TX - 3.0, LY - 1.3, z], [TX - 4.4, LY - .2, z], .18, .18, 'bare', { tint: DK }); for (const z of [TZ - 3.2, TZ - 1.4, TZ + .4, TZ + 1.25]) M.box(.12, .95, .12, 'bare', { at: [TX - 4.45, LY + .45, z], tint: DK }); M.box(.12, .12, 4.6, 'bare', { at: [TX - 4.45, LY + .95, TZ - 1], tint: DK }); KP.box(TX - 3.75, LY - .2, TZ - 1.0, 1.55, .2, 4.7);
  await ctx.rest?.();
  M.box(.12, 2.1, 2.7, 'plain', { at: [TX - 3.02, LY + 1.25, TZ - 1.75], tint: 0x2a1c24, snow: 0 }); for (const z of [-3.2, -.3]) M.box(.24, 2.3, .22, 'brass', { at: [TX - 3.05, LY + 1.25, TZ + z], grain: 1 }); M.box(.3, .22, 3.1, 'brass', { at: [TX - 3.05, LY + 2.4, TZ - 1.75], grain: 2 }); M.snow(.5, 3, .2, { at: [TX - 3.1, LY + 2.5, TZ - 1.75], cell: .35 });
  await ctx.rest?.();
  for (let k = 1; k <= 12; k++) { const s = STEP(k), y = TOP(k) + 1.0, x = k <= 6 ? .1 : s.x, z = k <= 6 ? s.z : TZ + .1, ch = 1 + ((k - 1) / 4 | 0); M.box(k <= 6 ? .16 : .24, .1, k <= 6 ? .24 : .16, 'brass', { at: [x, y + .05, z], snow: 0 }); bulbs.one([x + (k <= 6 ? .1 : 0), y, z + (k <= 6 ? 0 : .1)], ch, (4 - ((k - 1) % 4) - 1) / 4 + .02, HUES[0], 1.15); lights.push({ p: [x + (k <= 6 ? .45 : 0), y - .1, z + (k <= 6 ? 0 : .45)], ch, k: .5, r: 2.8 }); }
  // a cuckoo bay low beside the great door: the parade comes out where people stand
  await ctx.rest?.();
  M.box(2.4, .16, 1.5, 'red', { at: [PX, PY - .12, TZ + .7], grain: 0, snow: .3 }); for (const s of [-1, 1]) { M.beam([PX + s * .9, PY - 1, TZ + .1], [PX + s * .9, PY - .2, TZ + 1.1], .16, .16, 'bare', { tint: DK }); M.box(.16, 1.7, .2, 'bare', { at: [PX + s * 1.04, PY + .8, TZ + .08], tint: DK }); } M.box(2.0, 1.62, .06, 'plain', { at: [PX, PY + .78, TZ + .02], tint: 0x2a1a22, snow: 0, c: 0 }); M.box(2.5, .2, .5, 'bare', { at: [PX, PY + 1.7, TZ + .16], tint: DK }); M.snow(2.4, .5, .2, { at: [PX, PY + 1.8, TZ + .2], cell: .3 }); lights.push({ p: [PX, PY + .9, TZ + 2.2], ch: 'wake', k: 1.7, r: 3.8 }); KP.box(PX, PY - .2, TZ + .7, 2.4, .16, 1.5);
  // solids of the tower: two flanks, the ceiling, the bulk above
  await ctx.rest?.();
  KP.box(TX - 2.25, 0, TZ - 3, 1.5, 4, 6).box(TX + 2.25, 0, TZ - 3, 1.5, 4, 6).box(TX, 3.85, TZ - 3, 6, 12, 6).box(TX, 0, TZ - 4, 3, TB, 8);
  // the passage behind the tower, down to the north mouth
  await ctx.rest?.();
  for (const s of [-1, 1]) M.box(.2, 4, 2.4, 'brick', { at: [TX + s * 3.0, 2, -10.9], c: 0, grain: 2, snow: 0 }); M.box(6, .2, 2.6, 'plank', { at: [TX, 4.0, -10.9], c: 0, snow: .5 }); for (const s of [-1, 1]) M.box(1.5, 4, .2, 'brick', { at: [TX + s * 2.25, 2, -9.7], c: 0, snow: 0 }); 
  /* ---- 4. the square: a frozen fountain, porches, what people left */
  await ctx.rest?.();
  M.in([2.8, 0, 2]); M.cyl(1.9, 1.8, .55, 'cobble', { at: [0, .28, 0], seg: 12, snow: .6, tint: 0xe8e0f4 }); M.cyl(1.62, 1.62, .06, 'plain', { at: [0, .56, 0], seg: 12, tint: 0xa8c8ff, snow: .35 }); M.lathe([[.5, 0], [.34, .15], [.24, .5], [.22, 1.0], [.4, 1.2], [1.0, 1.36], [1.05, 1.5], [0, 1.44]], 'cobble', { at: [0, .5, 0], seg: 12, tint: 0xe8e0f4, snow: .8 }); M.in([0, 1.94, 0], [0, .5, 0]); M.add(cutGeo(SHAPES.goose, .34, .09), 'plain', { scale: 1.15, tint: 0xb8c4dc, snow: .8 }); M.out(); for (let i = 0; i < 12; i++) { const a = i * PI / 6 + .2, h = .5 + noise(i * 3.1, 2) * .7; M.cyl(.01, .07, h, 'plain', { at: [Math.cos(a) * 1.0, 1.98 - h / 2, Math.sin(a) * 1.0], seg: 5, tint: 0xb9d4ff, snow: 0 }); } M.out(); KP.box(2.8, 0, 2, 3.4, .56, 3.4).box(2.8, 0, 2, 2, 1.95, 2);
  // two porch roofs on the east side: up by the crates, with a view of the stair
  await ctx.rest?.();
  for (const [z, w] of [[-1.6, 3.4], [3.2, 4.2]]) { M.in([8.0, 0, z], [0, -PI / 2, 0]); M.in([0, 2.86, 0], [.07, 0, 0]); M.box(w, .15, 2.2, 'plank', { grain: 2, snow: .3 }); M.snow(w, 2.2, .24, { at: [0, .08, 0], cell: .45, drop: .22 }); M.out(); for (const s of [-1, 1]) { M.box(.18, 2.8, .18, 'bare', { at: [s * (w / 2 - .15), 1.4, .95], tint: DK }); M.beam([s * (w / 2 - .15), 2.1, .95], [s * (w / 2 - .7), 2.75, .95], .12, .12, 'bare', { tint: DK }); KP.box(8.0 - .95, 0, z + s * (w / 2 - .15), .2, 2.8, .2); } icicles(M, -w / 2, w / 2, 2.72, 1.12, 6); M.out(); KP.box(8.0, 2.8, z, 2.2, .28, w); }
  await ctx.rest?.();
  M.in([6.8, 3.05, 3.2], [0, -PI / 2, 0]); sign(M, 'bell'); M.out(); M.in([6.8, 3.05, -1.6], [0, -PI / 2, 0]); sign(M, 'mitten'); M.out();
  await ctx.rest?.();
  M.in([-6.4, 0, 4.6], [0, .5, 0]); M.box(2.2, .1, .5, 'red', { at: [0, .48, 0], grain: 0 }); M.box(2.2, .5, .08, 'red', { at: [0, .85, -.27], rot: [-.15, 0, 0], grain: 0 }); for (const s of [-1, 1]) M.box(.1, .5, .5, 'iron', { at: [s * .9, .24, 0], tint: IRON }); M.snow(2.1, .5, .18, { at: [0, .53, 0], cell: .35 }); M.out(); KP.box(-6.4, 0, 4.6, 2, .6, 1.2);
  await ctx.rest?.();
  for (const [x, z] of [[-3.4, 6.8], [6.4, -5.6]]) { M.in([x, lift(x, z) * .6, z]); lamp(M); M.out(); KP.box(x, 0, z, .3, 3.3, .3); lights.push({ p: [x, 3, z], ch: 'wake', k: .8, r: 6 }); } for (const [x, z, r] of [[-9, 7.2, PI / 2], [5.1, -9, 0], [9, 6, -PI / 2]]) { M.in([x, 0, z], [0, r, 0]); pipe(M, 0, 0, 6); M.out(); }
  // a barrow of clock parts somebody gave up on
  await ctx.rest?.();
  M.in([-1.6, 0, 6.9], [0, -.6, 0]); M.box(1.3, .5, .9, 'green', { at: [0, .62, 0], snow: 0 }); M.ring(.3, .07, 'bare', { at: [.85, .32, 0], tint: DK, seg: 12 }); for (const s of [-1, 1]) M.beam([-.5, .55, s * .4], [-1.5, .75, s * .4], .07, .07, 'bare', { tint: DK }); M.in([.1, 1.0, 0], [.5, .4, .3]); gear(M, .42, 9); M.out(); M.in([-.3, .95, .1], [-.7, 0, .5]); gear(M, .3, 8); M.out(); M.out(); M.in([-3.0, .1, 6.0], [-1.45, 0, .3]); gear(M, .55, 10); M.out(); KP.box(-1.6, 0, 6.9, 1.5, .95, 1.3);
  /* ---- 5. what moves */
  await ctx.rest?.();
  for (let k = 1; k <= 12; k++) { const s = STEP(k), y = TOP(k); K.part('step' + k); K.box(s.w, .3, s.d - .04, 'bare', { at: [s.x, y - .15, s.z], tint: 0xc09070, grain: k <= 6 ? 2 : 0, snow: .3, c: .04 }); const fx = k <= 6 ? s.w + .02 : s.x, fz = k <= 6 ? s.z : TZ + OUT + .02; K.box(k <= 6 ? .07 : .86, .24, k <= 6 ? .84 : .07, 'brass', { at: [fx, y - .15, fz], c: 0, snow: 0 }); K.box(k <= 6 ? OUT : .12, .2, k <= 6 ? .12 : OUT, 'iron', { at: [k <= 6 ? s.x - .05 : s.x, y - .38, k <= 6 ? s.z : s.z - .05], tint: IRON, snow: 0, c: 0 }); KP.box(s.x, y - .3, s.z, s.w, .3, s.d, 'step' + k); }
  await ctx.rest?.();
  K.in([TX, 10.4, TZ + .42]); K.part('hour', [0, 0, 0]); K.box(.24, 1.1, .07, 'iron', { at: [0, .42, 0], tint: 0x9080a0, snow: 0 }); K.add(starGeo(.3, .14, .05), 'iron', { at: [0, 1.0, 0], tint: 0x9080a0, snow: 0 }); K.part('minute', [0, 0, .08]); K.box(.15, 1.9, .06, 'iron', { at: [0, .75, .08], tint: 0x9080a0, snow: 0 }); K.ball(.2, 'brass', { at: [0, 0, .12], seg: 9, rows: 6, snow: 0 }); K.ball(.13, 'iron', { at: [0, -.42, .08], seg: 7, rows: 5, tint: IRON, snow: 0 }); K.end(); K.out();
  await ctx.rest?.();
  const GX = TX - 3.18; K.in([GX, LY + 1.35, TZ - 2.25], [0, -PI / 2, 0]); K.part('g1', [0, 0, 0]); gear(K, .68, 12); K.end(); K.out(); K.in([GX - .02, LY + 1.0, TZ - 1.0], [0, -PI / 2, 0]); K.part('g2', [0, 0, 0]); gear(K, .46, 9); K.end(); K.out(); K.in([GX - .16, LY + 1.35, TZ - 1.52], [0, -PI / 2, 0]); K.part('bar', [0, 0, 0]); K.tube([[-.2, 1.05, .1], [-.12, .95, .02], [0, .5, 0], [.1, -.55, 0], [.02, -.72, .08]], .06, 'red', { snow: .2, seg: 14, sides: 6 }); K.end(); K.out();
  await ctx.rest?.();
  for (const s of [-1, 1]) { K.part('door' + s, [TX + s * 1.38, 2.2, TZ - .1]); K.box(1.36, 3.24, .16, 'door', { at: [TX + s * .69, 2.23, TZ - .1], c: 0, j: 0, fit: 1, snow: 0 }); K.add(starGeo(.3, .13, .06), 'brass', { at: [TX + s * .69, 2.9, TZ], snow: 0 }); K.part('hatch' + s, [PX + s * .96, PY + .8, TZ + .1]); K.box(.95, 1.58, .08, 'green', { at: [PX + s * .48, PY + .78, TZ + .1], grain: 1, snow: 0 }); K.add(starGeo(.17, .08, .04), 'brass', { at: [PX + s * .48, PY + .9, TZ + .15], snow: 0 }); }
  await ctx.rest?.();
  K.part('parade', [PX, PY, TZ - .02]); K.cyl(1.12, 1.12, .07, 'brass', { at: [PX, PY, TZ - .02], seg: 20, snow: 0 }); [['horse', 0, .62], ['goose', 1, .78], ['tree', 2, .62], ['heart', 3, .95]].forEach(([n, i, sc]) => { const a = PI + i * PI / 2; K.in([PX + Math.sin(a) * .74, PY + .04, TZ - .02 + Math.cos(a) * .74], [0, a + (n === 'horse' || n === 'goose' ? PI / 2 * 0 : 0), 0]); K.add(cutGeo(SHAPES[n], .16, .04), 'plain', { scale: sc, wake: .3, tint: { tree: GREEN, heart: RED }[n] || CREAM, snow: 0 }); if (n === 'horse') K.box(.24, .2, .2, 'plain', { at: [-.02, .62, 0], tint: RED, snow: 0 }); K.out(); });
  await ctx.rest?.();
  K.part('bell', [TX, 16.6, TZ - 3]); K.lathe([[0, .1], [.8, .06], [.86, .16], [.6, .4], [.48, .8], [.36, 1.25], [.2, 1.5], [0, 1.54]], 'brass', { at: [TX, 14.95, TZ - 3], seg: 14, snow: 0 }); K.ball(.18, 'iron', { at: [TX, 14.95, TZ - 3], tint: IRON, seg: 7, rows: 5, snow: 0 }); K.end();
  await ctx.rest?.();
  K.part('back1', [TX + 2.9, 1.9, -11.7]); K.box(2.85, 3.7, .16, 'plank', { at: [TX + 1.45, 1.9, -11.7], grain: 0 }); K.part('back-1', [TX - 2.9, 1.9, -11.7]); K.box(2.85, 3.7, .16, 'plank', { at: [TX - 1.45, 1.9, -11.7], grain: 0 }); K.end(); KP.box(TX, 0, -11.7, 5.8, 3.8, .3, 'gate'); KP.box(TX, 0, TZ - .1, 2.9, 3.9, .3, 'great door');
  await ctx.rest?.();
  KP.crates(K, [[6.95, .62, 1.0, 0, .1], [8.0, .6, 1.05, 0, -.1], [8.0, .58, .95, 1.05, .2], [-7.8, 2.2, 1, 0, .3], [-7.4, 7.3, 1.1, 0, .5], [5.2, -7.6, .95, 0, .2], [6.0, -7.9, .8, 0, .6], [-.9, 2.2, .9, 0, .4]], lift); KP.crates(K, [[-8, .9, 1], [8, -4.6, 1], [7.2, 6.8, .95], [-6.6, 7.9, 1]], lift, barrel, 'barrel');
  await ctx.rest?.();
  for (const p of [[[TX + 2.6, 8.6, TZ + .3], [8.6, 5.4, -3.6]], [[TX - 2.6, 8.6, TZ + .3], [-8.6, 5.6, 4.6]], [[8.6, 5.4, -3.6], [6.8, 5.6, 8.7]], [[-8.6, 5.6, 4.6], [-.4, 5.6, 8.8]]]) lights.push(...hang(M, bulbs, ...p, { ch: 0, sag: 1.1 }));
  await ctx.rest?.();
  lights.push({ p: [TX, 3, -6], ch: 'wake', k: 1, r: 5 }, { p: [TX, 3, -9.6], ch: 'wake', k: .8, r: 4 });
  /* ---- 6. meshes, then the logic */
  await ctx.rest?.();
  const opt = { ink: HI }, fac = F.mesh(look, lights, { ink: false }), gnd = G.mesh(look, lights, { ink: false }), stat = M.mesh(look, lights, opt), kin = K.mesh(look, lights, opt); gnd.castShadow = false; root.add(fac, gnd, stat, kin, bulbs.mesh(look, mergeGeometries)); const mv = new Movers(kin), bits = new Bits(); root.add(bits.m);
  await ctx.rest?.();
  const U = look.u, out = Array(13).fill(0), wantOut = Array(13).fill(false), hot = [0, 0, 0], done = { bong: 0 }; let t = 0, clock = .4, fixed = false, since = 0, hand = 12, handV = 0, wake = 0, jolt = 0, door = 0, swing = 0, par = 0, g = 0; const JAM = V(GX - .1, LY + 1.35, TZ - 1.52);
  await ctx.rest?.();
  const fix = () => { if (fixed) return; fixed = true; since = 0; done.bong = 0; bits.burst(JAM, 16, 0xffc070, 3, .07); const p = drop(mv, 'bar', [-3.4, 3, 1.6], [6, 3, 8]); p.awake = true; KP.gone('great door'); };
  await ctx.rest?.();
  const wrong = () => { if (!fixed) return; fixed = false; clock = 0; since = 0; const p = mv.by.bar; p.awake = false; p.fall = null; mv.pose('bar', {}); KP.gone('great door', false); };
  await ctx.rest?.();
  KP.pose(mv); mv.flush();
  await ctx.rest?.();
  settleIn(look, root, fac); const actor = townActor(look, lights, 24, 24);
  await ctx.rest?.();
  return { root, ownLight: true, light: actor.light, moves: ['SET IT RIGHT', 'WRONG AGAIN', 'GATES'],
    play(m) { if (m === 'SET IT RIGHT') fix(); if (m === 'WRONG AGAIN') wrong(); if (m === 'GATES') KP.toggle(); },
    hit(p, d) { const a = aim(p.clone(), d); if (p.y > 5 && p.x < TX - 2.6) a.see(JAM, 1.3, fix); a.see(FACE, 2.2, () => { jolt = 1; clock += TICK; bits.burst(FACE, 10, 0xffc070, 2, .06); }); for (const q of mv.parts) if (q.solo && !q.awake) a.see(q.mid, .6, () => KP.crack(mv, bits, q)); a.go(() => { jolt = 1; bits.burst(V(TX, 12.6, TZ + .6), 16, 0xdfe6ff, 2, .13); }); },
    tick(dt) { t += dt; since += dt; U.uT.value = t; clock += dt; const LAP = HOLD + 12 * TICK + GONE; if (clock > LAP) { clock -= LAP; if (!fixed) { jolt = 1; swing = .5; bits.burst(V(TX, 12.5, TZ + .6), 6, 0xdfe6ff, 1.6, .1); } }
      const n = fixed ? 0 : clamp(Math.floor((clock - HOLD) / TICK), 0, 12); for (let k = 1; k <= 12; k++) { const w = fixed ? since > .25 + k * .09 : k > n && (clock > k * .035); if (w !== wantOut[k]) { wantOut[k] = w; KP.gone('step' + k, !w); } const v = out[k] + (w ? dt / .26 : -dt / .4); if (clamp(v) !== out[k]) { out[k] = clamp(v); const s = STEP(k), e = 1 - (w ? settle(out[k]) : ease(out[k])); mv.pose('step' + k, { at: [s.dir[0] * e * (OUT - .06), 0, s.dir[1] * e * (OUT - .06)] }); } }
      // the hand jumps back one hour at every tick; put right, it swings forward to twelve and then keeps real time
      const goal = fixed ? 24 : 12 - n; if (fixed && since < dt * 1.5) handV = 0; if (fixed) { const e = ease(span(since, .5, 2.3)); if (since < 2.4) hand += (12 - hand % 12) * 0; hand = since < 2.35 ? (this._h0 ??= hand % 12 || 12) + (24 - this._h0) * e : 24 + (since - 2.35) / 60; } else { this._h0 = undefined; if (hand > 12.01) hand = 12; let df = goal - hand; if (df > 6) df -= 12; handV += (df * 260 - handV * 17) * dt; hand += handV * dt; if (hand < 0) hand += 12; }
      jolt = Math.max(0, jolt - dt * 2.5); const a = hand * PI / 6; mv.pose('minute', { rot: [0, 0, -a] }); mv.pose('hour', { rot: [0, 0, -(a / 12 * (fixed ? 0 : 1) + 2.4 * (this._w = clamp((this._w ?? 1) + (fixed ? -dt / 2 : dt / 2))))] }); g += dt * (fixed ? 1.1 : 0) + (fixed ? 0 : Math.max(0, Math.abs(handV)) * dt * .12); mv.pose('g1', { rot: [0, 0, fixed ? g : -g - .03 * Math.sin(t * 50) * jolt] }); mv.pose('g2', { rot: [0, 0, fixed ? -g * 1.4 : g * 1.4] }); if (!fixed) mv.pose('bar', { rot: [0, 0, .05 * Math.sin(t * 46) * clamp(Math.abs(handV) * .08)] });
      if (fixed && done.bong < 5 && since > 2.3 + done.bong * 1.25) { done.bong++; swing = 1; bits.burst(V(TX, 14.6, TZ + .4), 8, 0xdfe6ff, 1.8, .11); } swing *= Math.exp(-dt * .55); mv.pose('bell', { rot: [0, 0, Math.sin(t * 3.6) * .5 * swing] });
      wake = clamp(wake + (fixed && since > 2.3 ? dt / 2.2 : -dt / .7)); door = clamp(door + (fixed && since > 3 ? dt / 1.8 : -dt / .7)); for (const s of [-1, 1]) { mv.pose('door' + s, { rot: [0, s * 1.75 * -1 * (fixed ? settle(door) : ease(door)) * -1, 0] }); mv.pose('hatch' + s, { rot: [0, s * 2.1 * ease(wake), 0] }); mv.pose('back' + s, { rot: [0, s * 1.5 * (1 - ease(KP.gates)), 0] }); } par += dt * .55 * ease(clamp(wake * 2 - 1)); mv.pose('parade', { rot: [0, par, 0] });
      for (let c = 0; c < 3; c++) { let lit = 0; for (let k = 1; k <= 4; k++) lit += out[c * 4 + k] > .5 ? 1 : 0; hot[c] += (lit / 4 - hot[c]) * (1 - Math.exp(-dt * 14)); U.uFill.value.setComponent(1 + c, lit / 4); U.uLit.value.setComponent(1 + c, hot[c]); } U.uFill.value.x = wake; U.uLit.value.x = wake * .9; U.uWake.value = ease(wake); U.uBase.value = 1 + .04 * Math.sin(t * 2.3) - .35 * jolt * Math.abs(Math.sin(t * 40));
      KP.tick(mv, dt); mv.flush(); bits.tick(dt); },
    state: () => ({ fixed, stepsOut: out.filter((v, k) => k && v > .5).length, door: +door.toFixed(2) }), use: [{ id: 'crowbar', at: JAM.toArray(), r: 1.4 }], solids: KP.solids,
    mouths: [{ at: [3, 0, 12], width: 6, out: [0, 0, 1] }, { at: [-12, 0, -3], width: 6, out: [-1, 0, 0] }, { at: [-3, 0, -12], width: 6, out: [0, 0, -1], opens: 'when the clock is set right' }],
    spots: { players: [[3, 0, 9.4], [-9.4, 0, -3]], enemies: [[4.6, 0, -4], [-4, 0, 1.4], [6.2, 0, 5.4], [8, 3.08, 3.2], [-3, .6, -2.4]], presents: [[-3, .6, -7.6]], loot: [[TX - 3.75, LY, TZ - 2.6], [8.2, 3.08, -1.6], [7.8, 0, -7.4]] },
    views: [{ name: 'SOUTH MOUTH', pos: [4.4, 2.2, 9.6], look: [-2, 5.2, -4] }, { name: 'WEST MOUTH', pos: [-9.4, 2.2, -2.4], look: [2, 3.4, 0] }, { name: 'FOOT OF THE STAIR', pos: [5.4, 2.2, .2], look: [-1.0, 4.6, -5.6] }, { name: 'THE LEDGE', pos: [TX - 4.0, LY + 1.9, TZ + 1.0], look: [TX - 3.2, LY + 1.0, TZ - 2.4] }, { name: 'PORCH ROOF', pos: [8, 4.9, 3.2], look: [-3, 6.6, -3.5] }, { name: 'THE GREAT DOOR', pos: [-2.4, 2.2, 3.4], look: [-3, 3.4, -6] }, { name: 'LOOKING BACK', pos: [-4.2, 2.6, -1.6], look: [4.6, 2.6, 6] }],
    dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); look.dispose(); actor.dispose(); bits.m.material.dispose(); } }; }
