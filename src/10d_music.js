// ---------------------------------------------------------------- THE MUSIC STATION (slice 1 of docs/MUSIC_STATION.md; his: "a whole section dedicated
// to MUSIC: you change the music from the START SCREEN, a cyberpunk retro BOOMBOX STATION, a cool scene")
// A MUSIC block on the title ring (its plate: images/ui/menu/plates/music.webp; until he makes one the block shows its text) opens the STATION: a neon
// retro boombox drawn live on a canvas (speaker cones that pump with the song's bass, cassette reels that turn while it plays, an LCD with the track name
// scrolling and the time, a 10-band EQ off an AnalyserNode on the music bus), the TRACK SHELF (one card per song: generated cover art + name; tap = play
// it), PREV / PLAY-PAUSE / NEXT, a POWER switch (= perf AUDIO > MUSIC ON / OFF) and a volume slider (= MUSIC VOLUME). The hero stays on her pedestal
// above it, the ring hides while the station is open. BACK / Esc closes it.
// THE PICK PERSISTS: the chosen track is saved (santa.musict, by file) and the music starts on it next time, in game too; the playlist carries on in order
// after it. New songs: add { f, t } to MUSN (and the file to audio/music/); MUSIC.list is built from it.
// Debug: JAX.music = { open, close, MUSN }.
const MUSN = [{ f: 'audio/music/chopped_classical_funk.mp3', t: 'CHOPPED CLASSICAL FUNK', by: 'COLIN', c: ['#19f2ff', '#ff2bd6'] }];
const MUSS = { el: null, cv: null, g: null, an: null, fd: null, raf: 0, t: 0, reel: 0, bass: 0, scroll: 0, ringVis: true };
{ MUSIC.list = MUSN.map(T => T.f); /* the playlist = the station's shelf */
  try { const s = localStorage.getItem('santa.musict'), i = MUSN.findIndex(T => T.f === s); if (i >= 0) MUSIC.i = i; } catch (e) {} }
function musPick(i, play = true) { const m = MUSIC; i = (i + MUSN.length) % MUSN.length; try { localStorage.setItem('santa.musict', MUSN[i].f); } catch (e) {}
  if (!m.el) { m.i = i; if (play) { m.on = true; try { localStorage.setItem('santa.music', '1'); } catch (e) {} musicStart(); } musDraw(); return; }
  if (i !== m.i || !play) musicLoad(i); if (play) { if (!m.on) { m.on = true; try { localStorage.setItem('santa.music', '1'); } catch (e) {} } m.el.play().then(() => { m.started = true; }).catch(() => {}); } musDraw(); }
function musPlaying() { return !!(MUSIC.el && !MUSIC.el.paused && MUSIC.on); }
function musToggle() { const m = MUSIC; if (musPlaying()) { m.el.pause(); } else musPick(m.i, true); musDraw(); }
function musPower() { const m = MUSIC; m.on = !m.on; try { localStorage.setItem('santa.music', m.on ? '1' : '0'); } catch (e) {} if (m.on) musicStart(); else musicStop(); musDraw(); }
/* an analyser on the music bus (MUSIC.g), pulled through a silent gain so it always processes; null when the bus fell back to <audio>.volume */
function musAn() { if (MUSS.an) return MUSS.an; const ac = typeof AC !== 'undefined' ? AC : null; if (!ac || !MUSIC.g) return null;
  try { const an = ac.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .72; const z = ac.createGain(); z.gain.value = 0; MUSIC.g.connect(an); an.connect(z); z.connect(ac.destination);
    MUSS.an = an; MUSS.fd = new Uint8Array(an.frequencyBinCount); } catch (e) { return null; } return MUSS.an; }
function musCover(T, s = 96) { const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), [a, b] = T.c || ['#19f2ff', '#ff2bd6'];
  const gr = g.createLinearGradient(0, 0, s, s); gr.addColorStop(0, '#0a0a1c'); gr.addColorStop(1, '#1d0b2e'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
  g.strokeStyle = a; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.globalAlpha = .18 + k * .1; g.beginPath(); g.moveTo(0, s * (.55 + k * .08)); g.lineTo(s, s * (.55 + k * .08)); g.stroke(); }
  g.globalAlpha = 1; const sun = g.createLinearGradient(0, s * .15, 0, s * .55); sun.addColorStop(0, b); sun.addColorStop(1, a); g.fillStyle = sun; g.beginPath(); g.arc(s / 2, s * .55, s * .3, Math.PI, 0); g.fill();
  g.fillStyle = '#0a0a1c'; for (let k = 0; k < 4; k++) g.fillRect(s * .18, s * (.4 + k * .045), s * .64, s * .012 + k * .5);
  g.fillStyle = '#fff'; g.font = '700 ' + Math.round(s * .16) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(T.t.split(' ').map(w => w[0]).join('').slice(0, 3), s / 2, s * .92); return c; }
