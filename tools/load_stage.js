// The two pictures one sees while something loads, built in the real street out of the real things (tools/load_scenes.mjs calls this, inside the page street.html?title=1): Santa waiting at the bus stop, Santa dragging the sack home.
// Each in three stages from the same camera, because a loading picture must not show what the player has not met yet (Colin, Dec 26): 1 = he alone, a quiet sack; 2 = the toys are loose: something pushes against the cloth, yellow eyes far back; 3 = Roger is with him, toys look out.
//   const s = await stage('stop' | 'drag', 1 | 2 | 3);     s.before() right before the picture is drawn (sign, lamps, hands)     s.marks: points in the street whose place is printed     s.more: { f, sack }: what to switch for the pieces that lie over the picture
import * as T from 'three';
import { U, bakeShadow, materials } from '../pieces/corner/look.js';
import { Build } from '../pieces/corner/build.js';
import { AT, YAW } from '../pieces/corner/title/data.js';
import { sitting } from '../pieces/corner/santa/sit/sit.js';
import { rig } from '../pieces/corner/santa/rig.js';
import { clasp } from '../pieces/corner/santa/clasp.js';
import { flask } from '../pieces/corner/santa/milk/index.js';
import { body } from '../pieces/corner/santa/body.js';
import { person } from '../pieces/corner/people/person.js';
import { make, place } from '../assets/kit.js';
import { sack } from '../assets/sack/index.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), wait = () => new Promise(k => setTimeout(k, 3));
// where things stand (metres in the street). sign: x, y, z, turned, size. lamps: x, y, z, reach, colour
const RED = [1.10, .52, .42], YEL = [1.12, .92, .52];
export const SET = {
  stop: { wet: -2.7, at: [-.47, -3.2], sign: [-.70, .80, -3.9, .0, .40], bulge: [.12, .06, .30, .20, .17], shift: [.30, 0, .15], him: [-.74, -3.05], elf: [.04, -3.02], sack: [-1.44, -2.25], fill: 1,
    lamps: [[-.6, 1.55, -2.35, 1.5, [1.12, 1.02, .78]], [-1.5, .75, -.5, 1.55, RED], [-.35, .7, -.1, 1.5, YEL], [.75, .75, -.4, 1.6, RED]] },
  drag: { wet: -.7, sign: [-.50, 1.25, -8.2, .06, .69], him: [-.62, -3.0], yaw: -.34, elf: [.52, -3.05, -.12], bulge: [.1, .1, .3, .22, .2], step: .25, bottle: [-.50, .74, .34], fill: 1,
    lamps: [[-.8, 1.9, -1.9, 1.5, [1.14, 1.0, .80]], [-.9, .3, -1.9, 1.9, RED], [.6, .3, -3.6, 2.2, YEL], [-.4, 2.8, -7.4, 3.2, RED]] },
};
export async function stage(kind, n) {
  const C = window.CORNER, { S, H } = C, G = window.TITLE, D = SET[kind], P = H.P, B = H.B, M = H.M, todo = []; window.FREE = 1; G.still = true; G.C.ease(0); G.C.stuff.visible = false; S.man.visible = false; for (const h of S.hunts || []) h.A.root.visible = false;
  G.letter('SHIFT', 3, 0);
  // the sign stands where the picture needs it, as large as it needs it
  const g = G.G.group, base = new T.Matrix4().makeRotationY(YAW).setPosition(...AT).invert(), to = new T.Matrix4();
  const sign = () => { const [sx, sy, sz, sr, sk] = D.sign; to.compose(V(sx, sy, sz), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), sr), V(sk, sk, sk)).multiply(base); g.matrixAutoUpdate = false; g.matrix.copy(to); g.matrixWorldNeedsUpdate = true; g.updateMatrixWorld(true); g.visible = true; for (const o of g.children) { o.visible = true; o.frustumCulled = false; } U.uTB.value.set(sx, D.wet, sz, sr); };
  // its light in the wet road: as wide as the sign is here, and moved up (D.wet) until it lies in front of them
  { const m = S.road.material, a = 'h.x*cos(uTB.w)-h.z*sin(uTB.w)', f = m.fragmentShader.replace(a, `(${a})/${D.sign[4].toFixed(2)}`); if (f === m.fragmentShader) console.log('the road mirrors differently now: load_stage.js'); m.fragmentShader = f; m.needsUpdate = true; }
  // it stands higher than in the street: the snow at the foot of its posts would hang in the air
  { const p = V(), far = [[-2.72, -.32], [2.62, -.32]]; g.traverse(m => { const A = m.geometry?.attributes, a = A?.position || A?.a; if (!m.isMesh || !A?.position || m.geometry.index) return; for (let i = 0; i < a.count; i += 3) { let off = 0; for (let k = 0; k < 3; k++) { p.fromBufferAttribute(a, i + k).applyMatrix4(base); if (p.y < 1.05 && far.every(([x, z]) => Math.hypot(p.x - x, p.z - z) > .235)) off++; } if (off) for (let k = 0; k < 3; k++) a.setXYZ(i + k, 0, -99, 0); } a.needsUpdate = true; }); }
  const lamps = () => D.lamps.forEach(([x, y, z, r, c], i) => { U.uP.value[2 + i].set(x, y, z, r); U.uC.value[2 + i].set(...c); });
  const CL = clasp(B), R = rig(B), run = async (s, f) => { for (let i = 0; i < s * 30; i++) { f?.(i / 30); C.step(1 / 30, true); if (i % 4 === 0) await wait(); } };
  const put = (x, z, yaw, y = S.ground(x, z)) => { P.pos.set(x, y, z); P.y = y; P.yv = 0; P.vel.set(0, 0, 0); P.yaw = yaw; };
  // the bottle, with or without the paper bag round it
  const { bottle } = flask(B), milk = new T.Group(); milk.add(bottle); if (kind === 'stop') milk.scale.setScalar(1.3); S.scene.add(milk);
  if (kind === 'stop') { const W = new Build(), nn = 13, pos = [], ix = [], rows = [[.0, .078], [.05, .088], [.13, .092], [.20, .086], [.235, .098], [.262, .106]]; rows.forEach(([y, r], j) => { for (let i = 0; i <= nn; i++) { const a = i / nn * 6.2832, q = r * (1 + (i % 2 ? .07 : -.05) * (j > 2 ? 1.5 : 1)); pos.push(Math.cos(a) * q, y + (j > 3 ? (i * 7 % 5 - 2) * .007 : 0), Math.sin(a) * q); } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nn; i++) { const p = j * (nn + 1) + i, q = p + nn + 1; ix.push(p, q, p + 1, p + 1, q, q + 1); } const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); b.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); b.setIndex(ix); b.computeVertexNormals(); W.add(b, { c: 0xb08a58, t: 'none', ink: .006, ang: 12, hull: 1 }); milk.add(...W.meshes(materials())); }
  // the sack hangs itself behind whatever pose he has by then, so it comes last
  let K; const bag = async () => { K = window.SACK || await sack(S, H, { fill: D.fill, state: kind === 'drag' ? 'drag' : 'down', at: D.sack, hand: 'Left' }); };
  const elf = n === 3 && kind === 'stop' ? await body(S.scene, 'elf') : null;
  const marks = {};
  if (kind === 'stop') {
    const A = await make('street', 'bus_stop'); A.root.scale.setScalar(.80); place(S, A, ...D.at, 0);
    const s = await sitting(M, 'sit_stool'), y = S.ground(...D.him); for (const l of A.lights) l.k = 1; let t = 0;
    const hold = () => { const h = V().setFromMatrixPosition(B.bones.mixamorig_Hips.matrixWorld); milk.position.set(h.x, h.y + .13, h.z + .46); milk.updateMatrixWorld(true); const f = V(0, 0, 1); for (const s of ['Left', 'Right']) { const w = s === 'Left' ? 1 : -1; R.hand(s, V(milk.position.x + w * .12, milk.position.y + .08, milk.position.z), { k: 1, at: 'palm', palm: V(-w, 0, .15), fingers: V(-w * .25, .1, 1), free: true }); } };
    const up = [['Neck', .12], ['Head', .20]].map(([n, a]) => [B.bones['mixamorig_' + n], a]); M.pose = dt => { CL.loose(); s.sit(dt); for (const [b, a] of up) b.rotateX(-a); B.root.position.set(D.him[0], y - .30, D.him[1]); B.root.rotation.set(0, 0, 0); B.root.updateMatrixWorld(true); hold(); };
    put(...D.him, 0); await bag(); await run(3); marks.lap = milk.position.toArray();
    if (elf) { const m = { mix: new T.AnimationMixer(elf.model), act: {}, D: {}, sit: 'elf/' }, e = await sitting(m, 'sit_beside'); e.setEffectiveWeight(1); m.mix.update(0); elf.root.position.set(D.elf[0], S.ground(...D.elf) - .68, D.elf[1]); elf.root.updateMatrixWorld(true); marks.elf = V().setFromMatrixPosition(elf.bones.mixamorig_Hips.matrixWorld).toArray(); marks.elfhead = V().setFromMatrixPosition(elf.bones.mixamorig_Head.matrixWorld).toArray(); }
  } else {
    await bag();
    // he really walks here, so that the sack lies and creases as it does behind him
    const read = H.I.read; H.I.read = dt => { read(dt); const a = go() - H.C.yaw; H.I.x = Math.sin(a) * .5; H.I.y = Math.cos(a) * .5; }; put(D.him[0] - Math.sin(D.yaw) * 3.2, D.him[1] - 3.2 * Math.cos(D.yaw), D.yaw); const go = () => Math.atan2(D.him[0] + Math.sin(D.yaw) * 4 - P.pos.x, D.him[1] + Math.cos(D.yaw) * 4 - P.pos.z);
    for (let i = 0; i < 400 && P.pos.z < D.him[1]; i++) { C.step(1 / 60, true); if (i % 8 === 0) await wait(); }
    H.I.read = read; marks.at = P.pos.toArray();
    // the bottle hangs in his right fist; Roger beside him: the legs walk, the hands stay in his pockets
    todo.push(() => { const y = P.yaw, c = Math.cos(y), s = Math.sin(y), [bx, by, bz] = D.bottle; milk.position.set(P.pos.x + c * bx + s * bz, by, P.pos.z - s * bx + c * bz); milk.rotation.set(.10, 0, .14); milk.updateMatrixWorld(true); CL.loose(); for (const [b, a] of [['Neck', .45], ['Head', .45]]) { const o = B.bones['mixamorig_' + b]; o.rotateY(-y * a); o.updateMatrixWorld(true); } for (let i = 0; i < 6; i++) CL.bar('Right', milk, [0, .085, 0], [0, 1, 0], .078); });
    if (n === 3) { const p = await person(S, 'elf', { at: [D.elf[0], S.ground(...D.elf), D.elf[1]], yaw: D.elf[2], loops: ['walk', 'pockets'], pace: 1, alone: 1 }), all = Object.values(p.B.bones), legs = all.filter(b => /Hips|Leg|Foot|Toe/.test(b.name)), only = (name, t) => { for (const k in p.A) p.A[k].setEffectiveWeight(k === name ? 1 : 0); p.A[name].time = t; p.mix.update(0); }; only('walk', D.step); const keep = legs.map(b => [b, b.quaternion.clone(), b.position.clone()]); only('pockets', 1.2); for (const [b, q, v] of keep) { b.quaternion.copy(q); b.position.copy(v); } p.B.bones.mixamorig_Spine.rotateX(.10); p.B.root.rotation.y = D.elf[2]; p.B.root.updateMatrixWorld(true); }
  }
  await company(kind, n, S);
  // something in there pushes against the cloth: the points of the sack near `at` go outwards. bulge(0) puts them back
  const flat = Float64Array.from(K.C.p), mid = V(), q = V(), at = V(); for (let i = 0; i < 145; i++) mid.add(q.set(flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2])); mid.multiplyScalar(1 / 145);
  const bulge = k => { K.C.p.set(flat); const [dx, dy, dz, r, out] = D.bulge; at.copy(mid).add(V(dx, dy, dz)); for (let i = 0; i < 145; i++) { q.set(flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2]); const w = Math.exp(-((q.distanceTo(at) / r) ** 2)) * out * k; q.sub(mid).normalize(); for (const [j, e] of [q.x, q.y, q.z].entries()) K.C.p[i * 3 + j] += e * w; } K.D.step(K.C.caps); }; marks.sack = mid.toArray(); if (D.shift) { for (let i = 0; i < flat.length / 3; i++) { flat[i * 3] += D.shift[0]; flat[i * 3 + 1] += D.shift[1]; flat[i * 3 + 2] += D.shift[2]; } mid.add(V(...D.shift)); bulge(0); }
  S.scene.updateMatrixWorld(true); const v = g.visible; g.visible = false; bakeShadow(C.r, S.scene); g.visible = v;
  window.STAGE = { D, K, milk, elf, C, B, R, CL, T };
  // where the small moving things belong: the foot of the dead F, the end of his cigar
  const spots = () => { const w = G.G.words[2], [, x0] = w.box[3], v = V(x0 + .78, -.50, .3).applyMatrix4(w.M).applyMatrix4(g.matrix), c = B.bones.cigar; c.updateWorldMatrix(true, false); return [v.toArray(), V().setFromMatrixPosition(c.matrixWorld).toArray()]; };
  return { bulge, spots, tube: on => G.letter('SHIFT', 3, on ? 1 : 0) || (G.v[G.G.ids.SHIFT[3]] = on ? 1 : 0), before() { sign(); lamps(); for (const m of S.scene.children) if (m.geometry?.attributes.aK && !m.userData.keep || m.geometry?.attributes.ball) m.visible = false; /* puffs of snow, and the smoke of his cigar: that one moves, in wait.js */ for (const f of todo) f(); }, marks };
}

