// ---------------------------------------------------------------- THE CENTIPEDE (build 241, his: "integrate classic retro arcade games into this game in
// 3-D... picture the cube, and this worm-like sectioned bad guy walking in a grid-like fashion up and around the grid, but it can also climb up and
// over structures... shoot a section and it splits in half, and the two sections go opposite directions. You can jump over it, shoot down, shoot
// from the side. A big sectioned worm.") First home: the CUBE ZONE (?zone=cube).
// THE GRID: a coarse 1 m VOXEL lattice in WORLD space (2 x 2 x 2 of the 0.5 m cells; the cube's faces sit on voxel planes). A voxel is SOLID when
// it is inside the cube body or holds ANY cell. A crawler is (voxel p, heading d, up u) -- axis vectors, so every face / block side is the same
// rule (no GF frame needed: the lattice IS the frame, and a cube edge is just a convex corner):
//   * p+d solid            -> CONCAVE: turn up it in place (d = u, u = -d): it climbs a wall / a block's face
//   * p+d free, supported  -> step on (the support is p+d-u)
//   * p+d free, nothing under it -> CONVEX: wrap round the corner to p+d-u (d = -u, u = d): over a block's top edge, down its far side,
//     over a CUBE EDGE onto the next face
//   * ARCADE: blocked by a wall taller than CEN.climb, or every CEN.lane steps, it SHIFTS ONE LANE sideways (toward her) and REVERSES
// THE BODY follows the head's exact path (a trail of nodes), eased between nodes, an arc over convex corners, a little wiggle.
// SHOOT IT APART: each segment a target in `golems` (a proxy, like the flyer) -- bullets, blasts, melee reach it. A destroyed segment SPLITS the
// chain: the front keeps going, the back grows a head and runs the OPPOSITE way (its trail reversed); the dead segment leaves a BLOCK (a real
// 1 m cube of PJ cells: an obstacle both ways, shootable). Shorter = faster. The head pops bigger.
// DRAWN: 3 instanced meshes (shell, neon band, head eyes) for every centipede -- 3 draws, materials warmed at spawn, no lights.
const CEN = { on: true, max: 72, len: 12, hp: 1, headHp: 2, step: [.13, .3], climb: 3, lane: [9, 20], hurtR: .95, push: 9, hitCd: .9, respawn: 6, count: 2, sz: 1, brick: .47,
  cols: [[2.6, .3, 1.7], [.3, 2.2, 2.6]], headCol: [2.8, 2.2, .3], eye: [3.2, .25, .2], blockFam: 'pj2', blockHp: 3,
  /* (build 246, his: "a combination of SNAKE and CENTIPEDE") it roams all six faces and EATS -- glowing food on the cube, and the other enemies its head runs into -- and GROWS */
  cap: 24, food: 10, foodR: 1.15, eatR: 1.35, steer: [3, 7], seek: 14, herR: 9, gulpV: 14 };
try { const v = localStorage.getItem('santa.centi'); if (v === '0') CEN.on = false; } catch (e) {}
const centis = []; let cenStarted = false, cenWait = 0, cenHurtT = 0, cenWarm = false, cenId = 1;
const _cnA = new THREE.Vector3(), _cnB = new THREE.Vector3(), _cnC = new THREE.Vector3(), _cnQ = new THREE.Quaternion(), _cnQ2 = new THREE.Quaternion(), _cnM = new THREE.Matrix4(), _cnS = new THREE.Vector3(), _cnX = new THREE.Vector3(), _cnCol = new THREE.Color();
// ---- the voxel lattice (1 m) over the cells (0.5 m) + the cube body
function cenSolid(x, y, z) {
  if (CZ.on) { const c = CZ.c, h = CZ.h; if (x >= c.x - h && x < c.x + h && y >= c.y - h && y < c.y + h && z >= c.z - h && z < c.z + h) return true; }
  if (CHV.B && !CHV.dead) { const c = CHV.B.c, h = CHV.B.h; if (x >= c.x - h && x < c.x + h && y >= c.y - h && y < c.y + h && z >= c.z - h && z < c.z + h) return true; } /* (8xx) the cube hive's body (05d) */
  const i = x * 2, j = y * 2, k = z * 2;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let d = 0; d < 2; d++) if (cells.has(key(i + a, j + b, k + d))) return true;
  return false; }
const cenS = v => cenSolid(v.x, v.y, v.z);
const cenNode = (p, d, u) => ({ p: p.clone(), d: d.clone(), u: u.clone() });
// ---- drawing: shell (lit, dark metal, tinted), band (neon, HDR), eyes (heads only)
// (build 429, his: "It should be BIGGER: made of sets of bricks, sets of EIGHT (2x2x2)") a segment = 8 painted, bevelled BRICKS (0.5 m, the level's
// own cell size) filling its whole 1 m voxel -- the same 2 x 2 x 2 as the block it leaves. One instanced draw for every brick of every centipede.
const cenGeo = (() => { const b = CEN.brick, i = b * .84, g = [new THREE.BoxGeometry(b, i, i), new THREE.BoxGeometry(i, b, i), new THREE.BoxGeometry(i, i, b)]; /* a stepped bevel */
  return mergeGeometries(g.map(x => { x.deleteAttribute('uv'); return x; })); })();
