// THE SLINGSHOT (Colin, Dec 6: "I want to be able to pull it WAY back -- right now it's a tiny little leash. A visual of you pulling back a band ... press, pull
// back, let go, press, pull back, let go -- a really fast rubber band, a water balloon launcher, a slingshot"). On the BOMB button (06 gb):
//  * PULL BACK (the first drag goes DOWN the screen) = the slingshot; PUSH FORWARD = the classic aim stick, as before (BOMB: BOTH; CLASSIC = never the sling)
//  * the pull is no longer clamped to the little ring: it runs out to SLSHOT.range x the screen's short side (perf PULL RANGE) -- the thumb can leave the button
//    and keep going (pointer capture) -- and the throw goes the OPPOSITE way, its distance GREN.min .. SLSHOT.max m (perf MAX THROW) on an ease (finer near her)
//  * IN THE WORLD: her LEFT hand holds a little fork out in front (IK), her RIGHT hand draws the pouch back (IK) with the grenade sitting in it; the two
//    strands stretch and THIN as she pulls; rising creak ticks per notch (06 slingDraw); full = the clink
//  * LET GO: the grenade launches straight from the pouch (no wind-up clip), the band WHIPS forward past the fork and wobbles back (a damped overshoot), a
//    thwip + a haptic; cooldown SLSHOT.cd (tiny) -- pull, let go, pull, let go
//  * the landing arc preview: the existing guide (perf ARC PREVIEW ON / OFF hides it for the sling); BAND VISUAL ON / OFF
const SLSHOT = { edgeOn: true, edge: .65, edgeK: 1.2 /* (1121) the side-edge camera turn: past edge x the pull range sideways, x edgeK of the stick's turn rate */, apex: .4, loft: true, rel: false /* (1113) apex: the arc's height x this (vs the old lob), short pulls flatter still; loft false = OLD high */, turn: .55 /* rad: her body side-on to the throw while pulling (the band reads past her from behind) */, range: .55, max: 40, cd: .12, ease: 1.35, band: true, arc: true, w: 0, e: 0, dir: new THREE.Vector3(0, 0, 1), back: 0, pouchW: new THREE.Vector3(), whip: null, live: false };
try { const o = JSON.parse(localStorage.getItem('santa.sling') || 'null'); if (o) { if (o.range >= .25 && o.range <= .95) SLSHOT.range = +o.range; if (o.max >= 12 && o.max <= 70) SLSHOT.max = +o.max; if (o.band != null) SLSHOT.band = !!o.band; if (o.arc != null) SLSHOT.arc = !!o.arc; if (o.apex >= .1 && o.apex <= 1) SLSHOT.apex = +o.apex; if (o.loft != null) SLSHOT.loft = !!o.loft; if (o.edgeOn != null) SLSHOT.edgeOn = !!o.edgeOn; if (o.edgeK >= .2 && o.edgeK <= 3) SLSHOT.edgeK = +o.edgeK; } } catch (e) {}
// (Colin, Dec 10: "the arc is too short / too flat ... slightly higher, reaching further" -- the walker hive up the stairs, lobbing through its doors) the full
// ground pull reaches SLSHOT.max 40 m (was 36); its lob's flight time grows with the distance, so the apex rises with it (~+2 m at a full pull) -- the
// THROW LOFT (05s) and the air throws (05s AIRANG: their angle saturates at GREN.max, the speed is fixed) unchanged. A saved shorter MAX THROW is lifted to
// the new default once (santa.slingv). Perf PLAYER & MOVES: SLING MAX THROW, THROW LOFT.
try { if (localStorage.getItem('santa.slingv') !== '2') { if (SLSHOT.max < 40) SLSHOT.max = 40; localStorage.setItem('santa.slingv', '2'); setTimeout(() => { try { ssSave(); } catch (e) {} }, 0); } } catch (e) {}
const ssSave = () => { try { localStorage.setItem('santa.sling', JSON.stringify({ range: SLSHOT.range, max: SLSHOT.max, band: SLSHOT.band, arc: SLSHOT.arc, apex: SLSHOT.apex, loft: SLSHOT.loft, edgeOn: SLSHOT.edgeOn, edgeK: SLSHOT.edgeK })); } catch (e) {} };
const ssRange = () => Math.max(90, SLSHOT.range * Math.min(innerWidth, innerHeight));   // the full pull, px
const ssPull = (kx, ky) => clamp(Math.hypot(kx, ky) / ssRange(), 0, 1);             // 0..1
const ssEase = k => Math.pow(k, SLSHOT.ease);
// (1113, his: "I don't like how tall the arc is ... lower, still some distance, a more forward throw -- the way you throw a football") THE LOFT: while a sling is
// held (the preview) and at its release, throwVel's flight time is scaled by slLoft() = sqrt(apex x (.75 + .25 x pull)) -- the apex height scales by that
// factor at the same range and gravity (so the landing point is exact, the arc preview + marker match); a short pull flatter still. OLD = the old high lob.
function slLoft() { const held = typeof gb !== 'undefined' && gb && gb.sling; if (!SLSHOT.loft || !(held || SLSHOT.rel)) return 1; const e = held ? ssPull(gb.kx, gb.ky) : SLSHOT.relE || 1; return Math.sqrt(SLSHOT.apex * (.75 + .25 * e)); }
// ---- the band (one group: fork prongs + handle, two strands, the pouch, the grenade in it)
const SSG = (() => { const g = new THREE.Group(); g.visible = false; g.renderOrder = 3;
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 6, 1, false).translate(0, .5, 0);
  const band = new THREE.MeshBasicMaterial({ color: 0xffb35a }), metal = new THREE.MeshStandardMaterial({ color: 0x3a3a46, roughness: .45, metalness: .7 }), leather = new THREE.MeshStandardMaterial({ color: 0x4a2c22, roughness: .8 });
  const mk = (m, r) => { const o = new THREE.Mesh(cyl, m); o.userData.r = r; o.frustumCulled = false; g.add(o); return o; };
  const S = { g, pL: mk(metal, .011), pR: mk(metal, .011), handle: mk(metal, .014), sL: mk(band, .013), sR: mk(band, .013), pouch: new THREE.Mesh(new THREE.BoxGeometry(.075, .03, .06), leather), nade: new THREE.Mesh(nadeGeo, nadeMat) };
  S.nade.scale.setScalar(.75); g.add(S.pouch, S.nade); S.pouch.frustumCulled = S.nade.frustumCulled = false; scene.add(g); return S; })();
