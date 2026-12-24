// THE OVERDONE GARAGE. Somebody hung every light he owns. The garage door is on the same fuse, so it cannot open while they burn.
// The find: follow the fat cables to the giant plug and yank it. Black. Then the door has power: it folds up under the ceiling, and the way leads through the garage. Plug it in again and the door comes down.
import { span, ease } from '../../_kit/kit.js';
import { THREE, L, SNOW, Bld, loadSheet, material, noise, clamp, rng } from '../_lib/sub.js';
import { house, boards, fir, fence, heap, shrub, berries, bulbs, bin, lantern, mailbox, TRIM, OLD, DARK } from '../_lib/parts.js';
import { chunks, snowfall, smoke, solidRect, actorLight } from '../_lib/live.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), NIGHT = { DAY: .12, EVENING: .7, NIGHT: 1 }, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/* garage: x -4..4, front at z -4.4, open back at the north mouth. door 5.2 wide, 3 high */
const GF = -4.4, GB = -11.9, GW = 8, GH = 3.7, GR = 2.9, DW = 5.2, DH = 3, PLUG = { x: 5.7, z: -1.9 }, HO = { x: -8.1, z: -7.4, ry: .1 }, ARCH = [7.2, 3.8, .4], ON = -.95;
const drive = (x, z) => Math.max(Math.abs(x) - 3.1, -99);
export function height(x, z) { const e = z < GF ? 1 : drive(x, z) + .6 * noise(x * .3, z * .5, 2) + .35 * noise(x * 1.2, z * 1.2, 5), inG = z < GF + .3 && Math.abs(x) < 4.1, S = sm(9.4, 11.4, z) * sm(7.3, 6.2, Math.abs(x)), E = sm(9.2, 11.4, x) * sm(4.2, 3.2, Math.abs(z - 6)), N = sm(-10, -11.4, z) * sm(4, 3.2, Math.abs(x)), flat = Math.max(S, E, N); if (inG) return -.1; if (e < 0) return -.1; return (.08 + .2 * sm(0, 1.6, e) + .1 * noise(x * .45, z * .45, 7) * sm(.4, 2, e)) * (1 - flat) + .035 * flat; }
const H = (x, z) => Math.max(.02, height(x, z));

