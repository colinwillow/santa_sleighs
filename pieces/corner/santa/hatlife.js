// THE HAT RUNS AFTER HIM (docs/HAT.md; Colin, Dec 27: "let's say the hat has a max velocity of 3 ... he can run at a 4 ... the hat can only get to a 3. So the longer Santa runs at a 4, the hat starts to lag behind, and it's always trying to catch up, but it just can't until Santa stops" / "it should either be on his head or falling off and drifting and floating and trying to get back. Smooth, graceful"). This is its only brain; whoever wants something of it asks here, nobody else moves it.
// TWO STATES. ON: it sits on its seat, his head's own matrix (hatoff.js), nothing of it moves but its tail. OFF: it has its own place and its own speed in the world and is never faster than TOP. Each step it wants to go to his head as fast as it may (and no faster than it can still brake for), and its speed changes towards that softly. It never jumps from one place to another. No noise, no flips, no dice.
//   const L = await hatLife(S, H, X)      L.step(dt) with his step, L.run() last before the picture, when head and camera stand still
//   mode: head (on it) | off (in the air; why: sprint fall dash shot hit storm throw) | hand (hatthrow.js has it)
//   L.take(), L.give()  the long throw takes it and gives it back      L.storm(on, heat), L.kick()  the snowballs (assets/weapons/snowballs.js)      L.shot(strength, yaw)  he shoots      L.struck(dir, bite, big)  he is hit      L.home()  come now      L.sit()  on his head at once, only where nobody sees it
// ?hat=1 or the hat on the pause menu: three sliders (hattune.js)
import * as T from 'three';
import { hatOff } from './hatoff.js';
import { say } from '../../../assets/sound.js';
import { clamp, RUN } from './moves.js';
import { FEEL } from './hattune.js';
export const LIFE = {
  // FEEL (hattune.js) is multiplied onto the first three
  // top: faster than this and it comes off, 1 = his normal full run (RUN in moves.js, 5.8 m/s; he sprints at 8.7). fly: its highest speed in the air (7.4 m/s: sprinting he gains 1.3 metres a second on it). sink: how fast it comes down like a leaf, metres a second, + more: per metre it is above him. sway: degrees and metres to each side, one swing in so many seconds
  top: 1, fly: 1.276, sink: 1.4, more: .42, sway: { deg: 11, wide: .13, every: 2.1 },
  // seconds until its speed has changed by TOP, and how hard it brakes when it arrives (metres a second, each second); ease: the last half metre, metres a second for each metre that is left
  soft: .35, brake: 4.4, ease: 4.4,
  // when it comes off. late: seconds he has to be faster than TOP. dash: that many times TOP lets go at once. drop: metres he may fall off a kerb with it on. edge: degrees its back edge lifts before it lets go, up: metres a second it comes up with
  off: { late: .25, over: 1.06, dash: 1.75, drop: .3, edge: 15, up: 1.7 },
  // how it comes home: so many metres above his head until it is over it; the last bit, from `near` metres on, takes `land` seconds
  way: { over: .30, near: .20, land: .34 },
  // from so many metres off his head on it has its round shape of the air, nearer it takes the shape of his head; hair: how high above its seat the brim touches his hair and lays it down
  shape: { air: .25, hair: .13 },
  // SPRINTING it falls back towards the lens. far: this part of the way to the lens is as far as it gets, soft from `ease` of that on. side, up: where it is in the picture then (1 = the edge), so that it covers neither him nor what he aims at
  far: { part: .6, ease: .55, side: .62, up: .20 },
  // the barrage: from this heat on it lifts, from this on it is off (assets/weapons/snowballs.js: heat 1 = 3.8 s of throwing). over: metres above his head, at the least and at the most heat; kick: what one throw gives it, up and aside
  storm: { lift: .16, at: .4, over: [.4, .62], kick: [1.3, .9] },
  // pushes, metres a second: a shot of strength 1 = the shotgun [up, back], a hit he takes [away, up]. loose: seconds until it steers again by itself. near: above this height the next shot adds hardly anything. stir: below this much fire (it adds up over half a second) nothing happens
  shot: { up: 2.1, back: 1.0, near: .6, stir: .3 }, hit: [2.4, 3.2], loose: .5,
  // THE SPRING (Colin: a playground animal on a big spring): on his head it stands still, walking and running too; only when something happens it rocks round the edge of its brim, in both directions. beat: swings a second, damp: how fast that dies (2 to 3 swings), most: degrees. The rest are degrees of the first swing: slide [as he starts, while he slides, as he stops], jump, land [for each metre a second he comes down with, at the most], turn, blow, hit, blast (how far it lags behind a flip or a roll: for each radian a second, at the most)
  spring: { beat: 2.5, damp: 3.1, most: 26, slide: [15, 8, 11], jump: 13, land: [1.7, 17], turn: 14, blow: 15, hit: 14, ball: [1.5, 16], blast: 24 },
  // AN EXPLOSION (assets/react.js calls S.blown): force 8 = the ornament. off: nearer than this many metres it is blown off, away and up so many metres a second right beside it, one calm turn in so many seconds; drift: so many seconds longer before it steers; reach: this far away it still rocks
  blast: { off: 6.5, away: 8, up: 4.6, drift: .35, turn: 1.25, reach: 15, force: 8 } };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), Y = V(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, rad = Math.PI / 180;
export async function hatLife(S, H, X) {
  const { B, P, cam } = H, O = await hatOff(B).catch(() => null); if (!O) return null;
  // the elf's hat leaves him only in the barrage and in the throw, for now
  const full = !B.W.elf, small = full ? 1 : .6, head = B.bones.mixamorig_Head, hat = O.hat, A = { p: V(), v: V() };
  const a = V(), b = V(), c = V(), n = V(), e1 = V(), goal = V(), want = V(), h0 = V(), h1 = V(), hv = V(), p0 = V(), hs = V(), bs = V(), at = V(), was = V(), qa = Q(), qb = Q(), qc = Q(), qh = Q(), q = Q();
  let flare = 0, fluff = 0, air = 0; const bob = V(), s0 = V(), s1 = V(), sv = V(); let bobbed = false;
  let sp = { x: 0, z: 0, vx: 0, vz: 0 }, over = 0, slid = false, stood = true, spun = 0, spinT = 9; const spinA = V(), wq = Q(), wp = Q(), head2 = V(), upI = O.up.clone().invert(), rim0 = V(...(O.whole ? [.001, .105, -.05] : [O.mid.x, O.mid.y - .1, O.mid.z])).sub(O.mid).applyQuaternion(O.up); O.snap = () => say(B.root, 'ht_snap', .5, rnd(.95, 1.05));
  const way = V(); let still0 = 0;
  let mode = 'head', why = '', t = 0, pend = 0, late = 0, lift = 0, rose = 0, fell = 0, free0 = false, stormOn = false, heat = 0, cool = 9, fire = 0, loose = 9, land = -1, yaw = 0, side = 1, near = [], nearT = 0, stuck = 0, climb = 0, ghost = 0, swing = 0, hurry = false, far = 0; const from = V(), vel0 = V(), qf = Q();
  const seat = o => o.copy(O.mid).applyMatrix4(head.matrixWorld);
  // his own hat, not one from the wardrobe, and it is on (assets/wear/on.js, assets/houses/hat.js)
  const own = () => { const W = window.ARM?.HU?.W; return !H.bare?.() && (!W || W.state === 'on' && !W.bald.visible); };
  // it stands with its middle at p, turned by r
  function draw(p, r) { hat.matrix.makeRotationFromQuaternion(r); a.copy(O.mid).applyQuaternion(r); hat.matrix.setPosition(p.x - a.x, p.y - a.y, p.z - a.z); hat.matrixWorldNeedsUpdate = true; }
  // while it floats it is drawn as if it hung up to two metres nearer to the lens: a pole or an eave just before it does not hide it
  let fore = 0; const nearer = k => { if (k === fore) return; fore = k; for (const m of O.paint) { m.polygonOffset = k > 0; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -k * 16777216; } }, forward = () => { const l = A.p.distanceTo(h1), d = Math.max(1, inPic(A.p, c).z), by = 2.2 * sm((l - .3) / .25); nearer(by > 0 && c.z > 1.6 ? cam.near * (1 / (d - Math.min(by, d - 1)) - 1 / d) : 0); };
  // free: from here on this file says where it is; not free: it is on its seat, exactly (hatoff.js)
  const shows = on => { if (on !== free0) O.bare(on); nearer(0); free0 = on; O.ride = on && mode === 'head'; if (!on) flare = fluff = air = 0; };
  O.worn = own; O.other = () => { const W = window.ARM?.HU?.W; return !!W && W.state !== 'off' && W.bald.visible; };
  // ---- what may not be in its way or before it: walls, cars, people. Looked up a few times a second
  const R0 = .17; function look() { near = (S.solids || []).filter(o => { if (o.foe || o.n === 'edge') return false; const r = o.r ?? Math.hypot(o.hx, o.hz); return Math.hypot(o.x - A.p.x, o.z - A.p.z) < r + 5 && o.y1 > A.p.y - 3 && o.y0 < A.p.y + 3; }); for (const f of S.foes || []) if (f.alive !== false && !f.thing && Math.hypot(f.pos.x - A.p.x, f.pos.z - A.p.z) < 4) near.push({ foe: f, r: f.r }); }
  const turned = (o, x, z1, r) => { const cs = Math.cos(o.yaw || 0), sn = Math.sin(o.yaw || 0); r.u = cs * x - sn * z1; r.v = sn * x + cs * z1; return r; }, k1 = {}, k2 = {};
  function walls(h) { for (const o of near) { const x0 = o.foe ? o.foe.pos.x : o.x, z0 = o.foe ? o.foe.pos.z : o.z, y0 = o.foe ? o.foe.pos.y : o.y0, y1 = o.foe ? o.foe.pos.y + o.foe.h : o.y1; if (A.p.y > y1 + R0 * .7 || A.p.y < y0 - R0 * .7) continue; const x = A.p.x - x0, z1 = A.p.z - z0; let k; if (o.r != null) { const l = Math.hypot(x, z1) || 1e-4; k = o.r + R0 - l; if (k <= 0) continue; b.set(x / l, 0, z1 / l); } else { turned(o, x, z1, k1); const ku = o.hx + R0 - Math.abs(k1.u), kv = o.hz + R0 - Math.abs(k1.v); if (ku <= 0 || kv <= 0) continue; const cs = Math.cos(o.yaw || 0), sn = Math.sin(o.yaw || 0), gu = k1.u < 0 ? -1 : 1, gv = k1.v < 0 ? -1 : 1; if (ku < kv) { k = ku; b.set(cs * gu, 0, -sn * gu); } else { k = kv; b.set(sn * gv, 0, cs * gv); } }
      if (y1 + R0 * .7 - A.p.y < k) { k = y1 + R0 * .7 - A.p.y; b.set(0, 1, 0); } A.p.addScaledVector(b, Math.min(k, 7 * h)); if (!o.foe && b.y < .5) { stuck += h * 2; climb = Math.max(climb, Math.min(y1 + R0 * 2, hv.y + 5)); } const e = A.v.dot(b); if (e < 0) A.v.addScaledVector(b, -e); } }
  // does anything solid stand between the lens and that spot?
  function veiled(p) { const f = cam.position, dx = p.x - f.x, dy = p.y - f.y, dz = p.z - f.z; for (const o of near) { if (o.foe) continue; let t0 = .02, t1 = .97; const cut = (o1, w1, lo, hi) => { if (Math.abs(w1) < 1e-6) { if (o1 < lo || o1 > hi) t1 = -1; return; } const x = (lo - o1) / w1, y = (hi - o1) / w1; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); }; const pad = (o.r ?? Math.min(o.hx, o.hz)) < .3 ? .1 : .03; cut(f.y, dy, o.y0, o.y1); if (t0 >= t1) continue; const x = f.x - o.x, z1 = f.z - o.z; if (o.r != null) { const aa = dx * dx + dz * dz || 1e-9, bb = x * dx + z1 * dz, D = bb * bb - aa * (x * x + z1 * z1 - (o.r + pad) ** 2); if (D <= 0) continue; t0 = Math.max(t0, (-bb - Math.sqrt(D)) / aa); t1 = Math.min(t1, (-bb + Math.sqrt(D)) / aa); } else { turned(o, x, z1, k1); turned(o, dx, dz, k2); cut(k1.u, k2.u, -o.hx - pad, o.hx + pad); cut(k1.v, k2.v, -o.hz - pad, o.hz + pad); } if (t0 < t1) return true; } return false; }
  // ---- the picture: right, up and into it, and where a spot lies in it (x, y: 1 = the edge; z = metres before the lens)
  const cr = V(), cu = V(), cf = V(); let tx = .3, ty = .5; const lens = () => { cam.updateMatrixWorld(); const e = cam.matrixWorld.elements; cr.set(e[0], e[1], e[2]); cu.set(e[4], e[5], e[6]); cf.set(-e[8], -e[9], -e[10]); ty = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1); tx = ty * cam.aspect; };
  const inPic = (p, o) => { o.subVectors(p, cam.position); const x = o.dot(cr), y = o.dot(cu), d = o.dot(cf); return o.set(x / (Math.max(d, .05) * tx), y / (Math.max(d, .05) * ty), d); };
  const top = () => LIFE.top * FEEL.top * RUN * (full ? 1 : .6), fly = () => top() * LIFE.fly;
  const still = () => { sp.x = sp.z = sp.vx = sp.vz = 0; };
  function sit() { still(); spinT = 9; O.comes = 0; mode = 'head'; why = ''; late = lift = stuck = climb = ghost = fell = 0; land = -1; hurry = false; air = 0; seat(A.p); q.setFromRotationMatrix(head.matrixWorld); A.v.copy(hs); shows(false); }
  // the one that can be drawn anywhere takes over, exactly as his own hangs just now
  function begins() { if (free0) return; seat(A.p); q.setFromRotationMatrix(head.matrixWorld); shows(true); }
  // it lets go with the speed he has and loses what is more than its own softly; up first, clear of his forehead, then back
  function goes(k) { if (mode === 'head') { begins(); lift = 0; A.v.copy(hs); O.ride = false; O.comes = 0; still(); } else if (mode !== 'off') return; const T0 = top() * 1.55, l = Math.hypot(A.v.x, A.v.z); if (l > T0) { A.v.x *= T0 / l; A.v.z *= T0 / l; } if (k === 'sprint' || k === 'dash') A.v.y = Math.max(A.v.y, 0) + LIFE.off.up; if (why !== 'throw') why = k; if (mode === 'off') { land = -1; return; } mode = 'off'; t = 0; land = -1; late = fell = stuck = climb = ghost = 0; swing = 0; yaw = P.yaw; hurry = false; /* the side with more room beside him */ inPic(h1, c); side = c.x > .02 ? -1 : 1; A.v.y = Math.max(A.v.y, k === 'fall' ? 0 : -LIFE.sink * FEEL.sink); say(B.root, 'ht_cloth', .45, 1.2); }
  const stands = (y, dx, dz) => { qa.setFromAxisAngle(Y, y).multiply(O.up); const l = Math.hypot(dx, dz); if (l > 1e-4) qa.premultiply(qb.setFromAxisAngle(b.set(dz / l, 0, -dx / l), Math.min(l, 19 * rad))); return qa; };
  // its brim: a little open in the air, more the faster it sinks; coming down on him it opens once more and closes round his head. His hair comes up as it goes, and lies down under it
  const brim = (h, m) => { const w = m > 0 ? (.12 + .2 * Math.sin(Math.PI * Math.min(1, m * 1.15))) * (1 - sm((m - .5) / .5)) : .12 + clamp(-A.v.y * .09, -.06, .2); flare += (w - flare) * (1 - Math.exp(-9 * h)); if (m >= 1) flare = 0; const up = Math.max(0, A.p.y - hv.y), off = A.p.distanceTo(hv); fluff += ((off < .3 ? sm(up / LIFE.shape.hair) : 1) - fluff) * (1 - Math.exp(-(m > 0 ? 40 : 14) * h)); air += (sm(off / LIFE.shape.air) - air) * (1 - Math.exp(-(m > 0 ? 40 : 12) * h)); if (m >= 1) air = fluff = 0; };
  // ---- one small step in the air: h seconds, u = how far through this frame
  function moves(h, u) {
    hv.lerpVectors(h0, h1, u); /* far from him it follows the way he goes, not his nodding head */ { const k = land >= 0 ? 0 : sm((A.p.distanceTo(hv) - .3) / .6); if (k > 0) hv.lerp(sv.lerpVectors(s0, s1, u), k); } const K = LIFE, T0 = fly(), sink = K.sink * FEEL.sink; t += h; loose += h; swing += h; stuck = Math.max(0, stuck - h); if (stuck > 1.6) ghost = 1; climb = climb && stuck > 0 ? climb : 0;
    // ---- the last bit: from where it is, with the speed it has, level onto his head; exact, and never past it
    if (land >= 0) { land = Math.min(1, land + h / K.way.land); const x = land, r = 1 - x, h1k = r * r * (1 + 2 * x), h2k = x * r * r * K.way.land; A.p.copy(hv).addScaledVector(from, h1k).addScaledVector(vel0, h2k); A.v.copy(hs); const m = sm(land); q.copy(qf).slerp(qh, m); brim(h, land); if (land >= 1) arrives(); return; }
    b.subVectors(hv, A.p); const D = Math.hypot(b.x, b.z), full3 = b.length(); far = full3;
    // ---- where to: his head, a little above it until it is over it; sprinting he is faster, it falls back, and there it keeps to one side of the picture
    const back = sm((D - .5) / 1.6); goal.copy(hv); goal.y += (K.way.over * sm((D - .06) / .5) + .1 * back) * small; const st = stormOn && heat >= K.storm.at; if (st) goal.y += (K.storm.over[0] + (K.storm.over[1] - K.storm.over[0]) * heat) * small; if (climb) goal.y = Math.max(goal.y, climb);
    // ---- how fast it would like to go there: along with him as far as it is able to, and as much faster as it can still brake for
    const close = Math.min(T0, Math.sqrt(2 * K.brake * D), D * K.ease), vs = Math.hypot(hs.x, hs.z); want.set(hs.x, 0, hs.z); if (D > 1e-4) want.addScaledVector(b.setY(0).divideScalar(D), close);
    // how far it may fall back: a part of the way to the lens, and it comes to that softly
    const lim = Math.max(1.2, K.far.part * Math.hypot(cam.position.x - hv.x, cam.position.z - hv.z)), over = sm((D / lim - K.far.ease) / (1 - K.far.ease)), able = Math.max(T0, hurry || S.calm ? vs + 3 : 0) + Math.max(0, vs - T0) * over + (D > lim ? (D - lim) * 2 : 0), l = Math.hypot(want.x, want.z); if (l > able) want.multiplyScalar(able / l);
    // up and down: a leaf; upwards it is as quick as it is forwards
    const dy = A.p.y - goal.y; want.y = dy > 0 ? -Math.min(sink * (1 + K.more * dy), dy * 5) : Math.min(T0, -dy * 5);
    // beside him in the picture while it is far behind him, and never out of the picture
    if (back > 0) { inPic(A.p, c); const d = Math.max(.6, c.z), x = side * K.far.side; n.copy(hv); inPic(n, n); const ex = (x - c.x) * tx * d, ey = (Math.min(.75, n.y + K.far.up) - c.y) * ty * d; want.addScaledVector(cr, clamp(ex * 1.8, -1.6, 1.6) * back); if (D > .8) want.y += clamp(ey * 1.8, -1.2, 1.2) * back; }
    // ---- its speed goes there softly
    const g = sm(Math.max(0, loose) / K.loose), most = T0 / K.soft * (.3 + .7 * g) * h; b.subVectors(want, A.v).multiplyScalar(1 - Math.exp(-(5 + 17 * g) * h)); if (b.length() > most) b.setLength(most); A.v.add(b); A.p.addScaledVector(A.v, h); if (!ghost) walls(h);
    const low = S.ground(A.p.x, A.p.z) + O.sill * small + .02; if (A.p.y < low && low - A.p.y < 1) { A.p.y = low; A.v.y = Math.max(A.v.y, 0); }
    // ---- how it stands: level, leaning a little into its way, one slow wide sway; upright and still as it comes near
    const W = K.sway, k = sm((full3 - .3) / .9) * FEEL.sway * sm(t / .5), ph = swing * 6.2832 / W.every, sw = Math.sin(ph) * k; yaw += Math.atan2(Math.sin(P.yaw - yaw), Math.cos(P.yaw - yaw)) * (1 - Math.exp(-3 * h)); const rx = cr.x, rz = cr.z, ln = .022, tl = W.deg * rad * Math.cos(ph) * k; stands(yaw, A.v.x * ln + rx * tl, A.v.z * ln + rz * tl); q.slerp(qa, 1 - Math.exp(-7 * h)); at.set(rx * W.wide * sw, -Math.abs(sw) * W.wide * .22, rz * W.wide * sw);
    brim(h, 0);
    // ---- over his head and close: it lies down
    if (!st && loose > K.loose * .8 && vs < T0 * 1.04 && Math.hypot(A.v.x - hs.x, A.v.z - hs.z) < 1.6 && D < .28 * small && A.p.y - hv.y < K.way.near * small && A.p.y > hv.y - .06 && (P.grounded || S.sack?.up || S.calm) && !balled() && spinT > LIFE.blast.turn * .9) { land = 0; from.subVectors(A.p, hv).add(at); vel0.subVectors(A.v, hs).clampLength(0, 2); qf.copy(q); at.set(0, 0, 0); } }
  function arrives() { mode = 'head'; why = ''; land = -1; late = lift = fell = 0; hurry = false; air = 0; at.set(0, 0, 0); O.thump(); say(B.root, 'ht_cloth', .5, .95); }
  const balled = () => !!P.flip || P.rollT > 0 || P.frollT > 0;
  // ---- does it stay on? Asked once a frame
  function holds(dt) {
    const K = LIFE.off, T0 = top(), v = Math.hypot(bs.x, bs.z), busy = !!(H.F?.busy); if (S.calm || S.sack?.up) { late = fell = 0; return; }
    if (stormOn && heat >= LIFE.storm.at) { goes('storm'); return; } if (!full) return;
    /* upside down the strap of his goggles holds it: it only rocks */ if (balled()) { if (!O.whole) goes('dash'); late = fell = 0; return; }
    const slides = O.whole && P.slideT > 0; if (v > T0 * K.dash && !busy && !slides) { goes('dash'); return; }
    late = v > T0 * K.over && !busy && !slides ? late + dt : Math.max(0, late - dt * 3); if (late > K.late) { goes('sprint'); return; }
    if (P.grounded) { rose = fell = 0; return; } if (hs.y > 2) rose = 1; if (hs.y < 0) fell -= hs.y * dt; if (hs.y < -LIFE.sink * FEEL.sink * .6 && (rose || fell > K.drop)) goes('fall'); }
  // ---- THE SPRING. A lean: which way (in his own axes: x to his left, z forward) and how far, in radians; its brim stays on his head on that side, the other side comes up
  const local = (x, z2, o) => { const cs = Math.cos(P.yaw), sn = Math.sin(P.yaw); return o.set(x * cs - z2 * sn, 0, x * sn + z2 * cs); };
  // the first swing goes so many degrees to (x, z), a direction in his own axes
  function rock(x, z2, deg) { if (!O.whole || !full || mode !== 'head' || !own() || S.calm || S.sack?.up) return; const l = Math.hypot(x, z2) || 1, w = LIFE.spring.beat * 6.2832, k = deg * rad * FEEL.spring * w * 1.32 / l; sp.vx += x * k; sp.vz += z2 * k; }
  const rockTo = (x, z2, deg) => { local(x, z2, c); rock(c.x, c.z, deg); };
  function feels(dt) { const K = LIFE.spring, on = P.grounded, sl = P.slideT > 0, vy = P.vel.y, v = Math.hypot(bs.x, bs.z);
    if (sl && !slid) rockTo(-bs.x, -bs.z, K.slide[0]); if (!sl && slid && on) rockTo(bs.x, bs.z, K.slide[2]); slid = sl;
    if (!on && stood && vy > 2) rock(0, -1, K.jump); if (on && !stood && over < -3) rock(0, 1, Math.min(K.land[1], -over * K.land[0])); if (!on) over = Math.min(vy, over * .8); else over = 0; stood = on;
    // a hard turn: the way he goes now against the way he went just before
    if (v > 3 && !sl && !balled()) { a.set(bs.x / v, 0, bs.z / v); if (!way.lengthSq()) way.copy(a); if (a.dot(way) < .64 * way.length()) { b.subVectors(way, a); rockTo(b.x, b.z, K.turn * clamp(b.length(), .6, 1.3)); way.copy(a); } else way.lerp(a, 1 - Math.exp(-5 * dt)); } else if (way.lengthSq() > 0 && v < 1 && (still0 += dt) > .35) way.set(0, 0, 0); if (v >= 1) still0 = 0;
    // turning over: its tip stays behind the turn
    let gx = 0, gz = 0; wq.copy(qh).multiply(upI); if (balled()) { b.copy(Y).applyQuaternion(wq); c.copy(Y).applyQuaternion(wp).sub(b).applyQuaternion(qc.copy(wq).invert()); const l = Math.hypot(c.x, c.z), w = clamp(l / dt * K.ball[0], 0, K.ball[1]) * rad * FEEL.spring; if (l > 1e-4) { gx = c.x / l * w; gz = c.z / l * w; } } else if (sl) { local(-bs.x, -bs.z, c); const l = Math.hypot(c.x, c.z) || 1, w = K.slide[1] * rad * FEEL.spring; gx = c.x / l * w; gz = c.z / l * w; } wp.copy(wq);
    if (!sp.x && !sp.z && !sp.vx && !sp.vz && !gx && !gz) return; const w2 = (K.beat * 6.2832) ** 2, n1 = Math.max(1, Math.ceil(dt * 240)), h = dt / n1; for (let i = 0; i < n1; i++) { sp.vx += (-w2 * (sp.x - gx) - 2 * K.damp * sp.vx) * h; sp.vz += (-w2 * (sp.z - gz) - 2 * K.damp * sp.vz) * h; sp.x += sp.vx * h; sp.z += sp.vz * h; const l = Math.hypot(sp.x, sp.z), m = K.most * rad; if (l > m) { sp.x *= m / l; sp.z *= m / l; const o = (sp.vx * sp.x + sp.vz * sp.z) / (m * m); if (o > 0) { sp.vx -= sp.x * o; sp.vz -= sp.z * o; } } }
    if (!gx && !gz && Math.hypot(sp.x, sp.z) < .004 && Math.hypot(sp.vx, sp.vz) < .06) still(); }
  // an explosion at that spot (S.blown, assets/react.js)
  S.blown = (at2, wide, force) => { if (!full || !O.whole || mode === 'hand' || !own() || S.calm || S.indoors) return; const K = LIFE.blast, x = h1.x - at2.x, z2 = h1.z - at2.z, d = Math.hypot(x, h1.y - at2.y, z2), l = Math.hypot(x, z2) || 1e-3, g = clamp(force / K.force, 0, 1.2); const off = K.off * g; if (d < off && force > 4) { const k = .45 + .55 * (1 - d / off); push('blast', x / l * K.away * k, K.up * k, z2 / l * K.away * k); spinA.set(z2 / l, 0, -x / l); spun = k > .6 ? 1 : 0; spinT = 0; if (mode === 'off') loose = -K.drift * k; return; } if (d < K.reach * g) rockTo(x, z2, LIFE.spring.blast * (1 - .75 * d / (K.reach * g))); };
  // ---- last before the picture
  function run() { const dt = go(); if (O.free) { if (mode === 'hand') { fluff += (1 - fluff) * (1 - Math.exp(-14 * dt)); flare += (.12 - flare) * (1 - Math.exp(-9 * dt)); } if (mode === 'hand') air += (1 - air) * (1 - Math.exp(-12 * dt)); O.flare = flare; O.fluff = fluff; O.air = air; } O.swing(dt); }
  function go() { const dt = Math.min(.1, pend); pend = 0; h0.copy(h1); seat(h1); qh.setFromRotationMatrix(head.matrixWorld); cool += dt; if (cool > .3) stormOn = false; fire *= Math.exp(-dt / .5);
    // how fast he goes: from where he is, not from what he wants. A jump of the whole world (a door, a new place) is no speed: it comes along
    if (dt > 1e-4) { b.subVectors(P.pos, p0).setY(0).divideScalar(dt); if (b.length() > 45 || h0.distanceTo(h1) > 3) { A.p.add(c.subVectors(h1, h0)); h0.copy(h1); b.set(P.vel.x, 0, P.vel.z); } bs.copy(b).clampLength(0, 20); hs.subVectors(h1, h0).divideScalar(dt).clampLength(0, 30); /* his head nods: along the ground he counts, not it */ hs.x = bs.x; hs.z = bs.z; } p0.copy(P.pos);
    { n.subVectors(h1, P.pos); if (!bobbed || n.distanceTo(bob) > .8) { bobbed = true; bob.copy(n); s1.copy(h1); } bob.lerp(n, 1 - Math.exp(-2.5 * dt)); s0.copy(s1); s1.copy(P.pos).add(bob); if (s0.distanceTo(s1) > 2) s0.copy(s1); }
    if (mode === 'hand') return dt;
    // only when he himself is not to be seen, or wears another one, does it go back without flying
    if (!B.root.visible || !own()) { if (free0 || mode !== 'head') sit(); A.p.copy(h1); return dt; } lens();
    if (dt <= 1e-4) { return dt; }
    if (mode === 'head') { if (O.whole) feels(dt); holds(dt); } else { slid = P.slideT > 0; stood = P.grounded; over = 0; wp.copy(qh).multiply(upI); }
    if (mode === 'head') { A.p.copy(h1); A.v.copy(hs); /* before it lets go its back edge comes up, round its front edge */
      const heatUp = stormOn ? sm((heat - LIFE.storm.lift) / (LIFE.storm.at - LIFE.storm.lift)) * .7 : 0, w1 = Math.max(heatUp, sm(late / LIFE.off.late)); lift += (w1 - lift) * (1 - Math.exp(-30 * dt)); const e0 = O.whole ? LIFE.off.edge * rad * lift : 0; a.set(sp.x, 0, sp.z + e0); const an0 = a.length(); if (O.whole && an0 > .004) { /* it leans that way round the edge that stays down */ if (lift < .01) lift = 0; begins(); O.ride = true; a.divideScalar(an0); fluff = 0; air = .15 * Math.min(1, an0 * 4); flare = 0; b.set(a.z, 0, -a.x); qb.setFromAxisAngle(b, an0); wq.copy(qh).multiply(upI); c.copy(rim0).addScaledVector(a, .15); n.copy(c).applyQuaternion(qb).negate().add(c).applyQuaternion(wq); A.p.add(n); q.copy(wq).multiply(qb).multiply(O.up); was.copy(A.p); nearer(0); draw(was, q); return dt; }
      if (lift < .01 || O.whole) { if (lift < .01) lift = 0; if (free0) shows(false); return dt; }
      begins(); fluff = .25 * lift; flare = .1 * lift; air = .12 * lift; const an = LIFE.off.edge * rad * lift, r = O.brim ?? .15 * small, x = Math.sin(P.yaw), z2 = Math.cos(P.yaw); q.copy(qh).premultiply(qb.setFromAxisAngle(b.set(z2, 0, -x), an)); A.p.x += x * r * (1 - Math.cos(an)); A.p.z += z2 * r * (1 - Math.cos(an)); A.p.y += r * Math.sin(an); was.copy(A.p); nearer(0); draw(was, q); return dt; }
    if ((nearT -= dt) < 0) { nearT = .12; look(); } const m = Math.max(1, Math.round(dt * 120)); for (let i = 1; i <= m && mode === 'off'; i++) moves(dt / m, i / m);
    if (mode === 'head') { seat(A.p); q.copy(qh); shows(false); return dt; }
    was.copy(A.p).add(at); forward(); O.comes = land >= 0 ? land : 0; if (spinT < LIFE.blast.turn) { spinT += dt; if (spun) { const x = Math.min(1, spinT / LIFE.blast.turn); draw(was, qc.setFromAxisAngle(spinA, 6.2832 * (1 - (1 - x) ** 2.2)).multiply(q)); return dt; } } draw(was, q); return dt; }
  const inAir = () => mode === 'off', no = () => {}; Object.defineProperty(O, 'lean', { get: () => [sp.x, sp.z] });
  // a push from outside; after it, it steers again by itself
  const push = (k, x, y, z2) => { goes(k); if (mode !== 'off') return; land = -1; loose = 0; A.v.x += x; A.v.y += y; A.v.z += z2; };
  return { O, get mode() { return mode; }, get why() { return why; }, pat: null, get body() { return { p: mode === 'off' ? was : A.p, v: A.v }; }, get away() { return mode === 'head' || mode === 'hand' ? 0 : t; }, get ready() { return own() && mode === 'head'; }, own, full, head: h1, /* the throw asks: does something stand before it there? */ hidden(p) { A.p.copy(p); if ((nearT -= 1 / 60) < 0) { nearT = .1; look(); } return veiled(p); }, step(dt) { pend += dt; }, run, home() { hurry = true; }, sit,
    take() { if (mode !== 'head' || !own()) return false; sit(); mode = 'hand'; free0 = true; return true; }, /* p, v, r: where it is as it comes flying back, how fast, how it stands: the last metre it flies by itself */ give(p, v, r) { if (mode !== 'hand') return; if (!p) { O.free = true; sit(); return; } shows(true); fluff = air = 1; A.p.copy(p); was.copy(p); at.set(0, 0, 0); q.copy(r); A.v.copy(v).clampLength(0, fly()); mode = 'off'; why = 'throw'; t = .5; O.free = true; land = -1; loose = 9; stuck = climb = ghost = 0; swing = 0; yaw = P.yaw; hurry = false; },
    storm(on, k) { cool = 0; stormOn = on; heat = k; }, kick() { if (mode !== 'off' || !stormOn) return; const [u, x] = LIFE.storm.kick; loose = Math.min(loose, .2); A.v.x += rnd(-x, x); A.v.z += rnd(-x, x); A.v.y += rnd(.4, 1) * u; },
    // HE SHOOTS (weapons call it once for each shot): strength 1 = the shotgun, a pistol about .4, one round of a fast gun about .1; yaw = where he shoots, if not where he stands
    shot(strength = 1, y = P.yaw) { if (!full || !own() || stormOn || S.calm || mode === 'hand') return; const K = LIFE.shot, g = strength * (S.indoors ? .6 : 1); fire += g; if (fire < K.stir && mode === 'head') return; const k = g * (1 - .93 * clamp((A.p.y - h1.y) / K.near, 0, 1)); push('shot', -Math.sin(y) * K.back * k, K.up * k, -Math.cos(y) * K.back * k); },
    // his own blows leave it on, the big ones rock it
    punched(D) { rock(-(D?.x || 0) * .6, -1, LIFE.spring.blow); }, struck(d, bite, big) { if (!bite && !big && d) rockTo(d.x, d.z, LIFE.spring.hit); if (!full || mode === 'hand' || !own() || S.indoors && !bite) return false; if (!bite && !big) return false; if (inAir()) return bite; const l = Math.hypot(d.x, d.z) || 1, [k, u] = LIFE.hit; push('hit', d.x / l * k, u, d.z / l * k); return true; },
    near: () => false, slaps: 0, grab: no, slap: no, loose: no, info: () => ({ mode, why, gap: +(mode === 'off' ? was : A.p).distanceTo(h1).toFixed(3), t: +t.toFixed(2), held: mode === 'head' ? 1 : 0, land: +land.toFixed(2), flip: -1, lift: +lift.toFixed(2), late: +late.toFixed(2), stuck: +stuck.toFixed(2) }) };
}
