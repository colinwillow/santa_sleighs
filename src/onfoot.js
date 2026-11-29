// SANTA ON FOOT (his slice, Nov 23): hop out of the seat and stand on the deck while the sleigh flies itself (it holds its
// heading), walk around and shoot any direction; walk or jump off the edge and fall; land (hard landings knock him flat);
// a crash THROWS him out; on the ground he walks, runs, jumps and shoots; CALL brings the sleigh down low and slow, and he
// gets back on by touching its deck (or jumping into it). States: seat | deck | air | ground.
import * as THREE from 'three';
import { groundH } from './terrain.js';
import { loadModels, makeSanta } from './characters.js';
import { makeLegs } from './loco.js';
import { LOOK } from './input.js';
import { CLIPS, ONCE, upperOnly } from './anim.js';
import { THROW } from './weapons.js';
import { bombGeo } from './delivery.js';
import { JET, makeJetpack } from './jetpack.js';
// b74 the THROW clip (his library's Grenade_Throw_2, copied into models/anims/): registered here so anim.js bakes it on first use
if (!CLIPS.santa.throw) CLIPS.santa.throw = THROW.clip;
if (!ONCE.santa.includes('throw')) ONCE.santa.push('throw');

export const FOOT = {
  deckY: 1.25, deckX: 0.75, deckZ0: -0.7, deckZ1: 1.7,    // the walkable floor of his sleigh (sleigh-local metres)
  walk: 4.2, run: 7.5, walkClip: 3.2, runClip: 6.5, hipY: 1.0,   // clip speeds (m/s at timeScale 1) so the feet don't skate; hip = air-spin pivot
  jump: 10.5, jump2: 9.5, flipT: 0.55, gravity: 22,   // jump ~2.5 m; the 2nd jump (in the air) is a front flip, ~+2 m
  splat: 13, splatDrop: 7, slamDrop: 4.5, landT: 0.75, landSpeed: 1.6,   // a drop over slamDrop m = the superhero landing (clip 2.1 s at 1.6x, locked landT s)
  getupT: 2.1, getupSpeed: 1.3,   // splat = landing speed AND a drop of splatDrop m (or thrown); get-up clip 2.7 s at 1.3x                                              // landing faster than this knocks him flat
  catchR: 2.6, noCatch: 1.2,                            // after he leaves the deck the sleigh can't grab him back for this long                                            // how close the deck must pass to grab it from the ground / air
};
// THIRD-PERSON CAMERA (b61, his: "the camera doesn't align with the direction the player is running... you turn the camera
// yourself"): the RIGHT pad (gun unlocked) orbits it round him. yawRate / pitchRate = rad/s at full stick (the stick is curved by
// `curve`), pitch = the camera's height angle above his shoulders (pitch0 rest, clamped pitchMin..pitchMax), dist = metres back
// from the pivot (pivotY above his feet), lookAhead = metres past him it looks. recentre = OFF by default: when ON, running
// straight for recentreAfter s with no camera input eases the camera behind him at recentreRate. b76 (CoD controls): a finger
// dragged on the right half of the screen (or the fire thumb) turns this camera by input.lookDX / lookDY px x LOOK.footYaw /
// footPitch; the gamepad stick still turns it at yawRate / pitchRate. The crosshair stays put, so where the camera looks IS the aim.
export const CAMERA = {
  yawRate: 2.6, pitchRate: 1.5, curve: 1.5, pitch0: 0.24, pitchMin: -0.2, pitchMax: 1.05, dist: 6.7, pivotY: 1.6, lookAhead: 3,
  recentre: false, recentreAfter: 2.0, recentreRate: 0.9, aimEdge: 0.7, aimTurn: 3.5,
};
// DODGE (b61, his: "swipes on the left stick to dodge -- a roll or a slide"): a left-pad FLICK (input.js FLICK) rolls him `dist` m
// in `time` s with an ease-out (speed 2*dist/time at the start -> 0), the way the flick pointed RELATIVE TO THE CAMERA. More than
// backAngle from where he faces = a BACK dodge (he keeps facing, hops back: Jump_Backward), else a forward ROLL that turns him
// that way (Sprinting_Forward_Roll, in place; the code moves him). inv = s of no snowman blows (foot.knock ignores him); cool = s
// after the dodge ends before the next. Clip speeds: roll 1.17 s / rollSpeed, back hop 0.87 s / backSpeed.
// b67 DODGE SYNC (his: "he moves before the animation... a subtle hitch at the end. He needs to move WITH the animation"): the clip
// starts with NO lag (fadeIn s, and anim.js drops the duplicate first key so it opens on the first moving frame), and his travel
// follows the CLIP'S OWN hips path (anim.js ROOT: the hips' horizontal drift is pinned, its normalised path drives his position,
// scaled to dist / backDist), so body and clip move together. The dodge lasts the clip (roll ~0.53 s, back hop ~0.51 s at these
// speeds); blendOut s before its end it hands back to locomotion (characters.js endOnce crossfades 0.2 s over the clip's last
// frames) and his last travel speed carries into the ground damping -- no stop dead, no pop. `time` = fallback if a clip is missing.
// b94 (Korajin MELEE.rollDur .92 / rollFree .45, no cooldown): the roll plays slower (rollSpeed 2.2 -> 1.7: ~0.69 s, it reads as a
// dive, not a blink), the TAIL IS HIS -- past `free` of it the left stick runs him out of it, past `jumpFree` a jump cuts it -- a
// flick that lands while one is running (or inside `cool`) is BUFFERED `buf` s and fires the moment it can, and cool 0.6 -> 0.15.
export const DODGE = { dist: 4.6, time: 0.5, backDist: 3.8, backAngle: 1.9, inv: 0.55, cool: 0.15, rollSpeed: 1.7, backSpeed: 1.7, camKick: 0.08,
  fadeIn: 0.05, blendOut: 0.2, free: 0.62, jumpFree: 0.45, buf: 0.2 };
