// The shabby house with the staircase outside, and its downstairs flat: one narrow hallway he can walk into (stairs_whole). Paper, phone, clock, lamp, pictures and the cellar door come from the living room's kit (assets/home); only the boots, the floor and what is on the plate are from here.
// At the far end is the cellar door with light under it. It knocks, unbolts itself and opens, and something down there pushes a thing out along the floor for him: cookies, milk, a present. It never shows itself: when he comes close, or has looked long enough, the door is shut again. The second and third time it waits until he looks away.
import * as T from 'three';
import { stairhouse } from './stairs.js';
import { section } from './repairs.js';
import { indoors } from './roomlight.js';
import { see } from '../see.js';
import { touch, bounds } from './touch.js';
import { noises } from './sound.js';
import { shell as around } from './shell.js';
import { plate } from '../home/tables.js';
import { glass } from '../home/lib.js';
export const F = { x0: .72, x1: 2.62, z0: -2.7, z1: 1.5, y: .14, h: 2.7, door: [1.5, 2.5, 2.14] };
const Q = Math.PI / 2, DX = 1.3, OUT = ['open upstairs', 'slide'], THINGS = [[-.2, .98], [.0, .8], [.24, .98]];
const ease = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export function flat(P, o = {}) {
  const { x0, x1, z0, z1, y: FY, h, door } = F, zm = (z0 + z1) / 2, D = z1 - z0, W = x1 - x0, xm = (x0 + x1) / 2, house = stairhouse(P, { ...o, room: 1 }), outer = new Set(P.list.keys());
  const part = (n, q = {}) => P.part(n, { mat: 'wood', hp: 100, ...q });
  const FL = part('floor'); FL.quad([x0, FY, z1 + .08], [x1, FY, z1 + .08], [x1, FY, z0], [x0, FY, z0], { c: 0x7c5c3e, t: 'planks', ink: 0 }); for (const [x, z, u, v] of [[1.95, .7, .4, .7], [1.6, -.6, .3, .9]]) FL.poly(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283, q = .75 + .25 * Math.sin(i * 5.3); return [x + Math.cos(a) * u * q, FY + .003, z - Math.sin(a) * v * q]; }), { c: 0x92714f, t: 'planks', ink: 0 });
  const CE = part('ceiling'); CE.quad([x0, FY + h, z0], [x1, FY + h, z0], [x1, FY + h, z1], [x0, FY + h, z1], { c: 0x93866a, t: 'planks', ink: 0 }); for (const x of [x0, x1]) CE.box(x - .03, x + .03, FY + h - .09, FY + h, z0, z1, { c: 0x54473a, t: 'wood', ink: .01 });
  P.box(x0, x1, 0, FY, z0, z1); P.box(x0, x1, FY + h, FY + h + .1, z0, z1, undefined, 'roof'); P.part('full', { at: [0, 0, 0] }); P.box(-2.7, x0 - .15, 0, 3, -2.8, 1.5, 'full'); P.box(x0 - .15, x1 + .18, 0, 3.6, -2.88, .3, 'full');
  // walls, all from the kit's papered wall
  const paper = (n, id, x, z, ry, w, y = 0, hh = h) => P.put(n, 'home/' + id, { at: [x, FY + y, z], rot: [0, ry, 0], opt: { w, h: hh } });
  paper('w_left', 'wallpaper_torn', x0, zm, Q, D); paper('w_right', 'wallpaper', x1, zm, -Q, D); paper('w_back', 'wallpaper', xm, z0, 0, W); paper('w_front', 'wallpaper', (x0 + door[0]) / 2 - .06, z1, Math.PI, door[0] - x0 - .12); paper('w_top', 'wallpaper', (door[0] - .12 + x1) / 2, z1, Math.PI, x1 - door[0] + .12, door[2] + .01, h - door[2] - .01);
  const CA = part('casing', { at: [0, FY, z1], rot: [0, Math.PI, 0] }), TR = { c: 0x4f7a72, t: 'paint', ink: .01 }; for (const [a, b] of [[-door[0] - .01, -door[0] + .12], [-x1, -door[1] + .01]]) CA.box(a, b, 0, door[2] + .02, -.1, .04, TR); CA.box(-x1, -door[0] + .16, door[2] + .01, door[2] + .14, -.1, .055, TR);
  // what stands there
  P.put('cellar', 'home/cellar_door', { at: [DX, FY, z0 + .1] }); P.put('phone', 'home/phone', { at: [x0 + .31, FY, -.95], rot: [0, Q, 0], opt: { light: 1 } }); P.put('clock', 'home/grandfather_clock', { at: [x1 - .2, FY, -.35], rot: [0, -Q, 0] }); P.put('lamp', 'home/pendant', { at: [xm, FY + h, -.75], opt: { l: .42 } });
  P.put('window', 'home/window', { at: [x1 - .16, FY + .96, -1.5], rot: [0, -Q, 0], opt: { w: .84, h: 1.05 } }); P.put('ship', 'home/picture_ship', { at: [x0 + .01, FY + 1.95, -.95], rot: [0, Q, 0], opt: { tilt: .1 } }); P.put('town', 'home/picture_town', { at: [x0 + .01, FY + 2.0, -2.0], rot: [0, Q, 0] }); P.put('gift', 'home/present', { at: [DX + THINGS[2][0], FY, z0], rot: [0, .35, 0] });
  const BAY = part('bay', { at: [x1, FY + .96, -1.5], rot: [0, -Q, 0] }), TB = { c: 0x4f7a72, t: 'paint', ink: .01 }; for (const s of [-1, 1]) BAY.box(Math.min(s * .42, s * .5), Math.max(s * .42, s * .5), -.02, 1.15, 0, .17, TB); BAY.box(-.5, .5, 1.05, 1.15, 0, .17, TB); BAY.box(-.54, .54, -.06, 0, 0, .19, TB);
  // a row of boots under the pegs, all of them left ones
  const BO = part('boots', { at: [x0, FY, .42], rot: [0, Q, 0], mat: 'cloth', hp: 6 }); BO.box(-.75, .75, 1.52, 1.62, 0, .025, { c: 0x5a3c26, t: 'wood', ink: .01 }); for (const x of [-.6, -.2, .2, .6]) BO.pipe([[x, 1.57, .02], [x, 1.55, .09], [x, 1.6, .1]], .012, { c: 0xb08a3c, t: 'metal', hull: 0 }, 4);
  [[0x7a3324, .3], [0x4a5a4c, .2], [0x5a4028, .34], [0x2f5a58, .26], [0x8a6a34, .16], [0x3a3a34, .3]].forEach(([c, t], i) => { const q = { c, t: 'cloth', ink: .009 }; BO.push(-.62 + i * .25, 0, .06 + (i * 5 % 3) * .02, (i * 7 % 5 - 2) * .07); BO.box(-.055, .05, 0, .03, 0, .27, { c: 0x2a221a, ink: .006 }); BO.rbox(-.05, .045, .03, .12, .01, .26, .02, q); BO.rbox(-.05, .045, .1, .1 + t, .005, .125, .02, q); BO.box(-.056, .051, .08 + t, .12 + t, 0, .13, { c: 0xcbbf9b, t: 'cloth', ink: .008 }); BO.pop(); });
  // his coat never left
  { const g = new T.LatheGeometry([[.15, 0], [.2, .015], [.17, .3], [.15, .58], [.16, .76], [.1, .85], [.05, .87]].map(q => new T.Vector2(...q)), 9); g.scale(1, 1, .5); g.translate(.6, .7, .12); const c = { c: 0x5c6650, t: 'cloth', ink: .01, hull: 1 }; BO.add(g, { ...c, ink: 0 }); BO.pipe([[.47, 1.48, .13], [.41, 1.2, .16], [.42, .95, .15]], .055, c, 6); BO.pipe([[.73, 1.48, .13], [.79, 1.2, .16], [.78, .95, .15]], .055, c, 6); BO.path([[.6, 1.5, .185], [.605, 1.1, .2], [.6, .72, .215]], .012, undefined, 0); }
  for (const y of [1.3, 1.1, .92]) BO.box(.59, .61, y, y + .02, .185, .215, { c: 0x1f1d16, ink: 0 }); P.box(x0, x0 + .32, 0, .6, -.35, 1.18);
  // cookies and milk
  const at = i => [DX + THINGS[i][0], FY, z0]; { const B = part('cookies', { at: at(0), mat: 'glass', hp: 1 }); plate(B, 0, 0, 0, .125); for (const [x, y, z] of [[-.04, .014, .02], [.045, .014, -.01], [.0, .028, .01]]) { const g = new T.CylinderGeometry(.045, .05, .014, 9); g.translate(x, y + .006, z); B.add(g, { c: 0xb07a3c, hull: 1, ink: 0 }); for (let k = 0; k < 4; k++) B.box(x + Math.cos(k * 1.9) * .025 - .006, x + Math.cos(k * 1.9) * .025 + .006, y + .013, y + .02, z + Math.sin(k * 1.9) * .025 - .006, z + Math.sin(k * 1.9) * .025 + .006, { c: 0x3a2214, ink: 0 }); } glass(part('milk', { at: at(1), mat: 'glass', hp: 1 }), 0, 0, 0, .042, .14, .8); }
  for (const [n, p, ry, a, b] of [['front', [0, FY, z1 + .002], 0, x0, x1], ['back', [0, FY, z0 - .002], Math.PI, -x1, -x0], ['left', [x0 - .002, FY, zm], -Q, -D / 2, D / 2], ['right', [x1 + .002, FY, zm], Q, -D / 2, D / 2]]) section(...['', '_a', '_b'].map(e => P.part('cut_' + n + e, { at: p, rot: [0, ry, 0] })), a, b, h);
  const c = new T.Vector3(), inv = new T.Matrix4(), mind = { n: 0, wait: 0, open: 0, out: [0, 0, 0], seen: true, far: 9, knocked: 0 }, sides = ['front', 'back', 'left', 'right'], sink = Object.fromEntries(sides.map(n => [n, { k: 0, off: false }])); let hidden = [], A = null, relight = null, shell = null, N = null, shown = null, nth = 0;
  const place = q => { const g = [q.cookies, q.milk, A?.kids.gift.root]; g.forEach((g, i) => { if (!g) return; const k = mind.out[i], u = 1 - (1 - k) ** 3; g.visible = k > 0 && (A.inside || shown); g.position.z = z0 - .22 + (THINGS[i][1] + .32) * u; if (i === 1) g.rotation.z = Math.sin(k * 22) * .07 * (1 - k); }); };
  const step = (dt, t, q, st, l) => { house.step?.(dt, t, q, st, l); if (!A) return; const m = mind, C = A.state['cellar.open'];
    if (A.inside && m.n < 3) { if (!m.open) { m.wait += dt; if (!m.n && m.wait > 1.4 && !m.knocked) { m.knocked = 1; A.act('cellar.knock'); [0, 400, 800].forEach(d => setTimeout(() => A.inside && N.go('thud', .4, .7), d)); } if (m.wait > (m.n ? 2.2 : 3.4) && m.far > 1.8 && (!m.n || !m.seen || m.wait > 9)) { A.act('cellar.open', 1); N.go('lever', .35, .8); m.open = .001; } }
      else { m.open += dt; if (m.open > 1.3) m.out[m.n] = Math.min(1, m.out[m.n] + dt / 1.1); if (m.out[m.n] === 1 && (m.far < 1.6 || m.open > 5.5)) { A.act('cellar.open', 0); N.go('thud', .3, .9); m.open = m.wait = 0; m.n++; } } }
    // the neighbour upstairs peeks out by himself: not while he is down here
    if (A.inside) for (const g of hidden) g.visible = false;
    place(q); for (const n of sides) { const s = sink[n]; s.k += Math.sign(+s.off - s.k) * Math.min(Math.abs(+s.off - s.k), dt / .16); }
    const on = !!A.inside || st.open.k > .01; if (on !== shown) { shown = on; A.room(on); } relight?.(); };
  return { acts: { ...house.acts }, step, ready(a) { A = a; house.ready?.(A); const K = n => A.kids[n].root, cuts = Object.keys(A.parts).filter(n => /^cut_/.test(n)).map(n => A.parts[n]), out = [...outer].map(n => A.parts[n]).filter(g => g.parent === A.root).concat(cuts), mine = A.root.children.filter(g => !out.includes(g)); for (const g of out) A.root.remove(g);
    relight = indoors(A, { max: .45, ambient: [.4, .44, .38], cells: [{ x0, x1, y1: FY + h, z0, z1 }], split: ['floor', 'ceiling', ...['w_left', 'w_right', 'w_back', 'w_front', 'w_top'].map(n => A.kids[n].parts.panel)],
      lights: [{ at: [xm, FY + h - .75, -.75], color: [1.75, 1.35, .72], reach: 1.35 }, { at: [DX, FY + .15, z0 + .45], color: [1.9, .95, .34], reach: .8, on: () => A.state['cellar.open'].k > .5 ? 1.7 : 1 }, { at: [x1 - .3, FY + 1.5, -1.5], color: [.4, .75, .72], reach: .9 }] });
    A.root.add(...out); A.root.updateMatrixWorld(true); for (const g of cuts) g.visible = false; hidden = [...outer].filter(n => n !== 'door').map(n => A.parts[n]);
    A.room = on => { for (const g of mine) g.visible = on; place(A.parts); }; A.room(false);
    const with_ = { front: ['w_front', 'w_top'], back: ['w_back', 'cellar'], left: ['w_left', 'phone', 'ship', 'town'], right: ['w_right', 'clock', 'window'] }, N4 = { front: [0, 1, z1], back: [0, -1, -z0], left: [-1, 0, -x0], right: [1, 0, x1] };
    see(A, { high: FY + h - .05, in: [x0, x1, z0, z1 + .05, FY - .1, FY + h], ceil: ['ceiling', K('lamp')], walls: sides.map(n => ({ n: N4[n].slice(0, 2), d: N4[n][2], parts: with_[n].map(K).concat(n === 'left' ? [A.parts.boots] : n === 'front' ? [A.parts.door, A.parts.casing] : n === 'right' ? [A.parts.bay] : []) })),
      look(cam, who) { const vx = who.x - cam.x, vz = who.z - cam.z, dx = DX - cam.x, dz = z0 - cam.z; mind.seen = (vx * dx + vz * dz) / (Math.hypot(vx, vz) * Math.hypot(dx, dz) + 1e-6) > .45; mind.far = Math.hypot(who.x - DX, who.z - z0); },
      enter(here) { A.inside = here; A.parts.full.position.y = here ? 9 : 0; (shell ||= around(A, [22, 13, 22], [xm, 6.56, zm]))(here); for (const g of hidden) g.visible = !here; } });
    // a wall in the way sinks into the floor and leaves its cut edge
    const base = A.see; let last = false; A.see = (cam, who, rest) => { if (!last) A.room(true); const here = base(cam, who, rest); last = here; if (!here) A.room(!!shown); for (const n of sides) { const s = sink[n], L = with_[n].filter(k => /^w_/.test(k)).map(K); s.off = here && !L[0].visible; if (!here) s.k = 0; for (const g of L) { if (s.off && s.k < 1) g.visible = true; g.scale.y = Math.max(.02, 1 - s.k); } } const off = n => sink[n].off; for (const [n, a, b] of [['front', 'left', 'right'], ['back', 'right', 'left'], ['left', 'back', 'front'], ['right', 'front', 'back']]) { A.parts['cut_' + n].visible = off(n); A.parts['cut_' + n + '_a'].visible = off(n) && !off(a); A.parts['cut_' + n + '_b'].visible = off(n) && !off(b); } return here; };
    N = noises(); const box = bounds(A, A.parts.door).expandByScalar(.2), hit = new T.Vector3(), item = (act, g, wag, grow) => ({ act, g, wag, grow });
    touch(A, { here: () => !!A.inside, tapped: () => N.open(), sound(act) { if (act === 'cellar.knock') N.go('thud', .4, .8); else if (act === 'open') N.go('thud', .16, 1.5); },
      out(ray, me) { if (!ray) { A.act(OUT[nth++ % OUT.length]); return true; } if (Math.hypot(Math.max(box.min.x - me.x, me.x - box.max.x, 0), Math.max(box.min.z - me.z, me.z - box.max.z, 0)) > 1.6 || !ray.intersectBox(box, hit)) return false; A.act('open'); return true; },
      list: [item('phone.answer', K('phone'), [A.kids.phone.parts.ear, 'y', .12]), item('cellar.knock', K('cellar')), item('window.open', K('window')), item('ship.bump', K('ship')), item('town.bump', K('town')), item('gift.open', K('gift')), item('open', A.parts.door)].filter(l => A.acts[l.act]) });
  } };
}
