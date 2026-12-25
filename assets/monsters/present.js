// The present spider. A present like any other, until it looks at you.
// Sounds it will want: paper rustle, cardboard lid clap, small glass clinks, clockwork ratchet, brass toes ticking on ice, party-horn gasp.
import * as T from 'three';
import { INK, rnd } from '../../pieces/corner/build.js';
import { COL, ball, cyl, tube, band, key, bulb, eye, lineText, low } from './shapes.js';
import { Beast, clamp, lerp, smooth, ramp, limb, snap, back } from './rig.js';
const LID = .13, LA = .36, LB = .5;
// papers: ground, print, ribbon, eye
export const PAPERS = { cream: [0xcfc09a, 0xc08a32, COL.red, 0xf0a52e, 'flake'], mustard: [0xc08a2c, 0xe0c88a, 0xa03c2e, 0x8fb0a8, 'dot'], green: [0x4f6a4c, 0xc9b98e, 0xb8862f, 0xe0702c, 'star'], red: [0xa23f2f, 0xd8c79c, 0xcdbf9d, 0xd9c24a, 'stripe'] };
// on a wall lying in xy, looking to +z
function print(B, kind, col, w, h, R) {
  if (B.low) return;
  const o = { c: col, ink: 0 };
  if (kind === 'stripe') { for (let x = -w / 2 + .05; x < w / 2 - .03; x += .115) { const a = x, b = Math.min(w / 2 - .005, x + .035); B.quad([a, -h / 2 + .004, 0], [b, -h / 2 + .004, 0], [b, h / 2 - .004, 0], [a, h / 2 - .004, 0], o); } return; }
  const nx = Math.max(2, Math.round(w / .19)), ny = Math.max(1, Math.round(h / .18)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = (i + .5 + (j % 2 ? .22 : -.22)) / nx * w - w / 2, y = (j + .5) / ny * h - h / 2, r = Math.min(.062, h * .42) * (.85 + R() * .3); if (Math.abs(x) + r > w / 2 || R() < .12) continue; B.push(x, y, 0, 0, 0, R() * 1.2);
    if (kind === 'dot') B.add(new T.CircleGeometry(r * .55, 8), o); else if (kind === 'star') { const p = []; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832, q = k % 2 ? r * .42 : r; p.push([Math.cos(a) * q, Math.sin(a) * q, 0]); } for (let k = 0; k < 10; k += 2) B.poly([[0, 0, 0], p[(k + 9) % 10], p[k], p[k + 1]], o); }
    else for (let k = 0; k < 6; k++) { B.push(0, 0, 0, 0, 0, k * Math.PI / 3); const t = r * .1; B.quad([t, -t, 0], [r, -t, 0], [r, t, 0], [t, t, 0], o); for (const s of [-1, 1]) B.quad([r * .45, 0, 0], [r * .6, 0, 0], [r * .9, s * r * .36, 0], [r * .75, s * r * .4, 0], o); B.pop(); }
    B.pop(); }
}
// a hole in the paper with the brown card showing
export function tear(B, x, y, r, R) { if (B.low) return; const n = 7, p = [], q = [], a0 = R() * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832, k = r * (.6 + R() * .7); p.push([x + Math.cos(a) * k * 1.2, y + Math.sin(a) * k, .0035]); q.push([x + Math.cos(a) * k * .78, y + Math.sin(a) * k * .62, .006]); } B.poly(p, { c: 0xe2d6b4, ink: 0 }); B.poly(q, { c: 0x8a6a42, ink: 0 }); B.path([...q, q[0]], .007, INK, .001); for (let i = 1; i < 3; i++) B.seg([x - r * .4, y - r * .5 + i * r * .33, .008], [x + r * .4, y - r * .5 + i * r * .33, .008], .005, 0x5a4128, 0); }

