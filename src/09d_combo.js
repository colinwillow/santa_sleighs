// ---------------------------------------------------------------- COMBOS + STYLE (his: "Do we have combos? ... melee and shot combos, because this game is a super combo
// game ... an old-school arcade thing"). Pass 1. Every LANDED hit counts: melee swings, the SMASH chain, shots (one per verb per CMBX.dedupe s, so a shotgun's
// pellets are one), grenades / blasts, the slam, the wall-launch smash -- on any enemy proxy (04 hurtGolem) or a bot she hits (12 botHurt). The CHAIN lives
// CMBX.win s, refreshed by each hit (a draining bar); taking damage DROPS it (or HALVES it -- perf). A STYLE score rises with every hit and faster with VARIETY:
// a verb switch (melee -> shot -> blast -> slam ...) x1.5, a verb not used in the last four +5; the same verb again decays (x .72 per repeat); in the air x1.4; on
// a target that's airborne (a juggle) x1.3; it bleeds CMBX.decay /s. RANK from the score: D C B A S SS SSS (thresholds x RANK SPEED); a rank-up = a stinger, the
// letter slams in, hudPulse('big'). PAYOFF: POWER motes + VOLTS picked up during a chain are x the rank (x1 D .. x3 SSS, x MULTIPLIER); a chain of 3+ that runs
// out pays POWER (hits x (rank + 1) x CMBX.pay) with a tally pop ("42 HITS . S . +120 POWER"). HUD: a white-glass readout on the RIGHT under the map -- the hit
// count big, the rank letter, the window bar; it lights in the rank colour on a rank-up, fades back to glass when idle, hidden at 0. (The old 248 kill combo still
// counts underneath -- its warp keeps working -- but its 'COMBO xn' is hidden while this is on.) Perf section COMBO.
const CMBX = { style: 'ARCADE', size: 1, on: true, win: 2, dropMode: 'DROP', th: 1, mulK: 1, pay: .5, decay: 14, dedupe: .07,
  ranks: ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'], at: [0, 40, 100, 180, 280, 400, 550], mul: [1, 1.25, 1.5, 1.75, 2, 2.5, 3],
  cols: ['#b8c4cc', '#8ab8ff', '#5ae0ff', '#6aff9a', '#ffd84a', '#ff9a4a', '#ff4ad2'],
  n: 0, t: 0, s: 0, r: 0, last: null, rep: 0, recent: [], seen: {}, lastHitT: -9, vacc: 0, src: '' };
try { const S = JSON.parse(localStorage.getItem('santa.combo') || '{}'); for (const k of ['on', 'win', 'dropMode', 'th', 'mulK', 'style', 'size', 'spot', 'ph']) if (S[k] !== undefined) CMBX[k] = S[k]; } catch (e) {}
if (CMBX.spot !== 'CENTER') CMBX.spot = 'TOP GAP'; if (!(CMBX.ph >= .08 && CMBX.ph <= .5) || CMBX.ph === .2) CMBX.ph = .17; /* (Dec 8: up slightly, was .2) */ /* (854) COMBO HEIGHT (portrait) */ /* (852) COMBO SPOT: TOP GAP (default) / CENTER */
const cmbSave = () => { try { localStorage.setItem('santa.combo', JSON.stringify({ on: CMBX.on, win: CMBX.win, dropMode: CMBX.dropMode, th: CMBX.th, mulK: CMBX.mulK, style: CMBX.style, size: CMBX.size, spot: CMBX.spot, ph: CMBX.ph })); } catch (e) {} };
// ---- the HUD
const cmbEl = document.createElement('div');
cmbEl.style.cssText = 'position:fixed;right:12px;top:150px;z-index:21;pointer-events:none;display:none;min-width:92px;padding:7px 11px 8px;border-radius:12px;'
  + 'background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.05));border:1px solid rgba(255,255,255,.38);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);'
  + 'box-shadow:0 2px 14px rgba(0,0,0,.25);font:900 12px/1 system-ui,sans-serif;color:#fff;text-align:right;transition:opacity .35s,box-shadow .35s,border-color .35s';
cmbEl.innerHTML = '<div style="display:flex;align-items:flex-end;justify-content:flex-end;gap:8px"><div><div data-n style="font-size:30px;letter-spacing:.02em;text-shadow:0 1px 3px rgba(0,0,0,.45)">0</div>'
  + '<div style="font-size:9px;letter-spacing:.3em;opacity:.8;margin-top:2px">HITS</div></div><div data-r style="font-size:34px;font-style:italic;min-width:30px;text-align:center;text-shadow:0 1px 3px rgba(0,0,0,.45)">D</div></div>'
  + '<div style="margin-top:6px;height:3px;border-radius:2px;background:rgba(255,255,255,.18);overflow:hidden"><div data-b style="height:100%;width:100%;background:#fff"></div></div>';
