// ---------------------------------------------------------------- SANTA b133 (lane E): THE SLEIGH = Cyanide's JET BIKE (jax src/05q_jet.js), re-skinned.
// Flight, controls, joints, guns, bomb bay, camera, get on / off: Cyanide's code whole (the names stay JETV / JV / jv*: the kept parts already call them).
// The CRAFT is new: a red + gold sleigh tub (back rest, green seat, dash rail for his hands, gold runners with front curls), the jet's two swivelling
// BOOSTERS on swing arms, the tail joint carries the gift sack (it sways on a turn; the tail booster is off), brass nose Gatlings under the prow.
// CONTROLS (code default, his Dec 17 ask = Cyanide's scheme D, its own default): LEFT stick = fly forward / back / slide left / right (it faces the
// camera); RIGHT thumb HELD = climb, pulled DOWN = sink, pushed UP = shoot -- slide the thumb down while shooting = aim down; sideways = turn.
// Settings: santa.sleighv (a fresh key: nobody's old Cyanide jet tuning comes along). Lane D's models/sleigh/sleigh.glb swaps in next.
// ---------------------------------------------------------------- THE JET, REBUILT (his on the 1147 jet: "too big, blurry when big, doesn't fly right, up / down feels
// inverted ... it's not a jet in the sense of always going forward -- it works the way the JETPACK works"). Slice 1 = the new craft + control scheme A.
//   THE CRAFT: small, OPEN, built here from crisp primitives (no texture to blur): a short hull she sits ON (saddle, bars, foot pegs -- she is posed with the
//   bike's IK, 05m bkBones / bkIK), two booster pods on swing ARMS, a tail fin + booster. The pieces are on JOINTS, each a spring (a little overshoot, so they
//   swing): the arms FLARE up when it rises and DROOP when it sinks, and counter the bank; the pods SWIVEL their nozzles back to fly forward, forward to brake,
//   sideways to strafe, split front / back on a turn; the tail rudders the turn. Hovering, the pods point down.
//   SCHEME A (phone): LEFT STICK y = fly forward / back, x = turn. RIGHT THUMB held = ELEVATOR UP (let go = it sinks slowly), its x = STRAFE, pushed UP =
//   SHOOT (the nose guns, MG numbers, the vertical-only robot assist, 09 aimPri), pushed DOWN = sink faster. Keys: WASD, Space up, C down, Q / E strafe, F fire.
//   GET ON = the bike's hold (thumb still / G / pad X) by it + the shared flip-mount + camera ease (05l). GET OFF = the EXIT button (or G): she pops up out of it
//   with a full jetpack; the empty craft sinks, drifts to a stop and parks where it lands. A hard hit (> JV.crashV into a block / the street) = CRASH.
//   jetSpawn(pos, yaw): put it anywhere (the vehicle cube can call it). Perf BIKE section: JET ... Debug: JAX.jet. NEXT: scheme B (camera + reticle + lock-on
//   heat missiles) behind a switch, then the bomb drop.
const JETV = { on: true, sb: /[?&]sb=(jet|sleigh)\b/.test(location.search), err: 0, root: null, parts: {}, ride: false, state: 'park', hold: 0, armT: 0, keyLock: false, near: false,
  pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, yr: 0, pitch: 0, bank: 0, speed: 0, vf: 0, vl: 0, accF: 0, gunT: 0, gunSide: 1, home: null, homeYaw: 0, hol0: false,
  cp: new THREE.Vector3(), camYaw: 0, camSnap: true, dot: 0, dbgMove: null, dbgR: null, dbgFire: false, crashes: 0, shots: 0, ejects: 0, onGround: true, thr: 0, hipH: .95,
  fwd: new THREE.Vector3(), left: new THREE.Vector3(), up: new THREE.Vector3(), jt: {}, sp: {}, deadAt: 0, whyLast: '', ejWhy: '', promptOn: false, cy: 0, cpch: -.12, locks: [], lockC: null, lockP: 0, msT: 0, held: false, fx0: 0, fy0: 0, volleys: 0, bombs: [], bombT: 0, drops: 0, booms: 0, inp: { mx: 0, my: 0, sx: 0, lift: false, down: false, fire: false } };
const JV = { scale: 1, vF: 22, vB: 9, vS: 12, acc: 2.4, turn: 1.5, turnIn: 5, up: 9, sink: 2.2, down: 10, vAcc: 3, rest: .55, crashV: 20, camD: 7.5, camH: 2.8, camK: 5, fov: 70,
  gunCd: .09, jK: 60, jZ: .45, respawn: 6, holdT: .4, ctl: 0, ctl3: 3, ctlv: 0, idlev: 0, gunsv: 0, assistDeg: 5, assistK: .85, retD: 1, ast: 1, astK: .6, retFar: 70, retSz: 1.15, sprK: .2, astMin: 5, flap: 0, flapV: 4.5, aimMin: -1.05, guns: 0, idleHold: 1, cruiseH: 3, carve: 2.4, glide: .8, cPitch: -.16, feel: 1, bombOn: 1, bombCd: .6, bombR: 4.5, bombP: 1.6, camS: .006, lockT: .45, lockCone: .2, lockR: 80, msN: 4, msCd: 1 };   /* ctl: 0 = scheme A, 1 = scheme B */
try { const s = JSON.parse(localStorage.getItem('santa.sleighv') || 'null'); if (s) for (const k in JV) if (typeof s[k] === 'number') JV[k] = s[k]; } catch (e) {}
if (JV.ctlv !== 2) { JV.ctl3 = 3; JV.ctlv = 2; }
if (JV.gunsv !== 1) { JV.guns = 0; JV.gunsv = 1; }   /* (his: "she's shooting out of her pistol on her hip") one migration: back to the NOSE guns */
if (JV.idlev !== 1) { JV.idleHold = 1; JV.idlev = 1; }   /* (his: "the jet is much better" -- it should stay at its height untouched) one migration: a saved SINK becomes HOLD */   /* (his D ask) one migration: D becomes the default even where C was saved */
function jvSave() { try { localStorage.setItem('santa.sleighv', JSON.stringify(JV)); } catch (e) {} }
const _jvA = new THREE.Vector3(), _jvB = new THREE.Vector3(), _jvC = new THREE.Vector3(), _jvU = new THREE.Vector3(), _jvL = new THREE.Vector3(), _jvF = new THREE.Vector3();
// ---- the craft (local: +Z = nose, +X = its LEFT, +Y = up; the origin = the hull's centre)
/* (Plutopia's idea, written fresh) a flame is a SHAPE: an open additive cone off the nozzle, white-hot at the mouth falling to the colour down its length,
   shock diamonds standing in it and a flicker; uK = how hard it works (the only per-frame input besides the time) */
function jvFlameMat(hot, cool) { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
  uniforms: { uT: { value: 0 }, uK: { value: 0 }, uHot: { value: new THREE.Color(hot) }, uCool: { value: new THREE.Color(cool) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform float uT, uK; uniform vec3 uHot, uCool; varying vec2 vUv; void main(){ float m = 1.0 - vUv.y; float core = pow(m, 1.6); float dia = .55 + .45 * sin(m * 30.0 - uT * 3.0);'
    + ' float fl = .82 + .18 * sin(uT * 47.0 + vUv.x * 12.0); float a = core * dia * fl * uK; if (a < .004) discard; gl_FragColor = vec4(mix(uCool, uHot, pow(m, 2.0)) * (.6 + core * 1.4), a); }' }); }
function jvBuild() { const J = JETV; if (J.root) return; const R = new THREE.Group(); R.name = 'sleigh';
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .45, metalness: .2, flatShading: true }, o || {})), G = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const mBody = M(0xb3121b), mPanel = M(0x7c0c12), mDark = M(0x2a1410, { roughness: .8, metalness: .1 }), mGold = M(0xd8a030, { roughness: .3, metalness: .85 }), mSeat = M(0x1d4a2a, { roughness: .9, metalness: 0 }), mSack = M(0x8a5a32, { roughness: .95, metalness: 0 });
  const gC = G(0xffd36a), gP = G(0xfff2cc);
  try { for (const m of [mBody, mPanel, mDark, mGold, mSeat, mSack]) glowPatch(m, { self: 'veh' }); } catch (e) {}
  const box = (w, h, d, m, x, y, z, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; (par || R).add(o); return o; };
  const emp = (x, y, z, par) => { const o = new THREE.Object3D(); o.position.set(x, y, z); (par || R).add(o); return o; };
  /* the TUB: a floor, two side walls, a low front dash, a tall curved back rest; gold trim along every top edge */
  box(.96, .08, 2.2, mPanel, 0, -.2, -.05);
  for (const s of [1, -1]) { box(.08, .42, 2.2, mBody, .46 * s, 0, -.05); box(.1, .05, 2.24, mGold, .46 * s, .23, -.05); box(.1, .04, 2.24, mGold, .46 * s, -.2, -.05); }
  { const d = box(.84, .5, .08, mBody, 0, .1, 1.02); d.rotation.x = -.45; const t = box(.88, .05, .1, mGold, 0, .33, 1.14); t.rotation.x = -.45; }
  box(.96, .7, .1, mBody, 0, .2, -1.12); box(1, .06, .14, mGold, 0, .56, -1.12);
  { const g = new THREE.TorusGeometry(.2, .05, 6, 14, Math.PI); for (const s of [1, -1]) { const c = new THREE.Mesh(g, mGold); c.rotation.y = Math.PI / 2; c.position.set(.46 * s, .44, -1.0); R.add(c); } }
  /* the PROW scrolls: a gold curl on each front corner */
  { const g = new THREE.TorusGeometry(.17, .045, 6, 14, Math.PI * 1.4); for (const s of [1, -1]) { const c = new THREE.Mesh(g, mGold); c.rotation.y = Math.PI / 2; c.rotation.x = .6; c.position.set(.46 * s, .28, 1.22); c.castShadow = true; R.add(c); } }
  /* the seat cushion (green velvet) */
  box(.82, .12, .7, mSeat, 0, .25, -.38); box(.82, .5, .12, mSeat, 0, .45, -.98);
  /* the RUNNERS: gold rails under each side, struts up to the tub, a big curl at the front */
  for (const s of [1, -1]) { box(.07, .06, 2.3, mGold, .4 * s, -.5, -.1); for (const z of [-.85, 0, .75]) box(.05, .28, .05, mGold, .4 * s, -.35, z);
    const c = new THREE.Mesh(new THREE.TorusGeometry(.24, .035, 6, 16, Math.PI * 1.25), mGold); c.rotation.y = -Math.PI / 2; c.rotation.z = -Math.PI / 2; c.position.set(.4 * s, -.26, 1.05); c.castShadow = true; R.add(c); }
  /* the DASH RAIL (his hands) */
  box(.8, .05, .05, mGold, 0, .6, .62); box(.08, .07, .12, mDark, .36, .6, .62); box(.08, .07, .12, mDark, -.36, .6, .62); for (const s of [1, -1]) box(.04, .36, .04, mGold, .3 * s, .43, .68);
  J.seat = emp(0, .33, -.32); J.gripL = emp(.36, .6, .62); J.gripR = emp(-.36, .6, .62); J.pegL = emp(.24, -.12, .5); J.pegR = emp(-.24, -.12, .5);
  const flameG = new THREE.ConeGeometry(.17, 1, 10, 1, true); flameG.translate(0, .5, 0); flameG.rotateX(-Math.PI / 2);
  const flameM = (hot, cool) => jvFlameMat(hot || '#fff6dc', cool || '#ff7a18');
  /* a BOOSTER: a red can, gold rings, a hot gold mouth, the flame */
  const pod = (par, r) => { const P = new THREE.Group(); par.add(P); const c = new THREE.Mesh(new THREE.CylinderGeometry(r * .78, r, r * 2.5, 12).rotateX(Math.PI / 2), mBody); c.castShadow = true; P.add(c);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * .8, r * .16, 6, 14), mGold); ring.position.z = r * 1.25; P.add(ring);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, r * .4, 12, 1, true).rotateX(Math.PI / 2), mGold); band.position.z = -r * .5; P.add(band);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * .78, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), mPanel); cap.position.z = r * 1.25; P.add(cap);
    const noz = new THREE.Mesh(new THREE.CircleGeometry(r * .82, 12).rotateY(Math.PI), gC); noz.position.z = -r * 1.26; P.add(noz);
    const f = new THREE.Mesh(flameG, flameM()); f.position.z = -r * 1.27; f.scale.set(r / .2, r / .2, .4); f.userData.len = r * 7; P.add(f); P.userData.flame = f; return P; };
  for (const s of [1, -1]) { const L = s > 0, arm = new THREE.Group(); arm.position.set(.46 * s, -.05, -.25); R.add(arm);
    box(.72, .07, .18, mPanel, .38 * s, 0, 0, arm); box(.66, .025, .05, mGold, .38 * s, .045, 0, arm);
    const gim = new THREE.Group(); gim.position.set(.82 * s, 0, 0); arm.add(gim); box(.12, .16, .12, mGold, 0, 0, 0, gim);
    const pd = pod(gim, .26); pd.rotation.x = -Math.PI / 2; J.jt[L ? 'armL' : 'armR'] = arm; J.jt[L ? 'gimL' : 'gimR'] = gim; J.jt[L ? 'podL' : 'podR'] = pd; }
  /* the TAIL joint carries the GIFT SACK (it sways with the turn) + a small hidden stub pod (the code's tail booster, off: two boosters only) */
  { const tail = new THREE.Group(); tail.position.set(0, .3, -1.3); R.add(tail);
    const sk = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 9), mSack); sk.scale.set(1, .9, .85); sk.position.set(0, .32, -.05); sk.castShadow = true; tail.add(sk);
    const tie = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, .16, 8), mSack); tie.position.set(0, .66, -.05); tail.add(tie); const bow = new THREE.Mesh(new THREE.TorusGeometry(.08, .025, 5, 10), gC); bow.position.set(0, .62, -.05); tail.add(bow);
    for (const [x, y, z, c] of [[.22, .5, .16, 0x2a8a3a], [-.2, .52, .14, 0xd8a030], [0, .58, .22, 0xe8242c]]) { const g = box(.16, .16, .16, M(c), x, y, z, tail); g.rotation.set(.3, .5 + x, .2); }
    const tp = new THREE.Group(); tail.add(tp); const tf = new THREE.Mesh(flameG, flameM()); tf.userData.len = 0; tf.visible = false; tp.add(tf); tp.userData.flame = tf; tp.userData.off = 1; J.jt.tail = tail; J.jt.podT = tp; }
  for (const s of [1, -1]) { const sj = new THREE.Group(); sj.position.set(.5 * s, .05, .75); sj.rotation.y = s * Math.PI / 2; sj.userData.slKeep = 'sj' + s; R.add(sj);   /* the ATTITUDE jets on the flanks (local -Z = out) */
    const n = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .08, 8).rotateX(Math.PI / 2), mGold); sj.add(n); const f = new THREE.Mesh(flameG, flameM('#ffffff', '#ffd36a')); f.position.z = -.05; f.scale.set(.45, .45, .5); f.userData.len = .7; sj.add(f);
    J.jt[s > 0 ? 'sjL' : 'sjR'] = f; }
  for (const s of [1, -1]) { const mt = new THREE.Group(); mt.position.set(.38 * s, -.3, 1.05); mt.userData.slKeep = 'gun' + s; R.add(mt);   /* NOSE GUNS: a brass Gatling under each front corner, the barrels pitch with the aim */
    box(.16, .14, .3, mPanel, 0, 0, -.05, mt); box(.17, .03, .2, mGold, 0, .075, -.05, mt);
    const mg = new THREE.Group(); mg.position.set(0, 0, .12); mt.add(mg); const sp = new THREE.Group(); mg.add(sp);
    for (let i = 0; i < 3; i++) { const a = i * 2.094, b = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .6, 6).rotateX(Math.PI / 2), mGold); b.position.set(Math.cos(a) * .05, Math.sin(a) * .05, .3); sp.add(b); }
    for (const z of [.12, .5]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.075, .014, 5, 12), mDark); ring.position.z = z; sp.add(ring); }
    const tip = new THREE.Object3D(); tip.position.z = .66; mg.add(tip); J[s > 0 ? 'mgL' : 'mgR'] = mg; J[s > 0 ? 'spL' : 'spR'] = sp; J[s > 0 ? 'gunL' : 'gunR'] = tip; }
  { const T = new THREE.Group(); T.position.set(0, .3, -.75); T.userData.slKeep = 'tur'; R.add(T); const base = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, .1, 10), mGold); T.add(base);   /* TURRET (JV.guns 2 only): yaw + pitch */
    const yaw = new THREE.Group(); yaw.position.y = .1; T.add(yaw); box(.2, .12, .22, mBody, 0, .04, 0, yaw); const pit = new THREE.Group(); pit.position.y = .06; yaw.add(pit);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .42, 8).rotateX(Math.PI / 2), mDark); bar.position.z = .2; pit.add(bar); const tip = new THREE.Object3D(); tip.position.z = .43; pit.add(tip);
    box(.06, .03, .03, gC, 0, .05, .05, pit); J.tur = { root: T, yaw, pit, tip }; T.visible = false; }
  R.traverse(o => { if (o.isMesh) { o.userData.shKeep = 1; o.receiveShadow = !o.material.isMeshBasicMaterial; } }); R.scale.setScalar(JV.scale);
  scene.add(R); J.root = R; for (const k of ['armL', 'armR', 'gimL', 'gimR', 'podL', 'podR', 'tail', 'bank', 'pitch']) J.sp[k] = { x: 0, v: 0 }; jvDeckSet(); jvPark(true); jvGlb(); }
