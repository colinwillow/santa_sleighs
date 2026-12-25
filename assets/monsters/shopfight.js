// The fight behind the bolted door. The first time he lets go of the key the works start with a jerk, and with them two of the gnomes on the rail and the present on the bench, though it has only three legs.
// They run off the same key: hold it and they freeze in the middle of a step, let go and they come back to life slowly (THAW). That gives him time for one of them, and only one: it takes both fists to hold it.
// Then the works stop and it is quiet. The belt starts again by itself, faster, brings the other hooks round, and two more drop while the small present on the bench screws its second leg on. By now the key pulls against him: three seconds, then it tears itself out of his fists and needs time to wind back.
// When all six lie there something pushes against the iron doors from the other side, three times, harder each time. The chain holds. That is all.
// fight(S, r, cam, H, q, B, shut): B = the workshop (shop.js), shut(1 | 0) = the door to the front falls shut, opens again. Gives { step(dt), info() }: step gives back the time Santa has
import * as T from 'three';
import { hunt } from './hunt.js';
import { floorAt } from './path.js';
export const FIGHT = { held: .5, thaw: [.35, 1.5], waves: [{ first: .5, second: 1.0, gift: .3 }, { first: .4, second: 1.5, gift: .2 }], screw: 1.9, quiet: [.7, 3.4, 8.2], belt: 2.6, limit: 3, gnome: { shy: 0, hp: 9, v: 2.7 }, present: { hp: 11, v: 2.9 }, most: 105, push: [1.6, 3.6, 5.8], end: 9 };
const V = () => new T.Vector3(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export async function fight(S, r, cam, H, q, B, shut = () => {}) {
  const P = H.P, v = V(), ck = B.clock, yaw = () => B.root.rotation.y, world = (x, y, z) => B.root.localToWorld(V().set(x, y, z)), base = { hold: true, once: true, unlit: true };
  const add = async (id, opt, kind, part) => { const e = { dead: false, on: false, part, down: 0 }, at = world(0, 9, 0); e.h = await hunt(S, r, cam, H, q, { ...base, id, opt, kind, spots: [[at.x, at.z, yaw(), at.y]], fell: () => { e.dead = true; } }); e.h.A.root.visible = false; return e; };
  const gnome = (paint, size, seed) => add('gnome', { paint, size, seed, lite: 1 }, FIGHT.gnome), box = (part, o) => add('present_small', o, FIGHT.present, part);
  const waves = [[await gnome('red', .86, 2), await gnome('bare', .92, 7), await box('gift', { paper: 'red', legs: 3, turns: [-.8, .75, 2.95], size: .92, w: .64, d: .54, h: .19 })], [await gnome('blue', .9, 5), await gnome('red', .84, 9), await box('gift2', { paper: 'green', legs: 2, turns: [-1.57, 1.57], size: .74, w: .6, d: .52, h: .2, seed: 3 })]], all = waves.flat();
  let state = 'wait', t = 0, held = 0, was = false, slow = 1, thaw = 9, w = 0, gate = 0, spent = 0, screw = 0, did = {};
  // a gnome of the rail that hangs where he sees it, but not over his head
  const pick = raw => { let best = null, k = 1e9; for (let i = 0; i < 7; i++) { const g = B.parts['gn' + i]; if (!g || B.off.has('gn' + i) || !B.whole('gb' + i)) continue; g.getWorldPosition(v); const D = Math.hypot(v.x - P.pos.x, v.z - P.pos.z), f = Math.abs(D - 3.2) + (D < 1.6 ? 6 : 0) + ((i % 3 === 2) === raw ? 0 : .8); if (f < k) { k = f; best = i; } } return best; };
  const start = (e, x, y, z, a) => { const R = e.h.A.root; R.position.set(x, y, z); R.rotation.y = a; R.visible = true; e.on = true; e.h.foe.pos.set(x, y, z); };
  const free = e => { e.h.foe.thing = false; e.h.foe.call = true; S.foes.push(e.h.foe); };
  const drop = (e, raw) => { const i = pick(raw); if (i === null) { e.dead = true; return; } const g = B.parts['gn' + i]; g.getWorldPosition(v); B.off.add('gn' + i); g.visible = false; e.y = v.y - 1.12; e.v = 0; start(e, v.x, e.y, v.z, g.rotation.y + yaw()); e.h.foe.pos.y = e.y; e.fall = true; B.say('ms_rope', .7, 1.4); };
  const rise = e => { const g = B.parts[e.part]; if (!B.whole(e.part)) { e.dead = true; return; } g.getWorldPosition(v); B.off.add(e.part); g.visible = false; start(e, v.x, world(0, .09 + .92, 0).y, v.z, yaw() + .35); free(e); };
  const once = (k, f) => { if (!did[k]) { did[k] = true; f(); } };
  // what lies there from the first round goes as soon as he does not look: nobody misses it, and the picture stays light
  const tidy = (e, dt) => { e.down += dt; if (e.down < 3 || w < 1 && state === 'on') return; v.copy(e.h.foe.pos).setY(e.h.foe.pos.y + .2).project(cam); if (v.z < 1 && Math.abs(v.x) < 1.35 && Math.abs(v.y) < 1.35) return; e.on = false; e.h.end(); };
  const step = dt => {
    const hold = !!B.held(); if (B.inside && hold) held += dt; const let_go = was && !hold; was = hold;
    if (state === 'wait') { if (let_go && held > FIGHT.held) { state = 'on'; t = 0; shut(1); } return dt; }
    if (state === 'over') return dt;
    // their time: none while he holds the key, then it comes back little by little
    if (hold) { slow = 0; thaw = 0; } else { thaw += dt; const k = clamp((thaw - FIGHT.thaw[0]) / FIGHT.thaw[1]); slow = k * k * (3 - 2 * k); } const d = dt * slow; t += state === 'on' ? d : dt; let out = dt;
    if (state === 'on') { const W = waves[w], C = FIGHT.waves[w], n = 'w' + w; spent += d;
      if (w && t > C.gift && !did[n + 'g']) { if (!B.whole('gift2')) screw = 1; else { screw = Math.min(1, screw + d / FIGHT.screw); B.screw(screw); if (screw > .42) once('s', () => B.say('ms_ratchet', 1, 1.2)); if (screw > .7) once('s2', () => B.say('ms_ratchet', 1, 1.5)); } }
      if (t > C.gift && (!w || screw >= 1)) once(n + 'g', () => rise(W[2])); if (t > C.first) once(n + 'a', () => drop(W[0], false)); if (t > C.second) once(n + 'b', () => drop(W[1], true));
      // it has all run down before two minutes are over
      if (spent > FIGHT.most) for (const e of W) if (e.on && !e.dead && !e.fall) e.h.foe.hit(99, null, null, true);
      if (did[n + 'g'] && did[n + 'a'] && did[n + 'b'] && W.every(e => e.dead)) { t = 0; state = w ? 'end' : 'quiet'; ck.go = 1; } }
    if (state === 'quiet') { const [a, b, c] = FIGHT.quiet; if (t > a) once('stop', () => { ck.go = 0; B.say('ms_ratchet', .6, .6); }); if (t > b) once('belt', () => { ck.go = FIGHT.belt; ck.limit = FIGHT.limit; B.say('ms_ratchet', 1, .8); B.say('ms_block', .7, .8); }); if (t > c) { state = 'on'; w = 1; t = 0; ck.go = 1.3; } }
    for (const e of all) { if (!e.on) continue; if (e.dead) { tidy(e, dt); if (!e.on) continue; } if (e.fall) { e.v += 9.8 * d; e.y -= e.v * d; const R = e.h.A.root, y = floorAt(S, R.position.x, R.position.z, B.root.position.y + 1.2); if (e.y <= y) { e.y = y; e.fall = false; e.h.foe.pos.y = y; B.say('ms_pot', 1, .8); free(e); } R.position.y = e.y; continue; } const o = e.h.step(d); if (d > 0 && o < d) out = Math.min(out, dt * o / d); }
    if (state === 'end') { ck.go = 1; ck.limit = 0; for (let i = gate; i < 3; i++) if (t > FIGHT.push[i]) { gate = i + 1; B.push(.45 + .275 * i); } if (t > FIGHT.end) { state = 'over'; shut(0); } }
    return out; };
  return { all, waves, step, info: () => ({ state, wave: w + 1, t: +t.toFixed(2), spent: +spent.toFixed(1), slow: +slow.toFixed(2), run: +ck.run.toFixed(1), list: all.map(e => e.dead ? 'x' : !e.on ? '-' : [e.fall ? 'falls' : e.h.info().state, +e.h.info().hp.toFixed(1), e.h.info().pos]) }), get time() { return slow; } };
}