const CENBR = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) CENBR.push({ m: new THREE.Matrix4().makeTranslation(a * .25, b * .25, c * .25), par: (a + b + c + 3) / 2 % 2, top: b > 0 });
const _cnM2 = new THREE.Matrix4();
const cenBandGeo = (() => { const s = CEN.sz, a = new THREE.BoxGeometry(s * 1.03, s * .09, s * 1.03), b = new THREE.BoxGeometry(s * .09, s * .06, s * 1.03); b.translate(0, s * .5, 0); /* a neon belt in the brick seam + a spine stripe */
  return mergeGeometries([a, b].map(x => { x.deleteAttribute('uv'); return x; })); })();
const cenEyeGeo = (() => { const s = CEN.sz, e = []; for (const sx of [-.2, .2]) { const g = new THREE.BoxGeometry(.16, .14, .06); g.translate(sx * s, s * .14, s * .5 + .02); e.push(g); }
  const m = new THREE.BoxGeometry(s * .62, .05, .05); m.translate(0, -s * .14, s * .5 + .02); e.push(m); /* a mandible bar */
  return mergeGeometries(e.map(x => { x.deleteAttribute('uv'); return x; })); })();
const cenShellMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35, metalness: .55 });
const cenBandMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
const cenEyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...CEN.eye), toneMapped: false });
let cenShell = null, cenBand = null, cenEyes = null;
function cenMeshes() { if (cenShell) return;
  const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, _cnCol.setRGB(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
  cenShell = mk(cenGeo, cenShellMat, CEN.max * 8); cenShell.castShadow = true; cenShell.userData.shKeep = 1; cenBand = mk(cenBandGeo, cenBandMat, CEN.max); cenEyes = mk(cenEyeGeo, cenEyeMat, CEN.max); }
// ---- spawn: a chain coiled at one voxel (it unfurls out of the ground as it goes)
function spawnCentipede(at, n = CEN.len, d) {
  cenMeshes(); if (!at) return null;
  const p = new THREE.Vector3(Math.floor(at.x), Math.floor(at.y), Math.floor(at.z));
  let u = new THREE.Vector3(); gravUp(_cnA.set(p.x + .5, p.y + .5, p.z + .5), u); if (GF.kind === 'flat') u.set(0, 1, 0);
  // lift out of anything solid, onto the surface
  for (let q = 0; q < 12 && cenS(p); q++) p.add(u);
  if (!d) { const ax = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)].filter(a => Math.abs(a.dot(u)) < .5); d = ax[Math.floor(Math.random() * ax.length)]; }
  const C = { id: cenId++, trail: [], segs: [], f: 0, lane: new THREE.Vector3().crossVectors(u, d), laneN: Math.floor(rand(...CEN.lane)), steerN: 3, turnT: 0, alive: true, gulps: [] };
  for (let i = 0; i <= n; i++) C.trail.push(cenNode(p, d, u));
  for (let i = 0; i < n; i++) C.segs.push(cenSeg(C, i === 0, i));
  centis.push(C);
  if (!cenWarm) { cenWarm = true; try { cenShell.count = 8; cenBand.count = cenEyes.count = 1; warmObj(cenShell); warmObj(cenBand); warmObj(cenEyes); } catch (e) {} }
  return C; }
function cenSeg(C, head, i) { const s = { C, head, hp: head ? CEN.headHp : CEN.hp, flash: 0, ph: rand(0, 6.28), col: CEN.cols[i % 2], pos: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion(), alive: true };
  s.G = { centi: s, c: s.pos, pos: new THREE.Vector3(), alive: true, drop: 0, hp: 1, r: .6, h: 1.0, cy: .5, vel: new THREE.Vector3(), yaw: 0 }; golems.push(s.G); return s; }
