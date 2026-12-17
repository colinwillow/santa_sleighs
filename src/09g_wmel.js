// ================================================================ WEAPON MELEE, MADE VIABLE (Colin, Dec 6: "the unarmed melee right now is super great,
// super usable. But the weapon version is basically the antiquated system. Do what we did for the unarmed melee to the weapon-based melee: thrust faster and
// add some sprites, maybe different sprites per weapon." + he had STILL never landed a weapon hit online).
//
// WHY IT MISSED: a weapon hit only counted when the blade's TIP or MID point's path (last frame -> this frame) passed within 0.75 m of a hero's centre during
// a 0.18 s cut window. The lunge (1047) parks her ~1 m off the target, where the tip runs ~0.85 m past its centre and the mid point can sit above / below it;
// online the remote body (a lagged, moving puppet) slipped between the samples. The unarmed chain never had this: its limbs + body lead INTO the target.
//  * THE LOCK-HIT: a swing that LOCKED a hero (09b melAim: bots + versus players) connects at its cut if that hero is still within the weapon's REACH and
//    inside WMEL.arc of the swing -- through the SAME hit path as the sweep (12 vsmBlow: hitstun strings, the 3rd-hit launch, the wall bounce; botHurt for a
//    bot, netHit for a player -- the victim's phone applies it; the dodge counter still beats a dodge before the first blow). The geometric sweep still
//    runs for everything else (robots, props, blocks) and for an unlocked swing; a target the sweep already cut isn't hit twice.
//  * FASTER: the table's swing time + cut window replace the saber's (a short windup, a fast cut, a snappy recovery); perf WEAPON SWING SPEED scales it.
//  * SPRITES per swing STYLE (additive, short-lived planes in the house palette; no glow balls): SLASH = a crescent smear in the swing's plane, SMASH = a
//    ground impact ring + dust, THRUST = a fast line along the strike, LASH = a whip-crack streak + a tip snap.
//  * THE WEAPON TABLE (WMEL.table): one row per one-handed melee weapon -- the saber is row 1; hammer / axe / sword / whip / mace / spear are ready for
//    Colin's models (docs/MELEE_WEAPON_MODEL_SPEC.md). Perf PLAYER & MOVES: WEAPON LOCK-HIT, SWING SPRITES, WEAPON SWING SPEED.
const WMEL = { on: true, fx: true, speed: 1, arc: 75, live: [],
  table: {
    //          reach m (her centre -> the tip + a body)  blade m (grip -> tip)  swing s  cut window  dmg x  style  sprite  grip bone
    saber:  { reach: 2.6, blade: 1.2, dur: .32, cut: [.18, .58], dmg: 1,   style: 'slash',  sprite: 'crescent', grip: 'weapon_root_right', tint: [0x40e8ff, 0xff3aa0] },
    sword:  { reach: 2.5, blade: 1.1, dur: .34, cut: [.2, .6],   dmg: 1.1, style: 'slash',  sprite: 'crescent', grip: 'weapon_root_right', tint: [0xd8ffff, 0x40e8ff] },
    axe:    { reach: 2.3, blade: .8, dur: .42, cut: [.26, .62], dmg: 1.4, style: 'slash',  sprite: 'crescent', grip: 'weapon_root_right', tint: [0xffd0a0, 0xff6a20] },
    hammer: { reach: 2.2, blade: .75, dur: .5,  cut: [.34, .66], dmg: 1.8, style: 'smash',  sprite: 'ring',     grip: 'weapon_root_right', tint: [0xffe0a0, 0xff8020] },
    mace:   { reach: 2.2, blade: .75, dur: .46, cut: [.3, .64],  dmg: 1.6, style: 'smash',  sprite: 'ring',     grip: 'weapon_root_right', tint: [0xffc0ff, 0xff3aa0] },
    spear:  { reach: 3.4, blade: 1.9, dur: .36, cut: [.22, .5],  dmg: 1.2, style: 'thrust', sprite: 'line',     grip: 'weapon_root_right', tint: [0xd8ffff, 0x40e8ff] },
    whip:   { reach: 3.8, blade: 2.6, dur: .4,  cut: [.36, .6],  dmg: .8,  style: 'lash',   sprite: 'streak',   grip: 'weapon_root_right', tint: [0xff9ad8, 0xff3aa0] } } };
