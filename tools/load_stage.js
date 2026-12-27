// The two pictures one sees while something loads, built in the real street out of the real things (tools/load_scenes.mjs calls this, inside the page street.html?title=1): Santa waiting at the bus stop, Santa dragging the sack home.
// Each in three stages from the same camera, because a loading picture must not show what the player has not met yet (Colin, Dec 26): 1 = he alone, a quiet sack; 2 = the toys are loose: something pushes against the cloth, yellow eyes far back; 3 = Roger is with him, toys look out.
//   const s = await stage('stop' | 'drag', 1 | 2 | 3);     s.before() right before the picture is drawn (sign, lamps, hands)     s.marks: points in the street whose place is printed     s.more: { f, sack }: what to switch for the pieces that lie over the picture
import * as T from 'three';
import { U, bakeShadow, materials } from '../pieces/corner/look.js';
import { Build } from '../pieces/corner/build.js';
import { AT, YAW } from '../pieces/corner/title/data.js';
import { clearWires } from '../pieces/corner/title/sign.js';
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
  // the shelter stands along the left kerb, open to the road (Colin, Dec 26: "I wish there was a little tilt, more perspective ... I don't like how they're both facing perfectly"). Everything in it is said from the shelter: along = towards the far end, out = towards the road, up. car: where it comes from, beam: how its light rakes over the road
  stop: { night: 1, wet: -1.4, at: [-2.35, -3.6, 1.0], sign: [-3.36, 2.60, -6.5, .22, .65, -.10], him: [-.72, .30], turn: .42, lean: -.30, nod: .22, elf: [.92, .33, -.35], fold: [.30, .55, -.42], sack: [.05, 1.75], bulge: [.12, .06, .30, .20, .17], shift: [0, 0, 0], fill: 1, long: 1.3, low: .90, car: [.75, -17, .04], rake: [-2.4, .9, 12],
    boot: [-1.2, .20, .78], sole: .72, splay: [-.30, .5], other: [-.55, .13, .66], rest: [-1.17, .50, .14], milk: [-.46, .36, .72], see: .30,
    lamps: [[-1.35, 1.75, -2.6, 1.7, [1.12, 1.02, .80]], [-1.0, .35, -1.6, 1.5, RED], [-1.35, .75, -4.7, 1.25, YEL], [.6, .25, -7.5, 3.4, YEL]] },
  drag: { night: 1, wet: -.7, sign: [-1.62, 2.15, -7.6, .2, .66, -.05], him: [-.62, -3.0], yaw: -.34, elf: [.52, -3.05, -.12], bulge: [.1, .1, .3, .22, .2], step: .25, bottle: [-.50, .74, .34], fill: 1,
    lamps: [[-.8, 1.9, -1.9, 1.5, [1.14, 1.0, .80]], [-.9, .3, -1.9, 1.9, RED], [.6, .3, -3.6, 2.2, YEL], [-.4, 2.8, -7.4, 3.2, RED]] },
};
export async function stage(kind, n) {
  const C = window.CORNER, { S, H } = C, G = window.TITLE, D = SET[kind], P = H.P, B = H.B, M = H.M, todo = []; window.FREE = 1; G.still = true; G.C.ease(0); G.C.stuff.visible = false; S.man.visible = false; for (const h of S.hunts || []) h.A.root.visible = false;
  G.letter('SHIFT', 3, 0);
  // the sign stands where the picture needs it, as large as it needs it
  const g = G.G.group, base = new T.Matrix4().makeRotationY(YAW).setPosition(...AT).invert(), to = new T.Matrix4();
  const sign = () => { const [sx, sy, sz, sr, sk, tilt = 0] = D.sign; to.compose(V(sx, sy, sz), new T.Quaternion().setFromEuler(new T.Euler(0, sr, tilt)), V(sk, sk, sk)).multiply(base); g.matrixAutoUpdate = false; g.matrix.copy(to); g.matrixWorldNeedsUpdate = true; g.updateMatrixWorld(true); g.visible = true; for (const o of g.children) { o.visible = true; o.frustumCulled = false; } U.uTB.value.set(sx, D.wet, sz, sr); };
  // its light in the wet road: as wide as the sign is here, and moved up (D.wet) until it lies in front of them
  { const m = S.road.material, a = 'h.x*cos(uTB.w)-h.z*sin(uTB.w)', f = m.fragmentShader.replace(a, `(${a})/${D.sign[4].toFixed(2)}`); if (f === m.fragmentShader) console.log('the road mirrors differently now: load_stage.js'); m.fragmentShader = f; m.needsUpdate = true; }
  // it stands higher than in the street: the snow at the foot of its posts would hang in the air
  { const p = V(), far = [[-2.72, -.32], [2.62, -.32]]; g.traverse(m => { const A = m.geometry?.attributes, a = A?.position || A?.a; if (!m.isMesh || !A?.position || m.geometry.index) return; for (let i = 0; i < a.count; i += 3) { let off = 0; for (let k = 0; k < 3; k++) { p.fromBufferAttribute(a, i + k).applyMatrix4(base); if (p.y < 1.05 && far.every(([x, z]) => Math.hypot(p.x - x, p.z - z) > .235)) off++; } if (off) for (let k = 0; k < 3; k++) a.setXYZ(i + k, 0, -99, 0); } a.needsUpdate = true; }); }
  const lamps = () => D.lamps.forEach(([x, y, z, r, c], i) => { U.uP.value[2 + i].set(x, y, z, r); U.uC.value[2 + i].set(...c); });
  const CL = clasp(B), R = rig(B), run = async (s, f) => { for (let i = 0; i < s * 30; i++) { f?.(i / 30); C.step(1 / 30, true); if (i % 4 === 0) await wait(); } };
  const put = (x, z, yaw, y = S.ground(x, z)) => { P.pos.set(x, y, z); P.y = y; P.yv = 0; P.vel.set(0, 0, 0); P.yaw = yaw; };
  // the bottle, with or without the paper bag round it
  const { bottle } = flask(B), milk = new T.Group(); milk.add(bottle); if (kind === 'stop') milk.scale.setScalar(1.3); S.scene.add(milk);
  if (kind === 'stop') { const W = new Build(), nn = 13, pos = [], ix = [], rows = [[.0, .078], [.05, .088], [.13, .092], [.20, .086], [.235, .098], [.262, .106]]; rows.forEach(([y, r], j) => { for (let i = 0; i <= nn; i++) { const a = i / nn * 6.2832, q = r * (1 + (i % 2 ? .07 : -.05) * (j > 2 ? 1.5 : 1)); pos.push(Math.cos(a) * q, y + (j > 3 ? (i * 7 % 5 - 2) * .007 : 0), Math.sin(a) * q); } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nn; i++) { const p = j * (nn + 1) + i, q = p + nn + 1; ix.push(p, q, p + 1, p + 1, q, q + 1); } const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); b.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); b.setIndex(ix); b.computeVertexNormals(); W.add(b, { c: 0xb08a58, t: 'none', ink: .004, ang: 12, hull: 0 }); milk.add(...W.meshes(materials())); }
  // the sack hangs itself behind whatever pose he has by then, so it comes last
  let K; const bag = async () => { K = window.SACK || await sack(S, H, { fill: D.fill, state: kind === 'drag' ? 'drag' : 'down', at: D.sack, hand: 'Left' }); };
  const elf = n === 3 && kind === 'stop' ? await body(S.scene, 'elf') : null;
  const marks = {};
  if (kind === 'stop') {
    const [ax, az, ak] = D.at, y0 = S.ground(ax + .9, az), W = (al, up, out) => V(ax + out * ak, y0 + up, az - al * ak), dir = (al, up, out) => V(out, up, -al).normalize();
    const A = await make('street', 'bus_stop', { open: 1 }); A.root.scale.set(ak * D.long, ak * D.low, ak); A.root.position.set(ax, y0, az); A.root.rotation.y = Math.PI / 2; S.scene.add(A.root); A.root.updateMatrixWorld(true); for (const l of A.lights) l.k = 1;
    // he sprawls: hips at the front of the bench, his back against the sheet metal, one boot far out towards us, the other one flat; one arm over the end of the bench, the bottle in the other hand on his belly; he looks down the road, where the bus does not come from
    const s = await sitting(M, 'sit_stool'), /* the foot as it stands in the bind pose, turned by y, its toes lifted by x */ flat0 = side => { const k = B.skin.skeleton, i = k.bones.indexOf(B.bones['mixamorig_' + side + 'Foot']); return new T.Quaternion().setFromRotationMatrix(k.boneInverses[i].clone().invert()); }, sole = (side, y, x) => new T.Quaternion().setFromEuler(new T.Euler(-x, y, 0, 'YXZ')).multiply(flat0(side)), yaw = Math.PI / 2 - D.turn;
    /* from the first pose of the clip, always the same: the mixer writes only what has changed, so a turn on top of a turn would add up */ const first = {}, turn = (n, a, b) => { const o = B.bones['mixamorig_' + n]; o.quaternion.copy(first[n] ||= o.quaternion.clone()); if (b) o.rotateX(b); o.rotateY(a); o.updateMatrixWorld(true); };
    M.pose = dt => { CL.loose(); s.sit(dt); const h = W(D.him[0], 0, D.him[1]); B.root.position.set(h.x, y0 - .32 + .02, h.z); B.root.rotation.set(0, yaw, 0); B.root.updateMatrixWorld(true); turn('Hips', 0, D.lean);
      R.foot('Right', W(...D.boot), { turn: sole('Right', yaw + D.splay[0], D.sole), free: true }); R.foot('Left', W(...D.other), { turn: sole('Left', yaw + D.splay[1], 0), free: true });
      const m = W(...D.milk); milk.position.copy(m); milk.rotation.set(0, yaw, -.22); milk.updateMatrixWorld(true);
      R.hand('Left', V(.02, .10, .115).applyMatrix4(milk.matrixWorld), { at: 'palm', palm: dir(.1, 0, -1), fingers: dir(-1, .1, .1), free: true });
      R.hand('Right', W(...D.rest), { at: 'palm', palm: dir(.7, 0, -.7), fingers: dir(-.15, -1, .1), free: true });
      turn('Neck', D.see * .45, D.nod * .5); turn('Head', D.see * .55, D.nod * .5); };
    window.BP = () => ['Hips','RightUpLeg','RightLeg','RightFoot','RightToeBase','LeftLeg','LeftFoot','Head','Spine2'].map(n => n + ' ' + V().setFromMatrixPosition(B.bones['mixamorig_' + n].matrixWorld).toArray().map(x => x.toFixed(2)).join()).join(' | ') + ' boot ' + W(...D.boot).toArray().map(x => x.toFixed(2)); const hs = W(...[D.him[0], 0, D.him[1]]); put(hs.x, hs.z, yaw, y0); D.sack = [ax + D.sack[0], az + D.sack[1]]; await bag(); await run(3); console.log(window.BP()); marks.lap = milk.position.toArray();
    if (elf) { const m = { mix: new T.AnimationMixer(elf.model), act: {}, D: {}, sit: 'elf/' }, e = await sitting(m, 'sit_beside'); e.setEffectiveWeight(1); m.mix.update(0); const at = W(D.elf[0], 0, D.elf[1]), ey = Math.PI / 2 - D.elf[2] * -1; elf.root.position.set(at.x, y0 - .56, at.z); elf.root.rotation.y = ey; elf.root.updateMatrixWorld(true);
      // arms folded, turned to the road, his eyes back to that one
      const E = elf.bones, R2 = rig(elf), P2 = n => V().setFromMatrixPosition(E['mixamorig_' + n].matrixWorld), f = V(Math.sin(ey), 0, Math.cos(ey)), l = V(Math.cos(ey), 0, -Math.sin(ey)), c = P2('Spine2'), k = P2('LeftArm').distanceTo(P2('RightArm'));
      for (const [side, w, up] of [['Left', -1, .02], ['Right', 1, -.06]]) R2.hand(side, c.clone().addScaledVector(l, w * k * D.fold[0]).addScaledVector(f, k * D.fold[1] + (w > 0 ? .04 : 0)).add(V(0, up + k * D.fold[2], 0)), { at: 'palm', palm: f.clone().negate(), fingers: l.clone().multiplyScalar(w).add(V(0, .15, 0)), pole: V(0, -.3, 0), free: true });
      for (const [n, a] of [['Neck', .20], ['Head', .30]]) { const o = E['mixamorig_' + n]; o.rotateY(a); o.updateMatrixWorld(true); } elf.root.updateMatrixWorld(true); marks.elf = P2('Hips').toArray(); marks.elfhead = P2('Head').toArray(); }
    // the wrong car comes: two headlights, far down the road, their light flat over the wet road and in the falling snow
    { const [cx, cz, cy] = D.car, C1 = await make('cars', 'van'), g1 = S.ground(cx, cz), L = new Build(), H1 = .92, X = .80; C1.root.position.set(cx, g1, cz - 1.6); C1.root.rotation.y = cy; for (const l of C1.lights) l.k = 1; S.scene.add(C1.root); C1.root.updateMatrixWorld(true);
      const disc = (x, y, z, r, c) => L.poly(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * 6.2832; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }), { free: 1, c, e: 1, ink: 0 }); for (const s of [-1, 1]) { disc(cx + s * X, g1 + H1, cz + .9, .23, 0xf2b84a); disc(cx + s * X, g1 + H1, cz + .92, .15, 0xfff3c4); }
      for (const m of L.meshes(materials())) { m.userData.keep = 1; S.scene.add(m); }
      const glow = (pts, o, z) => { const h = new T.BufferGeometry(), v = []; for (let i = 1; i < pts.length - 1; i++) v.push(...pts[0], ...pts[i], ...pts[i + 1]); h.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); const m = new T.Mesh(h, new T.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: o, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false, fog: false })); m.renderOrder = 6; m.userData.keep = 1; m.frustumCulled = false; S.scene.add(m); };
      const ring = (x, r) => Array.from({ length: 19 }, (_, i) => { const a = i / 18 * 6.2832, q = r * (1 + .06 * Math.sin(i * 5.1)); return [x + Math.cos(a) * q, g1 + H1 + Math.sin(a) * q, cz + 1]; });
      for (const s of [-1, 1]) { const x = cx + s * X; glow(ring(x, .42), .45); glow(ring(x, .85), .20); for (const [w, o] of [[1, .04], [.5, .05]]) glow([[x, g1 + H1 + .12, cz + 1], [x + D.rake[0] - w * 1.2, D.rake[1] + w * .5, cz + D.rake[2]], [x + D.rake[0] + w * .3, .05, cz + D.rake[2]], [x, g1 + H1 - .12, cz + 1]], o); }
      const r = U.uR.value, q = U.uRC.value; [[cx - X, .35], [cx + X, .35]].forEach(([x, w], i) => { r[9 + i].set(x, cz + .9, .3, w); q[9 + i].set(1.0, .74, .30, 2.6); }); }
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
  window.STAGE = { D, T, P, M, bag: D.sack, K, milk, elf, C, B, R, CL };
  // where the small moving things belong: the foot of the dead F, the end of his cigar
  const spots = () => { const w = G.G.words[2], [, x0] = w.box[3], v = V(x0 + .78, -.50, .3).applyMatrix4(w.M).applyMatrix4(g.matrix), c = B.bones.cigar; c.updateWorldMatrix(true, false); return [v.toArray(), V().setFromMatrixPosition(c.matrixWorld).toArray()]; };
  return { bulge, spots, tube: on => G.letter('SHIFT', 3, on ? 1 : 0) || (G.v[G.G.ids.SHIFT[3]] = on ? 1 : 0), before() { U.uLine.value = .4; U.uNight.value = D.night || 0; sign(); lamps(); clearWires(G.G, g.matrixWorld, C.cam); for (const m of S.scene.children) if (m.geometry?.attributes.aK && !m.userData.keep || m.geometry?.attributes.ball) m.visible = false; /* puffs of snow, and the smoke of his cigar: that one moves, in wait.js */ for (const f of todo) f(); }, marks };
}

