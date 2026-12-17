// ---------------------------------------------------------------- SANTA b133 (lane E): the SLEIGH's sound = Cyanide's jet sound (05v_jetsnd), whole; volumes in santa.sleighsnd.
// ---------------------------------------------------------------- THE JET'S SOUND (his: "sound effects for it: the guns, the jet itself, taking off, and moving
// around / steering. The steering could probably have a similar sound to the minigun"). All synth / our own kit; the jet (05q) calls jvSnd(ev, a) on its
// events and jvSndTick(dt) every frame. Groups (each a volume on perf AUDIO: JET ENGINE / TAKE-OFF / STEER / GUNS / BOMB, santa.sleighsnd):
//  ENGINE  one voice while she rides: a turbine (two detuned saws an octave apart through a lowpass, pitch + level with speed and climb), an air band (looped
//          noise through a bandpass: brighter + higher while RISING), a thin turbine WHINE (a sine ~1.1-2.6 kHz, up with speed + climb) and a low airy SIGH
//          (lowpassed noise) while DESCENDING. Panned + faded by where the craft is from the camera. A WATCHDOG fades and frees it if the ticks stop
//          (no stuck hum: the 1273 arm lesson); every oscillator is counted in OSCG.
//  TAKE-OFF  'board' = a spool-up (a saw climbing 50 -> 150 Hz + a rising air sweep) + a thrust burst at its top; 'off' = a spool-down; 'flap' = a short
//          thrust puff (a low noise burst + a little thump).
//  STEER   a servo / rotor whirr (a square through a resonant bandpass, the minigun family) rising with the yaw rate + the sideways speed, under the engine.
//  GUNS    NOSE twins: the minigun's own spin-up / rattle loop / spin-down (06 sfxMG, fed every frame while firing: its watchdog ends it) + per shot a short
//          click PANNED to the barrel that fired (L / R alternate) + now and then a casing TINKLE (a ringing high band of noise); TURRET: a light synth
//          crack per shot (06 gsyn, the uzi's) + a servo whirr while it swivels; ARM = her pistol (fireBullet already plays it).
//  BOMB    a falling drop WHISTLE (a sine 2.3 -> .7 kHz with a little vibrato) over the release clang.
const JSND = { vol: { engine: .8, takeoff: .9, steer: .7, guns: .9, bomb: .8 }, eng: null, tickT: 0, yaw0: null, tyaw0: null, nb: null, firing: false, tur: null };
try { const s = JSON.parse(localStorage.getItem('santa.sleighsnd') || 'null'); if (s) Object.assign(JSND.vol, s); } catch (e) {}
function jsAC() { try { const ac = audio(); return ac && ac.state === 'running' ? ac : null; } catch (e) { return null; } }
function jsNoise(ac) { if (!JSND.nb) { const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; JSND.nb = b; } return JSND.nb; }
/* a one-shot band of noise (looped source + stop(): the AG per-buffer limiter never drops it) */
function jsNz(ac, out, at, d, type, f, q, peak, att = .004, fEnd = null) { const s = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = jsNoise(ac); s.loop = true;
  bf.type = type; bf.Q.value = q; bf.frequency.setValueAtTime(f, at); if (fEnd) bf.frequency.exponentialRampToValueAtTime(fEnd, at + d);
  g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), at + att); g.gain.exponentialRampToValueAtTime(.0001, at + d);
  s.connect(bf); bf.connect(g); g.connect(out); s.start(at, Math.random() * 1.5); try { s.stop(at + d + .03); } catch (e) {} }
function jsTone(ac, out, at, d, type, f0, f1, peak, att = .01) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); if (f1) o.frequency.exponentialRampToValueAtTime(f1, at + d * .9);
  g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), at + att); g.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(g); g.connect(out); o.start(at); o.stop(at + d + .03); return o; }
