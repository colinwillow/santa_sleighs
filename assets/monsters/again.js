// A BROKEN TOY STANDS UP AGAIN (Colin, Dec 27: "the toys put themselves back together unless they're in the bag"): out of its heap its parts hop into place from the bottom to the top, one step after the other, each with a clack; the head goes on crooked and is knocked straight. Then it lives, visibly put together wrong, and limps.
// Nothing of the monster itself is changed: every part is only DRAWN elsewhere (the matrices of its bones are changed just before they go to the graphics chip), so hits, blows and its own movements stay what they are.
//   const M = again(A, kind, foe);  M.wrong = true: put together wrong from now on;  M.rise({ at, pieces, clack }) it comes up out of the heap;  M.step(dt) once a frame;  M.on while it is still rising
import * as T from 'three';
// time: seconds until it is whole. hop: seconds each part is in the air, steps: so many clacks, arc: how high it hops (share of its height). crook: how crooked the head goes on, knock: from when to when it is knocked straight
export const RISE = { time: .95, hop: .20, steps: 7, last: .66, arc: .10, crook: .62, knock: [.76, .92] };
// limp: how far it leans over on its bad leg (radians), how far it sinks (share of its height), metres for one step (share of its height)
export const LIMP = { lean: .15, sink: .035, stride: .42 };
// what is wrong with it: p = these parts (with all that hangs on them), at = they sit where this one belongs (none: where they are), off = so far from there and rot = turned so (x to its left, y up, z forward; both in its own size), k = bigger
export const WRONG = {
  gnome: [{ p: ['hat0', 'hat1', 'tip'], at: 'boot0', off: [0, .20, 0], rot: [0, 0, .25] }, { p: ['boot0'], at0: 'skull', off: [0, .34, .04], rot: [0, .5, .15], k: 1.9 }],
  stocking: [{ p: ['eye0'], at: 'n4', off: [0, .34, 0], rot: [0, .6, 0], k: 1.7 }, { p: ['t1'], at: 'n5', off: [0, .2, 0], rot: [3.14, 0, 0], k: 2 }],
  present: [{ p: ['leg2u', 'leg2l', 'leg2f'], at: 'lid', off: [0, .42, 0], rot: [3.0, 0, .35] }, { p: ['key'], at: 'front', off: [0, .1, .12], rot: [1.57, 0, 0], k: 1.3 }],
  tree: [{ p: ['mouth'], rot: [0, 0, 3.14] }, { p: ['b3'], rot: [0, 0, 1.1], off: [.25, -.1, 0] }],
  nutcracker: [{ p: ['arm0'], at: 'leg0', off: [-.05, .05, 0], rot: [0, 0, .1] }, { p: ['leg0', 'boot0'], at0: 'arm0', off: [-.32, .02, 0], rot: [0, 0, -1.35] }, { p: ['jaw'], rot: [0, 0, 3.14], off: [0, -.02, .02] }, { p: ['head'], rot: [0, 0, .22] }],
  snowman: [{ p: ['head'], rot: [0, 0, 2.75] }],
  wreath: [{ p: ['bow'], at: 'eye0', off: [0, 0, .12], rot: [0, 0, .8] }, { p: ['eye0'], at0: 'bow', rot: [0, 0, 0], k: 1.4 }],
  puffer: [{ p: ['mL'], at: 'bL', rot: [0, 0, 0], k: 1.2 }, { p: ['bL'], at0: 'mL', rot: [0, 0, 0], k: 1.3 }, { p: ['head'], rot: [0, 0, .7] }],
  snake: [{ p: ['head'], rot: [0, 0, 3.14] }],
  hollow: [{ p: ['mask'], rot: [0, 0, 2.6] }, { p: ['tongue'], at: 'crank', rot: [0, 0, 1.2] }],
};
// what goes on last, crooked
const HEAD = { gnome: 'head', stocking: 'lipU', present: 'lid', tree: 'b2', nutcracker: 'head', snowman: 'head', wreath: 'U', puffer: 'head', snake: 'head', hollow: 'mask' };
const V = () => new T.Vector3(), Z = new T.Vector3(0, 0, 1), sm = (x, a = 0, b = 1) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function again(A, kind, foe) {
  const sk = A.meshes?.[0]?.skeleton, none = { on: false, wrong: false, step() {}, rise: () => false }; if (!sk) return none;
  const names = sk.bones.map(b => b.name), N = names.length, own = names.map((n, i) => A.parts[n] === sk.bones[i]), under = n => { const o = []; A.parts[n]?.traverse(g => { const i = sk.bones.indexOf(g); if (i >= 0) o.push(i); }); return o; }, sets = (WRONG[kind] || []).map(w => ({ ...w, i: [...new Set(w.p.flatMap(under))] })), crown = under(HEAD[kind]);
  const D = names.map(() => new T.Matrix4()), c = V(), c0 = V(), to = V(), a = V(), b = V(), s = V(), q = new T.Quaternion(), q1 = new T.Quaternion(), yaw = new T.Quaternion(), e = new T.Euler(), m = new T.Matrix4(), m1 = new T.Matrix4(), first = new Map();
  let t = 0, J = null, way = 0, lean = 0, x0 = null, z0 = 0, size = 1; const base = sk.update;
  const mid = (i, o, moved = true) => { o.copy(A.info[names[i]].c).applyMatrix4(sk.bones[i].matrixWorld); return moved ? o.applyMatrix4(D[i]) : o; };
  // turn about a point of the world, end up at another
  const swing = (list, from, dest, turn, k) => { m.makeTranslation(dest.x, dest.y, dest.z).multiply(m1.makeRotationFromQuaternion(turn)).multiply(m1.makeScale(k, k, k)).multiply(m1.makeTranslation(-from.x, -from.y, -from.z)); for (const i of list) D[i].premultiply(m); };
  const turned = r => q.copy(yaw).multiply(q1.setFromEuler(e.set(...r))).multiply(q1.copy(yaw).invert());
  function pose() {
    for (const d of D) d.identity(); A.root.matrixWorld.decompose(a, q, s); a.set(0, 0, 1).applyQuaternion(q); const g = Math.atan2(a.x, a.z) + (A.beast?.yaw || 0); yaw.setFromAxisAngle(b.set(0, 1, 0), g); size = s.x;
    if (R.wrong) for (const w of sets) { const i0 = sk.bones.indexOf(A.parts[w.p[0]]); if (i0 < 0) continue; mid(i0, c0); const n = w.at || w.at0, j = n ? sk.bones.indexOf(A.parts[n]) : i0; if (j < 0) continue; mid(j, to, !w.at0); if (w.off) to.add(a.set(...w.off).multiplyScalar(size).applyQuaternion(yaw)); swing(w.i, c0, to, turned(w.rot), w.k || 1); }
    if (R.wrong && lean > .002) { a.copy(foe.pos); b.copy(a); b.y -= LIMP.sink * foe.h * lean; swing(D.keys(), a, b, turned([0, 0, LIMP.lean * lean]), 1); }
    if (J) rising();
  }
  function rising() {
    if (!J.at1) { // which part comes when: from the bottom up, the head last
      const y = names.map((n, i) => mid(i, a).y), l = names.map((n, i) => i).filter(i => !crown.includes(i) && A.info[names[i]].h.lengthSq() > 1e-4), lo = Math.min(...l.map(i => y[i])), hi = Math.max(...l.map(i => y[i])) + .01; J.at1 = names.map((n, i) => crown.includes(i) ? RISE.last / RISE.time * RISE.time : Math.floor((y[i] - lo) / (hi - lo) * RISE.steps) / RISE.steps * (RISE.last - .06)).map(v => Math.max(0, v)); J.from = names.map((n, i) => { const p = J.pieces.find(x => x.n === n); if (p) return { p: p.p.clone(), e: p }; const g = Math.random() * 6.28, r = (.15 + Math.random() * .45) * Math.min(1.2, foe.h * .3); return { p: V().set(J.at.x + Math.sin(g) * r, J.at.y + .1, J.at.z + Math.cos(g) * r) }; }); J.ax = names.map(() => V().set(Math.random() - .5, Math.random() * .4, Math.random() - .5).normalize()); }
    // the head: crooked, then a knock
    const [k0, k1] = RISE.knock, u = (t - k0) / (k1 - k0), roll = t < k0 ? 1 : u < 1 ? (1 - sm(u, 0, .45)) - .35 * Math.sin(Math.min(1, Math.max(0, (u - .45) / .55)) * Math.PI) : 0; if (crown.length && Math.abs(roll) > .001) { mid(crown[0], a); a.y -= A.info[names[crown[0]]].h.y * size * .8; swing(crown, a, a, turned([0, 0, RISE.crook * roll]), 1); }
    for (let i = 0; i < N; i++) { const v = (t - J.at1[i]) / RISE.hop; if (v >= 1) continue; if (v <= 0) { D[i].makeScale(0, 0, 0); continue; } const f = J.from[i], w = sm(v); mid(i, c); a.copy(f.p).lerp(c, w); a.y += Math.sin(v * Math.PI) * RISE.arc * foe.h; swing([i], c, a, q.setFromAxisAngle(J.ax[i], (1 - w) * 2.4), f.e ? 1 : .35 + .65 * w); }
  }
  sk.update = function () { base.call(this); if (!R.wrong && !J) return; pose(); const M = this.boneMatrices; for (let i = 0; i < N; i++) { if (!own[i]) continue; m.fromArray(M, i * 16).premultiply(D[i]).toArray(M, i * 16); } if (this.boneTexture) this.boneTexture.needsUpdate = true; };
  const R = { wrong: false, get on() { return !!J; }, get t() { return t; }, D, rise(j) { J = { ...j, n: -1, knocked: false }; t = 0; x0 = null; lean = 0; return true; }, stop() { if (J) for (const p of J.pieces) p.on = 0; J = null; R.wrong = false; },
    step(dt) { if (J) { t += dt; const n = Math.min(RISE.steps, Math.floor(t / (RISE.last - .06) * RISE.steps)); if (n > J.n && t > RISE.hop * .8) { J.n = n; J.clack?.(n / RISE.steps); } if (J.at1) J.from.forEach((f, i) => { if (f.e && f.e.on && t >= J.at1[i]) { f.e.on = 0; f.e.held = false; } }); if (!J.knocked && t > RISE.knock[0]) { J.knocked = true; J.clack?.(2); } if (t >= RISE.time) { for (const p of J.pieces) p.on = 0; J = null; } return; }
      if (!R.wrong) return; const x = foe.pos.x, z = foe.pos.z; if (x0 !== null) { const d = Math.min(.3, Math.hypot(x - x0, z - z0)); way += d / (LIMP.stride * Math.max(1, foe.h)) * Math.PI; const on = dt > 0 ? Math.min(1, d / dt / .5) : 0; lean += (on * Math.max(0, Math.sin(way)) - lean) * (1 - Math.exp(-14 * dt)); } x0 = x; z0 = z; } };
  return R;
}
