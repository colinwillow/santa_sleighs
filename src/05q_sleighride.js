// ---------------------------------------------------------------- SANTA b133 (lane E): THE RIDE KIT for the SLEIGH, brought back from Cyanide's cut parts:
// 05l_mount (the flip-mount, the camera ease, the shared EXIT button, double-tap jump off, the ride watchdog; whole, keys santa.*) + the four rider
// helpers from 05m_bike (bkBones / bkRotW / bkAim / bkIK: hips on the seat, feet + hands by two-bone IK) + the hold-to-ride prompt ring (bkP).
// The bike itself stays cut (BIKE is still a stand-in in 00e_cut). Used by 05q_sleigh.
// ---------------------------------------------------------------- RIDE EASE (shared by the vehicles: the bike 05m, the jet 05q). His note: every camera pop on
// mount / dismount must EASE, never snap; and getting on is a short flip-jump into the seat, not a teleport.
//   camEaseStart(cam, who): on mount AND dismount (who = 'bike' / 'jet': only that vehicle's camEaseApply moves it, so two callers never double it), before that frame's vehicle / normal cam runs. Snapshots where the camera was.
//   camEaseApply(cam, dt, who): AFTER the vehicle cam (or the normal cam, after a dismount) has placed the camera this frame. Blends from the snapshot to it
//     (smoothstep over RIDE_EASE.camT), then does nothing. One shared state: a swap from one ride to another just restarts it.
//   flipMountStart(P, seat): seat = her seat's world point now. flipMountTick(P, dt, seat, seatQuat) -> true while she flips (it owns root + model),
//     false once she lands (the caller then seats her as usual). The arc rises flipH over the higher of start / seat; one front flip (2 pi) on model.rotation.x.
// Perf (BIKE section): MOUNT FLIP + CAM EASE on / off, CAM EASE s, FLIP s, FLIP HEIGHT. Remembered: santa.rideease.
const RIDE_EASE = { on: 1, camT: .5, flipT: .55, flipH: 1.6, back: 0, jumpOn: 1, landT: .16, arc: 1, flipEnd: .85, poseIn: .3, aim: 1 };   /* (2056, Colin on 2043: a slide PAST a parked jet 'shot her far forward, then SNAPPED back') aim: SLIDE INTO RIDE AIMED (1): the flip arc carries only the part of her speed that points AT the seat (the rest dropped: no fling down the slide line, then a yank back), and a slide boards a ride only when it is AHEAD of her slide; 0 = OLD (her whole velocity, any slide within reach) */   /* (Colin, Dec 10) arc: MOUNT JUMP FLIP ARC (1) / OLD (0): the leap leaves at her real velocity, the flip ends at flipEnd of the arc, her seated pose blends in over the last poseIn */   /* (1281) jumpOn: landing on / over a seat mounts her (no flip; a landT settle) */   /* back: 0 = a FRONT flip (+ about X tips her head forward on these +Z-forward rigs; 1195 had it backwards) */
try { const s = JSON.parse(localStorage.getItem('santa.rideease') || 'null'); if (s) for (const k in RIDE_EASE) if (typeof s[k] === 'number') RIDE_EASE[k] = s[k]; } catch (e) {}
function rideEaseSave() { try { localStorage.setItem('santa.rideease', JSON.stringify(RIDE_EASE)); } catch (e) {} }
const _reP = new THREE.Vector3(), _reR = new THREE.Vector3();
const RE_CAM = { t: -1, who: '', p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 0 }, RE_FLIP = { t: -1, a: new THREE.Vector3(), q: new THREE.Quaternion(), n: 0 }, _reV = new THREE.Vector3(), _reQ = new THREE.Quaternion();
function camEaseStart(cam, who) { if (!RIDE_EASE.on || !cam) { RE_CAM.t = -1; return; } RE_CAM.dur = RIDE_EASE.arc ? Math.max(RIDE_EASE.camT, RIDE_EASE.flipT + .1) : RIDE_EASE.camT; /* FLIP ARC: the camera eases over the whole leap */ RE_CAM.who = who || ''; RE_CAM.p.copy(cam.position); RE_CAM.q.copy(cam.quaternion); RE_CAM.fov = cam.fov; RE_CAM.t = 0; }
function camEaseApply(cam, dt, who) { if (RE_CAM.t < 0 || !cam || (who || '') !== RE_CAM.who) return; RE_CAM.t += dt; const D = RE_CAM.dur || RIDE_EASE.camT, u = D > .01 ? Math.min(1, RE_CAM.t / D) : 1;
  if (u >= 1) { RE_CAM.t = -1; return; } const s = u * u * (3 - 2 * u);
  cam.position.lerpVectors(RE_CAM.p, _reV.copy(cam.position), s); cam.quaternion.slerpQuaternions(RE_CAM.q, _reQ.copy(cam.quaternion), s); }
