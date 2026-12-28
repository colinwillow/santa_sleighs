// GLORIA'S NUMBER FOR HIM, set up for a film (shots/gloria_*.mjs):  await (await import('/tools/trailer/gloria.js')).number(F, beat)
// He sits in the armchair on the right, she has begun, and the picture starts at that beat of her number (pieces/corner/people/gloria_lap.js, BEATS). Noel and Holly stay on their stools, nobody is on the stage.
// Gives F.L = the number, F.w(x, y, z) = a place in the room, F.beats = [] fills with [second, beat] while it is filmed
export async function number(F, beat, song = 1, from = 60) {
  Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.rest(5000); F.run(4); const A = F.A = TRY.A, R = A.root; A.club.evening.jump(song, from); F.run(.5); await F.until(() => A.club.star?.D?.LP, 30); A.club.evening.show.who = -1;
  F.w = (x, y, z) => R.localToWorld(F.V(x, y, z)).toArray(); const D = A.club.star.D, L = F.L = D.LP, p = F.w(.2, .3, -1.05); F.put(p[0], p[2], -1.45 + R.rotation.y); F.run(.3); A.sitAt(F.H, 8, true); D.light(0);
  for (let i = 0; i < 160 && !L.on; i++) { F.run(.25); if (i % 6 === 0) await F.rest(150); }
  let n = 0; while (L.on && L.b < beat - 1e-3 && n++ < 4000) { F.one(1 / 60, true); if (n % 60 === 0) await F.rest(30); } F.beats = []; return L;
}
export const count = (F, t) => { const b = F.L.b, k = Math.floor(b); if (F.beats && k !== F.lastB && t >= 0) { F.beats.push([+t.toFixed(2), k]); F.lastB = k; } F.note = F.beats; };
// HER STAGE NUMBER (docs/CLUB.md, last chapter):  await stage(F, second of the song)   he sits in the armchair on the left of the catwalk with his milk, she does her number at its end in the sequin showgirl suit (gloria_show.webp): no coat. She never comes near him; Noel and Holly stay at the bar
//   F.g5 = she, F.nick = { sip, nod, look } 0..1 each, set in each()
//   own = true: her costume as Colin modelled it (gloria.webp), without the painted suit
export async function stage(F, from, song = 0, own = false) {
  Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.rest(5000); F.run(4); const T = await import('three'), { picture } = await import('/pieces/corner/strips.js'), A = F.A = TRY.A, R = A.root, { H } = F; await F.until(() => A.club.star?.D?.LP, 30); const D = A.club.star.D, g = D.L[0];
  const [m, l] = await Promise.all(['gloria_show', 'gloria_show_lit'].map(n => picture(`/pieces/corner/people/${n}.webp`))), U = g.p.B.kit.skin.material.uniforms; if (!own) { U.uMap.value = m; U.uLit.value = l; } g.wear.on(false); g.wear.on = () => {};
  F.w = (x, y, z) => R.localToWorld(F.V(x, y, z)).toArray(); A.club.evening.jump(song, from - 9); F.run(.5); const p = F.w(-2.2, .3, .85); F.put(p[0], p[2], 1.75 + R.rotation.y); F.run(.3); D.visit = () => {}; for (const o of D.L) if (o !== g && o.life !== 'sit') { o.life = 'sit'; o.G.stop(); } A.sitAt(H, SEAT, true); F.g5 = g;
  /* the mirror ball hangs right before her hat in this picture */ if (A.parts.disco) A.parts.disco.position.y += .34;
  await milk(F, T); const step = g.p.step.bind(g.p); g.p.step = dt => { if (g.G.mode === 'dance') { g.p.yaw = R.rotation.y + (F.turn5 ?? TURN); const q = F.w(-1, 0, SPOT); g.p.pos.x = q[0]; g.p.pos.z = q[2]; } step(dt); };
  F.run(2); await F.rest(300); while (A.club.evening.t < from) F.one(1 / 60, true); }
