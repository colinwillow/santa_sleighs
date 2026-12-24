// ================================================================ THE GENERAL HUD + THROW PART (SANTA b111), rescued from Cyanide's 05s_boombox.js.
// Cyanide parked these general fixes in its BOOMBOX part, so cutting the boombox (b103) lost them: the HUD placement (PEZ / HUDL core bar / LEFT COLUMN
// ONE), SAFE AREAS (--sal / --sar / --sat / --sab), the WEAPON FOLD BUTTON off (his: 'I don't know why you would minimize two buttons into one'),
// the FOOTBALL THROW + START+RING guide (the arc's first stretch + the landing ring), the throw pose + failsafe, air-throw aim, the warp grid's
// CAP / IDLE SKIP / weapon character, perfect-reload fx, HUD clearance + the reload button, paired HUD buttons, canvas fill, the HUD surge,
// the interact spot, the reload bar slim, the pickup look, loot crates, the HUD layout rule. Cut out: the boombox kit + game, the vehicle cube,
// the throwable revolver, the jet drop aim, the arena cam, the one vehicle button, the ride prompt, the territory / cube-paint score bar.
// ================================================================ THE PEZ STACK (Colin, Dec 7: "think of that section like a PEZ machine: the bottom one is the closest it can
// get to you, spot number one. Every time you get something it goes into spot two, then three. If you use something in spot two and there's something
// above it, they all move down a notch. Always as close to your thumb as they can be, without intersecting where your thumb typically is")
// * ONE column on the left (safe-area aware): the 'ultimate powers' -- MUSIC (the boombox), BIKE, JET, future summons. Slot 1 = just ABOVE the X-ray goggles
//   button (it stays where it is, above the left thumb's pad zone); slots stack upward. An item ENTERS at the next free slot (a pop-in); when one leaves (used,
//   loaded into the grenade slot, not charged) everything above it SLIDES DOWN a notch (eased, CSS transition on top, no pops).
// * In landscape the column sits just right of the power-up grid when the grid is in its way, the same bottom-up order.
// * The CAMERA button moves up out of the stack: under the bars, top-left (CAMERA BUTTON: HIGH, default; OLD = where it was).
// * A vehicle button is IN the stack only when it's ready (charged, or GOD: ALL VEHICLES); the loaded one is out (it's in the grenade slot).
// Perf MISC: LEFT STACK: PEZ / OLD, CAMERA BUTTON: HIGH / OLD, THROW MODE: THROW / AUTO / SKY DROP.
const PEZ = { mode: (() => { try { const v = localStorage.getItem('santa.pez2'); return ['SMART', 'PEZ', 'OLD'].includes(v) ? v : 'SMART'; } catch (e) { return 'SMART'; } })(), lastVeh: 'bike', on: true, camHigh: (() => { try { return localStorage.getItem('santa.camhigh') !== '0'; } catch (e) { return true; } })(),
  order: [], h: 40, gap: 10, ids: ['bbxbtn', 'vcbbtn', 'vcbjet'], st: null };
function pezWants(id) { const e = document.getElementById(id); if (!e) return false; if (typeof selecting !== 'undefined' && selecting) return false;
  if (PEZ.extra[id]) { try { return !!PEZ.extra[id](); } catch (e) { return false; } } return false; }
/* a future summon / power item joins the stack: PEZ.add('its-button-id', () => is it ready) */
/* (Dec 9) the robot SUMMON button ('hbsum', 05w) sits DIRECTLY ABOVE the goggles in every layout (the stack is built bottom-up) */
function pezAboveGog(w) { const i = w.indexOf('hbsum'); if (i < 0 || w.indexOf('gog') < 0) return w; w.splice(i, 1); w.splice(w.indexOf('gog') + 1, 0, 'hbsum'); return w; }
PEZ.on = PEZ.mode !== 'OLD'; PEZ.extra = {}; PEZ.add = (id, wants) => { PEZ.extra[id] = wants; if (!PEZ.ids.includes(id)) PEZ.ids.push(id); };
function pezStyle() { if (PEZ.st) return; PEZ.st = document.createElement('style'); PEZ.st.textContent = /* (1318, his landscape: 'that box + the column eat a quarter of the screen') LANDSCAPE SMART: the power-up grid becomes ONE narrow frameless column (no frame, no empty-slot circles, 36 px buttons); the ultimates sit in a second narrow column right beside it, 40 x 34 */
    'body.pezland #pwrail.lgrid { display: flex !important; flex-direction: column !important; width: auto !important; min-height: 0 !important; height: auto !important; padding: 0 !important; gap: 6px !important; background: none !important; border-color: transparent !important; clip-path: none !important; }'
    + ' body.pezland #pwrail.lgrid > * { width: 36px !important; height: 36px !important; } body.pezland #bbxbtn, body.pezland #vcbbtn, body.pezland #vcbjet { width: 40px !important; height: 34px !important; border-radius: 17px !important; } body.pezland #bbxbtn small, body.pezland #vcbbtn small, body.pezland #vcbjet small { font-size: 6px !important; }'
    + ' .pezi { transition: top var(--pezt, .28s) cubic-bezier(.3,.9,.4,1.15), left var(--pezt, .28s) ease; } .pezo { visibility: hidden !important; pointer-events: none !important; }'; document.head.appendChild(PEZ.st); }
/* the other left-side elements, as rects (each visible rail button, the camera, the goggles, the bars, the gun label) */
function pezObstacles() { const out = [], add = e => { if (!e) return; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && r.left < innerWidth * .5) { r.el = e; out.push(r); } };
  const rail = typeof invRail === 'function' ? invRail() : null; if (rail && getComputedStyle(rail).display !== 'none') { const rr = rail.getBoundingClientRect(); for (const c of rail.children) { const q = c.getBoundingClientRect(); if (q.bottom <= rr.top + 1 || q.top >= rr.bottom - 1) continue; /* scrolled out of the rail's window: not on screen */ add(c); const o = out[out.length - 1]; if (o && o.el === c) { const t = Math.max(o.top, rr.top), b = Math.min(o.bottom, rr.bottom); out[out.length - 1] = { left: o.left, right: o.right, top: t, bottom: b, width: o.width, height: b - t, el: c }; } } }
  for (const id of ['cam', 'gog', 'hudstack', 'wpnlabel']) add(document.getElementById(id)); return out; }
/* the readout: how many px the left column's rects overlap (0 = clean) -- every pair among the obstacles + the stack's own buttons */
function pezOverlap() { const R = pezObstacles().filter(r => r.top > 30), mine = PEZ.ids.map(id => document.getElementById(id)).filter(e => e && !e.classList.contains('pezo') && getComputedStyle(e).display !== 'none').map(e => { const r = e.getBoundingClientRect(); r.el = e; return r; }).filter(r => r.width);
  const all = [...R, ...mine]; let px = 0; PEZ.ovPairs = []; for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) { const A = all[a], B = all[b]; if (A.el && B.el && (A.el.contains(B.el) || B.el.contains(A.el))) continue; /* a child inside its own panel (the gun label on the bars) is not an overlap */
    const w = Math.min(A.right, B.right) - Math.max(A.left, B.left), h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top); if (w > 1 && h > 1) { px += Math.round(h); PEZ.ovPairs.push([(A.el && (A.el.id || A.el.title || A.el.className)) || 'pez', (B.el && (B.el.id || B.el.title || B.el.className)) || 'pez', Math.round(h)]); } } return px; }
/* how far the left HUD reaches in from the safe edge (rail buttons, the ultimates, the goggles / camera), px */
function pezWidth() { const sal = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0, R = pezObstacles().filter(r => r.el && r.el.id !== 'hudstack' && r.el.id !== 'wpnlabel'), mine = PEZ.ids.map(id => document.getElementById(id)).filter(e => e && !e.classList.contains('pezo') && getComputedStyle(e).display !== 'none').map(e => e.getBoundingClientRect()).filter(r => r.width);
  const all = [...R, ...mine]; return all.length ? Math.round(Math.max(...all.map(r => r.right)) - sal) : 0; }
// (1353, his 1351 shot: "move MUSIC up next to the camera ... the left buttons should match the right column: same size, same look, same vertical rhythm,
// the most-used lowest, in thumb reach, matching the right column's height band") LEFT BUTTONS: MATCH (portrait, default): JET / BIKE / the goggles become the
// right column's 50 px glass circles (icon only, the same fill + border), stacked bottom-up from the right column's lowest button (BIKE lowest, then JET,
// then the goggles) on its 62 px rhythm, round the power-up rail; MUSIC sits beside the camera at the top. PILLS = the 1316 layout.
PEZ.match = (() => { try { return localStorage.getItem('santa.lmatch') !== '0'; } catch (e) { return true; } })();
const PZI = { bike: '<svg class="lic" viewBox="0 0 24 24" width="26" height="26"><circle cx="5.5" cy="16" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18.5" cy="16" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 16l4-6h5l4 6M9.5 10l-1.5-3h-2.5M14.5 10l2-3h2.5M11 13.5h3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  jet: '<svg class="lic" viewBox="0 0 24 24" width="26" height="26"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12h12.2l5 2-5 2H3.5z"/><path d="M4.6 12L3.6 9.2h2l1.4 2.8"/><path d="M8.2 12c.5-1.3 1.6-1.9 3.3-1.9"/><path d="M14.6 12l1.2-3h1.9"/><path d="M10.6 16v1.8"/><rect x="6" y="17.8" width="9.2" height="3" rx="1.5"/></g><path d="M8 23h1.6M11.6 23h1.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".7"/></svg>', /* (Colin, on 1777) the JET BIKE, side on: hull + nose, saddle, bars, tail fin, a booster pod on its arm, hover dashes -- was a plane */

  music: '<svg class="lic" viewBox="0 0 24 24" width="22" height="22"><path d="M9 17.5V5.5l10-2v12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="2.6" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.6" fill="currentColor"/></svg>' };
PEZ.one = (() => { try { return localStorage.getItem('santa.lone') !== '0'; } catch (e) { return true; } })();
PEZ.gogLow = (() => { try { return localStorage.getItem('santa.goglow') !== '0'; } catch (e) { return true; } })();
function pezMatchStyle() { if (PEZ.mst) return; PEZ.mst = document.createElement('style'); PEZ.mst.textContent = 'body.lhud #vcbbtn, body.lhud #vcbjet, body.lhud #bbxbtn, body.lhud #gog { width: 50px !important; height: 50px !important; border-radius: 25px !important; padding: 0 !important; border: 1px solid rgba(255,255,255,.3) !important; color: rgba(255,214,244,.92) !important; }'
    + ' body.lhud #vcbbtn, body.lhud #vcbjet, body.lhud #bbxbtn { background-color: rgba(10,14,10,.3) !important; } body.lhud #vcbbtn { background-image: linear-gradient(0deg, rgba(54,238,255,.30) var(--c), rgba(0,0,0,0) var(--c)) !important; }'
    + ' body.lhud #vcbbtn.ready, body.lhud #vcbjet.ready { border-color: #36eeff !important; background-color: rgba(255,47,196,.26) !important; } body.lhud #vcbbtn.hold, body.lhud #vcbjet.hold { border-color: #ff2fc4 !important; background-color: rgba(255,47,196,.45) !important; }'
    + ' body.lhud #vcbbtn > span, body.lhud #vcbbtn > small, body.lhud #vcbjet > span, body.lhud #vcbjet > small, body.lhud #bbxbtn > span, body.lhud #bbxbtn > small { display: none !important; } .lic { display: none; } body.lhud .lic { display: block; }'
    + ' body.lhud #bbxbtn { width: 44px !important; height: 44px !important; }'; document.head.appendChild(PEZ.mst);
  for (const [id, k] of [['vcbbtn', 'bike'], ['vcbjet', 'jet'], ['bbxbtn', 'music']]) { const e = document.getElementById(id); if (e && !e.querySelector('.lic')) e.insertAdjacentHTML('beforeend', PZI[k]); } }
function pezMatch() { const land = innerWidth > innerHeight, on = PEZ.on && PEZ.mode === 'SMART' && PEZ.match && !land && !(typeof selecting !== 'undefined' && selecting); document.body.classList.toggle('lhud', on); if (!on) return false;
  pezStyle(); pezMatchStyle(); const vis = e => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0, S = 50, STEP = 62, sal = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0, x = 14 + sal;
  // the band: down to the right column's lowest button (the grenade / the reload)
  let floor = innerHeight * .73; const rb = ['bombbtn', 'arBtn'].map(id => document.getElementById(id)).filter(vis).map(e => e.getBoundingClientRect()); if (rb.length) floor = Math.max(...rb.map(r => r.bottom));
  const gog = document.getElementById('gog'), hasG = vis(gog) || (gog && gog.dataset.pz === '1'), veh = [...['vcbbtn', 'vcbjet'].filter(pezWants), ...PEZ.ids.filter(id => PEZ.extra[id] && pezWants(id))];
  const want = pezAboveGog(PEZ.gogLow ? [...(hasG ? ['gog'] : []), ...veh] : [...veh, ...(hasG ? ['gog'] : [])]);
  const obs = pezObstacles().filter(r => !r.el || (r.el.id !== 'gog' && r.el.id !== 'hudstack' && r.el.id !== 'wpnlabel'));
  const hs = document.getElementById('hudstack'), ceil = hs && hs.getBoundingClientRect().height ? hs.getBoundingClientRect().bottom + 90 : 120; const pos = [], xs = []; let y = floor;
  const hitAt = (xx, top) => obs.find(r => r.left < xx + S && r.right > xx - 2 && r.top < top + S + 3 && r.bottom > top - 3);
  if (PEZ.gogLow) { /* (his: 'the goggles went to the TOP -- that's not reachable') LOW: the goggles take the lowest slot; what doesn't fit under the power-up rail goes
       in a second column beside it (x + STEP), bottom-up from the same floor -- everything stays in the right column's low band, nothing jumps over the rail */
    let y0 = floor, y1 = floor, x1 = x + STEP; for (const id of want) { const t0 = y0 - S; if (!hitAt(x, t0) && t0 >= ceil) { pos.push(t0); xs.push(x); y0 = t0 - (STEP - S); continue; }
      let t1 = y1 - S, g = 0; while (hitAt(x1, t1) && g++ < 12) t1 = hitAt(x1, t1).top - (STEP - S) - S; pos.push(t1); xs.push(x1); y1 = t1 - (STEP - S); y0 = -1e9; } }
  else for (let k = 0; k < want.length; k++) { let top = y - S, g = 0; for (;;) { const hit = hitAt(x, top); if (!hit || g++ > 12) break; top = hit.top - (STEP - S) - S; } pos.push(top); xs.push(x); y = top - (STEP - S); }
  PEZ.collapsed = false; PEZ.order = want.slice();
  for (const id of [...PEZ.ids, 'gog']) { const e = document.getElementById(id); if (!e || id === 'bbxbtn') continue; const i = want.indexOf(id); if (i < 0) { if (id !== 'gog') { e.classList.add('pezo'); e.dataset.pz = ''; } continue; }
    const top = Math.round(Math.max(ceil, pos[i])), left = Math.round(xs[i]); if (e.dataset.pz !== '1') { e.classList.remove('pezi'); e.style.top = top + 'px'; e.style.left = left + 'px'; e.style.bottom = 'auto'; void e.offsetWidth; e.classList.add('pezi'); e.dataset.pz = '1'; }
    else { if (e.style.top !== top + 'px') e.style.top = top + 'px'; if (e.style.left !== left + 'px') e.style.left = left + 'px'; e.style.bottom = 'auto'; } if (id !== 'gog') e.classList.remove('pezo'); }
  // the camera HIGH, MUSIC beside it
  const cam = document.getElementById('cam'), mus = document.getElementById('bbxbtn'); if (vis(cam) && PEZ.camHigh && hs) { const r = hs.getBoundingClientRect(); cam.style.top = Math.round(r.bottom + 26) + 'px'; cam.style.bottom = 'auto'; cam.dataset.pzcam = '1'; }
  if (mus) { if (pezWants('bbxbtn')) { let l = x, t = (hs ? hs.getBoundingClientRect().bottom : 100) + 26; if (vis(cam)) { const r = cam.getBoundingClientRect(); l = r.right + 10; t = r.top + (r.height - 44) / 2; }
      mus.style.left = Math.round(l) + 'px'; mus.style.top = Math.round(t) + 'px'; mus.style.bottom = 'auto'; mus.classList.remove('pezo'); mus.dataset.pz = '1'; } else { mus.classList.add('pezo'); mus.dataset.pz = ''; } }
  return true; }
// ---- the WEAPON FOLD BUTTON (08 #railfold, the '-' over the weapon buttons that folds them into one pill): his 'I don't know why you would minimize two
// buttons into one... it's just extra stuff' -> hidden (perf WEAPON FOLD BUTTON, default OFF). A rack already folded is unfolded once, so nothing is stuck.
const FOLDB = { on: (() => { try { return localStorage.getItem('santa.foldbtn') === '1'; } catch (e) { return false; } })(), st: null };
function foldbApply() { if (!FOLDB.st) { FOLDB.st = document.createElement('style'); document.head.appendChild(FOLDB.st); } FOLDB.st.textContent = FOLDB.on ? '' : '#railfold { display: none !important; }';
  if (!FOLDB.on) try { if (typeof HPILL !== 'undefined' && HPILL.st && HPILL.st.rail) { HPILL.st.rail = 0; if (typeof hpillSave === 'function') hpillSave(); if (typeof hpillTick === 'function') hpillTick(true); } } catch (e) {} }
setTimeout(foldbApply, 0);
// ---- SAFE AREAS (his 1491 landscape: the left buttons under the iPhone's camera cut-out). The HUD placed from JS read --sal / --sar / --sab, which were
// never defined (= 0). A probe with env(safe-area-inset-*) padding is read on resize / rotation (and every 2 s) into those vars, in px, on :root; a debug
// override (JAX.bbx.SAFE.ov = { l, r, t, b }) stands in for a phone in a headless test.
const SAFE = { l: 0, r: 0, t: 0, b: 0, ov: null, el: null };
function safeRead() { if (!SAFE.el) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(d); SAFE.el = d; }
  const cs = getComputedStyle(SAFE.el), o = SAFE.ov || {}; const v = { l: o.l ?? (parseFloat(cs.paddingLeft) || 0), r: o.r ?? (parseFloat(cs.paddingRight) || 0), t: o.t ?? (parseFloat(cs.paddingTop) || 0), b: o.b ?? (parseFloat(cs.paddingBottom) || 0) };
  const R = document.documentElement.style; for (const [k, n] of [['l', '--sal'], ['r', '--sar'], ['t', '--sat'], ['b', '--sab']]) if (SAFE[k] !== v[k] || !R.getPropertyValue(n)) { SAFE[k] = v[k]; R.setProperty(n, v[k] + 'px'); } }
addEventListener('resize', () => setTimeout(safeRead, 60)); addEventListener('orientationchange', () => setTimeout(safeRead, 250)); setInterval(safeRead, 2000); setTimeout(safeRead, 0);
// ---- HUD LAYOUT: CORE BAR (his, on 1491: 'the core ones -- the robot, the goggles, for now the bike + the jet -- along the bottom, in the middle or the
// corners, easy for the fingers but out of the way; the left side for the power-ups'). The pads float (a touch on either half becomes that stick), so the
// least-used strip is the bottom middle, just over the home bar: the CORE BAR = ROBOT (05w #hbsum), GOGGLES, JET, BIKE in one row, one style (46 px glass
// circles, the same SVG icons in both orientations: no more pink-filled labels in landscape vs the cyan outline in portrait), centred between the safe
// edges. The JET + BIKE are next to each other so they can later fold into one BACKPACK slot. The LEFT COLUMN = the power-up rail (all of it) + MUSIC +
// the camera. OLD = the 1421 one-column layout. Perf: HUD LAYOUT.
const HUDL = { flush: (() => { try { return localStorage.getItem('santa.dockflush') !== '0'; } catch (e) { return true; } })(), dock: (() => { try { return localStorage.getItem('santa.dock') !== '0'; } catch (e) { return true; } })(), core: (() => { try { return localStorage.getItem('santa.hudl') !== 'OLD'; } catch (e) { return true; } })(), /* (no LS here: it is declared further down this part) */ ids: ['hbsum', 'gog', 'vcbjet', 'vcbbtn'], S: 46, G: 12, st: null };
function hudlStyle() { if (HUDL.st) return; HUDL.st = document.createElement('style'); const sel = k => HUDL.ids.map(id => 'body.corebar #' + id + k + ', body.corebar.pezland #' + id + k + ', body.corebar.lhud #' + id + k).join(', ');
  HUDL.st.textContent = sel('') + ' { width: 46px !important; height: 46px !important; border-radius: 23px !important; padding: 0 !important; border: 1px solid rgba(255,255,255,.34) !important; background-color: rgba(10,14,10,.3) !important; color: rgba(255,214,244,.92) !important; display: flex !important; align-items: center !important; justify-content: center !important; box-shadow: none !important; }'
    + ' body.corebar #vcbbtn > span, body.corebar #vcbbtn > small, body.corebar #vcbjet > span, body.corebar #vcbjet > small { display: none !important; } body.corebar #vcbbtn .lic, body.corebar #vcbjet .lic, body.corebar #gog .lic { display: block !important; }'
    + ' body.corebar #vcbbtn { background-image: linear-gradient(0deg, rgba(54,238,255,.30) var(--c), rgba(0,0,0,0) var(--c)) !important; } body.corebar #vcbbtn.ready, body.corebar #vcbjet.ready { border-color: #36eeff !important; } body.corebar #vcbbtn.hold, body.corebar #vcbjet.hold { border-color: #ff2fc4 !important; background-color: rgba(255,47,196,.45) !important; }'
    + ' body.corebar #gog svg, body.corebar #hbsum svg { width: 24px !important; height: 24px !important; }'
    + ' ' + HUDL.ids.map(id => 'body.corebar.cdock #' + id + ', body.corebar.cdock.pezland #' + id + ', body.corebar.cdock.lhud #' + id).join(', ') + ' { width: 58px !important; height: 46px !important; border-radius: 16px 16px 0 0 !important; border-bottom: 0 !important; background-color: rgba(12,14,22,.55) !important; background-image: linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,0) 55%) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.18) !important; }'
    + ' body.corebar.cdock #vcbbtn { background-image: linear-gradient(0deg, rgba(54,238,255,.30) var(--c), rgba(0,0,0,0) var(--c)), linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,0) 55%) !important; }'
    + ' ' + HUDL.ids.map(id => 'html.dk body.corebar #' + id + ', html.dk body.corebar.pezland #' + id).join(', ') + ' { width: calc(46px * var(--dk)) !important; height: calc(46px * var(--dk)) !important; border-radius: calc(23px * var(--dk)) !important; }'
    + ' ' + HUDL.ids.map(id => 'html.dk body.corebar.cdock #' + id + ', html.dk body.corebar.cdock.pezland #' + id).join(', ') + ' { width: calc(58px * var(--dk)) !important; height: calc(46px * var(--dk)) !important; border-radius: calc(16px * var(--dk)) calc(16px * var(--dk)) 0 0 !important; }'
    + ' html.dk body.corebar #gog svg, html.dk body.corebar #hbsum svg, html.dk body.corebar .lic { width: calc(24px * var(--dk)) !important; height: calc(24px * var(--dk)) !important; }'
    + ' html.dk #bbxbtn { transform: scale(var(--dk)); transform-origin: 0 100%; } /* (1599) desktop: the MUSIC button */'
    + ' #fpschip.coremini { top: var(--fpsT) !important; right: var(--fpsR) !important; left: auto !important; } .trshide { display: none !important; }';
  document.head.appendChild(HUDL.st); }
function coreBarIds() { const vis = e => e && getComputedStyle(e).display !== 'none'; const out = []; for (const id of HUDL.ids) { const e = document.getElementById(id); if (!e) continue;
    if (typeof PEZ !== 'undefined' && PEZ.ids.includes(id)) { if (typeof pezWants === 'function' && !pezWants(id)) { e.classList.add('pezo'); continue; } e.classList.remove('pezo'); } else if (!vis(e)) continue;
    if ((id === 'vcbbtn' || id === 'vcbjet') && !e.querySelector('.lic')) e.insertAdjacentHTML('beforeend', PZI[id === 'vcbbtn' ? 'bike' : 'jet']); out.push(e); } return out; }
function coreBar() { const on = HUDL.core && !(typeof selecting !== 'undefined' && selecting); document.body.classList.toggle('corebar', on); if (!on) return false; hudlStyle(); if (typeof pezMatchStyle === 'function') pezMatchStyle();
  document.body.classList.toggle('cdock', HUDL.dock); /* (his, on 1530: 'along the bottom bottom... the bottoms flat against the wall... side to side, a bit of flat between') BOTTOM DOCK: the row sits ON the bottom safe edge as one strip of flat-bottomed, round-topped tabs */
  const dk = document.documentElement.classList.contains('dk') ? (window.DKS || 1) : 1; /* (1599, desktop pass 5: the HUD) the bottom row sizes from the desktop scale (index --dk; phones 1) */
  const L = coreBarIds(), S = (HUDL.dock ? 58 : HUDL.S) * dk, Hh = (HUDL.dock ? 46 : HUDL.S) * dk, G = (HUDL.dock ? 4 : HUDL.G) * dk, n = L.length; if (!n) return true; const AH = window.__APPFIT && window.__APPFIT.on ? window.__APPFIT.H : innerHeight, w = n * S + (n - 1) * G, cx = (SAFE.l + innerWidth - SAFE.r) / 2, y = Math.round(AH - (HUDL.dock && HUDL.flush ? 0 : SAFE.b) - (HUDL.dock ? 0 : 12) - Hh) /* (his, on 1793: 'the bottom of those buttons aligns with the bottom of the screen') FLUSH: the dock's flat bottom ON the screen edge, over the home-indicator strip (a tap there is a tap; only an upward swipe is the system's) */;
  L.forEach((e, i) => { const x = Math.round(cx - w / 2 + i * (S + G)); e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.bottom = 'auto'; e.style.right = 'auto'; e.dataset.pz = '1'; });
  HUDL.rect = { x: Math.round(cx - w / 2), y, w, h: Hh }; return true; }
/* the debug readouts: the mini FPS pill (his 'the 30 badge floats off the gun' -- it is the FPS pill, not ammo) gets its own spot under the map with 'fps' on
   it; the full 'fps . worst . res . draws' line hides while the pill is collapsed, else sits clear of the bars (portrait: under the map row) */
function coreReadouts() { if (!HUDL.core || typeof FPSC === 'undefined') return; const map = document.getElementById('thudmap') || document.getElementById('minimap'), hs = document.getElementById('hudstack');
  const mr = map && map.getBoundingClientRect(), base = Math.max(mr && mr.height ? mr.bottom : 0, hs && hs.getBoundingClientRect().height ? hs.getBoundingClientRect().bottom : 0) + 6;
  const E = FPSC.el; if (E) { E.classList.toggle('coremini', !!FPSC.mini); if (FPSC.mini) { const HF = typeof HLAY !== 'undefined' && HLAY.on && HLAY.fps; E.style.setProperty('--fpsT', (HF ? HF[1] : Math.round(mr && mr.height ? mr.bottom + 4 : base)) + 'px'); E.style.setProperty('--fpsR', (HF ? HF[0] : Math.round(SAFE.r + 8)) + 'px');   /* (HLAY: the solver's spot) */ if (/^\d+$/.test(E.textContent)) E.textContent += ' fps'; } }
  if (typeof TRES !== 'undefined' && TRES.el) TRES.el.classList.toggle('trshide', !(typeof selecting !== 'undefined' && selecting)); /* in play the FPS chip / pill already carries it: the duplicate line (it sat ghosted behind the bars) shows on the title only */ }
