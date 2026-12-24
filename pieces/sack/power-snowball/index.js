// THE ROLLING SNOWBALL. A ball of radius 1 that turns about its middle; the game (src/12qe_snowball.js) sets its place, size and turn and puts Santa into it with his head out. What it runs over
// sticks: top hats, carrots, twigs, slats, baubles, canes, presents. They keep their own size while the ball grows. In the showroom his boots and mittens stick out instead.
import { THREE, clamp } from '../../_kit/kit.js';
import { Rig, Spring, clack, snowPatch, W, TAU, HID } from '../shared/rig.js';
import { bow, holly } from '../shared/trim.js';
export const KINDS = ['hat', 'carrot', 'twig', 'slat', 'bauble', 'cane', 'gift', 'brick'];
export async function make(ctx = {}) {
  const low = ctx.quality === 'LOW', rig = new Rig({ quality: ctx.quality, seed: 71, ink: .02, demo: /^(boot|mitt)/, show: ctx.demo !== false }), B = rig.b, bone = (...a) => rig.bone(...a), on = (...a) => rig.on(...a), V = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  bone('ball', null, [0, 1, 0]);
  /* packed snow: lumps, and two ridges where the layers were rolled on, so the turning can be seen */
  { const g = new THREE.IcosahedronGeometry(1, low ? 6 : 7), P = g.attributes.position; for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).normalize(); const { x, y, z } = V, a = Math.atan2(z, y), n = Math.sin(x * 5.1 + y * 3.3) * Math.sin(y * 4.7 - z * 2.9) * Math.sin(z * 5.3 + x * 2.1), lay = Math.max(0, 1 - Math.abs(((x * 1.6 + a / TAU + 4) % 1) - .5) * 7); V.multiplyScalar(.955 + n * .075 + lay * .05); P.setXYZ(i, V.x, V.y, V.z); } g.computeVertexNormals(); on('ball', { t: 'snow' }).add(g, 0xe6ecff, { k: 1.02, s: .8 }); }
  /* what the street left on it: soot-blue scuffs, needles */
  for (let i = 0; i < (low ? 4 : 8); i++) { const n = 'scuff' + i, a = i * 2.4, y = 1 - 2 * (i + .5) / (low ? 4 : 8), s = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s); bone(n, 'ball', d.toArray().map(v => v * .965)); B[n].quaternion.setFromUnitVectors(UP, d); on(n, { t: 'snow', ink: false }).add(snowPatch(.34, .2, .07, i, 8), i % 2 ? 0xb4c4ea : 0xc4b49c, { k: 1.25 }); }
  /* ---- things that stick. Each has its own bone; y points out of the ball, 0 is the surface */
  const N = low ? 16 : 26, items = [], draw = {
    hat: n => { on(n, { t: 'wood', ink: .008 }).cyl(.26, .26, .03, 0x6a5a66, { at: [0, .05, 0], k: 1, seg: 12 }).cyl(.17, .2, .27, 0x6a5a66, { at: [0, .19, 0], k: 1, s: .4, seg: 11 }); on(n, { t: 'velvet', ink: false }).cyl(.205, .21, .07, W, { at: [0, .1, 0], k: 2, seg: 11 }); },
    carrot: n => on(n, { t: 'burlap', ink: .007 }).add(new THREE.ConeGeometry(.075, .42, 7), 0xff8a3a, { at: [0, .16, 0], k: 1.9 }),
    twig: n => on(n, { t: 'wood', ink: .006 }).tube([[0, -.1, 0], [.03, .25, .02], [-.05, .55, 0]], .032, W, { k: 1.4, seg: 4, sides: 5 }).tube([[.02, .28, .02], [.18, .42, .06]], .02, W, { k: 1.4, seg: 2, sides: 4 }).tube([[-.02, .4, .01], [-.18, .55, -.05]], .018, W, { k: 1.4, seg: 2, sides: 4 }),
    slat: n => on(n, { t: 'wood', ink: .008 }).box(.13, .62, .035, 0xe8dcc8, { at: [0, .2, 0], rot: [.1, 0, .25], k: 1.5, s: .4 }).box(.03, .03, .05, 0x55504e, { at: [-.03, .3, .02], k: 1 }),
    bauble: n => { on(n, { t: 'velvet', ink: .008 }).ball(.15, W, { at: [0, .1, 0], k: 2.1, s: .3, seg: 9, rows: 7 }); on(n, { t: 'brass', ink: false }).cyl(.04, .04, .05, W, { at: [0, .26, 0], k: 1.8, seg: 7 }); },
    cane: n => { const L = []; for (let i = 0; i <= 8; i++) { const a = clamp((i - 4) / 4) * Math.PI; L.push([i < 4 ? 0 : .1 - .1 * Math.cos(a), i < 4 ? -.05 + i * .11 : .39 + .1 * Math.sin(a), 0]); } for (let i = 0; i < 8; i++) on(n, { t: 'paper', ink: .007 }).tube([L[i], L[i].map((v, k) => (v + L[i + 1][k]) / 2), L[i + 1]], .038, i % 2 ? 0xd8202c : W, { k: 1.5, seg: 1, sides: 6 }); },
    gift: n => { on(n, { t: 'paper', ink: .009 }).box(.34, .3, .34, W, { at: [0, .08, 0], k: 1.7, s: .4 }); bow(rig, n, [0, .28, 0], .1, { rx: -Math.PI / 2 }); },
    brick: n => on(n, { t: 'wood', ink: .008 }).box(.3, .2, .18, 0xb4563c, { at: [0, .05, 0], k: 1.3, s: .5 }) };
  for (let i = 0; i < N; i++) { const k = KINDS[(i * 3 + (i >> 3)) % 8], n = 'it' + i, y = 1 - 2 * ((i * 7 % N) + .5) / N, a = i * 2.39996 * 7 % TAU, s = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s); bone(n, 'ball'); draw[k](n); items.push({ k, b: B[n], d, on: 0, t: 0, tw: i * 1.7 }); }
  for (const s of [-1, 1]) { bone('boot' + s, 'ball', [s * .24, -.86, .1], [Math.PI, 0, s * .25]); on('boot' + s, { t: 'velvet' }).cyl(.13, .15, .3, 0x9a5a50, { at: [0, .1, 0], k: 1.2, seg: 9 }).ball(.16, W, { at: [0, .28, .1], scale: [1, .75, 1.5], k: 1.4, seg: 9, rows: 6 }); on('boot' + s, { t: 'snow' }).ring(.15, .05, W, { at: [0, .02, 0], rot: [Math.PI / 2, 0, 0], k: 1.5, seg: 10, rows: 5 }); bone('mitt' + s, 'ball', [s * .93, .28, .22], [0, 0, -s * 1.3]); on('mitt' + s, { t: 'velvet' }).ball(.14, W, { at: [0, .2, 0], scale: [.8, 1.2, 1], k: 2, seg: 8, rows: 6 }).ball(.06, W, { at: [0, .17, .13], scale: [.8, 1.3, 1], k: 2, seg: 6, rows: 5 }); on('mitt' + s, { t: 'snow' }).ring(.1, .045, W, { at: [0, .07, 0], rot: [Math.PI / 2, 0, 0], k: 1.5, seg: 9, rows: 5 }); }
  const chunk = rig.pool('chunk', 21, (b, i) => b.add(new THREE.IcosahedronGeometry(.13 + .05 * (i % 3), 0), W, { t: 'snow', k: 1.4 }), { g: 7, drag: .3, bounce: .2, r: .08, outline: 1 });
  rig.bake();
  const sq = new Spring(150, 7), rnd = (a, b) => a + rig.r() * (b - a), q0 = new THREE.Quaternion(); let r = 1, t = 0, mode = '', demo = 0, next = 0, shake = 0, state = 'BALL';
  const clear = () => { for (const i of items) i.on = i.t = 0; next = 0; sq.x = sq.v = shake = 0; state = 'BALL'; B.ball.scale.setScalar(1); chunk.clear(); };
  const shed = (n, v) => { for (let i = 0; i < n; i++) { V.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); chunk.put([V.x * .9, 1 + V.y * .9, V.z * .9], [V.x * v, 1 + V.y * v + v * .4, V.z * v], { life: rnd(.6, 1.5), k: rnd(.6, 1.5), spin: [rnd(-6, 6), rnd(-6, 6), 0] }); } };
  /* something sticks: a kind if one is free, else the next free one. Full = the oldest place is used again */
  const stick = k => { const i = items.find(i => !i.on && i.k === k) || items.find(i => !i.on) || items[next++ % N]; i.on = 1; i.t = 0; sq.kick(3); };
  const api = { root: rig.root, rig, moves: ['ROLL', 'BURST'], stick, shed, clear, get stuck() { return items.filter(i => i.on).length; }, get r() { return r; }, set r(v) { r = v; }, get turn() { return B.ball.quaternion; }, set shake(v) { shake = v; }, bump: v => sq.kick(v),
    burst() { state = 'GONE'; B.ball.scale.setScalar(HID); shed(21, 5); },
    play(m) { clear(); mode = m; demo = 0; if (m === 'BURST') for (const i of items) { i.on = 1; i.t = 1; } },
    tick(dt) { t += dt; const s = sq.tick(dt) * .012;
      if (mode) { demo += dt; if (mode === 'ROLL') { r = .8 + clamp(demo / 5) * .8; q0.setFromAxisAngle(V.set(1, 0, 0), dt * 5 / r); B.ball.quaternion.premultiply(q0); if (demo > .5 + (api.stuck) * .19 && api.stuck < N) stick(); rig.root.scale.setScalar(r); } else { shake = clamp(demo); if (demo > 1.1 && state === 'BALL') { api.burst(); shake = 0; } if (demo > 3) { clear(); mode = ''; } } }
      if (state === 'BALL') { const j = shake * .02; B.ball.scale.set(1 - s * .5, 1 + s, 1 - s * .5); B.ball.position.set(Math.sin(t * 61) * j, 1 + Math.sin(t * 73) * j, Math.sin(t * 53) * j); if (shake > .3 && rig.r() < dt * 12) shed(1, 2); }
      for (const i of items) { if (!i.on) { i.b.scale.setScalar(HID); continue; } i.t += dt; const k = clack(clamp(i.t / .22)); i.b.position.copy(i.d).multiplyScalar(.95); i.b.quaternion.setFromUnitVectors(UP, i.d).multiply(Q.setFromAxisAngle(UP, i.tw)); i.b.scale.setScalar(Math.max(HID, k * 1.5 / r)); }
      rig.tick(dt); },
    hit(pt, dir, power = 1) { sq.kick(6 * power); shed(3, 2); }, get state() { return state; }, solids: [{ min: [-.8, 0, -.8], max: [.8, 1.9, .8] }], dispose() { rig.dispose(); } };
  if (ctx.demo !== false) { for (let i = 0; i < 9; i++) stick(); for (const i of items) i.t = 1; rig.root.scale.setScalar(r = 1.3); }
  api.tick(0); return api; }
