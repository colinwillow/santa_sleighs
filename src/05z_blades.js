// ================================================================ ROLLERBLADES (Colin, Dec 11: "rollerblading would solve a lot of this verticality, transferring from ground
// to walls ... you'd be rolling around instead of running, that's where the speed comes from, and we could add boost to the blades"). Ported from his ROLLER GIRL
// (github.com/colinwillow/rollergirl). Self-contained here so the blades can become a pickup elsewhere later: BLADES.on(where) decides; the arena turns them on.
//
// THE SKATE CLIPS: his roller_girl.glb clips (his Mixamo rig) packed by tools/skate_clips.py into models/characters/skate_clips.json (the dance-clip format:
// the rig's rest + int16 bone turns + the hips path) and retargeted onto every hero at load through 07's retargetClips, exactly as the dance is (rec.act.sk_*).
const SKC = { url: './models/characters/skate_clips.json?v=' + BUILD, p: null };   /* (r159's hero, alien_rollerskate_blue.glb: all 48 of its clips) */
function skcSrc() { return SKC.p || (SKC.p = fetch(SKC.url).then(r => r.json()).then(J => {
  const g = new THREE.Group(), bs = J.rig.map(r => { const b = new THREE.Bone(); b.name = r[0]; b.position.set(r[2], r[3], r[4]); b.quaternion.set(r[5], r[6], r[7], r[8]); b.scale.set(r[9], r[10], r[11]); return b; });
  J.rig.forEach((r, i) => (r[1] >= 0 ? bs[r[1]] : g).add(bs[i])); g.updateMatrixWorld(true);
  const un = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const hips = J.rig.find(r => /Hips$/.test(r[0])), clips = [];
  for (const [name, C] of Object.entries(J.clips)) { const times = new Float32Array(C.n); for (let i = 0; i < C.n; i++) times[i] = i / C.fps; const tracks = [];
    for (const [bn, s] of Object.entries(C.q)) { const a = new Int16Array(un(s)), v = new Float32Array(a.length); for (let i = 0; i < a.length; i++) v[i] = a[i] / 32767; tracks.push(new THREE.QuaternionKeyframeTrack(bn + '.quaternion', times, v)); }
    for (const [bn, q] of Object.entries(C.qc || {})) { const v = q.map(x => x / 32767); tracks.push(new THREE.QuaternionKeyframeTrack(bn + '.quaternion', [0, C.dur], [...v, ...v])); }   /* a still bone: one key */
    if (hips && C.hp) tracks.push(new THREE.VectorKeyframeTrack(hips[0] + '.position', times, new Float32Array(un(C.hp))));
    clips.push(new THREE.AnimationClip('sk_' + name, C.dur, tracks)); }
  const rest = {}; g.traverse(o => { if (o.isBone) rest[o.name] = o.quaternion.clone(); }); return { rig: g, clips, rest }; }).catch(e => { console.warn('skate clips', e); return null; })); }
// (Colin on 1602) THE FRAME: the retarget maps each bone's MODEL-space rotation from rest, so two rigs whose rests stand in different model frames (an Armature turned
// one way on one, the other way on the other) would get every turn conjugated -- contorted. The source rig's root is turned so its rest UP (hips -> head) and
// RIGHT (the hip line) are hers, before the retarget (and back after: the source is shared by every hero)
function skcAlign(src, tgt) { const r = src.children.find(o => o.name === 'root') || src.children[0]; if (!r) return; r.quaternion.identity(); src.updateMatrixWorld(true); if (!tgt) return;
  const basis = sc => { sc.updateMatrixWorld(true); const qi = sc.getWorldQuaternion(new THREE.Quaternion()).invert(), o = sc.getWorldPosition(new THREE.Vector3()), f = n => { let b = null; sc.traverse(x => { if (!b && x.isBone && x.name.endsWith(n)) b = x; }); return b ? b.getWorldPosition(new THREE.Vector3()).sub(o).applyQuaternion(qi) : null; };
    const H = f('Hips'), Hd = f('Head'), L = f('LeftUpLeg'), R = f('RightUpLeg'); if (!H || !Hd || !L || !R) return null; const up = Hd.sub(H).normalize(), rt = R.sub(L); rt.addScaledVector(up, -rt.dot(up)).normalize();
    return new THREE.Matrix4().makeBasis(rt, up, new THREE.Vector3().crossVectors(rt, up)); };
  const S = basis(src), T = basis(tgt); if (!S || !T) return; const q = new THREE.Quaternion().setFromRotationMatrix(T.clone().multiply(S.clone().transpose())); if (q.w < .9999) { r.quaternion.copy(q); src.updateMatrixWorld(true); } SKC.align = SKC.align || {}; SKC.align[tgt.name || 'hero'] = +(2 * Math.acos(Math.min(1, Math.abs(q.w))) * 180 / Math.PI).toFixed(1); }
// onto a hero: retargeted from her REST (as danceAttach), each clip as a lower / upper pair of actions held at weight 0 (animate() plays them as an 'over' clip)
function skcAttach(rec) { return skcSrc().then(D => { if (!D || !rec.restLocal || rec.act.sk_coasting) return;
  const keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]); for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); }
  skcAlign(D.rig, rec.scene);   /* the source's rest frame turned onto hers (identity where they already agree) */
  let cs; try { cs = retargetClips(D.rig, D.clips, rec.scene, rec.skcCache = { lean: rec.def.leanFix || 0, modelDirs: true }); } finally { skcAlign(D.rig, null); rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); rec.scene.updateMatrixWorld(true); }
  for (const c of cs) { c.tracks = c.tracks.filter(t => !!rec.scene.getObjectByName(t.name.slice(0, t.name.lastIndexOf('.'))));
    try { if (typeof danceGround === 'function') danceGround(rec, c); } catch (e) {}   /* (feet on the floor: the same hips-height correction as the dance) */
    const half = (keepLo, tag) => { const h = c.clone(); h.name = c.name + tag; h.tracks = h.tracks.filter(t => keepLo(LOWER.test(t.name))); return h; };
    const pair = { lo: rec.mixer.clipAction(half(lo => lo, '|lo')), up: rec.mixer.clipAction(half(lo => !lo, '|up')) };
    for (const a of [pair.lo, pair.up]) { a.play(); a.setEffectiveWeight(0); a.timeScale = 0; }
    rec.act[c.name] = pair; rec.W[c.name] = { lo: 0, up: 0 };
    if (charId === rec.def.id && model === rec.scene) { act[c.name] = pair; W[c.name] = rec.W[c.name]; } }
  rec.skc = cs.map(c => c.name + ':' + c.duration.toFixed(2)); }); }

// ---------------------------------------------------------------- THE SKATE MODEL: rollergirl r159's controller (Colin, Dec 11: "pull all of the work I've already done"),
// its numbers verbatim (SK), on the arena's SDF (the quarter pipe, the sheer walls, the goal mouths and the cube craters are one surface). Our walls are a true 90 deg
// (his heightfield stops at 88), so her heading is a TANGENT VECTOR carried over the surface. His rules, as r159 has them:
//   STANCE is a state (+1 / -1, fakie): every control is read against her LEADING end; rolling back past 1.2 m/s flips it (up a wall forward, back down fakie);
//   the BRAKE is a latch with a real zone (thumb behind the leading end past -.35): 20 m/s2, no steering, and a held brake HOLDS her (r131); a fresh back-press
//   when stopped is not a brake: she pivots to the thumb and pushes off. DRIVE is the thumb's strength (smooth .45 -> .85, half-life .12): "how hard the thumb
//   pushes is how hard she skates"; the PUSH is a stroke (a half-sine shove of 7.4 x kV x (1 - .86 v/27) on a period .52-1.05 x kP, the phase crossing the
//   plant), warm re-press within .45 s; the CARVE redirects, never deletes (gripA / v); the turn brake, roll .04, coast .12 only after 1.2 s on the flat with no
//   push; REST: a linear creep only below 2.5 m/s, a snap to rest under .45 m/s; PUMP down a transition; gravity 20 along the surface (none at rest); the lip
//   launch (v.n > .6, before the snap), VERT (off a face steeper than 65 deg: straight up + an auto 180 over .6 of the air), wall peel below 3 m/s; the
//   POP (12.5 along popDir, ADDED); AIR: upright, the stick a heading (14 rad/s) + 11 m/s2 of drift (8 a flight); LANDING: a graze keeps its speed (.85 graze2),
//   the stance read from her body vs her travel (55 deg), squared onto her line between. STEER-FRAME LATCH: a held thumb keeps its world direction while the
//   camera swings (catching up only as the thumb itself turns, .5 rad). CAMERA: his bearing follow (a critically damped spring on her TRAVEL bearing, 2.6 x
//   clamp(hs / 5, .3, 1.4), .5 in the air; only after .55 s off the right stick), the boom out with speed (.17 / m/s, + .7 boosting), FOV + 11 rush (+ 9 boost).
var BLADES = { want: (() => { try { return localStorage.getItem('santa.arenablades') !== '0'; } catch (e) { return true; } })(),
  g: 20, roll: .04, coast: .12, coastAfter: 1.2, grip: 7, gripA: 40, turn: 10, turnV: 3.3, turnRef: 14, turnBrake: .09, pushV: 7.4, softAt: .45, hardAt: .85, softK: .8, hardK: 1.45,
  softP: 1.1, hardP: .62, hardFade: 20, taper: .86, pushMax: 27, pushFast: .52, pushDur: 1.05, pushEase: 15, strokeDur: .34, plant: .30, grace: .45, ahead: .2,
  back: -.35, brake: 20, fakieAt: 1.2, swivRate: 6, foldT: .35, skScale: 1.35, lift: .153, idleMode: (() => { try { return localStorage.getItem('santa.skidle3') || 'NEUTRAL'; } catch (e) { return 'NEUTRAL'; } })(), idleClip: 'sk_idle_normal', idleSplit: (() => { try { return localStorage.getItem('santa.skidlesplit') !== 'OFF'; } catch (e) { return true; } })(), idleLo: (() => { try { return localStorage.getItem('santa.skidlelo') || 'sk_idle_normal'; } catch (e) { return 'sk_idle_normal'; } })(), idleUp: 'calm' /* (1680, Colin on 1679: "a very basic Mixamo idle" -- the shared 'idle' clip is a GUN-READY stance, arms up; the skate pack's plain standing idle) */,  boostPose: (() => { try { return localStorage.getItem('santa.skboostpose2') === 'BRACE'; } catch (e) { return false; } })(),   /* (1866) true = BRACE; STRIDE (false) the default now (a new key) */ sprintHeld: false, rhHold: false, rightBoost: (() => { try { return localStorage.getItem('santa.skrhold') !== 'SPRINT'; } catch (e) { return true; } })(), sprintAt: .12, sprintPush: 1.45, sprintMax: 1.35, armsFree: (() => { try { return localStorage.getItem('santa.skarms') !== 'GUN'; } catch (e) { return true; } })(), airRot: (() => { try { return localStorage.getItem('santa.skair') !== 'DRIFT'; } catch (e) { return true; } })(), airPitch: 6.5, airYaw: 9, airTuck: (() => { try { return localStorage.getItem('santa.sktuck3') || 'ROT'; } catch (e) { return 'ROT'; } })(), djV: 9, djDur: .55, gDodgeUp: 5.5, flipFrame: (() => { try { return localStorage.getItem('santa.skflipframe') || 'BODY'; } catch (e) { return 'BODY'; } })(), reverse: true, revAt: 1, tstop: (() => { try { return localStorage.getItem('santa.sktstop') !== 'OFF'; } catch (e) { return true; } })(), boostTilt: (() => { try { return localStorage.getItem('santa.sktilt') !== 'OFF'; } catch (e) { return true; } })(), tilt: 0, gpTilt: 0, tiltRate: .8, dodgeV: 6.5, dodgeUp: 3, dodgeDur: .45, tuckAt: .12, uprightD: 12, wallStall: (() => { try { return localStorage.getItem('santa.wallstall') || 'STICK'; } catch (e) { return 'STICK'; } })(), sweep: true, sweepT: .6, uprightT: .42, uprightRate: 10, carve: (() => { try { return localStorage.getItem('santa.skcarve') === 'SKID' ? 0 : 1.05; } catch (e) { return 1.05; } })(), creep: 1, creepV: 2.5, restV: .45, restG: 1.4, brakeHold: 4.2, pumpAt: .22, pump: 9, leave: .6, vertAt: .423, vertIn: .6,
  wallMin: 3, strafeFwd: 12, strafeBack: 9, strafeSide: 8, strafeAcc: 12, strafeGrip: .6, jump: 12.5, aimRate: 14, airAcc: 11, airMax: 8, landOk: 55, landMinV: 2, landYaw: 7, faceRate: 32, max: 42, dead: .14, curve: 1.35,
  cam: { auto: (() => { try { return localStorage.getItem('santa.skcamauto') === '1'; } catch (e) { return false; } })(), follow: 2.6, followAir: .5, idle: .55, distV: .17, boost: .7, fov: 11, fovBoost: 9, rush0: 8, rushSpan: 14, steerRe: .5 } };
const BOOST2 = { refill: (() => { try { return localStorage.getItem('santa.boostrefill') !== 'OFF'; } catch (e) { return true; } })(), refillRate: 25, fuel: 33, use: 33, acc: 20, cap: 34, small: 12, big: 100, smallT: 4, bigT: 10, pads: [], mesh: null, held: false, on: false, fx: 0 };
/* (1796, Colin: on the jet bike "my rollerblades were flying around aimlessly ... my body was flailing") ON ANY VEHICLE the skates are SUSPENDED, whole: no blade
   physics / pose layers / lift, the units hidden at once (no fold mid-ride), no boost meter / FX / voice; the skates' own state (BLADES.want / CSK.on) is kept, so on
   the dismount they fold back out */
function skVeh() { return !!((typeof BIKE !== 'undefined' && BIKE.ride) || (typeof JETV !== 'undefined' && JETV.ride)); }
function bladesOn() { return !skVeh() && (skArena() ? BLADES.want : (typeof cskFull === 'function' && cskFull())) && (typeof SKFD === 'undefined' || SKFD.k > .6) && typeof player !== 'undefined' && !(typeof bkOn === 'function' && bkOn()); }
const _zbX = new THREE.Vector3(1, 0, 0), _zbQ2 = new THREE.Quaternion(), _zbM2 = new THREE.Matrix4(), _zbU = new THREE.Vector3(), _zbStk = new THREE.Vector3(), _zbN = new THREE.Vector3(), _zbF = new THREE.Vector3(), _zbR = new THREE.Vector3(), _zbS = new THREE.Vector3(), _zbG = new THREE.Vector3(), _zbQ = new THREE.Quaternion(), _zbY = new THREE.Vector3(0, 1, 0), _zbT = new THREE.Vector3(), _zbW = new THREE.Vector3();
const zbSm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const zbWrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/* (1765, Colin: "rollerblading in the city is nothing like the ball arena ... skates must be ONE system") the blade kit's SURFACE, zone-agnostic: in the arena its SDF;
   elsewhere (CITY SKATES: FULL) the city's own floor (floorBelow: the ground, kerbs, ramps, block tops -- a step up to .6 m is ridden) as a height field, its
   slope for the normal, and the city's solid cells as WALLS (skWall: her travel into a wall is cut, she slides along it). sdf >= 0 = at / inside the solid */
function skArena() { return typeof ARN !== 'undefined' && ARN && ARN.on && ARN.built; }
const _zgG = new THREE.Vector3();
function skFloor(x, z, y) { const f = typeof floorBelow === 'function' ? floorBelow(x, z, y) : 0; return isFinite(f) ? f : -1e4; }   /* (no floor under = far below, never -Infinity: that made NaN velocities) */
/* (2031, Colin: "launching straight off is better than jumping at the lip, which is backwards") RAMP OLLIE: on a jump-kit ramp (or within RAMPJ.win s of leaving its lip)
   the jump is ADDED to the launch: along the ramp's normal blended with up (RAMPJ.up), never against her travel, so an ollie at the lip always goes higher AND
   farther than rolling off. Perf PLAYER & MOVES: RAMP OLLIE ADDS. */
const RAMPJ = { on: (() => { try { return localStorage.getItem('santa.rampj') !== '0'; } catch (e) { return true; } })(), win: .25, up: .5, k: .65, late: 0, n: 0 };   /* k: the ollie's share of a skate jump (a full one on top of a launch gave 10 m) */
const _rjA = new THREE.Vector3();
function rampKick(v, n) { _rjA.copy(n).multiplyScalar(1 - RAMPJ.up).addScaledVector(_zbY, RAMPJ.up).normalize(); const hs = Math.hypot(v.x, v.z);
  if (hs > .5) { const tx = v.x / hs, tz = v.z / hs, back = _rjA.x * tx + _rjA.z * tz; if (back < 0) { _rjA.x -= tx * back; _rjA.z -= tz * back; } }   /* never against her travel */
  v.addScaledVector(_rjA, BLADES.jump * RAMPJ.k); RAMPJ.n++; }
