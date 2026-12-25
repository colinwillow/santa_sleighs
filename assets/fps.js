// Pictures per second, small, in glass, beside the two buttons top left, always there (Colin, Dec 25: discreet, low profile). It takes no touch. Twice a second a new number: the mean of that half second.
// White from 50 on, amber below, red under 30. ?fps=0 hides it, ?fps=1 also opens the big panel (sharp.js).
export function counter(hidden = () => false) {
  const e = document.createElement('div'); e.id = 'fps'; e.setAttribute('aria-hidden', 'true');
  e.style.cssText = 'position:fixed;z-index:5;left:calc(env(safe-area-inset-left) + 118px);top:calc(env(safe-area-inset-top) + 24px);min-width:20px;height:20px;padding:0 7px;box-sizing:content-box;border-radius:11px;border:1px solid rgba(255,255,255,.28);background:rgba(10,22,19,.22);color:#fff;font:600 11px/20px -apple-system,system-ui,sans-serif;font-variant-numeric:tabular-nums;text-align:center;opacity:.72;pointer-events:none;visibility:hidden';
  document.body.append(e); let n = 0, t0 = 0, was = '';
  const put = (k, v) => { if (e.style[k] !== v) e.style[k] = v; };
  const tick = t => { requestAnimationFrame(tick); if (!t0 || document.hidden || t - t0 > 3000) { t0 = t; n = 0; return; } n++; if (t - t0 < 500) return; const f = Math.round(n * 1000 / (t - t0)); n = 0; t0 = t; put('visibility', hidden() ? 'hidden' : 'visible'); if (was !== (was = String(f))) e.textContent = was; put('color', f < 30 ? '#ff8a78' : f < 50 ? '#ffd27a' : '#fff'); };
  requestAnimationFrame(tick); return e;
}