document.body.appendChild(cmbEl);
const cmbN = cmbEl.querySelector('[data-n]'), cmbR = cmbEl.querySelector('[data-r]'), cmbB = cmbEl.querySelector('[data-b]');
const cmbPop = document.createElement('div'); cmbPop.style.cssText = 'position:fixed;right:12px;top:230px;z-index:21;pointer-events:none;display:none;font:900 13px/1.2 system-ui,sans-serif;letter-spacing:.12em;color:#fff;text-align:right;padding:4px 9px;border-radius:9px;background:rgba(14,8,32,.62)'; /* (807) no text-shadow / filter on the HUD */
document.body.appendChild(cmbPop);
// ARCADE counter (his, 807: "on horizontal it's over in the right, I didn't even really see it ... a sprite sheet of old arcade, almost Street Fighter writing ... 2X 3X 4X,
// not huge, in the upper middle of the screen"): the hit count as 'nX' in baked sprite lettering (images/ui/combo_digits.webp: 8 x 2 cells of 128 x 160 --
// 0-9, X, D C B A S; gradient, outline + glow baked in, NO css filter / shadow on it), centred at the TOP MIDDLE (clear of the bars top-left + the map
// top-right), the rank letter small beside it; a slam-in pop on every hit, a shake on a rank-up, a slim window bar under. Perf COMBO: COUNTER STYLE ARCADE /
// OLD CARD, COUNTER SIZE.
const ARC = { ch: '0123456789XDCBAS', h: 52 };
{ const im = new Image(); im.src = './images/ui/combo_digits.webp?v=' + BUILD; ARC.img = im; } /* preloaded: the first combo never pops in blank */
const arcEl = document.createElement('div');
arcEl.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + max(58px, 9vh));z-index:21;pointer-events:none;display:none;transform:translateX(-50%);text-align:center;will-change:transform';
arcEl.innerHTML = '<div data-row style="display:flex;align-items:flex-end;justify-content:center"></div><div style="margin:2px auto 0;width:64%;height:3px;border-radius:2px;background:rgba(255,255,255,.18);overflow:hidden"><div data-ab style="height:100%;width:100%;background:#ff4ad2"></div></div>';
document.body.appendChild(arcEl);
const arcRow = arcEl.querySelector('[data-row]'), arcBar = arcEl.querySelector('[data-ab]'), arcG = [], arcRk = [];
const arcMk = () => { const d = document.createElement('div'); d.style.cssText = 'background-repeat:no-repeat;flex:none'; arcRow.appendChild(d); return d; };
function arcSet(d, c, k, gap = 0) { const i = ARC.ch.indexOf(c), h = ARC.h * CMBX.size * k, w = h * .8, col = i % 8, row = Math.floor(i / 8);
  d.style.display = ''; d.style.backgroundImage = "url('./images/ui/combo_digits.webp?v=" + BUILD + "')"; d.style.width = w + 'px'; d.style.height = h + 'px';
  d.style.backgroundSize = (w * 8) + 'px ' + (h * 2) + 'px'; d.style.backgroundPosition = (-col * w) + 'px ' + (-row * h) + 'px'; d.style.marginLeft = (gap || -w * .16) + 'px'; }
function arcDraw(hit, up) { const txt = String(CMBX.n) + 'X', rk = CMBX.ranks[CMBX.r];
  while (arcG.length < txt.length) arcG.push(arcMk()); while (arcRk.length < 3) arcRk.push(arcMk()); /* the rank letters stay after the count's glyphs */
  for (const d of arcRk) arcRow.appendChild(d);
  for (let g = 0; g < arcG.length; g++) { if (g < txt.length) arcSet(arcG[g], txt[g], txt[g] === 'X' ? .78 : 1); else arcG[g].style.display = 'none'; }
  for (let g = 0; g < arcRk.length; g++) { if (g < rk.length) arcSet(arcRk[g], rk[g], .48, g === 0 ? ARC.h * CMBX.size * .12 : 0); else arcRk[g].style.display = 'none'; }
  arcBar.style.background = CMBX.cols[CMBX.r];
  if (up) arcEl.animate([{ transform: 'translateX(-50%) scale(1.5)' }, { transform: 'translateX(calc(-50% - 7px)) scale(1)', offset: .3 }, { transform: 'translateX(calc(-50% + 6px))', offset: .45 }, { transform: 'translateX(calc(-50% - 4px))', offset: .6 }, { transform: 'translateX(calc(-50% + 2px))', offset: .75 }, { transform: 'translateX(-50%)' }], { duration: 420, easing: 'ease-out' });
  else if (hit) arcEl.animate([{ transform: 'translateX(-50%) scale(1.32)' }, { transform: 'translateX(-50%) scale(.96)', offset: .55 }, { transform: 'translateX(-50%) scale(1)' }], { duration: 170, easing: 'cubic-bezier(.2,1.5,.4,1)' }); }
