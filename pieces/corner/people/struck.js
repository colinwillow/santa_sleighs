// THE PEOPLE OF THE TOWN CAN BE HIT (Colin, Dec 26: "you should be able to hit NPCs"). Comedy: nobody is hurt, nobody dies, nobody lies there longer than HIT.down seconds.
//   A light blow: he staggers the way it goes, arms flying, something of his slips or comes off, he puts it back crossly.   A hard one: onto his backside in the snow, up again, brushes himself off, shakes a fist, walks back to his place and goes on with what he was doing.
// person.js calls struck(S, M, o) for everybody, so a new model has it without a line of its own. What he was doing simply waits meanwhile: M.go only remembers the wish, M.walk and M.face do nothing, M.now, M.t and M.done say what they said before.
//   M.foe.hit(power, at, dir, how, up)   like an enemy's (assets/hit.js), true = it met him.   Who strikes finds them with  globalThis.HITTABLE(S)  (a list like S.foes; they are never IN S.foes: nobody aims at them, fears them or hunts them)
//   M.deaf = () => true      just now nothing touches him: he talks, he does a job
//   M.dodge = on => ...      he is never met, he goes out of the way (Mabel behind her counter). Children and animals: CHILD below, they hop aside
//   M.seat = true            he sits and his own file poses him: after that it calls M.lay(dt), only his upper body takes it
// The poses are Santa's own (hurt_f, _b, _l, _r, sit_snow), written down as turns since the bind pose in struck.json and laid onto each body once when he comes (bake): any Mixamo skeleton of any size, his seat and his soles are put on the ground by his own skin.
// A voice for each: audio/fo_<who>_light_1 .. 3, _hard_1 .. 3, _cross_1 .. 3 (who = oldman, neighbour, waitress, karen, mailman); add them to SAYS. What is not there stays silent. Whoever has a voice of his own brings M.voice(kind) (mailman/voice.js).
import * as T from 'three';
import { materials } from '../look.js';
import { rig } from '../santa/rig.js';
import { asHow } from '../../../assets/hit.js';
import { addSounds, say } from '../../../assets/sound.js';
// hard: from this power on, or three light ones within `many` seconds. push: metres he goes, [light, hard]. home: farther than this from his place he walks back. rest: seconds after which the next light one counts. calm: metres, while an enemy is nearer nobody's aim goes to people
export const HIT = { hard: 2.6, count: 3, many: 1.7, small: .4, push: [.55, 1.15], stop: 6.5, home: .16, slide: .75, rest: .42, down: 2.75, land: .44, sit: [.44, 1.5], pat: [2.2, 2.85], fist: 1.25, r: .27, h: 1.75, calm: 9, aim: .5, hop: { far: .95, t: .42, up: .24 } };
export const CHILD = /rosie|child|kid|girl|boy|cat|dog/, NEVER = /^elf$/;
// what comes off: part = loose bits of his own model (all corners inside a box, metres in his bind pose), prop = something of ours. on: the bone of his own that carries the part already, if not his head. at: where a prop leaves him and is put back, seen from his head
const LOOSE = {
  oldman: { part: [[-.14, .14], [1.52, 1.64], [-.02, .19]], tone: 'glass' },
  waitress: { part: [[-.145, .145], [1.46, 1.555], [-.05, .15]], tone: 'glass' },
  neighbour: { part: [[-.11, .11], [1.60, 1.705], [-.08, .12]], tone: 'glass' },
  karen: { part: [[-.12, .15], [1.59, 1.71], [-.03, .19]], on: 'specs', tone: 'glass' },
  mailman: { prop: 'mail', at: [.18, -.42, .16], tone: 'paper' } };
const CROSS = { oldman: ['fist', 'point'], karen: ['k_ang', 'k_point'] };
// whoever wears a skirt sits with the knees together: radians each thigh turns in
const KNEES = { waitress: .34, karen: .24 };
// what a blow on them sounds like, next to the fist's own: [sound, loudness, speed]
const MADE = { all: [['fo_coat', .8]], oldman: [['fo_coat', .8], ['fo_wood', .3, 1.3]], waitress: [['fo_coat', .5, 1.2], ['fo_tray', .7]], karen: [['fo_coat', 1, .85]], mailman: [['fo_coat', .8], ['fo_paper', .6]] };
export const SAYS = [];
const n = (k, c) => Array.from({ length: c }, (_, i) => `${k}_${i + 1}`);
addSounds('struck', { one: { fo_coat: n('ms_sock', 2), fo_wood: n('ms_woodstep', 2), fo_tray: n('st_tin', 3), fo_paper: n('ms_rustle', 3), fo_snow: n('br_snow', 4), fo_thump: 'sa_thump', fo_glass: n('ms_clink', 3), fo_swish: n('sa_swing', 5), fo_pat: n('ms_sock', 2), ...Object.fromEntries(SAYS.map(f => [f.replace(/_\d+$/, ''), SAYS.filter(g => g.replace(/_\d+$/, '') === f.replace(/_\d+$/, ''))])) } });
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, UP = V(0, 1, 0), NAME = 'mixamorig_';
let OWN = null;
const POSES = typeof fetch === 'function' ? fetch(new URL('./struck.json', import.meta.url)).then(r => r.json()).catch(() => null) : Promise.resolve(null);

