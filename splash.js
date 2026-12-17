// ================================================================ STUDIO MAJIA -- the boot sting (Colin's studio intro). (2029: a VIDEO now. The 2028 2-D canvas
// one was "absolutely horrendous ... why is it so 2-D?") The clip is the game's own 3-D scene (src/08i_splash3.js, live at index.html?splashscene=1): the
// title chamber's real robot arms laser-drawing the MAJIA mark as a hologram in a hazy, spot-lit set, rendered out by tools/splash_render.mjs to
// images/splash/majia_p.mp4 (portrait 1080x1920) / majia_l.mp4 (landscape 1920x1080) + posters. Played here muted + inline over black; the SOUND is our own
// WebAudio graph keyed to video.currentTime (silent where the browser won't start audio before a tap). A tap skips; once per launch (sessionStorage);
// localStorage santa.splash = OFF skips it; a clip that isn't playing within 1.5 s (or errors) goes straight to the loader -- it never holds the boot.
// The game loads underneath the whole time. window.majiaPlay() replays it (perf TITLE: SPLASH NOW). RECORD MODE's hold dot (#recbtn) rides on top.
// (2061) the studio card: fades in from / out to black (in the clip), ~4.6 s (2084: the reactor ignition + a force-field swarm); perf TITLE: SPLASH STYLE SCENE (the clip) / SIMPLE (a 2-D canvas: the mark fades
// in on black, holds, fades out, ~2.5 s). It plays every launch except right after a run that died DURING it or in its first ~10 s (a boot crash).
(() => {
  const V = (() => { try { const m = /[?&]v=(\d+)/.exec(document.currentScript && document.currentScript.src || ''); return m ? m[1] : '0'; } catch (e) { return '0'; } })();
  let off = false; try { off = localStorage.getItem('santa.splash') === 'OFF'; /* (2040) default ON again, behind the safety net below (2037 had it OFF while the boot crashes were chased) */ } catch (e) {}
  let style = 'SCENE'; try { style = localStorage.getItem('santa.splashStyle') === 'SIMPLE' ? 'SIMPLE' : 'SCENE'; } catch (e) {}   /* (2061) SPLASH STYLE: SCENE (the clip) / SIMPLE (the mark fades in on black) */
  const MARK_ALL = ["M301.47,546.1c1.96-1.02,5.84-3.38,8.98-7.94,3.22-4.69,4-9.27,4.23-11.48-3.41-38.5-6.82-77.01-10.23-115.51-21.2,45.75-42.39,91.5-63.59,137.25l-63.84-140.88-10.68,124c1.06,2.38,3.17,6.24,7.14,9.73,2.61,2.29,5.2,3.71,7.17,4.58h-47.66c2.58-2.03,5.81-5,8.89-9.11,3.4-4.53,5.42-8.88,6.65-12.13,2.01-22.69,4.02-45.38,6.04-68.07.44-3.49,5.54-44.66,6.01-67.77.06-2.94.08-8.45-2.59-14.64-4.05-9.4-11.41-14.08-14.12-15.63h53.74l53.61,121.04,53.1-121.04h50.76c-2.62,1.62-6.84,4.7-10.38,9.94-2.59,3.84-3.93,7.5-4.64,10.1,3.45,49.12,6.91,98.24,10.36,147.36.27,2.32,1.18,7.41,4.96,12.43,3.4,4.52,7.44,6.78,9.54,7.77h-63.45Z", "M562.01,545.97c-3-1.58-6.58-3.8-10.27-6.9-4.63-3.89-7.93-7.89-10.19-11.1-21.06-56.49-42.13-112.98-63.19-169.47h-53.22c1.75.83,7.61,3.86,10.81,10.8,2.24,4.87,2.09,9.33,1.88,11.44l-53.1,147.62c-1.07,2.53-2.81,5.9-5.65,9.37-3.32,4.05-6.84,6.66-9.37,8.24h44.55c-1.57-.75-4.98-2.65-7.55-6.6-3.29-5.04-3.07-10.14-2.94-11.78,5.48-13.9,10.97-27.8,16.45-41.7h66.82l16.57,45.06c.15,1.3.38,4.8-1.61,8.51-2.3,4.3-6.06,6.04-7.19,6.51h67.2ZM425.22,471.56l27.83-74.14,28.63,74.14h-56.46Z", "M665.35,358.5c-2.72,1.97-7.17,5.72-10.79,11.81-3.5,5.89-4.68,11.4-5.14,14.7v139.51c-9.93,43.06-43.97,72.55-79.83,73.04-31.02.42-52.58-20.99-57.52-26.16,31.68,15.07,66.29,10.73,85.73-9.58,12.96-13.55,15.61-33.58,16.27-41.61v-140.51c-.59-2.53-1.69-5.91-3.86-9.45-4.13-6.74-9.78-10.22-12.71-11.75h67.85Z", "M724.01,525.51c.37,2.73,1.41,7.67,4.84,12.74,2.59,3.83,5.55,6.29,7.6,7.72h-61.39c2.23-1.52,5.61-4.24,8.55-8.59,3.32-4.9,4.54-9.61,5.05-12.38v-141.41c-.6-3.28-1.92-8.28-5.09-13.67-3.32-5.63-7.28-9.31-9.93-11.42h66.43c-2.93,2.19-6.94,5.72-10.53,10.97-2.8,4.1-4.49,8-5.53,11.01v145.03Z", "M921.37,545.97c-2.74-1.72-6.39-4.44-9.93-8.5-3.83-4.4-6.1-8.73-7.43-11.83-19.25-55.71-38.5-111.43-57.75-167.14h-51.28c2.35,1.52,6.74,4.85,9.67,10.71,1.49,2.99,2.18,5.78,2.5,7.9-17.44,50.03-34.88,100.06-52.32,150.09-1.06,2.73-2.84,6.47-5.87,10.36-3.13,4.01-6.45,6.71-8.89,8.41h43.25c-1.51-.81-4.99-2.93-7.42-7.2-2.88-5.06-2.49-9.93-2.29-11.57,4.88-13.73,9.75-27.45,14.63-41.18h64.36l15.54,44.03c.14,1.52.24,4.87-1.51,8.54-2.15,4.51-5.74,6.67-7.03,7.38h61.77ZM792.79,471.56l27.83-74.14,28.63,74.14h-56.46Z"];   /* = src/08i_splash3.js SPLMARK */
  const simple = (root, finish) => { /* black; the mark fades in (.6 s), holds, fades out (.6 s): ~2.5 s. Neon fill + an rgb fringe + scanlines, on a 2-D canvas (no video decode) */
    const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; root.appendChild(cv);
    const q = cv.getContext('2d'), paths = MARK_ALL.map(d => new Path2D(d)), vb = { x: 126, y: 356, w: 798, h: 242 }, k = Math.min(W * .56 / vb.w, H * .16 / vb.h) * dpr, T0 = performance.now(), END = 2.5;
    const draw = () => { const t = (performance.now() - T0) / 1000; if (t > END) { finish(false); return; } const a = Math.min(1, t / .6) * Math.min(1, Math.max(0, (END - t) / .6)), e = a * a * (3 - 2 * a), cl = Math.min(1, Math.max(0, (t - .9) / .45)), fx = e * (1 - cl);   /* (2069) the neon fringe / glow / rails / scanlines ease away: it ENDS on his exact logo, white on black */
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.fillStyle = '#000'; q.fillRect(0, 0, cv.width, cv.height);
      q.setTransform(k, 0, 0, k, cv.width / 2 - (vb.x + vb.w / 2) * k, cv.height / 2 - (vb.y + vb.h / 2) * k); q.globalCompositeOperation = 'lighter';
      for (const [dx, col] of [[-2.2, 'rgba(255,60,200,' + (.55 * fx) + ')'], [2.2, 'rgba(60,230,255,' + (.55 * fx) + ')']]) { q.save(); q.translate(dx, 0); q.fillStyle = col; for (const p of paths) q.fill(p, 'evenodd'); q.restore(); }
      q.shadowColor = 'rgba(255,90,216,' + (.9 * fx) + ')'; q.shadowBlur = 22 * dpr; q.fillStyle = 'rgba(255,' + Math.round(236 + 19 * cl) + ',' + Math.round(252 + 3 * cl) + ',' + e + ')'; for (const p of paths) q.fill(p, 'evenodd'); q.shadowBlur = 0;
      { const r = Math.min(1, Math.max(0, (t - .35) / .45)); q.strokeStyle = 'rgba(255,70,210,' + (.85 * fx) + ')'; q.lineWidth = 2.2; q.shadowColor = 'rgba(255,70,210,' + (.7 * fx) + ')'; q.shadowBlur = 8 * dpr; const cx = vb.x + vb.w / 2, y0 = vb.y + vb.h + 26, y1 = vb.y - 22, w = vb.w * .58 * r;   /* the loader's HUD rails (as in the clip) */
        q.beginPath(); for (const sg of [-1, 1]) { q.moveTo(cx + sg * 14, y0); q.lineTo(cx + sg * w * .82, y0); q.lineTo(cx + sg * w * .9, y0 - 12); q.lineTo(cx + sg * w, y0 - 12); q.moveTo(cx + sg * w * .2, y1); q.lineTo(cx + sg * w * .7, y1); q.lineTo(cx + sg * w * .78, y1 + 10); } q.stroke();
        q.beginPath(); q.moveTo(cx - 9, y0); q.lineTo(cx, y0 - 9); q.lineTo(cx + 9, y0); q.lineTo(cx, y0 + 9); q.closePath(); q.stroke(); q.shadowBlur = 0; }
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.fillStyle = 'rgba(0,0,0,' + (.28 * (1 - cl)) + ')'; for (let y = 0; y < cv.height; y += 3 * dpr) q.fillRect(0, y, cv.width, dpr);   /* scanlines */
      requestAnimationFrame(draw); }; requestAnimationFrame(draw); };
  const play = () => {
    if (document.getElementById('majia')) return;
    const port = innerWidth < innerHeight, base = './images/splash/majia_' + (port ? 'p' : 'l');
    const root = document.createElement('div'); root.id = 'majia'; root.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:#000;transition:opacity .4s ease;touch-action:none';
    const SIMPLE = style === 'SIMPLE'; const vd = document.createElement('video'); vd.muted = true; vd.defaultMuted = true; vd.playsInline = true; vd.setAttribute('playsinline', ''); vd.setAttribute('webkit-playsinline', ''); vd.setAttribute('muted', ''); vd.autoplay = true; vd.preload = 'auto';
    vd.poster = base + '.webp?v=' + V; vd.src = base + '.mp4?v=' + V; vd.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000';
    if (!SIMPLE) root.appendChild(vd); document.body.appendChild(root);
    const rb = document.getElementById('recbtn'), rbHome = rb && rb.parentNode; if (rb) root.appendChild(rb);
    let done = false, started = false;
    try { localStorage.setItem('santa.splashLive', String(Date.now())); } catch (e) {}   /* cleared on finish: if the page dies under the clip, the next launch skips it */
    const finish = (fast) => { if (done) return; done = true; window._majiaDone = true; try { localStorage.removeItem('santa.splashLive'); } catch (e) {} openGate(); root.style.transition = 'opacity ' + (fast ? .2 : .4) + 's ease'; root.style.opacity = '0'; if (rb && rbHome) rbHome.appendChild(rb); try { snd.stop(); } catch (e) {} setTimeout(() => { try { vd.pause(); vd.removeAttribute('src'); vd.load(); } catch (e) {} root.remove(); }, 450); };
    window._majiaFinish = () => finish(true);
    const T0 = performance.now(), clock = () => SIMPLE ? (performance.now() - T0) / 1000 : (vd.currentTime || 0);
    if (SIMPLE) { started = true; simple(root, finish); } else {
      vd.addEventListener('playing', () => { started = true; }); vd.addEventListener('ended', () => finish(false)); vd.addEventListener('error', () => finish(true));
      setTimeout(() => { if (!started) finish(true); }, 1500);   /* never hold the boot */
      try { const p = vd.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
    root.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#recbtn')) return; e.preventDefault(); try { snd.ac && snd.ac.state !== 'running' && snd.ac.resume(); } catch (er) {} finish(true); });   /* a tap skips */
    // ---- the sound, keyed to the clip's own clock (the scene's timeline: light .08-.55 | arms .15-.7 | draw .7-2.5 | fill 2.55 | retract 3.0 | glitch 3.45 | out 3.85)
    const snd = (() => { let ac = null, out = null; try { const C = window.AudioContext || window.webkitAudioContext; ac = new C(); out = ac.createGain(); out.gain.value = .9; out.connect(ac.destination); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) { return { stop() {}, tick() {} }; }
      const live = () => ac.state === 'running', fired = new Set(), N = (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
      const tone = (type, f0, f1, dur, v, lp = 4000, at = 0) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); f.type = 'lowpass'; f.frequency.value = lp; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(.02, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05); };
      const burst = (f, q, dur, v, at = 0) => { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = N; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02); };
      const loop = (mk) => { const g = ac.createGain(); g.gain.value = 0; const n = mk(g); g.connect(out); return { g, n }; };
      let hum = null, servo = null, hiss = null;
      const start = () => { hum = loop(g => { const a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(); a.frequency.value = 60; b.frequency.value = 120; b.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 380; a.connect(g); b.connect(f); f.connect(g); a.start(); b.start(); return [a, b]; });   /* the room's mains hum + the tube buzz */
        servo = loop(g => { const o = ac.createOscillator(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 170; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 4; o.connect(f); f.connect(g); o.start(); servo && 0; return [o, f]; });
        hiss = loop(g => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = N; s.loop = true; f.type = 'bandpass'; f.frequency.value = 4600; f.Q.value = 1.1; s.connect(f); f.connect(g); s.start(); return [s]; }); };
      const at = (k, t, c, f) => { if (c >= t && !fired.has(k)) { fired.add(k); f(); } };
      return { ac, stop() { try { for (const L of [hum, servo, hiss]) if (L) L.g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => { try { ac.close(); } catch (e) {} }, 400); } catch (e) {} },
        tick(c) { if (!live()) return; if (!hum) start(); const ct = ac.currentTime;
          const hit = () => { tone('sine', 98, 33, 1.4, .6, 360); tone('square', 49, 40, .45, .09, 240); burst(2600, .8, .25, .2); for (const f of [392, 587.3, 784, 1174.7]) tone('sawtooth', f, f * .998, 1.7, .04, 2200); };   /* THE beat: a low drop + an open chord */
          if (SIMPLE) { hum.g.gain.setTargetAtTime(c < 2.1 ? .03 : 0, ct, .15); at('hit', .45, c, hit); return; }
          /* (2084) the scene, ~5.35 s: the room hum; the BOLT (.15-.45); the swirl POP (.45); a soft SHIMMER through the field's swirl and the pulls home (.45-4.2);
             ONE hit as the seated swarm SOLIDIFIES into the logo (3.55); the room tone dips as the scene leaves it */
          hum.g.gain.setTargetAtTime(c < 3.57 ? .04 : c < 4.0 ? .015 : 0, ct, c < 3.57 ? .1 : .2);
          at('bolt', .15, c, () => { tone('sawtooth', 180, 1400, .32, .05, 3000); burst(2400, 1.5, .32, .06); });
          at('blast', .45, c, () => { tone('sine', 90, 30, .9, .35, 300); burst(900, .8, .5, .22); for (let i = 0; i < 5; i++) burst(1500 + Math.random() * 4000, 7, .05, .1, .05 + i * .07); });
          const sh = c > .45 && c < 3.55 ? Math.sin(Math.min(1, (c - .45) / 3.1) * Math.PI) : 0; hiss.g.gain.setTargetAtTime(.03 * sh, ct, .08);
          servo.g.gain.setTargetAtTime(.01 * sh, ct, .1); servo.n[0].frequency.setTargetAtTime(240 + 360 * Math.min(1, Math.max(0, (c - .45) / 3.1)), ct, .12);
          at('hit', 3.55, c, hit); } }; })();   /* (2069) the lock moved to 2.05 */
    const loopT = () => { if (done) return; try { snd.tick(clock()); } catch (e) {} requestAnimationFrame(loopT); }; requestAnimationFrame(loopT);
  };
  window.majiaPlay = () => play();
  /* (2036) SAFETY NET (b2035 died 2.6 s after launch on Colin's phone, the splash decoding while the boot started): skip the splash when
     - the last run died WHILE it played (santa.splashLive, set on play, cleared on finish), or the black box says the last run died in its first 10 s (santa.bbok 0 + santa.bbhb.up);
     - the frame rate is throttled (Low Power Mode caps iOS at 30 Hz: the first frames are measured before the clip is asked for);
     and the game's GPU work waits for it (window.JAXSPLASHGATE: index.html awaits it before running the game code; resolved on finish, at most 6 s). */
  let gateRes = null; const gate = new Promise(r => { gateRes = r; }); const openGate = () => { if (gateRes) { gateRes(); gateRes = null; } };
  let first = false; try { first = !sessionStorage.getItem('santa.splashed'); sessionStorage.setItem('santa.splashed', '1'); } catch (e) {}
  /* (2061, Colin: "it never played" -- iOS counts a swipe-close / a background kill as unclean, so the 2040 'ANY unclean run' rule skipped nearly every launch)
     skip ONLY when the last run died DURING the splash (santa.splashLive) or in its first ~10 s IN THE FOREGROUND (a boot crash: santa.bbok 0 + the heartbeat) */
  let died = false, why = ''; try { if (localStorage.getItem('santa.splashLive')) { died = true; why = 'died during the last splash'; localStorage.removeItem('santa.splashLive'); }
    const hb = JSON.parse(localStorage.getItem('santa.bbhb') || 'null'); if (!died && localStorage.getItem('santa.bbok') === '0' && hb && hb.up < 10 && hb.vis !== 'hidden') { died = true; why = 'the last run died at boot (' + hb.up + ' s in)'; } } catch (e) {}
  const want = !off && first && !died && !/[?&](go=1|nosplash=1|splashscene=1)\b/.test(location.search);
  window.JAXSPLASH = { want, why: want ? '' : (why || (off ? 'switched OFF' : !first ? 'already played this session' : 'url')), style };
  const note = () => { try { const S = window.JAXSPLASH, L = JSON.parse(localStorage.getItem('santa.splashLog') || '[]'); L.push({ at: Date.now(), d: S.played ? 'play' : 'skip', why: S.why || '', st: S.style }); localStorage.setItem('santa.splashLog', JSON.stringify(L.slice(-6))); } catch (e) {} };   /* the decision, for the black box (12f logs it as an event) */
  if (!want) { note(); window._majiaDone = true; openGate(); return; }
  window.JAXSPLASHGATE = gate; setTimeout(openGate, 6000);   /* (2084) the clip is ~4.6 s */
  /* the frame-rate probe: ~10 frames; a median frame over 24 ms (a 30 Hz cap) = no splash */
  const ft = []; let lt = 0; const probe = now => { if (lt) ft.push(now - lt); lt = now; if (ft.length < 9) { requestAnimationFrame(probe); return; } const m = ft.slice().sort((a, b) => a - b)[4];
    window.JAXSPLASH.ms = +m.toFixed(1); if (m > 24) { window.JAXSPLASH.why = 'throttled frames (' + m.toFixed(0) + ' ms)'; note(); window._majiaDone = true; openGate(); return; } window.JAXSPLASH.played = true; note(); play(); };
  requestAnimationFrame(probe);
})();