export async function make(ctx = {}) { const low = ctx.quality === 'LOW', TX = await loadSheet(low), U = { night: { value: NIGHT[ctx.time] ?? 1 }, gap: { value: 1 }, mint: { value: 1 }, time: { value: 0 }, spill: { value: 0 }, spillC: { value: new THREE.Vector3(3.3, 1.45, .2) } }, M = material(TX, U), root = new THREE.Group(), INK = low ? 0 : .025, solids = [];
  /* ch 1 = the decorations (dial `gap`), ch 0 = what burns without them: the lamp inside the garage, two windows */
  await ctx.rest?.();
  const LAMPS = [...ARCH.map(z => ({ p: [0, 3.2, z], r: 9.5, k: 1.35, ch: 1 })), { p: [-3, 4.4, GF + 2.2], r: 8, k: 1, ch: 1 }, { p: [3, 4.4, GF + 2.2], r: 8, k: 1, ch: 1 }, { p: [-7.6, 4, -1.8], r: 8, k: .9, ch: 1 }, { p: [7.6, 2.6, 1.6], r: 7, k: .9, ch: 1 }, { p: [-7.4, 2.2, 4.6], r: 6, k: .8, ch: 1 }, { p: [0, 2.9, -7.6], r: 8.5, k: 2.1, block: p => p[2] > GF - .1 || Math.abs(p[0]) > 4.05 }, { p: [HO.x - 1.6, 1.9, HO.z + 4.2], r: 4, k: .6 }, { p: [0, 1.7, -7], r: 15, k: 1.5, ch: 2, block: p => p[2] < GF + .02 || Math.abs(p[0]) > 2.6 * (p[2] + 7) / 2.6 || p[1] > 3.4 }];
  await ctx.rest?.();
  const G = new Bld(3), gn = low ? 40 : 60; G.grid(gn, gn, (u, v) => { const x = -12 + u * 24, z = -12 + v * 24; return V(x, height(x, z) + .015, z); }, L.snow, SNOW, { uv: (u, v, p) => [(p.x * .9 + p.z * .35) / 5.5, (p.z * .9 - p.x * .4) / 5.5] }); G.grid(10, 24, (u, v) => V(-5 + u * 10, .02, -12 + v * 24), L.road, 0xd8d6ee, { uv: (u, v, p) => [(p.x * .8 + p.z * .55 + noise(p.x * .3, p.z * .3, 1)) / 6 + .13, (p.z * .8 - p.x * .62 + noise(p.x * .3, p.z * .3, 4)) / 6 + .31] }); const ground = G.mesh(M, LAMPS); ground.castShadow = false; ground.name = 'ground'; root.add(ground);

  await ctx.rest?.();
  const b = new Bld(23), D = { dial: ON };
  await ctx.rest?.();
  b.push(HO.x, 0, HO.z, HO.ry); house(b, { w: 6.4, d: 6, h: 3.6, rise: 3.4, front: .5, tint: 0x4f8a86, lean: -.03, sag: .4, belly: .06, seed: 41, chim: [-1.2, -.8, 2], wins: [['cat', 1.5, 1.3, 0, 4.95, 0, .03], ['lamp', 1.8, 1.6, -1.6, 1.95, 0]], door: { card: 'doorBrown', x: 1.5 }, porch: { x: 1.4, w: 2.8, d: 1.7, hi: 3.4, lo: 2.8, stepX: 0, lamp: -.9 }, lights: false }); b.pop();
  /* ---- THE GARAGE: walls you can walk between, a real ceiling */
  await ctx.rest?.();
  const RY = GH + GR, A = Math.atan2(GR, GW / 2), gl = GF - GB, mid = (GF + GB) / 2, gw = y => y <= GH ? GW : GW * Math.max(0, 1 - (y - GH) / GR);
  await ctx.rest?.();
  b.push(0, 0, GF); for (const s of [-1, 1]) { b.push(s * (DW / 2 + (GW - DW) / 4), 0, 0); boards(b, (GW - DW) / 2, .05, DH + .1, 0xc98a48); b.pop(); } boards(b, GW, DH + .1, RY - .1, 0xc98a48, { width: gw }); b.pop();
  await ctx.rest?.();
  for (const s of [-1, 1]) { b.push(s * GW / 2, 0, mid, s * Math.PI / 2); boards(b, gl, .05, GH, 0xc98a48, { seg: 2 }); b.pop(); b.push(s * (GW / 2 - .08), 0, mid, -s * Math.PI / 2); boards(b, gl, .05, GH, 0xa88868, { seg: 1.5, bh: .55 }); b.pop(); }
  await ctx.rest?.();
  b.push(0, 0, GF - .1, Math.PI); for (const s of [-1, 1]) { b.push(s * (DW / 2 + (GW - DW) / 4), 0, 0); boards(b, (GW - DW) / 2, .05, DH + .1, 0xa88868, { bh: .55 }); b.pop(); } b.pop();
  await ctx.rest?.();
  b.grid(6, 6, (u, v) => V((u - .5) * GW, GH - .05, GB + v * gl), L.plank, 0x9a7a68, { flip: true }); b.push(0, 0, GB, Math.PI); boards(b, GW, GH - .4, RY - .1, 0xc98a48, { width: gw, bh: .7 }); b.pop();
  await ctx.rest?.();
  b.ink = true; for (const s of [-1, 1]) { b.box(.3, DH + .2, .3, TRIM, { at: [s * (DW / 2 + .15), (DH + .2) / 2, GF + .06], bevel: .04, jit: .04 }).box(.3, GH, .3, TRIM, { at: [s * GW / 2, GH / 2, GF], bevel: .04, jit: .04 }).box(.3, GH, .3, TRIM, { at: [s * (GW / 2 - .1), GH / 2, GB + .15], bevel: .04 }); } b.box(DW + .9, .34, .34, TRIM, { at: [0, DH + .24, GF + .08], bevel: .05, jit: .05 }).box(GW, .3, .3, TRIM, { at: [0, GH - .15, GB + .15], bevel: .04 });
  await ctx.rest?.();
  const Ls = (GW / 2 + .5) / Math.cos(A), prof = (s, t, z) => { const a = Math.sqrt(s * s + .06) - .1, g = clamp(s / .35, -1, 1); return V(s * Math.cos(A) + g * Math.sin(A) * t, RY + .1 - a * Math.sin(A) + Math.cos(A) * t, z); }; b.ink = false;
  await ctx.rest?.();
  for (const s of [-1, 1]) { b.grid(4, 5, (u, v) => prof(s * (.02 + u * Ls), .08, GB - .05 + v * (gl + .6)), L.shingle, 0x77708f, { flip: s < 0, uv: (u, v) => [v * 3.2, u * 2.4] }); b.grid(2, 4, (u, v) => prof(s * (.02 + u * Ls), -.06, GB - .05 + v * (gl + .6)), L.wood, DARK, { flip: s > 0 }); b.ink = true; for (let k = 0; k < 3; k++) { const p = prof(s * (k + .5) / 3 * Ls, -.02, GF + .58); b.box(Ls / 3 + .14, .32, .13, TRIM, { at: [p.x, p.y, p.z], rot: [0, 0, -s * A], bevel: .03, jit: .04 }); } b.ink = false; }
  await ctx.rest?.();
  b.snow(Ls * 2 - .5, gl + .4, .38, { at: [0, 0, mid + .25], drip: .2, wob: .2, cell: .75, seed: 6, map: p => p.copy(prof(p.x, .08 + p.y, p.z)) });
  /* inside: a bench, shelves of spare bulbs (of course), tyres, a lamp */
  await ctx.rest?.();
  b.ink = true; b.box(.9, .12, 3.4, OLD, { at: [-3.35, .95, -8], bevel: .03, jit: .03 }); for (const z of [-9.5, -6.5]) for (const x of [-3.7, -3]) b.box(.12, .92, .12, OLD, { at: [x, .46, z] }); b.box(.5, .3, .7, 0xc23238, { at: [-3.4, 1.16, -8.8], lay: L.metal, bevel: .03 }).box(.34, .24, .3, 0x9aa0c0, { at: [-3.3, 1.12, -7.2], lay: L.metal, bevel: .03 }); for (const y of [.5, 1.3, 2.1]) { b.box(.7, .08, 3, OLD, { at: [3.5, y, -8.4], bevel: .02 }); for (let i = 0; i < 4; i++) if (b.r() < .85) b.box(.5, .36 + b.r() * .12, .52, [0xb98a5a, 0x9a6a48, 0xc23238, 0x4f8a62][Math.floor(b.r() * 4)], { at: [3.48, y + .25, -9.5 + i * .74], lay: i % 2 ? L.wood : L.paper, bevel: .03, jit: .04 }); } for (let k = 0; k < 3; k++) b.lathe([[.2, 0], [.4, 0], [.44, .1], [.4, .22], [.2, .22]], 0x5a5468, { lay: L.metal, seg: 12, at: [-3.2 + k * .04, .02 + k * .22, -10.6] });
  /* spare strings on hooks, a ladder, a cane with a broken neck, the sled nobody has had time for */
  await ctx.rest?.();
  for (const [z, y] of [[-9.6, 2.5], [-8.7, 2.3], [-7.8, 2.55]]) { const q = []; for (let i = 0; i <= 14; i++) q.push([-3.72 + .02 * (i % 3), y + Math.cos(i * .9) * .34 - .1, z + Math.sin(i * .9) * .27]); b.tube(q, .025, 0x2f6a4a, { lay: L.snow, sides: 4, seg: 26 }); for (let i = 0; i < 9; i++) b.lathe([[0, -.12], [.05, -.05], [.02, .04]], [0xe0392c, 0xffb83a, 0x3f9a5a, 0x4a78d8][i % 4], { lay: L.snow, seg: 5, at: [-3.66, y + Math.cos(i * .7) * .36 - .14, z + Math.sin(i * .7) * .29] }); }
  await ctx.rest?.();
  for (const s of [-1, 1]) b.box(.1, 3.3, .1, OLD, { at: [3.3, 1.6, -5.75 + s * .28], rot: [0, 0, -.22] }); for (let k = 0; k < 8; k++) b.box(.07, .07, .56, OLD, { at: [2.98 + k * .09, .3 + k * .39, -5.75] }); b.tube([[-3.6, 0, -5.3], [-3.7, 1.4, -5.3], [-3.6, 1.75, -5.3], [-3.3, 1.8, -5.3], [-3.1, 1.6, -5.3]], .085, 0xffffff, { lay: L.stripe, sides: 6, seg: 12, tile: .7 });
  await ctx.rest?.();
  b.tube([[0, GH - .05, -7.6], [0, 3.1, -7.6]], .015, 0x2a2233, { sides: 3, seg: 1 }); b.lathe([[.06, .2], [.32, .02], [.34, -.02]], 0x5a8a70, { lay: L.metal, seg: 10, at: [0, 2.9, -7.6] }); b.lathe([[0, -.12], [.1, -.04], [.05, .1]], 0xffb04a, { lay: L.snow, seg: 7, at: [0, 2.88, -7.6], glow: 1.5 }); for (const s of [-1, 1]) b.box(.07, .07, 3.2, 0xaab0c8, { at: [s * (DW / 2 + .1), DH + .12, GF - 1.95], lay: L.metal }); b.box(.6, .4, .8, 0xc23238, { at: [0, GH - .28, GF - 3.7], lay: L.metal, bevel: .05 }); b.ink = false;

  /* ---- EVERY BULB HE OWNS, all on one dial */
  await ctx.rest?.();
  let n = 0; const roof = [], hroof = []; for (let i = 0; i <= 8; i++) { const p = prof((i - 4) / 4 * Ls, -.22, GF + .72); roof.push([p.x, p.y, p.z]); } bulbs(b, roof, { ...D, sag: .08, gap: .42, size: 1.35 }); bulbs(b, [[-DW / 2 - .35, .3, GF + .3], [-DW / 2 - .35, DH + .3, GF + .34], [0, DH + .42, GF + .36], [DW / 2 + .35, DH + .3, GF + .34], [DW / 2 + .35, .3, GF + .3]], { ...D, sag: .03, gap: .36 }); for (const y of [4.25, 4.95, 5.6]) { const w = gw(y) / 2 - .35; bulbs(b, [[-w, y, GF + .16], [0, y - .05, GF + .16], [w, y, GF + .16]], { ...D, sag: .16, gap: .4 }); }
  await ctx.rest?.();
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) bulbs(b, [[HO.x - 3.5, 3.5, HO.z + 3.7], [HO.x, 6.9 - k * .9, HO.z + 3.75], [HO.x + 3.2, 3.6, HO.z + 3.3]].slice(s < 0 ? 0 : 1, s < 0 ? 2 : 3), { ...D, sag: .1 + k * .2, gap: .42, size: 1.2 }); bulbs(b, [[HO.x - 3.2, 2.9, HO.z + 3.4], [HO.x, 3.05, HO.z + 5.1], [HO.x + 3, 2.9, HO.z + 5], [-4, 3.4, GF + .5]], { ...D, sag: .2, gap: .45 });
  /* three arches over the drive */
  await ctx.rest?.();
  for (const z of ARCH) { b.ink = true; const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; pts.push([-Math.cos(a) * 3.35, .1 + Math.pow(Math.sin(a), .72) * 3.65, z]); } b.tube(pts, .09, 0xffffff, { lay: L.stripe, sides: 6, seg: 24, tile: .9 }); b.ink = false; for (let i = 0; i < 12; i++) bulbs(b, [pts[i], pts[i + 1]].map(p => [p[0] * 1.03, p[1] + .12, p[2] + .06]), { ...D, sag: 0, gap: .3, start: n++, size: 1, round: !low }); for (const s of [-1, 1]) b.snow(.7, .7, .3, { at: [s * 3.35, .05, z], drip: 0, wob: .1, cell: .25, round: .35, seed: z + s }); }
  /* plywood candy canes along the drive, a cut-out snowman, a cut-out tree, a star */
  await ctx.rest?.();
  const cane = (x, z, h, f) => { const y = H(x, z); b.ink = true; b.tube([[x, y - .1, z], [x, y + h * .7, z], [x, y + h * .95, z], [x + f * .16, y + h, z], [x + f * .34, y + h * .95, z], [x + f * .38, y + h * .8, z]], .085, 0xffffff, { lay: L.stripe, sides: 6, seg: 12, tile: .7, glow: ON * .45 }); b.ink = false; }; for (const z of [9.4, 5.5, 2.1]) for (const s of [-1, 1]) cane(s * 4.1, z, 1.5, s);
  await ctx.rest?.();
  const cut = (x, z, ry, pts, lay, hex, gl = ON * .5) => { b.push(x, H(x, z), z, ry, -.05); b.ink = true; b.slab(pts, .08, lay, hex, { glow: gl }); b.box(.1, 1.4, .1, OLD, { at: [0, .6, -.12] }); b.ink = false; return b; };
  await ctx.rest?.();
  { const q = []; for (const [cy, R, a0, a1] of [[.7, .75, -.5, 1.15], [1.75, .52, -.75, 1.1], [2.5, .38, -.8, 1.57]]) for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; q.push([Math.cos(a) * R, cy + Math.sin(a) * R]); } const m = q.slice(0, -1).reverse().map(([x, y]) => [-x, y]); cut(-7.4, 4.2, .35, [...q, ...m], L.snow, 0xfff4e0); b.ink = true; b.slab([[-.5, 2.8], [.5, 2.8], [.5, 2.9], [.32, 2.9], [.3, 3.45], [-.3, 3.45], [-.32, 2.9], [-.5, 2.9]], .1, L.snow, 0x3a3048, { at: [0, 0, .03] }).slab([[-.46, 2.05], [.46, 2.05], [.42, 2.28], [-.42, 2.28]], .1, L.stripe, 0xffffff, { at: [0, 0, .04], glow: ON * .5 }).slab([[0, 2.42], [.55, 2.5], [0, 2.56]], .1, L.snow, 0xff8a2a, { at: [0, 0, .05], glow: ON * .6 }); for (const [x, y] of [[-.14, 2.65], [.14, 2.65], [0, 1.85], [0, 1.6], [0, 1.1], [0, .8]]) b.box(.09, .09, .05, 0x2a2438, { at: [x, y, .06], bevel: .015 }); b.ink = false; b.pop(); }
  await ctx.rest?.();
  { const t = []; for (const [w, y] of [[.3, 0], [.3, .4], [1.3, .4], [.75, 1.2], [1.05, 1.2], [.55, 2], [.8, 2], [0, 3.2]]) t.push([w, y]); cut(8.2, 1.4, -.5, [...t, ...t.slice(0, -1).reverse().map(([x, y]) => [-x, y])], L.needles, 0xb8e8c0); const s5 = R => { const q = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5; q.push([Math.cos(a) * R * (i % 2 ? .45 : 1), 3.3 + Math.sin(a) * R * (i % 2 ? .45 : 1)]); } return q; }; b.ink = true; b.slab(s5(.5), .12, L.snow, 0xffc040, { glow: ON }); b.ink = false; for (const [w, y] of [[1, .55], [.75, 1.35], [.5, 2.15]]) bulbs(b, [[-w, y + .1, .08], [0, y, .1], [w, y + .1, .08]], { ...D, sag: .12, gap: .32 }); b.pop(); }
  await ctx.rest?.();
  for (const [x, z, s] of [[-5.4, .4, 1.1], [9.9, 3, 1], [7.4, 10.2, .9], [-6.6, 9.6, 1]]) { shrub(b, x, H(x, z), z, s); const y = H(x, z), q = []; for (let i = 0; i <= 8; i++) q.push([x + Math.cos(i * .8) * .8 * s, y + (.3 + .1 * Math.sin(i * 2)) * s, z + Math.sin(i * .8) * .8 * s]); bulbs(b, q, { ...D, sag: 0, gap: .3, start: n += 3, size: .95 }); }
  /* THE SOCKET POST and the cables that give it away */
  await ctx.rest?.();
  b.push(PLUG.x, H(PLUG.x, PLUG.z), PLUG.z, -.5); b.ink = true; b.box(.3, 1.9, .24, OLD, { at: [0, .8, -.05], bevel: .04 }).box(1.1, 1.1, .28, 0x9aa0c0, { at: [0, 1.35, .1], lay: L.metal, bevel: .06 }); b.box(.75, .75, .08, 0xffeed2, { at: [0, 1.35, .26], lay: L.snow, bevel: .03 }); for (const s of [-1, 1]) b.box(.09, .2, .05, 0x1c1a22, { at: [s * .15, 1.38, .29], lay: L.snow }); b.box(1.25, .1, .4, 0x9aa0c0, { at: [0, 1.95, .12], lay: L.metal, bevel: .03 }); b.ink = false; b.snow(1.2, .42, .2, { at: [0, 2, .12], drip: .1, wob: .06, cell: .25, round: .15 }); b.box(.3, .3, .06, 0xffc040, { at: [0, 1.74, .27], lay: L.snow, glow: ON }); b.pop();
  await ctx.rest?.();
  const cable = (pts, r = .055, hex = 0x2f6a4a) => b.tube(pts.map(([x, z, y]) => [x, (y ?? Math.max(.03, height(x, z))) + .04, z]), r, hex, { lay: L.snow, sides: 5, seg: 22 }); cable([[5.9, -2.2], [5.1, -2.9], [4.6, -3.6], [4.3, -4.2], [4.2, GF + .35, 1.4], [4.1, GF + .3, 3.5]], .07); cable([[5.7, -2.3], [4.9, -1.4], [3.9, .2], [3.4, .4], [1.4, 1], [-1.2, .2], [-3.3, .4]]); cable([[5.8, -2.2], [5.4, .6], [3.6, 3.7], [3.9, 6], [3.4, 7.2]], .055, 0xb8402e); cable([[5.9, -2.2], [6.8, -.6], [7.6, .6], [8.1, 1.3]]); cable([[-3.4, .4], [-5, 1.6], [-6.6, 3], [-7.3, 4]], .055, 0xb8402e); cable([[5.7, -2.3], [4, -2.9], [0, -3.3], [-3, -2.9], [-5.6, -2.6], [-6.4, -2.8]], .055);
  /* everything he had left over: strings on the fences, spirals up the firs, giant baubles, a gingerbread man, light rain off the porch */
  await ctx.rest?.();
  for (const f of [[[-11.55, 2.5, 11], [-11.55, 2.55, 6], [-11.55, 2.5, 1], [-11.55, 2.5, -4]], [[11.55, 2.5, 2.6], [11.55, 2.5, -2], [11.55, 2.5, -7]]]) bulbs(b, f, { ...D, sag: .3, gap: .5, start: n += 2, size: 1.3 });
  await ctx.rest?.();
  for (const [x, z, S] of [[6.6, -9.8, 7.5], [9.6, -9.4, 9], [10.2, -5.4, 7]]) { const q = [], N = low ? 20 : 30; for (let i = 0; i <= N; i++) { const k = i / N, a = i * .62, R = (1 - k) * S * .27 + .2; q.push([x + Math.cos(a) * R, S * (.16 + .78 * k), z + Math.sin(a) * R]); } bulbs(b, q, { ...D, sag: .02, gap: .62, start: n += 2, size: 1.7 }); }
  await ctx.rest?.();
  for (const [x, z, r, c] of [[-9.4, 5.2, .62, 0xe0392c], [-8.7, 6.6, .45, 0xffb83a], [6.9, 5.2, .5, 0x3f9a5a], [8, 6, .68, 0xe0392c], [6.3, -4.6, .5, 0xffb83a]]) { const y = H(x, z) + r * .86; b.ink = true; b.lathe(Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + i / 8 * Math.PI * .97; return [Math.cos(a) * r, Math.sin(a) * r]; }), c, { lay: L.snow, seg: 14, at: [x, y, z], rot: [.25, x, .3], glow: ON * .75 }); b.push(x, y, z, x, .25, .3); b.lathe([[.17, r - .06], [.17, r + .1], [0, r + .1]], 0xc08a3a, { lay: L.brass, seg: 8 }); b.pop(); b.ink = false; }
  await ctx.rest?.();
  { const q = [[.12, .62], [.3, .02], [.62, .1], [.5, .95], [.52, 1.2], [1.05, 1.12], [1.12, 1.5], [.5, 1.62], [.38, 1.72], [.55, 2.05], [.42, 2.45], [0, 2.6]], m = q.slice(0, -1).reverse().map(([x, y]) => [-x, y]); cut(-9.9, .9, .6, [...q, ...m], L.snow, 0xb8703a); bulbs(b, [...q, ...m, q[0]].map(([x, y]) => [x * .9, .1 + y * .95, .07]), { ...D, sag: 0, gap: .3, size: .8, start: n += 2 }); b.ink = true; for (const [x, y, c] of [[-.17, 2.2, 0xfff0dc], [.17, 2.2, 0xfff0dc], [0, 1.45, 0xe0392c], [0, 1.1, 0x4f9a5a]]) b.box(.12, .12, .05, c, { at: [x, y, .06], lay: L.snow, bevel: .02 }); b.ink = false; b.pop(); }
  await ctx.rest?.();
  b.push(HO.x, 0, HO.z, HO.ry); for (let i = 0; i < 9; i++) { const x = -.1 + i * .38; bulbs(b, [[x, 2.85, 5.08], [x, 2.85 - .5 - .35 * ((i * 7) % 3) / 2, 5.1]], { ...D, sag: 0, gap: .25, start: n += 3, size: .85 }); } b.pop();
  /* the boxes it all came in: the step up to the porch roof */
  await ctx.rest?.();
  b.ink = true; for (const [x, y, z, w, h, r, c] of [[-5, .45, -2.9, 1.1, .8, .1, 0xb98a5a], [-5.05, 1.2, -2.95, .95, .7, -.2, 0xa87a4c], [-4.95, .4, -1.8, .8, .65, .35, 0xb98a5a]]) { b.push(x, y, z, r); b.box(w, h, w * .9, c, { lay: L.wood, bevel: .03, jit: .04 }).box(w + .02, h * .16, .14, 0xd8c08a, { at: [0, h * .43, w * .4], lay: L.snow }); b.pop(); } b.ink = false; b.cap(.95, .85, .16, [-5.05, 1.56, -2.95]); b.cap(.8, .7, .14, [-4.95, .73, -1.8]);
  /* the scaffold the herd is wired to */
  await ctx.rest?.();
  b.ink = true; b.box(6.9, .1, .1, OLD, { at: [-.1, RY + .86, GF - .3], jit: .02 }); for (const x of [-3, -1.5, 0, 1.4, 2.8]) { const y = RY + .1 - Math.abs(x) * Math.tan(A), h = RY + .9 - y; b.box(.1, h, .1, OLD, { at: [x, y + h / 2, GF - .3] }); } b.box(3.4, .08, .08, OLD, { at: [-1.5, RY + .2, GF - .36], rot: [0, 0, .42] }).box(3.4, .08, .08, OLD, { at: [1.4, RY + .2, GF - .36], rot: [0, 0, -.42] }); b.ink = false;
  /* yard */
  await ctx.rest?.();
  fence(b, -11.75, 11.7, -11.75, -11.7, { h: 2.4, one: true }); fence(b, -11.7, -11.75, -4.3, -11.75, { h: 2.6, one: true }); fence(b, 4.3, -11.75, 11.7, -11.75, { h: 2.6, one: true }); fence(b, 11.75, -11.7, 11.75, 2.8, { h: 2.4, one: true }); fence(b, 11.75, 9.2, 11.75, 11.7, { h: 2.4, one: true }); fence(b, -6.3, 11.75, -11.7, 11.75, { h: 1.25, pick: true, hex: 0xe0c9a8 }); fence(b, 11.7, 11.75, 6.3, 11.75, { h: 1.25, pick: true, hex: 0xe0c9a8 });
  await ctx.rest?.();
  for (const [x, z, S] of [[6.6, -9.8, 7.5], [9.6, -9.4, 9], [10.2, -5.4, 7], [-10.6, 9.8, 3.8], [10.4, 10.6, 3.2]]) fir(b, x, z, S, { tiers: S > 7 ? 6 : 4 }); for (const [x, z, w, d, h] of [[4.9, 8, 1.6, 3, .55], [-4.9, 7, 1.5, 3.2, .6], [-10, 5.6, 2.4, 3, .6], [8.8, -2.6, 2.6, 2, .6], [-10.6, -2, 1.6, 2.4, .6], [5.2, -6.4, 1.6, 3.4, .7]]) heap(b, x, z, w, d, h, { y: H(x, z) - .05 }); mailbox(b, 5.2, H(5.2, 10.6), 10.6, -.3, { hex: 0x3f8a5a }); bin(b, 5.2, H(5.2, -3.6), -3.7, .95, .1);
  await ctx.rest?.();
  if (ctx.showroom && !ctx.bare) { const q = new Bld(61); for (let i = 0; i < 6; i++) fir(q, -5 + i * 2 + noise(i) * .5, -15.4 - (i % 2) * 1.5, 5 + (i % 3), { tiers: 4 }); heap(q, 0, -15, 14, 7, .3); const m = q.mesh(M, [{ p: [0, 2.6, -11], r: 7, k: .8 }]); m.name = 'plug'; root.add(m); }
  await ctx.rest?.();
  const still = b.mesh(M, LAMPS, INK); still.name = 'still'; root.add(still);

  await ctx.rest?.();
  const part = (seed, f, mt = M, ink = INK, at = null) => { const q = new Bld(seed), g = new THREE.Group(); q.ink = true; f(q); g.add(q.mesh(mt, at ? LAMPS : [], ink, at)); root.add(g); return g; };
  /* the roof herd: bent tube lights in two poses that take turns, the way such signs run */
  await ctx.rest?.();
  const deer = (q, x, y, z, s, k, red) => { q.push(x, y, z, Math.PI / 2, 0, 0, s); const T = (p, c = 0xffb347) => q.tube(p, .045, c, { lay: L.snow, sides: 5, seg: Math.max(3, p.length * 2), glow: ON }); T([[0, 1.05, -.7], [0, 1.15, 0], [0, 1.1, .6], [0, 1.65, .95], [0, 1.95, 1.05], [0, 1.85, 1.45], [0, 1.65, 1.4], [0, 1.45, 1.1], [0, .8, .65], [0, .72, 0], [0, .78, -.65], [0, 1.05, -.72]]); for (const [z0, a] of k ? [[-.6, -.6], [-.45, -.25], [.45, .25], [.6, .6]] : [[-.6, .3], [-.45, .6], [.45, -.5], [.6, -.2]]) T([[0, .8, z0], [0, .45, z0 + a * .6], [0, .05, z0 + a * (k ? 1.1 : .5)]]); for (const e of [-1, 1]) T([[0, 1.95, 1], [e * .2, 2.3, .85], [e * .28, 2.65, .95]], 0xfff0c0); if (red) q.lathe([[0, -.12], [.13, 0], [0, .12]], 0xff3028, { lay: L.snow, seg: 7, at: [0, 1.82, 1.55], glow: ON * 1.2 }); q.pop(); };
  await ctx.rest?.();
  const herd = [0, 1].map(k => part(120 + k, q => { q.ink = false; for (let i = 0; i < 3; i++) deer(q, -2.7 + i * 2.25, RY + .92 + (k ? .1 : 0), GF - .3, .74, (k + i) % 2, i === 2); }, M, 0));
  await ctx.rest?.();
  const spin = part(125, q => { const s5 = R => { const o = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; o.push([Math.cos(a) * R * (i % 2 ? .42 : i % 4 ? .72 : 1), Math.sin(a) * R * (i % 2 ? .42 : i % 4 ? .72 : 1)]); } return o; }; q.slab(s5(.95), .16, L.snow, 0xffc040, { glow: ON }); q.slab(s5(.5), .24, L.snow, 0xff4a30, { glow: ON }); }); spin.position.set(0, 4.3 + 1, GF + .42); spin.scale.setScalar(.85);
  /* the plug, as big as a dog */
  await ctx.rest?.();
  const plug = part(126, q => { q.box(.6, .6, .5, 0xd2443c, { at: [0, 0, .32], lay: L.metal, bevel: .08 }); q.lathe([[.2, .55], [.13, .85], [.1, 1]], 0xd2443c, { lay: L.metal, seg: 9, rot: [Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) q.box(.08, .18, .3, 0xc08a3a, { at: [s * .15, .03, -.05], lay: L.brass, bevel: .015 }); q.tube([[.34, .2, .2], [.6, .26, .3], [.6, -.2, .3], [.34, -.2, .2]], .05, 0xffeed2, { lay: L.snow, sides: 5, seg: 8 }); q.tube([[0, 0, .95], [0, -.15, 1.35], [.05, -.75, 1.6], [.1, -1.3, 1.2], [.05, -1.55, .6]], .09, 0x2f6a4a, { lay: L.snow, sides: 6, seg: 10 }); }, M, INK);
  await ctx.rest?.();
  const sparks = part(127, q => { q.ink = false; for (let i = 0; i < 9; i++) { const a = i * 2.4, e = 1.3 * (i % 3) - .9; q.push(0, 0, 0, a, e); q.slab([[-.03, .16], [.06, .3], [0, .34], [.1, .62], [-.05, .4], [.02, .36]], .03, L.snow, i % 2 ? 0xfff0c0 : 0xffc040, { glow: 2 }); q.pop(); } }, M, 0);
  /* the door: four panels on a rail, up and round under the ceiling */
  await ctx.rest?.();
  const PN = 4, PH = DH / PN, panels = Array.from({ length: PN }, (_, i) => part(130 + i, q => { q.box(DW - .06, PH - .03, .1, 0xe8dcc0, { lay: L.wood, bevel: .025, jit: .02, tile: 2 }); for (let k = 0; k < 4; k++) q.box(.95, PH * .6, .05, 0xd8c4a0, { at: [-DW / 2 + .68 + k * 1.28, 0, .06], lay: L.wood, bevel: .02 }); if (i === 1) q.box(.5, .08, .12, 0x4a4152, { at: [0, 0, .12], lay: L.metal, bevel: .02 }); }, M, INK, new THREE.Matrix4().makeTranslation(0, PH * (i + .5), GF - .02)));
  await ctx.rest?.();
  const RAD = .42, rail = s => { const up = DH - .2; if (s < up) return [s, 0, 0]; const q = (s - up) / RAD; if (q < Math.PI / 2) return [up + Math.sin(q) * RAD, -(1 - Math.cos(q)) * RAD, q]; return [up + RAD, -RAD - (s - up - RAD * Math.PI / 2), Math.PI / 2]; }, putDoor = o => panels.forEach((g, i) => { const [y0, z0] = rail(PH * i + o), [y1, z1] = rail(PH * (i + 1) + o); g.position.set(0, (y0 + y1) / 2, GF - .02 + (z0 + z1) / 2); g.rotation.x = -Math.atan2(-(z1 - z0), y1 - y0); });

  await ctx.rest?.();
  const ch = chunks(M), fall = snowfall(22, 10, 22, low ? 80 : 170), sk = smoke(M, [[HO.x - 1.2, 8.8, HO.z - .8]]); root.add(ch.mesh, fall.mesh, sk.mesh); const light = actorLight(root, M, LAMPS);
  await ctx.rest?.();
  const box = (x0, z0, x1, z1, y1, y0 = 0) => { const s = { min: [x0, y0, z0], max: [x1, y1, z1] }; solids.push(s); return s; }, turn = (h, x, z, w, d, y0, y1) => { const c = Math.cos(h.ry), s = Math.sin(h.ry); solids.push(...solidRect(h.x + x * c + z * s, h.z - x * s + z * c, w, d, h.ry, y0, y1)); };
  await ctx.rest?.();
  box(-12, -12, -11.5, 12, 4); box(-12, -12, -4, -11.5, 4); box(4, -12, 12, -11.5, 4); box(11.5, -12, 12, 2.9, 4); box(11.5, 9.1, 12, 12, 4); box(-12, 11.5, -6.1, 12, 4); box(6.1, 11.5, 12, 12, 4); turn(HO, 0, 0, 6.6, 6.2, 0, 7); turn(HO, 1.4, 3.85, 2.8, 1.7, 0, .55); turn(HO, 1.4, 3.9, 3.2, 1.9, 3, 3.5); for (const s of [-1, 1]) { box(s < 0 ? -4.15 : 3.85, GB, s < 0 ? -3.85 : 4.15, GF, 6); box(s < 0 ? -4.1 : DW / 2, GF - .2, s < 0 ? -DW / 2 : 4.1, GF + .15, 6); } box(-4.2, GF - .2, 4.2, GF + .2, 7, DH); box(-4, GB, 4, GF, GH + 1, GH - .1); box(-3.85, -9.75, -2.9, -6.3, 1); box(3.15, -9.95, 3.85, -6.85, 2.5); box(-3.7, -11.1, -2.7, -10.1, .7); box(2.8, -6.1, 3.85, -5.4, 3); box(PLUG.x - .45, PLUG.z - .4, PLUG.x + .45, PLUG.z + .35, 2); for (const z of ARCH) for (const s of [-1, 1]) box(s * 3.35 - .12, z - .12, s * 3.35 + .12, z + .12, 2.6); box(-8, 4, -6.8, 4.5, 3); box(-10.4, .4, -9.3, 1.4, 2.7); box(-5.6, -3.45, -4.45, -2.4, 1.6); box(-5.4, -2.25, -4.5, -1.35, .75); box(-10, 4.6, -8.8, 5.8, 1.2); box(7.4, 5.4, 8.6, 6.6, 1.3); box(7.5, 1, 8.9, 1.8, 3);
  await ctx.rest?.();
  const doorBox = { min: [-DW / 2, 0, GF - .15], max: [DW / 2, DH, GF + .1] };
  await ctx.rest?.();
  const S = { out: 0, t: 9, open: 0, pw: 1, px: 0 }, P = V(0, 0, 0), home = V(PLUG.x + Math.sin(-.5) * .33, H(PLUG.x, PLUG.z) + 1.35, PLUG.z + Math.cos(-.5) * .33), away = V(PLUG.x - 1.1, .42, PLUG.z + 1.75); let T = 0, now = ctx.time; solids.push(doorBox);
  function set(out) { if (S.out === out) return; S.out = out; S.t = 0; P.copy(home); ch.puff(P, 6, 2); if (!out && !solids.includes(doorBox)) solids.push(doorBox); }
  function pose() { const k = S.px, e = ease(k), N0 = NIGHT[now] ?? 1; U.night.value = N0 * (1 + .85 * (1 - S.pw)); U.spill.value = S.open; plug.position.lerpVectors(home, away, e); plug.position.y += Math.sin(e * Math.PI) * .7; plug.rotation.set(-.35 * e + Math.sin(e * Math.PI) * -.8, -.5 - .5 * e, .25 * e, 'YXZ'); putDoor(S.open * (DH + .05)); U.gap.value = S.pw; U.mint.value = S.pw * (.9 + .1 * Math.sin(T * 3)); }
  await ctx.rest?.();
  const views = { front: { eye: [1.2, 2.3, 11.6], look: [-.2, 2.9, -4], man: [-.9, 0, 6.2] }, game: { game: [0, 3] }, face: { eye: [2.2, 1.9, 2.4], look: [-.4, 3.4, -4.6] }, after: { eye: [1, 2, 6.4], look: [-.1, 1.8, -6], man: [-.6, 0, -1.4] }, plug: { eye: [4.4, 1.8, 2.2], look: [5.6, 1.1, -2.2], man: [7.1, 0, -1.2] }, left: { eye: [-4.6, 2.2, 7], look: [-8.4, 2, -1] }, right: { eye: [4.6, 2.3, 7.8], look: [9, 1.4, -2] }, inside: { eye: [2.4, 1.9, -5], look: [-2.8, 1.5, -9.4] }, out: { eye: [-1.6, 1.9, -11.6], look: [1.2, 1.6, -2] }, top: { eye: [0, 34, 2], look: [0, 0, 0], fov: 50 } };
  await ctx.rest?.();
  pose(); root.updateMatrixWorld(true);
  await ctx.rest?.();
  return { root, views, ownLight: true, light, height, solids, moves: ['PULL THE PLUG', 'PLUG IT IN'], get open() { return S.open > .7; }, play(m) { set(m === 'PULL THE PLUG' ? 1 : 0); },
    hit(p, dir = V(0, 0, -1), k = 1) { if (p.distanceTo(plug.position) < 1.3) { set(S.out ? 0 : 1); return 'plug'; } if (Math.abs(p.x) < DW / 2 && Math.abs(p.z - GF) < .7 && p.y < DH && S.open < .5) { S.rat = 1; return 'door'; } ch.puff(p, 5, 1.8, H(p.x, p.z)); return 'snow'; },
    tick(dt) { T += dt; S.t += dt; U.time.value = T; fall.tick(dt); sk.tick(dt); ch.tick(dt); const t = S.t; if (S.out) { S.px = Math.min(1, t / .45); S.pw = t < .12 ? 1 : t < .75 ? (Math.sin(t * 61) > .35 ? .75 - t * .6 : .06) : 0; if (t > 1.5) S.open = Math.min(1, S.open + dt / 2.3); const i = solids.indexOf(doorBox); if (S.open > .7 && i >= 0) solids.splice(i, 1); } else { S.px = Math.max(0, S.px - dt / .35); if (S.px <= 0) S.pw = t < .9 ? (Math.sin(t * 47) > .1 ? .9 : .1) : Math.min(1, S.pw + dt * 3); S.open = Math.max(0, S.open - dt / 1.1); }
      sparks.visible = S.out ? t < .5 && Math.sin(t * 90) > -.2 : S.px <= 0 && t < .75 && Math.sin(t * 80) > .2; sparks.position.copy(home); sparks.rotation.y = Math.floor(t * 24) * 1.3; pose(); if (S.open > 0 && S.open < 1) for (const g of panels) g.position.x = Math.sin(T * 40 + g.position.y * 9) * .008; if (S.rat) { S.rat *= Math.exp(-6 * dt); for (const g of panels) g.position.z += Math.sin(T * 60 + g.position.y * 5) * .03 * S.rat; if (S.rat < .02) S.rat = 0; }
      const f = Math.floor(T * 2.4) % 2; herd[0].visible = !f; herd[1].visible = !!f; spin.rotation.z += dt * .9 * S.pw; },
    half: 12, time(n) { now = n; pose(); }, mouths: [{ at: [0, 0, 12], w: 12, dir: [0, 0, 1], name: 'street' }, { at: [0, 0, -12], w: 6, dir: [0, 0, -1], name: 'through the garage', shut: true }, { at: [12, 0, 6], w: 6, dir: [1, 0, 0], name: 'side lane' }],
    spots: { player: [[0, 0, 10], [-2, 0, 9.4], [2, 0, 9.4]], enemies: [[0, 0, -2.4], [-6, 0, 1], [8, 0, 5.4], [-8.6, 0, 7.4], [0, 0, -8]], high: [[HO.x + 1.4, 3.6, HO.z + 4]], cover: [[-7.4, 0, 3], [6.8, 0, -3.4]], loot: [[-2.2, 0, -8], [2.4, 0, -9.6]], presents: [[2.2, 0, -7.4]], plug: [home.x, home.y, home.z + .5] },
    dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); } }; }