// everybody a blow can meet at this moment
const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
globalThis.HITTABLE = S => { const l = []; if (typeof document !== 'undefined' && document.body.dataset.karen) return l; for (const M of globalThis.FOLK || []) if (M.foe && M.foe.S === S && seen(M.B.root) && M.B.root.parent) { M.foe.pos.setFromMatrixPosition(M.B.root.matrixWorld); if (M.foe.pos.y > -40) l.push(M.foe); } return l; };
// may somebody's aim go to people at all: no enemy anywhere near
export const quiet = (S, P) => !(S.foes || []).some(f => f.alive !== false && !f.thing && !f.asleep && f.pos.y > -50 && Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < HIT.calm);

// ---- the poses onto this body, once. Everything in the axes of the model
function bake(M, J) {
  const B = M.B, bone = k => B.bones[NAME + k], inv = B.model.matrixWorld.clone(), m = new T.Matrix4(), s = V(), had = new Map(), names = Object.keys(J.down.tr).filter(bone), skin = B.skin, sk = skin.skeleton; B.root.updateMatrixWorld(true); inv.copy(B.model.matrixWorld).invert();
  const wq = (o, q, p) => { m.multiplyMatrices(inv, o.matrixWorld).decompose(p || V(), q, s); return q; }, hips = bone('Hips'), stand = V(), q = Q(); wq(hips, q, stand);
  // his bind pose for a moment
  for (const k in B.bones) { const b = B.bones[k]; had.set(b, b.quaternion.clone()); if (b.userData.rest) b.quaternion.copy(b.userData.rest); } B.root.updateMatrixWorld(true);
  const rest = {}, from = {}; for (const k of names) { rest[k] = wq(bone(k), Q()); from[k] = wq(bone(k).parent, Q()); }
  // a few corners of his skin for each bone that can touch the ground, the outermost ones
  const low = names.filter(k => /Hips|Leg|Foot|Toe/.test(k)), pts = new Map(low.map(k => [sk.bones.indexOf(bone(k)), { b: bone(k), l: [] }])), P = skin.geometry.attributes.position, SI = skin.geometry.attributes.skinIndex, SW = skin.geometry.attributes.skinWeight, v = V();
  for (let i = 0; i < P.count; i++) { let k = 0, w = SW.getX(i); for (let j = 1; j < 4; j++) if (SW.getComponent(i, j) > w) { w = SW.getComponent(i, j); k = j; } const o = pts.get(SI.getComponent(i, k)); if (o && w > .55) { const j = sk.bones.indexOf(o.b); o.l.push(v.fromBufferAttribute(P, i).applyMatrix4(skin.bindMatrix).applyMatrix4(sk.boneInverses[j]).clone()); } }
  for (const o of pts.values()) { const keep = new Set(); for (let i = 0; i < 18; i++) { const y = 1 - (i + .5) / 9, r = Math.sqrt(1 - y * y), a = i * 2.4; v.set(Math.cos(a) * r, y, Math.sin(a) * r); let best = null, d = -1e9; for (const p of o.l) { const e = p.dot(v); if (e > d) { d = e; best = p; } } if (best) keep.add(best); } o.l = [...keep]; }
  const lowest = () => { let y = 1e9; for (const o of pts.values()) for (const p of o.l) y = Math.min(y, v.copy(p).applyMatrix4(o.b.matrixWorld).applyMatrix4(inv).y); return y; };
  const fingers = Object.keys(B.bones).filter(k => /Hand[A-Z]\w*\d$/.test(k)), clips = [], pi = new T.Matrix4(), W = {}; m.multiplyMatrices(inv, hips.parent.matrixWorld); pi.copy(m).invert();
  for (const c in J) { const C = J[c], t = C.t, tr = Object.fromEntries(names.map(k => [k, []])), hp = [];
    for (let f = 0; f < t.length; f++) { for (const k of names) { W[k] = q.fromArray(C.tr[k], f * 4).normalize().clone().multiply(rest[k]); const up = bone(k).parent.name.replace(NAME, ''), l = (W[up] && names.includes(up) ? W[up] : from[k]).clone().invert().multiply(W[k]); bone(k).quaternion.copy(l); tr[k].push(l.x, l.y, l.z, l.w); }
      const h = V(stand.x + (C.hips[f * 3] - C.hips[0]) * stand.y, stand.y * C.hips[f * 3 + 1], stand.z + (C.hips[f * 3 + 2] - C.hips[2]) * stand.y); hips.position.copy(h).applyMatrix4(pi); hips.updateWorldMatrix(true, true); h.y -= lowest() + .012; h.applyMatrix4(pi); hp.push(h.x, h.y, h.z); }
    clips.push(['s_' + c, new T.AnimationClip('s_' + c, -1, [new T.VectorKeyframeTrack(hips.name + '.position', t, hp), ...names.map(k => new T.QuaternionKeyframeTrack(NAME + k + '.quaternion', t, tr[k])), ...fingers.map(k => new T.QuaternionKeyframeTrack(k + '.quaternion', [0], had.get(B.bones[k]).toArray()))])]); }
  for (const [b, x] of had) b.quaternion.copy(x); hips.position.copy(stand).applyMatrix4(pi); B.root.updateMatrixWorld(true);
  for (const [k, c] of clips) { const a = M.A[k] = M.mix.clipAction(c); a.play(); a.paused = true; M.w[k] = 0; a.setEffectiveWeight(0); }
}