// ---- (b) LANE D's MODEL (models/sleigh/sleigh.glb, SLEIGH.md): his v1 sleigh, 5.25 m, in the jet's frame (+Z nose, +X left), runners on y = 0.
// It loads over the primitive one (which flies until it lands, and stays if the file fails): the model sits under the root shifted by its `centre`
// empty (the jet's hull-centre origin), so the flight code is untouched. The primitive's meshes hide; its JOINTS keep running (the springs) and drive
// the model: booster_L / booster_R swivel like the jet's pods (the pod pitch x SLGM.tilt, the gimbal's strafe tip, the arm's flare as a lift), the flames
// move onto flame_L / flame_R, the sack sways with the tail joint. Seat / hands / feet = seat_santa, reins_L / R, peg_L / R. The nose guns + side jets
// move to the model's prow / flanks. Collision probes, rest height and the chase camera grow with it (SLGM). Perf BIKE: SLEIGH MODEL (A/B, reload).
const SLGM = { on: 1, url: './models/sleigh/sleigh.glb', tilt: .6, lift: .5, sway: .6, cs: 1.35, rest: 1.44, near: 4.2, mouth: .3,
  probes0: { hull: [[0, .1, 1.5], [0, .3, -1.3], [1.35, 0, 0], [-1.35, 0, 0], [.9, .1, .9], [-.9, .1, .9]], head: [0, 1.9, -.15] },
  probes: { hull: [[0, -.2, 2.55], [0, .1, -2.0], [0, 1.1, -1.2], [1.75, .1, -1.4], [-1.75, .1, -1.4], [1.1, -.3, 1.6], [-1.1, -.3, 1.6], [.75, -.95, 2.3], [-.75, -.95, 2.3], [.7, -.95, -.9], [-.7, -.95, -.9]], head: [-.4, 1.05, .25] } };
try { if (localStorage.getItem('santa.sleighglb') === '0') SLGM.on = 0; } catch (e) {}
/* (MP) online, each phone starts its park-spot search at its own angle (from its net id), so two players' sleighs never park on top of each other */
function jvNetAng() { try { if (typeof NET === 'undefined' || !NET.on || NET.myId == null) return 0; let h = 0; for (const ch of String(NET.myId)) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997 * 6.283; } catch (e) { return 0; } }
function jvRest() { return JETV.glb ? SLGM.rest : JV.rest; }
function jvCs() { return JETV.glb ? SLGM.cs : 1; }
function jvGlb() { const J = JETV; if (!SLGM.on || J.glbLoad || J.glb) return; J.glbLoad = 1;
  try { gltfLoader.load(SLGM.url + '?v=' + BUILD, g => { try { jvGlbIn(g.scene); } catch (e) { J.glbErr = String(e); console.warn('sleigh model', e); } }, undefined, e => { J.glbErr = 'load'; console.warn('sleigh model load', e); }); } catch (e) { J.glbErr = String(e); } }
function jvGlbIn(S) { const J = JETV, R = J.root, N = n => S.getObjectByName(n); if (!R || J.glb) return; const c = N('centre').position.clone(), sl = N('sleigh');
  S.position.copy(c).negate(); S.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.shKeep = 1; try { glowPatch(o.material, { self: 'veh' }); } catch (e) {} } });
  const keep = o => { for (let p = o; p && p !== R; p = p.parent) if (p.userData.slKeep) return true; return false; };
  R.traverse(o => { if (o.isMesh && !keep(o) && o !== J.jt.podL.userData.flame && o !== J.jt.podR.userData.flame) o.visible = false; });
  R.add(S); J.glbM = S;
  const at = n => N(n).position.clone().sub(c);
  J.seat = N('seat_santa'); J.gripL = N('reins_L'); J.gripR = N('reins_R'); J.pegL = N('peg_L'); J.pegR = N('peg_R'); J.drop = N('drop'); J.deck = N('deck'); jvDeckSet(c, J.deck);
  for (const s of [1, -1]) { const L = s > 0, B = N(L ? 'booster_L' : 'booster_R'), F = N(L ? 'flame_L' : 'flame_R'), f = J.jt[L ? 'podL' : 'podR'].userData.flame;
    B.userData.p0 = B.position.clone(); B.userData.q0 = B.quaternion.clone(); J.jt[L ? 'bL' : 'bR'] = B;
    const arm = J.jt[L ? 'armL' : 'armR'], bp = at(L ? 'booster_L' : 'booster_R'); arm.position.set(bp.x - .82 * s, bp.y, bp.z);   /* the hidden pod sits on the booster's pivot */
    F.add(f); f.position.set(0, 0, 0); f.rotation.set(0, 0, 0); const r = SLGM.mouth / .85; f.scale.set(r / .2, r / .2, .4); f.userData.len = r * 7; }
  { const sk = N('sack'), pv = new THREE.Group(); pv.position.set(0, 1.44, -1.18); sl.add(pv); sk.position.sub(pv.position); pv.add(sk); J.jt.sack = pv; }
  for (const o of R.children) { const k = o.userData.slKeep; if (!k) continue; const s = k.endsWith('-1') ? -1 : 1;
    if (k.startsWith('gun')) o.position.set(.3 * s, -1.12, 1.75); else if (k.startsWith('sj')) o.position.set(1.12 * s, -.45, 1.55); else if (k === 'tur') o.position.set(0, 1.45, -1.2); }
  J.glb = true; J.hipH = J.hipH || .95; if (!J.ride) { const sp = J.home && jvSpot(J.home, 0, 40); if (sp) J.home = sp; jvPark(false); } }
function jvGlbJoints() { const J = JETV, T = J.jt; if (!J.glb) return;
  for (const s of [1, -1]) { const L = s > 0, B = T[L ? 'bL' : 'bR'], arm = T[L ? 'armL' : 'armR'], gim = T[L ? 'gimL' : 'gimR'], pod = T[L ? 'podL' : 'podR'];
    _jvQE.set(0, 0, gim.rotation.z); _jvQ1.setFromEuler(_jvQE); _jvQE.set(pod.rotation.x * SLGM.tilt, 0, 0); _jvQ2.setFromEuler(_jvQE);
    B.quaternion.copy(B.userData.q0).multiply(_jvQ1).multiply(_jvQ2); B.position.copy(B.userData.p0); B.position.y += s * Math.sin(arm.rotation.z) * SLGM.lift; }
  if (T.sack) { T.sack.rotation.y = T.tail.rotation.y * SLGM.sway; T.sack.rotation.z = -J.bank * .25 * SLGM.sway; } }
const _jvQ1 = new THREE.Quaternion(), _jvQ2 = new THREE.Quaternion(), _jvQE = new THREE.Euler();
// ---- (c) AUTOPILOT + CALL (DESIGN.md: "set it to fly forward on its own, get out, walk around on it or jump off, and fight ... Call it back to get on";
// v1 onfoot.js had the call). While he flies, AUTO (or T) locks the sleigh on its heading, speed and height and stands Santa up on its DECK, on foot:
// he walks it, fights from it, or jumps off. Hold FLY by the seat (from the deck) or jump onto it = back in the seat, autopilot off. CALL (or T, on foot,
// the sleigh away or flying itself) = it flies to him (high over the town when far, its rest height near), stops SLAP.callR short of him and parks;
// stuck longer than SLAP.warpT s it is just brought to a clear spot by him. The DECK is ground (bkGroundAt: groundUnder's hook from the cut bike's track,
// 03_fx): lane D's `deck` box, or the primitive's tub floor; whatever stands on it rides along (jetPre carries his feet by the sleigh's move + turn).
const SLAP = { callR: 3.6, callH: 12, callFar: 22, warpT: 18, maxR: 220, standZ: .3, btnFar: 10 };
const _jvG = new THREE.Vector3(), _jvH = new THREE.Vector3();
var SLDK = null;   /* (a var: groundUnder runs at load, before this part; JETV is not readable then) */
function jvDeckSet(c, d) { const J = JETV; SLDK = J; J.deckB = d ? { cx: d.position.x - c.x, hx: d.scale.x, z0: d.position.z - c.z - d.scale.z, z1: d.position.z - c.z + d.scale.z, top: d.position.y - c.y + d.scale.y } : { cx: 0, hx: .42, z0: -.95, z1: .95, top: -.16 }; }
/* the deck's top under (x, z), or -1e9: called by every groundUnder (cheap out first) */
function bkGroundAt(x, z, y) { if (!SLDK || SLDK.noDeck) return -1e9; const J = SLDK, D = J.deckB, R = J.root; if (!D || !R || J.ride || J.state === 'dead' || !R.visible) return -1e9;
  const dx = x - J.pos.x, dz = z - J.pos.z, sc = R.scale.x || 1; if (dx * dx + dz * dz > 9 * sc * sc) return -1e9;
  const c = Math.cos(J.yaw), s = Math.sin(J.yaw), lx = (c * dx - s * dz) / sc, lz = (s * dx + c * dz) / sc; if (Math.abs(lx - D.cx) > D.hx || lz < D.z0 || lz > D.z1) return -1e9;
  const t = _jvH.set(lx, D.top, lz).applyMatrix4(R.matrixWorld).y; return t <= y + .3 ? t : -1e9; }
/* the deck as a BOX for the bodies' collision (07 overlaps: the player, bots): a slab .3 m thick under the box's centre while it is over the deck
   (the sleigh turns, the slab never does: it is only ever as wide as the body asking), so feet land on it, walk on it and step off its edge */
function bkOverlaps(minx, miny, minz, maxx, maxy, maxz, out) { if (!SLDK || SLDK.noDeck) return; const cx = (minx + maxx) / 2, cz = (minz + maxz) / 2, t = bkGroundAt(cx, cz, maxy);
  if (t < -1e8 || t < miny || t - .3 > maxy) return; out.push(minx - .01, t - .3, minz - .01, maxx + .01, t, maxz + .01); }
function jvOnDeck(P) { const J = JETV; if (!P.grounded || J.ride) return false; const nd = J.noDeck; J.noDeck = 0; const t = bkGroundAt(P.pos.x, P.pos.z, P.pos.y + .5); J.noDeck = nd; return t > -1e8 && Math.abs(P.pos.y - t) < .25; }
function jvStandPt(out) { const J = JETV, D = J.deckB; J.root.updateMatrixWorld(true); return out.set(D.cx, D.top + .02, D.z1 - SLAP.standZ).applyMatrix4(J.root.matrixWorld); }
function jvAutoOn(P) { const J = JETV; if (!J.ride || flipMountActive() || J.state !== 'fly') return false; (J.apV || (J.apV = new THREE.Vector3())).set(J.vel.x, 0, J.vel.z); J.apY = J.pos.y; J.ejWhy = 'auto'; jvEject(P, false);
  J.auto = 1; J.autos = (J.autos || 0) + 1; jvStandPt(P.pos); P.vel.set(0, 0, 0); P.grounded = true; P.air = 0; try { sfxSet('ui', .4, 1.2, 1.3); } catch (e) {} return true; }
function jvCall(P) { const J = JETV; if (J.ride || !J.root || J.state === 'dead' || J.auto === 2 || jvOnDeck(P)) return false; J.auto = 2; J.callT = 0; J.callUp = 0; J.state = 'fly'; J.calls = (J.calls || 0) + 1; try { sfxSet('ui', .5, .9, 1); } catch (e) {} return true; }
function jvCallWarp(P) { const J = JETV, s = jvSpot(P.pos, 4, 30); if (s) { J.home = s; J.homeYaw = P.yaw || 0; } jvPark(false); J.warps = (J.warps || 0) + 1; try { puff(J.pos.clone(), new THREE.Vector3(0, 3, 0), .5, .6, 1, 0xffffff, 0xffd36a, true, 1, 8); } catch (e) {} }
function jvAutoFly(dt, P) { const J = JETV, A = SLAP; let tx = 0, tz = 0, ty = J.apY, yrT = 0, land = false, hh = 0;
  if (J.auto === 1) { tx = J.apV.x; tz = J.apV.z; if (Math.hypot(J.pos.x - P.pos.x, J.pos.z - P.pos.z) > A.maxR) tx = tz = 0; }
  else if (jvOnDeck(P)) { J.auto = 1; J.apV.set(0, 0, 0); J.apY = J.pos.y; }   /* he got on it while it came: it just hovers */
  else { J.callT += dt; if (J.callT > A.warpT) { jvCallWarp(P); return; } J.callUp = Math.max(0, J.callUp - dt);
    let ox = J.pos.x - P.pos.x, oz = J.pos.z - P.pos.z; const od = Math.hypot(ox, oz) || 1; ox /= od; oz /= od;
    const gx = P.pos.x + ox * A.callR, gz = P.pos.z + oz * A.callR, dx = gx - J.pos.x, dz = gz - J.pos.z, d = Math.hypot(dx, dz), sp = Math.min(JV.vF, d * 1.1);
    if (d > .3) { tx = dx / d * sp; tz = dz / d * sp; } const gY = floorBelow(J.pos.x, J.pos.z, J.pos.y + 1.5);
    if (d > A.callFar) ty = Math.max(P.pos.y + A.callH, gY + 6); else if (d > 2.5) ty = Math.max(P.pos.y, gY) + jvRest() + 2; else land = true; hh = J.pos.y - gY - jvRest();
    if (J.callUp > 0) { ty = J.pos.y + 6; land = false; }
    if (d > 4) { const want = Math.atan2(dx, dz); yrT = clamp(Math.atan2(Math.sin(want - J.yaw), Math.cos(want - J.yaw)) * 2.5, -JV.turn, JV.turn); } }
  J.yr += (yrT - J.yr) * Math.min(1, JV.turnIn * dt); J.yaw += J.yr * dt;
  const k = 1 - Math.exp(-JV.acc * dt); J.vel.x += (tx - J.vel.x) * k; J.vel.z += (tz - J.vel.z) * k;
  const vyT = land ? -clamp(hh * 1.5, 1.5, JV.down * .6) : clamp((ty - J.pos.y) * 1.5, -JV.down, JV.up); J.vel.y += (vyT - J.vel.y) * (1 - Math.exp(-JV.vAcc * dt));
  const fx = Math.sin(J.yaw), fz = Math.cos(J.yaw), vf0 = J.vf || 0; J.vf = J.vel.x * fx + J.vel.z * fz; J.vl = J.vel.x * fz - J.vel.z * fx; J.accF += ((J.vf - vf0) / Math.max(dt, 1e-3) - J.accF) * Math.min(1, 8 * dt);
  const b0 = J.bumps || 0; jvMove(dt, J.vel.y > 1, true); if ((J.bumps || 0) > b0 && J.auto === 2) J.callUp = 1.2;
  if (J.state === 'park') { if (J.auto === 2) { J.home = J.pos.clone(); J.homeYaw = J.yaw; J.arrivals = (J.arrivals || 0) + 1; } J.auto = 0; } }
/* the button: AUTO while he flies (left of EXIT), CALL on foot (where EXIT sits) */
function jvAutoBtn() { const J = JETV; if (J.autoEl) return J.autoEl; slDockCss(); const b = document.createElement('div'); b.id = 'slAuto'; b.className = 'sloff'; b.setAttribute('role', 'button');
  b.style.cssText = 'left:0;top:0;display:none';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); jvAutoTap(); }); b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); document.body.appendChild(b); slDockJoin('slAuto'); return (J.autoEl = b); }
function jvAutoTap() { const J = JETV, P = player; if (J.ride) return jvAutoOn(P); return jvCall(P); }
addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !selecting) jvAutoTap(); });
function jvAutoUI() { const J = JETV, b = jvAutoBtn(), P = player; let t = '';
  if (J.ride && !flipMountActive() && J.state === 'fly') t = 'AUTO';
  else if (!J.ride && J.root && J.state !== 'dead' && !selecting && !jvOnDeck(P)) { if (J.auto === 2) t = 'COMING'; else if (J.auto === 1 || J.pos.distanceTo(P.pos) > SLAP.btnFar) t = 'CALL'; }
  if (!t) { slShow(b, 'none'); return; } if (b.dataset.t !== t) { b.dataset.t = t; b.innerHTML = (t === 'AUTO' ? SLICON.auto : SLICON.sleigh) ; b.classList.toggle('coming', t === 'COMING'); b.setAttribute('aria-label', t === 'AUTO' ? 'autopilot' : 'call the sleigh'); } slShow(b, 'flex'); if (slDocked()) { J.autoAt = ''; return; }
  J.autoN = (J.autoN || 0) + 1; if (J.autoN % 15 !== 1 && J.autoAt === t) return; J.autoAt = t; const W = innerWidth, H = innerHeight, vis = e => !!e && e.style.display !== 'none' && e.getBoundingClientRect().width > 0;
  const ex = typeof RIDE_EXIT !== 'undefined' && RIDE_EXIT.el, ws = document.getElementById('wswap'); let x, y;
  if (J.ride && vis(ex)) { const r = ex.getBoundingClientRect(); x = r.left - 56; y = r.top; } else if (vis(ws)) { const r = ws.getBoundingClientRect(); x = r.right - 48; y = r.top + r.height / 2 > H * .45 ? r.top - 96 : r.bottom + 16; } else { x = W - 62; y = H * .3; }
  b.style.left = Math.round(clamp(x, 8, W - 56)) + 'px'; b.style.top = Math.round(clamp(y, 8, H * .62 - 40)) + 'px'; }
