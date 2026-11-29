// Animation: Mixamo clips from colinwillow/retarget-anims (Y Bot, copied into models/anims/), retargeted at load onto
// each character's OWN rest skeleton (src/retarget.js), cached per (character, clip), crossfaded by role.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { retargetClip } from './retarget.js';

// role -> clip file stem, per character kind. Add a role here + drop the GLB in models/anims/.
export const CLIPS = {
  santa: {
    idle: 'Rifle_Idle_2', fire: 'Firing_Rifle_2', walk: 'Rifle_Walk', run: 'Rifle_Run', jump: 'Jumping_5', air: 'Floating', getup: 'Getting_Up', land: 'Landing',   // b86: air (jump + jetpack) = Mixamo Floating (his pick; was Falling_Idle)
    tipsy: 'Drunk_Idle', dance: 'Silly_Dancing', cheer: 'Cheering',
    uidle: 'Drunk_Idle', uwalk: 'Walking', urun: 'Standard_Run',   // b75 UNARMED (nothing on the ring / the grenade): his own arms, no gun hold
    roll: 'Sprinting_Forward_Roll', dodgeBack: 'Jump_Backward',   // b61 DODGE (in place; onfoot.js moves him). Strafe / backpedal legs: src/loco.js
    landSoft: 'Fall_A_Land_To_Standing_Idle_01',   // b94 the SOFT landing (Korajin landing_soft: a standing landing, compressed to FLOW.landSoftT)
  },
  elf: {
    idle: 'Idle_14', happy: 'Happy_Idle', walk: 'Walking', run: 'Standard_Run', jump: 'Jumping_5', air: 'Falling_Idle',
    samba: 'Samba_Dancing', hiphop: 'Hip_Hop_Dancing', wave_dance: 'Wave_Hip_Hop_Dance', wave: 'Waving',
    sit: 'Sitting_Idle_3', cheer: 'Cheering', cheer_sit: 'Cheering_While_Sitting',
  },
  snowman: { idle: 'Mutant_Breathing_Idle', roar: 'Mutant_Roaring', hit: 'Hit_Reaction', die: 'Mutant_Dying',
    walk: 'Mutant_Walking', run: 'Mutant_Run', swipe: 'Mutant_Swiping', punch: 'Mutant_Punch', jump: 'Mutant_Jump_Attack', flex: 'Mutant_Flexing_Muscles_1',
    scoop: 'Pick_Up_Item', throw: 'Throw', getup: 'Getting_Up' },
};

// ONE-SHOT roles (everything else LOOPS): a loop gets its wrap closed (cleanClip), a one-shot only loses the duplicate first key.
export const ONCE = { santa: ['jump', 'getup', 'land', 'landSoft', 'cheer', 'roll', 'dodgeBack'], elf: ['jump', 'cheer', 'cheer_sit', 'wave'], snowman: [] };
// ROOT TRAVEL (b67 DODGE SYNC, his: "he moves before the animation"): these one-shots carry their own travel -- at bake the hips
// path (holder frame) becomes a normalised travel curve (travelAt) and the hips' horizontal drift is pinned to the first key, so
// the code moves him exactly as the clip moves (onfoot.js). dir = +1 forward / -1 backward: hips motion AGAINST dir is not travel
// (the roll's hips swinging back over his feet while he rises still counts as height change, the back hop's settle does not).
export const ROOT = { santa: { roll: 1, dodgeBack: -1 } };

/** THE HITCH (b67, measured): every retargeted clip opened with a DUPLICATE key (frame 0 == frame 1, ~0.07 deg max bone step vs
 *  5-25 deg a frame mid-clip) -- a loop froze one frame (33 ms) every cycle: Rifle_Walk / Rifle_Run / Firing_Rifle_2 (a 10-frame
 *  loop: 10% of it frozen) / Falling_Idle / the loco legs. Drops that key. A LOOP whose last key still differs from its first
 *  (Rifle_Walk: 2.2 deg RightLeg) gets the wrap blended: the last `win` s ease onto the first key. Returns the numbers. */
/** FINGERS HOLD STILL (b88, his: "the fingers are glitching around"): the Y Bot's finger keys don't carry over to his ARP
 *  fingers cleanly (they flick frame to frame). Each finger track is frozen at its middle key -- a steady grip per clip. */
