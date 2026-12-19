// ---------------------------------------------------------------- STEP GLIDE (Colin, Dec 18: "running up or down ramps, curbs and stairs, she stutters, and the camera
// stutters with her (step, step, step)"). The collider stays exact; her DRAWN height and the camera's target height follow a damped ground height.
// Debug: STEP TEST COURSE (perf PLAYER & MOVES, JAX.stepCourse()): a 10-tread stair + landing, a curb, a stepped ramp, laid out in front of her.
var STPG = { on: (() => { try { return localStorage.getItem('santa.stepglide') !== 'OFF'; } catch (e) { return true; } })(), st: .12, stAir: .05, max: .6, down: .45, course: null, snaps: 0, dbg: {} };
/* Unity-style SmoothDamp: critically damped, stable at any dt */
function stpDamp(cur, tgt, S, k, st, dt) { const om = 2 / st, x = om * dt, ex = 1 / (1 + x + .48 * x * x + .235 * x * x * x), ch = cur - tgt, tmp = (S[k] + om * ch) * dt; S[k] = (S[k] - om * tmp) * ex; return tgt + (ch + tmp) * ex; }
/* (10, after the moves) STEP DOWN: walking off a stair tread / a curb (a drop under STPG.down) she stays ON the ground -- the old .12 m stick let every 20 cm tread
   be a little fall (air frames: the fall pose flickering, the camera's drop follow); then the GLIDE: her drawn height (P.stepDy, the root at 10) + the camera's
   height target follow a damped copy of her collider's height (STPG.st s on the ground, STPG.stAir in the air), so a step reads as a slope */
/* (2232, Colin: 'on foot on ramps / vert: her body tilts to match the surface as she walks or runs up, with the same eased transition over the lip') RAMP TILT ON
   FOOT: on the ground her body leans RTILT.k of the way onto the surface's normal (the skates' surface read: a step is flat, a ramp / a vert curve its slope; capped
   RTILT.max deg), about her feet, eased like the LIP EASE (05z LIPE.t); in the air / off it eases back upright. The tilt is undone before the next frame's yaw. */
var RTILT = { on: (() => { try { return localStorage.getItem('santa.rtilt') !== 'OFF'; } catch (e) { return true; } })(), k: .7, max: 40, q: new THREE.Quaternion(), q0: new THREE.Quaternion(), applied: false, n: new THREE.Vector3(), u: new THREE.Vector3(0, 1, 0), tq: new THREE.Quaternion(), dbg: {} };
function rampTiltUndo() { if (RTILT.applied && typeof root !== 'undefined') { root.quaternion.copy(RTILT.q0); RTILT.applied = false; } }
function rampTilt(dt) { const P = player, R = RTILT; rampTiltUndo(); if (!model || selecting) { R.q.identity(); return; }
  const veh = (typeof skVeh === 'function' && skVeh()) || P.ride || (typeof TRK !== 'undefined' && TRK.ride);
  const live = R.on && !veh && !P.sk && P.grounded && !P.wr && !P.kd && !P.aflip && !P.mantle && !P.slam && GF.kind === 'flat' && typeof skGrad === 'function';
  R.tq.identity(); if (live) { const g = skGrad(P.pos.x, P.pos.y, P.pos.z); R.n.set(-g.x, -g.y, -g.z); if (R.n.y > .2) { R.n.lerp(R.u, 1 - R.k).normalize(); const a = Math.acos(Math.min(1, R.n.y)), mx = R.max * Math.PI / 180; R.tq.setFromUnitVectors(R.u, R.n); if (a > mx) R.tq.slerp(_rtI, 1 - mx / a); } }
  const T = typeof LIPE !== 'undefined' ? LIPE.t : .2; R.q.slerp(R.tq, 1 - Math.exp(-dt * 3 / Math.max(.03, T)));
  if (1 - Math.abs(R.q.w) < 1e-6) { R.q.identity(); return; }
  R.q0.copy(root.quaternion); root.quaternion.premultiply(R.q); root.updateMatrixWorld(true); R.applied = true; R.dbg = { deg: +(2 * Math.acos(Math.min(1, Math.abs(R.q.w))) * 57.3).toFixed(1) }; }
