// ---------------------------------------------------------------- BOT PLAYERS (his: "when nobody's playing, have AI -- people join a game and it's just AI, like the
// Rocket League model / ROBITS: always going on... a really strong AI where you can set the difficulty, and it feels like a person actually playing").
// A BOT IS A PLAYER WITH A BRAIN INSTEAD OF THUMBS. Each bot is a BODY (its own position, velocity, health, weapon, jetpack fuel, animation mixer) driven by
// an INPUT FRAME -- the same things a human's sticks and buttons say (BOTS.md):
//   move (x = right, y = forward, length <= 1, in the frame of camYaw), camYaw (where its "camera" looks), aimPitch, aim (holding the aim), fire, melee,
//   jump (an edge: one press = a jump, a second in the air = the double-jump flip), jet (held), swap (a weapon name, once), nade, roll.
// STEP 1 -- MULTI-BODY. The body moves with the player's own feel (RUN / GRAV / JUMPV / FLIPV / the MV accel-drag-grip table / the floor and the
// step-down) and collides through the player's own moveAxis + overlaps (now body-aware: moveAxis(ax, d, body)). Its model is a skeleton clone of a
// hero (geometry + materials SHARED with the hero, nothing new compiled), animated by its own small mixer from the hero's own split clips (lower body
// = legs_* by the run's direction, upper body = her pistol pack), with the hero's weapon-joint fixes. Its gun is a clone of the player's gun model.
// It is hit by everything that hits a player (bullets, the blade, blasts: hooks in 09 bulletHit / meleeTick and 03 explode) and its bullets hurt the
// player through the normal player-hurt path (hitN / hitDmg -> hpTick, like a VERSUS hit: they land through GOD mode), other bots, enemies and blocks.
// Perf panel: BOTS 0 / 1 / 3 (offline, free-for-all against you). In an online match the netcode sets the count: botMatch(n, opts) (BOTS.md).
const BOTX = { names: ['VEX', 'NOVA', 'RAZOR', 'JINX', 'KILO', 'ROOK', 'ECHO', 'HEX'], r: .45, tall: 1.8, eye: 1.45, downT: 3.2, grace: 1.2, spawnR: [10, 20],
  push: { bullet: 3, melee: 9, blast: 12 }, dmgMul: 1, tagH: .5,
  LO: ['idle', 'legs_f', 'legs_b', 'legs_l', 'legs_r', 'jump', 'fall', 'flip', 'hitback', 'up_back', 'up_belly', 'float_back', 'float_belly', 'hithead1', 'hithead2', 'melee_01', 'melee_02', 'melee_03', 'flying_kick'],
  UP: ['idle', 'p_idle', 'p_run', 'p_runb', 'p_strl', 'p_strr', 'pose_rifle', 'run_f', 'jump', 'fall', 'flip', 'hitback', 'up_back', 'up_belly', 'float_back', 'float_belly', 'hithead1', 'hithead2', 'melee_01', 'melee_02', 'melee_03', 'flying_kick'],
  ONCE: ['jump', 'flip', 'hitback', 'hithead1', 'hithead2', 'melee_01', 'melee_02', 'melee_03', 'flying_kick'] };
try { const n = +localStorage.getItem('santa.bots'); if (n === 1 || n === 3) BOT.n = n; } catch (e) {}
const _bV = new THREE.Vector3(), _bV2 = new THREE.Vector3(), _bV3 = new THREE.Vector3(), _bQ = new THREE.Quaternion(), _bQ2 = new THREE.Quaternion(), _bQ3 = new THREE.Quaternion();
const _bUp = new THREE.Vector3(0, 1, 0), _bAx = new THREE.Vector3();
function botInput() { return { move: new THREE.Vector2(), camYaw: 0, aimPitch: 0, aim: false, fire: false, melee: false, jump: false, jet: false, swap: null, nade: false, roll: false }; }
const botHostile = (a, b) => a !== b && a.team !== b.team;   /* a, b: bot bodies, or BOT.you (the player's team record) */
BOT.you = { you: true, get team() { return BOT.youTeam; } };

// ---- THE BODY: a skeleton clone of a hero (her own carried gear lifted off while cloning, like 11_net's puppets)
function botClone(rec) { const held = [];
  for (const g of netGear()) if (g && g.parent) { let o = g.parent; while (o && o !== rec.scene) o = o.parent; if (o === rec.scene) { const par = g.parent, i = par.children.indexOf(g); par.remove(g); held.push([g, par, i]); } }
  let m; try { m = skClone(rec.scene); cloneVis(rec.scene, m); /* (1086) her INTENDED visibility, not her KO / blink state of this frame (11 cloneVis) */ } finally { for (let k = held.length - 1; k >= 0; k--) { const [g, par, i] = held[k]; par.children.splice(Math.min(i, par.children.length), 0, g); g.parent = par; } }
  if (typeof armStrip === 'function') armStrip(m); /* (HERO ARMOR, 12b) her plates are not cloned onto it: it grows its own */
  const L = []; m.traverse(o => { if (o.isLight || (o.isMesh && o.userData.xray)) L.push(o); else if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; } }); for (const l of L) l.removeFromParent(); /* + her X-RAY twins (07 xrayChar): a bot behind a wall stays hidden */
  if (typeof liteOn === 'function') liteOn(m, rec.def && rec.def.id); /* (07i) the light copy */
  m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.visible = true; return m; }
// a hero that has the PISTOL PACK (its upper body holds a gun: the CYANIDE models) -- waits up to 15 s of play for one to finish loading, then takes any
function botPickRec(i) { if (BOT.recFn) { const r = BOT.recFn(i); if (r !== undefined) return r; } /* (12h TERRITORY) the mode picks each seat's hero (null = wait for it to load) */ let ids = CHARS.map(c => c.id).filter(id => RECS[id]); const armed = ids.filter(id => RECS[id].act.p_run); if (armed.length) ids = armed; else if ((BOT.t || 0) < 15) return null;
  if (!ids.length) return null; const others = ids.filter(id => id !== charId); const pool = others.length ? others : ids; return RECS[pool[i % pool.length]]; }
function botMake(i) { const rec = botPickRec(i); if (!rec) return null;
  const m = botClone(rec), root = new THREE.Group(); root.add(m); scene.add(root);
  const bones = {}; m.traverse(o => { if (!o.isBone) return; for (const k of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Head', 'RightHand']) if (o.name.endsWith(k)) bones[k] = bones[k] || o; });
  if (rec.wR) m.traverse(o => { if (o.isBone && o.name === rec.wR.name) bones.wR = o; });
  const mixer = new THREE.AnimationMixer(m), A = {};
  const mk = (n, half) => { const src = rec.act[n] && rec.act[n][half]; if (!src) return null; const a = mixer.clipAction(src.getClip()); a.play(); a.setEffectiveWeight(0);
    if (BOTX.ONCE.includes(n)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } return a; };
  for (const n of BOTX.LO) { const a = mk(n, 'lo'); if (a) (A[n] = A[n] || {}).lo = a; }
  for (const n of BOTX.UP) { const a = mk(n, 'up'); if (a) (A[n] = A[n] || {}).up = a; }
  const B = { i, id: 'b' + i + '_' + Math.floor(Math.random() * 1e6), name: BOTX.names[i % BOTX.names.length], rec, root, m, mixer, A, Wt: {}, bones,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: Math.random() * 6.28, grounded: false, air: 0, jumps: 0, pushT: 0, fuel: JET.max, jetOn: false,
    hp: HP.max, down: 0, grace: 0, team: i + 1, k: 0, d: 0, shots: 0, hits: 0, w: 'pistol', fireCd: 0, I: botInput(), once: null, onceT: 0, clipPose: null, tagDirty: 1, flashT: 0,
    lastBy: null, lastByT: 0, brain: {}, ammo: { rifle: 20, rifle_auto: 80 }, swapT: 0, gun: null, gunKind: null, aimYawS: 0, aimPitchS: 0, hitWall: false };
  if (bones.wR && rec.wRoll) B.wRoll = { q: rec.wRoll.q, pre: bones.wR.quaternion.clone() };
  B.clipPose = []; for (const b of [bones.Spine, bones.Spine1, bones.Spine2]) if (b) B.clipPose.push([b, b.quaternion.clone()]);
  botSpawn(B); return B; }
function botFree(B) { scene.remove(B.root); if (B.tag) { scene.remove(B.tag); B.tag.material.map.dispose(); B.tag.material.dispose(); } B.mixer.stopAllAction(); B.mixer.uncacheRoot(B.m); }
// a spawn point round the slice's spawn, on the ground, clear of blocks, as far as it can be from everyone hostile
function botSpawn(B) { const S = SLICE.spawn; let best = null, bd = -1; const own = BOT.spawnFn ? BOT.spawnFn(B) : null; /* (step 4) the match code's spawn point (your team's side) */
  if (!own) { const sp = spnPick(spnFoesBot(B)); if (sp) best = [sp.x, sp.y - .05, sp.z]; } /* SPAWN POINTS (below) */
  if (own) best = own; else if (!best) for (let t = 0; t < 10; t++) { const a = Math.random() * 6.283, r = rand(BOTX.spawnR[0], BOTX.spawnR[1]), x = S[0] + Math.sin(a) * r, z = S[2] + Math.cos(a) * r;
    const y = Math.max(0, groundUnder(x, z, S[1] + 3)); overlaps(x - HALF, y + .02, z - HALF, x + HALF, y + HEIGHT, z + HALF, OV); if (OV.length) continue;
    let d = 1e9; if (botHostile(B, BOT.you)) d = Math.hypot(player.pos.x - x, player.pos.z - z); for (const Q of BOT.list) if (Q !== B && botHostile(B, Q)) d = Math.min(d, Math.hypot(Q.pos.x - x, Q.pos.z - z));
    if (d > bd) { bd = d; best = [x, y, z]; } }
  if (!best) best = [S[0] + rand(-3, 3), S[1], S[2] + rand(-3, 3)];
  B.pos.set(best[0], best[1] + .05, best[2]); B.vel.set(0, 0, 0); B.hp = HP.max; B.down = 0; B.grace = SPP.on && SPN.mode === 'points' ? Math.max(BOTX.grace, SPP.t) : BOTX.grace; B.sprT = BOT.t; { const F = spnFoesBot(B); let f = null, fd = 1e9; for (const q of F) { const d = q.distanceTo(B.pos); if (d < fd) { fd = d; f = q; } } if (f) B.yaw = Math.atan2(f.x - B.pos.x, f.z - B.pos.z); } /* (H) protected for a beat, facing the action */ B.fuel = JET.max; B.jumps = 0; B.once = null; B.tagDirty = 1;
  B.m.rotation.set(0, 0, 0); B.m.position.set(0, 0, 0); B.root.visible = true; B.root.scale.setScalar(1); B.goneFx = 0; B.brain = {}; B.I.camYaw = B.yaw; B.I.aimPitch = 0; B.w = 'pistol'; B.ammo = { rifle: 20, rifle_auto: 80 }; }

// ---- THE CONTROLLER: the input frame -> the body (the player's feel, numbers from 07 / 10)
function botStep(B, dt) { const I = B.I, V = B.vel;
  if (B.down) { I.move.set(0, 0); I.fire = I.jump = I.jet = I.aim = I.melee = false; }
  const fx = Math.sin(I.camYaw), fz = Math.cos(I.camYaw);
  let wx = -fz * I.move.x + fx * I.move.y, wz = fx * I.move.x + fz * I.move.y; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
  // facing: the aim while aiming / shooting (the legs strafe), else where it runs
  if (!B.down) { let face = B.yaw; const aiming = I.aim || I.fire; if (aiming) face = I.camYaw; else if (wl > .05) face = Math.atan2(wx, wz);
    let dy = face - B.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); B.yaw += dy * (1 - Math.exp(-(aiming ? MV.face : MV.faceRun) * dt)); }
  if (B.wr) { botWallTick(B, dt); return; }
  // ground / air: accelerated to the stick (with the GATHER from a standstill), DRAG to a stop, GRIP on the ground; weaker push in the air
  const tx = wx * RUN, tz = wz * RUN, asking = wl > .1; B.pushT = asking ? B.pushT + dt : 0;
  const air = !B.grounded, gather = MV.push0 + (1 - MV.push0) * clamp(B.pushT / MV.pushT, 0, 1);
  const acc = air ? (B.jetOn ? MV.airAcc * 1.4 : MV.airAcc) : (asking ? MV.acc * gather : MV.drag);
  if (air && !asking) { const f = Math.exp(-MV.airDrag * dt); V.x *= f; V.z *= f; }
  else { const dx = tx - V.x, dz = tz - V.z, dl = Math.hypot(dx, dz), st = acc * dt; if (dl <= st) { V.x = tx; V.z = tz; } else { V.x += dx / dl * st; V.z += dz / dl * st; } }
  if (!air && asking) { const tl = Math.hypot(tx, tz), ux = tx / tl, uz = tz / tl, al = V.x * ux + V.z * uz, sx = V.x - ux * al, sz = V.z - uz * al, f = Math.exp(-MV.grip * dt); V.x = ux * al + sx * f; V.z = uz * al + sz * f; }
  // jump: the first press a jump (with coyote time), a second in the air the double-jump flip
  if (I.jump) { I.jump = false;
    if (B.grounded || (B.air < MV.coyote && B.jumps === 0)) { V.y = JUMPV; B.grounded = false; B.jumps = 1; B.air = .1; botOnce(B, 'jump', .45); }
    else if (B.jumps < 2) { V.y = FLIPV; B.jumps = 2; botOnce(B, 'flip', .7); } }
  // the jetpack: thrust while held, in the air, with fuel; refills on the ground
  B.jetOn = !!I.jet && !B.grounded && B.fuel > 0 && !B.down;
  if (B.jetOn) { V.y = Math.min(JET.cap, V.y + JET.thrust * dt); B.fuel = Math.max(0, B.fuel - dt); B.air = Math.max(B.air, .2); }
  else if (B.grounded) B.fuel = Math.min(JET.max, B.fuel + dt * 1.2);
  V.y -= GRAV * dt * (V.y < 0 && !B.jetOn ? MV.fallK : 1); if (V.y < -45) V.y = -45;
  // move, one axis at a time, through the player's own collision
  const wasG = B.grounded; B.grounded = false; B.hitWall = false;
  if (moveAxis('x', V.x * dt, B)) { B.hitWall = true; V.x = 0; }
  if (moveAxis('z', V.z * dt, B)) { B.hitWall = true; V.z = 0; }
  if (B.pos.y + V.y * dt <= 0) { B.pos.y = 0; if (V.y < 0) { V.y = 0; B.grounded = true; } }
  else if (moveAxis('y', V.y * dt, B)) { if (V.y < 0) B.grounded = true; V.y = 0; }
  if (!B.grounded && wasG && V.y <= 0) { overlaps(B.pos.x - HALF, B.pos.y - .12, B.pos.z - HALF, B.pos.x + HALF, B.pos.y, B.pos.z + HALF, OV); if (OV.length || B.pos.y < .12) B.grounded = true; }
  if (B.grounded) { if (!wasG && B.air > .35 && !B.down) B.dip = Math.min(.12, B.air * .1); B.air = 0; B.jumps = 0; } else B.air += dt;
  if (B.pos.y < -30) botSpawn(B); }

// DOWN, ON the floor (his: "she goes INTO the ground instead of lying on it"): every frame while it is down, the lowest posed bones are found (world)
// and the body is lifted / let down so the lowest rests REST.pad above the floor under THAT point (05g lootFloor: ground, blocks, roofs -- a slope or a
// step under part of the body counts). Eased, so the settle has no snap. Then it shrinks away in a puff before it respawns (no pop).
const REST = { pad: .07, n: 5 };
function botRest(B, dt) { const bl = B.allBones || (B.allBones = (() => { const a = []; B.m.traverse(o => { if (o.isBone && !/(Top_End|_end|ribbon)/i.test(o.name)) a.push(o); }); return a; })());
  B.root.position.copy(B.pos); B.root.rotation.y = B.yaw; B.root.updateMatrixWorld(true); const pts = [];
  for (const b of bl) { b.getWorldPosition(_bV); if (pts.length < REST.n || _bV.y < pts[pts.length - 1].y) { pts.push(_bV.clone()); pts.sort((a, c) => a.y - c.y); if (pts.length > REST.n) pts.pop(); } }
  let lift = -1e9; for (const p of pts) lift = Math.max(lift, lootFloor(p.x, B.pos.y + 1.2, p.z) + REST.pad - p.y);
  if (lift > -1e8) B.m.position.y = damp(B.m.position.y, B.m.position.y + lift, 22, dt); }

// THE WALL RUN (HARD / REALLY HARD; 07b's numbers): hitting a tall face at speed it runs UP it -- the lift from its hit speed (WR.kN / hRun / cap),
// WR.g gravity while its feet are on the face, pressed into it; at the top it carries on over the lip; falling faster than WR.endV it drops off; a jump on
// the face is the KICK-OFF (out along the normal and up). Faces here are the city's walls (axis-aligned): the normal is the blocked axis.
function botWallRun(B, wx, wz, hs) { const ax = Math.abs(wx) > Math.abs(wz), nx = ax ? -Math.sign(wx) : 0, nz = ax ? 0 : -Math.sign(wz);
  const m = clamp(hs / RUN, WR.mMin, 1), h = Math.min(WR.cap, (JUMPV * JUMPV / (2 * GRAV)) * WR.kN * m + WR.hRun * m);
  BOT.wrN = (BOT.wrN || 0) + 1; B.wr = { nx, nz, t: 0 }; B.vel.set(-nx * WR.press, Math.sqrt(2 * WR.g * h), -nz * WR.press); B.grounded = false; B.jumps = 1; B.air = .1;
  sfxSet('whoosh', .35 * clamp(1 - B.pos.distanceTo(player.pos) / 30, 0, 1), 1.1, 1.25); }
function botWallTick(B, dt) { const W = B.wr, V = B.vel, I = B.I; W.t += dt; B.yaw = Math.atan2(-W.nx, -W.nz);
  if (I.jump || B.down) { I.jump = false; B.wr = null; V.set(W.nx * WR.kick, WR.kickUp, W.nz * WR.kick); B.jumps = 1; botOnce(B, 'flip', .7); return; }
  V.x = -W.nx * WR.press; V.z = -W.nz * WR.press; V.y -= WR.g * dt; B.fuel = Math.min(JET.max, B.fuel + dt);
  moveAxis('x', V.x * dt, B); moveAxis('z', V.z * dt, B); if (moveAxis('y', V.y * dt, B)) { if (V.y < 0) { B.grounded = true; B.wr = null; } V.y = 0; }
  const cx = B.pos.x - W.nx * (HALF + .12), cz = B.pos.z - W.nz * (HALF + .12); overlaps(cx - .05, B.pos.y + .3, cz - .05, cx + .05, B.pos.y + HEIGHT - .2, cz + .05, OV);
  if (!OV.length) { B.wr = null; V.set(-W.nx * 4.5, Math.max(V.y, 4.5), -W.nz * 4.5); B.jumps = 1; botOnce(B, 'flip', .6); return; }   /* over the lip */
  if (V.y < WR.endV || W.t > 2.6) { B.wr = null; V.x = W.nx * 1.5; V.z = W.nz * 1.5; } B.air += dt; }
// THE FLIP KICK (REALLY HARD): at a few metres it jumps, flips (the double jump) at the top toward its target and lands a flying kick (botMeleeTick, in the air)
function botFlipKick(B, sk, T, d, tx, tz, dt) { const br = B.brain;
  if (!br.fk && B.grounded && d > 2.4 && d < 5.5 && (B.melT || 0) <= 0 && !T.golem && Math.random() < dt * .7) { br.fk = 1.3; B.I.jump = true; BOT.fkN = (BOT.fkN || 0) + 1; }
  if (br.fk) { br.fk -= dt; if (br.fk <= 0 || (B.grounded && br.fk < 1.15)) br.fk = 0; else if (!B.grounded && B.jumps === 1 && B.vel.y < 3.5) B.I.jump = true; } }

// ---- THE LOOK: two layers like hers (legs by the run's direction, the upper body her pistol pack), a one-shot over both (jump, flip, hit), the chest turned to the aim
function botOnce(B, n, t, upOnly = false) { const a = B.A[n]; if (!a) return; for (const k of ['lo', 'up']) if (a[k]) { a[k].reset(); a[k].play(); } B.once = n; B.onceT = t; B.onceUp = upOnly; }
function botAnim(B, dt) { const A = B.A, Wt = B.Wt, T = {}, V = B.vel;
  const fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), f = (V.x * fx + V.z * fz) / RUN, r = (V.x * -fz + V.z * fx) / RUN, s = Math.min(1, Math.hypot(f, r) * 1.4);
  const put = (n, k, w) => { if (A[n] && A[n][k]) T[n + k] = (T[n + k] || 0) + w; };
  B.onceT -= dt; const once = B.once && B.onceT > 0 ? B.once : null; if (!once) B.once = null;
  if (B.down) { const lie = A.up_back && (BOTX.downT - B.down > .3 || !A.hitback), n = lie ? 'up_back' : 'hitback'; put(n, 'lo', 1); put(n, 'up', 1);
    if (lie) { const t = (B.rec.def.kd && B.rec.def.kd.backFrom) || .2; for (const k of ['lo', 'up']) if (A.up_back[k]) { A.up_back[k].timeScale = 0; A.up_back[k].time = t; } } }
  else if (B.wr) { put(A.legs_f ? 'legs_f' : 'idle', 'lo', 1); if (!B.gun) put(A.run_f && A.run_f.up ? 'run_f' : 'idle', 'up', 1); }
  else if (B.kd) { const K = B.kd, kw = B.rec.def.kd || { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 };   /* KNOCKED DOWN: her own flight + get-up */
    if (K.ph === 'fly') { const n = A.float_back ? (K.back ? 'float_back' : 'float_belly') : A.fall ? 'fall' : 'idle'; put(n, 'lo', 1); put(n, 'up', 1); }
    else { const n = K.back ? 'up_back' : 'up_belly', N = A[n] ? n : 'up_back'; if (A[N]) { const t = (K.back ? kw.backFrom : kw.bellyFrom) + K.t * kw.speed; for (const k of ['lo', 'up']) if (A[N][k]) { A[N][k].timeScale = 0; A[N][k].time = t; } put(N, 'lo', 1); put(N, 'up', 1); } } }
  else if (once) { if (!B.onceUp) put(once, 'lo', 1); if (once !== 'jump' || !B.gun) put(once, 'up', B.onceUp ? 2 : 1); }
  else if (!B.grounded) { put(A.fall ? 'fall' : 'idle', 'lo', 1); if (!B.gun) put(A.fall ? 'fall' : 'idle', 'up', 1); }
  else { const a = Math.max(0, f), b = Math.max(0, -f), l = Math.max(0, -r), rr = Math.max(0, r), sum = a + b + l + rr || 1;
    if (A.legs_f) { put('legs_f', 'lo', s * a / sum); put('legs_b', 'lo', s * b / sum); put('legs_l', 'lo', s * l / sum); put('legs_r', 'lo', s * rr / sum); put('idle', 'lo', 1 - s); }
    else put('idle', 'lo', 1);
    if (!B.gun) { if (A.run_f && A.run_f.up) { put('run_f', 'up', s); put('idle', 'up', 1 - s); } else put('idle', 'up', 1); } }
  if (B.gun && (!once || once === 'jump' || B.onceUp) && !B.down && !B.kd) { const a = Math.max(0, f), b = Math.max(0, -f), l = Math.max(0, -r), rr = Math.max(0, r), mx = Math.max(a, b, l, rr);
    const sec = !B.grounded || s < .15 ? 'p_idle' : mx === a ? 'p_run' : mx === b ? 'p_runb' : mx === l ? 'p_strl' : 'p_strr';
    if (B.gunKind !== 'pistol' && A.pose_rifle && A.pose_rifle.up) put('pose_rifle', 'up', 1); /* a long gun: his rifle stance */
    else put(A[sec] && A[sec].up ? sec : A.p_idle && A.p_idle.up ? 'p_idle' : 'idle', 'up', 1); }
  // weights eased toward their targets, each layer normalized to 1 (no bind-pose bleed)
  for (const k of ['lo', 'up']) { let sum = 0; for (const n in A) if (A[n][k]) { const key = n + k; Wt[key] = damp(Wt[key] || 0, T[key] || 0, B.down ? 14 : 11, dt); sum += Wt[key]; }
    for (const n in A) if (A[n][k]) { const a = A[n][k], w = sum > 1e-4 ? Wt[n + k] / sum : 0; a.setEffectiveWeight(w);
      if (n.startsWith('legs_') || n.startsWith('p_r') || n.startsWith('p_s') || n === 'run_f') a.timeScale = B.wr ? 1.45 : clamp(Math.hypot(V.x, V.z) / RUN * 1.05, .55, 1.35); } }
  // the spine back to last frame's CLIP pose before the mixer (a procedural turn can never pile up -- the mixer skips a bone that did not change)
  for (const [b, q] of B.clipPose) b.quaternion.copy(q);
  if (B.wRoll) B.bones.wR.quaternion.copy(B.wRoll.pre);
  B.mixer.update(dt);
  if (B.wRoll) { B.wRoll.pre.copy(B.bones.wR.quaternion); B.bones.wR.quaternion.multiply(B.wRoll.q); }
  for (const e of B.clipPose) e[1].copy(e[0].quaternion);
  if (B.rec.wFix && B.bones.wR) { B.bones.wR.quaternion.copy(B.rec.wFix.q); B.bones.wR.position.copy(B.rec.wFix.p); }
  // the body: placed, turned, a little lean into its speed, a dip on landings, tipped back and sinking when down
  B.root.position.copy(B.pos); B.root.rotation.y = B.yaw; B.dip = damp(B.dip || 0, 0, 9, dt);
  if (B.down) { B.m.rotation.x = damp(B.m.rotation.x, B.A.up_back ? 0 : -1.35, 5, dt); botRest(B, dt); }
  else { B.lean = damp(B.lean || 0, B.wr ? -.65 : B.grounded ? clamp(f * .08, -.08, .1) : 0, B.wr ? 12 : 8, dt); B.m.rotation.set(B.lean, 0, 0); B.m.position.set(0, -B.dip, 0); }
  // the chest turned onto the aim: the rest of the yaw the legs have not caught up + the pitch, over Spine1 / Spine2
  B.aimK = damp(B.aimK || 0, !B.down && (B.I.aim || B.I.fire) ? 1 : 0, 9, dt); /* the aim twist EASES in / out (never switched) */
  if (B.aimK > .01 && B.bones.Spine2) { B.root.updateMatrixWorld(true);
    let dy = B.I.camYaw - B.yaw; dy = clamp(Math.atan2(Math.sin(dy), Math.cos(dy)), -1, 1) * B.aimK; const p = clamp(B.I.aimPitch, -1, 1) * B.aimK;
    _bAx.set(-Math.cos(B.yaw), 0, Math.sin(B.yaw)); /* her right */
    for (const b of [B.bones.Spine1, B.bones.Spine2]) if (b) { botTurn(b, _bUp, dy * .5); botTurn(b, _bAx, p * .5); } }
  if (!B.down) hfxFlinch(B, dt); /* the FLINCH (12b) */ }
function botTurn(b, axis, ang) { if (!b.parent) return; _bQ.setFromAxisAngle(axis, ang); b.getWorldQuaternion(_bQ2); _bQ.multiply(_bQ2); b.parent.getWorldQuaternion(_bQ3).invert(); b.quaternion.copy(_bQ3.multiply(_bQ)); b.updateMatrixWorld(true); }

// ---- THE GUN: a clone of the player's gun model on the bot's weapon joint (as authored on weapon_root_right: zeroed on the joint)
function botGunSet(B, w) { const wr = B.bones.wR; if (!wr) { B.w = w; return; }
  const want = w === 'pistol' ? (PISTOL.glb ? 'pistol' : null) : LONG[w] ? w : null; if (B.gunKind === want && (B.gun || !want)) { B.w = w; return; }
  if (B.gun) { B.gun.removeFromParent(); B.gun = null; } B.gunKind = want; B.w = w; if (!want) return;
  const g = new THREE.Group(); if (want === 'pistol') { for (const c of pistol.children) if (c !== muzzleFlash && !c.isLight) g.add(c.clone(true)); B.muz = PISTOL.muzzle; if (gmStd()) gunMountP().decompose(g.position, g.quaternion, g.scale); /* (GUN MOUNT STANDARD) */ }
  else { const o = LONG[want].obj.clone(true); o.visible = true; o.traverse(x => { x.visible = true; }); g.add(o); B.muz = LONG[want].muzzle; }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); wr.add(g); B.gun = g; }
