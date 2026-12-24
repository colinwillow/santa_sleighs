// ================================================================ THE SCREEN (docs/areas/hud.md, drawn for Santa; Colin said yes, Dec 24)
// A bottle of milk = health. A string of fairy lights = the round: one bulb a house, his hat where he is, the moon = the night going by. A glass circle with his
// gun, the ring round it = the rounds in it (and the reload). The sack under it, dots = how many. A gold star = where to go. Sleigh, skates, pause. No words.
// It costs nothing while nothing changes: every part keeps what it last showed and only touches the page when that differs; sizes are read on a resize only, and
// the old bars, weapon row and map are out of the layout (display: none), so nothing measures or draws them any more.
// The buttons that already did the work keep doing it (sack = 06 bombBtn, skates = 05z skbtn, sleigh = 05q slAuto): here they only get their place and their look.
const SCR = { low: .25, ticks: 28, hold: 350, edge: { x: 30, top: .2, botL: .62, botP: .5 }, near: 5, kMap: { sleep: 0, nice: 1, bad: 2, open: 3, done: 4 }, el: {}, hp: -1, ring: '', gun: '', lt: '', me: -1, dots: '', star: { x: 0, y: 0, on: false }, t: 0, sum: -1, order: null, R: null };
{ const G = 'background: linear-gradient(160deg, rgba(255,255,255,.30), rgba(255,255,255,.08) 46%, rgba(20,24,60,.26)), rgba(26,28,70,.42); border: 0; box-shadow: inset 0 0 0 1px rgba(255,255,255,.42), inset 0 6px 8px -5px rgba(255,255,255,.7), 0 2px 7px rgba(8,8,30,.35);';
  const L = 'calc(env(safe-area-inset-left) + 16px)', R = 'calc(env(safe-area-inset-right) + 16px)', T = 'calc(env(safe-area-inset-top) + 12px)', off = '{ display: none !important; }';
  const old = ['#hudstack', 'body:not(.scmap) #thudmap', '#mapframe', '#wswap', '#wpair', '#arBar', '#arBtn'], up = ':not(#z#z#z)', round = '#scGun, #scPause, #bombbtn, #skbtn, #slAuto, #rideExit, #hndBtn, #dvDeliver, #slGift';
  const st = document.createElement('style'); st.textContent = `
:root { --sck: 1; } html.dk { --sck: var(--dk, 1.4); }
${old.join(', ')} ${off}
#mappill, #wpnlabel, #cam, #bbxbtn, #rndPill, #dvCount, #rsCount, #cycall { display: none !important; }
body.scmap #thudmap { left: auto !important; right: calc(env(safe-area-inset-right) + 60px) !important; top: calc(env(safe-area-inset-top) + 10px) !important; } body.scmap #thudmap > img, body.scmap #thudmap > .thudhit { display: none !important; } body.scmap #thudmap > #minimap { clip-path: none !important; border-radius: 14px; box-shadow: 0 0 0 1px rgba(255,255,255,.42), 0 2px 7px rgba(8,8,30,.35); }
@media (orientation: portrait) { body.scmap #thudmap { right: 14px !important; top: calc(env(safe-area-inset-top) + 56px) !important; } }
#sc { position: fixed; inset: 0; z-index: 7; pointer-events: none; } #sc > * { position: absolute; }
body.selecting #sc, body.film #sc, html.recmode #sc { display: none; }
${round.split(', ').map(q => q + up).join(', ')} { ${G.replace(/;/g, ' !important;')} border-radius: 50% !important; box-sizing: border-box; padding: 0 !important; opacity: 1 !important; color: #fff !important; touch-action: none; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
#scGun::after, #scPause::after, #bombbtn::after, #skbtn::after, #slAuto::after, #slGift::after, #rideExit::after { content: ""; position: absolute; inset: -7px; border-radius: 50%; }
#scMilk { left: ${L}; top: ${T}; width: calc(21px * var(--sck)); height: calc(50px * var(--sck)); overflow: visible; filter: drop-shadow(0 2px 3px rgba(8,8,30,.45)); }
#scMilk .m { transition: transform .4s cubic-bezier(.3,1.4,.5,1); } #scMilk .crack { opacity: 0; } #scMilk.low .crack { opacity: 1; } #scMilk.low .m { fill: #ffc2b8; } #scMilk.low { animation: scLow 1.1s ease-in-out infinite; }
@keyframes scLow { 50% { transform: scale(1.09) rotate(-4deg); } }
#scLights { left: 50%; top: calc(env(safe-area-inset-top) + 8px); width: calc(246px * var(--sck)); height: calc(48px * var(--sck)); margin-left: calc(-123px * var(--sck)); overflow: visible; display: none; filter: drop-shadow(0 1px 2px rgba(8,8,30,.6)); }
#scLights .held { animation: scHeld .9s linear 3; } @keyframes scHeld { 0%, 55%, 75%, 100% { opacity: 1; } 62%, 82% { opacity: .25; } }
#scLights .pop { animation: scPop .5s ease-out; } @keyframes scPop { 40% { opacity: .2; } }
#scPause { right: ${R}; top: ${T}; width: calc(28px * var(--sck)); height: calc(28px * var(--sck)); pointer-events: auto; }
#scPause svg { position: absolute; inset: 22%; }
#scGun { right: ${R}; top: 33%; width: calc(40px * var(--sck)); height: calc(40px * var(--sck)); pointer-events: auto; transition: transform .15s; }
#scGun .ic { position: absolute; left: 13%; top: 30%; width: 74%; height: 40%; color: #fff; } #scGun .ic svg * { fill: currentColor; stroke: currentColor; stroke-width: 1.1; stroke-linejoin: round; } #scGun .ring { position: absolute; inset: -9px; overflow: visible; filter: drop-shadow(0 1px 1px rgba(8,8,30,.6)); } #scGun.re { transform: scale(1.3); transform-origin: 100% 50%; } #scGun.boost .ring { filter: drop-shadow(0 0 4px #ffd36a); }
#bombbtn${up} { right: ${R} !important; left: auto !important; bottom: auto !important; top: calc(33% + 58px * var(--sck)) !important; width: calc(40px * var(--sck)) !important; height: calc(40px * var(--sck)) !important; }
#bombbtn${up} > svg, #bombbtn${up} > span:not(.scdots):not(.ski), #bombbtn${up} > b { display: none !important; } #bombbtn${up} .ski { display: block !important; inset: 14% !important; }
#bombbtn${up} .scdots { position: absolute; left: 50%; top: calc(100% + 4px); transform: translateX(-50%); display: flex; gap: 3px; } #bombbtn${up} .scdots i { width: 4px; height: 4px; border-radius: 2px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.6); }
#skbtn${up} { z-index: 6 !important; }
#slAuto${up}, #rideExit${up}, #skbtn${up} { left: ${L} !important; right: auto !important; bottom: auto !important; width: calc(34px * var(--sck)) !important; height: calc(34px * var(--sck)) !important; }
#slAuto${up} { top: 34% !important; } #skbtn${up}, #rideExit${up} { top: calc(34% + 46px * var(--sck)) !important; } body.scride #skbtn${up} { display: none !important; }
#slAuto${up} svg, #rideExit${up} svg, #skbtn${up} svg { width: 62% !important; height: 62% !important; } #skbtn${up}.on { box-shadow: inset 0 0 0 2px #ffd36a, 0 0 10px rgba(255,211,106,.5) !important; } #rideExit${up} small { display: none; }
#hndBtn${up}, #dvDeliver${up} { width: calc(46px * var(--sck)) !important; height: calc(46px * var(--sck)) !important; box-shadow: inset 0 0 0 1.5px #ffd36a, 0 0 10px rgba(255,211,106,.4) !important; }
#slGift${up} { left: auto !important; right: ${R} !important; top: 33% !important; width: calc(40px * var(--sck)) !important; height: calc(40px * var(--sck)) !important; } #slGift${up} svg { width: 56% !important; height: 56% !important; } #slGift${up}.gift { color: #ffd36a !important; }
/* fuel = a candle beside the milk that burns down (09 sets the width; lying on its side and turned up) */
#fuel${up} { left: calc(env(safe-area-inset-left) + 16px + 31px * var(--sck)); top: calc(env(safe-area-inset-top) + 12px + 49px * var(--sck)); width: calc(32px * var(--sck)); height: calc(8px * var(--sck)); max-width: none; transform: rotate(-90deg); transform-origin: 0 0; padding: 0; border: 0; border-radius: 2px; background: rgba(225,235,255,.2); box-shadow: 0 0 0 1px rgba(255,255,255,.4); overflow: visible; }
#fuel${up} > div { position: relative; min-width: 2px; border-radius: 2px; background: linear-gradient(#ff6a5c, #c3202c 60%, #8c1420); } #fuel${up} span { display: none; }
#fuel${up} > div::after { content: ""; position: absolute; left: 100%; top: 50%; width: calc(10px * var(--sck)); height: calc(7px * var(--sck)); margin: calc(-3.5px * var(--sck)) 0 0 1px; border-radius: 50% 100% 100% 50% / 50%; background: radial-gradient(circle at 32% 50%, #fff 12%, #ffd34e 45%, #ff9a30); } #fuel${up}.on > div::after { transform: scale(1.5); transform-origin: 0 50%; } #fuel${up}.low > div::after { animation: scHeld .9s linear infinite; }
/* hold to climb on: the ring under the thumb, in glass and gold */
#bikeprompt${up} { border: 0 !important; background: linear-gradient(160deg, rgba(255,255,255,.26), rgba(255,255,255,.06) 46%, rgba(20,24,60,.26)), rgba(26,28,70,.36) !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.42), 0 2px 7px rgba(8,8,30,.35); } #bikeprompt${up} circle { stroke-width: 4; } #bikeprompt${up} .hf { stroke: #ffd36a; }
#scStar { left: -15px; top: -15px; width: 30px; height: 30px; overflow: visible; display: none; will-change: transform; }
@media (orientation: portrait) { #scMilk { top: calc(env(safe-area-inset-top) + 16px); } #scPause { top: calc(env(safe-area-inset-top) + 16px); } #scLights { top: calc(env(safe-area-inset-top) + 14px); width: 232px; margin-left: -116px; }
  #fuel${up} { top: calc(env(safe-area-inset-top) + 16px + 49px * var(--sck)); } #scGun, #slGift${up} { top: 55% !important; } #bombbtn${up} { top: calc(55% + 60px) !important; } #slAuto${up} { top: 56% !important; } #skbtn${up} , #rideExit${up} { top: calc(56% + 46px) !important; } }`;
  document.head.appendChild(st);
  const B = 'M9 4h10v7c0 4 6 6 6 13v35c0 3-2 5-5 5H8c-3 0-5-2-5-5V24c0-7 6-9 6-13z', d = document.createElement('div'); d.id = 'sc';
  d.innerHTML = `<svg id="scMilk" viewBox="0 0 28 66" role="img" aria-label="health"><defs><clipPath id="scB"><path d="${B}"/></clipPath></defs><path d="${B}" fill="rgba(225,235,255,.24)"/><g clip-path="url(#scB)"><path class="m" fill="#fff8ea" d="M-4 19q8-3.500 18 0t18 0V80H-4z"/><rect x="6" y="24" width="3" height="34" rx="1.500" fill="#fff" opacity=".75"/></g>
<path d="${B}" fill="none" stroke="rgba(255,255,255,.88)" stroke-width="1.400"/><path d="M8 11q6 3 12 0" stroke="#d8342c" stroke-width="2.400" fill="none" stroke-linecap="round"/><rect x="7.600" y="1.600" width="12.800" height="4.600" rx="1.800" fill="#d8a25c"/><path class="crack" d="M20 28l-5 6 5 5-4 7" stroke="#fff" fill="none" stroke-width="1.200"/></svg>
<svg id="scLights" viewBox="0 0 246 48"></svg><div id="scPause" role="button" aria-label="pause"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke="#fff" stroke-width="3.200" stroke-linecap="round"/></svg></div>
<div id="scGun" role="button" aria-label="next weapon"><span class="ic"></span><svg class="ring" viewBox="-29 -29 58 58"></svg></div>
<svg id="scStar" viewBox="-15 -15 30 30"><circle r="13" fill="#2a2038" opacity=".28"/><path d="M0-10L2.900-3.700L9.700-3L4.600 1.600L6 8.300L0 4.900L-6 8.300L-4.600 1.600L-9.700-3L-2.900-3.700z" fill="#ffd34e" stroke="#fff" stroke-linejoin="round"/><path class="ar" d="M15-4.500L21 0L15 4.500" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  document.body.appendChild(d); const q = s => d.querySelector(s); Object.assign(SCR.el, { root: d, milk: q('#scMilk'), m: q('#scMilk .m'), lights: q('#scLights'), pause: q('#scPause'), gun: q('#scGun'), ic: q('#scGun .ic'), ring: q('#scGun .ring'), star: q('#scStar'), ar: q('#scStar .ar') });
  { const NS = 'http://www.w3.org/2000/svg'; SCR.tk = []; for (let i = 0; i < SCR.ticks; i++) { const a = i / SCR.ticks * Math.PI * 2 - Math.PI / 2, x = Math.cos(a), y = Math.sin(a), e = document.createElementNS(NS, 'path'); e.setAttribute('d', `M${(x * 22.6).toFixed(1)} ${(y * 22.6).toFixed(1)}L${(x * 25.6).toFixed(1)} ${(y * 25.6).toFixed(1)}`); e.setAttribute('stroke-width', 2); e.setAttribute('stroke-linecap', 'round'); SCR.el.ring.appendChild(e); SCR.tk.push({ e, q: '', b: false }); } }
  const pr = document.createElement('i'); pr.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)'; document.body.appendChild(pr);
  const size = () => { SCR.W = innerWidth; SCR.H = innerHeight; const c = getComputedStyle(pr); SCR.nl = parseFloat(c.paddingLeft) || 0; SCR.nr = parseFloat(c.paddingRight) || 0; }; size(); addEventListener('resize', size);
  const dots = SCR.el.dots = document.createElement('span'); dots.className = 'scdots'; bombBtn.appendChild(dots);
  const stop = e => { e.preventDefault(); e.stopPropagation(); };
  SCR.el.pause.addEventListener('pointerdown', e => { stop(e); const m = document.getElementById('menu'); if (m) m.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
  /* the gun: a tap = the next one; while it reloads a tap is the try; held = reload early */
  let ht = 0, held = false; const g = SCR.el.gun; g.addEventListener('pointerdown', e => { stop(e); try { audio(); g.setPointerCapture(e.pointerId); } catch (er) {} held = false; clearTimeout(ht); if (AR.st) { held = true; arTap('button'); return; } ht = setTimeout(() => { held = true; try { arStart(weapon(), true); haptic(8); } catch (er) {} }, SCR.hold); });
  g.addEventListener('pointerup', e => { stop(e); clearTimeout(ht); if (!held) scNext(); }); g.addEventListener('pointercancel', () => clearTimeout(ht)); for (const b of [g, SCR.el.pause]) for (const ev of ['touchstart', 'touchend', 'click']) b.addEventListener(ev, stop, { passive: false }); }
/* the gun he starts with is in his hands but in no pocket (05g LOAD.slots): it gets one first, so a second tap brings it back */
function scNext() { const w = WEAPONS[wpn]; if (w && w !== 'none' && w !== 'grenade' && !loadHas(w)) { const i = LOAD.slots.indexOf(null); if (i >= 0) LOAD.slots[i] = w; else LOAD.slots.push(w); try { rackSync(); } catch (e) {} }
  const L = wpairCarried(); if (L.length < 2) return; swapTo(WEAPONS.indexOf(L[(L.indexOf(w) + 1) % L.length])); try { sfxSet('ui', .55, 1.05, 1.15); } catch (e) {} }

// ---- the milk
function scMilk() { const P = player, h = P.down ? 0 : Math.max(0, Math.min(HP.max, P.hp ?? HP.max)), E = SCR.el; if (h === SCR.hp) return; const was = SCR.hp, f = h / HP.max; SCR.hp = h; E.m.setAttribute('style', `transform: translateY(${((1 - f) * 44).toFixed(1)}px)`); E.milk.classList.toggle('low', f <= SCR.low && !P.down);
  if (was >= 0) E.milk.animate(h < was ? [{ rotate: '0deg' }, { rotate: '-14deg' }, { rotate: '10deg' }, { rotate: '-5deg' }, { rotate: '0deg' }] : [{ scale: '1' }, { scale: '1.12' }, { scale: '1' }], { duration: h < was ? 420 : 300 }); }

// ---- the gun and its ring
/* his sleigh gun, drawn for this size: the tub with its curled runner, three fat barrels in a ring */
const SCART = { mg: '<path d="M3 5h15l3 3v7a3 3 0 0 1-3 3H7a4 4 0 0 1-4-4z"/><path d="M22 4.500h23v3H22zM22 10h23v3H22zM22 15.500h23v3H22z"/><path d="M35 2.500h3.500v18H35z"/><path d="M2 21.500h20q4 0 4-3" style="fill:none;stroke-width:2.6;stroke-linecap:round"/>' };
function scGun() { const E = SCR.el, w = weapon(), ride = typeof JETV !== 'undefined' && JETV.ride; const show = ride ? 2 : !w || w === 'none' ? 0 : 1; if (show !== SCR.show) { SCR.show = show; E.gun.style.display = show === 1 ? '' : 'none'; document.body.classList.toggle('scride', show === 2); } if (show !== 1) return;
  if (w !== SCR.gun) { const src = document.querySelector('#wswap [data-w="' + w + '"] svg'); if (src) { SCR.gun = w; E.ic.innerHTML = '<svg viewBox="0 0 48 24" width="100%" height="100%" stroke="currentColor" color="#fff" style="overflow:visible">' + (SCART[w] || src.innerHTML) + '</svg>'; E.gun.animate([{ scale: '.8' }, { scale: '1.12' }, { scale: '1' }], { duration: 220 }); } }
  const S = AR.st, n = SCR.ticks, f = arUses(w) ? arMag(w) / AR.cap[w] : 1, hot = w === 'mg' ? MG.heat : 0, over = w === 'mg' && MG.over; let k, c;
  if (S) { const u = clamp((S.t - S.lead) / S.L, 0, 1), at = Math.min(n - 1, Math.floor(u * n)); k = 'r' + at + (S.res || ''); if (k === SCR.ring) return; c = i => { const q = (i + .5) / n; return i === at ? '#fff' : S.res === 'JAM' ? '#ff7a5c' : q >= S.perf[0] - .5 / n && q <= S.perf[1] + .5 / n ? '#ffd36a' : q >= S.good[0] && q <= S.good[1] ? '#bfe6ff' : 'rgba(255,255,255,.26)'; }; SCR.at = at; }
  else { const on = Math.ceil(f * n - .01), red = Math.round(hot * n); SCR.at = -1; k = on + '|' + red + over; if (k === SCR.ring) return; c = i => over || i < Math.min(on, red) && hot > .35 ? '#ff7a5c' : i < on ? (f < SCR.low ? '#ff7a5c' : '#ffd36a') : 'rgba(255,255,255,.28)'; }
  SCR.ring = k; for (let i = 0; i < n; i++) { const T = SCR.tk[i], q = c(i), b = i === SCR.at; if (T.q !== q) { T.q = q; T.e.setAttribute('stroke', q); } if (T.b !== b) { T.b = b; T.e.setAttribute('stroke-width', b ? 5 : 2); } }
  if (SCR.re !== !!S) { SCR.re = !!S; E.gun.classList.toggle('re', !!S); } const bo = AR.boost > 0; if (SCR.bo !== bo) { SCR.bo = bo; E.gun.classList.toggle('boost', bo); } }

// ---- the sack: what he took last, dots = how many; a hop when something goes in, a shake when it is full
const scSack = { hop: [{ transform: 'scale(1)' }, { transform: 'scale(1.32) translateY(-5px)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], full: [0, -7, 7, -5, 5, 0].map(x => ({ transform: `translateX(${x}px)` })) };
function scDots() { if (!SKWSack.ic) { skBuildSack(); skBtn(); } const k = SACK.cur, n = k === 'jug' || SACK.all ? 0 : Math.min(6, SACK.n[k] || 0), key = k + n; if (key !== SCR.dots) { SCR.dots = key; SCR.el.dots.innerHTML = '<i></i>'.repeat(n); if (k === 'jug') SKWSack.ic.style.cssText = skIcon(SKK.jug); } }
setTimeout(() => { lootToast = (f => function (t) { try { const s = String(t); if (/^\+ /.test(s)) bombBtn.animate(scSack.hop, { duration: 380, easing: 'ease-out' }); else if (/ FULL$/.test(s)) bombBtn.animate(scSack.full, { duration: 340 }); } catch (e) {} return f.apply(this, arguments); })(lootToast); }, 0);

// ---- the string of lights: only while a round runs. Gold flame = served, a broken green bulb that flickers = the naughty hold it, a gold rim = it wants a present
const SCBULB = { flame: 'M-3 4h6c1.600 3 1.400 6.200-3 10.500c-4.400-4.300-4.600-7.500-3-10.500z', broke: 'M-3 4h6l2.600 5-2.400-.6.4 3.600-2.600-2.200-1.400 3-1.600-3.200-2.400 1.600.4-3.200-1.800.4z' };
function scOrder(R) { const h = R.houses, x = h.map(o => o.at[0]), z = h.map(o => o.at[2]), ax = Math.max(...x) - Math.min(...x) > Math.max(...z) - Math.min(...z) ? 0 : 2; return h.map((o, i) => i).sort((a, b) => h[a].at[ax] - h[b].at[ax]); }
function scLights() { const E = SCR.el.lights, R = typeof RND !== 'undefined' && RND.L && RND.R, on = !!(R && R.on && !R.over); if (!on) { if (SCR.lt) { SCR.lt = ''; E.style.display = 'none'; } return; }
  if (SCR.R !== R) { SCR.R = R; SCR.order = scOrder(R); const g = R.guide; R.guide = () => g(null); /* the star shows the way now, not the arrow over his hat */ }
  const P = player.pos, O = RND.L.O; let me = 0, md = 1e9; SCR.order.forEach((q, i) => { const a = R.houses[q].at, d = Math.hypot(a[0] + O.x - P.x, a[2] + O.z - P.z); if (d < md) { md = d; me = i; } });
  const u = clamp(1 - R.t / R.cfg.time, 0, 1), s = SCR.order.map(q => SCR.kMap[R.houses[q].st]).join(''), mn = Math.round(u * 120) + (R.t < 30 ? 1e3 : 0), key = s + '|' + me;
  if (key === SCR.lt) { if (mn !== SCR.mn) { SCR.mn = mn; scMoon(E.lastChild, u, R.t < 30); } return; } const was = SCR.lt.split('|')[0]; SCR.lt = key; E.style.display = 'block';
  const n = s.length, W = 246, Y = x => 13 + Math.sin(x / W * Math.PI) * 9; let w = 'M0 13', b = ''; for (let i = 1; i <= 24; i++) w += `L${(i / 24 * W).toFixed(1)} ${Y(i / 24 * W).toFixed(1)}`;
  for (let i = 0; i < n; i++) { const k = +s[i], x = (i + .7) / (n + .4) * W, held = k === 2 || k === 3, done = k === 4, c = held ? '#8dff5a' : '#ffc65c'; b += `<g transform="translate(${x.toFixed(1)} ${Y(x).toFixed(1)})"><g class="${held ? was && was[i] === s[i] ? '' : 'held' : was && was[i] !== s[i] ? 'pop' : ''}">` + (held || done ? `<circle cy="9" r="8.500" fill="${c}" opacity=".32"/>` : '')
    + `<path d="${held ? SCBULB.broke : SCBULB.flame}" fill="none" stroke="#12102e" stroke-width="4" stroke-linejoin="round" opacity=".75"/><rect x="-1.900" width="3.800" height="4.500" rx="1" fill="#2b4a3a"/><path d="${held ? SCBULB.broke : SCBULB.flame}" fill="${held || done ? c : k === 1 ? 'rgba(255,198,92,.28)' : 'rgba(220,228,255,.22)'}" stroke="${held || done ? '#fff' : k === 1 ? '#ffc65c' : 'rgba(255,255,255,.55)'}" stroke-width="${k === 1 ? 1.6 : .9}" stroke-linejoin="round"/></g>`
    + (i === me ? '<g transform="translate(0 -3) scale(.66)"><path d="M-9 0C-7-10 0-15 9-12C6-10 7-4 9 0z" fill="#e02a28"/><rect x="-11" y="-2" width="22" height="5" rx="2.500" fill="#fff"/><circle cx="10" cy="-11" r="3" fill="#fff"/></g>' : '') + '</g>'; }
  SCR.mn = mn; E.innerHTML = `<g fill="none" stroke="#12102e" stroke-linecap="round" transform="translate(0 8)"><path d="${w}" stroke-width="34" opacity=".13"/><path d="${w}" stroke-width="26" opacity=".16"/><path d="${w}" stroke-width="18" opacity=".2"/></g><path d="${w}" fill="none" stroke="#0c1a16" stroke-width="2.200"/><path d="${w}" transform="translate(0 -.6)" fill="none" stroke="rgba(255,255,255,.4)" stroke-width=".5"/>${b}<g><circle r="8" fill="#fff3c4" opacity=".22"/><path d="M3.500-5.500A6 6 0 1 0 3.500 5.500A5 5 0 0 1 3.500-5.500z" fill="#fff3c4"/></g>`; scMoon(E.lastChild, u, R.t < 30); }
const scMoon = (g, u, big) => { const x = 6 + u * 234; g.setAttribute('transform', `translate(${x.toFixed(1)} ${(34 + Math.sin(x / 246 * Math.PI) * 9).toFixed(1)}) scale(${big ? 1.25 : 1})`); };

/* the strip of the string of lights belongs to it alone: a mark that would land there is moved to just under it (05zzb's hook star too) */
function scKeep(x, y, r = 15) { if (r > 15) { SCR.hx = x; SCR.ht = performance.now(); } if (!SCR.lt) return r > 15 ? SCR.hy = y : y; const k = document.documentElement.classList.contains('dk') ? 1.4 : 1; const q = Math.abs(x - SCR.W / 2) < 130 * k + r ? Math.max(y, (SCR.W > SCR.H ? 60 : 66) * k + r) : y; if (r > 15) SCR.hy = q; return q; }
// ---- the star: a present on his back = the nearest house that wants one; none = the nearest heap of presents; nobody waits = the nearest held house
const _scV = new THREE.Vector3(), _scN = new THREE.Vector3();
function scGoal() { const P = player.pos, R = typeof RND !== 'undefined' && RND.L && RND.R, c = DVF.carry && !player.down; let b = null, bd = 1e9; const put = (x, y, z, up) => { const d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; b = _scV; b.set(x, y + up, z); } };
  if (R && R.on && !R.over) { const O = RND.L.O, at = (a, up) => put(a[0] + O.x, a[1] + O.y, a[2] + O.z, up), want = R.houses.filter(o => o.st === 'nice'); if (want.length) { if (c) want.forEach(o => at(o.roof, 1.6)); else R.heaps.forEach(h => at(h, 1.7)); } else R.houses.filter(o => o.st === 'bad' || o.st === 'open').forEach(o => at(o.front, 3.4)); }
  else if (c && typeof SAFEH !== 'undefined') for (const H of SAFEH) if (!H.done && H.roof) put(H.roof.x, H.roof.y, H.roof.z, 1.6);
  if (b) b.near = bd; return b; }
function scStar(dt) { const E = SCR.el, S = SCR.star; if ((S.t = (S.t || 0) - dt) <= 0) { S.t = .2; const b = scGoal(); S.g = b && b.near >= SCR.near ? (S.at ||= new THREE.Vector3()).copy(b) : null; } const g = S.g; if (!g) { if (S.on) { S.on = false; E.star.style.display = 'none'; } return; }
  const W = SCR.W, H = SCR.H, port = H > W, x0 = SCR.edge.x + SCR.nl, x1 = W - SCR.edge.x - SCR.nr, y0 = H * SCR.edge.top, y1 = H * (port ? SCR.edge.botP : SCR.edge.botL); _scN.copy(g).project(camera); const back = _scN.z > 1; let x = (_scN.x + 1) / 2 * W, y = (1 - _scN.y) / 2 * H, a = null;
  if (back) { x = W - x; y = H; } const inx = !back && x > x0 && x < x1 && y > H * .1 && y < y1; if (!inx) { const cx = W / 2, cy = (y0 + y1) / 2; let dx = x - cx, dy = back ? Math.abs(y - cy) : y - cy; if (back && Math.abs(dx) < 1) dx = 1; const k = Math.min((dx > 0 ? x1 - cx : cx - x0) / Math.max(1e-3, Math.abs(dx)), (dy > 0 ? y1 - cy : cy - y0) / Math.max(1e-3, Math.abs(dy))); a = Math.atan2(dy, dx); x = cx + dx * k; y = cy + dy * k; if (back || dy > 0 && Math.abs(x - cx) < W * .3) { x = dx > 0 ? x1 : x0; y = y1; a = dx > 0 ? 0 : Math.PI; } if (x > W - 80 - SCR.nr && !port && y > H * .27) x = W - 80 - SCR.nr; }
  y = scKeep(x, y); /* beside the swing hook, not on it */ if (performance.now() - (SCR.ht || 0) < 200 && Math.abs(y - SCR.hy) < 42 && Math.abs(x - SCR.hx) < 44) x = x >= SCR.hx && SCR.hx + 44 < x1 || SCR.hx - 44 < x0 ? SCR.hx + 44 : SCR.hx - 44; const k = S.on ? 1 - Math.exp(-14 * dt) : 1; S.x += (x - S.x) * k; S.y += (y - S.y) * k; if (!S.on) { S.on = true; E.star.style.display = 'block'; } const px = Math.round(S.x * 2) / 2, py = Math.round(S.y * 2) / 2, an = a == null ? null : Math.round(a * 57.296 / 3) * 3;
  if (px !== S.px || py !== S.py) { S.px = px; S.py = py; E.star.style.transform = `translate(${px}px,${py}px)`; } if (an !== S.an) { S.an = an; E.ar.style.display = an === null ? 'none' : ''; if (an !== null) E.ar.setAttribute('transform', `rotate(${an})`); } }

// ---- a friend out of sight (11b beaconMake: the old cyan arrow and its metres): Santa's hat in glass at the edge, a gold tip showing the way; the light over them is warm. Red = down
wpHolo = (f => function () { SCR.wp = 1; try { return f.apply(this, arguments); } finally { SCR.wp = 0; } })(wpHolo);
beaconMake = (f => function (col) { const B = f.apply(this, arguments); if (SCR.wp) return B; B.m.material.userData.facBase = undefined; const dn = col === '#ff3a4a', c = dn ? '#ff5a4a' : '#ffd36a'; B.m.material.uniforms.col.value.set(dn ? 0xff3a2a : 0xffb347).multiplyScalar(.8);
  B.el.style.zIndex = 6; B.el.innerHTML = `<div style="position:relative;width:28px;height:28px"><svg viewBox="-14 -14 28 28" style="position:absolute;inset:0;overflow:visible"><path d="M0-19.500L5-13.500H-5z" fill="${c}" stroke="#12102e" stroke-width=".8"/></svg></div><svg viewBox="-14 -14 28 28" style="position:absolute;left:0;top:0;width:28px;height:28px;overflow:visible"><circle r="12.500" fill="rgba(26,28,70,.5)" stroke="${dn ? c : 'rgba(255,255,255,.55)'}"/><path d="M-7 3C-6-5-1-9 6-7C4-5 5-1 7 3z" fill="#e02a28"/><rect x="-9" y="2" width="18" height="4" rx="2" fill="#fff"/><circle cx="7" cy="-6" r="2.400" fill="#fff"/></svg><span style="display:none"></span>`;
  B.ar = B.el.firstChild; B.tx = B.el.lastChild; return B; })(beaconMake);

update = (up => function (dt) { const r = up.apply(this, arguments); if (!selecting) try { scStar(dt || .016); scGun(); if ((SCR.t -= dt || .016) <= 0) { SCR.t = .1; scMilk(); scDots(); if ((SCR.lk = !SCR.lk)) scLights(); } } catch (e) { SCR.err = String(e && e.stack || e); } return r; })(update);
LIT.on = false; WPAIR.on = false;
// ---- the old layout engine measured some 25 things in every frame to find room for buttons that now have a fixed place: its look round only 3 times a second, and the sack's
// button keeps what it did (06 bombBtnTick) without its search for a spot
pezTick = (f => { let n = 0; return function () { if (n++ % 20) return; return f.apply(this, arguments); }; })(pezTick);
bombBtnTick = () => { const S = bombBtn.style, want = selecting ? 'none' : 'flex'; if (S.display !== want) S.display = want; if (gb && !gb.stick && (performance.now() - gb.t0) / 1000 > GBTN.tap) gbOpen(); };
// the round's clock is the moon now
setTimeout(() => { rndPill = () => {}; }, 0);
// the old round map is drawn no more (its canvas, its tiles, its dots)
// (12zzt pause menu > Map brings it back as a choice)
MAP.on = false; if (MAP.el) MAP.el.style.setProperty('display', 'none', 'important');
// the pink pool of light under him (04 HLGROUND) came with the other game's heroes: gone, his own moon and lamps light the snow
HLUM.ground = 0;
if (window.JAX) window.JAX.screen = SCR;
