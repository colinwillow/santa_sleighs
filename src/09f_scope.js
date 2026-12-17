// ---------------------------------------------------------------- THE SNIPER SCOPE (build 891, his: "a SNIPER SCOPE ... a quick press-up-and-release is a
// normal hip shot, repeatable fast; HOLD the aim ~1 s and the SCOPE comes up -- a physical scope tube swings up in front of the camera, like the old WW1 / WW2
// Call of Duty sniper, then a magnified view. Scoped, the right thumb gives full 3-D aim; release fires. Gamepad / desktop: hold LT (right mouse) = scope,
// R3 = an extra zoom step"). The RIFLE (the semi-auto long gun with the laser) is the sniper; the scope is its alone.
//   TOUCH: the RF hold (09) past SCOPE.hold s opens it; while it is up the thumb DRAGS the aim (raw pointer deltas, 1:1 with the view, finer when zoomed),
//          no vertical assist, no lock, no far-down cancel; the lift fires down the scope's centre ray (a lift while the tube is still rising = the fast
//          scope shot); then it eases down. A quick tap never opens it.
//   PAD / DESKTOP (TPS): ADS (LT / right mouse) with the rifle = the scope; the camera's own 3-D aim, slowed by the zoom; R3 / the mouse wheel = zoom 2.
//   RENDER (phone-safe): ONE pass -- the camera moves to her eye and the fov narrows (base / zoom); her body hides while it is fully up. The TUBE is a
//          real open cylinder that swings up from below the view (the CoD move); once up a CSS radial-gradient ring + a thin reticle take the edges
//          (no filter, no render target). Perf panel (PLAYER & MOVES): SCOPE HOLD TIME, SCOPE ZOOM 1 / 2, SCOPE TUBE, SCOPE SWAY.
const SCOPE = { trig: 'CENTRE', cr: .22, prog: 0, rStep: 0, armed: false, lockT: -9, wasWant: false, hold: 1, holds: [.6, .8, 1, 1.3], z1: 4, z1s: [3, 4, 6], z2: 8, z2s: [6, 8, 12], tube: true, sway: true,
  k: 0, want: false, src: null, step: 1, yaw: 0, pitch: 0, fire: false, up: .28, down: .2, hid: false, px: null, py: null, sw: 0, n: 0, last: null };