function camEaseActive() { return RE_CAM.t >= 0; }
function flipMountStop() { if (RE_FLIP.t >= 0 && model) model.rotation.x = 0; RE_FLIP.t = -1; }
function flipMountStart(P, seat, flip = true) { rideTapReset(); RE_FLIP.flip = !!flip; if (!RIDE_EASE.on && flip) { RE_FLIP.t = -1; return; } RE_FLIP.a.copy(P.pos); (RE_FLIP.v0 || (RE_FLIP.v0 = new THREE.Vector3())).set(P.vel.x, 0, P.vel.z); RE_FLIP.u = 0; RE_FLIP.q.copy(root.quaternion); RE_FLIP.t = 0; RE_FLIP.pv = null; RE_FLIP.n++; if (flip) try { sfxSet('whoosh', .35, 1.1, .9); } catch (e) {} }
function flipMountTick(P, dt, seat, seatQuat) { if (RE_FLIP.t < 0) return false; RE_FLIP.t += dt; const u = Math.min(1, RE_FLIP.t / Math.max(RE_FLIP.flip ? .1 : .02, RE_FLIP.flip ? RIDE_EASE.flipT : RIDE_EASE.landT));
  if (u >= 1) { RE_FLIP.t = -1; if (model) model.rotation.x = 0; return false; }
  if (!RE_FLIP.flip) { const e = u * u * (3 - 2 * u); root.position.lerpVectors(RE_FLIP.a, seat, e); if (seatQuat) root.quaternion.slerpQuaternions(RE_FLIP.q, seatQuat, e);   /* JUMP ON: a short settle, no flip */
    if (model) { model.position.set(0, -.75 * e, 0); model.rotation.set(0, 0, 0); } P.pos.copy(root.position); P.vel.set(0, 0, 0); return true; }
  RE_FLIP.u = u; const arc = !!RIDE_EASE.arc, e = arc ? u : u * u * (3 - 2 * u), top = Math.max(RE_FLIP.a.y, seat.y) + RIDE_EASE.flipH;   /* a quadratic Bezier: start -> (mid, top) -> seat */
  _reV.lerpVectors(RE_FLIP.a, seat, .5).setY(2 * top - .5 * (RE_FLIP.a.y + seat.y));
  if (arc) { /* FLIP ARC: linear in time (the smoothstep's zero start speed was a freeze before the leap) and the control point set so the arc LEAVES at her
     run / slide velocity (B'(0) = 2 (C - a) / T = v0), its carry capped at 70 % of the way to the seat (+.4 m) -- the leap flows straight out of the move */
    const T = Math.max(.1, RIDE_EASE.flipT), v0 = rideCarryV(RE_FLIP.a, seat), cx = RE_FLIP.a.x + v0.x * T * .5, cz = RE_FLIP.a.z + v0.z * T * .5, dx = cx - _reV.x, dz = cz - _reV.z, d = Math.hypot(dx, dz), cL = Math.hypot(seat.x - RE_FLIP.a.x, seat.z - RE_FLIP.a.z), cap = RIDE_EASE.aim ? Math.min(cL * .7 + .4, cL * .9) : cL * .7 + .4;   /* (AIMED) the carry never reaches past the seat */
    const k = d > cap ? cap / d : 1, mixK = Math.min(1, Math.hypot(v0.x, v0.z) / 3); _reV.x += dx * k * mixK; _reV.z += dz * k * mixK; }
  const w = 1 - e; root.position.set(w * w * RE_FLIP.a.x + 2 * w * e * _reV.x + e * e * seat.x, w * w * RE_FLIP.a.y + 2 * w * e * _reV.y + e * e * seat.y, w * w * RE_FLIP.a.z + 2 * w * e * _reV.z + e * e * seat.z);
  if (seatQuat) root.quaternion.slerpQuaternions(RE_FLIP.q, seatQuat, e);
  if (model) { const pv = reHipPivot(); const fu = RIDE_EASE.arc ? Math.min(1, u / RIDE_EASE.flipEnd) : u; model.rotation.set((RIDE_EASE.back ? -1 : 1) * Math.PI * 2 * (1 - (1 - fu) * (1 - fu)), 0, 0);   /* FLIP ARC: the turn is done just before the seat */ model.updateMatrix();   /* one front flip, fast off the ground, settling into the seat */
    _reR.copy(pv).applyEuler(model.rotation); model.position.copy(pv).sub(_reR); model.position.y -= .75 * e; }   /* (Colin, 1295: 'she rotates around her root instead of her hips') pivot = her HIPS: position = pivot - R * pivot (as the on-foot flips, 10) */
  P.pos.copy(root.position); P.vel.set(0, 0, 0); return true; }
