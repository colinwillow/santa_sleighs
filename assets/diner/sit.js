// Santa sits down with the hand button (assets/use.js), and gets up as soon as a thumb moves. seats(A, [...]) in ready(A). H is what santa() returns.
//   seat: { at: [x, y, z] the floor under the seat, ry: which way he faces, out: [x, z] where he stands up, clip: 'sit_stool' | 'sit_booth', h: seat height, on(A, H) }
//   seat.drink: name of the swig clip; then sitter(H).swig() plays it once, seat.held(A, hand, d) is called every frame while his hand holds the glass (hand = where its foot is, world matrix), seat.drunk(A) when it stands again
//   thing.any: it answers from outside too, not only on his floor
//   thing: { at, reach, only(S)?, icon?, edge(A)?, go(A, H) } anything else he can use (the jukebox)
import * as T from 'three';
import { say } from '../sound.js';
import { limbs } from '../home/limbs.js';
import { use, pieceAt } from '../use.js';
import { sitting } from '../../pieces/corner/santa/sit/sit.js';
const men = new WeakMap(), HOP = .42, UP = .25, HIP = { sit_stool: .82, sit_counter: .82, sit_booth: .57 };
// one sitter per Santa: it stands in front of his own moves while he sits, and is out of the way otherwise
export function sitter(H) {
  if (men.has(H)) return men.get(H); const { M, P, B } = H, { ask, move, pose } = M, clips = {}, from = new T.Vector3(), hand = new T.Matrix4(), v = new T.Vector3(), turn = new T.Quaternion(), ONE = new T.Vector3(1, 1, 1); let s = null, k = 0, yaw0 = 0, lock = 0, off = null;
  // where one drinks from a glass his own milk bottle goes to his belt first: while he climbs on the seat his hand goes to his right hip, and from there on it is empty (H.hand, assets/weapons/milk.js). Getting up he takes it off again
  const L = limbs(B), hip = new T.Vector3(), arms = ['RightArm', 'RightForeArm'].map(n => B.bones['mixamorig_' + n]), was = arms.map(b => b.quaternion.clone()), bell = x => Math.sin(Math.PI * Math.min(1, Math.max(0, x))) ** .8; let bent = false, belt = 0, stowed = false;
  const back = () => { if (bent) { bent = false; arms.forEach((b, i) => b.quaternion.copy(was[i])); } }, toBelt = () => { if (belt <= 0) return; bent = true; arms.forEach((b, i) => was[i].copy(b.quaternion)); const c = Math.cos(P.yaw), n = Math.sin(P.yaw); hip.setFromMatrixPosition(B.bones.mixamorig_Hips.matrixWorld); hip.x += -c * L.WIDE * .62 + n * .06; hip.z += n * L.WIDE * .62 + c * .06; hip.y += .06; L.arm('Right', hip, belt); };
  const h0 = H.hand; H.hand = () => stowed || !!h0?.();
  const S = { get on() { return !!s; }, async sit(q) { const c = clips[q.clip] ||= sitting(M, q.clip).catch(() => sitting(M, 'sit_stool')), a = await c, d = q.drink ? await (clips[q.drink] ||= sitting(M, q.drink).catch(() => null)) : null; if (s) return; if (off) { off.a.setEffectiveWeight(0); off = null; } from.copy(P.pos); yaw0 = P.yaw; k = 0; lock = .25; s = { ...q, a, d, sip: false }; P.vel.set(0, 0, 0); }, up() { if (!s) return; s.d?.setEffectiveWeight(0); /* off the seat in UP seconds, not in one frame */ off = { a: s.a, from: P.pos.clone(), to: s.out.clone(), k: 0, h: k * k * (3 - 2 * k), glass: !!s.d }; P.yaw = s.yaw; P.vel.set(0, 0, 0); const q = s; s = null; q.gone?.(); }, swig() { if (!s?.d || s.sip || k < 1) return false; s.d.go(); return s.sip = true; } };
  M.ask = (I, y) => { if (!s) return ask(I, y); lock -= 1 / 60; if (lock < 0 && (Math.hypot(I.x, I.y) > .35 || I.jump)) S.up(); I.jump = I.slide = false; I.roll = null; };
  M.move = dt => { if (off) { off.k = Math.min(1, off.k + dt / UP); const u = off.k * (2 - off.k); P.pos.lerpVectors(off.from, off.to, u); P.y = P.pos.y; P.vel.set(0, 0, 0); if (off.k === 1) { off.a.setEffectiveWeight(0); off = null; } return; } if (!s) return move(dt); P.vel.set(0, 0, 0); };
  M.pose = dt => { back(); sits(dt); belt = s?.d && k < 1 ? bell(k) : off?.glass ? bell(off.k) : 0; stowed = s?.d ? k > .5 : !!off?.glass && off.k < .5; toBelt(); };
  const sits = dt => { if (off && !s) { off.a.setEffectiveWeight(off.h * (1 - off.k) ** 2 * 8); return pose(dt); } if (!s) return pose(dt); k = Math.min(1, k + dt / HOP); const u = k * k * (3 - 2 * k), d = Math.atan2(Math.sin(s.yaw - yaw0), Math.cos(s.yaw - yaw0)); P.pos.lerpVectors(from, s.pos, u); P.y = P.pos.y; P.yaw = yaw0 + d * u; if (k < 1) { s.a.setEffectiveWeight(u * 8); s.a.time = 0; pose(dt); } else (s.sip ? s.d : s.a).sit(dt); B.root.position.copy(P.pos); B.root.rotation.set(0, P.yaw, 0); B.model.position.set(0, 0, 0); B.model.rotation.set(0, 0, 0); B.root.updateMatrixWorld(true);
    // his hips are held at the height of the seat (HIP), whatever height the clip was baked at
    B.model.position.y = .67 + (HIP[s.clip] - .67) * u + Math.sin(k * Math.PI) * .14 - (B.bones.mixamorig_Hips.matrixWorld.elements[13] - B.root.position.y); B.root.updateMatrixWorld(true); if (k === 1 && s.on) { const f = s.on; s.on = null; f(); say(B.root, s.clip === 'sit_booth' ? 'dn_sofa' : 'dn_squeak'); }
    if (s.sip) { const g = s.d.glass; if (s.d.at >= g.from && s.d.at <= g.to) s.held?.(hand.compose(v.set(...g.at), turn.set(...g.turn), ONE).premultiply(B.bones.mixamorig_RightHand.matrixWorld), s.d); if (s.d.done) { s.sip = false; s.drunk?.(); } } };
  // while he sits he is not drawn as dots through what stands before him: the counter simply hides his legs
  const dots = B.ghost; B.ghost = g => dots.call(B, s ? 0 : g);
  men.set(H, S); return S;
}
export function seats(A, list, things = []) {
  const v = new T.Vector3(), w = p => A.root.localToWorld(new T.Vector3(...p));
  // he sits down there; A.sitAt(H, n) puts him on seat n of the list
  const take = (q, H) => { const ry = A.root.rotation.y; return sitter(H).sit({ clip: q.clip, drink: q.drink, held: (m, d) => q.held?.(A, m, d), drunk: () => q.drunk?.(A), yaw: q.ry + ry, pos: w(q.at), out: w([q.out[0], q.at[1], q.out[1]]), on: () => q.on?.(A, H), gone: () => q.off?.(A, H) }); }; A.sitAt = (H, n) => take(list[n], H);
  // the hand button (assets/use.js) offers the seat before him, and whatever else he can reach. Sitting he reaches further than on his feet, and everything stays offered; a short tap on the button goes to the next one
  const lying = me => list.length && Math.abs(A.root.worldToLocal(v.copy(me)).y - list[0].at[1]) > .35;
  list.forEach((q, i) => use({ of: A, icon: 'sit', at: () => w(q.at), r: Math.hypot(q.at[0] - q.out[0], q.at[2] - q.out[1]) + .55, up: 1.2, edge: () => q.edge?.(A) || (q.clip !== 'sit_booth' && A.parts[`stool${i + 1}_seat`]) || null, when: H => { const S = sitter(H); return !S.on && !lying(H.P.pos) && (!q.only || !!q.only(S)); }, go: H => { take(q, H); } }));
  for (const q of things) use({ of: A, seated: true, lead: q.lead, icon: q.icon || 'hand', at: () => w(q.at), up: 2.6, r: H => sitter(H).on ? q.reach : Math.min(q.reach, 1.7), edge: () => q.edge?.(A) || pieceAt(A, w(q.at)), when: H => { const S = sitter(H); return (S.on || H.P.grounded !== false && !H.P.still) && (q.any || !lying(H.P.pos)) && (!q.only || !!q.only(S)); }, go: H => { q.go(A, H); } });
}
