// ================================================================ SMART AUTO-COVER, NOT STICKY (his: "if you get up close to a half wall your guy just
// naturally ducks down near it, and it's NOT sticky ... he turns his back to the wall and crouches; if you shoot he stands up and shoots over it. Same at a
// corner: back to it, press up on the right stick and he leans around the corner and shoots; let go, back into cover. You can literally just walk away").
// PRESENTATION ONLY: movement is never touched (no snap, no lock, no along-the-wall mode). Each ~.1 s, when he is slow on the ground, short probes against
// the SAME solids the bullets use (cells + STATIC boxes, like wSolid) find a wall face within COVER.near; its height at him decides:
//   LOW    -- the top between COVER.lowMin and COVER.lowMax (a half wall): back to the wall, crouched below the lip (feet kept where the clip put them, knees
//             IK'd); FIRE (P.aimNow / input.firing / a shot just now) = he rises and turns to the aim (the muzzle lifted over the lip: coverMuzzle); released =
//             he ducks back after COVER.hold s. Crouched, his hit volume (covIn) is cut to under the lip: shots over the wall miss him; popped up = full.
//   CORNER -- a full wall with its vertical edge within COVER.edge of him: back to the wall; FIRE = he leans + steps out past the edge (the muzzle pushed past
//             the edge plane), his hit volume with him (exposed); released = back in.
// Hysteresis: a cover needs COVER.enterN probes in a row to start and COVER.exitN without to end. FLOW FIRST: off the ground (jump / jetpack), a slide,
// roll, dodge, flip, melee, wall-run, grind, the bike, a knockdown, running (> COVER.fast x RUN) or moving away from the wall = the pose eases out at once.
// No clip needed: the crouch, the turn and the lean are procedural on the shared rig (wrBones + wrLimb, 07b) -- every hero. Clips that would help: a
// 'cover_low_idle' (back to the wall, crouched, gun across the chest), 'cover_low_pop' (rise + shoulder the gun) and 'cover_lean_L/R' (the peek).
// CAMERA (COVER.cam): a small eased nudge -- over the open shoulder, a little lower in low cover -- added after the chase camera has looked (no rotation:
// it never fights his camera control). Perf PLAYER & MOVES: AUTO COVER ON / OFF, COVER CAMERA ON / OFF. Debug: JAX.cover.
const COVER = { on: (() => { try { return localStorage.getItem('santa.acover') !== '0'; } catch (e) { return true; } })(), cam: (() => { try { return localStorage.getItem('santa.ccam') !== '0'; } catch (e) { return true; } })(),
  near: .7, stay: .25, lowMin: .7, lowMax: 1.5, full: 2.0, edge: .6, fast: .5, away: 1.2, every: .1, enterN: 2, exitN: 2, hold: .15, /* (his, Dec 10: 'stop shooting, they should go back into cover quicker') was .35: a short grace so tapped fire does not bob */
  kIn: 10, kOut: 10, kCut: 10, /* (his: 'getting OUT of cover pops') every exit eases like the entry (~.3 s): a cut (jump / sprint / walk away) was 30 = ~.07 s */ popIn: 18, popOut: 16, leanOut: .3, leanMax: .95, leanRoll: .16, camSide: .32, camDown: .22, camK: 4, camLean: .15,
  turnS: 0, fyaw: null, kind: null, cand: null, nIn: 0, nOut: 0, t: 0, k: 0, pk: 0, holdT: 0, ck: 0, n: new THREE.Vector3(), tg: new THREE.Vector3(), lip: 0, es: 0, d: 0, drop: 0,
  hx: 0, hz: 0, tall: 1.8, near3: [], stat: '', cx: 0, cy: 0, camEase: 10, t3: true, skipOn: true, skipped: 0, wallHits: 0 };