const _rtI = new THREE.Quaternion();
function stepGlide(P, dt, wasG, onRail) { rampTiltUndo(); try { slaunchTick(P, dt); vertSlide(P, dt); } catch (e) {} if (!STPG.on || selecting) { P.stepDy = 0; P.stepY = null; return; }
  if (!P.grounded && wasG && !onRail && !P.sk && P.vel.y <= 0 && !P.kd && !P.slam && !P.wr && typeof floorBelow === 'function') { const g = floorBelow(P.pos.x, P.pos.z, P.pos.y + .05), d = P.pos.y - g;
    if (d > .005 && d < STPG.down) { P.pos.y = g; P.vel.y = 0; P.grounded = true; STPG.snaps++; } }
  const gnd = P.grounded || !!(P.sk && P.sk.gnd); if (P.stepY == null || Math.abs(P.stepY - P.pos.y) > 1.5 || P.kd) { P.stepY = P.pos.y; P.stepV = 0; }
  P.stepY = stpDamp(P.stepY, P.pos.y, P, 'stepV', gnd ? STPG.st : STPG.stAir, dt); P.stepY = Math.max(P.pos.y - STPG.max, Math.min(P.pos.y + STPG.max, P.stepY)); P.stepDy = P.stepY - P.pos.y; }
function stepCourse() { const P = player; if (STPG.course) return STPG.course; const f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), r = new THREE.Vector3(f.z, 0, -f.x), o = P.pos.clone(), g = floorBelow(o.x, o.z, o.y + .5);
  const at = (u, v) => o.clone().addScaledVector(f, u).addScaledVector(r, v), box = (u, v, y0, y1, du, dv) => { const c = at(u, v), ax = Math.abs(f.x) > Math.abs(f.z); addStatic(c.x, g + (y0 + y1) / 2, c.z, ax ? du : dv, y1 - y0, ax ? dv : du, 0x9a8ab0); };
  /* (axis-aligned: her yaw is snapped to the nearest axis first) */
  for (let i = 0; i < 10; i++) box(8.1 + .21 * i, 0, 0, .2 * (i + 1), (10 - i) * .42, 3);   /* the STAIR: 10 treads of 20 cm x 42 cm */
  box(6 + 4.2 + 2, 0, 0, 2, 4, 3);   /* the landing at 2 m */
  box(9, 5, 0, .18, 6, 3);   /* the CURB: 18 cm, 5 m to her right */
  for (let i = 0; i < 16; i++) box(10 + .25 * i, -5, 0, .1 * (i + 1), (16 - i) * .5, 3);   /* a fine-stepped RAMP (10 cm risers): 1.6 m over 8 m */
  STPG.course = { o, f, r, g }; return STPG.course; }
setTimeout(() => { if (window.JAX) window.JAX.rtilt = RTILT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'RAMP TILT ON FOOT: ' + (RTILT.on ? 'ON (her body leans onto ramps / vert, eased over the lip)' : 'OFF (upright)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RTILT.on = !RTILT.on; try { localStorage.setItem('santa.rtilt', RTILT.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'STEP GLIDE: ' + (STPG.on ? 'ON (stairs / curbs / ramps: her body + the camera glide, she stays on the steps going down)' : 'OFF (the old step snap)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); STPG.on = !STPG.on; try { localStorage.setItem('santa.stepglide', STPG.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('STEP GLIDE TIME', () => STPG.st, v => { STPG.st = Math.round(v * 100) / 100; }, .02, .04, .3, v => (+v).toFixed(2) + ' s');
  const c = document.createElement('button'); c.textContent = 'STEP TEST COURSE (stairs, curb, stepped ramp in front of her)'; c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const P = player; P.yaw = Math.round(P.yaw / (Math.PI / 2)) * (Math.PI / 2); stepCourse(); }); perfRow('PLAYER & MOVES', c); }, 0);
setTimeout(() => { if (window.JAX) { window.JAX.stepCourse = () => { const P = player; P.yaw = Math.round(P.yaw / (Math.PI / 2)) * (Math.PI / 2); return stepCourse(); }; window.JAX.STPG = STPG; } }, 0);

