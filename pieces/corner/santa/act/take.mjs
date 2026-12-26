// node pieces/corner/santa/act/take.mjs : makes take.json, Santa taking a letter: reaches out (in his hand at HIT), reads the front, turns it over, puts it in his pocket. Same form as the blows, read by act.js.
// He stands as in his clip `calm`; the right hand goes through the places in KEYS, solved once here, never in the game. Metres, from the floor under him, z = where he looks, his right = -x. wrist, fing: where the fingers point, palm: where the palm looks.
import { createRequire } from 'module'; import http from 'http'; import { readFile, writeFile } from 'fs/promises'; import { join, dirname, extname } from 'path'; import { fileURLToPath } from 'url';
const pw = createRequire(import.meta.url)('playwright'), ME = dirname(fileURLToPath(import.meta.url)), ROOT = join(ME, '../../../..'), M = { '.html': 'text/html', '.js': 'text/javascript' };
const s = http.createServer(async (q, r) => { try { const f = new URL(q.url, 'http://x').pathname, b = await readFile(join(ROOT, f)); r.writeHead(200, { 'content-type': M[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => s.listen(0, '127.0.0.1', k));
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log('PAGE', e.message)); await p.goto(`http://127.0.0.1:${s.address().port}/street.html?shot=1&santa=${process.env.WHO || 2}&mail=0`); await p.waitForFunction(() => window.READY, null, { timeout: 60000 });
const K = { len: 4.1, fps: 30, keys: [
  { t: 0 },
  { t: .6, wrist: [-.13, .86, .33], fing: [.1, .02, 1], palm: [1, .35, 0], pinch: 0 },
  { t: .74, wrist: [-.13, .87, .32], fing: [.1, .04, 1], palm: [1, .35, 0], pinch: 1 },
  { t: 1.3, wrist: [-.17, 1.02, .40], fing: [.42, .80, .12], palm: [.25, .15, -1], pinch: 1 },
  { t: 2.0, wrist: [-.17, 1.03, .40], fing: [.42, .80, .12], palm: [.25, .15, -1], pinch: 1 },
  { t: 2.4, wrist: [-.15, 1.02, .39], fing: [.36, .82, .16], palm: [.65, -.25, .8], pinch: 1 },
  { t: 3.0, wrist: [-.15, 1.02, .39], fing: [.36, .82, .16], palm: [.65, -.25, .8], pinch: 1 },
  { t: 3.24, wrist: [-.25, 1.0, .25], fing: [.12, -.15, 1], palm: [1, -.35, .1], pinch: 1 },
  { t: 3.5, wrist: [-.33, .90, .06], fing: [.18, -1, .05], palm: [1, .15, 0], pinch: 1 },
  { t: 3.62, wrist: [-.33, .88, .05], fing: [.18, -1, .05], palm: [1, .15, 0], pinch: .4 },
  { t: 4.1 }],
  // head and neck, + = down, in turns of 1; look: towards the letter
  head: [[0, 0], [.5, .22], [.8, .20], [1.3, .16], [2.0, .16], [2.4, .20], [3.0, .20], [3.5, .05], [4.1, 0]] };
// WHO=3: the round one: everything further out from his belly, the pocket behind the bottles
if (process.env.WHO === '3') { const W = [, [-.16, .98, .46], [-.16, .99, .45], [-.20, 1.16, .50], [-.20, 1.17, .50], [-.18, 1.16, .49], [-.18, 1.16, .49], [-.42, 1.02, .30], [-.50, .90, .0], [-.50, .88, -.01]]; W.forEach((w, i) => { if (w) K.keys[i].wrist = w; }); K.three = [-.040, .074, -.028]; }
// WHO=elf: short arms, the letter just before his nose
if (process.env.WHO === 'elf') { const W = [, [-.12, .60, .27], [-.12, .61, .26], [-.13, .66, .27], [-.13, .67, .27], [-.12, .66, .27], [-.12, .66, .27], [-.27, .58, .20], [-.34, .47, .0], [-.34, .46, -.01]]; W.forEach((w, i) => { if (w) K.keys[i].wrist = w; }); K.three = [-.052, .139, .004]; K.tip = [-.112, .099, -.02]; }
const out = await p.evaluate(async K => {
  const T = await import('three'), B = CORNER.H.B, V = a => new T.Vector3(...a), Q = () => new T.Quaternion(), bone = n => B.bones['mixamorig_' + n], wq = o => o.getWorldQuaternion(Q()), wp = o => o.getWorldPosition(new T.Vector3()), sm = x => x * x * (3 - 2 * x);
  B.root.position.set(0, 0, 0); B.root.rotation.set(0, 0, 0); B.model.position.set(0, 0, 0); B.model.rotation.set(0, 0, 0); const mix = new T.AnimationMixer(B.model), a = mix.clipAction(B.clips.find(c => c.name === 'calm').clone()); a.play(); a.time = 0; mix.update(0); B.root.updateMatrixWorld(true);
  const names = Object.keys(B.bones).filter(n => /^mixamorig_/.test(n) && !/Left(Shoulder|Arm|ForeArm|Hand)|_End|HatT/.test(n)), base = {}; for (const n of names) base[n] = B.bones[n].quaternion.clone(); const hips = bone('Hips').position.toArray(), FR = {}; B.skin.skeleton.bones.forEach((o, i) => { if (/RightHand(Index|Middle|Ring|Pinky)\d/.test(o.name)) { if (o.userData.open) { FR[o.name] = o.userData.open.clone(); return; } const I = B.skin.skeleton.boneInverses, j = B.skin.skeleton.bones.indexOf(o.parent), m = I[j].clone().multiply(I[i].clone().invert()), q = Q(); m.decompose(new T.Vector3(), q, new T.Vector3()); FR[o.name] = q; } });
  const set = (o, w) => { o.quaternion.copy(wq(o.parent).invert().multiply(w)); o.updateMatrixWorld(true); }, aim = (o, ch, to) => { const x = wp(o); set(o, Q().setFromUnitVectors(wp(ch).sub(x).normalize(), to.clone().sub(x).normalize()).multiply(wq(o))); };
  const U = bone('RightArm'), L = bone('RightForeArm'), H = bone('RightHand'), w0 = wp(H), q0 = wq(H), e0 = wp(L), rel0 = L.quaternion.clone(), tw = []; let far = 0;
  const face = k => { const y = V(k.fing).normalize(), z = V(k.palm).negate(); z.addScaledVector(y, -z.dot(y)).normalize(); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z)); };
  const keys = K.keys.map(k => ({ t: k.t, w: k.wrist ? V(k.wrist) : w0.clone(), q: k.fing ? face(k) : q0.clone(), on: k.wrist ? 1 : 0, pinch: k.pinch || 0 })), N = Math.round(K.len * K.fps), tr = Object.fromEntries(names.map(n => [n, []])), hp = [], relH = L.getWorldQuaternion(Q()).invert().multiply(q0);
  for (let i = 0; i <= N; i++) { const t = i / K.fps; for (const n of names) B.bones[n].quaternion.copy(base[n]); B.root.updateMatrixWorld(true); let j = 0; while (j < keys.length - 2 && t >= keys[j + 1].t) j++; const A = keys[j], C = keys[j + 1], u = sm(Math.min(1, Math.max(0, (t - A.t) / (C.t - A.t))));
    let h = 0; for (let m = 0; m < K.head.length - 1; m++) { const [x, y] = K.head[m], [x1, y1] = K.head[m + 1]; if (t >= x && t <= x1) h = y + (y1 - y) * sm((t - x) / (x1 - x)); } for (const [n, k] of [['Spine2', .25], ['Neck', .6], ['Head', .9]]) set(bone(n), Q().setFromAxisAngle(V([1, 0, 0]), h * k).multiply(wq(bone(n))));
    const w = A.w.clone().lerp(C.w, u), q = A.q.clone().slerp(C.q, u), on = A.on + (C.on - A.on) * u, pinch = A.pinch + (C.pinch - A.pinch) * u; w.y += Math.sin(u * Math.PI) * (A.on !== C.on ? .03 : 0);
    const s = wp(U), l1 = s.distanceTo(wp(L)), l2 = wp(L).distanceTo(wp(H)), d = w.clone().sub(s), D = Math.min(d.length(), (l1 + l2) * .99); far = Math.max(far, d.length() - D); d.normalize(); const rest = e0.clone().sub(s).normalize(), pole = V([-.75, -.75, -.25]).normalize().lerp(rest, 1 - on); pole.addScaledVector(d, -pole.dot(d)).normalize(); const x = (D * D + l1 * l1 - l2 * l2) / (2 * D), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), end = s.clone().addScaledVector(d, D);
    if (on > .001) { aim(U, L, s.clone().addScaledVector(d, x).addScaledVector(pole, y)); aim(L, H, end); }
    // half of the hand's turn about its own length is the forearm's
    { const r = relH.clone().invert().multiply(wq(L).invert().multiply(q)); let a = 2 * Math.atan2(r.y, r.w); a = Math.atan2(Math.sin(a), Math.cos(a)); tw.push(Math.round(a * 57.3)); const ax = wp(H).sub(wp(L)).normalize(); set(L, Q().setFromAxisAngle(ax, a * .5 * on).multiply(wq(L))); set(H, q); }
    // K.three: the letter lies on index and middle finger, both nearly straight, the thumb on top of it, the other two closed out of its way
    for (const n in FR) { const j = +n.slice(-1), c = !K.three ? [0, .42, .30, .22] : /Index|Middle/.test(n) ? [0, .06, .08, .06] : [0, .55, .60, .40], g = Q().copy(FR[n]).multiply(Q().setFromAxisAngle(V([1, 0, 0]), -(.10 + pinch * c[j]))); B.bones[n].quaternion.slerp(g, on); }
    if (K.three) { const o = bone('RightHandThumb1'); o.quaternion.slerp(Q().setFromUnitVectors((K.tip ? V(K.tip) : bone('RightHandThumb2').position.clone().applyQuaternion(o.userData.rest)).normalize(), V(K.three).normalize()).multiply(o.userData.rest), pinch * on); }
    for (const n of names) tr[n].push(...B.bones[n].quaternion.toArray()); hp.push(...hips); }
  for (const n in tr) { const v = tr[n]; for (let i = 4; i < v.length; i += 4) if (v[i] * v[i - 4] + v[i + 1] * v[i - 3] + v[i + 2] * v[i - 2] + v[i + 3] * v[i - 1] < 0) for (let j = 0; j < 4; j++) v[i + j] *= -1; tr[n] = v.map(x => +x.toFixed(4)); }
  return { info: { rest: w0.toArray(), out_of_reach: far, twist: tw.filter((_, i) => i % 5 === 0) }, clip: { fps: K.fps, frames: N + 1, hips: hp.map(x => +x.toFixed(4)), tr } };
}, K);
console.log(JSON.stringify(out.info), Object.keys(out.clip.tr).length, 'bones', out.clip.frames, 'frames'); await writeFile(join(ME, { 3: 'three', elf: 'elf' }[process.env.WHO] || '', 'take.json'), JSON.stringify(out.clip)); await b.close(); s.close();
