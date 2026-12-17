// ---------------------------------------------------------------- THE LOCKER (COSMETICS step 4, build 965, docs/COSMETICS.md): the customization screen.
// PLAY menu > LOCKER (title only). Her 3-D self stays on the title stage as the PREVIEW (drag anywhere above the panel = spin her on the turntable);
// the panel: a row of SLOT tabs (every slot in the cosmetics table, 03e COS.slots + COS.accSlots), the slot's ITEMS as tiles (rarity colour, a check on
// the equipped one, a dot on one never looked at), and an info bar (name, rarity, EQUIP). Tap a tile = PREVIEW it live (worn / tinted at once, not saved);
// EQUIP keeps it; leaving the slot or DONE puts back what is equipped. An FX slot plays a short DEMO LOOP on her while it is open (the real effect,
// through its slot: jet flames at her soles / back, slide crystals in a V at her feet, a melee spark arc, grind sparks), so the style reads.
// PHONE: portrait = the panel along the bottom (tiles scroll sideways); landscape = the panel down the right (tiles in a grid). Turning the phone keeps
// the slot, the previewed item and each slot's scroll (the panel is re-laid by CSS only; nothing is rebuilt). Everything is owned until crates exist
// (step 7); the loadout is local (santa.cos), the seen set too (santa.cosseen).
const LOCK = { open: false, slot: 'slide', spin: 0, saved: null, scroll: {}, seen: new Set(), el: null, drag: null, t: 0, acc: 0 };
try { for (const id of JSON.parse(localStorage.getItem('santa.cosseen') || '[]')) LOCK.seen.add(id); } catch (e) {}
const LKRAR = { stock: ['STOCK', '#9aa3ad'], common: ['COMMON', '#d8dde3'], rare: ['RARE', '#36a8ff'], 'very rare': ['VERY RARE', '#7b5cff'], import: ['IMPORT', '#ff3ad2'], exotic: ['EXOTIC', '#ffd23a'], 'black market': ['BLACK MARKET', '#ff3a3a'] };
const LKDESC = { slide: 'the slide tackle\'s plasma', melee: 'the swing trail + smash sheets', jetpack: 'the jetpack\'s flame', jetfeet: 'the jet flames at her feet', grind: 'rail grind sparks (rails soon)',
  head: 'on her head', back: 'on her back (it sways)', feet: 'on her feet', weapon: 'in her melee hand', hitstyle: 'the smash chain\'s moves (same power)' };
{ const st = document.createElement('style'); st.textContent = `
#locker { position: fixed; inset: 0; display: none; z-index: 40; pointer-events: none; font-family: system-ui, sans-serif; color: #fff; }
body.locker #locker { display: block; }
body.locker #select > *, body.locker #mm { display: none !important; }
body.locker #build { top: calc(max(10px, env(safe-area-inset-top)) + 76px); } /* (1001) the BUILD badge never sits under the header's BACK: it steps under the header + account line */
#locker .lkdrag { position: absolute; inset: 0; pointer-events: auto; touch-action: none; }
#locker .lkhd { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; gap: 10px; padding: max(10px, env(safe-area-inset-top)) 14px 8px; pointer-events: auto; }
#locker .lktt { flex: 1; font: 900 italic 22px/1 system-ui, sans-serif; letter-spacing: .2em; text-shadow: 0 0 10px rgba(54,244,255,.9), 2px 2px 0 #ff3ad2; }
#locker button { font: 800 12px/1 system-ui, sans-serif; letter-spacing: .12em; color: #36f4ff; background: rgba(8,10,20,.72); border: 1px solid rgba(54,244,255,.6); border-radius: 3px; padding: 9px 13px; }
#locker .lkpanel { position: absolute; left: 0; right: 0; bottom: 0; height: min(28vh, 236px); display: flex; flex-direction: column; gap: 6px; padding: 8px 10px max(10px, env(safe-area-inset-bottom));
  background: linear-gradient(rgba(6,7,16,0), rgba(6,7,16,.86) 14%, rgba(6,7,16,.94)); pointer-events: auto; box-sizing: border-box; }
#locker .lktabs { display: flex; gap: 6px; overflow-x: auto; overflow-y: hidden; flex: 0 0 auto; scrollbar-width: none; padding-top: 10px; }
#locker .lktabs::-webkit-scrollbar, #locker .lkgrid::-webkit-scrollbar { display: none; }
#locker .lktabs button { flex: 0 0 auto; padding: 7px 10px; font-size: 10px; color: #c9d4e0; border-color: rgba(255,255,255,.18); }
#locker .lktabs button.on { color: #000; background: #36f4ff; border-color: #36f4ff; }
#locker .lkgrid { flex: 1 1 auto; display: grid; grid-auto-flow: column; grid-auto-columns: 96px; gap: 8px; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; min-height: 0; }
#locker .lktile { position: relative; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; gap: 3px; padding: 8px; text-align: left; min-height: 0;
  color: #fff; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.14); border-bottom: 3px solid var(--rc); border-radius: 4px; }
#locker .lktile .sw { position: absolute; left: 8px; right: 8px; top: 8px; bottom: 34px; border-radius: 3px; background: var(--sw); opacity: .9; }
#locker .lktile b { font: 900 italic 11px/1.1 system-ui, sans-serif; letter-spacing: .06em; position: relative; }
#locker .lktile i { font: 700 8px/1 system-ui, sans-serif; letter-spacing: .1em; color: var(--rc); font-style: normal; position: relative; }
#locker .lktile.cur { border-color: #36f4ff; box-shadow: 0 0 0 1px #36f4ff inset, 0 0 14px rgba(54,244,255,.35); }
#locker .lktile.eq::after { content: '\\2713'; position: absolute; right: 6px; top: 5px; font: 900 13px/1 system-ui; color: #36f4ff; text-shadow: 0 0 6px #000; }
#locker .lktile.new::before { content: ''; position: absolute; left: 6px; top: 6px; width: 8px; height: 8px; border-radius: 50%; background: #ff3ad2; box-shadow: 0 0 6px #ff3ad2; z-index: 1; }
#locker .lkinfo { display: flex; align-items: center; gap: 10px; flex: 0 0 auto; min-height: 34px; }
#locker .lkinfo div { flex: 1; min-width: 0; }
#locker .lkinfo b { display: block; font: 900 italic 15px/1.1 system-ui, sans-serif; letter-spacing: .06em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#locker .lkinfo i { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font: 700 9px/1.3 system-ui, sans-serif; letter-spacing: .08em; color: #ffb0ec; font-style: normal; overflow: hidden; } /* (981) two lines: the odds fit */
#locker .lkinfo button.go { color: #000; background: #36f4ff; border-color: #36f4ff; }
#locker .lkinfo button.done { opacity: .55; }
@media (orientation: landscape) {
  #locker .lkpanel { left: auto; top: 0; height: auto; width: min(44vw, 430px); padding: max(10px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) 10px 12px;
    background: linear-gradient(90deg, rgba(6,7,16,0), rgba(6,7,16,.86) 10%, rgba(6,7,16,.94)); }
  #locker .lktabs { flex-wrap: wrap; overflow: visible; padding-top: 44px; }
  #locker .lkgrid { grid-auto-flow: row; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-columns: auto; grid-auto-rows: 92px; overflow-x: hidden; overflow-y: auto; }
  #locker .lkhd { right: min(44vw, 430px); } }
#locker .lkscrap { font: 900 italic 13px/1 system-ui, sans-serif; letter-spacing: .08em; color: #ffd23a; text-shadow: 0 0 8px rgba(255,210,58,.5); white-space: nowrap; }
#locker .lktile.lock .sw { opacity: .35; filter: grayscale(.6); }
#locker .lktile.lock b::after { content: ' 🔒'; font-size: 9px; }
#locker .lktile.bp .sw { outline: 2px dashed var(--rc); outline-offset: -4px; }
#locker .lktile.crate .sw { background: linear-gradient(135deg, #26203a, #0d0b14) !important; box-shadow: inset 0 0 0 2px #36f4ff, inset 0 0 18px rgba(54,244,255,.35); }
#locker .lktile.none { opacity: .6; }
#locker .lkid { position: absolute; left: 14px; right: 14px; top: calc(max(10px, env(safe-area-inset-top)) + 44px); display: flex; align-items: center; gap: 8px; pointer-events: auto; font: 800 11px/1.25 system-ui, sans-serif; letter-spacing: .14em; color: #c9d4e0; }
#locker .lkid b { font: 900 italic 14px/1 system-ui, sans-serif; letter-spacing: .12em; color: #fff; }
#locker .lkid button { padding: 5px 9px; font-size: 10px; }
#locker .lkid.err { color: #ff8a9a; letter-spacing: .04em; font-size: 10px; text-transform: none; }
#locker .lkredeem { display: none; gap: 6px; flex: 0 0 auto; }
#locker .lkfin { display: none; gap: 6px; flex: 0 0 auto; overflow-x: auto; scrollbar-width: none; padding: 1px; }
#locker .lkfin::-webkit-scrollbar { display: none; }
#locker.lkfinon .lkfin { display: flex; }
#locker .lkfin button { flex: 0 0 auto; position: relative; width: 38px; height: 38px; padding: 0; border-radius: 50%; border: 2px solid rgba(255,255,255,.18); background: var(--fs); }
#locker .lkfin button.on { border-color: #fff; box-shadow: 0 0 0 2px #36f4ff, 0 0 12px rgba(54,244,255,.6); }
#locker .lkfin button.lock { opacity: .38; filter: grayscale(.4); }
#locker .lkfin button.lock::after { content: '🔒'; position: absolute; right: -3px; bottom: -3px; font-size: 10px; }
#locker .lkfin button.base { background: repeating-linear-gradient(45deg, #2a2a34 0 5px, #15151c 5px 10px); }
#locker .lkfin button.base::before { content: 'BASE'; position: absolute; inset: 0; display: grid; place-items: center; font: 900 8px/1 system-ui; letter-spacing: .08em; color: #c9d4e0; }
#locker.lkshop .lkredeem { display: flex; }
#locker .lkredeem input { flex: 1; min-width: 0; font: 800 13px/1 system-ui, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: #fff; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.22); border-radius: 3px; padding: 8px 10px; }
#locker .lkredeem input::placeholder { color: rgba(255,255,255,.35); letter-spacing: .1em; }
@media (orientation: landscape) { #locker .lkid { right: min(44vw, 430px); } }
#locker .lkid button.save { color: #000; background: #ffd23a; border-color: #ffd23a; }
#locker .lkid button.saved { color: #5dff9a; border-color: rgba(93,255,154,.6); }
#locker .lkacct { position: absolute; left: 50%; top: 46%; transform: translate(-50%, -50%); display: none; flex-direction: column; gap: 9px; width: min(340px, 90vw); max-height: 86vh; overflow-y: auto;
  padding: 18px 18px 14px; background: rgba(8,8,18,.96); border: 1px solid #ffd23a; border-radius: 6px; box-shadow: 0 0 30px rgba(255,210,58,.3); pointer-events: auto; box-sizing: border-box; z-index: 2; }
#locker .lkacct.on { display: flex; }
#locker .lkacct h3 { margin: 0; font: 900 italic 20px/1.05 system-ui, sans-serif; letter-spacing: .08em; color: #ffd23a; }
#locker .lkacct p { margin: 0; font: 700 11px/1.4 system-ui, sans-serif; letter-spacing: .04em; color: #c9d4e0; }
#locker .lkacct p.warn { color: #ffb0ec; } #locker .lkacct p.err { color: #ff8a9a; } #locker .lkacct p.ok { color: #5dff9a; }
#locker .lkacct button { width: 100%; padding: 11px 12px; font-size: 12px; }
#locker .lkacct button.g { color: #111; background: #fff; border-color: #fff; } #locker .lkacct button.a { color: #fff; background: #000; border-color: #888; }
#locker .lkacct button.link { width: auto; align-self: center; background: none; border: none; color: #36f4ff; text-decoration: underline; padding: 4px; font-size: 11px; }
#locker .lkacct .row { display: flex; gap: 6px; } #locker .lkacct .row button { width: auto; flex: 0 0 auto; }
#locker .lkacct input { flex: 1; min-width: 0; font: 700 13px/1 system-ui, sans-serif; color: #fff; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.22); border-radius: 3px; padding: 9px 10px; }
#locker .lkacct .or { text-align: center; font: 800 9px/1 system-ui; letter-spacing: .3em; color: #667; }
@media (orientation: landscape) { #locker .lkacct { left: calc((100vw - min(44vw, 430px)) / 2); max-width: calc(100vw - min(44vw, 430px) - 24px); } }
#locker .lktile.feat { border-color: rgba(255,210,58,.55); }
#locker .lktile.feat::after { content: 'FEATURED'; position: absolute; right: 6px; top: 6px; font: 900 7px/1 system-ui; letter-spacing: .14em; color: #000; background: #ffd23a; padding: 3px 4px; border-radius: 2px; }
#locker .lkcard { position: absolute; left: 50%; top: 42%; transform: translate(-50%, -50%); display: none; flex-direction: column; align-items: center; gap: 8px; min-width: 240px; max-width: 86vw;
  padding: 18px 20px 14px; background: rgba(8,8,18,.94); border: 1px solid var(--rc, #36f4ff); border-radius: 6px; box-shadow: 0 0 30px color-mix(in srgb, var(--rc, #36f4ff) 45%, transparent); pointer-events: auto; text-align: center; }
#locker .lkcard.on { display: flex; animation: lkPop .28s cubic-bezier(.2,1.6,.4,1); }
#locker .lkcard em { font: 800 10px/1 system-ui, sans-serif; letter-spacing: .24em; color: #c9d4e0; font-style: normal; }
#locker .lkcard b { font: 900 italic 24px/1.05 system-ui, sans-serif; letter-spacing: .05em; color: var(--rc, #fff); text-shadow: 0 0 12px color-mix(in srgb, var(--rc, #fff) 60%, transparent); }
#locker .lkcard i { font: 700 10px/1.3 system-ui, sans-serif; letter-spacing: .1em; color: #ffb0ec; font-style: normal; }
#locker .lkcard div { display: flex; gap: 8px; margin-top: 4px; }
@keyframes lkPop { from { transform: translate(-50%, -50%) scale(.6); opacity: 0; } to { transform: translate(-50%, -50%) scale(1); opacity: 1; } }`; document.head.appendChild(st); }
function lkSlots() { return ['_crates', '_shop', ...COS.slots, ...COS.accSlots]; } /* (983) + the SHOP */
COS.names._shop = 'SHOP'; /* (981) CRATES first */
COS.names._crates = 'CRATES';
function lkSwatch(it) { if (it.finish) { const f = cosFinish(it); if (f) return lkFinSw(f); } /* (1003) a variant: its finish */ if (it.tint) { const c = it.tint.map(v => Math.round(v * 255)).join(','); return 'linear-gradient(135deg, rgba(' + c + ',.95), rgba(' + c + ',.25) 70%, #fff 140%)'; }
  if (it.rarity === 'stock') return it.slot === 'slide' || it.slot === 'melee' || it.slot === 'jetpack' || it.slot === 'jetfeet' || it.slot === 'grind' ? 'linear-gradient(135deg, #36e8ff, #ff3ad2)' : 'repeating-linear-gradient(45deg, rgba(255,255,255,.06) 0 6px, transparent 6px 12px)';
  return 'linear-gradient(135deg, ' + (LKRAR[it.rarity] || LKRAR.common)[1] + ', #15121c 80%)'; }