function botMuzzle(B, out) { if (B.gun) { B.gun.updateMatrixWorld(true); return out.copy(B.muz).applyMatrix4(B.gun.matrixWorld); } return out.set(B.pos.x, B.pos.y + 1.35, B.pos.z); }
// one shot down its aim: from the muzzle at the point its eye's ray (camYaw / aimPitch) reaches at the range it means (brain.aimDist)
function botFire(B, dt) { B.fireCd -= dt; const I = B.I; if (!I.fire || B.fireCd > 0 || B.down) return; if (wuBotsHold()) return; /* (1059) the warm-up: no shots till every phone is in (10 WARMUP) */ const GN = GUNS[B.w] || GUNS.pistol; if (B.swapT > 0) return;
  B.fireCd = GN.cd * botSk().fireMul; if (B.w in B.ammo) { if (B.ammo[B.w] <= 0) return; B.ammo[B.w]--; } const from = botMuzzle(B, new THREE.Vector3()), cp = Math.cos(I.aimPitch), d = B.brain.aimDist || 25;
  const tgt = _bV.set(B.pos.x + Math.sin(I.camYaw) * cp * d, B.pos.y + BOTX.eye + Math.sin(I.aimPitch) * d, B.pos.z + Math.cos(I.camYaw) * cp * d);
  const dir = tgt.sub(from).normalize(); try { vsaBend(from, dir, GN.speed, B, GN.assistK != null ? GN.assistK : 1); } catch (e) {} /* VERSUS AIM ASSIST: the same rules at her (her dodges break it) */ if (GN.spread) dir.add(_bV2.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(GN.spread)).normalize();
  const m = new THREE.Mesh(bulGeo, bulMat); m.position.copy(from); m.lookAt(from.clone().add(dir)); scene.add(m);
  BOT.bul.push({ m, o: from.clone(), v: dir.clone().multiplyScalar(GN.speed), age: 0, dmg: GN.dmg * BOTX.dmgMul, by: B });
  puff(from, dir.clone().multiplyScalar(2), .08, .22, .05, 0xfff0c0, 0xffa040, true); puff(from, dir.clone().multiplyScalar(2.5).add(_bV2.set(0, .4, 0)), .35, .05, .22, 0xd8d4cc, 0x9a958c, false, .35, 2.5);
  try { mapeFired(B); } catch (e) {} /* (J) it fired: on the map for a beat */ netShot(from, dir, GN); /* ONLINE (11_net): the other phones see this shot */ BOT.shots = (BOT.shots || 0) + 1; B.shots++; botNoise(from, B); const dist = from.distanceTo(player.pos), v = clamp(1 - dist / 45, 0, 1); if (v > .05) { if (typeof gsynFire === 'function' && gsynFire(GN, v)) {} /* (build 828) SYNTH */ else if (GN === GUNS.pistol && dist < 16) sfxPistol(); else sfxSet(GN.snd, GN.vol * v, .96, 1.05); } }
// its bullets: the player's body (if it is hostile to her), then everything a bullet of hers can hit (other bots, enemies, blocks) -- never its own body
function botBullets(dt) { const P = player;
  for (let i = BOT.bul.length - 1; i >= 0; i--) { const U = BOT.bul[i]; U.age += dt; const n = Math.ceil(U.v.length() * dt / .2); _bV3.copy(U.v).multiplyScalar(dt / n); const dir = _bV2.copy(U.v).normalize();
    let hit = false; BOT.shooter = U.by;
    try { for (let s = 0; s < n && !hit; s++) { const p = U.m.position.add(_bV3);
      if (!selecting && !P.down && botHostile(U.by, BOT.you) && covIn(p) /* (07e) his hit volume, cover-aware */) { botHurtPlayer(U.by, U.dmg * VSA.dmg, dir, 'bullet'); hit = 'robot'; }
      else hit = bulletHit(p, dir, U.dmg); } } finally { BOT.shooter = null; }
    if (hit) { U.m.position.sub(_bV3); impactFx(U.m.position, dir, hit); if (U.age < .06) streak(U.o, U.m.position); }
    if (hit || U.age > PISTOL.life) { scene.remove(U.m); BOT.bul.splice(i, 1); } } }

// ---- HITS: on a bot (from her, or another bot) and on her (from a bot)
function botAt(p, pad = 0) { for (const B of BOT.list) { if (B.down || !B.root.visible || B === BOT.shooter) continue; if (BOT.shooter && !botHostile(BOT.shooter, B)) continue; if (!BOT.shooter && !botHostile(BOT.you, B)) continue;
  if (p.y > B.pos.y - .1 && p.y < B.pos.y + BOTX.tall && Math.hypot(p.x - B.pos.x, p.z - B.pos.z) < BOTX.r + pad) return B; } return null; }
function botShot(p, dir, dmg) { const B = botAt(p); if (!B) return false; botHurt(B, dmg * VSA.dmg, dir, BOT.shooter || BOT.you, 'bullet', p); return true; }
function botMelee(a, b, m, push) { for (const B of BOT.list) { if (B.down || !B.root.visible || !botHostile(BOT.you, B)) continue; _bV.set(B.pos.x, B.pos.y + .9, B.pos.z);
    if (segDist(_bV, a, b) > BOTX.r + .3) continue; const lt = m.hitT.get(B); if (lt !== undefined && m.t - lt < MEL.rehit) continue; m.hitT.set(B, m.t);
    if (MELV.block && !(B.mstunT > 0) && melDodgeBot(B)) { melCountered(B); return null; } /* it dodged mid-blow: countered (not once caught: L) */ const X = vsmBlow(B, m, B.hp); if (botHurt(B, X.dmg, push, BOT.you, 'melee', _bV.clone())) vsmBot(B, X, push); return _bV.clone(); } return null; }
function botBlast(p, R, power = 1) { const by = BOT.shooter || BOT.you; for (const B of BOT.list) { if (B.down || !B.root.visible || (by !== B && !botHostile(by, B))) continue; const d = Math.hypot(B.pos.x - p.x, B.pos.y + .9 - p.y, B.pos.z - p.z); if (d > R + .9) continue;
  botHurt(B, Math.round((d < R * .5 ? 5 : 3) * Math.max(.5, power)), _bV2.set(B.pos.x - p.x, 0, B.pos.z - p.z), BOT.shooter || BOT.you, 'blast', null); } }
function botHurt(B, dmg, dir, by, kind, at) { if (!B.A) { hurtGolem(B, dmg, dir, at || B.pos.clone()); return true; } /* a machine with a brain (the tree cutter) is an enemy, not a helper: the sack's things asked for .brain only */ if (B.down) return false; if (B.grace > 0) { if (B.root.visible) rshHit(B.pos, dir); return false; } /* the RESPAWN SHIELD takes it */ if (B.shT > 0) { netBotShieldHit(B, dir); return false; } /* its SHIELD takes it (11_net) */ B.hp -= typeof enAbsorbBot === 'function' ? enAbsorbBot(B, dmg, kind) : dmg; /* (12e) ENERGY first */ if (by && by.hits != null) by.hits++; B.flashT = .15; B.tagDirty = 1; B.lastBy = by; B.lastByT = performance.now();
  const l = Math.hypot(dir.x, dir.z) || 1, k = BOTX.push[kind] || 3; B.vel.x += dir.x / l * k; B.vel.z += dir.z / l * k; if (kind !== 'bullet') { B.vel.y = Math.max(B.vel.y, kind === 'blast' ? 7 : 4); B.grounded = false; }
  if (kind !== 'bullet') botOnce(B, 'hitback', .35); B.brain.hurtBy = by; B.brain.hurtAt = BOT.t;
  if (by && by !== B) { const sp = by === BOT.you ? player.pos : by.pos ? by.pos : (by.net != null && NET.peers[by.net] && NET.peers[by.net].model ? NET.peers[by.net].model.position : null); if (sp) { const mem = B.brain.mem || (B.brain.mem = new Map()); let m = mem.get(by); if (!m) { m = { p: new THREE.Vector3(), t: 0, first: BOT.t }; mem.set(by, m); } if (BOT.t - m.t > .5) { m.p.copy(botJit(sp)); m.t = BOT.t; } } } /* (I) shot: it knows roughly where from */
  if (at) for (let q = 0; q < 4; q++) spark(at.clone(), new THREE.Vector3(rand(-2, 2), rand(0, 3), rand(-2, 2)), rand(.15, .3), rand(.15, .25), 8 + Math.floor(rand(0, 4)), [1.4, .5, .9], { drag: 3 });
  onHit(B._hfxT || (B._hfxT = { type: 'bot', ref: B }), dmg, dir, kind, at, { mine: by === BOT.you, killed: B.hp <= 0 }); /* HIT FEEDBACK (12b): flash, flinch, stagger; marker + sound + number when it is yours */
  if (B.hp <= 0) botDie(B, by); return true; }
function botDie(B, by) { B.hp = 0; B.down = BOTX.downT; B.d++; B.tagDirty = 1; B.I.fire = false; botOnce(B, 'hitback', BOTX.downT);
  if (NETKO.botBurst) { try { netBodyBurst(B.root, false); netDeathGun(B.w, B.pos, B.vel); } catch (e) {} B.root.visible = false; B.goneFx = 1; B.koT = performance.now(); } /* (Colin) a bot SHATTERS like a hero, its gun with it (11_net); hidden until it respawns (botSpawn) */
  if (by === BOT.you) { try { kfKill(B.name, 'b' + B.i); } catch (e) {} /* KILL CALLOUT (12b) */ BOT.youK++; sfxSet('clang', .7, .6, .7); haptic(30); } else if (by && by !== B && by.k != null) by.k++;
  B.vel.y = Math.max(B.vel.y, 5); B.grounded = false; sfxSlamX(.5 * clamp(1 - B.pos.distanceTo(player.pos) / 40, 0, 1), .8, .9);
  for (let q = 0; q < 14; q++) spark(_bV.set(B.pos.x, B.pos.y + 1, B.pos.z).clone(), new THREE.Vector3(rand(-3, 3), rand(0, 4), rand(-3, 3)), rand(.3, .6), rand(.25, .4), 8 + Math.floor(rand(0, 4)), [1.6, .4, .8], { drag: 2 }); }