// ---- LEFT COLUMN: ONE (his, on 1403: 'the JET sits one column over and sticks out -- nothing should really be sticking out'): every left button in ONE
// aligned column at the safe edge, in thumb reach, nothing overlapping, both orientations. Bottom-up from the floor: the goggles, BIKE, JET (+ the other
// summons; landscape: MUSIC too, the camera is hidden there), then the POWER-UP RAIL moved up to sit right above them (its max-height = the room left: it
// scrolls if it holds more than fits), the camera on top (portrait, with MUSIC beside it, as 1353). Out of room -> the two vehicles fold into the ONE
// VEHICLE slot (tap = the last used, hold = switch: the 1308 fold). Floor: portrait = the right column's lowest button; landscape = near the bottom.
// TWO = the 1403 layout (the vehicles in a second column beside the rail).
function pezOneOff() { const rail = typeof invRail === 'function' ? invRail() : null; if (rail && rail.dataset.one != null) { rail.style.top = rail.dataset.one; rail.style.maxHeight = rail.dataset.oneMh; if (rail.dataset.oneOv != null) { rail.style.overflowY = ''; rail.style.overflowX = ''; rail.style.overflow = rail.dataset.oneOv; delete rail.dataset.oneOv; } delete rail.dataset.one; delete rail.dataset.oneMh; } }
function pezOne() { const land = innerWidth > innerHeight, sel = typeof selecting !== 'undefined' && selecting;
  if (!PEZ.one || !PEZ.on || PEZ.mode !== 'SMART' || sel || (!land && !PEZ.match)) { pezOneOff(); return false; }
  document.body.classList.toggle('lhud', !land); document.body.classList.toggle('pezland', land); PEZ.h = land ? 34 : 40; PEZ.gap = land ? 6 : 10; pezStyle(); if (!land) pezMatchStyle();
  const vis = e => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0, css = k => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k)) || 0, x = 14 + css('--sal');
  const G = land ? 6 : 10, H = id => land ? (id === 'gog' ? 40 : 34) : 50, W = id => land ? (id === 'gog' ? 48 : 40) : 50;
  let floor; if (land) floor = innerHeight - css('--sab') - 12; else { floor = innerHeight * .73; const rb = ['bombbtn', 'arBtn'].map(id => document.getElementById(id)).filter(vis).map(e => e.getBoundingClientRect()); if (rb.length) floor = Math.max(...rb.map(r => r.bottom)); }
  const hs = document.getElementById('hudstack'), cam = document.getElementById('cam'), mus = document.getElementById('bbxbtn'), gog = document.getElementById('gog'), rail = typeof invRail === 'function' ? invRail() : null;
  let ceil = hs && hs.getBoundingClientRect().height ? hs.getBoundingClientRect().bottom + (land ? 8 : 26) : 100;
  if (!land && vis(cam) && PEZ.camHigh) { cam.style.top = Math.round(ceil) + 'px'; cam.style.bottom = 'auto'; cam.dataset.pzcam = '1'; ceil = ceil + cam.getBoundingClientRect().height + G; }
  const core = HUDL.core; const hasG = !core && (vis(gog) || (gog && gog.dataset.pz === '1')); let veh = core ? PEZ.ids.filter(id => id !== 'bbxbtn' && !HUDL.ids.includes(id) && PEZ.extra[id] && pezWants(id)) : [...['vcbbtn', 'vcbjet'].filter(pezWants), ...PEZ.ids.filter(id => id !== 'bbxbtn' && PEZ.extra[id] && pezWants(id))];
  if (land && pezWants('bbxbtn')) veh.push('bbxbtn');
  const railH = rail && vis(rail) ? Math.min(rail.scrollHeight, 400) : 0, railMin = Math.min(railH, land ? 82 : 92) /* the rail may scroll: at least two power-ups showing */, need = list => list.reduce((a, id) => a + H(id) + G, 0) + (railMin ? railMin + G : 0);
  PEZ.collapsed = false; if (need([...(hasG ? ['gog'] : []), ...veh]) > floor - ceil && veh.includes('vcbbtn') && veh.includes('vcbjet')) { PEZ.collapsed = true; veh = veh.filter(id => id !== 'vcbjet'); }
  const want = pezAboveGog([...(hasG ? ['gog'] : []), ...veh]); let y = floor; PEZ.order = want.slice();
  for (const id of [...PEZ.ids, 'gog']) { const e = document.getElementById(id); if (!e) continue; if (!land && id === 'bbxbtn') continue; if (core && HUDL.ids.includes(id)) continue; const i = want.indexOf(id);
    if (i < 0) { if (id !== 'gog') { e.classList.add('pezo'); e.dataset.pz = ''; } continue; } }
  for (const id of want) { const e = document.getElementById(id); if (!e) continue; const top = Math.round(Math.max(ceil, y - H(id))), left = Math.round(x + (land ? (48 - W(id)) / 2 : 0));
    if (e.dataset.pz !== '1') { e.classList.remove('pezi'); e.style.top = top + 'px'; e.style.left = left + 'px'; e.style.bottom = 'auto'; void e.offsetWidth; e.classList.add('pezi'); e.dataset.pz = '1'; }
    else { if (e.style.top !== top + 'px') e.style.top = top + 'px'; if (e.style.left !== left + 'px') e.style.left = left + 'px'; e.style.bottom = 'auto'; } if (id !== 'gog') e.classList.remove('pezo'); y = top - G; }
  if (rail && vis(rail)) { if (rail.dataset.one == null) { rail.dataset.one = rail.style.top || ''; rail.dataset.oneMh = rail.style.maxHeight || ''; }
    /* whole power-ups only: the visible height snaps to a whole number of rail buttons (it scrolls for the rest), sitting right on top of the stack */
    const kids = [...rail.children].filter(c => getComputedStyle(c).display !== 'none'), kh = kids.length ? kids[0].getBoundingClientRect().height : 40, kg = parseFloat(getComputedStyle(rail).rowGap || getComputedStyle(rail).gap) || 8, pad = 4;
    const room = y - ceil, n = Math.max(1, Math.min(kids.length, Math.floor((room - pad + kg) / (kh + kg)))), h = Math.min(railH, n * kh + (n - 1) * kg + pad);
    rail.style.top = Math.round(y - h) + 'px'; rail.style.maxHeight = Math.round(h) + 'px'; if (rail.style.overflowY !== 'auto') { rail.dataset.oneOv = rail.style.overflow || ''; rail.style.overflow = ''; rail.style.overflowY = 'auto'; rail.style.overflowX = 'hidden'; } PEZ.railShow = n; }
  if (!land && mus) { if (pezWants('bbxbtn')) { let l = x, t = (hs ? hs.getBoundingClientRect().bottom : 100) + 26; if (vis(cam)) { const r = cam.getBoundingClientRect(); l = r.right + 10; t = r.top + (r.height - 44) / 2; }
      mus.style.left = Math.round(l) + 'px'; mus.style.top = Math.round(t) + 'px'; mus.style.bottom = 'auto'; mus.classList.remove('pezo'); mus.dataset.pz = '1'; } else { mus.classList.add('pezo'); mus.dataset.pz = ''; } }
  return true; }
function pezTick() { try { safeRead.n = (safeRead.n || 0) + 1; if (safeRead.n === 1) safeRead(); coreBar(); coreReadouts(); } catch (e) { if (!HUDL.err) { HUDL.err = 1; console.warn('core bar', e); } } try { if (pezOne()) return; } catch (e) { if (!PEZ.oerr) { PEZ.oerr = 1; console.warn('pez one', e); } } try { if (pezMatch()) return; } catch (e) { if (!PEZ.merr) { PEZ.merr = 1; console.warn('pez match', e); } } { const pl = PEZ.mode === 'SMART' && innerWidth > innerHeight && !(typeof selecting !== 'undefined' && selecting); document.body.classList.toggle('pezland', pl); PEZ.h = pl ? 34 : 40; PEZ.gap = pl ? 6 : 10; }
  if (!PEZ.on) { for (const id of PEZ.ids) { const e = document.getElementById(id); if (e) e.classList.remove('pezi', 'pezo'); } return; } pezStyle();
  const gog = document.getElementById('gog'), vis = e => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0, land = innerWidth > innerHeight;
  // the floor: just above the goggles (or, if they're hidden, a third of the way up from the bottom)
  let floor = innerHeight * .66, x = 14 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0); if (vis(gog)) { const r = gog.getBoundingClientRect(); floor = r.top - PEZ.gap; x = r.left + (r.width - 48) / 2; }
  let ceil = 8; const cam = document.getElementById('cam'); if (vis(cam)) { const r = cam.getBoundingClientRect(); if (r.bottom < floor) ceil = Math.max(ceil, r.bottom + 8); }
  const hs = document.getElementById('hudstack'); if (hs && hs.getBoundingClientRect().height) ceil = Math.max(ceil, hs.getBoundingClientRect().bottom + (land ? 6 : 26));
  if (land) { const rail = typeof invRail === 'function' ? invRail() : null; if (vis(rail)) { const r = rail.getBoundingClientRect(); if (r.bottom > ceil && r.top < floor) { const kids = [...rail.children].filter(c => getComputedStyle(c).display !== 'none').map(c => c.getBoundingClientRect()).filter(q => q.width);
      if (PEZ.mode === 'SMART' && kids.length && vis(gog)) { const gt = Math.round(Math.max(...kids.map(q => q.bottom)) + 8); if (Math.abs(gog.getBoundingClientRect().top - gt) > 1) { gog.style.top = gt + 'px'; gog.style.bottom = 'auto'; } } /* the goggles right under the single rail column */ x = (kids.length ? Math.max(...kids.map(q => q.right)) : r.right) + (PEZ.mode === 'SMART' ? 6 : 10); if (vis(gog)) floor = gog.getBoundingClientRect().bottom; /* beside the grid, clear of the goggles: down to their foot */ } } }
  const want = PEZ.ids.filter(pezWants); PEZ.order = PEZ.order.filter(id => want.includes(id)); for (const id of want) if (!PEZ.order.includes(id)) PEZ.order.push(id); /* arrivals enter on top, in arrival order */
  // (1308, his overlap: the BIKE / JET rings sat on the power-up rail's shield / dash / lightning) SMART: every live left element is an OBSTACLE (each rail
  // button, the camera, the goggles, the bars + gun label) and the slots stack bottom-up in the gaps between them; out of room -> the two vehicles fold
  // into ONE VEHICLE slot (tap = the last used, hold = switch); still out -> the column moves just right of the obstacles. PEZ = the 1303 layout.
  let order = PEZ.order.slice(), pos = null; PEZ.collapsed = false;
  if (PEZ.mode === 'SMART') { const obs = pezObstacles(); const tryAt = (xx, ord) => { const P = []; let y = floor; for (let k = 0; k < ord.length; k++) { let top = y - PEZ.h, guard = 0;
        for (;;) { const hit = obs.find(r => r.left < xx + 50 && r.right > xx - 2 && r.top < top + PEZ.h + 3 && r.bottom > top - 3); if (!hit || guard++ > 12) break; top = hit.top - PEZ.gap - PEZ.h; } P.push(top); y = top - PEZ.gap; }
      return { P, over: P.length && P[P.length - 1] < ceil }; };
    let R = tryAt(x, order); if (R.over && order.includes('vcbbtn') && order.includes('vcbjet')) { PEZ.collapsed = true; order = order.filter(id => id !== 'vcbjet'); R = tryAt(x, order); }
    if (R.over) { const band = obs.filter(r => r.left < x + 50 && r.right > x - 2 && r.bottom > ceil && r.top < floor); const x2 = band.length ? Math.max(...band.map(r => r.right)) + 10 : x; if (x2 !== x) { const R2 = tryAt(x2, order); if (!R2.over || R2.P[R2.P.length - 1] > R.P[R.P.length - 1]) { R = R2; x = x2; } } }
    pos = R.P; }
  const n = order.length, step = n > 1 ? Math.min(PEZ.h + PEZ.gap, Math.max(PEZ.h + 4, (floor - ceil - PEZ.h) / (n - 1))) : 0; /* PEZ (1303): an even stack; a tall one runs on upward */
  for (const id of PEZ.ids) { const e = document.getElementById(id); if (!e) continue; const i = order.indexOf(id); if (i < 0) { e.classList.add('pezo'); e.dataset.pz = ''; continue; }
    const top = Math.round(pos ? pos[i] : floor - PEZ.h - i * step), left = Math.round(x); if (e.dataset.pz !== '1') { e.classList.remove('pezi'); e.style.top = top + 'px'; e.style.left = left + 'px'; e.style.bottom = 'auto'; void e.offsetWidth; e.classList.add('pezi');
      try { e.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .7 }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); } catch (er) {} e.dataset.pz = '1'; }
    else { if (e.style.top !== top + 'px') e.style.top = top + 'px'; if (e.style.left !== left + 'px') e.style.left = left + 'px'; e.style.bottom = 'auto'; } e.classList.remove('pezo'); }
  // the camera, HIGH: under the bars + the gun label, top-left (portrait; landscape keeps its own place)
  if (vis(cam)) { if (PEZ.camHigh && !land && hs) { const r = hs.getBoundingClientRect(); cam.style.top = Math.round(r.bottom + 26) + 'px'; cam.style.bottom = 'auto'; cam.dataset.pzcam = '1'; } else if (cam.dataset.pzcam) { cam.style.top = ''; cam.style.bottom = ''; delete cam.dataset.pzcam; } } }
// ---- THE THROW FAILSAFE (1307, his 'the throw got stuck' after a vehicle dismount: the aim stick up, never released, her held in the wind-up). The grenade
// button's release lives on its own pointerup; if that is ever missed (the vehicle UI took the pointer, capture lost, a touch the browser swallowed), nothing
// ends the hold. Now: (1) a window-level pointerup / pointercancel for the button's pointer ends it exactly as the button would (it THROWS: he let go);
// (2) lost pointer capture or every finger gone, and the button still holding a moment later = CANCEL; (3) an odd state (KO'd, knocked down,
// the title) while holding = CANCEL; (4) the wind-up flag left on with no press behind it = cleared. None of the cube hooks can hold a release: they
// return false (the grenade path) on anything unexpected.
const THF = { n: 0, last: '' };
function thfCancel(why) { try { if (typeof gb === 'undefined' || !gb) return; const id = gb.id; THF.n++; THF.last = why; gbEnd({ pointerId: id, type: 'pointercancel', preventDefault() {}, stopPropagation() {} }); } catch (e) {}
  try { if (typeof gb !== 'undefined' && gb) { gb = null; } if (typeof QN !== 'undefined') QN.held = false; if (typeof gsShow === 'function') gsShow(false); } catch (e) {} }
setTimeout(() => { if (typeof gbEnd !== 'function' || typeof bombBtn === 'undefined') return;
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { try { if (gb && e.pointerId === gb.id) { const id = gb.id; setTimeout(() => { if (gb && gb.id === id) { THF.n++; THF.last = 'window ' + e.type; gbEnd(e); } }, 0); } } catch (er) {} }, true);
  bombBtn.addEventListener('lostpointercapture', e => { try { if (gb && e.pointerId === gb.id) { const id = gb.id; setTimeout(() => { if (gb && gb.id === id && !THF.down.has(id)) thfCancel('lost capture'); }, 120); } } catch (er) {} });
  THF.down = new Set(); addEventListener('pointerdown', e => THF.down.add(e.pointerId), true); for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => THF.down.delete(e.pointerId), true);
  addEventListener('touchend', e => { try { if (gb && e.touches.length === 0) setTimeout(() => { if (gb && (!e.touches || true)) { const t = navigator.maxTouchPoints; if (gb) thfCancel('no fingers'); } }, 150); } catch (er) {} }, true);
  addEventListener('blur', () => thfCancel('blur')); document.addEventListener('visibilitychange', () => { if (document.hidden) thfCancel('hidden'); }); }, 0);
function thfTick() { try { if (typeof gb === 'undefined') return; const P = player, odd = (typeof selecting !== 'undefined' && selecting) || P.down || P.kd;
  if (gb && odd) thfCancel('odd state'); if (!gb && typeof QN !== 'undefined' && QN.held) { THF.qn = (THF.qn || 0) + 1; if (THF.qn > 20) { QN.held = false; THF.n++; THF.last = 'stale wind-up'; if (typeof gsShow === 'function') gsShow(false); } } else THF.qn = 0; } catch (e) {} }
// ================================================================ THE FOOTBALL THROW (Colin, Dec 8: "slingshot only ... I never asked to literally slingshot: the CHARACTER goes
// into a cocked-back FOOTBALL THROW pose while aiming, the torso twisted back, then a real throw on release ... replace the full arc with a short line from her
// hand showing the initial direction + the up/down angle")
// * INPUT (THROW STYLE: FOOTBALL, default): on the ground every drag on the bomb button is the slingshot pull (06 gbDecide): pull back = throw ahead, the
//   pull's length = the distance (12d gbTarget). The old push-forward aim stick is muted. A TAP is unchanged (ground = quick toss, air = the drop).
// * POSE: no fork / band / pouch and no arm IK (12d slingTick skipped): she holds the grenade (or the loaded cube) in her throwing hand in the throw clip's
//   wind-up (08 cocked: QN.held), side-on to the throw (12d SLSHOT.live), the torso TWISTED BACK (spine yaw, eased with the pull).
// * RELEASE: the real throw motion (her throw clip from the wind-up, P.throwT = 0): the grenade / cube leaves her hand at the clip's release frame (05
//   updateThrow) on the sling's own loft (slLoft at the pull's strength), so it lands where the preview said.
// * GUIDE (THROW GUIDE: LINE, default): the arc + landing marker hidden; a short arrow from her hand along the launch velocity (heading + up/down angle),
//   ~1.5 m. ARC = the full trajectory as before.
// Perf PLAYER & MOVES: THROW STYLE (FOOTBALL / SLING PROP), THROW GUIDE (LINE / ARC), FOOTBALL TWIST.
const THS = { on: (() => { try { return localStorage.getItem('santa.thstyle') !== 'sling'; } catch (e) { return true; } })(), guide: (() => { try { const v = localStorage.getItem('santa.thguide2'); return ['START', 'LINE', 'ARC'].includes(v) ? v : 'START'; } catch (e) { return 'START'; } })(), get line() { return this.guide !== 'ARC'; },
  lift: (() => { try { const v = +localStorage.getItem('santa.thlift'); return v >= 1 && v <= 1.8 ? v : 1.25; } catch (e) { return 1.25; } })(), twist: .55, w: 0, relE: null, arrow: null, n: 0 };
function thsArrow() { if (THS.arrow) return THS.arrow; const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe6a0).multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: .9, depthWrite: false });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 6, 1, true).translate(0, .5, 0), m), head = new THREE.Mesh(new THREE.ConeGeometry(.06, .16, 8).translate(0, .08, 0), m);
  /* the dashes: three short gaps cut by darker rings so it reads as a guide, not a beam */
  g.add(shaft, head); g.userData = { shaft, head }; g.visible = false; g.renderOrder = 4; for (const o of [shaft, head]) o.frustumCulled = false; scene.add(g); return (THS.arrow = g); }
const _tsA = new THREE.Vector3(), _tsB = new THREE.Vector3(), _tsV = new THREE.Vector3(), _tsQ = new THREE.Quaternion(), _tsY = new THREE.Vector3(0, 1, 0);
/* START+RING (Colin, Dec 8: "show the BEGINNING and the END, not the middle"): the first ~1.6 m of the TRUE trajectory from her hand as a tapering ribbon
   (fading to nothing) with a small arrowhead at its tip, and a LANDING RING where the stepped path really hits (a roof, a block, the street); nothing between */
const LS = (k, d, ok) => { try { const v = localStorage.getItem(k); if (v != null && ok(v)) return v; } catch (e) {} return d; };
const THG = { n: 18, len: 1.7, rib: null, head: null, ring: null, nrm: new THREE.Vector3(0, 1, 0), off: +LS('santa.thgoff', '.5', v => isFinite(+v)), frac: +LS('santa.thgfrac', '.35', v => isFinite(+v)) };
function thgBuild() { if (THG.rib) return; const n = THG.n;
  /* (1331, his: 'it looks like primitive objects thrown together') THE OLD GUIDE'S OWN LOOK: the start piece is a strip with the old arc's shader (05 ribbonMat:
     the soft-edged strip of flowing beads, additive, its colour + clock shared), faded out along its length; the ring is a clone of the old landing reticle
     (05 reticle: the turning segments, ticks, pulse, core); the arrowhead a soft chevron drawn in the same light. No cones, no tubes, no balls. */
  const RU = typeof ribbonMat !== 'undefined' ? ribbonMat.uniforms : { uT: { value: 0 }, uC: { value: new THREE.Color(0x7dffd8) } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: RU.uT, uC: RU.uC, uLen: { value: THG.len } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT, uLen; uniform vec3 uC; varying vec2 vUv;
      void main(){ float edge = 1. - smoothstep(.35, 1., abs(vUv.y)); float s = vUv.x * uLen / ${(typeof NG !== 'undefined' ? NG.beadLen : .5).toFixed(2)} - uT * ${(typeof NG !== 'undefined' ? NG.beadSpeed : 2).toFixed(2)}; float f = fract(s);
        float bead = smoothstep(0., .18, f) * (1. - smoothstep(.45, .7, f)); float fade = smoothstep(0., .3, vUv.x) * pow(max(1. - vUv.x, 0.), 1.1); /* (his: start a bit IN FRONT of the ball, fade in, then thin) */
        gl_FragColor = vec4(uC * (1.2 + bead * .8), edge * (.35 + .65 * bead) * fade); }` });
  THG.rib = new THREE.Mesh(stripGeo(n + 1), mat); THG.rib.frustumCulled = false; THG.rib.renderOrder = 6; THG.rib.visible = false; scene.add(THG.rib);
  const chev = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: RU.uT, uC: RU.uC },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vUv;
      float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h); }
      void main(){ float d = min(seg(vUv, vec2(-.7, -.25), vec2(0., .45)), seg(vUv, vec2(.7, -.25), vec2(0., .45))); float core = 1. - smoothstep(.04, .12, d), halo = (1. - smoothstep(.1, .35, d)) * .35;
        float pulse = .8 + .2 * sin(uT * 6.); gl_FragColor = vec4(uC * (1.3 + core * .6), (core + halo) * .55 * pulse); }` });
  THG.head = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), chev); THG.head.renderOrder = 6; THG.head.visible = false; THG.head.frustumCulled = false; scene.add(THG.head);
  THG.ring = typeof reticle !== 'undefined' ? reticle.clone() : new THREE.Mesh(new THREE.RingGeometry(.42, .55, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd070 })); THG.ring.visible = false; scene.add(THG.ring); }
const _thgZ = new THREE.Vector3(0, 0, 1); const _tgP = new THREE.Vector3(), _tgQ = new THREE.Vector3(), _tgT = new THREE.Vector3(), _tgS = new THREE.Vector3(), _tgC = new THREE.Vector3();
function thgHide() { if (THG.rib) THG.rib.visible = THG.head.visible = THG.ring.visible = false; }
/* a, v, g: the start + launch velocity + gravity; draws the start ribbon + the arrowhead, steps the whole path for the impact -> the ring */
function thgDraw(a, v, g, shift = true, Tin = 0) { thgBuild(); const n = THG.n, P = THG.rib.geometry.attributes.position.array, cam = camera.position, sp = Math.max(.5, v.length());
  // the impact first: step the true path (blocks / boxes / roofs / the street); the ring sits flat on that top; T = the flight time
  /* (NADE EXACT) the true parabola at each step (no Euler sag), and the contact refined between the last free step and the first blocked one (6 halvings) */
  const at = (t, o) => o.set(a.x + v.x * t, a.y + v.y * t - .5 * g * t * t, a.z + v.z * t), FB = typeof floorBelow === 'function', SA = typeof solidAt === 'function';
  const blocked = (q, py) => (FB ? q.y <= floorBelow(q.x, q.z, py + .3) : q.y <= 0) || (SA && solidAt(q));
  let hit = null, T = 0; for (let i = 1; i <= 160; i++) { const t1 = i * .025, py = at(t1 - .025, _tgQ).y; at(t1, _tgP); T = t1;
    if (blocked(_tgP, py)) { let lo = t1 - .025, hi = t1; for (let j = 0; j < 6; j++) { const m = (lo + hi) / 2; if (blocked(at(m, _tgP), at(lo, _tgQ).y)) hi = m; else lo = m; } at(hi, _tgP); T = hi;
      const L = at(lo, _tgQ), wall = SA && solidAt(_tgP) && !(FB ? _tgP.y <= floorBelow(_tgP.x, _tgP.z, L.y + .3) : _tgP.y <= 0); THG.nrm.set(0, 1, 0);
      if (wall) { /* (his: 'against a WALL the end ring lies flat, floating in the air') ADAPTIVE MARKER: the face it met = the axis whose step from the last free point into the hit blocks */
        let best = 0; for (const ax of ['x', 'y', 'z']) { const dd = _tgP[ax] - L[ax]; if (Math.abs(dd) < 1e-5) continue; _tgS.copy(L); _tgS[ax] = _tgP[ax]; if (solidAt(_tgS) && Math.abs(dd) > best) { best = Math.abs(dd); THG.nrm.set(0, 0, 0); THG.nrm[ax] = -Math.sign(dd); } }
        if (!best) THG.nrm.set(v.x, v.y - g * T, v.z).normalize().negate(); hit = L.clone(); }
      else { const top = FB ? floorBelow(_tgP.x, _tgP.z, Math.max(L.y, _tgP.y) + .3) : 0; hit = _tgC.set(_tgP.x, top, _tgP.z).clone();
        if (FB) { const e = .35, yb = Math.max(L.y, _tgP.y) + .3, h0 = floorBelow(_tgP.x, _tgP.z, yb), fb = (dx, dz) => floorBelow(_tgP.x + dx, _tgP.z + dz, yb) - h0;
          const xa = fb(e, 0), xb = -fb(-e, 0), za = fb(0, e), zb = -fb(0, -e), even = (p, q) => Math.abs(p - q) < .06 && Math.abs(p) < e * 1.5;   /* the same rise both sides = a real slope */
          if (even(xa, xb) && even(za, zb) && (Math.abs(xa + xb) > .02 || Math.abs(za + zb) > .02)) THG.nrm.set(-(xa + xb) / (2 * e), 1, -(za + zb) / (2 * e)).normalize(); } }   /* a slope: tilted to the ground's gradient (a ledge / box edge: kept flat) */
      break; } }
  if (hit) { THG.ring.position.copy(hit).addScaledVector(THG.nrm, .06); THG.ring.quaternion.setFromUnitVectors(_thgZ, THG.nrm); if (typeof reticle !== 'undefined') THG.ring.scale.copy(reticle.scale); THG.ring.visible = true; } else THG.ring.visible = false;
  /* (his, on 1355: 'a little CURVE, starting a bit in front of the ball'): the strip begins THG.off m along the launch (not out of the ball's centre), fades in,
     and runs THG.frac of the true flight as the real bending arc (the grenade-arc games' skipped + faded first stretch), the chevron at its end */
  const Tg = Tin > 0 && !window.__ngiOff ? Tin : T; /* (NADE GUIDE = INPUT ONLY) the stub's length + its blend run on the throw's OWN solved flight time (the input), never the hit's T (it jumped as the path met a box / wall) */
  if (shift && typeof tarcSet === 'function') tarcSet(a, v, g, Tg); else if (typeof THARC !== 'undefined') THARC.on = false; /* (05 THROW ARC FROM) the shown start at her hips; the ring above = the true impact */
  const t0 = Math.min(THG.off / sp, Tg * .5), t1 = Math.max(t0 + .05, Math.max(t0 + THG.len * .6 / sp, Tg * THG.frac)), dt = (t1 - t0) / n; let len = 0;
  for (let i = 0; i <= n; i++) { const t = t0 + i * dt; _tgP.set(a.x + v.x * t, a.y + v.y * t - .5 * g * t * t, a.z + v.z * t); _tgT.set(v.x, v.y - g * t, v.z); if (shift && typeof tarcAdd === 'function') { tarcAdd(_tgP, t); tarcVel(_tgT, t); } len += i ? _tgT.length() * dt : 0; _tgT.normalize(); _tgC.subVectors(cam, _tgP).normalize(); _tgS.crossVectors(_tgT, _tgC).normalize();
    const w = .11 * (1 - .55 * i / n); for (let s2 = 0; s2 < 2; s2++) { const k = (i * 2 + s2) * 3, sg = s2 ? 1 : -1; P[k] = _tgP.x + _tgS.x * w * sg; P[k + 1] = _tgP.y + _tgS.y * w * sg; P[k + 2] = _tgP.z + _tgS.z * w * sg; }
    if (i === n) { THG.head.position.copy(_tgP); const x = _tgS.clone(), y = _tgT.clone(); THG.head.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y).normalize())); THG.head.scale.setScalar(.8); } }
  THG.rib.material.uniforms.uLen.value = Math.max(.3, len); const D = THG.dbg || (THG.dbg = {}); D.t0 = t0; D.t1 = t1; D.T = T; D.len = len;
  THG.rib.geometry.attributes.position.needsUpdate = true; THG.rib.visible = THG.head.visible = true; }
function thsDraw(held) { if (THS.guide !== 'START') thgHide(); const A = thsArrow(); if (!THS.line || !held || GF.kind !== 'flat') { A.visible = false; thgHide(); return; } /* (his, the CUBE: 'on the ground the trajectory indicator ... he's all tangled, you can't drop it below you') off the flat world this guide (flat gravity, the hand in the pose frame) stands down and hid the face-frame arc (05 drawGuide, 1881): that one shows */ let tgt = null; try { tgt = gb && gb.sling ? gbTarget(gb) : (typeof TPS !== 'undefined' && TPS.tgt && typeof qnTarget === 'function' ? qnTarget(new THREE.Vector3()) : null); } catch (e) {}
  if (!tgt) { A.visible = false; thgHide(); return; } try { const hb = typeof handBone === 'function' && handBone(); if (NGRIP.live && performance.now() - NGRIP.t < 200) _tsA.copy(NGRIP.c); else if (hb) hb.getWorldPosition(_tsA); else _tsA.copy(player.pos).y += 1.4; } catch (e) { _tsA.copy(player.pos).y += 1.4; }
  if (typeof nadeRelAt === 'function' && GF.kind === 'flat') nadeRelAt(tgt, _tsA); /* (05 RING FROM RELEASE) the ring from where the hand will really let go */
  throwVel(_tsA, tgt, _tsV); if (THS.guide === 'START') { A.visible = false; thgDraw(_tsA, _tsV, typeof NADE_G !== 'undefined' ? NADE_G : 24, true, throwVel.T); if (typeof ribbon !== 'undefined') { ribbon.visible = false; if (typeof ribShadow !== 'undefined') ribShadow.visible = false; } if (typeof mark !== 'undefined') mark.visible = false; return; }
  const L = 1.1 + .5 * Math.min(1, _tsV.length() / 20); _tsV.normalize(); A.position.copy(_tsA); A.quaternion.copy(_tsQ.setFromUnitVectors(_tsY, _tsV));
  A.userData.shaft.scale.set(1, L, 1); A.userData.head.position.set(0, L, 0); A.visible = true;
  if (typeof ribbon !== 'undefined') { ribbon.visible = false; if (typeof ribShadow !== 'undefined') ribShadow.visible = false; } if (typeof mark !== 'undefined') mark.visible = false; }
