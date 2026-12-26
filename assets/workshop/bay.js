// THE CAR BAY (docs/WORKSHOP.md, picture 4). His car stands on the plate, and the plate is a RECORD: he cranks the gramophone beside it, the record turns with the car on it, and the horn plays as fast as it turns.
// What the car carries in front hangs on a ROTARY CLOTHES DRYER. He pulls the chain of the lavatory cistern on its mast: the car comes round to it, one arm lifts the old nose off, the dryer swings half round, the other nose drops on. The choice stays: it is what he drives with outside (cars/bed.js).
// Origin = the middle of the plate, axes = the hall's. Everything goes by W.beat, the pendulum. RADIUS, HOME and MAST hang together: the nose of the car must come to stand under the end of an arm.
import { T, C, V, HP, TAU, sm, c01, wob, damp, cyl, lathe, ball, torus, rod, metal, wood, paint, clothy, bolt, meet, peek, soft } from './hands/lib.js';
import { use } from '../use.js';
import { K, S2 } from '../cars/car.js';
import { TUB, tubPiece, foot } from '../cars/tinker.js';
import { BED, NOSES, bedPiece, nose, setNose } from '../cars/bed.js';
import { loadSet, make } from '../kit.js';
import { indoors } from '../houses/roomlight.js';
// TOP: the plate's surface; REC: the record's radius; HOME: where the car looks when it stands at the dryer (0 = +z, the lift's side); NOSE: from the middle to the back of the nose
export const BAY = { top: .165, rec: 2.92, thick: .05, home: .357, nose: TUB.z * K, arm: 1.55, high: 2.30, mastH: 3.78, crank: [-2.8, 4.03], turn: Math.PI / 8 };
const B0 = BAY, Y = B0.top + B0.thick, DIR = [Math.sin(B0.home), Math.cos(B0.home)], FAR = B0.nose + B0.arm, MAST = [DIR[0] * FAR, DIR[1] * FAR];
// two places with their own axes: he stands at +z of each and looks along -z
const frame = (x, z, yaw) => ({ x, z, yaw, at: (a, y, b) => [x + Math.cos(yaw) * a + Math.sin(yaw) * b, y, z - Math.sin(yaw) * a + Math.cos(yaw) * b], face: [Math.sin(yaw), 0, Math.cos(yaw)] });
const CR = frame(...B0.crank, Math.atan2(B0.crank[0], B0.crank[1])), MA = frame(...MAST, B0.home - HP - .25);
const AX = { x: .34, y: 1.10, z: .10, r: .19 }, PULL = { y: 1.56, z: .34, down: .27 };
const GRIP = { weight: .3, size: [.05, .05, .05], grips: [{ kind: 'ball', at: [0, 0, 0], n: [0, -1, 0], r: .042 }], sound: [] }, KNOB = { weight: .1, size: [.05, .05, .05], grips: [{ kind: 'ball', at: [0, 0, 0], n: [0, 0, -1], r: .040 }], sound: [] };
const ENAMEL = 0xe9e2cb, SHELLAC = 0x23262a, TYRE = 0x2a2c28;

