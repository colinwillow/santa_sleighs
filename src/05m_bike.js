// ---------------------------------------------------------------- THE BIKE (his: "Let's make a motorcycle :)" -- the vehicle to cause mayhem in). Design
// sandbox ?sb=bike: its own arena on the west avenue (cleared of the city, a neon grid floor, a ramp + a kicker, curbs, a wall, glow crates, golems),
// it goes into the city only once he signs off. Lean by design: ONE merged body mesh + its neon strips, two wheels (tyre + ring each), the steering fork,
// a fake headlight cone + pool (no realtime light: no shader recompiles), one tail-streak ribbon. Everything tunable sits in the perf panel's BIKE section
// (remembered: santa.bike). Hooks: update() calls bikePre (the ride eats the sticks before she can use them), the frame loop calls bikePost after update
// (her pose on the bike, the chase cam). Debug: JAX.bike.
//   CONTROLS: walk up to it, the cyan ring shows -> HOLD (the right thumb still, G, or pad X) = get on; the same hold = get off.
//   Riding: left stick = throttle + steer, relative to the camera like her run (pull back = brake, then reverse); jump (tap / Space / A) = BOOST.
const BIKE = { on: /[?&]sb=bike\b/.test(location.search), city: !/[?&]sb=/.test(location.search) && (() => { try { return localStorage.getItem('santa.citybike') !== '0'; } catch (e) { return true; } })(), decoys: [], built: false, ride: false, err: 0, root: null, C: [-215, 0],   /* (track pass) out past the hub's authored cross: the oval needs ~200 x 100 m */
  pos: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, speed: 0, yawRate: 0, bank: 0, pitch: 0, wheelie: 0, wheelieKick: 0, sq: 0, vy: 0, gvy: 0, air: false, airT: 0,
  gF: 0, gR: 0, drift: false, slip: 0, boostT: 0, boostCd: 0, steerVis: 0, spin: 0, thr: 0, camYaw: 0, cp: new THREE.Vector3(), camSnap: true,
  hold: 0, armT: 0, keyLock: false, near: false, hol0: false, dbgMove: null, dot: 0, hits: 0, rams: 0, crates: 0, ramCd: new Map(),
  ramps: [], mine: [], crateList: [], arenaT: 0, smokeT: 0, builtAt: 0, swept: 0,
  fx: 0, fwx: 0, rl: 0, rwz: 0, wh: 0, whv: 0, pk: 0, crash: null, trk: { fx: 0, rl: 0 }, kPrev: {}, padPrev: 0, tricks: 0, wipes: 0, sparkT: 0,
  loop: null, loopCamT: 0, loops: 0, pipeTurn: 0, pipeDir: 1, lips: 0, upCam: new THREE.Vector3(0, 1, 0),
  db: false, dbT: 0, dbPick: 0, dbTgt: null, dbAim: new THREE.Vector3(), wpn0: null, shots: 0, gpUp: false };   // (pass 3) DRIVE-BY: on, fire cooldown, the target   // (pass 2) TRICKS: flip / roll angle + rate, the held wheelie, the crash
// <pure> (tools/bike_bank_test.mjs evaluates this block on its own: the steering, the drive, the bank and the orientation)
const BKG = { WB: .72, R: .34, STEPUP: .42 };   // half wheelbase (m), wheel radius, the tallest step the wheels roll up (higher = a wall)
const BKD = { top: 24, acc: 15, brake: 26, coast: 4, rev: 5, steer: 2.6, steerFall: .5, lean: 1, leanMax: .8, grip: 10, driftGrip: 2.2, driftMin: 11, driftTurn: 1.5,
  boost: 1.5, boostKick: 7, boostT: 1.1, boostCd: 3, wheelie: .3, grav: 21, kick: 1, bounce: .35, ram: 1.4, camD: 6.2, camH: 2.6, camK: .09, camRate: 4.5, fovK: 9,
  vol: .16, holdT: .4, beam: 1, streaks: 1, driftOn: 1, eng: 1,
  whOn: 1, whBal: .55, whK: 1, whMax: 1.2, spin: 8, spinHold: 5, spinDamp: 1.2, land: 28, trickBoost: 4, crashOn: 1, assist: 1,
  dbOn: 1, dbCone: 140, dbRange: 40,
  loopGrip: 1, slopeG: 1, lipK: 1.5,
  turn: 1, latG: 1.8, turnLag: 4, bankLag: 4,
  camAim: 1, camTurn: 2.6, aimCone: 10, rkOn: 1, rkPow: 1, rkFull: 1, rkV: 13, rkUp: 9, xhH: .3, stiff: 1.2, newModel: 1 };   /* newModel: BIKE MODEL NEW (Colin's motorcycle_01) / OLD (the box bike) */   // (Colin, 1281) BIKE RETICLE HEIGHT (screen NDC up from the middle: the reticle out in front of her, the shot ray through it), BIKE STEER STIFFNESS (1 = the 1277 steer; 1.2 = ~17% less turn rate + slower yaw response)   // (Colin, 1277) BIKE CONTROLS: CAMERA AIM (1) / OLD (0), the right stick's camera turn (rad/s), the aim assist cone (deg); ROCKET WHEELIE on, power x, charge s, forward / up kick (m/s)   // (Colin: "its ability to turn is insane") BIKE TURN x, the sideways grip cap (g: the turn rate never beats latG*9.8 / speed), the yaw-rate + lean inertia   // (track pass) the loop's grip (1 = real: v^2/r >= g at the top), slope gravity on banks / pipes, the pipe lip's kick   // (pass 3) drive-by: the button shows, the aim cone (deg, centred on the heading), the reach (m)   // (pass 2) wheelie + air tricks + landings
function bkWrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
function bkToward(a, b, s) { return a < b ? Math.min(b, a + s) : Math.max(b, a - s); }
// the left stick -> throttle / steer / brake. The stick is CAMERA-relative (like her run): the wish direction vs the bike's heading is the steer.
function bkInput(B, mx, my, ride) { const o = { thr: 0, steer: 0, brake: 0, mag: 0 };
  if (!ride) { o.brake = .35; return o; }   // nobody on it: it rolls to a stop
  const mag = Math.min(1, Math.hypot(mx, my)); o.mag = mag; if (mag < .12) return o;
  const cy = B.camYaw, wx = -Math.cos(cy) * mx + Math.sin(cy) * my, wz = Math.sin(cy) * mx + Math.cos(cy) * my; // camR * x + camF * y
  const d = bkWrap(Math.atan2(wx, wz) - B.yaw);
  if (Math.abs(d) > 2.3) { if (B.speed > 2) o.brake = mag; else o.thr = -.6 * mag; return o; }   // pulled back: brake, then reverse
  o.steer = clamp(d / .75, -1, 1); o.thr = mag * (Math.abs(d) < 1.5 ? 1 : .5); return o; }
// speed, yaw (speed-scaled steering), the drift (low grip: the velocity lags the heading), the planar velocity
function bkDrive(B, c, dt) { const top = BK.top * (B.boostT > 0 ? BK.boost : 1) * (B.wh > .25 ? 1.08 : 1);   /* a held wheelie: a little faster */ let thr = c.thr; if (B.boostT > 0 && B.ride) thr = Math.max(thr, .9);
  if (!B.air) {
    if (c.brake) B.speed = bkToward(B.speed, 0, BK.brake * c.brake * dt);
    else if (thr > 0) { const tgt = top * thr; if (B.speed < tgt) B.speed = Math.min(tgt, B.speed + BK.acc * (1 - .55 * Math.max(0, B.speed) / top) * (B.boostT > 0 ? 2.2 : 1) * dt); else B.speed = bkToward(B.speed, tgt, BK.coast * 1.5 * dt); }
    else if (thr < 0) B.speed = bkToward(B.speed, BK.rev * thr / .6, BK.acc * .5 * dt);
    else B.speed = bkToward(B.speed, 0, BK.coast * dt);
  } else B.speed *= 1 - .05 * dt;
  const as = Math.abs(B.speed);
  if (BK.driftOn && B.ride && !B.air && as > BK.driftMin && Math.abs(c.steer) > .85 && c.mag > .7) B.drift = true;
  else if (B.drift && (Math.abs(c.steer) < .4 || as < BK.driftMin * .7 || B.air || !B.ride)) B.drift = false;
  let rate = BK.steer * Math.min(1, as / 4) * (1 - BK.steerFall * Math.min(1, as / BK.top)); if (B.drift) rate *= BK.driftTurn; if (B.air) rate *= .35;
  { const cap = BK.latG * 9.8 / Math.max(4, as) * (B.drift ? BK.driftTurn : 1); rate = Math.min(rate, cap) * BK.turn / Math.max(.5, BK.stiff || 1); } /* the turn at speed limited by grip (was ~3 g at the top speed), x BIKE TURN */
  B.yawRate = damp(B.yawRate, c.steer * rate * (B.speed < 0 ? -1 : 1), BK.turnLag / Math.max(.5, BK.stiff || 1), dt); B.yaw = bkWrap(B.yaw + B.yawRate * dt);
  const fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), grip = B.air ? .3 : B.drift ? BK.driftGrip : BK.grip, k = 1 - Math.exp(-grip * dt);
  B.v.x += (fx * B.speed - B.v.x) * k; B.v.z += (fz * B.speed - B.v.z) * k;
  if (B.drift) B.speed *= 1 - .12 * dt;
  const hs = Math.hypot(B.v.x, B.v.z); B.slip = hs > 1 ? Math.abs(bkWrap(Math.atan2(B.v.x, B.v.z) - B.yaw)) : 0; B.thr = thr; }
// BANK: + = the LEFT side down. A left turn has yawRate > 0 (yaw grows toward +x, the bike's left), so the bank follows the turn: atan(v * w / g).
function bkBankTarget(B) { const as = Math.abs(B.speed);
  if (B.ride) return clamp(Math.atan(B.yawRate * as / 9.8) * BK.lean * (B.drift ? 1.25 : 1) * (B.air ? .4 : 1), -BK.leanMax, BK.leanMax);
  return as < .3 ? .16 : 0; }   // parked: on its kickstand, leaning left
// the bike's root: heading, then pitch (+x = nose DOWN), then roll about its own forward axis. Roll = -bank: a +roll about +z tips the top toward -x
// (the bike's RIGHT), so the left-down bank is a negative roll. Proven, not assumed: tools/bike_bank_test.mjs (up . left > 0 in a left turn).
// TRICKS add on top: fx = the flip (+ = nose over forward: a FRONTFLIP, - = a BACKFLIP), rl = the barrel roll (+ = over to the LEFT, like the bank).
function bkOrient(B, o) { o.rotation.order = 'YXZ'; o.rotation.set(B.pitch + (B.fx || 0), B.yaw, -(B.bank + (B.rl || 0))); }
// </pure>
const BK = Object.assign({}, BKD); try { Object.assign(BK, JSON.parse(localStorage.getItem('santa.bike') || '{}')); } catch (e) {}
function bkSave() { try { localStorage.setItem('santa.bike', JSON.stringify(BK)); } catch (e) {} }

