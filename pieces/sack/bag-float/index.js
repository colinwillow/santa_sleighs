// SANTA UNDER HIS BAG. The bag from sack-bag with the real Santa on the bar. No new clip: his arms come from one frame of `hitback` (both hands thrown up, 58 cm apart), his fists from `katana_idle`,
// his legs from `fall`; the last few centimetres to the bar are IK. For the game: hang(santaScene, clips) below is all it takes, plus bag.bar.
import { THREE, clamp } from '../../_kit/kit.js';
import { Spring, soft } from '../shared/rig.js';
import { make as bagMake } from '../bag/index.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), GRIP = .225, DROP = .13, BACK = .05;   /* half the distance between his fists */
let file = null; const url = p => new URL('../../../' + p, import.meta.url).href;
async function load() { const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([import('../../../vendor/GLTFLoader.js'), import('../../../vendor/DRACOLoader.js')]), dl = new DRACOLoader(); dl.setDecoderPath(url('vendor/draco/')); const g = await new GLTFLoader().setDRACOLoader(dl).loadAsync(url('models/characters/santa_nocoat.glb')); dl.dispose(); return g; }
/* the hanging pose, laid over whatever the mixer plays */
export function hang(man, clips) { const bones = []; man.traverse(o => { if (o.isBone) bones.push(o); }); const B = n => man.getObjectByName('mixamorig_' + n), mix = new THREE.AnimationMixer(man), rest = bones.map(b => b.quaternion.clone()), P = new Map();
  const take = (name, time, re) => { const c = clips.find(a => a.name === name); bones.forEach((b, i) => b.quaternion.copy(rest[i])); const a = mix.clipAction(c); a.reset().play(); mix.setTime(time); for (const b of bones) if (re.test(b.name)) P.set(b, b.quaternion.clone()); a.stop(); };
  const hip = B('Hips').position.clone(); take('hitback', .37, /Shoulder|Arm$|ForeArm/); take('katana_idle', .1, /Hand(Index|Middle|Ring|Pinky|Thumb)/); take('fall', .2, /UpLeg|Leg$|Foot|Toe/); take('idle2', 0, /Spine|Neck|Head/); mix.uncacheRoot(man); bones.forEach((b, i) => b.quaternion.copy(rest[i])); B('Hips').position.copy(hip);
  const a = V(), b = V(), c = V(), q = Q(), q2 = Q(), arms = ['Left', 'Right'].map(s => ({ up: B(s + 'Arm'), lo: B(s + 'ForeArm'), hand: B(s + 'Hand'), mid: B(s + 'HandMiddle1') }));
  const turn = (bone, from, to, k) => { q.setFromUnitVectors(from.normalize(), to.normalize()); if (k < 1) q.slerp(q2.identity(), 1 - k); bone.getWorldQuaternion(q2).premultiply(q); bone.parent.getWorldQuaternion(q); bone.quaternion.copy(q.invert().multiply(q2)); bone.updateWorldMatrix(false, true); };
  return { arms, legs: ['Left', 'Right'].map(s => [B(s + 'UpLeg'), B(s + 'Leg')]), head: B('Head'), spine: B('Spine1'),
    pose(k) { for (const [o, p] of P) o.quaternion.slerp(p, k); },
    /* palms: where the fist holds, in the world */
    palm(i, out) { arms[i].hand.getWorldPosition(out); arms[i].mid.getWorldPosition(c); return out.lerp(c, .8); },
    reach(i, target, k) { const A = arms[i]; for (let n = 0; n < 16; n++) for (const o of [A.lo, A.up]) { o.getWorldPosition(a); this.palm(i, b); turn(o, b.clone().sub(a), target.clone().sub(a), k); } } }; }