// ---------------------------------------------------------------- SLIDE LAUNCH (Colin, Dec 18: "the slide-tackle off a jump ramp gives a real LAUNCH boost, Sonic-boost-pad style:
// extra speed and lift, a glow / speed-trail burst and a whoosh. Running into it should be enough"). 05m slideRamp's lip launch calls slideLaunch: her slide speed
// x (1 + .6 S) through the flight (P.slBoost, 10's slide speed; eased back to 1 over .6 s after the landing), + 3 S m/s up; a cyan / pink SPEED-LINE burst trailing
// her + a shock RING at the lip, the jet-feet kick, a whoosh. S = SLIDE LAUNCH strength (perf, 0 = the old plain launch).
var SLAUNCH = { k: (() => { try { const v = parseFloat(localStorage.getItem('santa.slaunch')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })(), n: 0, fx: [], dbg: {} };
function slideLaunch(P, L) { const S = SLAUNCH.k; if (!(S > 0)) return; SLAUNCH.n++;
  P.vel.y += 3 * S; P.slBoost = 1 + .6 * S; P.slBoostT = 0; P.bootKick = Math.max(P.bootKick || 0, .6);
  slFx(P); }
function slFx(P, up) { try { sfxSet('whoosh', .55, 1.1, 1.3); sfxSet('ping', .25, 1.6, 1.8); } catch (e) {}
  const G = new THREE.Group(), cy = new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.4, 3), toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), pk = cy.clone(); pk.color.setRGB(3, .6, 1.8);
  const hs = Math.hypot(P.vel.x, P.vel.z) || 1, fx = P.vel.x / hs, fz = P.vel.z / hs; let sd = SLAUNCH.n * 7;
  for (let i = 0; i < 14; i++) { sd = (sd * 16807) % 2147483647; const r1 = sd / 2147483647; sd = (sd * 16807) % 2147483647; const r2 = sd / 2147483647; const m = new THREE.Mesh(_slLine, i % 3 ? cy : pk); m.position.set((r1 - .5) * 1.1, .2 + r2 * 1.5, -.6 - r1 * .8); m.scale.set(1, 1, 1.2 + r2 * 2.2); G.add(m); }
  const ring = new THREE.Mesh(_slRing, cy.clone()); ring.position.set(0, .7, .2); G.add(ring);
  G.position.copy(P.pos); G.rotation.y = Math.atan2(fx, fz); if (up) { G.rotation.x = -Math.PI / 2; } scene.add(G); SLAUNCH.fx.push({ G, t: 0, ring, mats: [cy, pk, ring.material] }); }
const _slLine = new THREE.BoxGeometry(.035, .035, 1), _slRing = new THREE.TorusGeometry(.7, .05, 6, 28);
function slaunchTick(P, dt) { for (let i = SLAUNCH.fx.length - 1; i >= 0; i--) { const F = SLAUNCH.fx[i]; F.t += dt; const k = F.t / .55;
    if (k >= 1) { scene.remove(F.G); F.mats.forEach(m => m.dispose()); SLAUNCH.fx.splice(i, 1); continue; }
    F.G.position.lerp(P.pos, .6); F.ring.scale.setScalar(1 + k * 2.2); F.ring.material.opacity = (1 - k) * .9; F.mats[0].opacity = F.mats[1].opacity = (1 - k) * (1 - k); }
  if (P.slBoost > 1 && !P.slFly) { P.slBoostT = (P.slBoostT || 0) + dt; P.slBoost = 1 + (P.slBoost - 1) * Math.exp(-dt / .25); if (P.slBoost < 1.01 || !(P.slideT > 0)) P.slBoost = null; } }
setTimeout(() => { if (window.JAX) window.JAX.slaunch = SLAUNCH; if (typeof perfStep === 'function') perfStep('SLIDE LAUNCH (off a jump ramp)', () => SLAUNCH.k, v => { SLAUNCH.k = Math.round(v * 10) / 10; try { localStorage.setItem('santa.slaunch', String(SLAUNCH.k)); } catch (e) {} }, .25, 0, 2.5, v => (+v).toFixed(2) + 'x'); }, 0);

