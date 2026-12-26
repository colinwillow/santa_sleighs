// GLORIA'S NUMBER on the stage of the North Pole (docs/areas/club.md). Four Christmas sweaters, one below the other; deadpan, dignified, forty years on the job. The club calls it: A.club.star = await act(A, H)   { time, come(), step(dt, t), gone() }
// Everything is a table: WAY = where she stands and looks, SAY = sounds, PULLS = the sweaters, SHOTS = what the seat sees. Her feet are planted and step (feet below), only the long walk is a clip.
// The seat view: when the curtain opens and no thumb is on the glass, he sits at the front of the bar and the picture stays there. Any push of a stick, or a button, gives the camera back at once.
import * as T from 'three';
import { gloria } from './gloria.js';
import { sweaters } from './gloria_sweater.js';
import { rig } from '../santa/rig.js';
import { hatOff } from '../santa/hatoff.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), PI = Math.PI;
// seconds. walk: from the curtain; tada; pick: she bends for the wool; leave: she goes
const TT = { walk: .7, there: 6.2, tada: 29.9, clap: 33.4, down: 35.4, pick: 38.0, on: 39.6, dressed: 41.2, again: 41.7, leave: 43.6 }; export const TIME = 50;
// [t, x, z from the middle of the stage, yaw]: she shifts from one to the next, foot by foot
const WAY = [[6.2, 0, 0, 0], [7.0, 0, 0, 0], [7.9, .30, 0, 0], [8.4, .30, 0, 0], [9.3, 0, 0, 0], [9.6, 0, 0, 0], [10.5, -.30, 0, 0], [10.9, -.30, 0, 0], [11.8, 0, 0, 0], [12.0, 0, 0, 0], [13.6, 0, 0, PI], [14.1, 0, 0, PI], [15.7, 0, 0, PI * 2], [35.8, 0, 0, PI * 2], [37.6, .42, -.22, PI * 2 + 1.15], [43.2, .42, -.22, PI * 2 + 1.15], [44.4, .30, -.40, PI * 3]];
// clip by clip
const CLIP = [[0, 'stand'], [TT.walk, 'walk'], [TT.there, 'stand'], [7.0, 'shuffle'], [11.9, 'stand'], [18.0, 'yawn'], [20.6, 'stand'], [44.6, 'walk']];
// from, to, and how long she holds it up before it goes to the pile
const PULLS = [[22.6, 25.0, .55], [26.0, 27.2, .18], [27.75, 28.5, .06], [28.85, 29.35, .02]], FLY = .42;
const SAY = [[.5, 'ms_cough', .5, .85], [1.5, 'ms_cough', .35, 1.1], [16.2, 'st_creak', .5, 1.5], [18.3, 'ci_yawn', .55, 1.12], [TT.tada, 'st_bell', 1, .8], [TT.tada + .05, 'ms_rustle', .5, 1.3], [32.0, 'ms_cough', .35, .9], [38.5, 'ms_rustle', .7, .8], [39.7, 'ms_rustle', .6, 1.1], [42.3, 'ms_rustle', .7, .8], [43.0, 'st_creak', .4, 1.2]];
// what the seat sees: [from, place, point it looks at, height of the picture as an angle in degrees upright / sideways, metres it creeps closer]
const SHOTS = [[-9, [-.02, 2.06, 4.20], [.14, 1.55, -1.95], 50, 40, .35], [18.0, [.34, 2.32, -.42], [.0, 2.23, -1.9], 34, 30, .05], [21.9, [-.02, 2.06, 4.20], [.14, 1.55, -1.95], 49, 39, .55], [35.6, [-.02, 2.06, 4.20], [.22, 1.5, -2.1], 50, 40, 0]];
const SEAT = 4;
export async function act(A, H) {
  const S = H.S, root = A.root, ry = root.rotation.y, w = (x, y, z, o = V()) => root.localToWorld(o.set(x, y, z)), mark = A.spots.gloria_mark.at, back = A.spots.gloria_curtain.at;
  const p = await gloria(S, { at: [0, -50, 0], yaw: 0, alone: 1 }), W = await sweaters(S, p), B = p.B, R = rig(B), O = hatOff(H.B).catch(() => null), RS = rig(H.B); let hat = null; O.then(o => { if (o) { hat = o; S.scene.add(o.hat); } }); p.seat = true; p.deaf = () => true; B.root.visible = false;
  const all = Object.values(B.bones), was = all.map(b => b.quaternion.clone()), qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), a = V(), b = V(), c = V(), bone = n => B.bones['mixamorig_' + n]; let held = false, pose0 = null;
  const say = (n, v, r) => A.say(n, v, r), turn = (n, axis, r) => { if (Math.abs(r) < 1e-4) return; const o = bone(n); o.parent.getWorldQuaternion(qa); qb.setFromAxisAngle(axis, r); o.quaternion.premultiply(qc.copy(qa).invert().multiply(qb).multiply(qa)); o.updateMatrixWorld(true); };
  // ---- her feet: they stand where they stand; when she has moved on from one of them it takes a step
  const F = { k: 0, set: null, L: null, R: null, sway: 0, low: 0 }, SIDE = [['Left', 1], ['Right', -1]]; const STEP = { time: .40, high: .055, far: .05, turn: .30, ahead: .5 };
  const learn = () => { /* how her feet stand under her when she just stands */ B.root.getWorldQuaternion(qa); const e = SIDE.map(([s, k]) => { const f = bone(s + 'Foot'), o = B.root.worldToLocal(a.setFromMatrixPosition(f.matrixWorld)).clone(), q = qa.clone().invert().multiply(f.getWorldQuaternion(new T.Quaternion())); return { o, q, k }; }); const z = (e[0].o.z + e[1].o.z) / 2, y = Math.min(e[0].o.y, e[1].o.y); for (const q of e) q.o.set(q.k * .115, y, z + (q.k > 0 ? .03 : -.02)); F.set = e; };
  const foot = (s, x, z, yaw, o) => { const q = F.set[s].o, n = Math.sin(yaw), m = Math.cos(yaw); o.x = x + m * q.x + n * q.z; o.z = z - n * q.x + m * q.z; o.yaw = yaw; return o; };
  const land = () => { SIDE.forEach((_, i) => { const f = bone(SIDE[i][0] + 'Foot'); a.setFromMatrixPosition(f.matrixWorld); F[i] = { x: a.x, z: a.z, yaw: p.yaw, t: -1, y: 0 }; }); };
  const want = {}, feet = (dt, vx, vz, vr) => { const k = STEP.ahead * STEP.time * 1.6, tx = p.pos.x + vx * k, tz = p.pos.z + vz * k, tr = p.yaw + vr * k; let up = -1; for (const i of [0, 1]) if (F[i].t >= 0) up = i;
    if (up < 0) { let best = 1, pick = -1; for (const i of [0, 1]) { foot(i, tx, tz, tr, want); const m = Math.max(Math.hypot(want.x - F[i].x, want.z - F[i].z) / STEP.far, Math.abs(want.yaw - F[i].yaw) / STEP.turn) * (F.last === i ? .75 : 1); if (m > best) { best = m; pick = i; } } if (pick >= 0) { const f = F[pick]; f.t = 0; f.x0 = f.x; f.z0 = f.z; f.r0 = f.yaw; up = F.last = pick; } }
    if (up >= 0) { const f = F[up]; f.t += dt / STEP.time; foot(up, tx, tz, tr, want); const u = clamp(f.t), e = u * u * (3 - 2 * u); f.x = f.x0 + (want.x - f.x0) * e; f.z = f.z0 + (want.z - f.z0) * e; f.yaw = f.r0 + (want.yaw - f.r0) * e; f.y = Math.sin(u * PI) * STEP.high; if (f.t >= 1) { f.t = -1; f.y = 0; say('st_wood', .16, 1.7); } }
    F.sway += ((up < 0 ? 0 : up ? 1 : -1) * .028 - F.sway) * (1 - Math.exp(-7 * dt)); };
  const stand = k => { if (k <= 0) return; SIDE.forEach(([s], i) => { const f = F[i]; a.set(f.x, p.pos.y + F.set[i].o.y + f.y, f.z); qb.setFromAxisAngle(Y, f.yaw).multiply(F.set[i].q); R.foot(s, a, { k, turn: qb }); }); };
  // ---- her hands, in her own axes: [height of the hem, x, y, z] as in gloria_sweater.js
  const HANDS = [[0, .31, .60, .10], [1, .24, 1.18, .17], [1.5, .27, 1.48, .17], [2, .20, 1.62, .20], [3, .19, 1.26, .42]], put = (o, x, y, z) => B.root.localToWorld(o.set(x, y, z)), hold = H3 => { let q = 0; while (q < HANDS.length - 2 && HANDS[q + 1][0] < H3) q++; const f = clamp((H3 - HANDS[q][0]) / (HANDS[q + 1][0] - HANDS[q][0])); return [1, 2, 3].map(i => HANDS[q][i] + (HANDS[q + 1][i] - HANDS[q][i]) * f); };
  const lift = (u, n) => { /* the first one sticks at the hairdo, she tugs twice */ if (n) return sm(u, 0, 1) * 3; return u < .42 ? sm(u, 0, .42) * 1.62 : u < .72 ? 1.62 + .10 * Math.max(0, Math.sin((u - .42) / .30 * PI * 4)) : 1.62 + sm(u, .72, 1) * 1.38; };
  // ---- Santa takes his hat off to her
  const manners = { k: 0, on: false, bare: false }, doff = dt => { if (!hat) return; const M = manners; M.k = clamp(M.k + (M.on ? dt : -dt) / 1.5); if (M.k <= 0) { if (M.bare) { hat.bare(false); hat.hat.visible = false; M.bare = false; } return; } if (!H.B.root.visible) return; const HB = H.B, head = HB.bones.mixamorig_Head, yaw = H.P.yaw, n = Math.sin(yaw), m = Math.cos(yaw), k = M.k, off = k > .34; c.copy(hat.tip).applyMatrix4(head.matrixWorld);
    // up off his head on the right, never between the seat view and her; then before his chest
    const at = (r, y, f) => b.setFromMatrixPosition(HB.bones.mixamorig_Spine2.matrixWorld).add(a.set(-m * r + n * f, y, n * r + m * f)); if (off) { const u = sm(k, .34, .72), v = sm(k, .72, 1), q = V().copy(c); at(.42, .62, .10); q.lerp(b, u); at(.30, .36, .24); q.lerp(b, v); c.copy(q); }
    RS.hand('Right', c, { k: sm(k, 0, .30), lean: 0 }); if (off !== M.bare) { M.bare = off; hat.bare(off); hat.hat.visible = off; if (off) say('ht_cloth', .6, 1.1); } if (!off) return; RS.at('Right', 'fist', c); qb.setFromAxisAngle(Y, yaw).multiply(qc.setFromAxisAngle(X, -.35 * sm(k, .6, 1))).multiply(hat.up); a.copy(hat.tip).applyQuaternion(qb); hat.hat.matrix.compose(c.sub(a), qb, ONE); hat.hat.matrixWorldNeedsUpdate = true; }, ONE = V(1, 1, 1);
  // ---- the seat view
  const film = { on: false, t: 0, want: 0 }, free = () => { film.want = 0; H.B.nosmoke = false; if (!film.on) return; film.on = false; H.C.lens(innerWidth, innerHeight); }, busy = I => Math.hypot(I.x || 0, I.y || 0) > .3 || Math.abs(I.yaw || 0) + Math.abs(I.pitch || 0) > .004 || I.jump || I.slide;
  let idle = 9; const read = H.I.read; H.I.read = dt => { read(dt); if (busy(H.I)) { idle = 0; free(); } else idle += dt; };
  const look = () => { let q = SHOTS[0], end = TIME; for (let i = 0; i < SHOTS.length; i++) if (film.t >= SHOTS[i][0]) { q = SHOTS[i]; end = SHOTS[i + 1]?.[0] ?? TIME; } const cam = H.cam, r = innerWidth / innerHeight, tall = r < 1, u = sm(film.t, Math.max(0, q[0]), end); w(...q[1], a); w(...q[2], b); a.addScaledVector(c.subVectors(b, a).normalize(), q[5] * u); cam.position.copy(a); cam.up.copy(Y); cam.lookAt(b); const n = .08, h = n * Math.tan((tall ? q[3] : q[4]) * PI / 360), e = h * r; cam.projectionMatrix.makePerspective(-e, e, h, -h, n, 400); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true); H.B.hide(false); };
  const step0 = H.step; H.step = (dt, ...r) => { step0(dt, ...r); if (dt > 0) doff(dt); if (film.want > 0 && (film.want -= dt, H.seat?.settled || film.want <= 0)) { film.want = 0; film.on = H.B.nosmoke = true; A.club.order?.(); } if (film.on) { if (!A.inside) free(); else look(); } };
  let t0 = 0, on = false, clip = '', pull = -1, done = 0; const at = V(), old = { x: 0, z: 0, r: 0 };
  const M = mark, way = (t, o) => { let i = 0; while (i < WAY.length - 2 && WAY[i + 1][0] < t) i++; const q = WAY[i], r = WAY[i + 1], f = sm(t, q[0], r[0]); w(M[0] + q[1] + (r[1] - q[1]) * f, M[1], M[2] + q[2] + (r[2] - q[2]) * f, o); o.r = ry + q[3] + (r[3] - q[3]) * f; return o; };
  const star = { time: TIME, p, W, film, get t() { return t0; },
    come() { on = true; t0 = 0; done = 0; pull = -1; F.k = 0; clip = 'stand'; w(...back, p.pos); p.yaw = ry; p.go('stand'); B.root.visible = true; W.wear(0); W.away(); held = false; A.club.pile(1); if (idle > .8 && A.inside && H.P.grounded !== false && !window.DRIVE?.on) { const s = H.seat; if (!s?.busy) A.sitAt(H, SEAT, true); film.want = 1.5; } },
    gone() { on = false; free(); manners.on = false; B.root.visible = false; W.wear(null); W.away(); W.step(false); A.club.pile(1); },
    step(dt, t) { if (!on) return; const was0 = t0; t0 = t; film.t = t; const ran = x => was0 < x && t >= x, show = A.club.stage; if (dt <= 0) return;
      for (const [x, n, v, r] of SAY) if (ran(x)) say(n, v, r); for (const [x, n] of CLIP) if (t >= x && x >= done) { done = x + .001; if (n !== clip) { clip = n; p.go(n); if (n === 'yawn') p.A.yawn.time = 2.3; } }
      // the clips begin where they left off, whatever was laid on top is taken away first
      if (held) all.forEach((o, i) => o.quaternion.copy(was[i])); if (pose0) B.model.position.copy(pose0);
      const walks = t >= TT.walk && t < TT.there || t > 44.6;
      if (walks) { if (t < 20) p.walk(w(M[0], M[1], M[2], at).x, at.z, dt); else p.walk(w(back[0], back[1], back[2] - .3, at).x, at.z, dt); if (t < 20 && Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < .08 && clip === 'walk') { clip = 'stand'; p.go('stand'); } } else if (t >= TT.there) { way(t, at); const k = 1 - Math.exp(-9 * dt); p.pos.x += (at.x - p.pos.x) * k; p.pos.z += (at.z - p.pos.z) * k; p.yaw += t < TT.there + .8 ? wrap(at.r - p.yaw) * k : (at.r - p.yaw) * k; }
      p.step(dt); all.forEach((o, i) => was[i].copy(o.quaternion)); held = true; pose0 = (pose0 || V()).copy(B.model.position); if (!F.set) { p.step(0); learn(); }
      // feet
      const plant = !walks && t >= TT.there - .2; if (plant && !F.k) land(); if (!plant && t > 20 && F.k) F.k = 0; if (t < TT.walk) F.k = 0; if (plant) { F.k = Math.min(1, F.k + dt / .25); feet(dt, (p.pos.x - old.x) / dt, (p.pos.z - old.z) / dt, (p.yaw - old.r) / dt); } else F.sway *= Math.exp(-6 * dt); old.x = p.pos.x; old.z = p.pos.z; old.r = p.yaw;
      const s = Math.sin(p.yaw), n = Math.cos(p.yaw), side = a.set(n, 0, -s).clone(), fwd = b.set(s, 0, n).clone();
      const cramp = sm(t, 15.9, 16.05) * (1 - sm(t, 16.95, 17.1)), sore = sm(t, 17.0, 17.35) * (1 - sm(t, 17.8, 18.2)), clock = sm(t, 20.2, 20.6) * (1 - sm(t, 21.7, 22.1)), bend = sm(t, TT.pick, TT.pick + .6) * (1 - sm(t, 38.9, 39.5)) + sm(t, TT.again, TT.again + .6) * (1 - sm(t, 42.6, 43.4)), ta = sm(t, TT.tada, TT.tada + .22) * (1 - sm(t, TT.down, TT.down + .9)), peek = sm(t, 13.7, 13.9) * (1 - sm(t, 14.2, 14.5)), sigh = sm(t, 34.0, 34.5) * (1 - sm(t, 35.0, 35.6));
      B.model.position.y -= .012 * F.k + .20 * bend + .01 * cramp; B.model.position.x += F.sway * F.k; B.root.updateMatrixWorld(true);
      { const shim = Math.sin(t * 27) * cramp; turn('Spine', Y, shim * .10); turn('Spine2', Y, shim * .14); turn('Spine', fwd, shim * .03); turn('Spine', side, .55 * bend + .04 * sigh - .06 * ta + .10 * sore); turn('Neck', Y, peek * -.75); turn('Head', Y, peek * -.6 + clock * .25 + .10 * Math.sin(t * .9) * ta); turn('Head', side, clock * .16 + .16 * sigh - .10 * ta + .15 * sore); turn('Head', fwd, -.12 * sore); }
      if (plant) stand(F.k);
      // the sweaters
      let i = -1; for (let j = 0; j < 4; j++) if (t >= PULLS[j][0] - .3) i = j; let kL = 0, u = 0; if (i >= 0) { const [x0, x1, h] = PULLS[i], z = x1 + h; if (t < x0) { if (t < (PULLS[i - 1]?.[1] ?? 0) + (PULLS[i - 1]?.[2] ?? 0) + FLY) i -= 1; } const [y0, y1, h2] = PULLS[i]; u = clamp((t - y0) / (y1 - y0)); const H3 = lift(u, i), rel = y1 + h2; kL = sm(t, y0 - .3, y0) * (1 - sm(t, rel, rel + .3));
        if (t >= y0 && pull < i) { pull = i; W.wear(i < 3 ? i + 1 : null); say('ms_rustle', .7, 1 + i * .1); } if (t >= y0 && t < rel) W.pull(i, H3 / 3); else if (t >= rel && t < rel + FLY) { const g = A.parts['pile' + (i + 1)] || A.parts.pile0; W.fly(i, w(1.0, g.position.y + .22 + i * .12, M[2] - .7, at), (t - rel) / FLY); } else if (t >= rel + FLY && t < TT.pick) W.away(); if (ran(rel + FLY)) { A.club.pile(i + 2); say('dn_flop', .6, .9 + i * .08); }
        if (kL > 0 && t < rel + .35) { const q = hold(t < y0 ? 0 : H3), th = sm(t, rel - .12, rel + .12); turn('Head', side, .22 * sm(H3, 1.1, 1.6) * (1 - sm(H3, 2.1, 2.6))); for (const [sd, k] of SIDE) R.hand(sd, put(c, k * q[0] + th * .32, q[1] + th * .06, q[2] - th * .10), { k: kL, lean: k > 0 ? .25 : 0 }); } }
      // the other things her hands do
      if (sore > 0) R.hand('Right', put(c, -.10, .92, -.22), { k: sore, at: 'palm' }); if (clock > 0) { R.hand('Left', put(c, .06, 1.10, .36), { k: clock, at: 'wrist' }); }
      if (ta > 0) for (const [sd, k] of SIDE) R.hand(sd, put(c, k * .52, 1.50 + .015 * Math.sin(t * 2 + k), .10), { k: ta, palm: fwd, lean: 0 });
      // the first one goes on again, the others under her arm
      if (t > TT.pick) { const g = t < TT.again ? sm(t, TT.pick, TT.pick + .6) * (1 - sm(t, TT.dressed, TT.dressed + .3)) : sm(t, TT.again, TT.again + .6), up = t < TT.again ? sm(t, 38.7, 39.5) : sm(t, 42.4, 43.4), v = 1 - sm(t, TT.on, TT.dressed), q = hold(v * 3), f = t < TT.again ? sm(t, 38.9, TT.on) : 0; for (const [sd, m] of SIDE) R.hand(sd, put(c, m * (.17 + (q[0] - .17) * f), (.42 + .44 * up) * (1 - f) + q[1] * f, (.46 - .06 * up) * (1 - f) + q[2] * f), { k: g, at: f > .5 ? 'fist' : 'palm', lean: m > 0 ? .3 : 0 });
        if (ran(38.6)) { A.club.pile(4); } if (ran(42.3)) { A.club.pile(1); } if (t > 38.6 && t < TT.dressed) W.pull(0, v); else if (t >= TT.dressed && t < 42.3) { if (W.on !== 0) { W.wear(0); W.away(); } } else if (t >= 42.3) W.pull(1, 1); }
      W.step(true);
      // the light goes with her
      root.worldToLocal(c.copy(p.pos)); show.to = [c.x, M[1], c.z]; show.up = 1.05; show.bright = 1 + .6 * ta; if (ran(TT.tada + .7)) manners.on = true; if (ran(46.5)) manners.on = false; if (ran(TT.clap)) A.club.clap(); } };
  return star;
}