setTimeout(() => { if (window.JAX) window.JAX.RAMPJ = RAMPJ; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'RAMP OLLIE ADDS: ' + (RAMPJ.on ? 'ON (a jump on a ramp / ' + RAMPJ.win + ' s after its lip adds to the launch)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RAMPJ.on = !RAMPJ.on; l(); try { localStorage.setItem('santa.rampj', RAMPJ.on ? '1' : '0'); } catch (er) {} }); perfRow('PLAYER & MOVES', b); }, 0);
function skSDF(x, y, z) { if (skArena()) return arnSDF(x, y, z); const f = Math.max(-1e3, skFloor(x, z, y + .6) - y); return QPV.list.length ? Math.max(f, qpSDF(x, y, z)) : f; }   /* (2020) + the city's VERT walls */
/* (2020, Colin: "quarter pipes / vert walls at the base of buildings, skate straight up and launch to the roof") VERT WALLS: a quarter pipe against a building's
   street face -- a quarter circle (radius R) from the flat up to vertical, a vertical wall up to the roof, its last metre leaning QPV.lean over the building (her
   launch off the top carries her onto the roof). Analytic, in the skates' SDF (the arena's own vert physics: the same bladeStep), its face QPV.gap in front of
   the facade (the city's wall cut never touches it). On foot: invisible 25 cm steps up the curve (the wheels + the skates' height field skip them). Placed on a
   facade 3-14 m high with 4 m of flat roof behind it and a clear 12 m run-up: up to 3 a SKATE YARD chunk, a 15% roll elsewhere. Perf PERFORMANCE: VERT WALLS. */
const QPV = { over: 3.5, onto: 1.5, launches: 0, steps: (() => { try { return localStorage.getItem('santa.qpsteps') !== '0'; } catch (e) { return true; } })(), why: { want: 0, cand: 0, wall: 0, roof: 0, run: 0, near: 0 }, on: (() => { try { return localStorage.getItem('santa.qpv') !== '0'; } catch (e) { return true; } })(), list: [], gap: .25, R: 2.8, lean: .18, built: 0, mat: null, glow: null };
function qpLocal(Q, x, z) { const dx = x - Q.x0, dz = z - Q.z0; return [dx * Q.nx + dz * Q.nz, dx * Q.tx + dz * Q.tz]; }
function qpSDF(x, y, z) { let best = -1e3; for (const Q of QPV.list) { if (x < Q.bx0 || x > Q.bx1 || z < Q.bz0 || z > Q.bz1 || y > Q.Hv + .5) continue; const [a, t] = qpLocal(Q, x, z); if (t < 0 || t > Q.W || a > Q.gap + Q.R + .2) continue;
    const A = a - Q.gap, R = Q.R; let d; if (y < R) d = A < R ? Math.hypot(A - R, y - R) - R : -1e3; else if (y <= Q.Hv) { const y1 = Q.Hv - 1; d = y > y1 ? -(A + (y - y1) * QPV.lean) : -A; } else d = -1e3;
    if (d > best) best = d; } return best; }
function qpTopAt(p) { for (const Q of QPV.list) { if (p.x < Q.bx0 || p.x > Q.bx1 || p.z < Q.bz0 || p.z > Q.bz1 || p.y < Q.Hv - 1.6 || p.y > Q.Hv + 1) continue; const [a, t] = qpLocal(Q, p.x, p.z); if (t > -.3 && t < Q.W + .3 && a < Q.gap + .8) return Q; } return null; }
function qpNear(x, y, z) { for (const Q of QPV.list) if (x > Q.bx0 && x < Q.bx1 && z > Q.bz0 && z < Q.bz1 && y < Q.Hv + 1) return true; return false; }
function skGrad(x, y, z) { if (skArena()) return arnGrad(x, y, z); if (QPV.list.length && qpNear(x, y, z)) { const e = .04, g = _zgG.set(skSDF(x + e, y, z) - skSDF(x - e, y, z), skSDF(x, y + e, z) - skSDF(x, y - e, z), skSDF(x, y, z + e) - skSDF(x, y, z - e)); return g.lengthSq() > 1e-12 ? g.normalize() : g.set(0, -1, 0); }   /* (2020) by a VERT wall: the SDF's own gradient */
  const e = .3, q = y + .6, h0 = skFloor(x, z, q), hx = skFloor(x + e, z, q), hz = skFloor(x, z + e, q);
  let dx = (hx - h0) / e, dz = (hz - h0) / e;
  /* (2218) BLADE STEP ASSIST: a 30 cm sample across a curb / a stair tread read the riser as a 34 deg RAMP -- her speed was turned up it and on the flat top she left the
     ground (a hop, air frames). A 6 cm sample tells a step from a slope: where the two disagree it is a STEP, the surface is the flat it sits on, and the snap
     (bladeGround: p += n * sdf) lifts her straight onto the tread, grounded (07f STEP GLIDE smooths the drawn height) */
  if (STEPA.on && !(STEPA.jk && typeof jkRampAt === 'function' && (jkRampAt(x, z) || jkRampAt(x + e, z) || jkRampAt(x, z + e)))) { const e2 = .06,   /* (2253) never on / at a JUMP-KIT ramp: its toe ramps smoothly, as before */ dx2 = (skFloor(x + e2, z, q) - h0) / e2, dz2 = (skFloor(x, z + e2, q) - h0) / e2; if (Math.abs(dx - dx2) > STEPA.tol) { dx = Math.abs(dx2) <= 1.5 ? dx2 : 0; STEPA.n++; } if (Math.abs(dz - dz2) > STEPA.tol) { dz = Math.abs(dz2) <= 1.5 ? dz2 : 0; STEPA.n++; } }
  if (!(Math.abs(dx) <= 1.5)) dx = 0; if (!(Math.abs(dz) <= 1.5)) dz = 0; return _zgG.set(dx, -1, dz).normalize(); }
var LIPE = { on: (() => { try { return localStorage.getItem('santa.lipe') !== 'OFF'; } catch (e) { return true; } })(), t: .2, pop: 2.6, n: 0 };
setTimeout(() => { if (window.JAX) window.JAX.lipe = LIPE; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'LIP EASE: ' + (LIPE.on ? 'ON (over a vert lip her body eases to upright, no snap, no half roll)' : 'OFF (the old snap)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LIPE.on = !LIPE.on; try { localStorage.setItem('santa.lipe', LIPE.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('LIP EASE TIME', () => LIPE.t, v => { LIPE.t = Math.round(v * 100) / 100; }, .05, .05, .6, v => (+v).toFixed(2) + ' s'); }, 0);
var STEPA = { jk: true, on: (() => { try { return localStorage.getItem('santa.stepa') !== 'OFF'; } catch (e) { return true; } })(), tol: .2, n: 0 };
setTimeout(() => { if (window.JAX) window.JAX.stepa = STEPA; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADE STEP ASSIST: ' + (STEPA.on ? 'ON (curbs / stair treads roll up as a step, grounded)' : 'OFF (the riser reads as a ramp: a hop)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); STEPA.on = !STEPA.on; try { localStorage.setItem('santa.stepa', STEPA.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
const SKW = { calls: 0, hits: 0, endHit: 0 }, _skwP = new THREE.Vector3(); setTimeout(() => { if (window.JAX) window.JAX.SKW = SKW; }, 0);
/* what the skates' wall test meets: block cells, static boxes but the kit's invisible on-foot steps (jk: ramps, vert walls -- their own surfaces are in the SDF),
   the crane, a hive hull. (Not solidAt: the steps stopped her on a ramp / a vert wall the moment the test worked.) */
function skSolid(x, y, z) { if (cellAt(x, y, z)) return true; for (const b of STATIC) if (!b.jk && x > b.min.x && x < b.max.x && y > b.min.y && y < b.max.y && z > b.min.z && z < b.max.z) return true;
  _skwP.set(x, y, z); try { if (craneAt(_skwP) || hiveSolid(_skwP)) return true; } catch (e) {} return false; }
function skWall(p, prev, v) { SKW.calls++; if (skArena() || typeof solidAt !== 'function') return; const hit = (x, z) => skSolid(x, p.y + .9, z) || skSolid(x, p.y + 1.5, z); if (hit(p.x, p.z)) SKW.endHit++;   /* (2042) solidAt takes a POINT: called as (x, y, z) it read x as the point and always said 'clear' -- the skates never met a city wall (his 'warps through buildings') */
  /* (2042) SWEPT: the step is walked in 25 cm samples (at 16 m/s a frame is ~0.8 m: a thin wall was stepped over -- she 'warped' through it) */
  const sx = p.x - prev.x, sz = p.z - prev.z, L = Math.hypot(sx, sz), ns = Math.max(1, Math.ceil(L / .25)); let hx = null, hz = null, fx = prev.x, fz = prev.z;
  for (let q = 1; q <= ns; q++) { const x = prev.x + sx * q / ns, z = prev.z + sz * q / ns; if (hit(x, z)) { hx = x; hz = z; break; } fx = x; fz = z; }
  if (hx === null) return; SKW.hits++;
  if (CRASH.on) { const hs = Math.hypot(v.x, v.z), m = crashMass(), ux = hs > 1e-3 ? v.x / hs : 0, uz = hs > 1e-3 ? v.z / hs : 0, P = player;
    if ((P.mel || P.swingT < SWING.dur || P.slideT > 0) && hs * Math.sqrt(m) > CRASH.vSmash) { const n = crashLine(fx, p.y, fz, ux, uz, Math.max(2.5, L + 1.5), v.x, v.z); if (n && !hit(hx, hz)) { CRASH.smash++; crashFx(hx, p.y, hz, ux, uz, true); const k = Math.max(.75, 1 - n * .008 / m); v.x *= k; v.z *= k; return; } }   /* the WRECKING BALL: through */
    else if (hs * Math.sqrt(m) > CRASH.v && performance.now() - CRASH.lastT > CRASH.cd) { CRASH.lastT = performance.now(); const depth = Math.min(CRASH.dentMax, .5 + (hs * Math.sqrt(m) - CRASH.v) * CRASH.dent * m); const n = crashLine(fx, p.y, fz, ux, uz, depth, v.x, v.z); if (n) { crashFx(hx, p.y, hz, ux, uz, false); p.x = fx - ux * .1; p.z = fz - uz * .1; v.x *= -.22; v.z *= -.22; return; } } }   /* a CRASH: a hole partway in, she stops + bounces */
  p.x = hx; p.z = hz; const okX = !hit(p.x, fz), okZ = !hit(fx, p.z);
  if (okX && !okZ) { p.z = fz; v.z = 0; } else if (okZ && !okX) { p.x = fx; v.x = 0; } else { p.x = fx; p.z = fz; v.x *= -.15; v.z *= -.15; } }
const _zgP = new THREE.Vector3();
function bladeN(p, out) { return out.copy(skGrad(p.x, p.y, p.z)).negate(); }   /* the surface normal at her feet (into the bowl) */
// the stick on the surface: sideways stays sideways, INTO a wall = up it (the flat: the stick as it is)
function bladeStick(wish, n, out) { out.copy(wish).addScaledVector(n, -wish.dot(n)); const nh = Math.hypot(n.x, n.z);
  if (nh > .05) { const into = -(wish.x * n.x + wish.z * n.z) / nh; if (into > 0) { _zbT.copy(_zbY).addScaledVector(n, -n.y); if (_zbT.lengthSq() > 1e-6) out.addScaledVector(_zbT.normalize(), into * (1 - n.y)); } }
  return out; }
function bladeStep(P, dt, wish0) { if (!bladesOn() || P !== player) { if (P.sk) { BLADES.offWhy = 'bladesOn ' + JSON.stringify({ csk: CSK.on, full: CSKM.mode, k: SKFD.k }); bladeOff(P); } return false; }
  if (P.kd || P.slam || JET.on || P.grind || P.mel && P.mel.sm) { BLADES.offWhy = 'gate ' + JSON.stringify({ kd: !!P.kd, slam: !!P.slam, jet: !!JET.on, grind: !!P.grind, mel: !!P.mel }); if (P.sk && P.mel && P.mel.sm && typeof MKM !== 'undefined' && MKM.on) P.skKeep = Math.hypot(P.sk.v.x, P.sk.v.z); if (P.sk) { const vy = P.vel.y, dv = P.mel && P.mel.sm; bladeOff(P); if (dv) { P.vel.y = vy; if (vy > .5) P.grounded = false; } } return false; }   /* (1815) a smash strike's own vertical (the assist's HOP onto a ball / enemy above, its DIVE) survives the hand-over: bladeOff copied the skate velocity over it */
  if (P.skKeep != null && !P.sk) { const h = Math.hypot(P.vel.x, P.vel.z); if (h > .5 && h < P.skKeep) { P.vel.x *= P.skKeep / h; P.vel.z *= P.skKeep / h; } } P.skKeep = null;   /* (1740, MELEE KEEPS MOMENTUM on skates) back from a smash strike: never slower than she went in (the foot code's last frame eased her toward the run speed) */
  if (P.skEvade) { P.skEvadeT = (P.skEvadeT || 0) + dt; if (P.wasGnd && !P.aflip && !(P.rollT > 0) && !P.bd && P.skEvadeT > .12) { P.skEvade = false; P.skEvadeT = 0; P.evadeT = 0; } else { if (P.sk) { const kv = _zbW.copy(P.vel); bladeOff(P); P.vel.copy(kv); } return false; } }   /* (1738) the on-foot evade flip runs on its own physics + clips until she is down; then the skates take her (S.v from P.vel: the momentum carries) */
  const B = BLADES, S = P.sk || (P.sk = { on: true, H: new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), v: P.vel.clone(), gnd: false, flatT: 0, pushT: 0, pushOff: 9, shoveT: 0, shoveV: 0, shoveDur: .3, shoveDir: 1,
    drive: 0, air: 0, drift: 0, steer: 0, st: 0, stance: 1, braked: 0, thumbGo: false, vertTurn: 0, steerAz: camYaw, thA: null, camIdle: 9, azV: 0, dist: 0, rush: 0, boostK: 0, lastLand: 0 });
  const p = P.pos, v = S.v; S.st += dt; if (!(isFinite(v.x) && isFinite(v.y) && isFinite(v.z))) { v.set(isFinite(P.vel.x) ? P.vel.x : 0, isFinite(P.vel.y) ? P.vel.y : 0, isFinite(P.vel.z) ? P.vel.z : 0); }   /* (1765) never a NaN velocity */
  /* (1700, Colin on 1699: "swipe down when you're NOT moving: she does the slide tackle in place ... you should go FORWARD") the slide (10) sets P.vel, which the
     blades never read: at its start on the ground, S.v gets the slide's burst along P.slideDir (up to slideV, never slowing her). Perf SLIDE FROM STILL: FORWARD / IN PLACE */
  if (P.slideT > 0) { if (!S.slid && S.gnd && SLDST.mode === 'FORWARD' && P.slideDir) { const sv = typeof slideV === 'function' ? slideV() : 12, a = v.x * P.slideDir.x + v.z * P.slideDir.z; if (a < sv) { v.x += P.slideDir.x * (sv - a); v.z += P.slideDir.z * (sv - a); } S.H.set(P.slideDir.x, 0, P.slideDir.z).normalize(); S.stance = 1; } S.slid = true; } else S.slid = false;
  // THE STICK: his dead zone + curve; the STEER-FRAME LATCH (a held thumb keeps its world direction while the camera swings)
  const raw = Math.min(1, wish0.length()), held = raw > 1e-3; let mag = held ? Math.pow(Math.min(1, Math.max(0, (raw - B.dead) / (1 - B.dead))), B.curve) : 0;
  if (!held) { S.steerAz = camYaw; S.thA = null; }
  else { const a = zbWrap(Math.atan2(wish0.x, wish0.z) - camYaw); if (S.thA != null) S.steerAz += zbWrap(camYaw - S.steerAz) * Math.min(1, Math.abs(zbWrap(a - S.thA)) / B.cam.steerRe); S.thA = a; }
  _zbStk.copy(wish0).multiplyScalar(held ? mag / raw : 0); if (S.gnd) { S.bqG = true; S.landK = 0; }   /* (AIR ROTATE: the raw thumb, camera-relative; on the ground the air frame is re-taken at the next take-off) */
  const wish = _zbW.copy(wish0); if (held) { const d = S.steerAz - camYaw, c = Math.cos(d), s = Math.sin(d); wish.set(wish0.x * c + wish0.z * s, 0, -wish0.x * s + wish0.z * c).normalize(); } else wish.set(0, 0, 0);
  if (B.sprintHeld && S.gnd && mag < .1) { wish.copy(S.H).multiplyScalar(S.stance).setY(0); if (wish.lengthSq() > 1e-4) { wish.normalize(); mag = 1; } }   /* (1629) SPRINT with the left stick idle: she sprints along her nose */
  // a JUMP from 10 this frame (it set her vel.y): his popDir, ADDED
  /* (2031) the LIP WINDOW: a jump pressed up to RAMPJ.win s after rolling off a jump-kit ramp still pops (10's coyote jump never reached the skates in the air) */
  if (RAMPJ.on && !S.gnd && S.jkAir > 0 && P.jumps > (S.jPrev || 0) && P.jumps === 1) { rampKick(v, S.jkN || _zbY); S.jkAir = 0; RAMPJ.late++; }
  if (S.jkAir > 0) S.jkAir -= dt; S.jPrev = P.jumps;
  if (S.gnd && P.jumps > 0) { bladeN(p, _zbN); _zbS.copy(v).addScaledVector(_zbN, -v.dot(_zbN)); const k = _zbS.lengthSq() > 1e-4 ? Math.min(1, Math.max(0, _zbS.normalize().y)) : 0;
    if (RAMPJ.on && typeof jkRampH === 'function' && jkRampH(p.x, p.z) !== null) { rampKick(v, _zbN); _zbG.set(0, 0, 0); } /* (2031) on a jump-kit ramp: the ollie ADDS (rampKick) */ else if (SKJN.mode === 'NORMAL') { v.addScaledVector(_zbN, -Math.min(0, v.dot(_zbN))); _zbG.copy(_zbN); } else _zbG.copy(_zbS).multiplyScalar(k).addScaledVector(_zbY, 1 - k).normalize(); v.addScaledVector(_zbG, B.jump);   /* (1741, Colin: "she needs to jump AWAY from whatever surface she's on") NORMAL: the kick along the surface normal at her feet (wall: sideways, ceiling: down), her along-surface speed kept; WORLD UP: the old pop */ S.gnd = false; S.air = 0; S.drift = 0; S.aimArm = mag > .1; p.addScaledVector(_zbN, .05); }
  /* THE DOUBLE JUMP on skates (10 set P.jumps = 2): a lift (djV) + the tucked flip (bladeAir); the foot flip system is kept out (P.aflip) */
  /* (Colin on 1666: "the left-stick flick dodges in the air are gone on skates") a left FLICK in the air (06 -> input.roll) = the DODGE: a push toward the flick + a fast TUCKED
     flip / roll that way (the double jump's flip, dodgeDur); a slow HOLD stays the air rotation */
  /* (1719, Colin: GROUND swipes on skates "all the SAME move") a left flick ON THE GROUND = a hop (B.gDodgeUp along her surface) and, the next frame in the air, the same
     directional DODGE FLIP as in the air (up = front flip forward, down = backflip back, left / right = a roll that way; screen directions) */
  if (input.roll && S.gnd && B.airRot && !(S.vertTurn > 0) && SKGD.mode === 'HOP') { S.pendRoll = (S.pendRoll || new THREE.Vector2()).copy(input.rollDir); S.pendRollOn = true; bladeN(p, _zbN); v.addScaledVector(_zbN, B.gDodgeUp); S.gnd = false; S.air = 0; S.drift = 0; p.addScaledVector(_zbN, .05); input.roll = false; input.rollQ = 0; }
  const rollNow = (input.roll || (S.pendRollOn && !S.gnd)) && !S.gnd && S.bq && B.airRot, rDir = input.roll ? input.rollDir : (S.pendRoll || input.rollDir); if (S.pendRollOn && rollNow) S.pendRollOn = false;
  if (rollNow) { const d = _zbT.set(0, 0, 0); S.djLoop = false; if (rDir.lengthSq() > 0) d.copy(camR).multiplyScalar(rDir.x).addScaledVector(camF, rDir.y); d.y = 0; if (d.lengthSq() < 1e-4) d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); d.normalize();
    v.addScaledVector(d, B.dodgeV); v.y = Math.max(v.y, B.dodgeUp); S.djT = B.dodgeDur; S.djRate = B.dodgeDur; S.dodgeN = (S.dodgeN || 0) + 1;
    const F = _zbF.set(0, 0, 1).applyQuaternion(S.bq), R = _zbR.set(-1, 0, 0).applyQuaternion(S.bq), f = d.dot(F), r = d.dot(R); S.djAx = (S.djAx || new THREE.Vector3()).set(f, 0, r).normalize(); if (S.djAx.lengthSq() < .5) S.djAx.set(1, 0, 0);
    input.roll = false; input.rollQ = 0; try { if (!(typeof dg2SkateAir === 'function' && dg2SkateAir(d.clone(), () => !S.gnd && S.djT > 0))) dodgeFx('flip', d.clone()); } catch (e) {} }   /* (1752) the AIR set: centred on her hips, no floor kick */
  if (S.gnd) { S.dj = false; S.djLoop = false; S.djPh = null; } else if (P.jumps >= 2 && !S.dj) { S.dj = true; v.y = Math.max(v.y, B.djV); S.djT = B.djDur; S.djRate = B.djDur; S.djLoop = true; S.djPh = null; S.bqG = S.bqG && !S.bq;
    const F = _zbF.set(0, 0, 1), R = _zbR.set(-1, 0, 0); if (S.bq) { F.applyQuaternion(S.bq); R.applyQuaternion(S.bq); } const f = _zbStk.dot(F), r = _zbStk.dot(R);
    S.djAx = (S.djAx || new THREE.Vector3()); if (Math.hypot(f, r) < .2) S.djAx.set(1, 0, 0); else S.djAx.set(f, 0, r).normalize(); }   /* (local: +X = nose down = a front flip; +Z = a side roll) */
  if (P.aflip) P.aflip = null;
  // BOOST (ours, Rocket League: the right stick held down): along her travel, capped
  /* (1715, Colin: "on skates the jets are the forward boost, so a SHOT in the air pushes her forward") SKATE AIR JETS: UP IN AIR (default) / FORWARD ALWAYS (old).
     The mode LATCHES when the hold starts: started on the ground = the forward BOOST (it carries on through a jump, the tilt etc.); started in the air = UPWARD jets
     (a lift, the boost fuel); SHOOTING / aiming in the air = the off-skates shooting HOVER (gravity held off, HOVER.budget s a flight), never the forward boost */
  const held0 = BOOST2.held || P.skJet; if (!held0 || BOOST2.fuel >= 20) BOOST2.dry = false; else if (BOOST2.fuel <= 0) BOOST2.dry = true; const hold = held0 && BOOST2.fuel > 0 && !BOOST2.dry;   /* (2116) DRY: an empty tank stays off until it refills to 20 or the button is let go -- the trickle refill flipped the boost on / off every other frame (and re-lit its whoosh each time) */ if (hold && !BOOST2.wasHold) BOOST2.mode = SKJ.mode === 'UP' && !S.gnd ? 'UP' : 'FWD'; BOOST2.wasHold = hold;
  const boosting = hold && BOOST2.mode !== 'UP', jetUp = hold && BOOST2.mode === 'UP';
  BOOST2.on = boosting; BOOST2.up = jetUp; BOOST2.fx = boosting || jetUp ? 1 : Math.max(0, BOOST2.fx - dt);
  if (jetUp) { BOOST2.fuel = Math.max(0, BOOST2.fuel - BOOST2.use * dt); if (v.y < SKJ.upCap) v.y = Math.min(SKJ.upCap, v.y + (BLADES.g + SKJ.upAcc) * dt); }
  if (S.gnd) S.hovB = HOVER.budget; else if (SKJ.mode === 'UP' && !hold && (input.firing || P.fireCd > -.3 || input.aiming || (ADS.on && GP.conn && isGun())) && (S.hovB ?? HOVER.budget) > 0) { S.hovB = (S.hovB ?? HOVER.budget) - dt; v.y += BLADES.g * dt; v.y += (Math.max(-HOVER.fall, Math.min(0, v.y)) - v.y) * Math.min(1, SKJ.hovGrip * dt); S.hov = true; } else S.hov = false;
  /* ROCKET LEAGUE BOOST (Colin: "they just boost you forward, and same thing in the air ... angle your character and then boost"): the thrust is along her NOSE --
     on a surface her heading on it (the brace pose, 05z skBrain), in the air her body's forward (the AIR ROTATE frame: pitch up + boost = an aerial); capped
     along that axis (BOOST2.cap), the meter burns; no hover lift on skates */
  if (!boosting && BOOST2.refill && BOOST2.fuel < 100) BOOST2.fuel = Math.min(100, BOOST2.fuel + BOOST2.refillRate * dt);   /* (Colin, Dec 12: a tank that refills by itself while testing) */
  if (boosting) { BOOST2.fuel = Math.max(0, BOOST2.fuel - BOOST2.use * dt); const d = _zbT.copy(S.H).multiplyScalar(S.gnd ? S.stance : 1); if (d.lengthSq() < 1e-6) d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); d.normalize(); const along = v.dot(d); const BS = BSTSPD.L[BSTSPD.i] || BSTSPD.L[1]; if (along < BS.cap) v.addScaledVector(d, Math.min(BS.acc * dt, BS.cap - along));   /* (2116) BOOST TOP SPEED (perf): was 34 m/s at 20 m/s2 */ BOOST2.dir = (BOOST2.dir || new THREE.Vector3()).copy(d); }
  const sp0 = v.length(), n = Math.min(6, Math.max(1, Math.ceil(sp0 * dt / .18))), h = dt / n;
  for (let k = 0; k < n; k++) { if (S.gnd) bladeGround(P, S, h, wish, mag, boosting); else bladeAir(P, S, h, wish, mag); }
  // the body: up = the surface (eased by rideTilt), facing = her nose in that frame
  if (S.gnd) S.gnd0 = 1;   /* (2181, Colin: 'she jumps up, lands, SINKS into the ground, then teleports back up' on the skates swap) skates put on MID-AIR (the 05zt jet hop) had no take-off: the
     hip pivot came on at once with a stale pivot (RIDE.lastP from her last ride) and drew her ~1 m low until the landing -- the air pivot waits for a first contact */
  const rot = !S.gnd && S.gnd0 && B.airRot && S.bq && !(S.vertTurn > 0);
  P.skPiv = (P.skPiv || 0) + ((rot ? 1 : 0) - (P.skPiv || 0)) * (1 - Math.exp(-(rot ? 30 : 8) * dt));   /* (1631) 0..1: the blend from her soles (on a surface) to her live HIPS (05y rideTilt) -- in fast at the take-off, out over the landing */   /* (1630) in the air she turns about her MIDDLE (tucked: lower), not her soles; eased back to the feet for the landing */
  if (rot) { const f = _zbT.set(0, 0, 1).applyQuaternion(S.bq); { const r = _zbR.set(-1, 0, 0).applyQuaternion(S.bq), rh = r.x * r.x + r.z * r.z, fh = f.x * f.x + f.z * f.z; let a = null; if (rh >= fh && rh > .04) a = Math.atan2(r.z, -r.x); else if (fh > .04) a = Math.atan2(f.x, f.z); /* the RIGHT axis stays level through a pitch flip: the heading from it; the nose only when she is rolled more than pitched */ if (a != null) { if (Math.abs(zbWrap(a - P.yaw)) > 2) a = zbWrap(a + Math.PI); P.yaw = a; } }   /* (1708, Colin: a HELD flip turned half way, snapped 180, flipped on, snapped back) the nose projected flat changes sign past vertical: past it the other heading, the one continuous with the last frame, is kept (the tilt below takes the rest, exactly) */ _zbQ2.copy(S.bq).multiply(_zbQ.setFromAxisAngle(_zbY, -P.yaw)); if (typeof rideTilt === 'function') rideTilt(null, dt, _zbQ2); }
  else { bladeN(p, _zbN); const upN = S.gnd ? _zbN : null; _zbQ.setFromUnitVectors(_zbY, S.gnd ? _zbN : _zbY); const f = _zbT.copy(S.H).applyQuaternion(_zbQ.invert()); if (f.x * f.x + f.z * f.z > .01) P.yaw = Math.atan2(f.x, f.z) + (S.swiv || 0); if (S.swiv) { S.swiv *= Math.exp(-BLADES.swivRate * dt); if (Math.abs(S.swiv) < .01) S.swiv = 0; }
  if (typeof rideTilt === 'function') rideTilt(upN, dt); }
  P.vel.copy(v); P.grounded = S.gnd; P.air = S.gnd ? 0 : S.air; if (S.gnd) { P.jumps = 0; } else { P.jumpT = (P.jumpT || 0) + dt; }
  bladeCam(P, S, dt, boosting);
  return true; }
function bladeOff(P) { if (P.sk) { P.vel.copy(P.sk.v); P.sk = null; } if (typeof rideTilt === 'function') rideTilt(null, 1); BOOST2.on = false; P.skCam = 0; P.skFov = 0; }
// HIS CAMERA: the bearing follow (a critically damped spring on her TRAVEL bearing, horizontal speed, so straight up a wall it holds), the boom + FOV with speed
function bladeCam(P, S, dt, boosting) { const C = BLADES.cam, v = S.v, hs = Math.hypot(v.x, v.z), sp = v.length();
  S.camIdle = Math.abs(input.turn || 0) > .05 ? 0 : S.camIdle + dt;
  /* (Colin on 1620: "the camera follows her rotation without me adjusting ... we have the right stick to adjust camera rotation. It shouldn't just auto rotate")
     his travel-bearing yaw chase is OFF by default (perf BLADES CAM AUTO-FOLLOW): the right stick owns the yaw like on foot; the strafe (aim) follow, the ball cam
     and the wall cam keep their own rules; the boom + FOV rush below only push / widen, they turn nothing */
  /* (1671, Colin: an air melee swipe L / R gave "a weird extra adjustment") in the RL arena cam nothing but the right stick turns the boom: no strafe / aim / melee heading chase */
  if (!(typeof BCAM !== 'undefined' && BCAM.on) && !(typeof arnRL === 'function' && arnRL()) && (C.auto || S.strafe) && S.camIdle > C.idle && (hs > .8 || S.strafe)) { const want = S.strafe ? P.yaw : hs > 1.4 ? Math.atan2(v.x, v.z) : P.yaw /* (STRAFE: behind her AIM, not her travel -- skating backwards toward the camera keeps it there) */, rate = (S.gnd ? C.follow : C.followAir) * Math.min(1.4, Math.max(.3, hs / 5)), err = zbWrap(want - camYaw);
    S.azV += (rate * rate * err - 2 * rate * S.azV) * dt; camYaw += S.azV * dt; } else S.azV *= Math.exp(-8 * dt);
  S.boostK += ((boosting ? 1 : 0) - S.boostK) * (1 - Math.pow(.5, dt / (boosting ? .05 : .35)));
  S.dist += ((sp * C.distV + S.boostK * C.boost) - S.dist) * (1 - Math.pow(.5, dt / .3)); P.skCam = S.dist;
  S.rush += (Math.min(1, Math.max(0, (sp - C.rush0) / C.rushSpan)) - S.rush) * (1 - Math.pow(.5, dt / .25)); P.skFov = C.fov * S.rush + C.fovBoost * S.boostK; }
function bladeGround(P, S, dt, wish, mag, boosting) { const B = BLADES, p = P.pos, v = S.v; bladeN(p, _zbN); const nrm = _zbN;
  // the surface frame: her nose carried onto this tangent plane
  S.H.addScaledVector(nrm, -S.H.dot(nrm)); if (S.H.lengthSq() < 1e-6) S.H.copy(v).addScaledVector(nrm, -v.dot(nrm)); if (S.H.lengthSq() < 1e-6) S.H.set(0, 1, 0).addScaledVector(nrm, -nrm.y); S.H.normalize();
  _zbF.copy(S.H); _zbR.crossVectors(_zbF, nrm).normalize(); let along = v.dot(_zbF), lat = v.dot(_zbR); const spd = Math.hypot(along, lat);
  // STANCE: rolling back past fakieAt flips it; every control is read against the LEADING end
  if (along * S.stance < -B.fakieAt && mag <= .1) S.stance = -S.stance; let lead = S.stance;   /* (1621) only with the thumb OFF: rolling back untouched stays fakie */
  /* (Colin, gamepad: "when you're holding L or shooting she should be doing a STRAFE ... aiming forward and pull back, she should skate backwards toward the camera
     WITHOUT turning around") BLADES STRAFE: aiming / shooting, her NOSE holds the aim (14 rad/s) and the stick moves her RELATIVE to it -- forward = a push, back =
     skating backwards (his stance rule turns that to fakie: his backward clips), sideways = a glide; letting the aim go, his steering turns her back into her line */
  let go = false, braking = false; if (BLADES.forceAim != null) aimW.set(Math.sin(BLADES.forceAim), 0, Math.cos(BLADES.forceAim));   /* (debug: JAX.blades.aim(yaw)) */
  S.strafe = !!(P.aimNow || input.firing || input.aiming || input.tpsAim || BLADES.forceAim != null) && aimW.lengthSq() > .5;
  if (S.strafe) { S.steer = 0; S.braked = 0;
    _zbT.copy(aimW).setY(0).addScaledVector(nrm, -aimW.dot(nrm)); if (_zbT.lengthSq() > 1e-4) { _zbT.normalize(); const e = Math.atan2(_zbS.crossVectors(S.H, _zbT).dot(nrm), S.H.dot(_zbT)), d = Math.max(-B.aimRate * dt, Math.min(B.aimRate * dt, e)); if (d) { _zbQ.setFromAxisAngle(nrm, d); S.H.applyQuaternion(_zbQ).normalize(); } }
    _zbF.copy(S.H); _zbR.crossVectors(_zbF, nrm).normalize(); along = v.dot(_zbF); lat = v.dot(_zbR);
    bladeStick(wish, nrm, _zbS); const f = _zbS.dot(_zbF) * mag, r = _zbS.dot(_zbR) * mag;
    go = mag > .1; S.thumbGo = go; S.drive += ((go ? zbSm(B.softAt, B.hardAt, mag) : 0) - S.drive) * (1 - Math.pow(.5, dt / .12));
    if (go) { const tf = f >= 0 ? Math.max(f * B.strafeFwd, Math.min(along, B.pushMax)) : f * B.strafeBack, tr = r * B.strafeSide, acc = B.strafeAcc * dt;
      along += Math.max(-acc, Math.min(acc, tf - along)); lat += Math.max(-acc, Math.min(acc, tr - lat)); }
    if (along * S.stance < -B.fakieAt) S.stance = -S.stance;
    S.side = go && Math.abs(r) > Math.abs(f) && Math.abs(lat) > 1.5; S.shoveT = 0; S.wasPush = false; }
  else { S.side = false;
  /* (Colin, build 1621: "no lingering fakie") outside the strafe, ANY push of the stick while fakie = his TURNAROUND: the stance swivels to forward, her heading
     turns 180 at once (so the push goes toward the thumb), and her BODY eases round over ~.6 s (S.swiv, decayed at B.swivRate in bladeStep) -- no fakie pushing */
  if (mag > .1 && S.stance < 0) { bladeStick(wish, nrm, _zbS); const sd = _zbT.crossVectors(_zbF, _zbS).dot(nrm); S.stance = 1; lead = 1; if (_zbS.dot(_zbF) < 0) { S.H.negate(); S.swiv = (sd >= 0 ? -1 : 1) * Math.PI; }   /* (the thumb on her nose's side: already facing it, just forward stance) */
    _zbF.copy(S.H); _zbR.crossVectors(_zbF, nrm).normalize(); along = v.dot(_zbF); lat = v.dot(_zbR); S.braked = 0; }
  bladeStick(wish, nrm, _zbS); const sl = _zbS.length(), ang = sl > 1e-4 ? Math.atan2(_zbT.crossVectors(_zbF, _zbS).dot(nrm), _zbF.dot(_zbS)) : 0;
  let rel = lead > 0 ? ang : zbWrap(ang - Math.PI), fwdR = Math.cos(rel) * mag, back = mag > 0 && fwdR < B.back;
  if (!back) S.braked = 0; braking = back && (Math.abs(along) > .55 || S.braked); if (braking) S.braked = 1;
  /* (1687, Colin: "she brakes, comes to a stop -- and then just stays stopped") BRAKE THEN REVERSE: the stick still held > ~110 deg off her nose once the brake has her
     under B.revAt m/s = the TURNAROUND (the fakie one): her heading flips to the thumb's side, the body eases round (S.swiv), the brake latch clears, she pushes that way */
  if (braking && B.reverse && Math.abs(along) < B.revAt && Math.abs(lat) < B.revAt + 1) { const sd = _zbT.crossVectors(_zbF, _zbS).dot(nrm); S.H.negate(); S.swiv = (sd >= 0 ? -1 : 1) * Math.PI; S.revN = (S.revN || 0) + 1;
    _zbF.copy(S.H); _zbR.crossVectors(_zbF, nrm).normalize(); along = v.dot(_zbF); lat = v.dot(_zbR); S.braked = 0; braking = false; rel = zbWrap(rel - Math.PI); fwdR = Math.cos(rel) * mag; back = false; }
  go = mag > 0 && fwdR > B.ahead; S.thumbGo = go && !braking;
  S.drive += ((go ? (B.sprintHeld ? 1 : zbSm(B.softAt, B.hardAt, mag)) : 0) - S.drive) * (1 - Math.pow(.5, dt / .12));   /* (1629 SPRINT: his hard stride) */
  // STEER (not braking): toward the thumb, read against the leading end; the CARVE limits how fast the velocity may follow
  let turned = 0; if (!braking && mag > 0 && Math.abs(rel) > 1e-4) { const r0 = B.turn + (B.turnV - B.turn) * Math.min(1, spd / B.turnRef), rate = B.carve && spd > 2 ? Math.min(r0, B.carve * B.gripA / spd) : r0; /* (Colin's 'boat' turns, measured 1621: at 18 m/s her nose turned 3.3 rad/s but the grip lets the velocity follow only 40/18 = 2.2, so the body swung up to 180 deg off her travel, skidding round a pivot -- CARVE caps the nose at what the wheels can follow: she leans INTO a line, the nose stays on the travel) */ turned = Math.max(-rate * dt, Math.min(rate * dt, rel)); }
  S.steer = turned / dt; if (turned) { _zbQ.setFromAxisAngle(nrm, turned); S.H.applyQuaternion(_zbQ); }
  if (turned) { const vv = Math.hypot(along, lat), maxRot = vv > .05 ? (B.gripA / vv) * dt : Math.abs(turned), rot = Math.max(-maxRot, Math.min(maxRot, turned)), e = rot - turned;
    if (e) { const a2 = along * Math.cos(e) + lat * Math.sin(e); lat = -along * Math.sin(e) + lat * Math.cos(e); along = a2; } }
  if (braking) along -= Math.sign(along) * Math.min(Math.abs(along), B.brake * dt);
  // THE STROKE: a half-sine shove each period, the phase crossing the plant (a warm re-press continues the cycle)
  { const dv = S.drive, hf = Math.max(0, Math.min(1, 1 - spd / B.hardFade)), kP = B.softP + ((1 + (B.hardP - 1) * hf) - B.softP) * dv, kV = B.softK + ((1 + (B.hardK - 1) * hf) - B.softK) * dv;
    S.period = (B.pushFast + (B.pushDur - B.pushFast) * Math.min(1, spd / B.pushEase)) * kP;
    const spK = B.sprintHeld ? B.sprintPush : 1, pMax = B.pushMax * (B.sprintHeld ? B.sprintMax : 1);   /* (1629 SPRINT: a bigger shove, a higher top push speed) */
    const shove = () => { S.shoveDir = lead; S.shoveV = B.pushV * spK * kV * Math.max(0, 1 - B.taper * spd / pMax); S.shoveDur = Math.min(B.strokeDur, S.period * (dv > .01 ? .95 : .7)); S.shoveT = S.shoveDur; };
    const pushing = !braking && !S.braked && go && along * lead < pMax && !(boosting && B.boostPose);   /* (BRACE: the jets push, not her legs) */
    if (pushing) { if (!S.wasPush) { const warm = S.pushOff < B.grace && S.pushT > 0; if (!warm) { S.pushT = B.plant; shove(); } }
      else { const pr = S.pushT; S.pushT += dt / Math.max(.2, S.period); if (pr < B.plant && S.pushT >= B.plant) shove(); if (S.pushT >= 1) { S.pushT -= 1; if (S.pushT >= B.plant) shove(); } }
      S.pushOff = 0; } else S.pushOff += dt;
    S.wasPush = pushing;
    if (S.shoveT > 0) { const u = 1 - S.shoveT / S.shoveDur; along += S.shoveDir * S.shoveV * (Math.PI / 2) * Math.sin(Math.PI * u) * (Math.min(dt, S.shoveT) / S.shoveDur); S.shoveT -= dt; } }
  }
  // PUMP down a transition (any speed)
  const steep = 1 - nrm.y; if (go && !braking && steep > B.pumpAt) along += B.pump * lead * zbSm(B.pumpAt, .62, steep) * mag * dt;
  // the LOSSES
  along *= Math.exp(-Math.abs(S.steer) * B.turnBrake * dt); along *= Math.exp(-B.roll * dt); S.flatT = nrm.y > .97 ? S.flatT + dt : 0; if (!go && S.flatT > B.coastAfter) along *= Math.exp(-B.coast * dt);
  // REST: the creep only below creepV, the snap to rest; a held brake holds her on a slope
  let rest = false; { const pull = B.g * nrm.y * Math.sqrt(Math.max(0, 1 - nrm.y * nrm.y)), hold = S.braked && !go;
    if (!go && !(S.shoveT > 0) && !boosting && (pull < B.restG || (hold && pull < B.brakeHold))) {
      if (pull < B.restG && S.flatT > B.coastAfter && Math.hypot(along, lat) < B.creepV) along -= Math.sign(along) * Math.min(Math.abs(along), B.creep * dt);
      if (Math.hypot(along, lat) < B.restV || (hold && Math.abs(along) < .55)) { along = 0; lat = 0; rest = true; } } }
  lat *= Math.exp(-(S.strafe ? B.strafeGrip : B.grip) * dt);   /* (a strafe's glide is meant: a light bite) */
  // REBUILD in the turned frame + surface gravity (none at rest)
  _zbF.copy(S.H); _zbR.crossVectors(_zbF, nrm).normalize(); v.copy(_zbF).multiplyScalar(along).addScaledVector(_zbR, lat);
  if (!rest) { v.x += B.g * nrm.y * nrm.x * dt; v.y += B.g * (nrm.y * nrm.y - 1) * dt; v.z += B.g * nrm.y * nrm.z * dt; }
  { const hs = Math.hypot(v.x, v.z); if (hs > B.max) { v.x *= B.max / hs; v.z *= B.max / hs; } }
  // MOVE, then back onto the surface (or off it)
  _zgP.copy(p); p.addScaledVector(v, dt); skWall(p, _zgP, v);
  if (skArena() && !ARNCEIL.on && p.y > ARN.H - ARN.rc - .5) return bladeLeave(P, S, nrm);   /* (no ceiling) the top of the drawn wall: off, straight up */
  const s = skSDF(p.x, p.y, p.z); bladeN(p, _zbG);
  if (s < -(.035 + (v.length() * dt) ** 2 / 4 + .03)) return bladeLeave(P, S, nrm);   /* the surface fell away under her */
  if (v.dot(_zbG) > B.leave) return bladeLeave(P, S, nrm);   /* a LIP: moving off the surface as it turns away (checked before the snap) */
  p.addScaledVector(_zbG, s);
  const sp = v.length(), bend = Math.acos(Math.max(-1, Math.min(1, _zbG.dot(nrm)))); v.addScaledVector(_zbG, -v.dot(_zbG)); if (bend < .62 && v.lengthSq() > 1e-8) v.setLength(sp);   /* a smooth bend costs nothing */
  /* (Colin on 1718: a slow wall ride that stalls swung her out to upright and back in) WALL STALL: STICK (default) -- on a WALL (not the ceiling) too slow is no
     longer a peel: she stays on it, feet on the wall, and the surface gravity above slides her down it (Rocket League); DETACH: she peels off as before, but a
     stall is never the VERT exit (that one is for a lip at speed: the auto 180 + the upright body were the swing) -- she keeps her wall body in the air */
  if (_zbG.y < .3 && v.length() < (_zbG.y < -.3 ? ARNCEIL.minV : B.wallMin) && !(B.wallStall === 'STICK' && _zbG.y >= -.3)) return bladeLeave(P, S, _zbG, true);   /* too slow on a wall: she peels off; on the CEILING (upside down) she needs ARNCEIL.minV to stay on (1647) */
}
function bladeLeave(P, S, nrm, stall) { S.gnd = false; S.air = 0; S.drift = 0; S.aimArm = true; const v = S.v;
  if (RAMPJ.on && typeof jkRampH === 'function') { const h = jkRampH(P.pos.x - v.x * .05, P.pos.z - v.z * .05); if (h !== null && h > .3) { S.jkAir = RAMPJ.win; S.jkN = (S.jkN || new THREE.Vector3()).copy(nrm); } }   /* (2031) off a ramp's lip: the late-ollie window opens */
  /* (2020) off the top of a city VERT WALL going up: onto the ROOF -- her flight's horizontal set so it comes down QPV.onto m past the edge (no auto 180: the roof is the landing) */
  if (!skArena() && QPV.list.length && v.y > (LIPE.on ? .3 : 2) && !stall) { const Q = qpTopAt(P.pos); if (Q) { if (LIPE.on) v.y = Math.max(v.y, LIPE.pop); v.y = Math.min(v.y, Math.sqrt(2 * BLADES.g * Math.max(.5, Q.Hv + QPV.over - P.pos.y)));   /* the apex at most QPV.over m over the roof: she clears the edge at any speed, never a 14 m drop onto it */
    const t = 2 * v.y / BLADES.g, h = (Q.gap + Math.min(QPV.onto, Q.depth * .33)) / t, a = v.x * Q.nx + v.z * Q.nz; v.x += Q.nx * (-h - a); v.z += Q.nz * (-h - a); S.vertTurn = 0; S.bq = (S.bq || new THREE.Quaternion()).setFromAxisAngle(_zbY, Math.atan2(-Q.nx, -Q.nz)); S.bqG = false; QPV.launches++;
    /* (2225, Colin: 'at the lip she SNAPS straight upright in one frame, then jumps halfway into a roll') LIP EASE: her air body starts as her WALL body (parallel to the
       face) and eases to that upright one over LIPE.t s (bladeAir); a landing mid-ease is no land roll -- the ground tilt eases her the rest of the way */
    if (LIPE.on && BLADES.airRot && RIDE.tq) { S.lipQ = (S.lipQ || new THREE.Quaternion()).copy(S.bq); S.bq.copy(RIDE.tq).multiply(_zbQ.setFromAxisAngle(_zbY, P.yaw - (S.swiv || 0))); S.lip0 = (S.lip0 || new THREE.Quaternion()).copy(S.bq); S.lipT = 0; S.spinW = null; S.afRem = null; S.qpT = .4; LIPE.n++; }   /* (no stale wall-ride spin for FLIP LAND to finish as a 360; the face she just left is not a landing for .4 s) */
    return; } }   /* her air body UPRIGHT, facing the roof: she lands on her wheels (a wall-pitched body landed mid-turn = the land roll, off a small roof) */
  if (stall && BLADES.airRot && RIDE.tq) { S.bq = (S.bq || new THREE.Quaternion()).copy(RIDE.tq).multiply(_zbQ.setFromAxisAngle(_zbY, P.yaw - (S.swiv || 0))); S.bqG = false; }   /* (1719) the stall's air body = her wall body NOW (taken a frame later, the tilt had already eased toward upright: the swing) */
  if (nrm.y < BLADES.vertAt && !stall) { const nh = Math.hypot(nrm.x, nrm.z) || 1, ix = nrm.x / nh, iz = nrm.z / nh, out = -(v.x * ix + v.z * iz); v.x += ix * (Math.max(0, out) + BLADES.vertIn); v.z += iz * (Math.max(0, out) + BLADES.vertIn);
    const air = 2 * Math.max(.5, v.y) / BLADES.g; S.vertTurn = Math.PI; S.vertRate = Math.min(4 * Math.PI, Math.PI / Math.max(.15, air * .6)); if (S.H.x * S.H.x + S.H.z * S.H.z < .04) S.H.set(-ix * S.stance, 0, -iz * S.stance); }   /* VERT: straight up, and an auto 180 so she lands rolling back in */
  else S.vertTurn = 0; }
function bladeAir(P, S, dt, wish, mag) { const B = BLADES, p = P.pos, v = S.v; S.air += dt;
  if (S.qpT > 0) S.qpT -= dt; if (S.lipQ && S.bq) { S.lipT += dt; const k = zbSm(0, 1, S.lipT / LIPE.t); S.bq.copy(S.lip0).slerp(S.lipQ, k); if (k >= 1) S.lipQ = null; }   /* (2225) LIP EASE */
  v.y = Math.max(-34, v.y - B.g * dt);
  /* (Colin on 1625: "if it thinks you've left the wall it turns you from 90 deg straight to upright. You need to STAY ALIGNED with the wall and orient yourself")
     AIR ROTATE (perf BLADES AIR CONTROL, default): off a surface she KEEPS her body's orientation (S.bq, taken at the take-off from what is drawn); the left
     stick ROTATES her, Rocket League's way -- up / down = pitch (nose down / up), left / right = yaw about her own up; no air drift. Only near a landing (the
     surface within uprightD m and < uprightT s away) she is eased onto it, so she lands on her skates. The VERT (the auto 180 off a lip) keeps his rule. */
  if (B.airRot && !(S.vertTurn > 0)) { if (!S.bq || S.bqG) { S.bqG = false; S.bq = (S.bq || new THREE.Quaternion()).copy(RIDE.tq || _zbQ2.identity()).multiply(_zbQ.setFromAxisAngle(_zbY, P.yaw - (S.swiv || 0))); S.spinW = null; S.afRem = null; S.stk0 = (S.stk0 || new THREE.Vector3()).copy(_zbStk); S.rotOK = _zbStk.length() < .25 || (SKFJ.mode === 'HELD' && performance.now() - (P.jumpAt || -1e9) < 300); }   /* (1904 SKATE FLIP ON JUMP: HELD -- a stick already held at a JUMP flips at once; rolling off a lip keeps 1683's rule) */
    /* (1683, Colin: no accidental flips on take-off) a stick already HELD at the take-off does not rotate her: the air rotation starts once the thumb re-centres or moves > .25 off it */
    if (!S.rotOK && (_zbStk.length() < .15 || _zbStk.distanceTo(S.stk0) > .25)) S.rotOK = true;
    const afOn = FLIPLAND.mode === 'FEET' && !!S.spinW && Math.hypot(S.spinW.x, S.spinW.z) > FLIPLAND.minW && (S.landT ?? 9) < FLIPLAND.win && !!S.landN; S.afOn = afOn; (S.q0 = S.q0 || new THREE.Quaternion()).copy(S.bq);   /* (1962 FLIP LAND: ALWAYS FEET) */
    const rmv = input.move, rl = Math.hypot(rmv.x, rmv.y), km = rl > 1e-4 ? _zbStk.length() / rl : 0, body = B.flipFrame !== 'CAMERA';
    /* (1712, Colin: held flips "orient against the camera mid-flip") BODY: the thumb's own up / right (screen) = HER pitch / yaw, read straight from the stick -- up = front flip about her right,
       down = back flip, left / right = a spin about her up, diagonals mixed -- never re-mapped through the camera (which eases / orbits while she flips). CAMERA: the old mapping */
    const shootA = !!(P.aimNow || input.firing || input.aiming); S.airShoot = shootA;   /* (1904) shooting in the air: the stick never flips her -- it swings her legs (skAirSwing) */
    const sy = !S.rotOK || shootA || afOn ? 0 : body ? rmv.y * km : _zbStk.x * camF.x + _zbStk.z * camF.z, sx = !S.rotOK || shootA || afOn ? 0 : body ? rmv.x * km : _zbStk.x * camR.x + _zbStk.z * camR.z;
    if (Math.abs(sy) > .12) S.bq.multiply(_zbQ.setFromAxisAngle(_zbX, sy * B.airPitch * dt));
    /* (1714, Colin: riding at the camera, jump, aim up the right stick: the reticle points away but she fired along her travel) AIMING in the air: her body turns about the
       world up onto the aim (aimW, B.aimRate), as on foot; her momentum and the camera are untouched */
    if ((P.aimNow || input.firing) && aimW && aimW.x * aimW.x + aimW.z * aimW.z > .01) { const want = Math.atan2(aimW.x, aimW.z), e = zbWrap(want - P.yaw), d = Math.max(-B.aimRate * dt, Math.min(B.aimRate * dt, e)); if (Math.abs(d) > 1e-5) S.bq.premultiply(_zbQ.setFromAxisAngle(_zbY, d)); }
    if (BOOST2.on && B.boostTilt) { const t = B.tilt || ((keys.KeyB || keys.KeyV || GP.r3Hold) ? B.gpTilt || 0 : 0); if (t) S.bq.multiply(_zbQ.setFromAxisAngle(_zbX, t * B.airPitch * B.tiltRate * dt)); B.tiltDbg = t; }   /* (1685) the BOOST TILT: the right stick up / down while boosting (06) */
    if (Math.abs(sx) > .12) { S.bq.multiply(_zbQ.setFromAxisAngle(_zbY, -sx * B.airYaw * dt)); S.airYawAcc = (S.airYawAcc || 0) - sx * B.airYaw * dt; }   /* (1701) the YAW she turned from the stick: the air cam follows only this */
    { /* (1719) the surface she will LAND on: a short ballistic sweep (her velocity + gravity, B.sweepT s) -- the first point inside the arena's surface gives the
         contact's normal; none ahead = the old nearest-surface rule (a stall beside a wall, falling down it, now finds the WALL, not world up) */
      let g = null, hitT = -1; if (B.sweep) { const st = .05; for (let t = st, TT = FLIPLAND.mode === 'FEET' ? Math.max(B.sweepT, FLIPLAND.win + .2) : B.sweepT; t <= TT + 1e-6; t += st) { const x = p.x + v.x * t, y = p.y + v.y * t - .5 * B.g * t * t, z = p.z + v.z * t; if (skSDF(x, y, z) >= 0) { g = skGrad(x, y, z); hitT = t; break; } } }
      S.landT = hitT > 0 ? hitT : 9; if (g) { S.landK = hitT < B.uprightT + .05 ? 1 : 0; S.landN = (S.landN || new THREE.Vector3()).copy(g).negate(); } else {
      const sd = -skSDF(p.x, p.y, p.z); g = skGrad(p.x, p.y, p.z); const ap = v.dot(g); S.landK = sd < B.uprightD && ap > .1 && sd / ap < B.uprightT ? 1 : 0; }   /* (time-gated: from a 20 m fall at 25 m/s, a 2 m gate left .08 s to come upright) */
      if (S.landK && !afOn && !(S.djLoop && FLIPLOOP.mode === 'LAND') && (AIRLAND.mode !== 'ROLL' || _zgU.set(0, 1, 0).applyQuaternion(S.bq).dot(_zgN.copy(g).negate()) > Math.cos(AIRLAND.near))) {   /* (1784) off a wall / ceiling: no auto-correct spin unless she is already near upright */ _zbU.copy(g).negate(); _zbF.set(0, 0, 1).applyQuaternion(S.bq).addScaledVector(_zbU, -_zbF.dot(_zbU)); if (_zbF.lengthSq() < 1e-3) _zbF.copy(v).addScaledVector(_zbU, -v.dot(_zbU)); if (_zbF.lengthSq() < 1e-6) _zbF.set(0, 0, 1);
        _zbF.normalize(); _zbR.crossVectors(_zbU, _zbF); _zbQ2.setFromRotationMatrix(_zbM2.makeBasis(_zbR, _zbU, _zbF)); S.bq.slerp(_zbQ2, 1 - Math.exp(-B.uprightRate * dt)); } }
    /* (Colin on 1637: "the tuck shouldn't be automatic -- it comes from the DOUBLE JUMP like it used to") the 2nd jump = a TUCKED FLIP toward the stick (front when neutral,
       one turn over djDur) on top of the stick's own rotation; perf BLADES AIR TUCK: DOUBLE JUMP (default) / ANY ROTATION (1634) / OFF */
    /* (1719, Colin: after a double jump "she USED to keep flipping until she landed") the DOUBLE-JUMP flip LOOPS (S.djLoop) at its own rate until the near-landing gate
       (S.landK) takes over and eases her upright onto the surface; a dodge flip stays one turn */
    /* (1742, Colin: still "one flip and a stop") FLIP LOOP: UNTIL LAND -- a phase controller (S.djPh, 0..2pi of the current turn): full rate until the landing is near (S.landT,
       the ballistic sweep's time to contact), then the turn ends upright AT touchdown: past half -> on forward (rate = what is left / the time left), under half -> eased back
       to the upright behind; the rate glides (S.djW), never a snap. A SHOT (firing / the fire cooldown) finishes the current turn forward fast, then the loop ends (no new flips) */
    if (afOn) { S.djLoop = false; S.djPh = null; S.djT = 0; }   /* (1962) the plan owns the spin now */
    if (S.djLoop && FLIPLOOP.mode === 'LAND') { const T = 2 * Math.PI, w0 = T / B.djDur; if (S.djPh == null) { S.djPh = 0; S.djW = w0; S.djTurns = 0; S.djFin = false; S.djPlan = 0; } S.djT = 0;
      if (airActBusy(P)) S.djFin = true; const rem = T - S.djPh, tL = Math.max(dt, S.landT ?? 9); let want = w0, done = false;
      if (S.djFin) want = Math.max(w0 * 1.8, 18);
      else if (AIRLAND.mode === 'ROLL') { if (tL < .6 && !S.djPlan) { const pred = S.djPh + w0 * tL; for (const U of [T, 2 * T]) if (Math.abs(pred - U) <= AIRLAND.near) { S.djPlan = U - S.djPh; break; } } if (S.djPlan) want = Math.min(w0 * 2.2, Math.max(w0 * .45, S.djPlan / tL)); }   /* (1784) never stops or reverses: only a landing within AIRLAND.near of upright is eased / hurried (forward) onto its feet; else she lands mid-turn and ROLLS */
      else if (tL < Math.max(.45, (S.djPh >= Math.PI ? rem : S.djPh) / w0 + .1)) want = S.djPh >= Math.PI ? Math.min(w0 * 2.6, Math.max(w0 * .5, rem / tL)) : -Math.min(w0 * 1.6, S.djPh / tL);
      S.djW += (want - S.djW) * Math.min(1, 24 * dt); let step = S.djW * dt;
      if (step > 0 && S.djPlan) { S.djPlan -= step; if (S.djPlan <= 0) { step += S.djPlan; done = true; } } else if (step > 0 && step >= rem && (S.djFin || (AIRLAND.mode !== 'ROLL' && tL < .45))) { step = rem; done = true; } if (step < 0 && -step >= S.djPh) { step = -S.djPh; done = true; }
      S.bq.multiply(_zbQ.setFromAxisAngle(S.djAx, step)); S.djTurns += step / T; S.djPh = ((S.djPh + step) % T + T) % T; if (done) { S.djLoop = false; S.djPh = null; } }
    else if (S.djLoop && S.djT > 0 && !S.landK && S.djT < dt * 1.5 && FLIPLOOP.mode === 'LAND') S.djT += B.djDur;
    if (S.djLoop && S.landK && FLIPLOOP.mode !== 'LAND') { S.djLoop = false; S.djT = 0; }
    if (S.djT > 0) { const st = Math.min(S.djT, dt), D = S.djRate || B.djDur; S.djT -= dt; S.bq.multiply(_zbQ.setFromAxisAngle(S.djAx, 2 * Math.PI * st / D)); if (S.djT <= 0) { S.djRate = 0; S.djLoop = false; } }
    S.crouch = !S.landK && B.airTuck === 'ROT' && !(S.djT > 0 || S.djLoop) && Math.hypot(sx, sy) > B.tuckAt;   /* (1683, Colin: "the AIR CROUCH ... whenever she's airborne and rotating") the procedural RL crouch (skCrouch), the in_air clip under it */
    S.tuck = !S.landK && (B.airTuck === 'ROT' ? (S.djT > 0 || !!S.djLoop) : B.airTuck === 'ANY' ? Math.hypot(sx, sy) > B.tuckAt : B.airTuck === 'DJ' ? (S.djT > 0 || !!S.djLoop) : false);   /* (Colin, after 1630: "anytime he's rotating ... he should be in a tuck") ANY air rotation input (spin, flip or both) = the tuck; the thumb off = open */   /* (Colin on 1628: "the minute you push up or down she goes into a TUCK ... a roll instead of a full-body flip") the flip input held = knees in (skBrain); open on release / near landing. Spin alone: no tuck */
    skFlipLand(S, dt, afOn);
    S.bq.normalize(); S.H.set(0, 0, 1).applyQuaternion(S.bq); if (typeof LROLL !== 'undefined') { S.lrPrev = (S.lrPrev || new THREE.Quaternion()).copy(S.lrCur || S.bq); S.lrCur = (S.lrCur || new THREE.Quaternion()).copy(S.bq); S.lrDt = dt; } }   /* (05zt LAND ROLL) last air frame's turn */
  else { S.tuck = false; S.crouch = false;
  if (S.vertTurn > 0) S.bq = null;
  // her nose: upright in the air; the VERT auto-turn, else the stick is a HEADING (14 rad/s) once moved off the take-off thumb
  if (S.H.y * S.H.y > 1e-4) { S.H.y = 0; if (S.H.lengthSq() < 1e-6) S.H.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); S.H.normalize(); }
  if (S.vertTurn > 0) { const d = Math.min(S.vertTurn, S.vertRate * dt); S.vertTurn -= d; _zbQ.setFromAxisAngle(_zbY, d); S.H.applyQuaternion(_zbQ); }
  else if (mag > .1) { const want = Math.atan2(wish.x, wish.z) + (S.stance < 0 ? Math.PI : 0), cur = Math.atan2(S.H.x, S.H.z), e = zbWrap(want - cur);
    if (!S.aimArm || Math.abs(e) > .5) { S.aimArm = false; const d = Math.max(-B.aimRate * dt, Math.min(B.aimRate * dt, e * 18 * dt)); _zbQ.setFromAxisAngle(_zbY, d); S.H.applyQuaternion(_zbQ); } }
  }
  // his air drift along the stick: 11 m/s2, 8 m/s a flight (none outward in a vert) -- not with AIR ROTATE (Rocket League has none)
  if (!B.airRot && mag > .1 && S.drift < B.airMax && !(S.vertTurn > 0)) { const a = B.airAcc * dt * mag; _zbT.copy(wish).setY(0); if (_zbT.lengthSq() > 1e-6) { _zbT.normalize(); v.addScaledVector(_zbT, a); S.drift += a; } }
  { const hs = Math.hypot(v.x, v.z); if (hs > B.max) { v.x *= B.max / hs; v.z *= B.max / hs; } }
  _zgP.copy(p); p.addScaledVector(v, dt); skWall(p, _zgP, v);
  const top = skArena() ? ARN.H - ARN.rc - .8 : 1e9;   /* above the drawn wall there is no surface (the SDF's ceiling curve is the dome): the walls only keep her in */
  if (!ARNCEIL.on && p.y > top) { const s2 = skSDF(p.x, p.y, p.z); if (s2 > -.3) { const g = skGrad(p.x, p.y, p.z); _zbT.set(g.x, 0, g.z); if (_zbT.lengthSq() > 1e-6) { _zbT.normalize(); p.addScaledVector(_zbT, -(s2 + .3)); const o = v.x * _zbT.x + v.z * _zbT.z; if (o > 0) { v.x -= _zbT.x * o; v.z -= _zbT.z * o; } } }
    if (p.y > ARN.H - .6) { p.y = ARN.H - .6; v.y = Math.min(v.y, 0); } return; }
  // LANDING ("below the surface is below the surface, whichever way she is going")
  const s = skSDF(p.x, p.y, p.z); if (s >= 0 && S.air > .05 && !(S.qpT > 0 && bladeN(p, _zbN).y < .6)) { bladeN(p, _zbN); p.addScaledVector(skGrad(p.x, p.y, p.z), -s - .001);
    const v0 = v.length(), into = Math.max(0, -v.dot(_zbN)); v.addScaledVector(_zbN, into); const v1 = v.length(), graze = Math.max(0, Math.min(1, 1 - into / Math.max(v0, 1e-3)));
    if (v1 > 1e-3) v.multiplyScalar(1 + (v0 / v1 - 1) * .85 * graze * graze);
    if (_zbN.y < -.3 && v.length() < ARNCEIL.minV) { v.addScaledVector(_zbN, 1.5); return; }   /* (1647) the CEILING: too slow to stick = a bounce off it, she stays in the air */
    // her nose onto the face; the STANCE from her body vs her travel (55 deg each end, the nearer end between, squared onto her line)
    S.H.addScaledVector(_zbN, -S.H.dot(_zbN)); if (S.H.lengthSq() < 1e-6) S.H.copy(v); S.H.addScaledVector(_zbN, -S.H.dot(_zbN)).normalize();
    _zbT.copy(v).addScaledVector(_zbN, -v.dot(_zbN)); const vs = _zbT.length();
    if (vs > B.landMinV) { _zbT.divideScalar(vs); const c = S.H.dot(_zbT), ok = Math.cos(B.landOk * Math.PI / 180); S.stance = c >= 0 ? 1 : -1; if (Math.abs(c) < ok) S.H.copy(_zbT).multiplyScalar(S.stance); }
    if (S.lipQ) S.lipQ = null; else if (AIRLAND.mode === 'ROLL' && S.bq && _zgU.set(0, 1, 0).applyQuaternion(S.bq).dot(_zbN) < Math.cos(AIRLAND.near)) { S.djLoop = false; S.djPh = null; const F = typeof LROLL !== 'undefined' && LROLL.mode === 'TUCK' && typeof lrollFromBq === 'function' ? lrollFromBq(P, S) : null; if (!(F && lrollTuck(P, v, F))) landRoll(P, v); }   /* (05zt LAND ROLL: TUCK) */   /* (1784) down mid-turn: the ROLL out, along her travel, momentum kept (the skates take her back after it) */
    S.gnd = true; S.vertTurn = 0; P.landT = 0; S.landHard = into; S.lbV = into;   /* (1836 SKATE LAND BEND) */
    if (into > 6) { try { sfxSet('land', Math.min(.6, into * .04), .9, 1.1); } catch (e) {} } } }
// ---------------------------------------------------------------- HIS MOVE BRAIN (girlAnimMoves r159): animation is WEIGHTS, not crossfades -- each frame a table {clip: weight}
// summing to 1, each weight damped on its own (half-life .055 s; .035 on a hard landing), a clip re-entering from ~0 restarts at 0; the clip times run at his rates.
//   STANDING (speed .6 -> 1.8 eased): idle_normal, then a different idle every 7 s (fakie: idle_backward). THUMB OFF (rolling / braking): the roll clip
//   (idle_arms_behind_back, both stances, r158). PUSHING: blade_casual <-> blade_hard_forward by the thumb's DRIVE (fakie: casual_backward), casual at
//   clamp(v / 4, .55, 1.35), hard at clamp(max(v, 11.2) / 14, .55, 1.35). CRUISING: every 3 s (rolling past 5 m/s, or pushing past 17) a style skate for 3.5 s
//   at clamp(v / 10, .7, 1.3). BOOST: the hard push at 1.9x. AIR: in_air. His _backward clips face her nose (fixed in the pack: tools/skate_clips.py).
const SKB = { idleFwd: ['idle_normal', 'idle_arms_out', 'idle_arms_crossed', 'idle_arms_behind_back', 'idle_legs_spread'], idleBack: ['idle_backward'], roll: 'idle_arms_behind_back',
  push: { f: ['blade_casual_forward', 'blade_hard_forward'], b: ['blade_casual_backward', 'blade_casual_backward'] }, pushV: [4, 14], hardFloor: .8, rateLo: .55, rateHi: 1.35,
  styles: ['daffy', 'swizzle', 'tiptoe', 'onefootfront_L', 'onefootfront_R', 'onefootback_R', 'pose_duck_L', 'pose_swan_R'], styleV: 5, styleCruise: 17, styleEvery: 3, styleHold: 3.5,
  idleV: .6, idleHold: 7, blend: .055, snap: .035, boostRate: 1.9 };
function skBrain(P, dt, act) { const S = P.sk || P.skc, A = P.skA || (P.skA = { t: {}, sc: {}, prev: {}, idle: null, style: null, wait: 0, last: null }), T = {}, has = n => !!act['sk_' + n];
  const add = (n, w) => { if (w > 0 && has(n)) T['sk_' + n] = (T['sk_' + n] || 0) + w; }, scale = (n, s) => { A.sc['sk_' + n] = s; };
  const back = S.stance < 0, v = P.vel.length(); let calm = !!S.gnd;   /* (1638) standing / coasting / rolling: the upper body is free for the game's neutral idle (08) */
  if (!S.gnd) { if (S.tuck && has('tuck')) { add('tuck', 1); scale('tuck', 1); } else { add('in_air', 1); scale('in_air', 1); } }
  else { const still = 1 - zbSm(SKB.idleV, SKB.idleV + 1.2, v), move = 1 - still;
    if (still > .001) { const L = back ? SKB.idleBack : SKB.idleFwd; if (!A.idle || A.idle.back !== back) A.idle = { nm: L[0], t: 0, back }; A.idle.t += dt;
      if (A.idle.t > SKB.idleHold && L.length > 1) { let nx; do nx = L[Math.floor(Math.random() * L.length)]; while (nx === A.idle.nm); A.idle.nm = nx; A.idle.t = 0; }
      add(A.idle.nm, still); scale(A.idle.nm, 1); } else A.idle = null;
    if (move > 0) { const dir = back ? 'backward' : 'forward', sL = SKB.styles.map(s => 'blade_' + s + '_' + dir).filter(has), ok = sL.length && (S.thumbGo ? v > SKB.styleCruise : v > SKB.styleV);
      if (!ok) { A.style = null; A.wait = 0; } else if (A.style) { calm = false; A.style.t += dt; if (A.style.t > SKB.styleHold) { A.last = A.style.nm; A.style = null; A.wait = 0; } }
      else if ((A.wait += dt) > SKB.styleEvery) { let nm = sL[Math.floor(Math.random() * sL.length)]; if (nm === A.last && sL.length > 1) nm = sL[(sL.indexOf(nm) + 1) % sL.length]; A.style = { nm, t: 0 }; }
      const push = back ? SKB.push.b : SKB.push.f;
      if (S.strafe && S.side && has('blade_swizzle_' + dir)) { calm = false; add('blade_swizzle_' + dir, move); scale('blade_swizzle_' + dir, Math.min(1.3, Math.max(.7, v / 8))); }   /* the STRAFE's sideways glide */
      else if (BOOST2.fx > 0 && !S.braked && (BLADES.boostPose || !S.thumbGo) && (has('idle_legs_spread') || has('idle_normal'))) {   /* (1874, Colin: 'jet without pumping, pump while jetting') the jets on + the left stick NEUTRAL (or BRACE): the planted wide stance; braking: neither boost pose -- the brake owns her */
        calm = false; const b = has('idle_legs_spread') ? 'idle_legs_spread' : 'idle_normal'; add(b, move); scale(b, .6); }   /* (Colin, 1629: "she won't actually be skating ... a bent-knee BRACE stance, almost like idle, the jets propelling her") BOOST POSE BRACE: planted, skates parallel, the jets push */
      else if (BOOST2.fx > 0 && !S.braked && S.thumbGo && has(push[1])) { calm = false; add(push[1], move); scale(push[1], SKB.boostRate); }   /* (1866: never 'calm' -- the plain idle (08 skIdle) took her over whenever the left stick was neutral, i.e. on every right-stick boost) */
      else if (A.style) { add(A.style.nm, move); scale(A.style.nm, Math.min(1.3, Math.max(.7, v / 10))); }
      else if (S.thumbGo) { calm = false; const u = Math.min(1, Math.max(0, S.drive)), V = SKB.pushV;
        for (let i = 0; i < 2; i++) { const w = i ? u : 1 - u; if (w <= 0) continue; add(push[i], w * move); const vv = i ? Math.max(v, V[1] * SKB.hardFloor) : v; scale(push[i], Math.min(SKB.rateHi * (BLADES.sprintHeld ? 1.2 : 1), Math.max(SKB.rateLo, Math.max(.3, vv) / V[i])) * (BLADES.sprintHeld ? 1.15 : 1));   /* (1629 SPRINT: faster strides) */ } }
      else { add(SKB.roll, move); scale(SKB.roll, 1); } } }
  if (!Object.keys(T).length && has('idle_normal')) T.sk_idle_normal = 1;
  /* (Colin, 1638: the arms-behind-back / crossed-arms idles are fine as PERIODIC variations, not the default) NEUTRAL + VARIATIONS: while calm, every 8-15 s one plays
     once (~4.5 s, the whole body), then back to the base (08: the game's neutral upper body) */
  let vari = false; if (calm && BLADES.idleMode === 'VAR') { if (A.var) { A.var.t += dt; if (A.var.t > 4.5) { A.var = null; A.vw = 8 + Math.random() * 7; } } else if ((A.vw = (A.vw ?? 8 + Math.random() * 7) - dt) <= 0) { const L = ['idle_arms_behind_back', 'idle_arms_crossed'].filter(has); if (L.length) A.var = { nm: L[Math.floor(Math.random() * L.length)], t: 0 }; else A.vw = 10; }
    if (A.var) { for (const k in T) delete T[k]; add(A.var.nm, 1); scale(A.var.nm, 1); vari = true; } } else if (!calm) { A.var = null; }
  const snap = (S.landHard || 0) > 4; S.landHard = 0; A.lastT = T;
  return { T, snap, calm, vari }; }
// the clip CLOCK (animate() asks per clip): his rates; a clip re-entering from ~0 weight restarts at 0
function skClipT(P, n, d, wNow, wWant, dt) { const A = P.skA; if (!A) return 0; if ((A.prev[n] || 0) < .01 && wWant > .01) A.t[n] = 0; A.prev[n] = wNow; A.t[n] = (A.t[n] || 0) + dt * (A.sc[n] || 1); return A.t[n] % d; }
// ---------------------------------------------------------------- BOOST (Rocket League): a meter 0-100 (starts 33), HOLD the right stick DOWN on blades (06; V / R3 / Shift)
// burns 33 a second for +20 m/s2 along her heading (to 34 m/s). BOOST PADS on the pitch: 12 small (+12, back in 4 s) + 6 big (corners + the sides of halfway:
// full, back in 10 s) -- flat discs + a ring on the floor (no glowing balls), one instanced draw, a spent pad dims to a dark disc until it comes back.
const BPADS = [[-26, -12, 1], [-26, 12, 1], [26, -12, 1], [26, 12, 1], [0, -14, 1], [0, 14, 1],
  [-17, 0, 0], [17, 0, 0], [-9, -6, 0], [-9, 6, 0], [9, -6, 0], [9, 6, 0], [-20, -7, 0], [-20, 7, 0], [20, -7, 0], [20, 7, 0], [0, -6.5, 0], [0, 6.5, 0]];
/* (Colin, Dec 12: "remove the boost power-ups for now, I have endless boost... these weird yellow pucks") perf BOOST PADS: OFF (default) / ON (santa.bpads) */
const BPADON = (() => { try { return localStorage.getItem('santa.bpads') === '1'; } catch (e) { return false; } })();
setTimeout(() => { try { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BOOST PADS: ' + (BPADON ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.bpads', BPADON ? '0' : '1'); } catch (er) {} setTimeout(() => location.reload(), 150); }); perfRow('ARENA', b); } catch (e) {} }, 1500);
function bpadBuild() { if (!BPADON || BOOST2.mesh || !ARN.g) return; const g = new THREE.CylinderGeometry(1, 1, .06, 28, 1, false), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), BPADS.length * 2);
  const kx = ARN.ax / 36, kz = ARN.az / 22; BOOST2.pads = BPADS.map(([x, z, big], i) => ({ x: ARN.c.x + x * kx, z: ARN.c.z + z * kz, big: !!big, r: big ? 1.35 : .75, t: 0, i }));   /* (1651) laid out for 72 x 44, spread with ARENA SIZE */
  m.frustumCulled = false; m.userData.noLook = true; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BPADS.length * 2 * 3), 3); BOOST2.mesh = m; ARN.g.add(m); ARN.draws++; ARN.tris += g.index.count / 3 * BPADS.length * 2;
  for (const p of BOOST2.pads) bpadShow(p); try { renderer.compile(m, camera, scene); } catch (e) {} }