export function stillFingers(clip) {
  clip.tracks = clip.tracks.map(t => {
    if (!/Thumb|Index|Middle|Ring|Pinky/.test(t.name)) return t;
    const k = t.getValueSize(), n = t.times.length, m = n >> 1;
    return new t.constructor(t.name, [0], Array.from(t.values.subarray(m * k, m * k + k)));
  });
  return clip;
}

export function cleanClip(clip, { loop = true, win = 0.15 } = {}) {
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), I = new THREE.Quaternion();
  const T = clip.tracks; if (!T.length) return {};
  const n = T[0].times.length; if (n < 4 || T.some(t => t.times.length !== n)) return {};
  const ang = (t, i, j) => t.getValueSize() === 4 ? qa.fromArray(t.values, i * 4).angleTo(qb.fromArray(t.values, j * 4)) * 57.2958 : 0;
  const pos = (t, i, j) => t.getValueSize() === 3 ? Math.hypot(t.values[i * 3] - t.values[j * 3], t.values[i * 3 + 1] - t.values[j * 3 + 1], t.values[i * 3 + 2] - t.values[j * 3 + 2]) : 0;
  const hip = T.find(t => t.getValueSize() === 3), hipScale = hip ? Math.abs(hip.values[1]) || 1 : 1;
  const dup = Math.max(...T.map(t => ang(t, 0, 1))), dupP = hip ? pos(hip, 0, 1) / hipScale : 0, out = { dupDeg: +dup.toFixed(2) };
  let tracks = T;
  if (dup < 0.2 && dupP < 0.002) {   // drop key 0, every track gets its OWN times array (retargetClip shares one)
    const t0 = T[0].times[1];
    tracks = T.map(t => { const k = t.getValueSize(), times = new Float32Array(n - 1), vals = new Float32Array((n - 1) * k);
      for (let i = 1; i < n; i++) times[i - 1] = t.times[i] - t0; vals.set(t.values.subarray(k)); return new t.constructor(t.name, times, vals); });
    clip.duration = Math.max(1 / 60, clip.duration - t0); out.dropped = +t0.toFixed(3);
  }
  const m = tracks[0].times.length, last = m - 1;
  out.wrapDeg = +Math.max(...tracks.map(t => ang(t, last, 0))).toFixed(2);
  if (loop && out.wrapDeg > 0.5) {
    const dur = tracks[0].times[last], from = dur - Math.min(win, dur / 3);
    for (const t of tracks) {
      const k = t.getValueSize(), v = t.values;
      if (k === 4) qc.fromArray(v, last * 4).invert().multiply(qb.fromArray(v, 0));   // correction: last -> first, in local space
      for (let i = 0; i <= last; i++) {
        if (t.times[i] < from) continue;
        let w = (t.times[i] - from) / (dur - from); w = w * w * (3 - 2 * w);
        if (k === 4) { qa.fromArray(v, i * 4).multiply(qb.copy(I).slerp(qc, w)); qa.toArray(v, i * 4); }
        else if (k === 3) for (let c = 0; c < 3; c++) v[i * 3 + c] += (v[c] - v[last * 3 + c]) * w;
      }
    }
    out.wrapFixed = true;
  }
  clip.tracks = tracks; clip.resetDuration?.(); clip.duration = tracks[0].times[last];
  return out;
}

/** a root-travel curve from the clip's hips path in `frame` (the holder): returns { times, f (0..1 cumulative), dur } and pins the
 *  hips' horizontal position to the first key (the code carries the travel) */
function rootTravel(clip, liveScene, dir) {
  const tr = clip.tracks.find(t => /Hips\.position$/.test(t.name)); if (!tr) return null;
  let hips = null; liveScene.traverse(o => { if (!hips && /Hips$/.test(o.name) && o.isBone) hips = o; });
  const frame = liveScene.parent?.parent || liveScene.parent || liveScene; if (!hips) return null;   // characters.js prep: holder > inner (scaled, maybe turned PI) > scene
  frame.updateMatrixWorld(true);
  const M = new THREE.Matrix4().copy(frame.matrixWorld).invert().multiply(hips.parent.matrixWorld), Mi = M.clone().invert();
  const n = tr.times.length, P = [], v = new THREE.Vector3();
  for (let i = 0; i < n; i++) P.push(v.fromArray(tr.values, i * 3).applyMatrix4(M).clone());
  const f = new Float32Array(n); let acc = 0;
  for (let i = 1; i < n; i++) { const dy = P[i].y - P[i - 1].y, dz = Math.max(0, (P[i].z - P[i - 1].z) * dir); acc += Math.hypot(dy, dz, (P[i].x - P[i - 1].x) * 0.3); f[i] = acc; }
  if (acc <= 1e-6) return null;
  for (let i = 0; i < n; i++) f[i] /= acc;
  for (let i = 0; i < n; i++) { v.set(P[0].x, P[i].y, P[0].z).applyMatrix4(Mi); v.toArray(tr.values, i * 3); }   // keep the height, pin the drift
  return { times: Float32Array.from(tr.times), f, dur: clip.duration, drift: +Math.hypot(P[n - 1].x - P[0].x, P[n - 1].z - P[0].z).toFixed(2), peak: +Math.max(...P.map(p => Math.abs(p.z - P[0].z))).toFixed(2) };
}

