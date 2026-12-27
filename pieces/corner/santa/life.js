// Small life of the Santa with the cigar (three.py gave it and his two bottles a bone each): it wobbles when he grumbles, he smokes it in puffs (smoke.js), and while he drinks it slides into the corner of his mouth.
//   life.bottle(): one of the two bottles on his belt is used, gone for BACK seconds. life.drinks = true while something else is at his lips (the swigs in milk/ and sit/ are seen without being told).
import * as T from 'three';
import { smoke } from './smoke.js';
import { pipe } from './pipe.js';
export { smoke };
const TIP = [.117, -.046, .185], GRUMBLE = { every: [3.5, 8], long: 1.1, hz: 5.5, up: .16, side: .10 }, CORNER = { yaw: .75, down: .12, x: .035, z: -.012 }, BACK = 9;
// HOW HE SMOKES (Colin, Dec 27: "actually puffs of various size and length"): he draws, the tip glows, he lets go, then there is a real gap with only a thin thread from the tip.
// draw: seconds he draws; pause: seconds between two; what: how often which (fat = one ball, stream = a long breath, a chain of lumps, few = two or three small ones, ring); long: seconds a stream lasts, k: how big. aside: metres a second it goes off to the side the cigar hangs on while he stands still, so that it does not cover his face and hat (Colin, Dec 26); over: the same while he walks and runs, so that it comes back over his left shoulder and is seen from behind; shooting twice that, out of the aim
const HABIT = { thread: .17, aside: .62, over: .55,
  still: { draw: .55, pause: [.6, 1.5], what: { fat: .36, stream: .38, few: .20, ring: .06 }, long: [1, 2], k: [.8, 1.15] },
  walk: { draw: .35, pause: [.35, .9], what: { fat: .45, stream: .20, few: .35 }, long: [.6, 1.1], k: [.8, 1.1] },
  sprint: { draw: .18, pause: [.15, .45], what: { fat: .45, stream: .45, few: .10 }, long: [.5, .9], k: [.8, 1.05] },
  work: { draw: .12, pause: [.35, .8], what: { fat: .3, few: .7 }, long: [.3, .5], k: [.6, .85] } };