// ---- the MODEL: blocky cyber, gunmetal + violet panels, cyan / magenta emissive strips (shaped, never glow balls). +z forward, origin on the ground.
const BKM = { body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .4 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  trail: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
  /* the headlight BEAM: an open cone, brightest at the lens, fading down its length and toward its silhouette (view . normal) */
  beam: new THREE.ShaderMaterial({ uniforms: { uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { float u = clamp(vUv.y, 0., 1.); vec3 n = vN / max(length(vN), 1e-4), v = vV / max(length(vV), 1e-4); float f = clamp(abs(dot(n, v)), 1e-4, 1.); float a = pow(max(u, 1e-4), 1.7) * (pow(f, 1.3) * .5 + pow(f, 8.) * .55) * smoothstep(0., .12, u) * uK; vec2 q = vec2(vUv.x * 44., u * 18. + uK * 3.); float h = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5); a += step(.95, h) * smoothstep(.45, 0., length(fract(q) - .5)) * u * f * .7 * uK; gl_FragColor = vec4(vec3(.7, .96, 1.) * clamp(a, 0., 4.), 1.); }'   /* (Dec 10, his: "a nice, pretty, thorough SPOTLIGHT like a motorcycle does") brighter, a HOT CENTRE line (view-facing), dust specks */ }),   /* (Colin's BLACK DOTTED ARC in front of the bike, twice) the cone's MOUTH rim is where vUv.y = 0: on the phone (mediump) pow(x, 2.2) = exp2(2.2 log2 x) of a value a hair below 0 is NaN -> black pixels all round the rim, the arch through the reticle with its ends down on the street. Clamped + a soft fade at the mouth + safe normalizes */
  /* the light POOL on the ground ahead: a long soft ellipse */
  pool: new THREE.ShaderMaterial({ uniforms: { uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uK; varying vec2 vUv; void main() { vec2 q = (vUv - .5) * 2.; float d = length(q); float a = (smoothstep(1., .05, d) * .38 + exp(-pow(length(q * vec2(1.35, 1.)) - .0, 2.) * 3.2) * .55) * (.45 + .55 * smoothstep(-1., .4, -q.y)) * uK; gl_FragColor = vec4(vec3(.68, .96, 1.) * a, 1.); }'   /* (Dec 10) a brighter pool: a HOT core near the wheel, a long soft throw */ }) };
BKM.beam.polygonOffset = BKM.pool.polygonOffset = true; BKM.pool.polygonOffsetFactor = -2;
setTimeout(() => { try { glowPatch(BKM.body, { self: 'veh' }); } catch (e) {} }, 0);   /* (Dec 10) the box bike's body: VEHICLE SELF-LIT too */
const _bkPW = new THREE.Vector3();
const BKC = { GM: 0x1c1e28, MID: 0x2d3142, DK: 0x101117, PNL: 0x3b1d4a, STEEL: 0x8a90a8, CY: 0x22f0ff, MG: 0xff2fb0, LENS: 0xdff8ff };
function bkCol(g, hex, k = 1) { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function bkBox(w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0, k = 1) { const g = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); g.translate(x, y, z); return bkCol(g, hex, k); }
function bkMesh(list, mat, shadow) { const m = new THREE.Mesh(mergeGeometries(list), mat); for (const g of list) g.dispose(); m.castShadow = !!shadow; m.userData.bk = 1; return m; }
function bkWheel(ringHex) { const g = new THREE.Group(), R = BKG.R;
  const tire = new THREE.CylinderGeometry(R, R, .2, 10); tire.rotateZ(Math.PI / 2); bkCol(tire, 0x0d0d12);
  const rim = new THREE.CylinderGeometry(.21, .21, .215, 10); rim.rotateZ(Math.PI / 2); bkCol(rim, 0x2b2f3d);
  const spokes = [0, 1, 2].map(i => bkBox(.225, .4, .05, 0, 0, 0, 0x4a5066, i * Math.PI / 3));   // three bars = six spokes: the spin reads
  g.add(bkMesh([tire, rim, ...spokes], BKM.body, true));
  const rings = [-.11, .11].map(x => { const t = new THREE.TorusGeometry(.27, .016, 4, 10); t.rotateY(Math.PI / 2); t.translate(x, 0, 0); return bkCol(t, ringHex, 1.7); });
  g.add(bkMesh(rings, BKM.glow)); return g; }
function bikeModel(tgt) { const C = BKC, B = tgt || BIKE, W = BKG.WB; /* (city bikes) tgt: a holder for a parked twin / an online puppet's bike */
  const root = new THREE.Group(), pivot = new THREE.Group(), body = new THREE.Group(); root.userData.bk = 1; root.rotation.order = 'YXZ';
  pivot.position.set(0, 0, -W); root.add(pivot); body.position.set(0, 0, W); pivot.add(body);   // the WHEELIE pivots on the rear axle's contact
  body.add(bkMesh([
    bkBox(.18, .14, 1.05, 0, .78, .02, C.MID, -.35),            // frame spine, steering head down to the swingarm pivot
    bkBox(.44, .28, .56, 0, .93, .2, C.GM),                      // tank
    bkBox(.5, .36, .3, 0, 1.0, .58, C.PNL, -.35),                // nose fairing, raked back
    bkBox(.36, .1, .6, 0, .87, -.33, C.DK),                      // seat
    bkBox(.38, .2, .42, 0, .93, -.74, C.PNL, .22),               // tail, kicked up
    bkBox(.4, .36, .48, 0, .5, .02, C.GM),                       // engine block
    bkBox(.46, .05, .3, 0, .64, .02, C.MID), bkBox(.46, .05, .3, 0, .56, .02, C.MID),   // its fins
    bkBox(.48, .24, .5, 0, .73, .06, C.MID),                     // side panels (the strips ride on these)
    bkBox(.1, .1, .74, .22, .42, -.44, C.MID, .15), bkBox(.1, .1, .74, -.22, .42, -.44, C.MID, .15),   // exhausts
    bkBox(.06, .1, .7, .13, .41, -.39, C.GM, -.2), bkBox(.06, .1, .7, -.13, .41, -.39, C.GM, -.2),     // swingarm
    bkBox(.3, .05, .5, 0, .74, -.8, C.DK, .1),                   // rear fender
    bkBox(.14, .04, .07, .24, .38, .03, C.DK), bkBox(.14, .04, .07, -.24, .38, .03, C.DK)              // foot pegs
  ], BKM.body, true));
  body.add(bkMesh([
    bkBox(.012, .035, .5, .223, .96, .2, C.CY, 0, 0, 0, 1.7), bkBox(.012, .035, .5, -.223, .96, .2, C.CY, 0, 0, 0, 1.7),     // tank sides
    bkBox(.012, .03, .6, .243, .7, .05, C.MG, 0, 0, 0, 1.7), bkBox(.012, .03, .6, -.243, .7, .05, C.MG, 0, 0, 0, 1.7),       // side panels
    bkBox(.42, .022, .015, 0, 1.09, .74, C.CY, -.35, 0, 0, 1.7), bkBox(.3, .022, .015, 0, .97, .76, C.CY, -.35, 0, 0, 1.7), // nose chevrons
    bkBox(.3, .05, .02, 0, .99, -.955, C.MG, .22, 0, 0, 2.2),    // TAIL LIGHT bar
    bkBox(.02, .02, .9, 0, .31, 0, C.CY, 0, 0, 0, 1.4),          // belly line
    bkBox(.37, .015, .015, 0, .93, -.03, C.MG, 0, 0, 0, 1.6),    // seat edge
    bkBox(.012, .02, .62, .051, .935, -.74, C.CY, .22, 0, 0, 1.6), bkBox(.012, .02, .62, -.051, .935, -.74, C.CY, .22, 0, 0, 1.6) // tail ridges
  ], BKM.glow));
  // the FORK: a raked steering axis (top tilted back) -> the steer group turns about it; the bars, the headlight and the front wheel turn with it
  const rake = new THREE.Group(); rake.position.set(0, 1.0, .55); rake.rotation.x = -.266; body.add(rake);
  const steer = new THREE.Group(); rake.add(steer);
  steer.add(bkMesh([
    bkBox(.06, .72, .06, .12, -.33, 0, C.STEEL), bkBox(.06, .72, .06, -.12, -.33, 0, C.STEEL),   // fork legs
    bkBox(.32, .08, .12, 0, .02, 0, C.MID),                       // triple clamp
    bkBox(.8, .05, .05, 0, .13, -.07, C.GM),                      // handlebar
    bkBox(.1, .08, .08, .37, .13, -.07, C.DK), bkBox(.1, .08, .08, -.37, .13, -.07, C.DK),         // grips
    bkBox(.32, .2, .16, 0, -.06, .1, C.PNL),                      // headlight housing
    bkBox(.24, .05, .42, 0, -.29, 0, C.DK)                        // front fender
  ], BKM.body, true));
  steer.add(bkMesh([bkBox(.24, .07, .02, 0, -.04, .185, C.LENS, 0, 0, 0, 2.4), bkBox(.3, .02, .02, 0, .045, .18, C.CY, 0, 0, 0, 1.8),
    bkBox(.012, .05, .3, .123, -.42, .035, C.MG, 0, 0, 0, 1.6), bkBox(.012, .05, .3, -.123, -.42, .035, C.MG, 0, 0, 0, 1.6)], BKM.glow));
  const wf = bkWheel(C.CY), wr = bkWheel(C.MG); wf.position.set(0, -.684, 0); steer.add(wf); wr.position.set(0, BKG.R, -W); body.add(wr);
  // the BEAM: apex at the lens, opening forward, aimed ~7 deg down (the rake tilts the steer frame up .266)
  const bg = new THREE.ConeGeometry(2.4, 10, 14, 1, true); bg.translate(0, -5, 0); bg.rotateX(-Math.PI / 2);
  const beam = new THREE.Mesh(bg, BKM.beam); beam.position.set(0, -.04, .2); beam.rotation.x = .386; beam.frustumCulled = false; beam.renderOrder = 5; beam.userData.noLook = true; beam.userData.bk = 1; steer.add(beam);
  const pivF = new THREE.Group(); pivF.position.set(0, 0, .72); body.add(pivF);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 7.5), BKM.pool); pool.rotation.x = -Math.PI / 2; pool.position.set(0, .04, 4.6); pool.renderOrder = 4; pool.userData.noLook = true; pool.userData.bk = 1; pivF.add(pool);
  // (1277) the ROCKET BOOSTER: on a hinge under the tail, folded up flat (rotated) until a wheelie charges it, then it swings down + back into a nozzle
  const rkH = new THREE.Group(); rkH.position.set(0, .62, -.88); body.add(rkH);
  rkH.add(bkMesh([bkBox(.15, .15, .44, 0, 0, -.22, C.GM), bkBox(.04, .2, .14, .09, 0, -.12, C.MID), bkBox(.04, .2, .14, -.09, 0, -.12, C.MID), bkBox(.19, .19, .06, 0, 0, -.44, C.STEEL)], BKM.body, true));
  const rkN = bkMesh([bkBox(.13, .13, .02, 0, 0, -.475, C.MG, 0, 0, 0, 2.2)], BKM.glow); rkH.add(rkN); const rkTip = new THREE.Object3D(); rkTip.position.set(0, 0, -.5); rkH.add(rkTip);
  rkH.rotation.x = -1.75; rkH.scale.setScalar(.6); rkN.visible = false;
  // markers: her seat, pegs, grips; the tail light's two ends (the streaks)
  const mk = (par, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); par.add(o); return o; };
  Object.assign(B, { rkH, rkN, rkTip, pivot, body, rake, steer, wf, wr, beam, pool, pivF, seat: mk(body, 0, .93, -.3), pegL: mk(body, .24, .42, .03), pegR: mk(body, -.24, .42, .03),
    gripL: mk(steer, .36, .13, -.07), gripR: mk(steer, -.36, .13, -.07), tailL: mk(body, .14, .99, -.97), tailR: mk(body, -.14, .99, -.97) });
  return root; }
// ---- (Colin, Dec 8) THE NEW MOTORCYCLE (models/vehicles/motorcycle_01.glb -> tools/moto_split.mjs -> motorcycle_01_split.glb): welded, the two floating islands
// by the bars cut, split by geometry into BODY (static: frame, tank + cowl, engine, swingarm), STEER (fork legs, calipers, fender, bars, grips, levers),
// the FRONT and REAR WHEEL (tyre + rim + disc / sprocket: concentric with their hub). Anchors (hubs, the steering axis through the fork tubes, grips, pegs,
// the seat dip, the tail tip, the headlight face, the under-tail) ride in the body node's extras, in the model's own frame (front -X, 1 m long).
// bkSkin(H, on) re-dresses a bike built by bikeModel (the live bike, the parked twins, the online puppets) in place: the old box meshes hidden, the four
// GLB pieces parented into the SAME groups (body / steer / wf / wr) so the physics, steering, spin, squash, wheelie, crash + her IK run unchanged; the
// pivots move to the model's: the RAKE group sits on the front hub, tilted to the fork's own rake (33 deg; the box bike's was 15), the front wheel at the
// steer origin (spins on its axle), the rear wheel on its hub; the seat / pegs / grips / tail / beam / booster markers move to the model's anchors.
// Scale = the physics wheelbase (BKG.WB * 2) over the model's hub spacing: its tyres touch y = 0, hubs at .319 m (the spin is scaled by BKG.R / that).
// 4 draws per bike (the box bike: 9), 5.1k tris. Perf BIKE: BIKE MODEL NEW / OLD (santa.bike newModel).
const BKNM = { url: './models/vehicles/motorcycle_01_split.glb', parts: null, an: null, loading: false, err: 0 };
function bkNewLoad() { if (BKNM.loading || typeof gltfLoader === 'undefined') return; BKNM.loading = true;
  gltfLoader.load(BKNM.url + '?v=' + BUILD, g => { const parts = {}; g.scene.traverse(o => { if (o.isMesh) { parts[o.name.replace(/^moto_/, '')] = o; if (o.userData && o.userData.anchors) BKNM.an = o.userData.anchors; } });
    const m0 = parts.body && parts.body.material; if (m0) { m0.roughness = .55; m0.metalness = .25; try { if (typeof glowPatch === 'function') glowPatch(m0, { self: 'veh', kC: 2.2, vC: .6, kM: 1.9, vM: .84, kW: 2.4, kR: 2.2 }); } catch (e) {} for (const k in parts) parts[k].material = m0; }   /* one material; the painted neon strips glow (01 glowPatch, as the guns) */
    if (!BKNM.an || !parts.body || !parts.steer || !parts.wheelF || !parts.wheelR) { BKNM.err = 1; console.warn('[bike] new model: missing parts'); return; }
    BKNM.parts = parts; bkSkinAll(); try { if (typeof warmObj === 'function' && BIKE.root) warmObj(BIKE.root); } catch (e) {} }, undefined, e => { BKNM.err = 1; console.warn('[bike] new model', e); }); }
function bkSkinAll() { const on = !!BK.newModel && !!BKNM.parts; if (BIKE.root) bkSkin(BIKE, on); for (const d of BIKE.decoys || []) bkSkin(d.H, on); for (const [, E] of BKPUP) bkSkin(E.H, on); }
function bkSkin(H, on) { if (!H || !H.body) return; if (!!H._newOn === on) return; const A = BKNM.an;
  if (!H._o) { H._o = { rakeP: H.rake.position.clone(), rakeRx: H.rake.rotation.x, wfP: H.wf.position.clone(), wrP: H.wr.position.clone(), beamP: H.beam.position.clone(), beamRx: H.beam.rotation.x, rkHP: H.rkH.position.clone(), mk: {} };
    for (const k of ['seat', 'pegL', 'pegR', 'gripL', 'gripR', 'tailL', 'tailR']) H._o.mk[k] = H[k].position.clone();
    H._old = []; for (const g of [H.body, H.steer, H.wf, H.wr]) for (const c of g.children) if (c.isMesh && c !== H.beam) H._old.push(c); }
  H._newOn = on; for (const m of H._old) m.visible = !on;
  if (!on) { const o = H._o; H.rake.position.copy(o.rakeP); H.rake.rotation.x = o.rakeRx; H.wf.position.copy(o.wfP); H.wr.position.copy(o.wrP); H.beam.position.copy(o.beamP); H.beam.rotation.x = o.beamRx; H.rkH.position.copy(o.rkHP);
    for (const k in o.mk) H[k].position.copy(o.mk[k]); if (H._new) for (const k in H._new) H._new[k].visible = false; H.wfY0 = H.wrY0 = H.spinK = undefined; return; }
  const sc = BKG.WB * 2 / (A.hubR[0] - A.hubF[0]), Mm = new THREE.Matrix4().compose(new THREE.Vector3(0, 0, A.hubF[0] * sc + BKG.WB), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), new THREE.Vector3(sc, sc, sc));
  const M = a => new THREE.Vector3(a[0], a[1], a[2] || 0).applyMatrix4(Mm), HF = M(A.hubF), HR = M(A.hubR), a0 = M([A.ax0[0], A.ax0[1], 0]), a1 = M([A.ax1[0], A.ax1[1], 0]);
  const rk = Math.atan2(a0.z - a1.z, a1.y - a0.y);   /* the fork's rake: the axis top leans back (-z) */
  H.rake.position.copy(HF); H.rake.rotation.set(-rk, 0, 0); H.rake.updateMatrix(); const inR = H.rake.matrix.clone().invert();
  H.wf.position.set(0, 0, 0); H.wr.position.copy(HR); H.wfY0 = 0; H.wrY0 = HR.y; H.spinK = BKG.R / (A.R * sc);
  if (!H._new) { H._new = {}; const put = (k, par, mat) => { const m = new THREE.Mesh(BKNM.parts[k].geometry, BKNM.parts[k].material); m.matrixAutoUpdate = false; m.matrix.copy(mat); m.castShadow = true; m.userData.bk = 1; par.add(m); H._new[k] = m; };
    put('body', H.body, Mm); put('steer', H.steer, inR.clone().multiply(Mm)); put('wheelF', H.wf, inR.clone().multiply(Mm)); put('wheelR', H.wr, new THREE.Matrix4().makeTranslation(-HR.x, -HR.y, -HR.z).multiply(Mm)); }
  for (const k in H._new) H._new[k].visible = true;
  const inS = p => p.clone().applyMatrix4(inR);   /* a body-frame point into the steer frame (the steer group sits at the rake origin, unturned) */
  const peg = A.pegL || [.08, .19, .12], tl = M(A.tail);
  H.seat.position.copy(M([.1, .405, 0])); H.pegL.position.copy(M([peg[0], peg[1], Math.abs(peg[2])])); H.pegR.position.copy(M([peg[0], peg[1], -Math.abs(peg[2])]));
  H.gripL.position.copy(inS(M([A.gripL[0], A.gripL[1], A.gripL[2] * .9]))); H.gripR.position.copy(inS(M([A.gripR[0], A.gripR[1], A.gripR[2] * .9])));
  H.tailL.position.set(tl.x + .1, tl.y - .02, tl.z + .04); H.tailR.position.set(tl.x - .1, tl.y - .02, tl.z + .04);
  H.beam.position.copy(inS(M(A.head)).add(new THREE.Vector3(0, 0, .02))); H.beam.rotation.x = rk + .12;   /* the cone from the headlight face, ~7 deg down, turning with the bars */
  H.rkH.position.copy(M(A.under)).add(new THREE.Vector3(0, -.05, -.04)); }
// ---- the TAIL STREAKS: one ribbon of the tail light's last BKT.n positions, additive, fading out behind. Magenta; BOOST turns it cyan and brighter.
const BKT = { n: 22, live: false };
{ const n = BKT.n, pos = new Float32Array(n * 6), col = new Float32Array(n * 6), idx = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  BKT.mesh = new THREE.Mesh(g, BKM.trail); BKT.mesh.frustumCulled = false; BKT.mesh.visible = false; BKT.mesh.userData.noLook = true; BKT.mesh.userData.bk = 1; BKT.pos = pos; BKT.col = col; }
const _bkA = new THREE.Vector3(), _bkB = new THREE.Vector3(), _bkC = new THREE.Vector3(), _bkD = new THREE.Vector3(), _bkE = new THREE.Vector3(), _bkF = new THREE.Vector3(),
  _bkQ = new THREE.Quaternion(), _bkQ2 = new THREE.Quaternion(), _bkQ3 = new THREE.Quaternion(), _bkUp = new THREE.Vector3(), _bkL = new THREE.Vector3(), _bkFw = new THREE.Vector3(), _bkB3 = new THREE.Box3(), _bkG = new THREE.Vector3();
function bkTrail(B, dt) { const T = BKT, on = !!BK.streaks && Math.abs(B.speed) > 7 && B.root.visible, p = T.pos, c = T.col, n = T.n;
  B.tailL.getWorldPosition(_bkA); B.tailR.getWorldPosition(_bkB);
  if (!on || !T.live) { for (let i = 0; i < n; i++) { p.set([_bkA.x, _bkA.y, _bkA.z, _bkB.x, _bkB.y, _bkB.z], i * 6); } T.live = on; T.mesh.visible = on; if (!on) return; }
  p.copyWithin(6, 0, (n - 1) * 6); p.set([_bkA.x, _bkA.y, _bkA.z, _bkB.x, _bkB.y, _bkB.z], 0);
  const bo = B.boostT > 0, k0 = clamp((Math.abs(B.speed) - 7) / 8, 0, 1) * (bo ? 2.2 : 1.1), r = bo ? .2 : 1.6, gg = bo ? 1.5 : .25, bb = bo ? 1.8 : 1.1;
  for (let i = 0; i < n; i++) { const k = Math.pow(1 - i / (n - 1), 1.6) * k0; for (let s = 0; s < 2; s++) c.set([r * k, gg * k, bb * k], i * 6 + s * 3); }
  T.mesh.geometry.attributes.position.needsUpdate = true; T.mesh.geometry.attributes.color.needsUpdate = true; }

// ---- the ARENA: on the west avenue, cleared of the city (cells, colliders and the small meshes standing in it), a neon grid floor, walls, a ramp + a kicker
// (sloped surfaces: the wheels read them exactly, BIKE.ramps; she walks them on invisible 20 cm steps), curbs, glow crates (real crate cells), golems
function bkRect() { const [cx, cz] = BIKE.C; return { x0: cx - 104, x1: cx + 104, z0: cz - 50, z1: cz + 50 }; }   /* (track pass) the whole oval + its rails */
function bkMine(o) { for (let q = o; q; q = q.parent) { if (q.userData && q.userData.bk) return true; if (q === root) return true; } return false; }
function bkClear(meshes) { const R = bkRect(), inR = (x, z) => x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1; let n = 0;
  const rm = []; for (const c of cells.values()) if (!c.bk && inR((c.i + .5) * CELL, (c.k + .5) * CELL)) rm.push(c); for (const c of rm) removeCell(c); n += rm.length;
  for (let i = STATIC.length - 1; i >= 0; i--) { const b = STATIC[i]; if (b.bkMine || !inR((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2)) continue; STATIC.splice(i, 1); if (b.m) b.m.visible = false; n++; }
  if (meshes) { const G = new Set(golems.map(g => g.m)), hide = [];
    scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || !o.geometry || o.frustumCulled === false) return; if (bkMine(o)) return;
      for (let q = o.parent; q; q = q.parent) if (G.has(q)) return;   /* never an enemy (a golem's meshes hang two groups under G.m) */
      const ms = [].concat(o.material); if (ms.some(m => m && m.transparent)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _bkB3.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      if (_bkB3.min.x > R.x0 - 1 && _bkB3.max.x < R.x1 + 1 && _bkB3.min.z > R.z0 - 1 && _bkB3.max.z < R.z1 + 1 && _bkB3.max.y < 60 && _bkB3.max.y - _bkB3.min.y > .3) hide.push(o); });
    for (const o of hide) { o.visible = false; n++; } }
  return n; }
function bkStatic(lx, ly, lz, sx, sy, sz, color = 0x3a3550) { const [cx, cz] = BIKE.C; addStatic(cx + lx, ly, cz + lz, sx, sy, sz, color); const b = STATIC[STATIC.length - 1]; b.bkMine = true; if (b.m) b.m.userData.bk = 1; return b; }
function bkRampGeo(len, wid, H) { const w = wid / 2, A0 = [-w, 0, 0], A1 = [w, 0, 0], B0 = [-w, H, len], B1 = [w, H, len], C0 = [-w, 0, len], C1 = [w, 0, len];
  const tri = [A0, B1, A1, A0, B0, B1, C0, C1, B1, C0, B1, B0, A1, B1, C1, A0, C0, B0], pos = new Float32Array(tri.flat());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals(); return bkCol(g, 0x34304a); }
// a ramp rising along an AXIS direction (dx, dz one of +-1 / 0) from its low edge's centre (local lx, lz)
function bkRamp(lx, lz, dx, dz, len, wid, H, glow) { const [cx, cz] = BIKE.C, x0 = cx + lx, z0 = cz + lz, a = Math.atan2(dx, dz), M = new THREE.Matrix4().makeRotationY(a).setPosition(x0, 0, z0);
  const R = { x0, z0, dx, dz, len, wid, H }; BIKE.ramps.push(R);
  const g = bkRampGeo(len, wid, H); g.applyMatrix4(M); const phi = -Math.atan2(H, len), sl = Math.hypot(H, len);
  for (const s of [-1, 1]) glow.push(bkBox(.06, .06, sl, s * wid / 2, H / 2 + .03, len / 2, s > 0 ? BKC.CY : BKC.MG, phi, 0, 0, 1.7).applyMatrix4(M));
  glow.push(bkBox(wid, .07, .07, 0, H + .02, len, BKC.MG, 0, 0, 0, 2).applyMatrix4(M));
  for (const u of [.3, .6]) glow.push(bkBox(wid * .8, .02, .1, 0, H * u + .03, len * u, BKC.CY, phi, 0, 0, 1.4).applyMatrix4(M));
  // her steps: axis-aligned slices from each height to the top, under the slope (the wheels skip these: .bk)
  const n = Math.ceil(H / .2); for (let i = 0; i < n; i++) { const u0 = len * i / n, top = H * (i + .5) / n, p0 = [x0 + dx * u0, z0 + dz * u0], p1 = [x0 + dx * len, z0 + dz * len];
    const min = new THREE.Vector3(Math.min(p0[0], p1[0]) - (dz ? wid / 2 : 0), 0, Math.min(p0[1], p1[1]) - (dx ? wid / 2 : 0)), max = new THREE.Vector3(Math.max(p0[0], p1[0]) + (dz ? wid / 2 : 0), top, Math.max(p0[1], p1[1]) + (dx ? wid / 2 : 0));
    STATIC.push({ min, max, m: null, bk: 1, bkMine: true }); }
  return g; }
function bkRampH(R, x, z) { const u = (x - R.x0) * R.dx + (z - R.z0) * R.dz, v = (x - R.x0) * R.dz - (z - R.z0) * R.dx;
  if (u < 0 || u > R.len || Math.abs(v) > R.wid / 2) return null; const f = u / R.len; return R.prof ? R.H * f * f : R.H * f; }   /* (2014) prof: the jump kit's TRANSITION (h = H (s/L)^2: flat at the foot, the lip angle at the top) */
function bkFloor() { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
  /* (track pass, his: "white-sandbox simple: painted surfaces") a pale painted slab: speckle, a soft 4 m grid, a faint cyan seam */
  /* (894) four slab panels of different tones + a darker joint grid: the ground reads as painted concrete, not a flat wash, under night + rain */
  for (const [i, j, c] of [[0, 0, '#a7abb7'], [1, 0, '#959aa7'], [0, 1, '#9da1ae'], [1, 1, '#b0b4bf']]) { x.fillStyle = c; x.fillRect(i * 128, j * 128, 128, 128); }
  for (let i = 0; i < 2600; i++) { const v = Math.random() < .5 ? 90 + Math.random() * 40 | 0 : 170 + Math.random() * 60 | 0; x.fillStyle = `rgba(${v},${v},${v + 8},.4)`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  x.strokeStyle = 'rgba(48,52,70,.75)'; x.lineWidth = 4; x.strokeRect(0, 0, 256, 256); x.lineWidth = 2; x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 256); x.moveTo(0, 128); x.lineTo(256, 128); x.stroke(); x.strokeStyle = 'rgba(40,200,235,.35)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 256); x.moveTo(0, 128); x.lineTo(256, 128); x.stroke();
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(212 / 8, 104 / 8); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(212, 104), new THREE.MeshStandardMaterial({ map: t, roughness: .8, metalness: .05, polygonOffset: true, polygonOffsetFactor: -1 }));
  m.rotation.x = -Math.PI / 2; m.position.set(BIKE.C[0], .015, BIKE.C[1]); m.receiveShadow = true; m.userData.bk = 1; return m; }
// the CRATES: real glow-crate cells (2 x 2 x 2 = a 1 m crate), so rockets carve them too; the bike smashes through them (bkCrate)
const BKCR = [[-14, -3.5], [-14, -2.5], [-14, -1.5], [-14, -.5], [-14, .5], [-14, 1.5], [-14, 2.5], [-14, 3.5], [-14, -1.5, 1], [-14, -.5, 1], [-14, .5, 1], [-14, 1.5, 1], [-14, -.5, 2], [-14, .5, 2],
  [-31, 16], [-31, 17], [-31, 16.5, 1], [-24, -4], [-24, -3], [-25, -3.5],
  /* (track pass) STACKS on the track's straights to smash through: north straight (z ~ 30), south straight east of the loop */
  [-30, 28], [-30, 29], [-30, 30], [-30, 28.5, 1], [-30, 29.5, 1], [-30, 29, 2], [10, 32], [10, 33], [10, 32.5, 1], [30, 26], [31, 26], [30.5, 26, 1],
  [24, -27], [24, -26], [24, -26.5, 1], [40, -33], [41, -33], [40.5, -33, 1], [40.5, -33, 2]];
function bkCrateAdd(Cr) { const sid = nextSid++; Cr.sid = sid; for (const [i, j, k] of Cr.cells) { addCell(i, j, k, 0xffffff, sid, Cr.fam); const c = cells.get(key(i, j, k)); if (c) c.bk = 1; } }
function bkCrates() { const [cx, cz] = BIKE.C; BIKE.crateList = BKCR.map(([lx, lz, ly = 0], n) => { const i0 = Math.round((cx + lx - .5) / CELL), k0 = Math.round((cz + lz - .5) / CELL), j0 = ly * 2, cs = [];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let d = 0; d < 2; d++) cs.push([i0 + a, j0 + b, k0 + d]);
    const Cr = { cells: cs, fam: 'crate' + (n % 4), sid: 0 }; bkCrateAdd(Cr); return Cr; }); cellsDirty(); }
function bkCrate(c, B) { const s = c.sid, ci = c.i, cj = c.j, ck = c.k, fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), sp = Math.abs(B.speed), hit = [];
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let d = -2; d <= 2; d++) { const n = cells.get(key(ci + a, cj + b, ck + d)); if (n && n.sid === s && n.fam === c.fam) hit.push(n); }
  for (const n of hit) { removeCell(n); const x = (n.i + .5) * CELL, y = (n.j + .5) * CELL, z = (n.k + .5) * CELL;
    spawnDebris(x, y, z, fx * sp * rand(.4, .9) + rand(-2.5, 2.5), rand(3, 7) + sp * .15, fz * sp * rand(.4, .9) + rand(-2.5, 2.5), n.color, rand(.22, .4), rand(2.5, 4), 9, n.fam); }
  if (hit.length) { B.crates++; B.speed *= .95; shake = Math.max(shake, .12); try { sfxImpact('wood', true); } catch (e) {} } }
function bkGolems() { const [cx, cz] = BIKE.C, P = player, spots = [[-20, 6], [-22, -8], [-8, 14], [-24, 14], [-6, -15], [2, 8], [40, 10], [-45, -5]];
  BIKE.mine = BIKE.mine.filter(G => G.alive && golems.includes(G)); let tries = 0;
  while (BIKE.mine.length < 4 && tries++ < 8) { const [lx, lz] = spots[Math.floor(Math.random() * spots.length)], x = cx + lx, z = cz + lz; if (Math.hypot(P.pos.x - x, P.pos.z - z) < 10) continue;
    try { BIKE.mine.push(addGolem(x, z, 1)); } catch (e) { break; } } }
