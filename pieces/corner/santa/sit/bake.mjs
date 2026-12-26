// node pieces/corner/santa/sit/bake.mjs : makes sit_*.json, Santa sitting. Source: v1/models/anims/Sitting_Idle_3.glb (Mixamo), never changed.
// Body and head move as in the clip (BODY = how much of it); arms and legs are set once per frame to fixed places here, never in the game. Metres; +z = where he looks, y from the root (see sit.js).
// seat: his hips bone. hand, foot: left side, the right one mirrored. palm: 0 fists round a bar, 1 open hands lying on something. lean: + forward.
import { createRequire } from 'module'; import http from 'http'; import { readFile, writeFile } from 'fs/promises'; import { join, dirname, extname } from 'path'; import { fileURLToPath } from 'url';
const pw = createRequire(import.meta.url)('playwright'), ME = dirname(fileURLToPath(import.meta.url)), ROOT = join(ME, '../../../..'), M = { '.html': 'text/html', '.js': 'text/javascript' };
const s = http.createServer(async (q, r) => { try { const f = new URL(q.url, 'http://x').pathname, b = await readFile(join(ROOT, f)); r.writeHead(200, { 'content-type': M[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => s.listen(0, '127.0.0.1', k));
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log('PAGE', e.message)); await p.goto(`http://127.0.0.1:${s.address().port}/street.html?shot=1&santa=${process.env.WHO || 2}`); await p.waitForFunction(() => window.READY, null, { timeout: 60000 });
// one swig from a glass, in seconds. glass: where it stands (his right is -x), low: how far up he holds it, r: its radius there, high: its rim. The glass leads, the hand follows it.
const DRINK = { fps: 20, len: 3.8, glass: [-.13, 1.021, .37], low: .074, r: .050, high: .210, rim: .057, reach: [.0, .5], close: [.45, .65], lift: [.68, 1.3], tip: [1.15, 2.2], back: [2.3, 3.0], open: [3.05, 3.22], home: [3.15, 3.75] };
// WHO=3: the round one. He sits further back, hands wider and further out, round his belly
const THREE = {
  sit_sleigh: { seat: [0, 1.12, -.06], hand: [.33, 1.262, .36], foot: [.19, .80, .36], palm: 0, lean: 0 },
  sit_booth: { seat: [0, .57, -.10], hand: [.33, .875, .42], foot: [.24, .21, .34], palm: 1, curl: .06, lean: .02, toe: -.20 },
  sit_stool: { seat: [0, .82, 0], hand: [.36, 1.0, .30], foot: [.26, .50, .38], palm: 1, curl: .3, lean: .0, toe: -.12 },
  sit_counter: { seat: [0, .82, -.17], hand: [.41, 1.085, .45], pole: [1, -.35, -.05], foot: [.20, .33, .20], palm: 1, curl: .16, lean: -.02, toe: -.10 } };
// WHO=elf: half as tall, so he sits on the very edge, leans to reach what is before him, and his feet hang in the air. sit_beside: a passenger, fists on his belly. mouth: his head bone stands on its head
const ELF = {
  sit_sleigh: { seat: [0, 1.13, .27], hand: [.24, 1.29, .52], foot: [.12, .92, .52], palm: 0, lean: .26, toe: .06 },
  sit_beside: { seat: [0, 1.13, .02], hand: [.17, 1.33, .24], foot: [.12, .93, .28], palm: 1, curl: .8, lean: -.04, toe: .08 },
  // hat: both fists at the rim of his hat, pulling it down over his ears
  sit_hat: { seat: [0, 1.11, .02], hand: [.215, 1.60, .00], foot: [.12, .95, .29], palm: 0, curl: .9, lean: .10, toe: .16, hat: 1 },
  sit_booth: { seat: [0, .52, .10], hand: [.22, .885, .42], foot: [.12, .32, .36], palm: 1, curl: .06, lean: .10, toe: .02 },
  sit_stool: { seat: [0, .88, 0], hand: [.21, 1.08, .22], foot: [.13, .67, .26], palm: 1, curl: .3, lean: .02, toe: -.04 },
  sit_counter: { seat: [0, .88, .07], hand: [.23, 1.085, .36], foot: [.13, .67, .33], palm: 1, curl: .16, lean: .16, toe: -.04 } };
const SITS = {
  sit_sleigh: { seat: [0, 1.12, .04], hand: [.275, 1.262, .315], foot: [.115, .80, .40], palm: 0, lean: 0 },
  sit_booth: { seat: [0, .57, 0], hand: [.265, .875, .40], foot: [.17, .195, .40], palm: 1, curl: .06, lean: .05, toe: -.20 },
  sit_stool: { seat: [0, .82, 0], hand: [.245, 1.02, .28], foot: [.20, .50, .42], palm: 1, curl: .3, lean: .03, toe: -.12 },
  // at the diner's counter (assets/diner/things.js: near edge .31 in front of the middle of the stool, top 1.021, foot rail .20 high, .28 in front)
  sit_counter: { seat: [0, .82, 0], hand: [.27, 1.085, .335], foot: [.13, .315, .20], palm: 1, curl: .16, lean: .07, toe: -.10 } };
const OWN = { 3: 'three', elf: 'elf' }[process.env.WHO] || '';
if (OWN) Object.assign(SITS, OWN === 'elf' ? ELF : THREE); if (OWN === 'elf') Object.assign(DRINK, { mouth: [-.02, -.005, -.165], glass: [-.12, 1.021, .40] });
SITS.sit_counter_drink = { ...SITS.sit_counter, drink: DRINK };
const only = process.argv.slice(2);
for (const [name, SIT] of Object.entries(SITS).filter(e => !only.length || only.includes(e[0]))) {
const out = await p.evaluate(async ([name, SIT]) => {
  const T = await import('three'), { GLTFLoader } = await import('/vendor/GLTFLoader.js'), g = await new GLTFLoader().loadAsync('/v1/models/anims/Sitting_Idle_3.glb'), Q = () => new T.Quaternion(), V = (x, y, z) => new T.Vector3(x, y, z);
  const DK = SIT.drink, FPS = DK ? DK.fps : 10, BODY = { Spine: .8, Neck: .8, Head: .7 }, SEAT = V(...SIT.seat), at = a => s => V(s * a[0], a[1], a[2]), HAND = at(SIT.hand), FOOT = at(SIT.foot);
  const B = CORNER.H.B, bone = n => B.bones['mixamorig_' + n], over = [];
  // pose() leaves the bone above his hips in the packed file's units (scale .9, .8 m off): put it back, or he sits a metre too high
  for (let o = bone('Hips').parent; o && o !== B.model; o = o.parent) over.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
  const rest = () => { B.skin.skeleton.pose(); for (const [o, x, r, k] of over) { o.position.copy(x); o.quaternion.copy(r); o.scale.copy(k); } }; rest(); B.root.position.set(0, 0, 0); B.root.rotation.set(0, 0, 0); B.model.position.set(0, 0, 0); B.model.rotation.set(0, 0, 0); B.root.updateMatrixWorld(true);
  const src = {}; g.scene.traverse(o => { src[o.name] = o; }); g.scene.updateMatrixWorld(true); const wq = o => o.getWorldQuaternion(Q()), wp = o => o.getWorldPosition(V()), names = []; B.model.traverse(o => { if (o.isBone && /^mixamorig_/.test(o.name) && !/_End|4$|HatT/.test(o.name)) names.push(o.name); });
  const FR = {}; for (const F of ['Index', 'Middle', 'Ring', 'Pinky']) for (const j of [1, 2, 3]) { const o = bone('RightHand' + F + j); if (o) FR['Right' + F + j] = o.quaternion.clone(); } const s0 = {}, t0 = {}; for (const n of names) { if (src[n]) s0[n] = wq(src[n]).invert(); t0[n] = wq(B.bones[n]); }
  const mix = new T.AnimationMixer(g.scene), c = g.animations[0], a = mix.clipAction(c); a.play(); const N = Math.round((DK ? DK.len : c.duration) * FPS), tr = Object.fromEntries(names.map(n => [n, []])), hips = [];
  const set = (o, w) => { o.quaternion.copy(o.parent.getWorldQuaternion(Q()).invert().multiply(w)); o.updateMatrixWorld(true); };
  const aim = (o, ch, to) => { const x = wp(o), r = Q().setFromUnitVectors(wp(ch).sub(x).normalize(), to.clone().sub(x).normalize()); set(o, r.multiply(wq(o))); };
  const ik = (u, l, e, to, pole) => { const A = wp(u), L1 = A.distanceTo(wp(l)), L2 = wp(l).distanceTo(wp(e)), d = to.clone().sub(A), D = Math.min(d.length(), (L1 + L2) * .995), n = d.normalize(), x = (D * D + L1 * L1 - L2 * L2) / (2 * D), y = Math.sqrt(Math.max(0, L1 * L1 - x * x)), pl = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(); aim(u, l, A.clone().addScaledVector(n, x).addScaledVector(pl, y)); aim(l, e, A.clone().addScaledVector(n, D)); };
  // the clip's middle pose is thrown away for spine and head: he sits up behind his levers; only what moves round it stays
  const mean = {}, rot = []; for (let i = 0; i <= Math.round(c.duration * 10); i++) { mix.setTime(Math.min(c.duration - 1e-4, i / 10)); g.scene.updateMatrixWorld(true); const R = {}; for (const n of names) if (src[n]) R[n] = src[n].quaternion.clone(); rot.push(R); } for (const n of names) if (src[n]) { const q = Q(); for (const R of rot) { const k = R[n]; if (q.length() && q.dot(k) < 0) k.set(-k.x, -k.y, -k.z, -k.w); } mean[n] = rot[0][n].clone(); for (let i = 1; i < rot.length - 1; i++) mean[n].slerp(rot[i][n], 1 / (i + 1)); }
  const info = {}, ramp = (x, [a, b]) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, GRIPY = .115; let held = null;
  // the right hand of a swig: rest -> beside the glass -> round it -> the glass to his lips, tipped -> back. Returns wrist, turn of the hand, how far the fingers are closed
  const swig = (t, wr0, q0, head) => { const up0 = ramp(t, DK.lift) * (1 - ramp(t, DK.back)), tp = ramp(t, DK.tip) * (1 - ramp(t, [DK.back[0] - .25, DK.back[0] + .3])), th = (.35 * up0 + 1.25 * tp) * 1, up = V(0, Math.cos(th), -Math.sin(th)), near = V(0, -Math.sin(th), -Math.cos(th));
    const stand = V(...DK.glass), lips = head.localToWorld(V(...(DK.mouth || [0, -.075, .175]))).addScaledVector(up, -DK.high).addScaledVector(near, -DK.rim), base = stand.clone().lerp(lips, up0); base.z += Math.sin(up0 * Math.PI) * .03;
    const phi = .55 + .55 * up0, y = V(Math.sin(phi), 0, Math.cos(phi)).applyAxisAngle(V(1, 0, 0), -th), x = up.clone().negate(), z = x.clone().cross(y), qg = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
    const wide = (1 - ramp(t, DK.close)) + ramp(t, DK.open), wr = base.clone().addScaledVector(up, DK.low).addScaledVector(y, -GRIPY).addScaledVector(z, DK.r + .020 + .035 * wide), k = ramp(t, DK.reach) * (1 - ramp(t, DK.home)), off = V(-.02, .035, -.03).multiplyScalar(Math.sin(k * Math.PI));
    held = { base, up }; return { wr: wr0.clone().lerp(wr, k).add(off), q: q0.clone().slerp(qg, k), k, grip: ramp(t, DK.close) * (1 - ramp(t, DK.open)), up0, tp }; };
  for (let i = 0; i <= N; i++) { const R = rot[DK ? 0 : i % N], t = i / FPS, look = DK ? ramp(t, [.05, .45]) * (1 - ramp(t, [.7, 1.1])) + .7 * ramp(t, [2.4, 2.8]) * (1 - ramp(t, [3.1, 3.6])) : 0, tip = DK ? ramp(t, DK.tip) * (1 - ramp(t, [DK.back[0] - .25, DK.back[0] + .3])) : 0; rest(); B.root.updateMatrixWorld(true); const hp = bone('Hips'), q = Q();
    hp.position.copy(hp.parent.worldToLocal(SEAT.clone())); hp.updateMatrixWorld(true);
    // leaning back a little into the bench, chest a little forward again, head level
    const lean = { Hips: -.04, Spine: .02 + SIT.lean, Spine1: .06, Spine2: .10, Neck: .05 + .10 * look - .16 * tip, Head: .02 + .14 * look - .26 * tip }; if (DK) { lean.Spine2 -= .05 * tip; }
    for (const n in lean) { const o = bone(n), w = Q().setFromAxisAngle(V(1, 0, 0), lean[n]).multiply(wq(o)), k = BODY[n.replace(/\d/, '')] || 0; set(o, w); if (k && src['mixamorig_' + n]) { const d = mean['mixamorig_' + n].clone().invert().multiply(R['mixamorig_' + n]); q.identity().slerp(d, k); o.quaternion.multiply(q); o.updateMatrixWorld(true); } }
    for (const [n, s] of [['Left', 1], ['Right', -1]]) { ik(bone(n + 'UpLeg'), bone(n + 'Leg'), bone(n + 'Foot'), FOOT(s), V(s * .35, 1, .2)); aim(bone(n + 'Foot'), bone(n + 'ToeBase'), FOOT(s).add(V(s * .05, .03 + (SIT.toe || 0), .3)));
      ik(bone(n + 'Arm'), bone(n + 'ForeArm'), bone(n + 'Hand'), HAND(s), SIT.pole ? V(s * SIT.pole[0], SIT.pole[1], SIT.pole[2]) : V(s, -.75, -.15)); aim(bone(n + 'Hand'), bone(n + 'HandMiddle1'), HAND(s).add(SIT.hat ? V(-s * .05, .1, .02) : V(-s * (SIT.palm ? .035 : .02), SIT.palm ? -.02 : -.035, .1)));
      // the back of the hand up, fingers round the bar
      const h = bone(n + 'Hand'), f = wp(bone(n + 'HandMiddle1')).sub(wp(h)).normalize(), across = wp(bone(n + 'HandIndex1')).sub(wp(bone(n + 'HandPinky1') || bone(n + 'HandRing1'))), want = SIT.hat ? V(0, 0, 1) : V(-s, 0, 0); across.addScaledVector(f, -across.dot(f)).normalize(); want.addScaledVector(f, -want.dot(f)).normalize(); set(h, Q().setFromUnitVectors(across, want).multiply(wq(h)));
      const ax = V(1, 0, 0); for (const F of ['Index', 'Middle', 'Ring', 'Pinky']) for (const [j, t] of [[1, .95], [2, 1.15], [3, .7]]) { const o = bone(n + 'Hand' + F + j); if (o) set(o, Q().setFromAxisAngle(ax, t * (SIT.curl ?? 1)).multiply(wq(o))); }
      if (DK && n === 'Right') { const rel = {}; for (const F of ['Index', 'Middle', 'Ring', 'Pinky']) for (const j of [1, 2, 3]) { const o = bone(n + 'Hand' + F + j); if (o) rel[F + j] = o; }
        const w = swig(t, wp(h), wq(h), bone('Head')); ik(bone(n + 'Arm'), bone(n + 'ForeArm'), h, w.wr, SIT.pole ? V(-SIT.pole[0], SIT.pole[1], SIT.pole[2]) : V(-1, -.75 + .1 * w.up0, -.15)); set(h, w.q);
        // round the glass, in the hand's own turns: closed about its thumb side
        for (const [j, a] of [[1, .56], [2, .78], [3, .55]]) for (const F of ['Index', 'Middle', 'Ring', 'Pinky']) { const o = rel[F + j]; if (o) { const flat = Q().setFromAxisAngle(V(1, 0, 0), -(w.k * .14 + w.grip * (a - .14))); o.quaternion.slerp(flat.premultiply(FR[n + F + j]), Math.min(1, w.k * 1.6)); o.updateMatrixWorld(true); } }
        h.updateMatrixWorld(true); const inv = h.matrixWorld.clone().invert(); if (w.grip > .99) { const m = new T.Matrix4().makeRotationFromQuaternion(Q().setFromUnitVectors(V(0, 1, 0), held.up)).setPosition(held.base); m.premultiply(inv); const p = V(), q = Q(), k = V(); m.decompose(p, q, k); if (!info.glass) info.glass = { at: p.toArray().map(v => +v.toFixed(4)), turn: q.toArray().map(v => +v.toFixed(4)), from: +(DK.close[1] / DK.len).toFixed(4), to: +(DK.open[0] / DK.len).toFixed(4), stand: DK.glass }; info.miss = Math.max(info.miss || 0, wp(h).distanceTo(w.wr)); } }
    }
    for (const n of names) tr[n].push(...B.bones[n].quaternion.toArray().map(v => +v.toFixed(4))); hips.push(...hp.position.toArray().map(v => +v.toFixed(4))); if (!i) info.hand = wp(bone('LeftHand')).toArray().map(v => +v.toFixed(3)), info.head = wp(bone('Head')).toArray().map(v => +v.toFixed(3)), info.foot = wp(bone('LeftFoot')).toArray().map(v => +v.toFixed(3)); }
  return { info, clip: { name, fps: FPS, frames: N + 1, ...(DK ? { once: 1, glass: info.glass } : {}), hips, tr } };
}, [name, SIT]);
console.log(name, JSON.stringify(out.info), Object.keys(out.clip.tr).length, 'bones', out.clip.frames, 'frames'); await writeFile(join(ME, OWN, name + '.json'), JSON.stringify(out.clip)); }
await b.close(); s.close();