function lkBuild() { if (LOCK.el) return LOCK.el; const L = document.createElement('div'); L.id = 'locker';
  L.innerHTML = '<div class="lkdrag"></div><div class="lkhd"><button class="lkback">&#9664; BACK</button><div class="lktt">LOCKER</div><div class="lkscrap"></div></div><div class="lkcard"></div><div class="lkid"></div><div class="lkacct"></div>'
    + '<div class="lkpanel"><div class="lktabs"></div><div class="lkfin"></div><div class="lkredeem"><input maxlength="40" placeholder="GOT A CODE?" autocomplete="off" autocapitalize="characters" spellcheck="false"><button>REDEEM</button></div><div class="lkgrid"></div><div class="lkinfo"><div><b></b><i></i></div><button class="lkeq">EQUIP</button></div></div>';
  document.body.appendChild(L); LOCK.el = L; LOCK.scrapEl = L.querySelector('.lkscrap'); LOCK.card = L.querySelector('.lkcard'); LOCK.idEl = L.querySelector('.lkid'); LOCK.finEl = L.querySelector('.lkfin'); LOCK.finEl.addEventListener('pointerdown', e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; e.preventDefault(); lkPreview(b.dataset.id); }); LOCK.acctEl = L.querySelector('.lkacct'); LOCK.acctEl.addEventListener('pointerdown', e => e.stopPropagation()); LOCK.acctEl.addEventListener('keydown', e => e.stopPropagation()); LOCK.rdIn = L.querySelector('.lkredeem input');
  L.querySelector('.lkredeem').addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target.tagName === 'BUTTON') { e.preventDefault(); lkRedeem(LOCK.rdIn.value); } }); /* (988) the REDEEM box */
  LOCK.rdIn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') lkRedeem(LOCK.rdIn.value); });
  LOCK.idEl.addEventListener('pointerdown', e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.dataset.a === 'acct') lkAcct('main'); else lkCopyTag(); }); LOCK.tabs = L.querySelector('.lktabs'); LOCK.grid = L.querySelector('.lkgrid'); LOCK.info = L.querySelector('.lkinfo'); LOCK.eqB = L.querySelector('.lkeq');
  const tap = (el, f) => el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { audio(); } catch (er) {} f(e); });
  tap(L.querySelector('.lkback'), () => lockerClose());
  tap(LOCK.eqB, () => lkEquip());
  LOCK.tabs.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); lkSlot(b.dataset.s); });
  LOCK.grid.addEventListener('pointerdown', e => { e.stopPropagation(); const b = e.target.closest('.lktile'); LOCK.press = b ? { id: b.dataset.id, x: e.clientX, y: e.clientY } : null; });
  LOCK.grid.addEventListener('pointerup', e => { e.stopPropagation(); const p = LOCK.press; LOCK.press = null; if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 12) lkPreview(p.id); }); /* a tap, not a scroll */
  LOCK.grid.addEventListener('scroll', () => { LOCK.scroll[LOCK.slot] = [LOCK.grid.scrollLeft, LOCK.grid.scrollTop]; }, { passive: true });
  const D = L.querySelector('.lkdrag'); /* THE TURNTABLE: drag sideways to spin her */
  D.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LOCK.drag = { x: e.clientX, s: LOCK.spin, id: e.pointerId }; try { D.setPointerCapture(e.pointerId); } catch (er) {} });
  D.addEventListener('pointermove', e => { e.stopPropagation(); if (LOCK.drag && LOCK.drag.id === e.pointerId) LOCK.spin = LOCK.drag.s + (e.clientX - LOCK.drag.x) * .012; });
  D.addEventListener('pointerup', e => { const g = LOCK.drag; LOCK.drag = null; if (g && Math.abs(e.clientX - g.x) < 8 && LOCK.slot[0] !== '_') { const s = LOCK.slot; if (LOCK.saved && COS.eq[s] !== LOCK.saved[s]) { lkRevert(s); lkDraw(true); } } }); /* (1004) a TAP on the stage (not a drag) = back to what's equipped */
  D.addEventListener('pointercancel', () => { LOCK.drag = null; });
  addEventListener('resize', () => { if (LOCK.open) lkRestoreScroll(); }); /* a turn of the phone: CSS re-lays the panel; keep the scroll */
  return L; }
