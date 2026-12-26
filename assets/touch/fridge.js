// A REFRIGERATOR HE REALLY OPENS (docs/TOUCH.md). His left hand is on the handle before the door moves and stays on it; it sticks, he leans back, the seal gives, light falls on him, the bottles clink; his right hand takes one milk while the left still holds the door;
// he brings the door round, lets go, and his belly does the rest. It jiggles, the bottle on top reels and nearly falls, he watches it. Then he drinks, and the empty one flies over his shoulder.
// One tap for all of it. The stick lets him leave at any moment: the door stays as he left it, the milk he has he keeps (the next tap drinks it). An open door: the tap goes on where he left off.
//   const F = await fridge(H, S, { g, door, bottles, top, h, face, light, mouth, say, line, grunt, when });   F.step(dt)
import * as T from 'three';
import { use } from '../use.js';
import { make, place } from '../kit.js';
import { toucher } from './reach.js';
import { HANDLES, THINGS } from './data.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), c01 = x => Math.max(0, Math.min(1, x)), sm = (x, a = 0, b = 1) => { x = c01((x - a) / (b - a)); return x * x * (3 - 2 * x); }, UP = V(0, 1, 0), one = V(1, 1, 1);
// swing: when he lets go of the door on its way back, belly: when he hits it, watch: until when he looks up at the bottle on top, all in seconds from the moment he brings the door round
export const SLAM = { from: .10, go: .50, belly: .62, back: .86, watch: 1.30, left: .40 }, DRINK = { up: .42, gulp: [.52, .84, 1.14], down: 1.44, toss: 1.72, end: 1.95 }, FULL = 1.52;
let pool = null;
export async function fridge(H, S, { g, door, bottles, top, h, face, light, mouth, say, line, grunt, when, taken }) {
  const TH = await toucher(H), P = H.P, D = HANDLES.fridge(h), ax = V().crossVectors(UP, face), m = new T.Matrix4(), v = V(), q = new T.Quaternion(), q2 = new T.Quaternion();
  // the one in his hand is a bottle of its own, so that he can walk away with it. A few, they lie about when he has thrown them
  pool ||= Promise.all([0, 1, 2].map(async () => { const A = await make('touch', 'milk'); place(S, A, 0, -60, 0, { y: -20 }); A.root.traverse(o => { o.frustumCulled = false; }); return { A, g: A.parts.bottle, full: A.parts.full, empty: A.parts.empty, out: 0, v: V(), w: V(), fly: false }; })); const POOL = await pool;
  let a = 0, w = 0, on = false, shake = 9, amp = 0, rattle = 9, ramp = 0, wob = 0, wa = 0, t0 = 0, lit = 0, gone = new Set(), mine = null, st = {}, cl = 0;
  const jig = bottles.map(() => ({ x: 0, v: 0 })), base = g.position.clone(), knock = k => { jig.forEach((j, i) => { j.v += k * (i % 2 ? 1 : -1) * (.7 + .3 * i); }); rattle = 0; ramp = k; };
  const handle = { g: door, T: D, face, depth: 0, side: 'Left', stand: V(), pace: 1.35, quick: false, say: () => say('ga_click', .22, 1.6), gone: () => { on = false; }, drive: null, then: null };
  const grab = () => { door.updateWorldMatrix(true, false); return V(...D.grips[0].at).applyMatrix4(door.matrixWorld); };
  // where he stands: lat = how far to the left of him the closed handle is, near = from the front
  const front = () => { g.updateWorldMatrix(true, false); return V(0, 0, .31).applyMatrix4(g.matrixWorld); }, spot = (o, lat, near) => { const c = front(); return o.copy(c).addScaledVector(face, near).addScaledVector(ax, lat).setY(0); };
  // ---- open
  const open = (x, dt, s) => { on = true; const k = D.stick, a0 = a; if (x <= dt * 1.01) { say('ga_creak', .3, 1.5); st = { u: 0 }; }
    // his hand leads the door: where his arm has no more length to give, the door waits until he has come after it
    if (x > k) st.u += dt / D.weight * Math.max(.12, Math.min(1, (.050 - TH.HD.want) / .012)); const u = st.u;
    if (x < k) { a = .010 * sm(x, .05, k) + .004 * Math.sin(x * 62) * sm(x, .06, k); g.rotation.z = .006 * Math.sin(x * 62) * sm(x, .1, k); }
    else { if (!st.give) { st.give = true; say('ga_fridge', 1); say('ga_pop', .35, .7); amp = .5; shake = 0; } if (u > .3 && !st.clink) { st.clink = true; say('ga_clink', .55, 1.1); knock(1.1); } a = .010 + (FULL - .010) * (u < 1 ? 1 - (1 - u) ** 2.2 : 1); }
    if (x > k * .5) { const l = .28, n = .70, z = sm(a, 0, 1.2); s.stand = spot(s.stand, .50 + (l - .50) * z, .66 + (n - .66) * z); s.go = true; }
    if (a > .35) s.eye = front().setY(P.y + h * .74); w = (a - a0) / Math.max(dt, 1e-4);
    if (u >= .62) return 'hold'; return D.lean * (x < k ? sm(x, .03, k) : 1 - sm(u, .1, .8)); };
  // ---- one milk
  const spare = () => POOL.find(b => b !== mine && !b.fly && !b.out) || POOL.filter(b => b !== mine).sort((p, r) => p.out - r.out)[0];
  function milk() { if (!bottles.some((b, i) => !gone.has(i))) return shut(); const i = [...bottles.keys()].filter(i => !gone.has(i)).sort((p, r) => bottles[r].position.x - bottles[p].position.x)[0], b = bottles[i], n = spare(); mine = n; n.fly = false; n.out = ++t0; b.updateWorldMatrix(true, false);
    const t = { g: n.g, T: THINGS.milk, home: b.matrixWorld.clone(), face, depth: .31 - b.position.z, side: 'Right', quick: true, see: .24, stand: spot(V(), .34, .62), pace: 1.45, then: shut, say: () => { gone.add(i); b.scale.setScalar(1e-4); n.full.scale.setScalar(1); n.empty.scale.setScalar(1e-4); say('ga_clink', .7, 1.2); knock(.8); taken?.(); } };
    n.t = t; if (!TH.take(t)) { mine = null; return; } on = false; }
  // ---- shut: the hand brings it round, the belly closes it
  function shut() { TH.park(); handle.drive = close; handle.on = true; handle.quick = true; handle.then = drink; spot(handle.stand, .40, .76); if (a < .9 || !TH.work(handle)) { TH.adopt(); } }
  const close = (x, dt, s) => { on = true; const a0 = a, K = SLAM; if (x <= dt * 1.01) st = { from: a }; s.body = .35;
    const u = c01((x - K.from) / (K.go - K.from)); if (x < K.go) a = st.from + (K.left - st.from) * u * u * (1.7 - .7 * u); else if (x < K.belly) a = Math.max(.16, K.left - 1.9 * (x - K.go)); else a = Math.max(0, .16 - 5.5 * (x - K.belly));
    s.hand = 1 - sm(x, K.go - .06, K.go + .10); s.go = x < K.belly; spot(s.stand, .40, x < K.go - .1 ? .76 : .52); s.hip = sm(x, K.go - .02, K.belly) * (1 - sm(x, K.belly + .06, K.back)); s.turn = -.42 * sm(x, K.go - .16, K.belly) * (1 - sm(x, K.back, K.watch));
    if (!st.air && x > K.from) { st.air = true; say('ga_creak', .22, 1.8); } if (a === 0 && !st.bang) { st.bang = true; bang(1); }
    const c = front(); s.eye = x < K.belly + .08 ? grab() : V(0, h + .20, .16).applyMatrix4(g.matrixWorld); w = (a - a0) / Math.max(dt, 1e-4); if (x > K.watch) { s.hand = 0; on = false; return false; } return 0; };
  function bang(k) { say('ga_shut', k); say('ga_thud', .55 * k, .9); say('ga_rattle', .35 * k, 1.3); amp = 1.6 * k; shake = 0; knock(2.2 * k); wob = 0; wa = .42 * k; cl = 0; gone.clear(); bottles.forEach(b => b.scale.setScalar(1)); }
  // ---- and drinks
  function drink() { if (!TH.adopt() && !TH.held) return; const t = TH.held; if (!t) return; t.pose = sip; t.then = null; t.gone = () => { t.pose = sip; }; TH.pose(t); }
  const sip = (x, dt, o, s) => { const K = DRINK, b = mine, up = sm(x, 0, K.up) * (1 - sm(x, K.down - .16, K.down + .1)); if (x <= dt * 1.01) st = { n: 0 }; if (x < K.up) s.look = 1 - sm(x, .1, K.up); else s.look = 0;
    const f = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)), r = V(-f.z, 0, f.x), M = mouth(V()); s.nod = .34 * up + .05 * up * Math.sin(x * 19);
    // neck at his lips, foot up in the air: the bottle turns about its mouth
    if (up > .001) { o.decompose(v, q, one.clone()); q2.setFromUnitVectors(UP, f.clone().multiplyScalar(-1).addScaledVector(UP, -.55 * sm(x, .2, K.gulp[2])).addScaledVector(r, .10).normalize()); q2.multiply(q); const e = V(0, .312, 0).applyQuaternion(q2); const p = M.addScaledVector(f, .015).addScaledVector(UP, .055).sub(e); o.compose(v.lerp(p, up), q.slerp(q2, up), one); }
    while (st.n < 3 && x > K.gulp[st.n]) { st.n++; say('ga_gulp', .9, 1 + .06 * st.n); if (st.n === 2) { b.full.scale.setScalar(1e-4); b.empty.scale.setScalar(1); } }
    // over his shoulder
    if (x > K.down) { const u = sm(x, K.down, K.toss); o.decompose(v, q, one.clone()); v.addScaledVector(r, .16 * u).addScaledVector(UP, .30 * u).addScaledVector(f, -.34 * u); q.premultiply(q2.setFromAxisAngle(r, 1.1 * u)); o.compose(v, q, one); }
    if (x > K.toss && TH.held) { b.g.updateWorldMatrix(true, false); TH.letgo(); mine = null; b.fly = true; b.v.copy(f).multiplyScalar(-2.6).addScaledVector(r, .5).addScaledVector(UP, 2.3).add(P.vel); b.w.set(9, 3, 2); b.floor = P.y; grunt?.(.6); return 0; } return 0; };
  // what one tap does now
  const go = () => { if (TH.held && mine && TH.held === mine.t) return drink(); if (TH.has || TH.busy) return; if (a > .9) return milk(); spot(handle.stand, .50, .66); handle.drive = open; handle.on = false; handle.quick = false; handle.then = milk; handle.side = 'Left'; TH.work(handle); };
  const at = V(); use({ at: () => at.copy(front()).addScaledVector(face, .1).setY(P.y + 1), r: 1.05, icon: 'hand', edge: () => door, when: () => when() && !TH.has && !TH.busy && -(face.x * Math.sin(P.yaw) + face.z * Math.cos(P.yaw)) > .45, go });
  use({ at: () => at.copy(P.pos).addScaledVector(face, 0), r: 2, back: true, lead: 1, icon: 'milk', edge: () => mine?.g, when: () => when() && mine && TH.held === mine.t && !TH.busy, go });
  return { SLAM, get a() { return a; }, get mine() { return mine; }, POOL, go, step(dt) {
    // free: heavy, a tired hinge
    if (!on && TH.ex.Left && !TH.ex.Left.out && a > .5) { const a0 = a; a += (FULL - a) * (1 - Math.exp(-9 * dt)); w = 0; if (a0 < FULL - .04 && a >= FULL - .04) { say('ga_clink', .4, .95); knock(.6); } } else if (!on) { w *= Math.exp(-3.2 * dt); a += w * dt; if (a < 0) { if (w < -.5) bang(Math.min(1, -w / 5)); a = 0; w = 0; } if (a > 1.75) { a = 1.75; w *= -.3; } }
    if (mine && !TH.busy && !TH.has) mine = null;
    door.rotation.y = -a; shake += dt; rattle += dt;
    const e = amp * Math.exp(-6.5 * shake); if (!(on && a < .012 && a > 0)) g.rotation.z = .010 * e * Math.sin(shake * 44); g.rotation.x = .008 * e * Math.sin(shake * 37 + 1); g.position.x = base.x + .006 * e * Math.sin(shake * 53);
    jig.forEach((j, i) => { j.v += (-520 * j.x - 7 * j.v) * dt; j.x += j.v * dt; bottles[i].rotation.z = Math.max(-.16, Math.min(.16, j.x)); });
    // the one on top: goes round on its rim, slower and lower, and stays
    if (wa > .001) { wob += dt * (7 + 9 * (1 - wa / .42)); wa *= Math.exp(-(wa > .2 ? 1.0 : 2.1) * dt); if (wa < .012) wa = 0; const r = .05, c = Math.cos(wob), s = Math.sin(wob); top.rotation.set(0, 0, 0); top.quaternion.setFromAxisAngle(v.set(-s, 0, c), -wa); top.position.y = top.userData.y0 + r * Math.sin(wa); if (wob > cl) { cl += Math.PI; say('ga_clink', Math.min(.4, wa * 1.1), 1.5 + .4 * (1 - wa)); } } else top.rotation.set(0, 0, 0);
    // the garage has no lamp to spare: while a door is open it is the one over the sleigh, three metres behind him
    lit += (sm(a, .10, .9) - lit) * (1 - Math.exp(-14 * dt)); if (lit > .02) { const c = front().addScaledVector(face, .10); light(1, c.x, P.y + 1.28, c.z, 1.35 * lit, 1, [1.05, 1.08, .97]); }
    for (const b of POOL) if (b.fly && b.by !== undefined ? b.by === handle : b.fly && (b.by = handle)) { b.v.y -= 9.8 * dt; b.g.position.addScaledVector(b.v, dt); q.setFromAxisAngle(v.copy(b.w).normalize(), b.w.length() * dt); b.g.quaternion.premultiply(q); const y = b.floor + .065; b.g.updateWorldMatrix(true, false); const lo = b.g.matrixWorld.elements[13]; if (lo < y && b.v.y < 0) { b.g.position.y += y - lo; if (b.v.y < -.7) say(b.n ? 'ga_clink' : 'ga_thud', .5, 1.2); b.n = (b.n || 0) + 1; b.v.y *= -.36; b.v.x *= .55; b.v.z *= .55; b.w.multiplyScalar(.45);
        if (Math.abs(b.v.y) < .35) { b.fly = false; b.n = 0; b.by = undefined; const d = V(0, 1, 0).applyQuaternion(b.g.quaternion).setY(0); if (d.lengthSq() < .01) d.set(1, 0, 0); b.g.quaternion.setFromUnitVectors(UP, d.normalize()); say('ga_clink', .3, .9); } } } } };
}
