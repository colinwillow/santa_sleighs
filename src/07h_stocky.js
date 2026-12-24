// ================================================================ STOCKY BODIES (Dec 24, docs/areas/stocky.md): short round characters with clips, weights and gun stances made for THEIR shape.
// tools/stocky/build.sh makes the files; this part only picks which file a character loads. santa.stocky in localStorage: '0' = the old body, anything else = the new one. Perf PLAYER & MOVES: STOCKY BODY.
const STOCKY = { on: (() => { try { return localStorage.getItem('santa.stocky') !== '0'; } catch (e) { return true; } })(), rows: { santa: { file: './models/characters/santa_stocky.glb', poses: './models/characters/santa_stocky_poses.glb' },
  elf_red: { file: './models/characters/elf_red_stocky.glb', poses: './models/characters/elf_red_stocky_poses.glb' }, elf_brown: { file: './models/characters/elf_brown_stocky.glb', poses: './models/characters/elf_brown_stocky_poses.glb' } },
  lift: .75, w: 0, gun: 0, rpg: null, gift: [.62, .2, .24], gk: 0 };
if (STOCKY.on) for (const id in STOCKY.rows) { const d = CHARS_ALL.find(c => c.id === id); if (d) for (const k in STOCKY.rows[id]) d[k] = STOCKY.rows[id][k] + '?v=' + BUILD; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'STOCKY BODY (Santa + elves: belly, arms, gun holds): ' + (STOCKY.on ? 'NEW' : 'OLD') + ' (tap = reload)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.stocky', STOCKY.on ? '0' : '1'); } catch (er) {} location.reload(); }); perfRow('PLAYER & MOVES', b); }, 0);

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
