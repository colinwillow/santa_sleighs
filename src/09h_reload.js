// ---------------------------------------------------------------- ACTIVE RELOAD (his ask, Dec 7: "Gears of War style, built for phones").
// The guns had no magazines (one ammo count each; 06 sfxReload was waiting to be hooked up). Now each gun has a MAG (AR.cap): a shot takes one from it (05g
// lootShot -> arShot; her own on-foot shots only -- the bike / jet guns and the debug shooters never touch it; one per frame, so a shotgun's pellets or both
// dual pistols are one pull). The mag is part of the gun's ammo (AMMO, where the gun has a count; the pistol family is endless): a reload fills it from that.
//   EMPTY = the reload STARTS ON ITS OWN. RELOAD button (above the weapon HUD) / R = top up early. While it reloads she cannot fire.
//   THE BAR (left of the weapon HUD, re-placed each time so portrait + landscape both fit; transforms only, no CSS filter): a marker sweeps it over the reload;
//   a wide GOOD zone with a small PERFECT zone at its early edge (placed per gun; tighter on the strong guns).
//   THE TAP = a NEW trigger pull during the sweep (the right thumb pushed out past FIRE.at, a click, F) or the RELOAD button / R. A plain tap of the right pad is
//   still JUMP: it never counts. ONE try per reload: PERFECT = done at once + a DAMAGE BOOST (x AR.mult, default 1.25) on the next mag (at most AR.boostT s):
//   tinted rounds, a ping, a flash at the gun; GOOD = done at once; MISS = a JAM (the reload runs to AR.jam x its length, a clunk); NO TAP = the normal time.
// Online: local (her bullets carry their damage; nothing else needs the boost). Perf PLAYER & MOVES: MAGAZINES, ACTIVE RELOAD, PERFECT DAMAGE x. Debug: JAX.ar.
const AR = { eatAll: 0, mags: 1, on: 1, tapAny: 1, ui: 0, arcR: 80, arcRot: 285, lead: .12, tapMs: 200, tapPx: 12, mult: 1.25, boostT: 6, jam: 1.6, mag: {}, st: null, boost: 0, boostLeft: 0, frame: -1, trig0: false, r0: null, n: { perfect: 0, good: 0, jam: 0, plain: 0 },
  cap: { pistol: 12, dual: 24, uzi: 32, arc: 16, rifle: 6, rifle_auto: 30, mg: 50, shotgun: 5, rpg: 2, homing: 2 },
  len: { pistol: 1.1, dual: 1.4, uzi: 1.3, arc: 1.3, rifle: 1.6, rifle_auto: 1.7, mg: 2.2, shotgun: 1.8, rpg: 1.9, homing: 1.9 },
  /* [the GOOD zone's start, its width, the PERFECT zone's width] as fractions of the sweep: the strong guns get a tighter perfect */
  zone: { pistol: [.5, .22, .07], dual: [.52, .2, .06], uzi: [.55, .2, .06], arc: [.48, .2, .06], rifle: [.58, .17, .04], rifle_auto: [.54, .18, .05], mg: [.6, .17, .045],
    shotgun: [.5, .18, .045], rpg: [.62, .15, .035], homing: [.6, .15, .035] } };
try { const o = JSON.parse(localStorage.getItem('santa.ar') || 'null'); if (o) for (const k of ['mags', 'on', 'mult', 'ui', 'arcR', 'tapAny', 'arcRot', 'lead', 'eatAll']) if (typeof o[k] === 'number') AR[k] = o[k]; if (o && o.uiv !== 2) AR.ui = 0; } catch (e) {}   /* (Dec 8, his: "really hard to see ... it needs to be in the upper middle": the top BAR is everyone's default once; the ring stays as RELOAD UI: RING) */
const arSave = () => { try { localStorage.setItem('santa.ar', JSON.stringify({ mags: AR.mags, on: AR.on, mult: AR.mult, ui: AR.ui, arcR: AR.arcR, tapAny: AR.tapAny, arcRot: AR.arcRot, lead: AR.lead, eatAll: AR.eatAll, uiv: 2 })); } catch (e) {} };
const arUses = w => AR.mags && w in AR.cap;
const arReserve = w => typeof AMMO !== 'undefined' && w in AMMO && !GOD.on ? AMMO[w] : Infinity;   /* the mag is part of this */
function arMag(w) { if (AR.mag[w] == null) AR.mag[w] = Math.min(AR.cap[w], arReserve(w)); return AR.mag[w]; }
const arRiding = () => (typeof BIKE !== 'undefined' && BIKE.ride) || (typeof JETV !== 'undefined' && JETV.ride);
const arFrame = () => typeof renderer !== 'undefined' && renderer.info ? renderer.info.render.frame : performance.now();
// ---- a shot (05g lootShot)
function arShot(w, U) { if (!arUses(w) || arRiding() || selecting) return; const f = arFrame();
  if (U && AR.boost > 0) { U.dmg *= AR.mult; if (U.m) { U.m.material = arBoostMat(); } }
  if (AR.frame === f) return; AR.frame = f;   /* one pull a frame (a shotgun's pellets, both dual pistols) */
  AR.mag[w] = Math.max(0, arMag(w) - 1); if (AR.boost > 0 && (AR.boostLeft -= 1) <= 0) AR.boost = 0;
  if (AR.mag[w] <= 0) { player.fireCd = Math.max(player.fireCd, .1); if (arReserve(w) > 0) arStart(w); } }
let _arBM = null; function arBoostMat() { if (!_arBM) { _arBM = (typeof bulMat !== 'undefined' ? bulMat : new THREE.MeshBasicMaterial()).clone(); _arBM.color = new THREE.Color(2.4, .9, 1.6); _arBM.toneMapped = false; } return _arBM; }
// ---- the reload
function arStart(w, manual) { if (!arUses(w) || AR.st || arRiding()) return false; const m = arMag(w), res = arReserve(w); if (m >= AR.cap[w] || res <= m) return false;
  const L = AR.len[w], z = AR.zone[w]; const ld = Math.max(0, AR.lead || 0); AR.st = { w, t: 0, L, lead: ld, end: L + ld, good: [z[0], z[0] + z[1]], perf: [z[0], z[0] + z[2]], tried: false, res: '', manual: !!manual, t0: performance.now() };
  AR.trig0 = true; AR.pad0 = true; AR.r0 = pads.R.id !== null ? pads.R.t0 : null;   /* a trigger already held, or the touch already down, is not the tap */
  try { sfxReload(w); } catch (e) {} arBar(true); return true; }