try { const s = JSON.parse(localStorage.getItem('santa.scope') || '{}'); for (const k of ['trig', 'hold', 'z1', 'z2', 'tube', 'sway']) if (s[k] !== undefined) SCOPE[k] = s[k]; } catch (e) {}
function scopeSave() { try { localStorage.setItem('santa.scope', JSON.stringify({ trig: SCOPE.trig, hold: SCOPE.hold, z1: SCOPE.z1, z2: SCOPE.z2, tube: SCOPE.tube, sway: SCOPE.sway })); } catch (e) {} }
function scopeGun() { return typeof weapon === 'function' && weapon() === 'rifle' && !selecting && !(typeof BIKE !== 'undefined' && (BIKE.on || BIKE.ride)) && !player.kd && !player.down; }
const scopeZoom = () => SCOPE.step === 2 ? SCOPE.z2 : SCOPE.z1;
function scopeE() { const k = SCOPE.k; return k * k * (3 - 2 * k); }
// the aim's own slow-down for the stick / mouse (06): 1 off the scope, 1 / zoom fully in
function scopeSens() { return 1 - (1 - 1 / scopeZoom()) * scopeE(); }
// TOUCH (build 917, his redesign): SCOPE TRIGGER CENTRE-RETURN (default) -- push up = aiming (a release there is the normal shot, ALWAYS, however long);
// bring the thumb BACK DOWN TO THE PAD'S CENTRE while still holding: the scope CLICKS into place (then the drag aim; the release fires down it). Like
// assembling a gun: a mechanical ratchet winds up with the return (ticks climbing in pitch), a heavy CLICK-CLACK at the centre + a haptic tick; the
// scope going down = a lighter release click. On the pad: an OUTER ring (the shot zone's edge) and a CENTRE ring that a third ring tightens onto as
// the thumb returns, snapping lit on the lock (scopeRings). HOLD = the old timer (SCOPE HOLD TIME), kept as a fallback.
function scopeArm() { SCOPE.armed = false; SCOPE.prog = 0; SCOPE.rStep = 0; } /* relFire: a new hold */
function scopeOpen() { const P = player; SCOPE.want = true; SCOPE.src = 'touch'; SCOPE.yaw = P.yaw; SCOPE.pitch = P.shotT != null && clock - P.shotT < .5 ? (P.shotPitch || 0) : 0; SCOPE.px = SCOPE.py = null; SCOPE.n++; }
function scopeHoldTick() { if (SCOPE.want || !scopeGun() || TPS.on) return;
  if (SCOPE.trig === 'HOLD') { if (RF.t < SCOPE.hold) return; scopeOpen(); try { sfxSet('whoosh', .18, 1.5, 1.7); sfxSet('clang', .12, 1.8, 2); } catch (e) {} haptic(8); return; }
  const r = Math.hypot(pads.R.x, pads.R.y); if (!SCOPE.armed) { if (r > FIRE.at - .05) SCOPE.armed = true; else return; }
  const p = clamp((FIRE.at - r) / (FIRE.at - SCOPE.cr), 0, 1), st = Math.floor(p * 7); SCOPE.prog = p;
  if (st > SCOPE.rStep && st < 7) { try { sfxSet('ui', .16 + .05 * st, .62 + st * .07, .66 + st * .07); sfxSet('imp_metal', .05 + .012 * st, 2.1 + st * .1, 2.2 + st * .1); } catch (e) {} } /* the ratchet: a tooth per seventh, winding up */
  SCOPE.rStep = st;
  if (p >= 1) { scopeOpen(); SCOPE.lockT = clock; try { sfxSet('clang', .42, .78, .84); sfxSet('mhit', .3, .7, .75); setTimeout(() => { try { sfxSet('clang', .3, 1.18, 1.25); sfxSet('imp_metal', .2, 1.4, 1.5); } catch (e) {} }, 75); } catch (e) {} haptic(16); } } /* CLICK ... CLACK */
// the lift (relFire): fire down the scope; it eases down
function scopeLift() { if (!SCOPE.want || SCOPE.src !== 'touch') return false; SCOPE.fire = true; SCOPE.want = false; return true; }
function scopeCancel() { SCOPE.want = false; SCOPE.fire = false; }
// the touch drag: raw pointer deltas of the right pad's finger, while the scope is up
addEventListener('pointermove', e => { if (!SCOPE.want || SCOPE.src !== 'touch' || pads.R.id === null || e.pointerId !== pads.R.id) return;
  if (SCOPE.px !== null) { const per = camera.fov * Math.PI / 180 / Math.max(200, innerHeight) * SCOPE.drag; SCOPE.yaw -= (e.clientX - SCOPE.px) * per; SCOPE.pitch = clamp(SCOPE.pitch - (e.clientY - SCOPE.py) * per, -1.2, 1.2); }
  SCOPE.px = e.clientX; SCOPE.py = e.clientY; }, { passive: true });
SCOPE.drag = 1.15; /* a touch past 1:1 -- the thumb's short travel */
addEventListener('wheel', e => { if (SCOPE.want && SCOPE.src === 'tps') SCOPE.step = e.deltaY < 0 ? 2 : 1; }, { passive: true });
// the scope's view line in her frame: yaw / pitch (+ the breathing sway, fully in) -> a WORLD direction
const _scD = new THREE.Vector3(), _scE = new THREE.Vector3(), _scM = new THREE.Matrix4(), _scQ = new THREE.Quaternion(), _scU = new THREE.Vector3(), _scT = new THREE.Vector3();
function scopeDir(out) { const e = scopeE(), sw = SCOPE.sway ? (scopeZoom() / 4) * e : 0, t = clock;
  const y = SCOPE.yaw + sw * .0022 * Math.sin(t * .9) + sw * .0009 * Math.sin(t * 2.3), p = SCOPE.pitch + sw * .0016 * Math.sin(t * 1.3 + 1);
  return gravDir(out.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p))).normalize(); }