let cmbPlaceT = 0;
// (852, his: "there's a spot between the two other HUD elements, one in the upper left, one in the upper right ... if the letters shrink a little and get nudged
// up, they could fit there instead of being in the middle of the screen"): COMBO SPOT TOP GAP -- the counter and the tally sit in the free width between the
// top-left bars and the top-right map, measured live (portrait and landscape), scaled down to fit with a margin (never up), top-aligned with the bars (so under
// the notch / safe area). The slam / shake keep running (they animate transform; the fit is the separate 'scale' property). CENTER = the old spot.
let cmbGapT = 0; const ARC0 = { left: arcEl.style.left, top: arcEl.style.top };
function cmbGap() { const vis = e => e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const Le = typeof hudStack !== 'undefined' && vis(hudStack) ? hudStack : null, Re = ['thudmap', 'mapframe', 'minimap'].map(id => document.getElementById(id)).find(vis);
  const lr = Le && Le.getBoundingClientRect(), rr = Re && Re.getBoundingClientRect(), M = 8;
  const left = lr ? lr.right + M : 10, right = rr ? rr.left - M : innerWidth - 10, top = Math.round(Math.min(lr ? lr.top : 40, rr ? rr.top : 40));
  const bot = Math.max(lr ? lr.bottom : top + 80, rr ? rr.bottom : top + 80);
  return { x: (left + right) / 2, w: Math.max(30, right - left), top, h: Math.max(40, bot - top) }; }
/* (Dec 8, his: "the reload bar and the multiplier intersect ... move the multiplier up slightly and make it slightly smaller, reload below") the placement is
   computed by cmbGapCalc (no writes) so 09h's reload bar can reserve the slot UNDER where the counter WILL be, even while it is hidden. */
function cmbGapPlace(el, ow, oh) { const c = cmbGapCalc(ow, oh); el.style.left = Math.round(c.x - ow / 2 * (1 - c.k)) + 'px'; el.style.top = c.top + 'px'; el.style.right = 'auto'; el.style.transform = 'translateX(-50%)'; el.style.transformOrigin = '50% 0'; el.style.scale = c.k.toFixed(3); }
const CMB_PK = .86;   /* portrait size (was 1: "slightly smaller") */
function cmbGapCalc(ow, oh) { const G = cmbGap(); let k = Math.min(.8, G.w / Math.max(1, ow), G.h / Math.max(1, oh)), top = G.top, x = G.x; /* .8: 'shrink a little' even where it would fit */
  if (innerHeight > innerWidth) { /* (854, his on 853: "portrait combo is a little too high and a little too small ... not BOLD enough") PORTRAIT: full size, centred,
     its centre at COMBO HEIGHT (default 20 % of the screen; 855: a bit lower than his X), never up into the top HUD row or the zone row */
    k = Math.min(CMB_PK, (innerWidth - 20) / Math.max(1, ow)); x = innerWidth / 2; top = Math.round(innerHeight * CMBX.ph - oh * k / 2);
    top = Math.max(top, Math.round(G.top + G.h + 6)); const zr = document.getElementById('hudtop'), zb = zr && zr.getBoundingClientRect();
    if (zb && zb.height > 0 && zb.width > 0 && top < zb.bottom && top + oh * k > zb.top) top = Math.round(zb.bottom + 6);
    return { x, top, k }; }
  if (k < .5) { /* too narrow to read (a portrait phone: ~50 px between the bars and the map): just UNDER the gap instead, centred, still clear of both */
    k = Math.min(.7, (innerWidth - 20) / Math.max(1, ow)); top = Math.round(G.top + G.h + 6); x = innerWidth / 2; }
  /* the fit is the 'scale' property about (50%, 0); 'transform: translateX(-50%)' runs inside it, so shift left by (1 - k) half-widths to stay centred */
  return { x, top, k }; }
