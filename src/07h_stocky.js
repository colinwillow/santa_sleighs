// ================================================================ STOCKY BODIES (Dec 24, docs/areas/stocky.md): short round characters with clips, weights and gun stances made for THEIR shape.
// tools/stocky/build.sh makes the files; this part only picks which file a character loads. santa.stocky in localStorage: '1' = the new body, anything else = the old one until the gun holds are done. Perf PLAYER & MOVES: STOCKY BODY.
const STOCKY = { on: (() => { try { return localStorage.getItem('santa.stocky') === '1'; } catch (e) { return false; } })(), rows: { santa: { file: './models/characters/santa_stocky.glb', poses: './models/characters/santa_stocky_poses.glb' } },
  lift: .5, rate: 16, gun: 0, rpg: null };
if (STOCKY.on) for (const id in STOCKY.rows) { const d = CHARS_ALL.find(c => c.id === id); if (d) for (const k in STOCKY.rows[id]) d[k] = STOCKY.rows[id][k] + '?v=' + BUILD; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'STOCKY BODY (Santa: belly, arms, gun holds): ' + (STOCKY.on ? 'NEW' : 'OLD') + ' (tap = reload)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.stocky', STOCKY.on ? '0' : '1'); } catch (er) {} location.reload(); }); perfRow('PLAYER & MOVES', b); }, 0);

// GUN LEVEL: every gun sits at its own angle in the fist (0 to 28 degrees apart), one baked stance serves them all, so the right wrist takes up the last of it: the barrel at the height he aims.
// At most STOCKY.lift radians, eased. The launcher's old at-rest turn (09 RPGR: hips 25 degrees round, front hand pulled on by IK) is off for him: his own stance has both already.
const _stoQ = new THREE.Quaternion(), _stoA = new THREE.Vector3(), _stoX = new THREE.Vector3();
function stockyHold(dt) { const P = player, on = STOCKY.on && !!STOCKY.rows[charId];
  if (on !== (STOCKY.rpg !== null)) { if (on) { STOCKY.rpg = RPGR.on; RPGR.on = false; } else { RPGR.on = STOCKY.rpg; STOCKY.rpg = null; } }
  const hand = on && !selecting && P.posed && P.holdUp && !(P.downK > .01) && !P.kd && !P.mel && handBone(); if (!hand) { STOCKY.gun = 0; return; }
  model.updateMatrixWorld(true); if (isTube()) rpgTubeFromHand(hand, _stoA); else if (!(gripPis() && gripBarrel('Right', _stoA))) wrBarrel(hand, _stoA);
  _stoA.normalize(); const err = clamp((P.aimWant ?? 0) - gunElv(_stoA), -STOCKY.lift, STOCKY.lift); STOCKY.gun += (err - STOCKY.gun) * (1 - Math.exp(-STOCKY.rate * dt));
  const b = model.getObjectByName('mixamorig_RightHand') || model.getObjectByName('mixamorigRightHand'); if (!b) return; _stoQ.setFromAxisAngle(_stoX.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)), STOCKY.gun); stabRot(b, _stoQ); }
