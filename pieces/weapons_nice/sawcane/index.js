// THE CANDY CANE CHAINSAW: a greatsword. Folded it is a short fat candy cane stuck in a brass engine, its crook bent round the fist as a guard. Open: two exhaust pipes flip out, the cane telescopes to
// three times its length and pays a chain of peppermint teeth out of the engine as it goes, round a peppermint wheel at the nose. The chain is a real loop: the teeth that find no room wait inside the engine.
// Frame: the fist = the origin, the blade along +z, the way it cuts up +y (the guard is on that side), his outer side -x. The unfold rule: docs/areas/weapons_nice.md.
import { THREE, C, span, settle, ease, clamp } from '../../_kit/kit.js';
import { Rig, Swing, weapon } from '../_lib/rig.js';
const Z0 = .4, SHORT = .12, LONG = 1.12, HW = .092, NT = 24, T = { open: .42, fold: .55, swing: 1.05, rev: 1.5 }, TAU = Math.PI * 2, FULL = 2 * LONG + Math.PI * HW, GAP = FULL / NT, FLOOR = -.35;

export async function make(ctx = {}) {
  const R = new Rig(ctx), W = ctx.world || null; R.bone('gun'); R.bone('eng', 'gun'); R.bone('c1', 'eng', [0, 0, Z0]); R.bone('c2', 'eng', [0, 0, Z0]); R.bone('c3', 'eng', [0, 0, Z0]); R.bone('nose', 'eng', [0, 0, Z0]); R.bone('fly', 'eng', [-.112, .005, .24]); R.bone('pull', 'eng', [.115, .075, .2]); R.bone('exA', 'eng', [-.055, -.125, .13]); R.bone('exB', 'eng', [.055, -.125, .13]); R.bone('starB', 'eng', [0, .135, .3]); R.bone('bell', 'eng', [.03, -.12, .32]); for (let i = 0; i < NT; i++) R.bone('t' + i, 'eng');
  const g = R.on('eng');
  /* the hilt: a wrapped candy cane, its crook runs round the knuckles and into the engine */
  g.candy(.034, .034, 0, { pts: [[0, 0, .1], [0, 0, -.02], [0, 0, -.13], [0, .035, -.2], [0, .11, -.225], [0, .165, -.17], [0, .175, -.06], [0, .16, .04], [0, .11, .11]], rows: 26, n: 8, twist: 2.4, wide: 1, tint: 1.3 }).cyl(.041, .041, .15, 'leather', { z: 1, at: [0, 0, 0], seg: 9, d: 6 }).cyl(.05, .05, .02, 'brass', { z: 1, at: [0, 0, .085], seg: 9 }).cyl(.05, .05, .02, 'brass', { z: 1, at: [0, 0, -.085], seg: 9 });
  /* the engine: a brass block with cooling fins, red covers, a jar of cocoa to run on, snow on top */
  g.box(.17, .23, .33, 'brass', { at: [0, 0, .245], bevel: .025, tint: 1.15 }).box(.185, .06, .3, 'red', { at: [0, .095, .245], bevel: .02, d: 2.4 }).box(.13, .17, .06, 'iron', { at: [0, 0, .425], bevel: .012, tint: .8 });
  for (let i = 0; i < 4; i++) g.box(.2, .13, .018, 'bronze', { at: [0, -.03, .15 + i * .045], bevel: 0, tint: i & 1 ? .85 : 1.2 }); g.snow(.15, .24, .035, { at: [0, .13, .2], seg: 9 });
  g.cyl(.05, .05, .1, 'wood', { rot: [0, 0, 0], at: [0, -.15, .235], seg: 8, tint: .7 }).cyl(.056, .056, .02, 'brass', { at: [0, -.205, .235], seg: 8, tint: 1.3 }); const l = R.lit('eng'); for (const s of [1, -1]) l.box(.004, .05, .05, 0xff8a3a, { at: [s * .1, .015, .365], bevel: 0, group: 'lamp', k: 1.1 });
  /* the flywheel: a red star on a brass gear, turns with the motor; on the other side the pull cord with a wooden grip */
  R.on('fly').gear(.082, 9, .026, 'brass', { rot: [0, Math.PI / 2, 0], tint: 1.25 }).star(.07, .05, 'candy', { rot: [0, Math.PI / 2, 0], at: [-.018, 0, 0], tint: 1.35 });
  R.on('pull').cyl(.012, .012, .05, 'rope', { rot: [0, 0, Math.PI / 2], seg: 6 }).cyl(.02, .02, .085, 'wood', { at: [.032, 0, 0], z: 1, seg: 7, tint: 1.3 });
  /* two exhausts, hinged at the block: folded they lie along its belly, open they stand out like a hot rod's */
  for (const [n, s] of [['exA', -1], ['exB', 1]]) R.on(n).ball(.034, 'iron', { seg: 7, rows: 5 }).tube([[0, 0, 0], [s * .01, -.02, .06], [s * .012, -.02, .15], [s * .012, .01, .21]], .026, 'bronze', { seg: 6, sides: 7, tint: 1.25 }).lathe([[.024, -.02], [.046, .035], [.036, .035], [.018, -.01]], 'brass', { z: 1, at: [s * .012, .018, .225], rot: [-.35, 0, 0], seg: 8, tint: 1.3 });
  R.on('bell').bell(.032, { tint: 1.3 }); R.on('starB').star(.05, .035, 'brass', { at: [0, .045, 0], tint: 1.5 }).cyl(.009, .009, .05, 'brass', { at: [0, .012, 0], seg: 5 });
  /* the cane: three flat lengths, each sliding out of the one before, a brass lip on each */
  const L3 = LONG / 3 + .05; for (const [n, r, k] of [['c1', .088, 0], ['c2', .079, 1], ['c3', .07, 2]]) { R.on(n, [.5, 1, 1]).candy(r, r, L3, { n: 12, wide: 1, twist: .55, rows: 5, tint: 1.35 }).cyl(r * 1.06, r * 1.06, .028, 'brass', { z: 1, at: [0, 0, L3 - .014], seg: 12, open: true, tint: 1.35 }); }
  /* the nose: a big peppermint in a brass fork, the chain runs over it */
  R.on('nose').mint(HW * .94, .075, { rot: [0, Math.PI / 2, 0], n: 10, tint: 1.35 }).cyl(.022, .022, .1, 'brass', { rot: [0, 0, Math.PI / 2], seg: 7, tint: 1.4 });
  /* a tooth: a peppermint shark's fin on an iron link. +y = out of the chain, +z = the way it runs */
  for (let i = 0; i < NT; i++) { const w = i % 2 ? 'cream' : 'candy', V = [], a = [-.034, 0], b = [.034, 0], c = [.052, .078], d = .024, t = (...p) => V.push(...p.flat()); const A = [d, 0, a[0]], A2 = [-d, 0, a[0]], B = [d, 0, b[0]], B2 = [-d, 0, b[0]], P = [0, c[1], c[0]]; t(A, P, B); t(B2, P, A2); t(A2, P, A); t(B, P, B2);
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); G.computeVertexNormals(); R.on('t' + i).add(G, w, { tint: 1.5, d: 5 }).box(.04, .02, GAP * .84, 'iron', { at: [0, -.006, 0], bevel: 0, tint: 1.1 }); }
  await R.done();
  const sw = new Swing(R.by.bell, { k: 80, d: 2.2 }); let open = 1, goal = 1, run = 0, rate = 1, rev = 0, puffT = 0, cutT = 0, zEnd = Z0 + LONG, spin = 0; const v = new THREE.Vector3();
  const me = weapon(ctx, R, { floor: FLOOR, size: 1.4, snowAt: [0, .16, .2], health: 6, sway: .6, moves: ['DRAW', 'IDLE', 'SWING', 'REV', 'STOW', 'CARRY'], bells: [sw], bits: ['c1', 'c2', 'c3', 'nose', 'fly', 'exA', 'exB', 'pull'], fx: { puff: 14, soot: 8, spark: 30, mint: 20 }, grip: { right: [0, 0, 0], left: null, line: [0, 0, 1], muzzle: [0, 0, Z0 + LONG + HW] },
    play(m) { if (m === 'DRAW') open = 0; goal = m === 'STOW' || m === 'CARRY' ? 0 : 1; },
    pose(dt, s) { const B = R.by, G = B.gun, t = s.t, r = s.r, o0 = open; open = clamp(open + (goal > open ? dt * rate / T.open : goal < open ? -dt * rate / T.fold : 0)); if (o0 < .4 && open >= .4) { s.cue('open'); s.kv += .5; } if (o0 < 1 && open >= 1) { s.cue('lock'); s.kv += 1.2; s.ring(12); }
      if (s.move === 'DRAW' && t > .8) s.go('IDLE'); if (s.move === 'SWING' && t > T.swing) s.go('IDLE'); if (s.move === 'REV' && t > T.rev) s.go('IDLE');
      const hot = s.move === 'SWING' || s.move === 'REV' || rev > 0 ? 1 : goal ? .3 : 0; rev = Math.max(0, rev - dt); run += (hot - run) * (1 - Math.exp(-(hot > run ? 14 : 3) * dt)); spin += dt * run * 3.6;
      const O = (a, b) => settle(ease(span(open, a, b))), k1 = O(.05, .45), k2 = O(.22, .7), k3 = O(.4, .92), ex = O(0, .5), st = O(.65, 1), L1 = LONG / 3;
      /* each length rides on the one before */
      B.c1.position.z = Z0 - L3 + SHORT + k1 * (L1 - SHORT + .05); const z1 = B.c1.position.z + L3; B.c2.position.z = z1 - L3 + .025 + k2 * (L1 - .025); const z2 = B.c2.position.z + L3; B.c3.position.z = z2 - L3 + .025 + k3 * (L1 - .025); zEnd = B.c3.position.z + L3 + .01; B.nose.position.z = zEnd; B.nose.rotation.x = spin / HW * -.5; B.fly.rotation.x = spin * 9;
      /* the chain: up the top edge, over the nose, back along the bottom, home through the engine */
      const len = zEnd - Z0, arc = Math.PI * HW, loop = 2 * len + arc; for (let i = 0; i < NT; i++) { const b = B['t' + i], d = (((i * GAP + spin) % FULL) + FULL) % FULL; if (d < len) { b.position.set(0, HW, Z0 + d); b.rotation.x = 0; } else if (d < len + arc) { const a = (d - len) / HW; b.position.set(0, Math.cos(a) * HW, zEnd + Math.sin(a) * HW); b.rotation.x = a; } else if (d < loop) { b.position.set(0, -HW, zEnd - (d - len - arc)); b.rotation.x = Math.PI; } else { b.position.set(0, -.03, .2 + (i % 4) * .03); b.rotation.x = Math.PI; } }
      B.exA.rotation.set(.25 + ex * .55, -ex * 2.45, 0); B.exB.rotation.set(.25 + ex * .55, ex * 2.45, 0); B.starB.rotation.x = -(1 - st) * 1.6; B.pull.position.x += s.move === 'DRAW' || s.move === 'REV' ? Math.sin(clamp(t / .3) * Math.PI) * .12 : 0;
      /* the engine shakes the whole thing, the harder it runs */
      const j = run * run * .0055; G.position.x += Math.sin(s.life * 97) * j; G.position.y += Math.sin(s.life * 83 + 1) * j; G.rotation.z += Math.sin(s.life * 71) * j * 2; if (run > .6) s.ring(dt * 40);
      R.bright('lamp', .5 + .9 * run + .25 * Math.sin(s.life * 40) * run);
      if (open > .3 && (puffT -= dt * (.4 + run)) < 0) { puffT = .085; for (const n of ['exA', 'exB']) { mouth(n, v); s.fx.emit(r() < .3 ? 'soot' : 'puff', v, { v: [(r() - .5) * .5, .5 + r() * .6, -.8 - run * 1.4], size: .035 + .045 * run, life: .45 + .25 * run, grow: 1, drag: 2 }); if (run > .85 && r() < .35) s.fx.emit('spark', v, { v: [(r() - .5) * 2, r(), -2 - r() * 2], size: .06, life: .2, look: 1 }); } }
      if (s.move === 'SWING' && !s.held) { const q = clamp(t / T.swing), a = q < .3 ? -ease(q / .3) * .75 : q < .55 ? -.75 + 1.3 * ease((q - .3) / .25) : .55 * (1 - ease((q - .55) / .45)); G.rotation.x += a; G.position.y += .12; if (q > .32 && q < .56 && (cutT -= dt) < 0) { cutT = .016; for (let i = 0; i < 2; i++) { const z = Z0 + r() * (zEnd - Z0), A = G.rotation.x; s.fx.emit(i ? 'mint' : 'spark', [0, .1 + Math.cos(A) * HW - Math.sin(A) * z, Math.cos(A) * z], { v: [(r() - .5) * 2, -Math.cos(A) * 5 + 2, -Math.sin(A) * 5], size: .09, life: .4, look: 1, g: 8 }); } } }
      if (s.move === 'REV' && t > .3 && (cutT -= dt) < 0) { cutT = .03; me.bite([0, HW, zEnd - r() * .4], 1); } G.position.z -= s.kick * .3; } });
  const mouth = (n, o) => { R.root.updateWorldMatrix(true, true); return R.root.worldToLocal(R.by[n].localToWorld(o.set(0, .02, .25))); };
  /* sugar sparks and splinters off the teeth. at: in the piece's frame, k: how hard */
  me.bite = (at, k = 1) => { const s = me.s, r = s.r; for (let i = 0; i < 3 * k; i++) s.fx.emit(r() < .5 ? 'mint' : 'spark', at, { v: [(r() - .5) * 3, 1 + r() * 3, 2 + r() * 4], size: .07 + r() * .06, life: .25 + r() * .3, look: 1, g: 9 }); };
  Object.assign(me, { want(k, q = 1) { goal = k ? 1 : 0; rate = q; if (k && (me.s.move === 'CARRY' || me.s.move === 'STOW')) me.s.go('IDLE'); }, rev(t = .3) { rev = Math.max(rev, t); }, muzzle(o = new THREE.Vector3()) { return R.root.localToWorld(o.set(0, 0, zEnd + HW)); } });
  Object.defineProperty(me, 'open', { get: () => open }); Object.defineProperty(me, 'mz', { get: () => zEnd + HW }); Object.defineProperty(me, 'run', { get: () => run });
  const fz = me.freeze; me.freeze = () => { open = goal = 1; return fz.call(me); }; return me; }
