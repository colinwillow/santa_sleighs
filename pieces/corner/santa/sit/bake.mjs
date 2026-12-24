// node pieces/corner/santa/sit/bake.mjs : makes sit_*.json, Santa sitting. Source: v1/models/anims/Sitting_Idle_3.glb (Mixamo), never changed.
// Body and head move as in the clip (BODY = how much of it); arms and legs are set once per frame to fixed places here, never in the game. Metres; +z = where he looks, y from the root (see sit.js).
// seat: his hips bone. hand, foot: left side, the right one mirrored. palm: 0 fists round a bar, 1 open hands lying on something. lean: + forward.
import { createRequire } from 'module'; import http from 'http'; import { readFile, writeFile } from 'fs/promises'; import { join, dirname, extname } from 'path'; import { fileURLToPath } from 'url';
const pw = createRequire(import.meta.url)('playwright'), ME = dirname(fileURLToPath(import.meta.url)), ROOT = join(ME, '../../../..'), M = { '.html': 'text/html', '.js': 'text/javascript' };
const s = http.createServer(async (q, r) => { try { const f = new URL(q.url, 'http://x').pathname, b = await readFile(join(ROOT, f)); r.writeHead(200, { 'content-type': M[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => s.listen(0, '127.0.0.1', k));
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log('PAGE', e.message)); await p.goto(`http://127.0.0.1:${s.address().port}/street.html?shot=1&santa=1`); await p.waitForFunction(() => window.READY, null, { timeout: 60000 });
const SITS = {
  sit_sleigh: { seat: [0, 1.12, .04], hand: [.275, 1.262, .315], foot: [.115, .80, .40], palm: 0, lean: 0 },
  sit_booth: { seat: [0, .57, 0], hand: [.265, .875, .40], foot: [.17, .195, .40], palm: 1, curl: .06, lean: .05, toe: -.20 },
  sit_stool: { seat: [0, .82, 0], hand: [.245, 1.02, .28], foot: [.20, .50, .42], palm: 1, curl: .3, lean: .03, toe: -.12 } };
for (const [name, SIT] of Object.entries(SITS)) {
const out = await p.evaluate(async ([name, SIT]) => {
  const T = await import('three'), { GLTFLoader } = await import('/vendor/GLTFLoader.js'), g = await new GLTFLoader().loadAsync('/v1/models/anims/Sitting_Idle_3.glb'), Q = () => new T.Quaternion(), V = (x, y, z) => new T.Vector3(x, y, z);
  const FPS = 10, BODY = { Spine: .8, Neck: .8, Head: .7 }, SEAT = V(...SIT.seat), at = a => s => V(s * a[0], a[1], a[2]), HAND = at(SIT.hand), FOOT = at(SIT.foot);
  const B = CORNER.H.B, bone = n => B.bones['mixamorig_' + n], over = [];
  // pose() leaves the bone above his hips in the packed file's units (scale .9, .8 m off): put it back, or he sits a metre too high
  for (let o = bone('Hips').parent; o && o !== B.model; o = o.parent) over.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
  const rest = () => { B.skin.skeleton.pose(); for (const [o, x, r, k] of over) { o.position.copy(x); o.quaternion.copy(r); o.scale.copy(k); } }; rest(); B.root.position.set(0, 0, 0); B.root.rotation.set(0, 0, 0); B.model.position.set(0, 0, 0); B.model.rotation.set(0, 0, 0); B.root.updateMatrixWorld(true);
  const src = {}; g.scene.traverse(o => { src[o.name] = o; }); g.scene.updateMatrixWorld(true); const wq = o => o.getWorldQuaternion(Q()), wp = o => o.getWorldPosition(V()), names = []; B.model.traverse(o => { if (o.isBone && /^mixamorig_/.test(o.name) && !/_End|4$|HatT/.test(o.name)) names.push(o.name); });
  const s0 = {}, t0 = {}; for (const n of names) { if (src[n]) s0[n] = wq(src[n]).invert(); t0[n] = wq(B.bones[n]); }
  const mix = new T.AnimationMixer(g.scene), c = g.animations[0], a = mix.clipAction(c); a.play(); const N = Math.round(c.duration * FPS), tr = Object.fromEntries(names.map(n => [n, []])), hips = [];
  const set = (o, w) => { o.quaternion.copy(o.parent.getWorldQuaternion(Q()).invert().multiply(w)); o.updateMatrixWorld(true); };
  const aim = (o, ch, to) => { const x = wp(o), r = Q().setFromUnitVectors(wp(ch).sub(x).normalize(), to.clone().sub(x).normalize()); set(o, r.multiply(wq(o))); };
  const ik = (u, l, e, to, pole) => { const A = wp(u), L1 = A.distanceTo(wp(l)), L2 = wp(l).distanceTo(wp(e)), d = to.clone().sub(A), D = Math.min(d.length(), (L1 + L2) * .995), n = d.normalize(), x = (D * D + L1 * L1 - L2 * L2) / (2 * D), y = Math.sqrt(Math.max(0, L1 * L1 - x * x)), pl = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(); aim(u, l, A.clone().addScaledVector(n, x).addScaledVector(pl, y)); aim(l, e, A.clone().addScaledVector(n, D)); };
  // the clip's middle pose is thrown away for spine and head: he sits up behind his levers; only what moves round it stays
  const mean = {}, rot = []; for (let i = 0; i <= N; i++) { mix.setTime(Math.min(c.duration - 1e-4, i / FPS)); g.scene.updateMatrixWorld(true); const R = {}; for (const n of names) if (src[n]) R[n] = src[n].quaternion.clone(); rot.push(R); } for (const n of names) if (src[n]) { const q = Q(); for (const R of rot) { const k = R[n]; if (q.length() && q.dot(k) < 0) k.set(-k.x, -k.y, -k.z, -k.w); } mean[n] = rot[0][n].clone(); for (let i = 1; i < N; i++) mean[n].slerp(rot[i][n], 1 / (i + 1)); }
  const info = {};
  for (let i = 0; i <= N; i++) { const R = rot[i % N]; rest(); B.root.updateMatrixWorld(true); const hp = bone('Hips'), q = Q();
    hp.position.copy(hp.parent.worldToLocal(SEAT.clone())); hp.updateMatrixWorld(true);
    // leaning back a little into the bench, chest a little forward again, head level
    const lean = { Hips: -.04, Spine: .02 + SIT.lean, Spine1: .06, Spine2: .10, Neck: .05, Head: .02 };
    for (const n in lean) { const o = bone(n), w = Q().setFromAxisAngle(V(1, 0, 0), lean[n]).multiply(wq(o)), k = BODY[n.replace(/\d/, '')] || 0; set(o, w); if (k && src['mixamorig_' + n]) { const d = mean['mixamorig_' + n].clone().invert().multiply(R['mixamorig_' + n]); q.identity().slerp(d, k); o.quaternion.multiply(q); o.updateMatrixWorld(true); } }
    for (const [n, s] of [['Left', 1], ['Right', -1]]) { ik(bone(n + 'UpLeg'), bone(n + 'Leg'), bone(n + 'Foot'), FOOT(s), V(s * .35, 1, .2)); aim(bone(n + 'Foot'), bone(n + 'ToeBase'), FOOT(s).add(V(s * .05, .03 + (SIT.toe || 0), .3)));
      ik(bone(n + 'Arm'), bone(n + 'ForeArm'), bone(n + 'Hand'), HAND(s), V(s, -.75, -.15)); aim(bone(n + 'Hand'), bone(n + 'HandMiddle1'), HAND(s).add(V(-s * (SIT.palm ? .035 : .02), SIT.palm ? -.02 : -.035, .1)));
      // the back of the hand up, fingers round the bar
      const h = bone(n + 'Hand'), f = wp(bone(n + 'HandMiddle1')).sub(wp(h)).normalize(), across = wp(bone(n + 'HandIndex1')).sub(wp(bone(n + 'HandPinky1') || bone(n + 'HandRing1'))), want = V(-s, 0, 0); across.addScaledVector(f, -across.dot(f)).normalize(); want.addScaledVector(f, -want.dot(f)).normalize(); set(h, Q().setFromUnitVectors(across, want).multiply(wq(h)));
      const ax = V(1, 0, 0); for (const F of ['Index', 'Middle', 'Ring', 'Pinky']) for (const [j, t] of [[1, .95], [2, 1.15], [3, .7]]) { const o = bone(n + 'Hand' + F + j); if (o) set(o, Q().setFromAxisAngle(ax, t * (SIT.curl ?? 1)).multiply(wq(o))); }
    }
    for (const n of names) tr[n].push(...B.bones[n].quaternion.toArray().map(v => +v.toFixed(4))); hips.push(...hp.position.toArray().map(v => +v.toFixed(4))); if (!i) info.hand = wp(bone('LeftHand')).toArray().map(v => +v.toFixed(3)), info.head = wp(bone('Head')).toArray().map(v => +v.toFixed(3)), info.foot = wp(bone('LeftFoot')).toArray().map(v => +v.toFixed(3)); }
  return { info, clip: { name, fps: FPS, frames: N + 1, hips, tr } };
}, [name, SIT]);
console.log(name, JSON.stringify(out.info), Object.keys(out.clip.tr).length, 'bones', out.clip.frames, 'frames'); await writeFile(join(ME, name + '.json'), JSON.stringify(out.clip)); }
await b.close(); s.close();