try { const o = JSON.parse(localStorage.getItem('santa.wmel') || 'null'); if (o) { if (o.on != null) WMEL.on = !!o.on; if (o.fx != null) WMEL.fx = !!o.fx; if (o.speed >= .5 && o.speed <= 1.6) WMEL.speed = +o.speed; } } catch (e) {}
const wmelRow = () => WMEL.table[MWPN.cur] || WMEL.table.saber;
// (Colin, Dec 6: "bigger, a longer reach") the blade is sized to its row's length (grip -> tip, metres) once it's mounted; the lunge stops where the tip
// reaches through the target (reach - 1 m), so the magnet, the lunge, the lock-hit and the visual agree
function wmelSize() { if (!ARMS.pts || !ARMS.bladeS) return; const L0 = ARMS.pts.T.position.length() * ARMS.bladeS.x; if (L0 > 1e-4) ARMS.size = wmelRow().blade / L0; }
const wmelArrive = () => Math.max(1.05, wmelRow().reach - 1);
// the table drives the weapon's swing (MWPNS keeps its look: arc, lift, grip, size)
function wmelApply() { for (const k in MWPNS) { const T = WMEL.table[k], W = MWPNS[k]; if (!T || !W) continue; if (W.dur0 == null) { W.dur0 = W.dur; W.cut0 = W.cut.slice(); }
    W.dur = T.dur / WMEL.speed; W.cut = T.cut.slice(); } }
wmelApply();
// the swing: remember the hero it locked; its sprite at the cut
mwpGo = (go => function (side) { const P = player, had = P.mwp, r = go.apply(this, arguments); const m = P.mwp;
  if (r && m && m !== had && !m.wm) { m.wm = 1; const L = typeof melAim === 'function' ? melAim(m.h, 0) : null; m.lk = L && L.hero ? L.G : null; m.fxDone = false; } return r; })(mwpGo);
mwpTick = (tk => function (dt) { const P = player, m = P.mwp, W = mwpW(); if (ARMS.mount && ARMS.sizedFor !== ARMS.mount) { wmelSize(); ARMS.sizedFor = ARMS.mount; } tk.apply(this, arguments); if (!m) return; const u = m.t / m.dur, R = wmelRow();
  if (!m.fxDone && u >= W.cut[0]) { m.fxDone = true; if (WMEL.fx) try { wmelFx(R, m); } catch (e) {} }
  if (WMEL.on && m.lk && !m.lkDone && u >= (W.cut[0] + W.cut[1]) * .5) { m.lkDone = true; try { wmelLockHit(m, R); } catch (e) {} } })(mwpTick);
// the lock-hit: the locked hero, still in reach + in front of the swing -> the shared hit path
function wmelHeroPos(ref) { if (BOT.list.includes(ref)) return ref.down || !ref.root.visible ? null : ref.pos; return ref.model && ref.model.visible && !ref.dn ? ref.model.position : null; }
function wmelLockHit(m, R) { const P = player, ref = m.lk, p = wmelHeroPos(ref); if (!p) return false; if (m.hitT.has(ref)) return false; /* the sweep already cut it */
  const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz); if (d > R.reach || Math.abs(p.y - P.pos.y) > 2.2) return false;
  let off = Math.atan2(dx, dz) - m.h; off = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) * 57.3; if (d > .6 && off > WMEL.arc) return false;
  const push = gravDir(new THREE.Vector3(dx / (d || 1), 0, dz / (d || 1))), at = new THREE.Vector3(p.x, p.y + .9, p.z); m.hitT.set(ref, m.t); WMEL.hits = (WMEL.hits || 0) + 1;
  const mul = R.dmg || 1;
  if (BOT.list.includes(ref)) { const B = ref; if (!botHostile(BOT.you, B)) return false; if (MELV.block && !(B.mstunT > 0) && melDodgeBot(B)) { melCountered(B); return false; }
    const X = vsmBlow(B, m, B.hp); X.dmg *= mul; if (botHurt(B, X.dmg, push, BOT.you, 'melee', at)) vsmBot(B, X, push); }
  else { if (typeof netMate === 'function' && ref.id != null && netMate(ref.id)) return false; const X = vsmBlow(ref, m, ref.hp); X.dmg *= mul; netHit(ref, 'melee', X.dmg, push, X); if (X.ln) vsmBoom(at, push); }
  try { wmelImpact(R, at, push); } catch (e) {} return true; }
