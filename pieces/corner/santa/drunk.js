// Milk-drunk. The clips play whole body (arms smoothed and hung clear of his belly once, in clips.py), at an even speed (plain() below): nothing here or in legs.js touches an arm or a leg (Colin, Dec 24: "his arms and his legs are twitching").
// To compare: ?fix=legs legs.js aims the legs again, ?fix=arms the solved arms and the clock bent to the sober steps, ?fix=1 both, as it was. drunk() below is that older way:
// 0 to 1, only his body. Speed, direction and planted feet stay as sharp as sober; hips and everything above them sway (how high he carries his hips stays with the legs).
// ?drunk=0 ... 1 sets one level for everything; without it LEVEL counts.
import * as T from 'three';
export const LEVEL = { stand: .5, walk: .5, run: .2 }, STUMBLE = { chance: .4, from: .22, to: .92, most: .85 };
const Q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('drunk'), ALL = Q === null || Q === '' || isNaN(+Q) ? null : Math.min(1, Math.max(0, +Q)), LEG = /(UpLeg|Leg|Foot|ToeBase|Toe_End)\.|\.position$/;
// how much of the pose is drunk at a level: the middle already shows
const show = d => 1 - (1 - d) ** 1.8;
// where in the drunk clips the left foot passes under him: that is how they keep step with his real legs (two uneven cycles each)
const PASS = { dwalk: [.433, .789], drun: [.244, .744] }, HOME = .48, IDLE = ['di1', 'di2', 'di3'];
const FX = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('fix'); export const FIX = { legs: FX === 'legs' || FX === '1', arms: FX === 'arms' || FX === '1' };
// natural speed of a clip in m/s on his legs, the fastest it may play (above that his feet slide instead), and where the left foot passes under him (0 to 1)
const GO1 = { dwalk: { v: .63, max: 1.8, left: .433 }, drun: { v: 2.6, max: 1.7, left: .244 } }, FADE = { move: .28, idle: .7 };
export const split = (c, legs) => new T.AnimationClip(c.name + (legs ? '_l' : '_u'), c.duration, c.tracks.filter(t => LEG.test(t.name) === legs));
export function drunk(mix, clips) {
  const by = n => clips.find(c => c.name === n), play = c => { const a = mix.clipAction(c); a.play(); a.setEffectiveWeight(0); a.paused = true; return a; }, up = {}, idle = {}; for (const n of ['dwalk', 'drun', 'djog']) if (by(n)) up[n] = play(split(by(n), false)); for (const n of IDLE) if (by(n)) idle[n] = play(by(n));
  const names = Object.keys(idle), w = {}; names.forEach(n => w[n] = 0); let now = names[0], cyc = 0, last = 0, st = -1, e = 0, fast = 0; const can = names.length > 1 && up.dwalk && up.drun && up.djog, D = {};
  D.level = s => !can ? 0 : show(ALL ?? (s < .3 ? LEVEL.walk + (LEVEL.stand - LEVEL.walk) * (1 - s / .3) : LEVEL.walk + (LEVEL.run - LEVEL.walk) * T.MathUtils.smoothstep(s, .4, .85)));
  // the idles take turns, never the same twice in a row
  D.idle = (weight, dt) => { if (!can) return 0; const A = idle[now], d = A.getClip().duration, next = () => { const o = names.filter(n => n !== now); now = o[Math.floor(Math.random() * o.length)]; idle[now].time = 0; }; if (weight < .02 && A.time > .5) next(); else if ((A.time += dt) > d - .5) next(); let s = 0; for (const n of names) { w[n] += ((n === now ? 1 : 0) - w[n]) * (1 - Math.exp(-5 * dt)); s += w[n]; if (n !== now) idle[n].time = Math.min(idle[n].getClip().duration - .01, idle[n].time + dt); } for (const n of names) idle[n].setEffectiveWeight(w[n] / (s || 1) * weight); return weight; };
  D.legs = (phase, walk, run) => { if (!can) return; if (phase < last - .5) cyc = 1 - cyc; last = phase; const u = cyc + phase - HOME + 2, k = Math.floor(u) % 2, f = u - Math.floor(u); for (const [n, g] of [['dwalk', walk], ['drun', run]]) { const P = PASS[n], a = P[k], b = k ? P[0] + 1 : P[1]; up[n].time = (FIX.arms ? a + (b - a) * f : P[0] + (u % 2) / 2) % 1 * up[n].getClip().duration * .9999; up[n].setEffectiveWeight(g); } };
  // now and then he nearly goes over when he stops dead from a run; any new move ends it at once
  D.stumble = (speed, asks, free, dt) => { if (!can) return; const lv = D.level(1); if (asks && speed > .85) fast = .12; else fast -= dt; if (st < 0 && fast > 0 && !asks && free) { fast = 0; if (Math.random() < STUMBLE.chance * Math.min(1, lv * 3)) st = 0; } if (st >= 0) { st += dt; const d = up.djog.getClip().duration, t = STUMBLE.from * d + st * .85; if (asks || !free || t > STUMBLE.to * d) st = -1; else up.djog.time = t; } const d = (STUMBLE.to - STUMBLE.from) * up.djog.getClip().duration / .85, go = st >= 0 && st < d - .3 ? STUMBLE.most : 0; e += (go - e) * (1 - Math.exp(-(go ? 9 : asks ? 16 : 6) * dt)); D.sway(1); };
  D.sway = g => { if (can) up.djog.setEffectiveWeight(e < .01 ? 0 : g * e / (1 - e)); };
  D.fall = () => { st = 0; }; D.info = () => ({ now, st, e }); return D;
}
// Whole clips: one plays, or two cross over when he starts, stops or speeds up. Never a standing mix of two leg poses.
// Two sets. TIRED is how he is in normal play (Colin, Dec 25: the drunk walk is annoying, the drunk idle moves far too much): a heavy straight walk, a plain jog, hardly moving when he stands; a big sway only after EVENT seconds of standing, once, half as fast.
// DRUNK, the whole thing, is only for moments in which the story moves him, never while the player steers: D.tipsy(true), D.tipsy(seconds), D.tipsy(false). ?drunk=.5 ... 1 always drunk, ?drunk=0 the plain sober clips.
const SETS = { tired: { idles: ['rest'], walk: 'trudge', run: 'tjog', least: .4 }, drunk: { idles: IDLE, walk: 'dwalk', run: 'drun', least: .4 } }, EVENT = { from: 12, to: 20, rate: .55, fade: .9 };
export const STICK = { at: .30, speed: 1.4 };
// di3 throws his whole body round (a hand at 2.5 m/s): it looked like a jump into another pose and back (Colin, Dec 26), so it is only for when he is really drunk
const WILD = 'di3';
export function plain(mix, clips, GO = GO1) {
  // D.quiet = true: no big sway while he stands (something close round him: clockin/run.js)
  const act = {}, w = {}, from = {}, jog = clips.find(c => c.name === 'jog'), quick = GO.tired && jog && clips.find(c => c.name === 'trudge') && clips.find(c => c.name === 'rest'); if (quick) { const c = jog.clone(); c.name = 'tjog'; clips.push(c); }
  for (const c of clips) if (/^(di\d|dwalk|drun|rest|trudge|tjog)$/.test(c.name)) { const a = mix.clipAction(c); a.play(); a.setEffectiveWeight(0); a.paused = true; act[c.name] = a; w[c.name] = from[c.name] = 0; }
  const G = { ...GO, ...GO.tired }, big = IDLE.filter(n => act[n]), mild = big.filter(n => n !== WILD), drunkOk = big.length > 1 && act.dwalk && act.drun, can = drunkOk && (ALL ?? 1) >= .5; let tipsy = ALL !== null || !quick, sober = 0, set = tipsy ? SETS.drunk : SETS.tired, still = 0, swigs = false, due = EVENT.from + Math.random() * (EVENT.to - EVENT.from);
  const tired = () => set === SETS.tired, one = L => { const o = L.filter(n => n !== last); return last = o[Math.floor(Math.random() * o.length)] || L[0]; }, pick = () => tired() ? 'rest' : one(big), D = { on: !!can, fixed: ALL !== null || !quick, info: () => ({ now: cur, rate, e: 0 }), fall() {}, get drunk() { return !tired(); },
    tipsy(v) { if (ALL !== null || !quick) return; sober = typeof v === 'number' ? v : 0; tipsy = !!v; } };
  let cur = tired() ? 'rest' : big[0], last = big[0], off = 9, t = 1, len = 1, rate = 1; if (can) w[cur] = 1;
  const len1 = n => act[n].getClip().duration, to = (n, d) => { if (n === cur) return; for (const k in w) from[k] = w[k]; if (w[n] < .01) act[n].time = !G[n] ? 0 : (G[cur] ? act[cur].time / len1(cur) - G[cur].left + G[n].left + 1 : G[n].left) % 1 * len1(n); cur = n; t = 0; len = d; };
  // to(): a clip that can still be seen is never rewound, or the arms jump
  // a thumb trembling round the middle asks for walking and standing many times a second: he only stands again after .15 s without a wish
  // share = how much of him is on his feet (not jumping, rolling, sliding); speed = what he does, ask = what the thumb wants, both in m/s
  D.play = (share, speed, ask, dt) => { if (!can) return; if (sober > 0 && (sober -= dt) <= 0) tipsy = false; set = tipsy ? SETS.drunk : SETS.tired;
    const tr = tired(), bounds = (tr ? GO.tired.run : GO.run) ?? [1.7, 2.2], run = cur === 'drun' || cur === 'tjog', want = (off = ask < .15 ? off + dt : 0) > .15 ? null : ask < .15 ? cur : ask > bounds[run ? 0 : 1] ? set.run : set.walk; still = tr && want === null && share > .5 && !D.quiet ? still + dt : 0; if (D.quiet && tr && want === null && cur !== 'rest' && !G[cur]) to('rest', EVENT.fade);
    if (want && (G[want] || off < .001)) to(want, FADE.move); else if (want === null && G[cur]) to(pick(), FADE.move);
    else if (tr && want === null) { if (cur === 'rest') { if (still > due) { if (!D.swig || (swigs = !swigs, !swigs)) to(one(mild), EVENT.fade); else D.swig(); still = 0; due = EVENT.from + Math.random() * (EVENT.to - EVENT.from); } } else if (act[cur].time > len1(cur) - EVENT.fade * EVENT.rate - .05) { to('rest', EVENT.fade); still = 0; } }
    else if (!G[cur] && (cur === 'rest' || act[cur].time > len1(cur) - FADE.idle - .05)) to(pick(), FADE.idle);
    const g = G[cur], r = g ? Math.min(g.max, Math.max(GO.run ? set.least : .7, speed / g.v)) : 1; rate += (r - rate) * (1 - Math.exp(-10 * dt)); t = Math.min(1, t + dt / len); const k = t * t * (3 - 2 * t);
    for (const n in w) { w[n] = from[n] * (1 - k) + (n === cur ? k : 0); if (t >= 1) w[n] = n === cur ? 1 : 0; const a = act[n]; if (w[n] > 0) a.time = G[n] ? (a.time + dt * (n === cur ? rate : Math.min(rate, G[n].max))) % len1(n) : n === 'rest' ? (a.time + dt) % len1(n) : Math.min(len1(n) - 1e-3, a.time + dt * (tr ? EVENT.rate : 1)); a.setEffectiveWeight(w[n] * share); } };
  return D;
}
