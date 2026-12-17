// ================================================================ RESCUED FIXES (SANTA b114) -- small general fixes Cyanide had parked in parts the port cut
// (b103). Each block names where it came from; the full list is in README.md "Rescued from the cut". This part is LAST on purpose (the CFREE marker).

// ---- FIRST-TAP MUSIC (from 05za_construct 1141-1164, Colin on Cyanide 2028: 'the song only started on his SECOND tap'). 00's FTU eats the first tap,
// so 10's pointerdown music starter never saw it: start the music INSIDE that eaten gesture (iOS wants play() in the touch), and retry on its touchend / click.
function musTry(ev) { try { if (typeof MUSIC === 'undefined' || !MUSIC.on || MUSIC.started || selecting) return; if (typeof musicStart === 'function') musicStart(); const el = MUSIC.el; if (!el) return;
    const p = el.play(); if (p && p.then) p.then(() => { MUSIC.started = true; }, () => {}); } catch (e) {} }
for (const ev of ['touchend', 'click']) addEventListener(ev, () => { if (!(typeof MUSIC !== 'undefined' && MUSIC.started)) musTry(ev); }, { capture: true, passive: true });
setTimeout(() => { try { if (typeof audio === 'function') { const a0 = audio; let inA = false; audio = function () { const r = a0.apply(this, arguments);
      if (!inA && typeof FTU !== 'undefined' && FTU.eating && typeof MUSIC !== 'undefined' && MUSIC.on && !MUSIC.started && typeof musicStart === 'function') { inA = true; try { musTry('ftu'); } catch (e) {} inA = false; } return r; }; } } catch (e) {} }, 0);

// ---- conTone (from 05za_construct 2715-2718): the synth one-shot the QUICK PLAY trapdoor's iris tones play (08 qdTick); was a silent stub
function conTone(type, f0, f1, dur, vol, lp = 1800, dest = null) { try { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), fl = AC.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); fl.type = 'lowpass'; fl.frequency.value = lp;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.08, dur * .25)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(dest || OUT()); o.start(t); o.stop(t + dur + .05); } catch (e) {} }

// ---- SPLASH perf rows (from 08h_wake 86-90): splash.js reads santa.splash / santa.splashStyle, but nothing could set them
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => { let off = false; try { off = localStorage.getItem('santa.splash') === 'OFF'; } catch (e) {} b.textContent = 'SPLASH: ' + (off ? 'OFF' : 'ON (the MAJIA sting, once per launch)'); }; l();   /* (2028) splash.js */
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); let off = false; try { off = localStorage.getItem('santa.splash') === 'OFF'; localStorage.setItem('santa.splash', off ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('TITLE', b);
  const n = document.createElement('button'); n.textContent = 'SPLASH NOW (replay the MAJIA sting)'; n.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { window.majiaPlay && window.majiaPlay(); } catch (er) {} }); perfRow('TITLE', n); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), cur = () => { try { return localStorage.getItem('santa.splashStyle') === 'SIMPLE' ? 'SIMPLE' : 'SCENE'; } catch (e) { return 'SCENE'; } }, l = () => b.textContent = 'SPLASH STYLE: ' + (cur() === 'SCENE' ? 'SCENE (the arms draw the mark)' : 'SIMPLE (the mark fades in on black)'); l();   /* (2061) splash.js */
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.splashStyle', cur() === 'SCENE' ? 'SIMPLE' : 'SCENE'); } catch (er) {} l(); }); perfRow('TITLE', b); }, 0);

