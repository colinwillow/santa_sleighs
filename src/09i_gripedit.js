// ===== GRIP EDITOR (1406, Colin via the orchestrator: "a GRIP EDITOR in the perf / debug panel ... per hero x per weapon class ... sliders for the wrist, the
// gun's offset in the palm, each finger's curl, the index separately for the trigger ... saves live, EXPORT a row I paste to you, RESET TO AUTO").
// Everything here rides ON TOP of the automatic fit (the grip frame 09 gripFrame, the standard gun mount, the finger curl 09 gripCurl, and the 1384-1402
// stance layers: LONG GUN LEVEL, PISTOL IN LINE, RPG HEADING, the RAISED title hold). An entry of zeros = the auto fit exactly.
//   w: [pitch, yaw, roll] deg -- the WRIST, about the palm frame's own axes (pitch: across the knuckles, yaw: the gun's top, roll: along the fingers), so the
//      numbers mean the same on every rig
//   o: [fwd, up, side, roll] cm / deg -- the GUN in the palm: along its barrel, toward its top, out of the palm; roll about the barrel
//   f: [thumb, index, middle, ring, pinky] deg -- each finger's extra curl (+ = closed tighter round the grip), split over its three joints
//   trig: deg -- the index finger's last two joints only (the trigger pull), on top of f[1]
// Classes: pistol (pistol / uzi), dual, long (rifles, shotgun), mg, title (the select screen's held gun).
// GRIPS: the committed per-hero rows (Colin's exports land here). The 1394-1402 audit fixes are DEFAULTS for every hero (no hero needed a row of its own), so
// the table starts empty: every hero's starting point is the auto fit. A saved edit (localStorage santa.grips) replaces that hero + class's row.
const GRIPS = {
  // heroId: { pistol: { w: [0, 0, 0], o: [0, 0, 0, 0], f: [0, 0, 0, 0, 0], trig: 0 }, ... },
};
const GE = { on: (() => { try { return localStorage.getItem('santa.gripedit') !== '0'; } catch (e) { return true; } })(),
  saved: (() => { try { return JSON.parse(localStorage.getItem('santa.grips') || '{}') || {}; } catch (e) { return {}; } })(), ui: null, cam: false, handP: null, cls: null };
const GECLS = ['pistol', 'dual', 'long', 'mg', 'title', 'melee']; /* (1427) melee: the sword in her fist (the wrist sliders turn the BLADE; the fingers her sword hand) */
const GE0 = () => ({ w: [0, 0, 0], o: [0, 0, 0, 0], f: [0, 0, 0, 0, 0], trig: 0 });
function geClass() { if (typeof selecting !== 'undefined' && selecting) return 'title'; if (player.mel && !player.mel.sm && MEL.style === 'SWORD') return 'melee'; const w = weapon(); if (w === 'dual') return 'dual'; if (w === 'mg') return 'mg'; if (isLong()) return 'long'; if (isPis()) return 'pistol'; return null; }
function geRow(hero, cls) { const s = GE.saved[hero] && GE.saved[hero][cls]; if (s) return s.auto ? null : s; return (GRIPS[hero] && GRIPS[hero][cls]) || null; }
function geGet(cls = geClass()) { if (!GE.on || !cls) return null; const r = geRow(charId, cls); if (!r) return null; const e = GE0(); for (const k of ['w', 'o', 'f']) if (r[k]) r[k].forEach((v, i) => { e[k][i] = +v || 0; }); e.trig = +r.trig || 0; return e; }
function geSave() { try { localStorage.setItem('santa.grips', JSON.stringify(GE.saved)); } catch (e) {} }
const GEX = new THREE.Vector3(1, 0, 0), _geQ = new THREE.Quaternion(), _geQ2 = new THREE.Quaternion(), _geA = new THREE.Vector3(), _geB = new THREE.Vector3(), _geW = new THREE.Quaternion(), _geP = new THREE.Quaternion();
function geSides(cls) { return cls === 'melee' ? [ARMS.hand] : cls === 'dual' ? ['Right', 'Left'] : cls === 'title' && typeof TGA !== 'undefined' ? [TGA.side] : ['Right']; }
function geRotBone(b, axis, ang) { if (!ang) return; _geQ.setFromAxisAngle(axis, ang); b.getWorldQuaternion(_geW); b.parent.getWorldQuaternion(_geP); b.quaternion.copy(_geP.invert().multiply(_geQ.multiply(_geW))); b.updateMatrixWorld(true); }
// THE WRIST: after the arm layers, before the guns are placed from the hands (10, 08 titleGunArm)
// THE BLADE (melee class): the sword is placed off the fist BEFORE the arm layers (09 armSaberPlace), so its 'wrist' turns the blade itself in the palm frame:
// pitch about the knuckle line, yaw about the fingers' line, roll about the blade
function geBlade(F, up, e) { const E = geGet('melee'); if (geClass() !== 'melee' || !E || !(E.w[0] || E.w[1] || E.w[2])) return; const D = Math.PI / 180;
  for (const [ax, a] of [[F.z, E.w[0]], [F.x, E.w[1]], [up, E.w[2]]]) { if (!a) continue; _geQ.setFromAxisAngle(ax.clone().normalize(), a * D); up.applyQuaternion(_geQ); e.applyQuaternion(_geQ); } e.addScaledVector(up, -e.dot(up)).normalize(); }
