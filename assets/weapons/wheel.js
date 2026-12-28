// THE WHEEL (Colin, Dec 27: "The weapon slot IS the backpack ... you press and hold, and then the little wheel pops out and you can rotate through the wheel ... two concentric circles, and when you turn one, the other one turns the opposite direction, almost like a reverse gear ... and then this satisfying click").
// One wheel for everything he chooses from: his weapons (arm.js, right and left hand) and what he throws (milk.js). Ours, Cyanide has no such thing.
//   WHEEL.open({ el, id, x, y, left, items: [{ k, icon }], at: which one lies in the notch, pick(k, same) })   id = the finger (or 'key') that opened it, x, y where that finger is; same = it was the one already
// Outside the teeth of the big ring sit the pictures, inside them a small wheel turns the big one's motion round, the gear in the middle runs the other way: TEETH.ring / TEETH.sun times as fast, as real gears would.
// Held = open, and it STAYS open when the thumb lifts (Colin, Dec 27: "A press and hold should open it, then you can swipe it around, and then you tap the center or anywhere, a single tap should close it. Otherwise you can't get through the full wheel").
// Swipe wherever there is room, as often as he likes: the ring follows, a little stickier in a groove than between two, a flick spins on and runs down into a groove; a finger put down stops it at once. No end: few things come round again and again.
// A TAP (FEEL.moved, FEEL.tap) = what lies in the notch is his, shut; on a picture beside the notch: that one rolls in first. A finger that has moved, stopped a spin or opened the wheel is no tap. pick is called once, on shutting.
// While it is open the game all but stands still: WHEEL.time(dt) in the page's loop (street.html).
// Controller (santa/pad.js): WHEEL.stick = -1..1 turns, WHEEL.step(1), WHEEL.release() = take it. Keys while it is open: A / D or left / right, mouse wheel, X or Enter take, Escape shuts.
import { shape } from '../glass.js'; import { studio, EAR, heard } from '../sound.js'; import { unpack } from '../cars/fly/sound.js';
// sizes in px: out / teeth / pics = radii of the big ring's rim, of its teeth's middle, of the pictures; edge = the middle lies this far beyond the edge of the screen; up, low = how far above (upright) or below (sideways) the weapon button; notch = degrees the notch stands above the horizontal [upright, sideways]
export const DIAL = { out: 169, teeth: 109, pics: 139, slot: 30, edge: 49, up: 70, low: 52, notch: [14, -4], icon: 55, small: .69, faint: [1, .62, .3], window: 32 };
export const TEETH = { ring: 60, sun: 44, idler: 8 };
// groove = how sticky (0 = the ring exactly as the finger); rub = how fast a flick dies, most = grooves a second; spring, damp = falling into the last groove; jerk = degrees the gear jumps at a click
export const FEEL = { groove: .1, rub: 3.1, flick: 2.2, most: 24, spring: 27, damp: .42, jerk: 4.5, moved: 8, tap: .32, still: 3, slow: .015, back: .15, stick: 9, shut: 150 };
const rad = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mod = (a, n) => ((a % n) + n) % n, TAU = Math.PI * 2;
// a gear of n teeth round 0, 0: r = the middle of its teeth, h = half their height, inner = they point to the middle
const gear = (n, r, h, inner) => { let d = ''; const p = TAU / n, q = inner ? -1 : 1; for (let i = 0; i < n; i++) { const a = i * p; for (const [o, s] of [[-.31, -1], [-.15, 1], [.15, 1], [.31, -1]]) { const R = r + q * s * h, t = a + o * p; d += `${d ? 'L' : 'M'}${(Math.cos(t) * R).toFixed(2)} ${(Math.sin(t) * R).toFixed(2)}`; } } return d + 'Z'; };
const circle = r => `M${r} 0A${r} ${r} 0 1 1 ${-r} 0A${r} ${r} 0 1 1 ${r} 0Z`;
const INK = 'stroke="#fff" stroke-width="1.6" stroke-linejoin="round"', SHADE = 'filter:drop-shadow(0 0 1px rgba(6,10,8,.9)) drop-shadow(0 0 2.5px rgba(6,10,8,.5))';
const plate = (R, body) => { const e = document.createElement('div'); e.style.cssText = `position:absolute;left:${-R}px;top:${-R}px;width:${2 * R}px;height:${2 * R}px;will-change:transform`; e.innerHTML = `<svg viewBox="${-R} ${-R} ${2 * R} ${2 * R}" width="${2 * R}" height="${2 * R}" style="position:static;display:block;overflow:visible;${SHADE}">${body}</svg>`; return e; };