/* (2056 SLIDE INTO RIDE AIMED) the leap's carried velocity: only its component toward the seat (never away from it), so the arc can't overshoot down the slide line */
const _reCV = new THREE.Vector3();
function rideCarryV(a, seat) { const v = RE_FLIP.v0; if (!RIDE_EASE.aim) return v; const dx = seat.x - a.x, dz = seat.z - a.z, L = Math.hypot(dx, dz); if (L < 1e-4) return _reCV.set(0, 0, 0); const al = Math.max(0, (v.x * dx + v.z * dz) / L); return _reCV.set(dx / L * al, 0, dz / L * al); }
/* the slide-in gate every ride shares: the ride's nearest point (x, z) is ahead of her slide (or she is on it), not beside / behind her */
function rideSlideAhead(P, x, z) { if (!RIDE_EASE.aim || !P.slideDir) return true; const dx = x - P.pos.x, dz = z - P.pos.z, L = Math.hypot(dx, dz); return L < .5 || (dx * P.slideDir.x + dz * P.slideDir.z) / L > .3; }
// her hips in the model's own (unrotated) frame, scaled into root's; smoothed so the pose's sway does not jitter the arc (the on-foot flip's method, 10_update)
function reHipPivot() { let h = null; try { const bn = typeof bkBones === 'function' ? bkBones() : null; h = bn && bn.hips; } catch (e) {}
  if (h) { model.updateMatrixWorld(true); h.getWorldPosition(_reP); model.worldToLocal(_reP); _reP.multiply(model.scale); } else _reP.set(0, .95, 0);
  if (!RE_FLIP.pv) RE_FLIP.pv = _reP.clone(); else RE_FLIP.pv.lerp(_reP, .35); return RE_FLIP.pv; }
// (Colin, 1299) DISMOUNT = DOUBLE-TAP JUMP, every ride (bike 05m, jet 05q, any future mount): "you double tap jump ... she jumps off the thing". While
// riding, rideJumpTap() reads this frame's jump tap (input.jump: the right-pad tap, LTAP, Space, pad A): the FIRST tap keeps its ride meaning at once (no
// wait: the bike's boost, the jet's own), a SECOND within RIDE_DT.win s = true -> the caller throws her off (a real jump, the ride's momentum, airborne).
// The mount clears it (a tap before getting on never counts). Perf BIKE: DISMOUNT: DOUBLE TAP / BUTTON ONLY, EXIT BUTTON: SHOW / HIDE, DOUBLE TAP WINDOW.
const RIDE_DT = { on: 1, win: .3, btn: 1, last: -1e9, n: 0 };   /* btn: EXIT BUTTON SHOW (Colin 1301: keep it) */
try { const s = JSON.parse(localStorage.getItem('santa.ridedt') || 'null'); if (s) for (const k of ['on', 'win', 'btn']) if (typeof s[k] === 'number') RIDE_DT[k] = s[k]; } catch (e) {}
function rideDtSave() { try { localStorage.setItem('santa.ridedt', JSON.stringify({ on: RIDE_DT.on, win: RIDE_DT.win, btn: RIDE_DT.btn })); } catch (e) {} }
function rideTapReset() { RIDE_DT.last = -1e9; }
function rideJumpTap() { if (!input.jump || !RIDE_DT.on) return false; const now = performance.now(); if (now - RIDE_DT.last < RIDE_DT.win * 1000) { RIDE_DT.last = -1e9; RIDE_DT.n++; return true; } RIDE_DT.last = now; return false; }
function rideExitBtnOn() { return !RIDE_DT.on || !!RIDE_DT.btn; }   /* BUTTON ONLY always shows it */
// (Colin, 1301: "once I get off the object my orientation is all screwy ... she's running sideways ... her torso bending, spinning, twisting") ONE clean
// on-foot state on EVERY dismount (bike: hold / double tap / knocked off / death; jet: button / double tap / eject / crash): the mount flip stopped; the
// model's local offset + rotation zeroed (the flip's hips pivot, its x spin); her root = only her heading yaw (no vehicle pitch / lean / roll), facing her
// travel when she leaves moving; the strafe / aim / throw facing locks cleared (combat facing, the air-stick strafe, a flip); the bones are left to her clip
// (the vehicle IK / twist only ever writes bones her clips key, so the next mixer update replaces it; NOT Skeleton.pose: it restores bind-time WORLD matrices -- her at the origin -- and she vanished).
function resetOnFoot(P, yaw) { flipMountStop(); RE_FLIP.pv = null;
  if (model) { model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.quaternion.identity(); }
  const hs = Math.hypot(P.vel.x, P.vel.z); P.yaw = hs > 1.5 ? Math.atan2(P.vel.x, P.vel.z) : yaw; root.rotation.set(0, P.yaw, 0); root.updateMatrixWorld(true);   /* (the BUG, 1301) never root.quaternion.setFromEuler here: its change callback re-derives the Euler from the quaternion -- for |yaw| > 90 deg that is (180, 180 - yaw, 180), and the on-foot code then sets only .y: she faced 180 - 2 yaw off (sideways / backwards). rotation.set already updates the quaternion. */
  P.combatT = 0; P.combatYaw = P.yaw; P.aimNow = false; P.throwYaw = null; P.airStickA = null; P.airStickT = 0; P.aflip = null; P.rideOffs = (P.rideOffs || 0) + 1;
  try { if (typeof QN !== 'undefined' && QN.held && !gb) QN.held = false; } catch (e) {}   /* a throw aim latched with no thumb on the grenade button: let it go */
  RIDE_WD.offAt = performance.now(); RIDE_WD.airT = 0; }
