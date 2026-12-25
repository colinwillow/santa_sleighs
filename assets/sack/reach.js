// REACHING IN: Santa bends over an opening, his right arm goes in up to the shoulder, he rummages, throws one or two useless things over his shoulder and pulls out the one, far too long for where it was.
// For the sack (index.js) and for anything else with an opening, a dumpster for instance:
//   const R = await reacher(S, H, { say: (name, volume, speed) => {} });
//   R.go({ at: Vector3, the middle of the opening, stand: Vector3, where he stands, yaw, deep: how far in his fist goes (.5), left: Vector3, what his other hand holds on to, junk: [things], out: thing, done(thing), stopped(thing) })
//   thing = { id, z: how much larger, hold: height at which he has it, tall, turn: [x, y, z] so that it stands up, drink }: made here; done(thing) has thing.A, its model, and R.lets go of it.
//   R.on, R.t, R.deep = 0..1 how far his arm is in, R.hand = where his fist is, R.stir = 0..1 how wildly he rummages: for what moves and rattles round it. R.stop(): the first push of the stick calls it.
import * as T from 'three';
import { make } from '../kit.js';
import { holder } from './hold.js';
import { limbs } from '../home/limbs.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), c01 = x => Math.min(1, Math.max(0, x)), sm = (x, a = 0, b = 1) => { x = c01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// seconds: into it, rummaging, throwing one away, the last search, pulling, showing it, letting it go
export const T_ = { in: .36, feel: .34, toss: .42, last: .36, pull: .52, show: .55, out: .3 };
// one for everybody: the second who asks gets the same
export const reacher = (S, H, o) => S.reach ||= build(S, H, o);
// OVER = how far he bends over it on top of the clip
const GONE = 8, WHOLE = 14, OVER = .24;
async function build(S, H, o = {}) {
  const { B, M, P } = H, A = holder(B), L = limbs(B), say = o.say || (() => {}), clip = await (await fetch(new URL('./bend.json', import.meta.url))).json(), bones = Object.keys(clip.tr).map(n => [B.bones[n], clip.tr[n]]).filter(b => b[0]), hips = B.bones.mixamorig_Hips, head = B.bones.mixamorig_Head, all = Object.values(B.bones), kept = all.map(b => b.quaternion.clone()), hip0 = V();
  const a = V(), b = V(), to = V(), al = V(), fi = V(), po = V(), fist = V(), from = V(), q = new T.Quaternion(), q2 = new T.Quaternion(), m = new T.Matrix4(), X = V(), Y = V(), Z = V(), still = { x: 0, y: 0 }, dn = V(), sh = V().setFromMatrixPosition(A.arms.Right.up.matrixWorld), el = V(), GA = A.arms.Right, far = (x, y) => V().setFromMatrixPosition(x.matrixWorld).distanceTo(V().setFromMatrixPosition(y.matrixWorld)), UP_ = far(GA.up, GA.low), LOW_ = far(GA.low, GA.hand) + .08; let J = null, deepT = 0, look = 0, t = 0, laid = false, w = 0, k = 0, lk = 0, free = false;
  const own = (x, y, z, v) => { const s = Math.sin(P.yaw), c = Math.cos(P.yaw); return v.set(x * c + z * s, y, -x * s + z * c); }, R = { on: false, t: 0, deep: 0, stir: 0, hand: fist, shoulder: sh, tossed: [], pulled: 0 };
  // a thing stands on y = 0 in its own group, its long side up
  async function ready(x) { if (x.g) return x; const A = x.A = await make(x.id); A.step?.(.02, 0); const i = new T.Group(); i.add(A.root); A.root.traverse(n => { n.frustumCulled = false; }); let low = 0; if (x.turn) { const c = new T.Box3().setFromObject(A.root); low = ((c.min.z + c.max.z) / 2 - (A.item?.size?.[2] || 1) / 2) * (x.z || 1); A.root.rotation.set(...x.turn); } A.root.scale.multiplyScalar(x.z || 1); i.updateMatrixWorld(true); const g = new T.Group(); g.add(i); i.position.y = -low - (x.hold ?? .2); g.visible = false; S.scene.add(g); return x.g = g, x; }
  // the way through it: [what, from, to]
  function plan(n) { const L = []; let u = 0; const add = (k, d, i) => { L.push({ k, a: u, b: u += d, i }); }; add('in', T_.in + (J.set || 0)); for (let i = 0; i < n; i++) { add('feel', T_.feel * (i ? .7 : 1)); add('toss', T_.toss, i); } add('last', T_.last); add('pull', T_.pull); add('show', T_.show); add('out', T_.out); return L; }
  R.go = j => { if (R.on || !P.grounded) return false; sh.setFromMatrixPosition(A.arms.Right.up.matrixWorld); J = { deep: .5, set: 0, junk: [], ...j, y0: P.yaw, p0: P.pos.clone() }; J.L = plan(J.junk.length); J.end = J.L.at(-1).b; t = R.t = 0; R.on = true; R.pulled = 0; free = false; J.got = false; J.waiting = [...J.junk, J.out].filter(Boolean).map(ready); return true; };
  R.stop = () => { if (!R.on || J.over) return; J.over = true; for (const x of J.junk) if (x.g && !x.gone) x.g.visible = false; const out = J.out; if (J.got) { finish(); } else { if (out?.g) out.g.visible = false; J.stopped?.(out); } R.on = false; R.stir = 0; };
  function finish() { if (J.told) return; J.told = true; J.done?.(J.out); }
  // the first push ends it, but not the push he came with
  const ask = M.ask; M.ask = (I, yaw) => { if (!R.on) return ask(I, yaw); const push = Math.hypot(I.x, I.y) > .3; if (!push) free = true; if ((push && free) || I.jump || I.roll) { R.stop(); return ask(I, yaw); } I.slide = false; ask(still, yaw); };
  function put(x, squeeze = 1, long = 1, up = Y, at = fist) { const g = x.g; if (!g) return; g.visible = true; Y.copy(up).normalize(); own(0, 0, 1, Z); if (Math.abs(Z.dot(Y)) > .95) own(1, 0, 0, Z); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); m.makeBasis(X, Y, Z); g.quaternion.setFromRotationMatrix(m).normalize(); g.position.copy(at); g.scale.set(squeeze, long, squeeze); }
  // what he has thrown: it turns over, bounces twice, lies in the snow, and is gone when it is old and nobody sees it, or when there are too many
  function thrown(dt) { for (let i = R.tossed.length; i--;) { const f = R.tossed[i], g = f.x.g; f.t = (f.t || 0) + dt; if (f.lies) { if (R.tossed.length > GONE || (f.t > WHOLE && g.position.distanceTo(P.pos) > 14)) { g.removeFromParent(); R.tossed.splice(i, 1); } continue; }
      f.v.y -= WHOLE * dt; f.p.addScaledVector(f.v, dt); const r = .1, h = S.ground(f.p.x, f.p.z) + r, hit = S.solids.find(s => { if (f.p.y > s.y1 || f.p.y < s.y0) return false; const x = f.p.x - s.x, z = f.p.z - s.z; if (s.r != null) return Math.hypot(x, z) < s.r + r; const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0); return Math.abs(c * x - n * z) < s.hx + r && Math.abs(n * x + c * z) < s.hz + r; });
      if (hit) { f.p.addScaledVector(f.v, -dt); f.v.x *= -.35; f.v.z *= -.35; if (!f.met) { f.met = true; const m = (S.foes || []).find(e => e.alive && Math.hypot(e.pos.x - f.p.x, e.pos.z - f.p.z) < e.r + .5); m?.hit(.5, f.p.clone(), a.copy(f.v).negate().setY(0).normalize().clone()); say('sk_tok', .6, 1.2); } }
      f.spin ||= V(Math.random() - .3, Math.random() - .5, Math.random() - .5).normalize(); if (f.p.y < h) { f.p.y = h; say('sk_tok', Math.min(.6, -f.v.y * .1), 1.1); if (f.v.y > -2) { f.lies = true; g.position.y = h - r; q.setFromUnitVectors(V(0, 1, 0), a.set(0, 1, 0).applyQuaternion(g.quaternion).y > .5 ? V(0, 1, 0) : V(.98, .2, 0).normalize()); g.quaternion.copy(q); g.children[0].position.y = 0; g.position.set(f.p.x, h - r + (q.w > .99 ? 0 : (f.x.wide || .2) * .4), f.p.z); continue; } f.v.y *= -.38; f.v.x *= .55; f.v.z *= .55; }
      g.quaternion.premultiply(q.setFromAxisAngle(f.spin, 9 * dt)); g.position.copy(f.p); } }
  const pose = M.pose; M.pose = dt => { if (R.tossed.length) thrown(dt); if (laid) { all.forEach((x, i) => x.quaternion.copy(kept[i])); hips.position.copy(hip0); laid = false; } pose(dt); if (!R.on && w < .004 && k < .004) return; all.forEach((x, i) => kept[i].copy(x.quaternion)); hip0.copy(hips.position); laid = true;
    let into = 0, g = 0, reach = 0, left = 0, up = 0, shake = 0; const E = J.out;
    if (R.on) { t += dt; R.t = t; const p0 = J.L.find(x => x.k === 'pull').a; if (E && !E.g && t > p0 && (J.late = (J.late || 0) + dt) < 2.5) t = p0 - .01; const s = J.L.find(x => t < x.b) || J.L.at(-1), u = c01((t - s.a) / (s.b - s.a)), at = J.at, e = sm(t, 0, .8 * (T_.in + J.set)); P.yaw = J.y0 + Math.atan2(Math.sin(J.yaw - J.y0), Math.cos(J.yaw - J.y0)) * e; if (J.stand) { P.pos.x = J.p0.x + (J.stand.x - J.p0.x) * e; P.pos.z = J.p0.z + (J.stand.z - J.p0.z) * e; }
      const low = c01(1.9 - (at.y - P.pos.y)), feel = s.k === 'feel' || s.k === 'last', wob = t * 13; g = low; reach = 1; left = 1; R.stir += ((feel ? 1 : 0) - R.stir) * (1 - Math.exp(-14 * dt));
      // in it: down, and round about
      const inside = v => { dn.subVectors(at, sh).normalize(); el.copy(sh).addScaledVector(dn, UP_); v.copy(el).add(own(Math.sin(wob * .83) * .10 * R.stir, -LOW_, Math.cos(wob * .61) * .10 * R.stir, b)); return v; };
      own(.2, 0, 1, al); inside(to); fi.set(0, -1, 0); po.copy(dn).add(own(0, 0, .3, b));
      if (s.k === 'in') { const U = c01((t - J.set) / T_.in); own(-.3, 1.25, .45, a).add(P.pos); a.lerp(b.copy(at).setY(at.y + .16), sm(U, .1, .6)); to.lerpVectors(a, to.clone(), sm(U, .45, 1)); reach = sm(U, 0, .35); g *= sm(u, 0, .9); left = sm(u, .2, .8); if (U > .5 && !J.dived) { J.dived = true; say('sk_cloth', .9, .9); say('sk_bag', .7, 1); } }
      if (feel && !(J.felt === s)) { J.felt = s; say('sk_rattle', .7, 1.05); H.life?.grumble?.(); }
      // he does not look at what his hand does: his head goes from side to side, and he grumbles
      if (feel) { shake = Math.sin((t - s.a) / (s.b - s.a) * 6.28) * .6; up = -.75 * sm(t, s.a, s.a + .12); if (s.k === 'last') { shake = .35; up = -.85; } }
      if (s.k === 'toss') { const x = J.junk[s.i], out = sm(u, 0, .34), over = sm(u, .28, .62), back = sm(u, .66, 1); own(-.30, 1.30, .42, a).add(P.pos); own(-.42, 1.86, -.12, b).add(P.pos); from.copy(to); to.lerp(a, out).lerp(b, over).lerp(from, back); own(.2 - over * .4, over * .9, 1 - over, al); own(0, -1 + 2.2 * over * (1 - back), -.5 * over * (1 - back), fi); g *= 1 - .62 * out * (1 - back); if (x?.g && !x.gone) { if (u > .12) x.show = 1; if (u > .60) { x.gone = true; own(-.5 + Math.random() * .8, 3.6, -3.1, a); R.tossed.push({ x, p: x.g.position.clone(), v: a.clone() }); say('sk_cloth', .6, 1.3); } } J.carry = x?.gone ? null : x; } else J.carry = null;
      // out it comes: his fist climbs, the thing is thin where it passes the opening, and springs to its size when it is free
      if (s.k === 'pull' || s.k === 'show' || s.k === 'out') { const h = s.k === 'pull' ? u * u * (3 - 2 * u) : 1, top = Math.min(2.02, Math.max(1.35, (E?.hold ?? .3) + .12)); own(-.22, top, .47, a).add(P.pos); inside(b); b.lerp(at, h); to.copy(b).lerp(a, h * h); al.set(0, 1, 0).add(own(0, 0, .12, b)); own(-.2, .15, 1, fi); fi.lerp(b.set(0, -1, 0), 1 - sm(h, .3, .8)); own(-1, -.5, -.1, po); g *= 1 - sm(h, .1, .85); left = 1 - sm(h, .6, 1); up = -.42 * sm(h, .3, 1); J.got = J.got || h > .35; R.pulled = h; J.show = s.k === 'pull' ? 0 : s.k === 'show' ? u : 1;
        if (h > .75 && !J.popped) { J.popped = true; J.popT = 0; say('sk_down', .7, 1.4); say('sk_rattle', .8, .9); }
        if (E?.drink && s.k !== 'pull') { const d = sm(J.show, 0, .3); L.mouth(b); own(-.03, -.06, .16, a).add(b); to.lerp(a, d); al.lerp(own(0, .35, -1, b), d); }
        if (s.k === 'out') { finish(); reach = 1 - u; } }
      into = c01((at.y + .12 - to.y) / .5); R.deep = into; if (t >= J.end) { finish(); R.on = false; R.stir = 0; } }
    w += (g - w) * (1 - Math.exp(-(R.on ? 16 : 10) * dt)); k = R.on ? reach : Math.max(0, k - dt * 5); lk = R.on ? left : Math.max(0, lk - dt * 6);
    // the bend
    if (w > .004) { const u = (t * 4) % 18, i = Math.floor(u), f = u - i, j = (i + 1) % 18; a.fromArray(clip.hips, i * 3).lerp(b.fromArray(clip.hips, j * 3), f); hips.position.lerp(a, w); for (const [x, c] of bones) { q.fromArray(c, i * 4).slerp(q2.fromArray(c, j * 4), f); x.quaternion.slerp(q, w); } }
    B.root.position.x = P.pos.x; B.root.position.z = P.pos.z; B.root.rotation.y = P.yaw; B.root.updateMatrixWorld(true); deepT += ((R.on ? into : 0) - deepT) * (1 - Math.exp(-14 * dt)); if (R.on) L.bend(OVER * deepT + (R.pulled > 0 ? -.16 * sm(R.pulled, .4, 1) : .07 * R.stir * Math.sin(t * 9)), P.yaw); GA.low.scale.setScalar(1);
    look += ((R.on ? up : 0) - look) * (1 - Math.exp(-13 * dt)); if (Math.abs(shake) + Math.abs(look) > .01) { head.parent.getWorldQuaternion(q2); q.setFromAxisAngle(a.set(0, 1, 0), shake); q.multiply(new T.Quaternion().setFromAxisAngle(own(1, 0, 0, a), look)); head.quaternion.premultiply(q2.clone().invert().multiply(q).multiply(q2)); head.updateMatrixWorld(true); }
    if (k > .004) { A.reach('Right', to, al, fi, po, k); A.grab('Right', R.on ? (R.stir > .4 ? .45 + .3 * Math.sin(t * 17) : .85) : k); } if (lk > .004 && J?.left) { a.copy(J.left); A.reach('Left', a, own(-.2, .2, 1, al), own(-.5, -1, .3, fi), own(1, .1, -.4, po), lk); A.grab('Left', lk * .8); }
    sh.setFromMatrixPosition(GA.up.matrixWorld); A.fist('Right', fist);
    // what is in there folds up small, so that no hand comes through the cloth
    if (R.on && R.deep > .3) { GA.low.scale.setScalar(1 - .8 * sm(R.deep, .3, .75)); GA.low.updateMatrixWorld(true); } if (!R.on) return; if (J.carry?.show) put(J.carry, 1, 1, own(-.3, 1, .2, X).clone());
    if (E?.g && R.pulled > .02 && !J.told) { if (J.popT !== undefined) J.popT += dt; const p = J.popT, s = p === undefined ? .26 + .2 * R.pulled : 1 - .74 * Math.exp(-9 * p) * Math.cos(p * 24); A.thumb('Right', b); put(E, s, 1 + (1 - s) * .28, E.drink ? b.clone() : a.set(0, 1, 0).add(own(Math.sin(t * 9) * .05, 0, 0, X)).clone()); } };
  return R;
}
