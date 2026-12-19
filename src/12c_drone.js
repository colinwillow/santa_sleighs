// ---------------------------------------------------------------- DRONE POWER-UPS (Colin, Dec 6: "a radar drone like Call of Duty's UAV: you throw it up
// in the air and it shows the enemies on your minimap ... and a helper drone, a little disc with two guns that follows you around and shoots enemies").
// Both are POWER-UPS (05g PWD / POWERUPS: the same drop, the same rail button, the same pickup chime). Tapping the rail button does not fly a tile into her
// chest: she THROWS the ball up (her own overhand throw, 09c TH2) and it transforms in the air.
//  * RADAR (RADAR): a ball that, at the top of the throw, swings out four rotor arms, drops a radar dish and climbs to RADAR.alt m, circling RADAR.r m round
//    a point that drifts after its owner, for RADAR.dur s. While it is up, drnRadarReveal() is fed: EVERY ENEMY shows on the minimap (11b mapDraw ->
//    drnMapDraw: red diamonds + a sweep), for the owner's whole team (co-op: everyone; versus: team-mates; bots on your side count). It can be shot down
//    (RADAR.hp): the reveal ends with it, and it SHATTERS (05d hiveShatter on each of its parts + sparks + a metal crunch).
//  * HELPER (build 1037): see the HELPER block below.
// Shared plumbing (one copy for both kinds):
//  * ONE LIST of the drones this phone OWNS (DRN.list: hers + her bots'), and GHOSTS (DRN.ghost) for the drones other phones own, streamed (11_net events:
//    'drn' = the owner's states at DRN.hz, 'drnx' = gone (x = shattered), 'drnh' = a hit on a ghost, sent to its owner, who applies it). Owner-authoritative.
//  * TARGETS: bullets (09 bulletHit -> droneShot, any shooter: her, a bot through BOT.shooter), the mechs' plasma bolts (04 updateMechShots -> drnBolt;
//    mechThink also WINDS UP at a drone in reach: drnLure), blasts (03 explode -> drnBlast), bots (12 botCands -> drnBotCands, a low-priority target like a
//    golem). Hostility = the shooter vs the drone's OWNER (botHostile / netMate); enemies are hostile to every drone.
//  * BOTS: a bot walking over a drone drop throws it at once (12 botLootTake -> drnBotTake); bots want one when they have none (botLootGoal).
// Perf PLAYER & MOVES: DRONE SPAWN buttons (throw now / one in hand), RADAR TIME, RADAR HP, DRONE DROPS. Debug: JAX.drone (reveal = drnRadarReveal, which also feeds 11b radarReveal / JAX.radarReveal).
const DRN = { list: [], ghost: new Map(), uid: 1, hz: 100, netT: 0, reveal: 0, revealTeam: null, dropW: 3, kinds: ['radar', 'helper'], err: '' };
const RADAR = { dur: 20, hp: 6, alt: 11, r: 7, w: .45, scale: 1.7, unfold: .7, hitR: .62, drift: .25 };
try { const o = JSON.parse(localStorage.getItem('santa.drone') || '{}'); if (o.rdur > 0) RADAR.dur = o.rdur; if (o.rhp > 0) RADAR.hp = o.rhp; if (o.dw >= 0) DRN.dropW = o.dw; } catch (e) {}
function drnSave() { try { localStorage.setItem('santa.drone', JSON.stringify({ rdur: RADAR.dur, rhp: RADAR.hp, dw: DRN.dropW, hdur: HELPER.dur, hn: HELPER.n, hhp: HELPER.hp })); } catch (e) {} }
const _dV = new THREE.Vector3(), _dV2 = new THREE.Vector3(), _dV3 = new THREE.Vector3(), _dUp = new THREE.Vector3(0, 1, 0);
// ---- the looks: shared geometry, a hull material per drone (so a hit flashes only that one)
const DRG = { hull: new THREE.SphereGeometry(.3, 18, 12), band: new THREE.TorusGeometry(.305, .022, 6, 28), arm: new THREE.BoxGeometry(.42, .045, .07).translate(.21, 0, 0),
  ring: new THREE.TorusGeometry(.15, .018, 5, 20), blade: new THREE.BoxGeometry(.27, .008, .035), hub: new THREE.CylinderGeometry(.03, .03, .05, 8),
  dish: new THREE.CylinderGeometry(.16, .04, .07, 14, 1, true), mast: new THREE.CylinderGeometry(.015, .015, .14, 6), lamp: new THREE.BoxGeometry(.05, .03, .05) };
const DRM = { metal: new THREE.MeshStandardMaterial({ color: 0x5a6274, roughness: .38, metalness: .55 }), dark: new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: .6, metalness: .4 }),
  blade: new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: .7, metalness: .2, transparent: true, opacity: .75 }), dish: new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: .3, metalness: .8, side: THREE.DoubleSide }),
  red: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .25, .2), toneMapped: false }) };
const DRCOL = { radar: 0x3aff9a, helper: 0xffbe3c };
function drnAccent(kind) { const c = new THREE.Color(DRCOL[kind] || 0xffffff); return new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(.5), emissive: c.clone().multiplyScalar(.55), roughness: .4, metalness: .3 }); }
// the RADAR's body: hull + band; 4 arms (each a pivot that swings from folded-down to level) with a rotor ring + 2 spinning blades; the dish under it; a lamp
function drnRadarMesh() { const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hullM = DRM.metal.clone(), acc = drnAccent('radar'), hull = new THREE.Mesh(DRG.hull, hullM), band = new THREE.Mesh(DRG.band, acc); band.rotation.x = Math.PI / 2; hull.castShadow = true; body.add(hull, band);
  const arms = [], rotors = []; for (let a = 0; a < 4; a++) { const piv = new THREE.Group(); piv.rotation.y = Math.PI / 4 + a * Math.PI / 2; const tilt = new THREE.Group(); piv.add(tilt);
    const arm = new THREE.Mesh(DRG.arm, DRM.dark); arm.position.x = .12; tilt.add(arm); const end = new THREE.Group(); end.position.x = .54; tilt.add(end);
    const ring = new THREE.Mesh(DRG.ring, acc); ring.rotation.x = Math.PI / 2; const hub = new THREE.Mesh(DRG.hub, DRM.dark), rot = new THREE.Group(); rot.position.y = .03;
    for (let b = 0; b < 2; b++) { const bl = new THREE.Mesh(DRG.blade, DRM.blade); bl.rotation.y = b * Math.PI / 2; rot.add(bl); } end.add(ring, hub, rot); body.add(piv); arms.push(tilt); rotors.push(rot); }
  const dishP = new THREE.Group(), mast = new THREE.Mesh(DRG.mast, DRM.dark), dish = new THREE.Mesh(DRG.dish, DRM.dish); mast.position.y = -.07; dish.position.y = -.15; dish.rotation.x = .5; dishP.add(mast, dish); dishP.position.y = -.2; body.add(dishP);
  const lamp = new THREE.Mesh(DRG.lamp, DRM.red); lamp.position.y = .29; body.add(lamp);
  root.userData = { body, hullM, acc, arms, rotors, dishP, lamp }; return root; }
// fold state u: 0 = a closed BALL (arms folded flat down the hull, rotors still, dish in), 1 = flying (arms level, the hull squashed to a disc, dish out)
function drnRadarPose(m, u, dt, spin) { const U = m.userData, e = u * u * (3 - 2 * u);
  for (const t of U.arms) t.rotation.z = -(1 - e) * 1.75; for (const r of U.rotors) r.rotation.y += dt * spin;
  U.body.scale.set(1, 1 - .42 * e, 1); U.dishP.position.y = -.12 - .14 * e; U.dishP.scale.setScalar(.2 + .8 * e); U.dishP.rotation.y += dt * 2.2 * e; }
function drnMesh(kind) { if (kind === 'radar' && typeof drnRadarBattle === 'function') { const m = drnRadarBattle(); if (m) return m; } return kind === 'helper' && typeof drnHelperMesh === 'function' ? drnHelperMesh() : drnRadarMesh(); }
// ---- owners + hostility (shooter refs: BOT.you, a bot, 'enemy'; a ghost's owner = its phone's key)
function drnOwner(D) { return D.bot || BOT.you; }
function drnFoe(sh, D) { if (sh === 'enemy') return true;
  if (D.ghost) { if (!NET.vs) return false; if (sh === BOT.you) return !netMate(D.okey); return botHostile(sh, netHumanRec(D.okey)); }
  const o = drnOwner(D); if (o === sh) return false; return botHostile(sh, o); }