// the EXIT button (the right thumb is the elevator now, so the hold cannot also be the way out)
function jvExitBtn() { const J = JETV; if (J.exitEl) return J.exitEl; const b = document.createElement('div'); b.id = 'jvExit'; b.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10M8 10.500l4 4 4-4M5 19h14"/></svg>';
  b.style.cssText = 'position:fixed;right:14px;top:34%;width:56px;height:56px;border-radius:50%;border:2px solid #ffce54;background:rgba(60,8,12,.55);color:#fff4dc;display:none;align-items:center;justify-content:center;font:700 13px ui-monospace,monospace;letter-spacing:1px;z-index:40;touch-action:none;user-select:none;-webkit-user-select:none';
  const go = e => { e.preventDefault(); e.stopPropagation(); if (J.ride) { J.ejWhy = 'button'; jvEject(player, false); } };
  b.addEventListener('pointerdown', go); b.addEventListener('touchstart', e => { e.stopPropagation(); }, { passive: true }); document.body.appendChild(b); J.exitEl = b;
  const r = document.createElement('div'); r.id = 'jvRet'; r.style.cssText = 'position:fixed;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border:2px solid #ffd36a;border-radius:50%;box-shadow:0 0 6px #ffd36a;pointer-events:none;display:none;z-index:39';
  r.innerHTML = '<div style="position:absolute;left:15px;top:15px;width:4px;height:4px;background:#e8242c;border-radius:50%"></div>'; document.body.appendChild(r); J.retEl = r; return b; }
// a clear spot on the street: no block in a 3 m disc up to 3 m
function jvSpot(c, r0, r1, a0 = 0) { for (let r = r0; r <= r1; r += 2) for (let a = 0; a < 6.283; a += .4) { const x = c.x + Math.sin(a + a0) * r, z = c.z + Math.cos(a + a0) * r, b = typeof slpFloor === 'function' ? slpFloor(c) : 0, y = floorBelow(x, z, b + 30); if (y > b + 1) continue; let ok = true;
    const hw = JETV.glb ? 3 : 2.4; for (let dx = -hw; dx <= hw && ok; dx += hw / 2) for (let dz = -hw; dz <= hw && ok; dz += hw / 2) for (const h of [.4, 1.2, 2.2, 3.2]) if (solidAt(_jvA.set(x + dx, y + h, z + dz))) { ok = false; break; }
    if (ok) return new THREE.Vector3(x, y, z); } return null; }
function jvPark(first) { const J = JETV; if (!J.root) return; if (first || !J.home) { const P = player, s = jvSpot(P.pos, J.sb ? 5 : 9, 60, jvNetAng()); J.home = s || P.pos.clone().add(_jvA.set(0, 0, 6)); J.homeYaw = P.yaw || 0; }
  J.pos.copy(J.home); J.pos.y = floorBelow(J.pos.x, J.pos.z, J.pos.y + 2) + jvRest(); J.yaw = J.homeYaw; J.yr = 0; J.pitch = J.bank = 0; J.vel.set(0, 0, 0); J.thr = 0; J.state = 'park'; J.auto = 0; J.root.visible = true; jvOrient(); }
/* (for the vehicle cube, boombox) put the craft here, facing yaw: the new home it comes back to */
function jetSpawn(pos, yaw) { const J = JETV; J.on = true; if (!J.root) jvBuild(); if (J.ride) jvEject(player, false); J.home = pos.clone(); J.homeYaw = yaw || 0; jvPark(false); return J.root; }
function jvOrient() { const J = JETV, o = J.root; o.position.copy(J.pos); o.position.y += J.bobY || 0; o.rotation.order = 'YXZ'; o.rotation.set(-J.pitch, J.yaw, -J.bank - (J.rollT > 0 ? (J.rollDir || 1) * 2 * Math.PI * (1 - J.rollT / JVPAD.rollT) : 0));   /* (2086) + the BARREL ROLL's turn */ o.updateMatrixWorld(true);
  J.fwd.set(0, 0, 1).applyQuaternion(o.quaternion); J.left.set(1, 0, 0).applyQuaternion(o.quaternion); J.up.set(0, 1, 0).applyQuaternion(o.quaternion);
  J.dot = J.up.x * Math.cos(J.yaw) - J.up.z * Math.sin(J.yaw); }   /* up . (the heading's LEFT): > 0 = its left side is down */
// ---- get on / off (the bike's hold + prompt ring for getting ON; EXIT / G for off)
function jvHold(P, dt) { const J = JETV, R = pads.R, keyH = !!(keys.KeyG || LOAD.padHold); if (J.keyLock && !keyH) J.keyLock = false;
  const thumb = !J.ride && R.id !== null && !R.pend && R.trav < .35 && R.t0 > J.armT, held = thumb || (keyH && !J.keyLock);
  J.near = !J.ride && !P.kd && !GF.local && P.grounded && (J.state === 'park' ? J.pos.distanceTo(P.pos) < (J.glb ? SLGM.near : 4) : J.auto === 1 && !!J.seat && J.seat.getWorldPosition(_jvG).distanceTo(P.pos) < 2.6);   /* (c) on the autopilot's deck: by the seat */
  J.offT = Math.max(0, (J.offT || 0) - dt); if (!J.ride && !(J.offT > 0) && J.root && J.state === 'park' && !P.kd && !GF.local && typeof seatLandCheck === 'function' && J.seat && seatLandCheck(P, J.seat.getWorldPosition(new THREE.Vector3()))) { jvBoard(P, false); J.jumpOns = (J.jumpOns || 0) + 1; return; }   /* (1281) JUMP ON (05l): land on the saddle = aboard, no flip */
  if (!J.ride && !(J.offT > 0) && J.root && J.state === 'park' && P.slideT > 0 && !P.kd && !GF.local && Math.hypot(J.pos.x - P.pos.x, J.pos.z - P.pos.z) < (typeof LOAD !== 'undefined' ? LOAD.slideR : 1.6) + .8 && Math.abs(J.pos.y - P.pos.y) < 2 && (typeof rideSlideAhead !== 'function' || rideSlideAhead(P, J.pos.x, J.pos.z))) { J.slideIns = (J.slideIns || 0) + 1; jvBoard(P); return; }   /* (Colin, Dec 10) SLIDE INTO IT = the mount jump (the slide's pickup reach + the jet's size) */
  if ((J.near || J.ride) && held) { J.hold += dt; if (J.hold >= JV.holdT) { J.hold = 0; J.armT = R.id !== null ? R.t0 : performance.now(); J.keyLock = keyH; if (J.ride) { J.ejWhy = 'key'; jvEject(P, false); } else jvBoard(P); } }
  else J.hold = Math.max(0, J.hold - dt * 4); }
function jvPrompt() { const J = JETV, R = pads.R; if (typeof bkP === 'undefined') return; const bk = typeof BIKE !== 'undefined' && (BIKE.near || BIKE.ride); const show = !selecting && !bk && J.near; if (!show) { if (J.promptOn) { J.promptOn = false; bkP.style.display = 'none'; } return; }
  J.promptOn = true; if (bkP.style.display !== 'flex') bkP.style.display = 'flex'; bkP.style.left = (R.ox > 0 ? R.ox : innerWidth * .8) + 'px'; bkP.style.top = (R.oy > 0 ? R.oy : innerHeight * .72) + 'px';
  const h = clamp(J.hold / JV.holdT, 0, 1), u = h > .02 ? h : clamp((performance.now() / 1000 % 2.4) / 1.2, 0, 1); bkPf.setAttribute('stroke-dashoffset', (402.1 * (1 - u)).toFixed(1)); bkPf.style.opacity = h > .02 ? 1 : .35 * (1 - clamp((performance.now() / 1000 % 2.4 - 1.2) / .6, 0, 1)); }
function jvSeatTarget(out) { /* where her ROOT (her feet) goes so her hips land on the saddle; + the flip's .75 drop (05l) */ JETV.seat.getWorldPosition(out); out.y += -JETV.hipH + .75; return out; }
function jvBoard(P, flip = true) { const J = JETV; if (J.ride || !J.root) return; try { if (typeof jvSnd === 'function') jvSnd('board'); } catch (e) {} /* (sound, 05v) the spool-up */ J.auto = 0; J.ride = true; J.hol0 = HOL.on; HOL.on = true; J.state = 'fly'; J.yr = 0; J.near = false; J.camSnap = true; J.camYaw = J.yaw;
  try { const bn = typeof bkBones === 'function' ? bkBones() : null; if (bn && bn.hips && P.grounded) { root.updateMatrixWorld(true); J.hipH = clamp(bn.hips.getWorldPosition(_jvA).y - root.position.y, .6, 1.3); } else if (typeof BIKE !== 'undefined' && BIKE.hipH) J.hipH = clamp(BIKE.hipH, .6, 1.3); /* (1281) a JUMP-ON boards mid-air: keep her standing hip height */ } catch (e) {}
  camEaseStart(camera, 'jet'); flipMountStart(P, jvSeatTarget(_jvA), flip); jvExitBtn().style.display = 'none'; /* (1301) the shared EXIT button (05l rideExitReg) replaces the jet's own ring; jvExitBtn still makes the reticle */ J.cy = J.yaw; J.cpch = -.12; J.locks.length = 0; J.skipRel = pads.R.id !== null; J.held = false; try { sfxSet('clang', .35, .7, .8); } catch (e) {} }
function jvEject(P, crash) { const J = JETV; if (!J.ride) return; try { if (typeof jvSnd === 'function') jvSnd('off'); } catch (e) {} /* (sound, 05v) the spool-down */ const low = J.onGround && !crash && !P.kd; J.ride = false; J.offT = .8; flipMountStop(); camEaseStart(camera, 'jet'); HOL.on = J.hol0; J.hold = 0; J.ejects += crash ? 0 : 1; if (J.exitEl) J.exitEl.style.display = 'none'; if (J.retEl) J.retEl.style.display = 'none'; J.held = false; J.locks.length = 0;
  J.seat.getWorldPosition(_jvA); P.pos.copy(_jvA); P.pos.y += 1.2; P.vel.copy(J.vel).multiplyScalar(J.ejWhy === 'jump' ? .9 : .5); P.vel.y = Math.max(P.vel.y, crash ? 9 : J.ejWhy === 'jump' ? 7 : 8); if (J.ejWhy === 'jump') { const sx = Math.cos(J.yaw), sz = -Math.sin(J.yaw); P.pos.x += sx * .8; P.pos.z += sz * .8; P.vel.x += sx * 3.5; P.vel.z += sz * 3.5; }   /* (1305 stuck float) a double-tap jump-off clears the jet's SIDE: straight up she came down ON the riderless jet and hung on its hull */ /* (1299) a double-tap jump-off keeps the jet's momentum */ P.grounded = false; P.air = .01;
  try { JET.fuel = JET.max; } catch (e) {} camYaw = J.yaw; P.yaw = J.yaw; root.rotation.set(0, P.yaw, 0); /* (1301) no quaternion.setFromEuler: it flipped the Euler to (180, 180 - yaw, 180) past 90 deg of yaw and she ran sideways after the jet (05l resetOnFoot) */ if (model) { model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); }
  try { if (typeof resetOnFoot === 'function') resetOnFoot(P, J.yaw); } catch (e) {} if (low && J.ejWhy !== 'place') { P.pos.y -= 1.6; jvHop(P) || (P.pos.y += 1.6); } J.hopDue = !low && !crash && J.ejWhy === 'button'; J.ejWhy = ''; /* (1301) the shared clean on-foot state (05l); the reason is used up (a later EXIT kept the double tap's momentum) */
  try { sfxSet('whoosh', .5, .8, .9); } catch (e) {} }
/* OFF AND CLEAR OF IT (Dec 24): on the ground he used to come down in the middle of it, and the fortress folded open round him and the camera. Now he leaps to a free place beside it (the side
   nearer to the camera's open view first, then behind, then ahead), past the reach of its walls, and looks on in the same direction */
const JVHOP = { t: .6, h: 1.5, side: 4.7, back: 4.6, foot: [3.9, 3] };
const _jhA = new THREE.Vector3(), _jhB = new THREE.Vector3();
function jvHop(P) { const J = JETV, s = Math.sin(J.yaw), c = Math.cos(J.yaw), base = J.pos.y - jvRest(), cs = Math.sin(camYaw), cc = Math.cos(camYaw); let best = null, bs = 1e9; const nd = J.noDeck; J.noDeck = 1;
  for (const [k, lx, lz] of [[0, -JVHOP.side, .3], [0, JVHOP.side, .3], [1, 0, -JVHOP.back], [2, 0, JVHOP.back + .6]]) { const x = J.pos.x + lx * c + lz * s, z = J.pos.z - lx * s + lz * c, y = floorBelow(x, z, base + 1.2); let bad = k + Math.abs(y - base) * 2; if (Math.abs(y - base) > 1.2) bad += 30;
    for (const h of [.5, 1.2, 1.8]) for (const [ox, oz] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]]) if (solidAt(_jhB.set(x + ox, y + h, z + oz))) bad += 10;
    for (let d = 1.5; d < 9; d += 1.5) { const X = x - cs * d, Z = z - cc * d, dx = X - J.pos.x, dz = Z - J.pos.z; if (solidAt(_jhB.set(X, y + 1.6 + d * .4, Z))) bad += 1.5; if (Math.abs(dx * c - dz * s) < JVHOP.foot[0] && Math.abs(dx * s + dz * c) < JVHOP.foot[1]) bad += 1.5; }   /* the camera's way back from there */
    if (bad < bs) { bs = bad; best = [x, y, z]; } }
  J.noDeck = nd; if (bs >= 10) return false; J.hop = { a: P.pos.clone(), b: new THREE.Vector3(best[0], best[1] + .02, best[2]), t: 0 }; J.hops = (J.hops || 0) + 1; return true; }
function jvHopTick(P, dt) { if (JETV.hopDue && (JETV.ride || JETV.auto)) JETV.hopDue = false; if (JETV.hopDue && JETV.state === 'park') { JETV.hopDue = false; if (!P.kd && jvOnDeck(P)) jvHop(P); }   /* off in the air: he rides the deck down and leaps off when it stands */
  const H = JETV.hop; if (!H) return; if (JETV.ride || P.kd || P.down || GF.local) { JETV.hop = null; return; } H.t += dt; const u = Math.min(1, H.t / JVHOP.t), top = JVHOP.h * 4; P.pos.lerpVectors(H.a, H.b, u); P.pos.y += top * u * (1 - u);
  if (u >= 1) { JETV.hop = null; P.vel.set(0, 0, 0); return; } P.vel.set(0, (H.b.y - H.a.y + top * (1 - 2 * u)) / JVHOP.t, 0); P.grounded = false; P.air = Math.max(P.air || 0, .01); }
/* somebody else's reasons: he fell off it, he stands in the way of its walls */
const jvInFoot = P => { const J = JETV, dx = P.pos.x - J.pos.x, dz = P.pos.z - J.pos.z, s = Math.sin(J.yaw), c = Math.cos(J.yaw); return Math.abs(dx * c - dz * s) < JVHOP.foot[0] && Math.abs(dx * s + dz * c) < JVHOP.foot[1] && Math.abs(P.pos.y - J.pos.y) < 3; };
function jvCrash(why) { const J = JETV; if (J.state === 'dead') return; J.crashes++; J.auto = 0; const p = J.pos.clone(), rode = J.ride; J.whyLast = why;
  if (rode) jvEject(player, true); J.state = 'dead'; J.deadAt = performance.now(); J.root.visible = false;
  if (rode) player.grace = Math.max(player.grace || 0, .3); try { explode(p, 3, 1.4, 1, false, 'boom'); } catch (e) {} try { netBoom(p, 3, 1.4, 'boom'); } catch (e) {}
  for (let i = 0; i < 18; i++) spawnDebris(p.x + rand(-1, 1), p.y + rand(-.5, .5), p.z + rand(-1, 1), J.vel.x * .3 + rand(-7, 7), rand(3, 9), J.vel.z * .3 + rand(-7, 7), i % 3 ? 0xb3121b : 0xd8a030, rand(.1, .35), rand(2, 3.5), 10);
  shk('big', .4); }
// ---- flight (a hover craft: it goes where the sticks say, not always forward)
function jvLocal(lx, ly, lz, out) { const J = JETV, s = Math.sin(J.yaw), c = Math.cos(J.yaw); return out.set(J.pos.x + c * lx + s * lz, J.pos.y + ly, J.pos.z - s * lx + c * lz); }   /* yaw-only frame (the collision probes) */
function jvHit() { const J = JETV, G = J.glb ? SLGM.probes : SLGM.probes0; for (const [x, y, z] of G.hull) if (solidAt(jvLocal(x, y, z, _jvC))) return true;
  return J.ride && solidAt(jvLocal(G.head[0], G.head[1], G.head[2], _jvC)); }
/* SCHEME C, the WAVE RUNNER (his: "operate just like the character: the right stick turns the camera and the left stick controls the direction it's flying ...
   swooping, like snowboarding in the air"): the left stick is a direction RELATIVE TO THE CAMERA, like her run; the craft CARVES its nose toward it (a capped
   turn rate + inertia, so it swoops; the bank comes off that turn rate), runs along its nose, and glides on when the stick is let go (JV.glide). The right pad
   is on foot's: sideways turns the camera (CTRL's rate), held still = RISE, pushed up = FIRE (no rise while firing), pulled down = DESCEND. Neither: it
   sinks to JV.cruiseH over the ground (JET IDLE: SINK) or holds its height (HOLD). Firing the NOSE guns yaws it onto the camera's aim. */
