// ---------------------------------------------------------------- THE SPIDER WALKER (his models/enemies/walker_raw.glb -> tools/spider ->
// models/enemies/toy_crab.glb (spider_walker.glb repainted, Dec 24): a rigid rig, body + 6 legs of hip (ball) -> knee (hinge) -> claw (hinge) -> tip, all legs on one shared mesh).
// His: "rig the leg... then make some animation, and we have a little walker guy on the ground." It takes over the WALKER BASE's spawns (05d
// walkerOut): the golem AI stays (wander, chase inside GOLEM.see, shove at GOLEM.reach -- updateGolems moves G.pos / G.yaw), and the spider's own
// PROCEDURAL GAIT replaces golemPose:
//  * the FEET plant on the ground (footRay: a ray down the body's up axis -- any surface normal comes back, so walls can come later) and STEP when they
//    stray past a stride radius from their home under the hip, in alternating TRIPODS (6 legs) / DIAGONAL PAIRS (4): one group in the air at a time,
//    an arcing lift, shorter + quicker when it SKITTERS (runs)
//  * 2-BONE IK per leg: the hip yaws the leg's plane toward the foot (the ball), the claw holds its angle to the ground, hip pitch + knee (hinges)
//    put the claw joint where it must be
//  * the BODY hovers + bobs, tilts to the plane of its feet, leans into turns; an idle TWITCH (a leg lifts and taps), a hit FLINCH (the golem's rock +
//    a drop + every foot jolts), DEATH: the legs fly off as debris, the body bursts (spiderDie, from hurtGolem)
//  * perf SPIDER LEGS 6 / 4 (default 6): 4 = legs 0-3 on the 4-leg sockets, 4 + 5 hidden, diagonal pairs
const _spSep = new THREE.Vector3();
const SPIDER = { space: .95, sepV: 2.6, /* (hive worker) the pack spreads out: min distance (x scale), push speed */ file: './models/enemies/toy_crab.glb', glb: null, scale: 1.45, legs: 6, stride: .3, strideRun: .22, stepT: .2, stepTRun: .12, lift: .16, lead: .26,
  bob: .025, hover: 1, tilt: .8, lean: .12, twitch: [2.5, 6], clawAbs: null, skitter: 3.2,
  cy: .45, probe: .32, turn: 4.5, speedK: 1.1,
  // JET HOP (his: "little JUMPING spiders: walking on the ground, then a little JUMP and a JETPACK for a few seconds -- one jet on the underside pointing
  // straight down, maybe it moves around -- and land. Not flying; literally jetpacking around briefly"): crouch -> jump -> the belly jet -> land
  // SHOT OFF A WALL (his: "you shoot them, they fall off the wall, CURL INTO A BALL and roll toward her a few seconds, unfold and fire"): any hit that
  // leaves it alive while it is on a wall / ceiling (or mid-jet) knocks it off; it tumbles down curled, rolls at her, opens up and fires one bolt
  ball: { r: .3, speed: 4.6, roll: [2, 3.4], near: 2.2, unfold: .45, aim: .3, hip: 1.25, knee: 1.6, claw: 1.2, hp: 3 },
  hop: { crouch: .38, up: 5, alt: 1.4, jet: [1.5, 3], steer: 3.2, drift: .9, cd: [4, 7.5], ledge: 1.2, near: 4.5, far: 11, chance: .6, idle: .2 } };   // cy: the body centre over its surface point; probe: the crawl probes' height (x scale); turn: rad/s the up may turn