// (his, on 1262) THE WALL MAGNET: at a wall EDGE she is walked softly onto a cover spot (MAG.gap off the face, MAG.inset inside the edge) and HELD there -- a
// small stick move does not break it; a clear push (over MAG.brk, scaled by MAG.strength), a sprint, a jump / dodge do, and then it stays off for MAG.cool s.
// While held the camera looks further round the edge (MAG.cam). Movement is only touched while held (the stick's small moves are eaten, a soft walk to the
// spot): walking away breaks it at once -- not sticky like Gears. Perf: COVER MAGNET ON / OFF, MAGNET STRENGTH, MAGNET RANGE.
const MAG = { on: (() => { try { return localStorage.getItem('santa.cmag') !== '0'; } catch (e) { return true; } })(), strength: (() => { try { return +(localStorage.getItem('santa.cmagS') || .6); } catch (e) { return .6; } })(),
  range: (() => { try { return +(localStorage.getItem('santa.cmagR') || 1.1); } catch (e) { return 1.1; } })(), gap: .42, inset: .3, brk: .35, cool: .8, cam: .25, held: false, coolT: 0, spot: new THREE.Vector3() };
const _cvA = new THREE.Vector3(), _cvB = new THREE.Vector3(), _cvF = [new THREE.Vector3(), new THREE.Vector3()], _cvP = new THREE.Vector3(), _cvR = new THREE.Vector3();
// the bullets' solids near him (cells + STATIC boxes), without the street plane (the probes stay above his feet)
function cvSolid(x, y, z) { if (cellAt(x, y, z)) return true; for (const b of COVER.near3) if (x > b.min.x && x < b.max.x && y > b.min.y && y < b.max.y && z > b.min.z && z < b.max.z) return true; return false; }
function cvFlowCut(P) { return !P.grounded || P.slideT > 0 || P.rollT > 0 || P.frollT > 0 || P.evadeT > 0 || P.kd || P.aflip || P.mel || P.mwp || P.wr || P.grind || P.down ||
  (typeof BIKE !== 'undefined' && BIKE.ride) || (typeof selecting !== 'undefined' && selecting); }
// (Dec 24: free running down the street comes first) fences, hedges, snowmen, letterboxes and other low things of the street and the places (12pa plcBox: b.pc) are no cover: he keeps standing and running beside them.
// Real cover there = as big as a car (GARDEN.side x GARDEN.long metres) or taller than GARDEN.top; snow forts, houses and walls he puts up himself are not touched by this.
const GARDEN = { side: 1.4, long: 3, top: 2.4 };
function cvGarden(b, y) { if (!b.pc || b.max.y - y > GARDEN.top) return false; const w = b.max.x - b.min.x, d = b.max.z - b.min.z; return Math.min(w, d) < GARDEN.side || Math.max(w, d) < GARDEN.long; }
// one probe pass: the nearest face in 8 directions at waist height, its height at him, and (a full wall) the nearest vertical edge
function cvProbe(P) { const x = P.pos.x, y = P.pos.y, z = P.pos.z, A = COVER; A.near3.length = 0;
  for (const b of sgBox(x - 3, z - 3, x + 3, z + 3)) if (b.max.x > x - 3 && b.min.x < x + 3 && b.max.z > z - 3 && b.min.z < z + 3 && b.max.y > y && b.min.y < y + 2.6 && !cvGarden(b, y)) A.near3.push(b);
  let bd = 9, bx = 0, bz = 0; const wy = y + .55, RL = A.near + (A.kind ? A.stay : 0), R = Math.max(RL, MAG.on && MAG.coolT <= 0 ? MAG.range : 0);   /* a wall edge is looked for out to the magnet's range */   /* hysteresis: once in, it holds a little further out */
  for (let a = 0; a < 8; a++) { const dx = Math.sin(a * Math.PI / 4), dz = Math.cos(a * Math.PI / 4);
    for (let t = .1; t <= R + .05 && t < bd; t += .05) if (cvSolid(x + dx * t, wy, z + dz * t)) { bd = t; bx = dx; bz = dz; break; } }
  if (bd > R + .05) return null;
  const qx = x + bx * (bd + .08), qz = z + bz * (bd + .08); let h = .4; while (h < A.full + .05 && cvSolid(qx, y + h, qz)) h += .05;
  const c = { kind: null, nx: -bx, nz: -bz, d: bd, lip: h, es: 0, tx: 0, tz: 0 };
  if (h >= A.lowMin && h <= A.lowMax) { if (bd > RL + .05) return null; c.kind = 'LOW'; return c; }
  if (h < A.full) return null;
  let best = 9; for (const sd of [1, -1]) { const tx = -bz * sd, tz = bx * sd;   /* along the face */
    for (let s = .1; s <= A.edge + .1; s += .05) { if (cvSolid(qx + tx * s, y + 1.2, qz + tz * s)) continue;
      if (s < best && !cvSolid(x + tx * (s + .3), y + 1.2, z + tz * (s + .3)) && !cvSolid(x + bx * (bd + .2) + tx * (s + .35), y + 1.2, z + bz * (bd + .2) + tz * (s + .35))) { best = s; c.tx = tx; c.tz = tz; } break; } }
  if (best > A.edge + .1) return null; if (bd > RL + .05 && !(MAG.on && MAG.coolT <= 0)) return null; c.kind = 'CORNER'; c.es = best; return c; }
