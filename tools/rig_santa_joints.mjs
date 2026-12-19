// WEAPON JOINTS written into a hero GLB the Cyanide way (docs/WEAPON_JOINTS.md, src/07_player.js fistFrames + GUNMOUNT), + Mixamo hand order.
//   node rig_santa_joints.mjs in.glb out.glb        (run from a folder whose node_modules has @gltf-transform/core, e.g. /home/user/arp/gt)
// From the BIND pose of each hand (the skin's inverse bind matrices, as fistFrames reads boneInverses):
//   x = wrist -> HandMiddle1 (length L); n = x cross (Pinky1 - Index1), negated on the left, made square to x (the palm side);
//   A = the grip axis: Index1 -> (Pinky1 moved .3 L back toward the wrist), flattened into the palm plane; F = x made square to A (the barrel);
//   root = wrist + .5 L along x + .5 L along n (the middle of a cylinder held in the fist); tip = root + .08 m along A.
//   Joint frame: -Y = A, -X = F, Z = X x Y, world scale 1.
// Writes weapon_root_right > weapon_tip_2 and weapon_root_left > weapon_tip under the hand bones (made if missing, re-seated if present),
// joints of the skin with their own inverse bind matrices and weighted to nothing; drops every clip track on them (no clip moves a mount),
// removes v1's gun_tip_* bones; orders each hand's children Pinky, Ring, Middle, Index, Thumb, then the weapon root (NEW_HERO: Mixamo order).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [inp, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp); const root = doc.getRoot();
const GM = { along: .5, out: .5, heel: .3, tip: .08 };
const FIST_DIAG = 27.9;   // (lane B) = src/07_player.js santa row fistDiag (07 fistFrames): the fist's diagonal set; null = the plain heel rule
// -- tiny column-major mat4 / vec3 helpers
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
function inv(m) { const a = m, o = new Array(16);
  const [a00,a01,a02,a03,a10,a11,a12,a13,a20,a21,a22,a23,a30,a31,a32,a33] = a;
  const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,
        b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
  const d = 1 / (b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06);
  o[0]=(a11*b11-a12*b10+a13*b09)*d; o[1]=(a02*b10-a01*b11-a03*b09)*d; o[2]=(a31*b05-a32*b04+a33*b03)*d; o[3]=(a22*b04-a21*b05-a23*b03)*d;
  o[4]=(a12*b08-a10*b11-a13*b07)*d; o[5]=(a00*b11-a02*b08+a03*b07)*d; o[6]=(a32*b02-a30*b05-a33*b01)*d; o[7]=(a20*b05-a22*b02+a23*b01)*d;
  o[8]=(a10*b10-a11*b08+a13*b06)*d; o[9]=(a01*b08-a00*b10-a03*b06)*d; o[10]=(a30*b04-a31*b02+a33*b00)*d; o[11]=(a21*b02-a20*b04-a23*b00)*d;
  o[12]=(a11*b07-a10*b09-a12*b06)*d; o[13]=(a00*b09-a01*b07+a02*b06)*d; o[14]=(a31*b01-a30*b03-a32*b00)*d; o[15]=(a20*b03-a21*b01+a22*b00)*d; return o; }