function lockerOpen() { if (!selecting) return; lkBuild(); try { mmClose(true); } catch (e) {} LOCK.open = true; LOCK.saved = Object.assign({}, COS.eq); LOCK.spin = 0; LOCK.t = 0; if (ACCT.crates.length) LOCK.slot = '_crates'; /* (981) crates waiting: open on them */
  document.body.classList.add('locker'); lkFxStage(true); lkDraw(); try { sfxSet('ui', .5, 1.1, 1.2); } catch (e) {} }
function lockerClose() { if (!LOCK.open) return; lkAcct('close'); lkRevert(LOCK.slot); lkCrateDrop(); LOCK.opening = null; if (LOCK.card) LOCK.card.classList.remove('on'); LOCK.sel = null; LOCK.open = false; document.body.classList.remove('locker'); lkFxStage(false); lkSaveSeen();
  try { sfxSet('ui', .4, .9, 1); } catch (e) {} try { mmOpen('main'); } catch (e) {} }
function lkRevert(slot) { if (!LOCK.saved) return; if (LOCK.tmp && LOCK.tmp !== slot) { const t = LOCK.tmp; LOCK.tmp = null; lkRevert(t); } const id = LOCK.saved[slot]; if (id && COS.eq[slot] !== id) { COS.eq[slot] = id; cosApply(slot); } }
function lkSlot(s) { if (s === LOCK.slot || LOCK.opening) return; lkRevert(LOCK.slot); LOCK.slot = s; LOCK.sel = null; LOCK.t = 0; try { sfxSet('ui', .35, 1.2, 1.3); } catch (e) {} lkDraw(); }
function lkPreview(id) { if (/^[cbxs]:/.test(id)) { lkCratePick(id); return; } const it = cosItem(id); if (!it) return; COS.eq[it.slot] = id; cosApply(it.slot); LOCK.t = 0; if (!LOCK.seen.has(id)) { LOCK.seen.add(id); lkSaveSeen(); }
  try { sfxSet('ui', .4, 1.3, 1.4); } catch (e) {} lkDraw(true); }