// (10 update, after the clips + grIK) detection on its clock, the hysteresis, the pose
function coverTick(P, dt) { if (P.sk) return; /* (05z) ON BLADES: no cover pose layer */ const A = COVER; if (!model) return;
  const hv = Math.hypot(P.vel.x, P.vel.z), shoot = !!(P.aimNow || input.firing || P.fireCd > -.05);   /* (Dec 10) was -.25 after the last shot's cooldown: with .35 hold + the slow ease she lingered out ~.8 s */
  let cut = !A.on || cvFlowCut(P) || hv > A.fast * RUN * (A.kind ? 1.4 : 1);
  if (!cut && A.kind && A.pk < .5 && (P.vel.x * A.n.x + P.vel.z * A.n.z) > A.away) cut = true;   /* walking AWAY from the wall: out at once (not a shot's push while popped out) */
  if (cut) { A.kind = null; A.cand = null; A.nIn = A.nOut = 0; A.t = 0; }
  else if ((A.t -= dt) <= 0) { A.t = A.every; const c = cvProbe(P);
    if (c && (!A.kind || c.kind === A.kind)) { A.nOut = 0; if (!A.kind) { A.nIn = A.cand && A.cand.kind === c.kind ? A.nIn + 1 : 1; A.cand = c; if (A.nIn >= A.enterN) { A.kind = c.kind; A.pk = shoot ? 1 : 0; } } }
    else { A.nIn = 0; A.cand = null; if (A.kind && ++A.nOut >= A.exitN) A.kind = null; }
    if (c && c.kind === A.kind) { A.n.set(c.nx, 0, c.nz); A.tg.set(c.tx, 0, c.tz); A.lip = c.lip; A.es = c.es; A.d = c.d;
      if (c.kind === 'CORNER') MAG.spot.set(P.pos.x - c.nx * (c.d - MAG.gap) + c.tx * (c.es - MAG.inset), P.pos.y, P.pos.z - c.nz * (c.d - MAG.gap) + c.tz * (c.es - MAG.inset)); } }
  MAG.coolT = Math.max(0, MAG.coolT - dt); if (A.kind !== 'CORNER' || cut) MAG.held = false;
  A.k = damp(A.k, A.kind ? 1 : 0, A.kind ? A.kIn : cut ? A.kCut : A.kOut, dt); if (A.k < .002) { A.k = 0; A.kind = A.kind || null; }
  A.holdT = shoot ? A.hold : Math.max(0, A.holdT - dt); const pop = shoot || A.holdT > 0 ? 1 : 0; A.pk = damp(A.pk, pop, pop ? A.popIn : A.popOut, dt);
  // the hit volume (covIn): crouched under the lip / leaned out with him
  const kk = A.k * A.k * (3 - 2 * A.k), low = A.lipKind === 'LOW' || A.kind === 'LOW';
  A.tall = A.k > .5 && low ? Math.min(BOTX.tall, A.lip - .06 + (BOTX.tall - A.lip + .06) * A.pk) : BOTX.tall;
  const lean = A.kind === 'CORNER' || A.lipKind === 'CORNER' ? Math.min(A.leanMax, A.es + A.leanOut) * A.pk * kk : 0; A.hx = P.pos.x + A.tg.x * lean; A.hz = P.pos.z + A.tg.z * lean;
  if (A.kind) A.lipKind = A.kind; if (A.k <= 0) A.lipKind = null;
  A.stat = (A.kind || '-') + ' k' + A.k.toFixed(2) + ' pop' + A.pk.toFixed(2) + (A.kind ? ' lip' + A.lip.toFixed(2) + ' d' + A.d.toFixed(2) + (A.kind === 'CORNER' ? ' edge' + A.es.toFixed(2) : '') : '');
  A.fyaw = null; if (kk >= .003) coverPose(P, kk, lean);
  if (A.rec && A.rec.length < 600) { const B = wrBones(); if (B) { model.updateMatrixWorld(true); A.rec.push([B.Hips.getWorldPosition(_cvA).y - P.pos.y, A.k, model.rotation.y]); } } }   /* (debug) JAX.cover.COVER.rec = [] records each tick */