// ---- the sprites: additive planes, alive ~0.2 s, then gone (pooled per kind)
const WFX = { pool: {}, mats: {} };
function wfxMat(c) { if (!WFX.mats[c]) WFX.mats[c] = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); return WFX.mats[c]; }
const WFX_GEO = { crescent: new THREE.RingGeometry(.75, 1.45, 28, 1, 0, 2.4), line: new THREE.PlaneGeometry(.12, 2.6), streak: new THREE.RingGeometry(1.6, 1.72, 32, 1, 0, 1.9), ring: new THREE.RingGeometry(.4, .62, 40) };
function wfxGet(kind, col) { const L = WFX.pool[kind] || (WFX.pool[kind] = []); let o = L.find(q => !q.userData.live); if (!o) { o = new THREE.Mesh(WFX_GEO[kind], wfxMat(col).clone()); o.frustumCulled = false; o.renderOrder = 8; scene.add(o); L.push(o); }
  o.material.color.set(col).multiplyScalar(1.6); o.userData.live = true; o.visible = true; return o; }
function wfxLive(o, T, grow = 1, op = .85) { o.userData.t = 0; o.userData.T = T; o.userData.grow = grow; o.userData.op = op; o.userData.s0 = o.scale.x; o.material.opacity = op; WMEL.live.push(o); }
function wmelFx(R, m) { const P = player, h = m.h, f = new THREE.Vector3(Math.sin(h), 0, Math.cos(h)), c = new THREE.Vector3(P.pos.x, P.pos.y + 1.15, P.pos.z), t = R.tint;
  if (R.style === 'slash') { if (SWRIB.mode === 'plane') { swPlaneSprite(R, m); return; } const PL = swPlane(c);
    if (SWRIB.mode !== 'ribbon') for (let i = 0; i < 2; i++) { /* (1580) MELEE SWIPE: RIBBON = the traced arc instead (below) */ const o = wfxGet('crescent', t[i]);
      if (PL) { /* (1619, his: 'they don't line up'): IN THE BLADE'S SWING PLANE, centred on her, the arc trailing the blade (X = its motion, Y = out to the tip; a mirrored swing mirrors itself) */
        o.position.copy(c); o.quaternion.setFromRotationMatrix(_splM.makeBasis(PL.bx, PL.by, PL.bz)); o.rotateZ(Math.PI / 2 - .35); o.scale.setScalar((i ? 1.06 : .96) * PL.r / 1.1); }
      else { o.position.copy(c).addScaledVector(f, .25); o.rotation.set(-Math.PI / 2 + (m.side > 0 ? .22 : -.22), 0, 0); o.rotateZ(h - Math.PI / 2 - 1.2); o.scale.setScalar((i ? 1.06 : .96) * R.reach / 2.1); }
      wfxLive(o, .2 + i * .05, 1.12, i ? .5 : .85); } }
  else if (R.style === 'thrust') { const o = wfxGet('line', t[0]); o.position.copy(c).addScaledVector(f, 1.6); o.rotation.set(Math.PI / 2, 0, -h); o.scale.setScalar(1); wfxLive(o, .14, 1.25, .9); }
  else if (R.style === 'lash') { const o = wfxGet('streak', t[0]); o.position.copy(c); o.rotation.set(-Math.PI / 2, 0, 0); o.rotateZ(h - Math.PI / 2 - .95); o.scale.setScalar(1); wfxLive(o, .16, 1.1, .9);
    const tip = c.clone().addScaledVector(f, R.reach); for (let q = 0; q < 8; q++) spark(tip.clone(), new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(.15, .25), rand(.06, .1), 8 + (q % 4), [2.4, .8, 1.8], { drag: 3 }); try { sfxSet('whoosh', .45, 1.5, 1.7); } catch (e) {} }
  else if (R.style === 'smash') { /* its ring + dust land on the strike (wmelImpact) or the ground ahead at the cut's end */ const g = new THREE.Vector3(P.pos.x + f.x * 1.3, P.pos.y + .05, P.pos.z + f.z * 1.3); setTimeout(() => { if (!selecting) wmelImpact(R, g, f, true); }, (m.dur * (mwpW().cut[1] - mwpW().cut[0])) * 1000); } }