function lkEquip() { if (LOCK.slot === '_crates') { lkCrateAct(); return; } if (LOCK.slot === '_shop') { if ((LOCK.sel || '').startsWith('s:')) lkShopBuy(LOCK.sel.slice(2)); return; } const s = LOCK.slot, id = COS.eq[s]; if (!LOCK.saved || LOCK.saved[s] === id) return;
  if (!cosOwned(id)) { const it = cosItem(id); try { mmToast('LOCKED · a blueprint from ' + ((it && it.series) || '').toUpperCase() + ' SERIES crates'); } catch (e) {} return; } LOCK.saved[s] = id;
  try { localStorage.setItem(COS.key, JSON.stringify(LOCK.saved)); } catch (e) {} try { sfxSet('clang', .25, 1.5, 1.6); } catch (e) {} if (typeof haptic === 'function') haptic(15); lkDraw(true); }
function cosPremMul(it) { return it && (it.rarity === 'exotic' || it.rarity === 'black market' || /:(holo|void)$/.test(it.id)) ? 4 : 1; } /* (1013) PREMIUM blueprints cost 4 x (the server's cos_premium) */
function lkSaveSeen() { try { localStorage.setItem('santa.cosseen', JSON.stringify([...LOCK.seen])); } catch (e) {} }
function lkRestoreScroll() { const sc = LOCK.scroll[LOCK.slot]; if (!sc) return; requestAnimationFrame(() => { LOCK.grid.scrollLeft = sc[0]; LOCK.grid.scrollTop = sc[1]; }); }
function lkDraw(keepScroll) { const s = LOCK.slot, items = cosStyles(s), cur = COS.eq[s], eq = LOCK.saved ? LOCK.saved[s] : cur;
  if (LOCK.scrapEl) LOCK.scrapEl.textContent = ACCT.profile ? ACCT.profile.scrap + ' SCRAP' : ''; lkDrawId(); LOCK.el.classList.toggle('lkshop', s === '_shop'); if (s === '_shop' || s === '_crates') LOCK.el.classList.remove('lkfinon');
  if (s === '_shop') { lkDrawTabs(); lkDrawShop(); if (keepScroll || LOCK.scroll[s]) lkRestoreScroll(); return; }
  if (s === '_crates') { lkDrawTabs(); lkDrawCrates(); if (keepScroll || LOCK.scroll[s]) lkRestoreScroll(); return; }
  lkDrawTabs(); lkDrawItems(keepScroll); }
function lkDrawTabs() { const s = LOCK.slot;
  LOCK.tabs.innerHTML = lkSlots().map(k => '<button data-s="' + k + '" class="' + (k === s ? 'on' : '') + '">' + (COS.names[k] || k.toUpperCase()) + (k === '_crates' ? (ACCT.crates.length ? ' ' + ACCT.crates.length : '') : cosBases(k).some(i => !LOCK.seen.has(i.id) && i.rarity !== 'stock') ? ' &#8226;' : '') + '</button>').join('');
  { const el = LOCK.tabs.querySelector('.on'); if (el && el.scrollIntoView) try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} } }
function lkDrawItems(keepScroll) { const s = LOCK.slot, items = cosBases(s), cur = COS.eq[s], eq = LOCK.saved ? LOCK.saved[s] : cur, bOf = id => { const x = cosItem(id); return x && x.base ? x.base : id; }, curB = bOf(cur), eqB = bOf(eq); /* (1003) one tile per BASE item; its finishes in the row above */
  LOCK.grid.innerHTML = items.map(it => { const R = LKRAR[it.rarity] || LKRAR.common, V = cosVariants(it.id), nOwn = V.filter(v => cosOwned(v.id)).length, any = cosOwned(it.id) || nOwn > 0;
    return '<button class="lktile' + (it.id === curB ? ' cur' : '') + (it.id === eqB ? ' eq' : '') + (!LOCK.seen.has(it.id) && it.rarity !== 'stock' ? ' new' : '') + (any ? '' : ' lock') + '" data-id="' + it.id + '" style="--rc:' + R[1] + ';--sw:' + lkSwatch(it) + '"><span class="sw"></span><b>' + it.name + '</b><i>' + R[0] + (V.length ? ' · ' + nOwn + '/' + V.length + ' FINISHES' : '') + '</i></button>'; }).join('');
  lkDrawFinishes(curB);
  const it = cosItem(cur), R = it ? LKRAR[it.rarity] || LKRAR.common : null;
  LOCK.info.querySelector('b').textContent = it ? it.name : ''; LOCK.info.querySelector('b').style.color = R ? R[1] : '#fff';
  LOCK.info.querySelector('i').textContent = (R ? R[0] + ' · ' : '') + (COS.names[s] || s) + ' · ' + (LKDESC[s] || ''); { const mt = it && cosOwned(it.id) ? cosModText(it.id) : ''; if (mt) LOCK.info.querySelector('i').textContent = (R ? R[0] + ' · ' : '') + mt; } /* (1003) her copy's modifiers */
  const own = cosOwned(cur), done = cur === eq; LOCK.eqB.textContent = !own ? 'LOCKED' : done ? 'EQUIPPED' : 'EQUIP'; LOCK.eqB.className = 'lkeq ' + (done || !own ? 'done' : 'go');
  if (!own && it) LOCK.info.querySelector('i').textContent = (R ? R[0] + ' · ' : '') + (it.nfs ? 'EXCLUSIVE · only from a gift code or a gift' : 'LOCKED · from ' + String(it.series || '').toUpperCase() + ' SERIES crates or the shop');
  if (keepScroll || LOCK.scroll[s]) lkRestoreScroll(); }
