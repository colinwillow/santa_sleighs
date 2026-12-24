// A weapon in Santa's hands. How he holds each one is a fixed pose, worked out once when he takes it: arms, hands and weapon all hang on his chest, so nothing slides, shakes or is solved again per frame.
// Legs and hips keep playing his clips; the chest takes over only a little of their sway (`calm`), so the muzzle stays on the street.
//   const G = await hold(H, 'weapons/gatling');  every frame after H.step: G.step(dt, t);  G.fire();  G.fire(0) stops the gatling and the blower;  G.reload();  G.drop();
import * as T from 'three';
import { make } from '../kit.js';
// s = size in his hands. at = where the grip is, in metres from between his feet (x to his left, y up, z ahead). rot = pitch, yaw, roll of the weapon. twist = left shoulder forward. right / left = [spot, bar, fingers]: along which way the bar runs (from little finger to thumb) and where the fingers point, in the weapon's axes.
// gone = the moment it has left his hand (G.thrown(matrix) is called, the game flies its own copy), until the end of the move.
// fire / reload = { time, hit, back, keys: [[moment 0..1, what differs from the hold], ...] }: more fixed poses, all worked out at take-up too, he goes from one to the next. hit = the moment the weapon's own action starts, back = when it is taken back (the cane's hook).
// A place for a hand is a spot's name, { g: [x, y, z] } on the weapon or { m: [x, y, z] } on him.
// carry = { hand, part, from, to, c, out }: between those moments the part lies in that hand; c = the point of the part he holds, out = how far it stands off the palm. push = how far he leans into it while it fires.
// elbow = where the elbows are pushed. no left = that arm keeps swinging with his walk
export const HOLD = {
  gatling: { s: .8, at: [-.53, .99, .04], rot: [0, 0, 0], twist: .15, right: ['grip', [0, 1, 0], [0, 0, 1]], left: ['second', [1, 0, 0], [0, 0, 1]], elbowR: [0, -.62, -.32], elbowL: [.39, 1.4, .95] },
  snowblower: { s: .85, at: [-.52, .99, .07], rot: [0, 0, 0], twist: .46, right: ['grip', [0, 1, 0], [0, 0, 1]], left: ['second', [1, 0, 0], [0, 0, 1]], elbowR: [.05, -.92, -.64], elbowL: [.4, 1.4, .73] },
  wreath: { s: .85, at: [-.53, 1.01, .12], rot: [0, 0, 0], twist: .37, right: ['grip', [0, 1, 0], [0, 0, 1]], left: ['second', [1, 0, 0], [0, 0, 1]], elbowR: [-1.02, -1.08, .24], elbowL: [-.08, .57, .45] },
  bauble: { s: .85, at: [-.52, 1.03, .11], rot: [0, 0, 0], twist: .17, right: ['grip', [0, 1, 0], [0, 0, 1]], left: ['second', [1, 0, 0], [0, 0, 1]], elbowR: [.94, -.81, -.9], elbowL: [.27, 1.4, .36] },
  grapple: { s: .85, at: [-.61, .9, .19], rot: [0, 0, 0], twist: .15, right: ['grip', [1, 0, 0], [0, 0, 1]], elbowR: [-.48, -1.4, -.73] },
  hook: { s: 1, at: [-.19, 1.08, .49], rot: [-.3, -.35, 1.11], twist: .1, right: ['second', [0, 1, 0], [.5, 0, .8]], left: ['grip', [0, 1, 0], [-.7, 0, .7]], elbowR: [.06, -.31, .36], elbowL: [-.37, -1.05, 1.09] },
  star: { s: 1.15, first: 'rim', at: [-.64, 1.1, .22], rot: [-.1, 0, 0], twist: .1, right: ['rim', [1, 0, 0], [0, 1, 0]], elbowR: [-.6, -1, -.2] },
};
// the left hand gets something out of the bag at his hip, brings it to the gun, and goes back to its handle
const bag = { left: [{ m: [.47, .86, .2] }, [0, 0, 1], [.1, -1, 0]], elbowL: [1, .1, -.6] }, bring = (g, more) => ({ left: [{ g }, [1, 0, 0], [0, 0, 1]], ...more });
HOLD.gatling.push = .07; HOLD.snowblower.push = .09;
HOLD.gatling.reload = { time: 1.5, hit: 0, carry: { hand: 'Left', part: 'tin', from: .22, to: .6, c: [-.21, .08, .06], out: .08 }, keys: [[.16, bag], [.26, bag], [.46, bring([.42, .34, .04])], [.62, bring([.38, .42, .02])], [.68, bring([.38, .37, .02])]] };
HOLD.wreath.reload = { time: 1.1, hit: .12, keys: [[.2, bag], [.3, bag], [.55, bring([.46, .6, .02])], [.7, bring([.44, .52, .1])]] };
HOLD.bauble.reload = { time: 1.5, hit: 0, carry: { hand: 'Left', part: 'ball', from: .22, to: .5, c: [0, 0, 0], out: .15 }, keys: [[.16, bag], [.26, bag], [.5, bring([.44, .44, .06])], [.62, bring([.42, .41, .02])]] };
// the right hand lets go and pulls the cord
{ const c = (z, twist) => ({ right: [{ g: [-.1, .27, z] }, [1, 0, 0], [0, 0, 1]], elbowR: [-1, -.2, -.6], twist }); HOLD.snowblower.reload = { time: 1.3, hit: 0, keys: [[.08, c(-.37, .46)], [.23, c(-.47, .5)], [.38, c(-.37, .44)], [.55, c(-.62, .62)], [.62, c(-.6, .6)]] }; }
HOLD.grapple.fire = { time: .75, hit: .3, keys: [[.28, { at: [-.5, 1.1, .44], rot: [.12, 0, 0], twist: -.25 }], [.8, { at: [-.5, 1.1, .42], rot: [.06, 0, 0], twist: -.22 }]] };
// a blow: both hands lift it, then the right arm alone brings it over and down beside his belly
const free = { left: [{ m: [.5, 1.04, .42] }, [1, 0, 0], [0, .3, 1]], elbowL: [1, -.6, 0] }, club = (at, rot, twist, more) => ({ ...free, at, rot, twist, right: ['grip', [0, 1, 0], [.3, 0, 1]], elbowR: [-1, -.6, -.2], ...more });
const smash = [[.26, club([-.52, 1.34, .02], [-.7, -.1, .15], .35)], [.42, club([-.52, 1.12, .42], [1.15, 0, .05], -.4)], [.54, club([-.52, .95, .4], [1.5, 0, .05], -.45)], [.7, club([-.52, .97, .4], [1.45, 0, .05], -.42)]];
HOLD.hook.fire = { time: 1, hit: .4, back: .56, keys: smash };
const spear = (z, y, x) => ({ first: 'second', at: [x, y, z], rot: [1.5, 0, 0], right: ['second', [0, 1, 0], [1, 0, 0]], elbowR: [-1, -.4, -.3], left: [{ m: [.5, 1.04, .42] }, [1, 0, 0], [0, .3, 1]], elbowL: [1, -.6, 0] });
HOLD.star.fire = { time: .6, hit: .42, keys: [[.25, { at: [-.6, 1.32, -.02], rot: [-.4, 0, 0], twist: -.3 }], [.45, { at: [-.4, 1.2, .5], rot: [.1, 0, 0], twist: -.45 }], [.62, { at: [-.3, 1.0, .48], rot: [.3, 0, 0], twist: -.45 }]] };
HOLD.icicle = { ...HOLD.hook, s: .95, rot: [-.3, -.35, .95], fire: { time: .9, hit: .36, keys: [[.3, { ...spear(-.12, 1.42, -.56), twist: -.0 }], [.46, { ...spear(.34, 1.34, -.46), twist: -.5 }], [.62, { ...spear(.36, 1.2, -.44), rot: [1.7, 0, 0], twist: -.55 }]] } };
HOLD.bell = { ...HOLD.hook, s: .85, rot: [-.35, -.35, .9], fire: { time: .95, hit: .3, keys: smash  } };
HOLD.milk = HOLD.milk_sour = { s: .72, at: [-.53, .98, .22], rot: [-.15, 0, .1], twist: .1, right: ['grip', [0, 1, 0], [.4, 0, 1]], elbowR: [-.5, -1, -.1], fire: { ...HOLD.star.fire, gone: .46, keys: HOLD.star.fire.keys.map(([u, k]) => [u, { ...k, at: [k.at[0] + .05, k.at[1] - .05, k.at[2]] }]) } };
// carried before the belly, flat hands on both sides
HOLD.bomb = HOLD.bomb_green = HOLD.jack = { s: .78, first: 'sideR', at: [-.16, .98, .56], rot: [-.12, 0, 0], twist: 0, curl: [.12, .3, .25], right: ['sideR', [0, 1, 0], [0, .15, 1]], left: ['sideL', [0, 1, 0], [0, .15, 1]], elbowR: [-1, -.7, 0], elbowL: [1, -.7, 0] };
HOLD.shield = { s: .85, at: [-.02, .98, .5], rot: [0, .25, 0], twist: -.35, left: ['grip', [0, 1, 0], [-1, 0, .1]], elbowL: [1, -.3, .3], fire: { time: .55, hit: .18, keys: [[.2, { at: [-.04, .98, .45], twist: -.55 }], [.42, { at: [.0, 1.0, .6], twist: .2 }], [.6, { at: [.0, 1.0, .59], twist: .15 }]] } };
// the last cookie: the lid opens, his free hand takes it out and up to his beard
{ const m = (x, y, z) => ({ right: [{ m: [x, y, z] }, [0, 1, 0], [.5, .2, .8]], elbowR: [-1, -.7, 0], twist: -.1 }), g = (x, y, z) => ({ ...m(0, 0, 0), right: [{ g: [x, y, z] }, [0, 1, 0], [.9, 0, .3]], at: [-.12, .98, .46], twist: -.5 }); HOLD.shield.eat = { time: 1.7, hit: .0, carry: { hand: 'Right', part: 'cookie', from: .3, to: .82, c: [0, 0, 0], out: .02 }, keys: [[.2, g(-.34, .62, .16)], [.32, g(-.24, .56, .06)], [.5, m(-.2, 1.2, .5)], [.62, m(-.09, 1.27, .36)], [.8, m(-.1, 1.25, .37)]] }; }
HOLD.hook_green = HOLD.hook;
const V = (...a) => new T.Vector3(...a), REST = { arm: [.16, 0], curl: [.95, 1.15, .7] };
export async function hold(H, what, o = {}) {
  const id = what.split('/').pop(), K = { ...HOLD[id], ...o }, A = await make(what.includes('/') ? what : 'weapons/' + what, null, o.opt || {}), b = n => H.B.bones['mixamorig_' + n], root = H.B.root, chest = b('Spine2'), q = new T.Quaternion(), q2 = new T.Quaternion(), rq = new T.Quaternion(), v = V(), w = V();
  const world = o => { o.updateWorldMatrix(true, false); return o.getWorldQuaternion(new T.Quaternion()); }, pos = o => V().setFromMatrixPosition(o.matrixWorld);
  // his chest as he stands with it, seen from between his feet
  const want = new T.Quaternion(), turned = (lean, twist) => want.setFromEuler(new T.Euler(lean, -twist, 0, 'YXZ')), aim = (k, f = 1) => { rq.copy(H.B.model.getWorldQuaternion(new T.Quaternion())); const p = world(chest); q.copy(rq).multiply(want).slerp(p, k); const s = b('Spine'), sw = world(s); q2.copy(p).invert().premultiply(q); if (f < 1) q2.slerp(new T.Quaternion(), 1 - f); sw.premultiply(q2); s.quaternion.copy(world(s.parent).invert().multiply(sw)); s.updateWorldMatrix(false, true); };
  const free = new Map(); for (const n in H.B.bones) free.set(H.B.bones[n], H.B.bones[n].quaternion.clone());
  const still = () => { for (const [B, q0] of free) B.quaternion.copy(q0); };
  turned(K.lean ?? -.03, K.twist || 0); aim(0); root.updateMatrixWorld(true); const M = H.B.model.matrixWorld.clone(), hip = pos(b('Hips')).applyMatrix4(M.clone().invert()), stand = V(0, .767, -.027);
  // the weapon, put where the table says, with the hips at rest
  const g = new T.Group(); g.add(A.root); chest.add(g); const spot = n => V(...(typeof n === 'string' ? A.spots[n].at : n.g)), W = new T.Matrix4(), put = K => { g.rotation.set(...K.rot, 'YXZ'); g.scale.setScalar(K.s); g.position.set(...K.at).sub(stand).add(hip).sub(spot(K.first || 'grip').multiplyScalar(K.s).applyEuler(g.rotation)); g.updateMatrix(); W.multiplyMatrices(M, g.matrix); g.matrix.copy(chest.matrixWorld.clone().invert().multiply(W)); g.matrix.decompose(g.position, g.quaternion, g.scale); g.updateWorldMatrix(true, true); };
  // one arm: shoulder, elbow, wrist, fist
  let gap = {}, set = null;
  const arm = (side, [name, bar, fing], elbow) => { const s = side === 'Right' ? -1 : 1, S = b(side + 'Shoulder'), U = b(side + 'Arm'), F = b(side + 'ForeArm'), N = b(side + 'Hand'), mq = H.B.model.getWorldQuaternion(new T.Quaternion()), dir = a => V(...a).applyQuaternion(name.m ? mq : world(g)).normalize(), to = name.m ? V(...name.m).sub(stand).add(hip).applyMatrix4(M) : spot(name).applyMatrix4(g.matrixWorld);
    // hand: bar across the palm, thumb end up the bar
    const X = dir(bar).multiplyScalar(s), Y = dir(fing); Y.addScaledVector(X, -Y.dot(X)).normalize(); const Z = V().crossVectors(X, Y), hq = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)), wrist = to.clone().sub(V(0, .082, -.05).applyQuaternion(hq));
    const turn = (o, from, dest) => { const wq = world(o); q.setFromUnitVectors(from.clone().normalize(), dest.clone().normalize()); o.quaternion.copy(world(o.parent).invert().multiply(q.multiply(wq))); o.updateWorldMatrix(false, true); };
    // which way his elbow is made to bend, from how he stands
    const hinge = V().crossVectors(pos(F).sub(pos(U)), pos(N).sub(pos(F))).normalize().applyQuaternion(world(U).invert());
    // the shoulder itself comes along a little when the reach is long
    let P = pos(U); const l1 = F.position.length(), l2 = N.position.length(); for (let i = 0; i < 3; i++) { const d = wrist.distanceTo(P), over = d - (l1 + l2) * .96; if (over <= 0) break; const c = pos(S), r = U.position.length(), n = P.clone().sub(c); turn(S, n, n.clone().add(wrist.clone().sub(P).normalize().multiplyScalar(Math.min(over * 1.3, .07)))); P = pos(U); }
    const D = wrist.clone().sub(P), full = D.length(), d = Math.min(full, (l1 + l2) * .995); D.normalize(); const e = V(...elbow).applyQuaternion(mq); e.addScaledVector(D, -e.dot(D)).normalize(); const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), E = P.clone().addScaledVector(D, a).addScaledVector(e, h);
    turn(U, pos(F).sub(P), E.clone().sub(P));
    { const u = world(U), ax = E.clone().sub(P).normalize(), h0 = hinge.clone().applyQuaternion(u), h1 = V().crossVectors(ax, wrist.clone().sub(E)); for (const x of [h0, h1]) x.addScaledVector(ax, -x.dot(ax)).normalize(); u.premultiply(q.setFromAxisAngle(ax, Math.atan2(V().crossVectors(h0, h1).dot(ax), h0.dot(h1)))); U.quaternion.copy(world(U.parent).invert().multiply(u)); U.updateWorldMatrix(false, true); }
    turn(F, pos(N).sub(pos(F)), P.clone().addScaledVector(D, d).sub(pos(F)));
    // half of the hand's roll is done by the forearm, so the wrist does not wring
    { const f = world(F), ax = V(0, 1, 0).applyQuaternion(f), x0 = V(1, 0, 0).applyQuaternion(world(N)), x1 = X.clone(); for (const x of [x0, x1]) x.addScaledVector(ax, -x.dot(ax)).normalize(); let r = Math.atan2(V().crossVectors(x0, x1).dot(ax), x0.dot(x1)); f.premultiply(q.setFromAxisAngle(ax, r * .55)); F.quaternion.copy(world(F.parent).invert().multiply(f)); F.updateWorldMatrix(false, true); gap[side + 'Roll'] = +r.toFixed(2); }
    N.quaternion.copy(world(F).invert().multiply(hq)); N.updateWorldMatrix(false, true); gap[side] = +(full - d).toFixed(3); gap[side + 'Bend'] = +V(0, 1, 0).applyQuaternion(world(F)).angleTo(V(0, 1, 0).applyQuaternion(hq)).toFixed(2);
    // fist
    for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i < 4; i++) { const B = b(side + 'Hand' + f + i); if (B) B.quaternion.setFromAxisAngle(V(1, 0, 0), -(K.curl || REST.curl)[i - 1]); }
    for (const n in H.B.bones) if (n.startsWith('mixamorig_' + side)  && /Shoulder|Arm|Hand/.test(n)) set.set(H.B.bones[n], H.B.bones[n].quaternion.clone()); };
  // a whole pose: chest, weapon, arms. All of them now, none later
  const pose = o => { const Q = { ...K, ...o }; still(); turned(Q.lean ?? -.03, Q.twist || 0); aim(0); root.updateMatrixWorld(true); put(Q); set = new Map(); gap = {}; if (Q.right) arm('Right', Q.right, Q.elbowR || [0, -1, -.15]); if (Q.left) arm('Left', Q.left, Q.elbowL || [.8, -.5, .1]); return { p: g.position.clone(), q: g.quaternion.clone(), lean: Q.lean ?? -.03, twist: Q.twist || 0, set, gap }; };
  const base = pose({}), track = n => K[n]?.keys && { ...K[n], keys: [[0, base], ...K[n].keys.map(([u, o]) => [u, pose(o)]), [1, base]] }, tracks = { fire: track('fire'), reload: track('reload'), eat: track('eat') }; still(); g.position.copy(base.p); g.quaternion.copy(base.q);
  const now = { p: base.p.clone(), q: base.q.clone(), lean: base.lean, twist: base.twist, set: new Map() }; for (const R of [{ keys: [[0, base]] }, ...Object.values(tracks)]) for (const [, x] of R?.keys || []) for (const [B, y] of x.set) if (!now.set.has(B)) now.set.set(B, { q: y.clone(), w: +base.set.has(B) }); let k = 0, on = true, kick = 0, push = 0, run = null, at = 0, hit = 0, away = false;
  const play = name => { const R = tracks[name]; if (!R) { A.act(name, 1); return; } run = { ...R, name }; at = hit = 0; away = false; };
  const mix = dt => { let a = base, c = base, u = 0; if (run) { at += dt / run.time; if (hit === 0 && at >= (run.hit || 0)) { hit = 1; A.act(run.name, 1); } if (hit === 1 && run.back && at >= run.back) { hit = 2; A.act(run.name, 0); } if (run.gone && at >= run.gone && !away) { away = true; g.updateWorldMatrix(true, false); G.thrown?.(g.matrixWorld); } if (at >= 1) { run = null; away = false; } else { let i = 1; while (run.keys[i][0] < at) i++; a = run.keys[i - 1][1]; c = run.keys[i][1]; u = (at - run.keys[i - 1][0]) / (run.keys[i][0] - run.keys[i - 1][0]); u = u * u * (3 - 2 * u); } }
    now.p.lerpVectors(a.p, c.p, u); now.q.slerpQuaternions(a.q, c.q, u); now.lean = a.lean + (c.lean - a.lean) * u; now.twist = a.twist + (c.twist - a.twist) * u; for (const [B, x] of now.set) { const m = a.set.get(B), n = c.set.get(B); x.w = (m ? 1 - u : 0) + (n ? u : 0); if (m && n) x.q.slerpQuaternions(m, n, u); else if (m || n) x.q.copy(m || n); } g.position.copy(now.p); g.quaternion.copy(now.q); };
  const G = { A, g, K, gap: base.gap, gaps: Object.fromEntries(Object.entries(tracks).filter(e => e[1]).map(([n, R]) => [n, R.keys.slice(1, -1).map(([u, x]) => [u, x.gap.Right, x.gap.Left])])), get busy() { return !!run; }, fire(v = 1) { if (!v) A.act('fire', 0); else { play('fire'); if (!tracks.fire) kick = 1; } }, reload() { play('reload'); }, eat() { play('eat'); }, on: v => { on = v; }, drop() { chest.remove(g); G.step = () => {}; }, kick(x = 1) { kick = x; },
    // rolling, sliding and somersaults keep their own arms: he hugs it then
    step(dt, t) { const busy = H.P.over && !/land|jump|float/.test(H.P.over); k += ((on ? 1 : 0) - k) * (1 - Math.exp(-14 * dt)); if (dt > 1) k = 1; kick *= Math.exp(-11 * dt); mix(Math.min(dt, .1)); push += ((A.state.fire?.to && K.push || 0) - push) * (1 - Math.exp(-9 * dt)); turned(now.lean + push, now.twist); A.step(dt, t); if (k < .01) { g.visible = false; return; } g.visible = !away;
      if (!busy) { aim(K.calm ?? .12, k); const N = b('Neck'); q.setFromAxisAngle(V(0, 1, 0), now.twist * .85 * k); const nw = world(N); rq.copy(H.B.model.getWorldQuaternion(new T.Quaternion())); q2.copy(rq).multiply(q).multiply(rq.clone().invert()); nw.premultiply(q2); N.quaternion.copy(world(N.parent).invert().multiply(nw)); if (kick > .01) { q.setFromAxisAngle(V(1, 0, 0), -.07 * kick); chest.quaternion.multiply(q); } }
      for (const [B, x] of now.set) if (x.w > 0) B.quaternion.slerp(x.q, k * x.w); root.updateMatrixWorld(true); const c = run?.carry; if (c && at > c.from && at < c.to) { const p = A.parts[c.part], N = b(c.hand + 'Hand'), sc = Math.min(1, .35 + (at - c.from) / .1); p.visible = true; w.set(0, .082, -.04 - c.out).applyQuaternion(world(N)).add(pos(N)); p.parent.worldToLocal(w); p.scale.setScalar(sc); v.set(...c.c).multiplyScalar(sc).applyQuaternion(p.quaternion); p.position.copy(w).sub(v); p.updateMatrixWorld(true); } } };
  return G;
}