const _cvQ = new THREE.Quaternion();
function coverPose(P, k, lean) { const A = COVER, B = wrBones(), rc = RECS[charId]; if (!B) return; model.updateMatrixWorld(true);
  // the turn: back to the wall (facing away from it), blended to his aim while he fires
  const away = Math.atan2(A.n.x, A.n.z), dT = A.pk > .001 ? coverTurn(P, away) : 0, tgt = away + dT * A.pk; A.dTurn = dT;
  model.rotation.y += angDelta(tgt, P.yaw) * k; model.updateMatrixWorld(true); A.fyaw = P.yaw + angDelta(tgt, P.yaw) * k;   /* the body's heading: the aim layers (10) follow THIS, not the aim */
  B.LeftFoot.getWorldPosition(_cvF[0]); B.RightFoot.getWorldPosition(_cvF[1]);   /* the clip's feet AFTER the turn (taken before it, the IK crossed his legs back to the unturned spots: 'her leg turns around') */
  const cy = Math.cos(P.yaw), sy = Math.sin(P.yaw);
  if (A.lipKind === 'LOW') {   /* the crouch: his head under the lip (A.drop measured standing), out as he pops up */
    if (!A.drop || A.dropFor !== charId) { const hy = rc && rc.head ? rc.head.getWorldPosition(_cvA).y - P.pos.y : 1.5, hip = B.Hips.getWorldPosition(_cvB).y - P.pos.y;
      A.drop = clamp(hy - (A.lip - .12), .18, .48 * hip); A.dropFor = charId; }
    model.position.y -= A.drop * (1 - A.pk) * k; model.updateMatrixWorld(true);
    const fyaw = P.yaw + angDelta(tgt, P.yaw) * k; _cvP.set(Math.sin(fyaw), .15, Math.cos(fyaw));
    wrLimb(B.LeftUpLeg, B.LeftLeg, B.LeftFoot, _cvF[0], _cvP, 1); wrLimb(B.RightUpLeg, B.RightLeg, B.RightFoot, _cvF[1], _cvP, 1); }
  else if (lean > .001) {   /* the corner peek: a step out past the edge + a roll toward it */
    const wx = A.tg.x * lean, wz = A.tg.z * lean; model.position.x += wx * cy - wz * sy; model.position.z += wx * sy + wz * cy;
    const side = Math.sign(A.tg.x * Math.cos(model.rotation.y + P.yaw) - A.tg.z * Math.sin(model.rotation.y + P.yaw)) || 1;   /* + = his left */
    model.rotation.z -= side * A.leanRoll * A.pk * k; }
  model.updateMatrixWorld(true); A.dropFor = A.lipKind === 'LOW' ? A.dropFor : null; if (A.k < .01) A.drop = 0; }
// (his, on 1345: 'breaking out she turns the SHORT way, toward the camera ... roll around the corner with her BACK to the wall') the pop's turn, from facing
// off the wall (away) to the aim, picks its DIRECTION by the wall, not the shortest angle. Yaw y faces (sin y, cos y); d(facing)/dy = (cos y, -sin y), so at
// away (facing = n) turning +y moves her front along (n.z, -n.x), and s = sign((n.z, -n.x) . e) is the way that leads her FRONT toward the exit side e --
// her back slides along the wall behind her. CORNER: e = the edge side (A.tg). LOW: no edge; the side the aim is on when the pop starts, LATCHED until she is
// back down (an aim near straight over the wall no longer flips the turn mid-way). Only an aim BEHIND the wall plane (aim . n < 0) is forced; an aim still on
// the open side turns the short way, which never crosses the wall.
function coverTurn(P, away) { const A = COVER, d0 = angDelta(P.yaw, away), fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  if (A.pk < .02 || A.lipKind !== A.turnK) A.turnS = 0; A.turnK = A.lipKind;
  if (A.lipKind === 'CORNER') A.turnS = Math.sign(A.n.z * A.tg.x - A.n.x * A.tg.z) || 1;   /* the wall's own geometry, every frame (a latch carried one edge's side to the next cover) */
  else if (!A.turnS) A.turnS = Math.sign(d0) || 1;
  if (A.turnFix === false || fx * A.n.x + fz * A.n.z >= 0 || Math.sign(d0) === A.turnS) return d0;   /* (A.turnFix / A.yawFix = false: the old behaviour, A/B debug) */
  return d0 + A.turnS * 2 * Math.PI; }