function geWrist(clsIn) { const cls = clsIn || geClass(); if (cls === 'melee') return; const e = geGet(cls); if (!e || !(e.w[0] || e.w[1] || e.w[2])) return; const D = Math.PI / 180;
  for (const side of geSides(cls)) { const b = gripBones(side); if (!b) continue; model.updateMatrixWorld(true); const F = gripFrame(side); if (!F) continue;
    geRotBone(b.hand, F.up.clone().normalize(), e.w[1] * D); const F2 = gripFrame(side); geRotBone(b.hand, F2.z.clone().normalize(), e.w[0] * D); const F3 = gripFrame(side); geRotBone(b.hand, F3.x.clone().normalize(), e.w[2] * D); } }
// THE GUN IN THE PALM: a world matrix from the grip (09 gripWorld) -> nudged in the palm frame F; a gun on a standard joint: its local transform nudged
function geGripM(side, F, M) { const e = geGet(); if (!e || !(e.o[0] || e.o[1] || e.o[2] || e.o[3])) return M; M.decompose(_geA, _geQ2, _geB);
  _geA.addScaledVector(F.x, e.o[0] / 100).addScaledVector(F.up, e.o[1] / 100).addScaledVector(F.n, e.o[2] / 100); if (e.o[3]) _geQ2.multiply(_geQ.setFromAxisAngle(GEX, e.o[3] * Math.PI / 180)); /* the gun's own X: its barrel line */
  return M.compose(_geA, _geQ2, _geB); }
function geJoint(obj, bar) { const e = geGet(); if (!e || !(e.o[0] || e.o[1] || e.o[2] || e.o[3])) return; const b = (bar ? _geA.copy(bar) : _geA.set(-1, 0, 0)).normalize();
  obj.position.addScaledVector(b, e.o[0] / 100).add(_geB.set(0, e.o[1] / 100, 0)).add(new THREE.Vector3(0, 0, e.o[2] / 100)); if (e.o[3]) obj.quaternion.premultiply(_geQ.setFromAxisAngle(b, e.o[3] * Math.PI / 180)); }