export async function make(ctx = {}) {
  const bag = await bagMake({ ...ctx, rider: true }), root = new THREE.Group(); root.add(bag.root); file ??= load().catch(e => { console.error('santa', e); file = null; }); const g = await file, stand = new THREE.Group(); let man = null, H = null, mix = null, idle = null;
  if (g) { man = g.scene; man.removeFromParent(); man.position.set(0, 0, 0); man.rotation.set(0, 0, 0); man.scale.setScalar(1); man.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(man); man.scale.setScalar(1.85 / Math.max(.01, bx.max.y - bx.min.y)); man.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; for (const m of [].concat(o.material)) { m.metalness = Math.min(m.metalness ?? 0, .15); if (m.map) { m.emissiveMap = m.map; m.emissive = new THREE.Color(.24, .23, .34); } } } }); stand.add(man); root.add(stand); root.updateMatrixWorld(true);
    H = hang(man, g.animations); mix = new THREE.AnimationMixer(man); idle = mix.clipAction(g.animations.find(a => a.name === 'idle2')); idle.play(); }
  const HOME = V().set(0, 0, 1.15), bar = V(), mid = V(), a = V(), b = V(), T = [V(), V()], sx = new Spring(16, 1.1), sz = new Spring(16, 1.1); let held = 0, t = 0, was = V(), from = V();
  /* the mixer skips a bone whose clip value did not change, so what the hang laid over it is taken off first */
  const all = []; if (man) man.traverse(o => { if (o.isBone) all.push([o, o.quaternion.clone()]); });
  function pose(dt) { t += dt; if (!man) return; for (const [o, q] of all) o.quaternion.copy(q); mix.update(dt); for (const [o, q] of all) q.copy(o.quaternion); const x = bag.flight; let k = 0;
    if (x >= 0) { /* crouch, hop, hang, let go, hop off forward */ const hop = clamp((x - 1.62) / .44), off = clamp((x - 5.62) / .5); k = x < 5.62 ? soft(clamp((x - 1.78) / .24)) : 1 - soft(clamp((x - 5.62) / .22)); const on = x >= 2.06 && x < 5.62;
      bag.root.updateMatrixWorld(true); bag.bar.getWorldPosition(bar); root.worldToLocal(bar); if (on && !held) { held = 1; sx.x = 0; sx.v = 4.2; sz.v = .8; bag.hit(new THREE.Vector3(0, .4, .4), new THREE.Vector3(0, 0, .4), .5); } if (!on && held) { held = 0; from.copy(stand.position); }
      const ax = sx.tick(dt) * .1, az = sz.tick(dt) * .1; H.pose(k); const kick = Math.max(0, 1 - Math.abs(x - 3) / .9); H.legs.forEach(([u, l], i) => { const s = i ? 1 : -1; u.rotateX((Math.sin(t * 2.3 + i * 2) * .1 + Math.sin(t * 11 + i * Math.PI) * .32 * kick - ax * .8) * k); l.rotateX((Math.sin(t * 2.3 + i * 2 - .7) * .12 + .1 * s) * k); }); H.head.rotateX((-.18 + .35 * clamp((x - 3.6) / .8)) * k);
      stand.rotation.set(0, 0, 0); stand.position.set(0, 0, 0); stand.updateWorldMatrix(true, true); H.palm(0, a); H.palm(1, b); mid.addVectors(a, b).multiplyScalar(.5); root.worldToLocal(mid); mid.y += DROP; mid.z += BACK;
      if (on) { stand.rotation.set(ax, 0, az); mid.applyEuler(stand.rotation); stand.position.copy(bar).sub(mid); if (stand.position.y < 0) stand.position.y = 0; from.copy(stand.position); }
      else if (x < 5.62) { const u = hop; stand.position.set(0, 0, HOME.z).lerp(bar.clone().sub(mid).setY(Math.max(0, bar.y - mid.y)), u); stand.position.y += .3 * 4 * u * (1 - u) * .5; }
      else { const u = off, y = from.y; stand.position.lerpVectors(from, HOME, u); stand.position.y = y * (1 - u) ** 2 + .22 * 4 * u * (1 - u); }
      if (k > .3 && x < 5.7) { stand.updateWorldMatrix(true, true); const w = bag.bar.matrixWorld; T[0].set(GRIP, 0, 0).applyMatrix4(w); T[1].set(-GRIP, 0, 0).applyMatrix4(w); H.palm(0, a); if (a.distanceTo(T[0]) > a.distanceTo(T[1])) T.reverse(); for (const i of [0, 1]) H.reach(i, T[i], clamp((k - .3) / .5)); gap = Math.max(H.palm(0, a).distanceTo(T[0]), H.palm(1, b).distanceTo(T[1])); } }
    else { held = 0; stand.position.copy(HOME); stand.rotation.set(0, 0, 0); } }
  let gap = 0; const api = { root, rig: bag.rig, moves: ['FLOAT'], play(m) { bag.play(m); held = 0; for (const s of [sx, sz]) s.x = s.v = 0; }, tick(dt) { bag.tick(dt); pose(dt); }, hit(...q) { bag.hit(...q); sx.kick(3); }, get gap() { return gap; }, get stand() { return stand.position; }, solids: [{ min: [-.45, 0, -.45], max: [.45, .8, .45] }], dispose() { man && man.removeFromParent(); bag.dispose(); } };
  pose(0); return api; }
