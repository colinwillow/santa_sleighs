// What only the snowman that isn't one can do to Santa, and Santa to him. hunt.js walks him, counts his hits and lets his beaters land; this is the rest:
//   the change in silence, the mangle that pulls, the hat that goes through it and comes back flat, milk between the rollers, folding up and hopping, and standing there afterwards as if nothing had been.
import { Vector3, Quaternion, Euler, Matrix4 } from 'three';
import { clamp, smooth } from './rig.js';
import { EAR } from '../sound.js';
import { MOVES, SCREW, button } from './hollow.js';
import { FAR } from '../../pieces/corner/zones.js';
// pull: how far it reaches, how wide (radians to each side), metres a second near and far, how near he is caught. every: seconds between two of them. fold: at these shares of his strength he shuts. hop: how fast he comes, how near it hurts. burst: how far the snow flies. flat: so long the hat stays flat
export const PULL = { far: 6.2, wide: .62, near: 4.3, slow: 1.7, catch: 1.75, every: 5.5, fold: [.68, .36], hop: 3.1, land: 1.75, burst: 2.7, flat: 8 };
// what else he may be wearing goes through after the hat, one thing after the other, so many seconds apart
const REST = ['neck', 'body', 'belly'], NEXT = .55;
// while he is open the houses further off go without outlines and hair-thin lines from here on (metres). late: so long after the end there is one more click
const PLAIN = { from: 6, shell: 3 }, FULL = { from: FAR.from, shell: FAR.shell }, LATE = 9;
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), QUIET = ['ms_ratchet', 'ms_hotel', 'ms_ice', 'ms_rope', 'ms_squeak', 'ms_boot', 'ms_plop'], WHITE = [0xf2eedd, 0xe4e0d0, 0xc9d6d0];
export function extra({ S, H, P, A, b, foe, K, shift, world, bite, tear, hp, z }) {
  const at = V(), d = V(), m = V(), n = V(), lay = new Quaternion(), turn = new Euler(); let rest = 2.5, folds = 0, was = 'asleep', hat = null, flat = null, alive = null, squirt = 0, hush = false, said = 0, late = -1; const queue = [];
  const mouth = (o, x = 0, y = .54, f = .2) => { A.parts.mangle.updateWorldMatrix(true, false); return o.set(x, y, f).applyMatrix4(A.parts.mangle.matrixWorld); }, yaw = () => A.root.rotation.y + b.yaw, say = (...q) => A.say?.(...q);
  const silent = on => { if (hush === on) return; hush = on; EAR.only = on ? new Set(QUIET) : null; };
  const jam = () => { b.setState('jam'); squirt = 0; say('ms_plop', 1, .8); say('ms_ratchet', .8, .5); };
  const caught = () => {
    const U = window.ARM?.HU, had = U && U.harm === 0 && !flat && U.W?.state === 'on' && !S.down; b.setState('chew'); bite(); say('ms_stretch', .8, .9); say('ms_squeak', .9, .6);
    { let n0 = had && U.hat?.g ? 1 : 0; for (const k of REST) if (globalThis.CLOSET?.on[k] && !queue.some(q => q.k === k)) queue.push({ k, t: -NEXT * n0++ - .02 }); }
    // the hat with a life of its own (corner/santa/hatlife.js): he takes it, and gives it back when it is round again
    const L = H.F?.hat?.life; if (U && !flat && !alive && !S.down && L && (L.mode === 'head' || L.mode === 'off' && L.why === 'hit') && had) { L.sit(); if (L.take()) { alive = { L, O: L.O, t: 0, x: 1, v: 0, from: V(), harm: 1 }; L.O.bare(true); alive.from.copy(L.O.mid).applyMatrix4(head().matrixWorld); L.O.hold = lives; } }
    if (had && U.hat?.g) { hat = { U, h: U.hat, t: 0, from: U.hat.g.position.clone(), s: U.hat.g.scale.clone() }; hat.h.down = true; hat.h.yaw = yaw(); }
  };
  // the living hat: the same way, drawn by its own matrix (axes of his head), and then it sits on his head as thin as paper until it springs up again
  const head = () => H.B.bones.mixamorig_Head, M1 = new Matrix4(), M2 = new Matrix4(), Q1 = new Quaternion(), ONE = V(1, 1, 1);
  const lays = (O, p, q, wide, high) => { O.hat.matrix.compose(p, q, m.set(wide, high, wide)).multiply(M1.makeRotationFromQuaternion(O.up)).multiply(M2.makeTranslation(-O.mid.x, -O.mid.y, -O.mid.z)); O.hat.matrixWorldNeedsUpdate = true; };
  function lives(bone) { const a = alive; if (!a) return; const O = a.O, u = a.t; if (foe.alive === false) { alive = null; O.hold = null; O.hat.visible = true; a.L.give(); return; } if (u < 1.35) { if (u < .35) { mouth(m); at.lerpVectors(a.from, m, smooth(0, .35, u)); } else { const f = u < .7 ? .2 - (u - .35) * 1.6 : u < 1.1 ? -.36 + (u - .7) * 2.35 : .58; mouth(at, 0, .54 - Math.max(0, f - .2) * .75, f); } const k = smooth(.3, .6, u); O.hat.visible = u < .62 || u > .82; Q1.setFromAxisAngle(n.set(0, 1, 0), yaw()).multiply(lay.setFromEuler(turn.set(1.45 * smooth(.3, .45, u), 0, 0))); a.out = (a.out || V()).copy(at); lays(O, at, Q1, 1 + .25 * k, 1 - .8 * k); return; }
    O.hat.visible = true; const w = smooth(1.35, 1.8, u); d.copy(O.mid).applyMatrix4(bone.matrixWorld); lay.setFromRotationMatrix(bone.matrixWorld).multiply(Q1.copy(O.up).invert()); const low = (O.sill || .12) * (1 - a.x); d.addScaledVector(n.set(0, 1, 0).applyQuaternion(lay), .1 * (1 - a.x) / .8 + .075 * (1 - a.x) - low * .3); at.lerpVectors(a.out, d, w); at.y += Math.sin(w * Math.PI) * .5; lays(O, at, lay, 1.25 - .25 * a.x, a.x); }
  function living(dt) { const a = alive, sore = window.ARM?.HU?.harm || 0; a.t += dt; /* a second bite: it springs up at once */ if (sore > a.harm && a.t > 1.8) { pop(); return; } a.harm = Math.max(sore, 1); if (a.L.mode !== 'hand') { alive = null; a.O.hold = null; a.O.hat.visible = true; return; } if (a.t < 1.35) { a.x = .2; return; } if (!a.said) { a.said = true; say('ms_plop', .7, 1.4); } const to = a.t < 1.35 + PULL.flat ? .2 : 1; a.v += ((to - a.x) * 260 - a.v * 11) * Math.min(dt, .03); a.x = Math.max(.08, a.x + a.v * Math.min(dt, .03)); if (a.t > 1.35 + PULL.flat + .5) { a.O.hold = null; alive = null; a.L.give(); say('ms_plop', .7, 1.2); } }
  // his hat: in between the rollers, out again as thin as paper, and back on his head like that
  function through(dt) {
    const q = hat, g = q.h.g; q.t += dt; if (q.U.hat !== q.h) { hat = null; if (q.h.back && q.U.W.state === 'on') wear(q.U.W); return; } if (q.h.back) { g.scale.set(q.s.x * 1.25, q.s.y * .13, q.s.z * 1.25); return; }
    const u = q.t; if (u < .35) { mouth(m); g.position.lerpVectors(q.from, m, smooth(0, .35, u)); } else { const f = u < .7 ? .2 - (u - .35) * 1.6 : u < 1.1 ? -.36 + (u - .7) * 2.35 : .58; mouth(m, 0, .54 - Math.max(0, f - .2) * .75, f); g.position.copy(m); }
    const k = smooth(.3, .6, u); g.scale.set(q.s.x * (1 + .25 * k), q.s.y * (1 - .87 * k), q.s.z * (1 + .25 * k)); g.visible = u < .62 || u > .82; if (u > .3) g.quaternion.setFromAxisAngle(n.set(0, 1, 0), yaw()).multiply(lay.setFromEuler(turn.set(1.45 * smooth(.3, .45, u), 0, 0))); if (u > 1.35 && !q.h.wait) { q.h.wait = .02; say('ms_plop', .7, 1.4); }
  }
  // the scarf, the vest, the lights: the same way, and back onto him
  function press(dt) {
    for (const q of [...queue]) { q.t += dt; if (q.t < 0) continue; const c = globalThis.CLOSET; if (!q.on) { q.on = c?.lend(q.k); if (!q.on) { queue.splice(queue.indexOf(q), 1); continue; } q.from = q.on.A.root.position.clone(); say('ms_stretch', .6, 1.1); }
      const g = q.on.A.root, u = q.t; if (u < .35) { mouth(m); g.position.lerpVectors(q.from, m, smooth(0, .35, u)); } else if (u < 1.3) { const f = u < .7 ? .2 - (u - .35) * 1.6 : u < 1.1 ? -.36 + (u - .7) * 2.35 : .58; mouth(m, 0, .54 - Math.max(0, f - .2) * .75, f); g.position.copy(m); q.out = (q.out || V()).copy(m); } else { const w = smooth(1.3, 1.75, u); m.set(P.pos.x, P.pos.y + 1.2, P.pos.z); g.position.lerpVectors(q.out, m, w); g.position.y += Math.sin(w * Math.PI) * .5; }
      const k = smooth(.25, .5, u) * (1 - smooth(1.6, 1.8, u)); g.scale.set(1 + .15 * k, 1 - .88 * k, 1 + .15 * k); g.visible = u < .62 || u > .82; g.quaternion.setFromAxisAngle(n.set(0, 1, 0), yaw()).multiply(lay.setFromEuler(turn.set(1.2 * k, 0, 0))); if (!q.said && u > .8) { q.said = true; say('ms_plop', .7, 1.2); } if (u >= 1.8) { g.scale.setScalar(1); queue.splice(queue.indexOf(q), 1); q.on.back(); say('ms_rustle', .8, 1); } } }
  function wear(W) { const A = globalThis.CLOSET?.on.head; if (A) { flat = { W, A, g: A.root, up: A.root.position.y, y: 0, top: -.118 + skull(W), t: PULL.flat, x: .13, v: 0 }; return; } const g = W.taken || null; W.set(false); if (!g) { W.set(true); return; } W.head.add(g); g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.set(1, 1, 1); g.children[0].geometry.computeBoundingBox(); const y = g.children[0].geometry.boundingBox.min.y; flat = { W, g, y, top: skull(W), t: PULL.flat, x: .13, v: 0 }; }
  function skull(W) { const k = W.bald.children[1].geometry; k.computeBoundingBox(); return k.boundingBox.max.y - .035; }
  const pop = () => { if (alive && alive.t > 1.8) { const a = alive; alive = null; a.O.hold = null; a.O.hat.visible = true; a.L.give(); } if (!flat) return; const f = flat; flat = null; if (f.A) { f.g.scale.setScalar(1); if (globalThis.CLOSET.on.head === f.A) f.g.position.set(0, f.up, 0); return; } f.g.removeFromParent(); f.g.scale.set(1, 1, 1); f.g.position.set(0, 0, 0); f.g.quaternion.identity(); f.W.set(true); };
  function worn(dt) { const f = flat; f.t -= dt; if (f.A ? globalThis.CLOSET.on.head !== f.A : f.W.state === 'on') { if (f.A) { f.g.scale.setScalar(1); flat = null; return; } f.g.removeFromParent(); flat = null; return; } const to = f.t > .5 ? .13 : 1; f.v += ((to - f.x) * 260 - f.v * 11) * Math.min(dt, .03); f.x = Math.max(.08, f.x + f.v * Math.min(dt, .03)); const wide = 1 + .4 * clamp(1 - f.x); f.g.scale.set(wide, f.x, wide); f.g.position.set(0, (f.top - f.y * f.x) * clamp((1 - f.x) / .87) + (f.up || 0) * f.x, 0); if (f.t < .5 && !f.said) { f.said = true; say('ms_plop', .6, 1.6); } if (f.t <= 0) pop(); }
  // a second bite while it is flat: it flies off as the hat it was
  const hurt = S.hurt; if (hurt) S.hurt = (...q) => { pop(); return hurt(...q); };
  const snow = (R, many) => { for (let i = 0; i < many; i++) { const a = i / many * 6.283; at.set(foe.pos.x + Math.sin(a) * R, foe.pos.y + .5, foe.pos.z + Math.cos(a) * R); tear(at, d.set(Math.sin(a), .25, Math.cos(a)), 3, WHITE); } };
  return {
    shut: () => !b.turning, wet() { if (b.closed || b.state === 'fold' || b.state === 'jam') return false; jam(); return true; },
    // shut he is packed snow: everything bounces off him. Something heavy between the turning rollers stops them
    hard(power, point, dir) { if (b.state === 'dead') return true; if (b.state === 'fold' && b.closed) { if (point && power >= .8) { tear(at.copy(point), d.copy(dir || d).negate(), 5, WHITE); say('ms_box', .9, .7); b.S.sq.v += .8; } return true; } if (b.turning && power >= 1.9 && point && b.state === 'attack') { mouth(m); if (Math.hypot(point.x - m.x, point.z - m.z) < 1.3 && Math.abs(point.y - m.y) < .75) { jam(); return true; } } return false; },
    sore() { if (foe.alive && folds < PULL.fold.length && hp() < K.hp * PULL.fold[folds] && b.state !== 'wake') { folds++; hat = hat && null; b.setState('fold'); say('ms_nylon', 1, .8); say('ms_ratchet', 1, 1.6); } },
    mind(dt, D, turn, free) {
      const s = b.state; rest -= dt; if (s === 'jam' || s === 'chew') { A.drive(); return true; }
      if (s === 'fold') { A.drive(); const h = b.hop; if (h && h[1] > .3 && h[1] < .86) { d.subVectors(P.pos, foe.pos).setY(0); const l = d.length(); b.yaw += clamp(turn, -1, 1) * 5 * dt; if (l > .9) { d.divideScalar(l); const v = Math.min(PULL.hop, l * 1.6) * dt / .56; shift(d.x * v, d.z * v, true); world(); } } return true; }
      if (s === 'attack' && b.mode === 'pull') { b.yaw += clamp(turn, -1, 1) * 1.15 * dt; if (b.turning > 4 && !S.down && P.rollT <= 0 && D < PULL.far && Math.abs(turn) < PULL.wide && free) { d.subVectors(foe.pos, P.pos).setY(0).normalize(); const v = PULL.slow + (PULL.near - PULL.slow) * clamp(1 - (D - 1.5) / 4.5); P.pos.x += d.x * v * dt; P.pos.z += d.z * v * dt; if (D < PULL.catch * z() && P.pos.y - foe.pos.y < 1.6) caught(); } return true; }
      if ((s === 'go' || s === 'stand') && rest <= 0 && free && D > 2.4 && D < PULL.far - .7 && Math.abs(turn) < .4 && S.down !== P.pos) { rest = PULL.every; A.drive(); b.mode = 'pull'; b.setState('attack'); say('ms_squeak', 1, .55); return true; }
      if (s !== 'attack') b.mode = 'beat'; return false; },
    step(dt, t) {
      const s = b.state; if (s !== was) { if (s === 'wake') silent(true); was = s; } if (hush && (s !== 'wake' || b.t > SCREW.open[0] - .05)) silent(false);
      if (b.clicked) { b.clicked = false; say('ms_ratchet', .55, .62); } if (s === 'wake') for (const [k, ...q] of [[SCREW.bell, 'ms_hotel', .55, 1], [SCREW.crack, 'ms_ice', 1, .8], [SCREW.open[0], 'ms_nylon', .9, .7], [SCREW.open[0] + .5, 'ms_squeak', .7, .6], [SCREW.fold[0], 'ms_plop', .8, .8], [SCREW.arms[0] + .3, 'ms_clack', .7, .8], [SCREW.time - .1, 'ms_woodstep', 1, .7]]) if (said < k && b.t >= k) say(...q); said = s === 'wake' ? b.t : 0;
      { const o = s !== 'asleep' && !b.done ? PLAIN : FULL; if (FAR.from !== o.from) { FAR.from = o.from; FAR.shell = o.shell; } if (S.tied) S.tied.visible = s === 'asleep' || (s === 'wake' && b.t < SCREW.open[0]); }
      if (b.done && !b.bits && late < LATE) { late = Math.max(0, late) + dt; if (late >= LATE) { b.S.jolt.v += .5; b.shake(.12, 1.4); say('ms_ratchet', .5, .56); } } else if (!b.done) late = -1;
      if (b.stepped) { b.stepped = false; say('ms_woodstep', .8, .8); } if (b.whack) { b.whack = false; say('ms_box', 1, .8); at.copy(foe.pos); at.y += 3.2; tear(at, d.set(Math.sin(yaw()), .2, Math.cos(yaw())), 4, WHITE); } if (b.slam) { b.slam = false; say('ms_boxsnap', 1, .7); } if (b.ring) { b.ring = false; say('ms_hotel', .8, 1); }
      if (b.turning) A.hum?.('ms_roll', .8, 1.1); if (queue.length) press(dt); if (hat) through(dt); if (alive) living(dt); if (flat) worn(dt);
      if (s === 'jam') { squirt -= dt; if (squirt <= 0 && b.t < MOVES.jam - .7) { squirt = .09; const i = Math.random() * 2 | 0, u = A.parts.u0; u.updateWorldMatrix(true, false); at.copy(button(b, i)).applyMatrix4(u.matrixWorld); d.set(Math.sin(yaw()) * 1.2, .5, Math.cos(yaw()) * 1.2); tear(at, d, 2, [0xffffff, 0xf4f1e4]); if (Math.random() < .3) say('ms_plop', .4, 1.7); } }
      if (b.land) { b.land = false; say('ms_boot', 1, .7); snow(1.1, 6); const D = Math.hypot(P.pos.x - foe.pos.x, P.pos.z - foe.pos.z); if (D < PULL.land && P.pos.y - foe.pos.y < 1 && P.rollT <= 0) bite(); }
      if (b.burst && !this.threw) { this.threw = true; say('ms_ice', 1, .7); say('ms_nylon', 1, .8); snow(1.3, 8); const D = Math.hypot(P.pos.x - foe.pos.x, P.pos.z - foe.pos.z); if (D < PULL.burst && P.pos.y - foe.pos.y < .7 && P.rollT <= 0) bite(); } if (!b.burst) this.threw = false;
    } };
}