// ---- SCORE CALLOUTS (from 08d_score 8-74, the callout half; Cyanide's account XP / run screen stays cut): the kept parts' cyScore() events
// (combo x10 / x20, triple slam, wall-run slam, rail gunner, hive / core down ...) float a big stacked callout again
const SCORE_EVENTS = {
  kill:          { v: 5,   say: null },                      // every kill (no callout: the combo counter shows them)
  wallrun_slam:  { v: 150, say: 'WALL RUN SLAM' },          // a wall run off into a slam
  slam_multi3:   { v: 200, say: 'TRIPLE SLAM', per: 50 },   // 3+ enemies with one slam (+50 each past 3)
  combo10:       { v: 100, say: 'COMBO x10' },
  combo20:       { v: 250, say: 'COMBO x20' },
  grind:         { v: 10,  say: 'GRIND', quiet: 1 },          // per 2 s on a rail (a small callout)
  grind_kill:    { v: 75,  say: 'RAIL GUNNER' },              // a kill while grinding
  hive_kill:     { v: 300, say: 'HIVE DOWN' },
  core_kill:     { v: 500, say: 'CORE DOWN' },
  beacon_arm:    { v: 150, say: 'BEACON ARMED' },
  coop_revive:   { v: 100, say: 'REVIVE', mine: 1 },          // only when it is HER revive of a teammate (detail.by === 'me')
  flag_cap:      { v: 300, say: 'FLAG CAPTURED' },
  match_win:     { v: 500, say: 'VICTORY' },
  robugs_wave_cleared: { v: 200, say: 'WAVE CLEARED' },
  robugs_kill:   { v: 0 }, robugs_start: { v: 0 }, robugs_round_reached: { v: 0 }, robugs_run_over: { v: 0 }, robugs_card: { v: 0 },
};
const SCORE = { run: null, last: null, key: 'santa.score', calls: [], el: null, scr: null, wasSel: true, lastWR: -9, grindT: 0, slam: null };
function cyScore(id, o) { try { window.dispatchEvent(new CustomEvent('cy:score', { detail: Object.assign({ id, mode: (SCORE.run && SCORE.run.mode) || 'solo', t: Date.now() }, o || {}) })); } catch (e) {} }
window.addEventListener('cy:score', e => { try { scoreOn(e.detail || {}); } catch (er) { console.warn('[score]', er); } });

function scoreNow() { return performance.now() / 1000; }
function scoreOn(d) { const R = SCORE.run; if (!R || selecting) return; const E = SCORE_EVENTS[d.id]; if (d.id === 'robugs_start') R.mode = 'robugs';
  if (d.id === 'kill') { const P = player; if (P && P.grind) scoreAdd('grind_kill'); if (SCORE.slam) SCORE.slam.k++; if (d.n === 10) scoreAdd('combo10'); else if (d.n === 20) scoreAdd('combo20'); }
  if (d.id === 'slam') { const t = scoreNow(); if (t - SCORE.lastWR < 1.5 && (d.h || 0) > 1.5) scoreAdd('wallrun_slam'); SCORE.slam = { t, k: 0 }; return; }
  if (!E) return; if (E.mine && d.by !== 'me') return; scoreAdd(d.id); }
function scoreAdd(id, extra) { const R = SCORE.run, E = SCORE_EVENTS[id]; if (!R || !E) return; const v = E.v + (extra || 0); R.pts += v; const T = R.ev[id] || (R.ev[id] = { n: 0, p: 0 }); T.n++; T.p += v;
  if (E.say && v > 0) scoreCall(E.say, v, E.quiet); }
// the slam's kills land over a few frames: count them for 0.7 s, then judge
function scoreSlamTick() { const S = SCORE.slam; if (!S || scoreNow() - S.t < .7) return; SCORE.slam = null; if (S.k >= 3) scoreAdd('slam_multi3', (S.k - 3) * SCORE_EVENTS.slam_multi3.per); }

