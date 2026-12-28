// GOD MODE (Colin, Dec 28: "have a God mode on, and once we get everything laid out we'll turn it off and I'll have to do the progression"). docs/areas/god.md says all it does.
// DEV: THE ONE LINE. true = we are building: god mode is on for everybody from the start, the pause menu has the debug pages (assets/debug). false = the real game: off, no switch, no pages, whatever a phone remembers; only ?god=1 in the address still turns it on.
export const DEV = true;
// While DEV is true the switch on the pause menu counts, remembered on this phone; ?god=0 or 1 = for this visit. When it is on, the wheel of the weapon button (weapons/wheel.js, weapons/arm.js) holds every weapon there is, and that of the throw button the golden bottle too (weapons/milk.js).
// No button and no page of its own any more (Colin, Dec 27: "The weapon slot IS the backpack ... we need to combine them into one"). This file loads a weapon he has not had yet and puts it into his hands: PACKED.take(k).
// What there is comes from ONE list, weapons/list.js: a new weapon there is in the wheel by itself. A weapon is loaded when it is chosen, not before; meanwhile the thin arc runs round the weapon button.
// In a town the arms belong to pieces/corner/place/play.js, in the opening they come with its fight. Before he has any arms at all a weapon button of our own stands in the same place, in god mode only.
// GOD.on, GOD.set(on), GOD.watch(f): f(on) now and at every change. GOD.safe, GOD.guard(on): nothing hurts him (weapons/hurt.js), a switch of its own, off
import { glass } from './glass.js'; import { WHEEL } from './weapons/wheel.js';
import { GUNS, PACK, THROWN } from './weapons/list.js';
const KEY = 'santa.dev.god', SAFE = 'santa.dev.safe', all = [], kept = k => { try { return DEV ? localStorage.getItem(k) : null; } catch (e) { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) {} };
let on = kept(KEY) === null ? DEV : kept(KEY) === '1', safe = kept(SAFE) === '1'; { const v = new URLSearchParams(location.search).get('god'); if (v !== null) on = v !== '0'; }
export const GOD = { get on() { return on; }, set(v) { on = !!v; keep(KEY, on); for (const f of all) f(on); }, watch(f) { all.push(f); f(on); }, get safe() { return safe; }, guard(v) { safe = !!v; keep(SAFE, safe); } };
export function god(S, H, arm) {
  if (DEV || on) import('./debug/run.js').then(m => m.run(S, H)).catch(e => console.warn(e));
  const but = glass({ slot: 0, icon: 'fist', label: 'weapon' }), el = but.el; let want = null, busy = false, shown = null, turn = 0, hold = 0;
  const open = (id, x, y) => { hold = 0; WHEEL.open({ el, id, x, y, items: [{ k: 'fist', icon: 'fist' }, ...PACK.map(k => ({ k, icon: k }))], at: 0, pick: k => { if (k !== 'fist') take(k); } }); };
  el.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); clearTimeout(hold); hold = setTimeout(() => open(e.pointerId, e.clientX, e.clientY), 250); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { clearTimeout(hold); hold = 0; });
  // chosen: loaded if it has to be, and in his hands as soon as they are free
  async function take(k) { want = k; if (THROWN[k] || busy) return; busy = true; try { while (want && !THROWN[want]) { const w = want; if (arm.get()?.CA?.lies.some(l => l.k === w)) break; if (window.PLACE?.GO && !PLACE.GO.armed) await arm.make(w); else if (arm.get()) await arm.get().ready(w); else await arm.make(w); if (w === want) break; } } catch (e) { want = null; console.warn(e); } busy = false; }
  const step = H.step; H.step = function (...a) { const r = step.apply(this, a), A = arm.get(), M = window.MILK;
    if (want && THROWN[want]) { if (!M) want = null; else if (M.choose(want)) { if (A) A.bare = true; want = null; } }
    // a hand gun: once = one of it, again = one in each hand
    else if (want && !busy && A && GUNS[want].fist) { const L = A.CA?.lies.find(l => l.k === want); if (L ? A.CA.take(L) : A.wear(want)) want = null; }
    else if (want && !busy && A) { if (A.id === want && !A.bare) want = null; else { const L = A.CA?.lies.find(l => l.k === want); L ? A.CA.take(L) : A.next(want); if (A.id === want && !A.bare) want = null; } }
    const mine = A?.face || but; if (busy) { turn += .02; mine.arc(.12 + turn % .86, true); } else if (turn) { turn = 0; mine.arc(null); }
    // our own button is taken away for good as soon as he has arms: the controller finds the other one by the same name
    if (A) el.remove(); else { const v = on && (M ? !M.info().away : false) && arm.may(); if (v !== shown) { shown = v; but.show(v); } } return r; };
  GOD.watch(v => { if (!v && window.MILK?.gold > 1000) MILK.choose('milk'); }); but.show(false);
  return window.PACKED = { take, get want() { return want; }, get busy() { return busy; } };
}