// who else is about: 2 = only eyes, far back in the dark; 3 = some come closer (the present and the gnome are left out: standing still they are black in large parts)
const EYES = { drag: [[.62, .42, -10.6, .055], [1.36, .62, -11, .06], [2.24, 1.0, -11, .06], [1.45, 1.0, -14, .06], [.66, .34, -15.5, .06], [2.13, .5, -18, .07], [-2.69, 1.5, -11, .06], [-3.6, .75, -9.0, .06], [3.3, .9, -9.6, .06]], stop: [] };
const TOYS = { drag: [['monsters/nutcracker_green', -1.62, -5.6, .30, .50], ['monsters/nutcracker', 1.50, -5.6, -.35, .42], ['junk/duck', -1.22, -2.75, .6, 1.4], ['monsters/nutcracker', -.55, -10.5, .1, .5]], stop: [] };
async function company(kind, n, S) {
  if (n > 1) { const B = new Build(); for (const [x, y, z, r] of EYES[kind]) { B.poly(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.2832, q = r * (3.3 + .5 * Math.sin(i * 2.4)); return [x + Math.cos(a) * q, y - r * .5 + Math.sin(a) * q * .92, z - .03]; }), { free: 1, c: 0x14201b, e: 1, ink: 0 }); for (const s of [-1, 1]) B.poly(Array.from({ length: 11 }, (_, i) => { const a = i / 10 * 6.2832; return [x + s * r * 1.35 + Math.cos(a) * r, y + Math.sin(a) * r * .8 * (s * Math.cos(a) < 0 && Math.sin(a) > 0 ? .55 : 1), z]; }), { free: 1, c: 0xffd23e, e: 1, ink: 0 }); } if (EYES[kind].length) for (const m of B.meshes(materials())) { m.userData.keep = 1; S.scene.add(m); } }
  if (n === 3) for (const [id, x, z, yaw, k, y] of TOYS[kind]) { const A = await make(id.split('/')[0], id.split('/')[1]); A.root.scale.setScalar(k); A.root.position.set(x, y ?? S.ground(x, z), z); A.root.rotation.y = yaw; for (let i = 0; i < 10; i++) A.step?.(1 / 30, i / 30); S.scene.add(A.root); A.root.updateMatrixWorld(true); }
}
