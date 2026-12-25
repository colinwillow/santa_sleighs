// THE TWO MEN IN THEIR YARDS. Body, clips, turning and walking come from pieces/corner/people (person.js); this file only knows what each of them does in the feud: where he may walk, what makes him furious or frightened.
// Each is an item of a layout: `yard/grump_man` on the spot of `yard/grump_house`, `yard/meek_man` on the spot of `yard/meek_house`, same turn. All places below are in the axes of that house. In the inventory, where nobody lives, only what belongs to him stands there.
import * as T from 'three';
import { yawOf, limb, lathe, egg, soft, santa, INK } from './util.js';
import { BALLS, THUD } from './balls.js';
import { U } from '../../pieces/corner/look.js';
import { RAGE, FEAR, RING, WORD, OUT, root, hears, shoutAt } from './feud.js';
const FL = .36, W = new T.Vector3(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), some = (a, last) => { const b = a.filter(n => n !== last); return b[Math.floor(Math.random() * b.length)]; };
// the porch is a deck with one step; everything else is snow
const floor = (x, z, w) => Math.abs(x) > w || z > 2.2 ? 0 : z > 1.78 ? FL / 2 : FL;
const HOMES = {};
// one person living at the place of an item: comes when the item first stands in a street, goes when it is taken away
function lives(who, o) {
  const M = { p: null, g: null, S: null, at: 0, rate: { ...o.rate }, here: false, y: 0 }; let asked = false;
  const show = v => { if (!M.p || M.here === v) return; M.here = v; M.p.B.root.visible = v; const L = M.S.solids, i = L.indexOf(M.p.solid); if (v && i < 0) L.push(M.p.solid); if (!v && i >= 0) L.splice(i, 1); };
  Object.assign(M, { show, x: o.at[0], z: o.at[1],
    ready(parts) {
      const S = globalThis.CORNER?.S, g = M.g = root(parts); if (!S || !g.parent) return false; M.at = U.uT.value;
      if (!asked) { asked = true; M.S = S; g.addEventListener('removed', () => show(false)); }
      if (M.p) return true;
      // there is one of him in the whole town. His yard may be cleared away and built anew as often as Santa comes and goes: the same man moves in again. Where he is at home elsewhere, this house stays quiet
      const h = HOMES[who] ||= { p: null, own: null, rate: M.rate }; if (h.own && h.own !== M && h.own.g?.parent && Math.abs(U.uT.value - h.own.at) < .5) return false; h.own = M; W.set(M.x, FL, M.z); g.localToWorld(W); const at = W.toArray();
      if (h.p) { Object.assign(h.rate, o.rate); M.rate = h.rate; M.p = h.p; M.p.pos.fromArray(at); M.p.yaw = yawOf(g); M.p.go(o.loops[0]); M.y = FL; M.here = M.p.B.root.visible; show(true); return true; }
      if (!h.asked) { h.asked = true; import('../../pieces/corner/people/person.js').then(m => m.person(S, who, { at, yaw: yawOf(g), loops: o.loops, pace: o.pace, rate: h.rate, fast: o.fast })).then(q => { q.B.root.traverse(k => { if (k.isMesh) k.userData.noShadow = 1; }); /* nobody sees him before his house asks for him: it may be gone again by now */ q.B.root.visible = false; const i = S.solids.indexOf(q.solid); if (i >= 0) S.solids.splice(i, 1); h.p = q; /* his yard is asleep or away: the street's clock runs on and nobody has moved him */ setInterval(() => { const n = h.own; if (n?.p && (!n.g.parent || Math.abs(U.uT.value - n.at) > .5)) n.show(false); }, 400); }).catch(e => console.warn(who, e)); }
      return !!M.p; },
    // from the house's axes to the street's
    yaw: a => a + yawOf(M.g), to(x, z) { return M.yaw(Math.atan2(x - M.x, z - M.z)); },
    // Santa in the way: d = how far, ahead = he stands where the way goes
    santa(m, x, z) { if (!m || Math.abs(m.y - M.y) > .28) return null; const dx = m.x - M.x, dz = m.z - M.z, d = Math.hypot(dx, dz) || 1e-4, l = Math.hypot(x - M.x, z - M.z) || 1e-4; return { d, dx: dx / d, dz: dz / d, ahead: d < .86 && (dx * (x - M.x) + dz * (z - M.z)) / d / l > .35 && l > .1 }; },
    // backwards, as far as there is room: the walking clip runs the other way round
    back(q, dt, v = .75) { const R = M.z > 2.2 ? o.yard : o.deck, x = Math.max(R[0], Math.min(R[1], M.x - q.dx * v * dt)), z = Math.max(R[2], Math.min(R[3], M.z - q.dz * v * dt)), went = Math.hypot(x - M.x, z - M.z); M.p.go('walk'); const w = M.p.A.walk, l = M.p.len('walk'); w.time = (w.time + l * 2 - 2.2 * dt * (M.rate.walk || 1)) % l; M.x = x; M.z = z; return went > v * dt * .35; },
    walk(x, z, dt, n) { M.g.localToWorld(W.set(x, 0, z)); const done = M.p.walk(W.x, W.z, dt, n); M.g.worldToLocal(W.copy(M.p.pos)); M.x = W.x; M.z = W.z; return done; },
    path(P, dt, n) { if (P.length && M.walk(...P[0], dt, n)) P.shift(); return !P.length; },
    stand(dt) { M.y += (floor(M.x, M.z, o.w) - M.y) * (1 - Math.exp(-13 * dt)); M.g.localToWorld(W.set(M.x, M.y, M.z)); M.p.pos.copy(W); M.p.step(dt); } }); return M;
}
// ---- THE OLD MAN. Watches from his porch, walks up and down, goes to his bell and rings it at people. On the square he shouts; the second time he comes down
const POST = [[.35, 1.02], [1.0, 1.36]], BELL = [-.33, 1.12], DOWN = [[-.1, 1.3], [-.1, 2.5], [.35, 3.3]], UP = [[-.1, 2.5], [-.1, 1.3], POST[0]];
export function hisMan(P, o = {}) {
  // his thermos, and the cup nobody is offered
  const B = P.part('thermos', { at: [2.55, FL, .55], mat: 'metal', hp: 3 }); lathe(B, [[.055, 0], [.055, .2], [.035, .25], [.035, .27]], { c: 0x7b3a2c, t: 'paint' }, 8); lathe(B, [[.042, .26], [.042, .32], [0, .325]], { c: 0xb9c0b0, t: 'metal' }, 8); lathe(B.push(.16, 0, .05), [[.03, 0], [.042, .06], [.036, .06], [0, .045]], { c: 0xb9c0b0, t: 'metal' }, 7); B.pop();
  P.spot('stand', [POST[0][0], FL, POST[0][1]]); P.spot('bell', [BELL[0], FL, BELL[1]]); P.spot('down', [DOWN[2][0], 0, DOWN[2][1]]);
  const M = lives('oldman', { at: POST[0], loops: ['cross', 'hips', 'walk'], pace: .49, rate: { walk: 1 }, w: 3, deck: [-.25, 1.25, .4, 1.38], yard: [-1.5, .75, 2.5, 4.6] }), a = {}, b = {}, c = {}; let poke = null, tired = 0, mine = null; let mode = 'watch', wait = 3, here = 0, last = '', hot = 0, times = 0, left = 0, path = [], bell = 8;
  const calm = () => M.p.go(Math.random() < .5 ? 'cross' : 'hips'), say = l => { last = some(l, last); M.p.go(last); };
  return { acts: { cough: { time: .5, quiet: 1, move() { } }, slipper: { time: .55, quiet: 1, move() { } } }, step(dt, t, p, s) {
    const rage = hears(p, RAGE, a), word = hears(p, WORD, b), tins = hears(p, FEAR, c), once = n => { s[n].k = 0; s[n].to = 1; }; for (const n of ['cough', 'slipper']) if (s[n].k === 1) s[n].k = s[n].to = 0; if (!M.ready(p)) return; M.show(true); const m = santa(p), q = M.p, d = m ? Math.hypot(m.x - M.x, m.z - M.z) : 30, at = m ? M.to(m.x, m.z) : M.yaw(0); if (d > 34) return; hot -= dt; wait -= dt; bell -= dt; tired -= dt; left -= dt; M.rate.walk = mode === 'down' ? 2.1 : mode === 'back' ? 1.4 : 1.05;
    const ball = word && WORD.what === 'ball'; if (ball) mine = BALLS[BALLS.length - 1]; if (mine && (!BALLS.includes(mine) || left < -1)) mine = null;
    if (rage || ball) { times = hot > 0 ? times + 1 : 1; hot = 30; left = 8; once('cough'); if (mode !== 'down' && mode !== 'there') { bell = Math.max(bell, 12); if (times > 1) { mode = 'down'; path = M.z > 1.8 ? DOWN.slice(-1) : DOWN.map(x => x); q.go('walk'); } else { mode = 'yell'; q.go('fist'); last = 'fist'; } } }
    if (mode === 'watch' && (word || tins) && !ball) { once('cough'); last = tins ? 'no' : WORD.what === 'chair' ? 'fist' : 'wave'; q.go(last); wait = 1; }
    const angry = l => { q.face(mine ? Math.atan2(mine.p.x - q.pos.x, mine.p.z - q.pos.z) : at, dt, 4.5); if (q.now === 'walk') say(l); else if (q.done) { say(l); if (Math.random() < .5) once('cough'); } };
    // somebody stands on his slippers: a step back, one finger, and that somebody is further away
    const go = mode === 'watch' ? (q.now === 'walk' ? POST[here] : null) : path[0], near = M.santa(m, ...(go || [M.x, M.z])), H = globalThis.CORNER?.H?.P;
    if (!poke && near && tired <= 0 && (near.d < .8 || (q.now === 'walk' && near.ahead))) poke = { t: 0, was: q.now, room: true, out: false };
    if (poke) { poke.t += dt; const turned = q.face(at, dt, 8) < .4; if (!poke.out) { if (near && near.d < .92 && poke.t < .75 && poke.room) poke.room = M.back(near, dt); else { if (q.now === 'walk') q.go(last = 'hips'); if (turned && poke.t > .3) { poke.out = true; poke.t = 0; if (q.now === 'point') q.go('hips'); q.go(last = 'point'); once('cough'); } } }
      else { if (near && H && poke.t > .3 && poke.t < .85 && near.d < 1.65) { const c = Math.sin(yawOf(M.g)), e = Math.cos(yawOf(M.g)), x = near.dx * e + near.dz * c, z = -near.dx * c + near.dz * e, v = near.d < .84 ? 1.7 : 3.1, is = H.vel.x * x + H.vel.z * z; if (is < v) { H.vel.x += x * (v - is); H.vel.z += z * (v - is); } } if (poke.t > 1.5) { tired = .4; if (poke.was === 'walk' && path.length || go) q.go('walk'); else if (mode === 'watch') { wait = 1.5; } poke = null; } } }
    else if (mode === 'yell') { if (left < 0 && q.done) { mode = 'watch'; calm(); wait = 1.5; } else angry(['fist', 'point', 'wave']); }
    else if (mode === 'down') { if (M.path(path, dt)) { mode = 'there'; left = Math.max(left, 7); say(['point', 'fist']); once('cough'); } }
    else if (mode === 'there') { if (q.done && (d > 6 || left < 0)) { mode = 'back'; path = UP.map(x => x); q.go('walk'); } else angry(['point', 'fist', 'point', 'wave']); }
    else if (mode === 'back') { if (M.path(path, dt)) { mode = 'watch'; here = 0; calm(); wait = 2; } }
    else if (mode === 'bell') { if (path.length) { if (M.path(path, dt)) { q.go('wave'); last = 'wave'; left = .5; } } else { q.face(at, dt, 4); if (left < 0 && left > -9) { shoutAt(p, RING); left = -10; } if (q.done) { mode = 'back'; path = [POST[0]]; q.go('walk'); } } }
    else if (q.now === 'walk') { if (M.walk(...POST[here], dt)) { calm(); wait = 3 + Math.random() * 4; } }
    else { const mad = d < 8.5; q.face(mad ? at : M.yaw(0), dt, mad ? 3 : 1.6);
      if (!['cross', 'hips'].includes(q.now)) { if (q.done) { calm(); wait = mad ? (d < 4 ? .5 : 1.8) + Math.random() * 1.4 : 4 + Math.random() * 4; } }
      else if (wait <= 0) { if (d > 3 && d < 11 && bell < 0) { bell = 26; mode = 'bell'; path = [BELL]; q.go('walk'); } else if (mad) say(d < 4 ? ['fist', 'point'] : ['fist', 'point', 'wave', 'no']); else if (Math.random() < .5) { here = 1 - here; q.go('walk'); wait = 9; } else { q.go(Math.random() < .5 ? 'no' : q.now === 'cross' ? 'hips' : 'cross'); wait = 4 + Math.random() * 4; } } }
    if (q.now === 'walk' && !s.slipper.to) once('slipper'); M.stand(dt); } };
}
// ---- THE NEIGHBOUR. Dares as far as his step, his snowman and his periscope. Tins, shots, somebody near: he jumps, runs in, and the house shuts itself. After a while a bolt goes back, then the next one
const YARD = [-4.3, 4.3, 2.5, 4.4], HOME = [.86, 1.06], DOOR = [.06, .85], IN = [.02, -.42], STEP = [[.05, 1.35], [0, 2.42]], TRIPS = [{ to: [[1.7, 2.45]], look: [2.55, 3.35], do: ['look', 'wring'] }, { to: [[-2.35, 2.42], [-4.05, 1.62]], look: [-9, 1.62], do: ['peek', 'look'] }];
export function itsMan(P, o = {}) {
  // rubber boots, side by side, exactly; and an umbrella, just in case
  const B = P.part('boots', { at: [1.5, FL, .3], mat: 'cloth', hp: 3 }); for (const s of [-1, 1]) { soft(B, [[s * .075, .27, 0], [s * .075, .08, 0], [s * .075, .045, .1]], [[.05, .055], [.045, .05], [.045, .04]], 4, { c: 0xd9b24a, t: 'paint' }, 6); } B.path([[-.16, -.0, .18], [.16, 0, .18]], .012, 0xe6dcc0, 0); limb(B, [[.2, .03, -.18], [.22, .55, -.25], [.225, .75, -.265]], [.02, .05, .012], { c: 0x3f6256, t: 'cloth' }, 6); B.path([[.225, .74, -.265], [.23, .84, -.27], [.19, .87, -.27], [.17, .83, -.27]], .02, 0x5b4632, 0);
  P.spot('stand', [HOME[0], FL, HOME[1]]); P.spot('snowman', [1.7, 0, 2.45]); P.spot('periscope', [-4.05, 0, 1.62]);
  const LOOPS = ['idle', 'wring', 'walk', 'run', 'cower'], M = lives('neighbour', { at: HOME, loops: LOOPS, pace: { walk: .75, run: 2.48 }, rate: { walk: 1.35, run: 1.25 }, fast: { startle: .12, run: .2 }, w: 1.9, deck: [-.7, 1.6, .5, 1.4], yard: YARD }), a = {}, b = {}, c = {}, u = new T.Vector3(); let stuck = 0, round = 0; let mode = 'home', wait = 4, last = '', path = [], trip = null, safe = 0, noise = false, beat = 0, was = null, deaf = 0;
  const loud = S => { if (S.loud?.feud) return; const f = S.loud; S.loud = (at, far = 13) => { f?.(at, far); if (M.p && Math.hypot(at.x - M.p.pos.x, at.z - M.p.pos.z) < far) noise = true; }; S.loud.feud = true; }, back = () => (M.x < -1 ? [[-2.35, 2.42]] : []).concat(M.z > 1.8 ? [STEP[1], STEP[0]] : []);
  // something round lies in his snow. He goes and looks at it, from a metre away
  const visit = () => { for (const k of BALLS) { if (k.mode !== 'free' || k.v.lengthSq() > .01) continue; M.g.worldToLocal(u.copy(k.p)); if (Math.abs(u.x) > 4.2 || u.z < 2.3 || u.z > 4.9 || Math.random() < .3) continue; const s = u.x > .4 ? -1 : 1, x = u.x + s * .95; return { to: [[x, Math.max(2.45, Math.min(4.3, u.z))]], look: [u.x, u.z], do: ['peek', 'look'] }; } return null; };
  return { acts: { gasp: { time: .4, quiet: 1, move() { } }, feet: { time: .3, quiet: 1, move() { } } }, step(dt, t, p, s) {
    const tins = hears(p, FEAR, a), rage = hears(p, RAGE, b), thud = hears(p, THUD, c), once = n => { s[n].k = 0; s[n].to = 1; }; for (const n of ['gasp', 'feet']) if (s[n].k === 1) s[n].k = s[n].to = 0; if (!M.ready(p)) return; const q = M.p, m = santa(p), d = m ? Math.hypot(m.x - M.x, m.z - M.z) : 30, dh = m ? Math.hypot(m.x, m.z - 1) : 30, sp = m && was ? Math.hypot(m.x - was.x, m.z - was.z) / Math.max(dt, .004) : 0; if (m) (was ||= new T.Vector3()).copy(m); loud(M.S);
    if (OUT.seen < t - .5) { OUT.on = mode !== 'in'; OUT.door = 0; } OUT.seen = t; root(p).getWorldPosition(OUT.p); wait -= dt; beat += dt; deaf -= dt; const at = m ? M.to(m.x, m.z) : M.yaw(0), bad = tins || noise || (thud && Math.hypot(THUD.p.x - q.pos.x, THUD.p.z - q.pos.z) < 6) || BALLS.some(k => k.v.lengthSq() > .8 && k.mode === 'free' && Math.hypot(k.p.x - q.pos.x, k.p.z - q.pos.z) < 1.6) || d < 2.9 || (d < 5 && sp > 4.4 && sp < 20), inside = mode === 'in' || mode === 'unlock'; noise = false; round -= dt;
    M.show(!inside); if (d > 34 && !inside) return;
    // what frightens him frightens him wherever he is
    if (bad && !inside && mode !== 'scared' && mode !== 'flee' && mode !== 'enter' && mode !== 'stuck') { mode = 'scared'; beat = 0; q.go('startle'); once('gasp'); }
    if (rage && mode === 'home') { mode = 'duck'; beat = 0; q.go('cower'); once('gasp'); }
    if (mode === 'scared') { q.face(at, dt, 8); if (beat > (M.z > 1.8 ? .7 : 1.0)) { mode = 'flee'; OUT.door = 1; path = [...back(), DOOR]; q.go('run'); } }
    else if (mode === 'flee' && path.length && M.santa(m, ...path[0])?.ahead && M.z > 2.4 && round <= 0) { const k = M.santa(m, ...path[0]), e = -k.dz * (path[0][0] - M.x) + k.dx * (path[0][1] - M.z) > 0 ? 1 : -1; round = 1.2; path.unshift([Math.max(YARD[0], Math.min(YARD[1], M.x - k.dz * e)), Math.max(YARD[2], Math.min(YARD[3], M.z + k.dx * e))]); }
    // no way past him: small, eyes shut, until he is gone
    else if (mode === 'flee' && path.length && round <= 0 && M.santa(m, ...path[0])?.ahead) { mode = 'stuck'; stuck = 0; q.go('cower'); once('gasp'); }
    else if (mode === 'stuck') { q.face(M.yaw(Math.atan2(M.x - m.x, M.z - m.z)), dt, 5); stuck = d > 1.5 ? stuck + dt : 0; if (stuck > .5) { mode = 'flee'; OUT.door = 1; path = [...back(), DOOR]; q.go('run'); } }
    else if (mode === 'flee') { if (!s.feet.to) once('feet'); if (M.path(path, dt, 'run')) { if (OUT.k > .55) { mode = 'enter'; path = [IN]; } else q.face(M.yaw(Math.PI), dt, 9); } }
    else if (mode === 'enter') { M.path(path, dt, 'run'); if (M.z < -.02) { mode = 'in'; safe = 0; beat = 0; OUT.on = false; } }
    else if (mode === 'in') { if (beat > .18) OUT.door = 0; if (bad || dh < 6.2) safe = 0; else safe += dt; if (safe > 5) { mode = 'unlock'; beat = 0; OUT.on = true; } }
    // the bolts go back, the door opens a crack, somebody listens
    else if (mode === 'unlock') { if (tins || dh < 4) { mode = 'in'; safe = 0; beat = 0; OUT.on = false; } else if (OUT.lock > .06) beat = 0; else { OUT.door = beat < 1.8 ? .24 : 1; if (beat > 1.8 && OUT.k > .8) { mode = 'come'; M.x = IN[0]; M.z = -.05; M.y = FL; q.yaw = M.yaw(0); path = [DOOR, HOME]; q.go('walk'); M.show(true); } } }
    else if (mode === 'come') { if (M.path(path, dt)) { mode = 'home'; q.go('look'); last = 'look'; wait = 4; } if (M.x > .45) OUT.door = 0; }
    else if (mode === 'duck') { q.face(M.yaw(0), dt, 4); if (beat > 4.5) { mode = 'home'; q.go('peek'); last = 'peek'; wait = 4; } }
    else if (mode === 'out') { if (path.length) { if (M.path(path, dt)) { if (trip) { last = some(trip.do, last); q.go(last); beat = 0; } else { mode = 'home'; q.go('wring'); wait = 4; } } } else { q.face(M.to(...trip.look), dt, 3); if (beat > (LOOPS.includes(q.now) ? 4 : 1) && (LOOPS.includes(q.now) || q.done)) { path = [...back(), HOME]; trip = null; q.go('walk'); } } }
    else { q.face(d < 9 ? M.yaw(Math.max(-1, Math.min(1, wrap(at - M.yaw(0))))) : M.yaw(0), dt, 2.2); if (!LOOPS.includes(q.now)) { if (q.done) { q.go(Math.random() < .5 ? 'idle' : 'wring'); wait = 2.5 + Math.random() * 3; } } else if (wait <= 0) { last = some(d < 7 ? ['look', 'wring', 'peek'] : BALLS.length ? ['look', 'out', 'out', 'out'] : ['look', 'wring', 'peek', 'out', 'out'], last); if (last === 'out') { mode = 'out'; trip = visit() || TRIPS[Math.floor(Math.random() * TRIPS.length)]; path = [...STEP, ...trip.to]; q.go('walk'); } else q.go(last); wait = 3.5 + Math.random() * 3; } }
    if (mode !== 'in' && mode !== 'unlock') M.stand(dt); } };
}