function botHurtPlayer(B, dmg, dir, kind) { const P = player; if (P.down || selecting) return; const l = Math.hypot(dir.x, dir.z) || 1, k = BOTX.push[kind] || 3;
  P.vel.x += dir.x / l * k; P.vel.z += dir.z / l * k; if (kind !== 'bullet') { P.vel.y = Math.max(P.vel.y, kind === 'blast' ? 7 : 4); P.grounded = false; P.blastT = .3; }
  P.hitT = .55; P.hitN = (P.hitN || 0) + 1; P.hitDmg = Math.max(P.hitDmg || 0, Math.max(1, Math.round(dmg))); P.netHit = 1; P.hitKind = kind; /* lands through GOD mode, like a VERSUS hit (04 hpTick) */
  BOT.lastBy = B; BOT.lastByT = performance.now(); B.hits++; P.hitFrom = B.pos.clone(); P.hitFromT = performance.now(); /* the damage arc points at it (12b) */ }
// (04 hpTick) her HP hit 0: the bot that hit her last (within 6 s) scores
function botKO() { if (!BOT.list.length) return; BOT.youD++; const by = BOT.lastBy; if (by && BOT.list.includes(by) && performance.now() - BOT.lastByT < 6000) by.k++; BOT.lastBy = null; }

// ---- STEP 2: THE BRAIN (a small utility / state AI per bot). Every SK.think s it SENSES (who it can see -- a line-of-sight test from its eyes --, who it
// remembers for MEM s, what it HEARS: a shot within EAR m), SCORES targets (nearer, visible, the one hurting it, the one nearly dead, the one it already
// fights), and picks a STATE: FIGHT (keep the weapon's range, strafe with random switches, hops, now and then plants and shoots), HUNT (to where it last saw /
// heard someone, pre-aiming that corner), RETREAT (low health: out of the line of fire, to a health drop if one is near), LOOT (a health / gun / ammo drop),
// ROAM (toward the action). Every frame it STEERS (feelers ahead of the body: a block it can hop = a jump, a taller one = the double jump, taller still = the
// jetpack, a wall = the nearest clear side; stuck = a detour), slews its STICK like a thumb (no instant reversals), and AIMS like a person: a REACTION
// time before it tracks a new target, a spring-driven turn with a capped rate (it lags a moving target and overshoots a little), an aim ERROR that starts
// wide and TIGHTENS over the burst (re-widens when it loses the target or runs hard), LEADING a moving target by the bullet's flight time, a trigger
// discipline (it fires when its sights are on ITS aim point -- the error is why it misses), bursts with pauses, and MISTAKES (a drift, a late reload, a
// stall). Weapon by range: the RIFLE far, the AUTO close, the PISTOL between (its own ammo; a swap takes a moment).
// pick = noise (m) on its target scores (a worse choice now and then); close = its range x (REALLY HARD pushes in); wall / flip = wall runs / flip kicks
const BOTSK = {
  easy:   { react: .62, err0: .22, errMin: .09, tighten: 1.3, track: 4,  turn: 3.6, lead: .15, disc: 2.2, strafe: .45, hop: .05, retreat: .35, burst: [.35, .8], pause: [.8, 1.6], fireMul: 2.1, think: .34, stick: 6,  speed: .8,  oops: .22, jet: false, melee: false, mem: 1.6, pick: 10, close: 1.15, wall: false, flip: false },
  medium: { react: .4,  err0: .16, errMin: .062, tighten: .95, track: 7, turn: 5.5, lead: .5,  disc: 1.5, strafe: .8, hop: .12, retreat: .3, burst: [.5, 1.1], pause: [.5, 1.05], fireMul: 1.6, think: .22, stick: 9,  speed: .93, oops: .1,  jet: true,  melee: true,  mem: 2.6, pick: 5, close: 1, wall: false, flip: false },
  hard:   { react: .26, err0: .11, errMin: .042, tighten: .65, track: 11, turn: 8, lead: .8, disc: 1.2, strafe: 1,  hop: .22, retreat: .25, burst: [.6, 1.3], pause: [.35, .75], fireMul: 1.3, think: .15, stick: 12, speed: 1, oops: .04, jet: true, melee: true, mem: 3.5, pick: 2, close: .9, wall: true, flip: false },
  insane: { react: .16, err0: .08, errMin: .028, tighten: .4,  track: 15, turn: 11, lead: .95, disc: 1.05, strafe: 1, hop: .32, retreat: .15, burst: [.7, 1.5], pause: [.22, .5], fireMul: 1.12, think: .1, stick: 15, speed: 1, oops: .015, jet: true, melee: true, mem: 4.5, pick: 0, close: .72, wall: true, flip: true } };
const BOTDIFF = ['easy', 'medium', 'hard', 'insane'], BOTDIFF_NAME = { easy: 'EASY', medium: 'MEDIUM', hard: 'HARD', insane: 'REALLY HARD' };
try { const d = localStorage.getItem('santa.botdiff'); if (BOTDIFF.includes(d)) BOT.diff = d; } catch (e) {}
const BOTB = { see: 48, ear: 34, range: { pistol: 10, rifle: 17, rifle_auto: 6.5 }, golemR: 22, golemPen: 14, loot: 20, take: 1, ammo0: { rifle: 20, rifle_auto: 80 } };
const botSk = () => BOTSK[BOT.diff] || BOTSK.medium;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
BOT.noise = [];
// a shot somebody heard: (09 fireBullet is hers -- read off input.firing in the tick; a bot's own shots are pushed in botFire)
function botNoise(p, by) { BOT.noise.push({ p: p.clone(), t: BOT.t, by }); if (BOT.noise.length > 24) BOT.noise.shift(); }
// ---- sensing: who is there, who it can see, who it remembers
function botCands(B) { const out = [];
  if (!selecting && !player.down && botHostile(B, BOT.you) && !(SPP.on && player.sprT != null && clock - player.sprT < SPP.blind + (typeof HURTSND !== 'undefined' ? HURTSND.goAt : 1))) out.push({ ref: BOT.you, p: player.pos, v: player.vel, hp: player.hp ?? HP.max, h: 1.15 }); /* (H) a fresh spawn isn't picked for a beat */
  for (const Q of BOT.list) if (Q !== B && !Q.down && Q.root.visible && botHostile(B, Q) && !(SPP.on && Q.sprT != null && BOT.t - Q.sprT < SPP.blind)) out.push({ ref: Q, p: Q.pos, v: Q.vel, hp: Q.hp, h: 1.15 });
  if (ENEMY.on && !NET.freeze) { let n = 0; for (const G of golems) { if (!G.alive || G.drop > 0 || !G.pos) continue; const d = G.pos.distanceTo(B.pos); if (d > (BOT.pve ? BOTB.see : BOTB.golemR)) continue;
    out.push({ ref: G, p: G.pos, v: G.vel || _bZero, hp: G.hp || 3, h: G.cy || (G.h || 1.4) * .55, golem: true }); if (++n >= (BOT.pve ? 6 : 3)) break; } }
  netBotCands(B, out); /* ONLINE (11_net): the remote humans in a match */
  try { drnBotCands(B, out); } catch (e) {} /* (1029) hostile DRONES (12c): a low-priority target, like a golem */
  return out; }
const _bZero = new THREE.Vector3(), _bEye = new THREE.Vector3(), _bTp = new THREE.Vector3();
// (I, Colin: "the AI just kind of knows where I am... it should only know where you are if it literally sees you") BOT SENSES: REAL. SIGHT = line of sight AND a
// view cone (BOTSN.fov deg round where it faces; anything within BOTSN.near m it senses all round), the reaction delay on first spotting as before. HEARING =
// a hostile shot within earshot gives an APPROXIMATE spot (+- BOTSN.jit m). BEING SHOT reveals roughly where the shooter is (+- BOTSN.jit). MEMORY = the
// last-known spot, fading (its skill's mem s); lost, it goes there and searches, then PATROLS the arena's spawn points -- never toward where she really is.
// (Before: 360-degree sight, exact hearing, and when roaming it headed for "near her" every 9 s even if it never saw her.) Perf ENEMIES: BOT SENSES REAL / OMNISCIENT.
const BOTSN = { real: (() => { try { return localStorage.getItem('santa.botsense') !== 'omni'; } catch (e) { return true; } })(), fov: 130, near: 3.5, jit: 4 };
function botFacing(B, p, d) { if (!BOTSN.real || d < BOTSN.near) return true; const a = Math.atan2(p.x - B.pos.x, p.z - B.pos.z), f = B.aimK > .5 && B.I ? B.I.camYaw : B.yaw; return Math.abs(wrapA(a - f)) < BOTSN.fov / 114.6; }
function botJit(p) { return BOTSN.real ? new THREE.Vector3(p.x + rand(-BOTSN.jit, BOTSN.jit), p.y, p.z + rand(-BOTSN.jit, BOTSN.jit)) : p.clone(); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BOT SENSES: ' + (BOTSN.real ? 'REAL (sight cone + hearing + memory)' : 'OMNISCIENT (old)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BOTSN.real = !BOTSN.real; lb(); try { localStorage.setItem('santa.botsense', BOTSN.real ? 'real' : 'omni'); } catch (er) {} }); perfRow('ENEMIES', b); }, 0);
function botSense(B, sk) { const br = B.brain, mem = br.mem || (br.mem = new Map()); _bEye.set(B.pos.x, B.pos.y + BOTX.eye, B.pos.z); let best = null, bs = 1e9;
  for (const c of botCands(B)) { const d = c.p.distanceTo(B.pos); if (d > BOTB.see) continue;
    const vis = botFacing(B, c.p, d) && losClear(_bEye.clone(), _bTp.set(c.p.x, c.p.y + c.h, c.p.z)); /* (I) its view cone first */
    let m = mem.get(c.ref); if (vis) { if (!m) { m = { p: new THREE.Vector3(), t: 0, first: BOT.t }; mem.set(c.ref, m); } if (BOT.t - m.t > 1) m.first = BOT.t; m.p.copy(c.p); m.t = BOT.t; }
    if (vis) botIntel(B.team).set(c.ref, { p: c.p.clone(), t: BOT.t });
    else { const tm = botIntel(B.team).get(c.ref); if (tm && BOT.t - tm.t < 2 && (!m || tm.t > m.t)) { if (!m) { m = { p: new THREE.Vector3(), t: 0, first: BOT.t }; mem.set(c.ref, m); } m.p.copy(tm.p); m.t = tm.t; } }
    const known = vis || (m && BOT.t - m.t < sk.mem); if (!known) continue;
    let s = d + (vis ? 0 : 18) + (c.golem && !BOT.pve ? BOTB.golemPen : 0);
    if (br.hurtBy === c.ref && BOT.t - (br.hurtAt || -9) < 3) s -= 12;
    if (c.hp <= HP.max * .3) s -= 6; if (br.tgt && br.tgt.ref === c.ref) s -= 7; if (sk.pick) s += rand(-sk.pick, sk.pick);
    if (s < bs) { bs = s; best = { ref: c.ref, p: c.p, v: c.v, h: c.h, vis, d, golem: !!c.golem, mem: m }; } }
  for (const [k, m] of mem) if (BOT.t - m.t > sk.mem * 2) mem.delete(k);
  const was = br.tgt && br.tgt.ref; br.tgt = best;
  if (best && best.vis && (was !== best.ref || !br.tgtVis)) { br.react = sk.react * rand(.75, 1.35); br.onT = 0; br.ex = rand(-1, 1); br.ey = rand(-1, 1); br.burst = rand(sk.burst[0], sk.burst[1]); br.pauseL = rand(sk.pause[0], sk.pause[1]); }
  br.tgtVis = !!(best && best.vis);
  // what it heard: the newest hostile shot within earshot
  br.heard = null; for (let i = BOT.noise.length - 1; i >= 0; i--) { const N = BOT.noise[i]; if (BOT.t - N.t > 1.5) break; if (N.by === B || (N.by && !botHostile(B, N.by))) continue; if (N.p.distanceTo(B.pos) < BOTB.ear) { br.heard = N.jp || (N.jp = botJit(N.p)); break; } } } /* (I) heard: roughly where */
// ---- the drops it wants (health when hurt, guns + ammo it is short of)
function botLootGoal(B) { let best = null, bd = BOTB.loot; if (typeof drops === 'undefined') return null;
  for (const D of drops) { if (!D.rest || D.pull) continue; const want = D.type === 'health' ? B.hp < HP.max * .8 : (D.type === 'weapon' || D.type === 'ammo') && D.sub in BOTB.ammo0 ? (B.ammo[D.sub] || 0) < BOTB.ammo0[D.sub] : drnBotWants(B, D); /* (1029) a drone when it has none (12c) */
    if (!want) continue; const d = D.m.position.distanceTo(B.pos) * (D.type === 'health' && B.hp < HP.max * .5 ? .5 : 1); if (d < bd) { bd = d; best = D; } }
  return best; }
function botLootTake(B) { if (typeof drops === 'undefined') return; for (let i = drops.length - 1; i >= 0; i--) { const D = drops[i]; if (!D.rest || D.pull) continue; const p = D.m.position;
  if (Math.hypot(p.x - B.pos.x, p.z - B.pos.z) > BOTB.take || Math.abs(p.y - B.pos.y - .3) > 1.4) continue;
  if (D.type === 'health') { B.hp = Math.min(HP.max, B.hp + 3); B.tagDirty = 1; } else if ((D.type === 'weapon' || D.type === 'ammo') && D.sub in BOTB.ammo0) B.ammo[D.sub] = (B.ammo[D.sub] || 0) + AMMO_GIVE[D.sub] * (D.type === 'weapon' ? 2 : 1);
  else if (D.type === 'volts') {} else if (D.type === 'power' && PWD[D.sub] && PWD[D.sub].drone) { if (!drnBotTake(B, D)) continue; } /* (1029) a DRONE: thrown at once (12c) */ else if (D.type === 'power' && D.sub === 'shield') { B.shT = Math.min(PWD.shield.dur * 2, (B.shT || 0) + PWD.shield.dur); } /* ONLINE (11_net): a bot's SHIELD, drawn + streamed there */ else continue;
  for (let q = 0; q < 8; q++) puff(p.clone(), new THREE.Vector3(rand(-2.5, 2.5), rand(.5, 3.5), rand(-2.5, 2.5)), rand(.2, .45), .08, .01, 0xffffff, LOOT.col[D.sub || D.type] || 0xffffff, true, 1, 2.5);
  drops.splice(i, 1); scene.remove(D.m); } }
// ---- steering: feelers ahead of the body (the player's own overlaps)
function botClear(x, y, z) { overlaps(x - HALF, y, z - HALF, x + HALF, y + HEIGHT - .05, z + HALF, OV); return !OV.length; }
function botProbe(B, dx, dz, L = .85) { const x = B.pos.x + dx * L, z = B.pos.z + dz * L, y = B.pos.y;
  if (botClear(x, y + STEP + .02, z)) return 0;                     /* clear (or a step it walks up) */
  for (const h of [1.2, 2.3]) if (botClear(x, y + h, z) && botClear(B.pos.x, y + h, B.pos.z)) return 1;   /* a single jump */
  for (const h of [3.4, 4.5]) if (botClear(x, y + h, z) && botClear(B.pos.x, y + h, B.pos.z)) return 2;   /* the double jump */
  for (let h = 5.6; h < 15; h += 1.4) if (botClear(x, y + h, z)) return h;                                 /* the jetpack (the height it must clear) */
  return 99; }
function botSteer(B, sk, wx, wz, dt) { const br = B.brain, I = B.I; let L = Math.hypot(wx, wz); if (L < .05) return [0, 0]; wx /= L; wz /= L; L = Math.min(1, L);
  // stuck: asking to move, hardly moving -> a detour (a random side for a moment) + a hop
  const hs = Math.hypot(B.vel.x, B.vel.z); br.stuckT = L > .4 && B.grounded && hs < .9 ? (br.stuckT || 0) + dt : 0;
  if (br.stuckT > .7) { br.stuckT = 0; const a = Math.atan2(wx, wz) + (Math.random() < .5 ? 1 : -1) * rand(1.2, 2.2); br.detour = { x: Math.sin(a), z: Math.cos(a), t: rand(.7, 1.3) }; I.jump = true; }
  if (br.detour) { br.detour.t -= dt; if (br.detour.t <= 0) br.detour = null; else { wx = br.detour.x; wz = br.detour.z; } }
  // the climb in progress: hold the jet until it clears the top
  if (br.climb) { br.climb.t -= dt; I.jet = B.pos.y < br.climb.top && B.fuel > .05; if (B.grounded && br.climb.t < 2.2 || br.climb.t <= 0 || B.pos.y >= br.climb.top) { br.climb = null; I.jet = false; } return [wx * L, wz * L]; }
  br.probeT = (br.probeT || 0) - dt; if (br.probeT > 0 && br.steer) return [br.steer[0] * L, br.steer[1] * L]; br.probeT = .08;
  const r = botProbe(B, wx, wz);
  if (r === 0) { br.steer = [wx, wz]; br.sideT = Math.max(0, (br.sideT || 0) - .04); return [wx * L, wz * L]; }
  if (r === 1 || r === 2) { if (B.grounded) I.jump = true; else if (r === 2 && B.jumps === 1 && B.vel.y < 2.5) I.jump = true; br.steer = [wx, wz]; return [wx * L, wz * L]; }
  if (r > 2 && sk.wall && B.grounded && !B.wr && hs > 3.2 && (br.goal && br.goal.y > B.pos.y + 1.5 || (br.sideT || 0) > .8 || Math.random() < .15)) { botWallRun(B, wx, wz, hs); br.sideT = 0; br.steer = [wx, wz]; return [wx * L, wz * L]; }
  if (r < 99 && sk.jet && B.fuel > 1.4 && B.grounded && !br.tgtVis && (br.goal && br.goal.y > B.pos.y + 1.5 || (br.sideT || 0) > 1.6)) { br.sideT = 0; I.jump = true; br.climb = { top: B.pos.y + r + .2, t: 3 }; br.steer = [wx, wz]; return [wx * L, wz * L]; }
  // a wall: the nearest clear side (it keeps the side it chose for a while, like a person going round)
  const a0 = Math.atan2(wx, wz), side = br.side || (br.side = Math.random() < .5 ? 1 : -1);
  for (const k of [.6, 1.1, 1.6, 2.1, 2.6]) for (const sg of [side, -side]) { const a = a0 + k * sg, dx = Math.sin(a), dz = Math.cos(a), q = botProbe(B, dx, dz);
    if (q === 0 || q === 1) { if (q === 1 && B.grounded) I.jump = true; br.side = sg; br.steer = [dx, dz]; br.sideT = (br.sideT || 0) + .08; return [dx * L, dz * L]; } }
  br.steer = [-wx, -wz]; return [-wx * L * .5, -wz * L * .5]; }
