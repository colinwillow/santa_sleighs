// HIS FINGERS ROUND A THING, one answer for everything he holds (Colin, Dec 26: "the thumb would theoretically go around instead of going through the handle"; wide things like a basketball player palming a ball).
//   const F = fist(B, 'Right');
//   const s = F.round({ p, d, r });        a handle, a neck, a rope: p = a point on its middle line, d = its direction, r = its half thickness (number, or m => metres along d from p), all in the hand bone's own space
//   F.round({ p, r })                      a ball. F.round()  the empty fist. The same thing is worked out once and kept (key), nothing is solved per frame
//   F.lay(s, k)                            sets the 15 finger bones, k 0..1 over whatever the clip did
//   A neck that runs along his fingers (d nearly hand y): the hand comes from above, fingers on one side, thumb on the other
//   F.palm(r)                              where the middle of a ball lies, F.bar(r) where the middle line of a handle lies
// Every finger closes joint by joint and each joint stops where the skin touches; the thumb comes from the other side and ends on top of the fingers, or on the thing when it is too thick for that. Joints only bend the way a finger bends (MOST).
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, X = V(1, 0, 0), Z = V(0, 0, 1);
const NAMES = ['Index', 'Middle', 'Ring', 'Pinky'], MOST = [85 * D, 98 * D, 62 * D], BEND2 = [0, 62 * D], BEND3 = [0, 78 * D], STEP = 1.5 * D, TURN = 1.45;
// in lengths of the first finger's first bone: half thickness of a finger, of the thumb, how deep the skin of the palm lies under the wrist joint and where on it a handle runs, how far fingers spread on a ball (degrees, + = to the thumb)
const FLESH = .34, THUMB = .38, PALM = .80, SEAT = .92, FAN = [13, 2, -11, -22], LEAN = [0, 0, 4, 10], TIP = .80;
export function fist(B, side = 'Right') {
  const s = side === 'Right' ? -1 : 1, bone = n => B.bones['mixamorig_' + side + 'Hand' + n], hand = bone(''), rest = o => o.userData.rest || o.quaternion;
  const chain = n => { const J = [1, 2, 3].map(i => bone(n + i)).filter(Boolean), up = J[0].parent, P0 = V(), Q0 = new T.Quaternion(); if (up !== hand) { P0.copy(up.position); Q0.copy(up.quaternion); } P0.add(J[0].position.clone().applyQuaternion(Q0)); return { J, P0, Q0, off: J.slice(1).map(o => o.position.clone()), rest: J.map(o => rest(o).clone()) }; };
  const C = NAMES.map(chain), th = chain('Thumb'), L = C[0].off[0].length(), rf = FLESH * L, rt = THUMB * L, kept = new Map(); for (const c of [...C, th]) c.off.push(V(0, (c.off[c.off.length - 1] || V(0, L, 0)).length() * TIP, 0));
  const q = new T.Quaternion(), r1 = new T.Quaternion(), a = V(), b = V(), c = V();
  // joints and tip of a finger, in the hand's space
  function run(ch, quats, out) { out[0].copy(ch.P0); q.copy(ch.Q0); for (let i = 0; i < ch.J.length; i++) { q.multiply(quats[i]); out[i + 1].copy(ch.off[i]).applyQuaternion(q).add(out[i]); } return out; }
  const pts = () => [V(), V(), V(), V()], away = (p, u, v) => { a.subVectors(v, u); const t = Math.max(0, Math.min(1, b.subVectors(p, u).dot(a) / a.lengthSq())); return p.distanceTo(b.copy(u).addScaledVector(a, t)); };
  const how = o => { if (!o) return () => 9; if (!o.d) return p => p.distanceTo(o.p) - o.r; const d = o.d.clone().normalize(), R = typeof o.r === 'function' ? o.r : () => o.r, lo = o.from ?? -9, hi = o.to ?? 9; return p => { c.subVectors(p, o.p); const m = c.dot(d), h = Math.max(lo, Math.min(hi, m)); return c.addScaledVector(d, -h).length() - R(h); }; };
  // the palm as something the tips can't enter
  const flat = p => p.y < L * 1.0 && Math.abs(p.x) < L * 1.15 ? Math.max(-PALM * L - p.z, -9) : 9;
  function solve(o) { const neck = !!o?.d && Math.abs(o.d.y) > .7, sd = how(o), half = !o ? 0 : typeof o.r === 'function' ? o.r(0) : o.r, ball = !!o && !o.d, res = { fingers: [], thumb: null }, tubes = [], P = pts(), x = V(), all = [];
    C.forEach((ch, i) => { const n = ch.J.length, bend = [0, 0, 0], fan = (ball ? FAN : LEAN)[i] * D * s, most = MOST.map((m, j) => ball || neck && i > 1 ? Math.min(m, i ? all[i - 1][j] + (neck ? 14 : 9) * D : 50 * D) : m), set = () => ch.rest.map((r, j) => { const u = r.clone(); if (!j && fan) u.multiply(r1.setFromAxisAngle(Z, -fan)); return u.multiply(r1.setFromAxisAngle(X, -bend[j])); }), rim = k => Math.hypot(half + rf, ch.off[k].length() / 2) - half, free = j => { run(ch, set(), P); /* the next joint stays so far out that the bone after it lies on the thing with its middle */ if (o && j < n - 1 && sd(P[j + 1]) < rim(j + 1)) return false; for (let k = j; k < n; k++) for (const t of [.15, .4, .7, 1]) { x.lerpVectors(P[k], P[k + 1], t); if (k === 0 && t < .4) continue; if (sd(x) < rf || k > 0 && flat(x) < rf * .2) return false; } return true; };
      for (let j = 0; j < n; j++) while (bend[j] < most[j]) { bend[j] += STEP; if (!free(j)) { bend[j] -= STEP; break; } }
      all.push(bend); const quats = set(); res.fingers.push(quats); run(ch, quats, P); for (let k = 0; k < n; k++) tubes.push([P[k].clone(), P[k + 1].clone()]); (res.bends ||= []).push(bend.map(v => Math.round(v / D))); });
    // the thumb: its root swings (v), its two outer joints bend. The best of a few places to begin from
    const lies = p => { let m = sd(p) - rt; for (const [u, v] of tubes) m = Math.min(m, away(p, u, v) - rt - rf); return m; }, T0 = pts(), goal = V(), f1 = tubes[1], f2 = tubes[4];
    if (ball) { goal.copy(o.p).add(a.set(s * .86, .10, -.42).normalize().multiplyScalar(o.r + rt)); } else { goal.copy(f1[0]).lerp(f1[1], .55).lerp(b.copy(f2[0]).lerp(f2[1], .5), .35); goal.z -= rf + rt; if (o) { const l = o.p.z - half - rt; goal.z = Math.min(goal.z, l); } }
    // an empty fist: the thumb lies flat across the first two fingers, leather pressed on leather, its tip on the middle one
    const soft = o ? 0 : .10 * L, across = o ? .8 : 2.6, wide = o ? TURN : 2.1; if (!o) goal.copy(f1[0]).lerp(f1[1], .7).lerp(b.copy(f2[0]).lerp(f2[1], .7), .8).setZ(Math.min(f1[0].z, f2[0].z) - rf - rt + soft);
    if (neck) goal.set(o.p.x + s * .15 * L, o.p.y, o.p.z - half - rt);
    const quats = v => { const sw = V(v[0], v[1], v[2]), l = sw.length(); return [new T.Quaternion().setFromAxisAngle(l ? sw.divideScalar(l) : X, l).multiply(th.rest[0]), th.rest[1].clone().multiply(r1.setFromAxisAngle(X, -v[3])), th.rest[2].clone().multiply(r1.setFromAxisAngle(X, -v[4]))]; };
    const cost = v => { if (v[3] < BEND2[0] || v[3] > BEND2[1] || v[4] < BEND3[0] || v[4] > BEND3[1]) return 99; const sw = Math.hypot(v[0], v[1], v[2]); if (sw > wide) return 99; run(th, quats(v), T0); let e = 0, near = 9; for (let k = 0; k < 3; k++) for (const t of [.3, .65, 1]) { if (k === 0 && t < .6) continue; x.lerpVectors(T0[k], T0[k + 1], t); const m = (lies(x) + soft) / L; if (m < 0) e += 60 * m * m; if (k === 2) near = Math.min(near, Math.abs(m)); const pf = (flat(x) - rt * .6) / L; if (pf < 0 && pf > -1) e += 30 * pf * pf; } e += 3 * near * near; e += across * (T0[3].distanceTo(goal) / L) ** 2; return e + .03 * sw * sw + .02 * (v[3] * v[3] + v[4] * v[4]); };
    let best = null, low = 99; for (const v0 of [[0, 0, 0, .3, .3], [-.4, 0, 0, .3, .4], [-.4, 0, s * .4, .4, .5], [-.7, -s * .3, s * .3, .2, .5], [0, -s * .6, 0, .3, .3], [-1.2, 0, 0, .3, .5], [-1.0, s * .5, 0, .5, .6], [-1.0, -s * .5, s * .5, .5, .6]]) { const v = v0.slice(); let e = cost(v); for (let h = .24; h > .012; h *= .55) for (let again = 0; again < 5; again++) { let moved = false; for (let i = 0; i < 5; i++) for (const g of [h, -h]) { v[i] += g; const n = cost(v); if (n < e - 1e-7) { e = n; moved = true; } else v[i] -= g; } if (!moved) break; } if (e < low) { low = e; best = v; } }
    res.thumb = quats(best); res.v = best.map(n => +n.toFixed(2)); res.cost = +low.toFixed(3); return res; }
  const F = { hand, L, side, PALM: PALM * L,
    bar: r => V(0, SEAT * L, -(PALM * L + r)), palm: r => V(s * -.2 * L, 1.25 * L, -(PALM * L * .72 + r)),
    round(o, key) { const k = key ?? (o ? [...o.p.toArray(), ...(o.d ? o.d.toArray() : ['b']), typeof o.r === 'function' ? 'f' + o.r(0).toFixed(2) : o.r * 4].map(v => typeof v === 'number' ? v.toFixed(2) : v).join() : 'fist'); let r = kept.get(k); if (!r) kept.set(k, r = solve(o)); return r; },
    lay(r, k = 1, thumb = true) { if (k <= 0) return; C.forEach((ch, i) => ch.J.forEach((o, j) => k < 1 ? o.quaternion.slerp(r.fingers[i][j], k) : o.quaternion.copy(r.fingers[i][j]))); if (thumb) th.J.forEach((o, j) => k < 1 ? o.quaternion.slerp(r.thumb[j], k) : o.quaternion.copy(r.thumb[j])); } };
  return F;
}
