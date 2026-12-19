// ---------------------------------------------------------------- THE FLYER (his models/enemies/flyer_01.glb, build 206)
// (his: "this little flyer enemy just needs a very primitive rig. He's got two arm segments and then a hand on each side, and a head and body.
// Basically he just hovers around like a little drone... he holds a bomb and drops bombs on you, and you shoot him and he explodes. He's segmented.")
// THE FILE: Tripo, 9 rigid parts, no skin, ~1 m, +Z forward (the face). Part map (looked at, tinted render): tripo_part_0 = the round body,
// _2 = the spike on top, _4 = a small nub under the face (NOT a bomb -- the claws are empty, so the bomb is ours), _1 / _8 / _3 = upper arm /
// lower arm / claw on -X, _6 / _7 / _5 = the same on +X. The arms HANG under the body.
// PRIMITIVE RIG (non-humanoid, in code): body + spike + nub merged on a TORSO pivot; each arm = SHOULDER -> ELBOW -> WRIST groups, every pivot the
// top end of its segment MEASURED off the geometry (flyPivot: the mean of the top 25% of its vertices). Each joint is a damped spring (pitch + roll)
// driven by the body's acceleration, so the arms dangle, lag and swing with a phase delay down the chain; the claws grip the bomb while held.
// AI: hovers FLYER.alt above the ground, keeps a ring round her and strafes. A bomber (FLYER.slots at a time) flies over her, ARMS (it hangs,
// the bomb blinks fast + beeps, a red ring marks the ground under it) and DROPS it: it falls, lands, blinks, and blows up with the game's explode
// (blocks + her). Then it fetches a new one (it pops into its claws FLYER.fetch s later).
// DAMAGE: in `golems` as a proxy (G.flyer) like the wasp / kasa, so every bullet / blast / melee reaches it; FLYER.hp pistol hits. A shot ON THE
// HELD BOMB (flyerShot, from bulletHit) blows it up in its claws; killed any other way, a held bomb falls, armed. DEATH: it bursts apart -- every
// part flies off on its own (the wasp way, robotBits), sparks, smoke, a pop.
const FLYER = { file: './models/enemies/flyer_01.glb', S: 1.2, hp: 2, alt: [2.4, 3.6], ring: [7, 11], speed: 4.2, run: 6.5, see: 30, sleep: 70, slots: 2,
  cd: [2.2, 4.5], fetch: [3, 5], arm: .75, over: 1.1, runMax: 5, fuse: .5, blastR: 2.2, br: .13, respawn: 20, homes: [[-36, 8, 2], [30, -6, 2], [6, 30, 2]] };
let FLYGLB = null; const flyers = [], fbombs = [];
const FLYPART = { body: 'tripo_part_0', top: 'tripo_part_2', nub: 'tripo_part_4', upL: 'tripo_part_1', loL: 'tripo_part_8', hdL: 'tripo_part_3', upR: 'tripo_part_6', loR: 'tripo_part_7', hdR: 'tripo_part_5' };
const fbShellGeo = (() => { const s = new THREE.SphereGeometry(1, 14, 10), c = new THREE.CylinderGeometry(.32, .38, .35, 10); c.translate(0, 1.02, 0);
  const n = [s, c].map(g => { g.deleteAttribute('uv'); return g; }); return mergeGeometries(n); })();
const fbBandGeo = new THREE.TorusGeometry(1.0, .09, 6, 20).rotateX(Math.PI / 2);
const fbShellMat = new THREE.MeshStandardMaterial({ color: 0x25212c, roughness: .35, metalness: .6 });
const fbLedOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .35, .5), toneMapped: false }), fbLedOff = new THREE.MeshBasicMaterial({ color: 0x3a0c18 });
const fbRingGeo = new THREE.RingGeometry(.82, 1, 28).rotateX(-Math.PI / 2), fbRingMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .25, .4), toneMapped: false, transparent: true, opacity: .7, depthWrite: false });
function flyPivot(g) { const p = g.attributes.position; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
  const cut = y1 - (y1 - y0) * .25, c = new THREE.Vector3(); let n = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) >= cut) { c.x += p.getX(i); c.y += p.getY(i); c.z += p.getZ(i); n++; }
  return c.divideScalar(n || 1); }