export class Present extends Beast {
  states = ['wake', 'stand', 'walk', 'go', 'attack', 'hit', 'dead', 'asleep'];
  la = LA; lb = LB; eyeUp = [0, 0, .15]; more = [];
  build(P) {
    if (this.o.far) P = low(P);
    const o = this.o, H = this.H = o.h || .2, [paper, ink, rib, iris, kind] = PAPERS[o.paper || 'cream'], R = rnd((o.seed || 1) * 31), S = this.s = o.size || 1, W = this.w = (o.w || .68), D = this.dp = (o.d || .6), n = this.n = o.legs || 6, pw = { c: paper, t: 'cloth', ink: .013 }, red = { c: rib, t: 'cloth' };
    P.part('body', { at: [0, H, 0], mat: 'card', hp: 30 });
    const floor = P.part('floor', { parent: 'body', mat: 'card', hp: 10 }); floor.box(-W / 2 + .02, W / 2 - .02, -H, -H + .015, -D / 2 + .02, D / 2 - .02, { c: 0x241d15, ink: 0 });
    // four walls. Each stands in its own xy plane, looks to +z, hinge at the bottom
    this.walls = [['front', W, D / 2, 0], ['back', W, D / 2, Math.PI], ['left', D, W / 2, -Math.PI / 2], ['right', D, W / 2, Math.PI / 2]];
    for (const [name, w, z, ry] of this.walls) { const B = P.part(name, { parent: 'body', at: [Math.sin(ry) * (z - .018), -H, Math.cos(ry) * (z - .018)], rot: [0, ry, 0], mat: 'card', hp: 10 }); const e = name === 'front' || name === 'back' ? 0 : .018;
      B.box(-w / 2 + e, w / 2 - e, 0, 2 * H, 0, .018, pw); B.quad([w / 2 - .02, .01, -.003], [-w / 2 + .02, .01, -.003], [-w / 2 + .02, 2 * H - .008, -.003], [w / 2 - .02, 2 * H - .008, -.003], { c: 0x2a2118, ink: 0 }); B.push(0, H, .021); print(B, kind, ink, w - .01, 2 * H, R); B.pop();
      const r = .062; B.quad([-r, 0, .025], [r, 0, .025], [r, 2 * H, .025], [-r, 2 * H, .025], { ...red, ink: 0 }); for (const s of [-1, 1]) B.seg([s * r, 0, .026], [s * r, 2 * H, .026], .011); B.seg([-.02, .02, .027], [-.012, .2, .027], .006); if (R() < .85) { B.push(0, 0, .0215); tear(B, (R() < .5 ? -1 : 1) * w * (.27 + R() * .1), .09 + R() * .2, .05 + R() * .03, R); B.pop(); } }
    // teeth on the lower rim: bulbs standing up inside
    const lamp = i => (i * 7 + (o.seed || 1)) % 3 ? 0xf5b335 : 0xc8432f, teeth = (N, par, y, z, up, tag) => { for (let i = 0; i < N; i++) { const f = (i / (N - 1) - .5) * 2, x = f * (W / 2 - .06), zz = z - f * f * .05, s = (up > 0 ? .058 : .05) + .01 * ((i * 5) % 3); par.B(i, x, y, zz, s, up, lamp(i + (up > 0 ? 0 : 2))); } };
    this.lit = []; const row = (name, N, y, z, up) => { const B = P.part(name + 'row', { parent: name === 'low' ? 'body' : 'lid', mat: 'glass', hp: 2 }); teeth(N, { B: (i, x, yy, zz, s, u, c) => { bulb(B, x, yy, zz, s, new T.Color(c).multiplyScalar(.62).getHex(), u, 0, 5); const id = name + i; bulb(P.part(id, { parent: name === 'low' ? 'body' : 'lid', at: [x, yy, zz], mat: 'glass', hp: 1 }), 0, 0, 0, s, c, u, 1, 5); this.lit.push(id); } }, y, z, up); B.path(Array.from({ length: 9 }, (_, i) => { const f = i / 4 - 1; return [f * (W / 2 - .05), y + (up > 0 ? .02 : -.02) + Math.sin(i * 2.1) * .006, z - f * f * .05]; }), .012, 0x2f3a30, 0); };
    // the lid: hinge at the top edge of the back wall
    const lw = W + .05, ld = D + .05, L = P.part('lid', { parent: 'body', at: [0, H - .03, -D / 2 - .012], mat: 'card', hp: 12 }), zc = ld / 2 - .012; L.push(0, 0, zc); L.box(-lw / 2, lw / 2, LID - .016, LID, -ld / 2, ld / 2, pw);
    for (const [w, z, ry] of [[lw, ld / 2, 0], [lw, ld / 2, Math.PI], [ld, lw / 2, -Math.PI / 2], [ld, lw / 2, Math.PI / 2]]) { L.push(Math.sin(ry) * z, 0, Math.cos(ry) * z, ry); L.box(-w / 2, w / 2, 0, LID - .012, -.016, 0, { ...pw }); L.push(0, LID / 2, .003); print(L, kind, ink, w - .01, LID, R); L.pop(); L.quad([-.062, 0, .006], [.062, 0, .006], [.062, LID, .006], [-.062, LID, .006], { ...red, ink: 0 }); for (const s of [-1, 1]) L.seg([s * .062, 0, .007], [s * .062, LID, .007], .011); L.pop(); }
    L.push(0, LID + .003, 0, 0, -Math.PI / 2); print(L, kind, ink, lw - .02, ld - .02, R); tear(L, lw * .33, -ld * .3, .07, R); L.pop(); L.quad([lw / 2 - .02, LID - .02, -ld / 2 + .02], [-lw / 2 + .02, LID - .02, -ld / 2 + .02], [-lw / 2 + .02, LID - .02, ld / 2 - .02], [lw / 2 - .02, LID - .02, ld / 2 - .02], { c: 0x1d1811, ink: 0 });
    const y = LID + .006; for (const t of [0, 1]) { L.push(0, y + t * .003, 0, t * Math.PI / 2); const l = (t ? lw : ld) / 2; L.quad([-.062, 0, l], [.062, 0, l], [.062, 0, -l], [-.062, 0, -l], { ...red, ink: 0 }); for (const s of [-1, 1]) L.seg([s * .062, .001, l], [s * .062, .001, -l], .011); L.pop(); } if (o.snow !== 0) { L.cap([-lw * .4, y - .005, -ld * .3], [lw * .16, y - .005, -ld * .37], .2, .05); } L.pop();
    row('low', o.far ? 4 : 6, H - .012, D / 2 - .045, -1); row('up', o.far ? 5 : 7, .035, ld - .07, 1);
    // bow: two loops, two tails and a knot, each loop its own spring
    const bow = P.part('bow', { parent: 'lid', at: [0, LID + .01, zc], mat: 'cloth', hp: 4 }); ball(bow, 0, .05, 0, .07, .06, .06, { ...red }, 8, 6); bow.path([[-.03, .09, .05], [0, .05, .064], [-.01, .01, .06]], .008);
    for (const s of [-1, 1]) { const B = P.part(s < 0 ? 'loopL' : 'loopR', { parent: 'bow', at: [s * .02, .045, 0], mat: 'cloth', hp: 2 }), k = o.bow || 1, pt = [[0, .02], [.07, .13], [.17, .235], [.28, .265], [.365, .215], [.375, .125], [.3, .05], [.17, .015], [.02, -.01]].map(([a, b2], i) => [s * a * k, b2 * k, Math.sin(i * 1.1) * .012]); band(B, pt, f => (.085 + .135 * Math.sin(f * 3.14) ** .8) * k, [-s * .3, .62, .75], { ...red, th: .01, lw: .013 }); B.path([[s * .05, .1, .055], [s * .13, .2, .085], [s * .19, .24, .1]].map(p => p.map(x => x * k)), .008); B.path([[s * .06, .035, .055], [s * .16, .03, .085], [s * .23, .045, .1]].map(p => p.map(x => x * k)), .008);
      const E = P.part(s < 0 ? 'tailL' : 'tailR', { parent: 'bow', at: [s * .035, .03, .03], mat: 'cloth', hp: 2 }); band(E, s < 0 ? [[0, 0, 0], [-.1, .045, .05], [-.21, .012, .1], [-.33, .035, .13], [-.43, -.03, .17]] : [[0, 0, 0], [.05, .04, .1], [.1, .012, .2], [.15, -.03, .29], [.17, -.12, .335]], f => .075 + .06 * f, s < 0 ? [.3, .1, 1] : [1, .1, -.45], { ...red, th: .008, cut: .06 }); }
    // glass eyes on bent wire
    this.eyes = o.eyes === 3 ? [[-.15, .12, .12], [.14, .13, .105], [0, -.05, .09]] : [[-.13, .125, .128], [.135, .13, .12]]; this.eyes.forEach(([x, z, r], i) => { const B = P.part('eye' + i, { parent: 'body', at: [x, 0, z], mat: 'glass', hp: 3 }); eye(B, r, iris, i * 3 + (o.seed || 1)); const s = P.part('stalk' + i, { parent: 'body', at: [x, 0, z], mat: 'metal' }); tube(s, [[0, -r * .8, 0], [.02, -.13, -.03], [-.025, -.17, -.05], [.02, -.22, -.03], [0, -.3, -.04]], .009, { c: COL.wire, t: 'metal', hull: 0 }, 4); });
    // the key at its back: the weak point. And the tag nobody reads
    const plate = P.part('back').push(0, H * .95, .02); cyl(plate, 0, 0, .015, .075, .07, .03, { c: COL.iron, t: 'metal' }, 10, 'z'); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .8; ball(plate, Math.cos(a) * .053, Math.sin(a) * .053, .031, .009, .009, .006, { c: COL.brass, hull: 0 }, 5, 3); } plate.pop();
    key(P.part('key', { parent: 'body', at: [0, -.01, -D / 2 - .02], rot: [0, Math.PI, 0], mat: 'metal', hp: 8 }), 1.15);
    const tag = P.part('tag', { parent: 'body', at: [.045, H - .1, D / 2 + .016], mat: 'card', hp: 1 }); tag.path([[0, 0, 0], [.004, -.05, .004]], .007, 0x3b2a1c, 0); { const p = [[-.032, -.05], [.032, -.05], [.05, -.075], [.05, -.21], [-.05, -.21], [-.05, -.075]]; tag.prism(p.reverse(), .002, .008, { c: 0xd9cba6, t: 'paint', ink: .009 }); lineText(tag, 'TO', -.026, -.118, .032, .0095, .007); lineText(tag, 'YOU', -.04, -.178, .034, .0095, .007); tag.seg([-.036, -.195, .0095], [.034, -.193, .0095], .005); }
    // legs: ribbon zigzag, twisted wire, riveted joints, a brass toe
    this.legs = []; for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, j = i >> 1, m = n / 2, a = o.turns ? o.turns[i] : lerp(.56, Math.PI - .56, m > 1 ? j / (m - 1) : .5) * side, id = 'leg' + i, sq = 1 / Math.max(Math.abs(Math.sin(a)) / (W / 2 + .012), Math.abs(Math.cos(a)) / (D / 2 + .012));
      // one broad ribbon folded three times over a stiff wire
      const seg = (B, len, w0, w1) => { const N = 4, pt = []; B.push(0, 0, 0, .7 * side); for (let k = 0; k <= N; k++) pt.push([0, len * (.04 + .94 * k / N), k === 0 || k === N ? -.012 : (k % 2 ? .052 : -.062)]); band(B, pt, f => lerp(w0, w1, f), [1, 0, 0], { ...red, th: .013, lw: .016 }); if (!o.far) for (let k = 1; k < N; k++) B.seg([-lerp(w0, w1, k / N) / 2, pt[k][1], pt[k][2] + (k % 2 ? .008 : -.008)], [lerp(w0, w1, k / N) / 2, pt[k][1], pt[k][2] + (k % 2 ? .008 : -.008)], .013, INK, .001); tube(B, [[0, 0, 0], [0, len, 0]], .015, { c: 0x5b4a30, t: 'metal', hull: 0 }, 3); B.pop(); };
      const U = P.part(id + 'u', { mat: 'cloth', hp: 6 }); seg(U, LA, .175, .16); U.box(-.045, .045, -.035, .045, -.045, .04, { c: COL.iron, t: 'metal', ink: .009 });
      const Lw = P.part(id + 'l', { mat: 'cloth', hp: 6 }); seg(Lw, LB, .165, .1); cyl(Lw, 0, 0, 0, .036, .036, .104, { c: COL.brass, t: 'metal', gloss: 1 }, 7, 'x');
      const F = P.part(id + 'f', { mat: 'metal', hp: 4 }); { const g = new T.ConeGeometry(.045, .2, 5); g.rotateX(Math.PI / 2); g.rotateZ(.31); g.scale(1, .72, 1); const q = g.attributes.position; for (let k = 0; k < q.count; k++) if (q.getY(k) < 0) q.setY(k, q.getY(k) * .45); g.computeVertexNormals(); g.translate(0, .016, .075); F.add(g, { c: 0xc8923a, t: 'metal', gloss: 1, hull: 1, ink: .008, ang: 40 }); } F.box(-.027, .027, 0, .078, -.052, .012, { c: COL.iron, t: 'metal', ink: .008 });
      const wide = o.span || .7; this.legs.push({ i, side, a, hip: new T.Vector3(Math.sin(a) * sq, -H + .025, Math.cos(a) * sq), home: new T.Vector3(Math.sin(a) * wide * (1 + .06 * (R() - .5)), 0, Math.cos(a) * wide * .98), p: new T.Vector3(), from: new T.Vector3(), to: new T.Vector3(), sw: 1, dur: .14, lift: .1, out: 0, d: 0, k: 1, la: a, tw: (R() - .5) * .2 }); }
    this.feet = this.legs; P.round(0, 0, .45 * S, 0, .9 * S); P.spot('weak', [0, .62, -D / 2 - .2].map(x => x * S), [0, Math.PI, 0], 'key'); P.spot('eyes', [0, .82, .15].map(x => x * S), [0, 0, 0], 'body'); P.spot('reach', [0, .5, 1.25].map(x => x * S)); this.eyeY = .85;
    // everything with weight is a spring
    for (const [k, a, b2, x] of [['h', 150, 9, H], ['pitch', 130, 8, 0], ['roll', 130, 8, 0], ['sx', 90, 8, 0], ['sz', 90, 8, 0], ['lid', 170, 8, 0], ['skew', 120, 7, 0], ['rise', 120, 10, -.12], ['tag', 60, 2.2, 0], ['tagx', 60, 2.2, 0], ['bow', 140, 5, 0], ['bowx', 120, 5, 0], ['key', 60, 8, 0], ['cross', 80, 5, 0]]) this.spring(k, a, b2, x);
    this.glow = this.lit.map(() => 0); return { acts: this.acts(), step: (dt, t, p) => this.tick(dt, t, p), ready: A => { this.ready(A); A.root.scale.setScalar(S); A.frame(new T.Box3(new T.Vector3(-.95, 0, -.95), new T.Vector3(.95, 1.15, .95))); } };
  }
  reset() { const H = this.H; this.pos.set(0, 0, 0); this.yaw = 0; this.v.set(0, 0, 0); for (const k in this.S) this.S[k].set(0); this.S.h.set(H); this.S.rise.set(-.12); this.keyA = 0; this.gaze.x = this.gaze.y = 0; for (const l of this.legs) { l.out = 0; l.k = .3; l.sw = 1; } this.glow.fill(0); this.burst = 0; this.hop = 0; this.keySpin = 0; this.lit1 = 0; }
  // already awake, wherever it came from
  up() { const H = this.H; for (const l of this.legs) { l.out = 1; l.k = 1; this.out(l.home.x, 0, l.home.z, l.p); l.sw = 1; } this.S.h.set(H + .32); this.S.rise.set(.1); this.S.key.set(1); this.S.lid.set(.66); }
  enter(s) { if (s === 'dead') { const S = this.S; this.glow.fill(0); this.die = 0; } if (s === 'hit') { const S = this.S; S.pitch.v -= 7; S.sz.v -= 2.6; S.lid.v += 13; S.roll.v += (this.R() - .5) * 8; S.h.v -= 1.6; S.bow.v += 12; S.tag.v += 9; S.cross.v += 14; S.skew.v += 4; } if (s === 'attack') this.a0 = this.pos.clone(); this.burst = 0; this.rest1 = .3; this.go_ = 0; }
  put(l, x, z, dur, lift) { l.from.copy(l.p); l.to.set(x, 0, z); l.sw = 0; l.dur = dur; l.lift = lift; }
  gait(dt, spd, calm) { // a foot goes when it is too far from where it belongs and its neighbours stand
    const L = this.legs, n = L.length, h = new T.Vector3(); let best = null, far = 0; const moving = spd > .05, lim = moving ? .1 : calm ? .2 : .06;
    for (const l of L) { if (l.out < 1 || l.sw < 1) continue; this.out(l.home.x, 0, l.home.z, h); h.x += this.v.x * .13; h.z += this.v.z * .13; const e = Math.hypot(h.x - l.p.x, h.z - l.p.z), group = (l.i >> 1) + (l.i & 1); if (e < lim) continue; if (L.some(m => m !== l && m.sw < .75 && ((m.i ^ l.i) === 1 || Math.abs(m.i - l.i) === 2)) && e < .34) continue; this.put(l, h.x, h.z, moving ? .12 + .03 * this.R() : .16, .07 + Math.min(.12, e * .4)); }
  }
  step(dt, t) {
    const H = this.H, S = this.S, p = this.p, s = this.state, T0 = this.t, L = this.legs; this.t += dt; const at = x => this.after(T0, dt, x), k = this.t; let lookWide = 1, hop = 0, shake = 0, lights = 0;
    if (this.bits) { this.fall(dt); this.after0(dt); return this.ball(); }
    if (s === 'dead') { // one last gasp, then the paper gives up
      S.lid.to = 1.5; S.h.to = H + .40; S.pitch.to = -.2; shake = ramp(0, .35, k) * .02; if (k > .42) { this.pose(dt, t, shake); this.crash(); return; } }
    if (s === 'asleep') { this.S.h.set(H); }
    if (s === 'wake') {
      if (at(.35)) { S.roll.v += 1.6; S.tag.v += 3; S.bow.v += 2; } if (at(.5)) S.roll.v -= 2.4;
      if (at(1.05)) { S.lid.k = 60; S.lid.to = .2; S.rise.to = -.01; this.gaze.tx = -.7; this.gaze.ty = -.05; } if (at(1.75)) this.gaze.tx = .75; if (at(2.15)) this.gaze.tx = .1; if (at(2.3)) { S.lid.to = .42; S.rise.to = .04; }
      if (at(2.75)) { S.lid.k = 420; S.lid.to = 0; S.lid.v = -5; S.rise.set(-.1); S.rise.to = -.12; S.bow.v += 9; S.h.v += .25; S.tag.v += 4; } if (at(3.4)) { S.lid.k = 170; }
      // legs: the two in front feel for the ground, then the rest, then up with a heave
      L.forEach((l, i) => { const j = l.i >> 1, t1 = 3.45 + (j === 0 ? 0 : .35 + j * .13) + (l.i & 1) * .11; if (at(t1)) { l.out = .01; l.p.copy(this.out(l.hip.x * .8, .0, l.hip.z * .8)); this.out(l.home.x * .8, 0, l.home.z * .8, h0); this.put(l, h0.x, h0.z, .24, .3); S.roll.v += l.side * 1.3; S.pitch.v -= Math.cos(l.a) * 1.6; S.h.v += .5; S.tag.v += 2; } if (l.out && l.out < 1) l.out = Math.min(1, l.out + dt / .22);
        if (j === 0 && at(3.8 + (l.i & 1) * .1)) this.put(l, l.p.x, l.p.z, .12, .1); });
      if (at(4.55)) { S.h.to = H - .03; S.pitch.to = .06; } if (at(4.8)) { S.h.to = H + .34; S.h.v += 2.2; S.pitch.to = 0; S.key.to = 1; this.keySpin = 26; S.bow.v -= 10; } S.h.to = k < 4.55 ? H + .015 : S.h.to; if (at(5.1)) for (const l of L) { this.out(l.home.x, 0, l.home.z, h0); this.put(l, h0.x, h0.z, .14 + (l.i % 3) * .05, .08); }
      if (k > 5.45 && k < 5.95) { const q = Math.sin((k - 5.45) * 60) * smooth(5.45, 5.55, k) * (1 - smooth(5.8, 5.95, k)); S.roll.to = q * .16; S.skew.to = q * .14; S.bow.v += q * 3; } else if (k >= 5.95) S.roll.to = S.skew.to = 0; if (at(6)) { S.lid.to = .7; S.rise.to = .1; this.gaze.tx = this.gaze.ty = 0; this.gaze.n = 1; } if (k > 6.6) this.setState('stand');
    }
    if (s === 'stand' || s === 'walk' || s === 'go' || s === 'hit') {
      S.lid.k = 90; S.rise.to = .1; S.key.to = 1; S.h.to = H + .32 + Math.sin(t * 1.7) * .012; S.lid.to = .66 + .05 * Math.sin(t * 1.3); let sp = 0, tr = 0, vx = 0;
      if (s === 'walk' || s === 'go') { // scuttles: quick, quick, quick, stop, listen
        this.burst -= dt; if (this.burst < 0) { this.go_ = this.go_ ? 0 : 1; this.burst = this.go_ ? .55 + this.R() * .9 : .22 + this.R() * .55; if (!this.go_) { S.pitch.v += 2.2; S.lid.v -= 3; this.gaze.n = 0; } else { S.pitch.v -= 1.6; S.h.v -= .6; } }
        this.sp = (this.sp || 0) + ((this.go_ ? 1.35 : 0) - (this.sp || 0)) * (1 - Math.exp(-(this.go_ ? 12 : 26) * dt)); const w = this.want; sp = this.sp; vx = w ? w[0] * sp : 0; tr = w ? w[2] : s === 'go' ? sp * 1.05 : 0; S.h.to = H + (this.go_ ? .27 : .33); S.lid.to = this.go_ ? .5 : .72; S.pitch.to = this.go_ ? .1 : 0; if (w) sp *= w[1];
      } else { this.sp = 0; S.pitch.to = 0; S.sx.to = Math.sin(t * .7) * .02; if ((this.fid = (this.fid ?? 1) - dt) < 0) { this.fid = .7 + this.R() * 1.8; const l = L[this.R() * L.length | 0]; if (l.sw >= 1 && l.out >= 1) { this.out(l.home.x * (.94 + this.R() * .16), 0, l.home.z * (.94 + this.R() * .16), h0); this.put(l, h0.x, h0.z, .12, .06); } } }
      this.travel(dt, vx, sp, tr, s === 'walk'); this.gait(dt, Math.hypot(this.v.x, this.v.z) + Math.abs(tr), s === 'stand'); this.keySpin += ((this.go_ ? 9 : 1.6) - this.keySpin) * (1 - Math.exp(-4 * dt)); lights = this.go_ ? 0 : .3;
      if (s === 'hit') { if (at(.16)) for (const l of L) { this.out(l.home.x * 1.1, 0, l.home.z * 1.1 - .12, h0); this.put(l, h0.x, h0.z, .1 + (l.i % 4) * .03, .07); } lights = k < .5 && Math.sin(k * 70) > 0 ? 1 : 0; if (k > .75) this.setState('stand'); } else { S.sz.to = 0; }
    }
    if (s === 'attack') { // crouch, the lid is cranked open tooth by tooth, everything stops ... SNAP. Then it hops back
      if (k < .95) { const c = Math.floor(ramp(.12, .8, k) * 5) / 5; S.lid.k = 420; S.lid.c = 14; S.lid.to = .5 + c * .85; S.h.to = H + lerp(.3, .1, smooth(0, .6, k)); S.pitch.to = -.3 * smooth(.1, .8, k); S.sz.to = -.2 * smooth(.05, .8, k); S.rise.to = .14; this.keySpin = -7; lights = ramp(.12, .85, k); shake = .006 + .012 * ramp(.3, .85, k); this.gaze.tx = this.gaze.ty = 0; this.gaze.n = .5; } else lights = k < 1.32 ? 1 : 0;
      if (k >= .95 && k < 1.12) { this.keySpin = 0; }
      if (at(1.12)) { S.pitch.to = .3; S.pitch.v = 3; S.sz.to = 0; S.sz.v = 2; S.h.to = H + .30; S.h.v = 2.8; for (const l of L) { this.out(l.home.x, 0, l.home.z + .8, h0); this.put(l, h0.x, h0.z, .2 + (Math.cos(l.a) < 0 ? .05 : 0), .24); } }
      if (k > 1.12 && k < 1.32) this.travel(dt, 0, .8 / .2, 0); else this.v.set(0, 0, 0); this.hot = k > 1.18 && k < 1.38; if (at(1.27)) S.rise.to = -.1; if (at(1.3)) { S.lid.k = 700; S.lid.to = 0; S.lid.v = -22; S.h.to = H + .18; S.h.v = -2; S.pitch.v = 4; S.bow.v += 16; S.tag.v -= 12; this.keySpin = 30; }
      if (at(1.72)) { S.lid.k = 170; S.lid.c = 8; S.lid.to = .22; S.pitch.to = 0; S.h.to = H + .24; S.roll.v += 3; } if (at(2.05)) { S.h.v = 2.4; S.h.to = H + .32; S.pitch.v = -3; for (const l of L) { this.out(l.home.x, 0, l.home.z - .8, h0); this.put(l, h0.x, h0.z, .24 + (Math.cos(l.a) > 0 ? .05 : 0), .2); } } if (k > 2.05 && k < 2.3) this.travel(dt, 0, -.8 / .25, 0); if (k > 2.7) this.setState('stand');
    }
    for (const l of L) if (l.sw < 1) { l.sw = Math.min(1, l.sw + dt / l.dur); const e = l.sw < .5 ? 2 * l.sw * l.sw : 1 - 2 * (1 - l.sw) ** 2; l.p.lerpVectors(l.from, l.to, e); l.p.y = Math.sin(Math.PI * l.sw ** .8) * l.lift; if (l.sw >= 1) { l.p.y = 0; S.h.v -= .12; S.roll.v -= l.side * .22; S.tagx.v += l.side * .6; } }
    if (s !== 'asleep') this.look(dt, s === 'wake' ? 0 : 1); if (s === 'wake') this.gaze.n = 9;
    this.glow.forEach((g, i) => { const N = this.glow.length, on = this.lamps && s !== 'attack' ? this.lamps(s, t, i, N) : s === 'attack' ? lights * N > ((i * 5) % N) : lights >= 1 ? 1 : lights > 0 && Math.sin(t * 2.2 + i * 2.4) > .55; this.glow[i] += (+on - g) * (1 - Math.exp(-(on ? 40 : 14) * dt)); });
    this.pose(dt, t, shake);
  }
  pose(dt, t, shake) {
    const H = this.H, S = this.S, p = this.p; for (const k in S) S[k].step(dt); if (S.lid.x < 0) { S.lid.x = 0; if (S.lid.v < 0) S.lid.v *= -.28; } if (S.h.x < H - .06) { S.h.x = H - .06; S.h.v = Math.abs(S.h.v) * .2; } this.keyA += this.keySpin * dt;
    S.tag.v += (S.pitch.v * -.25 - S.h.v * .5) * dt * 6; S.bow.v += S.h.v * dt * 8 + S.lid.v * dt * 1.4;
    const b = p.body, rt = this.state === 'asleep' ? 0 : 1; this.out(S.sx.x + shake * Math.sin(t * 91), S.h.x + shake * .5 * Math.sin(t * 113), S.sz.x, b.position); b.rotation.set(S.pitch.x, this.yaw + shake * Math.sin(t * 77), S.roll.x, 'YXZ');
    p.lid.rotation.set(-S.lid.x, 0, S.skew.x + shake * 2 * Math.sin(t * 99), 'YXZ'); p.lid.position.y = H - .03 + Math.min(.02, S.lid.x * .1); const bw = S.bow.x; p.bow.rotation.set(S.lid.x * .15, .35, 0); p.loopL.rotation.z = -bw * .5 - S.roll.x * .6; p.loopR.rotation.z = bw * .5 - S.roll.x * .6; p.loopL.rotation.y = p.loopR.rotation.y = S.bowx.x; p.tailL.rotation.set(Math.min(0, -Math.abs(bw) * .7), 0, Math.min(0, -Math.abs(bw) * .3)); p.tailR.rotation.set(Math.min(0, -Math.abs(bw) * .6), 0, 0);
    p.tag.rotation.set(-S.pitch.x + S.tag.x * .5 - .04, 0, -S.roll.x + S.tagx.x * .4 + .06, 'YXZ'); if (p.tag.rotation.x > .02) p.tag.rotation.x = .02;
    const g = this.gaze; this.eyes.forEach(([x, z, r], i) => { const e = p['eye' + i], c = S.cross.x * (i ? 1 : -1), y = H - .04 + S.rise.x + this.eyeUp[i] + Math.sin(t * 2 + i * 2) * .006 * rt; e.position.set(x, y, z); e.rotation.set(g.y - S.pitch.x * .6 + c * .5, g.x + (i ? -.06 : .06) + c, 0, 'YXZ'); p['stalk' + i].position.set(x, y, z); });
    const kx = clamp(S.key.x, 0, 1.2); p.key.position.z = -this.dp / 2 - .02 + (1 - kx) * .3; p.key.scale.setScalar(kx < .3 ? .001 : 1); p.key.rotation.set(0, Math.PI, this.keyA, 'YXZ');
    this.lit.forEach((n, i) => p[n].scale.setScalar(Math.max(.001, this.glow[i]))); b.updateMatrix(); b.matrixWorld.copy(b.matrix);
    for (const l of this.legs) { const u = p['leg' + l.i + 'u'], w = p['leg' + l.i + 'l'], f = p['leg' + l.i + 'f']; if (!l.out) { u.scale.setScalar(.001); w.scale.setScalar(.001); f.scale.setScalar(.001); u.position.copy(b.position); w.position.copy(b.position); f.position.copy(b.position); continue; }
      const kk = l.out >= 1 ? 1 : lerp(.45, 1, l.out); hp.copy(l.hip).applyMatrix4(b.matrix); dr.set(l.p.x - hp.x, 0, l.p.z - hp.z); if (dr.lengthSq() < 1e-4) this.out(l.hip.x, 0, l.hip.z, dr).sub(this.pos); dr.normalize(); const air = l.sw < 1 ? Math.sin(Math.PI * l.sw) : 0; an.set(l.p.x - dr.x * .03, l.p.y + .055, l.p.z - dr.z * .03); bd.copy(dr).multiplyScalar(.45).setY(1).normalize(); this.foot(l, u, w, f, air, kk); }
    this.ball();
  }
  // hp = hip, dr = which way the leg goes, an = ankle, bd = where the knee points
  foot(l, u, w, f, air, kk) { limb(u, w, hp, an, LA, LB, bd, kk); f.position.copy(l.p).addScaledVector(dr, -.01); f.rotation.set(air * .75, Math.atan2(dr.x, dr.z) + l.tw, 0, 'YXZ'); f.scale.setScalar(kk); }
  ball() { this.A.ball.center.set(this.pos.x, .6, this.pos.z); this.A.ball.radius = this.bits ? 4 : 1.8; }
  crash() { const n = ['lid', 'lowrow', 'front', 'back', 'left', 'right', 'floor', 'key', 'tag', 'tailL', 'tailR', 'bow', ...this.more]; this.eyes.forEach((e, i) => n.push('eye' + i, 'stalk' + i)); for (const l of this.legs) for (const k of 'ulf') n.push('leg' + l.i + k); const rd = {}; this.eyes.forEach((e, i) => rd['eye' + i] = e[2]); this.lit.forEach(x => this.p[x].scale.setScalar(.001)); this.S.lid.v = 0; this.apart(n, .5, .8, rd); }
  enterBits(b) { for (const x of b) { if (/^leg.[ul]/.test(x.n)) { x.v.y += .4; } if (/^leg.f/.test(x.n)) x.v.multiplyScalar(1.4); if (x.n === 'lid') { x.v.set(-.3, 3.6, -.5); x.w.set(-5, 1, 2); } if (x.n === 'floor') { x.v.set(0, 0, 0); x.w.set(0, 0, 0); } if (/^eye/.test(x.n)) { x.v.set((x.n === 'eye0' ? -.35 : .5), 1.6, x.n === 'eye0' ? 1.1 : .75); } if (/front|back|left|right/.test(x.n)) { x.v.multiplyScalar(.7); x.v.y = .7; } if (x.n === 'key') { x.v.y = 2.6; x.w.set(2, 3, 14); } } this.seen = 0; }
  // an eye rolls, stops, and then slowly turns until it has found you
  after0(dt) { for (const b of this.bits) if (b.r && b.still > .3) { b.still = Math.min(b.still, .45); b.v.set(0, 0, 0); b.w.set(0, 0, 0); v.copy(this.aim || v.set(b.c.x * .4, 1.3, 4)).sub(b.c).normalize(); q.setFromUnitVectors(Z, v); b.g.quaternion.slerp(q, 1 - Math.exp(-(b.n === 'eye0' ? 3.2 : 1.6) * dt)); } }
}
export const h0 = new T.Vector3(), hp = new T.Vector3(), dr = new T.Vector3(), an = new T.Vector3(), bd = new T.Vector3(), v = new T.Vector3(), Z = new T.Vector3(0, 0, 1), q = new T.Quaternion();
export const present = base => (P, opt = {}) => new Present({ ...base, ...opt }).build(P);