/* the counter's reserved box (px), hidden or not: its real size when shown, else a 3-digit + rank estimate */
function cmbSlotRect() { if (CMBX.spot !== 'TOP GAP' || !CMBX.on) return null; const ow = Math.max(arcEl.offsetWidth, 200 * CMBX.size), oh = Math.max(arcEl.offsetHeight, 58 * CMBX.size + 13), c = cmbGapCalc(ow, oh);
  return { left: c.x - ow * c.k / 2, right: c.x + ow * c.k / 2, top: c.top, bottom: c.top + oh * c.k }; }
function cmbSpotApply() { if (CMBX.spot === 'TOP GAP') { cmbGapT = 0; return; } arcEl.style.left = ARC0.left; arcEl.style.top = ARC0.top; arcEl.style.scale = ''; arcEl.style.transformOrigin = ''; cmbPop.style.scale = ''; cmbPop.style.transformOrigin = ''; }
function cmbPlace() { const mf = ['mapframe', 'minimap'].map(id => document.getElementById(id)).find(e => e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none');
  let top = 150, right = 12; if (mf) { const r = mf.getBoundingClientRect(); top = Math.round(r.bottom + 10); right = Math.max(8, Math.round(innerWidth - r.right)); }
  cmbEl.style.top = top + 'px'; cmbEl.style.right = right + 'px'; cmbPop.style.top = (top + 78) + 'px'; cmbPop.style.right = right + 'px'; }
// ---- the score
function cmbMul() { return CMBX.on && CMBX.n > 0 ? 1 + (CMBX.mul[CMBX.r] - 1) * CMBX.mulK : 1; }
function cmbRankOf(s) { let r = 0; for (let i = 0; i < CMBX.at.length; i++) if (s >= CMBX.at[i] * CMBX.th) r = i; return r; }
function comboHit(verb, G) { if (!CMBX.on || selecting) return; verb = verb || 'hit'; const now = clock;
  if (now - (CMBX.seen[verb] ?? -9) < CMBX.dedupe) return; CMBX.seen[verb] = now; /* one per verb per beat: a shotgun's pellets, a blast's victims */
  const P = player; let v = 10;
  if (verb === CMBX.last) { CMBX.rep++; v *= Math.max(.15, Math.pow(.72, CMBX.rep)); } else { if (CMBX.last) v *= 1.5; CMBX.rep = 0; if (!CMBX.recent.includes(verb)) v += 5; }
  if (!P.grounded) v *= 1.4; if (G && !G.wasp && !G.flyer && (G.grounded === false || (G.vel && G.vel.y > 1.5))) v *= 1.3; /* a juggle */
  CMBX.last = verb; CMBX.recent.push(verb); if (CMBX.recent.length > 4) CMBX.recent.shift();
  CMBX.n++; CMBX.t = CMBX.win; CMBX.s += v; CMBX.lastHitT = now;
  const r = cmbRankOf(CMBX.s); if (r > CMBX.r) cmbRankUp(r); /* down only through the bleed (cmbTick) */
  cmbDraw(true); }
function cmbRankUp(r) { CMBX.r = r; const col = CMBX.cols[r]; CMBX.upNow = true;
  sfxSet('powerup', .3 + r * .05, .92 + r * .06, .94 + r * .06); sfxSet('ui', .35, 1.5 + r * .1, 1.55 + r * .1); if (typeof hudPulse === 'function') { try { hudPulse('big', .45 + r * .08); } catch (e) {} }
  cmbR.animate([{ transform: 'scale(2.1) rotate(-8deg)', opacity: .2 }, { transform: 'scale(.92) rotate(0)', opacity: 1, offset: .55 }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.2,1.4,.4,1)' });
  cmbEl.style.borderColor = col; cmbEl.style.boxShadow = `0 0 16px ${col}aa, 0 2px 14px rgba(0,0,0,.25)`; }
function cmbDraw(hit) { if (CMBX.style === 'ARCADE') { arcDraw(hit, CMBX.upNow); CMBX.upNow = false; } cmbN.textContent = CMBX.n; cmbR.textContent = CMBX.ranks[CMBX.r]; const col = CMBX.cols[CMBX.r]; cmbR.style.color = col; cmbB.style.background = col;
  if (hit) cmbN.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 120 }); }