// ---- THE HEAD'S STEP: one voxel move by the rules above; turned = it changed heading (the tell)
function cenStep(C) { cenCur = C;
  cenOccBuild(C);
  const H = C.trail[0], p = H.p, P = player; let d = H.d.clone(), u = H.u.clone(), turned = false;
  // lost its footing (the block under it was shot out): grab any solid neighbour, else fall toward the field's centre
  if (!cenB(_cnA.copy(p).sub(u))) { let got = false;
    for (const a of [d.clone(), d.clone().negate(), C.lane.clone(), C.lane.clone().negate(), u.clone()]) if (cenB(_cnA.copy(p).add(a))) { const nu = a.clone().negate(); if (Math.abs(nu.dot(d)) > .5) d.copy(u); u.copy(nu); got = true; break; }
    if (!got) { gravUp(_cnA.set(p.x + .5, p.y + .5, p.z + .5), u); if (Math.abs(u.dot(d)) > .5) d.crossVectors(u, C.lane).normalize().round(); return cenPush(C, p.clone().sub(u), d, u, false); } }
  // the lane: always perpendicular to d and u; it leans toward her
  C.lane.crossVectors(u, d).round(); if (C.lane.lengthSq() < .5) C.lane.set(0, 0, 0);
  const tgt = cenTarget(C, _cnC.set(p.x + .5, p.y + .5, p.z + .5)); _cnB.subVectors(tgt, _cnC); _cnB.addScaledVector(u, -_cnB.dot(u)); if (C.lane.dot(_cnB) < -1.5) C.lane.negate();
  // SNAKE STEER: every few steps it turns 90 deg toward what it wants (food on another face: toward that edge)
  if (--C.steerN <= 0) { C.steerN = Math.floor(rand(...CEN.steer)); const L = _cnB.length();
    if (L > 1.5 && d.dot(_cnB) < .35 * L && C.lane.dot(_cnB) > 0) { const q = p.clone().add(C.lane); if (!cenB(q)) { const nd = C.lane.clone(); C.lane.copy(d).negate(); d = nd; turned = true; } } }
  const laneShift = () => { for (const s of [C.lane.clone(), C.lane.clone().negate()]) { const q = p.clone().add(s); if (!cenB(q) && cenB(_cnA.copy(q).sub(u))) { C.lane.copy(s); return cenPush(C, q, d.clone().negate(), u, true); } } return null; };
  if (--C.laneN <= 0) { C.laneN = Math.floor(rand(...CEN.lane)); const r = laneShift(); if (r) return r; }
  for (let tries = 0; tries < 4; tries++) {
    const fw = _cnA.copy(p).add(d);
    if (cenB(fw)) { // a wall ahead: climb it (if it is short enough) or shift lane + reverse, the arcade way
      let hgt = 0; for (let h = 0; h <= CEN.climb && cenB(_cnB.copy(fw).addScaledVector(u, h)); h++) hgt = h + 1;
      const goingDown = d.dot(gravUp(_cnX2.set(p.x + .5, p.y + .5, p.z + .5), _cnX3)) < -.5; /* (puzzle kit) heading DOWN a block's side, the 'wall' ahead is the floor: just turn onto it (it used to read as too tall and reverse -- it could never step down off a block) */
      if (!goingDown && (hgt > CEN.climb || Math.random() < .25)) { const r = laneShift(); if (r) return r; }
      const nd = u.clone(), nu = d.clone().negate(); d = nd; u = nu; turned = true; continue; } // concave: turn up it, in place
    if (cenB(_cnB.copy(fw).sub(u))) return cenPush(C, fw.clone(), d, u, turned);   // supported: step on
    return cenPush(C, fw.clone().sub(u), u.clone().negate(), d, true);              // convex: round the corner (a block's top edge, a cube edge)
  }
  if (!cenB(_cnA.copy(p).add(u))) return cenPush(C, p.clone().add(u), u.clone(), d.clone().negate(), true); // boxed in: climb out
  cenReverse(C); return true; } // boxed in by itself too: the tail becomes the head
// (build 243, his: "is it supposed to be able to go through itself?") SELF-COLLISION, snake-style: every centipede's body is SOLID to every head
// (cenB = the lattice + the voxels the bodies hold; a vacating tail's node is free). It turns, shifts lane or climbs over a body like a block;
// boxed in completely it REVERSES -- the tail becomes the head.
const _cnX2 = new THREE.Vector3(), _cnX3 = new THREE.Vector3();
const cenOcc = new Set(); const cenVK = v => v.x + ',' + v.y + ',' + v.z;
function cenOccBuild(C0) { cenOcc.clear(); for (const C of centis) { if (!C.alive) continue; const n = C.segs.length; for (let i = C === C0 ? 1 : 0; i < n; i++) cenOcc.add(cenVK(C.trail[i].p)); } }
let cenCur = null; /* (puzzle kit) the stepping centipede: its optional FENCE (C.fence(v) -> true = solid to it) keeps a puzzle's centipede in its stage (05h) */
const cenB = v => cenS(v) || cenOcc.has(cenVK(v)) || !!(cenCur && cenCur.fence && cenCur.fence(v));
function cenReverse(C) { const n = C.segs.length; if (n < 2) { const H = C.trail[0]; H.d.negate(); return; }
  const old = C.segs[0]; C.trail = C.trail.slice(0, n + 1).reverse().map(x => cenNode(x.p, x.d.clone().negate(), x.u)); C.segs.reverse(); C.f = 1 - C.f;
  old.head = false; cenHead(C.segs[0]); C.turnT = .4; C.gulps = C.gulps.map(g => n - g); }
function cenPush(C, p, d, u, turned) { C.trail.unshift(cenNode(p, d, u)); C.trail.length = C.segs.length + 1; if (turned) C.turnT = .25; return turned; }
// ---- hits
function centiHurt(s, dmg, push, at) {
  if (!s.alive) return; s.hp -= dmg; s.flash = .12; sfxSet('imp_metal', .35, 1.3, 1.5);
  if (s.hp <= 0) centiKill(s, push || new THREE.Vector3(), at); }