// ---- weapons: by range, with hysteresis, its own ammo; a swap is a short no-fire moment
function botWeapon(B, d) { const br = B.brain; br.wT = (br.wT || 0) - B.dtLast; if (br.wT > 0) return; br.wT = 1.2;
  const a = B.ammo, cur = B.w; let w = 'pistol';
  if (d > BOTB.range.rifle - (cur === 'rifle' ? 3 : 0) && a.rifle > 0 && LONG.rifle) w = 'rifle';
  else if (d < BOTB.range.rifle_auto + 2.5 + (cur === 'rifle_auto' ? 2 : 0) && a.rifle_auto > 0 && LONG.rifle_auto) w = 'rifle_auto';
  if (w !== cur) { B.swapT = .45; B.w = w; } }
// ---- the think + the per-frame drive
function botThink(B, dt) { const I = B.I, br = B.brain, sk = botSk(); B.dtLast = dt; I.fire = false; I.melee = false;
  if (B.down) { I.move.set(0, 0); I.aim = false; br.mx = br.my = 0; return; }
  br.thinkT = (br.thinkT ?? Math.random() * sk.think) - dt;
  if (br.thinkT <= 0) { br.thinkT = sk.think * rand(.8, 1.25); botSense(B, sk); botPlan(B, sk); }
  botLootTake(B); B.swapT = Math.max(0, (B.swapT || 0) - dt);
  const T = br.tgt, st = br.st || 'roam'; let wx = 0, wz = 0, aimP = null;
  // mistakes: now and then a drift of the aim, a late reload, a stall
  br.oopsT = (br.oopsT || 0) - dt; if (br.oopsT <= 0 && Math.random() < sk.oops * dt) { br.oops = ['drift', 'hold', 'stall'][Math.floor(Math.random() * 3)]; br.oopsT = rand(.35, .8); br.oopsA = rand(-.35, .35); }
  if (br.oopsT <= 0) br.oops = null;
  if (st === 'fight' && T) { const dx = T.p.x - B.pos.x, dz = T.p.z - B.pos.z, d = Math.hypot(dx, dz) || 1, tx = dx / d, tz = dz / d;
    botWeapon(B, d); const want = (BOTB.range[B.w] || 10) * sk.close, rad = clamp((d - want) / 4, -1, 1);
    if (sk.flip) botFlipKick(B, sk, T, d, tx, tz, dt);
    br.strT = (br.strT || 0) - dt; if (br.strT <= 0) { br.strT = rand(.35, 1.25) / Math.max(.4, sk.strafe) * (AIMH.calm ? 1.7 : 1); /* (AIM HELP) CALM: fewer flip-flops */ br.str = Math.random() < .5 ? -1 : 1; br.plant = Math.random() < .14; if (B.grounded && d > 5 && Math.random() < sk.hop * (AIMH.calm ? .45 : 1)) I.jump = true; }
    const sm = br.plant ? 0 : br.str * sk.strafe; wx = tx * rad + (-tz) * sm; wz = tz * rad + tx * sm;
    if (d < (B.grounded ? 1.9 : 2.4) && sk.melee && (B.melT || 0) <= 0 && !T.golem) { I.melee = true; if (d > 1.1) { wx = tx; wz = tz; } }
    if (br.fk) { wx = tx; wz = tz; }
    aimP = _bTp.set(T.p.x, T.p.y + T.h, T.p.z); }
  else if (st === 'hunt' && br.goal) { wx = br.goal.x - B.pos.x; wz = br.goal.z - B.pos.z; if (Math.hypot(wx, wz) < 1.5) br.goal = null; if (T && T.mem && T.d < 18) aimP = _bTp.set(T.mem.p.x, T.mem.p.y + T.h, T.mem.p.z); }
  else if (br.goal) { wx = br.goal.x - B.pos.x; wz = br.goal.z - B.pos.z; if (Math.hypot(wx, wz) < 1.2) br.goal = null; if (st === 'retreat' && T && T.vis) aimP = _bTp.set(T.p.x, T.p.y + T.h, T.p.z); }
  if (br.oops === 'stall') wx = wz = 0;
  [wx, wz] = botSteer(B, sk, wx, wz, dt);
  // the stick, slewed like a thumb, in its camera's frame
  const cy = I.camYaw, fx = Math.sin(cy), fz = Math.cos(cy), my = (wx * fx + wz * fz) * sk.speed, mx = (wx * -fz + wz * fx) * sk.speed;
  br.mx = damp(br.mx || 0, mx, sk.stick, dt); br.my = damp(br.my || 0, my, sk.stick, dt); I.move.set(br.mx, br.my);
  botAim(B, sk, dt, aimP, wx, wz); }
function botPlan(B, sk) { const br = B.brain, T = br.tgt, hp = B.hp / HP.max;
  if (T && T.vis) { if (hp < sk.retreat && T.d > 4 && !T.golem && (br.st !== 'retreat' || BOT.t - br.stT < 6)) { if (br.st !== 'retreat') { br.st = 'retreat'; br.stT = BOT.t; br.goal = null; } }
    else br.st = 'fight'; }
  else if (T && T.mem) { br.st = 'hunt'; br.goal = T.mem.p; }
  else if (br.heard) { br.st = 'hunt'; br.goal = br.heard; }
  else br.st = 'roam';
  if (br.st === 'retreat' && !br.goal) { const D = botLootGoal(B); if (D) br.goal = D.m.position; else if (T) { /* away from the threat, toward a spot it cannot see from there */
      const ax = B.pos.x - T.p.x, az = B.pos.z - T.p.z, a0 = Math.atan2(ax, az); for (let k = 0; k < 6; k++) { const a = a0 + rand(-1.3, 1.3), r = rand(5, 10), x = B.pos.x + Math.sin(a) * r, z = B.pos.z + Math.cos(a) * r;
        if (!losClear(_bEye.set(x, B.pos.y + 1.2, z), _bTp.set(T.p.x, T.p.y + 1.2, T.p.z)) || k === 5) { br.goal = new THREE.Vector3(x, B.pos.y, z); break; } } } }
  if (br.st === 'roam') { const D = botLootGoal(B); let mg = null; if (D) { br.st = 'loot'; br.goal = D.m.position; }
    else if (BOT.goalFn && (mg = BOT.goalFn(B))) { br.goal = mg; br.goalT = BOT.t; } /* (12h TERRITORY) the mode's objective: a tile to take */
    else if (BOT.pve && (() => { let g = null, gd = 26; for (const G of golems) if (G.alive && !(G.drop > 0) && G.pos) { const d = G.pos.distanceTo(player.pos); if (d < gd) { gd = d; g = G; } } if (g) { br.goal = g.pos; br.goalT = BOT.t; } return !!g; })()) {} /* CO-OP: after the enemies within ~26 m of her (a leash: it never wanders off) */
    else if (!botHostile(B, BOT.you) && !player.down && (!br.goal || BOT.t - (br.goalT || 0) > 3 || br.goal.distanceTo(player.pos) > 10)) { const a = rand(0, 6.283), r = rand(4, 9); br.goal = new THREE.Vector3(player.pos.x + Math.sin(a) * r, player.pos.y, player.pos.z + Math.cos(a) * r); br.goalT = BOT.t; }
    else if (BOTSN.real && (!br.goal || BOT.t - (br.goalT || 0) > 9)) { const L = typeof spnPoints === 'function' ? spnPoints() : []; const q = L.length ? L[Math.floor(Math.random() * L.length)] : null; br.goal = q ? new THREE.Vector3(q.x + rand(-4, 4), q.y, q.z + rand(-4, 4)) : new THREE.Vector3(B.pos.x + rand(-15, 15), B.pos.y, B.pos.z + rand(-15, 15)); br.goalT = BOT.t; } /* (I) PATROL the arena (it doesn't know where she is) */
    else if (botHostile(B, BOT.you) && (!br.goal || BOT.t - (br.goalT || 0) > 9)) { /* toward the action: near her (or a random hostile), a little off */ const H = BOT.list.filter(Q => Q !== B && botHostile(B, Q)), c = botHostile(B, BOT.you) && !player.down ? player.pos : H.length ? H[Math.floor(Math.random() * H.length)].pos : player.pos;
      const a = rand(0, 6.283), r = rand(3, 14); br.goal = new THREE.Vector3(c.x + Math.sin(a) * r, c.y, c.z + Math.cos(a) * r); br.goalT = BOT.t; } } }
// the AIM: a spring with a capped rate onto ITS aim point (target + lead + an error that tightens), the reaction first; then the trigger
function botAim(B, sk, dt, aimP, wx, wz) { const I = B.I, br = B.brain, T = br.tgt, ex = B.pos.x, ey = B.pos.y + BOTX.eye, ez = B.pos.z; let dyaw, dp, d = 20;
  if (aimP) { const GN = GUNS[B.w] || GUNS.pistol; d = Math.hypot(aimP.x - ex, aimP.z - ez) || 1;
    if (T && T.vis && T.v) { const ft = d / GN.speed * sk.lead; aimP.x += T.v.x * ft; aimP.z += T.v.z * ft; aimP.y += clamp(T.v.y, -8, 8) * ft * .5; }
    br.onT = (br.onT || 0) + dt; const mv = Math.hypot(B.vel.x, B.vel.z) / RUN, tm = T && T.v ? Math.min(1, Math.hypot(T.v.x, T.v.z) / RUN) : 0;
    const err = (sk.errMin + (sk.err0 - sk.errMin) * Math.exp(-br.onT / sk.tighten)) * (1 + .35 * mv + .25 * tm);
    br.ewT = (br.ewT || 0) - dt; if (br.ewT <= 0) { br.ewT = rand(.18, .4); br.ex2 = rand(-1, 1); br.ey2 = rand(-1, 1); }
    br.ex = damp(br.ex || 0, br.ex2 || 0, 6, dt); br.ey = damp(br.ey || 0, br.ey2 || 0, 6, dt);
    dyaw = Math.atan2(aimP.x - ex, aimP.z - ez) + br.ex * err; dp = Math.atan2(aimP.y - ey, d) + br.ey * err * .6; br.aimDist = d;
    if (br.oops === 'drift') dyaw += br.oopsA; I.aim = true; }
  else { I.aim = false; br.onT = 0; const L = Math.hypot(wx, wz); dyaw = L > .1 ? Math.atan2(wx, wz) : I.camYaw; dp = 0; }
  // the spring: rate toward the error, capped, eased (a thumb accelerates) -- it lags a mover and overshoots a hair
  const react = (br.react || 0) > 0; if (react) br.react -= dt; const k = react ? .3 : 1;
  const eY = wrapA(dyaw - I.camYaw), eP = dp - I.aimPitch;
  br.vy = damp(br.vy || 0, clamp(eY * sk.track, -sk.turn, sk.turn) * k, 16, dt); br.vp = damp(br.vp || 0, clamp(eP * sk.track, -sk.turn * .6, sk.turn * .6) * k, 16, dt);
  I.camYaw = wrapA(I.camYaw + br.vy * dt); I.aimPitch = clamp(I.aimPitch + br.vp * dt, -1.2, 1.2);
  // the trigger: sights on its aim point, the reaction over, in a burst, a clear line, not swapping / reloading
  if (!aimP || !T || !T.vis || react || B.swapT > 0 || br.oops === 'hold' || I.melee) { br.burst = Math.min(br.burst || 0, 0); return; }
  br.burst = (br.burst || 0) - dt; if (br.burst < -(br.pauseL || .6)) { br.burst = rand(sk.burst[0], sk.burst[1]); br.pauseL = rand(sk.pause[0], sk.pause[1]); }
  const tol = Math.atan(.5 / d) * sk.disc + .015;
  I.fire = br.burst > 0 && Math.abs(wrapA(dyaw - I.camYaw)) < tol && Math.abs(dp - I.aimPitch) < tol * 1.6 && (B.w === 'pistol' || (B.ammo[B.w] || 0) > 0); }
// ---- the blade-less MELEE: a kick at close range (a hit at .22 s, in front, 2 damage + a shove)
function botMeleeTick(B, dt) { B.melT = (B.melT || 0) - dt; const I = B.I;
  if (I.melee && B.melT <= 0 && !B.down) { const ks = (B.grounded ? ['melee_01', 'melee_02', 'melee_03'] : ['flying_kick', 'melee_01']).filter(k => B.A[k]);
    if (ks.length) botOnce(B, ks[Math.floor(Math.random() * ks.length)], .55); BOT.melN = (BOT.melN || 0) + 1; B.melT = 1.1; B.melHit = .22; sfxSet('whoosh', .3 * clamp(1 - B.pos.distanceTo(player.pos) / 30, 0, 1), .9, 1.1); }
  if (B.melHit > 0) { B.melHit -= dt; if (B.melHit <= 0) { const fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), hx = B.pos.x + fx * .9, hz = B.pos.z + fz * .9, push = _bV.set(fx, 0, fz);
    if (botHostile(B, BOT.you) && !player.down && Math.hypot(player.pos.x - hx, player.pos.z - hz) < 1.1 && Math.abs(player.pos.y - B.pos.y) < 1.4) { if (MELV.block && melDodgeMe()) { botOnce(B, 'hitback', .6); B.melT = 1.6; B.vel.x -= push.x * 6; B.vel.z -= push.z * 6; sfxSet('clang', .5, .6, .7); try { hiveToast('DODGED', 'COUNTER'); } catch (e) {} } /* her dodge mid-blow: it staggers */ else { botHurtPlayer(B, 2 * MELV.dmg, push, 'melee'); sfxSet('mhit', .5, .9, 1.1); } }
    for (const Q of BOT.list) if (Q !== B && botHostile(B, Q) && Math.hypot(Q.pos.x - hx, Q.pos.z - hz) < 1.1 && Math.abs(Q.pos.y - B.pos.y) < 1.4) botHurt(Q, 2, push, B, 'melee', _bV2.set(Q.pos.x, Q.pos.y + 1, Q.pos.z));
    for (const G of golems) if (G.alive && !(G.drop > 0) && G.pos && Math.hypot(G.pos.x - hx, G.pos.z - hz) < 1.2 && Math.abs(G.pos.y - B.pos.y) < 1.6) hurtGolem(G, 2, push.clone(), G.pos.clone()); } } }

// ---- THE LOOP (10_update, after netStep): count, brains, bodies, looks, guns, bullets, tags
function botWant() { if (BOT.match != null) return BOT.match; return NET.on ? 0 : BOT.n; }
function botsTick(dt) { BOT.t = (BOT.t || 0) + dt; hfxTick(dt); const live = !selecting && GF.kind === 'flat' && !!model;
  if (!live) { for (const B of BOT.list) { B.root.visible = false; if (B.tag) B.tag.visible = false; } BOT.hidAll = 1; return; }
  if (BOT.hidAll) { BOT.hidAll = 0; for (const B of BOT.list) if (!B.down) B.root.visible = true; } /* (1086) back in play: shown again (only a respawn used to show them -- a live bot stayed INVISIBLE) */
  const want = botWant(); if (input.firing && BOT.t - (BOT.youNoiseT || 0) > .3) { BOT.youNoiseT = BOT.t; botNoise(player.pos, BOT.you); }
  while (BOT.list.length > want) botFree(BOT.list.pop());
  if (BOT.list.length < want) { const B = botMake(BOT.list.length); if (B) { BOT.list.push(B); botTeams(); } }
  if (BOT.list.length !== BOT.teamN) { BOT.teamN = BOT.list.length; botTeams(); }
  for (const B of BOT.list) {
    if (B.down) { B.down -= dt; if (B.down < .5) { if (!B.goneFx) { B.goneFx = 1; for (let q = 0; q < 14; q++) puff(_bV.set(B.pos.x, B.pos.y + .4, B.pos.z).clone(), new THREE.Vector3(rand(-1.5, 1.5), rand(.5, 2.5), rand(-1.5, 1.5)), rand(.3, .6), .15, .5, 0xffd0f0, 0xff3aa0, true, 1, 2); }
      B.root.scale.setScalar(Math.max(.001, B.down / .5)); } if (B.down <= 0) botSpawn(B); }
    B.grace = Math.max(0, B.grace - dt); B.flashT = Math.max(0, B.flashT - dt);
    if (B.gunKind !== (B.w === 'pistol' ? (PISTOL.glb ? 'pistol' : null) : LONG[B.w] ? B.w : null)) botGunSet(B, B.w);
    if (B.remote) continue; /* its frames come from outside: whoever owns it calls bodyStep */
    (B.think || botThink)(B, dt); if (B.stagT > 0) { B.stagT -= dt; B.I.fire = B.I.melee = false; B.I.move.multiplyScalar(.25); } /* STAGGER (12b onHit) */ if (SPP.brk && B.grace > 0 && B.I.fire && BOT.t - (B.sprT || 0) > .4) B.grace = 0; /* (RESPAWN SHIELD) its first shot drops it */ if (B.mstunT > 0) { B.mstunT -= dt; B.I.fire = B.I.melee = B.I.roll = B.I.jump = B.I.jet = false; B.I.move.set(0, 0); } /* (L) MELEE HITSTUN */
    if (B.kd && B.kd.ph === 'fly' && typeof BR !== 'undefined' && BR.on && !B.down) { const K = B.kd; if (K.brT == null) { K.brT = brFlightT(B.vel.y, B.pos.y - groundUnder(B.pos.x, B.pos.z, B.pos.y + .5)); K.brAt = Math.random() < BR.botChance ? K.brT * (BR.start + Math.random() * (1 - BR.start) * .7) : 1e9; }
      if (K.t >= K.brAt) { B.kd = null; B.jumps = 2; B.vel.y = Math.max(B.vel.y, 3.5); botOnce(B, 'flip', .7); } } /* (1133) BLAST RECOVER: a launched bot sometimes flips out of it */
    if (B.kd) { const K = B.kd, kw = B.rec.def.kd || { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 }; K.t += dt; B.I.fire = B.I.melee = B.I.jump = B.I.jet = false; B.I.move.set(0, 0);
      if (K.ph === 'fly' && B.grounded && K.t > .15) { K.ph = 'up'; K.t = 0; B.vel.x *= .2; B.vel.z *= .2; } else if (K.ph === 'up' && K.t > (K.back ? kw.backTo - kw.backFrom : kw.bellyTo - kw.bellyFrom) / kw.speed) B.kd = null; if (B.down) B.kd = null; } botStep(B, dt); botMeleeTick(B, dt); botAnim(B, dt); botFire(B, dt);
    if (B.jetOn && B.bones.Spine2) { B.bones.Spine2.getWorldPosition(_bV); _bV2.set(-Math.sin(B.yaw), 0, -Math.cos(B.yaw)); _bV.addScaledVector(_bV2, .25).y -= .25;
      puff(_bV.clone(), new THREE.Vector3(rand(-.4, .4), -rand(4, 7), rand(-.4, .4)), rand(.15, .3), .12, .02, 0xbff4ff, 0x3a8cff, true, 1, 2); }
    botTag(B); }
  botBullets(dt); }