// ---------------------------------------------------------------- the CALLOUTS (in play): big, short, stacked
function scoreEl() { if (SCORE.el) return SCORE.el; const st = document.createElement('style'); st.textContent = `
#cycall { position: fixed; left: 0; right: 0; top: calc(env(safe-area-inset-top) + 21%); z-index: 22; pointer-events: none; display: flex; flex-direction: column; align-items: center; gap: 2px; }
#cycall div { font: 900 italic 22px/1.05 system-ui, sans-serif; letter-spacing: .08em; color: #fff; text-shadow: 0 0 10px rgba(54,244,255,.8), 0 2px 0 #000; white-space: nowrap; animation: cyCall 1.5s cubic-bezier(.2,1.5,.4,1) forwards; }
#cycall div b { color: #36f4ff; margin-left: .35em; } #cycall div.q { font-size: 14px; opacity: .85; }
@keyframes cyCall { 0% { opacity: 1; transform: scale(1.6); } 12% { opacity: 1; transform: scale(1); } 78% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(-14px); } }
@media (orientation: landscape) { #cycall { top: calc(env(safe-area-inset-top) + 16%); } #cycall div { font-size: 19px; } }
#cyscore { position: fixed; inset: 0; z-index: 45; display: none; align-items: center; justify-content: center; background: radial-gradient(ellipse at 50% 45%, rgba(8,4,20,.72), rgba(2,0,8,.94)); font-family: system-ui, sans-serif; color: #fff; }
#cyscore.on { display: flex; }
#cyscore .box { width: min(92vw, 420px); max-height: 92vh; overflow: auto; padding: 18px 18px 14px; border: 1px solid rgba(54,244,255,.35); border-radius: 14px; background: rgba(10,6,24,.86); box-shadow: 0 0 40px rgba(54,244,255,.12); }
#cyscore h2 { margin: 0 0 10px; font: 900 italic 24px/1 system-ui, sans-serif; letter-spacing: .1em; color: #36f4ff; text-align: center; }
#cyscore .rows { display: flex; flex-direction: column; gap: 3px; min-height: 40px; }
#cyscore .row { display: flex; justify-content: space-between; font: 800 12px/1.5 system-ui, sans-serif; letter-spacing: .12em; animation: cyRow .25s ease-out; }
#cyscore .row i { font-style: normal; color: #9fb3c8; margin-left: 6px; } #cyscore .row b { color: #36f4ff; }
@keyframes cyRow { 0% { opacity: 0; transform: translateX(-12px); } 100% { opacity: 1; transform: none; } }
#cyscore .tot { display: flex; justify-content: space-between; margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,.12); font: 900 italic 18px/1 system-ui, sans-serif; letter-spacing: .08em; }
#cyscore .xp { margin-top: 14px; } #cyscore .xph { display: flex; justify-content: space-between; font: 800 11px/1 system-ui, sans-serif; letter-spacing: .16em; color: #c9d4e0; margin-bottom: 6px; }
#cyscore .bar { height: 12px; border-radius: 6px; background: rgba(255,255,255,.08); overflow: hidden; border: 1px solid rgba(54,244,255,.3); }
#cyscore .bar i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #36f4ff, #ff3ad2); }
#cyscore .lvl { text-align: center; margin-top: 10px; font: 900 italic 26px/1 system-ui, sans-serif; letter-spacing: .14em; color: #ffd23a; opacity: 0; text-shadow: 0 0 16px rgba(255,210,58,.6); }
#cyscore .lvl.on { animation: cyLvl .9s cubic-bezier(.2,1.6,.4,1) forwards; }
@keyframes cyLvl { 0% { opacity: 0; transform: scale(1.8); } 30% { opacity: 1; transform: scale(1); } 100% { opacity: 1; transform: scale(1); } }
#cyscore .note { margin-top: 8px; font: 700 10px/1.4 system-ui, sans-serif; letter-spacing: .1em; color: #ffb0ec; text-align: center; min-height: 14px; }
#cyscore .btns { display: flex; gap: 8px; justify-content: center; margin-top: 14px; }
#cyscore button { font: 900 13px/1 system-ui, sans-serif; letter-spacing: .14em; padding: 12px 16px; border-radius: 10px; border: 1px solid rgba(54,244,255,.6); background: rgba(54,244,255,.12); color: #fff; }
#cyscore button.go { background: linear-gradient(90deg, #ff3ad2, #7b5cff); border-color: transparent; }
@media (orientation: landscape) { #cyscore .box { width: min(70vw, 560px); padding: 12px 16px; } #cyscore .rows { display: grid; grid-template-columns: 1fr 1fr; column-gap: 18px; } #cyscore h2 { font-size: 20px; margin-bottom: 6px; } }
`; document.head.appendChild(st); const C = document.createElement('div'); C.id = 'cycall'; document.body.appendChild(C);
  const S = document.createElement('div'); S.id = 'cyscore'; S.innerHTML = '<div class="box"><h2>RUN COMPLETE</h2><div class="rows"></div><div class="tot"><span>POINTS</span><span class="pts">0</span></div>'
    + '<div class="xp"><div class="xph"><span class="lv">LEVEL 1</span><span class="xpn"></span></div><div class="bar"><i></i></div><div class="lvl">LEVEL UP</div></div><div class="note"></div><div class="btns"></div></div>';
  document.body.appendChild(S); S.addEventListener('pointerdown', e => e.stopPropagation());
  SCORE.el = C; SCORE.scr = { root: S, rows: S.querySelector('.rows'), pts: S.querySelector('.pts'), lv: S.querySelector('.lv'), xpn: S.querySelector('.xpn'), bar: S.querySelector('.bar i'), lvl: S.querySelector('.lvl'), note: S.querySelector('.note'), btns: S.querySelector('.btns') }; return C; }
