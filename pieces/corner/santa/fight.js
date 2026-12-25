// How he fights with his own hands (docs/PLAY.md). Timing, reach, lunge, hit stop and damage steps are Cyanide's tuned ones (its main, Dec 25: 09_combat.js MEL / MKM / MAIM, 09b_smash.js, 09g_wmel.js, RKT in 05g_loot.js, SLT); the blows are his.
//   I.up held = he winds up, I.upEnd = let go after so many seconds: short = the next blow of the string, long = the big one.   I.downEnd = up into the air, fist first.   A slide knocks over what it meets.
//   He strikes where he RUNS; standing, where he looks; and turns the last bit towards whoever stands there.
// const F = await fight(S, H): F.ask() before M.ask, F.step(dt) after M.move, F.time(dt) = the world's dt, slowed for a moment when he hits. window.FIGHT = the same.
import * as T from 'three';
import { act } from './act/act.js';
import { damp, clamp, turn, RUN } from './moves.js';
import { addSounds, say } from '../../../assets/sound.js';
// from, hit, next, exit, pace: seconds in the clip: where it starts, meets, may be followed by the next one, lets go of his legs; so much quicker than recorded. step: metres he goes along when nobody is there.
// power: what it costs a monster (assets/monsters/hunt.js has their hp: 6 to 8 for the small ones) and does to things in the street. force, up: metres a second it sends them away and up, stun: seconds they can do nothing (assets/hit.js). reach: from his middle to their skin. wide: radians to each side.
export const BLOWS = {
  hook:     { act: 'hook',     from: .10, hit: .31, next: .68, exit: .66, pace: 1.7, step: .95, power: 2, force: 6, up: 4, stun: .7, reach: 1.35, wide: .75 },
  left:     { act: 'left',     from: .10, hit: .31, next: .66, exit: .64, pace: 1.7, step: .95, power: 2, force: 6, up: 4, stun: .7, reach: 1.35, wide: .75 },
  belly:    { act: 'belly',    from: .05, hit: .22, next: .46, exit: .55, pace: 1.15, step: 1.3, power: 4, force: 18, up: 9, stun: .7, reach: 1.25, wide: .95, big: true, whole: true },
  haymaker: { act: 'haymaker', from: .17, hit: .29, next: .50, exit: .66, pace: 1.35, step: 1.6, power: 3, force: 18, up: 9, stun: .7, reach: 1.6, wide: 1.1, big: true, whole: true },
  sweep:    { act: 'sweep',    from: .36, hit: .58, next: .95, exit: .93, pace: 1.7, step: .95, power: 2, force: 6, up: 4, stun: .7, reach: 2, wide: 1.1, cane: true },
  sweepL:   { act: 'sweep', other: true, from: .36, hit: .58, next: .95, exit: .93, pace: 1.7, step: .95, power: 2, force: 6, up: 4, stun: .7, reach: 2, wide: 1.1, cane: true },
  smash:    { act: 'smash',    from: .44, hit: .78, next: 1.0, exit: 1.1, pace: 1.6, step: 1.3, power: 4, force: 18, up: 9, stun: .7, reach: 2.1, wide: .8, big: true, whole: true, deep: 1.5, cane: true },
};
export const STRING = { fist: ['hook', 'left', 'belly'], hook: ['sweep', 'sweepL', 'smash'], bell: ['smash'] }, BIG = { fist: 'haymaker', hook: 'smash', bell: 'smash' }, KIND = { fist: 'fist', hook: 'cane', bell: 'bell' };
// window: seconds after a hit in which the string goes on. free, lock: how far to each side he looks for somebody while running / standing. seek: how far away. near: the gap he stops at. most: metres a second of the lunge
const MEL = { window: 1.05, queue: .35, run: .9, stand: 1.05, seek: 3.5, near: .62, most: 16, keep: .9, turn: 26, late: .07 };
const STOP = { hit: .06, big: .10, full: .14, slow: .05, every: .25, budget: .18 }, SHAKE = { hit: .035, big: .10 };
// wait: held shorter than this is a swipe. full: seconds until it can't get stronger. walk: so much of his speed is left meanwhile
const CHARGE = { wait: .18, full: 1, walk: .42, shiver: [.35, 2.2], power: [3, 8], force: [18, 24] };
const RISE = { min: .12, v: [7, 27], curve: 1.3, along: .34, reach: 1.5, hold: .55, low: 1.7, power: [2, 6], stun: 1 };
const SLIDE = { reach: 1.05, wide: 1.2, power: 2.5, force: 10, up: 13, stun: .9 };
// what it does to him, by where it comes from and how hard. A small bite pushes him on his feet and he goes on; a big one throws him, he comes down on his feet and staggers. hold: seconds in which his thumbs do nothing yet. push: share of the bite's own speed. pace: of the clip
const HURT = { small: { hold: .16, push: .8, up: 0, pace: 1.5, most: .75 }, big: { hold: .34, push: 1, up: 5.2, pace: 1.15, most: 1.1 }, stop: [.05, .09], shake: [.05, .11] };
const V = () => new T.Vector3(), n = (k, c) => Array.from({ length: c }, (_, i) => `${k}_${i + 1}`);
addSounds('santa_fists', { one: { sa_fist: n('sa_fist', 4), sa_fistbig: 'sa_fistbig', sa_swing: n('sa_swing', 5), sa_thump: 'sa_thump' } });
export async function fight(S, H) {
  const { P, I, C, M, B } = H, A = {}, at = V(), d = V(), want = new Set(Object.values(BLOWS).map(b => b.act + (b.other ? '_' : ''))); await Promise.all([...want, 'crouch', 'rise', 'wound', 'hurt_f', 'hurt_b', 'hurt_l', 'hurt_r', 'hurt_gut'].map(async k => { A[k] = await act(M, k.replace(/_$/, ''), k.endsWith('_')); }));
  let now = null, link = 0, since = 9, asked = 0, wind = null, windK = 0, low = null, rise = null, sore = null, bitten = S.bite, stop = 0, sinceStop = 9, spent = 0, shake = 0, dt0 = 0; const slid = new Set(), pushed = V(); let sliding = false;
  const hands = () => { const X = window.ARM; if (!X || X.G?.gone) return 'fist'; const mine = !!STRING[X.id]; if (X.blows === mine) X.blows = !mine; return mine ? X.id : X.gun || X.id === 'star' || X.id === 'milk' ? null : 'fist'; }, things = () => window.ARM?.F || window.MILK?.F;
  const may = () => !S.calm && B.root.visible && M.act && !(window.OPEN && /title|shift|back/.test(OPEN.stage)) && !(window.IN && (IN.state !== 'out' || IN.play)) && !(window.DELIVER && (DELIVER.busy || DELIVER.climb?.on || DELIVER.flue?.on)) && !(window.PLACE && !PLACE.walking) && !window.LOCK && ![...(M.sits || [])].some(x => x.getEffectiveWeight() > .1);
  // --- where to: the way he runs, else the way he faces; and who stands there
  const push = () => { const c = Math.cos(C.yaw), s = Math.sin(C.yaw); return pushed.set(I.x * c + I.y * s, 0, -I.x * s + I.y * c); };
  function heading() { const p = push(); if (p.length() > .2) return Math.atan2(p.x, p.z); return P.yaw; }
  const foes = () => (S.foes || []).filter(f => f.alive !== false && !f.thing && f.pos.y > -50);
  function seek(yaw, cone) { let m = null, best = 1e9; for (const f of foes()) { const x = f.pos.x - P.pos.x, z = f.pos.z - P.pos.z, l = Math.hypot(x, z), g = l - f.r; if (g > MEL.seek || f.pos.y > P.pos.y + 1.9 || f.pos.y + f.h < P.pos.y - .5) continue; const a = Math.abs(turn(Math.atan2(x, z) - yaw)); if (g > .5 && a > cone + Math.min(.4, f.r / l)) continue; const k = Math.max(0, g) + a * 1.6; if (k < best) { best = k; m = f; } } return m; }
  // --- a blow begins
  function strike(name, k = 0, big = false) { const b = BLOWS[name], a = A[b.act + (b.other ? '_' : '')], run = push().length() > .2, yaw = heading(), f = seek(yaw, run ? MEL.run : MEL.stand), v0 = Math.max(0, P.vel.x * Math.sin(yaw) + P.vel.z * Math.cos(yaw)); if (now) now.a.stop(); if (wind) { wind.a.stop(); wind = null; }
    now = { b, a, k, big, f, yaw, v0, hit: false, met: new Set(), t: 0, thing: false }; a.whole = !!b.whole || !run || !P.grounded; a.go(); a.t = b.from; asked = 0; P.rollT = 0; if (b.cane) grip(true, !!b.other); say(B.root, 'sa_swing', b.big ? .9 : .6, b.big ? .8 : 1.05); }
  // the cane or the bell in his fist (assets/weapons/hold.js): it lies as he swings, not as he carries it
  let gripped = false; const grip = (on, left) => { if (on || gripped) window.ARM?.G?.fist?.(on, left); gripped = on; };
  function next() { const h = hands(); if (!h) return; const s = STRING[h]; link = since < MEL.window || now ? (link + 1) % s.length : 0; strike(s[link]); }
  function over() { if (!now) return; now.a.whole = false; if (now.a.on && now.a.t < now.b.exit) now.a.stop(); now = null; P.blow = null; grip(false); }
  // --- the sack: the first blow IS the sack, once round him and it lies there (assets/sack hurl); for all the rest he lets go of it at once. On a roof or a ladder it stays on his back (DELIVER.laden is false there) and he fights as he is
  let round = null; const load = () => { const K = S.sack; return K && /^(back|drag|swing|lower|dig|blow)$/.test(K.state) && !(window.DELIVER && !DELIVER.laden) ? K : null; };
  const shed = () => { const K = load(); if (!K) return; round = null; P.blow = null; if (!K.draw()) K.drop(); };
  function hurl(K) { const run = push().length() > .2, yaw = heading(), f = seek(yaw, run ? MEL.run : MEL.stand), v0 = Math.max(0, P.vel.x * Math.sin(yaw) + P.vel.z * Math.cos(yaw)); if (!K.hurl(f ? Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z) : yaw, f)) return false; round = { K, yaw, met: 0, thing: false, v: f ? 0 : Math.min(RUN, Math.max(2, v0)) * .6, f }; asked = 0; say(B.root, 'sa_swing', 1, .7); return true; }
  // --- it meets
  const freeze = (s, big) => { if (sinceStop < STOP.every && !big) return; s = Math.min(s, STOP.budget - spent); if (s <= .01) return; stop = Math.max(stop, s); spent += s; sinceStop = 0; };
  function land(f, o, dir, kind) { at.set(f.pos.x - dir.x * f.r, clamp(P.pos.y + 1.05, f.pos.y + .1, f.pos.y + f.h * .85), f.pos.z - dir.z * f.r); return f.hit(o.power, at.clone(), dir.clone(), { kind, force: o.force, up: o.up, stun: o.stun, big: !!o.big }); }
  function sweepOver(o, yaw, met, first, kind, high = 1.4) { let c = 0; for (const f of foes()) { if (met.has(f)) continue; const x = f.pos.x - P.pos.x, z = f.pos.z - P.pos.z, l = Math.hypot(x, z) || .01, g = l - f.r; if (f.pos.y > P.pos.y + high || f.pos.y + f.h < P.pos.y - .4) continue; const w = Math.abs(turn(Math.atan2(x, z) - yaw)); if (!(g < o.reach && (g < .3 || w < o.wide + Math.min(.5, f.r / l))) && !(f === first && g < o.reach + .6 && w < 1.31)) continue; met.add(f); d.set(x / l, 0, z / l); if (land(f, o, d, kind)) c++; } return c; }
  function felt(c, big, k = 0) { if (c) { freeze(big ? STOP.big + (STOP.full - STOP.big) * k : STOP.hit, big); shake = Math.max(shake, big ? SHAKE.big * (1 + k) : SHAKE.hit); say(B.root, big ? 'sa_fistbig' : 'sa_fist', big ? 1.1 : .9); try { navigator.vibrate?.(big ? 45 : 18); } catch (e) {} } }
  // walls, cars, glass, whatever stands about: the weapons' own table of how things answer (assets/weapons/shots.js), without the monsters, those are hit above
  function street(o, yaw, kind) { const g = Math.min(1, o.reach * .6); let c = S.shove?.(new T.Vector3(P.pos.x + Math.sin(yaw) * g, P.pos.y + (o.act === 'slide' ? .4 : 1), P.pos.z + Math.cos(yaw) * g), .9, o.act === 'rise' ? null : { x: Math.sin(yaw), z: Math.cos(yaw) }, o.push || (o.big ? 2 : 1), 'hit') | 0; const F = things(); if (!F?.blow) return c; const was = S.foes; S.foes = []; try { c += F.blow(kind, new T.Vector3(P.pos.x, P.y + 1.05, P.pos.z), yaw, { reach: o.reach, wide: o.wide, deep: o.deep, power: o.power, act: o.act, foes: false }); } finally { S.foes = was; } return c; }
  // --- it is his turn: a bite (assets/monsters/hunt.js sets S.bite = { power, at, dir, force, up, by })
  function hurt(b) { if (S.down || S.calm || !b?.dir) return; const big = b.power >= 2, K = big ? HURT.big : HURT.small, a = turn(Math.atan2(-b.dir.x, -b.dir.z) - P.yaw), side = Math.abs(a) < .8 ? (big ? 'f' : 'gut') : Math.abs(a) > 2.35 ? 'b' : a > 0 ? 'l' : 'r'; if (now) over(); drop(); if (rise) { rise.a.stop(); rise = null; } if (sore) sore.a.stop();
    const air = !P.grounded && P.pos.y > S.ground(P.pos.x, P.pos.z) + .6, f = b.force * K.push; P.blow = null; P.flip = null; P.rollT = P.slideT = P.frollT = 0; P.vel.set(b.dir.x * f, big ? K.up : air ? 2 : 0, b.dir.z * f); if (big) { P.grounded = false; P.air = .13; P.jumps = 1; P.jumpT = 9; } else if (P.pos.y - S.ground(P.pos.x, P.pos.z) < .05) P.grounded = true;
    sore = { a: A['hurt_' + side], f, x: b.dir.x, z: b.dir.z, K, t: 0, big, side }; sore.a.whole = true; sore.a.go(); asked = 0; link = 0; since = 9; freeze(HURT.stop[+big], true); shake = Math.max(shake, HURT.shake[+big]); try { navigator.vibrate?.(big ? 60 : 25); } catch (e) {} }
  // --- before M.ask: what the thumbs want
  function ask(dt) { dt0 = dt; const up = I.up || 0, down = I.down || 0, upEnd = I.upEnd || 0, downEnd = I.downEnd || 0; if (I.upEnd) I.upEnd = 0; if (I.downEnd) I.downEnd = 0; since += dt; asked -= dt; if (S.bite !== bitten) { bitten = S.bite; if (B.root.visible) hurt(bitten); } if (sore && sore.t < sore.K.hold) { I.x = I.y = 0; I.jump = I.slide = false; I.roll = null; P.slow = 1; return; } const ok = may(), h = ok && hands();
    if (!ok) { if (now) over(); drop(); return; }
    if (P.rollT > 0 || P.slideT > 0 || I.roll) { if (now) over(); if (wind) drop(); }
    // --- with the sack
    if (round && round.K.state !== 'blow') { round = null; P.blow = null; since = 0; link = -1; }
    if (round) { if (upEnd) asked = 1; if (I.slide || I.roll || I.jump || downEnd || down > CHARGE.wait) shed(); else { P.slow = 1; I.held = false; return; } }
    else { const K = load(); if (K && h && upEnd && upEnd < CHARGE.wait && K.state !== 'swing' && K.state !== 'lower' && K.state !== 'dig' && hurl(K)) return; if (K && (h && (upEnd || up > CHARGE.wait) || I.slide || downEnd || down > CHARGE.wait)) shed(); }
    if (upEnd && h) { if (upEnd < CHARGE.wait && !wind) asked = MEL.queue; else { const k = clamp(((wind?.t ?? upEnd) - CHARGE.wait) / (CHARGE.full - CHARGE.wait), 0, 1); strike(BIG[h], k, true); link = 0; since = 9; } }
    else if (up > CHARGE.wait && h && !now && !low) { if (!wind) { wind = { a: A.wound, t: up }; A.wound.go(); } wind.t = up; }
    else if (!up && wind) drop();
    if (asked > 0 && (!now || (now.hit && now.a.t >= now.b.next)) && P.rollT <= 0 && P.slideT <= 0) next();
    // down: he crouches, and goes up
    if (down > CHARGE.wait && P.grounded && !now) { if (!low) { low = { a: A.crouch, t: down }; low.a.whole = true; low.a.go(); } low.t = down; } else if (!down && low && !downEnd) { low.a.stop(); low = null; }
    if (downEnd) { if (low) { low.a.stop(); low = null; } if (downEnd > RISE.min && P.slideT <= 0) lift(clamp((downEnd - RISE.min) / (CHARGE.full - RISE.min), 0, 1)); }
    P.slow = wind ? 1 - (1 - CHARGE.walk) * windK : low ? 0 : 1; I.held = !!(wind || low); }
  function drop() { if (wind) { wind.a.stop(); wind = null; } if (low) { low.a.stop(); low = null; } P.slow = 1; }
  function lift(k) { if (now) over(); const v = RISE.v[0] + (RISE.v[1] - RISE.v[0]) * k ** RISE.curve, p = push(), l = Math.min(1, p.length()), yaw = heading(); P.yaw = yaw; P.vel.set(l > .2 ? Math.sin(yaw) * v * RISE.along * l : 0, v, l > .2 ? Math.cos(yaw) * v * RISE.along * l : 0); P.grounded = false; P.jumps = 1; P.air = .13; P.jumpT = .3; P.frollT = 0; P.flip = null; P.took = 1;
    rise = { a: A.rise, t: 0, k, v, yaw, met: new Set() }; rise.a.whole = true; rise.a.go(); shake = Math.max(shake, SHAKE.hit + SHAKE.big * k); say(B.root, 'sa_swing', 1, .75); say(B.root, 'sa_thump', .5 + .6 * k, 1); street({ reach: 1.2, wide: 3.1, power: 1 + 2 * k, push: 2 + 2 * k, deep: k > .4 ? .4 : 0, act: 'rise' }, yaw, 'launch'); }
  // --- after the thumbs, before he moves: his legs and arms
  function step(dt) { windK = damp(windK, wind ? 1 : 0, 14, dt);
    if (now) { const q = now, b = q.b; if (!q.a.on) over(); else { const T1 = Math.max(.02, (b.hit - q.a.t) / b.pace); if (q.f && !q.f.alive) q.f = null; if (!q.hit) { let v = Math.max(q.v0 * MEL.keep, (b.step + 1.4 * q.k) / ((b.hit - b.from) / b.pace)); if (q.f) { const x = q.f.pos.x - P.pos.x, z = q.f.pos.z - P.pos.z; q.yaw += turn(Math.atan2(x, z) - q.yaw) * (1 - Math.exp(-MEL.turn * dt)); v = clamp((Math.hypot(x, z) - q.f.r - MEL.near) / T1, 0, MEL.most); } else if (push().length() > .2) q.yaw += turn(heading() - q.yaw) * (1 - Math.exp(-6 * dt)); q.v = v; } else if (q.met.size) { q.v = 0; } else q.v = damp(q.v, Math.min(q.v0, RUN) * .45, 11, dt);
          P.blow = q.hit && q.a.t >= b.exit ? null : { yaw: q.yaw, v: q.v }; } }
    // the sack goes round: each one it meets is felt, and once on its way whatever stands about
    if (round) { const o = round, n = o.K.FI.met; if (!o.f) P.blow = { yaw: P.yaw, v: o.met ? 0 : o.v, x: Math.sin(o.yaw), z: Math.cos(o.yaw) }; if (o.f && !o.f.alive) o.f = null; if (n > o.met) { o.met = n; felt(1, true, .3); } if (!o.thing && o.K.t > .22) { o.thing = true; const s = street({ reach: 1.9, wide: 1.4, power: 2.5, push: 2.5, big: true, act: 'sack' }, o.yaw, 'sack'); if (s) felt(s, true); } }
    // once he may, whatever he does next takes over from the staggering
    if (sore) { sore.t += dt; if (sore.t < sore.K.hold && P.grounded && !sore.big) P.blow = { yaw: P.yaw, v: sore.f * (1 - .7 * sore.t / sore.K.hold), x: sore.x, z: sore.z }; else if (P.blow && 'x' in P.blow) P.blow = null; if (sore.t > sore.K.hold) { const go = push().length() > .2 && P.grounded; if (go) sore.a.whole = false; if (now || wind || low || rise || P.rollT > 0 || P.slideT > 0 || P.flip || sore.t > sore.K.most || !sore.a.on) { sore.a.whole = false; sore.a.stop(); sore = null; } } }
    for (const k in A) { const a = A[k]; if (sore && a === sore.a) { a.run(dt * sore.K.pace); continue; } if (wind && a === wind.a) { const u = dt * (CHARGE.shiver[0] + (CHARGE.shiver[1] - CHARGE.shiver[0]) * F.charge); a.run(u); continue; } if (low && a === low.a) { const u = dt * (.4 + 1.8 * clamp(low.t, 0, 1)); a.run(u); continue; } if (rise && a === rise.a) { a.run(a.t + dt > RISE.hold ? 0 : dt); continue; }
      const mine = now && a === now.a, t0 = a.t; a.run(dt * (mine ? now.b.pace : 1)); if (!mine) continue; const b = now.b; if (a.t >= b.hit) { const first = !now.hit; if (first || a.t < b.hit + MEL.late) { const o = { ...b, ...(now.big ? { power: CHARGE.power[0] + (CHARGE.power[1] - CHARGE.power[0]) * now.k, force: CHARGE.force[0] + (CHARGE.force[1] - CHARGE.force[0]) * now.k, push: 2 + now.k } : {}), reach: b.reach + .5 * now.k }; let c = sweepOver(o, now.yaw, now.met, now.f, KIND[hands()] || 'fist'); if (first && c) { P.vel.x *= .25; P.vel.z *= .25; } if (first) { now.hit = true; since = 0; const s = street(o, now.yaw, hands() || 'fist'); if (!c && s) c = s; } felt(c, b.big, now.k); } } if (now && a.t >= b.exit) { over(); } }
    // up he goes, and whoever is beside him comes along
    if (rise) { rise.t += dt; if (P.vel.y > 2 || rise.t < .15) { const c = sweepOver({ reach: RISE.reach, wide: 3.2, power: RISE.power[0] + (RISE.power[1] - RISE.power[0]) * rise.k, force: 3, up: rise.v * .85, stun: RISE.stun, big: true }, rise.yaw, rise.met, null, 'launch', RISE.low); if (c) felt(c, true, rise.k); } if ((P.grounded && rise.t > .1) || P.jumps > 1 || now || (P.vel.y < 1 && rise.t > .2)) { rise.a.whole = false; rise.a.stop(); rise = null; } }
    // the slide
    if (P.slideT > 0) { if (!sliding) { sliding = true; slid.clear(); } const yaw = Math.atan2(P.vel.x, P.vel.z); if (Math.hypot(P.vel.x, P.vel.z) > 3) { const c = sweepOver(SLIDE, yaw, slid, null, 'slide', .9); if (c) felt(c, false); if (!slid.has('street') && ahead(yaw)) { slid.add('street'); felt(street({ reach: 1, wide: .4, power: 1.5, push: 2, act: 'slide' }, yaw, 'slide'), false); } } } else sliding = false; }
  // something solid within reach of his boots
  const ahead = yaw => { const x = P.pos.x + Math.sin(yaw) * .8, z = P.pos.z + Math.cos(yaw) * .8; return S.solids.some(s => { if (s.y1 < P.pos.y + .3 || s.y0 > P.pos.y + 1 || s.n === 'edge') return false; const c = Math.cos(s.yaw || 0), m = Math.sin(s.yaw || 0), a = x - s.x, b = z - s.z; return s.r != null ? Math.hypot(a, b) < s.r + .1 : Math.abs(c * a - m * b) < s.hx + .1 && Math.abs(m * a + c * b) < s.hz + .1; }); };
  // the world's time: nearly still for a moment when it lands
  function time(dt) { sinceStop += dt; spent = Math.max(0, spent - dt * STOP.budget); if (stop <= 0) return dt; const s = Math.min(dt, stop); stop -= s; return s * STOP.slow + dt - s; }
  let phase = 0; function look(cam, dt) { if (shake < .002) return; phase += dt * 60; cam.position.y += Math.sin(phase * .9) * shake * .7; cam.position.addScaledVector(d.setFromMatrixColumn(cam.matrix, 0), Math.sin(phase * 1.3 + 1) * shake * .5); shake *= Math.exp(-11 * dt); }
  const F = { ask, step, time, look, hurt, get sore() { return sore ? sore.side : null; }, get busy() { return !!(now || wind || low || rise || round); }, get stop() { return stop; }, get charge() { return wind ? clamp((wind.t - CHARGE.wait) / (CHARGE.full - CHARGE.wait), 0, 1) : 0; }, info: () => ({ now: now && now.b.act, t: now && +now.a.t.toFixed(2), foe: now?.f?.id, link, wind: !!wind, low: !!low, rise: !!rise, stop }) };
  return window.FIGHT = F;
}
