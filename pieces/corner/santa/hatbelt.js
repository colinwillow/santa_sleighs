// MANNERS (Colin, Dec 27: "I like the idea that he takes off his hat when he goes inside, maybe he just tucks it in the side of his belt, or maybe he takes it off when he walks up to a lady"). In other people's rooms he takes the hat off with his right hand and tucks it into his belt, at the right hip towards the back; on his way out it goes back on. The first woman he comes close to on each visit gets a nod.
// const BE = hatBelt(S, H, HT)   HT = hatthrow.js; BE.draw() last before the picture, before HT.life.run()      BE.state: on | off (on its way down) | chest | belt | back (on its way up)
// THE CANE IS IN HIS RIGHT HAND nearly always (in the town from the start): then the left hand does all of it, mirrored, and the hat hangs at his left hip. h = 1 right, -1 left, chosen when he reaches for it.
// Nothing waits for it: his legs, his jumps and his left hand go on. A hand that is busy is left alone, then the hat stays where it is until the hand is free. While it is in the belt nothing blows it away (its brain, hatlife.js, has mode `hand`)
import * as T from 'three';
import { limbs } from '../../../assets/home/limbs.js';
import { roomOf } from '../../../assets/see.js';
import { say } from '../../../assets/sound.js';
// rooms: where he does it (the asset's name); not at home, not in his workshop, and in the diner it stays on. in: metres from the door, or wait: that many seconds in there, out: seconds outside. reach, way, let: seconds until his hand is there, until the hat is there, until the hand has let go; tug: once it is on. at: its middle in the belt, metres from his hips: right, up, forward. lean: degrees it stands off him, flat: how flat it is there, small: how much of its size. swing: beat, damp and how much his speed tips it
export const MANNERS = { rooms: /^(club|guns|shop|toyshop)/, in: 1.1, wait: 2.5, out: .25, reach: .2, way: .44, let: .16, tug: .2, at: [.375, .11, -.225], turn: 122, lean: 9, flat: .56, small: .92, swing: { beat: 1.7, damp: 2.6, by: .05, most: 24 },
  // a woman: closer than this, slower than this, within so many degrees of where he looks; nod: seconds, how deep (degrees); chest: how long he holds the hat there; where: right, up, forward of his chest
  lady: { who: /gloria|joy|ivy|noel|holly|mabel|waitress|gunlady|dancer|knit/i, near: 2.1, slow: 3, front: 75, nod: 1.05, deep: 20, chest: .6, at: [.10, -.10, .40], hand: [.13, -.05, .31] } };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), rad = Math.PI / 180, sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export function hatBelt(S, H, HT) {
  const { B, P, M } = H, life = HT.life, O = life.O, K = MANNERS, L = limbs(B), bone = n => B.bones['mixamorig_' + n], head = bone('Head'), hips = bone('Hips'), chest = bone('Spine2'), neck = bone('Neck');
  let h = 1, pend = 0, state = 'on', t = 0, room = null, inAt = V(), away = 0, inT = 0, greeted = false, nod = 9, hand = 0, look = 0, lady = false, tug = 9; const a = V(), b = V(), c = V(), to = V(), from = V(), was = V(), hv = V(), v0 = V(), q = Q(), q2 = Q(), qa = Q(), q0 = Q(), m = new T.Matrix4(), m2 = new T.Matrix4(), one = V(1, 1, 1), sw = { x: 0, z: 0, vx: 0, vz: 0 }, side = V(), fwd = V(), Y = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
  const axes = () => { side.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)).multiplyScalar(h); fwd.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); };
  const point = (bn, [r, u, f], o) => o.setFromMatrixPosition(bn.matrixWorld).addScaledVector(side, r).addScaledVector(Y, u).addScaledVector(fwd, f);
  // whose room is it
  const where = () => { if (window.WALTER?.in) return 'walter'; const r = roomOf(P.pos), id = r && (r.A.item?.id || r.A.root.name || ''); return id && K.rooms.test(id) ? id : null; };
  const idle = () => !S.calm && !S.down && P.grounded && !(P.rollT > 0) && !(P.frollT > 0) && !(P.slideT > 0) && !P.flip && B.root.visible;
  const free1 = q => q > 0 ? !window.ARM?.hands?.r : !window.ARM?.hands?.l && !(S.sack?.hands > 0);
  // which hand: while the hat is on his head whichever is free, the right one first; after that the one that began
  const handFree = () => { if (state === 'on' && tug > K.tug) h = free1(1) || !free1(-1) ? 1 : -1; return free1(h) && still(); }, still = () => idle() && !(H.F?.busy || H.F?.sore) && !(S.sack?.hands > 1) && !H.hand?.() && !M.over?.();
  // its place in his belt: upside down, the brim behind the leather, the tail hangs by itself
  const beltAt = (o, r) => { point(hips, K.at, o); r.setFromAxisAngle(Y, P.yaw + (180 - K.turn * h) * rad); r.multiply(q2.setFromAxisAngle(X, Math.PI + (K.lean * rad + sw.x))).multiply(q2.setFromAxisAngle(Z, sw.z)).multiply(O.up); return o; };
  const put = (p, r, k) => { m.makeRotationFromQuaternion(r); m2.makeTranslation(-O.mid.x, -O.mid.y, -O.mid.z); m.multiply(m2); /* flat against him */ const f = 1 - (1 - K.flat) * k, s = 1 - (1 - K.small) * k; const w = P.yaw - K.turn * h * rad; a.set(Math.sin(w), 0, Math.cos(w)); const e = m.elements; for (let i = 0; i < 4; i++) { const x = e[i * 4], y = e[i * 4 + 1], z = e[i * 4 + 2], d = x * a.x + z * a.z; e[i * 4] = (x - a.x * d) * s + a.x * d * f; e[i * 4 + 1] = y * s; e[i * 4 + 2] = (z - a.z * d) * s + a.z * d * f; } m.setPosition(e[12] + p.x, e[13] + p.y, e[14] + p.z); O.slack = k; O.hat.matrix.copy(m); O.hat.matrixWorldNeedsUpdate = true; };
  const go = s => { state = s; t = 0; };
  // it leaves his head; from now on it is mine
  function takes() { if (!life.take()) return false; O.bare(true); say(B.root, 'ht_cloth', .6, 1.1); from.copy(O.mid).applyMatrix4(head.matrixWorld); q0.setFromRotationMatrix(head.matrixWorld); return true; }
  function on() { O.slack = 0; life.give(); O.thump(1); say(B.root, 'ht_cloth', .6, .95); go('on'); tug = 0; }
  function women() { for (const w of globalThis.FOLK || []) { const p = w.pos || w.p?.pos || w.p, n = w.solid?.n || w.who || ''; if (!p || !K.lady.who.test(n)) continue; const x = p.x - P.pos.x, z = p.z - P.pos.z, l = Math.hypot(x, z); if (l > K.lady.near || Math.abs((p.y || 0) - P.pos.y) > 1.6) continue; if (l > .5 && (x * Math.sin(P.yaw) + z * Math.cos(P.yaw)) / l < Math.cos(K.lady.front * rad)) continue; return true; } return false; }
  function thinks(dt) { if ((look -= dt) < 0) { look = .12; const r = where(); if (r && r !== room) { room = r; inAt.copy(P.pos); inT = 0; greeted = false; } if (!r) away += .12; else away = 0; if (room && away > K.out) room = null; lady = !!r && !greeted && women(); }
    inT += dt; const v = Math.hypot(P.vel.x, P.vel.z), deep = room && (Math.hypot(P.pos.x - inAt.x, P.pos.z - inAt.z) > K.in || inT > K.wait);
    if (lady && !greeted && v < K.lady.slow && idle() && (state === 'on' || state === 'belt')) { greeted = true; lady = false; nod = 0; if (state === 'on' && life.ready && handFree()) { go('chest'); return; } }
    if (state === 'on' && deep && !O.free && life.ready && HT.state === 'head' && handFree()) go('off'); else if (state === 'belt' && !room && handFree()) go('back'); }
  // the clip has posed him: his arm and his bow come on top of it
  const pose = M.pose; M.pose = dt => { pose(dt); if (!life.full || !O.whole) return; if (!(dt > 0)) return; pend += dt; axes(); thinks(dt); t += dt; nod += dt; tug += dt; let want = 0; const free = handFree();
    if (nod < K.lady.nod) { const u = nod / K.lady.nod, k = sm(u / .3) * (1 - sm((u - .55) / .45)) * K.lady.deep * rad; for (const [n, w] of [[neck, .45], [head, .55]]) { n.parent.getWorldQuaternion(q); qa.setFromAxisAngle(b.copy(side).multiplyScalar(-h), k * w); n.quaternion.premultiply(q2.copy(q).invert().multiply(qa).multiply(q)); n.updateMatrixWorld(true); } if (state === 'belt' && free && u < .85) { point(chest, K.lady.hand, to); want = 1; } }
    if (state === 'off' || state === 'chest') { if (life.mode === 'head') { if (!free) go('on'); else { to.copy(O.mid).applyMatrix4(head.matrixWorld).addScaledVector(side, .13).addScaledVector(Y, .05); want = 1; if (t > K.reach) { if (takes()) t = 0; else go('on'); } } } else { want = free && holds() ? 1 : 0; } }
    else if (state === 'back') { if (t < K.reach) { if (!free) { t = 0; } else { beltAt(to, qa).addScaledVector(side, .05).addScaledVector(Y, .08); want = 1; } } else want = free && holds() ? 1 : 0; }
    if (tug < K.tug && free) { to.copy(O.mid).applyMatrix4(head.matrixWorld).addScaledVector(side, .12).addScaledVector(Y, -.03 - .03 * Math.sin(tug / K.tug * Math.PI)); want = 1; }
    hand += (want - hand) * (1 - Math.exp(-(want ? 17 : 11) * dt)); if (hand > .01) L.arm(h > 0 ? 'Right' : 'Left', to, sm(hand)); };
  // where it is on its way; true = his hand is at it
  function holds() { const g = path(c, qa); if (g < 0) return false; to.copy(c).addScaledVector(side, .07).addScaledVector(Y, .06 * (1 - g)); return true; }
  // out: the middle of the hat and how it stands; gives back how far it is towards the belt, -1 = it is let go
  function path(o, r) { const seat = V().copy(O.mid).applyMatrix4(head.matrixWorld), qs = Q().setFromRotationMatrix(head.matrixWorld), be = V(), qe = Q(); beltAt(be, qe); let u;
    if (state === 'back') u = 1 - sm((t - K.reach) / K.way); else if (state === 'chest') { const C = K.lady, h = .26, u0 = sm(t / h), u1 = sm((t - h - C.chest) / K.way); point(chest, C.at, b); const qc = Q().setFromAxisAngle(Y, P.yaw).multiply(q2.setFromAxisAngle(X, 1.15)).multiply(O.up); o.copy(seat).lerp(b, u0).addScaledVector(side, .22 * Math.sin(Math.PI * u0) * (1 - u1)).addScaledVector(fwd, .12 * Math.sin(Math.PI * u0)); r.copy(qs).slerp(qc, u0); if (u1 > 0) { o.lerp(be, u1).addScaledVector(side, .18 * Math.sin(Math.PI * u1)); r.slerp(qe, u1); } return t > h + C.chest + K.way ? -1 : u1; } else u = sm(t / K.way);
    o.copy(seat).lerp(be, u).addScaledVector(side, .26 * Math.sin(Math.PI * u)); r.copy(qs).slerp(qe, u); return state === 'off' && t > K.way ? -1 : u; }
  // last before the picture, when he stands as he will be drawn
  function draw() { const dt = pend; pend = 0; if (state === 'on' || life.mode !== 'hand') { if (state !== 'on' && state !== 'off' && state !== 'chest') { state = 'on'; } hv.setFromMatrixPosition(hips.matrixWorld); return; } axes();
    // it swings a little: his hips go, it follows
    if (dt > 1e-4) { a.setFromMatrixPosition(hips.matrixWorld); v0.subVectors(a, hv).divideScalar(dt); hv.copy(a); if (v0.length() > 14) v0.set(0, 0, 0); const S5 = K.swing, w2 = (S5.beat * 6.2832) ** 2, gx = -v0.dot(side) * S5.by + v0.y * S5.by * 2.4, gz = v0.dot(fwd) * S5.by * .7, most = S5.most * rad, h = Math.min(dt, .1) / 6; for (let i = 0; i < 6; i++) { sw.vx += (-w2 * (sw.x - gx) - 2 * S5.damp * sw.vx) * h; sw.vz += (-w2 * (sw.z - gz) - 2 * S5.damp * sw.vz) * h; sw.x = Math.min(most, Math.max(-.12, sw.x + sw.vx * h)); sw.z = Math.min(most, Math.max(-most, sw.z + sw.vz * h)); } }
    if (state === 'belt') { beltAt(c, qa); put(c, qa, 1); return; }
    const g = path(c, qa); if (g < 0) { beltAt(c, qa); put(c, qa, 1); go('belt'); say(B.root, 'ht_cloth', .45, .85); return; } if (state === 'back' && t > K.reach + K.way) { on(); return; } put(c, qa, g); }
  // a frame in which nobody has asked (he drives, a film runs): it stays at his belt; is he out of that house, he has it on
  O.tuck = () => { if (state === 'on' || life.mode !== 'hand') return; if (!where()) { room = null; on(); return; } axes(); beltAt(c, qa); put(c, qa, 1); state = 'belt'; };
  return { draw, get state() { return state; }, get room() { return room; } };
}