setTimeout(() => {
  // INPUT: on the ground every drag is the pull
  if (typeof gbDecide === 'function') gbDecide = (gd => function () { const r = gd.apply(this, arguments); try { if (THS.on && gb && gb.decided && !gb.air && GF.kind === 'flat' && !(typeof airArcOn === 'function' && airArcOn())) gb.sling = true; /* (his, the CUBE: 'press and hold ... on release she does NOT throw, the grenade just vanishes') off the flat world a hold stays the plain aimed throw (06: its preview + release work in her face's frame) -- the sling's release below bailed off the flat world */ } catch (e) {} return r; })(gbDecide);
  // POSE: the wind-up + the twist, no prop / IK; the guide line
  if (typeof slingTick === 'function') slingTick = (st => function (dt) { if (!THS.on) { if (THS.arrow) THS.arrow.visible = false; return st.apply(this, arguments); }
    const P = player, held = !!THS.force || (GF.kind === 'flat' && typeof gb !== 'undefined' && gb && gb.stick && !gb.air && !selecting && !!model && !P.kd); /* (cube) the QB hold pose is aimed in the flat world's frame: off it she holds the plain grenade pose (no tangle) */   /* THS.force: (debug, tools/throwshot) the hold pose without the button */ try { SSG.g.visible = false; } catch (e) {}
    if (THS.force && !(typeof gb !== 'undefined' && gb)) { SLSHOT.dir.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); SLSHOT.e = THS.force.pull != null ? THS.force.pull : .6; }
    const sl = !!(held && (THS.force || gb.sling)); SLSHOT.live = sl; SLSHOT.whip = null; THS.w += ((held ? 1 : 0) - THS.w) * Math.min(1, dt * (held ? 14 : 8));
    if (held && !THS.force && gb.sling) { const l = Math.hypot(gb.kx, gb.ky), ang = l > 4 ? Math.atan2(-gb.kx, gb.ky) : 0, a = camYaw - ang; SLSHOT.dir.set(Math.sin(a), 0, Math.cos(a)); SLSHOT.e = ssEase(ssPull(gb.kx, gb.ky)); }
    const k = THS.w * (.45 + .55 * (sl ? SLSHOT.e : .6)); THS.pose = { w: THS.w, k, held: !!held, sling: sl, pull: SLSHOT.e || 0, dir: SLSHOT.dir }; /* (1331) the QB stance layer's input */
    THS.dt = dt; if (typeof THS.poseHook === 'function') { try { THS.poseHook(THS.pose, dt); } catch (e) { if (!THS.hookErr) { THS.hookErr = 1; console.warn('throw pose hook', e); } } } else if (k > .01 && typeof B !== 'undefined' && !(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride)) { const sp = [B.Spine1 || B.Spine, B.Spine2].filter(Boolean); for (const b of sp) b.rotateY(-THS.twist * k / sp.length); }
    if (!THS.force) thsDraw(held); })(slingTick);
  // RELEASE: the real throw (the clip), launched at its release frame on the pull's loft
  if (typeof slingRelease === 'function') slingRelease = (sr => function (G) { if (!THS.on || !G || !G.sling) return sr.apply(this, arguments);
    const P = player; if (GF.kind !== 'flat' && nadeCd <= 0 && P.rollT <= 0 && model) { gbTarget(G); /* the SAME target the hold showed (its sling pull: 06 gbTarget lays it on her face) */ if (typeof quickNade === 'function') quickNade(); return true; } /* (cube) never a silent no-throw: the face-frame quick throw */
    if (nadeCd > 0 || P.rollT > 0 || GF.kind !== 'flat' || !model) return true; const t = gbTarget(G); if (!t) return true;
    P.yaw = Math.atan2(t.x - P.pos.x, t.z - P.pos.z); P.throwYaw = P.yaw; P.combatYaw = P.yaw; P.throwT = 0; P.nadePend = t.clone(); /* a COPY: t is the shared TPS.tgt, which the pad's aim rewrites every frame (the RB charge throw flew to the crosshair, ~4 m) */ QN.thr = true; nadeCd = .55; THS.relE = ssPull(G.kx, G.ky); THS.n++;
    try { sfxWhoosh(); haptic(18); } catch (e) {} BSLING.notch = 0; return true; })(slingRelease);
  // the loft at the release frame = the pull's (as the preview showed it)
  if (typeof slLoft === 'function') slLoft = (sl => function () { let k; if (THS.on && THS.relE != null && player.nadePend && !(typeof gb !== 'undefined' && gb)) { if (!SLSHOT.loft) return 1; k = Math.sqrt(SLSHOT.apex * (.75 + .25 * THS.relE)); } else k = sl.apply(this, arguments);
    /* THROW LOFT (his 'not too flat'): the football pull's flight time x THS.lift (its apex x lift^2), never above the old high lob */ if (THS.on && k < 1) k = Math.min(1, k * THS.lift); return k; })(slLoft);
}, 0);
// THE QB WIND-UP (his, on 1323: "her animation pose looks dorky as fuck" -- the torso ~90 deg to the RIGHT, side-on to the target; the THROWING arm back, elbow
// bent, the hand up holding the ball; the OTHER arm NOT raised high and straight ('a Nazi salute') but bent, the hand loosely up in front of her face like a
// QB's guide arm; then the release follows through). A posed layer AFTER the clips (slingTick, 10), over whatever her legs do (stand / run / air):
//  * CHEST: turned QBP.chest rad right of the throw line (SLSHOT.dir), spread over Spine / Spine1 / Spine2 about the world's up -- the hips stay the legs'.
//  * THROWING ARM (right, where the grenade rides: handBone = the fist's grip point): two-bone IK, the hand up + back by her ear (QBP.hand, in arm lengths
//    from her shoulder), the elbow out at shoulder height (pole: out + a little down), the hand's fingers turned up + back under the ball.
//  * GUIDE ARM (left): the hand in front of her face toward the target (QBP.guide), the elbow bent + low (pole: down + forward), the hand pointing at the target.
//  * Sizes in arm lengths (each hero's own), so it fits every hero (NEW-HERO rule); k eased with the hold (THS.w), out with the release (the throw clip).
const QBP = { chest: 1.45, max: 1.4, head: 1.2, spread: [.25, .35, .4], hand: { up: .42, back: .38, out: .2 }, elbow: { out: 1, down: .35, back: .25 }, guide: { fwd: .62, up: .3, inn: .18 }, gpole: { down: 1, fwd: .35, out: .3 } };
const _qbA = new THREE.Vector3(), _qbB = new THREE.Vector3(), _qbC = new THREE.Vector3(), _qbT = new THREE.Vector3(), _qbP = new THREE.Vector3(), _qbQ = new THREE.Quaternion(), _qbW = new THREE.Quaternion(), _qbUp = new THREE.Vector3(0, 1, 0);
function thsPose(P, k) { const W = wrBones(); if (!W || !model) return; const rc = RECS[charId]; let S2 = null, S1 = null, S0 = null, Hd = null;
  if (!rc.qbB) { rc.qbB = {}; rc.scene.traverse(o => { if (!o.isBone) return; for (const n of ['Spine2', 'Spine1', 'Spine', 'Head', 'RightHandMiddle1', 'LeftHandMiddle1']) if (!rc.qbB[n] && o.name.endsWith(n) && !o.name.endsWith('Hand' + n)) rc.qbB[n] = o; }); }
  ({ Spine2: S2, Spine1: S1, Spine: S0, Head: Hd } = rc.qbB);
  const d = SLSHOT.dir.lengthSq() > .5 ? SLSHOT.dir : _qbT.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), ty = Math.atan2(d.x, d.z);
  // 1 the chest: QBP.chest right of the throw line (yaw down = clockwise from above = negative)
  let dy = ty - QBP.chest - P.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; dy = Math.max(-QBP.max, Math.min(QBP.max, dy)) * k; /* (1352, his RELIC 'over-twisted: the right arm ends on his LEFT side, he looks off to the right') the whole hip -> chest twist is capped at QBP.max (~80 deg) shared over the spine (every hero has the same three Mixamo spine bones; the spread sums to 1) -- it was 1.9 rad (109 deg) */
  [S0, S1, S2].forEach((b, i) => { if (!b) return; _qbQ.setFromAxisAngle(_qbUp, dy * QBP.spread[i]); b.getWorldQuaternion(_qbW); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); b.updateMatrixWorld(true); });
  /* the HEAD stays toward the aim: counter-turned by what the chest took off it, so the look follows the throw line, not the chest */
  if (Hd) { const cy = P.yaw + dy, hd = Math.max(-QBP.head, Math.min(QBP.head, Math.atan2(Math.sin(ty - cy), Math.cos(ty - cy)))) * k; _qbQ.setFromAxisAngle(_qbUp, hd); Hd.getWorldQuaternion(_qbW); const pq = Hd.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); Hd.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); THS.twistDbg = { dy: +dy.toFixed(2), head: +hd.toFixed(2) }; }
  model.updateMatrixWorld(true);
  const fwd = d, back = _qbB.copy(d).negate(), up = _qbUp;
  // 2 the throwing arm (right)
  { W.RightArm.getWorldPosition(_qbA); W.RightForeArm.getWorldPosition(_qbC); const L = _qbA.distanceTo(_qbC) + _qbC.distanceTo(W.RightHand.getWorldPosition(_qbP));
    const out = _qbP.copy(_qbA).sub(S2 ? S2.getWorldPosition(new THREE.Vector3()) : P.pos.clone().setY(_qbA.y)).setY(0).normalize();
    _qbT.copy(_qbA).addScaledVector(up, QBP.hand.up * L).addScaledVector(back, QBP.hand.back * L).addScaledVector(out, QBP.hand.out * L);
    const pole = new THREE.Vector3().copy(out).multiplyScalar(QBP.elbow.out).addScaledVector(up, -QBP.elbow.down).addScaledVector(back, QBP.elbow.back).normalize();
    wrLimb(W.RightArm, W.RightForeArm, W.RightHand, _qbT, pole, k);
    if (rc.qbB.RightHandMiddle1) wrAim(W.RightHand, rc.qbB.RightHandMiddle1, new THREE.Vector3().copy(up).addScaledVector(back, .45).addScaledVector(out, .2).normalize(), k * .85); }
  // 3 the guide arm (left)
  { W.LeftArm.getWorldPosition(_qbA); W.LeftForeArm.getWorldPosition(_qbC); const L = _qbA.distanceTo(_qbC) + _qbC.distanceTo(W.LeftHand.getWorldPosition(_qbP));
    const hy = Hd ? Hd.getWorldPosition(new THREE.Vector3()).y : _qbA.y + .15 * L, inn = _qbP.copy(S2 ? S2.getWorldPosition(new THREE.Vector3()) : P.pos).setY(0).sub(_qbC.copy(_qbA).setY(0)).normalize();
    _qbT.copy(_qbA).addScaledVector(fwd, QBP.guide.fwd * L).addScaledVector(inn, QBP.guide.inn * L); _qbT.y = Math.min(hy, _qbA.y + QBP.guide.up * L);
    const pole = new THREE.Vector3(0, -QBP.gpole.down, 0).addScaledVector(fwd, QBP.gpole.fwd).addScaledVector(inn, -QBP.gpole.out).normalize();
    wrLimb(W.LeftArm, W.LeftForeArm, W.LeftHand, _qbT, pole, k);
    if (rc.qbB.LeftHandMiddle1) wrAim(W.LeftHand, rc.qbB.LeftHandMiddle1, new THREE.Vector3().copy(fwd).addScaledVector(up, .35).normalize(), k * .7); }
  model.updateMatrixWorld(true); }
/* (Colin on 1892: "I've always hated this ready-to-throw pose ... your elbow would be bent; you wouldn't have your arm straight, shoulder straight up, elbow locked
   ... you'd have your torso turned slightly to the right so you're cocked back") THE COCKED WIND-UP (THROW POSE: COCKED, default): a pitcher / QB load, posed
   after the clips over whatever the legs do (stand / run / air), every size from the hero's own arm lengths:
   * TORSO: turned TPC.chest (~30 deg, deepened by the pull's charge up to +TPC.charge) away from the throw line, the throwing shoulder back -- spread up the
     spine so the hips take the least (TPC.spread); a slight lean BACK (TPC.lean) about the chest's side axis; the head counter-turned onto the throw line.
   * THROWING ARM (right, the grenade's): the upper arm OUT to the side + a little back, level to just above the shoulder; the elbow bent ~90 deg; the forearm
     UP (tipped back) -- the hand behind + above the head's side. Arm + ForeArm + Hand only (two-bone IK from the shoulder joint; the clavicle untouched).
   * OFF ARM (left): forward + across at shoulder height, pointing down the throw line, the elbow soft (bent down + out); the hand's fingers toward the target.
   RELEASE = the throw clip's own follow-through, uncoiling from this as THS.w eases out. OLD = the clip's wind-up + the small twist (1329's CLASSIC). */
const TPC = { chest: .52, charge: .14, spread: [.18, .34, .48], lean: .13, head: 1.1, el: { out: 1, back: .38, up: .18 }, fa: { up: 1, back: .32, out: .05 }, off: { fwd: .78, inn: .22, up: .04 }, opole: { down: .8, out: .6 } };
/* the chest's side axis (left -> right shoulder, flat) from the CLAVICLE roots (LeftShoulder / RightShoulder sit rigid on Spine2: the clip's clavicle swing
   in the throw doesn't skew it, as the upper-arm joints did), else the upper-arm joints */
function thsChestSide(W) { const rc = RECS[charId]; if (rc.qbS === undefined) { rc.qbS = null; const S = {}; rc.scene.traverse(o => { if (o.isBone && /(Left|Right)Shoulder$/.test(o.name)) S[/Left/.test(o.name) ? 'L' : 'R'] = o; }); if (S.L && S.R) rc.qbS = S; }
  const R = rc.qbS ? rc.qbS.R : W.RightArm, L = rc.qbS ? rc.qbS.L : W.LeftArm; return R.getWorldPosition(new THREE.Vector3()).sub(L.getWorldPosition(new THREE.Vector3())).setY(0); }
function thsCocked(P, k, pull) { const W = wrBones(); if (!W || !model) return; const rc = RECS[charId];
  if (!rc.qbB) { rc.qbB = {}; rc.scene.traverse(o => { if (!o.isBone) return; for (const n of ['Spine2', 'Spine1', 'Spine', 'Head', 'RightHandMiddle1', 'LeftHandMiddle1']) if (!rc.qbB[n] && o.name.endsWith(n) && !o.name.endsWith('Hand' + n)) rc.qbB[n] = o; }); }
  const { Spine2: S2, Spine1: S1, Spine: S0, Head: Hd } = rc.qbB;
  const d = SLSHOT.dir.lengthSq() > .5 ? SLSHOT.dir : _qbT.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), ty = Math.atan2(d.x, d.z), fwd = _qbP.copy(d).setY(0).normalize().clone(), up = _qbUp;
  // 1 the torso: the throwing (right) shoulder back = the chest yawed clockwise from above (negative), off the throw line; then the lean back
  /* the chest's CURRENT facing from the shoulders (whatever the clips left: the throw clip's own wind-up twists it), then turned to TPC.chest past the throw line */
  const rs = thsChestSide(W), cf = new THREE.Vector3().crossVectors(up, rs), cy0 = cf.lengthSq() > 1e-6 ? Math.atan2(cf.x, cf.z) : P.yaw;
  let dy = ty - (TPC.chest + TPC.charge * (pull || 0)) - cy0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; dy = Math.max(-1.4, Math.min(1.4, dy)) * k;
  const side = new THREE.Vector3().crossVectors(up, fwd).normalize();   /* + lean about this = the top toward fwd; we want back: -lean */
  [S0, S1, S2].forEach((b, i) => { if (!b) return; _qbQ.setFromAxisAngle(_qbUp, dy * TPC.spread[i]); const lq = new THREE.Quaternion().setFromAxisAngle(side, -TPC.lean * k * TPC.spread[i]); _qbQ.premultiply(lq);
    b.getWorldQuaternion(_qbW); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); b.updateMatrixWorld(true); });
  if (Hd) { const cy = cy0 + dy, hd = Math.max(-TPC.head, Math.min(TPC.head, Math.atan2(Math.sin(ty - cy), Math.cos(ty - cy)))) * k; _qbQ.setFromAxisAngle(_qbUp, hd); Hd.getWorldQuaternion(_qbW); const pq = Hd.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); Hd.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); }
  model.updateMatrixWorld(true); const back = fwd.clone().negate(), cen = S2 ? S2.getWorldPosition(new THREE.Vector3()) : P.pos.clone();
  // 2 the throwing arm: elbow out (+ back, + a touch up) at the upper arm's length, the hand straight up (+ back) from it at the forearm's
  { const A = W.RightArm.getWorldPosition(new THREE.Vector3()), E0 = W.RightForeArm.getWorldPosition(new THREE.Vector3()), H0 = W.RightHand.getWorldPosition(new THREE.Vector3()), la = A.distanceTo(E0), lb = E0.distanceTo(H0);
    const out = A.clone().sub(cen).setY(0).normalize(), e = out.clone().multiplyScalar(TPC.el.out).addScaledVector(back, TPC.el.back).addScaledVector(up, TPC.el.up).normalize();
    const E = A.clone().addScaledVector(e, la), f = up.clone().multiplyScalar(TPC.fa.up).addScaledVector(back, TPC.fa.back).addScaledVector(out, TPC.fa.out).normalize(), T = E.clone().addScaledVector(f, lb);
    wrLimb(W.RightArm, W.RightForeArm, W.RightHand, T, e, k);
    if (rc.qbB.RightHandMiddle1) wrAim(W.RightHand, rc.qbB.RightHandMiddle1, up.clone().addScaledVector(back, .5).normalize(), k * .8); THS.cockDbg = { la: +la.toFixed(2), lb: +lb.toFixed(2), dy: +dy.toFixed(2) }; }
  // 3 the off arm: forward + across at shoulder height, pointing down the throw line, the elbow soft
  { const A = W.LeftArm.getWorldPosition(new THREE.Vector3()), E0 = W.LeftForeArm.getWorldPosition(new THREE.Vector3()), L = A.distanceTo(E0) + E0.distanceTo(W.LeftHand.getWorldPosition(new THREE.Vector3()));
    const inn = cen.clone().sub(A).setY(0).normalize(), T = A.clone().addScaledVector(fwd, TPC.off.fwd * L).addScaledVector(inn, TPC.off.inn * L).addScaledVector(up, TPC.off.up * L);
    const pole = new THREE.Vector3(0, -TPC.opole.down, 0).addScaledVector(inn, -TPC.opole.out).normalize(); wrLimb(W.LeftArm, W.LeftForeArm, W.LeftHand, T, pole, k);
    if (rc.qbB.LeftHandMiddle1) wrAim(W.LeftHand, rc.qbB.LeftHandMiddle1, fwd.clone().addScaledVector(up, .1).normalize(), k * .7); }
  model.updateMatrixWorld(true); }
/* (Colin: "a real follow-through is more or less full body ... you'd step through with your right foot / leg, and you'd throw and your arm would cross your
   body, like a baseball throw") THE COCKED FOLLOW-THROUGH: from the throw's start (P.throwT back to 0: the release lands at THROW.relT, ~40% into the
   uncoil TPF.U) a full pitch over whatever the clips do:
   * TORSO uncoils from the cocked twist THROUGH square to TPF.past the other way, the spine flexing forward (TPF.flex); the head stays on the target.
   * THROWING ARM whips over the top (high in front at the release) and finishes ACROSS the body, down by the opposite hip; the OFF ARM pulls in to the body.
   * LEGS (standing still only): a step-through with the throwing-side foot (a small forward step, lifted on an arc), then back; moving / airborne = upper only.
   * Holds TPF.hold at the finish, then blends back to the gun / idle over TPF.rec. */
const TPF = { U: .3, hold: .15, rec: .28, past: .42, flex: .32, step: .38, lift: .12, t: -1, last: 9, moving: false };
function thsFollow(P, dt) { const F = TPF; if (P.throwT < F.last - .02 && P.throwT < .08) { F.t = P.throwT; F.U = typeof THROW !== 'undefined' ? THROW.relT / .4 : .3; F.moving = !P.grounded || Math.hypot(P.vel.x, P.vel.z) > 1.2; F.dir = (SLSHOT.dir.lengthSq() > .5 ? SLSHOT.dir.clone() : new THREE.Vector3(Math.sin(P.throwYaw != null ? P.throwYaw : P.yaw), 0, Math.cos(P.throwYaw != null ? P.throwYaw : P.yaw))).setY(0).normalize(); F.foot = null; }
  F.last = P.throwT; if (F.t < 0) return; F.t += dt; const T = F.U + F.hold + F.rec; if (F.t > T) { F.t = -1; return; }
  const W = wrBones(); if (!W || !model) return; const rc = RECS[charId]; if (!rc.qbB) return; const { Spine2: S2, Spine1: S1, Spine: S0, Head: Hd } = rc.qbB;
  const sm = x => x * x * (3 - 2 * x), p = Math.min(1, F.t / F.U), e = sm(p), k = F.t < F.U + F.hold ? 1 : 1 - sm((F.t - F.U - F.hold) / F.rec), up = _qbUp, fwd = F.dir, back = fwd.clone().negate(), ty = Math.atan2(fwd.x, fwd.z);
  // torso: the chest from the cocked angle through square to TPF.past the other way; the spine flexes forward
  const rs = thsChestSide(W), cf = new THREE.Vector3().crossVectors(up, rs), cy0 = cf.lengthSq() > 1e-6 ? Math.atan2(cf.x, cf.z) : P.yaw;
  let dy = ty + (-TPC.chest * (1 - e) + F.past * e) - cy0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; dy = Math.max(-1.4, Math.min(1.4, dy)) * k;
  const side = new THREE.Vector3().crossVectors(up, fwd).normalize(), lean = (-TPC.lean * (1 - e) + F.flex * e) * k;
  [S0, S1, S2].forEach((b, i) => { if (!b) return; _qbQ.setFromAxisAngle(_qbUp, dy * TPC.spread[i]).premultiply(new THREE.Quaternion().setFromAxisAngle(side, lean * TPC.spread[i])); b.getWorldQuaternion(_qbW); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); b.updateMatrixWorld(true); });
  if (Hd) { const cy = cy0 + dy, hd = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(ty - cy), Math.cos(ty - cy)))) * k; _qbQ.setFromAxisAngle(_qbUp, hd).premultiply(new THREE.Quaternion().setFromAxisAngle(side, -lean * .6)); Hd.getWorldQuaternion(_qbW); const pq = Hd.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); Hd.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); }
  model.updateMatrixWorld(true); const cen = S2 ? S2.getWorldPosition(new THREE.Vector3()) : P.pos.clone().setY(P.pos.y + 1.2);
  // the throwing arm: cocked (behind + above) -> over the top (high in front, the release) -> across the body by the opposite hip
  { const A = W.RightArm.getWorldPosition(new THREE.Vector3()), E0 = W.RightForeArm.getWorldPosition(new THREE.Vector3()), la = A.distanceTo(E0), lb = E0.distanceTo(W.RightHand.getWorldPosition(new THREE.Vector3())), L = la + lb;
    const out = A.clone().sub(cen).setY(0).normalize(), inn = out.clone().negate();
    const eo = out.clone().multiplyScalar(TPC.el.out).addScaledVector(back, TPC.el.back).addScaledVector(up, TPC.el.up).normalize(), H0 = A.clone().addScaledVector(eo, la).addScaledVector(up.clone().multiplyScalar(TPC.fa.up).addScaledVector(back, TPC.fa.back).normalize(), lb);
    const H1 = A.clone().addScaledVector(fwd, .62 * L).addScaledVector(up, .52 * L).addScaledVector(inn, .1 * L), H2 = A.clone().addScaledVector(fwd, .42 * L).addScaledVector(inn, .78 * L).addScaledVector(up, -.88 * L);
    const a = Math.min(1, p / .4), b = Math.max(0, (p - .4) / .6), T = p < .4 ? H0.clone().lerp(H1, sm(a)) : H1.clone().lerp(H2, sm(b));
    const pole = out.clone().addScaledVector(up, p < .4 ? .3 : -.2).addScaledVector(fwd, p < .4 ? -.2 : .5).normalize(); wrLimb(W.RightArm, W.RightForeArm, W.RightHand, T, pole, k); }
  // the off arm: pulls in to the body
  { const A = W.LeftArm.getWorldPosition(new THREE.Vector3()), E0 = W.LeftForeArm.getWorldPosition(new THREE.Vector3()), L = A.distanceTo(E0) + E0.distanceTo(W.LeftHand.getWorldPosition(new THREE.Vector3())), inn = cen.clone().sub(A).setY(0).normalize();
    const Ta = A.clone().addScaledVector(fwd, TPC.off.fwd * L).addScaledVector(inn, TPC.off.inn * L), Tb = A.clone().addScaledVector(fwd, .12 * L).addScaledVector(inn, .3 * L).addScaledVector(up, -.55 * L).addScaledVector(back, .12 * L);
    wrLimb(W.LeftArm, W.LeftForeArm, W.LeftHand, Ta.lerp(Tb, e), new THREE.Vector3(0, -.6, 0).addScaledVector(back, .7).addScaledVector(inn, -.3).normalize(), k); }
  // the step-through (standing still): the throwing-side foot forward on a little arc, then back with the blend
  if (!F.moving && P.grounded) { const Ft = W.RightFoot.getWorldPosition(new THREE.Vector3()), Lg = W.RightUpLeg.getWorldPosition(new THREE.Vector3()).distanceTo(W.RightLeg.getWorldPosition(new THREE.Vector3())) * 2;
    const st = sm(Math.max(0, Math.min(1, (p - .25) / .6))), T = Ft.addScaledVector(fwd, F.step * Lg * st).addScaledVector(up, F.lift * Lg * Math.sin(Math.PI * st)), kn = fwd.clone().addScaledVector(up, .2).normalize();
    wrLimb(W.RightUpLeg, W.RightLeg, W.RightFoot, T, kn, k); }
  model.updateMatrixWorld(true); { const c2 = new THREE.Vector3().crossVectors(up, thsChestSide(W)); F.dbg = { t: +F.t.toFixed(2), p: +p.toFixed(2), k: +k.toFixed(2), chest: +Math.atan2(Math.sin(Math.atan2(c2.x, c2.z) - ty), Math.cos(Math.atan2(c2.x, c2.z) - ty)).toFixed(2), cy0: +(cy0 - ty).toFixed(2) }; } }
// plugged into the throw worker's stance hook (1331: THS.poseHook(THS.pose, dt), after the clips): the COCKED wind-up (default), the QB wind-up above, or OLD
THS.pose2 = LS('santa.thpose2', 'COCKED', v => v === 'COCKED' || v === 'CLASSIC' || v === 'QB');
THS.poseHook = (pose) => { if (THS.pose2 === 'COCKED') { if (THS.w > .01 && !(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride)) { const k = THS.w * THS.w * (3 - 2 * THS.w); try { thsCocked(player, k, pose.sling ? pose.pull : .5); } catch (e) { if (!THS.perr) { THS.perr = 1; console.warn('thsCocked', e); } } }
    if (!(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride)) try { thsFollow(player, THS.dt || 1 / 60); } catch (e) { if (!THS.ferr) { THS.ferr = 1; console.warn('thsFollow', e); } } return; }
  if (THS.pose2 !== 'QB') { /* CLASSIC (his, on 1329 vs 1337: the pre-QB wind-up was 'pretty much perfect'): the clip's own wind-up + the small FOOTBALL TWIST, as 1329 */ const k = pose.k; if (k > .01 && typeof B !== 'undefined' && !(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride)) { const sp = [B.Spine1 || B.Spine, B.Spine2].filter(Boolean); for (const b of sp) b.rotateY(-THS.twist * k / sp.length); } return; }
  if (THS.w > .01 && !(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride)) { const k = THS.w * THS.w * (3 - 2 * THS.w); try { thsPose(player, k); } catch (e) { if (!THS.perr) { THS.perr = 1; console.warn('thsPose', e); } } } };
/* (Dec 8, his jetpack hold: push UP = the drop look, then pull DOWN into the slingshot: "the camera never comes back up") THE AIR-THROW CAMERA HAND-BACK:
   the look-down is the grenade's while its drop-aim is live (P.dropBend); the moment the gesture leaves it (the pull-in eased out), and on any release /
   cancel, the down-shot camera's linger (CAMLK.downT) + its keep-the-floor extra are cleared, so the view eases straight back to the forward / slingshot
   view. And the gun's air-aim loop (09 ACF: a closed loop that HOLDS the current pitch) is kept off the grenade hold: ACF.on is parked while a grenade hold
   is live in the air, restored the moment it ends. Perf: AIR THROW CAM HAND-BACK ON / OFF. */
THS.camBack = (() => { try { return localStorage.getItem('santa.thcam') !== '0'; } catch (e) { return true; } })();
function thsCam() { if (!THS.camBack) return; const P = player, hold = typeof gb !== 'undefined' && !!gb && !!gb.stick && !P.grounded, dropLook = (P.dropBend || 0) < -.05 || (typeof AIRG !== 'undefined' && AIRG.cu > .05) || (typeof AIRNADE !== 'undefined' && AIRNADE.on);
  if (typeof ACF !== 'undefined') { if (hold && ACF.on && THS.acfPark == null) { THS.acfPark = ACF.on; ACF.on = false; } else if (!hold && THS.acfPark != null) { ACF.on = THS.acfPark; THS.acfPark = null; } }
  if (dropLook && (hold || (typeof QN !== 'undefined' && QN.held))) { THS.dsOwn = true; return; }
  if (THS.dsOwn) { /* the drop look just ended (the gesture changed, or the hold was released / cancelled): hand the camera back now */ THS.dsOwn = false; THS.handBack = (THS.handBack || 0) + 1;
    try { if (typeof CAMLK !== 'undefined' && !input.downShot && !(typeof RF !== 'undefined' && RF.dsHold)) CAMLK.downT = 0; if (typeof DSCAM !== 'undefined') DSCAM.extra = 0; } catch (e) {} } }
THS.pointer = (() => { try { return localStorage.getItem('santa.thpointer') === '1'; } catch (e) { return false; } })();
/* the bomb stick's yellow DASHED line (06 slingDraw .slA: the slingshot's 'the throw goes the other way' pointer, from the knob through the button and on): OFF by default */
setTimeout(() => { if (typeof slingDraw === 'function') slingDraw = (sd => function () { const r = sd.apply(this, arguments); try { if (!THS.pointer && typeof gStick !== 'undefined') { const a = gStick.querySelector('.slA'); if (a) a.style.display = 'none'; } } catch (e) {} return r; })(slingDraw); }, 0);
setTimeout(() => { if (window.JAX) { window.JAX.ths = THS; THS.tpf = TPF; window.JAX.thsDir = () => SLSHOT.dir; } }, 0);
function thsTick() { try { thsCam(); } catch (e) {} if (THS.relE != null && !player.nadePend && !(typeof gb !== 'undefined' && gb)) THS.relE = null; }
// ---- THROW AIM in the AIR + HELD DROPS from the JET (Colin, Dec 8: "in the air, press and hold: with the slingshot, pulling the thumb UP aims straight DOWN ...
// on vehicles, press and HOLD the bomb button to aim drops, exactly as when jetpacking, not only the tap")
// * THROW AIM: SLINGSHOT (default) = in the air the held stick's vertical is inverted (pull UP = in close / straight down, pull DOWN = out far); DIRECT =
//   as before (drag DOWN aims down). On the ground the football pull is already a slingshot.
// * THE JET's BOMB BAY (05q, while she rides it): a TAP drops a bomb as before; a HOLD (> VDROP.hold s) opens the drop aim: a pink ring on the ground at
//   where the bomb will land, moved by the drag (SLINGSHOT: pull back = further ahead, up = in under the jet; DIRECT: the drag's own way), out to VDROP.far m
//   round the natural landing point; RELEASE = the bomb drops with the velocity that lands it on the ring. Perf: JET DROP AIM ON / OFF.
THS.aim = (() => { try { return localStorage.getItem('santa.thaim') === 'DIRECT' ? 'DIRECT' : 'SLINGSHOT'; } catch (e) { return 'SLINGSHOT'; } })();
setTimeout(() => { if (typeof gbAimInput === 'function') gbAimInput = (ga => function () { const r = ga.apply(this, arguments); try { if (THS.on && THS.aim === 'SLINGSHOT' && gb && gb.stick && !gb.sling && typeof airArcOn === 'function' && airArcOn() && typeof SLSHOT !== 'undefined') {
    /* (1331, his 'in the air it doesn't rotate like on the ground') the air hold turns like the ground pull: past the side edge, toward the throw (pulled left = the view swings right), faster further out */
    const sx = clamp(gb.kx / GBTN.R, -1, 1), a = Math.abs(sx), E = SLSHOT.edge * .6; input.turn = a > E ? -Math.sign(sx) * Math.min(1, Math.pow((a - E) / (1 - E), CTRL.curve) * SLSHOT.edgeK) : 0; } } catch (e) {} return r; })(gbAimInput); }, 0);