const V = { sub: (a, b) => a.map((x, i) => x - b[i]), add: (a, b) => a.map((x, i) => x + b[i]), k: (a, s) => a.map(x => x * s), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(...a) };
V.norm = a => V.k(a, 1 / V.len(a)); V.perp = (a, b) => V.sub(a, V.k(b, V.dot(a, b)));
const pos = m => [m[12], m[13], m[14]];
function decompose(m) {  // -> t, q (unit), s (uniform assumed)
  const sx = V.len([m[0], m[1], m[2]]), sy = V.len([m[4], m[5], m[6]]), sz = V.len([m[8], m[9], m[10]]);
  const r = [m[0] / sx, m[1] / sx, m[2] / sx, m[4] / sy, m[5] / sy, m[6] / sy, m[8] / sz, m[9] / sz, m[10] / sz];
  const [m00, m10, m20, m01, m11, m21, m02, m12, m22] = r; let q; const tr = m00 + m11 + m22;
  if (tr > 0) { const s = .5 / Math.sqrt(tr + 1); q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, .25 / s]; }
  else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); q = [.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); q = [(m01 + m10) / s, .25 * s, (m12 + m21) / s, (m02 - m20) / s]; }
  else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); q = [(m02 + m20) / s, (m12 + m21) / s, .25 * s, (m10 - m01) / s]; }
  const ql = Math.hypot(...q); return { t: pos(m), q: q.map(x => x / ql), s: [sx, sy, sz] };
}
const basis = (X, Y, Z, t) => [...X, 0, ...Y, 0, ...Z, 0, ...t, 1];
// -- the skin and its bind matrices
const skin = root.listSkins().find(s => s.listJoints().some(j => /Hips$/.test(j.getName())));
const joints = skin.listJoints(); const ibmAcc = skin.getInverseBindMatrices(); const ibm = Array.from(ibmAcc.getArray());
const bindW = j => { const i = joints.indexOf(j); return inv(ibm.slice(i * 16, i * 16 + 16)); };
const byName = n => root.listNodes().find(x => x.getName() === n);
const parentOf = n => root.listNodes().find(p => p.listChildren().includes(n));
const removed = new Set();
const report = {};
for (const [side, rootName, tipName] of [['Right', 'weapon_root_right', 'weapon_tip_2'], ['Left', 'weapon_root_left', 'weapon_tip']]) {
  const H = byName(`mixamorig_${side}Hand`), I = byName(`mixamorig_${side}HandIndex1`), M = byName(`mixamorig_${side}HandMiddle1`) || I, P = byName(`mixamorig_${side}HandPinky1`) || byName(`mixamorig_${side}HandRing1`);
  const hm = bindW(H), h = pos(hm), i1 = pos(bindW(I)), m1 = pos(bindW(M)), k1 = pos(bindW(P));
  const L = V.len(V.sub(m1, h)), x = V.norm(V.sub(m1, h));
  let n = V.cross(x, V.sub(k1, i1)); if (side === 'Left') n = V.k(n, -1); n = V.norm(V.perp(n, x));
  let A = V.norm(V.perp(V.sub(V.add(k1, V.k(x, -GM.heel * L)), i1), n));
  if (FIST_DIAG != null) { const c = V.norm(V.perp(V.perp(V.sub(k1, i1), n), x)), d = FIST_DIAG / 57.2958; A = V.norm(V.add(V.k(c, Math.cos(d)), V.k(x, -Math.sin(d)))); }
  const F = V.norm(V.perp(x, A)), rootW = V.add(V.add(h, V.k(x, GM.along * L)), V.k(n, GM.out * L));
  const X = V.k(F, -1), Y = V.k(A, -1), Z = V.cross(X, Y);
  const jw = basis(X, Y, Z, rootW);   // the joint's world bind matrix, scale 1
  // the hand's world scale (armature scale) is kept out: the joint has world scale 1 (fistFrames: world scale 1)
  const local = mul(inv(hm), jw), d = decompose(local);
  // old v1 bones go: every weapon / gun_tip child of this hand
  for (const c of H.listChildren()) if (/^(weapon_root|weapon_tip|gun_tip)/.test(c.getName())) { for (const cc of c.listChildren()) { removed.add(cc); } removed.add(c); }
  const wr = doc.createNode(rootName).setTranslation(d.t).setRotation(d.q).setScale(d.s);
  const tipW = mul(jw, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -GM.tip, 0, 1]);   // tip = root + .08 along A = .08 along -Y
  const wt = doc.createNode(tipName).setTranslation([0, -GM.tip / d.s[1], 0]);
  wr.addChild(wt); H.addChild(wr);
  report[side] = { L: +L.toFixed(4), root: rootW.map(v => +v.toFixed(4)), tip: pos(tipW).map(v => +v.toFixed(4)), handScale: +decompose(hm).s[0].toFixed(4) };
  // Mixamo child order: Pinky, Ring, Middle, Index, Thumb, then the weapon root
  const ord = ['Pinky', 'Ring', 'Middle', 'Index', 'Thumb'].map(f => byName(`mixamorig_${side}Hand${f}1`)).filter(Boolean);
  const kids = H.listChildren(); for (const c of kids) H.removeChild(c);
  for (const c of ord) H.addChild(c);
  for (const c of kids) if (!ord.includes(c) && !removed.has(c)) H.addChild(c);
  joints.push(wr, wt); const wi = inv(jw), ti = inv(tipW); ibm.push(...wi, ...ti); skin.addJoint(wr).addJoint(wt);
}
// rebuild the skin's joint list + IBMs without the removed bones (their weights are zero: no vertex refers to them -- checked below)
const keep = joints.filter(j => !removed.has(j));
const used = new Set(); for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { const J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'); if (!J) continue;
  const ja = J.getArray(), wa = W.getArray(); for (let i = 0; i < ja.length; i++) if (wa[i] > 0) used.add(ja[i]); }
const oldIdx = new Map(joints.map((j, i) => [j, i]));
for (const j of removed) if (used.has(oldIdx.get(j))) throw new Error('a removed bone carries weights: ' + j.getName());
const remap = new Map(); keep.forEach((j, i) => remap.set(oldIdx.get(j), i));
for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { const J = p.getAttribute('JOINTS_0'); if (!J) continue;
  const ja = J.getArray().slice(); const W = p.getAttribute('WEIGHTS_0').getArray();
  for (let i = 0; i < ja.length; i++) ja[i] = W[i] > 0 ? remap.get(ja[i]) : 0; J.setArray(ja); }
for (const j of skin.listJoints()) skin.removeJoint(j);
for (const j of keep) skin.addJoint(j);
ibmAcc.setArray(new Float32Array(keep.flatMap(j => ibm.slice(oldIdx.get(j) * 16, oldIdx.get(j) * 16 + 16))));
// no clip moves a mount; removed bones lose their tracks
let dropped = 0;
for (const a of root.listAnimations()) for (const ch of a.listChannels()) { const t = ch.getTargetNode(); if (!t || removed.has(t) || /^weapon_(root|tip)/.test(t.getName())) { const s = ch.getSampler(); ch.dispose(); if (s) s.dispose(); dropped++; } }
for (const j of removed) j.dispose();
await io.write(out, doc);
console.log('JOINTS', JSON.stringify(report), 'removed', removed.size, 'bones, dropped', dropped, 'tracks,', skin.listJoints().length, 'joints ->', out);