function arTap(src) { const S = AR.st; if (!S || S.tried || !AR.on) return; S.tried = true; S.src = src; const u = (S.t - S.lead) / S.L;   /* (the lead-in: the arc shows, the marker waits) */
  if (u >= S.perf[0] && u <= S.perf[1]) { S.res = 'PERFECT'; AR.n.perfect++; arDone(true); }
  else if (u >= S.good[0] && u <= S.good[1]) { S.res = 'GOOD'; AR.n.good++; arDone(false); }
  else { S.res = 'JAM'; AR.n.jam++; S.end = S.lead + S.L * AR.jam; arSfx('jam'); arFlash('JAM', '#ff6a5a'); } }
function arDone(perfect) { const S = AR.st; if (!S) return; AR.st = null; AR.doneN = (AR.doneN || 0) + 1; arBar(false); const w = S.w, res = arReserve(w); AR.mag[w] = Math.min(AR.cap[w], res); AR.last = { w, res: S.res || 'plain', t: +S.t.toFixed(2), L: S.L, u: +(S.t / S.L).toFixed(3) };
  if (!S.res) AR.n.plain++;
  if (perfect) { AR.boost = AR.boostT; AR.boostLeft = AR.mag[w]; arSfx('perfect'); arFlash('PERFECT', '#ffd0f4'); try { pistol.updateMatrixWorld(true); const p = pistol.getWorldPosition(new THREE.Vector3()); for (let i = 0; i < 8; i++) puff(p, new THREE.Vector3(rand(-1, 1), rand(-.2, 1), rand(-1, 1)).multiplyScalar(2.5), .18, .05, .25, 0xffffff, 0xff3aa0, true, 1, 3); } catch (e) {} }
  else if (S.res === 'GOOD') { arSfx('good'); arFlash('GOOD', '#9ff6ff'); } else arSfx('done'); }   /* (the bar was hidden first: the PERFECT / GOOD label then holds it up for its moment) */
function arNudge() { const now = performance.now(); if (now - (AR.nudgeT || 0) < 350) return; AR.nudgeT = now; AR.nudges = (AR.nudges || 0) + 1;
  if (AR.ui) { const A = AR.arc; if (A) { A.svg.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 260 }); } return; }
  const E = arEls(); E.bar.animate([{ boxShadow: '0 0 0 3px #ffb02a, 0 0 18px #ffb02a' }, { boxShadow: '0 0 0 1px rgba(0,0,0,.6),0 2px 10px rgba(0,0,0,.5)' }], { duration: 380 });
  if (!AR.st || !AR.st.res) { E.lab.textContent = '\u2026'; E.lab.style.color = '#ffcf6a'; E.lab.style.opacity = '1'; clearTimeout(AR.nlT); AR.nlT = setTimeout(() => { if (E.lab.textContent === '\u2026') E.lab.style.opacity = '0'; }, 500); } }
function arCancel() { if (!AR.st) return; AR.st = null; arBar(false); }
// the stingers: placeholders on the game's own one-shots until the sound lane's land (arSfx is the one hook: 'perfect' / 'good' / 'jam' / 'done')
function arSfx(k) { try { if (typeof sfxAR === 'function' && sfxAR(k)) return; } catch (e) {} /* (sound) 06 sfxAR: the synth stingers; the clang placeholders below stay as the no-audio fallback */
  try { if (k === 'perfect') { sfxSet('clang', .4, 2.3, 2.5); setTimeout(() => sfxSet('clang', .3, 3.1, 3.3), 70); } else if (k === 'good') sfxSet('clang', .3, 1.7, 1.8); else if (k === 'jam') sfxSet('clang', .5, .45, .5); else sfxSet('clang', .2, 1.2, 1.3); } catch (e) {} }
/* (his: "you should just have to tap the screen; the problem is it jumps when you do it") RELOAD TAP: ANYWHERE: while the sweep runs, a pad TAP (either
   pad -- the right one's tap and the left one's LTAP both end as input.jump with a side) is the attempt and is NOT a jump: swallowed right after readInput
   (10 update -> arPre), before the jump is read. Only during the sweep: after it, taps jump again. The R button / R key / a trigger pull still work. */
/* (Dec 8, his: "the reload attempt must ONLY trigger on a TAP") a TAP = a touch shorter than AR.tapMs and moved less than AR.tapPx px (the pad's release:
   its touch-down time + its furthest travel). A press-and-slide, a drag, a flick, a held stick or a trigger pull never counts -- the stick still aims. */
function arIsTap(p) { return !!p && performance.now() - p.t0 < AR.tapMs + 40 && (p.trav || 0) * PAD_R < AR.tapPx; }   /* (+40 ms: the release is read on the next frame) */
/* (Dec 9, his: 'while it reloads I can't jump until the whole reload finishes') only the FIRST tap of a reload is the attempt (perfect / good / jam): that
   touch is eaten (so it never also jumps); once the attempt is placed, every later tap in the same reload is a plain JUMP again (AR.eatAll = the old
   'every tap during the sweep', perf RELOAD TAPS AFTER THE TRY). With ACTIVE RELOAD off, no tap is eaten at all. Swipes / flicks / holds never were. */
