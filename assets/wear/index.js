// Things Santa puts on by picking them up: they stay on until he swaps them, and what he had on lies or hangs where the new thing was. Who does it: on.js. Every garment's own axes: hats.js.
import { eared, crown, colander, cone } from './hats.js';
import { glasses } from './face.js';
import { vest } from './vest.js';
import { scarf, lights } from './drag.js';
import { rack } from './rack.js';
import { lit } from '../weapons/lit.js';
import { closet, near } from './on.js';
const it = (id, name, slot, build, o = {}) => ({ id, name, tags: ['wear', slot], build: lit((P, opt = {}) => {
  const G = build(P, opt) || {}; let A = null, first = true;
  return { acts: { shake: { time: .7, move() { } } }, ready(a) { A = a; a.root.userData.small = true; a.wear = { id, slot, hang: G.hang || [], flat: G.flat || {}, live: G.live, dress: G.dress, ...o, at: 'rest' }; G.ready?.(a); },
    step(dt, t, p, s) { if (!A) return; near.add(A); const H = globalThis.CORNER?.H; if (H && first) { closet(H); first = false; } if (A.wear.at !== 'rest') return; const k = s.shake.k, w = Math.sin(k * 26) * (1 - k) * (k > 0 && k < 1 ? 1 : 0); p.it.rotation.z = w * .12; p.it.position.y = o.lift || 0; A.wear.hang.forEach((n, i) => { const q = p[n], f = G.flat?.[n]; q.userData.r0 ||= q.rotation.clone(); if (f && A.root.position.y < (globalThis.CORNER?.S.ground?.(A.root.position.x, A.root.position.z) ?? 0) + .5) return q.rotation.set(...f); q.rotation.z = q.userData.r0.z + w * .3 + .03 * Math.sin(t * 1.6 + i * 2); }); if (s.shake.k === 1 && s.shake.to === 1) s.shake.k = s.shake.to = 0; G.live?.(dt, t, p, 0); } };
}) });
// tip = how he wears it: forward, askew, turned; up = how high over his brow; soft = how far it tips when he runs, stiff = how fast it comes back; sound = when it lands on his head
const SET = { title: 'Things to wear', items: [
  it('eared', 'Knitted hat with ears', 'head', eared, { tip: [-.27, .0, .05], up: .004, lift: .045, soft: .4, stiff: 160, sound: 'we_soft' }),
  it('crown', 'Paper crown', 'head', crown, { tip: [-.3, .1, -.13], up: .016, lift: .02, soft: .5, stiff: 210, sound: 'we_paper' }),
  it('colander', 'Colander', 'head', colander, { tip: [-.24, .2, .06], up: .006, lift: .01, soft: 1.1, stiff: 130, sound: 'we_metal' }),
  it('cone', 'Traffic cone', 'head', cone, { tip: [-.33, .25, .08], up: .016, lift: .022, soft: 1.3, stiff: 90, sound: 'we_cone' }),
  it('glasses', 'Reading glasses on a chain', 'face', glasses, { tip: [.04, 0, 0], up: 0, lift: .058, soft: .3, stiff: 260, sound: 'we_small' }),
  it('scarf', 'Scarf, much too long', 'neck', scarf, { lift: .06, sound: 'we_soft' }),
  it('vest', 'Sweater vest, reindeer', 'body', vest, { sound: 'we_soft' }),
  it('lights', 'String of lights', 'belly', lights, { lift: .01, sound: 'we_small' }),
  { id: 'rack', name: 'Coat stand, put out', tags: ['wear', 'stand'], build: lit(rack) },
] };
SET.sounds = { one: { we_take: ['fi_cloth_1', 'fi_cloth_2'], we_soft: ['fi_cloth_1', 'fi_cloth_2'], we_paper: ['ms_rustle_1', 'ms_rustle_2'], we_metal: ['st_lid_1', 'st_lid_2'], we_small: 'ms_rustle_3', we_cone: ['deb_tok_1', 'deb_tok_2', 'deb_tok_3'] }, loop: {} };
export default SET;