// the name tag: its name + an HP bar, red = hostile to her, cyan = her side; hidden by walls (depth-tested: no wallhack)
function botTag(B) { if (!B.tag) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; B.cv = cv;
    B.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, toneMapped: false, depthWrite: false })); B.tag.scale.set(1.2, .3, 1); B.tag.renderOrder = 70; scene.add(B.tag); }
  { const hp = Math.max(0, B.hp), dt = B.dtLast || 1 / 60; if (B.hpTr == null || hp > B.hpTr) { B.hpTr = hp; B.hpTrT = 0; } /* the DAMAGE CHUNK: holds a beat, then catches up */
    if (B.hpTr > hp) { B.hpTrT = (B.hpTrT || 0) + dt; if (B.hpTrT > .35) { B.hpTr = Math.max(hp, B.hpTr - dt * 8); B.tagDirty = 1; } } else B.hpTrT = 0; }
  if (B.tagDirty) { const c = B.cv.getContext('2d'), foe = botHostile(BOT.you, B); c.clearRect(0, 0, 256, 64); c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.lineWidth = 6;
    c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(46, 4, 164, 12); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(48, 6, 160 * Math.max(0, B.hpTr ?? B.hp) / HP.max, 8);
    c.fillStyle = B.hp > HP.max * .3 ? (foe ? '#ff5a6a' : '#5dff9a') : '#ff2a3a'; c.fillRect(48, 6, 160 * Math.max(0, B.hp) / HP.max, 8);
    if (typeof EN !== 'undefined' && EN.on) { c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(46, 15, 164, 6); c.fillStyle = '#ffd27a'; c.fillRect(48, 16, 160 * Math.max(0, B.en ?? EN.max) / EN.max, 4); } /* (12e) its ENERGY under the HP */
    c.strokeStyle = 'rgba(0,0,0,.75)'; c.fillStyle = foe ? '#ff7a66' : '#ffe9c4'; 
    B.tag.material.map.needsUpdate = true; B.tagDirty = 0; }
  B.tag.visible = B.root.visible && !B.down; if (!B.tag.visible) return;
  if (B.bones.Head) { B.bones.Head.getWorldPosition(B.tag.position); B.tag.position.y += BOTX.tagH; } else B.tag.position.copy(B.pos).y += 2.1; }

// ---- THE SHARED FRAME (the online worker's handshake, MULTIPLAYER.md): { move: [x, y], aim: [x, y, z], fire, melee, jump, roll, swap, nade } + jet (held).
// move = the stick (x right, y forward) in the frame of aim's heading; aim = a WORLD direction (its yaw = the camera heading, its rise = the pitch).
// bodyStep(B, frame, dt) runs one bot body from such a frame (move, physics, collision, kick, look, gun) -- what the brain normally feeds it.
// botFrame(B) = the frame its brain made this tick, in that shape (to stream / replay). The local human is NOT stepped here: her body runs in 10 update().
function frameIn(B, F) { const I = B.I; if (!F) return; if (F.aim) { const [x, y, z] = F.aim, h = Math.hypot(x, z); if (h > 1e-4 || Math.abs(y) > 1e-4) { I.camYaw = Math.atan2(x, z); I.aimPitch = Math.atan2(y, h); } }
  I.move.set(F.move ? F.move[0] : 0, F.move ? F.move[1] : 0); I.fire = !!F.fire; I.aim = !!(F.fire || F.aiming); I.melee = !!F.melee; I.jet = !!F.jet; I.roll = !!F.roll; I.nade = !!F.nade;
  if (F.jump) I.jump = true; if (F.swap && (F.swap === 'pistol' || F.swap in GUNS)) { if (B.w !== F.swap) { B.w = F.swap; B.swapT = .45; } } }
function botFrame(B) { const I = B.I, cp = Math.cos(I.aimPitch);
  return { move: [I.move.x, I.move.y], aim: [Math.sin(I.camYaw) * cp, Math.sin(I.aimPitch), Math.cos(I.camYaw) * cp], fire: I.fire, melee: I.melee, jump: I.jump, roll: I.roll, swap: B.w, nade: I.nade, jet: I.jet }; }
function bodyStep(B, F, dt) { if (!B || !B.I) return; frameIn(B, F); B.dtLast = dt; B.swapT = Math.max(0, (B.swapT || 0) - dt); botStep(B, dt); botMeleeTick(B, dt); botAnim(B, dt); botFire(B, dt); botTag(B); }
// a body whose frames come from outside (the net, a replay): its brain is off, bodyStep is called by whoever owns it
function botRemote(B, on) { B.remote = !!on; }

// ---- THE MATCH HOOK (for 11_net / the match code, BOTS.md): n bots on this phone (the host), their teams, and who is whose ally
// botMatch(n, { teams: [t0, t1, ...] (one per bot; the player's own team is youTeam), youTeam }) -- botMatch(null) = back to the perf panel's count
function botMatch(n, o = {}) { BOT.match = n == null ? null : Math.max(0, n | 0); if (o.youTeam != null) BOT.youTeam = o.youTeam; if (BOTDIFF.includes(o.diff)) botDiff(o.diff);
  BOT.teams = o.teams || null; BOT.mpve = n == null ? null : !!o.pve; BOT.spawnFn = n == null ? null : o.spawn || null; botTeams(); }
// STEP 4 -- TEAMS + ZOMBIES. Who is on whose side: the match's teams[] when it gives them; offline the BOT MODE switch -- FREE-FOR-ALL (everyone for
// themselves), TEAMS (you + the first bot(s) vs the rest: 1 bot = a 1v1, 3 bots = a 2v2), CO-OP (every bot on your side, fighting the enemies: the
// ZOMBIES hook -- BOT.pve makes the enemies its targets, seen from 48 m, no player-first bias). Allies never hurt each other (bullets, blade, blasts),
// share what they see (TEAM INTEL: a callout -- the others remember it for 2 s), and with no one to fight they ESCORT you (4-9 m off).
const BOTMODES = ['ffa', 'teams', 'coop'], BOTMODE_NAME = { ffa: 'FREE-FOR-ALL', teams: 'TEAMS (you + bot vs bots)', coop: 'CO-OP (bots with you vs enemies)' };
try { const m = localStorage.getItem('santa.botmode'); if (BOTMODES.includes(m)) BOT.mode = m; } catch (e) {} BOT.mode = BOT.mode || 'ffa';
BOT.intel = new Map();
function botIntel(team) { let m = BOT.intel.get(team); if (!m) BOT.intel.set(team, m = new Map()); return m; }
function botTeamOf(i, n) { if (BOT.teams && BOT.teams[i] != null) return BOT.teams[i]; const Y = BOT.youTeam;
  if (BOT.match == null && BOT.mode === 'coop') return Y;
  if (BOT.match == null && BOT.mode === 'teams') { const allies = n <= 1 ? 0 : Math.floor((n + 1) / 2) - 1; return i < allies ? Y : Y + 100; }
  return Y + 1 + i; }
function botTeams() { const n = BOT.list.length; BOT.pve = BOT.mpve != null ? BOT.mpve : BOT.match == null && BOT.mode === 'coop';
  for (const B of BOT.list) { const t = botTeamOf(B.i, n); if (B.team !== t) { B.team = t; B.tagDirty = 1; B.brain.tgt = null; } } }
function botMode(m) { if (!BOTMODES.includes(m)) return; BOT.mode = m; try { localStorage.setItem('santa.botmode', m); } catch (e) {} botTeams(); if (BOT.lblM) BOT.lblM(); }
// for the enemy / zombie code: every bot body alive (to chase + hurt them like her: botHurt(B, dmg, dir, null, 'melee'))
function botBodies() { return BOT.list.filter(B => !B.down && B.root.visible); }
function botDiff(d) { if (!BOTDIFF.includes(d)) return; BOT.diff = d; try { localStorage.setItem('santa.botdiff', d); } catch (e) {} if (BOT.lblD) BOT.lblD(); }
function botStatus() { if (!BOT.list.length) return ''; return 'BOTS ' + BOT.list.length + ' ' + (BOT.match != null ? 'MATCH' : BOTMODE_NAME[BOT.mode].split(' (')[0]) + ' (' + BOTDIFF_NAME[BOT.diff] + ') · YOU ' + BOT.youK + ':' + BOT.youD + ' · ' + BOT.list.map(B => B.name + ' ' + B.k + ':' + B.d).join(' · ') + (BOT.err ? ' · ERR ' + BOT.err : ''); }

// ---- THE PERF PANEL (last: everything it reads is declared above): BOTS 0 / 1 / 3 (offline, free-for-all against you) + the score chip
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'), chip = BOT.chip = document.createElement('div');
    chip.style.cssText = 'font:700 10px/1.35 monospace;color:#ff9ab0;background:rgba(40,0,20,.55);border:1px solid rgba(255,120,160,.4);border-radius:7px;padding:5px 8px;display:none;white-space:normal';
    const lbl = () => b.textContent = 'BOTS: ' + BOT.n + (BOT.n ? ' (free-for-all vs you, offline)' : ' (tap = 1 / 3)'); lbl(); row.appendChild(b);
    const bd = document.createElement('button'); BOT.lblD = () => bd.textContent = 'BOT SKILL: ' + BOTDIFF_NAME[BOT.diff] + ' (tap = next)'; BOT.lblD(); row.appendChild(bd); row.appendChild(chip);
    bd.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); botDiff(BOTDIFF[(BOTDIFF.indexOf(BOT.diff) + 1) % BOTDIFF.length]); });
    const bm = document.createElement('button'); BOT.lblM = () => bm.textContent = 'BOT MODE: ' + BOTMODE_NAME[BOT.mode] + ' (tap = next)'; BOT.lblM(); row.insertBefore(bm, chip);
    bm.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); botMode(BOTMODES[(BOTMODES.indexOf(BOT.mode) + 1) % BOTMODES.length]); });
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BOT.n = BOT.n === 0 ? 1 : BOT.n === 1 ? 3 : 0; if (!BOT.n) { BOT.youK = BOT.youD = 0; }
      try { localStorage.setItem('santa.bots', String(BOT.n)); } catch (er) {} lbl(); });
    setInterval(() => { const t = botStatus(); chip.style.display = t ? 'block' : 'none'; if (chip.textContent !== t) chip.textContent = t; }, 500); } }
if (window.JAX) Object.assign(window.JAX, { BOT, botMatch, botsTick, botMode, botDiff, botBodies, bodyStep, botFrame, botRemote, botHurt }); /* debug handles */
/* (build 742) the AIM TARGETS (09 aimRegister): hostile bot players are tier 1, like the enemies */
setTimeout(() => aimRegister(1, 'bots', add => { for (const B of BOT.list) if (!B.down && B.root.visible && botHostile(BOT.you, B)) add(() => aimLead(new THREE.Vector3(B.pos.x, B.pos.y + .9, B.pos.z), B.grounded ? 0 : B.vel.y), .5, B); }), 0);
// ---------------------------------------------------------------- AIM HELP vs heroes (Colin, Dec 6: "aiming at fast jumping targets is tough"). THE AIM RULE HOLDS: the
// assist is UP / DOWN only (09 aimPri), never a horizontal lock. Three gentle helps, each on a switch (perf PLAYER & MOVES):
//  * HERO HIT SIZE x AIMH.size: the hit volume of a hero (a puppet: 11 NETVS.r, a bot: BOTX.r) is a little wider (base .45 m).
//  * AIR LEAD: a hero in the AIR is aimed where it will be when the shot gets there -- its vertical speed x the shot's flight time (and gravity), on the
//    PITCH only. And other PLAYERS (versus puppets) now join the vertical assist's tier 1 like the bots (they were never in it).
//  * CALM BOTS: a bot hops ~half as often and switches its strafe direction ~1.7x less often (still dodges, less erratic).
const AIMH = { win: .12, vmax: 12, cap: 1.5, last: 0, size: 1.3, lead: true, calm: true, r0: { net: NETVS.r, bot: BOTX.r } };
try { const o = JSON.parse(localStorage.getItem('santa.aimh') || 'null'); if (o) { if (o.size >= 1 && o.size <= 2) AIMH.size = +o.size; if (o.lead != null) AIMH.lead = !!o.lead; if (o.calm != null) AIMH.calm = !!o.calm; } } catch (e) {}
function aimhApply() { NETVS.r = AIMH.r0.net * AIMH.size; BOTX.r = AIMH.r0.bot * AIMH.size; } aimhApply();
/* (1129, his: "in the air shooting DOWN, every time the crosshair went over the OTHER PLAYER the gun tilted UP, away from him"): the lead was the puppet's vy from its
   LAST TWO net samples, timed by their ARRIVAL (performance.now) -- packets arrive bunched, a few ms apart, so 2 cm of jitter read as ~10 m/s and the aim point
   jumped metres up (or down). Now the speed is measured over >= AIMH.win s of samples and clamped (AIMH.vmax), the lead is capped (AIMH.cap m) and the
   ballistic drop only applies to a hero that is clearly FALLING (vy < -3: a hovering jetpacker is not a falling body). AIMH.last = the last lead (debug). */
function aimLead(p, vy) { AIMH.last = 0; if (!AIMH.lead || Math.abs(vy) < .5) return p; vy = clamp(vy, -AIMH.vmax, AIMH.vmax); const GN = (typeof weapon === 'function' && GUNS[weapon()]) || GUNS.pistol, t = Math.min(.6, p.distanceTo(player.pos) / Math.max(20, GN.speed || 70));
  const dy = clamp(vy * t - (vy < -3 ? 9.8 * .5 * t * t : 0), -AIMH.cap, AIMH.cap); AIMH.last = dy; p.y += dy; return p; }
function aimPupVy(P) { const b = P.buf, n = b.length; if (n < 2) return 0; const c = b[n - 1]; let a = null; for (let i = n - 2; i >= 0; i--) { if ((c.t - b[i].t) / 1000 >= AIMH.win) { a = b[i]; break; } } if (!a) return 0; const dt = (c.t - a.t) / 1000; return dt > .05 ? clamp((c.P[1] - a.P[1]) / dt, -AIMH.vmax, AIMH.vmax) : 0; } /* (1129) over >= AIMH.win s, never two bunched packets */
setTimeout(() => aimRegister(1, 'players', add => { if (!NET.on || !NET.vs) return; for (const id of netHumanIds()) { const P = NET.peers[id]; if (!P.model || !P.model.visible || P.dn || netMate(id)) continue; const M = P.model.position; add(() => aimLead(new THREE.Vector3(M.x, M.y + .9, M.z), aimPupVy(P)), .5, P); } }), 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.aimh', JSON.stringify({ size: AIMH.size, lead: AIMH.lead, calm: AIMH.calm })); } catch (e) {} };
  for (const [k, on, off] of [['lead', 'AIR LEAD ON (aim where a jumping hero will be, up / down only)', 'AIR LEAD OFF'], ['calm', 'CALM BOTS ON (fewer hops + strafe flips)', 'CALM BOTS OFF (wild)']]) { const b = document.createElement('button'), lb = () => b.textContent = AIMH[k] ? on : off; lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIMH[k] = !AIMH[k]; lb(); save(); }); perfRow('PLAYER & MOVES', b); }
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
  inp.type = 'range'; inp.min = 1; inp.max = 2; inp.step = .05; inp.value = AIMH.size; inp.style.flex = '1'; const l = () => t.textContent = 'HERO HIT SIZE x' + AIMH.size.toFixed(2); l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', () => { AIMH.size = +inp.value; aimhApply(); l(); save(); }); r.append(t, inp); perfRow('PLAYER & MOVES', r); }, 0);
// debug handles (headless checks): the bots, a kill as if she landed it, one put in front of her
setTimeout(() => { if (window.JAX) window.JAX.aimh = { AIMH, aimPupVy, aimLead }; if (window.JAX) window.JAX.bots = { list: () => BOT.list.map(B => ({ i: B.i, hp: B.hp, down: B.down, vis: B.root.visible })), tank: (i = 0) => { const B = BOT.list[i]; if (B) { B.hp = 1e6; B.grace = 0; } return !!B; }, koMe: () => { const P = player; P.hp = 0; P.hitN = (P.hitN || 0) + 1; P.hitDmg = 99; P.netHit = 1; P.grace = 0; return true; }, me: () => { const P = player; return { pos: P.pos.toArray().map(v => +v.toFixed(1)), yaw: +P.yaw.toFixed(2), grace: +(P.grace || 0).toFixed(2), spp: P.spp || 0, down: P.down || 0, readyT: +(P.readyT || 0).toFixed(2) }; }, heroes: () => heroBodies().length, slam: () => { slamImpact(player.pos.clone(), 3); return BOT.list.map(B => B.hp); }, near: (i = 0, d = 1.2) => { const B = BOT.list[i], P = player; if (!B) return false; B.pos.set(P.pos.x + d, P.pos.y, P.pos.z); B.vel.set(0, 0, 0); B.grace = 0; return true; }, hurt: (i = 0, d = 2) => { const B = BOT.list[i]; if (B) botHurt(B, d, new THREE.Vector3(0, 0, 1), BOT.you, 'bullet'); return B ? B.hp : null; }, kill: (i = 0) => { const B = BOT.list[i]; if (B && !B.down) botDie(B, BOT.you); return !!B; },
  front: (i = 0, d = 4) => { const B = BOT.list[i], P = player; if (!B) return false; const f = new THREE.Vector3(P.pos.x - camera.position.x, 0, P.pos.z - camera.position.z).normalize(), sx = -f.z * 1.4, sz = f.x * 1.4; B.pos.set(P.pos.x + f.x * d + sx, P.pos.y, P.pos.z + f.z * d + sz); /* ahead of her as the CAMERA sees it, a little to the side */ B.vel.set(0, 0, 0); return true; } }; }, 0);

// ---------------------------------------------------------------- BODY MOVES vs HEROES (Colin, Dec 6: "do the MELEE and the slam and the rising rocket and the slide tackle all hurt
// the other bot player characters? ... it didn't seem like it was doing anything"). AUDIT: the AIR SLAM (09 slamImpact), the SLIDE TACKLE (09 slideTackle) and the
// RISING ROCKET (05g rktRise) only walked `golems` -- heroes (bots, other players) were never in them. The melee sweep did reach heroes (botMelee / netPupMelee)
// but the melee LOCK-ON / lunge only looked at enemies, so against a hero the swing never steered onto them. Now: every hostile hero is a body these moves walk
// (heroBodies) and a hit lands through the real paths -- a bot: botHurt (its damage, knockback, KO + kill credit, the armor thud / chunks); another player: netHit
// (the hit event to their phone: their damage + knockback + KO, the 'ko' credit back to you; the hit marker here) -- and heroes join melTargets for the lock-on.
function heroBodies() { const L = []; for (const B of BOT.list) if (!B.down && B.root.visible && botHostile(BOT.you, B)) L.push({ B, p: B.pos, ref: B });
  if (NET.on && NET.vs) for (const id of netHumanIds()) { const P = NET.peers[id]; if (P.model && P.model.visible && !P.dn && !netMate(id)) L.push({ P, p: P.model.position, ref: P }); } return L; }
function heroHurt(H, dmg, dir, kind, launch = 0) { const at = new THREE.Vector3(H.p.x, H.p.y + .9, H.p.z); dmg *= MELV.dmg; if (H.B && MELV.block && melDodgeBot(H.B)) { melCountered(H.B); return false; } /* MELEE IS STRONG + the dodge counter */
  if (H.B) { const ok = botHurt(H.B, dmg, dir, BOT.you, kind, at); if (launch && H.B.vel) { H.B.vel.y = Math.max(H.B.vel.y, launch); H.B.grounded = false; } return ok !== false; } /* (botHurt plays the hit feedback itself) */
  if (H.P) { netHit(H.P, kind, dmg, dir); return true; } return false; }
