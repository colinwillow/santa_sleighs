// ================================================================ EARNING (build 1013, docs/COSMETICS.md 3.6 + 3.10): POINTS -> XP -> LEVELS -> DROPS
// ONE BUS: every score event is a window 'cy:score' CustomEvent { id, mode, t, ... } (ROBUGS fires its own; cyScore() below for the rest).
// THE SCORER listens, looks the id up in SCORE_EVENTS (ONE table: value, callout, cap per run), floats a callout like "TRIPLE SLAM +200",
// and keeps the run's tally. A RUN = from leaving the title to coming back to it. Its START is stamped by the server (cos_run_start), its
// points are sent at the END (cos_run_end) and the SERVER bounds them (rate x minutes, per-run max, daily caps) -- the phone never decides
// the XP, the level or a drop. Then the SCORE SCREEN on the title: the events tally up, the XP bar fills, LEVEL UP, the drops; OPEN DROP
// goes straight into the crate cinematic (08c). Signed out: the tally still shows, with the reason XP needs the account.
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
function scoreTick() { const sel = !!selecting; if (sel !== SCORE.wasSel) { SCORE.wasSel = sel; if (!sel) scoreRunStart(); else scoreRunEnd(); }
  if (!sel && SCORE.run) { const P = player; if (P) { if (P.wr) SCORE.lastWR = scoreNow(); if (P.grind) { SCORE.grindT += .1; if (SCORE.grindT >= 2) { SCORE.grindT -= 2; scoreAdd('grind'); } } else SCORE.grindT = 0; } scoreSlamTick(); } }
setInterval(scoreTick, 100);
function scoreRunStart() { const mode = typeof NET !== 'undefined' && NET.on ? 'coop' : 'solo'; const R = SCORE.run = { t0: Date.now(), pts: 0, ev: {}, mode, id: null, startErr: null };
  if (ACCT.st === 'in') acctRpc('cos_run_start', { p_mode: mode }).then(r => { if (r && r.ok) R.id = r.run; else R.startErr = (r && r.why) || 'no run'; }).catch(e => { R.startErr = (e && e.message) || 'offline'; }); }
function scoreRunEnd() { const R = SCORE.run; SCORE.run = null; SCORE.slam = null; if (SCORE.el) SCORE.el.innerHTML = ''; /* no callout carries onto the title */ if (!R) return; const secs = (Date.now() - R.t0) / 1000; if (secs < 20 && R.pts <= 0) return;
  SCORE.last = R; R.secs = secs; R.res = null; R.err = null;
  if (R.id) acctRpc('cos_run_end', { p_run: R.id, p_points: Math.round(R.pts), p_won: !!R.won, p_events: Object.fromEntries(Object.entries(R.ev).map(([k, v]) => [k, v.n])) }).then(r => { R.res = r; }).catch(e => { R.err = (e && e.message) || 'offline'; });
  else R.err = ACCT.st !== 'in' ? 'SIGN IN (LOCKER) TO EARN XP + DROPS' : R.startErr || 'the run did not start on the server';
  setTimeout(() => scoreScreen(R), 900); }