function scoreCall(say, v, quiet) { const C = scoreEl(); if (C.children.length >= 4) C.firstChild.remove(); const d = document.createElement('div'); if (quiet) d.className = 'q'; d.textContent = say; const b = document.createElement('b'); b.textContent = '+' + v; d.appendChild(b); C.appendChild(d); setTimeout(() => d.remove(), 1600);
  if (!quiet) { try { sfxSet('ui', .35, 1.5, 1.7); } catch (e) {} } }

// ---------------------------------------------------------------- the RUN: start / end (polled: leaving the title starts it, coming back ends it)
function scoreRunStart() { SCORE.run = { t0: Date.now(), pts: 0, ev: {}, mode: typeof NET !== 'undefined' && NET.on ? 'coop' : 'solo' }; }
function scoreRunEnd() { SCORE.run = null; SCORE.slam = null; if (SCORE.el) SCORE.el.innerHTML = ''; }

// ---- SKATE TILT (from 05y_arena 590 + 632-653): the body leans onto the surface on quarter pipes / walls and the blades' air flips turn the body;
// 05z_blades / 05zt / 10 call rideTilt / ridePin behind typeof guards, so without these the lean and the air rotation were silently gone
const _rdN = new THREE.Vector3(), _rdU = new THREE.Vector3(), _rdT = new THREE.Vector3(), _rdO = new THREE.Vector3(), _rdQ = new THREE.Quaternion(), _rdM = new THREE.Matrix4(), _rdM2 = new THREE.Matrix4(), _rdY = new THREE.Vector3(0, 1, 0);
// her body tilts to the surface: GFROOT turned about her feet (only in the FLAT world, where it is otherwise the identity)
function rideTilt(N, dt, Q) { const P = player; P.rideCam = P.rideCam || new THREE.Vector3();   /* the camera layer: back off the wall along its normal (steeper = further), eased */
  { const k = N && !P.sk ? Math.max(0, 1 - N.y) : 0; /* (1626: on blades the WALL CAMERA owns this) */ _rdO.set(N ? N.x : 0, 0, N ? N.z : 0).multiplyScalar(7 * k); _rdO.y = 2.5 * k; P.rideCam.lerp(_rdO, 1 - Math.exp(-4 * dt)); if (!N && P.rideCam.lengthSq() < 1e-4) P.rideCam.set(0, 0, 0); }
  if (GF.kind !== 'flat' || GF.pose) return; const T = RIDE.tq || (RIDE.tq = new THREE.Quaternion());
  if (Q) _rdQ.copy(Q); else if (N) _rdQ.setFromUnitVectors(_rdY, N); else _rdQ.identity(); if (!N && !Q && T.w > .99999) { if (RIDE.tilted) { GFROOT.matrix.identity(); GFROOT.updateMatrixWorld(true); RIDE.tilted = false; } return; }
  if (Q) T.copy(_rdQ); else T.slerp(_rdQ, 1 - Math.exp(-14 * dt)); /* (1712) in the air the body IS her air rotation (already smooth): exact, so the heading / tilt split can never show as a swing */ const p = player.pos, k = player.skPiv || 0;
  /* (Colin on 1630: "she's still rotating about her root instead of her hips") THE PIVOT in the blades' air = her HIPS bone's LIVE position (the tucked hips when tucked),
     read every frame: last frame's drawn hips taken back through last frame's tilt (= where they sit untilted) relative to where her feet were -- so the turn is
     about her hips, whatever the clip does to them; on a surface (k -> 0) her soles, eased */
  if (!RIDE.hipB || RIDE.hipM !== model) { RIDE.hipM = model; RIDE.hipB = null; if (model) model.traverse(o => { if (!RIDE.hipB && o.isBone && /Hips$/.test(o.name)) RIDE.hipB = o; }); RIDE.hipOff = new THREE.Vector3(); RIDE.lastP = null; }
  if (RIDE.hipB && RIDE.lastP && player.sk) { _rdM2.copy(GFROOT.matrixWorld).invert(); RIDE.hipB.getWorldPosition(_rdO).applyMatrix4(_rdM2).sub(RIDE.lastP); if (_rdO.lengthSq() < 9) RIDE.hipOff.copy(_rdO); }
  /* and the hips are HELD on her arc: the tuck clip moves her hips against her feet (it drew them 20 cm off the jump's arc), so the hips' offset at the take-off
     (RIDE.hipAir) is where they stay -- her CURRENT hips (A) are carried onto that point (Q) and the turn is about it: the body folds round her hips, the hips fly the arc */
  if (k < .02 || !RIDE.hipAir) (RIDE.hipAir || (RIDE.hipAir = new THREE.Vector3())).copy(RIDE.hipOff);
  const ax = p.x + RIDE.hipOff.x * k, ay = p.y + RIDE.hipOff.y * k, az = p.z + RIDE.hipOff.z * k, qx = p.x + RIDE.hipAir.x * k, qy = p.y + RIDE.hipAir.y * k, qz = p.z + RIDE.hipAir.z * k; (RIDE.lastP || (RIDE.lastP = new THREE.Vector3())).copy(p);
  GFROOT.matrix.makeTranslation(qx, qy, qz).multiply(_rdM.makeRotationFromQuaternion(T)).multiply(_rdM2.makeTranslation(-ax, -ay, -az)); RIDE.pinK = k; GFROOT.updateMatrixWorld(true); RIDE.tilted = true; }