// what the smoke goes round: balls taken once from his own skin, bone by bone (so any body fits), that then follow the bones. part: so many of the points lie inside
const ROUND = { bones: [['Head'], ['hat_01'], ['hat_02'], ['Spine2', 'LeftShoulder', 'RightShoulder'], ['Spine1', 'Spine'], ['Hips'], ['LeftArm'], ['RightArm']], part: .72, gap: .55 };
function balls(B) {
  const m = B.skin, g = m?.geometry, si = g?.attributes.skinIndex, sw = g?.attributes.skinWeight; if (!si || !m.skeleton) return []; const bn = m.skeleton.bones, name = b => b.name.replace(/^mixamorig[_:]?/, ''), v = new T.Vector3(), L = ROUND.bones.map(n => ({ n, b: bn.find(b => name(b) === n[0]), p: [] })), of = bn.map(b => L.find(l => l.b && l.n.includes(name(b))));
  m.updateWorldMatrix(true, false); for (const b of bn) b.updateWorldMatrix(true, false);
  for (let i = 0, step = Math.max(1, g.attributes.position.count / 6000 | 0); i < g.attributes.position.count; i += step) { let k = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, k)) k = j; const l = of[si.getComponent(i, k)]; if (l) { m.getVertexPosition(i, v); l.p.push(v.clone().applyMatrix4(m.matrixWorld)); } }
  return L.filter(l => l.b && l.p.length > 7).map(l => { const lo = new T.Vector3(1e9, 1e9, 1e9), hi = lo.clone().negate(); for (const p of l.p) { lo.min(p); hi.max(p); } const c = lo.add(hi).multiplyScalar(.5), d = l.p.map(p => p.distanceTo(c)).sort((a, b) => a - b); return { b: l.b, at: l.b.worldToLocal(c.clone()), c, r: d[d.length * ROUND.part | 0] }; });
}
export function life(B, M, scene, drink) {
  const cig = B.bones.cigar, bot = [B.bones.bottle_1, B.bones.bottle_2].filter(Boolean); if (!cig) return null;
  const q0 = cig.quaternion.clone(), p0 = cig.position.clone(), head = cig.parent, inHead = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), q = new T.Quaternion(), v = new T.Vector3(), gone = bot.map(() => 0), full = bot.map(b => b.scale.clone()); inHead.copy(q0);
  // on the lift: v: how fast, up = +; slides: how fast the shaft slides past him while the floor itself stands still in the world
  let deck = null; const lift = dt => { const W = window.TOWN2?.LI; if (!W?.phase || !(dt > 0)) { deck = null; return null; } const v = (W.at === 'up' ? 1 : -1) * W.v, y = W.y, by = deck === null ? v : (y - deck) / dt; deck = y; return { v, slides: Math.abs(by) < .01 ? -v : 0 }; };
  // a pipe instead of the cigar: the smoke comes out of its bowl (pipe.js)
  const PI = pipe(B); let glowing = .3;
  const fume = smoke(scene), line = fume.line, tip = new T.Vector3(); let round = null;
  let t = 0, thick = .17, phase = 'gap', left = 1.2, plan = null, few = 0, before = '', stood = 0, next = 2.5, mood = 0, corner = 0, eye = null; const seen = () => { if (!eye) return false; const x = eye.position.x - M.P.pos.x, z = eye.position.z - M.P.pos.z; return Math.sin(M.P.yaw) * x + Math.cos(M.P.yaw) * z > 0; }; const size0 = cig.scale.x, off = new T.Vector3(); const L = { drinks: false, aside: false, line, grumble() { mood = GRUMBLE.long; }, get full() { return gone.filter(x => x <= 0).length; }, get soon() { return gone.length ? 1 - Math.min(...gone) / BACK : 0; }, bottle() { const i = gone.findIndex(x => x <= 0); if (i < 0) return false; gone[i] = BACK; return true; },
    // take(cam): the next one off his belt, always. Both gone: the one that has been gone longest is there again, under his hand. It comes back only when the camera does not see his front
    take(cam) { eye = cam; let i = gone.findIndex(x => x <= 0); if (i < 0) i = gone.indexOf(Math.min(...gone)); gone[i] = BACK; return bot[i]; },
    step(dt) { t += dt; if ((next -= dt) < 0) { mood = GRUMBLE.long; next = GRUMBLE.every[0] + Math.random() * (GRUMBLE.every[1] - GRUMBLE.every[0]); } mood = Math.max(0, mood - dt);
      let sip = L.drinks || L.aside || (drink && drink.at > .2 && drink.at < 4.6); for (const a of M.sits || []) if (a.glass && a.getEffectiveWeight() > .3 && a.at > .05 && a.at < .82) sip = true; corner += ((sip ? 1 : 0) - corner) * (1 - Math.exp(-(sip ? 9 : 5) * dt));
      const k = Math.sin(Math.PI * Math.min(1, mood / GRUMBLE.long)), a = t * GRUMBLE.hz * 2 * Math.PI; e.set(-k * GRUMBLE.up * Math.sin(a) + CORNER.down * corner + .025 * Math.sin(t * 1.7), CORNER.yaw * corner + k * GRUMBLE.side * Math.sin(a * .5 + 1), 0); cig.quaternion.copy(inHead).multiply(q.setFromEuler(e)); cig.position.copy(p0).add(v.set(CORNER.x, 0, CORNER.z).multiplyScalar(corner).applyQuaternion(inHead));
      bot.forEach((b, i) => { gone[i] = Math.max(gone[i] > .3 && seen() ? .3 : 0, gone[i] - dt); const s = gone[i] > .25 ? 1e-4 : 1 - gone[i] / .25; b.scale.copy(full[i]).multiplyScalar(Math.max(1e-4, s * (1 + .5 * Math.sin(Math.PI * s) * (gone[i] > 0 ? 1 : 0)))); }); cig.updateWorldMatrix(true, false);
      if (B.root.visible) { round ??= balls(B); for (const o of round) o.c.copy(o.at).applyMatrix4(o.b.matrixWorld); }
      const seenAll = B.root.visible && B.skin.visible && !B.nosmoke /* somebody on a stage is to be seen past him */ && cig.scale.x > size0 * .05 /* no cigar in his mouth (the garage), no smoke */, v2 = Math.hypot(M.P.vel.x, M.P.vel.z), ride = lift(dt); PI?.step(dt, glowing); (PI?.on ? tip.copy(PI.tip) : tip.fromArray(TIP)).applyMatrix4(cig.matrixWorld);
      habit(dt, v2, sip); fume.step(dt, tip, seenAll, ride && Math.abs(ride.v) > .3 ? 1 : thick, round, off.setFromMatrixColumn(head.matrixWorld, 0).setY(0).normalize().multiplyScalar(window.FIGHT?.aim > .3 ? HABIT.over * 2 : HABIT.over + (HABIT.aside - HABIT.over) * Math.max(0, 1 - v2 / 2.5)), ride); } };
  // gap, he draws, he lets go; never the same twice running. How he does it depends on what he is doing
  const rnd = ([a, b]) => a + Math.random() * (b - a), out = new T.Vector3(), a0 = new T.Vector3(), lips = () => new T.Vector3().setFromMatrixPosition(head.matrixWorld).addScaledVector(out, .23).add(a0.set(0, -.05, 0)); let stream = 0, k = 1;
  function habit(dt, v2, sip) { if (!(dt > 0)) return; stood = v2 < .4 && M.P.grounded !== false ? stood + dt : 0; const F = window.FIGHT, H = HABIT[F?.busy || F?.sore ? 'work' : v2 > 4 ? 'sprint' : v2 > .5 ? 'walk' : 'still']; left -= dt; const glow = phase === 'draw' ? 1 : phase === 'out' ? .55 : .3; glowing += (glow - glowing) * (1 - Math.exp(-(phase === 'draw' ? 11 : 4) * dt)); fume.ember = PI?.on ? null : glowing;
    out.setFromMatrixColumn(head.matrixWorld, 2).setY(0).normalize(); if (sip && phase !== 'out') { phase = 'gap'; left = Math.max(left, .5); }
    if (phase === 'gap' && (left > H.pause[1] || left <= 0)) { if (left > 0) left = rnd(H.pause); else { phase = 'draw'; left = H.draw; } }
    else if (phase === 'draw' && left <= 0) { phase = 'out'; let r = Math.random(), what = ''; const list = Object.entries(H.what).filter(([n]) => n !== before && (n !== 'ring' || stood > 3)), sum = list.reduce((q, [, w]) => q + w, 0); r *= sum; for (const [n, w] of list) { what = n; if ((r -= w) < 0) break; } before = plan = what; k = rnd(H.k); /* a pipe: some of it comes out through his beard */ if (PI?.on) fume.puff('small', { at: lips(), v: a0.copy(out).multiplyScalar(.45), k: .8 }); left = .1; if (what === 'stream') left = stream = rnd(H.long); else if (what === 'few') { few = 2 + (Math.random() < .5 ? 1 : 0); left = 0; } else fume.puff(what, { k, v: out.multiplyScalar(what === 'ring' ? .5 : .28) }); }
    else if (phase === 'out' && left <= 0) { if (plan === 'few' && few-- > 0) { fume.puff('small', { k: k * (.75 + .5 * Math.random()), v: out.multiplyScalar(.35) }); left = .2 + .16 * Math.random(); } else { phase = 'gap'; left = rnd(H.pause); } }
    // grumbling: one through the beard
    if (mood > 0 && !grumbled) { grumbled = true; if (phase === 'gap') fume.puff('small', { at: out.multiplyScalar(.21).add(v.setFromMatrixPosition(head.matrixWorld)).setY(v.y - .02).clone(), k: .7 }); } if (mood <= 0) grumbled = false;
    const want = phase === 'out' && plan === 'stream' ? Math.max(.5, k) : phase === 'draw' ? .05 : HABIT.thread; thick += (want - thick) * (1 - Math.exp(-14 * dt)); }
  let grumbled = false; fume.ember = .3;
  return L;
}