function wmelImpact(R, at, push, ground = false) { const t = R.tint;
  if (R.style === 'smash' || ground) { const g = at.clone(); if (!ground) g.y = Math.max(player.pos.y, at.y - .9) + .05; const o = wfxGet('ring', t[0]); o.position.copy(g); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(1); wfxLive(o, .3, 4.2, .9);
    for (let q = 0; q < 10; q++) puff(g.clone(), new THREE.Vector3(rand(-2.5, 2.5), rand(.3, 1.6), rand(-2.5, 2.5)), rand(.5, .9), .25, .9, 0xd8d0c0, 0x6a645c, false, .6, 2); shake = Math.max(shake, .25); }
  for (let q = 0; q < 8; q++) spark(at.clone(), new THREE.Vector3(push.x * rand(2, 6) + rand(-2, 2), rand(.5, 3.5), push.z * rand(2, 6) + rand(-2, 2)), rand(.15, .3), rand(.08, .14), 8 + (q % 4), [2.4, 1.6, 2.6], { drag: 3 }); }
function wmelFxTick(dt) { for (let i = WMEL.live.length - 1; i >= 0; i--) { const o = WMEL.live[i], U = o.userData; U.t += dt; const u = U.t / U.T;
    if (u >= 1 || selecting) { o.visible = false; U.live = false; WMEL.live.splice(i, 1); continue; } o.material.opacity = U.op * (1 - u) * (1 - u); o.scale.setScalar(U.s0 * (1 + (U.grow - 1) * u)); } }
update = (up => function (dt) { const r = up.apply(this, arguments); wmelFxTick(dt); return r; })(update);
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.wmel', JSON.stringify({ on: WMEL.on, fx: WMEL.fx, speed: WMEL.speed })); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'WEAPON LOCK-HIT: ' + (WMEL.on ? 'ON (a locked swing connects in reach)' : 'OFF (the blade sweep only)'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WMEL.on = !WMEL.on; lb(); save(); }); perfRow('PLAYER & MOVES', b);
  const f = document.createElement('button'), lf = () => f.textContent = 'SWING SPRITES: ' + (WMEL.fx ? 'ON (per weapon style)' : 'OFF'); lf(); f.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WMEL.fx = !WMEL.fx; lf(); save(); }); perfRow('PLAYER & MOVES', f);
  const g = document.createElement('button'), lg = () => g.textContent = 'SABER GRIP: ' + (ARMS.grip === 'HAND' ? 'HAND AXIS (old)' : 'SWORD (blade out of the top of the fist, square to the forearm)'); lg(); g.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARMS.grip = ARMS.grip === 'HAND' ? 'SWORD' : 'HAND'; lg(); try { localStorage.setItem('santa.sabergrip', ARMS.grip); } catch (er) {} }); perfRow('PLAYER & MOVES', g);
  if (typeof smNumRow === 'function') smNumRow('WEAPON SWING SPEED', () => WMEL.speed, v => { WMEL.speed = +v.toFixed(2); wmelApply(); save(); }, .5, 1.6, .1, v => 'x' + v.toFixed(1) + ' (' + Math.round(wmelRow().dur / v * 1000) + ' ms)', 'santa.wmelS');
  if (window.JAX) window.JAX.wmel = { WMEL, hits: () => WMEL.hits || 0, row: () => wmelRow(), ARMS,
    // the grip proof: the blade's axis vs her forearm (a sword grip ~ 90 deg; a claw along the arm ~ 0 / 180) + its length
    grip: () => { if (!ARMS.pts || !ARMS.blade || !ARMS.blade.visible) return null; const rec = RECS[charId]; let fa = null, ha = null; rec.scene.traverse(o => { if (o.isBone && o.name.endsWith(ARMS.hand + 'ForeArm')) fa = o; if (o.isBone && o.name.endsWith(ARMS.hand + 'Hand')) ha = o; });
      const t = ARMS.pts.T.getWorldPosition(new THREE.Vector3()), b0 = ARMS.root.getWorldPosition(new THREE.Vector3()), a = fa.getWorldPosition(new THREE.Vector3()), h = ha.getWorldPosition(new THREE.Vector3());
      const bd = t.clone().sub(b0), fd = h.clone().sub(a); return { ang: +(Math.acos(Math.max(-1, Math.min(1, bd.dot(fd) / (bd.length() * fd.length())))) * 57.3).toFixed(1), len: +bd.length().toFixed(2), gripToHand: +b0.distanceTo(h).toFixed(3), hand: ARMS.hand, mode: ARMS.mode }; } }; }, 0);
