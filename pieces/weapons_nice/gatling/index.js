// THE SLEIGH MINIGUN: Santa's signature. Carried, it is a small wrapped sleigh. Opened, the prow drops, the sides fall away, eight striped barrels run out through a brass ring of bells, the sack swells
// out of the side and feeds it a belt of presents. 1.55 m long open, .8 m folded. The unfold rule: docs/areas/weapons_nice.md.
// Frame: the right hand on the slanted wooden post = the origin, barrels along +z, up +y, his outer side -x. All motion lives in tick().
import { THREE, C, span, settle, ease, clamp, rng } from '../../_kit/kit.js';
import { Rig, Fx, shapeOf, LIT, Swing, Bits } from '../_lib/rig.js';
const BX = -.05, AX = -.275, BR = .122, NBAR = 8, FLOOR = -.72, GIFTS = 10, TAU = Math.PI * 2, r = rng(3), MZ = 1.2;
const T = { open: .42, fold: .55, spinUp: .5, spinDown: 1.6, rps: 4.2, rate: 15, reload: 2.4, burst: 2.4 };
/* the belt: out of the sack's mouth, up in a high loop on his outer side, down into the feed door. k 0 = in the sack, 1 = inside the gun */
const BELT = new THREE.CatmullRomCurve3([[-.27, -.34, -.17], [-.29, -.24, -.17], [-.35, -.12, -.12], [-.41, -.075, -.01], [-.41, -.1, .1], [-.34, -.16, .17], [-.24, -.2, .19], [-.13, -.22, .19]].map(p => new THREE.Vector3(...p)));

