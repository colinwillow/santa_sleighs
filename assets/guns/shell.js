// The room itself: floor, ceiling, four walls (each a part of its own: the camera takes away the one it stands behind, assets/see.js), two doors, what stops you.
import { sheet, HX, HZ, FY, H, CEIL, WALL, X0, Z, PL, DOOR, BACK, WINF, BAR } from './plan.js';
import { WD, RED, GR, IR, BR, cyl, rod, torus, ball, string, tinsel } from './bits.js';
const X = [1, 0, 0], X_ = [-1, 0, 0], Y = [0, 1, 0], ZP = [0, 0, 1], ZN = [0, 0, -1], W = { pl: PL.wall, w: 3.0, h: H }, FL = { pl: PL.floor, w: 2.4, h: 2.4 }, CE = { pl: PL.ceiling, w: 2.6, h: 2.6 };
// a door leaf hanging at 0,0,0, w wide to +x. Four yellow panes above, two panels below, as on the picture
export function leaf(D, w, h, c, lit) {
  const m = { c, t: 'paint', ink: .010 }, k = .10, g0 = 1.18, g1 = h - .20, t = .022; for (const [a, b, p, q] of [[.01, k, .02, h], [w - k, w - .01, .02, h], [k, w - k, .02, .24], [k, w - k, g0 - .16, g0], [k, w - k, g1, h]]) D.box(a, b, p, q, -t, t, m); D.box(k, w - k, .24, g0 - .16, -t * .5, t * .5, { ...m, c: c - 0x120604 }); D.box(w / 2 - .035, w / 2 + .035, .24, g0 - .16, -t, t, m);
  const a = k, b = w - k, on = { c: lit, e: .85, ink: 0 }; D.box(a, b, g0, g1, -.004, .004, on); D.box(w / 2 - .016, w / 2 + .016, g0, g1, -t, t, { ...m, ink: .006 }); D.box(a, b, (g0 + g1) / 2 - .016, (g0 + g1) / 2 + .016, -t, t, { ...m, ink: .006 });
  for (const s of [-1, 1]) { D.seg([a + .06, g0 + .06, s * .006], [a + .2, g0 + .28, s * .006], .014, 0xffe9ac, 0); ball(D, w - .085, 1.0, s * .055, .034, { ...BR }, 10); D.box(w - .125, w - .045, .88, 1.10, s > 0 ? t : -t - .006, s > 0 ? t + .006 : -t, { ...BR, ink: .006 }); D.box(k, w - k, .03, .20, s > 0 ? t : -t - .004, s > 0 ? t + .004 : -t, { c: 0x77715c, t: 'metal', ink: .006 }); }
}
export function shell(P) {
  const y = FY, F = P.part('front', { mat: 'wood' }), R = P.part('right', { mat: 'wood' }), K = P.part('back', { mat: 'wood' }), L = P.part('left', { mat: 'wood' }), G = P.part('floor', { mat: 'stone' }), C = P.part('roof', { mat: 'wood' });
  sheet(G, [-HX, y, HZ], X, ZN, 2 * HX, 2 * HZ, FL, [], .34); G.box(-HX, HX, y - .1, y - .01, -HZ, HZ, { c: 0x20251f, ink: 0 });
  { const A = P.part('apron', { mat: 'stone' }), q = 4, f = (x0, x1, z0, z1) => sheet(A, [x0, y - .004, z1], X, ZN, x1 - x0, z1 - z0, FL, [], 1.2); f(-HX - q, HX + q, HZ, HZ + q); f(-HX - q, HX + q, -HZ - q, -HZ); f(-HX - q, -HX, -HZ, HZ); f(HX, HX + q, -HZ, HZ); }
  sheet(C, [-HX, CEIL, -HZ], X, ZP, 2 * HX, 2 * HZ, CE, [], .5);
  // both go on beyond the walls: the camera often stands out there, where a wall has made way
  { const O = P.part('overhead', { mat: 'wood' }), q = 4, f = (x0, x1, z0, z1) => sheet(O, [x0, CEIL + .004, z0], X, ZP, x1 - x0, z1 - z0, CE, [], 1.3); f(-HX - q, HX + q, HZ, HZ + q); f(-HX - q, HX + q, -HZ - q, -HZ); f(-HX - q, -HX, -HZ, HZ); f(HX, HX + q, -HZ, HZ); }
  sheet(F, [HX, y, HZ], X_, Y, 2 * HX, H, W, [[HX - DOOR.x - DOOR.w / 2, HX - DOOR.x + DOOR.w / 2, 0, DOOR.h], [HX - WINF.x1, HX - WINF.x0, WINF.y0, WINF.y1]], .5);
  sheet(K, [-HX, y, -HZ], X, Y, 2 * HX, H, W, [[HX + BACK.x - BACK.w / 2, HX + BACK.x + BACK.w / 2, 0, BACK.h]], .42); sheet(R, [HX, y, -HZ], ZP, Y, 2 * HZ, H, W, [], .45); sheet(L, [-HX, y, HZ], ZN, Y, 2 * HZ, H, W, [], .42);
  // skirting, a board under the ceiling, the posts in the corners
  const trim = (B, ry, d, a, b, gap) => { B.push(ry === 0 ? 0 : ry === 1 ? d : ry === 2 ? 0 : -d, y, ry === 0 ? -d : ry === 1 ? 0 : ry === 2 ? d : 0, [0, -Math.PI / 2, Math.PI, Math.PI / 2][ry]); for (const [p, q] of gap ? [[a, gap[0]], [gap[1], b]] : [[a, b]]) B.box(p, q, 0, .15, 0, .03, { ...WD, c: 0x33281b }); B.box(a, b, H - .16, H, 0, .05, WD); B.pop(); };
  trim(K, 0, HZ, -HX, HX, [BACK.x - BACK.w / 2 - .09, BACK.x + BACK.w / 2 + .09]); trim(R, 1, HX, -HZ, HZ); trim(F, 2, HZ, -HX, HX, [-DOOR.x - DOOR.w / 2 - .09, -DOOR.x + DOOR.w / 2 + .09]); trim(L, 3, HX, -HZ, HZ);
  for (const [B, a, b] of [[L, -HX, -HZ], [R, HX, -HZ], [L, -HX, HZ], [R, HX, HZ]]) B.box(a - Math.sign(a) * .10, a, y, CEIL, b - Math.sign(b) * .10, b, WD);
  // three beams, the middle one propped with a ski
  for (const x of [-2.3, .05, 2.4]) C.box(x - .08, x + .08, CEIL - .17, CEIL, -HZ, HZ, { ...WD, c: 0x4a3420 }); 
  // the window: a frame and the night behind it, only for who is inside (the street has its own glass, front.js)
  const f = (B, x0, x1, y0, y1, z0, z1, c = GR) => { for (const [a, b, p, q] of [[x0 - .09, x0, y0 - .09, y1 + .09], [x1, x1 + .09, y0 - .09, y1 + .09], [x0, x1, y0 - .09, y0], [x0, x1, y1, y1 + .09]]) B.box(a, b, y + p, y + q, z0, z1, c); };
  f(F, WINF.x0, WINF.x1, WINF.y0, WINF.y1, HZ - .04, Z); { const N = P.part('pane', { mat: 'glass' }); N.quad([WINF.x1, y + WINF.y0, Z - .06], [WINF.x0, y + WINF.y0, Z - .06], [WINF.x0, y + WINF.y1, Z - .06], [WINF.x1, y + WINF.y1, Z - .06], { pl: PL.night, c: 0xffffff, e: .8, ink: 0 }); for (let i = 1; i < 3; i++) { const x = WINF.x0 + (WINF.x1 - WINF.x0) * i / 3; N.box(x - .03, x + .03, y + WINF.y0, y + WINF.y1, Z - .09, Z - .03, GR); } for (const x of [-2.2, -.9, .3]) N.seg([x, y + 1.0, Z - .065], [x - .3, y + 1.5, Z - .065], .018, 0x7fb0a6, 0); }
  // the door to the street: red, a wreath on it; the frame, the bulbs, the bell on its spring
  for (const [B, d, z0, z1] of [[F, DOOR, HZ - .05, Z + .03], [K, BACK, -Z - .03, -HZ + .05]]) { for (const s of [-1, 1]) B.box(d.x + s * (d.w / 2 + .045) - .045, d.x + s * (d.w / 2 + .045) + .045, y, y + d.h + .09, z0, z1, B === F ? { ...RED, c: 0x6d2620 } : WD); B.box(d.x - d.w / 2, d.x + d.w / 2, y + d.h, y + d.h + .09, z0, z1, B === F ? { ...RED, c: 0x6d2620 } : WD); }
  const D = P.part('door', { at: [DOOR.x - DOOR.w / 2, y, HZ + .10], mat: 'wood', hp: 60 }); leaf(D, DOOR.w, DOOR.h, 0x8f2c23, 0xe0a03c);
  { const x = DOOR.w / 2; for (const s of [-1, 1]) { D.push(x, 1.62, s * .05); torus(D, 0, 0, 0, .15, .045, { c: 0x35502f, t: 'cloth' }, 16); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; ball(D, Math.cos(a) * .15, Math.sin(a) * .15, s * .045, .013, { c: 0xb8332a, hull: 0 }, 5); } for (const k of [-1, 1]) D.poly([[0, -.13, s * .05], [k * .10, -.09, s * .055], [k * .10, -.17, s * .055]], { c: 0xb02c22, t: 'cloth', ink: .006 }); D.pop(); } }
  { const B = P.part('doorbell', { at: [DOOR.x + .20, y + DOOR.h + .16, HZ - .02], mat: 'metal' }); rod(B, [[0, .06, 0], [0, .10, -.05], [0, .08, -.12], [0, .03, -.14]], .009, { ...BR, hull: 0 }); B.push(0, -.03, -.14); cyl(B, 0, 0, 0, .042, .055, { ...BR, r2: .018, seg: 10 }); ball(B, 0, -.006, 0, .012, { c: 0x2a261d, hull: 0 }, 6); B.pop(); }
  string(F, [DOOR.x - .72, y + DOOR.h + .27, HZ - .06], [DOOR.x + .74, y + DOOR.h + .25, HZ - .06], 7, .05); tinsel(F, [[DOOR.x - .78, y + DOOR.h + .36, HZ - .05], [DOOR.x + .8, y + DOOR.h + .34, HZ - .05]], { sag: .05, seed: 5 });
  // the door to the yard: grey, a bolt, daylight has never come through it
  const E = P.part('yarddoor', { at: [BACK.x + BACK.w / 2, y, -HZ - .10], rot: [0, Math.PI, 0], mat: 'wood', hp: 60 }), bw = BACK.w, bh = BACK.h; E.box(.01, bw - .01, .02, bh, -.025, .025, { c: 0x5d6b57, t: 'planks', ink: .010 }); for (const s of [-1, 1]) { const q = s > 0 ? [.025, .045] : [-.045, -.025]; for (const h of [.28, 1.05, 1.80]) E.box(.05, bw - .05, h, h + .13, ...q, { c: 0x4a5745, t: 'wood', ink: .008 }); ball(E, bw - .10, 1.0, s * .075, .032, BR, 9); } for (const h of [.35, 1.85]) E.box(0, .32, h - .02, h + .04, .045, .055, IR);
  // what stops you
  const T1 = CEIL + .3, wall = (d, z0, z1) => { P.box(-X0, d.x - d.w / 2, 0, T1, z0, z1); P.box(d.x + d.w / 2, X0, 0, T1, z0, z1); P.box(d.x - d.w / 2, d.x + d.w / 2, y + d.h, T1, z0, z1); };
  wall(DOOR, HZ - .02, Z); wall(BACK, -Z, -HZ + .02); P.box(DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, y, y + DOOR.h, HZ + .06, HZ + .14, 'door'); P.box(BACK.x - BACK.w / 2, BACK.x + BACK.w / 2, y, y + BACK.h, -HZ - .14, -HZ - .06, 'yarddoor');
  P.box(HX - .02, X0, 0, T1, -HZ, HZ); P.box(-X0, -HX + .02, 0, T1, -HZ, HZ); P.box(-X0, X0, 0, FY, -Z, Z); P.box(-X0, X0, CEIL, T1 + 1.2, -Z, Z, null, 'roof'); P.box(BAR.x0, BAR.x1, y, y + BAR.h, BAR.z0, BAR.z1); P.box(WINF.x0 - .1, WINF.x1 + .1, y, y + WINF.y0 + .05, HZ - WINF.dz, HZ);
}