function bikeBuild() { const B = BIKE; B.built = true; B.builtAt = performance.now(); const [cx, cz] = B.C;
  B.cleared = bkClear(true);
  const glow = [], ramps = [];
  scene.add(bkFloor());
  bkTrackBuild(glow);   // (track pass) the OVAL: straights, banked turns, a quarter-pipe + deck + rail round the outside, the LOOP on the south straight
  bkStatic(-29, 1.25, 0, .6, 2.5, 18); glow.push(bkBox(.62, .06, 18.02, cx - 29, 2.53, cz, BKC.MG, 0, 0, 0, 1.8), bkBox(.62, .04, 18.02, cx - 29, 1.25, cz, BKC.CY, 0, 0, 0, 1.4));
  // curbs (22 cm: the wheels roll over them with a bump)
  for (const [lx, lz, sx, sz] of [[14, -12, .4, 8], [16, -12, .4, 8], [6, 11.5, 12, .4], [-4, -17, 10, .4]]) { bkStatic(lx, .11, lz, sx, .22, sz, 0x4a4660); glow.push(bkBox(sx + .02, .025, sz + .02, cx + lx, .235, cz + lz, BKC.CY, 0, 0, 0, 1.3)); }
  // the MAIN RAMP: rising toward -x, 6 m long, 1.7 m lip; the KICKER: rising toward +x in the south lane, 4 m, 1.0 m
  // (pass 2) + the BIG KICKER in the north lane: rising toward -x, 8 m, a 3.4 m lip -- ~1.2 s of air at top speed: room for a whole flip
  ramps.push(bkRamp(10, 0, -1, 0, 6, 5, 1.7, glow), bkRamp(-26, -11, 1, 0, 4, 4, 1.0, glow), bkRamp(24, 15, -1, 0, 8, 5, 3.4, glow));
  const rm = new THREE.Mesh(mergeGeometries(ramps), BKM.body); for (const g of ramps) g.dispose(); rm.castShadow = rm.receiveShadow = true; rm.userData.bk = 1; scene.add(rm);
  scene.add(bkMesh(glow, BKM.glow));
  bkCrates(); bkGolems();
  B.root = bikeModel(); scene.add(B.root); scene.add(BKT.mesh); bkNewLoad();
  bkStart(true);
  bkVisual(B, { thr: 0, steer: 0, brake: 1, mag: 0 }, 1 / 30); }
function bikeArena(dt) { const B = BIKE, t = (performance.now() - B.builtAt) / 1000;
  if (B.swept === 0 && t > 2) { B.swept = 1; bkClear(true); } else if (B.swept === 1 && t > 6) { B.swept = 2; bkClear(false); }   // chunks that streamed in late
  if ((B.arenaT -= dt) > 0) return; B.arenaT = 4; bkGolems();
  const P = player; for (const Cr of B.crateList) { if (Cr.cells.some(([i, j, k]) => cells.has(key(i, j, k)))) continue; const [i, , k] = Cr.cells[0], x = i * CELL, z = k * CELL;
    if (Math.hypot(P.pos.x - x, P.pos.z - z) > 7 && Math.hypot(B.pos.x - x, B.pos.z - z) > 7) { bkCrateAdd(Cr); cellsDirty(); } } }

// ---- (track pass) THE OVAL, his: "I want an actual track... a really basic oval track, with small half-pipe sides you could go up, and a loop at one part so
// we can play with gravity: she goes upside down if she's going fast enough." One analytic SURFACE (bkTrackAt: height + slope + its outward normal from
// any x, z) that the wheels read exactly, that she / golems / debris stand on (the overlaps + groundUnder hooks: 07 / 03), and that the meshes are swept
// from. Local to BIKE.C: two 110 m straights along x at z = +-30, 30 m-radius turns BANKED up to 14 deg (eased in from the straights), 14 m wide; round
// the OUTSIDE a quarter-pipe (3 m radius, up to a 65 deg lip), a 2.2 m deck, a rail. The LOOP stands on the south straight (riding +x).
var BKTRK = null, BKZONE = null;   /* var (no TDZ): the hooks in 02 / 03 / 07 may run before this part */
const BKTR = { Ls: 110, Rc: 30, W: 14, bank: 14 * Math.PI / 180, Rq: 3, lip: 65 * Math.PI / 180, deckW: 2.2, railH: 1.1 };
BKTR.Dp = BKTR.Rq * Math.sin(BKTR.lip); BKTR.Hp = BKTR.Rq * (1 - Math.cos(BKTR.lip)); BKTR.sLip = Math.tan(BKTR.lip);
const BKL = { x: 0, z: -31.3, off: 2.6, w: 3.6, R: 5.5 };   /* the LOOP: its entry (local), the sideways shift over one turn (a corkscrew, so the exit clears the entry), band width, radius */
const _bkTO = {};
if (BIKE.on) { const r = bkRect(); BKZONE = r; }
function bkSmooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
function bkProf(u, k, o) { const T = BKTR, w = T.W / 2; if (u < -w) return null; const tb = Math.tan(T.bank) * k;
  if (u <= w) { o.h = (u + w) * tb; o.zone = 0; o.d = 0; o.s = tb; return o; }
  const d = u - w, h0 = T.W * tb; o.d = d;
  if (d <= T.Dp) { const q = Math.sqrt(T.Rq * T.Rq - d * d); o.h = h0 + T.Rq - q; o.zone = 1; o.s = d / q; return o; }
  if (d <= T.Dp + T.deckW) { o.h = h0 + T.Hp; o.zone = 2; o.s = 0; return o; }
  return null; }
function bkTrackU(x, z, o) { if (!BKTRK) return null; const T = BKTR, lx = x - BKTRK.cx, lz = z - BKTRK.cz, hx = T.Ls / 2;
  if (Math.abs(lx) > hx + T.Rc + 20 || Math.abs(lz) > T.Rc + 20) return null;
  if (Math.abs(lx) <= hx) { o.u = Math.abs(lz) - T.Rc; o.k = 0; o.nx = 0; o.nz = lz < 0 ? -1 : 1; }
  else { const dx = lx - (lx > 0 ? hx : -hx), r = Math.hypot(dx, lz) || 1e-6; o.u = r - T.Rc; o.nx = dx / r; o.nz = lz / r; o.k = bkSmooth((Math.PI / 2 - Math.abs(Math.atan2(lz, Math.abs(dx)))) / .45); }
  return o; }
function bkTrackAt(x, z, o) { return bkTrackU(x, z, o) ? bkProf(o.u, o.k, o) : null; }
// the RAIL round the outside of the deck: exact (a band of u), for the wheels (bkWalls) and for her / golems (bkOverlaps) -- no boxes with gaps
const BKRAIL = { u: BKTR.W / 2 + BKTR.Dp + BKTR.deckW + .15, hw: .25 };
function bkRailTop(k) { return BKTR.W * Math.tan(BKTR.bank) * k + BKTR.Hp + BKTR.railH; }
// the hooks (other parts call these; cheap outside the zone)
function bkChunkSkip(cx, cz) { const Z = BKZONE; if (!Z) return false; const s = 16; return cx * 32 + s > Z.x0 && cx * 32 - s < Z.x1 && cz * 32 + s > Z.z0 && cz * 32 - s < Z.z1; }
function bkGroundAt(x, z, y) { if (!BKTRK) return 0; const t = bkTrackAt(x, z, _bkTO); return t && t.h <= y + .3 ? t.h : 0; }
function bkOverlaps(minx, miny, minz, maxx, maxy, maxz, out) { if (!BKTRK) return; let h = -1;
  for (const x of [minx, maxx]) for (const z of [minz, maxz]) { const U = bkTrackU(x, z, _bkTO); if (!U) continue; if (Math.abs(U.u - BKRAIL.u) < BKRAIL.hw) h = Math.max(h, bkRailTop(U.k));
    else { const t = bkProf(U.u, U.k, _bkTO); if (t && t.h > h) h = t.h; } }
  if (h > miny + .005 && h > .02) out.push(minx, 0, minz, maxx, h, maxz); }
// the slope pulls the bike back down (banks, pipes); the pipe's LIP turns outward speed into UP (a halfpipe air: it turns round in the air to come back in)
function bkTrackTick(B, dt) {
  if (B.air) { if (B.lipAir && BKTRK) { const U = bkTrackU(B.pos.x, B.pos.z, _bkTO); if (U) { const vn = B.v.x * U.nx + B.v.z * U.nz; if (vn > 0) { B.v.x -= U.nx * vn; B.v.z -= U.nz * vn; } } }   /* a pipe air goes UP, never out over the rail */
    if (B.pipeTurn > 0) { const st = Math.min(B.pipeTurn, 5.5 * dt); B.yaw = bkWrap(B.yaw + st * B.pipeDir); B.pipeTurn -= st; B.speed = B.v.x * Math.sin(B.yaw) + B.v.z * Math.cos(B.yaw); } return; }
  B.pipeTurn = 0; B.lipAir = false; if (!BKTRK || B.loop) return; const t = bkTrackAt(B.pos.x, B.pos.z, _bkTO); if (!t || t.s < .02) return;
  const a = BK.grav * BK.slopeG * t.s / (1 + t.s * t.s), fx = Math.sin(B.yaw), fz = Math.cos(B.yaw);
  B.v.x -= t.nx * a * dt; B.v.z -= t.nz * a * dt; B.speed -= (t.nx * fx + t.nz * fz) * a * dt;
  if (t.zone === 1 && t.d > BKTR.Dp - .3) { const vn = B.v.x * t.nx + B.v.z * t.nz; if (vn > 2) {
      const out = t.nx * fx + t.nz * fz; B.v.x -= t.nx * vn; B.v.z -= t.nz * vn; B.air = true; B.airT = 0; B.vy = Math.min(14, vn * BK.lipK); B.pos.x -= t.nx * .35; B.pos.z -= t.nz * .35; B.lips++; B.lipAir = true;
      if (out > .55) { B.pipeTurn = Math.PI; B.pipeDir = (t.nz * fx - t.nx * fz) > 0 ? -1 : 1; }   /* headed out: swing round to face back in */
      B.speed = B.v.x * fx + B.v.z * fz; try { sfxSet('whoosh', .5, .8, .95); } catch (e) {} } } }
// THE LOOP: a 1-D ride round the circle once it is entered (riding +x across its foot): the engine pushes, gravity pulls along the path; the GRIP is the
// normal force N = loopGrip * v^2 / R + g cos(phi) -- below zero she falls off (at the top that is v^2 / R < g), keeps her angle, and lands how she lands.
function bkLoopNeed() { const g = BK.grav, R = BKL.R, vt = Math.sqrt(g * R / Math.max(.1, BK.loopGrip)); return { top: vt, entry: Math.sqrt(vt * vt + 4 * g * R) }; }
function bkLoopIn(B, x0) { if (!BKTRK || B.loop || B.air || B.crash || !B.ride) return; const lx0 = x0 - BKTRK.cx - BKL.x, lx = B.pos.x - BKTRK.cx - BKL.x, lz = B.pos.z - BKTRK.cz - BKL.z;
  if (!(lx0 < 0 && lx >= 0) || Math.abs(lz) > 1.7 || Math.sin(B.yaw) < .8 || B.speed < 4) return;
  B.loop = { phi: lx / BKL.R, v: B.speed }; B.pos.z = BKTRK.cz + BKL.z; B.yaw = Math.PI / 2; B.drift = false; B.wh = B.whv = 0; B.bank = 0; B.yawRate = 0; B.fx = B.rl = 0; }
function bkLoopTick(B, c, dt) { const L = B.loop, R = BKL.R, g = BK.grav, top = BK.top * (B.boostT > 0 ? BK.boost : 1), thr = B.boostT > 0 ? 1 : Math.max(0, c.thr);
  L.v += (BK.acc * thr * Math.max(0, 1 - L.v / top) - g * Math.sin(L.phi)) * dt; L.phi += L.v / R * dt;
  const lx = BKTRK.cx + BKL.x, lz = BKTRK.cz + BKL.z, N = BK.loopGrip * L.v * L.v / R + g * Math.cos(L.phi);
  if (L.phi <= 0) { B.loop = null; B.pos.set(lx - .05, 0, lz); B.speed = Math.min(0, L.v); B.v.set(B.speed, 0, 0); B.pitch = 0; return; }   // not enough to climb: rolls back out
  if (L.phi >= 2 * Math.PI) { B.loop = null; B.loops++; B.pos.set(lx + .05, 0, lz + BKL.off); B.speed = L.v; B.v.set(L.v, 0, 0); B.pitch = 0; B.loopCamT = .8;
    try { hiveToast('LOOP!', 'GRAVITY: DEFIED'); sfxSet('whoosh', .7, .7, .8); } catch (e) {} return; }
  B.pos.set(lx + R * Math.sin(L.phi), R - R * Math.cos(L.phi), lz + BKL.off * L.phi / (2 * Math.PI)); B.pitch = -L.phi; B.speed = L.v; B.v.set(L.v * Math.cos(L.phi), 0, 0); B.vy = L.v * Math.sin(L.phi); B.spin += L.v / BKG.R * dt;
  if (N < 0 && L.phi > .5 && L.phi < 2 * Math.PI - .5) {   // LOST GRIP: off the loop, her angle carried into the fall (a landing on her head = a wipeout)
    B.loop = null; B.air = true; B.airT = 0; B.vy = L.v * Math.sin(L.phi); B.speed = L.v * Math.cos(L.phi); B.v.set(B.speed, 0, 0); B.fx = -L.phi; B.pitch = 0; B.fwx = -L.v / R * .4; B.trk.fx = B.trk.rl = 0; B.loopCamT = 1.2;
    B.pos.y -= .3; try { hiveToast('LOST GRIP', 'TOO SLOW FOR THE LOOP'); } catch (e) {} } }
function bkLoopCam(cam, dt) { const B = BIKE; if (!B.loop) { B.loopCamT -= dt; if (B.loopCamT <= 0) return false; }   // from the side: the whole loop in view, the bike going round
  const lx = BKTRK.cx + BKL.x, lz = BKTRK.cz + BKL.z, R = BKL.R; _bkA.set(lx * .6 + B.pos.x * .4, R * .9 + (B.pos.y - R) * .3, lz - 12.5);
  B.cp.lerp(_bkA, 1 - Math.exp(-6 * dt)); cam.position.copy(B.cp); cam.lookAt(B.pos.x, B.pos.y + .6, B.pos.z); return true; }
// the MESHES: one sweep of the centreline (south straight +x, east turn, north straight -x, west turn); across it the painted track, then the pipe + deck +
// a skirt down to the ground; the rail's colliders round the outside; the loop's band + posts; arrows into the loop
function bkTrackRows() { const T = BKTR, hx = T.Ls / 2, rows = [], push = (x, z, nx, nz, k) => rows.push({ x, z, nx, nz, k });
  push(-hx, -T.Rc, 0, -1, 0); push(hx, -T.Rc, 0, -1, 0);
  for (let i = 1; i <= 40; i++) { const a = -Math.PI / 2 + Math.PI * i / 40; push(hx + T.Rc * Math.cos(a), T.Rc * Math.sin(a), Math.cos(a), Math.sin(a), bkSmooth((Math.PI / 2 - Math.abs(a)) / .45)); }
  push(-hx, T.Rc, 0, 1, 0);
  for (let i = 1; i <= 40; i++) { const a = Math.PI / 2 + Math.PI * i / 40; push(-hx + T.Rc * Math.cos(a), T.Rc * Math.sin(a), Math.cos(a), Math.sin(a), bkSmooth((Math.PI / 2 - Math.abs(a - Math.PI)) / .45)); }
  let v = 0; rows.forEach((r, i) => { if (i) v += Math.hypot(r.x - rows[i - 1].x, r.z - rows[i - 1].z); r.v = v; }); return rows; }
function bkSweep(rows, us, uvOf, skirt) { const [cx, cz] = BIKE.C, pos = [], uv = [], idx = [], o = {}, nc = us.length + (skirt ? 1 : 0);
  for (const r of rows) { for (const u of us) { const t = bkProf(u, r.k, o); pos.push(cx + r.x + r.nx * u, (t ? t.h : 0) + .03, cz + r.z + r.nz * u); uv.push(...uvOf(u, r.v)); }
    if (skirt) { const u = us[us.length - 1]; pos.push(cx + r.x + r.nx * u, 0, cz + r.z + r.nz * u); uv.push(...uvOf(u + 2, r.v)); } }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + nc; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function bkTrackTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');   // painted track: light asphalt, curbs, a dashed centre line
  /* (894, his: "it looks like all the textures are gone"): the pale low-contrast asphalt read FLAT under night + rain fog -- now a darker asphalt with real aggregate */
  x.fillStyle = '#4e525e'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const v = Math.random() < .5 ? 40 + Math.random() * 30 | 0 : 110 + Math.random() * 80 | 0; x.fillStyle = `rgba(${v},${v},${v + 8},.55)`; const r = Math.random() < .85 ? 2 : 3; x.fillRect(Math.random() * 256, Math.random() * 256, r, r); }
  for (let i = 0; i < 6; i++) { x.strokeStyle = 'rgba(25,26,32,.35)'; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); let px = Math.random() * 256, py = 0; x.moveTo(px, py); while (py < 256) { px += (Math.random() - .5) * 18; py += 10 + Math.random() * 20; x.lineTo(px, py); } x.stroke(); }   /* tar seams */
  for (let y = 0; y < 256; y += 32) for (const x0 of [0, 240]) { x.fillStyle = (y / 32) % 2 ? '#f4f4f6' : '#e0384a'; x.fillRect(x0, y, 16, 32); }
  x.fillStyle = '#ffffff'; x.fillRect(123, 0, 10, 120); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(61, 0, 4, 256); x.fillRect(190, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; }
function bkTrackBuild(glow) { const B = BIKE, T = BKTR, [cx, cz] = B.C, w = T.W / 2, rows = bkTrackRows();
  BKTRK = { cx, cz };
  const trk = new THREE.Mesh(bkSweep(rows, [-w, -w / 2, 0, w / 2, w], (u, v) => [(u + w) / T.W, v / 8]), new THREE.MeshStandardMaterial({ map: bkTrackTex(), roughness: .85, metalness: .05, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  trk.receiveShadow = true; trk.userData.bk = 1; scene.add(trk);
  const ds = [0, .6, 1.2, 1.7, 2.1, 2.4, T.Dp], us = ds.map(d => w + d).concat([w + T.Dp + T.deckW]);
  let ptex = null; try { ptex = GTEX.cem.clone(); ptex.needsUpdate = true; ptex.wrapS = ptex.wrapT = THREE.RepeatWrapping; } catch (e) {}
  const pipe = new THREE.Mesh(bkSweep(rows, us, (u, v) => [(u - w) / 3, v / 3], true), new THREE.MeshStandardMaterial({ color: 0xdfe3ee, map: ptex, roughness: .8, side: THREE.DoubleSide }));
  pipe.castShadow = pipe.receiveShadow = true; pipe.userData.bk = 1; scene.add(pipe);
  // neon: the pipe's lip (cyan) and the deck's outer edge (magenta), segment by segment along the rows; the rail's colliders on the deck edge
  const o = {}, edge = (u, y0, hex, k) => { for (let i = 0; i < rows.length - 1; i++) { const a = rows[i], b = rows[i + 1], ta = bkProf(u, a.k, o).h, tb = bkProf(u, b.k, o).h,
      ax = cx + a.x + a.nx * u, az = cz + a.z + a.nz * u, bx = cx + b.x + b.nx * u, bz = cz + b.z + b.nz * u, L = Math.hypot(bx - ax, bz - az); if (L < .01) continue;
      const g = bkBox(.12, .1, L + .05, 0, 0, 0, hex, 0, 0, 0, k); g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(bx - ax, bz - az)).setPosition((ax + bx) / 2, (ta + tb) / 2 + y0, (az + bz) / 2)); glow.push(g); } };
  edge(w + T.Dp - .02, .08, BKC.CY, 1.7); edge(w + T.Dp + T.deckW - .06, .08 + T.railH, BKC.MG, 1.7); edge(-w + .1, .05, BKC.CY, 1.2);
  // the LOOP: its band (the riding surface, faces in), a darker back, neon edges; two posts + a beam; arrows on the way in
  const R = BKL.R, lx = cx + BKL.x, lz = cz + BKL.z, strip = (rad, z0, z1, n = 96) => { const pos = [], idx = [], uv = [];
      for (let i = 0; i <= n; i++) { const ph = i / n * 2 * Math.PI, zc = lz + BKL.off * ph / (2 * Math.PI), y = R - rad * Math.cos(ph), x = lx + rad * Math.sin(ph); pos.push(x, y, zc + z0, x, y, zc + z1); uv.push(0, i / 8, 1, i / 8); if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const band = new THREE.Mesh(strip(R, -BKL.w / 2, BKL.w / 2), trk.material); band.userData.bk = 1; scene.add(band);
  const back = new THREE.Mesh(strip(R + .25, -BKL.w / 2 - .1, BKL.w / 2 + .1), new THREE.MeshStandardMaterial({ color: 0x3b3a52, roughness: .6, metalness: .3, side: THREE.DoubleSide })); back.castShadow = true; back.userData.bk = 1; scene.add(back);
  for (const [z0, z1, hex] of [[-BKL.w / 2 - .02, -BKL.w / 2 + .14, BKC.CY], [BKL.w / 2 - .14, BKL.w / 2 + .02, BKC.MG]]) { const e = strip(R - .03, z0, z1); bkCol(e, hex, 1.7); e.deleteAttribute('uv'); e.deleteAttribute('normal');
    const m = new THREE.Mesh(e, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide })); m.userData.bk = 1; scene.add(m); }
  for (const pz of [lz - BKL.w / 2 - 1.1, lz + BKL.off + BKL.w / 2 + 1.1]) { STATIC.push({ min: new THREE.Vector3(lx - .35, 0, pz - .35), max: new THREE.Vector3(lx + .35, 2 * R + .6, pz + .35), m: null, bkMine: true });
    glow.push(bkBox(.08, 2 * R + .6, .08, lx - .38, R + .3, pz, BKC.CY, 0, 0, 0, 1.4)); }
  const posts = bkMesh([bkBox(.7, 2 * R + .6, .7, lx, R + .3, lz - BKL.w / 2 - 1.1, 0x4a4864), bkBox(.7, 2 * R + .6, .7, lx, R + .3, lz + BKL.off + BKL.w / 2 + 1.1, 0x4a4864),
    bkBox(.5, .5, BKL.off + BKL.w + 2.9, lx, 2 * R + .85, lz + BKL.off / 2, 0x4a4864)], BKM.body, true); scene.add(posts);
  for (let i = 0; i < 4; i++) { const ax = lx - 7 - i * 3.2; for (const sg of [-1, 1]) glow.push(bkBox(.14, .03, 1.5, ax, .06, lz + sg * .45, BKC.CY, 0, sg * .75, 0, 1.6)); } }
function bkStart(both) { const B = BIKE, [cx, cz] = B.C; B.loop = null; B.crash = null; B.air = false; B.fx = B.rl = B.fwx = B.rwz = 0; B.pitch = 0; B.vy = 0;
  B.pos.set(cx - 40, 0, cz + BKL.z); B.yaw = Math.PI / 2; B.camYaw = B.yaw; B.v.set(0, 0, 0); B.speed = 0; B.camSnap = true;
  if (both) { const P = player; P.kd = null; P.pos.set(cx - 38.6, 0, cz + BKL.z - 2.4); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.atan2(B.pos.x - P.pos.x, B.pos.z - P.pos.z); } }

// ---- the RIDE: physics (planar sub-stepped against walls / cells / ramp sides, a vertical with airtime off lips), rams, visuals
const BKN = [];   // the STATIC boxes near the bike this frame
function bkNear(p, r) { BKN.length = 0; for (const b of STATIC) if (b.max.x > p.x - r && b.min.x < p.x + r && b.max.z > p.z - r && b.min.z < p.z + r) BKN.push(b); }
function bkGround(x, z, y) { let g = 0; const lim = y + BKG.STEPUP;
  for (const b of BKN) if (!b.bk && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= lim && b.max.y > g) g = b.max.y;
  const i = Math.floor(x / CELL), k = Math.floor(z / CELL); for (let j = Math.floor(lim / CELL) - 1; j >= 0 && (j + 1) * CELL > g; j--) if (cells.has(key(i, j, k))) { g = (j + 1) * CELL; break; }
  for (const R of BIKE.ramps) { const h = bkRampH(R, x, z); if (h !== null && h <= lim && h > g) g = h; }
  if (JK.ramps.length) { const h = jkRampH(x, z); if (h !== null && h <= lim && h > g) g = h; }   /* (1999) the city's jump kit */
  if (BKTRK) { const t = bkTrackAt(x, z, _bkTO); if (t && t.h <= y + 2.5 && t.h > g) g = t.h; }   /* the TRACK: one continuous surface, never a wall */
  return g; }
// one circle (x, z, r) against one box's footprint: the push out, or null
function bkPush(cx, cz, r, x0, z0, x1, z1) { const qx = Math.max(x0, Math.min(x1, cx)), qz = Math.max(z0, Math.min(z1, cz)), dx = cx - qx, dz = cz - qz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return null; if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; return [dx * k, dz * k]; }
  const l = cx - x0, rr = x1 - cx, b = cz - z0, t = z1 - cz, m = Math.min(l, rr, b, t);
  return m === l ? [-(l + r), 0] : m === rr ? [rr + r, 0] : m === b ? [0, -(b + r)] : [0, t + r]; }