function musBuild() { if (MUSS.el) return MUSS.el;
  const st = document.createElement('style'); st.textContent = `
#mus{position:fixed;inset:0;z-index:60;display:none;flex-direction:column;justify-content:flex-end;align-items:center;pointer-events:auto;
  background:linear-gradient(to bottom,rgba(4,4,14,0) 0%,rgba(4,4,14,.35) 30%,rgba(6,4,18,.92) 58%,#05040f 100%);font-family:system-ui,sans-serif;color:#dff;user-select:none;-webkit-user-select:none}
#mus.on{display:flex}
#mus .mhead{position:absolute;top:max(14px,env(safe-area-inset-top));left:16px;right:16px;height:44px;display:flex;justify-content:flex-end;align-items:center}
#mus .mtitle{position:absolute;left:50%;transform:translateX(-50%);text-align:center;white-space:nowrap;font:800 16px system-ui,sans-serif;letter-spacing:.18em;color:#19f2ff;text-shadow:0 0 10px rgba(25,242,255,.7)}
#mus .mtitle i{display:block;font:600 10px system-ui,sans-serif;letter-spacing:.18em;color:#ff2bd6;font-style:normal;margin-top:2px}
#mus button{font:800 13px system-ui,sans-serif;letter-spacing:.12em;color:#dff;background:rgba(10,14,32,.85);border:1.5px solid #19f2ff;border-radius:10px;padding:10px 14px;cursor:pointer;touch-action:manipulation}
#mus button.hot{border-color:#ff2bd6;color:#fff;box-shadow:0 0 12px rgba(255,43,214,.45)}
#mus button.off{opacity:.55}
#mus .mbox{width:min(560px,94vw,calc((100vh - 250px) * 2.05));aspect-ratio:2.05;display:block}
#mus .mctl{display:flex;gap:10px;margin:10px 0 4px;align-items:center;flex-wrap:wrap;justify-content:center}
#mus .mvol{display:flex;align-items:center;gap:8px;font:700 11px system-ui,sans-serif;letter-spacing:.14em;color:#9cf}
#mus .mvol input{width:110px;accent-color:#19f2ff}
#mus .mshelf{display:flex;gap:10px;overflow-x:auto;max-width:94vw;padding:8px 4px max(14px,env(safe-area-inset-bottom));scrollbar-width:none}
#mus .mcard{flex:0 0 auto;width:118px;background:rgba(10,12,30,.9);border:1.5px solid rgba(25,242,255,.35);border-radius:12px;padding:8px;text-align:left;cursor:pointer}
#mus .mcard.sel{border-color:#ff2bd6;box-shadow:0 0 14px rgba(255,43,214,.5)}
#mus .mcard canvas{width:100%;border-radius:8px;display:block}
#mus .mcard b{display:block;font:800 10px system-ui,sans-serif;letter-spacing:.08em;margin-top:6px;color:#fff;line-height:1.25}
#mus .mcard i{display:block;font:600 9px system-ui,sans-serif;letter-spacing:.12em;color:#9cf;font-style:normal;margin-top:2px}
@media (max-height:520px){#mus .mbox{width:min(460px,70vw,calc((100vh - 170px) * 2.05))}#mus .mctl{margin:6px 0 2px}#mus button{padding:7px 12px}
  #mus .mshelf{padding:4px 4px max(8px,env(safe-area-inset-bottom))}#mus .mcard{width:auto;display:flex;align-items:center;gap:8px;padding:5px 10px 5px 5px}#mus .mcard canvas{width:34px}#mus .mcard b{margin:0}#mus .mcard i{display:none}}`;
  document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'mus'; MUSS.el = el;
  el.innerHTML = '<div class="mhead"><div class="mtitle">MUSIC STATION<i>PICK THE SOUNDTRACK</i></div><button class="mback">BACK</button></div>'
    + '<canvas class="mbox" width="1120" height="546"></canvas>'
    + '<div class="mctl"><button class="mprev">&#9664;&#9664;</button><button class="mplay hot">PLAY</button><button class="mnext">&#9654;&#9654;</button><button class="mpow">POWER</button>'
    + '<label class="mvol">VOL <input type="range" min="0" max="1" step="0.05"></label></div><div class="mshelf"></div>';
  document.body.appendChild(el); MUSS.cv = el.querySelector('.mbox'); MUSS.g = MUSS.cv.getContext('2d');
  const on = (sel, f) => el.querySelector(sel).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { audio(); } catch (er) {} try { sfxSet('ui', .45, 1.05, 1.15); } catch (er) {} f(); });
  on('.mback', musClose); on('.mprev', () => musPick(MUSIC.i - 1)); on('.mnext', () => musPick(MUSIC.i + 1)); on('.mplay', musToggle); on('.mpow', musPower);
  const vi = el.querySelector('.mvol input'); vi.value = MUSIC.vol; vi.addEventListener('input', () => { MUSIC.vol = +vi.value; musicVol(); try { localStorage.setItem('santa.musicv', String(MUSIC.vol)); } catch (er) {} });
  for (const k of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'touchstart']) el.addEventListener(k, e => e.stopPropagation()); /* the title under it never sees the station's touches */
  const sh = el.querySelector('.mshelf'); MUSN.forEach((T, i) => { const b = document.createElement('div'); b.className = 'mcard'; b.dataset.i = i; b.appendChild(musCover(T));
    b.insertAdjacentHTML('beforeend', '<b>' + T.t + '</b><i>' + (T.by || '') + '</i>'); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { audio(); } catch (er) {} try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} musPick(i); }); sh.appendChild(b); });
  addEventListener('keydown', e => { if (!el.classList.contains('on')) return; const k = e.key;
    if (k === 'Escape' || k === 'Backspace') musClose(); else if (k === 'ArrowLeft') musPick(MUSIC.i - 1); else if (k === 'ArrowRight') musPick(MUSIC.i + 1); else if (k === ' ' || k === 'Enter') musToggle(); else return;
    e.preventDefault(); e.stopPropagation(); }, true);
  return el; }