// ---- (981) THE CRATES TAB: her unopened crates (tap = the series' odds, OPEN) and blueprints (tap = preview it on her, BUILD for its SCRAP cost)
function lkOddsText(series) { const L = ACCT.odds.filter(o => o.series === series); return L.length ? L.map(o => (LKRAR[o.rarity] || [o.rarity.toUpperCase()])[0] + ' ' + (o.chance * 100).toFixed(1) + '%').join(' · ') : 'odds load when online'; }
function lkDrawCrates() { const C = ACCT.crates, B = ACCT.bps, sel = LOCK.sel || ''; let h = '';
  for (const c of C) h += '<button class="lktile crate' + (sel === 'c:' + c.id ? ' cur' : '') + '" data-id="c:' + c.id + '" style="--rc:#36f4ff"><span class="sw"></span><b>' + String(c.series).toUpperCase() + ' CRATE</b><i>TAP TO OPEN</i></button>';
  for (const b of B) { const it = cosItem(b.item_id); if (!it) continue; const R = LKRAR[it.rarity] || LKRAR.common;
    h += '<button class="lktile bp' + (sel === 'b:' + b.id ? ' cur' : '') + '" data-id="b:' + b.id + '" style="--rc:' + R[1] + ';--sw:' + lkSwatch(it) + '"><span class="sw"></span><b>' + it.name + '</b><i>BLUEPRINT · ' + R[0] + '</i></button>'; }
  if (!h) h = '<button class="lktile none" data-id="x:none" style="--rc:#555"><span class="sw"></span><b>' + (ACCT.st === 'in' ? 'NO CRATES YET' : ACCT.st === 'offline' ? 'OFFLINE' : 'SIGNING IN...') + '</b><i>' + (ACCT.st === 'in' ? 'EARNED FREE BY PLAYING' : 'CRATES NEED THE SERVER') + '</i></button>';
  LOCK.grid.innerHTML = h; const bI = LOCK.info.querySelector('b'), iI = LOCK.info.querySelector('i');
  if (sel.startsWith('c:')) { const c = C.find(x => 'c:' + x.id === sel); bI.textContent = c ? String(c.series).toUpperCase() + ' SERIES CRATE' : ''; bI.style.color = '#36f4ff'; iI.textContent = c ? 'ODDS: ' + lkOddsText(c.series) : '';
    LOCK.eqB.textContent = 'OPEN'; LOCK.eqB.className = 'lkeq ' + (c ? 'go' : 'done'); return; }
  if (sel.startsWith('b:')) { const b = B.find(x => 'b:' + x.id === sel), it = b && cosItem(b.item_id), R = it ? LKRAR[it.rarity] || LKRAR.common : null, cost = it && ACCT.costs[it.rarity] ? ACCT.costs[it.rarity].build_cost * cosPremMul(it) : null, have = ACCT.profile ? ACCT.profile.scrap : 0;
    bI.textContent = it ? it.name : ''; bI.style.color = R ? R[1] : '#fff'; iI.textContent = it ? 'BLUEPRINT · ' + R[0] + ' · ' + (COS.names[it.slot] || it.slot) + (cost != null ? ' · build ' + cost + ' SCRAP (you have ' + have + ')' : '') : '';
    const ok = cost != null && have >= cost; LOCK.eqB.textContent = cost == null ? 'BUILD' : ok ? 'BUILD ' + cost : 'NEED ' + cost; LOCK.eqB.className = 'lkeq ' + (ok ? 'go' : 'done'); return; }
  bI.textContent = 'CRATES'; bI.style.color = '#fff'; iI.textContent = 'earned free by playing · a crate opens to a BLUEPRINT · build it with SCRAP'; LOCK.eqB.textContent = 'OPEN'; LOCK.eqB.className = 'lkeq done'; }
function lkCratePick(id) { if (id === 'x:none') return; if (LOCK.tmp) { const t = LOCK.tmp; LOCK.tmp = null; lkRevert(t); } LOCK.sel = id;
  if (id.startsWith('s:') || id.startsWith('b:')) { const b = id.startsWith('b:') && ACCT.bps.find(x => 'b:' + x.id === id), it = id.startsWith('s:') ? cosItem(id.slice(2)) : b && cosItem(b.item_id); if (it) { COS.eq[it.slot] = it.id; cosApply(it.slot); LOCK.tmp = it.slot; } } /* see it on her */
  try { sfxSet('ui', .4, 1.3, 1.4); } catch (e) {} lkDraw(true); }
function lkCrateAct() { const sel = LOCK.sel || ''; if (LOCK.opening) return;
  if (sel.startsWith('c:')) lkOpen(+sel.slice(2)); else if (sel.startsWith('b:')) lkMake(+sel.slice(2)); }
async function lkMake(id) { const b = ACCT.bps.find(x => x.id === id), it = b && cosItem(b.item_id); if (!it) return; const cost = ACCT.costs[it.rarity] ? ACCT.costs[it.rarity].build_cost * cosPremMul(it) : 0;
  if (ACCT.profile && ACCT.profile.scrap < cost) { try { mmToast('NOT ENOUGH SCRAP · ' + cost + ' needed'); } catch (e) {} return; }
  try { const r = await acctRpc('cos_build', { p_blueprint: id }); ACCT.owned.add(r.item_id); try { localStorage.setItem('santa.sb.inv', JSON.stringify([...ACCT.owned])); } catch (e) {}
    if (ACCT.profile) ACCT.profile.scrap = r.scrap; LOCK.sel = null; try { sfxSet('clang', .3, 1.2, 1.3); } catch (e) {} if (typeof haptic === 'function') haptic(25);
    lkCard({ rc: (LKRAR[it.rarity] || LKRAR.common)[1], em: 'BUILT', b: it.name, i: 'yours now · equip it in ' + (COS.names[it.slot] || it.slot), item: it }); await acctEco(); }
  catch (e) { try { mmToast('BUILD FAILED · ' + (e.message || 'offline')); } catch (er) {} } }
const LKCOL = new THREE.Color();
function lkOpen(id) { if (LOCK.opening || ACCT.st !== 'in') { if (ACCT.st !== 'in') try { mmToast('OPENING NEEDS THE SERVER · ' + ACCT.st.toUpperCase()); } catch (e) {} return; }
  if (LOCK.tmp) { const t = LOCK.tmp; LOCK.tmp = null; lkRevert(t); }
  const O = LOCK.opening = { id, t: 0, res: null, err: null, done: false }; cineStart(O); /* (1011) THE CINEMATIC (08c) */
  acctRpc('cos_open', { p_crate: id }).then(r => { O.res = r; }).catch(e => { O.err = e.message || 'offline'; }); }
function lkOpenTick(dt) { cineTick(dt); } /* (1011) the cinematic (08c) runs the opening now */
function lkCrateDrop() { const O = LOCK.opening; if (O && O.g && O.g.parent) O.g.parent.remove(O.g); if (typeof cineEnd === 'function') cineEnd(); }
function lkCard(o) { const C = LOCK.card; C.style.setProperty('--rc', o.rc); C.innerHTML = '<em>' + o.em + '</em><b></b><i></i><div>' + (o.item ? (o.owned ? '<button class="eq">EQUIP</button>' : o.bp || !CINE.on ? '<button class="pv">' + (CINE.on ? 'BUILD IT' : 'SEE IT ON HER') + '</button>' : '') : '') + '<button class="ok">OK</button></div>';
  C.querySelector('b').textContent = o.b; C.querySelector('i').textContent = o.i; C.classList.remove('on'); void C.offsetWidth; C.classList.add('on');
  const close = () => { C.classList.remove('on'); if (typeof cineEnd === 'function') cineEnd(); LOCK.opening = null; acctEco().catch(() => {}); };
  const eq = C.querySelector('.eq'); if (eq) eq.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const it = o.item; if (LOCK.saved && it) { LOCK.saved[it.slot] = it.id; LOCK.tmp = null; try { localStorage.setItem(COS.key, JSON.stringify(LOCK.saved)); } catch (er) {} } try { sfxSet('clang', .25, 1.5, 1.6); } catch (er) {} if (typeof haptic === 'function') haptic(15); close(); lkDraw(true); }); /* (1011) a direct drop: EQUIP it from the card */
  C.querySelector('.ok').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); close(); lkDraw(true); });
  const pv = C.querySelector('.pv'); if (pv) pv.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); close(); LOCK.sel = o.bp ? 'b:' + o.bp : null;
    if (o.bp) { LOCK.slot = '_crates'; lkCratePick('b:' + o.bp); } else { lkSlot(o.item.slot); lkPreview(o.item.id); } }); }