try { const v = +localStorage.getItem('santa.spiderlegs'); if (v === 4 || v === 6) SPIDER.legs = v; } catch (e) {}
setTimeout(() => gltfLoader.load(SPIDER.file + '?v=' + BUILD, g => { /* (deferred: gltfLoader is a const of 07_player, a later part) */ SPIDER.glb = g.scene; g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.shKeep = 1; if (o.material) { hitPatch(o.material); o.material.userData.noAccent = 1; /* (1513, his: 'the walkers' textures haven't been showing up') their maps stay OUT of the runtime bitmap-shrink / release paths (07 TEXCAP, 00 MEMREL): headless the shrunk 512 bitmap is fine, but that createImageBitmap resize is the one step that differs on his iPhone (it has drawn black / flipped there before); three's upload cap still sizes them */ for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap']) { const t = o.material[k]; if (t) { t.userData.noRel = 1; t.userData.near = 1; } } } } }); spiderRest(); }));
// the REST, measured once off the file: per leg the link lengths + rest angles in the leg's plane (u = out along the hip's -X, v = up +Y)
function spiderRest() { const R = SPIDER.glb, by = n => R.getObjectByName(n), k = by('leg0_knee'), c = by('leg0_claw'), t = by('leg0_tip');
  const uv = p => [-p.x, p.y]; const [ku, kv] = uv(k.position), [cu, cv] = uv(c.position), [tu, tv] = uv(t.position);
  SPIDER.L = { a: Math.hypot(ku, kv), b: Math.hypot(cu, cv), c: Math.hypot(tu, tv), A1: Math.atan2(kv, ku), A2: Math.atan2(cv, cu), A3: Math.atan2(tv, tu), tz: t.position.z };
  // the rest feet, in body_root's frame (their homes)
  R.updateMatrixWorld(true); const br = by('body_root'), inv = new THREE.Matrix4().copy(br.matrixWorld).invert();
  SPIDER.home = {}; for (const L of [6, 4]) SPIDER.home[L] = [0, 1, 2, 3, 4, 5].slice(0, L).map(i => { const sk = by('socket' + L + '_' + i), hip = by('leg' + i + '_hip');
    const keep = hip.parent; sk.add(hip); R.updateMatrixWorld(true); const p = by('leg' + i + '_tip').getWorldPosition(new THREE.Vector3()).applyMatrix4(inv); keep.add(hip); R.updateMatrixWorld(true); return p; });
  SPIDER.lift0 = br.position.y; }
// the walker base's golem becomes a spider: the golem / mech body goes, a clone of the spider goes on its group
function spiderSkin(G) { if (!SPIDER.glb || !G || G.spider) return false;
  for (const ch of [...G.m.children]) G.m.remove(ch); G.mech = false; G.rig = {};
  const R = SPIDER.glb.clone(true); R.scale.setScalar(SPIDER.scale); const C = new THREE.Group(); C.add(R); G.m.add(C);
  const by = n => R.getObjectByName(n), S = { R, crawl: C, root: by('body_root'), body: by('body'), legs: [], feet: [], t: 0, twT: rand(...SPIDER.twitch), ph: rand(0, 9), lean: 0, n: 0,
    P: G.pos.clone(), U: new THREE.Vector3(0, 1, 0), Ut: new THREE.Vector3(0, 1, 0), F: new THREE.Vector3(Math.sin(G.yaw), 0, Math.cos(G.yaw)), lastF: null, vel: new THREE.Vector3(), air: false, wall: 0, hop: null, hopCd: rand(1.5, 4), jet: 0, crouch: 0, plume: null, ball: null, curl: 0, spin: 0 };
  S.lastF = S.F.clone();
  for (let i = 0; i < 6; i++) S.legs.push({ hip: by('leg' + i + '_hip'), knee: by('leg' + i + '_knee'), claw: by('leg' + i + '_claw'), q0: [by('leg' + i + '_knee').quaternion.clone(), by('leg' + i + '_claw').quaternion.clone()] });
  G.spider = S; G.hp = SPIDER.ball.hp; G.body = S.body; G.cy = .7; G.c = new THREE.Vector3(); spiderPlace(G); spiderLayout(G, SPIDER.legs); return true; }
// 6 or 4 legs: the hips on their sockets, the gait groups (6: alternate round the ring = two tripods; 4: the diagonals)
function spiderLayout(G, L) { const S = G.spider, by = n => S.R.getObjectByName(n); S.n = L;
  for (let i = 0; i < 6; i++) { const lg = S.legs[i]; if (i < L) { by('socket' + L + '_' + i).add(lg.hip); lg.hip.visible = true; } else lg.hip.visible = false; }
  const ang = i => { const p = SPIDER.home[L][i]; return Math.atan2(p.x, p.z); }, order = [...Array(L).keys()].sort((a, b) => ang(a) - ang(b));
  S.group = []; order.forEach((li, k) => { S.group[li] = k % 2; });
  S.R.updateMatrixWorld(true); S.feet = []; for (let i = 0; i < L; i++) { const w = spiderHomeWorld(G, i); S.feet.push({ p: w.clone(), from: w.clone(), to: w.clone(), t: 1, n: new THREE.Vector3(0, 1, 0) }); } }
const _spV = new THREE.Vector3(), _spU = new THREE.Vector3(), _spQ = new THREE.Quaternion(), _spQ2 = new THREE.Quaternion(), _spM = new THREE.Matrix4(), _spY = new THREE.Vector3(0, 1, 0), _spZ = new THREE.Vector3(0, 0, 1);
// THE COLLIDER FOLLOWS (wall-walking): every hit test reads G.pos as an upright cylinder (r .6, 1.6 tall) -- so G.pos (= G.m.position) sits just
// under the BODY's centre, wherever it is (ground / wall / roof), and the spider itself hangs off it in the CRAWL group at its real surface point
// S.P, turned to its surface (up S.U, forward S.F). G.c = the body's centre (aim / homing read it).
function spiderPlace(G) { const S = G.spider, cy = SPIDER.cy * SPIDER.scale; G.c.copy(S.P).addScaledVector(S.U, cy); G.pos.copy(G.c); G.pos.y -= G.cy;
  S.crawl.position.subVectors(S.P, G.pos); const X = _spX.crossVectors(S.U, S.F).normalize(), Z = _spZ2.crossVectors(X, S.U);
  S.crawl.quaternion.setFromRotationMatrix(_spM.makeBasis(X, S.U, Z)); G.m.updateMatrixWorld(true); }
// a leg's home in the world: its rest foot (at the surface, not the bob / tilt), carried by the crawl frame, pressed onto the surface down its up
function spiderHomeWorld(G, i, lead) { const S = G.spider, h = SPIDER.home[S.n][i];
  const w = S.crawl.localToWorld(_spH.set(h.x * SPIDER.scale, 0, h.z * SPIDER.scale)).clone(); if (lead) w.add(lead);
  const r = footRay(w, S.U); return r ? r.p : w; }
// THE FOOT RAY: from above the point down the body's up axis, against ANY surface (block walls, building faces, roofs, the ground): hit + normal
function footRay(p, up) { return worldRay(_spO.copy(p).addScaledVector(up, .5 * SPIDER.scale), _spD.copy(up).negate(), 1.1 * SPIDER.scale); }
// THE WORLD RAY: a short segment against what she collides with (overlaps: static boxes, voxel cells, barrels) + the ground plane; the nearest
// entry, with the face's normal. (Not inside a box: a ray that starts in one ignores it.)
const _spOV = [];
function worldRay(o, d, maxD) { const ex = o.x + d.x * maxD, ey = o.y + d.y * maxD, ez = o.z + d.z * maxD;
  overlaps(Math.min(o.x, ex) - .01, Math.min(o.y, ey) - .01, Math.min(o.z, ez) - .01, Math.max(o.x, ex) + .01, Math.max(o.y, ey) + .01, Math.max(o.z, ez) + .01, _spOV);
  let best = maxD, nx = 0, ny = 0, nz = 0, hit = false;
  if (d.y < -1e-6 && o.y >= 0) { const t = -o.y / d.y; if (t < best) { best = t; nx = 0; ny = 1; nz = 0; hit = true; } }
  const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z];
  for (let k = 0; k < _spOV.length; k += 6) { let t0 = -Infinity, t1 = Infinity, ax = -1, sg = 0, ok = true;
    for (let a = 0; a < 3; a++) { const lo = _spOV[k + a], hi = _spOV[k + 3 + a];
      if (Math.abs(D[a]) < 1e-9) { if (O[a] < lo || O[a] > hi) { ok = false; break; } continue; }
      let ta = (lo - O[a]) / D[a], tb = (hi - O[a]) / D[a], s0 = -1; if (ta > tb) { const q = ta; ta = tb; tb = q; s0 = 1; }
      if (ta > t0) { t0 = ta; ax = a; sg = s0; } if (tb < t1) t1 = tb; }
    if (!ok || t0 > t1 || t0 < 0 || t0 >= best) continue;
    best = t0; nx = ax === 0 ? sg : 0; ny = ax === 1 ? sg : 0; nz = ax === 2 ? sg : 0; hit = true; }
  return hit ? { p: new THREE.Vector3(o.x + d.x * best, o.y + d.y * best, o.z + d.z * best), n: new THREE.Vector3(nx, ny, nz), t: best } : null; }
const _spX = new THREE.Vector3(), _spZ2 = new THREE.Vector3(), _spH = new THREE.Vector3(), _spO = new THREE.Vector3(), _spD = new THREE.Vector3(), _spT = new THREE.Vector3(), _spA = new THREE.Vector3();
// ---- THE CRAWL (wall-walking): the golem's AI (wander / chase / shove) on ANY surface. Each frame: the heading toward her (or the wander) laid into
// the surface plane; a probe AHEAD (a wall or a steeper face in front: the up turns onto it -- a concave edge -- and the step stops short of it); a
// probe DOWN the up (stick to the surface; its normal is the target up); when that misses, a probe back round the EDGE (a wall's top -> the roof: a
// convex edge, wrapped); nothing at all -> it falls (gravity, the up back to the sky). The up turns toward its target at SPIDER.turn rad/s: every
// transition is rounded, never a snap (the cube-gravity rule). Her height decides the wall: chasing her 3D position, a spider below her roof walks
// into the building's face and climbs it.
function spiderUpdate(G, dt) { const S = G.spider, P = player, sc = SPIDER.scale; G.t += dt;
  if (GF.local) { spiderPlace(G); spiderTick(G, 0, dt); return; } /* (a gravity world: it holds still -- its crawl reads the flat world's boxes) */
  const tgt = _spT.copy(P.pos); tgt.y += .6; const dd = tgt.distanceTo(G.c), chase = dd < GOLEM.see && !selecting && G.eng !== false; /* (the leash, 05d engTick) */
  let want; const dir = _spA;
  if (chase || S.ball) { dir.subVectors(tgt, S.P); want = dd > GOLEM.reach * .8 + .3 ? GOLEM.speed * SPIDER.speedK : 0; }
  else { G.wander -= dt; if (G.wander <= 0) { G.wander = rand(1.5, 4); G.wdir = rand(0, 6.28); G.idle = Math.random() < .3; const hm = engHome(G), far = Math.hypot(hm[0] - S.P.x, hm[1] - S.P.z) > 16;
      if (far && S.U.y > .85) { G.wdir = Math.atan2(hm[0] - S.P.x, hm[1] - S.P.z); G.idle = false; }   /* (hive worker) far from home: back to its perimeter */
      else if (S.U.y > .85 && Math.random() < .6) { /* (build 748, his: 'I want to see spiders walking on buildings') a patrol SEEKS A WALL: the nearest building face within 10 m */
        let best = null; for (let q = 0; q < 8; q++) { const a = q / 8 * 6.283, h2 = worldRay(_spO.copy(S.P).addScaledVector(S.U, .4), _spZ2.set(Math.sin(a), 0, Math.cos(a)), 10); if (h2 && h2.n.y < .5 && (!best || h2.t < best.t)) best = { t: h2.t, a }; }
        if (best) { G.wdir = best.a; G.idle = false; G.wander = rand(4, 7); } } }
    if (S.U.y < .6 && !G.idle) { dir.set(Math.sin(G.wdir) * .35, 1, Math.cos(G.wdir) * .35); want = GOLEM.speed * .5; }   /* ON A WALL it climbs (up, drifting sideways) to the roof */
    else { dir.set(Math.sin(G.wdir), 0, Math.cos(G.wdir)); want = G.idle ? 0 : GOLEM.speed * .4; } }
  if (S.exitT > 0) { S.exitT -= dt; dir.copy(S.exitDir); want = GOLEM.speed * SPIDER.speedK; } /* (hive worker) fresh out of the walker base: it walks out through the door first */
  dir.addScaledVector(S.U, -dir.dot(S.U)); if (dir.lengthSq() > 1e-4) S.F.lerp(dir.normalize(), 1 - Math.exp(-5 * dt));
  S.F.addScaledVector(S.U, -S.F.dot(S.U)).normalize();
  const h = SPIDER.probe * sc; let moved = 0;
  if (S.air) { S.vel.y -= 24 * dt;
    if (S.jet > 0) { S.jet -= dt; const H = SPIDER.hop; S.vel.y += 24 * dt;   // the belly jet: cancels gravity, then eases it toward a hover height
      const alt = S.hopTgt ? S.hopY + H.alt : Math.max(S.hopY + H.alt, tgt.y - .6 + 1), vy = Math.max(-1.2, Math.min(1.8, (alt - S.P.y) * 1.6)) + Math.sin(S.t * 3.1 + S.ph) * .35;
      S.vel.y = damp(S.vel.y, vy, 2.6, dt);
      const ht = S.hopTgt || tgt, tx = ht.x - S.P.x, tz = ht.z - S.P.z, th = Math.hypot(tx, tz) || 1, wob = Math.sin(S.t * 2.3 + S.ph) * H.drift;   // small drifting steers toward her
      S.vel.x = damp(S.vel.x, tx / th * Math.min(H.steer, th) + Math.cos(S.t * 1.7) * wob, 2.2, dt); S.vel.z = damp(S.vel.z, tz / th * Math.min(H.steer, th) + Math.sin(S.t * 1.9) * wob, 2.2, dt);
      spiderJetFx(G, dt); if (S.jet <= 0) spiderJetFx(G, 0, true); }
    const v = S.vel.length(), hit = v > 1e-3 ? worldRay(S.P, _spD.copy(S.vel).divideScalar(v), v * dt + .05) : null;
    if (hit && hit.n.dot(S.vel) < 0 && hit.n.y > -.5) { S.P.copy(hit.p); S.Ut.copy(hit.n); S.air = false; S.jet = 0; S.hopTgt = null; spiderJetFx(G, 0, true); S.vel.set(0, 0, 0); sfxThud(); if (S.ball && S.ball.ph === 'fall') { S.ball.ph = 'roll'; }
      const pd = player.pos.distanceTo(S.P); if (pd < 12) shk('misc', .06 * (1 - pd / 12)); for (let q = 0; q < 5; q++) puff(S.P.clone(), new THREE.Vector3(rand(-1.5, 1.5), rand(.2, .8), rand(-1.5, 1.5)), .5, .2, .7, 0xbdb3c3, 0x6a6478, false, .5, 2); }
    else if (hit && hit.n.y <= -.5) { S.vel.y = Math.min(S.vel.y, 0); }   // a ceiling: a bonk, not a landing
    else { S.P.addScaledVector(S.vel, dt); S.Ut.set(0, 1, 0); }
    if (S.P.y < -20) { removeGolem(G); return; } }
  else {
    // THE JET HOP: on open ground, chasing -- she is up a ledge, or a hop would close the distance -> crouch, then jump + the belly jet
    const B = S.ball; if (B) { const BL = SPIDER.ball; B.t += dt;
      if (B.ph === 'roll') { want = BL.speed; if (B.t > B.roll || dd < BL.near) { B.ph = 'unfold'; B.t = 0; } }
      else if (B.ph === 'unfold') { want = 0; S.curl = Math.max(0, 1 - B.t / BL.unfold); if (B.t > BL.unfold + BL.aim) { spiderFire(G); S.ball = null; S.curl = 0; S.spin = 0; } }
      else { want = 0; B.ph = 'roll'; } }
    S.hopCd -= dt; const H = SPIDER.hop, hd = Math.hypot(tgt.x - S.P.x, tgt.z - S.P.z), above = tgt.y - .6 - S.P.y;
    if (!S.hop && !S.ball && S.hopCd <= 0 && S.U.y > .85 && !(S.exitT > 0) && ((chase && ((above > H.ledge && hd < 9) || (hd > H.near && hd < H.far && Math.random() < H.chance * dt * 3))) || (!chase && Math.random() < H.idle * dt))) { S.hop = { t: 0 }; S.hopTgt = chase ? null : S.P.clone().addScaledVector(S.F, rand(3, 5)); } /* (hive worker, his: 'a little jump and then rocket hover and then landing'): also now and then while it patrols */
    if (S.hop) { S.hop.t += dt; want = 0; S.crouch = Math.min(1, S.hop.t / H.crouch);
      if (S.hop.t >= H.crouch) { S.hop = null; S.crouch = 0; S.hopCd = rand(...H.cd); S.air = true; S.jet = rand(...H.jet);
        const ht = S.hopTgt || tgt, hh = Math.hypot(ht.x - S.P.x, ht.z - S.P.z); S.vel.set(ht.x - S.P.x, 0, ht.z - S.P.z).normalize().multiplyScalar(Math.min(4, hh / 1.2)); S.vel.y = H.up; S.hopY = S.P.y; S.P.addScaledVector(S.U, .05);
        spiderJetFx(G, 0, false, true); } }
    let step = want * dt, wall = null;
    const fw = worldRay(_spO.copy(S.P).addScaledVector(S.U, h), S.F, h * .9 + step + .1 * sc);
    if (fw && fw.n.dot(S.U) < .7 && S.ball) { step = Math.min(step, Math.max(0, fw.t - h * .6)); if (S.ball.ph === 'roll') { S.ball.ph = 'unfold'; S.ball.t = 0; } }   // a rolling ball bonks a wall: it opens up
    else if (fw && fw.n.dot(S.U) < .7) { wall = fw; step = Math.min(step, Math.max(0, fw.t - h * .6)); S.Ut.copy(fw.n); }
    S.P.addScaledVector(S.F, step); moved = step;
    const dn = worldRay(_spO.copy(S.P).addScaledVector(S.U, h), _spD.copy(S.U).negate(), h + .35 * sc);
    if (dn) { S.P.copy(dn.p); if (!wall) S.Ut.copy(dn.n); }
    else { const wr = worldRay(_spO.copy(S.P).addScaledVector(S.U, -.22 * sc).addScaledVector(S.F, .05 * sc), _spD.copy(S.F).negate(), .7 * sc);   // round the edge
      if (wr && !S.ball) { S.P.copy(wr.p); S.Ut.copy(wr.n); } else { if (S.ball) S.ball.ph = 'fall'; S.air = true; S.vel.copy(S.F).multiplyScalar(want).addScaledVector(S.U, 1.5); } } }
  if (!S.air) S.vel.copy(S.F).multiplyScalar(moved / Math.max(dt, 1e-4));   // (falling keeps its own velocity)
  // (hive worker, his: "a lot of them were overlapping each other... they need to push apart") SEPARATION: a spider closer than SPIDER.space to another
  // grounded spider slides away from it along its own surface, half the overlap each (the other does the same on its turn), soft (SPIDER.sepV m/s at most)
  if (!S.air) { let n = 0; for (const O of golems) { if (O === G || !O.alive || !O.spider || O.spider.air) continue; const v = _spSep.subVectors(S.P, O.spider.P), d = v.length(), sp = SPIDER.space * sc;
      if (d >= sp) continue; if (d < 1e-3) v.set(rand(-1, 1), 0, rand(-1, 1)); v.addScaledVector(S.U, -v.dot(S.U)); if (v.lengthSq() < 1e-6) continue;
      S.P.addScaledVector(v.normalize(), Math.min((sp - d) * .5, SPIDER.sepV * dt)); if (++n >= 4) break; } }
  if (S.ball) { if (S.ball.ph !== 'unfold') S.curl = Math.min(1, S.curl + dt * 5); S.spin += S.ball.ph === 'fall' ? 9 * dt : S.ball.ph === 'roll' ? moved / spiderBallC(G).rw : 0; /* (759) the measured radius: rolls, not slides */
    if (S.ball.ph === 'unfold') S.spin = damp(S.spin, Math.round(S.spin / 6.2832) * 6.2832, 9, dt);
    if (S.ball.ph === 'roll' && moved > 0) { S.rollSnd = (S.rollSnd || 0) - dt; if (S.rollSnd <= 0) { S.rollSnd = .16; const pd = P.pos.distanceTo(S.P); if (pd < 18 && Math.random() < .5) puff(S.P.clone(), new THREE.Vector3(rand(-.4, .4), rand(.2, .6), rand(-.4, .4)), .4, .12, .35, 0xbdb3c3, 0x6a6478, false, .4, 2); } } }
  // the up: rounded, never a snap
  const ang = S.U.angleTo(S.Ut), mx = SPIDER.turn * dt; if (ang > 1e-4) { _spQ.setFromUnitVectors(S.U, S.Ut); if (ang > mx) _spQ.slerp(new THREE.Quaternion(), 1 - mx / ang); S.U.applyQuaternion(_spQ).normalize(); S.F.applyQuaternion(_spQ); }
  S.F.addScaledVector(S.U, -S.F.dot(S.U)).normalize(); S.wall = 1 - Math.max(0, S.U.y);
  // the SHOVE (the golem's): close to her, she is pushed off along the line from its body
  G.cd -= dt;
  if (chase && !S.ball && dd < GOLEM.reach + .35 && G.cd <= 0 && !P.kd) { const dx = P.pos.x - G.c.x, dz = P.pos.z - G.c.z, dh = Math.hypot(dx, dz) || 1; G.cd = GOLEM.cd; G.lunge = .25;
    P.vel.x += dx / dh * GOLEM.shove; P.vel.z += dz / dh * GOLEM.shove; P.vel.y = Math.max(P.vel.y, GOLEM.shoveUp); P.grounded = false; P.blastT = .25;
    shk('hurt', .2); sfxThud(); P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 1); }
  G.flinch = Math.max(0, (G.flinch || 0) - dt * 3.2); G.flash = Math.max(0, G.flash - dt); G.body.scale.setScalar(1 + G.flash * .8);
  spiderPlace(G); spiderTick(G, moved / Math.max(dt, 1e-4), dt); }
function spiderTick(G, sp, dt) { const S = G.spider; if (!S) return; S.t += dt; const L = S.n, run = Math.min(1, sp / SPIDER.skitter);
  if (S.air || S.ball) { // in the air (the jet hop, a fall): the legs hang, a little spread, swinging -- no steps
    /* (build 759, his: 'when they fly... a piece of the leg is MISSING, the legs look like they're floating') the feet used to lerp in WORLD space at 10/s:
       on take-off (5 m/s up) they lagged far below, out of reach, so every leg hung straight down under the belly -- its hip piece hidden by the body and
       the long segments reading as detached. Now the air pose is held in the BODY's frame (no lag): the ground stance, splayed a touch wider, swaying */
    for (let i = 0; i < L; i++) { const h = SPIDER.home[L][i], sw = Math.sin(S.t * 6 + i * 1.7) * .035, w = S.crawl.localToWorld(_spH.set(h.x * SPIDER.scale * 1.05, (.04 + sw) * SPIDER.scale, h.z * SPIDER.scale * 1.05));
      if (S.feet[i].air !== true) { S.feet[i].air = true; S.feet[i].p.lerp(w, .5); } else S.feet[i].p.lerp(w, 1 - Math.exp(-30 * dt)); S.feet[i].t = 1; } }
  else { for (let i = 0; i < L; i++) S.feet[i].air = false;
  // ---- the steps: a foot too far from its home steps there (plus a lead along the velocity), its group at a time
  const stride = SPIDER.stride + (SPIDER.strideRun - SPIDER.stride) * run, T = SPIDER.stepT + (SPIDER.stepTRun - SPIDER.stepT) * run;
  const lead = _spU.copy(S.vel).multiplyScalar(SPIDER.lead * T * 2.2);
  const airing = [0, 0]; for (let i = 0; i < L; i++) if (S.feet[i].t < 1) airing[S.group[i]]++;
  let worst = -1, wd = 0, sumAway = 0;
  for (let i = 0; i < L; i++) { const F = S.feet[i]; if (F.t < 1) continue; const d = F.p.distanceTo(spiderHomeWorld(G, i)); sumAway += d; if (d > stride * SPIDER.scale && d > wd) { wd = d; worst = i; } }
  if (worst >= 0) { const g = S.group[worst]; if (!airing[1 - g]) for (let i = 0; i < L; i++) if (S.group[i] === g && S.feet[i].t >= 1) { const F = S.feet[i]; F.from.copy(F.p); F.to.copy(spiderHomeWorld(G, i, lead)); F.t = 0; F.T = T * rand(.9, 1.1); } }
  // the idle TWITCH: now and then, standing, one leg lifts and taps
  S.twT -= dt; if (sp < .2 && S.twT <= 0) { S.twT = rand(...SPIDER.twitch); const i = Math.floor(Math.random() * L), F = S.feet[i]; if (F.t >= 1) { F.from.copy(F.p); F.to.copy(spiderHomeWorld(G, i)).add(new THREE.Vector3(rand(-.05, .05), 0, rand(-.05, .05))); F.t = 0; F.T = .32; F.tw = 1; } }
  for (let i = 0; i < L; i++) { const F = S.feet[i]; if (F.t >= 1) continue; F.t = Math.min(1, F.t + dt / F.T); const e = F.t * F.t * (3 - 2 * F.t);
    F.p.lerpVectors(F.from, F.to, e); F.p.y += Math.sin(Math.PI * F.t) * SPIDER.lift * SPIDER.scale * (F.tw ? 1.4 : 1 - .35 * run); if (F.t >= 1) { F.tw = 0; } }
  }
  // ---- the body: hover + bob, tilt to its feet, lean into turns, the flinch drop
  const dyaw = Math.asin(Math.max(-1, Math.min(1, _spX.crossVectors(S.lastF, S.F).dot(S.U)))); S.lastF.copy(S.F); S.lean = damp(S.lean, -dyaw / Math.max(dt, 1e-3) * SPIDER.lean * (.3 + run), 6, dt);
  let fy = 0, px = 0, pz = 0; const inv = _spM.copy(S.crawl.matrixWorld).invert();
  for (let i = 0; i < L; i++) { const f = S.feet[i].p.clone().applyMatrix4(inv); fy += f.y; const h = SPIDER.home[L][i]; px += f.y * h.z; pz += f.y * h.x; }
  fy /= L; const fl = G.flinch || 0;
  S.root.position.y = SPIDER.lift0 + fy / SPIDER.scale + Math.sin(S.t * (5 + sp * 3)) * SPIDER.bob * (.4 + run) - fl * .08 - (S.crouch || 0) * .1;
  const pitch = Math.atan(px / L * SPIDER.tilt * 4) , roll = -Math.atan(pz / L * SPIDER.tilt * 4);
  S.root.rotation.set(Math.max(-.5, Math.min(.5, -pitch)) + run * .08, 0, Math.max(-.5, Math.min(.5, roll)) + S.lean);
  // ---- the IK: per leg, the foot into its socket's frame
  S.R.updateMatrixWorld(true);
  for (let i = 0; i < L; i++) { const lg = S.legs[i], sk = lg.hip.parent; _spV.copy(S.feet[i].p); sk.worldToLocal(_spV);
    const yaw = Math.atan2(_spV.z, -_spV.x), u0 = Math.hypot(_spV.x, _spV.z), v0 = _spV.y, K = SPIDER.L;
    // the claw holds its rest angle to the ground (pointing down-out); its joint is then fixed: solve hip + knee to it
    const A3 = K.A3, cu = u0 - K.c * Math.cos(A3), cv = v0 - K.c * Math.sin(A3);
    let d = Math.hypot(cu, cv); const dmax = K.a + K.b - 1e-3, dmin = Math.abs(K.a - K.b) + 1e-3; const dd = Math.max(dmin, Math.min(dmax, d));
    const g = Math.atan2(cv, cu), beta = Math.acos(Math.max(-1, Math.min(1, (K.a * K.a + dd * dd - K.b * K.b) / (2 * K.a * dd))));
    const A1 = g + beta, ku = K.a * Math.cos(A1), kv = K.a * Math.sin(A1), A2 = Math.atan2(cv * dd / d - kv, cu * dd / d - ku);
    // angles in the (u, v) plane -> rotations: +Z by phi turns -X by -phi in (u, v)
    lg.hip.quaternion.setFromAxisAngle(_spY, yaw).multiply(_spQ.setFromAxisAngle(_spZ, -(A1 - K.A1)));
    lg.knee.quaternion.copy(lg.q0[0]).multiply(_spQ.setFromAxisAngle(_spZ, -((A2 - A1) - (K.A2 - K.A1))));
    lg.claw.quaternion.copy(lg.q0[1]).multiply(_spQ2.setFromAxisAngle(_spZ, -((A3 - A2) - (K.A3 - K.A2)))); }
  // ---- THE CURL (shot off a wall): every leg folds down and in under the body (+Z bends a joint down), the whole thing rolls about its side axis
  const c = S.curl; if (c > 0) { const BL = SPIDER.ball, e = c * c * (3 - 2 * c);
    for (let i = 0; i < L; i++) { const lg = S.legs[i];
      lg.hip.quaternion.slerp(_spQ.setFromAxisAngle(_spZ, BL.hip), e); lg.knee.quaternion.slerp(_spQ.copy(lg.q0[0]).multiply(_spQ2.setFromAxisAngle(_spZ, BL.knee)), e);
      lg.claw.quaternion.slerp(_spQ.copy(lg.q0[1]).multiply(_spQ2.setFromAxisAngle(_spZ, BL.claw)), e); }
    /* (build 759, his: 'they don't roll about their centre of mass... a lopsided wheel') THE PIVOT: the curled ball spins about its own CENTRE (its curled
       bounds, measured once per leg count: spiderBallC), held at its radius over the surface -- not about body_root's origin, which sits forward of it */
    const BC = spiderBallC(G); S.root.quaternion.slerp(_spQ.setFromAxisAngle(_spXa, S.spin), e);
    const T = _spBT.copy(BC.c).applyQuaternion(S.root.quaternion).negate(); T.y += BC.r;
    S.root.position.x = T.x * e; S.root.position.z = T.z * e; S.root.position.y += (T.y - S.root.position.y) * e; } else { S.root.position.x = 0; S.root.position.z = 0; } }
// the curled ball's centre + radius in body_root's frame (model units), and its radius in metres (BC.rw: a roll of angle a covers a * rw -- no sliding)
const _spBT = new THREE.Vector3(), SP_BALLC = {};
function spiderBallC(G) { const S = G.spider, BL = SPIDER.ball; if (SP_BALLC[S.n]) return SP_BALLC[S.n];
  const keep = S.legs.map(lg => [lg.hip.quaternion.clone(), lg.knee.quaternion.clone(), lg.claw.quaternion.clone()]), rp = S.root.position.clone(), rq = S.root.quaternion.clone();
  for (let i = 0; i < S.n; i++) { const lg = S.legs[i]; lg.hip.quaternion.setFromAxisAngle(_spZ, BL.hip); lg.knee.quaternion.copy(lg.q0[0]).multiply(_spQ2.setFromAxisAngle(_spZ, BL.knee)); lg.claw.quaternion.copy(lg.q0[1]).multiply(_spQ2.setFromAxisAngle(_spZ, BL.claw)); }
  const bs = G.body.scale.x; G.body.scale.setScalar(1); S.root.position.set(0, 0, 0); S.root.quaternion.identity(); S.root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(S.root.matrixWorld).invert(), box = new THREE.Box3(), v = new THREE.Vector3();
  S.root.traverse(o => { let vis = true; for (let p = o; p && p !== S.root; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) return;
    if (o.isBone || /hip|knee|claw|tip/i.test(o.name)) { box.expandByPoint(v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv)); return; } /* the legs' joints in their CURLED pose (the shared leg mesh is skinned: its bounds are the bind pose) */
    if (!o.isMesh || o.isSkinnedMesh || !o.visible || !o.geometry) return; for (let p = o; p && p !== S.root; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) return;
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    for (let k = 0; k < 8; k++) box.expandByPoint(v.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(m)); });
  S.legs.forEach((lg, i) => { lg.hip.quaternion.copy(keep[i][0]); lg.knee.quaternion.copy(keep[i][1]); lg.claw.quaternion.copy(keep[i][2]); }); S.root.position.copy(rp); S.root.quaternion.copy(rq); G.body.scale.setScalar(bs); S.root.updateMatrixWorld(true);
  if (box.isEmpty()) return { c: new THREE.Vector3(), r: BL.r / SPIDER.scale, rw: BL.r };
  const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), r = (sz.y + sz.z) / 4, ws = S.root.parent.getWorldScale(new THREE.Vector3()).y / (G.m.getWorldScale(new THREE.Vector3()).y || 1);
  return (SP_BALLC[S.n] = { c, r, rw: r * ws }); }
