// THE FINGER IN A SCENE WITH SPEECH, one answer for all of them (Colin, Dec 26: on the phone nothing is heard before the first tap, and tapping skipped the scene).
//   const F = film({ on: () => is the scene playing, skip: () => end it });   every frame: F.step()
//   F.wait   true until the first tap: the scene stands there alive and does not begin. The tap switches the sound on and starts it, nothing else. Where the sound is on already nobody has to wait
//   after that a tap does nothing. Skipping: keep the finger (Space, Enter) down for HOLD seconds, a ring fills round it
import { studio, EAR } from './sound.js';
//   play: true = a scene in the middle of playing (he has touched the screen long ago): it never waits for a first tap
export const HOLD = { s: 1, show: .16, move: 34, size: 104, late: 1.2 };
let el = null, arc = null;
const ring = (x, y, k) => { if (!el) { if (k <= 0) return; el = document.createElement('div'); const s = HOLD.size, r = s / 2 - 5; el.style.cssText = `position:fixed;z-index:60;width:${s}px;height:${s}px;margin:${-s / 2}px 0 0 ${-s / 2}px;pointer-events:none;opacity:0;transition:opacity .15s`; el.innerHTML = `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" fill="none"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" stroke="#10201f" stroke-opacity=".45" stroke-width="8"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" stroke="#f3ead2" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="0 200" transform="rotate(-90 ${s / 2} ${s / 2})"/></svg>`; arc = el.querySelectorAll('circle')[1]; document.body.append(el); }
  if (k > 0) { el.style.left = x + 'px'; el.style.top = y + 'px'; arc.setAttribute('stroke-dasharray', `${Math.min(1, k) * 100} 200`); } el.style.opacity = k > 0 ? 1 : 0; };
export function film({ on, skip, play = false }) {
  let begun = play, tapped = 0, down = null; const now = () => performance.now() / 1000, off = () => { if (down) { down = null; ring(0, 0, 0); } };
  const press = (id, x, y) => { if (!on() || down || !begun) return; down = { id, x, y, t: now() }; }, up = id => { if (on() && !begun) tapped ||= now(); if (down?.id === id) off(); };
  addEventListener('pointerdown', e => press(e.pointerId, e.clientX, e.clientY), true); addEventListener('pointerup', e => up(e.pointerId), true); addEventListener('pointercancel', e => { if (down?.id === e.pointerId) off(); }, true); addEventListener('blur', off);
  addEventListener('pointermove', e => { if (down?.id === e.pointerId && Math.hypot(e.clientX - down.x, e.clientY - down.y) > HOLD.move) off(); }, true); addEventListener('contextmenu', e => { if (on()) e.preventDefault(); }, true);
  addEventListener('keydown', e => { if (!e.repeat && /^(Space|Enter)$/.test(e.code)) press(e.code, innerWidth / 2, innerHeight * .8); }); addEventListener('keyup', e => up(e.code));
  return { get wait() { if (!begun && (studio() || tapped && (!EAR.on || now() - tapped > HOLD.late))) begun = true; return !begun; },
    step() { if (!down) return; if (!on()) { off(); return; } const t = now() - down.t; if (t >= HOLD.s) { off(); skip(); } else if (t > HOLD.show) ring(down.x, down.y, (t - HOLD.show) / (HOLD.s - HOLD.show) + .001); } };
}
