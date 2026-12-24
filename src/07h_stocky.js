// ================================================================ STOCKY BODIES (Dec 24, docs/areas/stocky.md): short round characters with clips, weights and gun stances made for THEIR shape.
// tools/stocky/build.sh makes the files; this part only picks which file a character loads. OFF BY DEFAULT since Dec 24 (Colin on his phone: "he runs weird", "him shooting, everything looks kind of messed up", "it looked better as the Cyanide port"): the body, clips and gun stances of build 228 are back. santa.stocky2 = '1' = the new one, only for a look (an old saved santa.stocky no longer counts). Perf PLAYER & MOVES: STOCKY BODY.
const STOCKY = { on: (() => { try { return localStorage.getItem('santa.stocky2') === '1'; } catch (e) { return false; } })(), rows: { santa: { file: './models/characters/santa_stocky.glb', poses: './models/characters/santa_stocky_poses.glb' },
  elf_red: { file: './models/characters/elf_red_stocky.glb', poses: './models/characters/elf_red_stocky_poses.glb' }, elf_brown: { file: './models/characters/elf_brown_stocky.glb', poses: './models/characters/elf_brown_stocky_poses.glb' } },
  lift: .75, w: 0, gun: 0, rpg: null, gift: [.62, .2, .24], gk: 0 };
if (STOCKY.on) for (const id in STOCKY.rows) { const d = CHARS_ALL.find(c => c.id === id); if (d) for (const k in STOCKY.rows[id]) d[k] = STOCKY.rows[id][k] + '?v=' + BUILD; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'STOCKY BODY (Santa + elves: belly, arms, gun holds): ' + (STOCKY.on ? 'NEW' : 'OLD') + ' (tap = reload)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.stocky2', STOCKY.on ? '0' : '1'); } catch (er) {} location.reload(); }); perfRow('PLAYER & MOVES', b); }, 0);

// GUN LEVEL: every gun sits at its own angle in the fist (0 to 28 degrees apart), one baked stance serves them all, so the right wrist takes up the last of it: the barrel at the height he aims.
// At most STOCKY.lift radians, faded in over an eighth of a second (w). The launcher's old at-rest turn (09 RPGR: hips 25 degrees round, front hand pulled on by IK) is off for him: his own stance has both already.
const _stoQ = new THREE.Quaternion(), _stoA = new THREE.Vector3(), _stoX = new THREE.Vector3();
function stockyHold(dt) { const P = player, on = STOCKY.on && !!STOCKY.rows[charId];
  if (on !== (STOCKY.rpg !== null)) { if (on) { STOCKY.rpg = RPGR.on; RPGR.on = false; } else { RPGR.on = STOCKY.rpg; STOCKY.rpg = null; } }
  const hand = on && !selecting && P.posed && P.holdUp && !(P.downK > .01) && !P.kd && !P.mel && handBone(); if (!hand) { STOCKY.gun = 0; STOCKY.w = 0; return; }
  model.updateMatrixWorld(true); if (isTube()) rpgTubeFromHand(hand, _stoA); else if (!(gripPis() && gripBarrel('Right', _stoA))) wrBarrel(hand, _stoA);
  _stoA.normalize(); const err = clamp((P.aimWant ?? 0) - gunElv(_stoA), -STOCKY.lift, STOCKY.lift); STOCKY.w = Math.min(1, STOCKY.w + dt * 8); STOCKY.gun = err * STOCKY.w;
  const b = model.getObjectByName('mixamorig_RightHand') || model.getObjectByName('mixamorigRightHand'); if (!b) return; _stoQ.setFromAxisAngle(_stoX.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)), STOCKY.gun); stabRot(b, _stoQ); }
// THE PRESENT ON HIS BACK (12w dvBack) covers the gun from the play camera: while a gun is up it is smaller and hangs at his left hip. STOCKY.gift: size x, metres to his left, metres down.
setTimeout(() => { if (typeof dvBack !== 'function') return; dvBack = (f => function (dt) { const r = f.apply(this, arguments), P = player, G = STOCKY.gift, m = DVF.m; if (!m) return r;
  const gun = STOCKY.on && !!STOCKY.rows[charId] && !selecting && !P.kd && !['grenade', 'pistol'].includes(weapon()); STOCKY.gk = damp(STOCKY.gk || 0, gun ? 1 : 0, 9, dt || .016); const k = STOCKY.gk;
  m.scale.setScalar(DELIVER.carryS * (1 + (G[0] - 1) * k)); m.position.x += Math.cos(P.yaw) * G[1] * k; m.position.z -= Math.sin(P.yaw) * G[1] * k; m.position.y -= G[2] * k; return r; })(dvBack); if (window.JAX) window.JAX.STOCKY = STOCKY; }, 0);