// ---------------------------------------------------------------- FULL-BODY KATANA SWINGS (Colin, Dec 6: "he's only doing it with his torso / arm. Those attacks are
// supposed to be FULL-BODY, like SPINS: they were the KATANA attacks from KORAJIN. He's basically running and then just swinging his arm"). The saber's own
// swing (09f mwpPose) is an arm layer over the run. With WMEL.full (default) a saber swipe plays the KORAJIN katana clips through the SAME full-body melee
// chain the unarmed melee uses (09 meleeGo / meleeTick: the clip owns the body, locomotion yields, the lunge + the 1047 magnet carry her, the SWORD sweep
// follows the blade): a RIGHT swipe opens katana_slash_1, a LEFT swipe katana_slash_3, the chain's 3rd hit is the finisher SPIN (katana_360h). (The katana
// clips are baked mirrored onto her LEFT hand at load, 07 MIRROR -- the blade rides the hand that swings.) The lock-hit fires on each clip's own hit frame
// (its MEL.clip `at`). The melee style / chains / arrive the swing borrows are put back when it ends. Perf PLAYER & MOVES: WEAPON SWING (FULL BODY / ARM).
WMEL.full = (() => { try { return localStorage.getItem('santa.wmelfull') !== '0'; } catch (e) { return true; } })();
WMEL.chain = { R: ['katana_slash_1', 'katana_slash_3', 'katana_360h'], L: ['katana_slash_3', 'katana_slash_1', 'katana_360h'] }; WMEL.kat = null;
function wmelKatana(side) { const P = player; if (!model || P.kd || selecting) return false; if (P.melLockT && clock < P.melLockT) return false;
  const had = P.mel, keep = WMEL.kat || { st: MEL.style, ch: MEL.chains.side, arr: MEL.arrive }, sm = SMASH.on, mo = MWPN.on;
  MEL.style = 'SWORD'; MEL.chains.side = WMEL.chain[side > 0 ? 'R' : 'L']; MEL.arrive = wmelArrive(); ARMS.hand = MIRROR.on ? 'Left' : 'Right'; SMASH.on = false; MWPN.on = false;
  let r = false; try { r = meleeGo({ x: side > 0 ? 1 : -1, y: 0 }, false); } finally { SMASH.on = sm; MWPN.on = mo; }
  if (P.mel && P.mel !== had) { const m = P.mel; m.kat = 1; const L = typeof melAim === 'function' ? melAim(m.h, 0) : null; m.lk = L && L.hero ? L.G : null; m.fxDone = false; try { sfxSet(mwpW().snd, .55, .95, 1.12); } catch (e) {} }
  if (P.mel || r) WMEL.kat = keep; else { MEL.style = keep.st; MEL.chains.side = keep.ch; MEL.arrive = keep.arr; }
  return r; }