function centiKill(s, push, at) {
  const C = s.C, k = C.segs.indexOf(s); if (k < 0) return; s.alive = false; s.G.alive = false; const gi = golems.indexOf(s.G); if (gi >= 0) golems.splice(gi, 1);
  const c = s.pos.clone(), head = s.head;
  // THE POP (the head's is bigger)
  powerBurst(c, head ? POWER.per.kasa / 2 : POWER.per.wasp);
  const N = head ? 26 : 12; for (let q = 0; q < N; q++) spark(c, new THREE.Vector3(rand(-6, 6), rand(-2, 6), rand(-6, 6)), rand(.25, .5), rand(.18, .34), 8 + Math.floor(rand(0, 4)), q % 2 ? s.col : head ? CEN.headCol : facE([2, 2, 2]), { drag: 2.5 });
  for (let q = 0; q < (head ? 7 : 3); q++) puff(c, new THREE.Vector3(rand(-2, 2), rand(-1, 2), rand(-2, 2)), rand(.4, .8), .2, .8, facE(0x5a5048), facE(0x2c2a28), false, .6, 1.6, .3);
  if (head) { explodeSmall(c); sfxSet('boom', .55, 1.1, 1.3); shake = Math.max(shake, .22); } else { sfxSet('boom', .3, 1.6, 1.9); shake = Math.max(shake, .08); }
  // THE BLOCK it leaves (the voxel it is nearest): a real 1 m cube of cells -- an obstacle for every centipede, she can shoot it out
  const node = C.trail[C.f < .5 ? k + 1 : k]; if (node) cenBlock(node.p, node.u, head ? CEN.headCol : s.col);
  // SPLIT: front = segs[0..k-1] keeps going; back = segs[k+1..] reversed (its tail becomes a head, retracing the path the other way)
  const n = C.segs.length, front = C.segs.slice(0, k), back = C.segs.slice(k + 1);
  if (k === 0) { // the head: the rest keeps going, the next segment grows a head
    C.segs = back; C.trail.shift(); if (back.length) cenHead(back[0]); }
  else { C.segs = front; const rev = C.trail.slice(k + 1, n + 1).reverse(); C.trail.length = k + 1;
    if (back.length) { const B = { id: cenId++, trail: rev.map(x => cenNode(x.p, x.d.clone().negate(), x.u)), segs: back.reverse(), f: 1 - C.f, lane: C.lane.clone().negate(), laneN: Math.floor(rand(...CEN.lane)), steerN: 3, turnT: .3, alive: true, gulps: [], fence: C.fence, goal: C.goal /* (puzzle kit) the back half keeps the fence + patrol */ };
      for (const t of B.segs) t.C = B; cenHead(B.segs[0]); centis.push(B); flyBeep(c, 700, .12); } }
  if (!C.segs.length) C.alive = false; }
function cenHead(s) { if (s.head) return; s.head = true; s.hp = Math.max(s.hp, CEN.headHp); s.flash = .2; }
function cenBlock(v, u, col) { const P = player; if (cenS(v)) return; _cnA.set(v.x + .5, v.y + .5, v.z + .5); gravUp(_cnA, _cnB);
  if (_cnC.copy(P.pos).addScaledVector(_cnB, .9).distanceTo(_cnA) < 1.3) return; // never inside her
  const sid = nextSid++, M = { v: v.clone(), hp: CEN.blockHp, keys: [], sid };
  /* (build 430, his: "when you shoot a segment it turns into bricks") its 8 bricks BREAK LOOSE: the top course (away from the face it walked on) mostly
     flies off as brick-size debris in its colour; the rest SETTLE as level bricks -- the shootable block (the mushroom) */
  const dc = col ? new THREE.Color(col[0] * .3 + .08, col[1] * .3 + .08, col[2] * .3 + .08).getHex() : FAMCOL[CEN.blockFam];
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let d = 0; d < 2; d++) { const i = v.x * 2 + a, j = v.y * 2 + b, k = v.z * 2 + d;
    if (u && (a - .5) * u.x + (b - .5) * u.y + (d - .5) * u.z > 0 && Math.random() < .65) { const x = (i + .5) * CELL, y = (j + .5) * CELL, z = (k + .5) * CELL;
      spawnDebris(x, y, z, (x - _cnA.x) * rand(5, 10) + u.x * rand(3, 6), (y - _cnA.y) * rand(5, 10) + u.y * rand(3, 6) + rand(1, 3), (z - _cnA.z) * rand(5, 10) + u.z * rand(3, 6), dc, CELL * .82, rand(1.6, 2.6), 8, CEN.blockFam); continue; }
    addCell(i, j, k, FAMCOL[CEN.blockFam], sid, CEN.blockFam); const cl = cells.get(key(i, j, k)); if (cl) { cl.anchored = true; M.keys.push(cl.K); } }
  if (M.keys.length) cenBlocks.set(cenVK(v), M); }