const _ssY = new THREE.Vector3(0, 1, 0), _ssQ = new THREE.Quaternion(), _ssV = new THREE.Vector3();
function ssSeg(o, a, b, r) { _ssV.subVectors(b, a); const L = _ssV.length(); o.position.copy(a); o.quaternion.setFromUnitVectors(_ssY, L > 1e-5 ? _ssV.divideScalar(L) : _ssY); o.scale.set(r, Math.max(L, 1e-3), r); }
// ---- per frame (10, after the pose layers): the arms (IK) + the band; the whip after a release
function slingTick(dt) { const P = player, held = typeof gb !== 'undefined' && gb && gb.stick && gb.sling && !selecting && !!model && !P.kd;
  SLSHOT.live = held; SLSHOT.w = damp(SLSHOT.w, held ? 1 : 0, held ? 18 : 10, dt);
  if (SLSHOT.whip) { SLSHOT.whip.t += dt; if (SLSHOT.whip.t > .38) SLSHOT.whip = null; }
  const on = (held || SLSHOT.whip) && B.LeftArm && B.RightArm && B.LeftForeArm && B.RightForeArm && B.LeftHand && B.RightHand;
  if (!on) { SSG.g.visible = false; return; }
  if (held) { SLSHOT.e = ssEase(ssPull(gb.kx, gb.ky)); const l = Math.hypot(gb.kx, gb.ky), ang = l > 4 ? Math.atan2(-gb.kx, gb.ky) : 0, a = camYaw - ang; SLSHOT.dir.set(Math.sin(a), 0, Math.cos(a)); SLSHOT.back = .1 + .5 * SLSHOT.e; }
  const f = SLSHOT.dir, up = _ssY, side = new THREE.Vector3(f.z, 0, -f.x); /* her left of the throw line */
  model.updateMatrixWorld(true); const sh = B.LeftArm.getWorldPosition(new THREE.Vector3()), shR = B.RightArm.getWorldPosition(new THREE.Vector3());
  const mid = sh.clone().lerp(shR, .5), forkC = mid.clone().addScaledVector(f, .42).addScaledVector(up, -.02);
  // the pouch: drawn back by the pull; after a release it WHIPS forward past the fork and wobbles back (a damped spring)
  let off = -SLSHOT.back; if (SLSHOT.whip) { const t = SLSHOT.whip.t; off = -SLSHOT.whip.b0 * Math.exp(-13 * t) * Math.cos(27 * t); }
  const pouch = forkC.clone().addScaledVector(f, off).addScaledVector(up, held ? -.03 * SLSHOT.e : 0); SLSHOT.pouchW.copy(pouch);
  // the arms: the left hand on the fork's grip, the right hand on the pouch (eased in; after a release the right one follows the whip, fading)
  const grip = forkC.clone().addScaledVector(up, -.11), wl = held ? SLSHOT.w : Math.max(0, 1 - SLSHOT.whip.t / .2), wr = held ? SLSHOT.w : Math.max(0, 1 - SLSHOT.whip.t / .38);
  if (wl > .01) { const h = B.LeftHand.getWorldPosition(new THREE.Vector3()); ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, h.lerp(grip, wl), side.clone().multiplyScalar(.6).addScaledVector(up, -.6)); }
  if (wr > .01) { const h = B.RightHand.getWorldPosition(new THREE.Vector3()); ik2(B.RightArm, B.RightForeArm, B.RightHand, h.lerp(pouch, wr), side.clone().multiplyScalar(-.7).addScaledVector(up, -.5)); }
  if (typeof handNade !== 'undefined' && held) handNade.visible = false;   /* the grenade sits in the pouch instead */
  if (!SLSHOT.band) { SSG.g.visible = false; return; }
  // the band: prongs from the grip to the two tips, the strands from the tips to the pouch (thinner the further they stretch)
  const tipL = forkC.clone().addScaledVector(side, .075).addScaledVector(up, .05), tipR = forkC.clone().addScaledVector(side, -.075).addScaledVector(up, .05);
  ssSeg(SSG.pL, grip, tipL, SSG.pL.userData.r); ssSeg(SSG.pR, grip, tipR, SSG.pR.userData.r); ssSeg(SSG.handle, grip.clone().addScaledVector(up, -.09), grip, SSG.handle.userData.r);
  const thin = 1 - .55 * (held ? SLSHOT.e : 0); ssSeg(SSG.sL, tipL, pouch, SSG.sL.userData.r * thin); ssSeg(SSG.sR, tipR, pouch, SSG.sR.userData.r * thin);
  SSG.pouch.position.copy(pouch); SSG.pouch.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), side.clone().negate());
  SSG.nade.position.copy(pouch).addScaledVector(up, .045); SSG.nade.visible = held;
  SSG.g.visible = true;
  if (held && !SLSHOT.arc && typeof ribbon !== 'undefined') { ribbon.visible = ribShadow.visible = false; if (typeof mark !== 'undefined') mark.visible = false; } }