// DEATH: the legs fly off as debris (each part its own piece, flung out from the body), the body bursts
function spiderDie(G, push) { const S = G.spider; G.m.updateMatrixWorld(true); const c = G.pos.clone().setY(G.pos.y + .5 * SPIDER.scale);
  const fling = (m, k) => { if (!m || !m.visible) return; const o = new THREE.Mesh(m.geometry, m.material); m.getWorldPosition(o.position); m.getWorldQuaternion(o.quaternion); m.getWorldScale(o.scale); o.castShadow = true; scene.add(o);
    const dd = o.position.clone().sub(c); dd.y = Math.max(dd.y, 0) + .5; dd.normalize(); robotBits.push({ o, v: dd.multiplyScalar(rand(5, 9) * k).add(new THREE.Vector3(push.x * 3, rand(4, 8), push.z * 3)), w: new THREE.Vector3(rand(-9, 9), rand(-7, 7), rand(-9, 9)), t: 0, die: rand(2.5, 4), mode: 'sink' }); };
  for (let i = 0; i < S.n; i++) { const lg = S.legs[i]; fling(lg.hip, 1); fling(lg.knee, 1.1); fling(lg.claw, 1.2); }
  fling(S.body, .35);
  explode(c, 2.2, 1, .3, false, 'boom', 'robot'); for (let q = 0; q < 14; q++) spark(c, new THREE.Vector3(rand(-4, 4), rand(1, 6), rand(-4, 4)), rand(.3, .5), rand(.3, .5), 8 + (q % 4), [2.4, .6, 1.8], { drag: 2.5 });
  scene.remove(G.m); }
