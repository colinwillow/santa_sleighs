// The two sticks on the screen, for whoever wants to see them: hidden by default, a small glass button beside the pause button shows and hides them, and it is remembered (Colin's play test, docs/PLAY.md).
// It only draws. Where the thumbs are is read from pieces/corner/santa/thumbs.js (I.L, I.R: id, ox, oy, x, y). Look and size as in Cyanide: the ring stands where the thumb came down, only while it is down.
import { glass, ICON } from './glass.js';
const KEY = 'santa.sticks', R = 65, KNOB = 56;
ICON.sticks ||= '<circle cx="16" cy="16" r="12.8" fill="none" stroke="#fff" stroke-width="2.2"/><circle cx="19.500" cy="12.500" r="6.200" fill="#fff"/>';
export function sticks(H) {
  let on = false; try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}
  const pad = edge => { const e = document.createElement('div'), k = document.createElement('div'); e.style.cssText = `position:fixed;left:0;top:0;z-index:4;width:${R * 2}px;height:${R * 2}px;margin:-${R}px 0 0 -${R}px;box-sizing:border-box;border-radius:50%;border:2px solid ${edge};background:rgba(0,0,0,.12);pointer-events:none;display:none`; k.style.cssText = `position:absolute;left:${R - KNOB / 2 - 2}px;top:${R - KNOB / 2 - 2}px;width:${KNOB}px;height:${KNOB}px;border-radius:50%;background:rgba(255,255,255,.55)`; e.append(k); document.body.append(e); return { e, k, on: false }; };
  const P = { L: pad('rgba(255,255,255,.45)'), R: pad('rgba(255,255,255,.45)') };
  const draw = () => { for (const n of ['L', 'R']) { const t = H.I[n], p = P[n], show = on && !!t && t.id !== null; if (show !== p.on) { p.on = show; p.e.style.display = show ? 'block' : 'none'; } if (show) { p.e.style.transform = `translate(${t.ox}px,${t.oy}px)`; p.k.style.transform = `translate(${t.x * R}px,${t.y * R}px)`; } } };
  const b = glass({ size: 42, icon: 'sticks', label: 'sticks' }); Object.assign(b.el.style, { left: 'calc(env(safe-area-inset-left) + 60px)', top: 'calc(env(safe-area-inset-top) + 6px)' }); b.el.id = 'sticks'; b.on(on);
  b.el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; b.on(on); b.pop(); draw(); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (x) {} });
  const step = H.step; H.step = function (...a) { const r = step.apply(this, a); draw(); return r; };
  return { get on() { return on; } };
}