// three circles down the bike's length vs everything solid between the step height and 1.3 m: pushes the bike out, returns the summed normal
function bkWalls(B) { const p = B.pos, fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), r = .36, y0 = p.y + BKG.STEPUP, y1 = p.y + 1.3; let nx = 0, nz = 0, hit = false;
  const add = q => { if (!q) return; p.x += q[0]; p.z += q[1]; nx += q[0]; nz += q[1]; hit = true; };
  for (const o of [-.72, 0, .72]) { const cx = () => p.x + fx * o, cz = () => p.z + fz * o;
    for (const b of BKN) { if (b.bk || b.max.y <= y0 || b.min.y >= y1) continue; add(bkPush(cx(), cz(), r, b.min.x, b.min.z, b.max.x, b.max.z)); }
    const i0 = Math.floor((cx() - r) / CELL), i1 = Math.floor((cx() + r) / CELL), k0 = Math.floor((cz() - r) / CELL), k1 = Math.floor((cz() + r) / CELL), j0 = Math.max(0, Math.floor(y0 / CELL)), j1 = Math.floor((y1 - 1e-6) / CELL);
    for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) { const c = cells.get(key(i, j, k)); if (!c) continue;
      if (c.fam && c.fam.startsWith('crate') && Math.abs(B.speed) > 3) { bkCrate(c, B); continue; }
      if (CRASH.on && Math.abs(B.speed) * Math.sqrt(crashMass()) > CRASH.vBike && !crashStaticAt(cx() - r, y0, cz() - r, cx() + r, y1, cz() + r)) { const n = crashLine(cx(), p.y, cz(), fx, fz, Math.min(CRASH.dentMax, .5 + (Math.abs(B.speed) - CRASH.vBike) * CRASH.dent), fx * B.speed, fz * B.speed); if (n) { crashFx(cx(), p.y, cz(), fx, fz, false); B.speed *= -.2; } }   /* (2042) the bike CRASHES (a hole partway, a bounce back); it never drives through */
      add(bkPush(cx(), cz(), r, i * CELL, k * CELL, (i + 1) * CELL, (k + 1) * CELL)); }
    for (const R of B.ramps) { const X = cx(), Z = cz(), u = (X - R.x0) * R.dx + (Z - R.z0) * R.dz, v = (X - R.x0) * R.dz - (Z - R.z0) * R.dx, w = R.wid / 2;
      const uc = Math.max(0, Math.min(R.len, u)), vc = Math.max(-w, Math.min(w, v)); if (R.H * uc / R.len <= y0 || p.y > R.H + .1) continue;   // low there (or over it): the surface, not a wall
      let du = u - uc, dv = v - vc; const d = Math.hypot(du, dv); if (d >= r) continue;
      if (d > 1e-6) { const k = (r - d) / d; du *= k; dv *= k; }   // a side / the back face from outside
      else { if (R.H * uc / R.len <= y0 + .6) continue; const a = w - v, b2 = v + w, c2 = R.len - u, m = Math.min(a, b2, c2); du = dv = 0; if (m === a) dv = a + r; else if (m === b2) dv = -(b2 + r); else du = c2 + r; } // over the slope: only when far under it (rolling UP it is never a wall)
      add([du * R.dx + dv * R.dz, du * R.dz - dv * R.dx]); }
    { const U = bkTrackU(cx(), cz(), _bkTO); if (U && Math.abs(U.u - BKRAIL.u) < BKRAIL.hw + r && p.y < bkRailTop(U.k) + 8) {   /* the RAIL (tall for the bike: a pipe air never clears it) */
        const inside = U.u < BKRAIL.u, pen = inside ? U.u + r - (BKRAIL.u - BKRAIL.hw) : (BKRAIL.u + BKRAIL.hw) - (U.u - r), sg = inside ? -1 : 1; add([U.nx * pen * sg, U.nz * pen * sg]); } } }
  if (!hit) return null; const L = Math.hypot(nx, nz) || 1; return [nx / L, nz / L]; }
function bkMove(B, dt) { const p = B.pos, hs = Math.hypot(B.v.x, B.v.z), n = Math.min(10, Math.max(1, Math.ceil(hs * dt / .2))), h = dt / n; let hitV = 0;
  bkNear(p, hs * dt + 3);
  const fx = Math.sin(B.yaw), fz = Math.cos(B.yaw);
  for (let s = 0; s < n; s++) { p.x += B.v.x * h; p.z += B.v.z * h; const N = bkWalls(B);
    if (N) { const vn = B.v.x * N[0] + B.v.z * N[1]; if (vn < 0) { B.v.x -= (1 + BK.bounce) * vn * N[0]; B.v.z -= (1 + BK.bounce) * vn * N[1]; hitV = Math.max(hitV, -vn); } }
    bkVert(B, fx, fz, h); }   // the vertical every substep too: at speed a whole frame's climb up a ramp would read as a wall
  if (hitV > 0) { B.speed = B.v.x * fx + B.v.z * fz; if (hitV > 6) bkCrash(B, hitV); } }
function bkVert(B, fx, fz, dt) { const p = B.pos, W = BKG.WB, y = p.y, gF = bkGround(p.x + fx * W, p.z + fz * W, y), gR = bkGround(p.x - fx * W, p.z - fz * W, y), g = Math.max(bkGround(p.x, p.z, y), (gF + gR) / 2);
  B.gF = gF; B.gR = gR;
  if (B.air) { B.vy -= BK.grav * dt; p.y += B.vy * dt; B.airT += dt; if (p.y <= g && B.vy <= 0) { const imp = -B.vy; p.y = g; B.air = false; B.vy = 0; B.gvy = 0; if (bkTouch(B, imp)) bkLand(B, imp); } }
  else if (g < y - .3) { B.air = true; B.airT = 0; B.vy = Math.max(0, B.gvy) * BK.kick; }   // off a lip: the ramp's climb rate is the launch
  else { B.gvy = damp(B.gvy, clamp((g - y) / Math.max(dt, 1e-3), -20, 25), 30, dt); p.y = g; } }
function bkCrash(B, v) { B.hits++; B.sq = Math.max(B.sq, Math.min(.8, v / 20)); shake = Math.max(shake, Math.min(.45, v / 32)); try { sfxImpact('metal', v > 12); sfxThud(); } catch (e) {} }
function bkLand(B, imp) { B.sq = Math.max(B.sq, clamp(imp / 12, .15, 1)); if (imp < 4) return;
  shake = Math.max(shake, clamp(imp / 60, .05, .25)); try { sfxSet('land', clamp(imp / 14, .3, .9), .7, .85); } catch (e) {}
  for (let i = 0; i < 4; i++) try { puff(_bkA.set(B.pos.x + rand(-.6, .6), B.pos.y + .1, B.pos.z + rand(-.8, .8)), _bkB.set(rand(-2, 2), rand(.3, 1.2), rand(-2, 2)), .6, .3, 1.1, facE(0x6a6680), facE(0x2a2838), false, .5, 2.5); } catch (e) {} }
// RAMMING: anything in `golems` (every enemy proxy) under the bike's length takes damage through the game's own path (hurtGolem + enemyHitFx), scaled
// with speed; a plain golem that lives is thrown; barrels go off
function bkRam(B, dt) { for (const [G, t] of B.ramCd) { if (t - dt <= 0) B.ramCd.delete(G); else B.ramCd.set(G, t - dt); }
  const as = Math.abs(B.speed); if (as < 3.5) return; const fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), p = B.pos;
  for (const G of golems.slice()) { if (!G.alive || G.drop > 0 || B.ramCd.has(G)) continue; const gx = G.pos.x - p.x, gz = G.pos.z - p.z; if (gx * gx + gz * gz > 25) continue;
    if (G.pos.y > p.y + 1.6 || G.pos.y + (G.h || 1.4) < p.y) continue;
    const u = clamp(gx * fx + gz * fz, -.8, .95), dx = gx - fx * u, dz = gz - fz * u, rr = (G.r || .55) + .42; if (dx * dx + dz * dz > rr * rr) continue;
    const push = new THREE.Vector3(fx + gx * .3, 0, fz + gz * .3), at = new THREE.Vector3(G.pos.x, G.pos.y + .8, G.pos.z), dmg = BK.ram * clamp(as / 10, .5, 3); B.ramCd.set(G, .6);
    try { hurtGolem(G, dmg, push.clone(), at); } catch (e) { console.warn('bike ram', e); }
    const killed = !G.alive; try { enemyHitFx(G, dmg, push.clone().normalize(), at, killed); } catch (e) {}
    if (!killed && G.vel && !G.robot && !G.kasa && !G.wasp && !G.flyer && !G.centi) { G.vel.set(fx * as * .75 + gx * .5, 5 + as * .3, fz * as * .75 + gz * .5); G.grounded = false; }
    B.speed *= killed ? .92 : .8; B.rams++; shake = Math.max(shake, .22); try { if (!sfxImpact('robot', killed)) sfxThud(); sfxSet('imp_knock', .5, .8, 1); } catch (e) {} }
  for (const b of barrels) if (b.alive && Math.hypot(b.pos.x - p.x - fx * .5, b.pos.z - p.z - fz * .5) < 1.1 && Math.abs(b.pos.y - p.y) < 1.2) b.fuse = .001; }
function bkVisual(B, c, dt) { const as = Math.abs(B.speed);
  B.bank = damp(B.bank, bkBankTarget(B), BK.bankLag, dt); /* the lean's inertia (was 7) */
  const hs = Math.hypot(B.v.x, B.v.z), slope = Math.atan2(B.gF - B.gR, 2 * BKG.WB);
  if (!B.loop) B.pitch = damp(B.pitch, B.air ? -Math.atan2(B.vy, Math.max(4, hs)) * .55 : -slope, B.air ? 4 : 14, dt);
  let wt = 0; if (B.ride && !B.air && c.thr > .85 && B.speed > .5 && B.speed < BK.top * .5) wt = BK.wheelie * (1 - B.speed / (BK.top * .5));
  if (B.wheelieKick > 0) { wt = Math.max(wt, BK.wheelie * 1.1); B.wheelieKick -= dt; }
  B.wheelie = damp(B.wheelie, B.air ? B.wheelie * .95 : wt, 6, dt); B.sq = damp(B.sq, 0, 5, dt);
  B.steerVis = damp(B.steerVis, B.ride ? clamp(c.steer * .45 * (1 - .7 * Math.min(1, as / BK.top)) - (B.drift ? Math.sign(B.yawRate) * .3 : 0), -.5, .5) : (as < .3 ? .3 : 0), 10, dt);
  B.spin += B.speed / BKG.R * dt;
  bkOrient(B, B.root); B.pk = damp(B.pk, B.air || B.crash ? 1 : 0, 10, dt);   /* in the air / tumbling it turns about its middle, on the road about its tyres */
  { const hc = B.crash && !B.air ? .28 + .42 * Math.abs(Math.cos(B.fx) * Math.cos(B.rl)) : .7; _bkC.set(0, .7, 0).applyQuaternion(B.root.quaternion);
    B.root.position.set(B.pos.x + B.pk * -_bkC.x, B.pos.y + B.pk * (hc - _bkC.y), B.pos.z + B.pk * -_bkC.z); }
  B.pivot.rotation.x = -Math.max(B.wheelie, B.wh); B.body.position.y = -B.sq * .12;
  B.steer.rotation.y = B.steerVis; B.pivF.rotation.y = B.steerVis * .8; B.wr.position.y = (B.wrY0 ?? BKG.R) + B.sq * .12; B.wf.position.y = (B.wfY0 ?? -.684) + B.sq * .12; B.wf.rotation.x = B.wr.rotation.x = B.spin * (B.spinK || 1);   /* (new model) its own wheel heights + spin scale (bkSkin) */
  const lit = B.ride && !!BK.beam; B.beam.visible = B.pool.visible = lit; if (lit) { const k = .85 + .15 * Math.sin(performance.now() * .031) * (B.boostT > 0 ? 1 : 0); const nk = .7 + .75 * (typeof TIME !== 'undefined' ? TIME.f || 0 : 0); BKM.beam.uniforms.uK.value = k * nk; BKM.pool.uniforms.uK.value = (B.air ? .4 : k) * nk;   /* (brighter at NIGHT) */
    { const pw = B.pool.getWorldPosition(_bkPW), gy = groundUnder(pw.x, pw.z, pw.y + 2); if (Math.abs(gy - pw.y) < 2.5) { pw.y = gy + .05; B.pool.parent.worldToLocal(pw); B.pool.position.y = pw.y; } } } }   /* (the pool on the REAL ground ahead, not the bike's own plane) */
function bikePhys(dt, mx, my, boostReq, T = { fl: null, hx: 0, hy: 0 }) { const B = BIKE, c = bkInput(B, mx, my, B.ride && !B.crash);
  if (B.ride && boostReq && B.boostCd <= 0) { B.boostT = BK.boostT; B.boostCd = BK.boostCd + BK.boostT; B.speed = Math.max(B.speed, 0) + BK.boostKick; if (!B.air) B.wheelieKick = .4; if (B.wh > .2) B.whv += 4.5;   /* boosting a held wheelie: the front kicks up (too far = loop-out) */
    try { sfxSet('whoosh', .7, .62, .72); } catch (e) {} shake = Math.max(shake, .12); }
  B.boostT = Math.max(0, B.boostT - dt); B.boostCd = Math.max(0, B.boostCd - dt);
  if (B.loop) { bkLoopTick(B, c, dt); bkVisual(B, c, dt); return; }
  const x0 = B.pos.x; bkDrive(B, c, dt); bkTricks(B, T, c, dt); bkTrackTick(B, dt); bkMove(B, dt); bkLoopIn(B, x0); bkRam(B, dt); bkVisual(B, c, dt); }

// ---- MOUNT / DISMOUNT: the game's interact convention (the gun pickup's press-and-hold, 05g): the right thumb down and still, G, or pad LB; a cyan ring fills
const bkP = document.createElement('div'); bkP.id = 'bikeprompt';
bkP.style.cssText = 'position:fixed;left:0;top:0;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:42px;display:none;align-items:center;justify-content:center;flex-direction:column;pointer-events:none;z-index:25;border:3px solid #22f0ff;background:rgba(4,18,30,.35);font:700 12px/1.1 system-ui,sans-serif;color:#bff;letter-spacing:.08em';
bkP.innerHTML = '<svg width="150" height="150" viewBox="0 0 150 150" style="position:absolute;left:-36px;top:-36px;overflow:visible"><circle cx="75" cy="75" r="64" fill="none" stroke="rgba(34,240,255,.25)" stroke-width="7"/><circle class="hf" cx="75" cy="75" r="64" fill="none" stroke="#ff2fb0" stroke-width="9" stroke-linecap="round" transform="rotate(-90 75 75)" stroke-dasharray="402.1" stroke-dashoffset="402.1"/></svg><span class="t">RIDE</span><span class="h" style="font-size:9px;opacity:.7">HOLD</span>';
document.body.appendChild(bkP); const bkPf = bkP.querySelector('.hf'), bkPt = bkP.querySelector('.t');
function bkPrompt() { bkDbBtn(); const B = BIKE, show = (BIKE.on || BIKE.city) && !selecting && (B.near || (B.ride && B.hold > .03)); if (bkP.style.display !== (show ? 'flex' : 'none')) bkP.style.display = show ? 'flex' : 'none'; if (!show) return;
  const R = pads.R; bkP.style.left = (R.ox > 0 ? R.ox : innerWidth * .8) + 'px'; bkP.style.top = (R.oy > 0 ? R.oy : innerHeight * .72) + 'px';
  const u = clamp(B.hold / BK.holdT, 0, 1); if (bkP._u !== u) { bkP._u = u; bkPf.setAttribute('stroke-dashoffset', (402.1 * (1 - u)).toFixed(1)); }
  const t = B.ride ? 'GET OFF' : 'RIDE'; if (bkPt.textContent !== t) bkPt.textContent = t; }
function bikeHold(P, dt) { const B = BIKE, R = pads.R, keyH = !!(keys.KeyG || LOAD.padHold); if (B.keyLock && !keyH) B.keyLock = false; if (B.city) bkTwinSwap(P);
  const thumb = R.id !== null && !R.pend && R.trav < .35 && R.t0 > B.armT, held = thumb || (keyH && !B.keyLock);
  if (bkSlideIn(P)) return;   /* (Colin, Dec 10) SLIDE INTO IT = the mount jump, out of the slide */
  B.near = !B.ride && !B.crash && !P.kd && !GF.local && !LOAD.near && P.grounded && Math.hypot(B.pos.x - P.pos.x, B.pos.z - P.pos.z) < 2.4 && Math.abs(B.pos.y - P.pos.y) < 1.2 && Math.abs(B.speed) < 4;
  if ((B.near || B.ride) && held) { B.hold += dt; if (B.hold >= BK.holdT) { B.hold = 0; B.armT = R.id !== null ? R.t0 : performance.now(); B.keyLock = keyH; if (B.ride) bikeOff(true); else bkMount(P); } }
  else B.hold = Math.max(0, B.hold - dt * 4); }
// (Colin, Dec 10: "if you slide tackle into a vehicle, similar to how if you slide tackle into a gun you pick it up ... it'll initiate the jump to start
// riding it") the slide's own pickup test (05g loadTick: within LOAD.slideR flat, 1.6 m in height, any time in the slide): measured to the nearest point
// on the bike's wheelbase line; the FLIP ARC leap then leaves at the slide's velocity (05l). Every hero (the slide is everyone's).
function bkSlideIn(P) { const B = BIKE; if (!(P.slideT > 0) || B.ride || B.crash || !B.root || !B.root.visible || P.kd || GF.local || (B.offT || 0) > 0 || Math.abs(B.speed) > 4) return false;
  const fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), rx = P.pos.x - B.pos.x, rz = P.pos.z - B.pos.z, t = clamp(rx * fx + rz * fz, -BKG.WB, BKG.WB), d = Math.hypot(rx - fx * t, rz - fz * t);
  if (d > (typeof LOAD !== 'undefined' ? LOAD.slideR : 1.6) || Math.abs(B.pos.y - P.pos.y) > 1.6 || (typeof rideSlideAhead === 'function' && !rideSlideAhead(P, B.pos.x + fx * t, B.pos.z + fz * t))) return false; B.slideIns = (B.slideIns || 0) + 1; bkMount(P, true); return true; }
function bikeOnRide(P) { const B = BIKE; if (B.ride || !B.root) return; camEaseStart(camera, 'bike'); B.ride = true; B.hol0 = HOL.on; HOL.on = true; B.camYaw = B.yaw; B.camSnap = true; B.near = false; BKT.live = false;
  B.speed = B.v.x * Math.sin(B.yaw) + B.v.z * Math.cos(B.yaw); try { sfxSet('clang', .3, .75, .85); } catch (e) {} }
rideExitReg('bike', () => BIKE.ride, () => bikeOff(true));   /* (1301) the shared EXIT button (05l): off to her side, as the hold */
function bkJumpOff(P) { const B = BIKE; if (!B.ride) return; const vx = B.v.x, vz = B.v.z; B.body.updateMatrixWorld(true); B.seat.getWorldPosition(_bkG); bikeOff(false);
  const lx = Math.cos(B.yaw), lz = -Math.sin(B.yaw), s = B.dot > 0 ? -1 : 1;   /* off the high side */
  P.pos.set(_bkG.x + lx * .3 * s, _bkG.y + .15, _bkG.z + lz * .3 * s); P.vel.set(vx * .9 + lx * 1.6 * s, 7.5, vz * .9 + lz * 1.6 * s); P.grounded = false; P.air = .01; P.jumps = 1;
  B.jumpOffs = (B.jumpOffs || 0) + 1; resetOnFoot(P, B.yaw); try { sfxSet('whoosh', .5, 1.05, 1.2); } catch (e) {} }   /* (1299) a real jump up + off the side with the bike's momentum: airborne (flips / the jetpack still hers) */