const _zbM = new THREE.Matrix4(), _zbC = new THREE.Color();
function bpadShow(p) { const m = BOOST2.mesh, live = p.t <= 0, y = (typeof abkTop === 'function' && ABK && ABK.on ? Math.max(-1, abkTop(p.x, p.z)) : 0) + .035;
  m.setMatrixAt(p.i * 2, _zbM.makeScale(p.r * 1.25, 1, p.r * 1.25).setPosition(p.x, y, p.z)); m.setColorAt(p.i * 2, live ? _zbC.setRGB(1.6, .75, .12) : _zbC.setRGB(.12, .1, .14));   /* the ring (under) */
  m.setMatrixAt(p.i * 2 + 1, _zbM.makeScale(p.r, 1.3, p.r).setPosition(p.x, y + .012, p.z)); m.setColorAt(p.i * 2 + 1, live ? _zbC.setRGB(2.2, 1.5, .4) : _zbC.setRGB(.18, .15, .2));   /* the disc */
  m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
// the HUD meter: bottom right, a ring of fuel + the number (arena + blades only)
/* (Colin on 1627/1628: "it needs to fit neatly into the UI ... geometrically into stuff that's already up there") THE BOOST METER is a 4th ROW of the top-left HUD
   panel: a slanted, segmented bar (the health row's pips, boost orange) in the free notch under the panel's bottom row, right of its tab -- placed from the
   panel's live rect (portrait + landscape, any safe area), the same frame lines as the panel, no CSS filter */
function bmeterEl() { if (BOOST2.el) return BOOST2.el; const d = document.createElement('div'); d.id = 'boostm';
  const st = document.createElement('style'); st.textContent = `#boostm{position:fixed;z-index:29;pointer-events:none;display:none;height:11px}
    #boostm .fr{position:absolute;inset:0;transform:skewX(-38deg);border:1.5px solid rgba(178,190,214,.62);border-radius:2px;background:rgba(14,10,26,.62);display:flex;gap:2px;padding:2px 3px;box-sizing:border-box}
    #boostm .fr s{flex:1;background:rgba(255,179,71,.14);border-radius:1px} #boostm .fr s.on{background:#ffb347;box-shadow:0 0 0 1px rgba(255,210,122,.35) inset}
    #boostm b{position:absolute;left:100%;top:50%;transform:translate(7px,-50%);font:900 10px/1 system-ui,sans-serif;color:#ffd27a;letter-spacing:.06em;white-space:nowrap}
    #boostm b i{font-style:normal;font-weight:800;font-size:7px;letter-spacing:.18em;color:#ffb347;margin-left:3px}`; document.head.appendChild(st);
  d.innerHTML = '<div class="fr">' + '<s></s>'.repeat(10) + '</div><b>0<i>BOOST</i></b>';
  document.body.appendChild(d); BOOST2.el = d; BOOST2.pips = [...d.querySelectorAll('s')]; BOOST2.num = d.querySelector('b'); BOOST2.posT = 0; return d; }
function bmeterPlace(d) { const h = document.getElementById('hudstack'); if (!h) { Object.assign(d.style, { left: '90px', top: 'calc(env(safe-area-inset-top,0px) + 84px)', width: '80px' }); return; }
  const r = h.getBoundingClientRect(); if (r.width < 20) return; d.style.left = Math.round(r.left + r.width * .47) + 'px'; d.style.top = Math.round(r.top + r.height * .79) + 'px'; d.style.width = Math.round(r.width * .44) + 'px'; d.style.height = Math.max(9, Math.round(r.height * .11)) + 'px'; }
function bladesTick(dt) { const on = bladesOn(); try { if (typeof skRollTick === 'function') skRollTick(dt, on); } catch (e) {} /* (1666) the skate voice (06) */ const el = bmeterEl(); el.style.display = on && !selecting ? 'block' : 'none'; /* (Colin, Dec 11: no boost BUTTON -- but keep the boost METER, up top with the HUD, not where a button would be) */ if (!on) return; bpadBuild();
  const P = player; for (const p of BOOST2.pads) { if (p.t > 0) { p.t -= dt; if (p.t <= 0) bpadShow(p); continue; }
    if (P.pos.y < 2 && (P.pos.x - p.x) ** 2 + (P.pos.z - p.z) ** 2 < (p.r + .3) ** 2 && BOOST2.fuel < 100) { BOOST2.fuel = Math.min(100, BOOST2.fuel + (p.big ? BOOST2.big : BOOST2.small)); p.t = p.big ? BOOST2.bigT : BOOST2.smallT; bpadShow(p);
      try { sfxSet(p.big ? 'powerup' : 'pu_chime', p.big ? .45 : .3, p.big ? 1.1 : 1.4, p.big ? 1.2 : 1.6); } catch (e) {} } }
  const f = BOOST2.fuel, n = Math.round(f / 10); if ((BOOST2.posT -= dt) <= 0) { BOOST2.posT = .5; bmeterPlace(el); } if (BOOST2.shown !== n) { BOOST2.shown = n; BOOST2.pips.forEach((p, i) => p.classList.toggle('on', i < n)); } if (BOOST2.numV !== Math.round(f)) { BOOST2.numV = Math.round(f); BOOST2.num.firstChild.nodeValue = BOOST2.numV; }
  // BOOST FX (1635): flames out of the SKATE HEELS against the thrust + the jet-feet sound loop (sfxFootJet, watchdog-faded) with a lit whoosh. PLACEHOLDER flames
  // (the existing puff / spark FX, no glow balls) until his sprite sheet: set BOOSTFX.draw = (heelPos, dir, k, dt) => {...} and it replaces them
  const hovJ = !!(player.sk && player.sk.hov && NOZ.mode === 'SWIVEL'); if (BOOST2.on || BOOST2.up || hovJ) { if (!BOOST2.lit) { BOOST2.lit = true; const nw = performance.now(); if (nw - (BOOST2.whT || 0) > 400) { BOOST2.whT = nw; try { sfxSet('whoosh', .35, 1.3, 1.5); } catch (e) {} } }   /* (2116) + a .4 s cooldown */ try { sfxFootJet(1, 0); } catch (e) {}
    const d = SKF.nozD && SKF.mesh && SKF.mesh.visible ? _zbF.copy(SKF.nozD[0]).add(SKF.nozD[1]).normalize() : BOOST2.dir || _zbF.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), H = SKF.heel && SKF.mesh && SKF.mesh.visible ? SKF.heel : [P.pos];   /* (1720) the thrust = against the nozzles' mouths (they swivel) */
    BOOST2.fxK = hovJ && !BOOST2.on && !BOOST2.up ? .55 : 1; if (SKJA.on && SKF.heel && SKF.nozD && SKF.mesh && SKF.mesh.visible) BOOST2.fxNow = true;   /* (1966 BLADE JET ANCHOR) skateFeet emits them, this frame, from the placed nozzles */
    else if (BOOSTFX.draw) { for (const h of H) BOOSTFX.draw(h, d, BOOST2.fxK, dt); }
    else if ((BOOST2.fxT = (BOOST2.fxT || 0) - dt) <= 0) { BOOST2.fxT = .025; try { for (const h of H) { for (let q = 0; q < 2; q++) puff(h.clone().addScaledVector(d, -.1 * q), d.clone().multiplyScalar(-rand(4, 7)).add(new THREE.Vector3(rand(-.25, .25), rand(-.15, .25), rand(-.25, .25))).add(P.vel.clone().multiplyScalar(.75)), rand(.2, .32), .1, .3, 0xeafeff, Math.random() < .7 ? 0x40e8ff : 0x9af6ff, true, .95, 2);   /* (sheet B: a CYAN flame out of the heel nozzle) */
      if (Math.random() < .8) spark(h.clone(), d.clone().multiplyScalar(-rand(6, 10)).add(P.vel.clone().multiplyScalar(.75)), rand(.18, .3), rand(.06, .11), 8, [.7, 2.2, 2.6], { drag: 2 }); } } catch (e) {} } }
  else BOOST2.lit = false; }
