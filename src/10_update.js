var PADRING = { on: true }; try { if (localStorage.getItem('santa.padring') === '0') PADRING.on = false; } catch (e) {} // (Dec 3) the jump pad under the arrival ring clears its deck (the pad loop below)
// ---------------------------------------------------------------- update
let camYaw = 0; // the camera's heading (+Z at 0); turned by the right stick in ORBIT controls
// CONTROLS: 'orbit' = Korajin's right stick (sideways turns the camera, up aims + fires down it); 'twin' = the right stick aims anywhere
const CTRL = { mode: 'orbit', dead: .22, curve: 1.6, rate: 2.8, upAt: .35, inv: false };
function camTurnDir() { return CTRL.inv ? 1 : -1; }   /* the right stick's camera-yaw sign (stick right -> camYaw falls = the view swings right; the ⇄ button flips it): on foot AND the bike (05m) */
try { CTRL.inv = localStorage.getItem('santa.inv') === '1'; } catch (e) {}
/* (build 391, his: "the one that LOCKS THE CAMERA to one view needs to be gone -- that's no longer a thing"): TWIN AIM (the right stick aims anywhere,
   the camera held at camYaw 0) is retired -- the right stick always turns the camera (orbit); a stored 'twin' is ignored */
const ctrlBtn = document.getElementById('ctrl');
const invBtn = document.getElementById('inv');
function setInv(v) { CTRL.inv = v; invBtn.classList.toggle('on', v); try { localStorage.setItem('santa.inv', v ? '1' : '0'); } catch (e) {} }
invBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); setInv(!CTRL.inv); });
function setCtrl(m) { CTRL.mode = m; ctrlBtn.classList.toggle('on', m === 'orbit'); invBtn.style.display = m === 'orbit' ? '' : 'none'; try { localStorage.setItem('santa.ctrl', m); } catch (e) {} if (m === 'twin') camYaw = 0; }
setCtrl(CTRL.mode); setInv(CTRL.inv);
ctrlBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); setCtrl(CTRL.mode === 'orbit' ? 'twin' : 'orbit'); });
const CAMSAFE = { top: .6, rel: .4, in: 9, out: 2 }; // (build 503) her head kept under 20 % from the top, both orientations (the camera, below)
const CAMDROP = { rate: 1.4, lag: 1.1, fast: -19, high: 6, ease: 1.2 /* (build 432) unused: see dropEase */, look: 2.2, in: 6, back: 3 };
const CAM = { fov: 50, landFov: 40, dist: 19, hgt: 15, lead: 2.2, look: 1, ahead: 0 };
// the CAMERA button (bottom left) swaps the far overhead view for a close, low, personal one (Korajin-like distance); same fixed
// yaw, so the sticks still mean the same directions on screen
// close (his, build 23): LOW behind him and looking AHEAD of him (`ahead` m up the screen), so he sits low in the frame and the view
// runs out toward the horizon
// fogNear/Far: the low camera looks out to the horizon, so its haze closes in sooner (new chunks build themselves in inside it)
const CAMS = { top: { fov: 50, landFov: 40, dist: 19, hgt: 15, lead: 2.2, look: 1, ahead: 0, fogNear: 45, fogFar: 110 },
  close: { fov: 58, landFov: 48, dist: 10, hgt: 3.1, lead: 1.1, look: 1.2, ahead: 4.5, fogNear: 22, fogFar: 72 } };
let camMode = 'top';
try { const v = localStorage.getItem('santa.cam'); if (v === 'close' || v === 'auto') camMode = v; } catch (e) {}
// AUTO (his, build 129: "toggle FAR / CLOSE and the third one is AUTO... when you jump it eases out to the farther view and stays out there
// until you hit the ground"): CLOSE on the ground, FAR in the air -- jumping, double jumping, jetpacking, firing the bazooka down on guys from
// above. A tiny hop does not pump it (out only after `outAfter` s airborne), and it waits `inAfter` s on the ground before easing back in.
// `easeOut` / `easeIn` are the glide rates (the button's own swap uses 3.2).
// build 130 (his: "it falsely triggers when people hit me... I'm not even in the air... it should be really really smooth"): only an
// INTENTIONAL lift-off counts -- her own jump / double jump or the jetpack firing (`jumped`); a hit, a knock-back or a ledge drop never
// does. And the move is no longer an exponential glide (fast at the start): `k` walks 0 -> 1 over `outT` s and back over `inT` s, shaped
// by a smootherstep, so it starts and ends at rest.
const CAMAUTO = { outAfter: .25, inAfter: .45, outT: 2.4, inT: 2.0, airT: 0, gndT: 9, out: false, jumped: false, k: 0, blend: {} };
const camBadge = document.createElement('span');
const cbtn = document.getElementById('cam');
camBadge.style.cssText = 'position:absolute;right:3px;bottom:1px;font:700 10px/1 system-ui,sans-serif;color:#9ff;pointer-events:none'; cbtn.appendChild(camBadge);
function setCam(m, snap = false) { camMode = m; CAMAUTO.out = false; const v = m === 'auto' ? 'close' : m; camTo = CAMS[v]; if (snap) Object.assign(CAM, CAMS[v]); cbtn.classList.toggle('on', m !== 'top'); camBadge.textContent = m === 'auto' ? 'A' : ''; try { localStorage.setItem('santa.cam', m); } catch (e) {} }
let camTo = CAMS[camMode]; setCam(camMode, true);
cbtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); setCam(camMode === 'top' ? 'close' : camMode === 'close' ? 'auto' : 'top'); });
const camF = new THREE.Vector3(0, 0, 1), camR = new THREE.Vector3(-1, 0, 0);
const raycaster = new THREE.Raycaster(), plane = new THREE.Plane();
const wish = new THREE.Vector3(), aimW = new THREE.Vector3(0, 0, 1), moveLocal = new THREE.Vector2();
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();

const _flipPv = new THREE.Vector3(), _flipR = new THREE.Vector3(), _flipQ = new THREE.Quaternion();
// (build 419, his: "the camera's perspective isn't LOW enough, their feet don't look like they're standing on the IMAGE of the platform"): the painted pad's
// deck oval is 474 x 67 px -- height / width .14 = sin(~8 deg): the art looks at its deck from ~8 deg above. The title camera now sees her feet from
// that same angle (its height over the floor = distance x tan 8 deg), so the 3-D floor under her foreshortens like the drawn deck.
// (build 445, his: "in portrait she looks like she's FLOATING above it, the perspective is looking DOWN on her"): portrait's angle to her feet was already 8 deg, but a
// 50 deg lens on a tall screen stretches whatever sits low in the frame (the whole pad, its front face) into a top-down look. The portrait title now uses
// a long lens (pFov) from further back (pBack: the same size on screen) and aims so her feet sit at pFeet of the screen height, still seen from 8 deg.
const SELW = { zoom: (() => { try { const v = parseFloat(localStorage.getItem('santa.tzoom')); return isFinite(v) ? v : 1.25; } catch (e) { return 1.25; } })() /* (build 767, his: 'make the characters on the start screen bigger -- a lot of negative space above her head'): 1.25x closer, perf LOOK > TITLE HERO SIZE */, camH: .95, camP: 2, feet: [.64, .8], wFov: 40, back: 4.8, x: -.5, pBack: 7.9, pFov: 34, pFeet: .62, pitch: 8 * Math.PI / 180, lookY: .9 }; // (build 208) the wide title framing: camera distance / height, look height, her place across the screen (ndc)
try { const t = JSON.parse(localStorage.getItem('santa.tcam') || '{}'); if (isFinite(t.h)) SELW.camH = t.h; if (isFinite(t.p)) SELW.camP = t.p; } catch (e) {} // (474) his own dial (perf panel TITLE CAM)
function update(dt) {
  try { if (typeof shPre === 'function') shPre(); } catch (e) {} /* (12e HOLD SHIELD) her velocity before any hit this frame */
  readInput();
  try { if (typeof arPre === 'function') arPre(); } catch (e) {} /* (09h) RELOAD TAP: ANYWHERE -- a tap during the reload sweep is the attempt, not a jump */
  if (WARMUP.hold && !selecting) { player.grace = Math.max(player.grace || 0, .5); } /* (1059) behind the warm-up: no damage */
  if (selecting || player.kd || player.readyT > 0 || WARMUP.hold) { input.move.set(0, 0); /* readyT: READY... GO! after a respawn (12b) */ input.aiming = input.firing = input.jump = input.roll = input.swing = false; throwReq.set(0, 0, 0); }
  const P = player; P.dtLast = dt;
  try { jetPre(P, dt); } catch (e) { if (!JETV.err) { JETV.err = 1; console.warn('jet', e); } } /* (05q) THE JET: parked in the city; the ride eats the sticks first */
  if (BIKE.on || BIKE.city) { try { bikePre(P, dt); } catch (e) { if (!BIKE.err) { BIKE.err = 1; console.warn('bike', e); } } } /* (05m) ?sb=bike: the ride eats the sticks first; she sits on it */
  gravTick(dt, P); // (build 224/226) the gravity field: off the flat world she moves in the LOCAL frame of the face she is on (00b_gravity). FLAT: returns at once
  if (typeof bcamOwn === 'function' && bcamOwn()) bcamYaw(P, dt); else { const dY = (input.turn || 0) * CTRL.rate * dt * camTurnDir(); camYaw += dY; const R = pads.R; if (R.id !== null) { R.turnT = (R.turnT || 0) + dt; if (R.turnT < SWK.win) R.turnAcc = (R.turnAcc || 0) + dY; else R.turnAcc = 0; } } /* (06 SWK) a young touch's turn is kept on account: a swipe gives it back */ // default: stick right swings the view right; the ⇄ button flips it
  try { dcamTick(dt); } catch (e) {} /* (12) DEATH CAM: down, the view swings to her killer */
  camF.set(Math.sin(camYaw), 0, Math.cos(camYaw)); camR.set(-camF.z, 0, camF.x);
  // world-space wishes from the sticks
  wish.copy(camR).multiplyScalar(input.move.x).addScaledVector(camF, input.move.y);
  gravLock(wish, input.move); // (build 265) a stick held through a cube edge wrap keeps its meaning (00b). FLAT: returns at once
  { const L = wish.length(); if (L > .02 && L < LOCO.minMove) wish.multiplyScalar(LOCO.minMove / L); } // never slower than a real walk
  if (ADS.k > .01) wish.multiplyScalar(1 - (1 - ADS.move) * ADS.k); if (SCOPE.k > .01) wish.multiplyScalar(1 - .6 * scopeE()); /* (build 891) a slow walk down the scope */ // (build 188) she slows a little down the sights
  heroTick(P, dt); /* (916) the hero landing's camera dip + crack decals */
  if (hlTick(P, dt) || P.mstunT > clock) wish.set(0, 0, 0); coverMagnet(P, wish, dt); /* (07e) THE WALL MAGNET: at a wall edge, held against small stick moves */ /* (L) MELEE HITSTUN: caught in a string */ /* (build 438) the HARD LANDING's recovery: the stick held for HLAND.dur s (07b) */
  let aimNow = false; player.aimNow = false;
  if (input.aiming) { aimW.copy(camR).multiplyScalar(input.aim.x).addScaledVector(camF, input.aim.y).normalize(); aimNow = true; }
  if (TPS.on && !selecting) tpsTarget(); // (build 187) where the crosshair really points: a ray from the camera into the world
  if (TPS.on && (input.tpsAim || input.firing) && !input.aiming) { // aim at the crosshair's point (build 187: and SHOOTING counts as aiming)
    { const a = tpsYaw(P); aimW.set(Math.sin(a), 0, Math.cos(a)); aimNow = true; } } /* the camera's flat heading: aiming down no longer swings her body */
  /* (build 864, his: "when you look UP the camera physically goes DOWN ... she starts looking BACKWARDS. Her whole body does 180 degrees"). MEASURED (three.js,
     the TPS camera as built below): with the over-the-shoulder view on and her NOT firing (a gamepad / mouse look), facing fell through to this desktop
     mouse branch -- a ray onto a flat plane at her CHEST. Looking up drops the camera under her chest (from ~3 deg up), and the upward ray meets that plane
     BETWEEN the camera and her, i.e. behind her: facing 159 deg at 11 deg up, 133 deg at the 32 deg limit (tpsYaw stays 1 deg). Now this branch is for the
     plain top-down mouse only (TPS off) and only while the camera is above the plane */
  else if (mouse.active && !TPS.on && !TPS.lock && pads.R.id === null && pads.L.id === null && camera.position.y > P.pos.y + 1.6) {
    raycaster.setFromCamera(new THREE.Vector2(mouse.x / innerWidth * 2 - 1, -(mouse.y / innerHeight) * 2 + 1), camera);
    plane.set(new THREE.Vector3(0, 1, 0), -(P.pos.y + 1.3));
    const hit = raycaster.ray.intersectPlane(plane, _v);
    if (hit) { aimW.set(hit.x - P.pos.x, 0, hit.z - P.pos.z); if (aimW.lengthSq() > .01) { aimW.normalize(); aimNow = true; } }
  }
  P.aimNow = aimNow;
  // facing: the aim when aiming, else where he runs
  let faceYaw = P.yaw;
  // COMBAT FACING: after aiming / shooting he keeps facing that way for COMBAT.hold s, so running between shots stays a STRAFE /
  // backpedal (side + back runs) instead of turning to run where he is going
  if (aimNow) { faceYaw = Math.atan2(aimW.x, aimW.z); P.combatYaw = faceYaw; P.combatT = weapon() in GUNS ? 0 : COMBAT.hold; } // bullet guns: no lingering strafe
  else if (P.combatT > 0 && isGun()) { P.combatT -= dt; faceYaw = P.combatYaw; }
  else { const ok = airTurnOK(P, wish, dt); faceYaw = P.yaw; /* (ROTATE) a swipe frame may have put her yaw back */ if (ok && wish.lengthSq() > .01) faceYaw = Math.atan2(wish.x, wish.z); } /* (build 497) in the air a swipe / flip / dash / the float never turns her: STRAFE (07b AIRFACE) */
  // THE THROW'S STRAFE LOCK (build 470, his: "When you release a grenade toss ... she turns around to FACE THE CAMERA while throwing behind her. It makes
  // no sense. She needs to stay in STRAFE while she completes the throw animation."): from the hold (RB / G / the grenade button) through the whole
  // throw-through she faces the throw, whatever the stick says -- the legs strafe / backpedal under her.
  const nadeLock = QN.held || (P.throwT < THROW.end + .2 && P.throwYaw != null);
  if (nadeLock) faceYaw = QN.held ? (aimNow ? faceYaw : TPS.on ? tpsYaw(P) : P.yaw) : P.throwYaw;
  if (P.rollT > 0) faceYaw = Math.atan2(P.rollDir.x, P.rollDir.z);
  if (P.slideT > 0) faceYaw = Math.atan2(P.slideDir.x, P.slideDir.z);
  if (P.swingT < SWING.dur) faceYaw = Math.atan2(P.swingDir.x, P.swingDir.z);
  if (P.mel) faceYaw = P.mel.h;
  let dy = faceYaw - P.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  P.yaw += dy * (1 - Math.exp(-(P.rollT > 0 ? 30 : aimNow || nadeLock ? MV.face : MV.faceRun) * dt));

  // jump / double jump (a flip) / roll
  if ((input.jump || input.swing) && (P.wrLip || P.wrPrime || P.wr)) wrLip(); /* (build 347) + on any wall run: the flick-up kick */ /* (build 276) at the top of a wall run: right flick up / a jump tap = the LIP POP; then a strike = the primed slam (07b_wallrun) */
  if (input.jump && P.wr && wrKick()) input.jump = false; /* (build 256) on a wall: the jump is the KICK-OFF */
  if (input.jump) P.jumpBuf = MV.buffer;
  if (P.jumpBuf > 0) {
    P.jumpBuf -= dt;
    if (P.grounded || (P.air < MV.coyote && P.jumps === 0)) { if (P.slideT > 0) { P.slideT = 0; P.slideJump = true; } /* (his: "press JUMP before the slide's over ... she's STUCK in a STANDING pose in the air"): the slide ENDS here, its speed carried into the jump */ P.jumpBuf = 0; P.vel.y = JUMPV * AIRHANG.jc; P.grounded = false; P.jumps = 1; P.jumpT = 0; P.air = .1; P.jumpSide = input.jumpSide; P.jumpAt = performance.now(); CAMAUTO.jumped = true; P.bootKick = .22; sfxSet('whoosh', .32, 1.15, 1.35); sfxVoiceJump(); /* (build 648) now and then the hero's light effort (06) */ } // (build 103: the first jump swooshes too, lighter + higher than the flip's)
    else if (P.jumps < 2 && input.jump) { P.jumpBuf = 0; P.vel.y = FLIPV * DJ.k * AIRHANG.jc; /* (build 583) DOUBLE JUMP POWER (07b) */ P.jumps = 2; if (input.jumpHold) sfxSet('whoosh', .32, 1.5, 1.7); else sfxVoiceJump(true); /* (build 648) */ /* (869) a HOLD that became the jet start is not a jump: the boots' ignition, not the jump voice */ CAMAUTO.jumped = true; P.bootKick = .28; P.hlN = 0; P.bjSpent = false; P.bht = 0; P.bjT = 0; P.hoverB = HOVER.budget; /* (build 630) the double jump hands the jet feet a fresh puff */ if (act.tuck) flipStart(wish.lengthSq() > .01 ? wish.clone() : null); if (P.aflip) P.aflip.dj = true; /* (1742 FLIP LOOP) the double jump's flip */ else P.flipT = 0; dodgeFx('air', null); }
  }
  // THE SLIDE TACKLE: keeps his run's direction, fast then easing; golems in its path are knocked down
  if (input.slide && P.grounded && P.slideT <= 0 && P.rollT <= 0 && !P.kd) {
    /* (his: "it goes in whatever direction the camera is facing ... because sometimes you want to go that way"): the LEFT STICK's way (camera-relative) when held,
       else the CAMERA's forward -- from a standstill too, with the full slide speed at once (a burst start: a real tackle) */
    const sd = wish.lengthSq() > .04 ? wish.clone().setY(0).normalize() : SLT.dirMode === 'face' ? new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)) : camF.clone(); /* (1030) no stick: her FACING (SLIDE DIR) */ { P.slideDir.copy(sd); dodgeFx('slide', sd); /* (DODGE FX 2) the kick-up */ { const st = typeof SLDST !== 'undefined' && SLDST.mode !== 'FORWARD' && Math.hypot(P.vel.x, P.vel.z) < 1 ? 0 : 1; P.vel.x = sd.x * slideV() * st; P.vel.z = sd.z * slideV() * st; P.slideStill = !st; } P.yaw = Math.atan2(sd.x, sd.z); P.slideT = SLIDE.dur; P.slideHit = new Set(); P.slideLoss = 0; if (!sfxSlideStart() && !sfxSet("whoosh", .5, .8, .9)) sfxWhoosh(); sfxMeleeVoice('light'); /* (build 564) the slide tackle: a light effort */ } /* (build 388) NEW: the plasma grind (06); OLD: the whoosh */
  }
  input.slide = false;
  if (P.slideT > 0) { P.slideT -= dt;
    slideTackle(P, dt); if (P.slideT <= 0) sfxSlideEnd(); else sfxSlideTick(clamp(Math.hypot(P.vel.x, P.vel.z) / Math.max(1, slideV()), 0, 1), dt); }
  else if (SLSND.src || SLS.v) sfxSlideEnd(); /* (build 811) or the surface bed alone (grind OFF) */ /* (build 388) the grind stops the frame the slide does */ /* (09) THE PLASMA SLIDE: the hits + the bow wave / streak / sparks / grid wake (build 230: in the world) */
  P.frollT = Math.max(0, P.frollT - dt * (1 + Math.min(1, wish.length()) * FROLL.hurry)); P.hitT = Math.max(0, P.hitT - dt); // pushing on: the roll plays faster
  if (!P.grounded || input.slide) P.frollT = 0; // (his, build 68: "I jump before the roll is over and it still looks like I'm on the ground in the air")
  P.stillT = (P.grounded && wish.lengthSq() < .01 && !aimNow && !input.firing && !swinging()) ? P.stillT + dt : 0;
  if (input.roll && jdTry(P)) { input.roll = false; input.rollQ = 0; } /* (build 406) FLOATING (the shooting hang / the held-jump hover): the left flick is the JET DASH (07b), not a flip */
  const skFoot = !!(P.sk && P.sk.gnd && typeof SKGD !== 'undefined' && SKGD.mode === 'FOOT'); /* (1738, Colin: ground swipes on skates = EXACTLY the on-foot dodges, her rolling momentum carried) */
  if (input.roll && act.tuck && !P.kd && (!P.sk || skFoot) /* (1669) on skates the flick is the skate DODGE (05z) -- in the air; on the ground (SKATE GROUND DODGE: ON-FOOT SET) this evade */ && (!P.grounded || P.aimNow || input.firing)) { /* (1738) the same rule on skates: aiming / firing = the evade flip, else the roll below */
    if (skFoot) { P.evadeCarry = (P.evadeCarry || new THREE.Vector3()).set(P.sk.v.x, 0, P.sk.v.z); P.vel.copy(P.sk.v); P.skEvade = true; } else if (P.evadeCarry) P.evadeCarry.set(0, 0, 0); // the flips take the left flick in the air, and on the ground while aiming
    const d = new THREE.Vector3();
    if (input.rollDir.lengthSq() > 0) d.copy(camR).multiplyScalar(input.rollDir.x).addScaledVector(camF, input.rollDir.y); else if (wish.lengthSq() > .01) d.copy(wish);
    // (build 167, his: "the big robot is faster than you -- the flip IS her dodge... the backflip doesn't get any distance"): the EVADE. Any left
    // flick while aiming / shooting launches a flip that CARRIES: EVADE.h m/s along the flick for its flight (~6.5 m on the ground), and the
    // stick's air control cannot drag it back; in the air it is a burst too (once per airtime). With no direction it is a backflip away.
    // (build 446, his: "If you jump and just push B she does a backflip that LAUNCHES BACKWARDS ... with no direction she shouldn't move backwards. She should
    // just do a normal flip IN PLACE"): a NEUTRAL dodge in the air is a FRONT flip with no carry -- her own momentum kept, nothing added sideways (the
    // little pop up as any air flip); on the ground the neutral evade is still the backflip away
    if (d.lengthSq() < .01 && !P.grounded) { if (!P.flipPop) { P.vel.y = Math.max(P.vel.y, AFLIP.pop); P.flipPop = true; } flipStart(null); input.roll = false; dodgeFx("flip", null); fwcFlick(P, _v.set(Math.sin(P.yaw), 0, Math.cos(P.yaw))); } /* (941) a neutral / up flick: toward where she faces */
    else { if (d.lengthSq() < .01) d.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); d.setY(0).normalize();
    if (P.grounded) { P.vel.y = EVADE.v; P.grounded = false; P.jumps = 1; P.air = .1; P.jumpT = 9; P.evadeT = EVADE.t; P.evadeH = 0; }
    else if (AIRSW.mode === 'FLIP') { if (!P.flipPop) { P.vel.y = Math.max(P.vel.y, AFLIP.pop); P.flipPop = true; } airSwipeCarry(P); } /* (07b JET FEET SWIPE) every air swipe: the flip + the dash push */
    else if (!P.flipPop) { P.vel.y = Math.max(P.vel.y, AFLIP.pop); P.flipPop = true; P.evadeT = EVADE.t * .7; P.evadeH = 0; }
    if (P.evadeT > 0) { const H = P.evadeH || EVADE.h; P.evadeDir = (P.evadeDir || new THREE.Vector3()).copy(d); P.vel.x = d.x * H + (P.skEvade && P.evadeCarry ? P.evadeCarry.x : 0); P.vel.z = d.z * H + (P.skEvade && P.evadeCarry ? P.evadeCarry.z : 0); sfxSet('whoosh', .5, .9, 1.05); }
    flipStart(d.lengthSq() > .01 ? d : null); input.roll = false; dodgeFx('flip', d); if (!P.grounded) fwcFlick(P, d); } /* (941) FLIP WALL CATCH: a flip at a wall (07b) */
  }
  if (input.roll && skFoot && P.rollT <= 0) { P.evadeCarry = (P.evadeCarry || new THREE.Vector3()).set(P.sk.v.x, 0, P.sk.v.z); P.vel.copy(P.sk.v); P.skEvade = true; } /* (1738) the on-foot ground ROLL on skates: her momentum carried */
  if (input.roll && P.rollT <= 0 && P.dashes < (P.grounded ? 9 : 1) && (!P.sk || skFoot) /* (1719: on skates every left flick, ground or air, is the skate's directional dodge flip, 05z) */ /* (1712) on skates in the air the flick is the skate's directional DODGE FLIP (05z); this roll ate it first */) {
    if (!P.grounded) { P.dashes++; P.vel.y = Math.max(P.vel.y, 3); }
    let d = new THREE.Vector3();
    if (input.rollDir.lengthSq() > 0) d.copy(camR).multiplyScalar(input.rollDir.x).addScaledVector(camF, input.rollDir.y);
    else if (wish.lengthSq() > .01) d.copy(wish); else d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    if (bdTry(P, d.clone())) { input.roll = false; } else { /* (build 552) the forward flick on the ground = the BOOT DASH (07b) */
    P.rollDir.copy(d.normalize()); P.rollT = ROLLT; input.roll = false; sfxSet('whoosh', .45, .95, 1.1); dodgeFx('roll', P.rollDir); }
  }
  // THE SLAM (his, build 64: "the slam from Korajin on the right stick when you swipe down in the air"): she drives straight down, the
  // pickaxe raised over her head; on touchdown a shockwave -- golems in SLAM.R take 2 and are thrown, barrels light, a crater opens in
  // the blocks under her -- and the pickaxe comes down through it
  // KORAJIN'S SHAPE (his SLAM): a dead stop for SLAM.hang s (the wind-up), then DRIVEN at the ground; his overhead (weapon_melee_finish ->
  // 'slam') is compressed so its blow lands on the predicted touchdown, then plays its follow-through on the ground
  if (input.slam) { input.slam = false; if (!P.grounded && !P.kd && !P.slam && model) {
    const h = Math.max(.3, P.pos.y - floorBelow(P.pos.x, P.pos.z, P.pos.y + .1)), tf = (-SLAM.v + Math.sqrt(SLAM.v * SLAM.v + 2 * GRAV * h)) / GRAV;
    P.slam = { t: 0, T: SLAM.hang + tf, h, y0: P.pos.y }; P.aflip = null; P.vel.set(P.vel.x * .3, 0, P.vel.z * .3); P.flipT = 9; P.jumpT = 9; sfxWhoosh(); sfxMeleeVoice('light'); /* (build 564) the air slam: a light effort */ } }
  if (P.slam && !P.grounded) { P.slam.t += dt; if (P.slam.t < SLAM.hang) P.vel.set(0, 0, 0); else P.vel.y = Math.min(P.vel.y, -SLAM.v); slamCarve(P, dt);
    if (!SLB.on && !GF.local && P.vel.y < 0) { const f = floorBelow(P.pos.x, P.pos.z, P.pos.y + .05); if (P.pos.y + P.vel.y * dt < f - .03) P.vel.y = Math.min(-.5, (f - .03 - P.pos.y) / dt); } } /* (build 891) no slam step ever passes the first surface below (24 m/s at a slow frame is > a .5 m slab): it lands ON the roof */ /* (build 675) SLAM BREAKS BLOCKS: the column under her breaks (09) */
  P.slamAfter = Math.max(0, (P.slamAfter || 0) - dt);
  // the pickaxe: a right-stick flick swings it that way; a second flick near the end of a swing chains the other swing
  if (input.fist && !selecting && weapon() === 'none' && model && !P.kd && P.rollT <= 0 && P.slideT <= 0 && !(P.mel && !P.mel.sm)) smashGo(null, aimNow); /* (build 474) UNARMED: the trigger = the SMASH chain (06 input.fist) */
  if (input.swing && (MEL.style !== 'PICK' || SMASH.on) && P.rollT <= 0 && meleeGo(input.swingDir, aimNow)) input.swing = false; // (a character without the clips keeps the pickaxe)
  meleeTick(dt);
  if (input.swing && P.rollT <= 0 && P.swingT > SWING.dur - SWING.chain) {
    const d = new THREE.Vector3();
    if (input.swingDir.lengthSq() > 0) d.copy(camR).multiplyScalar(input.swingDir.x).addScaledVector(camF, input.swingDir.y);
    else if (aimNow) d.copy(aimW); else d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    P.swingDir.copy(d.normalize()); P.swingN = P.swingT < SWING.dur + .35 ? P.swingN + 1 : 0; P.swingT = 0; P.swingHit = false;
    input.swing = false; sfxWhoosh();
  }
  input.swingQ -= dt; if (input.swingQ <= 0) input.swing = false;
  P.swingT += dt;
  if (!P.swingHit && P.swingT >= (P.swingN % 2 ? SWING.hitSweep : SWING.hitChop)) { P.swingHit = true; pickHit(P.swingN % 2 === 1); }
  input.jump = false; input.jumpHold = false; input.rollQ -= dt; if (input.rollQ <= 0) input.roll = false; // a flick during a dash waits a moment instead of vanishing

  // horizontal velocity
  const target = wish.clone().multiplyScalar(P.swingT < SWING.dur ? RUN * .3 : RUN * (1 + ((sprintK(P, wish, dt), P.sprintMul || BOOST.sprint) - 1) * (P.sprintK || 0) ** 2 * (3 - 2 * (P.sprintK || 0)))); /* (build 552) the SPRINT after a boot dash (07b) */
  if (P.swingT < SWING.dur && P.grounded) target.addScaledVector(P.swingDir, P.swingT < .3 ? 3.5 : 0); // a step into the swing
  // the left-flick DODGE (his, build 133: "it's kind of short, hard to really get out of the way"): ~3.5 m -> ~5.4 m. Same .5 s roll, so the
  // clip timing holds: a harder push (`v`) that also keeps more of its speed at the end (`floor`).
  if (P.rollT > 0) { P.rollT -= dt; target.copy(P.rollDir).multiplyScalar(DODGE.v * Math.max(DODGE.floor, P.rollT / ROLLT)); if (P.skEvade && P.evadeCarry) target.add(P.evadeCarry);  if (P.aflip && P.aflip.groll && P.aflip.gv) target.copy(P.aflip.gv); /* (05zt LAND ROLL) the ground roll keeps HER speed, not the dodge's */ }
  /* (build 552, his: "she slides and then has to finish the animation, and it slows her progression. Clip the end of the animation and blend back into
     running so she doesn't stop"): with the stick held, the slide ENDS the moment its travel falls to run speed -- the recovery tail is cut, she
     carries the speed she has (never under RUN) straight into the run, the clip cross-fading to the run (08's blend); no stick: the tail plays as before */
  if (P.slideT > 0 && P.grounded && wish.lengthSq() > .16 && slideV() * Math.max(.15, P.slideT / SLIDE.dur) <= RUN * 1.02) { const sp = Math.max(RUN, Math.hypot(P.vel.x, P.vel.z));
    P.slideT = 0; sfxSlideEnd(); const w = wish.clone().setY(0).normalize(), d = P.slideDir.clone().lerp(w, .5).normalize(); P.vel.x = d.x * sp; P.vel.z = d.z * sp; P.pushT = MV.pushT; }
  if (bdTick(P, dt)) {} /* (build 552) the BOOT DASH owns her velocity for its .3 s (07b) */
  else if (P.slideT > 0) { const k = Math.max(.15, P.slideT / SLIDE.dur) * (1 - (P.slideLoss || 0)) * (P.slideStill ? 0 : 1); /* (1700 SLIDE FROM STILL: IN PLACE) */ /* (build 617) each block the tunnel broke costs a little (09 SLT.loss) */ P.vel.x = damp(P.vel.x, P.slideDir.x * slideV() * k, 20, dt); P.vel.z = damp(P.vel.z, P.slideDir.z * slideV() * k, 20, dt); }
  else if (P.rollT > 0) { P.vel.x = damp(P.vel.x, target.x, 30, dt); P.vel.z = damp(P.vel.z, target.z, 30, dt); }
  else if (P.evadeT > 0 && !P.grounded) { P.evadeT -= dt; if (P.evadeT <= 0 && P.evadeH) { P.vel.x *= AIRSW.endKeep; P.vel.z *= AIRSW.endKeep; P.evadeH = 0; } /* (07b JET FEET SWIPE) the push settles */ const k = Math.max(.75, P.evadeT / EVADE.t), H = P.evadeH || EVADE.h; const cx = P.skEvade && P.evadeCarry ? P.evadeCarry.x : 0, cz = P.skEvade && P.evadeCarry ? P.evadeCarry.z : 0; P.vel.x = damp(P.vel.x, P.evadeDir.x * H * k + cx, 25, dt); P.vel.z = damp(P.vel.z, P.evadeDir.z * H * k + cz, 25, dt); } // (build 167) the evade carries
  else {
    const asking = target.lengthSq() > .01;
    P.pushT = asking ? P.pushT + dt : 0;
    const gather = MV.push0 + (1 - MV.push0) * clamp(P.pushT / MV.pushT, 0, 1);
    const air = !P.grounded, blast = P.blastT > 0;
    const csk = !air && typeof cskOn === 'function' && cskOn() && !P.mel && !(P.swingT < SWING.dur); if (csk) { cskState(P, wish); if (asking) target.copy(wish).setY(0).multiplyScalar(CSK.max); } /* (05z 1744 CITY SKATES) a skate's ground velocity: top speed CSK.max, a push, a long coast, a soft grip */
    const acc = csk ? (asking ? (P.vel.x * target.x + P.vel.z * target.z < 0 ? CSK.brake : CSK.acc) : CSK.coast) : air ? (P.rktSteer || P.dlaunch ? 0 : blast ? MV.airAcc * .25 : JET.on ? MV.airAcc * 1.4 : MV.airAcc) : (asking ? MV.acc * gather : MV.drag);   /* (rocket aim) the rise steers by its own curve (05g rktSteer), no strafe */
    if (air && !asking && !P.rktSteer && !P.dlaunch) { const f = Math.exp(-MV.airDrag * dt); P.vel.x *= f; P.vel.z *= f; }
    else { // step the velocity toward the target by at most acc * dt
      if (air && P.dlaunch) {} else { /* (05g DIRECTIONAL LAUNCH) the arc is the arc: no air control, no air drag until she lands */ const dx = target.x - P.vel.x, dz = target.z - P.vel.z, dl = Math.hypot(dx, dz), st = acc * dt;
      if (dl <= st) { P.vel.x = target.x; P.vel.z = target.z; } else { P.vel.x += dx / dl * st; P.vel.z += dz / dl * st; } }
    }
    if (!air && asking && (target.x * target.x + target.z * target.z) > 1e-8) { // GRIP: kill the sideways part   /* (2020) never on a zero target: tl 0 made her velocity NaN (seen after a skate land roll: she vanished) */
      const tl = Math.hypot(target.x, target.z), ux = target.x / tl, uz = target.z / tl, along = P.vel.x * ux + P.vel.z * uz;
      const sx = P.vel.x - ux * along, sz = P.vel.z - uz * along, f = Math.exp(-(csk ? CSK.grip : MV.grip) * dt);
      P.vel.x = ux * along + sx * f; P.vel.z = uz * along + sz * f;
    }
  }
  if (P.mel) meleeVel(dt);
  P.blastT -= dt;
  if (!wrTick(dt)) P.vel.y -= GRAV * dt * gravMul(P.vel.y < 0 && !JET.on ? MV.fallK : 1) * airGravK(P); /* (build 614) x the apex hang + the boots' eased gravity share (07b) */ // (build 244) gravMul: the world's strength (the cube floats), FLAT exactly as before
  // THE AIR HANG (build 156, his: "in Korajin, charging an attack or shooting the bow in the air he floats -- still falling, just much slower...
  // little boosters on the bottom of her shoes"): in the air, while she AIMS / SHOOTS or is mid-swing, her fall is capped at HOVER.fall m/s
  // (eased in, a rise is never cut) for HOVER.budget s per airtime -- a hang, not flight. Her BOOT JETS fire under her feet while it holds,
  // and kick on every jump / double jump (bootFx).
  // (build 404, his: "if you press and HOLD the jump, she should do that thing where her JETS come out of her FEET ... she floats down"): the jump
  // HELD in the air -- the same holds the jetpack reads (a touch press begun in the air held past JETHOLD, Space, the pad's A held) -- is the same
  // hang when there is no jetpack fuel to burn (with fuel the held jump is still the jetpack); it shares the shooting hang's budget
  /* (build 594, his: "when you hold, it should do the dip it did, where the jet feet kick in AFTER the flip has concluded"): a held jump first FINISHES the
     double-jump flip (forward, at HCATCH.finRate), and only then do the boots catch her -- the small dip is back; the hold = the double jump on touch stays */
  /* (build 601, his: "I was WRONG; that's bad"): 594's wait-for-the-flip is gone -- the held jump catches AT ONCE (HCATCH.delay 0) and the flip plays out
     on top, finished forward (09 flipFinish, which now always completes at least one whole turn), then the HOVER LIFT (07b hoverLift) */
  const holdRaw = !P.grounded && JET.fuel <= 0 && (hoverHeldNow() || (keys.Space && P.air > .3) || (TPS.pad && padHoverHeld() && P.air > .3)); bootRepress(P, holdRaw); /* (build 626) a new hold after the boots died out (07b) */ P.skJet = !!P.sk && !P.grounded && (skJetHeldNow() || (keys.Space && P.air > .3) || (TPS.pad && padHoverHeld() && P.air > .3)); /* (1635, Colin: 'on rollerblades the jet feet work like Rocket League') ON SKATES the jet-feet hold = the BOOST (05z), not the hover */
  const holdJ = holdRaw && !P.bjSpent /* (build 607) SUBTLE boots die out (07b bootTick) */; /* (build 583) the hover catches after HCATCH.delay, not JETHOLD (06) */
  const vyIn = P.vel.y; /* (869) JET CATCH: her vy after gravity, before the boots / hover / jetpack touch it */
  { const want = !P.sk && !P.grounded && !P.kd && !JET.on && (input.firing || P.fireCd > -.3 || airNadeHang() /* (build 715) the held AIR BOMB: the shooting hang on her jet feet (09) */ || (input.aiming && !TPS.on) || (ADS.on && GP.conn && isGun()) /* (Colin, Dec 16) pad LT aim in the air = her jet feet, like RT */ || (!!P.mel && !P.mel.dive && !(P.mel.vyAim < 0)) || holdJ) /* (ONE MELEE AIM) a strike DIVING onto a target below is not held up */ /* (build 187, his: "the glide happened even when I wasn't shooting, just holding a weapon" -- P.holdUp is true whenever the RPG rides the shoulder) */ && (P.hoverB ?? HOVER.budget) > 0;
    if (P.grounded) P.hoverB = HOVER.budget; else if (want) P.hoverB = (P.hoverB ?? HOVER.budget) - dt;
    P.hoverK = damp(P.hoverK || 0, want ? 1 : 0, 9, dt);
    if (want && !P.hoverOn && P.vel.y < -1) { jcStart(P); P.bootKick = .25; if (holdJ) sfxSet('whoosh', .3, 1.6, 1.85); } /* (869) no snap to -.5 any more: JET CATCH brakes the fall (below) */ /* (build 583) + the catch's jet kick */ // the boots CATCH her: the fall stops, then the slow sink
    if (holdJ && want && P.aflip && !(P.aflip.dj && typeof FLIPLOOP !== 'undefined' && FLIPLOOP.mode === 'LAND')) flipFinish(); /* (1742) the double-jump flip keeps looping through the held-jump hover */ /* (build 411) a held-jump hover ends any flip -- (build 436) FINISHED forward, never unwound (09 flipFinish) */
    P.hoverOn = want;
    /* (build 614) the shooting hang's cap (not the held jump's boots, 07b bootTick): eased in at HOVER.grip, never a hard vel = -fall */
    if (want && !holdJ && !P.jetHov && P.vel.y < 0) P.vel.y += (-HOVER.fall - P.vel.y) * P.hoverK * (1 - Math.exp(-8 * dt)); /* (build 616) the SHOOTING hang: her gravity eased out (07b bootTick, P.bgm) and her fall drawn to -HOVER.fall -- a rise is never cut; on release gravity eases back in */
    if (want && airNadeHang() && !P.jetHov && P.vel.y > 0) P.vel.y *= Math.exp(-7 * dt);
    else if (want && !holdJ && !P.jetHov && !JET.on && P.vel.y > 0) P.vel.y *= Math.exp(-4.5 * dt); /* (build 774) the SHOOTING hang only HOLDS her: with her gravity eased out a jump's rise never ended -- anything that kept the hang on (771: the MG's pinned fireCd) floated her up at +6 m/s for good. Her upward speed now bleeds off (half-life ~.15 s): a jump while shooting still lifts a little, then she hangs */ /* (build 730) the held AIR BOMB after a double jump kept RISING (gravity eased out, the rise never cut, 3.4 -> 10 m): its upward speed now bleeds off so she settles into the hang */
    P.hoverHoldT = 0; bootTick(P, holdJ, want, dt); hovDbg(P, holdRaw, holdJ, want, dt); } /* (build 614) the held jump's boots: lift, LEVEL hold, sink, die-out -- all eased (07b bootTick) */
  // JETPACK: hold the JET button (or Space in the air) -- thrust while there is fuel
  // never while KNOCKED DOWN: a thumb held through the blast read as a jet hold and burnt the whole tank mid-flight (build 45)
  const jetHold = (jetHeldNow() || (keys.Space && P.air > .3) || (TPS.pad && padJetHeld() && P.air > .3)) && !P.grounded && !P.kd && JET.fuel > 0 && P.rollT <= 0;
  /* (build 648, his: "with the JETPACK you can't shoot in the air without jetpacking"): JETSHOOT (07b, perf switch): holding the jetpack while SHOOTING / aiming
     (the thumb off centre) she stops climbing and HOVERS where she is on her JET FEET -- no fuel burnt, the boots' flames, gravity off; thumb back to centre
     (still held) = the jetpack climbs again. Only with fuel, so the jet feet on their own (no jetpack) are untouched */
  const jetHov = (JETSHOOT.on && jetHold && (input.firing || input.aiming || input.tpsAim || input.downShot || RF.dsHold || P.fireCd > -.15)) || airNadeHov(); /* (build 715) + the AIR BOMB's held drop aim: the same hover (09 AIRNADE) */
  const jetOn = jetHold && !jetHov;
  if (jetHov) { P.vel.y += (0 - P.vel.y) * (1 - Math.exp(-JETSHOOT.rate * dt)); P.bgm = 0; P.bootKick = Math.max(P.bootKick || 0, .2); P.air = Math.max(P.air, .2); if (P.aflip) flipFinish(); }
  P.jetHov = jetHov;
  if (jetOn) { if (P.aflip) flipFinish(); /* (build 436) the jetpack: always on her feet -- a flip in progress finishes forward first (09) */
    P.vel.y = Math.min(JET.cap, P.vel.y + (JET.thrust + (P.jcT >= 0 && (P.jcPrev ?? P.vel.y) < -.6 ? JET.catchA : 0)) * dt); P.grounded = false; /* (1054, his: "use the jetpack again, it ignites but you just follow the ground") falling: the catch thrust stops the fall (eased by jcTick), then the same full-thrust climb as a first press */ P.air = Math.max(P.air, .2);
    JET.fuel = Math.max(0, JET.fuel - dt); jetFlame(dt);
  }
  if ((jetOn || jetHov) && !P.jcWas && P.vel.y < -1) jcStart(P); P.jcWas = jetOn || jetHov; /* (869) the jetpack lighting / its hover while falling: the same eased catch */
  jcTick(P, vyIn, holdJ || jetOn || jetHov || !!P.hoverOn, dt);
  JET.on = jetOn; if (jetOn) CAMAUTO.jumped = true; jetSound(jetOn, dt); // (build 174) the jet roar
  // move, one axis at a time
  const wasGrounded = P.grounded; P.wasGnd = wasGrounded; /* (05z 1738: the skate evade's landing test) */ const snapY0 = P.pos.y, snapV0 = P.vel.y; // (build 285) the SNAP watch (below)
  P.grounded = false;
  const onRail = grTick(P, dt) || (typeof bladeStep === 'function' && bladeStep(P, dt, wish)) /* (05z) ON BLADES: the skate model places her */ || (typeof arnRide === 'function' && arnRide(P, dt, wish)); /* (955) RAIL GRINDING (07c, ?sb=grind): on a rail it places her, so the axis moves are skipped */
  if (!onRail && !P.sk) try { crashSmashFoot(P, dt); } catch (e) {}   /* (2042) the WRECKING BALL on foot / in a melee strike (09) */
  if (!onRail && moveAxis('x', P.vel.x * dt)) { wrHit('x', P.vel.x, wasGrounded); P.vel.x = 0; } /* (build 256) wrHit: a face hit at speed starts a WALL RUN */
  if (!onRail && moveAxis('z', P.vel.z * dt)) { wrHit('z', P.vel.z, wasGrounded); P.vel.z = 0; }
  if (onRail) {}
  else if (P.pos.y + P.vel.y * dt <= (P.ugF = ugFloor(P.pos.x, P.pos.z, P.pos.y)) && !voxDeep()) { P.pos.y = P.ugF; /* (958) ugFloor: 0, or the tunnel floor over a manhole / below the street (01b) */ /* (build 252) voxDeep: on the voxel planet the grid is the floor, she can dig below the face (02b) */ if (P.vel.y < 0) { P.vel.y = 0; P.grounded = true; } }
  else if (moveAxis('y', P.vel.y * dt)) { if (P.vel.y < 0) P.grounded = true; P.vel.y = 0; }
  if (!onRail && typeof slideRamp === 'function') try { slideRamp(P, dt); } catch (e) {}   /* (05m) SLIDE OFF A JUMP: the slide rides a ramp face + launches off its lip */
  if (CON.on) conPush(P); /* (05za) the Construct's rotated blocks + its round wall */
  // stick to the floor when walking off small drops
  if (!P.grounded && wasGrounded && P.vel.y <= 0) { overlaps(P.pos.x - HALF, P.pos.y - .12, P.pos.z - HALF, P.pos.x + HALF, P.pos.y, P.pos.z + HALF, OV); if (OV.length || (P.pos.y < ugFloor(P.pos.x, P.pos.z, P.pos.y) + .12 && !voxDeep())) { P.grounded = true; } }
  /* (1378, his: the slam stopped on the first floor it met) landing ON BLOCKS mid-slam with SLAM BREAKS BLOCKS on: they go and she keeps driving down (09 slamDig) --
     the slam ends only on the street / a static floor / nothing left to break */
  if (P.grounded && P.slam && typeof slamDig === 'function' && slamDig(P)) { P.grounded = false; P.vel.y = Math.min(P.vel.y, -SLAM.v); }
  if (P.grounded && P.slam) { const sh = Math.max(P.slam.h, (P.slam.y0 ?? P.pos.y) - P.pos.y); P.slam = false; slamCarveEnd(); /* (build 675) the real drop (a crush-down through a building counts it all) */ slamImpact(P.pos.clone(), sh); /* (build 238) from her frame: slamImpact digs along her down */
    if (act.slam) P.slamAfter = SLAM.after; // her own overhead: its follow-through plays on the ground
    else { P.swingDir.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); P.swingT = Math.max(0, SWING.hitChop - .06); P.swingHit = false; P.swingN = 0; } }
  else if (P.grounded && !wasGrounded && !P.kd && (((P.dropPeak || 0) >= (HERO.on ? HERO.h : HLAND.h) && (P.lastVy || 0) < HLAND.vMin) || (P.lastVy || 0) < HLAND.v)) (P.sk && typeof skBigLand === 'function' && skBigLand(P, clamp(((P.dropPeak || 0) - (HERO.on ? HERO.h : HLAND.h)) / (HLAND.hiH - (HERO.on ? HERO.h : HLAND.h)), 0, 1))) || hlStart(P, clamp(((P.dropPeak || 0) - (HERO.on ? HERO.h : HLAND.h)) / (HLAND.hiH - (HERO.on ? HERO.h : HLAND.h)), 0, 1)); /* (916) from HERO.h (LANDING HEIGHT) */ /* (build 438) a BIG drop: the superhero impact (07b) -- not the fall roll */
  else if (P.grounded && !wasGrounded && (P.lastVy || 0) < FROLL.at && !P.kd && act.fallroll && !P.sk && !(typeof cskOn === 'function' && cskOn())) P.frollT = FROLL.dur; /* (1852) never on skates: a clean feet-first landing there is the SKATE LAND BEND (05z), not the on-foot fall roll (it laid her flat after a 7 m drop) */
  if (P.grounded && !wasGrounded && P.air > .15) { const hd = 1 + heftK() * HEFT.land.dip; P.dip = Math.min(LEAN.dipMax * hd, Math.abs(P.lastVy || 0) * LEAN.dip * hd); } /* (HEFT) a heavy hero sinks deeper into a landing */
  if (P.grounded && !wasGrounded && !P.kd && (P.lastVy || 0) < HARD.at) { // a HARD LANDING: dust thrown out, a shake, a ground thud, scaled by the drop
    const k = clamp(((P.lastVy || 0) - HARD.at) / (HARD.big - HARD.at), 0, 1), hk = heftK(), nd = (8 + k * 10) * (1 + hk * HEFT.land.dust); /* (HEFT) more dust, a lower louder thud, a small thump */
    gravFx(() => { /* (build 235) her local frame -> the world */
    for (let q = 0; q < nd; q++) { const a = q / nd * 6.283; puff(P.pos.clone().setY(P.pos.y + .1), new THREE.Vector3(Math.sin(a) * rand(2.5, 5) * (.6 + k), rand(.2, .8), Math.cos(a) * rand(2.5, 5) * (.6 + k)), rand(.45, .75), .2, .7 + k * .5, 0xcfc4b0, 0x8a8174, false, .55, 3); }
    /* (build 594, his: "when you jump and fall to the ground, the camera JOLTS at the ground ... right as you're about to hit the ground"): EVERY landing faster than
       HARD.at (11 m/s) shook the camera -- a plain jump lands at ~13.5 m/s (shake .18), a double at ~19 (shake .3): a random jolt on every touchdown. Now the
       shake is only for a BIG drop (6 m+ above the floor, P.dropPeak), and subtle; the dust + thud stay */
    if ((P.dropPeak || 0) >= CAMDROP.high) shake = Math.max(shake, .05 + k * .12); sfxSet('land', (.45 + k * .45) * (1 + hk * HEFT.land.vol), (1 - k * .2) * (1 - hk * HEFT.land.pitch), (1.1 - k * .2) * (1 - hk * HEFT.land.pitch)); if (hk && HEFT.cam) shake = Math.max(shake, HEFT.land.shake * hk * (.5 + k)); sfxVoiceLand(k); /* (870) */ try { sfxStep(P.pos.x, P.pos.y, P.pos.z, .6 + k * .5, true, 1 - hk * HEFT.land.pitch); } catch (e) {} /* (build 807) + the surface's own plant (05 sfxStep) */ if (k > .5 - .3 * hk) groundFx(P.pos, 'land', Math.max(k, .5 * hk)); });
  }
  if (!P.grounded) P.lastVy = P.vel.y;
  gravSnapCheck(P, snapY0, snapV0, dt); // (build 285, his: "jump off a ledge, it goes, then SNAPS to the ground") a drop faster than her fall: logged with what she was doing
  if (P.grounded) { if (!wasGrounded && P.air > .25) P.landT = 0; P.air = 0; P.jumps = 0; P.dashes = 0; P.jumpSide = null; P.flipPop = false; } else P.air += dt;
  flipStep(dt);
  P.jumpT += dt; P.flipT += dt; P.landT += dt;
  if (P.pos.y < -20) { P.pos.set(SLICE.spawn[0], 4, SLICE.spawn[2]); P.vel.set(0, 0, 0); GF.tpTag = 'fall rescue'; }
  // (build 613) an aimed pad's second half: near the top of the throw, the push ACROSS that lands her on its target (air drag MV.airDrag accounted)
  if (P.padTo) { if (P.grounded) P.padTo = null; else if (P.vel.y < 1.5) { const T = P.padTo, t = Math.sqrt(2 * Math.max(.2, P.pos.y - T[1]) / (GRAV * MV.fallK)) + .05, k = MV.airDrag, f = k / (1 - Math.exp(-k * t));
      P.vel.x = (T[0] - P.pos.x) * f; P.vel.z = (T[2] - P.pos.z) * f; P.padTo = null; } }
  // the slice's JUMP PAD: standing on it throws him up beside the tower (onto the 8 m lookout)
  for (const pd of SL.pads) if (!pd.off && P.grounded && !P.kd && P.pos.x > pd.x0 && P.pos.x < pd.x1 && P.pos.z > pd.z0 && P.pos.z < pd.z1 && Math.abs(P.pos.y - pd.top) < .2) {
    P.vel.y = SLICE.padV; P.padTo = null;
    /* (Dec 3, his: "the jump pad under the rotating ring shoots you up just barely, not quite high enough -- you go back down through it") a pad under the
       ARRIVAL platform throws her to clear its top by 1.6 m: straight up when the deck is right above, else aimed across onto the nearest deck cell within 3 m */
    if (!pd.to && PADRING.on && typeof arrTopAt === 'function' && ARR.hf) { let best = null, bd = 1e9; const t0 = arrTopAt(P.pos.x, P.pos.z);
      if (t0 > pd.top + 1) best = [P.pos.x, t0, P.pos.z]; else for (let r = .75; r <= 3; r += .75) for (let a = 0; a < 16; a++) { const x = P.pos.x + Math.cos(a * Math.PI / 8) * r, z = P.pos.z + Math.sin(a * Math.PI / 8) * r, t = arrTopAt(x, z); if (t > pd.top + 1 && r < bd) { bd = r; best = [x, t, z]; } }
      if (best) { P.vel.y = Math.max(SLICE.padV, Math.sqrt(2 * GRAV * (best[1] - pd.top + 1.6))); if (best[0] !== P.pos.x || best[2] !== P.pos.z) { P.vel.x = P.vel.z = 0; P.padTo = best; } } }
    if (pd.to) { P.vel.y = Math.sqrt(2 * GRAV * Math.max(1, pd.to[1] - pd.top + 1.4)); P.vel.x = P.vel.z = 0; P.padTo = pd.to; }   /* (build 613) an AIMED pad (the hub's): straight up to clear the next top by 1.4 m, then (below) across onto it */
    P.grounded = false; P.jumps = 1; P.air = .1; P.jumpT = 0; P.flipT = 0; sfxSet('whoosh', .7, .7, .8); /* (build 329) the pad: an air rush, not the rocket */
    for (let q = 0; q < 10; q++) puff(new THREE.Vector3(P.pos.x + rand(-.4, .4), pd.top + .05, P.pos.z + rand(-.4, .4)), new THREE.Vector3(rand(-1, 1), rand(3, 7), rand(-1, 1)), rand(.2, .4), .08, .02, 0xeafff6, 0x50ffc0, true, 1, 1.5);
  }
  SL.tick(clock, dt);

  // fire
  P.fireCd -= dt;
  const muzzle = new THREE.Vector3();
  const GD = GUNS[weapon()], gdo = isPis() ? pistol : LONG[weapon()] && longGun;
  if (input.downShot && GD && gdo && P.fireCd <= 0 && P.rollT <= 0 && !P.kd && model) { // a bullet gun straight DOWN: no lift, the body bends over it
    P.fireCd = GD.cd; P.recoil = GD.kick; P.downT = DOWN.pose; gdo.updateMatrixWorld(true);
    muzzle.copy(isPis() ? PISTOL.muzzle : LONG[weapon()].muzzle).applyMatrix4(gdo.matrixWorld);
    if (gdo !== pistolL && muzzleFlash.parent !== gdo) gdo.add(muzzleFlash);
    fireBullet(muzzle, dsAssist(muzzle, gravDir(new THREE.Vector3(rand(-1, 1) * GD.spread, -1, rand(-1, 1) * GD.spread).normalize()), GD), GD); /* (build 743) the DOWN-SHOT ASSIST: bent toward a target under her (09 DSA) */ pads.R.pend = null; if (RF.dsPend > 0) { RF.dsPend = 0; RF.downRelT = performance.now(); } /* (build 837) one released down-shot */
  } else if (input.downShot && weapon() === 'rpg' && P.fireCd <= 0 && P.rollT <= 0 && !P.kd && model) { // straight DOWN under him: the blast throws him up
    P.fireCd = DOWN.cd; P.recoil = 1; P.downT = DOWN.pose;
    muzzle.set(P.pos.x + Math.sin(P.yaw) * .2, P.pos.y + .5, P.pos.z + Math.cos(P.yaw) * .2);
    fireRocket(gravPt(muzzle), gravDir(new THREE.Vector3(0, -1, 0)), DOWN.launch); pads.R.pend = null; if (RF.dsPend > 0) { RF.dsPend = 0; RF.downRelT = performance.now(); } // the held-down shot is not also a pickaxe flick
    P.vel.y = Math.max(P.vel.y, 0) + DOWN.kick;
  } else if (input.downShot && weapon() === 'homing' && HOMING.downOn && P.fireCd <= 0 && P.rollT <= 0 && !P.kd && model) { /* (Colin, Dec 10: "pressed DOWN to aim down, my character didn't bend down") the triple launcher's DOWN shot, like the RPG's: the body bends over it (downT), the volley leaves straight down (HOMING.downT steers homingAimLine), a lift like the RPG's */
    HOMING.downT = DOWN.pose + HOMING.n * HOMING.gap + .05; homingFire(P); P.downT = DOWN.pose; pads.R.pend = null; if (RF.dsPend > 0) { RF.dsPend = 0; RF.downRelT = performance.now(); }
    P.vel.y = Math.max(P.vel.y, 0) + DOWN.kick;
  }
  HOMING.downT = Math.max(0, (HOMING.downT || 0) - dt);
  P.downT = Math.max(0, (P.downT || 0) - dt);
  try { rktLockTick(dt); } catch (e) { if (!RKT2.err) { RKT2.err = 1; console.warn('rocket lock', e); } } /* (09 ROCKET FIRE: LOCK) */
  const dualL = weapon() === 'dual' && (DUAL.side === 'L' || (DUAL.side === 'A' && DUAL.next === 'L')); // (build 189) which gun fires this shot
  const GN = GUNS[weapon()], gobj = isPis() ? (dualL ? pistolL : pistol) : LONG[weapon()] && longGun; // (build 61: the auto rifle's muzzle was turned twice -- shots came from beside it)
  if (input.firing && GN && gobj && P.fireCd <= 0 && P.rollT <= 0 && !swinging() && model && P.swapT >= SWAP.half * 2) {
    P.fireCd = GN.cd; P.recoil = GN.kick;
    tpsSnap(P); const dir = gravDir(new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)));
    gobj.updateMatrixWorld(true); muzzle.copy(isPis() ? PISTOL.muzzle : LONG[weapon()].muzzle).applyMatrix4(gobj.matrixWorld); safeMuzzle(muzzle, dir, gobj === pistolL ? -1 : 1); /* never from a gun mid-draw / twirl */
    // the flash rides the gun that fired (its barrel runs along -X in the joint frame, like the pistol's)
    if (gobj !== pistolL && muzzleFlash.parent !== gobj) gobj.add(muzzleFlash); /* the left dual gun keeps its own flash */
    if (isPis()) muzzleFlash.position.set(-.3, .09, 0); else muzzleFlash.position.copy(LONG[weapon()].muzzle).add(new THREE.Vector3(-.06, 0, 0));
    // AIM ASSIST (his, build 52: "my bullets were going over their heads" -- her muzzle is ~1.45 m up, a golem 1.4 m tall): the shot bends
    // to the chest of the nearest golem inside a narrow cone ahead (PISTOL.assist), else it flies level
    if (TPS.on && TPS.tgt) { if (!airPadLevel(muzzle, dir)) dir.subVectors(gravPt(TPS.tgt), muzzle).normalize(); } else { aimY(muzzle, dir); P.shotPitch = Math.asin(clamp(dir.y, -1, 1)); P.shotT = clock; } /* (build 612) the touch assist's pitch: her body aims along it (09 tpsPitch) */ // (build 187) gamepad / mouse: straight at the crosshair's point
    if (dualL) { const t2 = splitT2(); if (t2) dir.subVectors(t2, muzzle).normalize(); } /* (09 DUAL SPLIT AIM) the left gun's shot: its own target */
    if (GACC.spread && gaccG(weapon())) {} /* ACCURACY BY RANGE (09): the gun's cone is applied in fireBullet, after the assist */ else if (TPS.on && TPS.tgt) xsShot(dir); /* (build 559) mouse / gamepad: the spread reticle's real spread + its bloom (09 XS) */ else if (GN.spread) dir.add(new THREE.Vector3(rand(-1, 1), rand(-.5, .5), rand(-1, 1)).multiplyScalar(GN.spread * (1 - (1 - ADS.spread) * ADS.k))).normalize();
    { const keepR = flashT; fireBullet(muzzle, dir, relShot(dir, GN, muzzle)); /* (build 820) a release shot: its hold's accuracy + damage (09 RF) */ if (dualL) { flashTL = flashT; flashSL = flashS; flashT = keepR; muzzleFlashL.rotation.z = rand(0, 6.28); } }
    if (weapon() === 'dual') DUAL.next = dualL ? 'R' : 'L';
  } else if (input.firing && weapon() === 'homing' && P.fireCd <= 0 && P.rollT <= 0 && !swinging() && model && P.swapT >= SWAP.half * 2) { /* (a press mid-draw waits for it: the trigger is held) */ homingFire(P); /* (09) a volley of heat-seekers */
  } else if ((RKT2.mode === 'LOCK' ? RKTL.fire : input.firing) && weapon() === 'rpg' && P.fireCd <= 0 && P.rollT <= 0 && !swinging() && model && P.swapT >= SWAP.half * 2) { /* (09 ROCKET FIRE) LOCK: the lift fires */
    P.fireCd = .42; P.recoil = 1;
    tpsSnap(P); const dir = gravDir(new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)));
    launcher.updateMatrixWorld(); muzzle.set(0, 0, 1).applyMatrix4(launcher.matrixWorld); safeMuzzle(muzzle, dir); /* (his: "shoots at the ground" when fired mid-draw) */
    if (TPS.on && TPS.tgt) { if (!airPadLevel(muzzle, dir)) dir.subVectors(gravPt(TPS.tgt), muzzle).normalize(); } else { aimY(muzzle, dir); P.shotPitch = Math.asin(clamp(dir.y, -1, 1)); P.shotT = clock; } /* (build 612) the touch assist's pitch: her body aims along it (09 tpsPitch) */ // (his, build 59: the rockets still flew over the golems' heads; build 187: at the crosshair)
    if (RKT2.mode === 'RELEASE') relAim(dir, muzzle, 'rpg'); /* (build 822) a release shot flies at the reticle's lock (09 RF) */ fireRocket(muzzle, dir);
    if (RKT2.mode === 'LOCK' && RKTL.fireTgt) { const R = rockets[rockets.length - 1]; if (R && !R.hm) { R.lk = true; R.tgt = RKTL.fireTgt; R.jit = new THREE.Vector3(rand(-1, 1), rand(-.6, .6), rand(-1, 1)).multiplyScalar(RKT2.jit); RKT2.shots = (RKT2.shots || 0) + 1; } RKTL.fireTgt = null; }
    P.vel.addScaledVector(dir, -1.5);
  }
  P.recoil = damp(P.recoil, 0, 10, dt); gaccTick(dt); /* (09 ACCURACY) the bloom recovers */
  grenadeAim(dt, aimNow); homingTick(dt);

  // drive the model
  gravPoseIn(); // (build 240) off the flat world: her body is posed in her own frame (00b)
  root.position.copy(P.pos); try { root.position.y += surfLift(P, dt); } catch (e) {} if (P.sk || (typeof cskOn === 'function' && cskOn())) root.position.y += (BLADES.lift + (typeof skLift === 'function' ? skLift() : 0)) * Math.min(1, (typeof SKFD !== 'undefined' ? SKFD.k : 1)); /* (05z WHEEL CONTACT) + her own learned correction */ /* (05z) on blades: her soles ride the skates' height (her root sits inside the tilt: on a wall this lifts off the wall) */ /* (05, 1403) her feet on the drawn sidewalk (no collider under it) */
  if (!(P.kd && P.kd.ph === 'fly')) brIdle(); else if (brTick(P, dt)) { /* (1133) BLAST RECOVER: mashed out of the launch -- the flip takes over */ }
  if (P.kd) {
    const K = P.kd; K.t += dt;
    const hs = Math.hypot(P.vel.x, P.vel.z);
    if (K.ph === 'fly') {
      if (hs > .8) P.yaw = Math.atan2(P.vel.x, P.vel.z) + (K.back ? Math.PI : 0); // HEAD FIRST along the arc
      K.tilt = Math.atan2(hs, P.vel.y);                                          // 0 = upright, PI/2 = flat, past = head-down
      // (build 106, his: "you land tilted head down... a hitch into the get-up") the last KD.flatT s of the fall eases her FLAT, so she always lands
      // lying the way the get-up clip starts
      if (P.vel.y < 0) { const gap = P.pos.y - groundUnder(P.pos.x, P.pos.z, P.pos.y + .5), nr = clamp(1 - gap / Math.max(1e-3, -P.vel.y) / KD.flatT, 0, 1); /* the last KD.flatT s before she hits */ K.tilt += (Math.PI / 2 - K.tilt) * nr * nr * (3 - 2 * nr); }
      // (his, build 134: "I fly through the air and hit something -- it should make a noise when I hit the ground") a body-hits-ground THUD from
      // the recorded set (Korajin's ground hits + a stone knock), louder with the impact speed, a dust skirt; and a SMACK when the flight slams
      // her into a wall (her sideways speed collapses mid-air)
      if (K.hsPrev !== undefined && K.hsPrev - hs > 4.5 && !P.grounded) { const w = clamp((K.hsPrev - hs) / 12, .35, 1); sfxSet('land', .7 * w, .75, .9); sfxSet('imp_knock', .6 * w, .8, 1); shake = Math.max(shake, .2 * w); }
      K.hsPrev = hs;
      if (P.grounded && K.t > .12) { K.ph = 'up'; K.t = 0; K.res = Math.min(K.tilt, KD.tiltMax) - Math.PI / 2; const w = clamp((-(K.vyPrev || 0) + (K.hsPrev || 0) * .4) / 14, .4, 1);
        P.vel.x *= .2; P.vel.z *= .2; shake = Math.max(shake, .25 + .2 * w); sfxThud(); sfxSet('land', .75 + .25 * w, .7, .85); sfxSet('imp_knock', .45 * w, .7, .9); sfxSet('mhit', .3 * w, .6, .75); gravFx(() => groundFx(P.pos, 'land', w)); }
      K.vyPrev = P.vel.y;
    } else { const kw = kdW(); if (K.t >= (K.back ? (kw.backTo - kw.backFrom) : (kw.bellyTo - kw.bellyFrom)) / kw.speed) P.kd = null; }
  }
  if (Math.abs(root.rotation.x) > 1.5 || Math.abs(root.rotation.z) > 1.5) root.rotation.set(0, P.yaw, 0); else root.rotation.y = P.yaw;   /* (1301) a quaternion write (a vehicle's seat pose) leaves the Euler as (180, 180 - yaw, 180) past 90 deg of yaw: setting only .y then turns her sideways -- clear it */
  // WEIGHT: he leans into speeding up / slowing down and banks into turns, and dips on a landing (all damped, all small)
  if (model && !selecting) {
    const fxl = Math.sin(P.yaw), fzl = Math.cos(P.yaw);
    const ax = (P.vel.x - (P.pvx ?? P.vel.x)) / dt, az = (P.vel.z - (P.pvz ?? P.vel.z)) / dt; P.pvx = P.vel.x; P.pvz = P.vel.z;
    const yr = Math.atan2(Math.sin(P.yaw - (P.pyaw ?? P.yaw)), Math.cos(P.yaw - (P.pyaw ?? P.yaw))) / dt; P.pyaw = P.yaw;
    const spd = Math.hypot(P.vel.x, P.vel.z) / RUN, on = P.grounded && !P.grind && !P.kd && P.rollT <= 0 && !swinging() && !P.sk ? 1 : 0; /* (974) no run lean on a rail */ /* (05z, Colin on 1602: 'all contorted') none ON BLADES: at skate speed (2-4x her run) the run lean sat at its max on top of his crouch, and a carve's yaw rate x speed threw the bank -- his skating clips carry their own lean */
    P.leanF = damp(P.leanF || 0, on * (clamp((ax * fxl + az * fzl) * LEAN.acc + spd * LEAN.run, -LEAN.max, LEAN.max) + (typeof FSPR !== 'undefined' && FSPR.feel.LEAN ? FSPR.lean * fsprK() : 0)), LEAN.rate, dt); /* (07b SPRINT LEAN) */
    P.bank = damp(P.bank || 0, on * clamp(-yr * spd * LEAN.bank, -LEAN.max, LEAN.max), LEAN.rate, dt);
    P.dip = damp(P.dip || 0, 0, 9, dt); P.dipS = damp(P.dipS || 0, P.dip, 28, dt); /* (614) the landing dip EASES in (it used to drop the body in one frame) */
    model.rotation.set(P.leanF, 0, P.bank); model.position.set(0, -P.dipS, 0);   /* (05zt LAND ROLL) the rise out of the roll's tuck */
    if (P.kd && P.kd.ph === 'fly') { // tipped about his HIPS so the arc is traced head-first (forward on his stomach, backward on his back)
      const th = (P.kd.back ? -1 : 1) * Math.min(P.kd.tilt, KD.tiltMax), h = KD.hip;
      model.rotation.set(th, 0, 0); model.position.set(0, h - h * Math.cos(th), -h * Math.sin(th));
    } else if (P.aflip) { // the flip: turned about her middle (AFLIP.hip up), local X = head over forward, local Z = a side flip
      // (build 190, his: "her flips don't rotate about her hips / centre of gravity"): the pivot is her REAL hips bone this frame (in the model's own
      // space -- the tuck pulls them up and back), not a fixed .9 m: position = pivot - R * pivot
      const th = P.aflip.th; const rc = RECS[charId]; if (rc && !rc.hipsB) rc.scene.traverse(o => { if (o.isBone && /Hips$/.test(o.name)) rc.hipsB = o; });
      const pv = _flipPv; if (rc && rc.hipsB) { model.updateMatrixWorld(true); rc.hipsB.getWorldPosition(pv); model.worldToLocal(pv); pv.multiply(model.scale); /* the hips in the model's own (unflipped) frame, scaled into the parent's */ } else pv.set(0, AFLIP.hip, 0);
      const pr = P.aflip._pv || (P.aflip._pv = pv.clone()); pr.lerp(pv, .35); /* smoothed, so the pose's own sway does not jitter the arc */
      model.rotation.set(P.aflip.ax === 'x' ? th : 0, 0, P.aflip.ax === 'x' ? 0 : th); model.updateMatrix();
      _flipR.copy(pr).applyEuler(model.rotation); model.position.copy(pr).sub(_flipR);
    } else if (P.kd && P.kd.ph === 'up') {
      // (build 106) THE HAND-OFF: the flight is the FLOAT clip TIPPED flat by code; the get-up clip is already lying, untipped. While the two
      // cross-fade, the tip goes out exactly as the get-up's weight comes in (w), so the body stays flat through the whole blend -- no jerk, no spin
      const rc = RECS[charId], nm = P.kd.back ? 'up_back' : 'up_belly', w = rc && rc.W[nm] ? clamp(rc.W[nm].lo, 0, 1) : 1;
      const th = (P.kd.back ? -1 : 1) * ((P.kd.res || 0) + (1 - w) * Math.PI / 2), h = KD.hip * (1 - .5 * w);
      if (Math.abs(th) > .002) { model.rotation.set(th, 0, 0); model.position.set(0, h - h * Math.cos(th), -h * Math.sin(th)); }
      // (his, build 64: "the get-up doesn't line up with the flight") she landed tipped past flat; that extra tip eases out over ~.25 s
      // while the get-up blends in, instead of vanishing in one frame
      P.kd.res = damp(P.kd.res, 0, 11, dt);
    }
  }
  wrPose(); /* (build 256) on a wall: the body leans off it */
  const hv = new THREE.Vector3(P.vel.x, 0, P.vel.z);
  const sp = P.grind ? 0 : P.wr ? (P.wr.kind === 'cling' ? 0 : 1) : P.ride ? clamp(P.vel.length() / RUN, 0, 1) : clamp(hv.length() / RUN, 0, 1); /* on a wall: the run cycle at full stride */ /* (974) on a rail: no run cycle -- the base holds idle under the GRIND STANCE (07c grIK) */
  // velocity in his own frame: x = his left, y = his forward
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  moveLocal.set(hv.x * fz - hv.z * fx, hv.x * fx + hv.z * fz);
  animate(dt, moveLocal, sp);
  if (model && !selecting && typeof lrollFloor === 'function' && ((P.aflip && P.aflip.groll) || P.lrDrop)) model.position.y -= lrollFloor(P, model, null, dt);   /* (05zt LAND ROLL) her skin on the floor -- AFTER animate: this frame's pose (a frame late, the tuck opening read 19 cm into the floor) */
  wrIK(dt); /* (build 359) the wall PERCH: feet + hands solved onto the face, after the clips (07b) */ try { plantTick(dt); } catch (e) { if (!PLANT.err) { PLANT.err = 1; console.warn('plant', e); } } /* (07b) IDLE FEET PLANT: standing, both soles flush */
  if (!selecting) grIK(dt); /* (974) THE GRIND STANCE: side-on, crouched, feet on the rail, arms out (07c) */
  if (!selecting) coverTick(P, dt); /* SMART AUTO-COVER (07e): a pose layer only -- his moves are never touched */

  // the launcher rides his right shoulder, pointing where he faces
  if (model && shoulderR) {
    model.updateMatrixWorld(true);
    shoulderR.getWorldPosition(_v); gravToRoot(_v); // (build 235) the launcher lives under GFROOT: the shoulder in its space
    const right = new THREE.Vector3(-fz, 0, fx);
    // ON TOP of the shoulder and out past it, so the tube clears his head and chest
    // aiming or just fired: level; otherwise it rests upright on the shoulder
    P.restUp = damp(P.restUp, (aimNow || input.firing || P.fireCd > -.9) && !selecting ? 0 : 1, aimNow || input.firing ? 16 : 3, dt);
    const th = RPG.restPitch * P.restUp, ct = Math.cos(th), st = Math.sin(th), ly = P.yaw - RPG.restSplay * P.restUp;
    const lx = Math.sin(ly), lz = Math.cos(ly);
    launcher.position.copy(_v).addScaledVector(right, RPG.out).add(new THREE.Vector3(0, RPG.up, 0)).addScaledVector(new THREE.Vector3(fx, 0, fz), (RPG.fwd - P.recoil * .12) * (1 - P.restUp))
      .addScaledVector(new THREE.Vector3(lx * ct, st, lz * ct), RPG.restSlide * P.restUp);
    launcher.rotation.set(-th - P.recoil * .25, ly, 0, 'YXZ');
    if (P.downT > 0) { // pointed straight down past his hip for the down shot
      launcher.rotation.set(Math.PI / 2 - P.recoil * .2, P.yaw, 0, 'YXZ');
      launcher.position.copy(_v).addScaledVector(right, RPG.out).add(new THREE.Vector3(0, -.25, 0)).addScaledVector(new THREE.Vector3(fx, 0, fz), .15);
    }
    launcher.visible = P.rollT <= 0 && isTube() && !swinging() && !nadeQuick(); HOMING.pod.visible = weapon() === 'homing';
    pick.visible = P.swingT < SWING.dur + .05 || !!P.slam || P.slamAfter > 0 || (!!P.mel && !P.mel.sm && MEL.style === 'SWORD');
    { const arm = armSaberTick(dt); /* (build 194) his ARM saber replaces the hand saber */ const has = saberMount(RECS[charId]) || arm; if (SABERM.root) SABERM.root.visible = has && !arm && MEL.style === 'SWORD' && !!P.mel && !P.mel.sm && !selecting; // (build 168) his saber, left hand, only while swinging
      pickParts.visible = MEL.style !== 'SWORD'; swordParts.visible = MEL.style === 'SWORD' && !has; }
    swordGlow(dt);
    // ARMS ANIMATING (flip, float, a swing's wind-down): the launcher goes INTO HIS RIGHT HAND (weapon_root_right) and turns with it,
    // blended over HANDK.rate so it never pops; holding / aiming it rides the shoulder as above
    try { flipRideSnap(dt); } catch (e) {} /* (09 AFR) the arms as the animation left them, before the aim layers */ coverYaw(() => { spineStab(dt); /* (09) the chest + head upright under a layered upper-body pose */ aimChest(); }); lgLevel(); /* (09, 1348) the long gun's top up */ pisLine(dt); /* (09, 1385) a pistol held down: along the forearm */ rpgHeading(); /* (09, 1403) the launcher in her hand: its tube down her heading */ try { if (!selecting) geWrist(); } catch (e) {} /* (09i GRIP EDITOR) the wrist (the title: in titleGunArm) */ titleAim(dt); /* (build 466) on the title: the barrel onto the cursor (08) */ coverYaw(() => { tpsPitch(dt); gunArmAim(dt); }); /* (07e) in cover: the body's heading */ throwPose(dt); airDropPose(dt); cookTick(dt); wlsTick(dt); cmbTick(dt); /* (09c) the full-body THROW + the AIR DROP pose over the clips */ /* (09, build 509 / 612) the launcher's arms take the rest of the pitch */ coverYaw(() => headHeading(dt)); /* (09, build 472) the head along her heading */ celeRestore(); /* (12c) the kill celebration's gun offsets off before the guns are posed */ if (weapon() !== 'dual') { flourishArm(); celeArm(); }; coverYaw(() => { dualTick(); try { splitArm(dt); } catch (e) {} /* (09 DUAL SPLIT AIM) the left gun onto the second target */ pisOneHandTick(dt); }); /* (09, build 645) ROBOTHEAD's one-hand pistol */ rktPose(dt); /* (978, 05g) the rising rocket's UPPERCUT arm pose */ flipArmAim(dt); try { flipRideApply(); } catch (e) {} try { if (weapon() === 'dual' && DOWNARM.on) downArms(handBone()); } catch (e) {} /* (09, 1453) the dual down shot: both arms straight down, after every dual / air arm layer */ /* (09 AFR) ...and back onto them in a flip: the arms ride her body */ /* (build 818) shooting through a FLIP: the gun arms stay on the aim (09 AFT) */ /* (09) the fists close round the pistols */
    try { coverGunUp(dt); } catch (e) { if (!CGU.err) { CGU.err = 1; console.warn('cover gun up', e); } } /* (07e) COVER GUN UP: the gun held up against the wall */
    try { shPose(dt); } catch (e) { if (!SHP.err) { SHP.err = 1; console.warn('shield pose', e); } } /* (12e) THE SHIELD POSE: standing with the shield up */
    try { rlaTick(dt); } catch (e) { if (!RLA.err) { RLA.err = 1; console.warn('reload anim', e); } } /* (09h) RELOAD ANIM: the arms + head over the aim layers, before the guns are placed from the hands */
    try { hbArmPose(dt); } catch (e) { if (!HBA.err++) console.warn('helper hand', e); } /* (05w) THE HAND SUMMON: her free hand out, palm up, while the helper robot unfolds from / folds into it */
    P.handK = damp(P.handK || 0, P.holdUp && !P.posedRpg ? 0 : 1, HANDK.rate, dt); // his RPG pose holds it IN HAND, exactly as he placed it
    const wr = handBone();
    if (P.handK > .001 && wr) {
      if (gmStd() && HANDK.std) { wr.updateWorldMatrix(true, false); wr.matrixWorld.decompose(_a, _wq, _b); _hkM.compose(_a, _wq, _hkO).multiply(HANDK.std).decompose(_a, _wq, _b); gravToRoot(_a, _wq); } /* (GUN MOUNT STANDARD) its handle line on the fist axis */
      else { wr.getWorldQuaternion(_wq); _wq.multiply(HANDK.q);
      const gp = RPG.gripR.clone().applyQuaternion(_wq);
      wr.getWorldPosition(_a).sub(gp); gravToRoot(_a, _wq); }
      launcher.position.lerp(_a, P.handK); launcher.quaternion.slerp(_wq, P.handK);
    }
    { launcher.getWorldQuaternion(_wq); P.tubeEl = gunElv(_a.set(0, 0, 1).applyQuaternion(_wq)); } /* (862) signed in her plane: no fold past vertical (09 gunElv) */ /* (build 509) the barrel as placed: tubeArmAim's feedback next frame */
    if (launcher.visible && P.holdUp && !P.posedRpg) rpgHold(gravVis(right.clone()), gravVis(new THREE.Vector3(fx, 0, fz)));
    pistolDraw(gravVis(right.clone()), gravVis(new THREE.Vector3(fx, 0, fz))); longGunUpdate(); if ((isPis() && weapon() !== 'dual') || isLong()) { const ge = gunEls(); P.gunEl = ge.length ? ge[0] : null; } /* (612) the barrel as drawn: gunArmAim's feedback */ flourishTick(dt); celeApply(dt) /* (12c) the kill celebration on the guns */; slingTick(dt) /* (12d) the slingshot: arms + band */; /* (09) the swap flourish, on the weapon's bone */ gunCatchArm(); /* (build 363) the equip catch pose (05g) */ gunLights(dt); if (typeof skxfTick === 'function') skxfTick(dt); /* (05zt) the skates' fold-on / fold-off hop */ if (typeof skLandBendUndo === 'function') skLandBendUndo(); if (typeof skCrouch === 'function') skCrouch(dt); if (typeof skTstop === 'function') skTstop(dt); if (typeof skStand === 'function') skStand(dt); if (typeof skPump === 'function') skPump(dt); /* (05z COAST PUMP) */ if (typeof skCharge === 'function') skCharge(dt); /* (05z BLADE CHARGE TUCK) */ if (typeof skLandBend === 'function') skLandBend(dt); /* (05z SKATE LAND BEND) */ if (typeof skRace === 'function') skRace(dt); /* (05z BOOST STRIDE) */ if (typeof skAirSwing === 'function') skAirSwing(dt); /* (05z AIR SHOOT LEG SWING) */ /* (05z 1683) the RL air crouch, before the pin / the skates */ if (typeof ridePin === 'function') ridePin(); /* (05y 1631) the blades' air tilt re-pinned to the hips she is drawn with */ headLamps(dt); if (typeof skateFeet === 'function') skateFeet(dt); /* (05z) the skates on her feet, from her foot bones */
  } else { launcher.visible = false; pick.visible = false; swordGlow(dt); }
  try { gripCurl(dt, false); } catch (e) { if (!GRIP.err) { GRIP.err = 1; console.warn('finger grip', e); } } try { if (!selecting) geFingers(); } catch (e) {} /* (09i GRIP EDITOR) the fingers */ /* (09, his 864) the FINGER GRIP: after every arm / hand / gun placement of the frame */

  // the CAMERA button EASES between its two views (every number glides toward the target view)
  let camRate = 3.2;
  if (camMode === 'auto') { const A = CAMAUTO, air = !P.grounded;
    A.airT = air ? A.airT + dt : 0; A.gndT = air ? 0 : A.gndT + dt;
    if (A.gndT > .05 && !JET.on) A.jumped = A.out ? A.jumped : false;
    if (!A.out && A.jumped && A.airT > A.outAfter) A.out = true; else if (A.out && A.gndT > A.inAfter) { A.out = false; A.jumped = false; }
    A.k = clamp(A.k + (A.out ? dt / A.outT : -dt / A.inT), 0, 1); const e = A.k * A.k * A.k * (A.k * (A.k * 6 - 15) + 10);
    const c = CAMS.close, t = CAMS.top; for (const k in c) A.blend[k] = c[k] + (t[k] - c[k]) * e;
    camTo = A.blend; camRate = 8; }
  for (const k in camTo) CAM[k] = damp(CAM[k], camTo[k], camRate, dt);
  // camera: high three-quarter view, leading a little toward the aim
  // (his, build 76: "her origin is well behind her... spin the left stick in the air"): the look point used to lead along the STICK, so
  // spinning it swung the camera's aim in a circle round her and she seemed to orbit a point behind. Now it leads along where she is
  // actually GOING (her smoothed velocity), not at all mid-flip, and eases in slowly
  P.camLead = P.camLead || new THREE.Vector3(); _v.set(P.vel.x, 0, P.vel.z).multiplyScalar(P.aflip || P.sk ? 0 : CAM.lead * .55 / RUN - (typeof FSPR !== 'undefined' && FSPR.feel.LAG ? FSPR.lag * fsprK() : 0)); /* (07b SPRINT CAM LAG: the look point trails her) */ /* (05z, Colin's 'boat' turns) on blades NO velocity lead: at 15 m/s it put the look point ~2.7 m ahead of her, so every carve swung the frame round a point in front of her -- his camera looks at her (feet + 1) */
  if (!P.jd) { P.camLead.x = damp(P.camLead.x, _v.x, 2.5, dt); P.camLead.z = damp(P.camLead.z, _v.z, 2.5, dt); } /* (build 446) the jet dash holds the lead (its 18 m/s peak would swing it) */
  /* (build 446) the JET DASH: the look point carries her eased motion 1:1 -- no lag, then catch-up */
  if (P.jd && P.jdCam) { camLook.x += P.pos.x - P.jdCam.x; camLook.z += P.pos.z - P.jdCam.z; } P.jdCam = P.jd ? (P.jdCam || new THREE.Vector3()).copy(P.pos) : null;
  wrCamTick(dt); /* (build 280) the wall-run camera layer (07b): eased in through a wall run / pop / flight / landing */
  const lead = wrCamLead(aimNow && !P.sk ? aimW.clone().multiplyScalar(CAM.lead) : P.camLead.clone(), P.camLead, dt);
  // (his: "when you use the jetpack or you're really high up and do the SLAM down, the camera lags the slam, so your character goes OFF SCREEN ... the character
  // needs to be ON SCREEN"): the look height follows FASTER the faster she drops, and never trails her by more than CAMDROP.lag m; while she drops
  // fast (a slam, a long fall) the view also pitches down toward the impact (CAMDROP.look), eased back after landing. All in her frame (the cube too).
  // (his, build 380: "When you jump and double jump, at the end of the fall ... she seems to SPEED UP -- it's a camera effect ... If anything the camera should
  // SLOW DOWN as you get close to the ground"): the drop camera is only for a BIG drop -- the slam, or a fall from CAMDROP.high m+ above the ground under
  // her, or faster than CAMDROP.fast m/s; a jump / double jump keeps the old gentle follow. And it EASES OUT over the last CAMDROP.ease m above the ground
  // (no jolt into the landing).
  { const hg = Math.max(0, P.pos.y - floorBelow(P.pos.x, P.pos.z, P.pos.y + .1)); if (P.grounded) P.dropPeak = 0; else P.dropPeak = Math.max(P.dropPeak || 0, hg);
    P.bigDrop = !P.grounded && (!!P.slam || (P.dropPeak >= CAMDROP.high && P.vel.y < -2) || P.vel.y < CAMDROP.fast); /* (build 503) only while she is coming DOWN: a jetpack climb past 6 m switched the drop camera on and pitched the view DOWN under her as she rose */ P.dropEase = 1; }
  /* (build 432, his: "falling from 50 feet up, the last 5 or 10 feet felt like she SPED UP right before hitting the ground"): her body falls on pure
     gravity to the ground (sim: +.011 m/frame every frame, no snap), but 396's ease-out let go of the drop camera over the last CAMDROP.ease m -- at
     33 m/s that is the last 2 frames, and she lurched down the screen (screen-y speed .02 -> 1.0 -> 2.2 /s) right before touchdown. A big drop now
     keeps the camera on her all the way down (steady on screen to the ground, then the usual settle back); a time-based ease-out (.25 s) was tried in
     the sim and is worse -- she visibly speeds down the screen over the last 7 m. Small jumps never use the drop camera (unchanged) */
  const dropK = P.bigDrop ? P.dropEase : 0;
  { /* (build 614, his: "the change from walking to going up has no transition"): the look point's height follows through TWO eased stages (each at twice the rate:
       the same lag as the old single one) -- a single exp follow jumps its acceleration the frame she takes off; two stages keep it continuous */
    const ty = P.pos.y + (P.visDy || 0) + CAM.look, rY = 5 + Math.max(0, -P.vel.y) * CAMDROP.rate * dropK;
    if (P.camY1 == null || Math.abs(P.camY1 - ty) > 25 || Math.abs(camLook.y - (P.camYL ?? camLook.y)) > .5) P.camY1 = camLook.y; /* re-seeded after a snap elsewhere */
    P.camY1 = damp(P.camY1, ty, rY * 2 * (P.ride ? 4 : 1), dt); /* (05y) on the arena wall ride: the look height keeps up with her (she climbs at 13 m/s) */
    { const rX = P.sk ? 14 : 6; /* (1621) on blades the look point keeps up: at 20 m/s the on-foot 6 trailed her 3.3 m (screen x .7 in a carve, the yaw no longer following) */ camLook.set(damp(camLook.x, P.pos.x + lead.x, rX, dt), damp(camLook.y, P.camY1, rY * 2, dt), damp(camLook.z, P.pos.z + lead.z, rX, dt)); } }
  if (P.bigDrop) camLook.y = Math.min(camLook.y, P.pos.y + CAM.look + CAMDROP.lag + (1 - P.dropEase) * 3); /* (build 594) a big drop's trail cap lives IN the damped look point now -- capping only the output (camL) let it spring back up the frame she landed */
  P.camYL = camLook.y;
  const camL = wrCamLook(camLook, _wrcT.set(P.pos.x + lead.x, P.pos.y + (P.visDy || 0) + CAM.look, P.pos.z + lead.z) /* (build 408) + the lift glide */, dt); /* = camLook outside the layer */
  P.camDrop = damp(P.camDrop || 0, typeof acfOn === 'function' && acfOn() ? 0 : dropK, P.grounded ? CAMDROP.back : CAMDROP.in, dt); /* (1109 ACF) no drop look-down while the gun owns the view */
  { /* (build 828, his: "running up a building, I swiped to flip off the top ... the camera almost tilted UP and she was so low on screen her legs were almost cut off"):
       the wall-run look layer (07b wrCamLook) is a spring LED by her velocity -- on the launch up off the top it overshot ABOVE her, so the camera pitched up and
       she sank to the bottom edge. Rising in the air, the look point is now held at or a touch under her middle (eased in / out, no snap): level or a slight
       look-down, her whole body in frame */
    const dn = !selecting && !GF.local && lkDownOwns(P); /* (831) a down-shot owns the view (once per frame; camPitch reads CAMLK.downT) */
    const up = !selecting && !GF.local && !P.grounded && P.vel.y > 1.5 && !dn; P.upK = damp(P.upK || 0, up ? 1 : 0, up ? 10 : 4, dt);
    if (P.upK > .001) { const hy = P.pos.y + (P.visDy || 0) + CAM.look - .2; if (camL.y > hy) camL.y += (hy - camL.y) * P.upK; } }
  if (!selecting && P.hlCam) camL.y -= P.hlCam; /* (916) the hero landing's camera dip, eased back (07b heroTick) */
  if (!selecting) camL.y += P.camRaise || 0; /* (build 503) the SAFE FRAME: lifted when her head nears the top (below, after lookAt) */
  // SAME SIZE ON SCREEN IN BOTH ORIENTATIONS. Portrait is the reference (fov 50, 19 back / 15 up). A landscape screen is short, so the
  // same vertical fov shrank him by the aspect ratio; there the lens narrows a little (CAM.landFov) and the camera comes in so the
  // pixels per metre match portrait's, and the extra width is simply more world to the left and right.
  const short = Math.min(innerWidth, innerHeight), tall = Math.max(innerWidth, innerHeight);
  const portrait = innerHeight >= innerWidth;
  ADS.k = damp(ADS.k, ADS.on && TPS.on ? 1 : 0, 10, dt); xhair.classList.toggle('ads', ADS.k > .5);
  if (!selecting && camera.view && camera.view.enabled) camera.clearViewOffset(); // (474) the title's lens shift stays on the title
  const fov = selecting ? (portrait ? SELW.pFov : SELW.wFov) : /* (build 466) the title's lenses are its own: the in-game FAR / CLOSE / AUTO (CLOSE's 48 deg landFov) no longer reaches it */ (portrait ? CAM.fov : CAM.landFov) * DCAM_FOV() * (1 - (1 - ADS.fov) * ADS.k) * (1 - RF.zoom * RF.zk) /* (build 820) the hold-to-aim push-in (09 RF) */ + CAMLK.df /* (build 828) + LOCK FRAMING's small widen (camPitch, below) */; // (build 445) the portrait TITLE has its own narrower lens (SELW.pFov) // (build 188) aim down sights narrows the view
  { const fv = fov + (!selecting && player.skFov ? player.skFov : 0) + (!selecting && typeof FSPR !== 'undefined' && FSPR.feel.FOV ? FSPR.fov * fsprK() : 0); /* (07b SPRINT FOV) */ /* (05z) his FOV rush with speed + boost on blades */ if (Math.abs(camera.fov - fv) > .01) { camera.fov = fv; camera.updateProjectionMatrix(); } }
  const z = portrait ? 1 : (Math.tan(CAM.fov * Math.PI / 360) / Math.tan(fov * Math.PI / 360)) * (short / tall);
  const dist = CAM.dist * z, hgt = CAM.hgt * z * (portrait && !selecting ? 1 - pfLow() : 1); /* (build 702) PORTRAIT CAM LOW+UP / BLEND: the camera lower (same distance back), a flatter view (below) */
  camPos.copy(camL).addScaledVector(camF, -dist * .72).add(new THREE.Vector3(0, Math.max(1.5, hgt + (selecting || GF.local ? 0 : CAMRIG.dh * z)), 0)); /* (build 789) CAM HEIGHT: the follow rig translated down / up (below) */
  TPS.k = damp(TPS.k || 0, TPS.on && !selecting && !faClassicCam() && !(typeof bcamOwn === 'function' && bcamOwn()) ? 1 : 0, 6, dt); /* (06) FREE 3D CAMERA: CLASSIC = no over-the-shoulder rig */
  if (TPS.k > .001) { // over the shoulder: pivot at her head height off her right shoulder, the camera back along the yaw + pitch
    const cp = Math.cos(TPS.pitch), sp = Math.sin(TPS.pitch);
    { const fp = wrCamPos(P); _t.set(fp.x, fp.y + TPS.hgt, fp.z).addScaledVector(camR, TPS.side); } /* (build 280) sprung through a wall run */
    { const dd = TPS.dist * (1 - (1 - ADS.dist) * ADS.k); _k.copy(_t).addScaledVector(camF, -dd * cp).add(_cc.set(0, dd * sp, 0)); } // ADS: the camera eases in
    camPos.lerp(_k, TPS.k); TPS.look = (TPS.look || new THREE.Vector3()).copy(_t).addScaledVector(camF, 10 * cp).add(_cc.set(0, -10 * sp + .4, 0));
  }
  dsCamPre(P, dt); smartCam(P, dt); camFloor(); /* (build 789) never under the floor / a roof top (the lower rig) */ /* (build 670) SMART CAM: pulled in front of buildings / blocks (below) */ /* (build 669) the DOWN-SHOT CAM: the camera rides a stick on her spine's bend (below, before the one write) */
  /* (05y / 05z) the ARENA camera layers, LAST on the position (after the over-the-shoulder lerp, the smart cam + the floor): the wall-ride back-off, his boom,
     the wall camera, the BALL CAM's own position, the bowl clamp -- run before the TPS lerp they were pulled .62 m sideways (she sat at x -.45 on a wall) */
  if (!selecting && typeof arnRL === 'function' && arnRL()) { arnRLCam(camPos, P, dt); bcamPos(camPos, P, dt); arnFadeSet(camPos, P); } /* (05y 1661) ARENA CAM STYLE RL: the fixed boom behind her, nothing dodges, what is in the way fades */ else { if (!selecting && P.rideCam) camPos.add(P.rideCam); /* (05y) the arena WALL RIDE: eased back off the wall she is on */ if (!selecting && P.skCam) camPos.addScaledVector(camF, -P.skCam); /* (05z) his boom: out with her speed + the boost */ if (!selecting && typeof arnWallCam === 'function') arnWallCam(camPos, P, dt); /* (05y) on a wall: off it, looking at her */ if (!selecting && typeof arnGoalCam === 'function') arnGoalCam(camPos, P, dt); if (!selecting && typeof bcamPos === 'function') bcamPos(camPos, P, dt); if (!selecting && typeof arnCamClamp === 'function') arnCamClamp(camPos, dt); }
  camera.position.copy(camPos);
  CS.sh.set(0, 0, 0); if (shake > .001) { camera.position.add(camShakeOff(CS.sh, shake * .45, dt)); shake = damp(shake, 0, 7, dt); }
  smashCam(); /* SMASH (09b): the camera kick + the smear / flare, in real time */
  _v.copy(camL).addScaledVector(camF, CAM.ahead * z); if (TPS.k > .001) _v.lerp(TPS.look, TPS.k); _v.y -= P.camDrop * CAMDROP.look * (1 + TPS.k); /* pitched down toward the impact */ dsCamLook(_v); if (typeof arnWallLook === 'function' && !selecting) { if (typeof arnRL === 'function' && arnRL()) arnRLLook(_v, P); else arnWallLook(_v, P); } /* (05y) the wall camera looks at her */ if (typeof bcamLook === 'function') bcamLook(_v, P, dt); /* (05y) BALL CAM: the arena's last camera layer */ gravCam(camera.position, _v, dt, P); /* (build 264) on the cube: up + looking down at the landing (00b) */ camera.lookAt(_v); wallbPitch(_v); camInFrame(P); ugCam(P, dt); /* (1135) below the street: the tunnel's cutaway cam (01b) */ coverCam(P, dt); /* (07e) the cover's eased nudge */ if (!bcamOwn() && !(typeof arnRL === 'function' && arnRL())) camPitch(P, dt, portrait); /* (1621) the BALL CAM frames her + the ball itself: no re-pitch / portrait re-aim over it */ /* (build 789) CAM PITCH + (808) LOOK-UP on upward shots / flyer framing: one pitch writer */ if (!bcamOwn() && !(typeof arnRL === 'function' && arnRL())) pFrame(P, portrait, dt); /* (1621) the BALL CAM frames her + the ball itself: no re-pitch / portrait re-aim over it */ /* (builds 701-702) PORTRAIT CAM: lens shift / re-aim so she sits higher (below) */ try { airView(P, dt); } catch (e) {} /* (Dec 8, 09) AIR AIM VIEW: the shoulder / high offset while the air aim is live */ try { faCam(dt); } catch (e) {} try { arpadTilt(); } catch (e) {} /* (ARPAD) the pad's aim pitch in the arena's own cameras (below) */ /* (06 FREE 3D CAMERA: CLASSIC) the drag's pitch tilts the normal camera */ try { ohcTick(P, dt); } catch (e) { OHC.err = String(e && e.message || e); } /* (OHC) AIR DOWN CAMERA: the ONE aim-pitch writer, last (below) */ try { csTick(P, dt); } catch (e) { CS.err = String(e && e.message || e); CS.init = false; } /* (CS) CAM SMOOTH: the final smoothing stage, after every writer (below) */
  /* (build 500, his: "I was doing the jetpack up and went out of the screen, so it probably needs a different adjustment for widescreen than vertical"): THE
     SAFE FRAME, both orientations. Her head (2 m up) is projected through this frame's camera; past CAMSAFE.top of the way up the screen (NDC; .6 =
     20 % from the top edge) the look point is lifted by the world height that excess spans (from the real fov + distance -- landscape's narrow
     lens needs more), eased in at CAMSAFE.in, and let back down at CAMSAFE.out once she is under CAMSAFE.rel. Used next frame (camL above). Off on the cube. */
  if (!selecting && !GF.local) { _t.set(P.pos.x, P.pos.y + 2, P.pos.z); const dd = camera.position.distanceTo(_t); camera.updateMatrixWorld(); _t.project(camera);
    const H = dd * Math.tan(camera.fov * Math.PI / 360), over = _t.y - CAMSAFE.top;
    if (over > 0 && TPS.k < .5) P.camRaise = Math.min(CAMSAFE.max || 6, (P.camRaise || 0) + over * H * 1.3 * (1 - Math.exp(-CAMSAFE.in * dt))); /* (build 520) bounded, and not under the over-the-shoulder camera: it grew without end there (her head sits high when you look UP) and leaked through TPS.k's last 0.1 % -- the camera drifted off and the aim flipped BACKWARDS */
    else if (TPS.k >= .5) P.camRaise = (P.camRaise || 0) * Math.exp(-CAMSAFE.out * dt);
    else if (_t.y < CAMSAFE.rel || P.grounded) P.camRaise = (P.camRaise || 0) * Math.exp(-CAMSAFE.out * dt); }
  selLights(selecting, dt);
  if (selecting) { // the select stage: a close, slightly low view; he stands turned 3/4 (SEL.yaw) so the shouldered RPG reads side-on
    const portraitS = innerHeight >= innerWidth, back = (portraitS ? SELW.pBack : SELW.back) / (SELW.zoom || 1) * (typeof selWideBack === 'function' ? selWideBack() : 1) /* (1611) SELECT WIDE CENTRED: a step back, head-room under the logo */ /* (build 767) TITLE HERO SIZE */ / (!portraitS && typeof CHB !== 'undefined' && CHB.live && CHB.view === 'TITLE' ? CHB.wZoom : 1) /* (08e, his: 'the hero BIGGER in landscape, filling the tube') */, t = clock * .15;
    const sy = selRoot.position.y, cx = .35 + Math.sin(t) * .25;
    // (build 411, his: "turn them to FACE THE CAMERA more ... they can face the camera straight for now"): every hero faces the camera, SEL.turn off it for shape
    P.yaw = taimYaw(Math.atan2(cx, back), dt); selRoot.rotation.y = P.yaw + (typeof LOCK !== 'undefined' && LOCK.open ? LOCK.spin : 0); /* (965) the LOCKER turntable (08b) */ selGround(); // (build 436) + her aim at the cursor
    // (build 474, his: "instead of the camera being LOWER it's been RAISED ... looking DOWN instead of straight at her or slightly UP"): the eye at
    // SELW.camH above her floor (her hips / waist), the view pitched SELW.camP deg UP -- never down -- and the picture slid (a lens shift, setViewOffset:
    // it moves the frame, not the angle) so her feet sit SELW.feet[portrait|wide] down the screen. Both dialled on the phone: perf panel TITLE CAM.
    camera.position.set(cx, sy + SELW.camH, back);
    const tx = portraitS ? 0 : cx + back * Math.tan(Math.atan2(-cx, back) + Math.atan(-((typeof selWideX === 'function' ? selWideX() : null) ?? (typeof tqX === 'function' && tqX()) ?? SELW.x) * camera.aspect * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))); // wide: she sits at SELW.x across
    const dd = Math.hypot(tx - cx, back); camera.clearViewOffset(); camera.lookAt(tx, camera.position.y + dd * Math.tan(SELW.camP * Math.PI / 180), 0); camera.updateMatrixWorld();
    { const v = selRoot.getWorldPosition(_v).project(camera), FT = (typeof tqFeet === 'function' && tqFeet()) || SELW.feet, want = 1 - 2 * (portraitS ? FT[0] : FT[1]), W = innerWidth, H = innerHeight;
      if (isFinite(v.y)) camera.setViewOffset(W, H, 0, Math.round((want - v.y) / 2 * H), W, H); /* a window lower in the picture = she rides up */ }
    if (typeof cineCam === 'function') cineCam(dt); /* (1011) the crate CINEMATIC's shots, blended over the title camera (08c) */
    taimTarget(Math.atan2(cx, back)); // (466) the cursor's 3-D point, from the camera just placed
    camLook.set(P.pos.x, P.pos.y + 1, P.pos.z);
  }
  if (!selecting) try { hlaIK(dt); } catch (e) { if (!HLA.err) { HLA.err = 1; console.warn('landing arms', e); } } /* (07b) the hero landing owns BOTH arms: after every weapon solver */
  if (!selecting) try { rpgRestIK(); } catch (e) { if (!RPGR.err) { RPGR.err = 1; console.warn('rpg rest', e); } } /* (09) the rested tube: nose held down, the front hand on its grip */
  try { hbTick(dt); } catch (e) { HB.err++; if (HB.err < 4) console.error(e); } /* (Dec 13) the helper robot in HER frame (05w: under GFROOT, Y = her up -- the cube zone's faces), before gravOut */
  gravOut(P); rfTick(dt); scopeTick(dt); /* (build 891) the SNIPER SCOPE (09f) */ /* (build 822) the release reticle, drawn off the final camera (09 RF) */ // (build 226) back to the world; her body + the camera drawn through the field's turned frame. FLAT: returns at once
  timeTick(dt);
  sun.position.copy(P.pos).add(gravDirV(TIME.sunOff)); sun.target.position.copy(P.pos);
  fill.position.copy(P.pos).sub(TIME.sunOff).setY(P.pos.y + 20); fill.target.position.copy(P.pos);

  updateRockets(dt);
  try { netStep(dt); } catch (e) { NET.err = String(e && e.message || e); } /* ONLINE (11_net) */
  try { droneTick(dt); } catch (e) { DRN.err = String(e && e.message || e); } /* (1029) DRONES (12c) */
  try { botsTick(dt); } catch (e) { BOT.err = String(e && e.message || e); if (!BOT.errLogged) { BOT.errLogged = 1; console.error(e); } } /* BOT PLAYERS (12_bots) */
  if (typeof CP !== 'undefined' && CP.on) try { cpTick(dt); } catch (e) { CP.err = String(e && e.message || e); if (!CP.errLogged) { CP.errLogged = 1; console.error(e); } } /* CUBE PAINT (12i) */
  if (typeof TER !== 'undefined' && TER.on) try { terTick(dt); } catch (e) { TER.err = String(e && e.message || e); if (!TER.errLogged) { TER.errLogged = 1; console.error(e); } } /* TERRITORY (12h) */
  { const tb = performance.now(); updateBullets(dt); PERF.tb += performance.now() - tb; } chunkTick(dt); /* (build 383) the rigid chunks (09b) */ slideFxTick(dt); updateFlash(dt); updateOrbs(dt); lootTick(dt); /* (build 246) loot drops + ammo (05g) */ accTick(dt); /* (963) cosmetic accessories on the attach sockets (07d) */ warpTick(dt); ringTick(dt); styTick(dt); /* (1571) the stylized grenade fx (03g) */ /* (build 449) the shared ring fx (03c) */ /* GRID WARP (03b) */ GLOWU.uGT.value = clock; if (ROOFP.tip) ROOFP.tip.material.color.setRGB(...(clock % 1.6 < .5 ? [3, .5, 2.2] : [.25, .05, .2]));
  { const P = player, b4 = P.swapT; P.swapT += dt; if (b4 < SWAP.half && P.swapT >= SWAP.half) { setWeapon(P.swapTo); sfxEquip(weapon()); flourishStart('half'); } /* (build 375) the gun's own rack / mag / tank clunk (was a ping) */ if (b4 < SWAP.half * 2 && P.swapT >= SWAP.half * 2) flourishStart('end'); }
  updateThrow(dt);
  updateGrenades(dt);
  updateJet(dt);
  updateRebuild(dt);
  { const t0 = performance.now(); if (ENEMY.on) { if (selecting && !NET.on) { buzzTick(99, false); } /* (938) the title: the world's enemies behind it hold still (their sims ran every title frame, unseen) */ else if (!NET.freeze) { updateGolems(dt); updateRobots(dt); updateKasas(dt); const tw = performance.now(); updateWasps(dt); PERF.tw += performance.now() - tw; updateFlyers(dt); } /* ONLINE CO-OP: a guest whose host dropped holds every enemy still (11_net) */ } else { enemyHide(); buzzTick(99, false); /* (build 326, his: "I paused the enemies and that wasp noise goes nonstop") paused = silent */ } PERF.te += performance.now() - t0; } /* timed for the perf panel */ /* ENEMIES OFF: frozen + hidden */ updateGreens(dt); updateSky(dt); portalTick(dt); craneTick(dt); try { sfTick(dt); } catch (e) { SF.err++; if (SF.err < 4) console.error(e); } try { pkTick(dt); } catch (e) { PK.err++; if (PK.err < 4) console.error(e); } if (ENEMY.on && !NET.freeze) hiveTick(dt); updateMechShots(dt); updateSparks(dt); hpTick(dt); powerTick(dt); bootFx(dt); landTick(); bombBtnTick(); updateSteps(dt); updateFire(dt); { const k = .8 + .35 * Math.sin(clock * 2.6); golemGlow.color.setRGB(.25 * k, 1.9 * k, 2.2 * k); }
  updateNightLights(dt);
  updateSaucers(dt);
  cubeZoneTick(dt); voxTick(dt); /* (build 248) the voxel sandbox (02b) */ if (ENEMY.on) updateCentipedes(dt); /* (build 241) the centipede (05f) */ puzzleTick(dt); /* the puzzle kit (05h) */ rubikTick(dt); /* the RUBIK CUBE sandbox (05n) */ armsTick(dt); /* the chamber RARM + IRIS (05r) */ if (typeof boomboxTick === 'function') boomboxTick(dt); /* the deployable boombox sandbox (05s) */ try { netCoopAfter(dt); } catch (e) { NET.err = 'coop ' + e.message; } /* ONLINE CO-OP: the guest's enemies put where the host's are (11_net) */ // (build 229) the cube planet's switches + its POWERED glow (05e)
  updateChunks(); ugTick(dt); try { arnTick(dt); } catch (e) { if (!ARN.err) { ARN.err = 1; console.warn('arena', e); } } try { if (typeof hublTick === 'function') hublTick(dt); } catch (e) { if (!HUBL.err) { HUBL.err = 1; console.warn('hub life', e); } } /* (12g HUB LIFE) */ try { conTick(dt); } catch (e) { if (!CON.err) { CON.err = 1; console.warn('construct', e); } } /* (05za) THE CONSTRUCT */ /* (05y) the ball arena sandbox */ /* (958) the underground (01b) */
  updateAppear(dt);
  ground.position.set(Math.round(P.pos.x / 8) * 8, 0, Math.round(P.pos.z / 8) * 8);
  updateDebris(dt); barrelTick(dt); /* (build 576) the red barrels: intact instances + flying pieces (05i) */
  updateParts(dt);
  flash.intensity = damp(flash.intensity, 0, 9, dt);
}

buildLevel();
camLook.set(player.pos.x, 1, player.pos.z);
// ---------------------------------------------------------------- SHADER PRE-WARM (his: in Korajin "compiling shaders was the biggest hiccup").
// Behind the loading card, every piece that only appears mid-play is shown for ONE frame and drawn through BOTH paths (the look's post target
// and the plain canvas: different program variants), so its shader compiles now, not the first time a rocket flies or night falls.
// Lights never get added later (the night pool + the gun light exist from boot), so nothing recompiles on a light count change either.
// ---------------------------------------------------------------- GI: GROUND RADIANCE CASCADES (build 99, gi.js; Korajin's light cascade)
// The map is rebuilt every GIM.every s round her: OCCLUDERS = every block / static box in the lowest GIM.occH m; EMITTERS = the neon blocks
// (pillar strips, trim bands, glass, door frames -- weaker the higher they sit), lamps, crystals, orbs, the reactor, the waterfall pool.
const GI = makeGI(renderer, { N: 256, W: 48, farN: 128, farW: 144, K: 1.5, K2: .85, xf: .22, H: 1.8, Hb: .55 });
const GIM = { every: .3, t: 0, farEvery: 1.2, ft: 0, occH: 1.6, emitH: 7 };
const GICOL = { pj1: [.2, .95, 1, 1.2], pj2: [1, .18, .75, 1.3], pj4: [.25, .9, 1, .7], pj9: [1, .18, .75, 1.3], pj8: [.3, .9, 1, .35] }; // r, g, b, strength
const _gc = new THREE.Color();
// one pass over the level fills a field (near: every GIM.every s; far: every GIM.farEvery s, ~3x the area at ~1 m texels)
function giFill(F) {
  const P = player; F.begin(P.pos.x, P.pos.z);
  for (const c of cells.values()) { const x = c.i * CELL, z = c.k * CELL, y = c.j * CELL; if (!F.inside(x, z)) continue;
    const e = GICOL[c.fam]; if (e && y < GIM.emitH) { _gc.setRGB(e[0], e[1], e[2]); F.emit(x + CELL / 2, z + CELL / 2, CELL * .6, _gc, e[3] * Math.exp(-y / 3)); continue; }
    if (y < GIM.occH) F.occ(x, z, x + CELL, z + CELL); }
  for (const b of STATIC) if (b.min.y < GIM.occH && b.max.y - Math.max(b.min.y, 0) > .5 && F.inside(b.min.x, b.min.z, 400)) F.occ(b.min.x, b.min.z, b.max.x, b.max.z);
  for (const L of LAMPS) F.emit(L.pos.x, L.pos.z, .7, _gc.setHex(L.col), 2.2);
  for (const b of barrels) if (b.alive) F.emit(b.pos.x, b.pos.z, .6, _gc.setRGB(1, .45, .12), 2.4); // (build 126) the barrel fires
  for (const C of CRYSTALS) F.emit(C.pos.x, C.pos.z, .7, _gc.setHex(C.col), 1.5);
  for (const O of ORBS) if (O.g.visible) F.emit(O.g.position.x, O.g.position.z, .5, _gc.setHex(ORB_KINDS[O.kind].a), 1.6);
  F.emit(2.45, -21.75 + SLICE.dz, .45, _gc.setRGB(1, .2, .8), 2.5);   // the reactor canister
  F.emit(0, -24.7 + SLICE.dz, 1, _gc.setRGB(.2, .95, 1), 1.4);        // the waterfall pool
  F.end();
}
function giMap(dt) {
  if (!GI.on) return; GIM.t -= dt; GIM.ft -= dt;
  if (GIM.t <= 0) { GIM.t = GIM.every; giFill(GI.near); }
  if (GIM.ft <= 0) { GIM.ft = GIM.farEvery; giFill(GI.far); }
}
function giSweep(root) { root.traverse(o => { if (!o.isMesh || !o.material) return; for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) GI.patch(m, o.isSkinnedMesh); }); }
/* (946, his: "it loads, PRESS START, the title -- then it RESETS (iOS killed the tab: memory)") the BOOT warm is the TITLE's only: the material patches + the
   stage's programs. The play world's textures (~170 MB decoded, more with mips on the GPU) are no longer uploaded behind the title -- the play loader's
   warmAll does that at START, as it always also did */
function warmTitle() { const t0 = performance.now(); try { warpSweep(); kSweep(scene); kSweep(stage); try { ehitSweep(); accentSweep(true); } catch (e) {} giSweep(scene);
  const culled = []; stage.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } }); postDraw(renderer, stage, camera); renderer.render(stage, camera); for (const o of culled) o.frustumCulled = true; } catch (e) { console.warn('warm title', e); }
  console.log('[warm title] programs', renderer.info.programs.length, Math.round(performance.now() - t0) + ' ms'); }
// (1207, his: "the loading screen hitches and stutters") the title's warm, ASYNC: every program the title needs compiles through renderer.compileAsync (three
// polls KHR_parallel_shader_compile, so the link happens off the main thread where the GPU offers it) with a frame yielded between steps; only then the one
// render that uploads the textures. The old warmTitle was one synchronous render that compiled everything at once (the worst block of the whole boot).
// Perf DEBUG: TITLE WARM ASYNC / SYNC (santa.twarm)
const TWARM = window.TWARM = { async: (() => { try { return localStorage.getItem('santa.twarm') !== 'SYNC'; } catch (e) { return true; } })(), ms: 0 };
/* (1829, his title death on 1826: died 3 s into the title at progs 139, LOW) TITLE WARM PACED: on LOW / SAFE BOOT the title's stage compile -- one compileAsync over the
   whole stage, ~55 programs in one go (iOS has no parallel compile: one synchronous spike, the phone died mid-way) -- runs ONE MESH AT A TIME, a frame's breath every
   TWARM.step new programs or 10 ms. The same programs end up warm; nothing freed. Perf DEBUG: TITLE WARM PACED (LOW) ON / OFF (santa.twpaced) */
TWARM.paced = (() => { try { return localStorage.getItem('santa.twpaced') !== '0'; } catch (e) { return true; } })(); TWARM.step = SAFEBOOT.on ? 2 : 4; /* (1837) SAFE: half the rate */ TWARM.frames = 0; TWARM.peak = 0;
async function warmPaced(root) { const L = []; root.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) L.push(o); });
  let p0 = renderer.info.programs.length, t = performance.now(); TWARM.frames = 0; TWARM.peak = 0;
  for (const o of L) { try { renderer.compile(o, camera, root); } catch (e) {} const n = renderer.info.programs.length - p0;
    if (n >= TWARM.step || performance.now() - t > 10) { TWARM.peak = Math.max(TWARM.peak, n); await nextFrame(); TWARM.frames++; p0 = renderer.info.programs.length; t = performance.now(); } }
  TWARM.peak = Math.max(TWARM.peak, renderer.info.programs.length - p0); }
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
async function warmTitleAsync() { bbStep('title warm'); setTimeout(() => { if (BBSTEP.s === 'title warm' || BBSTEP.s === 'title first frames') bbStep(''); }, 30000); const t0 = performance.now(), ph = TWARM.ph = [['start', Math.round(t0)]]; warpSweep(); kSweep(scene); kSweep(stage); try { ehitSweep(); accentSweep(true); } catch (e) {} giSweep(scene); ph.push(['sweeps', Math.round(performance.now())]); await nextFrame();
  const culled = []; stage.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  ph.push(['compile0', Math.round(performance.now())]); try { if (TWARM.paced && (SAFEBOOT.on || MEMSAFE.low)) await warmPaced(stage); else if (renderer.compileAsync) await renderer.compileAsync(stage, camera); } catch (e) { console.warn('warm title async', e); } ph.push(['compiled', Math.round(performance.now())]); await nextFrame();
  /* (1530, the stress run: a 1.4 s frame right after STORY, +10 programs: the stage's chamber pieces, her, the pistol and her arm drawn through the LOOK's
     render target -- the title only compiled the canvas variant) the render-target variant too, one top-level piece per frame while the title idles */
  /* (1684, his title death at 9-14 s on 1683, tiny numbers: the one burst on the title is ~120 programs compiling in a few seconds -- this look-path warm +
     the hero's) phones (LOW) skip this warm too, as SAFE BOOT does: STORY's first frames compile those under the loader instead */
  if (!SAFEBOOT.on && !MEMSAFE.low) try { if (!WARMUP.rt) WARMUP.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); for (const o of [...stage.children]) { const pv = renderer.getRenderTarget(); renderer.setRenderTarget(WARMUP.rt); try { renderer.compile(o, camera, stage); } finally { renderer.setRenderTarget(pv); } await nextFrame(); } } catch (e) { console.warn('warm title rt', e); } ph.push(['compiled rt', Math.round(performance.now())]);
  try { postDraw(renderer, stage, camera); renderer.render(stage, camera); } catch (e) { console.warn('warm title', e); } for (const o of culled) o.frustumCulled = true; ph.push(['rendered', Math.round(performance.now())]);
  bbStep('title first frames'); setTimeout(() => { if (BBSTEP.s === 'title first frames') bbStep(''); }, 6000); /* (1837) the black box names the title's phase: a death says warm / first frames / later */
  TWARM.ms = Math.round(performance.now() - t0); console.log('[warm title async] programs', renderer.info.programs.length, TWARM.ms + ' ms'); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TITLE WARM ' + (TWARM.async ? 'ASYNC (compileAsync)' : 'SYNC (old)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TWARM.async = !TWARM.async; try { localStorage.setItem('santa.twarm', TWARM.async ? 'ASYNC' : 'SYNC'); } catch (er) {} l(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TITLE WARM PACED (LOW / SAFE): ' + (TWARM.paced ? 'ON (one mesh at a time)' : 'OFF (one burst)') + (TWARM.frames ? ' -- last ' + TWARM.frames + ' frames, peak ' + TWARM.peak + ' progs/frame' : ''); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TWARM.paced = !TWARM.paced; try { localStorage.setItem('santa.twpaced', TWARM.paced ? '1' : '0'); } catch (er) {} l(); }); perfRow('DEBUG', b); }, 0);
/* (1446) LOW: the core SFX decode AFTER spawn, one at a time (was all at once at the start of the play load -- the load-time peak his phone died in) */
function sfxAfterSpawn() { const iv = setInterval(() => { if (selecting || (typeof WARMUP !== 'undefined' && WARMUP.hold)) return; clearInterval(iv); let L = []; try { L = (typeof sndHot === 'function' ? sndHot() : Object.keys(SNDRAW)).filter(n => SNDRAW[n] && !SND[n]); } catch (e) {}
  let i = 0; const st = setInterval(() => { if (i >= L.length) { clearInterval(st); return; } try { sndGet(L[i++]); } catch (e) {} }, 120); }, 500); }
function warmAll() { if (LOWWARM.act()) return; const ex = placeDetach(); try { warmAll0(); } finally { placeAttach(ex); } }
function warmAll0() {
  giSweep(scene);
  const t0 = performance.now(), shown = [], tmp = new THREE.Group(), WST = !(LOADLEAN.on && MEMSAFE.low && !selecting); /* (1446) LOW: the title stage is not warmed during the play load */
  tmp.position.copy(camera.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 6);
  const r = new THREE.Group(); r.add(new THREE.Mesh(rocketGeo, rocketMat), new THREE.Mesh(noseGeo, noseMat)); tmp.add(r);
  const nd = new THREE.Mesh(nadeGeo, nadeMat); nd.position.x = 1; tmp.add(nd, new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), nadeLed));
  scene.add(tmp);
  const showAll = root => root.traverse(o => { if (!o.visible && !o.isLight) { o.visible = true; shown.push(o); } });   /* never a hidden LIGHT: that compiled every material once more for a light set play never uses */
  showAll(scene); if (WST) showAll(stage);
  const dc = debMesh.count, rc = rainMesh.count; debMesh.count = Math.max(1, dc); rainMesh.count = Math.max(1, rc);
  const dbx = WARMUP.on ? warmDebris() : null; /* (1059) every block family's falling-debris meshes (own + Rapier), one instance each */
  /* (1059) ...and EVERY instanced mesh that sits at count 0 until its first use (flying chunks 09b, wall-run fx 07b, ring marks 03c ...): a count-0 mesh draws
     nothing, so it never compiled here -- it did on the first blast in play. One instance for this frame. */
  const z0 = []; if (WARMUP.on) for (const root of (WST ? [scene, stage] : [scene])) root.traverse(o => { if (o.isInstancedMesh && o.count === 0 && o.instanceMatrix.count > 0) { o.count = 1; z0.push(o); } });
  warpSweep(); /* GRID WARP (03b): patched before the compile */ kSweep(scene); if (WST) kSweep(stage); try { ehitSweep(); accentSweep(true); } catch (e) {} giSweep(scene);
  // (frame-rate pass) un-culled for this one frame: everything off screen / outside the shadow box compiles its program AND its shadow-depth program too
  const culled = []; for (const root of (WST ? [scene, stage] : [scene])) root.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  try { postDraw(renderer, scene, camera); renderer.render(scene, camera); if (WST) { postDraw(renderer, stage, camera); renderer.render(stage, camera); } } catch (e) { console.warn('warm', e); }
  /* (1059) and the LOOK path's variants (a render target = linear, no tone map) for everything shown, compiled outright: measured, a count-0 mesh (the flying
     chunks) still came out of this frame with only its canvas variant, and compiled its look variant on the first blast in play */
  if (WARMUP.on) try { if (!WARMUP.rt) WARMUP.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); const pv = renderer.getRenderTarget(); renderer.setRenderTarget(WARMUP.rt); renderer.compile(scene, camera); renderer.setRenderTarget(pv); } catch (e) { console.warn('warm rt', e); }
  for (const o of culled) o.frustumCulled = true;
  for (const o of shown) o.visible = false;
  debMesh.count = dc; rainMesh.count = rc; scene.remove(tmp); if (dbx) dbx(); for (const o of z0) o.count = 0;
  console.log('[warm] programs', renderer.info.programs.length, Math.round(performance.now() - t0) + ' ms');
}
/* THE PLAY LOADER (his, 696: "after START it took very long, showed the first frame, then froze ~1 minute with the phone heating, then ran with
   stutter... maybe we need a second loading screen"): START now raises the loading screen again (the same #load art + bar, rebuilt -- its CSS stays
   in the page) and, behind it, compiles every program play will need: everything shown + un-culled (as warmAll), then renderer.compileAsync on the
   play scene and the stage (KHR_parallel_shader_compile where the GPU has it: the compiles run off the main thread), then warmAll's real renders
   (post chain, shadow-depth programs, the debris / rain / rocket / grenade pools), then ~1.2 s of play under the cover (enemies + pickups that spawn
   at the start compile there) and one more patch + warm pass. Then it fades. PLOAD logs the program count at the fade and 20 s later. */
/* (879, his +9 GPU textures per quit -> START round trip): the PLAY LOADER's warm-up ZOO (one skinned clone of each enemy, fresh street / lay materials,
   proxy boxes) was dropped with scene.remove() only -- every skinned clone's Skeleton keeps a float bone texture (8 + 1 of them a START), and the fresh
   materials / boxes their GPU state. On removal: skeletons disposed; geometry / materials / textures the world or the enemy templates still use are kept. */
function ploadZooFree(zoo) { zoo.traverse(o => { if (o.skeleton) o.skeleton.dispose(); if (o.geometry && o.geometry.userData.zooOwn) o.geometry.dispose();
  for (const m of o.material ? [].concat(o.material) : []) if (m.userData.zooOwn) m.dispose(); }); } /* only what the zoo made for itself (marked zooOwn): the shared materials it warms stay compiled */
/* ================================================================ WARM-UP (1059, his Dec 6: "when you start the game and then first contact with the enemy, it always
   freezes ... five or seven seconds, then it went black, then it came back and I was exploded. It always screws the audio" + "the second loading screen: the
   music sounds like a record skipping, and he speaks at the same time ... if we staggered the loading in a periodic, methodical way"). Measured headless
   (tools/firstcontact.mjs): the play loader already compiled ~415 programs, but play still made ~60 more -- 45 of them in ONE frame (13 s headless) when her
   head-lamp SPOT LIGHT was hidden by the death hold / respawn blink (fixed in 11_net gearHide: a light dims, never hides), the rest on first use: the falling
   DEBRIS of each block family (own + Rapier meshes, made on the first carve), the dropped-gun PICKUPS (rim-lit clones, made on the first kill), the hero death
   SHATTER + boom, the respawn SHIELD shell. WARMUP adds those to the play loader's rehearsal, uploads the textures and decodes the sounds STAGGERED (a few
   ms of work a frame, so the loader's emblem + audio keep running), compiles one batch of objects per frame where the GPU has no parallel compile (iPhone),
   holds her (no input, no damage, bots hold fire) until it is done, then READY... GO!. The loader MUSIC fades out under it (the <audio> element feeds
   WebAudio through the main thread on iOS: every long frame skipped it, "a record skipping") and comes back after GO; music
   ducks under every voice line. Online: each phone says 'wu' (warming / done); the host holds the round clock and its bots' fire at a match start while
   anyone is still warming (WARMUP.netMax s at most). Perf DEBUG: WARM-UP ON / OFF (santa.warmup; OFF = the 1058 loader, for A/B) + the FIRST 30 s readout:
   the longest frame of the match's first 30 s and what compiled / uploaded in it (WARMUP.stat; JAX.WARMUP). */
/* (1275, his START -> reset loop: the tab killed for memory) WARM-UP LEVEL: FULL = everything (1274's first-use FX draws + the hero-death clone), LIGHT = the
   rehearsal without those two (less held at the peak), OFF = the 1058 loader. Default LIGHT on a phone, FULL elsewhere. Perf DEBUG: WARM-UP (santa.wulvl). */
const WARMUP = { lvl: (() => { try { const v = localStorage.getItem('santa.wulvl'); if (v === 'FULL' || v === 'LIGHT' || v === 'OFF') return v; if (localStorage.getItem('santa.warmup') === '0') return 'OFF'; } catch (e) {} return MEMSAFE.cap ? 'LIGHT' : 'FULL'; })(),
  on: (() => { try { const v = localStorage.getItem('santa.wulvl'); if (v) return v !== 'OFF'; return localStorage.getItem('santa.warmup') !== '0'; } catch (e) { return true; } })(), hold: false, budget: 8, netMax: 25,
  music: (() => { try { return localStorage.getItem('santa.ldmusic') !== 'play'; } catch (e) { return true; } })(), peers: new Map(), stat: null, ms: 0, extra: 0 };
/* the debris meshes (03 famDeb + 02c rphMesh) of every block family in the world, made now (they are kept for play anyway) and drawn one instance each for the
   warm render; returns the restore */
function warmDebris() { const L = [], far = new THREE.Matrix4().makeTranslation(0, -9000, 0);
  const fams = new Set(Object.keys(FAM)); try { for (const c of cells.values()) if (c.fam) fams.add(c.fam); } catch (e) {}
  try { for (const f of fams) { try { const a = famDeb(f); if (a) L.push(a); } catch (e) {} try { if (typeof rphMesh === 'function') L.push(rphMesh(f)); } catch (e) {} }
    if (typeof rphMesh === 'function') try { L.push(rphMesh('base')); } catch (e) {} } catch (e) { console.warn('[warmup] debris', e); }
  const keep = L.map(m => [m, m.count, m.visible]); for (const m of L) { if (m.count === 0) { m.setMatrixAt(0, far); m.instanceMatrix.needsUpdate = true; } m.count = Math.max(1, m.count); m.visible = true; }
  WARMUP.deb = L.length; return () => { for (const [m, c, v] of keep) { m.count = c; m.visible = v; } }; }
/* the BLACK FRAME ("froze, went black, came back"): a lost WebGL context (iOS memory pressure) -- three restores it itself; counted here, on the readout */
WARMUP.lost = 0; renderer.domElement.addEventListener('webglcontextlost', () => { WARMUP.lost++; WARMUP.lostAt = Math.round(performance.now() / 1000); console.warn('[warmup] WebGL CONTEXT LOST'); });
/* a frame budget: true when this frame's slice is spent (the caller awaits a frame) */
const wuFrame = () => new Promise(r => requestAnimationFrame(() => r()));
/* (1946, his cube arena on 1944: '+32..+42 programs in play', lookRender spikes with +5 compiles) ZONE POST-WARM: in the small zones (the CUBE, the ball ARENA)
   everything there gets used, but the loader's warm compiled before the zone settled (its lights / fog / env / materials change after), and some pieces are made
   on first use (the block-debris families). ZPW.delay s after the loader: every block family's debris mesh is made, then every top-level set is compiled again
   on the path play draws with (wuPathCompile; cached programs cost nothing), paced: <= ZPW.prog new programs / ZPW.ms a frame. Not in the open city (it would add
   programs nobody draws). Perf PERFORMANCE: ZONE POST-WARM ON / OFF (santa.zpw) */
const ZPW = { on: (() => { try { return localStorage.getItem('santa.zpw') !== '0'; } catch (e) { return true; } })(), rCube: 70, rArena: 110, delay: 2.5, prog: 2, ms: 4, done: false, n: 0, ms0: 0 };
function zpwZone() { return (typeof CZ !== 'undefined' && CZ.on) || (typeof ARN !== 'undefined' && ARN.on); }
setInterval(() => { if (!ZPW.on || ZPW.done || ZPW.busy || !zpwZone() || selecting || (typeof WARMUP !== 'undefined' && WARMUP.hold) || (typeof PLOAD !== 'undefined' && PLOAD.on)) { if (WARMUP && WARMUP.hold) ZPW.t0 = 0; return; }
  if (!ZPW.t0) { ZPW.t0 = performance.now(); return; } if (performance.now() - ZPW.t0 < ZPW.delay * 1000) return; ZPW.busy = true; const t0 = performance.now(), p0 = renderer.info.programs.length;
  try { if (typeof FAM !== 'undefined' && typeof famDeb === 'function') for (const k of Object.keys(FAM)) try { famDeb(k); } catch (e) {} } catch (e) {}
  const cz = typeof CZ !== 'undefined' && CZ.on, C = cz ? CZ.c : ARN.c, R = cz ? ZPW.rCube : ZPW.rArena, B = new THREE.Box3(), L = [];
  for (const o of scene.children) { if (o.isInstancedMesh && o.count === 0 && /^famDeb$/.test(o.userData._by || '')) { L.push(o); continue; } /* the debris families */ if (o.frustumCulled === false) { L.push(o); continue; } /* camera-following fx (the weather) */ try { B.setFromObject(o); } catch (e) { continue; } if (B.isEmpty() || B.distanceToPoint(C) < R) L.push(o); } /* only what lies near the zone (the city under the cube: not) */
  let i = 0; const step = () => { const f0 = performance.now(), n0 = renderer.info.programs.length;
    while (i < L.length && performance.now() - f0 < ZPW.ms && renderer.info.programs.length - n0 < ZPW.prog) { const o = L[i++]; if (!o || !o.parent) continue; try { wuPathCompile(o, scene); } catch (e) {} }
    if (i < L.length) requestAnimationFrame(step); else { ZPW.done = true; ZPW.busy = false; ZPW.n = renderer.info.programs.length - p0; ZPW.ms0 = Math.round(performance.now() - t0); console.log('[zone post-warm] +' + ZPW.n + ' programs, ' + ZPW.ms0 + ' ms'); } };
  requestAnimationFrame(step); }, 500);
setTimeout(() => { if (window.JAX) window.JAX.ZPW = ZPW; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'ZONE POST-WARM (cube / ball arena): ' + (ZPW.on ? 'ON' + (ZPW.done ? ' (+' + ZPW.n + ' programs, ' + ZPW.ms0 + ' ms)' : '') : 'OFF'); l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ZPW.on = !ZPW.on; try { localStorage.setItem('santa.zpw', ZPW.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
const LDSTG = { on: (() => { try { return localStorage.getItem('santa.ldstaged') !== '0'; } catch (e) { return true; } })(), last: false, tMB: 1, prog: 3, gap: 50 };
/* staged: a HARD rate, not only a frame budget (with nothing drawn the frames are free, so ms slices ran back to back): <= tMB MB of texture / <= prog new
   programs a slice, slices >= gap ms apart */
async function stgYield(t0) { await wuFrame(); const w = LDSTG.gap - (performance.now() - t0); if (w > 0) await new Promise(r => setTimeout(r, w)); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'LOAD STAGED (LOW / SAFE): ' + (LDSTG.on ? 'ON (her clips first, the world paced after)' : 'OFF (the world drawn from START)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LDSTG.on = !LDSTG.on; try { localStorage.setItem('santa.ldstaged', LDSTG.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('DEBUG', b); }, 0);
async function wuEach(list, f, budget = WARMUP.budget) { let t = performance.now(); for (const x of list) { try { f(x); } catch (e) {} if (performance.now() - t > budget) { await wuFrame(); t = performance.now(); } } }
/* every texture the world draws, uploaded a few ms a frame (instead of all inside the first warm render) */
/* (1635, his arena-on-blades GL loss: 421 shaders on a LOW phone -- measured, the play loader warmed the WHOLE game in the arena and ~9% of it was used) PER-PLACE
   WARM: in a SANDBOX, top-level sets whose bounds lie more than PLACEW.r m from her are left out of the loader's warm (textures, programs, the warm render) --
   the main city's slice, the freighter, the crane, far streets. Kept always: her root (every gun, the arm, the jetpack), lights, the top-level instanced /
   points pools (fx, debris, cells) and anything parked below the world. Outside a sandbox nothing changes. Perf PERFORMANCE: PER-PLACE WARM (santa.placew). */
const PLACEW = { on: (() => { try { return localStorage.getItem('santa.placew') !== '0'; } catch (e) { return true; } })(), r: 150, last: 0 };
/* (1635) (a) LOW WARM = THE RESTORE POLICY (LOW only, default OFF, for his A/B): the loader uploads + compiles only what is near / in view (07 rstlNear: her
   root included) + the pools, no warm render; once it ends the capped background compile (07 RSTB, nearest first, 170) takes the rest. Less GPU memory;
   a first new enemy / gun can compile in play. Perf PERFORMANCE: LOW WARM (santa.lowwarm). */
const LOWWARM = { on: (() => { try { return localStorage.getItem('santa.lowwarm') === '1'; } catch (e) { return false; } })() }; LOWWARM.act = () => (LOWWARM.on || SAFEBOOT.on) && MEMSAFE.low && !selecting; /* (1736, his safe-mode death in COMPILE SCENE at 470 programs) SAFE BOOT (after a crash) loads near-only too: measured peak 584 -> 414 */
setTimeout(() => { if (window.JAX) window.JAX.LOWWARM = LOWWARM; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'LOW WARM: ' + (LOWWARM.on ? 'NEAR ONLY (LOW: the loader warms what is near + in view; the rest in the background up to the cap)' : 'FULL (the whole game, as before)') + ' -- next load'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LOWWARM.on = !LOWWARM.on; lb(); try { localStorage.setItem('santa.lowwarm', LOWWARM.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
function placeEx() { if (LOWWARM.act()) { const near = new Set(rstlNear()); return scene.children.filter(o => !near.has(o) && o !== GFROOT && !o.isLight && !o.isCamera && !o.isInstancedMesh && !o.isPoints); }
  if (!PLACEW.on || !SBNOW) return []; const P = player.pos, B = new THREE.Box3(), out = [];
  for (const o of scene.children) { if (o === GFROOT || o.isLight || o.isCamera || o.isInstancedMesh || o.isPoints) continue; try { B.setFromObject(o); } catch (e) { continue; } if (B.isEmpty() || B.max.y < -50) continue;
    if (B.distanceToPoint(P) > PLACEW.r) out.push(o); } return out; }
function placeDetach() { const ex = placeEx(); for (const o of ex) scene.remove(o); PLACEW.last = ex.length; return ex; }
function placeAttach(ex) { for (const o of ex) scene.add(o); }
setTimeout(() => { if (window.JAX) window.JAX.PLACEW = PLACEW; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'PER-PLACE WARM: ' + (PLACEW.on ? 'ON (a sandbox warms only what is within ' + PLACEW.r + ' m + her kit + the pools' + (PLACEW.last ? '; ' + PLACEW.last + ' far sets left out' : '') + ')' : 'OFF (the whole game, everywhere)'); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PLACEW.on = !PLACEW.on; lb(); try { localStorage.setItem('santa.placew', PLACEW.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
async function wuTextures() { const ex = placeDetach(); let pr; try { pr = wuTextures0(); } finally { placeAttach(ex); } return pr; }
async function wuTextures0() { const T = new Set(); for (const root of [scene, stage]) root.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { for (const k in m) { const t = m[k]; if (t && t.isTexture) T.add(t); }
    if (m.uniforms) for (const u in m.uniforms) { const v = m.uniforms[u] && m.uniforms[u].value; if (v && v.isTexture) T.add(v); } } });
  const P = renderer.properties, todo = [...T].filter(t => { try { return !P.get(t).__webglTexture && !t.isRenderTargetTexture && (t.image || t.isDataTexture); } catch (e) { return false; } });
  WARMUP.tex = todo.length; if (!LDSTG.last) { await wuEach(todo, t => renderer.initTexture(t)); return; }
  let b = 0, t0 = performance.now(); for (const t of todo) { try { renderer.initTexture(t); } catch (e) {} const i = t.image; b += i && i.width ? i.width * i.height * 4 * (t.generateMipmaps ? 1.33 : 1) : 262144; if (b >= LDSTG.tMB * 1e6) { await stgYield(t0); b = 0; t0 = performance.now(); } } }
/* every SFX / voice still raw, decoded a couple a frame (decodeAudioData is async, but each call copies + parses on the main thread first) */
async function wuSounds() { const L = (typeof sndHot === 'function' ? sndHot() : Object.keys(SNDRAW)).filter(n => SNDRAW[n]); /* (1431, 06) the HOT set only: the core SFX, not every voice / extra (decoded audio memory) */ WARMUP.snd = L.length; let i = 0; for (const n of L) { try { sndGet(n); } catch (e) {} if (++i % 3 === 0) await wuFrame(); } }
/* the compile, STAGGERED where the GPU has no parallel compile (KHR_parallel_shader_compile -- iPhones don't): the scene's top-level objects in slices of
   ~WARMUP.budget ms, each compiled against the real scene (its lights), a frame between slices; with the extension, three's own one-call compile (off-thread) */
/* (1735, his safe-mode death in the play loader's COMPILE SCENE: 470 programs, 134 MB) the loader compiled the scene for the CANVAS path here and warmAll then
   for the LOOK's target again -- with the look on, play draws the world only through the look's target, so the canvas variants were never used. ONE PATH:
   compiled for the path play draws with. Perf PERFORMANCE: LOADER COMPILE PATH (santa.wupath). */
const WUPATH = { look: (() => { try { return localStorage.getItem('santa.wupath') !== 'both'; } catch (e) { return true; } })() };
const WUGOL = { on: (() => { try { return localStorage.getItem('santa.wugol') !== '0'; } catch (e) { return true; } })() };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'LOADER WARMS A GOLEM: ' + (WUGOL.on ? 'ON' : 'OFF') + ' -- next load'; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WUGOL.on = !WUGOL.on; l(); try { localStorage.setItem('santa.wugol', WUGOL.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
function wuPathCompile(o, sc) { if (WUPATH.look && KL.on) { if (!WARMUP.rt) WARMUP.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); const pv = renderer.getRenderTarget(); renderer.setRenderTarget(WARMUP.rt); try { return renderer.compile(o, camera, sc); } finally { renderer.setRenderTarget(pv); } } return renderer.compile(o, camera, sc); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'LOADER COMPILE PATH: ' + (WUPATH.look ? 'LOOK ONLY (the path play draws with)' : 'BOTH (canvas + look: the old double set)') + ' -- next load'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WUPATH.look = !WUPATH.look; lb(); try { localStorage.setItem('santa.wupath', WUPATH.look ? 'look' : 'both'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
/* (1736) the LOADER BUDGET in LOW: after COMPILE SCENE, programs over LDB.progs or GPU textures over LDB.texMB go to the black box's events ('OVER BUDGET ...'), so
   a death record says it */
const LDB = { progs: 250, texMB: 80 };
function ldBudget(step) { try { if (!MEMSAFE.low) return; const p = renderer.info.programs.length, t = Math.round(JAX.mem ? JAX.mem(1).mb : 0); if (p > LDB.progs || t > LDB.texMB) { const m = 'OVER BUDGET ' + step + ': progs ' + p + '/' + LDB.progs + ' tex ' + t + '/' + LDB.texMB + ' MB'; console.warn('[budget]', m); if (typeof bbEv === 'function') bbEv(m); if (typeof BB !== 'undefined') BB.ovb = m; } } catch (e) {} }
async function wuCompile(sc, safe) { if (renderer.extensions.has('KHR_parallel_shader_compile')) { const ex = sc === scene ? placeDetach() : []; let pr; try { pr = safe(sc); } finally { placeAttach(ex); } return pr; } const skip = new Set(sc === scene ? placeEx() : []), kids = [...sc.children].filter(o => !skip.has(o)), p0 = renderer.info.programs.length;
  if (LDSTG.last) { /* staged: mesh by mesh (one per material + kind), a slice ends at LDSTG.prog new programs */ const seen = new Set(), L = [];
    for (const k of kids) k.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return; const key = [].concat(o.material).map(m => m && m.uuid).join() + (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : '') + (o.morphTargetInfluences ? 'm' : '') + (o.isPoints ? 'p' : o.isLine ? 'l' : o.isSprite ? 'S' : ''); if (!seen.has(key)) { seen.add(key); L.push(o); } });
    let n0 = renderer.info.programs.length, t0 = performance.now(); for (const o of L) { try { wuPathCompile(o, sc); } catch (e) {} if (renderer.info.programs.length - n0 >= LDSTG.prog) { await stgYield(t0); n0 = renderer.info.programs.length; t0 = performance.now(); } }
    WARMUP.extra += renderer.info.programs.length - p0; return; }
  await wuEach(kids, o => wuPathCompile(o, sc)); WARMUP.extra += renderer.info.programs.length - p0; }
/* (1077, his online: "the first time an AI enemy shoots her, it freezes") a HERO WARMED FOR PLAY: online, a host's bots and every player are drawn as PUPPETS
   of their hero (11 netPuppet: a skeleton clone, the hero's own materials); heroes nobody here wears are freed at START (08 heroFree), so the first bot / player
   on screen LOADED its hero mid-match (parse, Draco, textures) and compiled all of it in one frame. wuHero: a throwaway clone, patched exactly as play patches a
   new object (newObjPatch: look, GI, hit flash), its textures uploaded and each mesh compiled for BOTH render paths (canvas + the look's linear target), plus
   the plain variant its death shatter uses -- one mesh a slice. The play loader runs it for every hero in the room; a puppet whose hero loads later waits for it. */
async function wuHero(rec) { if (!rec || !rec.scene || rec.playWarm) return; rec.playWarm = 1; const t0 = performance.now();
  try { const c = skClone(rec.scene), lz = []; c.traverse(o => { if (o.isLight) lz.push(o); }); for (const l of lz) l.removeFromParent();
    c.position.set(camera.position.x + 600, camera.position.y, camera.position.z + 600); scene.add(c); c.traverse(o => { o.visible = true; if (o.isMesh) o.frustumCulled = false; }); c.updateMatrixWorld(true);
    try { newObjPatch(scene); } catch (e) {}
    const T = new Set(), ms = []; c.traverse(o => { if (!o.isMesh) return; ms.push(o); for (const m of [].concat(o.material)) if (m) for (const k in m) if (m[k] && m[k].isTexture) T.add(m[k]); });
    await wuEach([...T], t => renderer.initTexture(t));
    if (!WARMUP.rt) WARMUP.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    const both = o => { renderer.compile(o, camera, scene); const pv = renderer.getRenderTarget(); renderer.setRenderTarget(WARMUP.rt); renderer.compile(o, camera, scene); renderer.setRenderTarget(pv); };
    const box = new THREE.BoxGeometry(.1, .1, .1), seen = new Set();
    await wuEach(ms, o => { both(o); if (o.isSkinnedMesh) for (const m of [].concat(o.material)) if (m && !seen.has(m)) { seen.add(m); const p = new THREE.Mesh(box, m); p.position.copy(c.position); scene.add(p); p.updateMatrixWorld(true); try { both(p); } finally { scene.remove(p); } } });
    scene.remove(c); c.traverse(o => { if (o.skeleton) o.skeleton.dispose(); }); box.dispose(); } catch (e) { console.warn('[warmup] hero', rec.def && rec.def.id, e); }
  rec.playWarmDone = 1; console.log('[warmup] hero', rec.def && rec.def.id, Math.round(performance.now() - t0) + ' ms'); }
/* every hero in the room (players + the host's bots, from their state packets), loaded + warmed under the play loader; a few s for the room to speak first */
async function wuRoomHeroes() { if (!NET.on) return; const t0 = performance.now(); while (performance.now() - t0 < 3000 && !Object.keys(NET.peers).some(k => NET.peers[k].c)) await new Promise(r => setTimeout(r, 150));
  const ids = new Set(); for (const k in NET.peers) { const c = NET.peers[k].c; if (c && c !== charId) ids.add(c); } WARMUP.room = [...ids];
  for (const id of ids) { const d = CHARS_ALL.find(c => c.id === id); if (!d) continue; let rec = RECS[id];
    if (!rec) rec = await Promise.race([loadChar(d).catch(() => null), new Promise(r => setTimeout(() => r(null), 12000))]);
    if (rec) await wuHero(rec); } }
/* the RECORD: every frame of the first 30 s after the loader fades; the longest one keeps what was compiled / uploaded in it (CUPL, below) */
function wuWatch() { const S = WARMUP.stat = { t0: performance.now(), worst: 0, at: 0, what: '', n: 0, c0: CUPL.c, u0: CUPL.u, cIn: 0, uIn: 0, over50: 0 }; let last = performance.now(), c = CUPL.c, u = CUPL.u;
  const tick = now => { const dt = now - last; last = now; const dc = CUPL.c - c, du = CUPL.u - u; c = CUPL.c; u = CUPL.u; S.n++; if (dt > 50) S.over50++;
    if (dt > S.worst) { S.worst = Math.round(dt); S.at = +((now - S.t0) / 1000).toFixed(1); S.what = (dc || du) ? dc + ' compiles / ' + du + ' uploads, last: ' + CUPL.last.slice(0, 48) : 'no compile / upload in it'; }
    if (dt > 50) { S.top = S.top || []; S.top.push([Math.round(dt), +((now - S.t0) / 1000).toFixed(1), dc, du]); S.top.sort((a, b) => b[0] - a[0]); S.top.length = Math.min(S.top.length, 3); }
    if (now - S.t0 < 30000) requestAnimationFrame(tick); else { S.cIn = CUPL.c - S.c0; S.uIn = CUPL.u - S.u0; S.done = 1; console.log('[warmup] first 30 s: worst', S.worst, 'ms @' + S.at, 's |', S.what, '| compiles in play', S.cIn); } };
  requestAnimationFrame(tick); }
function wuLine() { const S = WARMUP.stat; if (!S) return 'FIRST 30 s: (no match yet)' + (WARMUP.lost ? ' &middot; GL CONTEXT LOST x' + WARMUP.lost : ''); const live = S.done ? '' : ' (running ' + Math.round((performance.now() - S.t0) / 1000) + ' s)';
  return 'FIRST 30 s' + live + ': worst <b>' + S.worst + ' ms</b> @' + S.at + ' s, ' + S.over50 + ' frames &gt;50 ms &middot; ' + S.what + ' &middot; compiles in play ' + (S.done ? S.cIn : CUPL.c - S.c0) + ' &middot; warm-up ' + (WARMUP.on ? 'ON ' + WARMUP.ms + ' ms' : 'OFF') + (WARMUP.lost ? ' &middot; <b style="color:#ff6a6a">GL CONTEXT LOST x' + WARMUP.lost + ' (@' + WARMUP.lostAt + ' s)</b>' : ''); }
/* the loader music: faded out + paused under the warm-up (no skipping), faded back in after GO */
function wuMusic(on) { const m = typeof MUSIC !== 'undefined' ? MUSIC : null; if (!m || !m.el || !WARMUP.music) return; const ac = typeof AC !== 'undefined' ? AC : null;
  if (!on) { if (m.el.paused) return; WARMUP.musicHeld = true; if (m.g && ac) { try { m.g.gain.setTargetAtTime(0, ac.currentTime, .12); } catch (e) {} setTimeout(() => { if (WARMUP.musicHeld) m.el.pause(); }, 450); } else m.el.pause(); return; }
  if (!WARMUP.musicHeld) return; WARMUP.musicHeld = false; if (!m.on || document.hidden) return; if (m.g && ac) { try { m.g.gain.cancelScheduledValues(ac.currentTime); m.g.gain.setValueAtTime(0, ac.currentTime); m.g.gain.setTargetAtTime(m.vol, ac.currentTime + .05, .5); } catch (e) {} }
  m.el.play().catch(() => {}); }
/* music under a voice line: down to ~35 % for the line, back over ~.4 s after (06 voOne calls it) */
function musicDuck(dur) { const m = typeof MUSIC !== 'undefined' ? MUSIC : null, ac = typeof AC !== 'undefined' ? AC : null; if (!m || !m.g || !ac || WARMUP.musicHeld || !(dur > 0)) return;
  const now = ac.currentTime, end = Math.max(MUSIC.duckEnd || 0, now + dur); MUSIC.duckEnd = end; try { const g = m.g.gain; g.cancelScheduledValues(now); g.setTargetAtTime(m.vol * .35, now, .05); g.setTargetAtTime(m.vol, end, .2); } catch (e) {} }
/* ONLINE: who is still warming (host side). Bots hold fire / the clock holds at a match START while anyone warms (WARMUP.netMax s at most) */
function wuNetBusy() { if (WARMUP.hold) return true; const now = performance.now(); for (const [id, t] of WARMUP.peers) { if (!NET.peers[id] || now - t > WARMUP.netMax * 1000) WARMUP.peers.delete(id); } return WARMUP.peers.size > 0; }
function wuBotsHold() { if (!WARMUP.on) return false; if (WARMUP.hold) return true; if (!NET.on || !WARMUP.peers.size) return false; const M = NET.ms, D = NET.match; return !!(M && D && M.st === 'play' && D.dur - M.left < 30) && wuNetBusy(); }
setTimeout(() => { if (typeof perfRow !== 'function') return;
  { const b = document.createElement('button'), lb = () => b.textContent = 'WARM-UP: ' + (!WARMUP.on ? 'OFF (the 1058 loader, A/B)' : WARMUP.lvl === 'FULL' ? 'FULL (+ first-use FX draws, hero-death clone)' : 'LIGHT (staggered pre-compile, READY-GO)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const L = ['LIGHT', 'FULL', 'OFF']; WARMUP.lvl = L[(L.indexOf(WARMUP.on ? WARMUP.lvl : 'OFF') + 1) % 3]; WARMUP.on = WARMUP.lvl !== 'OFF'; lb(); try { localStorage.setItem('santa.wulvl', WARMUP.lvl); } catch (er) {} }); perfRow('DEBUG', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'LOADER MUSIC: ' + (WARMUP.music ? 'HUSH (fades out under the warm-up, back after GO)' : 'PLAY (keeps playing)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WARMUP.music = !WARMUP.music; lb(); try { localStorage.setItem('santa.ldmusic', WARMUP.music ? 'hush' : 'play'); } catch (er) {} }); perfRow('DEBUG', b); }
  { const d = document.createElement('div'); d.style.cssText = 'color:#cff;font:800 10px system-ui,sans-serif;padding:2px 0;white-space:normal'; perfRow('DEBUG', d); setInterval(() => { if (d.offsetParent) d.innerHTML = wuLine(); }, 500); } }, 0);
/* (1585) PLOAD.anchor[id] = { sx, sy }: where the loading SIGIL sits on that hero's card (its ring centre, a fraction of the 720 x 1279 image: a hand, a chest light),
   like the title's palm; none = centred just above the LOADING frame (index loadArt keeps it >= 3 % of the screen above the frame either way) */
/* (1588) PLOAD.cardsWide[id] = { art, blur?, anchor? }: an optional WIDESCREEN card (1920 x 1080; the hero in the centre third, the bottom 30 % calm for the frame)
   used when the window is wider than 1.3 : 1; without one, the portrait card is centred, height-fitted, over its own _blur. PLOAD.pre: the picked hero's card +
   blur are fetched AND decoded the moment she is picked on the title (plCardPre, from useChar), so the loader's first frame is already hers */
const PLOAD = { cardsWide: { cyanb: { art: './images/ui/hero_load/cyanb_wide.webp', blur: './images/ui/hero_load/cyanb_wide_blur.webp', anchor: { sx: .5031, sy: .6407 } } /* his widescreen Cyan palm, Dec 11 */ }, pre: {}, anchor: { cyanb: { sx: .4932, sy: .5836 } /* his new Cyan palm card: the sigil on her palm */ }, cards: ['bug', 'bunny', 'cyanb', 'cyanrobe', 'cyber4', 'cyberx', 'havoc', 'hero_new', 'moussa', 'peaches', 'pink', 'pink2', 'r0h4', 'relic', 'roach', 'robot', 'rodeo', 'stretch', 'mammoth', 'kilo'], boot: performance.now(), on: false, art: './images/ui/loading_play.webp', artWide: './images/ui/loading_play_wide.webp' };
setTimeout(() => { if (typeof perfRow !== 'function') return; const d = document.createElement('div'); d.style.cssText = 'font:11px/1.35 ui-monospace,monospace;color:#9ff;white-space:pre-wrap;padding:2px 0'; /* (1601) LOADER LOG: the last loader / page events, kept across reloads */
  const b = document.createElement('button'); b.textContent = 'LOADER LOG: CLEAR'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.removeItem('santa.ldlog'); } catch (er) {} });
  perfRow('DEBUG', b); perfRow('DEBUG', d); setInterval(() => { if (!d.isConnected || !document.getElementById('perf') || !document.getElementById('perf').classList.contains('on')) return; d.textContent = 'LOADER LOG (oldest first)\n' + (window.LDLOG ? window.LDLOG().slice(-12).join('\n') : ''); }, 1500); }, 0);
function plCardId(id) { let on = true; try { on = localStorage.getItem('santa.loadcard') !== 'PALM'; } catch (e) {} if (!on) return null; const L = (typeof HVAR !== 'undefined' && HVAR.lead[id]) || (/^bunny/.test(id) ? 'bunny' : id); return PLOAD.cards.includes(L) ? L : null; }
function plCard(id) { const c = plCardId(id); if (!c) return null; const W = PLOAD.cardsWide[c], base = './images/ui/hero_load/' + c; return { id: c, art: base + '.webp?v=' + BUILD, blur: base + '_blur.webp?v=' + BUILD, anchor: PLOAD.anchor[c] || null, wide: W ? { art: W.art, blur: W.blur || null, anchor: W.anchor || null } : null }; }
function plCardPre(id) { const C = plCard(id); if (!C) return; if (PLOAD.preId !== C.id) { PLOAD.preId = C.id; PLOAD.pre = {}; } /* only the picked hero's pair stays decoded */ for (const u of [C.blur, C.art].concat(C.wide ? [C.wide.art] : [])) { if (PLOAD.pre[u]) continue; const im = new Image(); im.decoding = 'async'; im.src = u; PLOAD.pre[u] = { im, ok: false, p: im.decode().then(() => { PLOAD.pre[u].ok = true; }, () => {}) }; } } /* fetched + decoded on the pick, kept (one hero's pair) */
function playLoad() { if (PLOAD.on) { try { ldlog('PLAY LOADER asked again while up (ignored)'); } catch (e) {} return; } PLOAD.on = true; const SKY = !!PLOAD.sky; PLOAD.sky = null; /* (1830) QUICK PLAY DROP: the falling-sky cover (08 qdCover / qdLand) */ try { sndHushLoops('play loader'); } catch (e) {} /* (1675) every per-frame-steered loop faded + stopped on the AUDIO clock: the load blocks the frames (06) */ const pick = PLOAD.pick || charId; PLOAD.n = (PLOAD.n || 0) + 1;
  try { const fr = ((new Error().stack || '').split('\n')[2] || '').replace(/^\s*at\s*/, '').replace(/\(.*\)|https?:\S+/g, '').trim().slice(0, 24); ldlog('PLAY LOADER #' + PLOAD.n + ' card ' + ((plCard(pick) || {}).id || 'none') + ' pick ' + (PLOAD.pick || '-') + ' char ' + charId + (fr ? ' from ' + fr : '')); } catch (e) {} PLOAD.pick = null; /* (1601) the loader log */ /* (1588) the picked hero (08 selGoNow), not the model on the stage */
  const el = document.createElement('div'); el.id = 'load'; el.innerHTML = '<div id="lbuild">BUILD ' + BUILD + '</div><div id="lbar"><div id="lfill"></div><img src="./ui/loading_frame.webp" alt=""><div id="lmsg">ENTERING THE CITY</div></div>';
  /* (his, 702: the health / power / volts bars showed ON TOP of it) above EVERY gameplay HUD element until it fades; and its OWN art (his: "we'll need to
     make a different one"): PLOAD.art / PLOAD.artWide -- drop his images there; until they exist the boot art shows through underneath as the fallback */
  { const wide = matchMedia('(min-aspect-ratio: 1/1)').matches, art = wide ? PLOAD.artWide : PLOAD.art, boot = (wide ? './images/ui/loading_pink_palm_wide' : './images/ui/loading_pink_palm') + ((() => { try { return localStorage.getItem('santa.ldpunch') === '0'; } catch (e) { return false; } })() ? '_orig' : '') + '.webp?v=' + BUILD, /* (1772) LOAD ART PUNCH */ /* (1601) never the Cyan painting */ pos = wide ? '46% 64%' : '50% 30%'; /* (1215) the wide fallback = his widescreen palm art (loadArt then places it exactly) */
    const C0 = plCard(pick); /* (1588, his: 'Cyan's card first, then Havoc's') the card is decided HERE, synchronously, from the picked hero: never the Cyan fallback first */
    Object.assign(el.style, { zIndex: '2147483000', background: C0 ? `url(${C0.blur}) center / cover no-repeat, #07050d` : `url(${art}) ${pos} / cover no-repeat, url(${boot}) ${pos} / cover no-repeat, #0f0d19` }); }
  document.body.appendChild(el); const fill = el.querySelector('#lfill'); let p = 0, want = .15; const setP = v => { want = Math.max(want, v); };
  const iv = setInterval(() => { p += (Math.min(want, .97) - p) * .15; fill.style.width = (p * 58.2).toFixed(2) + '%'; PLOAD.prog = p; }, 50);
  if (SKY) try { qdCover(el); } catch (e) { console.warn('[qdrop] cover', e); } /* (1965) + the standard loader below (card, emblem), not a bespoke screen */ try { if (window.embMount) PLOAD.emb = window.embMount(el, { prog: () => PLOAD.prog || 0 }); } catch (e) { console.warn('play loader emblem', e); } { /* (1492, his per-hero LOADING CARDS: images/ui/hero_load/<id>.webp) the picked hero's card replaces the palm art here; BUNNY BASIC / MIX use bunny's; a hero
     without a card keeps the palm. Only this hero's card is fetched. Perf LOOK: LOAD CARD: HERO / PALM (santa.loadcard) */
    const C = plCard(pick); if (C) { plCardPre(pick); el.__card = C; el.__cardPre = PLOAD.pre; } } /* (1579) a variant: its HERO's card; (1588) one decision, from the picked hero */
  try { if (window.loadArt) window.loadArt(el); } catch (e) {} /* (1047) his palm art behind it too */ /* (1044, his: the second loading screen still had the old bar) the same animated EMBLEM, following this loader's progress, fading with it */
  const t0 = performance.now(), p0 = renderer.info.programs.length, frame = () => new Promise(r => requestAnimationFrame(() => r())), wait = ms => new Promise(r => setTimeout(r, ms));
  const WU = WARMUP.on; WARMUP.hold = WU; WARMUP.extra = 0; if (WU) { wuMusic(false); try { if (NET.on) netEv('wu', { on: 1 }); } catch (e) {} }
  const wuIv = WU ? setInterval(() => { try { if (NET.on && WARMUP.hold) netEv('wu', { on: 1 }); } catch (e) {} }, 2000) : 0; /* (online) said again while it runs: the room may connect after START */
  (async () => {
    const shown = [], culled = [];
    /* (1832) LOAD STAGED (LOW / SAFE): nothing draws behind the cover from START until the paced steps -- the world was drawn every frame here, so its
       textures (~50 MB of generated canvases) and programs uploaded / compiled lazily in its first frames, ON TOP of her clips building. Now: her clips,
       the sounds, the models / pools, THEN wuTextures (a few per frame) and wuCompile (sliced) bring the world in; the first real draw is the warm after.
       Perf DEBUG: LOAD STAGED (LOW / SAFE) ON / OFF (santa.ldstaged) */
    const STG = !!(WU && LDSTG.on && (SAFEBOOT.on || MEMSAFE.low)); if (STG) WARMUP.noDraw = true; LDSTG.last = STG;
    bbStep('hero clips'); for (const id in RECS) { const R = RECS[id]; if (CLIPLAZY.loadPicked && (SAFEBOOT.on || MEMSAFE.low) && R && R.scene !== model) continue; /* (1831, his LOW death IN this step on 1828: tex 90 geo 256, the world landing at once) phones build only HER clips here -- another hero's come when she is used (07 useChar) */ try { await heroClipsFull(R); } catch (e) {} } /* (1562) the clips the select screen skipped (07 CLIP LAZY), under the loader */
    bbStep('sounds'); try { await sndPrebuild(frame); } catch (e) { console.warn('[snd prebuild]', e); } /* (1521) the game's sounds built HERE, behind the cover */ if (LOADLEAN.on && MEMSAFE.low) sfxAfterSpawn(); else if (WU) { WARMUP.noDraw = true; try { await wuSounds(); } finally { WARMUP.noDraw = STG; } } else try { for (const n of (typeof sndHot === 'function' ? sndHot() : Object.keys(SNDRAW))) if (SNDRAW[n]) sndGet(n); } catch (e) {} /* every SFX decoded now, not on its first play (1059: a few a frame) */
    try { await frame(); await frame();
      /* (hitch hunt, his 707: "immediately when the enemies show up there's a hitch... maybe an enemy type I haven't seen") the boot-time spawns (robot
         1.5 s, kasas 2.2, wasps 2.6, flyers 3 s) land BEFORE the warm-up, and every lazily loaded enemy / drop model is fetched now and kept where its
         spawn code looks (so its first spawn neither loads, parses, uploads nor compiles in play); a clone of each joins the warm pass below */
      while (performance.now() - PLOAD.boot < 3600) await wait(100);
      /* a spawn's own model load still in flight would land AFTER ours and replace the warmed model (new textures = uploads at the next spawn): wait for it */
      bbStep('enemies'); { const tq = performance.now(); while ((spawnWasp.q || FLYER.loading) && performance.now() - tq < 8000) await wait(100); } setP(.2); bbStep('models');
      const get = f => new Promise(res => { const t = setTimeout(() => res(null), 9000); gltfLoader.load(f + '?v=' + BUILD, g => { clearTimeout(t); res(g); }, undefined, () => { clearTimeout(t); res(null); }); });
      const want = [['wasp', () => WASPGLB, g => { WASPGLB = g; }, WASP.file], ['flyer', () => FLYGLB, g => { flyPrep(g); FLYGLB = g; }, FLYER.file], ['robot', () => ROBOGLB, g => { ROBOGLB = g; }, ROBOT.file],
        ['kasa', () => KASAGLB, g => { KASAGLB = g; }, KASA.file], ['green', () => GREENGLB, g => { GREENGLB = g; }, GREENP.file]];
      await Promise.all(want.map(async ([n, has, put, f]) => { if (has()) return; const g = await get(f); if (g && !has()) { try { put(g); } catch (e) { console.warn('[pload] keep', n, e); } } }));
      const zoo = new THREE.Group(); zoo.position.copy(camera.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 6);
      for (const [n, has] of want) { const g = has(); if (!g || !g.scene) continue; try { const c = skClone(g.scene); c.scale.setScalar(.2); if (n !== 'green') c.userData.zooEnemy = 1; zoo.add(c); } catch (e) {} }
      if (typeof SPIDER !== 'undefined' && SPIDER.glb && SPIDER.glb.scene) try { const c = skClone(SPIDER.glb.scene); c.scale.setScalar(.2); zoo.add(c); } catch (e) {}
      /* the street pieces' LAYING variant (02 layMat: every new chunk's streets lay themselves in) compiled once per street material the first time a
         chunk laid it -- in play, right after entering and as new areas streamed in. Each street material's lay variant gets a tiny proxy here. */
      { const U = { value: new THREE.Vector4(0, 0, 1e5, 1e5) }, seen = new Set();
        scene.traverse(o => { if (!o.isMesh || !o.userData.street) return; const m0 = o.userData.mat0 || o.material; if (!m0 || Array.isArray(m0) || seen.has(m0)) return; seen.add(m0);
          try { const lm = layMat(m0, U); lm.userData.zooOwn = 1; const p = new THREE.Mesh(o.geometry, lm); p.scale.setScalar(.02); zoo.add(p); } catch (e) {} }); PLOAD.lay = seen.size;
        /* ...and the EARLY lay variant: the first chunks lay before the shared street materials are patched, so their lay clone is built from the RAW
           material (key raw|lay|look|gi, not raw|look|gi|lay): fresh raw street materials per road width (the cache put back after), each with its lay
           variant, patched below like any new object */
        if (typeof STREETM !== 'undefined') for (const w of Object.keys(STREETM)) { const keep = STREETM[w]; delete STREETM[w]; let fresh = null; try { fresh = streetMats(+w); } catch (e) {} STREETM[w] = keep;
          if (fresh) for (const k in fresh) { const m = fresh[k]; if (!m || !m.isMaterial) continue; let geo = null; scene.traverse(o => { if (!geo && o.isMesh && o.userData.street && (o.userData.mat0 || o.material) === keep[k]) geo = o.geometry; });
            try { m.userData.zooOwn = 1; const lm = layMat(m, U); lm.userData.zooOwn = 1; const bg = geo || new THREE.BoxGeometry(1, 1, 1); if (!geo) bg.userData.zooOwn = 1; const p = new THREE.Mesh(bg, lm); p.scale.setScalar(.02); zoo.add(p); PLOAD.lay++; } catch (e) {} } } }
      /* the GOLEM's shared stone + glow (every golem / robot-kind body wears them) and every shared HIVE / BASE material (bunker, generator line,
         drum, pipes, the flyer base, the field) -- compiled the first time one came into view in play */
      const enemyP = [];
      try { for (const [geo, mat] of [[golemParts.torso.stone, golemMat], [golemParts.torso.glow, golemGlow]]) if (geo && mat) { const p = new THREE.Mesh(geo, mat); p.scale.setScalar(.2); zoo.add(p); enemyP.push(p); } } catch (e) {}
      try { const box = new THREE.BoxGeometry(.1, .1, .1); box.userData.zooOwn = 1; const _zb = box, mats = new Set(); const add = m => { if (m && m.isMaterial) mats.add(m); };
        for (const k in HVM) add(HVM[k]); for (const k in HVK) { add(HVK[k].neon); add(HVK[k].glassM); } for (const k in HFM) add(HFM[k]); add(HIVEFIELD.mat);
        for (const m of mats) zoo.add(new THREE.Mesh(box, m)); PLOAD.hive = mats.size; } catch (e) { console.warn('[pload] hive', e); }
      for (const c of zoo.children) if (c.isGroup || c.isObject3D) { const isEnemy = c.userData.zooEnemy; if (isEnemy) enemyP.push(c); }
      /* an enemy's DEATH pieces are plain meshes wearing its skinned body's material (04 waspDie fling): the first kill compiled that material's
         non-skinned variant -- a plain proxy per skinned material */
      { const box = new THREE.BoxGeometry(.1, .1, .1); box.userData.zooOwn = 1; const _zb = box, seenM = new Set(); for (const c of [...zoo.children]) if (c.userData.zooEnemy) c.traverse(o => { if (o.isSkinnedMesh) for (const m of [].concat(o.material)) if (m && !seenM.has(m)) { seenM.add(m); const p = new THREE.Mesh(box, m); zoo.add(p); enemyP.push(p); } }); }
      scene.add(zoo); PLOAD.zoo = zoo; { const zt = new Set(); zoo.traverse(o => { if (o.material) for (const m of [].concat(o.material)) for (const k in m) { const t = m[k]; if (t && t.isTexture) zt.add(t); } });
        /* (1853, his 1852 loader death: +21 MB in one go here) STAGED: the enemy zoo's textures <= LDSTG.tMB a slice too (was one loop, every model's maps at once) */
        if (STG) { let zb = 0, z0 = performance.now(); for (const t of zt) { try { renderer.initTexture(t); } catch (e) {} const i = t.image; zb += i && i.width ? i.width * i.height * 5.3 : 262144; if (zb >= LDSTG.tMB * 1e6) { await stgYield(z0); zb = 0; z0 = performance.now(); } } }
        else for (const t of zt) try { renderer.initTexture(t); } catch (e) {} }
      newObjPatch(scene); try { kSweep(zoo); giSweep(zoo); for (const o of enemyP) o.traverse(q => { if (q.isMesh) for (const m of [].concat(q.material)) ehitPatch(m); }); } catch (e) { console.warn('[pload] ehit', e); }   /* enemies wear the hit flash too: same patch order as in play (look, gi, hit) */
      setP(.25); bbStep('pools');
      giSweep(scene); warpSweep(); kSweep(scene); kSweep(stage); try { ehitSweep(); accentSweep(true); } catch (e) {}
      for (const root of [scene, stage]) root.traverse(o => { if (!o.visible && !o.isLight) { o.visible = true; shown.push(o); } if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
      setP(.35); bbStep('textures');
      /* three's compile() gathers lights with a plain traverse (hidden ones too): the hidden lights step out of the scene for it, so it compiles the
         light set play really renders with */
      const offL = []; for (const root of [scene, stage]) root.traverse(o => { if (o.isLight && !o.visible && o.parent) offL.push([o, o.parent]); }); for (const [o, p] of offL) p.remove(o);
      /* (Dec 3 fix) three's compileAsync polls each material's program on a timer; a material with no currentProgram throws INSIDE that timer ('isReady'),
         the poll dies and its promise never settles -- the loader hung on ENTERING THE CITY. Each call is raced against a 6 s cap so play always starts. */
      /* (fix, the 718 'isReady' hang) three's compileAsync polls properties.get(material).currentProgram.isReady() on a timer for EVERY scene material;
         one disposed mid-poll -- a chunk's street LAY material is disposed the moment its lay ends; the game runs under the loader -- has no program, the
         timer throws, the promise never settles. Our own poll: renderer.compile (programs requested, parallel where KHR_parallel_shader_compile is),
         then wait for readiness, dropping any material with no program; capped at 6 s. */
      const compileSafe = async (sc) => { let set; try { set = wuPathCompile(sc, sc); } catch (e) { console.warn('[pload] compile', e); return; }
        const P = renderer.properties, t0 = performance.now();
        while (set.size && performance.now() - t0 < 6000) { await wait(10); for (const m of set) { let pr = null; try { pr = P.get(m).currentProgram; } catch (e) {} if (!pr || !pr.isReady || pr.isReady()) set.delete(m); } } };
      if (WU) { WARMUP.noDraw = true; try { await wuTextures(); setP(.45); bbStep('compile scene'); await wuCompile(scene, compileSafe); setP(.6); bbStep('compile stage'); ldBudget('compile scene'); if (!(LOADLEAN.on && MEMSAFE.low)) await wuCompile(stage, compileSafe); } finally { WARMUP.noDraw = false; } }
      else { await compileSafe(scene); setP(.6); await compileSafe(stage); }
      for (const [o, p] of offL) p.add(o);
      for (const o of culled.splice(0)) o.frustumCulled = true; for (const o of shown.splice(0)) o.visible = false;
      setP(.7); bbStep('warm 1'); await frame(); warmAll(); setP(.8); bbStep('warm 2');
      await wait(1200); newObjPatch(scene); warmAll(); setP(.9); await frame(); await frame();
      /* (hitch hunt 4, his 720: "a hitch right before the little flying robots show up, and during the fight") the proxies can't reproduce every
         variant a LIVE enemy builds (the wasp's merged skinned body + its hit flash, its death pieces, the grenade's fx): so under the cover, sound muted,
         ONE real wasp + ONE real flyer spawn 7 m ahead, a small real blast goes off above them, a warm render, then both die (death pieces, power burst,
         drops) and another warm render. */
      bbStep('room heroes'); if (WU) { try { await wuRoomHeroes(); } catch (e) { console.warn('[warmup] room heroes', e); } } /* (1077) online: every hero in the room, loaded + warmed for play */
      { const M = (typeof AC !== 'undefined' && AC) ? OUT() : null; PLOAD.mute = M ? [M, M.gain.value] : null; if (M) M.gain.value = 0;
        /* (his, 737: "the wasp always explodes in the very beginning... and then the arch also explodes") the warm-up must leave NO trace: it runs 600 m
           away, outside the loaded chunks (no blocks / props / arch there to carve -- warmAll draws it un-culled, so the compiles still happen); the kills'
           power motes are dropped and the COMBO restored */
        let W = null, F = null; const d = camera.getWorldDirection(new THREE.Vector3()); d.y = 0; d.normalize(); const ax = camera.position.x + 600, az = camera.position.z + 600;
        const combo0 = { n: COMBO.n, t: COMBO.t, best: COMBO.best }, motes0 = POWER.motes.length;
        try { W = spawnWasp(ax, az); if (W && W.root && typeof pickWarm === 'function') pickWarm(W.root); /* (1530) its skinned body, both paths: 600 m off it is culled and never drew -- the first real wasp compiled it */ } catch (e) {} try { F = spawnFlyer(ax + 1.5, az); } catch (e) {} if (WUGOL.on) try { const hm = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), lcrHolo()); hm.position.set(ax + 1, camera.position.y, az); scene.add(hm); if (typeof pickWarm === 'function') pickWarm(hm); scene.remove(hm); hm.geometry.dispose(); } catch (e) {} /* (1998) + the loot crate's hologram (05s lcrHolo: compiled at the first crate, mid-fight) */ let Gw = null; if (WUGOL.on) try { Gw = addGolem(ax - 1.5, az, 0); if (Gw && Gw.m && typeof pickWarm === 'function') pickWarm(Gw.m); } catch (e) {} /* (1998) + ONE GOLEM (his 1993 worst frame: 'Golems 3' + 3 compiles; headless its skin's program was the one never warmed) */
        try { explode(new THREE.Vector3(ax, camera.position.y + 4, az), 1.6, .3, 0, false, 'boom'); } catch (e) {}
        /* (1059) the rest of a fight's firsts: one DROPPED GUN of each kind (the rim-lit pickup clone, 05g worldGun), a HERO DEATH (her shatter + the boom,
           11 netBodyBurst / heroBoom, on a throwaway clone of her) and the respawn SHIELD shell (12 rshShell) -- all far away, all gone after */
        const wuG = [], wuC = []; if (WU) { const gp = new THREE.Vector3(ax - 3, camera.position.y, az);
          for (const g of ['pistol', 'dual', 'rpg', ...Object.keys(LONG)]) try { const D = worldGun(g, gp.clone().add(new THREE.Vector3(rand(-2, 2), 0, rand(-2, 2)))); if (D) wuG.push(D); } catch (e) {}
          if (WARMUP.lvl === 'FULL') try { const rec = RECS[charId]; if (rec && rec.scene) { const c = skClone(rec.scene), lz = []; c.traverse(o => { if (o.isLight) lz.push(o); }); for (const l of lz) l.removeFromParent(); /* no light joins the scene (a light count change = every program again) */
              c.position.set(ax + 4, camera.position.y, az + 2); scene.add(c); c.updateMatrixWorld(true); wuC.push(c); netBodyBurst(c, false); heroBoom(c.position.clone(), false); } } catch (e) { console.warn('[warmup] hero burst', e); }
          try { if (model) rshShell(model); } catch (e) {} }
        try { const q = new THREE.Vector3(ax - d.z * 9, camera.position.y + 5, az + d.x * 9); explode(q, ORB_KINDS.plasma.R, .3, 0, false, 'plasma'); plasmaBlast(scene, q); } catch (e) {}   /* the GRENADE's own blast (05 updateGrenades) */
        /* (1272, his: "the FIRST time an enemy shows up and you shoot it there's a freeze; hit something in an explosion: a freeze") the rest of the first-use FX
           are DRAWN here too, far away under the cover: on the phone a program compiled ahead still builds its GPU pipeline on its first real draw. A red BARREL
           breaking (its pieces' batch + fire), its blast, every SMASH sheet card, a spark of each sheet row, a shock ring. */
        if (WU && WARMUP.lvl === 'FULL') { const y0 = camera.position.y;
          try { const q2 = new THREE.Vector3(ax + 6, y0, az - 3); if (typeof barrelBreak === 'function') barrelBreak({ pos: q2, ry: 0 }); explode(q2.clone(), 3.2, .3, 0, false, 'boom'); } catch (e) {}
          try { if (typeof SMSHEET !== 'undefined') for (const k in SMSHEET) if (SMSHEET[k].ok) smashSheet(k, new THREE.Vector3(ax - 6, y0 + 1, az + 3), {}); } catch (e) {}
          try { for (let i = 0; i < 4; i++) spark(new THREE.Vector3(ax, y0 + 2, az + 5), new THREE.Vector3(0, 2, 0), .5, .3, i * 4); } catch (e) {}
          try { ringFx(new THREE.Vector3(ax + 2, y0, az + 6), { kind: 'shock' }); } catch (e) {} }
        await frame(); await frame(); newObjPatch(scene); warmAll();
        try { if (W && W.alive !== false) waspDie(W, new THREE.Vector3(0, 1, 0)); } catch (e) {} try { if (Gw && Gw.alive) removeGolem(Gw); } catch (e) {} try { if (F && F.alive) flyerDie(F, new THREE.Vector3(0, 1, 0), 'shot'); } catch (e) {}
        POWER.motes.length = Math.min(POWER.motes.length, motes0); Object.assign(COMBO, combo0);
        await wait(700); newObjPatch(scene); warmAll(); await frame(); POWER.motes.length = Math.min(POWER.motes.length, motes0); Object.assign(COMBO, combo0);
        if (WU && typeof wuPlay2 === 'function') try { await wuPlay2(ax, az, frame, wait); } catch (e) { console.warn('[wu2]', e); } /* (12h) PLAY REHEARSAL 2: kasa, mech, walker hive, freighter, loot, jet, barrel */
        /* (1322, his HEAVY MG pickup froze, then the context lost) every weapon IN HER HAND for two real frames under the cover: the held-gun variants (the
           rifle_auto / mg materials measured compiling on first equip) are made here, not on the pickup */
        if (WU) { const w0 = wpn; for (let i = 0; i < WEAPONS.length; i++) { try { setWeapon(i); } catch (e) {} await frame(); await frame(); } try { setWeapon(w0); } catch (e) {} }
        for (const D of wuG) { const i = drops.indexOf(D); if (i >= 0) drops.splice(i, 1); if (D.m && D.m.parent) D.m.parent.remove(D.m); }
        for (const c of wuC) { scene.remove(c); c.traverse(o => { if (o.skeleton) o.skeleton.dispose(); }); } }
      setP(.95);
      if (PLOAD.zoo) { scene.remove(PLOAD.zoo); ploadZooFree(PLOAD.zoo); PLOAD.zoo = null; }
    } catch (e) { console.warn('[pload]', e); }
    finally { if (PLOAD.mute) { try { PLOAD.mute[0].gain.value = PLOAD.mute[1] || VOL; if (MASTER && MASTER !== PLOAD.mute[0]) MASTER.gain.value = VOL; } catch (e) {} PLOAD.mute = null; } /* the sound back -- (1330, his 'no sound from the start of the match') never back to a captured 0: the saved volume */
      /* whatever threw, the warm state never outlives the loader: everything put back, the zoo gone, and play fades in */
      for (const o of culled) o.frustumCulled = true; for (const o of shown) o.visible = false; if (PLOAD.zoo) { scene.remove(PLOAD.zoo); ploadZooFree(PLOAD.zoo); PLOAD.zoo = null; } }
    setP(1); want = 1; p = 1; fill.style.width = '58.2%'; clearInterval(iv);
    const p1 = renderer.info.programs.length; console.log('[pload] programs', p0, '->', p1, Math.round(performance.now() - t0) + ' ms'); PLOAD.fade = p1; PLOAD.ms = Math.round(performance.now() - t0);
    setTimeout(() => { PLOAD.after20 = renderer.info.programs.length; console.log('[pload] programs 20 s after the fade', PLOAD.after20, '(+' + (PLOAD.after20 - p1) + ')'); }, 20000);
    WARMUP.ms = Math.round(performance.now() - t0);
    if (WU) { try { await wuSounds(); } catch (e) {} /* voice / SFX that arrived while it ran */ try { if (NET.on) netEv('wu', { on: 0 }); } catch (e) {} }
    if (SKY) try { qdLand(); } catch (e) { console.warn('[qdrop] land', e); } /* (1830) she is put high over the city, falling, as the sky cover fades */
    el.classList.add('out'); try { ldlog('PLAY LOADER #' + PLOAD.n + ' out ' + Math.round(performance.now() - t0) + ' ms'); } catch (e) {} setTimeout(() => { el.remove(); PLOAD.on = false; }, SKY ? 1500 : 500);
    WARMUP.hold = false; if (LDSTG.last) WARMUP.noDraw = false; clearInterval(wuIv); wuWatch(); bbStep(''); if (LOWWARM.act()) try { rstbStart(); } catch (e) { console.warn('[lowwarm]', e); } /* (1609) the black box's step: the loader is over (the chip said '[room heroes]' in play) */
    /* READY... GO! as the cover lifts (her sticks held until GO, 12b), the music back */
    if (WU && !selecting) { try { if (typeof pfbRespawn === 'function') pfbRespawn(player); else { player.readyT = HURTSND.goAt; sfxReadyGo(); } } catch (e) {} /* 12b: the sting, READY... -> GO! on its hit, the sticks held till then */
      setTimeout(() => wuMusic(true), HURTSND.goAt * 1000 + 250); } /* (1060: her catchphrase is said at the hero pick, not here) */
    else wuMusic(true);
  })(); }
setTimeout(() => spawnRobot(...ROBOT.spawn), 1500); // (build 104) the robot
setTimeout(() => { for (const h of KASA.homes) spawnKasa(...h); }, 2200);
setTimeout(warmPickups, 1200); // (build 141) compile the pickups' shaders at boot, not mid-fight
// // (build 135) his KASA enemies
setTimeout(() => { if ((CZ.on && !CZ.bare) || /[?&]sb=cubepaint\b/.test(location.search)) return; /* (12i) no wasps on the paint cube */ /* (build 328) the cube's wasps come only from its hives (05d) */ for (const [x, z, n] of WASP.swarms) for (let q = 0; q < n; q++) spawnWasp(x + rand(-3, 3), z + rand(-3, 3), [x, z]); }, 2600); // (build 137) his wasps
setTimeout(() => { for (const [x, z, n] of FLYER.homes) if (!quietAt(x, z)) for (let q = 0; q < n; q++) spawnFlyer(x + rand(-3, 3), z + rand(-3, 3), [x, z]); }, 3000); // (build 206) his flyers
// PERF (build 91, his: "we don't have a frame rate counter... behind a little button"): tap the BUILD badge -> FPS, the worst frame, draw
// calls, triangles, shader programs, and A/B switches to find what costs (SHADOWS, RESOLUTION, GLOW LOOK). Remembered on the phone.
const SHMODE = { chars: true };
const PERF = { on: false, n: 0, t: 0, worst: 0, fps: 0, el: null, cpu: 0, hold: 0, tu: 0, te: 0, tw: 0, tb: 0, tr: 0 }; /* (frame-rate pass) CPU split: update / enemies / wasps / bullets / render submit */
const BENCH = { on: false }; let benchStart = () => {};
// DYNAMIC RESOLUTION: every DRES.every s, the average frame decides -- slower than DRES.slow ms steps the ratio down, faster than DRES.fast
// steps it up (each step resizes the render targets once, so it moves rarely and only by DRES.step)
// FRAME CAP (heat pass, his: "it's getting HOT... retain all this cool stuff and keep the phone from getting too hot"): on a phone the game renders
// every OTHER display refresh -- 30 FPS, as KORAJIN's default -- so the GPU does half the work and the phone runs cooler; the game steps once
// per rendered frame with the real elapsed time (it is dt-based already). A switch on the perf panel: FRAME CAP 30 / 60 / OFF (60 = for 120 Hz screens).
const FCAP = { mode: matchMedia('(pointer: coarse)').matches ? 30 : 0, last: 0 };
// (frame-rate pass) phones: AUTO may go down to .75 (it sat pinned at the old .9 floor at 18 fps, with nowhere left to go)
const DRES = { auto: true, r: 1.25, min: matchMedia('(pointer: coarse)').matches ? .75 : .9, max: 1.6, step: .125, every: 1.5, slow: 21, fast: 14.5, t: 0, n: 0, ms: 0 };
/* HEAT SAVER (optimization pass, his: "15 fps sometimes and the phone's getting so hot"): under a FRAME CAP a frame that keeps up always reads the cap's
   interval, so AUTO kept stepping the resolution UP to its ceiling (his look's dmax: 2.0 -- ~1.3 M pixels x 4 MSAA samples) and held the GPU at the edge
   of the budget: full power, all the time -- the hottest way to run. ON (phones' default): with a cap, AUTO's ceiling is HEAT.max (1.5, ~56 % of the
   pixels of 2.0). OFF = his dmax as before. Perf panel: HEAT SAVER ON / OFF (santa.heatsave). */
const HEAT = { on: (() => { try { const v = localStorage.getItem('santa.heatsave'); return v === null ? matchMedia('(pointer: coarse)').matches : v === '1'; } catch (e) { return true; } })(), max: 1.5 };
/* SHADOWS OFF WHEN HOT (frame-rate pass, his versus match heating the phone; the clearest GPU lever measured -- shadows off ~15-20 % of the frame headless):
   ON = when the heat proxy (dresTick: frames missing the cap, or the minute-on-minute creep) first steps down, the character shadows go before the resolution
   does; they come back once AUTO is at its ceiling and holding the cap (after the usual hold). Default OFF -- it is his look, he decides on the phone. The saved
   SHADOWS setting is never changed. Each switch recompiles the lit shaders once (a one-off hitch). Perf PERFORMANCE: SHADOWS OFF WHEN HOT (santa.hotsh). */
const HOTSH = { on: (() => { try { return localStorage.getItem('santa.hotsh') === '1'; } catch (e) { return false; } })(), dropped: false, n: 0 };
function hotShadows(on) { if (renderer.shadowMap.enabled === on) return; renderer.shadowMap.enabled = on; HOTSH.n++; scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SHADOWS OFF WHEN HOT: ' + (HOTSH.on ? 'ON' + (HOTSH.dropped ? ' (dropped now)' : '') : 'OFF'); lb(); setInterval(lb, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HOTSH.on = !HOTSH.on; if (!HOTSH.on && HOTSH.dropped) { HOTSH.dropped = false; hotShadows(true); } lb(); try { localStorage.setItem('santa.hotsh', HOTSH.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
/* MAX RES (his call, heat vs sharpness): HEAT SAVER's resolution ceiling as a stepper -- 1.0 / 1.25 / 1.5 (default 1.5, as before). The phone is fill-bound
   (his test: RES 1.75 19 fps, RES 1 56 fps) and under the 30 cap AUTO climbs to this ceiling whenever it can, so it sets how hard the GPU works: 1.25 is ~30 %
   fewer pixels than 1.5, 1.0 ~55 %. Applied at once (AUTO steps down to it). ONE control with HEAT SAVER: its button cycles OFF -> ON 1.5 -> ON 1.25 -> ON 1.0 (santa.heatsave + santa.heatmax);
   RES AUTO MAX (LOOK TUNING, his look standard) stays the ceiling with the saver OFF. */
try { const v = parseFloat(localStorage.getItem('santa.heatmax')); if ([1, 1.25, 1.5].includes(v)) HEAT.max = v; } catch (e) {}
/* (merged into the HEAT SAVER button below: it duplicated HEAT SAVER's RES MAX -- one control now) */
const heatMax = () => HEAT.on && FCAP.mode ? Math.min(DRES.max, HEAT.max) : DRES.max;
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'), lbl = () => b.textContent = 'HEAT SAVER ' + (HEAT.on ? 'ON (MAX RES ' + HEAT.max.toFixed(2) + 'x; lower = cooler, softer)' : 'OFF (RES AUTO MAX ' + DRES.max + ')'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); /* OFF -> 1.5 -> 1.25 -> 1.0 -> OFF (was ON / OFF + a separate MAX RES stepper) */ if (!HEAT.on) { HEAT.on = true; HEAT.max = 1.5; } else if (HEAT.max > 1.3) HEAT.max = 1.25; else if (HEAT.max > 1.1) HEAT.max = 1; else HEAT.on = false;
    try { localStorage.setItem('santa.heatsave', HEAT.on ? '1' : '0'); localStorage.setItem('santa.heatmax', String(HEAT.max)); } catch (er) {} DRES.good = 0; lbl(); }); row.insertBefore(b, row.firstChild); }, 0);
function dresTick(ms) {
  if (!DRES.auto || BENCH.on || selecting) { DRES.t = DRES.n = DRES.ms = 0; return; }
  DRES.t += ms; DRES.n++; DRES.ms += ms; DRES.hold = Math.max(0, (DRES.hold || 0) - ms);
  // THE HEAT PROXY (heat pass): a phone that warms up throttles, so its frames creep up over minutes. Every minute the minute's average frame is compared
  // with the last minute's; a rise of 8 %+ (over the cap's interval) steps the resolution down a notch. After ANY step down, stepping back up waits
  // (60 s, doubling to 4 min if it keeps happening), so AUTO settles cooler instead of climbing back into the heat.
  DRES.mt = (DRES.mt || 0) + ms; DRES.mn = (DRES.mn || 0) + 1; DRES.mms = (DRES.mms || 0) + ms;
  let creep = false; if (DRES.mt >= 60000) { const m = DRES.mms / DRES.mn, T0 = FCAP.mode ? 1000 / FCAP.mode : 1000 / 60; creep = DRES.lastMin && m > DRES.lastMin * 1.08 && m > T0 * 1.03; DRES.lastMin = m; DRES.mt = DRES.mn = DRES.mms = 0; }
  if (DRES.t < DRES.every * 1000 && !creep) return;
  const avg = DRES.ms / Math.max(1, DRES.n); DRES.t = DRES.n = DRES.ms = 0;
  // capped, a frame that keeps up reads exactly the cap's interval (33 ms at 30), so 'slow' = missing it, and 'fast' (step up) = holding it for 4 checks running
  const T = FCAP.mode ? 1000 / FCAP.mode : 0, slow = T ? T * 1.12 : DRES.slow; DRES.good = T && avg < T * 1.04 ? (DRES.good || 0) + 1 : 0;
  const fast = T ? DRES.good >= 4 : avg < DRES.fast; if (fast && T) DRES.good = 0;
  if ((avg > slow || creep) && typeof gscatShed === 'function' && gscatShed()) { DRES.good = 0; return; }   /* (build 534) the GROUND SCATTER sheds before the resolution drops (01_world) */
  const MX = heatMax(); if (DRES.r > MX + 1e-6) { DRES.r = MX; renderer.setPixelRatio(Math.min(devicePixelRatio, MX)); renderer.setSize(innerWidth, innerHeight); return; }   /* HEAT SAVER switched on: down to its ceiling at once */
  /* SHADOWS OFF WHEN HOT: the heat proxy's first step down drops the character shadows (before the resolution), back once AUTO is at its ceiling and holding */
  if ((avg > slow || creep) && HOTSH.on && renderer.shadowMap.enabled && !HOTSH.dropped && !DRES.hold) { HOTSH.dropped = true; hotShadows(false); const now = performance.now(); DRES.holdLen = now - (DRES.lastDown || -1e9) < 180000 ? Math.min(240000, (DRES.holdLen || 60000) * 2) : 60000; DRES.hold = DRES.holdLen; DRES.lastDown = now; DRES.good = 0; return; }
  if (fast && !DRES.hold && HOTSH.dropped && DRES.r >= MX) { HOTSH.dropped = false; hotShadows(true); DRES.good = 0; return; }
  if (fast && !DRES.hold && DRES.r >= MX && typeof gscatGrow === 'function') gscatGrow();   /* ...and comes back once the resolution is full */
  const down = avg > slow || creep, to = down ? Math.max(DRES.min, DRES.r - DRES.step) : fast && !DRES.hold ? Math.min(MX, DRES.r + DRES.step) : DRES.r;
  if (down && to < DRES.r) { const now = performance.now(); DRES.holdLen = now - (DRES.lastDown || -1e9) < 180000 ? Math.min(240000, (DRES.holdLen || 60000) * 2) : 60000; DRES.hold = DRES.holdLen; DRES.lastDown = now; DRES.good = 0; }
  // (build 544's 'AA under load' -- MSAA -> FXAA at the floor -- is gone: on his iPhone MSAA is the FASTEST (56 fps) and FXAA / OFF slower (a tile GPU resolves
  // MSAA on-tile almost free; FXAA is one more full-screen pass), so stepping down made it worse)
  if (to !== DRES.r && Math.min(devicePixelRatio, to) !== renderer.getPixelRatio()) { DRES.r = to; renderer.setPixelRatio(Math.min(devicePixelRatio, to)); renderer.setSize(innerWidth, innerHeight); } else DRES.r = to;
}
renderer.info.autoReset = false;
{ const st = (() => { try { return JSON.parse(localStorage.getItem('santa.perf') || '{}'); } catch (e) { return {}; } })();
  const save = () => { try { localStorage.setItem('santa.perf', JSON.stringify(st)); } catch (e) {} };
  const badge = document.getElementById('build'); badge.style.pointerEvents = 'auto'; badge.style.cursor = 'pointer';
  const box = document.createElement('div'); box.id = 'perf'; document.body.appendChild(box);
  // SHADOWS (build 94, his phone: shadows ON 18 fps / 441 draws, OFF 42 fps / 252 draws -- the shadow pass redrew all ~10k blocks):
  // CHARACTERS (default) = only the characters, golems and barrels cast; ALL = everything as before; OFF. Swept every .5 s (shadowSweep).
  if (st.shadow === undefined) st.shadow = 0; else if (st.shadow === 1) st.shadow = 2; /* (build 340, his standards: SHADOWS OFF, GI OFF by default) */ if (st.gi === undefined) st.gi = 0;
  box.innerHTML = '<div id="perfnums"></div><div class="prow"><button data-p="shadow">SHADOWS</button><button data-p="res">RES</button><button data-p="fcap">FRAME CAP</button><button data-p="bloomres">BLOOM RES</button><button data-p="look">GLOW LOOK</button><button data-p="gi">GI</button><button data-p="melee">MELEE</button><button data-p="smash">MELEE STYLE</button><button data-p="flourish">SWAP FLOURISH</button><button data-p="slidetk">SLIDE TACKLE</button><button data-p="slidedir">SLIDE DIR</button><button data-p="airdodge">AIR DODGE</button><button data-p="saber">ARM SABER</button><button data-p="melexit">EARLY EXIT</button><button data-p="bspd">BULLET SPEED</button><button data-p="nademode">GRENADE</button><button data-p="tune">LOOK TUNING &#9656;</button><div id="tune"></div><button data-p="bench">TEST (stand still 25 s)</button><button data-p="drawrep">DRAW REPORT</button></div>';
  gripPanel(box); /* (09) the dual pistols' GRIP tuning, per hero */
  PERF.el = box.querySelector('#perfnums');
  const apply = () => {
    GI.setOn(st.gi !== 0); if (GI.on) GIM.t = GIM.ft = 0;
    HOTSH.dropped = false; /* the panel's SHADOWS wins over SHADOWS OFF WHEN HOT */ const was = renderer.shadowMap.enabled; renderer.shadowMap.enabled = st.shadow !== 0; SHMODE.chars = st.shadow === 2; shadowSweep();
    if (was !== renderer.shadowMap.enabled) scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    // RES (build 98, his phone's TEST: RES 1.75 19 fps / RES 1 56 fps, cpu 3-11 ms -- the GPU is filling pixels): AUTO (default) holds
    // the frame near 60 by moving the pixel ratio between DRES.min and DRES.max; or a fixed 1.75 / 1.25 / 1
    if (st.res === undefined) st.res = 3;
    // (his: a fixed RES 1.25 had stuck on his phone -- ~20 FPS on the cube, AUTO gave 40-50): a fixed RES is a test setting; a new build puts it back to AUTO
    if (st.build !== BUILD) { if (st.res !== 3) st.res = 3; st.build = BUILD; save(); }
    if (st.fcap !== undefined) FCAP.mode = st.fcap; DRES.good = 0;
    KL.bloomDiv = st.bloom || (matchMedia('(pointer: coarse)').matches ? 4 : 2); /* (heat pass) phones: the bloom chain at quarter res */
    DRES.auto = st.res === 3; const r = DRES.auto ? DRES.r : [1.75, 1.25, 1][st.res]; DRES.fixed = r; renderer.setPixelRatio(Math.min(devicePixelRatio, r)); renderer.setSize(innerWidth, innerHeight);
    if (st.look === 0 && LOOK.mode === 'korajin') lookSet('plain'); if (st.look === 1 && LOOK.mode !== 'korajin') lookSet('korajin');
    for (const b of box.querySelectorAll('[data-p]')) { const k = b.dataset.p; if (k === 'bench' || k === 'drawrep') continue; b.textContent = k === 'shadow' ? 'SHADOWS ' + ['OFF', 'ALL', 'CHARACTERS'][st.shadow] : k === 'res' ? 'RES ' + (DRES.auto ? 'AUTO' : r) : k === 'fcap' ? 'FRAME CAP ' + (FCAP.mode || 'OFF') : k === 'bloomres' ? 'BLOOM RES ' + (KL.bloomDiv === 4 ? 'QUARTER' : 'HALF') : k === 'gi' ? 'GI (light cascade) ' + (GI.on ? 'ON' : 'OFF') : k === 'tune' ? b.innerHTML : k === 'melee' ? 'MELEE: ' + MEL.style : k === 'smash' ? 'MELEE STYLE: ' + (SMASH.on ? 'SMASH' : 'CURRENT') : k === 'nademode' ? 'GRENADE TYPE: ' + (STICK.mode === 'BOUNCE' ? 'TIMED' : STICK.mode): k === 'bspd' ? 'BULLET SPEED x' + BSPD.mult: k === 'melexit' ? 'MELEE EARLY EXIT ' + (EXIT.on ? 'ON' : 'OFF') : k === 'flourish' ? 'SWAP FLOURISH ' + (FLOUR.on ? 'ON' : 'OFF') : k === 'airdodge' ? 'AIR DODGE ' + JD.mode : k === 'slidedir' ? 'SLIDE DIR ' + (SLT.dirMode === 'face' ? 'FACING' : 'CAMERA') : k === 'slidetk' ? 'SLIDE TACKLE ' + (SLT.on ? 'ON' : 'OFF') : k === 'saber' ? 'ARM SABER: ' + ARMS.mode : 'GLOW LOOK ' + (LOOK.mode === 'korajin' ? 'ON' : 'OFF'); } };
  for (const b of box.querySelectorAll('[data-p]')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const k = b.dataset.p;
    if (k === 'shadow') st.shadow = [1, 2, 0][st.shadow]; // OFF -> ALL -> CHARACTERS -> OFF
    if (k === 'res') st.res = (st.res + 1) % 4; // 1.75 -> 1.25 -> 1 -> AUTO
    if (k === 'bloomres') st.bloom = KL.bloomDiv === 4 ? 2 : 4; // (heat pass) QUARTER <-> HALF
    if (k === 'fcap') st.fcap = { 30: 60, 60: 0, 0: 30 }[FCAP.mode]; // 30 -> 60 -> OFF -> 30
    if (k === 'look') st.look = LOOK.mode === 'korajin' ? 0 : 1;
    if (k === 'gi') st.gi = st.gi === 0 ? 1 : 0;
    if (k === 'melee') { MEL.style = { SWORD: 'FISTS', FISTS: 'PICK', PICK: 'SWORD' }[MEL.style]; try { localStorage.setItem('santa.melee3', MEL.style); } catch (e) {} }
    if (k === 'smash') { if (player.mel && player.mel.sm) player.mel = null; smashSet(!SMASH.on); }
    if (k === 'saber') armSaberSetMode(ARMS.mode === 'BLADE' ? 'COVER' : 'BLADE');
    if (k === 'airdodge') { JD.mode = JD.mode === 'AUTO' ? 'DASH' : JD.mode === 'DASH' ? 'FLIP' : 'AUTO'; try { localStorage.setItem('santa.airdodge3', JD.mode); } catch (e) {} } /* (build 415) AUTO = his rule; DASH / FLIP = debug overrides */ /* (build 414) the float's left flick: the jet dash or the side flip */
    if (k === 'slidedir') { SLT.dirMode = SLT.dirMode === 'face' ? 'cam' : 'face'; try { localStorage.setItem('santa.slidedir', SLT.dirMode); } catch (e) {} }
    if (k === 'slidetk') { SLT.on = !SLT.on; try { localStorage.setItem('santa.slidetk', SLT.on ? '1' : '0'); } catch (e) {} }
    if (k === 'flourish') { FLOUR.on = !FLOUR.on; try { localStorage.setItem('santa.flourish', FLOUR.on ? '1' : '0'); } catch (e) {} }
    if (k === 'nademode') { STICK.mode = STICK.mode === 'BOUNCE' ? 'STICKY' : STICK.mode === 'STICKY' ? 'IMPACT' : 'BOUNCE'; /* (1111) TIMED -> STICKY -> IMPACT */ try { localStorage.setItem('santa.nadeMode2', STICK.mode); } catch (e) {} }
    if (k === 'bspd') { BSPD.mult = BSPD.opts[(BSPD.opts.indexOf(BSPD.mult) + 1) % BSPD.opts.length]; try { localStorage.setItem('santa.bspd', String(BSPD.mult)); } catch (e) {} }
    if (k === 'melexit') { EXIT.on = !EXIT.on; try { localStorage.setItem('santa.melexit', EXIT.on ? '1' : '0'); } catch (e) {} }
    if (k === 'tune') { box.querySelector('#tune').classList.toggle('on'); return; }
    if (k === 'bench') { benchStart(); return; }
    if (k === 'drawrep') { drawReport(); return; }
    save(); apply(); sfxSet('ui', .5, 1.1, 1.2); });
  badge.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PERF.on = !PERF.on; box.classList.toggle('on', PERF.on); badge.classList.toggle('full', PERF.on); st.open = PERF.on ? 1 : 0; save(); }); /* (1446) the badge is a tiny pill; it shows BUILD n only while the perf panel is open */ setTimeout(() => badge.classList.toggle('full', !!PERF.on), 0);
  /* (build 753, his: "I don't need to see the build number while I'm playing -- footage -- just on the first screen, and in the debug menu in case I need to check"):
     in PLAY the BUILD badge hides (it shows on the title, and while the debug panel is open so it can close it); the panel opens from MENU > DEBUG MENU: OPEN.
     Perf DEBUG: BUILD IN PLAY: HIDDEN / SHOWN (santa.buildplay) */
  { let show = false; try { show = localStorage.getItem('santa.buildplay') === '1'; } catch (e) {}
    const css = document.createElement('style'); css.textContent = 'body.buildhide:not(.selecting):not(.perfopen) #build { visibility: hidden !important; pointer-events: none !important; }'; document.head.appendChild(css);
    const sync = () => { document.body.classList.toggle('buildhide', !show); document.body.classList.toggle('perfopen', !!PERF.on); }; sync(); try { new MutationObserver(sync).observe(box, { attributes: true, attributeFilter: ['class'] }); } catch (e) {} /* (776) any close path -- the CLOSE bar, the badge -- re-hides the badge */
    badge.addEventListener('pointerdown', () => setTimeout(sync, 0));
    const dbg = document.getElementById('setdebug'); if (dbg) dbg.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const sc = document.getElementById('settings'); if (sc) sc.classList.remove('on');
      if (!PERF.on) { PERF.on = true; box.classList.add('on'); st.open = 1; save(); } sync(); try { sfxSet('ui', .4, 1.1, 1.2); } catch (er) {} });
    const b = document.createElement('button'); const lbl = () => b.textContent = 'BUILD IN PLAY: ' + (show ? 'SHOWN' : 'HIDDEN'); lbl();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); show = !show; try { localStorage.setItem('santa.buildplay', show ? '1' : '0'); } catch (er) {} lbl(); sync(); });
    setTimeout(() => { if (typeof perfRow === 'function') perfRow('DEBUG', b); }, 0); }
  { /* (his, 499: 'I have no way to put away the debug menu after it's open -- it's drawn over the button that opens it') a CLOSE bar pinned to the top of the panel */
    const cx = document.createElement('button'); cx.id = 'perfclose'; cx.textContent = 'CLOSE \u2715';
    cx.style.cssText = 'position:sticky;top:0;z-index:2;display:block;width:100%;margin:0 0 6px;padding:12px 10px;font:900 13px system-ui,sans-serif;letter-spacing:.16em;color:#fff;background:rgba(150,20,90,.92);border:1px solid #ff4fb8;border-radius:8px';
    cx.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PERF.on = false; box.classList.remove('on'); st.open = 0; save(); });
    box.insertBefore(cx, box.firstChild); }
  { /* (his: 'an EXPORT SETTINGS button so I can tweak all the settings and export them so they can become standardized') -- every saved switch
       (localStorage jax.*) as one JSON: the phone's share sheet (paste it to Claude), else the clipboard, else a .json download */
    const ex = document.createElement('button'); ex.textContent = 'EXPORT SETTINGS';
    ex.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation();
      const settings = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('santa.') && !/(sess|token|auth|secret|passw|apikey|jwt|refresh)/i.test(k)) settings[k] = localStorage.getItem(k); } } catch (er) {}   /* (Dec 16) never the login session / tokens */
      const txt = JSON.stringify({ cyanideSettings: 1, build: BUILD, at: new Date().toISOString(), screen: innerWidth + 'x' + innerHeight, settings }, null, 1);
      const done = t => { ex.textContent = t; setTimeout(() => { ex.textContent = 'EXPORT SETTINGS'; }, 2500); };
      const file = () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'cyanide_settings_' + BUILD + '.json'; document.body.appendChild(a); a.click(); a.remove(); done('SAVED FILE'); } catch (er) { done('EXPORT FAILED'); } };
      const clip = () => navigator.clipboard ? navigator.clipboard.writeText(txt).then(() => done('COPIED ' + Object.keys(settings).length + ' SETTINGS'), file) : file();
      if (navigator.share) navigator.share({ title: 'SANTA SLAYS settings (build ' + BUILD + ')', text: txt }).then(() => done('SHARED'), clip); else clip(); });
    perfRow('DEBUG', ex); }
  /* (his: 'every time I open the game the debug menu is open on the loading screen') the panel always boots CLOSED; the badge opens it */
  setTimeout(apply, 0);
  // LOOK TUNING (build 100, his: "I want to mess with the look... all the stuff we did in KORAJIN"): every post / GI knob as a row with - and +,
  // remembered on the phone (santa.look2). AA cycles OFF / FXAA / MSAA (4x, WebGL2) / MSAA+FXAA.
  setTimeout(() => { // (GI is declared further down the file)
  const TUNE = [
    ['AA', 'aa', ['OFF', 'FXAA', 'MSAA', 'MSAA+FXAA']],
    ['SHARPEN', 'sharpen', 0, 1, .05], ['BLOOM', 'bloomK', 0, 1.6, .05], ['BLOOM THRESH', 'bloomT', .3, 2.5, .05],
    ['SATURATION', 'sat', .5, 1.7, .02], ['EXPOSURE', 'exposure', .5, 1.8, .02], ['VIGNETTE', 'vig', 0, 1, .05],
    ['GI STRENGTH', 'giK', 0, 5, .1], ['GI HEIGHT', 'giH', .4, 5, .1], ['RES AUTO MAX', 'dmax', 1, 2, .125]];
  const LDEF = { aa: 'MSAA', sharpen: .8, bloomK: .7, bloomT: 2.5, sat: 1.06, exposure: .5, vig: 1, giK: 2.5, giH: 5, dmax: 1.6 }; /* (build 340, his: "set all this as the standards" -- his tuned look from his phone; RESET LOOK returns here) */
  const LT = Object.assign({}, LDEF, (() => { try { return JSON.parse(localStorage.getItem('santa.look2') || '{}'); } catch (e) { return {}; } })());
  const lApply = () => { KL.aa = LT.aa; KL.sharpen = LT.sharpen; KL.bloomK = LT.bloomK; KL.bloomT = LT.bloomT; KL.sat = LT.sat; KL.exposure = LT.exposure; KL.vig = LT.vig;
    GI.K = LT.giK; if (GI.on) GI.U.uGiK.value = GI.K; GI.U.uGiH.value = LT.giH; DRES.max = LT.dmax;
    try { localStorage.setItem('santa.look2', JSON.stringify(LT)); } catch (e) {} lDraw(); };
  const tune = box.querySelector('#tune');
  const lDraw = () => { tune.innerHTML = TUNE.map(([n, k]) => `<div class="trow"><span>${n}</span><button data-t="${k}" data-d="-1">&minus;</button><b>${typeof LT[k] === 'number' ? +LT[k].toFixed(3) : LT[k]}</b><button data-t="${k}" data-d="1">+</button></div>`).join('') + '<button data-t="reset">RESET LOOK</button>'; };
  tune.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); sfxSet('ui', .4, 1.1, 1.2);
    const k = b.dataset.t; if (k === 'reset') { Object.assign(LT, LDEF); lApply(); return; }
    const row = TUNE.find(r => r[1] === k), d = +b.dataset.d;
    if (Array.isArray(row[2])) { const L = row[2]; LT[k] = L[(L.indexOf(LT[k]) + d + L.length) % L.length]; }
    else LT[k] = clamp(Math.round((LT[k] + d * row[4]) / row[4]) * row[4], row[2], row[3]);
    lApply(); });
  lApply();
  }, 0);
  // THE TEST (build 96, his: "I don't really know honestly"): one tap runs five set-ups for 4 s each (1 s to settle, 3 s measured) with the
  // camera where it is, then lists the average frame time of each, and the CPU part of it (game code + issuing draws). Frame >> CPU =
  // the GPU is the limit (pixels: resolution, glow, shaders); frame ~ CPU = the code is the limit.
  const CFG = [['AS SET', {}], ['SHADOWS OFF', { shadow: 0 }], ['GLOW OFF', { look: 0 }], ['RES 1', { res: 2 }], ['RES 1.25', { res: 1 }], ['GI OFF', { gi: 0 }], ['ALL OFF', { shadow: 0, look: 0, res: 2, gi: 0 }]];
  benchStart = () => { if (BENCH.on) return; BENCH.on = true; BENCH.i = -1; BENCH.rows = []; BENCH.saved = { ...st, look: LOOK.mode === 'korajin' ? 1 : 0 }; next(); };
  const next = () => { BENCH.i++; for (const k of Object.keys(st)) delete st[k]; Object.assign(st, BENCH.saved);
    if (BENCH.i >= CFG.length) { BENCH.on = false; apply(); PERF.el.innerHTML = '<b>TEST</b> (avg frame / cpu)<br>' + BENCH.rows.join('<br>'); PERF.hold = 8000; return; }
    Object.assign(st, CFG[BENCH.i][1]); apply(); BENCH.t = 0; BENCH.n = 0; BENCH.ms = 0; BENCH.cpu = 0; };
  BENCH.step = (ms, cpu) => { BENCH.t += ms; if (BENCH.t < 1500) return; BENCH.n++; BENCH.ms += ms; BENCH.cpu += cpu;
    PERF.el.innerHTML = '<b>TESTING</b> ' + (BENCH.i + 1) + '/' + CFG.length + ' ' + CFG[BENCH.i][0];
    if (BENCH.t >= 4500) { BENCH.rows.push(`${CFG[BENCH.i][0]}: ${Math.round(1000 * BENCH.n / BENCH.ms)} fps (${(BENCH.ms / BENCH.n).toFixed(0)} / ${(BENCH.cpu / BENCH.n).toFixed(0)} ms)`); next(); } }; }
// DRAW REPORT (frame-rate pass): one tap counts the NEXT frame's draw calls by what issued them -- the object's top-level group (its name, or its kind of
// child), the mesh name, the material and its colour, digits folded so 30 loot coins read as one row -- and lists the top rows (draws, k tris; S = in
// the shadow pass) on the panel for 15 s. For finding what fills the draw count on HIS phone, where the headless runs can't play the fight.
// SAMPLER AUDIT (build 481 lesson: the ground material went over iOS's 16 texture units -- 14 samplers + the shadow maps -- and failed to LINK on iPhones
// only; the headless GPU allows 32, so nothing caught it): every compiled program's active sampler uniforms (arrays count each slot), worst first.
// DRAW REPORT shows the worst and flags any program over SAMPLERS.warn in amber; tools/samplers.mjs runs it headless and fails over SAMPLERS.max.
const SAMPLERS = { warn: 13, max: 16 };
function samplerAudit() { const gl = renderer.getContext(), T = new Set([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_3D, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_ARRAY_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D].filter(Boolean)), out = [];
  for (const p of renderer.info.programs || []) { const pr = p.program; if (!pr) continue; let n = 0; const names = []; const N = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < N; i++) { const u = gl.getActiveUniform(pr, i); if (u && T.has(u.type)) { n += u.size; names.push(u.name.replace(/\[0\]$/, '') + (u.size > 1 ? 'x' + u.size : '')); } }
    out.push({ n, name: (p.name || p.type || '?') + ' #' + p.id, names }); }
  return out.sort((a, b) => b.n - a.n); }
setTimeout(() => { if (window.JAX) window.JAX.samplerAudit = samplerAudit; }, 0); /* (JAX is made further down this part) */
// LATE COMPILES (frame-rate pass, his: "you get the jetpack, or the rocket launcher... and there's a hitch"): a shader program compiled after the boot
// warm-up stalls that frame. Once the game has been running LATE.settle s, every new program is logged with the frame's time and what drew it (the
// first scene object using it); DRAW REPORT shows the count + the latest, JAX.late lists them all (the headless warm-up check reads it).
const LATE = { settle: 6, t: 0, n0: -1, list: [] };
function lateTick(dt, frameMs) { const P = renderer.info.programs; if (!P) return; const now = performance.now(); if (selecting) { LATE.t = 0; LATE.n0 = -1; return; }
  if (!LATE.t) LATE.t = now; if (now - LATE.t < LATE.settle * 1000) return; /* wall-clock seconds in play */ if (LATE.n0 < 0) { LATE.n0 = P.length; LATE.seen = new Set(P); return; }
  if (P.length === LATE.seen.size) return; for (const p of P) if (!LATE.seen.has(p)) { LATE.seen.add(p); let by = '?';
    scene.traverse(o => { if (by !== '?' || !o.material) return; for (const m of [].concat(o.material)) if (renderer.properties.get(m).currentProgram === p) { let tp = o; while (tp.parent && tp.parent !== scene && tp.parent.parent) tp = tp.parent; by = (tp !== o ? (tp.name || tp.type) + (tp.userData && Object.keys(tp.userData).length ? '{' + Object.keys(tp.userData).slice(0, 2).join(',') + '}' : '') + '>' : '') + (o.name || o.type) + '/' + (m.name || m.type) + (m.color ? ' #' + m.color.getHexString() : '') + (m.map ? ' map' : '') + (o.isSkinnedMesh ? ' skin' : '') + (o.isInstancedMesh ? ' inst' : ''); break; } });
    LATE.list.push({ t: +clock.toFixed(1), prog: (p.name || p.type || '?') + ' #' + p.id, by, ms: Math.round(frameMs) }); if (LATE.list.length > 60) LATE.list.shift(); } }
setTimeout(() => { if (window.JAX) window.JAX.late = LATE; }, 0);
function drawReport() { const R = renderer, rows = new Map(), orig = R.renderBufferDirect;
  const fold = x => String(x).replace(/_?[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}|_[0-9a-f]{8,}/g, '').replace(/[0-9]+/g, '#');
  const lab = o => { let n = o; while (n.parent && n.parent !== scene && n.parent.parent) n = n.parent; const top = n === o ? '' : (n.name || (n.type + (n.children.length > 1 ? n.children.length : ''))) + '>';
    const m = [].concat(o.material)[0] || {}; return fold(top + (o.name || o.type) + ' ' + (m.name || (m.type || '').replace('Material', ''))) + (m.color ? ' ' + m.color.getHexString() : ''); };
  let on = false; requestAnimationFrame(() => { on = true; }); /* the next whole frame only */
  R.renderBufferDirect = function (cam, sc, geo, mat, obj, grp) { if (!on) return orig.apply(this, arguments);
    const n = grp ? grp.count : geo.index ? geo.index.count : geo.attributes.position ? geo.attributes.position.count : 0;
    const t = n / 3 * (obj.isInstancedMesh ? obj.count : 1), k = (sc === null ? 'S ' : sc === scene ? '' : 'P ') + lab(obj), r = rows.get(k) || { d: 0, t: 0 }; r.d++; r.t += t; rows.set(k, r); return orig.apply(this, arguments); };
  requestAnimationFrame(() => requestAnimationFrame(() => { R.renderBufferDirect = orig; let D = 0; for (const r of rows.values()) D += r.d;
    const sa = samplerAudit(), bad = sa.filter(x => x.n > SAMPLERS.warn), w = sa[0];
    const sl = w ? `<span style="color:${bad.length ? '#ffb030' : 'inherit'}">SAMPLERS max ${w.n}${bad.length ? ' -- ' + bad.length + ' program(s) over ' + SAMPLERS.warn + ': ' + bad.slice(0, 3).map(x => x.name + ' ' + x.n).join(', ') : ''}</span><br>` : '';
    const ll = LATE.list.length ? `<span style="color:#ffb030">LATE COMPILES ${LATE.list.length}: ${LATE.list.slice(-3).map(x => x.by + ' ' + x.ms + 'ms').join(', ').replace(/</g, '&lt;')}</span><br>` : 'LATE COMPILES 0<br>';
    PERF.el.innerHTML = '<b>DRAW REPORT</b> ' + D + ' draws<br>' + sl + ll + [...rows].sort((a, b) => b[1].d - a[1].d).slice(0, 16).map(([k, r]) => r.d + ' &nbsp;' + (r.t / 1000).toFixed(0) + 'k &nbsp;' + k.slice(0, 46).replace(/</g, '&lt;')).join('<br>'); PERF.hold = 15000; })); }
/* (optimization pass) EMPTY INSTANCE POOLS skip the draw: an InstancedMesh with count 0 (a pool waiting for use: sparks, rings, splash and loot
   batches...) still went through the renderer each frame -- program, uniforms, a draw of nothing; 5-8 of them in a street view. The list is rebuilt
   every second; each frame an empty one's layer mask is 0 (no camera, no shadow camera sees it) and back to what it was once it holds something. */
const IM0 = { list: [] };
setInterval(() => { const L = []; scene.traverse(o => { if (o.isInstancedMesh) { if (o.userData.lm0 === undefined) o.userData.lm0 = o.layers.mask; L.push(o); } }); IM0.list = L; }, 1000);
/* FOG CULL (optimization pass, his street: ~500k tris, half of it city blocks): a block shard (one per chunk square) lying wholly beyond the fog's far
   distance (x FOGC.k) is drawn as pure fog colour -- skip it (+10 % margin). Default ON; perf panel FOG CULL ON / OFF (santa.fogcull). */
const FOGC = { on: (() => { try { return localStorage.getItem('santa.fogcull') !== '0'; } catch (e) { return true; } })(), k: 1.1, n: 0 };
function im0Tick() { const F = scene.fog, cp = camera.position, lim = FOGC.on && F && F.far ? F.far * FOGC.k : 0; FOGC.n = 0;
  for (const m of IM0.list) { if (m.layers.mask) m.userData.lm0 = m.layers.mask; /* (1761) adopt layers others added while it was live (PLAYER HI-RES fx layer 6): restoring the first-seen mask wiped them, so instanced fx -- jet flames, bursts, sparks -- never reached her fx-in-front pass */ let want = m.count > 0 ? m.userData.lm0 : 0;
    if (want && lim && m.userData.sk !== undefined && m.boundingSphere) { m.updateMatrixWorld(); const bs = m.boundingSphere, d = cp.distanceTo(_imC.copy(bs.center).applyMatrix4(m.matrixWorld)) - bs.radius; if (d > lim && _imC.y + bs.radius < HFOG.y0 + 6) { want = 0; FOGC.n++; } }   /* (build 711) HEIGHT FOG: a shard whose top rises out of the fog stays */
    if (m.layers.mask !== want) m.layers.mask = want; } }
const _imC = new THREE.Vector3();
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'), lbl = () => b.textContent = 'FOG CULL ' + (FOGC.on ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FOGC.on = !FOGC.on; try { localStorage.setItem('santa.fogcull', FOGC.on ? '1' : '0'); } catch (er) {} lbl(); }); row.insertBefore(b, row.firstChild); }, 0);
/* LIGHTS LEAN (optimization pass, his phone: 0.75x RES floor, GPU-bound at 213-500k tris -- the cost is per PIXEL): every lit pixel ran 14 lights,
   7 of them dark in normal play -- the select stage's 3 directionals (faded to 0 once he plays) and the 4 flash point lights (explosion / pickup /
   gun / muzzle: 0 between shots). three keeps a light in every shader while it is visible, whatever its intensity. ON: the select lights leave
   the scene's light list once faded (one recompile at that moment, not per frame); the 4 flash lights stay as the systems' handles but never light --
   ONE shared point light copies whichever of them is brightest each frame (so two flashes at once show only the stronger). 14 -> 9 lights per pixel.
   Perf panel: LIGHTS LEAN ON / OFF (santa.lean). */
const LLEAN = { on: (() => { try { return localStorage.getItem('santa.lean') !== '0'; } catch (e) { return true; } })(), fx: null, src: null };
function lightLean() { const sel = [selKey, selRim, selFill];
  if (!LLEAN.src) { LLEAN.src = [flash, PICKLIGHT, gunLight, flashLight].filter(l => l && l.isPointLight); LLEAN.fx = new THREE.PointLight(0xffffff, 0, 10, 1.6); scene.add(LLEAN.fx); }
  /* (fix) the light COUNT must not change mid-play: every change recompiles every lit material (~300 programs, seconds on a phone; 692-694 hit it at
     play start, at the select fade and at dusk / dawn). The flash set is lean from the first frame (title too); the select lights leave the moment play
     starts -- selGo's warm-up (warmAll) then compiles the final set during the transition -- so their ~1 s fade-out became a cut. */
  /* (re-land after the 696 freeze) the select lights are NEVER taken out: they stay in the list (dark in play), so the title, the play loader and play
     share ONE light set -- one compiled program per material, no recompile at START */
  for (const l of LLEAN.src) if (l.visible === LLEAN.on) l.visible = !LLEAN.on;
  const F = LLEAN.fx; if (F.visible !== LLEAN.on) F.visible = LLEAN.on; if (!LLEAN.on) return;
  let best = null; for (const l of LLEAN.src) if (l.intensity > (best ? best.intensity : 1e-3)) best = l;
  if (!best) { F.intensity = 0; return; } best.updateMatrixWorld(); F.position.setFromMatrixPosition(best.matrixWorld); F.color.copy(best.color); F.intensity = best.intensity; F.distance = best.distance; F.decay = best.decay; }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'), lbl = () => b.textContent = 'LIGHTS LEAN ' + (LLEAN.on ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LLEAN.on = !LLEAN.on; try { localStorage.setItem('santa.lean', LLEAN.on ? '1' : '0'); } catch (er) {} lbl(); }); row.insertBefore(b, row.firstChild); }, 0);
{ try { KL.msaaLow = localStorage.getItem('santa.msaalow') === '1'; /* (Colin, Dec 13: 4x looks far better at low res -- 4x is the default now) */ } catch (e) {} }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'), lbl = () => b.textContent = 'MSAA AT LOW RES ' + (KL.msaaLow ? '2x' : '4x'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); KL.msaaLow = !KL.msaaLow; try { localStorage.setItem('santa.msaalow', KL.msaaLow ? '1' : '0'); } catch (er) {} lbl(); }); row.insertBefore(b, row.firstChild); }, 0);
function shadowSweep() { scene.traverse(o => { if (!o.isMesh) return; const u = o.userData; if (u.cs0 === undefined) u.cs0 = o.castShadow; o.castShadow = SHMODE.chars ? !!(u.shKeep && u.cs0) : u.cs0; }); }
// the CPU split (frame-rate pass, his: "when the wasps come out it starts getting slow"): per frame, averaged since the last readout -- the whole game
// update, the enemies in it, the WASPS alone (and how many are alive), the bullets, and the render submit (draw calls + post). cpu >> their sum = the rest
// of update; frame >> cpu = the GPU.
/* PER-SYSTEM TIMES (optimization pass, his: "15 fps sometimes and the phone's getting so hot"): every system the frame calls is timed (its own
   wall time, children included), averaged over the readout's half second; the perf panel lists the TOP 6, the FPS pill names the top one -- so a
   screenshot from his phone says where the frame goes. 2 performance.now() a call, ~60 calls a frame. */
const SYS = { t: new Map(), top: '', f: new Map(), wMs: 0, w: '', spikes: [], c0: 0, n: 0 };
/* THE SPIKE (hitch hunt, his 720: "a hitch right before the little flying robots show up, and during the fight"): per frame, the same timers fill SYS.f;
   a frame whose CPU time beats the window's worst keeps its top 3 systems + the compiles / uploads made inside it -> perf panel 'spike: ...' (the
   window restarts every ~5 s); frames over 50 ms go to JAX.SYS.spikes (last 30) for the headless runs. */
function sysFrameEnd(cpu) { const cu = CUPL.c + CUPL.u - SYS.c0; if (cpu > SYS.wMs || cpu > 50) { const L = [...SYS.f].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => k.replace(/^update/, '').replace(/Tick$/, '') + ' ' + v.toFixed(0)).join(', ');
    const d = Math.round(cpu) + ' ms = ' + L + (cu ? ' (+' + cu + ' compiles/uploads: ' + [...CUPL.fm].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => v + ' ' + k.slice(0, 26)).join(', ') + ')' : ''); let ld = false; try { ld = !!(WARMUP.hold || (typeof PLOAD !== 'undefined' && PLOAD.on)); } catch (e) {} /* (1393) a frame under the play loader's cover (its warm draws: seconds of compiles + uploads on a phone, unseen) never becomes the chip's 'spike' -- his 1392 shots all showed the loader's 2.5 s one; it is still listed, tagged */
    if (cpu > SYS.wMs && !ld) { SYS.wMs = cpu; SYS.w = d; SYS.wAt = performance.now(); } if (cpu > 50) { SYS.spikes.length >= 200 && SYS.spikes.shift(); /* (1541) 30 capped the stress run's count of frames > 50 ms */ SYS.spikes.push([Math.round(performance.now()), (ld ? '[loader] ' : '') + d]); } } }
function sysW(k, f) { if (typeof f !== 'function') return f; return function (a, b, c, d) { const t0 = performance.now(), r = f.call(this, a, b, c, d), dt = performance.now() - t0; SYS.t.set(k, (SYS.t.get(k) || 0) + dt); SYS.f.set(k, (SYS.f.get(k) || 0) + dt); return r; }; }
setTimeout(() => { try { wrTick = sysW('wrTick', wrTick); wrCamTick = sysW('wrCamTick', wrCamTick); warpTick = sysW('warpTick', warpTick); voxTick = sysW('voxTick', voxTick); updateWasps = sysW('updateWasps', updateWasps); updateThrow = sysW('updateThrow', updateThrow); updateSteps = sysW('updateSteps', updateSteps); updateSparks = sysW('updateSparks', updateSparks); updateSky = sysW('updateSky', updateSky); updateSaucers = sysW('updateSaucers', updateSaucers); updateRockets = sysW('updateRockets', updateRockets); updateRobots = sysW('updateRobots', updateRobots); updateRebuild = sysW('updateRebuild', updateRebuild); updateParts = sysW('updateParts', updateParts); updateOrbs = sysW('updateOrbs', updateOrbs); updateNightLights = sysW('updateNightLights', updateNightLights); updateMechShots = sysW('updateMechShots', updateMechShots); updateKasas = sysW('updateKasas', updateKasas); updateJet = sysW('updateJet', updateJet); updateGrenades = sysW('updateGrenades', updateGrenades); updateGreens = sysW('updateGreens', updateGreens); updateGolems = sysW('updateGolems', updateGolems); updateFlyers = sysW('updateFlyers', updateFlyers); updateFlash = sysW('updateFlash', updateFlash); updateFire = sysW('updateFire', updateFire); updateDebris = sysW('updateDebris', updateDebris); updateChunks = sysW('updateChunks', updateChunks); updateCentipedes = sysW('updateCentipedes', updateCentipedes); updateBullets = sysW('updateBullets', updateBullets); updateAppear = sysW('updateAppear', updateAppear); timeTick = sysW('timeTick', timeTick); slideFxTick = sysW('slideFxTick', slideFxTick); ringTick = sysW('ringTick', ringTick); puzzleTick = sysW('puzzleTick', puzzleTick); powerTick = sysW('powerTick', powerTick); portalTick = sysW('portalTick', portalTick); meleeTick = sysW('meleeTick', meleeTick); lootTick = sysW('lootTick', lootTick); landTick = sysW('landTick', landTick); hpTick = sysW('hpTick', hpTick); homingTick = sysW('homingTick', homingTick); hiveTick = sysW('hiveTick', hiveTick); gravTick = sysW('gravTick', gravTick); cubeZoneTick = sysW('cubeZoneTick', cubeZoneTick); craneTick = sysW('craneTick', craneTick); chunkTick = sysW('chunkTick', chunkTick); buzzTick = sysW('buzzTick', buzzTick); botsTick = sysW('botsTick', botsTick); bootTick = sysW('bootTick', bootTick); barrelTick = sysW('barrelTick', barrelTick); armSaberTick = sysW('armSaberTick', armSaberTick); lookRender = sysW('lookRender', lookRender); shardFaces = sysW('shardFaces', shardFaces); if (typeof WX !== 'undefined' && WX.tick) WX.tick = sysW('weather', WX.tick); if (window.JAX) { window.JAX.SYS = SYS; window.JAX.CUPL = CUPL; } } catch (e) { console.warn('[sys]', e); } }, 0);
/* COMPILES / UPLOADS (hitch hunt, his 707: hitches entering the level, when enemies show up, in a new area / after a kill): every NEW shader program
   made during a draw and every texture first UPLOADED (texStorage / texImage / compressed -- not the per-frame sub-image refreshes) is counted and
   named by what was being drawn. Perf panel line 'compiles / uploads N / M, last: ...'; JAX.CUPL.log keeps the last 200 with time + frame. */
const CUPL = { c: 0, u: 0, last: '', log: [], cur: '', fm: new Map() }; /* fm: this frame's compiles / uploads by owner (the spike line names the top 3) */
const cuplNote = k => CUPL.fm.set(k, (CUPL.fm.get(k) || 0) + 1);
{ const R = renderer, gl = R.getContext(), rbd = R.renderBufferDirect;
  R.renderBufferDirect = function (cam, sc, geo, mat, obj) { CUPL.cur = (obj && (obj.name || obj.type)) + '/' + (mat && (mat.name || mat.type)); const n0 = R.info.programs.length; const r = rbd.apply(this, arguments); const n1 = R.info.programs.length;
    if (n1 > n0 && obj && !obj.name) { let a = obj.parent, k = 0, top = obj; while (a && !a.name && k < 6) { a = a.parent; k++; } for (let q = obj; q && q.parent; q = q.parent) top = q; const by = top.userData && top.userData._by; if (a && a.name) CUPL.cur = a.name.slice(0, 18) + '>' + CUPL.cur; else if (by) CUPL.cur = '<' + String(by).slice(0, 18) + '>' + CUPL.cur; } /* (1946) else the function that added its top-level set */ /* (1925) an unnamed mesh's compile names its nearest named ancestor (his '+117 in play' were all 'Mesh/MeshStandardMaterial') */
    if (n1 > n0) { CUPL.c += n1 - n0; CUPL.last = 'prog ' + CUPL.cur; CUPL.log.length >= 1500 && CUPL.log.shift(); CUPL.log.push([Math.round(performance.now()), R.info.render.frame, 'prog', CUPL.cur]); cuplNote('P ' + CUPL.cur); } return r; };
  for (const f of ['texImage2D', 'texStorage2D', 'compressedTexImage2D', 'texImage3D', 'texStorage3D']) { const o = gl[f]; if (!o) continue;
    gl[f] = function () { CUPL.u++; CUPL.last = 'tex ' + CUPL.cur; CUPL.log.length >= 1500 && CUPL.log.shift(); CUPL.log.push([Math.round(performance.now()), R.info.render.frame, 'tex', CUPL.cur]); cuplNote('T ' + CUPL.cur); return o.apply(this, arguments); }; } }
function sysTop(n) { const k = Math.max(1, n), L = [...SYS.t].map(([s, v]) => [s.replace(/^update/, '').replace(/Tick$/, ''), v / k]).sort((x, y) => y[1] - x[1]); SYS.t.clear();
  SYS.top = L.length ? L[0][0] + ' ' + L[0][1].toFixed(1) : ''; return L.slice(0, 6).filter(e => e[1] >= .05).map(e => e[0] + ' ' + e[1].toFixed(1)).join(' &middot; '); }
function perfSplit() { const n = Math.max(1, PERF.fn), f = v => (v / n).toFixed(1); const o = `<br>upd ${f(PERF.tu)} &middot; enemies ${f(PERF.te)} &middot; WASPS ${(PERF.tw / n).toFixed(2)} (${wasps.filter(w => w.alive).length}) &middot; bullets ${f(PERF.tb)} &middot; draw ${f(PERF.tr)} ms<br>top: ${sysTop(n)} ms<br>compiles / uploads ${CUPL.c} / ${CUPL.u}, last: ${CUPL.last.slice(0, 60)}<br>spike: ${SYS.w || '-'}<br>${wuLine()}`; if (++SYS.n % 10 === 0) { SYS.wMs = 0; SYS.w = ''; }
  PERF.fn = PERF.tu = PERF.te = PERF.tw = PERF.tb = PERF.tr = 0; return o; }
function perfTick(ms, cpu) {
  dresTick(ms);
  if (BENCH.on) { BENCH.step(ms, cpu); return; }
  if (PERF.hold > 0) { PERF.hold -= ms; return; }
  PERF.n++; PERF.t += ms; PERF.cpu += cpu; PERF.worst = Math.max(PERF.worst, ms);
  if (PERF.t >= 500) { if (PERF.on) { const i = renderer.info;
      PERF.el.innerHTML = (DRES.auto ? '' : `<span style="color:#ffb030"><b>RES FIXED ${renderer.getPixelRatio().toFixed(2)}</b></span> &middot; `) + `<b>${Math.round(PERF.n * 1000 / PERF.t)}</b> FPS &nbsp; worst ${Math.round(PERF.worst)} ms<br>${i.render.calls} draws &nbsp; ${(i.render.triangles / 1000).toFixed(0)}k tris<br>${i.programs ? i.programs.length : 0} shaders &nbsp; ${renderer.getPixelRatio().toFixed(2)}x &nbsp; cpu ${(PERF.cpu / PERF.n).toFixed(0)} ms &nbsp; osc ${OSCG.live}${OSCG.drop ? ' (-' + OSCG.drop + ')' : ''}<br>AUDIO ${AC ? AC.state + ' ' + Math.round(AC.sampleRate / 1000) + 'k' : 'none (tap)'} &middot; master ${MASTER ? MASTER.gain.value.toFixed(2) : '-'} &middot; pcm ${(SNDQ.bytes / 1048576).toFixed(0)}/${(SNDQ.budget / 1048576).toFixed(0)} MB ${SNDQ.lite ? 'LITE' : 'FULL'}${SNDQ.ev ? ' ev ' + SNDQ.ev : ''}${SNDQ.refetch ? ' refetch ' + SNDQ.refetch : ''} &middot; snd ${SNDQ.ok}${CUEQ.q.length + SNDQ.live ? ' (+' + (CUEQ.q.length + SNDQ.live) + ' decoding)' : ''}${SNDQ.fail ? ' fail ' + SNDQ.fail : ''} &middot; session ${navigator.audioSession ? navigator.audioSession.type : 'n/a'}${AG.restarts ? ' &middot; restarts ' + AG.restarts : ''}${AUDCHK.why ? ' &middot; check: ' + AUDCHK.why : ''}${AUDHEAL.why ? ' &middot; heal: ' + AUDHEAL.why : ''} &middot; sfx ${SFXH.hit}/${SFXH.hit + SFXH.miss}${SNDQ.stuck ? ' stuck ' + SNDQ.stuck : ''}<br>${typeof agLine === 'function' ? agLine() : ''}${ANNCHK.runs ? ' &middot; ann ' + ANNCHK.ok + '/' + ANNCHK.n + (ANNCHK.miss.length ? ' missing ' + ANNCHK.miss.slice(0, 3).join(' ') : '') : ''}` + voxPerf() + rphPerf() + barrelPerf() + gravTpPerf() + (typeof arnPerf === 'function' ? arnPerf() : '') + perfSplit(); }
    { const i = renderer.info; fpsChip(Math.round(PERF.n * 1000 / PERF.t), PERF.worst, i.render.calls + ' draws · ' + (i.render.triangles / 1000).toFixed(0) + 'k tris · ' + renderer.getPixelRatio().toFixed(2) + 'x · cpu ' + (PERF.cpu / Math.max(1, PERF.n)).toFixed(0) + ' ms' + (PERF.on ? '' : (sysTop(PERF.n), '')) + (SYS.top ? ' · top ' + SYS.top : '')); } /* (his: 'I can't see the draws and tris anymore') the HUD chip carries them too */ /* (488) FPS ON HUD (08) */ PERF.n = 0; PERF.t = 0; PERF.cpu = 0; PERF.worst = 0; }
}/* (re-land) the lean light set is in place BEFORE the boot warm-up compiles anything: a material keeps every program variant it has ever compiled, so a
   boot compile with the old 14-light set left ~100 programs nobody uses (435 steady vs ~335) */
try { lightLean(); NLIGHTS.forEach((l, i) => { l.visible = NL.all || i < 2; }); } catch (e) { console.warn('[lean] init', e); }

let last = performance.now();
// (build 316) the NaN must not STICK: his phone showed CAM NaN x532 with her position finite -- a camera / frame quaternion in GF had gone NaN and
// every later frame inherited it (slerp of NaN stays NaN). Any non-finite GF quaternion / vector is reset from a finite sibling (or identity).
function gfHeal() { if (typeof GF === 'undefined') return; const fin = q => q && isFinite(q.x + q.y + q.z + (q.w ?? 0)); let good = null;
  for (const k of ['Qd', 'frame', 'Qv', 'Qc']) if (GF[k] && GF[k].isQuaternion && fin(GF[k])) { good = GF[k]; break; }
  for (const k in GF) { const v = GF[k]; if (!v || typeof v !== 'object') continue;
    if (v.isQuaternion && !fin(v)) { if (good) v.copy(good); else v.set(0, 0, 0, 1); GF.healN = (GF.healN || 0) + 1; }
    else if (v.isVector3 && !fin(v)) { if (k === 'up') v.set(0, 1, 0); else if (k === 'camP') v.copy(player.pos); else v.set(0, 0, 0); GF.healN = (GF.healN || 0) + 1; } }
  if (GF.camT !== undefined && !isFinite(GF.camT)) GF.camT = 9; }
setTimeout(() => { if (window.JAX) window.JAX.camT = { WALLB, SMC, OCC, CAMDT: () => CAMDT, boom: (x, y, z, R = 2.3) => explode(new THREE.Vector3(x, y, z), R, 1, 0, false), shake: v => { if (v != null) shake = v; return shake; }, sh: () => CS.sh.toArray(), camPos: () => camPos.toArray() }; }, 0); /* (debug, the camera fps test) */
const LOOPERR = { n: 0 }, CAMGOOD = { p: new THREE.Vector3(), q: new THREE.Quaternion(), ok: false, n: 0 };
renderer.setAnimationLoop(() => {
  const now = performance.now(); SYS.f.clear(); SYS.c0 = CUPL.c + CUPL.u; CUPL.fm.clear(); if (FCAP.mode && now - last < 1000 / FCAP.mode - 4) return; /* FRAME CAP: skip this refresh (the -4 ms absorbs rAF jitter) */ const dt = Math.min(.05, (now - last) / 1000); if (now - last < 250) perfTick(now - last, PERF.lastCpu || 0); last = now; if (typeof TRES !== 'undefined') TRES.calls = renderer.info.render.calls; /* (985) last frame's draws, for the title chip */ renderer.info.reset();
  const hs = HST.t > 0; HST.t -= dt; const tu0 = performance.now(); try { if (!PAUSE.on) update(DBG.dt || (hs ? dt * .05 : SLOW.t > 0 ? (SLOW.t -= dt, dt * SLOW.k) : dt)); /* SLOW: the death beat (12b); (872) PAUSE: the world holds */ } catch (e) { LOOPERR.n++; LOOPERR.msg = String(e && e.message).slice(0, 100) + ' ' + ((e && e.stack || '').split('\n')[1] || '').trim().slice(0, 80); LOOPERR.t = performance.now(); if (LOOPERR.n < 4) { console.error('[frame]', e); const el = document.getElementById('err'); if (el) el.textContent = 'frame error (game kept running): ' + (e && e.message) + ' ' + ((e && e.stack || '').split('\n')[1] || ''); } } /* (build 303) one bad system must never freeze the game */ const tr0 = performance.now(); PERF.tu += tr0 - tu0; PERF.fn = (PERF.fn || 0) + 1;
  { const c = camera, q = c.quaternion, o = c.position; /* (build 314) NaN CAMERA GUARD (his: "went over an edge and the whole screen went white, still making noises"): a non-finite camera renders a blank / white frame forever -- restore the last good camera and count it (perf panel: CAM NaN n) */
    if (isFinite(o.x + o.y + o.z + q.x + q.y + q.z + q.w)) { CAMGOOD.p.copy(o); CAMGOOD.q.copy(q); CAMGOOD.ok = true; }
    else { CAMGOOD.n++; gfHeal(); if (CAMGOOD.ok) { o.copy(CAMGOOD.p); q.copy(CAMGOOD.q); } else { o.set(0, 5, -10); q.set(0, 0, 0, 1); } c.updateMatrixWorld(true); const el = document.getElementById('err'); if (el) el.textContent = 'CAM NaN x' + CAMGOOD.n + ' (restored) -- P ' + [player.pos.x, player.pos.y, player.pos.z].map(v => (+v).toFixed(1)).join(','); } }
  if (NET.on) try { bkPuppets(); } catch (e) {} /* (05m) other players' bikes under their puppets */
  if ((BIKE.on || BIKE.city) && !PAUSE.on) { try { bikePost(camera, player, dt); } catch (e) { if (BIKE.err < 2) { BIKE.err = 2; console.warn('bike post', e); } } } /* (05m) her pose on the bike + the chase cam, after update */
  if (!PAUSE.on) { try { jetPost(camera, player, dt); } catch (e) { if (JETV.err < 2) { JETV.err = 2; console.warn('jet post', e); } } } /* (05q) her seat + the chase cam (after the bike: the jet's prompt wins while near it) */
  if (!PAUSE.on && ((typeof BIKE !== 'undefined' && BIKE.ride) || (typeof JETV !== 'undefined' && JETV.ride))) { try { headLamps(dt); } catch (e) {} } /* (his: the hero lamps floated off on vehicles) on a ride, the lamps are seated AGAIN after the vehicle's pose moved her: they follow her bones */
  try { scopeCam(camera); } catch (e) { if (!SCOPE.err) { SCOPE.err = 1; console.warn('scope', e); } } /* (build 891) the SNIPER SCOPE's eye + lens + tube (09f) */
  if (DBG.camHook) DBG.camHook(camera, player); else if (SHAFT.on) { try { shaftCam(camera, player, dt); } catch (e) { if (!SHAFT.err) { SHAFT.err = 1; console.warn('shaft', e); } } } /* (05k, build 767) ?sb=shaft: top-down inside + the dark */
  if (!PAUSE.on) try { clothTick(RECS[charId], dt); } catch (e) { if (!WRIB.cerr) { WRIB.cerr = 1; console.warn('cloth', e); } } /* (07, build 759) his own cloth chains */
  if (!PAUSE.on) try { ribbonTick(RECS[charId], dt); } catch (e) { if (!WRIB.err) { WRIB.err = 1; console.warn('ribbons', e); } } /* (07, build 739) her waist ribbons */
  try { mouthTick(dt); } catch (e) { if (!MOUTH.err) { MOUTH.err = 1; console.warn('mouth', e); } } /* (1062) the talking mouth (08) */
  if (!PAUSE.on) try { tubesTick(RECS[charId], dt); } catch (e) { if (!TUBES.err) { TUBES.err = 1; console.warn('tubes', e); } } /* (07, build 686) ROACH's live tubes, after the pose */
  if (!selecting) try { bodyCull(); } catch (e) { if (!BCULL.err) { BCULL.err = 1; console.warn('body cull', e); } } /* (12) bots / puppets off-screen: not drawn */
  if (!selecting) try { hlbTick(dt); } catch (e) { if (!HLB.err) { HLB.err = 1; console.warn('hidden bodies', e); } } /* (1086) the failsafe: a live body hidden > 1 s is shown (12) */
  titleRes(); /* (629) the title at the device's own ratio (TITLE RES), the game at AUTO's (08 TQ) */ lightLean(); if (typeof SPL3 !== 'undefined' && SPL3.on) { try { spl3Frame(dt); } catch (e) { if (!SPL3.err++) console.warn('[splash3]', e); } } /* (2029) ?splashscene=1: the MAJIA sting's source scene */ else if (selecting) titleRender(dt); else if (WARMUP.noDraw) { /* (1059) the staggered warm-up slices: the loader covers the screen, so no scene draw between them (each slice = one cheap frame) */ } else { titleLeave(); shardFaces(camera); im0Tick(); lookRender(scene, dt); } PERF.tr += performance.now() - tr0; /* the cube's far face (01) */
  PERF.lastCpu = performance.now() - now; try { sysFrameEnd(PERF.lastCpu); } catch (e) {} lateTick(dt, PERF.lastCpu); /* this frame's CPU time: a compile stalls here */
});
// a handle for the headless pose checks (tools/posecheck_game.mjs): orbit the camera, drive the sticks, read state
// ---------------------------------------------------------------- THE LOOK: KORAJIN's render as the base (look.js). The star button is the
// A/B: KORAJIN (default) or PLAIN (the raw render, the material patches faded out).
const LOOK = { mode: 'korajin' };
try { if (localStorage.getItem('santa.look4') === 'plain') LOOK.mode = 'plain'; } catch (e) {} // (build 391, his: "I want the TOON one to be the DEFAULT") a fresh key: every phone starts on the KORAJIN look again; OPTIONS > TOON LOOK flips it
const ACCENTS = [[barrelBand, 0xffa020, 1.2]];
const lookBtn = document.getElementById('look');
function lookSet(m) {
  LOOK.mode = m; try { localStorage.setItem('santa.look4', m); } catch (e) {}
  // the SOFT patch (bands / shade tint / bevel) stays OFF, as Korajin's own default: on top of PAINTED it lit every box edge and silhouette
  // as a white fringe (isolated build 40: PAINTED alone and SOFT alone are clean, together they fringe)
  const on = m === 'korajin'; KL.on = on; LSU.uLsOn.value = 0; LOOKU.uLkLook.value = 0; // SELF-LIGHT off, as his Korajin presets (his, build 41)
  for (const [mat, col, k] of ACCENTS) { mat.emissive.setHex(on ? col : 0); mat.emissiveIntensity = k; }
  lookBtn.classList.toggle('on', on);
}
lookBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); lookSet(LOOK.mode === 'korajin' ? 'plain' : 'korajin'); });
let lookSweep = 0;
// the new objects' patches, before their first draw (00 NEWOBJ): look + GI on each new subtree; the enemy-hit patch on new enemies; the accents when an enemy came
// (only when something new brings a material no patch has seen -- a bullet / burst piece reusing patched materials costs a flag check, not three sweeps)
function newObjPatch(sc) { const L = NEWOBJ.splice(0); let enemy = false, fresh = false; const roots = new Set(); for (const G of golems) if (G.m) roots.add(G.m);
  for (const o of L) { if (!o.parent) continue; o.traverse(c => { if (!fresh && c.material) for (const m of [].concat(c.material)) if (m && m.isMeshStandardMaterial && !m.userData.kP && !m.userData.noLook) { fresh = true; break; } });
    if (roots.has(o)) enemy = true; }
  if (!fresh && !enemy) return;
  for (const o of L) { if (!o.parent) continue; kSweep(o); if (sc === scene) giSweep(o); }
  try { ehitSweep(); warpSweep(); } catch (e) {} /* + the grid-warp patch: a new street chunk's materials (03b) */ if (enemy || fresh) { try { accentSweep(true); } catch (e) {} } }
/* (1636, his phone at the lowest auto resolution 100% of the time: everything soft, the HUD sharp) PLAYER HI-RES: the canvas stays at its native ratio and only
   the WORLD renders at what the resolution governor asks; HER (her root GFROOT: body, every gun, the arm + its fx) on layer HIRES.L is drawn at full res over
   the world's upsampled depth, then merged before the post (look.js hiPass). Every setPixelRatio still 'works' (the governor's number becomes the world's
   scale; getPixelRatio reports it), lights + shadow cameras see both layers (same programs, her shadow kept). Perf LOOK: PLAYER HI-RES (santa.hires2), default ON (1656). */
/* (1645) + HER HELPER ROBOT / her drones (his: it read blurry next to her): hiRoots() */
const HIRES = { addM: new Set(), fx: (() => { try { return localStorage.getItem('santa.hiresfx') !== '0'; } catch (e) { return true; } })(), FX: 6, ft: 0, roots: new Set(), on: (() => { try { return localStorage.getItem('santa.hires2') !== '0'; } catch (e) { return true; } })(), L: 5, /* (1656, his 'we'll turn it on by default') ON by default: a new key, so a phone that saved OFF under santa.hires gets it */ virt: 0, was: false, lights: [], lt: 0 };
HIRES.native = () => Math.min(devicePixelRatio, MEMSAFE.low ? 1.25 : 1.75); HIRES.act = () => HIRES.on && !selecting && KL.on && !(typeof GOG !== 'undefined' && GOG.on); /* (his: 'turning on the X-RAY GOGGLES draws her in normal COLOUR') the goggles' x-ray look (10c: the multiply tint over the frame) lives in the main pass -- her hi-res layer is drawn after it and missed it. While the goggles are up she is drawn in the main pass (the plain path), exactly the x-ray look; hi-res comes back when they drop */
setTimeout(() => { const sp = renderer.setPixelRatio.bind(renderer), gp = renderer.getPixelRatio.bind(renderer);
  const clampV = r => { if (MEMSAFE.low) r = Math.min(r, 1.25); try { if (FGOV.on && !selecting) r = Math.max(r, FGOV.floor); } catch (e) {} return Math.min(r, devicePixelRatio); };
  renderer.setPixelRatio = r => { if (!HIRES.act()) { HIRES.virt = 0; return sp(r); } HIRES.virt = clampV(r); if (Math.abs(gp() - HIRES.native()) > 1e-3) sp(HIRES.native()); };
  renderer.getPixelRatio = () => HIRES.act() && HIRES.virt ? HIRES.virt : gp();
  HIRES.sync = () => { const a = HIRES.act(); if (a === HIRES.was) return; HIRES.was = a;
    if (a) { HIRES.virt = gp(); sp(HIRES.native()); renderer.setSize(innerWidth, innerHeight); }
    else { const v = HIRES.virt || gp(); HIRES.virt = 0; KL.hiK = 0; KL.heroLayer = 0; hiLayer0(GFROOT); for (const o of HIRES.roots) hiLayer0(o); HIRES.roots.clear(); sp(v); renderer.setSize(innerWidth, innerHeight); } };
  setInterval(() => { try { HIRES.sync(); } catch (e) {} }, 250);
  if (window.JAX) { window.JAX.HIRES = HIRES; window.JAX.DRES = DRES; window.JAX.TRES = TRES; window.JAX.stage = stage; if (typeof CZ !== "undefined") window.JAX.CZ = CZ; window.JAX.JFB = JFB; window.JAX.KL = KL; } if (typeof perfRow !== 'function') return;
  { const f = document.createElement('button'), lf = () => f.textContent = 'PLAYER HI-RES FX OVER HER: ' + (HIRES.fx ? 'ON (smoke / flashes / rain in front of her stay on top: one low-res pass)' : 'OFF (she covers them)'); lf();
    f.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HIRES.fx = !HIRES.fx; lf(); try { localStorage.setItem('santa.hiresfx', HIRES.fx ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', f); } const b = document.createElement('button'), lb = () => b.textContent = 'PLAYER HI-RES: ' + (HIRES.on ? 'ON (her + her helper at ' + HIRES.native() + 'x, the world at ' + (HIRES.virt || gp()).toFixed(2) + 'x' + (HIRES.fx ? ', fx over her' : '') + ')' : 'OFF (her at the world\'s resolution)'); lb(); setInterval(lb, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HIRES.on = !HIRES.on; lb(); try { localStorage.setItem('santa.hires2', HIRES.on ? '1' : '0'); } catch (er) {} HIRES.sync(); }); perfRow('LOOK', b); }, 0);
/* (1994) HER BOX for look.js hiPass: the screen rect (NDC) her hi-res layer can cover -- her roots' bounds (geometry boxes: a skinned mesh's is its first pose)
   grown by HBOX.m m for the swing of an arm / a gun / a muzzle flash; a corner behind the camera = the whole screen (null). Perf LOOK: PLAYER HI-RES BOX CROP. */
const HBOX = { m: .4, n: 0, fx: new Set(), zMax: 0, off: 0, behind: (() => { try { return localStorage.getItem('santa.fxbehind') !== '0'; } catch (e) { return true; } })() }; KL.boxCrop = (() => { try { return localStorage.getItem('santa.boxcrop') !== '0'; } catch (e) { return true; } })();
const _hxB = new THREE.Box3(), _hxT = new THREE.Box3(), _hxV = new THREE.Vector3();
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'FX BEHIND HER SKIPPED: ' + (HBOX.behind ? 'ON (' + HBOX.off + ' of ' + HBOX.fx.size + ' fx skip the over-her pass)' : 'OFF'); l(); setInterval(l, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HBOX.behind = !HBOX.behind; l(); try { localStorage.setItem('santa.fxbehind', HBOX.behind ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
function hxAdd(o) { const g = o.geometry; if (!g || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; let b = null; if (o.boundingBox !== undefined) { if (o.boundingBox === null && o.computeBoundingBox) o.computeBoundingBox(); b = o.boundingBox; } else { if (!g.boundingBox) g.computeBoundingBox(); b = g.boundingBox; }
  if (!b || b.isEmpty()) return; _hxT.copy(b).applyMatrix4(o.matrixWorld); _hxB.union(_hxT); }   /* visible meshes only (a holstered gun, a hidden pose mesh: not her pixels) */
/* (1997) FX BEHIND HER: an fx-layer object whose whole bounding sphere lies farther from the camera than her far side can never cover one of her pixels -- its
   fx-over-her draw is wasted (the world pass drew it already). Each frame it leaves the fx layer (its own layers kept); back in front, it rejoins. Objects with
   no real bounds (frustumCulled off: the big particle pools) always stay. Perf LOOK: FX BEHIND HER SKIPPED. */
const _hxS = new THREE.Sphere();
function hxBehind() { const F = HIRES.FX, on = HBOX.behind && KL.boxCrop && KL.heroBox && HBOX.zMax > 0; let off = 0;
  for (const o of HBOX.fx) { if (!o.parent) { HBOX.fx.delete(o); continue; } if (!o.layers.mask) continue; let behind = false;
    if (on && o.renderOrder <= -2) behind = true; /* the BACKDROP (sky dome, horizon rings, the far city shaders: drawn first, hundreds of m out) is never in front of her */
    else if (on && o.frustumCulled) { const bs = o.boundingSphere !== undefined ? (o.boundingSphere || (o.computeBoundingSphere && (o.computeBoundingSphere(), o.boundingSphere))) : (o.geometry && (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)));
      if (bs) { _hxS.copy(bs).applyMatrix4(o.matrixWorld); _hxV.copy(_hxS.center).applyMatrix4(camera.matrixWorldInverse); behind = -_hxV.z - _hxS.radius > HBOX.zMax; } }
    if (behind) { if (o.layers.isEnabled(F)) o.layers.disable(F); off++; } else if (!o.layers.isEnabled(F)) o.layers.enable(F); }
  HBOX.off = off; }
function heroBoxCalc(roots) { if (!KL.boxCrop) { KL.heroBox = null; HBOX.zMax = 0; return; } _hxB.makeEmpty(); for (const r of roots) r.traverseVisible(hxAdd);
  if (_hxB.isEmpty()) { KL.heroBox = [-1, -1, -1, -1]; HBOX.zMax = 0; return; } _hxB.expandByScalar(HBOX.m); camera.updateMatrixWorld();
  let x0 = 1, y0 = 1, x1 = -1, y1 = -1, zM = 0; const a = _hxB.min, b = _hxB.max, nr = camera.near || .1;
  for (let i = 0; i < 8; i++) { _hxV.set(i & 1 ? b.x : a.x, i & 2 ? b.y : a.y, i & 4 ? b.z : a.z).applyMatrix4(camera.matrixWorldInverse); if (_hxV.z > -nr) { KL.heroBox = null; HBOX.zMax = 0; return; } zM = Math.max(zM, -_hxV.z);
    _hxV.applyMatrix4(camera.projectionMatrix); x0 = Math.min(x0, _hxV.x); y0 = Math.min(y0, _hxV.y); x1 = Math.max(x1, _hxV.x); y1 = Math.max(y1, _hxV.y); }
  const B = KL.heroBox && KL.heroBox.length === 4 ? KL.heroBox : (KL.heroBox = [0, 0, 0, 0]); B[0] = Math.max(-1, x0); B[1] = Math.max(-1, y0); B[2] = Math.min(1, x1); B[3] = Math.min(1, y1); HBOX.zMax = zM; HBOX.n++; }
setTimeout(() => { if (window.JAX) { window.JAX.HBOX = HBOX; window.JAX.postDraw = (sc) => postDraw(renderer, sc || scene, camera); window.JAX.hxBehind = () => hxBehind(); } /* (debug) one look frame, now: the box-crop A/B */ if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'PLAYER HI-RES BOX CROP: ' + (KL.boxCrop ? 'ON (her layer + the fx over her drawn only in her screen box)' : 'OFF (full-screen passes, as before)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); KL.boxCrop = !KL.boxCrop; l(); try { localStorage.setItem('santa.boxcrop', KL.boxCrop ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
function hiRoots() { const L = [GFROOT]; try { if (typeof HB !== 'undefined' && HB.g && HB.g.parent) L.push(HB.g); } catch (e) {} try { if (typeof DRN !== 'undefined') for (const D of DRN.list) if (!D.bot && !D.dead && D.m && D.m.parent) L.push(D.m); } catch (e) {} return L; }
function hiLayer0(o) { o.traverse(c => { if (!c.isLight) c.layers.set(0); }); }
function hiresTick() { if (!HIRES.act() || !HIRES.virt) { KL.hiK = 0; return; } const L = HIRES.L, k = HIRES.virt / HIRES.native(); if (k >= .999) { if (KL.hiK) { KL.hiK = 0; for (const o of HIRES.roots) hiLayer0(o); HIRES.roots.clear(); } return; } /* full res anyway: the plain path, her on layer 0 */ KL.heroLayer = L; KL.hiK = k;
  const now = hiRoots(); for (const o of HIRES.roots) if (!now.includes(o)) { hiLayer0(o); HIRES.roots.delete(o); }
  for (const r of now) { HIRES.roots.add(r); r.traverse(o => { if (o.isLight) o.layers.enable(L); else if (o.layers.mask !== 1 << L) o.layers.set(L); }); }
  try { heroBoxCalc(now); } catch (e) { KL.heroBox = null; }
  if ((HIRES.lt -= 1) <= 0) { HIRES.lt = 60; HIRES.lights.length = 0; scene.traverse(o => { if (o.isLight) HIRES.lights.push(o); }); }
  for (const l of HIRES.lights) { l.layers.enable(L); l.layers.enable(HIRES.FX); if (l.shadow && l.shadow.camera) l.shadow.camera.layers.enable(L); }
  /* (1645) the TRANSPARENT fx layer (look.js hiPass 3b): every 30 frames, each world object drawing a transparent material joins it (its own layer kept) */
  KL.fxLayer = HIRES.fx ? HIRES.FX : 0; if (HIRES.fx && (HIRES.ft -= 1) <= 0) { HIRES.ft = 30; const F = HIRES.FX; scene.traverse(o => { const u = o.userData, l0 = u.lm0 !== undefined && !o.layers.mask; if (!o.material || !(o.layers.isEnabled(0) || (l0 && (u.lm0 & 1)))) return; const ms = o.material; if (Array.isArray(ms) ? ms.some(hiFxMat) : hiFxMat(ms)) { if (l0) u.lm0 |= 1 << F; else { o.layers.enable(F); HBOX.fx.add(o); } /* (1761) an EMPTY instance pool (IM0: mask 0 till it holds something) gets the fx layer in its saved mask */ for (const m of [].concat(ms)) if (m && m.blending === THREE.AdditiveBlending) HIRES.addM.add(m); } }); } try { hxBehind(); } catch (e) {} /* (1997) FX BEHIND HER, every frame */ }
/* (1738, his: the hub's floating cubes / particles / hologram text looked BEHIND her with hi-res) a material that writes NO depth -- transparent, depthWrite off, or
   additive / custom blending (holograms, sprites, glows drawn in the opaque pass) -- leaves nothing for her depth test, so she was drawn over it: all of those
   ride the fx-over-her pass now, not only material.transparent */
/* (1758) in the fx-over-her pass an ADDITIVE material adds its colour but leaves the target's alpha alone (CustomBlending: SrcAlpha / One for colour, Zero / One
   for alpha): alpha there means 'covers her', and a glow's alpha had dimmed her behind it. Blending is draw state, not the program: nothing recompiles */
KL.fxPre = () => { for (const m of HIRES.addM) { if (m.blending !== THREE.AdditiveBlending) continue; m.userData._hb = 1; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor; m.blendEquationAlpha = THREE.AddEquation; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; } };
KL.fxPost = () => { for (const m of HIRES.addM) if (m.userData._hb) { m.userData._hb = 0; m.blending = THREE.AdditiveBlending; m.blendEquationAlpha = null; m.blendSrcAlpha = null; m.blendDstAlpha = null; } };
function hiFxMat(m) { return !!m && (m.transparent || m.depthWrite === false || (m.blending !== undefined && m.blending !== THREE.NormalBlending && m.blending !== THREE.NoBlending)); }
/* (2005, Colin: YES to a LOW DRAW BUDGET) on LOW (MEMSAFE.low) in the city, a governor holds the frame's draws near DBUD.budget: over it, a hide distance D pulls in
   from DBUD.far toward DBUD.near (DBUD.up a second), under DBUD.ok x the budget it lets D back out (DBUD.down a second). A chunk wholly beyond D (her camera to the
   chunk's nearest point, x / z) hides its block shards, its street + decor meshes and its prop meshes; the fog closes to D so they go into it, never pop. Enemies,
   hives, rails, the backdrop are never hidden. Shards come back by their own rule (count > 0), the rest only if this hid them. Perf LOOK: LOW DRAW BUDGET + its
   budget step. */
const DBUD = { on: (() => { try { return localStorage.getItem('santa.dbud') !== '0'; } catch (e) { return true; } })(), budget: (() => { try { return +localStorage.getItem('santa.dbudn') || 200; } catch (e) { return 200; } })(),
  far: 110, near: 48, up: 40, down: 18, ok: .85, D: 110, avg: 0, hid: new Set(), nH: 0, act: false };
function dbudLive() { return DBUD.on && MEMSAFE.low && !selecting && !(typeof CON !== 'undefined' && CON.on) && !(typeof ARN !== 'undefined' && ARN.on) && !(typeof CZ !== 'undefined' && CZ.on); }
function dbudSet(o, hide) { if (hide) { if (o.visible) { o.visible = false; DBUD.hid.add(o); } } else if (DBUD.hid.has(o)) { DBUD.hid.delete(o); o.visible = o.isInstancedMesh && o.userData.by ? o.count > 0 : true; } }
function dbudTick(calls, dt) { const live = dbudLive(); DBUD.act = live; DBUD.avg += (calls - DBUD.avg) * Math.min(1, dt * 4);
  if (live) { if (DBUD.avg > DBUD.budget) DBUD.D = Math.max(DBUD.near, DBUD.D - DBUD.up * dt); else if (DBUD.avg < DBUD.budget * DBUD.ok) DBUD.D = Math.min(DBUD.far, DBUD.D + DBUD.down * dt); } else DBUD.D = DBUD.far;
  const D = DBUD.D, cx = camera.position.x, cz = camera.position.z, cs = CH.size; let nH = 0;
  for (const ch of chunks.values()) { if (ch.skip) continue; const x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2, dx = Math.max(x0 - cx, 0, cx - (x0 + cs)), dz = Math.max(z0 - cz, 0, cz - (z0 + cs)), hide = live && D < DBUD.far && Math.hypot(dx, dz) > D;
    if (!hide && !ch.dbH) continue; ch.dbH = hide; if (hide) nH++;
    for (const m of ch.decor) dbudSet(m, hide); for (const b of ch.statics) if (b.m) dbudSet(b.m, hide);
    for (const M of SHARDS.values()) { const u = M.userData; if (!u.sk || u.face >= 0) continue; if (u.sqx === undefined) { const q = u.sk.split('|'); u.sqx = +q[q.length - 2]; u.sqz = +q[q.length - 1]; } if (u.sqx === ch.cx && u.sqz === ch.cz) { if (hide) dbudSet(M, true); else { DBUD.hid.delete(M); M.visible = M.count > 0; } } } }   /* (a shard that GREW while hidden is a new mesh: back by the count rule) */
  DBUD.nH = nH; if ((DBUD.gc = (DBUD.gc || 0) + 1) % 60 === 0) for (const o of DBUD.hid) if (!o.parent) DBUD.hid.delete(o); }
function dbudFog() { if (!DBUD.act || DBUD.D >= DBUD.far || !scene.fog) return; scene.fog.far = Math.min(scene.fog.far, DBUD.D); scene.fog.near = Math.min(scene.fog.near, DBUD.D * .45); }
setTimeout(() => { if (window.JAX) window.JAX.DBUD = DBUD; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'LOW DRAW BUDGET: ' + (DBUD.on ? 'ON (LOW: ' + DBUD.budget + ' draws; now ' + Math.round(DBUD.avg) + ', view ' + Math.round(DBUD.D) + ' m, ' + DBUD.nH + ' chunks in the fog' + (DBUD.act ? '' : ', idle here') + ')' : 'OFF'); l(); setInterval(l, 1000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DBUD.on = !DBUD.on; l(); try { localStorage.setItem('santa.dbud', DBUD.on ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b);
  if (typeof perfStep === 'function') perfStep('LOW DRAW BUDGET (draws)', () => DBUD.budget, v => { DBUD.budget = v; try { localStorage.setItem('santa.dbudn', v); } catch (e) {} }, 20, 120, 500, v => v + ' draws', 'LOOK'); }, 0);
function lookRender(sc, dt) { if (sc === scene) hiresTick();
  if (NEWOBJ.length) newObjPatch(sc);
  lookSweep -= dt; if (lookSweep <= 0) { lookSweep = .5; kSweep(sc); xraySweep(); for (const id in RECS) { const R = RECS[id], x = R.xray; if (x) x.visible = !selecting; if (R.scene && (selecting || R.xrayOn !== true)) { R.xrayOn = !selecting; R.scene.traverse(o => { if (o.userData.xray) o.visible = !selecting; }); } } /* (1218) the twin MESHES themselves: on the PLAY STORY ring (and every title screen) her x-ray still showed -- the hero build's material patch gave the twins a material other than rec.xray */ /* (1178) no X-RAY silhouette on the title: his soles dip under the chamber deck and showed as glowing blue feet */ if (SHMODE.chars) shadowSweep(); if (sc === scene) giSweep(sc); }
  // (heat pass) the GI field lies on the ground (its light fades with height over ~1.6 m): with her far above it -- the cube planet, 300 m up -- nothing
  // it lights is in view, so it is neither refilled nor sampled (uGiK 0 = every patched material skips its two texture reads); back down, it resumes
  const giUse = GI.on && Math.abs(player.pos.y - GI.U.uGiY.value) < 40; if (GI.on) GI.U.uGiK.value = giUse ? GI.K : 0;
  if (sc === scene && giUse) { giMap(dt); GI.run(); } // everything made since (chunks, rockets, characters) gets the patch
  if (!KL.on) { renderer.render(sc, camera); return; }
  if (sc === scene) try { dbudFog(); } catch (e) {}
  postDraw(renderer, sc, camera);
  if (sc === scene) try { dbudTick(renderer.info.render.calls, dt); } catch (e) {}
}
lookSet(LOOK.mode);

// THE TITLE MENU ROW (his concept, build 82): LOAD (nothing to load yet -- says so), SETTINGS (one card for the toggles that used to sit
// round the HUD: camera, right stick, invert, time, glow look, volume), EXTRAS (the building-kit gallery)
/* (792, his: "any test stuff -- a SANDBOX button on the start screen, all our sandboxes / test levels / new dynamics in there, so we can always find it")
   SANDBOXES: one row per test level. A new sandbox = one row here (id = its ?sb= / query, name, one line of what it is). */
const SANDBOXES = [
  { q: 'sb=jet', name: 'JET', d: 'the hover craft parked right in front of her: hold to get on; left stick = fly + turn, right thumb held = up (let go = sink), its x = strafe, push it up = guns; EXIT button to get off' },
  { q: 'sb=bike', name: 'MOTORCYCLE', d: 'the bike track: an oval with banked turns, quarter-pipes, a loop, crates to smash, golems' },
  { q: 'sb=hive', name: 'HIVE BASE', d: 'a wasp base: generators, the core, the lid' },
  { q: 'sb=shaft', name: 'SHAFT', d: 'the pitch-black shaft down to a buried generator (goggles)' },
  { q: 'sb=crane', name: 'CRANE', d: 'the tower crane + sky bridge' },
  { q: 'sb=orbit', name: 'GRAVITY ORBIT', d: 'the flat world + floating cubes with their own gravity' },
  { q: 'sb=beacon', name: 'SECTOR BEACON', d: 'clear the bases, take the crystal: the beacon lights up, READY to arm' },
  { q: 'sb=cubehive', name: 'CUBE HIVE', d: 'the centipede\'s floating cube hive over the city: pad, ports, finale' },
  { q: 'sb=rubik', name: 'RUBIK CUBE', d: 'a floating 3x3 cube: shoot stickers to recolour, lock a face, bomb its port' },
  { q: 'sb=puzzles', name: 'PUZZLES', d: 'the puzzle kit on the bare cube faces' },
  { q: 'zone=cube', name: 'CUBE ZONE', d: 'the cube planet prototype' },
  { q: 'sb=voxel', name: 'VOXEL MESHER', d: 'the voxel mesher test' },
  { q: 'sb=emp', name: 'EMP vs MISSILES', d: 'turrets fire homing rockets: hear the lock tone, EMP them at the last second (09e)' },
  { q: 'sb=grind', name: 'GRIND RAILS', d: 'the generated city with rails grown on every roof edge, ledge and cable: land on one to grind (07c)' },
  { q: 'sb=boombox', name: 'BOOMBOX', d: 'the deployable boombox kit on a turntable: every piece on its own pivot. perf MISC: BOOMBOX VIEW / TURNTABLE / PIECES (05s)' },
  { q: 'sb=armlab', name: 'ARM LAB', d: 'the assembly chamber robotic arms: rigged, IK, grab / place / weld (05r)' },
  { q: 'sb=construct', name: 'THE CONSTRUCT', d: 'slice 1: the white home hall -- hub tower + turning ring (walkable) + beam, 6 portal arches (empty frames), floating + hop cubes, galleries at 8 / 16 m. perf LOOK: CONSTRUCT ... (05za)' },
  { q: 'sb=arena', name: 'BALL ARENA', d: 'slice 1: the stadium (a skate-bowl curve all round, two goals, an energy dome) + the giant machine ball -- melee it, shoot it, rocket it, slam it, run into it; score = a stylized goal burst (05y)' },
  { q: 'sb=sewer', name: 'SEWERS', d: 'break the manhole, drop 13 m into the arched sewer: the water channel, the lamps, her head lamps, the lived-in junction + the crystal; the pad under the far hole pops her back up (01c)' },
  { q: 'sb=tunnel', name: 'TUNNELS', d: 'manholes into the underground: shoot the plug, drop in, walk the tunnel (01b)' },
  { q: 'sb=cubepaint', name: 'CUBE PAINT', d: '2v2 on the cube: walk = paint, close a loop = take what it holds, fill a face = it locks, lock their home face = they are out; see-through cube (12i)' },
  { q: 'sb=territory', name: 'TERRITORY', d: 'the DOMINATION test, step (a): the plus map (4 arms, a contested middle), the 8 m tile board, 4 colour teams vs bots, a 5 / 10 / 15 min clock (12h)' },
  { q: 'sb=chamber', name: 'ASSEMBLY CHAMBER', d: 'the start-screen set (title / locker / drops): ring, platform, beam, cables, consoles, holograms. perf LOOK: CHAMBER VIEW TITLE / WIDE / KIT (08e)', title: 1 },
];
// (874) the sandbox this page is (by its query), and a small label at the top in play -- "SANDBOX · NAME" (he forgets he's in one). Hidden on the title and in
// FILM MODE (body.film). QUIT TO TITLE from a sandbox: sbTitleUrl() -- the page without the sandbox query (a sandbox's world is built at boot)
const SBNOW = SANDBOXES.find(S => new RegExp('[?&]' + S.q.replace('=', '\\=') + '(&|$)').test(location.search)) || null;
function sbTitleUrl() { return SBNOW ? './index.html' : null; }
if (SBNOW) { const el = document.createElement('div'); el.id = 'sblabel'; el.innerHTML = '<i>SANDBOX</i>' + SBNOW.name; /* two short lines: it fits the top gap between the health frame and the minimap (~78 px on a phone), above the combo */ document.body.appendChild(el);
  const st = document.createElement('style'); st.textContent = '#sblabel { position: fixed; left: 50%; top: calc(env(safe-area-inset-top) + 3px); transform: translateX(-50%); z-index: 6; pointer-events: none; font: 800 8px/1.15 system-ui, sans-serif; letter-spacing: .12em; color: #bff8ff; opacity: .5; padding: 2px 7px 3px; text-align: center; max-width: 30vw; border-radius: 8px; background: rgba(20,24,40,.28); border: 1px solid rgba(160,240,255,.18); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #sblabel i { display: block; font-style: normal; font-size: 6.5px; letter-spacing: .3em; opacity: .75; } body.selecting #sblabel, body.film #sblabel { display: none; }'; document.head.appendChild(st);
  setInterval(() => { if (selecting) return; const vis = id => { const e = document.getElementById(id); if (!e || e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' ? r : null; };
    const L = vis('hudstack'), R = ['thudmap', 'mapframe', 'minimap'].map(vis).find(Boolean); const x = L && R && R.left > L.right ? (L.right + R.left) / 2 : innerWidth / 2; el.style.left = Math.round(x) + 'px'; }, 500); } /* centred in the real gap between the health frame and the map */
function sbOpen() { const box = document.getElementById('sandboxes'), list = document.getElementById('sblist'); if (!box) return;
  if (!list.childElementCount) for (const S of SANDBOXES) { const b = document.createElement('button'); b.className = 'sbx'; b.innerHTML = S.name + '<small>' + S.d + '</small>';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} navGo('./index.html?' + S.q + (S.title ? '' : '&go=1')); /* (08e) a title-set sandbox stays on the title */ /* (874) straight in: no title, no PLAY STORY */ }); list.appendChild(b); }
  if (!list.querySelector('.sbkit')) { const b = document.createElement('button'); b.className = 'sbx sbkit'; b.innerHTML = 'BUILDING KIT<small>the first-days block kit viewer (its own page): drag to turn, pinch to zoom; BACK returns to the title</small>';   /* (1720) the old EXTRAS / KIT, now a sandbox row */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} navGo('./kit.html'); }); list.appendChild(b); }
  box.classList.add('on'); try { mfUnfold(box.querySelector('.card')); } catch (e) {} } /* (1723) the list unfolds */
{ const c = document.getElementById('sbclose'), box = document.getElementById('sandboxes'), shut = () => { try { mfFoldOut(box.querySelector('.card')); } catch (e) {} box.classList.remove('on'); }; if (c) c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); shut(); });
  if (box) box.addEventListener('pointerdown', e => { if (e.target === box) shut(); }); }
{ const toast = document.getElementById('toast'); let tT = 0;
  const say = t => { toast.textContent = t; toast.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => toast.classList.remove('on'), 1600); };
  const card = document.getElementById('settings'), vol = document.getElementById('setvol');
  const sync = () => { const cur = { mshot: MSHOT.on ? '1' : '0', wallrun: WR.on ? '1' : '0', rstep: ROBOT.stepped ? '1' : '0', sling: SLING.mode, cam: camMode, ctrl: CTRL.mode, inv: CTRL.inv ? '1' : '0', time: TIME.mode, look: LOOK.mode === 'korajin' ? 'korajin' : 'raw' };
    for (const b of card.querySelectorAll('[data-s]')) b.classList.toggle('on', cur[b.dataset.s] === b.dataset.v); vol.value = VOL; };
  for (const b of document.querySelectorAll('#selmenu [data-m]')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); sfxSet('ui', .5, 1.1, 1.2);
    const m = b.dataset.m; if (m === 'load') say('NO SAVES YET'); else if (m === 'settings') { sync(); card.classList.add('on'); try { mfUnfold(card.querySelector('.card')); } catch (e) {} } else if (m === 'cube') navGo('./index.html?zone=cube&go=1'); /* (899) straight in, as the sandboxes */ /* (build 193) the cube planet prototype */ else if (m === 'extras') navGo('./kit.html'); else if (m === 'sandbox') sbOpen(); });
  for (const b of card.querySelectorAll('[data-s]')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); sfxSet('ui', .5, 1.05, 1.15);
    const v = b.dataset.v; ({ mshot: () => mshotSet(v === '1'), wallrun: () => wrSetOn(v === '1'), rstep: () => { ROBOT.stepped = v === '1'; try { localStorage.setItem('santa.rstep', v); } catch (e) {} }, sling: () => { SLING.mode = v; try { localStorage.setItem('santa.sling', v); } catch (e) {} }, cam: () => setCam(v), ctrl: () => setCtrl(v), inv: () => setInv(v === '1'), time: () => setTime(v), look: () => lookSet(v === 'korajin' ? 'korajin' : 'plain') })[b.dataset.s](); sync(); });
  vol.addEventListener('input', () => setVol(+vol.value));
  document.getElementById('setclose').addEventListener('pointerdown', e => { e.preventDefault(); try { mfFoldOut(card.querySelector('.card')); } catch (er) {} card.classList.remove('on'); });
  // (build 109) THE IN-GAME MENU: the same card, opened from the top bar while playing -- where the game's options collect from now on
  document.getElementById('menu').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); sfxSet('ui', .5, 1.1, 1.2); sync(); card.classList.add('on'); });
  card.addEventListener('pointerdown', e => { if (e.target === card) card.classList.remove('on'); }); }
const _hkM = new THREE.Matrix4(), _hkO = new THREE.Vector3(1, 1, 1);
const DBG = window.JAX = { aimDbg, ribStat, AIMUP, FLASH, muzzleFlash, muzzleFlashL, pistolL, STICK, grenades, throwGrenade, solidAt, AIMLIM, poseProbe, weapon, headYaw: () => headYawOff(RECS[charId], player.yaw), mtnInfo: () => mtnL.flatMap((g, li) => g.children.map(m => { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [li, +m.position.length().toFixed(0), +(b.max.x - b.min.x).toFixed(0), +(b.max.z - b.min.z).toFixed(0), +(b.max.y).toFixed(0)]; })), ARMS, dualAngles: () => dualAngles(), STAB, PROPS, GRIP, gripTune, gripFrame, GUNGRIP, bullets, pistolL, DUAL, FLOUR, gunTwirl, pistol, HOMING, rockets, dbgDual: () => ({ w: weapon(), wpn, swapT: player.swapT, swapTo: player.swapTo, W: WEAPONS.join() }), dbgPis: () => ({ vis: pistol.visible, home: pisHome && pisHome.name, hb: handBone() && handBone().name, L: pistolL.visible, kids: pistolL.children.length, isPis: isPis(), holdUp: player.holdUp, aim: player.aimNow }), HOL, ADS, quickNade, setCamYaw: v => { camYaw = v; }, camYawGet: () => camYaw, SABERM, STATIC, cellAt: (x, y, z) => cells.has(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))), hwKind, skyPads: () => skyPads, CHS: () => [...chunks.values()].map(c => [c.cx, c.cz, c.streets]), chunks, robotBits, get nadeTarget() { return nadeTarget; }, POWER, MECH2, hurtGolem, dropGreen, GREENS, SPARKS, wasps, WASP, waspHurt, dropCore, CAMAUTO, kasas, kbolts, KASA, spawnKasa, kasaHurt, robotFall, get CORES() { return CORES; }, JET, JETPK, ROBOANIM, STEPS, RECS, grenades, robotHurt, robots, MEL, golems, TPS, scene, renderer, player, camera, input, keys, pads, mouse, get model() { return model; }, get selecting() { return selecting; },
  swapTo: i => swapTo(i), get weapon() { return weapon(); }, pistol, FAM, cells, nade(k, x, z) { const g = groundUnder(x, z, 40); throwGrenade(new THREE.Vector3(x, g + .3, z), new THREE.Vector3(0, 0, 0), k); grenades.at(-1).fuse = .05; }, get act() { return act; }, get W() { return W; },
  LSU, LOOKU, KL, boom(x, y, z) { explode(new THREE.Vector3(x, y, z), 3.2, 1.35, 1, true); },
  play() { document.getElementById('selplay').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }, camHook: null, dt: 0, THREE };
Object.assign(window.JAX, { flyers, fbombs, FLYER, flyerShot, flyerHurt, spawnFlyer(x, z) { const P = player, a = P.yaw; return spawnFlyer(x ?? P.pos.x + Math.sin(a) * 6, z ?? P.pos.z + Math.cos(a) * 6); } }); // (build 206) debug: a flyer 6 m ahead of her
Object.assign(window.JAX, { WARMUP, CUPL, SYS, wuHero, launcherObj: () => launcher, rpgGripL: () => RPG.gripL, rpgGripR: () => RPG.gripR, gunSpotObj: () => gunSpot, lampMountNow: () => lampMount(), gunAssistK, GUNS, LOAD, LOOT, longGun, HEFT, heftK, weaponNow: () => weapon(), gunMountStat, OH, SASH, PLOAD, TSW, GUNMOUNT, GUNPTS, armAuto, ARMAUTO, armSpread, setWeapon, WEAPONS, TGA, GRIP, DREADY, renderer, scene, stage }); // (debug) the per-hero arm spread + the gun pick, for the headless gun / clearance checks
Object.assign(window.JAX, { dance: () => ({ rec: RECS[charId], skClone, TQ, W, act, JIG, JIGS, jigCue, player, DANCE, DANCEB, hiveToast, jigThreat, danceArms, TW: typeof TW !== 'undefined' ? TW : null, HVSW: typeof HVSW !== 'undefined' ? HVSW : null, hvarList: typeof hvarList !== 'undefined' ? hvarList : null, hvarPick: typeof hvarPick !== 'undefined' ? hvarPick : null, selVarId: typeof selVarId !== 'undefined' ? selVarId : null, CHARS_ALL: typeof CHARS_ALL !== 'undefined' ? CHARS_ALL : null, TGA: typeof TGA !== 'undefined' ? TGA : null, TBOT: typeof TBOT !== 'undefined' ? TBOT : null, TSW: typeof TSW !== 'undefined' ? TSW : null, selStep, menuShot, FLOW: typeof FLOW !== 'undefined' ? FLOW : null, flowSelect: typeof flowSelect !== 'undefined' ? flowSelect : null, selConfirm: typeof selConfirm !== 'undefined' ? selConfirm : null, MOUTH: typeof MOUTH !== 'undefined' ? MOUTH : null, mouthBuild: typeof mouthBuild !== 'undefined' ? mouthBuild : null, RECS, CHARS, stage, heroSil, loadChar, RING: typeof RING !== 'undefined' ? RING : null, HEROMEM: typeof HEROMEM !== 'undefined' ? HEROMEM : null, selIdx: () => selIdx, camera, gripFrame, PISTOL, renderer, PERF }) }); // (769, debug) the dance / jigs
// WHAT IS THIS? (build 273, his: "we still never fixed those little black lines in the background -- I'm pretty sure they're coming from an object
// back there"): a perf-panel button arms ONE tap; that tap (eaten, it doesn't shoot or turn) raycasts a small fan of rays round the pixel through
// EVERYTHING in the scene (hidden objects too -- raycasting ignores .visible) and lists the nearest hits: name / type, parents, material, colour,
// distance, whether it is shown. Tap a black dash, read the culprit off the panel.
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); b.textContent = 'WHAT IS THIS? (tap it)'; row.insertBefore(b, row.firstChild); let armed = false;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); armed = true; b.textContent = 'NOW TAP THE THING ON SCREEN'; });
    const rc = new THREE.Raycaster(); rc.params.Line.threshold = 1.5; rc.params.Points.threshold = 1.5; rc.far = 2000; const nd = new THREE.Vector2();
    const desc = o => { const m = [].concat(o.material || [])[0]; const nm = o.name || o.type; let p = o.parent, chain = []; for (let k = 0; k < 3 && p && p !== scene; k++, p = p.parent) chain.push(p.name || p.type);
      let shown = true; for (let q = o; q; q = q.parent) if (!q.visible) { shown = false; break; }
      const col = m && m.color ? '#' + m.color.getHexString() : (m && m.uniforms && m.uniforms.uCol ? '#' + m.uniforms.uCol.value.getHexString() : '');
      return `${nm}${chain.length ? ' < ' + chain.join(' < ') : ''} · ${m ? m.type : 'no mat'} ${col}${m && m.transparent ? ' op' + (+m.opacity).toFixed(2) : ''}${shown ? '' : ' · HIDDEN'}`; };
    addEventListener('pointerdown', e => { if (!armed || e.target === b) return; armed = false; e.preventDefault(); e.stopPropagation(); b.textContent = 'WHAT IS THIS? (tap it)';
      const seen = new Map();
      for (const [dx, dy] of [[0, 0], [-6, 0], [6, 0], [0, -6], [0, 6], [-12, 0], [12, 0], [0, -3], [0, 3]]) {
        nd.set(((e.clientX + dx) / innerWidth) * 2 - 1, -((e.clientY + dy) / innerHeight) * 2 + 1); rc.setFromCamera(nd, camera);
        for (const h of rc.intersectObject(scene, true)) { const k = h.object.uuid; if (!seen.has(k) || seen.get(k).distance > h.distance) seen.set(k, h); } }
      const hits = [...seen.values()].sort((a, c) => a.distance - c.distance).slice(0, 6);
      const txt = hits.length ? hits.map(h => `${h.distance.toFixed(0)} m · ${desc(h.object)}`).join('<br>') : 'nothing in the scene there (so it is the sky / a post effect / the page)';
      console.log('[what is this]', hits.map(h => [h.distance, h.object]));
      if (PERF.el) { PERF.el.innerHTML = '<b>WHAT IS THIS?</b><br>' + txt; PERF.hold = 20000; } }, true); } }

// GOD MODE switch (perf panel): no damage + infinite ammo; turning it on also tops every gun up.
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); const lbl = () => b.textContent = 'GOD MODE ' + (GOD.on ? 'ON (no damage, infinite ammo)' : 'OFF'); lbl(); row.insertBefore(b, row.firstChild);
    const fill = () => { if (GOD.on && typeof AMMO !== 'undefined') { for (const g in AMMO) AMMO[g] = Math.max(AMMO[g], AMMO_MAX[g]); try { ammoHud(); } catch (e) {} } };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GOD.on = !GOD.on; try { localStorage.setItem('santa.god', GOD.on ? '1' : '0'); } catch (e) {} lbl(); fill(); });
    setTimeout(fill, 0); } }

// ENEMIES ON / OFF (his: "a little toggle to turn enemies on and off -- they're going berserk while I debug; it'd help diagnose draw calls and
// shaders too"): OFF freezes every enemy (no AI, no shots, no hive spawning) and hides their bodies; the centipede uses its own switch's hide.
// ON shows them again where they stood. Remembered on the phone (santa.enemies).
function enemyHide() { for (const G of golems) if (G.m && G.m.visible) G.m.visible = false; }
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); const lbl = () => b.textContent = 'ENEMIES ' + (ENEMY.on ? 'ON' : 'OFF (frozen + hidden)'); lbl(); row.insertBefore(b, row.firstChild);
    const apply = () => { if (ENEMY.on) { for (const G of golems) if (G.m && G.alive) G.m.visible = true; } else enemyHide();
      try { if (typeof cenSetOn === 'function') cenSetOn(ENEMY.on ? ENEMY.cen : false); } catch (e) {} };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (ENEMY.on) { try { ENEMY.cen = CEN.on; } catch (e) {} } ENEMY.on = !ENEMY.on;
      try { localStorage.setItem('santa.enemies', ENEMY.on ? '1' : '0'); } catch (e) {} lbl(); apply(); });
    setTimeout(() => { if (!ENEMY.on) apply(); }, 0); } }

// SKY switches (perf panel): which painted panorama, and its turn (45-degree steps) -- both reload the page's sky on the next boot (a quick tap = reload).
{ const row = document.querySelector('#perf .prow');
  if (row) { const keys = Object.keys(SKYS);
    let skyNow = SKYPICK; const b = document.createElement('button'), bl = () => b.textContent = 'SKY ' + skyNow + ' (tap = next, live)'; bl(); row.insertBefore(b, row.firstChild);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const n = keys[(keys.indexOf(skyNow) + 1) % keys.length]; skyNow = n;   /* (Dec 16) LIVE: no reload (00_core skyLoad) */
      try { localStorage.setItem('santa.skypick2', n); localStorage.removeItem('santa.skyturn'); } catch (e) {} skyLoad(SKYS[n], n === 'NEBULA MOON' ? -135 * Math.PI / 180 : null); bl(); });
    const nxt = BACKDROPS[(BACKDROPS.indexOf(BACKDROP) + 1) % BACKDROPS.length], bd = document.createElement('button'); bd.textContent = 'BACKDROP: ' + BACKDROP + ' (tap = ' + nxt + ', reloads)'; row.insertBefore(bd, b.nextSibling);
    bd.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.backdrop2', nxt); } catch (e) {} location.reload(); });
    { const sk = document.createElement('button'); sk.textContent = 'SKYLINE: ' + SKYLINE + (SKYLINE === 'CYBER' ? ' (black towers + squid; tap = MOUNTAINS, the old, reloads)' : ' (old; BACKDROP picks which -- tap = CYBER, reloads)'); row.insertBefore(sk, b.nextSibling); /* (1262) */
      sk.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.skyline', SKYLINE === 'CYBER' ? 'MOUNTAINS' : 'CYBER'); } catch (e) {} location.reload(); }); }
    const t = document.createElement('button'); t.textContent = 'SKY TURN ' + Math.round(SKY.turn * 180 / Math.PI) + ' deg (tap = +45)'; row.insertBefore(t, b.nextSibling);
    t.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKY.turn += Math.PI / 4; scene.backgroundRotation.y = SKY.turn; scene.environmentRotation.y = SKY.turn;
      try { localStorage.setItem('santa.skyturn', String(SKY.turn)); } catch (e) {} t.textContent = 'SKY TURN ' + Math.round(SKY.turn * 180 / Math.PI) + ' deg (tap = +45)'; }); } }

// CUBE FLOAT on the perf panel (his: "don't have it floating in the cube zone either -- everything goes in the debug menu")
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); row.appendChild(b); CZ.floatBtn = b; b.textContent = 'CUBE FLOAT ' + CZ.float;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const K = Object.keys(CZFLOAT); czFloat(K[(K.indexOf(CZ.float) + 1) % K.length]); b.textContent = 'CUBE FLOAT ' + CZ.float; }); } }

// SWORD SOUND A/B (perf panel, build 326): NEW = the material impacts (stone SMASH / metal CLANG / rubble crunch / robot smash / flesh thwack, 06 sfxImpact);
// OLD = the hiss + tink + pinged stone chips it made before. Remembered on the phone (santa.swsnd).
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); const lbl = () => b.textContent = 'SWORD SOUND ' + (SWSND.on ? 'NEW (by material)' : 'OLD (tink)'); lbl(); row.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SWSND.on = !SWSND.on; try { localStorage.setItem('santa.swsnd', SWSND.on ? '1' : '0'); } catch (e) {} lbl();
      audio(); if (SWSND.on) sfxImpact(['stone', 'metal', 'rubble', 'robot'][Math.floor(Math.random() * 4)], false); }); } }

// RELOAD SOUND (perf panel, build 377): plays the held gun's reload -- the sounds are ready, the game has no reload mechanic yet (Colin: auto-reload or a button?)
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); b.textContent = 'RELOAD SOUND (held gun)'; row.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); const d = sfxReload(weapon()); b.textContent = d ? 'RELOAD SOUND ' + weapon() + ' ' + d.toFixed(1) + ' s' : 'RELOAD SOUND (no reload for ' + weapon() + ')'; }); } }

// SLIDE SOUND A/B (perf panel, build 388): NEW = the plasma grind (ignite + loop + tail + material impacts), OLD = the whoosh + metal crackle. Remembered (santa.slsnd).
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); const lbl = () => b.textContent = 'SLIDE SOUND ' + (SLSND.on ? 'NEW (plasma grind)' : 'OLD (whoosh + crackle)'); lbl(); row.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLSND.on = !SLSND.on; try { localStorage.setItem('santa.slsnd', SLSND.on ? '1' : '0'); } catch (er) {} lbl(); }); } }

// VOLT SOUND A/B (perf panel, build 389): NEW = the casino payout (coin + bell ching on the ladder, a payout every 5th, a ka-ching tally), OLD = the 376 coin ping. (santa.vsnd)
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); const lbl = () => b.textContent = 'VOLT SOUND ' + (VSND.on ? 'NEW (casino payout)' : 'OLD (coin ping)'); lbl(); row.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VSND.on = !VSND.on; try { localStorage.setItem('santa.vsnd', VSND.on ? '1' : '0'); } catch (er) {} lbl(); audio(); sfxVolt(); }); } }

// HURT SOUNDS audition (perf panel, build 449): each tap plays the next -- light grunt, heavy grunt, K.O., READY GO, heartbeat on / off
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); const L = ['light grunt', 'heavy grunt', 'K.O.', 'READY GO', 'heartbeat ON', 'heartbeat OFF']; let i = 0; b.textContent = 'HURT SOUNDS (test): ' + L[0]; row.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); HURTSND.t = -9;
      [() => sfxHurt(1), () => sfxHurt(5), () => sfxDown(), () => sfxReadyGo(), () => sfxLowHp(true, .8), () => sfxLowHp(false)][i](); i = (i + 1) % L.length; b.textContent = 'HURT SOUNDS (test): ' + L[i]; }); } }

// BUILD-IN SOUND (perf panel > AUDIO, build 524): SOFT = the muffled stone thock as blocks rain back into place (throttled, fades with distance); OFF = silent. (santa.bisnd)
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'BUILD-IN SOUND: ' + (BISND.on ? 'SOFT' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BISND.on = !BISND.on; try { localStorage.setItem('santa.bisnd', BISND.on ? '1' : '0'); } catch (er) {} lbl(); });
  perfRow('AUDIO', b); }

// FOOT JET SOUND (perf panel > AUDIO, build 531; a warm thruster loop since 731): ON = the boots' loop while they fire (06 sfxFootJet); OFF = silent. (santa.fjsnd)
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'FOOT JET SOUND: ' + (FJSND.on ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FJSND.on = !FJSND.on; try { localStorage.setItem('santa.fjsnd', FJSND.on ? '1' : '0'); } catch (er) {} lbl(); if (!FJSND.on) sfxFootJet(0); });
  perfRow('AUDIO', b); }
// FOOT JET preview (perf panel > AUDIO, build 731): ~2.4 s of the boots -- a hover hang (low thrust), a ramp up to a dash, then the cut-off fade
{ const b = document.createElement('button'); b.textContent = 'FOOT JET SOUND (preview)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); const on = FJSND.on; FJSND.on = true; const t0 = performance.now();
    const iv = setInterval(() => { const u = (performance.now() - t0) / 1000; if (u > 2.4) { clearInterval(iv); sfxFootJet(0); FJSND.on = on; return; }
      sfxFootJet(u < 1 ? .3 : Math.min(1, .3 + (u - 1) * 1.2), u > 1.3 && u < 2 ? 5 : 0); }, 33); });
  perfRow('AUDIO', b); }

// MELEE VOICE (perf panel > AUDIO, build 564): ON = her kiai / effort voice on smash attacks, swings, the slam, the slide, the lip pop (06 sfxMeleeVoice); OFF = silent. (santa.mvsnd)
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'MELEE VOICE: ' + (MVSND.on ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MVSND.on = !MVSND.on; try { localStorage.setItem('santa.mvsnd', MVSND.on ? '1' : '0'); } catch (er) {} lbl(); });
  perfRow('AUDIO', b); }

// VOICE SET (perf panel > AUDIO, build 648; 870 + BRUTE; 914 + CUTE): whose voice the hero uses -- AUTO (per hero, the roster's def.voice: CYANIDE / CUTE (PINK) /
// BRUTE (NEW HERO) / ROBOT (ROBOTHEAD, ROACH) / PEACHES / YELLOW / MALE, 06 heroVoice) or forced
// to one profile to audition it, or OFF (no voice lines at all). Each tap plays a sample kiai in the voice it lands on. (santa.voice)
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'VOICE SET: ' + VOICE.force.toUpperCase() + (VOICE.force === 'auto' ? ' (' + heroVoice().toUpperCase() + ')' : ''); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VOICE.force = VOICE.modes[(VOICE.modes.indexOf(VOICE.force) + 1) % VOICE.modes.length];
    try { localStorage.setItem('santa.voice', VOICE.force); } catch (er) {} lbl(); audio(); voicePlay(heroVoice() === 'brute' ? 'big' : 'kiai', .5); });
  perfRow('AUDIO', b); setInterval(() => { if (VOICE.force === 'auto') lbl(); }, 2000); }
// VOICE TEST (build 917): each tap plays the NEXT voice slot of the current VOICE SET (the label names it), to audition a whole set:
// kiai, big, light, jump, djump, land, hurtl, hurth, down, pickup, taunt. A slot the set lacks says '(none)'.
{ const b = document.createElement('button'), SL = ['kiai', 'big', 'light', 'jump', 'djump', 'land', 'hurtl', 'hurth', 'down', 'pickup', 'taunt']; let i = -1;
  b.textContent = 'VOICE TEST: TAP';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); i = (i + 1) % SL.length; const ok = voicePlay(SL[i], .6);
    b.textContent = 'VOICE TEST: ' + heroVoice().toUpperCase() + ' ' + SL[i].toUpperCase() + (ok ? '' : ' (none)'); });
  perfRow('AUDIO', b); }
// VO (build 1037, docs/VOICE_LINES.md): ELEVENLABS = the pre-recorded lines (audio/vo/, 06 VO) first, OLD = the recorded grunt sets + the Piper callouts (santa.vo).
// VO AUDITION: each tap plays the NEXT line -- the announcer's, then the current hero's -- with its id on the label (VO AUDITION < goes back one).
{ const b = document.createElement('button'), lb = () => b.textContent = 'VO: ' + (VO.on ? 'ELEVENLABS' : 'OLD (GRUNT SETS + PIPER)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VO.on = !VO.on; try { localStorage.setItem('santa.vo', VO.on ? 'el' : 'old'); } catch (er) {} lb(); audio(); if (VO.on) { voLoad('ann'); voLoad(voKey()); } });
  perfRow('AUDIO', b); }
{ const b = document.createElement('button'), back = document.createElement('button'); let i = -1, lastK = null;
  const list = () => { const k = voKey(); return (k && VO_AUD[k] ? VO_AUD[k].map(a => 'vo_audition/' + a) : []).concat(voIds('ann'), k ? voIds(k) : []); }; /* a hero's casting auditions first */
  const go = d => { audio(); if (!VO.aud) { VO.aud = true; try { const k = voKey(); delete VO.loaded[k]; delete VO.loaded[k + ':p']; } catch (e) {} } /* (1430) the auditions load only from here */ voLoad('ann'); voLoad(voKey()); const L = list(); if (voKey() !== lastK) { lastK = voKey(); i = d > 0 ? -1 : 0; } i = (i + d + L.length) % L.length; const id = L[i];
    const ok = voOne(id, .9); b.textContent = 'VO AUDITION ' + (i + 1) + '/' + L.length + ': ' + id + (ok ? '' : ' (loading)'); };
  b.textContent = 'VO AUDITION: TAP'; back.textContent = 'VO AUDITION <';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); go(1); }); back.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); go(-1); });
  perfRow('AUDIO', b); perfRow('AUDIO', back); }
// REAL SFX (1808+, 06 REAL): per group, NEW = real CC0 recordings / OLD = the synth. A tap on NEW previews the group.
{ const PV = { pickup: () => sfxSet('powerup', .55, .98, 1.02), skate: () => skPreview(), pad: () => padRealPreview(), ball: () => { sfxBall('hit', 4, null); setTimeout(() => sfxBall('hit', 12, null), 450); setTimeout(() => sfxBall('hit', 24, null), 950); } };
  for (const g of Object.keys(REAL)) { if (!PV[g] && !(REAL.preview && REAL.preview[g])) continue; const b = document.createElement('button'), lb = () => b.textContent = 'REAL SFX ' + g.toUpperCase() + ': ' + (REAL[g] ? 'NEW (recorded)' : 'OLD (synth)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); REAL[g] = !REAL[g]; try { localStorage.setItem('santa.real.' + g, REAL[g] ? 'NEW' : 'OLD'); } catch (er) {} lb(); audio(); try { (PV[g] || REAL.preview[g])(); } catch (er) {} }); perfRow('AUDIO', b); } }
// LOCAL HEARING (06 SFXW / ECHAT, 04b FLYPING): SFX FALLOFF, SFX VOICE CAP, ENEMY CHATTER, BOMBER PING -- each with its live counters.
{ const R = [['SFX FALLOFF', () => SFXW.fall, v => SFXW.fall = v, 'santa.sfxfall', ['ON', 'OFF'], () => 'full < ' + SFXW.near + ' m, gone ' + SFXW.far + ' m (big ' + SFXW.farBig + ' m); silenced ' + SFXW.fellN],
    ['SFX VOICE CAP', () => SFXW.cap, v => SFXW.cap = v, 'santa.sfxcap', ['ON', 'OFF'], () => SFXW.same + ' same / ' + SFXW.total + ' total; dropped ' + SFXW.capN + ', now ' + SFXW.live.length],
    ['ENEMY CHATTER', () => ECHAT.on, v => ECHAT.on = v, 'santa.echat', ['QUIET', 'OLD'], () => 'alert + < ' + ECHAT.near + ' m only, x' + ECHAT.k],
    ['BOMBER PING', () => FLYPING.on, v => FLYPING.on = v, 'santa.flyping', ['RARE', 'OLD'], () => 'per bomber ' + FLYPING.per + ' s, all ' + FLYPING.gap + ' s; played ' + FLYPING.n + ', cut ' + FLYPING.cut]];
  for (const [nm, get, set, key, L, info] of R) { const b = document.createElement('button'), lb = () => b.textContent = nm + ': ' + (get() ? L[0] + ' (' + info() + ')' : L[1]); lb(); setInterval(lb, 2000);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(!get()); try { localStorage.setItem(key, get() ? L[0] : L[1]); } catch (er) {} lb(); }); perfRow('AUDIO', b); } }
// MECHANICAL KIT (06 MECH / SFX.mech): a switch per cue group (a tap previews it), THUNDER ON ARRIVAL (06 THUNA), LOCKED SOUNDS (06 LATEQ).
{ const PV = { lift: () => { SFX.mech.liftUp(); setTimeout(() => SFX.mech.liftDown(), 3000); }, conv: () => { SFX.mech.convStart(); setTimeout(() => SFX.mech.convLoop(true), 1500); setTimeout(() => SFX.mech.convStop(), 4500); }, lever: () => SFX.mech.lever(), servo: () => { SFX.mech.servo(); setTimeout(() => SFX.mech.servo(), 800); setTimeout(() => SFX.mech.servo(), 1600); } },
    NM = { lift: 'LIFT', conv: 'CONVEYOR', lever: 'LEVER', servo: 'SERVO' };
  for (const k of Object.keys(NM)) { const b = document.createElement('button'), lb = () => b.textContent = 'MECH ' + NM[k] + ': ' + (MECH.g[k] ? 'ON' : 'OFF (old sounds)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MECH.g[k] = !MECH.g[k]; try { localStorage.setItem('santa.mech.' + k, MECH.g[k] ? 'ON' : 'OFF'); } catch (er) {} lb(); audio(); if (MECH.g[k]) try { PV[k](); } catch (er) {} }); perfRow('AUDIO', b); }
  const t = document.createElement('button'), lt = () => t.textContent = 'THUNDER ON ARRIVAL: ' + (THUNA.on ? 'ON (old)' : 'OFF (none in the first ' + THUNA.quiet + ' s; held ' + THUNA.held + ')'); lt(); setInterval(lt, 2000);
  t.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); THUNA.on = !THUNA.on; try { localStorage.setItem('santa.thunarr', THUNA.on ? 'ON' : 'OFF'); } catch (er) {} lt(); }); perfRow('AUDIO', t);
  const q = document.createElement('button'), lq = () => q.textContent = 'LOCKED SOUNDS: ' + (LATEQ.on ? 'DROP (none banked for the unlock; dropped ' + LATEQ.n + (LATEQ.last ? ', last ' + LATEQ.last : '') + ')' : 'OLD (banked, all play on the unlock)'); lq(); setInterval(lq, 2000);
  q.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LATEQ.on = !LATEQ.on; try { localStorage.setItem('santa.lateq', LATEQ.on ? 'DROP' : 'OLD'); } catch (er) {} lq(); }); perfRow('AUDIO', q); }
// FIRST TAP (00 FTU): ON = while this page's audio has never run, the first touch / key only unlocks audio (no jump, no button). The label shows what this
// page's browser allowed at load (the gesture carry-over probe, 06) and the locked-cue queue (06 SNDQ).
{ const b = document.createElement('button'), lb = () => b.textContent = 'FIRST TAP: UNLOCK ONLY ' + (FTU.on ? 'ON' : 'OFF') + ' -- this page: ' + (FTU.boot || '...') + '; eaten ' + FTU.n + '; cues ' + CUEQ.played + ' played / ' + CUEQ.dropped + ' dropped' + (CUEQ.last ? ' (' + CUEQ.last + ')' : ''); lb(); setInterval(lb, 1000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FTU.on = !FTU.on; try { localStorage.setItem('santa.ftu', FTU.on ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('AUDIO', b); }
// ENEMY BEEPS (04b BEEPQ): QUIET = the enemy tells are a soft wood tok, rate-limited, never per step / blink; OLD = the tonal beeps. A tap previews.
{ const b = document.createElement('button'), lb = () => b.textContent = 'ENEMY BEEPS: ' + (BEEPQ.on ? 'QUIET (a soft tok, rare)' : 'OLD (tonal beeps)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BEEPQ.on = !BEEPQ.on; try { localStorage.setItem('santa.beepq', BEEPQ.on ? 'QUIET' : 'OLD'); } catch (er) {} lb(); audio(); BEEPQ.last = -9; try { flyBeep(player.pos, 700, .12); } catch (er) {} }); perfRow('AUDIO', b); }
// GOAL SOUND (1805, 06 GOALSND): the arena goal. BOOM = a reversed-explosion build + a real CC0 explosion boom; OLD = the synth stinger. A tap previews it.
{ const b = document.createElement('button'), lb = () => b.textContent = 'GOAL SOUND: ' + (GOALSND.boom ? 'BOOM (build-up + real explosion)' : 'OLD'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GOALSND.boom = !GOALSND.boom; try { localStorage.setItem('santa.goalsnd', GOALSND.boom ? 'BOOM' : 'OLD'); } catch (er) {} lb(); audio(); if (GOALSND.boom) sfxGoalBoom(); }); perfRow('AUDIO', b); }
// HUB GREETING (1783, 06 HUBG): in the Construct hub the announcer's welcome ("Home is where the havoc is.", per-hero table) instead of READY... GO. A tap previews it.
{ const b = document.createElement('button'), lb = () => b.textContent = 'HUB GREETING: ' + (HUBG.on ? 'ON' : 'OFF (READY... GO)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HUBG.on = !HUBG.on; try { localStorage.setItem('santa.hubg', HUBG.on ? '1' : '0'); } catch (er) {} lb(); audio(); if (HUBG.on) { voLoad('ann'); setTimeout(() => voOne(HUBG.map.default[0], .95), 300); setTimeout(() => voOne(HUBG.map.default[1], .95), 3300); } }); perfRow('AUDIO', b); }
// PAD SOUND (1726, 06 PADSND): the Construct hub's pressure plates. MECH = heavy plate sink + latch clunk + tink, soft reversed release, a subtle hum on arm; OLD = the zap set. A tap previews press -> release.
{ const b = document.createElement('button'), lb = () => b.textContent = 'PAD SOUND: ' + (PADSND.mech ? 'MECH (plate + latch clunk + tink)' : 'OLD'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PADSND.mech = !PADSND.mech; try { localStorage.setItem('santa.padsnd', PADSND.mech ? 'MECH' : 'OLD'); } catch (er) {} lb(); audio(); if (PADSND.mech) { padMechArm(); padMechPress(); setTimeout(padMechRelease, 1100); } }); perfRow('AUDIO', b); }
// SKATE ROLL (1666, 06 SKSND): the skates' rolling voice (whir + rumble + hiss by speed, skid on carves, wall whoosh, landing clack).
{ const b = document.createElement('button'), lb = () => b.textContent = 'SKATE ROLL: ' + (SKSND.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKSND.on = !SKSND.on; try { localStorage.setItem('santa.skroll', SKSND.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('AUDIO', b);
  perfStep('SKATE ROLL VOL', () => SKSND.vol, v => { SKSND.vol = v; try { localStorage.setItem('santa.skrollv', String(v)); } catch (e) {} }, .1, 0, 2, v => v.toFixed(1), 'AUDIO'); }
// LOCK CLICK (1623, 06 LOCKCLK): the ready click of the press-and-release guns (sniper / pistols / shotgun / homing / rocket). A tap previews sniper -> rocket.
{ const b = document.createElement('button'), lb = () => b.textContent = 'LOCK CLICK: ' + (LOCKCLK.on ? 'ON (ready click: sniper bright ... rocket clunk)' : 'OFF'); lb();
  const demo = () => { audio(); ['rifle', 'pistol', 'shotgun', 'homing', 'rpg'].forEach((w, i) => setTimeout(() => sfxLockClick(w), i * 450)); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LOCKCLK.on = !LOCKCLK.on; try { localStorage.setItem('santa.lockclk', LOCKCLK.on ? '1' : '0'); } catch (er) {} lb(); if (LOCKCLK.on) demo(); }); perfRow('AUDIO', b);
  perfStep('LOCK CLICK VOL', () => LOCKCLK.vol, v => { LOCKCLK.vol = v; try { localStorage.setItem('santa.lockclkv', String(v)); } catch (e) {} if (LOCKCLK.on) demo(); }, .1, 0, 2, v => v.toFixed(1), 'AUDIO'); }
// BALL SOUND (1571, 06 BALLSND): the arena ball's synth set (touch / medium / hard by impact speed, the bullet ping, the bounces). Each tap previews the three tiers. (santa.ballsnd, santa.ballv)
{ const b = document.createElement('button'), lb = () => b.textContent = 'BALL SOUND: ' + (BALLSND.on ? 'NEW (touch / kick / smash + ping + bounce)' : 'OLD (stone / body / crash)'); lb();
  const demo = () => { audio(); [[4, 0], [12, 350], [26, 750], [0, 1250]].forEach(([v, ms]) => setTimeout(() => { BALLSND.last = {}; sfxBall(ms === 1250 ? 'shot' : 'hit', v, null); }, ms)); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BALLSND.on = !BALLSND.on; try { localStorage.setItem('santa.ballsnd', BALLSND.on ? 'NEW' : 'OLD'); } catch (er) {} lb(); if (BALLSND.on) demo(); }); perfRow('AUDIO', b);
  perfStep('BALL SOUND VOL', () => BALLSND.vol, v => { BALLSND.vol = v; try { localStorage.setItem('santa.ballv', String(v)); } catch (e) {} if (BALLSND.on) demo(); }, .1, 0, 2, v => v.toFixed(1), 'AUDIO'); }
// CHARGE CLICK (1481, 06 CCLK): the slam charge's FULL cue. NEW = the movie revolver 'ka-CHUNK' (fc_cock), OLD = the 1418 click. Each tap previews it.
{ const b = document.createElement('button'), lb = () => b.textContent = 'CHARGE CLICK: ' + CCLK.mode + (CCLK.mode === 'NEW' ? ' (hammer + ratchet + ka-CHUNK)' : ' (1418 click)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CCLK.mode = CCLK.mode === 'NEW' ? 'OLD' : 'NEW'; try { localStorage.setItem('santa.cclk', CCLK.mode); } catch (er) {} lb(); audio(); if (CCLK.mode === 'NEW') sfxChargeClick(); else sfxSet('fc_revolver', SLAMCUE.vol, .99, 1.01); }); perfRow('PLAYER & MOVES', b); }
perfStep('CHARGE CLICK VOL', () => CCLK.vol, v => { CCLK.vol = v; try { localStorage.setItem('santa.cclkv', String(v)); } catch (e) {} try { audio(); sfxChargeClick(); } catch (e) {} }, .1, 0, 2, v => v.toFixed(1));
// FULL-CHARGE CLINK (build 1059, 06 FCLINK): the 'ting' at the instant a held charge is full (rising rocket / uppercut, slingshot bomb). Each tap previews it. (santa.fcclink)
{ const b = document.createElement('button'), lb = () => b.textContent = 'FULL-CHARGE CLINK: ' + (FCLINK.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FCLINK.on = !FCLINK.on; try { localStorage.setItem('santa.fcclink', FCLINK.on ? '1' : '0'); } catch (er) {} lb(); audio(); if (FCLINK.on) sfxFullCharge(); });
  perfRow('AUDIO', b); }
// TOSS SOUNDS (06 sfxToss): the title gun toss's release swoosh + the catch's palm smack / click-settle; OFF = the old whoosh + latch. Each tap previews. (santa.tosssnd)
{ const b = document.createElement('button'), lb = () => b.textContent = 'TOSS SOUNDS: ' + (TOSSND.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TOSSND.on = !TOSSND.on; try { localStorage.setItem('santa.tosssnd', TOSSND.on ? '1' : '0'); } catch (er) {} lb(); audio();
    if (TOSSND.on) { sfxToss('throw'); setTimeout(() => sfxToss('catch'), 560); } });
  perfRow('AUDIO', b); }
// ROCKET FULL CLICK (06 rktFull): the rising rocket's full-charge gear lock; OFF = the FULL-CHARGE CLINK. Each tap previews. (santa.rktfull)
{ const b = document.createElement('button'), lb = () => b.textContent = 'ROCKET FULL CLICK: ' + (RKTFULL.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RKTFULL.on = !RKTFULL.on; try { localStorage.setItem('santa.rktfull', RKTFULL.on ? '1' : '0'); } catch (er) {} lb(); audio(); rktFull(() => sfxFullCharge()); });
  perfRow('AUDIO', b); }
// RESTART AUDIO (06 audioRestart): a new AudioContext when the sound is gone and nothing else brings it back.
{ const b = document.createElement('button'); b.textContent = 'AUDIO: RESTART (new context)'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audioRestart(); setTimeout(() => { try { sfxSet('ui', .6, 1.1, 1.2); } catch (er) {} }, 150); }); perfRow('AUDIO', b); }
// SFX QUALITY (06 SNDQ.lite): LITE = every decoded sound mono 22.05 kHz (decoded-audio memory, the default on phones / LOW), FULL = as decoded. Applies to sounds
// decoded from now on; a reload applies it to all. (santa.sfxq)
{ const b = document.createElement('button'), lb = () => b.textContent = 'SFX QUALITY: ' + (SNDQ.lite ? 'LITE (mono 22k, less memory)' : 'FULL'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SNDQ.lite = !SNDQ.lite; try { localStorage.setItem('santa.sfxq', SNDQ.lite ? 'LITE' : 'FULL'); } catch (er) {} lb(); }); perfRow('AUDIO', b); }
// (1445) AUDIO MODE (06 AUDM): CLASSIC = the audio of build 1426 (all decoded at native rate, kept; no LITE / budget / lean freeing / auto-restart / timeouts);
// LEAN = the 1427-1444 memory + heal machinery. Default CLASSIC. A tap saves it and reloads (it decides how every sound is decoded). (santa.audmode)
{ const b = document.createElement('button'); b.textContent = 'AUDIO MODE: ' + (AUDM.lean ? 'LEAN' : 'CLASSIC') + ' (tap = reload)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.audmode', AUDM.lean ? 'CLASSIC' : 'LEAN'); } catch (er) {} location.reload(); }); perfRow('AUDIO', b); }
// CARD SOUND (06 sfxCard): the fighter-select name card's retract whirr / latch chunk / extend whirr. Each tap previews the cycle. (santa.cardsnd)
{ const b = document.createElement('button'), lb = () => b.textContent = 'CARD SOUND: ' + (CARDSND.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CARDSND.on = !CARDSND.on; try { localStorage.setItem('santa.cardsnd', CARDSND.on ? '1' : '0'); } catch (er) {} lb(); audio();
    if (CARDSND.on) { sfxCard('down', .18); setTimeout(() => { sfxCard('latch'); sfxCard('up', .32); }, 180); } });
  perfRow('AUDIO', b); }
{ const b = document.createElement('button'), lb = () => b.textContent = 'CARD SOUND: ' + CARDSND.style; lb(); /* (his: "THROATIER") THROATY (default) / SERVO (1230); each tap previews (santa.cardstyle) */
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const L = CARDSND.styles; CARDSND.style = L[(L.indexOf(CARDSND.style) + 1) % L.length]; try { localStorage.setItem('santa.cardstyle', CARDSND.style); } catch (er) {} lb(); audio();
    if (CARDSND.on) { sfxCard('down', .18); setTimeout(() => { sfxCard('latch'); sfxCard('up', .32); }, 180); } });
  perfRow('AUDIO', b); }
// VO POLISH (Colin: "dry, no studio, no energy"): ON = the mastered voice files (audio/vop/, tools/vo_polish.py), OFF = the raw renders (audio/vo/), for A/B. (santa.vopol)
{ const b = document.createElement('button'), lb = () => b.textContent = 'VO POLISH: ' + (VO.polish ? 'ON (MASTERED)' : 'OFF (RAW)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VO.polish = !VO.polish; try { localStorage.setItem('santa.vopol', VO.polish ? '1' : '0'); } catch (er) {} lb(); audio(); voLoad('ann'); voLoad(voKey()); });
  perfRow('AUDIO', b); }
// VO CHATTER (BARKS, docs/VOICE_LINES.md 6): how chatty the hero's kill barks are -- LOW / NORMAL / HIGH / OFF (santa.vochat) + VO COOLDOWN, the global gap between barks (santa.vocd).
{ const b = document.createElement('button'), lb = () => b.textContent = 'VO CHATTER: ' + CHAT.mode.toUpperCase(); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CHAT.mode = CHAT.modes[(CHAT.modes.indexOf(CHAT.mode) + 1) % CHAT.modes.length]; try { localStorage.setItem('santa.vochat', CHAT.mode); } catch (er) {} lb(); });
  perfRow('AUDIO', b);
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
  inp.type = 'range'; inp.min = 1; inp.max = 12; inp.step = .5; inp.value = CHAT.cd; inp.style.flex = '1'; const l = () => t.textContent = 'VO COOLDOWN ' + CHAT.cd + ' s'; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', () => { CHAT.cd = +inp.value; l(); try { localStorage.setItem('santa.vocd', CHAT.cd); } catch (er) {} }); r.append(t, inp); perfRow('AUDIO', r); }

// DOWN-SHOT CAM (build 669, his: "in the air when you shoot down you can't see what you're shooting at ... her SPINE bends forward, so the camera could mimic
// as if there was a stick drawn straight out from that spine joint to where the camera is ... eases to where it would be ... and then eases back. Not jerky"):
// the spine's bend (09 aimDown: P.downBend, the whole forward pitch about her right axis, 0 when not bending) x DSCAM.k, eased through TWO damped stages
// (rate DSCAM.rate each: no velocity / acceleration step in or out), turns the camera's offset from her lower spine about that same axis -- the stick --
// and the look point with it, so the view tips down over her toward where she shoots. Clamped to DSCAM.max; the camera never goes below the pivot
// (it rises over her); the over-the-shoulder view keeps its own pitch. It only edits camPos / the look point before the one camera write. Perf: DOWN-SHOT CAM.
const DSCAM = { fb: .9 /* (953) was .7 */, extra: 0, on: true, k: 1, rate: 7, max: 1.1, a1: 0, a: 0, piv: new THREE.Vector3(), ax: new THREE.Vector3(), q: new THREE.Quaternion(), o: new THREE.Vector3() };
try { if (localStorage.getItem('santa.dscam') === 'OFF') DSCAM.on = false; const k = parseFloat(localStorage.getItem('santa.dscamk')); if (k >= 0 && k <= 2) DSCAM.k = k; } catch (e) {}
setTimeout(() => { const b = document.createElement('button'), l = () => b.textContent = 'DOWN-SHOT CAM: ' + (DSCAM.on ? 'SPINE (the camera tips down with her bend)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DSCAM.on = !DSCAM.on; try { localStorage.setItem('santa.dscam', DSCAM.on ? 'SPINE' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('DOWN-SHOT CAM STRENGTH', () => DSCAM.k, x => { DSCAM.k = x; try { localStorage.setItem('santa.dscamk', x); } catch (e) {} }, .1, 0, 2, x => 'x' + x.toFixed(1)); }, 0);
// (1064) CAMAIM: firing FORWARD in the air while the vertical assist has a target BELOW her line (XH.tgtC), the view may tip toward it only partly -- CAMAIM.k
// of the angle down to it, never past CAMAIM.cap degrees (perf: AIR AIM CAM CAP, 0 = off), eased in / out (CAMAIM.rate) -- she still looks mostly ahead,
// the horizon stays in view. An explicit down-shot (lkDownOwns) uses the full down-shot camera instead.
const CAMAIM = { cap: 25, k: .5, rate: 3, a: 0 };
try { const c = parseFloat(localStorage.getItem('santa.camaimcap')); if (c >= 0 && c <= 45) CAMAIM.cap = c; } catch (e) {}
setTimeout(() => { if (typeof perfStep === 'function') perfStep('AIR AIM CAM CAP (deg down toward an auto-aimed target)', () => CAMAIM.cap, x => { CAMAIM.cap = x; try { localStorage.setItem('santa.camaimcap', x); } catch (e) {} }, 5, 0, 45, x => x ? x.toFixed(0) + ' deg' : 'OFF'); }, 0);
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { CAMLK, DSCAM, CAMAIM, XH: typeof XH !== 'undefined' ? XH : null, ATP: typeof ATP !== 'undefined' ? ATP : null, ACF: typeof ACF !== 'undefined' ? ACF : null, AA: typeof AA !== 'undefined' ? AA : null, OCC, BR }); window._RF = typeof RF !== 'undefined' ? RF : null; }, 0); /* debug handles (the air camera harness) */
function camAimTilt(P, dt) { let want = 0; const C = typeof XH !== 'undefined' && XH.tgtC;
  if (CAMAIM.cap > 0 && C && !aimGone(C) && (input.firing || P.fireCd > -.35)) { const pt = C.pt(); if (pt) { const h = Math.hypot(pt.x - P.pos.x, pt.z - P.pos.z), dn = Math.atan2(P.pos.y + 1.2 - pt.y, Math.max(.5, h)); if (dn > 0) want = Math.min(CAMAIM.cap * Math.PI / 180, dn * CAMAIM.k); } }
  CAMAIM.a = damp(CAMAIM.a, want, CAMAIM.rate, dt); return CAMAIM.a; }
function dsCamPre(P, dt) { const D = DSCAM;
  if (ohcOwns()) { D.live = false; D.a = D.a1 = 0; D.extra = 0; if (typeof ACF !== 'undefined') ACF.a = 0; CAMAIM.a = 0; return; } /* (OHC) the overhead blend owns the aim's pitch: no stacked tip */
  if (typeof acfOn === 'function' && acfOn() && D.on && TPS.k < .5) { /* (1109 ACF) the gun's pitch is the ONE writer: the rendered camera pitch is pulled onto it (closed loop) */
    camera.getWorldDirection(D.gp || (D.gp = new THREE.Vector3())); const cur = Math.asin(clamp(D.gp.y, -1, 1)), pk = acfPick(), want = pk && pk.up ? pk.pitch * AA.camUp : Math.max(ATP.pitch, ACF.cap); /* (1116) a flyer above: the view tips up to it */
    ACF.a = clamp(ACF.a + (cur - want) * Math.min(1, dt * ACF.k), -.9, D.max + .6); { const ex = camPos.x - P.pos.x, ez = camPos.z - P.pos.z, el = Math.atan2(camPos.y - P.pos.y - 1, Math.hypot(ex, ez)); ACF.a = Math.min(ACF.a, Math.max(0, 1.48 - el)); }
    ACF.dbg.gun = +(ATP.pitch * 57.3).toFixed(1); ACF.dbg.cam = +(cur * 57.3).toFixed(1); D.a1 = D.a = ACF.a; D.extra = 0; CAMAIM.a = 0;
    if (Math.abs(D.a) < .002) { D.live = false; return; } D.live = true;
    const rec = RECS[charId]; if (rec && rec.spine && model) rec.spine.getWorldPosition(D.piv); else D.piv.set(P.pos.x, P.pos.y + 1, P.pos.z);
    D.ax.set(camF.z, 0, -camF.x).normalize(); D.q.setFromAxisAngle(D.ax, D.a); D.o.copy(camPos).sub(D.piv).applyQuaternion(D.q); camPos.copy(D.piv).add(D.o); if (D.a > 0 && camPos.y < D.piv.y + .5) camPos.y = D.piv.y + .5; return; }
  if (typeof ACF !== 'undefined') ACF.a = D.a; /* the hand-over back: the normal path eases from where it is */
  let tgt = D.on && !selecting && !P.grounded && TPS.k < .5 ? clamp(-Math.min(P.downBend || 0, P.dropBend || 0) * D.k, 0, D.max) : 0;
  /* (build 833, his on 832: "the downward camera shooting worked for a second, and then as soon as I got the JETPACK it no longer worked") the look-down
     followed ONLY her spine's measured bend (09 aimDown -> P.downBend), which needs the gun pose + a live down-shot timer; any path that fires her shots down
     without that pose (the jetpack's hover / its pose layer, a release shot aimed down) left the camera level. Now when a down-shot owns the view
     (lkDownOwns: the down-aim, the bend, or one of her shots heading steeply down in the air, held .6 s) the look-down is at least DSCAM.fb x k */
  const own = D.on && !selecting && !P.grounded && TPS.k < .5 && (CAMLK.downT || 0) > 0;
  if (own) tgt = Math.max(tgt, clamp(D.fb * D.k, 0, D.max));
  else if (!selecting && !P.grounded && TPS.k < .5) tgt = Math.max(tgt, camAimTilt(P, dt));
  if (D.on && !selecting && !P.grounded && TPS.k < .5 && typeof ATP !== 'undefined' && ATP.pitch != null) tgt = Math.max(tgt, clamp(-ATP.pitch * ATP.cam, 0, D.max + .45)); /* (ATP) HIS thumb's pitch: the view follows a fraction of it */ /* (1064) firing forward in the air at an auto-aimed target below: a partial tilt, capped (CAMAIM) */
  /* (build 953, his: "in the air with the jetpack, dual uzis, shooting DOWN, the camera adjusted but not as much as before -- I couldn't see the crosshair"): the
     full look-down follows her spine's measured bend (09 aimDown), which the DUALS never feed (aimChest poses the single pistol / uzi / long guns only), so dual
     down-shots got only the fallback. Every gun now: while a down-shot owns the view, the spot under her (where the down-shot lands) is kept on screen --
     if it sits in the bottom 15 % of the SHOWN frame the tilt keeps adding (D.extra, up to +.45 rad over D.max), and it gives back once it is comfortably up */
  if (own) { const g = D.gp || (D.gp = new THREE.Vector3()); g.set(P.pos.x, floorBelow(P.pos.x, P.pos.z, P.pos.y), P.pos.z).project(camera); const y = g.y + 2 * (PFRAME.s || 0);
    if (g.z < 1 && y < -.7) D.extra = Math.min(.45, (D.extra || 0) + 1.2 * dt); else if (y > -.2 || g.z >= 1) D.extra = Math.max(0, (D.extra || 0) - .6 * dt);
    tgt = Math.min(D.max + .45, tgt + D.extra); } else D.extra = Math.max(0, (D.extra || 0) - 2 * dt);
  { const ex = camPos.x - P.pos.x, ez = camPos.z - P.pos.z, el = Math.atan2(camPos.y - P.pos.y - 1, Math.hypot(ex, ez)); tgt = Math.min(tgt, Math.max(0, 1.48 - el)); } /* (953) never tip the camera past ~85 deg over her (a lookAt flip) */ /* (build 677) the air grenade's drop aim tips the camera the same way (09 AIRNADE) */ /* forward bend, radians */
  D.a1 = damp(D.a1, tgt, D.rate, dt); D.a = damp(D.a, D.a1, D.rate, dt); if (!isFinite(D.a)) D.a = D.a1 = 0;
  if (Math.abs(D.a) < .002) { D.live = false; return; } D.live = true; /* (1116) an air-assist look-up eases back too */
  const rec = RECS[charId]; if (rec && rec.spine && model) rec.spine.getWorldPosition(D.piv); else D.piv.set(P.pos.x, P.pos.y + 1, P.pos.z);
  if (!isFinite(D.piv.x + D.piv.y + D.piv.z)) D.piv.set(P.pos.x, P.pos.y + 1, P.pos.z);
  D.ax.set(camF.z, 0, -camF.x).normalize(); /* the camera's right: the stick tips about it, over her toward the shot */
  D.q.setFromAxisAngle(D.ax, D.a); /* + about the camera's right: the camera rises over her, the look point tips down */ D.o.copy(camPos).sub(D.piv).applyQuaternion(D.q);
  camPos.copy(D.piv).add(D.o); if (D.a > 0 && camPos.y < D.piv.y + .5) camPos.y = D.piv.y + .5; }
// AIR DOWN CAMERA (his, on 1578: aiming down in the air "the character goes all the way off screen ... it gets all crazy" -- "you need an advantageous camera
// that is basically directly ABOVE the player looking straight DOWN for when you're aiming straight down, and the normal camera right behind him for when
// you're aiming straight, and then you BLEND between those two"). Measured on 1578: the aim's pitch had SIX stacked writers (DSCAM's spine tip, ACF's closed
// loop, the down-shot floor-keeper DSCAM.extra, LOOK-UP, the LOCK-IN tilt, the air shoulder view), each adding its own offset on top of the others.
// OVERHEAD BLEND = ONE writer, run last: while an aim pitches (the air thumb pitch ATP, the down shot / its hold, LOCK-IN's locked pitch, every gun) the
// camera rides an ARC about her chest -- from wherever the normal follow camera is (b = 0) up to OHC.el (86) deg over her, OHC.dist m out (b = 1) -- and looks
// along the aim's own pitch (so the centre ray stays the aim: ACF / LOCK-IN shoot down it). b = smoothstep(aim pitch / 90 deg), eased at OHC.rate; the look
// eases onto the aim at OHC.wRate and back off it when the aim ends. Her eye elevation tracks the pitch, so she stays centred-ish, a little above the reticle
// at straight down. While it is live DSCAM / ACF's tip are held at 0 (dsCamPre). Perf CAMERA: AIR DOWN CAMERA: OVERHEAD BLEND / OLD.
const OHC = { on: (() => { try { return localStorage.getItem('santa.ohc') !== 'OLD'; } catch (e) { return true; } })(), k: 0, w: 0, p: 0, el: 86, dist: 7.5, rate: 6, wRate: 8, err: null,
  piv: new THREE.Vector3(), o: new THREE.Vector3(), d: new THREE.Vector3(), a: new THREE.Vector3(), u: new THREE.Vector3(), t: new THREE.Vector3(), m: new THREE.Matrix4(),
  top: .35, bot: -.2, fix: 0, c: new THREE.Vector3(), n: new THREE.Vector3(), v: new THREE.Vector3() };   /* FRAME KEEP band (NDC y of her chest): .35 = ~32 % down from the top edge, -.2 = 60 % */
function ohcSrc(P) { if (selecting || GF.local) return null; if (typeof LI !== 'undefined' && LI.locked) return LI.htf ? (LI.pitch > 0 ? null : LI.pitch) : Math.min(0, LI.pitch); /* (06 HOLD-TO-FIRE) up: not this writer (it flattened it) -- 06 faCam tilts the camera up, inside the FRAME KEEP */
  if (P.grounded) return null; if (typeof ATP !== 'undefined' && ATP.pitch != null && !(P.sk && ATP.pitch > -.35)) return Math.min(0, ATP.pitch); /* (Colin on 1620: shooting in the air on blades pitched the camera down) on blades only a REAL down aim (past 20 deg) takes the camera */
  if (input.downShot || P.downT > 0 || (typeof RF !== 'undefined' && RF.dsHold)) return -Math.PI / 2; return null; }
const ohcOwns = () => OHC.on && (OHC.k > .001 || OHC.w > .001);
function ohcTick(P, dt) { const O = OHC, s = O.on ? ohcSrc(P) : null; camera.updateMatrixWorld(); camera.getWorldDirection(O.d);
  if (s != null && O.w < .001) O.p = Math.asin(clamp(O.d.y, -1, 1)); /* engaging: from the pitch the camera has now (no step) */
  if (s != null) O.p = damp(O.p, s, 12, dt);
  const b = s == null ? 0 : clamp(-s / (Math.PI / 2), 0, 1); O.k = damp(O.k, b * b * (3 - 2 * b), O.rate, dt); O.w = damp(O.w, s != null ? 1 : 0, O.wRate, dt);
  if (O.k < .001 && O.w < .001) { O.k = O.w = 0; return; }
  O.piv.set(P.pos.x, P.pos.y + 1.1, P.pos.z); O.o.copy(camera.position).sub(O.piv); const r0 = Math.max(.5, O.o.length()), el0 = Math.asin(clamp(O.o.y / r0, -1, 1));
  let hx = O.o.x, hz = O.o.z, hl = Math.hypot(hx, hz); if (hl < 1e-3) { hx = -camF.x; hz = -camF.z; hl = Math.hypot(hx, hz) || 1; } hx /= hl; hz /= hl;
  const el = el0 + Math.max(0, O.el * Math.PI / 180 - el0) * O.k, r = r0 + (O.dist - r0) * O.k;
  camera.position.set(O.piv.x + hx * r * Math.cos(el), O.piv.y + r * Math.sin(el), O.piv.z + hz * r * Math.cos(el));
  let fx = camF.x, fz = camF.z; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
  O.a.set(fx * Math.cos(O.p), Math.sin(O.p), fz * Math.cos(O.p)); O.d.lerp(O.a, O.w).normalize(); /* the look: onto the aim's pitch */
  O.u.set(fx * O.k, 1 - O.k, fz * O.k).normalize(); if (Math.abs(O.u.dot(O.d)) > .995) O.u.set(fx, 0, fz);
  O.t.copy(camera.position).add(O.d); camera.quaternion.setFromRotationMatrix(O.m.lookAt(camera.position, O.t, O.u)); camera.updateMatrixWorld();
  /* (his, on 1884 in the hub: "the camera looks straight down from high above, the crosshair mid-screen on the floor, SHE is pushed right up to the top edge, half under
     the HUD") FRAME KEEP: her chest is held inside the upper-middle band (NDC y OHC.top .. OHC.bot, the lens shift included): if the overhead view would put her outside
     it, the camera SLIDES along its own up axis (never turns: the aim's pitch / the centre ray's direction stay), by the k of the blend. */
  if (O.k > .05) { O.c.set(P.pos.x, P.pos.y + 1.1, P.pos.z); O.n.copy(O.c).project(camera); const ny = O.n.y, want = clamp(ny, O.bot, O.top);
    if (isFinite(ny) && O.n.z < 1 && Math.abs(want - ny) > 1e-3) { O.v.copy(O.c).applyMatrix4(camera.matrixWorldInverse); const depth = -O.v.z, tH = Math.tan(camera.fov * Math.PI / 360);
      if (depth > .3) { const dy = (ny - want) * depth * tH * Math.min(1, O.k * 1.5); O.n.set(0, 1, 0).applyQuaternion(camera.quaternion); camera.position.addScaledVector(O.n, dy); camera.updateMatrixWorld(); O.fix = +dy.toFixed(2); } } } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'AIR DOWN CAMERA: ' + (OHC.on ? 'OVERHEAD BLEND' : 'OLD'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); OHC.on = !OHC.on; try { localStorage.setItem('santa.ohc', OHC.on ? 'BLEND' : 'OLD'); } catch (er) {} l(); }); perfRow('CAMERA', b);
  if (window.JAX) window.JAX.OHC = OHC; }, 0);
// CAM SMOOTH (his: "make sure the camera never has any sharp movements ... running next to buildings, the camera changes position and rotation ... sometimes
// things trigger it to basically teleport ... on the corner of a wall it shows you, then a much steeper vantage point, then you, hitching back and forth").
// ONE FINAL STAGE after every camera writer (the rig, TPS, DSCAM / OHC, SMART CAM's pull-in, the occlusion swing, LOOK-UP, the lens re-aim, the FREE-3D tilt):
// the camera's offset from her pivot and its rotation are taken in the RIG's yawed frame (so a deliberate turn of the camera yaw passes straight through) and
// smoothed there -- the offset by a critically damped spring (CS.w out, CS.wIn when it pulls in, every frame's step capped at CS.cap m), the rotation eased
// (CS.rot) and rate-capped (CS.rotMax rad/s, so the pitch can never jump to a steep angle); the yaw itself is eased too, capped at CS.yawMax rad/s (a snap of
// camYaw glides). The shake is taken out before and put back on top (it stays small and sharp). A real cut (respawn / teleport: her pivot jumps > 4 m in a
// frame, the title, off the flat world) snaps. SMART CAM, with it: three parallel probes and a CS.hold s hold on a pull-in before it eases back out.
// Perf CAMERA: CAM SMOOTH ON / OLD.
/* (Colin, Dec 15: 'when the frame rate drops the camera goes funky -- it shakes, stutters, goes all over the place') CAMERA DT CLAMP: ON (default) / OFF. Measured
   (a virtual clock at 60 / 30 / 20 fps + 80-150 ms hitches, tools: work/fa/camfps2.mjs): every rig term is exp(-k dt) already; two were not frame-rate safe:
   (1) CAM SMOOTH's offset spring was integrated by explicit Euler (w 9, 18 pulling in): w*dt .9 at 20 fps / a 50 ms frame -> it overshot and rang;
   ON = the EXACT critically damped step (the same curve at any frame rate); (2) the SHAKE was a new random offset EVERY FRAME (at 20 fps each 50 ms frame jumped
   somewhere new: 'all over the place'); ON = a smooth noise in TIME (~10-25 Hz sines, the same amplitude), so fewer frames sample the same motion.
   And the camera's dt is capped at 1/20 s (one long frame can't fling it). OFF = the old code */
const CAMDT = { on: (() => { try { return localStorage.getItem('santa.camdt') !== 'OFF'; } catch (e) { return true; } })(), max: 1 / 20, t: 0, ph: [1.3, 4.1, 2.2, 5.7, .4, 3.3] };
function camShakeOff(out, amp, dt) { if (!CAMDT.on) return out.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(amp); const T = CAMDT.t += Math.min(dt, CAMDT.max), F = CAMDT.ph, n = (a, b) => .62 * Math.sin(T * 61 + F[a]) + .38 * Math.sin(T * 149 + F[b]);
  return out.set(n(0, 1), n(2, 3), n(4, 5)).multiplyScalar(amp * 1.25); }   /* ~10 + ~24 Hz, ~ the same RMS as the old uniform per-frame jitter */
const CS = { on: (() => { try { return localStorage.getItem('santa.camsmooth') !== 'OLD'; } catch (e) { return true; } })(), w: 9, wIn: 18, cap: .5, rot: 16, rotMax: 3.5, yawMax: 9, probe: .28, hold: .3, pullT: 0,
  init: false, err: null, yaw: 0, off: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), lastP: new THREE.Vector3(), sh: new THREE.Vector3(),
  _r: new THREE.Vector3(), _qy: new THREE.Quaternion(), _qr: new THREE.Quaternion(), _a: new THREE.Vector3(0, 1, 0), st: { step: 0 } };
function csTick(P, dt) { const C = CS; if (!C.on || selecting || GF.local || !(dt > 0) || (typeof SCOPE !== 'undefined' && SCOPE.k > .5) || (typeof arnRL === 'function' && arnRL()) /* (1671) the RL boom is exact: the smoother's rig frame (camYaw) lagged its eased yaw and turned the look off her */) { C.init = false; return; }
  const yawRaw = Math.atan2(camF.x, camF.z), px = P.pos.x, py = P.pos.y + 1, pz = P.pos.z;
  C._r.copy(camera.position).sub(C.sh); C._r.x -= px; C._r.y -= py; C._r.z -= pz; C._r.applyAxisAngle(C._a, -yawRaw); /* the raw offset, in the rig frame (no shake) */
  C._qy.setFromAxisAngle(C._a, yawRaw); C._qr.copy(C._qy).invert().multiply(camera.quaternion); /* the raw rotation, relative to the rig yaw */
  if (!C.init || Math.hypot(px - C.lastP.x, py - 1 - C.lastP.y, pz - C.lastP.z) > 4 || C._r.distanceTo(C.off) > 14) { C.init = true; C.off.copy(C._r); C.v.set(0, 0, 0); C.q.copy(C._qr); C.yaw = yawRaw; C.lastP.copy(P.pos); return; }
  C.lastP.copy(P.pos);
  if (CAMDT.on) dt = Math.min(dt, CAMDT.max);
  let dy = Math.atan2(Math.sin(yawRaw - C.yaw), Math.cos(yawRaw - C.yaw)); dy *= 1 - Math.exp(-28 * dt); const ym = C.yawMax * dt; C.yaw += clamp(dy, -ym, ym);
  const w = C._r.length() < C.off.length() - .05 ? C.wIn : C.w;
  if (CAMDT.on) { const h = Math.min(dt, CAMDT.max), ex = Math.exp(-w * h), e = C.off.clone().sub(C._r), tmp = C.v.clone().addScaledVector(e, w).multiplyScalar(h); const en = e.add(tmp).multiplyScalar(ex); C.v.addScaledVector(tmp, -w).multiplyScalar(ex);   /* the exact critically damped step */
    const stp = en.add(C._r).sub(C.off), sl = stp.length(), cap = C.cap * h * 60; if (sl > cap) { stp.multiplyScalar(cap / sl); C.v.multiplyScalar(cap / sl); } C.off.add(stp); }
  else { C.v.addScaledVector(C._r.clone().sub(C.off).multiplyScalar(w * w).addScaledVector(C.v, -2 * w), dt);
  const stp = C.v.clone().multiplyScalar(dt), sl = stp.length(), cap = C.cap * dt * 60; if (sl > cap) { stp.multiplyScalar(cap / sl); C.v.multiplyScalar(cap / sl); } C.off.add(stp); }
  const ang = C.q.angleTo(C._qr); if (ang > 1e-5) C.q.rotateTowards(C._qr, Math.min(ang * (1 - Math.exp(-C.rot * dt)), C.rotMax * dt));
  const o = C._r.copy(C.off).applyAxisAngle(C._a, C.yaw), np = new THREE.Vector3(px + o.x, py + o.y, pz + o.z).add(C.sh);
  C._qy.setFromAxisAngle(C._a, C.yaw); const nq = C._qy.clone().multiply(C.q);
  C.st.step = np.distanceTo(camera.position); camera.position.copy(np); camera.quaternion.copy(nq); camera.updateMatrixWorld(); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CAM SMOOTH: ' + (CS.on ? 'ON (one final smoothing stage)' : 'OLD'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CS.on = !CS.on; CS.init = false; try { localStorage.setItem('santa.camsmooth', CS.on ? 'ON' : 'OLD'); } catch (er) {} l(); }); perfRow('CAMERA', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'CAMERA DT CLAMP: ' + (CAMDT.on ? 'ON (exact spring, smooth shake, dt <= 1/20 s)' : 'OFF (old)'); lc();
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CAMDT.on = !CAMDT.on; CS.init = false; try { localStorage.setItem('santa.camdt', CAMDT.on ? 'ON' : 'OFF'); } catch (er) {} lc(); }); perfRow('CAMERA', c); }
  if (window.JAX) window.JAX.CS = CS; }, 0);
/* PAD AIM PITCH IN THE ARENA CAMS (his, on 1815, gamepad: "my aim is locked, I can't aim up and down ... I'm in the skate mode"): the pad's right stick pitches the
   aim through TPS.pitch -- the over-the-shoulder rig -- but the ball arena's own cameras place the camera themselves (the RL boom: arnRLCam; the BALL CAM aimed at
   the ball, which also turns the rig off), and the shots fly down the camera's centre ray, so the pitch was dead there. Now in those cameras the pad's vertical
   stick also runs ARPAD.p and the finished camera is tilted by it about its own right axis (stick down = look down), clamped so the view never passes straight
   down (~85 deg) nor ~70 deg up. The shot (the centre ray) follows. Back to 0 when those cameras let go. */
const ARPAD = { p: 0, own: () => TPS.pad && !selecting && ((typeof arnRL === 'function' && arnRL()) || (typeof bcamOwn === 'function' && bcamOwn())) };
function arpadTilt() { if (!ARPAD.own()) { ARPAD.p = 0; return; } if (Math.abs(ARPAD.p) < 1e-4) return; camera.updateMatrixWorld(); const d = new THREE.Vector3(); camera.getWorldDirection(d);
  const base = Math.asin(clamp(d.y, -1, 1)), lo = base + 1.48, hi = base - 1.22; ARPAD.p = clamp(ARPAD.p, hi, lo); camera.rotateX(-ARPAD.p); camera.updateMatrixWorld(); }
setTimeout(() => { if (window.JAX) { window.JAX.ARPAD = ARPAD; window.JAX.TPS = TPS; if (typeof bcamSet === 'function') window.JAX.bcamSet = bcamSet; if (typeof ARNCAM !== 'undefined') window.JAX.ARNCAM = ARNCAM; } }, 0);
function dsCamLook(v) { const D = DSCAM; if (!D.live) return; D.o.copy(v).sub(D.piv).applyQuaternion(D.q); v.copy(D.piv).add(D.o); }

// SMART CAM (build 670, his: "the camera often runs into things -- the telephone poles ... take up the whole frame -- and buildings often get between you and
// her"). Two halves, alongside the x-ray (which still shows her through whatever is left):
//  BIG occluders (the block grid + the STATIC boxes wider than SMC.thin): one cast per frame from her head (pivot) to where the camera wants to be, with a
//    SMC.r m radius; a hit pulls the camera in to the hit minus the radius AT ONCE (never a clipped frame) and it eases back out over ~.5 s (SMC.out) so it
//    never pumps; never nearer than SMC.minD; hits within SMC.skip of her head are ignored (what she stands on / leans on)
//  THIN occluders (lamp / telephone posts, sign posts, thin pillars, any mesh with a footprint under SMC.thin and taller than 1.5 m, + the street posts):
//    never a pull-in -- their material dithers them out near the camera (within ~1.6 m) and along the camera -> her line (nfPatch), back when clear
// Perf PLAYER & MOVES: SMART CAM ON / OFF. Off on the cube / orbit frames (their own camera). SMC.ms = the cast's cost, shown on the button.
/* (build 687, his: "when I crush through the outside of a building I like it showing from the OUTSIDE and you can just see your x-ray ... but there are times
   you're inside and you DO want to be inside. Maybe a delay"): MODE SMART (default) -- (1) during a destruction move (slide, air slam, melee, roll / boot
   dash / jet dash) and SMC.hold s after, never a pull-in (the x-ray shows her); (2) otherwise a blocker must persist SMC.delay s before the camera comes in
   (eased in at SMC.inR, not a pop), EXCEPT when she is genuinely INSIDE (a solid ceiling within 4 m over her head and >= 3 of 4 sides closed within 5 m,
   sampled at 4 Hz): then at once; out again eased as before; (3) pulled in nearer than 2 m: her x-ray silhouette is off (it filled the frame);
   (4) never INTO a solid: if the pulled-in spot is inside a block / box, the camera stays out and the x-ray shows her. ALWAYS = 670's (instant, always). */
const SMC = { mode: 'SMART', on: true, r: .3, minD: 1.2, skip: .45, out: 4.5, inR: 12, thin: .6, delay: .7, hold: 1.2, d: -1, ms: 0, btn: null, piv: new THREE.Vector3(), dir: new THREE.Vector3(), sweepT: 0, blockT: 0, holdT: 0, encT: 0, enc: false };
const NFU = { uNfHero: { value: new THREE.Vector3(0, -999, 0) }, uNfOn: { value: 1 }, uNfR: { value: 1 }, uNfN: { value: 1 } }; /* uNfR / uNfN: the cut-away's radius + the near fade's reach (x; WALL BEHIND widens them while the boom is pulled in) */
/* (Colin, Dec 15: 'backing toward a building ... the camera TELEPORTS up and rotates, looking down through the building') WALL BEHIND: SHORTEN + SEE-THROUGH (default)
   / OLD. OLD = 836's: blocked .45 s -> the SWING probed booms turned +-.3..9 rad and RAISED 4 / 8 m and eased onto one (the pop up + the look down); the pull-in went
   at its quick rate. SHORTEN: outdoors the camera never swings / rises (his pitch kept): the boom only SHORTENS along its own line -- eased in (WALLB.inR), eased back
   out slowly (WALLB.out), held WALLB.hold s before it lets out (no flicker on a corner) -- and never under WALLB.minD m; whatever is still between the camera and her
   is SEEN THROUGH: the block shards + the wide boxes take the thin-post dither (nfPatch: the lattice cut-away near the camera and round the camera -> her line) */
const WALLB = { mode: (() => { try { return localStorage.getItem('santa.wallb') === 'OLD' ? 'OLD' : 'SHORTEN'; } catch (e) { return 'SHORTEN'; } })(), minD: 2.2, inR: 6, out: 1.3, hold: .6, holdT: 0, n: 0 };
const wallbOn = () => WALLB.mode === 'SHORTEN';
/* his pitch kept: a shortened boom slides the camera toward her head, so looking at the same point it pitched UP (-8 -> 0 deg); it is turned back to the pitch the full boom had */
function wallbPitch(look) { if (!WALLB.pull || !WALLB.base || selecting) return; const B = WALLB.base, p0 = Math.atan2(look.y - B.y, Math.hypot(look.x - B.x, look.z - B.z));
  camera.updateMatrixWorld(); const d = _cc.set(0, 0, -1).applyQuaternion(camera.quaternion), p1 = Math.asin(clamp(d.y, -1, 1)); if (Math.abs(p0 - p1) > 1e-4) { camera.rotateX(p0 - p1); camera.updateMatrixWorld(); } }
try { const v = localStorage.getItem('santa.smartcam'); if (v === 'OFF' || v === 'ALWAYS') SMC.mode = v; const d = parseFloat(localStorage.getItem('santa.smartcamd')); if (d >= 0 && d <= 3) SMC.delay = d; } catch (e) {}
SMC.on = SMC.mode !== 'OFF';
setTimeout(() => { const b = document.createElement('button'); SMC.btn = b; const l = () => b.textContent = 'SMART CAM: ' + SMC.mode + (SMC.on ? ' (' + SMC.ms.toFixed(3) + ' ms' + (SMC.enc ? ', inside' : '') + ')' : ''); l(); SMC.lbl = l;
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SMC.mode = { SMART: 'ALWAYS', ALWAYS: 'OFF', OFF: 'SMART' }[SMC.mode]; SMC.on = SMC.mode !== 'OFF'; NFU.uNfOn.value = SMC.on ? 1 : 0; try { localStorage.setItem('santa.smartcam', SMC.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('SMART CAM DELAY', () => SMC.delay, x => { SMC.delay = x; try { localStorage.setItem('santa.smartcamd', x); } catch (e) {} }, .1, 0, 3, x => x.toFixed(1) + ' s');
  NFU.uNfOn.value = SMC.on ? 1 : 0; }, 0);
// a destruction move is on (the camera must not come in for the wall she is breaking)
const smcBreaking = P => P.slideT > 0 || !!P.slam || (P.slamAfter || 0) > 0 || !!P.mel || P.rollT > 0 || !!P.bd || !!P.jd;
// is this point inside a solid (a wide STATIC box or a block cell)?
function smcSolid(x, y, z) { for (const b of STATIC) { const mn = b.min, mx = b.max; if (!mn || (mx.x - mn.x < SMC.thin && mx.z - mn.z < SMC.thin)) continue; if (x > mn.x && x < mx.x && y > mn.y && y < mx.y && z > mn.z && z < mx.z) return true; }
  return cells.size > 0 && cells.has(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))); }
// genuinely INSIDE: a ceiling within 4 m over her head and >= 3 of 4 sides closed within 5 m
function smcEnclosed(px, py, pz) { if (smcSolid(px, py, pz) || !(smcCast(px, py, pz, 0, 1, 0, .2, 4, 0) < 4)) return false; /* inside the wall itself (smashing through it) is not 'inside a room' */ let n = 0;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (smcCast(px, py, pz, dx, 0, dz, .3, 5, 0) < 5) n++; return n >= 3; }
// the first hit along pivot + dir * t (t in [t0, t1]) against the block grid (a .2 m march) and the wide STATIC boxes (slab test, grown by r); Infinity if none
function smcCast(px, py, pz, dx, dy, dz, t0, t1, r) { let best = Infinity;
  for (const b of STATIC) { const mn = b.min, mx = b.max; if (!mn || (mx.x - mn.x < SMC.thin && mx.z - mn.z < SMC.thin)) continue; /* thin: faded, not a pull-in */
    let lo = t0, hi = Math.min(t1, best), ok = true;
    for (const [o, d, a, c] of [[px, dx, mn.x - r, mx.x + r], [py, dy, mn.y - r, mx.y + r], [pz, dz, mn.z - r, mx.z + r]]) {
      if (Math.abs(d) < 1e-6) { if (o < a || o > c) { ok = false; break; } continue; }
      let ta = (a - o) / d, tb = (c - o) / d; if (ta > tb) { const q = ta; ta = tb; tb = q; } if (ta > lo) lo = ta; if (tb < hi) hi = tb; if (lo > hi) { ok = false; break; } }
    if (ok && lo >= t0 && lo < best) best = lo; }
  if (cells.size) for (let t = t0; t < Math.min(t1, best); t += .2) { const x = px + dx * t, y = py + dy * t, z = pz + dz * t;
    if (cells.has(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)))) { best = Math.max(t0, t - .1); break; } }
  return best; }
function smartCam(P, dt) { if (typeof CAMDT !== 'undefined' && CAMDT.on) dt = Math.min(dt, CAMDT.max); const S = SMC; NFU.uNfHero.value.set(P.pos.x, P.pos.y + 1.2, P.pos.z);
  if ((S.sweepT -= dt) <= 0) { S.sweepT = 2.5; nfSweep(); }
  if (!S.on || selecting || GF.local || GF.kind !== 'flat') { S.d = -1; const X = RECS[charId] && RECS[charId].xray; if (X) X.visible = true; return; }
  const t0 = performance.now(); S.piv.set(P.pos.x, P.pos.y + 1.55, P.pos.z);
  const O = OCC, inside = S.mode === 'SMART' && (S.enc || smcSolid(S.piv.x, S.piv.y, S.piv.z) || !!P.slam || (P.slamAfter || 0) > 0); /* (836) INSIDE / smashing through: the x-ray case */
  occSwing(P, dt, inside); /* (836) the swing offset (outdoors): the boom turned / raised to a clear line, applied to camPos here */
  S.dir.copy(camPos).sub(S.piv); const len = S.dir.length(); if (len < .01) return; S.dir.multiplyScalar(1 / len);
  let hit = smcCast(S.piv.x, S.piv.y, S.piv.z, S.dir.x, S.dir.y, S.dir.z, S.skip, len, S.r);
  if (CS.on) { const rx = S.dir.z, rz = -S.dir.x, rl = Math.hypot(rx, rz) || 1; for (const o of [-CS.probe, CS.probe]) hit = Math.min(hit, smcCast(S.piv.x + rx / rl * o, S.piv.y, S.piv.z + rz / rl * o, S.dir.x, S.dir.y, S.dir.z, S.skip, len, S.r)); } /* (CS) three parallel probes (a fat boom): a corner edge can't toggle one thin ray */
  let want = hit < len ? Math.max(S.minD, hit - S.r) : len, fast = true;
  if (S.mode === 'SMART') { if ((S.encT -= dt) <= 0) { S.encT = .25; S.enc = smcEnclosed(S.piv.x, S.piv.y, S.piv.z); } /* 4 Hz */
    S.holdT = smcBreaking(P) ? S.hold : Math.max(0, S.holdT - dt); S.blockT = hit < len ? S.blockT + dt : 0;
    if (inside) { /* INSIDE / smashing through (his favourite): as before -- the hold + the delay, the x-ray shows her */
      if (want < len && (S.holdT > 0 || (!S.enc && S.blockT < S.delay))) want = Math.max(want, Math.min(len, S.d < 0 ? len : S.d)); /* not yet: hold where it is */
      if (want < len && smcSolid(S.piv.x + S.dir.x * want, S.piv.y + S.dir.y * want, S.piv.z + S.dir.z * want)) want = len; /* never INTO a solid: stay out, the x-ray shows her */
    } else if (wallbOn()) { want = hit < len ? Math.max(WALLB.minD, hit - S.r) : len; if (want < S.d - .05) WALLB.holdT = WALLB.hold; else WALLB.holdT = Math.max(0, WALLB.holdT - dt); if (want > S.d && WALLB.holdT > 0) want = S.d; }   /* (WALL BEHIND: SHORTEN) along the boom only, held before it lets out; the see-through covers the rest */
    else if (O.mode === 'SWING') want = len; /* (836) outdoors, SWING only: no pull-in */
    /* (836) OUTDOORS: no delay, no hold -- the camera goes to the nearest clear distance along the boom at once (eased in at inR, out at out) */
    fast = S.enc; }
  if (S.d < 0) S.d = len;
  if (CS.on) { if (want < S.d - .05) CS.pullT = CS.hold; else CS.pullT = Math.max(0, (CS.pullT || 0) - dt); if (want > S.d && CS.pullT > 0) want = S.d; } /* (CS) HOLD: a pulled-in boom stays pulled in CS.hold s before it eases back out -- no in / out / in on a corner */
  const wb = wallbOn() && !inside, inR = wb ? WALLB.inR : S.inR, outR = wb ? WALLB.out : S.out; if (wb) fast = false;
  if (want < S.d) S.d = fast ? want : want + (S.d - want) * Math.exp(-inR * dt); /* in: at once (ALWAYS / inside), else quick but eased */ else S.d = Math.min(len, want + (S.d - want) * Math.exp(-outR * dt)); /* out: eased */
  WALLB.pull = wb && S.d < len - .001; { const w = WALLB.pull ? 1 : 0; WALLB.wk = (WALLB.wk || 0) + (w - (WALLB.wk || 0)) * (1 - Math.exp(-6 * dt)); NFU.uNfR.value = 1 + .8 * WALLB.wk; NFU.uNfN.value = 1 + .4 * WALLB.wk; NFU.uNfHero.value.y = P.pos.y + 1.2 - .3 * WALLB.wk; }   /* (WALL BEHIND) the see-through widens (eased) while pulled in: her legs too */ if (WALLB.pull) (WALLB.base || (WALLB.base = new THREE.Vector3())).copy(camPos);   /* the full-boom spot: its pitch is kept (wallbPitch) */
  if (S.d < len - .001) camPos.copy(S.piv).addScaledVector(S.dir, S.d);
  { const X = RECS[charId] && RECS[charId].xray; if (X) X.visible = O.xrayIn && S.mode === 'SMART' ? inside : !(S.d < 2 && S.d < len - .3); } /* (687) pulled in close: no x-ray ghost over the frame; (836) X-RAY ONLY INSIDE: just inside / smashing */
  S.ms = S.ms * .95 + (performance.now() - t0) * .05; if (S.btn && (S.lblT = (S.lblT || 0) - dt) <= 0) { S.lblT = 1; S.lbl(); } }
// the thin-occluder fade: a dither by distance to the camera and to the camera -> her line, injected into a material once (chains its own onBeforeCompile)
function nfPatch(m) { if (!m || m.userData.nf || m.isShaderMaterial || m.isRawShaderMaterial) return; m.userData.nf = 1; const ob = m.onBeforeCompile, ck = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (ob) ob.call(this, sh, r); sh.uniforms.uNfHero = NFU.uNfHero; sh.uniforms.uNfOn = NFU.uNfOn; sh.uniforms.uNfR = NFU.uNfR; sh.uniforms.uNfN = NFU.uNfN;
    sh.vertexShader = 'varying vec3 vNfW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 nfw = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n nfw = instanceMatrix * nfw;\n#endif\n vNfW = (modelMatrix * nfw).xyz; }');
    sh.fragmentShader = 'varying vec3 vNfW; uniform vec3 uNfHero; uniform float uNfOn, uNfR, uNfN;\n' + sh.fragmentShader.replace(/void main\(\) \{/, `void main() {
  if (uNfOn > .5) { float f = smoothstep(.6 * uNfN, 1.6 * uNfN, distance(vNfW, cameraPosition)); vec3 ab = uNfHero - cameraPosition; float L = length(ab);
    if (L > .5) { vec3 u = ab / L; float t = dot(vNfW - cameraPosition, u); if (t > 0. && t < L - .8) f = min(f, mix(.12, 1., smoothstep(.35 * uNfR, .9 * uNfR, distance(vNfW, cameraPosition + u * t)))); }
    if (f < .999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > f) discard; }`); };
  m.customProgramCacheKey = function () { return (ck ? ck.call(this) : '') + '|nf'; }; m.needsUpdate = true; }
// every 2.5 s: new thin meshes (footprint under SMC.thin, taller than 1.5 m) + the street posts get the fade; each mesh checked once
const _nfS = new THREE.Vector3();
function nfSweep() { scene.traverse(o => { if (!o.isMesh || o.userData.nfChk || o.isSkinnedMesh || o.userData.xray) return; o.userData.nfChk = 1;
  const g = o.geometry; if (!g) return; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (!bb) return; const s = o.getWorldScale(_nfS);
  const fx = (bb.max.x - bb.min.x) * Math.abs(s.x), fz = (bb.max.z - bb.min.z) * Math.abs(s.z), fy = (bb.max.y - bb.min.y) * Math.abs(s.y);
  if (Math.min(fx, fz) < SMC.thin && Math.max(fx, fz) < 1.2 && fy > 1.5) for (const m of [].concat(o.material)) nfPatch(m); });
  for (const w in STREETM) nfPatch(STREETM[w].post);
  if (wallbOn()) { try { for (const m of SHARDS.values()) for (const q of [].concat(m.material)) { if (!q.userData.nf) WALLB.n++; nfPatch(q); } for (const b of STATIC) if (b.m && b.m.material) for (const q of [].concat(b.m.material)) nfPatch(q); } catch (e) {} } }   /* (WALL BEHIND: SEE-THROUGH) the buildings take the dither too: whatever stays between the camera and her is cut away */

// GUN SOUNDS preview (perf panel > AUDIO, build 687; recorded sets since 730): tap a type to hear it -- its fire, then (RAIL: the charge first) its hit .35 s later. (06 sfxGun)
{ const d = document.createElement('div'); d.textContent = 'GUN SOUND: '; d.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;align-items:center';
  for (const ty of ['classic', 'plasma', 'laser', 'rail', 'ray']) { const b = document.createElement('button'); b.textContent = ty.toUpperCase(); d.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); let w = 0;
      if (ty === 'rail') { sfxGun('rail', 'charge', { dur: 1 }); w = 1000; }
      setTimeout(() => { sfxGun(ty, 'fire'); setTimeout(() => sfxGun(ty, 'hit', { mat: 'rock', d: 4 }), 350); }, w); }); }
  perfRow('AUDIO', d); }

// MUSIC (his songs, Dec 3: "one song for the game, I'll make more"): audio/music/*.mp3 streamed by an <audio> element through the AudioContext (a gain node,
// since iOS ignores <audio>.volume), the playlist looping in order. Starts on the first touch once the audio is unlocked; pauses when the page hides.
// Perf AUDIO: MUSIC ON / OFF (santa.music), MUSIC VOLUME (santa.musicv), NEXT SONG. New songs: drop the file in audio/music/ and add it to MUSIC.list.
const MUSIC = { list: ['audio/music/chopped_classical_funk.mp3'], i: 0, on: true, vol: .45, el: null, g: null, started: false };
{ try { const s = localStorage.getItem('santa.music'); if (s) MUSIC.on = s === '1'; const v = localStorage.getItem('santa.musicv'); if (v != null) MUSIC.vol = +v; } catch (e) {} }
function musicLoad(i) { const m = MUSIC; m.i = (i + m.list.length) % m.list.length; m.el.src = m.list[m.i] + '?v=' + BUILD; m.el.load(); }
function musicStart() { const m = MUSIC; if (!m.on) return; const ac = audio(); if (!ac) return;
  if (!m.el) { m.el = new Audio(); m.el.preload = 'auto'; m.el.playsInline = true; m.el.setAttribute('playsinline', '');
    m.el.addEventListener('ended', () => { musicLoad(m.i + 1); m.el.play().catch(() => {}); });
    try { m.g = ac.createGain(); m.g.gain.value = m.vol; ac.createMediaElementSource(m.el).connect(m.g); m.recG = ac.createGain(); m.recG.gain.value = REC.on ? 0 : 1; m.g.connect(m.recG); m.recG.connect(ac.destination); /* (2026) RECORD MODE: its own gain after every duck / fade */ } catch (e) { m.g = null; m.recG = null; m.el.volume = m.vol; } REC.apply();
    musicLoad(m.i || 0); } /* (10d) the station's saved pick */
  m.el.play().then(() => { m.started = true; }).catch(() => {}); }
function musicStop() { if (MUSIC.el) MUSIC.el.pause(); }
function musicVol() { if (MUSIC.g) MUSIC.g.gain.value = MUSIC.vol; else if (MUSIC.el) MUSIC.el.volume = MUSIC.vol; }
setTimeout(() => { if (window.JAX) window.JAX.rec = { REC, set: v => REC.set(v), state: () => { const m = MUSIC, mg = m.g ? m.g.gain.value : (m.el ? m.el.volume : null), rg = m.recG ? m.recG.gain.value : (m.el && m.el.muted ? 0 : 1); return { rec: REC.on, musicPlaying: !!(m.el && !m.el.paused), musicBus: mg, recGain: rg, musicOut: mg == null ? null : +(mg * rg).toFixed(3), sfxMaster: typeof MASTER !== 'undefined' && MASTER ? +MASTER.gain.value.toFixed(3) : null, ctx: typeof AC !== 'undefined' && AC ? AC.state : null }; } };   /* (2026) */
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'RECORD MODE: ' + (REC.on ? 'ON (music off, SFX on, debug hidden)' : 'OFF'); l(); setInterval(l, 1500);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); REC.set(!REC.on); l(); }); perfRow('AUDIO', b); }, 0);
addEventListener('pointerdown', () => { if (MUSIC.on && !MUSIC.started) musicStart(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) musicStop(); else if (MUSIC.on && MUSIC.started && !WARMUP.musicHeld) musicStart(); }); /* (1059) not while the warm-up holds it */
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'MUSIC: ' + (MUSIC.on ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MUSIC.on = !MUSIC.on; try { localStorage.setItem('santa.music', MUSIC.on ? '1' : '0'); } catch (er) {} lbl(); if (MUSIC.on) musicStart(); else musicStop(); });
  perfRow('AUDIO', b); }
{ const r = document.createElement('div'), t = document.createElement('span'), i = document.createElement('input'); r.style.cssText = 'display:flex;gap:6px;align-items:center';
  i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.value = MUSIC.vol; const lb = () => t.textContent = 'MUSIC VOLUME ' + Math.round(MUSIC.vol * 100) + '%'; lb();
  i.addEventListener('input', () => { MUSIC.vol = +i.value; lb(); musicVol(); try { localStorage.setItem('santa.musicv', String(MUSIC.vol)); } catch (er) {} });
  i.addEventListener('pointerdown', e => e.stopPropagation()); r.append(t, i); perfRow('AUDIO', r); }
{ const b = document.createElement('button'); b.textContent = 'NEXT SONG';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!MUSIC.el) { MUSIC.on = true; musicStart(); return; } musicLoad(MUSIC.i + 1); if (MUSIC.on) MUSIC.el.play().catch(() => {}); });
  perfRow('AUDIO', b); }

// PORTRAIT CAM (builds 701-702, his: "the guy ... more centered vertically on screen ... the controls are overlapping him. He's so low down there"; then:
// "don't pull the camera farther away", "bring the camera down a bit and angle it up", "a few camera styles and swipe through them"). Portrait only;
// landscape, the title and the over-the-shoulder view untouched. The distance back is the same in every style. Cycle in perf PLAYER & MOVES:
//  TODAY   as before 701.
//  SHIFT   a LENS SHIFT (camera.setViewOffset: a window lower in the same picture, the look direction unchanged) slides the image up until her middle
//          sits at PFRAME.tgt (.57 = 57 % down the screen) x the slider.
//  LOW+UP  the camera lower (PFRAME.low x the slider of its height; the slider here is the DROP), then re-aimed so her middle lands at tgt: the
//          flatter camera looks out further, so the far street climbs into frame and she sits higher with nothing shifted.
//  BLEND   half of each: a smaller drop, half the re-aim, the rest by lens shift.
// Measured each frame from the plain lookAt (no feedback), eased (rate 3). Every on-screen pick (touch aim's setFromCamera, the HUD's project(),
// CAMSAFE) reads the final camera, so what is drawn is what is hit.
const PFRAME = { mode: 'SHIFT', modes: ['TODAY', 'SHIFT', 'LOWUP', 'BLEND'], names: { TODAY: 'TODAY', SHIFT: 'SHIFT (lens, she sits higher)', LOWUP: 'LOW+UP (camera down, aimed up)', BLEND: 'BLEND (half each)' },
  k: { TODAY: 0, SHIFT: 1, LOWUP: 1, BLEND: 1 }, tgt: .57, land: true, lk: 1, ltgt: .63, low: { LOWUP: .45, BLEND: .25 }, s: 0, a: 0, lw: 0, max: .3, maxA: .35, v: new THREE.Vector3() };
try { const m = localStorage.getItem('santa.pcam'); if (PFRAME.modes.includes(m)) PFRAME.mode = m;
  if (localStorage.getItem('santa.lcam') === 'OFF') PFRAME.land = false; { const k = parseFloat(localStorage.getItem('santa.lcamk')); if (k >= 0 && k <= 1.5) PFRAME.lk = k; }
  for (const m of PFRAME.modes) { const k = parseFloat(localStorage.getItem('santa.pcamk.' + m)); if (k >= 0 && k <= 1.5) PFRAME.k[m] = k; } } catch (e) {}
function pfLow() { const F = PFRAME; return F.lw; } /* eased drop, set in pFrame (used next frame: the camera height above) */
setTimeout(() => { const b = document.createElement('button'), l = () => b.textContent = 'PORTRAIT CAM: ' + PFRAME.names[PFRAME.mode]; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const M = PFRAME.modes; PFRAME.mode = M[(M.indexOf(PFRAME.mode) + 1) % M.length];
    try { localStorage.setItem('santa.pcam', PFRAME.mode); } catch (er) {} l(); }); perfRow('CAMERA', b);
  if (typeof perfStep === 'function') perfStep('PORTRAIT CAM AMOUNT (this style)', () => PFRAME.k[PFRAME.mode], x => { if (PFRAME.mode === 'TODAY') return; PFRAME.k[PFRAME.mode] = x;
    try { localStorage.setItem('santa.pcamk.' + PFRAME.mode, x); } catch (e) {} }, .05, 0, 1.5, x => Math.round(x * 100) + ' %', 'CAMERA');
  /* (build 708) LANDSCAPE CAM: his "in horizontal she feels really close to the bottom" (feet ~95 %, head ~55 %): the same lens shift, her middle to 63 % */
  const lb = document.createElement('button'), ll = () => lb.textContent = 'LANDSCAPE CAM: ' + (PFRAME.land ? 'SHIFT (she sits higher)' : 'TODAY'); ll();
  lb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PFRAME.land = !PFRAME.land; try { localStorage.setItem('santa.lcam', PFRAME.land ? 'ON' : 'OFF'); } catch (er) {} ll(); }); perfRow('CAMERA', lb);
  if (typeof perfStep === 'function') perfStep('LANDSCAPE CAM AMOUNT', () => PFRAME.lk, x => { PFRAME.lk = x; try { localStorage.setItem('santa.lcamk', x); } catch (e) {} }, .05, 0, 1.5, x => Math.round(x * 100) + ' %', 'CAMERA'); }, 0);
function pFrame(P, portrait, dt) { const F = PFRAME, m = F.mode, k = F.k[m] || 0; let ts = 0, ta = 0, tl = 0;
  if (portrait && !selecting && TPS.k < .5 && m !== 'TODAY' && k > 0) { tl = (F.low[m] || 0) * k;
    camera.updateMatrixWorld(); F.v.set(P.pos.x, P.pos.y + 1, P.pos.z).project(camera); /* the plain lookAt this frame (the shift is cleared above) */ lkUndo(F.v);
    if (isFinite(F.v.y) && F.v.z < 1) { const tH = Math.tan(camera.fov * Math.PI / 360), th = Math.atan(F.v.y * tH), tht = Math.atan((1 - 2 * F.tgt) * tH);
      if (m !== 'SHIFT') ta = clamp((th - tht) * (m === 'BLEND' ? .5 : 1), -F.maxA, F.maxA);   /* re-aim: she moves to th - a */
      const y2 = Math.tan(th - ta) / tH, f = (1 - y2) / 2; if (m !== 'LOWUP') ts = clamp((f - F.tgt) * (m === 'SHIFT' ? k : 1), 0, F.max); }
    else { ts = F.s; ta = F.a; } }
  else if (!portrait && !selecting && TPS.k < .5 && F.land && F.lk > 0) {   /* (build 708) LANDSCAPE CAM: lens shift only, her middle to F.ltgt */
    camera.updateMatrixWorld(); F.v.set(P.pos.x, P.pos.y + 1, P.pos.z).project(camera); lkUndo(F.v);
    if (isFinite(F.v.y) && F.v.z < 1) ts = clamp(((1 - F.v.y) / 2 - F.ltgt) * F.lk, 0, F.max); else ts = F.s; }
  const e = 1 - Math.exp(-3 * dt); F.s += (ts - F.s) * e; F.a += (ta - F.a) * e; F.lw += (tl - F.lw) * e;
  if (Math.abs(F.a) > .0005) { camera.rotateX(F.a); camera.updateMatrixWorld(); }
  if (F.s > .002) { const W = innerWidth, H = innerHeight; camera.setViewOffset(W, H, 0, Math.round(F.s * H), W, H); } }

// PAD > RING (perf PLAYER & MOVES, Dec 3): ON = a jump pad under the arrival platform throws her high enough to land on its deck (10 update, the pad loop); OFF = the plain padV throw. (santa.padring)
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'PAD UNDER RING: ' + (PADRING.on ? 'CLEARS IT' : 'PLAIN'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PADRING.on = !PADRING.on; try { localStorage.setItem('santa.padring', PADRING.on ? '1' : '0'); } catch (er) {} lbl(); });
  perfRow('PLAYER & MOVES', b); }

// MG SOUND preview (perf panel > AUDIO, build 760): each button plays that machine-gun candidate -- START -> ~2 s of the LOOP -> STOP (its tail) --
// and makes it MGSND.pick (santa.mgsnd), the kind the heavy rifle uses when it calls sfxMG() without one. (06 sfxMG)
{ const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;align-items:center'; const lab = document.createElement('span'); d.appendChild(lab);
  const lbl = () => lab.textContent = 'MG SOUND (preview) -- pick: ' + mgKind().toUpperCase() + ' ' + MGSND.K[mgKind()].name + ' '; lbl();
  for (const k of Object.keys(MGSND.K)) { const b = document.createElement('button'); b.textContent = 'MG ' + k.toUpperCase() + ' ' + MGSND.K[k].name; d.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); MGSND.pick = k; try { localStorage.setItem('santa.mgsnd', k); } catch (er) {} lbl();
      sfxMG(k, 'start'); const t0 = performance.now(), iv = setInterval(() => { if (MGSND.v && MGSND.v.k !== k) { clearInterval(iv); return; }
        if (performance.now() - t0 > MGSND.K[k].lead * 1000 + 2000) { clearInterval(iv); sfxMG(k, 'stop'); } else sfxMG(k, 'loop'); }, 100); }); }
  perfRow('AUDIO', d); }

// CAM RIG (build 788, his: "bringing the camera down, physically translating it down, and then angled up slightly, so you're a little more behind the player
// and can see more distance"). Two dials on the follow camera, remembered, in perf CAMERA:
//  CAM HEIGHT  CAMRIG.dh metres added to the rig's height (CAM.hgt 15 above her look point; landscape scales it like the rest). 0 = the old camera.
//  CAM PITCH   CAMRIG.pitch degrees added DOWN after the lookAt (negative = looks up more, toward the horizon). 0 = the old aim.
//  CAM LOWER   the preset: ON = dh -5.5 (about 37 % lower) + pitch -4 (a little up); OFF = 0 / 0, the old camera.
// Everything that rides on top still blends from this base: TPS, the down-shot cam (rotates camPos + the look point), the wall-run look, the smart cam
// pull-in (casts her head -> the camera at its new spot), then camFloor keeps it 1 m over whatever floor / block top is under it (slopes, roofs).
// The portrait / landscape lens shift (pFrame) measures after the pitch, so she stays at its target height and aim matches the drawn frame.
const CAMRIG = { lower: true, dh: -5.5, pitch: -4, pre: { on: [-5.5, -4], off: [0, 0] } };
try { const v = localStorage.getItem('santa.camrig'); if (v) { const o = JSON.parse(v); if (typeof o.dh === 'number') CAMRIG.dh = clamp(o.dh, -12, 8); if (typeof o.pitch === 'number') CAMRIG.pitch = clamp(o.pitch, -20, 20); CAMRIG.lower = !!o.lower; } } catch (e) {}
function camRigSave() { try { localStorage.setItem('santa.camrig', JSON.stringify({ dh: CAMRIG.dh, pitch: CAMRIG.pitch, lower: CAMRIG.lower })); } catch (e) {} }
// LOOK-UP (build 808, his, landscape: flying enemies overhead are out of frame, "you just see the bottoms of their feet"; he would rather the camera
// react than tilt the whole camera up). Both fold into camPitch, the one pitch writer (after the lookAt, before the lens shift):
//  ON SHOTS  while one of HER projectiles (bullets / rockets) climbs at more than ~9 deg and is under CAMLK.life (1.5 s) old, the view eases up
//            by up to CAMLK.amt deg (more for a steeper shot); it holds until the shot hits / expires (it leaves the list) or the 1.5 s cap, then eases back.
//  FLYERS    a flyer / wasp / kasa alive within CAMLK.near m, ahead of the camera and near the top edge or above it (NDC y > .62), biases the
//            pitch up just enough to bring it to that line, capped at CAMLK.flyMax deg.
//  The player's own camera wins: any look-stick turn or the over-the-shoulder view drops the target to 0 for CAMLK.yield s and it decays.
//  Eased in at 3 / out at 2 (no snaps). The lens shift (pFrame) measures her as if no look-up (lkUndo), so it never fights it: she simply
//  sits a little lower while the view looks up. Per orientation (perf CAMERA): landscape both ON; portrait both OFF (its tall frame + shift already show the sky).
const CAMLK = { capL: 40, capP: 25, fovL: 24, fovP: 8, linger: 1.3, lock: 'BOTH', zoom: 15 /* (843) was 35: widening is the weak tool once the lens shift lowers the top line */, lockTop: .4 /* (843) 70 % up the screen (was .7 = 85 %) */, df: 0, lockA: 0, lockF: 0, shots: 'LAND', fly: 'LAND', amt: 8, flyMax: 7, life: 1.5, near: 45, yield: .8, a: 0, dragT: 0, v: new THREE.Vector3() };
try { const o = JSON.parse(localStorage.getItem('santa.camlk') || 'null'); if (o) { if (['OFF', 'LAND', 'BOTH'].includes(o.shots)) CAMLK.shots = o.shots; if (['OFF', 'LAND', 'BOTH'].includes(o.fly)) CAMLK.fly = o.fly; if (o.amt >= 0 && o.amt <= 20) CAMLK.amt = o.amt; if (['OFF', 'LAND', 'BOTH'].includes(o.lock)) CAMLK.lock = o.lock; if (o.zoom >= 0 && o.zoom <= 100) CAMLK.zoom = o.zoom; } } catch (e) {}
function camLkSave() { try { localStorage.setItem('santa.camlk', JSON.stringify({ shots: CAMLK.shots, fly: CAMLK.fly, amt: CAMLK.amt, lock: CAMLK.lock, zoom: CAMLK.zoom })); } catch (e) {} }
const lkOn = (m, portrait) => m === 'BOTH' || (m === 'LAND' && !portrait);
function lkTarget(P, portrait) { const L = CAMLK; let t = 0; const tH = Math.tan(camera.fov * Math.PI / 360), r = -CAMRIG.pitch * Math.PI / 180 * (1 - TPS.k), sh = 2 * (PFRAME.s || 0);
  const airUp = !P.grounded && P.vel.y > 2.5; /* (827) rising (a wall-run flip / launch): no look-up from shots or flyers there */
  if (!airUp && lkOn(L.shots, portrait) && L.amt > 0) for (const list of [bullets, rockets]) for (const b of list) { const v = b.v; if (!v || b.by || !(b.age < L.life)) continue;
    const sp = v.length(); if (sp < .01) continue; const up = v.y / sp; if (up > .15) t = Math.max(t, L.amt * Math.min(1, (up - .15) / .35)); }
  if (!airUp && lkOn(L.fly, portrait) && typeof golems !== 'undefined')
    for (const G of golems) { if (!G || !G.alive || !(G.flyer || G.wasp || G.kasa)) continue; const p = G.c || G.pos; if (!p || p.distanceTo(P.pos) > L.near || p.y < P.pos.y + 2) continue;
      L.v.copy(p).project(camera); if (!(L.v.z < 1) || Math.abs(L.v.x) > 1.3) continue;
      if (L.v.y + sh <= .62) continue; const top = .62 - sh; /* (827) judged in the SHOWN frame: the lens shift lifts everything by 2 s in NDC (808 judged the unshifted one) */
      const need = (Math.atan(L.v.y * tH) - r - Math.atan(top * tH)) * 180 / Math.PI; t = Math.max(t, Math.min(L.flyMax, need)); }
  return Math.min(t, 14) * Math.PI / 180; }
// LOCK FRAMING (build 828, his: "little flyers over me, I was shooting them with the pistol and it would lock on them, but they'd be so high they were literally
// ABOVE my screen ... a very subtle zoom out or a very subtle tilt, or both, neither very much, working together"). The aim's LOCK (the release-fire lock /
// hold pick, else the crosshair's pick) while she is firing at it (and 1.5 s after the last shot): a small pitch-up AND a small fov widen, solved together so
// the target sits under CAMLK.lockTop of the SHOWN frame (lens shift included). LOOK-UP ZOOM % of the job goes to the widen, the rest to the tilt, each
// capped (12 deg tilt, +10 deg fov; half that in portrait), and never so far that her feet leave the bottom (-.9). In at rate 4, out slowly (1.2, ~1.5 s).
// (build 831, his on 830: "the downward camera, when you're flying in the air and you shoot your guns down and the camera looks down so you can see where
// you're shooting, doesn't work anymore"). MEASURED (a three.js check of the down-shot frame): once DSCAM tips the view down over her, anything at her altitude
// -- every flyer, and the aim's lock / pick -- projects 2-3 screen-heights ABOVE the top, so 827's flyer framing (7 deg) and LOCK FRAMING (12 deg + 10 deg of
// fov) both sat at their caps pulling the view back UP against the down-look, and the rising guard held the look point on her while the jetpack climbs.
// Now a down-shot OWNS the pitch: the down-aim (P.downT / the bend P.downK), the down-shot camera live (DSCAM), or one of her shots heading steeply down
// in the air in the last .6 s -> no look-ups, no widen (eased out at 6), no rising guard. DSCAM itself is untouched.
function lkDownOwns(P) { const L = CAMLK; if (P.grounded || (typeof acfOn === 'function' && acfOn())) { L.downT = 0; return false; } /* (1109 ACF) the gun owns the air camera */
  let d = (P.downT > 0) || (P.downK || 0) > .05 || (P.downBend || 0) < -.05 || (P.dropBend || 0) < -.05 /* (833) the bend itself, not DSCAM.a: the fallback look-down must not hold itself on */;
  /* (1064, his: "flying with the jetpack, shooting straight ahead, it did the LOOK-DOWN camera ... I wasn't holding down") the old scan here counted ANY of her
     shots heading steeply down -- the vertical AUTO-AIM pulling a forward shot onto a bot far below armed the down-shot camera, whose fallback then tipped the
     view until the floor under her was on screen (straight down). Now only HIS down-aim owns it: the down gesture / hold (input.downShot, RF.dsHold), the
     down-shot pose (P.downT and its bends, above) or the release down-shot (rel, below). Auto-aim alone never does (see camAimTilt for its gentle tilt). */
  if (!d && (input.downShot || (typeof RF !== 'undefined' && RF.dsHold))) d = true;
  let rel = false; if (typeof RF !== 'undefined' && RF.downRelT) { const t = RF.downRelT, age = t > 1e5 ? (performance.now() - t) / 1000 : (typeof clock === 'number' ? clock - t : 9); rel = age >= 0 && age < L.linger; } /* (836) the aim's released down-shot (09 RF.downRelT: ms or game s) */
  if (d || rel) L.downT = Math.max(L.downT || 0, d ? L.linger : .05); else L.downT = Math.max(0, (L.downT || 0) - (P.dtLast || .016)); return L.downT > 0; } /* (836) held L.linger (1.3 s) after the last down-shot: he sees it land; a new one re-arms it (no bob) */
function lkLock(P, portrait) { const L = CAMLK; L.lockA = 0; L.lockF = 0; if (!lkOn(L.lock, portrait) || !(L.shotT > 0)) return;
  const c = [typeof RF !== 'undefined' && (RF.lockC || RF.holdC), typeof XH !== 'undefined' && XH.tgt && XH.tgtC].find(C => C && !aimGone(C)); if (!c) return;
  const pt = c.pt(); if (!pt || pt.distanceTo(P.pos) > 90) return; L.v.copy(pt).project(camera); if (!(L.v.z < 1) || Math.abs(L.v.x) > 1.6) return;
  const maxA = (portrait ? L.capP : L.capL) * Math.PI / 180, maxF = portrait ? L.fovP : L.fovL, /* (843) caps raised: 12 / +10 deg left a high lock above the landscape frame */ base = camera.fov - L.df, tHc = Math.tan(camera.fov * Math.PI / 360), tH0 = Math.tan(base * Math.PI / 360);
  const r = -CAMRIG.pitch * Math.PI / 180 * (1 - TPS.k), sh = 2 * (PFRAME.s || 0), top = L.lockTop - sh, th = Math.atan(L.v.y * tHc);
  const a0 = th - r - Math.atan(top * tH0); if (a0 <= 0) return;
  L.v.set(P.pos.x, P.pos.y + 1.7, P.pos.z).project(camera); const ph = Math.atan(L.v.y * tHc); /* (843) her HEAD (was her feet): while she shoots a lock high up, the target wins over her legs, never over her */
  let a = Math.min(maxA, a0 * (1 - L.zoom / 100)), f = 0;
  for (let n = 0; n < 6; n++) { const tH1 = Math.max(tH0, Math.tan(th - r - a) / Math.max(.05, top)); f = Math.min(maxF, Math.max(0, 2 * Math.atan(tH1) * 180 / Math.PI - base));
    const tHf = Math.tan((base + f) * Math.PI / 360); if (Math.tan(ph - r - a) / tHf + sh >= -.92 || a < .002) break; a *= .85; }
  L.lockA = a; L.lockF = f; }
function camPitch(P, dt, portrait) { if (selecting || GF.local) { CAMLK.a = CAMLK.df = 0; return; } const L = CAMLK;
  if (Math.abs(input.turn || 0) > .05 || TPS.k > .5 || PU.act || PU.pitch || (LI.locked && LI.htf)) L.dragT = L.yield; /* (06 3D aim: PUSH-UP / HOLD) the aim owns the pitch (06 faCam + its FRAME KEEP): no shot-follow lift on top */ else L.dragT = Math.max(0, L.dragT - dt);
  const ns = typeof RF !== 'undefined' ? RF.nShot || 0 : 0; if (input.firing || (typeof RF !== 'undefined' && RF.hold) || ns !== L.ns0) L.shotT = 1.5; else L.shotT = Math.max(0, (L.shotT || 0) - dt); L.ns0 = ns;
  camera.updateMatrixWorld(); let ta = 0, tf = 0; const down = L.downT > 0;
  if (L.dragT <= 0 && !down) { ta = lkTarget(P, portrait); lkLock(P, portrait);
    if (L.lockA > 0 || L.lockF > 0) { L.holdT = .25; L.hA = L.lockA; L.hF = L.lockF; } else if ((L.holdT = Math.max(0, (L.holdT || 0) - dt)) > 0) { L.lockA = L.hA; L.lockF = L.hF; }
    ta = Math.max(ta, L.lockA); tf = L.lockF; }
  if (down) L.holdT = 0; const out = down ? 6 : 1.2; /* (831) a down-shot clears the look-ups quickly */
  const ea = 1 - Math.exp(-(ta > L.a ? 4 : out) * dt), ef = 1 - Math.exp(-(tf > L.df ? 4 : out) * dt); L.a += (ta - L.a) * ea; L.df += (tf - L.df) * ef; if (L.a < 1e-4) L.a = 0; if (L.df < .01) L.df = 0;
  const pitch = -CAMRIG.pitch * Math.PI / 180 * (1 - TPS.k) + L.a; if (Math.abs(pitch) < 1e-5) return; camera.rotateX(pitch); camera.updateMatrixWorld(); }
function lkUndo(v) { const a = CAMLK.a; if (!a || !isFinite(v.y)) return; const tH = Math.tan(camera.fov * Math.PI / 360); v.y = Math.tan(Math.atan(v.y * tH) + a) / tH; } /* her NDC as if the view had not looked up */
function camFloor() { if (selecting || GF.local) return; let f = floorBelow(camPos.x, camPos.z, camPos.y + .5); if (typeof arrGround === 'function') f = Math.max(f, arrGround(camPos.x, camPos.z, camPos.y));
  if (camPos.y < f + 1) camPos.y = f + 1; }
setTimeout(() => { const sec = 'CAMERA'; const b = document.createElement('button'), l = () => b.textContent = 'CAM LOWER: ' + (CAMRIG.lower ? 'ON (down 5.5 m, aimed up 4 deg)' : 'OFF (the old camera)'); l();
  const steps = [];
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CAMRIG.lower = !CAMRIG.lower; [CAMRIG.dh, CAMRIG.pitch] = CAMRIG.pre[CAMRIG.lower ? 'on' : 'off']; camRigSave(); l(); for (const r of steps) if (r) r(); }); perfRow(sec, b);
  if (typeof perfStep === 'function') {
    steps.push(perfStep('CAM HEIGHT', () => CAMRIG.dh, x => { CAMRIG.dh = x; camRigSave(); }, .5, -12, 8, x => (x > 0 ? '+' : '') + x.toFixed(1) + ' m', 'CAMERA'));
    steps.push(perfStep('CAM PITCH (- = look up)', () => CAMRIG.pitch, x => { CAMRIG.pitch = x; camRigSave(); }, 1, -20, 20, x => (x > 0 ? '+' : '') + x.toFixed(0) + ' deg', 'CAMERA')); } }, 0);
setTimeout(() => { const cyc = ['OFF', 'LAND', 'BOTH'], nm = m => m === 'OFF' ? 'OFF' : m === 'LAND' ? 'ON (landscape)' : 'ON (both)';
    for (const [key, lab] of [['lock', 'LOCK FRAMING'], ['shots', 'LOOK-UP ON SHOTS'], ['fly', 'FLYER FRAMING']]) { const x = document.createElement('button'), xl = () => x.textContent = lab + ': ' + nm(CAMLK[key]); xl();
      x.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CAMLK[key] = cyc[(cyc.indexOf(CAMLK[key]) + 1) % 3]; camLkSave(); xl(); }); perfRow('CAMERA', x); }
    perfStep('LOOK-UP AMOUNT', () => CAMLK.amt, x => { CAMLK.amt = x; camLkSave(); }, 1, 0, 20, x => x.toFixed(0) + ' deg', 'CAMERA');
    perfStep('LOOK-UP ZOOM %', () => CAMLK.zoom, x => { CAMLK.zoom = x; camLkSave(); }, 5, 0, 100, x => x.toFixed(0) + ' %', 'CAMERA'); }, 0);

// ROBOT SOUND (perf panel > AUDIO, build 801): cycles the robot sets (CHIRPY / GLITCH / DEEP SERVO / DROID / CUTE BLOOP / MIXED / OLD; santa.robotsnd) --
// the robot enemies + mechs + ROBOTHEAD's voice -- and a PREVIEW row: one button per event (idle / alert / windup / hurt / death / step). (06 robotSfx)
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'ROBOT SOUND: ' + ROBOTSND.name[ROBOTSND.set]; lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); const L = ROBOTSND.sets; ROBOTSND.set = L[(L.indexOf(ROBOTSND.set) + 1) % L.length];
    try { localStorage.setItem('santa.robotsnd', ROBOTSND.set); } catch (er) {} rbLoad(ROBOTSND.set); lbl(); setTimeout(() => robotSfx('alert', null, { force: true }), 350); });
  perfRow('AUDIO', b);
  const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;align-items:center'; const lab = document.createElement('span'); lab.textContent = 'ROBOT PREVIEW: '; d.appendChild(lab);
  for (const ev of ROBOTSND.ev) { const q = document.createElement('button'); q.textContent = ev.toUpperCase(); d.appendChild(q);
    q.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); rbLoad(ROBOTSND.set);
      if (ROBOTSND.set === 'old') { robotVoice({ idle: 'light', alert: 'kiai', windup: 'big', hurt: 'hurtl', death: 'down', step: 'light' }[ev]); return; } /* OLD: the synth voice (enemies were silent) */
      if (!robotSfx(ev, null, { force: true })) setTimeout(() => robotSfx(ev, null, { force: true }), 400); }); } /* a set's first tap may still be loading: one retry */
  perfRow('AUDIO', d); }

// SURFACE STEPS (perf panel > AUDIO, build 807): ON = her footsteps + landings sound like what is under her (05 surfAt / sfxStep); OFF = the old four sets.
// STEP VOLUME (0-2, santa.stepvol) and a LIVE readout of the surface tag under her feet (and where it came from: block / tag / box / street / ground / high).
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'SURFACE STEPS: ' + (SURFSND.on ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SURFSND.on = !SURFSND.on; try { localStorage.setItem('santa.surfsnd', SURFSND.on ? '1' : '0'); } catch (er) {} lbl(); });
  perfRow('AUDIO', b);
  const d = document.createElement('div'); d.style.cssText = 'display:flex;gap:6px;align-items:center'; const l = document.createElement('span'), r = document.createElement('input');
  r.type = 'range'; r.min = '0'; r.max = '2'; r.step = '.05'; r.value = String(SURFSND.vol); r.style.width = '120px'; const lv = () => l.textContent = 'STEP VOLUME ' + Math.round(SURFSND.vol * 100) + '%'; lv();
  r.addEventListener('input', () => { SURFSND.vol = parseFloat(r.value) || 0; try { localStorage.setItem('santa.stepvol', String(SURFSND.vol)); } catch (er) {} lv(); });
  for (const ev of ['pointerdown', 'touchstart']) r.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  d.append(l, r); perfRow('AUDIO', d);
  const o = document.createElement('div'); o.textContent = 'SURFACE: -'; perfRow('AUDIO', o);
  setInterval(() => { if (!o.offsetParent) return; try { const P = player; o.textContent = 'SURFACE: ' + (P.grounded ? stepSurf(P.pos.x, P.pos.y, P.pos.z).toUpperCase() + ' (' + SURFSND.why + ')' : 'in the air (last ' + SURFSND.cur + ')'); } catch (e) {} }, 300); }

// SLIDE SURFACE (perf panel > AUDIO, build 811): ON = a surface scrape bed under the plasma grind while she slides (asphalt grit / concrete scrape / metal
// screech / wood rub / grass + dirt swish / glass squeak / water spray; 06 slsTick); OFF = the grind alone. (santa.slsurf)
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'SLIDE SURFACE: ' + (SLS.on ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLS.on = !SLS.on; try { localStorage.setItem('santa.slsurf', SLS.on ? '1' : '0'); } catch (er) {} lbl(); });
  perfRow('AUDIO', b); }

// ENEMY STEPS (perf panel > AUDIO, build 812): ON = golems / mechs / spiders / the giant robot step on what is under them (05 enemyStep: heavier by size, distance
// falloff, max 4 at once); a volume slider 0-200%. (santa.estep, santa.estepvol)
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'ENEMY STEPS: ' + (ESTEP.on ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ESTEP.on = !ESTEP.on; try { localStorage.setItem('santa.estep', ESTEP.on ? '1' : '0'); } catch (er) {} lbl(); });
  perfRow('AUDIO', b);
  const d = document.createElement('div'); d.style.cssText = 'display:flex;gap:6px;align-items:center'; const l = document.createElement('span'), r = document.createElement('input');
  r.type = 'range'; r.min = '0'; r.max = '2'; r.step = '.05'; r.value = String(ESTEP.vol); r.style.width = '120px'; const lv = () => l.textContent = 'ENEMY STEP VOLUME ' + Math.round(ESTEP.vol * 100) + '%'; lv();
  r.addEventListener('input', () => { ESTEP.vol = parseFloat(r.value) || 0; try { localStorage.setItem('santa.estepvol', String(ESTEP.vol)); } catch (er) {} lv(); });
  for (const ev of ['pointerdown', 'touchstart']) r.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  d.append(l, r); perfRow('AUDIO', d); }

// GUN SOUNDS (perf panel > AUDIO, build 827): SYNTH = the synthwave / arcade gun set (06 GSYN; default) / CLASSIC = the recorded guns. Tap = switch + a sample shot.
// A preview row: one button per SYNTH sound (pistol / uzi / auto / rifle / shotgun / MG / rocket / seekers / boom / throw). (santa.gunsyn)
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'GUN SOUNDS: ' + (GSYN.on ? 'SYNTH' : 'CLASSIC'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); GSYN.on = !GSYN.on; try { localStorage.setItem('santa.gunsyn2', GSYN.on ? '1' : '0'); } catch (er) {} lbl();
    if (!gsynFire(GUNS.pistol)) sfxPistol(); });
  perfRow('AUDIO', b);
  const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;align-items:center'; const lab = document.createElement('span'); lab.textContent = 'SYNTH PREVIEW: '; d.appendChild(lab);
  const P = { PISTOL: () => gsyn('gs_pistol', .55, .94, 1.06), UZI: () => gsyn('gs_uzi', .3, .93, 1.08), AUTO: () => gsyn('gs_auto', .42, .94, 1.06), RIFLE: () => gsyn('gs_rifle', .6, .96, 1.04),
    SHOTGUN: () => gsyn('gs_shotgun', .75, .95, 1.05), MG: () => { sfxMG('s', 'start'); let n = 0; const iv = setInterval(() => { if (++n > 18) { clearInterval(iv); sfxMG('s', 'stop'); } else sfxMG('s', 'loop'); }, 100); return true; },
    ROCKET: () => gsyn('gs_rocket', .75, .94, 1.06), SEEKERS: () => gsyn('gs_seek', .55, .96, 1.04), BOOM: () => gsyn('gs_boom', .8, .95, 1.05), THROW: () => gsyn('gs_throw', .5, .92, 1.08) };
  for (const k in P) { const q = document.createElement('button'); q.textContent = k; d.appendChild(q);
    q.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); const on = GSYN.on; GSYN.on = true; try { P[k](); } catch (er) {} GSYN.on = on; }); }
  perfRow('AUDIO', d); }

// RATTLE SOUNDS (perf panel > AUDIO, build 832): NEW = the power-up chime + one soft throttled 'tok' per landing robot plate; OLD = k_powerup + the
// unthrottled stone knocks (the 'snake rattle'). Each tap previews the power-up sound of the chosen side. (santa.rattle, 06 RATTLE)
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'RATTLE SOUNDS: ' + (RATTLE.on ? 'NEW' : 'OLD'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); RATTLE.on = !RATTLE.on; try { localStorage.setItem('santa.rattle', RATTLE.on ? '1' : '0'); } catch (er) {} lbl(); sfxSet('powerup', .8); });
  perfRow('AUDIO', b); }

// OCCLUDER AVOID (build 835, his: "when I'm running around the city taking footage, every time I have a great run going, buildings get between me and the
// camera, my whole camera is covered by a building ... I want the camera to MOVE so that doesn't happen. The x-ray at least works, but it looks bad").
// WHY the smart cam failed in the city (read from 687's code; not measured live): OUTDOORS it waited SMC.delay (.7 s) of continuous block before it pulled
// in (and one clear frame -- a gap between two buildings -- restarted the count), and every 'breaking' move (roll, slide, dash, jet dash, melee, slam)
// froze it for SMC.hold (1.2 s) -- a parkour run is a chain of those, so the camera sat behind the building with the x-ray on. It never swung either.
// Now, while she is OUTSIDE (not enclosed, not inside a solid, not slamming / carving):
//  PULL-IN  the boom shortens at once to the nearest clear distance (the same cast: the block grid + the wide STATIC boxes; thin posts / props are skipped
//           and faded), eased in quick (inR) and back out slower (out).
//  SWING    blocked for more than OCC.after s: probe 10 candidate booms (turned +-.3 / .6 / .9 rad about her, and raised 4 / 8 m) and ease to the clear one
//           nearest the current one (rate 2.5); back to 0 once the plain boom has been clear for 1 s. Only the CAMERA swings: camYaw (her controls) is untouched.
//  BOTH     (default) the swing finds a clear line, the pull-in covers the frames until it gets there.
// X-RAY ONLY INSIDE (default ON): the see-through ghost shows only inside / smashing through; outdoors the camera moves instead.
// (1123, his: "the camera moves left / right dodging buildings, but sometimes so far your character is out of frame -- and sometimes unnecessarily"): the swing is
// capped (OCC.maxYo rad, perf CAM SIDE SHIFT MAX), it needs OCC.after s of real block to start (was .25), goes back after OCC.back s clear (was 1) and waits
// OCC.cool s before swinging again (hysteresis: no flicking); and the IN-FRAME clamp (perf, ON): after the look, her chest is kept inside OCC.lim of the
// frame's width (15 %..85 %) by turning the look point toward her -- she is never off screen. Debug: OCC.dbg { sx (her screen x, 0..1), yo (deg), fix }.
const OCC = { maxYo: .6, back: .5, cool: .8, coolT: 0, inFrame: true, lim: .7, dbg: { sx: .5, yo: 0, fix: 0 }, mode: 'BOTH', xrayIn: true, after: .45, yo: 0, ho: 0, tyo: 0, tho: 0, blk: 0, clr: 0, probeT: 0, base: new THREE.Vector3(), c: new THREE.Vector3() };
try { const m = localStorage.getItem('santa.occmode'); if (['PULL-IN', 'SWING', 'BOTH'].includes(m)) OCC.mode = m; if (localStorage.getItem('santa.occxray') === 'OFF') OCC.xrayIn = false; const y = parseFloat(localStorage.getItem('santa.occmaxyo')); if (y >= 0 && y <= .9) OCC.maxYo = y; if (localStorage.getItem('santa.occframe') === 'OFF') OCC.inFrame = false; } catch (e) {}
const _cif = new THREE.Vector3(), _cif2 = new THREE.Vector3();
function camInFrame(P) { const O = OCC; O.dbg.yo = +(O.yo * 57.3).toFixed(1); if (selecting || GF.local || !model) return; camera.updateMatrixWorld(); _cif.set(P.pos.x, P.pos.y + 1.1, P.pos.z);
  let x = _cif2.copy(_cif).project(camera).x; O.dbg.sx = +((x + 1) / 2).toFixed(2); O.dbg.fix = 0; if (!O.inFrame || TPS.k > .5 || faOn() || _cif2.z > 1) return; /* (FREE 3D) never re-aimed: the drag owns it */
  for (let i = 0; i < 4 && Math.abs(x) > O.lim; i++) { _v.lerp(_cif, Math.min(.6, (Math.abs(x) - O.lim) * 1.2 + .08)); camera.lookAt(_v); camera.updateMatrixWorld(); x = _cif2.copy(_cif).project(camera).x; O.dbg.fix++; }
  O.dbg.sx = +((x + 1) / 2).toFixed(2); }
// BLAST RECOVER (Colin, Dec 6: "when you get exploded you fly the whole arc and hit the ground -- a way to RECOVER early: partway through, mashing tap or swipe
// lets you FLIP OUT of it and land on your feet"). Once BR.start of the predicted flight has passed (her launch speed + height -> the time to the ground), every
// tap / swipe (any touch on the screen; Space / the pad's A) counts; BR.need of them = she flips out: the knock-down ends, a front flip (09 flipStart), the air
// is hers again (jets, double jump spent). Before the window nothing counts; without mashing it plays as before. A small ring at the thumb fills with the count
// (no text, no glow). Bots: a launched bot recovers with BR.botChance at a random moment in its window (its own flip clip); online the pose stream carries
// the flip to the other phones. Perf PLAYER & MOVES: BLAST RECOVER ON / OFF, its START (of the flight) and TAPS.
const BR = { on: true, start: .35, need: 3, botChance: .45, n: 0, live: false, el: null, x: 0, y: 0, n0: 0 };
try { const o = JSON.parse(localStorage.getItem('santa.br') || 'null'); if (o) { if (o.on != null) BR.on = !!o.on; if (o.start >= .1 && o.start <= .95) BR.start = +o.start; if (o.need >= 1 && o.need <= 10) BR.need = +o.need; } } catch (e) {}
const brSave = () => { try { localStorage.setItem('santa.br', JSON.stringify({ on: BR.on, start: BR.start, need: BR.need })); } catch (e) {} };
addEventListener('pointerdown', e => { if (BR.live) { BR.n++; BR.x = e.clientX; BR.y = e.clientY; } }, true);
addEventListener('keydown', e => { if (BR.live && !e.repeat && (e.code === 'Space' || e.code === 'KeyF')) { BR.n++; BR.x = innerWidth * .8; BR.y = innerHeight * .75; } }, true);
function brFlightT(vy, h) { const g = Math.abs(GRAV) || 24; return Math.max(.35, (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * Math.max(0, h)))) / g); }
function brRing(k) { if (!BR.el) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', 64); s.setAttribute('height', 64); s.style.cssText = 'position:fixed;z-index:8;pointer-events:none;opacity:0;transition:opacity .12s';
    s.innerHTML = '<circle cx="32" cy="32" r="24" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="3"/><circle class="f" cx="32" cy="32" r="24" fill="none" stroke="rgba(255,120,220,.85)" stroke-width="3" stroke-linecap="round" transform="rotate(-90 32 32)" stroke-dasharray="0 151"/>';
    document.body.appendChild(s); BR.el = s; }
  if (k < 0) { BR.el.style.opacity = '0'; return; } const x = BR.x || innerWidth * .8, y = BR.y || innerHeight * .75; BR.el.style.left = (x - 32) + 'px'; BR.el.style.top = (y - 32) + 'px'; BR.el.style.opacity = '1';
  BR.el.querySelector('.f').setAttribute('stroke-dasharray', (151 * clamp(k, 0, 1)).toFixed(1) + ' 151'); }
function brIdle() { if (BR.live) { BR.live = false; brRing(-1); } }
function brTick(P, dt) { const K = P.kd; if (K.brT == null) { K.brT = brFlightT(P.vel.y, P.pos.y - groundUnder(P.pos.x, P.pos.z, P.pos.y + .5)); }
  const open = BR.on && !P.down && !selecting && K.t >= BR.start * K.brT; if (open && !BR.live) BR.n = 0; /* only taps INSIDE the window count */ BR.live = open;
  if (!open) { brRing(-1); return false; } brRing(BR.n / BR.need);
  if (BR.n < BR.need) return false;
  // FLIP OUT: the knock-down ends, a front flip, the air is hers
  BR.live = false; brRing(-1); P.kd = null; P.jumps = 2; P.vel.y = Math.max(P.vel.y, 3.5); const hs = Math.hypot(P.vel.x, P.vel.z); if (hs > .5) P.yaw = Math.atan2(P.vel.x, P.vel.z);
  try { flipStart(null); } catch (e) {} sfxSet('whoosh', .6, 1.3, 1.5); haptic(25); BR.n0++;
  for (let q = 0; q < 10; q++) { const a = q / 10 * 6.283; puff(P.pos.clone().setY(P.pos.y + .9), new THREE.Vector3(Math.cos(a) * 2.5, rand(-.5, .5), Math.sin(a) * 2.5), .35, .15, .5, 0xffffff, 0xff7ad8, true, .6, 3); }
  return true; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLAST RECOVER: ' + (BR.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BR.on = !BR.on; brSave(); l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { perfStep('BLAST RECOVER START (of the flight)', () => BR.start, x => { BR.start = x; brSave(); }, .05, .1, .95, x => Math.round(x * 100) + ' %'); perfStep('BLAST RECOVER TAPS', () => BR.need, x => { BR.need = x; brSave(); }, 1, 1, 10, x => x + ' taps'); } }, 0);
function occCand(yo, ho, out) { const S = SMC, dx = OCC.base.x - S.piv.x, dz = OCC.base.z - S.piv.z, c = Math.cos(yo), s = Math.sin(yo);
  return out.set(S.piv.x + dx * c + dz * s, OCC.base.y + ho, S.piv.z - dx * s + dz * c); }
function occClear(p) { const S = SMC, dx = p.x - S.piv.x, dy = p.y - S.piv.y, dz = p.z - S.piv.z, L = Math.hypot(dx, dy, dz); if (L < .01) return true;
  return !(smcCast(S.piv.x, S.piv.y, S.piv.z, dx / L, dy / L, dz / L, S.skip, L, S.r) < L); }
function occSwing(P, dt, inside) { const O = OCC; O.base.copy(camPos);
  const swing = !wallbOn() && SMC.mode === 'SMART' && !inside && (O.mode === 'SWING' || O.mode === 'BOTH') && TPS.k < .5 && !faOn(); /* (WALL BEHIND: SHORTEN) never swings / rises */ /* (FREE 3D) no auto-yaw: the drag owns the camera */
  if (swing && (O.probeT -= dt) <= 0) { O.probeT = .2; /* 5 Hz */
    const cur = occClear(occCand(O.yo, O.ho, O.c)), base = O.yo === 0 && O.ho === 0 ? cur : occClear(O.base);
    O.blk = cur ? 0 : O.blk + .2; O.clr = base ? O.clr + .2 : 0;
    O.coolT = Math.max(0, O.coolT - .2); if (O.blk > O.after && O.coolT <= 0) { let best = null, bd = 1e9;
      for (const ho of [0, 4, 8]) for (const yo of [0, .3, -.3, .6, -.6, .9, -.9]) { if (!ho && !yo) continue; if (Math.abs(yo) > O.maxYo + 1e-6) continue; /* (1123) capped */ const d = Math.abs(yo - O.yo) + Math.abs(ho - O.ho) * .08;
        if (d < bd && occClear(occCand(yo, ho, O.c))) { bd = d; best = [yo, ho]; } }
      if (best) { O.tyo = best[0]; O.tho = best[1]; O.blk = 0; } }
    if (O.clr >= O.back && (O.tyo || O.tho)) { O.tyo = 0; O.tho = 0; O.coolT = O.cool; } } /* (1123) back sooner, then a short hold before the next swing */
  if (!swing) { O.tyo = 0; O.tho = 0; }
  const e = 1 - Math.exp(-(swing ? 2.5 : 4) * dt); O.yo += (O.tyo - O.yo) * e; O.ho += (O.tho - O.ho) * e;
  if (Math.abs(O.yo) < 1e-3 && Math.abs(O.ho) < 1e-2) { O.yo = 0; O.ho = 0; return; }
  occCand(O.yo, O.ho, camPos); }
setTimeout(() => { const M = ['BOTH', 'PULL-IN', 'SWING'], b = document.createElement('button'), l = () => b.textContent = 'OCCLUDER AVOID: ' + OCC.mode; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); OCC.mode = M[(M.indexOf(OCC.mode) + 1) % 3]; try { localStorage.setItem('santa.occmode', OCC.mode); } catch (er) {} l(); }); perfRow('CAMERA', b);
  { const w = document.createElement('button'), wl = () => w.textContent = 'WALL BEHIND: ' + (wallbOn() ? 'SHORTEN + SEE-THROUGH (no swing / rise; the wall faded)' : 'OLD (836: swing / raise the camera)'); wl();
    w.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WALLB.mode = wallbOn() ? 'OLD' : 'SHORTEN'; try { localStorage.setItem('santa.wallb', WALLB.mode); } catch (er) {} wl(); SMC.sweepT = 0; }); perfRow('CAMERA', w); }
  const x = document.createElement('button'), xl = () => x.textContent = 'X-RAY ONLY INSIDE: ' + (OCC.xrayIn ? 'ON' : 'OFF'); xl();
  x.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); OCC.xrayIn = !OCC.xrayIn; try { localStorage.setItem('santa.occxray', OCC.xrayIn ? 'ON' : 'OFF'); } catch (er) {} xl(); }); perfRow('CAMERA', x);
  const f = document.createElement('button'), fl = () => f.textContent = 'CAM IN-FRAME CLAMP: ' + (OCC.inFrame ? 'ON' : 'OFF'); fl(); /* (1123) */
  f.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); OCC.inFrame = !OCC.inFrame; try { localStorage.setItem('santa.occframe', OCC.inFrame ? 'ON' : 'OFF'); } catch (er) {} fl(); }); perfRow('CAMERA', f);
  if (typeof perfStep === 'function') perfStep('CAM SIDE SHIFT MAX', () => OCC.maxYo, v => { OCC.maxYo = v; try { localStorage.setItem('santa.occmaxyo', v); } catch (e) {} }, .1, 0, .9, v => Math.round(v * 57.3) + ' deg'); }, 0);

// ---------------------------------------------------------------- (860) CRASH BREADCRUMB (his 858: "it blanked, went white, then reset" -- iOS killing the tab; the
// game never reloads itself). Every 5 s (and at once on an error / a lost GL context / leaving) the state goes to localStorage 'santa.crumb': build, title / play,
// hero, seconds up, GPU geometries / textures, JS heap, the last error. A clean exit (pagehide) marks it clean. On the next boot an UNCLEAN crumb = the last
// session died: perf DEBUG shows it once (LAST SESSION ...) with the best guess (contextlost / an error / killed in the background / killed while playing:
// most likely memory). No reload is ever triggered here.
const CRUMB = { t0: performance.now(), err: '', why: '', hid: 0, last: null, pk: { geo: 0, tex: 0, heap: 0, objs: 0 } };
/* (871, his 866 crumb was a 14 s TITLE session killed in the BACKGROUND that overwrote the real combat death): a HISTORY of the last 5 sessions (santa.crumbs),
   each with its END: clean / background (likely benign: it went hidden, then iOS reclaimed it) / webgl context lost / after an error / KILLED WHILE PLAYING
   (visible: the real alarm, most likely memory). Every unseen unclean one shows in perf DEBUG, newest first, play deaths in bold red; opening the panel marks
   them seen. iOS has no performance.memory, so each crumb carries our own counters (objects / meshes / lights / debris / drops / geo / tex / programs) now
   and their PEAK over the last 30 s, plus the FRAME TIMES of the last 10 s (avg fps, worst frame, long frames > 50 / 100 ms: an OOM often stalls first). */
function crumbEnd(p) { if (p.clean) return { k: 'clean', t: 'clean exit' }; if (p.why) return { k: 'gl', t: p.why };
  if (p.hid) return { k: 'bg', t: 'background (likely benign): it went hidden, then the phone reclaimed it' };
  if (p.err) return { k: 'err', t: 'after an error: ' + p.err };
  return { k: p.st === 'play' ? 'play' : 'title', t: 'KILLED WHILE ' + (p.st === 'play' ? 'PLAYING' : 'ON THE TITLE') + ' (visible) -- most likely memory' }; }
try { const prev = JSON.parse(localStorage.getItem('santa.crumb') || 'null'); let H = []; try { H = JSON.parse(localStorage.getItem('santa.crumbs') || '[]'); } catch (e) {} if (!Array.isArray(H)) H = [];
  if (prev && prev.at && !H.some(h => h.at === prev.at)) { prev.end = crumbEnd(prev); prev.seen = prev.clean ? 1 : 0; H.push(prev); while (H.length > 5) H.shift(); localStorage.setItem('santa.crumbs', JSON.stringify(H)); }
  CRUMB.hist = H; if (prev && !prev.clean) CRUMB.last = prev; } catch (e) { CRUMB.hist = []; }
CRUMB.fh = []; CRUMB.ft = []; /* the last 30 s of counter samples; the last 10 s of frame times */
{ let lt = performance.now(); const tick = t => { const dt = t - lt; lt = t; CRUMB.ft.push([t, dt]); while (CRUMB.ft.length && t - CRUMB.ft[0][0] > 10000) CRUMB.ft.shift(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
function crumbFrames() { const F = CRUMB.ft; if (F.length < 2) return null; const span = (F[F.length - 1][0] - F[0][0]) / 1000 || 1; let worst = 0, l50 = 0, l100 = 0; for (const [, d] of F) { if (d > worst) worst = d; if (d > 50) l50++; if (d > 100) l100++; }
  return { fps: Math.round(F.length / span), worst: Math.round(worst), l50, l100 }; }
/* (build 864) the PAD breadcrumb (his 861: the controls died after a gun pickup / ~15 min): pad id, connected, s since its last input, reconnects, why it last
   reset, the input modes live (06 gpModes) -- plus the frame-error count + last message (a system throwing every frame = rendering on, input dead) */
function crumbPad() { try { return { id: (GP.id || '').slice(0, 40), conn: GP.conn ? 1 : 0, lastIn: GP.lastT ? Math.round((performance.now() - GP.lastT) / 1000) : null, re: GP.n || 0, why: GP.why || '', modes: gpModes().join(',') }; } catch (e) { return { e: String(e.message).slice(0, 60) }; } }
function crumbFx() { /* (867) the effect counts right now: debris bits, drops, enemies, scene objects / meshes / lights */ let objs = 0, meshes = 0, lights = 0; scene.traverse(o => { objs++; if (o.isMesh) meshes++; if (o.isLight && o.intensity > 0) lights++; });
  const n = v => (v ? v.length : 0); return { objs, meshes, lights, bits: n(robotBits), drops: n(GREENS) + n(CORES), robots: n(robots), foes: n(golems), progs: renderer.info.programs ? renderer.info.programs.length : 0 }; }
function crumbSave(clean) { try { const m = renderer.info.memory, pm = performance.memory;
  localStorage.setItem('santa.crumb', JSON.stringify({ b: BUILD, at: new Date().toISOString(), st: selecting ? 'title' : 'play', hero: charId, up: Math.round((performance.now() - CRUMB.t0) / 1000),
    geo: m.geometries, tex: m.textures, heap: pm ? Math.round(pm.usedJSHeapSize / 1e6) : null, heroes: Object.keys(RECS).length, fx: CRUMB.fx, pk: CRUMB.pk, pk30: CRUMB.pk30, fr: crumbFrames(), vis: document.hidden ? 0 : 1, pad: crumbPad(), loopErr: LOOPERR.n ? LOOPERR.n + 'x ' + LOOPERR.msg + ' (' + Math.round((performance.now() - LOOPERR.t) / 1000) + ' s ago)' : '', err: CRUMB.err, why: CRUMB.why, hid: CRUMB.hid, clean: clean ? 1 : 0 })); } catch (e) {} }
setInterval(() => { try { const m = renderer.info.memory, pm = performance.memory, fx = CRUMB.fx = crumbFx(), P = CRUMB.pk; P.geo = Math.max(P.geo, m.geometries); P.tex = Math.max(P.tex, m.textures); P.objs = Math.max(P.objs, fx.objs); if (pm) P.heap = Math.max(P.heap, Math.round(pm.usedJSHeapSize / 1e6));
  CRUMB.fh.push({ ...fx, geo: m.geometries, tex: m.textures }); while (CRUMB.fh.length > 6) CRUMB.fh.shift(); const k30 = {}; for (const h of CRUMB.fh) for (const q in h) k30[q] = Math.max(k30[q] || 0, h[q]); CRUMB.pk30 = k30; } catch (e) {} crumbSave(false); }, 5000); /* (867) + peaks + effect counts */ setTimeout(() => crumbSave(false), 1500);
addEventListener('error', e => { CRUMB.err = String(e.message || e).slice(0, 160) + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : ''); crumbSave(false); });
addEventListener('unhandledrejection', e => { CRUMB.err = 'promise: ' + String(e.reason && e.reason.message || e.reason).slice(0, 150); crumbSave(false); });
renderer.domElement.addEventListener('webglcontextlost', () => { CRUMB.why = 'webgl context lost'; crumbSave(false); });
renderer.domElement.addEventListener('webglcontextrestored', () => { CRUMB.why = 'webgl context lost + restored'; crumbSave(false); });
addEventListener('pagehide', () => crumbSave(true));
document.addEventListener('visibilitychange', () => { CRUMB.hid = document.hidden ? 1 : 0; crumbSave(false); });
function crumbLine(L) { const e = L.end || crumbEnd(L), f = L.fr, k = L.pk30;
  return `${e.k === 'play' ? '!! ' : ''}${L.at} · build ${L.b} · ${L.st} · hero ${L.hero} · up ${L.up} s — ${e.t}` + ` | GPU geo ${L.geo} tex ${L.tex}` + (L.heap ? ` heap ${L.heap} MB` : '')
    + (L.fx ? ` | now: objs ${L.fx.objs} meshes ${L.fx.meshes} lights ${L.fx.lights} debris ${L.fx.bits} drops ${L.fx.drops} robots ${L.fx.robots} foes ${L.fx.foes} progs ${L.fx.progs}` : '')
    + (k ? ` | 30 s peak: objs ${k.objs} geo ${k.geo} tex ${k.tex} debris ${k.bits} foes ${k.foes}` : '') + (L.pk ? ` | session peak geo ${L.pk.geo} objs ${L.pk.objs}` : '')
    + (f ? ` | last 10 s: ${f.fps} fps, worst frame ${f.worst} ms, ${f.l50} frames > 50 ms, ${f.l100} > 100 ms` : '')
    + (L.pad ? ` | PAD ${L.pad.id || 'none'} conn ${L.pad.conn} last input ${L.pad.lastIn ?? '-'} s ago` : '') + (L.loopErr ? ` | frame errors: ${L.loopErr}` : ''); }
setTimeout(() => { const H = (CRUMB.hist || []).filter(h => !h.clean && !h.seen).reverse(); if (!H.length || typeof perfRow !== 'function') return;
  const box = document.createElement('div'); box.style.cssText = 'font:700 10px/1.4 system-ui;padding:4px 0;white-space:normal';
  const hd = document.createElement('div'); hd.style.cssText = 'font-weight:900;color:#ffd0d0;margin-bottom:2px'; hd.textContent = 'SESSIONS THAT ENDED UNEXPECTEDLY (newest first, since you last looked):'; box.appendChild(hd);
  for (const L of H) { const e = L.end || crumbEnd(L), d = document.createElement('div'); d.style.cssText = 'margin:2px 0;' + (e.k === 'play' ? 'color:#ff6a6a;font-weight:900' : e.k === 'bg' ? 'color:#9aa' : 'color:#ffb0b0'); d.textContent = crumbLine(L); box.appendChild(d); }
  perfRow('DEBUG', box); console.warn('[crumb]', H.map(crumbLine).join('\n')); if (window.JAX) { window.JAX.lastCrash = H[0]; window.JAX.crumbs = CRUMB.hist; }
  const seenT = setInterval(() => { const p = document.getElementById('perf'); if (!p || !p.classList.contains('on') || !box.isConnected || box.offsetParent === null) return; clearInterval(seenT);
    try { const A = JSON.parse(localStorage.getItem('santa.crumbs') || '[]'); for (const h of A) h.seen = 1; localStorage.setItem('santa.crumbs', JSON.stringify(A)); } catch (e) {} }, 2000); }, 0);
/* (build 864) LIVE: the pad + frame errors, in the perf panel's DEBUG (when the controls die with the game still running, open the panel and read this) */
setTimeout(() => { if (window.JAX) { window.JAX.padDbg = crumbPad; window.JAX.LOOPERR = LOOPERR; window.JAX.GP = GP; } if (typeof perfRow !== 'function') return; const d = document.createElement('div'); d.style.cssText = 'font:800 10px/1.4 system-ui;color:#bfe9ff;padding:4px 0;white-space:normal'; perfRow('DEBUG', d);
  setInterval(() => { if (!d.isConnected || d.offsetParent === null) return; const p = crumbPad(); d.textContent = `PAD ${p.id || 'none'} | conn ${p.conn} | last input ${p.lastIn ?? '-'} s ago | reconnects ${p.re} | reset: ${p.why || '-'} | modes: ${p.modes || '-'} | frame errors ${LOOPERR.n}${LOOPERR.n ? ': ' + LOOPERR.msg : ''}`; }, 1000); }, 0);

// AUDIO DEBUG (perf panel > AUDIO, build 865): the live audio state -- the context's state, live one-shot voices (+ peak), voices DROPPED by the cap,
// NaN / Infinity values caught before they reached a param, master-chain REBUILDS (a poisoned chain), RESUMES -- and AUDIO STRESS: a 10 s audio-only
// barrage (explosions + every gun + debris + robot calls, ~20 sounds / 100 ms, no world damage) to prove the cap holds and the sound survives.
{ const o = document.createElement('div'); o.textContent = 'AUDIO DEBUG: -'; perfRow('AUDIO', o);
  setInterval(() => { o.textContent = 'AUDIO DEBUG: ' + (AC ? AC.state : 'locked') + ' | voices ' + AG.live + ' (peak ' + AG.peak + ') | dropped ' + AG.drop + ' | NaN ' + AG.nan + ' | rebuilds ' + AG.rebuilds + ' | resumes ' + AG.resumes + ' | starts/s peak ' + AG.rateMax; }, 500);
  const b = document.createElement('button'); b.textContent = 'AUDIO STRESS (10 s)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); const t0 = performance.now(), sets = ['xboom', 'boom', 'gs_boom', 'shot', 'auto', 'rifle', 'gs_pistol', 'gs_uzi', 'gs_auto', 'imp_knock', 'deb_tok', 'bh_metal', 'bh_stone', 'clang', 'crash'];
    const iv = setInterval(() => { if (performance.now() - t0 > 10000) { clearInterval(iv); b.textContent = 'AUDIO STRESS (10 s) -- done'; return; } b.textContent = 'AUDIO STRESS: ' + Math.ceil(10 - (performance.now() - t0) / 1000) + ' s';
      for (let i = 0; i < 20; i++) { const s = sets[Math.floor(Math.random() * sets.length)]; if (SNDS[s]) sfxSet(s, rand(.2, .9), rand(.4, 1.6), rand(.4, 1.6)); }
      try { sfxBoom(rand(.5, 1.5), rand(0, 30)); sfxDebris(null); robotSfx('hurt', null, { force: true }); } catch (er) {} }, 100); });
  perfRow('AUDIO', b); }

// JET CATCH (build 868, his: "when you're falling and start the jetpack, it just STOPS your downward trajectory instantly instead of an eased slowdown"). The held
// jump's hover snapped her fall to -.5 m/s in ONE frame (10's hover catch), the jet feet's thrust drew vy to +1.2 at rate 7 (1.7 m/s the first frame from a
// 10 m fall) and the jetpack's shoot-hover at rate 8. Now every catch while falling is a BRAKE: the upward change in vy per frame is capped at A x a ramp,
// A = |v0| / Tb x JCATCH.k with Tb = .3 + .3 x min(1, |v0| / 20) s (a faster fall = a longer brake), the ramp easing in over .08 s (a slight dip first),
// plus a small body dip as it catches (the landing dip's spring). Over once she is near level (vy > -.6), lands, or lets go. Perf PLAYER & MOVES: JET CATCH.
const JCATCH = { k: 1, ramp: .08 };
try { const k = parseFloat(localStorage.getItem('santa.jcatch')); if (k >= .3 && k <= 4) JCATCH.k = k; } catch (e) {}
function jcStart(P) { if (P.jcT >= 0) return; P.jcT = 0; P.jcV0 = P.vel.y; P.jcPrev = null; P.dip = Math.max(P.dip || 0, Math.min(.16, .04 + .006 * -P.vel.y)); }
function jcTick(P, vyIn, holding, dt) { if (!(P.jcT >= 0)) return;
  const base = P.jcPrev == null ? vyIn : Math.min(P.jcPrev, P.vel.y);   /* (1054) last frame's vy (the first frame: hers before anything caught her) */
  if (P.grounded || !holding || base > -.6 || P.jcT > 1.5) { P.jcT = -1; return; }
  const v0 = Math.abs(P.jcV0 || 0), Tb = .3 + .3 * Math.min(1, v0 / 20), A = v0 / Tb * JCATCH.k, t = P.jcT / JCATCH.ramp, ramp = t >= 1 ? 1 : t * t * (3 - 2 * t);
  /* (1054) the cap is on her NET change from last frame (P.jcPrev), not from vyIn (after gravity): measured from vyIn the brake netted A - g, so a slow fall
     (A = v0 / Tb below gravity) was never caught at all -- she sank on to the ground with the jet lit -- and a fast one barely slowed. Now A is the real brake */
  const maxUp = A * Math.max(.15, ramp) * dt; if (P.vel.y > base + maxUp) P.vel.y = base + maxUp; P.jcPrev = P.vel.y; P.jcT += dt; }
setTimeout(() => { if (typeof perfStep === 'function') perfStep('JET CATCH (brake strength)', () => JCATCH.k, x => { JCATCH.k = x; try { localStorage.setItem('santa.jcatch', x); } catch (e) {} }, .1, .3, 4, x => 'x' + x.toFixed(1)); }, 0);