function drnMineTeam(D) { return D.ghost ? !NET.vs || netMate(D.okey) : !D.bot || !botHostile(BOT.you, D.bot); } /* would this drone's radar show on MY map */
function drnAll(fn) { for (const D of DRN.list) if (!D.dead) fn(D); for (const G of DRN.ghost.values()) if (!G.dead) fn(G); }
// ---- THE THROW: her overhand throw (or a bot's hand), the ball leaves at the release frame and flies up
function droneThrow(kind, bot = null) { if (GF.kind !== 'flat' || selecting || (!bot && !model)) return false; const own = bot ? bot.pos : player.pos;
  const go = () => { const yaw = bot ? bot.yaw : (typeof camYaw !== 'undefined' ? camYaw : player.yaw); let from = null;
      if (!bot) { try { const hb = handBone(); if (hb) { model.updateMatrixWorld(true); from = hb.getWorldPosition(new THREE.Vector3()); } } catch (e) {} }
      if (!from) from = new THREE.Vector3(own.x, own.y + 1.6, own.z);
      return drnSpawn(kind, from, new THREE.Vector3(Math.sin(yaw) * 2.2, 12.5, Math.cos(yaw) * 2.2), bot); };
  if (!bot) { const P = player; P.throwYaw = P.yaw; P.throwT = 0; P.nadePend = null; try { sfxWhoosh(); } catch (e) {} setTimeout(() => { try { go(); } catch (e) { DRN.err = 'throw ' + e.message; } }, Math.max(60, (THROW.relT || .2) * 1000)); return true; }
  go(); return true; }
function drnSpawn(kind, at, vel, bot = null, uid = null) { const m = drnMesh(kind); m.position.copy(at); m.scale.setScalar(.75); scene.add(m);
  const D = { uid: uid || DRN.uid++, kind, m, pos: m.position, vel: vel.clone(), t: 0, ph: 'ball', u: 0, hp: kind === 'radar' ? RADAR.hp : (typeof HELPER !== 'undefined' ? HELPER.hp : 4), bot, yaw: 0, bank: 0, pitch: 0,
    c: at.clone(), ang: Math.random() * 6.283, flash: 0, dead: false, spin: 0, seed: Math.random() * 100 };
  D.dur = kind === 'radar' ? RADAR.dur : (typeof HELPER !== 'undefined' ? HELPER.dur : 30); DRN.list.push(D); if (kind === 'helper' && typeof drnHelperInit === 'function') drnHelperInit(D);
  return D; }
// ---- every frame
function droneTick(dt) { if (DRB.length) drnBullets(dt); if (!DRN.list.length && !DRN.ghost.size) return; const now = performance.now();
  for (let i = DRN.list.length - 1; i >= 0; i--) { const D = DRN.list[i]; if (D.dead) { DRN.list.splice(i, 1); continue; }
    try { if (D.bot && (!BOT.list.includes(D.bot))) { drnGone(D, false); continue; } D.t += dt; if (D.kind === 'radar') drnRadarStep(D, dt); else if (typeof drnHelperStep === 'function') drnHelperStep(D, dt); drnLook(D, dt); }
    catch (e) { DRN.err = 'step ' + e.message; drnGone(D, false); } }
  for (const [k, G] of DRN.ghost) { if (now - G.lastT > 1500 || G.dead) { if (!G.dead) scene.remove(G.m); DRN.ghost.delete(k); continue; }
    G.pos.x = damp(G.pos.x, G.tp[0], 12, dt); G.pos.y = damp(G.pos.y, G.tp[1], 12, dt); G.pos.z = damp(G.pos.z, G.tp[2], 12, dt);
    G.yaw = damp(G.yaw + wrapA(G.tyaw - G.yaw), G.tyaw, 10, dt); G.bank = damp(G.bank, G.tbank, 10, dt); G.u = damp(G.u, G.tu, 8, dt); drnLook(G, dt);
    if (G.kind === 'radar' && G.u > .5 && drnMineTeam(G)) drnRadarReveal(1); }
  if (NET.on && NET.myId != null && now - DRN.netT > DRN.hz) { DRN.netT = now; const L = []; for (const D of DRN.list) if (!D.dead) L.push([D.uid, D.kind, r4(D.pos.x), r4(D.pos.y), r4(D.pos.z), r4(D.yaw), r4(D.bank), Math.round(D.u * 100) / 100, D.hp, D.bot ? D.bot.i : -1]);
    if (L.length) netEv('drn', { L }); } }
function drnLook(D, dt) { const m = D.m; m.rotation.set(0, 0, 0); m.rotateY(D.yaw); m.rotateZ(D.bank); m.rotateX(D.pitch || 0);
  if (D.kind === 'radar' && m.userData.battle) { drnBattleRadarPose(D, dt); }
  else if (D.kind === 'radar') { drnRadarPose(m, D.u, dt, 40 * D.u); if (D.ph === 'ball' && !D.ghost) { m.rotateX(D.t * 9); } m.scale.setScalar(.75 + (RADAR.scale - .75) * D.u * (D.leaveK ?? 1)); }
  else if (typeof drnHelperPose === 'function') drnHelperPose(D, dt);
  const U = m.userData; if (U.lamp) U.lamp.visible = Math.sin((clock + (D.seed || 0)) * 7) > .3;
  if (U.hullM) { D.flash = Math.max(0, (D.flash || 0) - dt * 6); U.hullM.emissive.setRGB(D.flash * 1.6, D.flash * 1.6, D.flash * 1.8); } }
// ---- the RADAR's flight: ballistic up -> unfold at the top (a clack + rotor spin-up) -> climb to its altitude and circle -> leave when its time is up
function drnRadarStep(D, dt) { const own = D.bot ? D.bot.pos : player.pos;
  if (D.ph === 'ball') { D.vel.y -= 20 * dt; D.pos.addScaledVector(D.vel, dt); if (D.vel.y <= 1.5 || D.t > .9) { D.ph = 'open'; D.pt = 0; drnSfx(D, 'open'); } return; }
  // the centre it circles drifts after its owner; the altitude is over the owner (never inside a block)
  D.c.x = damp(D.c.x, own.x, RADAR.drift, dt); D.c.z = damp(D.c.z, own.z, RADAR.drift, dt); D.c.y = Math.max(D.c.y, own.y);
  if (D.ph === 'open') { D.pt += dt; D.u = Math.min(1, D.pt / RADAR.unfold); D.vel.multiplyScalar(Math.exp(-4 * dt)); D.pos.addScaledVector(D.vel, dt); D.yaw += dt * 3 * (1 - D.u);
    if (D.u >= 1) { D.ph = 'fly'; D.ang = Math.atan2(D.pos.x - D.c.x, D.pos.z - D.c.z); } drnRadarReveal(1, drnTeamOf(D)); return; }
  const left = D.dur - D.t; if (left <= 0 && D.ph !== 'leave') { D.ph = 'leave'; D.lt = 0; }
  if (D.ph === 'leave') { drnLeaveStep(D, dt, 0x3aff9a); return; }
  D.ang += RADAR.w * dt; let tx, ty, tz, K = 6, C = 3.2, fx = 0, fz = 0;
  if (!D.bot && !D.ghost && RADAR.near) { const r = drnRadarSpot(D, own); tx = r.x; ty = r.y; tz = r.z; K = 10; C = 5; const ov = player.vel || _dV3.set(0, 0, 0); fx = ov.x; fz = ov.z; }   /* (Dec 18) HERS: over + behind her shoulder, in frame */
  else { const R = RADAR.r; ty = D.c.y + RADAR.alt + Math.sin(D.t * 1.3) * .35; tx = D.c.x + Math.sin(D.ang) * R; tz = D.c.z + Math.cos(D.ang) * R; }
  const ax = (tx - D.pos.x) * K - (D.vel.x - fx) * C, ay = (ty - D.pos.y) * 4 - D.vel.y * 3, az = (tz - D.pos.z) * K - (D.vel.z - fz) * C;
  D.vel.x += ax * dt; D.vel.y += ay * dt; D.vel.z += az * dt; D.pos.addScaledVector(D.vel, dt);
  if (wSolid(D.pos)) { D.pos.y += 3 * dt; D.vel.y = Math.max(D.vel.y, 2); D.c.y += 2 * dt; }
  const hs = Math.hypot(D.vel.x, D.vel.z); if (hs > .3) D.yaw = damp(D.yaw + wrapA(Math.atan2(D.vel.x, D.vel.z) - D.yaw), Math.atan2(D.vel.x, D.vel.z), 3, dt);
  D.bank = damp(D.bank, -clamp(hs * RADAR.w * .12, 0, .35), 3, dt);
  drnRadarReveal(1, drnTeamOf(D)); }
