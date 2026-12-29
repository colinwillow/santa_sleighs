// THE WORDS UNDER THE TITLE (Colin, Dec 28: "the user probably wouldn't even know that they're supposed to tap the screen ... a subtle little 'tap to' ... tap to clock in"). The only words on the screen of the game itself; everywhere else the rule stays: none.
// One picture (art/tap.webp, drawn by tap_art.py) lying over the scene: no button, it takes no touch. It comes AFTER the loading picture has gone and a tap really starts the game; the tap stamps it (down once, gone, forgotten). With a controller or on a computer: PRESS instead of TAP.
import { VIEW } from './data.js';
import { MENU } from '../menu.js';
// wait: seconds after the scene stands clear. breath: seconds from dark to dark, low: how dark. turn: degrees, crooked as a stamp. Upright: under the crate; sideways: on the snow right of Santa, left of the glass box (BOX points wide)
export const TAP = { wait: 1, breath: 4.6, low: .74, turn: [-1.6, -2.2], wide: [.70, .68], most: 440, box: 76, press: .07, gone: .15, late: 900 };
const CSS = `#tapin{position:fixed;z-index:4;left:0;top:0;pointer-events:none;-webkit-user-select:none;user-select:none;opacity:0;transform-origin:50% 50%;will-change:opacity,transform}
#tapin.on{animation:tapin-on .62s linear both,tapin-br ${TAP.breath}s ease-in-out .62s infinite}
@keyframes tapin-on{0%,9%{opacity:0}10%,22%{opacity:.75}23%,38%{opacity:.12}39%,47%{opacity:.9}48%,60%{opacity:.3}61%,100%{opacity:1}}
@keyframes tapin-br{0%,100%{opacity:1}50%{opacity:${TAP.low}}}
#tapin.down{animation:none;opacity:1;filter:brightness(.8);transition:transform ${TAP.press}s ease-out}#tapin.away{opacity:0;transition:opacity ${TAP.gone}s linear}
@media (prefers-reduced-motion:reduce){#tapin.on{animation:none;opacity:1}}`;
const file = n => new URL(`./art/${n}.webp`, import.meta.url).href, pads = () => { try { return [...navigator.getGamepads()].filter(g => g?.connected && g.buttons.length > 9); } catch (e) { return []; } };
// a recorded rubber stamp (audio/CREDITS.txt, wh_stamp), under it the clack of the machine: [file, seconds later, loudness, speed]. Unpacked before the tap; the phone lets it sound when the finger goes up
const STAMP = [['ms_clack_1', 0, .5, .8], ['wh_stamp', .045, 1.5, .86]];
function stamp() { const all = Promise.all(STAMP.map(async ([f]) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100).decodeAudioData(await (await fetch(new URL(`../../../audio/${f}.mp3`, import.meta.url))).arrayBuffer()))).catch(() => null);
  // a line of its own, opened by the tap and closed afterwards: the game's own sounds need a moment to wake up, a stamp must not
  return async () => { let ac; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } const wake = () => { if (ac.state === 'suspended') ac.resume().catch(() => {}); }, ups = ['pointerup', 'touchend', 'keyup']; wake(); for (const n of ups) addEventListener(n, wake, true); const shut = () => { for (const n of ups) removeEventListener(n, wake, true); ac.close().catch(() => {}); };
    const l = await all; if (!l) { shut(); return; } STAMP.forEach(([, at, vol, rate], i) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = l[i]; s.playbackRate.value = rate; g.gain.value = vol * .8; s.connect(g).connect(ac.destination); s.start(at); }); setTimeout(() => { if (ac.state !== 'running') shut(); else setTimeout(shut, 1200); }, TAP.late); }; }
export function tap(A) {
  const q = new URLSearchParams(location.search); if (q.has('shot') && !q.has('words')) return;
  const el = new Image(), css = document.createElement('style'), hit = stamp(); let turn = 0, gone = false, timer = 0, raf = 0; el.id = 'tapin'; el.alt = ''; el.draggable = false; css.textContent = CSS; document.head.append(css);
  const name = () => pads().length || !matchMedia('(any-pointer: coarse)').matches ? 'press' : 'tap', word = () => { const f = file(name()); if (el.src !== f) el.src = f; };
  // the phone's own margins: home bar and notch
  const probe = document.createElement('i'), inset = k => parseFloat(getComputedStyle(probe)[k]) || 0; probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:0 env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) 0'; document.body.append(probe);
  function put() { if (gone || !el.naturalWidth) return; const W = innerWidth, H = innerHeight, k = el.naturalHeight / el.naturalWidth, v = VIEW(W / H), up = W < H, safe = inset('paddingBottom'); let w, x, y;
    if (up) { w = Math.min(W * TAP.wide[0], TAP.most); x = (W - w) / 2; y = Math.min(v.hy * H + .53 * v.f * H, H - safe - 26 - w * k); }
    else { const a = v.hx * W + .27 * H, b = W - TAP.box - inset('paddingRight'); w = Math.min(H * TAP.wide[1], TAP.most, b - a); x = a + Math.max(0, Math.min(.12 * H, (b - a - w) / 2)); y = H - Math.max(safe, 14) - 8 - w * k; }
    turn = TAP.turn[up ? 0 : 1]; el.style.width = w + 'px'; el.style.transform = `translate(${x}px,${y}px) rotate(${turn}deg)`; }
  el.onload = put; addEventListener('resize', put); addEventListener('gamepadconnected', word); addEventListener('gamepaddisconnected', word); word();
  // a button of the controller starts it as well; what is held down already is no press. Its release counts as the finger's, so that the first jump works
  let was = null; const look = () => { if (gone) return; raf = requestAnimationFrame(look); const l = pads(); if (!l.length) { was = null; return; } const now = l.some(g => g.buttons.some(b => b.pressed)); if (was === false && now && el.classList.contains('on') && !MENU.open) { A.Z.go(); const up = () => pads().some(g => g.buttons.some(b => b.pressed)) ? requestAnimationFrame(up) : dispatchEvent(new PointerEvent('pointercancel', { pointerId: 990 })); up(); return; } was = now; };
  const show = async () => { await el.decode().catch(() => {}); if (gone || !A.on) return; document.body.append(el); put(); el.classList.add('on'); look(); };
  const ready = () => { timer = setTimeout(show, TAP.wait * 1000); };
  addEventListener('santa-go', () => { gone = true; clearTimeout(timer); cancelAnimationFrame(raf); removeEventListener('resize', put); removeEventListener('gamepadconnected', word); removeEventListener('gamepaddisconnected', word); hit(); const end = () => { el.remove(); el.removeAttribute('src'); css.remove(); probe.remove(); }; if (!el.isConnected || !el.classList.contains('on')) { end(); return; }
    el.classList.remove('on'); el.classList.add('down'); el.style.transform += ' translateY(3px) scale(.95)'; setTimeout(() => el.classList.add('away'), TAP.press * 1000 + 40); setTimeout(end, (TAP.press + TAP.gone) * 1000 + 120); }, { once: true });
  // behind the loading picture: after that has melted away (.9 s, begin.js); without one as soon as the street stands
  if (window.COVER) addEventListener('santa-rest', () => setTimeout(ready, 900), { once: true }); else { const w = setInterval(() => { if (window.READY) { clearInterval(w); ready(); } }, 100); }
  window.TAPIN = { el, put, show };
}