// ---- per frame (WORLD space: called after gravOut)
function updateCentipedes(dt) {
  if (!cenShell && !(CEN.on && CZ.on)) return;
  if (!CEN.on || selecting) { if (cenShell) cenShell.visible = cenBand.visible = cenEyes.visible = false; return; }
  // the sandbox: the cube zone only, once she stands on it; a new pair once they are all cleared
  if (CZ.on && CZ.built && GF.kind === 'cube' && !cenStarted) { cenStarted = true; for (let q = 0; q < CEN.count; q++) cenSpawnNear(q); }
  if (cenStarted && !centis.length) { cenWait += dt; if (cenWait > CEN.respawn) { cenWait = 0; for (let q = 0; q < CEN.count; q++) cenSpawnNear(q); } }
  if (!cenShell) return; cenShell.visible = cenBand.visible = cenEyes.visible = true;
  const P = player; cenHurtT = Math.max(0, cenHurtT - dt); let ni = 0, ne = 0;
  gravUp(P.pos, _cnX); const herC = new THREE.Vector3().copy(P.pos).addScaledVector(_cnX, .6), herH = new THREE.Vector3().copy(P.pos).addScaledVector(_cnX, 1.3);
  for (let ci = centis.length - 1; ci >= 0; ci--) { const C = centis[ci];
    if (!C.alive || !C.segs.length) { centis.splice(ci, 1); continue; }
    const n = C.segs.length, T = CEN.step[0] + (CEN.step[1] - CEN.step[0]) * Math.min(1, (n - 1) / (CEN.len - 1)); // shorter = faster
    C.f += dt / T; while (C.f >= 1) { C.f -= 1; if (cenStep(C)) flyBeep(C.trail[0].p.clone().addScalar(.5), 520 + 90 * Math.random(), .07, true); }
    C.turnT = Math.max(0, C.turnT - dt); const e = C.f * C.f * (3 - 2 * C.f);
    cenEat(C); for (let g = C.gulps.length - 1; g >= 0; g--) { C.gulps[g] += dt * CEN.gulpV; if (C.gulps[g] > C.segs.length + 1) { C.gulps.splice(g, 1); cenGrow(C); } }
    for (let i = 0; i < n; i++) { const s = C.segs[i], A = C.trail[i + 1], B = C.trail[i];
      // eased between its two nodes; an ARC over a convex corner (a diagonal move); a little wiggle
      _cnA.set(A.p.x + .5, A.p.y + .5, A.p.z + .5).addScaledVector(A.u, -(1 - CEN.sz) / 2); _cnB.set(B.p.x + .5, B.p.y + .5, B.p.z + .5).addScaledVector(B.u, -(1 - CEN.sz) / 2);
      s.pos.lerpVectors(_cnA, _cnB, e); const diag = Math.abs(B.p.x - A.p.x) + Math.abs(B.p.y - A.p.y) + Math.abs(B.p.z - A.p.z) > 1.5;
      if (diag) s.pos.addScaledVector(_cnC.addVectors(A.u, B.u).normalize(), .32 * Math.sin(Math.PI * e));
      s.up.copy(A.u).lerp(B.u, e).normalize();
      cenQ(A.d, A.u, _cnQ); cenQ(B.d, B.u, _cnQ2); s.q.slerpQuaternions(_cnQ, _cnQ2, e);
      const side = _cnX.set(1, 0, 0).applyQuaternion(s.q); s.pos.addScaledVector(side, Math.sin(clock * 9 - i * .8 + s.ph * .1) * .07).addScaledVector(s.up, Math.abs(Math.sin(clock * 9 - i * .8)) * .05);
      // the proxy target: a world-Y cylinder round the segment
      s.G.pos.set(s.pos.x, s.pos.y - .5, s.pos.z);
      // THREAT: touch = hurt + knocked back off it
      if (cenHurtT <= 0 && !P.kd && !P.down && (s.pos.distanceTo(herC) < CEN.hurtR || s.pos.distanceTo(herH) < CEN.hurtR * .8)) { cenHurtT = CEN.hitCd;
        const k = _cnC.subVectors(herC, s.pos); gravUp(P.pos, _cnX); k.addScaledVector(_cnX, -k.dot(_cnX)); if (k.lengthSq() < 1e-3) k.copy(B.d); k.normalize();
        P.vel.addScaledVector(k, CEN.push).addScaledVector(_cnX, 6); P.grounded = false; P.blastT = .3; P.hitT = .55; P.hitN = (P.hitN || 0) + 1; P.hitDmg = Math.max(P.hitDmg || 0, s.head ? 2 : 1);
        shake = Math.max(shake, .25); sfxSet('mhit', .7, .9, 1.1); }
      // draw
      s.flash = Math.max(0, s.flash - dt); let sc = s.head ? 1.12 + (C.turnT > 0 ? .1 * Math.sin(C.turnT * 40) : 0) : 1 - Math.min(.18, i * .006); { let b = 0; for (const g of C.gulps) b = Math.max(b, Math.exp(-(g - i) * (g - i) * .6)); sc *= 1 + .38 * b; } /* the gulp travels down */
      _cnM.compose(s.pos, s.q, _cnS.set(sc, sc, sc)); if (ni >= CEN.max) continue;
      cenBand.setMatrixAt(ni, _cnM);
      const fl = s.flash > 0 ? 1 : 0, bc = s.head ? CEN.headCol : s.col;
      for (let q = 0; q < 8; q++) { const B = CENBR[q], k = ni * 8 + q; cenShell.setMatrixAt(k, _cnM2.multiplyMatrices(_cnM, B.m)); /* each brick painted: a two-tone checker in the segment's colour */
        const t = B.par ? .34 : .2; if (fl) _cnCol.setRGB(3, 3, 3); else if (s.head) _cnCol.setRGB(.7 * (B.par ? 1 : .75), .55 * (B.par ? 1 : .75), .18); else _cnCol.setRGB(s.col[0] * t + .1, s.col[1] * t + .1, s.col[2] * t + .1);
        cenShell.setColorAt(k, _cnCol); }
      cenBand.setColorAt(ni, fl ? _cnCol.setRGB(4, 4, 4) : _cnCol.setRGB(bc[0], bc[1], bc[2]));
      ni++; if (s.head) { cenEyes.setMatrixAt(ne, _cnM); const g = C.turnT > 0 ? 1.8 : 1; cenEyes.setColorAt(ne, _cnCol.setRGB(g, g, g)); ne++; } } }
  cenShell.count = ni * 8; cenBand.count = ni; cenEyes.count = ne; cenFoodTick(dt); cenBlockTick();
  for (const m of [cenShell, cenBand, cenEyes]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
function cenQ(d, u, out) { _cnC.crossVectors(u, d); return out.setFromRotationMatrix(_cnM.makeBasis(_cnC, u, d)); }
function cenSpawnNear(q) { // on the cube's top face, away from her, on a free voxel
  if (!CZ.on) return; const c = CZ.c, y = c.y + CZ.h;
  for (let t = 0; t < 30; t++) { const a = rand(0, 6.28) + q * 3, r = rand(8, 16), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (!cenSolid(Math.floor(x), y, Math.floor(z))) return spawnCentipede(new THREE.Vector3(x, y, z)); } }
function cenSetOn(v) { CEN.on = v; try { localStorage.setItem('santa.centi', v ? '1' : '0'); } catch (e) {}
  if (!v) { for (const C of centis) for (const s of C.segs) { s.G.alive = false; const i = golems.indexOf(s.G); if (i >= 0) golems.splice(i, 1); } centis.length = 0; cenStarted = false; } }
// ---- the CENTIPEDE ON / OFF switch on the perf panel + the debug hook (after every part has run)
setTimeout(() => {
  const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); const lbl = () => b.textContent = 'CENTIPEDE ' + (CEN.on ? 'ON' : 'OFF'); lbl();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cenSetOn(!CEN.on); lbl(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  if (window.JAX) window.JAX.centipede = { CEN, centis, spawn(n = CEN.len, at) { const P = player; gravUp(P.pos, _cnX); const f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
      return spawnCentipede(at || P.pos.clone().addScaledVector(gravDir(f), 6).addScaledVector(_cnX, .5), n); },
    info: () => centis.map(C => ({ id: C.id, n: C.segs.length, head: C.trail[0].p.toArray(), d: C.trail[0].d.toArray(), u: C.trail[0].u.toArray(), hp: C.segs.map(s => s.hp), gulps: C.gulps.length })),
    feed(ci = 0) { const C = centis[ci]; if (C) C.gulps.push(0); }, food: () => cenFood.map(F => F.w.toArray().map(Math.round)),
    aimTest(t = 0) { const P = player; gravUp(P.pos, _cnX); const fw = gravDir(new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw))); /* (debug) the touch assist's pick for a level shot from her muzzle: the shot's slope */
      const from = P.pos.clone().addScaledVector(_cnX, 1.4), dir = fw.clone(); gravLocalDo(() => aimY(from, dir)); return +dir.dot(_cnX).toFixed(3); },
    block(dist = 4) { const P = player; gravUp(P.pos, _cnX); const fw = gravDir(new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw))), c = P.pos.clone().addScaledVector(fw, dist).addScaledVector(_cnX, .5);
      const v = new THREE.Vector3(Math.floor(c.x), Math.floor(c.y), Math.floor(c.z)); cenBlock(v); return v.toArray(); },
    blocks: () => [...cenBlocks.values()].map(M => ({ v: M.v, hp: M.hp })),
    step(n = 1) { for (let q = 0; q < n; q++) for (const C of [...centis]) if (C.alive) cenStep(C); }, /* (debug) march every head n steps at once */
    kill(ci = 0, k = 0) { const C = centis[ci]; if (C && C.segs[k]) centiKill(C.segs[k], new THREE.Vector3(), null); }, on: cenSetOn };
}, 0);
// ---- (build 246) SNAKE: FOOD + EATING + GROWING. Food = glowing pellets on free surface voxels all over the cube (CEN.food at a time, one
// instanced draw); she can grab one first (a small power burst) to starve it. Its head also SWALLOWS the other enemies it runs into (wasps, flyers
// low enough, golems) -- gone, no reward for her. Each meal = a GULP: a bulge runs head -> tail, and at the tail a new segment grows (to CEN.cap).
// Halves grow on their own, so a split left alive is a real risk.
const cenFood = []; let cenFoodM = null;
const cenFoodMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.6, .8), toneMapped: false });
function cenTarget(C, at) { const P = player; if (C.goal) { const g = C.goal(C, at); if (g) return g; } /* (puzzle kit) a puzzle's centipede patrols its stage (05h) */ if (C.chv) { if (GF.orb && GF.orb.own === 0 && at.distanceTo(P.pos) < CEN.herR * 2.5) return P.pos; return C.wander || (C.wander = new THREE.Vector3().randomDirection().multiplyScalar(40).add(CHV.B.c)); } /* (8xx) the cube hive's keeper: only while the cube owns her */ if (at.distanceTo(P.pos) < CEN.herR) return P.pos;
  let best = null, bd = CEN.seek * CEN.seek; for (const F of cenFood) { const d = F.w.distanceToSquared(at); if (d < bd) { bd = d; best = F.w; } }
  for (const G of golems) if (G.alive && !G.centi && !G.robot && !G.kasa) { const d = G.pos.distanceToSquared(at); if (d < bd) { bd = d; best = G.pos; } }
  return best || (C.wander || (C.wander = new THREE.Vector3().randomDirection().multiplyScalar(60).add(CZ.c))); }