setTimeout(() => { if (typeof gbTarget === 'function') gbTarget = (gt => function (G, dt) { try { if (THS.aim === 'SLINGSHOT' && G && !G.sling && typeof airArcOn === 'function' && airArcOn()) return gt.call(this, Object.assign({}, G, { ky: -G.ky }), dt); } catch (e) {} return gt.apply(this, arguments); })(gbTarget); }, 0);
// ================================================================ HUD CLEARANCE (Colin, Dec 8, his 1344 shot: the floating "RIFLE / RARE" box label sat on the reload button, the
// "-" and the weapon pill; the reload "R" sat too high, out of thumb reach)
// * hudRects(): the HUD's button rects (right column, left column, the bars, the map), CACHED: re-measured at most every 250 ms.
// * hudClear(x, y, w, h): a label anchored at its bottom-centre (x, y) slid clear of every HUD rect, toward the screen centre, kept near its anchor.
//   05k's weapon-box label calls it after its projection (one guarded line there).
// * THE RELOAD BUTTON (09h #arBtn): a little MAGAZINE icon (inline SVG, house style, no filter) instead of "R"; placed IN the right column, under the weapon pill
//   (portrait: under the pill, centred on it; landscape: under the weapon row's right end), stepped down past anything in the way (the grenade button + its
//   ring, the "-", the pill) and never off the bottom. Perf MISC: RELOAD BUTTON: LOW (new) / OLD.
const HCLR = { t: 0, rects: [], low: (() => { try { return localStorage.getItem('santa.arlow') !== '0'; } catch (e) { return true; } })(), near: (() => { try { return localStorage.getItem('santa.arnear') !== '0'; } catch (e) { return true; } })(), n: 0 };
function hudRects() { const now = performance.now(); if (now - HCLR.t < 250) return HCLR.rects; HCLR.t = now; const out = [], add = (e, pad = 4) => { if (!e) return; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2) out.push({ l: r.left - pad, t: r.top - pad, r: r.right + pad, b: r.bottom + pad, id: e.id }); };
  for (const id of ['wswap', 'wpair', 'bombbtn', 'arBtn', 'thrring', 'hudstack', 'minimap', 'mapframe', 'thudmap', 'cam', 'gog', 'bbxbtn', 'vcbbtn', 'vcbjet', 'perfbtn', 'menu', 'bbxpanel']) add(document.getElementById(id));
  for (const e of document.querySelectorAll('#wswap ~ .hpill, .hpill, #railfold')) add(e); const rail = typeof invRail === 'function' ? invRail() : null; if (rail) for (const c of rail.children) add(c);
  HCLR.rects = out; return out; }
function hudClear(x, y, w, h) { const R = hudRects(), cx = innerWidth / 2; let X = x, Y = y; for (let k = 0; k < 8; k++) { const l = X - w / 2, t = Y - h, r = X + w / 2, b = Y; const hit = R.find(q => q.l < r && q.r > l && q.t < b && q.b > t); if (!hit) break;
    HCLR.n++; if (X > cx) X = Math.min(X, hit.l - 4 - w / 2); else X = Math.max(X, hit.r + 4 + w / 2); /* slide toward the middle, just clear of it */ }
  X = Math.max(w / 2 + 4, Math.min(innerWidth - w / 2 - 4, X)); return [X, Y]; }
const MAG_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" style="display:block"><path d="M8.2 3.5h6.6l.9 3.2-1.2 13.2a1.6 1.6 0 0 1-1.6 1.4h-3.4a1.6 1.6 0 0 1-1.6-1.5L7.3 6.7z" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 9.2h5.6M9.2 12.4h5.1M9.4 15.6h4.6" stroke="#9ff3ff" stroke-width="1.4" stroke-linecap="round"/><path d="M10.2 3.5l.4-1.6h2.6l.4 1.6" fill="#ffd36b" stroke="#ffd36b" stroke-width="1" stroke-linejoin="round"/></svg>';
function hudArPlace() { if (typeof arEls !== 'function') return false; const E = arEls(), ws = document.getElementById('wswap'); const r = ws && ws.getBoundingClientRect(); if (!r || !r.width) return false;
  if (RLB.on) return rlbPlace(E, r);
  if (E.btn.dataset.mag !== '1') { E.btn.dataset.mag = '1'; E.btn.innerHTML = MAG_SVG; E.btn.setAttribute('aria-label', 'reload'); } E.btn.style.width = E.btn.style.height = '38px'; E.btn.style.borderRadius = '19px';
  if (WPAIR.on && wpairArPlace(E)) return true; E.btn.classList.remove('wpn'); WPAIR.arNest = false;
  const S = 38, land = innerWidth > innerHeight, cx = land ? r.right - S / 2 : r.left + r.width / 2; let top = Math.round(r.bottom + 8);
  const obs = []; for (const id of ['bombbtn', 'thrring', 'minimap', 'mapframe']) { const e = document.getElementById(id); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none') continue; const q = e.getBoundingClientRect(); if (q.width) obs.push(q); }
  const bombR = typeof GBTN !== 'undefined' ? GBTN.R : 0, bb = document.getElementById('bombbtn'); /* the grenade ring folds out GBTN.R round the button while held: keep out of that too */
  if (bb) { const q = bb.getBoundingClientRect(); if (q.width) { const c = [q.left + q.width / 2, q.top + q.height / 2]; obs.push({ left: c[0] - bombR * .7, right: c[0] + bombR * .7, top: c[1] - bombR * .7, bottom: c[1] + bombR * .7 }); } }
  const maxTop = innerHeight - S - 8 - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0); let x = Math.round(cx - S / 2);
  if (HCLR.near && bb) { /* NEAR: tucked in beside the bomb button, under the gun pill, inside the right column's band (not below it) */ const q = bb.getBoundingClientRect(), sar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sar')) || 0;
    if (q.width) { const hard = obs.slice(0, obs.length - 1).concat([r]), cands = [[q.right + 6, q.top + q.height / 2 - S / 2], [q.right + 6, q.bottom - S], [q.left - S - 6, q.bottom - S], [q.right - S / 2, q.bottom + 6]];
      for (const [cx2, cy2] of cands) { const X = Math.round(cx2), Y = Math.round(cy2); if (X < 4 || X + S > innerWidth - 4 - sar || Y < 4 || Y > maxTop) continue; if (hard.some(o => o.left < X + S + 3 && o.right > X - 3 && o.top < Y + S + 3 && o.bottom > Y - 3)) continue; E.btn.style.left = X + 'px'; E.btn.style.top = Y + 'px'; HCLR.slot = [X, Y]; return true; } } }
  for (let k = 0; k < 40; k++) { const hit = obs.find(q => q.left < x + S + 3 && q.right > x - 3 && q.top < top + S + 3 && q.bottom > top - 3); if (!hit) break; top = Math.round(hit.bottom + 6); if (top > maxTop) { top = Math.round(r.bottom + 8); x = Math.round(Math.min(innerWidth - S - 6, Math.max(...obs.map(o => o.right)) + 6)); /* no room under: beside, toward the edge */ break; } }
  E.btn.style.left = x + 'px'; E.btn.style.top = Math.min(top, maxTop) + 'px'; return true; }
setTimeout(() => { if (typeof arBtn === 'function') arBtn = (ab => function () { const r = ab.apply(this, arguments); try { if (HCLR.force && AR.el && AR.el.btn.style.display === 'none') { AR.el.btn.style.display = 'flex'; arPlace(); } } catch (e) {} return r; })(arBtn); }, 0); /* debug (JAX.bbx.arShow): keep it shown for a frame grab */
setTimeout(() => { if (typeof arPlace === 'function') arPlace = (ap => function () { if ((HCLR.low || RLB.on) && hudArPlace()) return; return ap.apply(this, arguments); })(arPlace); }, 0);
setInterval(() => { try { if ((HCLR.low || RLB.on) && typeof AR !== 'undefined' && AR.el && AR.el.btn.style.display !== 'none') hudArPlace(); } catch (e) {} }, 300);
// ---- HUD BUTTONS: PAIRED (his "cookie-bite" design): the weapon is one big circle; the SUB-WEAPON is a smaller circle tucked on its
// diagonal with a BITE cut from its outline (an SVG mask = the big circle's silhouette + a gap, subtracted), and the RELOAD magazine nests
// on the other diagonal the same way. Tap the small one = it slides + grows into the main seat while the main shrinks into the small seat,
// and the swap plays (06 swapTo). Tap the main = the small seat steps to the next carried gun (so 3+ guns stay reachable). The old pill
// (#wswap) stays in the layout under the big circle (one slot shown), so everything anchored to it still finds it. SVG only, no CSS filter.
const WPAIR = { on: (() => { try { return localStorage.getItem('santa.wpair') !== 'old'; } catch (e) { return true; } })(), R: 27, r: 18, rr: 15, gap: 4, sub: null, cur: null, key: '', anim: null, ms: 200, svg: null, was: false };
function wpairCarried() { return WEAPONS.filter(w => w !== 'grenade' && (typeof loadHas !== 'function' || loadHas(w))); }
function wpairIcon(w, x, y, wd) { const src = document.querySelector('#wswap [data-w="' + w + '"] svg'); if (!src) return null; const c = src.cloneNode(true), h = wd / 2;
  c.setAttribute('x', (x - wd / 2).toFixed(1)); c.setAttribute('y', (y - h / 2).toFixed(1)); c.setAttribute('width', wd); c.setAttribute('height', h); c.removeAttribute('style');
  const st = src.getAttribute('style') || '', col = (st.match(/fill:\s*([^;]+)/) || [])[1] || '#fff'; c.setAttribute('fill', col); c.setAttribute('stroke', col); c.style.pointerEvents = 'none'; return c; }
function wpairLayout() { const land = innerWidth > innerHeight, R = WPAIR.R, r = WPAIR.r, rr = WPAIR.rr, u = Math.SQRT1_2;
  const sub = [-u * (R + r * .5), u * (R + r * .5)]; /* lower-left: toward the thumb */
  const rl = land ? [8, R + rr * .8] : [-30, -20]; /* portrait: upper-left, clear of the rail's fold tab; landscape: under the circle (the map is above) */
  return { sub, rl, land }; }
function wpairBuild() { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.id = 'wpair'; s.setAttribute('viewBox', '-80 -80 160 160');
  s.style.cssText = 'position:fixed;width:160px;height:160px;z-index:7;pointer-events:none;overflow:visible;display:none;opacity:var(--hudop,.85);touch-action:none';
  s.innerHTML = '<defs><mask id="wpbite" maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="160"><rect x="-80" y="-80" width="160" height="160" fill="#fff"/><circle cx="0" cy="0" r="' + (WPAIR.R + WPAIR.gap) + '" fill="#000"/></mask></defs><g class="rlm" mask="url(#wpbite)"><g class="rl"></g></g><g class="subm" mask="url(#wpbite)"><g class="sub"></g></g><g class="main"></g>';
  document.body.appendChild(s); WPAIR.svg = s;
  const tap = (g, fn) => { g.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { audio(); } catch (er) {} fn(); }); for (const ev of ['touchstart', 'touchmove', 'touchend']) g.addEventListener(ev, e => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); }); };
  tap(s.querySelector('.sub'), wpairSwap); tap(s.querySelector('.main'), wpairCycle);
  const st = document.createElement('style'); st.textContent = 'body.wpair #wswap{background:transparent!important;border-color:transparent!important;box-shadow:none!important}body.wpair #wswap .slot{opacity:0!important}body.wpair #wswap .slot:not(.wpk){display:none!important}body.wpair #arBtn.wpn{border-color:transparent!important;background:transparent!important}'; document.head.appendChild(st); }
function wpairCycle() { const L = wpairCarried().filter(w => w !== WPAIR.cur); if (!L.length) return; const i = L.indexOf(WPAIR.sub); WPAIR.sub = L[(i + 1) % L.length]; WPAIR.key = ''; try { sfxSet('ui', .55, 1.05, 1.15); } catch (e) {} }
function wpairSwap() { if (!WPAIR.sub || WPAIR.anim || typeof swapTo !== 'function') return; const to = WEAPONS.indexOf(WPAIR.sub); if (to < 0) return;
  WPAIR.anim = { t0: performance.now(), from: WPAIR.cur, to: WPAIR.sub }; WPAIR.sub = WPAIR.cur; try { sfxSet('ui', .6, 1.2, 1.3); } catch (e) {} swapTo(to); }
function wpairDraw(M) { const s = WPAIR.svg, L = wpairLayout(), R = WPAIR.R, r = WPAIR.r, NS = 'http://www.w3.org/2000/svg', A = WPAIR.anim;
  let k = 0; if (A) { k = Math.min(1, (performance.now() - A.t0) / WPAIR.ms); if (k >= 1) { WPAIR.anim = null; WPAIR.key = ''; } }
  const ar = document.getElementById('arBtn'), arOn = !!(ar && WPAIR.arNest && ar.style.display !== 'none');
  const key = WPAIR.cur + '|' + WPAIR.sub + '|' + arOn + '|' + L.land + '|' + (A ? 'a' : '') + '|' + WPAIR.ammo;
  const mg = s.querySelector('.main'), sg = s.querySelector('.sub'), rg = s.querySelector('.rl');
  if (key !== WPAIR.key) { WPAIR.key = key; const A2 = WPAIR.anim, mainW = A2 ? A2.from : WPAIR.cur, subW = A2 ? A2.to : WPAIR.sub;
    mg.innerHTML = '<circle r="' + R + '" fill="rgba(10,14,10,.3)" stroke="rgba(255,255,255,.3)" stroke-width="1" style="pointer-events:all"/>'; const mi = mainW && wpairIcon(mainW, 0, -1, 34); if (mi) mg.appendChild(mi);
    if (WPAIR.ammo && !A2) { const t = document.createElementNS(NS, 'text'); t.setAttribute('y', 17); t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', 9); t.setAttribute('font-weight', 800); t.setAttribute('fill', '#fff'); t.style.pointerEvents = 'none'; t.textContent = WPAIR.ammo; mg.appendChild(t); }
    sg.innerHTML = ''; sg.style.display = subW ? '' : 'none'; if (subW) { sg.innerHTML = '<circle r="' + r + '" fill="rgba(10,14,10,.3)" stroke="rgba(255,255,255,.38)" stroke-width="1" style="pointer-events:all"/>'; const si = wpairIcon(subW, 0, 0, 24); if (si) sg.appendChild(si); }
    rg.innerHTML = arOn ? '<circle r="' + WPAIR.rr + '" fill="rgba(10,14,30,.4)" stroke="rgba(255,255,255,.45)" stroke-width="1"/>' : ''; rg.setAttribute('transform', 'translate(' + L.rl[0] + ' ' + L.rl[1] + ')'); }
  /* the swap: the small seat's gun slides + grows into the main seat, the main's shrinks into the small seat (no bite while they pass) */
  const e = k * k * (3 - 2 * k), sx = L.sub[0], sy = L.sub[1], sc = r / R;
  const sm = sg.parentNode; /* the mask sits on an untransformed wrapper: a mask resolves in the masked element's own (translated) space */
  if (A) { sm.removeAttribute('mask'); mg.setAttribute('transform', 'translate(' + (sx * e).toFixed(1) + ' ' + (sy * e).toFixed(1) + ') scale(' + (1 + (sc - 1) * e).toFixed(3) + ')'); sg.setAttribute('transform', 'translate(' + (sx * (1 - e)).toFixed(1) + ' ' + (sy * (1 - e)).toFixed(1) + ') scale(' + (1 + (1 / sc - 1) * e).toFixed(3) + ')'); s.appendChild(sm); }
  else { sm.setAttribute('mask', 'url(#wpbite)'); s.insertBefore(sm, mg); mg.removeAttribute('transform'); sg.setAttribute('transform', 'translate(' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ')'); }
  s.style.left = Math.round(M[0] - 80) + 'px'; s.style.top = Math.round(M[1] - 80) + 'px'; }
function wpairArPlace(E) { if (!WPAIR.on || !WPAIR.M) { WPAIR.arNest = false; E.btn.classList.remove('wpn'); return false; } const L = wpairLayout(), S = WPAIR.rr * 2;
  E.btn.classList.add('wpn'); E.btn.style.width = E.btn.style.height = S + 'px'; E.btn.style.borderRadius = WPAIR.rr + 'px'; E.btn.style.left = Math.round(WPAIR.M[0] + L.rl[0] - WPAIR.rr) + 'px'; E.btn.style.top = Math.round(WPAIR.M[1] + L.rl[1] - WPAIR.rr) + 'px'; WPAIR.arNest = true; return true; }
function wpairTick() { const ws = document.getElementById('wswap'); if (!ws) return; const sel = typeof selecting !== 'undefined' && selecting;
  const on = WPAIR.on && !sel && getComputedStyle(ws).display !== 'none'; document.body.classList.toggle('wpair', WPAIR.on);
  if (!on) { if (WPAIR.svg) WPAIR.svg.style.display = 'none'; if (WPAIR.was) { WPAIR.was = false; WPAIR.M = null; WPAIR.arNest = false; try { bombPlaced = ''; } catch (e) {} try { const b = document.getElementById('arBtn'); if (b) { b.classList.remove('wpn'); arPlace(); } } catch (e) {} for (const el of ws.querySelectorAll('.wpk')) el.classList.remove('wpk'); } return; }
  if (!WPAIR.svg) wpairBuild(); WPAIR.was = true;
  const cur = typeof weapon === 'function' ? weapon() : null, w = cur && cur !== 'none' ? cur : WEAPONS[wpn];
  for (const el of ws.querySelectorAll('[data-w]')) el.classList.toggle('wpk', el.dataset.w === w);
  if (w !== WPAIR.cur) { if (WPAIR.cur && WPAIR.cur !== w && !WPAIR.anim) WPAIR.sub = WPAIR.cur; WPAIR.cur = w; }
  const C = wpairCarried().filter(x => x !== w); if (!C.includes(WPAIR.sub)) WPAIR.sub = C[0] || null;
  const am = ws.querySelector('[data-w="' + w + '"] .ammo'); WPAIR.ammo = am && am.style.display !== 'none' ? am.textContent : '';
  const q = ws.getBoundingClientRect(); if (!q.width) return; const M = [q.left + q.width / 2, q.top + q.height / 2]; WPAIR.M = M; WPAIR.svg.style.display = ''; wpairDraw(M);
  /* the bomb steps clear of the pair: portrait under the cluster, landscape left of it */
  if (typeof bombBtn !== 'undefined' && !(typeof gb !== 'undefined' && gb)) { const L = wpairLayout(), lo = M[1] + Math.max(WPAIR.R, L.sub[1] + WPAIR.r, L.land ? L.rl[1] + WPAIR.rr : 0), lf = M[0] + Math.min(-WPAIR.R, L.sub[0] - WPAIR.r);
    if (!L.land) { const t = Math.round(lo + 8) + 'px'; if (bombBtn.style.top !== t) bombBtn.style.top = t; }
    else { const rt = Math.round(Math.max(GBTN.R + 7, innerWidth - (lf - 8))) + 'px', t = Math.round(M[1] - 25) + 'px'; if (bombBtn.style.right !== rt) bombBtn.style.right = rt; if (bombBtn.style.top !== t) bombBtn.style.top = t; } } }
// ---- BALL NGRIP: PALMED (his, on 1351: 'the ball isn't HELD -- its centre sits at the centre of the hand, it reads as passing through the palm'). Every hero
// palms it like a basketball: the ball sits ON the palm side, out along the hand's MEASURED palm normal by its radius (the plane through the wrist + the
// index / pinky knuckles, so any rig works), and each finger + thumb joint curls toward the ball's surface (a small angle search per joint: its child onto
// the sphere, never into it). After the clips + the pose + updateThrow (05: handNade at the grip bone), so it only moves the ball + the fingers.
const NGRIP = { on: LS('santa.grip', '1', v => v === '0' || v === '1') === '1', r: .14, sink: .9, c: new THREE.Vector3(), t: 0, n: new THREE.Vector3() };
const _ngA = new THREE.Vector3(), _ngB = new THREE.Vector3(), _ngC = new THREE.Vector3(), _ngD = new THREE.Vector3(), _ngQ = new THREE.Quaternion(), _ngW = new THREE.Quaternion(), _ngX = new THREE.Vector3();
function ngripBones(rc) { if (rc.grB !== undefined) return rc.grB; const F = {}; rc.scene.traverse(o => { if (!o.isBone) return; const m = o.name.match(/RightHand(Thumb|Index|Middle|Ring|Pinky)?(\d)?$/); if (m) F[(m[1] || 'Hand') + (m[2] || '')] = o; });
  if (!F.Hand || !F.Index1 || !F.Pinky1 || !F.Middle1) return (rc.grB = null); const ch = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].map(f => [1, 2, 3, 4].map(i => F[f + i]).filter(Boolean)).filter(c => c.length >= 2);
  return (rc.grB = { F, ch }); }
function ngripTick() { NGRIP.live = false; if (!NGRIP.on || typeof handNade === 'undefined' || !handNade.visible || !model || !charId || !RECS[charId]) return; const G = ngripBones(RECS[charId]); if (!G) return; const F = G.F;
  F.Hand.getWorldPosition(_ngA); F.Middle1.getWorldPosition(_ngB); F.Index1.getWorldPosition(_ngC); F.Pinky1.getWorldPosition(_ngD);
  const fwd = _ngX.subVectors(_ngB, _ngA), across = _ngD.sub(_ngC); const n = NGRIP.n.crossVectors(across, fwd).normalize(); /* right hand: (index -> pinky) x (wrist -> knuckles) = out of the palm */
  if (!isFinite(n.x)) return; const R = NGRIP.r, C = NGRIP.c.copy(_ngA).addScaledVector(fwd, .6).addScaledVector(n, R * NGRIP.sink); handNade.position.copy(C); NGRIP.live = true; NGRIP.t = performance.now();
  for (const chain of G.ch) for (let j = 0; j < chain.length - 1; j++) { const b = chain[j], c = chain[j + 1]; b.getWorldPosition(_ngA); c.getWorldPosition(_ngB);
    const v = _ngB.clone().sub(_ngA), toC = _ngC.subVectors(C, _ngA), ax = new THREE.Vector3().crossVectors(v, toC); if (ax.lengthSq() < 1e-10) continue; ax.normalize();
    let best = 0, bc = 1e9; for (let th = -.3; th <= 1.5; th += .06) { const p = v.clone().applyAxisAngle(ax, th).add(_ngA), d = p.distanceTo(C), cost = Math.abs(d - R * 1.04) + (d < R ? (R - d) * 4 : 0) + Math.abs(th) * .002; if (cost < bc) { bc = cost; best = th; } }
    if (Math.abs(best) < .01) continue; _ngQ.setFromAxisAngle(ax, best); b.getWorldQuaternion(_ngW); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_ngQ.multiply(_ngW))); b.updateMatrixWorld(true); } }
// ---- PERFECT RELOAD FX (his: 'the perfect reload makes the bullets stronger (09h AR.mult) but you can't TELL'). While the boost lasts (AR.boost > 0):
//  1) her tracers swap to a SHELLED tracer: the hot core + a cyan OUTLINE shell round it (one geometry, one additive shader: the shell draws only its face
//     edges = a cyan frame, with bands of light running down its length) -- no sprites, no halo balls, the same one draw per bullet;
//  2) the GRID WARP (03b) kicks in, harder: the mode is forced to PRX.mode for the boost when he has it OFF (not saved), its gain x PRX.gain, and the boosted
//     rounds paint cyan into the grid (B.col). When the boost ends, the mode + gain go back. Perf: PERFECT RELOAD FX ON / OFF, PRX WARP MODE.
const PRXC = { MAGENTA: 0xff3ad2, CYAN: 0x35f4ff };
const PRX_STYLE0 = LS('santa.prxst', 'FLAME', v => v === 'FLAME' || v === 'OUTLINE');   /* MAGENTA = the reload bar's PERFECT zone (09h) */
const PRX = { on: LS('santa.prfx', '1', v => v === '0' || v === '1') === '1', mode: LS('santa.prfxm', 'SHEET', v => ['SHEET', 'REVEAL', 'MIX'].includes(v)), colK: LS('santa.prfxc', 'MAGENTA', v => v in PRXC), gain: 2.2, get col() { return PRXC[this.colK]; }, live: false, forced: false, g0: 1, style: PRX_STYLE0, geoO: null, geoF: null, mat: null, t: { value: 0 }, n: 0 };
/* (his, on 1380: 'the cyan outline doesn't read -- the tracers are already white-ish') THE BOOSTED ROUND, v2: a hot core inside a thick outlined DART -- a
   four-sided shell narrowing to a point at the front, flaring at the tail (a little 'fire bullet'): its facet edges + the tail's rim are drawn as thick
   lines in the PERFECT zone's magenta (PRX COLOUR), with light running down it; its faces stay empty (the negative space -- the grid is pushed round it, wchTick) */
/* (his, on 1388: 'the outline reads as an outlined rectangle -- a blockout. Put a bit of heat behind them, a fire streak, so they feel powerful') THE BOOSTED
   ROUND, v3 FLAME (default; OUTLINE = the 1388 dart, perf BOOST ROUND): a SHAPED core -- a lathed spindle, pointed head, rounded body, soft tail, white-hot
   shading to the boost colour -- and a short HEAT STREAK behind it: two crossed tapered planes with a flame shader (widest just behind the core, thinning
   to nothing, flickering, white at the root -> the boost colour -> gone). No sprites, no dots. ONE material for both looks (aLay picks the part), so the
   program compiles once at boot (both meshes are pre-warmed hidden): no compile on the first boosted shot; still one draw a round. The grid's wake is
   shaped to match (wchTick: a narrow push at the round widening into a rounded flame arc behind it, then closing). */