function cmbEnd(dropped) { const n = CMBX.n, r = CMBX.r;
  if (!dropped && n >= 3) { const bonus = Math.round(n * (r + 1) * CMBX.pay * CMBX.mulK); if (bonus > 0 && typeof POWER !== 'undefined') { POWER.n += bonus; if (typeof powDraw === 'function') powDraw(true); }
    cmbTally(`${n} HITS · ${CMBX.ranks[r]} · +${bonus} POWER`, CMBX.cols[r], { n, rank: CMBX.ranks[r], col: CMBX.cols[r], bonus }); sfxSet('vt', .45, 1 + r * .05, 1.02 + r * .05); }
  else if (dropped && n >= 3) cmbTally(`${n} HITS · DROPPED`, '#ff6a6a', { n, dropped: true });
  CMBX.n = 0; CMBX.t = 0; CMBX.s = 0; CMBX.r = 0; CMBX.last = null; CMBX.rep = 0; CMBX.recent.length = 0; }
// (844, his: "the hits are nice and colorful, and then the listing of the combo is like 'glass'") THE TALLY in the ARCADE family: drawn ONCE per tally into a
// canvas (no CSS filter / shadow; the glow is the canvas's own, baked): '<n> HITS' in the counter's cyan -> pink heavy italic with its navy outline + pink glow,
// the RANK letter big in its rank colour, then '+<bonus> POWER' popping in under it; a dropped combo = 'DROPPED' in red. Slam-in like the counter, then up + out.
// The OLD CARD counter style keeps its glass pill (that one matches the glass card).
const TLY = { el: null, c1: null, c2: null, bg: cmbPop.style.background, pad: cmbPop.style.padding, bd: cmbPop.style.border };
function tlyWord(x, t, X, Y, sz, top, bot, glow, it = true) { x.font = `${it ? 'italic ' : ''}900 ${sz}px system-ui, -apple-system, 'Segoe UI', sans-serif`; x.lineJoin = 'round'; x.miterLimit = 2;
  x.shadowColor = glow; x.shadowBlur = sz * .45; x.strokeStyle = '#150a2e'; x.lineWidth = sz * .2; x.strokeText(t, X, Y); x.shadowBlur = 0; x.shadowColor = 'transparent';
  const g = x.createLinearGradient(0, Y - sz * .8, 0, Y + sz * .05); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillText(t, X, Y); return x.measureText(t).width; }
function tlyCanvas(c, items, h) { /* items: [text, size, top, bottom, glow, gap] on one baseline */ const d = Math.min(2, devicePixelRatio || 1), x = c.getContext('2d'); let w = 0;
  for (const it of items) { x.font = `italic 900 ${it[1]}px system-ui, -apple-system, 'Segoe UI', sans-serif`; w += x.measureText(it[0]).width + (it[5] || 0); }
  const pad = h * .5; c.width = Math.ceil((w + pad * 2) * d); c.height = Math.ceil(h * 1.7 * d); c.style.width = (w + pad * 2) + 'px'; c.style.height = (h * 1.7) + 'px';
  x.setTransform(d, 0, 0, d, 0, 0); x.textBaseline = 'alphabetic'; let X = pad; const Y = h * 1.22;
  for (const it of items) { X += it[5] || 0; X += tlyWord(x, it[0], X, Y, it[1], it[2], it[3], it[4]); } }
