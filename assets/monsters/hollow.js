// The snowman that isn't one. Until he opens he IS the one from the street: his own builder is run here (pieces/corner/things.js) and every stroke of it sorted on to a part, his belly cut into six panels.
// Inside: a washing mangle (his mouth), carpet beaters, a folding clothes-horse, umbrella ribs, and a head on the screw of a piano stool. The face never changes.
// The whole change is one function of time, turned(0..TIME): it runs forwards, backwards and can be stopped anywhere.
import * as T from 'three';
import { Build, INK, rnd } from '../../pieces/corner/build.js';
import { snowman as street } from '../../pieces/corner/things.js';
import { mesh, ball, cyl, tube } from './shapes.js';
import { Beast, clamp, lerp, smooth, ramp, limb, along } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
// clicks: how often the screw catches on the way round. turn: from, to. bell, crack: one moment. open: the panels go up. fold: the lower halves tuck in under them. arms: the beaters come out
export const SCREW = { time: 6.2, clicks: 8, turn: [.45, 3.35], rise: .62, bell: 3.95, crack: 4.3, open: [4.55, 5.65], fold: [5.2, 6.05], arms: [5.05, 5.95] };
const SKIN = new T.Matrix4().compose(V(), new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -.02), V(1.04, .88, 1.04)), EGG = [1.27, 1.4, 1.2], EY = 1.32, N = 6, MID = .3, CUT = 1.02;
const WOOD = 0x9a7446, PALE = 0xb8925a, CANE = 0xc79d58, STEEL = 0x87908a, BRASS = 0xb98a35, RED = 0xa94331, SNOW = 0xcdbf9d;
// closed and open: height of the mangle's foot, of the hub the panels hang on, of the ribs' angle, of the lower halves
const LOW = { m: .42, s: .78, hub: 2.06, leg: 1.42, ls: .66 }, HIGH = { m: 1.6, s: 1, hub: 3.42, leg: .64, ls: 1, neck: .3, rib: .98, tuck: 1.12 };
// what he does in a fight, all in seconds. beat: he beats himself clean (the warning), draws back, strikes, is done. pull: the wheel turns from .. to. fold: shut in so long, then hops (when, how long each, how many, how high), a rest, and open again. last: the end, backwards and slow
export const MOVES = { beat: { clean: .95, back: 1.4, hot: [1.55, 1.72], end: 2.6 }, pull: { on: .55, off: 3.1, end: 3.5 }, jam: 2.8, chew: 1.75, fold: { shut: .9, hop: [1.25, .92, 3], high: .95, rest: .6, open: 1.0 }, last: { shut: 1.5, wait: .35, down: 2.6, bell: .5 } };
const LEG = 2.04, UP = .62, BEAT = 1.62, ST = .86;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ragged = (a, y) => .07 * Math.sin(y * 7.3 + a * 2) + .05 * Math.sin(y * 17 + a * 5);
// which panel a point of the belly belongs to: [0..5, upper?]
const panel = (x, y, z) => { const a = Math.atan2(x / EGG[0], z / EGG[2]) - MID, k = Math.round((a + ragged(Math.round(a / TAU * N), y)) / TAU * N); return [(k % N + N) % N, y > CUT + .09 * Math.sin(a * 9) + .05 * Math.sin(a * 21)]; };
const az = i => MID + i / N * TAU;