var BOOSTFX = { draw: null };
/* (2116, Colin skating in the city: boost on blades 'so unbelievably fast' -- skating is already fast and the boost stacked to 34 m/s) BOOST TOP SPEED: steps of
   { cap m/s along her nose, acc m/s2 }; 26 / 16 the new default (a strong burst, not warp), 34 / 20 = the old. Perf PLAYER & MOVES (santa.bstspd) */
var BSTSPD = { L: [{ cap: 22, acc: 14 }, { cap: 26, acc: 16 }, { cap: 30, acc: 18 }, { cap: 34, acc: 20 }], i: (() => { try { const v = parseInt(localStorage.getItem('santa.bstspd'), 10); return v >= 0 && v <= 3 ? v : 1; } catch (e) { return 1; } })() };
setTimeout(() => { if (window.JAX) window.JAX.bstspd = BSTSPD; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => { const S = BSTSPD.L[BSTSPD.i]; b.textContent = 'BOOST TOP SPEED: ' + S.cap + ' m/s' + (BSTSPD.i === 1 ? ' (default)' : BSTSPD.i === 3 ? ' (old)' : ''); }; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BSTSPD.i = (BSTSPD.i + 1) % BSTSPD.L.length; try { localStorage.setItem('santa.bstspd', String(BSTSPD.i)); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);   /* (his flame sheet drops in here) */
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES AIR TUCK: ' + ({ ROT: 'CROUCH ON ROTATION (stick held in the air = the RL crouch; double jump = tucked flip)', DJ: 'DOUBLE JUMP ONLY (the 2nd jump = a tucked flip)', ANY: 'BALL TUCK ON ANY ROTATION (old)', OFF: 'OFF' })[BLADES.airTuck]; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.airTuck = ({ ROT: 'DJ', DJ: 'ANY', ANY: 'OFF', OFF: 'ROT' })[BLADES.airTuck] || 'ROT'; try { localStorage.setItem('santa.sktuck3', BLADES.airTuck); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { perfStep('BLADES AIR SPIN RATE (rad/s)', () => BLADES.airYaw, v => { BLADES.airYaw = v; }, .5, 2, 16, v => (+v).toFixed(1)); perfStep('BLADES AIR FLIP RATE (rad/s)', () => BLADES.airPitch, v => { BLADES.airPitch = v; }, .5, 2, 14, v => (+v).toFixed(1)); } }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES BOOST TILT: ' + (BLADES.boostTilt ? 'ON (boosting in the air: right stick up = nose down, down = nose up)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.boostTilt = !BLADES.boostTilt; try { localStorage.setItem('santa.sktilt', BLADES.boostTilt ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('BLADES BOOST TILT RATE (x air flip rate)', () => BLADES.tiltRate, v => { BLADES.tiltRate = v; }, .1, .2, 2, v => (+v).toFixed(1)); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES RIGHT HOLD: ' + (BLADES.rightBoost ? 'BOOST (tap = jump)' : 'SPRINT'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.rightBoost = !BLADES.rightBoost; try { localStorage.setItem('santa.skrhold', BLADES.rightBoost ? 'BOOST' : 'SPRINT'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
/* (Colin on 1684, said many times: "torso up should be doing the normal idle pose, from the hips down we need to be doing the rollerblade idle pose") SKATE
   IDLE SPLIT: at rest on skates (08 skIdle) the body is split by the mixer's own lower / upper halves (LOWER: hips + legs; the rest: spine, arms, head) -- one
   writer per bone: HIPS + LEGS = BLADES.idleLo (the skate pack's idle: sk_idle_normal, measured knees bent 26 / 14 deg, feet staggered 23 cm, 29 cm apart --
   the other sk idles: legs_spread a 73 cm straddle, arms_behind_back / arms_out straighter, a leg near locked), SPINE UP = BLADES.idleUp ('calm': the plain
   Mixamo stand, arms relaxed, the pistol hanging in her hand; not the shared 'idle', a gun-ready stance). His gun pose + the holdUp layers stay off (08).
   Perf PLAYER & MOVES: BLADES IDLE BODY: SPLIT / WHOLE (santa.skidlesplit) + BLADES IDLE LEGS (santa.skidlelo). */
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES IDLE BODY: ' + (BLADES.idleSplit ? 'SPLIT (legs: skate idle, torso: plain idle)' : 'WHOLE (the skate idle, all of her)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.idleSplit = !BLADES.idleSplit; try { localStorage.setItem('santa.skidlesplit', BLADES.idleSplit ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  const L = ['sk_idle_normal', 'sk_idle_arms_behind_back', 'sk_idle_arms_crossed', 'sk_idle_arms_out', 'sk_idle_legs_spread'], b2 = document.createElement('button'), l2 = () => b2.textContent = 'BLADES IDLE LEGS: ' + BLADES.idleLo.replace('sk_idle_', '').toUpperCase(); l2();
  b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.idleLo = L[(L.indexOf(BLADES.idleLo) + 1) % L.length]; try { localStorage.setItem('santa.skidlelo', BLADES.idleLo); } catch (er) {} l2(); }); perfRow('PLAYER & MOVES', b2); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES IDLE ARMS: ' + ({ VAR: 'NEUTRAL + VARIATIONS (behind back / crossed, every 8-15 s)', NEUTRAL: 'NEUTRAL ONLY', BACK: 'BEHIND BACK (rollergirl)' })[BLADES.idleMode]; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.idleMode = BLADES.idleMode === 'VAR' ? 'NEUTRAL' : BLADES.idleMode === 'NEUTRAL' ? 'BACK' : 'VAR'; try { localStorage.setItem('santa.skidle3', BLADES.idleMode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BOOST TANK: ' + (BOOST2.refill ? 'REFILLS BY ITSELF (test)' : 'PADS ONLY'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BOOST2.refill = !BOOST2.refill; try { localStorage.setItem('santa.boostrefill', BOOST2.refill ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('BOOST REFILL RATE (per s)', () => BOOST2.refillRate, v => { BOOST2.refillRate = v; }, 5, 5, 100, v => (+v).toFixed(0)); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BOOST POSE: ' + (BLADES.boostPose ? 'BRACE (planted, the jets push)' : 'STRIDE (speed skating while the left stick pushes forward; neutral = the planted stance)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.boostPose = !BLADES.boostPose; try { localStorage.setItem('santa.skboostpose2', BLADES.boostPose ? 'BRACE' : 'STRIDE'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES ARMS: ' + (BLADES.armsFree ? 'SKATING (gun pose only while aiming)' : 'GUN UP (always)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.armsFree = !BLADES.armsFree; try { localStorage.setItem('santa.skarms', BLADES.armsFree ? 'FREE' : 'GUN'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES AIR CONTROL: ' + (BLADES.airRot ? 'ROTATE (keeps her wall angle; stick = pitch / yaw)' : 'DRIFT (old: upright + air drift)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.airRot = !BLADES.airRot; player.sk && (player.sk.bq = null); try { localStorage.setItem('santa.skair', BLADES.airRot ? 'ROTATE' : 'DRIFT'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES TURN: ' + (BLADES.carve ? 'CARVE (her nose stays on her travel)' : 'SKID (his: the nose outruns the wheels)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.carve = BLADES.carve ? 0 : 1.05; try { localStorage.setItem('santa.skcarve', BLADES.carve ? 'CARVE' : 'SKID'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES CAM AUTO-FOLLOW: ' + (BLADES.cam.auto ? 'ON (turns to her travel)' : 'OFF (right stick only)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.cam.auto = !BLADES.cam.auto; try { localStorage.setItem('santa.skcamauto', BLADES.cam.auto ? '1' : '0'); } catch (er) {} l(); }); perfRow('CAMERA', b); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'ARENA BLADES: ' + (BLADES.want ? 'ON (rollergirl skating + boost; right stick held down = BOOST)' : 'OFF (running)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.want = !BLADES.want; if (!BLADES.want && player.sk) bladeOff(player); try { localStorage.setItem('santa.arenablades', BLADES.want ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b);
  if (window.JAX) window.JAX.blades = { BLADES, BOOST2, skf: () => SKFD, boost: on => { BOOST2.dbg = !!on; }, P: () => player.sk, lamps: () => ({ L: HLAMPS, head: headBone, root }), BCAM: () => BCAM, fuel: f => { BOOST2.fuel = f; }, aim: y => { BLADES.forceAim = y; }, clips: () => Object.keys(act).filter(k => k.startsWith('sk_')).length, probe: () => { const P = player; if (!model) return null; root.updateMatrixWorld(true); const f = n => { let b = null; model.traverse(o => { if (!b && o.isBone && n.test(o.name)) b = o; }); return b; };
    const hips = f(/Hips$/), sp = f(/Spine2$/) || f(/Spine1$/), hl = f(/LeftHand$/), hr = f(/RightHand$/), v = P.vel, hs = Math.hypot(v.x, v.z), nose = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    const mf = new THREE.Vector3(0, 0, 1).applyQuaternion(model.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize(), hw = hips.getWorldPosition(new THREE.Vector3()), st = sp.getWorldPosition(new THREE.Vector3());
    const td = hs > .5 ? new THREE.Vector3(v.x / hs, 0, v.z / hs) : nose;
    return { v: +hs.toFixed(1), noseDotTravel: +nose.dot(td).toFixed(2), modelDotTravel: +mf.dot(td).toFixed(2), stance: P.sk && P.sk.stance, hipsAhead: +((hw.x - P.pos.x) * td.x + (hw.z - P.pos.z) * td.z).toFixed(2), hipsSide: +((hw.x - P.pos.x) * -td.z + (hw.z - P.pos.z) * td.x).toFixed(2),
      hipsY: +(hw.y - P.pos.y).toFixed(2), handToChest: [hl, hr].map(h => +h.getWorldPosition(new THREE.Vector3()).distanceTo(st).toFixed(2)) }; }, dbg: () => { const P = player, S = P.sk; return S ? { v: +P.vel.length().toFixed(1), yaw: +P.yaw.toFixed(2), st: S.stance, go: S.thumbGo, drive: +S.drive.toFixed(2), gnd: S.gnd, top: Object.keys(W).filter(k => k.startsWith('sk_') && W[k].lo > .05).map(k => k.slice(3) + ':' + W[k].lo.toFixed(2)) } : null; } }; }, 0);

// ---------------------------------------------------------------- THE SKATES ON HER FEET (every hero, no per-rig work): an inline skate -- a charcoal frame under the sole,
// a cyan rail line, four pink wheels in a row -- placed each frame from her own FOOT + TOE bones (after the clips, beside the head lamps): along the foot, under
// the sole, square to her body's up (the tilt on a wall). One instanced mesh (2 instances), built + compiled once; shown only while she is on blades.
const SKF = { mesh: null, bones: null, model: null, U: new THREE.Vector3(), A: new THREE.Vector3(), T: new THREE.Vector3(), F: new THREE.Vector3(), R: new THREE.Vector3(), C: new THREE.Vector3(), M: new THREE.Matrix4() };
/* (Colin's JET SKATE, sheet B, 1657) THE UNIT under each sole, procedural + bevelled (the kit's cbox chamfers), in the seat frame (X right, Y her up, Z to the toe):
   the armoured SOLE PLATE (gunmetal, tan side armour, a magenta accent), two hinged TRUCKS (front + rear: tan side plates + a gunmetal strut) that FOLD up into
   the plate, 4 WHEELS (dark hubs, glowing CYAN RIMS) that turn flat when folded and spin with her speed, the round heel JET NOZZLE (cyan ring; the boost
   flames come out of it). Six instanced draws for both feet; ~1.6k tris a foot. SKF.k = 0 folded .. 1 deployed (the fold-out, skfFold) */
const SKFD = { plate: null, truck: null, hub: null, rim: null, noz: null, ring: null, k: 0, want: 0, spin: 0, t0: 0, click: 0, land: 0, Q: new THREE.Quaternion(), M2: new THREE.Matrix4(), M3: new THREE.Matrix4(), V: new THREE.Vector3(), E: new THREE.Euler() };
function skfBuild() { const P = (g, c, em) => { let q = g.index ? g.toNonIndexed() : g.clone(); q.deleteAttribute('uv'); q.clearGroups(); const n = q.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
  const B = (w, h, d, x, y, z, c) => P(cbox(w, h, d, Math.min(w, h, d) * .22).clone().translate(x, y, z), c);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .5 }), glow = new THREE.MeshBasicMaterial({ color: 0x5ff4ff, toneMapped: false });
  const mk = (parts, m, n) => { const g = mergeGeometries(parts); parts.forEach(q => q.dispose()); const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.castShadow = true; im.userData.noLook = true; im.visible = false; scene.add(im); return im; };
  const GM = 0x2b2833, TAN = 0xd08a3c, MAG = 0xff3ab0, DK = 0x1a1820;
  SKFD.plate = mk([B(.086, .03, .29, 0, -.016, 0, GM), B(.006, .022, .11, .045, -.016, .07, TAN), B(.006, .022, .11, -.045, -.016, .07, TAN), B(.006, .022, .09, .045, -.016, -.085, TAN), B(.006, .022, .09, -.045, -.016, -.085, TAN),
    B(.005, .006, .07, .047, -.008, -.005, MAG), B(.005, .006, .07, -.047, -.008, -.005, MAG), B(.07, .008, .2, 0, -.033, 0, DK)], mat, 2);                                 /* the sole plate + armour + accents + the under-plate */
  SKFD.truck = mk([B(.005, .04, .12, .021, -.03, 0, TAN), B(.005, .04, .12, -.021, -.03, 0, TAN), B(.03, .03, .03, 0, -.012, 0, GM), B(.012, .03, .012, 0, -.03, .042, DK), B(.012, .03, .012, 0, -.03, -.042, DK)], mat, 4);   /* a truck (pivot at its top) */
  SKFD.hub = mk([P(new THREE.CylinderGeometry(.031, .031, .022, 14).rotateZ(Math.PI / 2), DK), P(new THREE.CylinderGeometry(.012, .012, .03, 8).rotateZ(Math.PI / 2), GM)], mat, 8);
  SKFD.rim = mk([P(new THREE.TorusGeometry(.031, .0055, 6, 16).rotateY(Math.PI / 2), 0xffffff)], glow, 8);
  SKFD.noz = mk([P(new THREE.CylinderGeometry(.024, .02, .045, 14).rotateX(Math.PI / 2), GM), B(.05, .012, .03, 0, .012, .01, TAN)], mat, 2);
  SKFD.ring = mk([P(new THREE.TorusGeometry(.016, .004, 6, 14), 0xffffff)], glow, 2);
  SKF.mesh = SKFD.plate; try { for (const m of [SKFD.plate, SKFD.truck, SKFD.hub, SKFD.rim, SKFD.noz, SKFD.ring]) renderer.compile(m, camera, scene); } catch (e) {} }
const skfE = (a, b, u) => Math.min(1, Math.max(0, (u - a) / (b - a))), skfS = x => x * x * (3 - 2 * x);
// (Colin on 1616: "the blades don't align with the bottom of her feet ... they're aligning with the ground ... when her foot kicks out the blade should turn out
// with it") THE SKATE IS ON THE FOOT BONE, rigid like a boot: once per hero, in her REST pose (feet flat), the skate is seated under each sole exactly as before
// (along foot -> toe, square to her up) and that seat is stored in the FOOT BONE's own frame; every frame it rides the foot bone's full world matrix -- the
// kick-out, the roll, the pitch of the stride, the wall tilt all carried by the foot
function skfSeat() { const rec = RECS[charId]; if (!rec || !rec.restLocal) return null; const keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]);
  for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); } root.updateMatrixWorld(true);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(model.getWorldQuaternion(new THREE.Quaternion())), out = SKF.bones.map(([a, t]) => { a.getWorldPosition(SKF.A); t.getWorldPosition(SKF.T);
    SKF.F.subVectors(SKF.T, SKF.A); const L = SKF.F.length(); SKF.F.addScaledVector(up, -SKF.F.dot(up)).normalize(); SKF.R.crossVectors(up, SKF.F).normalize();
    const sole = SKF.T.dot(up) - .045; SKF.C.copy(SKF.A).addScaledVector(SKF.F, L * .32); SKF.C.addScaledVector(up, sole - SKF.C.dot(up));
    const M = new THREE.Matrix4().makeBasis(SKF.R, up, SKF.F).setPosition(SKF.C); return a.matrixWorld.clone().invert().multiply(M); });   /* the seat, in the foot's own frame */
  rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); root.updateMatrixWorld(true); return out; }
/* (1717 follow-up: 'raise the ride height so the wheels touch the floor instead of sinking') WHEELS ON THE FLOOR: one BLADES.lift sank the lowest wheel 0.8 - 2.7
   cm under the floor (by hero: their feet / ankles differ). Each hero's own correction SKLF.fix[id] is LEARNED once at her flat skate idle (skStand full, on the
   ground, still): the lowest wheel bottom vs floorBelow after SKLF.settle s of it, averaged over SKLF.span s, then frozen, so that wheel sits SKLF.over (2.5 mm) over the floor; 10 adds it to
   the ride height with BLADES.lift. Perf BLADES WHEEL CONTACT: AUTO / OFF (santa.sklf). */
var SKLF = { on: (() => { try { return localStorage.getItem('santa.sklf') !== 'OFF'; } catch (e) { return true; } })(), fix: {}, acc: {}, settle: 1.5, span: 1, over: .0025, dbg: {} };
function skLift() { return SKLF.on ? (SKLF.fix[charId] || 0) : 0; }
function skWheelLow() { let lo = 1e9; const M = SKFD.M3, v = SKFD.V; for (const m of [SKFD.rim, SKFD.hub]) { if (!m || !m.visible || !m.geometry) continue; m.updateMatrixWorld(true); const P2 = m.geometry.attributes.position, st = Math.max(1, Math.floor(P2.count / 150));
    for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); M.premultiply(m.matrixWorld); if (Math.abs(M.determinant()) < 1e-9) continue; for (let q = 0; q < P2.count; q += st) { v.fromBufferAttribute(P2, q).applyMatrix4(M); if (v.y < lo) lo = v.y; } } }
  return lo < 1e8 ? lo : null; }   /* the wheels' real lowest vertex (only while she learns: a few hundred points) */
function skLiftLearn(dt) { const P = player, S = P.sk; if (!SKLF.on || SKLF.fix[charId] != null || typeof floorBelow !== 'function') return; const A = SKLF.acc[charId] || (SKLF.acc[charId] = { calm: 0, t: 0, sum: 0, n: 0 });
  const ok = !!(S && S.gnd && P.skIdle && SKST.k > .99 && SKFD.k >= 1 && !selecting && Math.hypot(S.v.x, S.v.z) < .3); if (!ok) { A.calm = 0; A.t = 0; A.sum = 0; A.n = 0; return; }   /* (1718) only a SETTLED idle: the spawn / landing settle read 6-7 cm deep */
  if ((A.calm += dt) < SKLF.settle) return; const lo = skWheelLow(); if (lo == null) return; const fl = floorBelow(P.pos.x, P.pos.z, P.pos.y + 1); A.t += dt; A.sum += lo - fl; A.n++;
  if (A.t >= SKLF.span && A.n >= 5) { SKLF.fix[charId] = Math.max(-.06, Math.min(.06, SKLF.over - A.sum / A.n)); SKLF.dbg[charId] = { was: +(A.sum / A.n * 100).toFixed(2), fix: +(SKLF.fix[charId] * 100).toFixed(2) }; } }
/* (1959) SKATES FOLDED: HIDDEN (default: skates off + folded = no skate gear at all on her feet) / PLATE (1657: the folded plate + heel nozzle stay on her boots in the arena). Perf PLAYER & MOVES. */
var SKFOLD = { mode: (() => { try { return localStorage.getItem('santa.skfold') === 'PLATE' ? 'PLATE' : 'HIDDEN'; } catch (e) { return 'HIDDEN'; } })() };
setTimeout(() => { if (window.JAX && window.JAX.blades) { window.JAX.blades.SKFOLD = SKFOLD; window.JAX.blades.SKFD = SKFD; } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATES FOLDED: ' + (SKFOLD.mode === 'HIDDEN' ? 'HIDDEN (no skate gear on foot)' : 'PLATE (1657: the plate stays on her boots)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKFOLD.mode = SKFOLD.mode === 'HIDDEN' ? 'PLATE' : 'HIDDEN'; try { localStorage.setItem('santa.skfold', SKFOLD.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
/* (1966, Colin: the blade jet flames "often not attached to the skates or point the wrong way, especially flipping or going fast") BLADE JET ANCHOR: the flames were
   emitted from bladesTick, which runs BEFORE skateFeet places the skates -- last frame's nozzle (a metre behind at 30 m/s), and ONE averaged thrust for both feet.
   ON: skateFeet emits them right after it builds each nozzle's matrix from this frame's pose (the anchor = the nozzle's mouth, SKF.heel[i]; the axis = that
   nozzle's own world thrust, SKF.nozD[i]), per heel: the sheet flame (05zs) is drawn at the anchor along its own axis; the placeholder puffs inherit her velocity
   so only the trail drifts. Holds through flips, tucks, walls, the ceiling, every hero's foot (the anchor rides the skate's seat on the foot bone). Perf. */
var SKJA = { on: (() => { try { return localStorage.getItem('santa.skjetanchor') !== 'OFF'; } catch (e) { return true; } })(), dbg: {} };
function skJetEmit(dt) { if (!BOOST2.fxNow) return; BOOST2.fxNow = false; const P = player, H = SKF.heel, D = SKF.nozD, k = BOOST2.fxK || 1; if (!H || !D) return;
  if (BOOSTFX.draw) { for (let i = 0; i < 2; i++) BOOSTFX.draw(H[i], D[i], k, dt); }
  else if ((BOOST2.fxT = (BOOST2.fxT || 0) - dt) <= 0) { BOOST2.fxT = .025; try { for (let i = 0; i < 2; i++) { const h = H[i], d = D[i]; for (let q = 0; q < 2; q++) puff(h.clone().addScaledVector(d, -.1 * q), d.clone().multiplyScalar(-rand(4, 7)).add(new THREE.Vector3(rand(-.25, .25), rand(-.15, .25), rand(-.25, .25))).add(P.vel.clone()), rand(.2, .32), .1, .3, 0xeafeff, Math.random() < .7 ? 0x40e8ff : 0x9af6ff, true, .95, 2);
      if (Math.random() < .8) spark(h.clone(), d.clone().multiplyScalar(-rand(6, 10)).add(P.vel.clone()), rand(.18, .3), rand(.06, .11), 8, [.7, 2.2, 2.6], { drag: 2 }); } } catch (e) {} }
  SKJA.dbg = { h: H.map(v => v.toArray().map(x => +x.toFixed(2))), d: D.map(v => v.toArray().map(x => +x.toFixed(2))) }; }
setTimeout(() => { if (window.JAX && window.JAX.blades) { window.JAX.blades.SKJA = SKJA; window.JAX.blades.skxJet = () => { try { return SKX.jet; } catch (e) { return null; } }; } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADE JET ANCHOR: ' + (SKJA.on ? 'ON (flames from each nozzle, this frame, its own axis)' : 'OFF (old: last frame, one shared axis)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKJA.on = !SKJA.on; try { localStorage.setItem('santa.skjetanchor', SKJA.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
function skateFeet(dt) { if (!skArena() && typeof cskFull === 'function' && (cskFull() || BOOST2.on)) { try { bladesTick(dt); } catch (e) {} }   /* (1765) the boost meter / FX / voice in the city (the arena ticks it in arnTick) */
  const arn = typeof ARN !== 'undefined' && ARN && ARN.on, want = arn ? !!(BLADES.want && ARN.built) : cskOn(), show = !!(model && !selecting);   /* (1744) + the city skates (CSK) */   /* (1657) the folded plate is part of her boots in the arena (sheet B, left) */
  const all = () => [SKFD.plate, SKFD.truck, SKFD.hub, SKFD.rim, SKFD.noz, SKFD.ring];
  if (skVeh()) { SKFD.k = 0; for (const m of all()) if (m) m.visible = false; if (player.sk) bladeOff(player); player.skEvade = false; return; }   /* (1796) on a vehicle: hidden at once, folded (the fold-out plays on the dismount) */
  /* THE FOLD-OUT (.35 s each way): the plate unlatches (a click), the trucks swing down from the toe + the heel, the wheels turn into line, spin up, touch (a puff + sparks) */
  const k0 = SKFD.k; SKFD.k = Math.max(0, Math.min(1, SKFD.k + (want ? 1 : -1) * dt / BLADES.foldT));
  if (want && k0 === 0 && SKFD.k > 0) { try { sfxSet('ping', .32, 1.5, 1.7); } catch (e) {} SKFD.land = 0; }   /* the latch */
  if (!want && k0 === 1 && SKFD.k < 1) { try { sfxSet('ping', .28, 1.3, 1.45); } catch (e) {} }
  if (!show || !((arn && SKFOLD.mode === 'PLATE') || want || SKFD.k > 0)) { for (const m of all()) if (m) m.visible = false; return; } if (!SKFD.plate) skfBuild();   /* (1959) folded + off = NOTHING drawn (the heroes' sprint test: a wheel-like ring at her heels on foot); PLATE = the 1657 boots look */
  if (SKF.model !== model) { SKF.model = model; const f = re => { let b = null; model.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
    SKF.bones = [[f(/LeftFoot$/), f(/LeftToeBase$/)], [f(/RightFoot$/), f(/RightToeBase$/)]]; SKF.seat = SKF.bones.every(([a, t]) => a && t) ? skfSeat() : null; }
  if (!SKF.seat) { for (const m of all()) m.visible = false; return; }
  { const S = player.sk, down = NOZ.mode === 'SWIVEL' && S && !S.gnd && (BOOST2.up || S.hov), t = down ? Math.PI / 2 : 0; NOZ.v += (NOZ.w * NOZ.w * (t - NOZ.a) - 2 * NOZ.z * NOZ.w * NOZ.v) * Math.min(dt, .05); NOZ.a += NOZ.v * Math.min(dt, .05); }
  root.updateMatrixWorld(true); const k = SKFD.k, u = k, sw = skfS(skfE(.1, .8, u)), flat = 1 - skfS(skfE(.35, .95, u)), drop = .004 * skfS(skfE(0, .15, u));
  if (want && k === 1 && !SKFD.land) { SKFD.land = 1; try { sfxSet('imp_knock', .4, 1.15, 1.3); } catch (e) {} SKF.touch = true; }
  SKFD.spin += (player.sk ? player.vel.length() : 0) * dt / .031 * (player.sk && player.sk.stance < 0 ? -1 : 1);
  SKF.heel = SKF.heel || [new THREE.Vector3(), new THREE.Vector3()]; const W = [];
  SKF.bones.forEach(([a], i) => { const M = SKF.M.multiplyMatrices(a.matrixWorld, SKF.seat[i]).multiply(SKFD.M2.makeScale(BLADES.skScale, BLADES.skScale, BLADES.skScale));   /* (the unit at her boots' scale: sheet B's wheels ~1/3 of the boot's height) */
    SKFD.M2.makeTranslation(0, -drop, 0); SKFD.plate.setMatrixAt(i, SKFD.M3.multiplyMatrices(M, SKFD.M2));
    /* (1720, Colin: the UP jets show no flame -- "an adjustable JET NOZZLE on the back heel ... the moment she's airborne with the UP jets it ARTICULATES ~90 deg to point
       straight DOWN") the heel nozzle + ring hinge at the pod's front (z -.14) about the skate's X by NOZ.a (0 = back, 90 = down; a sprung swing, NOZ.w / NOZ.z: ~.15 s, a little
       overshoot); the flame's point + direction ride it (SKF.nozD = the THRUST, against the mouth) */
    const Yw = NOZ.Y.set(M.elements[4], M.elements[5], M.elements[6]).normalize(), Zw = NOZ.Z.set(M.elements[8], M.elements[9], M.elements[10]).normalize(), aDown = Math.max(0, Math.min(2.6, Math.atan2(Yw.y, Zw.y)));   /* the swing that points the mouth at WORLD down from this foot's pitch */
    const Hn = SKFD.M3.multiplyMatrices(M, SKFD.M2.makeTranslation(0, -.012, -.14)).multiply(NOZ.R.makeRotationX(-NOZ.a / (Math.PI / 2) * aDown)), Hm = NOZ.H.copy(Hn);
    SKFD.noz.setMatrixAt(i, SKFD.M3.multiplyMatrices(Hm, SKFD.M2.makeTranslation(0, 0, -.023))); SKFD.ring.setMatrixAt(i, SKFD.M3.multiplyMatrices(Hm, SKFD.M2.makeTranslation(0, 0, -.048)));
    SKF.heel[i].set(0, 0, -.06).applyMatrix4(Hm);   /* the nozzle's mouth: the boost flames */
    (SKF.nozD = SKF.nozD || [new THREE.Vector3(), new THREE.Vector3()])[i].set(0, 0, 1).transformDirection(Hm);
    [1, -1].forEach((sg, t) => { const ang = -sg * (1 - sw) * Math.PI / 2, hid = k < .02;   /* front truck (+Z) swings out toward the toe, rear toward the heel; folded flat into the plate */
      const T = SKFD.M3.multiplyMatrices(M, SKFD.M2.makeTranslation(0, -.03 - drop, sg * .06)).multiply(SKFD.M2.makeRotationX(ang)); SKFD.truck.setMatrixAt(i * 2 + t, hid ? SKFD.M2.makeScale(0, 0, 0) : T);
      [-1, 1].forEach((wz, w) => { const Tw = T.clone().multiply(SKFD.M2.makeTranslation(0, -.052, wz * .03)).multiply(SKFD.M2.makeRotationY(flat * Math.PI / 2)).multiply(SKFD.M2.makeRotationX(SKFD.spin));
        const n = i * 4 + t * 2 + w; SKFD.hub.setMatrixAt(n, hid ? SKFD.M2.makeScale(0, 0, 0) : Tw); SKFD.rim.setMatrixAt(n, hid ? SKFD.M2.makeScale(0, 0, 0) : Tw); if (SKF.touch) W.push(new THREE.Vector3().setFromMatrixPosition(Tw)); }); }); });
  if (SKF.touch) { SKF.touch = false; try { for (const p of W) { puff(p.clone(), new THREE.Vector3(rand(-.6, .6), rand(.2, .8), rand(-.6, .6)), rand(.08, .14), .1, .3, 0xe8e0f0, 0x6a6078, false, .6, 2); if (Math.random() < .6) spark(p.clone(), new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.15, .25), rand(.04, .07), 8, [.8, 2.2, 2.6], { drag: 2 }); } } catch (e) {} }
  for (const m of all()) { m.instanceMatrix.needsUpdate = true; m.visible = true; } try { skLiftLearn(dt); } catch (e) {} skJetEmit(dt); }
// (Colin on 1602: "she's all contorted") RETARGET CHECK (debug): the source rig posed by his raw clip vs this hero posed by her retargeted copy, at the same time:
// each limb segment's direction in model space (facing-free: both face +Z), the angle between them per segment. A correct retarget agrees to a few degrees
function skcCheck(name, u = .3) { return skcSrc().then(D => { const rec = RECS[charId]; if (!D || !rec || !rec.act['sk_' + name]) return null;
  const src = D.clips.find(c => c.name === 'sk_' + name), dst = rec.act['sk_' + name].lo.getClip(), up = rec.act['sk_' + name].up.getClip(), t = src.duration * u;
  const SEG = [['LeftUpLeg', 'LeftLeg'], ['LeftLeg', 'LeftFoot'], ['RightUpLeg', 'RightLeg'], ['RightLeg', 'RightFoot'], ['Hips', 'Neck'], ['Spine2', 'Head'], ['LeftArm', 'LeftForeArm'], ['LeftForeArm', 'LeftHand'], ['RightArm', 'RightForeArm'], ['RightForeArm', 'RightHand']];
  const pose = (scene, clips) => { const mx = new THREE.AnimationMixer(scene); for (const c of clips) { const a = mx.clipAction(c); a.play(); } mx.setTime(t); scene.updateMatrixWorld(true);
    const qi = scene.getWorldQuaternion(new THREE.Quaternion()).invert(), o = scene.getWorldPosition(new THREE.Vector3()), find = n => { let b = null; scene.traverse(x => { if (!b && x.isBone && x.name.endsWith(n)) b = x; }); return b; };
    const out = SEG.map(([a, b]) => { const A = find(a), Bn = find(b); if (!A || !Bn) return null; return Bn.getWorldPosition(new THREE.Vector3()).sub(A.getWorldPosition(new THREE.Vector3())).applyQuaternion(qi).normalize(); });
    mx.stopAllAction(); mx.uncacheRoot(scene); return out; };
  const keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]);
  for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); } skcAlign(D.rig, rec.scene); const S = pose(D.rig, [src]); skcAlign(D.rig, null); for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); } const T = pose(rec.scene, [dst, up]);
  rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); rec.scene.updateMatrixWorld(true);
  return ['align ' + JSON.stringify(SKC.align || {})].concat(SEG.map((s, i) => s.join('>').replace(/(Left|Right)/g, m => m[0]) + ' ' + (S[i] && T[i] ? (Math.acos(Math.max(-1, Math.min(1, S[i].dot(T[i])))) * 180 / Math.PI).toFixed(0) : '-'))); }); }
/* (1628 debug) per-bone: the angle between the source's and her MODEL-space rotation-from-rest at clip time u (0 = a faithful retarget for a non-limb bone) */
function skcBones(name, u = .5) { return skcSrc().then(D => { const rec = RECS[charId]; if (!D || !rec || !rec.act['sk_' + name]) return null;
  const src = D.clips.find(c => c.name === 'sk_' + name), dst = rec.act['sk_' + name].lo.getClip(), up = rec.act['sk_' + name].up.getClip(), t = src.duration * u;
  const BN = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftUpLeg'];
  const W = sc => { const qi = sc.getWorldQuaternion(new THREE.Quaternion()).invert(), m = {}; for (const n of BN) { let b = null; sc.traverse(x => { if (!b && x.isBone && x.name.endsWith(n) && !x.name.endsWith('_End')) b = x; }); if (b) m[n] = qi.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())); } return m; };
  const at = (scene, clips) => { const mx = new THREE.AnimationMixer(scene); for (const c of clips) mx.clipAction(c).play(); mx.setTime(t); scene.updateMatrixWorld(true); const w = W(scene); mx.stopAllAction(); mx.uncacheRoot(scene); return w; };
  const rest = () => { for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); } };
  const keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]);
  rest(); skcAlign(D.rig, rec.scene); const sR = W(D.rig); const sP = at(D.rig, [src]); skcAlign(D.rig, null); rest(); rec.scene.updateMatrixWorld(true); const tR = W(rec.scene); const tP = at(rec.scene, [dst, up]);
  rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); rec.scene.updateMatrixWorld(true);
  const out = {}; for (const n of BN) { if (!sP[n] || !tP[n]) { out[n] = 'missing ' + (!sP[n] ? 'src' : 'tgt'); continue; } const ds = sP[n].clone().multiply(sR[n].clone().invert()), dt = tP[n].clone().multiply(tR[n].clone().invert()); out[n] = +(2 * Math.acos(Math.min(1, Math.abs(ds.dot(dt)))) * 180 / Math.PI).toFixed(1); }
  return out; }); }
function skcRestMap() { return skcSrc().then(D => { const rec = RECS[charId], M = rec.skcCache && rec.skcCache.map; if (!M) return null; const out = {};
  const sb = {}; D.rig.traverse(o => { if (o.isBone || o.name === 'root') sb[o.name] = o; }); const tb = {}; for (const [b, q] of rec.restLocal) tb[b.name] = q;
  for (const [n, m] of M) { if (!/(Hips|Spine\d?|Neck|Head)$/.test(n)) continue; const s0 = sb[n]; if (!s0 || !tb[n]) { out[n] = 'no rest'; continue; } const q = (D.rest[n] || s0.quaternion).clone().premultiply(m.A).multiply(m.B); out[n] = +(2 * Math.acos(Math.min(1, Math.abs(q.dot(tb[n])))) * 180 / Math.PI).toFixed(1) + (s0.parent ? ' srcParent ' + s0.parent.name : ''); }
  { const rest = () => { for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); } }; const keep = rec.restLocal.map(([b]) => b.quaternion.clone()); rest();
    const sv = {}; D.rig.traverse(o => { if (o.isBone) { sv[o.name] = o.quaternion.clone(); if (D.rest[o.name]) o.quaternion.copy(D.rest[o.name]); } }); skcAlign(D.rig, rec.scene);
    const W = sc => { sc.updateMatrixWorld(true); const qi = sc.getWorldQuaternion(new THREE.Quaternion()).invert(), m = {}; sc.traverse(o => { if (o.isBone && /(Spine1|Spine2)$/.test(o.name)) m[o.name] = qi.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion())); }); return m; };
    const Sw = W(D.rig), Tw = W(rec.scene); const ang = (a, b) => +(2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 180 / Math.PI).toFixed(1);
    const n1 = 'mixamorig_Spine1', n2 = 'mixamorig_Spine2'; const A = Tw[n1].clone().invert().multiply(Sw[n1]), B = Sw[n2].clone().invert().multiply(Tw[n2]); const q = D.rest[n2].clone().premultiply(A).multiply(B);
    out.recomputed = { spine2: ang(q, rec.restLocal.find(([b]) => b.name === n2)[1]), mapA: ang(A, M.get(n2).A), mapB: ang(B, M.get(n2).B), srcLocalChain: ang(Sw[n1].clone().invert().multiply(Sw[n2]), D.rest[n2]), tgtLocalChain: ang(Tw[n1].clone().invert().multiply(Tw[n2]), rec.restLocal.find(([b]) => b.name === n2)[1]) };
    skcAlign(D.rig, null); D.rig.traverse(o => { if (sv[o.name]) o.quaternion.copy(sv[o.name]); }); rec.restLocal.forEach(([b], i) => b.quaternion.copy(keep[i])); rec.scene.updateMatrixWorld(true); }
  out.tracks = D.clips[0].tracks.filter(t => /Spine|Neck|Head/.test(t.name)).map(t => t.name + ':' + t.times.length); return out; }); }