let scHead = null, scHeadId = null;
function scopeEye(out) { const P = player; if (scHeadId !== charId || (scHead && !scHead.parent)) { scHead = null; scHeadId = charId; if (model) model.traverse(o => { if (!scHead && o.isBone && /Head$/.test(o.name)) scHead = o; }); }
  if (scHead && model) { scHead.getWorldPosition(out); out.addScaledVector(gravUp(P.pos, _scU), .06); } else out.copy(gravPt(_scT.set(P.pos.x, P.pos.y + 1.62, P.pos.z)));
  return out.addScaledVector(scopeDir(_scD), .28); }
// PAD / DESKTOP: the scope rides ADS; its aim is the camera's (camYaw / TPS.pitch)
function scopeTick(dt) { const P = player, gun = scopeGun();
  if (TPS.on) { const w = gun && ADS.on && !HOL.on; if (w && !SCOPE.want) { SCOPE.n++; try { sfxSet('whoosh', .18, 1.5, 1.7); } catch (e) {} } SCOPE.want = w; SCOPE.src = w ? 'tps' : SCOPE.src;
    if (w) { const yaw = Math.atan2(camF.x, camF.z); SCOPE.yaw = yaw; SCOPE.pitch = -TPS.pitch + .04; } if (!w) SCOPE.step = 1; }
  else if (SCOPE.src === 'tps') { SCOPE.want = false; SCOPE.src = null; }
  if (!gun) SCOPE.want = false;
  if (SCOPE.want && SCOPE.src === 'touch') { if (!RF.hold || pads.R.id === null) { /* the hold ended some other way (a swap, a knock-down): no shot */ if (!SCOPE.fire) SCOPE.want = false; } else P.yaw = SCOPE.yaw; }
  SCOPE.k = SCOPE.want ? Math.min(1, SCOPE.k + dt / SCOPE.up) : Math.max(0, SCOPE.k - dt / SCOPE.down);
  const full = scopeE() > .92; if (full !== SCOPE.hid && model) { SCOPE.hid = full; model.visible = !full; }
  if (SCOPE.wasWant && !SCOPE.want && SCOPE.src === 'touch') { try { sfxSet('clang', .2, 1.45, 1.55); sfxSet('ui', .2, 1.3, 1.35); } catch (e) {} } SCOPE.wasWant = SCOPE.want; /* the release click */
  scopeHud(); scopeRings(); }
// the shot (09 relShot, first): straight down the scope's centre ray, from the muzzle onto what the ray meets first (an enemy / a target on the line, else
// the level / the cube, else 300 m out) -- parallax-correct, zero spread
function scopeShot(dir, muzzle) { const tps = SCOPE.want && SCOPE.src === 'tps'; if (!SCOPE.fire && !tps) return false; SCOPE.fire = false;
  const eye = scopeEye(_scE).clone(), d = scopeDir(new THREE.Vector3()), far = Math.min(300, rayHitD(eye, d, 300)); let hit = far, who = 'world';
  for (const C of aimCands(true)) { if (aimGone(C)) continue; const p = C.pt(), t = _scT.copy(p).sub(eye).dot(d); if (t < .5 || t > hit) continue; const off = _scT.copy(eye).addScaledVector(d, t).distanceTo(p); if (off < (C.r || .6) * 1.1) { hit = t; who = C.name; } }
  const at = eye.addScaledVector(d, isFinite(hit) ? hit : 300); dir.copy(at).sub(muzzle).normalize(); SCOPE.last = { d: +(isFinite(hit) ? hit : 300).toFixed(1), who, zoom: scopeZoom() }; return true; }
// THE CAMERA (the loop, after the frame's own camera): her eye, the scope's line, the narrow lens -- blended in on the tube's ease
function scopeCam(cam) { const e = scopeE(); if (e <= .001) { if (SCOPE.tm) SCOPE.tm.visible = false; return; }
  const eye = scopeEye(_scE), d = scopeDir(_scD); _scT.copy(eye).add(d); _scM.lookAt(eye, _scT, gravUp(player.pos, _scU)); _scQ.setFromRotationMatrix(_scM);
  const f = e * e; cam.position.lerp(eye, f); cam.quaternion.slerp(_scQ, f);
  const base = cam.fov / Math.max(.3, 1 - (1 - ADS.fov) * ADS.k), fov = cam.fov + (base / scopeZoom() - cam.fov) * f; /* the zoom off the plain lens, not the ADS-narrowed one */ if (Math.abs(cam.fov - fov) > .001) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true);
  scopeTube(cam, e); }
