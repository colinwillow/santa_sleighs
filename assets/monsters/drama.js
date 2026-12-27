// WHAT IT LOOKS AND SOUNDS LIKE WHEN HE SHOOTS SOMEBODY (Colin, Dec 27: "I'm watching him shooting the tree ... it's kind of lame duck, and ALL of the enemies. It needs to be very, very blaster, dramatic").
// Every bullet gets its answer: a star, chips of what the monster is made of, two or three recordings on top of each other, the marker at the sight. Heavy ones and the last one: a ring over the picture (assets/fx/ripple.js) and the world stands for a moment.
// Only seen and heard: no life, no damage, no timing is decided here. What the body does is in hitfeel.js, what comes off it in wear.js. Called by hitfeel.js for everybody.
//   const D = drama(S, cam)   D.shot(kind, A, at, dir, size)   D.off(kind, at, dir)   D.kill(kind, A, at, size)   D.finish(kind, A, foe, size)   D.boom(at, k, shakes)   D.step(dt, real, cam) and D.draw(r, cam): street.html.   window.DRAMA = the same
// DRAMA.k: the slider on the pause menu (dramatune.js), 0 to 2; DRAMA.shake: 0 = the camera never moves
import { ripple } from '../fx/ripple.js'; import { marker } from '../fx/marker.js'; import { addSounds } from '../sound.js'; import { MATTER, WHAT, debris } from './debris.js';
import * as T from 'three';
export const TUNE = { k: 1, shake: 1 };
// gap: seconds between two full answers (a faster gun gets the star only); power, large: how hard the chips fly, how much larger than the pieces of a blow; lens: closer to the camera than so many metres they are smaller; lump: seconds of fire without a piece coming off until a large lump of it does, how large; stand: seconds the world stands [medium, big] for a kill, a full barrel or a blast; tiny: metres and seconds the camera moves, only for blasts and the end of a big one; voices: at most so many recordings begin within so many seconds
export const DRAMA = { gap: .045, power: .85, large: 1.35, lump: [.42, 2.7], lens: 6, stand: [.055, .08], blast: .05, ring: { kill: [.55, .85, 1], lead: .7, end: [0, .9, 1.15] }, tiny: [.03, .15], far: 16, voices: [7, .12] };
const GREEN = [0x6f9e6a, 0x4d7a55, 0x8fb878, 0x3f6b4a], BARK = [0xc29a62, 0x9a7446, 0xe0bf86], WHITE = [0xf2eedd, 0xe4e0d0, 0xc9d6d0], GLASS = [0xc9402e, 0xe0a63c, 0xf6e6b4, 0xb93a2c], CLAY = [0xd98a5c, 0xb9653c, 0xefb58a], PAPER = [0xd2503a, 0xf2e2b4, 0xe0a63c, 0xb8402e], RED = [0xd2503a, 0xf2eedd, 0xb8402e], WOOL = [0xf2eedd, 0xe8dcc0], BERRY = [0xe05238, 0xc9402e], BRASS = [0xf0c25a, 0xd09a3a, 0xf6e6b4], ICE = [0xdff0ee, 0xb9dcdc, 0xf6fbf6], COAL = [0x4a4f4c, 0x5f6661];
// what a bullet knocks off: [shape, colours, how many, how often]
export const CHIPS = {
  tree: [['needle', GREEN, 6, 1], ['splinter', BARK, 3, .8], ['snow', WHITE, 4, .6], ['glass', GLASS, 2, .3]],
  gnome: [['stone', CLAY, 5, 1], ['chip', [0xd2503a, 0xf2eedd], 3, .7], ['snow', [0x8a6a4c, 0x6d5038], 3, .6]],
  present: [['chip', PAPER, 6, 1], ['cloth', PAPER, 3, .8]],
  stocking: [['cloth', RED, 4, 1], ['stuffing', WOOL, 4, .9], ['stone', [0x9a6a3c, 0xc29a62], 2, .4]],
  wreath: [['needle', GREEN, 6, 1], ['stone', BERRY, 2, .6], ['snow', WHITE, 3, .5]],
  snake: [['glass', GLASS, 5, 1], ['chip', [0x5f9468, 0x3f6b4a], 3, .7]],
  puffer: [['cloth', RED, 4, 1], ['stuffing', WOOL, 4, .9]],
  snowman: [['snow', WHITE, 8, 1], ['stone', ICE, 3, .8], ['stone', COAL, 1, .25]],
  nutcracker: [['splinter', BARK, 5, 1], ['chip', [0xd2503a, 0xf0c25a, 0x46708a], 4, .8], ['glass', BRASS, 1, .35]],
  hollow: [['snow', WHITE, 6, 1], ['cloth', RED, 2, .5], ['splinter', BARK, 2, .6]],
  caroltall: [['splinter', BARK, 4, 1], ['cloth', [0x7d9464, 0xc9962f], 3, .8], ['glass', BRASS, 2, .5]],
  carolwireless: [['splinter', BARK, 4, 1], ['cloth', [0xc9a068, 0xb8402e], 3, .8], ['glass', GLASS, 2, .4]],
  carollittle: [['chip', [0xc9d6d0, 0xf0c25a], 4, 1], ['cloth', [0xb8402e, 0xf2eedd], 3, .8]],
};
// heard: each line is one layer: [names, loudness, speed, seconds at least between two, how often]. off = a piece comes away, kill = the last bullet, end = it falls to pieces
export const HEARD = {
  tree: { shot: [[['dr_wood'], .75, 1, .07, 1], [['ms_twigs'], .55, 1.25, .16, .7], [['ms_bauble', 'dr_glass'], .4, 1.3, .3, .5]], off: [['dr_off', 1, 1], ['ms_twigs', .7, .9]], kill: [['dr_kill', 1, 1], ['ms_rope', .7, 1.1]], end: [['dr_end', 1.1, 1], ['ms_glassfall', .8, 1], ['ms_wreathburst', .8, .8]] },
  gnome: { shot: [[['dr_clay'], .8, 1.15, .07, 1], [['ms_shard'], .55, 1.2, .14, .7]], off: [['ms_potcrack', 1, 1], ['ms_shard', .7, .9]], kill: [['ms_break', 1, 1.1], ['ms_potbreak', 1, .95]], end: [['ms_shard', 1, .8]] },
  present: { shot: [[['ms_box'], .75, 1.3, .07, 1], [['ms_rustle'], .6, 1.3, .16, .6]], off: [['ms_tear', .9, 1.2], ['ms_box', .8, 1]], kill: [['ms_break', .9, 1.2], ['ms_tear', 1, .9]], end: [['ms_boxsnap', 1, .8]] },
  stocking: { shot: [[['dr_cloth'], .9, 1.1, .07, 1], [['ms_nuts'], .5, 1.25, .16, .6]], off: [['ms_tear', .9, 1.3], ['ms_nuts', .8, 1]], kill: [['ms_break', .8, 1], ['ms_nuts', 1, .8]], end: [['ms_nuts', 1, 1.1]] },
  wreath: { shot: [[['ms_twigs'], .8, 1.3, .07, 1], [['ms_icicle', 'ms_wire'], .45, 1.3, .2, .5]], off: [['ms_twigs', 1, .9], ['ms_icicle', .7, 1]], kill: [['dr_kill', .9, 1.1], ['ms_wire', .7, .9]], end: [['ms_twigs', 1, .7]] },
  snake: { shot: [[['ms_pop'], .8, 1.1, .07, 1], [['dr_glass'], .5, 1.3, .14, .7]], off: [['dr_glass', .9, 1.1], ['ms_spark', .8, 1]], kill: [['dr_kill', .9, 1.15], ['ms_spark', 1, .8]], end: [['ms_glassfall', .9, 1.1]] },
  puffer: { shot: [[['dr_cloth'], .9, .9, .07, 1], [['ms_nylon'], .7, 1.3, .14, .7]], off: [['ms_tear', 1, 1], ['ms_nylon', .9, 1.2]], kill: [['ms_break', 1, .9], ['ms_raspberry', .9, 1.2]], end: [['ms_tear', 1.1, .7], ['ms_raspberry', .9, .7]] },
  snowman: { shot: [[['dr_snow'], .95, 1, .07, 1], [['ms_ice'], .5, 1.3, .16, .7]], off: [['ms_plop', 1, .9], ['ms_ice', .9, .9], ['dr_snow', .9, .7]], kill: [['ms_break', 1.1, .8], ['ms_ice', 1, .7]], end: [['dr_end', 1.1, .75], ['ms_collapse', 1, .9], ['dr_snow', 1, .6]] },
  nutcracker: { shot: [[['dr_wood'], .85, .95, .07, 1], [['ms_clack'], .55, 1.3, .14, .7], [['dr_metal'], .4, 1.2, .3, .5]], off: [['dr_off', 1, .95], ['ms_clack', .8, .8]], kill: [['dr_kill', 1, .9], ['ms_spring', 1, .8]], end: [['dr_end', 1.1, .9], ['ms_spring', 1, 1.2], ['ms_tin', .9, .8]] },
  hollow: { shot: [[['dr_snow'], .9, .95, .07, 1], [['ms_tin'], .45, 1.3, .16, .6]], off: [['ms_plop', 1, .8], ['ms_tin', .8, .9]], kill: [['ms_break', 1.1, .8], ['ms_tin', 1, .7]], end: [['dr_end', 1.1, .8], ['ms_collapse', 1, .8], ['ms_tin', 1, .6]] },
  caroltall: { shot: [[['dr_wood'], .7, 1.1, .07, 1], [['ms_tin'], .5, 1.2, .16, .6]], off: [['ms_tin', 1, .9], ['ms_tear', .7, 1.1]], kill: [['dr_kill', 1, .9], ['ms_tin', 1, .7]], end: [['dr_end', 1, 1], ['ms_tin', 1, .6]] },
  carolwireless: { shot: [[['dr_wood'], .7, 1.15, .07, 1], [['ms_spark', 'dr_glass'], .45, 1.2, .2, .5]], off: [['dr_off', .9, 1.1], ['ms_spark', .7, 1]], kill: [['dr_kill', 1, 1.05], ['ms_spark', 1, .8]], end: [['dr_end', 1, 1.1], ['ms_spark', 1, 1]] },
  carollittle: { shot: [[['dr_metal'], .6, 1.3, .07, 1], [['dr_cloth'], .6, 1.1, .14, .6]], off: [['ms_tin', 1, 1.2], ['ms_tear', .7, 1.3]], kill: [['ms_break', .9, 1.2], ['ms_tin', 1, 1.1]], end: [['ms_tin', 1, .9]] },
};
// what it throws off when it falls to pieces: [shape, colours, how many, from which height to which (of its own)], hard = how fast. up: which of its own pieces shoot up, metres a second
export const END = {
  tree: { hard: 1, bits: [['needle', GREEN, 90, .25, 1], ['splinter', BARK, 26, .1, .6], ['snow', WHITE, 14, .3, .9], ['glass', GLASS, 14, .3, .8]] },
  gnome: { hard: 1.1, up: [/^(hat1|tip)$/, 9], bits: [['stone', CLAY, 16, .1, .7], ['snow', [0x8a6a4c, 0x6d5038], 10, .1, .5]] },
  present: { hard: 1.1, up: [/^(bow|loop.)$/, 8], bits: [['cloth', PAPER, 22, .2, 1], ['chip', PAPER, 8, .1, .8]] },
  stocking: { hard: 1.1, up: [/^c[04]$/, 8], bits: [['stuffing', WOOL, 16, .2, 1], ['cloth', RED, 10, .2, .9], ['glass', GLASS, 6, .4, 1]] },
  wreath: { hard: 1.2, up: [/^bow$/, 9], bits: [['needle', GREEN, 26, .1, 1], ['stone', BERRY, 10, .2, 1], ['snow', WHITE, 6, .5, 1]] },
  snake: { hard: 1.2, up: [/^head$/, 8], bits: [['glass', GLASS, 24, 0, 1], ['chip', [0x5f9468, 0x3f6b4a], 8, 0, 1]] },
  puffer: { hard: 1.2, up: [/^(hat.?|pom|beard)$/, 10], bits: [['cloth', RED, 34, .1, 1], ['stuffing', WOOL, 34, .1, 1]] },
  snowman: { hard: 1.3, up: [/^hat$/, 12], bits: [['snow', WHITE, 80, .1, 1], ['stone', ICE, 30, .1, .9], ['stone', COAL, 12, .4, .9]] },
  nutcracker: { hard: 1.2, up: [/^(head|jaw|key)$/, 10], bits: [['splinter', BARK, 46, .1, 1], ['chip', [0xd2503a, 0xf0c25a, 0x46708a], 26, .2, 1], ['glass', BRASS, 18, .3, .8]] },
  hollow: { hard: 1.3, up: [/^(screw|scarf|sock.)$/, 11], bits: [['snow', WHITE, 60, .1, 1], ['splinter', BARK, 24, .1, .7], ['cloth', RED, 16, .3, .9]] },
  caroltall: { hard: 1.1, up: [/^(disc|hat|needle)$/, 10], bits: [['splinter', BARK, 24, .1, 1], ['cloth', [0x7d9464, 0xc9962f], 24, .2, .8], ['glass', BRASS, 16, .4, 1]] },
  carolwireless: { hard: 1.1, up: [/^(aerial|hat)$/, 10], bits: [['splinter', BARK, 24, .1, 1], ['glass', GLASS, 14, .5, 1], ['cloth', [0xc9a068, 0xb8402e], 18, .2, .8]] },
  carollittle: { hard: 1.1, up: [/^(f[0-2]|hat)$/, 9], bits: [['chip', [0xc9d6d0, 0xf0c25a], 16, .1, 1], ['cloth', [0xb8402e, 0xf2eedd], 14, .2, .9]] },
};
export const sounds = { one: { dr_wood: ['bh_wood_1.jxa', 'bh_wood_2.jxa', 'bh_wood_3.jxa', 'bh_wood_4.jxa', 'imp_wood_hit_01.jxa', 'imp_wood_hit_02.jxa', 'imp_wood_hit_03.jxa'], dr_glass: ['imp_glass_hit_01.jxa', 'imp_glass_hit_02.jxa'], dr_metal: [1, 2, 3, 4, 5, 6].map(i => `imp_metal_hit_0${i}.jxa`), dr_clay: ['stone_chip_a.jxa', 'stone_chip_b.jxa', 'impact_chip_a.jxa', 'impact_chip_b.jxa', 'imp_rock_hit_01.jxa'], dr_snow: ['br_snow_1.jxa', 'br_snow_2.jxa', 'br_snow_3.jxa', 'br_snow_4.jxa', 'br_snowwet_1.jxa', 'br_snowwet_2.jxa'], dr_cloth: ['sw_flesh_1.jxa', 'sw_flesh_2.jxa', 'sw_flesh_3.jxa', 'fi_cloth_1', 'fi_cloth_2'], dr_off: ['dr_off_1', 'dr_off_2', 'dr_off_3'], dr_kill: ['dr_kill_1', 'dr_kill_2'], dr_end: ['dr_end_1', 'dr_end_2'] } };
const R = Math.random, rnd = (a, b) => a + R() * (b - a), V = () => new T.Vector3();
export function drama(S, cam) {
  if (S.drama) return S.drama; addSounds('drama', sounds); debris(S, cam); const RP = ripple(), MK = marker(S, cam), out = V(), at2 = V(), began = [], since = new Map(); let now = 0, last = -9, lumped = 0, jolt = 0, phase = 0, mine = false;
  const say = (A, n, v, x) => { while (began.length && now - began[0] > DRAMA.voices[1]) began.shift(); if (began.length >= DRAMA.voices[0]) return; began.push(now); A.say?.(n, v, x * rnd(.93, 1.08)); }, plain = kind => [[MATTER[kind]?.[0] || 'chip', null, 5, 1], [MATTER[kind]?.[1] || 'chip', null, 2, .6]], stand = t => { if (TUNE.k > 0) window.FIGHT?.halt?.(t * Math.min(1.4, .4 + .6 * TUNE.k)); };
  const D = {
    get k() { return TUNE.k; },
    // dull: nothing hurts him just now, so no marker and no lump. Back out of the hole, towards whoever shot, and to the sides: seen past his shoulder
    shot(kind, A, at, dir, size, bits, dull) { const k = TUNE.k; if (!dull) MK.hit(at, false); if (k <= 0) return; out.set(-dir.x, .35, -dir.z); S.pow(at, out, 0, null, .65 + .35 * k); if (now - last < DRAMA.gap) return; last = now; const near = Math.min(1, Math.max(.5, at.distanceTo(cam.position) / DRAMA.lens));
      for (const [m, c, n, often] of CHIPS[kind] || plain(kind)) if (R() < often * Math.min(1, k)) S.shards(at, out, Math.max(1, Math.round(n * (.4 + .6 * k) * rnd(.7, 1.3))), [m], c || bits, DRAMA.power, DRAMA.large * near);
      if (now - lumped > DRAMA.lump[0]) { const fire = now - lumped < 2; lumped = now; if (fire && !dull) { const [m, c] = (CHIPS[kind] || plain(kind))[0]; S.shards(at, out, 2, [m], c || bits, .8, DRAMA.lump[1] * near); const o = HEARD[kind]?.off[0]; if (o) say(A, o[0], o[1] * .6, o[2] * 1.15); } }
      (HEARD[kind]?.shot || []).forEach(([names, v, x, gap, often], i) => { const id = kind + i; if (R() > often || now - (since.get(id) ?? -9) < gap) return; since.set(id, now); say(A, names[R() * names.length | 0], v, x); }); },
    off(kind, A, at, dir) { lumped = now; if (TUNE.k <= 0) return; S.pow(at, dir, 0, null, 1.5); for (const [n, v, x] of HEARD[kind]?.off || []) say(A, n, v, x); },
    // a barrel full of lead, a blast
    heavy(at, k = DRAMA.ring.lead, size = 1) { RP.add(at, k * TUNE.k, 2 + size * .8); },
    kill(kind, A, at, size) { MK.hit(at, true); if (TUNE.k <= 0) return; for (const [n, v, x] of HEARD[kind]?.kill || []) say(A, n, v, x); if (!size) return; RP.add(at, DRAMA.ring.kill[size] * TUNE.k, 2.2 + size * .7); stand(DRAMA.stand[size - 1]); },
    finish(kind, A, foe, size, bits = [], lying = []) { const E = END[kind], k = TUNE.k; if (!E || k <= 0) return; if (E.up) for (const x of bits) if (E.up[0].test(x.n) && !lying.includes(x.n)) x.v.y = Math.max(x.v.y, E.up[1] * rnd(.8, 1.1)); for (const [m, c, n, a, b] of E.bits) for (let i = Math.round(n * (.3 + .7 * k)); i-- > 0;) { const g = R() * 6.283, y = rnd(a, b); at2.set(foe.pos.x + Math.sin(g) * foe.r * (1.3 - y) * R(), foe.pos.y + foe.h * y, foe.pos.z + Math.cos(g) * foe.r * (1.3 - y) * R()); out.set(Math.sin(g), rnd(-.6, .9), Math.cos(g)); S.shards(at2, out, 1, [m], c, E.hard * rnd(.35, 1), 1.2); }
      for (const [n, v, x] of HEARD[kind]?.end || []) A.say?.(n, v, x); if (size) { at2.copy(foe.pos); at2.y += foe.h * .45; S.pow(at2, out.set(0, 1, 0), 2, WHAT[kind] || 'wood', 3); RP.add(at2, DRAMA.ring.end[size] * k, 3 + size); if (size > 1) D.tiny(at2); } else { at2.copy(foe.pos); at2.y += foe.h * .5; S.pow(at2, out.set(0, 1, 0), 0, null, 2.2); } },
    boom(at, k = 1) { RP.add(at, k * TUNE.k, 5); stand(DRAMA.blast); D.tiny(at); },
    tiny(at) { if (TUNE.shake > 0 && at.distanceTo(cam.position) < DRAMA.far) jolt = DRAMA.tiny[1]; },
    step(dt, real, c = cam) { now += real; RP.step(real); MK.step(real); if (jolt > 0) { jolt -= real; phase += real * 60; const a = DRAMA.tiny[0] * TUNE.shake * Math.max(0, jolt / DRAMA.tiny[1]); c.position.y += Math.sin(phase * 1.1) * a; at2.setFromMatrixColumn(c.matrixWorld, 0); c.position.addScaledVector(at2, Math.sin(phase * .83 + 1) * a * .7); } },
    draw: (r, c = cam) => RP.draw(r, c), info: () => ({ ring: RP.on, mark: MK.on, voices: began.length }),
  };
  return S.drama = window.DRAMA = D;
}
if (typeof document !== 'undefined') import('./dramatune.js').catch(() => {});
