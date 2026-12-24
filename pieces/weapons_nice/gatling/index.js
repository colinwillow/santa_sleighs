// THE SLEIGH-RUNNER GATLING: Santa's signature. A six-barrel gun riding in its own little sleigh; it eats a belt of tiny presents and its bells ring with the spin.
// Frame: the right hand on the slanted wooden post = the origin, barrels along +z, up +y. All motion lives in tick().
import { THREE, C, span, settle, ease, clamp, rng } from '../../_kit/kit.js';
import { Rig, Fx, shapeOf, LIT, Swing, Bits } from '../_lib/rig.js';
const AX = -.2, FLOOR = -.565, GIFTS = 9, TAU = Math.PI * 2, r = rng(3);
const T = { spinUp: .55, spinDown: 1.6, rps: 5.2, rate: 15, draw: 1.35, stow: 1.1, reload: 2.5, burst: 2.2 };
/* the belt: out of the sleigh on his outer side, up, and into the feed door. k 0 = in the tub, 1 = inside the gun */
const BELT = new THREE.CatmullRomCurve3([[-.07, -.36, -.03], [-.1, -.27, -.04], [-.185, -.2, -.03], [-.235, -.235, .035], [-.235, -.26, .1], [-.2, -.215, .165], [-.13, -.185, .19], [-.06, -.18, .19]].map(p => new THREE.Vector3(...p)));