// who else is about: 2 = only eyes, far back in the dark; 3 = some come closer (the present and the gnome are left out: standing still they are black in large parts)
const EYES = { drag: [[.62, .42, -10.6, .055], [1.36, .62, -11, .06], [2.24, 1.0, -11, .06], [1.45, 1.0, -14, .06], [.66, .34, -15.5, .06], [2.13, .5, -18, .07], [-2.69, 1.5, -11, .06], [-3.6, .75, -9.0, .06], [3.3, .9, -9.6, .06]], stop: [] };
const TOYS = { drag: [['monsters/nutcracker_green', -1.62, -5.6, .30, .50], ['monsters/nutcracker', 1.50, -5.6, -.35, .42], ['junk/duck', -1.22, -2.75, .6, 1.4], ['monsters/nutcracker', -.55, -10.5, .1, .5]], stop: [] };
async function company(kind, n, S) {
  if (n > 1) { const B = new Build(); for (const [x, y, z, r] of EYES[kind]) { B.poly(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.2832, q = r * (3.3 + .5 * Math.sin(i * 2.4)); return [x + Math.cos(a) * q, y - r * .5 + Math.sin(a) * q * .92, z - .03]; }), { free: 1, c: 0x14201b, e: 1, ink: 0 }); for (const s of [-1, 1]) B.poly(Array.from({ length: 11 }, (_, i) => { const a = i / 10 * 6.2832; return [x + s * r * 1.35 + Math.cos(a) * r, y + Math.sin(a) * r * .8 * (s * Math.cos(a) < 0 && Math.sin(a) > 0 ? .55 : 1), z]; }), { free: 1, c: 0xffd23e, e: 1, ink: 0 }); } if (EYES[kind].length) for (const m of B.meshes(materials())) { m.userData.keep = 1; S.scene.add(m); } }
  if (n === 3) for (const [id, x, z, yaw, k, y] of TOYS[kind]) { const A = await make(id.split('/')[0], id.split('/')[1]); A.root.scale.setScalar(k); A.root.position.set(x, y ?? S.ground(x, z), z); A.root.rotation.y = yaw; for (let i = 0; i < 10; i++) A.step?.(1 / 30, i / 30); S.scene.add(A.root); A.root.updateMatrixWorld(true); }
}