function flyPrep(g) { // once per GLB: the baked part geometries, the measured pivots, each segment's geometry moved onto its own pivot
  g.scene.updateMatrixWorld(true); const raw = {}; let mat = null;
  g.scene.traverse(o => { if (!o.isMesh) return; for (const k in FLYPART) if (FLYPART[k] === o.name) { raw[k] = o.geometry.clone().applyMatrix4(o.matrixWorld); mat = o.material; } });
  mat = mat.clone(); glowPatch(mat, { self: 1, kC: 2.2, vC: .45 }); // the cyan eyes / lights glow at night (not the pink shell), one shared material for every flyer
  const T = new THREE.Vector3(0, .56, 0), P = { T }; for (const s of ['L', 'R']) { P['sh' + s] = flyPivot(raw['up' + s]); P['el' + s] = flyPivot(raw['lo' + s]); P['wr' + s] = flyPivot(raw['hd' + s]); }
  const at = (geo, v) => geo.clone().translate(-v.x, -v.y, -v.z), body = ['body', 'top', 'nub'].map(k => at(raw[k], T));
  const G = { body: mergeGeometries(body.map(x => x.index ? x.toNonIndexed() : x)), bodyPieces: body };
  for (const s of ['L', 'R']) { G['up' + s] = at(raw['up' + s], P['sh' + s]); G['lo' + s] = at(raw['lo' + s], P['el' + s]); G['hd' + s] = at(raw['hd' + s], P['wr' + s]); }
  const hc = s => { raw['hd' + s].computeBoundingBox(); return raw['hd' + s].boundingBox.getCenter(new THREE.Vector3()); };
  P.bomb = hc('L').add(hc('R')).multiplyScalar(.5); // the bomb sits between the claws
  FLYGLB.rig = { P, G, mat }; console.log('[flyer] pivots', JSON.stringify(Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.toArray().map(x => +x.toFixed(3))])))); }
/* (growth over time, Colin: "it gets slower the longer I play") every bomb a flyer fetched made its own ring (03c RFX.single: a new geometry) and a spent bomb
   only took it out of the scene -- never disposed: ~700 orphan GPU geometries in 6 min of fighting. Spent rings go back to FBRING; past 24 spare, freed. */
const FBRING = []; const FBRING_NONE = { visible: false, position: new THREE.Vector3(), scale: new THREE.Vector3(), quaternion: new THREE.Quaternion(), isStub: 1 };   /* a blown bomb's ring slot: no longer its own */
function fbRingFree(r) { if (!r || r.isStub) return; if (!r) return; scene.remove(r); if (FBRING.length < 24 && !FBRING.includes(r)) FBRING.push(r); else r.geometry.dispose(); }
function makeFBomb() { // the bomb: a dark shell + cap, a band that blinks (two shared materials swapped, no per-bomb material)
  const g = new THREE.Group(), sh = new THREE.Mesh(fbShellGeo, fbShellMat), band = new THREE.Mesh(fbBandGeo, fbLedOff); sh.castShadow = true; g.add(sh, band); g.scale.setScalar(FLYER.br);
  const ring = FBRING.pop() || RFX.single('mark', { ground: true, tint: [1.8, .45, .55] }); ring.u = 1; ring.visible = false; ring.renderOrder = 2; ring.scale.setScalar(1); ring.quaternion.identity(); scene.add(ring);   /* (growth fix) a spent bomb's ring is REUSED (FBRING) */ /* (build 449) the shared ring (03c): the blast-radius telegraph */
  return { g, band, ring, st: 'held', v: new THREE.Vector3(), t: 0, fuse: 0, blink: 0, owner: null }; }