function jvFlyC(dt, I, pil) { const J = JETV, cf = _jvF.set(Math.sin(J.cy), 0, Math.cos(J.cy)), wx = pil ? I.wx || 0 : 0, wy = pil ? I.wy || 0 : 0, m = Math.min(1, Math.hypot(wx, wy));
  const wish = _jvU.set(-cf.z * wx + cf.x * wy, 0, cf.x * wx + cf.z * wy);   /* camR * x + camF * y (her run's frame) */
  let yawT = null; if (pil && I.fire && JV.guns === 0) yawT = J.cy; else if (m > .12) yawT = Math.atan2(wish.x, wish.z);
  const err = yawT == null ? 0 : Math.atan2(Math.sin(yawT - J.yaw), Math.cos(yawT - J.yaw)), yrT = clamp(err * 3.2, -JV.carve, JV.carve); J.dY = clamp(yrT / JV.carve, -1, 1);
  J.yr += (yrT - J.yr) * Math.min(1, JV.turnIn * dt); J.yaw += J.yr * dt;
  const fx = Math.sin(J.yaw), fz = Math.cos(J.yaw), al = Math.max(0, Math.cos(err)), sp = JV.vF * m;
  const tx = fx * sp * (.25 + .75 * al) * .8 + wish.x * JV.vF * .2, tz = fz * sp * (.25 + .75 * al) * .8 + wish.z * JV.vF * .2, k = 1 - Math.exp(-(m > .12 ? JV.acc : JV.glide) * dt);
  const vf0 = J.vel.x * fx + J.vel.z * fz; J.vel.x += (tx - J.vel.x) * k; J.vel.z += (tz - J.vel.z) * k;
  const lx = fz, lz = -fx, vf = J.vel.x * fx + J.vel.z * fz; J.accF = J.accF + ((vf - vf0) / Math.max(dt, 1e-3) - J.accF) * Math.min(1, 8 * dt); J.vf = vf; J.vl = J.vel.x * lx + J.vel.z * lz;
  const h = J.pos.y - floorBelow(J.pos.x, J.pos.z, J.pos.y + 1.5), idle = JV.idleHold ? 0 : -JV.sink * clamp((h - JV.cruiseH) / 2, 0, 1);
  return pil && I.lift ? JV.up : pil && I.down ? -JV.down : pil ? idle : -JV.sink; }
/* SCHEME D, STRAFE (his, after C: "left stick left and right just slides left and right ... down goes back, up goes forward. You shoot with the right stick
   holding up. Hold the middle and it goes higher, hold down and it goes down. If you start shooting by holding up and then bring your finger down, it tilts
   downward and actually shoots down"): the craft FACES the camera's yaw (eased, like her aiming stance); the left stick moves it in that frame (up forward,
   down back, sideways a strafe that banks into the slide); C's glide. Right pad: sideways turns the camera; HELD in the middle = rise, HELD down = descend;
   pushed UP = fire -- and a hold that STARTED up stays the trigger: sliding the thumb down then PITCHES THE AIM (level .. JV.aimMin, ~-60 deg) instead of
   descending: the camera tilts with it (the reticle = where it hits), the nose dips, the guns follow; let go = it levels out.
   JET LIFT: FLAP (off by default): no hold-to-rise -- it floats down slowly and each TAP in the middle of the pad is a lift bump; the pad is all aim / fire. */
function jvVyD(I) { const J = JETV, h = J.pos.y - floorBelow(J.pos.x, J.pos.z, J.pos.y + 1.5);
  if (JV.flap) return -1.2; if (I.lift) return JV.up; if (I.down) return -JV.down; return JV.idleHold ? 0 : -JV.sink * clamp((h - JV.cruiseH) / 2, 0, 1); }
function jvFly(dt, I) { const J = JETV, pil = J.ride && !flipMountActive();
  if (I.mode === 2 && J.ride) { const vyT = jvFlyC(dt, I, pil); J.vel.y += (vyT - J.vel.y) * (1 - Math.exp(-JV.vAcc * dt)); return jvMove(dt, pil && I.lift, pil); }
  const mx = pil ? I.mx : 0, my = pil ? I.my : 0, sx = pil ? I.sx : 0, lift = pil && I.lift, down = pil && I.down;
  const yrT = pil && (I.mode === 1 || I.mode === 3) ? clamp(Math.atan2(Math.sin(J.cy - J.yaw), Math.cos(J.cy - J.yaw)) * 4, -JV.turn * 1.5, JV.turn * 1.5) : -mx * JV.turn;   /* B: it turns to face the camera */
  J.yr += (yrT - J.yr) * Math.min(1, JV.turnIn * dt); J.yaw += J.yr * dt;   /* A: stick left (mx < 0) -> yaw grows = toward its LEFT */
  const fx = Math.sin(J.yaw), fz = Math.cos(J.yaw), lx = fz, lz = -fx; let vf = J.vel.x * fx + J.vel.z * fz, vl = J.vel.x * lx + J.vel.z * lz;
  const k = 1 - Math.exp(-(I.mode === 3 && Math.abs(my) < .12 && Math.abs(sx) < .12 ? JV.glide : JV.acc) * dt), vf0 = vf;   /* D glides on like C when the stick is let go */ vf += ((my >= 0 ? my * JV.vF : my * JV.vB) - vf) * k; vl += (-sx * JV.vS - vl) * k; J.accF = J.accF + ((vf - vf0) / Math.max(dt, 1e-3) - J.accF) * Math.min(1, 8 * dt);
  J.vel.x = fx * vf + lx * vl; J.vel.z = fz * vf + lz * vl; J.vf = vf; J.vl = vl;
  const vyT = I.mode === 3 && pil ? jvVyD(I) : lift ? JV.up : down ? -JV.down : pil && I.mode === 1 ? clamp(vf * Math.sin(J.cpch) * 1.1, -JV.down, JV.up) : -JV.sink;   /* B: fly where it looks; stopped, it holds its height */
  J.vel.y += (vyT - J.vel.y) * (1 - Math.exp(-JV.vAcc * dt)); return jvMove(dt, lift, pil); }
function jvMove(dt, lift, pil) { const J = JETV;
  const n = Math.max(1, Math.ceil(J.vel.length() * dt / .45)), h = dt / n, stuck = jvHit();   /* (santa) already touching a block (a park spot, a model swap): it can still fly out */
  if (stuck) J.stucks = (J.stucks || 0) + 1;
  for (let s = 0; s < n; s++) for (const ax of ['x', 'z', 'y']) { const d = J.vel[ax] * h; if (!d) continue; J.pos[ax] += d;
    if (!stuck && jvHit()) { J.pos[ax] -= d; if (Math.abs(J.vel[ax]) > JV.crashV) { jvCrash('block'); return; } J.vel[ax] *= -.25; J.bumps = (J.bumps || 0) + 1; } }
  const g = floorBelow(J.pos.x, J.pos.z, J.pos.y + 1.5), lo = g + jvRest(); J.onGround = J.pos.y <= lo + .02;
  if (J.pos.y < lo) { if (J.vel.y < -JV.crashV) { jvCrash('ground'); return; } J.pos.y = lo; if (J.vel.y < 0) J.vel.y = 0; }
  const roof = typeof slpRoof === 'function' ? slpRoof() : 170;   /* 12ph: inside a place its own */ if (J.pos.y > roof) { J.pos.y = roof; J.vel.y = Math.min(J.vel.y, 0); }
  J.speed = Math.hypot(J.vel.x, J.vel.z); if (!J.ride && J.onGround && J.speed < .6) { J.state = 'park'; J.vel.set(0, 0, 0); }
  J.thr = lift ? 1 : pil ? .35 + .35 * Math.min(1, J.speed / JV.vF) : J.onGround ? 0 : .15; }
// the springs: every joint swings onto its target with a little overshoot (JV.jK stiffness, JV.jZ damping ratio)
function jvSpr(s, tgt, dt, k, z) { const c = 2 * Math.sqrt(k) * z, n = dt > .02 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { s.v += (k * (tgt - s.x) - c * s.v) * h; s.x += s.v * h; } return s.x; }
/* JET FEEL = PLUTOPIA (his ship, read from images/reference/plutopia): the joints answer the STICK (a demand, smoothed 5 /s) before the craft has moved --
   "answers a stick with a lean before it answers with motion" -- mixed with what it is actually doing; the nozzle on the INSIDE of a turn swings OUT
   (yawOut); climbing swings the nozzles further down, running forward swings them back (pitchTilt, over-corrected under the hull); hovering, they BREATHE
   (a slow sway); every flame lengthens with its demand and shivers; the flank ATTITUDE jets fire on a strafe / turn. SLICE 1 = the 1241 velocity-only joints. */
function jvJoints(dt) { const J = JETV, S = J.sp, T = J.jt, I = J.inp, pil = J.ride && !flipMountActive(), rise = clamp(J.vel.y / JV.up, -1, 1), fN = clamp(J.vf / JV.vF, -1, 1), sN = clamp(-J.vl / JV.vS, -1, 1), tN = clamp(J.yr / JV.turn, -1, 1), t = J.t || 0;
  const sm = J.sm || (J.sm = { fwd: 0, str: 0, yaw: 0, up: 0 }), k5 = Math.min(1, 5 * dt);
  const dF = pil ? clamp(I.my, -1, 1) : 0, dS = pil ? clamp(I.sx, -1, 1) : 0, dY = pil ? (I.mode === 2 ? (J.dY || 0) : I.mode ? clamp(Math.atan2(Math.sin(J.cy - J.yaw), Math.cos(J.cy - J.yaw)) * 2, -1, 1) : clamp(-I.mx, -1, 1)) : 0, dU = pil ? (I.lift ? 1 : I.down ? -1 : 0) : 0;
  sm.fwd += (dF - sm.fwd) * k5; sm.str += (dS - sm.str) * k5; sm.yaw += (dY - sm.yaw) * k5; sm.up += (dU - sm.up) * k5;
  const pl = !!JV.feel, mF = pl ? .55 * sm.fwd + .45 * fN : fN, mS = pl ? .55 * sm.str + .45 * sN : sN, mY = pl ? .55 * sm.yaw + .45 * tN : tN, mU = pl ? .5 * sm.up + .5 * rise : rise;
  J.bobY = !J.onGround && J.state === 'fly' ? Math.sin(t * 2.1) * .07 * (1 - Math.min(1, J.speed / 5)) : 0;   /* a soft hover bob when it idles in the air */
  J.bank = jvSpr(S.bank, clamp(J.yr * .42 + J.vl * .03, -.6, .6), dt, 40, .7);   /* into the turn (left turn: left side down) + into the strafe */
  J.pitch = jvSpr(S.pitch, clamp(-J.accF * .025 - J.vf * .006 + J.vel.y * .015, -.35, .3) + (JV.ctl3 === 3 && J.ride ? (J.aimP || 0) * .8 : 0), dt, 40, .7);   /* D: the nose dips with the aim */   /* nose dips as it speeds up, lifts as it climbs */
  const flare = mU > 0 ? .3 * mU : .45 * mU, spl = Math.max(mU, 0) * .15, K = JV.jK, Z = JV.jZ, br = pl && !J.onGround ? Math.sin(t * .7) * .05 * (1 - Math.min(1, J.speed / 6)) : 0;
  T.armL.rotation.z = jvSpr(S.armL, flare + J.bank * .45 + br * .6, dt, K, Z); T.armR.rotation.z = jvSpr(S.armR, -flare + J.bank * .45 - br * .6, dt, K, Z);   /* flare up / droop, and hold the pods nearer level than the hull */
  const tilt = mF * (pl ? .85 : .75) - (pl ? Math.max(0, mU) * .12 : 0);   /* nozzles back = forward thrust (over-corrected); a climb swings them further down */
  T.podL.rotation.x = -Math.PI / 2 + jvSpr(S.podL, tilt - mY * .35 + br, dt, K, Z); T.podR.rotation.x = -Math.PI / 2 + jvSpr(S.podR, tilt + mY * .35 + br, dt, K, Z);   /* split on a turn */
  const yo = pl ? .62 : 0;   /* yawOut: turning left (mY > 0) swings the LEFT nozzle out (+X), turning right the RIGHT one (-X) */
  T.gimL.rotation.z = jvSpr(S.gimL, mS * .55 + spl + Math.max(0, mY) * yo * .5, dt, K, Z); T.gimR.rotation.z = jvSpr(S.gimR, mS * .55 - spl - Math.max(0, -mY) * yo * .5, dt, K, Z);   /* swivel to strafe; splay out on the rise */
  T.tail.rotation.y = jvSpr(S.tail, -mY * .5, dt, K, Z);
  const dead = J.state === 'dead', on = (f, want) => { const u = f.material.uniforms; u.uK.value += (want - u.uK.value) * Math.min(1, 9 * dt); u.uT.value = t; f.visible = !dead && u.uK.value > .02;
    f.scale.z = f.userData.len * (.45 + .55 * u.uK.value) * (1 + Math.sin(t * 23 + f.id) * .07); };
  const main = J.thr; on(T.podL.userData.flame, main); on(T.podR.userData.flame, main); on(T.podT.userData.flame, T.podT.userData.off ? 0 : pil ? clamp(.25 + Math.abs(mF), 0, 1) : J.onGround ? 0 : .15);
  on(T.sjL, pl && pil ? clamp(Math.max(0, mS) + Math.max(0, -mY), 0, 1) : 0); on(T.sjR, pl && pil ? clamp(Math.max(0, -mS) + Math.max(0, mY), 0, 1) : 0);   /* a jet pushes the way it is NOT pointing */
  if (J.thr > .3 && Math.random() < .5) for (const p of [T.podL.userData.flame, T.podR.userData.flame]) { p.updateMatrixWorld(true); p.getWorldPosition(_jvA); _jvB.set(0, 0, -1).transformDirection(p.matrixWorld);
    puff(_jvA.addScaledVector(_jvB, .45).clone(), _jvB.clone().multiplyScalar(3 + 3 * J.thr), .12, .14, .4, 0xfff0c0, 0xff8a30, true, 1, 2); } }
const _jvD = new THREE.Vector3(), _jvO = new THREE.Vector3();
function jvCamDir(out) { const J = JETV, c = Math.cos(J.cpch); return out.set(Math.sin(J.cy) * c, Math.sin(J.cpch), Math.cos(J.cy) * c); }
function jvLockMarks() { const J = JETV; if (J.marks) return J.marks; J.marks = []; for (let i = 0; i <= JV.msN; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.55, .7, 24), new THREE.MeshBasicMaterial({ color: i < JV.msN ? 0xe8242c : 0xffd36a, toneMapped: false, transparent: true, opacity: .9, depthTest: false, side: THREE.DoubleSide }));
    m.renderOrder = 9; m.visible = false; scene.add(m); J.marks.push(m); } return J.marks; }
function jvLock(dt, I) { const J = JETV, mk = jvLockMarks(); let show = J.ride && I.mode === 1 && J.held;
  if (show) { _jvO.copy(camera.position); jvCamDir(_jvD); let T = []; try { T = homingTargets(_jvO, _jvD, JV.lockCone, JV.lockR); } catch (e) {}
    J.locks = J.locks.filter(t => homingLive(t)); const c = T.find(t => !J.locks.some(l => l.ref === t.ref));
    if (c && J.locks.length < JV.msN) { if (!J.lockC || J.lockC.ref !== c.ref) { J.lockC = c; J.lockP = 0; } J.lockP += dt; if (J.lockP >= JV.lockT) { J.locks.push(c); J.lockC = null; J.lockP = 0; try { sfxSet('clang', .25, 1.9, 2.1); } catch (e) {} } }
    else { J.lockC = null; J.lockP = 0; } }
  for (let i = 0; i <= JV.msN; i++) { const m = mk[i], t = i < JV.msN ? J.locks[i] : J.lockC; m.visible = !!(show && t); if (!m.visible) continue; m.position.copy(homingPos(t)); m.quaternion.copy(camera.quaternion);
    m.scale.setScalar(i < JV.msN ? 1 + .1 * Math.sin(J.t * 10 + i) : 2.2 - 1.2 * clamp(J.lockP / JV.lockT, 0, 1)); }
  if (I.release && J.ride && I.mode === 1) jvMissiles(); }
function jvMissiles() { const J = JETV; if (J.msT > 0 || flipMountActive()) return; J.msT = JV.msCd; J.volleys++; const L = J.locks.slice(); J.locks.length = 0; J.lockC = null; jvCamDir(_jvD);
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(_jvD, up).normalize();
  for (let i = 0; i < JV.msN; i++) { const pd = i % 2 ? J.jt.podR : J.jt.podL, from = pd.getWorldPosition(new THREE.Vector3()).addScaledVector(_jvD, .8), a = (i / JV.msN) * Math.PI * 2 + .4;
    const dir = _jvD.clone().addScaledVector(side, Math.cos(a) * .14).addScaledVector(up, .08 + Math.sin(a) * .08).normalize();
    try { const m = new THREE.Group(); m.add(new THREE.Mesh(rocketGeo, homingMat), new THREE.Mesh(noseGeo, noseMat)); m.scale.setScalar(.6); m.position.copy(from); m.lookAt(from.clone().add(dir)); scene.add(m);
      rockets.push({ m, v: dir.multiplyScalar(HOMING.v0 + J.speed), age: 0, launch: .3, hm: true, tgt: L.length ? L[i % L.length] : null, rel: false, aim: _jvD.clone(), ph: rand(0, 6.28), kind: 'homing' }); J.shots++; } catch (e) { if (!J.msErr) { J.msErr = 1; console.warn('jet missiles', e); } } }
  try { sfxLaunch(); } catch (e) {} J.lastVolley = L.length; }