// ---- something that comes off. It hangs on his head as if nothing were; put(k) says how far askew, fly() and hand() take it away from him and back
// a part of his model: its corners get a bone of their own, a child of his head, so it keeps its paint, its outline and its shadow
const props = {
  mail(B) { for (const [x, y, z, a] of [[0, 0, 0, .1], [.03, .03, .018, -.25], [-.03, -.02, -.018, .3]]) { B.push(x, y, z, 0, 0, a); B.box(-.085, .085, -.055, .055, -.004, .004, { c: 0xf2e6c4, t: 'cloth', e: .3, ink: .006 }); B.box(.045, .072, .018, .042, .004, .0055, { c: 0xb8402f, e: .5, ink: 0, hull: 0 }); B.pop(); } } };
function loosen(S, M, K) {
  const B = M.B, head = B.bones[K.on] || B.bones[NAME + 'Head'], at = V(), ob = { K, head, at, body: null, bone: null, off: false, p: V(), v: V(), q: Q(), w: V(), down: false, k: 0 };
  if (K.part) { const L = new T.Bone(); L.name = 'struck_loose'; let any = 0; const box = K.part, rest = new T.Matrix4(), v = V();
    // a new head (walterhead.js) knows which points are its glasses
    if (B.whead) any = B.whead.loose(L, at); else
    for (const mesh of [B.skin, B.kit?.ink, B.kit?.glass]) { if (!mesh) continue; const g = mesh.geometry, sk = mesh.skeleton, P = g.attributes.position, I = g.index, par = Array.from({ length: P.count }, (_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, first = new Map(), h = sk.bones.indexOf(head); if (h < 0) continue;
      for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(x => Math.round(x * 2e4)).join(); if (first.has(k)) par[f(i)] = f(first.get(k)); else first.set(k, i); } for (let i = 0; i < (I?.count || 0); i += 3) { par[f(I.getX(i))] = f(I.getX(i + 1)); par[f(I.getX(i + 1))] = f(I.getX(i + 2)); }
      // where the corners stand in the bind pose, in metres from his soles: the head's rest from its inverse, his height from his own file
      const out = new Set(), hb = rest.copy(sk.boneInverses[h]).multiply(mesh.bindMatrix), at0 = K.on ? M.headRest.clone().multiply(new T.Matrix4().compose(head.position, head.userData.rest, new T.Vector3(1, 1, 1))) : M.headRest; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(hb).applyMatrix4(at0); if (v.x < box[0][0] || v.x > box[0][1] || v.y < box[1][0] || v.y > box[1][1] || v.z < box[2][0] || v.z > box[2][1]) out.add(f(i)); }
      const j = sk.bones.length, ids = []; for (let i = 0; i < P.count; i++) if (!out.has(f(i))) ids.push(i); if (!ids.length) continue; const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; for (const i of ids) { SI.setXYZW(i, j, 0, 0, 0); SW.setXYZW(i, 1, 0, 0, 0); if (mesh === B.skin) { at.add(v.fromBufferAttribute(P, i).applyMatrix4(hb)); any++; } } SI.needsUpdate = SW.needsUpdate = true;
      sk.bones.push(L); sk.boneInverses.push(sk.boneInverses[h].clone()); sk.boneTexture?.dispose(); sk.boneTexture = null; sk.boneMatrices = new Float32Array(sk.bones.length * 16); }
    if (!any) return null; at.divideScalar(any); head.add(L); L.matrixAutoUpdate = false; ob.bone = L; }
  else { ob.body = new T.Group(); ob.body.visible = false; S.scene.add(ob.body); let made = false; const lib = import('../build.js'); ob.make = () => lib.then(({ Build }) => { if (made) return; made = true; const b = new Build(); props[K.prop](b); for (const m of b.meshes(S.mats || (OWN ||= materials()))) if (m.geometry.attributes.position?.count) { m.frustumCulled = false; ob.body.add(m); } }); ob.make(); at.set(...K.at); }
  return ob;
}
// how a thing of this kind falls: gravity, how much it springs
const FALL = { glass: [15, .32], light: [13, .5], paper: [5, .05] };