// which seat of the room's list, and how far she is turned to him, how far out on the catwalk she stands (behind the rail of the steps)
const SEAT = 7, TURN = -.95, SPOT = .98;
// he is alive: he breathes, holds his glass, drinks, nods, looks past her
async function milk(F, T) {
  const { H, A } = F, [{ rig }, { clasp }, { sitter }] = await Promise.all(['/pieces/corner/santa/rig.js', '/pieces/corner/santa/clasp.js', '/assets/diner/sit.js'].map(n => import(n))), RS = rig(H.B), CL = clasp(H.B, RS), N = F.nick = { sip: 0, nod: 0, look: 0, shake: 0 }, Y = new T.Vector3(0, 1, 0), v = new T.Vector3(), d = new T.Vector3(), e = new T.Vector3(), q = new T.Quaternion(), q2 = new T.Quaternion(), was = new Map(); let t = 0, J = null;
  const G = F.glass = new T.Group(), add = (r0, r1, h, y, c, back) => { const g = new T.CylinderGeometry(r1, r0, h, 14, 1); g.translate(0, y + h / 2, 0); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(...c), side: back ? T.BackSide : T.FrontSide })); m.frustumCulled = false; Object.assign(m.userData, { noShadow: 1, packed: 1, unread: 1, alive: 1 }); G.add(m); }; add(.041, .053, .172, -.006, [.10, .065, .04], true); add(.033, .0445, .150, .006, [.90, .84, .66]); add(.0450, .0465, .012, .150, [.47, .60, .54], true); G.scale.set(1.12, 1.55, 1.12); H.S.scene.add(G);
  const bend = (n, ax, a) => { const o = H.B.bones['mixamorig_' + n]; if (!was.has(o)) was.set(o, o.quaternion.clone()); o.parent.getWorldQuaternion(q); q2.setFromAxisAngle(ax, a); o.quaternion.premultiply(q2.premultiply(q.clone().invert()).multiply(q)); o.updateMatrixWorld(true); };
  const step = H.step; H.step = (dt, ...r) => { for (const [o, x] of was) o.quaternion.copy(x); was.clear(); step(dt, ...r); if (dt > 0) t += dt; const s = sitter(H); G.visible = !!s.on; if (!s.on) return; const y = F.P.yaw, f = new T.Vector3(Math.sin(y), 0, Math.cos(y)), a = new T.Vector3(f.z, 0, -f.x), b = Math.sin(t * 1.55);
    bend('Spine2', a, -.022 * b); bend('Neck', a, .010 * b); bend('Neck', Y, .4 * N.look); bend('Head', a, .20 * N.nod - .10 * N.sip); bend('Head', Y, .4 * N.look);
    v.setFromMatrixPosition(H.B.bones.mixamorig_Hips.matrixWorld); G.position.copy(v).addScaledVector(f, .42).addScaledVector(a, -.44); G.position.y += .34 + .006 * b + .010 * N.shake; G.rotation.set(0, y, 0); if (N.sip > 0) { (J ||= H.B.mug?.jaw())?.lips(d, e); if (J) { d.addScaledVector(e, .055).addScaledVector(Y, -.19); G.position.lerp(d, N.sip); G.position.addScaledVector(a, -.10 * Math.sin(N.sip * Math.PI)); G.rotation.set(-.55 * N.sip ** 4, y, 0, 'YXZ'); J.set(.3 * N.sip ** 4); } } else J?.set(0);
    G.updateMatrixWorld(true); CL.bar('Right', G, [0, .050, 0], [0, 1, 0], .043, 1, undefined, true); };
}
// a strand of her tinsel on his right shoulder, and F.dim(k): the light on him, 1 = as it is, less while her shadow goes over him
export async function strand(F) {
  const T = await import('three'), { H } = F, g = new T.Group(), o = H.B.bones.mixamorig_RightShoulder, c = new T.Vector3(), h = new T.Vector3(), f = new T.Vector3(); for (let i = 0; i < 26; i++) { const m = new T.Mesh(new T.PlaneGeometry(.011, .075), new T.MeshBasicMaterial({ color: new T.Color(...(i % 3 ? [.86, .60, .17] : [1, .88, .52])), side: T.DoubleSide })); m.frustumCulled = false; Object.assign(m.userData, { noShadow: 1, packed: 1, unread: 1, alive: 1 }); m.position.set((i / 25 - .5) * .24, -.4 * (i / 25 - .5) ** 2, Math.sin(i * 1.3) * .015); m.rotation.set(i * 1.9, i * 2.7, i * 1.1); g.add(m); } H.S.scene.add(g);
  const step = H.step; H.step = (dt, ...r) => { step(dt, ...r); o.updateWorldMatrix(true, false); c.setFromMatrixPosition(H.B.bones.mixamorig_RightArm.matrixWorld); h.setFromMatrixPosition(H.B.bones.mixamorig_Head.matrixWorld); f.set(Math.sin(F.P.yaw), 0, Math.cos(F.P.yaw)); g.position.lerpVectors(c, h, .12).addScaledVector(f, .13); g.position.y = c.y + .085; g.rotation.set(0, F.P.yaw - .5, .25); };
  // her shadow: the lamps on him, not on the room
  const U = H.B.kit.skin.material.uniforms, L = U.uC.value, own = L.map(x => x.clone()); U.uC = { value: own }; const key = U.uKey?.value, k0 = key?.clone ? key.clone() : key; F.dim = k => { own.forEach((x, i) => x.copy(L[i]).multiplyScalar(k)); if (k0?.clone) U.uKey.value.copy(k0).multiplyScalar(k); };
}