function bikeOff(place) { const B = BIKE, P = player; if (!B.ride) return; camEaseStart(camera, 'bike'); flipMountStop(); B.ride = false; B.offT = .8; B.db = false; B.dbTgt = null; HOL.on = B.hol0; B.hold = 0;
  if (B.wpn0 !== null) { try { if (wpn !== B.wpn0) swapTo(B.wpn0); } catch (e) {} B.wpn0 = null; }
  if (place) { const lx = Math.cos(B.yaw), lz = -Math.sin(B.yaw); let ok = false;
    for (const s of [1, -1]) { const x = B.pos.x + lx * 1.15 * s, z = B.pos.z + lz * 1.15 * s, y = floorBelow(x, z, B.pos.y + 1.2);
      if (!solidAt(_bkA.set(x, y + 1, z)) && !solidAt(_bkA.set(x, y + .3, z))) { P.pos.set(x, y, z); ok = true; break; } }
    if (!ok) P.pos.set(B.pos.x, B.pos.y + 1.4, B.pos.z);
    P.vel.set(B.v.x * .4, 3.5, B.v.z * .4); P.grounded = false; }
  camYaw = B.camYaw; P.yaw = B.yaw; root.rotation.set(0, P.yaw, 0); if (model) { model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); } B.camAimT = 0; B.camAimPt = null; resetOnFoot(P, B.yaw); }   /* (1301) the shared clean on-foot state (05l) */

// ---- HER ON IT: the clip plays underneath; the hips go to the seat, the spine leans in, two-bone IK puts the feet on the pegs and the hands on the grips
function bkBones() { const B = BIKE; if (B.bnM === model) return B.bn; B.bnM = model; B.bn = null; if (!model) return null;
  const f = n => { let b = null; model.traverse(o => { if (!b && o.isBone && o.name.endsWith(n)) b = o; }); return b; };
  const o = { hips: f('Hips'), sp: f('Spine'), sp1: f('Spine1'), sp2: f('Spine2'), neck: f('Neck'), ul: f('LeftUpLeg'), ll: f('LeftLeg'), fl: f('LeftFoot'), ur: f('RightUpLeg'), lr: f('RightLeg'), fr: f('RightFoot'),
    al: f('LeftArm'), fal: f('LeftForeArm'), hl: f('LeftHand'), ar: f('RightArm'), far: f('RightForeArm'), hr: f('RightHand') };
  if (o.hips && o.ul && o.ll && o.fl && o.ur && o.lr && o.fr && o.al && o.fal && o.hl && o.ar && o.far && o.hr) B.bn = o; return B.bn; }
function bkRotW(b, R) { b.parent.getWorldQuaternion(_bkQ2); b.getWorldQuaternion(_bkQ3); _bkQ3.premultiply(R); b.quaternion.copy(_bkQ2.invert().multiply(_bkQ3)); b.updateMatrixWorld(true); }
function bkAim(b, from, to) { b.getWorldPosition(_bkE); _bkC.subVectors(from, _bkE).normalize(); _bkD.subVectors(to, _bkE).normalize(); bkRotW(b, _bkQ.setFromUnitVectors(_bkC, _bkD)); }
function bkIK(A, Bn, Cn, T, pole) { const a = A.getWorldPosition(new THREE.Vector3()), b = Bn.getWorldPosition(new THREE.Vector3()), c = Cn.getWorldPosition(new THREE.Vector3());
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = new THREE.Vector3().subVectors(T, a), L = clamp(d.length(), 1e-3, (l1 + l2) * .999); d.normalize();
  const pp = pole.clone().addScaledVector(d, -pole.dot(d)); if (pp.lengthSq() < 1e-6) pp.set(0, 1, 0); pp.normalize();
  const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), knee = a.clone().addScaledVector(d, l1 * ca).addScaledVector(pp, l1 * Math.sqrt(1 - ca * ca));
  bkAim(A, b, knee); Cn.getWorldPosition(c); Bn.getWorldPosition(b); bkAim(Bn, c, a.clone().addScaledVector(d, L)); }
function bkBarrelW(out) { pistol.updateMatrixWorld(true); const b = typeof gunBarJ === 'function' ? gunBarJ('pistol') : _bkG.set(-1, 0, 0); return out.copy(b).transformDirection(pistol.matrixWorld); }   /* the pistol's barrel, world */
function bkMuzzleW(out) { pistol.updateMatrixWorld(true); return out.copy(PISTOL.muzzle).applyMatrix4(pistol.matrixWorld); }
function bkPose(P) { const B = BIKE; if (!model) return;
  B.body.updateMatrixWorld(true); B.body.getWorldQuaternion(_bkQ); const q = _bkQ.clone(); B.seat.getWorldPosition(_bkF);
  root.position.copy(_bkF); root.quaternion.copy(q); model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
  const bn = bkBones(); if (!bn) return;
  _bkUp.set(0, 1, 0).applyQuaternion(q); _bkL.set(1, 0, 0).applyQuaternion(q); _bkFw.set(0, 0, 1).applyQuaternion(q);
  bn.hips.getWorldPosition(_bkA); root.position.add(_bkB.copy(_bkF).addScaledVector(_bkUp, .1).sub(_bkA)); root.updateMatrixWorld(true);
  const as = Math.abs(B.speed), lean = .32 + .22 * Math.min(1, as / BK.top) + (B.boostT > 0 ? .12 : 0) - Math.max(B.wheelie, B.wh) * .6, sp = [bn.sp, bn.sp1, bn.sp2].filter(Boolean);
  for (const s of sp) bkRotW(s, _bkQ.setFromAxisAngle(_bkL, lean / sp.length));
  for (const s of sp) bkRotW(s, _bkQ.setFromAxisAngle(_bkFw, -B.bank * .25 / sp.length));   // her shoulders drop a little further into the turn than the bike
  if (bn.neck) bkRotW(bn.neck, _bkQ.setFromAxisAngle(_bkL, -lean * .6));
  const aim = B.db ? (B.dbTgt || _bkD.copy(B.pos).addScaledVector(_bkFw, 12).setY(B.pos.y + 1.3)) : (B.camAimT > 0 && B.camAimPt ? B.camAimPt : null); /* (1277) CAMERA AIM: the one-arm shot at the camera's aim */
  if (aim) { const tw = clamp(bkWrap(Math.atan2(aim.x - B.pos.x, aim.z - B.pos.z) - B.yaw), -1.1, 1.1) * .55;   // DRIVE-BY: the torso turns toward the target
    for (const s of sp) bkRotW(s, _bkQ.setFromAxisAngle(_bkUp, tw / sp.length)); B.dbAim.copy(aim); }
  for (const s of [1, -1]) { const L = s > 0;
    if (!L && aim) {   // her RIGHT arm out at the target (straight: the IK clamps a far goal), then the hand turns the pistol's barrel onto it
      const sh = bn.ar.getWorldPosition(new THREE.Vector3()), goal = sh.clone().addScaledVector(B.dbAim.clone().sub(sh).normalize(), 2);
      bkIK(bn.ar, bn.far, bn.hr, goal, _bkUp.clone().negate().addScaledVector(_bkFw, -.3));
      try { if (pistol.parent && pistol.visible) for (let it = 0; it < 2; it++) { const f = bkBarrelW(_bkC), w = _bkD.copy(B.dbAim).sub(bkMuzzleW(_bkE)).normalize(); bkRotW(bn.hr, _bkQ.setFromUnitVectors(f, w)); } } catch (e) {}   /* (1281 fix) the barrel is the joint's -X (09 GUNPTS), not +Z: she pointed 90 deg off */
      const peg = B.pegR.getWorldPosition(new THREE.Vector3()); bkIK(bn.ur, bn.lr, bn.fr, peg, _bkFw.clone().addScaledVector(_bkUp, .2).addScaledVector(_bkL, -.35)); continue; }
    const peg = (L ? B.pegL : B.pegR).getWorldPosition(new THREE.Vector3()), grip = (L ? B.gripL : B.gripR).getWorldPosition(new THREE.Vector3());
    bkIK(L ? bn.ul : bn.ur, L ? bn.ll : bn.lr, L ? bn.fl : bn.fr, peg, _bkFw.clone().addScaledVector(_bkUp, .2).addScaledVector(_bkL, .35 * s));
    bkIK(L ? bn.al : bn.ar, L ? bn.fal : bn.far, L ? bn.hl : bn.hr, grip, _bkL.clone().multiplyScalar(s).addScaledVector(_bkUp, -.5).addScaledVector(_bkFw, -.4)); } }
// ---- the CHASE CAM: behind and above, lagging the heading (in a drift it splits the heading and the slide), pulling back + widening with speed
function bkCam(cam, dt) { const B = BIKE, as = Math.abs(B.speed), hs = Math.hypot(B.v.x, B.v.z); let ty = B.yaw;
  if (B.loop || B.loopCamT > 0) { if (bkLoopCam(cam, dt)) return; }
  if (hs > 4 && B.speed > 0) ty = B.yaw + bkWrap(Math.atan2(B.v.x, B.v.z) - B.yaw) * .6;
  ty += BK.camAim ? (B.camOff || 0) : 0; /* (1277) the right stick's camera turn */
  B.camYaw = bkWrap(B.camYaw + bkWrap(ty - B.camYaw) * (1 - Math.exp(-(BK.camAim && B.camOffT > 0 ? BK.camRate * 2.5 : BK.camRate) * dt)));
  const fx = Math.sin(B.camYaw), fz = Math.cos(B.camYaw), d = BK.camD + as * BK.camK, h = BK.camH + as * .03;
  _bkA.set(B.pos.x - fx * d, B.pos.y + h, B.pos.z - fz * d); const fl = floorBelow(_bkA.x, _bkA.z, _bkA.y); if (_bkA.y < fl + .8) _bkA.y = fl + .8;
  if (B.camSnap) { B.cp.copy(_bkA); B.camSnap = false; } else B.cp.lerp(_bkA, 1 - Math.exp(-9 * dt));
  cam.position.copy(B.cp); if (shake > 0) cam.position.add(_bkB.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(shake * .35));
  cam.lookAt(B.pos.x + fx * 2.5, B.pos.y + 1.1, B.pos.z + fz * 2.5);
  cam.fov += BK.fovK * Math.min(1, as / BK.top) + (B.boostT > 0 ? 6 : 0); cam.updateProjectionMatrix(); }
// ---- the ENGINE: two detuned oscillators (saw + square an octave down) through a low-pass, the pitch climbing through gears with the speed; a filtered noise SKID
const BKE = { on: false };
function bkEngOn() { if (!AC) return; const E = BKE, t = AC.currentTime; E.on = true;
  E.o1 = AC.createOscillator(); E.o1.type = 'sawtooth'; E.o2 = AC.createOscillator(); E.o2.type = 'square'; E.g2 = AC.createGain(); E.g2.gain.value = .45;
  E.f = AC.createBiquadFilter(); E.f.type = 'lowpass'; E.f.Q.value = 4; E.g = AC.createGain(); E.g.gain.value = 0;
  E.o1.connect(E.f); E.o2.connect(E.g2); E.g2.connect(E.f); E.f.connect(E.g); E.g.connect(OUT());
  const nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  E.n = AC.createBufferSource(); E.n.buffer = nb; E.n.loop = true; E.nf = AC.createBiquadFilter(); E.nf.type = 'bandpass'; E.nf.frequency.value = 2100; E.nf.Q.value = .9;
  E.sg = AC.createGain(); E.sg.gain.value = 0; E.n.connect(E.nf); E.nf.connect(E.sg); E.sg.connect(OUT());
  E.o1.start(t); E.o2.start(t); E.n.start(t); }
function bkEngOff() { const E = BKE; E.on = false; if (!AC || !E.g) return; const t = AC.currentTime, nodes = [E.o1, E.o2, E.n, E.g2, E.f, E.g, E.nf, E.sg];
  E.g.gain.setTargetAtTime(0, t, .08); E.sg.gain.setTargetAtTime(0, t, .05); setTimeout(() => { for (const n of nodes) { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) {} } }, 400); }
function bkEngine(B) { const want = B.ride && !!BK.eng && !!AC && AC.state === 'running' && !selecting; if (want && !BKE.on) bkEngOn(); else if (!want && BKE.on) bkEngOff(); if (!BKE.on) return;
  const E = BKE, as = Math.abs(B.speed), gw = 8, gear = Math.min(4, Math.floor(as / gw)), f = 46 + gear * 10 + (as - gear * gw) * 8.5 + (B.boostT > 0 ? 25 : 0) + (B.air ? 18 * B.thr : 0), t = AC.currentTime;
  E.o1.frequency.setTargetAtTime(f, t, .06); E.o2.frequency.setTargetAtTime(f * .503, t, .06); E.f.frequency.setTargetAtTime(380 + f * 7, t, .08);
  E.g.gain.setTargetAtTime(BK.vol * (.55 + .45 * clamp(B.thr, 0, 1)), t, .1); E.sg.gain.setTargetAtTime(B.drift && !B.air ? BK.vol * 1.6 * clamp(B.slip * 2, .25, 1) : 0, t, .05); }
function bkSmoke(B, dt) { if (!B.drift || B.air || (B.smokeT -= dt) > 0) return; B.smokeT = .05; const fx = Math.sin(B.yaw), fz = Math.cos(B.yaw);
  try { puff(_bkA.set(B.pos.x - fx * .75, B.pos.y + .15, B.pos.z - fz * .75), _bkB.set(rand(-.8, .8) - B.v.x * .1, rand(.4, 1.2), rand(-.8, .8) - B.v.z * .1), .7, .25, 1.2, facE(0x8a86a0), facE(0x2c2a3a), false, .4, 2, .6); } catch (e) {} }

// ---- (pass 2) TRICKS, his: "WHEELIES: pull DOWN on the right stick and the front lifts if you're giving it gas. Off a jump, SWIPE DOWN = a BACKFLIP, UP = a
// FRONTFLIP, LEFT / RIGHT = BARREL ROLLS. You can CRASH: if you don't stick the landing, it crashes." Read from the right pad BEFORE the ride eats the sticks:
// a FLICK (the game's own right-pad flick, FLICK.at: down = input.slide / .slam, the rest = input.swing's direction; keys I K J L; the pad's right stick
// snapped past .8) and the HELD right stick (x right, y DOWN).
function bkTrickIn(B) { const R = pads.R, k = keys, g = typeof AIRNADE !== 'undefined' && typeof TPS !== 'undefined' && TPS.pad ? AIRNADE : null; let fl = null, hx = 0, hy = 0;
  if (input.slide || input.slam) fl = 'D'; else if (input.swing) { const d = input.swingDir; fl = Math.abs(d.x) > Math.abs(d.y) ? (d.x < 0 ? 'L' : 'R') : (d.y > 0 ? 'U' : 'D'); }
  const kk = { U: !!k.KeyI, D: !!k.KeyK, L: !!k.KeyJ, R: !!k.KeyL }; for (const d in kk) { if (kk[d] && !B.kPrev[d]) fl = d; B.kPrev[d] = kk[d]; }
  if (R.id !== null) { hx = R.x; hy = R.y; }
  if (g) { const m = Math.hypot(g.sx || 0, g.sy || 0); if (m > .3) { hx = g.sx; hy = g.sy; } if (m > .8 && B.padPrev < .5) fl = Math.abs(g.sx) > Math.abs(g.sy) ? (g.sx < 0 ? 'L' : 'R') : (g.sy > 0 ? 'D' : 'U'); B.padPrev = m; }
  if (kk.U || kk.D || kk.L || kk.R) { hx = (kk.R ? 1 : 0) - (kk.L ? 1 : 0); hy = (kk.D ? 1 : 0) - (kk.U ? 1 : 0); }
  return { fl, hx, hy }; }
function bkSparks(B, n, at, vk = 1) { try { for (let i = 0; i < n; i++) spark(at, _bkB.set(rand(-3, 3) - B.v.x * .15 * vk, rand(1, 5), rand(-3, 3) - B.v.z * .15 * vk), rand(.25, .5), rand(.1, .22), Math.floor(rand(0, 4)), facE([2.2, 1.3, .45]), { drag: 1.5 }); } catch (e) {} }
function bkRear(B) { return B.tailL.getWorldPosition(_bkF).lerp(B.tailR.getWorldPosition(_bkE), .5).setY(Math.max(B.pos.y + .1, _bkF.y - .7)); }
function bkTricks(B, T, c, dt) {
  if (B.crash) { bkCrashTick(B, dt); return; }
  if (!B.ride) { B.wh = damp(B.wh, 0, 8, dt); B.whv = 0; return; }
  if (B.air) {   // AIR: a flick = an impulse of spin on that axis; the right stick HELD that way keeps it spinning, let go and it slows
    if (T.fl) { const s = BK.spin; if (T.fl === 'D') B.fwx -= s; else if (T.fl === 'U') B.fwx += s; else if (T.fl === 'L') B.rwz += s; else B.rwz -= s; try { sfxSet('whoosh', .55, 1.05, 1.3); } catch (e) {} }
    const hold = Math.hypot(T.hx, T.hy) > .45, vert = Math.abs(T.hy) > Math.abs(T.hx);
    if (hold && vert) { const sg = T.hy > 0 ? -1 : 1; if (B.fwx * sg > 0 || Math.abs(B.fwx) < .5) B.fwx += sg * BK.spinHold * dt; }
    if (hold && !vert) { const sg = T.hx < 0 ? 1 : -1; if (B.rwz * sg > 0 || Math.abs(B.rwz) < .5) B.rwz += sg * BK.spinHold * dt; }
    const kf = Math.exp(-BK.spinDamp * dt); if (!(hold && vert)) B.fwx *= kf; if (!(hold && !vert)) B.rwz *= kf;
    // LANDING ASSIST: in the last ~.4 s before touchdown, hands off the stick and within ~70 deg of upright, the spin eases onto upright (sticking it is learnable)
    if (BK.assist > 0 && !hold && B.vy < 0) { const h = Math.max(0, B.pos.y - Math.max(B.gF, B.gR)), tg = (B.vy + Math.sqrt(B.vy * B.vy + 2 * BK.grav * h)) / BK.grav;
      if (tg < .4) for (const ax of ['fx', 'rl']) { const tgt = Math.round(B[ax] / (2 * Math.PI)) * 2 * Math.PI, err = tgt - B[ax], wk = ax === 'fx' ? 'fwx' : 'rwz';
        if (Math.abs(err) < 1.2) B[wk] = damp(B[wk], err / Math.max(tg, .1), 7 * BK.assist, dt); } }
    B.fx += B.fwx * dt; B.rl += B.rwz * dt; B.trk.fx += B.fwx * dt; B.trk.rl += B.rwz * dt; B.wh = damp(B.wh, 0, 3, dt); B.whv = 0; return; }
  // GROUND: what a clean landing left over settles; the WHEELIE: the right stick held DOWN with gas -> the front lifts toward the balance angle (deeper = higher),
  // a spring with a wobble; boost while up kicks it over; past whMax it LOOPS OUT; let go and the front drops with a thunk
  B.fx = damp(B.fx, 0, 12, dt); B.rl = damp(B.rl, 0, 12, dt); B.fwx = B.rwz = 0; B.trk.fx = B.trk.rl = 0;
  const want = BK.whOn && T.hy > .45 && T.hy > Math.abs(T.hx) && c.thr > .3 && B.speed > 1.5;
  bkRocketCharge(B, want, BK.whOn && T.hy > .45 && T.hy > Math.abs(T.hx), dt);
  if (want) { const deep = clamp((T.hy - .45) / .5, 0, 1), tgt = BK.whBal * (.75 + .5 * deep) + Math.sin(performance.now() * .006) * .05 + (B.boostT > 0 ? .25 : 0);
    B.whv += ((tgt - B.wh) * 22 * BK.whK - B.whv * 4.5) * dt + rand(-.8, .8) * dt; }
  else B.whv += (-B.wh * 40 - B.whv * 3 - 6) * dt;
  B.wh += B.whv * dt;
  if (B.wh <= 0) { if (B.whv < -1.8) { B.sq = Math.max(B.sq, .45); shake = Math.max(shake, .06); try { sfxThud(); } catch (e) {} } B.wh = 0; B.whv = Math.max(0, B.whv); }
  if (B.wh > BK.whMax * .8 && (B.sparkT -= dt) <= 0) { B.sparkT = .03; bkSparks(B, 3, bkRear(B)); }   // the rear fender scrapes
  if (B.wh > BK.whMax) { if (BK.crashOn) bkWipe(B, 'LOOPED OUT'); else { B.wh = BK.whMax; B.whv = Math.min(0, B.whv); } } }
// TOUCHDOWN: the bike's up vs the ground's (only the trick part: a plain jump always lands). Inside BK.land degrees = CLEAN: each whole flip / roll is a
// trick -- a banner, sparks, a speed reward; beyond it = a WIPEOUT. Returns false when the landing became a crash (no plain landing fx then).
function bkTouch(B, imp) {
  if (B.crash) { if (imp > 3) { B.air = true; B.vy = imp * .35; B.fwx *= .6; B.rwz *= .6; B.speed *= .7; bkSparks(B, 8, B.pos.clone().setY(B.pos.y + .2)); try { sfxImpact('metal', imp > 8); } catch (e) {} shake = Math.max(shake, .15); } return false; }
  const n = Math.round(B.trk.fx / (2 * Math.PI)), r = Math.round(B.trk.rl / (2 * Math.PI)), da = bkWrap(B.fx), db = bkWrap(B.rl), ang = Math.acos(clamp(Math.cos(da) * Math.cos(db), -1, 1));
  B.trk.fx = B.trk.rl = 0; B.fwx = B.rwz = 0; B.lastLand = { deg: +(ang * 57.3).toFixed(1), flips: n, rolls: r };
  if (B.ride && BK.crashOn && ang > BK.land * Math.PI / 180) { bkWipe(B, 'WIPEOUT'); return false; }
  B.fx = da; B.rl = db;
  const words = [], m = x => Math.abs(x) === 2 ? 'DOUBLE ' : Math.abs(x) > 2 ? Math.abs(x) + 'X ' : '';
  if (n) words.push(m(n) + (n < 0 ? 'BACKFLIP' : 'FRONTFLIP')); if (r) words.push(m(r) + 'BARREL ROLL');
  if (words.length && B.ride) { const k = Math.abs(n) + Math.abs(r); B.tricks += k; B.speed += BK.trickBoost * k; B.boostT = Math.max(B.boostT, .6); B.sq = Math.max(B.sq, .7);
    bkSparks(B, 18, B.pos.clone().setY(B.pos.y + .15), .3); try { sfxSet('whoosh', .7, .8, .9); sfxImpact('metal', false); } catch (e) {}
    try { hiveToast(words.join(' + ') + '!', 'CLEAN  +' + (BK.trickBoost * k).toFixed(0) + ' SPEED'); } catch (e) {} }
  return true; }