// ---- LET GO (06 gbEnd): the grenade leaves the pouch at once toward the pull's landing point, the band whips; false = not ours (the classic path runs)
function slingRelease(G) { const P = player; if (!G || !G.sling) return false; SLSHOT.log = { cd: +nadeCd.toFixed(2), roll: P.rollT, gf: GF.kind }; if (nadeCd > 0 || P.rollT > 0 || GF.kind !== 'flat' || !model) return true; /* ours, but not yet (the cooldown): nothing */
  const t = gbTarget(G); if (!t) return true; const from = SLSHOT.pouchW.lengthSq() > 0 ? SLSHOT.pouchW.clone() : handPos(new THREE.Vector3());
  P.yaw = Math.atan2(t.x - P.pos.x, t.z - P.pos.z); P.combatYaw = P.yaw; P.combatT = Math.max(P.combatT || 0, .5);
  SLSHOT.rel = true; SLSHOT.relE = ssPull(G.kx, G.ky); const v0 = throwVel(from, t, new THREE.Vector3()); SLSHOT.rel = false; SLSHOT.log.t = t.toArray().map(x => +x.toFixed(1)); SLSHOT.log.from = from.toArray().map(x => +x.toFixed(2)); SLSHOT.log.v = v0.toArray().map(x => +x.toFixed(1)); SLSHOT.log.p = P.pos.toArray().map(x => +x.toFixed(1));
  throwGrenade(from, v0, CHARGES.shift() || null); try { cookApply(grenades.at(-1), true); } catch (e) {} nadeHud();
  nadeCd = SLSHOT.cd; SLSHOT.whip = { t: 0, b0: SLSHOT.back }; SLSHOT.e = 0;
  sfxSet('whoosh', .5, 1.55, 1.8); sfxSet('ui', .3, 1.9, 2.1); haptic(22); BSLING.notch = 0; return true; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const row = document.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px';
  const tog = (lab, k) => { const b = document.createElement('button'), l = () => b.textContent = lab + ': ' + (SLSHOT[k] ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLSHOT[k] = !SLSHOT[k]; ssSave(); l(); }); row.append(b); };
  tog('SLING BAND VISUAL', 'band'); tog('SLING ARC PREVIEW', 'arc'); tog('SLING LOFT (ON = NEW flat, OFF = OLD high)', 'loft'); tog('SLING EDGE TURN', 'edgeOn'); perfRow('PLAYER & MOVES', row);
  if (typeof perfStep === 'function') { perfStep('SLING PULL RANGE (of the screen)', () => SLSHOT.range, x => { SLSHOT.range = x; ssSave(); }, .05, .25, .95, x => Math.round(x * 100) + ' %');
    perfStep('SLING ARC HEIGHT (x the old lob)', () => SLSHOT.apex, x => { SLSHOT.apex = x; ssSave(); }, .05, .1, 1, x => 'x' + x.toFixed(2));
    perfStep('SLING EDGE TURN RATE', () => SLSHOT.edgeK, x => { SLSHOT.edgeK = x; ssSave(); }, .1, .2, 3, x => 'x' + x.toFixed(1));
    perfStep('SLING MAX THROW (m)', () => SLSHOT.max, x => { SLSHOT.max = x; ssSave(); }, 2, 12, 70, x => x + ' m'); } }, 0);
if (window.JAX) window.JAX.sling = { SLSHOT, SSG, tick: slingTick, target: (kx, ky) => { const T = gbTarget({ sling: true, kx, ky }); return { T: T.toArray().map(x => +x.toFixed(1)), d: GREN.d, min: GREN.min, pull: ssPull(kx, ky), range: ssRange(), air: airArcOn(), p: player.pos.toArray().map(x => +x.toFixed(1)) }; }, get gb() { return typeof gb !== 'undefined' && gb ? { stick: gb.stick, sling: gb.sling, air: gb.air, kx: Math.round(gb.kx), ky: Math.round(gb.ky) } : null; } };
