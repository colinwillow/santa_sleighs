// The fight behind the bolted door. The first time he lets go of the key the works start with a jerk, and with them two of the gnomes on the rail and the present on the bench, though it has only three legs.
// They run off the same key: hold it and they freeze in the middle of a step, let go and they come back to life slowly (THAW). That gives him time for one of them, and only one: it takes both fists to hold it.
// When all three lie there something pushes against the iron doors from the other side, three times, harder each time. The chain holds. That is all.
// fight(S, r, cam, H, q, B, shut): B = the workshop (shop.js), shut(1 | 0) = the door to the front falls shut, opens again. Gives { step(dt), info() }: step gives back the time Santa has
import * as T from 'three';
import { hunt } from './hunt.js';
import { floorAt } from './path.js';
export const FIGHT = { held: .5, thaw: [.35, 1.5], first: .5, second: 1.0, gift: .3, gnome: { shy: 0, hp: 9, v: 2.7 }, present: { hp: 11, v: 2.9 }, most: 105, push: [1.6, 3.6, 5.8], end: 9 };
const V = () => new T.Vector3(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export async function fight(S, r, cam, H, q, B, shut = () => {}) {
  const P = H.P, v = V(), yaw = () => B.root.rotation.y, world = (x, y, z) => B.root.localToWorld(V().set(x, y, z)), base = { hold: true, once: true, unlit: true };
  const add = async (id, opt, kind) => { const e = { dead: false, on: false, up: 0 }, at = world(0, 9, 0); e.h = await hunt(S, r, cam, H, q, { ...base, id, opt, kind, spots: [[at.x, at.z, yaw(), at.y]], fell: () => { e.dead = true; } }); e.h.A.root.visible = false; return e; };
  const G = [await add('gnome', { paint: 'red', size: .86, seed: 2 }, FIGHT.gnome), await add('gnome', { paint: 'bare', size: .92, seed: 7 }, FIGHT.gnome)], X = await add('present_small', { paper: 'red', legs: 3, turns: [-.8, .75, 2.95], size: .92, w: .64, d: .54, h: .19 }, FIGHT.present), all = [...G, X];
  let state = 'wait', t = 0, held = 0, was = false, slow = 1, thaw = 9, n = 0, gate = false;
  // a gnome of the rail that hangs where he sees it, but not over his head
  const pick = raw => { let best = null, k = 1e9; for (let i = 0; i < 7; i++) { const g = B.parts['gn' + i]; if (!g || B.off.has('gn' + i) || !B.whole('gb' + i)) continue; g.getWorldPosition(v); const D = Math.hypot(v.x - P.pos.x, v.z - P.pos.z), f = Math.abs(D - 3.2) + (D < 1.6 ? 6 : 0) + ((i % 3 === 2) === raw ? 0 : .8); if (f < k) { k = f; best = i; } } return best; };
  const start = (e, x, y, z, a) => { const R = e.h.A.root; R.position.set(x, y, z); R.rotation.y = a; R.visible = true; e.on = true; e.h.foe.pos.set(x, y, z); };
  const free = e => { e.h.foe.thing = false; e.h.foe.call = true; S.foes.push(e.h.foe); };
  const drop = (e, raw) => { const i = pick(raw); if (i === null) { e.dead = true; return; } const g = B.parts['gn' + i]; g.getWorldPosition(v); B.off.add('gn' + i); g.visible = false; e.y = v.y - 1.12; e.v = 0; start(e, v.x, e.y, v.z, g.rotation.y + yaw()); e.h.foe.pos.y = e.y; e.fall = true; B.say('ms_rope', .7, 1.4); };
  const step = dt => {
    const hold = !!B.held(); if (B.inside && hold) held += dt; const let_go = was && !hold; was = hold;
    if (state === 'wait') { if (let_go && held > FIGHT.held) { state = 'on'; t = 0; shut(1); } return dt; }
    if (state === 'over') return dt;
    // their time: none while he holds the key, then it comes back little by little
    if (hold) { slow = 0; thaw = 0; } else { thaw += dt; const k = clamp((thaw - FIGHT.thaw[0]) / FIGHT.thaw[1]); slow = k * k * (3 - 2 * k); } const d = dt * slow; t += state === 'on' ? d : dt; let out = dt;
    if (state === 'on') {
      if (n === 0 && t > FIGHT.gift) { n = 1; const g = B.parts.gift; if (B.whole('gift')) { g.getWorldPosition(v); B.off.add('gift'); g.visible = false; const y = world(0, .09 + .92, 0).y; start(X, v.x, y, v.z, yaw() + .35); free(X); } else X.dead = true; }
      if (n === 1 && t > FIGHT.first) { n = 2; drop(G[0], false); } if (n === 2 && t > FIGHT.second) { n = 3; drop(G[1], true); }
      // it has all run down before two minutes are over
      if (t > FIGHT.most) for (const e of all) if (e.on && !e.dead && !e.fall) e.h.foe.hit(99, null, null, true);
      if (n === 3 && all.every(e => e.dead)) { state = 'end'; t = 0; gate = 0; } }
    for (const e of all) { if (!e.on) continue; if (e.fall) { e.v += 9.8 * d; e.y -= e.v * d; const R = e.h.A.root, y = floorAt(S, R.position.x, R.position.z, B.root.position.y + 1.2); if (e.y <= y) { e.y = y; e.fall = false; e.h.foe.pos.y = y; B.say('ms_pot', 1, .8); free(e); } R.position.y = e.y; continue; } const o = e.h.step(d); if (d > 0 && o < d) out = Math.min(out, dt * o / d); }
    if (state === 'end') { for (let i = gate; i < 3; i++) if (t > FIGHT.push[i]) { gate = i + 1; B.push(.45 + .275 * i); } if (t > FIGHT.end) { state = 'over'; shut(0); } }
    return out; };
  return { all, step, info: () => ({ state, t: +t.toFixed(2), slow: +slow.toFixed(2), n, list: all.map(e => [e.on, e.dead, e.fall ? 'falls' : e.h.info().state, +e.h.info().hp.toFixed(1), e.h.info().pos]) }), get time() { return slow; } };
}
