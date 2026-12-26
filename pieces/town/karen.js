// THE CONVERSATION (docs/TASKS.md, Colin, Dec 26: "she's talking your ear off and you kind of drown her out, you're sort of talking to yourself, but then it tunes back in"). Karen stands in his drive when he comes out for the first time.
//   const K = await karen(S, r, cam, H, { TW, G, now });  K.before(dt) before H.step, K.step(dt) after it.  now: begin at once (?karen=1). It waits for the first tap when there is no sound yet; a finger held down for a second ends it (assets/scene.js). It never plays twice by itself.
// Her friend with the mittens: pal.js.
// She points at the plow: TW.plowJob() is called once (STREET's), then he is the player's again without a cut and she stays and watches.
// HER BODY is Colin's own model (people/karen.py): her mouth opens on a bone `jaw`, her glasses sit on a bone `specs`. tall and lean are the two numbers of her figure; the camera finds both heads by itself.
import * as T from 'three';
import { person, wrap } from '../corner/people/person.js';
import { rig } from '../corner/santa/rig.js';
import { studio, say, EAR } from '../../assets/sound.js';
import { jaw } from '../../assets/garage/mouth.js';
import { film as finger } from '../../assets/scene.js';
import { friend } from './pal.js';
import { mug, dog, cookie, scuttler } from './karen_things.js';
import { fewer } from '../corner/people/fewer.js';
import { GX } from './plan.js';
const q = new URLSearchParams(location.search), num = (k, d) => q.has(k) ? +q.get(k) : d;
// tall: 1 = as he made her, 1.86 m with the curlers. lean: how far she bends over to him at most (radians). far: metres between the two. Try: ?tall=.8&lean=.1
export const HER = { who: 'karen', tall: num('tall', 1), lean: num('lean', .55), far: 1.42, /* her left arm lies across the front of her coat, elbow out; seen from Spine2: the wrist, which way the elbow goes. The dog sits on the forearm: how far along it (0 elbow, 1 wrist), how high, how far forward */ wrist: [-.010, -.215, .300], elbow: [.80, -.45, .10], dog: [.60, .165, .010], /* the hand with the mug stays on its own side: no further to her left, no nearer to her, no lower than this */ mug: [-.215, .335, -.09], /* how far her chin goes down when she is at her loudest (radians). Her glasses slide down her nose while she talks, [metres down, metres out, radians forward], until she pushes them up again with the hand that holds the mug: where that hand goes, seen from the bridge of her nose */ jaw: .20, slip: [.011, .007, .10], push: [-.128, -.062, .045] };
export const HIM = [GX, .85];
// her friend, seen from where he stands, and the small step he makes to get at the cookie
export const PALS = { at: [-.98, -1.14], yaw: .34, step: [-.08, -.34] };
// HER LINES (audio/kn_*.mp3): [file, from, to in seconds]. a: the garbage cans; b: since Tuesday; e: the endless one; c: which you said you'd do last week ... the street; d: the plow, Nick. A new take: change its row, everything else follows.
// up: seconds into a where he says his "Morning", right over her; walter: seconds into b where she gets to Walter; dull: seconds into e where he stops listening; can: "so can you" in c
export const HERS = { a: ['kn_1', 0, 4.80], b: ['kn_2', 0, 9.28], e: ['kn_3', 0, 24.05], c: ['kn_4', 0, 4.95], d: ['kn_5', .10, 2.16], up: .85, walter: 3.95, dull: 2.6, can: 2.5 };
// Santa's lines (audio/sv2_*.mp3) and how long they are
const HIS = { morning: ['sv2_ka_1', .96], machine: ['sv2_ka_2', 5.36], cookie: ['sv2_ka_3', 1.92], hm: ['sv2_ka_4', .56], yeah: ['sv2_ka_5', 1.92] };
// where she points: the garbage cans, Walter's house, the road, the plow (kept up to date)
const AT = { cans: [3.4, .5, -4.4], walter: [12, 2.4, 2], road: [-3.5, 0, -9], plow: [-8, 1.6, -7.7] };
const sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// when everything happens, out of the lengths of the lines
export function plan(C) {
  const L = k => C[k][2] - C[k][1], t = {}; t.a = .35; t.morning = t.a + C.up; t.b = t.a + L('a') + .02; t.walter = t.b + C.walter; t.specs = t.walter + 2.75; t.e = t.b + L('b') + .02; t.dull = t.e + C.dull; t.dog = t.dull - 1.0; t.face = t.dog + 1.4; t.machine = t.dull + .8; t.far = t.machine + 3.9; t.spot = t.machine + HIS.machine[1] - .5; t.back = t.spot + 1.75; t.cookie = t.back + .15; t.step = t.cookie + .5; t.eat = t.cookie + 1.45; t.grab = t.eat + .62; t.close = t.eat + 2.65; t.bite = t.eat + 3.0; t.hm = t.bite + .8; t.snap = t.hm + HIS.hm[1] + .10; t.runs = t.snap + .3; t.c = t.snap; t.can = t.c + C.can; t.d = t.c + L('c') + .12; t.plow = t.d + .5; t.yeah = t.d + L('d') + .12; t.hand = t.yeah + 1.1; t.end = t.yeah + HIS.yeah[1];
  // what is heard of her when: [second, line, from, to]. The endless one is cut off in the middle by her own next sentence
  const seg = ['a', 'b', 'e', 'c', 'd'].map(k => [t[k], k, C[k][1], k === 'e' ? Math.min(C.e[2], C.e[1] + t.snap - t.e) : C[k][2]]);
  // what her body does: [second, clip, how far she leans over, what the mug points at]. Never the same twice running
  const does = [[0, 'k_shift', .15], [t.a - .1, 'k_t0', .35], [t.a + L('a') - 1.75, 'k_point', .15, 'cans'], [t.b, 'k_shake', .5], [t.b + 1.7, 'k_ang', 1], [t.walter, 'k_dis', .3, 'walter'], [t.walter + 2.2, 'k_secret', .8], [t.e, 'k_t3', .8], [t.dull - .2, 'k_t2', .45], [t.dull + 3.6, 'k_arg', .5], [t.spot - .3, 'k_t1', .3], [t.eat - .6, 'k_what', .15], [t.grab + .6, 'k_t2', .25], [t.c + .1, 'k_t0', .7], [t.can, 'k_t3', 1], [t.d - 1.0, 'k_dis', .5, 'road'], [t.d - .1, 'k_point', .25, 'plow'], [t.yeah + .3, 'k_shift', .3]];
  // the camera: [second, what it looks for, how long it takes to get there; 0 = a cut]
  const film = [[0, 'wide', 1.7], [t.a + 1.3, 'two', 2.4], [t.b + 1.0, 'near', 1.6], [t.dog, 'dog', 0], [t.face, 'face', 0], [t.spot, 'mitten', 0], [t.back, 'face', 0], [t.eat - .15, 'grab', 0], [t.grab + .35, 'pal', 0], [t.close, 'face', 0], [t.snap - .05, 'near', 0], [t.d + .1, 'plow', 1.1]];
  return { t, seg, does, film };
}
export async function karen(S, r, cam, H, { TW, G, now }) {
  const { P, M, C, I } = H, B = H.B, { t: W, seg, does, film } = plan(HERS), her = [HIM[0], HIM[1] - HER.far], k1 = HER.tall, gy = S.ground(...her);
  const p = await person(S, HER.who, { at: [her[0], gy, her[1]], yaw: 0, loops: ['k_shift'], pace: 1, fade: .45, fast: { k_point: .3, k_what: .3 } }), R = rig(p.B), RS = rig(B), bone = (X, n) => X.bones['mixamorig_' + n]; if (k1 !== 1) p.B.root.scale.setScalar(k1);
  // how a bone stood when the body was made: what hangs on it is told in those axes
  const restQ = (X, b) => { const s = X.skin.skeleton, i = s.bones.indexOf(b), o = new T.Quaternion(); new T.Matrix4().copy(s.boneInverses[i]).invert().decompose(V(), o, V()); return o; }, local = (X, b) => restQ(X, b.parent).invert().multiply(restQ(X, b));
  const st = new T.Group(), kids = [], v = V(), v2 = V(), v3 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), UP = V(0, 1, 0), one = V(1, 1, 1); S.scene.add(st); const put = (g, big = k1) => { g.matrixAutoUpdate = false; g.scale.setScalar(big); st.add(g); kids.push(g); return g; };
  const Hd = bone(p.B, 'Head'), Hq = restQ(p.B, Hd).invert(), chest = bone(p.B, 'Spine2'), Cq = restQ(p.B, chest).invert(), MU = put(mug(S.mats)), DG = dog(S.mats), RU = scuttler(S.mats), CK = put(cookie(S.mats), 1), PX = [HIM[0] + PALS.at[0], HIM[1] + PALS.at[1]], PA = await friend(S, { at: [PX[0], S.ground(...PX), PX[1]], yaw: PALS.yaw }); put(DG.body); put(DG.head); for (const g of [RU.body, ...RU.legs]) { put(g, 1); g.visible = false; }
  const JW = p.B.bones.jaw, SP = p.B.bones.specs, spec0 = SP && SP.position.clone(); let slid = 0, push = 0;
  const frame = (b, inv, o) => { b.matrixWorld.decompose(o.p, o.q, v3); o.q.multiply(inv); return o; }, F1 = { p: V(), q: new T.Quaternion() }, F2 = { p: V(), q: new T.Quaternion() }, F3 = { p: V(), q: new T.Quaternion() }, on = (g, f, d, turn) => { v.set(...d).multiplyScalar(k1).applyQuaternion(f.q).add(f.p); q1.copy(f.q); if (turn) q1.multiply(turn); g.matrix.compose(v, q1, g.scale); g.matrixWorldNeedsUpdate = true; };
  // fingers round the mug
  const grip = []; for (const [f, L] of [['Index', [.95, .85, .5]], ['Middle', [1.0, .9, .5]], ['Ring', [1.05, .95, .5]], ['Pinky', [1.1, .95, .5]], ['Thumb', [.05, .35, .35]]]) for (let i = 1; i < 4; i++) { const b = bone(p.B, 'RightHand' + f + i); if (b) grip.push([b, local(p.B, b).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -L[i - 1]))]); }
  // her other hand holds on to the dog
  for (const [f, L] of [['Index', [.42, .55, .30]], ['Middle', [.52, .60, .32]], ['Ring', [.62, .66, .34]], ['Pinky', [.72, .70, .36]], ['Thumb', [.10, .20, .20]]]) for (let i = 1; i < 4; i++) { const b = bone(p.B, 'LeftHand' + f + i); if (b) grip.push([b, local(p.B, b).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -L[i - 1]))]); }
  S.heavy && (S.heavy.karen = [her[0], her[1], 1.6, 21000, 24]);

  // further off: no ink lines, no tint in her glasses, no mug to speak of (half her triangles, a third of her draws)
  // once the scene is over both are drawn in fewer triangles, before the first step of his (people/fewer.js)
  const HF = fewer(p.B), PF = fewer(PA.p.B);
  const small = kids.filter(g => ![RU.body, ...RU.legs, CK].includes(g)).flatMap(g => { const l = []; g.traverse(m => { if (m.isMesh) l.push(m); }); return l.slice(1); }); let off = false; const thin = v => { if (v === off) return; off = v; PA.thin(v); for (const m of small) m.visible = !v; if (p.B.kit?.ink) p.B.kit.ink.visible = !v; if (p.B.kit?.glass) p.B.kit.glass.visible = !v; };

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
  let calm0 = false, mode = 'wait', t = 0, seen = 0, said = 0, doing = 0, mum = false, called = false, out = 9, bite = 0, held = false, clock = 0, lean = .1, talk = 0, pt = 0, twist = 0, idle = 6, freed = 0, look = 'her', near = 0; const aimAt = V(), hold = V(), J = { long: 0 }, seenCam = { p: V(), q: new T.Quaternion() }, step1 = PALS.step; let foot = 0, spoke = 0, late = 0;
  const css = document.createElement('style'); css.textContent = 'body[data-karen] :is(.gl,.wring,#mn-b,#fps){opacity:0!important;visibility:hidden!important;pointer-events:none!important}'; document.head.append(css);
  // the first tap opens the sound and she begins; after that only a finger that stays down ends it
  const FI = finger({ on: () => mode === 'scene', skip: () => skip() });
  // a weapon that is still being fetched hangs in his hand until arm.js is there to put it away
  const early = () => { if (mode === 'scene' && !window.ARM) { for (const o of ['Spine2', 'RightHand', 'LeftHand'].flatMap(n => bone(B, n).children)) if (!o.isBone && o.visible && !hid.has(o)) { hid.add(o); o.visible = false; } } else if (hid.size) { for (const o of hid) o.visible = true; hid.clear(); } }, hid = new Set();
  const hand0 = H.hand; H.hand = () => mode === 'scene' || !!hand0?.();
  const read = I.read; I.read = dt => { read(dt); if (mode !== 'scene' && freed <= 0) return; I.jump = I.slide = I.sprint = false; I.roll = I.flick = null; I.up = I.upEnd = I.down = I.downEnd = 0; I.yaw = 0; if (mode !== 'scene') return; I.x = I.y = 0;
    // he goes to his place on his own feet
    const st1 = t > W.step ? 1 : 0, dx = HIM[0] + step1[0] * st1 - P.pos.x, dz = HIM[1] + step1[1] * st1 - P.pos.z, d = Math.hypot(dx, dz); if (d > (st1 ? .05 : .12) && (clock < 4 || st1 && t < W.step + 1.3)) { const c = Math.cos(C.yaw), s = Math.sin(C.yaw), k = Math.min(.55, .2 + d * .5) / d; I.x = (dx * c - dz * s) * k; I.y = (dx * s + dz * c) * k; } };
  const begin = () => { if (mode !== 'scene') calm0 = S.calm; mode = 'scene'; t = clock = late = 0; said = doing = bite = 0; PA.taken = false; PA.gap = null; mum = false; seenCam.at = false; document.body.dataset.karen = '1'; if (window.VOICE) window.VOICE.hush = ['start', 'idle', 'hello']; load(); };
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
    let yaw = 0, pit = -.10 - .16 * (k1 - .8); if (look === 'far') { const u = sm(t, W.far, W.far + 1.1); yaw = .10 * Math.sin(t * .5) - .16 + .5 * u; pit = -.02 + .26 * u; } if (look === 'cookie') { PA.cookie(spot); sh.getWorldPosition(v); yaw = clamp(wrap(Math.atan2(spot.x - v.x, spot.z - v.z) - P.yaw), -.8, .8); pit = clamp(Math.atan2(v.y - spot.y, Math.hypot(spot.x - v.x, spot.z - v.z)), 0, .5); } him.yaw = damp(him.yaw, yaw, 3.5, dt); him.pit = damp(him.pit, pit + (mum && bite > 0 ? .05 * Math.sin(t * 13) : 0), look === 'her' ? 6 : 3, dt); const a = P.yaw + Math.PI / 2; v.set(Math.sin(a), 0, Math.cos(a));
    q1.setFromAxisAngle(v3.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)), him.pit * on * .5); q3.setFromAxisAngle(UP, him.yaw * on * .5); const w = q3.clone().multiply(q1); turn(soften[1].b, w); turn(soften[2].b, w);
    // from foot to foot
    turn(soften[0].b, q1.clone().setFromAxisAngle(v3.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), .045 * Math.sin(t * .85) * on));
    if (!MJ) { CK.visible = PA.root.visible; PA.cookie(v, q1); CK.matrix.compose(v, q1, one); CK.matrixWorldNeedsUpdate = true; return; } sh.updateMatrixWorld(true); const x = t - W.eat, k = sm(x, 0, .5) * (1 - sm(x, 3.2, 3.8)), g = W.grab - W.eat; MJ.lips(lips, face);
    // out of the mitten, up to his mouth, a bite, the rest goes in after it
    if (mode === 'scene' && x < g) PA.cookie(spot, cq); if (mode === 'scene' && x >= g && !PA.taken) { PA.taken = true; PA.tug(); took.copy(spot); } if (mode === 'scene' && k > .002) { /* first he holds it before his chest and has a look at it */ const c1 = sm(x, g + .10, 1.45), u = sm(x, 2.2, 2.85); v.copy(lips).addScaledVector(face, .30); v.y -= .24; tip.copy(x < g ? spot : took); tip.y += PINCH; tip.lerp(v, c1).lerp(lips, u).addScaledVector(face, .02 + .045 * u + .04 * Math.sin(Math.PI * u)); tip.y += .015 + .02 * u; RS.hand('Left', tip, { k, at: 'tip', palm: v2.copy(face).multiplyScalar(-.35).add(v3.set(0, -1, 0)).normalize(), fingers: v3.copy(face).multiplyScalar(-1).lerp(q3v.copy(face).multiplyScalar(.5).add(v0.set(0, -1, 0)), 1 - c1).normalize(), lean: .5 * (1 - c1) }); }
    /* the cigar makes room */ if (H.life) H.life.aside = mode === 'scene' && x > .8 && x < 3.9; MJ.set(mode === 'scene' ? sm(x, 2.5, 2.8) * (1 - sm(x, 2.97, 3.07)) : 0, mode === 'scene' && x > 3.07 && x < 5.4 ? .5 + .5 * Math.sin((x - 3.07) * 11.5) : 0);
    // the cookie: in the mitten, between his fingers, gone
    CK.visible = mode !== 'scene' ? !PA.taken && PA.root.visible : x < 3.01; if (CK.visible) { if (x < g || mode !== 'scene') PA.cookie(v, q1); else { RS.at('Left', 'tip', v3); const c2 = sm(x, g + .10, 1.45); if (!PA.gap) PA.gap = V().subVectors(took, v3); /* as he got hold of it, then turned to his mouth */ v.copy(v3).addScaledVector(PA.gap, 1 - c2).addScaledVector(face, -.045 * c2); v.y += .008 * c2; q1.copy(cq).slerp(sh.getWorldQuaternion(q2).multiply(Sq), sm(x, g, 1.4)); } CK.matrix.compose(v, q1, one); CK.matrixWorldNeedsUpdate = true; } }; const PINCH = .050, q3v = V(), v0 = V(), took = V(), cq = new T.Quaternion();

  // ---- the camera. Every shot is found anew in every frame out of where the two heads are
  const hs = V(), hk = V(), wish = { e: V(), l: V() }, last = { e: V(), l: V() }, m4 = new T.Matrix4(); let set = false;
  const heads = dt => { bone(B, 'Head').getWorldPosition(v).y += .12; Hd.getWorldPosition(v2).y += .14 * k1; if (!set) { hs.copy(v); hk.copy(v2); set = true; } const k = 1 - Math.exp(-2.2 * dt); hs.lerp(v, k); hk.lerp(v2, k); };
  const SIDE = V(.89, 0, .456), RIGHT = V(.456, 0, -.89), NEAR = V(.80, 0, .60), NEAR2 = V(.60, 0, -.80), shots = {
    // both, the street with the plow behind them. Upright: his head at -m and hers at m of the half width (so the closer the heads, the closer the camera), her curlers just under the top edge, from the knees up. room = air beside the heads when the phone lies on its side
    two(o, room = .62, to = .5, m = .56, off = .10) { const e = cam.projectionMatrix.elements, top = Math.max(hs.y + .14, hk.y + .27 * k1);
      if (innerWidth > innerHeight) { const wide = Math.abs(v.subVectors(hs, hk).dot(RIGHT)) / 2, d = Math.max((wide + room) * e[0], 1.02 * (room / .62) * e[5], (top - hs.y + 1.35) / 1.8 * e[5]); o.l.lerpVectors(hs, hk, to); o.l.y = top - .86 * d / e[5]; o.e.copy(o.l).addScaledVector(SIDE, d); o.e.y = o.l.y; return o; }
      v.subVectors(hk, hs).multiplyScalar(.5); const X = Math.max(.34, Math.abs(v.dot(NEAR2))), Z = -v.dot(NEAR), d = X * e[0] / m; o.l.addVectors(hs, hk).multiplyScalar(.5).addScaledVector(NEAR2, (off - m * Z) / e[0] + off * d / e[0]); o.l.y = top - .74 * d / e[5]; o.e.copy(o.l).addScaledVector(NEAR, d); o.e.y = Math.max(o.l.y, 1.3 + gy); return o; },
    wide: o => shots.two(o, .62, .5, .47, .04),
    // she and what she points at
    plow: o => shots.two(o, .80, .68, .44, .10),
    near: o => shots.two(o, .50, .52, .55, .10),
    // the dog between him and her
    dog(o) { o.l.setFromMatrixPosition(DG.head.matrix); o.l.y += .0; o.e.copy(o.l).add(v.set(.62, .10, .70).multiplyScalar(innerWidth > innerHeight ? .62 : .72)); return o; },
    // his face from the front, a little from her side
    face(o) { sh.getWorldPosition(o.l); o.l.y += .03; o.e.copy(o.l).add(v.set(.50, -.13, -.80).multiplyScalar(innerWidth > innerHeight ? .72 : .95)); return o; },
    // what he sees: down past her to the mitten on its string
    mitten(o) { PA.cookie(o.l); const e = sh.getWorldPosition(v); o.e.lerpVectors(e, o.l, (innerWidth > innerHeight ? .50 : .46) + .04 * sm(t, W.spot, W.back)); o.e.x -= .10; o.l.y -= .02; return o; },
    // the mitten again, closer: his glove comes in and takes the cookie. It stays where the mitten hangs, whatever the string does
    grab(o) { const wide = innerWidth > innerHeight; o.l.copy(PA.at).add(v.set(.32, .70, .08)); o.e.copy(o.l).add(v.set(-.42, .16, .86).multiplyScalar(wide ? .72 : 1.0)); return o; },
    // her friend from the front: at the mitten, at him, and a nod
    pal(o) { const wide = innerWidth > innerHeight; o.l.copy(PA.at).add(v.set(.06, wide ? 1.12 : 1.06, 0)); o.e.copy(o.l).add(v.set(.04, .09, 1).multiplyScalar(wide ? .92 : 1.12)); return o; } };
  const see = (o, n) => shots[n](o), a1 = { e: V(), l: V() };
  const place0 = C.place, inside0 = C.inside, veil0 = C.veil; C.inside = P1 => mode === 'scene' ? false : inside0(P1); C.veil = (P1, dt) => mode === 'scene' || out < 1.2 ? 0 : veil0(P1, dt);
  C.place = (P1, dt) => {
    if (mode !== 'scene' && out > J.long) return place0(P1, dt);
    if (mode === 'scene') { C.lens(innerWidth, innerHeight); heads(dt); let i = 0; while (i + 1 < film.length && t >= film[i + 1][0]) i++; const f = film[i], k = sm(i ? t : clock, f[0], f[0] + Math.max(.001, f[2])); see(wish, f[1]); if (i && k < 1) { see(a1, film[i - 1][1]); wish.e.lerpVectors(a1.e, wish.e, k); wish.l.lerpVectors(a1.l, wish.l, k); } cam.position.copy(wish.e); cam.position.y = Math.max(cam.position.y, S.ground(cam.position.x, cam.position.z) + .4); cam.up.copy(UP); cam.lookAt(wish.l);
      // from where the player's camera was, once
      if (!i && k < 1) { if (!seenCam.at) { const e = wish.e.clone(), g = wish.l.clone(); place0(P1, dt); seenCam.p.copy(cam.position); seenCam.q.copy(cam.quaternion); seenCam.at = true; C.lens(innerWidth, innerHeight); cam.position.copy(e); cam.up.copy(UP); cam.lookAt(g); } cam.position.lerpVectors(seenCam.p, wish.e, k); cam.quaternion.slerpQuaternions(seenCam.q, q1.copy(cam.quaternion), k); } cam.updateMatrixWorld(); return; }
    place0(P1, dt); const k = sm(out, 0, J.long); cam.position.lerp(seenCam.p, 1 - k); cam.quaternion.slerp(seenCam.q, 1 - k); cam.updateMatrixWorld(); };

  // ---- her
  const mine = [...['Spine', 'Spine1', 'Spine2', 'Neck', 'Head'].map(n => bone(p.B, n)), ...grip.map(g => g[0]), bone(p.B, 'RightFoot')].map(b => ({ b, q: b.quaternion.clone() })); let kept = false; const target = V(), shoulder = V(), dir = V(), fist = V(), eyes = V();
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
    // she waits: her foot does the talking
    foot = damp(foot, mode === 'scene' && t <= 0 ? 1 : 0, 5, dt); if (foot > .01) turn(bone(p.B, 'RightFoot'), q1.setFromAxisAngle(side, -.42 * foot * Math.max(0, Math.sin(clock * 11)) * (Math.sin(clock * 1.05) > -.75 ? 1 : 0)).clone());
    // her left arm across the front of the coat, elbow out; the dog on it, trembling, its eyes never off him
    frame(chest, Cq, F1); q2.setFromAxisAngle(UP, yaw + twist * .8); F2.q.copy(F1.q).slerp(q2, .55); const own = (o, a) => o.set(...a).multiplyScalar(k1).applyQuaternion(F2.q); R.hand('Left', own(v, HER.wrist).add(F1.p), { k: 1, at: 'wrist', palm: own(v2, [.05, .75, -.60]).normalize(), fingers: own(v3, [-1, .05, .10]).normalize().clone(), pole: own(dir, HER.elbow).normalize() });
    bone(p.B, 'LeftForeArm').getWorldPosition(v); bone(p.B, 'LeftHand').getWorldPosition(v2); v.lerp(v2, HER.dog[0]); v.y += HER.dog[1] * k1; v.add(own(v2, [0, 0, HER.dog[2]])); const tr = Math.sin(clock * 61) * .0022 + Math.sin(clock * 47) * .0016; v.x += tr; v.y += tr * .5; DG.body.matrix.compose(v, q1.copy(F2.q).multiply(q3.setFromAxisAngle(v3.set(0, 0, 1), -.10)), DG.body.scale); DG.body.matrixWorldNeedsUpdate = true; v.set(0, .045, .008).applyMatrix4(DG.body.matrix); sh.getWorldPosition(v2).y += .02; v2.sub(v).normalize(); q1.setFromRotationMatrix(m4.lookAt(v2, v3.set(0, 0, 0), UP)); q1.multiply(q3.setFromAxisAngle(v3.set(0, 0, 1), .10 * Math.sin(clock * .7) + tr * 9)); DG.head.matrix.compose(v, q1, DG.head.scale); DG.head.matrixWorldNeedsUpdate = true;
    // the mug: upright in whatever the hand is doing, or stretched out at something
    bone(p.B, 'RightArm').getWorldPosition(shoulder); R.at('Right', 'fist', fist); /* never through the dog or her other arm */ v.subVectors(fist, F1.p).applyQuaternion(q1.copy(F2.q).invert()).divideScalar(k1); v.x = Math.min(v.x, HER.mug[0]); v.y = Math.max(v.y, HER.mug[2]); v.z = Math.max(v.z, HER.mug[1]); fist.copy(v.multiplyScalar(k1).applyQuaternion(F2.q).add(F1.p)); const el = clamp(Math.atan2(target.y - shoulder.y, Math.hypot(target.x - shoulder.x, target.z - shoulder.z)), -.45, .42), aa = yaw + az; dir.set(Math.sin(aa) * Math.cos(el), Math.sin(el), Math.cos(aa) * Math.cos(el)); const jab = pts ? .05 * Math.max(0, Math.sin((t - (job || now)[0]) * 9)) * sm(t, (job || now)[0] + .3, (job || now)[0] + .5) * (1 - sm(t, (job || now)[0] + 1.1, (job || now)[0] + 1.4)) : 0; v.copy(shoulder).addScaledVector(dir, (pts === 'plow' ? .60 + jab : .54 + jab) * k1); v.y += .11 * k1 * clamp(az * 1.4, 0, 1); fist.lerp(v, pt); push = mode === 'scene' && SP ? sm(t, W.specs, W.specs + .45) * (1 - sm(t, W.specs + .75, W.specs + 1.25)) : 0; if (push > 0) { frame(Hd, Hq, F3); SP.getWorldPosition(v); v.add(v2.set(...HER.push).multiplyScalar(k1).applyQuaternion(F3.q)); fist.lerp(v, push); } const tilt = v2.copy(UP).addScaledVector(dir, .28 * pt + .08 * Math.sin(clock * 2.9) * (1 - pt)).addScaledVector(side, -.62 * push).normalize().clone();
    R.hand('Right', fist, { k: 1, at: 'fist', along: tilt }); R.at('Right', 'fist', v); q1.setFromUnitVectors(UP, tilt); q3.setFromAxisAngle(UP, yaw); MU.matrix.compose(v, q1.multiply(q3), MU.scale); MU.matrixWorldNeedsUpdate = true;
    // her chin with her voice; the glasses a little lower on her nose with every word
    if (JW) JW.quaternion.copy(JW.userData.rest).multiply(q1.setFromAxisAngle(X1, HER.jaw * clamp(talk * 1.3 - .12, 0, 1))); if (SP) { slid = push > .75 ? damp(slid, 0, 16, dt) : Math.min(1, slid + talk * dt * .16); SP.position.copy(spec0).add(v.set(0, -HER.slip[0], HER.slip[1]).multiplyScalar(slid).applyQuaternion(SP.userData.rest)); SP.quaternion.copy(SP.userData.rest).multiply(q1.setFromAxisAngle(X1, HER.slip[2] * slid)); } }; const X1 = V(1, 0, 0);
  // how loud she is at this moment, also when nothing is heard
  const loud = () => { for (const [a, k, f0, f1] of seg) if (t >= a && t < a + f1 - f0) { const x = f0 + t - a; return env[k] ? env[k][Math.min(env[k].length - 1, x * 30 | 0)] : .55 + .45 * Math.sin(x * 15) * Math.sin(x * 4.1 + 1); } return 0; };
  // ---- it crosses the road behind her, once
  const runs = dt => { const x = (t - W.runs) / 1.6, on1 = x > 0 && x < 1 && mode === 'scene'; for (const g of [RU.body, ...RU.legs]) g.visible = on1; if (!on1) return; /* out of the dark on her side of the picture, behind her, past the two of them and gone behind him */ const z = -6.2 + 5.6 * x, X = -3.7 - 2.3 * x + .2 * Math.sin(x * 9), a = Math.atan2(-2.3 + 1.8 * Math.cos(x * 9), 5.6), y = S.ground(X, z) + .02 * Math.abs(Math.sin(t * 38)); q1.setFromAxisAngle(UP, a); RU.body.matrix.compose(v.set(X, y, z), q1, one); RU.body.matrixWorldNeedsUpdate = true; RU.legs.forEach((g, i) => { const s = Math.sin(t * 38 + i * Math.PI); g.matrix.compose(v.set(X, y + Math.max(0, s) * .03, z), q1.setFromAxisAngle(UP, a + .26 * Math.cos(t * 38 + i * Math.PI)), one); g.matrixWorldNeedsUpdate = true; }); };
  // her friend looks up at her and nods once she has said something, late every time. The mitten is empty: she looks at it, at him, and nods to that too
  const pals = dt => { if (talk > .25) spoke += dt; else if (spoke > .7 && talk < .12) { spoke = 0; J.nod = clock + .45; } if (clock > (J.nod ?? 1e9)) { J.nod = 1e9; PA.nod(); } const x = mode === 'scene' ? t - W.grab : -1, to = PV; if (x > .25 && x < .95) PA.cookie(to); else if (x >= .95 && x < 2.8) sh.getWorldPosition(to); else Hd.getWorldPosition(to); if (x > 1.40 && x < 1.55) PA.nod(); if (x > .92 && x < 1.0) PA.gulp(); PA.look = to; PA.step(dt); }, PV = V();
  const once = (n, f) => { if (t >= W[n] && !(J[n] >= t)) { if (!J[n]) { J[n] = 1e9; f(); } } }, clear = () => { for (const n in W) delete J[n]; };
  const K = { p, PA, FI, HER, W, things: st, get t() { return t; }, set t(x) { t = x; }, get mode() { return mode; }, begin() { clear(); begin(); }, skip, wants: true, AT, /* the plowing (plowjob.js) borrows her: home = she stands somewhere else and is turned by others; job = [since when, clip, how far she leans, what in AT the mug points at, how loud she talks 0..1] */ home: false, job: null,
    before(dt) { freed = Math.max(0, freed - dt); if (!asked && studio()) load(); if (mode === 'wait') { if (now || (P.pos.z < 1.7 && P.pos.z > -7 && !S.indoors && Math.abs(P.pos.x - HIM[0]) < 6 && P.grounded && G.Q.gate > .9)) K.begin(); return; } out += dt; if (mode !== 'scene') return; S.calm = true; if (TW.car) { const a = TW.car.D.J.pos; /* its blade, not its middle: there the camera sees her arm beside her coat */ AT.plow = [a.x + 6, a.y + 4.4, a.z - .6]; }
      // until the first tap she stands there and waits; then her lines are fetched, and off she goes
      clock += dt; FI.step(); if (mode !== 'scene') return; if (!FI.wait) { late += dt; if (loaded || !studio() || late > 2.5) t += dt; } const want = Math.PI; if (clock > .6) P.yaw += clamp(wrap(want - P.yaw), -3 * dt, 3 * dt);
      while (said < seg.length && t >= seg[said][0]) { const [, k, a, b] = seg[said++]; play(k, 'her', a, b - a); } while (doing + 1 < does.length && t >= does[doing + 1][0]) { doing++; const c = does[doing][1]; if (p.now === c) p.A[c].time = 0; p.go(c); }
      water(t < W.dull || t >= W.snap ? 0 : sm(t, W.dull, W.dull + 2), t >= W.snap); look = t < W.dull + .6 || t >= W.snap + .25 ? 'her' : t < W.spot - .1 || t > W.grab + .5 ? 'far' : 'cookie'; if (t > W.grab + .5 && t < W.snap + .25) look = 'her0';
      once('morning', () => play('morning', 'him', 0, 0, 1.2)); once('machine', () => { MJ ||= jaw(B); play('machine', 'him', 0, 0, 1.15); }); once('cookie', () => play('cookie', 'him', 0, 0, 1.15)); once('bite', () => { bite = 1; mum = true; say(B.root, 'ga_crunch', .9); }); once('runs', () => say(B.root, 'ga_chew', .7)); once('snap', () => { mum = false; cut(false); }); once('hm', () => play('hm', 'him')); once('plow', plowJob); once('yeah', () => play('yeah', 'him')); if (t >= W.hand) over(false); },
    step(dt) { const near1 = !S.shut && !S.indoors && (!S.seen || S.seen(p.pos.x, p.pos.z, 1.5)) && Math.hypot(P.pos.x - p.pos.x, P.pos.z - p.pos.z) < 30; st.visible = p.B.root.visible = near1 && G.Q.gate > .02; if (mode === 'wait' && !now) t = 0; if (mode !== 'scene') { clock += dt; idle += dt * .6; t = mode === 'watch' ? t + dt : t;
        // she stays, looks after him, goes from one foot to the other and has something to add now and then, in her hands only
        if (mode === 'watch' && !K.home) { const d = Math.atan2(P.pos.x - p.pos.x, P.pos.z - p.pos.z); if (Math.abs(wrap(d - p.yaw)) > .7 || near) { near = p.face(d, dt, 1.6) > .15; } if (p.now !== 'k_shift' && p.done) p.go('k_shift'); if (p.now === 'k_shift' && t > W.end + 3 && (J.next ??= t + 5) < t) { const l = ['k_shake', 'k_what', 'k_t3', 'k_dis'].filter(n => n !== J.did); p.go(J.did = l[Math.random() * l.length | 0]); J.next = t + 9 + Math.random() * 9; } } }
      PA.show(near1 && G.Q.gate > .02 && !K.home); early(); const far1 = mode === 'watch' && out > J.long; HF.at(far1 ? cam.position.distanceTo(p.pos) : 0); PF.at(far1 ? cam.position.distanceTo(PA.p.pos) : 0); if (!st.visible) return; thin(mode !== 'scene' && cam.position.distanceTo(p.pos) > 6); talk = damp(talk, mode === 'scene' || t < W.hand + 1 ? loud() : 0, 22, dt); body(dt); runs(dt); pals(dt); } };
  PA.p.deaf = () => mode !== 'watch' || K.home;
  CK.visible = false; if (now) begin(); K.step(0); return K;
}