// ---------------------------------------------------------------- VERSUS AIM ASSIST + TIME-TO-KILL (Colin, Dec 6: "against a bot running and jumping nonstop, ~3 m face to face, I can
// barely hit it... a few hits from some guns don't kill... online has to be fun too"). AN EXPLICIT EXCEPTION TO THE VERTICAL-ONLY AIM RULE: against HEROES (other
// players, bots) the assist bends the shot HORIZONTALLY too. PvE robots keep the vertical-only assist (09 aimPri; this only ever picks a hero).
//  * THE CONE: a hero whose centre is within the cone of the shot (VSA.near deg at 3 m, narrowing to VSA.cone deg by 12 m, never under 60% of it) is the pick
//    (the most centred). The shot bends toward where it WILL be (its velocity x the flight time; gravity if airborne) by VSA.str (1 = dead on).
//    "First come first serve": close, it's hard to miss; far, most shots land.
//  * THE COUNTERPLAY IS MOVES: a hero that flips, rolls, slides or starts a wall run is out of the assist for VSA.dodge s (theirs and hers: the bots aim
//    with the same rules at her, and her own dodges break their lock).
//  * TIME TO KILL: hero health is 10. Bullet damage on heroes is x VSA.dmg (2): pistol 10 -> 5 body hits, rifle 5 -> 3, auto rifle 20 -> 10 (but ~12 / s),
//    uzi 27 -> 14 (~13 / s), shotgun 2 -> 1 full blast at point blank, MG 19 -> 10 (~18 / s). Bots' bullets on her are scaled the same.
// Perf PLAYER & MOVES: VS AIM ASSIST, ASSIST CONE, ASSIST STRENGTH, DODGE BREAK, VS DAMAGE x.
const VSA = { on: true, near: 22, cone: 12, str: .85, dodge: .4, dmg: 2 };
try { const o = JSON.parse(localStorage.getItem('santa.vsa') || 'null'); if (o) for (const k of ['on', 'near', 'cone', 'str', 'dodge', 'dmg', 'home']) if (o[k] != null) VSA[k] = o[k]; } catch (e) {}
const _vaT = new THREE.Vector3(), _vaD = new THREE.Vector3(), _vaP = new THREE.Vector3();
VSA.home = 260; /* deg / s: her bullet STEERS toward the hero it was bent to, in flight (a lead guess alone misses a bot that flips its strafe) */
function vsaDodging(o) { return o && o.vsaDodgeT && performance.now() < o.vsaDodgeT; }
// every frame: who is mid-dodge (her: roll / flip / slide / wall run; a bot: its flip / roll once, its wall run)
function vsaTick() { const now = performance.now(), P = player, ms = VSA.dodge * 1000; if (window.JAX && window.JAX.vsa && window.JAX.vsa.tracking) window.JAX.vsa.track();
  if (P.rollT > 0 || P.aflip || P.slideT > 0 || P.wr || P.bd) P.vsaDodgeT = now + ms;
  for (const B of BOT.list) if (B.wr || (B.once && /flip|roll|dodge|slide/.test(B.once))) B.vsaDodgeT = now + ms; }
// the targets a shot from `who` (null = her, else a bot) may be bent to: { c: centre, v: velocity, air, dodge }
function vsaTargets(who) { const L = [];
  if (!who) { for (const H of heroBodies()) { const c = new THREE.Vector3(H.p.x, H.p.y + .95, H.p.z);
      if (H.B) { const B = H.B; L.push({ c, v: B.vel, air: !B.grounded, dodge: vsaDodging(B), pt: () => _vaP.set(B.pos.x, B.pos.y + .95, B.pos.z), gone: () => B.down || !B.root.visible || vsaDodging(B) }); } else { const vy = aimPupVy(H.P), b = H.P.buf, n = b.length, v = new THREE.Vector3(); if (n > 1) { const a = b[n - 2], d = b[n - 1], dt = Math.max(.01, (d.t - a.t) / 1000); v.set((d.P[0] - a.P[0]) / dt, vy, (d.P[2] - a.P[2]) / dt); } const P2 = H.P; L.push({ c, v, air: Math.abs(vy) > 1, dodge: false, pt: () => _vaP.set(P2.model.position.x, P2.model.position.y + .95, P2.model.position.z), gone: () => !P2.model || !P2.model.visible || P2.dn }); } } }
  else { const P = player; if (!selecting && !P.down && botHostile(who, BOT.you)) L.push({ c: new THREE.Vector3(P.pos.x, P.pos.y + .95, P.pos.z), v: P.vel, air: !P.grounded, dodge: vsaDodging(P) });
    for (const B of BOT.list) if (B !== who && !B.down && B.root.visible && botHostile(who, B)) L.push({ c: new THREE.Vector3(B.pos.x, B.pos.y + .95, B.pos.z), v: B.vel, air: !B.grounded, dodge: vsaDodging(B) }); }
  return L; }
// bend `dir` (in place) toward the best hero in the cone; returns the pick or null
function vsaBend(from, dir, speed, who, gk = 1) { if (!VSA.on || !(gk > 0)) return null; let best = null, bs = 1e9; /* gk: the gun's own assist factor (09 gunAssistK: pistol 1 ... MG .5, sniper .3 hip / 0 scoped, rockets 0) */
  for (const T of vsaTargets(who)) { if (T.dodge) continue; _vaT.subVectors(T.c, from); const d = _vaT.length(); if (d < .4 || d > 48) continue;
    const ang = Math.acos(clamp(_vaT.dot(dir) / d, -1, 1)) * 57.3, cone = clamp(VSA.near - (d - 3) * (VSA.near - VSA.cone) / 9, VSA.cone * .6, VSA.near); if (ang > cone) continue;
    const s = d + (ang / cone) * 1.5; if (s < bs) { bs = s; best = { T, d }; } } /* (AIM tie-break) the CLOSEST hero in the cone wins; the angle a small tie-break */
  if (!best) return null; const { T, d } = best, t = Math.min(.8, d / Math.max(20, speed)); _vaT.copy(T.c).addScaledVector(T.v, t); if (T.air) _vaT.y -= 9.8 * .5 * t * t;
  _vaD.subVectors(_vaT, from).normalize(); dir.lerp(_vaD, VSA.str * Math.min(1, gk)).normalize(); best.gk = gk; return best; }
// a bullet in flight, bent to a hero: turn its velocity toward the hero's centre now, at most VSA.home deg / s, while the hero is ahead (< 40 deg off) and not dodging
function vsaHome(U, dt) { const T = U.vsa; if (!T || !T.pt || T.gone()) { U.vsa = null; return; } const c = T.pt(), p = U.m.position; _vaD.subVectors(c, p); const d = _vaD.length(); if (d < .2) return;
  const sp = U.v.length(), cosA = _vaD.dot(U.v) / (d * sp); if (cosA < Math.cos(40 / 57.3)) { U.vsa = null; return; } const a = Math.acos(clamp(cosA, -1, 1)), mx = VSA.home * (U.vsaK ?? 1) / 57.3 * dt; /* x the gun's assist factor */ if (a < 1e-4) return;
  _vaT.copy(U.v).normalize(); _vaD.normalize(); const k = Math.min(1, mx / a); _vaT.lerp(_vaD, k).normalize(); U.v.copy(_vaT).multiplyScalar(sp); U.m.lookAt(_vaP.copy(p).add(U.v)); }
// her shot (09 fireBullet calls it): not while a bot is the shooter (bots aim in botFire)
function vsaShot(from, dir, GN) { if (BOT.shooter) return null; let gk = 1; try { gk = typeof gunAssistK === 'function' ? gunAssistK() : (GN && GN.assistK != null ? GN.assistK : 1); } catch (e) {} return vsaBend(from, dir, (GN && GN.speed || 70) * (typeof BSPD !== 'undefined' ? BSPD.mult : 1), null, gk); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.vsa', JSON.stringify(VSA)); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'VS AIM ASSIST: ' + (VSA.on ? 'ON (heroes: horizontal too)' : 'OFF (vertical only)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VSA.on = !VSA.on; lb(); save(); }); perfRow('PLAYER & MOVES', b);
  for (const [lab, k, lo, hi, st, u] of [['ASSIST CONE (3 m)', 'near', 5, 40, 1, ' deg'], ['ASSIST CONE (12 m+)', 'cone', 3, 25, 1, ' deg'], ['ASSIST STRENGTH', 'str', 0, 1, .05, ''], ['DODGE BREAK', 'dodge', 0, 1.2, .05, ' s'], ['BULLET STEER', 'home', 0, 600, 20, ' deg/s'], ['VS DAMAGE', 'dmg', .5, 4, .25, ' x']]) {
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
    inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = st; inp.value = VSA[k]; inp.style.flex = '1'; const l = () => t.textContent = lab + ' ' + VSA[k] + u; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
    inp.addEventListener('input', () => { VSA[k] = +inp.value; l(); save(); }); r.append(t, inp); perfRow('PLAYER & MOVES', r); }
  if (window.JAX) window.JAX.vsa = { VSA, // the measurement (headless): her shot from her shoulder at bot i as a human would aim it (where it was lagMs ago + jitter deg), through the real fireBullet
    shoot: (i = 0, lagMs = 200, jit = 2.5) => { const B = BOT.list[i], P = player; if (!B) return null; const h = B.hist || [], now = clock; let p = B.pos; for (let k = h.length - 1; k >= 0; k--) if ((now - h[k][0]) * 1000 >= lagMs) { p = h[k][1]; break; } /* lag in GAME time */
      const from = new THREE.Vector3(P.pos.x, P.pos.y + 1.4, P.pos.z), dir = new THREE.Vector3(p.x, p.y + .95, p.z).sub(from).normalize(), j = jit / 57.3; dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), rand(-j, j)); dir.y += rand(-j, j) * .6; dir.normalize(); fireBullet(from, dir, GUNS.pistol); return true; },
    track: () => { const now = clock; for (const B of BOT.list) { (B.hist || (B.hist = [])).push([now, B.pos.clone()]); while (B.hist.length > 90) B.hist.shift(); } } }; }, 0);
// ---------------------------------------------------------------- BODY CULL (frame-rate pass, his versus match: "the phone heats up and it slows down mid-match").
// Every bot and online puppet is a skeleton clone drawn with frustumCulled = false (a skinned mesh's own bounds lag its pose), so a body behind the camera
// or round a corner still cost its ~10-25 draws, its skinning and its shadow-pass draws, + its 8 armour plates (2 draws each). Now, just before the
// render, each body's sphere (its middle, r 2 m -- + 3 m with shadows on, so a shadow reaching into view keeps its caster) is tested against the
// camera's frustum: outside = every mesh under it moves to an empty layer (no camera, no shadow camera draws it; nothing else changes -- it still moves,
// animates, fights, gets hit). Back in view = its layers put back. Perf PERFORMANCE: BODY CULL ON / OFF (santa.bodycull); JAX.bodyCull: culled / tested.
const BCULL = { on: (() => { try { return localStorage.getItem('santa.bodycull') !== '0'; } catch (e) { return true; } })(), r: 2, rSh: 3, fr: new THREE.Frustum(), pm: new THREE.Matrix4(), s: new THREE.Sphere(), n: 0, t: 0 };
function bodyCullSet(root, out) { if (!!root.userData.bcOut === out) return; root.userData.bcOut = out;
  root.traverse(o => { if (!o.isMesh && !o.isLine && !o.isPoints) return; const u = o.userData; if (out) { if (u.bcL === undefined) u.bcL = o.layers.mask; o.layers.mask = 0; } else if (u.bcL !== undefined) { o.layers.mask = u.bcL; delete u.bcL; } }); }
function bodyCullOne(root, x, y, z) { if (!root) return; if (!BCULL.on) { bodyCullSet(root, false); return; } BCULL.t++;
  BCULL.s.center.set(x, y + .9, z); BCULL.s.radius = BCULL.r + (renderer.shadowMap.enabled ? BCULL.rSh : 0); const out = !BCULL.fr.intersectsSphere(BCULL.s); if (out) BCULL.n++; bodyCullSet(root, out); }
