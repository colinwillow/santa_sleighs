// THE CHIMNEY COTTAGE: a small crooked house to hang the stack on, for the live game (12v_chimhouse). It goes into the stack's own geometry: no draw of its own.
// Stack space: the flue's middle on the roof line is 0, 0, 0; the ridge runs along z, the front door faces +z, the street is at y = GROUND.
// cottage(P) returns { roofY(x), solids, door, ground }; solids = boxes in stack space (steps of presents up the right side: the easy way onto the roof).
import { S, THREE, chunk, sweep, ball, tris, rng } from './core.js';
const PI = Math.PI;
export const GROUND = -5.35, HX = 3.55, Z0 = -4.4, Z1 = 2.9, KNEE = 2.25, EAVE = 4.1;
/* the roof: gentle at the top where he walks, steep below the knee */
const P0 = .4, P1 = .95, line = x => { x = Math.abs(x); return x < KNEE ? -x * P0 : -KNEE * P0 - (x - KNEE) * P1; };
export const roofY = x => line(x) + .16;
const STEPS = [[4.75, 1.75, 1.5, .95, 1.5, 0], [4.6, .15, 1.45, 1.75, 1.5, 1], [4.5, -1.4, 1.4, 2.45, 1.45, 3]];
const WRAP = [[S.wrapRed, 0xffeed2], [S.wrapGreen, 0xd8a03a], [S.wrapStripe, 0x35684a], [S.wrapStar, 0xffc24a]];
/* bad = the naughty twin: the same house to the last nail, only the light in the windows is green. warmWindows(P) turns a built one warm again (the tree is beaten) */
export const GLOW = { warm: 0xffb455, bad: 0x8dff5a, lamp: 0xffb040, badLamp: 0x86ff48 };
export function warmWindows(P) { const a = P.geo.attributes.color, A = a.array, c = v => [v >> 16 & 255, v >> 8 & 255, v & 255], S = [[c(GLOW.bad), c(GLOW.warm)], [c(GLOW.badLamp), c(GLOW.lamp)]]; let n = 0; for (let i = 0; i < A.length; i += 4) { if (A[i + 3] < 90) continue; const r = A[i], g = A[i + 1], b = A[i + 2]; for (const [f, t] of S) { const k = g / f[1]; if (k > .3 && Math.abs(r - f[0] * k) < 12 && Math.abs(b - f[2] * k) < 12) { for (let j = 0; j < 3; j++) A[i + j] = Math.min(255, t[j] * k); n++; break; } } } a.needsUpdate = true; return n; }
/* built in one go, or (cottageLater) with a breath between its parts, for a house that rises while he plays: the same house to the last nail */
export function cottage(P, o) { const g = parts(P, o); for (;;) { const q = g.next(); if (q.done) return q.value; } }
export async function cottageLater(P, lap, o) { const g = parts(P, o); for (;;) { const q = g.next(); if (q.done) return q.value; await lap(); } }
function* parts(P, { seed = 14, bad = false } = {}) { const r = rng(seed), g = GROUND, wallTop = line(HX), mid = (Z0 + Z1) / 2, D = Z1 - Z0, wood = (w, h, d, at, tint, o = {}) => P.box(w, h, d, S.wood, tint, { at, r, jit: .02, bevel: .03, dv: 1.1, ...o }), BARK = 0x5a3a34, OAK = 0x8a5a40, warm = bad ? GLOW.bad : GLOW.warm;
  P.prop('cottage', { hp: Infinity });
  yield;
  /* the walls: warm plaster between crooked timbers on a stone foot. A gable follows the roof line */
  yield;
  P.part(null, { name: 'walls', ink: false }); const top = x => line(x) - .12, xs = [-HX, -KNEE, -1.2, 0, 1.2, KNEE, HX];
  yield;
  for (const s of [1, -1]) { const V = [], T = []; xs.forEach((x, i) => { V.push([x * s, g, s > 0 ? Z1 : Z0], [x * s, top(x), s > 0 ? Z1 : Z0]); if (i) { const a = i * 2; T.push([a - 2, a, a + 1], [a - 2, a + 1, a - 1]); } }); for (let y = 0; y < 1; y++) P.add(tris(V, T), S.plaster, 0xc9836a, { du: .2, dv: .2 }); }
  yield;
  for (const s of [1, -1]) P.add(tris([[s * HX, g, Z0], [s * HX, g, Z1], [s * HX, wallTop, Z1], [s * HX, wallTop, Z0]], s > 0 ? [[0, 2, 1], [0, 3, 2]] : [[0, 1, 2], [0, 2, 3]]), S.plaster, 0xc9836a, { du: .2, dv: .3 });
  yield;
  P.part(null, { name: 'foot' }); for (const z of [Z1, Z0]) for (let x = -HX; x < HX - .1;) { const w = Math.min(.55 + r() * .4, HX - x); if (z < 0 || Math.abs(x + w / 2 + 1.35) > .8) P.box(w - .02, .5 + r() * .14, .3, S.stone, [0x8d83a0, 0x7d7494, 0x9a8c9e][Math.floor(r() * 3)], { at: [x + w / 2, g + .27, z], r, jit: .04, bevel: .07, du: .8, dv: .8 }); x += w; }
  yield;
  for (const s of [1, -1]) for (let z = Z0; z < Z1 - .1;) { const w = Math.min(.6 + r() * .4, Z1 - z); P.box(.3, .5 + r() * .14, w - .02, S.stone, [0x8d83a0, 0x7d7494, 0x9a8c9e][Math.floor(r() * 3)], { at: [s * HX, g + .27, z + w / 2], r, jit: .04, bevel: .07, du: .8, dv: .8 }); z += w; }
  yield;
  P.part(null, { name: 'timbers' }); for (const z of [Z1 + .04, Z0 - .04]) { for (const x of [-HX, HX]) wood(.3, wallTop - g + .1, .22, [x, (wallTop + g) / 2, z], BARK, { seg: 3, jit: .05 }); wood(HX * 2 + .3, .24, .2, [0, wallTop - .05, z], BARK, { seg: 4, jit: .05 }); for (const s of [1, -1]) wood(1.9, .17, .16, [s * 1.35, -1.55, z], BARK, { rot: [0, 0, -s * .75], jit: .03 }); wood(.22, 1.9, .18, [0, -1.35, z], BARK, { jit: .03 }); }
  yield;
  for (const s of [1, -1]) { wood(.2, .22, D, [s * (HX + .03), wallTop - .1, mid], BARK, { seg: 3, jit: .04 }); for (const z of [-2.2, .3]) wood(.18, wallTop - g, .2, [s * (HX + .03), (wallTop + g) / 2, z], BARK, { seg: 2, jit: .04 }); }
  yield;
  /* the roof: planks underneath, shingles in crooked rows, a thick quilt of snow with a lip that hangs over */
  yield;
  P.part(null, { name: 'roof' }); const seg = [[0, KNEE], [KNEE, EAVE]]; for (const s of [1, -1]) for (const [a, b] of seg) { const L = Math.hypot(b - a, line(b) - line(a)), an = Math.atan2(line(a) - line(b), b - a), n = a ? 5 : 2; P.box(L + .1, .12, D + .9, S.wood, 0x743848, { at: [s * (a + b) / 2, (line(a) + line(b)) / 2 - .13, mid], rot: [0, 0, -s * an], plain: 1, du: .5, dv: .5 });
    if (a) for (let i = 0; i < n; i++) for (let j = 0; j < 12; j++) { if (!(j % 4)) yield; const u = (i + .5) / n, x = a + (b - a) * u, z = Z0 - .42 + (j + .5 + (i % 2) * .4 - .2) / 12 * (D + .84); P.add(chunk(L / n + .12, .07, (D + .84) / 12 - .02, { bevel: .02, jit: .02, r }), S.wood, [0x8a3f4c, 0x743848, 0x9a4a50][Math.floor(r() * 3)], { fine: i < n - 1, at: [s * x, line(x) - .02, z], rot: [(r() - .5) * .03, 0, -s * (an + .06)], du: 1, dv: 1 }); } }
  yield;
  P.part(null, { name: 'snow' }); { const nz = 14, cols = [-3.42, -3.36, -3.0, -KNEE - .1, -1.5, -.75, 0, .75, 1.5, KNEE + .1, 3.0, 3.36, 3.42], V = [], T = [], nx = cols.length; for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) { const e = i < 2 || i > nx - 3, o = i === 0 || i === nx - 1, ez = j === 0 || j === nz, k = .34 * Math.sin(j * 1.9 + (i > 3 ? 2 : 0)) + .2 * Math.sin(j * 3.1), x = cols[i] + (e ? Math.sign(cols[i]) * k : 0), z = Z0 - .5 + (D + 1) * j / nz; V.push(x, line(x) + (o ? -.02 : e ? .15 : ez ? .1 : .16 + .035 * Math.sin(i * 1.7 + j * 1.3)), z); if (i && j) { const q = j * nx + i; T.push(q, q - nx - 1, q - 1, q, q - nx, q - nx - 1); } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); sg.setIndex(T); sg.computeVertexNormals(); P.add(sg, S.plain, 0xe8ecff, {}); }
  yield;
  for (const z of [Z1 + .47, Z0 - .47]) P.add(sweep([-3.5, -KNEE, -1.1, 0, 1.1, KNEE, 3.5].map((x, i) => [x, line(x) + .03, z + .04 * Math.sin(i * 2)]), [[.12, .11], [.17, .15], [.15, .13], [.2, .17], [.14, .13], [.18, .15], [.11, .1]], { seg: 7, up: [0, 1, 0] }), S.plain, 0xf2f4ff, {});
  yield;
  { const ic = (x, y, z, l) => P.add(new THREE.ConeGeometry(.045, l, 5, 1, true), S.plain, 0xc8dcff, { fine: true, at: [x, y - l / 2, z], rot: [PI, 0, 0], spec: 1 }); for (const s of [1, -1]) for (let i = 0; i < 9; i++) ic(s * (EAVE + .02), line(EAVE) - .1, Z0 + (i + r()) / 9 * D, .16 + r() * .4); for (let i = 0; i < 6; i++) { const x = (r() - .5) * 6; ic(x, line(x) - .05, Z1 + .5, .15 + r() * .3); } }
  yield;
  /* carved boards along the front gable */
  yield;
  P.part(null, { name: 'barge' }); for (const s of [1, -1]) for (const [a, b] of seg) { const L = Math.hypot(b - a, line(b) - line(a)); wood(L + .08, .26, .09, [s * (a + b) / 2, (line(a) + line(b)) / 2 - .2, Z1 + .48], 0xb3402e, { rot: [0, 0, -s * Math.atan2(line(a) - line(b), b - a)] }); }
  yield;
  /* windows: painted warm rooms, a cross of wood, snow on the sill, a shutter */
  const win = (x, y, z, ry, w, h) => { const c = Math.cos(ry), s = Math.sin(ry), at = (u, v, o) => [x + c * u + s * o, y + v, z - s * u + c * o], ro = { rot: [0, ry, 0] }; P.part(null, { name: 'pane', ink: false, cast: false }); P.box(w, h, .03, S.plaster, warm, { at: at(0, 0, .03), ...ro, plain: 1, lit: .75, du: .5, dv: .5 }); P.box(w * .3, h * .42, .02, S.velvet, 0xa03028, { at: at(-w * .33, h * .28, .05), ...ro, plain: 1, lit: .35 }); P.box(w * .3, h * .42, .02, S.velvet, 0xa03028, { at: at(w * .33, h * .28, .05), ...ro, plain: 1, lit: .35 });
    P.part(null, { name: 'win' }); for (const q of [1, -1]) { wood(.1, h + .1, .12, at(q * w / 2, 0, .07), OAK, ro); wood(w + .14, .1, .12, at(0, q * h / 2, .07), OAK, ro); } wood(.05, h, .06, at(0, 0, .08), OAK, { ...ro, plain: 1 }); wood(w, .05, .06, at(0, .05, .08), OAK, { ...ro, plain: 1 }); wood(w + .4, .1, .26, at(0, -h / 2 - .1, .13), OAK, ro); P.box(w + .34, .12, .24, S.plain, 0xe8ecff, { at: at(0, -h / 2 - .01, .15), ...ro, r, jit: .04, bevel: .05, seg: 3 }); for (const q of [1, -1]) wood(.3, h + .04, .06, at(q * (w / 2 + .23), 0, .08), 0x3f6b52, { rot: [0, ry, 0] }); };
  win(1.45, g + 1.75, Z1, 0, 1.15, 1.05); yield; win(0, -1.62, Z1, 0, .6, .62); yield; win(HX, g + 1.75, -2.75 - .55, PI / 2, .9, 1); for (const z of [-3.2, -.95, 1.5]) { yield; win(-HX, g + 1.75, z, -PI / 2, .95, 1.05); } yield; win(0, g + 1.75, Z0, PI, 1.2, 1.05);
  yield;
  /* the front door: green planks, a wreath, a step, a lantern on each side */
  const dx = -1.35; P.part(null, { name: 'door' }); for (let i = 0; i < 4; i++) wood(.29, 2.2, .1, [dx - .44 + i * .293, g + 1.3, Z1 + .05], 0x3f6b52, { jit: .012 }); for (const s of [1, -1]) wood(.2, 2.5, .24, [dx + s * .68, g + 1.25, Z1 + .08], BARK, { seg: 2 }); wood(1.75, .24, .28, [dx, g + 2.55, Z1 + .1], BARK, { seg: 2 }); P.box(1.7, .16, .3, S.plain, 0xe8ecff, { at: [dx, g + 2.74, Z1 + .12], r, jit: .05, bevel: .06, seg: 3 }); P.add(ball(.06, 8, 6), S.brass, 0xffd596, { at: [dx + .42, g + 1.2, Z1 + .15], spec: 1 }); P.box(1.7, .2, .75, S.stone, 0x8d83a0, { at: [dx, g + .1, Z1 + .45], r, jit: .04, bevel: .05 });
  yield;
  { const ring = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * PI * 2; return [dx + Math.cos(a) * .27, g + 1.72 + Math.sin(a) * .27, Z1 + .17]; }); P.add(sweep(ring, [[.09, .07]], { seg: 6, close: true, up: [0, 0, 1] }), S.fir, 0x3c8a60, { uv: 'own', rep: [1, 6] }); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; P.add(ball(.035, 5, 4), S.plain, 0xe0303c, { fine: true, at: [dx + Math.cos(a) * .28, g + 1.72 + Math.sin(a) * .28, Z1 + .24] }); } }
  yield;
  for (const s of [1, -1]) { const x = dx + s * 1.02, y = g + 2.05; P.part(null, { name: 'lantern' }); wood(.06, .06, .34, [x, y + .26, Z1 + .18], 0x3a3048, { plain: 1 }); P.box(.2, .05, .2, S.iron, 0x8a8296, { at: [x, y + .16, Z1 + .3], plain: 1 }); P.box(.16, .05, .16, S.iron, 0x8a8296, { at: [x, y - .15, Z1 + .3], plain: 1 }); P.box(.13, .26, .13, S.plain, bad ? GLOW.badLamp : GLOW.lamp, { at: [x, y, Z1 + .3], plain: 1, lit: 1 }); }
  yield;
  /* fat bulbs along the eaves and up the front gable */
  yield;
  P.part(null, { name: 'bulbs', ink: false, cast: false }); { const col = [0xffa62e, 0xff4a30, 0x58c45c, 0xffc84a, 0x5a86ff], bulb = (x, y, z, i) => { P.add(P.low ? ball(.08, 5, 3) : ball(.075, 6, 5), S.plain, col[i % 5], { fine: i % 2 > 0, at: [x, y, z], scale: [1, 1.45, 1], lit: .95, tw: (i % 5 + 1) * .15 + .02 }); }; let k = 0; for (let i = 0; i <= 18; i++) { const x = -EAVE + i / 18 * EAVE * 2; bulb(x, line(x) - .42 + .05 * Math.sin(i * 2.2), Z1 + .55, k++); } for (const s of [1, -1]) for (let i = 1; i <= 13; i++) bulb(s * (EAVE + .06), line(EAVE) - .22 + .06 * Math.sin(i * 2.4), Z1 + .4 - i / 13 * (D + .8), k++); }
  yield;
  /* drifts against the walls */
  yield;
  P.part(null, { name: 'drift' }); for (const [x, z, rx, h, rz] of [[2.4, Z1 + .3, 1.3, .55, .6], [-3.1, Z1 + .2, .9, .5, .5], [-HX - .2, -1.9, .6, .6, 1.9], [HX + .2, -3.7, .6, .7, .9], [.2, Z0 - .25, 2.6, .5, .6]]) P.add(new THREE.SphereGeometry(1, P.low ? 9 : 12, P.low ? 4 : 6, 0, PI * 2, 0, PI / 2), S.plain, 0xdfe5ff, { at: [x, g - .02, z], scale: [rx, h, rz], uv: 'box' });
  yield;
  /* the way up: three big presents like stairs, snow on their lids */
  const solids = [{ min: [-HX - .1, g, Z0 - .1], max: [HX + .1, wallTop, Z1 + .1] }]; STEPS.forEach(([x, z, w, h, d, look], i) => { const [cell, rib] = WRAP[look]; P.part(null, { name: 'step' }); P.box(w - .1, h - .22, d - .1, cell, 0xffffff, { at: [x, g + (h - .22) / 2, z], uv: 'face', bevel: .03 }); P.box(w, .24, d, cell, 0xffffff, { at: [x, g + h - .12, z], uv: 'face', bevel: .04 }); P.box(.22, h + .01, d + .02, S.velvet, rib, { at: [x, g + h / 2, z], plain: 1 }); P.box(w + .02, h + .01, .22, S.velvet, rib, { at: [x, g + h / 2, z], plain: 1 }); P.box(w * .72, .1, d * .7, S.plain, 0xf0f3ff, { at: [x + .1, g + h + .03, z - .08], r, jit: .1, bevel: .05, seg: 3 }); if (i < 2) for (const s of [1, -1]) P.add(sweep([[0, 0, 0], [s * .2, .2, .02], [s * .42, .17, 0], [s * .34, .02, 0], [0, 0, 0]], [[.05, .03], [.12, .03], [.15, .03], [.11, .03], [.05, .03]], { seg: 5, cap: false, up: [0, 0, 1] }), S.velvet, rib, { fine: true, at: [x - w * .3, g + h + .02, z + d * .34], uv: 'own' }); solids.push({ min: [x - w / 2, g, z - d / 2], max: [x + w / 2, g + h, z + d / 2], step: true }); });
  yield;
  /* the roof as steps of a hand's height */
  yield;
  for (const s of [1, -1]) for (let a = 0; a < EAVE; a += .25) { const b = Math.min(EAVE, a + .25), y = roofY((a + b) / 2); solids.push({ min: [s > 0 ? a : -b, a < HX ? wallTop - .3 : y - .35, Z0 - .45], max: [s > 0 ? b : -a, y, Z1 + .45], roof: true }); }
  return { roofY, solids, ground: g, door: [dx, g, Z1 + 1.9], front: Z1 }; }