// (Colin, 1301: "the exit button is fine, it's a bit more obvious than double tapping ... it should feel intentional, reachable but not crowded, off to the
// side, and look like it belongs") ONE EXIT button for every ride (the bike, the jet, any mount: rideExitReg(name, isRiding, getOff)). Its HOME is the
// right-hand WEAPON column: right-aligned with the weapon pill (#wswap), ABOVE the stack (clear of its - button) when the stack sits low (portrait), BELOW
// it when the stack sits high under the minimap (landscape); never on the minimap or the grenade button (#bombbtn), never down in the right pad's thumb
// zone. Read from those rects while it shows (rotation / resize follow). The HUD's frame language: a dark-glass HEX, cyan rim, magenta corner ticks, a
// door-and-arrow glyph + EXIT. It eases in / out (opacity + scale; no CSS filter). Shows while riding when EXIT BUTTON: SHOW (default) or BUTTON ONLY.
const RIDE_EXIT = { el: null, on: false, who: [], n: 0, ht: 0, at: '' };
function rideExitReg(name, active, exit) { RIDE_EXIT.who.push({ name, active, exit }); }
// (Colin, Dec 20: "big fat ugly button ... make it stylized just like the other ones, fit it somewhere that makes sense") THE SLEIGH DOCK TABS: EXIT (every
// ride) and the sleigh's CALL / COMING / AUTO (05q jvAutoBtn) are glass tabs IN the bottom dock (05s HUDL core bar: robot / goggles / jet / bike), the same
// size, rim, shadow and line icons, a tiny label under the icon (the T+CRT button's). They join HUDL.ids, so the dock lays them out (it skips hidden ones).
// Without the core bar (HUD LAYOUT: OLD) they are the glass pill (#hbsum / #gog) at the old computed spots.
function slDockCss() { if (document.getElementById('slDockCss')) return; const st = document.createElement('style'); st.id = 'slDockCss'; const B = ['#rideExit', '#slAuto'], q = k => B.map(b => k.replace(/@/g, b)).join(', ');
  st.textContent = q('@') + ' { position: fixed; width: 48px; height: 40px; border-radius: 20px; box-sizing: border-box; flex-direction: column; align-items: center; justify-content: center; background: rgba(10,14,10,.22); border: 1px solid rgba(255,255,255,.22); color: rgba(255,255,255,.7); opacity: var(--hudop, .85); box-shadow: 0 2px 0 rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.12); z-index: 6; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }'
    + ' ' + q('@ svg') + ' { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; display: block; }'
    + ' ' + q('@ small') + ' { font: 800 6.5px/1 system-ui, sans-serif; letter-spacing: .08em; margin-top: 2px; }'
    + ' ' + q('body.corebar @') + ' { width: 46px; height: 46px; border-radius: 23px; border: 1px solid rgba(255,255,255,.34); background-color: rgba(10,14,10,.3); color: rgba(255,214,244,.92); box-shadow: none; }'
    + ' ' + q('body.corebar.cdock @') + ' { width: 58px; height: 46px; border-radius: 16px 16px 0 0; border-bottom: 0; background-color: rgba(12,14,22,.55); background-image: linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,0) 55%); box-shadow: inset 0 1px 0 rgba(255,255,255,.18); }'
    + ' ' + q('html.dk body.corebar @') + ' { width: calc(46px * var(--dk)); height: calc(46px * var(--dk)); border-radius: calc(23px * var(--dk)); }'
    + ' ' + q('html.dk body.corebar.cdock @') + ' { width: calc(58px * var(--dk)); height: calc(46px * var(--dk)); border-radius: calc(16px * var(--dk)) calc(16px * var(--dk)) 0 0; }'
    + ' ' + q('html.dk body.corebar @ svg') + ' { width: calc(22px * var(--dk)); height: calc(22px * var(--dk)); }'
    + ' #slAuto.coming { border-color: rgba(54,244,255,.8); color: #bff; } #slAuto.coming svg { animation: slPulse 1.1s ease-in-out infinite; }'
    + ' @keyframes slPulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .45; transform: scale(.88); } }'
    + ' ' + q('html body.corebar.cdock @.sloff, html body.corebar @.sloff, html body @.sloff') + ' { display: none !important; }   /* hidden (05s hudlStyle forces display: flex on every dock id) */'
    + ' #slGift, #dvDeliver { position: fixed; box-sizing: border-box; border-radius: 50%; flex-direction: column; align-items: center; justify-content: center; background: rgba(10,14,10,.3); border: 1px solid rgba(255,255,255,.3); color: #ffd0ee; opacity: var(--hudop, .85); touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }'
    + ' #slGift { width: 36px; height: 36px; z-index: 8; } #slGift svg { width: 19px; height: 19px; } #slGift.gift { border-color: rgba(54,244,255,.8); background: rgba(54,244,255,.2); color: #bff; }'
    + ' #dvDeliver { width: 50px; height: 50px; z-index: 8; border-color: #36eeff; } #dvDeliver svg { width: 24px; height: 24px; }'
    + ' #slGift svg, #dvDeliver svg { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; display: block; } #dvDeliver small { font: 800 6.5px/1 system-ui, sans-serif; letter-spacing: .08em; margin-top: 2px; color: rgba(255,255,255,.8); }'
    + ' #dvCount { background: rgba(10,14,10,.3) !important; border: 1px solid rgba(255,255,255,.3) !important; }'
    + ' body.selecting #slGift, body.selecting #dvDeliver, body.selecting #dvCount { display: none !important; }'
    + ' body.selecting #slAuto, body.selecting #rideExit, html.recmode #slAuto, html.recmode #rideExit, body.film #slAuto, body.film #rideExit { display: none !important; }';
  document.head.appendChild(st); }