setTimeout(() => { if (window.JAX && window.JAX.blades) { window.JAX.blades.check = skcCheck; window.JAX.blades.bones = skcBones; window.JAX.blades.restMap = skcRestMap; } }, 50);

/* (Colin, 1657) THE SKATES BUTTON: a tile at the end of the bottom CORE BAR (its own style: 05s HUDL), shown in the arena: tap = the skates fold out of her soles
   / fold back in (SKFD, .35 s); off = the on-foot game (charge launch, shield ...), on = blades. Saved (santa.arenablades) */
if (typeof HUDL !== 'undefined' && !HUDL.ids.includes('skbtn')) HUDL.ids.push('skbtn');
const SKBTN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h4l1 6h5a3 3 0 0 1 3 3v2H5V4z"/><path d="M4 16h17"/><circle cx="6.5" cy="19" r="1.7"/><circle cx="11" cy="19" r="1.7"/><circle cx="15.5" cy="19" r="1.7"/><circle cx="20" cy="19" r="1.3"/></svg>';
setTimeout(() => { if (document.getElementById('skbtn')) return; const b = document.createElement('button'); b.id = 'skbtn'; b.title = 'SKATES'; b.innerHTML = SKBTN_SVG;
  const st = document.createElement('style'); st.textContent = '#skbtn { position: fixed; z-index: 30; width: 46px; height: 46px; border-radius: 23px; border: 1px solid rgba(255,255,255,.34); background: rgba(10,14,10,.3); color: rgba(255,214,244,.92); display: flex; align-items: center; justify-content: center; padding: 0; touch-action: none; pointer-events: auto }'
    + ' #skbtn svg { width: 24px; height: 24px } #skbtn.on { border-color: #36eeff !important; color: #bff8ff !important; } body.selecting #skbtn, body.film #skbtn { display: none !important; }'; document.head.appendChild(st);
  const arena = () => typeof ARN !== 'undefined' && ARN && ARN.on; const lit = () => b.classList.toggle('on', arena() ? !!BLADES.want : !!CSK.on); lit();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (SKFD.k > 0 && SKFD.k < 1) return; if (!arena()) { CSK.on = !CSK.on; if (CSK.on) { try { const rc = RECS[charId]; if (rc) skcAttach(rc); } catch (er) {} } /* the skate clips, on demand outside the arena */ try { sfxSet('ping', .3, 1.4, 1.6); } catch (er) {} lit(); return; } /* (1744) the main game: the city skates */ BLADES.want = !BLADES.want; if (!BLADES.want && player.sk) bladeOff(player); try { localStorage.setItem('santa.arenablades', BLADES.want ? '1' : '0'); } catch (er) {} lit(); });
  ['pointerup', 'touchstart', 'touchend', 'click'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation()));
  if (!(typeof HUDL !== 'undefined' && HUDL.core)) Object.assign(b.style, { right: '14px', bottom: 'calc(env(safe-area-inset-bottom) + 34%)' });
  document.body.appendChild(b); setInterval(() => { b.style.display = selecting || !(arena() || CSK.inGame) ? 'none' : 'flex'; lit(); }, 400); }, 0);