function prxBuild() { if (PRX.geoF) return;
  const lay = (g, f) => { const n = g.attributes.position.count, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i); g.setAttribute('aLay', new THREE.BufferAttribute(a, 1)); return g; };
  // OUTLINE (1388)
  const core = new THREE.BoxGeometry(.034, .034, .5); core.translate(0, 0, -.3);
  const sh = new THREE.CylinderGeometry(.022, .12, .8, 4, 1, false); sh.rotateX(Math.PI / 2); sh.rotateZ(Math.PI / 4); sh.translate(0, 0, -.4);
  const shn = sh.toNonIndexed(), side = sh.groups[0] ? sh.groups[0].count : 0; const cn = lay(core.toNonIndexed(), () => 0); lay(shn, i => i < side ? 1 : 2);
  PRX.geoO = mergeGeos([cn, shn]);
  // FLAME (1420s): the lathed spindle + the crossed flame planes
  const prof = [[0, 0], [.016, -.03], [.028, -.08], [.034, -.15], [.03, -.25], [.018, -.36], [0, -.43]].map(([r, y]) => new THREE.Vector2(r, y));
  const sp = new THREE.LatheGeometry(prof, 10); sp.rotateX(Math.PI / 2); const spn = lay(sp.toNonIndexed(), () => 4);
  const f1 = new THREE.PlaneGeometry(.2, 1.1, 1, 8); f1.rotateX(-Math.PI / 2); f1.translate(0, 0, -.66); const f2 = f1.clone(); f2.rotateZ(Math.PI / 2);
  const fl = [f1, f2].map(g => lay(g.toNonIndexed(), () => 3)); PRX.geoF = mergeGeos([spn, ...fl]);
  Object.defineProperty(PRX, 'geo', { get() { return PRX.style === 'OUTLINE' ? PRX.geoO : PRX.geoF; }, configurable: true });
  PRX.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: PRX.t, uC: { value: new THREE.Color(PRX.col) } },
    vertexShader: 'attribute float aLay; varying float vL; varying vec2 vUv; varying float vZ; varying float vS; void main(){ vL = aLay; vUv = uv; vZ = position.z; vS = modelMatrix[3].x * 1.7 + modelMatrix[3].z * 2.3; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uC; varying float vL; varying vec2 vUv; varying float vZ; varying float vS;
      void main(){
        if (vL > 3.5) { float t = clamp(-vZ / .43, 0., 1.); vec3 c = mix(vec3(1., .97, 1.) * 3.2, uC * 2.2 + .3, smoothstep(.45, 1., t)); gl_FragColor = vec4(c, 1.); return; }   /* the spindle: white-hot head, the colour at the tail */
        if (vL > 2.5) { float t = vUv.y, s = abs(vUv.x - .5) * 2.;   /* the heat streak: t 0 = just behind the core .. 1 = its end */
          float n = .5 + .5 * sin(t * 15. - uT * 41. + vS), n2 = .5 + .5 * sin(t * 33. + uT * 57. + vS * 1.7);
          float w = (1. - t) * (.55 + .45 * smoothstep(0., .25, t)) * (.85 + .2 * n);   /* widest a little behind the root, tapering out */
          float e = 1. - smoothstep(w * .35, w, s + (n2 - .5) * .16 * t);
          float a = e * pow(1. - t, 1.5) * smoothstep(0., .05, t) * (.7 + .3 * n);
          vec3 c = mix(vec3(1., .95, 1.) * 1.9, uC * 1.7, smoothstep(0., .5, t + s * .5));
          gl_FragColor = vec4(c, a * .9); return; }
        float band = .6 + .4 * smoothstep(.4, 1., sin(vZ * 22. + uT * 34.));
        if (vL < .5) { gl_FragColor = vec4(mix(vec3(1.), uC, .35) * 1.7, 1.); return; }
        float edge;
        if (vL < 1.5) { float f = fract(vUv.x * 4.); float d = min(f, 1. - f); edge = 1. - smoothstep(.07, .15, d); edge = max(edge, 1. - smoothstep(.05, .12, vUv.y)); }
        else { float r = length(vUv - .5) * 2.; edge = smoothstep(.62, .8, r); }
        gl_FragColor = vec4(uC * (1.4 + band * .8), edge * band); }` });
  for (const g of [PRX.geoO, PRX.geoF]) { const w = new THREE.Mesh(g, PRX.mat); w.visible = false; w.frustumCulled = false; scene.add(w); } /* warmAll compiles the one program at boot */
  /* (perf) the boost FORCES the SHEET warp when he has it OFF: its line + fill materials were then created -- and compiled -- on the first boosted shot,
     mid-fight (+2 programs measured). A tiny hidden sheet built the same way (03b WSheet, its own materials) is compiled by warmAll at boot instead. */
  try { if (typeof WSheet === 'function' && !PRX.warmSheet) { PRX.warmSheet = [0, 1].map(k => { const S = new WSheet({ cols: 3, rows: 3, radial: .72, fill: true }); S.group.visible = false; if (k && S.fill) S.fill.material.userData.gi = 1; return S; }); /* the real sheet's fill compiles BOTH ways (un-patched at its first draw, GI-patched a little later): one warm copy of each */ } } catch (e) {} }
function mergeGeos(gs) { const out = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'aLay']) { const arrs = gs.map(g => g.attributes[k].array), n = arrs.reduce((a, b) => a + b.length, 0), A = new Float32Array(n); let o = 0; for (const a of arrs) { A.set(a, o); o += a.length; } out.setAttribute(k, new THREE.BufferAttribute(A, gs[0].attributes[k].itemSize)); } return out; }
try { prxBuild(); } catch (e) {}
setTimeout(() => { if (typeof arShot === 'function') arShot = (as => function (w, U) { const was = typeof AR !== 'undefined' && AR.boost > 0; const r = as.apply(this, arguments);
  try { if (was && PRX.on && U && U.m) { prxBuild(); U.m.geometry = PRX.geo; U.m.material = PRX.mat; U.col = PRX.col; U.prx = 1; PRX.n++; prxShotFx(U); } } catch (e) {} return r; })(arShot); }, 0);
/* (his, on 1446: 'I can't tell the perfect-reload rounds apart in a firefight') THE BOOST, LOUDER: each boosted shot -- the round PRX.big (x1.8 thick, x2.4
   long: the heat streak ~2.6 m), a MAGENTA muzzle flash (the gun light tinted, bigger) + a small magenta burst at the muzzle, a low THUMP layered on the
   shot (rate-limited); each boosted hit -- a magenta + white burst and a bigger grid ring (wchTick); while the boost lasts the weapon button / pill pulses
   magenta (body.prxb). Puffs, the light and the sound reuse what exists: no new material, no new program. Perf: BOOST LOUD ON / OFF. */
const PRXL = { on: LS('santa.prxl', '1', v => v === '0' || v === '1') === '1', big: [1.8, 1.8, 2.4], thumpT: 0 };
function prxShotFx(U) { if (!PRXL.on || PRX.style !== 'FLAME') return; try { U.m.scale.x *= PRXL.big[0]; U.m.scale.y *= PRXL.big[1]; U.m.scale.z *= PRXL.big[2];
    if (typeof flashLight !== 'undefined') { flashLight.color.setHex(PRX.col); flashT = FLASH.t * 1.8; flashS = Math.max(flashS, 1.5); PRXL.flashUntil = performance.now() + 140; }
    const o = U.o || U.m.position, d = U.v ? _pxD.copy(U.v).normalize() : _pxD.set(0, 0, 1);
    for (let i = 0; i < 3; i++) puff(o.clone().addScaledVector(d, .25 + i * .18), d.clone().multiplyScalar(3 + i * 2).add(_pxR.set(rand(-.6, .6), rand(-.3, .6), rand(-.6, .6))), .16 + i * .04, .08, .3 - i * .05, PRX.col, 0xffffff, true, .9, 4);
    const now = performance.now(); if (now - PRXL.thumpT > 90) { PRXL.thumpT = now; sfxSet('boom', .2, .42, .5); } } catch (e) {} }
function prxHitFx(q) { if (!PRXL.on || PRX.style !== 'FLAME') return; try { for (let i = 0; i < 5; i++) puff(q.clone(), _pxR.set(rand(-3, 3), rand(.5, 3.5), rand(-3, 3)).clone(), rand(.18, .3), .1, .4, i < 2 ? 0xffffff : PRX.col, PRX.col, true, .95, 3); } catch (e) {} }
const _pxD = new THREE.Vector3(), _pxR = new THREE.Vector3();
function prxTick(dt) { PRX.t.value += dt; if (PRXL.flashUntil && performance.now() < PRXL.flashUntil && typeof flashLight !== 'undefined') flashLight.color.setHex(PRX.col); /* 05g mgTick resets the gun light to white every frame (non-MG): the boosted flash stays magenta for its moment */ { const b = PRXL.on && typeof AR !== 'undefined' && AR.boost > 0 && !selecting; if (b !== PRXL.hud) { PRXL.hud = b; document.body.classList.toggle('prxb', b); if (!PRXL.st) { PRXL.st = document.createElement('style'); PRXL.st.textContent = '@keyframes prxpulse { from { border-color: rgba(255,58,210,.35); } to { border-color: rgba(255,58,210,1); } } @keyframes prxpulse2 { from { stroke-opacity: .35; } to { stroke-opacity: 1; } } body.prxb #wswap { border-color: #ff3ad2 !important; animation: prxpulse .32s ease-in-out infinite alternate; } body.prxb #wpair .main circle { stroke: #ff3ad2; stroke-width: 3; animation: prxpulse2 .32s ease-in-out infinite alternate; } body.prxb #wpair .main text { fill: #ff8ae6; }'; document.head.appendChild(PRXL.st); } } } const on = PRX.on && typeof AR !== 'undefined' && AR.boost > 0 && !selecting && typeof WARP !== 'undefined';
  if (on && !PRX.live) { PRX.live = true; if (WARP.mode === 'OFF') { PRX.forced = true; WARP.mode = PRX.mode; for (const S of WSH.list) { S._full = true; S._atRest = false; S._dirty = true; } } }
  else if (!on && PRX.live) { PRX.live = false; if (PRX.forced) { PRX.forced = false; WARP.mode = 'OFF'; try { WGF.clear(); WRINGS.length = 0; KL.wsrc.n = 0; } catch (e) {} } } }
// ---- WEAPON WARP CHARACTER (his follow-up: 'each WEAPON TYPE gets its own warp COLOUR and character'): whenever the grid warp is live (his GRID WARP mode, or
// the perfect-reload boost), each round paints its weapon's colour (U.col, unless a power-up already gave it one) and kicks the sheet in its own way:
//   wake: 'slice' = a thin, sharp line cut along its path (the long rifle / sniper); 'buzz' = a busy jittering ripple (the uzi, the auto rifle); 'chunk' =
//   heavy thumps (the minigun); 'none' = the stock wake only (the pistols). ring = the impact ring's size + push (the shotgun: a wide one per pellet).
//   Rockets and explosions keep their big orange blast rings (03 explode -> warpBlast). Perf: WEAPON WARP CHARACTER ON / OFF.
const WCH = { on: LS('santa.wch', '1', v => v === '0' || v === '1') === '1', max: 6, live: new Map(),
  K: { pistol: { c: 0x36e8ff, wake: 'none', ring: [36, 2] }, dual: { c: 0x6ad0ff, wake: 'none', ring: [34, 2] }, uzi: { c: 0xffe14a, wake: 'buzz', ring: [24, 1.4] },
    arc: { c: 0x7ff0ff, wake: 'buzz', ring: [30, 1.8] }, rifle: { c: 0xd8e4ff, wake: 'slice', ring: [18, 5] }, rifle_auto: { c: 0x40ffb0, wake: 'buzz', ring: [30, 2.2] },
    mg: { c: 0xff5a3a, wake: 'chunk', ring: [46, 3.2] }, shotgun: { c: 0xff9a2a, wake: 'none', ring: [52, 1.6] } } };
setTimeout(() => { if (typeof arShot === 'function') arShot = (as => function (w, U) { const r = as.apply(this, arguments); try { if (WCH.on && U && WCH.K[w]) { U.wt = w; if (U.col == null) U.col = WCH.K[w].c; } } catch (e) {} return r; })(arShot); }, 0);
/* the FLAME ARC wake: the sheet parted round the round's recent path (03b swell: lines bowed out from the flight line), narrow at the round, widening
   into a rounded arc behind it, closing at its end -- the negative space reads as a flame behind it. Within the 1391 cap; a few swells a round, 20 /s. */
const PRXARC = { L: 2.4, pts: [.12, .35, .6, .85], r0: .3, r1: 1.05, k: 2.2 }, _paD = new THREE.Vector3(), _paQ = new THREE.Quaternion();
function prxArc(B, c, g) { if (typeof WSH === 'undefined' || !B.v) return; for (const S of WSH.list) { if (!S.group.visible || S.far) continue; const L = S.toLocal(B.m.position), m = 16 * S.uk; if (Math.abs(L.y) > 3 * m) continue;
    const D = _paD.copy(B.v).applyQuaternion(_paQ.copy(S.group.quaternion).invert()); const dl = Math.hypot(D.x, D.z) || 1, fx = D.x / dl, fz = D.z / dl, lift = 1 - Math.max(0, L.y) / (3 * m);
    for (const t of PRXARC.pts) { const R = PRXARC.r0 + (PRXARC.r1 - PRXARC.r0) * Math.sin(Math.PI * t), back = t * PRXARC.L * m;
      S.swell(L.x - fx * back, L.z - fz * back, fx, fz, R * 16, PRXARC.k * g * lift * (1 - t * .5), 0); } if (c) S.tintLocal(L.x, L.z, 18, c, .5); } }
function wchTick(dt) { const L = WCH.live; if (!WCH.on || typeof wSheet !== 'function' || !wSheet() || !WSH.list.length) { if (L.size) L.clear(); return; }
  const seen = new Set(); let n = 0; const g = WARP.gain;
  for (const B of bullets) { if (!B.m || !B.wt) continue; seen.add(B); const K = WCH.K[B.wt], c = hexRGB(B.col != null ? B.col : K.c), p = B.m.position, prev = L.get(B); L.set(B, p.clone());
    if (n++ >= WCH.max || !prev) continue;
    if (B.prx) { B._wp2 = (B._wp2 || 0) + dt; if (B._wp2 > (PRX.style === 'FLAME' ? .05 : .1)) { B._wp2 = 0; if (PRX.style === 'FLAME') prxArc(B, c, g); else wsBlast(p, 1.6 * g * PRX.gain * .5, 42, c, { rad: 26, shockMul: 0, carry: 1.2, ky: .3 }); } } /* the boosted round's negative space (rate-limited) */
    if (K.wake === 'slice') { const d = prev.distanceTo(p), steps = Math.min(8, Math.ceil(d / .7)); for (let i = 1; i <= steps; i++) wsBlast(_wchP.lerpVectors(prev, p, i / steps), 1.6 * g, 34, c, { rad: 9, shockMul: 0, carry: .8, ky: 0 }); }
    else if (K.wake === 'buzz') { _wchP.copy(p).add(_wchQ.set((Math.random() - .5) * .5, 0, (Math.random() - .5) * .5)); wsBlast(_wchP, 1.1 * g, 30, c, { rad: 14, shockMul: .9, carry: .6, ky: .2 }); }
    else if (K.wake === 'chunk') { B._wc = (B._wc || 0) + dt; if (B._wc > .12) { B._wc = 0; wsBlast(p, 1.8 * g, 36, c, { rad: 28, shockMul: .2, carry: 1.2, ky: .25 }); } } }
  for (const [B, q] of L) if (!seen.has(B)) { L.delete(B); const K = WCH.K[B.wt], bk = B.prx && PRXL.on ? 1.5 : 1; if (B.prx) prxHitFx(q); if (K) wsBlast(q, K.ring[1] * g * bk, 40, hexRGB(B.col != null ? B.col : K.c), { rad: K.ring[0] * bk, shockMul: .6, carry: 2, ky: .3, rv: K.ring[0] * bk / 22 }); } }
const _wchP = new THREE.Vector3(), _wchQ = new THREE.Vector3();
// ---- GRENADE COOK in the slingshot (his: 'the fuse used to start the moment you PULL IT BACK'): 09c cookHeld refuses a sling pull (the 12d prop held it in a
// pouch, it could not go off in her hand). The FOOTBALL throw holds the ball in her hand, so its pull cooks like every other hold: the fuse starts at the pull,
// the hand band + the speeding tick show it, the rest carries into the throw (05 updateThrow -> cookApply), held to the end = 09c cookOver. Perf: GRENADE COOK.
const SCOOK = { on: LS('santa.scook', '1', v => v === '0' || v === '1') === '1' };
setTimeout(() => { if (typeof cookHeld === 'function') cookHeld = (ch => function () { try { if (THS.on && typeof gb !== 'undefined' && gb && gb.sling && gb.stick && !gb.air) { if (SCOOK.on) return true; COOK.armed = false; COOK.t = 0; return false; /* OFF: the fuse starts at the release, full (the press's first frame, before the pull reads as a sling, had armed a silent cook) */ } } catch (e) {} return ch.apply(this, arguments); })(cookHeld); }, 0);
// ---- WARP IDLE SKIP (perf pass: REVEAL cost 12.5 ms a frame on his phone -- the sheets stepped + rebuilt + re-uploaded while nothing he can see moved).
// Same look, less work (perf WARP IDLE SKIP; OFF = the old path):
//  * REVEAL only draws lines where something stamped a reveal: her RUNNING WAKE (an in-plane push, never a reveal) is invisible there but kept the ground
//    sheet awake + rebuilding all the time she moved -> in REVEAL her speed is not fed to the sheet;
//  * a SETTLED sheet / field (at rest, no shocks, no tint, no reveal) skips its scroll as she crosses a cell: at rest the grid is the same after the shift,
//    so no wake-up, no step, no full rebuild, no upload;
//  * PHONES (coarse pointer; or santa.w30 = 1): the sheets' rebuild + upload and the field's step run at 30 Hz (every other frame; the springs still step
//    at 60, the field steps with the two frames' dt).
const WIDLE = { on: LS('santa.widle', '1', v => v === '0' || v === '1') === '1', hz30: matchMedia('(pointer: coarse)').matches || LS('santa.w30', '0', v => v === '0' || v === '1') === '1', fr: 0, skipS: 0, skipF: 0, skipR: 0 };
setTimeout(() => { if (typeof WSheet !== 'function' || WSheet.prototype._idleW) return; WSheet.prototype._idleW = true;
  const st = WSheet.prototype.step, sc = WSheet.prototype.scroll, rb = WSheet.prototype._rebuild;
  WSheet.prototype.step = function (pl, spd) { if (WIDLE.on && WARP.mode === 'REVEAL' && !this._cubeWall) spd = 0; return st.call(this, pl, spd); };
  WSheet.prototype.scroll = function () { if (WIDLE.on && this._atRest && !this.shocks.length && !this._tintOn && !this._revOn && this.beat <= .003) { WIDLE.skipS++; return; } return sc.apply(this, arguments); };
  WSheet.prototype._rebuild = function (partial) { if (WIDLE.on && WIDLE.hz30 && partial && !this._full && (WIDLE.fr & 1)) { WIDLE.skipR++; return; } return rb.apply(this, arguments); };
  const fs = WarpField.prototype.scroll, fst = WarpField.prototype.step;
  WarpField.prototype.scroll = function () { if (WIDLE.on && !this.awake && !this.shocks.length) { WIDLE.skipF++; return; } return fs.apply(this, arguments); };
  WarpField.prototype.step = function (dt) { if (WIDLE.on && WIDLE.hz30) { this._acc = (this._acc || 0) + dt; if (WIDLE.fr & 1) return false; dt = Math.min(1 / 20, this._acc); this._acc = 0; } return fst.call(this, dt); };
}, 1);
// ---- WARP PROFILE (debug, JAX.bbx.WPROF): ms + upload bytes per frame of the warp's parts (the field step, the sheet steps, the rebuilds), averaged
const WPROF = { wake: {}, f: { fld: 0, stp: 0, reb: 0, up: 0, nS: 0, nR: 0 }, avg: { fld: 0, stp: 0, reb: 0, up: 0, nS: 0, nR: 0 }, frames: 0 };
setTimeout(() => { const T = (proto, name, key, up) => { if (!proto || !proto[name] || proto[name]._wp) return; const o = proto[name]; proto[name] = function () { const t = performance.now(), r = o.apply(this, arguments); WPROF.f[key] += performance.now() - t; if (key === 'stp' && r) WPROF.f.nS++; if (up) { const b = up(this, r); if (b) WPROF.f.nR++; WPROF.f.up += b; } return r; }; proto[name]._wp = 1; };
  for (const m of ['push', 'shock', 'seg', 'paint', 'swirl', 'scroll']) { const pr = WarpField.prototype, o = pr[m]; if (o && !o._wk) { pr[m] = function () { WPROF.wake[m] = (WPROF.wake[m] || 0) + 1; return o.apply(this, arguments); }; pr[m]._wk = 1; } }
  try { T(WarpField.prototype, 'step', 'fld', (F, r) => r ? F.px.byteLength : 0); T(WSheet.prototype, 'step', 'stp'); T(WSheet.prototype, '_rebuild', 'reb', S => S._dirty ? 0 : S.posAttr.array.byteLength + S.colAttr.array.byteLength + (S.fill ? S.fillPos.array.byteLength + S.fillA.array.byteLength + (S.revPx && S._rv ? S.revPx.byteLength : 0) : 0)); } catch (e) {} }, 5);   /* after the WARP CAP wrap: its clamp counts in 'stp' */
function wprofTick() { const a = WPROF.avg, f = WPROF.f; for (const k in f) { a[k] += (f[k] - a[k]) * .05; f[k] = 0; } WPROF.frames++; }
// ---- AIR THROW AIM: ANGLE (his: 'throwing in the air -- jetpack or jet feet -- the arc goes angled DOWN when I'm high up, even though I'm trying to throw it
// up and straight'): every airborne throw aimed a lob at a GROUND point (05 throwVel(hand, target)), so the higher she was, the steeper it launched down.
// ANGLE (default): in the air, the drag picks a LAUNCH PITCH relative to the horizon, independent of altitude -- the target's horizontal distance d (what the
// drag already sets: GREN mid = neutral) maps to: d = mid -> straight OUT (0 deg), d = max -> up AIRANG.up, d -> 0 -> straight down; the speed = the ground
// throw's to mid (the same arm). The preview (05 drawGuide) runs that launch for its real flight time and the landing marker sits where it actually lands
// (stepped: gravity, blocks, the ground). The release throws the same launch. On the ground nothing changes. Perf: AIR THROW AIM ANGLE / GROUND POINT.
const AIRANG = { on: LS('santa.airang', 'ANGLE', v => v === 'ANGLE' || v === 'GROUND') === 'ANGLE', up: 35, land: new THREE.Vector3(), T: 0, f: -1, live: 0, pitch: 0 };
function airAngOK(from) { const P = player; return AIRANG.on && !P.grounded && GF.kind === 'flat' && !selecting && from.distanceTo(P.pos) < 3.5; }
function airAngVel(from, to, out) { const P = player, dx = to.x - P.pos.x, dz = to.z - P.pos.z, d = Math.hypot(dx, dz), /* from HER (not the moving hand): the preview + the release read the same angle */ mid = (GREN.min + GREN.max) / 2, u = d / mid;
  const pitch = u >= 1 ? Math.min(1, (u - 1) / (GREN.max / mid - 1)) * AIRANG.up * Math.PI / 180 : -(1 - u) * Math.PI / 2;
  const T0 = (.45 + mid * .055) * (typeof slLoft === 'function' ? slLoft() : 1), S = Math.hypot(mid / T0, .5 * NADE_G * T0), hx = d > 1e-3 ? dx / d : Math.sin(camYaw), hz = d > 1e-3 ? dz / d : Math.cos(camYaw);
  out.set(hx * Math.cos(pitch) * S, Math.sin(pitch) * S, hz * Math.cos(pitch) * S); AIRANG.pitch = pitch * 180 / Math.PI; AIRANG.S = S;
  // its real flight: to the first solid / the ground
  const p = _aaP.copy(from), v = _aaV.copy(out); let t = 0; for (; t < 6; t += .02) { v.y -= NADE_G * .02; p.addScaledVector(v, .02); if ((typeof solidAt === 'function' && solidAt(p)) || p.y <= groundUnder(p.x, p.z, p.y + .5)) break; }
  AIRANG.land.set(p.x, Math.max(p.y, groundUnder(p.x, p.z, p.y + .5)), p.z); AIRANG.T = Math.max(.1, t); AIRANG.f = WPROF.frames; return out; }
const _aaP = new THREE.Vector3(), _aaV = new THREE.Vector3();
setTimeout(() => {
  if (typeof throwVel === 'function') throwVel = (tv => function (from, to, out) { let r; try { if (airAngOK(from)) r = airAngVel(from, to, out); } catch (e) {} if (!r) r = tv.apply(this, arguments); try { if (!player.grounded) AIRANG.lastPitch = +(Math.atan2(r.y, Math.hypot(r.x, r.z)) * 180 / Math.PI).toFixed(1); } catch (e) {} return r; })(throwVel);
  if (typeof drawGuide === 'function') drawGuide = (dg => function (from, vel, T, dt) { if (AIRANG.f === WPROF.frames && airAngOK(from)) { T = AIRANG.T; AIRANG.live = WPROF.frames; } return dg.call(this, from, vel, T, dt); })(drawGuide);
}, 0);
function airAngTick() { if (AIRANG.live === WPROF.frames && typeof mark !== 'undefined' && mark.visible) mark.position.set(AIRANG.land.x, AIRANG.land.y + .1, AIRANG.land.z); }
// ---- WARP SAFETY (his 1389 frames: heavy MG + a perfect-reload boost into explosions -> the sheet became metres-tall spikes, then the WebGL context was lost).
// Measured headless in his case (1388): REVEAL max node height 8.6 m / in-plane 13.6 m; forced SHEET 2.8 m / 10.5 m -- the springs never caught up with
// every round + blast kicking every frame. Three guards, all ON by default (perf WARP CAP):
//  * every sheet node is clamped after each spring step (03b WSheet.step): height <= WCAP.y m, in-plane <= WCAP.xz m, velocities capped (so it can't wind up);
//  * a KICK BUDGET: past WCAP.kicks wsBlast calls in one frame, each further kick is scaled down (k / n) and past 3x the budget dropped;
//  * the boost no longer multiplies WARP.gain (it compounded with every blast): only its own per-round kicks are stronger, and those are rate-limited.
const WCAP = { on: LS('santa.wcap', '1', v => v === '0' || v === '1') === '1', y: .3, xz: .4, v: .06, kicks: 10, n: 0, drop: 0, peak: 0 };
setTimeout(() => {
  if (typeof WSheet === 'function' && !WSheet.prototype._capW) { const st = WSheet.prototype.step; WSheet.prototype._capW = true;
    WSheet.prototype.step = function () { const r = st.apply(this, arguments); if (!WCAP.on || !r) return r; /* (perf) only a sheet that stepped: an at-rest one was clamped already */ const m = 16 * this.uk, Y = WCAP.y * m, X = WCAP.xz * m, V = WCAP.v * m;
      for (let i = 0; i < this.n; i++) { let dy = this.y[i] - this.ry[i]; if (dy > Y) { this.y[i] = this.ry[i] + Y; if (this.vy[i] > 0) this.vy[i] = 0; } else if (dy < -Y) { this.y[i] = this.ry[i] - Y; if (this.vy[i] < 0) this.vy[i] = 0; }
        const du = this.u[i] - this.ru[i], dv = this.v[i] - this.rv[i], d = Math.hypot(du, dv); if (d > X) { const k = X / d; this.u[i] = this.ru[i] + du * k; this.v[i] = this.rv[i] + dv * k; this.vu[i] *= .5; this.vv[i] *= .5; }
        if (this.vy[i] > V) this.vy[i] = V; else if (this.vy[i] < -V) this.vy[i] = -V; if (this.vu[i] > V) this.vu[i] = V; else if (this.vu[i] < -V) this.vu[i] = -V; if (this.vv[i] > V) this.vv[i] = V; else if (this.vv[i] < -V) this.vv[i] = -V; }
      return r; }; }
  if (typeof wsBlast === 'function') wsBlast = (wb => function (p, power) { if (WCAP.on) { const n = ++WCAP.n; if (n > WCAP.kicks * 3) { WCAP.drop++; return; } if (n > WCAP.kicks) { const a = [...arguments]; a[1] = power * WCAP.kicks / n; return wb.apply(this, a); } } return wb.apply(this, arguments); })(wsBlast);
}, 0);
function wcapTick() { WCAP.peak = Math.max(WCAP.peak * .98, WCAP.n); WCAP.n = 0; }
// ---- PERF PANEL SEARCH (his: '~1000 switches across the sub-menus, I can't find anything -- e.g. HELPER ROBOT (DEV) in PLAYER & MOVES'): a text field pinned at the
// top of the panel. Typing filters live across EVERY section and sub-menu (case-insensitive; the label, its current value text and its section name): the
// matching controls stay the real ones, in place (a tap works exactly as before), every other row + the section heads are hidden, sub-menus holding a match
// are opened for the search only, and each match carries its section as a small grey breadcrumb. Empty = the normal panel; the x clears; the query is kept
// for the session. 16 px text (no zoom-on-focus on the phone); while the keyboard is up the panel is sized to the visual viewport so it scrolls above it.
// The index (each section's control rows) is built when the panel opens; no CSS filter.
const PSRCH = { el: null, inp: null, idx: null, open: false, q: (() => { try { return sessionStorage.getItem('santa.psq') || ''; } catch (e) { return ''; } })() };
const PS_CTL = 'button, select, input, textarea, [data-p]';
function psrchIndex() { const out = []; for (const n of PSEC.names) { const b = PSEC.el[n]; if (!b) continue; for (const e of b.querySelectorAll('*')) { if (e.matches(PS_CTL) || e.querySelector(PS_CTL)) out.push({ e, sec: n }); } } PSRCH.idx = out; return out; }
function psrchClear() { const box = PSEC.box; for (const e of box.querySelectorAll('.psm, .psa')) { e.classList.remove('psm', 'psa'); delete e.dataset.pscrumb; } box.classList.remove('pss'); }
function psrchRun() { const box = PSEC.box; if (!box || !PSRCH.inp) return; const q = PSRCH.inp.value.trim().toLowerCase(); PSRCH.q = PSRCH.inp.value; try { sessionStorage.setItem('santa.psq', PSRCH.q); } catch (e) {}
  PSRCH.x.style.visibility = q ? 'visible' : 'hidden'; psrchClear(); if (!q) { PSRCH.n.textContent = ''; return; }
  const idx = PSRCH.idx || psrchIndex(), hit = new Set();
  for (const it of idx) { if (!it.e.isConnected) continue; const t = ((it.e.textContent || '') + ' ' + (it.e.value || '') + ' ' + it.sec).toLowerCase(); if (t.includes(q)) hit.add(it); }
  const els = new Map([...hit].map(it => [it.e, it])); /* the deepest matching control rows only: drop any match that holds another match */
  for (const it of hit) { let p = it.e.parentElement; while (p && p !== box) { if (els.has(p)) els.delete(p); p = p.parentElement; } }
  let n = 0; for (const [e, it] of els) { e.classList.add('psm'); e.dataset.pscrumb = it.sec; n++; let p = e.parentElement; while (p && p !== box) { p.classList.add('psa'); p = p.parentElement; } }
  box.classList.add('pss'); PSRCH.n.textContent = n ? n + (n === 1 ? ' match' : ' matches') : 'no matches'; }
function psrchKb() { const box = PSEC.box, vv = window.visualViewport; if (!box || !vv) return; if (document.activeElement === PSRCH.inp) { const top = box.getBoundingClientRect().top; box.style.maxHeight = Math.max(160, Math.round(vv.height + vv.offsetTop - top - 8)) + 'px'; } else box.style.maxHeight = ''; }
function psrchInit() { if (PSRCH.el || typeof PSEC === 'undefined' || !PSEC.box) return !!PSRCH.el; const box = PSEC.box;
  const st = document.createElement('style'); st.textContent = '#psrch { position: sticky; top: 0; z-index: 3; display: flex; align-items: center; gap: 6px; margin: -2px -2px 6px; padding: 6px 4px; background: rgba(6,10,20,.96); border-bottom: 1px solid rgba(120,240,255,.25); }'
    + ' #psrch input { flex: 1; min-width: 0; font: 16px/1.2 system-ui, sans-serif; color: #e8fbff; background: rgba(255,255,255,.08); border: 1px solid rgba(120,240,255,.4); border-radius: 8px; padding: 7px 9px; outline: none; -webkit-appearance: none; appearance: none; }'
    + ' #psrch input::placeholder { color: rgba(200,230,240,.45); } #psrch .psx { font: 700 16px/1 system-ui; width: 34px; height: 34px; border-radius: 17px; border: 1px solid rgba(255,255,255,.3); background: rgba(255,255,255,.08); color: #fff; padding: 0; }'
    + ' #psrch .psn { font: 11px system-ui; color: #8fb6c0; white-space: nowrap; }'
    + ' #perf.pss > .psh, #perf.pss #perfnums, #perf.pss #psecs > .psh { display: none !important; } #perf.pss #psecs .psb { display: block !important; }'
    + ' #perf.pss #psecs .psb *:not(.psm):not(.psa):not(.psm *) { display: none !important; } #perf.pss #psecs .psa { display: block !important; }'
    + ' #perf.pss .psm { margin-top: 4px; } #perf.pss .psm::before { content: attr(data-pscrumb); display: block; font: 600 10px/1.3 system-ui, sans-serif; letter-spacing: .06em; color: #8a93a0; text-align: left; margin-bottom: 2px; }';
  document.head.appendChild(st);
  const w = document.createElement('div'); w.id = 'psrch'; const inp = document.createElement('input'); inp.type = 'text'; inp.placeholder = 'Search switches...'; inp.setAttribute('autocomplete', 'off'); inp.setAttribute('autocorrect', 'off'); inp.setAttribute('autocapitalize', 'off'); inp.spellcheck = false; inp.setAttribute('enterkeyhint', 'search');
  const n = document.createElement('span'); n.className = 'psn'; const x = document.createElement('button'); x.className = 'psx'; x.textContent = '✕'; x.setAttribute('aria-label', 'clear search');
  x.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); inp.value = ''; psrchRun(); });
  for (const ev of ['keydown', 'keyup', 'keypress']) inp.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter') inp.blur(); if (ev === 'keydown' && e.key === 'Escape') { inp.value = ''; psrchRun(); } });   /* typing never drives her (the game's keys) */
  for (const ev of ['pointerdown', 'touchstart', 'touchend', 'mousedown']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', psrchRun); inp.addEventListener('focus', () => setTimeout(psrchKb, 50)); inp.addEventListener('blur', () => setTimeout(psrchKb, 50));
  if (window.visualViewport) { visualViewport.addEventListener('resize', psrchKb); visualViewport.addEventListener('scroll', psrchKb); }
  w.append(inp, n, x); box.insertBefore(w, box.firstChild); PSRCH.el = w; PSRCH.inp = inp; PSRCH.n = n; PSRCH.x = x; inp.value = PSRCH.q; x.style.visibility = PSRCH.q ? 'visible' : 'hidden'; return true; }
setInterval(() => { if (!psrchInit()) return; const on = PSEC.box.classList.contains('on'); if (on && !PSRCH.open) { PSRCH.idx = null; psrchIndex(); if (PSRCH.inp.value.trim()) psrchRun(); } PSRCH.open = on; }, 300);
// ---------------------------------------------------------------- THE LOOT LCR (his models/powerups/crate.glb -> tools/crate_prep.py -> crate_1k.glb: the 2K texture at 1K).
// His design: guns + power-ups no longer lie around loose -- they sit INSIDE crates. OPEN: walk up, HOLD (the equip hold: the right thumb down + still / G /
// gamepad X, LCR.holdT) -> she KICKS it (a leg flick on her bones), it SHAKES, the LID (a child of the body, its pivot on the hinge) swings open, and the
// item RISES out of it as a HOLOGRAM of itself (one shared scanline material, cyan -> magenta, flicker, the drop's own slow spin; pre-warmed at boot) and
// hovers over the open crate; the normal pickup takes it (a gun: the equip hold / slide; a power-up: walk into it). BREAK: a crate is a PROP (09
// smashProp): shots / melee / blasts BLOW IT APART -- the lid + body fly off as pieces (double-sided: the model's planes have no thickness) with debris, and
// the hologram item is there. Placed where the loose ones were: the start guns (05g LOAD.start), the gun beacons (05k gbSpawn), + a few power-up crates
// round the start; seated on the ground under them (groundUnder). Perf: CRATES ON / OFF. Debug: JAX.bbx.crate*.
const LCR = { on: LS('santa.crates', '1', v => v === '0' || v === '1') === '1', k: 1.25, holdT: .35, reach: 1.9, list: [], tpl: null, loading: false, holo: null, hold: 0, kick: null, nPow: 4 };
function lcrLoad() { if (LCR.tpl || LCR.loading || typeof gltfLoader === 'undefined') return; LCR.loading = true;
  gltfLoader.load('models/powerups/crate_1k.glb', g => { const root = g.scene; let lid = null, body = null; root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.side = THREE.DoubleSide; } if (o.name === 'top') lid = o; if (o.name === 'bottom') body = o; });
    LCR.tpl = root; LCR.lidName = lid ? lid.name : null; const w = root.clone(); w.position.set(0, -60, 0); scene.add(w); /* warmAll compiles it */ LCR.warm = w; }, undefined, e => { console.warn('crate', e); LCR.loading = false; }); }
function lcrHolo() { if (LCR.holo) return LCR.holo; LCR.holo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: PRX.t, uHa: { value: new THREE.Vector3(.2, .95, 1) }, uHb: { value: new THREE.Vector3(1, .25, .85) } },
    vertexShader: 'varying vec3 vW; varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; uniform vec3 uHa, uHb; varying vec3 vW; varying vec3 vN; varying vec3 vV;
      void main(){ float fr = pow(1. - abs(dot(normalize(vN), vV)), 2.); float sl = .55 + .45 * smoothstep(.35, .5, abs(fract(vW.y * 22. - uT * 1.6) - .5)); float fl = .85 + .15 * sin(uT * 37. + vW.y * 3.) * sin(uT * 13.);
        vec3 c = mix(uHa, uHb, clamp(fract(vW.y * .7 + uT * .15) * 1.2, 0., 1.)); gl_FragColor = vec4(c * (.75 + fr * 1.1), min(1., (.55 + fr * .7) * sl * fl)); }` });
  const w = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .2), LCR.holo); w.position.set(0, -60, 0); scene.add(w); /* pre-warmed: warmAll compiles it at boot */ return LCR.holo; }