// the perf switch: SPIDER LEGS 6 / 4
function spiderLegsSet(n) { SPIDER.legs = n; try { localStorage.setItem('santa.spiderlegs', n); } catch (e) {} for (const G of golems) if (G.spider && G.alive) spiderLayout(G, n); if (spiderLegsSet.lbl) spiderLegsSet.lbl(); }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (row) { const b = document.createElement('button'); spiderLegsSet.lbl = () => b.textContent = 'SPIDER LEGS ' + SPIDER.legs; spiderLegsSet.lbl();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); spiderLegsSet(SPIDER.legs === 6 ? 4 : 6); sfxSet('ui', .5, 1.1, 1.2); }); row.appendChild(b); }
  if (window.JAX) window.JAX.spider = { SPIDER, spawn: (x, z, y) => { const G = addGolem(x, z, 0); if (G) { if (y !== undefined) G.pos.y = y; spiderSkin(G); G.hiveHome = null; } return G; }, legs: spiderLegsSet, kill: (G, k = 99) => hurtGolem(G, k, new THREE.Vector3(1, 0, .3)) }; });

// THE BELLY JET: a plume straight down from under its body (additive, flickering), puffs off the nozzle, the foot-jet's pfft + a soft hiss of pffts
const SPJET = { geo: new THREE.ConeGeometry(.12, 1, 10, 1, true).rotateX(Math.PI).translate(0, -.5, 0), mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(.6, 1.9, 2.4), transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }) };
const _spXa = new THREE.Vector3(1, 0, 0);
// a HIT (alive after it): on a wall / ceiling, or mid-jet -> knocked off, it curls into a ball (05j SPIDER.ball)
function spiderHit(G, push) { const S = G.spider; if (!S || S.ball || !(S.wall > .35 || S.jet > 0)) return;
  S.ball = { ph: 'fall', t: 0, roll: rand(...SPIDER.ball.roll) }; S.hop = null; S.crouch = 0; if (S.jet > 0) { S.jet = 0; spiderJetFx(G, 0, true); }
  S.air = true; S.vel.copy(S.U).multiplyScalar(2.2).addScaledVector(push, 1.5); S.Ut.set(0, 1, 0); S.P.addScaledVector(S.U, .05); }