function bodyCull() { BCULL.n = BCULL.t = 0; if (selecting) return; camera.updateMatrixWorld(); BCULL.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); BCULL.fr.setFromProjectionMatrix(BCULL.pm);
  for (const B of BOT.list) if (B.root && B.root.visible) bodyCullOne(B.root, B.pos.x, B.pos.y, B.pos.z);
  if (NET.on) for (const id in NET.peers) { const P = NET.peers[id], m = P.model; if (m && m.visible) bodyCullOne(m, m.position.x, m.position.y, m.position.z); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BODY CULL: ' + (BCULL.on ? 'ON (bots / players off-screen are not drawn)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BCULL.on = !BCULL.on; lb(); try { localStorage.setItem('santa.bodycull', BCULL.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
if (window.JAX) window.JAX.bodyCull = () => ({ on: BCULL.on, culled: BCULL.n, tested: BCULL.t });
/* ---------------------------------------------------------------- HIDDEN LIVE BODIES (1086, Colin: "I encountered a bot that was INVISIBLE. I killed it and it
   was still invisible"). A FAILSAFE over every hide (the KO burst, the respawn blink, the body cull, the not-in-play hide, a puppet waiting on its warm):
   4x a second each LIVE bot / puppet is checked -- root shown, at least one skinned mesh shown (with its parents), on a drawn layer unless the body cull has it
   off screen. Wrong for more than HLB.grace s = put right: the root shown, the cull undone, each mesh's visibility copied from its hero's own model (the
   clone mirrors it) and its layers back. Perf DEBUG: HIDDEN LIVE BODIES (now / fixed / the last one, why). JAX.hlb. */
const HLB = { n: 0, fixed: 0, last: '', t: 0, grace: 1 };
function hlbSkins(root) { const L = []; root.traverse(o => { if ((o.isSkinnedMesh || o.isMesh) && !o.userData.xray && !o.userData.shl && !o.userData.rsh) L.push(o); }); return L; }
function hlbWhy(root) { if (!root.visible) return 'root hidden'; let sk = 0, vis = 0, lay = 0;
  root.traverse(o => { if (!o.isSkinnedMesh || o.userData.xray || o.userData.shl) return; sk++; let v = o.visible, q = o.parent; while (v && q && q !== root) { v = q.visible; q = q.parent; } if (v) { vis++; if (o.layers.mask) lay++; } });
  if (!sk) return null; if (!vis) return 'every skin mesh hidden'; if (!lay && !root.userData.bcOut) return 'skin on no layer'; return null; }
function hlbFix(root, src) { root.visible = true; if (root.userData.bcOut) bodyCullSet(root, false);
  const A = hlbSkins(root), S = src ? hlbSkins(src) : null, mirror = S && S.length === A.length, ko = new Set(NET.koHid || []);
  A.forEach((o, i) => { const want = mirror ? visIntended(S[i], ko) : o.isSkinnedMesh ? true : o.visible; delete o.userData.sppV; o.visible = want; if (o.isSkinnedMesh) { let q = o.parent; while (q && q !== root) { q.visible = true; q = q.parent; } }
    if (!o.layers.mask) { o.layers.mask = o.userData.bcL || 1; delete o.userData.bcL; } }); }
function hlbTick(dt) { HLB.t += dt; if (HLB.t < .25) return; HLB.t = 0; if (selecting || GF.kind !== 'flat') return; const now = performance.now(); let n = 0;
  const one = (key, H, root, src, alive) => { if (!alive || !root || !root.parent) { H.hlbT = 0; return; } const why = hlbWhy(root); if (!why) { H.hlbT = 0; return; }
    n++; if (!H.hlbT) H.hlbT = now; else if (now - H.hlbT > HLB.grace * 1000) { try { hlbFix(root, src); } catch (e) {} HLB.fixed++; HLB.last = key + ': ' + why; H.hlbT = 0; console.warn('[hlb] put right', key, why); } };
  for (const B of BOT.list) one('bot ' + B.name, B, B.root, B.rec && B.rec.scene, !B.down && B.hp > 0);
  if (NET.on) for (const id in NET.peers) { const P = NET.peers[id], fresh = now - (P.lastT || 0) < 1500 && !P.hid && !P.dn && P.c;
    if (fresh && !P.model) { n++; continue; } /* still loading / warming: 11 netPuppet draws it unwarmed after 1 s */
    if (P.model) one('puppet ' + (P.nm || P.name || id), P, P.model, RECS[P.c] && RECS[P.c].scene, fresh && P.model.visible); }
  HLB.n = n; }
setTimeout(() => { if (window.JAX) window.JAX.hlb = { HLB, list: () => BOT.list, why: () => BOT.list.map(B => hlbWhy(B.root)) };
  if (typeof perfRow !== 'function') return; const d = document.createElement('div'); d.style.cssText = 'color:#cff;font:800 10px system-ui,sans-serif;padding:2px 0;white-space:normal'; perfRow('DEBUG', d);
  setInterval(() => { if (d.offsetParent) d.innerHTML = 'HIDDEN LIVE BODIES: <b>' + HLB.n + '</b> now &middot; ' + HLB.fixed + ' put right' + (HLB.last ? ' (last: ' + HLB.last.replace(/[<>&]/g, '') + ')' : ''); }, 500); }, 0);

// ---------------------------------------------------------------- MELEE IS STRONG IN VERSUS (Colin, Dec 6: "I want people to USE melee... more powerful than gun shots up close... and a way
// to BLOCK / counter them"). Every melee / body move on a HERO hits x MELV.dmg (1.5): the flick chain 2 + 2 + 3 -> 3 + 3 + 4.5 = a kill on a 10-health hero; a clean slam
// 4.5-9; the slide tackle 4.5; the rising rocket 3-6. (Guns at x2 VSA.dmg: the pistol takes 5 hits.) THE COUNTER: a hero that is MID-DODGE when the blow lands -- a
// flip, a roll, an air dodge (hers: P.rollT / P.aflip / P.bd; a bot: its flip / roll move) -- takes NOTHING, and the attacker STAGGERS (knocked back, no melee for
// MELV.stag s, a "COUNTERED" flash). Online: the victim's phone judges it (11 netHurt) and tells the attacker ('mpar'). Perf PLAYER & MOVES: VS MELEE DMG x, MELEE BLOCK.
const MELV = { dmg: 1.5, block: true, stag: .6 };
try { const o = JSON.parse(localStorage.getItem('santa.melv') || 'null'); if (o) { if (o.dmg >= .5 && o.dmg <= 4) MELV.dmg = +o.dmg; if (o.block != null) MELV.block = !!o.block; } } catch (e) {}
function melDodgeMe() { const P = player; return !!(P.rollT > 0 || P.aflip || P.bd); }
function melDodgeBot(B) { return !!(B.once && /flip|roll|dodge/.test(B.once)); }
// she got countered: knocked back from `from`, no melee for a beat
function melStagger(from) { const P = player; P.melLockT = clock + MELV.stag; if (from) { const dx = P.pos.x - from.x, dz = P.pos.z - from.z, l = Math.hypot(dx, dz) || 1; P.vel.x += dx / l * 7; P.vel.z += dz / l * 7; P.vel.y = Math.max(P.vel.y, 3); P.grounded = false; }
  shk('melee', .25); sfxSet('clang', .6, .5, .6); try { hiveToast('COUNTERED', ''); } catch (e) {} haptic(40); }
function melCountered(B) { if (!B) return; for (let q = 0; q < 10; q++) spark(_bV.set(B.pos.x, B.pos.y + 1, B.pos.z).clone(), new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.25, .45), rand(.2, .35), 8 + (q % 4), [1.2, 2.2, 2.6], { drag: 2 }); melStagger(B.pos); }
// ---------------------------------------------------------------- (L) MELEE THAT DOMINATES UP CLOSE (Colin, Dec 6: "up close you should be incentivized to use
// your swipes... string attacks... if they get in your clutches you should be able to swipe and really mess them up in 2-3 hits and send them flying").
//  * THE MAGNET (09b melAim): within VSM.r m (x MELEE ASSIST STRENGTH) and VSM.cone rad of her heading, every swipe -- the flick chain AND the saber -- snaps
//    onto the nearest hero (bot / versus player) or robot and LUNGES onto it (VSM.str = the share of the gap closed; 1 = she arrives on it). The string's
//    target stays the pick while the string lives (VSM.win s).
//  * THE STRING: each hit on the same hero within VSM.win s counts; a hit = VSM.dmg (hero HP is 10) and VSM.stun s of HITSTUN (no stick, no gun, no dodge --
//    and no counter: the dodge only beats the FIRST blow) with a small shove, so the next swipe connects. The VSM.links-th hit (or a chain finisher, or the
//    hit that kills) is the FINAL: x VSM.fin damage and a LAUNCH (VSM.launch m/s out, VSM.up up, the knockdown flight) -- off a wall it BOUNCES.
//    4 + 4 + 6 = 14: three hits kill from full, two when the second is a finisher.
//  * ONLINE: the attacker sends the hit with st (hitstun) / ln (launch); the victim's phone applies it (11 netHurt); a host bot takes it the same (netBotHit).
// (Colin, Dec 6: "this game is pretty much just finding somebody and shooting in their direction because of auto aim, so we really need to make melee something
// you'd actually use up close") MELEE WORTH IT: a hit = 5 (two hits kill a 10 HP hero -- the 2nd is the kill, so it LAUNCHES; point blank the pistol needs
// 5 hits, the rifle 3), a real HIT-STOP on every blow (VSM.hs s, VSM.hsL on the launch) and a harder launch (VSM.launch). Perf: VS MELEE DMG, MELEE HITSTOP,
// MELEE LAUNCH (+ the magnet range / cone / strength: the gap-close from up to 4.5 m).
const VSM = { on: true, r: 4.5, cone: 1.2, str: 1, stun: .7, dmg: 5, fin: 1.5, links: 3, win: 1.2, launch: 18, up: 9, bounce: true, hs: .07, hsL: .14, S: new Map(), lastRef: null, lastT: -9, log: null };
try { const o = JSON.parse(localStorage.getItem('santa.vsm2') || 'null'); if (o) for (const k of ['on', 'r', 'cone', 'str', 'stun', 'dmg', 'bounce', 'hs', 'launch']) if (o[k] != null) VSM[k] = o[k]; } catch (e) {} /* (vsm2: the up-close defaults) */
// one blow of the string on hero `ref` (a bot / a puppet): { dmg, st, ln, n }
function vsmBlow(ref, m, hp) { if (!VSM.on) return { dmg: 2 * (m.fin ? 1.5 : 1) * MELV.dmg, st: 0, ln: false, n: 1 };
  const s = VSM.S.get(ref), n = s && clock - s.t < VSM.win ? s.n + 1 : 1; let dmg = VSM.dmg;
  const ln = n >= VSM.links || !!m.fin || (hp != null && hp - dmg <= 0); if (ln && (n >= VSM.links || m.fin)) dmg *= VSM.fin;
  VSM.S.set(ref, { n: ln ? 0 : n, t: clock }); VSM.lastRef = ln ? null : ref; VSM.lastT = clock;
  if (VSM.log) VSM.log.push({ n, dmg, ln, t: +clock.toFixed(2) });
  if (VSM.hs > 0) HST.t = Math.max(HST.t, ln ? VSM.hsL * VSM.hs / .07 : VSM.hs); /* the HIT-STOP: every blow lands with weight */ shk('melee', ln ? .45 : .18);
  if (ln) { haptic(45); try { sfxSlamX(.55, .9, 1); } catch (e) {} } else haptic(18); return { dmg, st: ln ? 0 : VSM.stun, ln, n }; }
// a bot takes it: hitstun + a small shove, or the LAUNCH
function vsmBot(B, X, dir) { if (!X || B.down) return; const l = Math.hypot(dir.x, dir.z) || 1, ux = dir.x / l, uz = dir.z / l;
  if (X.ln) { B.vel.x = ux * VSM.launch; B.vel.z = uz * VSM.launch; B.vel.y = Math.max(B.vel.y, VSM.up); B.grounded = false; B.mstunT = 0; B.launchT = 1.6; B.kd = { ph: 'fly', t: 0, back: true }; vsmBoom(_bV.set(B.pos.x, B.pos.y + 1, B.pos.z), dir); }
  else if (X.st) { B.mstunT = X.st; B.vel.x = ux * 2; B.vel.z = uz * 2; B.vel.y = Math.min(B.vel.y, 2.5); } }
// the launch's burst: a spray of hot sparks along the blow (no glow balls)
function vsmBoom(at, dir) { const l = Math.hypot(dir.x, dir.z) || 1; for (let q = 0; q < 12; q++) spark(at.clone(), new THREE.Vector3(dir.x / l * rand(4, 9) + rand(-2, 2), rand(1, 5), dir.z / l * rand(4, 9) + rand(-2, 2)), rand(.2, .4), rand(.2, .35), 8 + (q % 4), [2.4, 1.4, .5], { drag: 2 }); }
// a launched bot off a wall: bounces back with a thud
botStep = (f => function (B, dt) { const vx = B.vel.x, vz = B.vel.z; f(B, dt);
  if (B.launchT > 0) { B.launchT -= dt; if (VSM.bounce && B.hitWall && !B.bounced && Math.hypot(vx, vz) > 5) { B.bounced = 1; if (!B.vel.x) B.vel.x = -vx * .5; if (!B.vel.z) B.vel.z = -vz * .5; B.vel.y = Math.max(B.vel.y, 4);
      try { sfxSlamX(.5, .7, .8); } catch (e) {} shk('melee', .3); vsmBoom(_bV.set(B.pos.x, B.pos.y + 1, B.pos.z), new THREE.Vector3(-vx, 0, -vz)); if (!B.down) botHurt(B, 1, new THREE.Vector3(-vx, 0, -vz), BOT.you, 'bullet', null); }
    if (B.launchT <= 0) B.bounced = 0; } })(botStep);
setTimeout(() => { if (typeof perfRow !== 'function' || typeof smNumRow !== 'function') return; const save = () => { try { const o = {}; for (const k of ['on', 'r', 'cone', 'str', 'stun', 'dmg', 'bounce', 'hs', 'launch']) o[k] = VSM[k]; localStorage.setItem('santa.vsm2', JSON.stringify(o)); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'MELEE MAGNET + STRINGS: ' + (VSM.on ? 'ON (snap + lunge, hitstun, launch)' : 'OFF (the old melee)'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VSM.on = !VSM.on; lb(); save(); }); perfRow('PLAYER & MOVES', b);
  smNumRow('MELEE MAGNET RANGE', () => VSM.r, v => { VSM.r = +v.toFixed(1); save(); }, 2, 7, .5, v => v.toFixed(1) + ' m', 'santa.vsmR');
  smNumRow('MELEE MAGNET CONE', () => VSM.cone, v => { VSM.cone = +v.toFixed(2); save(); }, .4, 1.6, .1, v => Math.round(v * 57.3) + ' deg', 'santa.vsmC');
  smNumRow('MELEE MAGNET STRENGTH', () => VSM.str, v => { VSM.str = +v.toFixed(2); save(); }, 0, 1.2, .1, v => Math.round(v * 100) + '% lunge', 'santa.vsmS');
  smNumRow('MELEE HITSTUN', () => VSM.stun, v => { VSM.stun = +v.toFixed(2); save(); }, 0, 1.5, .1, v => v.toFixed(1) + ' s', 'santa.vsmT');
  smNumRow('VS MELEE DMG', () => VSM.dmg, v => { VSM.dmg = +v.toFixed(1); save(); }, 1, 10, .5, v => v.toFixed(1) + ' / hit (HP 10: ' + Math.ceil(10 / v) + ' hits)', 'santa.vsmD');
  smNumRow('MELEE HITSTOP', () => VSM.hs, v => { VSM.hs = +v.toFixed(2); save(); }, 0, .2, .01, v => Math.round(v * 1000) + ' ms (launch ' + Math.round(v * 2000) + ')', 'santa.vsmH');
  smNumRow('MELEE LAUNCH', () => VSM.launch, v => { VSM.launch = +v.toFixed(0); save(); }, 6, 30, 1, v => v.toFixed(0) + ' m/s', 'santa.vsmL');
  const w = document.createElement('button'), lw = () => w.textContent = 'MELEE WALL BOUNCE: ' + (VSM.bounce ? 'ON' : 'OFF'); lw(); w.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VSM.bounce = !VSM.bounce; lw(); save(); }); perfRow('PLAYER & MOVES', w); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.vsm = { VSM, MAIM, clock: () => clock, // the measurement (headless): a strafing bot, her 3-swipe strings
  strafe: (i = 0, sp = 2.6) => { const B = BOT.list[i]; if (!B) return; B.think = (B) => { const I = B.I; I.move.set(Math.sin(BOT.t * sp) > 0 ? 1 : -1, 0); I.fire = I.melee = I.roll = I.jump = I.jet = I.aim = false; I.camYaw = Math.atan2(player.pos.x - B.pos.x, player.pos.z - B.pos.z); }; },
  face: () => { player.yaw = camYaw; }, bot: (i = 0) => { const B = BOT.list[i]; return B ? { hp: B.hp, d: +B.pos.distanceTo(player.pos).toFixed(2), stun: B.mstunT || 0, kd: !!B.kd } : null; }, hp: (i = 0, v = 100) => { const B = BOT.list[i]; if (B) { B.hp = v; B.grace = 0; } },
  swipe: (kind, side = 1) => kind === 'saber' ? mwpGo(side) : meleeGo({ x: 0, y: 1 }, false), busy: () => !!(player.mel || player.mwp), dbg: () => ({ mel: !!player.mel, mwp: player.mwp ? +player.mwp.t.toFixed(2) : null, k: +MWPN.k.toFixed(2), lock: +((player.melLockT || 0) - clock).toFixed(2), kd: !!player.kd, down: player.down, hp: player.hp, B: (() => { const B = BOT.list[0]; return B ? { d: +B.pos.distanceTo(player.pos).toFixed(2), kd: !!B.kd, down: B.down, vis: B.root.visible, hp: B.hp } : null; })(), aim: (() => { const L = melAim(player.yaw, 0); return L ? { d: +L.d.toFixed(2), hero: L.hero } : null; })() }) }; }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.melv', JSON.stringify(MELV)); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'MELEE BLOCK: ' + (MELV.block ? 'ON (a dodge mid-blow counters it)' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MELV.block = !MELV.block; lb(); save(); }); perfRow('PLAYER & MOVES', b);
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
  inp.type = 'range'; inp.min = .5; inp.max = 4; inp.step = .25; inp.value = MELV.dmg; inp.style.flex = '1'; const l = () => t.textContent = 'VS MELEE DMG x' + MELV.dmg; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', () => { MELV.dmg = +inp.value; l(); save(); }); r.append(t, inp); perfRow('PLAYER & MOVES', r); }, 0);
BANNER.msg['COUNTERED'] = ['', 'COUNTERED'];
// ---------------------------------------------------------------- SPAWN POINTS (Colin, Dec 6: "right now you respawn right next to the enemy"). Before: offline against bots a KO put her back at
// her last SAFE SPOT (where she just died, beside the bot); online versus picked a point on a 7 m ring round the start. Now: SPN.n points spread round the arena
// (SPN.r m out from the start at even angles, each nudged until it is on clear ground: no box in it, the floor under it), and a respawn takes the point
// FARTHEST from every enemy, with a big penalty for one an enemy can SEE (09 losClear from its eyes). Hers (versus + bot matches) and every bot's.
// Perf PLAYER & MOVES: SPAWN: SPAWN POINTS (default, real matches) / NEAR ACTION (test: the old ways).
const SPN = { mode: (() => { try { return localStorage.getItem('santa.spawn') === 'near' ? 'near' : 'points'; } catch (e) { return 'points'; } })(), n: 4, r: 26, pts: null, minD: 22 };
// (H, Colin: "every time I spawn, before I even turn around, I just get shot") 8 points over the whole arena (4 on the diagonals at SPN.r, 4 on the axes at SPN.r2),
// a point nearer than SPN.minD to any enemy is heavily penalised, as is one an enemy can see; she spawns FACING the nearest enemy (else the arena's middle);
// SPAWN PROTECTION (SPP): SPP.t s of no damage that starts when READY... GO lets her move (the countdown no longer eats it), broken the moment she fires or
// swings; a subtle FLICKER on her body (and on her copy on the other phones: `sp` in her pose); and bots don't pick a freshly spawned hero for SPP.blind s.
SPN.r2 = 44; const SPP = { on: true, t: 3, blind: 1.5, brk: true, look: true };
try { const o = JSON.parse(localStorage.getItem('santa.spp2') || 'null'); if (o) { if (o.on != null) SPP.on = !!o.on; if (o.t >= 1 && o.t <= 6) SPP.t = +o.t; if (o.brk != null) SPP.brk = !!o.brk; if (o.look != null) SPP.look = !!o.look; } } catch (e) {} /* (spp2: the 3 s RESPAWN SHIELD default) */
function spnPoints() { if (SPN.pts && SPN.pts.length) return SPN.pts; const S = SLICE.spawn, L = [];
  for (let k = 0; k < SPN.n * 2; k++) { const outer = k >= SPN.n, a = (outer ? 0 : Math.PI / 4) + (k % SPN.n) * 2 * Math.PI / SPN.n, R0 = outer ? SPN.r2 : SPN.r; let got = null;
    for (const rr of [R0, R0 - 5, R0 + 5, R0 - 10, R0 + 10]) { for (const da of [0, .25, -.25, .5, -.5]) { const x = S[0] + Math.sin(a + da) * rr, z = S[2] + Math.cos(a + da) * rr, y = Math.max(0, groundUnder(x, z, S[1] + 30));
        overlaps(x - HALF, y + .02, z - HALF, x + HALF, y + HEIGHT, z + HALF, OV); if (OV.length || y > S[1] + 12) continue; got = new THREE.Vector3(x, y + .05, z); break; } if (got) break; }
    if (got) L.push(got); }
  if (L.length) SPN.pts = L; return L; }
// the best point away from `foes` (an array of positions); null = no points (the caller keeps its old way)
function spnPick(foes) { if (SPN.mode !== 'points') return null; const L = spnPoints(); if (!L.length) return null; let best = null, bs = -1e9; const eye = new THREE.Vector3(), at = new THREE.Vector3();
  for (const p of L) { let d = 1e9, seen = false; for (const f of foes) { d = Math.min(d, Math.hypot(f.x - p.x, f.z - p.z)); if (!seen && typeof losClear === 'function' && Math.hypot(f.x - p.x, f.z - p.z) < 60) { eye.set(f.x, f.y + 1.5, f.z); at.set(p.x, p.y + 1.4, p.z); try { if (losClear(eye, at)) seen = true; } catch (e) {} } }
    const s = (foes.length ? d : 0) - (seen ? 40 : 0) - (foes.length && d < SPN.minD ? 30 : 0) + Math.random() * 2; if (s > bs) { bs = s; best = p; } }
  return best ? best.clone() : null; }
// her foes right now (hostile bots + versus players not on her team); a bot's foes (her if hostile, hostile bots)
function spnFoesMe() { const F = []; for (const B of BOT.list) if (!B.down && botHostile(BOT.you, B)) F.push(B.pos); if (NET.on && NET.vs) for (const id of netHumanIds()) { const P = NET.peers[id]; if (P.model && !netMate(id)) F.push(P.model.position); } return F; }
function spnFoesBot(B) { const F = []; if (botHostile(B, BOT.you) && !player.down) F.push(player.pos); for (const Q of BOT.list) if (Q !== B && !Q.down && botHostile(B, Q)) F.push(Q.pos); return F; }
// her respawn spot after a KO (04 hpTick / 11 netKO): only when there are heroes to fight (a bot match / versus) -- the story keeps its safe spot
function spnHerSpot() { if (SPN.mode !== 'points') return null; const F = spnFoesMe(); if (!F.length && !(NET.on && NET.vs)) return null; return spnPick(F); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SPAWN: ' + (SPN.mode === 'points' ? 'SPAWN POINTS (farthest from enemies, out of sight)' : 'NEAR ACTION (test)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SPN.mode = SPN.mode === 'points' ? 'near' : 'points'; lb(); try { localStorage.setItem('santa.spawn', SPN.mode); } catch (er) {} }); perfRow('PLAYER & MOVES', b);
  if (window.JAX) window.JAX.spawn = { SPN, points: () => spnPoints().map(p => p.toArray().map(v => +v.toFixed(1))), pickMe: () => { const p = spnHerSpot(); return p && p.toArray().map(v => +v.toFixed(1)); } }; }, 0);

// (H) right after her respawn (04 hpTick): face the action, the protection on
function sppRespawn() { const P = player; if (!(SPN.mode === 'points' && (spnFoesMe().length || (NET.on && NET.vs)))) return;
  const F = spnFoesMe(); let f = null, fd = 1e9; for (const q of F) { const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (d < fd) { fd = d; f = q; } } const S = SLICE.spawn, tx = f ? f.x : S[0], tz = f ? f.z : S[2];
  if (Math.hypot(tx - P.pos.x, tz - P.pos.z) > .5) camYaw = P.yaw = Math.atan2(tx - P.pos.x, tz - P.pos.z);
  if (SPP.on) { P.grace = (typeof HURTSND !== 'undefined' ? HURTSND.goAt : 1) + SPP.t; P.spp = 1; P.sprT = clock; } }
// every frame: the protection breaks on her first shot / swing (once she can move); the flicker (hers + every puppet's that says `sp`); bots' fresh spawns
function sppTick() { const P = player;
  if (P.spp) { if (P.grace <= 0 || P.down) P.spp = 0; else if (SPP.brk && (P.readyT || 0) <= 0 && (input.firing || (typeof swinging === 'function' && swinging()) || P.mel || P.mwp)) { P.spp = 0; P.grace = 0; } }
  if (P.spp && (P.hitN || 0) !== RSH.hitSeen) rshHit(P.pos, P.vel); RSH.hitSeen = P.hitN || 0;
  const on = RSH.blink = Math.floor(performance.now() / 90) % 3 === 0;     /* 1 frame in 3 of a 90 ms beat: a subtle flicker (the gear blinks with it at the draw: rshDraw) */
  const fl = (root, f) => { if (!root) return; root.traverse(o => { if (o.isSkinnedMesh && !o.userData.xray && !o.userData.shl) { if (f) { if (o.userData.sppV === undefined) o.userData.sppV = o.visible; o.visible = !on && o.userData.sppV; } else if (o.userData.sppV !== undefined) { o.visible = o.userData.sppV; delete o.userData.sppV; } } }); };
  if (model && !NET.koHid) { if (P.spp) { fl(model, true); P.sppWas = 1; } else if (P.sppWas) { fl(model, false); P.sppWas = 0; } }
  if (NET.on) for (const id in NET.peers) { const Q = NET.peers[id]; if (!Q.model) continue; if (Q.spp) { fl(Q.model, true); Q.sppWas = 1; } else if (Q.sppWas) { fl(Q.model, false); Q.sppWas = 0; } }
  for (const B of BOT.list) { const f = B.grace > 0 && B.root.visible && !B.down; if (f) { fl(B.m, true); B.sppWas = 1; } else if (B.sppWas) { fl(B.m, false); B.sppWas = 0; } }
  rshTick(); }