function cenEat(C) { const s = C.segs[0]; if (!s || !s.head) return; const h = s.pos;
  for (let i = cenFood.length - 1; i >= 0; i--) if (cenFood[i].w.distanceTo(h) < CEN.foodR) { cenGulp(C, cenFood[i].w); cenFood.splice(i, 1); C.wander = null; }
  for (const G of [...golems]) { if (!G.alive || G.centi || G.robot || G.kasa) continue; _cnA.copy(G.pos); _cnA.y += G.cy || .5;
    if (_cnA.distanceTo(h) < CEN.eatR) { cenSwallow(G); cenGulp(C, _cnA); } } }
function cenGulp(C, at) { if (C.segs.length + C.gulps.length >= CEN.cap) return; C.gulps.push(0); C.turnT = .35;
  for (let q = 0; q < 10; q++) spark(at, new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(.2, .4), rand(.15, .28), 8 + Math.floor(rand(0, 4)), facE([.5, 2.6, .8]), { drag: 3 });
  sfxSet('imp_knock', .5, .55, .65); flyBeep(at, 300, .12); }
function cenSwallow(G) { // eaten whole: out of the world, no reward; the flyers / wasps come back on their own respawn
  G.alive = false; const i = golems.indexOf(G); if (i >= 0) golems.splice(i, 1);
  const O = G.flyer || G.wasp; if (O) { O.alive = false; O.deadT = 0; scene.remove(O.root); if (O.bomb) { scene.remove(O.bomb.g); scene.remove(O.bomb.ring); O.bomb = null; } }
  else if (G.m) scene.remove(G.m);
  puff(G.pos.clone(), new THREE.Vector3(0, 1, 0), .4, .3, 1, facE(0x80ff90), facE(0x206030), true, .8, 2); }