function slDockJoin(id) { try { if (typeof HUDL === 'undefined' || HUDL.ids.includes(id)) return; const i = HUDL.ids.indexOf('rideExit'); if (id === 'slAuto' && i >= 0) HUDL.ids.splice(i, 0, id); else HUDL.ids.push(id); } catch (e) {} }   /* the sleigh tab, then EXIT at the end */
function slShow(b, d) { if (b.style.display !== d) b.style.display = d; b.classList.toggle('sloff', d === 'none'); }
function slDocked() { return document.body.classList.contains('corebar'); }
const SLICON = { exit: '<svg viewBox="0 0 24 24"><path d="M10.5 4H5v16h5.5"/><path d="M9.5 12h11M17 8.5l3.5 3.5-3.5 3.5"/></svg>',
  sleigh: '<svg viewBox="0 0 24 24"><path d="M4.5 7.5v6h12L19.5 8"/><path d="M2.5 18H18a3 3 0 0 0 3-3"/><path d="M7.5 13.5V18M14.5 13.5V18"/><path d="M9 7.5V4.5h4.5v3"/></svg>',
  gift: '<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="9.5" rx="1"/><path d="M3.5 7.5h17v3h-17zM12 7.5V20"/><path d="M12 7.5C10.8 4.6 7.5 4 7.5 5.9 7.5 7.3 10 7.5 12 7.5c2 0 4.5-.2 4.5-1.6 0-1.9-3.3-1.3-4.5 1.6"/></svg>',
  bomb: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="14" r="6.5"/><path d="M15 9.5l3-3M18.5 3v1.6M21 5.5l-1.6.4"/></svg>',
  auto: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><path d="M3.8 11h6M14.2 11h6M12 14.2v6"/></svg>' };
function rideExitEl() { if (RIDE_EXIT.el) return RIDE_EXIT.el; slDockCss(); const b = document.createElement('div'); b.id = 'rideExit'; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'get off');
  b.innerHTML = SLICON.exit + '<small>EXIT</small>';
  b.className = 'sloff'; b.style.cssText = 'left:0;top:0;display:none;opacity:0;transform:scale(.8);transition:opacity .22s ease,transform .22s cubic-bezier(.3,1.4,.5,1);pointer-events:none';
  const go = e => { e.preventDefault(); e.stopPropagation(); if (!RIDE_EXIT.on) return; for (const W of RIDE_EXIT.who) if (W.active()) { try { sfxSet('ui', .4, .9, 1); } catch (er) {} W.exit(); break; } };
  b.addEventListener('pointerdown', go); b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); document.body.appendChild(b); slDockJoin('rideExit'); return (RIDE_EXIT.el = b); }