// (his, on 1345: 'in cover the aim keeps her torso pointed down the camera's Z ... twisted at the waist') the aim layers that turn the chest / arms / head to
// P.yaw run with P.yaw set to the BODY's cover heading (A.fyaw: the wall pose, turning to the aim only as she pops out); restored right after
function coverYaw(f) { const P = player, A = COVER; if (A.k < .003 || A.fyaw == null || selecting || A.yawFix === false) return f(); const y = P.yaw; P.yaw = A.fyaw; try { return f(); } finally { P.yaw = y; } }
const angDelta = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
// (09 safeMuzzle) the shot clears the cover: over the lip / out past the edge
function coverMuzzle(m) { const A = COVER, P = player; if (A.k < .05 || !A.lipKind) return m;
  if (A.lipKind === 'LOW') { const y = P.pos.y + A.lip + .14; if (m.y < y) m.y = y; }
  else { const ex = P.pos.x + A.tg.x * A.es, ez = P.pos.z + A.tg.z * A.es, s = (m.x - ex) * A.tg.x + (m.z - ez) * A.tg.z; if (s < .22) { m.x += A.tg.x * (.22 - s); m.z += A.tg.z * (.22 - s); } }
  return m; }
// (12 botBullets / 12c drone) is p inside his hit volume -- cut under the lip while crouched, with him when he leans out
function covIn(p) { const P = player, A = COVER, x = A.k > 0 ? A.hx : P.pos.x, z = A.k > 0 ? A.hz : P.pos.z, tall = A.k > 0 ? A.tall : BOTX.tall;
  return p.y > P.pos.y - .05 && p.y < P.pos.y + tall && Math.hypot(p.x - x, p.z - z) < BOTX.r; }
// (10 camera, after the chase cam's lookAt) the eased nudge: translation only, along the camera's own right / up
// (his, on 1262: 'going from cover on the left to cover on the right the camera adjusts without easing at all') ONE writer, the offset itself eased (A.cx / A.cy,
// rate camEase ~ .3 s): a side swap, an enter, an exit, a peek all glide -- the side's sign is never multiplied in raw any more
function coverCam(P, dt) { const A = COVER, want = A.cam && A.lipKind ? A.k : 0; _cvR.setFromMatrixColumn(camera.matrixWorld, 0); let tx = 0, ty = 0;
  if (want > 0) { if (A.lipKind === 'CORNER') { const side = Math.sign(_cvR.x * A.tg.x + _cvR.z * A.tg.z) || 1; tx = side * (A.camSide + A.camLean * A.pk + (MAG.held ? MAG.cam : 0)) * want; }
    else { tx = A.camSide * want; ty = A.camDown * (1 - A.pk) * want; } }
  A.cx = damp(A.cx, tx, A.camEase, dt); A.cy = damp(A.cy, ty, A.camEase, dt); A.ck = Math.abs(A.cx) + Math.abs(A.cy); if (A.ck < .002) return;
  camera.position.addScaledVector(_cvR, A.cx); camera.position.y -= A.cy; camera.updateMatrixWorld(); }
// (10 update, after the wishes are made) the magnet: held = the stick's small moves are eaten and she is walked softly onto the spot
function coverMagnet(P, wish, dt) { const A = COVER; if (!MAG.on || A.kind !== 'CORNER' || A.k < .3 || cvFlowCut(P)) { MAG.held = false; return; }
  const m = Math.hypot(wish.x, wish.z), brk = MAG.brk + .5 * MAG.strength; if (m > brk) { if (MAG.held) MAG.coolT = MAG.cool; MAG.held = false; return; }   /* a clear push: off */
  MAG.held = true; const dx = MAG.spot.x - P.pos.x, dz = MAG.spot.z - P.pos.z, d = Math.hypot(dx, dz);
  if (d < .04) { wish.set(0, 0, 0); return; } const g = Math.min(1, d * (1.5 + 2.5 * MAG.strength)) * .6; wish.set(dx / d * g, 0, dz / d * g); }