// the WIPEOUT: she is thrown (the knock-down flight, P.kd -- her own get-up follows), the bike cartwheels on with sparks + debris; it rights itself after ~1.5 s
function bkWipe(B, why) { const P = player, rode = B.ride; B.crash = { t: 0 }; if (rode) B.wipeFix = 1; /* (Colin: after a wall crash "her torso turned, looking backwards") she lands facing ~170 deg off the camera's look -- turned round once she's up (bkWipeFix) */ B.wipes++; B.drift = false; B.boostT = 0; B.wh = B.whv = 0;
  if (rode) { bikeOff(false); P.pos.set(B.pos.x, B.pos.y + .9, B.pos.z); P.vel.set(B.v.x * .6, 6.5, B.v.z * .6); P.grounded = false; P.kd = { ph: 'fly', t: 0, back: Math.random() < .5 }; }
  B.fwx = B.fwx * .5 + rand(-6, 6); B.rwz = B.rwz * .5 + (Math.random() < .5 ? -1 : 1) * rand(5, 9); B.air = true; B.vy = Math.max(B.vy, 4.5);
  shake = Math.max(shake, .5); const at = B.pos.clone().setY(B.pos.y + .4); bkSparks(B, 26, at);
  for (let i = 0; i < 8; i++) try { spawnDebris(at.x + rand(-.4, .4), at.y + rand(0, .5), at.z + rand(-.4, .4), B.v.x * rand(.2, .6) + rand(-3, 3), rand(3, 7), B.v.z * rand(.2, .6) + rand(-3, 3), i % 2 ? 0x2d3142 : 0x3b1d4a, rand(.12, .25), rand(2, 3.5), 9); } catch (e) {}
  try { sfxImpact('metal', true); sfxThud(); sfxSet('imp_knock', .7, .7, .85); } catch (e) {}
  if (rode) try { hiveToast(why, ''); } catch (e) {} }
/* after a wipe's knockdown: the body eases round to face where the camera looks (her upper body's aim turn had her looking back over her shoulder, measured
   171 deg off; the camera never jumps) */
function bkWipeFix(P, dt) { const B = BIKE; if (!B.wipeFix || P.kd || B.ride) return; const d = bkWrap(camYaw - P.yaw); if (Math.abs(d) < .03 || input.move.lengthSq() > .05) { B.wipeFix = 0; return; }
  P.yaw = bkWrap(P.yaw + d * (1 - Math.exp(-10 * dt))); }
function bkCrashTick(B, dt) { const C = B.crash; C.t += dt;
  if (!B.air) { B.speed = bkToward(B.speed, 0, 9 * dt); const k = Math.exp(-3 * dt); B.fwx *= k; B.rwz *= k; if (Math.abs(B.speed) > 3 && (B.sparkT -= dt) <= 0) { B.sparkT = .05; bkSparks(B, 2, B.pos.clone().setY(B.pos.y + .2)); } }
  if (C.t < 1.1) { B.fx += B.fwx * dt; B.rl += B.rwz * dt; return; }
  const tf = Math.round(B.fx / (2 * Math.PI)) * 2 * Math.PI, tr = Math.round(B.rl / (2 * Math.PI)) * 2 * Math.PI; B.fwx = B.rwz = 0;   // it rights itself
  B.fx = damp(B.fx, tf, 7, dt); B.rl = damp(B.rl, tr, 7, dt);
  if (C.t > 1.6 && !B.air) { B.fx = B.rl = 0; B.crash = null; B.speed = 0; B.v.set(0, 0, 0); } }

// ---- (1277, his happy accident: holding DOWN for a wheelie fired her on-foot rocket charge) THE ROCKET WHEELIE: the wheelie held = it CHARGES (the rising
// rocket's own cues: pulse rings + sparks at the tail, the rising whine, the full-charge click), the BOOSTER folds out of the tail on its hinge; let go =
// the rocket FIRES out the back (a shock ring, flame sparks + a smoke trail from the nozzle for .7 s) and the bike jumps FORWARD + UP by the charge; it lands
// as any jump (squash, dust); the booster folds back in. Under 15 % charge nothing fires. Perf BIKE: ROCKET WHEELIE ON / OFF, ROCKET POWER, CHARGE s.
function bkRocketCharge(B, want, held, dt) { if (!BK.rkOn) { B.rkC = 0; return; }
  if (held && !want) return; /* the stick still down but the wheelie dropped (speed / gas dipped): the charge waits -- only LETTING GO fires */
  if (want) { B.rkC = Math.min(1, (B.rkC || 0) + dt / BK.rkFull); const k = B.rkC, at = B.rkTip.getWorldPosition(_bkE);
    if ((B.rkRing = (B.rkRing || 0) - dt) <= 0) { B.rkRing = .18 - .09 * k; try { ringFx(at.clone(), { kind: 'pulse', r: .7 - .45 * k, normal: _bkD.set(-Math.sin(B.yaw), 0, -Math.cos(B.yaw)), tint: [1.2 + k, .6 + 1.2 * k, 2.4] }); } catch (e) {} }
    if (Math.random() < .4 + k) try { spark(at.clone(), _bkD.set(-Math.sin(B.yaw) * rand(1, 3), rand(.5, 2), -Math.cos(B.yaw) * rand(1, 3)), rand(.2, .35), rand(.06, .12) + .05 * k, 8 + Math.floor(rand(0, 4)), [1.6, .8 + k, 2.4], { drag: 2 }); } catch (e) {}
    if ((B.rkSnd = (B.rkSnd || 0) - dt) <= 0) { B.rkSnd = .14; try { sfxSet('powerup', .1 + .18 * k, .6 + .9 * k, .65 + .9 * k); } catch (e) {} }
    if (k >= 1 && !B.rkFull) { B.rkFull = 1; try { sfxFullCharge(() => sfxSet('ui', .6, 1.6, 1.7)); } catch (e) {} haptic(20); }
    return; }
  if ((B.rkC || 0) > .15 && B.ride && !B.crash) bkRocket(B, B.rkC); B.rkC = 0; B.rkFull = 0; }
function bkRocket(B, k) { const p = BK.rkPow * k; B.speed = Math.max(B.speed, 0) + BK.rkV * p; B.air = true; B.airT = 0; B.vy = Math.max(B.vy, BK.rkUp * p); B.boostT = Math.max(B.boostT, .6); B.wh = Math.max(B.wh, .2); B.rkFireT = .7; B.rkFires = (B.rkFires || 0) + 1;
  const at = B.rkTip.getWorldPosition(_bkE).clone(); try { ringFx(at, { kind: 'shock', r: 1 + 1.6 * k, normal: _bkD.set(-Math.sin(B.yaw), 0, -Math.cos(B.yaw)), tint: [2.4, 1.4, .6] }); } catch (e) {}
  shake = Math.max(shake, .15 + .3 * k); haptic(30); try { sfxSet('whoosh', .8, .6, .7); sfxSet('boom', .45 + .3 * k, .9, 1); } catch (e) {} }
function bkRocketFx(B, dt) { const u = B.rkU = damp(B.rkU || 0, (B.rkC || 0) > 0 || (B.rkFireT || 0) > 0 ? 1 : 0, (B.rkC || 0) > 0 ? 9 : 4, dt);
  B.rkH.rotation.x = -1.75 * (1 - u); B.rkH.scale.setScalar(.6 + .4 * u); B.rkN.visible = u > .5;
  if ((B.rkFireT || 0) <= 0) return; B.rkFireT -= dt; const at = B.rkTip.getWorldPosition(_bkE), bx = -Math.sin(B.yaw), bz = -Math.cos(B.yaw);
  for (let q = 0; q < 3; q++) try { spark(at.clone(), _bkD.set(bx * rand(6, 10) + rand(-.6, .6), rand(-.5, .8), bz * rand(6, 10) + rand(-.6, .6)), rand(.15, .3), rand(.14, .24), 8 + Math.floor(rand(0, 4)), [2.4, 1.3, .5], { drag: 2 }); } catch (e) {}
  try { puff(at.clone(), new THREE.Vector3(bx * rand(1.5, 3), rand(.3, 1), bz * rand(1.5, 3)), rand(.6, 1), .25, 1.1, facH(0xfff0e0), facH(0x6a625a), false, .7, 1.6, .6); } catch (e) {} }

// ---- (1277) CAMERA AIM riding (BIKE CONTROLS: CAMERA AIM / OLD): the left stick drives; the RIGHT stick dragged sideways turns the camera round the bike
// (back to the heading ~1.2 s after it lets go); pushed UP = she SHOOTS where the camera aims, one-armed (the pistol comes out on the mount, the left hand
// stays on the bars), through the aim rule's assist: the best target within BK.aimCone of the camera's ray (flyers included: it aims up at them), else
// the ray's own point; pushed DOWN = the wheelie (the rocket wheelie above). A CROSSHAIR sits mid-screen while she rides with it. In the air the right
// stick still does the flips / rolls. OLD = the drive-by button scheme (moved clear of the gun buttons).
const bkXH = document.createElement('div'); bkXH.id = 'bikexh'; bkXH.innerHTML = '<i></i><b></b>';
Object.assign(bkXH.style, { position: 'fixed', left: '50%', top: '50%', width: '26px', height: '26px', marginLeft: '-13px', marginTop: '-13px', display: 'none', pointerEvents: 'none', zIndex: 5 });
{ const st = document.createElement('style'); st.textContent = '#bikexh i { position: absolute; inset: 0; border: 2px solid rgba(255,255,255,.75); border-radius: 50%; box-shadow: 0 0 0 1px rgba(0,0,0,.35); } #bikexh b { position: absolute; left: 11px; top: 11px; width: 4px; height: 4px; border-radius: 50%; background: #ff2fb0; } #bikexh.on i { border-color: #ff2fb0; }'; document.head.appendChild(st); }
document.body.appendChild(bkXH);
function bkCamAimIn(B, dt) { const R = pads.R, on = R.id !== null, gp = !on && typeof GP !== 'undefined' && GP.conn && performance.now() - (GP.rxT || 0) < 300, rx = on ? R.x : gp ? GP.rx || 0 : 0, ry = on ? R.y : 0;   /* (Colin, Dec 16) on a GAMEPAD the right stick turns the camera / crosshair too (RT fires; no wheelie on the pad's stick for now) */
  if (Math.abs(rx) > .25 && Math.abs(rx) > Math.abs(ry) * .8) { B.camOff = bkWrap((B.camOff || 0) + rx * BK.camTurn * dt * camTurnDir());   /* (Colin, 1295: 'the camera spins the opposite way') the on-foot sign (10 camTurnDir) */ B.camOffT = 1.2; }
  else if ((B.camOffT = (B.camOffT || 0) - dt) <= 0) B.camOff = damp(B.camOff || 0, 0, 1.4, dt);
  const up = ry < -.45 && -ry > Math.abs(rx) * .8, down = ry > .45 && ry > Math.abs(rx) * .8;
  return { fire: up || !!input.firing || !!keys.KeyF, wh: down ? ry : 0 }; }
const bkRay = new THREE.Raycaster(), bkNdc = new THREE.Vector2();
function bkCamShoot(B, dt, fire) { if (!fire) return; camera.updateMatrixWorld(); bkRay.setFromCamera(bkNdc.set(0, BK.xhH || 0), camera); const o = bkRay.ray.origin.clone(), dir = bkRay.ray.direction.clone(), cos = Math.cos(BK.aimCone * Math.PI / 180);
  let best = null, bs = -1; try { for (const C of aimCands()) { if (aimGone(C)) continue; const pt = C.pt(), d = _bkD.subVectors(pt, o), L = d.length(); if (L < 2 || L > BK.dbRange + 10) continue; const c = d.dot(dir) / L; if (c < cos || c <= bs) continue;
      if (!losClearR(o, pt, C.r)) continue; bs = c; best = pt.clone(); } } catch (e) {}
  if (!best) { let a0 = 1, hit = 0; const p = _bkD; for (let t = 1; t < 80; t += t < 30 ? .5 : 1.5) { p.copy(o).addScaledVector(dir, t); if (solidAt(p) || p.y <= floorBelow(p.x, p.z, p.y + .5) + .05) { hit = t; break; } a0 = t; }
    if (hit) { let lo = a0, hi = hit; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; p.copy(o).addScaledVector(dir, m); if (solidAt(p) || p.y <= floorBelow(p.x, p.z, p.y + .5) + .05) hi = m; else lo = m; } hit = hi; }
    best = o.clone().addScaledVector(dir, hit || 40); }   /* (Dec 8, the jet's fix too) no target: the surface the reticle's line meets, not a fixed 40 m -- a wall at 8 m was missed by the muzzle's offset */
  B.camAimPt = best; B.camAimT = .6;
  if ((B.dbT -= dt) > 0) return; B.dbT = PISTOL.cd; const from = bkMuzzleW(new THREE.Vector3()), d = B.camAimPt.clone().sub(from).normalize();
  d.add(_bkB.set(rand(-.01, .01), rand(-.007, .007), rand(-.01, .01))).normalize(); fireBullet(from, d, GUNS.pistol); B.shots++; }
function bkXhTick() { const B = BIKE, show = B.ride && !!BK.camAim && !selecting && !B.crash; const d = show ? 'block' : 'none'; if (bkXH.style.display !== d) bkXH.style.display = d; if (show) { bkXH.classList.toggle('on', (B.camAimT || 0) > 0); const t = (50 - 50 * (BK.xhH || 0)).toFixed(1) + '%'; if (bkXH.style.top !== t) bkXH.style.top = t; } }   /* (1281) the reticle sits BK.xhH up the screen: out in front of her, the shot ray goes through it */
function bkGunOut(B) { if (B.wpn0 === null) B.wpn0 = wpn; HOL.on = false; const i = WEAPONS.indexOf('pistol'); try { if (i >= 0 && wpn !== i) swapTo(i); } catch (e) {} }

// ---- (pass 3) DRIVE-BY, his: "a little button you press that makes her go into drive-by mode so she can literally shoot her pistol while she's riding".
// A glass button (riding only; B key; pad d-pad UP) toggles it. ON: the PISTOL comes out (swapTo, its own draw from the thigh), the left hand stays on the
// grip, steering + throttle stay on the left stick. The right pad is the GUN: pushed (any way past .35) = fire, the push direction (camera-relative) biases
// which target; RT / the mouse / F fire too. A tap is still the boost; the thumb held STILL is still get-off. Wheelie + air tricks are off while it is on.
// AIM: the best target from the unified aim registry (aimCands: enemies first, then objectives / barrels / props) inside a forward BK.dbCone cone, in
// range, in sight (losClearR). Each shot goes through fireBullet (the pistol's own bullets, flash, smoke, sound, hits, net).
function bkDriveSet(on) { const B = BIKE; on = !!on && B.ride && !!BK.dbOn && !B.crash; if (on === B.db) return; B.db = on;
  if (on) { if (B.wpn0 === null) B.wpn0 = wpn; HOL.on = false; const i = WEAPONS.indexOf('pistol'); try { if (wpn !== i) swapTo(i); } catch (e) {} sfxSet('clang', .25, 1.3, 1.4); }
  else { HOL.on = true; B.dbTgt = null; } }
function bkDbKeys(B) { let up = false; try { const g = navigator.getGamepads && navigator.getGamepads(); for (const p of g || []) if (p && p.buttons[12] && p.buttons[12].pressed) up = true; } catch (e) {}
  if (up && !B.gpUp) bkDriveSet(!B.db); B.gpUp = up; }
function bkPick(B, push) { const from = _bkA.set(B.pos.x, B.pos.y + 1.4, B.pos.z), half = BK.dbCone * Math.PI / 360; let best = null, bs = 1e9;
  for (const C of aimCands()) { if (aimGone(C)) continue; const pt = C.pt(), dx = pt.x - from.x, dz = pt.z - from.z, d = Math.hypot(dx, dz); if (d < 1.2 || d > BK.dbRange) continue;
    const a = Math.atan2(dx, dz), off = Math.abs(bkWrap(a - B.yaw)); if (off > half) continue;
    let sc = d * .6 + off * 6 + (C.tier - 1) * 30; if (push !== null) sc += Math.abs(bkWrap(a - push)) * 14;
    if (sc >= bs || !losClearR(from, pt, C.r)) continue; bs = sc; best = pt; }
  return best; }
function bkDriveBy(B, dt, fire, push) { if ((B.dbPick -= dt) <= 0 || push !== null) { B.dbPick = .1; B.dbTgt = bkPick(B, push); }
  if ((B.dbT -= dt) > 0 || !fire) return; B.dbT = PISTOL.cd;
  const from = muzzleFlash.getWorldPosition(new THREE.Vector3()), dir = B.dbTgt ? B.dbTgt.clone().sub(from) : new THREE.Vector3(Math.sin(B.yaw), 0, Math.cos(B.yaw));
  dir.normalize().add(_bkB.set(rand(-.012, .012), rand(-.008, .008), rand(-.012, .012))).normalize(); fireBullet(from, dir, GUNS.pistol); B.shots++; }
const bkDB = document.createElement('div'); bkDB.id = 'bikedb'; bkDB.setAttribute('aria-label', 'drive-by');
bkDB.innerHTML = '<svg viewBox="0 0 24 24"><path d="M2 7h16l1.5-1.5H22V11h-4.2l-1.3 2H13l-1.4 6H7l1.5-6H5.5L2 10z"/></svg>';
Object.assign(bkDB.style, { position: 'fixed', right: 'calc(env(safe-area-inset-right) + 104px)', bottom: 'calc(env(safe-area-inset-bottom) + 34% + 10px)', /* (1277, his: "the guns are overlapping with something") left of the weapon column, not on it */ zIndex: 6, width: '48px', height: '40px', borderRadius: '20px',
  display: 'none', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,14,10,.22)', border: '1px solid rgba(255,255,255,.22)', touchAction: 'none', opacity: 'var(--hudop, .85)', boxShadow: '0 2px 0 rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.12)' });
{ const st = document.createElement('style'); st.textContent = '#bikedb svg { width: 26px; height: 22px; fill: rgba(255,255,255,.6); } #bikedb.on { background: rgba(255,47,176,.3) !important; border-color: rgba(255,47,176,.85) !important; } #bikedb.on svg { fill: #fde; } body.selecting #bikedb { display: none !important; }'; document.head.appendChild(st); }
document.body.appendChild(bkDB);
bkDB.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bkDriveSet(!BIKE.db); });
for (const ev of ['touchstart', 'touchmove', 'touchend']) bkDB.addEventListener(ev, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => { if (e.code === 'KeyB' && !e.repeat && BIKE.ride) bkDriveSet(!BIKE.db); });
function bkDbBtn() { const B = BIKE, show = (B.on || B.city) && B.ride && !!BK.dbOn && !BK.camAim && !selecting, d = show ? 'flex' : 'none'; if (bkDB.style.display !== d) bkDB.style.display = d; if (bkDB._on !== B.db) { bkDB._on = B.db; bkDB.classList.toggle('on', B.db); } }

function bkTrackReset() { const B = BIKE; if (!B.root) return; if (B.ride) bikeOff(false); bkStart(true);
  for (const Cr of B.crateList) if (!Cr.cells.some(([i, j, k]) => cells.has(key(i, j, k)))) bkCrateAdd(Cr); cellsDirty(); bkGolems(); }

// ---- CITY BIKES (Colin, Dec 6: "we should put the motorcycle in the city too"). In the main game (no ?sb=) the same bike -- mount / ride / boost / drift /
// wheelies / flips / drive-by / dismount, the city's cells + static boxes + streets as its world (no arena, no track) -- with a few PARKED TWINS round the
// spawn: plain copies of the model on a kickstand lean, placed on the first clear, flat ground found in rings round the spawn (bkCitySpots: no block / box
// in the bike's footprint at three heights, on the ground, >= BKCITY.gap m apart). ONE physics bike: walking up to a twin swaps the two (the live bike
// takes the twin's spot, the twin takes where the live one was parked), so every parked bike rides the same. Built once play has begun (after the play
// loader), its programs compiled then (pickWarm). ONLINE: while riding, her state carries the bike's pose relative to her (bkNetOut, 11 'bk'); every other
// phone draws a bike under her puppet (bkPuppets). Perf BIKE: CITY BIKES ON / OFF (santa.citybike) + BIKE: BRING IT TO ME. JAX.bike.city().
const BKCITY = { n: 3, gap: 9, rings: [7, 10, 13, 16, 20, 25, 31, 38], lean: .14 };
function bkCityReady() { return !selecting && typeof PLOAD !== 'undefined' && PLOAD.ms > 0 && !PLOAD.on && !(typeof WARMUP !== 'undefined' && WARMUP.hold); }
function bkRoom(x, z, yaw) { const y = floorBelow(x, z, 3); if (y > .35 || y < -.5) return null; const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
  for (const [a, r] of [[0, 0], [1.15, 0], [-1.15, 0], [0, .5], [0, -.5], [.7, .45], [-.7, -.45]]) for (const h of [.35, .9, 1.45]) if (solidAt(_bkA.set(x + fx * a + rx * r, y + h, z + fz * a + rz * r))) return null;
  return y; }
function bkCitySpots() { const S = SLICE.spawn, out = [];
  for (const r of BKCITY.rings) { for (let i = 0; i < 18 && out.length < BKCITY.n; i++) { const a = i / 18 * 6.283 + r * .37, x = S[0] + Math.sin(a) * r, z = S[2] + Math.cos(a) * r, yaw = a + Math.PI / 2;
      if (out.some(o => Math.hypot(o.x - x, o.z - z) < BKCITY.gap)) continue; const y = bkRoom(x, z, yaw); if (y === null) continue; out.push({ x, y, z, yaw }); }
    if (out.length >= BKCITY.n) break; }
  return out; }