/* where the craft sits from the camera: [pan -1..1, gain 0..1] */
function jsPlace() { try { const J = JETV, c = camera.position, dx = J.pos.x - c.x, dz = J.pos.z - c.z, d = Math.hypot(dx, dz, J.pos.y - c.y), r = _jsR.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const pan = d > .5 ? clamp((dx * r.x + dz * r.z) / d, -1, 1) * .6 : 0; return [pan, clamp(1.15 - d / 45, 0, 1)]; } catch (e) { return [0, 1]; } }
const _jsR = new THREE.Vector3();
// ---- the ENGINE voice (built on first ride, freed by the watchdog)
function jsEngBuild(ac) { const out = ac.createGain(); out.gain.value = 0; let tail = out; if (ac.createStereoPanner) { const p = ac.createStereoPanner(); out.connect(p); tail = p; JSND.pan = p; } tail.connect(OUT());
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.value = 500; const tg = ac.createGain(); tg.gain.value = .22; lp.connect(tg); tg.connect(out);
  const o1 = ac.createOscillator(), o2 = ac.createOscillator(); o1.type = o2.type = 'sawtooth'; o1.frequency.value = 70; o2.frequency.value = 141; o1.connect(lp); o2.connect(lp);
  const s = ac.createBufferSource(); s.buffer = jsNoise(ac); s.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.value = 900; const ag = ac.createGain(); ag.gain.value = .12; s.connect(bp); bp.connect(ag); ag.connect(out);
  const sl = ac.createBiquadFilter(); sl.type = 'lowpass'; sl.frequency.value = 420; const sg = ac.createGain(); sg.gain.value = 0; s.connect(sl); sl.connect(sg); sg.connect(out);
  const wh = ac.createOscillator(), wg = ac.createGain(); wh.type = 'sine'; wh.frequency.value = 1200; wg.gain.value = 0; wh.connect(wg); wg.connect(out);
  const st = ac.createOscillator(), sbp = ac.createBiquadFilter(), stg = ac.createGain(); st.type = 'square'; st.frequency.value = 40; sbp.type = 'bandpass'; sbp.Q.value = 6; sbp.frequency.value = 600; stg.gain.value = 0; st.connect(sbp); sbp.connect(stg); stg.connect(out);
  const tw = ac.createOscillator(), tsb = ac.createBiquadFilter(), twg = ac.createGain(); tw.type = 'square'; tw.frequency.value = 55; tsb.type = 'bandpass'; tsb.Q.value = 5; tsb.frequency.value = 1500; twg.gain.value = 0; tw.connect(tsb); tsb.connect(twg); twg.connect(out);
  for (const n of [o1, o2, wh, st, tw]) n.start(); s.start();
  return JSND.eng = { out, lp, o1, o2, bp, ag, sg, wh, wg, st, sbp, stg, tw, tsb, twg, srcs: [o1, o2, wh, st, tw, s], v: 0 }; }
function jsEngFree() { const E = JSND.eng; if (!E) return; JSND.eng = null; try { const t = E.out.context.currentTime; E.out.gain.cancelScheduledValues(t); E.out.gain.setTargetAtTime(0, t, .06); for (const s of E.srcs) s.stop(t + .4); } catch (e) {}
  setTimeout(() => { try { E.out.disconnect(); } catch (e) {} }, 600); }