// ---------------------------------------------------------------- the SCORE SCREEN
function scoreNeed(l) { return Math.min(4000, 1000 + 150 * (Math.max(1, l) - 1)); } // = the server's earn_rules (display only; the server decides)
function scoreLvAt(xp) { let l = 1, acc = 0; while (acc + scoreNeed(l) <= xp) { acc += scoreNeed(l); l++; } return { l, into: xp - acc, need: scoreNeed(l) }; }
async function scoreScreen(R) { if (!selecting) return; scoreEl(); const S = SCORE.scr; S.rows.innerHTML = ''; S.pts.textContent = '0'; S.bar.style.width = '0'; S.lvl.classList.remove('on'); S.note.textContent = ''; S.btns.innerHTML = ''; S.lv.textContent = 'LEVEL'; S.xpn.textContent = '';
  S.root.classList.add('on'); const wait = ms => new Promise(r => setTimeout(r, ms)); let skip = false; S.root.onpointerdown = e => { if (!e.target.closest('button')) skip = true; };
  const L = Object.entries(R.ev).filter(([k, v]) => v.p > 0).sort((a, b) => b[1].p - a[1].p); let shown = 0;
  for (const [k, v] of L) { const E = SCORE_EVENTS[k], row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<span></span><b></b>'; row.firstChild.textContent = (E.say || k.toUpperCase()); if (v.n > 1) { const i = document.createElement('i'); i.textContent = 'x' + v.n; row.firstChild.appendChild(i); }
    row.lastChild.textContent = '+' + v.p; S.rows.appendChild(row); shown += v.p; S.pts.textContent = shown; try { sfxSet('ui', .3, 1.3 + Math.min(.6, S.rows.children.length * .05), 1.5 + Math.min(.6, S.rows.children.length * .05)); } catch (e) {} if (!skip) await wait(260); }
  if (!L.length) S.rows.innerHTML = '<div class="row"><span>NO SCORE EVENTS THIS TIME</span><b></b></div>';
  S.pts.textContent = Math.round(R.pts);
  // the server's answer (it may still be on its way)
  for (let i = 0; i < 60 && !R.res && !R.err; i++) await wait(150);
  const res = R.res; if (!res) { S.note.textContent = R.err ? String(R.err).toUpperCase().slice(0, 80) : 'THE SERVER DID NOT ANSWER'; scoreBtns(R, null); return; }
  // the XP bar: from before to after, a LEVEL UP flare at every level crossed
  const x0 = +res.xp_before || 0, x1 = +res.xp || 0, gain = +res.xp_gained || 0; S.xpn.textContent = '+' + gain + ' XP';
  const steps = 40; let lastL = scoreLvAt(x0).l; S.lv.textContent = 'LEVEL ' + lastL;
  for (let i = 0; i <= steps; i++) { const x = x0 + (x1 - x0) * (i / steps), A = scoreLvAt(x); S.bar.style.width = (100 * A.into / A.need).toFixed(1) + '%';
    if (A.l > lastL) { lastL = A.l; S.lv.textContent = 'LEVEL ' + A.l; S.lvl.textContent = 'LEVEL ' + A.l + '!'; S.lvl.classList.remove('on'); void S.lvl.offsetWidth; S.lvl.classList.add('on'); try { cineSnd('stinger', 1); } catch (e) {} try { annPlay('lvlup'); } catch (e) {} /* (VO) */ if (typeof haptic === 'function') haptic(25); if (!skip) await wait(650); }
    if (!skip) await wait(22); }
  const notes = []; const nc = (res.crates || []).length; if (nc) notes.push(nc + (nc > 1 ? ' DROPS' : ' DROP') + ' WAITING'); if (res.pending > 0) notes.push(res.pending + ' BANKED (DAILY DROP CAP: THEY PAY OUT ON LATER DAYS)');
  if (res.capped) notes.push('XP CAPPED (RUN / DAILY LIMIT)'); if (res.blueprint) { const it = cosItem(res.blueprint.item_id); notes.push('PREMIUM BLUEPRINT: ' + (it ? it.name : res.blueprint.item_id)); }
  S.note.textContent = notes.join(' · '); scoreBtns(R, res); try { acctEco().catch(() => {}); } catch (e) {} }
function scoreBtns(R, res) { const S = SCORE.scr, C = (res && res.crates) || []; S.btns.innerHTML = '';
  const add = (t, cls, fn) => { const b = document.createElement('button'); b.textContent = t; if (cls) b.className = cls; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); }); S.btns.appendChild(b); };
  if (C.length) add('OPEN DROP', 'go', () => { S.root.classList.remove('on'); scoreOpen(C[0].id); });
  add(C.length ? 'LATER' : 'CONTINUE', '', () => { S.root.classList.remove('on'); }); }
// OPEN DROP: the locker on its crates, then the crate CINEMATIC (08c) on that crate
async function scoreOpen(id) { try { await acctEco(); } catch (e) {} if (!selecting) return; try { lockerOpen(); } catch (e) { return; } setTimeout(() => { try { if (LOCK.slot !== '_crates') { LOCK.slot = '_crates'; lkDraw(true); } lkOpen(id); } catch (e) { console.warn('[score] open', e); } }, 450); }

// ---------------------------------------------------------------- debug (perf panel > COSMETICS): fake events, and a fake run's score screen
setTimeout(() => { if (typeof perfRow !== 'function') return; const row = document.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;align-items:center';
  row.innerHTML = '<span style="font-size:10px;width:100%">SCORE (test): callouts in play / a fake score screen on the title (no XP: the server decides)</span>';
  for (const [t, fn] of [['CALLOUTS', () => { for (const [i, k] of ['slam_multi3', 'combo10', 'grind', 'hive_kill'].entries()) setTimeout(() => { const E = SCORE_EVENTS[k]; scoreCall(E.say, E.v, E.quiet); }, i * 350); }],
    ['SCORE SCREEN', () => { const R = { pts: 1435, ev: { slam_multi3: { n: 2, p: 450 }, combo10: { n: 3, p: 300 }, grind: { n: 9, p: 90 }, hive_kill: { n: 1, p: 300 }, kill: { n: 59, p: 295 } }, secs: 300, res: null, err: null };
      R.res = { xp_before: 2300, xp: 3860, xp_gained: 1560, level_ups: 1, crates: [], pending: 0, capped: false, blueprint: null, test: true }; scoreScreen(R); }]]) {
    const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'padding:3px 6px;font-size:10px'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { if (typeof perfClose === 'function') perfClose(); } catch (er) {} fn(); }); row.appendChild(b); }
  perfRow('COSMETICS', row); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.score = { SCORE, SCORE_EVENTS, cyScore, screen: scoreScreen, call: scoreCall }; }, 0);
