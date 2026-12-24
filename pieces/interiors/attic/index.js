// THE ATTIC PARADE. A storm lantern burns on the floor; wooden soldiers march round the drumming bear, and their shadows walk as giants across the far gable.
// They stop and salute when they notice you; when the house wakes they fall down and play dead until the hatch shuts again. The jack-in-the-box is the alarm.
// Inside 12 x 11 m, 1.3 m at the eaves, 6 m under the ridge. Santa comes out of the soot door in the chimney stack.
import { Parts, S, ball, tube, sweep, chunk, rng, THREE, clamp } from '../_lib/core.js';
import { room } from '../_lib/runtime.js';
import { floor, wall, roof, lightString } from '../_lib/shell.js';
import * as F from '../_lib/furniture.js';
import * as T from '../_lib/toys.js';
const PI = Math.PI, H = 1.3, RIDGE = 6, BOX = { min: [-6, 0, -5.5], max: [6, RIDGE, 5.5] }, top = x => H + (RIDGE - H) * (1 - Math.min(1, Math.abs(x) / 6));
const LOOSE = [[-3.3, 1.2], [-1.6, 2.4], [1.0, 2.5], [3.6, 1.7], [-3.4, -3.6], [1.9, -3.6], [4.0, -1.0], [.3, 4.7], [-3.6, 4.4]];
const C = [.2, -.7], RX = 2.9, RZ = 2.15, LAMP = [.2, .27, -4.8], CH = [-4.45, -1.6], HATCH = [-1.5, 4.0], JACK = [3.05, 0, 3.1], DEER = [-3.5, 0, 2.7], ROSE = { y: 3.35, r: 1.05 };
/* the parade ground: equal steps round an oval */
const RING = (() => { const n = 240, p = [], l = [0]; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; p.push([C[0] + Math.sin(a) * RX, C[1] + Math.cos(a) * RZ]); if (i) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); } return { p, l, L: l[n] }; })();
const onRing = s => { s = ((s % RING.L) + RING.L) % RING.L; let a = 0, b = RING.l.length - 1; while (b - a > 1) { const m = a + b >> 1; RING.l[m] > s ? b = m : a = m; } const f = (s - RING.l[a]) / (RING.l[b] - RING.l[a]), p = RING.p[a], q = RING.p[b]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, Math.atan2(q[0] - p[0], q[1] - p[1])]; };