function arPre() { if (!AR.st || !AR.tapAny || !input.jump || (input.jumpSide !== 'L' && input.jumpSide !== 'R')) return; if (!AR.eatAll && (!AR.on || AR.st.tried)) return; if (!arIsTap(input.jumpSide === 'L' ? pads.L : pads.R)) return; input.jump = false; input.jumpHold = false; AR.tapsEaten = (AR.tapsEaten || 0) + 1; if (AR.on && !AR.st.tried) arTap('tap'); }
// ---- every frame (05g lootTick)
function arTick(dt) { const P = player, w = weapon(); if (AR.boost > 0) AR.boost = Math.max(0, AR.boost - dt);
  const S = AR.st; if (!S) { if (arUses(w) && !arRiding() && !selecting && arMag(w) <= 0 && arReserve(w) > 0) arStart(w); arBtn(w); return; }
  if (S.w !== w || arRiding() || selecting || P.kd) { arCancel(); arBtn(w); return; }   /* a swap / getting on a ride / knocked down: the reload is dropped (the mag stays empty: it starts again) */
  P.fireCd = Math.max(P.fireCd, .1); S.t += dt;
  const R = pads.R, trig = !!(input.firing || keys.KeyF || (mouse.active && mouse.down)), padOut = R.id !== null && R.max > FIRE.at;
  if ((trig && !AR.trig0) || (padOut && !AR.pad0)) arNudge(); AR.trig0 = trig; AR.pad0 = padOut; if (R.id === null) AR.r0 = null;   /* (Dec 8) a fire push / trigger during a reload is NOT the attempt: the bar pulses 'RELOADING' (firing is blocked) */
  if (S.t >= S.end) arDone(false); else arBarDraw(); arBtn(w); }
// ---- the HUD: the bar + the RELOAD button (anchored to the weapon HUD, #wswap)
function arEls() { if (AR.el) return AR.el; const bar = document.createElement('div'); bar.id = 'arBar';
  bar.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + max(86px, 13.5vh));width:' + AR_BW + 'px;height:16px;margin-left:-' + AR_BW / 2 + 'px;border-radius:8px;background:rgba(8,10,24,.78);border:2px solid rgba(255,255,255,.8);box-shadow:0 0 0 1px rgba(0,0,0,.6),0 2px 10px rgba(0,0,0,.5);z-index:22;pointer-events:none;display:none;overflow:visible;transition:background .12s,border-color .12s';   /* (Dec 8) the upper middle, under the combo line: where her eyes already are */
  const good = document.createElement('div'), perf = document.createElement('div'), mk = document.createElement('div'), lab = document.createElement('div');
  good.style.cssText = 'position:absolute;top:2px;bottom:2px;background:#36c8ff;border-radius:3px;box-shadow:0 0 6px rgba(54,244,255,.8)';
  perf.style.cssText = 'position:absolute;top:-4px;bottom:-4px;background:#ff3ad2;border:2px solid #ffe0f8;border-radius:3px;box-shadow:0 0 8px #ff3aa0';
  mk.style.cssText = 'position:absolute;left:0;top:-8px;width:5px;height:28px;margin-left:-2px;background:#fff;border-radius:3px;box-shadow:0 0 0 1px #000,0 0 8px #fff;will-change:transform';
  lab.style.cssText = 'position:absolute;left:-40px;right:-40px;top:24px;text-align:center;font:900 15px/1 system-ui,sans-serif;letter-spacing:.16em;color:#fff;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.7);opacity:0;transition:opacity .25s';   /* (under the bar: the combo line sits above) */
  bar.append(good, perf, mk, lab); document.body.appendChild(bar);
  const btn = document.createElement('div'); btn.id = 'arBtn'; btn.textContent = 'R';
  btn.style.cssText = 'position:fixed;width:34px;height:34px;border-radius:17px;display:none;align-items:center;justify-content:center;background:rgba(10,14,30,.4);border:1px solid rgba(255,255,255,.45);color:#fff;font:900 13px/1 system-ui,sans-serif;z-index:7;touch-action:none;user-select:none;-webkit-user-select:none';
  const go = e => { e.preventDefault(); e.stopPropagation(); if (AR.st) arTap('button'); else arStart(weapon(), true); };
  btn.addEventListener('pointerdown', go); btn.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); document.body.appendChild(btn);
  AR.el = { bar, good, perf, mk, lab, btn }; return AR.el; }
function arPlace() { const E = arEls(), ws = document.getElementById('wswap'); const r = ws && ws.getBoundingClientRect(); if (!r || !r.width) return;
  E.btn.style.left = Math.round(r.left - 46) + 'px'; E.btn.style.top = Math.round(r.top - 40) + 'px'; }   /* above the bar's right end (the slot right above the weapon HUD is taken) */
function arBar(on) { const E = arEls(); if (AR.ui) { E.bar.style.display = 'none'; return arArc(on); } if (!on) { E.bar.style.display = 'none'; return; } arPlace(); const S = AR.st, W = AR_BW; E.bar.style.background = 'rgba(8,10,24,.78)'; E.bar.style.borderColor = 'rgba(255,255,255,.8)';
  E.good.style.left = (S.good[0] * W) + 'px'; E.good.style.width = ((S.good[1] - S.good[0]) * W) + 'px'; E.perf.style.left = (S.perf[0] * W) + 'px'; E.perf.style.width = Math.max(3, (S.perf[1] - S.perf[0]) * W) + 'px';
  E.good.style.display = E.perf.style.display = AR.on ? '' : 'none'; E.bar.style.display = 'block'; arAvoid(true); arBarDraw(); }
/* (Dec 8, his 1339: "the reload bar sits right ON TOP of the combo counter") the bar never overlaps the combo / multiplier: at each reload's start (and every
   frame, down only) it sits AR_GAP px under the lowest combo element that spans its width -- the arcade counter's band is reserved even while it is hidden
   (58 x the combo size), so a combo that pops in mid-reload never lands on it. AR.ovl = the live overlap in px (0 = clear). */