// to be asked before his first clip moves him
export function bind(B) { const h = B.bones[NAME + 'Head']; if (!h) return new T.Matrix4(); B.root.updateMatrixWorld(true); return B.model.matrixWorld.clone().invert().multiply(h.matrixWorld); }
export function struck(S, M, o) {
  if (NEVER.test(M.who) || M.foe) return M;
  const { B, A, pos } = M, get = k => Object.getOwnPropertyDescriptor(M, k)?.get || (() => M[k]), now0 = get('now'), t0 = get('t'), done0 = get('done'), yawD = Object.getOwnPropertyDescriptor(M, 'yaw'), yaw0 = yawD.get, turn0 = yawD.set, go0 = M.go, face0 = M.face, walk0 = M.walk, step0 = M.step, bone = k => B.bones[NAME + k], R = rig(B), a = V(), b = V(), c = V(), qa = Q(), qb = Q(), qc = Q(), mm = new T.Matrix4(), one = V(1, 1, 1), qv = V(), child = CHILD.test(M.who);
  // where his head is in the bind pose, in metres from his soles
  M.headRest = o.bind || bind(B);
  let H = null, L = null, ready = false, lights = 0, since = 9, dodging = 0, hop = null, jolt = null; const curl = [], bent = [], offs = V(), base = V(), wrote = V();
  POSES.then(J0 => { if (!J0) return; const { fist, ...J } = J0; for (const k in fist) { const x = B.bones[NAME + k]; if (x?.userData.rest) curl.push([x, x.userData.rest.clone().multiply(Q().fromArray(fist[k]))]); } const at = pos.clone(); try { bake(M, J); (o.fast ||= {}); for (const k in J) o.fast['s_' + k] = k === 'down' ? .09 : .06; const K = LOOSE[M.who]; L = K ? loosen(S, M, K) : null; ready = true; } catch (e) { console.warn('struck', M.who, e); } pos.copy(at); });
  const spray = (p, k, v) => { const F = window.ARM?.F || window.MILK?.F; F?.spray?.(p, k, [[.93, .91, .82], [.80, .87, .86]], .04, v, UP, 1.6); }, voice = k => { M.talk?.(k === 'cross' ? 1.2 : .5); return M.voice ? M.voice(k) : say(B.root, `fo_${M.who}_${k}`, 1, 1); }, ouch = big => { for (const [k, vol, rate] of MADE[M.who] || MADE.all) say(B.root, k, vol, rate); if (big) say(B.root, 'fo_thump', .6, 1.1); };
  // may his feet be there: no wall, no car, no edge deeper than a step
  const floor = (x, z, y) => (globalThis.CORNER?.H?.M?.floor ? CORNER.H.M.floor(x, z, y) : S.ground(x, z)), clear = (x, z) => { for (const s of S.solids) { if (s === M.solid || s.y1 <= base.y + .4 || s.y0 >= base.y + 1.5) continue; const e = Math.cos(s.yaw || 0), f = Math.sin(s.yaw || 0), dx = x - s.x, dz = z - s.z, d = s.r != null ? Math.hypot(dx, dz) - s.r : Math.hypot(Math.max(0, Math.abs(e * dx - f * dz) - s.hx), Math.max(0, Math.abs(f * dx + e * dz) - s.hz)); const x0 = base.x - s.x, z0 = base.z - s.z, was = s.r != null ? Math.hypot(x0, z0) - s.r : Math.hypot(Math.max(0, Math.abs(e * x0 - f * z0) - s.hx), Math.max(0, Math.abs(f * x0 + e * z0) - s.hz)); if (d < .28 && d < was - .01) return false; } return Math.abs(floor(x, z, base.y + .1) - floor(base.x, base.z, base.y + .1)) < .5; };
  const busy = () => !!H, wish = () => H.wish;
  const begin = (kind, dir, v) => { const was = H; H = { kind, t: 0, wish: was ? was.wish : now0(), wt: was ? was.wt : t0(), v: a.copy(dir).setY(0).normalize().multiplyScalar(v * HIT.stop).clone(), dir: a.copy(dir).setY(0).normalize().clone(), phase: 'hit', yaw: Math.atan2(-dir.x, -dir.z), fell: false, step: 0 }; if (!was) { base.copy(pos); wrote.copy(pos); offs.set(0, 0, 0); } };
  const clip = k => { if (now0() === k) A[k].time = 0; else { go0(k); A[k].time = 0; } };
  const off1 = (dir, big) => { if (!L || L.off) return; L.make?.(); if (!big && L.K.part) { L.k = 1; say(B.root, 'fo_glass', .25, 1.4); return; } mm.copy(L.head.matrixWorld); if (L.K.part) a.copy(L.at).applyMatrix4(mm); else a.setFromMatrixPosition(mm).add(b.set(L.at.x, L.at.y - .1, L.at.z).applyAxisAngle(UP, yaw0())); L.p.copy(a); mm.decompose(a, L.q, c); L.s = c.x; L.v.copy(dir).setY(0).normalize().multiplyScalar(big ? 1.5 : .8).add(b.set(Math.cos(yaw0()) * -.8, big ? 3.1 : 2.2, Math.sin(yaw0()) * .8)); L.w.set(6 + Math.random() * 6, 4, 5).multiplyScalar(L.K.tone === 'paper' ? .4 : 1); L.off = true; L.down = false; L.back = 0; };
  M.foe = { S, pos: V(), r: HIT.r, h: HIT.h, name: M.who, folk: true, alive: true, M,
    hit(power, at, dir, how, up) {
      // Walter in his own house is an enemy as well and takes it there (assets/houses/walter/temper.js)
      if (!dir || M.who === 'walter' && (S.foes || []).some(f => f.name === 'walter') || M.deaf?.() || !seen(B.root)) return false;
      if (M.dodge) { if (!dodging) M.dodge(true); dodging = 1.7; return false; } if (child) { if (!hop) { hop = { t: 0, s: Math.random() < .5 ? 1 : -1, d: a.copy(dir).setY(0).normalize().clone() }; say(B.root, 'fo_swish', .4, 1.4); } return false; }
      const K = asHow(power, how, up), snow = K.kind === 'snow'; let hard = !snow && (power >= HIT.hard || !!K.big || /^(end|launch|slam|blast|slide)$/.test(K.kind || '')) || snow && power > 1.2; if (since < HIT.many) lights += snow || power <= 1 ? HIT.small : 1; else lights = 1; if (!hard && lights >= HIT.count) hard = true;
      if (M.seat) { since = 0; jolt = { t: 0, k: hard ? 1.35 : .8, d: a.copy(dir).setY(0).normalize().clone() }; ouch(hard); voice(hard ? 'hard' : 'light'); return true; }
      if (B.root.parent !== S.scene || !ready) return false;
      // he sits already: the blow shakes him, he does not go down again
      if (H?.kind === 'down' && H.phase === 'hit') { H.jolt = 1; ouch(false); return true; } if (H && !hard && H.phase === 'hit' && H.t < HIT.rest) return true;
      since = 0; if (hard) lights = 0; begin(hard ? 'down' : 'light', dir, HIT.push[+hard]); ouch(hard); voice(hard ? 'hard' : 'light');
      if (hard) { off1(H.dir, true); clip('s_down'); } else { const e = wrap(H.yaw - yaw0()), s = Math.abs(e) < .8 ? 'f' : Math.abs(e) > 2.35 ? 'b' : e > 0 ? 'l' : 'r'; clip('s_' + s); off1(H.dir, false); } return true; } };
  Object.defineProperties(M, { now: { get: () => H ? H.wish : now0(), configurable: true }, t: { get: () => H ? H.wt : t0(), configurable: true }, done: { get: () => H ? false : done0(), configurable: true }, yaw: { get: yaw0, set: v => { if (!H) turn0(v); }, configurable: true }, hit: { get: () => H } });
  M.go = k => { if (!H) return go0(k); if (A[k] && k !== H.wish) { H.wish = k; H.wt = 0; } }; M.face = (to, dt, rate) => H ? Math.abs(wrap(to - yaw0())) : face0(to, dt, rate); M.walk = (...x) => { if (!H) return walk0(...x); pos.copy(base); return false; };
  // a turn in the world laid on a bone after his pose, gone again before the next one
  const turn = (k, axis, r) => { const x = bone(k); if (!x || Math.abs(r) < 1e-4) return; if (!M.seat) bent.push([x, x.quaternion.clone()]); x.parent.getWorldQuaternion(qa); qb.setFromAxisAngle(axis, r); x.quaternion.premultiply(qc.copy(qa).invert().multiply(qb).multiply(qa)); x.updateMatrixWorld(true); };
  const side = out => out.set(Math.cos(yaw0()), 0, -Math.sin(yaw0())), ahead = out => out.set(Math.sin(yaw0()), 0, Math.cos(yaw0()));
  // his upper body on a chair: thrown the way the blow goes, back, and his head shakes itself clear
  M.lay = dt => { since += dt; if (!jolt) return; jolt.t += dt; const t = jolt.t, k = jolt.k * Math.exp(-5.2 * t) * Math.cos(t * 9) * sm(t, 0, .05); c.crossVectors(UP, jolt.d); const ax = c.clone(); turn('Spine2', ax, .42 * k); turn('Neck', ax, .25 * k); turn('Head', ax, .5 * k); turn('Head', UP, .22 * Math.sin((t - .5) * 17) * sm(t, .5, .6) * (1 - sm(t, .9, 1.15))); if (t > 1.2) jolt = null; };
  // the thing on its way: through the air, on the ground, in his hand, on his head again
  function thing(dt) { if (!L) return; const hm = L.head.matrixWorld; if (!L.off) { if (L.body) L.body.visible = false; if (L.bone) { if (L.k > 0) { const e = L.k; qa.setFromEuler(new T.Euler(.10 * e, .05 * e, .42 * e)); a.copy(L.at).applyQuaternion(qa); L.bone.matrix.compose(b.copy(L.at).sub(a).add(c.set(.012 * e, -.035 * e, .012 * e).divideScalar(L.head.getWorldScale(V()).x || 1)), qa, one); L.was = true; } else if (L.was) { L.bone.matrix.identity(); L.was = false; } L.bone.matrixWorldNeedsUpdate = true; } return; }
    if (!L.back && !L.down) { const [g, up] = FALL[L.K.tone]; L.v.y -= g * dt; if (L.K.tone === 'paper') L.v.multiplyScalar(Math.exp(-1.6 * dt)); L.p.addScaledVector(L.v, dt); const y = floor(L.p.x, L.p.z, pos.y + .1) + .035; if (L.p.y < y) { L.p.y = y; if (L.v.y < -1.4) { say(B.root, L.K.tone === 'glass' ? 'fo_glass' : L.K.tone === 'paper' ? 'fo_paper' : 'fo_wood', .35, 1.2); L.v.set(L.v.x * .4, -L.v.y * up, L.v.z * .4); L.w.multiplyScalar(.4); } else L.down = true; } qa.setFromAxisAngle(a.copy(L.w).normalize(), L.w.length() * dt); L.q.premultiply(qa); }
    // home: its own place on him
    if (L.K.part) { hm.decompose(a, qa, b); a.copy(L.at).applyMatrix4(hm); } else { a.setFromMatrixPosition(hm).add(b.set(L.at.x, L.at.y - .1, L.at.z).applyAxisAngle(UP, yaw0())); qa.setFromAxisAngle(UP, yaw0()); }
    c.copy(L.p); qc.copy(L.q); if (L.back) { R.at('Right', 'palm', b); const g = L.back; if (g < 1) c.lerp(b, g); else c.copy(b).lerp(a, g - 1); if (g > 1) qc.slerp(qa, g - 1); }
    if (L.body) { L.body.visible = true; L.body.position.copy(c); L.body.quaternion.copy(qc); } else { mm.compose(a.copy(L.at).multiplyScalar(-L.s).applyQuaternion(qc).add(c), qc, b.setScalar(L.s)); L.bone.matrix.copy(hm).invert().multiply(mm); L.bone.matrixWorldNeedsUpdate = true; L.was = true; } }
  const home = () => { if (L) { L.off = false; L.back = 0; L.k = 0; } }, headAt = (o1, up, out) => { o1.setFromMatrixPosition(bone('Head').matrixWorld).addScaledVector(ahead(c), out); o1.y += up; return o1; };
  const finish = () => { const w = H.wish, wt = H.wt; H = null; home(); pos.copy(base); go0(w); if (A[w]) A[w].time = Math.min(wt, A[w].getClip().duration - 1e-3); };
  const angry = () => (CROSS[M.who] || ['fist', 'point']).filter(k => A[k]);
  M.step = dt => {
    since += dt; if (dodging > 0 && (dodging -= dt) <= 0) { dodging = 0; M.dodge?.(false); } while (bent.length) { const [x, q] = bent.pop(); x.quaternion.copy(q); }
    if (hop) { hop.t += dt; const k = hop.t / HIT.hop.t, e = sm(hop.t, 0, HIT.hop.t); a.set(hop.d.z, 0, -hop.d.x).multiplyScalar(hop.s * HIT.hop.far * dt / HIT.hop.t); base.copy(pos); if (clear(pos.x + a.x, pos.z + a.z)) pos.add(a); step0(dt); B.model.position.y = Math.sin(Math.min(1, k) * Math.PI) * HIT.hop.up; if (k >= 1) { hop = null; B.model.position.y = 0; } return; }
    if (!H) { step0(dt); return; }
    // whoever owns him may have set him somewhere else meanwhile
    if (pos.distanceToSquared(wrote) > 1e-8 && pos.distanceToSquared(base) > 1e-8) base.copy(pos); H.t += dt; const t = H.t, sp = H.v.length(), down = H.kind === 'down';
    if (sp > .02) { const x = offs.x + H.v.x * dt, z = offs.z + H.v.z * dt; if (clear(base.x + x, base.z + z)) { offs.x = x; offs.z = z; } else H.v.multiplyScalar(0); H.v.multiplyScalar(Math.exp(-HIT.stop * dt)); }
    if (H.phase === 'hit') {
      if (down) { turn0(yaw0() + wrap(H.yaw - yaw0()) * (1 - Math.exp(-13 * dt))); if (t >= HIT.land && !H.fell) { H.fell = true; say(B.root, 'fo_snow', .9, .8); say(B.root, 'fo_thump', .7, .85); spray(a.copy(pos).setY(pos.y + .1), 16, 2.6); H.jolt = 1.3; } if (t >= HIT.down) { H.phase = 'cross'; H.t = 0; const l = angry(); H.g = l.length ? l[Math.random() * l.length | 0] : ''; if (H.g) clip(H.g); else go0(rested()); voice('cross'); } }
      else if (t > 1.12) { H.phase = 'cross'; H.t = 0; H.g = null; go0(rested()); voice('cross'); } }
    else if (H.phase === 'cross') { const P = globalThis.CORNER?.H?.P; if (P) face0(Math.atan2(P.pos.x - pos.x, P.pos.z - pos.z), dt, 6); if (t > (H.g === null ? (L ? .75 : .3) : H.g ? Math.min(1.7, A[H.g].getClip().duration - .3) : HIT.fist)) { home(); H.phase = 'home'; H.t = 0; if (Math.hypot(offs.x, offs.z) > HIT.home && A.walk) go0('walk'); else go0(H.wish); } }
    else { const l = Math.hypot(offs.x, offs.z); if (l < .03 || t > 5) { finish(); step0(dt); thing(dt); return; } if (l > .001 && A.walk && now0() === 'walk') { const y = Math.atan2(-offs.x, -offs.z); face0(y, dt, 5); const v = Math.min(l, HIT.slide * M.w.walk * Math.max(0, Math.cos(wrap(y - yaw0()))) * dt); offs.x -= offs.x / l * v; offs.z -= offs.z / l * v; } else offs.multiplyScalar(Math.max(0, 1 - HIT.slide * .5 * dt / l)); }
    // the ground where he is now, seen from the ground of his place
    offs.y += (floor(base.x + offs.x, base.z + offs.z, base.y + .1) - floor(base.x, base.z, base.y + .1) - offs.y) * (1 - Math.exp(-12 * dt)); pos.copy(base).add(offs); wrote.copy(pos); step0(dt); side(a); const ax = a.clone();
    // the jolt of the ground and of a second blow, arms and head
    if (H.jolt > .01) { H.jolt *= Math.exp(-5 * dt); const k = H.jolt * Math.sin(H.jolt * 7); turn('Spine2', ax, -.16 * k); turn('Head', ax, .22 * k); if (down && t < 1.4) for (const l of ['Left', 'Right']) turn(l + 'UpLeg', ax, -.20 * H.jolt); }
    if (H.phase === 'hit' && down) {
      const kn = (KNEES[M.who] || 0) * sm(t, .28, .46) * (1 - sm(t, 1.75, 2.1)); if (kn) { turn('LeftUpLeg', UP, -kn); turn('RightUpLeg', UP, kn); }
      // he feels for what he has lost, puts it on, then pats the snow off himself
      const g = L?.off ? sm(t, .85, 1.15) * (1 - sm(t, 2.0, 2.2)) : 0; if (g > 0) { const on = sm(t, 1.3, 1.62), k = L.K.part ? headAt(b, .10, .16).clone() : headAt(b, -.1, .1).add(a.set(L.at.x, L.at.y, L.at.z).applyAxisAngle(UP, yaw0())).clone(); a.copy(L.p); a.y += .03; const reach = a.distanceTo(b.setFromMatrixPosition(bone('RightArm').matrixWorld)); if (reach > .75) a.sub(b).multiplyScalar(.75 / reach).add(b); a.lerp(k, on); a.addScaledVector(ax, -.12 * Math.sin(on * Math.PI)); R.hand('Right', a.clone(), { k: g, at: 'palm' }); L.back = sm(t, 1.12, 1.26) + sm(t, 1.62, 1.85); if (t > 1.9) { L.off = false; L.back = 0; L.k = .7; } }
      const p0 = sm(t, HIT.pat[0], HIT.pat[0] + .15) * (1 - sm(t, HIT.pat[1] - .1, HIT.pat[1] + .1)); if (p0 > 0) { const beat = Math.sin((t - HIT.pat[0]) * 24), i = Math.floor((t - HIT.pat[0]) * 24 / 6.283); for (const l of ['Right', 'Left']) { const s = l === 'Right' ? -1 : 1; a.setFromMatrixPosition(bone(l + 'UpLeg').matrixWorld).addScaledVector(ax, s * (.17 + .06 * Math.max(0, beat * s))).addScaledVector(ahead(c), -.07); a.y -= .06 + .05 * beat * s; R.hand(l, a.clone(), { k: p0, at: 'palm' }); } if (i > H.step) { H.step = i; say(B.root, 'fo_pat', .4, 1.3); spray(a.setFromMatrixPosition(bone('Hips').matrixWorld).addScaledVector(ahead(c), -.15).clone(), 5, 1.2); } } }
    // crossly: the hand pushes back what sits askew; whoever has no clip of a fist gets one from the rig
    if (H.phase === 'cross') { if (L?.k > 0) { const g = sm(t, .05, .28) * (1 - sm(t, .5, .72)); if (H.g === null || !H.g) R.hand('Right', headAt(a, .09, .17).addScaledVector(ax, -.07).clone(), { k: g, at: 'tip' }); L.k = Math.min(L.k, 1 - sm(t, .28, .46)); }
      // after a light one he snatches it back at once
      if (H.g === null && L?.off) { const g = sm(t, 0, .2) * (1 - sm(t, .6, .75)), on = sm(t, .32, .55); a.copy(L.p); b.setFromMatrixPosition(bone('RightArm').matrixWorld); const l = a.distanceTo(b); if (l > .62) a.sub(b).multiplyScalar(.62 / l).add(b); headAt(c, 0, .1); b.setFromMatrixPosition(L.head.matrixWorld).add(qv.set(L.at.x, L.at.y - .1, L.at.z).applyAxisAngle(UP, yaw0())); a.lerp(b, on); R.hand('Right', a.clone(), { k: g, at: 'palm' }); L.back = sm(t, .12, .3) + sm(t, .5, .68); }
      if (H.g === '') { const g = sm(t, L ? .6 : .05, L ? .8 : .3) * (1 - sm(t, HIT.fist - .15, HIT.fist + .05)); headAt(a, -.02 + .06 * Math.sin(t * 26), .33).addScaledVector(ax, -.24); R.hand('Right', a.clone(), { k: g, at: 'fist' }); for (const [x, q] of curl) { bent.push([x, x.quaternion.clone()]); x.quaternion.slerp(q, g); } } if (H.g === null || H.g === '') turn('Head', UP, .13 * Math.sin(t * 15) * sm(t, .1, .3) * (1 - sm(t, .6, .75))); }
    B.root.updateMatrixWorld(true); thing(dt);
  };
  // what he stands with while he is cross: a clip that goes on by itself, not his walk
  const rested = () => (o.loops || []).find(k => A[k] && !/walk|run|flee/.test(k)) || H.wish;
  M.struck = { get phase() { return H ? H.kind + ' ' + H.phase : ''; }, get thing() { return L; }, get ready() { return ready; } };
  return M;
}