export async function make(ctx = {}) {
  const root = new THREE.Group(), R = new Rig(ctx); root.add(R.root); R.root.position.y = ctx.showroom ? -FLOOR : 0;
  R.bone('gun'); R.bone('spin', 'gun', [BX, AX, 0]); R.bone('tubeA', 'spin'); R.bone('tubeB', 'spin'); R.bone('tubeC', 'spin'); R.bone('ring', 'gun', [BX, AX, 0]);
  R.bone('gear', 'gun', [BX, AX, -.165]); R.bone('pinion', 'gun', [BX + .1, AX + .1, -.165]); R.bone('hullL', 'gun', [BX + .222, -.575, 0]); R.bone('hullR', 'gun', [BX - .222, -.575, 0]); R.bone('prow', 'gun', [BX, -.56, .44]); R.bone('nose', 'prow', [0, .235, 0]);
  R.bone('runL', 'gun', [BX + .2, -.585, 0]); R.bone('runR', 'gun', [BX - .2, -.585, 0]); R.bone('door', 'gun', [BX - .05, -.1, .19]); R.bone('star', 'gun', [BX, -.085, -.03]); R.bone('sack', 'gun', [BX - .13, -.5, -.17]);
  const g = R.on('gun');
  /* the handle: a slanted wooden post in his fist, a fat brass bow over to the front of the drum */
  g.cyl(.026, .022, .14, 'leather', { rot: [.65, 0, 0], at: [0, -.008, -.006], seg: 8, d: 6 }).ball(.031, 'brass', { at: [0, .052, .038], seg: 8, rows: 5 }).tube([[0, .042, .03], [0, .085, .08], [BX * .5, .092, .16], [BX, .06, .25], [BX, -.09, .285]], .02, 'brass', { seg: 8, sides: 6 }).box(.09, .05, .09, 'iron', { at: [BX * .4, -.085, -.045] });
  /* the drum in its brass bands, the motor behind it */
  g.cyl(.2, .2, .22, 'red', { z: 1, at: [BX, AX, .185], seg: 16 });
  for (const [z, w, q] of [[.085, .036, .211], [.295, .044, .216]]) g.cyl(q, q, w, 'brass', { z: 1, at: [BX, AX, z], seg: 16, tint: 1.1 });
  g.cyl(.15, .17, .2, 'green', { z: 1, at: [BX, AX, -.02], seg: 12 }).cyl(.165, .165, .03, 'brass', { z: 1, at: [BX, AX, -.085], seg: 12 }).cyl(.178, .178, .026, 'iron', { z: 1, at: [BX, AX, -.142], seg: 14 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .4; g.ball(.015, 'brass', { at: [BX + Math.cos(a) * .156, AX + Math.sin(a) * .156, -.156], seg: 4, rows: 2, tint: 1.2 }); }
  for (const s of [1, -1]) g.star(.066, .03, 'brass', { at: [BX + s * .182, AX + .1, .19], rot: [0, s * Math.PI / 2, s * .5], tint: 1.25 });
  /* the tub it stands in, the back board, the tail lamp */
  g.box(.42, .028, .78, 'wood', { at: [BX, -.572, .06] }).box(.42, .17, .03, 'red', { at: [BX, -.5, -.325], rot: [.2, 0, 0] }).cyl(.02, .02, .44, 'brass', { rot: [0, 0, Math.PI / 2], at: [BX, -.41, -.345], seg: 6 }).box(.08, .12, .34, 'iron', { at: [BX, -.5, .15] }).cyl(.022, .016, .03, 'brass', { z: 1, at: [BX + .1, -.49, -.35], seg: 6 });
  R.lit('gun').ball(.026, 0xff4a36, { at: [BX + .1, -.49, -.37], seg: 6, rows: 4, group: 'lamp' });
  g.snow(.17, .2, .03, { at: [BX, -.075, .18] }).snow(.4, .06, .026, { at: [BX, -.395, -.345], seg: 11 });
  /* the sides: the sleigh's own swept line. They stand on hinges along the floor */
  const side = [[-.35, .22], [-.32, .37], [-.27, .39], [-.2, .28], [-.04, .2], [.14, .185], [.3, .235], [.41, .34], [.46, .34], [.47, .22], [.42, .08], [.34, 0], [-.27, 0], [-.34, .08]];
  for (const [n, s] of [['hullL', 1], ['hullR', -1]]) { const p = R.on(n); p.slab(side, .032, 'red', { rot: [0, -Math.PI / 2, 0], d: 2.2, tint: 1.05 }).tube(side.slice(0, 9).map(([z, y]) => [s * .004, y + .004, z]), .018, 'brass', { seg: 13, sides: 4, tint: 1.15 });
    p.box(.012, .15, .24, 'holly', { fit: 'x', at: [s * .02, .09, -.17], bevel: .003 }).box(.012, .1, .3, 'trees', { fit: 'x', at: [s * .02, .075, .18], bevel: .003 }).box(.014, .205, .036, 'green', { at: [s * .02, .1, -.01], bevel: 0, tint: 1.3 });
    p.snow(.05, .1, .024, { at: [0, .397, -.29], seg: 8 }).cyl(.022, .014, .032, 'brass', { at: [s * .012, .325, .455], seg: 6 }); R.lit(n).bulb(s > 0 ? 0xffb347 : 0xff5a4a, .026, { at: [s * .012, .312, .455], group: 'lamp' }); }
  /* the prow: a wrapped front board that falls forward and becomes the ramp under the barrels; its nose curls back over */
  R.on('prow').box(.4, .24, .034, 'wrap', { at: [0, .12, 0], d: 3 }).box(.05, .242, .04, 'brass', { at: [0, .12, 0], bevel: 0, tint: 1.25 }).box(.404, .045, .04, 'brass', { at: [0, .12, 0], bevel: 0, tint: 1.2 });
  R.on('nose').tube([[0, 0, 0], [0, .07, .012], [0, .125, -.015], [0, .135, -.07], [0, .09, -.09], [0, .07, -.055]], .024, 'brass', { seg: 8, sides: 5, tint: 1.1 }).box(.4, .085, .03, 'red', { at: [0, .042, .003] }).cyl(.018, .018, .41, 'brass', { rot: [0, 0, Math.PI / 2], seg: 6 });
  /* the runners: cast iron, a fat curl at the nose. They lie flat under the floor and swing down */
  for (const [n, s] of [['runL', 1], ['runR', -1]]) { const p = R.on(n), cur = []; for (let i = 0; i <= 9; i++) { const a = -Math.PI / 2 + i / 9 * 4.8, q = .1 * (1 - i / 9 * .5); cur.push([.5 + Math.cos(a) * q, -.03 + Math.sin(a) * q]); }
    const line = [[-.42, -.13], ...cur], up = [], lo = [], w = .02; line.forEach((c, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; up.push([c[0] + nx * w, c[1] + ny * w]); lo.unshift([c[0] - nx * w, c[1] - ny * w]); });
    p.slab([...up, ...lo], .042, 'iron', { rot: [0, -Math.PI / 2, 0], bevel: .008, d: 2, tint: 1.3 }); for (const z of [-.26, .02, .3]) p.slab([[-.05, -.12], [.05, -.12], [.02, .012], [-.02, .012]], .03, 'iron', { bevel: 0, rot: [0, -Math.PI / 2, 0], at: [0, 0, z], tint: 1.1 }); p.cyl(.018, .018, .64, 'brass', { z: 1, at: [0, 0, .02], seg: 6 }).snow(.045, .3, .02, { at: [0, -.108, -.14], seg: 8 }); }
  /* eight barrels, three stages: red and white sleeves, iron tubes, striped tips with flared brass mouths. Each slides into the one behind it */
  const hub = R.on('spin'), a1 = R.on('tubeA'), a2 = R.on('tubeB'), a3 = R.on('tubeC'); hub.cyl(.18, .18, .026, 'iron', { z: 1, at: [0, 0, .325], seg: 14 });
  for (let i = 0; i < NBAR; i++) { const a = i / NBAR * TAU, x = Math.cos(a) * BR, y = Math.sin(a) * BR; a1.candy(.045, .045, .29, { n: 6, rows: 3, twist: .34, at: [x, y, .33] }).cyl(.05, .05, .034, 'brass', { z: 1, at: [x, y, .625], seg: 6, open: true }); a2.cyl(.035, .035, .3, 'iron', { z: 1, at: [x, y, .78], seg: 6, open: true, tint: 1.5 });
    a3.candy(.03, .03, .22, { n: 6, rows: 3, twist: .5, at: [x, y, .92] }).lathe([[.03, 1.1], [.05, 1.135], [.055, 1.195], [.036, 1.2]], 'brass', { z: 1, at: [x, y, 0], seg: 6, tint: 1.2 }).add(new THREE.CircleGeometry(.037, 6), 'iron', { at: [x, y, 1.192], tint: .12, ink: false }); }
  a1.cyl(.045, .045, .3, 'iron', { z: 1, at: [0, 0, .48], seg: 6, tint: .7 }); a2.cyl(.168, .168, .04, 'brass', { z: 1, at: [0, 0, .9], seg: 14, tint: 1.1 }).cyl(.035, .035, .28, 'iron', { z: 1, at: [0, 0, .78], seg: 6, tint: .7 }); a3.star(.09, .06, 'brass', { at: [0, 0, 1.17], tint: 1.4 });
  R.lit('tubeC').lathe([[.1, 1.06], [.166, 1.062], [.172, 1.072], [.172, 1.088], [.166, 1.096], [.1, 1.098]], 0x7a4636, { z: 1, seg: 14, k: 1, group: 'hot' });
  /* the ring of sleigh bells the barrels run through: it turns the other way */
  const rg = R.on('ring'); rg.lathe([[.186, .5], [.212, .497], [.218, .52], [.212, .543], [.186, .54], [.186, .5]], 'brass', { z: 1, seg: 15, tint: 1.25 }); const bells = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, n = 'bell' + i; R.bone(n, 'ring', [Math.cos(a) * .216, Math.sin(a) * .216, .52], [0, 0, a + Math.PI / 2]); R.on(n).lathe([[.001, -.078], [.03, -.066], [.042, -.042], [.036, -.016], [.012, 0]], 'brass', { seg: 6, tint: 1.3 }).box(.05, .012, .014, 'iron', { at: [0, -.07, 0], tint: .4, bevel: 0, ink: false }); bells.push(new Swing(R.by[n], { k: 130 + i * 14, d: 2.1 })); }
  for (const s of [1, -1]) g.cyl(.014, .014, .3, 'brass', { z: 1, at: [BX + s * .195, AX + .02, .4], seg: 6 });
  /* the works at the back, where the player looks */
  R.on('gear').gear(.112, 12, .032, 'brass', { tint: 1.35, bevel: 0 }).cyl(.042, .042, .04, 'iron', { z: 1, at: [0, 0, -.016], seg: 8 }).box(.03, .17, .016, 'bronze', { at: [0, 0, -.018] }).box(.17, .03, .016, 'bronze', { at: [0, 0, -.018] }); R.on('pinion').gear(.03, 6, .03, 'iron', { tooth: .018, tint: 1.3, bevel: 0 }).cyl(.013, .013, .05, 'brass', { z: 1, at: [0, 0, -.01], seg: 6 });
  R.on('star').cyl(.011, .011, .09, 'brass', { at: [0, .045, 0], seg: 6 }).star(.066, .04, 'brass', { at: [0, .135, 0], tint: 1.5 }); R.lit('star').ball(.018, 0xffc95a, { at: [0, .135, .016], seg: 6, rows: 4, group: 'star', k: 1.8 });
  R.on('door').box(.12, .024, .13, 'iron', { at: [-.06, 0, 0], tint: 1.25 }).box(.034, .03, .13, 'brass', { at: [-.06, .003, 0] }).cyl(.013, .013, .15, 'brass', { z: 1, seg: 6 });
  /* the sack: it is the magazine. Standing on the tub's floor, gathered at the neck with a rope */
  R.on('sack').lathe([[.001, -.02], [.11, -.015], [.158, .05], [.162, .12], [.125, .185], [.07, .222], [.058, .238], [.085, .275], [.06, .272]], 'cream', { at: [-.04, 0, 0], seg: 10, d: 3, tint: [1.02, .72, .46] }).ring(.064, .013, 'rope', { at: [-.04, .234, 0], rot: [Math.PI / 2, 0, 0], rows: 4, seg: 9 }).box(.085, .085, .012, 'green', { at: [-.196, .1, .03], rot: [0, -Math.PI / 2 + .2, .3], tint: 1.2 });
  const pres = []; for (let i = 0; i < GIFTS; i++) { R.bone('gift' + i, 'gun'); const p = R.on('gift' + i), c = ['wrap', 'green', 'cream'][i % 3]; p.box(.074, .074, .056, c, { d: 7, bevel: 0, tint: 1.2 }).box(.079, .019, .061, 'brass', { bevel: 0, ink: false, tint: 1.3 }).box(.019, .079, .061, 'brass', { bevel: 0, ink: false, tint: 1.3 }); pres.push(R.by['gift' + i]); }
  await R.done();
  const fx = new Fx(R.root, { starfire: 4, pepper: 2, gift: 5, gift2: 5, mint: 8, puff: 14, spark: 12, paper: 9, paper2: 8, paper3: 7, flake: 10 }), bits = new Bits(R, ['spin', 'ring', 'gear', 'pinion', 'runL', 'runR', 'hullL', 'hullR', 'prow', 'door', 'star', 'sack', ...pres.map(b => b.name)], FLOOR), B = R.by;
  /* IN THE GAME: ctx.world = a group at the scene's origin. Then the game says how fast it spins (me.spin 0..1) and when a round leaves (me.shot()), flies the rounds itself (me.rounds), and what comes
     off the gun stays behind in the world */
  const W = ctx.world || null, fw = W ? new Fx(W, { puff: 16, paper: 22, paper2: 20, paper3: 20, mint: 16 }) : fx, FK = W ? 1.9 : 1;
  let move = 'IDLE', t = 0, life = 0, w = 0, ang = 0, feed = 0, shotT = 0, kick = 0, wob = 0, open = 1, goal = 1, belt = 1, health = 6, barrel = 0, heat = 0, mz = MZ, gulp = 0; const hits = [], v = new THREE.Vector3(), vt = new THREE.Vector3(), me = { cue: null, spin: 0, trigger: false };
  const toW = (p, d) => W ? [B.gun.parent.localToWorld(new THREE.Vector3(...p)), new THREE.Vector3(...d).transformDirection(B.gun.parent.matrixWorld).multiplyScalar(Math.hypot(...d)).toArray()] : [p, d], cue = n => me.cue && me.cue(n);
  const shot = () => { const x = BX, y = AX + BR, n = barrel++; kick = Math.min(1, kick + .55); cue('shot'); gulp = 1;
    /* flames shaped like stars, every one a different size and turn; a red pepper of spikes between them */
    fx.emit(n % 4 === 3 ? 'pepper' : 'starfire', [x, y, mz + .02], { life: W ? .13 : .09, size: (n % 4 === 3 ? .42 : [.5, .34, .42][n % 3]) * FK * (.9 + r() * .3), rot: [0, 0, r() * 6] });
    /* the round: a little present, tumbling, big enough to see. The game flies its own and calls impact() */
    vt.set((r() - .5) * 1.1, FLOOR + .05 - y, 3.1 + r() * .5); const T1 = .24; if (!W) fx.emit(n % 2 ? 'gift' : 'gift2', [x, y, mz], { v: [vt.x / T1, vt.y / T1, vt.z / T1], life: T1, size: [.1, .1, .13], grow: 0, spin: [0, 0, 14] }); if (ctx.showroom && !me.held) hits.push({ t: T1 * .97, p: [x + vt.x, FLOOR + .05, mz + vt.z] }); heat = Math.min(1, heat + .045);
    /* the storm: the wrapping comes off in the barrel and blows out with the shot, wide and forward; the ribbon ends fall out of the drum */
    const K = ['paper', 'paper2', 'paper3'], a = r() * TAU, q = 1.2 + r() * 1.6, [p, d] = toW([x, y, mz + .1], [Math.cos(a) * q, Math.sin(a) * q + .8, 5 + r() * 5]); fw.emit(K[n % 3], p, { v: d, life: 1.2 + r() * .7, size: (W ? .14 : .05) * (.7 + r() * .7), g: 3.2, drag: 2.6, spin: [r() * 22, r() * 16, r() * 22], floor: W ? undefined : FLOOR + .01 });
    if (n % 2) { const [p2, d2] = toW([BX - .2, AX + .06, .19], [-(1.2 + r() * .9), 1.6 + r() * 1.1, (r() - .5) * .8 - .5]); fw.emit(K[(n >> 1) % 3], p2, { v: d2, life: .95, size: W ? .09 : .035, g: 6.5, spin: [r() * 20, r() * 14, r() * 20], floor: W ? undefined : FLOOR + .01 }); } else fx.emit('spark', [x, y, mz], { v: [(r() - .5) * 4, r() * 3, 4 + r() * 4], life: .22, size: .07, look: 1, g: 6 });
    if (W) feed += .5 / GIFTS; for (const b of bells) b.push((r() - .5) * 8, (r() - .5) * 8); };
  const impact = p => { cue('impact'); const K = W ? 2.2 : 1; for (let i = 0; i < 2; i++) fw.emit('puff', p, { v: [(r() - .5) * 1.2 * K, .9 + r() * .6, (r() - .5) * 1.2 * K], size: .08 * K, life: .4, grow: 1, drag: 3 }); for (let i = 0; i < 2; i++) fw.emit('paper' + ['', '2', '3'][Math.floor(r() * 3)], p, { v: [(r() - .5) * 3.4, 2.4 + r() * 1.8, (r() - .5) * 3.4], life: .8, size: .05 * K, g: 7, drag: 1, spin: [r() * 20, r() * 14, 9], floor: W ? undefined : FLOOR + .01 }); for (let i = 0; i < 2; i++) fw.emit('mint', p, { v: [(r() - .5) * 4, 2 + r() * 2.4, (r() - .5) * 4], life: .4, size: .055 * K, look: 1, g: 10 }); };
  const set = m => { move = m; t = 0; if (m === 'DRAW') open = 0; goal = m === 'STOW' || m === 'CARRY' ? 0 : 1; if (m === 'RELOAD') cue('open'); if (bits.off) bits.t = -1; health = 6; };
  Object.assign(me, { root, shot, fw, rounds: W ? { geo: [shapeOf('gift'), shapeOf('gift2')], mat: LIT } : null, impact(p) { impact(W ? [p.x, p.y, p.z] : R.root.worldToLocal(v.copy(p)).toArray()); },
    /* THE UNFOLD RULE: want(1) open, want(0) fold; me.open says how far it is; muzzle() is where the shot leaves NOW */
    want(k) { goal = k ? 1 : 0; if (k && (move === 'CARRY' || move === 'STOW')) { move = 'IDLE'; t = 0; } }, get open() { return open; }, get mz() { return mz; }, muzzle(o = new THREE.Vector3()) { return R.root.localToWorld(o.set(BX, AX + BR, mz)); },
    /* a frozen copy for the other players' screens: the barrels turn about `at` */
    freeze() { this.play('IDLE'); open = 1; this.tick(.016); return { ...R.freeze('spin'), at: [BX, AX, 0] }; }, moves: ['DRAW', 'IDLE', 'FIRE', 'RELOAD', 'STOW', 'CARRY'], play: set,
    grip: { right: [0, 0, 0], line: [0, -.796, -.605], left: null, muzzle: [BX, AX + BR, MZ], mount: R.root }, tris: { ...R.tris, fx: fx.tris },
    hit(p, d, power = 1) { wob = Math.min(1.6, wob + power); health -= power; cue('ring'); for (const b of bells) b.push((r() - .5) * 24, (r() - .5) * 24); for (let i = 0; i < 6; i++) fx.emit('flake', [BX + (r() - .5) * .4, -.08, r() * .5 - .2], { v: [(r() - .5) * 1.4, .6 + r(), (r() - .5) * 1.4], g: 4, life: .9, size: .035, spin: [r() * 6, r() * 6, r() * 6], floor: FLOOR + .01 }); for (let i = 0; i < 5; i++) fx.emit('spark', [.16, AX, .15], { v: [1 + r() * 2, r() * 2, (r() - .5) * 3], life: .25, size: .05, look: 1, g: 6 });
      if (health <= 0 && !bits.off) { bits.go(); health = 6; cue('break'); for (let i = 0; i < 6; i++) fx.emit('puff', [BX, -.3, i * .14 - .2], { v: [(r() - .5) * 1.5, r(), (r() - .5) * 1.5], size: .14, life: .6, grow: 1, drag: 3 }); } },
    tick(dt) { if (!(dt > 0)) dt = 0; t += dt; life += dt; R.home(); const o0 = open; open = clamp(open + (goal > open ? dt / T.open : goal < open ? -dt / T.fold : 0)); const pass = k => (o0 < k && open >= k) || (o0 > k && open <= k);
      if (pass(.48)) { cue('open'); kick = Math.max(kick, .35); } if (goal && o0 < 1 && open >= 1) { cue('lock'); kick = 1; for (const b of bells) b.push(9, (r() - .5) * 14); for (let i = 0; i < 3; i++) fx.emit('flake', [BX + (r() - .5) * .4, -.08, r() * .5 - .2], { v: [(r() - .5) * 2, 1 + r(), (r() - .5) * 2], g: 4, life: .8, size: .035, spin: [r() * 6, r() * 6, r() * 6] }); }
      const spinning = W ? me.trigger && me.spin > .5 : move === 'FIRE' && t < T.burst; let lid = 0, belt = 1; if (W) w = me.spin; else w += ((spinning ? 1 : 0) - w) * (1 - Math.exp(-dt / (spinning ? T.spinUp : T.spinDown) * 3)); if (move === 'FIRE' && !spinning && w < .02) set('IDLE'); if (move === 'DRAW' && t > .9) set('IDLE'); if (move === 'DRAW') w = Math.max(w, .6 * (1 - span(t, .25, .9)) * open);
      if (move === 'RELOAD') { const q = t / T.reload; lid = settle(span(q, .02, .16)) * (1 - ease(span(q, .74, .8))); belt = q < .3 ? 1 - span(q, .1, .3) : span(q, .34, .72); if (t - dt < T.reload * .8 && t >= T.reload * .8) { kick = .8; cue('shut'); w = .55; for (const b of bells) b.push(12, (r() - .5) * 16); } if (q >= 1.05) set('IDLE'); }
      ang += w * T.rps * TAU * dt; if (W) { /* the game calls shot() */ } else if (spinning && w > .72 && open > .55) { shotT += dt * T.rate; while (shotT >= 1) { shotT -= 1; shot(); } feed += dt * T.rate * .5 / GIFTS; } else shotT = .9;
      kick *= Math.exp(-14 * dt); wob *= Math.exp(-4.5 * dt); gulp *= Math.exp(-9 * dt);
      /* it unfolds: the prow and the sides make room, the runners swing down, sleeves, tubes and tips run out one after the other and push the bell ring forward, the sack swells, the star stands up */
      const O = (a, b) => settle(ease(span(open, a, b))), door = O(0, .42), hull = O(.04, .5), run = O(.1, .6), s1 = O(.18, .66), s2 = O(.34, .84), s3 = O(.5, .98), sk = O(.2, .7), st = O(.62, 1), rb = ease(span(open, .55, .95)) * belt;
      B.prow.rotation.x = .1 + door * 1.62; B.prow.position.y -= door * .01; B.nose.rotation.x = -(1 - door) * .1 - door * .5; B.hullL.rotation.z = -hull * .14; B.hullR.rotation.z = hull * .5; B.runL.rotation.z = (1 - run) * -1.5 + run * .1; B.runR.rotation.z = (1 - run) * 1.5 - run * .1; B.runL.position.z = B.runR.position.z = -.04 + run * .12; B.runL.position.y -= (1 - run) * .012;
      B.tubeA.position.z = -(1 - s1) * .3; B.tubeB.position.z = B.tubeA.position.z - (1 - s2) * .3; B.tubeC.position.z = B.tubeB.position.z - (1 - s3) * .24; mz = MZ + B.tubeC.position.z; B.ring.position.z = -(1 - s1) * .17; B.ring.rotation.z = -ang * .35;
      B.sack.position.x += (1 - sk) * .035 - sk * .06; B.sack.scale.set(.52 + .48 * sk + gulp * .02, .7 + .3 * sk + Math.sin(life * 2.1) * .012 - gulp * .03, .8 + .2 * sk + gulp * .02); B.sack.rotation.z = hull * .1 + Math.sin(life * 31) * .02 * w; B.star.rotation.x = -(1 - st) * 1.75; B.door.rotation.z = -lid * 1.9;
      B.spin.rotation.z = ang; B.gear.rotation.z = -ang * .5; B.pinion.rotation.z = ang * .5 * 14 / 6;
      for (let i = 0; i < GIFTS; i++) { const b = pres[i], f = (i / GIFTS + feed) % 1, q = clamp(f * rb * 1.06); BELT.getPoint(q, b.position); BELT.getTangent(q, vt); b.position.y += Math.sin(life * 2 + i) * .002 + Math.sin(life * 40 + i * 2) * .004 * w; b.quaternion.setFromUnitVectors(FWD, vt); b.scale.setScalar(q > .985 || q < .015 ? .02 : 1); }
      /* the whole gun: weight, breath, recoil, a knock */
      const G = B.gun; G.position.z = -kick * .034 + Math.sin(life * 61) * .0025 * w; G.position.y = Math.sin(life * 1.9) * .003 + Math.sin(life * 47) * .0022 * w; G.rotation.x = -kick * .016 + Math.sin(life * 1.9) * .006; G.rotation.z = Math.sin(life * 32) * .09 * wob; if (move === 'RELOAD') G.rotation.z += Math.sin(clamp(t / T.reload) * Math.PI) * .2;
      const jig = w * dt * 60; for (const b of bells) { b.push((r() - .5) * 1.9 * jig, (r() - .5) * 1.9 * jig); b.tick(dt); }
      R.bright('star', .5 + Math.max(w, st * .55 + .1 * Math.sin(life * 3)) * .9); R.bright('lamp', (.35 + .5 * open) + .35 * kick + .1 * Math.sin(life * 2.3));
      if (w > .3 && !spinning && (W || move === 'FIRE') && r() < dt * 12) fx.emit('puff', [BX + (r() - .5) * .16, AX + .14, mz - .02], { v: [0, .4, .1], size: .045 + r() * .035, life: .9, grow: 1 });
      for (let i = hits.length - 1; i >= 0; i--) if ((hits[i].t -= dt) <= 0) { impact(hits[i].p); hits.splice(i, 1); }
      /* a long burst heats the front ring from iron to orange; it cools in a few seconds */
      heat *= Math.exp(-dt * (spinning ? .12 : .55)); hot.setHex(0x7a4636).lerp(HOT, clamp(heat * 1.3)); R.bright('hot', 1, hot);
      bits.tick(dt); fx.tick(dt); },
    solids: [{ min: [-.4, FLOOR, -.36], max: [.2, .1, MZ] }], dispose() { R.dispose(); fx.dispose(); } }); return me; }
const FWD = new THREE.Vector3(0, 0, 1), HOT = new THREE.Color(0xff7a22), hot = new THREE.Color();
