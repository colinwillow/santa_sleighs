// THE BANG OF THE CHRISTMAS BALL (Colin, Dec 25: "it blinks and a noise three times before explosion with confettis Christmas fireworks"): first a hard blast, then Christmas out of it.
//   const B = await bang(S, F, snd);  B.go(at);  every frame: B.step(dt)
import * as T from 'three';
import { boom } from '../fx/boom.js';
import { fx, floor } from './fx.js';
import { strike } from '../hit.js';
// near, wide: metres in which it throws everybody with full power (a small one has 6 to 8: it is in pieces, as with the burning eggnog), and in which it still knocks them about. push: what it does to loose things (assets/react.js). rockets: how many go up, high: how far, metres. confetti, streamers: pieces of paper
export const BANG = { near: 3.6, power: 8, wide: 6, rest: 1.5, push: 8, rockets: 5, high: [4, 7.4], confetti: 170, streamers: 20, scorch: 2.3, stays: 60 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rnd = (a = 0, b = 1) => a + Math.random() * (b - a), pick = l => l[Math.random() * l.length | 0], TAU = Math.PI * 2;
const RED = [.80, .17, .11], GOLD = [1.02, .68, .20], GREEN = [.30, .60, .26], CREAM = [1, .93, .74], TEAL = [.30, .72, .66], PINK = [.95, .42, .36], SNOW = [.93, .92, .82], SOOT = [.46, .43, .36], SOOT2 = [.56, .54, .47], ALL = [RED, GOLD, GREEN, CREAM, TEAL, RED, GOLD];
export function bang(S, F, snd, X = fx(S)) {
  const burnt = floor(S, F.W, { most: 4, grow: 'min(1.,.55+t*9.)', lit: .6, frag: `float n=texture(uNo,q*.33+sd*3.1).g-.5, m=texture(uNo,q*.9+sd).r, j=a*3.5+sd*9., r=.50+.42*h1(floor(j)+sd*7.)*(1.-abs(fract(j)-.5)*1.6); float e=d-r+n*.5+smoothstep(.85,1.,l)*(m+.3); if(e>0.) discard;
 c=d<.26+n*.4?vec3(.055,.06,.045):d<.50+n*.6?vec3(.10,.115,.09):vec3(.19,.235,.21); if(m>.60&&d>.2) c*=.6; if(d<.34&&m<.36&&t<3.5+sd*2.) c=mix(c,vec3(.85,.30,.08),step(fract(t*1.7+sd+m*9.),.75)*(1.-smoothstep(1.5,5.,t))); c=mix(c,I*.7,clamp((e+.03)/w,0.,1.)*step(w,.08));` });
  const fire = boom(X); X.fire = fire; const late = [], after = (t, f) => late.push({ t, f }), q = V(), dir = (up = 0) => { const a = rnd(0, TAU), y = rnd(up, 1), r = Math.sqrt(1 - y * y); return V(Math.cos(a) * r, y, Math.sin(a) * r); };
  function rocket(at, i, n, fl) {
    // up in a slight curve with a tail of sparks, then open: two colours, a crackle of little round sparks behind it
    const wait = .10 + i * .19 + rnd(0, .06), T1 = rnd(.5, .68), a = i / n * TAU + rnd(-.4, .4), o = rnd(.6, 2.6), hi = rnd(...BANG.high), end = V(at.x + Math.cos(a) * o, at.y + hi, at.z + Math.sin(a) * o), c = pick([RED, GOLD, GREEN, TEAL, PINK]), c2 = c === GOLD ? RED : GOLD, big = rnd(.85, 1.2) * (i === n - 1 ? 1.35 : 1);
    const pos = k => q.copy(at).lerp(end, 1 - (1 - k) ** 1.9).setY(at.y + hi * (1 - (1 - k) ** 1.9)); for (let j = 0; j < 14; j++) { const k = j / 14; X.add('spark', { p: pos(k).clone(), v: V(rnd(-.5, .5), rnd(-2.4, -.6), rnd(-.5, .5)), wait: wait + k * T1, life: rnd(.22, .4), size: .055, c: j % 2 ? GOLD : CREAM, drag: 2, g: 3, long: .9 }); }
    X.add('spark', { p: at, v: V((end.x - at.x) * 1.9 / T1 * .72, hi * 2.9 / T1 * .5, (end.z - at.z) * 1.9 / T1 * .72), wait, life: T1 * .9, size: .10, c, drag: 2, g: 0, long: .22 });
    const t0 = wait + T1, N = 46;
    for (let j = 0; j < N; j++) { const y = 1 - 2 * (j + .5) / N, r = Math.sqrt(1 - y * y), b = j * 2.39996, inner = j % 3 === 0, v = V(Math.cos(b) * r, y, Math.sin(b) * r).multiplyScalar((inner ? 5.2 : 10.5) * big * rnd(.93, 1.05)); X.add('spark', { p: end, v, wait: t0, life: rnd(.85, 1.25), size: inner ? .075 : .085, c: inner ? c2 : c, drag: 2.6, g: 3.2, long: .85 }); if (j % 3 === 1) X.add('dot', { p: q.copy(end).addScaledVector(v, .37).add(V(rnd(-.2, .2), rnd(-.9, -.1), rnd(-.2, .2))), v: V(0, -.5, 0), wait: t0 + rnd(.45, 1.1), life: rnd(.18, .36), size: rnd(.035, .06), c: CREAM, drag: 1, g: 2 }); }
    after(t0, () => { X.light(q.copy(end).setY(end.y - 1.5), 19, [c[0] * 1.1 + .25, c[1] * 1.1 + .25, c[2] * 1.1 + .2], [[0, 1], [.12, .8], [.7, 0]]); snd.go('sky', .5, rnd(.92, 1.1)); });
  }
  function go(at) {
    const fl = S.ground(at.x, at.z), low = Math.abs(at.y - fl) < 1.3, y = Math.max(fl, low ? fl : at.y - .1), O = V(at.x, Math.max(at.y, y + .35), at.z), G = low ? fl + .015 : -99;
    // --- the blast
    X.add('flash', { p: O, life: .07, size: 3.9 }); X.add('flash', { p: O, wait: .06, life: .06, size: 2.7 }); X.add('ring', { p: O, life: .26, size: 5.6, c: CREAM }); X.add('ring', { p: V(O.x, O.y + .1, O.z), wait: .05, life: .3, size: 4, c: [1, .75, .35] });
    // the fire in gushes, small balls that swell and turn to soot: the first bursts out, the next climb after it, a stem goes up in the middle and rolls over at the top
    for (let i = 0; i < 20; i++) { const v = dir(-.1), k = rnd(.7, 1.15); X.ball({ p: q.copy(O).addScaledVector(v, .35), v: v.multiplyScalar(rnd(7, 13)), wait: rnd(0, .03), life: rnd(.7, 1.15), r: .68 * k, fast: 2.6, c: SOOT, heat: rnd(.42, .72), drag: 6.4, g: -3, floor: G }); }
    for (let i = 0; i < 18; i++) { const v = dir(.05); X.ball({ p: q.copy(O).addScaledVector(v, rnd(.3, .9)), v: v.multiplyScalar(rnd(4, 9)).setY(rnd(2, 8)), wait: rnd(.03, .14), life: rnd(.8, 1.4), r: rnd(.2, .5), fast: 1.6, c: SOOT, heat: rnd(.4, .75), drag: 4, g: -2.6 }); }
    for (let i = 0; i < 34; i++) { const u = i / 33, a = i * 2.39996, w = rnd(.12, .42) * (1.2 - .5 * u), out = V(Math.cos(a), -.35, Math.sin(a)); X.ball({ p: q.set(O.x + out.x * w, O.y + rnd(-.1, .3), O.z + out.z * w), v: V(out.x * .7, rnd(8.2, 10.4) - 4 * u, out.z * .7), wait: .07 + .5 * u, life: rnd(1.1, 1.75) + .25 * (1 - u), r: (i % 3 ? rnd(.30, .52) : rnd(.12, .24)) * (1.15 - .4 * u), c: i % 4 ? SOOT : SOOT2, heat: rnd(.45, .8) * (1 - .3 * u), drag: 2.1, g: -.5, roll: { v: out.multiplyScalar(rnd(3.4, 5.2)), t0: rnd(.42, .55), t1: rnd(.95, 1.15) } }); }
    // and further out, and pieces that burn on their way
    for (let i = 0; i < 12; i++) { const v = dir(.1); X.ball({ p: q.copy(O).addScaledVector(v, .5), v: v.multiplyScalar(rnd(11, 17)), wait: rnd(.02, .08), life: rnd(.7, 1.2), r: rnd(.5, .8), fast: 2.6, c: SOOT, heat: rnd(.5, .85), drag: 5, g: -2, floor: G }); } fire.fling(O, 7, 11, .2);
    // the snow it blows off the ground: low, quick, in a ring, each stroke of it a row of balls
    if (low) for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + rnd(-.12, .12), sp = rnd(12, 19); for (let j = 0; j < 3; j++) { const v = V(Math.cos(a + j * .05), 0, Math.sin(a + j * .05)); X.ball({ p: q.set(at.x + v.x * .5, y + .12, at.z + v.z * .5), v: v.multiplyScalar(sp * (1 - .2 * j)).setY(rnd(.2, 1.3)), wait: j * .035, life: rnd(.45, .8), r: rnd(.15, .32) * (1 - .15 * j), c: SNOW, drag: 4.6, g: .4, floor: y }); } }
    for (let i = 0; i < 34; i++) X.add('shard', { p: O, v: dir(.15).multiplyScalar(rnd(5, 13)), life: rnd(1, 1.9), size: rnd(.05, .13), c: low ? SNOW : CREAM, drag: .8, g: 17, spin: rnd(-14, 14), floor: G });
    for (let i = 0; i < 40; i++) X.add('shard', { p: O, v: dir(-.05).multiplyScalar(rnd(5, 15)), life: rnd(3, 9), size: rnd(.045, .10), c: pick([RED, RED, GOLD, PINK]), drag: 1.1, g: 15, spin: rnd(-18, 18), floor: G });
    for (let i = 0; i < 44; i++) X.add('spark', { p: O, v: dir(-.1).multiplyScalar(rnd(9, 22)), life: rnd(.3, .75), size: rnd(.05, .085), c: pick([GOLD, CREAM, PINK]), drag: 3.2, g: 9, long: .32 });
    // --- and Christmas out of it
    for (let i = 0; i < BANG.confetti; i++) { const v = dir(.25); X.add('paper', { p: O, v: v.multiplyScalar(rnd(8, 27)).setY(rnd(12, 30)), wait: rnd(.03, .16), life: rnd(5, 8.5), size: rnd(.055, .10), c: pick(ALL), drag: 3, g: rnd(3, 5.4), long: rnd(.6, 1.5), spin: rnd(4, 11) * (i % 2 ? 1 : -1), floor: G }); }
    for (let i = 0; i < BANG.streamers; i++) { const v = dir(.3); X.add('ribbon', { p: O, v: v.multiplyScalar(rnd(9, 20)).setY(rnd(17, 31)), wait: rnd(.04, .14), life: rnd(5, 7.5), size: rnd(.13, .17), c: pick(ALL), drag: 3, g: rnd(3.4, 4.8), long: rnd(3.4, 5.4), spin: 0, floor: G }); }
    for (let i = 0; i < BANG.rockets; i++) rocket(O, i, BANG.rockets, G); X.sent();
    X.light(V(O.x, O.y + 1.4, O.z), 15, [1.5, .95, .45], [[0, 1.3], [.07, 1], [.16, .75], [.55, 0]]);
    // living snow (pieces/corner/mush.js): the blast tears it open first, the burnt ground lies down in the hole
    if (low) { const torn = window.MUSH?.slam(at, 1.7); burnt.put(V(at.x, y + (!torn ? 0 : fl > .035 ? -.055 : .03), at.z), BANG.scorch, BANG.stays); }
    // --- what it does
    const got = new Set(strike(S, { at: O, power: BANG.power, how: 'blast', reach: BANG.near, high: 2.4 }).map(o => o.foe)); for (const f of [...(S.foes || []), ...(globalThis.HITTABLE?.(S) || [])]) { if (got.has(f) || f.alive === false || f.thing || /\.weak$/.test(f.id || '')) continue; const x = f.pos.x - O.x, z = f.pos.z - O.z, l = Math.hypot(x, z) || .01; if (l - f.r < BANG.wide && Math.abs(f.pos.y - O.y) < 3.5) f.hit(BANG.rest, V(f.pos.x - x / l * f.r * .9, f.pos.y + f.h * .5, f.pos.z - z / l * f.r * .9), V(x / l, 0, z / l), 'blast'); }
    S.shove?.(O, BANG.wide * .85, null, BANG.push, 'blast'); F.blast(O, BANG.near, 4, 'burst'); for (let i = 0; i < 14; i++) { const h = F.W.ray(O, V(Math.cos(i * .8976), i > 6 ? .45 : .12, Math.sin(i * .8976)).normalize(), BANG.wide); if (h?.pane) F.glass(h, 3, .5); }
    S.loud?.(O); window.DRAMA?.boom(O, 1); snd.go('bang', 1, rnd(.95, 1.04)); snd.go('glass', .5, .9); after(1.15, () => snd.go('crackle', .5, 1)); after(.5, () => snd.go('fall', .2, 1.2));
  }
  return { X, burnt, go, step(dt) { for (let i = late.length - 1; i >= 0; i--) if ((late[i].t -= dt) <= 0) late.splice(i, 1)[0].f(); fire.step(dt); X.step(dt); burnt.step(dt); } };
}