// ---------------------------------------------------------------- VERT SLIDE LAUNCH (Colin, Dec 18: "on foot off a VERT ramp: a slide-tackle into a vert launches her straight
// up into the air, as if on blades"). A slide that meets a city VERT WALL's curve (05z QPV) going into it (> 3 m/s) turns into a launch straight UP the face: high
// enough to clear its top by VLNCH.over (capped by her speed into it), her travel held on the face while she rises, then over the top she is carried onto the roof
// (like the blades' top-of-wall launch), the burst + whoosh. Perf: VERT SLIDE LAUNCH ON / OFF.
var VLNCH = { gK: 1.2, on: (() => { try { return localStorage.getItem('santa.vlnch') !== 'OFF'; } catch (e) { return true; } })(), over: 1.5, onto: 1.6, n: 0, dbg: {} };
function vertSlide(P, dt) { if (P.vl) { const L = P.vl, Q = L.Q; L.t += dt;
    if ((P.grounded && L.t > .1) || L.t > 3 || P.kd || P.sk) { P.vl = null; return; }
    if (!L.over) { if (P.pos.y > Q.Hv + .25) { L.over = 1; const [a] = qpLocal(Q, P.pos.x, P.pos.z), D = Math.max(.3, a - Q.gap) + VLNCH.onto, vy = P.vel.y, t = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * GRAV * (P.pos.y - Q.Hv)))) / GRAV; const h = D / Math.max(.2, t); P.vel.x = -Q.nx * h; P.vel.z = -Q.nz * h; }
      else { P.vel.x = 0; P.vel.z = 0; P.pos.x = L.x; P.pos.z = L.z; } }   /* straight UP the face: held on the spot while she rises (no air drift into the wall) */
    return; }
  if (!VLNCH.on || !(P.slideT > 0) || !P.grounded || P.sk || typeof QPV === 'undefined' || !QPV.list.length) return;
  for (const Q of QPV.list) { if (P.pos.x < Q.bx0 - 1 || P.pos.x > Q.bx1 + 1 || P.pos.z < Q.bz0 - 1 || P.pos.z > Q.bz1 + 1) continue; const [a, t] = qpLocal(Q, P.pos.x, P.pos.z); if (t < 0 || t > Q.W || a > Q.gap + Q.R + .6 || a < -.3) continue;
    const into = -(P.vel.x * Q.nx + P.vel.z * Q.nz); if (into < 3) continue;
    const need = Math.sqrt(2 * GRAV * VLNCH.gK * Math.max(.5, Q.Hv + VLNCH.over - P.pos.y)), vy = Math.min(need, into * 1.4 + 8 * Math.max(.4, SLAUNCH.k));   /* (gK: her air gravity runs ~1.15x GRAV -- measured 15.9 m/s -> 4.1 m) */
    P.vel.set(0, vy, 0); P.grounded = false; P.air = Math.max(P.air || 0, .1); P.jumps = Math.max(P.jumps || 0, 1); P.slideT = 0; P.lastVy = 0; P.dropPeak = 0; P.bootKick = Math.max(P.bootKick || 0, .6);
    P.vl = { Q, t: 0, over: 0, x: P.pos.x, z: P.pos.z }; VLNCH.n++; VLNCH.dbg = { vy: +vy.toFixed(1), need: +need.toFixed(1), into: +into.toFixed(1) }; try { slFx(P, true); } catch (e) {} return; } }
setTimeout(() => { if (window.JAX) window.JAX.vlnch = VLNCH; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'VERT SLIDE LAUNCH: ' + (VLNCH.on ? 'ON (a slide into a vert wall launches her up it, onto the roof)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VLNCH.on = !VLNCH.on; try { localStorage.setItem('santa.vlnch', VLNCH.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);

// ---------------------------------------------------------------- SLAM CAM (Colin, Dec 18: "the AIR SLAM tilts the camera DOWN every time, even from a normal jump where she and the
// enemies are already in frame"). ONLY IF NEEDED (default): a slam pitches the camera down (10's drop camera) only when it would take her OUT of frame -- from a
// big height (CAMDROP.high m+ over the floor) or her feet projected under SLAMCAM.bot of the screen (NDC); latched for that slam, eased back after the landing as
// before. ALWAYS = the old (every slam), OFF = never. Perf: SLAM CAM.
var SLAMCAM = { mode: (() => { try { const v = localStorage.getItem('santa.slamcam'); return ['NEEDED', 'ALWAYS', 'OFF'].includes(v) ? v : 'NEEDED'; } catch (e) { return 'NEEDED'; } })(), bot: -.72, v: new THREE.Vector3(), dbg: {} };
function slamCamWants(P) { const M = SLAMCAM.mode; if (M === 'ALWAYS') return true; if (M === 'OFF') return false;
  if (P.slamCamOn && P.slamCamOn === P.slam) return true; let need = (P.dropPeak || 0) >= CAMDROP.high;
  if (!need) { const v = SLAMCAM.v.copy(P.pos); v.y -= .1; v.project(camera); need = v.y < SLAMCAM.bot; }
  if (need) P.slamCamOn = P.slam; SLAMCAM.dbg = { need, peak: +(P.dropPeak || 0).toFixed(1) }; return need; }
setTimeout(() => { if (window.JAX) window.JAX.slamcam = SLAMCAM; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SLAM CAM: ' + (SLAMCAM.mode === 'NEEDED' ? 'ONLY IF NEEDED (pitches down only when a slam would take her out of frame)' : SLAMCAM.mode === 'ALWAYS' ? 'ALWAYS (the old: every slam)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLAMCAM.mode = SLAMCAM.mode === 'NEEDED' ? 'ALWAYS' : SLAMCAM.mode === 'ALWAYS' ? 'OFF' : 'NEEDED'; try { localStorage.setItem('santa.slamcam', SLAMCAM.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