function spawnFlyer(x, z, home) {
  if (!FLYGLB) { if (FLYER.loading) { FLYER.loading.push([x, z, home]); return; } FLYER.loading = [[x, z, home]];
    gltfLoader.load(FLYER.file + '?v=' + BUILD, g => { FLYGLB = g; flyPrep(g); const L = FLYER.loading; FLYER.loading = null; for (const a of L) spawnFlyer(...a); }, undefined, e => console.warn('flyer', e)); return; }
  const R = FLYGLB.rig, P = R.P, root = new THREE.Group(), model = new THREE.Group(); model.scale.setScalar(FLYER.S); root.add(model);
  const mesh = geo => { const m = new THREE.Mesh(geo, R.mat); m.castShadow = true; m.userData.shKeep = 1; return m; };
  const torso = new THREE.Group(); torso.position.copy(P.T); torso.add(mesh(R.G.body)); model.add(torso);
  const J = {}; for (const s of ['L', 'R']) {
    const sh = new THREE.Group(), el = new THREE.Group(), wr = new THREE.Group();
    sh.position.copy(P['sh' + s]).sub(P.T); el.position.copy(P['el' + s]).sub(P['sh' + s]); wr.position.copy(P['wr' + s]).sub(P['el' + s]);
    sh.add(mesh(R.G['up' + s]), el); el.add(mesh(R.G['lo' + s]), wr); wr.add(mesh(R.G['hd' + s])); torso.add(sh);
    for (const [k, o] of [['sh', sh], ['el', el], ['wr', wr]]) J[k + s] = { o, x: 0, z: 0, wx: 0, wz: 0 }; }
  const alt = rand(...FLYER.alt), F = { root, model, torso, J, hp: FLYER.hp, alive: true, home: home || [x, z], vel: new THREE.Vector3(), pv: new THREE.Vector3(), acc: new THREE.Vector3(),
    t: rand(0, 9), alt, ang: rand(0, 6.28), rad: rand(...FLYER.ring), dir: Math.random() < .5 ? 1 : -1, cd: rand(...FLYER.cd), st: 'ring', st_t: 0, yaw: rand(0, 6.28), lean: new THREE.Vector2(), bomb: null, fetch: 0 };
  flyMerge(F); /* (frame-rate pass) body + arms = one skinned draw */
  flyGive(F, true);
  root.position.set(x, groundUnder(x, z, 40) + alt, z); scene.add(root);
  F.G = { flyer: F, pos: new THREE.Vector3(x, root.position.y, z), alive: true, drop: 0, hp: 1, r: .4 * FLYER.S, h: 1.0 * FLYER.S, cy: .55 * FLYER.S, vel: new THREE.Vector3(), yaw: 0, m: root };
  golems.push(F.G); flyers.push(F);
  if (!FLYER.warm) { FLYER.warm = 1; try { ehitPatch(R.mat); } catch (e) {} const B = F.bomb; B.band.material = fbLedOn; B.ring.visible = true; warmObj(root); warmObj(B.ring); B.band.material = fbLedOff; B.ring.visible = false; } // compile now, not on first sight
  return F;
}
// ONE DRAW FOR THE FLYER'S BODY (frame-rate pass, his cube at 804 draws): a flyer was 7 meshes (torso + upper arm / forearm / claw each side) + its bomb,
// 9 draws and 9 more in the shadow pass. The 7 become ONE skinned mesh whose bones ARE the joint groups (torso, sh / el / wr each side): the arm code
// turns those groups exactly as before. The merged geometry is made once (every fresh flyer is in the same pose); the death burst builds its pieces
// from the rig's own geometries, so it is untouched. The bomb stays its own 2 draws (it leaves the claws).
function flyMerge(F) { const R = FLYGLB.rig, bones = [F.torso]; for (const s of ['L', 'R']) for (const k of ['sh', 'el', 'wr']) bones.push(F.J[k + s].o);
  F.model.updateMatrixWorld(true); const list = []; bones.forEach((b, bi) => { for (const c of b.children) if (c.isMesh) list.push([c, bi]); });
  if (!R.skinGeo) { const inv = F.model.matrixWorld.clone().invert(), uvAll = list.every(([m]) => m.geometry.attributes.uv);
    const gs = list.map(([m, bi]) => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', ...(uvAll ? ['uv'] : [])].includes(k)) g.deleteAttribute(k);
      g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); const n = g.attributes.position.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
      for (let v = 0; v < n; v++) { I[v * 4] = bi; W[v * 4] = 1; } g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); return g; });
    R.skinGeo = mergeGeometries(gs); gs.forEach(g => g.dispose()); R.skinGeo.computeBoundingSphere(); R.skinSphere = R.skinGeo.boundingSphere.clone(); R.skinSphere.radius *= 1.6; }
  const sm = new THREE.SkinnedMesh(R.skinGeo, R.mat); sm.castShadow = true; sm.userData.shKeep = 1; F.model.add(sm); F.model.updateMatrixWorld(true);
  sm.bind(new THREE.Skeleton(bones, bones.map(b => b.matrixWorld.clone().invert())), sm.matrixWorld.clone());
  sm.boundingSphere = R.skinSphere.clone(); /* bind space; 1.6 x the rest pose's bounds for the arms' swing -- so it still frustum-culls */
  for (const [m] of list) m.parent.remove(m); F.skin = sm; }
/* (2032, Colin: a metal PING, "a tink or a tang", constantly with enemies around, even standing still) IT WAS THIS: every bomber wasp re-arming (a fresh bomb
   pops into its claws, every few seconds each) played 'ping' at 1.4-1.6x -- a bright tink -- at a fixed .2, any distance. Now: at most once per bomber per
   FLYPING.per s and once per FLYPING.gap s across all of them, quieter (FLYPING.vol), with local hearing (06 SFXW: full within 8 m, gone by 30 m). OLD = as was. */
const FLYPING = { on: (() => { try { return localStorage.getItem('santa.flyping') !== 'OLD'; } catch (e) { return true; } })(), per: 12, gap: 4, vol: .12, last: -1e9, n: 0, cut: 0 };
function flyGive(F, quiet) { // a fresh bomb pops into its claws
  const B = makeFBomb(); B.owner = F; F.bomb = B; F.model.add(B.g); B.g.position.copy(FLYGLB.rig.P.bomb); B.pop = quiet ? 1 : 0;
  if (!quiet) { const c = F.root.localToWorld(FLYGLB.rig.P.bomb.clone().multiplyScalar(FLYER.S));
    for (let q = 0; q < 10; q++) spark(c, new THREE.Vector3(rand(-2, 2), rand(-1, 2), rand(-2, 2)), rand(.2, .35), rand(.12, .22), 8 + Math.floor(rand(0, 4)), facE([2, .5, 1.6]), { drag: 3 });
    { const now = performance.now(); if (!FLYPING.on) sfxSet('ping', .2, 1.4, 1.6); else if (now - (F.pingT || -1e9) > FLYPING.per * 1000 && now - FLYPING.last > FLYPING.gap * 1000) { F.pingT = now; FLYPING.last = now; FLYPING.n++; sfxSet('ping', FLYPING.vol, 1.4, 1.6, c); } else FLYPING.cut++; } } }