mwpGo = (go => function (side) { return WMEL.full ? wmelKatana(side) : go.apply(this, arguments); })(mwpGo);
meleeTick = (mt => function (dt) { const P = player, m = P.mel; if (ARMS.mount && ARMS.sizedFor !== ARMS.mount) { wmelSize(); ARMS.sizedFor = ARMS.mount; } mt.apply(this, arguments);
  if (m && m.kat) { const R = wmelRow(); if (!m.fxDone && m.u >= m.at * .85) { m.fxDone = true; if (WMEL.fx) try { wmelFx(R, { h: m.h, side: m.ix % 2 ? -1 : 1, dur: m.dur }); } catch (e) {} }
    if (WMEL.on && m.lk && !m.lkDone && m.u >= m.at) { m.lkDone = true; try { wmelLockHit(m, R); } catch (e) {} } }
  if (WMEL.kat && !P.mel) { const K = WMEL.kat; WMEL.kat = null; MEL.style = K.st; MEL.chains.side = K.ch; MEL.arrive = K.arr; } })(meleeTick);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'WEAPON SWING: ' + (WMEL.full ? 'FULL BODY (the katana clips: steps, spins)' : 'ARM ONLY (the old arc over the run)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WMEL.full = !WMEL.full; lb(); try { localStorage.setItem('santa.wmelfull', WMEL.full ? '1' : '0'); } catch (er) {} }); perfRow('PLAYER & MOVES', b);
  if (window.JAX && window.JAX.wmel) Object.assign(window.JAX.wmel, { mel: () => { const m = player.mel; return m ? { clip: m.clip, u: +m.u.toFixed(2), at: m.at, ix: m.ix, fin: m.fin, kat: !!m.kat } : null; }, style: () => MEL.style }); }, 0);
// ---------------------------------------------------------------- SWORD SWIPE RIBBON (build 1580, his technique video: images/reference/fx_sword/ -- "trace the tip,
// make an arc around it reaching almost down to the hilt, make it a mesh, fade the tail, tile a slash texture and multiply it by a mask that pans along it so it
// flows with the sword"; Colin: "we could play with both, not at the same time... make variations of this and sprite"). For the SLASH weapons (saber, sword, axe):
//  * TRACE: each frame of a weapon swing (09f P.mwp, or the full-body katana P.mel.kat) the blade's TIP and a point 85% of the way to its hilt (bladePts:
//    T + B) go into a ring buffer (SWRIB.N samples, preallocated), stamped with the clock; a sample lives SWRIB.life s.
//  * MESH: one ribbon (two rows of vertices: tip edge + inner edge), Catmull-Rom smoothed SWRIB.SUB x between samples, rebuilt in place every frame into
//    fixed buffers (no allocation per swing); uv: u = 1 - age / life (0 the tail .. 1 at the blade), v = 0 at the tip .. 1 at the inner edge.
//  * SHADER (one ShaderMaterial, additive, no texture): a procedural SLASH TEXTURE (fine streaks running along the swing, a hot rim at the tip edge) x a MASK
//    that PANS along u (the swipe flows with the sword), x the TAIL FADE (0 at the start, blended in toward the blade), the weapon's tint pair (row.tint).
//  * One mesh, always in the scene with an empty draw range (the loader's warm-up compiles its one program; nothing draws when idle). Max ~160 tris, 1 draw.
// Perf PLAYER & MOVES: MELEE SWIPE: SPRITE / RIBBON / BOTH (santa.swipe, default RIBBON). Smash / thrust / lash keep their sprites.
const SWRIB = { mode: (() => { try { const v = localStorage.getItem('santa.swipe'); return v === 'sprite' || v === 'both' || v === 'plane' ? v : 'ribbon'; } catch (e) { return 'ribbon'; } })(), N: 28, SUB: 3, life: .2, k: .85,
  s: [], w: 0, n: 0, tint: null };