function lcrAt(x, z, item, yHint = 20) { if (!LCR.tpl) return null; const y = groundUnder(x, z, yHint), g = LCR.tpl.clone(true); g.scale.setScalar(LCR.k); g.position.set(x, y, z); g.rotation.y = rand(0, 6.283);
  const mats = []; g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); mats.push(o.material); } }); scene.add(g); let lid = null; g.traverse(o => { if (o.name === 'top') lid = o; });
  const hw = .5 * LCR.k, st = { min: new THREE.Vector3(x - hw, y, z - hw), max: new THREE.Vector3(x + hw, y + .27 * LCR.k, z + hw), m: null, surf: 'wood' }; STATIC.push(st);
  const C = { g, lid, mats, item, st, x, y, z, state: 'closed', t: 0, D: null, hp: 2, id: 'crate', alive: true, c: new THREE.Vector3(x, y + .2, z), home: g.position.clone(), lcrate: true }; C.g0 = g; PROPS.push(C); LCR.list.push(C); return C; }
function lcrRemove(C) { scene.remove(C.g); const i = PROPS.indexOf(C); if (i >= 0) PROPS.splice(i, 1); const j = STATIC.indexOf(C.st); if (j >= 0) STATIC.splice(j, 1); const k = LCR.list.indexOf(C); if (k >= 0) LCR.list.splice(k, 1); for (const p of C.pieces || []) scene.remove(p.m); }
function lcrItem(C) { if (C.D) return; const it = C.item || {}; let D = null; const p = new THREE.Vector3(C.x, C.y + .1, C.z);
  try { if (it.weapon) D = worldGun(it.weapon, p); else if (it.power) D = lootDrop('power', p, it.power); } catch (e) { console.warn('crate item', e); }
  if (!D) return; C.D = D; D.v.set(0, 0, 0); D.rest = true; D.hold = true; D.floor = C.y + .05; D.spin = 1.1; D.crate = C; C.rise = 0; const H = lcrHolo();
  D.m.traverse(o => { if (o.isMesh && o.material && !o.userData.holoMat0) { o.userData.holoMat0 = o.material; o.material = H; } }); D.m.scale.multiplyScalar(1.5); D.holoK = 1.5; C.holoOn = true; }
function lcrHoloOff(D) { if (!D || !D.m) return; D.m.traverse(o => { if (o.userData.holoMat0) { o.material = o.userData.holoMat0; delete o.userData.holoMat0; } }); if (D.holoK) { D.m.scale.multiplyScalar(1 / D.holoK); D.holoK = 0; } }
function lcrOpen(C) { if (!C || C.state !== 'closed') return; C.state = 'kick'; C.t = 0; C.alive = false; /* opened: no longer a breakable */ const P = player; P.yaw = Math.atan2(C.x - P.pos.x, C.z - P.pos.z); LCR.kick = { t: 0, C }; sfxSet('ui', .35, .7, .8); }
function lcrBreak(C, push) { if (!C || C.state === 'broken') return; C.state = 'broken'; C.alive = false; C.t = 0; const j = STATIC.indexOf(C.st); if (j >= 0) STATIC.splice(j, 1);
  C.g.visible = false; C.pieces = []; const pv = push ? push.clone().setY(0) : new THREE.Vector3();
  /* the pieces: the lid + the body, each a double-sided copy flying off with a tumble (the planes have no thickness: DoubleSide keeps them solid from behind) */
  for (const src of [C.lid, C.g]) { if (!src) continue; const m = src === C.g ? LCR.tpl.children.find(o => o.name === 'bottom') : src; if (!m) continue; const piece = (src === C.g ? m : src).clone(false); piece.children.length = 0; if (!piece.isMesh) continue;
    piece.material = C.mats[0]; const wp = new THREE.Vector3(), wq = new THREE.Quaternion(); (src === C.g ? C.g : src).getWorldPosition(wp); (src === C.g ? C.g : src).getWorldQuaternion(wq); piece.position.copy(wp); piece.quaternion.copy(wq); piece.scale.setScalar(LCR.k); scene.add(piece);
    C.pieces.push({ m: piece, v: new THREE.Vector3(pv.x * 1.5 + rand(-2.5, 2.5), rand(4, 7), pv.z * 1.5 + rand(-2.5, 2.5)), w: new THREE.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)), t: 0 }); }
  for (let q = 0; q < 18; q++) spawnDebris(C.x + rand(-.5, .5), C.y + rand(.05, .35), C.z + rand(-.5, .5), pv.x * 2 + rand(-4, 4), rand(3, 8), pv.z * 2 + rand(-4, 4), pickOf(Math.random, [0x3a3f4a, 0x23272f, 0xd0a040, 0x6a7080]), rand(.06, .16), rand(2, 3.5), 12);
  for (let q = 0; q < 4; q++) puff(C.c.clone(), new THREE.Vector3(rand(-2, 2), rand(.5, 2.5), rand(-2, 2)), rand(.5, .8), .2, .8, facH(0xd8c4a0), facH(0x8a7a5a), false, .5, 2);
  sfxSet('imp_wood', .8, .7, .85); sfxSet('clang', .4, .8, .9); shk('misc', .1); lcrItem(C); }
setTimeout(() => {
  if (typeof smashProp === 'function') smashProp = (sp => function (R, push, fall) { if (R && R.lcrate) { if (R.state === 'closed') lcrBreak(R, push); return; } return sp.apply(this, arguments); })(smashProp);
  if (typeof loadTick === 'function') loadTick = (lt => function () { try { if (LCR.on && !LOAD.placed && !selecting && model && LCR.tpl) { LOAD.placed = true; const cx = 0, cz = -37 + (typeof SLICE !== 'undefined' ? SLICE.dz : 0);
        for (const [g, x, z] of LOAD.start) lcrAt(cx + (x - cx) * 1.7, cz + (z - cz) * 1.7, { weapon: g });
        const pw = Object.keys(PWD).filter(q => !PWD[q].drone); for (let i = 0; i < LCR.nPow; i++) { const a = i / LCR.nPow * 6.283 + .4, r = 7.5; lcrAt(cx + Math.sin(a) * r, cz + Math.cos(a) * r, { power: pickOf(Math.random, pw) }); } } } catch (e) { console.warn('crates', e); } return lt.apply(this, arguments); })(loadTick);
  if (typeof gbSpawn === 'function') gbSpawn = (gs => function (B) { if (!LCR.on || !LCR.tpl) return gs.apply(this, arguments); try { if (B.crate) lcrRemove(B.crate); B.crate = lcrAt(B.p.x, B.p.z, { weapon: B.gun, beacon: B }, B.p.y + 2); B.D = null; B.t = 0; if (!B.crate) return gs.apply(this, arguments); } catch (e) { return gs.apply(this, arguments); } })(gbSpawn);
}, 0);
const _lcA = new THREE.Vector3(), _lcQ = new THREE.Quaternion(), _lcW = new THREE.Quaternion();
function lcrKickPose(k) { if (!model || !charId || !RECS[charId]) return; const rc = RECS[charId]; if (!rc.ckB) { rc.ckB = {}; rc.scene.traverse(o => { if (!o.isBone) return; for (const n of ['RightUpLeg', 'RightLeg']) if (!rc.ckB[n] && o.name.endsWith(n)) rc.ckB[n] = o; }); }
  const P = player, right = _lcA.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); /* her right: the hip's pitch axis */
  const rot = (b, ang) => { if (!b) return; _lcQ.setFromAxisAngle(right, ang); b.getWorldQuaternion(_lcW); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_lcQ.multiply(_lcW))); b.updateMatrixWorld(true); };
  const up = Math.sin(Math.min(1, k) * Math.PI); rot(rc.ckB.RightUpLeg, -1.25 * up); rot(rc.ckB.RightLeg, .9 * Math.max(0, 1 - k * 2.2) * up); }
// LOOT FALLS (his, Dec 12: "crates stacked on crates -- shoot the bottom one and the gun just floats"): a crate (closed / open / broken) re-checks what holds
// it a few times a second (groundUnder from just under its own top, so it never stands on itself); support gone -> it FALLS with gravity, a small bounce, and
// settles. Its hologram item hangs off C.y (lcrTick), so it falls with it and hovers again at the new height; a crate stacked on it follows on its next check.
// Loose drops already do this (05g lootTick re-check, build 518). Perf: LOOT FALLS ON / OFF. Debug: JAX.bbx.LFALL.
const LFALL = { on: LS('santa.lootfall', '1', v => v === '0' || v === '1') === '1', g: 18, bounce: .28, chk: .12, n: 0 };
function lcrSettle(C, dt) { if (!LFALL.on || C.state === 'kick' || C.state === 'opening') return;
  if (!C.fall) { if ((C.sChk = (C.sChk ?? Math.random() * LFALL.chk) - dt) > 0) return; C.sChk = LFALL.chk; if (groundUnder(C.x, C.z, C.y - .26) >= C.y - .04) return; C.fall = { vy: 0 }; LFALL.n++; }
  const F = C.fall; F.vy -= LFALL.g * Math.min(dt, .05); let y = C.y + F.vy * Math.min(dt, .05); const f = groundUnder(C.x, C.z, C.y - .26);
  if (y <= f) { y = f; if (F.vy < -3) { F.vy = -F.vy * LFALL.bounce; sfxSet('imp_wood', .25, 1.1, 1.3); } else C.fall = null; }
  const dy = y - C.y; if (!dy) return; C.y = y; C.g.position.y += dy; C.st.min.y += dy; C.st.max.y += dy; C.c.y += dy; if (C.home) C.home.y += dy; }
function lcrTick(dt) { if (!LCR.on) { for (const C of LCR.list.slice()) lcrRemove(C); return; } lcrLoad(); lcrHolo(); if (!LCR.tpl || selecting) return;
  const P = player; let near = null, nd = LCR.reach;
  for (const C of LCR.list) { C.t += dt; const d = Math.hypot(C.x - P.pos.x, C.z - P.pos.z);
    if (C.state === 'closed' && d < nd && Math.abs(P.pos.y - C.y) < 1.4) { near = C; nd = d; }
    for (const m of C.mats) { const e = C === near ? .25 + .2 * Math.sin(clock * 8) : 0; if (m.emissive && Math.abs(m.emissive.r - e) > .01) m.emissive.setRGB(e, e * .8, e * .2); }
    if (C.state === 'kick' && C.t > .16) { C.state = 'opening'; C.t = 0; sfxSet('clang', .5, .9, 1); sfxSet('imp_wood', .4, 1.1, 1.2); }
    if (C.state === 'opening') { const sh = Math.max(0, 1 - C.t / .3); C.g.position.set(C.x + Math.sin(C.t * 90) * .03 * sh, C.y + Math.abs(Math.sin(C.t * 70)) * .02 * sh, C.z + Math.cos(C.t * 83) * .03 * sh);
      const u = Math.min(1, Math.max(0, (C.t - .1) / .45)), e = 1 - Math.pow(1 - u, 3); if (C.lid) C.lid.rotation.x = -(1.95 + .18 * Math.sin(u * Math.PI)) * e;
      if (C.t > .25 && !C.D) { lcrItem(C); sfxSet('powerup', .25, 1.3, 1.4); } if (C.t > .8) { C.state = 'open'; C.g.position.set(C.x, C.y, C.z); } }
    if (C.state === 'broken' && C.pieces) for (const p of C.pieces) { p.t += dt; p.v.y -= 18 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.w.x * dt; p.m.rotation.y += p.w.y * dt; p.m.rotation.z += p.w.z * dt;
      const f = groundUnder(p.m.position.x, p.m.position.z, p.m.position.y + .5); if (p.m.position.y < f + .05) { p.m.position.y = f + .05; p.v.multiplyScalar(.4); p.v.y = Math.abs(p.v.y) * .3; p.w.multiplyScalar(.5); } if (p.t > 4) p.m.scale.setScalar(Math.max(.001, LCR.k * (1 - (p.t - 4) / 1))); }
    lcrSettle(C, dt); /* LOOT FALLS: its support gone -> it drops (and its item with it) */
    /* the hologram item rises out of it, then hovers over the open crate (a beacon's gun is handed back to its beacon once up) */
    if (C.D) { const D = C.D; if (!drops.includes(D)) { lcrHoloOff(D); C.D = null; C.taken = true; } else { C.rise = Math.min(1, (C.rise || 0) + dt / .7); const e = 1 - Math.pow(1 - C.rise, 3); D.rest = true; D.hold = true; D.floor = C.y + .05 + e * .95; D.m.position.x = C.x; D.m.position.z = C.z; if (D.pull) lcrHoloOff(D);
        if (C.rise >= 1 && C.item && C.item.beacon && !C.item.beacon.D) { C.item.beacon.D = D; } } }
    if ((C.taken || C.state === 'broken') && C.t > 20 && !C.D) { /* emptied: it fades away after a while */ lcrRemove(C); break; } }
  /* the open hold */ const R = pads.R, thumb = R.id !== null && !R.pend && R.trav < .35, held = !!near && !LCR.kick && (thumb || (typeof keys !== 'undefined' && keys.KeyG) || (typeof LOAD !== 'undefined' && LOAD.padHold));
  LCR.hold = held ? LCR.hold + dt : 0; LCR.near = near; if (LCR.hold >= LCR.holdT && near) { LCR.hold = 0; lcrOpen(near); }
  if (LCR.kick) { const K = LCR.kick; K.t += dt; lcrKickPose(K.t / .38); if (K.t > .38) LCR.kick = null; } }
// ---- PICKUP LOOK (his: 'the hologram of the gun I like, but this hologram BOX around them that's always been there, I don't love it -- just the gun
// floating, maybe a little beam up from the ground, more like a cone, or just some particles'). The gun beacons' holo plinth (05k: base ring + laser lines +
// wireframe CAGE + scan plane, instanced) is hidden; in its place, per live beacon: a soft light CONE (narrow at the floor, opening up to hip height,
// fading out at its top, a slow scanline climbing it, brighter at its rim -- tinted by the gun's TIER colour, 05k GB.tierCol) + a few small rising
// streaks inside it. No ground disc. Cheap: two InstancedMeshes, one material each, all the motion in the shaders (pre-warmed). The long sky column
// (05k 'sky', the far-off marker of the rare guns) is kept. Perf: PICKUP LOOK CONE / PARTICLES ONLY / OLD BOX.
const PKL = { mode: (() => { try { const v = localStorage.getItem('santa.pkl'); return ['FAIRY', 'CONE', 'PARTICLES', 'OLD'].includes(v) ? v : 'FAIRY'; } catch (e) { return 'FAIRY'; } })(), N: 96, P: 8, cone: null, dots: null, uT: { value: 0 } };
function pklBuild() { if (PKL.cone) return;
  const cg = new THREE.CylinderGeometry(.62, .06, 1.75, 22, 1, true).translate(0, .875, 0); cg.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(PKL.N * 3), 3));
  const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: PKL.uT },
    vertexShader: 'attribute vec3 aC; varying vec3 vC; varying float vY; varying float vR; void main(){ vC = aC; vY = uv.y; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * normal); vR = 1. - abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vC; varying float vY; varying float vR;
      void main(){ float y = vY; float fade = smoothstep(0., .08, y) * pow(1. - y, 1.7); float scan = .55 + .45 * smoothstep(.75, 1., fract(y * 6. - uT * .45)); float rim = .25 + .75 * pow(vR, 1.6);
        gl_FragColor = vec4(vC * (.9 + scan * .5), fade * scan * rim * .55); }` });
  PKL.cone = new THREE.InstancedMesh(cg, cm, PKL.N); PKL.cone.count = 1; PKL.cone.frustumCulled = false; PKL.cone.renderOrder = 3; scene.add(PKL.cone);
  const NP = PKL.N * PKL.P, dg = new THREE.PlaneGeometry(.022, .12); dg.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4)); dg.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(NP * 3), 3));
  const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: PKL.uT },
    vertexShader: `uniform float uT; attribute vec4 aP; attribute vec3 aC; varying vec3 vC; varying float vA; varying vec2 vUv;
      void main(){ float t = fract(uT * (.28 + fract(aP.w * 7.3) * .2) + aP.w); float a = aP.w * 6.2832 + t * 1.4; float r = .05 + t * (.18 + fract(aP.w * 3.1) * .22);
        vec3 w = aP.xyz + vec3(cos(a) * r, .05 + t * 1.45, sin(a) * r); vec4 mv = viewMatrix * vec4(w, 1.); mv.xy += position.xy * (1. - t * .4); vC = aC; vA = sin(3.14159 * t); vUv = uv; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying vec3 vC; varying float vA; varying vec2 vUv; void main(){ float e = 1. - abs(vUv.x - .5) * 2.; gl_FragColor = vec4(vC * 1.6, vA * e * .8); }' });
  PKL.dots = new THREE.InstancedMesh(dg, dm, NP); PKL.dots.count = 1; PKL.dots.frustumCulled = false; PKL.dots.renderOrder = 3; scene.add(PKL.dots); }
const _pklM = new THREE.Matrix4(), _pklV = new THREE.Vector3(), _pklQ = new THREE.Quaternion(), _pklS = new THREE.Vector3();
function pklTick(dt) { pklBuild(); PKL.uT.value += dt; if (typeof GB === 'undefined' || !GB.holo || PKL.mode === 'OLD' || GB.plinth !== 'holo') { PKL.cone.count = 0; PKL.dots.count = 0; return; }
  for (const k of PKL.mode === 'FAIRY' ? ['lines', 'cage', 'plane'] : ['base', 'lines', 'cage', 'plane']) if (GB.holo[k]) GB.holo[k].count = 0; /* the box / cage / laser plinth: gone */
  if (PKL.mode === 'FAIRY') { PKL.cone.count = 0; PKL.dots.count = 0; return; }   /* (Dec 24) the default: only the ring of fairy lights (05k 'base') and the soft beam of the rare ones */
  const cam = camera.position, camF = _pklV.set(0, 0, -1).applyQuaternion(camera.quaternion), fx = camF.x, fz = camF.z; let n = 0, m = 0; const C = PKL.cone.geometry.attributes.aC, A = PKL.dots.geometry.attributes.aP, D = PKL.dots.geometry.attributes.aC;
  for (const B of GB.list) { if (!B.D || n >= PKL.N) continue; const vx = B.p.x - cam.x, vz = B.p.z - cam.z; if (Math.hypot(vx, vz) > GB.sleep || vx * fx + vz * fz < -3) continue;
    const col = GB.tierCol[GB.tier[B.gun] || 0] || [.4, 1.6, 1.8], k = .8;
    if (PKL.mode === 'CONE') { _pklM.compose(B.p, _pklQ.identity(), _pklS.set(1, (GB.hip + .55) / 1.75, 1)); PKL.cone.setMatrixAt(n, _pklM); C.setXYZ(n, col[0] * k, col[1] * k, col[2] * k); }
    for (let i = 0; i < PKL.P; i++, m++) { A.setXYZW(m, B.p.x, B.p.y, B.p.z, ((B.spin || 0) * .013 + i / PKL.P + (B.p.x * .17 % 1)) % 1); D.setXYZ(m, col[0], col[1], col[2]); } n++; }
  PKL.cone.count = PKL.mode === 'CONE' ? n : 0; PKL.dots.count = m; if (n) { upN(PKL.cone.instanceMatrix, n); upN(C, n); } if (m) { upN(A, m); upN(D, m); } }
// ---- CANVAS FILL, v2 (his: the home-screen app launches three ways -- a bar at the BOTTOM, a bar at the TOP, or truly full screen; he wants full every time).
// The launch-time size race: 00 rszApply sized the canvas from innerWidth / innerHeight, which iOS can report before the standalone window is final (minus
// the status-bar strip or the home-indicator strip). In a HOME-SCREEN app now:
//  * the main canvas is laid out by CSS, never from an early innerHeight: position fixed, left / top 0, 100vw x 100lvh (the physical screen), !important
//    over the renderer's inline px; the HUD keeps its safe-area insets for its buttons only, never for the canvas;
//  * the renderer + camera are sized from the canvas's OWN measured box (clientWidth / clientHeight, or the lvh probe / visualViewport if larger),
//    re-measured on load, pageshow, visibilitychange -> visible, resize, orientationchange, every 250 ms for the first 3 s, then twice a second;
//    00 rszApply is routed through the same measure (no fight);
//  * the TOP case: any scroll offset is zeroed (scrollTo 0, 0) and the canvas's top is pinned to 0.
// Browser tabs keep the old behaviour. Perf DEBUG: CANVAS FILL ON / OFF + a line with the TOP and BOTTOM gaps.
const FILL = { on: true, n: 0, probe: null, t0: performance.now(), sa: (() => { try { return !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches); } catch (e) { return false; } })() };
function fillCss(on) { if (!FILL.st) { FILL.st = document.createElement('style'); FILL.st.textContent = 'canvas.maincv.fillsa { position: fixed !important; left: 0 !important; top: 0 !important; width: 100vw !important; height: 100vh !important; height: 100lvh !important; margin: 0 !important; }'; document.head.appendChild(FILL.st); }
  try { renderer.domElement.classList.add('maincv'); renderer.domElement.classList.toggle('fillsa', !!on); } catch (e) {} }
function fillCheck(force) { try { if (!FILL.probe) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100vh;height:100lvh;visibility:hidden;pointer-events:none'; document.body.appendChild(d); FILL.probe = d; }
  const on = FILL.on && FILL.sa; fillCss(on); const cv = renderer.domElement, lvh = Math.round(FILL.probe.getBoundingClientRect().height), vv = window.visualViewport;
  if (on && (scrollX || scrollY)) scrollTo(0, 0);
  const A = window.__APPFIT || {}, r = cv.getBoundingClientRect(), scrH = Math.max(lvh, innerHeight, vv ? Math.round(vv.height + vv.offsetTop) : 0, A.on ? A.H : 0), top = Math.round(r.top), bot = Math.round(scrH - r.bottom);
  FILL.info = 'canvas ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' at y ' + top + ' · gap top ' + top + ' / bottom ' + bot + ' px · innerH ' + innerHeight + ' · screen ' + screen.width + 'x' + screen.height + ' · vvH ' + (vv ? Math.round(vv.height) : '-') + ' · lvh ' + lvh + ' · env top ' + SAFE.t + ' / bottom ' + SAFE.b + ' · appH ' + (A.on ? A.H : 'off') + ' (fits ' + (A.n || 0) + ') · ' + (FILL.sa ? 'home-screen' : 'browser') + ' · resizes ' + FILL.n;
  if (!on) return;
  const W = A.on ? A.W : (Math.max(cv.clientWidth, Math.round(vv ? vv.width : 0)) || innerWidth), H = A.on ? A.H : Math.max(cv.clientHeight, lvh, innerHeight);
  const pr = renderer.getPixelRatio(), bw = Math.round(W * pr), bh = Math.round(H * pr);
  if (force || Math.abs(cv.width - bw) > 2 || Math.abs(cv.height - bh) > 2 || Math.abs(camera.aspect - W / H) > .002) { renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); if (typeof RSZ !== 'undefined') { RSZ.w = innerWidth; RSZ.h = innerHeight; } FILL.n++; } } catch (e) {} }
{ const kick = () => { fillCheck(); setTimeout(fillCheck, 120); setTimeout(fillCheck, 400); };
  for (const ev of ['load', 'pageshow', 'resize', 'orientationchange']) addEventListener(ev, kick); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(); });
  const fast = setInterval(() => { fillCheck(); if (performance.now() - FILL.t0 > 3000) clearInterval(fast); }, 250); setInterval(fillCheck, 500); }
setTimeout(() => { if (typeof rszApply === 'function') rszApply = (ra => function () { if (FILL.on && FILL.sa) { fillCheck(true); return; } return ra.apply(this, arguments); })(rszApply); }, 0);
/* every renderer.setSize caller (00 boot, the dynamic resolution 10 / 08 / 12f: setSize(innerWidth, innerHeight)) gets the app's real size while APP FILL is on
   -- they fed the short innerHeight back in and the check thrashed (114 resizes in the test) */
try { if (!renderer._fillW) { const rs = renderer.setSize.bind(renderer); renderer._fillW = true; renderer.setSize = function (w, h, u) { const A = window.__APPFIT; if (FILL.on && A && A.on) { w = A.W; h = A.H; if (typeof camera !== 'undefined' && Math.abs(camera.aspect - w / h) > .002) { camera.aspect = w / h; camera.updateProjectionMatrix(); } } return rs(w, h, u); }; } } catch (e) {}
addEventListener('resize', () => { const A = window.__APPFIT; if (FILL.on && A && A.on) { camera.aspect = A.W / A.H; camera.updateProjectionMatrix(); } }); /* after 00's own resize listener set it from innerHeight */
/* camera.setViewOffset(innerWidth, innerHeight, ...) (the title framing 10, the lens shift 10, the cine 08c) re-sets the camera's ASPECT from the full size it is
   given (three.js): fed the short innerHeight every frame, it undid the fill -- scaled to the app's real size while APP FILL is on */
try { if (!camera._fillV) { const sv = camera.setViewOffset.bind(camera); camera._fillV = true; camera.setViewOffset = function (fw, fh, x, y, w, h) { const A = window.__APPFIT; if (FILL.on && A && A.on && fw > 0 && fh > 0) { const kx = A.W / fw, ky = A.H / fh; return sv(A.W, A.H, x * kx, y * ky, w * kx, h * ky); } return sv(fw, fh, x, y, w, h); }; } } catch (e) {}
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CANVAS FILL: ' + (FILL.on ? 'ON (home-screen app: the canvas = the whole physical screen)' : 'OFF (sized from innerWidth / innerHeight)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FILL.on = !FILL.on; l(); fillCheck(true); if (!FILL.on && typeof rszApply === 'function') { try { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } catch (er) {} } }); perfRow('DEBUG', b); const d = document.createElement('div'); d.style.cssText = 'font-size:11px;color:#2ff;padding:2px 0'; perfRow('DEBUG', d); setInterval(() => { d.textContent = FILL.info || ''; }, 1000); }, 0);
/* (SANTA b111) the per-frame tick of this part, cut down to the general calls (the boombox / vehicle cube / revolver ticks went with them).
   10_update still calls it by its old name. */