/* THE WATCHDOG: no jvSndTick for .6 s (a frame hitch must not cut it; the jet gone, the title, a crash) -> the engine fades + is freed; the turret servo and the nose rattle stop too */
setInterval(() => { if (performance.now() - JSND.tickT > 600) { if (JSND.eng) jsEngFree(); if (JSND.firing) { JSND.firing = false; try { sfxMG(undefined, 'stop'); } catch (e) {} } } }, 250);
function jvSndTick(dt) { const J = typeof JETV !== 'undefined' ? JETV : null; if (!J) return; JSND.tickT = performance.now();
  const ac = jsAC(), on = J.ride && J.state === 'fly'; if (!ac) return;
  /* the nose miniguns: fed every frame while they fire (sfxMG's own watchdog ends a voice nobody feeds) */
  const nose = on && J.inp && J.inp.fire && (typeof JV === 'undefined' || JV.guns === 0) && !(typeof flipMountActive === 'function' && flipMountActive()), gv = JSND.vol.guns;
  if (nose && gv > 0) { try { const k = typeof GSYN !== 'undefined' && GSYN.on ? 's' : typeof MGSND !== 'undefined' ? MGSND.pick : undefined; sfxMG(k, JSND.firing ? 'loop' : 'start', { vol: .75 * gv }); JSND.firing = true; } catch (e) {} }
  else if (JSND.firing) { JSND.firing = false; try { sfxMG(undefined, 'stop'); } catch (e) {} }
  const ev = JSND.vol.engine, sv = JSND.vol.steer;
  if (!on || (ev <= 0 && sv <= 0)) { if (JSND.eng) jsEngFree(); JSND.yaw0 = null; return; }
  const E = JSND.eng || jsEngBuild(ac), t = ac.currentTime, sp = clamp((J.speed || 0) / Math.max(1, (typeof JV !== 'undefined' ? JV.vF : 22)), 0, 1.3), vy = J.vel ? J.vel.y : 0, up = clamp(vy / 6, 0, 1), dn = clamp(-vy / 6, 0, 1);
  const [pan, near] = jsPlace(); if (JSND.pan) JSND.pan.pan.setTargetAtTime(pan, t, .08);
  const f = 62 + 46 * sp + 30 * up - 10 * dn; E.o1.frequency.setTargetAtTime(f, t, .12); E.o2.frequency.setTargetAtTime(f * 2.013, t, .12); E.lp.frequency.setTargetAtTime(380 + 900 * sp + 700 * up, t, .1);
  E.bp.frequency.setTargetAtTime(700 + 900 * sp + 1500 * up, t, .1); E.ag.gain.setTargetAtTime(.08 + .1 * sp + .12 * up, t, .1); E.sg.gain.setTargetAtTime(.16 * dn, t, .12);
  E.wh.frequency.setTargetAtTime(1100 + 900 * sp + 600 * up, t, .15); E.wg.gain.setTargetAtTime(.006 + .01 * sp + .02 * up, t, .12);
  E.out.gain.setTargetAtTime(ev * .55 * near, t, .1);
  /* STEER: the yaw rate + the sideways speed spin a servo whirr (the minigun family), under the engine */
  let yr = 0; if (JSND.yaw0 != null && dt > 0) { let d = J.yaw - JSND.yaw0; d = Math.atan2(Math.sin(d), Math.cos(d)); yr = Math.abs(d) / dt; } JSND.yaw0 = J.yaw;
  const sk = clamp(yr / 1.6 + Math.abs(J.vl || 0) / 10, 0, 1); E.st.frequency.setTargetAtTime(32 + 60 * sk, t, .08); E.sbp.frequency.setTargetAtTime(500 + 1600 * sk, t, .08);
  E.stg.gain.setTargetAtTime(sv > 0 ? .1 * sk * sk * sv / Math.max(.05, ev * .55) : 0, t, .06);
  /* the TURRET servo: its swivel rate */
  let tr = 0; try { if (J.tur && J.tur.root.visible) { const ty = J.tur.yaw.rotation.y; if (JSND.tyaw0 != null && dt > 0) tr = Math.abs(ty - JSND.tyaw0) / dt; JSND.tyaw0 = ty; } else JSND.tyaw0 = null; } catch (e) {}
  const tk = clamp(tr / 4, 0, 1); E.tw.frequency.setTargetAtTime(45 + 70 * tk, t, .06); E.tsb.frequency.setTargetAtTime(1200 + 1800 * tk, t, .06); E.twg.gain.setTargetAtTime(gv > 0 ? .12 * tk * gv / Math.max(.05, ev * .55) : 0, t, .05); }