/* (1943, Colin live 1935: "that tonal beep beep, beep beep ... so annoying ... maybe the centipede guy") THE ENEMY TELLS: every enemy 'beep' (the centipede
   stepped with one EVERY STEP -- 131 in a minute in the cube arena, two of them out of step = "beep beep, beep beep"; the bomber's bomb ARM blinked one 9x a
   second; hive / walker / cube-hive tells) is QUIET now: no tone -- a soft wood tok (deb_tok), much quieter (x.35), at most one every BEEPQ.gap s across ALL
   enemies; the per-step / per-blink callers are gone (an alert plays once). Perf AUDIO: ENEMY BEEPS QUIET / OLD (santa.beepq). */
setTimeout(() => { if (window.JAX) window.JAX.beepq = BEEPQ; }, 0);
const BEEPQ = { on: (() => { try { return localStorage.getItem('santa.beepq') !== 'OLD'; } catch (e) { return true; } })(), gap: 1.5, k: .35, last: -9, n: 0, cut: 0 };
function flyBeep(at, f = 1500, vol = .12, rep = false) { if (!AC) return; const d = at.distanceTo(player.pos), v = vol * clamp(1.2 - d / 30, 0, 1); if (v <= .005) return;
  if (!BEEPQ.on) { sfxBeep(f, v); return; } if (rep) { BEEPQ.cut++; return; }   /* rep: a repeating tell (a step, a blink): silent under QUIET */
  const now = performance.now() / 1000; if (now - BEEPQ.last < BEEPQ.gap) { BEEPQ.cut++; return; } BEEPQ.last = now; BEEPQ.n++;
  sfxSet('deb_tok', Math.min(.3, (SFXW.fall ? vol : v) * 4 * BEEPQ.k), .75 + .15 * Math.min(1, f / 2000), .85 + .15 * Math.min(1, f / 2000), SFXW.fall ? at : null); } /* (build 331) OLD: a recorded beep at the old pitch */
function flyRelease(F, v) { // the bomb leaves its claws into the world (falls with gravity)
  const B = F.bomb; if (!B) return null; F.bomb = null; F.fetch = rand(...FLYER.fetch); scene.attach(B.g); B.st = 'fall'; B.owner = null; B.t = 0;
  if (GF.local) B.Q = GF.Qd.clone(); // (build 234) dropped in a flyer's face frame (its velocity is in it): it falls toward that face
  B.v.copy(F.vel).multiplyScalar(.6).add(v || new THREE.Vector3(0, -1, 0)); fbombs.push(B); return B; }
function flyerHurt(F, dmg, push, at) {
  if (!F.alive) return; F.hp -= dmg; if (push) { _v.copy(push).setY(0); if (_v.lengthSq() > .01) F.vel.addScaledVector(_v.normalize(), 5); } F.vel.y += 1.5;
  if (F.st === 'run' || F.st === 'arm') { F.st = 'ring'; F.st_t = 0; F.cd = rand(...FLYER.cd); } // a hit knocks it off its bombing run
  sfxSet('imp_metal', .4, 1.2, 1.4); if (F.hp <= 0) flyerDie(F, push || new THREE.Vector3(), dmg >= 3 ? 'chain' : null);
}
function flyerShot(p) { // bulletHit: a shot that meets a bomb -- in the claws it goes off there (the big kill), a dropped one goes off where it is
  for (const F of flyers) if (F.alive && F.bomb && (typeof bhnWP === 'function' ? bhnWP(F.bomb.g, _t) : F.bomb.g.getWorldPosition(_t)).distanceTo(p) < FLYER.br * FLYER.S * 1.25 + .12) { flyerDie(F, new THREE.Vector3(), 'bomb'); return true; }
  for (const B of fbombs) if (!B.gone && B.g.position.distanceTo(p) < FLYER.br * FLYER.S + .2) { B.fuse = 0; B.st = 'rest'; B.now = 1; return true; }
  return false; }