function boomboxTick(dt) { try { thfTick(); thsTick(); } catch (e) {} try { pezTick(); } catch (e) { if (!PEZ.err) { PEZ.err = 1; console.warn('pez', e); } } airAngTick(); wcapTick(); wprofTick(); WIDLE.fr++; try { pklTick(dt); } catch (e) { if (!PKL.err) { PKL.err = 1; console.warn('pickup look', e); } } try { lcrTick(dt); } catch (e) { if (!LCR.err) { LCR.err = 1; console.warn('crate', e); } } try { wchTick(dt); } catch (e) { if (!WCH.err) { WCH.err = 1; console.warn('wch', e); } } try { prxTick(dt); } catch (e) { if (!PRX.err) { PRX.err = 1; console.warn('prx', e); } } try { ngripTick(); } catch (e) { if (!NGRIP.err) { NGRIP.err = 1; console.warn('grip', e); } } try { wpairTick(); } catch (e) { if (!WPAIR.err) { WPAIR.err = 1; console.warn('wpair', e); } } }
setTimeout(() => { if (typeof perfRow !== 'function') return;
  const sw = (lbl, get, set) => { const b = document.createElement('button'), lb = () => b.textContent = lbl + ' ' + get(); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(); lb(); }); perfRow('MISC', b); };
  { const row = (lab, get, set) => { const b = document.createElement('button'), l = () => b.textContent = lab + ': ' + get(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(); l(); }); perfRow('PLAYER & MOVES', b); };
    row('THROW STYLE', () => THS.on ? 'FOOTBALL (pull back = aim, her wind-up + throw)' : 'SLING PROP (the fork + band, push = the old stick)', () => { THS.on = !THS.on; try { localStorage.setItem('santa.thstyle', THS.on ? 'football' : 'sling'); } catch (er) {} });
    row('NADE FLIGHT EXACT', () => NADE_EXACT.on ? 'ON (the true parabola at any frame rate: lands on the ring)' : 'OFF (old Euler: sags short at low fps)', () => { NADE_EXACT.on = !NADE_EXACT.on; try { localStorage.setItem('santa.nadeexact', NADE_EXACT.on ? '1' : '0'); } catch (er) {} });
    row('THROW ARC FROM', () => ({ HEAD: 'HEAD (the shown arc starts .3 m in front of her head, centred; the grenade still leaves her hand, same apex + landing)', HIPS: 'HIPS (the shown arc starts at her centre; the grenade still leaves her hand, same apex + landing)', CHEST: 'CHEST (starts at her chest)', HAND: 'HAND (old: from the grenade in her hand)' })[THARC.from], () => { const V = ['HEAD', 'HIPS', 'CHEST', 'HAND']; THARC.from = V[(V.indexOf(THARC.from) + 1) % 3]; try { localStorage.setItem('santa.tharc', THARC.from); } catch (er) {} });
    row('THROW GUIDE', () => ({ START: 'START+RING (the first stretch of the arc + the landing ring)', LINE: 'LINE (a short arrow from her hand)', ARC: 'ARC (the full trajectory)' })[THS.guide], () => { const V = ['START', 'LINE', 'ARC']; THS.guide = V[(V.indexOf(THS.guide) + 1) % 3]; try { localStorage.setItem('santa.thguide2', THS.guide); } catch (er) {} });
    row('THROW AIM (in the air)', () => THS.aim === 'SLINGSHOT' ? 'SLINGSHOT (pull UP = straight down)' : 'DIRECT (drag DOWN = down)', () => { THS.aim = THS.aim === 'SLINGSHOT' ? 'DIRECT' : 'SLINGSHOT'; try { localStorage.setItem('santa.thaim', THS.aim); } catch (er) {} });
    row('AIR THROW AIM', () => AIRANG.on ? 'ANGLE (in the air the drag sets the launch angle: neutral = straight out, up = up)' : 'GROUND POINT (the old lob at a point on the ground)', () => { AIRANG.on = !AIRANG.on; try { localStorage.setItem('santa.airang', AIRANG.on ? 'ANGLE' : 'GROUND'); } catch (er) {} });
    row('THROW LOFT (ground pull throws)', () => 'x' + THS.lift.toFixed(2) + ' (apex x' + (THS.lift * THS.lift).toFixed(2) + ' of the flat sling)', () => { const V = [1, 1.15, 1.25, 1.4, 1.6, 1.8]; THS.lift = V[(V.indexOf(THS.lift) + 1) % V.length]; try { localStorage.setItem('santa.thlift', String(THS.lift)); } catch (er) {} });
    row('AIR THROW CAM HAND-BACK', () => THS.camBack ? 'ON (the view comes back when the drop aim ends)' : 'OFF', () => { THS.camBack = !THS.camBack; try { localStorage.setItem('santa.thcam', THS.camBack ? '1' : '0'); } catch (er) {} });
    row('STICK THROW POINTER', () => THS.pointer ? 'ON (the dashed line on the bomb stick)' : 'OFF', () => { THS.pointer = !THS.pointer; try { localStorage.setItem('santa.thpointer', THS.pointer ? '1' : '0'); } catch (er) {} });
    row('GRENADE COOK (slingshot)', () => SCOOK.on ? 'ON (the fuse starts at the pull-back, the rest carries into the throw)' : 'OFF (the fuse starts at the release)', () => { SCOOK.on = !SCOOK.on; try { localStorage.setItem('santa.scook', SCOOK.on ? '1' : '0'); } catch (er) {} });
    row('PICKUP LOOK', () => ({ FAIRY: 'FAIRY LIGHTS (a ring of bulbs on the snow)', CONE: 'CONE (a light cone + rising streaks, no box)', PARTICLES: 'PARTICLES ONLY (no box, no cone)', OLD: 'OLD BOX (the holo cage + lasers)' })[PKL.mode], () => { const V = ['FAIRY', 'CONE', 'PARTICLES', 'OLD']; PKL.mode = V[(V.indexOf(PKL.mode) + 1) % 4]; try { localStorage.setItem('santa.pkl', PKL.mode); } catch (er) {} });
    row('LOOT FALLS', () => LFALL.on ? 'ON (a crate / its item falls + settles when what holds it breaks)' : 'OFF (stays where it was)', () => { LFALL.on = !LFALL.on; try { localStorage.setItem('santa.lootfall', LFALL.on ? '1' : '0'); } catch (er) {} });
    row('CRATES', () => LCR.on ? 'ON (guns + power-ups in loot crates: hold to kick open, or blow them apart)' : 'OFF (loose pickups)', () => { LCR.on = !LCR.on; try { localStorage.setItem('santa.crates', LCR.on ? '1' : '0'); } catch (er) {} });
    row('PERFECT RELOAD FX', () => PRX.on ? 'ON (cyan-shelled tracers + the grid warp while the boost lasts)' : 'OFF', () => { PRX.on = !PRX.on; try { localStorage.setItem('santa.prfx', PRX.on ? '1' : '0'); } catch (er) {} });
    row('WEAPON WARP CHARACTER', () => WCH.on ? 'ON (each gun its own warp colour + wake: rifle slices, uzi buzzes, minigun thumps, shotgun wide rings)' : 'OFF', () => { WCH.on = !WCH.on; try { localStorage.setItem('santa.wch', WCH.on ? '1' : '0'); } catch (er) {} });
    row('WARP IDLE SKIP', () => WIDLE.on ? 'ON (no step / rebuild / upload while settled; 30 Hz on phones)' : 'OFF (the old path)', () => { WIDLE.on = !WIDLE.on; try { localStorage.setItem('santa.widle', WIDLE.on ? '1' : '0'); } catch (er) {} });
    row('WARP CAP', () => WCAP.on ? 'ON (sheet nodes <= ' + WCAP.y + ' m tall / ' + WCAP.xz + ' m sideways, ' + WCAP.kicks + ' kicks a frame)' : 'OFF (uncapped: can spike)', () => { WCAP.on = !WCAP.on; try { localStorage.setItem('santa.wcap', WCAP.on ? '1' : '0'); } catch (er) {} });
    row('BOOST LOUD', () => PRXL.on ? 'ON (bigger rounds, magenta muzzle flash + hit bursts, a thump, the weapon button pulses)' : 'OFF (1446)', () => { PRXL.on = !PRXL.on; try { localStorage.setItem('santa.prxl', PRXL.on ? '1' : '0'); } catch (er) {} });
    row('BOOST ROUND', () => PRX.style === 'FLAME' ? 'FLAME (a shaped core + a heat streak; the grid carves a flame arc)' : 'OUTLINE (1388: the outlined dart)', () => { PRX.style = PRX.style === 'FLAME' ? 'OUTLINE' : 'FLAME'; try { localStorage.setItem('santa.prxst', PRX.style); } catch (er) {} });
    row('PRX COLOUR', () => PRX.colK + (PRX.colK === 'MAGENTA' ? ' (the PERFECT zone)' : ' (1380)'), () => { PRX.colK = PRX.colK === 'MAGENTA' ? 'CYAN' : 'MAGENTA'; try { localStorage.setItem('santa.prfxc', PRX.colK); } catch (er) {} if (PRX.mat) PRX.mat.uniforms.uC.value.setHex(PRX.col); });
    row('PRX WARP MODE (when GRID WARP is OFF)', () => PRX.mode, () => { const V = ['SHEET', 'REVEAL', 'MIX']; PRX.mode = V[(V.indexOf(PRX.mode) + 1) % 3]; try { localStorage.setItem('santa.prfxm', PRX.mode); } catch (er) {} });
    row('THROW POSE', () => THS.pose2 === 'COCKED' ? 'COCKED (pitcher load: chest ~30 deg back, elbow 90, forearm up, off arm pointing)' : THS.pose2 === 'QB' ? 'QB (1337: side-on chest, IK arms)' : 'OLD (1329 CLASSIC: the clip wind-up + the small twist)', () => { const L = ['COCKED', 'CLASSIC', 'QB']; THS.pose2 = L[(L.indexOf(THS.pose2) + 1) % 3]; try { localStorage.setItem('santa.thpose2', THS.pose2); } catch (er) {} });
    row('BALL NGRIP', () => NGRIP.on ? 'PALMED (on the palm, fingers round it)' : 'OLD (centred in the fist)', () => { NGRIP.on = !NGRIP.on; try { localStorage.setItem('santa.grip', NGRIP.on ? '1' : '0'); } catch (er) {} });
    row('GUIDE START OFFSET', () => THG.off.toFixed(1) + ' m ahead of the ball', () => { const V = [0, .3, .5, .7, 1]; THG.off = V[(V.indexOf(THG.off) + 1) % V.length]; try { localStorage.setItem('santa.thgoff', String(THG.off)); } catch (er) {} });
    row('GUIDE ARC LENGTH', () => Math.round(THG.frac * 100) + '% of the flight', () => { const V = [.2, .35, .5, .75]; THG.frac = V[(V.indexOf(THG.frac) + 1) % V.length]; try { localStorage.setItem('santa.thgfrac', String(THG.frac)); } catch (er) {} });
    row('FOOTBALL TWIST', () => THS.twist.toFixed(2) + ' rad', () => { const V = [.3, .55, .8, 1.05]; THS.twist = V[(V.indexOf(THS.twist) + 1) % V.length]; }); }
  sw('RELOAD BUTTON', () => !HCLR.low ? 'OLD (above the weapon pill)' : HCLR.near ? 'NEAR (beside the bomb, under the gun)' : 'LOW (1351: under the column, clear of the bomb ring)', () => { if (HCLR.low && HCLR.near) HCLR.near = false; else if (HCLR.low) HCLR.low = false; else { HCLR.low = true; HCLR.near = true; } try { localStorage.setItem('santa.arlow', HCLR.low ? '1' : '0'); localStorage.setItem('santa.arnear', HCLR.near ? '1' : '0'); } catch (er) {} try { arPlace(); } catch (er) {} });
  sw('HUD BUTTONS', () => WPAIR.on ? 'PAIRED (cookie-bite: the weapon + a bitten sub-weapon circle + the reload nested; tap the small one = swap)' : 'OLD (the weapon pill)', () => { WPAIR.on = !WPAIR.on; try { localStorage.setItem('santa.wpair', WPAIR.on ? 'paired' : 'old'); } catch (er) {} try { bombPlaced = ''; arPlace(); } catch (er) {} });
  sw('RELOAD BAR', () => ARSLIM.on ? 'SLIM (half as tall, .8 opacity, same width)' : 'OLD (16 px, solid)', () => { ARSLIM.on = !ARSLIM.on; try { localStorage.setItem('santa.arslim', ARSLIM.on ? '1' : '0'); } catch (er) {} arslimApply(); });
  sw('RELOAD BTN', () => RLB.on ? 'LOW (a full-size ring button in the gun\'s column, under the grenade; the ring fills as it reloads)' : 'OLD (the small capsule by the gun)', () => { RLB.on = !RLB.on; try { localStorage.setItem('santa.rlbtn', RLB.on ? 'LOW' : 'OLD'); } catch (er) {} try { const E = arEls(); E.btn.dataset.mag = ''; E.btn.style.left = E.btn.style.top = ''; if (!RLB.on) { E.btn.style.background = 'rgba(10,14,30,.4)'; E.btn.style.border = '1px solid rgba(255,255,255,.45)'; } arPlace(); } catch (er) {} });
  sw('INTERACT SPOT', () => ISPOT.on ? 'FIXED (every hold prompt -- talk, pick up, ride / fly -- at one thumb-rest spot, clear of the HUD buttons)' : 'FOLLOW THUMB (old: where the right thumb last touched)', () => { ISPOT.on = !ISPOT.on; ISPOT.t = 0; try { localStorage.setItem('santa.ispot', ISPOT.on ? 'FIXED' : 'FOLLOW'); } catch (er) {} });
  sw('BOTTOM BAR EDGE', () => HUDL.flush ? 'FLUSH (the tabs touch the screen\'s bottom edge)' : 'SAFE (1548: above the home-indicator strip)', () => { HUDL.flush = !HUDL.flush; try { localStorage.setItem('santa.dockflush', HUDL.flush ? '1' : '0'); } catch (er) {} });
  sw('BOTTOM DOCK', () => HUDL.dock ? 'ON (the core row as flat-bottomed tabs ON the bottom edge)' : 'OFF (round buttons, raised)', () => { HUDL.dock = !HUDL.dock; try { localStorage.setItem('santa.dock', HUDL.dock ? '1' : '0'); } catch (er) {} });
  sw('HUD LAYOUT', () => HUDL.core ? 'CORE BAR (robot / goggles / jet / bike along the bottom; the left side = power-ups)' : 'OLD (1421: one left column)', () => { HUDL.core = !HUDL.core; try { localStorage.setItem('santa.hudl', HUDL.core ? 'CORE' : 'OLD'); } catch (er) {} for (const id of HUDL.ids) { const e = document.getElementById(id); if (e) e.dataset.pz = ''; } if (!HUDL.core && FPSC && FPSC.el) FPSC.el.classList.remove('coremini'); if (!HUDL.core && typeof TRES !== 'undefined' && TRES.el) TRES.el.classList.remove('trshide'); });
  sw('LEFT COLUMN', () => PEZ.one ? 'ONE (every left button in one aligned column, the rail above the vehicles)' : 'TWO (1403: the vehicles beside the rail)', () => { PEZ.one = !PEZ.one; try { localStorage.setItem('santa.lone', PEZ.one ? '1' : '0'); } catch (er) {} for (const id of ['vcbbtn', 'vcbjet', 'bbxbtn', 'gog']) { const e = document.getElementById(id); if (e) e.dataset.pz = ''; } });
  sw('WEAPON FOLD BUTTON', () => FOLDB.on ? 'ON (the little - over the weapon buttons)' : 'OFF (removed)', () => { FOLDB.on = !FOLDB.on; try { localStorage.setItem('santa.foldbtn', FOLDB.on ? '1' : '0'); } catch (er) {} foldbApply(); });
  sw('GOGGLES SPOT', () => PEZ.gogLow ? 'LOW (the lowest left slot, thumb reach; the vehicles beside the rail)' : 'TOP (1353: above the stack)', () => { PEZ.gogLow = !PEZ.gogLow; try { localStorage.setItem('santa.goglow', PEZ.gogLow ? '1' : '0'); } catch (er) {} });
  sw('LEFT BUTTONS', () => PEZ.match ? 'MATCH (round, like the right column; MUSIC by the camera)' : 'PILLS (1316)', () => { PEZ.match = !PEZ.match; try { localStorage.setItem('santa.lmatch', PEZ.match ? '1' : '0'); } catch (er) {} for (const id of ['vcbbtn', 'vcbjet', 'bbxbtn', 'gog']) { const e = document.getElementById(id); if (e) e.dataset.pz = ''; } const g = document.getElementById('gog'); if (g && !PEZ.match) { g.style.top = ''; g.style.left = ''; g.style.bottom = ''; } });
  sw('LEFT STACK', () => ({ SMART: 'SMART (one column round the rail + camera + goggles, never overlapping)', PEZ: 'PEZ (1303: one even column)', OLD: 'OLD (side by side)' })[PEZ.mode], () => { const V = ['SMART', 'PEZ', 'OLD']; PEZ.mode = V[(V.indexOf(PEZ.mode) + 1) % 3]; PEZ.on = PEZ.mode !== 'OLD'; try { localStorage.setItem('santa.pez2', PEZ.mode); } catch (er) {} });
  { const d = document.createElement('div'); d.style.cssText = 'font-size:11px;color:#2ff;padding:2px 0'; perfRow('DEBUG', d); setInterval(() => { let n = 0; try { n = pezOverlap(); } catch (e) {} PEZ.overlap = n; let w = 0; try { w = pezWidth(); } catch (e) {} PEZ.width = w; d.textContent = 'left overlap ' + n + ' px' + (n ? '' : ' (clean)') + ' · left width ' + w + ' px' + (PEZ.collapsed ? ' · vehicles folded into one slot' : ''); }, 500); }
  sw('CAMERA BUTTON', () => PEZ.camHigh ? 'HIGH (under the bars)' : 'OLD', () => { PEZ.camHigh = !PEZ.camHigh; try { localStorage.setItem('santa.camhigh', PEZ.camHigh ? '1' : '0'); } catch (er) {} });
}, 0);

// ================================================================ RELOAD BAR SLIM (Colin, on 1636: "too fat") SLIM (default): the timed reload bar (09h #arBar) keeps its WIDTH
// (the timing window) and goes half as tall: 16 -> 8 px body, the good zone inside it, the PERFECT zone and the marker scaled to match (still standing proud of
// the body), the whole bar at .8 opacity. Overridden by stylesheet !important over 09h's inline styles, so 09h's own flashes (PERFECT white, JAM red) still run.
// The bar was never the touch target (pointer-events none: the tap is R / anywhere), so the touch area is unchanged. OLD = the 16 px solid bar.
var ARSLIM = { on: (() => { try { return localStorage.getItem('santa.arslim') !== '0'; } catch (e) { return true; } })() };
{ const st = document.createElement('style'); st.textContent = 'body.arslim #arBar { height: 8px !important; border-width: 1px 2px !important; border-radius: 5px !important; }'
  + ' body.arslim #arBar > div:nth-child(1) { top: 1px !important; bottom: 1px !important; border-radius: 2px !important; }'
  + ' body.arslim #arBar > div:nth-child(2) { top: -3px !important; bottom: -3px !important; border-width: 1.5px !important; }'
  + ' body.arslim #arBar > div:nth-child(3) { top: -6px !important; height: 18px !important; width: 4px !important; }'
  + ' body.arslim #arBar > div:nth-child(4) { top: 15px !important; }'; document.head.appendChild(st); }
function arslimApply() { document.body.classList.toggle('arslim', ARSLIM.on); }

// ================================================================ RELOAD BTN (Colin, Dec 13: "I never even realized that little tiny thing was a reload button ... it's so hard to hit")
// LOW (default): the reload button (09h #arBtn: its own show / hide + tap stay 09h's) is a FULL-SIZE ring button (RLB.S = the grenade button's 52 px, the gun
// button's ring style) in the GUN's column (centred on its x), just BELOW the grenade button (RLB.gap px under the lower of grenade / gun), clamped over the
// bottom bar and the safe area. Its icon: a circular arrow round a magazine. The reload's progress = its ring FILLING (cyan) every frame. It leaves the
// paired weapon button's nest (no bite drawn). The perfect-reload timing bar stays where it is. OLD = the small capsule (HCLR / WPAIR as before).
var RLB = { on: (() => { try { return localStorage.getItem('santa.rlbtn') !== 'OLD'; } catch (e) { return true; } })(), S: 52, gap: 10, C: 2 * Math.PI * 23 };
const RLB_SVG = '<svg viewBox="0 0 52 52" width="52" height="52" style="position:absolute;left:0;top:0;pointer-events:none"><circle cx="26" cy="26" r="23" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="3"/>'
  + '<circle class="rlp" cx="26" cy="26" r="23" fill="none" stroke="#36f4ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="144.5" stroke-dashoffset="144.5" transform="rotate(-90 26 26)"/></svg>'
  + '<svg viewBox="0 0 24 24" width="28" height="28" style="position:relative;display:block"><g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.4 13.2A7.6 7.6 0 1 1 17.1 6.4"/><path d="M17.6 2.8v3.9h-3.9"/></g>'
  + '<rect x="10" y="8.6" width="4" height="7.2" rx=".9" fill="rgba(159,243,255,.25)" stroke="#9ff3ff" stroke-width="1.3"/><path d="M10.9 11h2.2M10.9 13.2h2.2" stroke="#9ff3ff" stroke-width="1"/></svg>';
function rlbPlace(E, gr) { const b = E.btn; if (b.dataset.mag !== 'rl') { b.dataset.mag = 'rl'; b.innerHTML = RLB_SVG; b.setAttribute('aria-label', 'reload'); RLB.ring = b.querySelector('.rlp'); }
  b.classList.remove('wpn'); if (typeof WPAIR !== 'undefined') WPAIR.arNest = false; const S = RLB.S;
  Object.assign(b.style, { width: S + 'px', height: S + 'px', borderRadius: S / 2 + 'px', background: 'rgba(10,14,10,.3)', border: '1px solid rgba(255,255,255,.3)', boxSizing: 'border-box', position: 'fixed' });
  const bb = document.getElementById('bombbtn'), q = bb && getComputedStyle(bb).display !== 'none' ? bb.getBoundingClientRect() : null, cx = gr.left + gr.width / 2;
  let top = Math.round(Math.max(gr.bottom, q && q.width ? q.bottom : 0) + RLB.gap);
  let floor = innerHeight - (typeof SAFE !== 'undefined' ? SAFE.b : 0) - 8; if (typeof HUDL !== 'undefined' && HUDL.rect && document.body.classList.contains('corebar')) { const hr = HUDL.rect; if (cx + S / 2 > hr.x - 6 && cx - S / 2 < hr.x + hr.w + 6) floor = Math.min(floor, hr.y - 8); }
  if (top + S > floor) top = Math.max(8, floor - S); RLB.over = top < Math.max(gr.bottom, q && q.width ? q.bottom : 0) + 2;   /* (no room: it still sits on the floor; RLB.over says it squeezed) */
  b.style.left = Math.round(cx - S / 2) + 'px'; b.style.top = top + 'px'; b.style.right = b.style.bottom = 'auto'; return true; }
function rlbRing() { if (!RLB.on || !RLB.ring || typeof AR === 'undefined') return; const S = AR.st; let u = 0; if (S) u = clamp((S.t - (S.lead || 0)) / Math.max(.01, S.end - (S.lead || 0)), 0, 1);
  if (RLB.u !== u) { RLB.u = u; RLB.ring.setAttribute('stroke-dashoffset', (144.5 * (1 - u)).toFixed(1)); } }
{ const loop = () => { try { rlbRing(); } catch (e) {} requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
// ================================================================ HUD SURGE + BREAK-OFF (Colin, Dec 14: "really dynamic, and shows you, man, you just got hit")
// One shared effect: hudPulse(el, 'hit' | 'gain', strength) -- the 11b hudPulse(kind, s, el) still works as before (its LIT layer); an ELEMENT first = this.
//   SURGE: a bright band sweeps the element left -> right (HSG.dur s) and lights its see-through glass for a moment. A pre-made gradient band in a clip layer,
//   moved with transform + opacity only. On the top HUD panel the layer is MASKED by the panel art (it lights the glass, not the empty corners); a div gets
//   the layer inside it (its corners); an svg / img gets a short-lived fixed overlay over its box. 'hit' = white-hot core, red edges + a red wash; 'gain' =
//   cyan / green. Hits within HSG.merge s MERGE (the surge already running carries on, no restart, no mush).
//   HIT on the health bar (an hpDraw wrap): the panel surges; each lost chunk flashes green -> RED, cracks off its slot and FALLS (a jolt out, a drop with
//   gravity + spin, fade; a DOM clone, transform / opacity, gone ~.6 s after it breaks); big hits shake the panel, scaled by the damage (a chip vs a chunk).
//   HEAL: a cyan surge, the new chunks pop in (0 -> 1.1 -> 1) with a glint. GAINS elsewhere: POWER / VOLTS values, the power-up rail button, the weapon on ammo.
//   No CSS filter / drop-shadow / backdrop-filter; nothing runs between events. Perf LOOK: HUD PULSE (this surge) ON / OFF, HUD BREAK-OFF ON / OFF (OFF =
//   the old fall). (11b's own HUD PULSES switch is its LIT neon layer, separate.)
var HSG = { on: (() => { try { return localStorage.getItem('santa.hudsurge') !== '0'; } catch (e) { return true; } })(), brk: (() => { try { return localStorage.getItem('santa.hudbreak') !== '0'; } catch (e) { return true; } })(),
  dur: .25, merge: .12, n: { hit: 0, gain: 0, merged: 0, fall: 0 } };
function hsgLayer(el) { if (el._hsg) return el._hsg; const L = document.createElement('div'); L.className = 'hsg';
  L.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4;border-radius:inherit;opacity:0';
  if (el === (typeof hudStack !== 'undefined' ? hudStack : null)) { const im = typeof hudStackImg !== 'undefined' && hudStackImg.src; if (im) { L.style.webkitMaskImage = L.style.maskImage = 'url("' + im + '")'; L.style.webkitMaskSize = L.style.maskSize = '100% 100%'; L.dataset.mask = im; } }
  const wash = document.createElement('div'); wash.style.cssText = 'position:absolute;inset:0'; const band = document.createElement('div'); band.style.cssText = 'position:absolute;top:-10%;bottom:-10%;left:0;width:46%;transform:translateX(-110%)';
  L.append(wash, band); el.appendChild(L); return el._hsg = { L, wash, band, t: 0, a: [] }; }
function hsgCols(kind) { return kind === 'hit' ? { band: 'linear-gradient(90deg,rgba(255,60,80,0),rgba(255,90,110,.55) 30%,rgba(255,255,255,.95) 50%,rgba(255,90,110,.55) 70%,rgba(255,60,80,0))', wash: 'rgba(255,50,70,.30)' }
  : { band: 'linear-gradient(90deg,rgba(54,244,255,0),rgba(80,255,190,.5) 30%,rgba(220,255,250,.95) 50%,rgba(80,255,190,.5) 70%,rgba(54,244,255,0))', wash: 'rgba(54,244,255,.24)' }; }
function hudSurge(el, kind = 'hit', s = 1) { if (!HSG.on || !el || !el.isConnected) return false; s = Math.max(.2, Math.min(1, +s || 1)); const now = performance.now() / 1000;
  let host = el, tmp = null; const tag = (el.tagName || '').toLowerCase(); if (tag === 'svg' || tag === 'img' || el instanceof SVGElement) {   /* can't hold the layer: a fixed overlay over its box, removed after */
    const r = el.getBoundingClientRect(); if (!r.width) return false; tmp = document.createElement('div'); tmp.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${Math.min(r.width, r.height) / 2}px;pointer-events:none;z-index:30`; document.body.appendChild(tmp); host = tmp; }
  else if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const H = hsgLayer(host); if (!tmp && H.L.dataset.mask && typeof hudStackImg !== 'undefined' && H.L.dataset.mask !== hudStackImg.src) { H.L.style.webkitMaskImage = H.L.style.maskImage = 'url("' + hudStackImg.src + '")'; H.L.dataset.mask = hudStackImg.src; }
  if (!tmp && H.kind === kind && now - H.t < HSG.merge) { HSG.n.merged++; return true; }   /* a burst: the surge already running carries it */
  H.kind = kind; H.t = now; HSG.n[kind] = (HSG.n[kind] || 0) + 1; for (const a of H.a) a.cancel(); const C = hsgCols(kind); H.band.style.background = C.band; H.wash.style.background = C.wash; const ms = HSG.dur * 1000 * (.85 + .3 * s);
  H.a = [H.L.animate([{ opacity: 0 }, { opacity: .55 + .45 * s, offset: .12 }, { opacity: .5 + .4 * s, offset: .7 }, { opacity: 0 }], { duration: ms + 220, easing: 'ease-out' }),
    H.band.animate([{ transform: 'translateX(-110%)' }, { transform: 'translateX(230%)' }], { duration: ms, easing: 'cubic-bezier(.3,0,.25,1)', fill: 'both' }),
    H.wash.animate([{ opacity: 0 }, { opacity: .9 * s, offset: .3 }, { opacity: 0 }], { duration: ms + 220, easing: 'ease-out' })];
  if (tmp) H.a[0].onfinish = () => tmp.remove(); return true; }
/* the chunk BREAK-OFF: a clone over the empty slot -- green, flashes RED (two stacked images cross-fading + a swell), cracks out, falls (gravity + spin), fades */
function hsgFall(d, c, delay = 0) { const r = d.firstChild && d.firstChild.getBoundingClientRect(); if (!r || !r.width) return; HSG.n.fall++; const side = Math.random() < .5 ? -1 : 1, T = 900, dl = delay * 1000;
  const box = document.createElement('div'); box.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:21;pointer-events:none;will-change:transform,opacity`;
  const g = document.createElement('img'), rd = document.createElement('img'); g.alt = rd.alt = ''; g.src = hudArt('hud_chunk_' + (c || 'green')); rd.src = hudArt('hud_chunk_red');
  for (const i of [g, rd]) i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; rd.style.opacity = '0'; box.append(g, rd); document.body.appendChild(box);
  const dx = side * (16 + Math.random() * 22), dy = 64 + Math.random() * 40, rot = side * (70 + Math.random() * 110);
  rd.animate([{ opacity: 0 }, { opacity: 0, offset: .1 }, { opacity: 1, offset: .26 }, { opacity: 1 }], { duration: T, delay: dl, fill: 'both' });
  const A = box.animate([{ transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1, offset: 0 }, { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1, offset: .12 },
      { transform: 'translate(0,-2px) rotate(0) scale(1.18)', opacity: 1, offset: .26, easing: 'ease-out' }, { transform: `translate(${side * 5}px,-5px) rotate(${side * 10}deg) scale(1.08)`, opacity: 1, offset: .34, easing: 'cubic-bezier(.55,0,1,.6)' },
      { transform: `translate(${dx}px,${dy}px) rotate(${rot}deg) scale(.85)`, opacity: 0, offset: 1 }], { duration: T, delay: dl, fill: 'both' });
  A.onfinish = () => box.remove();
  const col = c === 'amber' ? '#ffc23a' : '#ff4a5a'; for (let k = 0; k < 3; k++) { const s = document.createElement('div'), sz = 3 + Math.random() * 4; s.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${sz}px;height:${sz}px;z-index:21;pointer-events:none;background:${k ? col : '#fff'};clip-path:polygon(50% 0,100% 100%,0 70%);opacity:0`;
    document.body.appendChild(s); const a = (Math.random() - .5) * 2.4; s.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.sin(a) * 26}px,${30 + Math.random() * 26}px) rotate(${Math.random() * 360}deg)`, opacity: 0 }],
      { duration: 520, delay: dl + T * .3, easing: 'cubic-bezier(.3,.4,.8,1)', fill: 'both' }).onfinish = () => s.remove(); } }
