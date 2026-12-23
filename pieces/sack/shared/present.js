// THE BOX every unfolding present arrives in: a wooden floor, paper that tears along the ribbon, a lid with a bow, and how it lands, hops and shakes.
// Room inside for a machine: 0.45 x 0.45 m, from y 0.045 to 0.41. Use: box = new Present(rig, {...}) before rig.bake(), box.keys in the Score, box.pose(dt, p) every frame.
import { THREE, span, clamp } from '../../_kit/kit.js';
import { Spring, chainW, drop, soft, snowPatch, cloud, W, TAU } from './rig.js';
export const INSIDE = { half: .225, y0: .045, y1: .41 }, TOP = .418;
const WH = .388, J = [.016, -.02, .014, -.012, .022, -.016, .01], JV = [0, .055, .15, .2, .28, .33, WH];
const jag = y => { let i = 0; while (i < 5 && y > JV[i + 1]) i++; const k = clamp((y - JV[i]) / (JV[i + 1] - JV[i])); return J[i] + (J[i + 1] - J[i]) * k; };
export class Present {
  constructor(rig, { paper = 'paper', k = 1.45, ribbon = 'gold', tie = 'green', back = 'kraft', floor = 'wood', snow = true, lid = true, at = [0, 0, 0] } = {}) {
    this.rig = rig; const B = this.B = rig.b, bone = (...a) => rig.bone(...a), on = (...a) => rig.on(...a); this.hasLid = lid; this.at = at;
    this.keys = { peel: 0, lid: 0 }; for (let i = 0; i < 8; i++) this.keys['w' + i] = 0;
    bone('place', null, at); bone('body', 'place'); bone('tray', 'body'); const tr = on('tray', { t: floor }); tr.box(.48, .03, .48, W, { at: [0, .015, 0], s: .48, k: 1.25 }); for (const x of [-1, 1]) for (const z of [-1, 1]) tr.box(.07, .036, .07, W, { at: [x * .21, .018, z * .21], t: 'brass', s: .25 });
    for (let q = 0; q < 4; q++) { bone('side' + q, 'tray', [0, .03, 0], [0, q * Math.PI / 2, 0]);
      for (const h of [0, 1]) { const n = q * 2 + h, s = h ? 1 : -1, c = [bone('w' + n, 'side' + q, [0, 0, .236]), bone('x' + n, 'w' + n, [0, .15, 0]), bone('y' + n, 'x' + n, [0, .13, 0])], bump = [0, 1, 2].map(() => [0, 1, 2, 3, 4, 5, 6].map(() => (rig.r() - .5) * .008));
        rig.sheet('w' + n, { nu: 2, nv: 6, th: .004, flip: s < 0, w: (u, v) => chainW(c, [0, .15, .28], JV[Math.round(v * 6)], .05),
          P: (u, v) => { const f = v * 6, i = Math.min(5, Math.floor(f)), y = JV[i] + (JV[i + 1] - JV[i]) * (f - i), x0 = jag(y), x1 = s * .238, iu = Math.round(u * 2), iv = Math.round(f); return [x0 + (x1 - x0) * u, y, iu === 2 || iv === 6 || iv === 0 ? 0 : bump[iu][iv]]; },
          front: { t: paper, k, uv: (u, v) => [.5 + s * (.02 + u * .6 - .3), JV[Math.round(v * 6)] / WH] }, back: { t: back, k: 1.15, uv: (u, v) => [h ? u * .6 : 1 - u * .6, v] } }); } }
    if (lid) this.lid({ paper, k, ribbon, tie, back, snow });
    this.scraps = rig.pool('scrap', 14, (b, i) => b.add(new THREE.ConeGeometry(.03 + .012 * (i % 3), .004, 3 + i % 2).scale(1, 1, .7), W, { t: i % 3 ? paper : back, k: 1.4 }), { g: 2.6, drag: 1.6, bounce: 0, r: .012, ink: false });
    this.puffs = rig.pool('puff', 12, (b, i) => b.add(cloud(.026 + .008 * (i % 3), i), W, { t: 'snow', k: 1.3 }), { g: 5, drag: 1.4, bounce: .1, r: .02, ink: false });
    this.rx = new Spring(230, 9); this.rz = new Spring(230, 9); this.nod = new Spring(260, 10); this.flop = new Spring(170, 6); this.tail = new Spring(90, 5); this.springs = [this.rx, this.rz, this.nod, this.flop, this.tail]; this.t = 0; this.stiff = 1; this.flying = null; this.hopping = null; this.lidAt = null; }
  /* the lid's bone sits in the middle of its underside, so it can be carried about */
  lid({ paper, k, ribbon, tie, back, snow }) { const rig = this.rig, bone = (...a) => rig.bone(...a), on = (...a) => rig.on(...a); bone('lid', 'body', [0, TOP, 0]); const l = on('lid', { t: paper });
    l.box(.528, .024, .528, W, { at: [0, .02, 0], s: .53, off: [0, 0], k, bevel: .008 }).box(.49, .006, .49, W, { at: [0, .005, 0], t: back, s: .5, k: 1.1 });
    for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), r = [0, a, 0]; l.box(q % 2 ? .5 : .528, .09, .012, W, { at: [s * .258, -.022, c * .258], rot: r, s: .4, k }).box(.078, .096, .016, W, { at: [s * .261, -.022, c * .261], rot: r, t: ribbon, s: .2, k: 1.25 }); }
    l.box(.078, .012, .536, W, { at: [0, .033, 0], t: ribbon, s: .54, k: 1.3 }).box(.536, .012, .078, W, { at: [0, .033, 0], t: ribbon, s: .54, k: 1.3, turn: 1 });
    if (snow) { const sn = on('lid', { t: 'snow', ink: .004 }); for (const [x, z, rx, rz, h, q] of [[-.165, -.165, .1, .09, .034, 3], [.17, .15, .09, .1, .03, 8], [-.15, .2, .1, .045, .022, 5], [.16, -.21, .09, .045, .028, 9]]) sn.add(snowPatch(rx, rz, h, q, 13), W, { at: [x, .029, z], k: 1.2 }); for (const [x, z, a, w, h, q] of [[-.18, .264, 0, .06, .03, 4], [.264, .13, Math.PI / 2, .07, .032, 7], [-.264, -.18, -Math.PI / 2, .06, .03, 2]]) sn.add(snowPatch(w, h, .014, q, 9).rotateX(Math.PI / 2), W, { at: [x, .017, z], rot: [0, a, 0], k: 1.2 }); }
    bone('knot', 'lid', [0, .038, 0]); on('knot', { t: ribbon }).box(.062, .05, .07, W, { at: [0, .026, 0], s: .12, k: 1.35, bevel: .016 });
    for (const s of [-1, 1]) { const n = 'bow' + s; bone(n, 'knot', [s * .02, .026, 0], [.3, s * -.22, 0]); const cv = new THREE.CatmullRomCurve3([[0, .008], [.06, .068], [.135, .108], [.192, .088], [.182, .036], [.1, .002], [0, -.008]].map(q => new THREE.Vector3(s * q[0], q[1], 0)));
      rig.sheet(n, { nu: 2, nv: 12, th: .005, flip: s > 0, P: (u, v) => { const p = cv.getPoint(v), w = .05 + .075 * Math.sin(v * Math.PI) ** .7; return [p.x, p.y - .006 * Math.sin(u * Math.PI), (u - .5) * w + s * .012 * Math.sin(v * Math.PI)]; }, front: { t: ribbon, k: 1.35, uv: (u, v) => [u * .4, v] }, back: { t: ribbon, k: .7, uv: (u, v) => [u * .4 + .5, v] } });
      rig.sheet(n, { nu: 1, nv: 4, th: .004, flip: s < 0, P: (u, v) => [s * (.01 + v * .15) + (u - .5) * .02 * s, -.012 + .022 * Math.sin(v * 4.2), .02 + v * .07 + (u - .5) * .058 * (1 + v * .3)], front: { t: ribbon, k: 1.2, uv: (u, v) => [u * .3, v] } }); }
    for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2, c = []; bone('tie' + q, 'lid', [Math.sin(a) * .249, -.057, Math.cos(a) * .249], [0, a, 0]); for (let i = 0; i < 6; i++) c.push(bone(`t${q}${i}`, i ? `t${q}${i - 1}` : 'tie' + q, [0, i ? -.056 : 0, 0]));
      rig.sheet(c[0], { nu: 1, nv: 12, th: .004, flip: true, w: (u, v) => chainW(c, [0, .056, .112, .168, .224, .28], v * .336, .028), P: (u, v) => [(u - .5) * .066, -v * .336 + (v > .99 ? (u - .5) * .03 : 0), 0], front: { t: tie, k: 1.3, uv: (u, v) => [u, v] }, back: { t: tie, k: .9, uv: (u, v) => [u, v] } }); } }
  rnd(a, b) { return a + this.rig.r() * (b - a); }
  reset() { for (const s of this.springs) s.x = s.v = 0; this.flying = this.hopping = null; this.stiff = 1; }
  puff(n, x = 0, z = 0, r = .28, v = 1) { for (let i = 0; i < n; i++) { const a = this.rnd(0, TAU); this.puffs.put([this.at[0] + x + Math.cos(a) * r, this.at[1] + .03, this.at[2] + z + Math.sin(a) * r], [Math.cos(a) * this.rnd(.4, 1.1) * v, this.rnd(.5, 1.4) * v, Math.sin(a) * this.rnd(.4, 1.1) * v], { life: this.rnd(.4, .7), spin: [this.rnd(-4, 4), 0, 3], k: this.rnd(.7, 1.2) }); } }
  tear(n = 14) { for (let i = 0; i < n; i++) { const a = this.rnd(0, TAU); this.scraps.put([this.at[0] + Math.cos(a) * .22, this.at[1] + this.rnd(.2, .42), this.at[2] + Math.sin(a) * .22], [Math.cos(a) * this.rnd(.6, 1.7), this.rnd(1, 2.4), Math.sin(a) * this.rnd(.6, 1.7)], { life: this.rnd(1.6, 3.2), spin: [this.rnd(-9, 9), this.rnd(-9, 9), this.rnd(-9, 9)] }); } }
  jump(v = 1) { this.rx.kick(this.rnd(-1.6, 1.6) * v); this.rz.kick(this.rnd(.9, 1.8) * v * (this.rig.r() < .5 ? -1 : 1)); this.nod.kick(-2.2 * v); this.flop.kick(3 * v); }
  jerk(v) { this.nod.kick(-v * 2); this.flop.kick(v * 3); this.tail.kick(v * 4); }
  hop(h, d, n) { this.hopping = { t: 0, h, d, n }; }
  throwIn(from = [-1, .72, .42]) { this.flying = { t: 0, from }; }
  /* score tracks for ribbon and paper; o = when the ribbon lets go, w = when the first wall falls */
  open(k, o, w = o + .33) { k.peel = [o, o + .6, 1, x => x]; [0, 1, 4, 5, 2, 3, 6, 7].forEach((n, i) => k['w' + n] = [w + i * .045, w + i * .045 + .5, 1, drop]); return [[w, () => this.tear()]]; }
  shut(k, o) { [7, 6, 3, 2, 5, 4, 1, 0].forEach((n, i) => { const a = o + i * .035; k['w' + n] = [a, a + .3, 0, x => 1 - (1 - x) ** 2]; }); k.peel = [o + .5, o + .95, 0, x => x]; }
  landed() { this.flop.kick(7); this.nod.kick(1.5); this.hop(.05, .2); this.puff(7, 0, 0, .3, .6); }
  pose(dt, p) { this.t += dt; const B = this.B, t = this.t, b = B.body, ax = this.rx.tick(dt) * this.stiff, az = this.rz.tick(dt) * this.stiff; b.rotation.set(ax, 0, az); b.position.set(0, .24 * (Math.abs(Math.sin(ax)) + Math.abs(Math.sin(az))), 0);
    if (this.flying) { const f = this.flying; f.t += dt; const k = clamp(f.t / .8), q = 1 - k; b.position.set(f.from[0] * q, f.from[1] * q + 3.2 * k * q + .24 * Math.abs(Math.sin(-q * TAU + q * k * .6)) * Math.min(1, q * 4), f.from[2] * q); b.rotation.set(0, q * 1.2, -q * TAU + q * k * .6);
      if (k >= 1) { this.flying = null; b.rotation.set(0, 0, 0); this.rz.x = -.22; this.rz.v = 1.5; this.puff(12, 0, 0, .3, 1.1); this.nod.kick(-5); this.flop.kick(9); this.hop(.2, .42, () => { this.puff(8, 0, 0, .28, .8); this.rz.kick(-1.2); this.rx.kick(.9); this.nod.kick(-3); this.flop.kick(-6); this.hop(.05, .2, () => { this.puff(4, 0, 0, .28, .5); this.flop.kick(3); }); }); } }
    if (this.hopping) { const h = this.hopping; h.t += dt; const k = clamp(h.t / h.d); b.position.y += h.h * 4 * k * (1 - k); if (k >= 1) { this.hopping = null; h.n && h.n(); } }
    for (let n = 0; n < 8; n++) { const w = p['w' + n], q = n * 2.399, s = n % 2 ? 1 : -1, br = Math.sin(t * 1.7 + q) * .02 * w; B['w' + n].rotation.set(w * (1.6 + .05 * Math.sin(q)), 0, -s * w * .1); B['x' + n].rotation.set(-w * (.34 + .22 * Math.sin(q * 1.7)) + br, 0, s * w * .08); B['y' + n].rotation.set(-w * (.75 + .4 * Math.cos(q)) + br * 2, w * s * .25, 0); }
    const f = this.flop.tick(dt), tl = this.tail.tick(dt); this.nod.tick(dt); if (!this.hasLid) return;
    for (const s of [-1, 1]) B['bow' + s].rotation.z = s * f * .07; B.knot.rotation.x = f * .02;
    for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) { const c = soft(span(p.peel, .5 - i * .09, .92 - i * .06)); B[`t${k}${i}`].rotation.set(-c * (i ? .78 + .06 * i : .55) - tl * .02 * p.peel * (i + 1) + Math.sin(t * 2.3 + k * 1.9 + i * .5) * .035 * p.peel, 0, Math.sin(t * 1.6 + k) * .03 * p.peel); }
    if (this.lidAt) { /* the lid jumps off and lies down beside: k from 0 to 1 along an arc, so it can jump back */ const k = p.lid, [x, y, z, rx, ry, rz] = this.lidAt, h = this.lidUp ?? .5; B.lid.position.set(x * k, TOP + (y - TOP) * k + h * 4 * k * (1 - k), z * k); B.lid.rotation.set(rx * k, ry * k, rz * k); }
    if (p.lid < .001) B.lid.position.y += Math.max(0, -this.nod.x * .012); } }
