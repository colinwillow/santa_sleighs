/* FILTER (perf LOOK > FILTER: OFF / CRT / PIXEL): the switches + settings for the filter pass in look.js (fltPass). OFF is the default and costs nothing
   (no target, no pass). CRT: CRT STRENGTH, SCANLINE SIZE (CSS px, whole device px), CURVE, GHOST. PIXEL: PIXEL SIZE, PALETTE (+ DITHER), OUTLINES, STABLE.
   Saved as santa.flt* ; live. */
KL.flt = (() => { const g = (k, d) => { try { const v = localStorage.getItem('santa.flt' + k); return v == null ? d : v; } catch (e) { return d; } };
  return { mode: g('', 'OFF'), crtK: +g('k', .5), scan: +g('scan', 3), curve: g('curve', '1') === '1', curveA: (() => { const v = g('curvea', null); return v == null ? (g('curve', '1') === '1' ? 1 : 0) : Math.min(1, Math.max(0, +v || 0)); })(), ghost: g('ghost', '0') === '1',
    px: +g('px', 3), tBands: +g('tbands', 3), tOut: g('tout', '1') === '1', tW: +g('tw', 1), tRim: g('trim', '1') === '1', blend: +g('blend', 1), ovMenus: g('menus', '1') === '1', ovLoader: g('loader', '1') === '1', ovHud: g('hud', '0') === '1', ovl: false, pal: +g('pal', 0), dith: g('dith', '1') === '1', outl: g('outl', '0') === '1', stable: g('stable', '1') === '1', focus: 8, off: null }; })();
if (!['OFF', 'CRT', 'PIXEL', 'TOON', 'TOON+CRT'].includes(KL.flt.mode)) KL.flt.mode = 'OFF';
function vflRow(label, opts, get, set, key, show, hint) { const b = document.createElement('button'), F = KL.flt;
  const l = () => { b.textContent = label + ': ' + opts.find(o => o[0] === get())?.[1] + (hint || ''); if (show) b.style.display = show() ? '' : 'none'; }; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const i = opts.findIndex(o => o[0] === get()), v = opts[(i + 1) % opts.length][0]; set(v);
    try { localStorage.setItem('santa.flt' + key, typeof v === 'boolean' ? (v ? '1' : '0') : String(v)); } catch (er) {} for (const f of VFL.rows) f(); });
  VFL.rows.push(l); perfRow('LOOK', b); }
const VFL = { rows: [] };
setTimeout(() => { if (typeof perfRow !== 'function') return; const F = KL.flt, crt = () => F.mode === 'CRT' || F.mode === 'TOON+CRT', pix = () => F.mode === 'PIXEL', toon = () => F.mode === 'TOON' || F.mode === 'TOON+CRT', OO = [[false, 'OFF'], [true, 'ON']];
  vflRow('FILTER', [['OFF', 'OFF'], ['CRT', 'CRT (retro TV)'], ['PIXEL', 'PIXEL (pixel art)'], ['TOON', 'TOON (cel + ink)'], ['TOON+CRT', 'TOON + CRT (cel + ink on a retro TV)']], () => F.mode, v => F.mode = v, '', null, '  [tap: OFF / CRT / PIXEL / TOON / TOON+CRT]');   /* the hint: the panel search matches row text, and TOON's own rows only show once FILTER is TOON */
  vflRow('CRT STRENGTH', [[.3, 'LOW'], [.5, 'MED'], [.8, 'HIGH']], () => F.crtK, v => F.crtK = v, 'k', crt);
  vflRow('SCANLINE SIZE', [[2, 'FINE (2 px)'], [3, 'MED (3 px)'], [4, 'BIG (4 px)']], () => F.scan, v => F.scan = v, 'scan', crt);
  vflRow('CRT CURVE AMOUNT (lens bend)', [[0, 'OFF'], [.25, '25 %'], [.5, '50 %'], [.75, '75 %'], [1, '100 %']], () => F.curveA, v => { F.curveA = v; F.curve = v > 0; try { localStorage.setItem('santa.fltcurve', v > 0 ? '1' : '0'); } catch (e) {} }, 'curvea', crt);   /* (his, on 2210) the bend has its own amount, independent of FILTER BLEND; CURVE = amount > 0 */
  vflRow('GHOST', OO, () => F.ghost, v => F.ghost = v, 'ghost', crt);
  vflRow('PIXEL SIZE', [[2, '2'], [3, '3'], [4, '4'], [6, '6'], [8, '8']], () => F.px, v => F.px = v, 'px', pix);
  vflRow('PALETTE', [[0, 'OFF'], [64, '64 colours'], [32, '32 colours'], [16, '16 colours']], () => F.pal, v => F.pal = v, 'pal', pix);
  vflRow('DITHER', OO, () => F.dith, v => F.dith = v, 'dith', () => pix() && F.pal > 0);
  vflRow('OUTLINES', OO, () => F.outl, v => F.outl = v, 'outl', pix);
  vflRow('STABLE (snap grid)', OO, () => F.stable, v => F.stable = v, 'stable', pix);
  vflRow('TOON BANDS', [[2, '2'], [3, '3'], [4, '4']], () => F.tBands, v => F.tBands = v, 'tbands', toon);
  vflRow('TOON OUTLINE', OO, () => F.tOut, v => F.tOut = v, 'tout', toon);
  vflRow('OUTLINE WIDTH', [[1, '1 px'], [2, '2 px']], () => F.tW, v => F.tW = v, 'tw', () => toon() && F.tOut);
  vflRow('TOON RIM', OO, () => F.tRim, v => F.tRim = v, 'trim', toon);
  vflRow('FILTER BLEND', [[0, '0 %'], [.25, '25 %'], [.5, '50 %'], [.75, '75 %'], [1, '100 %']], () => F.blend, v => F.blend = v, 'blend', () => F.mode !== 'OFF');
  vflRow('FILTER MENUS (title / select)', OO, () => F.ovMenus, v => F.ovMenus = v, 'menus', crt);
  vflRow('FILTER LOADER', OO, () => F.ovLoader, v => F.ovLoader = v, 'loader', crt);
  vflRow('FILTER HUD (faint)', OO, () => F.ovHud, v => F.ovHud = v, 'hud', crt); }, 0);