function cenGrow(C) { if (C.segs.length >= CEN.cap || !C.segs.length) return; const L = C.trail[C.trail.length - 1];
  C.trail.push(cenNode(L.p, L.d, L.u)); const s = cenSeg(C, false, C.segs.length); s.flash = .25; C.segs.push(s); }
function cenFoodTick(dt) { if (!CZ.on || !cenStarted) return;
  if (!cenFoodM) { cenFoodM = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.22), cenFoodMat, 24); cenFoodM.frustumCulled = false; cenFoodM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(cenFoodM); try { warmObj(cenFoodM); } catch (e) {} }
  cenFoodM.visible = CEN.on;
  if (cenFood.length < CEN.food && Math.random() < dt * 1.5) cenFoodDrop();
  const P = player; gravUp(P.pos, _cnX); _cnC.copy(P.pos).addScaledVector(_cnX, .6);
  let n = 0; for (let i = cenFood.length - 1; i >= 0; i--) { const F = cenFood[i]; F.t += dt;
    if (F.w.distanceTo(_cnC) < 1.0) { powerBurst(F.w, 1); sfxSet('ui', .4, 1.5, 1.7); cenFood.splice(i, 1); continue; } // she takes it first
    const sc = Math.min(1, F.t * 3) * (1 + .15 * Math.sin(F.t * 6)); _cnA.copy(F.w).addScaledVector(F.u, Math.sin(F.t * 2.5) * .08);
    _cnQ.setFromAxisAngle(F.u, F.t * 2); _cnM.compose(_cnA, _cnQ, _cnS.set(sc, sc, sc)); if (n < 24) cenFoodM.setMatrixAt(n++, _cnM); }
  cenFoodM.count = n; cenFoodM.instanceMatrix.needsUpdate = true; }
function cenFoodDrop() { const c = CZ.c, h = CZ.h, f = Math.floor(rand(0, 6)), ax = f >> 1, sg = f & 1 ? -1 : 1;
  const v = new THREE.Vector3(Math.floor(c.x + rand(-h + 1, h - 1)), Math.floor(c.y + rand(-h + 1, h - 1)), Math.floor(c.z + rand(-h + 1, h - 1)));
  v.setComponent(ax, sg > 0 ? c.getComponent(ax) + h : c.getComponent(ax) - h - 1); const u = new THREE.Vector3().setComponent(ax, sg);
  for (let q = 0; q < 8 && cenS(v); q++) v.add(u); if (cenS(v)) return;
  cenFood.push({ w: new THREE.Vector3(v.x + .5, v.y + .5, v.z + .5).addScaledVector(u, -.15), u, t: 0 }); }