/* (1631) THE PIN, after this frame's pose (10, before the lamps / skates): her hips read from the pose she will be DRAWN in (the tuck blending in / out moved them a
   frame ahead of rideTilt's read: 11-14 cm spikes) and the tilt rebuilt so those hips sit exactly on the arc point */
function ridePin() { const P = player; if (!RIDE.tilted || !P.sk || !(RIDE.pinK > 0) || !RIDE.hipB || !RIDE.hipAir || !RIDE.tq) return; const k = RIDE.pinK, p = P.pos;
  GFROOT.updateMatrixWorld(true); _rdM2.copy(GFROOT.matrixWorld).invert(); RIDE.hipB.getWorldPosition(_rdO).applyMatrix4(_rdM2).sub(p); if (_rdO.lengthSq() > 9) return; RIDE.hipOff.copy(_rdO);
  const ax = p.x + _rdO.x * k, ay = p.y + _rdO.y * k, az = p.z + _rdO.z * k, qx = p.x + RIDE.hipAir.x * k, qy = p.y + RIDE.hipAir.y * k, qz = p.z + RIDE.hipAir.z * k;
  GFROOT.matrix.makeTranslation(qx, qy, qz).multiply(_rdM.makeRotationFromQuaternion(RIDE.tq)).multiply(_rdM2.makeTranslation(-ax, -ay, -az)); GFROOT.updateMatrixWorld(true); }

// ---- EXPORT SETTINGS (perf DEBUG): every santa.* key as JSON, copied + shown, so his tuned switches can be sent once and baked in as defaults
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), d = document.createElement('textarea'); b.textContent = 'EXPORT SETTINGS (copy every santa.* key as JSON)';
  d.readOnly = true; d.style.cssText = 'display:none;width:100%;height:120px;font:10px/1.3 ui-monospace,monospace;background:#0a0716;color:#9ff;border:1px solid #2ff;border-radius:6px';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('santa.') && !/(sess|token|auth|secret|passw|apikey|jwt|refresh)/i.test(k)) o[k] = localStorage.getItem(k); } } catch (er) {}
    const t = JSON.stringify(o, null, 1); d.value = t; d.style.display = 'block'; d.select(); let ok = false; try { if (navigator.clipboard) { navigator.clipboard.writeText(t); ok = true; } } catch (er) {} b.textContent = 'EXPORT SETTINGS: ' + Object.keys(o).length + ' keys' + (ok ? ' (copied)' : ' (select + copy below)'); });
  perfRow('DEBUG', b); perfRow('DEBUG', d); }, 0);

// ---- CHUNK FREE load-end marker (from 12g_hublife 288): every geometry / texture made by the end of module load is a shared table, never freed
// by 01 chunkFree (without it the shared kit tables were disposed + re-uploaded on every chunk unload). MUST stay the LAST statement of the last part.
try { CFREE.g0 = new THREE.BufferGeometry().id; CFREE.t0 = new THREE.Texture().id; } catch (e) {}   /* (2003) CHUNK FREE: everything made by the end of module load is a shared table -- never freed */