function musDraw() { const el = MUSS.el; if (!el) return; const p = musPlaying();
  el.querySelector('.mplay').textContent = p ? 'PAUSE' : 'PLAY'; el.querySelector('.mpow').textContent = 'POWER ' + (MUSIC.on ? 'ON' : 'OFF'); el.querySelector('.mpow').classList.toggle('off', !MUSIC.on);
  for (const c of el.querySelectorAll('.mcard')) c.classList.toggle('sel', +c.dataset.i === MUSIC.i); }
function musOpen() { const el = musBuild(); el.classList.add('on'); el.querySelector('.mvol input').value = MUSIC.vol;
  try { if (typeof RING !== 'undefined' && RING.root) { MUSS.ringVis = RING.root.visible; RING.root.visible = false; } } catch (e) {}
  if (MUSIC.on && !musPlaying()) musPick(MUSIC.i, true); musDraw(); MUSS.t = performance.now(); cancelAnimationFrame(MUSS.raf); MUSS.raf = requestAnimationFrame(musFrame); }
function musClose() { const el = MUSS.el; if (!el) return; el.classList.remove('on'); cancelAnimationFrame(MUSS.raf);
  try { if (typeof RING !== 'undefined' && RING.root) RING.root.visible = true; } catch (e) {} }
/* THE BOOMBOX: drawn each frame in a 1120 x 546 canvas space */
function musRR(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function musFrame(now) { const g = MUSS.g, el = MUSS.el; if (!el || !el.classList.contains('on')) return; MUSS.raf = requestAnimationFrame(musFrame);
  try { if (RING.root && RING.root.visible) RING.root.visible = false; } catch (e) {} /* the ring's own shot / unfold animation shows it again: kept hidden while the station is open */
  const dt = Math.min(.05, (now - MUSS.t) / 1000); MUSS.t = now; const play = musPlaying(), an = play ? musAn() : null, T = MUSN[MUSIC.i] || MUSN[0];
  let bands = new Array(10).fill(0), bass = 0;
  if (an) { an.getByteFrequencyData(MUSS.fd); const d = MUSS.fd, n = d.length; for (let b = 0; b < 10; b++) { const a = Math.floor(Math.pow(b / 10, 1.8) * n), z = Math.max(a + 1, Math.floor(Math.pow((b + 1) / 10, 1.8) * n)); let s = 0; for (let k = a; k < z; k++) s += d[k]; bands[b] = s / (z - a) / 255; }
    bass = (bands[0] + bands[1]) / 2; }
  else if (play) { const t = now / 1000; bass = .5 + .5 * Math.max(0, Math.sin(t * 2 * Math.PI * 1.75)) ** 6; bands = bands.map((v, b) => .25 + .35 * Math.abs(Math.sin(t * (2 + b * .7) + b))); }
  MUSS.bass += (bass - MUSS.bass) * (1 - Math.exp(-dt * 18)); if (play) MUSS.reel += dt * 2.6; MUSS.scroll += dt * (play ? 60 : 18);
  const W = 1120, H = 546; g.clearRect(0, 0, W, H);
  /* handle + antenna */
  g.lineWidth = 14; g.strokeStyle = '#1a1d33'; g.beginPath(); g.moveTo(300, 110); g.lineTo(330, 30); g.lineTo(790, 30); g.lineTo(820, 110); g.stroke();
  g.lineWidth = 3; g.strokeStyle = '#19f2ff'; g.globalAlpha = .7; g.beginPath(); g.moveTo(300, 110); g.lineTo(330, 30); g.lineTo(790, 30); g.lineTo(820, 110); g.stroke(); g.globalAlpha = 1;
  g.lineWidth = 5; g.strokeStyle = '#5a6080'; g.beginPath(); g.moveTo(960, 100); g.lineTo(1060, 6); g.stroke(); g.fillStyle = '#ff2bd6'; g.beginPath(); g.arc(1060, 6, 6, 0, 7); g.fill();
  /* body */
  const bg = g.createLinearGradient(0, 100, 0, H); bg.addColorStop(0, '#20233d'); bg.addColorStop(1, '#0b0c1a'); g.fillStyle = bg; musRR(g, 20, 100, W - 40, H - 112, 34); g.fill();
  g.lineWidth = 4; g.strokeStyle = '#19f2ff'; g.shadowColor = '#19f2ff'; g.shadowBlur = 18; musRR(g, 20, 100, W - 40, H - 112, 34); g.stroke(); g.shadowBlur = 0;
  g.strokeStyle = 'rgba(255,43,214,.55)'; g.lineWidth = 2; musRR(g, 34, 114, W - 68, H - 140, 26); g.stroke();
  /* the speakers */
  for (const cx of [190, W - 190]) { const cy = 345, R = 140, pump = 1 + MUSS.bass * .09;
    g.fillStyle = '#0a0b16'; g.beginPath(); g.arc(cx, cy, R + 10, 0, 7); g.fill(); g.strokeStyle = '#3a3f62'; g.lineWidth = 4; g.stroke();
    g.fillStyle = 'rgba(25,242,255,.08)'; for (let a = 0; a < 18; a++) for (let r = 30; r < R; r += 22) { const q = a / 18 * Math.PI * 2 + r * .01; g.fillRect(cx + Math.cos(q) * r - 2, cy + Math.sin(q) * r - 2, 4, 4); }
    const cg = g.createRadialGradient(cx, cy, 6, cx, cy, R * .72 * pump); cg.addColorStop(0, '#3b3f60'); cg.addColorStop(.55, '#151729'); cg.addColorStop(1, '#090a14'); g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, R * .72 * pump, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,43,214,' + (.35 + MUSS.bass * .6).toFixed(2) + ')'; g.lineWidth = 3 + MUSS.bass * 5; g.shadowColor = '#ff2bd6'; g.shadowBlur = 10 + MUSS.bass * 30; g.beginPath(); g.arc(cx, cy, R * .74 * pump, 0, 7); g.stroke(); g.shadowBlur = 0;
    g.fillStyle = '#1e2140'; g.beginPath(); g.arc(cx, cy, 26 * pump, 0, 7); g.fill(); g.fillStyle = '#19f2ff'; g.globalAlpha = .35 + MUSS.bass * .5; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.fill(); g.globalAlpha = 1; }
  /* the LCD: the track name scrolling + time */
  const lx = 372, ly = 136, lw = 376, lh = 70; g.fillStyle = '#04160f'; musRR(g, lx, ly, lw, lh, 10); g.fill(); g.strokeStyle = '#19f2ff'; g.lineWidth = 2; g.stroke();
  g.save(); musRR(g, lx + 4, ly + 4, lw - 8, lh - 8, 8); g.clip(); g.fillStyle = '#5dffb6'; g.shadowColor = '#5dffb6'; g.shadowBlur = 8; g.font = '700 30px ui-monospace, Menlo, monospace';
  const txt = (MUSIC.on ? (play ? '▶ ' : '❙❙ ') : 'OFF  ') + T.t + '    ', tw = g.measureText(txt).width, ox = -(MUSS.scroll % tw);
  for (let x = ox; x < lw; x += tw) g.fillText(txt, lx + 12 + x, ly + 44); g.restore();
  { const el2 = MUSIC.el, ct = el2 && isFinite(el2.currentTime) ? el2.currentTime : 0, du = el2 && isFinite(el2.duration) ? el2.duration : 0, f = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    g.fillStyle = '#9cf'; g.font = '600 18px ui-monospace, Menlo, monospace'; g.textAlign = 'right'; g.fillText(f(ct) + (du ? ' / ' + f(du) : ''), lx + lw - 8, ly + lh + 24); g.textAlign = 'left';
    g.fillStyle = '#ff2bd6'; g.fillText('TRACK ' + (MUSIC.i + 1) + '/' + MUSN.length, lx + 6, ly + lh + 24);
    if (du) { g.fillStyle = 'rgba(25,242,255,.25)'; g.fillRect(lx, ly + lh + 32, lw, 4); g.fillStyle = '#19f2ff'; g.fillRect(lx, ly + lh + 32, lw * ct / du, 4); } }
  /* the cassette window: two reels turning while it plays */
  const kx = 392, ky = 254, kw = 336, kh = 150; g.fillStyle = '#0d0f22'; musRR(g, kx, ky, kw, kh, 14); g.fill(); g.strokeStyle = '#3a3f62'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#1b1530'; musRR(g, kx + 16, ky + 14, kw - 32, kh - 28, 10); g.fill();
  const cg2 = g.createLinearGradient(kx, 0, kx + kw, 0); cg2.addColorStop(0, T.c ? T.c[0] : '#19f2ff'); cg2.addColorStop(1, T.c ? T.c[1] : '#ff2bd6'); g.fillStyle = cg2; g.globalAlpha = .85; g.fillRect(kx + 30, ky + 24, kw - 60, 22); g.globalAlpha = 1;
  g.fillStyle = '#0d0f22'; g.font = '800 14px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(T.t, kx + kw / 2, ky + 40); g.textAlign = 'left';
  for (const [rx, sp] of [[kx + 98, 1], [kx + kw - 98, 1.25]]) { const ry = ky + 96; g.fillStyle = '#2a2340'; g.beginPath(); g.arc(rx, ry, 34, 0, 7); g.fill(); g.strokeStyle = '#ff2bd6'; g.lineWidth = 2; g.stroke();
    g.save(); g.translate(rx, ry); g.rotate(MUSS.reel * sp); g.fillStyle = '#e8f'; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.fillRect(-3, 8, 6, 16); } g.restore();
    g.fillStyle = '#0d0f22'; g.beginPath(); g.arc(rx, ry, 8, 0, 7); g.fill(); }
  g.strokeStyle = '#5a4a70'; g.lineWidth = 2; g.beginPath(); g.moveTo(kx + 98, ky + 130); g.lineTo(kx + kw - 98, ky + 130); g.stroke();
  /* the EQ */
  const ex = 392, ey = 418, ew = 336, eh = 86, bw = ew / 10;
  for (let b = 0; b < 10; b++) { const v = Math.min(1, bands[b] * (MUSIC.on ? 1 : 0)), segs = 8; for (let s = 0; s < segs; s++) { const lit = s / segs < v;
      g.fillStyle = lit ? (s > 5 ? '#ff2bd6' : s > 3 ? '#b07cff' : '#19f2ff') : 'rgba(80,90,140,.18)'; g.fillRect(ex + b * bw + 4, ey + eh - (s + 1) * (eh / segs) + 2, bw - 8, eh / segs - 4); } }
  /* the brand plate */
  g.fillStyle = '#ff2bd6'; g.font = '900 20px system-ui, sans-serif'; g.textAlign = 'center'; g.shadowColor = '#ff2bd6'; g.shadowBlur = 10; g.fillText('CYANIDE  ·  BOOM-01', W / 2, 128 - 4 + 0); g.shadowBlur = 0; g.textAlign = 'left'; }
/* the title ring's MUSIC block (MMS.main: the ring + the old tile menu both read it), before OPTIONS */
{ const tiles = MMS.main.tiles, at = tiles.findIndex(T => T.l === 'OPTIONS');
  tiles.splice(at < 0 ? tiles.length : at, 0, { l: 'TUNES', s: 'the boombox station', path: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zm12-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3z', f: () => musOpen() }); }
setTimeout(() => { if (window.JAX) window.JAX.music = { open: musOpen, close: musClose, MUSN, st: () => ({ on: MUSIC.on, i: MUSIC.i, src: MUSIC.el && MUSIC.el.src, paused: MUSIC.el ? MUSIC.el.paused : null, ring: RING.root ? RING.root.visible : null, items: (RING.items || []).map(T => T.l).join(','), saved: localStorage.getItem('santa.musict') }) }; }, 0);