const AR_BASE = 'calc(env(safe-area-inset-top) + max(86px, 13.5vh))', AR_GAP = 6;
function arAvoid(reset) { const E = AR.el; if (!E) return; if (reset) { E.bar.style.top = AR_BASE; AR.topPx = 0; } const b = E.bar.getBoundingClientRect(); let y = 0; AR.ovl = 0;
  for (const el of [typeof arcEl !== 'undefined' ? arcEl : null, typeof cmbEl !== 'undefined' ? cmbEl : null, typeof cmbPop !== 'undefined' ? cmbPop : null]) { if (!el) continue;
    const hid = el.style.display === 'none' || !el.style.display && getComputedStyle(el).display === 'none'; if (hid && el !== arcEl) continue;
    let r; if (hid) { el.style.visibility = 'hidden'; el.style.display = 'block'; r = el.getBoundingClientRect(); el.style.display = 'none'; el.style.visibility = ''; } else r = el.getBoundingClientRect();
    if (r.right < b.left || r.left > b.right) continue; const h = el === arcEl ? Math.max(r.height, 58 * (typeof CMBX !== 'undefined' ? CMBX.size : 1) + 8) : r.height; y = Math.max(y, r.top + h);
    if (!hid) AR.ovl = Math.max(AR.ovl, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top)); }
  const sr = typeof cmbSlotRect === 'function' ? cmbSlotRect() : null; if (sr && !(sr.right < b.left || sr.left > b.right)) y = Math.max(y, sr.bottom);   /* (Dec 8) the combo's planned slot, not its stale hidden spot */
  const want = Math.max(b.top, y + AR_GAP); if (want > b.top + .5 || reset) { AR.topPx = Math.max(AR.topPx || 0, want); E.bar.style.top = AR.topPx.toFixed(0) + 'px'; } }
function arBarDraw() { if (AR.ui) return arArcDraw(); const E = AR.el, S = AR.st; if (!E || !S) return; const u = clamp((S.t - S.lead) / (S.end - S.lead), 0, 1); E.mk.style.transform = 'translateX(' + (u * AR_BW).toFixed(1) + 'px)'; E.bar.style.opacity = S.lead > 0 && S.t < S.lead ? Math.min(1, .25 + S.t / S.lead).toFixed(2) : '1';   /* the lead-in: it fades up, the marker waits */
  E.mk.style.background = S.res === 'JAM' ? '#ff6a5a' : '#fff'; if ((AR.avN = (AR.avN || 0) + 1) % 6 === 0) arAvoid(false); }
function arFlash(txt, col) { if (AR.ui) return arArcFlash(txt, col); const E = arEls(); E.lab.textContent = ARSIGN[txt] || ''; E.lab.style.color = col; E.lab.style.opacity = '1'; E.bar.style.display = 'block'; E.bar.style.opacity = '1'; clearTimeout(AR.labT); clearTimeout(AR.flT);   /* the flash: PERFECT white-hot, GOOD cyan, JAM red */
  E.bar.style.background = txt === 'JAM' ? 'rgba(120,10,16,.9)' : txt === 'PERFECT' ? '#ffffff' : 'rgba(54,200,255,.9)'; E.bar.style.borderColor = txt === 'JAM' ? '#ff4a4a' : txt === 'PERFECT' ? '#ff3ad2' : '#9ff6ff';
  if (txt !== 'JAM') AR.flT = setTimeout(() => { E.bar.style.background = 'rgba(8,10,24,.78)'; }, txt === 'PERFECT' ? 160 : 100);
  AR.labT = setTimeout(() => { E.lab.style.opacity = '0'; E.bar.style.background = 'rgba(8,10,24,.78)'; E.bar.style.borderColor = 'rgba(255,255,255,.8)'; if (!AR.st) E.bar.style.display = 'none'; }, txt === 'JAM' ? 900 : 650); }
function arBtn(w) { const E = arEls(), show = !selecting && !arRiding() && arUses(w) && (AR.st || (arMag(w) < AR.cap[w] && arReserve(w) > arMag(w))); const d = show ? 'flex' : 'none';
  if (E.btn.style.display !== d) { E.btn.style.display = d; if (show) arPlace(); } }