// unfolded, it FIRES: one plasma bolt (the robots' homing bolt) from its body at her
function spiderFire(G) { if (netMirrored(G)) return; /* (CO-OP step 3) a copy of somebody else's spider never shoots: its owner's does */ const to = player.pos.clone(); to.y += 1; robotBolt(G.c.clone().addScaledVector(G.spider.U, .15), to); sfxPick('fj_pfft', .3, 1.3, 1.5, .1); }
function spiderJetFx(G, dt, off, ignite) { const S = G.spider, sc = SPIDER.scale;
  if (WJET.on) { if (ignite) { S.thOn = true; S.thBoost = 0; const near = Math.max(0, 1 - player.pos.distanceTo(S.P) / 26); if (near > 0) sfxPick('fj_pfft', .45 * near, .8, .95, .1); return; } if (off) { S.thOn = false; if (S.plume) S.plume.visible = false; return; } S.thOn = true;   /* WALKER JETS: SHEETS (below) -- the sound + the smoke puffs stay */
    S.jetPuff = (S.jetPuff || 0) - dt; if (S.jetPuff <= 0) { S.jetPuff = .07; const n = S.crawl.localToWorld(_spH.set(0, SPIDER.lift0 * sc * .9 - .6 * sc, 0)).clone(); puff(n, new THREE.Vector3(rand(-.4, .4), -rand(2, 3.5), rand(-.4, .4)), rand(.3, .45), .12, .45, 0xbfefff, 0x5a7ad0, true, .5, 3); }
    S.jetSnd = (S.jetSnd || 0) - dt; const nr = Math.max(0, 1 - player.pos.distanceTo(S.P) / 26); if (S.jetSnd <= 0 && nr > 0) { S.jetSnd = rand(.28, .4); sfxPick('fj_pfft', .16 * nr, .9, 1.15, .05); } return; }
  if (!S.plume) { S.plume = new THREE.Mesh(SPJET.geo, SPJET.mat); S.plume.position.set(0, SPIDER.lift0 * sc * .95, -.02 * sc); S.plume.renderOrder = 6; S.plume.frustumCulled = false; S.plume.visible = false; S.crawl.add(S.plume); }
  const near = Math.max(0, 1 - player.pos.distanceTo(S.P) / 26);
  if (ignite) { S.plume.visible = true; if (near > 0) sfxPick('fj_pfft', .45 * near, .8, .95, .1); for (let q = 0; q < 8; q++) puff(S.P.clone(), new THREE.Vector3(rand(-2, 2), rand(.3, 1.2), rand(-2, 2)), .55, .25, .9, 0xe6f4ff, 0x7c86a0, false, .55, 2); return; }
  if (off) { if (S.plume) S.plume.visible = false; return; }
  S.plume.scale.set(1 + Math.sin(S.t * 41) * .12, (.85 + Math.random() * .35) * sc, 1 + Math.cos(S.t * 37) * .12);
  S.jetPuff = (S.jetPuff || 0) - dt; if (S.jetPuff <= 0) { S.jetPuff = .045; const n = S.crawl.localToWorld(_spH.set(0, SPIDER.lift0 * sc * .9 - .5 * sc, 0)).clone();
    puff(n, new THREE.Vector3(rand(-.4, .4), -rand(2, 3.5), rand(-.4, .4)), rand(.3, .45), .12, .45, 0xbfefff, 0x5a7ad0, true, .5, 3); }
  S.jetSnd = (S.jetSnd || 0) - dt; if (S.jetSnd <= 0 && near > 0) { S.jetSnd = rand(.28, .4); sfxPick('fj_pfft', .16 * near, .9, 1.15, .05); } }
