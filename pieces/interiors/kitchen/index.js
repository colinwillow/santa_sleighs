// THE KITCHEN, after a baking disaster. The oven stands open and lights the room; the dough has climbed out of its bowl; the gingerbread men got away
// through the flour. Quiet: flour and dark tiles. Loud: tipped tiles, the towers of pans. The owl jar opens its eyes when it hears you.
// Inside 12 x 10 m, 4.4 m high. The range at the back wall, the big table in the middle.
import { Parts, S, ball, tube, tris, chunk, rng, THREE, clamp } from '../_lib/core.js';
import { room } from '../_lib/runtime.js';
import { tiles, wall, ceiling, windowFrame, door, lightString } from '../_lib/shell.js';
import * as F from '../_lib/furniture.js';
import * as K from '../_lib/kitchenware.js';
const PI = Math.PI, BOX = { min: [-6, 0, -5], max: [6, 4.4, 5] }, H = 4.4, OX = -1.7, HOLE = [5.98, 2.9];
const LOOSE = [[-1.9, -1.9], [-.3, -2.3], [1.9, -2.1], [-2.6, .4], [-1.3, 2.9], [3.3, 1.2], [1.2, 3.4], [-4.2, 2.3], [3.9, -2.3]];
/* where the gingerbread men go: off the table, over the stool, through the flour, along the wall, into the hole */
const ESCAPE = [[1.75, .9, .75], [2.55, .62, 1.05], [3.0, 0, 1.75], [3.7, 0, 2.35], [4.5, 0, 2.55], [5.3, 0, 2.85], [6.15, 0, 2.9]];