function cmbTally(txt, col, info) { const arc = CMBX.style === 'ARCADE' && info;
  if (!arc) { /* OLD CARD: the glass pill */ cmbPop.textContent = txt; cmbPop.style.color = col; cmbPop.style.display = ''; cmbPop.style.background = TLY.bg; cmbPop.style.padding = TLY.pad; cmbPop.style.border = TLY.bd;
    cmbPop.animate([{ opacity: 0, translate: '0 6px', scale: '.9' }, { opacity: 1, translate: '0 0', scale: '1.06', offset: .15 }, { opacity: 1, scale: '1', offset: .75 }, { opacity: 0, translate: '0 -8px' }], { duration: 1900, easing: 'ease-out' }).onfinish = () => { cmbPop.style.display = 'none'; }; return; }
  if (!TLY.el) { TLY.el = document.createElement('div'); TLY.el.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:0';
    TLY.c1 = document.createElement('canvas'); TLY.c2 = document.createElement('canvas'); for (const c of [TLY.c1, TLY.c2]) { c.style.display = 'block'; c.style.marginTop = '-6px'; } TLY.el.append(TLY.c1, TLY.c2); }
  const K = CMBX.size || 1, CY = '#86f6ff', PK = '#ff4ad2', GL = 'rgba(255,60,200,.75)';
  tlyCanvas(TLY.c1, info.dropped
    ? [[String(info.n), 34 * K, CY, PK, GL], [' HITS', 20 * K, CY, PK, GL]]
    : [[String(info.n), 34 * K, CY, PK, GL], [' HITS', 20 * K, CY, PK, GL], [info.rank, 44 * K, '#ffffff', info.col, info.col, 10 * K]], 34 * K);
  tlyCanvas(TLY.c2, info.dropped ? [['DROPPED', 24 * K, '#ffd0d0', '#ff2a48', 'rgba(255,40,72,.8)']] : [['+' + info.bonus, 26 * K, '#ffffff', info.col, info.col], [' POWER', 18 * K, '#ffffff', info.col, info.col]], 26 * K);
  cmbPop.textContent = ''; cmbPop.appendChild(TLY.el); cmbPop.style.background = 'none'; cmbPop.style.padding = '0'; cmbPop.style.border = '0'; cmbPop.style.color = col; cmbPop.style.display = '';
  if (CMBX.spot === 'TOP GAP') { arcEl.style.display = 'none'; cmbGapPlace(cmbPop, Math.max(TLY.c1.offsetWidth, TLY.c2.offsetWidth), TLY.c1.offsetHeight + TLY.c2.offsetHeight - 12); } /* (852) the same top slot */
  else { cmbPop.style.scale = ''; }
  for (const a of cmbPop.getAnimations()) a.cancel(); for (const c of [TLY.c1, TLY.c2]) for (const a of c.getAnimations()) a.cancel();
  /* the counter's slam: big -> small -> shake; the POWER line pops in after it; then up + out */
  TLY.c1.animate([{ scale: '1.6', opacity: 0 }, { scale: '.94', opacity: 1, offset: .5 }, { scale: '1' }], { duration: 240, easing: 'cubic-bezier(.2,1.5,.4,1)' });
  TLY.c1.animate([{ translate: '0 0' }, { translate: '-6px 0', offset: .2 }, { translate: '5px 0', offset: .4 }, { translate: '-3px 0', offset: .6 }, { translate: '0 0' }], { duration: 300, delay: 220 });
  TLY.c2.animate([{ scale: '.2', opacity: 0 }, { scale: '1.3', opacity: 1, offset: .55 }, { scale: '1', opacity: 1 }], { duration: 300, delay: 320, easing: 'cubic-bezier(.2,1.5,.4,1)', fill: 'backwards' });
  cmbPop.animate([{ opacity: 1, translate: '0 0' }, { opacity: 1, translate: '0 0', offset: .8 }, { opacity: 0, translate: '0 -14px' }], { duration: 2200, easing: 'ease-in' }).onfinish = () => { cmbPop.style.display = 'none'; }; }
function comboHurt() { if (!CMBX.on || CMBX.n === 0) return; if (CMBX.dropMode === 'HALF') { CMBX.n = Math.ceil(CMBX.n / 2); CMBX.s *= .5; CMBX.r = cmbRankOf(CMBX.s); cmbDraw(false); } else cmbEnd(true); }
// VOLTS picked up during a chain (05g): x the rank, whole volts paid as they add up
function cmbVolts() { CMBX.vacc += cmbMul(); const w = Math.floor(CMBX.vacc + 1e-6); CMBX.vacc -= w; return w; }
function cmbTick(dt) { const show = CMBX.on && CMBX.n > 0 && !selecting;
  if (CMBX.n > 0) { CMBX.t -= dt; CMBX.s = Math.max(0, CMBX.s - CMBX.decay * dt); const r = cmbRankOf(CMBX.s); if (r < CMBX.r) { CMBX.r = r; cmbDraw(false); } if (CMBX.t <= 0) cmbEnd(false); }
  const arc = CMBX.style === 'ARCADE', showC = show && !arc, showA = show && arc;
  if ((cmbEl.style.display !== 'none') !== showC) cmbEl.style.display = showC ? '' : 'none';
  if ((arcEl.style.display !== 'none') !== showA) { arcEl.style.display = showA ? '' : 'none'; if (showA) arcDraw(false, false); }
  if (showA) { arcBar.style.width = (100 * clamp(CMBX.t / CMBX.win, 0, 1)).toFixed(1) + '%'; arcEl.style.opacity = clock - CMBX.lastHitT > .9 ? (innerHeight > innerWidth ? '.9' : '.72') : '1'; /* (854) portrait stays bold */
    if (CMBX.spot === 'TOP GAP') { cmbGapT -= dt; if (cmbGapT <= 0) { cmbGapT = .25; cmbGapPlace(arcEl, arcEl.offsetWidth, arcEl.offsetHeight); } return; } /* (852) up in the top gap */
    const r = arcEl.getBoundingClientRect(); if (r.height) { cmbPop.style.top = Math.round(r.bottom + 6) + 'px'; cmbPop.style.right = 'auto'; cmbPop.style.left = '50%'; cmbPop.style.transform = 'translateX(-50%)'; cmbPop.style.textAlign = 'center'; } return; }
  if (!show) return; cmbPop.style.left = 'auto'; cmbPop.style.transform = 'none'; cmbPop.style.textAlign = 'right'; cmbPlaceT -= dt; if (cmbPlaceT <= 0) { cmbPlaceT = .5; cmbPlace(); }
  cmbB.style.width = (100 * clamp(CMBX.t / CMBX.win, 0, 1)).toFixed(1) + '%';
  const idle = clock - CMBX.lastHitT > .9; cmbEl.style.opacity = idle ? '.78' : '1'; if (idle) { cmbEl.style.borderColor = 'rgba(255,255,255,.38)'; cmbEl.style.boxShadow = '0 2px 14px rgba(0,0,0,.25)'; } }
