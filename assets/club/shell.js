// Walls, floor, ceiling, windows, door. Each wall is a part of its own: the camera takes away the one it stands behind (see.js).
import * as T from 'three';
import { HX, HZ, FY, H, CEIL, WALL, PL, DOOR, WINF, WINR, sheet } from './plan.js';
const W = 0xffffff, WD = { c: 0x4d3a28, t: 'wood', ink: .012 }, FR = { c: 0x6d2620, t: 'paint', ink: .012 }, WT = { pl: 'wall', w: 4.4, h: 3.6 };
// one window from the inside: frame, cross, sill, and the poor little town behind it
function pane(B, [cx, cz], ry, w, y0, y1, uv = [0, 0, 1, 1], n = 1) {
  B.push(cx, 0, cz, ry); const a = -w / 2, b = w / 2, g = .10;
  B.quad([a, y0, -.15], [b, y0, -.15], [b, y1, -.15], [a, y1, -.15], { pl: PL.window, c: W, e: .8, ink: 0, uv }); for (const [x0, x1] of [[a - g, a], [b, b + g]]) B.box(x0, x1, y0 - .02, y1 + g, -.16, .05, FR); B.box(a - g, b + g, y1, y1 + g, -.16, .06, FR); B.box(a - .16, b + .16, y0 - .07, y0, -.16, .16, { ...FR, c: 0x7d3028 });
  for (let i = 1; i <= n; i++) B.box(a + w * i / (n + 1) - .025, a + w * i / (n + 1) + .025, y0, y1, -.12, -.06, FR); B.box(a, b, (y0 + y1) / 2 + .18, (y0 + y1) / 2 + .23, -.12, -.06, FR);
  // two strokes of light in the glass, snow that has blown into the corners
  for (const [x, l] of [[.18, .5], [.26, .3]]) B.seg([a + w * x, y0 + .3, -.14], [a + w * x + l * .4, y0 + .3 + l, -.14], .018, 0x7fb0a6, 0); for (const [x, s] of [[a, 1], [b, -1]]) B.poly([[x, y0, -.13], [x + s * .34, y0, -.13], [x + s * .12, y0 + .07, -.13], [x, y0 + .2, -.13]].slice()[s > 0 ? 'slice' : 'reverse'](), { c: 0xb7c9ba, e: .6, ink: .006 }); B.pop();
}
export function shell(P, o = {}) {
  const y = FY, F = P.part('front', { mat: 'wood' }), R = P.part('right', { mat: 'wood' }), K = P.part('back', { mat: 'wood' }), L = P.part('left', { mat: 'wood' }), G = P.part('floor', { mat: 'wood' }), C = P.part('roof', { mat: 'wood' }), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], X_ = [-1, 0, 0], Z_ = [0, 0, -1];
  sheet(G, [-HX, y, HZ], X, Z_, 2 * HX, 2 * HZ, { pl: 'floor', w: 2.6, h: 2.6 }, [], .37); G.box(-HX, HX, y - .1, y - .01, -HZ, HZ, { c: 0x2a211a, ink: 0 });
  // the same boards go on under the walls: the camera often stands out there, where a wall has made way
  { const A = P.part('apron', { mat: 'wood' }), q = 4, t = { pl: 'floor', w: 2.6, h: 2.6 }, f = (x0, x1, z0, z1) => sheet(A, [x0, y - .004, z1], X, Z_, x1 - x0, z1 - z0, t, [], 1.3); f(-HX - q, HX + q, HZ, HZ + q); f(-HX - q, HX + q, -HZ - q, -HZ); f(-HX - q, -HX, -HZ, HZ); f(HX, HX + q, -HZ, HZ); }
  sheet(C, [-HX, CEIL, -HZ], X, Z, 2 * HX, 2 * HZ, { pl: 'ceiling', w: 3.0, h: 3.0 }, [], .6, { c: 0xe6c2ae });
  const f = (x, z, d) => [HX - x, HX - z, d[0], d[1]]; // the front wall runs the other way round
  sheet(F, [HX, y, HZ], X_, Y, 2 * HX, H, WT, [f(DOOR.x + DOOR.w / 2, DOOR.x - DOOR.w / 2, [0, DOOR.h]), f(WINF.x1, WINF.x0, [WINF.y0, WINF.y1])]);
  sheet(R, [HX, y, -HZ], Z, Y, 2 * HZ, H, WT, WINR.map(w => [w.z - w.w / 2 + HZ, w.z + w.w / 2 + HZ, w.y0, w.y1])); sheet(K, [-HX, y, -HZ], X, Y, 2 * HX, H, WT); sheet(L, [-HX, y, HZ], Z_, Y, 2 * HZ, H, WT);
  // skirting, a rail at the height of a chair, a beam under the ceiling
  const trim = (B, a, b, z, ry, gap) => { B.push(...(ry === 0 ? [0, y, z] : ry === 1 ? [z, y, 0] : ry === 2 ? [0, y, z] : [z, y, 0]), [0, -Math.PI / 2, Math.PI, Math.PI / 2][ry]); for (const [p, q] of gap ? [[a, gap[0]], [gap[1], b]] : [[a, b]]) { B.box(p, q, 0, .16, 0, .03, WD); B.box(p, q, .98, 1.05, 0, .035, WD); } B.box(a, b, H - .14, H, 0, .06, WD); B.pop(); };
  trim(K, -HX, HX, -HZ, 0); trim(R, -HZ, HZ, HX, 1); trim(F, -HX, HX, HZ, 2, [-DOOR.x - DOOR.w / 2 - .09, -DOOR.x + DOOR.w / 2 + .09]); trim(L, -HZ, HZ, -HX, 3);
  for (const w of WINR) pane(R, [HX, w.z], -Math.PI / 2, w.w, y + w.y0, y + w.y1, w.z < 0 ? [0, .14, .72, 1] : [1, .14, .28, 1]);
  { const w = WINF.x1 - WINF.x0, m = (WINF.x0 + WINF.x1) / 2; pane(F, [m, HZ], Math.PI, w, y + WINF.y0, y + WINF.y1, [0, .1, 1, .62], 2); }
  // the door and its frame; it opens outwards
  for (const s of [-1, 1]) F.box(DOOR.x + s * (DOOR.w / 2 + .045) - .045, DOOR.x + s * (DOOR.w / 2 + .045) + .045, y, y + DOOR.h + .09, HZ - .05, HZ + WALL + .03, FR); F.box(DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, y + DOOR.h, y + DOOR.h + .09, HZ - .05, HZ + WALL + .03, FR);
  const D = P.part('door', { at: [DOOR.x - DOOR.w / 2, y, HZ + .11], mat: 'wood', hp: 60 }), w = DOOR.w, h = DOOR.h, RD = { c: 0x8a2c24, t: 'planks', ink: .012 }, pw = [.24, w - .24, 1.18, 1.86];
  D.box(.01, w - .01, .02, pw[2], -.03, .03, RD); D.box(.01, w - .01, pw[3], h - .01, -.03, .03, RD); D.box(.01, pw[0], pw[2], pw[3], -.03, .03, RD); D.box(pw[1], w - .01, pw[2], pw[3], -.03, .03, RD); D.box(pw[0], pw[1], pw[2], pw[3], -.006, .006, { c: 0xd08f3a, e: .7, ink: .01 });
  for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { D.seg([pw[0] + (pw[1] - pw[0]) * i / 6, pw[2], s * .009], [pw[0] + (pw[1] - pw[0]) * i / 6, pw[3], s * .009], .006, 0x5b3418, 0); D.seg([pw[0], pw[2] + (pw[3] - pw[2]) * i / 6, s * .009], [pw[1], pw[2] + (pw[3] - pw[2]) * i / 6, s * .009], .006, 0x5b3418, 0); }
  D.box(.04, w - .04, .06, .34, .031, .036, { c: 0x8d8a76, t: 'metal', ink: .008 }); D.box(.04, w - .04, .06, .34, -.036, -.031, { c: 0x8d8a76, t: 'metal', ink: .008 }); for (const s of [-1, 1]) { D.pipe([[w - .1, .92, s * .035], [w - .1, .92, s * .08], [w - .1, 1.12, s * .08], [w - .1, 1.12, s * .035]], .014, { c: 0xb08a3a, t: 'metal' }, 6); }
  // the outside: brick, and a flat lid of snow
  if (o.out !== 0) o.front?.(P, F); else for (const [B, a] of [[F, [-HX - WALL, HX + WALL, HZ, HZ + WALL]]]) { const br = { c: 0x7a3a2c, t: 'brick', ink: .014 }, y1 = CEIL + .1, x0 = DOOR.x - DOOR.w / 2 - .09, x1 = DOOR.x + DOOR.w / 2 + .09; B.box(a[0], x0, 0, y1, HZ + .01, a[3], br); B.box(x0, x1, y + DOOR.h + .09, y1, HZ + .01, a[3], br); B.box(x1, WINF.x0 - .1, 0, y1, HZ + .17, a[3], br); B.box(WINF.x0 - .1, WINF.x1 + .1, 0, y + WINF.y0, HZ + .17, a[3], br); B.box(WINF.x0 - .1, WINF.x1 + .1, y + WINF.y1 + .1, y1, HZ + .17, a[3], br); B.box(WINF.x1 + .1, a[1], 0, y1, HZ + .01, a[3], br); }
  const side = { c: 0x6d3529, t: 'brick', ink: .014 }; R.box(HX + .17, HX + WALL, 0, CEIL + .1, -HZ - WALL, HZ, side); L.box(-HX - WALL, -HX - .01, 0, CEIL + .1, -HZ - WALL, HZ, side); K.box(-HX, HX, 0, CEIL + .1, -HZ - WALL, -HZ - .01, side); C.box(-HX - WALL, HX + WALL, CEIL + .02, CEIL + .2, -HZ - WALL, HZ + WALL, { c: 0x2c2a24, ink: .014 });
  // what stops you
  const T1 = CEIL + .2; P.box(-HX - WALL, DOOR.x - DOOR.w / 2, 0, T1, HZ - .02, HZ + WALL); P.box(DOOR.x + DOOR.w / 2, HX + WALL, 0, T1, HZ - .02, HZ + WALL); P.box(DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, y + DOOR.h, T1, HZ - .02, HZ + WALL); P.box(DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, y, y + DOOR.h, HZ + .07, HZ + .15, 'door');
  P.box(-HX - WALL, HX + WALL, 0, T1, -HZ - WALL, -HZ + .02); P.box(HX - .02, HX + WALL, 0, T1, -HZ, HZ); P.box(-HX - WALL, -HX + .02, 0, T1, -HZ, HZ); P.box(-HX - WALL, HX + WALL, 0, FY, -HZ - WALL, HZ + WALL); P.box(-HX - WALL, HX + WALL, CEIL, T1, -HZ - WALL, HZ + WALL, null, 'roof');
}