// THE TUBE: an open cylinder (dark metal, black inside) in front of the lens, swung up from below as it comes up; faded out under the ring once up
function scopeTube(cam, e) { if (!SCOPE.tube) { if (SCOPE.tm) SCOPE.tm.visible = false; return; }
  if (!SCOPE.tm) { const g = new THREE.Group(), L = .34, r = .062;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, L, 28, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x07080a, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true }));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, .012, 8, 32), new THREE.MeshBasicMaterial({ color: 0x23272d, depthTest: false, depthWrite: false, transparent: true })); rim.position.z = -L / 2;
    const rim2 = rim.clone(); rim2.position.z = L / 2; g.add(body, rim, rim2); for (const m of g.children) m.renderOrder = 999; g.userData.mats = g.children.map(m => m.material); scene.add(g); SCOPE.tm = g; }
  const g = SCOPE.tm, s = 1 - e, a = clamp((1 - e) / .18, 0, 1); /* swung up from below + tipped, then dissolved into the ring over the last 18% */
  g.visible = a > .01; if (!g.visible) return; for (const m of g.userData.mats) m.opacity = a;
  g.position.set(0, -.34 * s * s - .015 * s, -.36 - .05 * s); g.quaternion.setFromAxisAngle(_scU.set(1, 0, 0), -1.05 * s * s); g.position.applyMatrix4(cam.matrixWorld); g.quaternion.premultiply(cam.quaternion); }
// THE RING + RETICLE (CSS): a radial-gradient vignette, two hairlines, a post and two mil dots; faded in over the tube's last stretch
function scopeHud() { const e = scopeE(), a = clamp((e - .78) / .2, 0, 1);
  if (!SCOPE.el) { const d = document.createElement('div'); d.id = 'scopehud';
    d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:19;opacity:0;display:none;background:radial-gradient(circle at 50% 50%, transparent 0, transparent 44vmin, rgba(0,0,0,.72) 45vmin, #000 47.5vmin)';
    const ln = 'position:absolute;background:rgba(10,12,14,.9)';
    d.innerHTML = `<div style="${ln};left:50%;top:6vmin;bottom:6vmin;width:1.5px;margin-left:-.75px"></div><div style="${ln};top:50%;left:calc(50% - 44vmin);right:calc(50% - 44vmin);height:1.5px;margin-top:-.75px"></div>`
      + `<div style="${ln};left:50%;top:50%;width:5px;height:24vmin;margin-left:-2.5px;margin-top:2.2vmin"></div>`
      + ['-6vmin', '6vmin'].map(o => `<div style="position:absolute;left:calc(50% + ${o});top:50%;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:rgba(10,12,14,.9)"></div>`).join('')
      + '<div class="z" style="position:absolute;left:50%;bottom:9vmin;transform:translateX(-50%);font:800 10px/1 system-ui;letter-spacing:.2em;color:rgba(200,240,255,.55)"></div>';
    document.body.appendChild(d); SCOPE.el = d; SCOPE.zl = d.querySelector('.z'); }
  const el = SCOPE.el, show = a > .005; if ((el.style.display !== 'none') !== show) el.style.display = show ? 'block' : 'none'; if (!show) { if (XH.el && XH.el.style.visibility === 'hidden' && SCOPE.xhHid) { XH.el.style.visibility = ''; SCOPE.xhHid = false; } return; }
  const o = a.toFixed(2); if (el.style.opacity !== o) el.style.opacity = o; const z = scopeZoom() + 'x'; if (SCOPE.zl.textContent !== z) SCOPE.zl.textContent = z;
  if (XH.el && a > .5 && XH.el.style.visibility !== 'hidden') { XH.el.style.visibility = 'hidden'; SCOPE.xhHid = true; } }
// THE PAD RINGS (touch, the rifle, CENTRE-RETURN): at the right pad's centre while she holds -- the OUTER ring = the shot zone's edge (FIRE.at), the CENTRE
// ring = the scope zone; a third ring tightens from the outer onto the centre with the return (its fill rising), and the centre snaps lit on the lock
function scopeRings() { const R = pads.R, on = SCOPE.trig === 'CENTRE' && scopeGun() && !TPS.on && R.id !== null && (RF.hold || clock - SCOPE.lockT < .35) && (SCOPE.armed || SCOPE.want);
  if (!SCOPE.rg) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:24;display:none';
    const ring = (c) => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;border-radius:50%;box-sizing:border-box;' + c; d.appendChild(e); return e; };
    SCOPE.rg = d; SCOPE.rO = ring('border:2px solid rgba(160,230,255,.35)'); SCOPE.rC = ring('border:2px solid rgba(160,230,255,.55)'); SCOPE.rT = ring('border:3px solid rgba(120,240,255,.9)'); document.body.appendChild(d); }
  const d = SCOPE.rg; if ((d.style.display !== 'none') !== on) d.style.display = on ? 'block' : 'none'; if (!on) return;
  d.style.transform = `translate(${R.ox}px, ${R.oy}px)`; const set = (e, rad) => { const w = (rad * 2).toFixed(1) + 'px', m = (-rad).toFixed(1) + 'px'; if (e.style.width !== w) { e.style.width = e.style.height = w; e.style.left = e.style.top = m; } };
  const ro = FIRE.at * PAD_R, rc = SCOPE.cr * PAD_R, locked = SCOPE.want || clock - SCOPE.lockT < .35, p = locked ? 1 : SCOPE.prog;
  set(SCOPE.rO, ro); set(SCOPE.rC, rc); set(SCOPE.rT, ro + (rc - ro) * p);
  SCOPE.rC.style.background = locked ? 'rgba(120,240,255,.55)' : `rgba(120,240,255,${(.08 + .3 * p).toFixed(2)})`; SCOPE.rC.style.borderColor = locked ? '#bff6ff' : 'rgba(160,230,255,.55)';
  SCOPE.rT.style.opacity = locked ? '0' : (.35 + .65 * p).toFixed(2); d.style.opacity = locked && !RF.hold ? Math.max(0, 1 - (clock - SCOPE.lockT) / .35).toFixed(2) : '1'; }