function look(P) {
  // ---- the record: grooves, a label, a crack somebody has stitched
  { const R = P.part('disc', { at: [0, B0.top, 0], mat: 'metal', hp: 9999 }); cyl(R, 0, 0, 0, B0.rec, B0.thick, { c: SHELLAC, gloss: 1, seg: 40, ink: .014, hull: 0 }); const y = B0.thick + .004, ring = (r, w, c, n = 36) => R.path(Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * r]), w, c, 0);
    for (const r of [2.72, 2.46, 2.22, 1.96, 1.66, 1.42]) ring(r, .014, 0x59605c); const flat = (r, h, c, n) => R.poly(Array.from({ length: n }, (_, i) => [Math.cos(-i / n * TAU) * r, y + h, Math.sin(-i / n * TAU) * r]), { c, ink: 0 }); flat(1.14, .001, 0xb23a2c, 30); flat(.42, .004, 0xe0cf9c, 20); ring(1.02, .02, 0xe0cf9c); ball(R, 0, y, 0, .10, metal(C.BRASS, { sc: [1, .6, 1] }), 10);
    // light lies on shellac in two wedges: they show that it turns
    for (const a of [.5, .5 + Math.PI]) R.poly([[Math.cos(a) * 1.18, y + .001, Math.sin(a) * 1.18], [Math.cos(a - .20) * 2.84, y + .001, Math.sin(a - .20) * 2.84], [Math.cos(a - .36) * 2.84, y + .001, Math.sin(a - .36) * 2.84]].reverse(), { c: 0x4a514f, ink: 0 }).poly([[Math.cos(a + .1) * 1.18, y + .001, Math.sin(a + .1) * 1.18], [Math.cos(a + .02) * 2.84, y + .001, Math.sin(a + .02) * 2.84], [Math.cos(a - .10) * 2.84, y + .001, Math.sin(a - .10) * 2.84]].reverse(), { c: 0x3a403f, ink: 0 });
    R.path([[2.9, y, .5], [2.35, y, .62], [1.9, y, .50]], .02, 0x0e100e, .01); for (const x of [2.7, 2.45, 2.2]) R.box(x - .03, x + .03, y, y + .018, .45, .70, metal(0xb9b49c, { ink: .006 }));
    // the lazy tongs that hold whatever is in front
    for (const s of S2) for (const e of S2) rod(R, [[s * .30 * K, (.64 - e * .09) * K + B0.thick, 2.36 * K], [s * .30 * K, (.64 + e * .09) * K + B0.thick, 2.96 * K]], .028, metal(0xc79a35)); }
  const S = P.part('stand', { mat: 'wood', hp: 9999 });
  // ---- the gramophone: a cabinet with a horn, a sprocket and a bicycle chain into the floor
  { S.push(CR.x, 0, CR.z, CR.yaw); S.rbox(-.27, .27, .10, .98, -.24, .20, .02, wood(0x7a4a2c, { ink: .012 })); S.rbox(-.31, .31, .98, 1.05, -.28, .24, .015, wood(0x9a6236, { ink: .010 })); S.box(-.22, .22, .22, .74, .20, .212, { c: 0x6e2f28, t: 'cloth', ink: .009 }); for (let i = 0; i < 5; i++) S.box(-.17 + i * .085 - .012, -.17 + i * .085 + .012, .24, .72, .212, .226, wood(0x9a6236, { ink: 0 })); for (const x of [-.21, .21]) for (const z of [-.18, .14]) cyl(S, x, 0, z, .035, .10, wood(C.WOODD, { seg: 6 }));
    // bearing of the crank and the wheel with the chain
    cyl(S, .27, AX.y, AX.z, .075, .05, metal(C.BRASS, { rz: -HP, seg: 12, ink: .008 })); S.box(.10, .27, 1.05, AX.y + .06, AX.z - .07, AX.z + .07, metal(0x5a625c, { ink: .008 }));
    const h = [[.05, 0], [.055, .16], [.075, .32], [.13, .50], [.24, .66], [.40, .78], [.47, .82]]; S.push(-.12, 1.05, -.06, -1.25, .62, 0, .74); lathe(S, h, { c: 0xb23a2c, t: 'metal', ink: .012 }, 14); lathe(S, h.map(([r, y]) => [r - .008, y + .006]).reverse(), { c: 0xcf9a35, t: 'metal', gloss: 1, hull: 0 }, 14); torus(S, 0, .82, 0, .47, .018, metal(C.BRASS, { rx: HP }), 18); S.pop();
    for (const x of [-.07, .07]) rod(S, [[x, .16, -.24], [x, .10, -.55], [x, .10, -1.12]], .020, metal(0x3b3f38)); S.box(-.11, .11, .0, .16, -1.22, -1.06, metal(0xb98f2e, { ink: .010 })); S.pop(); }
  // the crank turns, its handle stays upright in his fist
  { const Q = P.part('crank', { at: CR.at(AX.x, AX.y, AX.z), rot: [0, CR.yaw, 0], mat: 'metal', hp: 9999 }); cyl(Q, -.07, 0, 0, .026, .10, metal(0x8f9488, { rz: -HP, seg: 8 })); rod(Q, [[.02, 0, 0], [.02, AX.r, 0]], .024, metal(0x8f9488)); ball(Q, .02, 0, 0, .045, metal(C.BRASS), 8);
    const G = P.part('grip', { at: [.09, AX.r, 0], parent: 'crank', mat: 'wood', hp: 9999 }); ball(G, 0, 0, 0, .042, paint(C.RED, { gloss: 1, ink: 0 }), 10); rod(G, [[-.09, 0, 0], [0, 0, 0]], .016, metal(0x8f9488)); }
  // ---- the dryer's mast in a tyre full of concrete, the cistern on it
  { S.push(MA.x, 0, MA.z, MA.yaw); torus(S, 0, .10, 0, .36, .11, { c: TYRE, t: 'cloth', rx: HP, ts: 6, ink: 0 }, 16); cyl(S, 0, .02, 0, .30, .12, { c: 0x8b8d80, t: 'none', seg: 12, ink: .008 }); cyl(S, 0, .1, 0, .062, B0.mastH - .1, metal(0x8f9a94, { seg: 8, ink: .010 }));
    S.rbox(-.30, .30, 2.02, 2.42, .07, .33, .03, { c: ENAMEL, gloss: 1, ink: .012 }); S.rbox(-.33, .33, 2.42, 2.48, .04, .36, .015, { c: ENAMEL, gloss: 1, ink: .010 }); rod(S, [[-.16, 2.04, .18], [-.16, 1.86, .15], [-.05, 1.74, .09], [-.02, .5, .08]], .032, metal(C.COPPER)); rod(S, [[.12, 2.36, .33], [.12, 2.38, .50]], .016, metal(C.BRASS)); for (const y of [1.0, 1.6]) torus(S, 0, y, .02, .08, .014, metal(C.BRASSD, { rx: HP }), 8); S.pop(); }
  // its chain, and the wooden handle every lavatory of that age had
  { const Q = P.part('pull', { at: MA.at(.12, PULL.y, PULL.z + .16), rot: [0, MA.yaw, 0], mat: 'wood', hp: 9999 }); ball(Q, 0, 0, 0, .040, wood(0xa8703c, { sc: [1, 1.35, 1] }), 9); cyl(Q, 0, .05, 0, .014, .03, metal(C.BRASS, { seg: 6 })); for (let i = 0; i < 12; i++) Q.seg([(i % 2 ? .009 : -.009), .08 + i * .062, 0], [(i % 2 ? -.009 : .009), .08 + (i + 1) * .062, 0], .016, 0xb98d3c, 0); }
  // ---- the dryer: four arms, three rounds of line. Its washing hangs where nothing else does
  { const Q = P.part('dry', { at: [MA.x, B0.mastH, MA.z], rot: [0, 0, 0], mat: 'metal', hp: 9999 }), L = B0.arm, e = .16, tip = (i, r = 1) => [Math.sin(i * HP) * L * r, e * r, Math.cos(i * HP) * L * r]; cyl(Q, 0, -.12, 0, .10, .20, metal(0xb98f2e, { seg: 9, ink: .010 })); for (let i = 0; i < 4; i++) { rod(Q, [[0, 0, 0], tip(i, 1.06)], .036, metal(0x9aa79f)); rod(Q, [[0, -.10, 0], tip(i, .42)], .018, metal(0x6b746e)); for (const r of [.55, .78, 1]) Q.seg(tip(i, r), tip(i + 1, r), .014, 0xd8d0b4, .002); }
    // long johns with a patch, one sock
    const cloth = (o, c) => { Q.poly(o, { c, t: 'cloth', ink: .010 }); Q.poly(o.map(([x, y, z]) => [x - .004, y, z]).reverse(), { c, t: 'cloth', ink: 0 }); }, x = L * .78, y = e * .78 - .02, h = .5; Q.push(0, 0, 0, HP / 2); { const d = x * Math.SQRT1_2; cloth([[d, y, -.26], [d, y, .26], [d, y - .95, .30], [d, y - .95, .08], [d, y - .36, 0]], 0xb0463a); cloth([[d, y, -.26], [d, y - .36, 0], [d, y - .95, -.08], [d, y - .95, -.30]], 0xb0463a); Q.box(d + .004, d + .012, y - .42, y - .26, .08, .22, { c: 0x6f8f86, t: 'cloth', ink: .006 }); cloth([[-d, y, -.07], [-d, y, .09], [-d, y - .34, .09], [-d, y - .46, .24], [-d, y - .54, .18], [-d, y - .46, -.04]].reverse(), 0x5f8f86); } Q.pop(); }
  // ---- the two noses, their middle at the car's; K times as large as the drawings, like the car
  { const Q = P.part('tub', { at: [0, 0, 6], mat: 'metal', hp: 9999 }); Q.push(0, 0, 0, 0, 0, 0, K); tubPiece(Q, -TUB.mid, TUB.mid, 3); tubPiece(Q, TUB.mid, TUB.half, 7); tubPiece(Q, -TUB.half, -TUB.mid, 8); for (const x of [-1.0, -.36, .36, 1.0]) foot(Q, x, .30); const Yl = { c: 0xe8b52e, gloss: 1 }; Q.push(-.42, 1.035, .06, .5); ball(Q, 0, .075, 0, .085, { ...Yl, sc: [1, .85, 1.2] }, 8); ball(Q, 0, .175, .05, .054, Yl, 8); ball(Q, 0, .165, .105, .026, { c: 0xc8542c, sc: [1, .5, 1.2] }, 6); Q.pop(); Q.pop(); }
  { const Q = P.part('bed', { at: [0, 0, 6], mat: 'cloth', hp: 9999 }); Q.push(0, 0, 0, 0, 0, 0, K); bedPiece(Q, -BED.mid, BED.mid); bedPiece(Q, BED.mid, BED.half); bedPiece(Q, -BED.half, -BED.mid); Q.pop(); }
  for (const n of NOSES) { const Q = P.part('hook_' + n, { at: [0, 3, 0], mat: 'metal', hp: 9999 }); for (const s of S2) rod(Q, [[0, 0, 0], [s * .62, -1, 0]], .016, metal(0xb98f2e)); }
  // ---- what stops him: the car and its nose turn with the plate (live), box and mast stay
  P.box(-1.02, 1.02, 0, 1.7, -2.75, 2.75, null, 'baycar'); P.box(-1.7, 1.7, 0, 1.45, B0.nose - .1, B0.nose + .42, null, 'baynose');
  { const [x, , z] = CR.at(0, 0, 0); P.round(x, z, .34, 0, 1.1, null, 'crank'); } P.round(MA.x, MA.z, .40, 0, 2.6, null, 'mast');
}

