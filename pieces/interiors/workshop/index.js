// SANTA'S OWN WORKSHOP: his home between two games. Big doors stand open on the valley, the map table starts the games, the fire is lit for him.
// The same 16 x 13 m shell as the living room: the fire at -z, the barn doors at -x, the bench and the gun wall at +z, the way out at +x.
// The table: api.marks = [{ id, at }]; api.choose(i) plays its little scene on the model and says 'go:<id>' when it is over (the game listens: src/05zzc_workshop.js).
import { Parts, S, rng, THREE, clamp } from '../_lib/core.js';
import { fireplace } from '../_lib/hearth.js';
import { room } from '../_lib/runtime.js';
import { floor, wall, roof, windowFrame, door, lightString } from '../_lib/shell.js';
import { valley } from '../_lib/valley.js';
import * as F from '../_lib/furniture.js';
import * as K from '../_lib/kitchenware.js';
import * as T from '../_lib/tableware.js';
import * as X from '../_lib/workware.js';
import { gunwall } from '../_lib/gunwall.js';
import { TROPHIES, trophy } from '../_lib/trophies.js';
import { letterSheet } from '../_lib/letter.js';
import { make as warsleigh } from '../../vehicles/warsleigh/index.js';
const PI = Math.PI, BOX = { min: [-8, 0, -6.5], max: [8, 7.6, 6.5] }, EAVES = 4.4, RIDGE = 7.6, top = x => EAVES + (RIDGE - EAVES) * (1 - Math.abs(x) / 8), HALF = 2.8;
const TABLE = [1.1, 0, .55], BENCH = [-1.6, 0, 5.75], GAMES = ['round', 'sled', 'lights'];
/* the little scene on the table: seconds, and when the game may start */
const SCENE = { len: 2.2, hop: .5 }, LEAF = { rest: [1.2, 1.42], wind: .035 };
/* the sleigh: where it waits, seconds to the street, how far it runs */
const SLED = { x: -5.25, y: .13, len: 1.9, run: 15 };
const WALL = { x: -1.6, y: 1.36, w: 9.2, h: 2.5 }, CUP = 1.38, LOOSE = [[3.9, -2.2], [-2.6, 2.7], [4.8, 3.9]], WALLS = { paper: 'plaster', tint: 0xc08a68, dado: 1.1, plankTint: [0x5a3a44, 0x4e3340, 0x66434a] };