class Hollow extends Beast {
  states = ['wake', 'stand', 'walk', 'go', 'attack', 'hit', 'jam', 'chew', 'fold', 'dead', 'asleep'];
  build(P) {
    const far = this.o.far, R = rnd(5), body = P.part('body'), D = { x: .3, y: 2.3 };
    P.part('hub', { parent: 'body', at: [0, LOW.hub, 0], mat: 'wood', hp: 30 });
    this.hinge = []; for (let i = 0; i < N; i++) { const s = Math.sin(az(i)), c = Math.cos(az(i)), h = V(s * D.x, D.y, c * D.x).applyMatrix4(SKIN), q = Math.sqrt(1 - ((CUT - EY) / EGG[1]) ** 2), e = V(s * q * EGG[0], CUT, c * q * EGG[2]).applyMatrix4(SKIN); this.hinge.push({ h, e, ax: V(c, 0, -s) }); P.part('u' + i, { parent: 'hub', at: [h.x, h.y - LOW.hub, h.z], mat: 'snow', hp: 16 }); P.part('us' + i, { parent: 'u' + i, at: [0, 0, 0], mat: 'snow', hp: 16 }); P.part('d' + i, { parent: 'u' + i, at: [e.x - h.x, e.y - h.y, e.z - h.z], mat: 'snow', hp: 16 }); }
    const neck = V(-.08, 2.14, .02).applyMatrix4(SKIN); this.neck = neck; P.part('head', { parent: 'hub', at: [neck.x, neck.y - LOW.hub, neck.z], mat: 'snow', hp: 40 }); P.part('mask', { parent: 'head', at: [0, 0, 0], mat: 'snow', hp: 20 }); P.part('scarf', { parent: 'hub', mat: 'cloth', hp: 6 }); this.pup = [];
    const org = { body: V(), hub: V(0, LOW.hub), scarf: V(0, LOW.hub), mask: neck }; this.hinge.forEach((q, i) => { org['us' + i] = q.h; org['d' + i] = q.e; });
    // his own builder, every piece of it sent to the part it belongs to
    const self = this, box = new T.Box3(), mid = V(), m0 = new T.Matrix4(); let first = true;
    const into = (n, m, f) => { const B = P.part(n), o = org[n]; if (n === 'mask' && !this.skull) this.skull = box.clone().applyMatrix4(m0.makeTranslation(-o.x, -o.y, -o.z).clone().multiply(SKIN).multiply(m)); B.st.push(B.m); B.m = m0.makeTranslation(-o.x, -o.y, -o.z).clone().multiply(SKIN).multiply(m); f(B); B.m = B.st.pop(); };
    const where = (p, red) => { if (red && p.y < 2.36 && p.y > 1 && p.z > .5 && Math.abs(p.x - .26) < .5) return 'us0'; if (red && p.y < 2.6) return 'scarf'; if (p.y > 2.5) return 'mask'; if (Math.abs(p.x - .25) < .3 && p.y > 1.05 && p.z > .5 && red === null) return 'us0'; const [i, up] = panel(p.x, p.y, p.z); return (up ? 'us' : 'd') + i; };
    class Sort extends Build {
      add(g, o = {}) {
        if (first) { first = false; self.belly(P, g, o, far); super.add(g, { ...o, ink: 0 }); return this; }
        const off = Math.sin((this.st.length + this.solid.p.length * .01) * 127.1 + 311.7 + 149.4) * 43758.5453, q = { ...o, off: o.off ?? off - Math.floor(off), ...(far ? { hull: 0 } : 0) }; g.computeBoundingBox(); box.copy(g.boundingBox).getCenter(mid).applyMatrix4(this.m);
        // the pupils move by themselves
        if (o.c === 0x10120d) { const n = 'pu' + self.pup.length, a = mid.clone().applyMatrix4(SKIN).sub(neck); P.part(n, { parent: 'mask', at: a.toArray() }); org[n] = a.clone().add(neck); self.pup.push({ n, a, s: V(1, 0, 0).transformDirection(this.m).multiplyScalar(.045), u: V(0, 1, 0).transformDirection(this.m).multiplyScalar(.03) }); into(n, this.m, B => B.add(g, q)); }
        else into(where(mid, o.c === RED), this.m, B => B.add(g, q));
        const hold = this.seg; this.seg = () => this; super.add(g, { ...o, ink: 0 }); this.seg = hold; return this;
      }
      seg(a, b, ...r) { mid.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2).applyMatrix4(this.m); into(where(mid, null), this.m, B => B.seg(a, b, ...r)); return this; }
    }
    street(new Sort());
    this.inside(P, far, R);
    P.round(0, 0, 1.25, 0, 3.2, 'body'); P.spot('weak', [1, 2.1, 0], [0, Math.PI / 2, 0], 'crank'); P.spot('mouth', [0, 2.2, .6], [0, 0, 0], 'mangle'); this.eyeY = 4.3;
    for (const [k, a, b, x] of [['tilt', 60, 5, 0], ['nod', 60, 5, 0], ['jolt', 150, 9, 0], ['wob', 70, 3.4, 0], ['sq', 260, 9, 0], ['out', 90, 9, 0]]) this.spring(k, a, b, x); for (const s of 'LR') for (const c of 'xyz') this.spring('h' + s + c, 60, 8, 0);
    this.ch = 0; this.face = 0; this.roll = 0; this.feed = 0; this.crumbs = []; for (let i = 0; i < (far ? 0 : 20); i++) { ball(P.part('fl' + i, { mat: 'snow' }), 0, 0, 0, .1, .07, .09, { c: 0xd8cfb2, snow: 1, hull: 0 }, 5, 3); this.crumbs.push({ t: -1, d: 0, s: 1, p: V(), v: V() }); }
    const me = this, acts = { change: { time: SCREW.time, move(k) { if (me.on) { me.ch = k * SCREW.time; me.fix = true; } } }, ...this.acts() }; delete acts.wake;
    return { acts, step: (dt, t, p) => this.tick(dt, t, p), ready: A => { this.ready(A); A.root.scale.setScalar(this.o.size || 1); A.frame(new T.Box3(V(-2.1, 0, -1.8), V(2.1, 5.1, 1.8))); } };
  }
  // his real belly, cut up: outside as it was, behind it a hand's breadth of packed snow and the rib that carries it
  belly(P, geo, o, far) {
    const g = geo.toNonIndexed(), A = g.attributes, out = new Map(), key = v => `${Math.round(v[0] * 400)},${Math.round(v[1] * 400)},${Math.round(v[2] * 400)}`, get = i => [0, 1, 2].map(k => A.position.array[i * 3 + k]).concat([0, 1, 2].map(k => A.normal.array[i * 3 + k]), [A.uv.array[i * 2], A.uv.array[i * 2 + 1]]), half = (a, b) => a.map((x, i) => (x + b[i]) / 2);
    const put = t => { const c = [0, 1, 2].map(k => (t[0][k] + t[1][k] + t[2][k]) / 3), [i, up] = panel(...c), n = (up ? 'u' : 'd') + i; if (!out.has(n)) out.set(n, []); out.get(n).push(t); };
    for (let i = 0; i < A.position.count; i += 3) { const [a, b, c] = [get(i), get(i + 1), get(i + 2)]; if (far) { put([a, b, c]); continue; } const p = half(a, b), q = half(b, c), r = half(c, a); for (const t of [[a, p, r], [p, b, q], [r, q, c], [p, q, r]]) if (key(t[0]) !== key(t[1]) && key(t[1]) !== key(t[2]) && key(t[0]) !== key(t[2])) put(t); }
    for (const [n, tr] of out) {
      const B = P.part(n[0] === 'u' ? 'us' + n[1] : n), i = +n[1], c0 = n[0] === 'u' ? this.hinge[i].h : this.hinge[i].e, geom = (L, C) => { const q = new T.BufferGeometry(); for (const [k, a, s] of [['position', 0, 3], ['normal', 3, 3], ['uv', 6, 2]]) q.setAttribute(k, new T.BufferAttribute(new Float32Array(L.flatMap(v => v.slice(a, a + s))), s)); return q; };
      B.st.push(B.m); B.m = new T.Matrix4().makeTranslation(-c0.x, -c0.y, -c0.z).multiply(SKIN); B.add(geom(tr.flat()), { ...o, off: .37, ink: 0, hull: far ? 0 : 1 });
      const E = new Map(); for (const t of tr) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], x = key(a), y = key(b), id = x < y ? x + '|' + y : y + '|' + x; E.has(id) ? E.set(id, null) : E.set(id, [a, b]); }
      const deep = (v, k = .87) => { const f = k + .025 * Math.sin(v[0] * 13 + v[1] * 9) + .02 * Math.sin(v[2] * 17 + v[1] * 5); return [v[0] * f, EY + (v[1] - EY) * f, v[2] * f]; }, wall = [], inn = [];
      for (const e of E.values()) if (e) { const [a, b] = e; wall.push(...b.slice(0, 3), ...a.slice(0, 3), ...deep(a), ...b.slice(0, 3), ...deep(a), ...deep(b)); }
      if (!far) for (const t of tr) for (const v of [t[0], t[2], t[1]]) inn.push(...deep(v)); if (inn.length) B.add(mesh(inn), { c: 0xb3aa8e, snow: 1, gloss: .3, ink: 0 }); B.add(mesh(wall), { c: 0xd8cfb2, snow: 1, ink: 0 }); B.m = B.st.pop();
      // the rib: steel, from the hinge to the edge and a little beyond, where it was hidden in the snow
      if (n[0] === 'u') { const s = Math.sin(az(i)), c = Math.cos(az(i)), p = []; for (let k = 0; k <= 5; k++) { const y = lerp(2.3, CUT - .02, k / 5), q = Math.sqrt(Math.max(0, 1 - ((y - EY) / EGG[1]) ** 2)) * (k ? .84 : .6); p.push(V(s * q * EGG[0], y, c * q * EGG[2]).applyMatrix4(SKIN).sub(c0).toArray()); } p[0] = [0, 0, 0]; const Q = P.part(n); tube(Q, p, .026, { c: STEEL, t: 'metal', gloss: 1, hull: far ? 0 : 1 }, 5); ball(Q, ...p[5], .05, .05, .05, { c: BRASS, t: 'metal', gloss: 1 }, 7, 5); }
    }
    this.cracks = 1;
  }
  inside(P, far, R) {
    const steel = { c: 0x9aa39a, t: 'metal', gloss: 1, e: .1 }, brass = { c: 0xc79a3e, t: 'metal', gloss: 1, e: .15 }, wood = { c: 0xab8350, t: 'wood', ink: .013, e: .16 }, pale = { c: 0xc9a068, t: 'wood', ink: .012, e: .16 };
    // the hub: the seat of the piano stool, with the nut the screw runs in
    const H = P.part('hub'); cyl(H, 0, .02, 0, .5, .46, .1, { ...wood, hull: 1 }, 14); cyl(H, 0, .11, 0, .16, .13, .1, brass, 10); if (!far) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .2; ball(H, Math.sin(a) * .36, .075, Math.cos(a) * .36, .03, .02, .03, { ...brass, hull: 0 }, 5, 3); }
    // under the snow of his head: coal, two embers, wire; and a string of lights wound round what holds him
    { const K = P.part('head'), c = this.skull.getCenter(V()), h = this.skull.getSize(V()).multiplyScalar(.5), at = (a, v, k) => [c.x + Math.sin(a) * Math.sin(v) * h.x * k, c.y + Math.cos(v) * h.y * k, c.z + Math.cos(a) * Math.sin(v) * h.z * k]; ball(K, c.x, c.y, c.z, h.x * .78, h.y * .78, h.z * .78, { c: 0x23241f, t: 'cloth', gloss: .7, ink: 0, hull: 1 }, 11, 7); for (const [a, r] of [[-.36, .09], [.38, .075]]) { const p = at(a, 1.4, .76); ball(K, ...p, r, r * .9, .05, { c: 0xffa53a, e: 1, ink: 0, hull: 0 }, 7, 4); } if (!far) for (let i = 0; i < 4; i++) tube(K, Array.from({ length: 8 }, (_, j) => at(i * 1.57 + .8, .25 + j / 7 * 2.6, .92)), () => .032, { c: 0x9c9682, t: 'metal', gloss: 1, hull: 0, ink: 0 }, 3);
      if (!far) { const L = P.part('lit', { parent: 'hub', at: [0, 0, 0], mat: 'glass', hp: 3 }), w = Array.from({ length: 29 }, (_, i) => { const f = i / 28, a = f * TAU * 2.6, r = lerp(.5, .16, f); return [Math.sin(a) * r, .05 - f * .75, Math.cos(a) * r]; }); L.path(w, .02, 0x3d5a44, 0); for (let i = 0; i < 9; i++) { const p = w[1 + i * 3], g = new T.OctahedronGeometry(.055, 0); g.scale(1, 1.35, 1); g.translate(p[0] * 1.08, p[1] - .05, p[2] * 1.08); L.add(g, { c: [0xffb43c, 0xe8452f, 0x58b07a, 0xffe0a0][i % 4], e: 1, ink: 0, hull: 1 }); } } }
    // the screw hangs from the head and goes down through the nut
    const s = P.part('screw', { parent: 'head', mat: 'metal', hp: 30 }), L = 1.75; cyl(s, 0, -L / 2 + .12, 0, .075, .075, L, { ...brass, ink: 0 }, 9); if (!far) { const p = []; for (let i = 0; i <= 130; i++) { const a = i / 130 * TAU * 13; p.push([Math.sin(a) * .082, .1 - i / 130 * (L - .04), Math.cos(a) * .082]); } tube(s, p, .02, { c: 0xe0b558, t: 'metal', gloss: 1, hull: 0 }, 3); s.path(p.filter((_, i) => i % 2 === 0).map(q => [q[0] * 1.12, q[1] - .032, q[2] * 1.12]), .012, INK, 0); } cyl(s, 0, .06, 0, .3, .24, .07, { ...wood, hull: 1 }, 10);
    // between mangle and hub
    const post = P.part('post', { parent: 'body', at: [0, 1.3, 0], mat: 'metal' }); cyl(post, 0, .5, 0, .1, .1, 1, { ...steel, c: 0x5f6a62 }, 9); const run = P.part('slide', { parent: 'body', at: [0, 1.6, 0], mat: 'metal' }); cyl(run, 0, 0, 0, .17, .17, .14, brass, 10); for (let i = 0; i < N; i++) { const q = P.part('st' + i, { parent: 'body', at: [0, 1.6, 0], mat: 'metal', hp: 5 }); q.box(-.018, .018, 0, ST, -.012, .012, { ...steel, ink: .008 }); }
    // the mangle: two cheeks, two rollers, the screw that presses them, the wheel
    const M = P.part('mangle', { parent: 'body', at: [0, LOW.m, 0], mat: 'wood', hp: 60 }); for (const q of [-1, 1]) { M.push(q * .66, 0, 0); M.prism([[-.3, 0], [.3, 0], [.3, .1], [.2, .2], [.2, .86], [.27, 1.0], [.2, 1.12], [-.2, 1.12], [-.27, 1.0], [-.2, .86], [-.2, .2], [-.3, .1]], -.06, .06, { ...wood, bev: .015, shape: g => g.rotateY(-Math.PI / 2) }); M.pop(); for (const y of [.34, .74]) cyl(M, q * .745, y, 0, .075, .075, .06, { ...brass }, 9, 'x'); }
    M.box(-.6, .6, .98, 1.1, -.17, .17, { ...wood, c: 0x80592f }); M.box(-.62, .62, .02, .13, -.26, .26, { ...wood, c: 0x80592f }); M.prism([[-.3, -.045], [.3, -.045], [.34, 0], [.3, .045], [-.3, .045], [-.34, 0]].map(([a, b]) => [a, b + 1.04]), .17, .185, { ...brass, ink: .009 }); if (!far) { for (const q of [-1, 1]) { const p = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU * 4; p.push([q * .44 + Math.sin(a) * .06, .84 + i / 26 * .14, Math.cos(a) * .06]); } tube(M, p, .014, { ...steel, hull: 0 }, 3); } M.path([[-.5, .1, .262], [-.2, .06, .264], [.3, .09, .262]], .01); M.prism([[-.62, -.02], [.62, -.02], [.62, .03], [-.62, .03]].map(([a, b]) => [a, b + .16]), .2, .36, { ...pale }); }
    for (const [n, y] of [['r0', .34], ['r1', .74]]) { const B = P.part(n, { parent: 'mangle', at: [0, y, 0], mat: 'wood', hp: 30 }); cyl(B, 0, 0, 0, .185, .185, 1.14, { c: 0xefe4c4, t: 'paint', e: .4, gloss: 1, ink: .012 }, far ? 8 : 14, 'x'); if (!far) for (let i = 0; i < 5; i++) { const a = i * 1.31, x = -.45 + R() * .3; B.seg([x, Math.cos(a) * .188, Math.sin(a) * .188], [x + .35 + R() * .3, Math.cos(a) * .188, Math.sin(a) * .188], .011); } for (const q of [-1, 1]) cyl(B, q * .53, 0, 0, .192, .192, .05, { c: 0xc04a34, t: 'paint', ink: 0, e: .25 }, far ? 8 : 14, 'x'); }
    // what went through last is still in it, and hangs out like a tongue
    const t = P.part('tongue', { parent: 'mangle', at: [.08, .54, .12], mat: 'cloth', hp: 3 }); { const w = .2, y = [0, -.04, -.2, -.42, -.62], z = [0, .1, .17, .185, .2]; for (let i = 0; i < 4; i++) { t.quad([-w, y[i + 1], z[i + 1]], [w, y[i + 1], z[i + 1]], [w, y[i], z[i]], [-w, y[i], z[i]], { c: i % 2 ? 0xe6dcb8 : 0xc04a34, t: 'cloth', e: .3, ink: .011 }); t.quad([w, y[i + 1], z[i + 1] - .012], [-w, y[i + 1], z[i + 1] - .012], [-w, y[i], z[i] - .012], [w, y[i], z[i] - .012], { c: 0x7d3226, t: 'cloth', ink: 0 }); } }
    const K = P.part('crank', { parent: 'mangle', at: [.8, .74, 0], mat: 'metal', hp: 20 }); { const g = new T.TorusGeometry(.3, .034, 5, far ? 9 : 18); g.rotateY(Math.PI / 2); K.add(g, { c: RED, t: 'metal', gloss: 1, hull: 1, ink: 0 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .3; tube(K, [[0, 0, 0], [0, Math.cos(a) * .15, Math.sin(a) * .15], [0, Math.cos(a) * .29, Math.sin(a) * .29]], .024, { c: RED, t: 'metal', hull: 1 }, 4); } cyl(K, 0, 0, 0, .07, .07, .1, brass, 8, 'x'); cyl(K, .1, .29, .09, .035, .045, .22, { ...pale, hull: 1 }, 8, 'x'); }
    // the clothes-horse: two frames that cross at a pin, still with washing on it
    for (const [n, w, d] of [['fa', .42, 1], ['fb', .35, -1]]) { const B = P.part(n, { parent: 'body', at: [0, .2, 0], mat: 'wood', hp: 30 }), h = LEG / 2; for (const z of [-w, w]) B.box(-.045, .045, -h, h, z - .028, z + .028, { ...pale, c: n === 'fa' ? PALE : 0xa27c48 }); for (const y of [-.72, -.3, .42, .86]) cyl(B, 0, y, 0, .028, .028, w * 2, { ...pale, c: CANE, ink: 0 }, 6, 'z'); for (const z of [-w, w]) { cyl(B, 0, 0, z, .055, .055, .08, { ...brass, hull: 0 }, 7, 'z'); B.box(-.06, .06, -h - .02, -h + .06, z - .045, z + .045, { c: 0x3b3a30, ink: .009 }); } }
    for (const [n, x, c, l] of [['sockA', -.2, 0x5d7a6a, .42], ['sockB', .16, 0xb04432, .34]]) { const B = P.part(n, { parent: 'body', at: [x, .5, .45], mat: 'cloth', hp: 2 }); B.prism([[-.07, 0], [-.07, -l], [-.05, -l - .09], [.15, -l - .1], [.18, -l - .02], [.07, -l + .04], [.07, 0]].reverse(), -.012, .012, { c, t: 'cloth', ink: .012 }); B.box(-.078, .078, -.07, 0, -.016, .016, { c: 0xd8cdaa, t: 'cloth', ink: .009 }); B.box(-.015, .015, -.05, .09, -.03, .03, { ...pale, ink: .008 }); }
    // the arms: an umbrella's joint, then a carpet beater of wound cane
    for (const [q, s2] of [['L', -1], ['R', 1]]) { const U = P.part('a' + q, { parent: 'body', at: [s2 * .5, 1.1, -.1], mat: 'metal', hp: 20 }), F = P.part('b' + q, { parent: 'body', at: [s2 * .5, 1.1, -.1], mat: 'wood', hp: 25 }); U.box(-.035, .035, 0, UP, -.022, .022, { ...steel, ink: .011 }); cyl(U, 0, UP, 0, .06, .06, .09, brass, 8, 'z'); cyl(U, 0, 0, 0, .075, .075, .1, brass, 8, 'z');
      const cane = { c: 0xd6ab62, t: 'wood', e: .2, hull: far ? 0 : 1 }, ring = (x, y, r, k = .042) => { const n = far ? 8 : 16, p = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; p.push([x + Math.sin(a) * r, y + Math.cos(a) * r, Math.sin(a * 2) * .02]); } tube(F, p, k, cane, far ? 3 : 5); }; tube(F, [[0, 0, 0], [0, .35, .01], [0, .8, 0]], .042, cane, 5); for (let i = 0; i < (far ? 0 : 5); i++) cyl(F, 0, .06 + i * .055, 0, .052, .052, .03, { c: 0x8a3a2a, t: 'cloth', ink: 0, hull: 0 }, 6); ring(-.17, 1.02, .2); ring(.17, 1.02, .2); ring(0, 1.32, .23); ring(0, 1.1, .1, .034); cyl(F, 0, .78, 0, .062, .062, .08, { c: 0x8a3a2a, t: 'cloth', hull: 1, ink: 0 }, 7); }
  }
  reset() { if (this.bits) this.together(); for (const n in this.S) this.S[n].set(0); this.ch = 0; this.fix = false; this.pos.set(0, 0, 0); this.yaw = 0; this.v.set(0, 0, 0); this.done = this.end = false; this.turning = 0; this.mode = 'beat'; this.ph = 0; this.high = 0; this.last = 0; this.crumbs?.forEach(q => { q.t = -1; }); }
  up() { this.ch = SCREW.time; this.fix = false; }
  // the closed part of a fold and the last bow both run the change backwards
  enter(s) { const S = this.S; this.turning = 0; this.high = 0; this.landed = 0; this.burst = false; this.from = this.ch; if (s === 'hit') { S.nod.v -= 2.2; S.wob.v += 5; S.jolt.v += 2; this.shake(.4, 3); } if (s === 'jam') { S.nod.v += 2; S.wob.v += 7; } if (s === 'fold' || s === 'dead') this.dir = this.dir || 1; if (s === 'stand' && this.ch < SCREW.time) this.up(); }
  get closed() { return this.ch < SCREW.crack; }
  get hop() { const F = MOVES.fold, k = (this.t - F.hop[0]) / F.hop[1]; return this.state !== 'fold' || k < 0 || k >= F.hop[2] ? null : [Math.floor(k), k % 1]; }
  acting(dt, t) {
    const s = this.state, S = this.S, M = MOVES, k = this.t; S.nod.to = 0; S.tilt.to = 0; S.sq.to = 0; S.out.to = 0; this.hot = false; const W = this.want;
    if (s === 'go' || s === 'walk') { const v = W ? Math.hypot(W[0], W[1]) : .7, p0 = this.ph; this.ph += dt * (1.1 + v * .55); const u = Math.sin(this.ph * Math.PI * 2), g = Math.abs(u); this.travel(dt, (W ? W[0] : 0) * g * 1.5, (W ? W[1] : v) * g * 1.5, W ? W[2] : 0, s === 'walk'); S.tilt.to = u * .13; S.nod.to = .06; this.high = g * .05; if (Math.floor(this.ph * 2) !== Math.floor(p0 * 2)) { S.wob.v += u > 0 ? -1 : 1; this.stepped = true; } }
    if (s === 'attack' && this.mode === 'beat') { const B = M.beat; if (k < B.clean && Math.floor(k / .3) !== Math.floor((k - dt) / .3)) { S.wob.v += 4; this.shake(.5, 3.2); this.whack = true; } S.nod.to = k < B.back ? -.13 : k < B.hot[1] + .35 ? .42 : 0; this.hot = k > B.hot[0] && k < B.hot[1]; if (this.after(B.hot[0], dt, k)) { S.nod.v += 5; this.slam = true; } if (k > B.end) this.setState('stand'); }
    if (s === 'attack' && this.mode === 'pull') { const B = M.pull, on = k > B.on && k < B.off; this.turning = on ? 11 * smooth(B.on, B.on + .5, k) : 0; S.nod.to = on ? .2 : 0; S.out.to = on ? 1 : 0; if (on) S.wob.v += Math.sin(t * 31) * 9 * dt; if (k > B.end) this.setState('stand'); }
    if (s === 'chew') { this.turning = k < .7 ? 9 : k < 1.35 ? -9 : 0; S.out.to = 1; S.nod.to = .12; if (k > M.chew) this.setState('stand'); }
    if (s === 'jam') { this.turning = Math.sin(k * 26) * 7 * (k < M.jam - .6 ? 1 : 0); S.wob.v += Math.sin(k * 37) * 26 * dt; S.out.to = .6; if (k > M.jam) this.setState('stand'); }
    if (s === 'hit' && k > .75) this.setState('stand');
    if (s === 'fold') { const F = M.fold, h = this.hop, over = F.hop[0] + F.hop[1] * F.hop[2] + F.rest; if (k < F.shut) this.ch = lerp(this.from, .001, smooth(0, F.shut, k)); else if (k < over) this.ch = .001; else { if (!this.burst) { this.burst = true; this.shake(1, 1.5); } const u = (k - over) / F.open; this.ch = lerp(SCREW.crack, SCREW.time, clamp(u) ** .7); if (u >= 1.1) this.setState('stand'); }
      if (h) { const [n, u] = h; if (u < .3) S.sq.to = .2; else if (u < .86) { const q = (u - .3) / .56; this.high = F.high * 4 * q * (1 - q); S.sq.to = -.14; } else { if (this.landed <= n) { this.landed = n + 1; S.sq.v += 3.2; this.land = true; this.shake(.35, .4); } } } }
    // the last bow: shut, a pause, the head goes down again click by click, one small bell, and he is the one everybody knows
    // with his snow gone there is nothing left to be a snowman with: he folds up and bursts
    if (s === 'dead' && this.bare > .4) { this.ch = lerp(this.from, SCREW.crack, smooth(0, .9, k)); S.wob.v += Math.sin(k * 41) * 40 * dt; this.turning = 14; if (k > 1.15) { this.done = this.ring = this.pop = true; } return; }
    if (s === 'dead') { const L = M.last; if (k < L.shut) { this.ch = Math.min(this.from, lerp(this.from, SCREW.crack - .01, smooth(.25, L.shut, k))); } else if (k < L.shut + L.wait) this.ch = Math.min(this.ch, SCREW.turn[1]); else this.ch = lerp(SCREW.turn[1], SCREW.turn[0], clamp((k - L.shut - L.wait) / L.down)); if (k > L.shut + L.wait + L.down) this.ch = 0; if (!this.done && k > L.shut + L.wait + L.down + L.bell) { this.done = true; this.ring = true; } }
  }
  // the hands, in his own axes: x out to the side, y up, z forwards
  hands(q, s, t) {
    const k = this.t, M = MOVES; if (this.state === 'attack' && this.mode === 'beat') { const B = M.beat; if (k < B.clean) { const u = (k + (s > 0 ? 0 : .15)) % .3 / .3; return [s * (1.25 + .3 * Math.sin(u * Math.PI)), 2.95 + .75 * Math.sin(u * Math.PI), 1.15]; } if (k < B.back + .12) return [s * .95, 4.1, -.2]; if (k < B.hot[1] + .45) return [s * .42, 1.25, 1.95]; }
    if (this.state === 'attack' && this.mode === 'pull') { const u = Math.sin(t * 7 + s); return [s * (1.35 + u * .25), 1.9 + u * .15, 1.35 + u * .3]; }
    if (this.state === 'jam' || this.state === 'hit') return [s * (1.7 + Math.sin(t * 21 + s) * .2), 2.7 + Math.sin(t * 17 + s * 2) * .35, .5]; if (this.state === 'go') { const u = Math.sin(this.ph * TAU); return [s * 1.55, 2.0 - s * u * .3, .95 + s * u * .35]; } return null;
  }
  // what the time says: how far round, how high, how open. turn goes on from where he was looking and ends where Santa is
  turned(t) {
    const S = SCREW, n = S.clicks, k = clamp((t - S.turn[0]) / (S.turn[1] - S.turn[0])) * n, i = Math.min(n, Math.floor(k)), r = i >= n ? n : i + smooth(0, .62, k - i), o = smooth(...S.open, t);
    return { round: r / n, rise: r / n * S.rise, crack: smooth(S.crack, S.crack + .12, t) * .045, open: o, fold: smooth(...S.fold, t), arms: smooth(...S.arms, t), snap: t - S.crack };
  }
  step(dt, t) {
    if (!this.on) return; this.t += dt; this.R0 = t; const s = this.state, p = this.p, S = this.S;
    if (this.bits) { this.fall(dt); this.crumb(dt); return; }
    if (s === 'wake' && !this.fix) { this.ch = Math.min(SCREW.time, this.t); if (this.t > SCREW.time + .35) this.setState('stand'); }
    if (!this.fix && s !== 'asleep' && s !== 'wake') this.acting(dt, t); const c = this.turned(this.ch), L = (a, b, k = c.open) => lerp(a, b, k);
    // where he looks: slowly after Santa while he is still a snowman, no further than over his shoulder
    let a = 0, drop = 0; if (this.aim) { const x = this.aim.x - this.pos.x, z = this.aim.z - this.pos.z; a = wrap(Math.atan2(x, z) - this.yaw); drop = Math.atan2(this.aim.y - (c.open * 1.9 + 2.4), Math.hypot(x, z)); } const lim = 1.5, want = this.side ?? clamp(a, -lim, lim); if (s === 'asleep' || c.round > 0) this.face += clamp((s === 'dead' ? 0 : want) - this.face, -1, 1) * (1 - Math.exp(-(s === 'asleep' ? 1.6 : 3) * dt)); else if (this.ch < .1 && s !== 'dead') this.face += (want - this.face) * (1 - Math.exp(-1.6 * dt)); if (!dt && !this.side) this.face = want * (this.aim ? 1 : 0);
    const dir = this.dir = this.ch > 0 ? this.dir || (this.face >= 0 ? 1 : -1) : 0;
    // clicks: each one jolts the head, and a little snow comes loose
    const click = Math.floor(clamp(c.round) * SCREW.clicks + .001); if (click !== this.last && (s === 'wake' || s === 'dead')) { S.jolt.v += .5; this.clicked = true; this.shake(.22, 2.2); } this.last = click; if (s === 'wake' && this.after(SCREW.crack, dt, this.t)) this.shake(1, 1.6); if (s === 'wake' && this.after(SCREW.open[0], dt, this.t)) this.shake(1, 2);
    for (const k in S) S[k].step(dt);
    const breathe = Math.sin(t * 1.3) * .012 * c.open, m = L(LOW.m, HIGH.m), ms = L(LOW.s, HIGH.s), hub = L(LOW.hub, HIGH.hub) + breathe;
    p.body.position.copy(this.pos); p.body.position.y = this.high; const sq = S.sq.x * (1 - c.open); p.body.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5); p.body.rotation.set(S.nod.x, this.yaw, S.tilt.x + .11 * (this.bare || 0), 'YXZ');
    p.hub.position.set(0, hub, 0); p.hub.rotation.set(S.wob.x * .3, 0, S.wob.x * .2);
    p.head.position.set(lerp(this.neck.x, 0, clamp(c.round * 4)), this.neck.y - LOW.hub + c.rise + HIGH.neck * c.open + S.jolt.x * .1, lerp(this.neck.z, 0, clamp(c.round * 4))); p.head.rotation.set(0, this.face + dir * c.round * TAU, S.wob.x * .5);
    this.pup.forEach(q => { const u = clamp(a - this.face, -1, 1), g = p[q.n]; g.position.copy(q.a).addScaledVector(q.s, this.done ? Math.max(-2.1, u * 2.1 - .35) : u).addScaledVector(q.u, clamp(drop * 1.5, -1, .25)); });
    // panels: a crack all round first, then up like an umbrella; the lower halves hang like a curtain and tuck in last
    this.hinge.forEach((q, i) => { const u = p['u' + i], d = p['d' + i], w = c.open * (HIGH.rib + (i % 2) * .05) + Math.sin(t * 1.7 + i * 1.9) * .012 * c.open + S.wob.x * .1 * (i % 2 ? 1 : -1), rx = q.ax; const out = c.crack * (1 - c.open); u.position.set(q.h.x + rx.z * -out, q.h.y - LOW.hub, q.h.z + rx.x * out); u.quaternion.setFromAxisAngle(rx, -w - out * .4); d.quaternion.setFromAxisAngle(rx, c.fold * HIGH.tuck + out * .8); });
    // mangle, legs, post, ribs
    p.mangle.position.set(0, m, S.out.x * .22); p.mangle.scale.setScalar(ms); const th = L(LOW.leg, HIGH.leg), ls = L(LOW.ls, HIGH.ls), hh = LEG / 2 * Math.cos(th) * ls; p.fa.position.set(0, hh + .02, 0); p.fb.position.copy(p.fa.position); p.fa.scale.setScalar(ls); p.fb.scale.setScalar(ls); p.fa.rotation.z = th; p.fb.rotation.z = -th;
    for (const [n, x, f, l] of [['sockA', -.2, .42, 1], ['sockB', .16, .42, 1]]) { const g = p[n]; g.position.set((n === 'sockA' ? -1 : 1) * Math.sin(th) * f * ls + x * .2, hh + .02 + Math.cos(th) * f * ls, (.35 + .1) * ls * (n === 'sockA' ? .75 : -.6)); g.rotation.set(0, n === 'sockA' ? .2 : 2.8, Math.sin(t * 2 + x * 9) * .07 + S.tilt.x); g.scale.setScalar(Math.max(.001, c.open)); }
    const top = m + 1.1 * ms; p.post.position.set(0, top, 0); p.post.scale.set(1, Math.max(.05, hub - top), 1); const sl = lerp(top + .08, hub - .42, c.open); p.slide.position.set(0, sl, 0);
    this.hinge.forEach((q, i) => { const g = p['st' + i], u = p['u' + i], si = Math.sin(az(i)), co = Math.cos(az(i)); v1.set(si * .15, sl, co * .15); v2.set(q.e.x - q.h.x, q.e.y - q.h.y, q.e.z - q.h.z).multiplyScalar(.5).add(v3.set(-si * .1, -.12, -co * .1)).applyQuaternion(u.quaternion).add(u.position).add(p.hub.position); v3.subVectors(v2, v1); const l = v3.length(); along(g, v1, v3.normalize(), v4.set(co, 0, -si)); g.scale.set(1, l / ST, 1); g.visible = true; if (c.open < .02) g.scale.setScalar(.001); });
    // rollers and wheel turn together
    this.roll += dt * (this.turning || 0); p.r0.rotation.x = -this.roll; p.r1.rotation.x = this.roll; p.crank.rotation.x = this.roll; p.tongue.rotation.x = Math.sin(t * 1.9) * .05 + S.nod.x - S.out.x * .5;
    this.arms(dt, t, c, m, ms); this.crumb(dt); if (this.pop) { this.pop = false; const n = ['mask', 'head', 'screw', 'hub', 'lit', 'post', 'slide', 'mangle', 'r0', 'r1', 'tongue', 'crank', 'fa', 'fb', 'sockA', 'sockB', 'aL', 'aR', 'bL', 'bR', 'scarf']; for (let i = 0; i < N; i++) n.push('us' + i, 'd' + i, 'u' + i, 'st' + i); for (const x of n) if (this.p[x] && this.p[x].scale.x < .01) this.p[x].scale.setScalar(1); this.apart(n, .7, .8, { r0: .18, r1: .18 }); } if (this.A?.ball) { this.A.ball.center.set(this.pos.x, 2.5, this.pos.z); this.A.ball.radius = 3.6; }
  }
  arms(dt, t, c, m, ms) {
    const p = this.p, S = this.S, k = c.arms; for (const [q, s] of [['L', -1], ['R', 1]]) { const w = this.hands(q, s, t) || [s * (1.62 + Math.sin(t * 1.1 + s) * .04), 2.0 + s * .16 + Math.sin(t * 1.3 + s * 2) * .07, .95]; ['x', 'y', 'z'].forEach((a, i) => { S['h' + q + a].to = w[i]; if (!dt || k <= 0) S['h' + q + a].set(w[i]); }); v1.set(s * .7 * ms, m + .98 * ms, .1); v2.set(S['h' + q + 'x'].x, S['h' + q + 'y'].x, S['h' + q + 'z'].x); v2.lerp(v3.set(s * .55, m + .2, -.3), 1 - k); const z = Math.max(.001, smooth(0, .25, k)); limb(p['a' + q], p['b' + q], v1, v2, UP, BEAT * .8, v4.set(s * .8, -.35, -.3), z); }
  }
  shake(f, up) { for (const q of this.crumbs) if (q.t < 0 && this.R() < f) { const a = this.R() * TAU; q.t = q.d = 0; q.s = (this.burst ? 1.1 : .5) + this.R() * .9; q.p.set(this.pos.x + Math.sin(a) * .8, up + (this.R() - .5) * .5, this.pos.z + Math.cos(a) * .8); q.v.set(Math.sin(a) * (.3 + this.R() * .6), .3 + this.R() * .6, Math.cos(a) * (.3 + this.R() * .6)); } }
  crumb(dt) { this.crumbs.forEach((q, i) => { const g = this.p['fl' + i]; if (q.t < 0) { g.scale.setScalar(.001); g.position.set(this.pos.x, 1, this.pos.z); return; } q.t += dt; q.v.y -= 9 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .04) { q.p.y = .04; q.v.set(0, 0, 0); q.d += dt; } g.position.copy(q.p); g.rotation.set(q.d ? 0 : q.t * 3, i, 0); const z = q.s * (1 - smooth(.6, 1.6, q.d)); g.scale.setScalar(Math.max(.001, z)); if (q.d > 1.6) q.t = -1; }); }
}
// where a button of his sits now, in the axes of the panel it is sewn on
export const button = (b, i) => { const [a, y] = [[.56, 1.9], [.62, 1.36]][i], q = Math.sqrt(1 - ((y - EY) / EGG[1]) ** 2); return V(Math.sin(a) * q * EGG[0], y, Math.cos(a) * q * EGG[2]).applyMatrix4(SKIN).sub(b.hinge[0].h); };
const v1 = V(), v2 = V(), v3 = V(), v4 = V();
export const hollow = base => (P, opt = {}) => new Hollow({ ...base, ...opt }).build(P);