/* the events */
function jvSnd(ev, a) { const ac = jsAC(); if (!ac) return; const t = ac.currentTime + .005, V = JSND.vol; let out = OUT();
  const [pan, near] = typeof JETV !== 'undefined' && JETV.pos ? jsPlace() : [0, 1];
  const bus = (vol, p = pan) => { const g = ac.createGain(); g.gain.value = vol * near; let tail = g; if (ac.createStereoPanner) { const P = ac.createStereoPanner(); P.pan.value = clamp(p, -1, 1); g.connect(P); tail = P; } tail.connect(out); setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 3000); return g; };
  if (ev === 'board' && V.takeoff > 0) { const b = bus(V.takeoff); jsTone(ac, b, t, 1.0, 'sawtooth', 50, 150, .12, .25); jsNz(ac, b, t, 1.0, 'bandpass', 400, 1.4, .3, .5, 2400);
    jsNz(ac, b, t + .72, .45, 'lowpass', 700, .8, .55, .015); jsTone(ac, b, t + .72, .3, 'sine', 90, 45, .3, .005); return; }
  if (ev === 'off' && V.takeoff > 0) { const b = bus(V.takeoff * .8); jsTone(ac, b, t, .9, 'sawtooth', 140, 42, .1, .02); jsNz(ac, b, t, .9, 'bandpass', 1800, 1.2, .2, .02, 300); return; }
  if (ev === 'flap' && V.takeoff > 0) { const b = bus(V.takeoff * .7); jsNz(ac, b, t, .28, 'lowpass', 900, .7, .45, .008, 300); jsTone(ac, b, t, .12, 'sine', 120, 60, .2, .004); return; }
  if (ev === 'nose' && V.guns > 0) { const side = a > 0 ? -1 : 1, b = bus(V.guns * .8, pan + side * .45); jsNz(ac, b, t, .03, 'highpass', 3500 * rand(.9, 1.1), .8, .22, .001);
    if (Math.random() < .35) { const at = t + rand(.2, .45), b2 = bus(V.guns * .5, pan + side * .3); jsNz(ac, b2, at, .09, 'bandpass', rand(4200, 7200), 28, .5, .002); if (Math.random() < .5) jsNz(ac, b2, at + rand(.06, .12), .07, 'bandpass', rand(4200, 7200), 28, .3, .002); } return; }
  if (ev === 'tur' && V.guns > 0) { try { if (typeof gsyn === 'function' && gsyn('gs_uzi', .22 * V.guns * near, 1.22, 1.34)) return; } catch (e) {} const b = bus(V.guns * .6); jsNz(ac, b, t, .05, 'bandpass', 2600, 1.2, .3, .001); return; }
  if (ev === 'bomb' && V.bomb > 0) { const b = bus(V.bomb * .5); const o = jsTone(ac, b, t + .05, 1.2, 'sine', 2300, 700, .12, .06); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 7; lg.gain.value = 25; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 1.3); return; } }
/* perf AUDIO: a volume per group */
setTimeout(() => { if (typeof perfRow !== 'function') return; for (const [k, n] of [['engine', 'JET ENGINE'], ['takeoff', 'JET TAKE-OFF'], ['steer', 'JET STEER'], ['guns', 'JET GUNS'], ['bomb', 'JET BOMB']]) {
  const w = document.createElement('label'), t = document.createElement('span'), i = document.createElement('input'); i.type = 'range'; i.min = 0; i.max = 1.5; i.step = .05; i.value = JSND.vol[k];
  const lb = () => t.textContent = n + ' VOL ' + Math.round(JSND.vol[k] * 100) + '% '; lb();
  i.addEventListener('input', () => { JSND.vol[k] = +i.value; lb(); try { localStorage.setItem('santa.sleighsnd', JSON.stringify(JSND.vol)); } catch (e) {} }); w.append(t, i); perfRow('AUDIO', w); } }, 0);
setTimeout(() => { if (window.JAX) window.JAX.jetsnd = { JSND, jvSnd, jvSndTick }; }, 0);
