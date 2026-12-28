// WHAT HAPPENS TO A HOUSE. Red and hit: every light goes out, the windows burst, the door flies open and the owner with it, the porch lifts off, a breath, and then the whole house goes up in its own pieces. They fall, bounce, lie there. Nothing gets smaller, nothing fades (his rule, docs/areas/boomhouse.md).
// Green and hit by mistake: the snow comes off, the chimney goes, everybody is awake. The house stays, and so do they.
import * as T from 'three';
import { BLOW } from './numbers.js';
import { G } from './street.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), SOOT = [.20, .19, .16], ASH = [.36, .35, .31], SNOW = [.88, .86, .76];
export function wreck(S, A, h, i, Z, L, snd, tell) {
  const { bits, win, K, lampAt } = A.got, root = A.root, a = V(), b = V(), q = new T.Quaternion(), inv = root.quaternion.clone().invert(), D = bits.map(o => { const g = A.parts[o.name]; return { ...o, g, p0: g.position.clone(), q0: g.quaternion.clone(), v: V(), w: V(), rate: 0, on: 0, lie: null, half: 0 }; }), P = Object.fromEntries(D.map(d => [d.name, d])), door = A.parts.door, W = { h, A, state: 'whole', t: 0, D, lamp: 1, fire: 0, swing: 0, to: 0, sv: 0 };
  const world = (p, o = V()) => o.copy(p).applyQuaternion(root.quaternion).add(root.position), dir = (p, o = V()) => o.copy(p).applyQuaternion(root.quaternion), local = (p, o = V()) => o.copy(p).sub(root.position).applyQuaternion(inv);
  W.world = world;
  // where it stands this time: i = its number in the street
  W.place = n => { i = n; inv.copy(root.quaternion).invert(); W.at = world(V(0, K.e * .62, 0)); W.top = world(V(K.chim[0], A.got.top, K.chim[1])); W.lampAt = world(lampAt); W.doorAt = world(V(K.door, .4, K.d / 2 + .3)); W.out = dir(V(0, 0, 1)); }; W.place(i);
  // is a point inside the walls or the roof?
  W.meets = (p, r = 0) => { if (W.state === 'gone') return false; local(p, a); if (Math.abs(a.x) > K.w / 2 + .5 + r || Math.abs(a.z) > K.d / 2 + .5 + r) return false; return a.y < K.e + (K.t - K.e) * (1 - Math.min(1, Math.abs(a.x) / (K.w / 2))) + .3 + r; };
  const go = (d, vx, vy, vz, spin) => { d.on = 1; d.v.set(vx, vy, vz); d.w.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); d.rate = spin; };
  const pane = (o, i) => { const g = A.parts[o.p]; if (!g.visible) return; g.visible = false; world(o.at, a); const n = dir(o.n, b); for (let k = 0; k < 9; k++) Z.X.add('shard', { p: a.clone().add(V(rnd(-.5, .5), rnd(-.6, .6), rnd(-.5, .5))), v: V(n.x * rnd(5, 15) + rnd(-3, 3), rnd(0, 7), n.z * rnd(5, 15) + rnd(-3, 3)), life: rnd(.8, 1.4), size: rnd(.10, .24), c: k % 3 ? [.95, .86, .62] : [.70, .90, .88], g: 15, spin: 16 }); Z.X.ball({ p: a, v: V(n.x * 9, 1.5, n.z * 9), life: .8, r: .75, c: ASH, heat: .55, drag: 3, g: -1, fast: 1.8 }); };
  // ---- the bang itself
  function boom() { const c = W.at; W.state = 'gone'; W.boomed = 1; W.sep = BLOW.whole; Z.go('boom', c.x, c.y, c.z, 2, .62); Z.go('big', c.x, c.y, c.z, 2, .7); Z.go('house', c.x, c.y, c.z, 1.6, .8); Z.go('wood', c.x, c.y, c.z, 1.7, .75); L.wave(c.x, c.z, 1); tell.boom(W);
    // the fire everybody in this game burns with (assets/fx/boom.js), in the order of blaze.js; it needs the pieces that fly, so it comes last
    Z.W.add(c, .8, 22);
    for (let k = 0; k < 44; k++) { const w = k / 44 * 6.283; Z.X.ball({ p: a.set(c.x + Math.cos(w) * 6, .5, c.z + Math.sin(w) * 6), v: V(Math.cos(w) * rnd(15, 24), rnd(1, 4), Math.sin(w) * rnd(15, 24)), life: rnd(.9, 1.5), r: rnd(.45, .95), c: SNOW, drag: 1.9, g: 1.5, fast: 1.5, wait: .04 }); }
    Z.X.sent();
    for (const o of win) A.parts[o.p].visible = false; W.lamp = 0; A.parts.warm.visible = false;
    for (const d of D) { const p = d.p0, k = d.k, out = Math.hypot(p.x, p.z) || 1, ox = p.x / out, oz = p.z / out; if (d.on && k !== 'l') continue; const s = Math.sign(p.x) || 1;
      if (k === 'r') { d.half = s; go(d, 0, 0, 0, 0); } else if (k === 'g') { d.half = Math.sign(p.x) || 1; go(d, 0, 0, 0, 0); } else if (k === 'c') go(d, rnd(-2.5, 2.5), rnd(13, 21) + p.y * .35, rnd(-2.5, 2.5), rnd(1, 4)); else if (k === 'w') { const f = rnd(7, 15) * (p.y > K.e * .7 ? 1.15 : 1); go(d, d.n.x * f + ox * 3 + rnd(-2.5, 2.5), rnd(3, 9) + p.y * .9, d.n.z * f + oz * 3 + rnd(-2.5, 2.5), rnd(2.5, 9)); } else go(d, d.n.x * rnd(8, 17) + rnd(-3, 3), rnd(5, 13), d.n.z * rnd(8, 17) + rnd(-3, 3), rnd(4, 12)); }
    // the two halves of the roof, one a little ahead of the other
    W.roof = { 1: { v: rnd(10.5, 13), r: rnd(.7, 1.1), x: rnd(1.4, 3) }, [-1]: { v: rnd(11.5, 14.5), r: rnd(.9, 1.4), x: rnd(1.4, 3.4) } }; Z.B.burst(W, c); }
  // ---- hit. p: where, in the world
  W.hit = (p, from) => { if (W.state !== 'whole') return false; if (h.nice) { mistake(p); return 'oops'; } W.state = 'hit'; W.t = 0; W.p = p.clone(); h.done = 'blown'; for (const o of win) { const g = A.parts[o.p]; if (o.lit) o.dies = rnd(0, .12); } for (const d of D) if (d.k === 'w' && world(d.p0, a).distanceTo(p) < 1.9) { go(d, -d.n.x * 5 + rnd(-2, 2), rnd(2, 6), -d.n.z * 5 + rnd(-2, 2), 7); } return 'hit'; };
  function mistake(p) { h.done = 'oops'; W.state = 'oops'; W.t = 0; for (const d of D) if (d.k === 'c') go(d, rnd(-4, 4), rnd(9, 14), rnd(-4, 4) + 3, rnd(3, 8)); Z.cloud(W.at.x, K.e, W.at.z, 40, 9, 9, { up: 2, high: 3, life: 1.2, ball: 1.7 }); }
  // the parcel went down the chimney: for a moment the house is as warm as a stove
  W.fed = () => { h.done = h.nice ? 'given' : 'spoilt'; W.warm = 1; Z.cloud(W.top.x, W.top.y, W.top.z, 7, .8, 2.4, { up: 3, high: .3, life: .8, ball: 1.1, c: ASH }); };
  W.back = () => { for (const d of D) { d.on = 0; d.lie = null; d.g.position.copy(d.p0); d.g.quaternion.copy(d.q0); } for (const o of win) A.parts[o.p].visible = true; W.state = 'whole'; W.lamp = 1; W.fire = W.t = 0; W.boomed = W.up = W.sep = W.em = 0; W.roof = null; door.rotation.y = 0; for (const d of D) { d.half = 0; d.set = 0; } W.t = 0; A.parts.warm.visible = true; W.to = W.swing = W.sv = 0; h.done = null; W.warm = 0; W.owner = 0; G.uHq.value[i].y = 0; G.uHq.value[i].x = K.t * .62; };
  const cx = V(), fw = V(), low = r => .10 + Math.min(.35, r * .06);
  // where the owner rolls and stands nothing stays: it skids to the side
  const patch = (d, dt) => { const g = d.g, x = g.position.x - K.door, z = g.position.z - K.d / 2, m = 3.0 + d.r; if (!h.who || z < 2.6 - d.r * .4 || z > 9 + d.r || Math.abs(x) > m || g.position.y > 2.5) return; g.position.x += (x < 0 ? -1 : 1) * Math.min(9, 1.5 + (m - Math.abs(x)) * 5) * dt; };
  function fall(d, dt) { patch(d, dt); const g = d.g, y0 = low(d.r); if (d.lie) { if (d.set < 1) { d.set = Math.min(1, d.set + dt * 6); g.quaternion.slerp(d.lie, 1 - Math.exp(-15 * dt)); } return; } d.v.y -= BLOW.grav * dt; g.position.addScaledVector(d.v, dt); g.quaternion.premultiply(q.setFromAxisAngle(d.w, d.rate * dt)); const inside = Math.abs(g.position.x) < K.w / 2 && Math.abs(g.position.z) < K.d / 2, y = y0 + (inside ? .35 : 0);
    if (g.position.y < y) { g.position.y = y; if (d.v.y < -5) { world(g.position, a); if (d.r > .7 && Math.random() < .7) { Z.X.ball({ p: a, v: V(rnd(-2, 2), 2.5, rnd(-2, 2)), life: .9, r: .35 + d.r * .3, c: SNOW, drag: 1.8, g: 2, fast: 1.6 }); if (Math.random() < .35) Z.go(d.k === 'c' ? 'thud' : 'wood', a.x, 0, a.z, .35, rnd(.9, 1.4)); } d.v.y *= -.26; d.v.x *= .52; d.v.z *= .52; d.rate *= .5; } else { // it lies: its flat side down, whichever is nearer
          a.set(0, d.thin ? 1 : 0, d.thin ? 0 : 1).applyQuaternion(g.quaternion); b.set(0, a.y < 0 ? -1 : 1, 0); d.lie = q.setFromUnitVectors(a, b).clone().multiply(g.quaternion); d.set = 0; } } }
  W.step = dt => { W.t += dt; const Q = G.uHq.value[i];
    if (W.state === 'hit') { const t = W.t; for (const o of win) if (A.parts[o.p].visible && t > (o.dies ?? 0) + .03) pane(o); if (t > BLOW.out && !W.owner) { W.owner = 1; W.sv = 26; tell.out(W); Z.go('wood', W.doorAt.x, 1, W.doorAt.z, 1, 1.3); } W.lamp = t < .5 ? (Math.sin(t * 80) > 0 ? .9 : .25) : .15;
      if (t > BLOW.porch && !W.up) { W.up = 1; for (const d of D) if (d.porch && !d.on && d.k !== 'l') go(d, d.n.x * 3 + rnd(-1, 1), rnd(6, 9), d.n.z * 6, rnd(2, 5)); Z.cloud(W.doorAt.x, 1.5, W.doorAt.z, 7, 1.5, 6, { up: 3, c: ASH }); Z.go('house', W.doorAt.x, 1, W.doorAt.z, .8, 1.3); }
      // it swells before it goes: every crack shows
      if (t > .38) { const k = (t - .38) / (BLOW.boom - .38); for (const d of D) if (!d.on) { const s = .16 * k * k + Math.sin(W.t * 90 + d.p0.x * 9) * .012; d.g.position.copy(d.p0).addScaledVector(d.n, s); } if (Math.random() < dt * 40) { const d = D[Math.floor(Math.random() * D.length)]; world(d.p0, a); dir(d.n, b); Z.F.small(a, rnd(.7, 1.3), { dir: b.clone(), sparks: 2 }); Z.X.sent(); } }
      if (t > BLOW.boom) boom(); }
    if (W.boomed && W.sep > 0) { W.sep -= dt; const R = W.roof; for (const s of [1, -1]) { R[s].v -= BLOW.grav * .55 * dt; for (const d of D) if (d.half === s && d.on === 1) { cx.set(s * K.w * .28, K.e + (K.t - K.e) * .5, 0); const g = d.g; g.position.y += R[s].v * dt; g.position.x += s * R[s].x * dt; q.setFromAxisAngle(b.set(0, 0, 1), -s * R[s].r * dt); g.position.x -= cx.x; g.position.y -= cx.y; g.position.applyQuaternion(q); g.position.x += cx.x; g.position.y += cx.y; g.quaternion.premultiply(q); } } if (W.sep <= 0) for (const s of [1, -1]) for (const d of D) if (d.half === s && d.on === 1) { d.half = 0; go(d, s * (R[s].x + rnd(1, 7)) + d.p0.x * .5, R[s].v + rnd(-1, 8), d.p0.z * rnd(.6, 1.7) + rnd(-2, 2), rnd(1.5, 6)); } }
    for (const d of D) if (d.on && !(d.half && W.sep > 0)) fall(d, dt);
    // a piece may cross a corner of the picture, never lie before the two and their device: it is bent out of the lens's way
    if (W.boomed && W.t < 6) { const c = S.cam; c.getWorldDirection(fw); for (const d of D) if (d.on && !d.lie) { world(d.g.position, a).sub(c.position); const l = a.dot(fw); if (l < -1 || l > 13) continue; b.copy(a).addScaledVector(fw, -l); const m = (Math.max(l, 1) * .62 + d.r * 1.3) * (1 - Math.max(0, l - 8) / 5), k = b.length(); if (k >= m) continue; if (k < .3) b.set(0, 1, 0); b.y += .35 * Math.abs(b.y) + .1; b.normalize().multiplyScalar((m - k) * (1 - Math.exp(-14 * dt))); d.g.position.add(b.applyQuaternion(inv)); if (d.g.position.y < 0) d.g.position.y = 0; } }
    // door: thrown open, later it falls shut by itself, though there is no house any more
    if (W.sv || W.swing) { W.sv += (W.t > 5 ? -W.swing * 7 : (2.05 - W.swing) * 60) * dt; W.sv *= Math.exp(-(W.t > 5 ? 1.2 : 5) * dt); W.swing += W.sv * dt; if (W.swing < 0) { if (W.sv < -1) Z.go('thud', W.doorAt.x, 1, W.doorAt.z, .9, 1.2); W.swing = 0; W.sv = 0; } door.rotation.y = -W.swing; } else if (door.rotation.y) door.rotation.y = 0;
    if (W.boomed) { const e = W.t - BLOW.boom; Q.y = Math.min(1, Q.y + dt * 3); Q.x = Math.max(1.2, Q.x - dt * 30); // it burns on, low, with a column of smoke that leans with the wind
      if (e < BLOW.smoke) { W.fire = (W.fire || 0) + dt; Z.B.low(W, K, dt, e); } }
    if (W.warm > 0) W.warm = Math.max(0, W.warm - dt * .5); const lp = G.uLp.value[i]; lp.set(W.lampAt.x + W.out.x * 1.2, W.lampAt.z + W.out.z * 1.2, W.lamp * (h.done === 'given' ? 1 + W.warm * .3 : 1), h.nice ? 1 : 0); };
  return W;
}