function bkTwinPose(d) { d.root.position.set(d.x, d.y, d.z); d.root.rotation.set(0, d.yaw, BKCITY.lean); }
function bkCityBuild() { const B = BIKE; B.built = true; B.builtAt = performance.now();
  let spots = bkCitySpots(); const P = player; if (!spots.length) spots = [{ x: P.pos.x + Math.sin(P.yaw) * 3, y: P.pos.y, z: P.pos.z + Math.cos(P.yaw) * 3, yaw: P.yaw + Math.PI / 2 }];
  B.root = bikeModel(); scene.add(B.root); scene.add(BKT.mesh); bkNewLoad(); const s0 = spots[0]; B.pos.set(s0.x, s0.y, s0.z); B.yaw = B.camYaw = s0.yaw; B.v.set(0, 0, 0); B.speed = 0; B.air = false; B.camSnap = true;
  B.decoys = spots.slice(1).map(sp => { const H = {}, root = bikeModel(H); H.beam.visible = H.pool.visible = false; root.userData.twin = 1; scene.add(root); if (BK.newModel && BKNM.parts) bkSkin(H, true); const d = { root, H, ...sp }; bkTwinPose(d); return d; });
  bkVisual(B, { thr: 0, steer: 0, brake: 1, mag: 0 }, 1 / 30); try { if (typeof pickWarm === 'function') { pickWarm(B.root); pickWarm(BKT.mesh); } } catch (e) {}
  B.citySpots = spots.map(s => [+s.x.toFixed(1), +s.z.toFixed(1)]); console.log('[bike] city bikes at', JSON.stringify(B.citySpots)); }
function bkTwinSwap(P) { const B = BIKE; if (B.ride || B.crash || Math.abs(B.speed) > 1 || !B.decoys.length) return; const dB = Math.hypot(B.pos.x - P.pos.x, B.pos.z - P.pos.z);
  let best = null, bd = 2.4; for (const d of B.decoys) { const dd = Math.hypot(d.x - P.pos.x, d.z - P.pos.z); if (dd < bd && dd < dB) { bd = dd; best = d; } } if (!best) return;
  const ox = B.pos.x, oy = B.pos.y, oz = B.pos.z, oyaw = B.yaw; B.pos.set(best.x, best.y, best.z); B.yaw = best.yaw; B.v.set(0, 0, 0); B.speed = 0; B.air = false; B.vy = 0;
  best.x = ox; best.y = floorBelow(ox, oz, oy + .5); best.z = oz; best.yaw = oyaw; bkTwinPose(best); bkVisual(B, { thr: 0, steer: 0, brake: 1, mag: 0 }, 1 / 30); }
// ONLINE: her bike, relative to her (so it rides her interpolated puppet exactly), its turn (the root's quaternion) and the bars
function bkNetOut() { const B = BIKE, P = player, r = B.root, q = r.quaternion, f = v => Math.round(v * 1000) / 1000; return [f(r.position.x - P.pos.x), f(r.position.y - P.pos.y), f(r.position.z - P.pos.z), f(q.x), f(q.y), f(q.z), f(q.w), f(B.steerVis || 0)]; }
const BKPUP = new Map();
function bkPuppets() { if (typeof NET === 'undefined') return; const seen = new Set();
  if (NET.on) for (const id in NET.peers) { const P = NET.peers[id], k = P.bk; if (!k || !P.model || !P.model.visible) continue; seen.add(id);
    let E = BKPUP.get(id); if (!E) { const H = {}, root = bikeModel(H); H.pool.visible = false; scene.add(root); if (BK.newModel && BKNM.parts) bkSkin(H, true); E = { root, H }; BKPUP.set(id, E); }
    E.root.visible = true; E.root.position.set(P.model.position.x + k[0], P.model.position.y + k[1], P.model.position.z + k[2]); E.root.quaternion.set(k[3], k[4], k[5], k[6]); E.H.steer.rotation.y = k[7]; E.H.beam.visible = !!BK.beam; }
  for (const [id, E] of BKPUP) if (!seen.has(id)) { if (!NET.peers[id]) { scene.remove(E.root); BKPUP.delete(id); } else E.root.visible = false; } }

// ---- (Colin) GETTING ON / OFF (05l_mount, shared with the jet): the camera eases at every get-on / get-off (camEaseStart / camEaseApply 'bike'); getting on
// is a FLIP-JUMP into the seat (flipMountStart at the mount, flipMountTick owns her in bikePost until she lands, then the seat pose). Perf BIKE: MOUNT FLIP +
// CAM EASE, CAM EASE s, FLIP s, FLIP HEIGHT (RIDE_EASE).
function bkSeatRoot(out) { const B = BIKE; B.body.updateMatrixWorld(true); B.seat.getWorldPosition(out); return out.setY(out.y + .1 - (B.hipH || .95)); }   /* her root (feet) so her hips land on the seat */
function bkHipH(P) { const B = BIKE, bn = bkBones(); if (bn && P.grounded && model) { root.updateMatrixWorld(true); B.hipH = clamp(bn.hips.getWorldPosition(_bkA).y - root.position.y, .5, 1.3); } }   /* her standing hip height (only on her feet: mid-air the fall clip tucks it) */
// (Colin, Dec 10: "they need to jump up in the air, do a flip, land on the bike ... smoother") FLIP ARC: over the last RIDE_EASE.poseIn of the leap her
// SEATED pose (hands on the grips, feet on the pegs: bkPose's IK) is blended in bone by bone from whatever the flip has (no pop on the landing frame);
// the touchdown: a suspension squash, a thud, a dust puff off both tyres.
function bkPoseBlend(P, w) { if (w <= 0 || !model) return; const bn = bkBones(); if (!bn) return; const list = Object.values(bn).filter(Boolean);
  const rp = root.position.clone(), rq = root.quaternion.clone(), mp = model.position.clone(), mr = model.rotation.clone(), q0 = list.map(b => b.quaternion.clone());
  bkPose(P); const q1 = list.map(b => b.quaternion.clone());
  root.position.copy(rp); root.quaternion.copy(rq); model.position.copy(mp); model.rotation.copy(mr); list.forEach((b, i) => b.quaternion.copy(q0[i]).slerp(q1[i], w)); root.updateMatrixWorld(true); }
function bkMountLand(B) { B.sq = Math.max(B.sq, .55); try { sfxThud(); sfxSet('land', .35, .9, 1); haptic(12); } catch (e) {}
  try { for (const wh of [B.wf, B.wr]) { const p = wh.getWorldPosition(new THREE.Vector3()); p.y = B.pos.y + .08; for (let q = 0; q < 6; q++) { const a = rand(0, 6.283), sp = rand(.8, 1.8); puff(p, new THREE.Vector3(Math.sin(a) * sp, rand(.2, .6), Math.cos(a) * sp), rand(.3, .5), .2, .7, facH(0xe8e0f0), facH(0x6a6078), false, .5, 2.4); } } } catch (e) {} }
function bkMount(P, flip = true) { const B = BIKE; const bn = bkBones(); if (bn && P.grounded) { root.updateMatrixWorld(true); B.hipH = clamp(bn.hips.getWorldPosition(_bkA).y - root.position.y, .5, 1.3); } /* measured standing, once */
  bikeOnRide(P); if (!B.ride) return; flipMountStart(P, bkSeatRoot(new THREE.Vector3()), flip); }
// (Colin, 1281: "I didn't say I wanted to do a flip") JUMP ON: she jumps and comes down on / over the seat = she is riding, no flip (a short settle onto
// the seat, 05l seatLandCheck); the HOLD near it is the flip-mount. Perf BIKE: JUMP-ON MOUNT.
function bkJumpOn(P) { const B = BIKE; if (B.ride || B.crash || !B.root || !B.root.visible || P.kd || GF.local || Math.abs(B.speed) > 4 || (B.offT || 0) > 0) return;
  B.body.updateMatrixWorld(true); if (seatLandCheck(P, B.seat.getWorldPosition(_bkG))) { bkMount(P, false); B.jumpOns = (B.jumpOns || 0) + 1; } }
// ---- the HOOKS (10_update): bikePre at the top of update(), bikePost in the frame loop right after it
function bikePre(P, dt) { const B = BIKE; if (selecting) return; if (!B.built) { if (B.on) bikeBuild(); else if (bkCityReady()) bkCityBuild(); } if (!B.root) return;
  if (B.ride && (P.kd || GF.local || (P.hp ?? 1) <= 0 || P.readyT > 0)) bikeOff(false);   // knocked off (a shove / a blast): she flies, the bike rolls on; dead / respawning: off
  if (B.ride && rideJumpTap()) { bkJumpOff(P); input.jump = false; }   /* (1299) DOUBLE-TAP JUMP = she jumps off (05l); the first tap was the boost */
  if (B.on) bikeArena(dt);
  let mx = 0, my = 0, boost = false, T;
  let fire = false, push = null;
  let camShot = false;
  if (B.ride && BK.camAim) { const A = bkCamAimIn(B, dt); T = bkTrickIn(B); if (!B.air) T = { fl: null, hx: 0, hy: A.wh }; camShot = A.fire; if (HOL.on) bkGunOut(B); B.db = false; }
  if (B.ride && !BK.camAim) { T = bkTrickIn(B); if (B.db) { T = { fl: null, hx: 0, hy: 0 };   /* drive-by: the right stick is the GUN (no wheelie / air tricks) */
      const R = pads.R, m = R.id !== null ? Math.hypot(R.x, R.y) : 0; fire = m > .35 || !!input.firing || !!keys.KeyF;
      if (m > .35) push = bkWrap(B.camYaw + Math.atan2(-R.x, -R.y)); }
    bkDbKeys(B); }
  if (B.ride) { mx = input.move.x; my = input.move.y; boost = !!input.jump; if (B.dbgMove) { mx = B.dbgMove[0]; my = B.dbgMove[1]; }
    input.move.set(0, 0); input.jump = input.roll = input.swing = input.slide = input.slam = input.aiming = input.firing = input.fist = input.downShot = input.tpsAim = input.rkHold = false; /* rkHold: her on-foot rising rocket (05g) no longer fires from a wheelie */ input.turn = 0; input.rollQ = 0; input.swingQ = 0; P.jumpBuf = 0; throwReq.set(0, 0, 0);
    camYaw = B.camYaw; }
  B.offT = Math.max(0, (B.offT || 0) - dt); if (!B.ride && P.grounded && (B.hipT = (B.hipT || 0) - dt) < 0 && Math.hypot(B.pos.x - P.pos.x, B.pos.z - P.pos.z) < 6) { B.hipT = .5; bkHipH(P); } bkJumpOn(P); bikeHold(P, dt); bkWipeFix(P, dt);
  bikePhys(dt, mx, my, boost, T);
  if (B.db) bkDriveBy(B, dt, fire, push);
  if (B.ride && BK.camAim) bkCamShoot(B, dt, camShot); B.camAimT = Math.max(0, (B.camAimT || 0) - dt);
  if (B.ride) { P.pos.set(B.pos.x, floorBelow(B.pos.x, B.pos.z, B.pos.y + .5), B.pos.z); P.vel.set(0, 0, 0); P.yaw = B.yaw; P.grounded = true; P.air = 0; P.jumps = 0; P.rollT = 0; P.slideT = 0; } }
function bikePost(cam, P, dt) { const B = BIKE; try { rideExitTick(dt, true); } catch (e) {} /* (1301) the shared EXIT (05l) */ if (!B.root || selecting) return; bkTrail(B, dt); bkSmoke(B, dt); bkEngine(B);
  if (B.ride) { const fl = flipMountTick(P, dt, bkSeatRoot(_bkB).setY(_bkB.y + .75), B.body.getWorldQuaternion(_bkQ3)); if (!fl) bkPose(P); else if (RIDE_EASE.arc) bkPoseBlend(P, clamp((flipMountU() - (1 - RIDE_EASE.poseIn)) / RIDE_EASE.poseIn, 0, 1));
    if (B.flipWas && !fl && RIDE_EASE.arc) bkMountLand(B); B.flipWas = fl; /* +.75: the flip lowers her model .75 by its end (05l) -- so her hips meet the seat exactly when bkPose takes over (no pop) */ if (!DBG.camHook) bkCam(cam, dt);
    _bkUp.set(0, 1, 0).applyQuaternion(B.root.quaternion); B.dot = _bkUp.x * Math.cos(B.yaw) - _bkUp.z * Math.sin(B.yaw); }   // up . LEFT: > 0 = the left side is down
  bkRocketFx(B, dt); bkXhTick(); camEaseApply(camera, dt, 'bike'); bkPrompt();
  if (B.dbgHip && B.ride && model) { const bn = bkBones(); if (bn) { root.updateMatrixWorld(true); const h = bn.hips.getWorldPosition(new THREE.Vector3()), st = B.seat.getWorldPosition(new THREE.Vector3()); B.dbgHip.push([flipMountActive() ? 1 : 0, +(h.x - st.x).toFixed(3), +(h.y - st.y).toFixed(3), +(h.z - st.z).toFixed(3)]); } } }   /* test: her hips vs the seat each frame (the mount's pop) */

// ---- the perf panel: BIKE (every switch + number, remembered in santa.bike)
function bkTog(label, k) { const b = document.createElement('button'), draw = () => { b.textContent = label + ': ' + (BK[k] ? 'ON' : 'OFF'); }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BK[k] = BK[k] ? 0 : 1; bkSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); }); perfRow('BIKE', b); }
function bkNum(label, k, lo, hi, step, unit = '') { const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
  row.innerHTML = `<span style="flex:1;font-size:10px">${label}</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>`;
  const val = row.querySelector('b'), dp = step < .1 ? 2 : step < 1 ? 1 : 0, draw = () => { val.textContent = (+BK[k]).toFixed(dp) + unit; }; draw();
  row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation();
    BK[k] = +clamp(Math.round((BK[k] + +b.dataset.d * step) / step) * step, lo, hi).toFixed(4); bkSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); }); perfRow('BIKE', row); return draw; }
if (BIKE.on || BIKE.city) setTimeout(() => { const draws = [];
  { const b = document.createElement('button'), l = () => b.textContent = 'CITY BIKES: ' + (BIKE.city ? 'ON (parked round the spawn; reload)' : 'OFF (reload)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BIKE.city = !BIKE.city; try { localStorage.setItem('santa.citybike', BIKE.city ? '1' : '0'); } catch (er) {} l(); }); perfRow('BIKE', b); }
  { const b = document.createElement('button'); b.textContent = 'BIKE: BRING IT TO ME'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const B = BIKE, P = player; if (!B.root || B.ride) return;
      B.pos.set(P.pos.x + Math.sin(P.yaw) * 2.2, P.pos.y, P.pos.z + Math.cos(P.yaw) * 2.2); B.yaw = P.yaw; B.v.set(0, 0, 0); B.speed = 0; B.air = false; sfxSet('ui', .4, 1.1, 1.2); }); perfRow('BIKE', b); }
  { const b = document.createElement('button'), d = () => b.textContent = 'BIKE MODEL: ' + (BK.newModel ? 'NEW (motorcycle_01)' : 'OLD (box bike)') + (BK.newModel && !BKNM.parts ? (BKNM.err ? ' -- load failed' : ' -- loading') : ''); d();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BK.newModel = BK.newModel ? 0 : 1; bkSave(); if (BK.newModel) bkNewLoad(); bkSkinAll(); d(); sfxSet('ui', .4, 1.1, 1.2); }); perfRow('BIKE', b); }
  bkTog('BIKE CONTROLS CAMERA AIM (off = OLD drive-by)', 'camAim'); bkTog('ROCKET WHEELIE', 'rkOn'); bkTog('HEADLIGHT BEAM', 'beam'); bkTog('TAIL STREAKS', 'streaks'); bkTog('DRIFT', 'driftOn'); bkTog('ENGINE SOUND', 'eng'); bkTog('WHEELIE', 'whOn'); bkTog('CRASHES', 'crashOn'); bkTog('DRIVE-BY BUTTON', 'dbOn');
  for (const [l, k, lo, hi, st, u] of [['BIKE RETICLE HEIGHT', 'xhH', 0, .7, .02, ''], ['BIKE STEER STIFFNESS', 'stiff', .6, 2, .05, 'x'], ['ROCKET POWER', 'rkPow', .2, 3, .1, 'x'], ['ROCKET CHARGE TIME', 'rkFull', .3, 3, .1, ' s'], ['CAMERA AIM TURN', 'camTurn', .5, 6, .1, ' rad/s'], ['CAMERA AIM ASSIST CONE', 'aimCone', 0, 30, 1, ' deg'], ['BIKE TURN', 'turn', .3, 2, .05, 'x'], ['TURN GRIP (sideways g)', 'latG', .6, 4, .1, ' g'], ['TURN INERTIA', 'turnLag', 1, 15, .5], ['LEAN INERTIA', 'bankLag', 1, 15, .5], ['TOP SPEED', 'top', 10, 45, 1, ' m/s'], ['ACCEL', 'acc', 4, 40, 1], ['BRAKE', 'brake', 6, 50, 2], ['STEER', 'steer', .8, 5, .1], ['STEER FALLOFF (fast)', 'steerFall', 0, .9, .05],
    ['LEAN', 'lean', 0, 2, .1], ['LEAN MAX', 'leanMax', .2, 1.1, .05, ' rad'], ['GRIP', 'grip', 2, 30, 1], ['DRIFT GRIP', 'driftGrip', .5, 8, .1], ['DRIFT FROM', 'driftMin', 4, 30, 1, ' m/s'], ['DRIFT TURN', 'driftTurn', 1, 3, .1],
    ['BOOST x TOP', 'boost', 1, 2.5, .05], ['BOOST KICK', 'boostKick', 0, 20, 1, ' m/s'], ['BOOST TIME', 'boostT', .3, 3, .1, ' s'], ['BOOST COOLDOWN', 'boostCd', 0, 10, .5, ' s'], ['WHEELIE', 'wheelie', 0, .7, .02, ' rad'],
    ['GRAVITY', 'grav', 8, 40, 1], ['RAMP KICK', 'kick', .5, 2.5, .05, 'x'], ['WALL BOUNCE', 'bounce', 0, 1, .05], ['RAM DAMAGE', 'ram', .2, 6, .1], ['CAM DIST', 'camD', 3, 14, .2, ' m'], ['CAM HEIGHT', 'camH', 1, 8, .1, ' m'],
    ['CAM PULL / SPEED', 'camK', 0, .3, .01], ['CAM TURN RATE', 'camRate', 1, 12, .5], ['SPEED FOV', 'fovK', 0, 25, 1, ' deg'], ['ENGINE VOL', 'vol', 0, .5, .01], ['GET ON HOLD', 'holdT', .15, 1.2, .05, ' s'],
    ['WHEELIE BALANCE ANGLE', 'whBal', .2, 1, .05, ' rad'], ['WHEELIE STRENGTH', 'whK', .3, 3, .1], ['WHEELIE LOOP-OUT AT', 'whMax', .7, 1.6, .05, ' rad'], ['TRICK SPIN (per flick)', 'spin', 2, 14, .5, ' rad/s'],
    ['TRICK SPIN (held)', 'spinHold', 0, 15, .5, ' rad/s2'], ['TRICK SPIN DAMP', 'spinDamp', 0, 5, .1], ['LANDING TOLERANCE', 'land', 10, 60, 1, ' deg'], ['TRICK BOOST', 'trickBoost', 0, 12, .5, ' m/s'], ['LANDING ASSIST', 'assist', 0, 2, .1], ['DRIVE-BY AIM CONE', 'dbCone', 40, 240, 10, ' deg'], ['DRIVE-BY RANGE', 'dbRange', 10, 70, 5, ' m'], ['LOOP GRIP', 'loopGrip', .3, 3, .05, 'x'], ['SLOPE GRAVITY (banks, pipes)', 'slopeG', 0, 2, .1, 'x'], ['PIPE LIP KICK', 'lipK', .5, 3, .1, 'x']]) draws.push(bkNum(l, k, lo, hi, st, u));
  { const b = document.createElement('button'); b.textContent = 'TRACK RESET (bike + her to the start, crates back)'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bkTrackReset(); sfxSet('ui', .4, 1.1, 1.2); }); perfRow('BIKE', b); }
  { const lc = document.createElement('div'); lc.style.cssText = 'font-size:11px;color:#2ff;padding:2px 0'; perfRow('BIKE', lc); setInterval(() => { const n = bkLoopNeed(); lc.textContent = `LOOP (r ${BKL.R} m): needs >= ${n.top.toFixed(1)} m/s at the top = ~${n.entry.toFixed(0)} m/s going in (top speed ${BK.top}, boost ${(BK.top * BK.boost).toFixed(0)}) | loops ${BIKE.loops} | pipe airs ${BIKE.lips}`; }, 500); }
  { const b = document.createElement('button'); b.textContent = 'BIKE: RESET TUNING'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Object.assign(BK, BKD); bkSave(); for (const d of draws) d(); sfxSet('ui', .4, 1.1, 1.2); }); perfRow('BIKE', b); }
  const st = document.createElement('div'); st.style.cssText = 'font-size:10px;opacity:.8'; perfRow('BIKE', st);
  setInterval(() => { const B = BIKE; if (!B.root) return; st.textContent = `speed ${B.speed.toFixed(1)} m/s ${B.air ? 'AIR' : 'ground'}${B.drift ? ' DRIFT' : ''} | bank ${(B.bank * 57.3).toFixed(0)} deg, up.left ${B.dot.toFixed(2)} | rams ${B.rams} crates ${B.crates} walls ${B.hits} | tricks ${B.tricks} wipeouts ${B.wipes} | drive-by ${B.db ? 'ON' : 'off'} shots ${B.shots} | cleared ${B.cleared || 0}`; }, 500); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.bike = { B: BIKE, BK, BKD, ride: () => bikeOnRide(player), off: () => bikeOff(true), drive: (x, y) => { BIKE.dbgMove = x === undefined ? null : [x, y]; },
  boost: () => { BIKE.boostCd = 0; bikePhys(0, 0, 0, true); }, tp: (lx, lz, yaw = -Math.PI / 2) => { const B = BIKE; B.pos.set(B.C[0] + lx, 0, B.C[1] + lz); B.yaw = B.camYaw = yaw; B.v.set(0, 0, 0); B.speed = 0; B.air = false; B.camSnap = true; },
  wipe: () => { bkWipe(BIKE, 'TEST'); return true; }, rocket: (k = 1) => { bkRocket(BIKE, k); return true; }, hop: () => { bkMount(player); return flipMountActive(); }, mhop: () => ({ on: flipMountActive(), flip: model ? +(model.rotation.x * 57.3).toFixed(0) : 0, y: +player.pos.y.toFixed(2), ride: BIKE.ride }), city: () => ({ city: BIKE.city, built: BIKE.built, spots: BIKE.citySpots, live: BIKE.pos.toArray().map(v => +v.toFixed(1)), twins: BIKE.decoys.map(d => [+d.x.toFixed(1), +d.z.toFixed(1)]), near: BIKE.near, ride: BIKE.ride }),
  aimDot: () => { const B = BIKE; if (!B.camAimPt) return null; const f = bkBarrelW(new THREE.Vector3()), m = bkMuzzleW(new THREE.Vector3()), w = B.camAimPt.clone().sub(m).normalize(), z = new THREE.Vector3(0, 0, 1).transformDirection(pistol.matrixWorld);
    const s = B.camAimPt.clone().project(camera); return { dot: +f.dot(w).toFixed(3), plusZ: +z.dot(w).toFixed(3), ndc: [+s.x.toFixed(2), +s.y.toFixed(2)], vis: pistol.visible }; },
  hipRel: () => { const bn = bkBones(); if (!bn) return null; root.updateMatrixWorld(true); const h = bn.hips.getWorldPosition(new THREE.Vector3()).sub(root.position); return [+h.x.toFixed(2), +h.y.toFixed(2), +h.z.toFixed(2), +(model.rotation.x * 57.3).toFixed(0)]; }, camYaw: () => camYaw,
  rootDbg: () => ({ same: model && model.parent === root, rootRot: root.rotation.toArray().slice(0, 3).map(a => +(a * 57.3).toFixed(0)), parRot: model && model.parent ? model.parent.rotation.toArray().slice(0, 3).map(a => +(a * 57.3).toFixed(0)) : null, parName: model && model.parent && model.parent.name, rootName: root.name, rootKids: root.children.length }),
  rwd: RIDE_WD, ridedt: RIDE_DT, arcDbg: () => ({ ribbon: ribbon.visible, shadow: ribShadow.visible, mark: mark.visible, qn: !!QN.held, wpn: weapon(), aimNow: !!player.aimNow }),
  foot: () => { const P = player; if (!model) return null; model.updateMatrixWorld(true); const f = new THREE.Vector3(0, 0, 1).transformDirection(model.matrixWorld), v = new THREE.Vector3(P.vel.x, 0, P.vel.z), vl = v.length(); const bn = bkBones();
    const bf = b => b ? +new THREE.Vector3(0, 0, 1).transformDirection(b.matrixWorld).setY(0).normalize().dot(vl > .1 ? v.clone().normalize() : f) .toFixed(3) : null;
    const e = new THREE.Euler().setFromQuaternion(root.quaternion, 'YXZ'); return { fwdDotVel: vl > .5 ? +(f.x * v.x + f.z * v.z) / Math.hypot(f.x, f.z) / vl : null, speed: +vl.toFixed(1), fwdY: +f.y.toFixed(3), rootPitchRoll: [+(e.x * 57.3).toFixed(1), +(e.z * 57.3).toFixed(1)], modelRot: model.rotation.toArray().slice(0, 3).map(a => +(a * 57.3).toFixed(1)), modelPos: model.position.toArray().map(a => +a.toFixed(2)), rootParent: root.parent === scene, hipsDot: bf(bn && bn.hips), chestDot: bf(bn && (bn.sp2 || bn.sp1)), yaw: +(P.yaw * 57.3).toFixed(0), rootYaw: +(e.y * 57.3).toFixed(0), aimNow: !!P.aimNow, combatT: +(P.combatT || 0).toFixed(2), qn: typeof QN !== 'undefined' ? !!QN.held : null, throwT: P.throwT, throwYaw: P.throwYaw, tps: TPS.on, aiming: !!input.aiming, gr: P.grounded, mel: !!P.mel, swingT: P.swingT, wpn: weapon() }; },
  ease: RIDE_EASE, hips: () => { const bn = bkBones(); if (!bn) return null; root.updateMatrixWorld(true); return bn.hips.getWorldPosition(new THREE.Vector3()).toArray(); }, seat: () => { BIKE.body.updateMatrixWorld(true); return BIKE.seat.getWorldPosition(new THREE.Vector3()).toArray(); },
  bank: () => ({ yawRate: BIKE.yawRate, bank: BIKE.bank, upDotLeft: BIKE.dot, leansIntoTurn: Math.abs(BIKE.yawRate) < .05 || Math.sign(BIKE.dot) === Math.sign(BIKE.yawRate) }) }; }, 0);