for (let i = 0; i < SWRIB.N; i++) SWRIB.s.push({ t: 0, a: new THREE.Vector3(), b: new THREE.Vector3() });
{ const C = (SWRIB.N - 1) * SWRIB.SUB + 1, pos = new Float32Array(C * 2 * 3), uv = new Float32Array(C * 2 * 2), idx = [];
  for (let i = 0; i < C - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); G.setAttribute('aUV', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage));
  G.setIndex(idx); G.setDrawRange(0, 0); SWRIB.C = C;
  SWRIB.mat = new THREE.ShaderMaterial({ uniforms: { uC1: { value: new THREE.Color(0x40e8ff) }, uC2: { value: new THREE.Color(0xff3aa0) }, uT: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: `attribute vec2 aUV; varying vec2 vUV; void main() { vUV = aUV; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 uC1, uC2; uniform float uT; varying vec2 vUV;
      float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
      float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
      void main() { float u = clamp(vUV.x, 0., 1.), v = clamp(vUV.y, 0., 1.);
        float st = smoothstep(.5, .92, n1(v * 31. + 2.)) * .9 + smoothstep(.62, .97, n1(v * 67. + 11.)) * .7;          /* the SLASH TEXTURE: streaks along the swing */
        float pan = n1(u * 4.5 - uT * 7. + v * 1.7) * .65 + .35 * u;                                                   /* the MASK, panning along u */
        float mask = smoothstep(.28, .8, pan);
        float rim = exp(-v * 16.);                                                                                       /* the hot leading edge at the tip */
        float tail = smoothstep(0., .6, u), inner = 1. - smoothstep(.55, 1., v);                                         /* TAIL FADE; soft toward the hilt */
        float a = (st * mask * .85 + rim * (.55 + .45 * mask)) * tail * inner;
        vec3 c = mix(uC2, uC1, smoothstep(0., .7, 1. - v)) * 1.9 + vec3(2.2) * rim * u * u;
        gl_FragColor = vec4(c, clamp(a, 0., 1.)); }` });
  SWRIB.mesh = new THREE.Mesh(G, SWRIB.mat); SWRIB.mesh.frustumCulled = false; SWRIB.mesh.renderOrder = 8; SWRIB.mesh.userData.noLook = 1; scene.add(SWRIB.mesh); }
const _swrA = new THREE.Vector3(), _swrB = new THREE.Vector3(), _swrP = new THREE.Vector3(), _swrQ = new THREE.Vector3();
function swCR(p0, p1, p2, p3, t, o) { const t2 = t * t, t3 = t2 * t; return o.set(
  .5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
  .5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  .5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3)); }
function swRibTick() { const P = player, R = wmelRow(), G = SWRIB.mesh.geometry; SWRIB.mat.uniforms.uT.value = clock;
  const sw = (P.mwp || (P.mel && P.mel.kat)) && R.style === 'slash' && !selecting, pts = sw ? bladePts() : null; /* (1619) traced in every mode: the SPRITE / SPRITE PLANE orient by it too */
  if (pts) { if (SWRIB.tint !== R.tint) { SWRIB.tint = R.tint; SWRIB.mat.uniforms.uC1.value.set(R.tint[0]); SWRIB.mat.uniforms.uC2.value.set(R.tint[1]); }
    pts.T.getWorldPosition(_swrA); (pts.B || pts.M).getWorldPosition(_swrB);
    const S = SWRIB.s[SWRIB.w]; S.t = clock; S.a.copy(_swrA); S.b.copy(_swrA).lerp(_swrB, SWRIB.k); /* the tip, and 85% of the way toward the hilt */ SWRIB.w = (SWRIB.w + 1) % SWRIB.N; SWRIB.n = Math.min(SWRIB.N, SWRIB.n + 1); }
  while (SWRIB.n && clock - SWRIB.s[(SWRIB.w - SWRIB.n + SWRIB.N) % SWRIB.N].t > SWRIB.life) SWRIB.n--;                 /* the oldest age out */
  const k = SWRIB.n; if (k < 2 || SWRIB.mode === 'sprite' || SWRIB.mode === 'plane') { G.setDrawRange(0, 0); return; }
  const at = i => SWRIB.s[(SWRIB.w - k + Math.max(0, Math.min(k - 1, i)) + SWRIB.N) % SWRIB.N], pa = G.attributes.position.array, ua = G.attributes.aUV.array; let c = 0;
  for (let i = 0; i < k - 1; i++) { const s0 = at(i - 1), s1 = at(i), s2 = at(i + 1), s3 = at(i + 2);
    for (let j = 0; j < (i === k - 2 ? SWRIB.SUB + 1 : SWRIB.SUB); j++) { const t = j / SWRIB.SUB, age = clock - (s1.t + (s2.t - s1.t) * t), u = Math.max(0, 1 - age / SWRIB.life);
      swCR(s0.a, s1.a, s2.a, s3.a, t, _swrP); swCR(s0.b, s1.b, s2.b, s3.b, t, _swrQ);
      pa.set([_swrP.x, _swrP.y, _swrP.z, _swrQ.x, _swrQ.y, _swrQ.z], c * 6); ua.set([u, 0, u, 1], c * 4); c++; } }
  G.attributes.position.needsUpdate = true; G.attributes.aUV.needsUpdate = true; G.setDrawRange(0, (c - 1) * 6); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { swRibTick(); } catch (e) {} return r; })(update);