// ---- the sources: which verb is landing (wrappers set CMBX.src around the hit paths; the counters are hurtGolem + botHurt)
const cmbWrap = (fn, verb) => function (...a) { const s0 = CMBX.src; CMBX.src = typeof verb === 'function' ? verb(...a) : verb; try { return fn.apply(this, a); } finally { CMBX.src = s0; } };
explode = cmbWrap(explode, 'blast'); bulletHit = cmbWrap(bulletHit, 'shot'); slamImpact = cmbWrap(slamImpact, 'slam'); wlsTick = cmbWrap(wlsTick, 'wall');
melSweep = cmbWrap(melSweep, m => m && m.sm ? 'smash' : m && m.air ? 'air' : 'melee');
{ const hg = hurtGolem; hurtGolem = function (G, ...a) { if (G && G.alive && !(G.drop > 0)) comboHit(CMBX.src || 'hit', G); return hg.call(this, G, ...a); }; }
{ const bh = botHurt; botHurt = function (B, dmg, dir, by, kind, ...a) { const r = bh.call(this, B, dmg, dir, by, kind, ...a); if (r !== false && by === BOT.you) comboHit(CMBX.src || (kind === 'melee' ? 'melee' : kind === 'blast' ? 'blast' : 'shot'), B); return r; }; }
{ const pb = powerBurst; powerBurst = function (p, amt) { return pb.call(this, p, amt > 0 ? Math.max(1, Math.round(amt * cmbMul())) : amt); }; } /* POWER x the rank */
// ---- the perf section COMBO
setTimeout(() => { const sec = 'COMBO';
  const btn = (lbl, get, flip) => { const b = document.createElement('button'), draw = () => { b.textContent = lbl + ': ' + get(); }; draw();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); flip(); cmbSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); }); perfRow(sec, b); };
  const num = (lbl, get, set, lo, hi, step, fmt) => { const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
    row.innerHTML = `<span style="flex:1;font-size:10px">${lbl}</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>`;
    const val = row.querySelector('b'), draw = () => { val.textContent = fmt(get()); }; draw();
    row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); set(+clamp(Math.round((get() + +b.dataset.d * step) / step) * step, lo, hi).toFixed(2)); cmbSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); });
    perfRow(sec, row); };
  btn('COUNTER STYLE', () => CMBX.style === 'ARCADE' ? 'ARCADE' : 'OLD CARD', () => { CMBX.style = CMBX.style === 'ARCADE' ? 'CARD' : 'ARCADE'; if (CMBX.n) cmbDraw(false); });
  num('COUNTER SIZE', () => CMBX.size, v => { CMBX.size = v; if (CMBX.n) cmbDraw(false); }, .6, 1.6, .05, v => v.toFixed(2) + 'x');
  num('COMBO HEIGHT (portrait)', () => CMBX.ph, v => { CMBX.ph = v; cmbGapT = 0; }, .08, .5, .01, v => Math.round(v * 100) + ' %');
  btn('COMBO SPOT', () => CMBX.spot, () => { CMBX.spot = CMBX.spot === 'TOP GAP' ? 'CENTER' : 'TOP GAP'; cmbSpotApply(); });
  btn('COMBO', () => CMBX.on ? 'ON' : 'OFF', () => { CMBX.on = !CMBX.on; if (!CMBX.on) cmbEnd(true); });
  num('COMBO WINDOW', () => CMBX.win, v => { CMBX.win = v; }, 1, 4, .1, v => v.toFixed(1) + ' s');
  btn('COMBO ON HIT', () => CMBX.dropMode, () => { CMBX.dropMode = CMBX.dropMode === 'DROP' ? 'HALF' : 'DROP'; });
  num('RANK SPEED (thresholds x)', () => CMBX.th, v => { CMBX.th = v; }, .4, 2, .1, v => v.toFixed(1) + 'x');
  num('COMBO MULTIPLIER', () => CMBX.mulK, v => { CMBX.mulK = v; }, 0, 2, .1, v => 'x1..x' + (1 + 2 * v).toFixed(1)); }, 0);
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { CMBX, comboHit, comboHurt, cmbEnd }); }, 0);
// ---- debug: a per-hit PROFILER (window.PROF = {} to start: ms + calls per function) + every hit-stop arm (window.HSTLOG = [])
{ const prof = (name, fn) => function (...a) { const P = window.PROF; if (!P) return fn.apply(this, a); const t0 = performance.now(); try { return fn.apply(this, a); } finally { const e = P[name] || (P[name] = { ms: 0, n: 0 }); e.ms += performance.now() - t0; e.n++; } };
  bulletHit = prof('bulletHit', bulletHit); hurtGolem = prof('hurtGolem', hurtGolem); enemyHitFx = prof('enemyHitFx', enemyHitFx); robotHurt = prof('robotHurt', robotHurt); comboHit = prof('comboHit', comboHit); update = prof('update', update);
}
// THE HIT-STOP GOVERNOR (his, on 834: "I had to shoot him 111 times ... it was so SLOW the entire time ... in slow mode the entire time until he was dead"). MEASURED
// (work/robo.mjs, the giant robot, pistol every .15 s): every bullet hit re-armed enemyHitFx's hit-stop (.012 + .014 x dmg, the WHOLE game at 5% speed) -- 23 arms
// in 26 shots, ~15 % of real time frozen with the pistol, ~25-36 % with build 820's release shots (.05 / .085 per hit) -- a constant stutter-freeze; the per-hit CPU
// (bulletHit / hurtGolem / robotHurt / enemyHitFx / comboHit) was ~4 ms for 24 hits, not the cause. So every write to HST.t now passes one governor (HITSTOP):
//   SMART (default): a scripted beat (>= HITSTOP.beat s: the crystal, the nest, a KO) always; a gun's CHIP hit (CMBX.src 'shot', < HITSTOP.chip s) never; any other
//     hit-stop only if HITSTOP.cool real s have passed since the last one taken, and only while the last second's total stays under HITSTOP.budget s;
//   FULL: every arm as before; OFF: only the scripted beats. Perf PLAYER & MOVES: HIT STOP (santa.hitstop). window.HSTLOG = [] logs [clock, s, source, taken].
const HITSTOP = { mode: 'SMART', beat: .2, chip: .04, cool: .25, budget: .18, last: -9, win: [] };
try { const m = localStorage.getItem('santa.hitstop'); if (['SMART', 'FULL', 'OFF'].includes(m)) HITSTOP.mode = m; } catch (e) {}
{ let ht = HST.t; Object.defineProperty(HST, 't', { get() { return ht; }, set(v) { if (!(v > ht + 1e-4 && v > 0)) { ht = v; return; } /* a decrement / no-op: through */
    const H = HITSTOP, now = performance.now() / 1000, add = v - Math.max(0, ht), beat = v >= H.beat;
    let ok = beat || H.mode === 'FULL';
    if (!ok && H.mode === 'SMART' && !(CMBX.src === 'shot' && v < H.chip) && now - H.last >= H.cool) { while (H.win.length && now - H.win[0][0] > 1) H.win.shift(); ok = H.win.reduce((a, w) => a + w[1], 0) + add <= H.budget; }
    if (window.HSTLOG) window.HSTLOG.push([+clock.toFixed(3), +v.toFixed(3), new Error().stack.split('\n')[2].trim().slice(0, 60), ok]);
    if (!ok) return; if (!beat) { H.last = now; H.win.push([now, add]); } ht = v; } }); }
setTimeout(() => { const b = document.createElement('button'), L = ['SMART', 'FULL', 'OFF'], draw = () => { b.textContent = 'HIT STOP: ' + HITSTOP.mode; }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HITSTOP.mode = L[(L.indexOf(HITSTOP.mode) + 1) % L.length]; try { localStorage.setItem('santa.hitstop', HITSTOP.mode); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b); }, 0);
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { HST, HITSTOP, spawnRobotD: (x, z) => spawnRobot(x, z) }); }, 0);