export async function make(ctx = {}) {
  const low = ctx.quality === 'LOW', P = new Parts({ low }), r = rng(41);
  /* ---- the shell */
  await ctx.rest?.();
  const boards = tiles(P, BOX, .8, LOOSE), top = () => H, wp = { paper: 'plaster', tint: 0x58709c, dado: 1.05, plankTint: [0x4c6270, 0x435866, 0x566e7a] };
  await ctx.rest?.();
  wall(P, 4, BOX, top, { ...wp, posts: [-5.85, 5.85], skip: [[OX - 1.7, 5.8]] }); wall(P, 3, BOX, top, { ...wp, posts: [-5.85, -1.2, 5.85], skip: [[-4.4, -2.8]] }); wall(P, 2, BOX, top, { ...wp, posts: [-3, 3.1] }); wall(P, 1, BOX, top, { ...wp, posts: [-3, 1.4], skip: [[2.55, 3.25]] }); ceiling(P, BOX, H, [-3, .2, 3.4]);
  /* tiles behind the sink, bricks round the range */
  await ctx.rest?.();
  P.side = 4; P.part([0, 0, 0], { cast: false, ink: false }); P.cur.side = 4; for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) if (!(j && i > 2 && i < 5)) P.add(new THREE.PlaneGeometry(.79, .79), S.tile, 0xe8e2f0, { at: [.45 + i * .8, 1.3 + j * .8, -4.965], uv: 'own' }); 
  await ctx.rest?.();
  P.part([0, 0, 0], { cast: false }); P.cur.side = 4; for (let j = 0; j < 11; j++) for (let i = 0; i < 2; i++) for (const s of [1, -1]) P.box(.3 - .02, .26, .5, S.stone, [0x9c5848, 0x8a4c44, 0xaa6a54][Math.floor(r() * 3)], { at: [OX + s * (1.48 + i * .28 + (j % 2) * .04), .14 + j * .28, -4.78], jit: .03, r, bevel: .03, du: 1.2, dv: 1.2, back: false }); P.box(4.5, .34, .74, S.wood, F.W.dark, { at: [OX, 3.2, -4.66], seg: 5, jit: .04, r, bevel: .05 }); P.box(3.9, 1.05, .5, S.plaster, 0x8c84a8, { at: [OX, 3.88, -4.75], bevel: .02 }); P.side = 0;
  await ctx.rest?.();
  P.part([0, 0, 0], { cast: false, ink: false }); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) P.add(new THREE.PlaneGeometry(.8, 1.05), S.brick, 0x8c7080, { at: [OX - 1.2 + i * .8, 1.5 + j * 1.05, -4.96], uv: 'own' });
  await ctx.rest?.();
  const win = [windowFrame(P, 2, [-5.97, 0, .9], { w: .8, y0: 1.2, y1: 3.8, tint: 0xd8c8b0 }), windowFrame(P, 4, [3.25, 0, -4.97], { w: .72, y0: 1.32, y1: 3.5, tint: 0xd8c8b0 })]; door(P, 3, [-3.6, 0, 4.96], { tint: 0x9c4a3c });
  /* the mouse hole: chewed round, big enough for a biscuit */
  await ctx.rest?.();
  P.prop('mousehole', { at: [HOLE[0], 0, HOLE[1]], ry: -PI / 2, hp: Infinity, side: 1 }); P.cur.cast = false; P.box(.8, 1.05, .05, S.wood, 0x4c6270, { at: [0, .52, .01], plain: 1, dv: 1.1 }); { const g = new THREE.Shape(); g.moveTo(-.2, 0); g.lineTo(.2, 0); g.lineTo(.21, .2); for (let i = 0; i <= 8; i++) { const a = i / 8 * PI, k = .21 + (i % 2) * .025; g.lineTo(Math.cos(a) * k, .2 + Math.sin(a) * k); } P.add(new THREE.ShapeGeometry(g), S.plain, 0x0c0814, { at: [0, 0, .04], uv: 'box' }); }
  /* ---- furniture: a wide lane all round the table */
  await ctx.rest?.();
  const rangeP = K.range(P, [OX, 0, -4.46], { k: 1.25 }); K.counter(P, [3.05, 0, -4.62], { w: 5.4, sink: .2 }); K.dresser(P, [5.68, 0, -.7], { ry: -PI / 2, side: 1 }); K.counter(P, [-5.6, 0, -2.3], { ry: PI / 2, side: 2, w: 2.9, tint: 0x4d6b62 });
  await ctx.rest?.();
  const T = [.75, 0, .15]; K.worktable(P, T, { ry: .06 }); K.dough(P, [.25, 0, .12]); K.rollingpin(P, [1.3, .9, .42], .5); K.eggs(P, [1.55, .9, -.25]); const owl = K.owljar(P, [1.78, .9, .02], { ry: .15, k: 1.15 }); 
  await ctx.rest?.();
  P.prop('sheet', { at: [1.2, .9, .1], ry: .2, hp: 1, stuff: 'tin' }); P.box(.6, .02, .4, S.iron, 0xb8b0cc, { at: [0, .012, 0], bevel: .006, spec: .6 }); 
  await ctx.rest?.();
  F.sidetable(P, [-4.3, 0, -.1], { h: .7, r: .4 }); K.stool(P, [2.6, 0, 1.1], { ry: .4 }); K.stool(P, [-.9, .22, 1.5], { ry: 1, rz: 1.5 }); K.cake(P, [4.9, .96, -4.55]); K.floursack(P, [-3.75, 0, -4.35], { ry: .3 }); K.floursack(P, [-4.35, 0, -4.4], { ry: -.2, open: false, k: 1.15 }); const spill = K.floursack(P, [3.35, .2, 3.6], { ry: -.9 }); spill.M.multiply(new THREE.Matrix4().makeRotationX(1.42)); F.wingchair(P, [4.6, 0, 3.95], { ry: -2.35, tint: 0x8a6a3c, blanket: false });
  await ctx.rest?.();
  const towers = [K.pans(P, [-3.35, 0, -2.75], 8, 2), K.pans(P, [2.95, 0, -.95], 6, 5), K.pans(P, [-.55, 0, 2.45], 7, 9), K.pans(P, [-5.55, .95, -3.2], 4, 12)]; K.pans(P, [OX - .8, 1.3, -4.4], 2, 3).name = 'pot'; const rack = K.rack(P, [.75, 2.75, .15], { w: 2.1, chains: 1.6 }), pend = K.pendant(P, [-2.9, 4.35, 1.2], 1.2);
  await ctx.rest?.();
  F.garland(P, [[.9, 3.75, -4.8], [2.2, 3.62, -4.8], [3.25, 3.85, -4.8], [4.3, 3.62, -4.8], [5.6, 3.75, -4.8]], { n: 40, k: 1.25, side: 4 }); F.stocking(P, [OX - .95, 1.1, -3.76], { cell: 'knitGreen', trim: 0xb3202e, k: .8 }); F.picture(P, [-3.9, 2.5, -4.95], { pic: 'picDeer', w: .7, h: .7, rz: .08, side: 4 });
  await ctx.rest?.();
  lightString(P, [[[-5.8, 4.0, -3], [-1.4, 4.0, .2]], [[-1.4, 4.0, .2], [2.4, 4.0, 3.4]], [[2.4, 4.0, 3.4], [5.8, 3.9, .2]]], { sag: .55 });
  /* ---- the mess: flour in drifts, small footprints through it, batter on the wall and the beam */
  await ctx.rest?.();
  P.prop('mess', { hp: Infinity }); P.part([0, 0, 0], { cast: false, ink: false }); for (const [x, z, R, sz] of [[.2, 1.35, .95, .6], [2.9, 1.9, .9, .7], [4.05, 2.55, .85, .62], [3.1, 3.2, .75, .8], [-3.6, -3.5, .8, .7], [-1.1, -1.0, .55, .8], [5.1, 2.8, .5, .6]]) K.blot(P, [x, .008 + r() * .006, z], R, { sz, r, n: 20 }); for (let i = 0; i < 46; i++) { const a = r() * 6.28, q = .8 + r() * 1.2, c = [[.2, 1.35], [2.9, 1.9], [3.1, 3.2], [-3.6, -3.5]][i % 4]; K.blot(P, [c[0] + Math.sin(a) * q, .01, c[1] + Math.cos(a) * q * .8], .03 + r() * .05, { n: 6, r }); }
  await ctx.rest?.();
  { const L = ESCAPE.slice(2); let d = 0; for (let i = 0; i < L.length - 1; i++) { const [ax, , az] = L[i], [bx, , bz] = L[i + 1], n = Math.round(Math.hypot(bx - ax, bz - az) / .13), an = Math.atan2(bx - ax, bz - az); for (let k = 0; k < n; k++, d++) for (const row of [-.16, .05, .22]) { const f = (k + row) / n, s = (d % 2 ? 1 : -1) * .035 + row; P.add(new THREE.CircleGeometry(.03, 6).rotateX(-PI / 2), S.plain, 0x6a5878, { at: [ax + (bx - ax) * f + Math.cos(an) * s, .034, az + (bz - az) * f - Math.sin(an) * s], rot: [0, an, 0], scale: [.75, 1, 1.35] }); } } }
  await ctx.rest?.();
  P.part([0, 0, 0], { cast: false }); K.blot(P, [-5.96, 2.5, -1.7], .5, { tint: 0xf2cf9c, rot: [PI / 2, 0, -PI / 2], drips: 1.5, thick: .05, r }); K.blot(P, [2.6, 4.06, .2], .32, { tint: 0xf2cf9c, rot: [PI, 0, 0], thick: .06, r }); 
  await ctx.rest?.();
  P.part([2.6, 4.02, .2], { name: 'drip', cast: false }); P.add(ball(.05, 7, 6), S.plaster, 0xf2cf9c, { at: [2.6, 4.0, .2], scale: [1, 1.5, 1] });
  /* the runners, asleep on their tray until somebody comes */
  await ctx.rest?.();
  const men = Array.from({ length: 5 }, (_, i) => { const p = P.prop('gingerman', { at: [0, 0, 0], hp: 1, stuff: 'cookie' }); P.cur.pivot = [0, 0, 0]; P.cur.cast = false; K.ginger(P, [0, 0, 0], .3, [0, 0, 0], 0xd08a4c, true); return { p, go: -1, home: [1.2 + (i % 3 - 1) * .18, .935, .02 + (i > 2 ? .17 : 0)], ry: r() * .8 - .4 }; });
  await ctx.rest?.();
  P.finish(); for (const g of men) for (const q of g.p.parts) q.nofoot = true;

  await ctx.rest?.();
  const N = n => P.named(n), odoor = N('ovendoor')[0], lumps = N('lump'), eyes = N('owleye'), head = N('owlhead')[0], hang = N('hang'), drip = N('drip')[0], burnt = N('burnt')[0], pendP = N('pend')[0];
  await ctx.rest?.();
  let open = 1, want = 1, swell = 0, wantS = 0, burp = 0, smokeT = 0, dripT = 0, eyeO = 0, pv = 0, pa = .05, rackA = 0, rackV = .3; const wob = towers.map(() => ({ a: 0, v: 0 }));
  await ctx.rest?.();
  const homeMen = R => men.forEach(g => { g.go = -1; if (!g.p.broken) { R.place(g.p, ...g.home, g.ry, -PI / 2); for (const q of g.p.parts) P.pose(q); } });
  await ctx.rest?.();
  const fall = (i, R, dir = new THREE.Vector3(.8, 0, .6)) => { const p = towers[i]; if (p.broken) return; R.brk(p, dir, .55); R.noise(.35, p.at); R.say('clang', p.at); };
  await ctx.rest?.();
  const api = room(P, ctx, { boards, loud: 'clack', dust: 0xfff0e0, windows: win, sway: .7, ground: () => 0,
    L: { lift: 1.9, door: { x: -3.6 }, fire: [OX, .8, -3.86], fireK: 12, fireR: 7, box: BOX, ambient: { up: 0xb8a4d8, down: 0x806a9c }, moon: { dir: [-.8, .5, .12], wall: -5.97, y0: 1.2, y1: 3.8, z: .9, w: .8, k: 4, color: 0x6f90ff },
      lamps: [{ at: [-2.9, 2.75, 1.2], color: 0xffbe70, k: 1.3, r: 1.5 }, { at: [OX, 1.7, -2.6], color: 0xffa050, k: 1.8, r: 1.7 }, { at: [2.4, 3.3, 3.2], color: 0xff9a50, k: .8, r: 2 }, { at: [3.2, 2.6, -3.5], color: 0xffa860, k: .8, r: 1.8 }, { at: [OX, .85, -4.2], color: 0xff7a28, k: 3, r: .8 }, { at: [-3.4, 1, 4.2], color: 0xffa24a, k: 0, r: 1.9 }] },
    flames: [[OX - .36, .32, -4.72, .7, .72], [OX + .34, .32, -4.74, .65, .66], [OX, .32, -4.66, .9, .78]],
    moves: ['OVEN', 'DOUGH', 'GINGERBREAD', 'PANS', 'WAKE THEM', 'SMASH'],
    play(m, R) { if (m === 'OVEN') want = want ? 0 : 1; else if (m === 'DOUGH') { wantS = 1; burp = 0; } else if (m === 'GINGERBREAD') { men.forEach((g, i) => { if (!g.p.broken) { g.go = 0; g.u = -i * .3; } }); R.say('escape', men[0].home); } else if (m === 'PANS') { const i = [2, 1, 0, 3].find(i => !towers[i].broken); if (i !== undefined) wob[i].v = 5; } else if (m === 'SMASH') { const p = ['dresser', 'cake', 'worktable', 'counter', 'rack', 'stool', 'floursack'].map(n => P.props.find(p => p.name === n && !p.broken)).find(Boolean); if (p) R.brk(p, new THREE.Vector3(-.5, 0, .5), 1.1); } },
    walk(x, z, sp, dt, R) { towers.forEach((p, i) => { if (p.broken) return; const d = Math.hypot(x - p.at[0], z - p.at[2]); if (d < .5) fall(i, R, new THREE.Vector3(p.at[0] - x, 0, p.at[2] - z).normalize()); else if (d < 1 && sp > 2) wob[i].v += dt * sp * 1.2; }); if (men[0].go < 0 && Math.hypot(x - 1.2, z - .2) < 1.9) api.play('GINGERBREAD'); },
    onHit(p, dir, k, R) { const i = towers.indexOf(p); if (i >= 0) { fall(i, R, dir); return true; } if (p.name === 'dough') { wantS = 1; if ((p.poked = (p.poked || 0) + 1) < 6) return true; } if (p === rack) rackV += 3; return false; },
    fix(R) { want = 1; wantS = 0; swell = 0; homeMen(R); wob.forEach(w => { w.a = w.v = 0; }); P.find('dough').poked = 0; },
    tick(dt, R) { const t = R.t; open += (want - open) * (1 - Math.exp(-(want ? 7 : 5) * dt)); P.pose(odoor, null, [PI / 2 * .98 * open + .03 * Math.sin(open * PI) , 0, 0]); R.fireK = .02 + .98 * open; R.fire.u.uPow.value = .55 + .45 * open; R.lamp(1, 0xffa858, .12 + 1.6 * open * R.flick); R.lamp(4, 0xff7a28, 3 * open * R.flick); R.lamp(3, 0xffa860, 0.4 + .4 * open);
      smokeT -= dt; if (open > .3 && smokeT < 0) { smokeT = .14; R.bits.put([OX + (R.r() - .5) * .7, 1.05, -3.9], [(R.r() - .5) * .15, .75, .32], { size: .05, life: 2.4, color: 0x3a3048, k: 1, drag: .5, grow: 2.2 }); }
      /* the dough breathes; when it is teased it swells, burps, sinks */
      swell += ((wantS ? 1 : 0) - swell) * (1 - Math.exp(-(wantS ? 1.3 : 4) * dt)); if (wantS && swell > .9) { wantS = 0; burp = 1; R.bits.puff([.3, 1.9, .1], 18, { size: .024, life: 1.1, color: 0xfff0dc, v: .9, up: 1.2, drag: 2, grow: 1 }); R.noise(.2, [.3, 1, .1]); R.say('burp', [.3, 1, .1]); } burp *= Math.exp(-3 * dt); if (!lumps[0].prop.broken) lumps.forEach((q, i) => P.pose(q, [.02 * Math.sin(t * 1.1 + i), .015 * Math.sin(t * 1.6 + i * 1.3), 0], [.04 * Math.sin(t * 1.2 + i), 0, .05 * Math.sin(t * .9 + i * 2) + burp * .12 * Math.sin(t * 24 + i)], 1 + .035 * Math.sin(t * 1.7 - i * .7) + swell * (.32 - i * .02)));
      { const q = N('spoon')[0]; if (!q.dyn) P.pose(q, [0, swell * .2, 0], [0, 0, .08 * Math.sin(t * 1.1) + burp * .3 * Math.sin(t * 20)]); }
      /* drip from the beam */ dripT += dt; const dy = dripT < 2.2 ? -.04 * dripT : -.09 - 5 * (dripT - 2.2) ** 2; if (4 + dy < .05) { R.bits.puff([2.6, .05, .2], 5, { size: .025, life: .4, color: 0xf2cf9c, v: .5, up: .8, g: 5 }); dripT = 0; } P.pose(drip, [0, Math.max(-3.95, dy), 0]);
      /* towers sway before they go */ towers.forEach((p, i) => { const w = wob[i]; if (p.broken) return; w.v += (-w.a * 30 - w.v * 1.1) * dt; w.a += w.v * dt; if (Math.abs(w.a) > .55) { fall(i, R, new THREE.Vector3(Math.sign(w.a), 0, .3)); return; } const idle = .012 * Math.sin(t * 1.4 + i * 2); let sx = 0; p.parts.forEach((q, j) => { const a = (w.a * .25 + idle) * j * .5; sx += a * .12; P.pose(q, [sx, 0, 0], [0, 0, -a * .5]); }); });
      /* swinging things */ rackV += (-rackA * 14 - rackV * .5) * dt; rackA += rackV * dt; if (!rack.broken) hang.forEach((q, i) => P.pose(q, null, [rackA * .25 + .03 * Math.sin(t * 1.9 + i), 0, .03 * Math.sin(t * 1.5 + i * 2)])); pv += (-pa * 7 - pv * .05) * dt; pa += pv * dt; if (!pend.broken) { P.pose(pendP, null, [0, 0, pa]); R.U.uLp.value[0].set(-2.9 + Math.sin(pa) * 1.5, 4.35 - Math.cos(pa) * 1.55, 1.2, 1.7); } R.lamp(0, 0xffbe70, pend.broken ? 0 : 1.3);
      /* the owl */ eyeO += ((R.awakeT > 0 ? 1 : clamp((R.wake - .12) / .5)) - eyeO) * (1 - Math.exp(-9 * dt)); if (!owl.broken) { const e = eyeO < .03 ? .06 : eyeO; for (const q of eyes) { P.pose(q); for (let k = 0; k < 3; k++) P.mats[q.i * 12 + k * 4 + 1] *= e; } if (!head.dyn && eyeO > .9) P.pose(head, null, [0, 0, .04 * Math.sin(t * 20) * R.wake]); }
      /* the runners */ for (const g of men) { if (g.go < 0 || g.p.broken) continue; g.u += dt * 2.6; if (g.u < 0) { R.place(g.p, g.home[0], g.home[1], g.home[2], g.ry, -PI / 2 * clamp(-g.u * 4)); } else { const pts = [[g.home[0], .92, g.home[2]], ...ESCAPE], i = Math.min(pts.length - 2, g.go), a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[2] - a[2]), u = clamp(g.u / Math.max(.6, len * 1.15)), hop = Math.abs(a[1] - b[1]) > .1, y = hop ? a[1] + (b[1] - a[1]) * u + Math.sin(u * PI) * .22 : a[1] + (b[1] - a[1]) * u + Math.abs(Math.sin(g.u * 9)) * .045; R.place(g.p, a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u, Math.atan2(b[0] - a[0], b[2] - a[2]), .12, Math.sin(g.u * 9) * .22); if (u >= 1) { g.go++; g.u = 0; if (g.go > 2) R.bits.puff([b[0], .03, b[2]], 3, { size: .025, life: .5, color: 0xfff4e6, v: .3, up: .4, drag: 3 }); if (g.go > pts.length - 2) { g.go = -2; g.gone = true; } } } for (const q of g.p.parts) P.pose(q); } },
    mouths: [{ kind: 'chimney', at: [OX, 1.0, -4.3], dir: [0, 0, 1], w: 1.0, h: .7, note: 'the oven: Santa folds himself out of it' }, { kind: 'door', at: [-3.6, 0, 5], dir: [0, 0, -1], w: 1.25, h: 2.35 }, { kind: 'wall', at: [6, 0, 2.9], dir: [-1, 0, 0], w: 1.4, h: 2.2, prop: 'mousehole', note: 'weak wall round the mouse hole; not breakable yet' }],
    spots: { player: [[OX, 0, -2.9]], cook: [OX, 0, -3.1, PI], chair: [4.6, .62, 3.95, -2.35], stool: [2.6, .62, 1.1], deliver: [OX - .6, 0, -3.4], cookies: [-4.3, .7, -.1], peek: [-3.6, 0, 4.6, PI], hide: [[-5.2, 0, 4.2], [5.2, 0, -3.4], [-4.9, 0, 2.6]] }, noisy: towers.map(p => ({ at: p.at, half: [.5, .5], k: .85, prop: 'pans' })),
    quiet: [[OX, -3.4], [-.85, -2.0], [-.85, -1.2], [-1.9, 1.35], [-3.4, 1.6], [-3.4, 4.2]],
    inside: { hero: [-.75, -1.7, PI * .85], eyes: [{ name: 'IN THE KITCHEN', at: [-1.7, 2.35, 4.6], look: [-.2, 1.25, -3.6] }, { name: 'THE TABLE', at: [2.6, 1.9, 3.2], look: [.3, 1.05, -.8] }, { name: 'THE OVEN', at: [-2.5, 1.8, -.7], look: [-1.6, 1.2, -5] }, { name: 'THE SINK', at: [.2, 2.0, -.8], look: [4.4, 1.3, -4.4] }, { name: 'THE WAY OUT', at: [1.6, 2.4, -3.4], look: [-1.8, 1.0, 4] }] } });
  await ctx.rest?.();
  homeMen({ place: (p, x, y, z, ry, tilt) => { p.at = [x, y, z]; p.M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)); } }); return api; }