/* BOMB DROP (his: "grenade button = BOMB DROP"): while she rides, the grenade button (or B) is the bomb bay (it never throws a grenade then). A bomb leaves
   the hull with the craft's velocity and falls (18 m/s2); it goes off on the street, a block, or within 1.6 m of a robot (03 explode, JV.bombR / bombP;
   the rider is never hurt by her own bomb). A ring on the ground marks where the next one lands. JV.bombCd s apart. */
/* (d) SANTA's BOMBS (DESIGN.md: "ornament / milk bombs on monsters, presents on safe houses"): the bay drops a glass Christmas ORNAMENT (a bauble in a
   cycling colour: glitter + glass shards when it goes) or a MILK JUG (the grenade's jug mesh, 09j: its glass + milk splash and burning puddle), by SLBOMB.kind:
   MIX (default: they alternate) / ORNAMENTS / MILK. Both keep the jet bomb's blast (03 explode: monsters + blocks, JV.bombR / bombP). They leave lane D's
   `drop` empty (under the body); the ring on the ground = where the next one lands, gold for an ornament, white for milk. Presents use this same drop later. */
const SLBOMB = { kind: 2, n: 0, cols: [0xd8121b, 0x1f8a3a, 0xd8a030, 0x2a5ad8, 0xb8bcc8], glitter: 16, shards: 12, milkS: 2.6, ornR: .26 };
try { const v = localStorage.getItem('santa.sleighbomb'); if (v !== null && isFinite(+v)) SLBOMB.kind = Math.max(0, Math.min(2, +v | 0)); } catch (e) {}
function slbNext() { if (SLBOMB.gift) return 'gift'; return SLBOMB.kind === 2 ? (SLBOMB.n % 2 ? 'milk' : 'orn') : SLBOMB.kind === 1 ? 'milk' : 'orn'; }
/* (delivery 2, 12w) the THIRD DROP: a PRESENT. The GIFT / BOMB chip by the grenade button (or P) switches the bay; a present tumbles down on the same
   ballistic arc (the ring marks it, red), never explodes, and on its first touch asks 12w dvLand whether it hit a safe house (chimney ring / roof /
   doorstep = DELIVERED, it vanishes in confetti); otherwise it bounces once and sits there for DELIVER.sitT s. */
function slbGiftMesh() { const m = new THREE.Group(), pal = [0xd8121b, 0x1f8a3a, 0x2a5ad8, 0xf2f2f2, 0x8b3fc9], c = pal[(SLBOMB.gn = (SLBOMB.gn || 0) + 1) % pal.length], rib = c === 0xf2f2f2 ? 0xd8121b : 0xffd36a;
  const box = new THREE.Mesh(new THREE.BoxGeometry(.44, .38, .44), new THREE.MeshStandardMaterial({ color: c, roughness: .6 })), rm = new THREE.MeshStandardMaterial({ color: rib, roughness: .35, metalness: .4 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(.46, .4, .08), rm), r2 = new THREE.Mesh(new THREE.BoxGeometry(.08, .4, .46), rm); box.castShadow = true; m.add(box, r1, r2);
  for (const sg of [1, -1]) { const bw = new THREE.Mesh(new THREE.TorusGeometry(.075, .025, 6, 12), rm); bw.position.set(sg * .07, .24, 0); bw.rotation.set(0, Math.PI / 2, sg * .6); m.add(bw); } return m; }
function slbMesh(kind) { if (kind === 'gift') return slbGiftMesh(); const m = new THREE.Group();
  if (kind === 'milk') { const j = new THREE.Mesh(nadeGeo, nadeMat); j.scale.setScalar(SLBOMB.milkS); j.castShadow = true; m.add(j); return m; }
  const r = SLBOMB.ornR, ball = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd8121b, roughness: .18, metalness: .65 }));
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a030, roughness: .3, metalness: .85 }), cap = new THREE.Mesh(new THREE.CylinderGeometry(r * .3, r * .34, r * .32, 10), gold); cap.position.y = r * 1.02;
  const loop = new THREE.Mesh(new THREE.TorusGeometry(r * .16, r * .05, 6, 12), gold); loop.position.y = r * 1.3;
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.005, r * .06, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffe9a8, toneMapped: false })); band.rotation.x = Math.PI / 2;
  ball.castShadow = true; m.add(ball, cap, loop, band); m.userData.ball = ball; return m; }
function jvDropPt(out) { const J = JETV; if (J.glb && J.drop) { J.root.updateMatrixWorld(true); return J.drop.getWorldPosition(out); } return out.copy(J.pos).add(_jvB.set(0, -.45, 0)); }
function jvBombDrop() { const J = JETV; if (!J.ride || flipMountActive() || J.bombT > 0) return false; J.bombT = JV.bombCd; J.drops++;
  const kind = slbNext(); if (kind !== 'gift') SLBOMB.n++; else J.gifts = (J.gifts || 0) + 1; let b = J.bombs.find(x => !x.live && !(x.sitT > 0) && x.kind === kind); if (!b) { const m = slbMesh(kind); scene.add(m); b = { m, v: new THREE.Vector3(), live: false, kind }; J.bombs.push(b); }
  if (kind === 'orn') { b.col = SLBOMB.cols[(SLBOMB.n >> 1) % SLBOMB.cols.length]; b.m.userData.ball.material.color.setHex(b.col); }
  b.live = true; b.age = 0; b.bnc = 0; b.sitT = 0; b.m.visible = true; jvDropPt(b.m.position); b.m.rotation.set(rand(-.3, .3), rand(0, 6.28), 0); b.v.copy(J.vel).add(_jvA.set(0, -2, 0)); slnDropSend(b); try { sfxSet('clang', .3, .5, .6); } catch (e) {} try { if (typeof jvSnd === 'function') jvSnd('bomb'); } catch (e) {} /* (sound, 05v) the whistle */ return true; }
function slbBoom(p, b) { if (b.kind === 'milk') { try { if (typeof jugShatter === 'function') jugShatter(p.clone()); } catch (e) {} return; }
  try { for (let i = 0; i < SLBOMB.shards; i++) spawnDebris(p.x, p.y + .2, p.z, rand(-6, 6), rand(3, 8), rand(-6, 6), i % 3 ? b.col : 0xd8a030, rand(.04, .1), rand(.7, 1.3), 14);
    for (let i = 0; i < SLBOMB.glitter; i++) puff(p.clone(), new THREE.Vector3(rand(-1, 1), rand(.3, 1.6), rand(-1, 1)).multiplyScalar(rand(3, 7)), rand(.12, .25), .1, .7, i % 2 ? 0xfff2c0 : b.col, 0xffffff, true, 1, 3);
    sfxSet('imp_glass', .6, 1.1, 1.3, p); } catch (e) {} }
function jvBombs(dt) { const J = JETV; J.bombT -= dt;
  for (const b of J.bombs) { if (b.sitT > 0) { b.sitT -= dt; if (b.sitT <= 0) b.m.visible = false; } if (!b.live) continue; b.age += dt; b.v.y -= 18 * dt; const p = b.m.position; p.addScaledVector(b.v, dt); if (typeof NADE_EXACT !== 'undefined' && NADE_EXACT.on) p.y += 9 * dt * dt; /* (05 NADE EXACT) the exact drop: lands on its ring at any fps */ b.m.rotation.x += dt * (b.kind === 'milk' ? 6 : 2.5); let hit = b.age > 8;
    if (!hit) hit = solidAt(p) || p.y <= floorBelow(p.x, p.z, p.y + 1) + .15; if (!hit) { try { hit = homingTargets(p, _jvD.set(0, -1, 0), Math.PI, 1.6).length > 0; } catch (e) {} }
    if (hit && b.kind === 'gift') { hit = false; let dv = false; if (!b.bnc) try { dv = typeof dvLand === 'function' && dvLand(p.clone(), 'drop', b); } catch (e) {}
      if (dv) { b.live = false; b.m.visible = false; continue; } if (!b.bnc && b.age < 8) { b.bnc = 1; p.y = Math.max(p.y, floorBelow(p.x, p.z, p.y + 1) + .2); b.v.set(b.v.x * .4, Math.abs(b.v.y) * .3 + 1.5, b.v.z * .4); try { sfxSet('crate_open', .3, 1.2, 1.4, p); } catch (e) {} continue; }
      b.live = false; b.sitT = typeof DELIVER !== 'undefined' ? DELIVER.sitT : 20; p.y = floorBelow(p.x, p.z, p.y + 1) + .19; b.m.rotation.set(0, b.m.rotation.y, 0); J.sat = (J.sat || 0) + 1; continue; }
    if (hit) { b.live = false; b.m.visible = false; J.booms++; if (J.ride || J.pos.distanceTo(player.pos) < JV.bombR + 2) player.grace = Math.max(player.grace || 0, .15); try { explode(p.clone(), JV.bombR, JV.bombP, 1, false, 'boom'); } catch (e) {} slbBoom(p, b);   /* (her own bomb: her damage grace, not NET.noHurt -- that one turns ALL the damage off) */ try { netBoom(p.clone(), JV.bombR, JV.bombP, 'boom'); } catch (e) {} shk('misc', .25); } }
  if (!J.mark) { J.mark = new THREE.Mesh(new THREE.RingGeometry(.7, .9, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd36a, toneMapped: false, transparent: true, opacity: .7, depthWrite: false })); J.mark.renderOrder = 8; scene.add(J.mark); }
  if (!J.ride || flipMountActive() || J.onGround) { J.mark.visible = false; J.markN = 0; return; } J.markN = (J.markN || 0) + 1; if (J.markN % 3 !== 1) { J.mark.position.x += J.vel.x * dt; J.mark.position.z += J.vel.z * dt; return; }   /* (speed) worked out every third frame, carried along between */
  J.mark.visible = false; { const nk = slbNext(); J.mark.material.color.setHex(nk === 'gift' ? 0xff4a5a : nk === 'milk' ? 0xfff6e8 : 0xffd36a); }
  jvDropPt(_jvA); _jvC.copy(J.vel).add(_jvB.set(0, -2, 0));   /* where a bomb dropped now would land */
  for (let i = 0; i < 80; i++) { _jvC.y -= 18 * .04; _jvA.addScaledVector(_jvC, .04); const g = floorBelow(_jvA.x, _jvA.z, _jvA.y + 1); if (_jvA.y <= g + .15 || solidAt(_jvA)) { J.mark.position.set(_jvA.x, Math.max(g, _jvA.y - .1) + .06, _jvA.z); J.mark.visible = true; break; } } }
function slbGiftSet(on) { SLBOMB.gift = !!on; try { sfxSet('ui', .35, on ? 1.3 : 1, on ? 1.4 : 1.1); } catch (e) {} const c = slbChip(); c.innerHTML = SLBOMB.gift ? SLICON.gift : SLICON.bomb; c.classList.toggle('gift', SLBOMB.gift); c.setAttribute('aria-label', SLBOMB.gift ? 'dropping presents' : 'dropping bombs'); }
function slbChip() { if (SLBOMB.chip) return SLBOMB.chip; slDockCss(); const c = document.createElement('div'); c.id = 'slGift'; c.setAttribute('role', 'button'); c.setAttribute('aria-label', 'dropping bombs'); c.innerHTML = SLICON.bomb;
  c.style.cssText = 'left:0;top:0;display:none';
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); slbGiftSet(!SLBOMB.gift); }); c.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); document.body.appendChild(c); return (SLBOMB.chip = c); }
/* (Dec 20) the GIFT / BOMB switch: a small glass button (the bomb button's look, a present / bomb line icon) just LEFT of the grenade button, centred on it
   (above-left ran into the minimap in landscape) */
function slbChipTick() { const c = slbChip(), J = JETV, bb = document.getElementById('bombbtn'), on = J.ride && JV.bombOn && !flipMountActive() && !!bb && bb.getBoundingClientRect().width > 0;
  if (!on) { if (c.style.display !== 'none') c.style.display = 'none'; return; } if (c.style.display !== 'flex') c.style.display = 'flex';
  if ((SLBOMB.ct = (SLBOMB.ct || 0) + 1) % 15 !== 1) return; const r = bb.getBoundingClientRect(); c.style.left = Math.round(Math.max(6, r.left - 44)) + 'px'; c.style.top = Math.round(Math.max(6, r.top + (r.height - 36) / 2)) + 'px'; }
addEventListener('keydown', e => { if (JETV.ride && e.code === 'KeyP' && !e.repeat) slbGiftSet(!SLBOMB.gift); });
/* the grenade button while she rides = the bomb bay (capture phase: before its own throw / slingshot handlers) */
for (const ev of ['pointerdown', 'touchstart']) addEventListener(ev, e => { if (!JETV.ride || !JV.bombOn || (typeof VDROP !== 'undefined' && VDROP.on) /* (05s) the held drop aim owns the button: tap = this drop */ || !e.target || !e.target.closest || !e.target.closest('#bombbtn')) return; e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); if (ev === 'pointerdown' || e.pointerType === undefined) jvBombDrop(); }, { capture: true, passive: false });
addEventListener('keydown', e => { if (JETV.ride && JV.bombOn && e.code === 'KeyB' && !e.repeat) jvBombDrop(); });
/* JET GUNS (A + C): NOSE = the twin miniguns, alternating, a muzzle flash + spent casings, the barrels spin; ARM = she points the pistol one-handed at the aim
   (her right arm IK'd out, 05m bkIK), the pistol's shots; TURRET = the turret on the back swivels to the nearest robot in front of the camera and fires on its
   own while the trigger is held. C aims where the CAMERA looks (the reticle's line); A along the heading. The robot assist stays vertical-only (09 aimPri). */
function jvAimPt(out) { const J = JETV; if (JV.ctl3 < 2) return out.copy(J.pos).add(_jvA.set(Math.sin(J.yaw) * 60, .4, Math.cos(J.yaw) * 60)); jvCamDir(_jvD);
  const o = _jvO.set(J.pos.x, J.pos.y + (JV.camH * jvCs()) * 1.1, J.pos.z);   /* (his: "sometimes it's just not hitting them") the point the reticle is ON: the camera's centre line marched into the world (blocks, the street) */
  const hitAt = p => solidAt(p) || p.y <= floorBelow(p.x, p.z, p.y + .5) + .05; let t0 = 2, hit = 0;
  /* (speed, Dec 24) the walk through the world every third frame (every second while firing); between, the same distance along the view as it is now */
  J.aimN = (J.aimN || 0) + 1; const full = J.aimRay == null || J.aimN % (J.inp && J.inp.fire ? 2 : 3) === 0; if (!full) hit = J.aimRay;
  if (full) for (let t = 2; t < 150; t += t < 30 ? .5 : 1.5) { out.copy(o).addScaledVector(_jvD, t); if (hitAt(out)) { hit = t; break; } t0 = t; }
  if (full && hit) { let a = t0, b = hit; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; out.copy(o).addScaledVector(_jvD, m); if (hitAt(out)) b = m; else a = m; } hit = b; } J.aimRay = hit;   /* (Dec 8: "the bullets aren't really going right where it is") the surface to ~1 cm, not the march's 0.5 / 1.5 m step */
  const ob = jvLineObj(o, _jvD, hit || JV.retFar); if (ob) { J.aimHit = ob.t; J.aimObj = ob; return out.copy(o).addScaledVector(_jvD, ob.t); } J.aimObj = null;   /* a barrel / lamp / robot ON the line: the reticle sits on IT */
  J.aimHit = hit; return out.copy(o).addScaledVector(_jvD, hit || JV.retFar); }
/* the shootables (09 aimCands: robots, bots, barrels, props, objectives) + the street lamps (01 SLAMP) near a line: [{ p, r, ref, tier }] */
function jvTargets(o, d, maxT) { const L = []; let cs = []; try { cs = aimCands(true); } catch (e) {} for (const C of cs) { try { if (aimGone(C)) continue; const p = C.pt(); if (C.name === 'barrels') p.y += .55;   /* (the registry's barrel point is its base: the jet aims at its middle) */ if (p && p.isVector3) L.push({ p, r: C.r, ref: C.ref, tier: C.tier, name: C.name }); } catch (e) {} }   /* (one bad source never hides the rest) */
  try { if (SLAMP.on && SLAMP.n) { const seen = new Set(); for (let t = 0; t < maxT; t += 4) { const a = SLAMP.map.get(slampKey(o.x + d.x * t, o.z + d.z * t)); if (a) for (const S of a) if (!S.dead && !seen.has(S)) { seen.add(S); L.push({ p: S.a.clone().add(S.b).multiplyScalar(.5), r: Math.max(.35, S.r || SLAMP.r), ref: S, tier: 3, name: 'lamp' }); } } } } catch (e) {}
  return L; }
function jvLineObj(o, d, maxT) { let best = null; for (const T of jvTargets(o, d, maxT)) { const v = _jvB.subVectors(T.p, o), t = v.dot(d); if (t < 2 || t > maxT) continue; const m2 = v.lengthSq() - t * t; if (m2 > T.r * T.r) continue; const th = t - Math.sqrt(T.r * T.r - m2) * .5; if (!best || th < best.t) best = { t: th, T }; } return best; }
/* THE SOFT MAGNET (Dec 8, his: "some aim assist, I'm trying to shoot basic objects and it's difficult"): the best target within the magnet cone of a line
   (JV.assistDeg x (.4 + 1.2 x JV.astK) deg; robots first, then the nearest in angle), in sight. The reticle slides onto it, the camera turn slows over it,
   the rounds go to it. JET AIM ASSIST: ON / OFF + JET AIM ASSIST STRENGTH (0..1) in the debug panel. */