// ---- (build 251, his: "when you shoot the centipede and the blocks become part of the level, you can't shoot the blocks to break them") THE
// MUSHROOMS: each 1 m block it leaves is ONE target with CEN.blockHp hits (the arcade mushroom). Why shots missed: a bullet only chipped one of its
// eight 0.5 m cells, and the worm's surviving segments sit right beside / in that voxel, their hit cylinders took the shot first. Now bulletHit
// asks centiShot BEFORE the enemies: a shot anywhere in the voxel hits the block, it DIMS per hit (chips fly), and at 0 the whole block shatters
// with the game's debris + sound. A blast or melee that takes any of its cells breaks the rest (cenBlockTick). Its voxel is free lattice again.
const cenBlocks = new Map();
function centiShot(p, dmg = 1) { if (!cenBlocks.size) return false;
  const M = cenBlocks.get(Math.floor(p.x) + ',' + Math.floor(p.y) + ',' + Math.floor(p.z)); if (!M) return false;
  M.hp -= dmg; const k = Math.max(.25, M.hp / CEN.blockHp);
  for (const K of M.keys) { const c = cells.get(K); if (c && c.idx >= 0 && c.m) { const v = (.35 + .65 * k); cellTint(c, _cnCol.setRGB(v, v * .8, v)); /* (01 BLOCK FACES: every face slot) */ } }
  for (let q = 0; q < 5; q++) spark(p, new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(.15, .3), rand(.12, .22), 8 + Math.floor(rand(0, 4)), facE([2.2, .5, 1.6]), { drag: 3 });
  if (M.hp <= 0) cenBlockBreak(M, p); else sfxSet('imp_metal', .4, .8 + k * .3, .9 + k * .3);
  return true; }
function cenBlockBreak(M, at) { cenBlocks.delete(cenVK(M.v)); const c0 = new THREE.Vector3(M.v.x + .5, M.v.y + .5, M.v.z + .5);
  for (const K of M.keys) { const c = cells.get(K); if (!c) continue; const x = (c.i + .5) * CELL, y = (c.j + .5) * CELL, z = (c.k + .5) * CELL;
    for (let q = 0; q < 3; q++) spawnDebris(x, y, z, (x - c0.x) * rand(4, 9) + rand(-1.5, 1.5), rand(2, 5), (z - c0.z) * rand(4, 9) + rand(-1.5, 1.5), c.color, CELL * rand(.2, .4), rand(1.5, 3), 10, c.fam);
    removeCell(c); }
  cellsDirty(); for (let q = 0; q < 12; q++) spark(c0, new THREE.Vector3(rand(-5, 5), rand(-2, 5), rand(-5, 5)), rand(.25, .45), rand(.2, .32), 8 + Math.floor(rand(0, 4)), facE([2.4, .5, 1.7]), { drag: 2.5 });
  puff(c0, new THREE.Vector3(0, 1, 0), .5, .4, 1.1, facE(0x9a7aa0), facE(0x3a2c40), false, .6, 2);
  if (!sfxSet('stone', .6, .9, 1.05)) sfxThud(); sfxSet('imp_metal', .45, .7, .8); shake = Math.max(shake, .08); }
function cenBlockTick() { if (!cenBlocks.size) return; for (const M of [...cenBlocks.values()]) { let gone = 0; for (const K of M.keys) if (!cells.has(K)) gone++;
  if (gone === M.keys.length) cenBlocks.delete(cenVK(M.v)); else if (gone) cenBlockBreak(M); } }
// ---- (build 329, his: "I'm shooting at the centipede in the blocks in the cube mode and it's barely hitting it -- my bullets are going over it")
// MEASURED: a shot straight at a segment's centre lands (3 / 3, side face too) -- the AIM was the miss. Aim assist aimed every target at its
// proxy foot + .75 m (a golem's chest); a segment's foot is its centre - .47 m WORLD Y, so on the top face the aim sat .28 m over the centre (grazing
// its top), and on the five side faces world Y lies along the face: the aim point was ~1.16 m off the face, over a .73 m segment, and outside the
// world-Y cylinder the bullet tests. The aim ray's sphere was .66 m off it too. NOW each proxy carries G.c = the segment's true centre (world):
// aim assist + the aim ray use it (no chest lift), and a bullet tests a SPHERE on it (centiBullet, before the blocks behind it), sized to the
// visible segment + a little skim margin -- a shot that grazes it over a block still connects.
CEN.hitR = .62; CEN.headR = .72; /* (build 429) the bigger brick segments */
function centiBullet(p, dir, dmg = 1) { if (!centis.length) return false;
  for (const C of centis) for (const s of C.segs) if (s.alive && s.pos.distanceToSquared(p) < (s.head ? CEN.headR * CEN.headR : CEN.hitR * CEN.hitR)) {
    hurtGolem(s.G, dmg, dir.clone(), p.clone()); try { enemyHitFx(s.G, dmg, dir, p, !s.alive); } catch (e) {} return true; }
  return false; }

spawnCentipede = (f => function () { return NOROB.on ? null : f.apply(this, arguments); })(spawnCentipede); /* NO ROBOTS (04 NOROB) */
