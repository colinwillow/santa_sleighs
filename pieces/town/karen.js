// THE CONVERSATION (docs/TASKS.md, Colin, Dec 26: "she's talking your ear off and you kind of drown her out, you're sort of talking to yourself, but then it tunes back in"). Karen stands in his drive when he comes out for the first time.
//   const K = await karen(S, r, cam, H, { TW, G, now });  K.before(dt) before H.step, K.step(dt) after it.  now: begin at once (?karen=1). A tap ends it. It never plays twice by itself.
// She points at the plow: TW.plowJob() is called once (STREET's), then he is the player's again without a cut and she stays and watches.
// HER BODY is a stand-in (people/karen.py). Colin's model: a row in WHO (santa/body.js), its name in HER.who, stand: false. tall and lean are the two numbers of her figure; the camera finds both heads by itself.
import * as T from 'three';
import { person, wrap } from '../corner/people/person.js';
import { rig } from '../corner/santa/rig.js';
import { studio, say, EAR } from '../../assets/sound.js';
import { jaw } from '../../assets/garage/mouth.js';
import { mug, curlers, glasses, mouth, dog, cookie, scuttler } from './karen_things.js';
import { GX } from './plan.js';
const q = new URLSearchParams(location.search), num = (k, d) => q.has(k) ? +q.get(k) : d;
// tall: 1 = 2.05 m with the curlers. lean: how far she bends over to him at most (radians). far: metres between the two. Try: ?tall=.8&lean=.1
export const HER = { who: 'karen', stand: true, tall: num('tall', 1.18), lean: num('lean', .55), far: 1.42, /* the dog in the opening of her coat, seen from Spine2; her left hand under it, seen from the dog */ dog: [.095, -.085, .165], palm: [.005, -.135, .045] };
export const HIM = [GX, .85];
// HER LINES (audio/kn_*.mp3): [file, from, to in seconds]. a: the garbage cans; b: since Tuesday; e: the endless one; c: which you said you'd do last week ... the street; d: the plow, Nick. A new take: change its row, everything else follows.
// walter: seconds into b where she gets to Walter; dull: seconds into e where he stops listening; can: "so can you" in c
export const HERS = { a: ['kn_1', 0, 4.80], b: ['kn_2', 0, 9.28], e: ['kn_3', 0, 24.05], c: ['kn_4', 0, 4.95], d: ['kn_5', .10, 2.16], walter: 3.95, dull: 3.6, can: 2.5 };
// Santa's lines (audio/sv2_*.mp3) and how long they are
const HIS = { morning: ['sv2_ka_1', .96], machine: ['sv2_ka_2', 5.36], cookie: ['sv2_ka_3', 1.92], hm: ['sv2_ka_4', .56], yeah: ['sv2_ka_5', 1.92] };
// where she points: the garbage cans, Walter's house, the road, the plow (kept up to date)
const AT = { cans: [3.4, .5, -4.4], walter: [12, 2.4, 2], road: [-3.5, 0, -9], plow: [-8, 1.6, -7.7] };
const sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// when everything happens, out of the lengths of the lines
export function plan(C) {
  const L = k => C[k][2] - C[k][1], t = {}; t.a = 1.0; t.morning = t.a + L('a') + .25; t.b = t.morning + HIS.morning[1] + .10; t.walter = t.b + C.walter; t.e = t.b + L('b') + .10; t.dull = t.e + C.dull; t.machine = t.dull + 4.0; t.cookie = t.machine + HIS.machine[1] + 1.9; t.eat = t.cookie + 1.1; t.bite = t.eat + 1.25; t.runs = t.bite + .8; t.snap = t.runs + 1.75; t.c = t.snap; t.can = t.c + C.can; t.hm = t.c + L('c') + .30; t.d = t.hm + HIS.hm[1] + .20; t.plow = t.d + .5; t.yeah = t.d + L('d') + .25; t.hand = t.yeah + 1.1; t.end = t.yeah + HIS.yeah[1];
  // what is heard of her when: [second, line, from, to]. The endless one is cut off in the middle by her own next sentence
  const seg = ['a', 'b', 'e', 'c', 'd'].map(k => [t[k], k, C[k][1], k === 'e' ? Math.min(C.e[2], C.e[1] + t.snap - t.e) : C[k][2]]);
  // what her body does: [second, clip, how far she leans over, what the mug points at]. Never the same twice running
  const does = [[0, 'k_shift', .15], [t.a - .1, 'k_t0', .35], [t.a + L('a') - 1.75, 'k_point', .15, 'cans'], [t.morning - .1, 'k_shift', .3], [t.b, 'k_shake', .5], [t.b + 1.7, 'k_ang', 1], [t.walter, 'k_dis', .3, 'walter'], [t.walter + 2.2, 'k_secret', .8], [t.e, 'k_t3', 1], [t.dull - .2, 'k_t2', .45], [t.dull + 3.6, 'k_arg', .55], [t.machine + 4.6, 'k_secret', .9], [t.eat - .2, 'k_what', .2], [t.bite - .1, 'k_t1', .5], [t.c + .1, 'k_t0', .7], [t.can, 'k_t3', 1], [t.hm - 1.0, 'k_dis', .5, 'road'], [t.hm, 'k_shift', .85], [t.d - .1, 'k_point', .25, 'plow'], [t.yeah + .3, 'k_shift', .3]];
  // the camera: [second, what it looks for, how long it takes to get there]
  const film = [[0, 'wide', 1.7], [t.a + 1.6, 'two', 2.4], [t.b + 1.0, 'near', 1.6], [t.dull + .3, 'dog', 3.0], [t.cookie - 3.4, 'beard', 2.8], [t.bite + .15, 'two', 1.5], [t.hm + .2, 'plow', 1.1]];
  return { t, seg, does, film };
}
export async function karen(S, r, cam, H, { TW, G, now }) {
  const { P, M, C, I } = H, B = H.B, { t: W, seg, does, film } = plan(HERS), her = [HIM[0], HIM[1] - HER.far], k1 = HER.tall, gy = S.ground(...her);
  const p = await person(S, HER.who, { at: [her[0], gy, her[1]], yaw: 0, loops: ['k_shift'], pace: 1, fade: .45, fast: { k_point: .3, k_what: .3 } }), R = rig(p.B), RS = rig(B), bone = (X, n) => X.bones['mixamorig_' + n]; if (k1 !== 1) p.B.root.scale.setScalar(k1);
  // how a bone stood when the body was made: what hangs on it is told in those axes
  const restQ = (X, b) => { const s = X.skin.skeleton, i = s.bones.indexOf(b), o = new T.Quaternion(); new T.Matrix4().copy(s.boneInverses[i]).invert().decompose(V(), o, V()); return o; }, local = (X, b) => restQ(X, b.parent).invert().multiply(restQ(X, b));
  const st = new T.Group(), kids = [], v = V(), v2 = V(), v3 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), UP = V(0, 1, 0), one = V(1, 1, 1); S.scene.add(st); const put = (g, big = k1) => { g.matrixAutoUpdate = false; g.scale.setScalar(big); st.add(g); kids.push(g); return g; };
  const Hd = bone(p.B, 'Head'), Hq = restQ(p.B, Hd).invert(), chest = bone(p.B, 'Spine2'), Cq = restQ(p.B, chest).invert(), MU = put(mug(S.mats)), DG = dog(S.mats), RU = scuttler(S.mats), CK = put(cookie(S.mats), 1); put(DG.body); put(DG.head); for (const g of [RU.body, ...RU.legs]) { put(g, 1); g.visible = false; }
  const hair = HER.stand ? [put(curlers(S.mats)), put(glasses(S.mats))] : [], MO = HER.stand ? put(mouth(S.mats)) : null;
  const frame = (b, inv, o) => { b.matrixWorld.decompose(o.p, o.q, v3); o.q.multiply(inv); return o; }, F1 = { p: V(), q: new T.Quaternion() }, F2 = { p: V(), q: new T.Quaternion() }, F3 = { p: V(), q: new T.Quaternion() }, on = (g, f, d, turn) => { v.set(...d).multiplyScalar(k1).applyQuaternion(f.q).add(f.p); q1.copy(f.q); if (turn) q1.multiply(turn); g.matrix.compose(v, q1, g.scale); g.matrixWorldNeedsUpdate = true; };
  // fingers round the mug
  const grip = []; for (const [f, L] of [['Index', [.95, .85, .5]], ['Middle', [1.0, .9, .5]], ['Ring', [1.05, .95, .5]], ['Pinky', [1.1, .95, .5]], ['Thumb', [.05, .35, .35]]]) for (let i = 1; i < 4; i++) { const b = bone(p.B, 'RightHand' + f + i); if (b) grip.push([b, local(p.B, b).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -L[i - 1]))]); }
  // the stand-in's chin goes down with her voice: [corner, how much, x, y, z]
  const chin = HER.stand ? [p.B.skin, p.B.kit?.ink].filter(Boolean).map(m => { const i = m.skeleton.bones.indexOf(Hd), to = new T.Matrix4().multiplyMatrices(m.skeleton.boneInverses[i], m.bindMatrix), A = m.geometry.attributes.position, d = V(0, -1, 0).applyMatrix3(new T.Matrix3().setFromMatrix4(to.clone().invert())), l = []; for (let k = 0; k < A.count; k++) { v.fromBufferAttribute(A, k).applyMatrix4(to); const w = sm(-v.y, .004, .030) * (1 - sm(-v.y, .15, .19)) * sm(v.z, .0, .07) * (1 - sm(Math.abs(v.x), .075, .11)); if (w > .01) l.push([k, w, A.getX(k), A.getY(k), A.getZ(k)]); } return { A, d, l }; }) : []; let jawAt = 0;
  const talkJaw = k => { k = Math.round(k * 24) / 24; if (k === jawAt) return; jawAt = k; for (const { A, d, l } of chin) { for (const [i, w, x, y, z] of l) A.setXYZ(i, x + d.x * w * k * .024, y + d.y * w * k * .024, z + d.z * w * k * .024); A.needsUpdate = true; } };
  S.heavy && (S.heavy.karen = [her[0], her[1], 1.6, 21000, 24]);

  // further off: no ink lines, no glasses, no mug to speak of (half her triangles, a third of her draws)
  const small = kids.filter(g => ![RU.body, ...RU.legs, CK, MO].includes(g)).flatMap(g => { const l = []; g.traverse(m => { if (m.isMesh) l.push(m); }); return g === hair[1] ? l : l.slice(1); }); let off = false; const thin = v => { if (v === off) return; off = v; for (const m of small) m.visible = !v; if (p.B.kit?.ink) p.B.kit.ink.visible = !v; };

  // ---- sound. Her voice has a way of its own to the loudspeaker, so that it alone goes under water; the street only gets quieter
  const buf = {}; let bus = null, low = null, env = {}, live = [], asked = false, soft = 0;
  async function load() { const s = studio(); if (!s || asked) return; asked = true; const ac = s.ac, c = ac.createDynamicsCompressor(); c.connect(ac.destination); bus = ac.createGain(); bus.gain.value = .8; bus.connect(c); low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 20000; low.Q.value = .4; const g = low.out = ac.createGain(); low.connect(g); g.connect(bus);
    await Promise.all([...['a', 'b', 'e', 'c', 'd'].map(k => [k, HERS[k][0]]), ...Object.entries(HIS).map(([k, l]) => [k, l[0]])].map(async ([k, f]) => { try { const a = await fetch(s.url(f)); if (a.ok) buf[k] = await ac.decodeAudioData(await a.arrayBuffer()); } catch (e) { /* stays silent */ } }));
    for (const k of 'abecd') if (buf[k]) { const d = buf[k].getChannelData(0), n = Math.floor(buf[k].sampleRate / 30), l = Math.floor(d.length / n), e = env[k] = new Float32Array(l); let top = 1e-4; for (let i = 0; i < l; i++) { let x = 0; for (let h = 0; h < n; h += 4) x += d[i * n + h] ** 2; e[i] = Math.sqrt(x / n * 4); top = Math.max(top, e[i]); } for (let i = 0; i < l; i++) e[i] = Math.min(1, e[i] / top * 1.7); } loaded = true; }
  let loaded = false; const play = (k, to, from = 0, len, vol = 1) => { const s = studio(); if (!s || !buf[k] || !bus) return; const n = s.ac.createBufferSource(), g = s.ac.createGain(); n.buffer = buf[k]; g.gain.value = vol; n.connect(g); g.connect(to === 'her' ? low : bus); if (len) n.start(0, from, len); else n.start(0, from); live.push({ n, g, k }); n.onended = () => { live = live.filter(x => x.n !== n); }; };
  const cut = (all = true) => { const s = studio(); if (!s) return; for (const x of live) { if (!all && !HERS[x.k]) continue; x.g.gain.setTargetAtTime(0, s.ac.currentTime, .03); try { x.n.stop(s.ac.currentTime + .15); } catch (e) { /* over already */ } } };
  // dull: 0 clear, 1 under water. It sinks in two seconds and comes back at once
  const water = (k, quick) => { if (k === soft) return; const was = soft; soft = k; const s = studio(); if (!s || !low) return; const now = s.ac.currentTime, c = quick || k < was ? .012 : .06; low.frequency.setTargetAtTime(20000 * Math.pow(320 / 20000, Math.pow(k, .55)), now, c); low.out.gain.setTargetAtTime(1 - .25 * k, now, c); s.out.gain.setTargetAtTime(.8 * (1 - .72 * k), now, c); };

  // ---- where it stands
  let calm0 = false, mode = 'wait', t = 0, seen = 0, said = 0, doing = 0, mum = false, called = false, out = 9, bite = 0, held = false, first = 0, clock = 0, lean = .1, talk = 0, pt = 0, twist = 0, idle = 6, freed = 0, look = 'her', near = 0; const aimAt = V(), hold = V(), J = { long: 0 }, seenCam = { p: V(), q: new T.Quaternion() };
  const css = document.createElement('style'); css.textContent = 'body[data-karen] :is(.gl,.wring,#mn-b,#fps){opacity:0!important;visibility:hidden!important;pointer-events:none!important}'; document.head.append(css);
  // a tap ends it. The very first touch only opens the sound, and she begins again
  addEventListener('pointerup', () => { if (mode !== 'scene' || clock < .7) return; if (!heardBy() && EAR.on && !first) { first = 1; return; } skip(); }, true); const heardBy = () => !!studio() && asked;
  const hand0 = H.hand; H.hand = () => mode === 'scene' || !!hand0?.();
  const read = I.read; I.read = dt => { read(dt); if (mode !== 'scene' && freed <= 0) return; I.jump = I.slide = I.sprint = false; I.roll = I.flick = null; I.up = I.upEnd = I.down = I.downEnd = 0; I.yaw = 0; if (mode !== 'scene') return; I.x = I.y = 0;
    // he goes to his place on his own feet
    const dx = HIM[0] - P.pos.x, dz = HIM[1] - P.pos.z, d = Math.hypot(dx, dz); if (d > .12 && t < 2.5) { const c = Math.cos(C.yaw), s = Math.sin(C.yaw), k = Math.min(.55, .2 + d * .5) / d; I.x = (dx * c - dz * s) * k; I.y = (dx * s + dz * c) * k; } };
  const begin = () => { if (mode !== 'scene') calm0 = S.calm; mode = 'scene'; t = clock = 0; said = doing = bite = 0; mum = false; seenCam.at = false; document.body.dataset.karen = '1'; if (window.VOICE) window.VOICE.hush = ['start', 'idle', 'hello']; load(); };
  const plowJob = () => { if (called) return; called = true; const f = TW.plowJob; if (f) f.call(TW); else TW.car?.D?.A?.act('beacon', true); };
  const over = quick => { mode = 'watch'; out = 0; J.long = quick ? .8 : 1.4; seenCam.p.copy(cam.position); seenCam.q.copy(cam.quaternion); S.calm = calm0; delete document.body.dataset.karen; if (window.VOICE) window.VOICE.hush = null; freed = .25; water(0, true); const a = AT.plow; C.face(Math.atan2(P.pos.x - a[0], P.pos.z - a[2])); C.snap(P); CK.visible = false; MJ?.set(0, 0); mum = false; };
  const skip = () => { cut(); plowJob(); t = W.hand; doing = does.length - 1; p.go('k_shift'); RU.body.visible = RU.legs[0].visible = RU.legs[1].visible = false; over(true); };

  // ---- him: his head follows what he thinks, his hand takes the cookie
  let MJ = null; const sh = bone(B, 'Head'), Sq = restQ(B, sh).invert(), soften = ['Spine2', 'Neck', 'Head'].map(n => ({ b: bone(B, n), q: new T.Quaternion() })), him = { yaw: 0, pit: 0 }, spot = V(), lips = V(), face = V(), tip = V();
  // a turn in the world for one bone
  const turn = (b, w) => { b.parent.getWorldQuaternion(q2); q3.copy(q2).invert().multiply(w).multiply(q2); b.quaternion.premultiply(q3); b.updateMatrixWorld(true); };
  // the face of this head towards a point: k 0..1, most: radians
  const toward = (b, inv, to, k, most) => { b.getWorldQuaternion(q1).multiply(inv); v.set(0, 0, 1).applyQuaternion(q1); b.getWorldPosition(v2); v2.subVectors(to, v2).normalize(); q1.setFromUnitVectors(v, v2); const a = 2 * Math.acos(clamp(Math.abs(q1.w), 0, 1)), f = a > 1e-4 ? Math.min(a * k, most) / a : 0; q3.identity().slerp(q1, f); turn(b, q3.clone()); };
  const pose0 = M.pose; M.pose = dt => {
    if (held) { for (const s of soften) s.b.quaternion.copy(s.q); held = false; } pose0(dt); if (mode !== 'scene' && out > 1.5) return; held = true; for (const s of soften) s.q.copy(s.b.quaternion); const on = mode === 'scene' ? 1 : 1 - sm(out, 0, 1.2);
    // awake: he looks up at her. Gone: straight through her, chin sinking; then down at the cookie
    const yaw = look === 'her' ? 0 : look === 'far' ? .16 * Math.sin(t * .5) - .22 : .20, pit = look === 'her' ? -.10 - .16 * (k1 - .8) : look === 'far' ? .16 : .34; him.yaw = damp(him.yaw, yaw, 3.5, dt); him.pit = damp(him.pit, pit + (mum && bite > 0 ? .05 * Math.sin(t * 13) : 0), look === 'her' ? 6 : 3, dt); const a = P.yaw + Math.PI / 2; v.set(Math.sin(a), 0, Math.cos(a));
    q1.setFromAxisAngle(v3.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)), him.pit * on * .5); q3.setFromAxisAngle(UP, him.yaw * on * .5); const w = q3.clone().multiply(q1); turn(soften[1].b, w); turn(soften[2].b, w);
    // from foot to foot
    turn(soften[0].b, q1.clone().setFromAxisAngle(v3.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), .045 * Math.sin(t * .85) * on));
    if (!MJ) return; sh.updateMatrixWorld(true); const x = t - W.eat, k = sm(x, 0, .55) * (1 - sm(x, 1.75, 2.5)); MJ.lips(lips, face); spot.set(-.085, -.135, MJ.front(-.085, -.135) + .030).applyMatrix4(sh.matrixWorld).addScaledVector(B.beard, .5).addScaledVector(face, .075);
    if (mode === 'scene' && k > .002) { tip.copy(spot).lerp(lips, sm(x, .7, 1.2)); tip.addScaledVector(face, .012 + .05 * Math.sin(Math.PI * sm(x, .62, 1.2))); RS.hand('Right', tip, { k, at: 'tip', palm: v2.copy(face).negate(), lean: 0 }); }
    MJ.set(mode === 'scene' ? sm(x, .95, 1.2) * (1 - sm(x, 1.25, 1.36)) : 0, mode === 'scene' && x > 1.36 && x < 4.4 ? .5 + .5 * Math.sin((x - 1.36) * 11.5) : 0);
    // the cookie: stuck in his beard, then between his fingers, then gone
    CK.visible = mode === 'scene' && x < 1.27; if (CK.visible) { sh.getWorldQuaternion(q1).multiply(Sq); const g = sm(x, .55, .62); v.copy(spot); if (g) { RS.at('Right', 'tip', v3); v.lerp(v3.addScaledVector(face, .012), g); } CK.matrix.compose(v, q1.multiply(q3.setFromAxisAngle(v2.set(1, 0, 0), -.6 * (1 - g))).multiply(q3.setFromAxisAngle(v2.set(0, 0, 1), .5)), one); CK.matrixWorldNeedsUpdate = true; } };

  // ---- the camera. Every shot is found anew in every frame out of where the two heads are
  const hs = V(), hk = V(), wish = { e: V(), l: V() }, last = { e: V(), l: V() }, m4 = new T.Matrix4(); let set = false;
  const heads = dt => { bone(B, 'Head').getWorldPosition(v).y += .12; Hd.getWorldPosition(v2).y += .14 * k1; if (!set) { hs.copy(v); hk.copy(v2); set = true; } const k = 1 - Math.exp(-2.2 * dt); hs.lerp(v, k); hk.lerp(v2, k); };
  const SIDE = V(.89, 0, .456), RIGHT = V(.456, 0, -.89), NEAR = V(.80, 0, .60), NEAR2 = V(.60, 0, -.80), shots = {
    // both, the street with the plow behind them. Upright: his head at -m and hers at m of the half width (so the closer the heads, the closer the camera), her curlers just under the top edge, from the knees up. room = air beside the heads when the phone lies on its side
    two(o, room = .62, to = .5, m = .64, off = .11) { const e = cam.projectionMatrix.elements, top = Math.max(hs.y + .14, hk.y + .27 * k1);
      if (innerWidth > innerHeight) { const wide = Math.abs(v.subVectors(hs, hk).dot(RIGHT)) / 2, d = Math.max((wide + room) * e[0], 1.02 * (room / .62) * e[5], (top - hs.y + 1.35) / 1.8 * e[5]); o.l.lerpVectors(hs, hk, to); o.l.y = top - .86 * d / e[5]; o.e.copy(o.l).addScaledVector(SIDE, d); o.e.y = o.l.y; return o; }
      v.subVectors(hk, hs).multiplyScalar(.5); const X = Math.max(.34, Math.abs(v.dot(NEAR2))), Z = -v.dot(NEAR), d = X * e[0] / m; o.l.addVectors(hs, hk).multiplyScalar(.5).addScaledVector(NEAR2, (off - m * Z) / e[0] + off * d / e[0]); o.l.y = top - .84 * d / e[5]; o.e.copy(o.l).addScaledVector(NEAR, d); o.e.y = Math.max(o.l.y, 1.3 + gy); return o; },
    wide: o => shots.two(o, .62, .5, .47, .04),
    // she and what she points at
    plow: o => shots.two(o, .80, .68, .44, .10),
    near: o => shots.two(o, .50, .52, .62, .10),
    // the dog between him and her
    dog(o) { o.l.setFromMatrixPosition(DG.head.matrix); o.l.y += .0; o.e.copy(o.l).add(v.set(.62, .10, .70).multiplyScalar(innerWidth > innerHeight ? .62 : .72)); return o; },
    beard(o) { sh.getWorldPosition(o.l); o.l.y -= .10; o.l.z -= .16; o.l.x += .03; o.e.copy(o.l).add(v.set(.55, .06, -.78).multiplyScalar(innerWidth > innerHeight ? .72 : .95)); return o; } };
  const see = (o, n) => shots[n](o), a1 = { e: V(), l: V() };
  const place0 = C.place, inside0 = C.inside, veil0 = C.veil; C.inside = P1 => mode === 'scene' ? false : inside0(P1); C.veil = (P1, dt) => mode === 'scene' || out < 1.2 ? 0 : veil0(P1, dt);
  C.place = (P1, dt) => {
    if (mode !== 'scene' && out > J.long) return place0(P1, dt);
    if (mode === 'scene') { C.lens(innerWidth, innerHeight); heads(dt); let i = 0; while (i + 1 < film.length && t >= film[i + 1][0]) i++; const f = film[i], k = sm(t, f[0], f[0] + f[2]); see(wish, f[1]); if (i) { see(a1, film[i - 1][1]); wish.e.lerpVectors(a1.e, wish.e, k); wish.l.lerpVectors(a1.l, wish.l, k); } cam.position.copy(wish.e); cam.position.y = Math.max(cam.position.y, S.ground(cam.position.x, cam.position.z) + .4); cam.up.copy(UP); cam.lookAt(wish.l);
      // from where the player's camera was, once
      if (!i && k < 1) { if (!seenCam.at) { const e = wish.e.clone(), g = wish.l.clone(); place0(P1, dt); seenCam.p.copy(cam.position); seenCam.q.copy(cam.quaternion); seenCam.at = true; C.lens(innerWidth, innerHeight); cam.position.copy(e); cam.up.copy(UP); cam.lookAt(g); } cam.position.lerpVectors(seenCam.p, wish.e, k); cam.quaternion.slerpQuaternions(seenCam.q, q1.copy(cam.quaternion), k); } cam.updateMatrixWorld(); return; }
    place0(P1, dt); const k = sm(out, 0, J.long); cam.position.lerp(seenCam.p, 1 - k); cam.quaternion.slerp(seenCam.q, 1 - k); cam.updateMatrixWorld(); };

  // ---- her
  const mine = [...['Spine', 'Spine1', 'Spine2', 'Neck', 'Head'].map(n => bone(p.B, n)), ...grip.map(g => g[0])].map(b => ({ b, q: b.quaternion.clone() })); let kept = false; const target = V(), shoulder = V(), dir = V(), fist = V(), eyes = V();
  const body = dt => {
    if (kept) for (const m of mine) m.b.quaternion.copy(m.q); p.step(dt); kept = true; for (const m of mine) m.q.copy(m.b.quaternion);
    const now = does[doing], job = K.job || (mode === 'scene' || t < W.hand + 1.4 ? now : null), L = job ? job[2] : .12 + .1 * Math.sin(idle), pts = job?.[3]; lean = damp(lean, L, 3.2, dt); pt = damp(pt, pts ? 1 : 0, pts ? 9 : 5, dt); if (pts) target.set(...AT[pts]); if (mode === 'scene') p.yaw = damp(p.yaw, pts ? clamp(wrap(Math.atan2(target.x - p.pos.x, target.z - p.pos.z)) * .42, -1.05, .85) : 0, 4.5, dt);
    // which way, seen from her: her right arm goes far out and back on its own side, a little across her on the other
    const yaw = p.yaw, az = clamp(wrap(Math.atan2(target.x - p.pos.x, target.z - p.pos.z) - yaw), -2.1, .75); twist = damp(twist, pts ? clamp(az * .4, -.7, .3) : 0, 5, dt);
    const e = talk = K.job ? Math.max(talk, K.job[4] || 0) : talk, bend = lean * HER.lean, side = v3.set(Math.cos(yaw), 0, -Math.sin(yaw)).clone(), S1 = mine.slice(0, 5).map(m => m.b), beat = .035 * e * Math.sin(clock * 7.3) + .02 * e;
    for (let i = 0; i < 3; i++) turn(S1[i], q1.clone().setFromAxisAngle(UP, twist / 3).multiply(q3.clone().setFromAxisAngle(side, bend * .27 + beat * .3))); turn(S1[3], q1.setFromAxisAngle(side, bend * .75).clone());
    // her head on him, wherever her back is; at what she points at for a moment
    sh.getWorldPosition(eyes); if (pts) { const d = job[0], w = sm(t, d + .15, d + .5) * (1 - sm(t, d + 1.0, d + 1.5)); if (w > .01) eyes.lerp(v.copy(target).setY(Math.max(1.1, target.y)), w * .8); } toward(S1[4], Hq, eyes, .88, 1.25); turn(S1[4], q1.setFromAxisAngle(side, .07 * e * Math.sin(clock * 9.1) + .05 * e).clone().multiply(q3.setFromAxisAngle(v3.set(Math.sin(yaw), 0, Math.cos(yaw)), .06 * Math.sin(clock * 2.3) * (.4 + e))));
    for (const [b, w] of grip) { b.quaternion.copy(w); } p.B.root.updateMatrixWorld(true);
    // the dog in her coat, trembling, its eyes never off him; her left hand under it
    frame(chest, Cq, F1); on(DG.body, F1, HER.dog, q2.setFromAxisAngle(V(0, 0, 1), -.10)); const tr = Math.sin(clock * 61) * .0022 + Math.sin(clock * 47) * .0016; DG.body.matrix.elements[12] += tr; DG.body.matrix.elements[13] += tr * .5; v.set(0, .045, .008).applyMatrix4(DG.body.matrix); sh.getWorldPosition(v2).y += .02; v2.sub(v).normalize(); q1.setFromUnitVectors(v3.set(0, 0, 1), v2); q1.setFromRotationMatrix(m4.lookAt(v2, v3.set(0, 0, 0), UP)); q1.multiply(q3.setFromAxisAngle(v3.set(0, 0, 1), .10 * Math.sin(clock * .7) + tr * 9)); DG.head.matrix.compose(v, q1, DG.head.scale); DG.head.matrixWorldNeedsUpdate = true;
    F2.q.setFromRotationMatrix(m4.extractRotation(DG.body.matrix)); v.set(...HER.palm).applyMatrix4(DG.body.matrix); R.hand('Left', v, { k: 1, at: 'palm', palm: v2.set(-.15, .75, -.62).applyQuaternion(F2.q), fingers: v3.set(-1, .12, .12).applyQuaternion(F2.q) });
    // the mug: upright in whatever the hand is doing, or stretched out at something
    bone(p.B, 'RightArm').getWorldPosition(shoulder); R.at('Right', 'fist', fist); const el = clamp(Math.atan2(target.y - shoulder.y, Math.hypot(target.x - shoulder.x, target.z - shoulder.z)), -.45, .42), aa = yaw + az; dir.set(Math.sin(aa) * Math.cos(el), Math.sin(el), Math.cos(aa) * Math.cos(el)); const jab = pts ? .05 * Math.max(0, Math.sin((t - (job || now)[0]) * 9)) * sm(t, (job || now)[0] + .3, (job || now)[0] + .5) * (1 - sm(t, (job || now)[0] + 1.1, (job || now)[0] + 1.4)) : 0; v.copy(shoulder).addScaledVector(dir, (pts === 'plow' ? .60 + jab : .54 + jab) * k1); fist.lerp(v, pt); const tilt = v2.copy(UP).addScaledVector(dir, .28 * pt + .08 * Math.sin(clock * 2.9) * (1 - pt)).normalize().clone();
    R.hand('Right', fist, { k: 1, at: 'fist', along: tilt }); R.at('Right', 'fist', v); q1.setFromUnitVectors(UP, tilt); q3.setFromAxisAngle(UP, yaw); MU.matrix.compose(v, q1.multiply(q3), MU.scale); MU.matrixWorldNeedsUpdate = true;
    frame(Hd, Hq, F3); for (const g of hair) on(g, F3, [0, 0, 0]); if (MO) { const o = clamp(talk * 1.3 - .12, 0, 1); talkJaw(o); MO.visible = o > .08; MO.scale.set(k1 * (.72 + .28 * o), k1 * Math.max(.02, o * .72), k1); on(MO, F3, [0, .001, .1585]); } };
  // how loud she is at this moment, also when nothing is heard
  const loud = () => { for (const [a, k, f0, f1] of seg) if (t >= a && t < a + f1 - f0) { const x = f0 + t - a; return env[k] ? env[k][Math.min(env[k].length - 1, x * 30 | 0)] : .55 + .45 * Math.sin(x * 15) * Math.sin(x * 4.1 + 1); } return 0; };
  // ---- it crosses the road behind her, once
  const runs = dt => { const x = (t - W.runs) / 1.6, on1 = x > 0 && x < 1 && mode === 'scene'; for (const g of [RU.body, ...RU.legs]) g.visible = on1; if (!on1) return; /* out of the dark on her side of the picture, behind her, past the two of them and gone behind him */ const z = -6.2 + 5.6 * x, X = -3.7 - 2.3 * x + .2 * Math.sin(x * 9), a = Math.atan2(-2.3 + 1.8 * Math.cos(x * 9), 5.6), y = S.ground(X, z) + .02 * Math.abs(Math.sin(t * 38)); q1.setFromAxisAngle(UP, a); RU.body.matrix.compose(v.set(X, y, z), q1, one); RU.body.matrixWorldNeedsUpdate = true; RU.legs.forEach((g, i) => { const s = Math.sin(t * 38 + i * Math.PI); g.matrix.compose(v.set(X, y + Math.max(0, s) * .03, z), q1.setFromAxisAngle(UP, a + .26 * Math.cos(t * 38 + i * Math.PI)), one); g.matrixWorldNeedsUpdate = true; }); };
  const once = (n, f) => { if (t >= W[n] && !(J[n] >= t)) { if (!J[n]) { J[n] = 1e9; f(); } } }, clear = () => { for (const n in W) delete J[n]; };
  const K = { p, HER, W, things: st, get t() { return t; }, set t(x) { t = x; }, get mode() { return mode; }, begin() { clear(); begin(); }, skip, wants: true, AT, /* the plowing (plowjob.js) borrows her: home = she stands somewhere else and is turned by others; job = [since when, clip, how far she leans, what in AT the mug points at, how loud she talks 0..1] */ home: false, job: null,
    before(dt) { freed = Math.max(0, freed - dt); if (!asked && studio()) load(); if (mode === 'wait') { if (now || (P.pos.z < 1.7 && P.pos.z > -7 && !S.indoors && Math.abs(P.pos.x - HIM[0]) < 6 && P.grounded && G.Q.gate > .9)) K.begin(); return; } out += dt; if (mode !== 'scene') return; S.calm = true; if (TW.car) { const a = TW.car.D.J.pos; /* its blade, not its middle: there the camera sees her arm beside her coat */ AT.plow = [a.x + 6, a.y + 4.4, a.z - .6]; }
      // the first touch has opened the sound: from the beginning, now that one can hear her
      clock += dt; if (first === 1 && loaded) { first = 2; cut(); water(0, true); K.begin(); return; } if (first === 2 || loaded || !studio() || clock > 2.5) t += dt; const want = Math.PI; if (t > .6) P.yaw += clamp(wrap(want - P.yaw), -3 * dt, 3 * dt);
      while (said < seg.length && t >= seg[said][0]) { const [, k, a, b] = seg[said++]; play(k, 'her', a, b - a); } while (doing + 1 < does.length && t >= does[doing + 1][0]) { doing++; const c = does[doing][1]; if (p.now === c) p.A[c].time = 0; p.go(c); }
      water(t < W.dull || t >= W.snap ? 0 : sm(t, W.dull, W.dull + 2), t >= W.snap); look = t < W.dull + .6 || t >= W.snap + .25 ? 'her' : t < W.cookie - .4 ? 'far' : 'down'; if (t > W.bite + .9 && t < W.snap + .25) look = 'far';
      once('morning', () => play('morning', 'him')); once('machine', () => { MJ ||= jaw(B); play('machine', 'him', 0, 0, 1.15); }); once('cookie', () => play('cookie', 'him', 0, 0, 1.15)); once('bite', () => { bite = 1; mum = true; say(B.root, 'ga_crunch', .9); }); once('runs', () => say(B.root, 'ga_chew', .7)); once('snap', () => { mum = false; cut(false); }); once('hm', () => play('hm', 'him')); once('plow', plowJob); once('yeah', () => play('yeah', 'him')); if (t >= W.hand) over(false); },
    step(dt) { const near1 = !S.shut && !S.indoors && (!S.seen || S.seen(p.pos.x, p.pos.z, 1.5)) && Math.hypot(P.pos.x - p.pos.x, P.pos.z - p.pos.z) < 30; st.visible = p.B.root.visible = near1 && G.Q.gate > .02; if (mode === 'wait' && !now) t = 0; if (mode !== 'scene') { clock += dt; idle += dt * .6; t = mode === 'watch' ? t + dt : t;
        // she stays, looks after him, goes from one foot to the other and has something to add now and then, in her hands only
        if (mode === 'watch' && !K.home) { const d = Math.atan2(P.pos.x - p.pos.x, P.pos.z - p.pos.z); if (Math.abs(wrap(d - p.yaw)) > .7 || near) { near = p.face(d, dt, 1.6) > .15; } if (p.now !== 'k_shift' && p.done) p.go('k_shift'); if (p.now === 'k_shift' && t > W.end + 3 && (J.next ??= t + 5) < t) { const l = ['k_shake', 'k_what', 'k_t3', 'k_dis'].filter(n => n !== J.did); p.go(J.did = l[Math.random() * l.length | 0]); J.next = t + 9 + Math.random() * 9; } } }
      if (!st.visible) return; thin(mode !== 'scene' && cam.position.distanceTo(p.pos) > 6); talk = damp(talk, mode === 'scene' || t < W.hand + 1 ? loud() : 0, 22, dt); body(dt); runs(dt); } };
  CK.visible = false; if (now) begin(); K.step(0); return K;
}