function jvPick(o, d, maxT) { if (!JV.ast || JV.astK <= 0) return null; const cone = JV.assistDeg * (.4 + 1.2 * JV.astK) * Math.PI / 180; let best = null;
  for (const T of jvTargets(o, d, maxT)) { const v = _jvB.subVectors(T.p, o), L = v.length(); if (L < JV.astMin || L > maxT || v.dot(d) < JV.astMin) continue;   /* (not the craft's own bow: past JV.astMin m) */ const ang = Math.acos(clamp(v.dot(d) / L, -1, 1)) - Math.atan(T.r / L); if (ang > cone) continue;
    const sc = Math.max(0, ang) / cone + (T.tier === 1 ? 0 : .35) + L / 60;   /* (the nearer of two on the line wins: it's the one in front) */ if (!best || sc < best.sc) best = { sc, T, L }; }
  if (best) { try { if (!losClearR(o, best.T.p, best.T.r)) return null; } catch (e) {} } return best; }
/* THE DEPTH RETICLE (Dec 8, his: "it needs to go BEHIND the ship instead of being drawn on top of it, so it looks like it's in the depth ... further out,
   slightly smaller"): C / D draw a world-space ring AT the aim point (the surface the camera line meets, the object on it, the magnet's target, or JV.retFar
   m out in open air), depth-tested -- the hull and her body hide it -- facing the camera, its size a set angle that shrinks a little with range (JV.retSz deg
   at 10 m). Locked by the magnet: magenta + a touch smaller. JET RETICLE: DEPTH / SCREEN. Every gun aims at jvRetPt (parallax-free: each barrel at the point). */
function jvRetPt(out) { const J = JETV; if (J.retC === J.retN && J.retP) return out.copy(J.retP); J.retC = J.retN; jvAimPt(out); J.mag = null;
  if (JV.ctl3 >= 2) { jvCamDir(_jvD); const o = _jvO.set(J.pos.x, J.pos.y + (JV.camH * jvCs()) * 1.1, J.pos.z), pk = jvPick(o, _jvD, Math.max(J.aimHit || 0, JV.retFar) + 4); if (pk && (!J.aimHit || pk.L <= J.aimHit + 1.5)) { J.mag = pk; out.copy(pk.T.p); } }
  J.magSlow = J.mag ? 1 - .5 * JV.astK : 1; (J.retP || (J.retP = new THREE.Vector3())).copy(out); return out; }
/* shaders ahead of time (speed, Dec 24): a new look that turns up in play costs its first frame a shader each. Here they are built one a frame, for the path play draws with, before anybody sees them */
async function vhWarm(...roots) { const seen = new Set(), L = []; for (const r of roots) if (r) r.traverse(o => { if (!(o.isMesh || o.isPoints || o.isSprite) || !o.material) return; const k = [].concat(o.material).map(m => m.uuid).join() + (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : ''); if (!seen.has(k)) { seen.add(k); L.push(o); } });
  for (const o of L) { try { wuPathCompile(o, scene); } catch (e) {} await new Promise(r => setTimeout(r, 60)); } }
function jvRetMesh() { const J = JETV; if (J.ret) return J.ret; const g = new THREE.Group(), mat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .95, depthTest: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true });
  const ring = new THREE.Mesh(new THREE.RingGeometry(.74, 1, 36), mat(0xffd36a)), edge = new THREE.Mesh(new THREE.RingGeometry(1, 1.14, 36), mat(0x061018)), dot = new THREE.Mesh(new THREE.CircleGeometry(.16, 12), mat(0xe8242c));
  edge.material.opacity = .55; g.add(edge, ring, dot); for (let i = 0; i < 4; i++) { const tk = new THREE.Mesh(new THREE.PlaneGeometry(.12, .42), ring.material); const a = i * Math.PI / 2; tk.position.set(Math.sin(a) * 1.3, Math.cos(a) * 1.3, 0); tk.rotation.z = -a; g.add(tk); }
  for (const m of g.children) { m.renderOrder = 8; m.frustumCulled = false; } g.visible = false; scene.add(g); J.ret = g; J.retRing = ring; J.retS = new THREE.Vector3(); return g; }
function jvRetTick(dt) { const J = JETV, g = jvRetMesh(), on = !!(J.ride && JV.retD && JV.ctl3 >= 2 && !flipMountActive()); J.retN = (J.retN || 0) + 1; g.visible = on; if (!on) { J.magSlow = 1; return; }
  const a = jvRetPt(_jvRA), cp = camera.position; if (!J.retS.lengthSq() || J.retS.distanceTo(a) > 25) J.retS.copy(a); else J.retS.lerp(a, 1 - Math.exp(-22 * dt));   /* (the slide onto a target, not a jump) */
  const dc = Math.max(1, J.retS.distanceTo(cp)), pull = Math.min(.6, dc * .025); g.position.copy(J.retS).addScaledVector(_jvRB.subVectors(cp, J.retS).normalize(), pull);   /* a hair in front of the surface it's on */
  const ang = JV.retSz * Math.pow(10 / Math.max(3, dc), .25) * (J.mag ? .85 : 1) * Math.PI / 180; g.scale.setScalar((dc - pull) * Math.tan(ang)); g.quaternion.copy(camera.quaternion);
  J.retRing.material.color.setHex(J.mag ? (J.mag.T.tier === 1 ? 0xff3a3a : 0xff7a3a) : 0xffd36a); }
const _jvRA = new THREE.Vector3(), _jvRB = new THREE.Vector3();
/* the barrels' pitch (in the craft's frame) that points them at the aim point */
function jvAimPitchLocal() { const J = JETV, a = jvRetPt(new THREE.Vector3()), f = a.sub(J.pos); const h = f.x * Math.sin(J.yaw) + f.z * Math.cos(J.yaw); return clamp(-(Math.atan2(f.y, Math.max(.5, h)) - J.pitch), -1.3, .6); }
/* (his: "it should be aim ASSIST, not full auto-aim, like we set up for jetpacking") C / D: the shot goes where the reticle is; only a robot within JV.assistDeg
   of that line bends it (JV.assistK of the way) -- flyers above included, only inside that cone. A keeps the old vertical assist (it has no pitch control). */
function jvAssist(from, dir) { if (JV.ctl3 < 2) { try { aimPri(from, dir, false); } catch (e) {} return; } const J = JETV;
  if (J.mag && J.mag.T) { J.assisted = (J.assisted || 0) + 1; return; }   /* the reticle already sits on the magnet's target: the aim point IS it (every gun, parallax-free) */
  let T = null; if (!JV.ast) try { T = homingTargets(from, dir, JV.assistDeg * Math.PI / 180, 120)[0]; } catch (e) {}   /* (assist OFF: the old robot-only cone) */
  if (T) { const t = homingPos(T).sub(from).normalize(); dir.lerp(t, JV.assistK).normalize(); J.assisted = (J.assisted || 0) + 1; } }
let _jvTM = null; function jvShot(from, dir, GN) { const J = JETV; J.shooting = true; try { fireBullet(from, dir, GN); J.shots++; const U = bullets[bullets.length - 1];
    if (U && U.m) { if (!_jvTM) _jvTM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, 1), toneMapped: false }); U.m.material = _jvTM; U.m.scale.set(2, 2, U.m.scale.z * 2.6); U.jet = 1; } }   /* a bright, long tracer from any jet cam pitch */
  catch (e) {} J.shooting = false; }
function jvGuns(dt, fire) { const J = JETV, G = JV.guns; J.gunT -= dt; if (J.tur) J.tur.root.visible = G === 2;
  if (J.mgL) { J.mgSpin = Math.max(0, (J.mgSpin || 0) + (fire ? 40 : -30) * dt); J.mgSpin = Math.min(J.mgSpin, 30); J.spL.rotation.z += J.mgSpin * dt; J.spR.rotation.z -= J.mgSpin * dt; const ap = JV.ctl3 >= 2 && J.ride ? jvAimPitchLocal() : 0; J.mgL.rotation.x += (ap - J.mgL.rotation.x) * Math.min(1, 14 * dt); J.mgR.rotation.x = J.mgL.rotation.x; }
  if (J.armT > 0) { J.armT -= dt; if (J.armT <= 0) HOL.on = true; }
  if (!fire || !J.ride || flipMountActive()) return; const aim = jvRetPt(new THREE.Vector3());
  if (G === 2 && J.tur) { const T = J.tur; let tg = null; try { jvCamDir(_jvD); const t = homingTargets(camera.position, _jvD, .55, 70)[0]; if (t) tg = homingPos(t); } catch (e) {}
    const goal = tg || aim; T.root.updateMatrixWorld(true); const lp = T.root.worldToLocal(goal.clone()); const ya = Math.atan2(lp.x, lp.z), pa = Math.atan2(lp.y - .16, Math.hypot(lp.x, lp.z));
    T.yaw.rotation.y += Math.atan2(Math.sin(ya - T.yaw.rotation.y), Math.cos(ya - T.yaw.rotation.y)) * Math.min(1, 12 * dt); T.pit.rotation.x += (-pa - T.pit.rotation.x) * Math.min(1, 12 * dt);
    if (J.gunT <= 0) { J.gunT = .11; T.tip.updateMatrixWorld(true); const from = T.tip.getWorldPosition(new THREE.Vector3()), dir = goal.clone().sub(from).normalize(); if (!tg) jvAssist(from, dir);
      jvShot(from, dir, GUNS.mg); try { if (typeof jvSnd === 'function') jvSnd('tur'); puff(from.clone(), dir.clone().multiplyScalar(3), .06, .08, .2, 0xffffff, 0xffc060, true, 1, 4); } catch (e) {} } return; }
  if (G === 1) { HOL.on = false; J.armT = .5; J.armAim = aim; if (J.gunT <= 0) { J.gunT = .16; let from; try { from = pistol.parent && pistol.visible ? pistol.getWorldPosition(new THREE.Vector3()) : null; } catch (e) {}
      if (!from) { J.seat.getWorldPosition(_jvA); from = _jvA.clone().add(_jvB.set(0, 1.3, 0)); } const dir = aim.clone().sub(from).normalize(); jvAssist(from, dir);
      jvShot(from.addScaledVector(dir, .3), dir, GUNS.pistol); } return; }
  if (J.gunT <= 0) { J.gunT = JV.gunCd; J.gunSide = -J.gunSide; const from = (J.gunSide > 0 ? J.gunL : J.gunR).getWorldPosition(new THREE.Vector3()), dir = JV.ctl3 >= 2 ? aim.clone().sub(from).normalize() : new THREE.Vector3(Math.sin(J.yaw), 0, Math.cos(J.yaw));   /* (C and D: at the reticle's point -- D fired along the heading before) */
    jvAssist(from, dir); jvShot(from, dir, GUNS.mg); try { if (typeof jvSnd === 'function') jvSnd('nose', J.gunSide); } catch (e) {}
    try { puff(from.clone().addScaledVector(dir, .12), dir.clone().multiplyScalar(4), .05, .1, .22, 0xffffff, 0xffb040, true, 1, 5);   /* the muzzle flash */
      const side = J.gunSide > 0 ? J.left : _jvA.copy(J.left).negate(); spawnDebris(from.x, from.y + .03, from.z, side.x * 2.5 + J.vel.x * .8 + rand(-.4, .4), 1.8 + rand(0, .8), side.z * 2.5 + J.vel.z * .8 + rand(-.4, .4), 0xd8a040, .035, .9, 6); } catch (e) {} } }   /* + a spent casing */
// ---- her on it: hips on the saddle, feet on the pegs, hands on the bars (the bike's IK, 05m)
function jvPose(P) { const J = JETV; if (!model) return; J.root.updateMatrixWorld(true); const q = J.root.quaternion; J.seat.getWorldPosition(_jvA);
  root.position.copy(_jvA); root.quaternion.copy(q); model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
  const bn = typeof bkBones === 'function' ? bkBones() : null; if (!bn || !bn.hips) { model.position.set(0, -.75, 0); return; }
  _jvU.set(0, 1, 0).applyQuaternion(q); _jvL.set(1, 0, 0).applyQuaternion(q); _jvF.set(0, 0, 1).applyQuaternion(q);
  bn.hips.getWorldPosition(_jvB); root.position.add(_jvC.copy(_jvA).addScaledVector(_jvU, .1).sub(_jvB)); root.updateMatrixWorld(true);
  const lean = .28 + .2 * clamp(J.vf / JV.vF, 0, 1), sp = [bn.sp, bn.sp1, bn.sp2].filter(Boolean); for (const s of sp) bkRotW(s, new THREE.Quaternion().setFromAxisAngle(_jvL, lean / sp.length));
  if (bn.neck) bkRotW(bn.neck, new THREE.Quaternion().setFromAxisAngle(_jvL, -lean * .6));
  for (const s of [1, -1]) { const L = s > 0, peg = (L ? J.pegL : J.pegR).getWorldPosition(new THREE.Vector3()), grip = (L ? J.gripL : J.gripR).getWorldPosition(new THREE.Vector3());
    bkIK(L ? bn.ul : bn.ur, L ? bn.ll : bn.lr, L ? bn.fl : bn.fr, peg, _jvF.clone().addScaledVector(_jvU, .2).addScaledVector(_jvL, .35 * s));
    if (!L && J.armT > 0 && J.armAim) { const sh = bn.ar.getWorldPosition(new THREE.Vector3()), goal = sh.clone().addScaledVector(J.armAim.clone().sub(sh).normalize(), 2);   /* ARM: the right arm out at the aim, the pistol's barrel turned onto it */
      bkIK(bn.ar, bn.far, bn.hr, goal, _jvU.clone().negate().addScaledVector(_jvF, -.3));
      try { if (pistol.parent && pistol.visible) { pistol.updateMatrixWorld(true); const f = new THREE.Vector3(0, 0, 1).applyQuaternion(pistol.getWorldQuaternion(new THREE.Quaternion())).normalize(), w = J.armAim.clone().sub(pistol.getWorldPosition(new THREE.Vector3())).normalize(); bkRotW(bn.hr, new THREE.Quaternion().setFromUnitVectors(f, w)); } } catch (e) {} continue; }
    bkIK(L ? bn.al : bn.ar, L ? bn.fal : bn.far, L ? bn.hl : bn.hr, grip, _jvL.clone().multiplyScalar(s).addScaledVector(_jvU, -.5).addScaledVector(_jvF, -.4)); } }
// ---- the hooks (10 update / the frame loop)
/* SCHEME B (his "explore" ask): the right thumb DRAGS the camera (yaw + pitch, a reticle at the centre); the craft turns to face the camera; the left stick
   flies forward / back (y) and strafes (x); it climbs / dives where the camera looks while it moves, and holds its height when it stops (Space / C still lift / sink).
   HOLDING the right thumb locks targets near the reticle (JV.lockT s each, up to JV.msN); LETTING GO fires the HEAT MISSILES: the game's seekers (09 homing:
   updateRockets steers them), one per lock round-robin, straight down the reticle line with none. */
function jvInputB(I) { const J = JETV, R = pads.R, t = R.id !== null || !!J.dbgHold; I.mode = 1; I.mx = 0; I.my = input.move.y; I.sx = input.move.x; I.lift = !!keys.Space; I.down = !!keys.KeyC; I.fire = false;
  if (t) { const fx = R.ox + R.x * PAD_R, fy = R.oy + R.y * PAD_R; if (!J.held) { J.held = true; J.fx0 = fx; J.fy0 = fy; J.locks.length = 0; J.lockC = null; J.lockP = 0; }
    J.cy -= (fx - J.fx0) * JV.camS * (J.magSlow || 1); J.cpch = clamp(J.cpch - (fy - J.fy0) * JV.camS, -1.2, .7); J.fx0 = fx; J.fy0 = fy; }
  else if (J.held) { J.held = false; if (J.skipRel) J.skipRel = false; else I.release = true; }   /* (the thumb that boarded it does not fire on its lift) */
  if (J.dbgCam) { J.cy = J.dbgCam[0]; J.cpch = J.dbgCam[1]; } if (J.dbgR) Object.assign(I, J.dbgR); return I; }
function jvInputC(I, dt) { const J = JETV, R = pads.R, t = R.id !== null; I.mode = 2; I.sx = 0; I.mx = 0;
  const mx = J.dbgMove ? J.dbgMove[0] : input.move.x, my = J.dbgMove ? J.dbgMove[1] : input.move.y; I.wx = mx; I.wy = my; I.my = Math.min(1, Math.hypot(mx, my));
  let turn = (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0); if (t) { const ax = Math.abs(R.x); if (ax > CTRL.dead) turn = Math.sign(R.x) * Math.pow((ax - CTRL.dead) / (1 - CTRL.dead), CTRL.curve); }
  J.cy -= turn * CTRL.rate * dt * (CTRL.inv ? -1 : 1) * (J.magSlow || 1); J.cpch += (JV.cPitch - J.cpch) * Math.min(1, 4 * dt);   /* on foot's camera turn */
  const up = t ? -R.y : 0; I.fire = (t && up > FIRE.at) || !!keys.KeyF || !!(mouse.active && mouse.down) || J.dbgFire; I.down = !I.fire && ((t && -up > .55) || !!keys.KeyC);
  I.lift = !I.fire && !I.down && ((t && Math.hypot(R.x, R.y) < .35) || !!keys.Space);   /* held still = rise; firing and rising are either / or (the jetpack's rule) */
  if (J.dbgCam) { J.cy = J.dbgCam[0]; J.cpch = J.dbgCam[1]; } if (J.dbgR) Object.assign(I, J.dbgR); if (I.fire) I.lift = false; return I; }