// (988) her PLAYER TAG (so a friend can read it out) with COPY; or, when not signed in, the readable reason (03f acctWhy)
function lkDrawId() { const E = LOCK.idEl; if (!E) return; const tag = ACCT.profile && ACCT.profile.tag;
  if (ACCT.st === 'in' && tag) { const saved = ACCT.user && !ACCT.user.anon; E.className = 'lkid'; E.innerHTML = 'YOUR TAG <b></b><button>COPY</button>' + (saved ? '<button class="saved" data-a="acct">&#10003; SAVED</button>' : '<button class="save" data-a="acct">SAVE</button>'); E.querySelector('b').textContent = tag; return; } /* (998) SAVE YOUR STUFF */
  E.className = 'lkid' + (ACCT.lastErr ? ' err' : ''); E.textContent = !ACCT.on ? 'ACCOUNT OFF (test run)' : ACCT.lastErr ? 'ACCOUNT: ' + ACCT.lastErr : ACCT.st === 'in' ? '' : 'ACCOUNT: signing in...'; }
function lkCopyTag() { const tag = ACCT.profile && ACCT.profile.tag; if (!tag) return; const done = () => { try { mmToast('TAG COPIED · ' + tag); } catch (e) {} };
  try { navigator.clipboard.writeText(tag).then(done, () => { try { mmToast('YOUR TAG: ' + tag); } catch (e) {} }); } catch (e) { try { mmToast('YOUR TAG: ' + tag); } catch (er) {} } }
// (988) REDEEM a gift code (cos_redeem: case doesn't matter; the server answers ok or a reason)
async function lkRedeem(code) { code = String(code || '').trim(); if (!code || LOCK.redeeming) return; if (ACCT.st !== 'in') { try { mmToast('CODES NEED THE SERVER · ' + (ACCT.lastErr || ACCT.st)); } catch (e) {} return; }
  LOCK.redeeming = true; try { const r = await acctRpc('cos_redeem', { p_code: code });
    if (!r || !r.ok) { try { mmToast('CODE: ' + ((r && r.reason) || 'no luck').toUpperCase()); } catch (e) {} if (typeof haptic === 'function') haptic(10); return; }
    for (const id of r.items || []) ACCT.owned.add(id); try { localStorage.setItem('santa.sb.inv', JSON.stringify([...ACCT.owned])); } catch (e) {} if (ACCT.profile && r.scrap) ACCT.profile.scrap += r.scrap;
    LOCK.rdIn.value = ''; try { LOCK.rdIn.blur(); } catch (e) {} try { sfxSet('clang', .3, 1.2, 1.3); } catch (e) {} if (typeof haptic === 'function') haptic(25);
    const it = cosItem((r.items || [])[0]), more = (r.items || []).length > 1 ? ' + ' + ((r.items.length - 1) + ' more') : '';
    lkCard({ rc: it ? (LKRAR[it.rarity] || LKRAR.common)[1] : '#ffd23a', em: 'GIFT', b: it ? it.name + more : '+' + r.scrap + ' SCRAP', i: (r.note ? r.note + ' · ' : '') + (it && r.scrap ? '+' + r.scrap + ' SCRAP · ' : '') + (it ? 'yours now · equip it in ' + (COS.names[it.slot] || it.slot) : 'added to your SCRAP'), item: it || undefined });
    acctEco().catch(() => {}); }
  catch (e) { try { mmToast('COULD NOT REDEEM · ' + (e.message || 'offline')); } catch (er) {} } finally { LOCK.redeeming = false; } }
// ---- (1003) the FINISH row: the selected base item + its 9 finishes as swatches (owned bright, locked dim + a lock); tap = preview it on her
function lkFinSw(f) { const P = f.paint, h = n => '#' + n.toString(16).padStart(6, '0');
  if (f.holo) return 'conic-gradient(from 30deg, #ff7ad8, #7bd8ff, #b6ff7a, #ffe07a, #ff7ad8)'; if (f.id === 'chrome') return 'linear-gradient(135deg, #fafcff, #8a90a0 45%, #e8ecf4 60%, #6a707c)';
  return 'radial-gradient(circle at 35% 30%, ' + h(P.glow) + ', ' + h(P.dark) + ' 70%)'; }
function lkDrawFinishes(baseId) { const E = LOCK.finEl; if (!E) return; const V = cosVariants(baseId), cur = COS.eq[LOCK.slot];
  LOCK.el.classList.toggle('lkfinon', V.length > 0); if (!V.length) { E.innerHTML = ''; return; }
  E.innerHTML = '<button class="base' + (cur === baseId ? ' on' : '') + (cosOwned(baseId) ? '' : ' lock') + '" data-id="' + baseId + '" title="BASE"></button>'
    + V.map(v => { const f = cosFinish(v); return '<button class="' + (cur === v.id ? 'on' : '') + (cosOwned(v.id) ? '' : ' lock') + '" data-id="' + v.id + '" title="' + f.name + '" style="--fs:' + lkFinSw(f) + '"></button>'; }).join(''); }
