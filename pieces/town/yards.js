// The front yards of the home street. Left lives somebody who has given up on his, right somebody who sweeps before breakfast; across the road two gardens nobody looks at twice.
// THINGS stand there like everything on the street (place/town.js): simple from afar, real close by, they fall over, break and can be driven down. [what, x, z, turn in degrees, size in per cent]
// marks(S) = what only lies on the ground or hangs: tyre tracks, trodden and swept snow, the oil, his chain of lights (half of it dead), the number on Walter's letter box.
import * as T from 'three';
import { Build, rnd } from '../corner/build.js';
import { EYES } from '../../assets/homestreet/porch.js';
import { ROOMW as R, GATE as G, GX, GZ, WALTER as W, HERS, PORCH, HOMES } from './plan.js';
const F = -4.25;
export const THINGS = [
  // his
  ['street/bin_tipped', 3.15, -4.35, 64], ['street/bin_light', 4.25, -4.7, 171], ['yard/postbox_full', -3.5, -4.75, 172], ['yard/inflatable_flat', -9.0, -2.4, 205], ['cars/cover_wheel', -7.4, 2.7, 98], ['yard/barrow', 3.7, -.9, 222], ['yard/sled_broken', -7.6, 1.2, 35], ['yard/fence_broken', -8.0, F, 180], ['yard/fence_post', -9.6, F, 176], ['yard/pot_cracked', 4.55, -2.75, 20], ['yard/snow_kid', -8.3, -.6, 160],
  // Walter's: a double gate, standing open to the right angle
  ['yard/fence_post', W.x + 1.5, F, 0], ['yard/fence', W.x - 1.52, -3.35, 90, 60], ['yard/fence', W.x + 1.52, -3.35, 270, 60], ['yard/fence', 9.22, F, 180], ['yard/fence', 6.5, F, 180], ['yard/fence', 14.98, F, 180], ['yard/fence', 17.7, F, 180], ['yard/fence', 5.12, F + 1.4, 90], ['yard/fence', 19.08, F + 1.4, 270],
  ['yard/hedge_full', 8.35, -1.15, 180], ['yard/hedge_full', 15.85, -1.15, 180], ['yard/gnome', 7.4, -2.7, 180], ['yard/gnome_blue', 8.3, -2.7, 180], ['yard/gnome', 9.2, -2.7, 180], ['yard/gnome_blue', 15.0, -2.7, 180], ['yard/gnome', 15.9, -2.7, 180], ['yard/gnome_blue', 16.8, -2.7, 180], ['yard/soldier', 10.35, -1.0, 180], ['yard/soldier', 13.85, -1.0, 180], ['yard/pot_ball', 9.95, -3.45, 0], ['yard/pot_ball', 14.25, -3.45, 0], ['yard/postbox', 10.2, -4.95, 180],
  // across the road
  ['homestreet/porch', PORCH.x, PORCH.z, 0], ['yard/fence', -10.2, -13.75, 0], ['yard/fence_broken', -7.45, -13.75, 0], ['yard/pine_small', -13.3, -15.4, 0], ['cars/round_mint', HERS.x, -17.5, 0],
  // the others, and what lies before their doors. The one with the list: straight fence, letter box. The two halves: a letter box each, his is bursting
  ...HOMES.map(h => [...h]),
  ['yard/fence', 16.9, -12.9, 0], ['yard/postbox', 21.1, -12.75, 0], ['yard/fence', 22.6, -13.4, 90, 60],
  ['yard/postbox', 31.5, -12.7, 0], ['yard/postbox_full', 33.4, -12.7, 14], ['yard/pot_ball', 30.2, -13.4, 0], ['yard/sled_broken', 35.0, -13.7, 70], ['yard/hedge_full', 29.6, -14.2, 0], ['yard/hedge_dead', 35.3, -14.4, 0],
  ['yard/pine_small', 38.4, -15.8, 40], ['yard/pine', 39.0, -19.5, 0], ['yard/barrow', 41.9, -13.5, 200], ['yard/postbox', 46.6, -12.9, 170], ['yard/pine_small', 27.6, -20.5, 0],
  ['yard/fence', -43.9, -12.6, 0], ['yard/fence_broken', -49.2, -12.6, 0], ['yard/pine_small', -51.6, -16.4, 0], ['yard/postbox_full', -45.6, -12.7, 6], ['yard/tree', -40.0, -21.5, 0],
  ['yard/snow_merry', -19.3, -3.2, 170], ['yard/shovel', -17.7, -1.0, 200], ['yard/postbox_full', -21.2, -5.0, 184], ['yard/swings', -29.0, 3.6, 160], ['yard/fence_broken', -25.0, -4.3, 180],
  ['yard/pine', 20.6, 2.2, 0], ['yard/pine_small', 28.0, -.6, 0], ['yard/sled', 21.4, -3.3, 60], ['yard/postbox', 21.0, -4.9, 176],
  /* SUMMER at the trailer (docs/DUCKS.md): the man with the neck brace lives here. His chair stays free until he is modelled */ ['summer/kiddie_pool', -45.3, -2.75, 170], ['summer/lawn_chair', -42.75, -2.85, 165], ['summer/flamingo', -41.35, -3.75, 235], ['summer/palm', -39.5, -2.5, 190], ['summer/barbecue', -43.95, -1.2, 200], ['yard/fence_broken', -38.6, -4.4, 172], ['yard/pine_small', 37.6, -1.2, 0], ['yard/hedge_dead', 38.6, -3.5, 180],
];
// the wires of the porch house: from the pole at the kerb and from across the road. [x, y above the ground there, z] to one of its EYES, how far it hangs, how thick
const WIRES = [[[-7, 5.9, -12.7], 0, .35, .03], [[-7, 5.6, -12.7], 1, .7, .026], [[-7, 5.9, -12.7], 1, 1.1, .02], [[-7, 5.3, -12.7], 4, .5, .02], [[-7, 5.4, -12.7], 3, .4, .022], [[6, 5.9, -12.6], 1, 1.0, .028], [[6, 5.6, -12.6], 2, 1.3, .02], [[6, 5.7, -12.6], 1, 1.6, .016], [[1.6, 3.6, .1], 1, 1.1, .024], [[1.8, 3.6, .1], 2, 1.5, .018]];
export const things = () => THINGS.map(([k, x, z, a, s = 100]) => ({ k, x, z, a, s }));
export function marks(S) {
  const B = new Build(), D = rnd(77), flat = { snow: 1, ink: 0 }, y = (x, z) => S.ground(x, z) + .012;
  // a band along points with a ragged edge: [x, z, half width]
  const band = (P, c, lift = 0, rough = .25) => { let a = null; for (let i = 0; i < P.length - 1; i++) { const [x0, z0, w0] = P[i], [x1, z1, w1] = P[i + 1], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / .34)), nx = (z1 - z0) / l, nz = -(x1 - x0) / l; for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, w = w0 + (w1 - w0) * t, u = w * (1 - rough * D()), v = w * (1 - rough * D()), L = [x + nx * u, 0, z + nz * u], Q = [x - nx * v, 0, z - nz * v]; L[1] = y(L[0], L[2]) + lift; Q[1] = y(Q[0], Q[2]) + lift; if (a) B.quad(a[1], Q, L, a[0], { ...flat, c }); a = [L, Q]; } } };
  for (const [a, i, sag, w] of WIRES) { const e = EYES[i]; B.cable([a[0], S.ground(a[0], a[2]) + a[1], a[2]], [PORCH.x + e[0], S.ground(PORCH.x, PORCH.z) + e[1], PORCH.z + e[2]], sag, w, .05, 14); }
  const curve = (dx, w) => { const l = []; for (let i = 0; i <= 9; i++) { const t = i / 9; l.push([GX + dx + .55 * t * t * (dx < 0 ? 1.1 : .9), GZ - .3 - 9.2 * t, w]); } return l; };
  // tyres: in and out, never in the same place; a sleigh was dragged out once
  for (const o of [-.78, .78]) { band(curve(o, .17), 0x77918b, .004); band(curve(o * .86 - .2, .13).slice(0, 7), 0x9fae9f, .002); }
  // his feet: to the bins, to the letter box and not quite there, and over to Walter's side
  band([[.4, 1.6, .3], [1.9, -.6, .32], [2.9, -2.6, .34], [3.3, -3.6, .4]], 0x93a59b); band([[-1.6, .4, .26], [-2.7, -2.2, .28], [-3.2, -3.8, .3]], 0x9cab9d); band([[1.0, 2.3, .3], [3.0, 1.3, .3], [5.2, 1.7, .32], [6.2, 3.4, .32], [6.25, 9.5, .3]], 0x9cab9d);
  // Walter's path: swept in lanes, straight, with an edge he has cut along a string
  for (let i = 0; i < 5; i++) { const x = W.x - 1 + i * .5; for (let z = -6; z < -.75; z += 1.05) { const e = Math.min(-.5, z + 1.05); B.quad([x - .2, y(x, z), z], [x - .2, y(x, z), e], [x + .2, y(x, z), e], [x + .2, y(x, z), z], { ...flat, c: i % 2 ? 0x9fae9f : 0xb4b9a4 }); } } for (const s of [-1, 1]) B.box(W.x + s * 1.33 - .06, W.x + s * 1.33 + .06, .0, .21, -5.7, -.45, { c: 0xcdc3a6, snow: 1, ink: .006 });
  // her drive: swept down to the stone, not a flake on it, white kerbstones and little red poles as straight as a ruler. Her car stands in it, ready to go (what happens to it: plowjob.js)
  for (let z = -20.4; z < -11.95; z += .94) { const e = z + .94; for (let i = 0; i < 4; i++) { const x = HERS.x - 1.44 + i * .96, f = u => Math.max(.02, y(x, u)); B.quad([x - .47, f(z), z + .02], [x - .47, f(e), e - .02], [x + .47, f(e), e - .02], [x + .47, f(z), z + .02], { c: (i + Math.round(z)) % 2 ? 0x46554f : 0x3f4d48, ink: 0 }); } }
  for (const s of [-1, 1]) { for (let z = -20.4; z < -12.4; z += 1.62) B.box(HERS.x + s * 2.05 - .08, HERS.x + s * 2.05 + .08, -.05, .17, z, z + 1.5, { c: 0xd8d0b4, ink: .008 }); for (const z of [-13.4, -15.6, -17.8]) { const x = HERS.x + s * 2.32; B.box(x - .025, x + .025, 0, .92, z - .025, z + .025, { c: 0xc8402f, ink: .008 }); B.box(x - .03, x + .03, .68, .80, z - .03, z + .03, { c: 0xf0e8cf, ink: 0 }); } }
  // his lights: hung up some year, along the gable's left half and then no further; every second one is dead, the rest hangs down
  const wall = GZ - .33, x0 = R.x0 - .3, m = (R.x0 + R.x1) / 2, h = R.h + .1, top = R.top + .28, eave = x => h + (top - h) * (1 - Math.abs(x - m) / (m - x0)) - .16, P = []; for (let i = 0; i <= 15; i++) { const t = i / 15, x = x0 + .2 + (R.x1 - 1.0 - x0) * t; P.push([x, eave(x) - .1 * Math.abs(Math.sin(t * 15.7)) - .02, wall - .03]); } const e = P[P.length - 1]; for (let i = 1; i <= 5; i++) P.push([e[0] + .16 * i, e[1] - .36 * i, wall - .05]);
  for (let i = 1; i < P.length; i++) B.seg(P[i - 1], P[i], .012, 0x1f2a26, 0); P.forEach((p, i) => { const on = i < 9 && i !== 4 && i % 3 !== 2, g = new T.SphereGeometry(.062, 5, 3); g.scale(1, 1.45, 1); g.translate(p[0], p[1] - .1, p[2]); B.add(g, { c: i % 2 ? 0xd2452f : 0xe9ae3c, ...(on ? { e: 1.35 } : {}), ink: .007, ...(on ? {} : { c: i % 2 ? 0x6d3a30 : 0x7d6a40 }) }); });
  // number 11, straight as a ruler; his own letter box has lost its number
  for (const s of [-1, 1]) { B.box(10.2 + s * .055 - .017, 10.2 + s * .055 + .017, .70, .90, -5.205, -5.19, { c: 0xf1ead2, ink: .003 }); }
  const g = new T.Group(); g.name = 'marks'; g.add(...B.meshes(S.mats).filter(o => o.geometry.attributes.position?.count)); g.traverse(o => { o.userData.town = true; }); return g;
}