// LIFE IN THE BODY: belly, beard (two joints, the second hangs on the first) and the elves' hair + ears on springs. The joints are in the files (tools/stocky/life.py), no clip moves them.
// Each one is a weight on a spring at `m` (metres from its joint, model axes); what shakes it is only how the body itself changes speed: landing, starting, stopping, turning, plus a push per shot and per hit.
// w = how fast it swings (radians a second), z = how soon it settles (1 = no swing at all), g = how much of a change of speed reaches it, max = metres, back = least metres toward the body, kick = m/s per shot, hit = m/s per hit.
// Swing size at most `max`, eased near it, so nothing reaches the face or the gun. Perf LOOK: BELLY + BEARD SWING (santa.life).
const LIFE = { on: (() => { try { return localStorage.getItem('santa.life') !== '0'; } catch (e) { return true; } })(), n: 0, peak: {}, joints: {
  life_belly: { m: [0, -.02, .2], w: 19, z: .17, g: .5, max: .11, back: .03, kick: .55, hit: 1.6, move: 1 }, life_beard_1: { m: [0, -.12, .11], w: 14, z: .22, g: .45, max: .075, back: .012, kick: .25, hit: .9 },
  life_beard_2: { m: [0, -.11, .04], w: 12, z: .24, g: .28, max: .07, back: .02, kick: .2, hit: .7 }, life_hair: { m: [0, -.1, -.2], w: 13, z: .24, g: .4, max: .07, back: .05, kick: .1, hit: .8 } } };
const _lfA = new THREE.Vector3(), _lfB = new THREE.Vector3(), _lfC = new THREE.Vector3(), _lfM = new THREE.Vector3(), _lfQ = new THREE.Quaternion(), _lfR = new THREE.Quaternion();
function lifeTick(rec, dt) { if (!rec || !rec.scene || !rec.scene.parent) return; dt = Math.min(.05, Math.max(1e-3, dt));
  if (!rec.life) { rec.life = []; for (const n in LIFE.joints) { const b = rec.scene.getObjectByName(n); if (b) rec.life.push({ n, b, q: b.quaternion.clone(), p: b.position.clone(), x: new THREE.Vector3(), v: new THREE.Vector3(), at: new THREE.Vector3(), sp: new THREE.Vector3(), go: 0 }); } }
  if (!rec.life.length) return; const P = player, shot = P.recoil > (LIFE.rc || 0) + .15 ? Math.min(1, P.recoil) : 0, hurt = LIFE.hn !== undefined && P.hitN > LIFE.hn; LIFE.rc = P.recoil || 0; LIFE.hn = P.hitN || 0;
  for (const L of rec.life) { const J = LIFE.joints[L.n], b = L.b; b.quaternion.copy(L.q); b.position.copy(L.p); if (!LIFE.on) continue;
    b.updateWorldMatrix(true, false); const s = _lfC.setFromMatrixScale(b.matrixWorld).x || 1, at = _lfA.fromArray(J.m).applyMatrix4(b.matrixWorld);
    if (!L.go || at.distanceTo(L.at) > 1.5) { L.go = 1; L.at.copy(at); L.sp.set(0, 0, 0); L.x.set(0, 0, 0); L.v.set(0, 0, 0); continue; }
    const sp = _lfB.subVectors(at, L.at).divideScalar(dt); L.at.copy(at); L.v.addScaledVector(_lfC.subVectors(sp, L.sp).clampLength(0, 9), -J.g); L.sp.copy(sp);
    if (shot) { L.v.x -= Math.sin(P.yaw) * J.kick * shot; L.v.z -= Math.cos(P.yaw) * J.kick * shot; L.v.y += J.kick * .6 * shot; } if (hurt) { L.v.x -= Math.sin(P.yaw) * J.hit; L.v.z -= Math.cos(P.yaw) * J.hit; L.v.y += J.hit * .5; }
    for (let i = 0, k = Math.ceil(dt / .009), h = dt / k; i < k; i++) { L.v.addScaledVector(L.x, -J.w * J.w * h).multiplyScalar(Math.exp(-2 * J.z * J.w * h)); L.x.addScaledVector(L.v, h); } L.x.clampLength(0, J.max * 1.6);
    /* the world offset in the joint's own axes; eased toward max, and hardly any of it toward the body */
    const d = _lfC.copy(L.x), l = d.length(); if (l < 1e-5) continue; d.multiplyScalar(J.max * Math.tanh(l / J.max) / l); LIFE.peak[L.n] = Math.max((LIFE.peak[L.n] || 0) * Math.exp(-dt), d.length());
    _lfR.setFromRotationMatrix(_lfMx.extractRotation(b.matrixWorld)).invert(); d.applyQuaternion(_lfR); const f = J.m[2] < 0 ? -1 : 1; if (d.z * f < -J.back) d.z = -J.back * f;
    if (J.move) b.position.add(d.applyQuaternion(L.q)); else { _lfM.fromArray(J.m); const len = _lfM.length(); _lfA.copy(_lfM).multiplyScalar(1 / len); _lfB.copy(_lfM).add(d).normalize(); b.quaternion.multiply(_lfQ.setFromUnitVectors(_lfA, _lfB)); }
    b.updateMatrixWorld(true); } }
const _lfMx = new THREE.Matrix4();
setTimeout(() => { clothTick = (f => function (rec, dt) { const r = f.apply(this, arguments); lifeTick(rec, dt); return r; })(clothTick); if (window.JAX) window.JAX.LIFE = LIFE; if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), l = () => { b.textContent = 'BELLY + BEARD SWING: ' + (LIFE.on ? 'ON' : 'OFF'); }; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LIFE.on = !LIFE.on; try { localStorage.setItem('santa.life', LIFE.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