function flyerDie(F, push, how) {
  F.alive = false; F.G.alive = false; const i = golems.indexOf(F.G); if (i >= 0) golems.splice(i, 1); powerBurst(F.root.position.clone().setY(F.root.position.y + .5), POWER.per.wasp);
  // its bomb: shot (or a blast) = it goes off in its claws; otherwise it drops, armed
  if (F.bomb) { const B = flyRelease(F, new THREE.Vector3(push.x, -1, push.z)); if (how) { B.st = 'rest'; B.fuse = how === 'bomb' ? 0 : .12; B.now = how === 'bomb' ? 1 : 0; } }
  // SEGMENTED: every part flies off as its own piece -- the body pieces (body / spike / nub, split back out of the merged torso), arms, claws
  F.model.updateMatrixWorld(true); const R = FLYGLB.rig, c = F.root.localToWorld(new THREE.Vector3(0, .5 * FLYER.S, 0));
  /* (FXOPT) each part's CENTRED geometry is made once and shared by every death (it was cloned + measured 9x per kill, and disposed with the bit) */
  const mk = (geo, wm) => { let g2, ctr; if (FXO.on) { const C = geo.userData.fxoC || (geo.userData.fxoC = (() => { const q = geo.clone(); q.computeBoundingBox(); const c = q.boundingBox.getCenter(new THREE.Vector3()); q.translate(-c.x, -c.y, -c.z); q.computeBoundingSphere(); return { q, c }; })()); g2 = C.q; ctr = C.c; }
    else { g2 = geo.clone(); g2.userData.bitOwn = 1; g2.computeBoundingBox(); ctr = g2.boundingBox.getCenter(new THREE.Vector3()); g2.translate(-ctr.x, -ctr.y, -ctr.z); }
    const m = new THREE.Mesh(g2, R.mat); m.castShadow = !FXO.on || R.G.bodyPieces.includes(geo);   /* (FXOPT) the 3 body pieces cast; the 6 small arm / claw bits not (a shadow draw each) */ wm.clone().multiply(new THREE.Matrix4().makeTranslation(ctr.x, ctr.y, ctr.z)).decompose(m.position, m.quaternion, m.scale); scene.add(m); return m; };
  const k = how === 'bomb' || how === 'chain' ? 1.6 : 1, fling = o => { const d = o.position.clone().sub(c); d.y = Math.max(d.y, 0) + .3; d.normalize();
    robotBits.push({ o, v: d.multiplyScalar(rand(3, 7) * k).add(new THREE.Vector3(push.x * 3 + F.vel.x * .4, rand(2, 5), push.z * 3 + F.vel.z * .4)), w: new THREE.Vector3(rand(-10, 10), rand(-8, 8), rand(-10, 10)), t: 0, small: 1 }); };
  for (const geo of R.G.bodyPieces) fling(mk(geo, F.torso.matrixWorld));
  for (const s of ['L', 'R']) for (const [j, g] of [['sh', 'up'], ['el', 'lo'], ['wr', 'hd']]) fling(mk(R.G[g + s], F.J[j + s].o.matrixWorld));
  while (robotBits.length > 70) { const b = robotBits.shift(); bitFree(b); }
  for (let q = 0; q < 16; q++) spark(c, new THREE.Vector3(rand(-6, 6), rand(0, 6), rand(-6, 6)), rand(.3, .55), rand(.2, .4), 8 + Math.floor(rand(0, 4)), q % 3 ? facE([2, .45, 1.6]) : facE([.5, 1.7, 2.3]), { drag: 2, rise: -6 });
  for (let q = 0; q < 6; q++) puff(c, new THREE.Vector3(rand(-2, 2), rand(.5, 2.5), rand(-2, 2)), rand(.6, 1), .2, .9, facE(0x5a5048), facE(0x2c2a28), false, .6, 1.6, .5);
  explodeSmall(c); sfxSet('boom', .5, 1.25, 1.45); sfxSet('imp_metal', .55, .8, 1); shk('misc', .14);
  scene.remove(F.root); skelFree(F.root); F.deadT = 0;
}
function fbombBlow(B) {
  const p = B.g.getWorldPosition(new THREE.Vector3()); B.gone = true; scene.remove(B.g); fbRingFree(B.ring); B.ring = FBRING_NONE; if (B.owner && B.owner.bomb === B) B.owner.bomb = null;
  explode(p, FLYER.blastR, .85, .7, false); const P = player;
  if (P.pos.clone().setY(P.pos.y + .9).distanceTo(p) < FLYER.blastR + .4 && !P.kd) { P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 2); } }
