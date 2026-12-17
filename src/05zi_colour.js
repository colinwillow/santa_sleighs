/* COLOUR (Colin, Dec 16, on desktop: a colour / compositing tab): perf COLOUR -- EXPOSURE (stops), CONTRAST, SATURATION, TEMPERATURE, TINT, LIFT, GAMMA, GAIN,
   VIGNETTE + RESET. KL.cg is read by look.js postDraw: exposure scales the composite's pre-tone-map exposure; the rest is cGrade() at the end of that SAME
   composite pass, in display space (after ACES + sRGB). All neutral = uCG 0 = skipped: nothing changes until a value moves. Saved as santa.cg (JSON). */
const CGDEF = { exp: 0, con: 1, sat: 1, temp: 0, tint: 0, lift: 0, gamma: 1, gain: 1, vig: 0 };
KL.cg = (() => { const o = { ...CGDEF }; try { const s = JSON.parse(localStorage.getItem('santa.cg') || 'null'); if (s) for (const k in CGDEF) if (typeof s[k] === 'number' && isFinite(s[k])) o[k] = s[k]; } catch (e) {} return o; })();
function cgSave() { try { localStorage.setItem('santa.cg', JSON.stringify(KL.cg)); } catch (e) {} }
const CGUI = { show: [] };
setTimeout(() => { if (typeof perfStep !== 'function' || typeof perfRow !== 'function') return; const G = KL.cg, f2 = v => v.toFixed(2), sg = v => (v > 0 ? '+' : '') + v.toFixed(2);
  const row = (label, k, step, lo, hi, fmt) => (CGUI.show.push([label, k, fmt]), perfStep(label, () => G[k], v => { G[k] = v; cgSave(); }, step, lo, hi, fmt, 'COLOUR'));
  row('EXPOSURE (stops)', 'exp', .1, -2, 2, sg); row('CONTRAST', 'con', .05, .5, 1.8, f2); row('SATURATION', 'sat', .05, 0, 2, f2);
  row('TEMPERATURE (cool - / warm +)', 'temp', .1, -1, 1, sg); row('TINT (green - / magenta +)', 'tint', .1, -1, 1, sg);
  row('LIFT (shadows)', 'lift', .01, -.2, .3, sg); row('GAMMA (mids)', 'gamma', .05, .5, 2, f2); row('GAIN (highlights)', 'gain', .05, .5, 1.6, f2); row('VIGNETTE (extra)', 'vig', .05, 0, 1, f2);
  const b = document.createElement('button'); b.textContent = 'COLOUR: RESET (all neutral)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Object.assign(G, CGDEF); cgSave();
    try { for (const r of PSEC.el.COLOUR.children) { const sp = r.querySelector && r.querySelector('span'), v = r.querySelector && r.querySelector('b'); const m = sp && v && CGUI.show.find(x => x[0] === sp.textContent); if (m) v.textContent = m[2](G[m[1]]); } } catch (er) {} });   /* the rows' numbers back to neutral */
  perfRow('COLOUR', b); }, 0);