// b94 FLOW (his, Nov 29: "the movement in this game versus Korajin is so clunky... borrow the movement mechanics"): Korajin's MOVE
// table + `integrate` + stepPlayer's jump, ported (MOVEMENT.md). Was: velocity snapped to one of TWO speeds (walk 4.2 / run 7.5 at a
// 0.85 stick) on exp(-12), the body slerped at 14/s, 3 m/s^2 of air control, no coyote / buffer, a 150 ms dead start on every touch.
//   SPEED   continuous: max x (mag - dead) / (1 - dead) (input.js already curves the stick ^1.4) -- every stick angle is a speed.
//   GATHER  acceleration he HAS climbs push0 -> 1 over pushT s of asking; accFall thins it near the asked-for speed. Speeding up is
//           ramped, slowing down is not (full `acc`); no stick = `drag` /s scrub.
//   GRIP    on the ground the part of his velocity ACROSS where he is asked to go dies at `grip` /s (no ice in a turn).
//   FACING  `heading` = the thumb, rate-limited `turn` rad/s; the BODY comes round at face0 standing -> face1 at a run (faceAim
//           aiming); PLANT: at a walk the legs push where the thumb says, at a run along the body (plantAt..plantFull m/s), and a
//           hard turn costs `turnBrake` of the speed -- the absence of this IS the moonwalk.
//   AIR     airAcc toward the stick (airBrake against his travel; above airFast -- thrown, off the sleigh -- only airAcc), airDrag /s.
//   JUMP    coyote s after walking off a lip is still a first jump; a tap that cannot be used is held jumpBuf s and fires on landing;
//           a jump cuts any landing; the double jump SETS its speed.
//   LAND    a standing landing plays the soft-landing clip compressed to landSoftT s; past landFree of it the stick runs him out.
//           Landing moving (> landSoftMaxV or stick held) = no clip, the gait carries on (Korajin RUNLAND DIP's half).
//   startLag false = a left touch walks at once (true = the b61 hold: a touch's first FLICK.ms never walks, so a flick can't step).
export const FLOW = {
  dead: 0.12, acc: 22, accFall: 0.86, push0: 0.34, pushT: 0.30, drag: 10, grip: 18,
  turn: 14, airTurn: 6, face0: 11, face1: 8.8, faceAim: 14, plantAt: 1.5, plantFull: 4.5, turnBrake: 0.40,
  airAcc: 9, airBrake: 14, airDrag: 0.25, airFast: 9,
  coyote: 0.15, jumpBuf: 0.15, landSoftT: 0.42, landFree: 0.70, landSoftMaxV: 2.5,
  startLag: false, on: true,   // on false = the b93 movement (A/B)
};
// b94 GAIT (Korajin GAIT): idle / walk / run weighted by MEASURED ground speed in a chain that always sums to 1 -- never a run flag.
// The refs are each clip's own measured speed at his size (anim.js gaitMeasure x his hip height; FOOT.walkClip / runClip if a measure
// fails). The walk OWNS the stick up to walkHi x its ref and hands over where it runs out; the run is pure from max(walkAt + gap,
// runLo x its ref): a short crossfade, since a walk-run average never looks right. Rates clamp tsLo..tsHi; `fade` = the weight
// table's crossfade (s, ~3 half-lives of Korajin's .055).
export const GAIT = { idleAt: 0.5, walkHi: 1.15, runLo: 0.72, gap: 0.7, tsLo: 0.62, tsHi: 1.6, fade: 0.165 };
const sm = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a || 1), 0, 1); return t * t * (3 - 2 * t); };
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

