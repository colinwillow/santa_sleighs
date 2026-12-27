// The nutcracker's fight, in three chapters (Colin, Dec 25: "you're basically button smashing ... it's not hard, it's just a longer period of button smashing. Maybe he hits you away, or you knock things off, or it's in phases, or when you hit him he gets sent backwards").
//   1. stiff and heavy   2. hat and jaw plate off: quicker, lunges twice   3. coat and one arm off, the key whirls: he whirls across the place and is dizzy
// Blows on his front hardly count, and after a few of them he snaps his coat shut and shoves Santa away. What counts is the time after his own big blows: stuck with his teeth in the snow, a car or a pole, thrown on his back, dizzy.
// Short cuts: something thrown into the open jaw ends the chapter, the hook turns him round or pulls the key out.
// hunt.js walks him and finds the way; model and moves: nutcracker.js (this.ch = chapter, this.plan = how long).
import { ouch } from './ouch.js';
import { Vector3 } from 'three';
import { clamp } from './rig.js';
// need: points a chapter lasts (a quick blow in the open 1, the end of a string 2, a full big one 3). open: most of them in one opening. shut, back: share that counts on his closed front and from behind. key: from behind in the last chapter so many times as much. gun, gunOpen: points a second of steady fire
// front: quick blows on the front until he shoves, forget: seconds until they are forgotten. bomb: points of a blast
export const FIGHT = { need: [5.5, 6, 6], open: 5, shut: .07, back: .3, key: 2, gun: .2, gunOpen: 1, front: 4, forget: 1.7, bomb: 3, bare: .35 };
// v, turn: marching. wind: seconds the jaw is cranked open, again: the second lunge. far: metres of a lunge at most, from: begins it so near. stuck, dizzy: seconds he is open. rest: seconds between two big blows. sweep: how often it is the arm. whirl: seconds, quick: metres a second
export const CHAPTER = [
  { v: 2.2, turn: 2.6, wind: 1.05, far: 2.7, from: 3.5, stuck: 1.9, rest: [.9, 1.4], sweep: .4 },
  { v: 3.4, turn: 3.8, wind: .8, again: .5, far: 3.3, from: 4.2, stuck: 1.8, rest: [.6, 1], sweep: .35 },
  { v: 2.8, turn: 3.4, whirl: 1.9, quick: 5.6, from: 7, dizzy: 2.4, rest: [.7, 1.1], sweep: 0 },
];
// brace: seconds from the first sign to the push. v, up: how Santa flies (4 to 5 m). reach
// after a shove his next big one comes for sure: blows on his front do not make him brace again
export const SHOVE = { brace: .36, v: 14, up: 4.6, reach: 2.3, rest: .5 };
// LEAD: a full barrel up close always answers, mouth shut or not. back: metres a second he is shoved (he slides a seventh of it in metres), firm: share of it while he braces, whirls or changes. again: the second one within so many seconds breaks his mouth open for `gape` seconds. rock: seconds he sways after the first
export const LEAD = { back: 12.5, firm: .5, again: 5, rock: .75, gape: 2.5 };
// bite: how near his mouth, high: jumps over it from here. arm: how long, low: slides under it, over: jumps over it. whirl: how near
const REACH = { bite: .85, front: 1, high: .75, arm: 2.45, over: .6, whirl: 1.55 };
const IN = 'jaw', BUSY = /^(brace|shove|lunge|stuck|sweep|whirl)$/;
const V = () => new Vector3(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function extra({ S, H, P, A, b, foe, K, shift, world, bite, tear, die, setHp, stop }) {
  const need = FIGHT.need.map(n => n * (K.short || 1)), at = V(), d = V(), m = V(), run = V(), say = (...q) => A.say?.(...q), R = Math.random, fl = foe.feel;
  let ch = 0, got = 0, budget = 0, front = 0, idle = 9, calm = false, rest = .6, done = false, second = false, last = '', was = '', thrown = false, turnBy = 0, caught = null, set = false, leadT = 9;
  const C = () => CHAPTER[ch], yaw = () => A.root.rotation.y + b.yaw, mouth = o => { A.parts[IN].updateWorldMatrix(true, false); return o.copy(A.info[IN].c).applyMatrix4(A.parts[IN].matrixWorld); };
  const safe = () => P.rollT > 0 || P.safe > 0 || !!P.flip || !!P.evade || S.down === P.pos, high = () => P.pos.y - foe.pos.y;
  const open = () => !calm && budget > 0 && (b.state === 'stuck' || b.state === 'dizzy' || b.state === 'reel' || fl.busy || (b.state === 'sweep' && b.t > 1.02));
  const gapes = () => !calm && ((b.state === 'lunge' && b.t > b.plan.wind * .2 && b.t < b.plan.wind + .12) || b.state === 'dizzy');
  const go = (s, opens) => { A.drive(); b.setState(s); done = false; if (opens) budget = FIGHT.open; }, free = (k = 1) => { set = false; const [p, q] = C().rest; rest = (p + R() * (q - p)) * k; go('stand'); };
  const share = () => { let left = -got; for (let i = ch; i < 3; i++) left += need[i]; return clamp(left / need.reduce((x, y) => x + y), .02, 1); }, show = () => setHp(K.hp * share());
  // the fewer boards on him, the more hurry: this much at the end
  const bare = () => { b.bare = fl.worn.bare; K.v = C().v * (1 + FIGHT.bare * b.bare); };
  // a chapter is over: what hangs loose flies off, he flies the other way, and gets up as somebody else
  function next(place, dir) { got = 0; front = 0; second = false; caught = null; if (ch === 2) { setHp(0); fl.hit(4, place, dir, { kind: 'end', force: 17, up: 6, big: true }, 0, true); tear(place, dir, 16); say('ms_woodbreak', 1, .8); die(dir, 17); return; }
    b.setState('hit'); fl.hit(4, place, dir, { kind: 'end', force: 18, up: 8, big: true }, .5, false); fl.worn.strip(ch, dir); ch++; b.ch = ch; calm = thrown = true; K.v = C().v; K.turn = C().turn; S.pow?.(place, dir, 2, foe.id, 4); tear(place, dir, 16); say('ms_woodbreak', 1, 1); say('ms_spring', 1, .8); show(); }
  // hunt.js hands every hit over: how counted what it was, shot, since = seconds since the one before
  function own(power, point, dir, how, shot, since) {
    const place = V().copy(point || at.copy(foe.pos).addScaledVector(dir, -foe.r).setY(foe.pos.y + 1.4)), y = yaw(), before = -(dir.x * Math.sin(y) + dir.z * Math.cos(y)) > -.15, big = !!how.big || (!shot && power >= 3), blast = how.kind === 'blast', s = b.state;
    if (s === 'chomp') return true;
    const lead = how.kind === 'lead' && big;
    if (lead && (calm || s === 'brace' || s === 'shove' || s === 'whirl')) { barrel(place, dir, LEAD.firm); return true; }
    if (calm || s === 'brace' || s === 'shove' || s === 'whirl') { if (!shot || since > .12) { say(calm ? 'ms_clack' : 'ms_box', shot ? .3 : .8, 1.3); tear(place, m.copy(dir).negate(), shot ? 1 : 3); } if (shot && !how.fire) S.drama?.shot('nutcracker', A, place, dir, 1, foe.bits, true); if (!shot) S.pow?.(place, dir, 0, foe.id, 1); return true; }
    const o = open(); let n = blast ? (power >= 3 ? FIGHT.bomb : 1) : shot ? Math.min(power, o ? 2 : .7, (o ? FIGHT.gunOpen : FIGHT.gun) * Math.min(1.5, Math.max(since, power > 1.5 ? 1 : 0))) : clamp(power / 2, .2, 3) * (o ? 1 : before ? FIGHT.shut : FIGHT.back);
    if (ch === 2 && !before) { n *= FIGHT.key; b.keyV += shot ? 4 : 30; if (!shot || since > .2) say('ms_spring', shot ? .3 : .9, 1.4); }
    if (lead && !o && got + n < need[ch]) { got += n; show(); const two = leadT < LEAD.again; barrel(place, dir, 1); if (fl.busy) return true; if (two) { leadT = 9; b.plan.dizzy = LEAD.gape; go('dizzy', true); say('ms_jaw', 1, .8); } else { leadT = 0; budget = 0; b.plan.reel = LEAD.rock; go('reel'); } idle = 0; return true; }
    if (o && !blast) { n = Math.min(n, budget); budget -= n; } got += n; if (got >= need[ch]) { next(place, dir); return true; } show();
    // shut: he only jolts. Open: every blow sends him back, a big one on his back
    const stay = s === 'stuck' && b.plan.on !== 'ground', throws = (o && big && !fl.busy) || (blast && power >= 3); if (throws) { b.S.jaw.to = .6; thrown = true; }
    stop(fl.hit(shot ? Math.min(power, 1.5) : throws ? Math.max(3, power) : Math.min(power, 2), place, dir, throws ? { ...how, force: Math.max(11, Math.min(how.force || 0, 15)), up: 5, big: true, own: true } : { ...how, big: false, force: Math.min(how.force ?? 5, o ? 6 : 4), up: 0, own: true }, share(), false) || 0); bare(); if (stay && !throws) fl.slow(0);
    if (!shot) { tear(place, dir, shot ? 2 : throws ? 14 : o ? 9 : 3); S.pow?.(place, dir, shot || !o ? 0 : big ? 2 : 1, foe.id, power); }
    if (!shot && !o && !blast && !(set && (s === 'lunge' || s === 'sweep')) && !(s === 'lunge' && b.t > b.plan.wind * .6) && !(s === 'sweep' && b.t > .4)) { front += (before ? 1 : .6) * (big ? 1.5 : 1); idle = 0; if (front >= FIGHT.front && !fl.busy) { front = 0; go('brace'); } }
    return true; }
  // on his feet, back along the shot, bent over it; a piece of him flies off
  function barrel(place, dir, k) { /* while he changes it shoves him, but he goes on: otherwise a held shotgun kept him in `calm` for ever and nothing hurt him */ if (!calm) { stop(fl.hit(2, place, dir, { kind: 'lead', force: 4, up: 0, own: true }, share(), false) || 0); stop(fl.worn.shed(place, dir) || 0); bare(); } if (!fl.busy) { fl.slide.x = dir.x * LEAD.back * k; fl.slide.z = dir.z * LEAD.back * k; } say('ms_box', 1, .75); tear(place, dir, 12); S.pow?.(place, dir, 1, foe.id, 3); }
  // Santa flies, nothing hurts him
  function shove() { d.subVectors(P.pos, foe.pos).setY(0); if (d.lengthSq() < .01) d.set(Math.sin(yaw()), 0, Math.cos(yaw())); d.normalize(); if (S.drive && S.drive.state !== 'park') { bite(); return; } P.vel.set(d.x * SHOVE.v, SHOVE.up, d.z * SHOVE.v); P.grounded = false; P.air = .13; P.jumps = 1; P.rollT = P.slideT = 0; P.yaw = Math.atan2(-d.x, -d.z); if (!window.FIGHT) P.frollT = .9; S.bite = { power: 2, at: V().copy(P.pos).addScaledVector(d, -.3).setY(P.pos.y + 1.1), dir: d.clone(), kind: 'shove', force: SHOVE.v, up: SHOVE.up, by: foe }; stop(.09); ouch(H, 'nutcracker', true); if (H.seat?.on) { S.bite.seat = true; P.frollT = 0; H.seat.jolt?.(d, true); } tear(S.bite.at, d, 6, [0xf2eedd, 0xe4e0d0]); }
  // what stands where his teeth close: a car, a pole, a fence
  function bitten() { const y = yaw(), r = foe.r + .25; let best = null; for (const s of S.solids) { if (s.foe || s.n === 'edge' || s.y1 < foe.pos.y + .55 || s.y0 > foe.pos.y + 1.7) continue; for (const f of [.7, 1.15]) { const x = foe.pos.x + Math.sin(y) * f - s.x, z = foe.pos.z + Math.cos(y) * f - s.z, c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), l = s.r != null ? Math.hypot(x, z) - s.r : Math.hypot(Math.max(0, Math.abs(c * x - n * z) - s.hx), Math.max(0, Math.abs(n * x + c * z) - s.hz)); if (l < .28 && (!best || l < best.l)) best = { s, l, r }; } } return best; }
  function chomp() { caught = null; go('chomp'); stop(.06); say('ms_jaw', 1, .8); }
  // the big ones, one at a time and never without a pause
  function attack(D, turn) { const c = C(); if (rest > 0 || Math.abs(turn) > .5 || S.down === P.pos) return false; if (c.whirl) { if (D > c.from) return false; Object.assign(b.plan, { whirl: c.whirl, dizzy: c.dizzy }); go('whirl'); last = 'whirl'; return true; }
    if (D < 2.5 && last !== 'sweep' && (last ? R() < c.sweep : false)) { go('sweep'); last = 'sweep'; return true; } if (D > c.from) return false; lunge(D, c.wind); second = !!c.again; last = 'lunge'; return true; }
  const lunge = (D, wind) => { Object.assign(b.plan, { wind, stuck: C().stuck, dash: 1, on: 'ground' }); go('lunge'); };
  return {
    // shut he goes on as if nothing hit him
    own, shut: () => true, steady: () => !fl.busy && !open(),
    // milk into the open jaw is a bang as well; otherwise it only gums him up
    wet() { if (calm || b.state === 'chomp' || !foe.alive) return false; if (gapes()) { chomp(); return true; } if (b.state === 'whirl') return false; if (!fl.busy) { b.plan.reel = 1; go('reel', true); budget = 2; } say('ms_plop', .8, .8); return true; },
    // the hook: with the key out it pulls the key, otherwise it turns him round, his back to Santa. The line then pulls Santa to him
    hooked(place, dir) { if (calm || !foe.alive || b.state === 'chomp') return; say('ms_ratchet', 1, 1.5); if (ch === 2 && !b.gone.has('key')) { fl.lose(['key'], m.copy(dir).negate(), 1.3); say('ms_spring', 1, 1); b.plan.dizzy = 3; go('dizzy', true); got += 3; if (got >= need[2]) got = need[2] - .1; show(); return; } turnBy = Math.PI; b.plan.reel = 1.7; go('reel', true); },
    fresh() { ch = got = budget = front = 0; calm = done = second = thrown = false; caught = null; idle = 9; rest = .6; last = was = ''; turnBy = 0; b.ch = 0; b.bare = 0; K.v = C().v; K.turn = C().turn; },
    mind(dt, D, turn, way, aim) {
      const s = b.state, t = b.t, to = Math.atan2(P.pos.x - foe.pos.x, P.pos.z - foe.pos.z), off = wrap(to - yaw()), near = Math.hypot(P.pos.x - foe.pos.x, P.pos.z - foe.pos.z); if (foe.dazed || foe.goal) return false;
      if (thrown) { thrown = false; if (calm) { go('change'); return true; } free(.5); }
      // whatever broke into the change between two rounds: he does it again, or nothing could hurt him any more
      if (calm && !thrown && (s === 'stand' || s === 'go' || s === 'walk')) { go('change'); return true; }
      if (s === 'change') { A.drive(); b.yaw += clamp(off, -1, 1) * 4 * dt; if (t > .8) { calm = false; free(.25); } return true; }
      if (s === 'brace') { A.drive(); b.yaw += clamp(off * 3, -1, 1) * 9 * dt; if (t > SHOVE.brace) go('shove'); return true; }
      if (s === 'shove') { if (A.hot && !done && near < SHOVE.reach && Math.abs(off) < 1.1 && !safe() && high() < 1.5) { done = true; shove(); } if (t > .85) { free(); rest = SHOVE.rest; set = true; } return true; }
      if (s === 'lunge') { const W = b.plan.wind; if (t < W - .2) { b.yaw += clamp(off * 2, -1, 1) * 2.8 * dt; b.plan.dash = clamp(near - .75, .5, C().far); }
        if (A.hot && !done) { const y = yaw(), x = foe.pos.x + Math.sin(y) * REACH.front - P.pos.x, z = foe.pos.z + Math.cos(y) * REACH.front - P.pos.z; if (Math.hypot(x, z) < REACH.bite && !safe() && high() < REACH.high) { done = true; bite(); } }
        if (t > W + .27) { if (done) free(1.2); else if (second) { second = false; lunge(near, C().again); } else { const w = bitten(); b.plan.on = w ? 'thing' : 'ground'; go('stuck', true); if (w) { S.shove?.(mouth(at), 1.1, d.set(Math.sin(yaw()), 0, Math.cos(yaw())), 3, 'hit'); say('ms_boxsnap', 1, .8); } } } return true; }
      if (s === 'stuck') { A.drive(); return true; }
      if (s === 'sweep') { if (t < .6) b.yaw += clamp(off * 2, -1, 1) * 2.4 * dt; if (A.hot && !done && near < REACH.arm && Math.abs(off) < 1.5 && !safe() && !(P.slideT > 0) && high() < REACH.over) { done = true; bite(); } if (t > 1.02 && !budget) budget = done ? 0 : FIGHT.open * .5; return true; }
      if (s === 'whirl') { if (t < .8) { b.yaw += clamp(off * 2, -1, 1) * 3 * dt; run.set(Math.sin(to), 0, Math.cos(to)); return true; } const y = wrap(to - Math.atan2(run.x, run.z)); if (near > 1.2) { const a = Math.atan2(run.x, run.z) + clamp(y, -1, 1) * 1.7 * dt; run.set(Math.sin(a), 0, Math.cos(a)); } const v = C().quick * clamp((t - .8) * 4) * clamp((b.plan.whirl + .8 - t) * 2.5, .1, 1); shift(run.x * v * dt, run.z * v * dt, true); world(); if (!done && A.hot && near < REACH.whirl && !safe() && high() < 1.9) { done = true; bite(); } if (t > .8 + b.plan.whirl) go('dizzy', true); return true; }
      if (s === 'dizzy') { A.drive(); if (t > b.plan.dizzy) free(.6); return true; }
      if (s === 'reel') { A.drive(); if (turnBy) { const q = Math.min(turnBy, 9 * dt); b.yaw += q; turnBy -= q; if (turnBy < .01) turnBy = 0; } return true; }
      if (s === 'chomp') { A.drive(); if (t > .55) { mouth(at); say('ms_break', 1, .8); if (window.MILK?.BA) window.MILK.BA.go(at.clone()); if (foe.alive) next(at.clone(), d.set(-Math.sin(yaw()), 0, -Math.cos(yaw())).clone()); } return true; }
      if (s === 'hit') { A.drive(); if (t > .15) go('stand'); return true; }
      if (budget) { budget = 0; if (last === 'sweep') { const [p, q] = C().rest; rest = p + R() * (q - p); } else rest = Math.max(rest, C().rest[0]); }
      if (foe.ring) return false; rest -= dt; if (way && high() < foe.h && attack(near, off)) return true;
      if (way && near < 2.1) { if (Math.abs(off) < .3) { if (s !== 'stand') { A.drive(); b.setState('stand'); } } else { if (s !== 'go') b.setState('go'); A.drive(0, K.v * .15, clamp(off * 3, -K.turn, K.turn)); } return true; }
      return false; },
    step(dt) { idle += dt; leadT += dt; if (idle > FIGHT.forget) front = 0; foe.show = foe.alive && BUSY.test(b.state) && !foe.ring;
      if (gapes()) { const L = window.MILK?.OR?.live; if (L?.length) { mouth(at); for (const o of L) if (o.p.distanceTo(at) < .8) { L.splice(L.indexOf(o), 1); chomp(); break; } } }
      if (b.click) { say('ms_ratchet', .9, .7 + b.click * .1); b.click = 0; } if (b.clack) { b.clack = false; say(b.state === 'brace' ? 'ms_boxsnap' : 'ms_jaw', 1, b.state === 'brace' ? 1.2 : .95); }
      if (b.bang) { b.bang = false; mouth(at); say(b.plan.on === 'ground' ? 'ms_plop' : 'ms_woodbreak', 1, .7); tear(at, d.set(0, .6, 0), b.plan.on === 'ground' ? 14 : 8, b.plan.on === 'ground' ? [0xf2eedd, 0xe4e0d0, 0xc9d6d0] : K.bits); } if (b.tug) { b.tug = false; say('ms_ratchet', .5, .6); mouth(at); tear(at, d.set(0, .5, 0), 3, [0xf2eedd, 0xe4e0d0]); } if (b.pop) { b.pop = false; say('ms_plop', 1, 1.3); }
      if (b.whoosh) { b.whoosh = false; say('ms_woodstep', 1, 1.5); S.shove?.({ x: foe.pos.x + Math.sin(yaw()), y: foe.pos.y + .9, z: foe.pos.z + Math.cos(yaw()) }, 1.7, { x: Math.sin(yaw()), z: Math.cos(yaw()) }, 3, 'hit'); } if (b.state !== was) { if (/sweep|stuck|whirl/.test(was)) set = false; if (b.state === 'whirl') say('ms_spin', 1, 1); was = b.state; } if (b.state === 'whirl' && b.t > .7) A.hum?.('ms_roll', .8, 1.3); },
    // for tests and pictures: this chapter is over now; no big blow for so long
    force: () => next(V().copy(foe.pos).setY(foe.pos.y + 1.5), V().set(-Math.sin(yaw()), 0, -Math.cos(yaw()))), rest: x => { rest = x; }, open: () => { b.plan.reel = 9; go('reel', true); },
    info: () => ({ ch, set, got: +got.toFixed(2), budget: +budget.toFixed(2), open: open(), calm, rest: +rest.toFixed(2), front }),
  };
}
