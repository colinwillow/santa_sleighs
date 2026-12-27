// WHAT IT LOOKS AND SOUNDS LIKE WHEN HE SHOOTS SOMEBODY (Colin, Dec 27: "I'm watching him shooting the tree ... it's kind of lame duck, and ALL of the enemies. It needs to be very, very blaster, dramatic").
// Every bullet gets its answer: a star, chips of what the monster is made of, two or three recordings on top of each other, the marker at the sight. Heavy ones and the last one: a ring over the picture (assets/fx/ripple.js) and the world stands for a moment.
// Only seen and heard: no life, no damage, no timing is decided here. What the body does is in hitfeel.js, what comes off it in wear.js. Called by hitfeel.js for everybody.
//   const D = drama(S, cam)   D.shot(kind, A, at, dir, size)   D.off(kind, at, dir)   D.kill(kind, A, at, size)   D.finish(kind, A, foe, size)   D.boom(at, k, shakes)   D.step(dt, real, cam) and D.draw(r, cam): street.html.   window.DRAMA = the same
// DRAMA.k: the slider on the pause menu (dramatune.js), 0 to 2; DRAMA.shake: 0 = the camera never moves
import { ripple } from '../fx/ripple.js'; import { marker } from '../fx/marker.js'; import { addSounds } from '../sound.js'; import { MATTER, debris } from './debris.js';
import * as T from 'three';
export const TUNE = { k: 1, shake: 1 };
// gap: seconds between two full answers (a faster gun gets the star only); power, large: how hard the chips fly, how much larger than the pieces of a blow; stand: seconds the world stands [medium, big] for a kill, a full barrel or a blast; tiny: metres and seconds the camera moves, only for blasts and the end of a big one; voices: at most so many recordings begin within so many seconds
export const DRAMA = { gap: .045, power: .85, large: 1.35, stand: [.055, .08], blast: .05, ring: { kill: [.55, .85, 1], lead: .7, end: [0, .9, 1.15] }, tiny: [.03, .15], far: 16, voices: [7, .12] };
const GREEN = [0x6f9e6a, 0x4d7a55, 0x8fb878, 0x3f6b4a], BARK = [0xc29a62, 0x9a7446, 0xe0bf86], WHITE = [0xf2eedd, 0xe4e0d0, 0xc9d6d0], GLASS = [0xc9402e, 0xe0a63c, 0xf6e6b4, 0xb93a2c];
// what a bullet knocks off: [shape, colours, how many, how often]
export const CHIPS = {
  tree: [['needle', GREEN, 6, 1], ['splinter', BARK, 3, .8], ['snow', WHITE, 4, .6], ['glass', GLASS, 2, .3]],
};
// heard: each line is one layer: [names, loudness, speed, seconds at least between two, how often]. off = a piece comes away, kill = the last bullet, end = it falls to pieces
export const HEARD = {
  tree: { shot: [[['dr_wood'], .75, 1, .07, 1], [['ms_twigs'], .55, 1.25, .16, .7], [['ms_bauble', 'dr_glass'], .4, 1.3, .3, .5]], off: [['dr_off', 1, 1], ['ms_twigs', .7, .9]], kill: [['dr_kill', 1, 1], ['ms_rope', .7, 1.1]], end: [['dr_end', 1.1, 1], ['ms_glassfall', .8, 1], ['ms_wreathburst', .8, .8]] },
};
// what it throws off when it falls to pieces: [shape, colours, how many, from which height to which (of its own)], hard = how fast
export const END = { tree: { hard: 1, bits: [['needle', GREEN, 90, .25, 1], ['splinter', BARK, 26, .1, .6], ['snow', WHITE, 14, .3, .9], ['glass', GLASS, 14, .3, .8]] } };
export const sounds = { one: { dr_wood: ['bh_wood_1.jxa', 'bh_wood_2.jxa', 'bh_wood_3.jxa', 'bh_wood_4.jxa', 'imp_wood_hit_01.jxa', 'imp_wood_hit_02.jxa', 'imp_wood_hit_03.jxa'], dr_glass: ['imp_glass_hit_01.jxa', 'imp_glass_hit_02.jxa'], dr_off: ['dr_off_1', 'dr_off_2', 'dr_off_3'], dr_kill: ['dr_kill_1', 'dr_kill_2'], dr_end: ['dr_end_1', 'dr_end_2'] } };
const R = Math.random, rnd = (a, b) => a + R() * (b - a), V = () => new T.Vector3();
export function drama(S, cam) {
  if (S.drama) return S.drama; addSounds('drama', sounds); debris(S, cam); const RP = ripple(), MK = marker(S, cam), out = V(), at2 = V(), began = [], since = new Map(); let now = 0, last = -9, jolt = 0, phase = 0, mine = false;
  const say = (A, n, v, x) => { while (began.length && now - began[0] > DRAMA.voices[1]) began.shift(); if (began.length >= DRAMA.voices[0]) return; began.push(now); A.say?.(n, v, x * rnd(.93, 1.08)); }, plain = kind => [[MATTER[kind]?.[0] || 'chip', null, 5, 1], [MATTER[kind]?.[1] || 'chip', null, 2, .6]], stand = t => { if (TUNE.k > 0) window.FIGHT?.halt?.(t * Math.min(1.4, .4 + .6 * TUNE.k)); };
  const D = {
    get k() { return TUNE.k; },
    // back out of the hole, towards whoever shot, and to the sides: seen past his shoulder
    shot(kind, A, at, dir, size, bits) { const k = TUNE.k; MK.hit(at, false); if (k <= 0) return; out.set(-dir.x, .35, -dir.z); S.pow(at, out, 0, null, .65 + .35 * k); if (now - last < DRAMA.gap) return; last = now;
      for (const [m, c, n, often] of CHIPS[kind] || plain(kind)) if (R() < often * Math.min(1, k)) S.shards(at, out, Math.max(1, Math.round(n * (.4 + .6 * k) * rnd(.7, 1.3))), [m], c || bits, DRAMA.power, DRAMA.large);
      (HEARD[kind]?.shot || []).forEach(([names, v, x, gap, often], i) => { const id = kind + i; if (R() > often || now - (since.get(id) ?? -9) < gap) return; since.set(id, now); say(A, names[R() * names.length | 0], v, x); }); },
    off(kind, A, at, dir) { if (TUNE.k <= 0) return; S.pow(at, dir, 0, null, 1.5); for (const [n, v, x] of HEARD[kind]?.off || []) say(A, n, v, x); },
    // a barrel full of lead, a blast
    heavy(at, k = DRAMA.ring.lead, size = 1) { RP.add(at, k * TUNE.k, 2 + size * .8); },
    kill(kind, A, at, size) { MK.hit(at, true); if (TUNE.k <= 0) return; for (const [n, v, x] of HEARD[kind]?.kill || []) say(A, n, v, x); if (!size) return; RP.add(at, DRAMA.ring.kill[size] * TUNE.k, 2.2 + size * .7); stand(DRAMA.stand[size - 1]); },
    finish(kind, A, foe, size) { const E = END[kind], k = TUNE.k; if (!E || k <= 0) return; for (const [m, c, n, a, b] of E.bits) for (let i = Math.round(n * (.3 + .7 * k)); i-- > 0;) { const g = R() * 6.283, y = rnd(a, b); at2.set(foe.pos.x + Math.sin(g) * foe.r * (1.3 - y) * R(), foe.pos.y + foe.h * y, foe.pos.z + Math.cos(g) * foe.r * (1.3 - y) * R()); out.set(Math.sin(g), rnd(-.6, .9), Math.cos(g)); S.shards(at2, out, 1, [m], c, E.hard * rnd(.35, 1), 1.2); }
      for (const [n, v, x] of HEARD[kind]?.end || []) A.say?.(n, v, x); if (size) { at2.copy(foe.pos); at2.y += foe.h * .45; S.pow(at2, out.set(0, 1, 0), 2, 'wood', 3); RP.add(at2, DRAMA.ring.end[size] * k, 3 + size); if (size > 1) D.tiny(at2); } },
    boom(at, k = 1) { RP.add(at, k * TUNE.k, 5); stand(DRAMA.blast); D.tiny(at); },
    tiny(at) { if (TUNE.shake > 0 && at.distanceTo(cam.position) < DRAMA.far) jolt = DRAMA.tiny[1]; },
    step(dt, real, c = cam) { now += real; RP.step(real); MK.step(real); if (jolt > 0) { jolt -= real; phase += real * 60; const a = DRAMA.tiny[0] * TUNE.shake * Math.max(0, jolt / DRAMA.tiny[1]); c.position.y += Math.sin(phase * 1.1) * a; at2.setFromMatrixColumn(c.matrixWorld, 0); c.position.addScaledVector(at2, Math.sin(phase * .83 + 1) * a * .7); } },
    draw: (r, c = cam) => RP.draw(r, c), info: () => ({ ring: RP.on, mark: MK.on, voices: began.length }),
  };
  return S.drama = window.DRAMA = D;
}
if (typeof document !== 'undefined') import('./dramatune.js').catch(() => {});