// (09 updateBullets) a shot fired from cover: how far from its origin it ignores the cover piece's solids (0 = not a cover shot)
function coverShotR() { const A = COVER; A.shots = (A.shots || 0) + 1; return A.k > .05 && A.lipKind ? (A.skipOn ? A.d + 1.2 : -1) : 0; }   /* -1 = a cover shot, skip off (debug) */
setTimeout(() => {
  if (typeof perfRow === 'function') for (const [key, lsk, lbl, O = COVER] of [['on', 'santa.acover', 'AUTO COVER'], ['cam', 'santa.ccam', 'COVER CAMERA'], ['on', 'santa.cmag', 'COVER MAGNET', MAG]]) { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + (O[key] ? 'ON' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); O[key] = !O[key]; try { localStorage.setItem(lsk, O[key] ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  if (typeof perfRow === 'function') for (const [key, lsk, lbl, vals, f] of [['strength', 'santa.cmagS', 'MAGNET STRENGTH', [.3, .6, .9], v => v < .45 ? 'LIGHT' : v < .75 ? 'MEDIUM' : 'STRONG'], ['range', 'santa.cmagR', 'MAGNET RANGE', [.8, 1.1, 1.5], v => v.toFixed(1) + ' m']]) {
    const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + f(MAG[key]); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const i = vals.findIndex(v => Math.abs(v - MAG[key]) < 1e-3); MAG[key] = vals[(i + 1) % vals.length]; try { localStorage.setItem(lsk, String(MAG[key])); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  if (window.JAX) window.JAX.cover = { COVER, MAG, probe: () => cvProbe(player), covIn,
    // (headless frames) a half wall + a tall wall with a corner, as STATIC boxes with meshes, beside a spot
    testCells(x0, z0, x1, z1, h) { let n = 0; for (let i = Math.floor(x0 / CELL); i < Math.ceil(x1 / CELL); i++) for (let k = Math.floor(z0 / CELL); k < Math.ceil(z1 / CELL); k++) for (let j = 0; j < Math.round(h / CELL); j++) { addCell(i, j, k, 0x8a7f96, 1, 'base'); n++; } return n; },
    testWalls(x, z) { const mk = (x0, y0, z0, x1, y1, z1, col) => { STATIC.push({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1), m: null, hw: 1, surf: 'concrete' });
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.MeshStandardMaterial({ color: col, roughness: .85 })); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; scene.add(m); };
      mk(x - 2, 0, z + .6, x + 2, 1.1, z + 1.0, 0x8a8494); mk(x + 4, 0, z + .6, x + 7, 3, z + 1.0, 0x6a6478); } };
}, 0);

// (his, Dec 10: 'it'd be cool if they held their gun up, pointed up, when they were against the wall ... and then when you shoot you step out') COVER GUN UP:
// pressed to the wall and NOT shooting (weight COVER.k x (1 - COVER.pk)), the gun is held UP: muzzle to the sky, close in at her right shoulder, back to the wall.
// ONE-HAND (pistol, uzi, arc): the gun hand up by the shoulder; DUAL: each hand by its own shoulder; TWO-HAND (rifles, MG, shotgun, the launcher): the grip
// hand at the chest, the off hand above it on the barrel, the barrel vertical beside her head. Runs AFTER the aim layers (10, with the reload / shield poses)
// so they never pull the arms back down; the step-out (pk -> 1, COVER.popIn ~.1 s) swings it down to the aim by itself, the tuck back up. Two-bone IK on her
// own arm bones, the barrel measured off the gun (09h rlaBarrel), targets out in front of the chest (the arm-clearance rule). Perf: COVER GUN UP ON / OFF.
const CGU = { on: (() => { try { return localStorage.getItem('santa.cgunup') !== '0'; } catch (e) { return true; } })(), k: 0, one: [.2, .2, .17], two: [.15, -.02, .2], up2: .3, tilt: .12, clr: null };
const _cguXA = new THREE.Vector3(), _cguXB = new THREE.Vector3(), _cguXF = new THREE.Vector3(), _cguXR = new THREE.Vector3(), _cguXU = new THREE.Vector3(0, 1, 0), _cguXW = new THREE.Vector3(), _cguXQ = new THREE.Quaternion(), _cguXP = new THREE.Quaternion();
function cgHandUp(end, side, want, k) { if (typeof rlaBarrel !== 'function') return; const b = rlaBarrel(side, _cguXA); if (!b || b.lengthSq() < .5) return; _cguXQ.setFromUnitVectors(b, want); _cguXQ.slerp(_cguXP.identity(), 1 - k);
  end.getWorldQuaternion(_cguXP); const pw = new THREE.Quaternion(); end.parent.getWorldQuaternion(pw); end.quaternion.copy(pw.invert().multiply(_cguXQ.multiply(_cguXP))); end.updateMatrixWorld(true); }
function coverGunUp(dt) { const A = COVER, P = player, B = typeof wrBones === 'function' && wrBones(); if (!B || !model) return;
  const want = CGU.on && A.lipKind && !selecting && isGun() && !(typeof AR !== 'undefined' && AR.st) ? A.k * (1 - A.pk) : 0; CGU.k = damp(CGU.k, want, 20, dt); if (CGU.k < .003) { CGU.k = 0; return; }
  const k = CGU.k * CGU.k * (3 - 2 * CGU.k), yaw = A.fyaw ?? P.visYaw ?? P.yaw; _cguXF.set(Math.sin(yaw), 0, Math.cos(yaw)); _cguXR.set(-_cguXF.z, 0, _cguXF.x); model.updateMatrixWorld(true);
  const ch = (spine2 || B.Hips).getWorldPosition(_cguXB).clone(), w = weapon(), two = isLong() || isTube(), dual = w === 'dual';
  _cguXW.copy(_cguXU).addScaledVector(_cguXF, CGU.tilt).normalize();   /* the barrel: straight up, a touch forward (off the wall) */
  const pole = sd => new THREE.Vector3().copy(_cguXR).multiplyScalar(.75 * sd).addScaledVector(_cguXU, -.55).addScaledVector(_cguXF, -.1);
  if (two) { const g = ch.clone().addScaledVector(_cguXR, CGU.two[0]).addScaledVector(_cguXU, CGU.two[1]).addScaledVector(_cguXF, CGU.two[2]);
    wrLimb(B.RightArm, B.RightForeArm, B.RightHand, g, pole(1), k); cgHandUp(B.RightHand, 'Right', _cguXW, k);
    const o = g.clone().addScaledVector(_cguXW, CGU.up2).addScaledVector(_cguXR, -.04); wrLimb(B.LeftArm, B.LeftForeArm, B.LeftHand, o, pole(-1), k); }
  else for (const [S, sd] of dual ? [['Right', 1], ['Left', -1]] : [['Right', 1]]) { const g = ch.clone().addScaledVector(_cguXR, CGU.one[0] * sd).addScaledVector(_cguXU, CGU.one[1]).addScaledVector(_cguXF, CGU.one[2]);
    wrLimb(B[S + 'Arm'], B[S + 'ForeArm'], B[S + 'Hand'], g, pole(sd), k); cgHandUp(B[S + 'Hand'], S, _cguXW, k); }
  /* (debug) the clearance: each hand's distance from the chest axis */ const hr = B.RightHand.getWorldPosition(new THREE.Vector3()), hl = B.LeftHand.getWorldPosition(new THREE.Vector3());
  CGU.clr = { r: +Math.hypot(hr.x - ch.x, hr.z - ch.z).toFixed(2), l: +Math.hypot(hl.x - ch.x, hl.z - ch.z).toFixed(2), bar: +(rlaBarrel ? rlaBarrel('Right', new THREE.Vector3()).y : 0).toFixed(2) }; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'COVER GUN UP: ' + (CGU.on ? 'ON (gun up against the wall, down to shoot)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CGU.on = !CGU.on; try { localStorage.setItem('santa.cgunup', CGU.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); if (window.JAX) window.JAX.cgu = CGU; }, 0);