// ---- THE ARC (his, Dec 7: "closer to where your thumb already is, like the pick-up-a-weapon prompt ... a ring, not a full ring: on a clock from about 7 to
// 12"): the same sweep on a 150-degree arc (7 o'clock round the left side to 12, clockwise) ringing the RIGHT thumb's home, anchored like 05g eqPromptTick
// (the pad's last touch-down; landscape: the fixed thumb spot + PICKUP X / Y), at AR.arcR px -- outside the thumb. SVG only: a segmented track, the GOOD arc
// (cyan), the PERFECT arc (magenta), a radial marker riding it. PERFECT: the arc flashes white; JAM: it goes red and the marker stutters. RELOAD UI: ARC / BAR.
const AR_BW = Math.round(Math.min(300, Math.max(200, Math.min(innerWidth, 900) * .5)));   /* the top bar's width (px) */
const AR_SW = 150;   /* clock degrees, sweeping clockwise. (his: "rotate it a little clockwise ... on the top ... so you see it sooner") the start is AR.arcRot: 285 = about 9:30, ending about 2:30 over the thumb's top (was 210 = 7 o'clock to 12) */
function arP(c, r, a) { const t = a * Math.PI / 180; return (c + r * Math.sin(t)).toFixed(1) + ' ' + (c - r * Math.cos(t)).toFixed(1); }
function arPath(c, r, u0, u1) { const a0 = AR.arcRot + AR_SW * u0, a1 = AR.arcRot + AR_SW * Math.max(u1, u0 + .004); return 'M ' + arP(c, r, a0) + ' A ' + r + ' ' + r + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + arP(c, r, a1); }
function arArcEls() { if (AR.arc && AR.arc.R === AR.arcR && AR.arc.rot === AR.arcRot) return AR.arc; if (AR.arc) AR.arc.svg.remove(); const r = AR.arcR, c = r + 34, S = 2 * c, ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', S); svg.setAttribute('height', S); svg.setAttribute('viewBox', '0 0 ' + S + ' ' + S); svg.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:24;display:none;overflow:visible';
  const mk = (tag, at) => { const e = document.createElementNS(ns, tag); for (const k in at) e.setAttribute(k, at[k]); svg.appendChild(e); return e; };
  const base = mk('path', { d: arPath(c, r, 0, 1), fill: 'none', stroke: 'rgba(10,12,30,.55)', 'stroke-width': 12, 'stroke-linecap': 'butt' });
  const track = mk('path', { d: arPath(c, r, 0, 1), fill: 'none', stroke: 'rgba(160,230,255,.55)', 'stroke-width': 5, 'stroke-dasharray': '7 3' });
  const good = mk('path', { fill: 'none', stroke: '#36f4ff', 'stroke-width': 8 }), perf = mk('path', { fill: 'none', stroke: '#ff3ad2', 'stroke-width': 12 }), core = mk('path', { fill: 'none', stroke: '#ffe0fa', 'stroke-width': 3 });
  const mkG = document.createElementNS(ns, 'g'); svg.appendChild(mkG); const ln = document.createElementNS(ns, 'line'); for (const [k, v] of Object.entries({ x1: c, y1: c - r + 11, x2: c, y2: c - r - 11, stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' })) ln.setAttribute(k, v); mkG.appendChild(ln);
  const lab = mk('text', { x: c, y: c - r - 18, 'text-anchor': 'middle', fill: '#fff', 'font-size': 12, 'font-weight': 900, 'font-family': 'system-ui,sans-serif', 'letter-spacing': '2', opacity: 0 }); lab.textContent = '';
  document.body.appendChild(svg); AR.arc = { svg, base, track, good, perf, core, mkG, ln, lab, c, R: r, rot: AR.arcRot }; return AR.arc; }
function arAnchor() { const R = pads.R, L = innerWidth > innerHeight; let x = R.ox > 0 ? R.ox : innerWidth * .8, y = R.oy > 0 ? R.oy : innerHeight * .72;   /* = 05g eqPromptTick's anchor */
  if (L) { const o = typeof EQOFF !== 'undefined' ? EQOFF : { x: 0, y: 0 }; x = clamp(innerWidth * (.8 + o.x), 50, innerWidth - 50); y = clamp(innerHeight * (.72 + o.y), 50, innerHeight - 50); } return [x, y]; }
function arArc(on) { const A = arArcEls(); if (!on) { if (!A.flashing) A.svg.style.display = 'none'; return; } const S = AR.st, c = A.c, r = A.R;
  A.good.setAttribute('d', arPath(c, r, S.good[0], S.good[1])); A.perf.setAttribute('d', arPath(c, r, S.perf[0], S.perf[1])); A.core.setAttribute('d', arPath(c, r, S.perf[0], S.perf[1]));
  for (const e of [A.good, A.perf, A.core]) e.style.display = AR.on ? '' : 'none'; A.track.setAttribute('stroke', 'rgba(160,230,255,.55)'); A.ln.setAttribute('stroke', '#fff'); A.good.setAttribute('stroke', '#36f4ff'); A.perf.setAttribute('stroke', '#ff3ad2');
  A.lab.setAttribute('opacity', 0); A.anc = pads.R.id !== null && pads.R.ox > 0 ? [pads.R.ox, pads.R.oy] : arAnchor(); A.svg.style.display = 'block'; arArcDraw(); }   /* locked for the reload: the live pad if her thumb is on it (STICK.dyn floats it), else the pick-up prompt's spot */
function arArcDraw() { const A = AR.arc, S = AR.st; if (!A) return; const [x, y] = A.anc || arAnchor(); A.svg.style.left = (x - A.c) + 'px'; A.svg.style.top = (y - A.c) + 'px'; if (!S) return;
  let a = AR.arcRot + AR_SW * clamp((S.t - S.lead) / S.L, 0, 1.06); if (S.res === 'JAM') { a = AR.arcRot + AR_SW * clamp((S.t - S.lead) / (S.end - S.lead), 0, 1) + (Math.random() - .5) * 7; }   /* the jam: a red stutter along the arc */
  A.svg.style.opacity = S.lead > 0 && !A.flashing ? Math.min(1, S.t / S.lead).toFixed(2) : '1';   /* the lead-in: it fades in before the marker moves */   /* the jam: a red stutter along the arc */
  A.mkG.setAttribute('transform', 'rotate(' + a.toFixed(1) + ' ' + A.c + ' ' + A.c + ')'); }
const ARSIGN = { PERFECT: '\u2605', GOOD: '\u2713', JAM: '\u2715' };
function arArcFlash(txt, col) { const A = arArcEls(); A.lab.textContent = ARSIGN[txt] || ''; A.lab.setAttribute('fill', col); A.lab.setAttribute('opacity', 1); A.svg.style.display = 'block'; A.flashing = true; arArcDraw(); clearTimeout(AR.labT);
  if (txt === 'JAM') { A.track.setAttribute('stroke', '#ff4a4a'); A.ln.setAttribute('stroke', '#ff6a5a'); A.good.setAttribute('stroke', '#8a3030'); A.perf.setAttribute('stroke', '#8a3030'); }
  else { const hot = txt === 'PERFECT'; for (const e of [A.track, A.good, A.perf]) e.setAttribute('stroke', hot ? '#ffffff' : '#9ff6ff'); A.track.removeAttribute('stroke-dasharray');   /* the flash runs the whole arc */
    setTimeout(() => { A.track.setAttribute('stroke', hot ? '#ff3ad2' : 'rgba(160,230,255,.55)'); A.track.setAttribute('stroke-dasharray', '7 3'); }, hot ? 140 : 90); }
  AR.labT = setTimeout(() => { A.flashing = false; A.lab.setAttribute('opacity', 0); A.track.setAttribute('stroke-dasharray', '7 3'); if (!AR.st) A.svg.style.display = 'none'; }, txt === 'JAM' ? 900 : 650); }
addEventListener('keydown', e => { if (e.code !== 'KeyR' || e.repeat || selecting) return; if (AR.st) arTap('key'); else arStart(weapon(), true); });
addEventListener('resize', () => { if (AR.el) arPlace(); });
// ---- perf + debug
setTimeout(() => { if (typeof perfRow !== 'function') return; const tog = (lbl, k) => { const b = document.createElement('button'), lb = () => b.textContent = lbl + ': ' + (AR[k] ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AR[k] = AR[k] ? 0 : 1; if (!AR.mags) { arCancel(); AR.mag = {}; } lb(); arSave(); }); perfRow('PLAYER & MOVES', b); };
  tog('MAGAZINES (off = the old endless mag, no reloads)', 'mags'); tog('ACTIVE RELOAD (the timing bar: off = a plain timed reload)', 'on');
  { const b = document.createElement('button'), lb = () => b.textContent = 'RELOAD TAP: ' + (AR.tapAny ? 'ANYWHERE (a tap = the reload, no jump, while it sweeps)' : 'BUTTON ONLY (R / a trigger pull)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AR.tapAny = AR.tapAny ? 0 : 1; lb(); arSave(); }); perfRow('PLAYER & MOVES', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'RELOAD TAPS AFTER THE TRY: ' + (AR.eatAll ? 'EATEN (old: no jump until the reload ends)' : 'JUMP (only the first tap is the reload try)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AR.eatAll = AR.eatAll ? 0 : 1; lb(); arSave(); }); perfRow('PLAYER & MOVES', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'RELOAD UI: ' + (AR.ui ? 'RING (round the right thumb)' : 'BAR (top middle)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const live = AR.st; arBar(false); AR.ui = AR.ui ? 0 : 1; if (live) arBar(true); lb(); arSave(); }); perfRow('PLAYER & MOVES', b); }
  if (typeof perfStep === 'function') { perfStep('RELOAD ARC ROTATION (deg: the start, clockwise from 12)', () => AR.arcRot, v => { AR.arcRot = v; arSave(); }, 5, 150, 330, v => Math.round(v) + ''); perfStep('RELOAD LEAD-IN (s, 0 = off)', () => AR.lead, v => { AR.lead = v; arSave(); }, .02, 0, .4, v => (+v).toFixed(2)); }
  if (typeof perfStep === 'function') perfStep('RELOAD ARC SIZE (px)', () => AR.arcR, v => { AR.arcR = v; arSave(); }, 4, 56, 140, v => Math.round(v) + '');
  if (typeof perfStep === 'function') perfStep('PERFECT RELOAD DAMAGE x', () => AR.mult, v => { AR.mult = v; arSave(); }, .05, 1, 2, v => 'x' + (+v).toFixed(2)); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.ar = { AR, start: (w = weapon()) => arStart(w, true), tap: () => arTap('debug'), mag: (w = weapon()) => arMag(w), state: () => ({ w: weapon(), mag: arMag(weapon()), cap: AR.cap[weapon()], st: AR.st && { t: +AR.st.t.toFixed(2), L: AR.st.L, end: +AR.st.end.toFixed(2), res: AR.st.res }, boost: +AR.boost.toFixed(2), boostLeft: AR.boostLeft, n: AR.n, last: AR.last, fireCd: +player.fireCd.toFixed(2) }) }; }, 0);

// ---------------------------------------------------------------- RELOAD ANIM (his: 'a reload has no animation at all' + 'a GUN JAM animation'). No reload clips
// in the repo, so PROCEDURAL, on her current pose (any clip, standing / running / in the air), ARMS + HEAD only (legs untouched), every hero (all measured
// from her bones and the gun's own barrel). One timeline in fractions of the reload's length (AR.len), per family (RLA.fam):
//   .00-.14  the gun hand brings the gun in front of her chest and TIPS it (muzzle up / in), the off hand reaches to the MAG WELL
//   .14-.24  pulls the mag: it DROPS (a small falling prop, lands, fades)        .24-.46  the off hand to her belt: a fresh mag appears in it
//   .46-.56  back to the well: the new mag SLAPS in (a clack)                    .58-.82  the RACK (pistol / uzi: the slide back; rifle: the side handle;
//   MG: the top cover slammed; launcher: a rocket pushed into the tube's rear)   .82-1    back to her pose
// A PERFECT / GOOD tap (the reload is done at once) runs the rest from where it is in RLA.snap s (PERFECT) / RLA.good s: snappy. DUAL: both guns tip, two mags
// drop, both hands to her hips, back, a slap each. THE JAM (a missed tap: the reload runs on to AR.jam x): over the jam's remaining time, the mag finishes
// going in, then she LOOKS at the gun (head turned to it), shakes it, SMACKS it twice with the off hand, RACKS it HARD, and it clears.
// Perf PLAYER & MOVES: RELOAD ANIM: ON / OFF. Mixamo clips that would suit (if he downloads real ones): see docs/RELOAD_CLIPS.md.
const RLA = { on: (() => { try { return localStorage.getItem('santa.rla') !== '0'; } catch (e) { return true; } })(), snap: .22, good: .3, inR: 14, outR: 10, a: null, props: [],
  fam: { pistol: { work: [.04, .04, .36], tilt: .95, well: [.02, -.09], rack: 'slide', mag: [.03, .1, .045] }, uzi: { work: [.06, .02, .36], tilt: .75, well: [.04, -.1], rack: 'top', mag: [.03, .15, .05] },
    long: { work: [.1, -.02, .32], tilt: .55, well: [.16, -.12], rack: 'side', mag: [.04, .16, .07] }, mg: { work: [.12, -.08, .3], tilt: .35, well: [.12, -.1], rack: 'cover', mag: [.12, .12, .14] },
    tube: { work: null, tilt: 0, well: [-.5, 0], rack: 'push', mag: [.07, .07, .32] }, dual: { work: [.1, .03, .36], tilt: .95, well: [.02, -.09], rack: 'slide', mag: [.03, .1, .045] } } };
const rlaFam = w => w === 'dual' ? 'dual' : w === 'pistol' || (w === 'arc' && !NICELS) ? 'pistol' : w === 'uzi' || (w === 'ink' && !NICEINK) ? 'uzi' : w === 'mg' ? 'mg' : !NICETUBE && (w === 'rpg' || (w === 'homing' && !NICEADV)) ? 'tube' : 'long';
const _rA = new THREE.Vector3(), _rB = new THREE.Vector3(), _rC = new THREE.Vector3(), _rD = new THREE.Vector3(), _rF = new THREE.Vector3(), _rR = new THREE.Vector3(), _rU = new THREE.Vector3(0, 1, 0), _rQ = new THREE.Quaternion(), _rQ2 = new THREE.Quaternion();
const _rMagMat = new THREE.MeshStandardMaterial({ color: 0x2a2c33, metalness: .6, roughness: .45, emissive: 0x0a3a44, emissiveIntensity: .6 }), _rMagGeo = new THREE.BoxGeometry(1, 1, 1);
const sm01 = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
function rlaBarrel(side, out) { if (isTube()) { launcher.getWorldQuaternion(_rQ); return out.set(0, 0, 1).applyQuaternion(_rQ).normalize(); }
  if (!(typeof gripPis === 'function' && gripPis() && gripBarrel(side, out))) wrBarrel(side === 'Left' ? (wrBones() || {}).LeftHand || handBone() : handBone(), out); return out.normalize(); }
// the off hand's target along the timeline (world), given the gun's hand position h, barrel b, her right r, forward f
function rlaOffTarget(F, p, h, b, r, f, hipP, side, out) { const well = _rC.copy(h).addScaledVector(b, F.well[0]).addScaledVector(_rU, F.well[1]);
  const belt = _rD.copy(hipP).addScaledVector(r, -.17 * side).addScaledVector(f, .06).addScaledVector(_rU, .02);
  if (p < .24) return out.copy(well);
  if (p < .46) return out.copy(well).lerp(belt, sm01(.24, .34, p) * (1 - sm01(.38, .46, p)));
  if (p < .58) return out.copy(well).addScaledVector(_rU, -.06 * (1 - sm01(.46, .55, p)));
  const k = sm01(.6, .68, p), pull = sm01(.68, .74, p) * (1 - sm01(.76, .82, p));   /* the rack: onto its spot, then a sharp pull back */
  let spot; if (F.rack === 'slide') spot = _rD.copy(h).addScaledVector(b, -.1 * (1 + pull * 1.2)).addScaledVector(_rU, .07);
  else if (F.rack === 'top') spot = _rD.copy(h).addScaledVector(b, .02 - .1 * pull).addScaledVector(_rU, .1);
  else if (F.rack === 'side') spot = _rD.copy(h).addScaledVector(b, .1 - .14 * pull).addScaledVector(r, .08 * side).addScaledVector(_rU, .03);
  else if (F.rack === 'cover') spot = _rD.copy(h).addScaledVector(b, .14).addScaledVector(_rU, .16 - .12 * pull);
  else spot = _rD.copy(h).addScaledVector(b, -.5 + .14 * pull).addScaledVector(_rU, -.02);
  return out.copy(well).lerp(spot, k); }
function rlaProp(p, size, fall) { const m = new THREE.Mesh(_rMagGeo, _rMagMat); m.scale.set(size[0], size[1], size[2]); m.position.copy(p); scene.add(m);
  const o = { m, v: new THREE.Vector3(rand(-.4, .4), fall ? -.6 : 0, rand(-.4, .4)), w: rand(-6, 6), t: 0, fall, rest: -1 }; RLA.props.push(o); return o; }
function rlaProps(dt) { for (let i = 0; i < RLA.props.length; i++) { const o = RLA.props[i]; if (!o.fall) continue; o.t += dt;
  if (o.rest < 0) { o.v.y -= 9.8 * dt; o.m.position.addScaledVector(o.v, dt); o.m.rotation.x += o.w * dt; o.m.rotation.z += o.w * .7 * dt;
    const fy = typeof floorBelow === 'function' ? floorBelow(o.m.position.x, o.m.position.z, o.m.position.y + .2) : 0; if (o.m.position.y <= fy + .02) { o.m.position.y = fy + .02; o.rest = o.t; o.m.rotation.x = Math.PI / 2; if (o.t < 1.5) sfxSet('deb_tok', .12, 1.6, 2); } }
  const age = o.rest < 0 ? 0 : o.t - o.rest; if (age > .9 || o.t > 3) { const k = Math.max(0, 1 - (age - .9) / .4); o.m.scale.multiplyScalar(k > 0 ? .92 : 0); if (k <= 0 || o.t > 3.4) { scene.remove(o.m); RLA.props.splice(i--, 1); } } } }
function rlaTick(dt) { rlaProps(dt); const S = AR.st, P = player;
  if (!RLA.on || selecting || !model) { RLA.a = null; return; }
  let A = RLA.a;
  if (S && (!A || A.w !== S.w || A.gone)) A = RLA.a = { w: S.w, F: RLA.fam[rlaFam(S.w)], p: 0, k: 0, fin: 0, jam: null, dropped: false, slapped: false, racked: false, newMag: null, doneN: AR.doneN || 0 };
  if (!A) return;
  if (S && S.w === A.w) { const u = clamp((S.t - S.lead) / S.L, 0, 1);
    if (S.res === 'JAM' && !A.jam) A.jam = { t: 0, T: Math.max(.4, S.end - S.t), p0: A.p };
    if (A.jam) { A.jam.t += dt; } else A.p = Math.max(A.p, u); }
  else if (!A.fin) { if ((AR.doneN || 0) !== A.doneN) { const res = AR.last && AR.last.res; A.fin = res === 'PERFECT' ? RLA.snap : res === 'GOOD' ? RLA.good : .25; A.fp0 = A.p; A.ft = 0; A.jam = null; }
    else A.gone = true; }   /* a cancel (a swap, a ride, a knockdown): out */
  if (A.fin && !A.gone) { A.ft += dt; A.p = A.fp0 + (1 - A.fp0) * clamp(A.ft / A.fin, 0, 1); if (A.ft >= A.fin + .2) A.gone = true; }
  const live = !A.gone && A.p < .99; A.k = damp(A.k, live ? 1 : 0, live ? RLA.inR : RLA.outR, dt); if (A.gone && A.k < .01) { if (A.newMag) { scene.remove(A.newMag.m); A.newMag = null; } RLA.a = null; return; }
  const B = wrBones(); if (!B) return; model.updateMatrixWorld(true);
  const F = A.F, yaw = P.visYaw ?? P.yaw; _rF.set(Math.sin(yaw), 0, Math.cos(yaw)); _rR.set(-_rF.z, 0, _rF.x);   /* her forward / right (10's convention) */
  const J = A.jam, jq = J ? clamp(J.t / J.T, 0, 1) : 0;
  let p = A.p; if (J) p = Math.max(J.p0, Math.min(.58, J.p0 + (.58 - J.p0) * sm01(0, .18, jq))); if (J && jq > .62) p = .58 + .24 * sm01(.62, .84, jq);   /* the jam: the mag goes in, then the HARD rack at its end */
  const k = A.k, kw = k * sm01(0, .12, p) * (1 - sm01(.86, 1, p)) * (J ? 1 : 1), kOff = k * sm01(.02, .14, p) * (1 - sm01(.84, .98, p));
  const ch = (spine2 || B.Hips).getWorldPosition(_rA), hipP = B.Hips.getWorldPosition(new THREE.Vector3()), dual = rlaFam(A.w) === 'dual';
  // 1) the gun hand(s): to the work spot in front of her chest, the barrel tipped (muzzle up + in)
  const hands = dual ? [['Right', 1], ['Left', -1]] : [['Right', 1]];
  for (const [S2, sd] of hands) { if (!F.work || kw < .002) break; const up = B[S2 + 'Arm'], mid = B[S2 + 'ForeArm'], end = B[S2 + 'Hand'];
    const shake = J ? Math.sin(J.t * 38) * .025 * sm01(.18, .24, jq) * (1 - sm01(.38, .44, jq)) : 0;
    _rB.copy(ch).addScaledVector(_rR, F.work[0] * sd * (dual ? 1.6 : 1)).addScaledVector(_rU, F.work[1] + shake).addScaledVector(_rF, F.work[2]);
    _rD.copy(_rR).multiplyScalar(sd * .7).addScaledVector(_rU, -.6).addScaledVector(_rF, -.3); wrLimb(up, mid, end, _rB, _rD, kw);
    const want = _rD.copy(_rF).multiplyScalar(Math.cos(F.tilt)).addScaledVector(_rU, Math.sin(F.tilt)).addScaledVector(_rR, -.35 * sd).normalize();
    { const pw = new THREE.Quaternion(); end.parent.getWorldQuaternion(pw); end.getWorldQuaternion(_rQ); const q = new THREE.Quaternion().setFromUnitVectors(rlaBarrel(S2, new THREE.Vector3()), want); q.slerp(new THREE.Quaternion(), 1 - kw); end.quaternion.copy(pw.invert().multiply(q.multiply(_rQ))); end.updateMatrixWorld(true); } }
  // 2) the off hand(s): the well -> the belt -> the well -> the rack; the props
  const gh = (isTube() ? launcher : handBone()).getWorldPosition(new THREE.Vector3()), gb = rlaBarrel('Right', new THREE.Vector3());
  if (!dual && kOff > .002) { let tgt = rlaOffTarget(F, p, gh, gb, _rR, _rF, hipP, 1, new THREE.Vector3());
    if (J && jq > .4 && jq < .62) { const hit = Math.abs(Math.sin((jq - .4) / .22 * Math.PI * 2)); tgt = tgt.copy(gh).addScaledVector(_rR, -.06 - .16 * hit).addScaledVector(_rU, .05); if (hit < .15 && !J['h' + Math.round((jq - .4) / .11)]) { J['h' + Math.round((jq - .4) / .11)] = 1; sfxSet('imp_knock', .35, .9, 1.1); } }   /* THE SMACKS */
    _rD.copy(_rR).multiplyScalar(-.6).addScaledVector(_rU, -.7).addScaledVector(_rF, -.2); wrLimb(B.LeftArm, B.LeftForeArm, B.LeftHand, tgt, _rD, kOff); }
  if (dual && kOff > .002) for (const [S2, sd] of [['Right', 1], ['Left', -1]]) { const h = B[S2 + 'Hand'].getWorldPosition(new THREE.Vector3()); const down = sm01(.24, .34, p) * (1 - sm01(.4, .5, p));
    if (down > .01) { const tgt = _rB.copy(hipP).addScaledVector(_rR, .2 * sd).addScaledVector(_rU, -.02).addScaledVector(_rF, .04); _rD.copy(_rR).multiplyScalar(sd).addScaledVector(_rF, -.3); h.lerp(tgt, down); wrLimb(B[S2 + 'Arm'], B[S2 + 'ForeArm'], B[S2 + 'Hand'], h, _rD, kOff); } }
  // 3) the head: through a JAM she looks at the gun
  if (J) { const rc = RECS[charId]; if (rc && !rc.headB) headYawOff(rc, P.yaw); const hb = rc && (rc.neckB || rc.headB); if (hb) { const lk = sm01(.12, .22, jq) * (1 - sm01(.8, .95, jq)) * k;
    if (lk > .01) { hb.getWorldPosition(_rB); _rC.subVectors(gh, _rB).normalize(); _rQ.setFromUnitVectors(_rF, _rC); _rQ.slerp(new THREE.Quaternion(), 1 - .7 * lk); stabRot(hb, _rQ); } } }
  // 4) the beats: the drop, the fresh mag in the off hand, the slap, the rack
  const offH = B.LeftHand.getWorldPosition(new THREE.Vector3());
  if (!A.dropped && p >= .2) { A.dropped = true; sfxSet('imp_metal', .12, 1.8, 2.1); rlaProp(_rB.copy(gh).addScaledVector(gb, F.well[0]).addScaledVector(_rU, F.well[1] - .04), F.mag, true);
    if (dual) rlaProp(B.LeftHand.getWorldPosition(new THREE.Vector3()).addScaledVector(_rU, -.08), F.mag, true); }
  if (!A.newMag && p >= .36 && p < .55 && !dual) A.newMag = rlaProp(offH, F.mag, false);
  if (A.newMag) { A.newMag.m.position.copy(offH).addScaledVector(_rU, .03); A.newMag.m.quaternion.copy(B.LeftHand.getWorldQuaternion(_rQ)); }
  if (!A.slapped && p >= .53) { A.slapped = true; if (A.newMag) { scene.remove(A.newMag.m); RLA.props.splice(RLA.props.indexOf(A.newMag), 1); A.newMag = null; } sfxSet('imp_metal', .28, 1.3, 1.5); sfxSet('clang', .12, 2.4, 2.6); }
  if (!A.racked && p >= .73) { A.racked = true; sfxSet('clang', J ? .4 : .22, J ? 1.3 : 1.9, J ? 1.4 : 2.1); if (J && typeof haptic === 'function') haptic(20); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'RELOAD ANIM: ' + (RLA.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RLA.on = !RLA.on; try { localStorage.setItem('santa.rla', RLA.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (window.JAX) window.JAX.rla = RLA; }, 0);