function geJointM() { const e = geGet(); if (!e || !(e.o[0] || e.o[1] || e.o[2] || e.o[3])) return null; const M = new THREE.Matrix4().makeTranslation(-e.o[0] / 100, e.o[1] / 100, e.o[2] / 100); if (e.o[3]) M.multiply(new THREE.Matrix4().makeRotationX(e.o[3] * Math.PI / 180)); return M; }
// THE FINGERS: after the finger grip (09 gripCurl), each finger's extra curl split over its joints, about (its own line x the palm's normal)
function geFingers(clsIn) { const cls = clsIn || geClass(), e = geGet(cls); geHand(cls); if (!e) return; const D = Math.PI / 180;
  for (const side of geSides(cls)) { const b = gripBones(side); if (!b) continue; const F = gripFrame(side); if (!F) continue;
    ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].forEach((fn, i) => { const ch = []; for (let j = 1; j <= 3; j++) { let r = null; b.hand.traverse(o => { if (!r && o.isBone && o.name.endsWith(side + 'Hand' + fn + j)) r = o; }); if (r) ch.push(r); }
      if (!ch.length) return; const tot = e.f[i] * D; ch.forEach((bn, j) => { const kid = bn.children.find(o => o.isBone); if (!kid) return; bn.getWorldPosition(_geA); kid.getWorldPosition(_geB);
        const ax = _geB.sub(_geA).normalize().cross(F.n).normalize(); if (ax.lengthSq() < .5) return; geRotBone(bn, ax.clone(), tot / ch.length + (i === 1 && j >= 1 ? e.trig * D / 2 : 0)); }); }); } }
function geHand(cls) { if (!GE.cam) return; const s = geSides(cls || 'pistol')[0], b = gripBones(s); if (!b) return; GE.handP = b.hand.getWorldPosition(GE.handP || new THREE.Vector3()); GE.mq = model.getWorldQuaternion(GE.mq || new THREE.Quaternion()); }
// ---- the panel (perf PLAYER & MOVES: GRIP EDITOR): sliders for the CURRENT hero + class (or a picked class), live, saved on every change
const GESL = [['w', 0, 'WRIST PITCH', -60, 60, 1], ['w', 1, 'WRIST YAW', -60, 60, 1], ['w', 2, 'WRIST ROLL', -90, 90, 1], ['o', 0, 'GUN FWD cm', -8, 8, .1], ['o', 1, 'GUN UP cm', -8, 8, .1], ['o', 2, 'GUN OUT cm', -8, 8, .1], ['o', 3, 'GUN ROLL', -60, 60, 1],
  ['f', 0, 'THUMB', -40, 60, 1], ['f', 1, 'INDEX', -40, 60, 1], ['f', 2, 'MIDDLE', -40, 60, 1], ['f', 3, 'RING', -40, 60, 1], ['f', 4, 'PINKY', -40, 60, 1], ['trig', null, 'TRIGGER', -30, 60, 1]];
function geExport() { const rows = Object.entries(GE.saved).map(([h, c]) => { const k = Object.fromEntries(Object.entries(c).filter(([, v]) => v && !v.auto)); return Object.keys(k).length ? '  ' + h + ': ' + JSON.stringify(k) + ',' : null; }).filter(Boolean);
  return '// GRIPS rows (09i_gripedit.js), build ' + (typeof BUILD !== 'undefined' ? BUILD : '?') + '\n' + (rows.join('\n') || '  // (no edits saved)'); }