function jvInputD(I, dt) { const J = JETV, R = pads.R, t = R.id !== null, now = performance.now(); I.mode = 3; I.mx = 0;
  const mx = J.dbgMove ? J.dbgMove[0] : input.move.x, my = J.dbgMove ? J.dbgMove[1] : input.move.y; I.my = my; I.sx = mx;
  if (t && !J.rWas) { J.latch = false; J.rDn = J.t || 0; } if (t && !J.latch && -R.y > FIRE.at) J.latch = true;   /* a hold that goes UP first is the trigger until the thumb lifts */
  if (!t && J.rWas) { if (JV.flap && !J.latch && (J.t || 0) - J.rDn < .26 && R.trav < .35) jvFlap();   /* a TAP (game time) */ J.latch = false; } J.rWas = t;
  let turn = (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0); if (t) { const ax = Math.abs(R.x); if (ax > CTRL.dead) turn = Math.sign(R.x) * Math.pow((ax - CTRL.dead) / (1 - CTRL.dead), CTRL.curve); }
  J.cy -= turn * CTRL.rate * dt * (CTRL.inv ? -1 : 1) * (J.magSlow || 1);
  const kf = !!keys.KeyF || !!(mouse.active && mouse.down) || J.dbgFire; I.fire = (t && J.latch) || kf;
  let aimT = 0; if (t && J.latch) aimT = JV.aimMin * clamp((R.y + FIRE.at) / (1 + FIRE.at), 0, 1); if (J.dbgAim != null && I.fire) aimT = J.dbgAim;   /* the thumb's height: up = level, the pad's bottom = JV.aimMin */
  J.aimP = (J.aimP || 0) + (aimT - (J.aimP || 0)) * Math.min(1, (I.fire ? 10 : 4) * dt); J.cpch = JV.cPitch + J.aimP;
  I.down = !I.fire && !JV.flap && ((t && R.y > .55) || !!keys.KeyC); I.lift = !I.fire && !I.down && !JV.flap && ((t && Math.hypot(R.x, R.y) < .35) || !!keys.Space);
  if (J.dbgCam) { J.cy = J.dbgCam[0]; } if (J.dbgR) Object.assign(I, J.dbgR); if (I.fire) I.lift = false; return I; }
function jvFlap() { const J = JETV; J.vel.y = Math.max(J.vel.y, 0) + JV.flapV; J.flaps = (J.flaps || 0) + 1; try { sfxSet('whoosh', .3, 1.3, 1.45); } catch (e) {} try { if (typeof jvSnd === 'function') jvSnd('flap'); } catch (e) {} /* (sound, 05v) the thrust puff */
  try { for (const p of [J.jt.podL, J.jt.podR]) { p.updateMatrixWorld(true); p.getWorldPosition(_jvA); for (let i = 0; i < 4; i++) puff(_jvA.clone(), new THREE.Vector3(rand(-1, 1), -6, rand(-1, 1)), .25, .2, .7, 0xffffff, 0xffb040, true, 1, 3); } } catch (e) {} }
/* (2086, Colin: "the JET BIKE on GAMEPAD barely works": strafe / forward-back only -- no up / down, no guns, no barrel roll, RT threw bombs) THE PAD SCHEME (06 hands
   it over in JETV.pad while she rides; the on-foot buttons are off): LEFT stick = forward / back + strafe; RIGHT stick X = turn (yaw), Y = pitch the aim up / down;
   RT = the guns; LT = AIM ("tripod shooting": the bike slows to JVPAD.aimK, the camera comes in to JVPAD.camK); A held = rise, B held = descend; LB / RB tap =
   barrel roll left / right (jvRoll); X = bombs; Y HELD .4 s = get off (06, every ride). */
const JVPAD = { aimK: .45, camK: .7, pitchRate: 1.6, pMin: -1.05, pMax: .55, rollT: .5, rollV: 11 };
function jvInputPad(I, dt) { const J = JETV, G = J.pad; I.mode = 3; I.mx = 0; const aim = G.lt > .3, k = aim ? JVPAD.aimK : 1; I.my = input.move.y * k; I.sx = input.move.x * k;
  const ax = Math.abs(G.rx), turn = ax > CTRL.dead ? Math.sign(G.rx) * Math.pow((ax - CTRL.dead) / (1 - CTRL.dead), CTRL.curve) : 0; J.cy -= turn * CTRL.rate * dt * (CTRL.inv ? -1 : 1) * (J.magSlow || 1) * (aim ? .7 : 1);
  J.padP = clamp((J.padP || 0) - G.ry * Math.abs(G.ry) * JVPAD.pitchRate * dt, JVPAD.pMin, JVPAD.pMax); J.aimP = J.padP; J.cpch = JV.cPitch + J.padP;   /* stick up = aim up */
  I.fire = G.rt > .4; I.lift = !!G.a; I.down = !G.a && !!G.b; J.padAim = aim; J.latch = false; return I; }
function jvRoll(dir) { const J = JETV; if (!J.ride || flipMountActive() || (J.rollT || 0) > 0) return false; J.rollT = JVPAD.rollT; J.rollDir = dir; J.rolls = (J.rolls || 0) + 1;
  const lx = Math.cos(J.yaw), lz = -Math.sin(J.yaw); J.vel.x += -dir * lx * JVPAD.rollV; J.vel.z += -dir * lz * JVPAD.rollV;   /* (its strafe frame: + = the bike's left, as -sx) */
  try { sfxSet('whoosh', .32, 1.15, 1.3); } catch (e) {} return true; }
function jvInput(dt) { const J = JETV, R = pads.R, I = J.inp, t = R.id !== null; I.release = false; if (J.pad && performance.now() - J.pad.t < 250) { J.held = false; return jvInputPad(I, dt); } J.padAim = false; if (JV.ctl3 === 3) { J.held = false; return jvInputD(I, dt); } if (JV.ctl3 === 2) { J.held = false; return jvInputC(I, dt); } if (JV.ctl3 === 1) { if (J.dbgMove) { input.move.x = J.dbgMove[0]; input.move.y = J.dbgMove[1]; } return jvInputB(I); } I.mode = 0; J.held = false; I.mx = input.move.x; I.my = input.move.y;
  I.lift = t || !!keys.Space; I.sx = t && Math.abs(R.x) > .25 ? clamp((R.x - Math.sign(R.x) * .25) / .75, -1, 1) : (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0);
  I.fire = (t && R.y < -.55) || !!keys.KeyF || !!(mouse.active && mouse.down) || J.dbgFire; I.down = (t && R.y > .55) || !!keys.KeyC; if (I.down) I.lift = false;
  if (J.dbgMove) { I.mx = J.dbgMove[0]; I.my = J.dbgMove[1]; } if (J.dbgR) Object.assign(I, J.dbgR); return I; }
if (typeof rideExitReg === 'function') rideExitReg('jet', () => JETV.ride, () => { JETV.ejWhy = 'button'; jvEject(player, false); });
/* (c) the sleigh's own floor / spot / bomb / camera tests never see its own deck: it is ground only for the rest of the frame (his feet, enemies) */
function jetPre(P, dt) { JETV.noDeck = 1; try { jetPre0(P, dt); } finally { JETV.noDeck = 0; } }
function jetPost(cam, P, dt) { JETV.noDeck = 1; try { jetPost0(cam, P, dt); } finally { JETV.noDeck = 0; } }
function jetPre0(P, dt) { const J = JETV; try { if (typeof rideExitTick === 'function') rideExitTick(dt, true); /* (santa) the watchdog's one caller: the bike (its old caller) is cut */ } catch (e) {} if (selecting || !J.on) return; J.t = (J.t || 0) + dt; if (J.rollT > 0) J.rollT = Math.max(0, J.rollT - dt); J.padAimK = (J.padAimK || 1) + ((J.padAim ? JVPAD.camK : 1) - (J.padAimK || 1)) * Math.min(1, 6 * dt); if (!J.root) { jvBuild(); vhWarm(jvRetMesh()); return; }
  if (J.state === 'dead') { if (performance.now() - (J.deadAt || 0) > JV.respawn * 1000) jvPark(false); jvHold(P, dt); return; }
  if (J.ride && ((P.hp ?? 1) <= 0 || GF.local)) { J.ejWhy = (P.hp ?? 1) <= 0 ? 'hp' : 'gf'; jvEject(P, true); }
  if (J.ride && typeof rideJumpTap === 'function' && rideJumpTap()) { J.ejWhy = 'jump'; jvEject(P, false); input.jump = false; }   /* (1299) DOUBLE-TAP JUMP = she jumps off, mid-air too (05l); the jet then sinks at JV.sink and parks */
  let I = J.inp; if (J.ride) { I = jvInput(dt); input.move.set(0, 0); input.jump = input.roll = input.swing = input.slide = input.slam = input.aiming = input.firing = input.fist = input.downShot = input.tpsAim = false;
    input.turn = 0; input.rollQ = 0; input.swingQ = 0; P.jumpBuf = 0; }
  jvHopTick(P, dt); jvHold(P, dt);
  const onDeck = jvOnDeck(P), d0x = J.pos.x, d0y = J.pos.y, d0z = J.pos.z, d0w = J.yaw;   /* (c) his feet ride the deck */
  J.msT -= dt; if (J.state === 'fly') { if (!J.ride && J.auto) jvAutoFly(dt, P); else jvFly(dt, I); if (J.state === 'dead') return; jvGuns(dt, J.ride && I.fire); } try { if (typeof jvSndTick === 'function') jvSndTick(dt); } catch (e) {} /* (sound, 05v) */ jvLock(dt, I); jvBombs(dt);
  jvOrient();
  if (onDeck && J.state !== 'dead') { const dw = J.yaw - d0w, s = Math.sin(dw), c = Math.cos(dw), rx = P.pos.x - d0x, rz = P.pos.z - d0z; P.pos.x = J.pos.x + c * rx + s * rz; P.pos.z = J.pos.z - s * rx + c * rz; P.pos.y += J.pos.y - d0y; P.yaw += dw; J.deckT = (J.deckT || 0) + dt; }
  if (J.ride) { J.seat.getWorldPosition(_jvA); P.pos.copy(_jvA); P.pos.y -= .9; P.vel.set(0, 0, 0); P.yaw = J.yaw; P.grounded = true; P.air = 0; P.jumps = 0; P.rollT = 0; P.slideT = 0; camYaw = J.yaw; } }
function jetPost0(cam, P, dt) { const J = JETV; if (!J.root || selecting || !J.on) return; if (J.state === 'dead' && performance.now() - (J.deadAt || 0) > JV.respawn * 1000) jvPark(false); jvPrompt(); jvAutoUI(); slbChipTick();
  if (J.state !== 'dead') { jvJoints(dt); jvGlbJoints(); jvOrient(); }
  try { if (SLGHOST.length) slnDropTick(dt); } catch (e) {}
  if (!J.ride) { if (J.ret && J.ret.visible) { J.ret.visible = false; J.magSlow = 1; } camEaseApply(cam, dt, 'jet'); return; }
  if (!flipMountTick(P, dt, jvSeatTarget(_jvA), J.root.quaternion)) jvPose(P);
  if (J.retEl) { const on = JV.ctl3 > 0 && !flipMountActive() && !(JV.retD && JV.ctl3 >= 2); if ((J.retEl.style.display === 'block') !== on) J.retEl.style.display = on ? 'block' : 'none'; }   /* (C / D: the DEPTH reticle below; B keeps the screen ring) */
  jvRetTick(dt);
  if (DBG.camHook) return; if (JV.ctl3 > 0) { jvCamB(cam, dt); camEaseApply(cam, dt, 'jet'); return; } J.camYaw += Math.atan2(Math.sin(J.yaw - J.camYaw), Math.cos(J.yaw - J.camYaw)) * (1 - Math.exp(-4 * dt));
  const fx = Math.sin(J.camYaw), fz = Math.cos(J.camYaw), d = (JV.camD * jvCs()) + J.speed * .06, want = _jvB.set(J.pos.x - fx * d, J.pos.y + (JV.camH * jvCs()), J.pos.z - fz * d);
  { const fl = floorBelow(want.x, want.z, want.y + 1); if (want.y < fl + .8) want.y = fl + .8; const sn = typeof slpSnow === 'function' ? slpSnow(want.x, want.z) + 1.4 : -1e9; if (want.y < sn) want.y = sn; }
  { const o = _jvC.set(J.pos.x, J.pos.y + 1.3, J.pos.z), dl = want.distanceTo(o), st = Math.ceil(dl / .35); let k = 1;   /* (the street is tight) the camera never sits inside a block: pulled in to the first one between her and it */
    for (let i = 1; i <= st; i++) { const u = i / st; if (solidAt(_jvA.lerpVectors(o, want, u))) { k = Math.max(.15, (i - 1.5) / st); break; } } if (k < 1) { want.lerpVectors(o, want, k); J.camIn = (J.camIn || 0) + 1; } }
  if (J.camSnap) { J.cp.copy(want); J.camSnap = false; } else J.cp.lerp(want, 1 - Math.exp(-JV.camK * dt)); cam.position.copy(J.cp);
  cam.lookAt(J.pos.x + fx * 4, J.pos.y + .9, J.pos.z + fz * 4);
  const f = JV.fov + 8 * Math.min(1, J.speed / JV.vF); if (Math.abs(cam.fov - f) > .1) { cam.fov += (f - cam.fov) * Math.min(1, 4 * dt); cam.updateProjectionMatrix(); } camEaseApply(cam, dt, 'jet'); }
/* B's camera: orbits on the drag (yaw + pitch); the screen centre ray runs through a point over the craft along the camera's look, so the reticle = the missiles' line */
function jvCamB(cam, dt) { const J = JETV, d = jvCamDir(_jvD), piv = _jvO.set(J.pos.x, J.pos.y + (JV.camH * jvCs()) * 1.1, J.pos.z), want = _jvB.copy(piv).addScaledVector(d, -((JV.camD * jvCs()) + J.speed * .06) * (J.padAimK || 1));   /* (2086) LT AIM: the camera comes in */
  { const fl = floorBelow(want.x, want.z, want.y + 1); if (want.y < fl + .8) want.y = fl + .8; const sn = typeof slpSnow === 'function' ? slpSnow(want.x, want.z) + 1.4 : -1e9; if (want.y < sn) want.y = sn; }
  { const dl = want.distanceTo(piv), st = Math.ceil(dl / .35); let k = 1; J.camN = (J.camN || 0) + 1; if (J.camN % 2 && !J.camSnap && J.camClr != null) k = J.camClr; else { for (let i = 1; i <= st; i++) if (solidAt(_jvA.lerpVectors(piv, want, i / st))) { k = Math.max(.15, (i - 1.5) / st); break; } J.camClr = k; } if (k < 1) want.lerpVectors(piv, want, k); }
  if (J.camSnap) { J.cp.copy(want); J.camSnap = false; } else J.cp.lerp(want, 1 - Math.exp(-JV.camK * 2 * dt)); cam.position.copy(J.cp); cam.lookAt(_jvA.copy(piv).addScaledVector(d, 25));
  const f = JV.fov + 6 * Math.min(1, J.speed / JV.vF); if (Math.abs(cam.fov - f) > .1) { cam.fov += (f - cam.fov) * Math.min(1, 4 * dt); cam.updateProjectionMatrix(); } }
