// ---------------------------------------------------------------- SMASH MELEE (his: "why is there no 3D Smash? ... Captain Falcon is a prime example of
// old-school arcade fighting: the wind-up, the strike with a blur / smear, the landing pose ... you flick the stick and she LAUNCHES forward in a kick;
// again, a punch; again ... every attack a different punchy WHOOSH and a dramatic RETRO effect: the big slash, the flare").
// A MODE behind the perf panel's MELEE STYLE switch (CURRENT / SMASH, remembered: santa.smash). SMASH changes only what a melee flick does
// (meleeGo hands the flick to smashGo); it rides the same P.mel slot, so the clip blend (08), the facing, the air hang and the hit sweep (melSweep)
// all keep working. Each flick plays the NEXT of three attacks, a chain that restarts after SMASH.win s idle:
//   1 FLYING KICK (flying_kick), 2 JUMP PUNCH (melee_01 from the foot PLANT -- its run-in clipped), 3 FLIP KICK (melee_05).
// Per attack, in CLIP seconds (measured on her rig, 30 fps: work/fine.mjs): t0 = where it starts (the wind-up cut), hit = the strike pose, a0..a1 =
// the hit window, end = the recovery cut. Clip time runs at `pre` x up to the strike, freezes `hold` s there (the arcade POSE HOLD), then `post` x
// -- all scaled by one factor per attack so the move lasts one ROLL (see ROLLREF below).
// The LUNGE: one roll's travel along the stick (or the camera) on the roll's own speed curve, snapped to the nearest enemy inside lock.reach / cone
// (then she stops `arrive` short of it). Past a1 the next flick cuts straight in; a flick before that is buffered (one).
// THE HIT: SMASH.dmg-scale damage, a launch (kb / up m/s), the mesh flash, ~70 ms hit-stop, a camera KICK + shake, a meaty impact layered on the
// material sound. RETRO FX (shaped, additive, short): a SMEAR ribbon behind every fast limb (white core, cyan / magenta edges, .12 s), and on
// impact a jagged STARBURST flare (white spikes over a colored back star) + a ring + detached speed lines, animated in stepped 30 fps frames.
const SMASH = { on: false, win: .6, blend: 40, out: 18, lock: { reach: 4.5, cone: .9 }, arrive: 1.05, hs: .07, finHs: .1,
  atk: [
    { name: 'KICK', clip: 'flying_kick', t0: .22, hit: .45, a0: .28, a1: .64, end: .95, pre: 1.6, post: 1.9, hold: .05, dmg: 3, kb: 14, up: 6 },
    { name: 'PUNCH', clip: 'melee_01', t0: .53, hit: 1.36, a0: 1.18, a1: 1.47, end: 1.62, pre: 2.3, post: 1.8, hold: .05, dmg: 3, kb: 16, up: 5 },
    { name: 'FLIP', clip: 'melee_05', t0: .10, hit: .87, a0: .72, a1: 1.0, end: 1.12, pre: 2.1, post: 1.6, hold: .06, dmg: 4.5, kb: 20, up: 9 } ] };