const _look = new THREE.Vector3(), _X = new THREE.Vector3(1, 0, 0), _Y = new THREE.Vector3(0, 1, 0), _sq = new THREE.Quaternion(), _sq2 = new THREE.Quaternion(), _hip = new THREE.Vector3(), _hip2 = new THREE.Vector3();
export function makeOnFoot({ scene, rig, input, camera, sfx, onSplat, onSlam, onDodge }) {
  const st = { mode: 'seat', santa: null, local: new THREE.Vector3(0, FOOT.deckY, -0.3), pos: new THREE.Vector3(), vel: new THREE.Vector3(),
    face: 0, stun: 0, tumble: 0, calling: false, camYaw: 0, camPos: new THREE.Vector3(), ready: false, firing: false, zoom: 1, kick: 0, jumps: 0, flip: 0, camLook: new THREE.Vector3(), bodyQ: new THREE.Quaternion(), peakY: 0, thrown: false,
    fuel: JET.fuel, jetK: 0, jetting: false, airAt: 0, groundT: 0,
    camPitch: CAMERA.pitch0, straightT: 0, dodgeT: 0, dodgeCd: 0, inv: 0, dodgeDir: new THREE.Vector3(), dodgeBack: false };
  loadModels().then(M => {
    st.santa = makeSanta(M.santa, { role: 'idle', stance: 'foot' });
    st.santa.anim.preload('idle', 'walk', 'run', 'air', 'fire', 'tipsy', 'getup', 'land', 'roll', 'dodgeBack', 'uidle', 'uwalk', 'urun', 'landSoft');
    throwLayer();   // b91: the upper-body throw layer
    // the LEGS layer (src/loco.js): strafe / backpedal blends under the held upper-body pose while he aims
    { const H = st.santa.holder; H.updateMatrixWorld(true); const hp = st.santa.B.Hips?.getWorldPosition(new THREE.Vector3());
      const hipH = hp ? Math.max(0.5, hp.y - H.position.y) : 1.0;
      st.hipH = hipH; st.legs = makeLegs({ rest: M.santa.scene, mixer: st.santa.anim.mixer, hipH }); }   // no first-use hitch when he changes gait
    try { st.santa.setWeapon(localStorage.getItem('weapon') || 'gatling'); } catch (e) { st.santa.setWeapon('gatling'); }
    st.santa.holder.visible = false; scene.add(st.santa.holder); st.ready = true;
    jet.attach(st.santa);   // b81: the candy jetpack rides his Spine2
    // the ornament bomb in his right hand (on his weapon mount bone -- never a wrist guess), shown while the grenade is equipped
    { const B = st.santa.B, mount = B.weapon_root_right || B.RightHand;
      const m = new THREE.Mesh(bombGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.15 }));
      mount.updateMatrixWorld(true); m.scale.setScalar(THROW.size / 0.72 / mount.getWorldScale(new THREE.Vector3()).x);
      m.position.set(0, 0, 0); m.visible = false; m.castShadow = true; mount.add(m); st.handBomb = m; }
  });

  const jet = makeJetpack({ scene });
  // ---- buttons: HOP (out / sit / call), JUMP --------------------------------------------------------------------------
  const mk = (id, txt, css) => { const b = document.createElement('div'); b.className = 'btn'; b.id = id; b.textContent = txt; b.style.cssText = css; document.getElementById('hud').appendChild(b); return b; };
  const hop = mk('hopBtn', 'HOP OUT', 'width:auto;height:auto;z-index:7;font-size:12px;top:calc(env(safe-area-inset-top) + 8px);right:calc(50% + 6px)');
  const jump = mk('jumpBtn', 'JUMP', 'width:70px;height:70px;z-index:7;right:calc(env(safe-area-inset-right) + 18px);bottom:calc(env(safe-area-inset-bottom) + 150px);display:none');
  let jumpPress = false;
  const press = (b, f) => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); });
  press(hop, () => hopAction());
  press(jump, () => { jumpPress = true; });
  addEventListener('keydown', e => { if (e.code === 'KeyE') hopAction(); if (e.code === 'KeyF') jumpPress = true; });

  const sleighWorld = (v, out = new THREE.Vector3()) => { rig.sleigh.g.updateMatrixWorld(); return out.copy(v).applyMatrix4(rig.sleigh.g.matrixWorld); };
  const toSleighLocal = (w, out = new THREE.Vector3()) => out.copy(w).applyMatrix4(rig.sleigh.g.matrixWorld.clone().invert());
  const crewSanta = () => rig.crew?.debug?.santa;

  function setMode(m) {
    st.mode = m; if (m === 'air') st.airAt = performance.now();   // b81: the jetpack only answers a left hold that began after this
    const out = m !== 'seat';
    if (st.santa) st.santa.holder.visible = out;
    if (crewSanta()) crewSanta().holder.visible = !out;
    hop.textContent = m === 'seat' ? 'HOP OUT' : m === 'deck' ? 'SIT DOWN' : st.calling ? 'CALLING…' : 'CALL SLEIGH';
    jump.style.display = 'none';   // jump = a tap on the right pad (F on a keyboard)
    document.getElementById('boost').style.display = out ? 'none' : '';
  }
  function hopAction() {
    if (!st.ready) return;
    if (st.mode === 'seat') {   // stand up on the deck, a step behind the seat
      st.local.set(0, FOOT.deckY, 1.1); st.face = st.heading = rig.yaw; st.camYaw = rig.yaw; st.camPitch = CAMERA.pitch0; st.calling = false;
      setMode('deck'); sfx('whoosh', { vol: 0.4, rate: 1.3 });
    } else if (st.mode === 'deck') { setMode('seat'); sfx('ui_tap'); }
    else { st.calling = true; hop.textContent = 'CALLING…'; sfx('ui_start', { vol: 0.6 }); }
  }
  /** a crash: throw him out of the seat */
  function eject(power, at) {
    if (!st.ready || st.mode === 'air' || st.mode === 'ground') return;
    if (st.mode === 'seat' && power < 0.35) return;
    sleighWorld(st.mode === 'seat' ? new THREE.Vector3(0, 1.4, -0.3) : st.local, st.pos);
    st.vel.copy(rig.SV).multiplyScalar(0.9);
    st.vel.y = Math.max(st.vel.y, 0) + 6 + power * 6; st.vel.x += (Math.random() - 0.5) * 6; st.vel.z += (Math.random() - 0.5) * 6;
    st.tumble = 1.2; st.face = st.heading = rig.yaw; st.camYaw = rig.yaw; st.calling = false; st.kick = 0.8; st.thrown = true;
    // the camera picks up from where the chase cam IS and keeps him centred (his note b40: on a crash you couldn't tell where Santa
    // was, then it cracked into place)
    st.camPos.copy(camera.position); st.camLook.copy(st.pos).setY(st.pos.y + 1.2);
    setMode('air'); sfx('whoosh', { vol: 0.9, rate: 0.7 });
  }

  // ---- what the sleigh does while he's out: flies on (holds its heading), or comes when CALLED --------------------------
  const pilot = { steer: 0, climb: 0, boost: false, slow: false };
  function sleighInput() {
    pilot.steer = 0; pilot.climb = 0; pilot.slow = false; pilot.boost = false;
    if (st.mode === 'seat') return null;
    if (st.mode === 'deck') { pilot.climb = THREE.MathUtils.clamp((Math.max(groundH(rig.lead.x, rig.lead.z) + 14, rig.lead.y) - rig.lead.y) / 8, -0.4, 0.4); return pilot; }
    if (st.calling) {
      // swoop to him: turn toward him, drop to ~2.5 m above his head, slow down near him
      const dx = st.pos.x - rig.lead.x, dz = st.pos.z - rig.lead.z, dist = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz); let dy = want - rig.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      pilot.steer = THREE.MathUtils.clamp(-dy * 2.2, -1, 1);           // stick right = yaw decreases (sleigh.js)
      const alt = st.pos.y + (dist < 40 ? 2.5 : 14);
      pilot.climb = THREE.MathUtils.clamp((alt - rig.lead.y) / 6, -1, 1);
      pilot.slow = dist < 60;
    }
    return pilot;
  }

  // ---- per frame ----------------------------------------------------------------------------------------------------------
  const _wn = new THREE.Vector3(), v3 = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), deckW = new THREE.Vector3();
  function solidY(x, z, y) {   // ground or a roof under him
    let f = Math.max(groundH(x, z), rig.roadTop ? rig.roadTop(x, z) : -1e9);
    for (const c of (rig.colliders || [])) if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r && y > c.top - 1.5) f = Math.max(f, c.top);
    return f;
  }
  const _dd = new THREE.Vector3();
  function startDodge(fl) {
    const S = st.santa;
    if (st.throwSt) throwCancel();
    fwd.set(Math.sin(st.camYaw), 0, Math.cos(st.camYaw)); right.set(-fwd.z, 0, fwd.x);
    _dd.copy(fwd).multiplyScalar(fl.y).addScaledVector(right, fl.x);
    if (_dd.lengthSq() < 0.01) _dd.set(Math.sin(st.face), 0, Math.cos(st.face));   // no direction (a key with no stick) = forward
    _dd.normalize();
    let rel = Math.atan2(_dd.x, _dd.z) - st.face; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    st.dodgeBack = Math.abs(rel) > DODGE.backAngle;
    st.dodgeDir.copy(_dd); st.dodgeT = DODGE.time; st.dodgeCd = DODGE.time + DODGE.cool; st.inv = DODGE.inv;
    if (!st.dodgeBack) { st.face = st.heading = Math.atan2(_dd.x, _dd.z); st.bodyQ.setFromAxisAngle(_Y, st.face); }   // the roll turns him that way at once
    S.setFiring(false);
    const role = st.dodgeBack ? 'dodgeBack' : 'roll', speed = st.dodgeBack ? DODGE.backSpeed : DODGE.rollSpeed, info = S.anim.info?.(role);
    st.dodgeRole = role; st.dodgeSpeed = speed; st.dodgeF = 0;
    st.dodgeLen = info ? info.dur / speed : DODGE.time; st.dodgeT = st.dodgeLen; st.dodgeCd = st.dodgeLen + DODGE.cool;
    // S.playOnce with a 0.05 s fade instead of its 0.12 (the dive starts on the first frame of the flick)
    S.busy = true; S.freeArms = true; S.anim.play(role, DODGE.fadeIn, { once: true, speed });
    st.kick = Math.max(st.kick, DODGE.camKick);
    sfx('whoosh', { vol: 0.75, rate: st.dodgeBack ? 1.25 : 0.95 }); sfx('snow_puff', { vol: 0.5, rate: 1.3 });
    onDodge?.(st.pos.clone(), _dd.clone(), st.dodgeBack);
  }
  // ---- b74 GRENADE: cock = the wind-up (Grenade_Throw_2 from THROW.from, held at cockAt), release = the throw (the bomb leaves his
  // hand at releaseAt: main.js takes it with takeThrow() and solves the launch), back in his stance by endAt ---------------------------
  // b91 UPPER-BODY THROW (his, 2nd report: "he goes into a T-POSE instead of throwing... a cocked-back stance while you hold, the throw
  // when you let go, TORSO UP ONLY -- the legs keep moving"). THE T-POSE (measured, tools/pose/throwrun.cjs + throwprobe.html driving the real
  // onfoot.js calls): three.js only writes a bone whose mixed value CHANGED since last frame, and makeSanta resets bones to bind every
  // frame -- so the wind-up frozen at cockAt (timeScale 0) showed the bind pose (right arm 143 deg off bind while moving, 3 deg frozen).
  // Fixed for every clip in anim.js (writeAll). The throw is now an UPPER LAYER (anim.js upperOnly: no Hips / legs tracks) on top of
  // whatever base role he is in (uidle / uwalk / urun / air, + the loco strafe legs, since he faces the aim): S.busy is never set, so
  // the legs keep following the stick. Weight s / (1 - s), s = throwK * .995 (each upper bone sums to 1); throwK eases in ~.06 s at
  // the press, out ~.25 s after endAt (the follow-through hands back to the base clip's arms). The action is driven by hand:
  // COCK = reset at THROW.from at cockSpeed, FROZEN at cockAt for as long as it is held (arm back + high, the bomb on
  // weapon_root_right); GO = animSpeed, the bomb leaves at releaseAt.
  const _hand = new THREE.Vector3();
  let throwUp = null, throwLoad = null;
  function throwLayer() {
    if (throwUp || throwLoad || !st.santa) return throwLoad;
    const S = st.santa;
    throwLoad = S.anim.preload('throw').then(([full]) => {
      const a = S.anim.mixer.clipAction(upperOnly(full.getClip(), 'throwUpper'));
      a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.enabled = true; a.setEffectiveWeight(0); throwUp = a; return a;
    }).catch(e => { console.warn('throw layer', e); throwLoad = null; });
    return throwLoad;
  }
  function throwCock() {
    const S = st.santa; if (!S || st.mode === 'seat' || st.dodgeT > 0 || st.stun > 0) return false;
    const a = throwUp; if (!a) { throwLayer(); return false; }   // loads with him (a second after boot); never a press with no clip
    S.setFiring(false);
    st.throwSt = 'wind'; st.throwT = 0; st.thrown2 = false; S.freeArms = true;
    a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.time = THROW.from; a.timeScale = THROW.cockSpeed; a.play();
    sfx('casing', { vol: 0.8, rate: 1.9 }); sfx('ui_tap', { vol: 0.5, rate: 0.6 });   // the pin
    return true;
  }
  function throwGo() { if (st.throwSt !== 'wind') return false; st.throwSt = 'go'; const a = throwUp; if (a) { a.paused = false; a.timeScale = THROW.animSpeed; } sfx('whoosh', { vol: 0.6, rate: 1.5 }); return true; }
  function throwEnd() { st.throwSt = null; if (st.santa && !st.santa.busy) st.santa.freeArms = false; }
  function throwCancel() { if (st.throwSt) throwEnd(); }   // the layer fades out on its own (a roll / the get-up take the body underneath)
  function updateThrow(dt) {
    const a = throwUp; if (!a) return;
    if (st.throwSt && st.stun > 0) throwEnd();
    const want = st.throwSt ? 1 : 0;
    st.throwK = (st.throwK || 0) + (want - (st.throwK || 0)) * (1 - Math.exp(-(want ? 18 : 9) * dt));
    if (!want && st.throwK < 1e-3) st.throwK = 0;
    const s = st.throwK * 0.995; a.setEffectiveWeight(s / (1 - s));
    if (!st.throwK) { if (a.isScheduled()) a.stop(); return; }
    if (!st.throwSt) return;   // fading out: the follow-through keeps playing to its clamped end
    st.throwT += dt;
    if (st.throwSt === 'wind') { if (a.time >= THROW.cockAt) { a.time = THROW.cockAt; a.timeScale = 0; } return; }   // HOLD the wind-up while he aims (any length)
    a.paused = false; a.timeScale = THROW.animSpeed;
    if (!st.thrown2 && a.time >= THROW.releaseAt) {
      st.thrown2 = true; st.handBomb.getWorldPosition(_hand); st.throwOut = _hand.clone(); st.handBomb.userData.gone = 0.45;
    }
    if (a.time >= THROW.endAt) throwEnd();
  }
  // b94 Korajin `integrate`'s horizontal half: the gather, speeding up ramped / slowing down not, grip, drag
  function steer(dt, wx, wz, wantSp, grounded) {
    const v = st.vel, sp0 = Math.hypot(v.x, v.z);
    if (wantSp > 0) {
      const ramp = 1 - FLOW.accFall * sm(0, 1, sp0 / Math.max(0.5, wantSp)), push = THREE.MathUtils.lerp(FLOW.push0, 1, THREE.MathUtils.clamp((st.goT || 0) / FLOW.pushT, 0, 1));
      const acc = (grounded ? FLOW.acc : FLOW.airAcc) * push * Math.max(0.08, ramp);
      const ex = wx * wantSp - v.x, ez = wz * wantSp - v.z, e = Math.hypot(ex, ez);
      if (e > 1e-4) {
        const along = (ex * v.x + ez * v.z) / (sp0 || 1);
        const brake = grounded ? FLOW.acc : sp0 > FLOW.airFast ? FLOW.airAcc : FLOW.airBrake;
        const k = Math.min(1, (along >= 0 ? acc : brake) * dt / e); v.x += ex * k; v.z += ez * k;
      }
      if (grounded && FLOW.grip > 0) {   // GRIP: the part across where he is asked to go dies fast
        const al = v.x * wx + v.z * wz, g = 1 - Math.exp(-FLOW.grip * dt);
        v.x -= (v.x - al * wx) * g; v.z -= (v.z - al * wz) * g;
      }
    } else { const k = Math.exp(-(grounded ? FLOW.drag : FLOW.airDrag) * dt); v.x *= k; v.z *= k; }
  }
  // b94 GAIT rows by measured speed: [[role, weight, ref m/s]] (idle not synced)
  function gaitRows(sp) {
    const S = st.santa, iR = S.gaitRole('idle'), wR = S.gaitRole('walk'), rR = S.gaitRole('run');
    const ref = (r, fb) => { const g = S.anim.info?.(r)?.gait, v = g ? g.speed * (st.hipH || 1) : 0; return v > 0.5 && v < 15 ? v : fb; };
    const rw = ref(wR, FOOT.walkClip), rr = ref(rR, FOOT.runClip);
    const walkAt = rw * GAIT.walkHi, runAt = Math.max(walkAt + GAIT.gap, rr * GAIT.runLo);
    const A = sm(0, GAIT.idleAt, sp), B = sm(walkAt, runAt, sp);
    st.gaitInfo = { rw: +rw.toFixed(2), rr: +rr.toFixed(2), walkAt: +walkAt.toFixed(2), runAt: +runAt.toFixed(2) };
    return [[iR, 1 - A, 0], [wR, A * (1 - B), rw], [rR, A * B, rr]];
  }
  function update(dt, t) {

    if (input.tap) { input.tap = false; if (st.mode !== 'seat') jumpPress = true; }   // a tap on the right stick (unarmed) / above it = jump
    if (!st.ready || st.mode === 'seat') { if (st.santa) st.santa.holder.visible = false; st.jetting = false; st.jetK = 0; st.fuel = JET.fuel; jet.update(dt, { worn: false, thrust: 0, fuel01: 1, onFoot: false, vel: st.vel, t }); return; }
    const S = st.santa;
    // stick -> a world direction, relative to the camera
    fwd.set(Math.sin(st.camYaw), 0, Math.cos(st.camYaw)); right.set(-fwd.z, 0, fwd.x);   // forward (sin h, cos h) -> right (-fz, fx)
    // THIRD-PERSON (b61): the stick moves him RELATIVE TO THE CAMERA (up = away from it) and he turns to face where he goes; the
    // camera never auto-turns after him. A flick's first FLICK.ms never starts a walk (input.moveHold); a dodge owns the legs.
    // b94 CANCELS FIRST (Korajin m1668 / landFree / rollFree): a jump cuts a landing; past landFree of one the stick runs him out of
    // it; past DODGE.free of a roll the stick runs him out, past DODGE.jumpFree a jump does
    const rawMag = Math.min(1, Math.hypot(input.steer, input.climb)), lag = FLOW.on && !FLOW.startLag ? false : input.moveHold;
    const pressed = jumpPress; let jumpNow = jumpPress || st.jbuf > 0, jumpUsed = false; jumpPress = false;
    if (FLOW.on) {
      if (st.stun > 0 && st.stunKind === 'slam' && (jumpNow || (rawMag > 0.3 && st.stun < FOOT.landT * (1 - FLOW.landFree)))) st.stun = 0;
      if (st.land > 0) { st.land = Math.max(0, st.land - dt); if (jumpNow || (rawMag > 0.3 && st.land < FLOW.landSoftT * (1 - FLOW.landFree))) st.land = 0; }
      if (st.dodgeT > 0 && st.mode === 'ground') { const u = 1 - st.dodgeT / st.dodgeLen; if ((jumpNow && u >= DODGE.jumpFree) || (rawMag > 0.3 && u >= DODGE.free)) st.dodgeT = 0; }
    }
    const hold = st.stun > 0 || lag || st.dodgeT > 0 || st.land > 0;
    const mx = hold ? 0 : input.steer, my = hold ? 0 : input.climb, mag = Math.min(1, Math.hypot(mx, my));
    const want = v3.copy(fwd).multiplyScalar(my).addScaledVector(right, mx);
    const wantN = _wn.copy(want); if (mag > 1e-4) wantN.divideScalar(mag);
    // b94 continuous speed (FLOW.dead slack; input.js already curves ^1.4). The old two-speed switch stays for FLOW.on false
    const spd = FLOW.on ? FOOT.run * THREE.MathUtils.clamp((mag - FLOW.dead) / (1 - FLOW.dead), 0, 1) : mag > 0.85 ? FOOT.run : FOOT.walk;
    const hv0 = Math.hypot(st.vel.x, st.vel.z), inAir = st.mode === 'air';
    if (st.heading == null) st.heading = st.face;
    if (!FLOW.on) { if (mag > 0.15 && st.dodgeT <= 0) st.face = st.heading = Math.atan2(want.x, want.z); }
    else if (mag > FLOW.dead) {   // HEADING = the thumb, rate-limited
      st.goT = (st.goT || 0) + dt; const r = (inAir ? FLOW.airTurn : FLOW.turn) * dt;
      st.heading += THREE.MathUtils.clamp(wrapA(Math.atan2(want.x, want.z) - st.heading), -r, r);
    } else st.goT = 0;
    // his note b40: turning made the gun point odd ways + the left arm vanish -- on foot his BODY turns to the aim whenever he
    // shoots or aims (the gun only fine-aims within a small arc, CREW.footStance.aimYaw). b61: the legs keep the move direction
    // (strafe / backward clips below)
    // he faces the aim only with the gun LOCKED (aiming / shooting); unlocked he runs wherever the left stick goes
    // he turns to the crosshair while he SHOOTS (gun locked + thumb on the pad); otherwise he runs where the left stick points
    const aiming = st.dodgeT <= 0 && (st.firing || st.aiming);
    if (!FLOW.on) { if (aiming) { const a = rig.aimTarget; if (a) st.face = Math.atan2(a.x - st.pos.x, a.z - st.pos.z); } }
    else if (st.dodgeT <= 0) {   // the BODY comes round at its own rate: face0 standing -> face1 at a run, faceAim aiming
      const a = aiming ? rig.aimTarget : null, tgt = a ? Math.atan2(a.x - st.pos.x, a.z - st.pos.z) : st.heading;
      const fr = (a ? FLOW.faceAim : THREE.MathUtils.lerp(FLOW.face0, FLOW.face1, THREE.MathUtils.clamp(hv0 / FOOT.run, 0, 1))) * dt;
      st.face += THREE.MathUtils.clamp(wrapA(tgt - st.face), -fr, fr);
    }
    const doJump = jumpNow && st.stun <= 0 && st.dodgeT <= 0;
    // DODGE: a left flick (input.dodge), on the ground, not knocked down, off cooldown; b94: a flick that can't fire yet is held DODGE.buf s
    let fl = input.dodge; input.dodge = null;
    if (fl && FLOW.on) st.dodgeBuf = { fl, t: DODGE.buf };
    if (!fl && st.dodgeBuf) { st.dodgeBuf.t -= dt; if (st.dodgeBuf.t > 0) fl = st.dodgeBuf.fl; else st.dodgeBuf = null; }
    if (fl && st.mode === 'ground' && st.stun <= 0 && st.dodgeT <= 0 && st.dodgeCd <= 0) { st.dodgeBuf = null; st.land = 0; startDodge(fl); }
    st.dodgeCd = Math.max(0, st.dodgeCd - dt); st.inv = Math.max(0, st.inv - dt);

    if (st.mode === 'deck') {
      // move in sleigh-local space; the deck carries him
      const inv = rig.sleigh.g.quaternion.clone().invert();
      const lv = want.clone().applyQuaternion(inv); lv.y = 0;
      st.local.addScaledVector(lv, spd * dt);
      if (doJump) { jumpUsed = true; st.mode = 'air'; st.jumps = 1; st.noCatch = FOOT.noCatch; st.peakY = st.pos.y; sleighWorld(st.local, st.pos); st.vel.copy(rig.SV).add(want.clone().multiplyScalar(spd)); st.vel.y += FOOT.jump; sfx('whoosh', { vol: 0.4, rate: 1.5 }); setMode('air'); }
      else if (Math.abs(st.local.x) > FOOT.deckX + 0.15 || st.local.z < FOOT.deckZ0 - 0.2 || st.local.z > FOOT.deckZ1 + 0.2) {
        sleighWorld(st.local, st.pos); st.vel.copy(rig.SV).add(want.clone().multiplyScalar(spd)); st.jumps = 1; st.noCatch = FOOT.noCatch; st.peakY = st.pos.y; setMode('air');   // walked off the edge
      } else sleighWorld(st.local, st.pos);
    } else {
      // air + ground: real world physics
      const onGround = st.mode === 'ground';
      if (onGround && st.dodgeT > 0) {
        // the roll: his travel = the clip's own hips path (anim.travelAt) at the clip's time, scaled to d; fallback an ease-out
        st.dodgeT = Math.max(0, st.dodgeT - dt);
        const d = st.dodgeBack ? DODGE.backDist : DODGE.dist, u = 1 - st.dodgeT / st.dodgeLen;
        const f = S.anim.travelAt?.(st.dodgeRole, u * st.dodgeLen * st.dodgeSpeed) ?? (1 - (1 - u) * (1 - u));
        const sp = dt > 0 ? (f - st.dodgeF) * d / dt : 0; st.dodgeF = f;
        st.vel.x = st.dodgeDir.x * sp; st.vel.z = st.dodgeDir.z * sp;
      } else if (onGround) {
        if (FLOW.on) {
          // PLANT: at a walk the legs push where the thumb says, at a run along the body; a hard turn costs speed
          let wx = wantN.x, wz = wantN.z, wantSp = spd;
          if (mag > FLOW.dead && !aiming) {
            const plant = sm(FLOW.plantAt, FLOW.plantFull, hv0);
            wx = THREE.MathUtils.lerp(wx, Math.sin(st.face), plant); wz = THREE.MathUtils.lerp(wz, Math.cos(st.face), plant);
            const d = Math.hypot(wx, wz) || 1; wx /= d; wz /= d;
            wantSp *= 1 - FLOW.turnBrake * sm(0.6, Math.PI, Math.abs(wrapA(Math.atan2(wantN.x, wantN.z) - st.face)));
          }
          steer(dt, wx, wz, wantSp, true);
        } else {
          const k = 1 - Math.exp(-12 * dt);
          st.vel.x += (want.x * spd - st.vel.x) * k; st.vel.z += (want.z * spd - st.vel.z) * k;
        }
        if (doJump) { jumpUsed = true; st.land = 0; st.vel.y = FOOT.jump; st.jumps = 1; st.coyote = 0; st.mode = 'air'; setMode('air'); sfx('whoosh', { vol: 0.3, rate: 1.6 }); }
      } else {
        st.coyote = Math.max(0, (st.coyote || 0) - dt);
        // b94 COYOTE: walked off a lip (jumps 0) a moment ago = still a first jump
        if (doJump && FLOW.on && st.jumps === 0 && st.coyote > 0 && st.tumble <= 0) {
          jumpUsed = true; st.jumps = 1; st.coyote = 0; st.vel.y = FOOT.jump; sfx('whoosh', { vol: 0.3, rate: 1.6 });
        }
        // DOUBLE JUMP: a second press in the air = a front flip (one per jump; not while knocked out / cartwheeling); b94: the speed is SET
        else if (doJump && st.jumps < 2 && st.tumble <= 0) {
          jumpUsed = true; st.jumps = 2; st.vel.y = FLOW.on ? FOOT.jump2 : Math.max(st.vel.y, 0) * 0.3 + FOOT.jump2; st.flip = FOOT.flipT;
          if (mag > 0.15) { const sp2 = FLOW.on ? spd : FOOT.run; st.vel.x += (wantN.x * sp2 * (FLOW.on ? 1 : mag) - st.vel.x) * 0.6; st.vel.z += (wantN.z * sp2 * (FLOW.on ? 1 : mag) - st.vel.z) * 0.6; }
          sfx('whoosh', { vol: 0.5, rate: 1.2 });
        }
        // b81 JETPACK: a LEFT-stick hold that began in the air (input.lHold = when it landed), the switch on, fuel left
        st.jetting = !!input.jetOn && !!input.lHold && input.lHold >= st.airAt && st.fuel > 0 && st.tumble <= 0 && st.stun <= 0;
        if (st.jetting) {
          st.fuel = Math.max(0, st.fuel - dt);
          st.vel.y += JET.thrust * (st.vel.y < 0 ? JET.brake : 1) * dt;
          const raw = Math.min(1, Math.hypot(input.steer, input.climb));   // steer from the first touch (moveHold only guards walking)
          const wx = fwd.x * input.climb + right.x * input.steer, wz = fwd.z * input.climb + right.z * input.steer;
          if (raw > 0.12) { const k = 1 - Math.exp(-JET.steer * dt); st.vel.x += (wx * JET.speed - st.vel.x) * k; st.vel.z += (wz * JET.speed - st.vel.z) * k; if (!aiming) st.face = Math.atan2(wx, wz); }
          else { st.vel.x *= Math.exp(-JET.drag * dt); st.vel.z *= Math.exp(-JET.drag * dt); }
        } else if (FLOW.on && !st.thrown && st.tumble <= 0) steer(dt, wantN.x, wantN.z, spd, false);
        else { st.vel.x += want.x * 3 * dt; st.vel.z += want.z * 3 * dt; st.vel.x *= Math.exp(-0.3 * dt); st.vel.z *= Math.exp(-0.3 * dt); } }
      st.vel.y -= FOOT.gravity * dt;
      if (st.jetting) st.vel.y = Math.min(st.vel.y, JET.maxUp);
      st.peakY = st.mode === 'air' ? Math.max(st.peakY, st.pos.y) : st.pos.y;
      st.pos.addScaledVector(st.vel, dt);
      // house walls push him out (below the roof)
      for (const c of (rig.colliders || [])) {
        const dx = st.pos.x - c.x, dz = st.pos.z - c.z, d = Math.hypot(dx, dz);
        if (d < c.r && st.pos.y < c.top - 1.5) { st.pos.x = c.x + dx / (d || 1) * c.r; st.pos.z = c.z + dz / (d || 1) * c.r; }
      }
      const floor = solidY(st.pos.x, st.pos.z, st.pos.y);
      if (st.pos.y <= floor) {
        const impact = -st.vel.y;
        st.pos.y = floor; st.vel.y = 0;
        if (st.mode === 'air') {
          st.mode = 'ground'; setMode('ground'); st.tumble = 0; st.jumps = 0; st.flip = 0; st.dodgeT = 0;
          // knocked flat only by a REAL fall (his: "whenever I jump I fall over" -- a double jump lands at ~14 m/s): high drop or thrown
          const drop = (st.peakY ?? st.pos.y) - floor;
          // his rule (Nov 24): he LANDS ON HIS FEET from any jump / drop (out of the sleigh, off a roof, from way up) -- a big drop is a
          // superhero SLAM (crouch-land clip, shake, boom, powder burst). Only being THROWN (a crash; later: shot / blown up) lands him
          // on his back and plays the get-up
          if (st.thrown && impact > FOOT.splat * 0.6) { st.stun = FOOT.getupT; st.stunKind = 'getup'; S.playOnce('getup', FOOT.getupSpeed); onSplat?.(st.pos.clone(), impact); sfx('debris', { vol: 1, rate: 0.6 }); }
          else if (drop > FOOT.slamDrop) { st.stun = FOOT.landT; st.stunKind = 'slam'; S.playOnce('land', FOOT.landSpeed); onSlam?.(st.pos.clone(), impact, drop); }
          else {
            sfx('snow_puff', { vol: 0.7 });
            // b94 SOFT LANDING (Korajin landSoft): landing standing still = the clip, compressed to the state's length; moving = the gait carries on
            const li = S.anim.info?.('landSoft');
            if (FLOW.on && li && drop > 0.5 && Math.hypot(st.vel.x, st.vel.z) < FLOW.landSoftMaxV && rawMag < 0.3 && !st.throwSt) { st.land = FLOW.landSoftT; S.playOnce('landSoft', li.dur / FLOW.landSoftT); }
          }
          st.thrown = false;
        }
      } else if (st.mode === 'ground' && st.pos.y > floor + 0.4) { st.mode = 'air'; st.jumps = FLOW.on ? 0 : 1; st.coyote = FLOW.coyote; st.dodgeT = 0; st.land = 0; setMode('air'); }
      // catch the sleigh: its deck passes close -> he's on it
      sleighWorld(new THREE.Vector3(0, FOOT.deckY, 0), deckW);
      st.noCatch = Math.max(0, (st.noCatch || 0) - dt);
      if (st.stun <= 0 && st.noCatch <= 0 && st.pos.distanceTo(deckW) < FOOT.catchR) {
        toSleighLocal(st.pos, st.local); st.local.y = FOOT.deckY;
        st.local.x = THREE.MathUtils.clamp(st.local.x, -FOOT.deckX, FOOT.deckX); st.local.z = THREE.MathUtils.clamp(st.local.z, FOOT.deckZ0, FOOT.deckZ1);
        st.calling = false; st.jumps = 0; st.flip = 0; setMode('deck'); sfx('debris', { vol: 0.5, rate: 1.4 });
      }
    }
    st.stun = Math.max(0, st.stun - dt);
    // b94 JUMP BUFFER (Korajin JBUF): a tap nothing could take is held FLOW.jumpBuf s and fires the frame it can (on landing)
    if (jumpUsed) st.jbuf = 0; else if (pressed && FLOW.on) st.jbuf = FLOW.jumpBuf; else st.jbuf = Math.max(0, (st.jbuf || 0) - dt);
    st.tumble = Math.max(0, st.tumble - dt);
    // b81 jetpack fuel: refills on the ground / the deck (after JET.refillDelay s), never in the air
    if (st.mode !== 'air') { st.jetting = false; st.groundT += dt; if (st.groundT > JET.refillDelay) st.fuel = Math.min(JET.fuel, st.fuel + JET.fuel / JET.refill * dt); }
    else st.groundT = 0;
    st.jetK += ((st.jetting ? 1 : 0) - st.jetK) * (1 - Math.exp(-(st.jetting ? 14 : 7) * dt));

    // place + pose him
    S.holder.position.copy(st.pos);
    const baseQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), st.face);
    // the body's facing eases on its OWN quaternion; air spins are applied on top every frame (they used to be blended back
    // into it, so flips stacked into a glitchy multi-spin). Knocked flat = the Getting Up clip, not a rotation at his feet.
    st.bodyQ.slerp(baseQ, 1 - Math.exp(-(FLOW.on ? 30 : 14) * dt));   // b94: the turn RATE lives in st.face now; this only smooths
    S.holder.quaternion.copy(st.bodyQ);
    if (st.stun <= 0 && !(st.land > 0) && st.dodgeT <= (st.dodgeT > 0 ? DODGE.blendOut : 0) && S.busy && !st.throwSt) S.endOnce();   // a dodge hands back blendOut s early
    // AIR SPINS turn round his HIPS, never his boots (his note): the cartwheel when he's thrown / hit, and the double-jump flip
    let spin = 0;
    if (st.tumble > 0) spin = st.tumbleA = (st.tumbleA || 0) + 9 * dt;                       // cartwheeling out
    else st.tumbleA = 0;
    if (st.flip > 0) {
      st.flip = Math.max(0, st.flip - dt);
      const u = 1 - st.flip / FOOT.flipT; spin = Math.PI * 2 * (u * u * (3 - 2 * u));
    }
    if (!spin && st.jetK > 0.01) spin = JET.lean * st.jetK;   // b81: a slight forward lean while the jets run (round his hips)
    if (spin) {
      const fq = _sq.setFromAxisAngle(_X, spin), q = _sq2.copy(S.holder.quaternion).multiply(fq);
      _hip.set(0, FOOT.hipY, 0);
      S.holder.position.add(_hip).sub(_hip2.set(0, FOOT.hipY, 0).applyQuaternion(q));
      S.holder.quaternion.copy(q);
    }
    const moving = (st.mode === 'deck' ? mag : Math.hypot(st.vel.x, st.vel.z) / FOOT.run) > 0.15;
    // airborne (a jump, a fall, thrown / hit) = the in-air loop straight away -- never the jump START, which looks like he's
    // pushing off the ground while he's already up (his note). Legs keep pace with the ground speed.
    const hv = Math.hypot(st.vel.x, st.vel.z), run = mag > 0.85;
    // the base role stays walk / run (the upper body + hips stance; characters.js twists the spine while it reads 'walk' / 'run');
    // AIMING, the LEGS layer (src/loco.js LOCO) takes the leg bones: fwd / back / strafe by travel vs facing, turn-in-place shuffle
    if (!FLOW.on || st.mode === 'air' || st.tumble > 0) {
      S.setIdle(st.mode === 'air' || st.tumble > 0 ? 'air' : moving ? (run ? 'run' : 'walk') : 'idle');
      if (!S.busy) S.anim.setSpeed(st.mode === 'air' || !moving ? 1 : THREE.MathUtils.clamp(hv / (run ? FOOT.runClip : FOOT.walkClip), 0.75, 1.8));
    } else { const gsp = st.mode === 'deck' ? mag * FOOT.walk : hv; S.setGait(gaitRows(gsp), gsp, GAIT); }   // b94 the weighted, phase-synced gait
    { const q = st.bodyQ, yaw = 2 * Math.atan2(q.y, q.w); let dyaw = yaw - (st.prevYaw ?? yaw); dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); st.prevYaw = yaw;
      st.turnRate = dt > 0 ? dyaw / dt : 0;
      st.legs?.update(dt, { aim: aiming, grounded: st.mode === 'ground', busy: !!S.busy || st.dodgeT > 0, vel: st.vel, face: st.face, turnRate: st.turnRate }); }
    S.airAim = aiming && st.tumble <= 0 && st.stun <= 0;   // b86 AIR SPLIT: shooting / aiming in the air = legs in the air pose, gun held up top
    if (st.dodgeT <= 0 && !st.throwSt) S.setFiring(st.firing && !moving && st.mode !== 'air');   // shooting on the move keeps his legs walking (hands stay on the gun)
    // THE CAMERA IS HIS (b61): the right pad (gun unlocked) orbits it -- x = yaw rate, y = pitch; stick right = the view turns right,
    // stick up = look up. No auto-follow (CAMERA.recentre is an opt-in). LOCKED, the aim pushed hard to a side still turns it.
    const cc = v => Math.sign(v) * Math.pow(Math.abs(v), CAMERA.curve);
    const cx = input.camX || 0, cy = input.camY || 0;
    st.camYaw -= cc(cx) * CAMERA.yawRate * dt;
    st.camPitch = THREE.MathUtils.clamp(st.camPitch - cc(cy) * CAMERA.pitchRate * dt, CAMERA.pitchMin, CAMERA.pitchMax);
    // b76 LOOK: drag right = the view turns right, drag down = look down (the camera rises: pitch is its height angle)
    st.camYaw -= (input.lookDX || 0) * LOOK.footYaw;
    st.camPitch = THREE.MathUtils.clamp(st.camPitch + (input.lookDY || 0) * LOOK.footPitch, CAMERA.pitchMin, CAMERA.pitchMax);
    updateThrow(dt);
    st.straightT = (mag > 0.85 && Math.abs(mx) < 0.35 && Math.abs(cx) < 0.1 && !input.lookDown && !aiming) ? st.straightT + dt : 0;
    if (CAMERA.recentre && st.straightT > CAMERA.recentreAfter) {
      let dy = st.face - st.camYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      st.camYaw += dy * (1 - Math.exp(-CAMERA.recentreRate * dt));
    }
    jet.update(dt, { worn: !!input.jetOn, thrust: st.jetK, fuel01: st.fuel / JET.fuel, onFoot: true, vel: st.vel, t });
    st.zoom += ((st.mode === 'air' || st.stun > 0 ? 1.5 : 1) + st.kick - st.zoom) * (1 - Math.exp(-2.5 * dt));
    st.kick *= Math.exp(-1.2 * dt);
  }

  function cameraUpdate(dt) {
    // an orbit round a pivot over his shoulders: yaw = st.camYaw, height angle = st.camPitch (CAMERA)
    const back = new THREE.Vector3(Math.sin(st.camYaw), 0, Math.cos(st.camYaw)), D = CAMERA.dist * st.zoom;
    const want = st.pos.clone().addScaledVector(back, -D * Math.cos(st.camPitch)); want.y = st.pos.y + CAMERA.pivotY + D * Math.sin(st.camPitch);
    want.y = Math.max(want.y, groundH(want.x, want.z) + 1.2);
    for (const c of (rig.colliders || [])) if (c.r > 0 && (want.x - c.x) ** 2 + (want.z - c.z) ** 2 < (c.r + 1) ** 2) want.y = Math.max(want.y, c.top + 1.5);   // never inside a house
    if (st.camPos.lengthSq() === 0 || st.camPos.distanceTo(want) > 60) st.camPos.copy(want);
    st.camPos.lerp(want, 1 - Math.exp(-(st.mode === 'air' || st.tumble > 0 ? 2.2 : 5) * dt));
    camera.position.copy(st.camPos);
    if (st.jetK > 0.01) { const k = JET.shake * st.jetK; camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k; camera.position.z += (Math.random() - 0.5) * k; }
    // the look point eases too, so a tumbling / bouncing Santa never whips the camera round
    _look.set(st.pos.x + back.x * CAMERA.lookAhead, st.pos.y + CAMERA.pivotY, st.pos.z + back.z * CAMERA.lookAhead);
    if (st.camLook.lengthSq() === 0 || st.camLook.distanceTo(_look) > 60) st.camLook.copy(_look);
    st.camLook.lerp(_look, 1 - Math.exp(-(st.tumble > 0 || st.mode === 'air' ? 7 : 8) * dt));   // the LOOK stays on him; the position eases
    camera.lookAt(st.camLook);
    if (camera.fov !== 60) { camera.fov = 60; camera.updateProjectionMatrix(); }
  }

  return {
    st, update, cameraUpdate, sleighInput, eject,
    get active() { return st.ready && st.mode !== 'seat'; },
    get santa() { return st.santa; },
    /** where the reticle rests when he's on foot: ahead of the camera, at about his height */
    aimRest(out) { const b = new THREE.Vector3(Math.sin(st.camYaw), 0, Math.cos(st.camYaw)); return out.copy(st.pos).addScaledVector(b, 22).setY(st.pos.y + 1.0 + 22 * Math.tan(CAMERA.pitch0 - st.camPitch) * 0.6); },
    get dodging() { return st.dodgeT > 0; },
    get jetting() { return st.jetting; },
    setFiring(on) { st.firing = on; },
    /** b74: drawn / cocked with a gun or the grenade = he turns to the crosshair without the firing clip */
    setAiming(on) { st.aiming = on; },
    /** what he holds: a WEAPONS key (the gun shows), 'grenade' (the ornament bomb in his hand, the gun hidden) or null (unarmed) */
    setHeld(item, isGun) {
      st.held = item; const S = st.santa; if (!S) return;
      if (S.gun?.g) S.gun.g.visible = !!isGun;
      S.setArmed?.(!!isGun);   // b75: no gun = his own arms (relaxed clips), not the invisible gun's hold
      if (st.handBomb) { const u = st.handBomb.userData; if (u.gone > 0) u.gone -= 1 / 60; st.handBomb.visible = item === 'grenade' && !(u.gone > 0); }
    },
    throwCock, throwGo, throwCancel, get throwing() { return st.throwSt; },
    /** the bomb's release point once the throw lets go (once), else null */
    takeThrow() { const p = st.throwOut; st.throwOut = null; return p || null; },
    handPos(out) { if (st.handBomb) st.handBomb.getWorldPosition(out); else out.copy(st.pos).setY(st.pos.y + 1.6); return out; },
    /** a blow from an enemy: 'small' = knocked back a few metres + a stagger (lands on his feet); 'big' = sent flying, lands on his
     *  back, gets up. Only on foot (the sleigh shields him). */
    knock(dir, kind = 'small') {
      if (!st.ready || st.mode === 'seat' || st.mode === 'deck' || st.stun > 0 || st.inv > 0) return false;   // a dodge's i-frames
      const big = kind === 'big';
      st.vel.set(dir.x * (big ? 12 : 7), big ? 8 : 4.5, dir.z * (big ? 12 : 7));
      st.mode = 'air'; setMode('air'); st.peakY = st.pos.y; st.jumps = 2; st.noCatch = FOOT.noCatch;
      if (big) { st.thrown = true; st.tumble = 0.9; st.kick = 0.6; } else st.kick = 0.25;
      st.face = st.heading = Math.atan2(-dir.x, -dir.z);   // knocked backwards, facing the brute
      return true;
    },
    crashZoom(k) { st.kick = Math.max(st.kick, k); },
  };
}