function rideExitPlace(b) { if (slDocked()) { RIDE_EXIT.at = ''; return; } const W = innerWidth, H = innerHeight, vis = e => !!e && e.style.display !== 'none' && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
  const ws = document.getElementById('wswap'), bb = document.getElementById('bombbtn'), mp = document.getElementById('thudmap'), ref = vis(ws) ? ws.getBoundingClientRect() : vis(bb) ? bb.getBoundingClientRect() : null;
  const right = ref ? ref.right : W - 14, left = Math.round(right - 48), low = ref ? ref.top + ref.height / 2 > H * .45 : true;
  let top = !ref ? H * .3 : low ? ref.top - 40 - 50 : ref.bottom + 16;   /* low stack: above it, past its - button; high stack: below it */
  const mapB = vis(mp) ? mp.getBoundingClientRect().bottom + 10 : 10;
  for (const e of [bb, mp]) { if (!vis(e)) continue; const r = e.getBoundingClientRect(); if (left < r.right + 6 && left + 48 > r.left - 6 && top < r.bottom + 8 && top + 40 > r.top - 8) top = low ? r.top - 48 : r.bottom + 10; }
  top = Math.round(clamp(top, mapB, H * .62 - 40));   /* never in the lower right pad's thumb zone */
  const at = left + ',' + top; if (at !== RIDE_EXIT.at) { RIDE_EXIT.at = at; b.style.left = left + 'px'; b.style.top = top + 'px'; } }
// (Colin, 1305: "got off ... everything twisted ... tried to throw a bomb, it got stuck ... just floating there") THE RIDE WATCHDOG: for 15 s after any
// dismount it checks (once a frame): a mount FLIP still running while she rides nothing ('flip'); her root's Euler flipped ('euler'); AIRBORNE and moving
// < .35 m vertically over 1 s while no jetpack / wall run / grind / knockdown and no hover budget left ('float'). Any of them: logged to the FPS chip
// ("STUCK: <why>"), resetOnFoot, and a float gets a push down (gravity takes her back) and any latched throw aim released.
const RIDE_WD = { offAt: -1e9, airT: 0, last: 0, note: '', noteT: -1e9, n: 0 };
function rideWatch(gdt) { const now = performance.now(), dt = Math.min(.25, gdt || 0); RIDE_WD.last = now;   /* GAME time (the frame's dt): a slow frame never fakes a hang */
  if (now - RIDE_WD.offAt > 15000 || typeof player === 'undefined') return; const P = player;
  if (RIDE_EXIT.who.some(W => { try { return W.active(); } catch (e) { return false; } })) { RIDE_WD.airT = 0; return; }
  let why = ''; if (flipMountActive()) why = 'flip'; else if (Math.abs(root.rotation.x) > 1.5 || Math.abs(root.rotation.z) > 1.5) why = 'euler';
  else { const free = !P.grounded && P.pos.y - floorBelow(P.pos.x, P.pos.z, P.pos.y + .1) > .3 /* resting on a kerb before 'grounded' catches up is not a float */ && !(typeof JET !== 'undefined' && JET.on) && !P.wr && !P.grind && !P.kd && !P.down;
    let hang = !!P.hoverOn || !!input.firing || !!input.aiming; try { hang = hang || (typeof gb !== 'undefined' && !!gb) || (typeof airNadeHang === 'function' && !!airNadeHang()); } catch (e) {}   /* the designed hangs (her jet feet while shooting / aiming / an air bomb held) are budgeted ~2.6 s: give them 4 */
    if (!free) RIDE_WD.airT = 0; else { if (!RIDE_WD.airT) RIDE_WD.y0 = RIDE_WD.y1 = P.pos.y; RIDE_WD.airT += dt; RIDE_WD.y0 = Math.min(RIDE_WD.y0, P.pos.y); RIDE_WD.y1 = Math.max(RIDE_WD.y1, P.pos.y);
      if (RIDE_WD.y1 - RIDE_WD.y0 > .35) RIDE_WD.airT = 0; else if (RIDE_WD.airT > (hang ? 4 : 1)) why = 'float'; } }   /* airborne and her height never moved .35 m in 1 s = hanging there (a jump's arc moves far more) */
  if (!why) return; RIDE_WD.info = { why, y0: RIDE_WD.y0, y1: RIDE_WD.y1, y: P.pos.y, vy: P.vel.y, airT: RIDE_WD.airT, hov: P.hoverOn, hb: P.hoverB, since: now - RIDE_WD.offAt }; RIDE_WD.airT = 0; RIDE_WD.n++; RIDE_WD.note = 'STUCK: ' + why + ' (' + RIDE_WD.n + ')'; RIDE_WD.noteT = now; try { console.warn('[ride] ' + RIDE_WD.note); } catch (e) {}
  const t0 = RIDE_WD.offAt; resetOnFoot(P, P.yaw); RIDE_WD.offAt = t0; if (why === 'float') { P.vel.y = Math.min(P.vel.y, -2); P.hoverB = 0; } }