// ---- (998) THE ACCOUNT PANEL (step 6): SAVE YOUR STUFF (link the guest: same player, same items), SIGN IN (another saved account), SIGNED IN + sign out
function lkAcct(view, msg, cls) { const E = LOCK.acctEl; if (!E) return; LOCK.acctView = view; if (view === 'close') { E.classList.remove('on'); return; }
  const P = ACCT.providers || {}, U = ACCT.user, saved = U && !U.anon, g = acctProv('google'), a = acctProv('apple'), em = P.email !== false;
  const line = (m, c) => m ? '<p class="' + (c || '') + '">' + m.replace(/</g, '&lt;') + '</p>' : '';
  let h = '';
  if (ACCT.st !== 'in') h = '<h3>ACCOUNT</h3>' + line(ACCT.lastErr ? 'Not signed in: ' + ACCT.lastErr : 'Signing in as a guest... try again in a moment.', ACCT.lastErr ? 'err' : '') + '<button data-a="retry">TRY AGAIN NOW</button><button class="link" data-a="close">CLOSE</button>';
  else if (saved) h = '<h3>ACCOUNT · SAVED</h3>' + line('Signed in' + (U.providers.length ? ' with ' + U.providers.filter(x => x !== 'anonymous').map(x => x.toUpperCase()).join(' + ') : '') + (U.email ? ' · ' + U.email : '') + '. Your items, crates and SCRAP are on this account, on every device.', 'ok')
    + line('Tag: ' + ((ACCT.profile && ACCT.profile.tag) || '')) + '<button data-a="signout">SIGN OUT</button>' + line('Signing out leaves your stuff on the account; sign in again to get it back. This phone starts a new guest.', 'warn') + '<button class="link" data-a="close">CLOSE</button>';
  else if (view === 'signin') h = '<h3>SIGN IN</h3>' + line('For an account you already saved on another device.') + line('This REPLACES the guest on this device: anything this guest has stays with the guest, not your account.', 'warn')
    + (g ? '<button class="g" data-a="sg">SIGN IN WITH GOOGLE</button>' : '') + (a ? '<button class="a" data-a="sa">SIGN IN WITH APPLE</button>' : '')
    + (em ? '<div class="or">OR AN EMAIL LINK</div><div class="row"><input type="email" placeholder="your@email" autocomplete="email" autocapitalize="off" spellcheck="false"><button data-a="se">SEND</button></div>' : '')
    + '<button class="link" data-a="main">BACK</button>';
  else h = '<h3>SAVE YOUR STUFF</h3>' + line('Link an account and this guest keeps every item, crate and SCRAP, safe and on every device.')
    + (g ? '<button class="g" data-a="lg">CONTINUE WITH GOOGLE</button>' : '') + (a ? '<button class="a" data-a="la">CONTINUE WITH APPLE</button>' : '')
    + (em ? '<div class="or">OR WITH EMAIL</div><div class="row"><input type="email" placeholder="your@email" autocomplete="email" autocapitalize="off" spellcheck="false"><button data-a="le">SAVE</button></div>' : '')
    + (!g && !a && !em ? line('No sign-in methods are switched on in Supabase yet.', 'err') : '') + '<button class="link" data-a="signin">ALREADY SAVED ON ANOTHER DEVICE? SIGN IN</button><button class="link" data-a="close">NOT NOW</button>';
  if (ACCT.linkErr && view !== 'signin') { msg = msg || ACCT.linkErr; cls = cls || 'err'; ACCT.linkErr = ''; }
  E.innerHTML = h + line(msg, cls); E.classList.add('on'); E.onpointerdown = ev => { const b = ev.target.closest('button'); if (!b) return; ev.preventDefault(); lkAcctDo(b.dataset.a); }; }
async function lkAcctDo(a) { const v = LOCK.acctView, inp = LOCK.acctEl.querySelector('input'), val = inp ? inp.value : '';
  const busy = t => lkAcct(v, t), fail = e => lkAcct(v, (e && e.message) || 'that didn\'t work', 'err');
  try { if (a === 'close') return lkAcct('close'); if (a === 'main' || a === 'signin') return lkAcct(a); if (a === 'retry') { acctSync(true); return lkAcct('close'); }
    if (a === 'signout') { acctSignOutSaved(); return lkAcct('close'); }
    if (a === 'lg' || a === 'la') { busy('Opening ' + (a === 'lg' ? 'Google' : 'Apple') + '...'); return await acctLinkOAuth(a === 'lg' ? 'google' : 'apple'); }
    if (a === 'sg' || a === 'sa') { busy('Opening ' + (a === 'sg' ? 'Google' : 'Apple') + '...'); return acctSignInOAuth(a === 'sg' ? 'google' : 'apple'); }
    if (a === 'le') { busy('Sending the link...'); return lkAcct(v, await acctLinkEmail(val), 'ok'); }
    if (a === 'se') { busy('Sending the link...'); return lkAcct(v, await acctSignInEmail(val), 'ok'); } }
  catch (e) { fail(e); } }
function lkRefresh() { if (LOCK.open && !LOCK.opening) lkDraw(true); else if (LOCK.open && LOCK.scrapEl && ACCT.profile) LOCK.scrapEl.textContent = ACCT.profile.scrap + ' SCRAP'; }
// ---- (983) THE ITEM SHOP tab (docs/COSMETICS.md 3.3): today's rotation from the server (cos_shop) -- 2 FEATURED (the week) + 4 DAILY; exact items,
// tap = see it on her, BUY with SCRAP (cos_buy re-checks the rotation, the price and her SCRAP on the server). CREDITS (real money) come later.
function lkLeft(iso) { const ms = Date.parse(iso) - Date.now(); if (!(ms > 0)) return 'soon'; const h = Math.floor(ms / 3.6e6), m = Math.floor(ms / 6e4) % 60; return h >= 24 ? Math.floor(h / 24) + 'd ' + (h % 24) + 'h' : h + 'h ' + m + 'm'; }
function lkShopRows() { const S = ACCT.shop; if (!S) return []; return [...(S.featured || []).map(e => Object.assign({ row: 'featured' }, e)), ...(S.daily || []).map(e => Object.assign({ row: 'daily' }, e))]; }
function lkDrawShop() { const L = lkShopRows(), sel = LOCK.sel || ''; let h = '';
  for (const e of L) { const it = cosItem(e.item_id); if (!it) continue; const R = LKRAR[it.rarity] || LKRAR.common, own = ACCT.owned.has(it.id);
    h += '<button class="lktile' + (e.row === 'featured' ? ' feat' : '') + (own ? ' eq' : '') + (sel === 's:' + it.id ? ' cur' : '') + '" data-id="s:' + it.id + '" style="--rc:' + R[1] + ';--sw:' + lkSwatch(it) + '"><span class="sw"></span><b>' + it.name + '</b><i>' + (COS.names[it.slot] || it.slot) + ' · ' + (own ? 'OWNED' : e.price_scrap + ' SCRAP') + '</i></button>'; } /* the slot on the tile: several EMBERs can be on sale */
  if (!h) h = '<button class="lktile none" data-id="x:none" style="--rc:#555"><span class="sw"></span><b>' + (ACCT.st === 'offline' ? 'OFFLINE' : ACCT.st === 'in' ? 'LOADING...' : 'SIGNING IN...') + '</b><i>THE SHOP NEEDS THE SERVER</i></button>';
  LOCK.grid.innerHTML = h; const bI = LOCK.info.querySelector('b'), iI = LOCK.info.querySelector('i'), e = L.find(x => 's:' + x.item_id === sel), it = e && cosItem(e.item_id);
  if (it) { const R = LKRAR[it.rarity] || LKRAR.common, own = ACCT.owned.has(it.id), have = ACCT.profile ? ACCT.profile.scrap : 0, ok = !own && have >= e.price_scrap;
    bI.textContent = it.name; bI.style.color = R[1]; iI.textContent = R[0] + ' · ' + (COS.names[it.slot] || it.slot) + ' · ' + (e.row === 'featured' ? 'FEATURED this week · ' + lkLeft(ACCT.shop.resets_weekly) + ' left' : 'DAILY · new in ' + lkLeft(ACCT.shop.resets_daily)) + (own ? '' : ' · ' + e.price_scrap + ' SCRAP (you have ' + have + ')');
    LOCK.eqB.textContent = own ? 'OWNED' : ok ? 'BUY ' + e.price_scrap : 'NEED ' + e.price_scrap; LOCK.eqB.className = 'lkeq ' + (ok ? 'go' : 'done'); return; }
  bI.textContent = 'ITEM SHOP'; bI.style.color = '#fff'; iI.textContent = ACCT.shop ? 'exact items, no random · featured changes in ' + lkLeft(ACCT.shop.resets_weekly) + ' · daily in ' + lkLeft(ACCT.shop.resets_daily) : 'exact items, no random · a new daily row every day';
  LOCK.eqB.textContent = 'BUY'; LOCK.eqB.className = 'lkeq done'; }