export async function make(ctx = {}) {
  const low = ctx.quality === 'LOW', P = new Parts({ low }), r = rng(77);
  /* ---- the shell */
  await ctx.rest?.();
  const boards = floor(P, BOX, LOOSE, { tint: [0x9c7458, 0x8c6850, 0xa88062, 0x94705c], seed: 12 }), wp = { paper: 'plaster', tint: 0xa08890, dado: 1.0, plankTint: [0x74607c, 0x665470, 0x806c86] };
  await ctx.rest?.();
  wall(P, 4, BOX, top, { ...wp, posts: [-4.2, -2.1, 2.1, 4.2] }); wall(P, 3, BOX, top, { ...wp, posts: [-4.2, 4.2] }); wall(P, 2, BOX, () => H, { ...wp, dado: 1.28, posts: [-3.6, 0, 3.6] }); wall(P, 1, BOX, () => H, { ...wp, dado: 1.28, posts: [-3.6, 0, 3.6] }); roof(P, BOX, H, RIDGE, [-3.6, 0, 3.6]);
  /* the rose window high in the back gable: the moon comes through it */
  await ctx.rest?.();
  P.prop('rose', { at: [0, ROSE.y, -5.47], hp: Infinity, side: 4 }); P.cur.cast = false; { const R = ROSE.r, wd = o => P.add(o, S.wood, F.W.honey, { uv: 'own', rep: [1, 6], at: [0, 0, .08] }); wd(new THREE.TorusGeometry(R + .06, .1, 6, 28)); wd(new THREE.TorusGeometry(R * .52, .04, 5, 20)); for (const [w, h] of [[.06, R * 2], [R * 2, .06]]) P.box(w, h, .07, S.wood, F.W.honey, { at: [0, 0, .07] }); P.add(sweep(Array.from({ length: 11 }, (_, i) => { const a = -PI / 2 + (i - 5) * .17; return [Math.cos(a) * (R - .03), Math.sin(a) * (R - .03), .05]; }), [.02, .05, .07, .09, .1, .11, .1, .09, .07, .05, .02], { seg: 5 }), S.plain, 0xc8d4ff, { uv: 'own', lit: .12 }); }
  await ctx.rest?.();
  const sh = new THREE.Shape(); sh.absarc(0, ROSE.r, ROSE.r, 0, PI * 2, false); const pane = { shape: sh, w: ROSE.r * 2, h: ROSE.r * 2, at: [0, ROSE.y - ROSE.r, -5.46], ry: 0 };
  /* the chimney stack comes up through the floor; its soot door is the way in */
  await ctx.rest?.();
  P.prop('stack', { at: [CH[0], 0, CH[1]], hp: Infinity, solid: [1.3, 3, 1.3] }); for (let j = 0; j < 9; j++) for (let k = 0; k < 4; k++) { const a = k * PI / 2, s = Math.sin(a), c = Math.cos(a); if (k === 1 && j < 4) continue; P.box(.66, .4, .12, S.brick, [0xd89a88, 0xc88a7c, 0xe0a890][Math.floor(r() * 3)], { at: [s * .58 + c * .31, .2 + j * .405, c * .58 - s * .31], rot: [0, a, 0], uv: 'face', bevel: .02, r, jit: .01 }); P.box(.66, .4, .12, S.brick, [0xd89a88, 0xc88a7c, 0xe0a890][Math.floor(r() * 3)], { at: [s * .58 - c * .31, .2 + j * .405, c * .58 + s * .31], rot: [0, a, 0], uv: 'face', bevel: .02, r, jit: .01 }); }
  await ctx.rest?.();
  P.part(null, { cast: false }); P.box(.03, 1.5, 1.05, S.plain, 0x140c18, { at: [.5, .8, 0], plain: 1 }); for (const s of [1, -1]) P.box(.2, 1.62, .17, S.stone, 0xc8a898, { at: [.62, .81, s * .58], bevel: .03 }); P.box(.24, .24, 1.4, S.stone, 0xd8b8a4, { at: [.62, 1.55, 0], bevel: .04 }); P.box(.5, .1, 1.3, S.stone, 0xb89888, { at: [.75, .05, 0], bevel: .03 });
  await ctx.rest?.();
  P.part([.7, .8, -.5], { name: 'soot', cast: false }); P.box(.05, 1.28, .98, S.iron, 0xe4dcf4, { at: [.7, .78, 0], uv: 'face', spec: .4 }); P.add(ball(.05, 7, 5), S.brass, 0xffd596, { at: [.75, .8, .38], spec: 1 });
  /* the hatch: a lid in the floor, the ladder's horns, light under it when somebody comes */
  await ctx.rest?.();
  P.prop('hatch', { at: [HATCH[0], 0, HATCH[1]], hp: Infinity }); P.cur.cast = false; for (const s of [1, -1]) { P.box(.14, .07, 1.4, S.wood, F.W.dark, { at: [s * .63, .035, 0] }); P.box(1.4, .07, .14, S.wood, F.W.dark, { at: [0, .035, s * .63] }); } P.part([0, 0, 0], { cast: false, ink: false }); P.add(new THREE.PlaneGeometry(1.14, 1.14).rotateX(-PI / 2), S.plain, 0xffc068, { at: [0, .02, 0], lit: .8 }); for (let i = 0; i < 3; i++) P.box(.5, .02, .07, S.wood, 0xc08050, { at: [0, .03, -.3 + i * .32], lit: .3 }); P.part(null, { cast: false }); for (const s of [1, -1]) P.add(tube([[s * .27, .02, -.5], [s * .27, .55, -.56], [s * .27, .72, -.66]], .035, 6), S.wood, F.W.honey, {});
  await ctx.rest?.();
  P.part([0, .06, .57], { name: 'hlid', cast: false }); for (let i = 0; i < 4; i++) P.box(.275, .05, 1.12, S.wood, 0xb88458, { at: [-.42 + i * .28, .06, 0], bevel: .012, r, jit: .006 }); for (const z of [-.35, .35]) P.box(1.0, .035, .1, S.wood, F.W.dark, { at: [0, .1, z] }); P.add(new THREE.TorusGeometry(.08, .014, 5, 12), S.brass, 0xffd596, { at: [0, .125, -.44], rot: [PI / 2, 0, 0], spec: 1 });

  /* ---- toys */
  await ctx.rest?.();
  T.lantern(P, [LAMP[0], 0, LAMP[2]], { ry: .4 }); F.rug(P, [C[0], 0, C[1]], { r: 1.35, ry: .3 }); const bear = T.bear(P, [C[0], .03, C[1] + .1], { ry: -2.25, scale: 1.08 });
  await ctx.rest?.();
  const men = Array.from({ length: low ? 7 : 9 }, (_, i) => ({ p: T.soldier(P, [0, 0, 0], { coat: i, seed: i, scale: 1 }), s: i * RING.L / (low ? 7 : 9), f: 0, v: 0, side: r() < .5 ? 1 : -1, wait: 0 })), gate = T.gate(P, [C[0] + RX, 0, C[1]], { scale: 1.12 });
  await ctx.rest?.();
  const jackP = T.jack(P, JACK, { ry: -2.6 }), deer = T.reindeer(P, DEER, { ry: 2.2 }), doll = T.dollhouse(P, [4.75, 0, -2.75], { ry: -PI / 2 + .35, scale: 1.12 }), plane = T.biplane(P, [0, 3, 0], { scale: 1.1 }), spin = T.top(P, [1.4, 0, 3.4]);
  /* ---- everything that was put away and forgotten */
  await ctx.rest?.();
  T.trunk(P, [-5.0, 0, -4.2], { ry: .35, w: 1.25, h: .7, d: .75, tint: 0x4a6480 }); T.trunk(P, [-4.95, .73, -4.25], { ry: .15, w: .95, h: .5, d: .55, tint: 0x8a4038 }); T.hatbox(P, [-3.7, 0, -4.7], { look: 1, r: .3, h: .32 }); T.hatbox(P, [-3.68, .36, -4.72], { look: 2, ry: .5 }); T.hatbox(P, [-3.1, .24, -4.55], { look: 0, rz: 1.45, ry: .8 }); T.dressform(P, [-1.75, 0, -4.75], { ry: .35 });
  await ctx.rest?.();
  T.trunk(P, [2.4, 0, -4.8], { ry: -.15, w: 1.2, h: .62, d: .66, tint: 0x35684a }); T.trunk(P, [4.9, 0, .75], { ry: -1.45, w: 1.2, h: .7, d: .7, tint: 0x9c5a3a, open: 1.75 }); { const at = [[4.9, .42, .55, 'wrapRed'], [4.75, .5, .95, 'wrapStar'], [5.0, .55, .8, 'wrapDot']]; for (const [x, y, z, c] of at) { P.prop('ball', { at: [x, y, z], hp: 1, stuff: 'cloth' }); P.add(ball(.17, 10, 7), S[c], 0xffffff, { uv: 'own', rep: [2, 1] }); } }
  await ctx.rest?.();
  T.sheeted(P, [4.55, 0, 4.35], { ry: -.6, w: 1.3, d: 1.1, h: 1.6 }); T.sheeted(P, [-5.0, 0, .55], { ry: 1.4, w: 1.5, d: .85, h: 1.05, seed: 6 }); T.baubles(P, [1.9, 0, 4.7], { ry: .2 }); T.sled(P, [2.9, 2.35, 5.3], { rx: -PI / 2 + .02, rz: 0, ry: PI, side: 3 }); F.picture(P, [-2.95, 1.9, 5.42], { ry: PI, pic: 'picSea', w: .9, h: .9, rz: -.07, side: 3 }); F.picture(P, [3.15, 1.75, -5.42], { pic: 'picDeer', w: .75, h: .75, rz: .06, side: 4 });
  await ctx.rest?.();
  for (const [x, z, a, l] of [[-5.45, 4.5, .2, 0], [-4.8, 4.75, .5, 1]]) T.hatbox(P, [x, 0, z], { look: l + 2, ry: a, r: .28, h: .3 });
  /* cobwebs in the corners of the trusses */
  await ctx.rest?.();
  P.prop('web', { hp: Infinity }); P.cur.cast = false; P.cur.ink = false; for (const [x, y, z, s] of [[2.6, 3.3, .1, 1], [-2.6, 3.3, -3.5, -1], [-2.6, 3.3, 3.7, -1]]) { const L = [[0, .45], [.24, .38], [.45, .2], [.62, 0]]; for (const [a, b] of L) P.add(tube([[x, y, z], [x - s * a, y + b, z]], .005, 3), S.plain, 0xd8d0f0, { lit: .15 }); for (const k of [.4, .7, .95]) P.add(tube(L.map(([a, b], i) => [x - s * a * k, y + b * k - (i % 2) * .02, z]), .004, 3), S.plain, 0xd8d0f0, { lit: .15 }); }
  await ctx.rest?.();
  lightString(P, [[[-3.0, 3.55, 3.45], [3.0, 3.55, .2]], [[3.0, 3.55, .2], [-3.0, 3.55, -.2]], [[-3.0, 3.55, -.2], [2.8, 3.55, -3.45]]], { sag: .5 });
  await ctx.rest?.();
  P.finish();

  await ctx.rest?.();
  const N = n => P.named(n), hl = N('hlid')[0], soot = N('soot')[0], dl = N('dfrontL')[0], dr = N('dfrontR')[0], bp = {}; for (const q of bear.parts) bp[q.name] = q; for (const m of men) { m.q = {}; for (const q of m.p.parts) m.q[q.name] = q; } for (const q of N('tlid')) P.pose(q, null, [q.prop.lid || 0, 0, 0]);
  await ctx.rest?.();
  let S0 = 0, ph = 0, want = 1, go = 1, sal = 0, jo = 0, jv = 0, jw = 0, jt = 0, jl = 0, rock = .08, rt = 0, dO = 0, dW = 0, pa = 0, tt = 0, ts = 1, motes = 0, puff = 0, tick0 = 0, hero = null, heroT = 0, hx = 0, slump = 0;
  await ctx.rest?.();
  const pop = R => { if (jackP.broken || jw) return; jw = 1; jv = 9; jt = 0; R.noise(.38, JACK); R.say('boing', JACK); R.bits.puff([JACK[0], .8, JACK[2]], 14, { size: .035, life: .9, color: 0xffd070, k: 1.2, v: 1.4, up: 2.2, g: 4 }); };
  await ctx.rest?.();
  const face = (x, z, ry) => { const h = hero || [0, 3.5]; let a = Math.atan2(h[0] - x, h[1] - z) - ry; a = Math.atan2(Math.sin(a), Math.cos(a)); return clamp(a, -1.25, 1.25); };
  await ctx.rest?.();
  const api = room(P, ctx, { boards, dust: 0xd8c0a8, sway: .28, hallK: 7, windows: [pane],
    L: { fire: LAMP, fireK: 4.6, fireR: 17, soft: .3, fireHi: 0xffc878, fireLo: 0xe88a48, lift: 2.3, top, box: BOX, shadow: low ? [384, 216] : [512, 288], ambient: { up: 0xa8a0e0, down: 0x7c6cac }, moon: { round: true, dir: [-.72, .6, .1], wall: -5.47, y0: ROSE.y - ROSE.r, y1: ROSE.y + ROSE.r, z: 0, w: ROSE.r, k: 9, color: 0x7f9cff },
      lamps: [{ at: [LAMP[0], .75, LAMP[2] + .1], color: 0xffb060, k: 1.8, r: 1.3 }, { at: [0, 3.2, .6], color: 0xffa860, k: 1.0, r: 2.4 }, { at: [4.0, .9, -2.4], color: 0xffb048, k: 1.2, r: 1.1 }, { at: [3.7, 2.0, 3.0], color: 0xffa050, k: .8, r: 1.9 }, { at: [-3.9, 1.8, 1.6], color: 0xffa050, k: .9, r: 1.9 }, { at: [HATCH[0], .5, HATCH[1]], color: 0xffa24a, k: 0, r: 2.4 }] },
    flames: [[LAMP[0], .2, LAMP[2], .11, .22]],
    moves: ['PARADE', 'JACK', 'REINDEER', 'DOLLHOUSE', 'WAKE THEM', 'SMASH'],
    play(m, R) { if (m === 'PARADE') want = want ? 0 : 1; else if (m === 'JACK') pop(R); else if (m === 'REINDEER') rock = .3; else if (m === 'DOLLHOUSE') dW = dW ? 0 : 1; else if (m === 'SMASH') { const p = ['gate', 'reindeer', 'trunk', 'dressform', 'sheeted', 'dollhouse', 'jack', 'bear', 'soldier'].map(n => P.props.find(p => p.name === n && !p.broken)).find(Boolean); if (p) R.brk(p, new THREE.Vector3(.5, 0, .4), 1.1); } },
    walk(x, z, sp, dt, R) { hero = [x, z]; heroT = .6; if (Math.hypot(x - JACK[0], z - JACK[2]) < 1.05 && sp > 1.2) pop(R); if (Math.hypot(x - DEER[0], z - DEER[2]) < .9 && rock < .15) rock = .16; for (const m of men) if (!m.p.broken && !m.f && sp > 2.6 && Math.hypot(x - m.p.at[0], z - m.p.at[2]) < .42) { m.f = 1; m.wait = 2.5 + r(); m.side = r() < .5 ? 1 : -1; R.noise(.12, m.p.at); R.say('clatter', m.p.at); } },
    onHit(p, dir, k, R) { if (p === jackP) pop(R); if (p === deer) rock = .3; return false; },
    fix() { jw = 0; jo = jv = 0; dW = 0; want = 1; hero = null; for (const m of men) { m.f = m.a = m.v = m.wait = 0; } for (const q of N('tlid')) P.pose(q, null, [q.prop.lid || 0, 0, 0]); },
    tick(dt, R) { const t = R.t, dead = R.awakeT > 0; if (heroT > 0) heroT -= dt; else hero = null;
      /* does somebody stand in the way, or was that a noise? */
      let block = false; if (hero) for (const m of men) { if (m.p.broken || m.f) continue; const dx = hero[0] - m.p.at[0], dz = hero[1] - m.p.at[2], d = Math.hypot(dx, dz); if (d < 1.0 && dx * Math.sin(m.ry || 0) + dz * Math.cos(m.ry || 0) > -.1) block = true; }
      const alert = block || R.wake > .3; go += ((want && !alert && !dead ? 1 : 0) - go) * (1 - Math.exp(-6 * dt)); if (go < .004) go = 0; sal += ((alert && !dead ? 1 : 0) - sal) * (1 - Math.exp(-8 * dt)); S0 += .78 * go * dt; ph += 7.2 * go * dt;
      men.forEach((m, i) => { if (m.p.broken) return; if (dead && !m.f && (m.w2 = (m.w2 ?? r() * .7) - dt) < 0) { m.f = 1; m.wait = 0; m.w2 = undefined; R.say('clatter', m.p.at); } if (m.f && !dead) { m.wait -= dt; if (m.wait < -.35 * i) { m.f = 0; m.w2 = undefined; } }
        /* toppling: an angle that falls, bounces once, lies; getting up is a spring */
        m.a = m.a || 0; if (m.f) { m.v += 9 * Math.sin(m.a + .12) * dt; m.a += m.v * dt; if (m.a > 1.5) { m.a = 1.5; m.v *= -.28; if (Math.abs(m.v) < .3) m.v = 0; } } else { m.v += (-m.a * 60 - m.v * 11) * dt; m.a += m.v * dt; }
        const [x, z, ry] = onRing(S0 + m.s); m.ry = ry; const st = ph + i * .0, A = go * .62, c = Math.cos(ry), s = Math.sin(ry); R.place(m.p, x + c * m.a * -.04 * m.side, .012 + Math.abs(Math.sin(st)) * .035 * go + m.a * .085, z - s * m.a * -.04 * m.side, ry, .05 * go, m.a * m.side + Math.sin(st) * .05 * go);
        const q = m.q, look = m.hl = (m.hl || 0) + (sal * face(x, z, ry) - (m.hl || 0)) * (1 - Math.exp(-7 * dt)); P.pose(q.sbody); P.pose(q.shead, null, [.04 * Math.sin(st * 2) * go, look, 0]); P.pose(q.slegL, null, [Math.sin(st) * A, 0, 0]); P.pose(q.slegR, null, [-Math.sin(st) * A, 0, 0]); P.pose(q.sarmR, null, [.12 * Math.sin(st) * go, 0, 0]); P.pose(q.sarmL, null, [-Math.sin(st) * A * .9 - 2.35 * sal * (1 - Math.min(1, m.a)), 0, -.35 * sal]); });
      /* the bear beats time, and turns to look */
      slump += ((dead ? 1 : 0) - slump) * (1 - Math.exp(-5 * dt)); if (!bear.broken) { const b = Math.sin(ph), k = go; hx += ((sal * face(bear.at[0], bear.at[2], bear.ry)) - hx) * (1 - Math.exp(-5 * dt)); P.pose(bp.barmL, null, [-.55 * Math.max(0, b) * k + slump * .3, 0, 0]); P.pose(bp.barmR, null, [-.55 * Math.max(0, -b) * k + slump * .3, 0, 0]); P.pose(bp.bhead, null, [.06 * Math.abs(b) * k + slump * .5, hx + .08 * b * k, .06 * Math.sin(ph * .5) * k]); P.pose(bp.bbody, null, [0, 0, .02 * b * k]); P.pose(bp.bdrum, [0, -.008 * Math.abs(b) * k, 0]); }
      /* jack: out with a spring, wound back in by his own crank */
      if (!jackP.broken) { if (jw) { jt += dt; jv += ((1 - jo) * 120 - jv * 4.5) * dt; jo += jv * dt; if (jt > 4.5) { jw = 0; jv = 0; } } else { jo = Math.max(0, jo - .55 * dt); if (jo > 0) jl += dt * 7; } T.poseJack(P, jackP, jo, .28 * Math.sin(t * 7) * Math.min(1, jo) * (jw ? Math.exp(-jt * .7) : .2)); P.pose(N('jcrank')[0], null, [-jl, 0, 0]); }
      rock += (.05 - rock) * (1 - Math.exp(-.35 * dt)); rt += dt * 3.1; if (!deer.broken) T.poseRock(P, deer, R, DEER, 2.2, rock * Math.sin(rt)); dO += (dW - dO) * (1 - Math.exp(-5 * dt)); if (!doll.broken) { P.pose(dl, null, [0, -2.0 * dO, 0]); P.pose(dr, null, [0, 2.0 * dO, 0]); } R.lamp(2, 0xffb048, doll.broken ? 0 : 1.2 + 2.6 * dO);
      if (!plane.broken) { pa += dt * .62; const x = Math.sin(pa) * 2.5, z = Math.cos(pa) * 2.9 - .2; R.place(plane, x, 2.85 + .22 * Math.sin(t * .9), z, pa + PI / 2, -.05 * Math.cos(t * .9), -.38); P.pose(plane.parts[0]); P.pose(plane.parts[1], null, [0, 0, t * 31]); puff -= dt; if (puff < 0) { puff = .16; R.bits.put([x - Math.cos(pa) * .6, 2.85, z + Math.sin(pa) * .6], [0, .05, 0], { size: .018, life: 1.6, color: 0xc8b8d8, k: .6, drag: 1, grow: 1.5 }); } }
      ts += ((dead ? 0 : 1) - ts) * (1 - Math.exp(-(dead ? 1.6 : 3) * dt)); if (!spin.broken) { tt += dt * ts; const x = 1.0 + .9 * Math.sin(tt * .53), z = 3.65 + .45 * Math.sin(tt * .87), lean = .1 + (1 - ts) * 1.0; R.place(spin, x, .01 + .12 * (1 - ts), z, tt * 2.1, lean); P.pose(spin.parts[0], null, [0, (tt * 17) % 6.283, 0]); }
      P.pose(hl, null, [R.doorO * 1.9 + (R.awakeT > 5 ? .05 * Math.sin(t * 30) : 0), 0, 0]); P.pose(soot, null, [0, 1.9 + .04 * Math.sin(t * .8), 0]);
      /* dust in the moonbeam */ motes -= dt; if (motes < 0) { motes = low ? .5 : .22; const d = R.r() * 3.4; R.bits.put([(R.r() - .5) * 1.6, 3.2 - d * .82 + (R.r() - .5), -5.2 + d], [(R.r() - .5) * .1, -.05, .05], { size: .011, life: 5, color: 0xb8c8ff, k: 1.2, drag: .1 }); } },
    mouths: [{ kind: 'chimney', at: [CH[0] + .7, .1, CH[1]], dir: [1, 0, 0], w: 1.0, h: 1.4, note: 'the soot door in the chimney stack' }, { kind: 'door', at: [HATCH[0], 0, HATCH[1]], dir: [0, 1, 0], w: 1.14, h: 1.14, note: 'the hatch in the floor, a ladder under it' }, { kind: 'window', at: [0, ROSE.y, -5.5], dir: [0, 0, 1], w: 2.1, h: 2.1, note: 'the rose window' }],
    spots: { player: [[-3.1, 0, -1.6]], deliver: [C[0], 0, C[1] + 1.0], ride: [DEER[0], 1.0, DEER[2], 2.2], sit: [2.4, .75, -4.8], peek: [HATCH[0], -.4, HATCH[1], PI], hide: [[5.3, 0, 3.2], [-5.4, 0, 1.9], [5.3, 0, -4.6]] }, noisy: [{ at: JACK, half: [1.05, 1.05], k: .38, prop: 'jack', note: 'only faster than 1.2 m/s' }],
    quiet: [[-3.1, -1.6], [-2.85, .2], [-2.5, 1.7], [-2.5, 3.4], [-2.35, 3.9]],
    inside: { hero: [-1.3, 2.5, PI * .87], eyes: [{ name: 'THE PARADE', at: [-2.4, 2.3, 5.0], look: [.6, .9, -2.6] }, { name: 'GIANTS ON THE WALL', at: [-2.2, 1.5, -4.0], look: [.8, 2.0, 5.5] }, { name: 'THE BEAR', at: [-1.9, 1.3, -3.0], look: [.6, .7, -.2] }, { name: 'THE TOY CORNER', at: [.2, 1.9, .9], look: [4.4, .9, 3.2] }, { name: 'THE DOLLS HOUSE', at: [1.6, 1.6, -1.2], look: [4.9, .8, -3.3] }, { name: 'THE CHIMNEY STACK', at: [1.2, 2.2, 2.2], look: [-4.6, 1.1, -2.2] }] } });
  await ctx.rest?.();
  return api; }