// ---------------------------------------------------------------- THE RESPAWN SHIELD (Colin, Dec 6: "when I die online and come back I'm blinking, which is great... we should have
// a shield for the first like five seconds... the shield you get from the power-up where you're glowing and invincible... and the gun on your hip doesn't
// blink but you do"). The spawn protection (H) now WEARS the shield power-up's shell (05g SHL: the body-shaped fresnel lattice twin on the same skeleton)
// for its SPP.t s (3, perf ONLINE 1-6), on her, every player's puppet (their pose's `sp`) and every bot (its grace; streamed to guests as `sp` too).
// Her first shot / swing drops it (SPP.brk, perf ONLINE). A hit while it's up: the shell's ripple + cyan sparks + the fizz, no damage, no shove (netHit isn't
// even sent at a shielded player). The match start (netRoundReset) gives it too. When it ends: a small spark fizz.
// THE BLINK takes EVERYTHING hero-attached with it: at the draw (lookRender), on the blink's off frames, her gear (11 netDeathGear: guns on the hip / back,
// the jetpack, the headlamps, the blade, cosmetics) and every shielded puppet's / bot's non-skin parts are hidden for that one draw, then put back.
const RSH = { mat: SHL.mat.clone(), roots: new Set(), hits: 0, hitSeen: 0, blink: false };
function rshShell(root) { if (root.userData.rsh) return root.userData.rsh; const L = root.userData.rsh = [], src = [];
  root.traverse(o => { if (o.isSkinnedMesh && o.skeleton && !o.userData.shl && o.geometry && o.geometry.attributes.normal) src.push(o); });
  for (const o of src) { const m = new THREE.SkinnedMesh(o.geometry, RSH.mat); m.bind(o.skeleton, o.bindMatrix); m.bindMode = o.bindMode; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.userData.src = o; m.userData.shl = 1; o.parent.add(m); L.push(m); }
  RSH.roots.add(root); return L; }
function rshTick() { RSH.mat.uniforms.uT.value = clock; RSH.mat.uniforms.uK.value = .85 + .15 * Math.sin(clock * 9);
  const want = new Map(), P = player;
  if (model && !NET.koHid) want.set(model, !!P.spp);
  if (NET.on) for (const id in NET.peers) { const Q = NET.peers[id]; if (Q.model) want.set(Q.model, !!Q.spp && Q.model.visible); }
  for (const B of BOT.list) want.set(B.m, B.grace > 0 && B.root.visible && !B.down);
  for (const root of RSH.roots) if (!want.has(root)) want.set(root, false);
  for (const [root, w0] of want) { const w = w0 && SPP.look && !selecting; if (!w && !root.userData.rsh) continue; const L = rshShell(root);
    for (const m of L) { const s = m.userData.src; m.visible = w && (s.userData.sppV !== undefined ? s.userData.sppV : s.visible); }
    if (root.userData.rshOn && !w && !selecting) rshFizz(root); root.userData.rshOn = w; } }
// a hit on a shield: the ripple ring on the shell, sparks, the fizz (05g shellHit's look)
function rshHit(pos, push) { if (!pos) return; const v = new THREE.Vector3(push ? -push.x : 0, 0, push ? -push.z : 0); if (v.lengthSq() < .05) v.set(Math.sin(clock * 7.3), 0, Math.cos(clock * 7.3)); v.normalize();
  const p = new THREE.Vector3(pos.x, pos.y + 1.1, pos.z).addScaledVector(v, .3); RSH.mat.uniforms.uHit.value[RSH.hits++ % 4].set(p.x, p.y, p.z, RSH.mat.uniforms.uT.value);
  for (let q = 0; q < 12; q++) spark(p.clone(), v.clone().multiplyScalar(rand(1.5, 4)).add(new THREE.Vector3(rand(-1.5, 1.5), rand(-.5, 2), rand(-1.5, 1.5))), rand(.2, .35), rand(.08, .15), 8 + (q % 4), q % 3 ? [.4, 1.8, 2.6] : [2.2, .5, 1.9], { drag: 3 });
  const d = p.distanceTo(player.pos); if (d < 30 && !sfxSet('plasmaHit', .3 * (1 - d / 30), 1.6, 1.85)) sfxSet('ping', .25 * (1 - d / 30), 1.4, 1.6); }
function rshFizz(root) { const c = root.getWorldPosition(new THREE.Vector3()); c.y += 1; for (let q = 0; q < 10; q++) spark(c.clone(), new THREE.Vector3(rand(-2.5, 2.5), rand(0, 3), rand(-2.5, 2.5)), rand(.3, .5), rand(.1, .18), 8 + (q % 4), [.4, 1.8, 2.6], { drag: 2, rise: -3 });
  if (c.distanceTo(player.pos) < 20) sfxSet('imp_glass', .3, 1.2, 1.4); }
// the draw: on the blink's off frames, the gear of every blinking hero is hidden for this one draw
function rshGear(root, out) { root.traverse(o => { if (o !== root && o.visible && !o.isBone && !o.isSkinnedMesh && (o.isMesh || o.isLight || o.isSprite || o.isPoints || o.isLine)) out.push(o); }); }
/* (1059) the blink hides through gearHide (11_net): a light dims to 0 instead of going invisible -- a hidden light recompiled every lit material on screen */
lookRender = (f => function (sc) { if (sc !== scene || !RSH.blink) return f.apply(this, arguments); const H = [];
  try { const P = player; if (P.spp && model && !NET.koHid) { for (const o of netDeathGear()) if (o.visible) H.push(o); }
    if (NET.on) for (const id in NET.peers) { const Q = NET.peers[id]; if (Q.spp && Q.model && Q.model.visible) rshGear(Q.model, H); }
    for (const B of BOT.list) if (B.grace > 0 && B.root.visible && !B.down) rshGear(B.root, H); } catch (e) {}
  const out = []; for (const o of H) gearHide(o, out); try { return f.apply(this, arguments); } finally { gearShow(out); } })(lookRender);
// ---------------------------------------------------------------- DEATH CAM (Colin, Dec 6: "the camera should orient to show the guy that just killed you, aim at
// them, so you can see where they were. Not a kill-cam replay, just show the guy who killed you for a second"). On her KO (versus / a bot match) the killer
// is read the way the kill callout reads it (NET.lastBy: a player's or a host bot's puppet, live; BOT.lastBy: a local bot) -- within 6 s, still there.
// While she is down: the camera's heading eases (DCAM.ease s) round to look past her body AT them and holds DCAM.hold s, following them live; far off,
// the lens tightens a touch (DCAM.zoom). Over them: a small "NAME got you" tag with a down-tick (DOM, projected, clamped on screen; no slab). No killer
// (a fall, a blast, herself) or they're gone: the camera stays as it is. The respawn cuts back as before. Perf ONLINE: DEATH CAM ON KILLER + DEATH CAM HOLD.
const DCAM = { on: true, hold: 1.8, ease: .4, zoom: .82, who: null, t: 0, yaw0: 0, k: 0 };
try { const o = JSON.parse(localStorage.getItem('santa.dcam') || 'null'); if (o) { if (o.on != null) DCAM.on = !!o.on; if (o.hold >= .5 && o.hold <= 4) DCAM.hold = +o.hold; } } catch (e) {}
const dcamTag = document.createElement('div'); dcamTag.style.cssText = 'position:fixed;left:0;top:0;z-index:31;pointer-events:none;display:none;transform:translate(-50%,-100%);font:900 13px system-ui,sans-serif;color:#fff;letter-spacing:.06em;text-align:center;white-space:nowrap;text-shadow:0 0 3px #000,0 1px 2px #000,0 0 1px #000';
document.body.appendChild(dcamTag);
function dcamStart() { DCAM.who = null; if (!DCAM.on || !(NET.vs || BOT.list.length)) return; const now = performance.now(); let who = null;
  if (NET.on && NET.lastBy != null && now - (NET.lastByT || 0) < 6000) { const Q = NET.peers[String(NET.lastBy)]; if (Q && Q.model) who = { pos: () => Q.model.visible && !Q.dn ? Q.model.position : null, name: (Q.nm || Q.name || 'PLAYER').replace(/\s*\[BOT\]$/, '') }; }
  if (BOT.lastBy && BOT.list.includes(BOT.lastBy) && now - (BOT.lastByT || 0) < 6000 && (!who || BOT.lastByT > (NET.lastByT || 0))) { const B = BOT.lastBy; who = { pos: () => !B.down && B.root.visible ? B.pos : null, name: B.name }; }
  if (!who) return; DCAM.who = who; DCAM.t = 0; DCAM.yaw0 = camYaw; DCAM.k = 0; dcamTag.innerHTML = '<span style="color:#ff6a7a">' + String(who.name).toUpperCase().replace(/[<>&]/g, '') + '</span> GOT YOU<div style="font-size:11px;line-height:9px">&#9660;</div>'; }
function dcamTick(dt) { const W = DCAM.who, P = player; if (!W || !P.down || selecting) { if (W && !P.down) DCAM.who = null; DCAM.k = damp(DCAM.k, 0, 8, dt); if (dcamTag.style.display !== 'none') dcamTag.style.display = 'none'; return; }
  DCAM.t += dt; const p = W.pos(); const live = DCAM.t < DCAM.ease + DCAM.hold && p;
  if (live) { const want = Math.atan2(p.x - P.pos.x, p.z - P.pos.z), u = clamp(DCAM.t / DCAM.ease, 0, 1), e = u * u * (3 - 2 * u); let d = want - DCAM.yaw0; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (u < 1) camYaw = DCAM.yaw0 + d * e; else { let d2 = want - camYaw; d2 = Math.atan2(Math.sin(d2), Math.cos(d2)); camYaw += d2 * (1 - Math.exp(-10 * dt)); } /* eased round, then it follows them live */
    DCAM.k = damp(DCAM.k, clamp((Math.hypot(p.x - P.pos.x, p.z - P.pos.z) - 12) / 20, 0, 1), 4, dt);
    const v = new THREE.Vector3(p.x, p.y + 2.3, p.z).project(camera); if (v.z < 1 && u >= .5) { const x = clamp((v.x * .5 + .5) * innerWidth, 60, innerWidth - 60), y = clamp((-v.y * .5 + .5) * innerHeight, 40, innerHeight - 20); dcamTag.style.left = x + 'px'; dcamTag.style.top = y + 'px'; dcamTag.style.display = 'block'; } else dcamTag.style.display = 'none'; }
  else { DCAM.k = damp(DCAM.k, 0, 4, dt); dcamTag.style.display = 'none'; } }
// the lens: CAM.fov is read every frame (10); a tightened copy while far
const DCAM_FOV = () => 1 - (1 - DCAM.zoom) * DCAM.k;
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.dcam', JSON.stringify({ on: DCAM.on, hold: DCAM.hold })); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'DEATH CAM ON KILLER: ' + (DCAM.on ? 'ON (the view turns to who got you)' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DCAM.on = !DCAM.on; lb(); save(); }); perfRow('ONLINE', b);
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
  inp.type = 'range'; inp.min = .5; inp.max = 4; inp.step = .25; inp.value = DCAM.hold; inp.style.flex = '1'; const l = () => t.textContent = 'DEATH CAM HOLD ' + DCAM.hold + ' s'; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', () => { DCAM.hold = +inp.value; l(); save(); }); r.append(t, inp); perfRow('ONLINE', r);
  if (window.JAX) window.JAX.dcam = { DCAM, killBy: (i = 0) => { const B = BOT.list[i]; if (!B) return false; BOT.lastBy = B; BOT.lastByT = performance.now(); const P = player; P.hp = 0; P.hitN = (P.hitN || 0) + 1; P.hitDmg = 99; P.netHit = 1; P.grace = 0; P.spp = 0; return true; },
    err: (i = 0) => { const B = BOT.list[i]; if (!B) return null; const want = Math.atan2(B.pos.x - player.pos.x, B.pos.z - player.pos.z); let d = want - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); return { deg: +(Math.abs(d) * 57.3).toFixed(1), down: +(player.down || 0).toFixed(2), t: +DCAM.t.toFixed(2), tag: dcamTag.style.display, clock: +clock.toFixed(2) }; } }; }, 0);
setTimeout(() => { if (window.JAX) window.JAX.aimt = { // (AIM) the measurement: a bot frozen in place ahead of her, her trigger held
  place: (i, fwd, side, up) => { const B = BOT.list[i]; if (!B) return false; player.yaw = camYaw; const f = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw)); B.pos.set(player.pos.x + f.x * fwd + f.z * side, player.pos.y + up, player.pos.z + f.z * fwd - f.x * side); B.vel.set(0, 0, 0); B.remote = true; B.grace = 0; B.hp = 1e6; B.root.position.copy(B.pos); B.root.visible = true; B.down = 0; return true; },
  fire: on => { input.firing = !!on; player.holdUp = !!on; }, hp: () => BOT.list.map(B => B.hp), pos: () => BOT.list.map(B => B.pos.toArray().map(v => +v.toFixed(2))) }; }, 0);
setTimeout(() => { if (window.JAX) window.JAX.rsh = { SPP, RSH, state: () => ({ spp: player.spp || 0, down: +(player.down || 0).toFixed(1), grace: +(player.grace || 0).toFixed(2), shell: !!(model && model.userData.rsh && model.userData.rsh.some(m => m.visible)), bots: BOT.list.map(B => ({ g: +B.grace.toFixed(2), down: +B.down.toFixed(1), shell: !!(B.m.userData.rsh && B.m.userData.rsh.some(m => m.visible)) })) }) }; }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.spp2', JSON.stringify(SPP)); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'SPAWN PROTECTION: ' + (SPP.on ? 'ON (' + SPP.t + ' s after GO, broken by firing)' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SPP.on = !SPP.on; lb(); save(); }); perfRow('PLAYER & MOVES', b);
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
  inp.type = 'range'; inp.min = 1; inp.max = 6; inp.step = .5; inp.value = SPP.t; inp.style.flex = '1'; const l = () => t.textContent = 'RESPAWN SHIELD ' + SPP.t + ' s'; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', () => { SPP.t = +inp.value; l(); lb(); save(); }); r.append(t, inp); perfRow('ONLINE', r);
  const k = document.createElement('button'), lk = () => k.textContent = 'RESPAWN SHIELD ENDS ON FIRE: ' + (SPP.brk ? 'ON (her first shot / swing drops it)' : 'OFF (the full time)'); lk(); k.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SPP.brk = !SPP.brk; lk(); save(); }); perfRow('ONLINE', k);
  const g = document.createElement('button'), lg = () => g.textContent = 'RESPAWN SHIELD LOOK: ' + (SPP.look ? 'THE SHIELD POWER-UP GLOW' : 'BLINK ONLY'); lg(); g.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SPP.look = !SPP.look; lg(); save(); }); perfRow('ONLINE', g); }, 0);
// ---- (the heat hunt, Colin Dec 6) BOT ANIMATION SLEEPS: botAnim (the bots' animation blend + mixers) was ~0.2 ms a bot every frame. A bot off the screen (bodyCull's
// bcOut) animates every BANIM.off-th frame, one far away (> BANIM.far m) every BANIM.mid-th, each with the time banked meanwhile (its timers + clips keep their
// pace); on screen and near: every frame, unchanged. Perf PERFORMANCE: BOT ANIM SLEEP.
const BANIM = { on: true, off: 4, mid: 2, far: 35, k: 0, skipped: 0 }; try { if (localStorage.getItem('santa.banim') === '0') BANIM.on = false; } catch (e) {}
botAnim = (ba => function (B, dt) { if (!BANIM.on || B.remote) return ba.apply(this, arguments); B.anAcc = (B.anAcc || 0) + dt;
  const off = !!(B.root && B.root.userData.bcOut), far = !off && Math.hypot(B.pos.x - player.pos.x, B.pos.z - player.pos.z) > BANIM.far, every = off ? BANIM.off : far ? BANIM.mid : 1;
  B.anK = (B.anK || 0) + 1; if (every > 1 && B.anK % every && B.anAcc < .25) { BANIM.skipped++; return; }
  const t = B.anAcc; B.anAcc = 0; return ba.call(this, B, t); })(botAnim);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BOT ANIM SLEEP: ' + (BANIM.on ? 'ON (off-screen 1/4, far 1/2)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BANIM.on = !BANIM.on; lb(); try { localStorage.setItem('santa.banim', BANIM.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); if (window.JAX) window.JAX.BANIM = BANIM; }, 0);
// ---- (the memory hunt, Colin Dec 6) BOT HERO TEXTURES AT 1024: a bot wearing a hero that isn't hers keeps that hero's 2048 maps resident (~21 MB a body map,
// x 4/3 with mips) for a body that is small on screen. Once, the first time a bot wears it, that hero's textures over 1024 are resampled to 1024 (rec.botLow);
// her own hero is never touched. Back at the title, a downsized hero not on the stage is dropped (textures + geometry), so the hero picker reloads it at full
// size. Perf PERFORMANCE: BOT TEXTURES 1024 (applies to the next bot that wears a hero).
const BOTLOW = { on: (() => { try { return localStorage.getItem('santa.botlow') !== '0'; } catch (e) { return true; } })(), n: 0, saved: 0, max: 1024 };
function botLowTex(rec) { if (!BOTLOW.on || !rec || rec.botLow || !rec.scene || rec === RECS[charId] || rec.scene === model) return; rec.botLow = 1;
  texShrinkAll(rec.scene, BOTLOW.max, (w, h, rw, rh) => { BOTLOW.saved += (w * h - rw * rh) * 4 * 1.333; BOTLOW.n++; }); }   /* (1263) BITMAP SHRINK (00), not a canvas: iOS's canvas cap drew these black */
botMake = (bm => function (i) { const B = bm.apply(this, arguments); try { if (B && B.rec) botLowTex(B.rec); } catch (e) {} return B; })(botMake);
setInterval(() => { if (!selecting) return; for (const id of Object.keys(RECS)) { const r = RECS[id]; if (!r || !r.botLow || r.scene === model || (r.scene && r.scene.parent)) continue;
  try { r.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of o.material ? [].concat(o.material) : []) for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); }); if (r.mixer) r.mixer.stopAllAction(); } catch (e) {} delete RECS[id]; if (typeof LOADP !== 'undefined') delete LOADP[id]; } }, 1500);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BOT TEXTURES 1024: ' + (BOTLOW.on ? 'ON (' + BOTLOW.n + ' maps, -' + (BOTLOW.saved / 1048576).toFixed(0) + ' MB)' : 'OFF (2048)'); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BOTLOW.on = !BOTLOW.on; lb(); try { localStorage.setItem('santa.botlow', BOTLOW.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); if (window.JAX) window.JAX.BOTLOW = BOTLOW; }, 0);
