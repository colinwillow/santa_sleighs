// GOD MODE (Colin, Dec 25): a switch on the pause menu, remembered on this phone, off by default; ?god=1 = on for this visit. When it is on, a backpack hangs under the weapon button.
// Held for a moment it opens: every weapon there is, as pictures; the game stands still. A tap on one (or sliding to it and letting go) = it is in his hands. Beside them = closed again.
// The pictures come from ONE list, assets/weapons/list.js: a new weapon there is in the backpack by itself. A weapon is loaded when it is chosen, not before.
// In a town the arms belong to pieces/corner/place/play.js, in the opening they come with its fight: before that there is no backpack.
// GOD.on, GOD.set(on), GOD.watch(f): f(on) now and at every change
import { glass, inner } from './glass.js'; import { press } from './got.js';
import { GUNS, PACK, THROWN } from './weapons/list.js';
const KEY = 'santa.god', all = []; let on = false; try { on = localStorage.getItem(KEY) === '1'; } catch (e) {} { const v = new URLSearchParams(location.search).get('god'); if (v !== null) on = v !== '0'; }
export const GOD = { get on() { return on; }, set(v) { on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} for (const f of all) f(on); }, watch(f) { all.push(f); f(on); } };
const HOLD = 220;
const CSS = `.pack{position:fixed;inset:0;z-index:9;display:none;align-items:center;justify-content:center;background:rgba(8,14,11,.72);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}.pack.on{display:flex}.pack>div{display:grid;grid-template-columns:repeat(4,82px);gap:4px 6px;justify-items:center}.pack hr{grid-column:1/-1;width:60%;height:0;margin:8px 0;border:0;border-top:2px dashed rgba(241,234,210,.4)}
.pack button{position:relative!important;width:82px;height:82px}.pack button i{position:absolute;inset:0;margin:auto;display:flex;align-items:center;justify-content:center;border-radius:50%;box-sizing:border-box;background:rgba(10,14,10,.42);border:1px solid rgba(255,255,255,.24)}.pack button b{opacity:.92}.pack button.now i{background:rgba(255,255,255,.2);border:2.5px solid #fff}.pack button.hot i{background:rgba(255,255,255,.3);transform:scale(1.12)}
@media (orientation:landscape){.pack>div{grid-template-columns:repeat(8,78px);gap:4px 8px}.pack button{width:78px;height:78px}.pack hr{margin:4px 0}}`;
export function god(S, H, sheet, arm) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); const box = sheet.add('pack'), grid = document.createElement('div'), B = new Map(); box.append(grid);
  const add = (k, icon) => { const b = document.createElement('button'); b.setAttribute('aria-label', k); b.innerHTML = inner(icon, 70); b.pick = () => { press('tap', true); sheet.shut(); take(k); }; grid.append(b); B.set(k, b); };
  for (const k of PACK) add(k, k); grid.append(document.createElement('hr')); for (const k in THROWN) add(k, THROWN[k]);
  // a tap beside the pictures closes it (menu.js)
  box.dataset.beside = 1;
  const but = glass({ slot: 1, icon: 'pack', label: 'backpack' }), el = but.el; let id = null, hold = 0, open = false, hot = null, want = null, busy = false, shown = null, turn = 0;
  const held = () => THROWN[want] ? want : arm.get() && !arm.get().bare ? arm.get().id : !window.MILK ? null : MILK.kind === 'ball' ? 'ball' : MILK.gold ? 'gold' : 'milk';
  const at = e => { const x = document.elementsFromPoint(e.clientX, e.clientY).map(n => n.closest?.('.pack button')).find(Boolean); return x || null; }, heat = b => { if (hot !== b) { hot?.classList.remove('hot'); hot = b; b?.classList.add('hot'); if (b) press('tick', true); } };
  const show = () => { hold = 0; open = true; const h = held(); for (const [k, b] of B) b.classList.toggle('now', k === h); sheet.open(box); press('out', true); };
  const end = () => { clearTimeout(hold); hold = 0; id = null; open = false; heat(null); };
  el.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); if (id !== null) return; id = e.pointerId; try { el.setPointerCapture(id); } catch (x) {} hold = setTimeout(show, HOLD); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id && open) heat(at(e)); });
  el.addEventListener('pointerup', e => { if (e.pointerId !== id) return; const b = hot, short = !open; end(); if (short) { but.pop(); press('tap'); } b?.pick(); }); el.addEventListener('pointercancel', e => { if (e.pointerId === id) end(); });
  // chosen: loaded if it has to be, and in his hands as soon as they are free
  async function take(k) { want = k; if (THROWN[k] || busy) return; busy = true; try { while (want && !THROWN[want]) { const w = want; if (arm.get()?.CA?.lies.some(l => l.k === w)) break; if (window.PLACE?.GO && !PLACE.GO.armed) await arm.make(w); else if (arm.get()) await arm.get().ready(w); else await arm.make(w); if (w === want) break; } } catch (e) { want = null; console.warn(e); } busy = false; }
  const step = H.step; H.step = function (...a) { const r = step.apply(this, a), A = arm.get(), M = window.MILK;
    if (want && THROWN[want]) { if (!M) want = null; else if (M.choose(want)) { if (A) A.bare = true; want = null; } }
    else if (want && !busy && A && GUNS[want].fist && A.pair.r) { const L = A.CA?.lies.find(l => l.k === want), Q = A.pair; if (!L && A.id !== Q.r && (Q.r === want || Q.l === want)) { A.next(Q.r); if (A.id === Q.r) want = null; } else if (L ? A.CA.take(L) : A.wear(want)) want = null; }
    else if (want && !busy && A) { if (A.id === want && !A.bare) want = null; else { const L = A.CA?.lies.find(l => l.k === want); L ? A.CA.take(L) : A.next(want); if (A.id === want && !A.bare) want = null; } }
    if (busy) { turn += .02; but.arc(.12 + turn % .86, true); } else if (turn) { turn = 0; but.arc(null); }
    const v = on && (M ? !M.info().away : !!A) && (!!A || arm.may()); if (v !== shown) { shown = v; but.show(v); } return r; };
  GOD.watch(v => { if (!v && window.MILK?.gold > 1000) MILK.choose('milk'); }); but.show(false);
  return window.PACKED = { take, box, but, get want() { return want; }, get busy() { return busy; } };
}
