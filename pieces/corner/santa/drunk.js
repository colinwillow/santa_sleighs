// Milk-drunk, 0 to 1: only his body. Speed, direction and planted feet stay as sharp as sober; hips and everything above them sway (how high he carries his hips stays with the legs).
// ?drunk=0 ... 1 sets one level for everything; without it LEVEL counts.
import * as T from 'three';
export const LEVEL = { stand: .5, walk: .5, run: .2 }, STUMBLE = { chance: .4, from: .22, to: .92, most: .85 };
const Q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('drunk'), ALL = Q === null || Q === '' || isNaN(+Q) ? null : Math.min(1, Math.max(0, +Q)), LEG = /(UpLeg|Leg|Foot|ToeBase|Toe_End)\.|\.position$/;
// how much of the pose is drunk at a level: the middle already shows
const show = d => 1 - (1 - d) ** 1.8;
// where in the drunk clips the left foot passes under him: that is how they keep step with his real legs (two uneven cycles each)
const PASS = { dwalk: [.433, .789], drun: [.244, .744] }, HOME = .48, IDLE = ['di1', 'di2', 'di3'];
export const split = (c, legs) => new T.AnimationClip(c.name + (legs ? '_l' : '_u'), c.duration, c.tracks.filter(t => LEG.test(t.name) === legs));
export function drunk(mix, clips) {
  const by = n => clips.find(c => c.name === n), play = c => { const a = mix.clipAction(c); a.play(); a.setEffectiveWeight(0); a.paused = true; return a; }, up = {}, idle = {}; for (const n of ['dwalk', 'drun', 'djog']) if (by(n)) up[n] = play(split(by(n), false)); for (const n of IDLE) if (by(n)) idle[n] = play(by(n));
  const names = Object.keys(idle), w = {}; names.forEach(n => w[n] = 0); let now = names[0], cyc = 0, last = 0, st = -1, e = 0, fast = 0; const can = names.length > 1 && up.dwalk && up.drun && up.djog, D = {};
  D.level = s => !can ? 0 : show(ALL ?? (s < .3 ? LEVEL.walk + (LEVEL.stand - LEVEL.walk) * (1 - s / .3) : LEVEL.walk + (LEVEL.run - LEVEL.walk) * T.MathUtils.smoothstep(s, .4, .85)));
  // the idles take turns, never the same twice in a row
  D.idle = (weight, dt) => { if (!can) return 0; const A = idle[now], d = A.getClip().duration, next = () => { const o = names.filter(n => n !== now); now = o[Math.floor(Math.random() * o.length)]; idle[now].time = 0; }; if (weight < .02 && A.time > .5) next(); else if ((A.time += dt) > d - .5) next(); let s = 0; for (const n of names) { w[n] += ((n === now ? 1 : 0) - w[n]) * (1 - Math.exp(-5 * dt)); s += w[n]; if (n !== now) idle[n].time = Math.min(idle[n].getClip().duration - .01, idle[n].time + dt); } for (const n of names) idle[n].setEffectiveWeight(w[n] / (s || 1) * weight); return weight; };
  D.legs = (phase, walk, run) => { if (!can) return; if (phase < last - .5) cyc = 1 - cyc; last = phase; const u = cyc + phase - HOME + 2, k = Math.floor(u) % 2, f = u - Math.floor(u); for (const [n, g] of [['dwalk', walk], ['drun', run]]) { const P = PASS[n], a = P[k], b = k ? P[0] + 1 : P[1]; up[n].time = (a + (b - a) * f) % 1 * up[n].getClip().duration * .9999; up[n].setEffectiveWeight(g); } };
  // now and then he nearly goes over when he stops dead from a run; any new move ends it at once
  D.stumble = (speed, asks, free, dt) => { if (!can) return; const lv = D.level(1); if (asks && speed > .85) fast = .12; else fast -= dt; if (st < 0 && fast > 0 && !asks && free) { fast = 0; if (Math.random() < STUMBLE.chance * Math.min(1, lv * 3)) st = 0; } if (st >= 0) { st += dt; const d = up.djog.getClip().duration, t = STUMBLE.from * d + st * .85; if (asks || !free || t > STUMBLE.to * d) st = -1; else up.djog.time = t; } const d = (STUMBLE.to - STUMBLE.from) * up.djog.getClip().duration / .85, go = st >= 0 && st < d - .3 ? STUMBLE.most : 0; e += (go - e) * (1 - Math.exp(-(go ? 9 : asks ? 16 : 6) * dt)); D.sway(1); };
  D.sway = g => { if (can) up.djog.setEffectiveWeight(e < .01 ? 0 : g * e / (1 - e)); };
  D.fall = () => { st = 0; }; D.info = () => ({ now, st, e }); return D;
}