// PERF PANEL (PLAYER & MOVES)
setTimeout(() => { if (typeof perfRow !== 'function') return; const mk = (lbl, click) => { const b = document.createElement('button'); b.textContent = lbl(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); click(); scopeSave(); b.textContent = lbl(); }); perfRow('PLAYER & MOVES', b); };
  const nx = (L, v) => L[(L.indexOf(v) + 1) % L.length];
  mk(() => 'SCOPE TRIGGER: ' + (SCOPE.trig === 'CENTRE' ? 'CENTRE-RETURN' : 'HOLD'), () => { SCOPE.trig = SCOPE.trig === 'CENTRE' ? 'HOLD' : 'CENTRE'; });
  mk(() => 'SCOPE HOLD TIME ' + SCOPE.hold + ' s (HOLD trigger)', () => { SCOPE.hold = nx(SCOPE.holds, SCOPE.hold); });
  mk(() => 'SCOPE ZOOM 1: ' + SCOPE.z1 + 'x', () => { SCOPE.z1 = nx(SCOPE.z1s, SCOPE.z1); });
  mk(() => 'SCOPE ZOOM 2: ' + SCOPE.z2 + 'x', () => { SCOPE.z2 = nx(SCOPE.z2s, SCOPE.z2); });
  mk(() => 'SCOPE TUBE ' + (SCOPE.tube ? 'ON' : 'OFF'), () => { SCOPE.tube = !SCOPE.tube; });
  mk(() => 'SCOPE SWAY ' + (SCOPE.sway ? 'ON' : 'OFF'), () => { SCOPE.sway = !SCOPE.sway; });
  if (window.JAX) Object.assign(window.JAX, { SCOPE, scopeDir: () => scopeDir(new THREE.Vector3()), scopeEye: () => scopeEye(new THREE.Vector3()).clone() }); }, 0);