function geOpen() { if (GE.ui) { GE.ui.remove(); GE.ui = null; geCam(false); return; } const d = document.createElement('div'); GE.ui = d;
  d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;max-height:56vh;overflow:auto;z-index:99999;background:rgba(14,10,24,.94);border:1px solid #c4f;border-radius:10px;padding:8px 10px;font:12px/1.3 monospace;color:#eef;touch-action:pan-y';
  const stop = e => e.stopPropagation(); for (const ev of ['pointerdown', 'touchstart', 'keydown', 'wheel']) d.addEventListener(ev, stop);
  const live = () => GE.cls || geClass() || 'pistol', row = () => { const h = charId, c = live(); GE.saved[h] = GE.saved[h] || {}; let r = GE.saved[h][c]; if (!r || r.auto) { const t = GRIPS[h] && GRIPS[h][c]; r = GE.saved[h][c] = JSON.parse(JSON.stringify(t || GE0())); } return r; };
  const head = document.createElement('div'), sel = document.createElement('select'), cls = document.createElement('span'); sel.innerHTML = '<option value="">class: LIVE</option>' + GECLS.map(c => '<option>' + c + '</option>').join(''); sel.style.cssText = 'font:12px monospace;margin-left:6px';
  sel.onchange = () => { GE.cls = sel.value || null; paint(); }; head.append('GRIP EDITOR · ', cls, sel); d.append(head);
  const bar = document.createElement('div'); bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:6px 0';
  const btn = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'font:12px monospace;padding:4px 7px;background:#2a1840;color:#fff;border:1px solid #a6f;border-radius:6px'; b.onclick = f; bar.append(b); return b; };
  const onB = btn('', () => { GE.on = !GE.on; try { localStorage.setItem('santa.gripedit', GE.on ? '1' : '0'); } catch (e) {} paint(); }), camB = btn('', () => { geCam(!GE.cam); paint(); });
  btn('RESET TO AUTO', () => { const h = charId; GE.saved[h] = GE.saved[h] || {}; GE.saved[h][live()] = { auto: true }; geSave(); paint(); });
  btn('EXPORT', () => { ta.value = geExport(); ta.style.display = 'block'; ta.select(); try { navigator.clipboard && navigator.clipboard.writeText(ta.value); } catch (e) {} });
  btn('CLOSE', () => geOpen()); d.append(bar);
  const list = document.createElement('div'); d.append(list); const ta = document.createElement('textarea'); ta.style.cssText = 'display:none;width:100%;height:90px;font:11px monospace;margin-top:6px;background:#0a0814;color:#cfe'; d.append(ta);
  const inputs = GESL.map(([k, i, lab, lo, hi, st]) => { const r = document.createElement('label'); r.style.cssText = 'display:flex;align-items:center;gap:6px;margin:3px 0'; const n = document.createElement('span'); n.textContent = lab; n.style.cssText = 'width:96px;flex:none';
    const s = document.createElement('input'); s.type = 'range'; s.min = lo; s.max = hi; s.step = st; s.style.cssText = 'flex:1;min-width:0'; const v = document.createElement('span'); v.style.cssText = 'width:40px;text-align:right;flex:none';
    s.oninput = () => { const R = row(); if (i == null) R[k] = +s.value; else { R[k] = R[k] || GE0()[k]; R[k][i] = +s.value; } v.textContent = s.value; geSave(); }; r.append(n, s, v); list.append(r); return { k, i, s, v }; });
  const rd = document.createElement('div'); rd.style.cssText = 'margin:2px 0 4px;color:#ffd'; d.insertBefore(rd, list); setInterval(() => { if (!GE.ui) return; const L = typeof BAIM !== 'undefined' && BAIM.last; rd.textContent = live() === 'melee' ? 'MELEE: wrist sliders turn the BLADE. Last peak: ' + (L ? L.clip + '  blade off level-outward ' + L.before + '° (clip) -> ' + L.after + '° (now), elevation ' + L.elev + '°' : '(swing to measure)') : ''; }, 500);
  const paint = () => { cls.textContent = charId + ' · ' + live() + (GE.cls ? '' : ' (live)'); onB.textContent = 'EDITS ' + (GE.on ? 'ON' : 'OFF'); camB.textContent = 'CLOSE-UP ' + (GE.cam ? 'ON' : 'OFF');
    const r = geRow(charId, live()); for (const I of inputs) { const val = r ? (I.i == null ? +r[I.k] || 0 : (r[I.k] && +r[I.k][I.i]) || 0) : 0; I.s.value = val; I.v.textContent = val; } };
  paint(); document.body.append(d); }
// the CLOSE-UP: the camera on the hand (from where the end of last frame left it: the hook runs before this frame's arm layers)
function geCam(on) { GE.cam = on; if (typeof DBG === 'undefined') return; if (on) { GE.prevHook = DBG.camHook; DBG.camHook = (c) => { if (!GE.handP || !GE.mq) return; const off = new THREE.Vector3(-.25, .08, .75).applyQuaternion(GE.mq); c.position.copy(GE.handP).add(off); c.lookAt(GE.handP); c.updateMatrixWorld(true); }; }
  else if (DBG.camHook && GE.prevHook !== undefined) { DBG.camHook = GE.prevHook || null; GE.prevHook = undefined; } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'GRIP EDITOR ▸ (wrist / gun in palm / fingers, per hero + weapon)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); geOpen(); }); try { perfRow('PLAYER & MOVES', b); } catch (e) {} if (window.JAX) Object.assign(window.JAX, { GE, GRIPS, geExport, geOpen }); }, 0);