/** THE FROZEN-POSE T-POSE (b91, measured with a headless probe of the real throw path): three.js PropertyMixer.apply() only writes
 *  a bone when its mixed value CHANGED since the previous frame (it compares the two accumulation buffers). makeSanta resets every
 *  bone to its bind pose before the mixer runs (characters.js update), so any pose that holds still -- the throw frozen at its
 *  wind-up (timeScale 0), a ONCE clip clamped on its last frame, a one-key finger track -- was skipped and the bone stayed at BIND:
 *  the arm read 143 deg off bind on the last moving frame and 3 deg on every frozen one. Re-write every active binding each frame. */
function writeAll(mixer) {
  const B = mixer._bindings, n = mixer._nActiveBindings, k = mixer._accuIndex;
  if (!B) return;
  for (let i = 0; i < n; i++) { const pm = B[i], s = pm.valueSize; pm.binding.setValue(pm.buffer, k * s + s); }
}

/** an UPPER-BODY copy of a clip (b91): every track but the Hips (rotation + travel) and the legs -- laid over the locomotion at
 *  weight s / (1 - s) against its ~1 so each upper bone sums to 1 and the legs keep walking (the b86 air split's recipe) */
export const UPPER_SKIP = /(Hips|UpLeg|Leg|Foot|Toe)[^.]*\.(quaternion|position)$/;
export function upperOnly(clip, name) {
  const c = clip.clone(); c.name = name || clip.name + '_upper'; c.tracks = c.tracks.filter(t => !UPPER_SKIP.test(t.name)); return c;
}

const loader = new GLTFLoader();
const srcCache = new Map();
function loadSrc(stem) {
  if (!srcCache.has(stem)) srcCache.set(stem, new Promise((res, rej) => loader.load(`./models/anims/${stem}.glb`, g => res({ scene: g.scene, clip: g.animations[0] }), undefined, rej)));
  return srcCache.get(stem);
}

/** GAIT MEASURE (b94, Korajin's `npm run gait` + GAIT.phase, measured at bake instead of by a tool): in the SOURCE clip, the
 *  direction it walks (the planted foot's velocity relative to the hips, negated), its speed in hip heights / s, and the clip phase
 *  where the LEFT foot is furthest forward along that direction -- so every moving clip can be laid on ONE shared phase (Korajin
 *  m189 gaitSync: "two clocks" = one clip's feet forward while the other's are back = the stutter in every blend). */
function gaitMeasure(scene, clip) {
  const f = {}; scene.traverse(o => { if (/LeftFoot$/.test(o.name)) f.L = o; if (/RightFoot$/.test(o.name)) f.R = o; if (/Hips$/.test(o.name)) f.H = o; });
  if (!f.L || !f.R || !f.H) return null;
  const mixer = new THREE.AnimationMixer(scene), a = mixer.clipAction(clip); a.play();
  const n = Math.max(12, Math.round(clip.duration * 60)), pL = [], pR = [], pH = [];
  for (let i = 0; i <= n; i++) {
    mixer.setTime(clip.duration * i / n); scene.updateMatrixWorld(true);
    pL.push(f.L.getWorldPosition(new THREE.Vector3())); pR.push(f.R.getWorldPosition(new THREE.Vector3())); pH.push(f.H.getWorldPosition(new THREE.Vector3()));
  }
  a.stop(); mixer.uncacheRoot(scene);   // stop() restores the source's rest (it is shared with other bakes)
  const minY = Math.min(...pL.map(p => p.y), ...pR.map(p => p.y)), hip0 = Math.max(1e-3, pH[0].y), dtF = clip.duration / n;
  let vx = 0, vz = 0, c = 0;
  for (let i = 0; i < n; i++) {
    const low = pL[i].y < pR[i].y ? pL : pR;
    if (low[i].y > minY + hip0 * 0.04) continue;
    vx -= ((low[i + 1].x - pH[i + 1].x) - (low[i].x - pH[i].x)) / dtF; vz -= ((low[i + 1].z - pH[i + 1].z) - (low[i].z - pH[i].z)) / dtF; c++;
  }
  if (!c) return null;
  vx /= c; vz /= c; const sp = Math.hypot(vx, vz); if (sp < 1e-4) return null;
  const fx = vx / sp, fz = vz / sp;
  let best = -1e9, bi = 0;
  for (let i = 0; i < n; i++) { const d = (pL[i].x - pH[i].x) * fx + (pL[i].z - pH[i].z) * fz; if (d > best) { best = d; bi = i; } }
  return { speed: sp / hip0, tMax: clip.duration * bi / n };
}
// the roles laid on the shared gait phase (b94); each is measured at bake
export const GAIT_ROLES = { santa: ['walk', 'run', 'uwalk', 'urun'], elf: [], snowman: [] };