/* (1683, Colin: "the AIR CROUCH ... knees bent up toward the chest, heels pointing straight BACK, almost sitting on her heels, head UP, arms down / lightly
   holding her shins") PROCEDURAL, on top of the in_air clip, from world-space turns about her own right axis (thighs up, shins folded back, a small lean
   with the neck back up, arms forward + bent toward the shins); in over SKCR.in s, out over SKCR.out (the near-landing gate drops it first). 10 calls it
   before ridePin / skateFeet, so the skates ride the folded feet. */
var SKCR = { k: 0, in: .15, out: .12, thigh: [.92, .12], shin: [-.8, -.6], toe: [.95, -.3], lean: 14, neck: 22, arm: [.45, -.85, .22], fore: [.55, -.83], bones: null, root: null, dbg: {} };
const _zkA = new THREE.Vector3(), _zkB = new THREE.Vector3(), _zkU = new THREE.Vector3(), _zkF = new THREE.Vector3(), _zkR = new THREE.Vector3(), _zkT = new THREE.Vector3(), _zkQ = new THREE.Quaternion(), _zkW = new THREE.Quaternion(), _zkP = new THREE.Quaternion(), _zkI = new THREE.Quaternion();
function skCrBones() { if (SKCR.root === model && SKCR.bones) return SKCR.bones; const b = {}; model.traverse(o => { if (!o.isBone) return; const m = /(Hips|Spine2|Neck|(Left|Right)(UpLeg|Leg|Foot|ToeBase|Arm|ForeArm|Hand))$/.exec(o.name); if (m && !b[m[1]]) b[m[1]] = o; });
  SKCR.root = model; return SKCR.bones = b.LeftUpLeg && b.RightUpLeg && b.LeftLeg && b.RightLeg && b.LeftFoot && b.RightFoot && b.Hips && b.Spine2 ? b : null; }
function skCrWorld(bone, q) { bone.getWorldQuaternion(_zkW); bone.parent.getWorldQuaternion(_zkP); bone.quaternion.copy(_zkP.invert().multiply(q.multiply(_zkW))); bone.updateMatrixWorld(true); }
function skCrTurn(bone, axis, deg) { if (!bone || !deg) return; bone.updateMatrixWorld(true); _zkQ.setFromAxisAngle(axis, deg * Math.PI / 180); skCrWorld(bone, _zkQ); }
/* aim a bone (its line to the child) along a direction in her body frame (f along F, u along U, r along R), by k */
function skCrAim(bone, child, f, u, r, k) { if (!bone || !child) return; bone.updateMatrixWorld(true); bone.getWorldPosition(_zkA); child.getWorldPosition(_zkB); _zkB.sub(_zkA); if (_zkB.lengthSq() < 1e-8) return; _zkB.normalize();
  _zkT.copy(_zkF).multiplyScalar(f).addScaledVector(_zkU, u).addScaledVector(_zkR, r).normalize(); _zkQ.setFromUnitVectors(_zkB, _zkT); _zkQ.slerp(_zkI.identity(), 1 - k); skCrWorld(bone, _zkQ); }
function skCrouch(dt) { const P = player, S = P.sk, want = !!(S && S.on !== false && !S.gnd && S.crouch && model && !selecting);
  SKCR.k = want ? Math.min(1, SKCR.k + dt / SKCR.in) : Math.max(0, SKCR.k - dt / SKCR.out); const k = SKCR.k * SKCR.k * (3 - 2 * SKCR.k); if (k < .005 || !model || !S) return;
  const b = skCrBones(); if (!b) return; model.updateMatrixWorld(true);
  /* her body frame, from the pelvis: R (her right), U (hips -> chest), F = U x R (her front) */
  b.RightUpLeg.getWorldPosition(_zkA); b.LeftUpLeg.getWorldPosition(_zkB); _zkR.copy(_zkA).sub(_zkB).normalize(); b.Hips.getWorldPosition(_zkA); b.Spine2.getWorldPosition(_zkU); _zkU.sub(_zkA); _zkU.addScaledVector(_zkR, -_zkU.dot(_zkR)).normalize(); _zkF.crossVectors(_zkU, _zkR).normalize();
  const C = SKCR; skCrTurn(b.Spine2, _zkR, -C.lean * k); if (b.Neck) skCrTurn(b.Neck, _zkR, C.neck * k);   /* (a turn about -R leans her forward; the neck back up, head forward) */
  for (const s of ['Left', 'Right']) { const sd = s === 'Right' ? 1 : -1; skCrAim(b[s + 'UpLeg'], b[s + 'Leg'], C.thigh[0], C.thigh[1], .06 * sd, k); skCrAim(b[s + 'Leg'], b[s + 'Foot'], C.shin[0], C.shin[1], .04 * sd, k); if (b[s + 'ToeBase']) skCrAim(b[s + 'Foot'], b[s + 'ToeBase'], C.toe[0], C.toe[1], 0, k); }
  if (!P.aimNow && !P.holdUp) for (const s of ['Left', 'Right']) { const sd = s === 'Right' ? 1 : -1; skCrAim(b[s + 'Arm'], b[s + 'ForeArm'], C.arm[0], C.arm[1], C.arm[2] * sd, k); skCrAim(b[s + 'ForeArm'], b[s + 'Hand'], C.fore[0], C.fore[1], 0, k); }
  SKCR.dbg.k = +k.toFixed(2); }
setTimeout(() => { if (window.JAX && window.JAX.blades) window.JAX.blades.SKCR = SKCR; }, 60);
/* (1687, Colin: "while braking she shifts her weight onto her LEFT foot (that knee bends, torso leans slightly back), and drags her RIGHT skate behind, turned sideways
   (a T-stop)") PROCEDURAL like the crouch, blended in with the brake (in .12 s, out .15 s), only on the ground; BLADES.tstopFx = the dragging skate's world point
   + strength each frame (the skid spark / sound hook). Perf BLADES BRAKE POSE: T-STOP / OFF */
var SKTS = { mode: (() => { try { return localStorage.getItem('santa.skbrake') || 'ALWAYS'; } catch (e) { return 'ALWAYS'; } })(), fastV: 4, minHold: .22, holdT: 0, k: 0, in: .12, out: .15, lean: 8, lThigh: [.32, -.94, -.12], lShin: [-.28, -.96, -.05], rThigh: [-.4, -.9, .22], rShin: [-.45, -.88, .2], rToe: [-.05, -.25, 1], dbg: {} };
function skTstop(dt) { const P = player, S = P.sk, B = BLADES, sp = S ? Math.hypot(S.v.x, S.v.z) : 0, brk = !!(B.tstop && S && S.gnd && S.braked && sp > (SKTS.mode === 'FAST' ? SKTS.fastV : .5) && model && !selecting);
  /* (Colin, Dec 12: he LOVES the T-stop -- 'make it play ANY time she brakes') it always gated at .5 m/s, but under ~4 m/s the skate idle's stand pass (skStand: braking
     with the stick back reads 'calm') ran after it and rebuilt her legs. Now skStand yields while it is on (SKTS.k), and once on it holds SKTS.minHold s (a tap never flickers).
     Perf SKATE BRAKE: ALWAYS (default) / FAST ONLY (above SKTS.fastV, the old look) */
  if (brk) SKTS.holdT = SKTS.minHold; else SKTS.holdT = Math.max(0, (SKTS.holdT || 0) - dt); const want = brk || (SKTS.holdT > 0 && S && S.gnd && sp > .3);
  SKTS.k = want ? Math.min(1, SKTS.k + dt / SKTS.in) : Math.max(0, SKTS.k - dt / SKTS.out); const k = SKTS.k * SKTS.k * (3 - 2 * SKTS.k); B.tstopFx = null; if (k < .005 || !model || !S) return;
  const b = skCrBones(); if (!b) return; model.updateMatrixWorld(true);
  b.RightUpLeg.getWorldPosition(_zkA); b.LeftUpLeg.getWorldPosition(_zkB); _zkR.copy(_zkA).sub(_zkB).normalize(); b.Hips.getWorldPosition(_zkA); b.Spine2.getWorldPosition(_zkU); _zkU.sub(_zkA); _zkU.addScaledVector(_zkR, -_zkU.dot(_zkR)).normalize(); _zkF.crossVectors(_zkU, _zkR).normalize();
  const C = SKTS; skCrTurn(b.Spine2, _zkR, C.lean * k);   /* (+ about R: back) */
  skCrAim(b.LeftUpLeg, b.LeftLeg, C.lThigh[0], C.lThigh[1], C.lThigh[2], k); skCrAim(b.LeftLeg, b.LeftFoot, C.lShin[0], C.lShin[1], C.lShin[2], k);
  skCrAim(b.RightUpLeg, b.RightLeg, C.rThigh[0], C.rThigh[1], C.rThigh[2], k); skCrAim(b.RightLeg, b.RightFoot, C.rShin[0], C.rShin[1], C.rShin[2], k); if (b.RightToeBase) skCrAim(b.RightFoot, b.RightToeBase, C.rToe[0], C.rToe[1], C.rToe[2], k);
  /* (1757) the PLANTED (left) skate on the floor: the pose's leg aims lifted it 4-6 cm (measured) -- the hips come down until its ankle is at her standing ankle height (skStand's, cached) */
  if (typeof SKCH !== 'undefined' && SKCH.ankY[charId] != null) { model.updateMatrixWorld(true); const ay = model.worldToLocal(b.LeftFoot.getWorldPosition(_zkT)).y, dy = (ay - SKCH.ankY[charId]) * model.scale.y; if (dy > 0) { b.Hips.getWorldPosition(_zkA); _zkA.y -= dy * k; b.Hips.parent.worldToLocal(_zkA); b.Hips.position.copy(_zkA); b.Hips.updateMatrixWorld(true); model.updateMatrixWorld(true); } SKTS.dbg.drop = +(dy * 100).toFixed(1); }
  b.RightFoot.getWorldPosition(_zkT); B.tstopFx = { x: _zkT.x, y: _zkT.y, z: _zkT.z, k: +(k * Math.min(1, sp / 6)).toFixed(2) }; SKTS.dbg.k = +k.toFixed(2); }