try { SMASH.on = localStorage.getItem('santa.smash') === '1'; } catch (e) {}
// THE ROLL IS THE YARDSTICK (his: "the Smash melee attacks are TOO FAST ... the DODGE ROLL plays at a good speed. Match the melee to that speed ... it might
// also be a good DISTANCE reference"). The left-stick roll, measured headless (work/roll.mjs, 1/60 step, from a stand): ROLLT .5 s, peak 14.3 m/s, 5.26 m
// inside the roll, 5.82 m by the stop at ~.67 s. Every SMASH attack now moves like one roll: the SAME velocity curve (DODGE.v x max(floor, 1 - t/T),
// eased in at the roll's rate, then its stop), scaled to cover ROLLREF.D x DISTANCE in ROLLT / SPEED; and its CLIP slows (one uniform factor per attack on
// its pre / post rates + the pose hold) so the whole move t0 -> end lasts ROLLREF.move / SPEED -- the animation and the travel agree.
// Perf panel PLAYER & MOVES: SMASH SPEED (1.00 = the roll) and SMASH DISTANCE (1.00 = one roll), remembered (santa.smashSpd2 / santa.smashDist2).
const ROLLREF = { D: 5.82, move: .6 };
SMASH.spd = 1; SMASH.dist = 1;
try { const a = parseFloat(localStorage.getItem('santa.smashSpd2')), b = parseFloat(localStorage.getItem('santa.smashDist2')); if (isFinite(a)) SMASH.spd = a; if (isFinite(b)) SMASH.dist = b; } catch (e) {}
setTimeout(() => { for (const [n, k, lo, hi, key] of [['SMASH SPEED (x ROLL)', 'spd', .4, 2, 'santa.smashSpd2'], ['SMASH DISTANCE (x ROLL)', 'dist', .2, 2, 'santa.smashDist2']]) {
    const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
    row.innerHTML = `<span style="flex:1;font-size:10px">${n}</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>`;
    const val = row.querySelector('b'), draw = () => { val.textContent = SMASH[k].toFixed(2); }; draw();
    row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation();
      SMASH[k] = clamp(Math.round((SMASH[k] + +b.dataset.d * .05) * 20) / 20, lo, hi); try { localStorage.setItem(key, String(SMASH[k])); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
    perfRow('PLAYER & MOVES', row); } }, 0);
// MELEE AIM ASSIST (his: "I keep trying to jump up in the air and punch / kick enemies and it's hard, they're backing up ... if you're within about 20
// degrees of something, it sends you directly at them and gives you a little bit of distance"). At the launch smAssist picks the best target inside
// SMAS.ang deg of her strike line (stick / camera / aim) and within one roll x DISTANCE x SMAS.reach: ENEMIES first (every enemy proxy in `golems`,
// ground or air, up to SMAS.up m above / below, at most SMAS.elev rad of elevation), then barrels / breakable props only if no enemy (the aimPri order).
// It aims at where the target WILL be on the strike frame (a smoothed velocity tracked per enemy, smTrack), bends the lunge straight at it, stretches the
// travel to arrive on the strike frame (capped at reach x the free lunge) and, for a target above / below, adds the vertical speed to meet its chest
// (a hop on the ground). Outside the cone: no lock, the plain lunge. No camera change; her facing EASES to the new heading (SMAS.face). Perf panel
// PLAYER & MOVES: MELEE ASSIST ANGLE (0-35 deg) / MELEE ASSIST REACH (1.0-1.6x), remembered (santa.mAssistAng / santa.mAssistReach). Off the flat world
// (GF.local) the old 52-deg / 4.5 m lock stays.
const SMAS = { ang: 20, reach: 1.35, lead: 1, up: 4.5, elev: 1.1, face: 22 };
try { const a = parseFloat(localStorage.getItem('santa.mAssistAng')), b = parseFloat(localStorage.getItem('santa.mAssistReach')); if (isFinite(a)) SMAS.ang = a; if (isFinite(b)) SMAS.reach = b; } catch (e) {}
function smNumRow(label, get, set, lo, hi, step, fmt, key) { const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
  row.innerHTML = `<span style="flex:1;font-size:10px">${label}</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>`;
  const val = row.querySelector('b'), draw = () => { val.textContent = fmt(get()); }; draw();
  row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation();
    set(clamp(Math.round((get() + +b.dataset.d * step) / step) * step, lo, hi)); try { localStorage.setItem(key, String(get())); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', row); }
// ONE MELEE AIM (his, after 538: "the other assist we pulled from KORAJIN was maybe better: it already auto-targeted and you could do more of a swipe combo ...
// I jump in the air and swipe to melee-kick a guy and he's literally right in front of me and I still miss ... maybe it's not working vertically AND
// horizontally"). Measured (work/matrix.mjs): the 538 assist rejected a target steeply BELOW her (its elevation limit), and once locked she could not
// DESCEND to it (the strike's hover cap held her fall at 1.5 m/s -- smashVel + 10 HOVER), so air kicks at anything below sailed over. Now ONE path aims
// every melee (SMASH, the old CURRENT style's lock + its mid-strike lurches): melAim, Korajin-style -- the NEAREST enemy within MAIM.r x STRENGTH m in
// 3-D (from her chest; vertical weighted MAIM.vy), in front of the swipe line (+-MAIM.cone, any yaw when it is nearly straight above /
// below her), led to where it will be; barrels / props only when no enemy. STRINGING: the last enemy she HIT stays the combo target for MAIM.combo s --
// follow-up swipes keep it (a bonus, 1.3x reach) unless the swipe points more than MAIM.swing off it. She is steered, not teleported: SMASH bends its
// lunge at it (stopping short), and in the air she now DIVES / rises to meet its chest. Perf PLAYER & MOVES: MELEE ASSIST ON / OFF (santa.mAim) and
// MELEE ASSIST STRENGTH .25-2 (santa.mAimK: the radius and the cone both scale with it).
const MAIM = { on: true, k: 1, r: 3.5, vy: .7, cone: .6, coneK: .45, near: .8, combo: 1.4, swing: 1.3 };
try { const a = localStorage.getItem('santa.mAim'), b = parseFloat(localStorage.getItem('santa.mAimK')); if (a === '0') MAIM.on = false; if (isFinite(b)) MAIM.k = b; } catch (e) {}
setTimeout(() => { const b = document.createElement('button'), draw = () => { b.textContent = 'MELEE ASSIST: ' + (MAIM.on ? 'ON' : 'OFF'); }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MAIM.on = !MAIM.on; try { localStorage.setItem('santa.mAim', MAIM.on ? '1' : '0'); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b); smNumRow('MELEE ASSIST STRENGTH', () => MAIM.k, v => { MAIM.k = +v.toFixed(2); }, .25, 2, .05, v => v.toFixed(2) + ' (' + (MAIM.r * v).toFixed(1) + ' m)', 'santa.mAimK'); }, 0);
/* MELEE STEER (Colin, Dec 6: "when I start a melee I'm supposed to be able to keep swiping with my right thumb and STEER the melee's direction with the LEFT
   stick, and it's not obeying my direction"). Three writers fought the left stick in a chain: the right-thumb SWIPE's own direction came first (smashGo:
   flick > swing aim > stick), a QUEUED swing used the heading from when it was swiped, and the magnet's COMBO stickiness kept the last target up to 75 deg
   off the asked heading. Now one rule: in STICK mode a pushed left stick IS the heading of every swing / lunge / lurch (melStick), queued ones read it when
   they fire, and the magnet only takes a target within MSTEER.cone of it (no combo stickiness while steering); stick neutral = the old picks (swipe, aim,
   camera, the magnet's wide cone). Perf PLAYER & MOVES: MELEE STEER STICK / TARGET (santa.msteer; TARGET = before). JAX.msteer. */
const MSTEER = { mode: (() => { try { return localStorage.getItem('santa.msteer') === 'TARGET' ? 'TARGET' : 'STICK'; } catch (e) { return 'STICK'; } })(), cone: .5 };
function melStick() { return MSTEER.mode === 'STICK' && wish.lengthSq() > .04 ? Math.atan2(wish.x, wish.z) : null; }
setTimeout(() => { if (window.JAX) window.JAX.msteer = { MSTEER, stick: () => melStick(), wish: () => wish.lengthSq() > .04 ? Math.atan2(wish.x, wish.z) : null, h: () => player.mel ? player.mel.h : null, mel: () => player.mel, yaw: () => player.yaw };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'MELEE STEER: ' + (MSTEER.mode === 'STICK' ? 'STICK (the left stick aims every swing; the magnet only near it)' : 'TARGET (the swipe / the magnet pick)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MSTEER.mode = MSTEER.mode === 'STICK' ? 'TARGET' : 'STICK'; try { localStorage.setItem('santa.msteer', MSTEER.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
function melAim(h, tL = 0) { if (!MAIM.on || MAIM.k <= 0) return null; const steer = melStick() !== null;
  if (GF.local) return melLock(h, MAIM.r * MAIM.k + 1, MEL.lock.cone); /* off the flat world: the old lock, in her frame */
  const P = player, R = (typeof VSM !== 'undefined' && VSM.on ? VSM.r : MAIM.r) * MAIM.k, cone = steer ? MSTEER.cone : clamp(MAIM.cone + MAIM.coneK * MAIM.k, .4, 1.45), cx = P.pos.x, cy = P.pos.y + 1, cz = P.pos.z, ct = !steer && P.melTgt && P.melTgt.alive && clock - (P.melTgtT || -9) < MAIM.combo ? P.melTgt : null;
  let best = null, bs = Infinity;
  const vsmT = !steer && typeof VSM !== 'undefined' && VSM.on && VSM.lastRef && clock - VSM.lastT < VSM.win ? VSM.lastRef : null; /* (L) the string's target stays the pick */
  const consider = (pos, yo, v, G, tier, cone2, hero) => { const px = pos.x + (v ? v.x * tL : 0), pz = pos.z + (v ? v.z * tL : 0), py = pos.y + yo + (v ? clamp(v.y * tL, -2, 2) : 0);
    const dx = px - cx, dz = pz - cz, dy = py - cy, d = Math.hypot(dx, dz), d3 = Math.hypot(d, dy * MAIM.vy), combo = !!G && (G === ct || G === vsmT);
    if (d3 > R * (combo ? 1.3 : 1) || d3 < .05) return;
    const a = Math.atan2(dx, dz), off = d < MAIM.near ? 0 : Math.abs(Math.atan2(Math.sin(a - h), Math.cos(a - h))); if (off > (combo ? MAIM.swing : cone2 || cone)) return;
    const sc = tier * 1000 + d3 + off * 1.5 - (combo ? 1.5 : 0); if (sc < bs) { bs = sc; best = { p: new THREE.Vector3(px, py, pz), d, d3, dy, h: d < .05 ? h : a, G, hero: !!hero }; } };
  for (const G of golems) if (G.alive && !(G.drop > 0)) consider(G.c || G.pos, G.c ? 0 : G.robot ? ROBOT.S * .55 : (G.cy || .8), G._smT && G._smT.v, G, 0);
  if (typeof VSM !== 'undefined' && VSM.on && typeof heroBodies === 'function') for (const H of heroBodies()) consider(H.p, .9, H.B ? H.B.vel : H.ref.vel, H.ref, 0, steer ? MSTEER.cone : VSM.cone, true); /* (L) MELEE MAGNET: bots + versus players */
  if (!best && typeof arnMelAim === 'function') best = arnMelAim(h, tL, R, cone) || null; /* (05y MELEE AT BALL) the arena ball: after enemies, before barrels / props */
  if (!best) { for (const b of barrels) if (b.alive) consider(b.pos, .5, null, null, 1); for (const Rp of PROPS) if (Rp.alive && Rp.c) consider(Rp.c, 0, null, null, 1); }
  return best; }
// every frame (meleeTick): each enemy's smoothed velocity, for the lead
function smTrack(dt) { if (dt < 1e-4) return; for (const G of golems) { if (!G.alive) continue; const p = G.c || G.pos, e = G._smT;
  if (!e) { G._smT = { p: p.clone(), v: new THREE.Vector3() }; continue; }
  _smV.copy(p).sub(e.p).divideScalar(dt); if (_smV.lengthSq() > 900) _smV.set(0, 0, 0); /* a teleport / respawn */ e.v.lerp(_smV, 1 - Math.exp(-10 * dt)); e.p.copy(p); } }
function smAssist(h, tS, R) { const P = player, cone = SMAS.ang * Math.PI / 180; if (cone <= 0) return null; let best = null, bs = Infinity;
  const consider = (pos, cy, v, G, tier) => { const lt = tS * SMAS.lead, px = pos.x + (v ? v.x * lt : 0), pz = pos.z + (v ? v.z * lt : 0), py = pos.y + cy + (v ? clamp(v.y * lt, -2, 2) : 0);
    const dx = px - P.pos.x, dz = pz - P.pos.z, d = Math.hypot(dx, dz); if (d < .3 || d > R) return;
    const a = Math.atan2(dx, dz), off = Math.abs(Math.atan2(Math.sin(a - h), Math.cos(a - h))); if (off > cone) return;
    const dy = py - (P.pos.y + 1); if (Math.abs(dy) > SMAS.up || Math.atan2(Math.abs(dy), d) > SMAS.elev) return;
    const sc = tier * 1000 + d + off * 6; if (sc < bs) { bs = sc; best = { p: new THREE.Vector3(px, py, pz), d, h: a, dy, G }; } };
  for (const G of golems) if (G.alive && !(G.drop > 0)) consider(G.c || G.pos, G.c ? 0 : G.robot ? ROBOT.S * .55 : (G.cy || .8), G._smT && G._smT.v, G, 0);
  if (!best) { for (const b of barrels) if (b.alive) consider(b.pos, .5, null, null, 1); for (const Rp of PROPS) if (Rp.alive && Rp.c) consider(Rp.c, 0, null, null, 1); }
  return best; }
function smashSet(on) { SMASH.on = !!on; try { localStorage.setItem('santa.smash', SMASH.on ? '1' : '0'); } catch (e) {} }

// a flick: start the next attack now, or buffer it while the current one is still in its hit window
// CHAIN DIRECTIONS (his: "if melee is contained to just SWIPE UP on the right stick, it frees the other directions ... once you're already in a melee and
// stringing attacks, if you swipe a DIFFERENT direction, she does the attack in THAT direction"). OUTSIDE a chain only a right flick UP (within SMCH.up rad
// of straight up) starts SMASH; any other flick is eaten (no pickaxe, no attack -- free for later uses). INSIDE a chain (an attack playing, or SMASH.win s
// after one) ANY flick continues it, and its direction, camera-relative, is the next attack's heading (up = along the camera, left = 90 deg left, down =
// behind her); she eases round (SMAS.face) and the aim assist looks around THAT heading. A flick buffered mid-attack keeps its direction (P.smQh).
// Button strikes (F / right mouse / pad X): in a chain the heading comes from the pad's RIGHT stick if pushed (input.swingAim), else the move keys / stick.
// SMASH CHAIN CAMERA: FOLLOW (default) eases the camera yaw SMCH.k of the way to her new heading over ~.35 s; STAY leaves it (santa.smChainCam / santa.smChainK).
const SMCH = { up: .7, cam: 'FOLLOW', k: .6, t: 0, tgt: 0 };
try { const a = localStorage.getItem('santa.smChainCam'), b = parseFloat(localStorage.getItem('santa.smChainK')); if (a === 'FOLLOW' || a === 'STAY') SMCH.cam = a; if (isFinite(b)) SMCH.k = b; } catch (e) {}
setTimeout(() => { const b = document.createElement('button'), draw = () => { b.textContent = 'SMASH CHAIN CAMERA: ' + SMCH.cam; }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SMCH.cam = SMCH.cam === 'FOLLOW' ? 'STAY' : 'FOLLOW'; try { localStorage.setItem('santa.smChainCam', SMCH.cam); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b); smNumRow('SMASH CHAIN CAMERA STRENGTH', () => SMCH.k, v => { SMCH.k = +v.toFixed(2); }, 0, 1, .05, v => v.toFixed(2), 'santa.smChainK'); }, 0);
function smashGo(flick, aimNow) { if (player.melLockT && clock < player.melLockT) return; /* (12 MELV) staggered by a counter */
  const P = player, rec = RECS[charId], m = P.mel, inChain = !!(m && m.sm) || (P.smIx !== undefined && clock - (P.smEndT || -9) < SMASH.win);
  const fx = flick ? flick.x : 0, fy = flick ? flick.y : 0, fl = Math.hypot(fx, fy) > .3;
  if (fl && !inChain && !(fy > 0 && Math.atan2(Math.abs(fx), fy) < SMCH.up)) return true; /* outside a chain: only UP starts it (the flick is eaten) */
  let hReq = P.smHnext ?? null; P.smHnext = null;
  { const st = melStick(); if (st !== null) hReq = st; } /* MELEE STEER: the left stick first, the queued heading / the swipe only when it's neutral */
  if (inChain && hReq === null) { const sa = input.swingAim;
    if (fl) hReq = Math.atan2(camR.x * fx + camF.x * fy, camR.z * fx + camF.z * fy);
    else if (sa && sa.lengthSq() > .25) hReq = Math.atan2(camR.x * sa.x + camF.x * sa.y, camR.z * sa.x + camF.z * sa.y);
    else if (wish.lengthSq() > .04) hReq = Math.atan2(wish.x, wish.z); }
  if (input.swingAim) input.swingAim.set(0, 0);
  if (m && m.sm) { if (m.tc >= m.sm.a1) { smashEnd(m, false); } else { P.smQ = true; P.smQh = hReq; return true; } }
  else if (m) return true; /* a CURRENT-style strike still playing (the switch flipped mid-swing): let it finish */
  const ix = P.smIx !== undefined && clock - (P.smEndT || -9) < SMASH.win ? (P.smIx + 1) % SMASH.atk.length : 0, A = cosSmAtk(ix, rec); /* (964) the HIT STYLE cosmetic (07d): the stock link, or its look-alike with only the clip swapped (same power) */
  if (!rec || !rec.full || !rec.full[A.clip]) return false;
  let h = hReq !== null ? hReq : melStick() ?? (aimNow && P.aimNow ? P.yaw : null) ?? (wish.lengthSq() > .04 ? Math.atan2(wish.x, wish.z) : Math.atan2(camF.x, camF.z));
  const k = Math.max(.2, SMASH.spd), T0 = ROLLT / k, B = (A.hit - A.t0) / A.pre + (A.end - A.hit) / A.post, hold = A.hold / k, r = B / Math.max(.1, ROLLREF.move / k - hold), tS = (A.hit - A.t0) / (A.pre * r) + .02;
  const DM = ROLLREF.D * SMASH.dist; let D = DM, tgt = null, tgtG = null, dyT = 0, L = null;
  if (!GF.local) { L = melAim(h, tS); if (L) { const tA = clamp(Math.max(tS + .04, DODGE.v * (Math.max(0, L.d - SMASH.arrive) / ROLLREF.D) * T0 / 24), .15, T0) + .04; L = melAim(h, tA) || L; } /* ONE MELEE AIM, led to where it will be when she ARRIVES */ if (L) { h = L.h; D = clamp(L.d - SMASH.arrive, 0, Math.max(DM, L.d)); tgt = L.p; tgtG = L.G; dyT = L.dy; } } /* the AIM ASSIST */
  else { L = melLock(h, SMASH.lock.reach, SMASH.lock.cone); if (L) { h = L.h; D = clamp(L.d - SMASH.arrive, 0, DM); let bd = 1e9; for (const Tg of melTargets()) { const dd = Math.abs(Math.hypot(Tg.p.x - P.pos.x, Tg.p.z - P.pos.z) - L.d); if (dd < bd) { bd = dd; tgt = Tg.p; } } } }
  const T = L ? clamp(Math.max(tS + .04, DODGE.v * (D / ROLLREF.D) * T0 / 24), .15, T0) : T0, kc = T0 / T; /* (assist) the lunge never tops ~24 m/s: a far lock arrives a beat after the strike, inside the hit window */ /* (523) LOCKED: the roll curve compressed so she ARRIVES on the strike frame (the kick's strike comes at .2 s, a roll takes .5); free = the roll's pace */ /* r: the clip's rate factor so t0 -> end lasts one roll */
  P.mel = { sm: A, ix, clip: A.clip, len: rec.full[A.clip].duration, dur: 1, span0: 0, span: 1, t: 0, tc: A.t0, u: A.t0 / rec.full[A.clip].duration, h, hold: 0, struck: false,
    D, T, k, r, tS, kc, hold0: hold, vt: DODGE.v * (D / ROLLREF.D) * k * kc, v: Math.max(0, P.vel.x * Math.sin(h) + P.vel.z * Math.cos(h)), tgt, tgtG, lock: !!L, hitT: new Map(), last: null, air: false, fin: ix === SMASH.atk.length - 1, pow: 1, pk: [], segI: 9, segT: 0, any: false };
  if (L && Math.abs(dyT) > .35) { const g = GRAV * gravMul(1); if (dyT > 0) { P.vel.y = clamp(dyT / tS + .5 * g * tS, 0, 13); P.grounded = false; } else if (!P.grounded) { P.mel.dive = clamp(dyT / tS, -12, -1.5); P.mel.diveY = P.pos.y + dyT; P.vel.y = P.mel.dive; } } else if (L && !P.grounded) { const g = GRAV * gravMul(1), pr = P.vel.y * tS - .5 * g * tS * tS; if (Math.abs(dyT - pr) > .35) P.vel.y = clamp(dyT / tS + .5 * g * tS, -1.5, 13); } /* (1815) in the air, level with the target NOW but her own rise / fall would carry her past it by the strike (a skate jump still climbing): meet it instead */ /* 3-D: meet a target above (a hop) / below (a DIVE -- the hover lets go) */
  if (inChain && hReq !== null && SMCH.cam === 'FOLLOW' && SMCH.k > 0 && !GF.local) { const d = Math.atan2(Math.sin(P.mel.h - camYaw), Math.cos(P.mel.h - camYaw)); if (Math.abs(d) > .44) { SMCH.tgt = camYaw + d * SMCH.k; SMCH.t = .5; } } /* the chain CAMERA: ease round toward her new heading */
  P.mel.cv = new THREE.Vector3(P.vel.x, 0, P.vel.z); /* (09 MKM) her momentum at the strike's start */
  P.smIx = ix; P.smQ = false; P.swingT = 9; P.melOut = null; P.aflip = null;
  smashWhoosh(ix, 0); sfxMeleeVoice(ix === SMASH.atk.length - 1 ? 'fin' : 'kiai'); /* (build 564) her kiai (06) */ smFx.limbsPrev = null; smashStage(P.mel); warpMelee(gravPt(P.pos).clone(), null, true, false, true); /* GRID WARP (03b): the lunge's take-off */ return true;
}
function smashEnd(m, blend) { const P = player; P.mel = null; P.smEndT = clock; P.melChain = 0; if (blend) P.melOut = { k: SMASH.out, t: .2 }; }
function smashTick(m, dt) {
  const P = player, A = m.sm; m.t += dt;
  if (m.hold > 0) m.hold -= dt;
  else { m.tc += dt * (m.tc < A.hit ? A.pre : A.post) * m.r;
    if (!m.struck && m.tc >= A.hit) { m.tc = A.hit; m.hold = m.hold0; m.struck = true; smashWhoosh(m.ix, 1); m.cutT = .08; if (!m.any) smashGlint(); } }
  if (m.cutT > 0) { m.cutT -= dt; if (m.cutT <= 0 && !m.any) smashCut(); } /* a MISS: the lighter air CUT on the strike beat (a hit plays its impact instead) */
  m.u = m.tc / m.len;
  smearSample(m, dt);
  if (m.tc >= A.a0 && (m.tc <= A.a1 + .02 || (m.lock && !m.any && m.t < m.T + .08))) melSweep(m); /* (assist) a locked lunge still travelling keeps its hit open till she arrives */
  // the recovery: the next flick (buffered or new) cuts in once past the hit window; a move / jump / dodge breaks out; else it ends at `end`
  if (m.tc >= A.a1) { if (P.smQ && !P.kd) { P.smQ = false; P.smHnext = melStick() ?? P.smQh ?? null; P.smQh = null; /* (MELEE STEER) the stick NOW, not when it was swiped */ smashEnd(m, false); smashGo(null, false); return; } /* (build 474) straight into the next SMASH attack (meleeGo fell to the CURRENT style when the switch is off: the unarmed trigger chain) */
    if (wish.lengthSq() > .04 && m.t > m.T || P.jumpBuf > 0 || input.jump || input.roll) { smashEnd(m, true); return; } }
  if (m.tc >= A.end || P.kd) smashEnd(m, true);
}
function smashVel(dt, m) {
  const P = player; /* the ROLL's curve (10: rollT -> target, damped at 30): a fast ease-in, a falling push down to its floor, then the roll's stop */
  if (m.t < m.T) m.v = damp(m.v, m.vt * Math.max(DODGE.floor, 1 - m.t / m.T), 30 * m.k * m.kc, dt); else m.v = Math.max(0, m.v - 55 * m.k * m.kc * dt);
  let v = m.v;
  { const tp = m.tgtG && m.tgtG.alive ? (m.tgtG.c || m.tgtG.pos) : m.tgt; if (tp && Math.hypot(tp.x - P.pos.x, tp.z - P.pos.z) < SMASH.arrive) v = Math.min(v, 1); } // ...never THROUGH the one she is hitting
  if (typeof MKM !== 'undefined' && MKM.on && m.cv && typeof mkmLock === 'function' && mkmLock(P, m, v, m.tgt, SMASH.arrive)) {} /* (09 MKM LOCK) locked: her momentum turned onto the target, stopping on arrival */
  else if (typeof MKM !== 'undefined' && MKM.on && m.cv) { const dx = Math.sin(m.h), dz = Math.cos(m.h), along = m.cv.x * dx + m.cv.z * dz, add = Math.max(0, v - Math.max(0, along)); P.vel.x = m.cv.x + dx * add; P.vel.z = m.cv.z + dz * add; } /* (09 MKM) her entry momentum kept, the lunge on top along the strike */
  else { P.vel.x = Math.sin(m.h) * v; P.vel.z = Math.cos(m.h) * v; } { const dw = Math.atan2(Math.sin(m.h - P.yaw), Math.cos(m.h - P.yaw)); P.yaw += dw * (1 - Math.exp(-SMAS.face * dt)); } /* a short EASE onto the heading (no snap) */
  if (m.dive && !P.grounded && P.pos.y > m.diveY) P.vel.y = m.dive; /* DIVING onto a target below: down to its chest height */
  else if (!P.grounded && P.vel.y < -1.5) P.vel.y = -1.5; // in the air the strike HANGS her (the boots catch her: 10 HOVER) -- she drops slowly through it
}
// the hit on a target (called from melSweep for an `sm` strike): the LAUNCH -- light enemies fly, a mech staggers, the robots take it in damage
function smashLaunch(G, push, m) { const A = m.sm; if (!G || !G.vel || G.robot || G.kasa) return;
  const k = G.mech ? .25 : 1; G.vel.x += push.x * A.kb * k; G.vel.z += push.z * A.kb * k; if (!G.mech) { G.vel.y = Math.max(G.vel.y, A.up); G.grounded = false; } }
// the impact feel, once per frame that connected (melSweep): hit-stop, camera kick, flash, the flare, the sound
function smashHit(m, at, push, hit, cut, hm, kill, Gs) {
  const fin = m.fin; m.any = true; if (Gs && Gs[0]) { player.melTgt = Gs[0]; player.melTgtT = clock; } /* the COMBO target */
  if (hit) { HST.t = Math.max(HST.t, fin || kill ? SMASH.finHs : SMASH.hs); shk('melee', fin || kill ? .4 : .28); haptic(fin ? 40 : 26);
    SMK.v.copy(push).multiplyScalar(fin ? .5 : .35).add(_smV.set(0, -.12, 0));
    for (const G of Gs) if (G && G.m) enemyHitFx(G, 3, push, at, false, { blast: true }); /* the mesh FLASH only (09 EHIT) -- the flare is ours */
    if (!smashSheet(smHit(), at, { size: SMSHEET[smHit()].size * (fin ? 1.3 : 1), dir: push })) smashFlare(at, fin ? 1.15 : .88, true);
    if (!sfxImpact(hm || 'robot', true, 1.1)) sfxClink(); sfxSet('mhit', .85, fin ? .62 : .72, fin ? .7 : .82); sfxSet('body', .7, .7, .85); if (fin) sfxSet('slam', .45, 1.25, 1.4); }
  else { shk('melee', .16); if (!smashSheet(smHit(), at, { size: SMSHEET[smHit()].size * .7, dir: push })) smashFlare(at, .7, false); sfxImpact(cut >= 3 ? 'stone' : 'rubble', true, .9); haptic(14); }
}
// THREE WHOOSHES, three shapes: the KICK a heavy low air-cut + a bright tail; the PUNCH short, sharp, high; the FLIP a low whirl on takeoff, a crack at the kick
// TWO BEATS per attack (his: "there's no noise for the punch, only for the initial launch"): part 0 = the LAUNCH whoosh, part 1 = the STRIKE crack on the
// strike frame, hit or miss (a hit lays its impact over it; a miss adds smashCut). KICK: a heavy low air-cut, then a bright snap; PUNCH: a rising rush,
// then a short sharp jab; FLIP: a low whirl on takeoff, a crack at the kick
function smashWhoosh(ix, part) { if (!AC) return;
  if (ix === 0) { if (part === 0) { sfxSet('swing', .8, .78, .86); sfxSet('whoosh', .4, 1.3, 1.4); } else { sfxSet('swing', .6, 1.15, 1.25); sfxSet('throw', .35, 1.55, 1.7); } }
  else if (ix === 1) { if (part === 0) { sfxSet('whoosh', .6, .85, .95); sfxSet('throw', .4, 1.0, 1.1); } else { sfxSet('throw', .75, 1.35, 1.5); sfxSet('whoosh', .5, 1.6, 1.8); sfxSet('imp_knock', .25, 1.3, 1.5); } }
  else if (part === 0) { sfxSet('whoosh', .55, .62, .7); sfxSet('swing', .35, .6, .66); }
  else { sfxSet('swing', .85, 1.02, 1.12); sfxSet('whoosh', .35, 1.4, 1.5); } }
function smashCut() { sfxSet('whoosh', .4, 1.75, 1.95); sfxSet('ping', .1, 1.8, 2); }

// ---- RETRO FX ------------------------------------------------------------------------------------------------------------------------------
const SMK = { v: new THREE.Vector3() }, _smV = new THREE.Vector3(), _smA = new THREE.Vector3(), _smB = new THREE.Vector3(), _smC = new THREE.Vector3();
const smFx = { segs: [], max: 120, life: .12, w: .2, flares: [], last: 0, clk: 0, limbsPrev: null, hipsPrev: new THREE.Vector3() };
const SMCOL = { core: [2.4, 2.4, 2.6], cy: [.35, 1.7, 2.4], mg: [2.2, .35, 1.8] };
function smMat() { return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide }); }
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(smFx.max * 18 * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(smFx.max * 18 * 3), 3));
  smFx.geo = g; smFx.mesh = new THREE.Mesh(g, smMat()); smFx.mesh.frustumCulled = false; smFx.mesh.renderOrder = 998; smFx.mesh.visible = false; scene.add(smFx.mesh); }
// a STAR: n spikes from radius r0 (a hollow middle when > 0) out to a jagged length; colors per spike (`cols`), white at the base when `hot`
function smStar(n, r0, len, wid, cols, hot, seed) { const P = [], C = []; let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) { const a = (i + rnd() * .35) / n * Math.PI * 2, L = len * (i % 2 ? .55 + rnd() * .3 : .85 + rnd() * .4), w = wid * (i % 2 ? .7 : 1), c = cols[i % cols.length];
    const bx = Math.cos(a), by = Math.sin(a), px = -by, py = bx, b0 = hot ? SMCOL.core : c;
    P.push(bx * r0 + px * w, by * r0 + py * w, 0, bx * r0 - px * w, by * r0 - py * w, 0, bx * (r0 + L), by * (r0 + L), 0); C.push(...b0, ...b0, ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }
{ const W = SMCOL.core, Y = SMCOL.cy, M = SMCOL.mg;
  smFx.geos = { front: [1, 2, 3].map(k => smStar(10, .05, .75, .085, [W], true, 77 * k)), back: [1, 2, 3].map(k => smStar(12, .08, 1.15, .14, [Y, M], false, 131 * k)),
    lines: [1, 2].map(k => smStar(9, .55, .5, .018, [W, Y, W, M], true, 59 * k)), ring: new THREE.RingGeometry(.86, 1, 40) };
  { const c = [], n = smFx.geos.ring.attributes.position.count; for (let i = 0; i < n; i++) c.push(...(i % 2 ? SMCOL.cy : SMCOL.core)); smFx.geos.ring.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  for (let i = 0; i < 6; i++) { const F = { t: 9, k: 1, p: new THREE.Vector3(), g: new THREE.Group(), rot: 0 };
    F.back = new THREE.Mesh(smFx.geos.back[0], smMat()); F.front = new THREE.Mesh(smFx.geos.front[0], smMat()); F.lines = new THREE.Mesh(smFx.geos.lines[0], smMat()); F.ring = RFX.single('impact', { tint: [1.2, 1.2, 1.2] }); /* (build 449) the shared ring (03c) */
    for (const o of [F.back, F.ring, F.lines, F.front]) { o.frustumCulled = false; o.renderOrder = 999; F.g.add(o); } F.g.visible = false; scene.add(F.g); smFx.flares.push(F); } }
function smashFlare(at, k, full) { const F = smFx.flares.reduce((a, b) => b.t > a.t ? b : a); F.t = 0; F.k = k; F.full = full; F.p.copy(at); F.rot = Math.random() * 6.28; F.g.visible = true;
  const r = Math.floor(Math.random() * 3); F.back.geometry = smFx.geos.back[r]; F.front.geometry = smFx.geos.front[(r + 1) % 3]; F.lines.geometry = smFx.geos.lines[r % 2]; F.ring.visible = F.lines.visible = full; }
function smashGlint() { const P = player, rec = RECS[charId]; if (!rec || !rec.limbs || !model) return; let best = null, bd = -1e9; const f = gravDir(_smC.set(Math.sin(P.mel.h), 0, Math.cos(P.mel.h)));
  for (const b of rec.limbs) { b.getWorldPosition(_smA); const d = _smA.dot(f); if (d > bd) { bd = d; best = _smA.clone(); } } if (best && !smashSheet(smHit(), best, { size: SMSHEET[smHit()].size * .35 })) smashFlare(best, .42, false); }
// SMEAR: each frame, every limb moving fast (off the hips) lays a segment from where it was; segments age out in smFx.life (real) seconds
function smearSample(m, dt) { const rec = RECS[charId]; if (!rec || !model) return; model.updateMatrixWorld(true);
  if (!rec.limbs) { rec.limbs = []; rec.scene.traverse(o => { if (o.isBone && /(RightHand|LeftHand|RightFoot|LeftFoot)$/.test(o.name)) rec.limbs.push(o); }); }
  if (!rec.smHips) rec.scene.traverse(o => { if (o.isBone && /Hips$/.test(o.name)) rec.smHips = o; }); if (!rec.smHips) return;
  const hp = rec.smHips.getWorldPosition(_smB), cur = rec.limbs.map(b => b.getWorldPosition(new THREE.Vector3())), prev = smFx.limbsPrev, now = smFx.clk;
  if (prev && dt > 1e-4) { const sp = cur.map((c, i) => _smA.copy(c).sub(hp).sub(_smC.copy(prev[i]).sub(smFx.hipsPrev)).length() / dt), top = Math.max(...sp);
    for (let i = 0; i < cur.length; i++) if (sp[i] > 6 && sp[i] > top * .6 && m.t > .035 && m.tc <= m.sm.a1 + .05 && prev[i].distanceTo(cur[i]) < 1.6) { /* not the blend SNAP into the strike (its first frames) */ smFx.segs.push({ a: prev[i].clone(), b: cur[i].clone(), ta: smFx.lastT || now, tb: now }); if (smFx.segs.length > smFx.max) smFx.segs.shift(); } }
  smFx.limbsPrev = cur; smFx.hipsPrev.copy(hp); smFx.lastT = now; }
// ---- SPRITE SHEETS (his flipbooks). smashSheet(name, at, o) plays one sheet as a CARD: a grid of cols x rows equal frames read left->right, top->bottom,
// `frames` of them at o.fps (or the sheet's); `add` = additive (glow: paint on black / transparent) else ALPHA-blended (his v2 sheets: dark outlines + opaque
// smoke, transparent background). A card can start late (o.delay s: hidden till then) and FOLLOW her (o.follow(C) moves C.p / C.fw each frame until it
// returns false; then the card stays where it was). How it stands (o.mode, or the sheet's own `mode`):
//   'bill'   faces the camera, its +X turned along her travel on screen (a right-to-left one MIRRORS it, never upside down) -- SIDE-drawn art
//   'v'      a BOW WAVE: one of two mirrored copies (o.side -1 / +1) opening backward from her at SMSTY.vAng off her travel, leaning SMSTY.vTilt out
//   'ground' flat on the ground, +X along her travel -- a TOP-DOWN sheet drops in with mode: 'ground' on its SMSHEET line
//   'yaw'    upright, turned to the camera about the vertical, tilted back SMSTY.tilt -- the v2 RING (painted from a back / top oblique view)
// STAGING (his: "the sprites should be drawn through the WHOLE physical travel, not just at the end ... the BEATS aren't right"): every attack starts its
// SWIPE on the launch frame and carries it with her; its fps is set per attack so the sheet's `peak` frame lands on the STRIKE frame (launch -> strike
// pose = m.tS), the tail after. V2: the punch + flip kick also get the RING, started early so its spike burst (frame 7) lands on contact, following her
// front till the strike, then left there. The HIT sheet (v1, additive) still flashes on every real contact. Perf panel PLAYER & MOVES:
// SMASH SHEETS V2 / V1 (santa.smSheets) and SMASH SPRITE AUTO / SIDE / V (santa.smSprite; AUTO = the kick SIDE, the punch + flip kick V).
const SMSHEET = { hit: { url: './images/fx/smash_hit.webp', cols: 4, rows: 4, frames: 16, fps: 30, size: 2.2, add: true, hit: true },
  swipe: { url: './images/fx/smash_swipe.webp', cols: 4, rows: 4, frames: 16, fps: 40, size: 2.6, add: true, peak: 6 }, /* v1 (518): one 16-frame sequence, its burst ~frame 7 */
  swipe2: { url: './images/fx/smash_swipe2.webp', cols: 4, rows: 4, frames: 16, size: 1.73, add: false, peak: 6, mode: null, dim: [4, 7, .78] }, /* (523) .75x, frames 5-8 at 78% */ /* v2: build 1-4, crescent 5-7, breaks 8, smoke 9-16 */
  swipe3: { url: './images/fx/smash_swipe3.webp', cols: 4, rows: 4, frames: 16, size: 2.6, add: false, peak: 6, mode: null }, /* V3 (his v1 regenerated with TRUE transparency: alpha art) */
  hit3: { url: './images/fx/smash_hit3.webp', cols: 4, rows: 4, frames: 16, fps: 30, size: 2.2, add: false, hit: true },
  ring2: { url: './images/fx/smash_ring2.webp', cols: 4, rows: 4, frames: 16, fps: 30, size: 3.4, add: false, peak: 6, mode: 'yaw' } }; /* v2: gathers 1-4, ring 5-6, SPIKES 7, smoke 8-16 */
// (523, his: "play the sprite BEHIND the player, so the player is between the sprite and the camera ... the v2 swipe covers the whole player"): LAYER BEHIND
// (default) sets every swipe / ring card SMSTY.back m further along the camera's view than where it stands, depth-tested, and STENCIL-masked: her meshes
// (and what she carries) write stencil 1 for the x-ray (07 xrayChar / xraySweep), so a card never draws over a pixel of her. The HIT flare stays at the
// contact point (not pushed back, not depth-tested -- never buried in the enemy) but is stencil-masked too. FRONT = the old over-everything cards.
// SMASH SPRITE SIZE scales every smash card. SIDE is now the default sprite (his pick after 522; AUTO / V selectable).
// (529+) SMASH SHEETS V3 (default: his favourite v1 look regenerated with true transparency -- alpha-blended swipe3 + hit3) / V1 (additive, re-cut 526) / V2 (+ the ring)
const SMSTY = { sheets: 'V3', sprite: 'SIDE', layer: 'BEHIND', size: 1, back: .65, vAng: .52, vTilt: .35, tilt: .45 };
try { const a = localStorage.getItem('santa.smSheets3'), b = localStorage.getItem('santa.smSprite2'), c = localStorage.getItem('santa.smLayer'), d = parseFloat(localStorage.getItem('santa.smSize'));
  if (['V1', 'V2', 'V3'].includes(a)) SMSTY.sheets = a; if (['AUTO', 'SIDE', 'V'].includes(b)) SMSTY.sprite = b; if (c === 'BEHIND' || c === 'FRONT') SMSTY.layer = c; if (isFinite(d)) SMSTY.size = d; } catch (e) {}
setTimeout(() => { const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
    row.innerHTML = '<span style="flex:1;font-size:10px">SMASH SPRITE SIZE</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>';
    const val = row.querySelector('b'), draw = () => { val.textContent = SMSTY.size.toFixed(2); }; draw();
    row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation();
      SMSTY.size = clamp(Math.round((SMSTY.size + +b.dataset.d * .05) * 20) / 20, .4, 1.5); try { localStorage.setItem('santa.smSize', String(SMSTY.size)); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
    perfRow('PLAYER & MOVES', row); }, 0);
setTimeout(() => { for (const [k, L, key, lbl] of [['sheets', ['V3', 'V1', 'V2'], 'santa.smSheets3', 'SMASH SHEETS'], ['sprite', ['SIDE', 'AUTO', 'V'], 'santa.smSprite2', 'SMASH SPRITE'], ['layer', ['BEHIND', 'FRONT'], 'santa.smLayer', 'SMASH SPRITE LAYER']]) {
    const b = document.createElement('button'), draw = () => { b.textContent = lbl + ': ' + SMSTY[k]; }; draw();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SMSTY[k] = L[(L.indexOf(SMSTY[k]) + 1) % L.length]; try { localStorage.setItem(key, SMSTY[k]); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
    perfRow('PLAYER & MOVES', b); } }, 0);
const smCards = [], _smUp = new THREE.Vector3(), _smX = new THREE.Vector3(), _smY = new THREE.Vector3(), _smZ = new THREE.Vector3(), _smM = new THREE.Matrix4();
{ const vs = 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const fs0 = COS_GLSL + 'uniform sampler2D uMap; uniform vec2 uGrid; uniform float uFrame, uA; varying vec2 vU; void main() { float c = mod(uFrame, uGrid.x), r = floor(uFrame / uGrid.x); vec4 t = texture2D(uMap, vec2((c + vU.x) / uGrid.x, 1. - (r + 1. - vU.y) / uGrid.y)); t.rgb = cosTint(t.rgb); gl_FragColor = OUTC; }'; /* (957) the swipe / hit / ring sheets take the MELEE cosmetic slot (03e) */
  for (const k in SMSHEET) { const S = SMSHEET[k]; S.ok = false;
    new THREE.TextureLoader().load(S.url + '?v=' + BUILD, t => { t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; /* no mips: a cell never bleeds into its neighbours */
      S.tex = t; S.asp = (t.image.height / S.rows) / (t.image.width / S.cols); S.ok = true;
      const fs = fs0.replace('OUTC', S.add ? 'vec4(t.rgb * t.a * uA, 1.0)' : 'vec4(t.rgb, t.a * uA)');
      for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: cosUniforms('melee', { uMap: { value: t }, uGrid: { value: new THREE.Vector2(S.cols, S.rows) }, uFrame: { value: 0 }, uA: { value: 1 } }),
        vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide, blending: S.add ? THREE.AdditiveBlending : THREE.NormalBlending }));
        m.frustumCulled = false; m.renderOrder = S.add ? 1001 : 1000; m.visible = false; scene.add(m); smCards.push({ S, m, t: 9, n: S.frames, fps: 30, p: new THREE.Vector3(), fw: new THREE.Vector3(0, 0, 1), k: 1, flip: 1, ang: 0 }); } }, undefined, () => { S.ok = false; }); } }
function smSwipe() { return { V1: 'swipe', V2: 'swipe2', V3: 'swipe3' }[SMSTY.sheets] || 'swipe3'; }
function smHit() { return SMSTY.sheets === 'V3' ? 'hit3' : 'hit'; }
function smashSheet(name, at, o = {}) { const S = SMSHEET[name]; if (!S || !S.ok) return null;
  const C = smCards.filter(c => c.S === S).reduce((a, b) => (b.m.visible ? b.t : 99) > (a.m.visible ? a.t : 99) ? b : a); /* a free card, else the oldest */
  C.t = -(o.delay > 0 ? o.delay : 0); C.n = S.frames; C.fps = o.fps || S.fps || 30; C.p.copy(at); C.k = (o.size || S.size) * SMSTY.size; C.flip = o.flip ? -1 : 1; C.mode = o.mode || S.mode || 'bill'; C.side = o.side || 1;
  C.follow = o.follow || null; C.mir = null; if (o.dir) C.fw.copy(o.dir).normalize(); if (C.follow) C.follow(C); C.m.visible = true; smCardPose(C); return C; }
function smCardPose(C) { smCardPose0(C); smCardLayer(C); }
function smCardPose0(C) { const m = C.m, up = gravDir(_smUp.set(0, 1, 0)), fw = C.fw;
  if (C.mode === 'plane') { if (!C.bx) { m.position.copy(C.p); m.scale.setScalar(1e-4); return; } m.position.copy(C.p); m.quaternion.setFromRotationMatrix(_smM.makeBasis(C.bx, C.by, _smZ.crossVectors(C.bx, C.by).normalize())); m.scale.set(C.k * C.flip, C.k * C.S.asp, 1); return; } /* (1619) SPRITE PLANE: in the blade's swing plane (09g: C.bx = the blade's motion, C.by = out from her) */
  if (C.mode === 'bill') { const d = _smA.copy(fw).transformDirection(camera.matrixWorldInverse); let a = Math.atan2(d.y, d.x), fl = C.flip;
    if (C.mir == null) C.mir = d.x < 0 ? -1 : 1; /* (1619, his: 'they turn and go weird directions'): the mirror is decided ONCE when the card starts -- it flipped mid-play whenever her travel crossed the screen's vertical */
    if (C.mir < 0) { a += Math.PI; fl = -fl; }
    m.position.copy(C.p); m.quaternion.copy(camera.quaternion); m.rotateZ(a); m.scale.set(C.k * fl, C.k * C.S.asp, 1); return; }
  if (C.mode === 'yaw') { _smZ.copy(camera.position).sub(C.p).addScaledVector(up, -_smB.copy(camera.position).sub(C.p).dot(up)); if (_smZ.lengthSq() < 1e-6) _smZ.copy(fw).negate(); _smZ.normalize();
    _smY.copy(up).multiplyScalar(Math.cos(SMSTY.tilt)).addScaledVector(_smZ, -Math.sin(SMSTY.tilt)); _smX.crossVectors(_smY, _smZ).normalize(); _smZ.crossVectors(_smX, _smY);
    m.position.copy(C.p); m.quaternion.setFromRotationMatrix(_smM.makeBasis(_smX, _smY, _smZ)); m.scale.set(C.k * C.flip, C.k * C.S.asp, 1); return; }
  if (C.mode === 'ground') { _smY.crossVectors(up, fw).normalize(); _smX.crossVectors(_smY, up).normalize();
    m.position.copy(C.p); m.quaternion.setFromRotationMatrix(_smM.makeBasis(_smX, _smY, up)); m.scale.set(C.k * C.flip, C.k * C.S.asp, 1); return; }
  /* 'v': one arm of the bow wave. back = her -travel turned vAng toward its side; +X runs up the arm to the apex (the painting's head forward) */
  const back = _smB.copy(fw).negate().applyAxisAngle(up, C.side * SMSTY.vAng), out = _smC.copy(back).addScaledVector(fw, back.dot(fw) * -1).normalize();
  _smX.copy(back).negate(); _smY.copy(up).multiplyScalar(Math.cos(SMSTY.vTilt)).addScaledVector(out, Math.sin(SMSTY.vTilt)); _smZ.crossVectors(_smX, _smY).normalize(); _smY.crossVectors(_smZ, _smX);
  m.position.copy(C.p).addScaledVector(back, C.k * .5); m.quaternion.setFromRotationMatrix(_smM.makeBasis(_smX, _smY, _smZ)); m.scale.set(C.k, C.k * C.S.asp * (C.side < 0 ? -1 : 1), 1); }
function smashCards(rdt) { for (const C of smCards) { if (!C.m.visible) continue; C.t += rdt;
  if (C.follow && C.follow(C) === false) C.follow = null;
  if (C.t < 0) { C.m.material.uniforms.uA.value = 0; smCardPose(C); continue; }
  const f = Math.floor(C.t * C.fps); if (f >= C.n) { C.m.visible = false; continue; }
  const D = C.S.dim; C.m.material.uniforms.uFrame.value = f; C.m.material.uniforms.uA.value = D && f >= D[0] && f <= D[1] ? D[2] : 1; smCardPose(C); } }
function smCardLayer(C) { const m = C.m, mt = m.material, behind = SMSTY.layer === 'BEHIND' && C.mode !== 'plane' /* (1619) a swing-plane card is IN the swing: not pushed behind her */, hit = !!C.S.hit;
  if (behind && !hit) m.position.addScaledVector(camera.getWorldDirection(_smA), SMSTY.back);
  const dt = behind && !hit; if (mt.depthTest !== dt || mt.stencilWrite !== behind) { mt.depthTest = dt; mt.stencilWrite = behind; mt.stencilRef = 1; mt.stencilFunc = THREE.NotEqualStencilFunc;
    mt.stencilFail = mt.stencilZFail = mt.stencilZPass = THREE.KeepStencilOp; mt.needsUpdate = true; } }
// a FOLLOW: the card rides `ahead` m in front of her at `hgt` m, along her heading, while this attack plays (or until its strike, `tillStrike`)
function smFollow(m, ahead, hgt, tillStrike) { return C => { const P = player; if (P.mel !== m || (tillStrike && m.struck)) return false;
  C.fw.copy(gravDir(_smV.set(Math.sin(m.h), 0, Math.cos(m.h)))); C.p.copy(P.pos).addScaledVector(C.fw, ahead).addScaledVector(gravDir(_smUp.set(0, 1, 0)), hgt); return true; }; }
// the STAGING at the launch frame (see above)
function smashStage(m) { const A = m.sm, v2 = SMSTY.sheets === 'V2', sn = smSwipe(), sw = SMSHEET[sn];
  /* m.tS: launch -> the strike pose (s), from smashGo */
  if (sw.ok) { const fps = clamp((sw.peak + .5) / m.tS, 10, 60), mode = sw.mode || (SMSTY.sprite === 'V' || (SMSTY.sprite === 'AUTO' && m.ix > 0) ? 'v' : 'bill');
    if (mode === 'v') for (const sd of [-1, 1]) smashSheet(sn, player.pos, { fps, mode, side: sd, size: sw.size * .85, follow: smFollow(m, .7, .85) });
    else smashSheet(sn, player.pos, { fps, mode, follow: mode === 'ground' ? smFollow(m, .3, .06) : smFollow(m, .55, 1) }); }
  const R = SMSHEET.ring2; if (v2 && m.ix > 0 && R.ok) smashSheet('ring2', player.pos, { fps: R.fps, delay: m.tS - (R.peak + .5) / R.fps, follow: smFollow(m, 1.1, .9, true) }); }
// every frame (the camera code in 10, real time -- the flare keeps animating through the hit-stop, as in the arcade): the kick, the ribbon, the flares
function smashCam() { const rn = performance.now() / 1000, rdt = DBG.dt || Math.min(.05, rn - (smFx.last || rn)); smFx.last = rn; const now = smFx.clk += rdt; /* DBG.dt: a fixed step for frame captures */
  if (SMCH.t > 0 && typeof arnRL === 'function' && arnRL()) SMCH.t = 0; /* (1671) the RL arena cam: a melee never turns the camera */
  if (SMCH.t > 0) { SMCH.t -= rdt; camYaw += Math.atan2(Math.sin(SMCH.tgt - camYaw), Math.cos(SMCH.tgt - camYaw)) * (1 - Math.exp(-9 * rdt)); }
  if (SMK.v.lengthSq() > 1e-6) { if (SHK.mode === 'FULL') camera.position.add(SMK.v); /* (SCREEN SHAKE) the melee camera KICK is a shake too: FULL only */ SMK.v.multiplyScalar(Math.exp(-16 * rdt)); }
  const S = smFx.segs; while (S.length && now - S[0].ta > smFx.life) S.shift();
  smFx.mesh.visible = S.length > 0 && !SMSHEET[smSwipe()].ok; /* his painted swipe replaces the ribbon */ smashCards(rdt);
  if (S.length) { const pos = smFx.geo.attributes.position.array, col = smFx.geo.attributes.color.array, view = _smC; let o = 0;
    const put = (p, c, k) => { pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z; col[o] = c[0] * k; col[o + 1] = c[1] * k; col[o + 2] = c[2] * k; o += 3; };
    const rows = [[-1, cosC('melee', SMCOL.cy)], [-.3, cosC('melee', SMCOL.core)], [.3, cosC('melee', SMCOL.core)], [1, cosC('melee', SMCOL.mg)]], ea = [], eb = []; /* (957) the MELEE cosmetic slot (03e) */
    for (const s of S) { const ka = 1 - (now - s.ta) / smFx.life, kb = 1 - (now - s.tb) / smFx.life; if (kb <= 0) continue;
      const d = _smA.copy(s.b).sub(s.a); if (d.lengthSq() < 1e-6) continue; view.copy(camera.position).sub(s.b); const side = d.cross(view).normalize();
      ea.length = eb.length = 0; for (const [f] of rows) { ea.push(s.a.clone().addScaledVector(side, f * smFx.w * Math.max(0, ka))); eb.push(s.b.clone().addScaledVector(side, f * smFx.w * kb)); }
      for (let r = 0; r < 3; r++) { const c0 = rows[r][1], c1 = rows[r + 1][1], fa = Math.max(0, ka), fb = kb;
        put(ea[r], c0, fa); put(eb[r], c0, fb); put(eb[r + 1], c1, fb); put(ea[r], c0, fa); put(eb[r + 1], c1, fb); put(ea[r + 1], c1, fa); } }
    for (let i = o; i < pos.length && i < o + 54; i++) pos[i] = 0;
    smFx.geo.setDrawRange(0, o / 3); smFx.geo.attributes.position.needsUpdate = smFx.geo.attributes.color.needsUpdate = true; }
  for (const F of smFx.flares) { if (!F.g.visible) continue; F.t += rdt; const fr = Math.floor(F.t * 30); /* STEPPED: 30 fps frames, the arcade look */
    if (fr > (F.full ? 6 : 3)) { F.g.visible = false; continue; }
    F.g.position.copy(F.p); F.g.quaternion.copy(camera.quaternion); const K = F.k;
    const sc = [.75, 1.15, 1.3, 1.1, .85, .6, .4][fr], fade = [1, 1, .9, .7, .45, .25, .12][fr];
    F.front.scale.setScalar(K * sc); F.front.rotation.z = F.rot + fr * .18; F.front.material.opacity = fade;
    F.back.scale.setScalar(K * sc * 1.05); F.back.rotation.z = F.rot - fr * .12 + .2; F.back.material.opacity = fade * .9;
    F.ring.scale.setScalar(K * 1.6); F.ring.u = fr / 7; F.ring.a = fr < 1 ? 0 : 1;
    F.lines.scale.setScalar(K * (1 + fr * .45)); F.lines.rotation.z = F.rot + .3; F.lines.material.opacity = fr < 1 ? .6 : fade; }
}
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { SMASH, SMSHEET, SMSTY, smCards, smashSheet, spawnWaspD: (x, z) => spawnWasp(x, z), smashSet, smFx, smashFlare, addGolem, camF }); }, 0); /* debug handles */
