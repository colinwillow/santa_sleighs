// node assets/cars/fly/bake.mjs : makes sit.json, Santa sitting in the sleigh with both hands on its levers. Source: v1/models/anims/Sitting_Idle_3.glb (Mixamo), never changed.
// Body and head turn as in the clip (BODY = how much of its movement); arms and legs are set once per frame to fixed places, so they are as calm as the clip. Numbers: the sleigh's own axes, metres.
import { createRequire } from 'module'; import http from 'http'; import { readFile, writeFile } from 'fs/promises'; import { join, dirname, extname } from 'path'; import { fileURLToPath } from 'url';
const pw = createRequire(import.meta.url)('playwright'), ME = dirname(fileURLToPath(import.meta.url)), ROOT = join(ME, '../../..'), M = { '.html': 'text/html', '.js': 'text/javascript' };
const s = http.createServer(async (q, r) => { try { const f = new URL(q.url, 'http://x').pathname, b = await readFile(join(ROOT, f)); r.writeHead(200, { 'content-type': M[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => s.listen(0, '127.0.0.1', k));
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log('PAGE', e.message)); await p.goto(`http://127.0.0.1:${s.address().port}/street.html?shot=1&santa=1`); await p.waitForFunction(() => window.READY, null, { timeout: 60000 });
const out = await p.evaluate(async () => {
  const T = await import('three'), { GLTFLoader } = await import('/vendor/GLTFLoader.js'), g = await new GLTFLoader().loadAsync('/v1/models/anims/Sitting_Idle_3.glb'), Q = () => new T.Quaternion(), V = (x, y, z) => new T.Vector3(x, y, z);
  const FPS = 10, BODY = { Spine: .8, Neck: .8, Head: .7 }, SEAT = V(0, 1.12, .04), HAND = s => V(s * .275, 1.262, .315), FOOT = s => V(s * .29, .70, .52);
  const B = CORNER.H.B, bone = n => B.bones['mixamorig_' + n]; B.skin.skeleton.pose(); B.root.position.set(0, 0, 0); B.root.rotation.set(0, 0, 0); B.model.position.set(0, 0, 0); B.model.rotation.set(0, 0, 0); B.root.updateMatrixWorld(true);
  const src = {}; g.scene.traverse(o => { src[o.name] = o; }); g.scene.updateMatrixWorld(true); const wq = o => o.getWorldQuaternion(Q()), wp = o => o.getWorldPosition(V()), names = []; B.model.traverse(o => { if (o.isBone && /^mixamorig_/.test(o.name) && !/_End|4$|HatT/.test(o.name)) names.push(o.name); });
  const s0 = {}, t0 = {}; for (const n of names) { if (src[n]) s0[n] = wq(src[n]).invert(); t0[n] = wq(B.bones[n]); }
  const mix = new T.AnimationMixer(g.scene), c = g.animations[0], a = mix.clipAction(c); a.play(); const N = Math.round(c.duration * FPS), tr = Object.fromEntries(names.map(n => [n, []])), hips = [];
  const set = (o, w) => { o.quaternion.copy(o.parent.getWorldQuaternion(Q()).invert().multiply(w)); o.updateMatrixWorld(true); };
  const aim = (o, ch, to) => { const x = wp(o), r = Q().setFromUnitVectors(wp(ch).sub(x).normalize(), to.clone().sub(x).normalize()); set(o, r.multiply(wq(o))); };
  const ik = (u, l, e, to, pole) => { const A = wp(u), L1 = A.distanceTo(wp(l)), L2 = wp(l).distanceTo(wp(e)), d = to.clone().sub(A), D = Math.min(d.length(), (L1 + L2) * .995), n = d.normalize(), x = (D * D + L1 * L1 - L2 * L2) / (2 * D), y = Math.sqrt(Math.max(0, L1 * L1 - x * x)), pl = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(); aim(u, l, A.clone().addScaledVector(n, x).addScaledVector(pl, y)); aim(l, e, A.clone().addScaledVector(n, D)); };
  // the clip's middle pose is thrown away for spine and head: he sits up behind his levers; only what moves round it stays
  const mean = {}, rot = []; for (let i = 0; i <= N; i++) { mix.setTime(Math.min(c.duration - 1e-4, i / FPS)); g.scene.updateMatrixWorld(true); const R = {}; for (const n of names) if (src[n]) R[n] = src[n].quaternion.clone(); rot.push(R); } for (const n of names) if (src[n]) { const q = Q(); for (const R of rot) { const k = R[n]; if (q.length() && q.dot(k) < 0) k.set(-k.x, -k.y, -k.z, -k.w); } mean[n] = rot[0][n].clone(); for (let i = 1; i < N; i++) mean[n].slerp(rot[i][n], 1 / (i + 1)); }
  const info = {};
  for (let i = 0; i <= N; i++) { const R = rot[i % N]; B.skin.skeleton.pose(); B.root.updateMatrixWorld(true); const hp = bone('Hips'), q = Q();
    hp.position.copy(hp.parent.worldToLocal(SEAT.clone())); hp.updateMatrixWorld(true);
    // leaning back a little into the bench, chest a little forward again, head level
    const lean = { Hips: -.04, Spine: .02, Spine1: .06, Spine2: .10, Neck: .05, Head: .02 };
    for (const n in lean) { const o = bone(n), w = Q().setFromAxisAngle(V(1, 0, 0), lean[n]).multiply(wq(o)), k = BODY[n.replace(/\d/, '')] || 0; set(o, w); if (k && src['mixamorig_' + n]) { const d = mean['mixamorig_' + n].clone().invert().multiply(R['mixamorig_' + n]); q.identity().slerp(d, k); o.quaternion.multiply(q); o.updateMatrixWorld(true); } }
    for (const [n, s] of [['Left', 1], ['Right', -1]]) { ik(bone(n + 'UpLeg'), bone(n + 'Leg'), bone(n + 'Foot'), FOOT(s), V(s * .35, 1, .2)); aim(bone(n + 'Foot'), bone(n + 'ToeBase'), FOOT(s).add(V(s * .05, .03, .3)));
      ik(bone(n + 'Arm'), bone(n + 'ForeArm'), bone(n + 'Hand'), HAND(s), V(s, -.75, -.15)); aim(bone(n + 'Hand'), bone(n + 'HandMiddle1'), HAND(s).add(V(-s * .02, -.035, .1)));
      // the back of the hand up, fingers round the bar
      const h = bone(n + 'Hand'), f = wp(bone(n + 'HandMiddle1')).sub(wp(h)).normalize(), across = wp(bone(n + 'HandIndex1')).sub(wp(bone(n + 'HandPinky1') || bone(n + 'HandRing1'))), want = V(-s, 0, 0); across.addScaledVector(f, -across.dot(f)).normalize(); want.addScaledVector(f, -want.dot(f)).normalize(); set(h, Q().setFromUnitVectors(across, want).multiply(wq(h)));
      const ax = V(1, 0, 0); for (const F of ['Index', 'Middle', 'Ring', 'Pinky']) for (const [j, t] of [[1, .95], [2, 1.15], [3, .7]]) { const o = bone(n + 'Hand' + F + j); if (o) set(o, Q().setFromAxisAngle(ax, t).multiply(wq(o))); }
    }
    for (const n of names) tr[n].push(...B.bones[n].quaternion.toArray().map(v => +v.toFixed(4))); hips.push(...hp.position.toArray().map(v => +v.toFixed(4))); if (!i) info.hand = wp(bone('LeftHand')).toArray().map(v => +v.toFixed(3)), info.head = wp(bone('Head')).toArray().map(v => +v.toFixed(3)), info.foot = wp(bone('LeftFoot')).toArray().map(v => +v.toFixed(3)); }
  return { info, clip: { name: 'sit', fps: FPS, frames: N + 1, hips, tr } };
});
console.log(JSON.stringify(out.info), Object.keys(out.clip.tr).length, 'bones', out.clip.frames, 'frames'); await writeFile(join(ME, 'sit.json'), JSON.stringify(out.clip)); await b.close(); s.close();