setTimeout(() => { if (typeof fpsChip !== 'function') return; fpsChip = (fc => function (fps, worst, more) { RIDE_WD.chips = (RIDE_WD.chips || 0) + 1; const n = performance.now() - RIDE_WD.noteT < 12000 ? RIDE_WD.note + ' · ' : ''; const r = fc.call(this, fps, worst, n + (more || '')); try { if (n && typeof FPSC !== 'undefined' && FPSC.el.style.display !== 'none' && !FPSC.el.textContent.includes('STUCK')) { FPSC.el.textContent += '\n' + RIDE_WD.note; FPSC.el.style.whiteSpace = 'pre'; } } catch (e) {} return r; })(fpsChip); }, 0);   /* the mini / clean chip shows only the fps: the note goes on anyway */
function rideExitTick(dt, watch) { if (watch) try { rideWatch(dt); } catch (e) {}   /* the watchdog: one caller a frame (05m bikePost, the frame's dt) */ const b = rideExitEl(), want = RIDE_EXIT.who.some(W => { try { return W.active(); } catch (e) { return false; } }) && rideExitBtnOn() && !(typeof selecting !== 'undefined' && selecting);
  if (want !== RIDE_EXIT.on) { RIDE_EXIT.on = want; clearTimeout(RIDE_EXIT.ht);
    if (want) { rideExitPlace(b); slShow(b, 'flex'); b.style.pointerEvents = 'auto'; requestAnimationFrame(() => requestAnimationFrame(() => { if (RIDE_EXIT.on) { b.style.opacity = ''; b.style.transform = 'scale(1)'; } })); }
    else { b.style.opacity = '0'; b.style.transform = 'scale(.8)'; b.style.pointerEvents = 'none'; RIDE_EXIT.ht = setTimeout(() => { if (!RIDE_EXIT.on) slShow(b, 'none'); }, 260); } }
  else if (want && ++RIDE_EXIT.n % 15 === 0) rideExitPlace(b); }
function flipMountU() { return RE_FLIP.t >= 0 ? (RE_FLIP.u || 0) : 1; }
function flipMountActive() { return RE_FLIP.t >= 0; }
// (1281) JUMP ON, shared by the bike + the jet: she is in the air, coming down, her feet within r of the seat across and from just under the saddle to ~1 m above it
function seatLandCheck(P, seatW, r = .8) { if (!RIDE_EASE.jumpOn || P.grounded || P.vel.y > .5) return false;
  return Math.hypot(P.pos.x - seatW.x, P.pos.z - seatW.z) < r && P.pos.y > seatW.y - .5 && P.pos.y < seatW.y + 1.1; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'MOUNT FLIP + CAM EASE (off = the old snap): ' + (RIDE_EASE.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE_EASE.on = RIDE_EASE.on ? 0 : 1; lb(); rideEaseSave(); }); perfRow('BIKE', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'MOUNT JUMP: ' + (RIDE_EASE.arc ? 'FLIP ARC (leaves at her speed, the flip done before the seat, the seated pose blends in, a landing squash)' : 'OLD'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE_EASE.arc = RIDE_EASE.arc ? 0 : 1; lc(); rideEaseSave(); }); perfRow('BIKE', c); }
  { const c = document.createElement('button'), lc = () => c.textContent = 'SLIDE INTO RIDE: ' + (RIDE_EASE.aim ? 'AIMED (boards only a bike / jet ahead of the slide; the leap carries only her speed toward the seat)' : 'OLD (any slide within reach; the leap carried her whole slide speed: flung forward, then yanked back)'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE_EASE.aim = RIDE_EASE.aim ? 0 : 1; lc(); rideEaseSave(); }); perfRow('BIKE', c); }
  { const c = document.createElement('button'), lc = () => c.textContent = 'JUMP-ON MOUNT (land on the seat = riding, no flip; bike + jet): ' + (RIDE_EASE.jumpOn ? 'ON' : 'OFF'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE_EASE.jumpOn = RIDE_EASE.jumpOn ? 0 : 1; lc(); rideEaseSave(); }); perfRow('BIKE', c); }
  { const c = document.createElement('button'), lc = () => c.textContent = 'MOUNT FLIP: ' + (RIDE_EASE.back ? 'BACK' : 'FRONT'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE_EASE.back = RIDE_EASE.back ? 0 : 1; lc(); rideEaseSave(); }); perfRow('BIKE', c); }
  for (const [k, lb] of [['on', v => 'DISMOUNT: ' + (v ? 'DOUBLE TAP JUMP' : 'BUTTON ONLY')], ['btn', v => 'EXIT BUTTON (every ride): ' + (v ? 'SHOW' : 'HIDE (shows anyway with BUTTON ONLY)')]]) { const c = document.createElement('button'), l = () => c.textContent = lb(RIDE_DT[k]); l();
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE_DT[k] = RIDE_DT[k] ? 0 : 1; l(); rideDtSave(); }); perfRow('BIKE', c); }
  if (typeof perfStep === 'function') perfStep('DOUBLE TAP WINDOW (s)', () => RIDE_DT.win, v => { RIDE_DT.win = v; rideDtSave(); }, .02, .15, .6, v => (+v).toFixed(2), 'BIKE');
  if (typeof perfStep === 'function') for (const [l, k, st, lo, hi] of [['MOUNT CAM EASE (s)', 'camT', .05, 0, 1.5], ['MOUNT FLIP (s)', 'flipT', .05, .2, 1.5], ['MOUNT FLIP HEIGHT', 'flipH', .1, 0, 4], ['JUMP-ON SETTLE (s)', 'landT', .02, .02, .6]])
    perfStep(l, () => RIDE_EASE[k], v => { RIDE_EASE[k] = v; rideEaseSave(); }, st, lo, hi, v => (+v).toFixed(2), 'BIKE'); }, 0);