async function lkShopBuy(id) { const e = lkShopRows().find(x => x.item_id === id), it = cosItem(id); if (!e || !it || ACCT.owned.has(id)) return;
  if (ACCT.profile && ACCT.profile.scrap < e.price_scrap) { try { mmToast('NOT ENOUGH SCRAP · ' + e.price_scrap + ' needed'); } catch (er) {} return; }
  try { const r = await acctRpc('cos_buy', { p_item: id }); ACCT.owned.add(id); try { localStorage.setItem('santa.sb.inv', JSON.stringify([...ACCT.owned])); } catch (er) {} if (ACCT.profile) ACCT.profile.scrap = r.scrap;
    try { sfxSet('clang', .3, 1.2, 1.3); } catch (er) {} if (typeof haptic === 'function') haptic(25); if (LOCK.tmp) { const t = LOCK.tmp; LOCK.tmp = null; lkRevert(t); } LOCK.sel = null;
    lkCard({ rc: (LKRAR[it.rarity] || LKRAR.common)[1], em: 'BOUGHT', b: it.name, i: 'yours now · ' + r.price + ' SCRAP · equip it in ' + (COS.names[it.slot] || it.slot), item: it }); acctEco().catch(() => {}); }
  catch (er) { try { mmToast('COULD NOT BUY · ' + (er.message || 'offline')); } catch (e2) {} } }
// ---- the FX DEMO: the effect meshes live in the game scene; the title draws its own STAGE scene, so they visit the stage while the locker is open
function lkFxObjs() { const L = []; try { for (const k of ['boot', 'boot2', 'pack', 'pack2', 'burst']) if (JFB[k] && JFB[k].m) L.push(JFB[k].m); } catch (e) {}
  try { if (SLT.mesh) L.push(SLT.mesh); if (SLT.trail) L.push(SLT.trail); } catch (e) {} try { if (SPARKS.obj) L.push(SPARKS.obj); } catch (e) {} return L; }
function lkFxStage(on) { if (typeof stage === 'undefined') return; for (const o of lkFxObjs()) (on ? stage : scene).add(o); }
const _lkA = new THREE.Vector3(), _lkB = new THREE.Vector3(), _lkU = new THREE.Vector3(0, 1, 0), _lkT = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
function lkJet(S, art, p, d, len, wid, k, t) { jfbPut(S, p, d, len, wid, k, art ? jfbFrame(S, S.i, t) : undefined); S.m.count = Math.max(S.m.count, S.i); S.m.instanceMatrix.needsUpdate = true; S.fr.needsUpdate = true; S.kk.needsUpdate = true; }
function lockerTick(dt) { if (!LOCK.open) return; if (!selecting) { lockerClose(); return; } LOCK.t += dt; const s = LOCK.slot, t = LOCK.t, rec = RECS[charId]; if (!rec || !model) return; lkOpenTick(dt); /* (981) the crate opening */
  const pulse = .5 + .5 * Math.sin(t * 3.2);
  if (s === 'jetfeet' || s === 'jetpack') { const art = JFB.art;
    if (s === 'jetfeet') { const S = art ? JFB.boot2 : JFB.boot; for (const n of ['soleL', 'soleR']) { const T = attachGet(n, _lkT); if (!T) continue; const d = _lkA.set(0, 1, 0).applyQuaternion(T.q).normalize();
        lkJet(S, art, _lkB.copy(T.p).addScaledVector(d, JFB.soleGap), d, (art ? JFB.la.boot : JFB.l.boot) * (.85 + .3 * pulse), art ? JFB.wa.boot : JFB.w.boot, .9, .35 + .5 * pulse); } }
    else { const S = art ? JFB.pack2 : JFB.pack, T = attachGet('back', _lkT); if (T) { const out = _lkA.set(0, 1, 0).applyQuaternion(T.q), x = _lkB.set(1, 0, 0).applyQuaternion(T.q), d = new THREE.Vector3(0, -1, 0);
        for (const sx of [-.09, .09]) lkJet(S, art, T.p.clone().addScaledVector(out, .12).addScaledVector(x, sx).addScaledVector(_lkU, -.12), d, (art ? JFB.la.pack : JFB.l.pack) * (.75 + .35 * pulse), art ? JFB.wa.pack : .34, .95, .4 + .55 * pulse); } } }
  else if (s === 'slide') { LOCK.acc += dt; const f = _lkA.set(Math.sin(selRoot.rotation.y), 0, Math.cos(selRoot.rotation.y)), r = _lkB.set(f.z, 0, -f.x); selRoot.getWorldPosition(_lkT.p);
    while (LOCK.acc > .05) { LOCK.acc -= .05; const ph = (t % 1.1) / 1.1, at = _lkT.p.clone().addScaledVector(f, .9 - ph * 1.6); for (const sg of [-1, 1]) slideSpike(at.clone().addScaledVector(r, sg * (.25 + ph * .35)), _lkU, r.clone().multiplyScalar(sg), f, .55 + .3 * (1 - ph)); }
    if (Math.random() < dt * 40) spark(_lkT.p.clone().addScaledVector(f, .4), f.clone().multiplyScalar(-rand(1, 3)).add(new THREE.Vector3(rand(-1, 1), rand(1.5, 3), rand(-1, 1))), rand(.25, .4), rand(.12, .22), 12 + Math.floor(rand(0, 4)), Math.random() < .5 ? SLT.col : SLT.col2, { drag: 3 }); }
  else if (s === 'melee' || s === 'grind') { const T = attachGet(s === 'melee' ? 'handL' : 'soleR', _lkT); if (!T) return; const c = s === 'melee' ? cosC('melee', [1.8, .6, 1.5]) : cosC('grind', [.6, 1.9, 2.4]);
    if (s === 'melee') { const a = t * 7, R = .55, o = selRoot.getWorldPosition(_lkA).addScaledVector(_lkU, 1.1); for (let q = 0; q < 3; q++) { const aa = a + q * .12; spark(o.clone().add(new THREE.Vector3(Math.cos(aa) * R, Math.sin(aa * .5) * .3, Math.sin(aa) * R)), new THREE.Vector3(-Math.sin(aa), 0, Math.cos(aa)).multiplyScalar(2), .3, .2, Math.floor(rand(0, 4)), c, { drag: 4 }); } }
    else if (Math.random() < dt * 60) spark(T.p, new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.3, .5), rand(.1, .18), Math.floor(rand(0, 4)), c, { drag: 2 }); } }
// the PLAY menu gets the LOCKER tile (08 MMS; the icon is a star)
try { MMIC.star = 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z'; MMS.main.tiles.splice(4, 0, { l: 'LOCKER', s: 'effects · hats · capes', ic: 'star', f: () => lockerOpen() }); } catch (e) { console.warn('[locker]', e); }
setTimeout(() => { if (window.JAX) window.JAX.locker = { LOCK, open: lockerOpen, close: lockerClose }; }, 0);