// (759, debug: JAX.hive.roll(i) -- start spider i rolling / read its ball centre's height over its surface point + its spin)
function spiderRollDbg(i, go) { const G = golems.filter(g => g.alive && g.spider)[i]; if (!G) return null; const S = G.spider;
  if (go && go !== 'dbg') { S.ball = { ph: 'roll', t: 0, roll: 99 }; S.curl = 1; S.air = false; return true; }
  const BC = spiderBallC(G); G.m.updateMatrixWorld(true); const w = S.root.localToWorld(BC.c.clone());
  let lo = 1e9; S.root.traverse(o => { if (/tip|claw/.test(o.name) && o.parent.visible !== false) lo = Math.min(lo, o.getWorldPosition(_spBT).y); }); const bw = G.body.getWorldPosition(_spBT).y;
  if (go === 'dbg') { const inv = new THREE.Matrix4().copy(S.root.matrixWorld).invert(), bb = new THREE.Box3(); G.body.updateMatrixWorld(true); G.body.traverse(o => { if (o.isMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } });
    const j = []; S.root.traverse(o => { if (/hip|knee|claw|tip/.test(o.name)) { let v = true; for (let p = o; p && p !== S.root; p = p.parent) if (!p.visible) v = false; if (v) j.push(o.name + ':' + o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).toArray().map(a => a.toFixed(2)).join(',')); } });
    return { c: BC.c.toArray().map(a => +a.toFixed(3)), r: +BC.r.toFixed(3), body: [bb.min.toArray().map(a => +a.toFixed(2)), bb.max.toArray().map(a => +a.toFixed(2))], j, scale: SPIDER.scale }; }
  return { lo: +(lo - S.P.y).toFixed(3), body: +(bw - S.P.y).toFixed(3), h: +(w.y - S.P.y).toFixed(3), spin: +S.spin.toFixed(2), x: +S.P.x.toFixed(2), z: +S.P.z.toFixed(2), rw: +BC.rw.toFixed(3), curl: +S.curl.toFixed(2) }; }