setTimeout(() => { if (window.JAX && window.JAX.wmel) window.JAX.wmel.RIB = SWRIB; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), M = { sprite: 'SPRITE (crescents, aligned to the blade)', plane: 'SPRITE PLANE (the painted swipe in the swing plane)', ribbon: 'RIBBON (the traced blade arc)', both: 'BOTH (ribbon + crescents)' }, lb = () => b.textContent = 'MELEE SWIPE: ' + M[SWRIB.mode]; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SWRIB.mode = { sprite: 'plane', plane: 'ribbon', ribbon: 'both', both: 'sprite' }[SWRIB.mode]; lb(); try { localStorage.setItem('santa.swipe', SWRIB.mode); } catch (er) {} }); perfRow('PLAYER & MOVES', b); }, 0);
// ---------------------------------------------------------------- (1619) THE SWING PLANE + SPRITE PLANE (Colin: "I really like the sprites, but they could align better... sometimes
// they turn and go weird directions and don't line up. I'd be curious what it looks like if we did the sprite ones NOT on a sphere for the melee, but on a PLANE in the
// direction of the attack"). WHY they went off: the weapon crescents sat at a FIXED horizontal tilt round her heading (never the blade's real path: the full-body katana
// swings go overhead, diagonal, spin), and the unarmed 'bill' cards re-chose their mirror every frame from the travel's on-screen direction (fixed in 09b: once per card).
// swPlane(c): from the blade-tip trace (SWRIB, recorded in every mode now): X = the tip's motion over the last ~.06 s, Y = out from her chest c to the tip (made square to
// X), Z = their normal; r = the tip's distance. SPRITE PLANE: the painted swipe sheet (09b smSwipe: his V3 flipbook, a side-drawn crescent travelling +X) on a card IN
// that plane, following the blade every frame until the swing ends, its peak frame on the cut; mirrored per swing by construction (X follows the blade).
const _splM = new THREE.Matrix4(), _splX = new THREE.Vector3(), _splY = new THREE.Vector3(), _splZ = new THREE.Vector3(), _splC = new THREE.Vector3();
function swPlane(c) { const k = SWRIB.n; if (k < 2) return null; const at = i => SWRIB.s[(SWRIB.w - k + i + SWRIB.N) % SWRIB.N], a = at(k - 1);
  let j = k - 2; while (j > 0 && a.t - at(j).t < .06) j--; const b = at(j);
  _splX.subVectors(a.a, b.a); if (_splX.lengthSq() < 1e-6) return null; _splX.normalize(); _splY.subVectors(a.a, c); const r = _splY.length(); if (r < .2) return null;
  _splY.addScaledVector(_splX, -_splY.dot(_splX)); if (_splY.lengthSq() < 1e-6) return null; _splY.normalize(); _splZ.crossVectors(_splX, _splY).normalize();
  return { bx: _splX, by: _splY, bz: _splZ, r, tip: a.a }; }
function swPlaneSprite(R, m) { if (typeof smashSheet !== 'function') return; const sn = smSwipe(), S = SMSHEET[sn]; if (!S || !S.ok) return; const P = player, dur = (m.dur || .4) * .7;
  smashSheet(sn, P.pos, { fps: clamp(((S.peak || 6) + .5) / Math.max(.12, dur * .55), 14, 60), mode: 'plane', size: R.reach * .85, /* its peak (the full crescent) at mid-swing */ follow: C => { const P = player, live = P.mwp || (P.mel && P.mel.kat);
    const c = _splC.set(P.pos.x, P.pos.y + 1.15, P.pos.z), PL = swPlane(c); if (!PL) return !!live; C.bx = (C.bx || new THREE.Vector3()).copy(PL.bx); C.by = (C.by || new THREE.Vector3()).copy(PL.by);
    C.p.copy(c).addScaledVector(PL.by, PL.r * .72).addScaledVector(PL.bx, -C.k * .18); return !!live; } }); }
