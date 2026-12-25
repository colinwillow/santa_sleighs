// The way back: one small round button at the top left. A tap stops the game and shows three pictures: go on (the big one), again from the start, back to the start page (start.html). Escape does the same.
// Pages without a game to stop: import { back } and call back(): the button is a little house and goes straight to the start page.
// Import this first of all, before anything makes sounds or listens to touches: it keeps its own touches from everybody else, and it knows every sound machine so that it can hold them.
import { inner } from '../../assets/glass.js';
export const MENU = { open: false };
const INK = '#15180f', RED = '#b84634', CREAM = '#e6d8b2', PAPER = '#d9c89a', TEAL = '#6f9488', SNOW = '#f1ead2', WARM = '#e9ae3c';
// --- pictures, all in a field of 100 x 100
const line = (d, w = 4, c = INK, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`, area = (d, c, w = 4) => `<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
// a stick of candy along d: ink, cream, red stripes
const candy = (d, w) => line(d, w + 7) + line(d, w, CREAM) + `<path d="${d}" fill="none" stroke="${RED}" stroke-width="${w}" stroke-dasharray="7 8"/>`;
const ring = n => { const r = 45, q = 2 * Math.PI * r / n / 2; return `<circle cx="50" cy="50" r="49" fill="${INK}"/><circle cx="50" cy="50" r="${r}" fill="${PAPER}" stroke="${CREAM}" stroke-width="5"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="${RED}" stroke-width="5" stroke-dasharray="${q} ${q}"/><circle cx="50" cy="50" r="42" fill="none" stroke="${INK}" stroke-width="1.8"/>`; };
const house = area('M29 52 L29 76 L71 77 L71 51 L50 33 Z', TEAL) + area('M60 40 L60 24 L69 25 L69 47 Z', RED, 3.4) + area('M20 53 C22 45 30 43 34 37 C40 30 46 24 51 24 C57 26 62 34 68 39 C73 43 79 47 80 54 C75 58 71 53 67 52 C61 47 56 41 50 37 C44 41 38 48 32 52 C28 57 23 58 20 53 Z', SNOW) + area('M37 56 h12 v12 h-12 Z', WARM, 3.2) + line('M43 56.500 V67.500 M37.500 62 H48.500', 2.2) + area('M56 58 h9 v18.500 h-9 Z', RED, 3.2);
const PIC = {
  go: area('M35 24 L77 50 L35 77 Z', RED, 5) + area('M31 31 C30 21 38 19 44 24 C52 29 60 33 67 39 C72 43 69 48 64 45 C60 43 58 47 54 44 C50 40 47 45 43 41 C40 38 36 43 33 39 Z', SNOW, 3.6),
  again: candy('M68.500 34.500 A24.500 24.500 0 1 0 74.500 51', 9) + area('M56 37 L79 41 L75 18 Z', RED, 4),
  home: house };
const svg = (k, rim) => !PIC[k] ? '' : `<svg viewBox="0 0 100 100" width="100%" height="100%">${rim ? ring(12) : `<circle cx="50" cy="50" r="47" fill="${TEAL}" stroke="${INK}" stroke-width="4.500"/>`}${PIC[k]}</svg>`;
const CSS = `#mn,#mn *{box-sizing:border-box;touch-action:none;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#mn button{display:block;padding:0;border:0;background:none;cursor:pointer;outline:0}#mn svg{display:block;pointer-events:none}
#mn-b{position:fixed;z-index:7;left:max(6px,env(safe-area-inset-left));top:calc(env(safe-area-inset-top) + 6px);width:56px;height:56px;padding:0}#mn-b:not(.gl){padding:6px!important}body.ld #mn-b{display:none}#mn button:active{transform:scale(.92)}
#mn-s{position:fixed;inset:0;z-index:9;display:none;align-items:center;justify-content:center;gap:clamp(12px,4vw,34px);background:#0d1a16b8}#mn-s.on{display:flex}#mn-s button{width:min(24vw,104px);height:min(24vw,104px)}#mn-s button.go{width:min(36vw,156px);height:min(36vw,156px)}#mn-s.on button{animation:mn .24s cubic-bezier(.3,1.7,.5,1) backwards}#mn-s.on button:not(.go){animation-delay:.05s}@keyframes mn{from{transform:scale(.6);opacity:0}}
#mn-s button.try{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));width:64px;height:64px}
#mn button:focus-visible{outline:3px solid ${WARM};border-radius:50%}
/* while he builds, the top left belongs to the building buttons: underneath them */
body:has(#pl-l:not(.off)) #mn-b{top:calc(max(10px,env(safe-area-inset-top)) + 52px)}body:has(.pile) #mn-b{display:none}`;
const make = (p, id, pic, label, rim, cls) => { const b = document.createElement('button'); if (id) b.id = id; if (cls) b.className = cls; b.setAttribute('aria-label', label); b.innerHTML = svg(pic, rim); p.append(b); return b; };
// --- touches: what begins on the menu stays with it; nobody else in the page hears of it, not even the listeners on the window
let root = null, todo = null; const mine = new Map(), inside = e => root && e.target instanceof Node && root.contains(e.target);
for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(n, e => {
  if (n === 'pointerdown' && inside(e)) mine.set(e.pointerId, e.target.closest?.('button')); if (!mine.has(e.pointerId) && !(MENU.open && inside(e))) return; e.stopImmediatePropagation();
  if (n === 'pointerup' || n === 'pointercancel') { const b = mine.get(e.pointerId); mine.delete(e.pointerId); const at = n === 'pointerup' && b && document.elementFromPoint(e.clientX, e.clientY); if (at && b.contains(at)) todo?.(b); } }, { capture: true });
for (const n of ['touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'dblclick', 'contextmenu', 'wheel']) addEventListener(n, e => { if (!inside(e)) return; e.stopImmediatePropagation(); if (e.cancelable && n !== 'mousedown' && n !== 'mouseup') e.preventDefault(); }, { capture: true, passive: false });
// a click comes here only from the keyboard or a screen reader: fingers are done above
addEventListener('click', e => { if (!inside(e)) return; e.stopImmediatePropagation(); if (!e.detail) { const b = e.target.closest?.('button'); if (b) todo?.(b); } }, true);
// --- every sound machine of the page, held while the menu is open
const all = new Set(), held = new Set();
for (const n of ['AudioContext', 'webkitAudioContext']) { const K = window[n]; if (!K || K.kept) continue; const L = class extends K { constructor(...a) { super(...a); all.add(this); if (MENU.open) { held.add(this); super.suspend(); } } resume() { if (MENU.open) { held.add(this); return Promise.resolve(); } return super.resume(); } }; L.kept = true; window[n] = L; }
const go = url => { location.href = url; }, START = 'start.html';
function set(on) { if (MENU.open === on) return; const s = document.getElementById('mn-s');
  if (on) { for (const a of all) if (a.state === 'running') held.add(a); MENU.open = true; for (const a of held) a.suspend(); window.dispatchEvent(new Event('blur')); } else { MENU.open = false; if (!document.hidden) for (const a of held) a.resume(); held.clear(); }
  s.classList.toggle('on', on); document.getElementById('mn-b').style.visibility = on ? 'hidden' : ''; }
function put() { const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); root = document.createElement('div'); root.id = 'mn'; document.body.append(root); }
export function menu() {
  if (root) return; put(); const b = make(root, 'mn-b', 'stop', 'menu', 0, 'gl'); b.innerHTML = inner('stop'); const s = document.createElement('div'); s.id = 'mn-s'; root.append(s); const again = make(s, '', 'again', 'again from the start', 1), on = make(s, '', 'go', 'go on', 1, 'go'), home = make(s, '', 'home', 'start page', 1);
  todo = x => { if (x === b) set(true); else if (x === on) set(false); else if (x === again) location.reload(); else if (x === home) go(START); else tests.get(x)?.(); };
  // keys: while it is open the game hears nothing. Letting go it still hears, or a key would stay down
  addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat) { e.stopImmediatePropagation(); set(!MENU.open); } else if (MENU.open) e.stopImmediatePropagation(); }, true);
}
// something to try both ways: a small picture at the bottom right of the open menu. draw() = its inside for a field of 100 x 100, tap() switches it
const tests = new Map();
export function trial(label, draw, tap) { const s = document.getElementById('mn-s'); if (!s) return; const b = make(s, '', '', label, 0, 'try'), show = () => { b.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="47" fill="${TEAL}" stroke="${INK}" stroke-width="4.500"/>${draw({ area, line, RED, CREAM, SNOW, WARM })}</svg>`; }; show(); tests.set(b, () => { tap(); show(); }); }
export function back() { if (root) return; put(); const b = make(root, 'mn-b', 'home', 'start page'); todo = x => { if (x === b) go(START); }; }
