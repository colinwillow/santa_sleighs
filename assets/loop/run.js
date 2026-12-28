// THE LOOP, run (plan.js has the numbers, docs/areas/loop.md what it is for): one goal at a time, told by light, sound and the camera, never by words.
//   night -> choice -> (cannon: night again) -> sleepy, with the present on his arms -> sleep -> carry -> door -> away -> light -> free
//   const LP = await loop(S, H, cam, { G, PL });  LP.before(dt) ahead of his moves;  LP.step(dt)      window.LOOP
import * as T from 'three';
import { day } from '../../pieces/corner/day.js';
import { AT } from '../garage/plan.js';
import { use } from '../use.js';
import { boot } from '../touch/boot.js';
import { act } from '../../pieces/corner/santa/act/act.js';
import { waves } from './waves.js';
import { offer } from './offer.js';
import { house } from './house.js';
import { NIGHT, SECOND, EXTRA, BAG, LIGHT, START, DOOR, SHOT, OFFER, HOUSE } from './plan.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), c01 = x => Math.min(1, Math.max(0, x)), sm = x => { x = c01(x); return x * x * (3 - 2 * x); }, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export async function loop(S, H, cam, { G, PL }) {
  const { P, I } = H, F = H.C, K = G.K, GO = PL.GO, Q = G.Q, free = () => G.mode === 'play' && G.nap <= 0, out = v => v.clone().add(V(AT[0], 0, AT[1]));
  const D = await house(S), W = waves(S, H, GO); let phase = 'start', t = 0, clock = 0, had = new Set(), box = null, gateTo = 0, called = 0, slept = false, rising = false, rise = 0, drop = null, go = null, kicked = false, cam0 = 0, cam1 = 0, seen1 = false, dir = V(), hold = V(), rested = true; const to = p => { phase = p; t = 0; };
  // the night after: more of them, but none at a house that has its light
  const second = () => W.night(SECOND.map(w => ({ ...w, who: w.who.filter(q => !D.lit || Math.hypot(q[1] - HOUSE.x, q[2] - HOUSE.z) > HOUSE.clear) })).filter(w => w.who.length));
  const O = await offer(S, H, { K, free, out }, { took(k, q) { had.add(k); if (k === 'present') { box = q; W.end(); to('sleepy'); } else { to('night'); second(); } } });
  const BT = await boot(H); let knocked = false; const knock = () => { if (knocked) return; knocked = true; D.knock(); window.VOICE?.say?.('hit'); };
  let yawn = null; act(H.M, 'yawn').then(a => { yawn = a; }).catch(() => { });
  // the machine: what a lit lamp gives is this
  const enough = () => { const n = Math.max(0, S.parts.n - S.parts.out); return n >= BAG.full || W.done && n >= BAG.least; }; let bare = 0; S.vatRule.done = () => W.done;
  S.vatRule.prize = () => { const l = ['cannon', 'present'].filter(k => !had.has(k)); if (!l.length || O.on) return false; O.show(l); seen1 = true; rested = false; /* whoever ran in after him: the machine blows, and they are blown to pieces, or they stand in the way of the tray */ for (const w of W.all) for (const h of w.h) if (h.foe.alive && !h.foe.thing && h.info().state !== 'asleep' && Math.hypot(h.foe.pos.x - P.pos.x, h.foe.pos.z - P.pos.z) < 9) h.foe.hit(99, h.foe.pos.clone().setY(h.foe.pos.y + .4), V(h.foe.pos.x - O.rack.x, 0, h.foe.pos.z - O.rack.z).normalize(), { kind: 'crash', force: 6, up: 2, stun: 1 }); if (phase === 'night') to('choice'); return true; };
  use({ at: () => D.at, r: DOOR.r, up: 2, icon: 'gift', lead: .6, edge: () => D.A.parts.door, when: () => phase === 'carry' && !!box && H.TH.held === box.t3 && !H.TH.busy, go: () => { to('door'); kicked = false; } });
  // his thumb: with the present on his arms he only walks; at the door and in the picture of the light the loop walks him
  const steer = (a, k) => { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), x = Math.sin(a) * k, z = Math.cos(a) * k; I.x = x * c - z * s; I.y = x * s + z * c; };
  const read = I.read; I.read = dt => { read(dt); const arms = !!box && !!H.TH?.held; if (arms || go) { I.jump = I.slide = I.sprint = false; I.roll = null; } if (go) steer(go.a, go.k); };
  const AT0 = V(AT[0], 0, AT[1]);
  // ---- the picture of the choice: both things side by side, until he goes. The picture of the light: before him, back past him at the house
  const eye = V(), look = V(), p0 = V(), q0 = new T.Quaternion(), place = F.place; F.place = (p, dt) => { place(p, dt); if (cam1 > 0) { const e = sm(cam1); p0.copy(cam.position); q0.copy(cam.quaternion); eye.set(...OFFER.eye).add(AT0); look.set(...OFFER.look).add(AT0); cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(look); cam.position.lerpVectors(p0, eye, e); cam.quaternion.copy(q0.slerp(cam.quaternion, e)); cam.updateMatrixWorld(); G.see?.(); } if (cam0 <= 0) return; const e = sm(cam0); eye.copy(hold).addScaledVector(dir, SHOT.before); eye.x += dir.z * SHOT.side; eye.z -= dir.x * SHOT.side; eye.y = P.y + SHOT.up; look.copy(hold).setY(P.y + SHOT.look).lerp(D.at, .30); look.y = P.y + SHOT.look + .55; p0.copy(cam.position); q0.copy(cam.quaternion); cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(look); cam.position.lerpVectors(p0, eye, e); cam.quaternion.copy(q0.slerp(cam.quaternion, e)); cam.updateMatrixWorld(); G.see?.(); };
  const at = (s, dt) => t >= s && t - dt < s;
  // ---- where he begins: dressed, his bag beside him, the gate shut
  Q.gate = 0; { const p = out(V(START.x, .035, START.z)); P.pos.copy(p); P.y = p.y; P.yaw = Math.PI; P.vel.set(0, 0, 0); F.face(0); F.snap(P); }
  const gate = dt => { const g = Q.gate; if (Math.abs(gateTo - g) < 1e-4) return; if (g === 0 || g === 1) { K.say('ga_gate', 1); K.say('ga_rattle', .7, .8); } Q.gate = gateTo > g ? Math.min(gateTo, g + dt / START.gate) : Math.max(gateTo, g - dt / 1.5); if (Q.gate === gateTo) K.say('ga_thud', .9); };
  const LP = { W, O, D, get phase() { return phase; }, get t() { return t; }, get box() { return box; }, had,
    before(dt) { go = null; if (phase === 'door' && !kicked) { const dx = D.foot.x - P.pos.x, dz = D.foot.z - P.pos.z, d = Math.hypot(dx, dz); if (d > .22 && t < 3) go = { a: Math.atan2(dx, dz), k: Math.min(.55, .2 + d * .4) }; else go = { a: 0, k: 0 }; }
      else if (phase === 'door') go = t > 1.5 ? { a: Math.atan2(D.out.x, D.out.z) + .25, k: .55 } : { a: 0, k: 0 }; else if (phase === 'light') go = { a: Math.atan2(dir.x, dir.z), k: t < 2.6 ? .34 : 0 }; },
    step(dt) { t += dt; clock += dt; gate(dt); D.step(dt, P.pos, cam); O.step(dt); const n = Math.max(0, S.parts.n - S.parts.out), outside = P.pos.z < AT[1] - .3 && !S.shut;
      if (phase === 'start' && t > START.wait) { gateTo = 1; if (Q.gate > .95) { to('night'); W.night(NIGHT); } }
      // the snow cannon: the thing itself, its balls and the furrow. The street has to know, or it takes the room for itself
      if (S.heavy) { if (window.ARM?.id === 'snowblower' && !window.ARM.put) S.heavy.loopGun = [P.pos.x, P.pos.z, 1.5, 55000, 8]; else delete S.heavy.loopGun; }
      if (phase === 'night') { W.step(dt, outside); /* the machine is hungry and calls when the bag holds enough */ bare = W.done && n + (S.left?.all || []).filter(e => e.on && !e.big && Math.hypot(e.p.x - P.pos.x, e.p.z - P.pos.z) < 45).length < BAG.least ? bare + dt : 0; if (bare > 14) { bare = 0; W.night(EXTRA); } if (enough() && outside) { called -= dt; if (called <= 0) { called = 9; K.say('vat_toot', 3, .9); K.say('vat_rattle', 1.5, .8); } } else called = 0; }
      // tired, with the present: he yawns, the lamp over the chair is the only bright one
      if (phase === 'sleepy') { if (at(1.6, dt)) yawn?.go(); const near = c01(1 - t / 4) * .5 + .5; Q.hint = [-1.50, 2.3, 5.30, 1.5, 1.25 * near + .15 * Math.sin(clock * 3)]; if (G.mode === 'nap') { Q.hint = null; to('sleep'); slept = false; gateTo = 0; } }
      if (phase === 'sleep') { if (!slept && Q.gate === 0 && t > 1.6) { slept = true; day(LIGHT.dawn); PL.shade(); } if (slept && (G.mode === 'sit' || G.mode === 'play')) { gateTo = 1; to('carry'); } }
      /* it goes on: he sits down once more, and it is night again */ if (phase === 'free' && G.mode === 'nap') { to('dusk'); slept = false; gateTo = 0; }
      if (phase === 'dusk') { if (!slept && Q.gate === 0 && t > 1.6) { slept = true; rising = false; day(0); PL.shade(); } if (slept && (G.mode === 'sit' || G.mode === 'play')) { gateTo = 1; to('night'); second(); } }
      /* nobody looks out of the gate while he chooses */ if (O.on) for (const w of W.all) for (const h of w.h) if (h.info().state === 'asleep') h.A.root.visible = false;
      if (phase === 'door') { if (!kicked) { const a = Math.atan2(D.at.x - P.pos.x, D.at.z - P.pos.z); if (Math.hypot(D.foot.x - P.pos.x, D.foot.z - P.pos.z) < .24 || t > 3) { P.yaw += turnTo(P.yaw, a) * Math.min(1, dt * 12); if (Math.abs(turnTo(P.yaw, a)) < .12) { kicked = true; t = 0; knocked = false; BT.kick({ at: () => V(D.at.x, P.pos.y + .42, D.at.z), out: D.out, strength: .7, style: 'sole', mat: 'wood', hit: knock }); } } }
        else { if (at(.9, dt)) knock(); if (at(1.15, dt)) { const q = H.TH.letgo(); drop = { g: q.g, v: V(D.out.x * -.5, .2, D.out.z * -.5), w: .9 }; box = null; S.calm = false; } if (t > 3.0) to('away'); } }
      // down on the mat it goes, a little askew
      if (drop && !drop.on) { const g = drop.g, y = D.at.y + .01; drop.v.y -= 9.8 * dt; g.position.addScaledVector(drop.v, dt); g.rotation.y += drop.w * dt; if (g.position.y < Math.max(y - .6, S.ground(g.position.x, g.position.z)) + (Math.hypot(g.position.x - D.at.x, g.position.z - D.at.z) < .9 ? .6 : 0)) { g.position.y = Math.max(y - .6, S.ground(g.position.x, g.position.z)) + (Math.hypot(g.position.x - D.at.x, g.position.z - D.at.z) < .9 ? .6 : 0); g.rotation.x = g.rotation.z = 0; drop.on = true; D.say('drop', 1.1, .8); } }
      if (phase === 'away') { const d = Math.hypot(P.pos.x - D.at.x, P.pos.z - D.at.z); if (d > DOOR.far && P.grounded || t > 16 && d > 3.5) { dir.set(P.pos.x - D.at.x, 0, P.pos.z - D.at.z).normalize(); hold.copy(P.pos); to('light'); } }
      if (phase === 'light') { hold.lerp(P.pos, 1 - Math.exp(-5 * dt)); if (at(SHOT.light, dt)) { D.light(); rise = -LIGHT.wait; rising = true; } if (at(SHOT.cheer, dt)) D.cheer(); if (at(SHOT.lamp, dt)) D.lamp(); if (at(SHOT.grumble, dt)) H.life?.grumble?.(); if (t > SHOT.in + SHOT.stay) to('free'); }
      { const push = Math.hypot(I.x, I.y) > .3; if (!push) rested = true; else if (rested && cam1 > .5 || !O.on) seen1 = false; if (O.asking || !O.on) seen1 = false; cam1 = c01(cam1 + (seen1 ? dt / OFFER.see : -dt / OFFER.leave)); }
      cam0 = phase === 'light' ? Math.min(1, cam0 + dt / SHOT.in) : Math.max(0, cam0 - dt / SHOT.out); if (cam0 <= 0 && phase !== 'light') hold.copy(P.pos);
      if (rising) { rise += dt; day(LIGHT.dawn + (1 - LIGHT.dawn) * sm(rise / LIGHT.rise)); if (rise >= LIGHT.rise) { rising = false; PL.shade(); } }
    } };
  return window.LOOP = LP;
}