// ---- perf (BIKE section: vehicles)
setTimeout(() => { if (typeof perfRow !== 'function') return; const tog = (lbl, get, set) => { const b = document.createElement('button'), lb = () => b.textContent = lbl + ': ' + (get() ? 'ON' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(!get()); lb(); jvSave(); }); perfRow('BIKE', b); };
  tog('SLEIGH FEEL: PLUTOPIA (nozzles lead the stick, inside nozzle out on turns, breathe, side jets; off = slice 1)', () => !!JV.feel, v => JV.feel = v ? 1 : 0);
  tog('SLEIGH BOMB BAY (the grenade button drops bombs while she rides)', () => !!JV.bombOn, v => JV.bombOn = v ? 1 : 0);
  tog('SLEIGH (parked near Santa in the town)', () => JETV.on, v => { JETV.on = v; if (!v && JETV.root) { if (JETV.ride) jvEject(player, false); JETV.root.visible = false; } else if (v && JETV.root) jvPark(true); });
  if (typeof perfStep === 'function') for (const [l, k, st, lo, hi] of [['SLEIGH SPEED', 'vF', 1, 8, 50], ['SLEIGH REVERSE', 'vB', 1, 3, 25], ['SLEIGH STRAFE', 'vS', 1, 3, 30], ['SLEIGH TURN (rad/s)', 'turn', .1, .5, 4],
    ['SLEIGH TURN INERTIA', 'turnIn', .5, 1, 15], ['SLEIGH ACCEL', 'acc', .2, .6, 8], ['SLEIGH LIFT (m/s)', 'up', .5, 3, 25], ['SLEIGH SINK (m/s)', 'sink', .2, .3, 8], ['SLEIGH JOINT SPRING', 'jK', 5, 10, 200], ['SLEIGH JOINT DAMP', 'jZ', .05, .1, 1.2],
    ['SLEIGH CAM DIST', 'camD', .5, 3, 16], ['SLEIGH CAM HEIGHT', 'camH', .2, .5, 7]])
    perfStep(l, () => JV[k], v => { JV[k] = v; jvSave(); }, st, lo, hi, v => (+v).toFixed(2), 'BIKE');
  const cyc = (lbl, get, set, names) => { const c = document.createElement('button'), lc = () => c.textContent = lbl + ': ' + names[get()]; lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set((get() + 1) % names.length); lc(); jvSave(); }); perfRow('PLAYER & MOVES', c); };
  cyc('SLEIGH CONTROLS', () => JV.ctl3, v => { JV.ctl3 = v; JETV.cy = JETV.yaw; JETV.cpch = -.12; JETV.locks.length = 0; }, ['A (left stick fly + turn, right thumb = up / strafe / guns)', 'B (drag = camera + reticle, hold = lock, let go = heat missiles)', 'C WAVE RUNNER (left stick = where to fly, like her run; right = camera / rise / fire)', 'D STRAFE (faces the camera; left stick fwd / back / slide; up = fire, slide down while firing = aim down)']);
  cyc('SLEIGH LIFT (D)', () => JV.flap, v => { JV.flap = v; }, ['HOLD (hold the middle = rise)', 'FLAP (tap the middle = a lift bump; it floats down)']);
  cyc('SLEIGH RETICLE (C / D)', () => JV.retD, v => { JV.retD = v; }, ['SCREEN (the flat ring, drawn over everything)', 'DEPTH (in the world, at the hit point, behind the hull)']);
  cyc('SLEIGH AIM ASSIST', () => JV.ast, v => { JV.ast = v; }, ['OFF (robots only, the old 5 deg cone)', 'ON (soft magnet: robots + barrels, lamps, crates, props)']);
  if (typeof perfStep === 'function') { perfStep('SLEIGH AIM ASSIST STRENGTH', () => JV.astK, v => { JV.astK = v; jvSave(); }, .05, 0, 1, v => (+v).toFixed(2), 'BIKE'); perfStep('SLEIGH GUN SPREAD x (1 = the minigun cone on foot)', () => JV.sprK, v => { JV.sprK = v; jvSave(); }, .05, 0, 1, v => (+v).toFixed(2), 'BIKE'); perfStep('SLEIGH RETICLE SIZE (deg at 10 m)', () => JV.retSz, v => { JV.retSz = v; jvSave(); }, .05, .5, 2.5, v => (+v).toFixed(2), 'BIKE'); perfStep('SLEIGH RETICLE OPEN-AIR DIST (m)', () => JV.retFar, v => { JV.retFar = v; jvSave(); }, 5, 20, 150, v => Math.round(v) + '', 'BIKE'); }
  cyc('SLEIGH GUNS', () => JV.guns, v => { JV.guns = v; }, ['NOSE (twin miniguns)', 'ARM (her pistol, one-handed)', 'TURRET (auto, on the back)']);
  cyc('SLEIGH IDLE (C / D)', () => JV.idleHold, v => { JV.idleHold = v; }, ['SINK (to a cruise height)', 'HOLD (its height; the default)']);
  if (typeof perfStep === 'function') for (const [l, k, st, lo, hi] of [['SLEIGH BOMB COOLDOWN (s)', 'bombCd', .05, .1, 3], ['SLEIGH BOMB RADIUS', 'bombR', .25, 1.5, 10], ['SLEIGH BOMB POWER', 'bombP', .1, .3, 4], ['SLEIGH B CAMERA SENS', 'camS', .001, .002, .02], ['SLEIGH B LOCK TIME (s)', 'lockT', .05, .1, 2], ['SLEIGH B LOCK CONE (rad)', 'lockCone', .02, .05, .6]])
    perfStep(l, () => JV[k], v => { JV[k] = v; jvSave(); }, st, lo, hi, v => (+v).toFixed(3), 'BIKE');
  { const c = document.createElement('button'), lc = () => c.textContent = 'SLEIGH MODEL (reload to apply): ' + (SLGM.on ? "LANE D's GLB" : 'PRIMITIVE'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLGM.on = SLGM.on ? 0 : 1; try { localStorage.setItem('santa.sleighglb', SLGM.on ? '1' : '0'); } catch (er) {} lc(); }); perfRow('BIKE', c); }
  { const c = document.createElement('button'), N = ['ORNAMENTS', 'MILK JUGS', 'ORNAMENT + MILK (they alternate; the default)'], lc = () => c.textContent = 'SLEIGH BOMBS: ' + N[SLBOMB.kind]; lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLBOMB.kind = (SLBOMB.kind + 1) % 3; try { localStorage.setItem('santa.sleighbomb', String(SLBOMB.kind)); } catch (er) {} lc(); }); perfRow('BIKE', c); }
  const b = document.createElement('button'); b.textContent = 'SLEIGH: BACK TO ITS SPOT'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (JETV.ride) jvEject(player, false); jvPark(false); }); perfRow('BIKE', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.sleigh = window.JAX.jet = { JETV, JV, SLGM, board: () => jvBoard(player), eject: () => jvEject(player, false), park: () => jvPark(true), spawn: (x, y, z, yaw) => jetSpawn(new THREE.Vector3(x, y, z), yaw),
  move: (x, y) => { JETV.dbgMove = x == null ? null : [x, y]; }, cam: (y, p) => { JETV.dbgCam = y == null ? null : [y, p]; }, hold: on => { JETV.dbgHold = !!on; }, bomb: () => jvBombDrop(), SLBOMB, gift: on => slbGiftSet(on), auto: () => jvAutoOn(player), call: () => jvCall(player), onDeck: () => jvOnDeck(player), SLAP, put: (x, z) => { player.pos.set(x, floorBelow(x, z, 40), z); player.vel.set(0, 0, 0); }, me: () => ({ pos: player.pos.toArray().map(v => +v.toFixed(2)), g: !!player.grounded, vy: +player.vel.y.toFixed(2), deckY: +bkGroundAt(player.pos.x, player.pos.z, player.pos.y + .5).toFixed(2) }), ctl: v => { JV.ctl3 = v === true ? 1 : v === false ? 0 : +v; }, guns: v => { JV.guns = v; }, aim: v => { JETV.dbgAim = v == null ? null : v; }, flap: () => jvFlap(), rpad: o => { JETV.dbgR = o || null; }, fire: on => { JETV.dbgFire = !!on; } }; }, 0);
// ---- (MP 1, the multiplayer audit, docs/MP_AUDIT.md) THE SLEIGH ON THE OTHER PHONES. NETX.out.sl streams this phone's sleigh with the pose (11 NETX):
// its place, yaw / pitch / bank, whether it is ridden / on autopilot, speed + throttle (for the far side's sound), and the parts that move (lane D's two
// boosters' turn + the sack's sway, or the primitive's pods). NETX.in.sl gives every peer a CLONE of the sleigh (its own flame materials), eased onto that
// pose, hidden on null; a peer that leaves loses it. The rider's puppet already sits in the seat (the pose stream carries his bones + root).
const SLNET = { k: 14, clones: new Map(), q: [] };
const _snQ = new THREE.Quaternion(), _snE = new THREE.Euler(0, 0, 0, 'YXZ');
function slnOut() { const J = JETV; if (!J.root || !J.on || J.state === 'dead' || !J.root.visible) return undefined; const r2 = v => Math.round(v * 100) / 100, T = J.jt;
  const o = { p: [r2(J.pos.x), r2(J.pos.y + (J.bobY || 0)), r2(J.pos.z)], y: r2(J.yaw), pi: r2(J.pitch), b: r2(J.bank), r: J.ride ? 1 : 0, a: J.auto || 0, s: r2(J.speed || 0), t: r2(J.thr || 0), g: J.glb ? 1 : 0 };
  if (J.glb && T.bL) o.j = [...T.bL.quaternion.toArray(), ...T.bR.quaternion.toArray(), T.sack ? T.sack.rotation.y : 0, T.sack ? T.sack.rotation.z : 0].map(r2);
  else if (T.podL) o.j = [T.podL.rotation.x, T.podR.rotation.x, T.gimL.rotation.z, T.gimR.rotation.z, T.armL.rotation.z, T.armR.rotation.z, T.tail.rotation.y].map(r2);
  return o; }
function slnMake(glb) { const J = JETV; if (!J.root) return null; const R = J.root.clone(true); R.name = 'sleighPeer';
  R.traverse(o => { if (o.isMesh && o.material && o.material.isShaderMaterial) o.material = o.material.clone(); if (o.userData && o.userData.slKeep === 'tur') o.visible = false; });
  const C = { root: R, glb, bL: R.getObjectByName('booster_L'), bR: R.getObjectByName('booster_R'), sack: null, flames: [], p: new THREE.Vector3(), first: true };
  if (glb) { const sk = R.getObjectByName('sack'); C.sack = sk && sk.parent; }
  R.traverse(o => { if (o.isMesh && o.material && o.material.uniforms && o.material.uniforms.uK) C.flames.push(o); });
  scene.add(R); return C; }
function slnIn(P, v, dt) { const id = String(P.id != null ? P.id : P.pid != null ? P.pid : P); let C = SLNET.clones.get(id);
  if (!v) { if (C) { C.root.visible = false; slnSndFree(C); } return; }
  if (C && C.glb !== !!v.g && JETV.glb === !!v.g) { scene.remove(C.root); C = null; }   /* the local model changed (the GLB landed): rebuild the clone */
  if (!C) { C = slnMake(!!v.g && JETV.glb); if (!C) return; C.id = id; SLNET.clones.set(id, C); }
  C.seen = performance.now(); C.v = v; const R = C.root; R.visible = true; const k = C.first ? 1 : 1 - Math.exp(-SLNET.k * dt); C.first = false;
  C.p.set(v.p[0], v.p[1], v.p[2]); R.position.lerp(C.p, k);
  _snE.set(-v.pi, v.y, -v.b); _snQ.setFromEuler(_snE); R.quaternion.slerp(_snQ, k);
  if (v.j && C.glb && C.bL && v.j.length >= 8) { C.bL.quaternion.slerp(_snQ.fromArray(v.j, 0), k); C.bR.quaternion.slerp(_snQ.fromArray(v.j, 4), k); if (C.sack) { C.sack.rotation.y = v.j[8]; C.sack.rotation.z = v.j[9]; } }
  try { slnSnd(C, v); } catch (e) {}
  const t = performance.now() / 1000; for (const f of C.flames) { const u = f.material.uniforms; u.uT.value = t; u.uK.value += ((v.t || 0) - u.uK.value) * k; f.visible = u.uK.value > .02; if (f.userData.len) f.scale.z = f.userData.len * (.45 + .55 * u.uK.value) * (1 + Math.sin(t * 23 + f.id) * .07); } }
function slnSweep() { if (!SLNET.clones.size) return; const live = typeof NET !== 'undefined' && NET.on ? NET.peers : {};
  for (const [id, C] of SLNET.clones) { if (live[id] && performance.now() - (C.seen || 0) < 4000) continue; slnSndFree(C); scene.remove(C.root); SLNET.clones.delete(id); } }
setTimeout(() => { if (typeof NETX === 'undefined') return; NETX.out.sl = slnOut; NETX.in.sl = slnIn; }, 0);
setInterval(() => { try { slnSweep(); } catch (e) {} }, 1000);
// ---- (MP 2) THE DROPS ON THE OTHER PHONES: a bomb / jug / present leaving the bay sends 'sb' (where, its velocity, kind, an ornament's colour); the
// others draw a GHOST falling on the same arc (visual only: the blast comes through netBoom, the jug's shatter through 09j 'jg', a delivery through 12w).
// A ghost bomb / jug goes on its first touch; a ghost present bounces once and sits DELIVER.sitT s, like the real one.
const SLGHOST = [];
function slnDropSend(b) { try { if (typeof NET === 'undefined' || !NET.on || NET.myId == null || NET.replay) return; const r2 = v => Math.round(v * 100) / 100, p = b.m.position;
    netEv('sb', { p: [r2(p.x), r2(p.y), r2(p.z)], v: [r2(b.v.x), r2(b.v.y), r2(b.v.z)], k: b.kind, c: b.col || 0 }); } catch (e) {} }
function slnDropIn(m) { const kind = m.k === 'gift' || m.k === 'milk' ? m.k : 'orn'; let G = SLGHOST.find(g => !g.live && !(g.sitT > 0) && g.kind === kind);
  if (!G) { G = { m: slbMesh(kind), v: new THREE.Vector3(), kind }; scene.add(G.m); SLGHOST.push(G); }
  if (kind === 'orn' && G.m.userData.ball && m.c) G.m.userData.ball.material.color.setHex(m.c);
  G.live = true; G.age = 0; G.bnc = 0; G.sitT = 0; G.m.visible = true; G.m.position.set(m.p[0], m.p[1], m.p[2]); G.v.set(m.v[0], m.v[1], m.v[2]); try { if (typeof jvSnd === 'function') jvSnd('bomb'); } catch (e) {} }
function slnDropTick(dt) { for (const G of SLGHOST) { if (G.sitT > 0) { G.sitT -= dt; if (G.sitT <= 0) G.m.visible = false; } if (!G.live) continue; G.age += dt; G.v.y -= 18 * dt; const p = G.m.position; p.addScaledVector(G.v, dt); G.m.rotation.x += dt * 3;
    if (!(G.age > 8 || solidAt(p) || p.y <= floorBelow(p.x, p.z, p.y + 1) + .15)) continue;
    if (G.kind !== 'gift') { G.live = false; G.m.visible = false; continue; }
    if (!G.bnc && G.age < 8) { G.bnc = 1; p.y = Math.max(p.y, floorBelow(p.x, p.z, p.y + 1) + .2); G.v.set(G.v.x * .4, Math.abs(G.v.y) * .3 + 1.5, G.v.z * .4); continue; }
    G.live = false; G.sitT = typeof DELIVER !== 'undefined' ? DELIVER.sitT : 20; p.y = floorBelow(p.x, p.z, p.y + 1) + .19; G.m.rotation.set(0, G.m.rotation.y, 0); } }
/* a delivered present (12w): its ghost goes at once */
function slnGiftGone(p) { for (const G of SLGHOST) if (G.kind === 'gift' && (G.live || G.sitT > 0) && G.m.position.distanceTo(p) < 3) { G.live = false; G.sitT = 0; G.m.visible = false; } }
setTimeout(() => { if (typeof netEvent3 === 'function') netEvent3 = (f => function (P, m) { if (m && m.e === 'sb') { try { if (m.p && m.v) slnDropIn(m); } catch (e) {} return; } return f.apply(this, arguments); })(netEvent3); }, 0);
// ---- (MP 3) A PEER's SLEIGH SOUNDS: the same recorded thruster loop + sleigh bells as our own (05q_sleighsnd), driven by that peer's streamed throttle +
// speed (sl.t / sl.s), only while it flies (ridden or on autopilot), faded by its distance from our camera; freed when it parks, hides or leaves.
function slnSnd(C, v) { let ac; try { ac = audio(); } catch (e) { return; } if (!ac || ac.state !== 'running') return;
  const fly = !!(v.r || v.a) && C.root.visible, d = camera ? camera.position.distanceTo(C.root.position) : 0, near = clamp(1 - d / JSND.far, 0, 1);
  if (!fly || near <= 0) { slnSndFree(C); return; }
  if (!C.snd) { const g = ac.createGain(), bg = ac.createGain(); g.gain.value = 0; bg.gain.value = 0; g.connect(OUT()); bg.connect(OUT()); const src = sndLoop('loop_footjet', g), bs = sndLoop('sl_bells', bg); if (!src && !bs) { g.disconnect(); bg.disconnect(); return; } C.snd = { g, bg, src, bs }; }
  const S = C.snd, t = ac.currentTime, sp = clamp((v.s || 0) / JV.vF, 0, 1), th = clamp(v.t || 0, 0, 1), n2 = near * near;
  if (S.src) { S.src.playbackRate.setTargetAtTime(JSND.rate[0] + (JSND.rate[1] - JSND.rate[0]) * clamp(.6 * th + .4 * sp, 0, 1), t, .12); S.g.gain.setTargetAtTime(JSND.vol.engine * (JSND.gain[0] + (JSND.gain[1] - JSND.gain[0]) * th) * n2, t, .1); }
  if (S.bs) { S.bg.gain.setTargetAtTime(JSND.vol.bells * (JSND.bellK[0] + (JSND.bellK[1] - JSND.bellK[0]) * Math.pow(sp, .8)) * n2, t, .15); S.bs.playbackRate.setTargetAtTime(JSND.bellRate[0] + (JSND.bellRate[1] - JSND.bellRate[0]) * sp, t, .2); } }
function slnSndFree(C) { const S = C && C.snd; if (!S) return; C.snd = null; try { const ac = audio(), t = ac.currentTime; S.g.gain.setTargetAtTime(0, t, .08); S.bg.gain.setTargetAtTime(0, t, .08); setTimeout(() => { try { if (S.src) S.src.stop(); if (S.bs) S.bs.stop(); S.g.disconnect(); S.bg.disconnect(); } catch (e) {} }, 400); } catch (e) {} }
setTimeout(() => { if (window.JAX && window.JAX.sleigh) Object.assign(window.JAX.sleigh, { SLNET, SLGHOST }); }, 0);