// ---------------------------------------------------------------- THE JUMP KIT, slice 1 (docs/CITY_DISTRICTS.md: "skate JUMPS everywhere, get fat air", skates + the bike)
/* (1999) KICKERS (25 deg, 1.2 m tall) and LAUNCHES (35 deg, 2 m tall) on Hazard City's at-grade roads, facing along the road. A chunk owns its west road (z-running)
   and its at-grade south road (x-running); each gets one piece on a JK.p roll (seeded), placed only where the corridor -- 12 m of run-up, the ramp, 12 m of landing,
   the ramp's width + a margin, 0.3-2.6 m up -- has no block cell and no static box. The SURFACE is the bike sandbox's analytic slope (bkRampH): the bike's ground
   (bkGround) and the city ground (03 groundUnder -> floorBelow: the skates' height field) read it exactly, so a lip throws her on the surface's own velocity;
   on foot she climbs invisible 20 cm steps (flagged bk + jk: the wheels and the height field skip them). Look: a painted wedge + a cyan lip and side strips,
   merged per chunk (2 draws). Every piece is tagged { jump: 1, kind, lip, dir } in JK.ramps. NOT YET: destruction, quarter pipes, gap jumps, landing ramps.
   Perf PERFORMANCE: JUMP KIT (new chunks). */
const JK = { on: (() => { try { return localStorage.getItem('santa.jumpkit') !== '0'; } catch (e) { return true; } })(), p: .55, ramps: [], mat: null, glow: null, haz: null, built: 0, rejected: 0, down: 0,
  kinds: { KICK: { H: 1.2, len: 2 * 1.2 / Math.tan(25 * Math.PI / 180), wid: 3, land: 24, top: 5.5 }, LAUNCH: { H: 2.0, len: 2 * 2.0 / Math.tan(35 * Math.PI / 180), wid: 3.2, land: 42, top: 10 }, BIG: { H: 3.3, len: 2 * 3.3 / Math.tan(42 * Math.PI / 180), wid: 3.8, land: 50, top: 14 } }   /* (2031) BIG: a rarer 3.3 m / 42 deg launch for big air */, runup: 12, land: 12, chev: true, lines: (() => { try { return localStorage.getItem('santa.jklines') === '1'; } catch (e) { return false; } })(), bigP: .15 };   /* (2001) land / top: the measured flight (skates + bike to 24 m/s: KICK 22 m / 3.5 m apex, LAUNCH 40+ m / 7.7 m) + her height */
function jkRampH(x, z) { let best = null; for (const R of JK.ramps) { if (x < R.bx0 || x > R.bx1 || z < R.bz0 || z > R.bz1) continue; const h = bkRampH(R, x, z); if (h !== null && (best === null || h > best)) best = h; } return best; }
jkH = jkRampH;   /* (03 groundUnder's hook) */
/* (Colin: "a slide onto a ramp goes up and drops straight to where the ground would be") SLIDE OFF A JUMP: on foot, a slide that meets a jump-kit face RIDES
   it (her y on the surface, vel.y = her speed up the slope), the slide's clock is held while she's on it, and at the lip she LAUNCHES with the slope's
   vertical speed and the slide's speed kept: a low flying slide (the slide pose held) until the landing, where the slide runs out as usual.
   10 calls slideRamp after the vertical move. Perf PLAYER & MOVES: SLIDE OFF JUMPS. Debug JAX.SLRAMP (n launches, vy of the last, air time). */
const SLRAMP = { on: (() => { try { return localStorage.getItem('santa.slramp') !== '0'; } catch (e) { return true; } })(), n: 0, vy: 0, air: 0, fly: 4 };
function jkRampAt(x, z) { let best = null, bh = -1e9; for (const R of JK.ramps) { if (x < R.bx0 || x > R.bx1 || z < R.bz0 || z > R.bz1) continue; const h = bkRampH(R, x, z); if (h !== null && h > bh) { bh = h; best = R; } } return best ? { R: best, h: bh } : null; }
function slideRamp(P, dt) { if (!SLRAMP.on || P.sk || P.grind || P.kd) { P.slR = P.slFly = null; return; }
  if (P.slFly) { const F = P.slFly; F.t += dt; SLRAMP.air = F.t;
    if ((P.grounded && F.t > .08) || F.t > SLRAMP.fly || !(P.slideT > 0)) { P.slFly = null; return; }   /* landed: the slide runs out from here */
    P.slideT = Math.min(SLIDE.dur, P.slideT + dt); return; }   /* in the air: the slide (its pose + its speed) is held */
  if (!(P.slideT > 0) || P.slideStill) { P.slR = null; return; }
  const A = jkRampAt(P.pos.x, P.pos.z);
  if (A && P.pos.y <= A.h + .45 && P.pos.y >= A.h - .7) { const R = A.R, u = (P.pos.x - R.x0) * R.dx + (P.pos.z - R.z0) * R.dz, vu = P.vel.x * R.dx + P.vel.z * R.dz;
    if (vu > .5) { const sl = R.prof ? 2 * R.H * u / (R.len * R.len) : R.H / R.len; P.pos.y = Math.max(P.pos.y, A.h); P.vel.y = vu * sl; P.grounded = true;
      P.slR = { vy: P.vel.y, vu, dx: R.dx, dz: R.dz }; P.slideT = Math.min(SLIDE.dur, P.slideT + dt); return; } }   /* on the face, going up it: ride it, the clock held */
  const L = P.slR; P.slR = null;
  if (L && !A && L.vy > 1) { P.vel.y = L.vy; P.grounded = false; P.air = Math.max(P.air || 0, .1); P.lastVy = 0; P.dropPeak = 0; P.slFly = { t: 0 }; SLRAMP.n++; SLRAMP.vy = L.vy; SLRAMP.air = 0; } }   /* off the lip: LAUNCH */
try { if (localStorage.getItem('santa.rampTex') === 'OFF') JK.tex = false; } catch (e) {}
function jkMats() { if (JK.mat) return; JK.mat = JK.tex === false ? new THREE.MeshStandardMaterial({ color: 0x35304c, roughness: .5, metalness: .35 }) : new THREE.MeshStandardMaterial({ color: 0x9a92ae, roughness: .88, metalness: .08, map: typeof STREETTEX !== 'undefined' ? STREETTEX.walk : null });   /* (Colin, Dec 16: 'they just look like shiny blackness') the ramps take the painted sidewalk concrete, matte; RAMP TEXTURE OFF = the old */ JK.mat.name = 'jump kit';
  JK.glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, 2.6, 3.0), toneMapped: false }); JK.glow.name = 'jump kit lip'; JK.haz = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, .12), toneMapped: false }); JK.haz.name = 'jump kit chevrons'; }
/* (2014) the CURVED wedge: the face in JKN slices along h = H (s/L)^2, two side walls, the back */
const JKN = 12;
function jkWedge(R) { const w = R.wid / 2, L = R.len, H = R.H, h = s2 => H * (s2 / L) * (s2 / L), tri = [];
  for (let q = 0; q < JKN; q++) { const s0 = L * q / JKN, s1 = L * (q + 1) / JKN, a0 = [-w, h(s0), s0], a1 = [w, h(s0), s0], b0 = [-w, h(s1), s1], b1 = [w, h(s1), s1]; tri.push(a0, b1, a1, a0, b0, b1);
    tri.push([w, 0, s0], a1, b1, [w, 0, s0], b1, [w, 0, s1]); tri.push([-w, 0, s0], [-w, 0, s1], b0, [-w, 0, s0], b0, a0); }   /* the face, the +x wall, the -x wall */
  tri.push([-w, 0, L], [w, 0, L], [w, H, L], [-w, 0, L], [w, H, L], [-w, H, L]);   /* the back */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tri.flat()), 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tri.length * 2), 2)); return g; }
function jkStrip(w, h, d, x, y, z, rx) { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return g; }
/* the corridor: no cell, no static box (a lamp, a kit prop, a skyway wall) over the run-up, the ramp and the landing */
function jkClear(x0, z0, dx, dz, u0, u1, hw, ys = [.3, 1.2, 2.2]) { const P = new THREE.Vector3(); for (let u = u0; u <= u1; u += .8) for (let v = -hw; v <= hw; v += .8) for (const y of ys) { P.set(x0 + dx * u + dz * v, y, z0 + dz * u - dx * v); if (solidAt(P)) return false; }
  const ax = [x0 + dx * u0, x0 + dx * u1], az = [z0 + dz * u0, z0 + dz * u1], lx = Math.min(...ax) - (dz ? hw : 0), hx = Math.max(...ax) + (dz ? hw : 0), lz = Math.min(...az) - (dx ? hw : 0), hz = Math.max(...az) + (dx ? hw : 0);
  const yTop = ys[ys.length - 1] + .4; for (const b of STATIC) if (b.max.x > lx && b.min.x < hx && b.max.z > lz && b.min.z < hz && b.max.y > .3 && b.min.y < yTop) return false;
  return Math.abs(ugFloor(x0 + dx * (u0 + u1) / 2, z0 + dz * (u0 + u1) / 2, 2)) < .2; }
function jkChunk(ch) { if (!JK.on || ch.skip) return; const cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2, H = GRID.road / 2 + GRID.side, seed = ch.cx * 73.13 + ch.cz * 19.7;
  const roads = []; if ((cityAt(ch.cx, ch.cz) || cityAt(ch.cx - 1, ch.cz)) && !curvSeg(ch.cx, ch.cz, 'W').bent) roads.push({ ax: x0, az: z0 + H, dx: 0, dz: 1, len: cs - 2 * H }); if (hwKind(ch.cx, ch.cz) === 'grade' && !curvSeg(ch.cx, ch.cz, 'S').bent) roads.push({ ax: x0 + H, az: z0, dx: 1, dz: 0, len: cs - 2 * H });   /* (2013) straight roads only */
  const wedges = [], strips = [], chevs = []; let k = 0;
  const pk = Math.min(.95, JK.p * distR(ch.cx, ch.cz).jk); /* (2002) the district's density (SKATE YARD x3) */ for (const S of roads) { k++; if (hash01(seed + k * 3.7) > pk) continue; const kr = hash01(seed + k * 5.1); let kind = kr < .55 ? 'KICK' : kr < .55 + JK.bigP ? 'BIG' : 'LAUNCH', K = JK.kinds[kind]; const back = hash01(seed + k * 7.3) < .5;
    /* (2014, his: "I hit the flat back side first") the face looks AWAY from the spawn: riding out into the city, every ramp is met on its slope (it was a 50 / 50 coin) */
    const cAlong = S.dx ? S.ax + S.len / 2 : S.az + S.len / 2; void back; const out = cAlong >= 0 ? 1 : -1;
    const dx = S.dx * out, dz = S.dz * out, at = S.len * (.15 + .15 * hash01(seed + k * 9.9)), sx = S.ax + S.dx * (out > 0 ? at : S.len - at), sz = S.az + S.dz * (out > 0 ? at : S.len - at);   /* the low edge's centre */
    /* (2001) the run-up + the ramp at body height, then the whole FLIGHT (its measured length, up to its apex + her height); a LAUNCH that doesn't fit tries a KICKER */
    const fits = Q => jkClear(sx, sz, dx, dz, -JK.runup, Q.len + 1, Q.wid / 2 + .4) && jkClear(sx, sz, dx, dz, Q.len, Q.len + Q.land, Q.wid / 2 + .4, [.3, 1.2, 2.2, Q.top * .5, Q.top]);
    if (!fits(K) && kind === 'BIG') { kind = 'LAUNCH'; K = JK.kinds.LAUNCH; JK.down++; }   /* a BIG that doesn't fit: a LAUNCH there */
    if (!fits(K)) { if (kind === 'LAUNCH' && fits(JK.kinds.KICK)) { kind = 'KICK'; K = JK.kinds.KICK; JK.down++; } else { JK.rejected++; continue; } }
    const R = { x0: sx, z0: sz, dx, dz, len: K.len, wid: K.wid, H: K.H, prof: 1, jump: 1, kind, dir: [dx, dz], lip: [sx + dx * K.len, K.H, sz + dz * K.len], ch };
    const ex = [sx, sx + dx * K.len], ez = [sz, sz + dz * K.len]; R.bx0 = Math.min(...ex) - (dz ? K.wid / 2 : 0); R.bx1 = Math.max(...ex) + (dz ? K.wid / 2 : 0); R.bz0 = Math.min(...ez) - (dx ? K.wid / 2 : 0); R.bz1 = Math.max(...ez) + (dx ? K.wid / 2 : 0);
    JK.ramps.push(R); (ch.jk = ch.jk || []).push(R); JK.built++;
    const M = new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz)).setPosition(sx, GRID.y, sz), phi = -Math.atan2(K.H, K.len), sl = Math.hypot(K.H, K.len);
    wedges.push(jkWedge(R).applyMatrix4(M));
    const hq = s2 => K.H * (s2 / K.len) ** 2, tq = s2 => -Math.atan(2 * K.H * s2 / (K.len * K.len));   /* the curve's height + its tilt at s */
    if (JK.lines) { strips.push(jkStrip(K.wid, .08, .08, 0, K.H + .03, K.len).applyMatrix4(M));
    for (const sd of [-1, 1]) for (let q = 0; q < 6; q++) { const s0 = K.len * q / 6, s1 = K.len * (q + 1) / 6, sm = (s0 + s1) / 2, l = Math.hypot(s1 - s0, hq(s1) - hq(s0)); strips.push(jkStrip(.07, .07, l + .02, sd * K.wid / 2, hq(sm) + .03, sm, tq(sm)).applyMatrix4(M)); }
    for (const u of [.45, .75]) strips.push(jkStrip(K.wid * .7, .02, .09, 0, hq(K.len * u) + .03, K.len * u, tq(K.len * u)).applyMatrix4(M)); }   /* (Colin: ONE marking, the chevron) the lip bar, side strips + cross lines only with RAMP LINES on */
    if (JK.chev) for (const u of [.4, .6, .8]) for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(K.wid * .34, .025, .16); g.translate(sg * K.wid * .17, 0, 0); g.rotateY(sg * .55); g.rotateX(tq(K.len * u)); g.translate(0, hq(K.len * u) + .035, K.len * u); chevs.push(g.applyMatrix4(M)); }   /* (2001) HAZARD CHEVRONS: V's pointing up the slope */
    const n = Math.ceil(K.H / .2); for (let i = 0; i < n; i++) { const u0 = K.len * Math.sqrt(i / n), top = K.H * (i + .5) / n, p0 = [sx + dx * u0, sz + dz * u0], p1 = [sx + dx * K.len, sz + dz * K.len];   /* on foot: her steps */
      const st = { min: new THREE.Vector3(Math.min(p0[0], p1[0]) - (dz ? K.wid / 2 : 0), 0, Math.min(p0[1], p1[1]) - (dx ? K.wid / 2 : 0)), max: new THREE.Vector3(Math.max(p0[0], p1[0]) + (dz ? K.wid / 2 : 0), top, Math.max(p0[1], p1[1]) + (dx ? K.wid / 2 : 0)), m: null, bk: 1, jk: 1, surf: 'metal' };
      STATIC.push(st); (ch.hw = ch.hw || []).push(st); } }
  if (!wedges.length) return; jkMats();
  for (const [L, mat] of [[wedges, JK.mat], [strips, JK.glow], [chevs, JK.haz]]) { if (!L.length) continue; const g = mergeGeometries(L.map(q => q.index ? q.toNonIndexed() : q)); L.forEach(q => q.dispose()); if (!g) continue; const m = new THREE.Mesh(g, mat); m.castShadow = mat === JK.mat; m.receiveShadow = mat === JK.mat; m.position.y = mat === JK.haz ? .003 : 0; m.name = 'jump kit'; scene.add(m); ch.decor.push(m); } }
function jkUnload(ch) { if (!ch.jk) return; for (const R of ch.jk) { const i = JK.ramps.indexOf(R); if (i >= 0) JK.ramps.splice(i, 1); } ch.jk = null; }
setTimeout(() => { for (const ch of window.__jkq || []) try { if (chunks.get(ch.cx + ',' + ch.cz) === ch) jkChunk(ch); } catch (e) { console.warn('jump kit', e); } window.__jkq = null;
  if (window.JAX) { window.JAX.JK = JK; window.JAX.jkDbg = () => ({ CSK, BIKE, SKFD, bkMount, BLADES }); } /* (debug) the ramp measurements */ if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'JUMP KIT: ' + (JK.on ? 'ON (' + JK.ramps.length + ' ramps loaded, ' + JK.built + ' built, ' + JK.down + ' launch -> kicker, ' + JK.rejected + ' spots not clear)' : 'OFF') + ' -- new chunks'; l(); setInterval(l, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JK.on = !JK.on; l(); try { localStorage.setItem('santa.jumpkit', JK.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'RAMP LINES: ' + (JK.lines ? 'ON (lip bar + side strips + cross lines)' : 'OFF (chevrons only)') + ' -- new chunks'; lc();
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JK.lines = !JK.lines; lc(); try { localStorage.setItem('santa.jklines', JK.lines ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', c); }
  { const c = document.createElement('button'), lc = () => c.textContent = 'SLIDE OFF JUMPS: ' + (SLRAMP.on ? 'ON (a slide rides the ramp + launches off the lip; ' + SLRAMP.n + ' launches)' : 'OFF'); lc(); setInterval(lc, 2000);
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLRAMP.on = !SLRAMP.on; lc(); try { localStorage.setItem('santa.slramp', SLRAMP.on ? '1' : '0'); } catch (er) {} }); perfRow('PLAYER & MOVES', c); }
  if (window.JAX) window.JAX.SLRAMP = SLRAMP; }, 0);