/* (Colin, Dec 18: "isn't it supposed to help me and stick around?" -- it climbed RADAR.alt 11 m and was never seen again.) HER radar drone now hovers in the
   camera's frame over and behind her LEFT shoulder (the helper takes the right): RADAR.sx / sy of the screen out from the centre, a little nearer than her,
   held 2.6..5 m over her head, a slow small circle round that spot; if that spot is off screen it takes the unclamped in-frame spot. RADAR.near false = the old high orbit. */
Object.assign(RADAR, { near: true, sx: -.36, sy: .5, lo: 2.6, hi: 5, circ: .7 });
const _rsV = new THREE.Vector3();
function drnRadarSpot(D, own) { const cp = camera.position; camera.updateMatrixWorld(); const dep = Math.max(2.4, cp.distanceTo(_rsV.set(own.x, own.y + 1.2, own.z)) - .6), tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect;
  const v = new THREE.Vector3(RADAR.sx * th * dep + Math.sin(D.ang) * RADAR.circ, RADAR.sy * tv * dep + Math.cos(D.ang * 1.3) * .2, -dep).applyMatrix4(camera.matrixWorld);
  const raw = v.y; v.y = clamp(v.y, own.y + RADAR.lo, own.y + RADAR.hi) + Math.sin(D.t * 1.3) * .15;
  _rsV.copy(v).project(camera); if (!(_rsV.z < 1 && Math.abs(_rsV.x) < .9 && Math.abs(_rsV.y) < .88)) v.y = Math.max(own.y + 1.6, raw);
  return v; }
/* the LEAVE, both kinds (it must be SEEN going): it stops, spins up, rises a little, a glint ring, shrinks to nothing in a puff of its colour -- on screen */
function drnLeaveStep(D, dt, col) { D.lt += dt; const T = 1.3; D.vel.multiplyScalar(Math.exp(-4 * dt)); D.pos.addScaledVector(D.vel, dt); D.pos.y += dt * .9; D.yaw += dt * (4 + D.lt * 16);
  if (D.kind !== 'radar') D.u = 1; D.leaveK = Math.max(0, 1 - Math.max(0, D.lt - .55) / (T - .55));
  if (!D.lsfx && D.lt > .5) { D.lsfx = 1; drnSfx(D, 'open'); }
  if (D.lt > T) { try { puff(D.pos.clone(), _dV.set(0, 1, 0), .5, .3, .6, 0xffffff, col, true, .7, 2.4); } catch (e) {} try { for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; spark(D.pos.clone(), new THREE.Vector3(Math.cos(a) * 3, 1.5, Math.sin(a) * 3), .35, .1, k, (c => [c.r * 3, c.g * 3, c.b * 3])(new THREE.Color(col)), { drag: 3 }); } } catch (e) {}
    if (!D.bot && !D.ghost) try { lootToast(D.kind === 'radar' ? 'RADAR DRONE DONE' : 'DRONE DONE', col); } catch (e) {} drnGone(D, false); } }
// ---- THE REVEAL (JAX.radarReveal(seconds, team)): the minimap shows every enemy while it runs. `team` = whose maps (omitted = mine).
function drnTeamKey() { return NET.on && NET.match && NET.match.teams ? netTeam(NET.myId) : BOT.youTeam; }
function drnTeamOf(D) { return D.bot ? (botHostile(BOT.you, D.bot) ? 'foe' : drnTeamKey()) : drnTeamKey(); }
function drnRadarReveal(sec, team) { if (team != null && team !== 'mine' && team !== drnTeamKey()) return false; const until = performance.now() + Math.max(0, +sec || 0) * 1000;
  if (until > DRN.reveal) DRN.reveal = until; try { radarReveal(Math.max(0, +sec || 0), 'all'); } catch (e) {} /* the co-op worker's MAP ENEMIES hook (11b): heroes hidden in REAL mode show too (the team was checked above) */ return true; }