// --- the click. Fetched early, unpacked as soon as there is a sound machine; played in the same call in which the groove is reached
const TAKES = { clack: 4, quick: 4, lock: 2 }, raw = {}, buf = {}, turn = { clack: 0, quick: 0, lock: 0 }; let out = null, of = null;
const fetchAll = () => { if (raw.clack_1) return; for (const k in TAKES) for (let i = 1; i <= TAKES[k]; i++) raw[`${k}_${i}`] = fetch(new URL(`../../audio/wh_${k}_${i}.jxa`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).then(b => { raw[`${k}_${i}`].b = b; ready(); }).catch(() => {}); };
const ready = () => { const s = studio(); if (!s) return null; if (of !== s.ac) { of = s.ac; out = of.createGain(); out.gain.value = .8; out.connect(of.destination); for (const n in buf) delete buf[n]; } for (const n in raw) if (!buf[n] && raw[n].b) buf[n] = unpack(of, raw[n].b); return s; };
function click(k, vol = 1) { if (EAR.test) heard.push('wh_' + k); if (!ready()) return; const n = turn[k] = (turn[k] + 1 + (Math.random() * (TAKES[k] - 1) | 0)) % TAKES[k], b = buf[`${k}_${n + 1}`]; if (!b) return; const s = of.createBufferSource(), g = of.createGain(); s.buffer = b; s.playbackRate.value = .985 + Math.random() * .03; g.gain.value = vol; s.connect(g); g.connect(out); s.start(); WHEEL.clicks = (WHEEL.clicks || 0) + 1; }
// everything else is turned down while it is open
const hush = on => { const s = studio(); if (s) s.out.gain.setTargetAtTime(on ? .14 : .8, s.ac.currentTime, on ? .05 : .06); };

let W = null, k0 = 1;
export const WHEEL = window.WHEEL = { stick: 0, get on() { return !!W && !W.gone; }, get info() { return W && { p: W.p, v: W.v, n: near(), k: item(near()).k, mode: W.mode, cx: W.cx, cy: W.cy, notch: W.notch, shown: W.last }; }, open, shut, step, release,
  // how much time goes by for the game: next to nothing while it is open, all of it again within FEEL.back seconds
  time(dt) { if (W && !W.gone) { k0 = 0; return dt * FEEL.slow; } if (k0 < 1) { k0 = Math.min(1, k0 + dt / FEEL.back); return dt * Math.max(FEEL.slow, k0 * k0); } return dt; }, fetch: fetchAll };
const item = i => W.items[mod(i, W.items.length)], near = () => Math.round(W.p), sticky = p => p - FEEL.groove * Math.sin(TAU * p);
let css = null;
const style = () => { if (css) return; css = document.createElement('style'); css.textContent = `body.whr .gl.c:not([aria-label="weapon left"]){opacity:0!important}.whl{position:fixed;inset:0;z-index:6;overflow:hidden;touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}.whl>.pane{position:absolute;border-radius:50%;background:rgba(14,20,17,.3);-webkit-backdrop-filter:blur(5px) saturate(.75);backdrop-filter:blur(5px) saturate(.75);transition:opacity .12s}.whl>.pane.in{opacity:0;transform:none}.whl>.dial{position:absolute;width:0;height:0;transition:transform .15s cubic-bezier(.2,1.5,.5,1),opacity .12s}.whl>.dial.in{transform:scale(.7);opacity:0}.whl .whm{position:absolute}.whl .whp{position:absolute;left:0;top:0;width:0;height:0;will-change:transform,opacity}.whl .whp svg{position:absolute!important;left:${-DIAL.icon / 2}px;top:${-DIAL.icon / 2}px;width:${DIAL.icon}px!important;height:${DIAL.icon}px!important}`; document.head.append(css); };

function open(o) {
  if (!o.items.length || document.querySelector('#mn-s.on')) return false; if (W) W.box.remove(); style(); fetchAll(); ready(); hush(true);
  const wide = innerWidth > innerHeight, q = o.el.getBoundingClientRect(), M = o.left ? -1 : 1, D = DIAL, cx = o.left ? -D.edge : innerWidth + D.edge, by = o.by ?? q.top + q.height / 2, half = D.pics * Math.sin(2 * D.slot * rad) + D.icon * .4, cy = clamp(wide ? by + (o.low ?? D.low) : by - D.up, half + 8, innerHeight - half - 8), up = D.notch[wide ? 1 : 0] * rad;
  // angles as on the screen, y down: the notch is on the side towards the middle
  const notch = o.left ? -up : Math.PI + up, box = document.createElement('div'), all = document.createElement('div'), mask = document.createElement('div'); box.className = 'whl'; box.setAttribute('aria-label', 'wheel'); all.className = 'dial in'; all.style.left = cx + 'px'; all.style.top = cy + 'px';
  const R = D.out + 8, deg = notch / rad + 90; mask.className = 'whm'; mask.style.cssText = `left:${-R}px;top:${-R}px;width:${2 * R}px;height:${2 * R}px`; const im = `conic-gradient(from ${deg - 180}deg,transparent 96deg,#000 128deg,#000 232deg,transparent 264deg)`; mask.style.webkitMaskImage = mask.style.maskImage = im;
  const mid = document.createElement('div'); mid.style.cssText = `position:absolute;left:${R}px;top:${R}px`; mask.append(mid);
  // the teeth fit: r of each wheel goes with its number of teeth, the small one sits between the two
  const m = D.teeth / TEETH.ring, h = m * .92, rs = m * TEETH.sun, ri = m * TEETH.idler, ra = rs + ri, phi = notch + 27 * rad * M * (wide ? -1 : 1);
  const ring = plate(D.out, `<path d="${circle(D.out - 1)}" fill="none" ${INK} stroke-opacity=".7"/><path d="${gear(TEETH.ring, D.teeth, h, true)}" fill="none" ${INK} stroke-opacity=".85"/>`);
  const holes = Array.from({ length: 6 }, (_, i) => { const a = i * TAU / 6; return `<circle cx="${Math.cos(a) * rs * .72}" cy="${Math.sin(a) * rs * .72}" r="${rs * .15}" fill="none" ${INK} stroke-opacity=".6"/>`; }).join('');
  const sun = plate(rs + 8, `<path d="${gear(TEETH.sun, rs, h)}" fill="none" ${INK} stroke-opacity=".9"/>${holes}`), idle = plate(ri + 8, `<path d="${gear(TEETH.idler, ri, h)}" fill="none" ${INK} stroke-opacity=".9"/><circle r="${ri * .3}" fill="none" ${INK} stroke-opacity=".7"/>`), hold = document.createElement('div'); hold.style.cssText = `position:absolute;left:${Math.cos(phi) * ra}px;top:${Math.sin(phi) * ra}px`; hold.append(idle);
  const pics = Array.from({ length: 7 }, () => { const e = document.createElement('div'); e.className = 'whp'; e.i = null; mid.append(e); return e; });
  mid.prepend(ring, sun, hold);
  // the notch: a window round what is chosen, a tooth that clicks into the rim
  const win = document.createElement('div'); win.style.cssText = `position:absolute;left:${Math.cos(notch) * D.pics}px;top:${Math.sin(notch) * D.pics}px`; const w = D.window; win.append(plate(w + 6, `<circle r="${w}" fill="rgba(255,255,255,.13)" ${INK} stroke-opacity=".95"/>`)); const pawl = plate(12, `<path d="M-7 0L4 -5.500V5.500Z" fill="#fff" stroke="none"/>`), ph = document.createElement('div'); ph.style.cssText = `position:absolute;left:${Math.cos(notch) * (D.out + 5)}px;top:${Math.sin(notch) * (D.out + 5)}px;transform:rotate(${notch / rad}deg)`; ph.append(pawl);
  // one calm pane of frosted glass behind all of it. A sibling, not a child: glass inside something masked or faded sees nothing of the street
  const pane = document.createElement('div'), P = D.out - 1; pane.className = 'pane in'; pane.style.cssText = `left:${cx - P}px;top:${cy - P}px;width:${2 * P}px;height:${2 * P}px;-webkit-mask-image:${im};mask-image:${im}`;
  all.append(mask, win, ph); box.append(pane, all); document.body.append(box); document.body.classList.add('glr'); document.body.classList.toggle('whr', !o.left); o.el.classList.remove('dn'); const was = o.el.style.opacity; o.el.style.opacity = 0;
  const at = Math.max(0, o.at ?? 0); W = { ...o, was, box, all, cx, cy, notch, M, ring, sun, idle, pics, win, pawl, phi, p: at, v: 0, last: at, from: at, mode: o.id == null || o.id === 'key' ? 'open' : 'held', id: o.id === 'key' ? null : o.id ?? null, moved: 0, a: 0, hist: [], jerk: 0, lift: 0, pop: 0, t: performance.now(), said: 0 };
  if (o.x != null) grip(o.x, o.y); draw(); all.offsetWidth; all.className = 'dial'; pane.className = 'pane'; requestAnimationFrame(frame); return true;
}
// shut without choosing
function shut() { if (!W || W.gone) return; const w = W; w.gone = true; hush(false); WHEEL.stick = 0; w.box.style.pointerEvents = 'none'; w.all.className = 'dial in'; w.box.firstChild.className = 'pane in'; w.el.style.opacity = w.was; document.body.classList.remove('glr', 'whr'); setTimeout(() => { w.box.remove(); if (W === w) W = null; }, FEEL.shut); }
const angle = (x, y) => Math.atan2(y - W.cy, x - W.cx), grip = (x, y) => { W.a = angle(x, y); W.gx = x; W.gy = y; W.hist = [[performance.now(), W.p]]; };
// every groove on the way is one click, at the moment what lies in the notch changes
function go(p) { W.p = p; const n = near(); if (n === W.last) return; const dir = Math.sign(n - W.last), now = performance.now(), gap = (now - W.said) / 1000 / Math.abs(n - W.last), quick = gap < .085; W.last = n; W.said = now; click(quick ? 'quick' : 'clack', quick ? clamp(gap / .085, .35, 1) * .55 : .8); W.jerk = FEEL.jerk * dir * (quick ? .6 : 1); W.lift = 1; }
// the same way of the finger turns it as far everywhere on the screen, as if it lay on the pictures
function drag(x, y) { let d = angle(x, y) - W.a; d -= TAU * Math.round(d / TAU); W.a += d; d *= clamp(Math.hypot(x - W.cx, y - W.cy) / DIAL.pics, .5, 4); W.moved = Math.max(W.moved, Math.hypot(x - W.gx, y - W.gy)); if (W.moved < FEEL.moved) return; if (W.mode === 'open' || W.mode === 'spin' || W.mode === 'fall') W.mode = 'held'; go(W.p - d / (DIAL.slot * rad)); const now = performance.now(); W.hist.push([now, W.p]); while (W.hist.length > 2 && now - W.hist[0][0] > 90) W.hist.shift(); }
// let go: a flick spins on, else straight into the nearest groove
function off() { W.id = null; const now = performance.now(), [t, p] = W.hist[0] || [now, W.p], v = now - (W.hist.at(-1)?.[0] ?? now) > 60 ? 0 : clamp((W.p - p) / Math.max(.02, (now - t) / 1000), -FEEL.most, FEEL.most); W.v = v; if (Math.abs(v) > FEEL.flick) { W.mode = 'spin'; W.to = Math.round(W.p + v / FEEL.rub); W.rub = Math.abs(W.to - W.p) > .01 ? v / (W.to - W.p) : FEEL.rub; } else { W.mode = 'fall'; W.to = near(); } }
// this one, and shut
const roll = i => { W.mode = 'fall'; W.to = i; W.v = 0; W.take = true; };
function step(n) { if (!WHEEL.on || W.take) return; const was = W.mode === 'nudge' ? W.to : near(); W.mode = 'nudge'; W.to = was + n; W.moved = 99; }
// what lies in the notch is his now
function release() { if (!WHEEL.on || W.take) return; roll(W.mode === 'nudge' ? W.to : near()); W.id = null; }
function chosen() { const w = W, k = item(w.to).k, same = mod(w.to, w.items.length) === mod(w.from, w.items.length); w.done = true; click('lock', 1); w.pop = 1; w.jerk = FEEL.jerk * .8; w.pick(k, same); setTimeout(() => { if (W === w) shut(); }, 90); }
function frame(now) { if (!W || W.gone) return; requestAnimationFrame(frame); if (document.querySelector('#mn-s.on')) { shut(); return; } const dt = Math.min(.05, (now - W.t) / 1000); W.t = now; if (dt <= 0) return; const F = FEEL;
  if (Math.abs(WHEEL.stick) > .02 && !W.take) { W.mode = 'stick'; W.moved = 99; go(W.p + WHEEL.stick * F.stick * dt); } else if (W.mode === 'stick') { W.mode = 'nudge'; W.to = near(); W.v = 0; }
  // a spin runs out exactly in a groove; the last half of the way is the spring's
  if (W.mode === 'spin') { W.v *= Math.exp(-W.rub * dt); go(W.to - W.v / W.rub); if (Math.abs(W.to - W.p) < .55) W.mode = 'fall'; }
  else if (W.mode === 'fall' || W.mode === 'nudge') { for (let i = 0; i < 4; i++) { const h = dt / 4, x = W.p - W.to; W.v += (-F.spring * F.spring * x - 2 * F.damp * F.spring * W.v) * h; const p = W.p + W.v * h; if (W.mode === 'fall' && W.take && !W.done && (Math.abs(p - W.to) < .02 || (p - W.to) * (W.p - W.to) <= 0)) { W.p = p; W.last = W.to; chosen(); } else if (W.mode === 'fall' && Math.abs(p - W.to) < .5) { W.p = p; if (Math.abs(W.v) < .02 && Math.abs(p - W.to) < .002) { W.p = W.to; W.v = 0; W.mode = 'open'; } } else go(p); if (W.gone) return; } }
  W.jerk *= Math.exp(-22 * dt); W.lift *= Math.exp(-20 * dt); W.pop *= Math.exp(-13 * dt); draw(); }
function draw() { const D = DIAL, q = sticky(W.p), a = -q * D.slot, r = TEETH.ring, S = D.slot * rad, n = near(), e = (deg, x) => { x.style.transform = `rotate(${deg.toFixed(3)}deg)`; }, f = W.phi / rad;
  // at rest a gap of the ring, a tooth of the small wheel and a gap of the gear lie in one line
  e(f + 180 / r + a, W.ring); e(f + a * r / TEETH.idler, W.idle); e(f + 180 / TEETH.sun - a * r / TEETH.sun + W.jerk, W.sun);
  for (let j = 0; j < 7; j++) { const i = n - 3 + j, x = W.pics[mod(i, 7)], o = i - q, l = Math.abs(o); if (x.i !== i) { x.i = i; x.innerHTML = shape(item(i).icon, D.icon); } const t = W.notch + o * S, k = l < 1 ? 1 - (1 - D.small) * l * l * (3 - 2 * l) : D.small * (1 - .08 * (l - 1)), g = l >= 3 ? 0 : D.faint[Math.floor(l)] + ((D.faint[Math.floor(l) + 1] ?? 0) - D.faint[Math.floor(l)]) * (l % 1); x.style.opacity = g.toFixed(3); x.style.transform = `translate(${(Math.cos(t) * D.pics).toFixed(2)}px,${(Math.sin(t) * D.pics).toFixed(2)}px) scale(${(k * (1 + (l < .5 ? .2 * W.pop : 0))).toFixed(3)})`; }
  W.win.style.transform = `scale(${(1 + .1 * W.pop - .05 * W.lift).toFixed(3)})`; W.pawl.style.transform = `translateX(${(W.lift * 6).toFixed(2)}px)`; }

// --- fingers. Nobody else on the page hears of them while it is open
// The finger that came down last turns it: the lifting of the one before may have got lost, and then it would hold the wheel for ever.
// The controller's made-up fingers (santa/pad.js) do not turn it: e.isTrusted tells them apart. Never by the number of the finger: browsers count on and on, or begin with huge ones
let tap = null; const mine = e => W && !W.gone && (e.pointerId === W.id || e.pointerId === tap?.id), eat = e => { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
addEventListener('pointerdown', e => { if (!WHEEL.on || !W.box.contains(e.target)) return; eat(e); if (W.take) return; W.id = e.pointerId; try { W.box.setPointerCapture(e.pointerId); } catch { } const q = W.el.getBoundingClientRect(); tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), spun: Math.abs(W.v) > FEEL.still && (W.mode === 'spin' || W.mode === 'fall'), button: Math.hypot(e.clientX - q.left - q.width / 2, e.clientY - q.top - q.height / 2) }; if (W.mode !== 'open') W.mode = 'held'; W.v = 0; W.moved = 0; grip(e.clientX, e.clientY); }, true);
addEventListener('pointermove', e => { if (!mine(e)) return; eat(e); if (e.isTrusted && W.id !== null) drag(e.clientX, e.clientY); }, true);
const up = e => { if (!mine(e)) return; eat(e); const t = tap; tap = null; if (W.take) { W.id = null; return; } const still = W.moved < FEEL.moved; off(); if (!still) return; W.v = 0; W.mode = 'fall'; W.to = near();
  // the lifting right after opening, a long rest, a finger that stopped a spin: nothing but still
  if (!t || t.spun || e.type === 'pointercancel' || (performance.now() - t.t) / 1000 > FEEL.tap) return;
  // on a picture beside the notch = that one, unless the (hidden) button lies nearer; anywhere else = the one in the notch
  let best = 0, l = Math.min(t.button, DIAL.icon * .6); for (const i of [-2, -1, 1, 2]) { const a = W.notch + i * DIAL.slot * rad, d = Math.hypot(t.x - W.cx - Math.cos(a) * DIAL.pics, t.y - W.cy - Math.sin(a) * DIAL.pics); if (d < l) { l = d; best = i; } } roll(near() + best); };
addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); addEventListener('blur', shut); document.addEventListener('visibilitychange', () => { if (document.hidden) shut(); });
addEventListener('wheel', e => { if (WHEEL.on) step(Math.sign(e.deltaY)); }, { passive: true });
addEventListener('keydown', e => { if (!WHEEL.on) return; const n = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 }[e.code]; if (n) { step(n); eat(e); } else if (e.code === 'Escape') { shut(); eat(e); } else if (e.code === 'Enter' || e.code === 'KeyX') { if (!e.repeat) release(); eat(e); } }, true);