const _fq = new THREE.Vector3();
function updateFlyers(dt) {
  const P = player; let bombing = flyers.filter(f => f.alive && (f.st === 'run' || f.st === 'arm')).length;
  // (build 234) the body of one flyer's frame, as a step: in FLAT run as is; off the flat world inside the frame of the face under IT (flyFramed)
  const step = F => {
    const r = F.root.position, dx = P.pos.x - r.x, dz = P.pos.z - r.z, d = Math.hypot(dx, dz);
    if (d > FLYER.sleep) { F.root.visible = d < FLYER.sleep * 1.6; F.G.pos.set(r.x, r.y, r.z); return; } // SLEEP far off: no AI, no rig
    F.root.visible = true; F.t += dt; F.st_t += dt; const see = d < FLYER.see && !selecting && !P.down && F.G.eng !== false; /* (build 581) the leash (05d engTick) */
    // (build 421, his: "I flew up with the jetpack and they just kept flying HIGHER than me, my bullets went under them... they shouldn't always just go
    // above you") THE BAND: they cruise FLYER.alt over the ground under them -- or over the last thing she STOOD on (a roof she is fighting from), never
    // over where she is in the air. She jetpacks up level with / above them = they hold the band (capped), strafe faster and DIP away: shootable at eye
    // level or from above. A bomb run only when she is below them.
    if (P.grounded || F.herY === undefined) F.herY = P.pos.y;
    const gy = groundUnderFx(r.x, r.z, r.y + 1), floor = Math.max(gy, see ? Math.min(F.herY, r.y + 2) : gy), above = see && P.pos.y > r.y - 1.2; let want = new THREE.Vector3(), face = Math.atan2(dx, dz), spd = FLYER.speed;
    if (F.st === 'ring') { // keep a ring round her, strafing; hold the bomb, wait a turn
      if (see) { F.ang += dt * .45 * F.dir * (5 / F.rad) * 2 * (above ? 2 : 1); if (Math.random() < dt * .15) F.dir *= -1;
        const tx = P.pos.x - Math.sin(F.ang) * F.rad, tz = P.pos.z - Math.cos(F.ang) * F.rad; want.set(tx - r.x, 0, tz - r.z); if (want.length() > 1) want.setLength(spd); else want.multiplyScalar(spd);
        if (F.bomb) { F.cd -= dt; if (F.cd <= 0 && bombing < FLYER.slots && d < 16 && !above) { F.st = 'run'; F.st_t = 0; bombing++; flyBeep(r, 900, .08); } } }
      else { const hm = F.homeL || F.home; want.set(hm[0] - r.x, 0, hm[1] - r.z); if (want.length() > 1) want.setLength(spd * .5); else want.set(0, 0, 0); }
      if (!F.bomb) { F.fetch -= dt; if (F.fetch <= 0) { flyGive(F); F.cd = rand(...FLYER.cd); } } }
    else if (F.st === 'run') { // fly over her (a little lead on her motion)
      const tx = P.pos.x + P.vel.x * .25, tz = P.pos.z + P.vel.z * .25; want.set(tx - r.x, 0, tz - r.z); const h = want.length(); want.setLength(Math.min(FLYER.run, h * 3));
      if (h < FLYER.over) { F.st = 'arm'; F.st_t = 0; } else if (F.st_t > FLYER.runMax || !see || !F.bomb || above) { F.st = 'ring'; F.cd = rand(...FLYER.cd); } }
    else if (F.st === 'arm') { // the TELL: it hangs over her, the bomb blinks fast and beeps, a red ring on the ground -- then lets go
      want.set(dx, 0, dz).multiplyScalar(1.2); if (want.length() > 1.6) want.setLength(1.6); // drifts after her slowly: a sidestep beats it
      if (!F.bomb || above) { F.st = 'ring'; F.cd = rand(...FLYER.cd); } else if (F.st_t > FLYER.arm) { flyRelease(F); F.st = 'flee'; F.st_t = 0; sfxSet('whoosh', .3, 1.4, 1.6); } }
    else if (F.st === 'flee') { want.set(-dx, 0, -dz).setLength(FLYER.run * .8); want.y = 2; if (F.st_t > .9) { F.st = 'ring'; F.st_t = 0; F.rad = rand(...FLYER.ring); F.ang = Math.atan2(P.pos.x - r.x, P.pos.z - r.z); } }
    const ty = floor + F.alt + (F.st === 'arm' ? .3 : 0) + Math.sin(F.t * 1.1) * .2 - (above && F.st === 'ring' ? 1.2 + .6 * Math.sin(F.t * 2.3) : 0); want.y += (ty - r.y) * 2.2; /* she is up at its level: a dip + weave, never a climb */
    if (F.st === 'flee' && above) want.y = Math.min(want.y, 0);
    if (cellAt(r.x, r.y - .2, r.z) || cellAt(r.x, r.y + .6, r.z)) want.y += 5; // blocks under / in it: rise
    F.pv.copy(F.vel); F.vel.x = damp(F.vel.x, want.x, 2.6, dt); F.vel.z = damp(F.vel.z, want.z, 2.6, dt); F.vel.y = damp(F.vel.y, want.y, 3, dt);
    r.addScaledVector(F.vel, dt); if (r.y < gy + .5) { r.y = gy + .5; F.vel.y = Math.max(0, F.vel.y); }
    { const top = floor + FLYER.alt[1] + 1; if (r.y > top && !(cellAt(r.x, r.y - .2, r.z) || cellAt(r.x, r.y + .6, r.z))) { r.y = damp(r.y, top, 4, dt); F.vel.y = Math.min(F.vel.y, 0); } } /* (build 421) the band's top is a ceiling */
    for (const O of flyers) if (O !== F && O.alive) { _v.subVectors(r, O.root.position); const dd = _v.length(); if (dd < 1.6 && dd > 1e-3) r.addScaledVector(_v, (1.6 - dd) / dd * .5); }
    // body: turn to her, LEAN into its motion, bob
    let dy = face - F.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); F.yaw += clamp(dy, -4 * dt, 4 * dt); F.root.rotation.y = F.yaw;
    const sy = Math.sin(F.yaw), cy = Math.cos(F.yaw), vf = F.vel.x * sy + F.vel.z * cy, vs = F.vel.x * cy - F.vel.z * sy;
    F.lean.x = damp(F.lean.x, clamp(vf * .07, -.4, .4), 5, dt); F.lean.y = damp(F.lean.y, clamp(-vs * .07, -.4, .4), 5, dt);
    F.model.rotation.set(F.lean.x, 0, F.lean.y); F.model.position.y = Math.sin(F.t * 2.3) * .07;
    // the RIG: each joint a damped spring (pitch x, roll z), pulled by the body's acceleration (the arms trail it) + a lazy sway, lag down the chain
    _fq.subVectors(F.vel, F.pv).divideScalar(Math.max(dt, 1e-3)); F.acc.lerp(_fq, 1 - Math.exp(-10 * dt)); const af = F.acc.x * sy + F.acc.z * cy, as = F.acc.x * cy - F.acc.z * sy;
    const hold = F.bomb ? 1 : 0, open = F.st === 'arm' ? Math.min(1, F.st_t / FLYER.arm) : F.st === 'flee' ? 1 - Math.min(1, F.st_t / .9) : 0;
    for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; let px = 0, pz = 0;
      for (const [j, ks, c, ka, ph] of [['sh', 34, 6, .045, 0], ['el', 24, 4.5, .03, .7], ['wr', 16, 3.5, .02, 1.4]]) { const J = F.J[j + s];
        const sway = Math.sin(F.t * 1.9 - ph + (sg > 0 ? 0 : 1.3)), tx = af * ka + sway * .07 + px * .35 + (j === 'sh' ? .12 * hold : 0);
        const tz = -as * ka + sway * .05 * sg + pz * .35 + (j === 'wr' ? sg * .22 * hold : j === 'sh' ? -sg * .55 * open : -sg * .2 * open);
        J.wx += ks * (tx - J.x) * dt; J.wz += ks * (tz - J.z) * dt; J.wx *= Math.exp(-c * dt); J.wz *= Math.exp(-c * dt);
        J.x = clamp(J.x + J.wx * dt, -1, 1); J.z = clamp(J.z + J.wz * dt, -1, 1); J.o.rotation.set(J.x, 0, J.z); px = J.x; pz = J.z; } }
    // the held bomb rides between the claws; it blinks slowly, fast while it ARMS (+ a beep each blink)
    if (F.bomb) { const B = F.bomb; F.model.updateMatrixWorld(true);
      const a = F.J.wrL.o.localToWorld(_t.set(0, -.07, 0)), b = F.J.wrR.o.localToWorld(_v.set(0, -.07, 0)); B.g.position.copy(F.model.worldToLocal(a.add(b).multiplyScalar(.5)));
      B.pop = Math.min(1, B.pop + dt * 5); B.g.scale.setScalar(FLYER.br * (B.pop < 1 ? 1 + Math.sin(B.pop * Math.PI) * .4 : 1) * Math.max(.05, B.pop));
      const hz = F.st === 'arm' ? 9 : F.st === 'run' ? 4 : 1.2, on = (F.t * hz) % 1 < .45; if (on && B.band.material !== fbLedOn && F.st === 'arm') flyBeep(r, 1700, .13, true);
      B.band.material = on ? fbLedOn : fbLedOff; B.ring.visible = F.st === 'arm';
      if (B.ring.visible) { const gg = groundUnderFx(r.x, r.z, r.y); B.ring.position.set(r.x, gg + .04, r.z); B.ring.scale.setScalar(FLYER.blastR * (.85 + .15 * Math.sin(F.t * 18))); } }
    F.G.pos.set(r.x, r.y + F.model.position.y, r.z); F.G.yaw = F.yaw;
  };
  for (let i = flyers.length - 1; i >= 0; i--) { const F = flyers[i];
    if (!F.alive) { F.deadT += dt; if (F.deadT > .5) { flyers.splice(i, 1); const h = F.home; if (!h.hive && HIVE.endless) setTimeout(() => { if (!selecting) { if (h.cz) czFlyer(h[0] + rand(-3, 3), h[1] + rand(-3, 3)); else spawnFlyer(h[0] + rand(-3, 3), h[1] + rand(-3, 3), h); } }, FLYER.respawn * 1000); } continue; }
    if (CZ.on && !F.home.cz) { F.root.visible = false; continue; } // (build 234) the cube zone: the world's own flyers far below sleep
    if (GF.orb && GF.kind !== 'flat') continue; /* (build 614) ?sb=orbit: while a cube owns her the world's flyers hold where they are (enemy gravity under the bodies is step 3) */
    if (GF.kind === 'flat') step(F); else flyFramed(F, () => step(F));
  }
  // dropped bombs: fall, land (ground or a block), blink, BOOM
  const bstep = B => { B.t += dt; const g = B.g, p = g.position, rr = FLYER.br * FLYER.S;
    if (B.st === 'fall') { B.v.y -= 18 * dt; p.addScaledVector(B.v, dt); g.rotation.x += dt * 3; g.rotation.z += dt * 2;
      const gy = groundUnderFx(p.x, p.z, p.y + .5); if (p.y - rr <= gy || cellAt(p.x, p.y - rr, p.z)) { if (p.y - rr < gy) p.y = gy + rr; B.st = 'rest'; B.fuse = Math.max(B.fuse || 0, FLYER.fuse); B.v.set(0, 0, 0); sfxThud(); flyBeep(p, 2000, .14); } }
    if (B.t > 6) { B.st = 'rest'; B.fuse = 0; } // never lost in a hole
    if (B.st === 'rest') { B.fuse -= dt; if (B.fuse <= 0 || B.now) return 'blow'; }
    const on = (B.t * (B.st === 'rest' ? 14 : 9)) % 1 < .5; B.band.material = on ? fbLedOn : fbLedOff;
    const gg = groundUnderFx(p.x, p.z, p.y); B.ring.visible = true; B.ring.position.set(p.x, gg + .04, p.z); B.ring.scale.setScalar(FLYER.blastR * (.9 + .1 * Math.sin(B.t * 22))); };
  for (let i = fbombs.length - 1; i >= 0; i--) { const B = fbombs[i]; if (B.gone) { fbombs.splice(i, 1); continue; }
    const res = B.Q && GF.kind !== 'flat' ? bombFramed(B, () => bstep(B)) : bstep(B); // (build 234) a bomb falls toward the face it was dropped over
    if (res === 'blow') { fbombBlow(B); fbombs.splice(i, 1); } }
}
// ---- (build 234) OFF THE FLAT WORLD (00b_gravity): a flyer runs its own AI unchanged in the frame of the face under IT -- its position, her
// position / velocity and the world queries (groundUnder, cellAt) all in that frame -- then back to the world; its body leans to that face
// through a smoothed copy of the frame (it turns round an edge like she does). A bomb keeps the frame it was dropped in.
const _fyP = new THREE.Vector3(), _fyV = new THREE.Vector3(), _fyQ = new THREE.Quaternion(), _fyU = new THREE.Vector3(), _fyY = new THREE.Quaternion(), _fyA = new THREE.Vector3(0, 1, 0);
function flyIn(Q, ...pts) { _fyQ.copy(GF.Qd); GF.Qd.copy(Q); _fyH = GF.hs; GF.hs = GF.cube.h; /* (build 297) a face frame: the face's own plane */ GF.local = true; for (const v of pts) gfL(v, v); }
let _fyH = 20;
function flyOut(...pts) { for (const v of pts) gfW(v, v); GF.Qd.copy(_fyQ); GF.hs = _fyH; GF.local = false; }
const flyFramed = (F, fn) => enemyFramed(F, fn); // (build 239) the same shim serves every flying enemy (the wasps too)
function enemyFramed(F, fn) { const P = player, r = F.root.position;
  const fin = v => isFinite(v.x + v.y + v.z); /* (build 306) NaN-proof: a bad position never enters the frame shim, and a step that made one is undone */
  if (!fin(r)) { if (F.lastOk) r.copy(F.lastOk); else if (F.homeW && fin(F.homeW)) r.copy(F.homeW); else r.set(0, 0, 0); if (F.vel) F.vel.set(0, 0, 0); if (F.G && F.G.vel) F.G.vel.set(0, 0, 0); GF.enemyNaN = (GF.enemyNaN || 0) + 1; }
  (F.lastOk || (F.lastOk = new THREE.Vector3())).copy(r);
  gravUpAxis(r, _fyU); /* (build 297) the flyers keep whole face frames */ if (!F.Qf) { F.Qf = snapQ(gravFrame(_fyU, new THREE.Quaternion())); F.Qv = F.Qf.clone(); }
  _gv.set(0, 1, 0).applyQuaternion(F.Qf); if (_fyU.dot(_gv) < .5 && gravSwitchOk(r, _fyU, _gv)) { _gq.setFromUnitVectors(_gv, _fyU); F.Qf.premultiply(_gq); snapQ(F.Qf); }
  _fyP.copy(P.pos); _fyV.copy(P.vel); flyIn(F.Qf, P.pos, r); P.vel.applyQuaternion(_gqi.copy(F.Qf).invert());
  if (F.homeW) { const h = gfL(F.homeW, new THREE.Vector3()); F.homeL = [h.x, h.z]; }
  fn();
  const ring = F.bomb && F.bomb.ring.visible ? F.bomb.ring : null; flyOut(r, F.G.pos, ...(ring ? [ring.position] : []));
  if (!fin(r) || (F.vel && !fin(F.vel))) { r.copy(F.lastOk); if (F.vel) F.vel.set(0, 0, 0); if (F.G) { F.G.pos.copy(r); if (F.G.vel) F.G.vel.set(0, 0, 0); } GF.enemyNaN = (GF.enemyNaN || 0) + 1; } /* (build 306) */
  if (gravPushOut(r, F.pad ?? .6)) F.G.pos.copy(r); // (build 243) never inside the planet's body: a hard push out to its surface (+ a margin)
  P.pos.copy(_fyP); P.vel.applyQuaternion(F.Qf); // (build 239) her velocity back from its frame -- a hit's push on her is kept
  F.Qv.slerp(F.Qf, 1 - Math.exp(-6 * (P.dtLast || 1 / 60))); F.root.quaternion.copy(F.Qv).multiply(_fyY.setFromAxisAngle(_fyA, F.yaw)); if (ring) ring.quaternion.copy(F.Qf); }
function bombFramed(B, fn) { const p = B.g.position; flyIn(B.Q, p); const res = fn(); flyOut(p, B.ring.position); B.ring.quaternion.copy(B.Q); return res; }

spawnFlyer = (f => function () { return NOROB.on ? null : f.apply(this, arguments); })(spawnFlyer); /* NO ROBOTS (04 NOROB) */