function drnRadarOn() { return performance.now() < DRN.reveal; }
// 11b mapDraw: the enemies as red diamonds (out to the rim), a slow sweep, a small UAV tag
function drnMapDraw(g, sx, sy, Cx, Cy, Rp, now) { if (!drnRadarOn()) return; const P = player.pos, R2 = MAP.R * 2.2, sw = (now / 2200) % 1 * 6.2832;
  g.save(); g.globalAlpha = .16; g.strokeStyle = '#ff5a5a'; g.lineWidth = 1; g.beginPath(); g.arc(Cx, Cy, Rp * .5, 0, 6.2832); g.stroke();
  for (let k = 0; k < 10; k++) { g.globalAlpha = .22 * (1 - k / 10); g.beginPath(); g.moveTo(Cx, Cy); g.arc(Cx, Cy, Rp - 2, sw - (k + 1) * .07, sw - k * .07); g.closePath(); g.fillStyle = '#ff4a4a'; g.fill(); }
  const mark = (x, z, big) => { let X = sx(x, z) - Cx, Y = sy(x, z) - Cy; const L = Math.hypot(X, Y), M = Rp - 5; let out = 0; if (L > M) { X *= M / L; Y *= M / L; out = 1; }
    const a = Math.atan2(Y, X), lag = ((sw - a) % 6.2832 + 6.2832) % 6.2832, lit = 1 - Math.min(1, lag / 4); const r = (big ? 3.6 : 2.6) * (out ? .8 : 1);
    g.globalAlpha = (out ? .55 : .75) + .25 * lit; g.beginPath(); g.moveTo(X + Cx, Y + Cy - r); g.lineTo(X + Cx + r, Y + Cy); g.lineTo(X + Cx, Y + Cy + r); g.lineTo(X + Cx - r, Y + Cy); g.closePath();
    g.fillStyle = big ? '#ff2a5a' : '#ff3b3b'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.8)'; g.stroke(); };
  for (const G of golems) { if (!G.alive || !G.pos || G.drop > 0) continue; if (Math.abs(G.pos.x - P.x) > R2 || Math.abs(G.pos.z - P.z) > R2) continue; mark(G.pos.x, G.pos.z, !!(G.robot || G.mech)); }
  try { for (const B of BOT.list) if (!B.down && B.pos && botHostile(BOT.you, B)) mark(B.pos.x, B.pos.z, true); } catch (e) {}
  if (NET.on && NET.vs) for (const id of netHumanIds()) { const Q = NET.peers[id]; if (Q && Q.model && Q.model.visible && !netMate(id)) mark(Q.model.position.x, Q.model.position.z, true); }
  g.globalAlpha = .9; g.fillStyle = '#ff6a6a'; g.font = '900 8px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('UAV', Cx, Cy + Math.min(Rp * .62, 30)); g.restore(); }
// ---- HITS
function drnHitR(D) { return D.kind === 'radar' ? RADAR.hitR * (.6 + .4 * D.u) : HELPER.hitR * (D.small || 1); }
function droneShot(p, dir, dmg) { if (!DRN.list.length && !DRN.ghost.size) return false; const sh = BOT.shooter || BOT.you; let hit = null;
  drnAll(D => { if (hit || D.ph === 'leave') return; const r = drnHitR(D); if (Math.abs(p.x - D.pos.x) > r || Math.abs(p.y - D.pos.y) > r || Math.abs(p.z - D.pos.z) > r) return; if (p.distanceTo(D.pos) > r || !drnFoe(sh, D)) return; hit = D; });
  if (!hit) return false; droneHurt(hit, dmg, dir, sh, p.clone()); return true; }
function drnBlast(p, R) { const sh = BOT.shooter || BOT.you; drnAll(D => { const d = D.pos.distanceTo(p); if (d < R + drnHitR(D) && drnFoe(sh, D)) droneHurt(D, d < R * .5 ? 4 : 2.5, D.pos.clone().sub(p), sh, null); }); }
function drnBolt(B) { if (!DRN.list.length && !DRN.ghost.size) return false; let hit = null; drnAll(D => { if (!hit && D.pos.distanceTo(B.p) < drnHitR(D) + .35) hit = D; }); if (!hit) return false; droneHurt(hit, 1.5, B.v.clone().normalize(), 'enemy', B.p.clone()); return true; }
function droneHurt(D, dmg, dir, by, at) { if (D.dead) return; D.flash = 1; const p = at || D.pos.clone();
  for (let q = 0; q < 6; q++) spark(p.clone(), new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(.15, .3), rand(.12, .2), 8 + (q % 4), [1.8, 1.5, .9], { drag: 3 });
  try { sfxSet('imp_metal', .3 * clamp(1 - D.pos.distanceTo(player.pos) / 45, .15, 1), 1.2, 1.4); } catch (e) {}
  const mine = by === BOT.you, kill = !D.ghost && D.hp - dmg <= 0;
  if (mine) try { onHit({ type: 'enemy', ref: D }, dmg, dir || _dV.set(0, 0, 1), 'bullet', p, { mine: true, killed: kill }); } catch (e) {}
  if (D.ghost) { const now = performance.now(); D.acc = (D.acc || 0) + dmg; if (now - (D.hOut || 0) > 90) { D.hOut = now; netEv('drnh', { to: D.okey.split(':')[0], u: D.uid, dmg: Math.round(D.acc * 100) / 100 }); D.acc = 0; } return; }
  D.hp -= dmg; if (D.bot && by && by !== 'enemy' && D.bot.brain) { D.bot.brain.hurtBy = by; D.bot.brain.hurtAt = BOT.t; }
  if (D.hp <= 0) { if (mine && D.bot) { try { lootToast('DRONE DOWN', 0xff6a5a); } catch (e) {} } drnGone(D, true); } }
// ---- THE END: gone quietly (time up), or SHATTERED (shot down): each part breaks off like a hive piece, sparks, a crunch, its bits fall
function drnShatter(m, at) { m.updateMatrixWorld(true); const parts = []; m.traverse(o => { if (o.isMesh && o.visible) parts.push(o); });
  const c = m.getWorldPosition(new THREE.Vector3()), _g = new THREE.Vector3(); let left = 34; /* each part breaks into small pieces of its own colour, flung out from the centre (a hive piece's chunks were far too big at this size) */
  for (const o of parts) { const mat = [].concat(o.material)[0], col = mat && mat.color ? mat.color.getHex() : 0x2a2d36, n = o.geometry.attributes.position.count; o.visible = false;
    for (let q = 0; q < 4 && left > 0; q++, left--) { o.getVertexPosition(Math.floor(Math.random() * n), _g); _g.applyMatrix4(o.matrixWorld); const out = _g.clone().sub(c); out.y = Math.max(out.y, 0) + .3; out.normalize();
      spawnDebris(_g.x, _g.y, _g.z, out.x * rand(3, 7), out.y * rand(2, 6), out.z * rand(3, 7), jitter(col, .08), rand(.04, .11), rand(2, 3.5), 12); } }
  for (let q = 0; q < 16; q++) spark(c.clone(), new THREE.Vector3(rand(-6, 6), rand(-1, 6), rand(-6, 6)), rand(.3, .6), rand(.18, .3), 8 + (q % 4), q % 3 ? [1.8, 1.2, .5] : [2.2, 2, 1.6], { drag: 2, rise: -8 });
  for (let q = 0; q < 10; q++) spawnDebris(c.x + rand(-.3, .3), c.y + rand(-.2, .2), c.z + rand(-.3, .3), rand(-5, 5), rand(1, 6), rand(-5, 5), q % 3 ? 0x2a2d36 : 0x15171d, rand(.05, .14), rand(2, 3.5), 12);
  const v = clamp(1 - c.distanceTo(player.pos) / 50, .15, 1); try { sfxSet('clang', .5 * v, .9, 1.1); sfxSet('imp_glass', .4 * v, 1, 1.2); sfxSet('crash', .35 * v, 1.1, 1.3); } catch (e) {}
  if (c.distanceTo(player.pos) < 14) shk('misc', .08); }
function drnGone(D, shattered) { if (D.dead) return; D.dead = true; if (shattered) drnShatter(D.m, D.pos.clone().add(_dV.set(rand(-1, 1), 1, rand(-1, 1)))); scene.remove(D.m);
  if (!D.ghost && NET.on && NET.myId != null) netEv('drnx', { u: D.uid, x: shattered ? 1 : 0 });
  if (!D.ghost && !D.bot && shattered) { try { lootToast(D.kind === 'radar' ? 'RADAR DRONE DOWN' : 'DRONE DOWN', 0xff6a5a); } catch (e) {} } }
function drnSfx(D, k) { const v = clamp(1 - D.pos.distanceTo(player.pos) / 40, 0, 1); if (v < .05) return; try { if (k === 'open') { sfxSet('clang', .3 * v, 1.6, 1.8); sfxSet('ui', .35 * v, .7, .8); sfxSet('whoosh', .3 * v, 1.3, 1.5); } } catch (e) {} }
// ---- ONLINE (11_net netEvent -> drnNetEv): the owner's states / gone / hits
function drnNetEv(P, m) { const id = String(m.id);
  if (m.e === 'drn') { const now = performance.now(), seen = new Set();
    for (const s of m.L || []) { const key = id + ':' + s[0]; seen.add(key); let G = DRN.ghost.get(key);
      if (!G) { const mm = drnMesh(s[1]); mm.position.set(s[2], s[3], s[4]); scene.add(mm); G = { ghost: true, uid: s[0], kind: s[1], m: mm, pos: mm.position, yaw: s[5], bank: s[6], u: s[7], tp: [0, 0, 0], tyaw: 0, tbank: 0, tu: 0, hp: s[8], seed: Math.random() * 100, flash: 0, ph: 'fly', vel: new THREE.Vector3() };
        DRN.ghost.set(key, G); }
      G.okey = s[9] >= 0 ? id + ':b' + s[9] : id; G.tp[0] = s[2]; G.tp[1] = s[3]; G.tp[2] = s[4]; G.tyaw = s[5]; G.tbank = s[6]; G.tu = s[7]; G.hp = s[8]; G.lastT = now; }
    for (const [k, G] of DRN.ghost) if (k.startsWith(id + ':') && !seen.has(k) && now - G.lastT > 400) { scene.remove(G.m); DRN.ghost.delete(k); } return true; }
  if (m.e === 'drnx') { const key = id + ':' + m.u, G = DRN.ghost.get(key); if (G) { G.dead = true; if (m.x) drnShatter(G.m, G.pos.clone().add(_dV.set(0, 1, 0))); scene.remove(G.m); DRN.ghost.delete(key); } return true; }
  if (m.e === 'drnh') { const D = DRN.list.find(d => d.uid === m.u && !d.dead); if (D) droneHurt(D, +m.dmg || 1, _dV.set(0, 0, 1), 'remote', null); return true; }
  return false; }
// ---- ENEMIES: a mech in reach winds its plasma bolt at a drone (04 mechThink); the bolt hits drones on the way (04 updateMechShots -> drnBolt)
function drnLure(G) { if (!DRN.list.length && !DRN.ghost.size) return null; let best = null, bd = 24; const e = _dV2.set(G.pos.x, G.pos.y + 1.2, G.pos.z);
  drnAll(D => { if (D.ph === 'ball' || D.ph === 'leave') return; const d = D.pos.distanceTo(e); if (d < bd && losClear(e.clone(), D.pos.clone())) { bd = d; best = D; } });
  return best; }
function drnMechAim(G, f) { const D = G.drnT && !G.drnT.dead ? G.drnT : null; G.drnT = null; if (D) return D.pos.clone().add(_dV3.set(D.vel ? D.vel.x * .3 : 0, 0, D.vel ? D.vel.z * .3 : 0)); return player.pos.clone().add(new THREE.Vector3(0, .9, 0)); }
function drnMechWant(G) { const D = drnLure(G); if (!D) return false; const dp = Math.hypot(player.pos.x - G.pos.x, player.pos.z - G.pos.z), dd = D.pos.distanceTo(G.pos);
  if (dd < dp || Math.random() < .35) { G.drnT = D; return true; } return false; }
// ---- (1138, his: "I was trying to shoot a drone and I don't think I could target it") A DRONE IS AN AIM TARGET: every drone hostile to HER (an enemy hero's /
// a hostile bot's, another phone's in versus -- never a team-mate's, never in co-op: drnFoe) is in the shared aim registry as a tier-1 target, so the touch
// assist, the ADS snap, the AIR assist (+ its aim UP at what flies above her) and the reticle all pick it like an enemy. Its point = the drone, its radius =
// its hit radius; gone when it dies. Melee too (09 melSweep -> drnMelee). Perf PLAYER & MOVES: DRONES AIMABLE ON / OFF (santa.drnaim)
DRN.aim = (() => { try { return localStorage.getItem('santa.drnaim') !== '0'; } catch (e) { return true; } })();
function drnAimable(D) { return DRN.aim && !D.dead && D.ph !== 'ball' && D.ph !== 'leave' && drnFoe(BOT.you, D); }
setTimeout(() => { try { aimRegister(1, 'drones', add => { if (!DRN.list.length && !DRN.ghost.size) return; drnAll(D => { if (drnAimable(D)) add(() => D.pos.clone(), drnHitR(D), D); }); }); } catch (e) { DRN.err = 'aimreg ' + e.message; }
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'DRONES AIMABLE: ' + (DRN.aim ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRN.aim = !DRN.aim; try { localStorage.setItem('santa.drnaim', DRN.aim ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
// her melee strike's segment a -> b (09 melSweep): a hostile drone within reach takes a heavy hit (2 = half a helper)
function drnMelee(a, b, m, push) { if (!DRN.list.length && !DRN.ghost.size) return null; let at = null;
  drnAll(D => { if (at || !drnAimable(D)) return; if (segDist(D.pos, a, b) > drnHitR(D) + .3) return; const lt = m.hitT.get(D); if (lt !== undefined && m.t - lt < MEL.rehit) return; m.hitT.set(D, m.t);
    droneHurt(D, m.fin ? 3 : 2, push.clone(), BOT.you, D.pos.clone()); at = D.pos.clone(); }); return at; }
// ---- BOTS: a drone drop = thrown at once; a hostile drone = a (low-priority) target
function drnBotTake(B, D) { if (!PWD[D.sub] || !PWD[D.sub].drone) return false; if (DRN.list.some(d => d.bot === B && d.kind === D.sub && !d.dead)) return false; return droneThrow(D.sub, B); }
function drnBotWants(B, D) { return D.type === 'power' && PWD[D.sub] && PWD[D.sub].drone && !DRN.list.some(d => d.bot === B && !d.dead); }
function drnBotCands(B, out) { drnAll(D => { if (D.ph === 'ball' || D.ph === 'leave' || !drnFoe(B, D)) return; if (D.pos.distanceTo(B.pos) > BOTB.see) return; out.push({ ref: D, p: D.pos, v: D.vel || _bZero, hp: 1, h: 0, golem: true }); }); }
// ---- loot: a drop of a drone power-up (05g lootRoll 'drone'), which kind
function droneRollKind() { return pickOf(Math.random, DRN.kinds); }
// ---- THE HELPER DRONE (build 1037): the ball flattens into a small DISC (a dome on top, the rim ring, two little guns under it) and follows its owner on a
// LEASH (HELPER.near..far m, up and around): its own flight -- an orbit that changes speed + direction, a breathing radius + height, leading where the owner
// runs, STRAFING across the line to its target while it fights, banking into its turns, pitching with its pushes, a little bob; walls lift it over, too far
// = it hurries, way too far = it blinks back. It shoots what IT can see (line of sight, HELPER.range m): robots + every enemy, hostile bots, enemy heroes in
// versus (slower + looser vs heroes: HELPER.cdHero), hostile drones -- its two guns alternate, modest damage (HELPER.dmg). HELPER.hp (not one tap). One
// throw = HELPER.n discs (perf 1-3; more = each weaker). HELPER.dur s, then it powers down. Bullets: its own list through the real bulletHit (09), the
// owner as the shooter (BOT.shooter for a bot's), so hits / kills / co-op enemy damage go where the owner's would; the far phones see tracers (netShot).
const HELPER = { dur: 30, hp: 4, n: 1, hitR: .42, dmg: .35, cd: .2, cdHero: .55, err: .025, errHero: .07, range: 22, vmax: 13, amax: 34, near: 4, far: 8, scale: 1.15, open: .5 };
/* (Dec 9, his: "you see it maybe 5% of the time because it's elsewhere") DRONE LEASH: CLOSE (default) = HER drone keeps IN FRAME: a home spot over her shoulder
   on the camera side (HCL.side m out, HCL.up up, HCL.back toward the camera; more discs spread round it), a little lag + bob; vs a target it DARTS out
   (< HCL.dart s, < HCL.dartR m from her) to strafe, then comes home (HCL.gap s between darts); out of the camera's view > HCL.off s = it is pulled back into
   view, hard. ROAM = the old orbit (HELPER.near..far, leading her run). A bot's drones keep ROAM. */
const HCL = { sx: .5, sy: .38, on: (() => { try { return localStorage.getItem('santa.dleash') !== 'ROAM'; } catch (e) { return true; } })(), side: 1.5, up: 1.9, back: .9, dart: .85, dartR: 7, gap: 2.4, off: .5, K: 16, C: 7, inView: 0, frames: 0 };
const _hcR = new THREE.Vector3(), _hcB = new THREE.Vector3(), _hcV = new THREE.Vector3();
function drnClose(D, dt, own, ov) {   /* -> [wx, wy, wz, K, C] */
  const cp = camera.position; _hcB.set(cp.x - own.x, 0, cp.z - own.z); if (_hcB.lengthSq() < 1e-4) _hcB.set(0, 0, -1); _hcB.normalize(); _hcR.set(-_hcB.z, 0, _hcB.x);   /* toward the camera; its right */
  const k = D.sib || 0, sd = (k % 2 ? -1 : 1) * (k > 1 ? .6 : 1), bob = Math.sin(D.t * 2.2 + D.seed) * .18;
  /* the home spot is placed IN THE CAMERA'S FRAME: HCL.sx / HCL.sy of the screen's half-width / height out from the centre, a little nearer than her -- in frame
     in portrait (narrow) and landscape alike (a fixed 1.5 m sideways was off a phone's portrait screen) */
  camera.updateMatrixWorld(); const dep = Math.max(2.2, cp.distanceTo(_hcV.set(own.x, own.y + 1.2, own.z)) - HCL.back), tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect;
  _hcV.set(HCL.sx * sd * th * dep, (HCL.sy + (k > 1 ? .15 : 0)) * tv * dep, -dep).applyMatrix4(camera.matrixWorld);
  let wx = _hcV.x + ov.x * .08, wz = _hcV.z + ov.z * .08, wy = Math.max(own.y + 1.3, _hcV.y) + bob;
  D.dartCd = (D.dartCd ?? rand(.6, 1.4)) - dt; if (D.dartT > 0) D.dartT -= dt;
  if (D.tgt && D.dartCd <= 0 && !(D.dartT > 0)) { D.dartT = HCL.dart; D.dartCd = HCL.gap + rand(0, 1); D.dartS = Math.random() < .5 ? -1 : 1; D.darts = (D.darts || 0) + 1; }
  if (D.tgt && D.dartT > 0) { const tp = D.tgt.p, dx = tp.x - own.x, dz = tp.z - own.z, L = Math.hypot(dx, dz) || 1, r = Math.min(HCL.dartR, Math.max(2, L - 2.5)), u = 1 - D.dartT / HCL.dart;
    wx = own.x + dx / L * r * Math.sin(u * Math.PI) - dz / L * D.dartS * 2.2 * u + wx * 0; wz = own.z + dz / L * r * Math.sin(u * Math.PI) + dx / L * D.dartS * 2.2 * u; wy = own.y + 2.4 + bob;
    wx += (own.x + _hcR.x * HCL.side * sd - own.x) * (1 - Math.sin(u * Math.PI)); wz += (own.z + _hcR.z * HCL.side * sd - own.z) * (1 - Math.sin(u * Math.PI)); }   /* out along the line to it, a strafe across, and back */
  // in view? (her drone only; the camera's frustum, a margin in from the edges)
  _hcV.copy(D.pos).project(camera); const vis = _hcV.z < 1 && _hcV.z > -1 && Math.abs(_hcV.x) < .92 && Math.abs(_hcV.y) < .92; HCL.frames++; if (vis) HCL.inView++;
  D.offT = vis ? 0 : (D.offT || 0) + dt; let K = HCL.K, C = HCL.C;
  if (D.offT > HCL.off) { D.dartT = 0; wx = own.x + _hcR.x * HCL.side * .7 * sd + _hcB.x * HCL.back; wz = own.z + _hcR.z * HCL.side * .7 * sd + _hcB.z * HCL.back; wy = own.y + HCL.up; K = 22; C = 7.5; D.pulled = (D.pulled || 0) + dt; }   /* back into view, hard */
  return [wx, wy, wz, K, C]; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'DRONE LEASH: ' + (HCL.on ? 'CLOSE (in frame, darts out to strafe)' : 'ROAM (the old orbit round her)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HCL.on = !HCL.on; try { localStorage.setItem('santa.dleash', HCL.on ? 'CLOSE' : 'ROAM'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
try { const o = JSON.parse(localStorage.getItem('santa.drone') || '{}'); if (o.hdur > 0) HELPER.dur = o.hdur; if (o.hn >= 1) HELPER.n = o.hn; if (o.hhp > 0) HELPER.hp = o.hhp; } catch (e) {}
const DRB = [];
function drnHelperMesh() { const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hullM = DRM.metal.clone(), acc = drnAccent('helper'), disc = new THREE.Mesh(DRG.hdisc, hullM), rim = new THREE.Mesh(DRG.hrim, acc), dome = new THREE.Mesh(DRG.hdome, DRM.dark), belly = new THREE.Mesh(DRG.hbelly, DRM.dark);
  rim.rotation.x = Math.PI / 2; dome.position.y = .03; belly.position.y = -.035; disc.castShadow = true; body.add(disc, rim, dome, belly);
  const guns = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * .17, -.06, .02); const mount = new THREE.Mesh(DRG.hmount, DRM.dark), bar = new THREE.Mesh(DRG.hbar, DRM.metal); bar.position.z = .1; g.add(mount, bar); body.add(g); guns.push(g); }
  const lamp = new THREE.Mesh(DRG.lamp, DRM.red); lamp.position.set(0, .1, .06); lamp.scale.setScalar(.6); body.add(lamp);
  root.userData = { body, hullM, acc, guns, disc, rim, dome, lamp }; return root; }
// BATTLE DRONE (his, Dec 12: "the other drone model I added isn't being used for the shooting drone"): models/powerups/battle_drone_01.glb (the KTX2 copy
// through the loader's switch, 07_player) as the HELPER's body. Its 22 parts share one material -> merged into ONE mesh (1 draw, ~1.1k tris), centred, the
// glow patch the robots / flyers get (01 glowPatch: its cyan + magenta paint lit, subtle). Front = +Z (the cyan eye); the two side pods hold two barrels
// each -- the four MUZZLES are their tips (each barrel part's front face centre), the shots leave from there (alternating L / R, top / bottom). ~0.7 m wide
// in flight. A slow hover bob + a lean into its motion (on top of the bank / pitch of its push). Pre-warmed far below at load. Perf: DRONE MODEL BATTLE
// DRONE (default) / PROCEDURAL (the disc). Debug: JAX.drone.DMOD.
const DMOD = { mode: (() => { try { return localStorage.getItem('santa.dronemodel') === 'PROC' ? 'PROC' : 'BATTLE'; } catch (e) { return 'BATTLE'; } })(), url: 'models/powerups/battle_drone_01.glb', geo: null, mat: null, muz: null, k: .61, loading: false, err: '', tris: 0, draws: 0 };
function dmodLoad() { if (DMOD.geo || DMOD.loading || typeof gltfLoader === 'undefined') return; DMOD.loading = true;
  gltfLoader.load(DMOD.url, g => { try { const root = g.scene; root.updateMatrixWorld(true); const geos = [], barrels = []; let mat = null;
      root.traverse(o => { if (!o.isMesh) return; mat = mat || o.material; let q = o.geometry.clone(); q.applyMatrix4(o.matrixWorld); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); if (q.index) q = q.toNonIndexed(); geos.push(q);
        q.computeBoundingBox(); const b = q.boundingBox, w = b.max.x - b.min.x, cx = (b.min.x + b.max.x) / 2; if (Math.abs(cx) > .37 && w < .1 && b.max.z > .14) barrels.push(new THREE.Vector3(cx, (b.min.y + b.max.y) / 2, b.max.z)); });
      const G = mergeGeometries(geos); G.computeBoundingBox(); const c = G.boundingBox.getCenter(new THREE.Vector3()); G.translate(-c.x, -c.y, -c.z); G.scale(DMOD.k, DMOD.k, DMOD.k);
      for (const v of barrels) v.sub(c).multiplyScalar(DMOD.k);
      const m = mat.clone(); m.side = THREE.FrontSide; if (typeof glowPatch === 'function') glowPatch(m, { self: 1, kC: 1.6, vC: .45, kM: 1.2, vM: .5 }); m.emissive = new THREE.Color(0);
      DMOD.geo = G; DMOD.mat = m; DMOD.muz = { L: barrels.filter(v => v.x < 0).sort((a, b) => b.y - a.y), R: barrels.filter(v => v.x > 0).sort((a, b) => b.y - a.y) }; DMOD.tris = G.attributes.position.count / 3; DMOD.draws = 1;
      const w = new THREE.Mesh(G, m); w.position.set(0, -60, 0); scene.add(w); DMOD.warm = w; /* warmAll compiles it with the level: the first drop does not hitch */ } catch (e) { DMOD.err = String(e); console.warn('battle drone', e); } },
    undefined, e => { DMOD.err = String(e); DMOD.loading = false; }); }
setTimeout(dmodLoad, 0);
function dmodMesh() { const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const hullM = DMOD.mat.clone(); hullM.emissive = new THREE.Color(0);
  const mesh = new THREE.Mesh(DMOD.geo, hullM); mesh.castShadow = true; body.add(mesh); const guns = [];
  for (const sd of ['L', 'R']) { const g = new THREE.Group(), T = DMOD.muz[sd]; body.add(g); g.userData.tips = T.length ? T.map(v => v.clone()) : [new THREE.Vector3(sd === 'L' ? -.25 : .25, 0, .1)]; g.userData.k = 0; guns.push(g); }
  root.userData = { body, hullM, guns, mesh, battle: true }; return root; }
/* (Dec 18) the RADAR drone is his battle_drone_01 too, told apart by a GREEN scan ring turning under it + a green beacon (the helper has none) */
function drnRadarBattle() { if (DMOD.mode !== 'BATTLE' || !DMOD.geo) return null; try { const m = dmodMesh(), U = m.userData, acc = drnAccent('radar');
    const scan = new THREE.Mesh(new THREE.TorusGeometry(.36, .022, 6, 32), acc); scan.rotation.x = Math.PI / 2; scan.position.y = -.2; U.body.add(scan);
    const tick = new THREE.Mesh(new THREE.BoxGeometry(.05, .03, .2), acc); tick.position.set(0, 0, .36); const sw = new THREE.Group(); sw.position.y = -.2; sw.add(tick); U.body.add(sw);
    const lamp = new THREE.Mesh(DRG.lamp, acc); lamp.position.y = .2; U.body.add(lamp); Object.assign(U, { scan, sw, lamp, radar: true }); for (const g of U.guns) g.visible = false; return m; } catch (e) { DMOD.err = String(e); return null; } }
function drnBattleRadarPose(D, dt) { const m = D.m, U = m.userData, u = D.u, e = u * u * (3 - 2 * u);
  U.body.position.y = Math.sin((clock + D.seed) * 1.6) * .07 * e; const sy = Math.sin(D.yaw || 0), cy = Math.cos(D.yaw || 0), vx = D.vel ? D.vel.x : 0, vz = D.vel ? D.vel.z : 0, fw = vx * sy + vz * cy, sdv = vx * cy - vz * sy;
  U.body.rotation.x = damp(U.body.rotation.x, clamp(fw * .045, -.4, .4), 5, dt); U.body.rotation.z = damp(U.body.rotation.z, clamp(-sdv * .045, -.4, .4), 5, dt);
  U.sw.rotation.y += dt * 3.2 * e; U.scan.scale.setScalar(.3 + .7 * e);
  if (D.ph === 'ball' && !D.ghost) m.rotateY(D.t * 14);
  m.scale.setScalar(HELPER.scale * (.55 + .45 * e) * (D.leaveK ?? 1)); }
drnHelperMesh = (hm => function () { if (DMOD.mode === 'BATTLE' && DMOD.geo) try { return dmodMesh(); } catch (e) { DMOD.err = String(e); } return hm.apply(this, arguments); })(drnHelperMesh);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'DRONE MODEL: ' + (DMOD.mode === 'BATTLE' ? 'BATTLE DRONE (his model, ' + (DMOD.geo ? Math.round(DMOD.tris) + ' tris, ' + DMOD.draws + ' draw' : DMOD.err ? 'failed: ' + DMOD.err.slice(0, 40) : 'loading') + ')' : 'PROCEDURAL (the disc)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DMOD.mode = DMOD.mode === 'BATTLE' ? 'PROC' : 'BATTLE'; try { localStorage.setItem('santa.dronemodel', DMOD.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); setInterval(l, 2000); }, 0);
Object.assign(DRG, { hdisc: new THREE.CylinderGeometry(.3, .26, .07, 24), hrim: new THREE.TorusGeometry(.3, .02, 6, 30), hdome: new THREE.SphereGeometry(.13, 14, 8, 0, 6.2832, 0, Math.PI / 2),
  hbelly: new THREE.CylinderGeometry(.12, .16, .04, 16), hmount: new THREE.BoxGeometry(.06, .06, .08), hbar: new THREE.CylinderGeometry(.016, .016, .2, 6).rotateX(Math.PI / 2) });
// u: 0 = a ball (the disc + rim folded into a sphere-ish lump, guns in), 1 = the flying disc
function drnHelperPose(D, dt) { const m = D.m, U = m.userData, u = D.u, e = u * u * (3 - 2 * u);
  if (U.battle) { /* BATTLE DRONE: no fold; a slow hover bob + a lean into its velocity (forward = nose down, sideways = roll) */
    U.body.position.y = Math.sin((clock + D.seed) * 1.6) * .07 * e; const sy = Math.sin(D.yaw || 0), cy = Math.cos(D.yaw || 0), vx = D.vel ? D.vel.x : 0, vz = D.vel ? D.vel.z : 0, fw = vx * sy + vz * cy, sdv = vx * cy - vz * sy;
    U.body.rotation.x = damp(U.body.rotation.x, clamp(fw * .045, -.4, .4), 5, dt); U.body.rotation.z = damp(U.body.rotation.z, clamp(-sdv * .045, -.4, .4), 5, dt);
    if (D.ph === 'ball' && !D.ghost) m.rotateY(D.t * 14);
    m.scale.setScalar(HELPER.scale * (.55 + .45 * e) * (D.leaveK ?? 1) * (D.small || 1)); return; }
  U.disc.scale.set(.62 + .38 * e, 1 + 3.2 * (1 - e), .62 + .38 * e); U.rim.scale.setScalar(.35 + .65 * e); U.dome.scale.setScalar(1.4 - .4 * e);
  for (const g of U.guns) { g.scale.setScalar(Math.max(.01, e)); g.rotation.x = damp(g.rotation.x, D.gunP || 0, 10, dt); }
  U.body.position.y = Math.sin((clock + D.seed) * 3.1) * .06 * e;
  if (D.ph === 'ball' && !D.ghost) m.rotateX(D.t * 10);
  m.scale.setScalar(HELPER.scale * (.7 + .3 * e) * (D.leaveK ?? 1) * (D.small || 1)); }
function drnHelperInit(D) { D.angW = (Math.random() < .5 ? -1 : 1) * rand(.7, 1.3); D.swT = rand(2.5, 5); D.rr = rand(HELPER.near, HELPER.far); D.hh = rand(2.2, 4); D.fireCd = rand(.3, .6); D.gun = 0; D.tgt = null; D.scanT = 0; D.st = rand(-1, 1);
  if (D.sib == null) { D.small = HELPER.n > 1 ? .82 : 1; D.hp = HELPER.hp * (HELPER.n > 1 ? .6 : 1); D.dmgK = HELPER.n > 1 ? .55 : 1; } }
const _hT = new THREE.Vector3(), _hA = new THREE.Vector3(), _hE = new THREE.Vector3();
// what it can shoot: [pos, vel, aimY, kind] -- 'hero' slows + loosens its fire
function drnHelperScan(D) { const own = drnOwner(D), R = HELPER.range; let best = null, bs = 1e9; _hE.copy(D.pos);
  const consider = (p, v, ay, kind, ref) => { const d = Math.hypot(p.x - D.pos.x, p.y + ay - D.pos.y, p.z - D.pos.z); if (d > R) return; const s = d + (kind === 'hero' ? 2 : 0) + (D.tgt && D.tgt.ref === ref ? -4 : 0); if (s >= bs) return;
    if (!losClear(_hE.clone(), _hT.set(p.x, p.y + ay, p.z))) return; bs = s; best = { p, v, ay, kind, ref }; };
  if (ENEMY.on && !NET.freeze) for (const G of golems) { if (!G.alive || G.drop > 0 || !G.pos) continue; consider(G.pos, G.vel || _bZero, G.cy || (G.h || 1.4) * .55, 'enemy', G); }
  for (const B of BOT.list) if (B !== D.bot && !B.down && B.root.visible && botHostile(own, B)) consider(B.pos, B.vel, 1, 'hero', B);
  if (own !== BOT.you && !selecting && !player.down && botHostile(own, BOT.you)) consider(player.pos, player.vel, 1, 'hero', BOT.you);
  if (NET.on && NET.vs) for (const id of netHumanIds()) { const Q = NET.peers[id]; if (!Q.model || !Q.model.visible || Q.down) continue; if (own === BOT.you ? netMate(id) : !botHostile(own, netHumanRec(id))) continue; consider(Q.model.position, _bZero, 1, 'hero', Q); }
  drnAll(X => { if (X !== D && X.ph !== 'ball' && X.ph !== 'leave' && drnFoe(own, X)) consider(X.pos, X.vel || _bZero, 0, 'drone', X); });
  return best; }
function drnHelperStep(D, dt) { const own = D.bot ? D.bot.pos : player.pos, ov = D.bot ? D.bot.vel : player.vel;
  if (D.ph === 'ball') { D.vel.y -= 20 * dt; D.pos.addScaledVector(D.vel, dt); if (D.vel.y <= 2 || D.t > .8) { D.ph = 'open'; D.pt = 0; drnSfx(D, 'open'); drnHelperSplit(D); } return; }
  if (D.ph === 'open') { D.pt += dt; D.u = Math.min(1, D.pt / HELPER.open); D.vel.multiplyScalar(Math.exp(-5 * dt)); D.pos.addScaledVector(D.vel, dt); D.yaw += dt * 9 * (1 - D.u); if (D.u >= 1) D.ph = 'fly'; return; }
  if (D.t > D.dur && D.ph !== 'leave') { D.ph = 'leave'; D.lt = 0; drnSfx(D, 'open'); }
  if (D.ph === 'leave') { drnLeaveStep(D, dt, 0xffbe3c); return; }
  // the target, re-picked 4 times a second
  D.scanT -= dt; if (D.scanT <= 0) { D.scanT = .25 + Math.random() * .08; D.tgt = drnHelperScan(D); }
  const T = D.tgt; if (T && T.ref && (T.ref.alive === false || T.ref.down || T.ref.dead)) D.tgt = null;
  // where it wants to be: an orbit round the owner (speed + direction changing, radius + height breathing), leading the owner's run; vs a target it swings
  // to the target's side of the owner and STRAFES across the line to it
  D.swT -= dt; if (D.swT <= 0) { D.swT = rand(2.5, 6); D.angW = (Math.random() < .35 ? -Math.sign(D.angW) : Math.sign(D.angW)) * rand(.6, 1.5); }
  D.rr = damp(D.rr, HELPER.near + (HELPER.far - HELPER.near) * (.5 + .5 * Math.sin(D.t * .37 + D.seed)), 1.5, dt); D.hh = 2.4 + 1.6 * (.5 + .5 * Math.sin(D.t * .29 + D.seed * 2));
  D.ang += D.angW * dt; let wx = own.x + Math.sin(D.ang) * D.rr + ov.x * .45, wz = own.z + Math.cos(D.ang) * D.rr + ov.z * .45, wy = own.y + D.hh;
  if (D.tgt) { const tp = D.tgt.p, a = Math.atan2(tp.x - own.x, tp.z - own.z) + D.st * .9 + Math.sin(D.t * 1.7 + D.seed) * .45, r = Math.min(D.rr, 6);
    wx = own.x + Math.sin(a) * r + ov.x * .3; wz = own.z + Math.cos(a) * r + ov.z * .3; wy = own.y + 2.2 + 1.2 * (.5 + .5 * Math.sin(D.t * 2.3)); if (Math.random() < dt * .4) D.st = rand(-1, 1); }
  let cK = 0, cC = 0; if (HCL.on && !D.bot) { const r = drnClose(D, dt, own, ov); wx = r[0]; wy = r[1]; wz = r[2]; cK = r[3]; cC = r[4]; }
  { const g = groundUnder(wx, wz, wy + 1); if (wy < g + 1.4) wy = g + 1.4; }
  const dOwn = Math.hypot(D.pos.x - own.x, D.pos.z - own.z); if (dOwn > (cK ? 14 : 22) || Math.abs(D.pos.y - own.y) > 18) { D.pos.set(own.x - Math.sin(D.ang) * 2, own.y + 3, own.z - Math.cos(D.ang) * 2); D.vel.set(0, 0, 0); }
  const K = cK || (dOwn > HELPER.far * 1.6 ? 16 : 9), C = cC || (dOwn > HELPER.far * 1.6 ? 4.5 : 4.2);
  const ffx = cK ? ov.x : 0, ffy = cK ? ov.y : 0, ffz = cK ? ov.z : 0, amx = cK ? 70 : HELPER.amax;   /* (CLOSE: damped against HER motion -- it keeps pace with her run instead of trailing it) */
  let ax = (wx - D.pos.x) * K - (D.vel.x - ffx) * C, ay = (wy - D.pos.y) * K * .8 - (D.vel.y - ffy) * C, az = (wz - D.pos.z) * K - (D.vel.z - ffz) * C; const al = Math.hypot(ax, ay, az); if (al > amx) { const k = amx / al; ax *= k; ay *= k; az *= k; }
  D.vel.x += ax * dt; D.vel.y += ay * dt; D.vel.z += az * dt; const vl = D.vel.length(); const vmx = HCL.on && !D.bot ? Math.max(HELPER.vmax, 20) : HELPER.vmax; if (vl > vmx) D.vel.multiplyScalar(vmx / vl);
  // walls: a probe ahead lifts it over / slides it along
  _hA.copy(D.pos).addScaledVector(D.vel, .25); if (wSolid(_hA)) { D.vel.y = Math.max(D.vel.y, 5); D.vel.x *= .5; D.vel.z *= .5; }
  D.pos.addScaledVector(D.vel, dt); if (wSolid(D.pos)) D.pos.y += 4 * dt;
  // the look: face the target (else its travel), bank into the sideways push, pitch with the forward push
  const fy = D.tgt ? Math.atan2(D.tgt.p.x - D.pos.x, D.tgt.p.z - D.pos.z) : Math.hypot(D.vel.x, D.vel.z) > .8 ? Math.atan2(D.vel.x, D.vel.z) : D.yaw;
  D.yaw = damp(D.yaw, D.yaw + wrapA(fy - D.yaw), 7, dt); const sy = Math.sin(D.yaw), cy = Math.cos(D.yaw), side = ax * cy - az * sy, fwd = ax * sy + az * cy;
  D.bank = damp(D.bank, clamp(-side * .02, -.6, .6), 6, dt); D.pitch = damp(D.pitch || 0, clamp(fwd * .012, -.35, .35), 6, dt);
  drnHelperFire(D, dt); }
// one ball, HELPER.n discs: the others pop out of it at the transform, each on its own orbit phase
function drnHelperSplit(D) { if (D.sib != null) return; for (let k = 1; k < HELPER.n; k++) { const S = drnSpawn('helper', D.pos.clone(), new THREE.Vector3(rand(-3, 3), rand(1, 3), rand(-3, 3)), D.bot); S.sib = k; S.small = D.small; S.hp = D.hp; S.dmgK = D.dmgK; S.ph = 'open'; S.pt = 0; S.ang = D.ang + k * 6.283 / HELPER.n; S.angW = D.angW; S.t = D.t; S.dur = D.dur; } D.sib = 0; }
function drnHelperFire(D, dt) { D.fireCd -= dt; const T = D.tgt; D.gunP = 0; if (!T) return; const aim = _hT.set(T.p.x + T.v.x * .12, T.p.y + T.ay + T.v.y * .05, T.p.z + T.v.z * .12);
  const dir = aim.clone().sub(D.pos), dist = dir.length(); dir.normalize(); D.gunP = clamp(-Math.asin(clamp(dir.y, -1, 1)) + (D.pitch || 0), -1.2, .6);
  if (D.fireCd > 0 || D.u < 1) return; const hero = T.kind === 'hero'; D.fireCd = (hero ? HELPER.cdHero : HELPER.cd) * rand(.85, 1.2);
  const g = D.m.userData.guns[D.gun = 1 - D.gun]; D.m.updateMatrixWorld(true); const from = g.userData.tips ? g.localToWorld(g.userData.tips[g.userData.k = (g.userData.k + 1) % g.userData.tips.length].clone()) : g.localToWorld(new THREE.Vector3(0, 0, .22)); /* (BATTLE DRONE) its barrel tips */ const d2 = aim.clone().sub(from).normalize(), er = hero ? HELPER.errHero : HELPER.err;
  d2.x += rand(-er, er); d2.y += rand(-er, er) * .7; d2.z += rand(-er, er); d2.normalize();
  const m = new THREE.Mesh(bulGeo, bulMat); m.position.copy(from); m.lookAt(from.clone().add(d2)); m.scale.setScalar(.7); scene.add(m);
  DRB.push({ m, o: from.clone(), v: d2.clone().multiplyScalar(80), age: 0, dmg: HELPER.dmg * (D.dmgK || 1), by: D.bot || BOT.you, life: dist / 80 + .25 });
  puff(from, d2.clone().multiplyScalar(2), .06, .15, .04, 0xfff0c0, 0xffb040, true);
  try { netShot(from, d2, GUNS.uzi || GUNS.pistol); } catch (e) {} if (D.bot) try { botNoise(from, D.bot); } catch (e) {}
  const v = clamp(1 - from.distanceTo(player.pos) / 40, 0, 1); if (v > .05) try { sfxSet((GUNS.uzi && GUNS.uzi.snd) || 'pistol', .22 * v, 1.35, 1.55); } catch (e) {} }
// its bullets: her body if the owner is hostile to her, then everything her bullets can hit (09 bulletHit), the owner as the shooter
function drnBullets(dt) { const P = player;
  for (let i = DRB.length - 1; i >= 0; i--) { const U = DRB[i]; U.age += dt; const n = Math.ceil(U.v.length() * dt / .2), st = _dV3.copy(U.v).multiplyScalar(dt / n), dir = _dV2.copy(U.v).normalize(); let hit = false;
    BOT.shooter = U.by === BOT.you ? null : U.by;
    try { for (let s = 0; s < n && !hit; s++) { const p = U.m.position.add(st);
      if (U.by !== BOT.you && !selecting && !P.down && botHostile(U.by, BOT.you) && covIn(p) /* (07e) his hit volume, cover-aware */) { botHurtPlayer(U.by, U.dmg * 2.5, dir, 'bullet'); hit = 'robot'; }
      else hit = bulletHit(p, dir, U.dmg); } } finally { BOT.shooter = null; }
    if (hit) { U.m.position.sub(st); try { impactFx(U.m.position, dir, hit); } catch (e) {} }
    if (hit || U.age > U.life) { scene.remove(U.m); DRB.splice(i, 1); } } }
// ---- perf (PLAYER & MOVES) + debug
setTimeout(() => { if (typeof perfRow !== 'function') return;
  const btn = (lab, f) => { const b = document.createElement('button'); b.textContent = lab; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(b); sfxSet('ui', .4, 1.1, 1.2); }); perfRow('PLAYER & MOVES', b); return b; };
  btn('DRONE SPAWN: RADAR (throw now)', () => droneThrow('radar'));
  btn('DRONE IN HAND: RADAR (rail)', () => { invAdd('radar', null); });
  btn('DRONE SPAWN: HELPER (throw now)', () => droneThrow('helper'));
  btn('DRONE IN HAND: HELPER (rail)', () => { invAdd('helper', null); });
  const sl = (lab, get, set, lo, hi, st, u) => { const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px'; inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = st; inp.value = get(); inp.style.flex = '1';
    const l = () => t.textContent = lab + ' ' + get() + u; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
    inp.addEventListener('input', () => { set(+inp.value); l(); drnSave(); }); r.append(t, inp); perfRow('PLAYER & MOVES', r); };
  sl('RADAR TIME', () => RADAR.dur, v => RADAR.dur = v, 5, 60, 1, ' s'); sl('RADAR HP', () => RADAR.hp, v => RADAR.hp = v, 1, 20, 1, '');
  sl('HELPER COUNT', () => HELPER.n, v => HELPER.n = v, 1, 3, 1, ' (more = each weaker)'); sl('HELPER TIME', () => HELPER.dur, v => HELPER.dur = v, 5, 90, 1, ' s'); sl('HELPER HP', () => HELPER.hp, v => HELPER.hp = v, 1, 15, .5, '');
  sl('DRONE DROPS', () => DRN.dropW, v => DRN.dropW = v, 0, 12, 1, ' (loot weight)');
  if (window.JAX) { window.JAX.drone = { DRN, RADAR, HELPER, DRB, DMOD, throw: droneThrow, spawn: (k = 'radar') => droneThrow(k), give: (k = 'radar') => invAdd(k, null), list: DRN.list, ghost: DRN.ghost, reveal: drnRadarReveal, on: drnRadarOn, shot: (p, dir, dmg = 1) => droneShot(p, dir, dmg), net: drnNetEv, hurt: (D, n = 1) => droneHurt(D, n, new THREE.Vector3(0, 0, 1), 'enemy', null), botThrow: (i = 0, k = 'helper') => droneThrow(k, BOT.list[i]), aimable: () => { let n = 0; drnAll(D => { if (drnAimable(D)) n++; }); return n; }, shoot: (yawOff = 0) => { /* (1138 test) her ground assist (09 aimY) from her eye along her yaw, then a real pistol bullet down the assisted line */ const P = player, from = new THREE.Vector3(P.pos.x, P.pos.y + 1.45, P.pos.z), dir = new THREE.Vector3(Math.sin(P.yaw + yawOff), 0, Math.cos(P.yaw + yawOff)); aimY(from, dir); const pick = XH.tgtC ? XH.tgtC.name : null; fireBullet(from, dir); return pick; } }; } }, 0);