export async function make(ctx = {}) {
  const root = new THREE.Group(), R = new Rig(ctx); root.add(R.root); R.root.position.y = ctx.showroom ? -FLOOR : 0;
  R.bone('gun'); R.bone('spin', 'gun', [0, AX, 0]); R.bone('sleeve', 'spin'); R.bone('tubes', 'spin'); R.bone('gear', 'gun', [0, AX, -.128]); R.bone('pinion', 'gun', [.083, AX + .083, -.128]);
  R.bone('runL', 'gun', [.168, -.4, .1]); R.bone('runR', 'gun', [-.168, -.4, .1]); R.bone('door', 'gun', [0, -.045, .1]); R.bone('star', 'gun', [0, -.075, -.075]);
  const g = R.on('gun');
  /* the handle he carries it by: a slanted wooden post in his fist, a brass bow over to the front post */
  g.cyl(.024, .021, .13, 'leather', { rot: [.65, 0, 0], at: [0, -.008, -.006], seg: 8, d: 6 }).ball(.027, 'brass', { at: [0, .048, .036], seg: 8, rows: 5 }).tube([[0, .04, .03], [0, .075, .075], [0, .078, .14], [0, .06, .2], [0, -.03, .225]], .016, 'brass', { seg: 7, sides: 6 });
  g.box(.075, .035, .07, 'iron', { at: [0, -.062, -.045] }).box(.06, .035, .05, 'iron', { at: [0, -.045, .225] });
  /* the drum: red enamel between brass bands, the motor behind it, the back plate */
  g.cyl(.15, .15, .15, 'red', { z: 1, at: [0, AX, .185], seg: 14 });
  for (const [z, w, rr] of [[.105, .028, .158], [.265, .034, .162]]) g.cyl(rr, rr, w, 'brass', { z: 1, at: [0, AX, z], seg: 14, tint: 1.1 });
  g.cyl(.118, .13, .2, 'green', { z: 1, at: [0, AX, -.005], seg: 12 }).cyl(.127, .127, .024, 'brass', { z: 1, at: [0, AX, -.05], seg: 12 }).cyl(.135, .135, .02, 'iron', { z: 1, at: [0, AX, -.112], seg: 12 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5; g.ball(.012, 'brass', { at: [Math.cos(a) * .118, AX + Math.sin(a) * .118, -.122], seg: 5, rows: 3, tint: 1.2 }); }
  for (const s of [1, -1]) g.star(.042, .02, 'brass', { at: [s * .136, AX + .075, .185], rot: [0, s * Math.PI / 2, s * .45], tint: 1.25 });
  /* the sleigh it rides in */
  const side = [[-.235, -.13], [-.205, -.12], [-.175, -.19], [-.06, -.262], [.12, -.29], [.3, -.268], [.4, -.205], [.45, -.21], [.44, -.3], [.38, -.38], [.3, -.42], [-.13, -.42], [-.2, -.35]];
  for (const s of [1, -1]) { g.slab(side, .026, 'red', { rot: [0, -Math.PI / 2, 0], at: [s * .142, 0, 0], d: 2.6 });
    g.tube([[s * .148, -.138, -.262], [s * .148, -.108, -.24], [s * .148, -.112, -.2], [s * .148, -.186, -.168], [s * .148, -.258, -.058], [s * .148, -.287, .12], [s * .148, -.264, .3], [s * .148, -.196, .405], [s * .148, -.188, .462], [s * .148, -.225, .472]], .0135, 'brass', { seg: 16, sides: 5, tint: 1.15 });
    g.box(.012, .13, .145, 'holly', { fit: 'x', at: [s * .158, -.345, -.075], bevel: .003 }).box(.01, .085, .2, 'trees', { fit: 'x', at: [s * .157, -.35, .175], bevel: .003 }); }
  g.box(.27, .02, .5, 'wood', { at: [0, -.412, .08] }).box(.27, .13, .022, 'red', { at: [0, -.32, .4], rot: [-.35, 0, 0] }).box(.27, .125, .022, 'wood', { at: [0, -.35, -.18], rot: [.2, 0, 0] }).cyl(.014, .014, .28, 'brass', { rot: [0, 0, Math.PI / 2], at: [0, -.285, -.195], seg: 6 }).box(.05, .06, .3, 'iron', { at: [0, -.36, .15] });
  /* spare presents in the tub */
  for (const [x, y, z, s, c] of [[.07, -.27, -.12, .075, 'green'], [-.075, -.3, -.13, .085, 'wrap'], [0, -.33, .33, .08, 'wrap'], [.075, -.325, .3, .06, 'green']]) g.box(s, s, s, c, { at: [x, y, z], rot: [0, x * 9, .12], d: 7 }).box(s * .24, s * 1.06, s * 1.06, 'brass', { at: [x, y, z], rot: [0, x * 9, .12], ink: false, bevel: 0, tint: 1.25 });
  g.snow(.12, .16, .024, { at: [.03, -.048, .165] }).snow(.055, .1, .02, { at: [.146, -.118, -.215], seg: 8 }).snow(.055, .09, .02, { at: [-.146, -.118, -.22], seg: 8 }).snow(.2, .06, .022, { at: [0, -.255, .415], seg: 9 });
  /* the runners: cast iron, a fat curl at the nose, three legs. They fold up flat against the sides */
  for (const [n, s] of [['runL', 1], ['runR', -1]]) { const p = R.on(n), o = [0, 0, 0]; const cur = []; for (let i = 0; i <= 9; i++) { const a = -Math.PI / 2 + i / 9 * 5.0, q = .088 * (1 - i / 9 * .55); cur.push([.44 + Math.cos(a) * q, -.045 + Math.sin(a) * q]); }
    const line = [[-.37, -.128], ...cur.map(([z, y]) => [z, y])], up = [], lo = [], w = .017; line.forEach((c, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; up.push([c[0] + nx * w, c[1] + ny * w]); lo.unshift([c[0] - nx * w, c[1] - ny * w]); });
    p.slab([...up, ...lo], .034, 'iron', { rot: [0, -Math.PI / 2, 0], bevel: .006, d: 2.2, tint: 1.3 });
    for (const z of [-.24, 0, .24]) p.slab([[-.045, -.12], [.045, -.12], [.018, .012], [-.018, .012]], .026, 'iron', { rot: [0, -Math.PI / 2, 0], at: [0, 0, z], tint: 1.1 });
    p.cyl(.017, .017, .56, 'brass', { z: 1, seg: 6 }).snow(.036, .26, .016, { at: [0, -.108, -.13], seg: 9 }).snow(.036, .13, .016, { at: [0, -.108, .33], seg: 8 }); }
  /* six barrels in two stages: fat sleeves slide into the drum, thin tubes slide into the sleeves */
  const hub = R.on('spin'), sl = R.on('sleeve'), tb = R.on('tubes'); hub.cyl(.128, .128, .02, 'iron', { z: 1, at: [0, 0, .29], seg: 12 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = Math.cos(a) * .083, y = Math.sin(a) * .083; sl.cyl(.036, .036, .3, 'iron', { z: 1, at: [x, y, .44], seg: 7, open: true, tint: 1.05 }).cyl(.041, .041, .03, 'brass', { z: 1, at: [x, y, .585], seg: 7 });
    tb.cyl(.027, .027, .34, 'iron', { z: 1, at: [x, y, .75], seg: 7, open: true, tint: 1.5 }).lathe([[.027, .885], [.038, .9], [.036, .965], [.041, .968], [.041, .985], [.028, .985]], 'brass', { z: 1, at: [x, y, 0], seg: 8, tint: 1.2 }).cyl(.029, .029, .004, 'iron', { z: 1, at: [x, y, .98], seg: 8, tint: .12, ink: false }); }
  sl.cyl(.122, .122, .03, 'brass', { z: 1, at: [0, 0, .43], seg: 12 }).cyl(.03, .03, .29, 'iron', { z: 1, at: [0, 0, .44], seg: 6, tint: .7 }); tb.cyl(.126, .126, .034, 'brass', { z: 1, at: [0, 0, .84], seg: 12, tint: 1.1 }).cyl(.118, .118, .022, 'bronze', { z: 1, at: [0, 0, .7], seg: 12 });
  R.lit('tubes').lathe([[.03, .855], [.129, .858], [.137, .866], [.137, .888], [.129, .896], [.05, .898]], 0x3a2f40, { z: 1, at: [0, 0, 0], seg: 14, k: 1, group: 'hot' });
  /* the works at the back, where the player looks */
  R.on('gear').gear(.088, 12, .024, 'brass', { tint: 1.35 }).cyl(.03, .03, .03, 'iron', { z: 1, at: [0, 0, -.012], seg: 8 }).box(.022, .13, .012, 'bronze', { at: [0, 0, -.012] }).box(.13, .022, .012, 'bronze', { at: [0, 0, -.012] }); R.on('pinion').gear(.026, 6, .022, 'iron', { tooth: .014, tint: 1.3 }).cyl(.01, .01, .035, 'brass', { z: 1, at: [0, 0, -.008], seg: 6 });
  R.on('star').cyl(.009, .009, .07, 'brass', { at: [0, .03, 0], seg: 6 }).star(.052, .03, 'brass', { at: [0, .1, 0], tint: 1.5 }); R.lit('star').ball(.013, 0xffc95a, { at: [0, .1, .012], seg: 6, rows: 4, group: 'star', k: 1.8 });
  /* the feed door on top of the drum */
  R.on('door').box(.1, .02, .12, 'iron', { at: [-.05, 0, .062], tint: 1.25 }).box(.03, .026, .12, 'brass', { at: [-.05, .003, .062] }).cyl(.011, .011, .13, 'brass', { z: 1, at: [0, 0, .062], seg: 6 });
  /* a lantern bulb each side of the prow */
  for (const s of [1, -1]) { g.cyl(.017, .012, .026, 'brass', { at: [s * .148, -.232, .474], seg: 6 }); R.lit('gun').bulb(s > 0 ? 0xffb347 : 0xff5a4a, .019, { at: [s * .148, -.244, .474], group: 'lamp' }); }
  const bells = [], pres = []; for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const n = `bell${s}${i}`; R.bone(n, 'gun', [s * .172, -.292 + i * .012, .1 + i * .095]); R.on(n).cup(.0275, { tint: 1.2 }); const w = new Swing(R.by[n], { k: 120 + i * 25, d: 2.1 }); bells.push(w); }
  for (let i = 0; i < GIFTS; i++) { R.bone('gift' + i, 'gun'); const p = R.on('gift' + i), c = ['wrap', 'green', 'cream'][i % 3]; p.box(.05, .05, .04, c, { d: 9, bevel: 0, tint: 1.15 }).box(.054, .013, .044, 'brass', { bevel: 0, ink: false, tint: 1.3 }).box(.013, .054, .044, 'brass', { bevel: 0, ink: false, tint: 1.3 }); pres.push(R.by['gift' + i]); }
  await R.done();
  const fx = new Fx(R.root, { flash: 2, pepper: 2, gold: 2, gift: 5, gift2: 5, mint: 8, puff: 14, spark: 12, paper: 7, paper2: 6, paper3: 5, flake: 10 }), bits = new Bits(R, ['spin', 'gear', 'pinion', 'runL', 'runR', 'door', 'star', ...pres.map(b => b.name), 'bell10', 'bell11', 'bell12', 'bell-10', 'bell-11', 'bell-12'], FLOOR), B = R.by;
  let move = 'IDLE', t = 0, life = 0, w = 0, ang = 0, feed = 0, shotT = 0, kick = 0, wob = 0, open = 1, belt = 1, health = 6, barrel = 0, starB = 0, heat = 0; const hits = []; const v = new THREE.Vector3(), vt = new THREE.Vector3(), me = { cue: null, spin: 0, trigger: false };
  /* IN THE GAME: ctx.world = a group at the scene's origin. Then the game says how fast it spins (me.spin 0..1) and when a round leaves (me.shot()), flies the rounds itself (me.rounds), and what comes
     off the gun stays behind in the world */
  const W = ctx.world || null, fw = W ? new Fx(W, { puff: 14, paper: 8, paper2: 7, paper3: 6, mint: 14 }) : fx; const FK = W ? 1.5 : 1, toW = (p, d) => W ? [B.gun.parent.localToWorld(new THREE.Vector3(...p)), new THREE.Vector3(...d).transformDirection(B.gun.parent.matrixWorld).multiplyScalar(Math.hypot(...d)).toArray()] : [p, d]; const cue = n => me.cue && me.cue(n);
  const shot = () => { const a = ang + Math.floor(barrel++ % 6) / 6 * TAU, x = Math.cos(Math.PI / 2) * .083, y = AX + .083; kick = Math.min(1, kick + .55); cue('shot');
    /* three flashes in turn, never the same twice running: a star, a pepper of spikes, a gold cross */
    fx.emit(['flash', 'pepper', 'gold'][barrel % 3], [x, y, 1], { life: .085, size: [.27, .25, .33][barrel % 3] * FK * (.9 + r() * .25), rot: [0, 0, r() * 6] });
    /* the bullet: a little present, tumbling, big enough to see. Where it lands (hits) it goes off in snow, paper and splinters; the game calls impact() itself */
    vt.set((r() - .5) * .9, FLOOR + .05 - y, 3.1 + r() * .5); const T1 = .24; if (!W) fx.emit(barrel % 2 ? 'gift' : 'gift2', [x, y, 1.02], { v: [vt.x / T1, vt.y / T1, vt.z / T1], life: T1, size: [.075, .075, .1], grow: 0, spin: [0, 0, 14] }); if (ctx.showroom && !me.held) hits.push({ t: T1 * .97, p: [x + vt.x, FLOOR + .05, 1.02 + vt.z] }); heat = Math.min(1, heat + .045);
    if (barrel % 2) fx.emit('spark', [x, y, 1], { v: [(r() - .5) * 3, r() * 2.4, 3 + r() * 3], life: .22, size: .05, look: 1, g: 6 }); else { const [p, d] = toW([W ? -.17 : .14, AX + .02, .19], [(1.1 + r() * .7) * (W ? -1 : 1), 1.3 + r() * .9, (r() - .5) * .8 - .4]); fw.emit(['paper', 'paper2', 'paper3'][(barrel >> 1) % 3], p, { v: d, life: .9, size: W ? .04 : .026, g: 6.5, spin: [r() * 20, r() * 14, r() * 20], floor: W ? undefined : FLOOR + .01 }); } if (W) feed += .5 / GIFTS;
    for (const b of bells) b.push((r() - .5) * 7, (r() - .5) * 7); };
  const impact = p => { cue('impact'); const K = W ? 2 : 1; for (let i = 0; i < 2; i++) fw.emit('puff', p, { v: [(r() - .5) * 1.2 * K, .9 + r() * .6, (r() - .5) * 1.2 * K], size: .075 * K, life: .4, grow: 1, drag: 3 }); fw.emit('paper' + ['', '2', '3'][Math.floor(r() * 3)], p, { v: [(r() - .5) * 2.4, 2 + r() * 1.4, (r() - .5) * 2.4], life: .7, size: .045 * K, g: 7, spin: [r() * 20, r() * 14, 9], floor: W ? undefined : FLOOR + .01 }); for (let i = 0; i < 2; i++) fw.emit('mint', p, { v: [(r() - .5) * 4, 2 + r() * 2.4, (r() - .5) * 4], life: .4, size: .05 * K, look: 1, g: 10 }); };
  const set = m => { move = m; t = 0; if (m === 'DRAW') { open = 0; belt = 0; } if (m === 'RELOAD') cue('open'); if (bits.off) bits.t = -1; health = 6; };
  Object.assign(me, { root, shot, fw, rounds: W ? { geo: [shapeOf('gift'), shapeOf('gift2')], mat: LIT } : null, impact(p) { impact(W ? [p.x, p.y, p.z] : R.root.worldToLocal(v.copy(p)).toArray()); },
    /* a frozen copy for the other players' screens: the barrels turn about `at` */
    freeze() { this.play('IDLE'); this.tick(.016); return { ...R.freeze('spin'), at: [0, AX, 0] }; }, moves: ['DRAW', 'IDLE', 'FIRE', 'RELOAD', 'STOW'], play: set,
    grip: { right: [0, 0, 0], line: [0, -.796, -.605], left: null, muzzle: [0, AX + .083, .985], mount: R.root }, tris: { ...R.tris, fx: fx.tris },
    hit(p, d, power = 1) { wob = Math.min(1.6, wob + power); health -= power; cue('ring'); for (const b of bells) b.push((r() - .5) * 24, (r() - .5) * 24); for (let i = 0; i < 6; i++) fx.emit('flake', [(r() - .5) * .3, -.08, r() * .5 - .15], { v: [(r() - .5) * 1.4, .6 + r(), (r() - .5) * 1.4], g: 4, life: .9, size: .03, spin: [r() * 6, r() * 6, r() * 6], floor: FLOOR + .01 }); for (let i = 0; i < 5; i++) fx.emit('spark', [.16, AX, .15], { v: [1 + r() * 2, r() * 2, (r() - .5) * 3], life: .25, size: .05, look: 1, g: 6 });
      if (health <= 0 && !bits.off) { bits.go(); health = 6; cue('break'); for (let i = 0; i < 6; i++) fx.emit('puff', [0, -.25, i * .12 - .2], { v: [(r() - .5) * 1.5, r(), (r() - .5) * 1.5], size: .12, life: .6, grow: 1, drag: 3 }); } },
    tick(dt) { if (!(dt > 0)) dt = 0; t += dt; life += dt; R.home(); const spinning = W ? me.trigger && me.spin > .5 : move === 'FIRE' && t < T.burst; let k = 1, u = 1, lid = 0;
      const target = spinning ? 1 : 0; if (W) w = me.spin; else w += (target - w) * (1 - Math.exp(-dt / (target ? T.spinUp : T.spinDown) * 3)); if (move === 'FIRE' && !spinning && w < .02) set('IDLE');
      if (move === 'DRAW') { k = clamp(t / T.draw); if (t > T.draw * .8 && t - dt <= T.draw * .8) { cue('lock'); for (const b of bells) b.push(9, (r() - .5) * 12); } if (t > T.draw * .62) w = Math.max(w, .5 * (1 - span(t, T.draw * .62, T.draw + .3))); if (t > T.draw + .3) set('IDLE'); }
      if (move === 'STOW') { k = 1 - clamp(t / T.stow); }
      open = move === 'DRAW' || move === 'STOW' ? k : 1; belt = move === 'DRAW' ? span(t, .5, 1.3) : move === 'STOW' ? 1 - span(t, 0, .35) : 1;
      if (move === 'RELOAD') { const q = t / T.reload; lid = settle(span(q, .02, .16)) * (1 - ease(span(q, .74, .8))); u = q < .3 ? 1 - span(q, .1, .3) : span(q, .34, .72); belt = u; feed = q < .3 ? feed : feed; if (t - dt < T.reload * .8 && t >= T.reload * .8) { kick = .8; cue('shut'); w = .55; for (const b of bells) b.push(12, (r() - .5) * 16); } if (q >= 1.05) set('IDLE'); }
      ang += w * T.rps * TAU * dt; if (W) { /* the game calls shot() */ } else if (spinning && w > .72) { shotT += dt * T.rate; while (shotT >= 1) { shotT -= 1; shot(); } feed += dt * T.rate * .5 / GIFTS; } else shotT = .9;
      kick *= Math.exp(-14 * dt); wob *= Math.exp(-4.5 * dt);
      /* fold: runners swing out, sleeves then tubes telescope, the star stands up */
      const run = settle(ease(span(open, 0, .7))), s1 = settle(ease(span(open, .16, .85))), s2 = settle(ease(span(open, .3, 1))), st = settle(ease(span(open, .55, 1)));
      B.runL.rotation.z = (1 - run) * 2.72; B.runR.rotation.z = (1 - run) * -2.72; B.sleeve.position.z = -(1 - s1) * .285; B.tubes.position.z = -(1 - s1) * .285 - (1 - s2) * .285; B.star.rotation.x = -(1 - st) * 1.75;
      B.spin.rotation.z = ang; B.gear.rotation.z = -ang * .5; B.pinion.rotation.z = ang * .5 * 14 / 6; B.door.rotation.z = -lid * 1.9;
      /* the belt */
      for (let i = 0; i < GIFTS; i++) { const b = pres[i], f = (i / GIFTS + feed) % 1, q = f * clamp(belt * 1.08); BELT.getPoint(clamp(q), b.position); BELT.getTangent(clamp(q), vt); b.position.y += Math.sin(life * 2 + i) * .001; v.copy(b.position); b.quaternion.setFromUnitVectors(FWD, vt); b.scale.setScalar(q > .985 ? .02 : 1); }
      /* the whole gun: weight, breath, recoil, a knock */
      const G = B.gun; G.position.z = -kick * .022 + Math.sin(life * 61) * .0018 * w; G.position.y = Math.sin(life * 1.9) * .003 + Math.sin(life * 47) * .0016 * w; G.rotation.x = -kick * .012 + Math.sin(life * 1.9) * .006; G.rotation.z = Math.sin(life * 32) * .09 * wob; if (move === 'RELOAD') G.rotation.z += Math.sin(clamp(t / T.reload) * Math.PI) * .22; if (move === 'DRAW') { const h = 1 - settle(span(t, 0, .7)); G.rotation.x += h * .22; G.position.y += h * .06; }
      const jig = w * dt * 60; for (const b of bells) { b.push((r() - .5) * 1.7 * jig, (r() - .5) * 1.7 * jig); b.tick(dt); }
      starB = Math.max(w, st * .55 + .1 * Math.sin(life * 3)); R.bright('star', .5 + starB * .9); R.bright('lamp', .85 + .35 * kick + .1 * Math.sin(life * 2.3));
      if (w > .3 && !spinning && (W || move === 'FIRE') && r() < dt * 9) fx.emit('puff', [(r() - .5) * .1, AX + .1, .97], { v: [0, .35, .08], size: .03 + r() * .025, life: .8, grow: 1 });
      for (let i = hits.length - 1; i >= 0; i--) if ((hits[i].t -= dt) <= 0) { impact(hits[i].p); hits.splice(i, 1); }
      /* a long burst heats the front ring from iron to orange; it cools in a few seconds */
      heat *= Math.exp(-dt * (spinning ? .12 : .55)); hot.setHex(0x3a2f40).lerp(HOT, clamp(heat * 1.3)); R.bright('hot', 1, hot);
      bits.tick(dt); fx.tick(dt); },
    solids: [{ min: [-.2, FLOOR, -.26], max: [.2, .1, 1] }], dispose() { R.dispose(); fx.dispose(); } }); return me; }
const FWD = new THREE.Vector3(0, 0, 1);
const HOT = new THREE.Color(0xff7a22), hot = new THREE.Color();