export async function make(ctx = {}) {
  const low = ctx.quality === 'LOW', P = new Parts({ low }), r = rng(61), rest = ctx.rest || (() => null);
  const boards = floor(P, BOX, LOOSE); await rest();
  wall(P, 4, BOX, top, { ...WALLS, posts: [-7.85, -6.1, -3.1, 3.1, 7.85], skip: [[-1.9, 1.9]] }); wall(P, 3, BOX, top, { ...WALLS, posts: [-7.85, -6.6, 3.4, 7.85] }); wall(P, 1, BOX, () => EAVES, { ...WALLS, posts: [-6.35, -.2, 6.35], skip: [[2.7, 4.3]] });
  for (const [a, b] of [[-6.5, -HALF - .3], [HALF + .3, 6.5]]) wall(P, 2, { min: [-8, 0, a], max: [8, 7.6, b] }, () => EAVES, { ...WALLS, posts: [a < 0 ? -6.35 : 6.35] }); X.barndoors(P, -8, { half: HALF, eaves: EAVES }); roof(P, BOX, EAVES, RIDGE, [-4.4, -.2, 4.1]); const flue = fireplace(P); await rest();
  const win = [windowFrame(P, 1, [7.97, 0, -2.6], { w: .8, y0: 1.4, y1: 3.9 })]; door(P, 1, [7.96, 0, 3.5], { tint: 0x35684a });
  /* the fire, dressed */
  for (const [x, h] of [[-1.95, .3], [-1.62, .2], [1.5, .24], [1.8, .4]]) F.candle(P, [x, 2.34 + .07 * Math.cos(x * .9 + .4) - .02, -5.33], h); [['knitGreen', 0xffeed2], ['knitRed', 0xffeed2], ['knitPlum', 0xe0aa4c]].forEach(([cell, trim], i) => F.stocking(P, [-.75 + i * .75, 2.0, -4.93], { cell, trim, k: [.9, 1, .86][i], ry: (r() - .5) * .3, rz: (r() - .5) * .12, foot: i ? -1 : 1 }));
  F.garland(P, [[-2.65, 1.75, -5.05], [-2.4, 2.3, -5.03], [-1.2, 2.42, -5.02], [0, 2.44, -5.0], [1.2, 2.36, -5.02], [2.4, 2.28, -5.03], [2.68, 1.7, -5.05]], { n: low ? 26 : 34 }); F.bow(P, [0, 2.42, -4.88], .32); { const ring = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI * 2; ring.push([Math.sin(a) * .52, 3.75 + Math.cos(a) * .52, -5.2]); } F.garland(P, ring, { n: 26, name: 'wreath' }); }
  F.logs(P, [2.85, 0, -5.6], { ry: .4 }); F.wingchair(P, [3.3, 0, -3.5], { ry: PI + .9 + PI * .0 }); K.stool(P, [2.15, 0, -4.05], { ry: .8, h: .36 }); await rest();
  /* the shelf that fills, the clock */
  X.trophyshelf(P, [-4.55, 0, -6.12], {}); TROPHIES.forEach((q, i) => trophy(P, i, X.trophyAt(i))); F.clock(P, [6.3, 0, -6.1], {});
  /* the doors' side: rails for the sleigh */
  X.rails(P, -8, -3.1);
  /* his bench under the guns, a lamp on a chain over it */
  X.bench(P, BENCH, { ry: PI, l: 5.4 }); X.pegwall(P, [WALL.x, WALL.y, 6.38], { ry: PI, side: 3, w: WALL.w, h: WALL.h, cloth: 0x2c5a50 }); K.pendant(P, [BENCH[0] + .2, 5.0, 4.5], 1.35); K.stool(P, [BENCH[0] - 1.0, 0, 4.35], { ry: .3 }); await rest();
  /* the middle: a rug, the valley on its table, a lamp low over it */
  X.patchrug(P, [TABLE[0] + .3, 0, TABLE[2] + .1], { ry: .05 }); X.maptable(P, TABLE); K.pendant(P, [TABLE[0] - .1, 7.0, TABLE[2] - .1], 3.55); K.stool(P, [TABLE[0] + 2.55, 0, TABLE[2] - 1.15], { ry: 1.2, h: .52 });
  X.letters(P, [5.05, 0, -3.9], { ry: .3 }); K.pendant(P, [-3.5, 6.0, 0], 2.1); T.pegs(P, [7.9, 1.95, .75], { ry: -PI / 2, side: 1 }); F.toychest(P, [7.3, 0, -.5 + 1.2], { ry: -PI / 2 }); [[7.0, -4.5, .62, .5], [6.65, -3.75, .42, 1], [7.4, -3.8, .4, 2]].forEach(([x, z, s, k], i) => F.present(P, [x, 0, z], { w: s, h: s * .85, d: s, look: i + 1, ry: k }));
  lightString(P, [[[-4.4, 5.0, 6.0], [-4.4, 6.6, 0]], [[-4.4, 6.6, 0], [-4.4, 5.0, -6.0]]], { sag: .3, n: 9 }); lightString(P, [[[-7.7, 4.45, 6.3], [-7.7, 4.6, 0]], [[-7.7, 4.6, 0], [-7.7, 4.45, -6.3]]], { sag: .22, n: 8, k0: 3 }); F.garland(P, [[-7.72, 4.25, 3.4], [-7.68, 4.5, 1.8], [-7.66, 4.36, 0], [-7.68, 4.5, -1.8], [-7.72, 4.25, -3.4]], { n: low ? 24 : 36, k: 1.15, name: 'doorgreen' }); F.bow(P, [-7.55, 4.42, 0], .5); await rest();
  P.finish();
  const N = n => P.named(n), leaf = [N('leafL')[0], N('leafR')[0]], marks = [0, 1, 2].map(i => N('mark' + i)[0]), wins = N('mapwin'), sled = N('mapsled')[0], gifts = N('mapgift'), pend = N('pend'), table = P.find('maptable'), dir = new THREE.Vector3(), H0 = X.MAP.h;
  /* what he has earned: counts from the game (santa.count), the showroom shows most of it. `seen` = how many stood there last time: a new one drops into its place */
  let count = null, seen = []; try { if (ctx.showroom === false) { count = JSON.parse(localStorage.getItem('santa.count') || '{}'); seen = JSON.parse(localStorage.getItem('santa.trophies') || '[]'); } } catch (e) {} const cups = TROPHIES.map((q, i) => { const ok = count ? !!q.need({ gifts: 0, chimneys: 0, quiet: 0, coal: 0, trees: 0, mice: 0, bites: 0, lit: 0, sled: 0, dark: 0, places: 0, hooks: 0, ...count }) : i !== 6 && i !== 10; return { q: N('trophy' + i)[0], ok, u: !count || seen.includes(q.id) ? 1 : -.8 - i * .25 }; }); if (count) try { localStorage.setItem('santa.trophies', JSON.stringify(TROPHIES.filter((q, i) => cups[i].ok).map(q => q.id))); } catch (e) {}
  const post = letterSheet({ list: await fetch(new URL('./letters.json', import.meta.url)).then(q => q.json()).catch(() => []) }), BASKET = [5.05, 0, -3.9];
  let pinned = false, wide = 0, wideW = 0, pick = -1, act = null, near = -1, hop = [0, 0, 0], wake = 0;
  /* what he has found so far: ids in santa.found, written by the game. The showroom shows all but two */
  let found = null; try { found = ctx.showroom === false ? new Set(JSON.parse(localStorage.getItem('santa.found') || '[]')) : new Set(['gatling', 'nutcracker', 'organ', 'lightstring', 'ornament', 'shotgun', 'fireplace']); } catch (e) { found = new Set(); } const G = await gunwall({ found, low, rest }); G.root.position.set(WALL.x, WALL.y, 6.35); G.root.rotation.y = PI;
  const V = valley({ low }), sl = await warsleigh({ quality: ctx.quality, dim: ctx.dim }); sl.root.position.set(SLED.x, SLED.y, 0); sl.root.rotation.y = -PI / 2; sl.root.name = 'field'; let off = -1;
  const api = room(P, ctx, { boards, windows: win, sway: .8, hallK: 0, ground: (x, z) => Math.abs(x) < 2.2 && z < -4.65 ? .17 : 0,
    L: { lift: 1.45, door: { x: 99 }, fire: [0, .78, -5.3], fireK: 8.5, fireR: 9.5, top, box: BOX, ambient: { up: 0xc8b4f4, down: 0x8a78c0 }, moon: { dir: [-.80, .50, -.12], wall: -7.97, y0: -.2, y1: 3.85, z: 0, w: HALF, k: 2.1, color: 0x6f90ff },
      lamps: [{ at: [TABLE[0], 2.75, TABLE[2]], color: 0xffb868, k: 2.4, r: 2.6 }, { at: [BENCH[0], 2.5, 4.9], color: 0xffb060, k: 2.9, r: 2.7 }, { at: [-4.55, 2.6, -4.7], color: 0xffa858, k: 1.7, r: 1.9 }, { at: [-3.4, 3.1, .2], color: 0xffb060, k: 3.6, r: 2.8 }, { at: [0, 1.0, -4.6], color: 0xff7a28, k: 3, r: 1.7 }] },
    flames: [[0, .32, -5.72, 1.15, 1.2]],
    moves: ['THE ROUND', 'SLED RACE', 'LIGHTS OUT', 'GO', 'A LETTER', 'DOORS', 'SMASH'],
    onNoise() { wake = 1; },
    play(m, R) { const i = ['THE ROUND', 'SLED RACE', 'LIGHTS OUT'].indexOf(m); if (i >= 0) api.choose(i); else if (m === 'GO') api.go(); else if (m === 'A LETTER') api.read(); else if (m === 'DOORS') wideW = wideW ? 0 : 1; else if (m === 'SMASH') for (const n of ['stool', 'letters']) { const p = P.props.find(q => q.name === n && !q.broken); if (p) { R.brk(p, dir.set(.3, 0, .2), 1); break; } } },
    fix() { pinned = false; act = null; pick = -1; off = -1; wideW = 0; },
    tick(dt, R) { const t = R.t; /* his own house: nobody to wake */ if (wake) { R.wake = 0; R.awakeT = 0; wake = 0; } V.tick(t); sl.tick(dt); G.tick(dt, t); post.tick(dt, api.eye); if (!pinned) { pinned = true; cups.forEach(c => P.pose(c.q, null, null, c.ok ? CUP : .001)); }
      cups.forEach((c, i) => { if (!c.ok || c.u >= 1) return; const was = c.u; c.u = Math.min(1, c.u + dt / .55); if (c.u <= 0) { P.pose(c.q, null, null, .001); return; } const b = c.u < .6 ? 1 - (c.u / .6) ** 2 : .16 * Math.sin((c.u - .6) / .4 * PI); P.pose(c.q, [0, b * .5, 0], [0, (1 - c.u) * 5, 0], CUP * (c.u < .6 ? .7 + .5 * c.u : 1)); if (was < .6 && c.u >= .6) R.say('trophy', [-4.55, 1.8, -6.1]); });
      /* GO: the doors first, then he is off */
      if (off >= 0) { const was = off; off += dt; const v = clamp((off - .55) / (SLED.len - .55)), x = SLED.x - SLED.run * v * v; sl.root.position.x = x; if (v > 0 && v < 1) for (const z of [-.7, .7]) R.bits.put([x + 2, .15, z + (r() - .5) * .3], [1.5 + r() * 2, .8 + r(), (r() - .5) * 1.5], { size: .035, life: .7, color: 0xe4eaff, k: 1, g: 3 }); if (was < SLED.len && off >= SLED.len) R.say('go:out', [-8, 1, 0]); if (off > SLED.len + 2.5) { off = -1; wideW = 0; } } else sl.root.position.x = SLED.x;
      wide += (wideW - wide) * (1 - Math.exp(-2.2 * dt)); leaf.forEach((q, i) => { const s = i ? -1 : 1, a = LEAF.rest[i] + (1.72 - LEAF.rest[i]) * wide + LEAF.wind * Math.sin(t * .7 + i * 2) * (1 - wide); P.pose(q, null, [0, s * a, 0]); });
      pend.forEach((q, i) => { if (!q.dyn) P.pose(q, null, [.02 * Math.sin(t * 1.1 + i), 0, .025 * Math.sin(t * .9 + i * 2)]); }); R.lamp(0, 0xffb868, 2.4 * (1 + .02 * Math.sin(t * 7.7))); R.lamp(4, 0xff7a28, 3 * R.flick);
      if (table.broken) { act = null; return; }
      /* the medals: the one he stands before lifts its head */
      marks.forEach((q, i) => { const w = act && pick === i ? 1 : near === i ? .55 : 0; hop[i] += (w - hop[i]) * (1 - Math.exp(-9 * dt)); const j = act && pick === i ? Math.abs(Math.sin(Math.min(act.t / SCENE.hop, 1) * PI)) * .16 : 0; P.pose(q, [0, .05 * hop[i] + j, 0], [0, act && pick === i ? Math.min(1, act.t / .7) * PI * 2 : .12 * hop[i] * Math.sin(t * 3), 0], 1 + .22 * hop[i]); });
      if (act) act.t += dt; const u = act ? act.t : 0, k = act ? act.i : -1;
      /* THE ROUND: a present comes down on every roof */
      gifts.forEach((q, i) => { const v = k === 0 ? clamp((u - .35 - i * .16) / .45) : 0; if (v <= 0) { P.pose(q, null, null, .001); return; } P.pose(q, [0, (1 - v * v) * 1.3, 0], [v * 2, v * 5 + i, 0], 1 + .25 * Math.sin(v * PI)); if (v >= 1 && !act['g' + i]) { act['g' + i] = 1; R.say('mapgift', at3(q)); R.bits.puff(at3(q), 5, { size: .014, life: .5, color: 0xffd890, k: 1.8, v: .4, up: .4, g: 1.5 }); } });
      /* the race: down the big hill */
      { const v = k === 1 ? clamp((u - .25) / 1.5) : (Math.sin(t * .22) + 1) * .02, w = X.sledWay(v), w2 = X.sledWay(Math.min(1, v + .03)), a = Math.atan2(-(w2[2] - w[2]), w2[0] - w[0] || .001); P.pose(sled, [w[0] - 0, w[1] - H0 - .1, w[2]], [0, a, Math.atan2(w2[1] - w[1], Math.hypot(w2[0] - w[0], w2[2] - w[2]) || .1) * (v < 1 ? 1 : 0)]); if (k === 1 && v > 0 && v < 1 && r() < .7) R.bits.put([TABLE[0] + w[0], w[1] + .02, TABLE[2] + w[2]], [(r() - .5) * .3, .25, (r() - .5) * .3], { size: .013, life: .4, color: 0xf0f4ff, k: 1, g: 1.5 }); }
      /* LIGHTS OUT: one window after the other */
      wins.forEach((q, i) => P.pose(q, null, null, k === 2 && u > .3 + i * .14 ? .001 : 1)); if (k === 2) { const n = Math.floor((u - .3) / .14); if (n >= 0 && n < wins.length && n !== act.n) { act.n = n; R.say('mapoff', at3(wins[n])); } R.lamp(0, 0xffb868, 2.4 * (1 - .8 * clamp((u - .3) / 1.4))); }
      if (act && act.t > SCENE.len && !act.done) { act.done = true; R.say('go:' + GAMES[act.i], TABLE); } if (act && act.t > SCENE.len + 1.6) { act = null; pick = -1; } },
    mouths: [{ kind: 'chimney', at: [0, .17, -5.2], dir: [0, 0, 1], w: 2.2, h: 1.45 }, { kind: 'door', at: [8, 0, 3.5], dir: [-1, 0, 0], w: 1.25, h: 2.35 }],
    spots: { player: [[5.6, 0, 2.6]], table: TABLE, bench: [BENCH[0], 0, 4.4, 0], sleigh: [-4.9, 0, 0, PI / 2], shelf: [-4.55, 0, -4.7, PI], letters: [5.0, 0, -2.7], chair: [3.3, .62, -3.5, PI + .9] },
    inside: { hero: [4.4, 1.9, -PI / 2], eyes: [{ name: 'HOME', at: [7.3, 2.6, 1.6], look: [-3, 1.5, -.5] }, { name: 'THE MAP TABLE', at: [4.2, 2.3, .55], look: [.9, .95, .55] }, { name: 'THE DOORS', at: [-.6, 2.5, 2.9], look: [-7, 1.6, -.6] }, { name: 'THE BENCH', at: [1.2, 2.1, 2.0], look: [-2, 1.5, 6.2] }, { name: 'THE FIRE', at: [2.0, 2.0, -1.2], look: [.6, 1.6, -6] }, { name: 'THE SHELF', at: [-3.6, 1.9, -2.6], look: [-4.6, 1.7, -6.3] }] } });
  api.root.add(V.root, sl.root, G.root, post.root); try { api.light(sl.root); api.light(G.root); } catch (e) { console.warn('[workshop] sleigh light', e); } function at3(q) { return [TABLE[0] + q.pivot[0], q.pivot[1], TABLE[2] + q.pivot[2]]; }
  /* the fireplace's cheeks, and nobody walks out of the big doors */
  api.solids.push({ min: [-2.3, 0, -6.5], max: [-1.15, 7, -5.4] }, { min: [1.15, 0, -6.5], max: [2.3, 7, -5.4] }, { min: [-8.6, 0, -3.1], max: [-8, 5, 3.1] }, { min: [-8, 0, -1.55], max: [SLED.x + 2.55, 1.9, 1.55] });
  Object.defineProperties(api, Object.getOwnPropertyDescriptors({ games: GAMES, marks: GAMES.map((id, i) => ({ id, at: [TABLE[0] + marks[i].pivot[0] + .9, 0, TABLE[2] + marks[i].pivot[2] * 1.5] })),
    /* which medal he stands before: the nearest, or -1 */
    at(x, z) { near = -1; if (table.broken) return -1; let d = 1.0; api.marks.forEach((m, i) => { const q = Math.hypot(m.at[0] - x, m.at[2] - z) - (x < TABLE[0] + 1.4 ? -9 : 0); if (q < d) { d = q; near = i; } }); return near; },
    guns: G, basket: [5.0, 0, -2.7], eye: null, get reading() { return post.on; }, read(k) { if (k === false || post.on && k !== true) { post.shut(); return; } if (P.find('letters').broken) return; post.open([BASKET[0], .7, BASKET[2]], [BASKET[0], 1.74, BASKET[2] + .3]); api.say('letter', BASKET); }, /* before the board, facing it: which gun */ gunAt(x, z) { return G.at(z > 3.7 && Math.abs(x - WALL.x) < WALL.w / 2 + .3 ? WALL.x - x : null); }, get byDoor() { return off < 0; }, sleigh: [SLED.x + 2.9, 0, 0], go() { if (off >= 0 || act) return false; off = 0; wideW = 1; api.say('gosleigh', [SLED.x, 1, 0]); return true; }, choose(i) { if (act || off >= 0 || table.broken) return false; pick = i; act = { i, t: 0 }; api.say('pick', TABLE); return true; }, get busy() { return !!act || off >= 0; }, doors(k) { wideW = k; } }));
  const end = api.dispose; api.dispose = () => { V.dispose(); G.dispose(); post.dispose(); sl.dispose && sl.dispose(); end(); }; return api; }
