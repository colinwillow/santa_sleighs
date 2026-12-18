// ---------------------------------------------------------------- SANTA b148 (lane E): THE SLEIGH's SOUND, RECORDED ONLY (CLAUDE.md, his Dec 17: real CC0 files,
// never procedural, no synth fallback). It replaces Cyanide's synth jet sound (05v_jetsnd: oscillators + noise) whole. The sleigh (05q) calls jvSnd(ev, a)
// on its events and jvSndTick(dt) every frame, as before:
//  ENGINE   one recorded THRUSTER loop (loop_footjet: Kenney Sci-Fi Sounds thrusterFire / spaceEngine, CC0, audio/CREDITS.txt) while he rides it or it flies
//           itself: its playback rate (pitch) and level follow the throttle (JETV.thr) and the speed; faded by the camera's distance; a WATCHDOG frees it
//           when the ticks stop (no stuck hum).
//  EVENTS   board = 'launch' (a rocket ignition) | off = 'whoosh' | flap = 'fj_pfft' (the jet-feet puff) | bomb = 'throw' (the release) | tur = 'auto' (recorded; gs_uzi was synth, deleted b150).
//  GUNS     the nose Gatlings = the minigun's recorded spin-up / loop / spin-down (06 sfxMG, a recorded kind, fed every frame while they fire).
//  BELLS    none yet: no CC0 sleigh-bell recording is reachable from here (v1's sleigh_bells_loop was synthesized: not allowed). JSND.bells is the hook.
// Volumes: perf AUDIO 'SLEIGH ENGINE / EVENTS / GUNS' (santa.sleighsnd2).
const JSND = { vol: { engine: .8, takeoff: .9, guns: .9 }, eng: null, tickT: 0, firing: false, bells: null, rate: [.72, 1.45], gain: [.18, .75], far: 70 };
try { const s = JSON.parse(localStorage.getItem('santa.sleighsnd2') || 'null'); if (s) for (const k in JSND.vol) if (typeof s[k] === 'number') JSND.vol[k] = s[k]; } catch (e) {}
function jsAC() { try { const ac = audio(); return ac && ac.state === 'running' ? ac : null; } catch (e) { return null; } }
function jvSnd(ev, a) { const V = JSND.vol, at = typeof JETV !== 'undefined' && JETV.pos ? JETV.pos : null; try {
    if (ev === 'board') sfxSet('launch', .55 * V.takeoff, .8, .9, at);
    else if (ev === 'off') sfxSet('whoosh', .5 * V.takeoff, .7, .8, at);
    else if (ev === 'flap') sfxSet('fj_pfft', .5 * V.takeoff, .9, 1.05, at);
    else if (ev === 'bomb') sfxSet('throw', .45 * V.takeoff, .7, .8, at);
    else if (ev === 'tur') sfxSet('auto', .3 * V.guns, .95, 1.05, at);
  } catch (e) {} }
function jsEngBuild(ac) { const g = ac.createGain(); g.gain.value = 0; g.connect(OUT()); const src = sndLoop('loop_footjet', g); if (!src) { g.disconnect(); return null; } JSND.eng = { g, src }; return JSND.eng; }
function jsEngFree() { const E = JSND.eng; if (!E) return; JSND.eng = null; try { const ac = jsAC(), t = ac ? ac.currentTime : 0; E.g.gain.setTargetAtTime(0, t, .08); setTimeout(() => { try { E.src.stop(); E.src.disconnect(); E.g.disconnect(); } catch (e) {} }, 400); } catch (e) {} }
setInterval(() => { if (performance.now() - JSND.tickT > 600) { if (JSND.eng) jsEngFree(); if (JSND.firing) { JSND.firing = false; try { sfxMG(undefined, 'stop'); } catch (e) {} } } }, 250);
function jvSndTick(dt) { JSND.tickT = performance.now(); const J = JETV, ac = jsAC(); if (!ac) return;
  const live = J.root && J.state === 'fly' && (J.ride || J.auto) && !(typeof selecting !== 'undefined' && selecting);
  if (!live) { if (JSND.eng) jsEngFree(); } else { const E = JSND.eng || jsEngBuild(ac); if (E) {
      const t = ac.currentTime, sp = clamp((J.speed || 0) / JV.vF, 0, 1), th = clamp(J.thr || 0, 0, 1), d = camera ? camera.position.distanceTo(J.pos) : 0, near = clamp(1 - d / JSND.far, 0, 1);
      E.src.playbackRate.setTargetAtTime(JSND.rate[0] + (JSND.rate[1] - JSND.rate[0]) * clamp(.6 * th + .4 * sp, 0, 1), t, .12);
      E.g.gain.setTargetAtTime(JSND.vol.engine * (JSND.gain[0] + (JSND.gain[1] - JSND.gain[0]) * th) * near * near, t, .1); } }
  const fire = !!(J.ride && J.inp && J.inp.fire && JV.guns === 0 && !flipMountActive()), gv = JSND.vol.guns;
  if (fire && gv > 0) { try { const pk = typeof MGSND !== 'undefined' && MGSND.pick && MGSND.pick !== 's' ? MGSND.pick : 'a'; sfxMG(pk, JSND.firing ? 'loop' : 'start', { vol: .75 * gv }); JSND.firing = true; } catch (e) {} }
  else if (JSND.firing) { JSND.firing = false; try { sfxMG(undefined, 'stop'); } catch (e) {} } }
setTimeout(() => { if (typeof perfRow !== 'function') return; for (const [k, n] of [['engine', 'SLEIGH ENGINE'], ['takeoff', 'SLEIGH EVENTS (take-off, puffs, drops)'], ['guns', 'SLEIGH GUNS']]) {
  const w = document.createElement('div'), t = document.createElement('span'), i = document.createElement('input'); i.type = 'range'; i.min = 0; i.max = 1.5; i.step = .05; i.value = JSND.vol[k]; const lb = () => t.textContent = n + ' ' + (+i.value).toFixed(2) + ' '; lb();
  i.addEventListener('input', () => { JSND.vol[k] = +i.value; lb(); try { localStorage.setItem('santa.sleighsnd2', JSON.stringify(JSND.vol)); } catch (e) {} }); w.append(t, i); perfRow('AUDIO', w); } }, 0);