// ---- (from Cyanide 05m_bike) the rider's bones + two-bone IK; the bike's own cache moved onto SLRB (BIKE is a stand-in here)
const SLRB = { bnM: null, bn: null };
const _bkQ = new THREE.Quaternion(), _bkQ2 = new THREE.Quaternion(), _bkQ3 = new THREE.Quaternion(), _bkC = new THREE.Vector3(), _bkD = new THREE.Vector3(), _bkE = new THREE.Vector3();
function bkBones() { const B = SLRB; if (B.bnM === model) return B.bn; B.bnM = model; B.bn = null; if (!model) return null;
  const f = n => { let b = null; model.traverse(o => { if (!b && o.isBone && o.name.endsWith(n)) b = o; }); return b; };
  const o = { hips: f('Hips'), sp: f('Spine'), sp1: f('Spine1'), sp2: f('Spine2'), neck: f('Neck'), ul: f('LeftUpLeg'), ll: f('LeftLeg'), fl: f('LeftFoot'), ur: f('RightUpLeg'), lr: f('RightLeg'), fr: f('RightFoot'),
    al: f('LeftArm'), fal: f('LeftForeArm'), hl: f('LeftHand'), ar: f('RightArm'), far: f('RightForeArm'), hr: f('RightHand') };
  if (o.hips && o.ul && o.ll && o.fl && o.ur && o.lr && o.fr && o.al && o.fal && o.hl && o.ar && o.far && o.hr) B.bn = o; return B.bn; }
function bkRotW(b, R) { b.parent.getWorldQuaternion(_bkQ2); b.getWorldQuaternion(_bkQ3); _bkQ3.premultiply(R); b.quaternion.copy(_bkQ2.invert().multiply(_bkQ3)); b.updateMatrixWorld(true); }
function bkAim(b, from, to) { b.getWorldPosition(_bkE); _bkC.subVectors(from, _bkE).normalize(); _bkD.subVectors(to, _bkE).normalize(); bkRotW(b, _bkQ.setFromUnitVectors(_bkC, _bkD)); }
function bkIK(A, Bn, Cn, T, pole) { const a = A.getWorldPosition(new THREE.Vector3()), b = Bn.getWorldPosition(new THREE.Vector3()), c = Cn.getWorldPosition(new THREE.Vector3());
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = new THREE.Vector3().subVectors(T, a), L = clamp(d.length(), 1e-3, (l1 + l2) * .999); d.normalize();
  const pp = pole.clone().addScaledVector(d, -pole.dot(d)); if (pp.lengthSq() < 1e-6) pp.set(0, 1, 0); pp.normalize();
  const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), knee = a.clone().addScaledVector(d, l1 * ca).addScaledVector(pp, l1 * Math.sqrt(1 - ca * ca));
  bkAim(A, b, knee); Cn.getWorldPosition(c); Bn.getWorldPosition(b); bkAim(Bn, c, a.clone().addScaledVector(d, L)); }
// ---- (from Cyanide 05m_bike) the press-and-hold prompt ring (a picture of the sleigh, no words; while nobody presses, a faint arc runs round it once every 2.4 s = hold me): the HUD's glass + its cyan fill (Dec 20: no red + gold)
const bkP = document.createElement('div'); bkP.id = 'bikeprompt';
bkP.style.cssText = 'position:fixed;left:0;top:0;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:42px;display:none;align-items:center;justify-content:center;flex-direction:column;pointer-events:none;z-index:25;border:1px solid rgba(255,255,255,.3);background:rgba(10,14,10,.3);font:800 12px/1.1 system-ui,sans-serif;color:#fff;letter-spacing:.08em';
bkP.innerHTML = '<svg width="150" height="150" viewBox="0 0 150 150" style="position:absolute;left:-36px;top:-36px;overflow:visible"><circle cx="75" cy="75" r="64" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="6"/><circle class="hf" cx="75" cy="75" r="64" fill="none" stroke="#36eeff" stroke-width="7" stroke-linecap="round" transform="rotate(-90 75 75)" stroke-dasharray="402.1" stroke-dashoffset="402.1"/></svg><span class="t" style="width:46px;height:46px">' + SLICON.sleigh + '</span>'; { const g = bkP.querySelector('.t svg'); g.style.cssText = 'width:100%;height:100%;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round'; }
document.body.appendChild(bkP); const bkPf = bkP.querySelector('.hf'), bkPt = bkP.querySelector('.t');