// THE FAR FORM, from FAR_AT metres on (the lift's platform, his corner, the machine): the same outline and colours, one box or cone for each thing. The car has its own (tinker, far)
const FAR_AT = 10.5, NEAR_AT = 9.5, PLAIN = ['disc', 'stand', 'dry', 'tub', 'bed'], AT = { disc: { at: [0, B0.top, 0] }, dry: { at: [MA.x, B0.mastH, MA.z] }, tub: { at: [0, 0, 6] }, bed: { at: [0, 0, 6] } };
function plain(P) {
  const f = (n, q = {}) => P.part(n + '_', { mat: 'metal', hp: 9999, ...AT[n], ...q }), o = { hull: 0, ink: .012 }, e = { hull: 0, ink: 0 };
  { const Q = f('disc'); cyl(Q, 0, 0, 0, B0.rec, B0.thick, { c: SHELLAC, gloss: 1, seg: 20, ...e }); const y = B0.thick + .006, flat = (r, c, n) => Q.poly(Array.from({ length: n }, (_, i) => [Math.cos(-i / n * TAU) * r, y, Math.sin(-i / n * TAU) * r]), { c, ...e }); flat(1.14, 0xb23a2c, 14); for (const a of [.5, .5 + Math.PI]) Q.poly([[Math.cos(a) * 1.18, y, Math.sin(a) * 1.18], [Math.cos(a - .20) * 2.84, y, Math.sin(a - .20) * 2.84], [Math.cos(a - .36) * 2.84, y, Math.sin(a - .36) * 2.84]].reverse(), { c: 0x4a514f, ...e }); }
  { const Q = f('stand'); Q.push(CR.x, 0, CR.z, CR.yaw); Q.box(-.29, .29, .08, 1.05, -.26, .22, wood(0x7a4a2c, o)); Q.box(.10, .34, 1.05, 1.16, .03, .17, metal(0x5a625c, e)); Q.push(-.12, 1.05, -.06, -1.25, .62, 0, .74); lathe(Q, [[.05, 0], [.13, .50], [.47, .82]], { c: 0xb23a2c, t: 'metal', hull: 1, ink: 0 }, 9); lathe(Q, [[.46, .825], [.12, .5]], { c: 0xcf9a35, t: 'metal', ...e }, 9); Q.pop(); Q.pop();
    Q.push(MA.x, 0, MA.z, MA.yaw); cyl(Q, 0, 0, 0, .44, .20, { c: TYRE, t: 'cloth', seg: 10, ...e }); cyl(Q, 0, .2, 0, .062, B0.mastH - .2, metal(0x8f9a94, { seg: 5, ...e })); Q.box(-.31, .31, 2.02, 2.48, .06, .35, { c: ENAMEL, gloss: 1, ...o }); Q.seg([-.16, 2.04, .18], [-.02, .5, .08], .05, C.COPPER, 0); Q.pop(); }
  { const Q = f('dry'), L = B0.arm, y = .16; for (const a of [0, HP]) { const x = Math.sin(a) * L, z = Math.cos(a) * L; Q.path([[-x, y, -z], [0, 0, 0], [x, y, z]], .06, 0x9aa79f, 0); } const d = L * .78 * Math.SQRT1_2; Q.push(0, 0, 0, HP / 2); for (const [x0, x1, c] of [[d - .01, d + .01, 0xb0463a]]) Q.box(x0, x1, -.84, .10, -.24, .24, { c, t: 'cloth', ...e }); Q.pop(); }
  // tub: its side in four steps, both ends shut. bed: a board in a frame
  { const Q = f('tub'), h = TUB.half * K, S = [[1.10, .30], [.72, -.16], [.34, -.10], [.10, .30]].map(([y, z]) => [y * K, z * K]), O = { c: 0xddd6c0, t: 'metal', gloss: 1, ...e }; for (let i = 0; i < 3; i++) { const [a, b] = [S[i], S[i + 1]], q = [[-h, a[0], a[1]], [h, a[0], a[1]], [h, b[0], b[1]], [-h, b[0], b[1]]]; Q.quad(...q, O); Q.quad(...q.slice().reverse(), O); } for (const x of [-h, h]) { const q = S.map(([y, z]) => [x, y, z]); Q.poly(q, O); Q.poly(q.slice().reverse(), O); } const R = [[-h, S[0][0], S[0][1]], [h, S[0][0], S[0][1]], [h, S[3][0], S[3][1]], [-h, S[3][0], S[3][1]]]; Q.path([...R, R[0]], .05, 0xf0ead6, 0); ball(Q, -.48, 1.32, .06, .12, { c: 0xe8b52e, ...e }, 6); }
  { const Q = f('bed'), h = BED.half * K; Q.push(0, .12 * K, .40 * K, 0, -.21); Q.box(-h, h, 0, 1.0, -.10, .14, { c: 0xe6dcc0, t: 'cloth', ...o }); for (let i = 0; i < 9; i++) { const x = -h + .19 + i * (h * 2 - .38) / 8; Q.seg([x, .06, .15], [x, .95, .15], .07, 0x9c3b30, 0); } Q.path([[-h, 0, -.26], [-h, 1.06, -.26], [h, 1.06, -.26], [h, 0, -.26]], .06, 0x56685f, 0); Q.pop(); }
}