setTimeout(() => { if (window.JAX && window.JAX.blades) window.JAX.blades.SKTS = SKTS; }, 60);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES BRAKE POSE: ' + (BLADES.tstop ? 'T-STOP (weight on the left, right skate dragged sideways)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.tstop = !BLADES.tstop; try { localStorage.setItem('santa.sktstop', BLADES.tstop ? 'T-STOP' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
/* (1694, Colin on the skate idle frames: "if this is an idle, why are her arms forward ... the gun is upside down ... her weight is shifted as though she's sitting or
   leaning against a wall, even though she's just standing") THE PLAIN STAND: the last word on her body at rest on skates (08 P.skIdle), whatever clip is under it.
   Trunk vertical (hips -> chest, chest -> neck, neck -> head on her up), the shoulders square to the hips (no twist), legs straight under her hips, feet flat,
   arms hanging at her sides, and the pistol's barrel forward-down (not down the forearm, grip up). In .2 s / out .12 s. Perf BLADES IDLE STAND: PLAIN / OFF */
/* (1696, his spec via the orchestrator: "hips down = the rollerblade idle" -- 1695's legs were STRAIGHT, knee 2.9 deg, which read as standing, not skating)
   SKST.legs 'SKATER' (default): a symmetric skater stance -- both knees bent SKST.knee deg (the thigh forward + the shin back by half each, so the ankle stays
   under the hip), the pelvis leaned SKST.lean deg forward (the chest + head still vertical over it), hips level + square (1695's trunk pass), feet flat +
   parallel, staggered SKST.stag (left a little ahead). No hip shift. 'STRAIGHT' = 1695. Perf BLADES STAND LEGS: SKATER / STRAIGHT (santa.skstlegs). */
var SKST = { on: (() => { try { return localStorage.getItem('santa.skstand') !== 'OFF'; } catch (e) { return true; } })(), k: 0, in: .2, out: .12, gun: [.8, -.6], dbg: {},
  legs: (() => { try { return localStorage.getItem('santa.skstlegs') || 'SKATER'; } catch (e) { return 'SKATER'; } })(), knee: 17, lean: 6, stag: .035, flat: (() => { try { return localStorage.getItem('santa.skflat') !== 'OFF'; } catch (e) { return true; } })(), width: 42, turn: 9, elbow: 15, shOut: 32 }; /* (1708, Colin on 1707: 'her arms ridiculously close to her body ... tilt out ~20') shOut 12 -> 32 (a new key: santa.skst.shOut2) */ for (const k of ['width', 'turn', 'elbow', 'shOut']) { try { const v = localStorage.getItem('santa.skst.' + (k === 'shOut' ? 'shOut2' : k)); if (v !== null && isFinite(+v)) SKST[k] = +v; } catch (e) {} } /* (1699, Colin on 1698: 'way better' -- the legs too close, the arms too straight) width: cm between the skates (at the ankles; 1698 measured 22), turn: each toe out (deg), elbow: the bend (deg), shOut: the upper arm off vertical, out (deg) */
const _zsA = new THREE.Vector3(), _zsL = new THREE.Vector3(), _zsB = new THREE.Vector3(), _zsQ = new THREE.Quaternion(), _zsUp = new THREE.Vector3(0, 1, 0);
function skStAlign(bone, child, dir, k) { if (!bone || !child) return; bone.updateMatrixWorld(true); bone.getWorldPosition(_zsA); child.getWorldPosition(_zsB); _zsB.sub(_zsA); if (_zsB.lengthSq() < 1e-8) return; _zsB.normalize();
  _zsQ.setFromUnitVectors(_zsB, dir); _zsQ.slerp(_zkI.identity(), 1 - k); skCrWorld(bone, _zsQ); }
/* (Colin on 1713: 'standing still she looks like she's up on her heels') SKATES FLAT: the toe aim (foot -> toe 13 deg down) is the BONE's line, not the skate's --
   the skate rides SKF.seat (its frame on the foot, measured at rest: right / up / forward), so each foot is turned last until its seat's forward is LEVEL and its
   up is her ground's up (the toes-out yaw kept): the wheel line flat, front + back wheels down. Knees 14 -> 17 (shins ~8.5 deg forward). Perf BLADES SKATES FLAT. */
function skStFlat(foot, i, U, k) { if (!foot || SKF.model !== model || !SKF.seat || !SKF.seat[i]) return; foot.updateMatrixWorld(true); const M = _zsM.multiplyMatrices(foot.matrixWorld, SKF.seat[i]);
  const F = _zsF.setFromMatrixColumn(M, 2).normalize(), Fh = _zsH.copy(F).addScaledVector(U, -F.dot(U)); if (Fh.lengthSq() < 1e-6) return; Fh.normalize(); const Rr = _zsR.crossVectors(U, Fh).normalize();
  const Qs = _zsQ1.setFromRotationMatrix(_zsM2.extractRotation(M)), Qt = _zsQ2.setFromRotationMatrix(_zsM2.makeBasis(Rr, U, Fh)), d = Qt.multiply(Qs.invert()); d.slerp(_zkI.identity(), 1 - k); skCrWorld(foot, d); }
const _zsM = new THREE.Matrix4(), _zsM2 = new THREE.Matrix4(), _zsF = new THREE.Vector3(), _zsH = new THREE.Vector3(), _zsR = new THREE.Vector3(), _zsQ1 = new THREE.Quaternion(), _zsQ2 = new THREE.Quaternion();
function skStand(dt) { const P = player, S = P.sk, want = !!(SKST.on && S && S.gnd && P.skIdle && model && !selecting && !(SKTS.k > .01) && !(typeof skCharging === 'function' && skCharging()));   /* (1757) the T-stop / the charge tuck / the big-land crouch own her legs */
  SKST.k = want ? Math.min(1, SKST.k + dt / SKST.in) : Math.max(0, SKST.k - dt / SKST.out); const k = SKST.k * SKST.k * (3 - 2 * SKST.k); if (k < .005 || !model || !S) return;
  const b = skCrBones(); if (!b) return; model.updateMatrixWorld(true);
  const U = _zkU.copy(_zsUp); if (typeof RIDE !== 'undefined' && RIDE.tq) U.applyQuaternion(RIDE.tq);   /* her ground's up */
  if (SKST.root !== model) { SKST.root = model; SKST.head = null; model.traverse(o => { if (!SKST.head && o.isBone && /Head$/.test(o.name)) SKST.head = o; }); } const head = SKST.head, toes = { Left: b.LeftToeBase, Right: b.RightToeBase };
  /* 1. the trunk on her up: the pelvis (hips -> chest; SKATER: leaned SKST.lean forward), then the chest, then the neck */
  const sk8 = SKST.legs === 'SKATER'; if (sk8) { /* (1699) hips SQUARE to her facing: the skate idle's own hip yaw (-14 deg, measured) turned out about her up */ b.RightUpLeg.getWorldPosition(_zkA); b.LeftUpLeg.getWorldPosition(_zkB); _zkR.copy(_zkA).sub(_zkB); _zkR.addScaledVector(U, -_zkR.dot(U)).normalize();
    _zsA.set(-1, 0, 0).applyQuaternion(model.getWorldQuaternion(_zsQ)); /* her right: -X (she faces +Z) */ _zsA.addScaledVector(U, -_zsA.dot(U)); if (_zsA.lengthSq() > 1e-6) { _zsA.normalize(); const yw = Math.atan2(_zkT.crossVectors(_zkR, _zsA).dot(U), _zkR.dot(_zsA)); skCrTurn(b.Hips, U, yw * 57.2958 * k); } }
  if (sk8) { b.RightUpLeg.getWorldPosition(_zkA); b.LeftUpLeg.getWorldPosition(_zkB); _zkR.copy(_zkA).sub(_zkB); _zkR.addScaledVector(U, -_zkR.dot(U)).normalize(); _zkF.crossVectors(U, _zkR).normalize(); }
  const lean = sk8 ? SKST.lean * Math.PI / 180 : 0; skStAlign(b.Hips, b.Spine2, lean ? _zsL.copy(U).multiplyScalar(Math.cos(lean)).addScaledVector(_zkF, Math.sin(lean)) : U, k); skStAlign(b.Spine2, b.Neck, U, k); if (head) skStAlign(b.Neck, head, U, k);
  /* her frame from the (now upright) pelvis: R across the hips, F = U x R */
  b.RightUpLeg.getWorldPosition(_zkA); b.LeftUpLeg.getWorldPosition(_zkB); _zkR.copy(_zkA).sub(_zkB); _zkR.addScaledVector(U, -_zkR.dot(U)).normalize(); _zkF.crossVectors(U, _zkR).normalize();
  /* 2. no twist: the shoulder line turned onto the hips' (about her up, at the chest) */
  if (b.RightArm && b.LeftArm) { b.RightArm.getWorldPosition(_zkA); b.LeftArm.getWorldPosition(_zkB); _zkA.sub(_zkB); _zkA.addScaledVector(U, -_zkA.dot(U)); if (_zkA.lengthSq() > 1e-6) { _zkA.normalize(); const tw = Math.atan2(_zkT.crossVectors(_zkA, _zkR).dot(U), _zkA.dot(_zkR)); skCrTurn(b.Spine2, U, tw * 57.2958 * k); } }
  /* 3. legs straight under her hips, feet flat (toes on her front) */
  const kt = sk8 ? Math.tan(SKST.knee * Math.PI / 360) : .02;
  /* SKATER width: each ankle W/2 out from her centre -- the hip joints are hipHalf out, so each leg leans out by (W/2 - hipHalf) over its height */
  let wr = 0; if (sk8) { b.RightUpLeg.getWorldPosition(_zkA); b.LeftUpLeg.getWorldPosition(_zkB); const hh = Math.abs(_zsL.copy(_zkA).sub(_zkB).dot(_zkR)) / 2, lt = _zkA.distanceTo(b.RightLeg.getWorldPosition(_zsA)) + _zsA.distanceTo(b.RightFoot.getWorldPosition(_zkT)); wr = Math.max(0, SKST.width / 200 - hh) / Math.max(.3, lt * Math.cos(SKST.knee * Math.PI / 360)); }
  const tc = Math.cos(SKST.turn * Math.PI / 180), ts = Math.sin(SKST.turn * Math.PI / 180);
  for (const s of ['Left', 'Right']) { const sd = s === 'Right' ? 1 : -1, st = sk8 ? (s === 'Left' ? 1 : -1) * SKST.stag : 0; skCrAim(b[s + 'UpLeg'], b[s + 'Leg'], kt + st, -1, (sk8 ? wr : .05) * sd, k); skCrAim(b[s + 'Leg'], b[s + 'Foot'], -kt + st, -1, (sk8 ? wr : .02) * sd, k); if (toes[s]) skCrAim(b[s + 'Foot'], toes[s], sk8 ? .97 * tc : .97, -.22, sk8 ? .97 * ts * sd : .06 * sd, k); if (SKST.flat) skStFlat(b[s + 'Foot'], s === 'Left' ? 0 : 1, U, k); }
  /* 4. arms hanging at her sides, elbows soft */
  const sh = Math.tan(SKST.shOut * Math.PI / 180), el = Math.tan(SKST.elbow * Math.PI / 180); for (const s of ['Left', 'Right']) { const sd = s === 'Right' ? 1 : -1; skCrAim(b[s + 'Arm'], b[s + 'ForeArm'], .03, -1, sh * sd, k); skCrAim(b[s + 'ForeArm'], b[s + 'Hand'], .03 + el, -1, sh * sd, k); } /* (1699) the upper arm SKST.shOut off vertical, out; the forearm SKST.elbow more forward: air under the arms, a soft elbow */
  /* 5. the pistol: its barrel forward-down from the hanging hand (the forearm line had it pointing at the floor, grip up) */
  if (b.RightHand && typeof gripPis === 'function' && gripPis() && typeof gripBarrel === 'function') { b.RightHand.updateMatrixWorld(true); if (gripBarrel('Right', _zkB)) { _zkB.normalize(); _zkT.copy(_zkF).multiplyScalar(SKST.gun[0]).addScaledVector(U, SKST.gun[1]).normalize();
      _zsQ.setFromUnitVectors(_zkB, _zkT); _zsQ.slerp(_zkI.identity(), 1 - k); skCrWorld(b.RightHand, _zsQ); } }
  model.updateMatrixWorld(true); SKST.dbg.k = +k.toFixed(2); if (k > .99 && typeof SKCH !== 'undefined') SKCH.ankY[charId] = (model.worldToLocal(b.LeftFoot.getWorldPosition(_zsA)).y + model.worldToLocal(b.RightFoot.getWorldPosition(_zsA)).y) / 2; /* (05z TUCK) her standing ankle height on the skates */ }
setTimeout(() => { if (window.JAX && window.JAX.blades) { window.JAX.blades.SKST = SKST; window.JAX.blades.SKF = SKF; window.JAX.blades.SKLF = SKLF; window.JAX.blades.SKBL = SKBL; window.JAX.blades.bigLand = (k = 1) => skBigLand(player, k); window.JAX.blades.wheelLow = () => skWheelLow(); } }, 60);
/* (Colin, live 1702) COASTING PUMP: rolling on the ground with the stick released (no push, no brake, no strafe; faster than SKPM.minV) her legs scull -- both
   skates slide out and back in, symmetric: the width swings ±SKPM.amt cm (each foot half) round the coast stance at SKPM.rate Hz (+ SKPM.rateV per m/s), the hips riding up / down
   so the knees flex SKPM.flex deg more at the wide point (solved, not a fixed dip); each leg is a two-bone IK onto its own clip ankle + the offset (the foot keeps its world turn: the
   wheels stay flat), a layer over whatever clip + skStand made of her, last. In over SKPM.in s, out over SKPM.out s. Perf: COAST PUMP ON / OFF, AMOUNT, RATE. */
var SKPM = { on: (() => { try { return localStorage.getItem('santa.skpump') !== 'OFF'; } catch (e) { return true; } })(), amt: 7, rate: .8, rateV: .02, flex: 3.5, minV: 1.5, turnMax: 1.2, tr: 0, ha: null, in: .3, out: .2, k: 0, ph: 0, dbg: {} };
for (const k of ['amt', 'rate']) { try { const v = localStorage.getItem('santa.skpm.' + k); if (v !== null && isFinite(+v)) SKPM[k] = +v; } catch (e) {} }
const _zpH = new THREE.Vector3(), _zpK = new THREE.Vector3(), _zpA = new THREE.Vector3(), _zpT = new THREE.Vector3(), _zpU = new THREE.Vector3(), _zpV = new THREE.Vector3(), _zpQ = new THREE.Quaternion(), _zpF = new THREE.Quaternion();
function skPumpLeg(up, kn, ft, T) { up.getWorldPosition(_zpH); kn.getWorldPosition(_zpK); ft.getWorldPosition(_zpA); ft.getWorldQuaternion(_zpF); const fq = _zpF.clone();
  const A = _zpH.distanceTo(_zpK), B = _zpK.distanceTo(_zpA), C = Math.min(A + B - 1e-4, Math.max(Math.abs(A - B) + 1e-4, _zpH.distanceTo(T)));
  _zpU.subVectors(_zpH, _zpK).normalize(); _zpV.subVectors(_zpA, _zpK).normalize(); const cur = _zpU.angleTo(_zpV), want = Math.acos(Math.max(-1, Math.min(1, (A * A + B * B - C * C) / (2 * A * B))));
  const ax = _zpT.crossVectors(_zpU, _zpV); if (ax.lengthSq() > 1e-10) { ax.normalize(); skCrWorld(kn, new THREE.Quaternion().setFromAxisAngle(ax, want - cur)); }
  ft.getWorldPosition(_zpA); skCrWorld(up, new THREE.Quaternion().setFromUnitVectors(_zpU.subVectors(_zpA, _zpH).normalize(), _zpV.subVectors(T, _zpH).normalize()));
  ft.getWorldQuaternion(_zpQ); skCrWorld(ft, fq.multiply(_zpQ.invert())); }
function skPump(dt) { const P = player, S = P.sk, sp = S ? Math.hypot(S.v.x, S.v.z) : 0;
  /* (1704) no pump in a hard CARVE: her heading's turn rate (eased .1 s) over SKPM.turnMax rad/s fades it out the same way */
  if (S && S.H && dt > 0) { const a = Math.atan2(S.H.x, S.H.z), d = SKPM.ha == null ? 0 : Math.atan2(Math.sin(a - SKPM.ha), Math.cos(a - SKPM.ha)); SKPM.ha = a; SKPM.tr += (Math.abs(d) / dt - SKPM.tr) * (1 - Math.exp(-dt / .1)); }
  const want = !!(SKPM.on && S && S.gnd && !S.thumbGo && !S.braked && !S.strafe && sp > SKPM.minV && SKPM.tr < SKPM.turnMax && !(typeof skCharging === 'function' && skCharging()) && model && !selecting && !(P.kd || P.mel));
  SKPM.k = want ? Math.min(1, SKPM.k + dt / SKPM.in) : Math.max(0, SKPM.k - dt / SKPM.out); const k = SKPM.k * SKPM.k * (3 - 2 * SKPM.k); if (k < .005 || !model || !S) { if (k < .005) SKPM.ph = 0; return; }
  const b = skCrBones(); if (!b) return; model.updateMatrixWorld(true);
  SKPM.ph += dt * (SKPM.rate + SKPM.rateV * sp) * Math.PI * 2; const w = Math.sin(SKPM.ph), wide = (w + 1) / 2, off = w * SKPM.amt / 200 * k;   /* each foot: half the width swing */
  b.RightUpLeg.getWorldPosition(_zkA); b.LeftUpLeg.getWorldPosition(_zkB); _zkR.copy(_zkA).sub(_zkB); const U = _zkU.set(0, 1, 0); if (typeof RIDE !== 'undefined' && RIDE.tq) U.applyQuaternion(RIDE.tq); _zkR.addScaledVector(U, -_zkR.dot(U)).normalize();
  const T = { Left: b.LeftFoot.getWorldPosition(new THREE.Vector3()).addScaledVector(_zkR, -off), Right: b.RightFoot.getWorldPosition(new THREE.Vector3()).addScaledVector(_zkR, off) };
  /* the hips' height: each leg's knee at its clip bend + SKPM.flex x wide (moving the feet in also shortens the leg's line: a fixed dip bent the knees both ways) --
     the hip shift that gives each leg its chord, averaged */
  let hs = 0, n = 0; for (const s2 of ['Left', 'Right']) { const H0 = b[s2 + 'UpLeg'].getWorldPosition(new THREE.Vector3()), K0 = b[s2 + 'Leg'].getWorldPosition(new THREE.Vector3()), A0 = b[s2 + 'Foot'].getWorldPosition(new THREE.Vector3()), A = H0.distanceTo(K0), Bl = K0.distanceTo(A0);
    const kb = Math.PI - H0.clone().sub(K0).angleTo(A0.clone().sub(K0)), kt = kb + SKPM.flex * Math.PI / 180 * wide * k, C = Math.sqrt(A * A + Bl * Bl - 2 * A * Bl * Math.cos(Math.PI - kt)), E = T[s2].clone().sub(H0), eu = E.dot(U), disc = eu * eu - E.lengthSq() + C * C;
    if (disc >= 0) { hs += eu + Math.sqrt(disc); n++; } }
  const dip = n ? hs / n : 0; if (Math.abs(dip) > 1e-5) { b.Hips.getWorldPosition(_zkA); _zkA.addScaledVector(U, dip); b.Hips.parent.worldToLocal(_zkA); b.Hips.position.copy(_zkA); b.Hips.updateMatrixWorld(true); }
  for (const s of ['Left', 'Right']) skPumpLeg(b[s + 'UpLeg'], b[s + 'Leg'], b[s + 'Foot'], T[s]);
  model.updateMatrixWorld(true); SKPM.dbg = { k: +k.toFixed(2), turn: +SKPM.tr.toFixed(2), off: +(off * 100).toFixed(1), hipMm: +(dip * 1000).toFixed(1) }; }
setTimeout(() => { if (window.JAX && window.JAX.blades) window.JAX.blades.SKPM = SKPM; }, 60);
/* (Colin, live 1704: on BLADES the charge launch's pose (the right stick held down) is 'weird' -- the on-foot hard-landing KNEEL under the skate layers) BLADE
   CHARGE TUCK: while she charges on skates, one pass, last, owns her legs + hips + trunk + arms + head: a skater's tuck. Both skates stay at her REST ankles
   (widened to SKST.width, toes SKST.turn out, flat), the hips drop SKCH.drop x the charge (deepening with it, held at full), two-bone IK legs (the knee forward +
   a little out), the trunk leaned SKCH.lean forward, the head level, the arms down at her sides + a little back. The kneel's own foot IK / arm layer (07b)
   and the coast pump stay off under it. Eased in SKCH.in s; on the release it lets go in SKCH.out s (the launch springs her up). Perf BLADE CHARGE POSE. */
var SKCH = { on: (() => { try { return localStorage.getItem('santa.skchg') !== 'OLD'; } catch (e) { return true; } })(), drop: .4, lean: 28, in: .15, out: .1, w: 0, R: {}, ankY: {}, dbg: {} };
function skCharging() { const P = player; return !!(P && P.sk && P.sk.gnd && model && !selecting && ((SKCH.on && typeof RKT !== 'undefined' && RKT.c > 0) || skLanding())); }
/* (Colin, Dec 12: 'off skates a big fall plays the superhero landing; on skates she sinks THROUGH the ground') SKATE BIG LAND: the same drop (10's hard-landing test) on
   skates starts THIS pass instead of the kneel: the charge's deep tuck at once (SKBL.inT), held SKBL.hold s (+ SKBL.holdK x the drop), then risen back over SKBL.rise s --
   the charge pose in reverse; her skates stay at her standing ankles (the per-hero wheel lift with them). Perf SKATE BIG LAND: CROUCH (default) / OFF */
var SKBL = { mode: (() => { try { return localStorage.getItem('santa.skbland') || 'CROUCH'; } catch (e) { return 'CROUCH'; } })(), inT: .07, hold: .28, holdK: .3, rise: .5, depth: 1, cur: null, n: 0 };
function skLanding() { return !!(SKBL.cur && SKBL.cur.t < SKBL.cur.dur); }
function skBigLand(P, k) { if (SKBL.mode !== 'CROUCH' || !P.sk) return false; const hold = SKBL.hold + SKBL.holdK * k; SKBL.cur = { t: 0, k, hold, dur: SKBL.inT + hold + SKBL.rise }; SKBL.n++; P.hrdT = 0; P.skPiv = 0; return true; }   /* (the air's hip pivot off at the impact: easing out it held her 19 cm up over the first .8 s) */
function skLandDepth() { const L = SKBL.cur; if (!L) return 0; const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; return L.t < SKBL.inT ? sm(L.t / SKBL.inT) : L.t < SKBL.inT + L.hold ? 1 : 1 - sm((L.t - SKBL.inT - L.hold) / SKBL.rise); }
/* (1836, Colin: "every time you do a jump, any jump really, when she lands she should bend her knees so she crouches down momentarily, like she took the weight of it")
   SKATE LAND BEND: on every skate landing (the touchdown below records her speed INTO the surface, S.lbV) a procedural absorb ON TOP of whatever pose she is in --
   each skate stays exactly where the pose put it (an IK leg to that same ankle + foot turn), the hips drop along HER up (the model's: on a wall / ramp that is the
   surface normal), the seat a touch back, the trunk leaned forward (head kept), the arms dip a touch. Depth + time by the impact: SKLB.v0 m/s -> d0 m over t0 s,
   SKLB.v1 m/s and over -> d1 m over t1 s (x the perf DEPTH). Down in the first SKLB.down of it, springs back up. Pose only: never touches her speed or input (a jump
   mid-dip just leaves -- off the ground it ends). Yields to the big-land crouch (skLanding), the land roll (P.rollT) and the charge tuck. Perf SKATE LAND BEND. */
var SKLB = { on: (() => { try { return localStorage.getItem('santa.sklb') !== 'OFF'; } catch (e) { return true; } })(), depth: (() => { try { const v = parseFloat(localStorage.getItem('santa.sklbd')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })(),
  v0: 3, v1: 20, d0: .08, d1: .35, t0: .18, t1: .4, down: .3, lean: 14, arm: 12, cur: null, n: 0, dbg: {} };
const _zlA = new THREE.Vector3(), _zlU = new THREE.Vector3(), _zlF = new THREE.Vector3(), _zlR = new THREE.Vector3(), _zlQ = new THREE.Quaternion(), _zlT = { Left: new THREE.Vector3(), Right: new THREE.Vector3() }, _zlFQ = { Left: new THREE.Quaternion(), Right: new THREE.Quaternion() };
/* (1866) the procedural HIP moves (land bend, boost stride): the skate clips carry no hips POSITION track, so a pass that moves the hips must undo it next frame
   before the skate passes read her (else it stacks into the floor). SKHD: the first writer of a frame saves the clip's position, the last one marks what it left */
const SKHD = { bone: null, p0: new THREE.Vector3(), set: new THREE.Vector3(), live: false };
function skHipsSave(b) { if (!SKHD.live) { SKHD.bone = b.Hips; SKHD.p0.copy(b.Hips.position); SKHD.live = true; } }
function skHipsMark(b) { SKHD.set.copy(b.Hips.position); }
function skLandBendUndo() { if (SKHD.live && SKHD.bone && SKHD.bone.position.distanceToSquared(SKHD.set) < 1e-10) SKHD.bone.position.copy(SKHD.p0); SKHD.live = false; }   /* (10 calls it first) */   /* the clip has no hips POSITION track: last frame's drop is undone before the skate passes read her (10 calls it first; else it stacks, frame on frame, into the floor) */
function skLandBend(dt) { const P = player, S = P.sk, C = SKLB;
  if (S && S.lbV != null) { const v = S.lbV; S.lbV = null; if (C.on && C.depth > 0 && !(P.rollT > 0) && !skLanding()) { const a = Math.max(0, Math.min(1, (v - C.v0) / (C.v1 - C.v0))); C.cur = { t: 0, a, v, d: (C.d0 + (C.d1 - C.d0) * a) * C.depth, T: C.t0 + (C.t1 - C.t0) * a }; C.n++; } }
  skLandBendUndo();
  const L = C.cur; if (!L) return; L.t += dt;
  if (!S || !S.gnd || L.t >= L.T || P.rollT > 0 || skLanding() || (typeof skCharging === 'function' && skCharging()) || !model || selecting) { C.cur = null; C.dbg = {}; return; }
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, x = L.t / L.T, e = x < C.down ? sm(x / C.down) : 1 - sm((x - C.down) / (1 - C.down)); if (e < .003) return;
  const b = skCrBones(); if (!b) return; model.updateMatrixWorld(true); const drop = L.d * e, kd = drop / C.d1;
  model.getWorldQuaternion(_zlQ); _zlU.set(0, 1, 0).applyQuaternion(_zlQ); _zlF.set(0, 0, 1).applyQuaternion(_zlQ); _zlR.set(-1, 0, 0).applyQuaternion(_zlQ);
  for (const s of ['Left', 'Right']) { b[s + 'Foot'].getWorldPosition(_zlT[s]); b[s + 'Foot'].getWorldQuaternion(_zlFQ[s]); }   /* the skates as the pose has them: they stay */
  skHipsSave(b); b.Hips.getWorldPosition(_zlA); _zlA.addScaledVector(_zlU, -drop).addScaledVector(_zlF, -.15 * drop); b.Hips.parent.worldToLocal(_zlA); b.Hips.position.copy(_zlA); skHipsMark(b); b.Hips.updateMatrixWorld(true); model.updateMatrixWorld(true);
  for (const s of ['Left', 'Right']) { const sd = s === 'Right' ? 1 : -1; skchLeg(b[s + 'UpLeg'], b[s + 'Leg'], b[s + 'Foot'], _zlT[s], _zlF.clone().addScaledVector(_zlR, .3 * sd).normalize(), _zlFQ[s], 1); }
  skCrTurn(b.Spine2, _zlR, -C.lean * kd); if (b.Neck) skCrTurn(b.Neck, _zlR, C.lean * .6 * kd);   /* (about -R: forward; the neck gives most of it back, eyes up) */
  if (!P.aimNow && !P.holdUp) for (const s of ['Left', 'Right']) { skCrTurn(b[s + 'Arm'], _zlR, -C.arm * .5 * kd); skCrTurn(b[s + 'ForeArm'], _zlR, -C.arm * kd); }   /* a small forward-down balance dip */
  model.updateMatrixWorld(true); b.LeftFoot.getWorldPosition(_zlA); b.Hips.getWorldPosition(_zkA); C.dbg = { hipH: +((_zkA.clone().sub(_zlT.Left)).dot(_zlU) * 100).toFixed(1), e: +e.toFixed(2), drop: +(drop * 100).toFixed(1), footErr: +(_zlA.distanceTo(_zlT.Left) * 100).toFixed(1), v: +L.v.toFixed(1) }; }
setTimeout(() => { if (window.JAX && window.JAX.blades) window.JAX.blades.SKLB = SKLB; if (typeof perfRow !== 'function') return; const sv = () => { try { localStorage.setItem('santa.sklb', SKLB.on ? 'ON' : 'OFF'); localStorage.setItem('santa.sklbd', String(SKLB.depth)); } catch (e) {} };
  const b = document.createElement('button'), l = () => b.textContent = 'SKATE LAND BEND: ' + (SKLB.on ? 'ON (every landing: knees bend, hips dip, springs up)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKLB.on = !SKLB.on; sv(); l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('SKATE LAND BEND DEPTH (x: hop .08 m .. big drop .35 m)', () => SKLB.depth, v => { SKLB.depth = Math.round(v * 100) / 100; sv(); }, .1, 0, 2, v => 'x' + (+v).toFixed(1)); }, 0);
/* (1866, Colin: holding the right stick to boost on skates he wants her SPEED SKATING -- a real stride, arms swinging, a low racing lean -- not the 1629 BRACE)
   BOOST POSE: STRIDE (default) = the hard push stride (blade_hard_forward at SKB.boostRate) + this RACING layer on top while the forward boost burns on a surface:
   the hips down SKRC.drop m + back (each skate kept where the stride puts it: IK legs to the same ankles), the pelvis + chest pitched forward SKRC.lean deg
   (the head back up to the road), and the arms SWINGING -- each upper arm through +-SKRC.arm deg fore / aft, opposite to the other, locked to the stride clip's
   own phase (one arm forward with the opposite leg's push), forearms bent SKRC.elbow deg. Eased in .2 s / out .25 s. BRACE = the 1629 planted stance. Jets fire either way. */
var SKRC = { k: 0, in: .2, out: .25, drop: .15, back: .06, lean: 26, arm: 48, across: 14, elbow: 28, phOff: 0, dbg: {} };
const _zrA = new THREE.Vector3(), _zrU = new THREE.Vector3(), _zrF = new THREE.Vector3(), _zrR = new THREE.Vector3(), _zrQ = new THREE.Quaternion(), _zrT = { Left: new THREE.Vector3(), Right: new THREE.Vector3() }, _zrFQ = { Left: new THREE.Quaternion(), Right: new THREE.Quaternion() };
function skRace(dt) { const P = player, S = P.sk, sp = S ? Math.hypot(S.v.x, S.v.y, S.v.z) : 0, a0 = act && act.sk_blade_hard_forward, a = a0 && (a0.lo || (a0.getEffectiveWeight ? a0 : null));   /* (the skate clips are { lo, up } action pairs: the legs' one carries the stride) */
  const want = !!(S && S.gnd && BOOST2.on && !BLADES.boostPose && S.thumbGo && !S.braked && !S.strafe && sp > 2 && model && !selecting && !(P.rollT > 0) && !skLanding() && !(SKTS.k > .01) && a && a.getEffectiveWeight() > .05);
  SKRC.k = want ? Math.min(1, SKRC.k + dt / SKRC.in) : Math.max(0, SKRC.k - dt / SKRC.out); const k = SKRC.k * SKRC.k * (3 - 2 * SKRC.k); if (k < .005 || !model || !S) { SKRC.dbg = {}; return; }
  const b = skCrBones(); if (!b) return; model.updateMatrixWorld(true);
  model.getWorldQuaternion(_zrQ); _zrU.set(0, 1, 0).applyQuaternion(_zrQ); _zrF.set(0, 0, 1).applyQuaternion(_zrQ); _zrR.set(-1, 0, 0).applyQuaternion(_zrQ);
  for (const s of ['Left', 'Right']) { b[s + 'Foot'].getWorldPosition(_zrT[s]); b[s + 'Foot'].getWorldQuaternion(_zrFQ[s]); }
  skHipsSave(b); b.Hips.getWorldPosition(_zrA); _zrA.addScaledVector(_zrU, -SKRC.drop * k).addScaledVector(_zrF, -SKRC.back * k); b.Hips.parent.worldToLocal(_zrA); b.Hips.position.copy(_zrA); b.Hips.updateMatrixWorld(true); skHipsMark(b);
  skCrTurn(b.Hips, _zrR, -SKRC.lean * .45 * k); model.updateMatrixWorld(true);   /* the pelvis pitched forward (about -R) */
  for (const s of ['Left', 'Right']) { const sd = s === 'Right' ? 1 : -1; skchLeg(b[s + 'UpLeg'], b[s + 'Leg'], b[s + 'Foot'], _zrT[s], _zrF.clone().addScaledVector(_zrR, .3 * sd).normalize(), _zrFQ[s], 1); }
  skCrTurn(b.Spine2, _zrR, -SKRC.lean * .55 * k); if (b.Neck) skCrTurn(b.Neck, _zrR, SKRC.lean * .8 * k);   /* the chest on, the head back up to the road */
  const du = a.getClip().duration || 1, ph = (a.time / du + SKRC.phOff) * Math.PI * 2, sw = Math.sin(ph);
  if (!P.aimNow && !P.holdUp) for (const s of ['Left', 'Right']) { const sd = s === 'Right' ? 1 : -1, w = sw * sd;
    skCrTurn(b[s + 'Arm'], _zrR, -SKRC.arm * w * k);   /* fore (-R) / aft, the two opposite */
    skCrTurn(b[s + 'Arm'], _zrF, -sd * SKRC.across * Math.max(0, w) * k);   /* the forward arm swings in across her */
    skCrTurn(b[s + 'ForeArm'], _zrR, -SKRC.elbow * k); }
  model.updateMatrixWorld(true); b.LeftFoot.getWorldPosition(_zrA); SKRC.dbg = { k: +k.toFixed(2), ph: +((ph / (Math.PI * 2)) % 1).toFixed(2), sw: +sw.toFixed(2), footErr: +(_zrA.distanceTo(_zrT.Left) * 100).toFixed(1) }; }
setTimeout(() => { if (window.JAX && window.JAX.blades) { window.JAX.blades.SKRC = SKRC; window.JAX.blades.BOOST2 = BOOST2; } }, 60);
/* (1904, Colin) SKATE FLIP ON JUMP: HELD (default) = a left stick already held when she jumps starts the flip at once (forward = front flip, back = back flip,
   left / right = the side rolls); REPUSH = the 1683 rule (let go, push again). Perf PLAYER & MOVES. */
var SKFJ = { mode: (() => { try { return localStorage.getItem('santa.skflipjump') === 'REPUSH' ? 'REPUSH' : 'HELD'; } catch (e) { return 'HELD'; } })() };
setTimeout(() => { if (window.JAX && window.JAX.blades) window.JAX.blades.SKFJ = SKFJ; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATE FLIP ON JUMP: ' + (SKFJ.mode === 'HELD' ? 'HELD (a held stick flips at the jump)' : 'REPUSH (let go, push again)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKFJ.mode = SKFJ.mode === 'HELD' ? 'REPUSH' : 'HELD'; try { localStorage.setItem('santa.skflipjump', SKFJ.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
/* (1904, Colin: shooting in the air with the left stick held, the legs kept flipping and the body contorted) AIR SHOOT LEG SWING: while she shoots / aims in the air the
   stick never rotates her (05z AIR ROTATE); her LEGS swing like a jetpacker's, OPPOSITE the stick, in her body frame: stick right -> legs to her left, left -> right,
   up -> legs back, down -> legs forward. Both thighs hinge at the hips up to SKAS.amt deg (a damped spring: SKAS.w rad/s, SKAS.z damping), the knees bend SKAS.knee
   deg with the swing; back to neutral when the stick centres (and out when she stops shooting / lands). The torso keeps the aim (the upper body is not touched). */
var SKAS = { on: true, amt: 30, knee: 22, w: 11, z: .55, x: 0, y: 0, vx: 0, vy: 0, k: 0, dbg: {} };
const _zaR = new THREE.Vector3(), _zaF = new THREE.Vector3(), _zaQ = new THREE.Quaternion();
function skAirSwing(dt) { const P = player, S = P.sk, on = !!(SKAS.on && S && !S.gnd && S.airShoot && model && !selecting);
  const m = input.move, tx = on ? -Math.max(-1, Math.min(1, m.x)) : 0, ty = on ? -Math.max(-1, Math.min(1, m.y)) : 0, h = Math.min(dt, 1 / 30);   /* opposite the stick */
  for (const [k, kv, t] of [['x', 'vx', tx], ['y', 'vy', ty]]) { const a = -SKAS.w * SKAS.w * (SKAS[k] - t) - 2 * SKAS.z * SKAS.w * SKAS[kv]; SKAS[kv] += a * h; SKAS[k] += SKAS[kv] * h; }
  SKAS.k = on ? Math.min(1, SKAS.k + dt / .12) : Math.max(0, SKAS.k - dt / .2); if ((SKAS.k < .005 && Math.abs(SKAS.x) + Math.abs(SKAS.y) < .01) || !model || !S) { SKAS.dbg = {}; return; }
  const b = skCrBones(); if (!b) return; model.updateMatrixWorld(true);
  b.RightUpLeg.getWorldPosition(_zkA); b.LeftUpLeg.getWorldPosition(_zkB); _zaR.copy(_zkA).sub(_zkB).normalize(); b.Hips.getWorldPosition(_zkA); b.Spine2.getWorldPosition(_zkU); _zkU.sub(_zkA); _zkU.addScaledVector(_zaR, -_zkU.dot(_zaR)).normalize(); _zaF.crossVectors(_zkU, _zaR).normalize();   /* her body frame (her right, front) */
  const A = SKAS.amt, sx = SKAS.x * A, sy = SKAS.y * A, kn = Math.min(1, Math.hypot(SKAS.x, SKAS.y)) * SKAS.knee;
  for (const s of ['Left', 'Right']) { skCrTurn(b[s + 'UpLeg'], _zaF, -sx); skCrTurn(b[s + 'UpLeg'], _zaR, sy); skCrTurn(b[s + 'Leg'], _zaR, kn); }   /* about her front: + sx swings the feet to her RIGHT; about her right: + sy swings them FORWARD... signs below */
  SKAS.dbg = { x: +SKAS.x.toFixed(2), y: +SKAS.y.toFixed(2), k: +SKAS.k.toFixed(2) }; }
setTimeout(() => { if (window.JAX && window.JAX.blades) window.JAX.blades.SKAS = SKAS; }, 60);
/* (1962, Colin) FLIP LAND: FREE (as before: the near-landing ease, which may turn her back the short way) / ALWAYS FEET: every flip lands on her feet, and the
   correction only ever goes ON in the direction she is already spinning. Her spin (S.spinW: the body-frame rotation actually applied last frame -- stick flips,
   double-jump / dodge loops, all of it) is kept through a release; within FLIPLAND.win s of the predicted touchdown (the ballistic sweep, walls + ceiling included:
   S.landT / S.landN) the plan takes over: about that same axis, forward only, the angle to the nearest upright AHEAD (the body's up onto the landing normal) --
   or one more full turn when that is nearer her natural rate -- spread over the time left (sped up or slowed, never past zero), re-planned every frame; capped at
   FLIPLAND.maxW (a final whip above it only if there is no other way to make it). The last tilt off the spin axis settles in the final .1 s. */
var FLIPLAND = { mode: (() => { try { return localStorage.getItem('santa.fliplandmode') === 'FREE' ? 'FREE' : 'FEET'; } catch (e) { return 'FEET'; } })(), win: 1, minW: 1.2, maxW: 17, dbg: {} };
const _zfA = new THREE.Vector3(), _zfU = new THREE.Vector3(), _zfV = new THREE.Vector3(), _zfQ = new THREE.Quaternion(), _zfQ2 = new THREE.Quaternion(), _zfN = new THREE.Vector3();
function skFlipLand(S, dt, afOn) {
  /* the spin applied THIS frame (q0 -> bq), body frame */
  if (!afOn && S.q0) { _zfQ.copy(S.q0).invert().multiply(S.bq); if (_zfQ.w < 0) { _zfQ.x = -_zfQ.x; _zfQ.y = -_zfQ.y; _zfQ.z = -_zfQ.z; _zfQ.w = -_zfQ.w; } const sn = Math.hypot(_zfQ.x, _zfQ.y, _zfQ.z), ang = 2 * Math.atan2(sn, _zfQ.w);
    if (sn > 1e-6 && ang / Math.max(dt, 1e-4) > FLIPLAND.minW) { (S.spinW = S.spinW || new THREE.Vector3()).set(_zfQ.x / sn, _zfQ.y / sn, _zfQ.z / sn).multiplyScalar(ang / Math.max(dt, 1e-4)); S.afRem = null; } }
  if (!afOn) return;
  const a = _zfA.set(S.spinW.x, 0, S.spinW.z), w = a.length(); a.divideScalar(w); const tL = Math.max(dt, S.landT), N = _zfN.copy(S.landN).normalize(), q = S.bq;
  /* up(theta) . N = A cos + B sin + C (Rodrigues about the body axis a) */
  const au = a.y; _zfU.set(-a.x * au, 1 - a.y * au, -a.z * au).applyQuaternion(q); const A = _zfU.dot(N);
  _zfV.set(-a.z, 0, a.x).applyQuaternion(q); const Bs = _zfV.dot(N);   /* a x up */
  let th = Math.atan2(Bs, A); if (th < 0) th += 2 * Math.PI; if (th > 2 * Math.PI - .03) th = 0;
  if (S.afRem == null) { const c0 = th, c1 = th + 2 * Math.PI, r0 = c0 / tL, r1 = c1 / tL; S.afRem = r1 <= FLIPLAND.maxW && Math.abs(r1 - w) < Math.abs(r0 - w) ? c1 : c0; }
  else { const k = Math.round((S.afRem - th) / (2 * Math.PI)); S.afRem = Math.max(0, th + 2 * Math.PI * Math.max(0, k)); }
  let rate = S.afRem / tL; if (rate > FLIPLAND.maxW && S.afRem > 2 * Math.PI) { S.afRem -= 2 * Math.PI; rate = S.afRem / tL; } rate = Math.min(rate, FLIPLAND.maxW * 1.6);   /* (the TILT part of her spin only -- a spin about her own up never changes which way is up -- and a hard cap: no blender) */
  const step = Math.min(S.afRem, Math.max(0, rate) * dt); if (step > 0) q.multiply(_zfQ.setFromAxisAngle(a, step)); S.afRem -= step;
  /* the last .1 s: the tilt off the spin axis (never against it -- the spin's own angle is already there) */
  if (tL < .1) { _zfU.set(0, 1, 0).applyQuaternion(q); _zfQ2.setFromUnitVectors(_zfU, N); if (2 * Math.acos(Math.min(1, Math.abs(_zfQ2.w))) < .45) { _zfQ2.slerp(_zfQ.identity(), Math.exp(-14 * dt)); q.premultiply(_zfQ2); } }
  FLIPLAND.dbg = { tL: +tL.toFixed(2), rem: +S.afRem.toFixed(2), rate: +rate.toFixed(1), w: +w.toFixed(1), ax: [+a.x.toFixed(2), +a.y.toFixed(2), +a.z.toFixed(2)] }; S.afRate = rate; }
setTimeout(() => { if (window.JAX && window.JAX.blades) window.JAX.blades.FLIPLAND = FLIPLAND; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES FLIP LAND: ' + (FLIPLAND.mode === 'FEET' ? 'ALWAYS FEET (finishes forward, in the spin direction)' : 'FREE (no forward-only correction)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FLIPLAND.mode = FLIPLAND.mode === 'FEET' ? 'FREE' : 'FEET'; try { localStorage.setItem('santa.fliplandmode', FLIPLAND.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
function skchRest() { const rc = RECS[charId]; if (!rc || !rc.restLocal || rc.scene !== model) return null; const R0 = SKCH.R[charId]; if (R0 && R0.root === model) return R0;
  const b = skCrBones(); if (!b) return null; const keep = rc.restLocal.map(([bn]) => [bn.quaternion.clone(), bn.position.clone()]); for (const [bn, q, p] of rc.restLocal) { bn.quaternion.copy(q); bn.position.copy(p); } model.updateMatrixWorld(true);
  try { const mq = model.getWorldQuaternion(new THREE.Quaternion()).invert(), R = { root: model, ank: {}, fq: {} }; for (const s of ['Left', 'Right']) { R.ank[s] = model.worldToLocal(b[s + 'Foot'].getWorldPosition(new THREE.Vector3())); R.fq[s] = mq.clone().multiply(b[s + 'Foot'].getWorldQuaternion(new THREE.Quaternion())); }
    R.hipY = model.worldToLocal(b.Hips.getWorldPosition(new THREE.Vector3())).y; return SKCH.R[charId] = R; }
  finally { rc.restLocal.forEach(([bn], i) => { bn.quaternion.copy(keep[i][0]); bn.position.copy(keep[i][1]); }); model.updateMatrixWorld(true); } }
const _zcH = new THREE.Vector3(), _zcK = new THREE.Vector3(), _zcA = new THREE.Vector3(), _zcD = new THREE.Vector3(), _zcP = new THREE.Vector3(), _zcQ = new THREE.Quaternion();
function skchLeg(up, kn, ft, T, pole, fq, w) { up.getWorldPosition(_zcH); kn.getWorldPosition(_zcK); ft.getWorldPosition(_zcA); const A = _zcH.distanceTo(_zcK), B = _zcK.distanceTo(_zcA);
  const Tt = _zcA.clone().lerp(T, w), d = Math.min(A + B - 1e-4, Math.max(Math.abs(A - B) + 1e-4, _zcH.distanceTo(Tt))); _zcD.subVectors(Tt, _zcH).normalize(); const a = Math.acos(Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d))));
  _zcP.copy(pole).addScaledVector(_zcD, -pole.dot(_zcD)).normalize(); const K = _zcH.clone().addScaledVector(_zcD, A * Math.cos(a)).addScaledVector(_zcP, A * Math.sin(a));
  skCrWorld(up, new THREE.Quaternion().setFromUnitVectors(_zcK.clone().sub(_zcH).normalize(), K.clone().sub(_zcH).normalize())); kn.getWorldPosition(_zcK); ft.getWorldPosition(_zcA);
  skCrWorld(kn, new THREE.Quaternion().setFromUnitVectors(_zcA.clone().sub(_zcK).normalize(), Tt.clone().sub(_zcK).normalize())); ft.getWorldQuaternion(_zcQ); const want = _zcQ.clone().slerp(fq, w); skCrWorld(ft, want.multiply(_zcQ.invert())); }
function skCharge(dt) { if (SKBL.cur) { SKBL.cur.t += dt; if (SKBL.cur.t >= SKBL.cur.dur || !(player.sk && player.sk.gnd)) SKBL.cur = null; } const land = skLanding(), on = skCharging(); SKCH.w = on ? (land ? 1 : Math.min(1, SKCH.w + dt / SKCH.in)) : Math.max(0, SKCH.w - dt / SKCH.out); const w = SKCH.w * SKCH.w * (3 - 2 * SKCH.w); if (w < .005 || !model || !player.sk) { SKCH.dbg = {}; return; }
  const b = skCrBones(), R = skchRest(); if (!b || !R) return; model.updateMatrixWorld(true); const c = land ? skLandDepth() * (SKBL.cur.dep ?? SKBL.depth) : on ? Math.min(1, RKT.c / RKT.full) : (SKCH.lastC || 0); if (on) SKCH.lastC = c; const ce = land ? c : 1 - (1 - c) * (1 - c);   /* (landing: its own envelope, the depth exactly) */   /* the crouch deepens fast, then holds */
  const mq = model.getWorldQuaternion(new THREE.Quaternion()), U = new THREE.Vector3(0, 1, 0).applyQuaternion(mq), F = new THREE.Vector3(0, 0, 1).applyQuaternion(mq), Rt = new THREE.Vector3(-1, 0, 0).applyQuaternion(mq);
  /* the skates: her rest ankles, widened to SKST.width, toes out SKST.turn */
  const hw = SKST.width / 200, T = {}, FQ = {}; for (const s of ['Left', 'Right']) { const sd = s === 'Right' ? 1 : -1, a = R.ank[s].clone(); a.x = -sd * Math.max(Math.abs(a.x), hw); if (SKCH.ankY[charId] != null) a.y = SKCH.ankY[charId];   /* the skates' own standing height (skStand's, cached), not the bind pose's */ T[s] = model.localToWorld(a); FQ[s] = mq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -sd * SKST.turn * Math.PI / 180)).multiply(R.fq[s]); }
  /* the hips: square + level over the skates, dropped */
  b.RightUpLeg.getWorldPosition(_zkA); b.LeftUpLeg.getWorldPosition(_zkB); const r0 = _zkA.clone().sub(_zkB); r0.addScaledVector(U, -r0.dot(U)).normalize(); { const yw = Math.atan2(new THREE.Vector3().crossVectors(r0, Rt).dot(U), r0.dot(Rt)); skCrTurn(b.Hips, U, yw * 57.2958 * w); }
  const hp = b.Hips.getWorldPosition(new THREE.Vector3()), want = model.localToWorld(new THREE.Vector3(0, R.hipY - SKCH.drop * ce, 0)), mid = T.Left.clone().add(T.Right).multiplyScalar(.5); want.x = mid.x; want.z = mid.z; want.addScaledVector(F, -.04 * ce);   /* the seat a little back over the heels */
  hp.lerp(want, w); b.Hips.parent.worldToLocal(hp); b.Hips.position.copy(hp); b.Hips.updateMatrixWorld(true);
  /* the trunk: pelvis -> chest leaned forward, the chest on, the head LEVEL */
  const ln = SKCH.lean * ce * Math.PI / 180, lv = U.clone().multiplyScalar(Math.cos(ln)).addScaledVector(F, Math.sin(ln)); skStAlign(b.Hips, b.Spine2, lv, w); skStAlign(b.Spine2, b.Neck, lv.clone().lerp(U, .3).normalize(), w); if (SKCH.hr !== model) { SKCH.hr = model; SKCH.head = null; model.traverse(o => { if (!SKCH.head && o.isBone && /Head$/.test(o.name)) SKCH.head = o; }); } if (SKCH.head) skStAlign(b.Neck, SKCH.head, U, w);
  /* the legs */
  for (const s of ['Left', 'Right']) { const sd = s === 'Right' ? 1 : -1; skchLeg(b[s + 'UpLeg'], b[s + 'Leg'], b[s + 'Foot'], T[s], F.clone().addScaledVector(Rt, .3 * sd).normalize(), FQ[s], w); }
  /* the arms: down at her sides, a little back + out, elbows soft */
  _zkF.copy(F); _zkR.copy(Rt); _zkU.copy(U); for (const s of ['Left', 'Right']) { const sd = s === 'Right' ? 1 : -1; skCrAim(b[s + 'Arm'], b[s + 'ForeArm'], -.28, -1, .22 * sd, w); skCrAim(b[s + 'ForeArm'], b[s + 'Hand'], -.05, -1, .15 * sd, w); }
  model.updateMatrixWorld(true); const fl = Math.min(b.LeftFoot.getWorldPosition(_zkA).y, b.RightFoot.getWorldPosition(_zkB).y); SKCH.dbg = { land: land, w: +w.toFixed(2), c: +c.toFixed(2), drop: +(SKCH.drop * ce * 100).toFixed(1), ankY: +fl.toFixed(3) }; }
setTimeout(() => { if (window.JAX && window.JAX.blades) window.JAX.blades.SKCH = SKCH; }, 60);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADE CHARGE POSE: ' + (SKCH.on ? 'TUCK (a skater\'s crouch, rolling)' : 'OLD (the on-foot kneel)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKCH.on = !SKCH.on; try { localStorage.setItem('santa.skchg', SKCH.on ? 'TUCK' : 'OLD'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'COAST PUMP: ' + (SKPM.on ? 'ON (legs scull out / in while she glides)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKPM.on = !SKPM.on; try { localStorage.setItem('santa.skpump', SKPM.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { const sv = (k, v) => { SKPM[k] = v; try { localStorage.setItem('santa.skpm.' + k, String(v)); } catch (e) {} };
    perfStep('COAST PUMP AMOUNT (width swing)', () => SKPM.amt, v => sv('amt', v), 1, 0, 20, v => '±' + v + ' cm'); perfStep('COAST PUMP RATE', () => SKPM.rate, v => sv('rate', Math.round(v * 100) / 100), .05, .3, 2, v => v.toFixed(2) + ' Hz'); } }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADES IDLE STAND: ' + (SKST.on ? 'PLAIN (upright, no twist, arms down, pistol forward-down; legs: below)' : 'OFF (the clip as it is)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKST.on = !SKST.on; try { localStorage.setItem('santa.skstand', SKST.on ? 'PLAIN' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  const b2 = document.createElement('button'), l2 = () => b2.textContent = 'BLADES STAND LEGS: ' + (SKST.legs === 'SKATER' ? 'SKATER (knees ' + SKST.knee + ' deg, hips leaned ' + SKST.lean + ', feet staggered)' : 'STRAIGHT (1695)'); l2();
  const b3 = document.createElement('button'), l3 = () => b3.textContent = 'BLADES SKATES FLAT: ' + (SKST.flat ? 'ON (wheel line level at the idle)' : 'OFF (the toe-bone aim)'); l3();
  b3.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKST.flat = !SKST.flat; try { localStorage.setItem('santa.skflat', SKST.flat ? 'ON' : 'OFF'); } catch (er) {} l3(); }); perfRow('PLAYER & MOVES', b3);
  const b4 = document.createElement('button'), l4 = () => b4.textContent = 'BLADES WHEEL CONTACT: ' + (SKLF.on ? 'AUTO (each hero learned at her idle)' : 'OFF (the one ride height)'); l4();
  b4.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKLF.on = !SKLF.on; try { localStorage.setItem('santa.sklf', SKLF.on ? 'AUTO' : 'OFF'); } catch (er) {} l4(); }); perfRow('PLAYER & MOVES', b4);
  const b5 = document.createElement('button'), l5 = () => b5.textContent = 'WALL STALL: ' + (BLADES.wallStall === 'STICK' ? 'STICK (too slow on a wall: she stays on it and slides down)' : 'DETACH (she peels off, keeping her wall body)'); l5();
  b5.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.wallStall = BLADES.wallStall === 'STICK' ? 'DETACH' : 'STICK'; try { localStorage.setItem('santa.wallstall', BLADES.wallStall); } catch (er) {} l5(); }); perfRow('PLAYER & MOVES', b5);
  const b6 = document.createElement('button'), l6 = () => b6.textContent = 'SKATE BRAKE: ' + (SKTS.mode === 'ALWAYS' ? 'ALWAYS (the T-stop on any brake over .5 m/s)' : 'FAST ONLY (over ' + SKTS.fastV + ' m/s)'); l6();
  b6.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKTS.mode = SKTS.mode === 'ALWAYS' ? 'FAST' : 'ALWAYS'; try { localStorage.setItem('santa.skbrake', SKTS.mode); } catch (er) {} l6(); }); perfRow('PLAYER & MOVES', b6);
  const b7 = document.createElement('button'), l7 = () => b7.textContent = 'SKATE BIG LAND: ' + (SKBL.mode === 'CROUCH' ? 'CROUCH (the charge tuck, held, then up)' : 'OFF (the on-foot hard landing)'); l7();
  b7.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKBL.mode = SKBL.mode === 'CROUCH' ? 'OFF' : 'CROUCH'; try { localStorage.setItem('santa.skbland', SKBL.mode); } catch (er) {} l7(); }); perfRow('PLAYER & MOVES', b7);
  b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKST.legs = SKST.legs === 'SKATER' ? 'STRAIGHT' : 'SKATER'; try { localStorage.setItem('santa.skstlegs', SKST.legs); } catch (er) {} l2(); }); perfRow('PLAYER & MOVES', b2); if (typeof perfStep === 'function') { const sv = (k, v) => { SKST[k] = v; try { localStorage.setItem('santa.skst.' + k, String(v)); } catch (e) {} };
    perfStep('BLADES STAND WIDTH (cm between skates)', () => SKST.width, v => sv('width', v), 2, 20, 60, v => v + ' cm'); perfStep('BLADES STAND TOES OUT', () => SKST.turn, v => sv('turn', v), 1, 0, 25, v => v + ' deg');
    perfStep('BLADES STAND ELBOW BEND', () => SKST.elbow, v => sv('elbow', v), 1, 0, 40, v => v + ' deg'); perfStep('SKATE IDLE ARMS OUT', () => SKST.shOut, v => { SKST.shOut = v; try { localStorage.setItem('santa.skst.shOut2', String(v)); } catch (e) {} }, 1, 0, 60, v => v + ' deg'); } }, 0);