function hsgGlint(d, delay) { const r = d.getBoundingClientRect(); if (!r.width) return; const box = document.createElement('div'); box.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;overflow:hidden;pointer-events:none;z-index:22`;
  const b = document.createElement('div'); b.style.cssText = 'position:absolute;top:-20%;bottom:-20%;left:0;width:60%;transform:translateX(-120%) skewX(-20deg);background:linear-gradient(90deg,rgba(255,255,255,0),rgba(230,255,250,.85),rgba(255,255,255,0))'; box.appendChild(b); document.body.appendChild(box);
  b.animate([{ transform: 'translateX(-120%) skewX(-20deg)' }, { transform: 'translateX(220%) skewX(-20deg)' }], { duration: 360, delay: delay + 120, easing: 'ease-out', fill: 'both' }).onfinish = () => box.remove(); }
var HSGHP = { lastHit: 0, lastBreak: 0 };
setTimeout(() => {
  if (typeof hudPulse === 'function') hudPulse = (f => function (a, b, c) { if (a && typeof a === 'object' && a.nodeType === 1) return hudSurge(a, b, c); const r = f.apply(this, arguments);
    try { const s = +b || 1; if (a === 'power' && typeof powEl !== 'undefined') hudSurge(powEl, 'gain', s); else if (a === 'volts' && typeof voltsEl !== 'undefined') hudSurge(voltsEl, 'gain', s);
      else if (a === 'powerup') { const el = typeof c === 'string' && typeof INV !== 'undefined' ? INV.btn[c] : c; if (el && el.nodeType === 1) hudSurge(el, 'gain', 1); } } catch (e) {} return r; })(hudPulse);
  if (typeof hpChunkFall === 'function') { const old = hpChunkFall; hpChunkFall = function (d, c) { if (!HSG.brk) return old.apply(this, arguments); HSGHP.lastBreak = performance.now() / 1000; return hsgFall(d, c, 0); }; }
  if (typeof hpDraw === 'function') hpDraw = (f => function () { const was = HPBAR.shown; const r = f.apply(this, arguments); const hp = HPBAR.shown;
    try { if (was >= 0 && hp !== was && typeof hudStack !== 'undefined') { const max = (typeof HP !== 'undefined' && HP.max) || 10;
        if (hp < was) { const dmg = was - hp, s = Math.min(1, .45 + dmg / max * 2.2); hudSurge(hudStack, 'hit', s); const now = performance.now() / 1000;
          if (dmg >= Math.max(2, max * .2) && now - HSGHP.lastHit > HSG.merge) { const a = 2 + Math.min(7, dmg / max * 18); hudStack.animate([{ translate: '0 0' }, { translate: `${-a}px ${a * .5}px` }, { translate: `${a * .8}px ${-a * .4}px` }, { translate: `${-a * .4}px ${a * .2}px` }, { translate: '0 0' }], { duration: 260 + dmg * 12, easing: 'ease-out' }); }
          HSGHP.lastHit = now; }
        else { hudSurge(hudStack, 'gain', Math.min(1, .5 + (hp - was) / max * 2)); for (let i = was; i < hp; i++) { const d = hpSegs[i]; if (!d) continue; for (const an of d.getAnimations()) an.cancel();
            d.animate([{ scale: '0', opacity: 0 }, { scale: '1.1', opacity: 1, offset: .6 }, { scale: '1' }], { duration: 320, delay: (i - was) * 50, easing: 'ease-out', fill: 'backwards' }); hsgGlint(d, (i - was) * 50); } } } } catch (e) { if (!HSG.err) { HSG.err = 1; console.warn('hud surge', e); } }
    return r; })(hpDraw);
  if (typeof sfxAmmo === 'function') sfxAmmo = (f => function () { const r = f.apply(this, arguments); try { const W = typeof WPAIR !== 'undefined' && WPAIR.on && WPAIR.svg ? WPAIR.svg.querySelector('.main') || WPAIR.svg : document.getElementById('wswap'); if (W) hudSurge(W, 'gain', .8); } catch (e) {} return r; })(sfxAmmo);
  if (typeof perfRow === 'function') for (const [lbl, k, ls] of [['HUD PULSE', 'on', 'santa.hudsurge'], ['HUD BREAK-OFF', 'brk', 'santa.hudbreak']]) { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + (HSG[k] ? 'ON' : 'OFF') + (k === 'on' ? ' (a surge sweeps the glass on a hit / a gain)' : ' (a lost chunk flashes red, breaks off + falls)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HSG[k] = !HSG[k]; try { localStorage.setItem(ls, HSG[k] ? '1' : '0'); } catch (er) {} l(); }); perfRow('LOOK', b); }
  if (window.JAX) window.JAX.hsg = { HSG, hit: (n = 3) => { player.hp = Math.max(1, (player.hp ?? HP.max) - n); hpDraw(); }, heal: (n = 3) => hpHeal(n), pulse: (el, k, s) => hudSurge(typeof el === 'string' ? document.getElementById(el) : el, k, s) }; }, 0);

// ================================================================ INTERACT SPOT (Colin, Dec 14: the TALK ring "appears wherever my right thumb last was ... on top of the grenade button")
// FIXED (default): every press-and-hold interact prompt -- the hub NPC TALK ring (12g hubTalkP), PICK UP (05g eqP), RIDE / FLY (bkP, ridePrompt) -- sits at ONE
// spot: the right thumb's natural rest (ISPOT.pref: fractions of the safe area, per orientation), or the NEAREST point to it where the prompt's ring (ISPOT.r
// px + ISPOT.pad) clears every HUD button (grenade, gun, the reload button at its LOW place even while hidden, the bottom bar, the maps / rails / vehicle / camera
// buttons), on the right half, inside the safe area. Recomputed on a resize / rotate and once a second (layout changes), never per frame. Only WHERE the ring
// is drawn: the hold itself (thumb held still anywhere on the right pad, G, the pad's bound button) is unchanged. FOLLOW THUMB = the old (the last touch-down).
var ISPOT = { on: (() => { try { return localStorage.getItem('santa.ispot') !== 'FOLLOW'; } catch (e) { return true; } })(), r: 64, pad: 12, t: 0, xy: null, key: '',
  pref: { P: [.74, .73], L: [.74, .66] }, ids: ['bombbtn', 'wswap', 'arBtn', 'thrring', 'minimap', 'thudmap', 'mapframe', 'hudstack', 'vcbbtn', 'gog', 'hbsum', 'cam', 'bbxbtn', 'pwrail', 'jvExit', 'perfbtn', 'menu'] };
function ispotRects() { const out = [], vis = e => e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  for (const id of ISPOT.ids) { const e = document.getElementById(id); if (!vis(e) || (id === 'arBtn' && RLB.on)) continue; const q = e.getBoundingClientRect(); if (q.width > 2 && q.height > 2) out.push([q.left, q.top, q.right, q.bottom]); }
  if (RLB.on) { const ws = document.getElementById('wswap'), bb = document.getElementById('bombbtn'); const g = ws && ws.getBoundingClientRect(), q = bb && vis(bb) ? bb.getBoundingClientRect() : null;   /* the reload button's LOW place, shown or not */
    if (g && g.width) { const cx = g.left + g.width / 2, top = Math.max(g.bottom, q && q.width ? q.bottom : 0) + RLB.gap; out.push([cx - RLB.S / 2, top, cx + RLB.S / 2, top + RLB.S]); } }
  if (typeof WPAIR !== 'undefined' && WPAIR.svg && WPAIR.svg.style.display !== 'none') for (const sel of ['.main', '.sub']) { const g = WPAIR.svg.querySelector(sel); if (!g || g.style.display === 'none') continue; const q = g.getBoundingClientRect(); if (q.width > 2) out.push([q.left, q.top, q.right, q.bottom]); }   /* the paired gun + its sub circle */
  if (typeof HUDL !== 'undefined' && HUDL.rect && document.body.classList.contains('corebar')) { const h = HUDL.rect; out.push([h.x, h.y, h.x + h.w, h.y + h.h]); }
  return out; }
function ispotCompute() { const W = innerWidth, H = innerHeight, land = W > H, S = typeof SAFE !== 'undefined' ? SAFE : { l: 0, r: 0, t: 0, b: 0 }, R = ISPOT.r + ISPOT.pad;
  const x0 = Math.max(W / 2 + R * .4, S.l + R), x1 = W - S.r - R, y0 = S.t + R, y1 = H - S.b - R, pf = ISPOT.pref[land ? 'L' : 'P'];
  const px = S.l + (W - S.l - S.r) * pf[0], py = S.t + (H - S.t - S.b) * pf[1], rects = ispotRects();
  const free = (x, y) => { for (const q of rects) { const nx = Math.max(q[0], Math.min(x, q[2])), ny = Math.max(q[1], Math.min(y, q[3])); if ((nx - x) ** 2 + (ny - y) ** 2 < R * R) return false; } return true; };
  let best = null, bd = 1e9; for (let y = y0; y <= y1; y += 6) for (let x = x0; x <= x1; x += 6) { const d = (x - px) ** 2 + (y - py) ** 2 * 1.3; if (d < bd && free(x, y)) { bd = d; best = [Math.round(x), Math.round(y)]; } }
  ISPOT.fallback = !best; return best || [Math.round(Math.min(x1, Math.max(x0, px))), Math.round(Math.min(y1, Math.max(y0, py)))]; }
function ispotXY() { const now = performance.now(), key = innerWidth + 'x' + innerHeight; if (!ISPOT.xy || key !== ISPOT.key || now - ISPOT.t > 1000) { ISPOT.key = key; ISPOT.t = now; ISPOT.xy = ispotCompute(); } return ISPOT.xy; }
function ispotApply(el) { if (!ISPOT.on || !el || el.style.display === 'none') return; const sp = ispotXY(); el.style.left = sp[0] + 'px'; el.style.top = sp[1] + 'px'; }
setTimeout(() => {
  if (typeof eqPromptTick === 'function') eqPromptTick = (f => function () { const r = f.apply(this, arguments); try { ispotApply(eqP); } catch (e) {} return r; })(eqPromptTick);
  if (typeof hubTalkTick === 'function') hubTalkTick = (f => function () { const r = f.apply(this, arguments); try { ispotApply(hubTalkP); } catch (e) {} return r; })(hubTalkTick);
  addEventListener('resize', () => { ISPOT.t = 0; });
  if (window.JAX) window.JAX.ispot = { ISPOT, xy: () => { ISPOT.t = 0; return ispotXY(); }, rects: ispotRects }; }, 0);
// ================================================================ FILTER BUTTON (Colin, Dec 14: flip the look filter OFF / ON while playing and see what it costs -- he drops to ~15 fps)
// A small round button top-left, right of the health / power panel, in the camera / music buttons' style (a little TV glyph). TAP = the filter OFF <-> the last
// mode that was on (05zh KL.flt.mode: CRT / PIXEL / TOON / TOON+CRT; first time = TOON). The SAME switch the perf LOOK > FILTER row writes: it saves santa.flt
// and refreshes those rows (VFL.rows), so the menu shows it. The last on-mode: santa.fltlast. A small FPS chip under it (the last second's average, 2 x a
// second, from one rAF counter) to compare on vs off. Hidden in RECORD MODE (html.recmode), FILM (body.film) and the select screens. No filter / shadow /
// backdrop. Perf LOOK: HUD: FILTER BUTTON ON / OFF (default ON).
var FLB = { on: (() => { try { return localStorage.getItem('santa.fltbtn') !== '0'; } catch (e) { return true; } })(), last: (() => { try { return localStorage.getItem('santa.fltlast') || ''; } catch (e) { return ''; } })(), fr: 0, t0: 0, fps: 0, n: 0 };
function flbMode() { return typeof KL !== 'undefined' && KL.flt ? KL.flt.mode : 'OFF'; }
function flbSet(mode) { if (typeof KL === 'undefined' || !KL.flt) return; const F = KL.flt; if (F.mode !== 'OFF') { FLB.last = F.mode; try { localStorage.setItem('santa.fltlast', F.mode); } catch (e) {} }
  F.mode = mode; try { localStorage.setItem('santa.flt', mode); } catch (e) {} try { if (typeof VFL !== 'undefined') for (const f of VFL.rows) f(); } catch (e) {} FLB.n++; flbUI(); }
function flbToggle() { const m = flbMode(); flbSet(m === 'OFF' ? (FLB.last && FLB.last !== 'OFF' ? FLB.last : 'TOON') : 'OFF'); try { sfxSet('ui', .45, 1.1, 1.2); } catch (e) {} }
{ const b = document.createElement('div'); b.id = 'fltbtn'; b.setAttribute('role', 'button');
  b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20"><rect x="3" y="6" width="18" height="12.5" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 2.8 12 6l3.5-3.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<path d="M6.5 10h11M6.5 12.4h11M6.5 14.8h11" stroke="currentColor" stroke-width="1" opacity=".55"/><path class="x" d="M5 20.5 19 4" stroke="#ff6a8a" stroke-width="2" stroke-linecap="round"/></svg><small></small>';
  const fps = document.createElement('div'); fps.id = 'fltfps';
  const st = document.createElement('style'); st.textContent = '#fltbtn { position: fixed; z-index: 7; width: 40px; height: 40px; border-radius: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center;'
    + ' background: rgba(10,14,10,.22); border: 1px solid rgba(255,255,255,.22); color: rgba(255,255,255,.7); touch-action: none; box-sizing: border-box; opacity: var(--hudop, .85); }'
    + ' #fltbtn small { font: 800 6.5px/1 system-ui, sans-serif; letter-spacing: .08em; margin-top: 1px; } #fltbtn.on { border-color: rgba(54,244,255,.75); color: #bff; background: rgba(54,244,255,.2); } #fltbtn:not(.on) .x { display: inline; } #fltbtn.on .x { display: none; }'
    + ' #fltfps { position: fixed; z-index: 7; font: 800 10px/1.15 system-ui, sans-serif; color: #dff; background: rgba(5,8,14,.55); border-radius: 6px; padding: 3px 4px; pointer-events: none; white-space: nowrap; text-align: center; transform: translateX(-50%); }'
    + ' #fltfps span { font-size: 7px; letter-spacing: .06em; opacity: .8; }'
    + ' html.recmode #fltbtn, html.recmode #fltfps, body.film #fltbtn, body.film #fltfps, body.selecting #fltbtn, body.selecting #fltfps, body.noflb #fltbtn, body.noflb #fltfps { display: none !important; }';
  document.head.appendChild(st); document.body.appendChild(b); document.body.appendChild(fps); FLB.btn = b; FLB.fpsEl = fps;
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { audio(); } catch (er) {} flbToggle(); });
  for (const ev of ['pointerup', 'click', 'touchstart', 'touchend']) b.addEventListener(ev, e => { e.stopPropagation(); if (e.cancelable && ev !== 'click') e.preventDefault(); }, { passive: false }); }
function flbUI() { const b = FLB.btn; if (!b) return; const m = flbMode(), on = m !== 'OFF'; b.classList.toggle('on', on); const t = on ? m.replace('TOON+CRT', 'T+CRT') + (/CRT/.test(m) && KL.flt && !KL.flt.curve ? ' FLAT' : '') : 'OFF';   /* CRT CURVE OFF shows as CRT FLAT */ const sm = b.querySelector('small'); if (sm.textContent !== t) sm.textContent = t;
  b.setAttribute('aria-label', 'look filter ' + (on ? m : 'off')); }
function flbPlace() { const b = FLB.btn, f = FLB.fpsEl; if (!b) return; document.body.classList.toggle('noflb', !FLB.on); if (!FLB.on) return;
  const hs = document.getElementById('hudstack'), r = hs && getComputedStyle(hs).display !== 'none' ? hs.getBoundingClientRect() : null, S = typeof SAFE !== 'undefined' ? SAFE : { l: 0, t: 0 };
  let x = r && r.width ? r.right + 8 : S.l + 14, y = r && r.width ? r.top + 4 : S.t + 60;
  const mm = document.getElementById('thudmap') || document.getElementById('minimap'), q = mm && getComputedStyle(mm).display !== 'none' ? mm.getBoundingClientRect() : null;
  if (q && q.width && x + 40 > q.left - 6 && y < q.bottom) { x = r ? r.left + 8 : S.l + 14; y = (r ? r.bottom : S.t + 60) + 8; }   /* no room between the panel and the map: under the panel */
  b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px'; f.style.left = Math.round(x + 20) + 'px'; f.style.top = Math.round(y + 44) + 'px'; }   /* (centred under it: two short lines, clear of the map) */
{ let last = performance.now(), frames = 0; const loop = now => { frames++; if (now - last >= 500) { FLB.fps = frames * 1000 / (now - last); frames = 0; last = now;
      if (FLB.on && FLB.fpsEl && getComputedStyle(FLB.fpsEl).display !== 'none') { const h = Math.round(FLB.fps) + ' fps<br><span>' + (flbMode() === 'OFF' ? 'no filter' : flbMode()) + '</span>'; if (FLB.fpsEl.innerHTML !== h) FLB.fpsEl.innerHTML = h; } } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
setTimeout(() => { flbUI(); flbPlace(); setInterval(() => { try { flbPlace(); flbUI(); } catch (e) {} }, 700); addEventListener('resize', () => setTimeout(flbPlace, 60));
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'HUD: FILTER BUTTON: ' + (FLB.on ? 'ON (top left: tap = the look filter off / on, + an fps chip)' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FLB.on = !FLB.on; try { localStorage.setItem('santa.fltbtn', FLB.on ? '1' : '0'); } catch (er) {} flbPlace(); l(); }); perfRow('LOOK', b); }
  if (window.JAX) window.JAX.flb = { FLB, toggle: flbToggle, mode: flbMode }; }, 0);
// ================================================================ HUD LAYOUT RULE (Colin, on 2066 territory: "No UI or HUD elements should overlap. The winning bar should definitely
// not be drawn in the centre of the screen ... Why would there be two maps?"). HLAY: a HUD panel REGISTERS (hlayReg: its elements, an anchor, a search region,
// a priority); every HLAY.ms + on a resize the solver places each visible panel, in priority order, at the free spot NEAREST its anchor (top-left corner,
// HLAY.step px grid, the y distance weighted HLAY.wy) clear of every fixed HUD button / frame (hlayObst: the health panel + weapon label, the map frame, gun /
// grenade / reload (its LOW place), the paired gun circles, the bottom bar, camera / music / rail / vehicle buttons, the mode label) and of the panels already placed,
// inside the safe area -- portrait and landscape alike. Registered here: the territory / cube-paint SCORE BAR (12h #terpill + its colour strip, slimmed;
// top centre in the HUD's top band, else just under it, centred; the mode label FOLDS into it as a small tag) and the FILTER button + its fps chip (one group).
// ONE MAP: territory's tile board is drawn INTO the square minimap as its ground layer (a secMapFill wrap: world-space tiles, team colours) and its own panel
// is hidden; cube paint's 3-D trackball cube (or its FLAT net) takes the minimap's SLOT (the map hidden under its frame), not a second place. ONE FPS: with
// the filter button showing, its chip is the fps readout and the debug fps mini-pill hides. Perf LOOK: HUD LAYOUT RULE ON / OFF (OFF = the old placements).
var HLAY = { on: (() => { try { return localStorage.getItem('santa.hlay') !== '0'; } catch (e) { return true; } })(), ms: 300, step: 2, wy: 3, pad: 2, regs: [], placed: [], n: 0 };
const hlayVis = e => !!e && e.isConnected && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 2;
function hlayReg(R) { HLAY.regs = HLAY.regs.filter(r => r.id !== R.id); HLAY.regs.push(R); HLAY.regs.sort((a, b) => a.prio - b.prio); }
function hlayObst() { const out = [], add = (e, tag) => { if (!hlayVis(e)) return; const q = e.getBoundingClientRect(); out.push([q.left, q.top, q.right, q.bottom, tag]); };
  for (const id of ['hudstack', 'wpnlabel', 'thudmap', 'mapframe', 'mappill', 'wswap', 'bombbtn', 'thrring', 'cam', 'bbxbtn', 'gog', 'hbsum', 'vcbbtn', 'skbtn', 'jvExit', 'shieldbar']) add(document.getElementById(id), id);
  { const m = document.getElementById('minimap'); if (hlayVis(m) && !document.body.classList.contains('cpslot')) add(m, 'minimap'); }
  { const pr = document.getElementById('pwrail'); if (pr && pr.getBoundingClientRect().width > 10) add(pr, 'pwrail'); }
  { const sl = document.getElementById('sblabel'); if (!document.body.classList.contains('hlfold')) add(sl, 'sblabel'); }
  if (typeof CPM !== 'undefined' && CPM.el && document.body.classList.contains('cpslot')) add(CPM.el, 'cube');
  if (typeof RLB !== 'undefined' && RLB.on) { const ws = document.getElementById('wswap'), bb = document.getElementById('bombbtn'), g = ws && ws.getBoundingClientRect(), q = bb && hlayVis(bb) ? bb.getBoundingClientRect() : null;
    if (g && g.width) { const cx = g.left + g.width / 2, top = Math.max(g.bottom, q && q.width ? q.bottom : 0) + RLB.gap; out.push([cx - RLB.S / 2, top, cx + RLB.S / 2, top + RLB.S, 'reload']); } }
  if (typeof WPAIR !== 'undefined' && WPAIR.svg && WPAIR.svg.style.display !== 'none') for (const sel of ['.main', '.sub']) { const g = WPAIR.svg.querySelector(sel); if (g && g.style.display !== 'none') { const q = g.getBoundingClientRect(); if (q.width > 2) out.push([q.left, q.top, q.right, q.bottom, 'wpair' + sel]); } }
  if (typeof HUDL !== 'undefined' && HUDL.rect && document.body.classList.contains('corebar')) { const h = HUDL.rect; out.push([h.x, h.y, h.x + h.w, h.y + h.h, 'corebar']); }
  return out; }
function hlaySolve(w, h, anchor, region, obst) { const P = HLAY.pad, hit = (x, y) => { let a = 0; for (const q of obst) { const ix = Math.min(x + w, q[2] + P) - Math.max(x, q[0] - P), iy = Math.min(y + h, q[3] + P) - Math.max(y, q[1] - P); if (ix > 0 && iy > 0) a += ix * iy; } return a; };
  let best = null, bd = 1e18, low = null, la = 1e18; const st = HLAY.step, al = (v0, a) => v0 + (((Math.round(a) - v0) % st) + st) % st, [rx0, ry0, x1, y1] = region, x0 = al(rx0, anchor[0]), y0 = al(ry0, anchor[1]);   /* the grid runs THROUGH the anchor: a panel that fits there lands exactly there */
  const XS = [], YS = []; for (let x = x0; x <= x1 - w; x += st) XS.push(x); for (let y = y0; y <= y1 - h; y += st) YS.push(y);
  for (const q of obst) { for (const x of [q[2] + P, q[0] - P - w]) if (x >= rx0 && x <= x1 - w) XS.push(Math.round(x)); for (const y of [q[3] + P, q[1] - P - h]) if (y >= ry0 && y <= y1 - h) YS.push(Math.round(y)); }   /* + flush against every edge: exact fits */
  for (const y of YS) for (const x of XS) { const d = (x - anchor[0]) ** 2 + HLAY.wy * (y - anchor[1]) ** 2, a = hit(x, y);
    if (a === 0 && d < bd) { bd = d; best = [x, y]; } else if (a > 0 && (a < la || (a === la && d < (low ? (low[0] - anchor[0]) ** 2 + HLAY.wy * (low[1] - anchor[1]) ** 2 : 1e18)))) { la = a; low = [x, y]; } }
  return best ? { xy: best, ok: true } : { xy: low || [Math.max(x0, Math.min(x1 - w, anchor[0])), Math.max(y0, Math.min(y1 - h, anchor[1]))], ok: false }; }
/* (SANTA b111) no territory / cube-paint score bar here: its mode label is always empty */
function hlayModeName() { return ''; }
function hlayRun() { if (!HLAY.on) return; document.body.classList.toggle('hlfold', hlayVis(document.getElementById('terpill')) && !!hlayModeName());   /* (decided first: the label folds into the score bar only while it shows) */
  const W = innerWidth, H = innerHeight, S = typeof SAFE !== 'undefined' ? SAFE : { l: 0, r: 0, t: 0, b: 0 }, obst = hlayObst(); HLAY.placed = []; HLAY.n++;
  for (const R of HLAY.regs) { let vis = false; try { vis = R.vis(); } catch (e) {} if (!vis) continue; const [w, h] = R.size(), ctx = { W, H, S, obst }; const a = R.anchor(ctx, w, h), rg = R.region(ctx, w, h);
    const res = hlaySolve(w, h, a, rg, obst); R.apply(res.xy[0], res.xy[1], w, h); const rect = [res.xy[0], res.xy[1], res.xy[0] + w, res.xy[1] + h, R.id]; obst.push(rect); HLAY.placed.push({ id: R.id, rect: rect.slice(0, 4).map(Math.round), ok: res.ok }); } }
/* ---- THE FPS PILL (his, on 2067: "bring it back where it used to be"): the debug fps mini-pill (08 FPSC, tap = the debug panel) registered FIRST, anchored at
   its old spot (right-aligned under the map frame); the solver keeps it off the gun / grenade and the score bar keeps off it */
hlayReg({ id: 'fps', prio: 0, vis: () => typeof FPSC !== 'undefined' && FPSC.mini && FPSC.el && hlayVis(FPSC.el) && !(typeof HUDC !== 'undefined' && HUDC.on),
  size: () => { const q = FPSC.el.getBoundingClientRect(); return [Math.ceil(q.width), Math.ceil(q.height)]; },
  anchor: (c, w) => { const m = document.getElementById('thudmap') || document.getElementById('minimap'), q = hlayVis(m) ? m.getBoundingClientRect() : null; return q ? [Math.round(q.right - w), Math.round(q.bottom + 4)] : [c.W - c.S.r - 8 - w, c.S.t + 100]; },
  region: c => [Math.round(c.W * .45), c.S.t + 2, c.W - c.S.r - 2, Math.round(c.H * .6)],
  apply: (x, y, w) => { HLAY.fps = [Math.round(innerWidth - x - w), y]; FPSC.el.style.setProperty('--fpsT', y + 'px'); FPSC.el.style.setProperty('--fpsR', HLAY.fps[0] + 'px'); } });
/* ---- the FILTER button: (his, on 2067: "it sits in the middle of the top ... intrusive") one more button in the LEFT group with the CAMERA + MUSIC buttons,
   their size + look, in line with them (right of MUSIC, or of the camera when music is hidden); no fps of its own (the old fps pill on the right is the readout) */
function hlayLeftRef() { for (const id of ['bbxbtn', 'cam']) { const e = document.getElementById(id); if (hlayVis(e)) return e; } return null; }
function hlayFltSize() { const r = hlayLeftRef(); if (!r) return [40, 40]; const q = r.getBoundingClientRect(); const s = Math.round(Math.max(36, Math.min(52, Math.max(q.width, q.height)))); return [r.id === 'bbxbtn' ? Math.round(q.width) : s, Math.round(q.height)]; }
hlayReg({ id: 'filter', prio: 1, vis: () => typeof FLB !== 'undefined' && FLB.on && hlayVis(FLB.btn), size: () => hlayFltSize(),
  anchor: (c, w, h) => { const r = hlayLeftRef(); if (!r) return [c.S.l + 14, Math.round(c.H * .3)]; const q = r.getBoundingClientRect(); return [Math.round(q.right + 10), Math.round(q.top + q.height / 2 - h / 2)]; },
  region: c => [c.S.l + 4, c.S.t + 2, Math.round(c.W * .5), c.H - c.S.b - 2],
  apply: (x, y, w, h) => { const b = FLB.btn, r = hlayLeftRef(); b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = w + 'px'; b.style.height = h + 'px';
    if (r) { const cs = getComputedStyle(r); if (b.dataset.look !== r.id + cs.borderRadius + cs.backgroundColor + cs.borderTopColor) { b.dataset.look = r.id + cs.borderRadius + cs.backgroundColor + cs.borderTopColor;
        Object.assign(b.style, { borderRadius: cs.borderRadius, backgroundColor: cs.backgroundColor, border: cs.borderTopWidth + ' solid ' + cs.borderTopColor, boxShadow: cs.boxShadow }); } } } });
{ const st = document.createElement('style'); st.textContent = 'body.hlay #fltfps { display: none !important; } body.hlay #fltbtn.on { background-color: rgba(54,244,255,.22) !important; border-color: rgba(54,244,255,.75) !important; }'; document.head.appendChild(st); }
setTimeout(() => {
  /* the filter button: the solver places it while the rule is on (flbPlace keeps the old spot for OFF) */
  if (typeof flbPlace === 'function') flbPlace = (f => function () { if (HLAY.on && FLB.on) { document.body.classList.toggle('noflb', false); return; } return f.apply(this, arguments); })(flbPlace);
  /* ONE MAP, territory: the tiles as the minimap's ground (world space, under the dots); 12h's own tile panel hidden */
  /* (his, on 2067) ONE FPS = the old fps pill on the right again (tap it = the debug panel); the filter button has no fps of its own */
  setInterval(() => { try { document.body.classList.toggle('hlay', HLAY.on); if (!HLAY.on) document.body.classList.remove('hlfold'); hlayRun(); } catch (e) { if (!HLAY.err) { HLAY.err = 1; console.warn('hud layout', e); } } }, HLAY.ms);
  addEventListener('resize', () => setTimeout(() => { try { hlayRun(); } catch (e) {} }, 80));
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'HUD LAYOUT RULE: ' + (HLAY.on ? 'ON (panels register + get placed clear of every HUD button; one map, one fps)' : 'OFF (the old placements)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HLAY.on = !HLAY.on; try { localStorage.setItem('santa.hlay', HLAY.on ? '1' : '0'); } catch (er) {} if (!HLAY.on) { document.body.classList.remove('hlay', 'hlfold', 'cpslot'); try { flbPlace(); } catch (er) {} } l(); }); perfRow('LOOK', b); }
  if (window.JAX) window.JAX.hlay = { HLAY, run: hlayRun, obst: hlayObst, reg: hlayReg }; }, 0);

/* (SANTA b111) debug handle for headless checks of the rescued switches */
setTimeout(() => { if (window.JAX) window.JAX.hud = { THS, THG, FOLDB, SAFE, WCAP, WIDLE, WCH, PEZ, HUDL, RLB, WPAIR, AIRANG, FILL }; }, 0);