export function bay(P, o = {}) {
  look(P); plain(P); const X = { step() { } }; return { step: (dt, t) => X.step(dt, t), ready(A) { for (const n of PLAIN) A.parts[n + '_'].visible = false; meet(A, E => live(A, E, X, o)); } };
}

// ---- WHAT HAPPENS
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
function live(A, E, X, o) {
  const p = A.parts, { TH, H } = E, v = V(), u = V(), beat0 = () => globalThis.SHOP?.beat ?? clock * 1.5; let clock = 0;
  // a = how far the plate is turned (HOME = the car at the dryer), w = how fast; d = the dryer; on = what the car carries, b = beats since the chain, -1 = nothing going on
  const M = A.bay = { a: B0.home, w: 0, want: B0.home, crank: 0, on: nose(), d: 0, b: -1, cranking: false, dip: 9, side: { tub: 0, bed: 0 }, car: null, far: null }; for (const n of NOSES) M.side[n] = n === M.on ? 0 : Math.PI; const car = new T.Group(); car.position.y = B0.top; A.root.add(car);
  const own = n => E.S.solids.find(s => s.n === n), carS = own('baycar'), noseS = own('baynose');
  // his car, shut: what it is outside, only without the show inside it. A plain one for when he is far away
  (async () => { const set = await loadSet('cars'), dress = async q => { const Z = await make(set, 'tinker', q); if (o.room) { const { at: [x, y, z, w], ...r } = o.room(), R = Z.root; R.position.set(x, y + Y, z); R.rotation.y = w + B0.home; R.updateMatrixWorld(true); indoors(Z, { self: .46, ...r }); R.rotation.y = 0; } Z.root.position.set(0, B0.thick, 0); car.add(Z.root); Z.root.updateMatrixWorld(true); for (const m of Z.pack?.meshes || []) m.frustumCulled = false; return Z; }; M.car = await dress({ shut: 1, snow: .06 }); M.far = await dress({ far: 1, snow: .06 }); M.far.root.visible = false; })().catch(e => console.warn('bay', e));
  // ---- the crank. One turn = two beats = an eighth of the record's round; he goes on for four turns, or until the button is pressed again or he walks off
  let st = {}, stop = false; const near = hold => peek(E, CR.at(2.35, 2.25, 1.75), CR.at(-.35, 1.05, -1.3), hold);
  const h = { g: p.grip, T: KNOB, face: E.d(...CR.face), depth: 0, near: .80, side: 'Right', pace: 1.2, say: () => E.say('wh_peg', .4, .8), gone: () => { M.cranking = false; }, then: null };
  h.drive = (x, dt, s) => { if (x <= dt * 1.01) { st = { b: null, c: M.crank, n: 0 }; stop = false; M.cranking = true; } near(.4); s.body = .55; s.eye ||= V(); E.w(0, 1.0, 0, s.eye);
    // it sticks, then it gives
    if (x < .45) { M.crank = st.c + .10 * sm(x, .05, .35) + .02 * Math.sin(x * 60) * sm(x, .1, .3); if (x > .12 && !st.s) { st.s = 1; E.say('wh_strain', .6, .9); E.grunt(.5); } } else { st.b ??= beat0(); const g = beat0() - st.b, k = g < 1 ? g * g * .5 : g - .5; M.crank = st.c + .10 + k * Math.PI; const n = Math.floor(k * 2); if (n !== st.n) { st.n = n; E.say('wh_ratch', n % 2 ? .35 : .5, .9 + .05 * (n % 2)); } M.want = (st.a ??= M.a) + k * Math.PI * B0.turn / TAU * 2; if (k >= 8) stop = true; }
    if (stop) { M.cranking = false; s.hand = Math.max(0, (s.hand ?? 1) - dt / .2); return s.hand > 0 ? 0 : false; } return .05 + .07 * Math.sin(M.crank); };
  use({ of: A, r: 1.2, up: 2, icon: 'hand', at: () => E.w(...CR.at(.1, 0, .30), V()), when: () => E.free() && M.b < 0, edge: () => p.grip, go: () => { if (TH.work(h)) { M.hands = true; near(1.2); } } });
  use({ at: () => H.P.pos, r: 3, up: 9, back: true, seated: true, lead: 2, icon: 'hand', when: () => M.cranking && !stop, go: () => { stop = true; } });
  // ---- the chain
  const by = hold => { peek(E, MA.at(1.2, 2.8, 6.0), MA.at(-.35, 2.0, 0), hold); }; let c0 = {}, tug = 9;
  const c = { g: p.pull, T: GRIP, face: E.d(...MA.face), depth: 0, near: .74, side: 'Right', pace: 1.2, say: () => E.say('wh_peg', .4, 1.3), gone: () => { tug = 0; }, then: null }, yPull = p.pull.position.y;
  c.drive = (x, dt, s) => { if (x <= dt * 1.01) c0 = {}; by(.5); s.body = .6; s.eye ||= V(); const g = x - .42; let y; if (g < 0) { y = .05 * sm(x, .04, .25) + .006 * Math.sin(x * 80); } else { if (!c0.go) { c0.go = 1; E.say('wh_clunk', .7, 1.1); E.say('wh_gurgle', 1, .8); begin(); } y = .05 + (PULL.down - .05) * Math.min(1, (g / .16) ** 2); } p.pull.position.y = yPull - y; p.pull.updateMatrixWorld(true); if (c0.go) { const [a, , b] = MA.at(0, 0, 0); E.w(a * .7, 1.6, b * .7, s.eye); } s.hand = 1 - sm(g, .34, .55); if (g > .55) { tug = 0; return false; } return g < 0 ? .10 * sm(x, 0, .4) : .10 - .12 * sm(g, 0, .2); };
  use({ of: A, r: 1.15, up: 2, icon: 'hand', at: () => E.w(...MA.at(.1, 0, .42), V()), when: () => E.free() && M.b < 0, edge: () => p.pull, go: () => { if (TH.work(c)) { M.hands = true; by(1.2); } } });
  const begin = () => { M.b = 0; M.wait = Math.abs(turn(M.a - B0.home)) > .02; M.said = {}; M.last = null; };
  // ---- a nose: on the car it goes with the plate, else it hangs from its arm. lift 0 = on the car, 1 = up
  const place = (n, lift, k) => { const g = p[n], side = M.side[n], on = side === 0 && lift === 0, r = p['hook_' + n]; if (on) { const d = M.dip < 3 ? .05 * wob(M.dip, 0, 13, 4) : 0; g.position.set(Math.sin(M.a) * B0.nose, Y + d, Math.cos(M.a) * B0.nose); g.rotation.set(0, M.a, 0); r.visible = false; return; }
    const a = B0.home + Math.PI + M.d + side, sw = k * .16, x = MA.x + Math.sin(a) * B0.arm, z = MA.z + Math.cos(a) * B0.arm; g.rotation.set(0, a + Math.PI, 0); g.position.set(x - Math.sin(a + HP) * sw, Y + (B0.high - Y) * lift, z - Math.cos(a + HP) * sw); g.rotateZ(sw * .9); r.visible = true; const top = B0.mastH + .14, low = g.position.y + 1.18; r.position.set(x, top, z); r.rotation.set(0, a, 0); r.scale.set(1, Math.max(.05, top - low), 1); };
  // the Christmas ball leaves his fist while it is at a handle
  { const hand0 = H.hand; H.hand = () => !!M.hands || !!hand0?.(); }
  let far = false, was = -9, vv = 0, swing = 0;
  X.step = (dt, t) => { clock += dt; if (M.hands && !TH.busy) M.hands = false; if (!dt) dt = 0; const q = E.say, once = (k, at, f) => { if (M.b >= at && !M.said[k]) { M.said[k] = 1; f(); } };
    // the plate: heavy, comes slowly and runs on. While the chain has the word it goes home by itself, the short way
    const a0 = M.a; if (M.b >= 0 && M.wait) { const e = turn(B0.home - M.a), s = Math.max(-1.05, Math.min(1.05, e * 3)); M.w = damp(M.w, s, 5, dt); M.a += M.w * dt; if (Math.abs(e) < .012 && Math.abs(M.w) < .08) { M.a = M.want = B0.home; M.w = 0; M.wait = false; q('wh_clunk', .9, .7); } } else if (M.b >= 0) { M.a = M.want = B0.home; M.w = 0; } else if (M.cranking) { M.w = damp(M.w, (M.want - M.a) * 6, 7, dt); M.a += M.w * dt; } else { M.w *= Math.exp(-1.5 * dt); if (Math.abs(M.w) < .004) M.w = 0; M.a += M.w * dt; M.want = M.a; }
    p.disc.rotation.y = car.rotation.y = M.a; const sp = Math.abs(M.w); if (sp > .02) { E.hum('wh_music', Math.min(.8, sp * 1.7), Math.max(.35, Math.min(1.25, .25 + sp * 1.0))); E.hum('wh_wash', 0, 1); } 
    if (!M.cranking && sp > .02 && M.b < 0) M.crank += M.w * TAU / B0.turn / 2 * dt * .5; p.crank.rotation.set(0, CR.yaw, 0); p.crank.rotateX(-M.crank); p.grip.rotation.x = M.crank;
    if (tug < 3) { tug += dt; p.pull.position.y = yPull - PULL.down * Math.exp(-tug * 9) * Math.cos(tug * 22); p.pull.rotation.z = .25 * wob(tug, .05, 9, 2); }
    // ---- the swap, in beats
    let out = null, inn = null, lo = 0, li = 1; if (M.b >= 0) { const bt = beat0(), db = M.last === null ? 0 : bt - M.last; M.last = bt; if (!M.wait) M.b += db; out = M.on; inn = NOSES.find(n => n !== out); const b = M.b;
      if (b < 1.2) E.hum('wh_pour', .5, 1); once('un', .8, () => { q('wh_claw', .9, .9); M.dip = 0; }); lo = sm(b, 1, 2.6); once('up', 1.1, () => q('wh_ratch', .7, .7)); if (b > 1 && b < 2.6) E.hum('wh_winch', .5, 1.2); once('sw', 2.8, () => q('wh_creak', 1, .8)); const s = c01((b - 2.8) / 2.0); M.d = Math.PI * (s * s * (3 - 2 * s)) + .10 * wob(b, 4.8, 5, 1.6); li = 1 - (b < 5.6 ? 0 : Math.min(1, ((b - 5.6) / .55) ** 2)); once('on', 6.15, () => { q(inn === 'bed' ? 'wh_boing' : 'wh_bang', 1, inn === 'bed' ? .8 : .7); q('wh_clunk', .9, .8); M.dip = 0; }); once('ding', 7.4, () => q('wh_ding', .8, 1.1)); by(.1);
      if (b >= 7.6) { M.side[out] = Math.PI; M.side[inn] = 0; M.d = 0; M.on = inn; M.b = -1; setNose(inn); } }
    M.dip += dt; swing = damp(swing, M.b > 2.8 && M.b < 4.4 ? 1 : 0, 4, dt); vv += dt; p.dry.rotation.y = B0.home + M.d + .02 * Math.sin(vv * .9);
    for (const n of NOSES) { if (M.b >= 0) { const side = M.side[n]; if (n === out) place(n, M.wait || M.b < 1 ? 0 : Math.max(.0001, lo), swing); else { place(n, Math.max(.0001, li), swing); } } else place(n, M.side[n] ? 1 : 0, .25 * Math.sin(vv * 1.3)); if (far) p['hook_' + n].visible = false; }
    if (far) for (const n of PLAIN) if (n !== 'stand') { p[n + '_'].position.copy(p[n].position); p[n + '_'].quaternion.copy(p[n].quaternion); }
    if (M.car) { const d = M.dip < 3 ? wob(M.dip, 0, 13, 3.5) : 0; for (const Z of [M.car, M.far]) if (Z) { Z.root.rotation.x = .022 * d; Z.root.position.y = B0.thick - .012 * Math.abs(d); } const e = H.cam.position.distanceTo(E.w(0, 1, 0, v)), f = !!M.far && e > (far ? NEAR_AT : FAR_AT) * Math.min(1, innerHeight / 700) /* on a phone held sideways everything is smaller */; if (f !== far) { far = f; for (const n of PLAIN) { p[n + '_'].visible = far; p[n].visible = !far; } for (const n of ['crank', 'pull']) p[n].visible = !far; } M.car.root.visible = !far; if (M.far) M.far.root.visible = far; }
    // what stops him turns with it. The nose that is up stops nobody
    const w0 = A.root.rotation.y; if (carS && (M.a !== was)) { was = M.a; carS.yaw = w0 + M.a; if (noseS) { E.w(Math.sin(M.a) * (B0.nose + .16), 0, Math.cos(M.a) * (B0.nose + .16), u); noseS.x = u.x; noseS.z = u.z; noseS.yaw = w0 + M.a; } } if (noseS) { noseS.h0 ??= noseS.y1; noseS.y1 = M.b > 1.6 && M.b < 5.6 ? noseS.y0 : noseS.h0; }
    // and pushes him out of the way
    if (sp > .02 || M.b > 5) { const h1 = E.him(v), c1 = Math.cos(M.a), s1 = Math.sin(M.a), X1 = c1 * h1.x - s1 * h1.z, Z1 = s1 * h1.x + c1 * h1.z; if (h1.y < 1.6 && Math.abs(X1) < 2.0 && Z1 > B0.nose - .4 && Z1 < B0.nose + .75) { const k = (B0.nose + .75 - Z1) * Math.min(1, dt * 12); H.P.pos.add(E.d(s1, 0, c1, u).multiplyScalar(k)); } } };
}