/* STABLE's grid is sized at her distance from the camera (half-metre steps, so a dolly does not make the grid breathe) */
/* TOON's light: the shared material uniforms (look.js kPatch) -- the N.L bands of every direct light go HARD (TOON BANDS, edge .02); emissive is
   added outside that term, so neon still glows; the output-luminance bands (uLkBandK .85, TOON BANDS + 1, hard edge) step the ambient / self-light too -- most of her light -- a lit neon stays bright, its soft falloff steps; the rim (uLkRimK) on for TOON RIM -- it lives in the SOFT LOOK block (uLkLook, off in the main look), so TOON turns that block on with its shade recolour (uLkTintK) at 0: rim + the shader bevel only.
   Uniform values only: no material recompiles, so switching is instant. Leaving TOON puts back the values it found. */
const VFLT = { sv: null };
function vflToon() { const on = KL.flt.mode === 'TOON' || KL.flt.mode === 'TOON+CRT';
  if (on && !VFLT.sv) VFLT.sv = { b: LSU.uLsBand.value, n: LSU.uLsBandN.value, e: LSU.uLsBandE.value, bk: LOOKU.uLkBandK.value, rk: LOOKU.uLkRimK.value, rp: LOOKU.uLkRimP.value, lk: LOOKU.uLkLook.value, tk: LOOKU.uLkTintK.value, nb: LOOKU.uLkBands.value, ed: LOOKU.uLkEdge.value, lo: LOOKU.uLkBandLo.value };
  if (on) { const F = KL.flt, v = VFLT.sv, b = Math.min(1, Math.max(0, F.blend != null ? F.blend : 1)), L = (a, t) => a + (t - a) * b;   /* FILTER BLEND: each toon value eased from the look's own by b */
    LSU.uLsBand.value = L(v.b, 1); LSU.uLsBandN.value = b > 0 ? F.tBands : v.n; LSU.uLsBandE.value = L(v.e, .02); LOOKU.uLkBandK.value = L(v.bk, .85); LOOKU.uLkBands.value = b >= .5 ? F.tBands + 1 : v.nb; LOOKU.uLkEdge.value = L(v.ed, .04);
    LOOKU.uLkBandLo.value = L(v.lo, .55); LOOKU.uLkRimK.value = L(v.rk, F.tRim ? .42 : 0); LOOKU.uLkRimP.value = L(v.rp, 3.2); LOOKU.uLkLook.value = L(v.lk, 1); LOOKU.uLkTintK.value = L(v.tk, 0); }
  else if (VFLT.sv) { const v = VFLT.sv; VFLT.sv = null; LSU.uLsBand.value = v.b; LSU.uLsBandN.value = v.n; LSU.uLsBandE.value = v.e; LOOKU.uLkBandK.value = v.bk; LOOKU.uLkRimK.value = v.rk; LOOKU.uLkRimP.value = v.rp; LOOKU.uLkLook.value = v.lk; LOOKU.uLkTintK.value = v.tk; LOOKU.uLkBands.value = v.nb; LOOKU.uLkEdge.value = v.ed; LOOKU.uLkBandLo.value = v.lo; } }
/* the CRT OVERLAY over the DOM (index.html CRTOV): with a CRT filter on (CRT / TOON+CRT), on the LOADER (FILTER LOADER), the title / select (FILTER MENUS)
   and in play (FILTER HUD, OFF by default, fainter); while it shows, the 3-D pass skips its own scanlines / mask / vignette (KL.flt.ovl) so the 3-D and
   the cards / buttons carry the SAME lines. Only touched when the state changes. */
function vflOverlay() { const O = window.CRTOV, F = KL.flt; if (!O) return; O.want = true; let sel = false; try { sel = !!selecting; } catch (e) {}
  const ld = !!document.getElementById('load'), crt = F.mode === 'CRT' || F.mode === 'TOON+CRT', where = ld ? 'L' : sel ? 'M' : 'H';
  const on = crt && (where === 'L' ? F.ovLoader : where === 'M' ? F.ovMenus : F.ovHud), k = (where === 'H' ? F.crtK * .6 : F.crtK) * (F.blend != null ? F.blend : 1), key = on + where + k + F.scan + F.curveA; O.curve = F.curveA;
  F.ovl = on; if (key !== VFLT.ok) { VFLT.ok = key; O.set(on, k, F.scan, on && where !== 'H'); } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (KL.flt.mode === 'PIXEL') KL.flt.focus = camera.position.distanceTo(player.pos); vflToon(); vflOverlay(); } catch (e) {} return r; })(update);