var SLDST = { mode: (() => { try { return localStorage.getItem('santa.slidestill') || 'FORWARD'; } catch (e) { return 'FORWARD'; } })() };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SLIDE FROM STILL: ' + (SLDST.mode === 'FORWARD' ? 'FORWARD (a swipe-down slide from a standstill launches her forward, on foot and on skates)' : 'IN PLACE (old)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLDST.mode = SLDST.mode === 'FORWARD' ? 'IN PLACE' : 'FORWARD'; try { localStorage.setItem('santa.slidestill', SLDST.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HELD FLIP FRAME: ' + (BLADES.flipFrame !== 'CAMERA' ? 'BODY (stick up = her front flip, L / R = her spin, whatever the camera does)' : 'CAMERA (old: the stick read through the camera)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.flipFrame = BLADES.flipFrame !== 'CAMERA' ? 'CAMERA' : 'BODY'; try { localStorage.setItem('santa.skflipframe', BLADES.flipFrame); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
var SKJ = { mode: (() => { try { return localStorage.getItem('santa.skairjets') || 'UP'; } catch (e) { return 'UP'; } })(), upAcc: 9, upCap: 7, hovGrip: 8 };
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATE AIR JETS: ' + (SKJ.mode === 'UP' ? 'UP IN AIR (a hold started in the air / shooting = lift; started on the ground = forward boost)' : 'FORWARD ALWAYS (old)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKJ.mode = SKJ.mode === 'UP' ? 'FWD' : 'UP'; try { localStorage.setItem('santa.skairjets', SKJ.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
var NOZ = { mode: (() => { try { return localStorage.getItem('santa.sknoz') || 'SWIVEL'; } catch (e) { return 'SWIVEL'; } })(), a: 0, v: 0, w: 15, z: .42, R: new THREE.Matrix4(), H: new THREE.Matrix4(), Y: new THREE.Vector3(), Z: new THREE.Vector3() };
setTimeout(() => { if (window.JAX && window.JAX.blades) window.JAX.blades.NOZ = NOZ; }, 60);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATE JET NOZZLE: ' + (NOZ.mode === 'SWIVEL' ? 'SWIVEL (swings down for the air lift / hover)' : 'FIXED BACK'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NOZ.mode = NOZ.mode === 'SWIVEL' ? 'FIXED' : 'SWIVEL'; try { localStorage.setItem('santa.sknoz', NOZ.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
var SKGD = { mode: (() => { try { return localStorage.getItem('santa.skgdodge') || 'FOOT'; } catch (e) { return 'FOOT'; } })() };
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATE GROUND DODGE: ' + (SKGD.mode === 'FOOT' ? 'ON-FOOT SET (the on-foot evade flips, momentum kept)' : 'HOP FLIP (1719)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKGD.mode = SKGD.mode === 'FOOT' ? 'HOP' : 'FOOT'; try { localStorage.setItem('santa.skgdodge', SKGD.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
var SKJN = { mode: (() => { try { return localStorage.getItem('santa.skjumpn') || 'NORMAL'; } catch (e) { return 'NORMAL'; } })() };
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'JUMP OFF SURFACE: ' + (SKJN.mode === 'NORMAL' ? 'NORMAL (away from the wall / ceiling she rides)' : 'WORLD UP (old pop)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKJN.mode = SKJN.mode === 'NORMAL' ? 'UP' : 'NORMAL'; try { localStorage.setItem('santa.skjumpn', SKJN.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
var FLIPLOOP = { mode: (() => { try { return localStorage.getItem('santa.fliploop') || 'LAND'; } catch (e) { return 'LAND'; } })() };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'FLIP LOOP: ' + (FLIPLOOP.mode === 'LAND' ? 'UNTIL LAND (the double-jump flip keeps going, lands upright; a shot finishes it)' : 'ONE'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FLIPLOOP.mode = FLIPLOOP.mode === 'LAND' ? 'ONE' : 'LAND'; try { localStorage.setItem('santa.fliploop', FLIPLOOP.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
setTimeout(() => { if (window.JAX && window.JAX.blades) window.JAX.blades.FLIPLOOP = FLIPLOOP; }, 60);
/* (1744, Colin: "I need to be able to use roller blades in the regular game. For now just have them on my HUD") THE CITY SKATES: outside the arena the skates button
   toggles CSK.on. The game's own on-foot movement + collision stay (ground, ramps, kerbs, buildings, its jumps / flips / dodges / guns / melee / grenades); on the
   ground the velocity becomes a skate's -- a higher top speed, gentle push acceleration, a long coast, a softer grip (turns carve) -- the skate units fold out on her
   feet (the same SKFD + lift), and the skate clips play from skBrain through a small state (P.skc). A vehicle takes them off. Perf SKATES IN GAME: ON / OFF */
var CSKM = { mode: (() => { try { return localStorage.getItem('santa.cskfull') || 'FULL'; } catch (e) { return 'FULL'; } })() };
function cskFull() { return CSKM.mode === 'FULL' && cskOn(); }
var CSK = { inGame: (() => { try { return localStorage.getItem('santa.skingame') !== 'OFF'; } catch (e) { return true; } })(), on: false, max: 13, acc: 9, coast: 1.1, grip: 3.2, brake: 14 };
function cskOn() { if (!CSK.on || !CSK.inGame || (typeof ARN !== 'undefined' && ARN && ARN.on)) return false; if (skVeh()) return false; /* (1796) suspended on a vehicle, not switched off: back on the dismount */ return true; }
function cskState(P, wish) { const S = P.skc || (P.skc = { gnd: true, stance: 1, thumbGo: false, drive: 0, strafe: false, side: false, tuck: false, landHard: 0 }); const m = Math.min(1, wish.length()); S.gnd = !!P.grounded; S.thumbGo = m > .1; S.drive += ((m > .1 ? m : 0) - S.drive) * Math.min(1, dt3(8)); return S; }
function dt3(k) { return k / 60; }
setTimeout(() => { if (window.JAX) { window.JAX.csk = CSK; window.JAX.cskK = () => SKFD.k; } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATES IN GAME: ' + (CSK.inGame ? 'ON (the skates button on the HUD everywhere)' : 'OFF (arena only)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CSK.inGame = !CSK.inGame; if (!CSK.inGame) CSK.on = false; try { localStorage.setItem('santa.skingame', CSK.inGame ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
setTimeout(() => { if (window.JAX) { window.JAX.cskm = CSKM; window.JAX.bladesK = { BLADES, BOOST2, P: () => player.sk, SKTS: () => SKTS, SKCR: () => SKCR }; } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CITY SKATES: ' + (CSKM.mode === 'FULL' ? 'FULL (the arena blade kit: flips, dodges, boost, T-stop ...)' : 'BASIC (1762: on-foot movement, skate speed)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CSKM.mode = CSKM.mode === 'FULL' ? 'BASIC' : 'FULL'; if (player.sk && CSKM.mode !== 'FULL') bladeOff(player); try { localStorage.setItem('santa.cskfull', CSKM.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
/* (1784, Colin: "if she's not going to make the next one the algorithm stops her short and her rotation immediately reverses ... breaks the illusion") AIR LAND: ROLL (default):
   a flip never stops or reverses -- only a landing predicted within AIRLAND.near of upright is eased / hurried forward onto its feet; down mid-turn she ROLLS out along her
   travel (the dodge ROLL: P.rollT, momentum carried; on skates the blades step aside for it and take her back). UPRIGHT = 1743's settle. airActBusy: a shot, a grenade
   draw / throw or a melee in the air ends the flip (finished forward, fast) */
var AIRLAND = { mode: (() => { try { return localStorage.getItem('santa.airland') || 'ROLL'; } catch (e) { return 'ROLL'; } })(), near: 55 * Math.PI / 180 };
const _zgU = new THREE.Vector3(), _zgN = new THREE.Vector3();
function airActBusy(P) { return !!(input.firing || P.fireCd > -.3 || P.mel || (typeof QN !== 'undefined' && QN.held) || (typeof nadeShown !== 'undefined' && nadeShown) || (typeof gb !== 'undefined' && gb) || (typeof AD !== 'undefined' && AD.ft >= 0)); }
function landRoll(P, v) { const d = _zgN.set(v.x, 0, v.z); if (d.lengthSq() < .25) d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); d.normalize(); P.rollDir.copy(d); P.rollT = ROLLT;
  P.evadeCarry = (P.evadeCarry || new THREE.Vector3()).set(v.x * .55, 0, v.z * .55); if (P.sk) { P.skEvade = true; P.vel.set(v.x, 0, v.z); } P.aflip = null; P.landRollN = (P.landRollN || 0) + 1; try { sfxSet('whoosh', .35, .9, 1); } catch (e) {} }
setTimeout(() => { if (window.JAX) { window.JAX.airland = AIRLAND; window.JAX.QN = typeof QN !== 'undefined' ? QN : null; } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'AIR LAND: ' + (AIRLAND.mode === 'ROLL' ? 'ROLL (flips never reverse; down mid-turn = a roll out)' : 'UPRIGHT (1743: settle onto her feet)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIRLAND.mode = AIRLAND.mode === 'ROLL' ? 'UPRIGHT' : 'ROLL'; try { localStorage.setItem('santa.airland', AIRLAND.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);

// ---- (2020) VERT WALLS: placement + look (02 genChunk -> qpChunk)
function qpChunk(ch) { if (!QPV.on || ch.skip || !ch.keys || !ch.keys.length || typeof grTops !== 'function') return; const D = distR(ch.cx, ch.cz), want = D === DISTRICTS.SKATE ? 3 : hash01(ch.cx * 13.7 + ch.cz * 91.3) < .15 ? 1 : 0; if (!want) return;
  const T = grTops(ch), cands = [];
  for (const [c, j] of T) { const top = (j + 1) * CELL; if (top < 3 || top > 14) continue; const i = Math.floor(c / 65536) - 32768, k = c % 65536 - 32768;
    if (!cells.has(key(i, 0, k)) || !cells.has(key(i, 3, k))) continue;   /* standing on the street (not a sky block) */
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!grEmpty(i + dx, k + dz, 0, j)) continue; cands.push([i, k, j, dx, dz]); } }
  QPV.why.want += want; QPV.why.cand += cands.length; const R = rng(ch.cx * 7 + 3, ch.cz * 11 - 5), taken = [], geos = [], glow = [], P = new THREE.Vector3();
  for (let tries = 0; tries < 40 && cands.length && taken.length < want; tries++) { const [i, k, j, dx, dz] = cands[Math.floor(R() * cands.length)], Hv = (j + 1) * CELL, tx = -dz, tz = dx, W = 4;
    const fx = dx > 0 ? (i + 1) * CELL : dx < 0 ? i * CELL : (i + .5) * CELL, fz = dz > 0 ? (k + 1) * CELL : dz < 0 ? k * CELL : (k + .5) * CELL;   /* the facade point (this cell's outer face) */
    const x0 = fx - tx * W / 2, z0 = fz - tz * W / 2; if (taken.some(q => Math.hypot(q[0] - fx, q[1] - fz) < 10)) continue;
    let ok = true, depth = 99; for (let t = .25; t < W && ok; t += .5) { const wx = x0 + tx * t, wz = z0 + tz * t, wi = Math.floor((wx - dx * .25) / CELL), wk = Math.floor((wz - dz * .25) / CELL);   /* the wall stands the whole width, its top flat for 4 m behind */
      { let have = 0; for (let jj = 0; jj <= j; jj++) if (cells.has(key(wi, jj, wk))) have++; let base = true; for (let jj = 0; jj < 4; jj++) if (!cells.has(key(wi, jj, wk))) base = false; if (!base || have < (j + 1) * .8 || !cells.has(key(wi, j, wk))) { ok = false; QPV.why.wall++; } }   /* the wall: solid at the base (the pipe's 2 m), 80% up, its top cell there (windows + tiers are fine) */
      { let b = 1; for (; b <= 12; b++) { const bi = Math.floor((wx - dx * (.25 + b * .5)) / CELL), bk = Math.floor((wz - dz * (.25 + b * .5)) / CELL); if (!cells.has(key(bi, j, bk)) || cells.has(key(bi, j + 1, bk))) break; } const dep = (b - 1) * .5; if (dep < 2) { ok = false; QPV.why.roof++; } else depth = Math.min(depth, dep); }   /* the flat roof behind the edge: 2 m at least, its depth kept (the landing aims a third of it in) */
      for (let a = .3; a < 12 && ok; a += .6) for (const y of [.3, 1.2, 2.2]) { P.set(wx + dx * a, y, wz + dz * a); if (solidAt(P)) { ok = false; QPV.why.run++; break; } } }
    if (!ok) continue; const Rq = Math.min(QPV.R, Hv - .6), Q = { x0, z0, nx: dx, nz: dz, tx, tz, W, R: Rq, Hv, gap: QPV.gap, depth, ch, vert: 1 };
    const ex = [x0, x0 + tx * W, x0 + dx * (Rq + QPV.gap + .3), x0 + tx * W + dx * (Rq + QPV.gap + .3)], ez = [z0, z0 + tz * W, z0 + dz * (Rq + QPV.gap + .3), z0 + tz * W + dz * (Rq + QPV.gap + .3)];
    Q.bx0 = Math.min(...ex) - .1; Q.bx1 = Math.max(...ex) + .1; Q.bz0 = Math.min(...ez) - .1; Q.bz1 = Math.max(...ez) + .1;
    QPV.list.push(Q); (ch.qp = ch.qp || []).push(Q); taken.push([fx, fz]); QPV.built++;
    /* the look: the profile (quarter circle, the vertical, the lean) swept along the width, two side caps, a cyan coping */
    const prof = []; for (let q = 0; q <= 12; q++) { const th = q / 12 * Math.PI / 2; prof.push([QPV.gap + Rq - Rq * Math.sin(th), Rq - Rq * Math.cos(th)]); } prof.push([QPV.gap, Hv - 1], [QPV.gap - QPV.lean, Hv]);
    const W2 = (a, y, t) => [x0 + dx * a + tx * t, y + GRID.y, z0 + dz * a + tz * t], tri = [];
    for (let q = 0; q < prof.length - 1; q++) { const [a0, y0] = prof[q], [a1, y1] = prof[q + 1]; const A0 = W2(a0, y0, 0), A1 = W2(a0, y0, W), B0 = W2(a1, y1, 0), B1 = W2(a1, y1, W); tri.push(A0, B1, A1, A0, B0, B1);   /* (wound to face the street: t is n turned 90 deg, the same handedness for every facing) */
      for (const [t, sg] of [[0, 1], [W, -1]]) { const p0 = W2(a0, y0, t), p1 = W2(a1, y1, t), w0 = W2(0, y0, t), w1 = W2(0, y1, t); if (sg > 0) tri.push(p0, w1, p1, p0, w0, w1); else tri.push(p0, p1, w1, p0, w1, w0); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tri.flat()), 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tri.length * 2), 2)); geos.push(g);
    const cp = new THREE.CylinderGeometry(.06, .06, W, 8); cp.rotateZ(Math.PI / 2); cp.rotateY(Math.atan2(tz, tx) * -1); const c0 = W2(QPV.gap - QPV.lean, Hv + .03, W / 2); cp.translate(c0[0], c0[1], c0[2]); glow.push(cp);
    if (QPV.steps) for (let q = 0; q < 12; q++) { const [a0, y0] = prof[q], [a1] = prof[q + 1], top = y0 + (prof[q + 1][1] - y0) * .5; if (top < .12) continue;   /* on foot: steps up the curve */
      const ax = [x0 + dx * Math.min(a0, a1), x0 + dx * QPV.gap, x0 + tx * W + dx * Math.min(a0, a1), x0 + tx * W + dx * QPV.gap], az = [z0 + dz * Math.min(a0, a1), z0 + dz * QPV.gap, z0 + tz * W + dz * Math.min(a0, a1), z0 + tz * W + dz * QPV.gap];
      const st = { min: new THREE.Vector3(Math.min(...ax), 0, Math.min(...az)), max: new THREE.Vector3(Math.max(...ax), top, Math.max(...az)), m: null, bk: 1, jk: 1, surf: 'metal' }; STATIC.push(st); (ch.hw = ch.hw || []).push(st); } }
  if (!geos.length) return; if (!QPV.mat) { jkMats(); QPV.mat = JK.mat; QPV.glow = JK.glow; }
  for (const [L, mat] of [[geos, QPV.mat], [glow, QPV.glow]]) { const gg = mergeGeometries(L.map(q => q.index ? q.toNonIndexed() : q)); L.forEach(q => q.dispose()); if (!gg) continue; const m = new THREE.Mesh(gg, mat); m.castShadow = m.receiveShadow = mat === QPV.mat; m.name = 'vert wall'; scene.add(m); ch.decor.push(m); } }
function qpUnload(ch) { if (!ch.qp) return; for (const Q of ch.qp) { const i = QPV.list.indexOf(Q); if (i >= 0) QPV.list.splice(i, 1); } ch.qp = null; }
setTimeout(() => { for (const ch of window.__qpq || []) try { if (chunks.get(ch.cx + ',' + ch.cz) === ch) qpChunk(ch); } catch (e) { console.warn('vert walls', e); } window.__qpq = null; if (window.JAX) { window.JAX.QPV = QPV; QPV.dbg = { skSDF, skGrad: (x, y, z) => skGrad(x, y, z).clone(), skFloor }; } if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), l = () => b.textContent = 'VERT WALLS: ' + (QPV.on ? 'ON (' + QPV.list.length + ' loaded, ' + QPV.built + ' built)' : 'OFF') + ' -- new chunks'; l(); setInterval(l, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); QPV.on = !QPV.on; l(); try { localStorage.setItem('santa.qpv', QPV.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