// ---------------------------------------------------------------- WALKER JETS: HIS THRUSTER SHEETS (his, Dec 8: images/fx/thruster_loop / _boost / _nozzle, on black,
// drawn ADDITIVE). The jumping spiders' belly jet: the LOOP (4 x 4) hangs down from the jet while it fires, the BOOST (4 x 2) plays once on ignition, and when the
// camera looks UP the jet the NOZZLE view (4 x 4, the glowing core + swirl) crossfades in. The sheets draw their own nozzle housing at the top of each cell:
// additive would leave its pink rim floating, so the loop / boost are CROPPED to the flame below it (WJET.crop of a cell) and the nozzle is masked to its core
// (the spider keeps its own nozzle). One InstancedMesh per sheet = 3 draws for the whole flock, frames per instance in the shader. Perf ENEMIES: WALKER JETS
// SHEETS / OLD (the old cone plume; santa.wjets).
const WJET = { on: (() => { try { return localStorage.getItem('santa.wjets') !== 'old'; } catch (e) { return true; } })(), max: 24, fps: 18, crop: .24, cropB: .2, len: 1.5, wid: .62, ms: [] };
function wjetMesh(url, cols, rows, crop, nozzle) { const tex = new THREE.TextureLoader().load(url + '?v=' + BUILD); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(1, 1); if (!nozzle) geo.translate(0, -.5, 0); const fr = new THREE.InstancedBufferAttribute(new Float32Array(WJET.max), 1), kk = new THREE.InstancedBufferAttribute(new Float32Array(WJET.max), 1);
  geo.setAttribute('aFrame', fr); geo.setAttribute('aK', kk);
  const mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex }, uGrid: { value: new THREE.Vector2(cols, rows) }, uCrop: { value: crop } }, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute float aFrame; attribute float aK; uniform vec2 uGrid; uniform float uCrop; varying vec2 vUv; varying vec2 vQ; varying float vK;
      void main() { float f = floor(aFrame + .5), c = mod(f, uGrid.x), r = floor(f / uGrid.x); float top = 1. - r / uGrid.y - uCrop / uGrid.y, bot = 1. - (r + 1.) / uGrid.y;
        vUv = vec2((c + uv.x) / uGrid.x, mix(bot, top, uv.y)); vQ = uv; vK = aK; vec3 p0 = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz;
        ${nozzle ? `vec3 cr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), cu = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float w = length(instanceMatrix[0].xyz);
          gl_Position = projectionMatrix * viewMatrix * vec4(p0 + (cr * position.x + cu * position.y) * w, 1.);`
        : `vec3 ax = instanceMatrix[1].xyz, sd = cross(ax, cameraPosition - p0); float w = length(instanceMatrix[0].xyz); sd = dot(sd, sd) > 1e-10 ? normalize(sd) * w : instanceMatrix[0].xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(p0 + sd * position.x - ax * position.y, 1.);`} }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec2 vQ; varying float vK; void main() { vec3 t = texture2D(uMap, vUv).rgb;
      ${nozzle ? 'float rr = length(vQ - .5); t *= 1. - smoothstep(.27, .36, rr);' : 't *= smoothstep(1., .9, vQ.y) * smoothstep(0., .08, vQ.y);'}   /* the nozzle masked to its core; the flame's cut edges feathered */
      gl_FragColor = vec4(t * vK, 1.);
      #include <colorspace_fragment>
    }` });
  const m = new THREE.InstancedMesh(geo, mat, WJET.max); m.count = 0; m.frustumCulled = false; m.renderOrder = 6; m.name = 'walker jets'; m.userData.fr = fr; m.userData.kk = kk; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; }
const _wjP = new THREE.Vector3(), _wjA = new THREE.Vector3(), _wjM = new THREE.Matrix4(), _wjC = new THREE.Vector3();
function wjetTick(dt) { if (!WJET.on) { for (const m of WJET.ms) m.count = 0; return; }
  if (!WJET.ms.length) WJET.ms = [wjetMesh('./images/fx/thruster_loop.webp', 4, 4, WJET.crop), wjetMesh('./images/fx/thruster_boost.webp', 4, 2, WJET.cropB), wjetMesh('./images/fx/thruster_nozzle.webp', 4, 4, 0, true)];
  const [L, B, N] = WJET.ms, n = [0, 0, 0], sc = SPIDER.scale;
  const put = (m, i, p, ax, w, f, k) => { _wjM.set(w, ax.x, 0, p.x, 0, ax.y, 0, p.y, 0, ax.z, 1, p.z, 0, 0, 0, 1); m.setMatrixAt(i, _wjM); m.userData.fr.array[i] = f; m.userData.kk.array[i] = k; };
  for (const G of golems) { const S = G.spider; if (!G.alive || !S || !S.crawl) continue; const boosting = S.thBoost != null && S.thBoost < 8 / WJET.fps; if (!S.thOn && !boosting) continue;
    S.crawl.updateWorldMatrix(true, false); S.crawl.localToWorld(_wjP.set(0, SPIDER.lift0 * sc * .95, -.02 * sc));   /* the jet's mouth (where the old plume hung) */
    _wjA.set(0, -1, 0).transformDirection(S.crawl.matrixWorld);   /* down the jet */
    _wjC.copy((WJET.cam || camera).position).sub(_wjP).normalize(); const up = clamp((_wjC.dot(_wjA) - .55) / .3, 0, 1);   /* the camera BELOW looking up the jet: the nozzle view */
    S.thT = (S.thT || 0) + dt; const flick = .85 + Math.random() * .3;
    if (S.thOn && n[0] < WJET.max) put(L, n[0]++, _wjP, _wjA.clone().multiplyScalar(WJET.len * sc * flick), WJET.wid * sc, Math.floor(S.thT * WJET.fps) % 16, 1.25 * (1 - up));
    if (boosting && n[1] < WJET.max) { S.thBoost += dt; put(B, n[1]++, _wjP, _wjA.clone().multiplyScalar(WJET.len * 1.25 * sc), WJET.wid * 1.4 * sc, Math.min(7, Math.floor(S.thBoost * WJET.fps)), 1.3 * (1 - up * .7)); }
    if (up > .02 && n[2] < WJET.max) put(N, n[2]++, _wjP.clone().addScaledVector(_wjA, .05 * sc), _wjA, WJET.wid * 1.2 * sc, Math.floor(S.thT * WJET.fps) % 16, 1.4 * up); }
  WJET.ms.forEach((m, i) => { m.count = n[i]; if (n[i]) { m.instanceMatrix.needsUpdate = true; m.userData.fr.needsUpdate = true; m.userData.kk.needsUpdate = true; } }); WJET.live = n.slice(); }
{ let last = performance.now(); const f = () => { const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; try { if (!selecting) wjetTick(dt); } catch (e) {} requestAnimationFrame(f); }; requestAnimationFrame(f); }
setTimeout(() => { if (window.JAX) window.JAX.WJET = WJET; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'WALKER JETS: ' + (WJET.on ? 'SHEETS (his thruster loop / boost / nozzle)' : 'OLD (the cone plume)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WJET.on = !WJET.on; lb(); try { localStorage.setItem('santa.wjets', WJET.on ? 'sheets' : 'old'); } catch (er) {} }); perfRow('ENEMIES', b); }, 0);