/**
 * animator(kind, restScene, liveScene): restScene = an untouched copy of the character (never posed), liveScene = the
 * instance in the world. play(role) loads + retargets on first use, then blends.
 * b94 THE WEIGHT TABLE (Korajin skinWeights): every action this animator owns has a target weight; each frame its weight is damped
 * toward it on ONE half-life (so a table that sums to 1 keeps summing to 1 mid-blend -- a dip shows the bind pose). play(role) =
 * { role: 1 } (half-life ~fade / 3, the old crossFadeTo length); gait(rows) = a weighted idle / walk / run blend whose moving clips
 * share one phase (Korajin gaitSync): the phase advances at the weighted cycle rate, each clip's time is written from it plus its
 * measured left-foot-forward offset, each clip's rate = ground speed / its measured speed (clamped tsLo..tsHi) -- feet in step.
 */
export function animator(kind, restScene, liveScene) {
  const mixer = new THREE.AnimationMixer(liveScene);
  const baked = new Map();      // role -> Promise<AnimationAction>
  const ready = new Map();      // role -> AnimationAction once baked
  const meta = new Map();       // role -> { dur, travel, clean, gait } once baked
  const W = new Map();          // action -> { cur, want }
  let current = null, currentRole = null, hl = 0.06, gaitOn = false, gRows = null, gSp = 0, gLim = null, gph = 0;
  const gaitActs = new Set();
  const action = role => {
    if (!baked.has(role)) baked.set(role, (async () => {
      const stem = CLIPS[kind][role]; if (!stem) throw new Error('no clip for ' + kind + '.' + role);
      const { scene, clip } = await loadSrc(stem);
      const rc = retargetClip(scene, clip, restScene, { name: role });
      const clean = cleanClip(rc, { loop: !(ONCE[kind] || []).includes(role) });
      if (kind === 'santa') stillFingers(rc);   // his note (b88): the fingers jittered -- one held grip per clip
      const dir = ROOT[kind]?.[role], travel = dir ? rootTravel(rc, liveScene, dir) : null;
      let gait = null;
      if ((GAIT_ROLES[kind] || []).includes(role)) {
        try { const g = gaitMeasure(scene, clip); if (g) { const tc = g.tMax - (clean.dropped || 0); gait = { speed: g.speed, phase: (((tc / rc.duration) % 1) + 1) % 1 }; } } catch (e) { console.warn('gait measure', role, e); }
        console.log('gait', kind, role, stem, gait ? { hipH_s: +gait.speed.toFixed(3), phase: +gait.phase.toFixed(3) } : 'no measure');
      }
      meta.set(role, { dur: rc.duration, travel, clean, gait });
      if (clean.dropped || clean.wrapFixed || travel) console.log('anim', kind, role, stem, clean, travel ? { drift: travel.drift, peak: travel.peak } : '');
      const a = mixer.clipAction(rc); ready.set(role, a); return a;
    })());
    return baked.get(role);
  };
  function setTable(entries, fade) {
    for (const v of W.values()) v.want = 0;
    for (const [a, w] of entries) { let v = W.get(a); if (!v) { v = { cur: 0, want: 0 }; W.set(a, v); } v.want += w; }
    hl = Math.max(0.015, fade / 3);
  }
  function leaveGait() {   // the moving clips fading out keep their last rate (never frozen mid-stride)
    for (const a of gaitActs) a.timeScale = a.userData_ts || 1;
    gaitActs.clear(); gaitOn = false;
  }
  return {
    mixer, roles: Object.keys(CLIPS[kind]),
    get role() { return currentRole; },
    /** baked facts for a role (null until it has loaded): { dur, travel, clean, gait } */
    info(role) { return meta.get(role) || null; },
    /** ROOT TRAVEL: the share (0..1) of the role's own travel done at clip time t (onfoot.js drives the dodge with it) */
    travelAt(role, t) {
      const tv = meta.get(role)?.travel; if (!tv) return null;
      const T = tv.times, n = T.length; if (t <= T[0]) return 0; if (t >= T[n - 1]) return 1;
      let i = 1; while (i < n - 1 && T[i] < t) i++;
      const k = (t - T[i - 1]) / (T[i] - T[i - 1] || 1); return tv.f[i - 1] + (tv.f[i] - tv.f[i - 1]) * k;
    },
    get current() { return current; },
    async play(role, fade = 0.18, { once = false, speed = 1 } = {}) {
      if (role === currentRole && !gaitOn) return current;
      if (gaitOn) leaveGait();
      currentRole = role;
      const a = await action(role);
      if (currentRole !== role || gaitOn) return a;    // a newer request won while this one loaded
      const v = W.get(a);
      if (once || !v || v.cur < 0.01) a.reset();       // re-entering a ONE-SHOT always rewinds; a loop still showing keeps its time (no pop)
      a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.timeScale = speed; a.paused = false;
      setTable([[a, 1]], fade);
      current = a;
      return a;
    },
    /** b94 the GAIT: rows [[role, weight, ref m/s (0 = not synced, plays at 1x)]], sp = ground speed (m/s), label = the role name
     *  the rest of the code sees (the dominant one), lim = { tsLo, tsHi, fade }. Call every frame while it is the base. */
    gait(rows, sp, label, lim) {
      const entries = [];
      let tot = 0;
      for (const r of rows) { if (!(r[1] > 1e-4)) continue; const a = ready.get(r[0]); if (!a) { action(r[0]).catch(() => {}); continue; } entries.push([a, r[1], r]); tot += r[1]; }
      if (!entries.length) { if (!gaitOn) this.play(label); return; }
      if (!gaitOn) { gaitOn = true; for (const [a] of entries) { const v = W.get(a); if (!v || v.cur < 0.01) a.reset(); } }
      currentRole = label; gRows = entries; gSp = sp; gLim = lim;
      for (const [a] of entries) { a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; a.paused = false; }
      setTable(entries.map(([a, w]) => [a, w / tot]), lim.fade ?? 0.165);
      let best = entries[0]; for (const e of entries) if (e[1] > best[1]) best = e; current = best[0];
    },
    /** playback speed of the current clip (legs matched to ground speed) */
    setSpeed(s) { if (current && !gaitOn) current.timeScale += (s - current.timeScale) * 0.2; },
    preload(...roles) { return Promise.all(roles.map(action)); },
    update(dt) {
      if (gaitOn && gRows) {   // ONE PHASE for every moving clip (Korajin gaitSync)
        let fw = 0, ww = 0;
        for (const [a, w, r] of gRows) { if (!(r[2] > 0)) continue; const ts = THREE.MathUtils.clamp(gSp / r[2], gLim.tsLo, gLim.tsHi); a.userData_ts = ts; fw += w * ts / Math.max(0.05, a.getClip().duration); ww += w; }
        if (ww > 0) {
          gph = (gph + fw / ww * dt) % 1;
          for (const [a, w, r] of gRows) {
            if (r[2] > 0) { gaitActs.add(a); const d = a.getClip().duration, ph = meta.get(r[0])?.gait?.phase || 0; a.timeScale = 0; a.time = ((gph + ph) % 1) * d; }
            else a.timeScale = 1;
          }
        }
      }
      const k = 1 - Math.pow(0.5, dt / hl);
      for (const [a, v] of W) {
        v.cur += (v.want - v.cur) * k;
        if (v.want > 0 || v.cur > 0.002) { if (!a.isScheduled()) a.play(); a.enabled = true; a.setEffectiveWeight(v.cur); }
        else { a.setEffectiveWeight(0); a.stop(); W.delete(a); gaitActs.delete(a); }
      }
      mixer.update(dt); writeAll(mixer);
    },
  };
}
