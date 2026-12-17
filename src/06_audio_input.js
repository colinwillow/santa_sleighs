// ---------------------------------------------------------------- audio (tiny synth, unlocked on the first input)
let AC = null;
let MASTER = null, VOL = (() => { try { const v = parseFloat(localStorage.getItem('santa.vol')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })();
/* (1445, his: "since the audio memory work it crashes, sound dies, textures go black") AUDIO MODE (perf AUDIO, santa.audmode): CLASSIC (the default) = the
   audio of build 1426 -- every sound decoded at the device's native rate and KEPT: no LITE resampling, no LRU budget / eviction, no AUDIO LEAN freeing,
   no auto-restart (AUDCHK / heal), no decode timeouts, the preload mute never force-cleared; the play tick only READS (the perf AUDIO line / chain).
   Kept in both: the decode queue (3 at a time: 1426 decoded every sound at once on the first tap), the announcer fixes, the passive readout.
   LEAN = the 1427-1444 machinery as it was. */
const AUDM = { lean: (() => { try { return localStorage.getItem('santa.audmode') === 'LEAN'; } catch (e) { return false; } })() };
// AUDIO GUARD (build 865, his: "lots of explosions going on, and then all of a sudden the sound didn't work anymore... maybe it's overloaded"):
// (1) VALUE GUARD: every AudioParam write (.value, setValueAtTime / setTargetAtTime / linear + exponential ramps) is finite-checked; a NaN / Infinity
//     is replaced (0 or the param's default; exponential ramps never to <= 0) and counted -- one NaN reaching a filter on WebKit poisons its state
//     and silences everything after it for good. (2) VOICE CAP: at most AG.cap one-shot buffer voices live at once (a barrage of explosions +
//     debris + rapid fire piles up hundreds), and at most AG.same starts of the SAME buffer per AG.win s; over the cap a new one-shot is dropped
//     (loops always start). (3) MASTER CHAIN: master gain -> a soft LIMITER (DynamicsCompressor) -> an ANALYSER -> out; AG.dog checks it every
//     second: a non-finite sample = the chain is poisoned -> it is REBUILT (and the cached loops dropped so they rebuild clean); the context is
//     resumed whenever it is not 'running' (and again on the next touch). Counters on the perf panel (AUDIO DEBUG).
/* (sound, 1272 hum fix) THE OSCILLATOR GUARD: every OscillatorNode is counted while it lives (OSCG.live, shown as "osc N" on the fps readouts: a number that
   climbs or never falls back = a voice left running); and the starts are RATE-CAPPED (OSCG.cap per second, whole game): past it a start is dropped (and its
   stop() is then a no-op), so a sound fired every frame by mistake can never pile up. Buffer sounds already have the AG guard (per buffer: AG.same per AG.win). */
const OSCG = { live: 0, rate: 0, t: 0, cap: 90, drop: 0 };
(() => { try { const O = OscillatorNode.prototype, st = O.start, sp = O.stop;
  O.start = function (...a) { const now = this.context.currentTime; if (now - OSCG.t >= 1) { OSCG.t = now; OSCG.rate = 0; } if (++OSCG.rate > OSCG.cap) { OSCG.drop++; this.__dead = 1; return; }
    OSCG.live++; this.addEventListener('ended', () => { OSCG.live = Math.max(0, OSCG.live - 1); }); return st.apply(this, a); };
  O.stop = function (...a) { if (this.__dead) return; try { return sp.apply(this, a); } catch (e) {} }; } catch (e) {} })();
/* (1445, his live 1443: in-game silence with the ctx RUNNING, master > 0 and 714 decodes) THE GRAPH TRACE. Web Audio cannot list a node's outputs, so every
   connect / disconnect is recorded here (AGT.out: node -> the nodes it feeds). The heal walks the LAST one-shot that started, node by node, to AC.destination:
   AGT.chain = 'sfx > gain .5 > master 1 > lim > an > dest'; a gain < .001, a node of an OLD context, or a node that feeds nothing is marked (!) and counted
   in AGT.bad. AGT.pk = the loudest sample the analyser (just before dest) saw since the last heal, AGT.st = one-shots started since then, AGT.adv = how far
   the context's clock moved vs the wall clock (a 'running' context whose clock stands still outputs nothing). All on the perf AUDIO line + the fps chip. */
const AGT = { out: new WeakMap(), last: null, chain: '', bad: 0, pk: 0, st: 0, adv: 1, ct0: -1, w0: 0, fixed: '', lastT: 0 };
(() => { try { const N = AudioNode.prototype, c = N.connect, d = N.disconnect;
  N.connect = function (dst, ...a) { const r = c.call(this, dst, ...a); try { if (dst instanceof AudioNode) { let o = AGT.out.get(this); if (!o) AGT.out.set(this, o = new Set()); o.add(dst); } } catch (e) {} return r; };
  N.disconnect = function (...a) { const r = d.apply(this, a); try { const o = AGT.out.get(this); if (o) { if (!a.length || typeof a[0] === 'number') o.clear(); else o.delete(a[0]); } } catch (e) {} return r; }; } catch (e) {} })();
function agChain(n) { const out = []; let bad = 0, k = 0, pastM = false;
  try { while (n && k++ < 12) { if (AC && n === AC.destination) { out.push('dest'); return { s: out.join(' > '), bad }; }
      let lb = n === MASTER ? 'master' : n === AG.lim ? 'lim' : n === AG.an ? 'an' : (typeof AudioBufferSourceNode !== 'undefined' && n instanceof AudioBufferSourceNode) ? 'sfx' : (typeof GainNode !== 'undefined' && n instanceof GainNode) ? 'gain' : ((n.constructor && n.constructor.name) || 'node').replace(/Node$/, '').toLowerCase();
      if (n === MASTER) pastM = true; if (typeof GainNode !== 'undefined' && n instanceof GainNode) { const v = n.gain.value; lb += ' ' + (+v.toFixed(3)); if (!(v >= .001)) { if (pastM) { lb += ' (!)'; bad++; } else lb += ' (fade-in)'; } } /* (1475, his 1469 'sfx > gain 0 (!)' with out 1.005: a voice's OWN gain starting at 0 is a fade-in, not a fault -- only the shared path (master on) counts */
      if (AC && n.context !== AC) { lb += ' (!old ctx)'; bad++; }
      out.push(lb); const o = AGT.out.get(n); if (!o || !o.size) { out.push('X (!feeds nothing)'); bad++; break; }
      let nx = null; for (const x of o) { nx = x; if (x === MASTER || (AC && x === AC.destination)) break; } n = nx; } } catch (e) { out.push('err ' + (e && e.message)); bad++; }
  return { s: out.join(' > '), bad }; }
function agTrace(n) { const r = agChain(n); AGT.chain = r.s; AGT.bad = r.bad; AGT.walks = (AGT.walks || 0) + 1; if (r.bad) { AGT.badN = (AGT.badN || 0) + 1; AGT.badS = r.s; if (AGT.badN < 6) console.warn('[audio trace] broken:', r.s); } }
const AG = { cap: 28, same: 3, win: .1, live: 0, peak: 0, nan: 0, drop: 0, rebuilds: 0, resumes: 0, rate: 0, rateMax: 0, rateT: 0, recent: new Map(), lim: null, an: null, buf: null };
(() => { try { const P = AudioParam.prototype, fx = (p, v, pos) => { if (Number.isFinite(v)) return v; AG.nan++; const d = Number.isFinite(p.defaultValue) ? p.defaultValue : 0; return pos ? Math.max(1e-4, d || 1e-4) : d; };
  const dsc = Object.getOwnPropertyDescriptor(P, 'value'); if (dsc && dsc.set) Object.defineProperty(P, 'value', { get: dsc.get, set(v) { dsc.set.call(this, fx(this, v)); }, configurable: true });
  for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'setTargetAtTime']) { const f = P[k]; P[k] = function (v, t, c) { return f.call(this, fx(this, v), Number.isFinite(t) ? t : 0, k === 'setTargetAtTime' ? (Number.isFinite(c) && c > 0 ? c : .05) : c); }; }
  const er = P.exponentialRampToValueAtTime; P.exponentialRampToValueAtTime = function (v, t) { v = fx(this, v, true); return er.call(this, v > 0 ? v : 1e-4, Number.isFinite(t) ? t : 0); };
  const S = AudioBufferSourceNode.prototype, st = S.start; S.start = function (w, o, d) { if (!this.loop && this.buffer) { const now = this.context.currentTime;
      if (now - AG.rateT >= 1) { AG.rateMax = Math.max(AG.rateMax, AG.rate); AG.rate = 0; AG.rateT = now; } AG.rate++;   /* the demand: one-shot starts asked for per second */
      if (AG.live >= AG.cap) { AG.drop++; return; } const r = AG.recent.get(this.buffer); if (r && now - r.t < AG.win) { if (r.n >= AG.same) { AG.drop++; return; } r.n++; } else AG.recent.set(this.buffer, { t: now, n: 1 });
      AG.live++; AG.peak = Math.max(AG.peak, AG.live); AGT.st++; if (now - AGT.lastT > .25) { AGT.lastT = now; agTrace(this); } /* (1445) walked AT START (an ended voice may already be unhooked) */ let done = false; const end = () => { if (!done) { done = true; AG.live = Math.max(0, AG.live - 1); } }; this.addEventListener('ended', end);
      setTimeout(end, ((this.buffer.duration / Math.max(.25, this.playbackRate.value || 1)) + .5 + (Number.isFinite(w) ? Math.max(0, w - now) : 0)) * 1000); }   /* the timer: a voice never stays counted if 'ended' is lost */
    return st.call(this, Number.isFinite(w) ? w : 0, Number.isFinite(o) ? o : 0, ...(d === undefined ? [] : [Number.isFinite(d) ? d : 0])); }; } catch (e) {} })();
function OUT() { if (!MASTER) { MASTER = AC.createGain(); MASTER.gain.value = VOL;
    try { AG.lim = AC.createDynamicsCompressor(); AG.lim.threshold.value = -6; AG.lim.knee.value = 6; AG.lim.ratio.value = 12; AG.lim.attack.value = .003; AG.lim.release.value = .2;
      AG.an = AC.createAnalyser(); AG.an.fftSize = 512; AG.buf = new Float32Array(AG.an.fftSize); MASTER.connect(AG.lim); AG.lim.connect(AG.an); AG.an.connect(AC.destination); } catch (e) { MASTER.connect(AC.destination); } }
  return MASTER; }
function agRebuild() { AG.rebuilds++; try { MASTER.disconnect(); } catch (e) {} try { AG.lim && AG.lim.disconnect(); AG.an && AG.an.disconnect(); } catch (e) {} MASTER = null; AG.live = 0;
  const kill = o => { try { o && o.src && o.src.stop(); } catch (e) {} };   /* the cached LOOPS: stopped + dropped, so each rebuilds clean on its next tick */
  try { if (typeof FJSND !== 'undefined') { kill(FJSND.v); FJSND.v = null; } if (typeof SLS !== 'undefined') { kill(SLS.v); SLS.v = null; } if (typeof HURTSND !== 'undefined') { kill(HURTSND.hb); HURTSND.hb = null; }
    if (typeof MGSND !== 'undefined' && MGSND.v) { MGSND.v.done = true; for (const x of MGSND.v.srcs || []) { try { x.stop(); } catch (e) {} } MGSND.v = null; }
    if (typeof saberHum !== 'undefined') { kill(saberHum); saberHum = null; } if (typeof jetSnd !== 'undefined') { kill(jetSnd); jetSnd = null; } } catch (e) {} OUT(); }
setInterval(() => { if (!AC) return; if (AC.state !== 'running' && AC.state !== 'closed' && !document.hidden) { AG.resumes++; try { const r = AC.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  if (AG.an && AC.state === 'running') { try { AG.an.getFloatTimeDomainData(AG.buf); for (let i = 0; i < AG.buf.length; i += 8) if (!Number.isFinite(AG.buf[i])) { agRebuild(); break; } } catch (e) {} } }, 1000);
/* (1427) RESTART AUDIO (perf AUDIO): a context that says 'running' but outputs nothing (WebKit after an audio-route change / a crash recovery) only
   comes back as a NEW context. Old one closed; master, cached loops, the music element and the arm / jet / card voices are dropped so each rebuilds on the new
   one; decoded AudioBuffers are kept (they are not tied to a context). Then a fresh audio() + OUT() + the music. */
function audioRestart() { const old = AC, T = old ? old.currentTime : 0; try { agRebuild(); } catch (e) {} MASTER = null; AC = null;
  try { if (typeof MUSIC !== 'undefined' && MUSIC.el) { MUSIC.el.pause(); MUSIC.el = null; MUSIC.g = null; MUSIC.started = false; } } catch (e) {} try { if (typeof MUSS !== 'undefined') MUSS.an = null; } catch (e) {}
  try { if (typeof ASND !== 'undefined') { ASND.w = null; ASND.weld = null; } } catch (e) {} try { if (typeof JSND !== 'undefined') JSND.eng = null; } catch (e) {} try { CARDSND.bus = null; } catch (e) {}
  try { if (old && old.close) old.close().catch(() => {}); } catch (e) {} AG.restarts = (AG.restarts || 0) + 1; audio(); try { OUT(); } catch (e) {} try { acRebase(T - (AC ? AC.currentTime : 0)); } catch (e) { AG.rebaseErr = e && e.message; } try { if (typeof MUSIC !== 'undefined' && MUSIC.on) musicStart(); } catch (e) {} }
/* (1507, his: after leaving the page + a tap "some sounds don't come back ... explosions ... SUB sounds I'm used to hearing all the time") THE CLOCK REBASE. A
   replacement context's clock starts again at 0, but every sound throttle had stamped the OLD clock ('now - last < gap -> skip'): now - last stayed NEGATIVE
   for as long as the old session had run, so they all read 'too soon' and DROPPED -- the voice guard (AG.recent: the 4th start of any buffer, e.g. the
   explosions), the oscillator cap (OSCG: every synth layer after 90 starts), footsteps (ESTEP.live never expired), impacts, bullets, debris, equip, robots,
   hurt, moves, guns. acRebase(dT) shifts every stamp by the clock jump (old - new), so 'elapsed' carries over; counters of voices that lived on the dead
   context are zeroed; and the long-lived loops built on it (beacon hum, bike engine, missile-warning tone) are dropped so each rebuilds on its next tick. */
function acRebase(dT) { const f = (o, ...ks) => { if (o) for (const k of ks) if (typeof o[k] === 'number') o[k] -= dT; };
  const m = o => { if (o) for (const k in o) { const v = o[k]; if (typeof v === 'number') o[k] = v - dT; } };
  OSCG.t = -9; OSCG.rate = 0; OSCG.live = 0; AG.rateT = 0; AG.rate = 0; AG.recent.clear(); AG.live = 0; AGT.lastT = -9; AGT.ct0 = -1;
  f(RATTLE, 't'); m(SWSND.last); m(BHSND.last); BHSND.live = 0; f(EQSND, 't'); f(VLAD, 't'); m(ROBOTSND.t); f(HURTSND, 't'); f(BISND, 't'); f(MVSND, 't'); m(GUNSND.last); GUNSND.live = {};
  f(VO, 'annEnd', 'heroEnd'); if (typeof MUSIC !== 'undefined') f(MUSIC, 'duckEnd'); if (typeof ESTEP !== 'undefined') { f(ESTEP, 't'); ESTEP.live = []; }
  try { if (typeof SEC !== 'undefined') for (const B of SEC.list) { B.hum = null; B.humG = null; } } catch (e) {}
  try { if (typeof BKE !== 'undefined') { BKE.on = false; BKE.g = null; } } catch (e) {} try { if (typeof MWARN !== 'undefined') MWARN.loop = null; } catch (e) {}
  AG.rebased = (AG.rebased || 0) + 1; AG.rebaseDT = +dT.toFixed(1); }
function setVol(v) { VOL = v; if (MASTER) MASTER.gain.value = v; try { localStorage.setItem('santa.vol', v); } catch (e) {} }
/* (1430, his "A problem repeatedly occurred" on live 1429: the WHOLE tab budget) AUDIO LEAN. Measured (headless, a title -> 3 heroes -> play run): ~126 MB of
   decoded PCM at spawn -- every sound is decoded to float32 at the device's rate. The waste: every hero browsed on the select screen had ALL its voice lines
   fetched + decoded and kept for the session, plus that hero's casting AUDITIONS (11-14 s clips each). Now: auditions load only from the VO AUDITION button;
   only the announcer's and the CURRENT hero's voice lines are decoded, and another hero's lines are freed (decoded and raw) when the hero changes (fetched
   again if he is picked again). Perf AUDIO: AUDIO LEAN ON / OFF (santa.audlean). */
const AUDL = { on: (() => { try { return localStorage.getItem('santa.audlean') !== '0'; } catch (e) { return true; } })(), freed: 0, rate: 0 };
function sndVoHero(n) { const m = /(?:^|\/)vo_([a-z0-9]+)_/.exec(n); return /^vo_audition\//.test(n) ? 'aud' : m && m[1] !== 'an' ? m[1] : null; } /* (1437) vo_an_* = the ANNOUNCER ("Who's your daddy?"), never a hero's: it was freed every 4 s */ /* the hero a voice line belongs to (null = not a hero line) */
function voKeepLine(n) { if (!AUDL.on || !AUDM.lean) return true; const h = sndVoHero(n); if (!h) return true; if (h === 'aud') return !!VO.aud; let k = null; try { k = voKey(); } catch (e) {} return h === k; }
setInterval(() => { if (!AUDL.on || !AUDM.lean) return; let k = null; try { k = voKey(); } catch (e) { return; } const drop = new Set();
  for (const n of new Set([...Object.keys(SND), ...Object.keys(SNDRAW)])) { const h = sndVoHero(n); if (!h || h === k || (h === 'aud' && VO.aud)) continue; if (SND[n] || SNDRAW[n]) { if (SND[n] && typeof SNDQ !== 'undefined' && SNDQ.b) { SNDQ.bytes -= SNDQ.b[n] || 0; delete SNDQ.b[n]; } SND[n] = null; SNDRAW[n] = null; delete SND[n]; delete SNDRAW[n]; AUDL.freed++; drop.add(h); } } /* (1431's byte budget kept true) */
  for (const h of drop) { delete VO.loaded[h]; delete VO.loaded[h + ':p']; } }, 4000);
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); setTimeout(() => { for (const n of sndHot()) if (SNDRAW[n]) sndGet(n); }, 0); /* (1431) the HOT set only */ } catch (e) {} } if (AC && AC.state !== 'running' && AC.state !== 'closed') { try { const r = AC.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } return AC; }
/* (Dec 3, his: "if I leave the game for one second and go back, all the sounds are just off permanently") iOS puts the AudioContext in 'interrupted'
   (not 'suspended') when the app goes to the background, and the old check only resumed 'suspended'. Now any non-running state resumes -- on coming
   back (visibility / focus / pageshow) and on EVERY touch (iOS only allows resume inside a gesture), and the music element is restarted with it. */
function audioWake() { if (!AC || document.hidden) return; audio(); try { if (typeof MUSIC !== 'undefined' && MUSIC.on && MUSIC.started && MUSIC.el && MUSIC.el.paused && !(typeof WARMUP !== 'undefined' && WARMUP.musicHeld)) MUSIC.el.play().catch(() => {}); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden) audioWake(); });
/* (2010) THE LOCKED-CUE QUEUE: a cue that fires before this page's audio has ever run (the hub greeting, READY-GO) waits here up to FTU.qMax ms; the moment
   the context runs it plays from its START; older ones are dropped (never a late line out of nowhere). Polled (no reliance on 'statechange'). */
const CUEQ = { q: [], played: 0, dropped: 0, last: '' };
function sndQueue(tag, fn) { if (AC && AC.state === 'running') { try { fn(); } catch (e) {} return true; } CUEQ.q.push({ tag, fn, t: performance.now() }); CUEQ.last = tag + ' queued'; return false; }
setInterval(() => { if (!CUEQ.q.length) return; const now = performance.now(), run = !!(AC && AC.state === 'running'); const keep = [];
  for (const c of CUEQ.q) { if ((run && FTU.tapT ? FTU.tapT : now) - c.t > FTU.qMax) { CUEQ.dropped++; CUEQ.last = c.tag + ' dropped'; continue; } if (run) { try { c.fn(); } catch (e) {} CUEQ.played++; CUEQ.last = c.tag + ' played +' + Math.round(now - c.t) + ' ms'; } else keep.push(c); }
  CUEQ.q = keep; }, 50);
/* (2010) THE GESTURE CARRY-OVER PROBE: can this page start audio WITHOUT a new tap (the tap that navigated here)? At load a context is made and resumed; if it
   reaches 'running' it is kept as THE context (no tap needed); if not it is closed and the page waits for its first tap as before. FTU.boot records what
   the browser said (navigator.userActivation + the probe's state) -- the perf AUDIO line shows it. */
setTimeout(() => { const ua = navigator.userActivation; FTU.boot = 'activation ' + (ua ? (ua.isActive ? 'ACTIVE' : 'inactive') + (ua.hasBeenActive ? ' (been)' : '') : 'n/a');
  { let sel = true; try { sel = !!selecting; } catch (e) {} if (sel) { FTU.boot += ', title (probe off: the title is as before)' + (AC ? ', page context ' + AC.state : ''); return; } }
  if (AC) { const c0 = AC; FTU.boot += ', page context ' + c0.state; if (c0.state === 'running') { FTU.boot += ' (no tap needed)'; return; } let r = null; try { r = c0.resume(); } catch (e) {} const fin = () => { FTU.boot += ' -> resume: ' + c0.state + (c0.state === 'running' ? ' (no tap needed)' : ' (needs a tap)'); }; if (r && r.then) Promise.race([r, new Promise(z => setTimeout(z, 400))]).then(fin, fin); else setTimeout(fin, 400); return; } let c = null;
  try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { FTU.boot += ', no context'; return; } FTU.boot += ', probe ' + c.state;
  if (c.state === 'running') { AC = c; FTU.boot += ' -> KEPT (no tap needed)'; setTimeout(() => { for (const n of sndHot()) if (SNDRAW[n]) sndGet(n); }, 0); return; }
  let r = null; try { r = c.resume(); } catch (e) {} const fin = () => { if (AC) { try { c.close(); } catch (e) {} return; } if (c.state === 'running') { AC = c; FTU.boot += ' -> resumed, KEPT'; for (const n of sndHot()) if (SNDRAW[n]) sndGet(n); } else { FTU.boot += ' -> still ' + c.state + ', closed (needs a tap)'; try { c.close(); } catch (e) {} } };
  if (r && r.then) Promise.race([r, new Promise(z => setTimeout(z, 400))]).then(fin, fin); else setTimeout(fin, 400); }, 0);
addEventListener('focus', audioWake); addEventListener('pageshow', audioWake);
/* (1093, his: "sound wouldn't start while I was dragging around -- any swipe should unlock it") browsers unlock audio only on gesture ENDS (pointerup / touchend / click /
   keydown; not touchstart / touchmove), so EVERY one of these tries: create / resume the context + play a 1-sample silent buffer. Passive, capture, on window, until
   it runs. A stick drag or a hold's release now unlocks it. AUDIOUNL.ev = the event that won (perf DEBUG readout) */
const AUDIOUNL = { ev: '', t: 0, n: 0 };
/* (1427) iOS: WebAudio follows the RING / SILENT switch unless the page's audio session is 'playback' -- with the switch on silent the whole game is mute
   ('sometimes it does this'). Safari 16.4+: navigator.audioSession.type = 'playback' (set now and again on every unlock). */
function audioSessionPlay() { try { if (navigator.audioSession && navigator.audioSession.type !== 'playback' && !(AC && AC.state === 'running')) navigator.audioSession.type = 'playback'; } catch (e) {} }
/* (1430) set ONLY inside a gesture, before the context is created / resumed (not at boot, and never under a running context: a session change there can
   interrupt it) */
/* (1430, his live 1429: a crash-recovery boot, playing, NO sound again) THE AUDIO SELF-CHECK: 2 s after any unlock, and after the FIRST touch in play, the
   sound must be up -- a context 'running' and sounds decoding. If not: audioRestart() ONCE per boot (a new context; AUDCHK.why says what failed). A
   preloader mute (10 PLOAD.mute) that never got its 'finally' (a hung warm-up: the 12f watchdog skips while it is set) is cleared after AUDCHK.muteMax s. */
const AUDCHK = { done: false, why: '', firstPlay: false, muteT: 0, muteMax: 10, t: 0 };
function audioCheck(tag) { clearTimeout(AUDCHK.t); AUDCHK.t = setTimeout(() => { try {
    const raw = Object.values(SNDRAW).filter(Boolean).length, bad = !AC ? 'no ctx' : AC.state !== 'running' ? 'ctx ' + AC.state : (SNDQ.ok === 0 && raw > 0 && !SNDQ.live) ? 'nothing decoded' : '';
    if (bad && !AUDCHK.done) { AUDCHK.done = true; AUDCHK.why = tag + ': ' + bad + (AUDM.lean ? ' -> restart' : ' (seen)'); console.warn('[audio]', AUDCHK.why); if (AUDM.lean) audioRestart(); }
    else if (!bad) AUDCHK.why = AUDCHK.why || tag + ': ok'; } catch (e) {} }, 2000); }
for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, () => { if (AUDCHK.firstPlay || typeof selecting === 'undefined' || selecting) return; AUDCHK.firstPlay = true;
  try { audioUnlockTry({ type: ev + ' (first in play)' }); } catch (e) {} audioCheck('first touch in play'); }, { capture: true, passive: true });
setInterval(() => { try { if (typeof PLOAD === 'undefined' || !PLOAD.mute) { AUDCHK.muteT = 0; return; } if (!AUDCHK.muteT) AUDCHK.muteT = performance.now();
    else if (AUDM.lean && performance.now() - AUDCHK.muteT > AUDCHK.muteMax * 1000) { try { PLOAD.mute[0].gain.value = PLOAD.mute[1] || VOL; } catch (e) {} if (MASTER) MASTER.gain.value = VOL; PLOAD.mute = null; AUDCHK.muteT = 0; AUDCHK.why = 'preload mute stuck ' + AUDCHK.muteMax + ' s -> cleared'; console.warn('[audio]', AUDCHK.why); } } catch (e) {} }, 1000);
function audioUnlockTry(e) { audioSessionPlay(); if (AC && AC.state === 'running') { if (!AUDIOUNL.ev) AUDIOUNL.ev = e.type + ' (already)'; return; } AUDIOUNL.n++; try { audio(); } catch (er) {} try { if (AC) { const b = AC.createBuffer(1, 1, 22050), s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(0);
    const r = AC.resume && AC.resume(); const ok = () => { if (AC.state === 'running' && !AUDIOUNL.ev) { AUDIOUNL.ev = e.type; AUDIOUNL.t = Math.round(performance.now()); audioWake(); } }; audioCheck('unlock ' + e.type); if (r && r.then) r.then(ok).catch(() => {}); else ok(); } } catch (er) {} }
for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown']) addEventListener(ev, audioUnlockTry, { capture: true, passive: true });
// RECORDED sounds (audio/, CC0 -- audio/CREDITS.txt): fetched at boot, decoded once the audio unlocks; a synth stands in until then
const SND = {}, SNDRAW = {};
/* (1808+, Colin: "a lot of these sound effects are just weird tones") REAL-SAMPLE SWAPS: per group, NEW = real CC0 recordings (tools/sfx_real.py, credited in
   audio/CREDITS.txt), OLD = the synth it replaces. Perf AUDIO: REAL SFX <group> NEW / OLD (santa.real.<group>). Groups: pickup (1808), ... */
const REAL = {}; for (const g of ['pickup', 'skate', 'ball', 'pad', 'click', 'engine']) { try { REAL[g] = localStorage.getItem('santa.real.' + g) !== 'OLD'; } catch (e) { REAL[g] = true; } }
/* (1475, his 1469 black box: 'aud 91.1 MB' decoded next to 100 MB of textures at every crash) JXA: the sounds PRE-DECODED offline (tools/jxa_pack.py).
   decodeAudioData always resamples to the context's rate (48 kHz on the phone) as float32 -- 22 kHz mono mp3s decode no smaller. A .jxa IS the decoded
   sound, mono, at ITS OWN rate (22.05 kHz; weapons 32 kHz), silence trimmed, as 4-bit IMA ADPCM (SFX) or 8-bit mu-law (voice, tonal UI). jxaBuf unpacks it
   into an AudioBuffer AT THAT RATE (playback resamples: same pitch), synchronously, ~1 ms -- no decodeAudioData, no OfflineAudioContext, no queue, no timeout.
   And LAZILY: a sound becomes a buffer the first time it is asked for (in the same call, so it still plays) and is kept for the session -- nothing is
   freed, nothing re-fetched. CLASSIC fetches .jxa (an .mp3 when a .jxa is missing); LEAN keeps the mp3 path. JXA.n / JXA.ms on the perf AUDIO line. */
const JXA = { n: 0, fail: 0, ms: 0, bytes: 0, ST: [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230,
  253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327,
  3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767],
  IX: [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8], MU: null };
function jxaIs(b) { try { if (!(b instanceof ArrayBuffer) || b.byteLength < 16) return 0; const u = new Uint8Array(b, 0, 4); return u[0] === 74 && u[1] === 88 && u[2] === 65 ? (u[3] === 49 ? 1 : u[3] === 50 ? 2 : u[3] === 51 ? 3 : 0) : 0; } catch (e) { return 0; } } /* 'JXA1' / 'JXA2' */
function jxaBuf(b) { const t0 = performance.now(), kind = jxaIs(b), dv = new DataView(b), rate = dv.getUint32(4, true), n = Math.max(1, dv.getUint32(8, true)), buf = AC.createBuffer(1, n, rate), o = buf.getChannelData(0);
  if (kind === 3) { const i16 = new Int16Array(b.slice(16, 16 + n * 2)); for (let k = 0; k < i16.length; k++) o[k] = i16[k] / 32768; } /* (1481) JXA3: 16-bit, full quality */
  else if (kind === 2) { if (!JXA.MU) { JXA.MU = new Float32Array(256); for (let i = 0; i < 256; i++) { const q = i < 128 ? i : i - 256, m = Math.abs(q) / 127; JXA.MU[i] = Math.sign(q) * (Math.pow(256, m) - 1) / 255; } }
    const u8 = new Uint8Array(b, 16), M = JXA.MU, L = Math.min(n, u8.length); for (let k = 0; k < L; k++) o[k] = M[u8[k]]; }
  else { const u8 = new Uint8Array(b, 16), ST = JXA.ST, IX = JXA.IX; let pred = dv.getInt16(12, true), idx = dv.getUint8(14); const L = Math.min(n, u8.length * 2);
    for (let k = 0; k < L; k++) { const c = (k & 1) ? u8[k >> 1] >> 4 : u8[k >> 1] & 15, st = ST[idx]; let d = st >> 3; if (c & 4) d += st; if (c & 2) d += st >> 1; if (c & 1) d += st >> 2;
      pred = (c & 8) ? pred - d : pred + d; if (pred > 32767) pred = 32767; else if (pred < -32768) pred = -32768; idx += IX[c]; if (idx < 0) idx = 0; else if (idx > 88) idx = 88; o[k] = pred / 32768; } }
  JXA.n++; JXA.ms += performance.now() - t0; JXA.bytes += n * 4; return buf; }
/* (1521, a crash on the title / select: 7.9-13 MB of decoded audio before a hero was even picked -- every announcer line, the robot and kill-callout voices,
   the hero's VO, built the moment their files ARRIVED) THE TITLE DIET. sndWarm(n) = the prefetchers' 'get it ready': while the title / select screen is up
   (selecting) a .jxa is only kept as its compact bytes (built in ~0.2 ms, in the same call, the first time it PLAYS -- never silent); in play it builds.
   The game's set is built BEHIND THE LOADER (sndPrebuild, 10 'sounds' step): every SNDS set + the hero's VO + the announcer, 24 a frame, so nothing the
   first seconds play is built mid-fight. SAFE BOOT (the black box says the last run died, 10 CRUMB.last): no bulk build at all -- each sound builds on
   its first play. SNDT on the perf AUDIO line. */
const SNDT = { pre: 0, ms: 0, safe: null, deferred: 0,
  /* (1567: trimmed to ~10 s of play: no Piper kv_ / ann_ fallbacks, break layers, robot hits, launch, reload, heartbeat) the CORE built in the loader: what the first seconds of a match play (an explosion, her hits + steps, impacts, hurt, pickups, the callouts' stingers, UI).
     Every other set (the 500 alternates: reload kits, vehicles, rare guns, A/B sets) builds on its first play: ~0.2 ms, in the same call, never silent. */
  core: ['xboom', 'boom', 'sw_stone', 'sw_metal', 'sw_rubble', 'sw_flesh', 'bh_stone', 'bh_metal', 'bh_dirt', 'bh_wood', 'bh_rico', 'imp_rock', 'imp_metal', 'imp_wood', 'imp_knock', 'deb_tok', 'hurt_light', 'hurt_heavy', 'hurt_down', 'powerup', 'pu_chime', 'swing', 'whoosh', 'throw', 'slam', 'land', 'body', 'step_stone', 'step_metal', 'step_wood', 'step_grass', 'mv_kiai', 'mv_light', 'ui', 'ready_go', 'fc_clink', 'fc_revolver', 'fc_cock', 'eq_pistol', 'shot', 'pistol_shot', 'loop_footjet', 'loop_jet', 'am', 'pop', 'ping'] };
function sndSafe() { if (SNDT.safe === null) { try { SNDT.safe = !!(typeof CRUMB !== 'undefined' && CRUMB.last); } catch (e) { return false; } } return SNDT.safe; }
function sndDefer() { try { return !!selecting; } catch (e) { return true; } }
function sndWarm(n) { if (!SND[n] && jxaIs(SNDRAW[n]) && (sndDefer() || /^vop?\//.test(n))) { SNDT.deferred++; return true; } return sndGet(n); } /* (1568) a voice line is never built on ARRIVAL, in play either: only the loader's picks + what plays */
async function sndPrebuild(frame) { const t0 = performance.now(); let k = null; try { k = voKey(); } catch (e) {}
  if (k) try { await Promise.race([voLoad(k, true), new Promise(r => setTimeout(r, 4000))]); } catch (e) {} /* (1568) her full voice set, fetched now (the select screen only had her spawn / taunt lines) */
  if (sndSafe()) return;
  const core = SNDT.core.flatMap(x => SNDS[x] || []), ann = ['first', 'double', 'triple', 'multi', 'spree', 'shatter', 'revenge', 'ready', 'go', 'fight', 'last'].flatMap(e => voIds('ann').filter(id => id.startsWith('ann_' + e + '_')));
  const hv = k ? voIds(k).filter(id => /_(spawn|t1)_\d+$|_kill_[123]$/.test(id)) : []; /* (1567) the hero's VO: only the spawn lines, the T1 reacts + 3 kill callouts (the rest on first play) */
  const L = new Set([...core, ...hv.map(voPath), ...ann.map(voPath)]); let i = 0;
  for (const n of L) { if (SND[n] || !jxaIs(SNDRAW[n])) continue; sndGet(n); SNDT.pre++; if (++i % 24 === 0) await frame(); } SNDT.ms = Math.round(performance.now() - t0); }
function sndFetch(n) { const mp3 = () => fetch('./audio/' + n + '.mp3?v=' + BUILD); if (AUDM.lean) return mp3(); return fetch('./audio/' + n + '.jxa?v=' + BUILD).then(r => r.ok ? r : mp3()).catch(mp3); }
const SNDS = { ui: ['ui_tick_1', 'ui_tick_2'], fc_clink: ['fc_clink'], /* (1059) the FULL-CHARGE CLINK (tools/sfx_clink.py) */ fc_revolver: ['fc_revolver'], fc_cock: ['fc_cock'], goal_boom: ['goal_boom'], /* (1805) the arena GOAL: a reversed-explosion build + a real BOOM (tools/sfx_goal.py, CC0) */ /* (1481) the CHARGE CLICK: hammer + cylinder ratchet + 'ka-CHUNK' (tools/sfx_cock.py) */ /* (Dec 9) the slam charge's FULL: a revolver cylinder clicking into place (tools/sfx_revolver.py) */
  // (KILL CALLOUTS, 12b KF) the ANNOUNCER's lines + each voice set's KILL lines (audio/ann_* / kv_*: Piper TTS, public-domain / CC0 / CC BY voices, audio/CREDITS.txt)
  ann_shatter: ['ann_shatter_1'], ann_double: ['ann_double_1'], ann_triple: ['ann_triple_1'], ann_multi: ['ann_multi_1'], ann_spree: ['ann_spree_1'], ann_revenge: ['ann_revenge_1'], ann_first: ['ann_first_1'],
  kv_cy: ['kv_cy_1', 'kv_cy_2', 'kv_cy_3'], kv_pe: ['kv_pe_1', 'kv_pe_2', 'kv_pe_3'], kv_ye: ['kv_ye_1', 'kv_ye_2', 'kv_ye_3'], kv_qt: ['kv_qt_1', 'kv_qt_2', 'kv_qt_3'], kv_xm: ['kv_xm_1', 'kv_xm_2', 'kv_xm_3'], kv_br: ['kv_br_1', 'kv_br_2', 'kv_br_3'],
  // (build 760) the MACHINE-GUN candidates (sfxMG): start / seamless loop / tail per kind, tools/sfx_mg.py
  ...Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f'].flatMap(k => ['start', 'loop', 'tail'].map(p => ['mg_' + k + '_' + p, ['mg_' + k + '_' + p]]))),
  // (build 730) the PISTOL TYPES (sfxGun): layered recorded one-shots, tools/sfx_impacts.py
  ...Object.fromEntries(['plasma', 'plasma_hit', 'laser', 'laser_hit', 'rail', 'rail_hit', 'ray', 'ray_hit'].map(k => ['gn_' + k, [1, 2, 3].map(n => 'gn_' + k + '_' + n)])), gn_rail_charge: ['gn_rail_charge_1'],
  // KORAJIN'S ACTION SOUNDS (build 80, his: "steal the ones from my other game")
  slam: ['k_slam'], land: ['k_ground_1', 'k_ground_2'], whoosh: ['k_swoosh_1', 'k_swoosh_2', 'k_swoosh_3', 'k_swoosh_4'], mhit: ['k_hit_1', 'k_hit_2', 'k_hit_3'],
  // (build 106, his: "when you shoot rocks or metal or a robot you need bangs, clangs, tins") IMPACTS by surface -- the CC0 "75 breaking / falling / hit
  // sfx" pack (OpenGameArt) + Korajin's CC0 stone set
  imp_metal: ['imp_metal_hit_01', 'imp_metal_hit_02', 'imp_metal_hit_03', 'imp_metal_hit_04', 'imp_metal_hit_05', 'imp_metal_hit_06'],
  imp_rock: ['stone_chip_a', 'stone_chip_b', 'stone_crack_a', 'stone_hit_a', 'stone_hit_b', 'imp_rock_hit_01'], imp_knock: ['stone_knock_a', 'stone_knock_b'],
  imp_wood: ['imp_wood_hit_01', 'imp_wood_hit_02', 'imp_wood_hit_03'], imp_glass: ['imp_glass_hit_01', 'imp_glass_hit_02'],
  // FOOTSTEPS (build 114, his: "borrow footsteps from my last game and link them to her actual steps") -- Korajin's audio/steps (see CREDITS)
  step_grass: ['step_grass_1', 'step_grass_2', 'step_grass_3', 'step_grass_4'], step_stone: ['step_stone_1', 'step_stone_2', 'step_stone_3', 'step_stone_4'],
  // (build 834) the RATTLE fix: the power-up chime + the plating tok (tools/sfx_chime.py)
  pu_chime: ['pu_chime_1', 'pu_chime_2', 'pu_chime_3'], pu_bell: ['pu_bell_1', 'pu_bell_2', 'pu_bell_3'], /* (1808) the REAL pickup: recorded bells, CC0 */ sk_real: ['sk_roll', 'sk_rumble', 'sk_scrape'], /* (1809) the REAL skate loops (SKSND), CC0 */ bl_touch: ['bl_touch_1', 'bl_touch_2', 'bl_touch_3'], bl_kick: ['bl_kick_1', 'bl_kick_2', 'bl_kick_3'], bl_smash: ['bl_smash_1', 'bl_smash_2'], mech: ['mech_lift_up', 'mech_lift_down', 'mech_conv_loop', 'mech_conv_start', 'mech_conv_stop', 'mech_lever', 'mech_servo_1', 'mech_servo_2', 'mech_servo_3'], /* (2015) the MECHANICAL KIT (SFX.mech), CC0 */ pad_latch: ['pad_latch_1', 'pad_latch_2'], pad_rel: ['pad_rel'], /* (1964) the REAL pad: a recorded heavy plate + latch (CC0) */ /* (1847) the REAL ball (sfxBall), CC0 */ deb_tok: ['deb_tok_1', 'deb_tok_2', 'deb_tok_3'],
  // (build 828) GUN SOUNDS: SYNTH (tools/sfx_synthguns.py)
  ...Object.fromEntries([['pistol', 4], ['uzi', 4], ['auto', 4], ['rifle', 3], ['shotgun', 3], ['rocket', 2], ['seek', 2], ['boom', 3], ['throw', 2]].map(([k, n]) => ['gs_' + k, Array.from({ length: n }, (_, q) => `gs_${k}_${q + 1}`)])),
  mg_s_start: ['mg_s_start'], mg_s_loop: ['mg_s_loop'], mg_s_tail: ['mg_s_tail'],
  // (build 811) SLIDE SURFACE beds (sfxSlideTick -> slsTick)
  ...Object.fromEntries(['asphalt', 'concrete', 'metal', 'wood', 'grass', 'dirt', 'glass', 'water'].map(k => ['sl_' + k, ['sl_' + k]])),
  // (build 807) SURFACE FOOTSTEPS: the new surfaces' steps + every surface's landing (05 sfxStep)
  ...Object.fromEntries(['asphalt', 'dirt', 'glass', 'water'].map(k => ['st_' + k, [1, 2, 3, 4].map(n => `st_${k}_${n}`)])),
  ...Object.fromEntries(['asphalt', 'concrete', 'metal', 'wood', 'grass', 'dirt', 'glass', 'water'].map(k => ['ld_' + k, [1, 2].map(n => `ld_${k}_${n}`)])),
  step_wood: ['step_wood_1', 'step_wood_2', 'step_wood_3', 'step_wood_4'], step_metal: ['step_metal_1', 'step_metal_2', 'step_metal_3', 'step_metal_4', 'step_metal_5', 'step_metal_6'],
  crash: ['stone_break_a', 'stone_break_b', 'stone_crack_b'], rumble: ['stone_rumble'], // (build 125) the robot smashing through a wall
  clang: ['metal_clang_01', 'metal_clang_02', 'metal_clang_03'], ping: ['metal_ping_01'], // (build 103, his: "clang and clash when we hit stuff" -- Korajin's metal clang, a LAYER over the hit)
  boom: ['k_boom'], plasma: ['k_plasma_1', 'k_plasma_2', 'k_plasma_3'], plasmaHit: ['k_plasma_hit'], pop: ['k_pop'], powerup: ['k_powerup'], shot: ['pistol_shot_1', 'pistol_shot_2', 'pistol_shot_3', 'pistol_shot_4'], rifle: ['rifle_shot_1', 'rifle_shot_2', 'rifle_shot_3'], auto: ['auto_shot_1', 'auto_shot_2', 'auto_shot_3'], stone: ['impact_chip_a', 'impact_chip_b', 'impact_hit_a', 'impact_knock_a'], body: ['impact_thud_a_1', 'impact_thud_a_2'],
  // (build 326, his: "the sword makes a subtle TTING or PING ... it should be CRUSHING through rocks, SMASH; metal a CLANG; rubble, rubble") SWORD IMPACTS
  // BY MATERIAL -- layered designed one-shots (thump + crunch / clang + debris / ring tail), built by tools/sfx_impacts.py from CC0 packs (audio/AUDIO.md)
  sw_stone: ['sw_stone_1', 'sw_stone_2', 'sw_stone_3', 'sw_stone_4', 'sw_stone_5', 'sw_stone_6'], sw_metal: ['sw_metal_1', 'sw_metal_2', 'sw_metal_3', 'sw_metal_4', 'sw_metal_5'],
  sw_rubble: ['sw_rubble_1', 'sw_rubble_2', 'sw_rubble_3', 'sw_rubble_4'], sw_robot: ['sw_robot_1', 'sw_robot_2', 'sw_robot_3', 'sw_robot_4', 'sw_robot_5'],
  sw_flesh: ['sw_flesh_1', 'sw_flesh_2', 'sw_flesh_3'], sw_break_stone: ['sw_break_stone_1', 'sw_break_stone_2'], sw_break_metal: ['sw_break_metal_1', 'sw_break_metal_2'],
  // (build 329, his: "a bunch of little procedurally generated noises -- replace those") the synths' replacements, same builder + licences (audio/AUDIO.md)
  xboom: ['xboom_1', 'xboom_2', 'xboom_3', 'xboom_4'], launch: ['launch_1', 'launch_2', 'launch_3'], swing: ['swing_1', 'swing_2', 'swing_3', 'swing_4', 'swing_5'],
  throw: ['throw_1', 'throw_2', 'throw_3', 'throw_4'],
  // (build 331) the last synths: the drone / centipede BEEP, the hive crystal JINGLE, and two seamless LOOPS (the jetpack roar, the sword hum)
  beep: ['beep_1'], jingle: ['jingle_1'], loop_jet: ['loop_jet'], loop_hum: ['loop_hum'],
  // (build 334, his: "a noise for when a bullet hits rock or stone -- wood, metal, concrete / stone") BULLET IMPACTS by material (the same builder)
  bh_stone: ['bh_stone_1', 'bh_stone_2', 'bh_stone_3', 'bh_stone_4', 'bh_stone_5'], bh_metal: ['bh_metal_1', 'bh_metal_2', 'bh_metal_3', 'bh_metal_4', 'bh_metal_5'],
  bh_rico: ['bh_rico_1', 'bh_rico_2', 'bh_rico_3'], bh_wood: ['bh_wood_1', 'bh_wood_2', 'bh_wood_3', 'bh_wood_4'], bh_dirt: ['bh_dirt_1', 'bh_dirt_2', 'bh_dirt_3'],
  // (build 375, his: "ASMR, SATISFYING sounds -- think VIDEO POKER -- I want to really stimulate people's brains") PICKUPS: a gun's own rack / mag / tank
  // on EQUIP, a clip-in click + shimmer on AMMO, a tonal coin + chip + ding for VOLTS / power (a rising combo ladder), a latch + hiss + sparkle as a crate opens
  eq_pistol: ['eq_pistol_1', 'eq_pistol_2', 'eq_pistol_3'], eq_rifle: ['eq_rifle_1', 'eq_rifle_2', 'eq_rifle_3'], eq_heavy: ['eq_heavy_1', 'eq_heavy_2', 'eq_heavy_3'],
  am: ['am_1', 'am_2', 'am_3'], vt: ['vt_1', 'vt_2', 'vt_3'], crate_open: ['crate_open_1', 'crate_open_2'],
  // (build 377) RELOADS per gun class -- READY TO HOOK UP: the guns have no magazines / reload today (one ammo count each), so nothing calls sfxReload yet
  rl_pistol: ['rl_pistol_1', 'rl_pistol_2'], rl_rifle: ['rl_rifle_1', 'rl_rifle_2'], rl_auto: ['rl_auto_1', 'rl_auto_2'], rl_heavy: ['rl_heavy_1', 'rl_heavy_2'], rl_mg: ['rl_mg_1', 'rl_mg_2'] /* (active reload) the MG's ~2.2 s reload: an auto-rifle reload + the heavy breech rack */,
  // (build 388, his: "a PLASMA GRIND -- almost like a plasma sword cutting through metal or cement") THE SLIDE: an ignite + bite, a grinding LOOP, a tail
  loop_slide: ['loop_slide'], slide_start: ['slide_start_1', 'slide_start_2'], slide_end: ['slide_end_1', 'slide_end_2'],
  // (build 389, his: "more of a CASINO thing -- the cha-ching, the cash... dopamine hits") THE VOLTS PAYOUT: coin + bell ching, a streak payout, a tally
  cv: ['cv_1', 'cv_2', 'cv_3', 'cv_4'], cv_big: ['cv_big_1', 'cv_big_2'], cv_tally: ['cv_tally_1', 'cv_tally_2'],
  // (build 446) HIT FEEDBACK (12b hitSound, was synth): the marker tick, a body thud, the kill confirm (the metal ping is bh_metal)
  hm_tick: ['hm_tick_1', 'hm_tick_2', 'hm_tick_3', 'hm_tick_4'], hm_body: ['hm_body_1', 'hm_body_2', 'hm_body_3'], hm_kill: ['hm_kill_1', 'hm_kill_2'],
  // (build 449) HER HURT SET (one recorded voice): light / heavy grunts, the K.O. groan, the low-HP heartbeat loop, the READY... GO! sting (no voice)
  hurt_light: ['hurt_light_1', 'hurt_light_2', 'hurt_light_3'], hurt_heavy: ['hurt_heavy_1', 'hurt_heavy_2', 'hurt_heavy_3'], hurt_down: ['hurt_down_1'],
  loop_heart: ['loop_heart'], ready_go: ['ready_go_1'],
  // (build 524) BUILD-IN: a block settling into place (rebuild rain, voxel regrow) -- soft muffled stone thocks, no metal (was sfxTick's pitched-up stone chip)
  build_in: ['build_in_1', 'build_in_2', 'build_in_3', 'build_in_4'],
  // (build 531) THE FOOT JETS: a soft plasma-hiss loop (wobbled live) + a tiny 'pfft' ignition
  loop_footjet: ['loop_footjet'], fj_pfft: ['fj_pfft_1', 'fj_pfft_2'],
  // (build 564) HER MELEE EFFORT VOICE (never the hurt grunts): kiai shouts + light efforts, one CC0 voice (Cici Fyre's RPG Voice Starter Pack, Type 2)
  mv_kiai: ['mv_kiai_1', 'mv_kiai_2', 'mv_kiai_3'], mv_light: ['mv_light_1', 'mv_light_2', 'mv_light_3'],
  // (build 648) PER-HERO VOICES (VOICES below): PEACHES (pv_), YELLOW (yv_) and the MALE set (xv_); ROBOTHEAD's chirps are built live (robotVoice)
  ...(() => { const o = {}; for (const p of ['pv', 'yv']) for (const [k, n] of [['kiai', 3], ['light', 3], ['hurtl', 3], ['hurth', 3], ['down', 1]]) o[p + '_' + k] = Array.from({ length: n }, (_, i) => p + '_' + k + '_' + (i + 1));
    for (const [k, n] of [['kiai', 5], ['big', 3], ['light', 3], ['hurtl', 4], ['hurth', 3], ['down', 1]]) o['xv_' + k] = Array.from({ length: n }, (_, i) => 'xv_' + k + '_' + (i + 1));
    /* (build 870) the BRUTE set (bv_): the NEW HERO's deep big-man grunts, tools/sfx_voice_brute.py (WORLD vocoder: pitch AND formants down, rasp + growl) */
    for (const [k, n] of [['kiai', 8], ['big', 6], ['light', 4], ['jump', 4], ['djump', 3], ['land', 4], ['hurtl', 6], ['hurth', 3], ['down', 2], ['pickup', 2], ['taunt', 3]]) o['bv_' + k] = Array.from({ length: n }, (_, i) => 'bv_' + k + '_' + (i + 1)); 
    /* (build 917) the CUTE set (qv_; cv_ = the volts casino set): PINK's small anime-girl voice, tools/sfx_voice_cute.py (WORLD: pitch up, formants up a little, sweeter breath; built giggles) */
    for (const [k, n] of [['kiai', 6], ['big', 4], ['light', 4], ['jump', 6], ['djump', 3], ['land', 3], ['hurtl', 6], ['hurth', 4], ['down', 2], ['pickup', 4], ['taunt', 4]]) o['qv_' + k] = Array.from({ length: n }, (_, i) => 'qv_' + k + '_' + (i + 1));
    return o; })() };
for (const n of Object.values(SNDS).flat()) sndFetch(n).then(r => r.arrayBuffer()).then(b => { SNDRAW[n] = b; }).catch(() => {});
/* (1427, his on live 1426: "got into Story Mode ... NONE of the sounds work", after a crash loop -> a MEMORY MODE LOW boot) the old sndGet dropped the raw file
   BEFORE its decode and ignored a failed decode: every file whose decode failed was gone for the session -- and the first audio() decoded ALL ~300 files at
   once, the worst moment on a phone that just ran out of memory. Now a DECODE QUEUE: at most SNDQ.max decodes in flight; the raw file is kept until its decode
   succeeds (a copy is decoded: WebKit detaches the buffer it is given); a failure is retried (SNDQ.tries) after SNDQ.wait s. SNDQ counts on the perf AUDIO line. */
/* (1431, the orchestrator: "644 sounds decoded ... likely THE cause of Colin's Safari tab crashes") DECODED-AUDIO MEMORY. Measured: after START every file was
   decoded = ~122 MB of float PCM (44.1 kHz; more on a 48 kHz iPhone) for ~19 MB of mp3. Now:
   (1) SHRINK: in LITE (phones / LOW; perf AUDIO > SFX QUALITY) each decoded sound is rendered through an OfflineAudioContext to MONO at SNDQ.rate (22.05 kHz,
       band-limited by the resampler: no aliasing) -- ~2.2x smaller on a 48 kHz phone, 4x+ for a stereo file. FULL = as decoded.
   (2) BUDGET: decoded bytes are counted (SNDQ.bytes); over SNDQ.budget (touch 48 MB, LOW 24 MB, desktop 192 MB) the least-recently-used sounds idle for
       SNDQ.idle s are EVICTED (their buffer dropped). The raw mp3 is dropped once decoded; an evicted sound is re-fetched (the HTTP cache) and decoded again
       on its next use (that one play is silent, as a first play always was).
   (3) The warm-up / unlock decode only the HOT set (sndHot: the core SFX sets), not every voice / extra file.
   Perf AUDIO line: pcm MB / budget, evictions, refetches. */
/* (1433) PHONE = any of: a coarse pointer (00 MEMSAFE.touch), touch points, a phone / tablet UA (iPhone, iPad, iPod, Android, Mobile) or iPadOS's desktop UA
   with touch -- MEMSAFE.touch alone missed an emulated iPhone (UA + viewport, no touch flag): LITE stayed off there (127 MB). */
const SNDPHONE = (() => { try { const ua = navigator.userAgent || ''; return !!(MEMSAFE.touch || navigator.maxTouchPoints > 0 || /iPhone|iPad|iPod|Android|Mobile/i.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document)); } catch (e) { return !!MEMSAFE.touch; } })();
/* (2015, Colin: "a THUNDER-like BOOM fires the moment I tap when jacking into the hub") A SOUND STARTED ON A LOCKED CONTEXT DOES NOT PLAY -- IT WAITS: every
   one-shot started before the first tap (a storm strike's thunder 'boom' at .36x, a blast, a pickup) was banked on the suspended clock and they ALL went off
   together the instant the tap unlocked audio. LATEQ: sfxSet / sfxPick drop a one-shot while the context is not running (except inside a real gesture's
   first .7 s, so a tap's own click still sounds as it did). Perf AUDIO: LOCKED SOUNDS DROP / OLD (santa.lateq). */
const LATEQ = { on: (() => { try { return localStorage.getItem('santa.lateq') !== 'OLD'; } catch (e) { return true; } })(), n: 0, last: '' };
function lateqGrace() { try { return performance.now() - (FTU.gT || -1e9) < 700; } catch (e) { return false; } }
/* (2015) THUNDER ON ARRIVAL: OFF (default) = no thunder for THUNA.quiet s after the page loads AND after its audio first runs (10b asks thunderOk()) */
const THUNA = { on: (() => { try { return localStorage.getItem('santa.thunarr') === 'ON'; } catch (e) { return false; } })(), quiet: 8, run0: 0, held: 0 };
setInterval(() => { if (!THUNA.run0 && AC && AC.state === 'running') THUNA.run0 = performance.now(); }, 100);
function thunderOk() { if (THUNA.on) return true; const now = performance.now(), ok = now > THUNA.quiet * 1000 && THUNA.run0 && now - THUNA.run0 > THUNA.quiet * 1000; if (!ok) THUNA.held++; return ok; }
/* (2015, Colin's new direction: "warehouse lifts, heavy machinery, electric motors, conveyor belts ... when you pull a lever and the big lift makes this
   noise") THE MECHANICAL KIT -- named cues any worker can call: SFX.mech.liftUp(dur) / liftDown(dur) (motor whine + the end CLUNK; dur = when the platform
   stops: a short move starts the file later so the clunk lands on the stop, pitch kept), .whine(vol) (the lift motor without its clunk, for the swap beam),
   .convStart() / .convStop() / .convLoop(on, vol) (a seamless belt loop, one voice), .lever() (lever + relay clunk), .servo() (3 robot-arm moves, never twice
   running). Files: audio/mech_* (tools/sfx_real.py mech, CC0). Perf AUDIO: MECH LIFT / MECH CONVEYOR / MECH LEVER / MECH SERVO, each ON / OFF (santa.mech.*). */
const MECH = { stop: 2.25, len: 2.8, g: {}, n: 0, last: '', loop: null, sv: -1 };
for (const k of ['lift', 'conv', 'lever', 'servo']) MECH.g[k] = (() => { try { return localStorage.getItem('santa.mech.' + k) !== 'OFF'; } catch (e) { return true; } })();
function mechOne(nm, vol, off = 0, dur = 0, rate = 1) { if (!AC || AC.state !== 'running') return null; const b = sndGet(nm); if (!b) return null; const g = AC.createGain(), s = AC.createBufferSource(), t = AC.currentTime;
  g.gain.value = vol; g.connect(OUT()); s.buffer = b; s.playbackRate.value = rate; s.connect(g); s.onended = () => { try { g.disconnect(); } catch (e) {} };
  if (off > 0) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .08); } if (dur > 0) { g.gain.setValueAtTime(vol, t + dur - .15); g.gain.linearRampToValueAtTime(0, t + dur); s.start(t, off); s.stop(t + dur + .02); } else s.start(t, off);
  MECH.n++; MECH.last = nm; return s; }
function mechLift(up, dur = MECH.stop, vol = .6) { if (!MECH.g.lift) return null; return mechOne(up ? 'mech_lift_up' : 'mech_lift_down', vol, Math.max(0, MECH.stop - Math.max(.3, dur))); }
const SFX = window.SFX = window.SFX || {};
SFX.mech = { liftUp: (dur, vol) => mechLift(true, dur, vol), liftDown: (dur, vol) => mechLift(false, dur, vol),
  whine: (vol = .35) => MECH.g.lift ? mechOne('mech_lift_up', vol, .15, 1.9, 1.05) : null,
  convStart: (vol = .55) => MECH.g.conv ? mechOne('mech_conv_start', vol) : null, convStop: (vol = .55) => { SFX.mech.convLoop(false); return MECH.g.conv ? mechOne('mech_conv_stop', vol) : null; },
  convLoop: (on, vol = .4) => { const L = MECH.loop; if (!on || !MECH.g.conv) { if (L && AC) { try { L.g.gain.setTargetAtTime(0, AC.currentTime, .08); L.s.stop(AC.currentTime + .5); } catch (e) {} MECH.loop = null; } return null; }
    if (L) { try { L.g.gain.setTargetAtTime(vol, AC.currentTime, .1); } catch (e) {} return L; } if (!AC || AC.state !== 'running') return null; const b = sndGet('mech_conv_loop'); if (!b) return null;
    const g = AC.createGain(), s = AC.createBufferSource(); g.gain.value = 0; g.gain.setTargetAtTime(vol, AC.currentTime, .1); g.connect(OUT()); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = b.duration - .1; s.connect(g); s.start(0, .1); return (MECH.loop = { s, g }); },
  lever: (vol = .7) => MECH.g.lever ? mechOne('mech_lever', vol) : null,
  servo: (vol = .45) => { if (!MECH.g.servo) return null; let i = Math.floor(Math.random() * 3); if (i === MECH.sv) i = (i + 1) % 3; MECH.sv = i; return mechOne('mech_servo_' + (i + 1), vol, 0, 0, .95 + Math.random() * .1); } };
const SNDQ = { q: [], live: 0, max: 3, ok: 0, fail: 0, tries: 3, wait: 2, n: {}, bytes: 0, b: {}, use: {}, ev: 0, refetch: 0, gone: {}, idle: 30, phone: SNDPHONE,
  lite: (() => { try { const v = localStorage.getItem('santa.sfxq'); if (v) return v !== 'FULL'; } catch (e) {} return !!(SNDPHONE || MEMSAFE.low); })(), rate: 22050,
  budget: (MEMSAFE.low ? 24 : SNDPHONE ? 48 : 192) * 1048576 };
function sndHot() { return AUDM.lean ? Object.values(SNDS).flat() : Object.keys(SNDRAW).filter(n => !jxaIs(SNDRAW[n])); } /* (1475) a .jxa is never bulk-decoded: it is built on its first play */ /* CLASSIC: everything that arrived, as 1426 */
function sndShrink(d, cb0) { let fin = false; const cb = b => { if (fin) return; fin = true; cb0(b); }; /* (1438) once only + a TIMEOUT: an offline render that never finishes (iOS under memory pressure) falls back to the full buffer */
  if (!AUDM.lean || !SNDQ.lite || (d.numberOfChannels === 1 && d.sampleRate <= SNDQ.rate * 1.05)) return cb(d); setTimeout(() => { if (!fin) { SNDQ.shrinkTo = (SNDQ.shrinkTo || 0) + 1; cb(d); } }, 1500);
  try { const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, len = Math.max(1, Math.ceil(d.duration * SNDQ.rate)), oc = new OC(1, len, SNDQ.rate), s = oc.createBufferSource(); s.buffer = d; s.connect(oc.destination); s.start(0);
    const r = oc.startRendering(); const ok = b => cb(b && b.length ? b : d); if (r && r.then) r.then(ok).catch(() => cb(d)); else oc.oncomplete = e => ok(e.renderedBuffer); } catch (e) { cb(d); } }
function sndKeep(n, d) { if (SND[n]) SNDQ.bytes -= SNDQ.b[n] || 0; SND[n] = d; SNDQ.b[n] = d.length * d.numberOfChannels * 4; SNDQ.bytes += SNDQ.b[n]; SNDQ.use[n] = performance.now(); delete SNDQ.gone[n]; }
/* (1437, his 'the ANNOUNCER is gone everywhere') VOICE LINES ARE NEVER EVICTED: the announcer + the current hero's lines each play rarely (minutes apart), so the LRU
   dropped every one before its next play -- and an evicted sound's next play is silent: every announcer call was. AUDIO LEAN (AUDL) already keeps voice to the
   announcer + the current hero; the budget only trims SFX. */
function sndPinned(n) { return /^(vo|vop|vo_audition)\//.test(n) || /(^|\/)(ann_|vo_an_)/.test(n); }
function sndEvict() { if (!AUDM.lean || SNDQ.bytes <= SNDQ.budget) return; const now = performance.now(), L = Object.keys(SND).filter(n => SND[n] && !sndPinned(n) && now - (SNDQ.use[n] || 0) > SNDQ.idle * 1000).sort((a, b) => (SNDQ.use[a] || 0) - (SNDQ.use[b] || 0));
  for (const n of L) { if (SNDQ.bytes <= SNDQ.budget * .85) break; SNDQ.bytes -= SNDQ.b[n] || 0; delete SND[n]; delete SNDQ.b[n]; SNDQ.gone[n] = 1; SNDQ.ev++; } }
setInterval(sndEvict, 2000);
/* (1437) ANNOUNCER CHECK: 8 s after play starts (and again every 20 s while some are missing) every announcer clip the game calls (VO.ann's ann_* + vo_an_choose)
   must be decoded; a missing one is requested again (raw -> decode, or re-fetched). ANNCHK.miss / .ok on the perf AUDIO line. */
/* (1438, his live 1437: select-screen sounds fine, then IN THE GAME no sound at all -- the recurring one) THE PLAY HEALTH TICK: 2 s after play starts and every 5 s
   in play: (1) the context must be 'running' (else resume; still not on the next tick -> audioRestart, at most AUDHEAL.max per session); (2) the master gain > 0
   (else restored, whatever muted it); (3) the SFX asked for since the last tick must have HAD buffers (SFXH hit / miss): all misses -> the hot set is requested
   again, and if the decode queue made no progress -> its slots are freed. Every action is logged on the perf AUDIO line ('heal: ...'). */
const SFXH = { hit: 0, miss: 0, lastMiss: '' };
const AUDHEAL = { t: 0, why: '', n: 0, restarts: 0, max: 3, bad: 0, h0: 0, m0: 0, ok0: 0 };
function audHeal() { const acts = []; try {
    if (!AC) { audio(); acts.push('no ctx -> created'); }
    if (AC && AC.state !== 'running') { if (AUDHEAL.bad && AUDHEAL.restarts < AUDHEAL.max) { AUDHEAL.restarts++; acts.push('ctx ' + AC.state + ' twice -> restart'); audioRestart(); AUDHEAL.bad = 0; }
      else { AUDHEAL.bad = 1; acts.push('ctx ' + AC.state + ' -> resumed'); try { audioSessionPlay(); const r = AC.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } } else AUDHEAL.bad = 0;
    if (MASTER && VOL > 0 && MASTER.gain.value < .001 && !(typeof PLOAD !== 'undefined' && PLOAD.mute && AUDCHK.muteT && performance.now() - AUDCHK.muteT < 4000)) { MASTER.gain.value = VOL; acts.push('master 0 -> restored'); }
    const hit = SFXH.hit - AUDHEAL.h0, miss = SFXH.miss - AUDHEAL.m0; AUDHEAL.h0 = SFXH.hit; AUDHEAL.m0 = SFXH.miss;
    if (miss >= 4 && hit === 0) { const stalled = SNDQ.ok === AUDHEAL.ok0 && (SNDQ.live > 0 || SNDQ.q.length); if (stalled) { SNDQ.live = 0; acts.push('decode queue stalled -> freed'); }
      for (const n of sndHot()) if (!SND[n]) sndGet(n); acts.push(miss + ' sfx had no buffer (' + SFXH.lastMiss + ') -> hot set re-requested'); }
    AUDHEAL.ok0 = SNDQ.ok;
    /* (1445) the graph, end to end -- see AGT */
    if (typeof IMPMUTE !== 'undefined' && IMPMUTE) { IMPMUTE = 0; acts.push('IMPMUTE stuck on (every sfxSet silenced) -> cleared'); }   /* set + cleared in one call: on at a tick = stuck */
    const w = performance.now(); if (AC && AGT.ct0 >= 0 && w - AGT.w0 > 500) AGT.adv = (AC.currentTime - AGT.ct0) / ((w - AGT.w0) / 1000); AGT.ct0 = AC ? AC.currentTime : -1; AGT.w0 = w;
    AGT.pkL = AGT.pk; AGT.stL = AGT.st; AGT.pk = 0; AGT.st = 0; AGT.mOk = AGT.mWas && MASTER && MASTER.gain.value >= .001 && !(typeof PLOAD !== 'undefined' && PLOAD.mute); AGT.mWas = MASTER && MASTER.gain.value >= .001 && !(typeof PLOAD !== 'undefined' && PLOAD.mute);   /* a window counts only if the master was up at both ends */
    if (AC && AC.state === 'running' && AGT.adv < .2) { if (AUDHEAL.restarts < AUDHEAL.max) { AUDHEAL.restarts++; acts.push('ctx running but its clock stood still (x' + AGT.adv.toFixed(2) + ') -> restart'); audioRestart(); AGT.ct0 = -1; } else acts.push('ctx clock stood still (restarts used up)'); }
    else if (AC && MASTER && VOL > 0 && !(typeof PLOAD !== 'undefined' && PLOAD.mute)) { const m = agChain(MASTER); AGT.mchain = m.s;
      if (m.bad) { acts.push('master path broken (' + m.s + ') -> rebuilt'); agRebuild(); AGT.mchain = agChain(MASTER).s; AGT.fixed = 'rebuilt'; }
      else if (AGT.stL >= 3 && AGT.pkL < 1e-5 && AGT.m && MASTER.gain.value >= .001 && AGT.mOk) { AUDHEAL.mute = (AUDHEAL.mute || 0) + 1; const act = AUDHEAL.mute === 2 ? ' -> rebuilt' : AUDHEAL.mute === 3 && AUDHEAL.restarts < AUDHEAL.max ? ' -> restart' : '';
        acts.push(AGT.stL + ' sfx started, NO signal at the output x' + AUDHEAL.mute + ' (' + AGT.chain + ')' + act);   /* acted on only when it holds two windows running */
        if (AUDHEAL.mute === 2) agRebuild(); else if (act && AUDHEAL.mute === 3) { AUDHEAL.restarts++; audioRestart(); AGT.ct0 = -1; } }
      else if (AGT.pkL >= 1e-5) AUDHEAL.mute = 0; }
    if (AGT.bad && AGT.badS) acts.push('last sfx path: ' + AGT.badS); AGT.badS = '';
  } catch (e) { acts.push('err ' + (e && e.message)); }
  if (acts.length) { AUDHEAL.n++; AUDHEAL.why = acts.join(', '); console.warn('[audio heal]', AUDHEAL.why); } }
/* (1445) CLASSIC's play tick: the same checks as audHeal, READ ONLY -- what it sees goes on the perf AUDIO line ('seen: ...'), nothing is touched */
function audLook() { const acts = []; try {
    if (!AC) acts.push('no ctx'); else if (AC.state !== 'running') acts.push('ctx ' + AC.state);
    if (MASTER && MASTER.gain.value < .001) acts.push('master 0' + (typeof PLOAD !== 'undefined' && PLOAD.mute ? ' (preload mute on)' : ''));
    const hit = SFXH.hit - AUDHEAL.h0, miss = SFXH.miss - AUDHEAL.m0; AUDHEAL.h0 = SFXH.hit; AUDHEAL.m0 = SFXH.miss; if (miss >= 4 && hit === 0) acts.push(miss + ' sfx had no buffer (' + SFXH.lastMiss + ')');
    if (typeof IMPMUTE !== 'undefined' && IMPMUTE) acts.push('IMPMUTE stuck on');
    const w = performance.now(); if (AC && AGT.ct0 >= 0 && w - AGT.w0 > 500) AGT.adv = (AC.currentTime - AGT.ct0) / ((w - AGT.w0) / 1000); AGT.ct0 = AC ? AC.currentTime : -1; AGT.w0 = w;
    AGT.pkL = AGT.pk; AGT.stL = AGT.st; AGT.pk = 0; AGT.st = 0; const up = MASTER && MASTER.gain.value >= .001 && !(typeof PLOAD !== 'undefined' && PLOAD.mute); AGT.mOk = AGT.mWas && up; AGT.mWas = up;
    if (AC && AC.state === 'running' && AGT.adv < .2) acts.push('ctx clock stood still (x' + AGT.adv.toFixed(2) + ')');
    if (MASTER) { const m = agChain(MASTER); AGT.mchain = m.s; if (m.bad) acts.push('master path broken (' + m.s + ')'); }
    if (AGT.stL >= 3 && AGT.pkL < 1e-5 && AGT.m && AGT.mOk) acts.push(AGT.stL + ' sfx started, NO signal at the output (' + AGT.chain + ')');
    if (AGT.bad && AGT.badS) acts.push('last sfx path: ' + AGT.badS); AGT.badS = '';
  } catch (e) { acts.push('err ' + (e && e.message)); }
  if (acts.length) { AUDHEAL.n++; AUDHEAL.why = 'seen: ' + acts.join(', '); console.warn('[audio look]', AUDHEAL.why); } else if (/^seen/.test(AUDHEAL.why)) AUDHEAL.why = 'ok now (earlier ' + AUDHEAL.why.slice(6, 60) + ')'; }
setInterval(() => { try { if (typeof selecting === 'undefined' || selecting) { AUDHEAL.t = 0; return; } AUDHEAL.t += 1; if (AUDHEAL.t === 2 || (AUDHEAL.t > 2 && (AUDHEAL.t - 2) % 5 === 0)) (AUDM.lean ? audHeal() : audLook()); } catch (e) {} }, 1000);
setInterval(() => { try { if (!AG.an || !AC || AC.state !== 'running' || typeof selecting === 'undefined' || selecting) return;
    if (!AGT.m || AGT.m.context !== AC || AGT.mOf !== AG.an) { AGT.m = AC.createAnalyser(); AGT.m.fftSize = 32768; AGT.mb = new Float32Array(AGT.m.fftSize); AG.an.connect(AGT.m); AGT.mOf = AG.an; }
    AGT.m.getFloatTimeDomainData(AGT.mb); let m = 0; const b = AGT.mb; for (let i = 0; i < b.length; i += 3) { const v = b[i] < 0 ? -b[i] : b[i]; if (v > m) m = v; } if (m > AGT.pk) AGT.pk = m; } catch (e) {} }, 400);
/* (1445) the output meter: its own tap off the analyser, a 32768-sample window (~0.7 s) read every 0.4 s, so no sound slips between two reads */
function agLine() { let ses = '-'; try { ses = navigator.audioSession ? navigator.audioSession.type : 'n/a'; } catch (e) {}
  return (AUDM.lean ? 'LEAN' : 'CLASSIC') + ' | chain ' + (AGT.chain || '(no sfx yet)') + (AGT.badN ? ' (!x' + AGT.badN + ')' : '') + ' | master ' + (AGT.mchain || (MASTER ? agChain(MASTER).s : 'none')) + ' | out pk ' + (AGT.pkL === undefined ? '-' : AGT.pkL.toFixed(3)) + ' / ' + (AGT.stL || 0) + ' sfx | clock x' + AGT.adv.toFixed(2) + ' | sess ' + ses + ' | IMPMUTE ' + (typeof IMPMUTE !== 'undefined' ? IMPMUTE : '-') + ' | drop ' + AG.drop + ' live ' + AG.live + (typeof MUSIC !== 'undefined' && MUSIC.g ? ' | music g ' + (+MUSIC.g.gain.value.toFixed(2)) : '') + (typeof AUDR !== 'undefined' && AUDR.why ? ' | restore: ' + AUDR.why : '') + ' | jxa ' + JXA.n + (SNDT.pre ? ' (loader ' + SNDT.pre + ' in ' + SNDT.ms + ' ms)' : '') + (SNDT.deferred ? ' title-deferred ' + SNDT.deferred : '') + (sndSafe() ? ' SAFE BOOT' : '') + ' built ' + (JXA.bytes / 1e6).toFixed(1) + ' MB ' + Math.round(JXA.ms) + ' ms' + (JXA.fail ? ' FAIL ' + JXA.fail + ' ' + JXA.err : '') + ' | decoded ' + (SNDQ.bytes / 1e6).toFixed(1) + ' MB'; }
const ANNCHK = { ok: 0, n: 0, miss: [], t: 0, runs: 0 };
function annCheck() { try { const ids = voIds('ann').concat(['vo_an_choose']); ANNCHK.miss = []; let ok = 0;
    for (const id of ids) { const n = voPath(id); if (SND[n] || jxaIs(SNDRAW[n])) { ok++; continue; } ANNCHK.miss.push(id); if (SNDRAW[n]) sndGet(n); else if (!(n in SNDQ.n)) { SNDQ.n[n] = 0; sndFetch(n).then(r => r.ok ? r.arrayBuffer() : null).then(b => { delete SNDQ.n[n]; if (b) { SNDRAW[n] = b; sndGet(n); } }).catch(() => { delete SNDQ.n[n]; }); } }
    ANNCHK.ok = ok; ANNCHK.n = ids.length; ANNCHK.runs++; if (ANNCHK.miss.length) console.warn('[audio] announcer clips missing, re-requested:', ANNCHK.miss.join(' ')); } catch (e) {} }
setInterval(() => { try { if (typeof selecting === 'undefined' || selecting || !AC) { ANNCHK.t = 0; return; } ANNCHK.t += 2; if (ANNCHK.t === 8 || (ANNCHK.t > 8 && ANNCHK.miss.length && ANNCHK.t % 20 === 8)) annCheck(); } catch (e) {} }, 2000);
function sndPump() { while (SNDQ.live < SNDQ.max && SNDQ.q.length && AC) { const n = SNDQ.q.shift(), b = SNDRAW[n]; if (!b || SND[n]) { delete SNDQ.n[n]; continue; } if (jxaIs(b)) { delete SNDQ.n[n]; sndGet(n); continue; } SNDQ.live++; let cp; try { cp = b.slice(0); } catch (e) { cp = b; }
    let fin = false; const done = ok => { if (fin) return; fin = true; SNDQ.live--; if (ok) { SNDQ.ok++; SNDRAW[n] = null; delete SNDQ.n[n]; } else { SNDQ.fail++; const t = (SNDQ.n[n] = (SNDQ.n[n] || 0) + 1); if (t < SNDQ.tries) setTimeout(() => { SNDQ.q.push(n); sndPump(); }, SNDQ.wait * 1000 * t); else delete SNDQ.n[n]; } sndPump(); };
    if (AUDM.lean) setTimeout(() => { if (!fin) { SNDQ.stuck = (SNDQ.stuck || 0) + 1; done(false); } }, 6000); /* (1438) a decode that never calls back frees its slot: the queue never stalls */
    try { const r = AC.decodeAudioData(cp, d => { if (fin) return; sndShrink(d, s => { sndKeep(n, s); done(true); }); }, () => done(false)); if (r && r.catch) r.catch(() => {}); } catch (e) { done(false); } } }
function sndGet(n) {
  if (SND[n]) { SNDQ.use[n] = performance.now(); return SND[n]; } if (!AC) return SND[n];
  if (!SNDRAW[n]) { if (SNDQ.gone[n] && !(n in SNDQ.n)) { SNDQ.n[n] = 0; SNDQ.refetch++; sndFetch(n).then(r => r.arrayBuffer()).then(b => { SNDRAW[n] = b; delete SNDQ.n[n]; sndGet(n); }).catch(() => { delete SNDQ.n[n]; }); } return null; }
  if (jxaIs(SNDRAW[n])) { try { sndKeep(n, jxaBuf(SNDRAW[n])); SNDQ.ok++; } catch (e) { JXA.fail++; JXA.err = e && e.message; } SNDRAW[n] = null; delete SNDQ.n[n]; return SND[n] || null; } /* (1475) JXA: built now, kept */
  if (!(n in SNDQ.n)) { SNDQ.n[n] = 0; SNDQ.q.push(n); sndPump(); } return null;
}
// play one of a set (never the same one twice running), a little pitch variety; false if none is decoded yet
const SLAST = {};
// THE RATTLE (build 834, his: "that snake rattle... a weird MAGNET RATTLE thing... every single time you start the level, and then pretty often, like when
// you get a power-up"). MEASURED (a headless boot logging every buffer start): (1) at level start a flyer's bomb shatters the giant robot's plating and
// every falling plate played the stone-knock set on each bounce, UNTHROTTLED -- ~30 knocks in ~4 s = a clatter of smooth stones; (2) every power-up
// played 'powerup' = k_powerup, itself 18 clicks ~72 ms apart (a rattle). RATTLE.on (AUDIO > RATTLE SOUNDS: NEW / OLD, santa.rattle): NEW = the power-up
// is pu_chime (a clean synth chime) and a landing plate is one soft synth 'tok' (sfxDebris: one per RATTLE.gap s, distance falloff). OLD = as before.
const RATTLE = { on: (() => { try { return localStorage.getItem('santa.rattle') !== '0'; } catch (e) { return true; } })(), gap: .18, far: 35, t: -9 };
function sfxDebris(p) { if (!RATTLE.on) { sfxThud(); return; } if (!AC) return; const now = AC.currentTime; if (now - RATTLE.t < RATTLE.gap) return;
  let k = 1; if (p) { const P = player.pos, d = Math.hypot(p.x - P.x, p.y - P.y, p.z - P.z); if (!(d < RATTLE.far)) return; k = 1 - d / RATTLE.far; k *= k; }
  RATTLE.t = now; if (SFXW.fall && p && p.distanceTo) sfxSet('deb_tok', .35, .9, 1.1, p); else sfxSet('deb_tok', .35 * (.25 + .75 * k), .9, 1.1); }   /* (2032) local hearing */
/* (2032, Colin: "so much noise going off all the time" -- you should mostly hear what is NEAR you) LOCAL HEARING for WORLD sounds: sfxSet(set, vol, r0, r1, at,
   big) -- at = the world point it comes from (omitted = a UI / her-own sound: untouched). SFX FALLOFF: full within SFXW.near m, fading (squared) to silence
   at SFXW.far m (big = explosions / boss hits: SFXW.farBig m). SFX VOICE CAP: at most SFXW.same copies of one set and SFXW.total world sounds at once; a new
   one quieter than all of them is dropped, else the quietest playing one is cut (a 30 ms fade). Perf AUDIO: SFX FALLOFF ON / OFF, SFX VOICE CAP ON / OFF. */
const SFXW = { fall: (() => { try { return localStorage.getItem('santa.sfxfall') !== 'OFF'; } catch (e) { return true; } })(), cap: (() => { try { return localStorage.getItem('santa.sfxcap') !== 'OFF'; } catch (e) { return true; } })(),
  near: 8, far: 30, farBig: 60, same: 3, total: 12, live: [], fellN: 0, capN: 0, played: 0 };
function sfxFall(at, big) { if (!SFXW.fall || !at || typeof player === 'undefined' || !player) return 1; const d = at.distanceTo(player.pos), far = big ? SFXW.farBig : SFXW.far; if (d <= SFXW.near) return 1; if (d >= far) return 0; const k = (far - d) / (far - SFXW.near); return k * k; }
function sfxCapRoom(set, vol) { if (!SFXW.cap) return true; const now = AC.currentTime, L = SFXW.live = SFXW.live.filter(v => v.end > now); const same = L.filter(v => v.set === set);
  const cut = pool => { let q = pool[0]; for (const v of pool) if (v.vol < q.vol) q = v; if (q.vol >= vol) return false; try { q.g.gain.setTargetAtTime(0, now, .01); q.src.stop(now + .05); } catch (e) {} q.end = 0; SFXW.live = SFXW.live.filter(v => v !== q); return true; };
  if (same.length >= SFXW.same && !cut(same)) return false; if (SFXW.live.length >= SFXW.total && !cut(SFXW.live)) return false; return true; }
function sfxSet(set, vol, r0 = .94, r1 = 1.06, at = null, big = false) { if (IMPMUTE || sndLoaderQuiet()) return null; if (at) { const k = sfxFall(at, big); if (k <= .01) { SFXW.fellN++; return false; } vol *= k; } /* (1692) nothing under the play loader: its cover hides the cause (thunder, robots, the warm-up) */ if (set === 'powerup') { try { sfxVoicePickup(); } catch (e) {} try { if (typeof hbEvent === 'function') hbEvent('pickup'); } catch (e) {} } /* (870) the hero's pickup line (BRUTE / ROBOT) */ if (set === 'powerup' && RATTLE.on && SNDS.pu_chime) set = 'pu_chime'; if (set === 'pu_chime' && REAL.pickup) set = 'pu_bell'; /* (1808) the real bells */ /* (build 834) the rattle fix */ /* (pistol types, 05g) */
  if (!AC) return false; if (LATEQ.on && AC.state !== 'running' && !lateqGrace()) { LATEQ.n++; LATEQ.last = set; return false; } /* (2015) a locked context never banks a one-shot to blast on the unlock */ const L = SNDS[set]; if (!L || !L.length) return false; /* an unknown set name plays nothing, never throws */ let i = Math.floor(Math.random() * L.length); if (i === SLAST[set]) i = (i + 1) % L.length; SLAST[set] = i;
  let buf = sndGet(L[i]); for (let k = 1; !buf && k < L.length; k++) buf = sndGet(L[(i + k) % L.length]); if (!buf) { SFXH.miss++; SFXH.lastMiss = set; return false; } SFXH.hit++;
  if (at && !sfxCapRoom(set, vol)) { SFXW.capN++; return false; }
  const gn = AC.createGain(); gn.gain.value = vol; gn.connect(OUT()); const src = AC.createBufferSource(); src.buffer = buf; src.playbackRate.value = rand(r0, r1); src.connect(gn); if (at) { SFXW.played++; SFXW.live.push({ set, vol, src, g: gn, end: AC.currentTime + buf.duration / src.playbackRate.value }); } src.start(); return true;
}
// (build 834) sfxSure: like sfxSet, but if nothing of the set is decoded yet (the very first tap: the AudioContext was just made), it waits for the
// decode and plays then (up to 1.5 s) -- the START tap used to be silent because its sound was not decoded on the tap that unlocked audio
function sfxSure(set, vol, r0, r1) { if (sfxSet(set, vol, r0, r1)) return; const t0 = performance.now(); const iv = setInterval(() => { for (const n of SNDS[set]) sndGet(n);
  if (sfxSet(set, vol, r0, r1) || performance.now() - t0 > 1500) clearInterval(iv); }, 40); }
// SWORD IMPACTS (build 326): sfxImpact(material, big) -- 'stone' | 'metal' | 'rubble' | 'robot' | 'flesh' | 'wood'; big = a kill / a finisher / a block
// that breaks through: the COLLAPSE / WRECK layer goes on top. Pitch + volume wander per hit, never the same file twice running (sfxSet). SWSND.on is the
// perf panel's A/B (SWORD SOUND NEW / OLD), remembered on the phone (santa.swsnd).
const SWSND = { on: (() => { try { return localStorage.getItem('santa.swsnd') !== '0'; } catch (e) { return true; } })(), last: {},
  mat: { stone: ['sw_stone', .95, .8, 1.0, 'sw_break_stone'], metal: ['sw_metal', .85, .85, 1.08, 'sw_break_metal'], rubble: ['sw_rubble', .9, .85, 1.05, 'sw_break_stone'],
    robot: ['sw_robot', .9, .85, 1.05, 'sw_break_metal'], flesh: ['sw_flesh', .85, .85, 1.05, null], wood: ['sw_flesh', .75, .7, .85, 'sw_break_stone'] } };
function sfxImpact(mat, big, k = 1) { if (!AC) return false; const M = SWSND.mat[mat] || SWSND.mat.stone, now = AC.currentTime;
  if (now - (SWSND.last[mat] || -1) < .06) return true; SWSND.last[mat] = now;   /* one per material per 60 ms: a sweep through six blocks is ONE smash */
  const v = M[1] * k * rand(.85, 1), lo = big ? M[2] * .9 : M[2], ok = sfxSet(M[0], v, lo, M[3]);
  if (big && M[4]) sfxSet(M[4], .8 * k * rand(.85, 1), .85, 1.02);
  return ok; }
// a recorded LOOP (build 331): a looping source through `chain` (a node it connects into); null until its file decodes (the caller tries again next frame).
// loopStart / loopEnd skip the mp3's encoder padding at both ends, so it repeats without a click.
function sndLoop(name, chain) { if (!AC || sndLoadHold()) return null; /* (1675) no loop starts under the play loader */ const buf = sndGet(SNDS[name][0]); if (!buf) return null; const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
  src.loopStart = .05; src.loopEnd = buf.duration - .05; src.connect(chain); src.start(0, .05); return src; }
// one recorded beep at a pitch (was a square-wave blip): f is the old oscillator's Hz, mapped onto the beep's playback rate
function sfxBeep(f, vol) { if (!AC) return; const buf = sndGet(SNDS.beep[0]); if (!buf) return; const g = AC.createGain(); g.gain.value = vol * 4; g.connect(OUT());
  const src = AC.createBufferSource(); src.buffer = buf; src.playbackRate.value = clamp(f / 900, .35, 2.2); src.connect(g); src.start(); }
// BULLET IMPACTS (build 334): sfxBullet(material, distance) -- 'rock' | 'metal' | 'wood' | 'glass' | 'ground' (the SURFACE TAG, 09 cellSurf / bulletHit).
// Distance falls off (squared, silent past BHSND.far); a VOICE CAP keeps the auto rifle from stacking a wall of chips: at most BHSND.cap impacts sound
// at once, and one per material per BHSND.gap s. Metal rings a RICOCHET now and then.
const BHSND = { far: 45, cap: 4, gap: .045, rico: .22, live: 0, last: {},
  set: { rock: ['bh_stone', .75, .9, 1.12], metal: ['bh_metal', .6, .9, 1.15], wood: ['bh_wood', .7, .9, 1.12], glass: ['imp_glass', .45, .95, 1.2], ground: ['bh_dirt', .6, .9, 1.12] } };
function sfxBullet(mat, d) { if (!AC || IMPMUTE || sndLoaderQuiet()) return; const S = BHSND.set[mat] || BHSND.set.rock, k = clamp(1 - d / BHSND.far, 0, 1), v = S[1] * (.15 + .85 * k * k); if (k <= 0) return;
  const now = AC.currentTime; if (BHSND.live >= BHSND.cap || now - (BHSND.last[mat] || -1) < BHSND.gap) return; BHSND.last[mat] = now;
  const play = (set, vol, r0, r1) => { const L = SNDS[set]; let i = Math.floor(Math.random() * L.length); if (i === SLAST[set]) i = (i + 1) % L.length; SLAST[set] = i; const buf = sndGet(L[i]); if (!buf) return;
    const g = AC.createGain(); g.gain.value = vol * rand(.8, 1); g.connect(OUT()); const src = AC.createBufferSource(); src.buffer = buf; src.playbackRate.value = rand(r0, r1); src.connect(g);
    BHSND.live++; src.onended = () => { BHSND.live--; g.disconnect(); }; src.start(); };
  if (mat === 'metal' && Math.random() < BHSND.rico) play('bh_rico', v * .9, .9, 1.15); else play(S[0], v, S[2], S[3]); }
// SATISFYING PICKUPS (build 375). sfxPick: one of a set with a little STEREO WIDTH (a random pan, never twice the same file running).
function sfxPick(set, vol, r0 = 1, r1 = r0, pan = .2) { if (!AC) return false; if (LATEQ.on && AC.state !== 'running' && !lateqGrace()) { LATEQ.n++; LATEQ.last = set; return false; } const L = SNDS[set]; let i = Math.floor(Math.random() * L.length); if (i === SLAST[set] && L.length > 1) i = (i + 1) % L.length; SLAST[set] = i;
  const buf = sndGet(L[i]); if (!buf) return false; const g = AC.createGain(); g.gain.value = vol; let out = g;
  if (AC.createStereoPanner) { const P = AC.createStereoPanner(); P.pan.value = rand(-pan, pan); g.connect(P); out = P; } out.connect(OUT());
  const src = AC.createBufferSource(); src.buffer = buf; src.playbackRate.value = rand(r0, r1); src.connect(g); src.start(); return true; }
// GUN EQUIP: each gun its own handling -- the pistol's SLIDE RACK, the rifle's MAG + CHARGING HANDLE, the launchers a PROPANE TANK clunk + hiss + latch
const EQSND = { pistol: 'eq_pistol', dual: 'eq_pistol', uzi: 'eq_pistol', arc: 'eq_pistol', rifle: 'eq_rifle', rifle_auto: 'eq_rifle', mg: 'eq_heavy', shotgun: 'eq_rifle', rpg: 'eq_heavy', homing: 'eq_heavy', grenade: 'am', last: '', t: -9 };
function sfxEquip(w) { if (!AC) return; const set = EQSND[w]; if (!set) return; const now = AC.currentTime; if (w === EQSND.last && now - EQSND.t < .6) return; EQSND.last = w; EQSND.t = now; /* a pickup that swaps in racks ONCE */
  sfxPick(set, set === 'eq_heavy' ? .85 : .75, w === 'dual' ? 1.06 : w === 'rifle_auto' ? 1.05 : w === 'homing' ? 1.04 : .97, w === 'dual' ? 1.1 : w === 'rifle_auto' ? 1.09 : w === 'homing' ? 1.08 : 1.02); }
function sfxAmmo() { sfxPick('am', .75, .96, 1.06); }
// VOLTS / POWER: the coin CLIMBS a major-pentatonic ladder while they keep coming (resets ~1.5 s after the last) -- the slot-machine payout feel
const VLAD = { n: 0, t: -9, steps: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], reset: 1.5 };
// (build 389) NEW = the CASINO PAYOUT (VOLT SOUND on the perf panel; OLD = the 376 coin ping): each volt a coin clink + a bell CHING, still climbing the
// ladder; every 5th in a chain (and a big pickup: sfxVolt(k, true)) the PAYOUT on top -- coins spill, the drawer clunks, the bell rings twice; and when a chain
// of 6+ ends, a KA-CHING tally. Wide stereo, variants, a little jitter.
const VSND = { on: (() => { try { return localStorage.getItem('santa.vsnd') !== '0'; } catch (e) { return true; } })(), every: 5, tallyAt: 6, tid: 0 };
function sfxVolt(k = 1, big = false) { if (!AC) return; const now = AC.currentTime; if (now - VLAD.t > VLAD.reset) VLAD.n = 0; else if (now - VLAD.t < .035) return; VLAD.t = now;
  const st = VLAD.steps[Math.min(VLAD.n, VLAD.steps.length - 1)]; VLAD.n++; const r = Math.pow(2, st / 12) * .94;
  if (!VSND.on) { sfxPick('vt', .5 * k * rand(.9, 1), r, r, .25); return; }
  sfxPick('cv', .62 * k * rand(.9, 1), r * .82, r * .82, .35);
  if (big || VLAD.n % VSND.every === 0) sfxPick('cv_big', .6 * k, .97 + .01 * Math.min(VLAD.n, 15), 1.0 + .01 * Math.min(VLAD.n, 15), .3);
  clearTimeout(VSND.tid); const n = VLAD.n; if (n >= VSND.tallyAt) VSND.tid = setTimeout(() => { if (VLAD.n === n) sfxPick('cv_tally', .7, .98, 1.03, .15); }, VLAD.reset * 1000 + 60); }
// RELOAD (build 377): sfxReload(gun) -> the gun class's full reload (~1.0-1.8 s: mag out, mag in, slide / charging handle; the launcher: latch, tank clunk
// on a chain, gas hiss, breech latch). Returns its length in seconds, so a reload mechanic can time itself to it. The perf panel's RELOAD SOUND button auditions it.
const RLSND = { pistol: 'rl_pistol', dual: 'rl_pistol', uzi: 'rl_pistol', arc: 'rl_pistol', rifle: 'rl_rifle', rifle_auto: 'rl_auto', mg: 'rl_mg', shotgun: 'rl_rifle', rpg: 'rl_heavy', homing: 'rl_heavy' };
function sfxReload(w) { const set = RLSND[w]; if (!set || !AC) return 0; const L = SNDS[set], i = Math.floor(Math.random() * L.length), buf = sndGet(L[i]); if (!buf) return 0;
  const g = AC.createGain(); g.gain.value = .8; g.connect(OUT()); const src = AC.createBufferSource(); src.buffer = buf; src.playbackRate.value = rand(.98, 1.02); src.connect(g); src.start(); RLNOW.src = src; RLNOW.g = g; return buf.duration; }
const RLNOW = { src: null, g: null }; /* (active reload) the reload sound playing now: a PERFECT / GOOD finish cuts its tail (sfxAR) */
function sfxReloadCut() { const R = RLNOW; if (!R.src || !AC) return; const t = AC.currentTime; try { R.g.gain.cancelScheduledValues(t); R.g.gain.setValueAtTime(R.g.gain.value, t); R.g.gain.linearRampToValueAtTime(0, t + .04); R.src.stop(t + .05); } catch (e) {} R.src = null; }
// THE PLASMA GRIND (build 388): sfxSlideStart on the slide (the ignite + bite, then the LOOP fades in: electric blade hum + spark crackle + sizzle + a block
// scraping cinder block), sfxSlideTick every frame of it (pitch + brightness ride her speed, spark spits), sfxSlideEnd when it ends (an 80 ms fade + a
// power-down tail). The loop is hard-stopped SLSND.cap s after its start whatever happens (a pause mid-slide can't leave it grinding).
// SLSND.on = the perf panel's SLIDE SOUND NEW / OLD (santa.slsnd); OLD = the whoosh + metal crackle it had.
const SLSND = { on: (() => { try { return localStorage.getItem('santa.slsnd') !== '0'; } catch (e) { return true; } })(), src: null, g: null, f: null, cap: 2.5, spit: 7 };
// (build 811, his "Let's do it!") SLIDES BY SURFACE: a surface bed LAYERED UNDER the plasma grind (the grind stays: he liked it): asphalt grit, concrete scrape,
// metal screech / ring, wood rub, grass / dirt swish, glass squeak, water spray -- seamless 2 s granular loops of real CC0 scrapes (tools/sfx_slidesurf.py,
// audio/sl_<surface>.mp3, looped [SLS.pad, SLS.pad + SLS.len]). The surface is re-read every SLS.every s (05 stepSurf at her feet, puddles included); a change
// CROSSFADES (old out / new in over SLS.xf s). Loudness + brightness follow her speed. SLS.on = AUDIO > SLIDE SURFACE (santa.slsurf). Works with the grind OFF too.
const SLS = { on: (() => { try { return localStorage.getItem('santa.slsurf') !== '0'; } catch (e) { return true; } })(), pad: .1, len: 2.0, every: .2, xf: .15, vol: .55,
  lvl: { asphalt: .9, concrete: .85, metal: .7, wood: .8, grass: .75, dirt: .85, glass: .55, water: .9 }, cur: null, v: null, t: 0 };
function slsVoice(s) { const L = SNDS['sl_' + s], buf = L && sndGet(L[0]); if (!buf) return null; const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  src.buffer = buf; src.loop = true; src.loopStart = SLS.pad; src.loopEnd = SLS.pad + SLS.len; f.type = 'lowpass'; f.frequency.value = 6000; g.gain.value = 0;
  src.connect(f); f.connect(g); g.connect(OUT()); src.start(0, SLS.pad + Math.random() * SLS.len); return { src, f, g, s }; }
function slsKill(V, t, d) { if (!V) return; try { V.g.gain.cancelScheduledValues(t); V.g.gain.setValueAtTime(V.g.gain.value, t); V.g.gain.linearRampToValueAtTime(0, t + d); V.src.stop(t + d + .05); } catch (e) {} }
function slsTick(k, dt) { if (!AC) return; const t = AC.currentTime; if (!SLS.on) { if (SLS.v) { slsKill(SLS.v, t, .1); SLS.v = null; } return; }
  SLS.t -= dt; if (SLS.t <= 0 || !SLS.v) { SLS.t = SLS.every; let s = 'concrete'; try { const P = player; s = stepSurf(P.pos.x, P.pos.y, P.pos.z); } catch (e) {}
    if (!SLS.v || SLS.v.s !== s) { const N = slsVoice(s); if (N) { slsKill(SLS.v, t, SLS.xf); SLS.v = N; N.g.gain.setValueAtTime(0, t); N.g.gain.linearRampToValueAtTime(SLS.vol * (SLS.lvl[s] || .8) * (.5 + .5 * k), t + SLS.xf); } } }
  const V = SLS.v; if (!V) return; V.g.gain.setTargetAtTime(SLS.vol * (SLS.lvl[V.s] || .8) * (.5 + .5 * k), t + SLS.xf, .06); V.f.frequency.setTargetAtTime(2500 + 5500 * k, t, .06); V.src.playbackRate.setTargetAtTime(.9 + .2 * k, t, .06); }
function slsEnd() { if (SLS.v && AC) { slsKill(SLS.v, AC.currentTime, .12); SLS.v = null; } SLS.t = 0; }
function sfxSlideStart() { if (AC) { slsEnd(); SLS.t = 0; slsTick(1, 0); } /* (build 811) the surface bed starts at once */ if (!AC || !SLSND.on) return false; sfxSlideEnd(true); const f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = 5000; g.gain.value = 0; f.connect(g);
  const src = sndLoop('loop_slide', f); sfxPick('slide_start', .85, .96, 1.04, .1); if (!src) return true; g.connect(OUT()); const t = AC.currentTime;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .05); src.stop(t + SLSND.cap); SLSND.src = src; SLSND.g = g; SLSND.f = f; return true; }
function sfxSlideTick(k, dt) { slsTick(k, dt); if (!SLSND.src) return; const t = AC.currentTime; /* k: 0..1, her speed over the slide's */
  SLSND.src.playbackRate.setTargetAtTime(.9 + .22 * k, t, .04); SLSND.f.frequency.setTargetAtTime(2200 + 6000 * k, t, .05); SLSND.g.gain.setTargetAtTime(.45 + .3 * k, t, .05);
  if (Math.random() < dt * SLSND.spit * (.4 + k)) sfxSet('imp_metal', .1 + .08 * k, 1.8, 2.4); /* a spark spits off the blade */ }
function sfxSlideEnd(quiet) { if (quiet !== true) slsEnd(); /* (build 811) the start's own reset (quiet) keeps the fresh surface bed */ if (!SLSND.src) return; const t = AC.currentTime, g = SLSND.g, src = SLSND.src; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .08);
  try { src.stop(t + .1); } catch (e) {} SLSND.src = null; if (!quiet) sfxPick('slide_end', .6, .97, 1.04, .1); }
// HER HURT SET (build 449) -- for the damage / K.O. / respawn flow to call:
//  sfxHurt(amount)   a grunt: LIGHT under HURTSND.big damage, a sharper pained HEAVY one at / over it; one per HURTSND.gap s (a burst of hits = one grunt)
//  sfxLowHp(on, k)   the HEARTBEAT loop: on = true starts it (fades in), false stops it (fades out); k 0..1 = how close to death (faster + louder), call again to update
//  sfxDown()         her K.O.: the long groan + a body-fall thud (stops the heartbeat)
//  sfxReadyGo()      the READY... GO! sting: an electric charge rises, the HIT lands ~1.0 s in (HURTSND.goAt); returns its length in s (0 if not loaded yet)
// PER-HERO VOICES (build 648, his: "ROBOTHEAD plays the girls' voice clips, which makes no sense... every girl gets her OWN voice... male heroes need a male
// set"): every voice line (hurt light / heavy, K.O., melee kiai / finisher / light effort, jump) goes through voicePlay(slot), which plays the CURRENT HERO's
// set. VOICES: a profile per voice -- each heroine a DIFFERENT recorded performer (CYANIDE: AuraVoice's grunts + the RPG pack's Type 2; PEACHES: Type 1, the
// cutesy voice; YELLOW: Type 3, the mature / tomboyish voice), MALE (the CC0 male adventurer pack) for any man, ROBOT (no human voice: robotVoice's chirps).
// heroVoice(): the perf panel's VOICE override (AUTO = per hero) > the hero def's own `voice` field > VOICE_OF[charId] > 'cyanide'. A new hero: add
// `voice: 'male'` (or 'peaches', 'yellow', 'robot', 'cyanide') to its CHARS entry in 07, or a line in VOICE_OF; a new profile: a row in VOICES.
const VOICES = {
  cyanide: { kiai: 'mv_kiai', light: 'mv_light', hurtl: 'hurt_light', hurth: 'hurt_heavy', down: 'hurt_down', kill: 'kv_cy' },
  peaches: { kiai: 'pv_kiai', light: 'pv_light', hurtl: 'pv_hurtl', hurth: 'pv_hurth', down: 'pv_down', kill: 'kv_pe' },
  yellow: { kiai: 'yv_kiai', light: 'yv_light', hurtl: 'yv_hurtl', hurth: 'yv_hurth', down: 'yv_down', kill: 'kv_ye' },
  male: { kiai: 'xv_kiai', big: 'xv_big', light: 'xv_light', hurtl: 'xv_hurtl', hurth: 'xv_hurth', down: 'xv_down', kill: 'kv_xm' },
  /* (build 870, his: "the big guy definitely needs some DEEP throaty man grunts") BRUTE: every slot incl. the optional ones; g = a level trim */
  brute: { g: 1.3, kiai: 'bv_kiai', big: 'bv_big', light: 'bv_light', jump: 'bv_jump', djump: 'bv_djump', land: 'bv_land', hurtl: 'bv_hurtl', hurth: 'bv_hurth', down: 'bv_down', pickup: 'bv_pickup', taunt: 'bv_taunt', kill: 'kv_br' },
  /* (build 917, his: "a little more anime... smaller, cutie voice, female") CUTE, for PINK: hup! / hyah! efforts, eep hurts, a giggle or a yay on pickups + the jig */
  cute: { g: 1.0, kiai: 'qv_kiai', big: 'qv_big', light: 'qv_light', jump: 'qv_jump', djump: 'qv_djump', land: 'qv_land', hurtl: 'qv_hurtl', hurth: 'qv_hurth', down: 'qv_down', pickup: 'qv_pickup', taunt: 'qv_taunt', kill: 'kv_qt' },
  robot: { synth: true } };
// (build 870) VOICE SET slots beyond the core six: 'jump' / 'djump' fall back to 'light' (what a jump always played); 'land' (a hard landing), 'pickup' and
// 'taunt' (the victory jig) are OPTIONAL -- they play only for a set that has them (BRUTE, ROBOT), so CYANIDE / PEACHES / YELLOW sound exactly as before.
const VSLOT_FB = { djump: 'jump', jump: 'light' }, VSLOT_OPT = { land: 1, pickup: 1, taunt: 1, kill: 1 };
const VOICE_OF = { cyber: 'cyanide', cyber2: 'cyanide', cyber3: 'cyanide', cyber4: 'yellow', peaches: 'peaches', robot: 'robot', jax: 'male', gillie: 'yellow', hero_new: 'brute', roach: 'robot', pink: 'cute' };
const VOICE = { force: (() => { try { return localStorage.getItem('santa.voice') || 'auto'; } catch (e) { return 'auto'; } })(), modes: ['auto', 'cyanide', 'cute', 'brute', 'robot', 'peaches', 'yellow', 'male', 'off'] };
function heroVoice() { if (VOICE.force !== 'auto') return VOICE.force; let d = null; try { d = RECS[charId] && RECS[charId].def; } catch (e) {}
  if (!d) try { d = CHARS_ALL.find(c => c.id === charId); } catch (e) {} return (d && d.voice) || VOICE_OF[charId] || 'cyanide'; }
// play a voice slot for the current hero: 'kiai' | 'big' (a finisher; falls back to a louder kiai) | 'light' | 'hurtl' | 'hurth' | 'down'
function voicePlay(slot, vol, r0 = .97, r1 = 1.03) { const p = heroVoice(); if (p === 'off') return false; const V = VOICES[p] || VOICES.cyanide;
  if (VO.on && VOICE.force === 'auto') { const k = voKey(); if (k && voPlay(k, slot, vol, r0, r1)) return true; } /* (VO) the ElevenLabs line first; the sets below are the fallback */
  if (V.synth) { robotVoice(slot === 'kill' ? 'big' : slot, vol); return true; } let set = V[slot]; for (let s = slot; !set && VSLOT_FB[s]; ) { s = VSLOT_FB[s]; set = V[s]; } if (!set && VSLOT_OPT[slot]) return false;
  if (!set && slot === 'big') { set = V.kiai; vol *= 1.25; } if (set) { sfxPick(set, vol * (V.g || 1), r0, r1, .05); return true; } return false; }
function voiceHas(slot) { const p = heroVoice(), V = VOICES[p]; if (p !== 'off' && VO.on && VOICE.force === 'auto' && voKey() && VO_SLOT[slot]) return true; return !!(V && p !== 'off' && (V.synth || V[slot])); }
// ================================================================ VO: THE PRE-RECORDED VOICE SET (ElevenLabs, docs/VOICE_LINES.md, tools/vo_eleven.py)
// audio/vo/<id>.mp3: the ANNOUNCER (ann_<event>_<n>) + every hero's lines (vo_<hero>_<slot>_<n>), generated with ElevenLabs (voices: tools/vo_voices.json).
// VO.on (perf AUDIO > VO: ELEVENLABS / OLD, santa.vo): ELEVENLABS = these lines first, OLD = the recorded grunt sets + the Piper callouts as before. Any line not
// decoded yet (or a hero with no files) falls back to the old set, so nothing goes silent. LAZY: the announcer + the CURRENT hero's files load (not all 250).
// Hero key: def.vo, else VO_HERO[charId]. Slots: voicePlay's slots map through VO_SLOT -> the doc's kill / death / spawn / taunt / hurt / revive / pickup /
// effort (+ index picks: a jump = effort 1 "hup", a kiai / finisher = effort 2 "hyah", a double jump = effort 3). A heavy hurt is the hurt line 8% lower + louder.
const VO = { on: (() => { try { return localStorage.getItem('santa.vo') !== 'old'; } catch (e) { return true; } })(), polish: (() => { try { return localStorage.getItem('santa.vopol') !== '0'; } catch (e) { return true; } })(), loaded: {}, last: {}, annT: 0,
  hero: { kill: 5, death: 3, spawn: 3, taunt: 3, hurt: 3, revive: 1, pickup: 1, effort: 3 },
  ann: { first: 1, double: 1, triple: 1, multi: 1, spree: 1, shatter: 1, revenge: 1, ready: 1, go: 1, fight: 1, win: 2, lose: 2, last: 2, rb_start: 1, rb_wave: 2, rb_clear: 2,
    rb_boss: 2, rb_over: 1, rar_common: 1, rar_rare: 1, rar_vrare: 1, rar_import: 1, rar_exotic: 1, rar_bm: 1, lvlup: 2, choose: 3, hub: 2 } };
const VO_HERO = { cyanb: 'cy', cyanrobe: 'cy', cyan: 'cy', cyber: 'cy', cyber2: 'cy', cyber3: 'cy', cyberx: 'cy', cyber4: 'ye', peaches: 'pe', pink: 'pk', pink2: 'pk',
  hero_new: 'gr', moussa: 'mo', relic: 're', r0h4: 'r0', robot: 'rh', roach: 'ro', stretch: 'st', rodeo: 'rd', havoc: 'hv', bug: 'bg', mammoth: 'mm', kilo: 'kl' };
/* a hero's VO code whose lines don't exist yet: no fetches (no 404s), voicePlay falls back to his VOICES set (STRETCH: 'male'). Drop it from here when his files land. */
const VO_PENDING = new Set(['st', 'mm', 'kl']); /* (Dec 10) MAMMOTH: no lines yet -> the brute set */ /* (1483) RODEO / HAVOC / BUG voiced (docs/VOICE_LINES.md 2.11-2.13) */ /* (Dec 10) RODEO, HAVOC, BUG: no lines yet -> their VOICES sets (peaches, yellow, cute) */
/* per-hero pool sizes where a hero has more lines than VO.hero (1101: CYAN's quip set) */
const VO_HCNT = { cy: { kill: 9, spawn: 4, taunt: 12, hurt: 5, revive: 2, pickup: 3 }, rd: { kill: 7, spawn: 4, taunt: 6 }, hv: { kill: 7, spawn: 4, taunt: 6 }, bg: { kill: 7, spawn: 4, taunt: 6 } };
/* slot -> [doc slot, effort index (1-based) or 0 = any, rate x, vol x] */
const VO_SLOT = { kill: ['kill', 0, 1, 1], down: ['death', 0, 1, 1.1], spawn: ['spawn', 0, 1, 1], taunt: ['taunt', 0, 1, 1], revive: ['revive', 0, 1, 1.1], pickup: ['pickup', 0, 1, 1],
  hurtl: ['hurt', 0, 1, 1], hurth: ['hurt', 0, .92, 1.25], kiai: ['effort', 2, 1, 1], big: ['effort', 2, .97, 1.3], light: ['effort', 0, 1, .9], jump: ['effort', 1, 1, 1], djump: ['effort', 3, 1, 1] };
function voKey() { let d = null; try { d = RECS[charId] && RECS[charId].def; } catch (e) {} if (!d) try { d = CHARS_ALL.find(c => c.id === charId); } catch (e) {} const k = (d && d.vo) || VO_HERO[charId] || null; return k && VO_PENDING.has(k) ? null : k; }
/* VOICE CASTING auditions (audio/vo_audition/<hero>_<voice>.mp3): candidate voices for a hero, first in VO AUDITION when that hero is picked */
const VO_AUD = { cy: ['cyan_quip_1', 'cyan_quip_2', 'cyan_quip_3', 'cyan_quip_4', 'cyan_quip_5', 'cyan_quip_6', 'cyan_quip_7', 'cyan_quip_8', 'cyan_quip_9', 'cyan_quip_10', 'cyan_quip_11', 'cyan_quip_12', 'cyan_quip_13', 'cyan_astro_1', 'cyan_astro_2', 'cyan_astro_3', 'cyan_astro_4', 'cyan_astro_5', 'cyan_astro_6', 'cyan_remix_1', 'cyan_remix_2', 'cyan_remix_3', 'cyan_remix_4', 'cyan_tr_1', 'cyan_tr_2', 'cyan_tr_3', 'cyan_tr_4', 'cyan_tr_5', 'cyan_tr_6', 'cyan_tr_7', 'cyan_tr_8', 'cyan_tr_9', 'cyan_design_1', 'cyan_design_2', 'cyan_design_3', 'cyan_design_4', 'cyan_design_5', 'cyan_design_6', 'cyan_design_7', 'cyan_design_8', 'cyan_design_9'], /* CYAN's casting */ mo: ['moussa_final_1', 'moussa_final_1a', 'moussa_final_1b', 'moussa_final_5', 'moussa_final_6', 'moussa_v2_1', 'moussa_v2_2', 'moussa_v2_3', 'moussa_v2_4', 'moussa_v2_5', 'moussa_v2_6', 'moussa_design_1', 'moussa_design_2', 'moussa_design_3', 'moussa_design_4', 'moussa_design_5', 'moussa_design_6', 'moussa_lasean', 'moussa_chris', 'moussa_jaedon'], /* MOUSSA casting (a stand-in until his friend's voice clone) */ re: ['relic_spry_1', 'relic_spry_2', 'relic_spry_3', 'relic_spry_4', 'relic_spry_5', 'relic_spry_6', 'relic_design_1', 'relic_design_2', 'relic_design_3', 'relic_design_4', 'relic_design_5', 'relic_design_6', 'relic_alden', 'relic_gerald', 'relic_matthew'] }; /* (1070) + the 6 VOICE DESIGN previews first */ /* (1069) RELIC's casting (an ancient zen elder; docs/VOICE_LINES.md 5). PINK's is done (AERISITA, 1052) */
function voIds(k) { const out = []; const T = k === 'ann' ? VO.ann : VO.hero; for (const s in T) for (let i = 1; i <= ((k !== 'ann' && VO_HCNT[k] && VO_HCNT[k][s]) || T[s]); i++) out.push(k === 'ann' ? `ann_${s}_${i}` : `vo_${k}_${s}_${i}`);
  if (typeof VO_TIER !== 'undefined' && VO_TIER[k]) for (const t of ['t1', 't2', 't3']) for (const id of VO_TIER[k][t]) if (!out.includes(id)) out.push(id); return out; } /* + the bark tiers */
/* (VO POLISH) audio/vop/ = the mastered copies (tools/vo_polish.py: compression, a 4 kHz presence lift, de-ess, a short room, normalised); audio/vo/ = the raw renders */
function voPath(id) { return id.includes('/') ? id : (VO.polish ? 'vop/' : 'vo/') + id; }
/* (1568, the 19-landing run: every hero landed on the select screen fetched her WHOLE voice set and kept it -- 451 files) on the select screen a hero's
   voLoad fetches only her SPAWN + TAUNT lines (what the select screen can play); the full set is fetched when play starts (voLoad(k, true) from the play
   loader, awaited before sndPrebuild; and the 3 s tick in play). Returns a promise for that hero's fetches. */
function voLoad(k, full) { if (!k) return null; VO.loadP = VO.loadP || {}; let sel = false; if (!full && k !== 'ann') { try { sel = !!selecting; } catch (e) {} }
  const lk = k + (VO.polish ? ':p' : '') + (sel ? ':sel' : ''); if (VO.loaded[lk]) return VO.loadP[lk] || null; VO.loaded[lk] = true; const P = [];
  const ids = sel ? voIds(k).filter(id => /_(spawn|taunt)_\d+$/.test(id)) : voIds(k).concat(!AUDL.on || VO.aud ? (VO_AUD[k] || []).map(a => 'vo_audition/' + a) : []);
  for (const id of ids) { const n = voPath(id); if (!SND[n] && !SNDRAW[n]) P.push(sndFetch(n).then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) { SNDRAW[n] = b; if (AC) sndWarm(n); } }).catch(() => {})); }
  return (VO.loadP[lk] = Promise.all(P)); }
setTimeout(() => { if (VO.on) { voLoad('ann'); voLoad(voKey()); } }, 5000); setInterval(() => { if (VO.on) voLoad(voKey()); }, 3000); /* (the hero can change on the select screen) */
function voBuf(id) { const n = voPath(id); return SNDRAW[n] || SND[n] || SNDQ.gone[n] ? sndGet(n) : null; }
function voOne(id, vol, rate = 1) { const buf = voBuf(id); if (!buf || !AC) return false; const g = AC.createGain(); g.gain.value = vol; g.connect(OUT()); const s = AC.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.connect(g); s.start(); VO.lastS = s; try { if (typeof musicDuck === 'function') musicDuck(buf.duration / rate); } catch (e) {} /* (1076) the music ducks under every voice line (10 musicDuck) */ try { if (typeof MOUTH !== 'undefined' && MOUTH.on && /^vo_/.test(id) && !/^ann_/.test(id)) { g.connect(mouthAn()); } } catch (e) {} /* (1062) her lines feed the talking mouth */ return true; } /* (1060) the last line's source, so a hero-select line can be cut off */
function mouthAn() { if (!MOUTH.an) { MOUTH.an = AC.createAnalyser(); MOUTH.an.fftSize = 256; MOUTH.buf = new Float32Array(256); const z = AC.createGain(); z.gain.value = 0; MOUTH.an.connect(z); z.connect(AC.destination); } return MOUTH.an; } /* (1062) pulled through a silent gain so it always processes */
function voPick(base, n, fixed) { if (fixed) return fixed; let i = 1 + Math.floor(Math.random() * n); if (n > 1 && i === VO.last[base]) i = i % n + 1; VO.last[base] = i; return i; }
function voPlay(k, slot, vol = .8, r0 = .98, r1 = 1.02) { const M = VO_SLOT[slot]; if (!M) return false; voLoad(k); const n = (VO_HCNT[k] && VO_HCNT[k][M[0]]) || VO.hero[M[0]]; const base = `vo_${k}_${M[0]}`;
  const i = voPick(base, n, M[1]); return voOne(`${base}_${i}`, vol * M[3] * VO.vol, rand(r0, r1) * M[2]); }
/* the ANNOUNCER: annPlay('first' | 'ready' | 'rb_wave' | 'rar_bm' | ...) -> true when it played (else the caller's old sound) */
function annPlay(ev, vol = .95) { if (!VO.on || !VO.ann[ev]) return false; voLoad('ann'); const i = voPick('ann_' + ev, VO.ann[ev]), id = `ann_${ev}_${i}`; const b = voBuf(id);
  if (!voOne(id, vol * VO.vol, 1)) return false; VO.annEnd = AC.currentTime + (b ? b.duration : 1);
  if (VO.heroG && AC.currentTime < (VO.heroEnd || 0)) { try { VO.heroG.gain.setTargetAtTime(VO.heroG.gain.value * .25, AC.currentTime, .03); } catch (e) {} } /* the announcer wins: duck the hero */ return true; }
VO.vol = 1;
const VO_TIER = {"cy":{"t1":["vo_cy_t1_1","vo_cy_t1_2","vo_cy_t1_3","vo_cy_t1_4","vo_cy_t1_5","vo_cy_t1_6"],"t2":["vo_cy_kill_2","vo_cy_kill_3","vo_cy_kill_7","vo_cy_kill_8","vo_cy_kill_9","vo_cy_taunt_4","vo_cy_taunt_7"],"t3":["vo_cy_kill_1","vo_cy_kill_4","vo_cy_kill_5","vo_cy_kill_6","vo_cy_taunt_1","vo_cy_taunt_2","vo_cy_taunt_3","vo_cy_taunt_5","vo_cy_taunt_6","vo_cy_taunt_8","vo_cy_taunt_9","vo_cy_taunt_10","vo_cy_taunt_11","vo_cy_taunt_12"]},"ye":{"t1":["vo_ye_t1_1","vo_ye_t1_2","vo_ye_t1_3","vo_ye_t1_4"],"t2":["vo_ye_kill_1","vo_ye_kill_2","vo_ye_kill_3","vo_ye_kill_4"],"t3":["vo_ye_kill_5","vo_ye_taunt_1","vo_ye_taunt_2","vo_ye_taunt_3"]},"pe":{"t1":["vo_pe_t1_1","vo_pe_t1_2","vo_pe_t1_3","vo_pe_t1_4"],"t2":["vo_pe_kill_1","vo_pe_kill_3","vo_pe_kill_5"],"t3":["vo_pe_kill_2","vo_pe_kill_4","vo_pe_taunt_1","vo_pe_taunt_3"]},"pk":{"t1":["vo_pk_t1_1","vo_pk_t1_2","vo_pk_t1_3","vo_pk_t1_4","vo_pk_t1_5","vo_pk_t1_6","vo_pk_t1_7","vo_pk_t1_8"],"t2":["vo_pk_kill_1","vo_pk_kill_2","vo_pk_kill_4","vo_pk_kill_5","vo_pk_t2_1","vo_pk_t2_2","vo_pk_t2_3","vo_pk_t2_4","vo_pk_t2_5","vo_pk_t2_6","vo_pk_t2_7","vo_pk_t2_8"],"t3":["vo_pk_kill_3","vo_pk_taunt_2","vo_pk_taunt_3","vo_pk_t3_1","vo_pk_t3_2","vo_pk_t3_3","vo_pk_t3_4","vo_pk_t3_5","vo_pk_t3_6","vo_pk_t3_7","vo_pk_t3_8"]},"gr":{"t1":["vo_gr_t1_1","vo_gr_t1_2","vo_gr_t1_3","vo_gr_t1_4"],"t2":["vo_gr_kill_1","vo_gr_kill_2","vo_gr_kill_4","vo_gr_kill_5"],"t3":["vo_gr_kill_3","vo_gr_taunt_2","vo_gr_taunt_3"]},"mo":{"t1":["vo_mo_t1_1","vo_mo_t1_2","vo_mo_t1_3","vo_mo_t1_4"],"t2":["vo_mo_kill_1","vo_mo_kill_2","vo_mo_kill_3","vo_mo_kill_4","vo_mo_kill_5"],"t3":["vo_mo_taunt_1","vo_mo_taunt_2","vo_mo_taunt_3"]},"re":{"t1":["vo_re_t1_1","vo_re_t1_2","vo_re_t1_3","vo_re_t1_4"],"t2":["vo_re_kill_5"],"t3":["vo_re_kill_1","vo_re_kill_2","vo_re_kill_3","vo_re_kill_4","vo_re_taunt_1","vo_re_taunt_2","vo_re_taunt_3"]},"r0":{"t1":["vo_r0_t1_1","vo_r0_t1_2","vo_r0_t1_3","vo_r0_t1_4"],"t2":["vo_r0_kill_1","vo_r0_kill_2","vo_r0_kill_3","vo_r0_kill_5"],"t3":["vo_r0_kill_4","vo_r0_taunt_1","vo_r0_taunt_3"]},"rh":{"t1":["vo_rh_t1_1","vo_rh_t1_2","vo_rh_t1_3","vo_rh_t1_4"],"t2":["vo_rh_kill_3","vo_rh_kill_5"],"t3":["vo_rh_kill_1","vo_rh_kill_2","vo_rh_kill_4","vo_rh_taunt_2","vo_rh_taunt_3"]},"ro":{"t1":["vo_ro_t1_1","vo_ro_t1_2","vo_ro_t1_3","vo_ro_t1_4"],"t2":["vo_ro_kill_1","vo_ro_kill_2","vo_ro_kill_3","vo_ro_kill_5"],"t3":["vo_ro_kill_4","vo_ro_taunt_3"]},"rd":{"t1":["vo_rd_t1_1","vo_rd_t1_2","vo_rd_t1_3","vo_rd_t1_4"],"t2":["vo_rd_kill_1","vo_rd_kill_3"],"t3":["vo_rd_kill_2","vo_rd_kill_4","vo_rd_kill_5","vo_rd_kill_6","vo_rd_kill_7","vo_rd_taunt_1","vo_rd_taunt_2","vo_rd_taunt_3","vo_rd_taunt_4","vo_rd_taunt_5","vo_rd_taunt_6"]},"hv":{"t1":["vo_hv_t1_1","vo_hv_t1_2","vo_hv_t1_3","vo_hv_t1_4"],"t2":["vo_hv_kill_1","vo_hv_kill_2","vo_hv_kill_3","vo_hv_kill_5","vo_hv_kill_6","vo_hv_kill_7"],"t3":["vo_hv_kill_4","vo_hv_taunt_1","vo_hv_taunt_2","vo_hv_taunt_3","vo_hv_taunt_4","vo_hv_taunt_5","vo_hv_taunt_6"]},"bg":{"t1":["vo_bg_t1_1","vo_bg_t1_2","vo_bg_t1_3","vo_bg_t1_4"],"t2":["vo_bg_kill_1","vo_bg_kill_2"],"t3":["vo_bg_kill_3","vo_bg_kill_4","vo_bg_kill_5","vo_bg_kill_6","vo_bg_kill_7","vo_bg_taunt_1","vo_bg_taunt_2","vo_bg_taunt_3","vo_bg_taunt_4","vo_bg_taunt_5","vo_bg_taunt_6"]}}; /* (generated from docs/VOICE_LINES.md: t1 = vo_<k>_t1_*, t2 = short kill lines (<= .8 s) + vo_pk_t2_*, t3 = longer kill lines + spoken taunts + vo_pk_t3_*) */
// ================================================================ BARKS (docs/VOICE_LINES.md section 6): the hero's KILL CHATTER, paced like a shooter's.
// T1 = a one-word react (quieter), T2 = a short phrase, T3 = a full quip. heroBark({ k, streak }) from the kill callout (12b): T3 on first blood / revenge / triple /
// multi / every 3rd of a streak / a melee-launch kill (a melee within .9 s) / a small random chance (T3 cooldown CHAT_M.t3cd; on cooldown it drops to T2); T2 every
// CHAT_M.t2-th kill; T1 on CHAT_M.t1 of the rest; else silence. A global cooldown (CHAT.cd s x the mode's factor), a shuffle bag per tier (never within the last 5),
// and the ANNOUNCER WINS: a T1 is skipped while it talks, a T2 / T3 waits for it to finish, and a hero line it starts over is ducked to 25% (annPlay).
// Only the local hero barks. VO CHATTER (perf AUDIO): LOW / NORMAL / HIGH / OFF (santa.vochat) + VO COOLDOWN (santa.vocd).
const CHAT = { mode: (() => { try { return localStorage.getItem('santa.vochat') || 'normal'; } catch (e) { return 'normal'; } })(), cd: (() => { try { const v = +localStorage.getItem('santa.vocd'); return v >= 1 && v <= 12 ? v : 4; } catch (e) { return 4; } })(),
  modes: ['low', 'normal', 'high', 'off'], lastT: -99, lastT3: -99, kills: 0, bags: {}, meleeAt: -99 };
const CHAT_M = { low: { cd: 1.6, t2: 5, t1: .35, t3cd: 35, t3r: 0 }, normal: { cd: 1, t2: 3, t1: .7, t3cd: 20, t3r: .06 }, high: { cd: .5, t2: 2, t1: .9, t3cd: 10, t3r: .15 } };
function voBag(k, tier) { const L = VO_TIER[k] && VO_TIER[k][tier]; if (!L || !L.length) return null; const key = k + tier, recent = CHAT.bags[key] || (CHAT.bags[key] = []);
  const keep = Math.min(5, L.length - 1), avoid = recent.slice(recent.length - keep); const pool = L.filter(id => !avoid.includes(id) && voBuf(id)); if (!pool.length) return null;
  const id = pool[Math.floor(Math.random() * pool.length)]; recent.push(id); if (recent.length > 8) recent.shift(); return id; }
function voHero(id, vol) { const buf = voBuf(id); if (!buf || !AC) return false; const g = AC.createGain(); g.gain.value = vol; g.connect(OUT()); const s = AC.createBufferSource(); s.buffer = buf; s.connect(g); s.start();
  VO.heroG = g; VO.heroEnd = AC.currentTime + buf.duration; return true; }
function heroBark(ev = {}, vol = .9) { if (CHAT.mode === 'off' || !AC) return; const M = CHAT_M[CHAT.mode] || CHAT_M.normal, now = performance.now() / 1000; CHAT.kills++;
  if (now - CHAT.lastT < CHAT.cd * M.cd) return;
  const melee = now - CHAT.meleeAt < .9, big = ev.k === 'first' || ev.k === 'revenge' || ev.k === 'multi' || ev.k === 'triple' || (ev.streak > 0 && ev.streak % 3 === 0) || melee;
  let tier = null; if ((big || Math.random() < M.t3r) && now - CHAT.lastT3 > M.t3cd) tier = 't3'; else if (big || CHAT.kills % M.t2 === 0) tier = 't2'; else if (Math.random() < M.t1) tier = 't1';
  if (!tier) return; const k = voKey();
  if (!VO.on || VOICE.force !== 'auto' || !k || !VO_TIER[k]) { if (tier !== 't1') { voicePlay('kill', vol, .98, 1.02); CHAT.lastT = now; } return; } /* OLD voices: the phrase tiers only */
  voLoad(k); const ann = (VO.annEnd || 0) - AC.currentTime; if (ann > 0 && tier === 't1') return;
  CHAT.lastT = now; if (tier === 't3') CHAT.lastT3 = now;
  const go = () => { const id = voBag(k, tier) || (tier === 't3' ? voBag(k, 't2') : null) || (tier === 't2' ? voBag(k, 't1') : null); if (id) voHero(id, vol * (tier === 't1' ? .7 : 1) * VO.vol); };
  if (ann > 0) setTimeout(go, (ann + .15) * 1000); else go(); }
// ROBOT SOUNDS (build 801, his: "right now it's like those things you blow through as a kid and they spin and go BRRR / vrrrr; that's what I DON'T
// want. I want more ROBOTIC sounds: beep beep boo-boo, but stylish, cool ones"). What played before (= the OLD option): ROBOTHEAD's voice was the
// square-wave synth (rbNote: buzzy, kazoo-like) and the robot enemies made no voice sounds at all (only impacts / thuds, a square-wave 'oops' beep
// from the mechs). Now: robotSfx(ev, pos, o) -- ev 'idle' (quiet chatter) | 'alert' (spotted you) | 'windup' (attack wind-up) | 'hurt' | 'death' |
// 'step' (a footstep servo) -- from the chosen RECORDED set (ROBOTSND.set, AUDIO > ROBOT SOUND, santa.robotsnd): CHIRPY / GLITCH / DEEP SERVO / DROID /
// CUTE BLOOP / MIXED / OLD. Built by tools/sfx_robot.py from CC0 libraries (audio/CREDITS.txt). LAZY: a set's files load the first time it is used
// (audio/robot/rb_<set>_<ev>_<n>.mp3). pos: a world position (quieter with distance, silent past ROBOTSND.far); o.vol scales. Per-event throttles
// keep spam down; every play is pitched +-4% and never repeats the last file.
/* (2032) ENEMY CHATTER: the robots' / golems' idle chatter only while they are ALERT (see / chase her) and within ECHAT.near m, half as often (04: 8-18 s), x ECHAT.k. Perf AUDIO: ENEMY CHATTER QUIET / OLD. */
const ECHAT = { on: (() => { try { return localStorage.getItem('santa.echat') !== 'OLD'; } catch (e) { return true; } })(), near: 18, k: .6 };
const ROBOTSND = { far: 40, vol: .7, ev: ['idle', 'alert', 'windup', 'hurt', 'death', 'step'],
  sets: ['chirpy', 'glitch', 'deep', 'droid', 'bloop', 'mixed', 'old'], name: { chirpy: 'CHIRPY', glitch: 'GLITCH', deep: 'DEEP SERVO', droid: 'DROID', bloop: 'CUTE BLOOP', mixed: 'MIXED', old: 'OLD' },
  n: { idle: 5, alert: 3, windup: 3, hurt: 3, death: 2, step: 4 }, nx: { droid: { idle: 6, hurt: 4 } },
  mix: { idle: ['chirpy', 'droid'], alert: ['chirpy'], windup: ['glitch', 'chirpy'], hurt: ['glitch', 'chirpy'], death: ['deep'], step: ['deep'] },
  gap: { idle: .9, alert: .6, windup: .3, hurt: .25, death: .5, step: .09 }, lvl: { idle: .45, alert: .9, windup: .85, hurt: .9, death: 1, step: .5 },
  set: (() => { try { const s = localStorage.getItem('santa.robotsnd'); return s || 'chirpy'; } catch (e) { return 'chirpy'; } })(), t: {}, loaded: {}, last: {} };
function rbFiles(s) { const out = []; for (const ev of ROBOTSND.ev) { const k = (ROBOTSND.nx[s] && ROBOTSND.nx[s][ev]) || ROBOTSND.n[ev]; for (let i = 1; i <= k; i++) out.push(`robot/rb_${s}_${ev}_${i}`); } return out; }
function rbLoad(s) { if (s === 'old' || ROBOTSND.loaded[s]) return; if (s === 'mixed') { new Set(Object.values(ROBOTSND.mix).flat()).forEach(rbLoad); ROBOTSND.loaded.mixed = true; return; }
  ROBOTSND.loaded[s] = true; for (const n of rbFiles(s)) if (!SND[n] && !SNDRAW[n]) sndFetch(n).then(r => r.arrayBuffer()).then(b => { SNDRAW[n] = b; if (AC) sndWarm(n); }).catch(() => {}); }
setTimeout(() => rbLoad(ROBOTSND.set), 4000); /* the chosen set loads a few seconds after boot (out of the way of the level) */
function robotSfx(ev, pos = null, o = {}) { if (!AC || sndLoaderQuiet()) return false; let s = o.set || ROBOTSND.set; if (s === 'old') return false; rbLoad(s);
  if (s === 'mixed') { const L = ROBOTSND.mix[ev] || ['chirpy']; s = L[Math.floor(Math.random() * L.length)]; }
  const now = AC.currentTime, key = (o.who || '') + ev; if (!o.force && now - (ROBOTSND.t[key] || -9) < ROBOTSND.gap[ev]) return false;
  let k = 1; if (pos) { const P = player.pos, d = Math.hypot(pos.x - P.x, pos.y - P.y, pos.z - P.z); if (!(d < ROBOTSND.far)) return false; if (ev === 'idle' && ECHAT.on && !o.force && d > ECHAT.near) return false; k = 1 - d / ROBOTSND.far; k *= k; }
  const cnt = (ROBOTSND.nx[s] && ROBOTSND.nx[s][ev]) || ROBOTSND.n[ev]; let i = 1 + Math.floor(Math.random() * cnt); const lk = s + ev; if (i === ROBOTSND.last[lk] && cnt > 1) i = i % cnt + 1;
  const buf = sndGet(`robot/rb_${s}_${ev}_${i}`); if (!buf) return false; ROBOTSND.last[lk] = i; ROBOTSND.t[key] = now;
  const g = AC.createGain(); g.gain.value = ROBOTSND.vol * ROBOTSND.lvl[ev] * (o.vol || 1) * (.15 + .85 * k) * (ev === 'idle' && ECHAT.on ? ECHAT.k : 1); g.connect(OUT());
  const src = AC.createBufferSource(); src.buffer = buf; src.playbackRate.value = rand(.96, 1.04) * (o.rate || 1); src.connect(g); src.start(); return true; }
// ROBOTHEAD's voice slots -> the set's events (OLD = the synth chirps below)
const RB_SLOT = { kiai: 'alert', big: 'windup', light: 'idle', hurtl: 'hurt', hurth: 'hurt', down: 'death', jump: 'idle', djump: 'alert', land: 'step', pickup: 'idle', taunt: 'alert' }; /* (870) + the optional slots */
const RB_OLD = { jump: 'light', djump: 'light', pickup: 'light', taunt: 'big' }; /* the OLD synth's stand-ins (a 'land' stays silent there) */
// ROBOTHEAD (no human voice): little chirps / bloops / Morse-ish blips on a PENTATONIC scale -- bright, cute, casino-sweet. A square core softened by a
// lowpass + a sine an octave up, a 4 ms attack, each pattern transposed a random step so it never repeats exactly. Per slot: the kiai = a quick 3-note
// arpeggio up, the finisher = 4 notes up + a slide, a light effort / jump = one rising bloop, a light hurt = 'bip-boop' down, a heavy hurt = notes
// tumbling down into a short buzz, the K.O. = a power-down sweep + three Morse dits.
const RBV = { vol: .2, base: 880, pent: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24] };
function rbNote(t, f, d, v, f1 = f, type = 'square') { const o = AC.createOscillator(), o2 = AC.createOscillator(), lp = AC.createBiquadFilter(), g = AC.createGain();
  o.type = type; o2.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); o2.frequency.setValueAtTime(f * 2, t); o2.frequency.exponentialRampToValueAtTime(Math.max(60, f1 * 2), t + d);
  lp.type = 'lowpass'; lp.frequency.value = 3200; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setTargetAtTime(0, t + d * .6, d * .25);
  const g2 = AC.createGain(); g2.gain.value = .35; o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(OUT()); o.start(t); o2.start(t); o.stop(t + d + .15); o2.stop(t + d + .15); }
function robotVoice(slot, vol = 1) { if (!AC) return; if (ROBOTSND.set !== 'old' && robotSfx(RB_SLOT[slot] || 'idle', null, { vol: Math.min(1.4, vol / .6 || 1) * (slot === 'hurth' ? 1.2 : 1), who: 'hero', force: true })) return; /* (build 801) the chosen recorded set; the synth below = OLD (or until the set has loaded) */ const t = AC.currentTime + .005, v = RBV.vol * Math.min(1.4, vol / .6 || 1), sh = RBV.pent[Math.floor(Math.random() * 4)];
  slot = RB_OLD[slot] || slot; const n = i => RBV.base * Math.pow(2, (RBV.pent[Math.min(RBV.pent.length - 1, i)] + sh - 12) / 12);
  if (slot === 'kiai') { [2, 4, 6].forEach((k, i) => rbNote(t + i * .055, n(k), .05, v)); }
  else if (slot === 'big') { [2, 4, 6, 8].forEach((k, i) => rbNote(t + i * .05, n(k), .045, v)); rbNote(t + .21, n(8), .16, v, n(10) * 1.06, 'triangle'); }
  else if (slot === 'light') rbNote(t, n(1), .09, v * .8, n(5), 'triangle');
  else if (slot === 'hurtl') { rbNote(t, n(6), .06, v); rbNote(t + .075, n(3), .09, v, n(2)); }
  else if (slot === 'hurth') { [7, 5, 3, 1].forEach((k, i) => rbNote(t + i * .05, n(k), .045, v)); rbNote(t + .21, 110, .12, v * .7, 90, 'sawtooth'); }
  else if (slot === 'down') { rbNote(t, n(8), .7, v, 70, 'square'); [0, 1, 2].forEach(i => rbNote(t + .85 + i * .13, n(4), i === 1 ? .1 : .04, v * .7)); } }
const HURTSND = { big: 3, gap: .35, t: -9, goAt: 1.0, hb: null };
function sfxHurt(amount = 1) { if (!AC) return; const now = AC.currentTime; if (now - HURTSND.t < HURTSND.gap) return; HURTSND.t = now;
  const heavy = amount >= HURTSND.big; voicePlay(heavy ? 'hurth' : 'hurtl', heavy ? .85 : .65, .97, 1.04); } /* (build 648) the current hero's voice */
function sfxLowHp(on = true, k = .5) { if (!AC) return; const H = HURTSND.hb, t = AC.currentTime;
  if (!on) { if (H) { H.g.gain.cancelScheduledValues(t); H.g.gain.setValueAtTime(H.g.gain.value, t); H.g.gain.linearRampToValueAtTime(0, t + .4); try { H.src.stop(t + .45); } catch (e) {} HURTSND.hb = null; } return; }
  if (!H) { const g = AC.createGain(); g.gain.value = 0; const src = sndLoop('loop_heart', g); if (!src) return; g.connect(OUT()); HURTSND.hb = { src, g }; }
  const B = HURTSND.hb; B.g.gain.setTargetAtTime(.35 + .35 * k, t, .15); B.src.playbackRate.setTargetAtTime(1 + .45 * k, t, .2); }
function sfxDown() { sfxLowHp(false); voicePlay('down', .9, .99, 1.01); } /* (build 648) the current hero's K.O. */
/* (1783, Colin: entering the HUB (the Construct) the announcer said "Ready... FIGHT" -- no sense at home base) THE HUB GREETING: in the hub the respawn's
   READY-GO (sting + voice + card, 12b pfbRespawn) is replaced, ONCE per entry, by the announcer's welcome -- per HERO: HUBG.map (hero id -> announcer
   clip id); every hero points at 'ann_hub_1' ("Home is where the havoc is.") for now, a hero's own line = add its clip + one entry. Staggered to land
   AFTER the hub fades in (it waits for the play loader to be gone + HUBG.delay s), so it is never cut off. Combat levels keep READY-GO.
   Perf AUDIO: HUB GREETING ON / OFF (santa.hubg). */
const HUB2 = ['ann_hub_2'];   /* (Colin, Dec 12: "daddy's home is the thing I like... home is where the havoc is is kind of cheesy") "Daddy's home." only; ann_hub_1 ("Home is where the havoc is.") kept on disk, unused */
const HUBG = { on: (() => { try { return localStorage.getItem('santa.hubg') !== '0'; } catch (e) { return true; } })(), done: false, delay: 1.1, settle: .7, n: 0, wait: '',
  /* (1800) each hero -> a LIST of lines; one is picked at random each entry, never the same twice running (HUBG.last, kept across visits) */
  map: { default: HUB2, cyanb: HUB2, cyanrobe: HUB2, cyan: HUB2, cyber: HUB2, cyber2: HUB2, cyber3: HUB2, cyberx: HUB2, cyber4: HUB2,
    peaches: HUB2, pink: HUB2, pink2: HUB2, hero_new: HUB2, moussa: HUB2, relic: HUB2, r0h4: HUB2, robot: HUB2, roach: HUB2,
    stretch: HUB2, rodeo: HUB2, havoc: HUB2, bug: HUB2, bunny: HUB2 } };
function hubHere() { try { return typeof CON !== 'undefined' && CON.on; } catch (e) { return false; } }
function hubGreet() { if (HUBG.done) return; HUBG.done = true; if (!HUBG.on || !VO.on) return; let id = 'default'; try { id = /^bunny/.test(charId) ? 'bunny' : charId; } catch (e) {}
  const L = HUBG.map[id] || HUBG.map.default; let last = ''; try { last = localStorage.getItem('santa.hubglast') || ''; } catch (e) {} const pool = L.length > 1 ? L.filter(c => c !== last) : L, clip = pool[Math.floor(Math.random() * pool.length)]; try { localStorage.setItem('santa.hubglast', clip); } catch (e) {} voLoad('ann'); let tries = 0;
  /* (1804, his on 1803: "the first tap enables the audio and then it gets cut off because audio just got enabled") the greeting waits for the loader to be
     gone AND for the AudioContext to have been 'running' for HUBG.settle s (a hub reached before the first tap waits for the tap -- never dropped, never
     played twice), then HUBG.delay s, with the clip decoded; if the context drops back (an unlock / resume cycle) the wait starts over */
  /* (2010, Colin: "Daddy's home should play right after the camera swivels to show his hero") it waits for the STAGE entry's camera swing to FINISH (05za
     CONIN), then that moment is its CUE: audio running -> it plays now; still locked -> it waits FTU.qMax ms for the unlock (the first tap only unlocks,
     00 FTU) and plays the moment audio runs, from its start; past that it is DROPPED (HUBG.wait 'dropped'). FTU OFF = the old wait (settle + delay). */
  let runT = 0, waited = false, cueT = 0; const go = () => { const now = performance.now(); if (typeof PLOAD !== 'undefined' && PLOAD.on) { runT = 0; setTimeout(go, 250); return; }
    if (FTU.on) { let swing = false; try { swing = !!(CONIN.ph && CONIN.ph !== 'done') || !!(CONIN.want && CON.on && CON.st === 'hall'); } catch (e) {} if (!HUBG.sw0) HUBG.sw0 = now; if (now - HUBG.sw0 > 9000) swing = false; /* never stuck on a swing that never comes */ if (swing) { HUBG.wait = 'swing'; setTimeout(go, 50); return; }
      if (!cueT) cueT = now; if (!AC || AC.state !== 'running') { if (now - cueT > FTU.qMax) { HUBG.wait = 'dropped'; CUEQ.dropped++; return; } HUBG.wait = 'audio'; waited = true; setTimeout(go, 30); return; }
      const late = (FTU.tapT || now) - cueT; if (waited && late > FTU.qMax) { HUBG.wait = 'dropped'; CUEQ.dropped++; return; }   /* unlocked, but by a tap past the window: dropped */
      HUBG.wait = ''; HUBG.cueMs = Math.round(Math.max(0, late)); const b = voBuf(clip); if (b && voOne(clip, .95)) { VO.annEnd = AC.currentTime + b.duration + .2; HUBG.n++; HUBG.at = performance.now(); } else if (tries++ < 70 && now - cueT < FTU.qMax + 3000) setTimeout(go, 100); return; }
    if (!AC || AC.state !== 'running') { runT = 0; HUBG.wait = 'audio'; waited = true; setTimeout(go, 200); return; } if (!runT) runT = now;
    if (now - runT < HUBG.settle * 1000) { setTimeout(go, 100); return; } HUBG.wait = '';
    setTimeout(() => { try { if (!AC || AC.state !== 'running') { runT = 0; setTimeout(go, 200); return; } const b = voBuf(clip); if (b && voOne(clip, .95)) { VO.annEnd = AC.currentTime + b.duration + .2; HUBG.n++; HUBG.at = performance.now(); } else if (tries++ < 70) setTimeout(go, 300); } catch (e) {} }, waited ? 0 : HUBG.delay * 1000); };   /* after an unlock: the settle (.7 s) is the stagger */
  go(); }
function sfxReadyGo() { if (hubHere() && HUBG.on) { hubGreet(); return 0; } /* (1783) the hub: the greeting instead */ if (FTU.on && !(AC && AC.state === 'running')) { sndQueue('ready-go', () => sfxReadyGo()); return 0; } /* (2010) locked: queued */ if (!AC) return 0; const buf = sndGet(SNDS.ready_go[0]); if (!buf) return 0; sfxPick('ready_go', .8, 1, 1, 0);
  if (VO.on) { annPlay('ready', .8); setTimeout(() => annPlay(Math.random() < .7 ? 'go' : 'fight', .95), Math.max(300, HURTSND.goAt * 1000 - 120)); } /* (VO) the announcer over the sting */ return buf.duration; }
// BUILD-IN (build 524, his: "this little tink-ting... when the blocks are falling out of the sky... constantly happening in the background"): it was
// sfxTick (a stone chip pitched UP, 1.2-1.5x: a metallic 'tink') on 12% of the REBUILD RAIN's landings (02_mega) and 30% of the VOXEL regrow's (02b),
// unthrottled. Now: a soft, low, muffled stone thock, at most one per BISND.gap s across the whole world, quieter with distance (squared), silent past
// BISND.far m. BISND.on = the perf panel's AUDIO > BUILD-IN SOUND: SOFT / OFF (santa.bisnd).
const BISND = { on: (() => { try { return localStorage.getItem('santa.bisnd') !== '0'; } catch (e) { return true; } })(), gap: .3, far: 40, vol: .22, t: -9 };
function sfxBuildIn(x, y, z) { if (!AC || !BISND.on) return; const now = AC.currentTime; if (now - BISND.t < BISND.gap) return;
  const P = player, d = Math.hypot(x - P.pos.x, y - P.pos.y, z - P.pos.z); if (!(d < BISND.far)) return; BISND.t = now + rand(0, .15); /* a little irregular, never a metronome */
  const k = 1 - d / BISND.far; sfxPick('build_in', BISND.vol * k * k * rand(.75, 1), .82, 1.02, .2); }
// THE FOOT JETS (build 531, his: "when she's using her FEET JETS there should be a little noise -- not as loud as the jetpack, subtle... a little plasma
// noise, or a 'wawawa'"): sfxFootJet(k, up) every frame the boots fire (04 bootFx; k 0..1 = their thrust, up = her upward speed). ONE voice: a recorded
// plasma-hiss loop through a bandpass + gain that a slow LFO (FJSND.lfo Hz) wobbles ('wawawa'); fades in over ~.1 s, out over ~.2 s; pitch rises a
// little with thrust / upward speed; FJSND.vol ~ 40% of the jetpack's; a tiny 'pfft' as it lights. WATCHDOG: every tick re-arms a fade-out .25 s ahead,
// so if the boots stop calling (enemies frozen, a menu, anything) it fades by itself. FJSND.on = AUDIO > FOOT JET SOUND (santa.fjsnd).
const FJSND = { on: (() => { try { return localStorage.getItem('santa.fjsnd') !== '0'; } catch (e) { return true; } })(), vol: .36, lfo: 1.6, v: null, lit: false };
// (build 731, his: "I want a cooler plasma thing, something more sexy on the ears"): the loop is now a smooth, warm recorded THRUSTER (a soft roar bed +
// an airy hiss + a faint shimmer, no crackle). The bandpass + 'wawawa' are gone: a LOWPASS that opens with thrust (warm in the hover hang, brighter in a
// dash), a slow, shallow shimmer (FJSND.lfo Hz, +-6% level) instead of the wobble, softer fades (in ~.15 s, out ~.3 s), quieter in the hover hang.
function sfxFootJet(k = 1, up = 0) { if (!AC) return; const t = AC.currentTime, want = FJSND.on ? clamp(k, 0, 1) : 0;
  if (want < .05) { if (FJSND.v) { const g = FJSND.v.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .1); } FJSND.lit = false; return; }
  if (!FJSND.v) { const f = AC.createBiquadFilter(), g = AC.createGain(), lfo = AC.createOscillator(), lf = AC.createGain(), lg = AC.createGain(); f.type = 'lowpass'; f.Q.value = .5; f.frequency.value = 2400; g.gain.value = 0;
    const w = AC.createGain(); w.gain.value = 1; f.connect(g); g.connect(w); const src = sndLoop('loop_footjet', f); if (!src) return; w.connect(OUT());
    lfo.frequency.value = FJSND.lfo; lf.gain.value = 250; lg.gain.value = .06; lfo.connect(lf); lf.connect(f.frequency); lfo.connect(lg); lg.connect(w.gain); lfo.start(); /* a gentle shimmer on a SECOND gain stage, so main 0 = true silence */
    FJSND.v = { src, f, g, lfo }; }
  if (!FJSND.lit) { FJSND.lit = true; sfxPick('fj_pfft', .2, .85, .95, .1); }
  const V = FJSND.v, lift = clamp(up / 6, 0, 1), g = V.g.gain;
  g.cancelScheduledValues(t); g.setTargetAtTime(FJSND.vol * (.45 + .55 * want), t, .05); g.setTargetAtTime(0, t + .25, .1); /* in ~.15 s; the watchdog fade (~.3 s) if no tick follows */
  V.src.playbackRate.setTargetAtTime(.9 + .16 * want + .08 * lift, t, .1); V.f.frequency.setTargetAtTime(1500 + 3500 * want + 1000 * lift, t, .1); V.lfo.frequency.setTargetAtTime(FJSND.lfo + .8 * want, t, .3); }
// HER MELEE VOICE (build 564, his: "little noises for her when she does a melee -- action noises, like she's doing karate... NOT those hurt noises"):
// sfxMeleeVoice(kind) -- 'kiai' (a SMASH launch: the kick / punch), 'fin' (the smash FINISHER: always, a sharper, louder kiai), 'swing' (a sword / regular
// melee swing: a kiai or a light effort), 'light' (the air slam, the slide tackle start, the lip pop: a light effort / breath). Never on every move:
// MVSND.chance (~65%) except the finisher; one per MVSND.cd s so chains don't stack; pitch +-5%; no immediate repeat; mixed BELOW the impacts.
// MVSND.on = AUDIO > MELEE VOICE: ON / OFF (santa.mvsnd).
const MVSND = { on: (() => { try { return localStorage.getItem('santa.mvsnd') !== '0'; } catch (e) { return true; } })(), chance: .65, cd: .25, t: -9, kiai: .42, light: .3, jump: .3, djump: .45, land: .6, landK: .3, pickup: .5 };
function sfxMeleeVoice(kind = 'swing') { try { CHAT.meleeAt = performance.now() / 1000; } catch (e) {} /* (BARKS) a melee / launch kill = T3 */ if (!AC || !MVSND.on) return; const now = AC.currentTime; if (now - MVSND.t < MVSND.cd) return;
  const fin = kind === 'fin'; if (!fin && Math.random() > MVSND.chance) return; MVSND.t = now;
  if (fin) { voicePlay('big', MVSND.kiai, 1.0, 1.05); return; } /* (build 648) the current hero's voice: a finisher shout (or a louder kiai) */
  const k = kind === 'kiai' || (kind === 'swing' && Math.random() < .55); voicePlay(k ? 'kiai' : 'light', k ? MVSND.kiai : MVSND.light, .95, 1.05); }
// (build 648) a JUMP: now and then a light effort (MVSND.jump of jumps), sharing the melee voice's cooldown
function sfxVoiceJump(dbl = false) { if (!AC || !MVSND.on || Math.random() > (dbl ? MVSND.djump : MVSND.jump)) return; const now = AC.currentTime; if (now - MVSND.t < MVSND.cd) return; MVSND.t = now; voicePlay(dbl ? 'djump' : 'jump', MVSND.light * (dbl ? 1 : .85), .96, 1.06); } /* (870) jump / double jump slots */
// (build 870) the optional voice slots: a hard landing (k 0..1 = how hard; only the bigger ones), a pickup, the victory jig. Silent for a set without the slot.
function sfxVoiceLand(k) { if (!AC || !MVSND.on || k < MVSND.landK || Math.random() > MVSND.land || !voiceHas('land')) return; const now = AC.currentTime; if (now - MVSND.t < MVSND.cd) return; MVSND.t = now; voicePlay('land', MVSND.light * (.8 + .6 * k), .95, 1.03); }
function sfxVoicePickup() { if (!AC || !MVSND.on || Math.random() > MVSND.pickup || !voiceHas('pickup')) return; const now = AC.currentTime; if (now - MVSND.t < .8) return; MVSND.t = now; voicePlay('pickup', MVSND.light * 1.1, .97, 1.03); }
function sfxVoiceTaunt() { if (!AC || !MVSND.on || !voiceHas('taunt')) return; MVSND.t = AC.currentTime; voicePlay('taunt', MVSND.kiai, .98, 1.02); }
function sfxCrateOpen() { sfxPick('crate_open', .7, .96, 1.05); }
function sfxPistol() { // his: "doesn't sound like a gun" (two .22s) -> four shots of a real 9 mm (CZ), rotated
  sfxSet('shot', .55, .95, 1.05);
}
function noiseBuf(sec) { const b = AC.createBuffer(1, AC.sampleRate * sec, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
// PISTOL TYPES (build 687; RECORDED since build 730 -- his, on the 687 synths: "really stupid... did you pull those from our sound library or just make
// them with like 10-bit whatever?"). sfxGun(type, ev, o) -- type 'classic' | 'plasma' | 'laser' | 'rail' | 'ray'; ev 'fire' | 'hit' | 'charge' (rail:
// returns a handle {stop()}) | 'cancel'. o (optional): { d: metres from the player (quieter with distance, silent past 45 m), mat: the surface for
// classic hits (sfxBullet), dur: the rail charge time s, vol }. classic = the recorded 9 mm (sfxPistol) + the material bullet impacts (sfxBullet).
// The others play the gn_* sets: LAYERED recorded one-shots built offline by tools/sfx_impacts.py (a filtered real 9 mm transient + a Kenney sci-fi body
// + recorded electricity; the RAY's core is a real theremin; the RAIL adds an explosion crunch, a sub boom and a struck-metal ring), 3 variations each
// (no immediate repeat) + pitch +-5%. VOICE LIMITS: GUNSND.cap concurrent per type+event (the oldest fades out in ~40 ms), at most one per GUNSND.gap s.
// All are levelled to the same loudness (mean -17 dB) as the other recorded sets; GUNSND.lvl trims each.
const GUNSND = { vol: 1, cap: 3, gap: .035, live: {}, last: {}, chg: null,
  lvl: { plasma: .6, plasma_hit: .55, laser: .5, laser_hit: .45, rail: .8, rail_hit: .65, rail_charge: .45, ray: .55, ray_hit: .5 } };
function gunPlay(set, vol, rate, key, when = 0) { const L = SNDS[set]; if (!L) return null; let i = Math.floor(Math.random() * L.length); if (i === SLAST[set] && L.length > 1) i = (i + 1) % L.length; SLAST[set] = i;
  const buf = sndGet(L[i]); if (!buf) return null; const t = AC.currentTime, Q = GUNSND.live[key] || (GUNSND.live[key] = []);
  for (let k = Q.length - 1; k >= 0; k--) if (Q[k].end < t) Q.splice(k, 1);
  while (Q.length >= GUNSND.cap) { const o = Q.shift(); try { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, .012); o.s.stop(t + .08); } catch (e) {} }
  const g = AC.createGain(), s = AC.createBufferSource(); g.gain.value = vol; g.connect(OUT()); s.buffer = buf; s.playbackRate.value = rate; s.connect(g); s.start(Math.max(t, when));
  const V = { g, s, end: Math.max(t, when) + buf.duration / rate }; Q.push(V); return V; }
function sfxGun(type = 'classic', ev = 'fire', o = {}) { if (!AC) return null; type = String(type || 'classic').toLowerCase();
  if (ev === 'cancel') { if (GUNSND.chg) GUNSND.chg.stop(.06); return null; }
  const dist = o.d || 0; if (type === 'classic' || !SNDS['gn_' + type]) { if (ev === 'fire') sfxPistol(); else if (ev === 'hit') sfxBullet(o.mat || 'rock', dist); return null; }
  const near = clamp(1 - dist / 45, 0, 1); if (near <= 0) return null; const att = (.2 + .8 * near * near) * (o.vol || 1) * GUNSND.vol;
  const t = AC.currentTime, key = type + ev, sub = ev === 'fire' ? type : type + '_' + ev, set = 'gn_' + sub; if (!SNDS[set]) return null;
  if (ev === 'charge') { if (GUNSND.chg) GUNSND.chg.stop(.03); const d = o.dur || 1, len = 1.15, rate = clamp(len / d, .75, 1.35), late = Math.max(0, d - len / rate);
    const V = gunPlay(set, GUNSND.lvl[sub] * att, rate, key, t + late); if (!V) return null; /* the charge PEAKS at its end: timed so the peak lands on the shot */
    const H = { done: false, stop(rel = .05) { if (H.done) return; H.done = true; const n = AC.currentTime; try { V.g.gain.cancelScheduledValues(n); V.g.gain.setTargetAtTime(0, n, rel / 3); V.s.stop(n + rel + .05); } catch (e) {} if (GUNSND.chg === H) GUNSND.chg = null; } };
    GUNSND.chg = H; return H; }
  if (t - (GUNSND.last[key] || -9) < GUNSND.gap) return null; GUNSND.last[key] = t;
  if (ev === 'fire' && type === 'rail' && GUNSND.chg) GUNSND.chg.stop(.02);
  gunPlay(set, (GUNSND.lvl[sub] || .5) * att, rand(.95, 1.05), key); return null; }
// GUN SOUNDS: CLASSIC / SYNTH (build 828, his: "flip a switch and make all of the gun noises sound kind of like Geometry Wars weapons... cool sci-fi
// SYNTHWAVE CYBER weapons"). GSYN.on (AUDIO > GUN SOUNDS, santa.gunsyn; default SYNTH) swaps every gun's shot for the gs_* set synthesised OFFLINE by
// tools/sfx_synthguns.py (no runtime synthesis): pistol / dual (the pistol set, lighter + higher) / uzi / auto rifle / rifle (the big release 'pew-THOOM') /
// shotgun (a chunky burst) / the MG (its own synth start / loop / tail, sfxMG kind 's') / rocket launch / the seekers (whoosh + lock beeps) / the
// explosion / the grenade throw. Levelled to the classic sets (GSYN.g trims the rest); +-pitch per shot. Bots + other players' shots follow the switch.
const GSYN = { on: (() => { try { return localStorage.getItem('santa.gunsyn2') === '1'; } catch (e) { return false; } })(), /* (build 830, his: 'I don't like the new sound... switched to classic and it still doesn't change') CLASSIC is the default again, under a fresh key so every phone resets to it */
  g: { gs_pistol: 1.7, gs_uzi: 1.3, gs_auto: 1.4, gs_rifle: 1.55, gs_shotgun: 1.4, gs_rocket: 1.35, gs_seek: 1.35, gs_boom: 1.45, gs_throw: 1.25 } };
function gsyn(set, vol, r0, r1) { if (!GSYN.on) return false; return !!sfxSet(set, vol * (GSYN.g[set] || 1), r0, r1); }
// a gun's shot in SYNTH (v = the distance factor for others' shots); false = CLASSIC (or the file not decoded yet) -> the caller plays its own
function gsynFire(GN, v = 1) { if (!GSYN.on || typeof GUNS === 'undefined' || !GN) return false;
  const W = GUNS, s = GN === W.pistol ? ['gs_pistol', 1, .94, 1.06] : GN === W.dual ? ['gs_pistol', .85, 1.06, 1.18] : GN === W.uzi ? ['gs_uzi', 1, .93, 1.08] : GN === W.rifle_auto ? ['gs_auto', 1, .94, 1.06]
    : GN === W.rifle ? ['gs_rifle', 1, .96, 1.04] : GN === W.shotgun ? ['gs_shotgun', 1, .95, 1.05] : GN === W.mg ? ['gs_auto', .9, .9, .98] : null;
  if (!s) return false; return gsyn(s[0], (GN.vol || .5) * s[1] * v, s[2], s[3]); }
// MACHINE-GUN SOUND candidates (build 760, his: "that very specific signature machine gun sound -- it's kind of almost SOFT... can we PREVIEW some
// machine gun noises? ... that nice satisfying 'brrrrr'"). sfxMG(kind, ev, o): kind 'a'..'f' (or its name: minigun / lmg / plasma / chain / deep /
// rotary; omitted = MGSND.pick, persisted in santa.mgsnd); ev 'start' (the spin-up / first kick, then the loop takes over by itself), 'loop' (keep firing:
// idempotent, call it every frame or every shot -- it starts the loop if needed and feeds the WATCHDOG), 'stop' (the loop fades in 40 ms + the TAIL:
// the last round's real echo + the barrel wind-down). o (optional): { d: metres from the player (quieter with distance, silent past 60 m), vol }.
// If no start / loop call arrives for MGSND.dog s the loop stops by itself (with its tail). One gun voice at a time (a new start replaces the old).
// Files: audio/mg_<k>_start / _loop / _tail.mp3, built by tools/sfx_mg.py from REAL full-auto recordings (The Free Firearm Sound Library, CC0):
// shots sliced from PPSh / AK-47 / Carl Gustav bursts, re-sequenced at each kind's cyclic rate with per-shot pitch / gain / timing jitter, looped
// seamlessly (the loop plays [MGSND.pad, MGSND.pad + len]).
const MGSND = { pad: .1, dog: .35, vol: .8, v: null,
  pick: (() => { try { return localStorage.getItem('santa.mgsnd') || 'a'; } catch (e) { return 'a'; } })(), /* (build 775, his: MINIGUN is the one) the default when no preview pick is saved */
  K: { a: { name: 'MINIGUN', lead: .51, len: 1.4 }, b: { name: 'LMG', lead: .3, len: 1.6 }, c: { name: 'PLASMA CHAINGUN', lead: .255, len: 1.615 },
       d: { name: 'CHAIN-GUN', lead: .825, len: 1.575 }, e: { name: 'DEEP BRRRT', lead: .0501, len: 1.4028 }, f: { name: 'HEAVY ROTARY', lead: .399, len: 1.386 }, s: { name: 'SYNTH', lead: .47, len: 1.4 } }, /* (build 828) s = the SYNTH gun set's MG */
  alias: { minigun: 'a', lmg: 'b', plasma: 'c', chain: 'd', chaingun: 'd', deep: 'e', brrrt: 'e', rotary: 'f' } };
function mgKind(k) { k = String(k || MGSND.pick).toLowerCase(); k = MGSND.alias[k] || k; return MGSND.K[k] ? k : 'f'; }
function mgBuf(k, part) { const L = SNDS['mg_' + k + '_' + part]; return L ? sndGet(L[0]) : null; }
function mgStopNow(V, t, tail) { if (!V || V.done) return; V.done = true; clearTimeout(V.dogT);
  try { V.g.gain.cancelScheduledValues(t); V.g.gain.setValueAtTime(V.g.gain.value, t); V.g.gain.linearRampToValueAtTime(0, t + .04); } catch (e) {}
  for (const s of V.srcs) { try { s.stop(t + .06); } catch (e) {} }
  if (tail) { const b = mgBuf(V.k, 'tail'); if (b) { const g = AC.createGain(), s = AC.createBufferSource(); g.gain.value = V.v; g.connect(OUT()); s.buffer = b; s.playbackRate.value = V.rate; s.connect(g); s.start(t); } }
  if (MGSND.v === V) MGSND.v = null; }
function mgDog(V) { clearTimeout(V.dogT); V.dogT = setTimeout(() => { if (!V.done && AC) mgStopNow(V, AC.currentTime, true); }, MGSND.dog * 1000); }
function mgLoopSrc(V, when) { const b = mgBuf(V.k, 'loop'); if (!b) return; const K = MGSND.K[V.k], s = AC.createBufferSource(); s.buffer = b; s.loop = true;
  s.loopStart = MGSND.pad; s.loopEnd = MGSND.pad + K.len; s.playbackRate.value = V.rate; s.connect(V.g); s.start(when, MGSND.pad); V.srcs.push(s); V.looping = true; }
function sndStopFire(tag) { /* (1932) the firing loops cut the moment she can't fire (pause, K.O.): the MG voice -> its tail; the jet's nose gun shares it */
  try { if (MGSND.v && AC) mgStopNow(MGSND.v, AC.currentTime, true); } catch (e) {} try { if (typeof MG !== 'undefined') MG.sndOn = false; } catch (e) {} try { if (typeof JSND !== 'undefined') JSND.firing = false; } catch (e) {} MGSND.stopTag = tag; }
function sfxMG(kind, ev = 'start', o = {}) { if (!AC) return null; const k = mgKind(kind), t = AC.currentTime, V0 = MGSND.v;
  if (ev === 'stop') { if (V0) mgStopNow(V0, t, true); return null; }
  const near = clamp(1 - (o.d || 0) / 60, 0, 1), vol = MGSND.vol * (o.vol || 1) * (.15 + .85 * near * near);
  if (ev === 'loop' && V0 && V0.k === k && !V0.done) { V0.v = vol; V0.g.gain.setTargetAtTime(vol, t, .05); mgDog(V0); return V0; }
  if (V0) mgStopNow(V0, t, false);
  const g = AC.createGain(); g.gain.value = vol; g.connect(OUT()); const V = { k, g, v: vol, srcs: [], done: false, looping: false, rate: rand(.985, 1.015) }; MGSND.v = V;
  const sb = ev === 'start' ? mgBuf(k, 'start') : null;
  if (sb) { const s = AC.createBufferSource(); s.buffer = sb; s.playbackRate.value = V.rate; s.connect(g); s.start(t); V.srcs.push(s); mgLoopSrc(V, t + MGSND.K[k].lead / V.rate); }
  else mgLoopSrc(V, t);
  mgDog(V); return V; }
// (build 329) the EXPLOSION, the THROW and the WHOOSH are recorded now (xboom / throw / whoosh sets); before the files decode they are silent, no synth
function sfxBoom(power, dist, at = null) { if (!AC) return; const fall = SFXW.fall && at, vol = (fall ? 1 : clamp(1.2 - dist / 40, .15, 1)) * .95 * Math.min(1.3, power), lo = power > 1.2 ? .78 : power < .6 ? 1.05 : .88;
  sfxSet('xboom', vol, lo, lo + .14, fall ? at : null, true); }   /* (2032) at: a world blast -> local hearing, the BIG reach (60 m), no 15 % floor everywhere */
function sfxThrow() { if (gsyn('gs_throw', .5, .92, 1.08)) return; sfxSet('throw', .5, .9, 1.1); }
function sfxWhoosh() { sfxSet('whoosh', .45, .9, 1.1); }
// (build 174, his: "standard AI-made noises -- replace them"): every little helper plays a RECORDED CC0 set (audio/); (build 329) the synth
// fallbacks are gone -- before the files decode they are silent. thud -> ground / knock hits, pickup -> the Korajin power-up, tick -> a stone chip, clink -> a metal ping.
function sfxThud() { sfxSet('imp_knock', .45, .85, 1.05); }
function sfxPickup() { sfxSet('powerup', .55, 1.05, 1.2); }
function sfxTick() { sfxSet('imp_rock', .12, 1.2, 1.5); }
function sfxClink() { sfxSet('ping', .3, 1.1, 1.3); }
// FULL-CHARGE CLINK (build 1059, his: "at FULL charge it needs a satisfying clink ... something that feels nice on the brain"): ONE sound for 'full, let go now'
// on every held charge -- the rising rocket / uppercut (05g rktTick) and the slingshot bomb pull (gsKnob's last notch). A small struck-bell 'ting'
// (audio/fc_clink.mp3, tools/sfx_clink.py), played once at the instant of full, with the charge's own flash + a light haptic at the call site.
// The grenade COOK is not one of these: its full = the fuse runs out (a warning, not 'release now'). Perf AUDIO > FULL-CHARGE CLINK ON / OFF (santa.fcclink).
const FCLINK = { on: (() => { try { return localStorage.getItem('santa.fcclink') !== '0'; } catch (e) { return true; } })(), vol: .6 };
function sfxFullCharge(old) { if (FCLINK.on && sfxSet('fc_clink', FCLINK.vol, .995, 1.005)) return; if (old) old(); }
{ const T = setInterval(() => { try { if (AC && sndWarm('fc_clink') && sndWarm('fc_revolver') && sndWarm('fc_cock')) clearInterval(T); } catch (e) {} }, 1000); }
/* (1481, Colin's 4th ask: the full-charge click 'still so subtle ... nothing like a revolver clicking into place like in the movies') THE CHARGE CLICK: at the
   slam charge's FULL (05g rktTick, once: RKT.fullFx), audio/fc_cock -- the hammer pulled back, the cylinder's 3-tick ratchet, the heavy 'ka-CHUNK' with a
   sub thump and a small-room ring (tools/sfx_cock.py), kept 16-bit (JXA3). LOUD: its own gain STRAIGHT to the output (not through the master limiter,
   which would squash its transient), the music ducked ~4 dB for .3 s under it. Perf PLAYER & MOVES: CHARGE CLICK NEW / OLD (OLD = the 1418 revolver
   click) and CHARGE CLICK VOL. (santa.cclk, santa.cclkv) */
const CCLK = { mode: (() => { try { return localStorage.getItem('santa.cclk') === 'OLD' ? 'OLD' : 'NEW'; } catch (e) { return 'NEW'; } })(),
  vol: (() => { try { const v = parseFloat(localStorage.getItem('santa.cclkv')); return isFinite(v) ? v : .9; } catch (e) { return .9; } })(), n: 0 };
function sfxChargeClick() { if (!AC || AC.state !== 'running') return false; const buf = sndGet('fc_cock'); if (!buf) return false;
  const g = AC.createGain(); g.gain.value = CCLK.vol * (VOL > 0 ? VOL : 0); g.connect(AC.destination); const s = AC.createBufferSource(); s.buffer = buf; s.connect(g);
  s.onended = () => { try { g.disconnect(); } catch (e) {} }; s.start(); CCLK.n++;
  try { const m = typeof MUSIC !== 'undefined' ? MUSIC : null; if (m && m.g && !(typeof WARMUP !== 'undefined' && WARMUP.musicHeld)) { const G = m.g.gain, now = AC.currentTime, lo = m.vol * .63;
      G.cancelScheduledValues(now); G.setValueAtTime(G.value, now); G.linearRampToValueAtTime(lo, now + .02); G.setValueAtTime(lo, now + .3); G.linearRampToValueAtTime(m.vol, now + .5); } } catch (e) {}
  return true; } /* decoded AHEAD (sndGet decodes on first ask): the first full charge already clinks */
// NAME-CARD MECHANISM (his: "a robotic retracting noise, like a conveyor belt, every time the card switches"): the fighter-select card (08e chbCardTick)
// drops into its slot (~.18 s), latches, and the next one rises (~.32 s). Synth, no files: sfxCard('down', s) = a RETRACT whirr (a falling servo
// saw through a lowpass + a gear-tooth rattle: band noise chopped by a square LFO, both sweeping DOWN); 'latch' = a low chunk under the tsfx latch click;
// 'up', s = the EXTEND whirr (the same, sweeping UP, the rattle speeding up) ending in a small settle tick. Each sound runs on its own bus; a new one
// CHOKES the last (15 ms fade), so fast flicks never stack. Levels sit under the menu music. Perf AUDIO > CARD SOUND ON / OFF (santa.cardsnd).
const CARDSND = { on: (() => { try { return localStorage.getItem('santa.cardsnd') !== '0'; } catch (e) { return true; } })(), vol: .55, bus: null, nb: null,
  style: (() => { try { return localStorage.getItem('santa.cardstyle') === 'SERVO' ? 'SERVO' : 'THROATY'; } catch (e) { return 'THROATY'; } })(), styles: ['THROATY', 'SERVO'] }; /* (his: "a better, THROATIER option") THROATY = cardThroat (default), SERVO = the 1230 whirr */
function sfxCard(kind, dur = .2) { if (!CARDSND.on) return; let ac; try { ac = audio(); } catch (e) { return; } if (!ac || ac.state !== 'running') return;
  const t0 = ac.currentTime + .004, V = CARDSND.vol;
  if (kind !== 'latch' && CARDSND.bus) { const b = CARDSND.bus; try { b.gain.cancelScheduledValues(t0); b.gain.setValueAtTime(b.gain.value, t0); b.gain.linearRampToValueAtTime(0, t0 + .015); } catch (e) {} setTimeout(() => { try { b.disconnect(); } catch (e) {} }, 120); }
  const bus = ac.createGain(); bus.gain.value = 1; bus.connect(OUT()); if (kind !== 'latch') CARDSND.bus = bus;
  if (!CARDSND.nb) { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; CARDSND.nb = b; }
  const end = t0 + dur, stop = [];
  if (CARDSND.style === 'THROATY') { cardThroat(ac, bus, kind, t0, dur, V); return; }
  if (kind === 'latch') { /* a low chunk: a short lowpassed noise thump + a dropping sine */
    const s = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = CARDSND.nb; lp.type = 'lowpass'; lp.frequency.value = 520; g.gain.setValueAtTime(.5 * V, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + .07);
    s.connect(lp); lp.connect(g); g.connect(bus); s.start(t0); s.stop(t0 + .08);
    const o = ac.createOscillator(), g2 = ac.createGain(); o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(55, t0 + .06); g2.gain.setValueAtTime(.35 * V, t0); g2.gain.exponentialRampToValueAtTime(.0001, t0 + .08);
    o.connect(g2); g2.connect(bus); o.start(t0); o.stop(t0 + .09); return; }
  const upK = kind === 'up', env = (g, peak) => { g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + .018); g.gain.setValueAtTime(peak, Math.max(t0 + .02, end - .05)); g.gain.exponentialRampToValueAtTime(.0001, end + .02); };
  /* the servo: a saw through a lowpass, sweeping */
  const o = ac.createOscillator(), lp = ac.createBiquadFilter(), go = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(upK ? 95 : 210, t0); o.frequency.exponentialRampToValueAtTime(upK ? 230 : 85, end);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(upK ? 700 : 1400, t0); lp.frequency.exponentialRampToValueAtTime(upK ? 1500 : 500, end); lp.Q.value = 4; env(go, .16 * V); o.connect(lp); lp.connect(go); go.connect(bus); stop.push(o);
  /* the conveyor rattle: band noise chopped by a square LFO (gear teeth) */
  const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), gn = ac.createGain(), am = ac.createGain(), lfo = ac.createOscillator(), ld = ac.createGain();
  s.buffer = CARDSND.nb; s.loop = true; bp.type = 'bandpass'; bp.Q.value = 2.2; bp.frequency.setValueAtTime(upK ? 900 : 2600, t0); bp.frequency.exponentialRampToValueAtTime(upK ? 2400 : 800, end);
  lfo.type = 'square'; lfo.frequency.setValueAtTime(upK ? 38 : 64, t0); lfo.frequency.linearRampToValueAtTime(upK ? 72 : 34, end); ld.gain.value = .5; am.gain.value = .5; lfo.connect(ld); ld.connect(am.gain);
  env(gn, .3 * V); s.connect(bp); bp.connect(am); am.connect(gn); gn.connect(bus); stop.push(s, lfo);
  for (const n of stop) { n.start(t0); n.stop(end + .05); }
  if (upK) { /* the settle tick at the top */ const k = ac.createBufferSource(), hp = ac.createBiquadFilter(), gk = ac.createGain(); k.buffer = CARDSND.nb; hp.type = 'bandpass'; hp.frequency.value = 3800; hp.Q.value = 3;
    gk.gain.setValueAtTime(.0001, end - .01); gk.gain.exponentialRampToValueAtTime(.28 * V, end); gk.gain.exponentialRampToValueAtTime(.0001, end + .025); k.connect(hp); hp.connect(gk); gk.connect(bus); k.start(end - .01); k.stop(end + .04); } }
// THROATY (his, on 1230's servo whirr: "a better, THROATIER option"): an industrial LIFT, not a servo. A geared MOTOR GROWL (two detuned saws + a sub
// square at ~45-90 Hz through a resonant lowpass, soft-clipped for grit) under a chunky RATCHET of the conveyor links (discrete teeth: a lowpassed noise knock +
// a little low thump each, slow + big, spaced wider as the drop slows / tighter as the lift strains up); 'latch' = a HEAVY thunk (a deep sine drop + a low
// noise slam + a dull metal clank); 'up' = the growl rising and STRAINING (pitch climbs, the filter opens, a slight wobble), ending on a low settle clunk.
function cardThroat(ac, bus, kind, t0, dur, V) { const nb = CARDSND.nb, end = t0 + dur, r = () => .96 + Math.random() * .08;
  const knock = (at, f, peak, d = .05, type = 'lowpass') => { const s = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; bf.type = type; bf.frequency.value = f; bf.Q.value = type === 'bandpass' ? 2.5 : .9;
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + .003); g.gain.exponentialRampToValueAtTime(.0001, at + d); s.connect(bf); bf.connect(g); g.connect(bus); s.start(at, Math.random() * .6); try { s.stop(at + d + .02); } catch (e) {} };
  const thump = (at, f0, f1, peak, d) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + d * .8); g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(g); g.connect(bus); o.start(at); o.stop(at + d + .02); };
  if (kind === 'latch') { const k = r(); thump(t0, 95 * k, 36 * k, .62 * V, .17); knock(t0, 320 * k, .55 * V, .11); knock(t0 + .004, 720 * k, .18 * V, .045, 'bandpass'); knock(t0 + .03, 260 * k, .14 * V, .07); return; }
  const up = kind === 'up', k = r();
  /* the motor */
  const sh = ac.createWaveShaper(); { const n = 512, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * 2.6); } sh.curve = c; }
  const lp = ac.createBiquadFilter(), gm = ac.createGain(); lp.type = 'lowpass'; lp.Q.value = 7;
  lp.frequency.setValueAtTime((up ? 150 : 420) * k, t0); lp.frequency.exponentialRampToValueAtTime((up ? 460 : 170) * k, end);
  const f0 = (up ? 44 : 88) * k, f1 = (up ? 92 : 46) * k, oscs = [['sawtooth', 1], ['sawtooth', 1.012], ['square', .5]].map(([ty, m]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f0 * m, t0); o.frequency.exponentialRampToValueAtTime(f1 * m, end); g.gain.value = ty === 'square' ? .5 : .45; o.connect(g); g.connect(sh); return o; });
  if (up) { const w = ac.createOscillator(), wg = ac.createGain(); w.frequency.value = 9; wg.gain.value = 3 * k; w.connect(wg); for (const o of oscs) wg.connect(o.frequency); oscs.push(w); } /* the strain: a slight wobble */
  sh.connect(lp); lp.connect(gm); gm.connect(bus);
  gm.gain.setValueAtTime(.0001, t0); gm.gain.exponentialRampToValueAtTime(.34 * V, t0 + .025); gm.gain.setValueAtTime(.34 * V, Math.max(t0 + .03, end - .05)); gm.gain.exponentialRampToValueAtTime(.0001, end + .03);
  for (const o of oscs) { o.start(t0); o.stop(end + .05); }
  /* the ratchet: discrete conveyor teeth */
  let t = t0 + .01, per = (up ? .095 : .055) * k; while (t < end - .015) { const u = (t - t0) / dur; knock(t, (up ? 700 + 500 * u : 1100 - 450 * u) * k, .3 * V, .045); thump(t, 140 * k, 90 * k, .16 * V, .04); t += per; per *= up ? .86 : 1.22; }
  if (up) { thump(end, 120 * k, 60 * k, .3 * V, .08); knock(end, 400 * k, .22 * V, .06); } }
// ACTIVE RELOAD STINGERS (09h arSfx -> sfxAR(k)): synth, each detuned a little per play. 'perfect' = a crisp bright PING (a struck-bell pair, 1.76 / 4.86 kHz,
// + a quick upward sparkle + a hard click, then a smaller ping a fifth up 60 ms later: the reward); 'good' = a softer two-note confirm (triangle, short);
// 'jam' = a dull metal CLUNK (a low noise slam + a dropping 140 Hz body + a dead bandpassed clank, then a grinding after-knock); 'done' = a light mag-seat
// click-click. Returns false without audio (the caller keeps its old sound).
function sfxAR(k) { let ac; try { ac = audio(); } catch (e) { return false; } if (!ac || ac.state !== 'running') return false;
  if (!CARDSND.nb) { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; CARDSND.nb = b; }
  if (k === 'perfect' || k === 'good') sfxReloadCut(); /* the reload finished early: its mechanism sound stops */
  const t0 = ac.currentTime + .004, o = OUT(), r = .96 + Math.random() * .08;
  const tone = (at, f, peak, d, type = 'sine', f1 = null) => { const os = ac.createOscillator(), g = ac.createGain(); os.type = type; os.frequency.setValueAtTime(f * r, t0 + at); if (f1) os.frequency.exponentialRampToValueAtTime(f1 * r, t0 + at + d * .6);
    g.gain.setValueAtTime(.0001, t0 + at); g.gain.exponentialRampToValueAtTime(peak, t0 + at + .003); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + d); os.connect(g); g.connect(o); os.start(t0 + at); os.stop(t0 + at + d + .02); };
  const nz = (at, f, q, peak, d, type = 'bandpass') => { const s = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = CARDSND.nb; s.loop = true; bf.type = type; bf.frequency.value = f * r; bf.Q.value = q;
    g.gain.setValueAtTime(.0001, t0 + at); g.gain.exponentialRampToValueAtTime(peak, t0 + at + .002); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + d); s.connect(bf); bf.connect(g); g.connect(o); s.start(t0 + at, Math.random() * .6); try { s.stop(t0 + at + d + .02); } catch (e) {} };
  if (k === 'perfect') { nz(0, 5200, 3, .3, .012); tone(0, 1760, .2, .38); tone(0, 4860, .07, .16); tone(0, 2200, .06, .05, 'triangle', 3300); tone(.06, 2640, .13, .3); tone(.06, 7290, .035, .1); }
  else if (k === 'good') { nz(0, 3800, 3, .16, .01); tone(0, 1175, .1, .14, 'triangle'); tone(.05, 1568, .08, .16, 'triangle'); }
  else if (k === 'jam') { nz(0, 380, .8, .5, .12, 'lowpass'); tone(0, 140, .34, .16, 'sine', 70); nz(.004, 620, 4, .22, .07); nz(.09, 300, .9, .2, .07, 'lowpass'); nz(.15, 260, .9, .14, .06, 'lowpass'); }
  else { nz(0, 3400, 4, .2, .009); nz(.035, 2600, 4, .15, .01); tone(.035, 180, .08, .04); }
  return true; }
setTimeout(() => { if (window.JAX) window.JAX.oscg = OSCG; if (window.JAX) { window.JAX.sfxtest = (s, v) => sfxSet(s || 'powerup', v || .8); window.JAX.agline = agLine; window.JAX.agt = AGT; window.JAX.ag = AG; window.JAX.master = () => MASTER; window.JAX.cclk = () => sfxChargeClick(); window.JAX.ball = { BALLSND, play: (k, v) => sfxBall(k, v, null) }; window.JAX.sndbuf = n => sndGet(n); window.JAX.skroll = SKSND; window.JAX.hubg = HUBG; window.JAX.ftu = FTU; window.JAX.mech = MECH; window.JAX.lateq = LATEQ; window.JAX.thuna = THUNA; window.JAX.ftuP = () => { let ci = ''; try { ci = (CONIN.ph || (CONIN.want ? 'want' : '')) + (CONIN.ph ? ':' + CONIN.t.toFixed(2) : ''); } catch (e) {} return { y: +player.pos.y.toFixed(3), vy: +player.vel.y.toFixed(3), gnd: !!player.grounded, conin: ci, ac: AC ? AC.state : 'none' }; }; window.JAX.cueq = CUEQ; window.JAX.goalsnd = GOALSND; window.JAX.pad = { PADSND, press: () => padMechPress(), release: () => padMechRelease(), arm: () => padMechArm() }; window.JAX.sndname = b => { for (const n in SND) if (SND[n] === b) return n; return '?'; }; window.JAX.lhush = LHUSH; window.JAX.lockclk = { LOCKCLK, play: w => sfxLockClick(w), peak: () => { const b = sndGet('fc_cock'); if (!b) return -1; const d = b.getChannelData(0); let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); return m; } }; window.JAX.sndt = () => ({ ...SNDT, raw: Object.values(SNDS).flat().filter(n => jxaIs(SNDRAW[n])).length, all: Object.values(SNDS).flat().length, rawMB: +(Object.values(SNDRAW).reduce((a, b) => a + ((b && b.byteLength) || 0), 0) / 1e6).toFixed(2) }); window.JAX.sndcat = c => { const P = player.pos; switch (c) { /* (1507) a debug probe: one REAL call per sound category (the restore test) */
    case 'explosion': sfxBoom(1.2, 4); return true; case 'boom set': return !!sfxSet('boom', .9); case 'gun synth sub': return !!gsyn('gs_boom', .9, .9, 1);
    case 'gun': return !!sfxGun('classic', 'fire'); case 'rifle': return !!sfxSet('rifle', .8); case 'impact': return !!sfxImpact('stone', true); case 'bullet hit': sfxBullet('metal', 3); return true;
    case 'debris': sfxDebris(null); return true; case 'kill sting (osc sub)': kfSting(true); return true; case 'robot': return !!robotSfx('hurt', null, { force: true });
    case 'footstep': sfxStep(P.x, P.y, P.z, 1); return true; case 'enemy step': return !!enemyStep(P.x + 2, P.y, P.z, 1.5); case 'ui': return !!sfxSet('ui', .7);
    case 'announcer VO': return !!annPlay('first'); case 'charge click': return sfxChargeClick(); } return false; }; window.JAX.sndlist = () => Object.keys(SND).filter(n => SND[n]).map(n => [n, SND[n].length, SND[n].numberOfChannels, SND[n].sampleRate]); window.JAX.ac = () => AC; } if (window.JAX) window.JAX.audioinfo = () => ({ ac: AC && AC.state, sr: AC && AC.sampleRate, master: MASTER && MASTER.gain.value, snd: Object.keys(SND).length, raw: Object.values(SNDRAW).filter(Boolean).length, q: SNDQ, chk: AUDCHK, ann: ANNCHK, heal: AUDHEAL, sfxh: SFXH, agline: agLine(), agt: { chain: AGT.chain, bad: AGT.bad, badN: AGT.badN, pkL: AGT.pkL, stL: AGT.stL, adv: AGT.adv, mchain: AGT.mchain, walks: AGT.walks }, sel: typeof selecting !== 'undefined' ? selecting : null, pcm: Object.values(SND).reduce((s, b) => s + (b ? b.length * b.numberOfChannels * 4 : 0), 0), q2: { bytes: SNDQ.bytes, ev: SNDQ.ev, lite: SNDQ.lite, rates: [...new Set(Object.values(SND).filter(Boolean).map(b => b.sampleRate + 'x' + b.numberOfChannels))].join(',') }, ch2: Object.values(SND).filter(b => b && b.numberOfChannels > 1).length, unl: AUDIOUNL.ev, sess: navigator.audioSession ? navigator.audioSession.type : 'n/a' }); if (window.JAX) window.JAX.audioRestart = audioRestart; if (window.JAX) window.JAX.rktfull = rktFull; if (window.JAX) window.JAX.arsfx = sfxAR; if (window.JAX) window.JAX.cardsnd = { sfxCard, CARDSND }; if (window.JAX) window.JAX.tosssnd = { sfxToss, TOSSND }; }, 0); /* debug */
// TITLE GUN TOSS SOUNDS (his: the hero flips the pistol from one hand to the other between menu steps, 08 TGA.toss): sfxToss('throw', T) = a light SWOOSH
// as the gun leaves the hand (band noise sweeping up then down; level + pitch with the toss: T = its time, ~.75 s); sfxToss('catch') = a crisp gun-into-PALM
// smack (a short bright noise slap + a small body thump), a metallic CLICK-settle ~45 ms later as the fingers close (two filtered ticks + a tiny ping), and a
// soft hand/leather RUSTLE under it. Every call is detuned a few % at random so the repeat never tires. Levels sit well under the menu music.
// Perf AUDIO > TOSS SOUNDS ON / OFF (santa.tosssnd; OFF = the old whoosh + latch).
const TOSSND = { on: (() => { try { return localStorage.getItem('santa.tosssnd') !== '0'; } catch (e) { return true; } })(), vol: .5 };
function sfxToss(kind, T = .75) { if (!TOSSND.on) return; let ac; try { ac = audio(); } catch (e) { return; } if (!ac || ac.state !== 'running') return;
  if (!CARDSND.nb) { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; CARDSND.nb = b; }
  const t0 = ac.currentTime + .004, V = TOSSND.vol, r = () => .94 + Math.random() * .12, o = OUT();
  const nz = (at, dur, type, f, q, peak, att = .004, fEnd = null) => { const s = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = CARDSND.nb; s.loop = true; s.playbackRate.value = r(); /* loop: the AG guard drops a 4th one-shot of one buffer inside .1 s (the catch layers 4); stop() bounds it */
    bf.type = type; bf.Q.value = q; bf.frequency.setValueAtTime(f, t0 + at); if (fEnd) bf.frequency.exponentialRampToValueAtTime(fEnd, t0 + at + dur);
    g.gain.setValueAtTime(.0001, t0 + at); g.gain.exponentialRampToValueAtTime(peak, t0 + at + att); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + dur);
    s.connect(bf); bf.connect(g); g.connect(o); s.start(t0 + at, Math.random() * .5); try { s.stop(t0 + at + dur + .02); } catch (e) {} return bf; };
  if (kind === 'throw') { const h = clamp(T / .75, .6, 1.5), k = r(), d = .26 * Math.sqrt(h);
    const bf = nz(0, d, 'bandpass', 700 * k, 1.6, .16 * V * Math.min(1.2, h), d * .45); bf.frequency.exponentialRampToValueAtTime(2600 * k / Math.sqrt(h), t0 + d * .45); bf.frequency.exponentialRampToValueAtTime(1000 * k, t0 + d);
    nz(.03, d * .7, 'highpass', 4500 * k, .7, .03 * V, d * .3); return; }
  if (kind === 'catch') { const k = r();
    nz(0, .035, 'bandpass', 2400 * k, .9, .34 * V, .0015);               /* the palm SMACK */
    { const os = ac.createOscillator(), g = ac.createGain(); os.frequency.setValueAtTime(190 * k, t0); os.frequency.exponentialRampToValueAtTime(95 * k, t0 + .045); g.gain.setValueAtTime(.22 * V, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + .06); os.connect(g); g.connect(o); os.start(t0); os.stop(t0 + .07); } /* its body */
    nz(.012, .11, 'bandpass', 1300 * k, .6, .05 * V, .02);               /* the hand / leather rustle under it */
    const c = .045 * r(); nz(c, .012, 'bandpass', 4300 * k, 4, .16 * V, .001); nz(c + .016 * r(), .012, 'bandpass', 6100 * k, 5, .1 * V, .001); /* the CLICK-settle: two ticks */
    { const os = ac.createOscillator(), g = ac.createGain(); os.type = 'triangle'; os.frequency.value = 3150 * k; g.gain.setValueAtTime(.035 * V, t0 + c); g.gain.exponentialRampToValueAtTime(.0001, t0 + c + .03); os.connect(g); g.connect(o); os.start(t0 + c); os.stop(t0 + c + .035); } } }

// ROCKET FULL CLICK (his: "a big, satisfying METAL GEAR CLICKING INTO PLACE ... so he knows to let go"): the rising rocket's charge (05g) calls rktFull(old)
// ONCE at full. Synth: three quick ratchet teeth closing in (bandpassed noise ticks, accelerating), then the LOCK: a heavy low clunk (a lowpassed noise slam
// + a 110 -> 45 Hz body) with a ringing steel clank (a mid band + a high resonant ring), then a short servo whine that settles (a saw glide through a band).
// Punchy + distinct from the charge's rising 'powerup' ticks (they already drop to 55 % once full). Perf AUDIO > ROCKET FULL CLICK ON / OFF (santa.rktfull);
// OFF = the old FULL-CHARGE CLINK path (the old() it is handed).
const RKTFULL = { on: (() => { try { return localStorage.getItem('santa.rktfull') !== '0'; } catch (e) { return true; } })(), vol: .8 };
function rktFull(old) { if (!RKTFULL.on) { if (old) old(); return; } let ac; try { ac = audio(); } catch (e) { ac = null; } if (!ac || ac.state !== 'running') { if (old) old(); return; }
  if (!CARDSND.nb) { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; CARDSND.nb = b; }
  const t0 = ac.currentTime + .004, V = RKTFULL.vol, o = OUT(), r = .97 + Math.random() * .06;
  const nz = (at, d, type, f, q, peak) => { const s = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = CARDSND.nb; s.loop = true; bf.type = type; bf.frequency.value = f * r; bf.Q.value = q;
    g.gain.setValueAtTime(.0001, t0 + at); g.gain.exponentialRampToValueAtTime(peak * V, t0 + at + .002); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + d); s.connect(bf); bf.connect(g); g.connect(o); s.start(t0 + at, Math.random() * .6); try { s.stop(t0 + at + d + .02); } catch (e) {} };
  const tone = (at, d, type, f0, f1, peak, att = .003) => { const os = ac.createOscillator(), g = ac.createGain(); os.type = type; os.frequency.setValueAtTime(f0 * r, t0 + at); if (f1) os.frequency.exponentialRampToValueAtTime(f1 * r, t0 + at + d * .8);
    g.gain.setValueAtTime(.0001, t0 + at); g.gain.exponentialRampToValueAtTime(peak * V, t0 + at + att); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + d); os.connect(g); g.connect(o); os.start(t0 + at); os.stop(t0 + at + d + .02); return os; };
  for (const [at, f] of [[0, 2000], [.032, 2300], [.056, 2600]]) nz(at, .018, 'bandpass', f, 5, .32);          /* the ratchet teeth */
  const L = .075; nz(L, .14, 'lowpass', 380, .9, .75); tone(L, .18, 'sine', 110, 45, .55);                       /* the LOCK: the heavy clunk */
  nz(L + .002, .09, 'bandpass', 950, 3, .35); nz(L + .004, .32, 'bandpass', 2350, 24, .22);                       /* the steel clank + its ring */
  { const os = tone(L + .1, .26, 'sawtooth', 520, 1350, .05, .03), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 3; os.disconnect(); const g = ac.createGain();
    g.gain.setValueAtTime(.0001, t0 + L + .1); g.gain.exponentialRampToValueAtTime(.06 * V, t0 + L + .13); g.gain.exponentialRampToValueAtTime(.0001, t0 + L + .36); os.connect(bp); bp.connect(g); g.connect(o); } /* the servo whine tail */
  try { if (typeof haptic === 'function') setTimeout(() => haptic(12), 75); } catch (e) {} }
function sfxLaunch() { sfxSet('launch', .75, .92, 1.08); } /* (build 329) a punch + the motor roar (was a noise sweep) */

// ---------------------------------------------------------------- input: two floating pads (left = body, right = verb) + keyboard/mouse
const input = { move: new THREE.Vector2(), aim: new THREE.Vector2(), aiming: false, firing: false, jump: false, roll: false, rollQ: 0, rollDir: new THREE.Vector2(), swing: false, swingQ: 0, swingDir: new THREE.Vector2(), swingAim: new THREE.Vector2() /* (SMASH chain) the pad's right stick at an X press */ };
// weapons: the RPG (hold the right stick past half = auto-fire) and the GRENADE (hold to aim the arc, release to throw)
const WEAPONS = ['pistol', 'dual', 'uzi', 'arc', 'ink', 'rifle', 'rifle_auto', 'mg', 'shotgun', 'rpg', 'homing', 'grenade']; /* (shotgun, 05g SG) */ /* (mg) the heavy machine gun (05g MG) */ /* (his: "its own weapon ... HEAT-SEEKING rockets") 'homing' rides the RPG's launcher + pose */ // the PISTOL is the starting gun (his, build 50); the select stage still shows the shouldered RPG
let wpn = 0; /* (his: "an idle pose with the pistol instead") the select stage shows her relaxed pistol idle */
// (build 188) HOLSTER: d-pad DOWN puts every weapon away (weapon() = 'none': no gun shows or fires, melee still works); any swap draws again
const HOL = { on: false };
// AIM DOWN SIGHTS (build 188, his: "hold L -- the camera eases in a little, the crosshair tightens, she slows a bit, the auto rifle gets more accurate"):
// k eases 0..1 while LT (or the right mouse button) is held; read by the camera (fov + distance), the crosshair, move speed and gun spread
const ADS = { on: false, k: 0, fov: .72, dist: .62, move: .7, spread: .25 };
const weapon = () => HOL.on ? 'none' : WEAPONS[wpn];
const isPis = () => weapon() === 'pistol' || weapon() === 'dual' || weapon() === 'uzi' || weapon() === 'arc' || weapon() === 'ink'; /* (1029) the ARC GUN: one-handed too */ /* (12j) the INK JET: the pistol's hold */ /* (uzi) one-handed: the pistol's hold + gun (05g UZI swaps its model) */ // (build 189) DUAL pistols ride every pistol rule
const DUAL = { side: 'A', next: 'R' };
const isTube = () => weapon() === 'rpg' || weapon() === 'homing'; /* the launcher weapons */
const isGun = () => isTube() || weapon() in GUNS;
const isLong = () => weapon() === 'rifle' || weapon() === 'rifle_auto' || weapon() === 'mg' || weapon() === 'shotgun';
const throwReq = new THREE.Vector3(); // x, y = stick, z = 1 pad / 2 mouse / 0 none
const wbtn = document.getElementById('wswap');
// RB HOLD (his: "she doesn't play the grenade throw animation. You also can't press and hold -- he should be able to press and hold the button"):
// RB down = her weapon goes away, the throw clip winds up and HOLDS, the arc shows to the crosshair's point; RB up = the throw plays through
// and the grenade leaves at its release frame. A tap is the same, just quick. QN.thr = this throw (from any weapon) is still playing.
const QN = { held: false, thr: false }; setTimeout(() => { if (window.JAX) window.JAX.QN = QN; }, 0);
const nadeQuick = () => QN.held || (QN.thr && player.throwT < THROW.end);
function qnTarget(out) { const P = player; if (!TPS.tgt) return null; if (GF.local && typeof gfL === 'function') gfL(TPS.tgt, out); else out.copy(TPS.tgt); /* (cube) TPS.tgt is a WORLD point (the camera's ray); quickNade runs in her face's frame */ const dx = out.x - P.pos.x, dz = out.z - P.pos.z, d = Math.hypot(dx, dz);
  const mx = typeof gb !== 'undefined' && gb && gb.sling && typeof SLSHOT !== 'undefined' ? SLSHOT.max + 1 : 24; /* (12d) the sling reaches further */ if (d > mx) { out.x = P.pos.x + dx / d * mx; out.z = P.pos.z + dz / d * mx; out.y = GF.local ? Math.min(out.y, P.pos.y) : groundUnder(out.x, out.z, 50); } QN.dbg = { w: TPS.tgt.toArray().map(v => +v.toFixed(2)), l: out.toArray().map(v => +v.toFixed(2)), p: P.pos.toArray().map(v => +v.toFixed(2)), loc: !!GF.local }; return out; } /* (cube) clamped: kept on her face's plane, never 'the ground' of the flat world */
function quickNade() { return gravLocalDo(quickNade0); }
/* (his, the CUBE ZONE: 'trying to throw a grenade just doesn't; it just puts the grenade on the ground') tpsTarget works in HER frame (GF.local: its ray, the floor test,
   the cube's solids) -- the update runs it there. The bomb button's TAP (touch: no crosshair running) called it from outside, in the WORLD frame: off the flat world the
   floor test is the city's street (y 0), so the crosshair's point came out 300 m under the cube (and quickNade read it as a point in her frame: the throw went up off
   the top face, down off a side). Now (09 tpsTarget) off the flat world in the world frame its ray stops on the cube's solid, never the city's street, and qnTarget maps
   the world point into her frame (gfL) before the lob is solved there. */
function tpsTargetHere() { return tpsTarget(); } // (build 238) off the flat world: aimed in her frame (TPS.tgt + nadePend are in it)
function quickNade0() { // RB: a grenade thrown straight at the crosshair's point (max 24 m), whatever she holds
  const P = player; if (nadeCd > 0 || P.rollT > 0 || !TPS.tgt) return; const t = qnTarget(new THREE.Vector3()), dx = t.x - P.pos.x, dz = t.z - P.pos.z;
  P.yaw = Math.atan2(dx, dz); P.throwYaw = P.yaw; P.throwT = 0; P.nadePend = t; QN.thr = true; nadeCd = .55; sfxWhoosh(); }
function setWeapon(i) {
  wpn = ((i % WEAPONS.length) + WEAPONS.length) % WEAPONS.length;
  for (const el of wbtn.querySelectorAll('[data-w]')) el.classList.toggle('on', el.dataset.w === weapon());
}
// THE WEAPON SLIDER (his, build 77: "press on it and slide it up and down... a highlighted weapon... the satisfying click from Korajin's title
// menu as it passes each weapon... slide-throw to the top or bottom"): press anywhere on the pill and drag -- the highlight follows the
// thumb slot by slot with Korajin's tick; let go = that weapon; a quick FLING up / down throws it to the top (pistol) / bottom (grenade);
// a plain tap on a slot picks it.
const WSL = { fling: .9, flingMin: 18 }; let wsl = null;
// (his: "it can go up in vertical mode and go left or right in widescreen") LANDSCAPE lays the rack out as a ROW (index.html): the drag / fling
// then reads the pointer's X instead of its Y (wco)
const wrow = () => innerWidth > innerHeight;
const wco = e => wrow() ? e.clientX : e.clientY;
function wslot(y) { const sl = [...wbtn.querySelectorAll('[data-w]')].filter(el => el.style.display !== 'none' && getComputedStyle(el).display !== 'none'), /* (build 362) only the carried slots; returns a WEAPONS index */ r = wbtn.getBoundingClientRect(), row = wrow(), a = row ? r.left : r.top, L = row ? r.width : r.height; const i = Math.floor((y - a - 4) / ((L - 8) / sl.length)); return WEAPONS.indexOf(sl[clamp(i, 0, sl.length - 1)].dataset.w); }
function wshow(i) { [...wbtn.querySelectorAll('[data-w]')].forEach(el => el.classList.toggle('hover', WEAPONS.indexOf(el.dataset.w) === i)); }
wbtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); wbtn.setPointerCapture(e.pointerId);
  const i = wslot(wco(e)); wsl = { id: e.pointerId, i, y0: wco(e), hist: [[performance.now(), wco(e)]] }; wbtn.classList.add('drag'); wshow(i); sfxSet('ui', .55, 1.05, 1.15); });
wbtn.addEventListener('pointermove', e => { if (!wsl || e.pointerId !== wsl.id) return; e.preventDefault(); e.stopPropagation();
  wsl.hist.push([performance.now(), wco(e)]); while (wsl.hist.length > 2 && performance.now() - wsl.hist[0][0] > 90) wsl.hist.shift();
  const i = wslot(wco(e)); if (i !== wsl.i) { sfxSet('ui', .6, i > wsl.i ? .95 : 1.15, i > wsl.i ? 1.0 : 1.2); wsl.i = i; wsl.moved = 1; wshow(i); } });
function wslEnd(e) { if (!wsl || e.pointerId !== wsl.id) return; e.preventDefault(); e.stopPropagation();
  const h = wsl.hist, now = performance.now(), a = h[0], v = (wco(e) - a[1]) / Math.max(1, now - a[0]); let i = wsl.i;
  if (Math.abs(v) > WSL.fling && Math.abs(wco(e) - wsl.y0) > WSL.flingMin) { const vis = [...wbtn.querySelectorAll('[data-w]')].filter(el => el.style.display !== 'none' && getComputedStyle(el).display !== 'none'); i = WEAPONS.indexOf(vis[v < 0 ? 0 : vis.length - 1].dataset.w); } // the slide-throw (build 362: to the first / last CARRIED slot)
  if (i !== wsl.i) { sfxSet('ui', .6, 1.2, 1.3); wshow(i); }
  wsl = null; wbtn.classList.remove('drag'); setTimeout(() => wshow(-1), 160);
  if (i !== wpn) swapTo(i); }
wbtn.addEventListener('pointerup', wslEnd); wbtn.addEventListener('pointercancel', wslEnd);
// THE SWAP: he reaches back over his shoulder (Mixamo "Grabbing Rifle From Behind The Shoulder", .38 -> 1.0 s: the hand behind the
// shoulder, measured with tools/throwscan.py), the weapon changes at the top of the reach, and the arm plays back -- ~.6 s, upper body
const SWAP = { from: .38, peak: 1.0, speed: 2.0 }; SWAP.half = (SWAP.peak - SWAP.from) / SWAP.speed;
const wswapEl = document.getElementById('wswap');
// THE GRENADE BUTTON (build 396, his: "I liked the grenade as its own individual button ... just BELOW the rail, the same size it was ... TAP = a
// quick throw, PRESS AND HOLD = aim, let go to release ... in the AIR, a tap DROPS a grenade straight below her, so it launches her up (a bomb jump),
// or you drop it on someone"). Its own 50 px round button under the weapon rail (the rail is guns only now), with the power-orb badge (#nadeq's).
//   ground TAP (< GBTN.tap s) = the quick throw at the aim (quickNade, the gun stays out) | HOLD = the aim arc to the aim point (QN.held, as the pad's RB),
//   RELEASE = throw | drag GBTN.off px off the button while holding = cancel | AIR TAP = a short-fuse grenade dropped straight down under her: the blast
//   itself does the BOMB JUMP (03_fx explode: her own grenade under her feet launches her straight up, never a knockdown / damage)
const GBTN = { tap: .2, R: 65, pad: 65, k: 1, ks: [.6, .8, 1, 1.2, 1.4, 1.6], dead: .2, minD: 3, maxD: 22, dropV: -7, dropFuse: .75, inset: 46 };
// (build 605, his: "why is it so big? Not the size of a normal one. I don't hate it, but..."): the fold-out ring is the size of the move / aim pads (.pad: 65 px
// radius) x GBTN.k (perf GREN STICK, .6-1.6, remembered). The knob reads as a FRACTION of the ring (gbTarget / gbAimInput divide by GBTN.R), so the throw distance +
// turn span the whole ring at any size -- the input scales, not the reach of the arc. (It was 115 px: in landscape nearly the screen's height.)
try { const k = +localStorage.getItem('santa.gstick'); if (GBTN.ks.includes(k)) GBTN.k = k; } catch (e) {} GBTN.R = Math.round(GBTN.pad * GBTN.k);
// (build 416, his: "when you press and hold, the grenade button FOLDS OUT into its own little JOYSTICK: holding = AIMING your throw, let go and she throws";
// and "while holding, her ARM should be UP ready to throw and she should be STRAFING ... as soon as you release, she throws her arm forward"):
//   HOLD (past GBTN.tap, or a drag) = a ring of GBTN.R px unfolds round the button with a knob under the thumb: the knob's direction (screen up = the
//   camera's forward) aims, its reach = the distance (GBTN.minD .. maxD m) -> TPS.tgt, which the existing quick-throw arc + landing marker follow live
//   (05 grenadeAim's QN path); she STRAFES facing it (input.aiming, the guns' aim-strafe) with the throw clip held at its wind-up (08 animate: cocked);
//   RELEASE = throw there; back inside the centre dead zone + release = cancel; a hold that never left the centre throws at the aim point.
const bombBtn = document.createElement('div'); bombBtn.id = 'bombbtn';
bombBtn.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><circle cx="11" cy="14" r="7" fill="#ffd0ee"/><path d="M15 8l3-3M17 3l1 2M20 4l-2 1M20 7l-2-1" stroke="#ffd0ee" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg><span></span>';
bombBtn.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right) + ' + GBTN.inset + 'px);width:50px;height:50px;border-radius:25px;display:none;align-items:center;justify-content:center;background:rgba(10,14,10,.3);border:1px solid rgba(255,255,255,.3);z-index:6;touch-action:none';
bombBtn.lastChild.style.cssText = 'position:absolute;right:-4px;top:-4px;min-width:15px;height:15px;border-radius:8px;font:800 10px/15px system-ui;color:#101018;text-align:center;pointer-events:none';
document.body.appendChild(bombBtn); let gb = null, bombPlaced = '';
// the folding stick (SVG; transform-only animation, no filters)
const gStick = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); function gsBuild() { const D = GBTN.R * 2 + 40, c = D / 2, kr = Math.min(27, Math.round(GBTN.R * .42));
  gStick.setAttribute('width', D); gStick.setAttribute('height', D); gStick.setAttribute('viewBox', '0 0 ' + D + ' ' + D); gStick.style.cssText = 'width:' + D + 'px;height:' + D + 'px;position:fixed;z-index:7;pointer-events:none;display:none;transform:scale(.35);opacity:0;transition:transform .12s ease-out,opacity .12s;overflow:visible';
  gStick.innerHTML = `<circle cx="${c}" cy="${c}" r="${GBTN.R}" fill="rgba(20,8,36,.28)" stroke="rgba(255,90,200,.75)" stroke-width="2.5"/><circle cx="${c}" cy="${c}" r="${GBTN.R * GBTN.dead}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5" stroke-dasharray="4 4"/>`
    + `<line class="slA" x1="${c}" y1="${c}" x2="${c}" y2="${c}" stroke="rgba(255,240,180,.85)" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round" style="display:none"/><line class="slL" x1="${c - kr}" y1="${c}" x2="${c}" y2="${c}" stroke="rgba(255,190,90,.9)" stroke-width="4" stroke-linecap="round" style="display:none"/><line class="slR" x1="${c + kr}" y1="${c}" x2="${c}" y2="${c}" stroke="rgba(255,190,90,.9)" stroke-width="4" stroke-linecap="round" style="display:none"/>`
    + `<line x1="${c}" y1="${c}" x2="${c}" y2="${c}" stroke="rgba(255,150,230,.7)" stroke-width="3" stroke-linecap="round"/><circle cx="${c}" cy="${c}" r="${kr}" fill="rgba(255,60,170,.55)" stroke="#fff" stroke-width="2"/>`;
  GBTN.kr = kr;
  if (!gStick.parentNode) document.body.appendChild(gStick); GBTN.c = c; } gsBuild();
function gsSize(k) { GBTN.k = k; GBTN.R = Math.round(GBTN.pad * k); try { localStorage.setItem('santa.gstick', String(k)); } catch (e) {} gsBuild(); bombPlaced = ''; }
function gsShow(on) { if (on && !BSLING.on) for (const e of gStick.querySelectorAll('.slA,.slL,.slR')) e.style.display = 'none'; if (on) { BSLING.notch = 0; const r = bombBtn.getBoundingClientRect(), D = GBTN.R * 2 + 40; gStick.style.left = (r.left + r.width / 2 - D / 2) + 'px'; gStick.style.top = (r.top + r.height / 2 - D / 2) + 'px'; gStick.style.display = 'block';
    requestAnimationFrame(() => { gStick.style.transform = 'scale(1)'; gStick.style.opacity = '1'; }); } else { gStick.style.transform = 'scale(.35)'; gStick.style.opacity = '0'; setTimeout(() => { if (!gb || !gb.stick) gStick.style.display = 'none'; }, 130); } }
/* (1020, his: "press the bomb button, then DRAG BACK like a SLINGSHOT ... pull distance = throw distance ... a stretched band on the pad ... her arm pulled back
   + a landing arc ... grab, pull, let go should feel great: a band stretch sound, a snap, haptic"): BOMB: SLINGSHOT (perf; CLASSIC = the fold-out aim stick,
   the default). The knob is the POUCH: the two band strands run from the fork (the ring's sides) to it, the throw goes the OPPOSITE way -- straight back
   = straight ahead, back-right = ahead-left -- and the pull's length (of the ring) is the distance, GREN.min .. GREN.max (the existing arc + landing marker
   follow it live; her throw arm is wound back while held). Stretch = a rising creak per notch of pull; release = a snap + a whoosh + a haptic.
   In the air the CLASSIC air drop still owns the button (09 AIRNADE), both modes */
const BSLING = { on: (() => { try { return localStorage.getItem('santa.bombmode2') !== 'classic'; } catch (e) { return true; } })(), notch: 0 }; /* (12d) on = BOTH: a pull BACK is the slingshot, a push forward the classic stick */
function gsKnob(kx, ky) { if (gb && gb.sling) slingDraw(kx, ky); const c = GBTN.c, L = gStick.lastChild, ln = gStick.children[2 + (BSLING.on || gStick.querySelector('.slA') ? 3 : 0)]; L.setAttribute('cx', c + kx); L.setAttribute('cy', c + ky); ln.setAttribute('x2', c + kx); ln.setAttribute('y2', c + ky); }
function slingDraw(kx, ky) { const c = GBTN.c, kr = GBTN.kr || 20, A = gStick.querySelector('.slA'), Lb = gStick.querySelector('.slL'), Rb = gStick.querySelector('.slR'); if (!A) return;
  for (const e of [A, Lb, Rb]) e.style.display = ''; Lb.setAttribute('x1', c - GBTN.R * .78); Lb.setAttribute('y1', c - 6); Rb.setAttribute('x1', c + GBTN.R * .78); Rb.setAttribute('y1', c - 6);
  for (const e of [Lb, Rb]) { e.setAttribute('x2', c + kx); e.setAttribute('y2', c + ky); } const l = Math.hypot(kx, ky), u = l > 1 ? 1 / l : 0, len = l * .9; A.setAttribute('x2', c - kx * u * len); A.setAttribute('y2', c - ky * u * len);
  const k = typeof ssPull === 'function' ? ssPull(kx, ky) : Math.min(1, l / GBTN.R); Lb.setAttribute('stroke-width', 4.5 - 2.5 * k); Rb.setAttribute('stroke-width', 4.5 - 2.5 * k); /* the band thins as it stretches */
  const n = Math.floor(k * 8); if (n > BSLING.notch) { if (n === 8) { sfxFullCharge(() => sfxSet('ui', .26, 1.25, 1.3)); haptic(12); try { gStick.animate([{ filter: 'brightness(2.2)', transform: gStick.style.transform + ' scale(1.08)' }, { filter: 'none', transform: gStick.style.transform }], { duration: 180 }); } catch (e) {} } /* (1059) FULL: the clink + a pop of the stick */
    else sfxSet('ui', .12 + .14 * k, .55 + .7 * k, .6 + .7 * k); } BSLING.notch = n; }
function gbDecide() { if (!gb || gb.decided || Math.hypot(gb.kx, gb.ky) <= 14) return; gb.decided = true; gb.sling = BSLING.on && !airArcOn() && !gb.air && gb.ky > 0 && gb.ky >= Math.abs(gb.kx) * .6; }
function gbOpen() { if (!gb || gb.stick || gb.air) return; if (airNadeOK() && AIRG.mode !== 'ARC+DOWN') { gb.air = true; airNadeAim(); return; } /* (build 677) in the air: a drag = the DROP AIM (09 AIRNADE) */ gb.stick = true; gbDecide(); /* (12d) pulled BACK = the slingshot (decided on the first real drag: a held press opens the stick before the thumb moves) */ GREN.d = (GREN.min + GREN.max) / 2; QN.held = true; gsShow(true); gsKnob(gb.kx, gb.ky); sfxSet('ui', .4, 1.2, 1.3); }
bombBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); if (selecting || gb) return; try { bombBtn.setPointerCapture(e.pointerId); } catch (er) {}
  const r = bombBtn.getBoundingClientRect(); gb = { id: e.pointerId, t0: performance.now(), cx: r.left + r.width / 2, cy: r.top + r.height / 2, kx: 0, ky: 0, stick: false, out: false }; });
bombBtn.addEventListener('pointermove', e => { if (!gb || e.pointerId !== gb.id) return; e.preventDefault(); let dx = e.clientX - gb.cx, dy = e.clientY - gb.cy; const l = Math.hypot(dx, dy);
  const lim = gb.sling && typeof ssRange === 'function' ? ssRange() : GBTN.R; if (l > lim) { dx *= lim / l; dy *= lim / l; } gb.kx = dx; gb.ky = dy; /* (12d) the sling pulls far past the ring */ if (!gb.stick && l > 14) gbOpen(); if (gb.stick && !gb.decided) gbDecide(); if (gb.stick) { if (l > GBTN.R * GBTN.dead) gb.out = true; gsKnob(dx, dy); } });
function gbEnd(e) { if (!gb || e.pointerId !== gb.id) return; e.preventDefault(); e.stopPropagation(); const G = gb; gb = null; QN.held = false; if (G.stick) gsShow(false);
  if (e.type === 'pointercancel' || selecting || !model) return;
  if (G.air) { airNadeRelease(); return; } /* (build 677) the aimed air drop */
  if (G.stick && G.sling && typeof slingRelease === 'function' && slingRelease(G)) return; /* (12d) the slingshot: straight from the pouch */
  if (G.stick) { gbTarget(G); airArcRelease(); if (G.sling) { sfxSet('whoosh', .55, 1.25, 1.4); sfxClink(); haptic(25); BSLING.notch = 0; } quickNade(); return; } // the aimed throw down the camera at the stick's distance (release: the arm whips through from the wind-up)
  if (!player.grounded && GF.kind === 'flat') gbDrop(); else { if (!TPS.on) tpsTargetHere(); quickNade(); } } // a TAP: the quick throw / the air drop
bombBtn.addEventListener('pointerup', gbEnd); bombBtn.addEventListener('pointercancel', gbEnd);
// (build 417, his: "you can still turn the camera LEFT and RIGHT, but FORWARD / BACKWARD -- the DISTANCE of the arc -- is mapped to a LIMITED range ...
// instead of reducing sensitivity you just have a range"): the stick's SIDEWAYS = the camera turn (the right stick's own turn curve + rate; she strafes
// facing the camera's forward), its UP / DOWN = the throw distance, full back .. full forward -> GREN.min .. GREN.max (centre = the middle), damped
// GREN.damp s. The arc always runs straight down the camera's forward: thumb wobble never swings it sideways.
const GREN = { min: 4, max: 16, damp: .08, turnDead: .15, d: 10 };
try { const g = JSON.parse(localStorage.getItem('santa.gren') || '{}'); if (g.min > 0) GREN.min = g.min; if (g.max > 0) GREN.max = g.max; } catch (e) {}
function gbTarget(G, dt = 0) { if (G.sling) { /* (12d) a sling pull stays a sling (she may leave the ground mid-pull) */ const P = player, l = Math.hypot(G.kx, G.ky), k = ssEase(ssPull(G.kx, G.ky)), m0 = GF.kind !== 'flat' ? 1 : GREN.min /* (cube, his: 'you can't drop it below you') a short pull lays it at her feet */, want = m0 + k * (SLSHOT.max - m0);
    GREN.d = dt > 0 ? GREN.d + (want - GREN.d) * (1 - Math.exp(-dt / GREN.damp)) : want; const ang = l > 4 ? Math.atan2(-G.kx, G.ky) : 0, a = camYaw - ang; /* pulled back-right -> thrown ahead-left */
    const T = TPS.tgt || (TPS.tgt = new THREE.Vector3()); if (GF.kind !== 'flat') return gbOnFace(T, a, GREN.d); const x = P.pos.x + Math.sin(a) * GREN.d, z = P.pos.z + Math.cos(a) * GREN.d; T.set(x, groundUnder(x, z, P.pos.y + 6), z); return T; }
  const P = player, v = clamp(-G.ky / GBTN.R, -1, 1), air = airArcOn(), mid = (GREN.min + GREN.max) / 2, mn = GF.kind !== 'flat' ? 1 : GREN.min /* (cube) the hold can drop it at her feet */, want = air ? (v >= 0 ? mid + v * (GREN.max - mid) : mid * (1 + v)) : mn + (v + 1) / 2 * (GREN.max - mn); /* (09c ARC+DOWN) in the air: neutral = mid, up = out, full DOWN = 0 (straight down) */
  GREN.d = dt > 0 ? GREN.d + (want - GREN.d) * (1 - Math.exp(-dt / GREN.damp)) : want;
  const T = TPS.tgt || (TPS.tgt = new THREE.Vector3()); if (GF.kind !== 'flat') return gbOnFace(T, camYaw, GREN.d);
  const fx = Math.sin(camYaw), fz = Math.cos(camYaw), x = P.pos.x + fx * GREN.d, z = P.pos.z + fz * GREN.d;
  T.set(x, groundUnder(x, z, P.pos.y + 6), z); return T; }
/* (his, the CUBE ZONE: the grenade button's throw) gbTarget placed its point with the FLAT world's maths (her x / z + the camera's heading, the city street's height under
   it): on a cube face that is 300 m below her. Off the flat world the point is laid out in HER frame -- along the camera's heading on her face's plane -- and
   handed back as a world point (TPS.tgt is world; qnTarget maps it into her frame again). */
const _gbL = new THREE.Vector3();
setTimeout(() => { if (window.JAX) window.JAX.gbDbg = () => (typeof gb !== 'undefined' && gb ? { kx: +(gb.kx || 0).toFixed(1), ky: +(gb.ky || 0).toFixed(1), stick: !!gb.stick, sling: !!gb.sling, air: !!gb.air, d: +GREN.d.toFixed(2) } : null); }, 0); /* (debug) the grenade button's hold */
function gbOnFace(T, a, d) { const P = player; gravLocalDo(() => { _gbL.set(P.pos.x + Math.sin(a) * d, P.pos.y, P.pos.z + Math.cos(a) * d); }); return gfW(_gbL, T); }
// readInput's tail: while the stick is out she aims (strafes) down the camera, the stick's sideways turns it, never fires
// GRENADE TURN (his, Dec 12: "while aiming you can't turn -- a range where you aim it like Angry Birds left and right, but far enough left or right she
// literally rotates, the camera rotates"). The 1121 edge turn was there but out of reach on a phone: it began at 0.65 x the pull range (~139 px) sideways,
// while the grenade button sits ~70 px from the right edge (a pull RIGHT could never turn) and the left took a long reach + was slow. Now the sideways offset is
// measured against the reach the thumb REALLY has on that side (to the screen edge, GTURN.margin px in, at most the pull range): inside GTURN.band of it = the
// Angry-Birds aim as before; past it the camera (and she, facing the throw) YAWS at a rate eased in from 0 at the band edge (^GTURN.curve) up to GTURN.max deg/s
// at the screen edge -- one continuous control, no snap; the arc keeps updating as it turns (gbTarget reads camYaw). Pulled left = thrown right = the view
// swings right (as 1121). GAMEPAD (RB charge): the right stick's x inside the band aims the throw up to GTURN.padAng deg off the camera (the pull's power kept),
// past it the same eased turn. Perf: GRENADE TURN EDGE / OFF, GRENADE TURN BAND, GRENADE TURN MAX. Debug: JAX.gturn.
const GTURN = { on: (() => { try { return localStorage.getItem('santa.gturn') !== 'OFF'; } catch (e) { return true; } })(), band: .55, max: 180, curve: 1.6, margin: 14, padAng: 35, last: 0, padC: (() => { try { return localStorage.getItem('santa.padNadeAim') !== 'OLD'; } catch (e) { return true; } })() };   /* PAD GRENADE AIM: CENTER (default; the arc stays on the screen's centre line, the stick turns the camera) / OLD (the stick swings the arc first) */
try { const o = JSON.parse(localStorage.getItem('santa.gturnv') || 'null'); if (o) { if (o.band >= .2 && o.band <= .9) GTURN.band = +o.band; if (o.max >= 45 && o.max <= 360) GTURN.max = +o.max; } } catch (e) {}
function gtRate(a) { const E = GTURN.band; return a <= E ? 0 : Math.pow(Math.min(1, (a - E) / (1 - E)), GTURN.curve) * GTURN.max * Math.PI / 180; }   /* rad/s */
function gtReach(G, side) { const R = typeof ssRange === 'function' ? ssRange() : GBTN.R, room = side < 0 ? G.cx - GTURN.margin : innerWidth - G.cx - GTURN.margin; return clamp(Math.min(R, room), 40, R); }
function gtTurn(G) { let r; if (G.pad) { const x = G.padRx || 0; r = GTURN.padC ? x * GTURN.max * Math.PI / 180 : Math.sign(x) * gtRate(Math.abs(x)); }   /* (Colin, Dec 16) PAD GRENADE AIM CENTER: the stick only turns the camera, linear, no dead band */   /* the stick right = the view right */
  else { const side = G.kx < 0 ? -1 : 1; r = -side * gtRate(Math.min(1, Math.abs(G.kx) / gtReach(G, side))); }   /* pulled left = thrown right = the view right */
  GTURN.last = r; return r / CTRL.rate; }   /* input.turn: x CTRL.rate in the camera code (10) */
setTimeout(() => { if (window.JAX) window.JAX.gturn = GTURN; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'GRENADE TURN: ' + (GTURN.on ? 'EDGE (aim inside the band, past it the camera turns, up to ' + GTURN.max + '°/s)' : 'OFF (no turn while aiming)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GTURN.on = !GTURN.on; try { localStorage.setItem('santa.gturn', GTURN.on ? 'EDGE' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'PAD GRENADE AIM: ' + (GTURN.padC ? 'CENTER (stays on the screen centre, stick turns the camera)' : 'OLD (stick swings the arc, then the camera)'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GTURN.padC = !GTURN.padC; try { localStorage.setItem('santa.padNadeAim', GTURN.padC ? 'CENTER' : 'OLD'); } catch (er) {} lc(); }); perfRow('GAMEPAD', c); }
  { const c = document.createElement('button'), lc = () => c.textContent = 'PAD GRENADE RANGE: ' + (GPNADE.pitch ? 'CAMERA (look up = far, down = short)' : 'HOLD (grows with the hold)'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GPNADE.pitch = !GPNADE.pitch; try { localStorage.setItem('santa.padNadeRange', GPNADE.pitch ? 'CAMERA' : 'HOLD'); } catch (er) {} lc(); }); perfRow('GAMEPAD', c); }
  const sv = () => { try { localStorage.setItem('santa.gturnv', JSON.stringify({ band: GTURN.band, max: GTURN.max })); } catch (e) {} l(); };
  if (typeof perfStep === 'function') { perfStep('GRENADE TURN BAND (x the thumb reach)', () => GTURN.band, x => { GTURN.band = x; sv(); }, .05, .2, .9, x => x.toFixed(2)); perfStep('GRENADE TURN MAX', () => GTURN.max, x => { GTURN.max = x; sv(); }, 15, 45, 360, x => x + '°/s'); } }, 0);
function gbAimInput() { if (!gb || !gb.stick) return; input.firing = false; input.aiming = true; input.aim.set(0, 1);
  if (gb.sling) { const l = Math.hypot(gb.kx, gb.ky); if (l > 4) input.aim.set(-gb.kx / l, gb.ky / l); { const a = typeof SLSHOT !== 'undefined' ? SLSHOT.turn : 0, c = Math.cos(a), s = Math.sin(a), x = input.aim.x, y = input.aim.y; input.aim.set(x * c - y * s, x * s + y * c); } /* (12d) she stands a little SIDE-ON to the pull, so the band reads past her from the chase camera */ input.turn = 0;
    if (GTURN.on) input.turn = gtTurn(gb); /* (Dec 12) GRENADE TURN: EDGE -- the band, then the eased turn (gtTurn) */ /* (1121, his: 'you need to be able to turn the camera when you get to the edges') a pull past the side EDGE turns the view toward the THROW (pulled left = thrown right = the view swings right), faster further out; the arc follows, so the aim sweeps all the way round */ gbTarget(gb, player.dtLast || .016); return; } /* she faces the throw; no camera turn */
  const h = clamp(gb.kx / GBTN.R, -1, 1), a = Math.abs(h); input.turn = a > GREN.turnDead ? Math.sign(h) * Math.pow((a - GREN.turnDead) / (1 - GREN.turnDead), CTRL.curve) : 0;
  gbTarget(gb, player.dtLast || .016); }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; // perf panel: GREN MIN / MAX (remembered: santa.gren)
  { const b = document.createElement('button'), lbl = () => b.textContent = 'BOMB: ' + (BSLING.on ? 'BOTH (pull back = SLINGSHOT)' : 'CLASSIC'); lbl(); /* (1020) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BSLING.on = !BSLING.on; try { localStorage.setItem('santa.bombmode2', BSLING.on ? 'both' : 'classic'); } catch (er) {} lbl(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  { const b = document.createElement('button'), lbl = () => b.textContent = 'GREN STICK x' + GBTN.k + ' (' + GBTN.R + ' px)'; lbl(); /* (build 605) the fold-out ring's size */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); }); b.addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); gsSize(GBTN.ks[(GBTN.ks.indexOf(GBTN.k) + 1) % GBTN.ks.length]); lbl(); }); row.insertBefore(b, row.firstChild); }
  for (const [k, lab] of [['max', 'GREN MAX'], ['min', 'GREN MIN']]) { const b = document.createElement('button'); const lbl = () => b.textContent = lab + ' ' + GREN[k] + ' m (tap +1, long-press -1)'; lbl();
    let t0 = 0; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); t0 = performance.now(); });
    b.addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); GREN[k] = clamp(GREN[k] + ((e.psDur ?? performance.now() - t0) > 450 ? -1 : 1), 1, 40); /* (491) e.psDur: the panel's tap guard re-sends a held press */ if (GREN.min > GREN.max - 1) GREN[k === 'min' ? 'max' : 'min'] = k === 'min' ? GREN.min + 1 : GREN.max - 1;
      try { localStorage.setItem('santa.gren', JSON.stringify({ min: GREN.min, max: GREN.max })); } catch (er) {} lbl(); document.querySelectorAll('#perf button').forEach(x => { if (x !== b && x.textContent.startsWith('GREN')) x.textContent = x.textContent.replace(/\d+ m/, GREN[x.textContent.startsWith('GREN MAX') ? 'max' : 'min'] + ' m'); }); });
    row.insertBefore(b, row.firstChild); } }, 0);
function gbDrop() { if (nadeCd > 0) return; const P = player; nadeCd = .45; // straight down under her, a short fuse: the bomb jump / a bomb on whoever is below
  adRelease(true, st => { /* (09c AIR DROP POSE) the quick flick: the grenade leaves her hand at the flick frame */
  throwGrenade(st ? st.clone() : new THREE.Vector3(P.pos.x, P.pos.y + .35, P.pos.z), new THREE.Vector3(P.vel.x * .25, GBTN.dropV, P.vel.z * .25), CHARGES.shift() || null); grenades.at(-1).fuse = GBTN.dropFuse; grenades.at(-1).drop = true; /* (568) sticky: keeps its short fuse (the bomb jump) */ nadeHud(); sfxWhoosh(); }); }
function bombBtnTick() { const row = wrow(), r = wswapEl.getBoundingClientRect(), mf = document.getElementById('mapframe'), k = row + ':' + Math.round(r.bottom) + ':' + Math.round(r.top) + ':' + Math.round(r.left) /* (927) the row grows LEFTWARDS as guns are picked up: the bomb has to follow its left end */ + ':' + innerWidth + ':' + (mf ? Math.round(mf.getBoundingClientRect().left) : 0); /* (605) + the map: the button sits left of it */
  if (k !== bombPlaced && r.height > 0) { bombPlaced = k; // just BELOW the rail (portrait: under its foot; landscape: under the row's right end)
    bombBtn.style.bottom = 'auto';
    // (build 499, his: "the grenade button sits just above-left of the right move / aim pad, and his thumb almost touches it while dragging the pads around"):
    // landscape: UP the right edge, just under the weapon row -- as high as the folding ring (GBTN.R) still fits on screen -- out of the pad's reach
    // (build 605, his 600 frame: it had crept back down into the right pad's circle -- the 115 px ring forced it low): with the pad-sized ring it sits just UNDER the
    // weapon row, at the row's left end, the ring still on screen; never lower than 45 % of the height (the pad's travel is below)
    if (row) { const mp = ['mapframe', 'minimap'].map(id => document.getElementById(id)).find(e => e && e.getBoundingClientRect().width > 0), mr = mp && mp.getBoundingClientRect(); /* the map (the pill sits under it) */
      const rf = document.getElementById('railfold'), rfr = rf && rf.offsetParent !== null ? rf.getBoundingClientRect() : null, rl = Math.min(r.left, rfr && rfr.width ? rfr.left : 1e9); /* (927, his landscape shot) the row's fold tab hangs 26 px off its LEFT end: the bomb clears the tab too */
      const cy = clamp(r.top + r.height / 2, GBTN.R + 22, Math.max(GBTN.R + 22, innerHeight * .45)), cx = Math.min(rl, mr && mr.bottom > cy - 30 ? mr.left : 1e9) - 14 - 25;
      bombBtn.style.top = Math.round(cy - 25) + 'px'; bombBtn.style.right = Math.round(Math.max(GBTN.R + 7, innerWidth - cx - 25)) + 'px'; } /* (605) LEFT of the weapon pill / the map, level with the pill but never below 45 % (the pad's travel); the ring on screen */
    else { bombBtn.style.top = Math.round(r.bottom + 8) + 'px'; /* (his, 506: 'on vertical it's way up there, I can't push it with my thumb') portrait is back under the rail's foot, in thumb reach -- his 497 note was about LANDSCAPE only */ bombBtn.style.right = 'calc(env(safe-area-inset-right) + ' + GBTN.inset + 'px)'; } }
  const want = selecting ? 'none' : 'flex'; if (bombBtn.style.display !== want) bombBtn.style.display = want;
  if (gb && !gb.stick && (performance.now() - gb.t0) / 1000 > GBTN.tap) gbOpen(); // held past a tap: the stick folds out
  const bg = QN.held && gb ? 'rgba(255,60,170,.55)' : 'rgba(10,14,10,.3)'; if (bombBtn.style.background !== bg) bombBtn.style.background = bg;
  const q = document.getElementById('nadeq'), b = bombBtn.lastChild; if (q && (b.textContent !== q.textContent || b.style.background !== q.style.background)) { b.textContent = q.textContent; b.style.background = q.style.background; } }
function swapTo(i) {
  i = loadoutPick(i); /* (build 362) only the guns she carries (05g LOAD) */
  if (selecting || !model || player.swapT < SWAP.half * 2) { setWeapon(i); player.swapTo = i; return; } /* (build 189) a swap mid-swap no longer snaps back to the old gun when the first one finishes */
  player.swapT = 0; player.swapTo = i; flourishSwapNote();
  // the PISTOL lives on her thigh: a swap to or from it reaches DOWN to the holster (procedural, pistolDraw), not over the shoulder
  player.swapPis = WEAPONS[((i % WEAPONS.length) + WEAPONS.length) % WEAPONS.length] === 'pistol' || isPis();
}
// the JET button: held = thrust. Only shown while the pack has fuel.
// THE JETPACK IS ON THE STICKS (his): jump, then press and HOLD either stick -- a touch that BEGINS IN THE AIR and stays down past
// JETHOLD is thrust (the left one still steers). A touch that began on the ground never thrusts, so running and jumping stay as they were.
const JETHOLD = 130; // ms -- a tap shorter than this is still the double jump
// AND ONLY THE STICK THAT STARTED THE JUMP (his, build 16): jumped with the right -> only a right hold flies; jumped with the left ->
// only a left hold, so steering with the left after a right-stick jump never lights it by accident.
/* (Colin, Dec 16: 'knocked into the air while shooting he instantly aims + shoots straight DOWN, the camera goes overhead, the jetpack fires -- I'm not pressing down')
   AIR INPUT FRESHNESS: an air aim-down / the air thumb pitch's snap / the jet only start from a press made AFTER she left the ground and after her last hit --
   never a hold that began on the ground (a held right-stick charge, the fire hold) or one carried through a hit / knockback. AIRS.t0 = when she left the ground
   (0 on it), AIRS.hitAt = her last hit (P.hitN bumps, a knockdown) */
const AIRS = { t0: 0, hitAt: -1e9, hitN: 0 };
function airsTick(now) { const P = player; if (P.grounded) AIRS.t0 = 0; else if (!AIRS.t0) AIRS.t0 = now; if ((P.hitN || 0) !== AIRS.hitN) { AIRS.hitN = P.hitN || 0; AIRS.hitAt = now; } if (P.kd) AIRS.hitAt = now; }
const GPAIR = { on: (() => { try { return localStorage.getItem('santa.gpair') !== 'OFF'; } catch (e) { return true; } })(), mode: 0 };   /* the pad's air aim: 0 forward, 1 down, 2 up */
const airsFresh = t => !!t && t >= AIRS.t0 && t > AIRS.hitAt;
setTimeout(() => { if (window.JAX) { window.JAX.AIRS = AIRS; window.JAX.GPAIR = GPAIR; } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'PAD AIR AIM (R3 in the air): ' + (GPAIR.on ? 'CYCLE (forward / down / up; LT = scope)' : 'OFF (LT = scope, no down shot)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GPAIR.on = !GPAIR.on; GPAIR.mode = 0; try { localStorage.setItem('santa.gpair', GPAIR.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('GAMEPAD', b); }, 0);
const padA = { t0: 0, held: false }, padJetHeld = () => padA.held && performance.now() - padA.t0 > JETHOLD && padA.t0 > AIRS.hitAt; // (build 187) the gamepad's A, held past JETHOLD (AIRS: never one held through a hit)
// (build 583, his: "when you press and hold jump after pressing it, she falls down a little before her jets kick in"): the held-jump HOVER (no jetpack
// fuel) no longer waits JETHOLD (130 ms of free fall): a touch begun in the air on the jump's pad catches her after HCATCH.delay (perf HOVER CATCH DELAY,
// default 60 ms); and if her double jump is still unused, that hold IS the double jump (fired the moment the hold is read) -- so "double jump and hold"
// rises, then the boots catch her at the top with no dip. A quick tap is still the plain double jump on release. With jetpack fuel: unchanged (JETHOLD).
/* (build 621, his: "if you just HOLD, it's looking for a THIRD press"): a touch hold in the air LATCHES -- once the press has passed its wait with the thumb still,
   it stays the held jump for as long as the finger is down (a resting thumb rolls / drifts: 601's 23 px travel limit dropped the hold mid-hover, and the
   hold-double's 16 px limit could miss the double, so the next press seemed to be needed); only a real stick move (> .8 of the pad) or a flick lets it go */
/* (build 626, his: "if I jump and hold on the stick, she doesn't do the jet feet"): EITHER stick counts -- only pads[jumpSide] (the thumb that tapped the
   jump) used to, so a hold on the other thumb never lit the boots. A pad's press counts once it began in the air after the jump and has passed its wait
   with the thumb still; a stick held since before the jump (steering) never does, and a real stick move / flick lets go */
function padHold(p, other) { if (!p || p.id === null || !(p.t0 > player.jumpAt - 120) || player.grounded) return false; /* (626) a press that began up to 120 ms before the jump was PROCESSED counts (the tap jumps on release; the update that lifts her runs a frame later -- a quick second press began 'on the ground' and was dead) */
  if (p.holdOK) return p.trav < .8;
  const w = (player.jumps < 2 && JET.fuel <= 0 ? Math.max(HCATCH.delay, HCATCH.holdDJ ? HCATCH.djHold : HCATCH.tapMax) : HCATCH.delay) + (other ? HCATCH.otherWait : 0); /* the other thumb (usually the steering one) must sit still a little longer: a thumb landing to steer is not a hold */
  const ok = !p.pend && p.trav < (other ? .3 : .4) && performance.now() - p.t0 > w * 1000; if (ok) { p.holdOK = true; if (!HCATCH.holdDJ) p.djDone = true; /* (build 630) a HOLD is the jet feet, so letting go is never a jump */ } return ok; }
/* (build 636, his: "the JETPACK works perfectly fine but the jet feet don't, when they're supposed to work the exact same"): the jet feet now read the
   hold EXACTLY as the jetpack does (jetHeldNow): the jump's own stick, a press that began in the air after the jump, held past JETHOLD (130 ms) -- no
   travel limit, no latch, no wait rules; and a release under JETHOLD in the air is the tap (the double jump), as with the jetpack. JET FEET INPUT on the
   panel: SAME AS JETPACK (default) / OLD (626-630's either-stick latch) */
/* (Colin, on 1962) HOLD-TO-FIRE ON: the jetpack / jet-feet hold is the LEFT pad -- a press begun in the air after the jump, held past JETHOLD (the stick still steers);
   the right pad's still hold only ARMS (once locked she fires, and firing in the air jets as before). HTF OFF: unchanged (the jump's own pad) */
const htfJetPad = () => { const p = pads.L; return p && p.id !== null && p.air && p.t0 > player.jumpAt && performance.now() - p.t0 > JETHOLD && !player.grounded ? p : null; };
const htfJetOn = () => { try { return htfOn(); } catch (e) { return false; } }; /* (htfOn is defined below: a typeof on it before that throws) */
const hoverPad = () => { if (htfJetOn()) return htfJetPad(); if (HCATCH.jetIn) { const p = pads[player.jumpSide]; return p && p.id !== null && p.air && p.t0 > player.jumpAt && performance.now() - p.t0 > JETHOLD && !player.grounded ? p : null; } const a = player.jumpSide === 'L' ? 'L' : 'R', b = a === 'L' ? 'R' : 'L'; return padHold(pads[a]) ? pads[a] : HCATCH.either && padHold(pads[b], true) ? pads[b] : null; };
const hoverHeldNow = () => !!hoverPad();
/* (1716, the aim worker's rule from the jet bike, 05q jvInputD) ON SKATES a jet hold is a CENTRE hold: a thumb that pushed UP past FIRE.at at any point is the TRIGGER until it lifts; else within .35 of centre = the lift. A shot never counts */
const skJetHeldNow = () => { const p = hoverPad(); return !!p && !p.trig && Math.hypot(p.x, p.y) <= .35; };
const padHoverHeld = () => padA.held && performance.now() - padA.t0 > HCATCH.delay * 1000;
const jetHeldNow = () => { if (htfJetOn()) return !!htfJetPad(); const p = pads[player.jumpSide]; return !!p && p.id !== null && p.air && p.t0 > player.jumpAt && performance.now() - p.t0 > JETHOLD; };
const PAD_R = 65;
// the flick is Korajin's: the DELTA over a moving 160 ms window (so it fires out of a held run, not only from rest), armed when
// that delta passes .95 of the pad radius, fired when the thumb comes off within 140 ms of arming
const FLICK = { at: .8, within: .16, let: .14 };
/* SWIPE KEEPS THE CAMERA (his: "in the air, an AIR MELEE swipe LEFT or RIGHT makes the camera do an extra adjustment for no reason (swipe up does it less)").
   In ORBIT the right stick's sideways throw TURNS the camera -- a swipe left / right throws it sideways for the few frames before the release reads it as a
   flick, so every L / R swipe also swung the view (an up swipe barely: little sideways). The turn a touch makes in its first SWK.win s (game time) is kept on account
   (10 update: R.turnAcc); when the release turns out to be a SWIPE the account is given back (camYaw -= it; CAM SMOOTH glides it), so a swing never moves the
   view. A held turn (older than SWK.win) is never refunded. Perf CONTROLS: SWIPE KEEPS CAMERA ON / OFF. */
const SWK = { on: (() => { try { return localStorage.getItem('santa.swk') !== '0'; } catch (e) { return true; } })(), win: .3, last: 0 };
function swkRefund(p) { const a = p.turnAcc || 0; p.turnAcc = 0; SWK.last = a; if (!SWK.on || !a) return; camYaw -= a; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SWIPE KEEPS CAMERA (a melee swipe never turns the view): ' + (SWK.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SWK.on = !SWK.on; try { localStorage.setItem('santa.swk', SWK.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('CONTROLS', b);
  if (window.JAX) { window.JAX.SWK = SWK; window.JAX.FLICK = FLICK; } }, 0);
// SWIPE vs HOLD on the right stick: a swipe crosses the pad and is gone inside ~150 ms; a hold stays out. So the RPG only fires once
// the stick has been past FIRE.at for FIRE.wait ms in one go -- a swipe never gets there, so a swipe is only ever the pickaxe.
const FIRE = { at: .6, wait: 170 };
const pads = {
  L: { el: document.getElementById('padL'), id: null, ox: 0, oy: 0, x: 0, y: 0, t0: 0, max: 0, trav: 0, hist: [], pend: null },
  R: { el: document.getElementById('padR'), id: null, ox: 0, oy: 0, x: 0, y: 0, t0: 0, max: 0, trav: 0, hist: [], pend: null },
};
function padShow(p) { p.el.style.display = 'block'; p.el.style.left = p.ox + 'px'; p.el.style.top = p.oy + 'px'; }
function padKnob(p) { const k = p.el.firstChild; k.style.left = (65 + p.x * PAD_R) + 'px'; k.style.top = (65 + p.y * PAD_R) + 'px'; }
const cv = renderer.domElement;
// HUD FIRST (build 291, his: "anywhere I click the game thinks it's a JOYSTICK -- can't switch weapons, can't click the perf panel, can't change
// the time"): a touch that reaches the canvas while it lies inside a VISIBLE HUD control's box is handed to that control instead of making a
// stick -- whatever lies over or under it (iOS can shift fixed elements' hit areas off their drawn place after a form control took focus)
/* (build 601) a touch handed to a HUD control gets its own pointerup too: the minimap's long press (11b) waited for a pointerup on itself that went to
   the canvas, so a quick tap reaching the canvas over the map opened the BIG map 420 ms later and it then took the next touches; TDBG counts the sticks' touches */
const AIRLOG = [], HUDFWD = new Map(), TDBG = { down: 0, drop: 0, cross: 0, stale: 0, hud: 0 };
const HUDSEL = '#minimap, #mappill, .hpill, #railfold, #hudstack, #hud button, #wswap, #time .t, #build, #perf.on button, #cam, #ctrl, #look, #inv, #bombbtn';
function hudAt(x, y) { for (const el of document.querySelectorAll(HUDSEL)) { const r = el.getBoundingClientRect();
    if (r.width && r.height && x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2 && getComputedStyle(el).visibility !== 'hidden') return el; } return null; }
function onDown(e) {
  audio();
  if (selecting) return;
  if (faDown(e)) return; /* (FREE 3D AIM) a touch on the FIRE button */
  if (e.pointerType !== 'mouse' && e.isTrusted) { const h = hudAt(e.clientX, e.clientY);
    if (h) { TDBG.hud++; TDBG.last = 'HUD ' + (h.id || h.className); HUDFWD.set(e.pointerId, h); h.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, clientX: e.clientX, clientY: e.clientY })); return; } }
  if (e.pointerType === 'mouse') return;
  /* (build 601, his: "half the time I press up to shoot and the screen just didn't register") two drops found here: (1) a FIRST finger (isPrimary:
     no other touch is down) found a stick still marked held -- its pointerup was lost -- and was thrown away; every touch on that half then died
     until the app lost focus. A primary touch now frees any stale stick. (2) a thumb landing just over the middle line on a half whose stick is
     already held (the right thumb pressing at x 47 % while the left one steers) was dropped; it now takes the other, free stick */
  if (e.isPrimary) for (const q of Object.values(pads)) if (q.id !== null && q.id !== e.pointerId) { TDBG.stale++; q.id = null; q.x = q.y = 0; q.pend = null; q.el.style.display = 'none'; }
  let side = e.clientX < innerWidth / 2 ? 'L' : 'R'; if (pads[side].id !== null) { const o = side === 'L' ? 'R' : 'L'; if (pads[o].id === null) { side = o; TDBG.cross++; } }
  const p = pads[side];
  if (p.id !== null) { TDBG.drop++; TDBG.last = 'DROPPED (both sticks busy)'; return; }
  TDBG.down++; TDBG.last = 'stick ' + side + (e.isPrimary ? ' (primary)' : '');
  p.djDone = false; p.trig = false; p.holdOK = false; p.boots = 0; p.id = e.pointerId; p.ox = e.clientX; p.oy = e.clientY; p.cx = e.clientX; p.cy = e.clientY; p.x = p.y = 0; p.t0 = performance.now(); p.max = 0; p.trav = 0; p.pend = null; p.hist = [{ x: 0, y: 0, t: p.t0 }]; p.outT = 0; p.turnAcc = 0; p.turnT = 0; p.air = !player.grounded;
  padShow(p); padKnob(p);
  cv.setPointerCapture?.(e.pointerId);
}
function onMove(e) {
  if (faMove(e)) return;
  for (const p of Object.values(pads)) {
    if (p.id !== e.pointerId) continue;
    let dx = (e.clientX - p.ox) / PAD_R, dy = (e.clientY - p.oy) / PAD_R;
    const l = Math.hypot(dx, dy);
    if (l > 1) { // the base trails the thumb so the pad never runs out
      p.ox += (dx / l) * (l - 1) * PAD_R; p.oy += (dy / l) * (l - 1) * PAD_R; dx /= l; dy /= l; padShow(p);
    }
    p.cx = e.clientX; p.cy = e.clientY; p.x = dx; p.y = dy; if (-dy > FIRE.at) p.trig = true; p.max = Math.max(p.max, Math.hypot(dx, dy)); p.trav = Math.max(p.trav, Math.hypot(dx, dy));
    const now = performance.now();
    p.hist.push({ x: dx, y: dy, t: now });
    while (p.hist.length > 1 && now - p.hist[0].t > FLICK.within * 1000) p.hist.shift();
    const h0 = p.hist[0], ddx = dx - h0.x, ddy = dy - h0.y;
    if (Math.hypot(ddx, ddy) > FLICK.at) { p.pend = { x: ddx, y: ddy, t: now }; p.hist = [{ x: dx, y: dy, t: now }]; }
    padKnob(p);
  }
}
function onUp(e) {
  if (faUp(e)) return;
  { const h = HUDFWD.get(e.pointerId); if (h) { HUDFWD.delete(e.pointerId); if (e.target !== h && !h.contains(e.target)) h.dispatchEvent(new PointerEvent(e.type, { bubbles: true, cancelable: true, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, clientX: e.clientX, clientY: e.clientY })); return; } }
  for (const [side, p] of Object.entries(pads)) {
    if (p.id !== e.pointerId) continue;
    if (p.air || p.t0 > player.jumpAt - 120) { const d = (performance.now() - p.t0) / 1000; /* (build 632) every press made in the air, for the HOVER DEBUG log (07b hovDbg) */
      AIRLOG.unshift({ txt: side + ' ' + d.toFixed(2) + 's ' + (e.type === 'pointercancel' ? 'CANCELLED ' : '') + 'tr' + p.trav.toFixed(2) + (p.pend ? ' FLICK' : '') + ' latch' + (p.holdOK ? 1 : 0) + ' boots' + (p.boots ? 1 : 0) + ' j' + player.jumps + (player.grounded ? ' landed' : '') + ' -> ' + (p.boots ? 'JET FEET' : p.holdOK ? 'held, boots blocked' : d < HCATCH.tapMax ? 'a tap' : p.trav >= .4 ? 'thumb moved' : p.pend ? 'read as flick' : 'NOT SEEN AS HOLD') }); AIRLOG.length = Math.min(AIRLOG.length, 4); }
    if (e.type === 'pointercancel') { TDBG.cancel = (TDBG.cancel || 0) + 1; p.id = null; p.x = p.y = 0; p.pend = null; p.el.style.display = 'none'; continue; } /* (build 628) a cancelled touch (iOS took it) is never a tap or a flick */
    const dt = performance.now() - p.t0;
    const now = performance.now();
    if (side === 'R' && LI.locked && LI.htf) {} /* (HOLD-TO-FIRE) lifting the locked thumb only stops firing: never a flick / slide / jump */
    else if (side === 'L' && p.pend && now - p.pend.t < FLICK.let * 1000) { input.roll = true; input.rollQ = .15; input.rollDir.set(p.pend.x, -p.pend.y).normalize(); }
    else if (side === 'R' && p.pend && now - p.pend.t < FLICK.let * 1000 && p.pend.y > Math.abs(p.pend.x) && typeof grindAskReach === 'function' && grindAskReach(player)) input.grindAsk = true; /* (2042) a swipe DOWN with a rail in reach = ASK FOR THE GRIND (Roller Girl's rule: 07c) */
    else if (side === 'R' && p.pend && now - p.pend.t < FLICK.let * 1000 && p.pend.y > Math.abs(p.pend.x) && player.grounded && weapon() !== 'grenade') input.slide = true; // swipe DOWN on the ground = the SLIDE TACKLE -- (his: "you should be able to swipe DOWN at any point ... even if you're not running") standing too; bombs out, the swipe stays the quick toss
    else if (side === 'R' && p.pend && now - p.pend.t < FLICK.let * 1000 && p.pend.y > Math.abs(p.pend.x) && !player.grounded) input.slam = true; // in the air a swipe DOWN = the SLAM (his, build 64: Korajin's)
    else if (side === 'R' && p.pend && now - p.pend.t < FLICK.let * 1000 && (player.wr || player.wrPrime || (player.wrLip && !player.grounded))) { input.swing = true; input.swingQ = .25; input.swingDir.set(p.pend.x, -p.pend.y).normalize(); } // (build 513) on a wall the right swipe is the FLICK (the lip pop), whatever is in her hands
    else if (side === 'R' && weapon() === 'grenade' && nadeShown && p.max > .3 && dt > 120) throwReq.set(p.x, -p.y, 1);   // grenade: release throws where the arc showed
    else if (side === 'R' && weapon() === 'grenade' && p.pend && now - p.pend.t < FLICK.let * 1000) throwReq.set(p.pend.x, -p.pend.y, 2); // (build 147) bombs out: a SWIPE = the QUICK TOSS
    else if (side === 'R' && p.pend && now - p.pend.t < FLICK.let * 1000) { input.swing = true; input.swingQ = .25; input.swingDir.set(p.pend.x, -p.pend.y).normalize(); swkRefund(p); } // right flick = the pickaxe
    else if (p.djDone) {} /* (build 583) the hold already fired the double jump */
    else if (dt < (side === 'R' && typeof bladesOn === 'function' && bladesOn() && BLADES.rightBoost ? BLADES.sprintAt * 1000 : p.air && (JET.fuel > 0 || HCATCH.jetIn) ? JETHOLD : 220) && p.trav < .35) { input.jump = true; input.jumpSide = side; } /* (1638) on skates a right press past the boost hold is the boost, not a jump */ // in the air with a jetpack, a longer press was thrust, not a jump            // tap = jump (either pad): a thumb that landed and did not move
    p.id = null; p.x = p.y = 0; p.el.style.display = 'none';
  }
}
cv.addEventListener('pointerdown', onDown); addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
// (build 292) a lost pointerup (app switch, notification, a system gesture) must never leave a stick held: the window losing focus or the
// page hiding lets go of both sticks and any pointer capture
function padsRelease() { for (const p of Object.values(pads)) { if (p.id !== null) { try { cv.releasePointerCapture?.(p.id); } catch (e) {} } p.id = null; p.x = p.y = 0; p.pend = null; p.el.style.display = 'none'; } }
addEventListener('blur', padsRelease); document.addEventListener('visibilitychange', () => { if (document.hidden) padsRelease(); });
// keyboard + mouse (laptop testing)
const keys = {};
let mouse = { x: 0, y: 0, active: false, down: false };
addEventListener('keydown', e => { audio(); keys[e.code] = true; if (e.code === 'Space' && !e.repeat) { input.jump = true; input.jumpSide = 'K'; } /* (build 404) a HELD Space is the hover / jet, not the key-repeat firing double jumps */ if (e.code === 'ShiftLeft' || e.code === 'KeyQ') { input.roll = true; input.rollDir.set(0, 0); } if (e.code === 'KeyR') buildLevel(); if (/^Digit[1-7]$/.test(e.code)) swapTo(+e.code[5] - 1); /* (his: "better mapping for mouse and keyboard") 1-7 = the weapons in order */ if (e.code === 'KeyG' && !e.repeat) { if (airNadeOK()) airNadeDown('key'); else { QN.held = true; QN.key = true; } } /* G: hold = aim the grenade, release = throw (a tap = a quick throw) */ if (e.code === 'KeyE') swapTo(wpn + 1); if (e.code === 'KeyC') input.slide = true; if (e.code === 'KeyV' && !player.grounded) input.slam = true; if (e.code === 'KeyF') { input.swing = true; input.swingQ = .25; input.swingDir.set(0, 0); } });
addEventListener('wheel', e => { if (!e.ctrlKey) swapTo(wpn + (e.deltaY > 0 ? 1 : -1)); });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyG' && AIRNADE.btn === 'key') airNadeUp(); if (e.code === 'KeyG' && QN.key) { QN.key = false; QN.held = false; quickNade(); } });
// MOUSE ONLY, never the compatibility mouse events a phone fires after a touch: those left `mouse.active` on at the spot the
// thumb last lifted, and with both pads up he turned to face it -- "he always reverts to the same direction". Any touch turns it off.
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { mouse.active = false; mouse.down = false; } }, true);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; audio(); if (e.button === 2) { input.swing = true; input.swingQ = .25; input.swingDir.set(0, 0); } if (e.button === 0) { mouse.down = true; if (weapon() === 'grenade') { if (TPS.lock) throwReq.set(0, .3 + .7 * clamp((TPS.pitch + .2) / 1.1, 0, 1), 1); else throwReq.set(0, 0, 2); } } mouse.active = true; });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 0) mouse.down = false; });
document.getElementById('reset').addEventListener('click', () => buildLevel());
// DESKTOP + GAMEPAD (build 97, his: "on the computer the camera needs to follow the mouse... a typical third person shooter... with game pad
// the cursor would stay center; map it like KORAJIN"). TPS mode = the mouse is LOCKED (click the game) or a gamepad is in use: an over-the-
// shoulder camera turned by the mouse / right stick (yaw + pitch), a crosshair in the middle, she faces where the camera looks while
// aiming or shooting. A touch on the screen hands control back to the phone layout. Esc frees the mouse.
//   WALL RUN (build 256, every device): jump at a wall at speed with the move stick pushed into it -- she runs UP it; jump again on it = kick-off (07b_wallrun);
//   at the TOP of it: RIGHT flick up (F / right mouse, pad X) or a jump tap (stick not pulled away) = the LIP POP flip onto the top; the next strike = the slam
//   MOUSE / KEYS: move WASD, look mouse, fire LMB, aim RMB, jump Space, dodge Shift / Q, slide C, slam V (air), melee F, down shot X (air),
//                 weapons 1-5 / wheel / E, grenade = its slot + LMB (thrown at the crosshair, further the higher you look)
//   GAMEPAD (standard): move L stick, look R stick, fire RT, aim LT, jump A, dodge B, melee X (in the air: the air attack; L stick DOWN + X = the slam), Y: tap = next weapon, hold by a world gun = equip it (build 864),
//                 LB = sprint, RB = quick grenade, slide R3 (running), down shot LT+RT in the air... d-pad left / right = weapons too
const TPS = { on: false, pad: false, lock: false, pitch: .18, sensX: .0026, sensY: .0022, padX: 2.6, padY: 1.8, dist: 4.6, side: .62, hgt: 1.55, aimD: 30 };
const xhair = document.createElement('div'); xhair.id = 'xhair'; document.body.appendChild(xhair);
// ---------------------------------------------------------------- FREE 3D AIM (his, Dec 9: 'genuine 3-D aim, on a switch, so I can compare its feel'). AIM MODE: CLASSIC (the
// Geometry-Wars right stick + vertical assist, default) / FREE 3D = the TPS mode (the mouse / pad's over-the-shoulder camera, the screen-centre aim, XS spread)
// on TOUCH:
//   * the RIGHT PAD DRAGS THE CAMERA (yaw + pitch, FA.sens px -> rad); a TAP is still the jump; a FLICK (FLICK.at of the pad in FLICK.within s, read on the
//     release) is still the melee / slide / slam -- and the camera the flick dragged is PUT BACK to where that touch began (so a swipe never turns the view);
//   * the FIRE BUTTON (right side, above the pad): held = firing (each gun's own rate: autos stream, semis repeat at their rate); a thumb on it DRAGS the aim too;
//   * ASSIST: only friction -- the drag is slowed x (1 - FA.assist) while the reticle sits on a target (XH.tgt); no snap, no vertical lock;
//   * the RETICLE: four crisp ticks round the centre, opened by the live spread (XS.cur, rad -> px by the camera's fov);
//   * the right pad's own aim / fire / down shot / slam-charge hold are off (the charge: V / R3 / the pad's hold in CLASSIC only).
// Perf PLAYER & MOVES: AIM MODE, FREE AIM ASSIST, FREE AIM SPEED, FLICK SPEED. Movement / the left pad unchanged.
const FA = { mode: (() => { try { const v = localStorage.getItem('santa.aim3d'); return v === 'FREE3D' || v === 'LOCKIN' ? v : 'CLASSIC'; } catch (e) { return 'CLASSIC'; } })(),
  assist: (() => { try { const v = parseFloat(localStorage.getItem('santa.aim3dAssist')); return v >= 0 && v <= 1 ? v : .3; } catch (e) { return .3; } })(),
  speed: (() => { try { const v = parseFloat(localStorage.getItem('santa.aim3dSpeed')); return v >= .3 && v <= 3 ? v : 1; } catch (e) { return 1; } })(),
  cam: (() => { try { return localStorage.getItem('santa.aim3dCam2') === 'CLASSIC' ? 'CLASSIC' : 'SHOULDER'; } catch (e) { return 'SHOULDER'; } })(), /* (his, on 1464: 'put the 3-D version back to the other camera angle') SHOULDER is the default again (a new key) */ p0: .18, pk: 0, rect: null, rectT: 0,
  /* (his, on 1475: 'it'll nudge to the right but it won't spin') + a JOYSTICK yaw: the thumb's offset from where the touch began (pad radii), past FA.dead,
     curved (^FA.curve), turns the camera at up to FA.turnDeg deg/s -- held out = it keeps spinning (full 360s); back to the start = stops; the drag's own
     fine 1:1 move stays on top for precise aiming. Perf: FREE 3D TURN SPEED, FREE 3D TURN CURVE. */
  turnDeg: (() => { try { const v = parseFloat(localStorage.getItem('santa.aim3dTurn')); return v >= 60 && v <= 400 ? v : 210; } catch (e) { return 210; } })(), curve: (() => { try { const v = parseFloat(localStorage.getItem('santa.aim3dCurve')); return v >= 1 && v <= 3 ? v : 1.8; } catch (e) { return 1.8; } })(), dead: .22, sx: 0,
  sensX: .0048, sensY: .0036, restoreT: .4, fire: false, fid: null, flx: 0, fly: 0, fdx: 0, fdy: 0, gid: null, g0: null, gt0: 0, lx: 0, ly: 0, n: { swipe: 0, drag: 0, fire: 0 } };
const faOn = () => FA.mode === 'FREE3D' && !selecting && !TPS.lock && !TPS.pad;
/* (his, on 1462) FREE 3D CAMERA: SHOULDER (default again since 1464's feedback) / CLASSIC = the normal game camera (TPS.k held at 0: no over-the-shoulder zoom / side offset, both orientations the
   same as the CLASSIC aim mode's) with the drag's PITCH applied as a final tilt of that camera (faCam, after every other camera writer), so the centre reticle
   still aims up / down; SHOULDER = 1455's over-the-shoulder TPS rig. */
/* (Colin, Dec 16, desktop + pad in portrait: 'the camera is closer and the character sits off to the left, like an over-the-shoulder cam -- make it look EXACTLY like the phone')
   PAD CAMERA: MATCH MOBILE (default) / SHOULDER. MATCH: the pad's over-the-shoulder rig (TPS.k: TPS.side off her shoulder, TPS.dist back) is off -- the camera is the phone's rig
   (distance, height, framing per orientation); the pad's right stick still pitches the view (faCam's tilt, as FREE 3D CLASSIC) and the shots go to the screen centre as before */
const PADCAM = { match: (() => { try { return localStorage.getItem('santa.padcam') !== 'SHOULDER'; } catch (e) { return true; } })() };
const padCamMatch = () => PADCAM.match && TPS.on && TPS.pad && !selecting;
setTimeout(() => { if (window.JAX) window.JAX.PADCAM = PADCAM; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'PAD CAMERA: ' + (PADCAM.match ? 'MATCH MOBILE (the phone framing)' : 'SHOULDER (the old over-the-shoulder rig)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PADCAM.match = !PADCAM.match; try { localStorage.setItem('santa.padcam', PADCAM.match ? 'MATCH' : 'SHOULDER'); } catch (er) {} l(); }); perfRow('GAMEPAD', b); }, 0);
const faClassicCam = () => (faOn() && FA.cam === 'CLASSIC') || LI.locked || !!PU.pitch || padCamMatch();   /* LOCK-IN locked: the normal camera, tilted by the aim */
/* (his: 'holding down keeps pitching ... round behind her ... she isn't on screen') LOCKED: the camera's FINAL pitch = the locked pitch exactly (the tilt is the
   camera's own base pitch - LI.pitch), so the view, the reticle and the aim share LI's clamp (+LI.upDeg / -LI.downDeg) -- never past it, she stays on screen */
const _faD = new THREE.Vector3();
/* (Colin: 'too high and he's off the frame') FRAME KEEP for the 3-D aim's camera tilt th (rad, + = up): her feet stay above FAKEEP.bot and her head under FAKEEP.top
   (NDC, the lens shift included) -- the bound is solved from her feet / head direction in the camera's own space and the projection's y row */
const FAKEEP = { bot: -.9, top: .88, _a: new THREE.Vector3(), _m: new THREE.Matrix4(), lo: 0, hi: 0 };
function faKeep(th) { const P = player; camera.updateMatrixWorld(); const e = camera.projectionMatrix.elements, e5 = e[5], e9 = e[9], inv = FAKEEP._m.copy(camera.matrixWorld).invert();
  const rel = y => { const a = FAKEEP._a.set(P.pos.x, y, P.pos.z).applyMatrix4(inv); return Math.atan2(a.y, -a.z); };
  const hi = Math.max(0, rel(P.pos.y + .05) - Math.atan((FAKEEP.bot + e9) / e5)), lo = Math.min(0, rel(P.pos.y + 1.85) - Math.atan((FAKEEP.top + e9) / e5)); FAKEEP.lo = lo; FAKEEP.hi = hi; { const d = FAKEEP._a; camera.getWorldDirection(d); FAKEEP.base = Math.asin(clamp(d.y, -1, 1)); FAKEEP.pk = FA.pk; }
  return clamp(th, lo, hi); }
function faCam(dt) { const on = faClassicCam(); let tgt = on ? clamp(TPS.pitch - FA.p0, -1.4, 1.4) : 0;
  if (LI.locked) { camera.updateMatrixWorld(); camera.getWorldDirection(_faD); tgt = Math.asin(clamp(_faD.y, -1, 1)) - LI.pitch; } else if (PU.pitch) tgt = -PU.pitch; /* (PUSH-UP) the camera tilts with the aim, on top of its own pitch */
  if ((LI.locked && LI.htf) || PU.pitch) tgt = -faKeep(-tgt);   /* (3D aim) the camera's tilt only as far as keeps her whole body in frame (the aim itself keeps its limit) */
  FA.pk = damp(FA.pk, tgt, LI.locked ? 30 : 14, dt); if (Math.abs(FA.pk) < 1e-4) return; camera.rotateX(-FA.pk); camera.updateMatrixWorld(); }
/* THE FIRE BUTTON'S PLACE: ONE rect (FA.rect = { x, y, r } px, its centre + radius), from faRect() only -- a later calibration / drag-to-place just writes it.
   PORTRAIT: the right thumb's natural spot (64 % across, 70 % down), stepped LEFT then UP until it overlaps no HUD control (the weapon / grenade cluster, the
   pills, the map...); LANDSCAPE: 1455's spot (he: 'fairly decently placed'), the same overlap check. Re-placed on a resize / rotate and every ~.5 s. */
function faRect() { const W = innerWidth, H = innerHeight, port = H > W, r = 39, m = 10;
  let x = port ? W * .64 : W - W * .06 - r, y = port ? H * .70 : H - H * .33 - r;
  const huds = []; for (const el of document.querySelectorAll(HUDSEL)) { const b = el.getBoundingClientRect(); if (b.width && b.height && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none') huds.push(b); }
  const hit = (x, y) => huds.some(b => x + r + m > b.left && x - r - m < b.right && y + r + m > b.top && y - r - m < b.bottom);
  for (let i = 0; i < 24 && hit(x, y); i++) { if (i < 12) x -= 18; else { if (i === 12) x += 18 * 12; y -= 18; } }
  x = clamp(x, W / 2 + r + 8, W - r - 6); y = clamp(y, r + 6, H - r - 6); FA.rect = { x, y, r }; faBtn.style.left = (x - r) + 'px'; faBtn.style.top = (y - r) + 'px'; return FA.rect; }
addEventListener('resize', () => { FA.rectT = 0; });
// ---------------------------------------------------------------- LOCK-IN AIM (his design, from his bow in KORAJIN). AIM MODE: LOCK-IN. Until the lock it IS the CLASSIC
// right stick (push = the 2-D Geometry-Wars aim, held out = fire). While FIRING, bring the thumb back to the pad's CENTRE (under LI.centre of the pad) = LOCKED:
// a mechanical CLICK (the revolver sample, lighter), a short haptic (navigator.vibrate -- iOS ignores it, so the sound + the rings carry it) and the TWO RINGS
// on the pad slide together and line up. Locked, the same thumb aims in 3-D and keeps firing: left / right = the CAMERA turns (LI.yawRate rad/s at the edge;
// the aim's screen heading is held, so the aim turns with the view), up / down = the PITCH (absolute: the top = LI.up rad up -- a rooftop; the bottom =
// LI.down rad down -- off a ledge), fed through ATP.pitch (09: the shot's base aim; the standing vertical assist vs robots still runs after it). The ground
// camera tips LI.cam of the pitch (faCam); in the air the air-aim camera follows it already. LIFT = stop + unlock. A thumb coming down while firing never
// starts the slam charge in this mode (it only arms from a not-firing thumb). Release-to-fire guns never lock (they do not fire while held).
/* (his, on 1475: 'the up / down is crazy') the locked PITCH is a RATE like the yaw (was absolute: the whole range in a small thumb travel): the thumb's offset
   from the LOCK point, past LI.dead, curved (^LI.pcurve), at up to LI.pitchRate rad/s; LI.yawRate the same for the turn. Perf: LOCK-IN PITCH SPEED / YAW SPEED. */
const LI = { yawRate: (() => { try { const v = parseFloat(localStorage.getItem('santa.liYaw')); return v >= .5 && v <= 6 ? v : 2.4; } catch (e) { return 2.4; } })(), pitchRate: (() => { try { const v = parseFloat(localStorage.getItem('santa.liPitch')); return v >= .2 && v <= 4 ? v : 1.1; } catch (e) { return 1.1; } })(), pcurve: 2, lx: 0, ly: 0,
  upDeg: (() => { try { const v = parseFloat(localStorage.getItem('santa.liUp')); return v >= 10 && v <= 85 ? v : 60; } catch (e) { return 60; } })(), downDeg: (() => { try { const v = parseFloat(localStorage.getItem('santa.liDown')); return v >= 10 && v <= 89 ? v : 75; } catch (e) { return 75; } })(),
  get up() { return this.upDeg * Math.PI / 180; }, get down() { return -this.downDeg * Math.PI / 180; },
  centre: .32, dead: .14, cam: 1, pitchK: 16, locked: false, fired: false, pitch: 0, aim0: new THREE.Vector2(0, 1), n: 0, rings: null };
/* (Colin, B addendum) HOLD-TO-FIRE (AIM > HOLD-TO-FIRE, OFF by default): press the right pad and HOLD STILL for HTF.t s (perf .3 / .5 / .7) -- the inner ring grows
   to meet the outer -- = LOCKED (the lock clink): she FIRES, thumb up / down = the pitch (LI's rate, clamped +HTF.up / -HTF.down deg, soft: the camera tips with it, near
   straight down at the bottom), left / right = the camera (LI's yaw). Lift = stop, the pitch eases back. The thumb MOVING past HTF.dead of the radius before
   the lock cancels the arming for that touch: the normal gestures (turn, the held-down charge, the old held-UP shot) as before. Not on skates (there the
   still right thumb is the boost). Gamepad unchanged. */
/* (Colin, Dec 14) AIM > 3D MODE: OFF / HOLD (1962's hold-to-fire) / PUSH-UP (default to try). PUSH-UP: today's swipe / push UP fires STRAIGHT; while firing a sticky DETENT
   (PU.det of the pad radius) round the fire point keeps it level (the robots' vertical auto-aim as always); only a deliberate push further UP tilts the aim up, the thumb
   brought back DOWN below the fire point tilts it down (a soft curve x PU.gain, up to AIM UP MAX / AIM DOWN MAX, eased into the limit); sliding down never ends the shot
   (only the lift); the camera tilts with the aim (faCam); release = the aim + camera ease back level. Left / right turns the camera as now. In the air the AIR THUMB
   PITCH (09 ATP) keeps the pad as before. */
const AIM3D = { mode: (() => { try { const v = localStorage.getItem('santa.aim3dmode'); return v === 'OFF' || v === 'HOLD' || v === 'PUSHUP' ? v : 'PUSHUP'; } catch (e) { return 'PUSHUP'; } })() };
const PU = { det: (() => { try { const v = parseFloat(localStorage.getItem('santa.puDet')); return v >= .05 && v <= .6 ? v : .25; } catch (e) { return .25; } })(), gain: (() => { try { const v = parseFloat(localStorage.getItem('santa.puGain')); return v >= .3 && v <= 3 ? v : 1; } catch (e) { return 1; } })(),
  upR: 1.1, dnR: 1.4, /* the travel past the detent (pad radii, / gain) to reach AIM UP MAX / AIM DOWN MAX */ arm: null, act: false, want: 0, pitch: 0, n: 0 };
const HTF = { on: AIM3D.mode === 'HOLD', t: (() => { try { const v = parseFloat(localStorage.getItem('santa.htft')); return [.3, .5, .7].includes(v) ? v : .5; } catch (e) { return .5; } })(),
  dead: .1, t0: -1, cancel: false, k: 0, n: 0, soft: 12, /* (Colin, on 1962: 'it just needed a LIMIT -- too low and he shoots behind him, too high and he's off the frame') the pitch limits, eased (the rate fades over the last HTF.soft deg): perf AIM UP MAX / AIM DOWN MAX */
  up: (() => { try { const v = parseFloat(localStorage.getItem('santa.aimUpMax')); return v >= 10 && v <= 85 ? v : 35; } catch (e) { return 35; } })(), down: (() => { try { const v = parseFloat(localStorage.getItem('santa.aimDnMax')); return v >= 10 && v <= 85 ? v : 45; } catch (e) { return 45; } })() };
const htfOn = () => HTF.on && !(typeof bladesOn === 'function' && bladesOn());
function puRead(now, up) { const R = pads.R, P = player, on = AIM3D.mode === 'PUSHUP' && CTRL.mode === 'orbit' && !selecting && !TPS.lock && !TPS.pad && R.id !== null && isGun() && P.grounded && !(typeof bladesOn === 'function' && bladesOn());
  if (!on) { PU.arm = null; PU.act = false; PU.want = 0; return; }
  if (PU.arm == null) { if (!input.firing) return; PU.arm = R.cy ?? R.oy; PU.act = true; PU.n++; }   /* the fire point: the thumb's SCREEN spot when today's push-up started the shot (the pad's base trails the thumb, so its own y tops out at 1) */
  input.firing = true; input.aiming = true; input.aim.set(0, 1); input.downShot = false; R.dnT = 0;   /* latched: sliding back down keeps firing; only the lift ends it */
  const off = (PU.arm - (R.cy ?? PU.arm)) / PAD_R, a = Math.abs(off), d = PU.det; let f = 0;   /* + = the thumb further UP the screen than the fire point, in pad radii */
  if (a > d) { const room = off > 0 ? PU.upR : PU.dnR; f = clamp((a - d) / room * PU.gain, 0, 1); f = f * f * (3 - 2 * f); }   /* a soft curve: a deliberate move reaches the limit, eased into it */
  PU.want = off > 0 ? f * HTF.up / 57.3 : -f * HTF.down / 57.3; }
function puTick(dt) { PU.pitch = damp(PU.pitch, PU.act ? PU.want : 0, PU.act ? 10 : 20, dt); if (Math.abs(PU.pitch) < 1e-4 && !PU.act) PU.pitch = 0;
  if (PU.act && Math.abs(PU.pitch) > .01 && typeof ATP !== 'undefined') ATP.pitch = PU.pitch; }   /* outside the detent the manual pitch is the shot's base aim (09 aimPri: the robots' assist only near it) */
function liRings() { if (LI.rings) return LI.rings; const mk = (sz, bw) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:0;top:0;width:${sz}px;height:${sz}px;margin:${-sz / 2}px 0 0 ${-sz / 2}px;border-radius:50%;border:${bw}px solid rgba(255,255,255,.55);z-index:6;pointer-events:none;display:none;transition:border-color .08s, box-shadow .08s`; document.body.appendChild(d); return d; };
  LI.rings = { o: mk(92, 2), i: mk(64, 3) }; return LI.rings; }
function liUnlock() { if (LI.locked) TPS.pitch = FA.p0; LI.htf = false; LI.locked = false; LI.fired = false; LI.pitch = 0; if (typeof ATP !== 'undefined' && LI.ownsAtp) { ATP.pitch = null; LI.ownsAtp = false; } }
function liRead(now, dt) { const R = pads.R, htf = htfOn(), on = (FA.mode === 'LOCKIN' || htf) && !selecting && !TPS.lock && !TPS.pad, G = liRings();
  if (!on) { if (LI.locked || LI.fired) liUnlock(); G.o.style.display = G.i.style.display = 'none'; return; }
  const rl = Math.hypot(R.x, R.y);
  if (R.id === null) { if (LI.locked || LI.fired) liUnlock(); G.o.style.display = G.i.style.display = 'none'; return; }
  /* (his: 'the heat-seeking TRIPLE launcher does NOT enter lock-in') a release gun (the rocket / the seekers / the rifle on RELEASE) never 'fires' while held:
     the shot has STARTED once the thumb has sat out past FIRE.at for FIRE.wait -- every weapon can lock; locked, it fires held at its own rate */
  /* (his, on 1562: 'pulling down on the right stick and hold isn't doing the charge launch') ONLY the fire arc may start it -- the gun's own UP predicate
     (orbit: outT2 = up past FIRE.at; twin-stick: out past FIRE.at, not a down hold); a held DOWN stays the rising-rocket charge / the down shot */
  const upT = CTRL.mode === 'orbit' ? R.outT2 : (R.y > FIRE.at && R.y > Math.abs(R.x) ? 0 : R.outT);
  const started = input.firing || (upT && now - upT > FIRE.wait && isGun());
  if (htf && R.t0 !== HTF.t0) { HTF.t0 = R.t0; HTF.cancel = false; HTF.k = 0; HTF.acc = 0; }   /* a fresh touch: arm again */
  if (htf && !LI.locked) { if (!HTF.cancel && (R.max || 0) > HTF.dead) HTF.cancel = true; HTF.acc += Math.min(dt, .05); /* game time (a long frame never arms it alone) */ HTF.k = HTF.cancel ? 0 : clamp(HTF.acc / HTF.t, 0, 1);
    if (!HTF.cancel && HTF.k >= 1) { LI.locked = true; LI.fired = true; LI.htf = true; LI.n++; HTF.n++; LI.pitch = 0; LI.lx = R.x; LI.ly = -R.y; try { if (!sfxSet('fc_revolver', .42, 1.3, 1.4)) sfxSet('ui', .5, 1.8, 1.9); } catch (e) {} haptic(18); } }
  if (!LI.locked && FA.mode === 'LOCKIN') { if (started) { LI.fired = true; if (input.aiming && input.aim.lengthSq() > .01) LI.aim0.copy(input.aim); }
    input.rkHold = input.rkHold && !LI.fired;   /* the slam charge only from a not-firing thumb */
    if (LI.fired && rl < LI.centre) { LI.locked = true; LI.n++; LI.pitch = 0; LI.lx = R.x; LI.ly = -R.y; try { if (!sfxSet('fc_revolver', .42, 1.3, 1.4)) sfxSet('ui', .5, 1.8, 1.9); } catch (e) {} haptic(18); } }
  if (LI.locked) { const ox = R.x - LI.lx, x = Math.abs(ox) > LI.dead ? (ox - Math.sign(ox) * LI.dead) / (1 - LI.dead) : 0, y = -R.y;
    /* (his, on 1469: 'once you lock in, the reticle needs to be locked in the middle of the screen') LOCKED = the TPS aim on the NORMAL camera: the thumb's
       pitch IS the camera's pitch (TPS.pitch -> faCam tilts the camera fully), its yaw turns camYaw; the shot goes from her gun to the CENTRE ray's hit
       (09 tpsTarget: enemies, blocks, props, ground, 90 m out) -- the centre reticle shows exactly that. Near a target (the reticle on one, XH.tgt) the
       thumb's rates slow (FREE AIM ASSIST friction): the robots' assist as a nudge the reticle shows, never a hidden aim. */
    const fr = typeof XH !== 'undefined' && XH.tgt ? 1 - FA.assist * .7 : 1;
    camYaw -= x * Math.abs(x) * LI.yawRate * dt * fr;   /* left / right: the camera turns (curved) */
    { const oy = y - LI.ly, a = Math.abs(oy); if (a > LI.dead) { const k = Math.pow(Math.min(1, (a - LI.dead) / (1 - LI.dead)), LI.pcurve); { const lo = LI.htf ? -HTF.down * Math.PI / 180 : LI.down, hi = LI.htf ? HTF.up * Math.PI / 180 : LI.up; let sk = 1; if (LI.htf) { const left = (oy > 0 ? hi - LI.pitch : LI.pitch - lo) * 57.3; sk = clamp(left / HTF.soft, 0, 1); sk = Math.max(.06, sk * sk * (3 - 2 * sk)); } /* (HOLD-TO-FIRE) a soft stop: the rate fades into the limit */ LI.pitch = clamp(LI.pitch + Math.sign(oy) * k * LI.pitchRate * dt * fr * sk, lo, hi); } } }   /* a RATE from the lock point */
    TPS.pitch = FA.p0 - LI.pitch;
    input.aiming = false; input.tpsAim = true; input.firing = isGun(); input.downShot = false; input.rkHold = false; input.turn = 0; }
  if (LI.locked) { faRet.style.display = 'block'; faRetTick(); }
  // the rings: the outer on the pad's base, the inner on the thumb -- locked, both centred, bright
  const bx = R.ox, by = R.oy, tx = R.cx ?? bx, ty = R.cy ?? by, L = LI.locked;
  if (htf && !L && HTF.cancel && FA.mode !== 'LOCKIN') { G.o.style.display = G.i.style.display = 'none'; return; }   /* (HOLD-TO-FIRE) the thumb moved: no rings, the normal gesture */
  G.o.style.display = G.i.style.display = 'block'; G.o.style.transform = `translate(${bx}px,${by}px)`;
  if (htf && !L && !HTF.cancel) { const sc = .3 + (92 / 64 - .3) * HTF.k; G.i.style.transform = `translate(${bx}px,${by}px) scale(${sc.toFixed(3)})`; }   /* (HOLD-TO-FIRE) the inner ring grows to the outer */
  else G.i.style.transform = L ? `translate(${bx}px,${by}px)` : `translate(${tx}px,${ty}px)`;
  const c = L ? 'rgba(140,255,255,.95)' : 'rgba(255,255,255,.5)', sh = L ? '0 0 0 2px rgba(0,0,0,.45), 0 0 10px rgba(120,240,255,.7)' : 'none';
  G.o.style.borderColor = c; G.i.style.borderColor = c; G.o.style.boxShadow = sh; G.i.style.boxShadow = sh; }
const faBtn = document.createElement('div'); faBtn.id = 'fa3fire'; faBtn.textContent = 'FIRE';
faBtn.style.cssText = 'position:fixed;left:0;top:0;width:78px;height:78px;margin:0;border-radius:50%;border:2px solid rgba(255,255,255,.75);background:rgba(255,58,210,.22);color:#fff;font:700 13px system-ui,sans-serif;letter-spacing:.12em;display:none;align-items:center;justify-content:center;z-index:5;pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:none';
document.body.appendChild(faBtn);
const faRet = document.createElement('div'); faRet.id = 'fa3ret'; faRet.style.cssText = 'position:fixed;left:50%;top:50%;width:0;height:0;z-index:4;pointer-events:none;display:none';
faRet.innerHTML = ['0', '90', '180', '270'].map(a => `<i style="position:absolute;left:-1px;top:-14px;width:2px;height:7px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.55);transform:rotate(${a}deg) translateY(var(--g,-4px));transform-origin:1px 14px"></i>`).join('') + '<i style="position:absolute;left:-1.5px;top:-1.5px;width:3px;height:3px;background:#fff;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.55)"></i>';
document.body.appendChild(faRet);
function faInBtn(x, y) { if (!faOn() || faBtn.style.display === 'none') return false; const R = FA.rect || faRect(); return Math.hypot(x - R.x, y - R.y) < R.r + 14; }
function faDown(e) { if (e.pointerType === 'mouse' || FA.fid !== null || !faInBtn(e.clientX, e.clientY)) return false; FA.fid = e.pointerId; FA.fire = true; FA.flx = e.clientX; FA.fly = e.clientY; FA.n.fire++;
  faBtn.style.background = 'rgba(255,58,210,.55)'; try { cv.setPointerCapture?.(e.pointerId); } catch (er) {} return true; }
function faMove(e) { if (e.pointerId !== FA.fid) return false; FA.fdx += e.clientX - FA.flx; FA.fdy += e.clientY - FA.fly; FA.flx = e.clientX; FA.fly = e.clientY; return true; }
function faUp(e) { if (e.pointerId !== FA.fid) return false; FA.fid = null; FA.fire = false; faBtn.style.background = 'rgba(255,58,210,.22)'; return true; }
function faRead(now) { const on = faOn(); if (on && now - FA.rectT > 500) { FA.rectT = now; faBtn.style.display = 'none'; faRect(); } faBtn.style.display = on ? 'flex' : 'none'; faRet.style.display = on || LI.locked ? 'block' : 'none'; if (!on) { FA.fire = false; FA.fid = null; FA.g0 = null; return; }
  const R = pads.R; let dx = 0, dy = 0;
  if (R.id !== null) { if (FA.gid !== R.id) { FA.gid = R.id; FA.g0 = [camYaw, TPS.pitch]; FA.gt0 = now; FA.lx = R.cx ?? R.ox; FA.ly = R.cy ?? R.oy; FA.sx = FA.lx; } dx += (R.cx ?? FA.lx) - FA.lx; dy += (R.cy ?? FA.ly) - FA.ly; FA.lx = R.cx ?? FA.lx; FA.ly = R.cy ?? FA.ly;
    { const off = ((R.cx ?? FA.sx) - FA.sx) / PAD_R, a = Math.abs(off); if (a > FA.dead) { const k = Math.pow(Math.min(1, (a - FA.dead) / (1 - FA.dead)), FA.curve), fr0 = (typeof XH !== 'undefined' && XH.tgt ? 1 - FA.assist : 1) * FA.speed; camYaw -= Math.sign(off) * k * FA.turnDeg * Math.PI / 180 * (player.dtLast || .016) * fr0; FA.n.spin = (FA.n.spin || 0) + 1; } } }   /* the JOYSTICK yaw: held out = it keeps turning */
  else { if (FA.g0) FA.dbg = { sw: !!(input.swing || input.slide || input.slam), age: Math.round(now - FA.gt0) }; if (FA.g0 && (input.swing || input.slide || input.slam) && now - FA.gt0 < FA.restoreT * 1000) { camYaw = FA.g0[0]; TPS.pitch = FA.g0[1]; FA.n.swipe++; } FA.g0 = null; FA.gid = null; }
  dx += FA.fdx; dy += FA.fdy; FA.fdx = FA.fdy = 0;
  if (dx || dy) { const fr = (typeof XH !== 'undefined' && XH.tgt ? 1 - FA.assist : 1) * FA.speed * (typeof scopeSens === 'function' ? scopeSens() : 1); camYaw -= dx * FA.sensX * fr; TPS.pitch = clamp(TPS.pitch + dy * FA.sensY * fr, -.55, 1.15); FA.n.drag++; }
  input.aiming = false; input.downShot = false; input.turn = 0; input.rkHold = (typeof RKT !== 'undefined' && RKT.on) && (!!keys.KeyV || !!GP.r3Hold);
  input.firing = FA.fire && isGun(); input.tpsAim = FA.fire; if (FA.fire && weapon() === 'none') input.fist = true;
  faRetTick(); }
function faRetTick() { let g = 4; try { const sp = typeof XS !== 'undefined' ? XS.cur : .02; g = 4 + Math.tan(sp) * innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360)); } catch (er) {} faRet.style.setProperty('--g', (-Math.min(60, g)).toFixed(1) + 'px'); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'AIM MODE: ' + (FA.mode === 'FREE3D' ? 'FREE 3D (drag = camera, FIRE button)' : FA.mode === 'LOCKIN' ? 'LOCK-IN (fire, back to centre = locked 3-D aim)' : 'CLASSIC'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FA.mode = FA.mode === 'CLASSIC' ? 'FREE3D' : FA.mode === 'FREE3D' ? 'LOCKIN' : 'CLASSIC'; if (FA.mode !== 'LOCKIN') liUnlock(); try { localStorage.setItem('santa.aim3d', FA.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  { const h = document.createElement('button'), lh = () => h.textContent = 'AIM > 3D MODE: ' + (AIM3D.mode === 'HOLD' ? 'HOLD (hold the right pad still = lock + fire, up / down = pitch)' : AIM3D.mode === 'PUSHUP' ? 'PUSH-UP (swipe up = straight; push further up / back down = pitch)' : 'OFF'); lh();
    h.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIM3D.mode = AIM3D.mode === 'OFF' ? 'HOLD' : AIM3D.mode === 'HOLD' ? 'PUSHUP' : 'OFF'; HTF.on = AIM3D.mode === 'HOLD'; if (!HTF.on && LI.htf) liUnlock(); try { localStorage.setItem('santa.aim3dmode', AIM3D.mode); } catch (er) {} lh(); }); perfRow('PLAYER & MOVES', h);
    const t = document.createElement('button'), lt = () => t.textContent = 'AIM > HOLD-TO-FIRE ARM TIME: ' + HTF.t + ' s'; lt();
    t.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HTF.t = HTF.t === .3 ? .5 : HTF.t === .5 ? .7 : .3; try { localStorage.setItem('santa.htft', HTF.t); } catch (er) {} lt(); }); perfRow('PLAYER & MOVES', t);
    if (typeof perfStep === 'function') { perfStep('AIM UP MAX (3D aim pitch up, deg)', () => HTF.up, v => { HTF.up = v; try { localStorage.setItem('santa.aimUpMax', v); } catch (er) {} }, 5, 10, 85, v => Math.round(v) + '\u00b0');
      perfStep('PUSH-UP DETENT (x pad radius: the level band round the fire point)', () => PU.det, v => { PU.det = +v.toFixed(2); try { localStorage.setItem('santa.puDet', PU.det); } catch (er) {} }, .05, .05, .6, v => (+v).toFixed(2));
      perfStep('PUSH-UP GAIN (how fast the push past the detent tilts)', () => PU.gain, v => { PU.gain = +v.toFixed(1); try { localStorage.setItem('santa.puGain', PU.gain); } catch (er) {} }, .1, .3, 3, v => 'x' + (+v).toFixed(1));
      perfStep('AIM DOWN MAX (3D aim pitch down, deg)', () => HTF.down, v => { HTF.down = v; try { localStorage.setItem('santa.aimDnMax', v); } catch (er) {} }, 5, 10, 85, v => Math.round(v) + '\u00b0'); } }
  { const c = document.createElement('button'), lc = () => c.textContent = 'FREE 3D CAMERA: ' + (FA.cam === 'CLASSIC' ? 'CLASSIC (the normal camera)' : 'SHOULDER (over-the-shoulder zoom)'); lc();
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FA.cam = FA.cam === 'CLASSIC' ? 'SHOULDER' : 'CLASSIC'; try { localStorage.setItem('santa.aim3dCam2', FA.cam); } catch (er) {} lc(); }); perfRow('PLAYER & MOVES', c); }
  if (typeof perfStep === 'function') { perfStep('FREE AIM ASSIST (0 = none, 1 = strong friction)', () => FA.assist, v => { FA.assist = v; try { localStorage.setItem('santa.aim3dAssist', v); } catch (e) {} }, .1, 0, 1, v => (+v).toFixed(1));
    perfStep('FREE AIM SPEED (drag sensitivity x)', () => FA.speed, v => { FA.speed = v; try { localStorage.setItem('santa.aim3dSpeed', v); } catch (e) {} }, .1, .3, 3, v => 'x' + (+v).toFixed(1));
    perfStep('FREE 3D TURN SPEED (deg/s at the edge: held out = it keeps spinning)', () => FA.turnDeg, v => { FA.turnDeg = v; try { localStorage.setItem('santa.aim3dTurn', v); } catch (e) {} }, 15, 60, 400, v => Math.round(v) + '');
    perfStep('FREE 3D TURN CURVE (1 = linear, higher = finer near the centre)', () => FA.curve, v => { FA.curve = v; try { localStorage.setItem('santa.aim3dCurve', v); } catch (e) {} }, .1, 1, 3, v => (+v).toFixed(1));
    perfStep('LOCK-IN PITCH SPEED (rad/s at the edge)', () => LI.pitchRate, v => { LI.pitchRate = v; try { localStorage.setItem('santa.liPitch', v); } catch (e) {} }, .1, .2, 4, v => (+v).toFixed(1));
    perfStep('LOCK-IN PITCH UP (deg)', () => LI.upDeg, v => { LI.upDeg = v; try { localStorage.setItem('santa.liUp', v); } catch (e) {} }, 5, 10, 85, v => Math.round(v) + '');
    perfStep('LOCK-IN PITCH DOWN (deg; 90 = straight down)', () => LI.downDeg, v => { LI.downDeg = v; try { localStorage.setItem('santa.liDown', v); } catch (e) {} }, 5, 10, 89, v => Math.round(v) + '');
    perfStep('LOCK-IN YAW SPEED (rad/s at the edge)', () => LI.yawRate, v => { LI.yawRate = v; try { localStorage.setItem('santa.liYaw', v); } catch (e) {} }, .1, .5, 6, v => (+v).toFixed(1));
    perfStep('FLICK SPEED (pad travel in .16 s that makes a swipe; lower = swipes easier, drags read as swipes sooner)', () => FLICK.at, v => { FLICK.at = v; }, .05, .4, 1.4, v => (+v).toFixed(2)); }
  if (window.JAX) { window.JAX.fa = FA; window.JAX.li = LI; window.JAX.HTF = HTF; window.JAX.PU = PU; window.JAX.FAKEEP = FAKEEP; window.JAX.AIM3D = AIM3D; window.JAX.jetHeld = () => jetHeldNow(); window.JAX.faYaw = () => camYaw; } }, 0);
const GP = { prev: [], idx: -1, id: '', conn: false, lastT: 0, n: 0, why: '', toasted: false, gone: 0 };
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !document.pointerLockElement && !selecting) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (er) {} } });
document.addEventListener('pointerlockchange', () => { TPS.lock = document.pointerLockElement === cv; if (!TPS.lock) mouse.down = mouse.aim = false; });
addEventListener('mousemove', e => { if (!TPS.lock) return; const ss = scopeSens(); camYaw -= e.movementX * TPS.sensX * ss; TPS.pitch = clamp(TPS.pitch + e.movementY * TPS.sensY * ss, -.55, 1.15); });
addEventListener('pointerdown', e => { if (TPS.lock && e.pointerType === 'mouse' && e.button === 2) mouse.aim = true; });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 2) mouse.aim = false; });
cv.addEventListener('touchstart', () => { TPS.pad = false; }, { passive: true });
/* (build 628, his: "this weird artifact of GLASS still shows up when I press too many times" + "my jet feet won't fire unless I tap three or four times"): the
   glass pill is iOS's own touch-and-hold LOUPE / selection gesture. While iOS runs one of its gestures it CANCELS the page's pointer (pointercancel), so a
   held thumb was let go mid-hold -- the held jump died, and a cancel inside 220 ms even read as a tap. The canvas and the sticks now swallow the raw touch
   events (non-passive preventDefault): no loupe, no callout, no double-tap zoom, no stolen holds; the pointer events the game reads are untouched */
for (const el of [cv, ...['pads', 'bombbtn', 'wswap', 'cam'].map(i => document.getElementById(i))]) if (el) for (const ev of ['touchstart', 'touchmove', 'touchend']) el.addEventListener(ev, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
/* (build 864, his on 861: "Xbox controller disconnected" over and over, and twice the controls died, once right after picking up a gun) THE PAD, ROBUST:
   navigator.getGamepads() is read fresh every frame (never a stored pad), the pad is followed by its ID (a reconnect can come back at a new index), and a
   drop / a new pad / the menu taking the pad CLEARS every pad-held state (gpReset): the equip hold, the sprint, the jet hold, RB's grenade wind-up, the
   air bomb's hold, the Y tap timer. Nothing the pad latched can stay latched once the pad is gone. On a reconnect the buttons already down are taken as
   the baseline (never a fresh press). One toast per drop (not one per OS blip). GP.lastT / GP.n / gpModes() feed the crash breadcrumb (10 CRUMB). */
// (Colin, Dec 11, desktop + pad: "RB: press and hold should CHARGE the throw like the touch version ... I can't press and hold it to charge, it just goes away";
// the old RB wind-up aimed at the crosshair's point -- with the pad's 3-D aim pitched at the sky there was no point, so the arc vanished, and pitched down
// it drove into the ground) RB on the ground = the TOUCH SLINGSHOT, driven by the hold: a virtual pull on the bomb button (gb, pad-owned) that grows over
// GPRB.full s (its length = the throw's distance GREN.min .. SLING MAX THROW, the same ease), down the CAMERA's heading (the right stick turns it); the guide,
// the arc, the loft (the long arc), the football throw clip + its release are the touch pull's own (12d / 05s). Release = throw; a TAP (< GPRB.tap s) =
// the old quick throw at the crosshair. In the air RB is unchanged (tap = the drop, hold = the drop aim). X TAP (< GPRB.xTap s) = the WEAPON melee (09f mwpGo,
// alternating hands, or the right stick's side), X HELD = the pickup as before. GPMAP = every button's current action (the perf legend).
const GPRB = { full: 1.0, tap: .18, xTap: .22 };
/* (Colin, Dec 16: no 'growing' arc) PAD GRENADE RANGE: CAMERA (default; the throw's distance comes from where the camera looks, down = short, up = far, the hold only cooks it) / HOLD (the old: the distance grows with the hold) */
const GPNADE = { pitch: (() => { try { return localStorage.getItem('santa.padNadeRange') !== 'HOLD'; } catch (e) { return true; } })(), lo: -.45, hi: .3 };
const _gpND = new THREE.Vector3();
function gpNadeL() { camera.getWorldDirection(_gpND); const f = clamp((_gpND.y - GPNADE.lo) / (GPNADE.hi - GPNADE.lo), 0, 1); return Math.max(16, f * ssRange()); }
const GPRIDE = { yHold: .4 };   /* (2086) Y held = get off any ride */
/* (Colin, Dec 16: the Gears of War muscle memory) PAD LAYOUT: GEARS (default) / OLD. GEARS: RB = RELOAD (a press mid-reload = the active-reload tap), LB = the GRENADE
   (RB's old verb, the same: hold = charge the throw, release = throw, tap = quick throw; in the air tap = drop, hold = drop aim), L3: TAP = the dodge (on release),
   HELD (> GPL.l3Tap s) = the SPRINT (LB's old verb). OLD = RB grenade, LB sprint, L3 dodge on press */
const GPL = { gears: (() => { try { return localStorage.getItem('santa.padlayout') !== 'OLD'; } catch (e) { return true; } })(), l3Tap: .22 };
const gpNadeB = () => GPL.gears ? 4 : 5;
/* (Colin, Dec 16) FACE BUTTONS: B SWAP (default) = B next weapon, X melee, Y weapon melee tap / pickup hold; OLD = B melee, X weapon melee / pickup, Y next weapon */
const GPF = { bswap: (() => { try { return localStorage.getItem('santa.padface') !== 'OLD'; } catch (e) { return true; } })() };
const gpFB = () => GPF.bswap ? { melee: 2, swap: 3, x: 1 } : { melee: 1, swap: 3, x: 2 };   /* (Colin, Dec 16 v2) Y swap, B weapon melee / pickup, X melee */
const GPMAP_OLD = { A: 'jump (held in the air: jetpack)', B: 'melee (air: air attack; stick DOWN + B: slam)', X: 'TAP weapon melee (saber slash) / HOLD pick up + interact (guns, bike, jet)', Y: 'next weapon',
  LB: 'sprint (held)', RB: 'grenade: HOLD = charge the throw (the arc grows), release = throw; tap = quick throw; air: tap = drop, hold = drop aim', LT: 'aim (ADS; air: scope)', RT: 'fire',
  L3: 'dodge roll', R3: 'slide / HOLD rising-rocket charge (air: aim FORWARD / DOWN / UP; scope: zoom 2)', 'D-pad L/R': '(free: the bottom HUD buttons, next)', 'D-pad DOWN': 'holster', 'D-pad UP': 'goggles (riding: drive-by)', START: 'menu', RIDING: 'Y HOLD .4 s = get off (bike + jet)', 'JET BIKE': 'L stick fly + strafe | R stick X turn, Y aim up / down | RT guns | LT aim (slow, camera in) | A hold rise | B hold descend | LB / RB barrel roll | X bombs | Y hold get off' };
const GPMAP_GEARS = Object.assign({}, GPMAP_OLD, { RB: 'RELOAD (mid-reload: the active-reload tap)', LB: 'grenade: HOLD = charge the throw, release = throw; tap = quick throw; air: tap = drop, hold = drop aim', L3: 'HOLD sprint (on skates: BOOST); TAP: dodge roll' });
const GPMAP_BSWAP = { B: 'TAP weapon melee (saber slash) / HOLD pick up + interact', X: 'melee (air: air attack; stick DOWN + X: slam)', Y: 'next weapon (never grenades); riding: HOLD .4 s = get off' };
const gpMapNow = () => Object.assign({}, GPL.gears ? GPMAP_GEARS : GPMAP_OLD, GPF.bswap ? GPMAP_BSWAP : {});
const GPMAP = gpMapNow();
function gpRB(g) { const now = performance.now();
  const NB = gpNadeB(); if (g.hit(NB)) { GP.rbT = now; QN.held = true; GP.qn = true; return; }
  if (GP.rbT && g.held(NB)) { const h = (now - GP.rbT) / 1000; if (h >= GPRB.tap && !GP.rbSling && player.grounded && typeof gb !== 'undefined' && !gb && typeof ssRange === 'function') {
      gb = { id: 'pad', pad: true, t0: now, cx: 0, cy: 0, kx: 0, ky: 0, stick: true, out: true, sling: true, decided: true }; GP.rbSling = true; GREN.d = GREN.min; }
    if (GP.rbSling && gb && gb.pad) { const k = clamp((h - GPRB.tap) / GPRB.full, 0, 1), L = GPNADE.pitch ? gpNadeL() : Math.max(16, k * ssRange()), rx = g.rx || 0, ph = (GTURN.on && !GTURN.padC ? clamp(rx / GTURN.band, -1, 1) : 0) * GTURN.padAng * Math.PI / 180; gb.padRx = rx; gb.kx = -Math.sin(ph) * L; gb.ky = Math.cos(ph) * L; QN.held = true; GP.rbK = k; } /* (GRENADE TURN) the stick's x inside the band aims the throw off the camera, the power kept */ return; }
  if (GP.rbT && !g.held(NB)) { GP.rbT = 0; GP.qn = false; if (GP.rbSling) { GP.rbSling = false; const G = gb; if (G && G.pad) { gb = null; QN.held = false; const ok = typeof slingRelease === 'function' && slingRelease(G); GP.rbVia = ok ? 'sling' : 'quick'; if (!ok) { gbTarget(G); quickNade(); } GP.rbThrows = (GP.rbThrows || 0) + 1; GP.rbPend = player.nadePend ? +Math.hypot(player.nadePend.x - player.pos.x, player.nadePend.z - player.pos.z).toFixed(1) : null; GP.rbD = +GREN.d.toFixed(1); } return; }
    if (QN.held && !QN.key) { QN.held = false; quickNade(); } } }
function gpXMelee(g) { const now = performance.now(), XB = gpFB().x; if (g.hit(XB)) GP.xT = now;
  if (GP.xT && !g.held(XB)) { const t = now - GP.xT; GP.xT = 0; if (t < GPRB.xTap * 1000 && !(typeof EMP !== 'undefined' && EMP.padOwn) && typeof mwpGo === 'function') { const side = Math.abs(g.rx) > .4 ? Math.sign(g.rx) : (GP.xSide = -(GP.xSide || -1)); if (mwpGo(side)) GP.xMel = (GP.xMel || 0) + 1; } } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const d = document.createElement('div'); d.style.cssText = 'font:600 10px/1.35 ui-monospace,monospace;color:#bff;padding:4px 6px;white-space:normal';
  const dl = () => { Object.keys(GPMAP).forEach(k => delete GPMAP[k]); Object.assign(GPMAP, gpMapNow()); d.textContent = 'GAMEPAD MAP: ' + Object.entries(GPMAP).map(([k, v]) => k + ' = ' + v).join(' | '); }; dl();
  { const b = document.createElement('button'), l = () => b.textContent = 'PAD LAYOUT: ' + (GPL.gears ? 'GEARS (RB reload, LB grenade, L3 tap dodge / hold sprint)' : 'OLD (RB grenade, LB sprint, L3 dodge)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GPL.gears = !GPL.gears; try { localStorage.setItem('santa.padlayout', GPL.gears ? 'GEARS' : 'OLD'); } catch (er) {} l(); dl(); }); perfRow('GAMEPAD', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'FACE BUTTONS: ' + (GPF.bswap ? 'NEW (Y next weapon, B weapon melee / pickup, X melee)' : 'OLD (B melee, X weapon melee / pickup, Y next weapon)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GPF.bswap = !GPF.bswap; try { localStorage.setItem('santa.padface', GPF.bswap ? 'BSWAP' : 'OLD'); } catch (er) {} l(); dl(); }); perfRow('GAMEPAD', b); }
  perfRow('GAMEPAD', d); if (window.JAX) window.JAX.gp = { GP, GPRB, GPMAP, GPL, gb: () => gb }; }, 0);
function gpReset(why) { if (typeof gb !== 'undefined' && gb && gb.pad) { gb = null; QN.held = false; } GP.rbT = 0; GP.rbSling = false; GP.xT = 0; GP.prev = []; GP.yT = 0; GP.ryUp = false; padA.held = false; LOAD.padHold = false; input.sprintPad = false; GP.r3T = 0; GP.r3Hold = false; GP.l3T = 0; GP.l3Boost = false; GP.yRideT = 0; if (typeof JETV !== 'undefined') JETV.pad = null;   /* (2096) EVERY held pad state: an R3 held while the pad block stopped (a menu, a pause, a lost pad) stayed GP.r3Hold = true -- on skates the BOOST forever, on foot the rocket charge (standing still) */
  if (GP.qn && QN.held && !QN.key) QN.held = false; GP.qn = false; /* a wind-up the pad began: dropped, not thrown */ if (AIRNADE.btn === 'pad') { try { airNadeUp(); } catch (e) { AIRNADE.btn = null; } }
  if (why) GP.why = why; }
function gpModes() { const P = player, m = []; if (LOAD.padHold) m.push('equipHold'); if (input.sprintPad) m.push('sprint'); if (QN.held) m.push('nadeWind'); if (AIRNADE.on || AIRNADE.btn) m.push('airBomb');
  if (RF.hold) m.push('rfHold'); if (RF.dsHold) m.push('rfDown'); if (padA.held) m.push('jetHold'); if (typeof menuOpen === 'function' && menuOpen()) m.push('menu'); if (selecting) m.push('title');
  if (P.kd) m.push('knocked'); if (P.readyT > 0) m.push('ready'); if (P.swapT < SWAP.half * 2) m.push('swap'); if (GCAT.live) m.push('catch'); if (HOL.on) m.push('holster'); if (BIKE.on) m.push('bike'); return m; }
function gpToast(t) { try { lootToast(t, 0x9fe8ff); } catch (e) {} }
addEventListener('gamepaddisconnected', e => { if (GP.id && e.gamepad && e.gamepad.id === GP.id) { GP.lost = true; } });
addEventListener('gamepadconnected', () => { GP.lost = false; });
/* (2096) the window losing focus (alt-tab, a notification, the app switcher) never sends the key-ups / the pad's releases: drop every held key + pad state */
function inputDrop(why) { try { for (const k in keys) keys[k] = false; } catch (e) {} try { gpReset(why); } catch (e) {} if (typeof BOOST2 !== 'undefined') BOOST2.held = false; }
addEventListener('blur', () => inputDrop('blur')); document.addEventListener('visibilitychange', () => { if (document.hidden) inputDrop('hidden'); });
function readPad() {
  const pads0 = navigator.getGamepads ? navigator.getGamepads() : []; let g = null, first = null;
  for (const p of pads0) if (p && p.connected) { if (!first) first = p; if (GP.id && p.id === GP.id) { g = p; break; } } if (!g) g = first;
  if (!g) { if (GP.id) { gpReset('lost'); GP.gone = GP.gone || performance.now(); if (!GP.toasted && performance.now() - GP.gone > 600) { GP.toasted = true; gpToast('CONTROLLER DISCONNECTED'); } } GP.conn = false; return null; }
  if (g.id !== GP.id || g.index !== GP.idx || !GP.conn) { const back = !!GP.id; gpReset(g.id !== GP.id ? 'new pad' : 'reconnect'); GP.id = g.id; GP.idx = g.index; GP.conn = true; GP.n = (GP.n || 0) + (back ? 1 : 0);
    GP.prev = g.buttons.map(b => !!(b && (b.pressed || b.value > .5))); /* held at the reconnect = the baseline, never a fresh press */
    if (back && GP.toasted) gpToast('CONTROLLER CONNECTED'); GP.toasted = false; GP.gone = 0; }
  const ax = i => { const v = g.axes[i] || 0; return Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86; };
  const bt = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5)), btv = i => g.buttons[i] ? g.buttons[i].value : 0;
  const was = GP.prev, now = []; for (let i = 0; i < g.buttons.length; i++) now[i] = bt(i); GP.prev = now; const hit = i => now[i] && !was[i];
  if (weapon() === 'dual' && !TPS.pad) DUAL.side = 'A';
  const any = now.some(Boolean) || g.axes.some(v => Math.abs(v) > .3); if (any) GP.lastT = performance.now(); if (any && !TPS.pad) { TPS.pad = true; }
  return { lx: ax(0), ly: ax(1), rx: ax(2), ry: ax(3), lt: btv(6), rt: btv(7), hit, held: i => now[i] };
}

function readInput() {
  input.downShot = false;
  input.move.set(pads.L.x, -pads.L.y);
  const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const ky = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  if (kx || ky) input.move.set(kx, ky).normalize();
  if (input.move.length() > 1) input.move.normalize();
  const rl = Math.hypot(pads.R.x, pads.R.y);
  const now = performance.now();
  airsTick(now); /* (AIRS) when she left the ground / was last hit */
  { const p = hoverPad(); /* (build 626: either stick) (build 583) the held press in the air = the double jump, while it is unused (no jetpack fuel) */
    if (HCATCH.holdDJ && p && !p.djDone && hoverHeldNow() && now - p.t0 > HCATCH.djHold * 1000 && !player.grounded && player.jumps < 2 && JET.fuel <= 0 && !player.wr) { p.djDone = true; input.jump = true; input.jumpHold = true; input.jumpSide = player.jumpSide; } /* (869) jumpHold: the hold's double jump sounds as the jet, not a jump */ }
  if (rl > FIRE.at) { if (!pads.R.outT) pads.R.outT = now; } else if (rl < FIRE.at - .1) pads.R.outT = 0;
  input.aiming = rl > .25; input.firing = rl > FIRE.at && pads.R.outT && now - pads.R.outT > FIRE.wait && isGun();
  if (input.aiming) input.aim.set(pads.R.x, -pads.R.y).normalize();
  input.turn = 0;
  if (CTRL.mode === 'orbit') {
    // KORAJIN'S RIGHT STICK: sideways TURNS THE CAMERA (rate, curved, dead zone), held UP aims straight down the camera and fires;
    // up + sideways = aim while turning. Flick = pickaxe and tap = jump are unchanged.
    const rx = pads.R.x, up = -pads.R.y, ax = Math.abs(rx);
    input.turn = ax > CTRL.dead ? Math.sign(rx) * Math.pow((ax - CTRL.dead) / (1 - CTRL.dead), CTRL.curve) : 0;
    // (build 173, his: "pulling the grenade and tilting left / right she turns but the camera doesn't follow"): bombs aim LIKE THE GUNS --
    // sideways turns the camera (she turns with it), the throw goes down the camera line, the push up sets the distance
    input.aiming = up > CTRL.upAt; input.aim.set(0, 1);
    if (nadeShown && Math.hypot(rx, up) > .3) { input.aiming = true; input.aim.set(0, 1); } // (build 173) straight down the camera; the camera turn steers it
    if (up > FIRE.at) { if (!pads.R.outT2) pads.R.outT2 = now; } else if (up < FIRE.at - .1) pads.R.outT2 = 0;
    input.firing = up > FIRE.at && pads.R.outT2 && now - pads.R.outT2 > FIRE.wait && isGun();
    // DOWN SHOT: in the air, the stick HELD down (past FIRE.at for DOWN.wait ms -- a flick is over sooner and stays the pickaxe)
    if (-up > FIRE.at) { if (!pads.R.dnT) pads.R.dnT = now; } else if (-up < FIRE.at - .1) pads.R.dnT = 0;
    input.downShot = !player.grounded && pads.R.dnT && airsFresh(pads.R.dnT) && now - pads.R.dnT > DOWN.wait && isGun(); // (build 60: every gun shoots down; only the RPG lifts him) (AIRS: a down hold begun in the air only)
    /* (ATP, 09) AIR THUMB PITCH: in the air the whole pad aims (its y = the pitch) -- held past FIRE.wait it fires (release guns: hold / lift), never the binary down-shot */
    if (typeof atpRead === 'function' && atpRead(now)) { if (!pads.R.atT) pads.R.atT = now; input.firing = now - pads.R.atT > FIRE.wait; input.aiming = true; input.downShot = false; pads.R.dnT = 0; } else pads.R.atT = 0;
    puRead(now, up);
  }
  /* (968) THE RISING ROCKET's charge: the right stick HELD DOWN on the ground (past FIRE.at for RKT.wait s -- a swipe is over sooner and stays the SLIDE;
     on the ground a held down did nothing in KORAJIN's stick), V held (keyboard), R3 held (gamepad, set below). 05g rktTick reads input.rkHold */
  { const dn = pads.R.id !== null && pads.R.y > FIRE.at && pads.R.y > Math.abs(pads.R.x); if (dn) { if (!pads.R.rkT) pads.R.rkT = now; } else pads.R.rkT = 0;
    input.rkHold = (typeof RKT !== 'undefined' && RKT.on) && ((dn && now - pads.R.rkT > RKT.wait * 1000) || !!keys.KeyV || !!GP.r3Hold);
    /* (05z, his call) ON BLADES the right stick held DOWN is the BOOST instead of the rising-rocket charge (+ V / R3 / Shift) */
    /* (Colin's blades controls, 1629) ON BLADES: the right stick held DOWN is the CHARGE again (the rising rocket: release = launchCharged, the left stick's way or up),
       the old boost hold is gone (the pads stay). SPRINT SKATE = the shield gesture: the right thumb HELD STILL on the pad (or Shift) -- no shield on blades */
    /* (Colin, after 1629: "while you're wearing skates the charge launch just becomes the jet boost") ON SKATES the right stick held DOWN = the JET BOOST (as long as it is
       held + the meter lasts), NO charge launch on skates; R3 held / keyboard B / V the same. On foot the charge launch is untouched */
    /* (1635) ON SKATES: the right stick held DOWN = the CHARGE LAUNCH (as on foot), only the stick; R3 / B / V = the BOOST (with the jet-feet hold in the air, 10) */
    { const sk = typeof bladesOn === 'function' && bladesOn(); if (typeof BOOST2 !== 'undefined') BOOST2.held = !!(sk && (keys.KeyB || keys.KeyV || GP.r3Hold || GP.l3Boost || BOOST2.dbg || (BLADES.rightBoost && BLADES.rhHold)));   /* (Colin: "boost happens on the ground too by holding the jump side") the right pad held still = BOOST */ if (sk) input.rkHold = (typeof RKT !== 'undefined' && RKT.on) && dn && now - pads.R.rkT > RKT.wait * 1000; }   /* (1629) the JET BOOST: no touch / pad input yet (Colin: only an obviously free one) -- keyboard B held (free on blades: B is only the bike / jet rides') + JAX.blades.boost(on) */
    if (typeof bladesOn === 'function' && bladesOn()) { const R = pads.R, still = R.id !== null && (R.max || 0) < .3 && Math.hypot(R.x, R.y) < .2; R.stillT = still ? (R.stillT || now) : 0; const hold = (still && now - R.stillT > BLADES.sprintAt * 1000) || (R.id !== null && !!R.rhLatch); R.rhLatch = R.id !== null && hold; BLADES.rhHold = hold;
      /* (1685, Colin: "while BOOSTING in the air, the RIGHT stick up / down tilts her ... to aim the jets like Rocket League") the boost hold LATCHES until the thumb lifts; in the air its
         up / down (past a .2 dead zone) = BLADES.tilt (up = nose down), and that pad's aim / fire / down-shot / charge are off while it boosts */
      { const y = -(R.y || 0), a = Math.abs(y); BLADES.tilt = R.rhLatch && BLADES.rightBoost && BLADES.boostTilt && !player.grounded && a > .2 ? Math.sign(y) * Math.min(1, (a - .2) / .6) : 0; } BLADES.sprintHeld = (hold && !BLADES.rightBoost) || !!keys.ShiftLeft || !!GP.l3Hold; }   /* (1638) BLADES RIGHT HOLD: BOOST (default -- the hold is the boost, 05z / below) / SPRINT */
    else if (typeof BLADES !== 'undefined') BLADES.sprintHeld = false; }
  if (PU.act) { input.downShot = false; input.rkHold = false; pads.R.rkT = 0; } /* (PUSH-UP) a thumb brought down while firing is the pitch, never the charge / down shot */
  input.downShot = relDown(input.downShot); /* (build 837) release guns: hold aims down, the lift fires one (09 relDown) */
  if (typeof BLADES !== 'undefined' && pads.R.rhLatch && BLADES.rightBoost && typeof bladesOn === 'function' && bladesOn()) { input.downShot = false; input.rkHold = false; } /* (1685) the latched boost hold never shoots down / charges */
  input.firing = relFire(input.firing); /* (build 820) HOLD TO AIM, RELEASE TO FIRE on the touch right pad (09 RF) */ if (typeof BLADES !== 'undefined' && pads.R.rhLatch && BLADES.rightBoost && typeof bladesOn === 'function' && bladesOn()) { input.firing = false; input.aiming = false; }
  if (keys.KeyX && !player.grounded && isGun()) input.downShot = true;
  if (keys.KeyJ) input.turn = -1; if (keys.KeyL) input.turn = 1;
  if (mouse.active && pads.R.id === null && isGun()) input.firing = input.firing || mouse.down;
  // TPS: the mouse (locked) / the gamepad
  input.tpsAim = false;
  ADS.on = false;
  if (TPS.lock) { input.tpsAim = mouse.aim || mouse.down; if (isGun()) input.firing = mouse.down; ADS.on = mouse.aim && !HOL.on; }
  faRead(now); /* (FREE 3D AIM) touch TPS: the drag turns the camera, the FIRE button fires */
  liRead(now, player.dtLast || .016); puTick(player.dtLast || .016); /* (LOCK-IN AIM) fire, back to the centre = the locked 3-D aim */
  const g = readPad();
  if (!(g && TPS.pad && !menuOpen()) && (LOAD.padHold || input.sprintPad || padA.held || GP.yT || AIRNADE.btn === 'pad' || GP.qn || GP.r3T || GP.r3Hold || GP.l3T || GP.l3Boost || GP.yRideT)) gpReset('pad off'); /* (build 864) the pad block not running = nothing it latched stays held */
  if (g && TPS.pad && !menuOpen()) { // (build 208) the menu card owns the pad while it is open (src/08_select.js)
    const dt = player.dtLast || .016;
    if (Math.hypot(g.lx, g.ly) > .05) input.move.set(g.lx, -g.ly); if (input.move.length() > 1) input.move.normalize();
    /* (2086) RIDING on the pad: Y HELD GPRIDE.yHold s = get off, every ride (the bike, the jet); a shorter Y tap keeps its own job (the next weapon). THE JET BIKE takes the
       pad whole (05q jvInputPad): the on-foot buttons are off while she flies it -- X = bombs, LB / RB = barrel roll; the sticks, RT / LT, A / B are read there */
    const nowP = performance.now(), rideW = typeof RIDE_EXIT !== 'undefined' ? RIDE_EXIT.who.find(w => { try { return w.active(); } catch (e) { return false; } }) : null, jetR = typeof JETV !== 'undefined' && JETV.ride;
    let yTap = false; if (rideW) { if (g.hit(3)) GP.yRideT = nowP; if (GP.yRideT && g.held(3) && nowP - GP.yRideT >= GPRIDE.yHold * 1000) { GP.yRideT = 0; GP.yRideUsed = true; GP.rideExits = (GP.rideExits || 0) + 1; try { rideW.exit(); } catch (e) {} }
      if (GP.yRideT && !g.held(3)) { GP.yRideT = 0; yTap = true; } } else GP.yRideT = 0;
    GP.rx = g.rx; GP.ry = g.ry; GP.rxT = nowP;   /* (Dec 16) the right stick for the motorcycle's camera aim (05m bkCamAimIn) */
    if (jetR) { JETV.pad = { t: nowP, rx: g.rx, ry: g.ry, rt: g.rt, lt: g.lt, a: g.held(0), b: g.held(1) }; if (g.hit(2) && typeof jvBombDrop === 'function') jvBombDrop(); if (g.hit(4) && typeof jvRoll === 'function') jvRoll(-1); if (g.hit(5) && typeof jvRoll === 'function') jvRoll(1); }
    else {
    AIRNADE.sx = g.rx; AIRNADE.sy = g.ry; if (!AIRNADE.on) { const ss = scopeSens(); /* (build 891) slower down the scope (09f) */ camYaw -= g.rx * Math.abs(g.rx) * TPS.padX * dt * ss; TPS.pitch = clamp(TPS.pitch + g.ry * Math.abs(g.ry) * TPS.padY * dt * ss, -.55, 1.15); if (typeof ARPAD !== 'undefined' && ARPAD.own()) ARPAD.p = clamp(ARPAD.p + g.ry * Math.abs(g.ry) * TPS.padY * dt * ss, -1.2, 1.5); } /* (build 677) the right stick moves the air drop's landing point instead */
    /* (his: "LEFT CLICK doesn't shoot a gun"): with a pad plugged in, this line used to overwrite the mouse every frame -- the mouse (locked) now adds in */
    const mL = TPS.lock && mouse.down, mR = TPS.lock && mouse.aim;
    input.tpsAim = g.lt > .3 || g.rt > .3 || mL || mR; if (isGun()) input.firing = g.rt > .4 || mL; ADS.on = (g.lt > .3 || mR) && !HOL.on;
    if (weapon() === 'dual') { const r = g.rt > .4, l = g.lt > .4; input.firing = r || l || (TPS.lock && mouse.down); DUAL.side = r && l ? 'A' : r ? 'R' : 'L'; ADS.on = false; } // (build 189) dual: RT = the right gun, LT = the left, both = alternating
    /* (Colin, Dec 16) LT in the air = the SCOPE, as on the ground (was: LT + RT in the air = the DOWN SHOT -- held aim + fire knocked into the air turned into a straight-down
       barrage + the overhead camera). R3 in the air CYCLES the air aim: FORWARD -> STRAIGHT DOWN -> STRAIGHT UP -> FORWARD (a chime each step); landing = FORWARD. DOWN + RT = the
       down shot; UP + RT = straight up (09 airPadLevel). GPAIR (perf: PAD AIR AIM R3 CYCLE ON / OFF) */
    if (player.grounded) GPAIR.mode = 0; if (GPAIR.on && !player.grounded && GPAIR.mode === 1 && g.rt > .4 && isGun()) { input.downShot = true; input.firing = false; }
    if (g.hit(0)) { input.jump = true; input.jumpSide = 'K'; padA.t0 = performance.now(); } padA.held = g.held(0); // (build 187) A held in the air = the jetpack
    /* (build 902, his: CoD Xbox: "he keeps pressing X expecting a pickup") B = MELEE (X's old verb: in the air the air attack; L stick DOWN + B = the slam), X HELD = PICK UP /
       INTERACT (a world gun, the bike), Y = the next weapon, L3 = the DODGE (B's old verb), R3 = the slide (zoom 2 down the scope). The EMP keeps X while a missile
       is near (09e EMP PAD) -- then X fires it, never a pickup. */
    if (g.hit(10) && !GPL.gears) { input.roll = true; input.rollDir.set(input.move.x, input.move.y); input.rollQ = .15; } /* (GEARS: on L3's release, below) */
    // (his: "you're supposed to be able to melee in the air; on gamepad it just slams down to the ground. To slam you have to push DOWN + melee")
    // B (build 902; was X) in the air = the air attack; only the left stick held DOWN (toward the camera) + B = the slam
    if (g.hit(gpFB().melee)) { if (!player.grounded && g.ly > .6 && Math.abs(g.ly) > Math.abs(g.lx)) input.slam = true; else { input.swing = true; input.swingQ = .25; input.swingDir.set(0, 0); input.swingAim.set(g.rx, -g.ry); } }
    if (typeof BLADES !== 'undefined') BLADES.gpTilt = Math.abs(g.ry || 0) > .2 ? -(g.ry) : 0; /* (1685) the pad's right stick y: the boost tilt in the air (05z) */
    { const up = g.ry < -.8; if (up && !GP.ryUp && ((player.wr && (player.wr.kind === 'up' || player.wr.kind === 'cling')) || (player.wrLip && !player.grounded))) { input.swing = true; input.swingQ = .25; input.swingDir.set(0, 1); } GP.ryUp = g.ry < -.5 && (GP.ryUp || up); } /* (build 347) on a wall run UP the RIGHT STICK flicked UP = the flick up (lip pop / kick up), like the touch pad's swipe */
    if (SCOPE.want && g.hit(11)) SCOPE.step = SCOPE.step === 2 ? 1 : 2; /* (build 891) R3 down the scope = zoom 2 (09f) */ else if (g.hit(11) && !player.grounded && GPAIR.on) { GPAIR.mode = (GPAIR.mode + 1) % 3; try { sfxSet('ui', .5, [1, .8, 1.3][GPAIR.mode], [1.05, .85, 1.35][GPAIR.mode]); } catch (e) {} } /* (GPAIR) the air aim cycle */ else if (g.hit(11) && player.grounded) GP.r3T = performance.now(); /* (968) R3: a TAP = the slide (on release), HELD = the rising-rocket charge */
    if (GP.r3T && !g.held(11)) { if (performance.now() - GP.r3T < RKT.wait * 1000 && player.grounded) input.slide = true; GP.r3T = 0; } GP.r3Hold = !!GP.r3T && g.held(11) && performance.now() - GP.r3T >= RKT.wait * 1000; /* (build 902) R3 only: L3 is the dodge */ // (build 188) click EITHER stick = the slide
    // (build 188, his layout): d-pad LEFT / RIGHT cycle the weapons (Y still steps forward), d-pad DOWN = holster, RB = a QUICK GRENADE at the
    // crosshair from any weapon, LB free
    // (build 473, his: "Y = PICK UP / EQUIP weapons, plus swapping"): Y HELD by a world gun = the equip hold (the ring, 401); a Y TAP with none in reach = the next
    // weapon. X melee, B dodge / roll, the d-pad LEFT / RIGHT swap, DOWN unarmed. (SUPERSEDED by build 902: X pickup, B melee, Y next, L3 dodge.)
    if (rideW ? yTap : g.hit(gpFB().swap)) { HOL.on = false; swapTo(wpn + 1); } /* (build 902) Y = the next weapon, always (the pickup is X's now); (2086) riding: on a short tap's release (held = get off) */
    /* (Colin, Dec 16) the D-pad L/R no longer swaps weapons (B does; L/R is kept for the bottom HUD buttons) */ if (g.hit(13)) { HOL.on = !HOL.on; sfxClink(); }
    if (GPL.gears) { if (g.hit(10)) GP.l3T = clock + 1e-6; const l3h = g.held(10) && GP.l3T && clock - GP.l3T > GPL.l3Tap; input.sprintPad = l3h; GP.l3Boost = l3h; if (GP.l3T && !g.held(10)) { if (clock - GP.l3T <= GPL.l3Tap) { input.roll = true; input.rollDir.set(input.move.x, input.move.y); input.rollQ = .15; } GP.l3T = 0; } }   /* (Colin, Dec 16) a TAP is the dodge roll again (on release), the HOLD stays sprint / boost */   /* (2096, Colin: 'never use it') the L3 TAP dodge is gone; HELD = the sprint on foot, the BOOST on skates (05z BOOST2.held reads GP.l3Boost) */   /* (GEARS) L3: a TAP = the dodge (on release), HELD = the sprint */
    else input.sprintPad = g.held(4); /* (build 565) LB held while moving = the SPRINT (07b); (build 864) LB is ONLY the sprint now */
    if (GPL.gears && g.hit(5) && typeof arStart === 'function') { if (typeof AR !== 'undefined' && AR.st) arTap('pad'); else arStart(weapon(), true); }   /* (GEARS) RB = RELOAD (mid-reload: the active-reload tap) */
    gpXMelee(g);   /* (Colin, Dec 11) X TAP = the WEAPON melee (the saber slash, as the touch swipe); X HELD stays the pickup */
    LOAD.padHold = g.held(gpFB().x) && !(typeof EMP !== 'undefined' && EMP.padOwn) && performance.now() - (GP.xT || 0) > GPRB.xTap * 1000; /* (build 902) X HELD = the pickup / interact hold (05g, the bike); was Y */ // /* (build 864, his: "Y should be the way you swap weapons rather than LB"): Y HELD by a world gun = the equip hold (05g), a Y TAP = the next gun; LB no longer equips */
    if (g.hit(gpNadeB()) && airNadeOK()) airNadeDown('pad'); else if (AIRNADE.btn === 'pad' && !g.held(gpNadeB())) airNadeUp(); /* (build 677) in the air: tap = drop, hold = drop aim */
    else gpRB(g); /* RB: hold = wind up + aim, release = throw */
    if (QN.held) input.tpsAim = true; /* she faces the crosshair while winding up */
    if (weapon() === 'grenade' && g.hit(7)) throwReq.set(0, .3 + .7 * clamp((TPS.pitch + .2) / 1.1, 0, 1), 1);
    }
  }
  gbAimInput(); /* (build 416) the grenade stick aims */
  // UNARMED (build 474, his: "we have those crazy unarmed flip-punch animations (the SMASH melee chain): you could just play those on the TRIGGER when unarmed"):
  // with no weapon out the fire input -- RT, the left click, the right pad's fire hold -- is input.fist: held, the SMASH chain plays on (10_update)
  input.fist = weapon() === 'none' && !selecting && !!((CTRL.mode === 'orbit' ? pads.R.outT2 && now - pads.R.outT2 > FIRE.wait : rl > FIRE.at && pads.R.outT && now - pads.R.outT > FIRE.wait)
    || (mouse.down && (TPS.lock || (mouse.active && pads.R.id === null))) || (g && TPS.pad && !menuOpen() && g.rt > .4));
  TPS.on = TPS.lock || TPS.pad || faOn() || LI.locked; xhair.classList.toggle('on', TPS.on && !selecting);
}

/* (1571 + 1622: on the ORIGINAL hit samples) (Colin, BALL ARENA: "a sound effect for when you come in contact with the ball, variations for when you hit it, different levels of ball sound")
   THE BALL SET, synthesised (no files; fresh nodes per hit through OUT(), so a context replace never strands it). sfxBall(kind, speed, at):
     kind 'hit' (her body / strike / a blast's push: the ball's change of velocity, m/s) -> by BALLSND.t:
       TOUCH  < 7 m/s   a soft rubbery thump (a sine 150-210 -> 70 Hz, ~90 ms, a little lowpassed noise)
       MEDIUM 7-18      a punchy, bassy 'boomf' (a sine 110-135 -> 45 Hz, ~180 ms, a triangle body, a 1.8 kHz scuff)
       HARD   >= 18     the medium + a SUB (70 -> 35 Hz, ~260 ms) + a bright crack + a short ENERGY RING (3 inharmonic partials, 0.35 s, a slight downward glide: the cyber ball)
     kind 'shot' (a bullet on it): a small tick / ping (2.4-3.4 kHz, 40 ms + an 8 ms click)
     kind 'bounce' (the bowl: the normal speed, m/s; silent under BALLSND.bmin): the touch / medium voice, quieter, by speed, falling off with distance (silent past 45 m)
   3 variations a tier (BALLSND.V: pitch / length / layer mix), never the same twice running, +-6 % pitch wander each hit; a COOLDOWN per kind (performance
   clock, so a context replace never stalls it) so rolling contact doesn't machine-gun. Perf ARENA: BALL SOUND NEW / OLD + BALL SOUND VOL. (santa.ballsnd, santa.ballv) */
const BALLSND = { on: (() => { try { return localStorage.getItem('santa.ballsnd') !== 'OLD'; } catch (e) { return true; } })(),
  vol: (() => { try { const v = parseFloat(localStorage.getItem('santa.ballv')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })(),
  t: { med: 7, hard: 18 }, bmin: 2.5, far: 45, cd: { touch: .09, med: .07, hard: .06, shot: .035, bounce: .08 }, last: {}, vi: {}, n: 0,
  rv: { touch: .55, bounce: .6, kick: .8, smash: .95 },   /* (1847) the REAL ball's levels (x the distance / speed k, x BALL SOUND VOL) */
  V: { touch: [[180, 1, .09], [150, .9, .1], [210, 1.1, .08]], med: [[125, 1, .18], [110, .92, .2], [135, 1.08, .16]], hard: [[118, 1, .2], [104, .94, .22], [130, 1.05, .19]] }, nb: null };
function ballNoise(ac) { if (!BALLSND.nb) { const n = Math.floor(ac.sampleRate * .3), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; BALLSND.nb = b; } return BALLSND.nb; }
function ballOsc(ac, o, type, f0, f1, t0, glide, dur, peak) { const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t0); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + glide);
  g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + .004); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); s.connect(g); g.connect(o); s.start(t0); s.stop(t0 + dur + .02); }
function ballNz(ac, o, t0, dur, type, f, q, peak) { const s = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ballNoise(ac); bf.type = type; bf.frequency.value = f; bf.Q.value = q;
  g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + .002); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); s.connect(bf); bf.connect(g); g.connect(o); s.start(t0, Math.random() * .2); s.stop(t0 + dur + .02); }
function sfxBall(kind, speed, at) { if (!BALLSND.on) return false; const ac = AC; if (!ac || ac.state !== 'running') return false;
  let tier = kind === 'shot' ? 'shot' : speed >= BALLSND.t.hard ? 'hard' : speed >= BALLSND.t.med ? 'med' : 'touch', k = 1;
  if (kind === 'bounce') { if (!(speed >= BALLSND.bmin)) return false; tier = speed >= BALLSND.t.hard ? 'med' : 'touch'; k = Math.min(1, .25 + speed / 22) * .75; }
  if (at && typeof player !== 'undefined') { const d = at.distanceTo(player.pos); if (d > BALLSND.far) return false; const f = 1 - d / BALLSND.far; k *= .25 + .75 * f * f; }
  const key = kind === 'bounce' ? 'bounce' : tier, now = performance.now() / 1000; if (now - (BALLSND.last[key] || -9) < BALLSND.cd[key]) return false; BALLSND.last[key] = now;
  const o = OUT(), t0 = ac.currentTime + .003, r = 1 + (Math.random() * 2 - 1) * .06, V = k * BALLSND.vol;
  /* (1847, REAL SFX BALL) the RECORDED ball (tools/sfx_real.py ball): touch / bounce = a slowed ping-pong 'pock' (a big hollow ball), the kick = a real punch
     + that ring, the smash = a heavy hit + punch + ring. They replace the old sample + synth layers; her shots keep the synth tick. */
  if (REAL.ball && tier !== 'shot' && SNDS.bl_touch) { const B = BALLSND.rv; let ok = null;
    try { if (kind === 'bounce') ok = sfxSet('bl_touch', B.bounce * V, tier === 'med' ? .82 : .9, tier === 'med' ? .9 : 1.05);
      else if (tier === 'touch') ok = sfxSet('bl_touch', B.touch * V, .95, 1.08); else if (tier === 'med') ok = sfxSet('bl_kick', B.kick * V, .93, 1.05); else ok = sfxSet('bl_smash', B.smash * V, .92, 1.03); } catch (e) {}
    if (ok) { BALLSND.n++; BALLSND.real = (BALLSND.real || 0) + 1; return true; } }
  /* (1622, Colin: the ball ALREADY had a hit sound -- keep it) each tier is built ON the original recorded hit: touch / bounce = its 'stone' knock, the kick =
     its 'body' thump, the smash = its 'body' + 'crash'; the synth layers (thump, boomf, sub, crack, ring) go on top. Same sample pitches as before. */
  try { if (tier === 'touch') sfxSet('stone', (kind === 'bounce' ? Math.min(.4, speed * .03) : .25) * BALLSND.vol * (kind === 'bounce' ? k / Math.max(.01, Math.min(1, .25 + speed / 22) * .75) : 1), kind === 'bounce' ? .7 : 1.1, kind === 'bounce' ? .85 : 1.3);
    else if (tier === 'med') sfxSet(kind === 'bounce' ? 'stone' : 'body', (kind === 'bounce' ? .4 : .45) * k * BALLSND.vol, .7, .8);
    else if (tier === 'hard') { sfxSet('body', .55 * k * BALLSND.vol, .7, .8); sfxSet('crash', .3 * k * BALLSND.vol, 1.3, 1.5); } } catch (e) {}
  if (tier === 'shot') { ballOsc(ac, o, 'sine', 2900 * r, 2300 * r, t0, .04, .045, .16 * V); ballNz(ac, o, t0, .009, 'highpass', 4200, .7, .22 * V); BALLSND.n++; return true; }
  const L = BALLSND.V[tier]; let i = Math.floor(Math.random() * L.length); if (i === BALLSND.vi[tier]) i = (i + 1) % L.length; BALLSND.vi[tier] = i; const [f0, mix, dur] = L[i], F = f0 * r;
  if (tier === 'touch') { ballOsc(ac, o, 'sine', F, 70 * r, t0, .06, dur, .5 * V); ballNz(ac, o, t0, .03, 'lowpass', 900 * mix, .7, .12 * V); }
  else { ballOsc(ac, o, 'sine', F, 45 * r, t0, .11, dur, .75 * V); ballOsc(ac, o, 'triangle', F * 2, F * .9, t0, .07, .09, .28 * mix * V); ballNz(ac, o, t0, .018, 'bandpass', 1800 * mix, 1.1, .3 * V);
    if (tier === 'hard') { ballOsc(ac, o, 'sine', 70 * r, 35 * r, t0, .2, .26, .8 * V); ballNz(ac, o, t0, .025, 'highpass', 2500, .7, .45 * V);
      for (const [p, a] of [[880, .09], [1335, .06], [2015, .04]]) ballOsc(ac, o, 'sine', p * r * mix, p * r * mix * .94, t0 + .01, .35, .35, a * V); } }
  BALLSND.n++; return true; }
/* (1623, Colin: every PRESS-AND-RELEASE gun needs "a really satisfying, slightly metallic click or clink" the moment it is READY, so he knows when to let go)
   THE LOCK CLICK: built on the slam charge's revolver-hammer cue (fc_cock, tools/sfx_cock.py), straight to the output (past the limiter, like CCLK),
   varied per gun -- playback rate (pitch + length) and a small synth layer:
     rifle (the sniper)  1.32x, bright: + a 3.4 kHz tick          -- crisp, precise
     pistol / dual       1.2x, light
     shotgun             1.05x
     homing              .92x, + a short 160 Hz knock
     rpg                 .78x, heavier: + a low clunk (95 -> 45 Hz) -- the lock
   Fired ONCE per hold, at READY: the release reticle fully closed (09 RF.q = 1, the PERFECT shot), or the rocket's LOCK mode lock (09 rktLockTick). + a
   light haptic tick. Perf AUDIO: LOCK CLICK ON / OFF + LOCK CLICK VOL. (santa.lockclk, santa.lockclkv) */
const LOCKCLK = { on: (() => { try { return localStorage.getItem('santa.lockclk') !== '0'; } catch (e) { return true; } })(),
  vol: (() => { try { const v = parseFloat(localStorage.getItem('santa.lockclkv')); return isFinite(v) ? v : .8; } catch (e) { return .8; } })(), n: 0, last: '',
  W: { rifle: [1.32, .8, 'tick'], pistol: [1.2, .6, ''], dual: [1.2, .6, ''], shotgun: [1.05, .85, ''], homing: [.92, .9, 'knock'], rpg: [.78, 1, 'clunk'] } };
function sfxLockClick(w) { if (!LOCKCLK.on || !AC || AC.state !== 'running') return false; const P = LOCKCLK.W[w] || [1, .8, ''], buf = sndGet('fc_cock'); if (!buf) return false;
  if (w === 'homing') { /* (1665, Colin: the TRIPLE heat-seeker = one click PER rocket: clink, clink, clink) three quick clinks 90 ms apart, rising (1.0 / 1.08 / 1.17x), the CHUNK only, + the knock on the last */
    const ac = AC, V = LOCKCLK.vol * (VOL > 0 ? VOL : 0) * .8; [1, 1.08, 1.17].forEach((r, i) => { const g = ac.createGain(), s = ac.createBufferSource(), t = ac.currentTime + .002 + i * .09; g.gain.value = V * (.85 + .1 * i); g.connect(ac.destination);
      s.buffer = buf; s.playbackRate.value = r * 1.05; s.connect(g); s.onended = () => { try { g.disconnect(); } catch (e) {} }; s.start(t, .16); s.stop(t + .16); });
    { const o = ac.createOscillator(), og = ac.createGain(), t = ac.currentTime + .19; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(95, t + .07); og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.45 * V, t + .003); og.gain.exponentialRampToValueAtTime(.0001, t + .08); o.connect(og); og.connect(ac.destination); o.start(t); o.stop(t + .1); }
    LOCKCLK.n++; LOCKCLK.last = w; try { haptic(10); setTimeout(() => haptic(8), 90); setTimeout(() => haptic(12), 180); } catch (e) {} return true; }
  const ac = AC, t0 = ac.currentTime + .002, V = LOCKCLK.vol * (VOL > 0 ? VOL : 0) * P[1], g = ac.createGain(); g.gain.value = V; g.connect(ac.destination);
  const s = ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = P[0] * (.99 + Math.random() * .02); s.connect(g); s.onended = () => { try { g.disconnect(); } catch (e) {} };
  s.start(t0, .1);   /* from .1 s in (past the 'ka' + the first ratchet ticks): the last tick + the CHUNK, not the whole wind-up */
  const osc = (f0, f1, dur, peak, type = 'sine') => { const o = ac.createOscillator(), og = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0 + .06 / P[0]); o.frequency.exponentialRampToValueAtTime(f1, t0 + .06 / P[0] + dur);
    og.gain.setValueAtTime(.0001, t0 + .06 / P[0]); og.gain.exponentialRampToValueAtTime(peak * V, t0 + .06 / P[0] + .003); og.gain.exponentialRampToValueAtTime(.0001, t0 + .06 / P[0] + dur); o.connect(og); og.connect(ac.destination); o.start(t0 + .06 / P[0]); o.stop(t0 + .06 / P[0] + dur + .02); };
  if (P[2] === 'tick') osc(3400, 3100, .03, .22); else if (P[2] === 'knock') osc(160, 90, .07, .5); else if (P[2] === 'clunk') { osc(95, 45, .13, .8); osc(220, 120, .06, .3, 'triangle'); }
  LOCKCLK.n++; LOCKCLK.last = w; try { haptic(w === 'rpg' ? 14 : 8); } catch (e) {} return true; }
/* (1666, Colin: a ROLLING SOUND for her skates, "something satisfying to the ear") THE SKATE VOICE: ONE persistent synth graph (not per wheel), driven every
   frame from 05z bladesTick by her ground speed, carve rate, contact and the surface angle:
     ROLL   looped noise -> a resonant bandpass (the poly wheels' whir: 260 Hz at a crawl -> 1.5 kHz at 40 m/s, Q 2.2) + a lowpassed rumble (90 -> 420 Hz);
            level rises with speed (quiet at a crawl, silent when stopped / airborne / off the skates)
     HISS   highpassed noise (5 kHz) above 14 m/s, up to full at 40
     SKID   a 2.4 kHz scrape on hard carves / stops: |heading change| x speed past SKSND.skidAt, or a hard deceleration
     WALL   a rising whoosh when she rides the bowl's curve: a bandpass that climbs with how steep the surface is (inward normal's y < .8)
   + a short CLACK on every landing on the skates (her existing 'land' thud stays for the hard ones). Smoothed with setTargetAtTime (no clicks); a
   watchdog fades it out if the tick stops (leaving the arena, a pause); rebuilt on a replaced context. Perf AUDIO: SKATE ROLL ON / OFF + VOL. (santa.skroll, santa.skrollv) */
const SKSND = { on: (() => { try { return localStorage.getItem('santa.skroll') !== '0'; } catch (e) { return true; } })(),
  vol: (() => { try { const v = parseFloat(localStorage.getItem('santa.skrollv')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })(),
  ac: null, n: null, hdg: null, sp: 0, gnd: false, skidAt: 22, lastT: 0, skid: 0, wall: 0,
  rv: [.08, .3, .1, .16, .4] };   /* (1809) the REAL loops' levels: roll base + by speed, rumble base + by speed, scrape */
function skBuild(ac) { const S = SKSND, len = ac.sampleRate * 2, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0); let br = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; br = br * .97 + w * .03; d[i] = w * .6 + br * 2.2; }   /* white + a brownish bed */
  const f = 32; for (let i = 0; i < f; i++) { const k = i / f; d[i] *= k; d[len - 1 - i] *= k; }   /* the loop seam faded (2 s noise: no audible period) */
  const src = ac.createBufferSource(); src.buffer = b; src.loop = true; const o = OUT();
  const mk = (type, f, q, out = o) => { const bf = ac.createBiquadFilter(), g = ac.createGain(); bf.type = type; bf.frequency.value = f; bf.Q.value = q; g.gain.value = 0; src.connect(bf); bf.connect(g); g.connect(out); return { bf, g }; };
  /* (1689) the T-STOP drag: urethane on the floor (a low, rubbery bandpass) + grit (a flickering highpass), panned to the dragged skate */
  const pan = ac.createStereoPanner ? ac.createStereoPanner() : null; if (pan) pan.connect(o); const po = pan || o;
  S.n = { src, pan, drag: mk('bandpass', 1100, 1.3, po), grit: mk('highpass', 3600, .8, po), roll: mk('bandpass', 300, 2.2), rum: mk('lowpass', 120, .7), hiss: mk('highpass', 5000, .7), skid: mk('bandpass', 2400, 3), wall: mk('bandpass', 500, 1.4) };
  /* (1809, REAL SFX SKATE) the RECORDED layers: looped CC0 samples (tools/sfx_real.py skate: .1 s wrap-around padding each side, so loopStart .1 .. dur - .1),
     rate + level still driven by her speed / the T-stop each frame; the synth roll / rumble / drag go silent under them (hiss, wall, skid, grit stay) */
  const rl = (nm, out) => { const b = sndGet(nm); if (!b || b.duration < .4) return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = b.duration - .1; g.gain.value = 0; s.connect(g); g.connect(out); s.start(0, .1 + Math.random() * (b.duration - .3)); return { src: s, g }; };
  S.n.real = false; if (REAL.skate) { S.n.rR = rl('sk_roll', o); S.n.rM = rl('sk_rumble', o); S.n.rS = rl('sk_scrape', po); S.n.real = !!(S.n.rR && S.n.rM && S.n.rS); }
  src.start(); S.ac = ac; S.mas = o; S.realOn = REAL.skate; }
function skPreview() { /* (1809) the perf REAL SFX SKATE tap: NEW = 1.4 s of the recorded roll speeding up, then a T-stop scrape; OLD = nothing (the synth needs her moving) */
  if (!REAL.skate || !AC || AC.state !== 'running') return; const ac = AC, t = ac.currentTime + .02, V = SKSND.vol;   /* OUT() = MASTER: VOL already on it */
  const one = (nm, t0, dur, r0, r1, peak) => { const b = sndGet(nm); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = b.duration - .1;
    s.playbackRate.setValueAtTime(r0, t0); s.playbackRate.linearRampToValueAtTime(r1, t0 + dur); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(peak * V, t0 + .12); g.gain.setValueAtTime(peak * V, t0 + dur - .15); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(g); g.connect(OUT()); s.onended = () => { try { g.disconnect(); } catch (e) {} }; s.start(t0, .1); s.stop(t0 + dur + .02); };
  one('sk_roll', t, 1.5, .75, 1.3, .35); one('sk_rumble', t, 1.5, .8, 1.15, .25); one('sk_scrape', t + 1.35, .55, 1.05, .8, .45); }
function skStop(N, t) { if (!N) return; for (const x of [N.src, N.rR && N.rR.src, N.rM && N.rM.src, N.rS && N.rS.src]) if (x) try { x.stop(t); } catch (e) {} }
function skSet(p, v, t, tc = .06) { try { p.setTargetAtTime(v, t, tc); } catch (e) {} }
function skRollTick(dt, on) { const S = SKSND, ac = AC, P = typeof player !== 'undefined' ? player : null; if (!ac || ac.state !== 'running' || sndLoadHold()) return; S.lastT = performance.now();
  const sk = on && SKSND.on && P && P.sk && !selecting ? P.sk : null; if (!sk && !S.n) return; if (!S.n || S.ac !== ac || S.mas !== MASTER || S.realOn !== REAL.skate) { if (!sk) return; skStop(S.n, 0); S.n = null; skBuild(ac); } /* a replaced context / master (agRebuild), or the REAL switch flipped: built anew */
  const t = ac.currentTime, N = S.n, V = S.vol, v = sk ? sk.v : null, sp = v ? Math.hypot(v.x, v.y, v.z) : 0, gnd = !!(sk && sk.gnd);
  /* the landing clack */ if (sk && gnd && !S.gnd) { try { sfxSet('imp_knock', Math.min(.45, .12 + S.sp * .012) * V, 1.5, 1.7); sfxSet('deb_tok', .25 * V, 1.6, 1.8); } catch (e) {} } S.gnd = gnd;
  const k = gnd ? Math.min(1, sp / 40) : 0, a = gnd && sp > .6 ? Math.min(1, (sp - .6) / 6) : 0;   /* a: silent when stopped, fades in over the first few m/s */
  const RL = N.real ? 0 : 1;   /* (1809) the synth roll / rumble / drag silent under the recorded loops */
  skSet(N.roll.bf.frequency, 260 + 1240 * k, t); skSet(N.roll.g.gain, RL * a * (.05 + .2 * k) * V, t); skSet(N.rum.bf.frequency, 90 + 330 * k, t); skSet(N.rum.g.gain, RL * a * (.08 + .14 * k) * V, t);
  if (N.real) { skSet(N.rR.src.playbackRate, .7 + .7 * k, t, .08); skSet(N.rR.g.gain, a * (SKSND.rv[0] + SKSND.rv[1] * k) * V, t); skSet(N.rM.src.playbackRate, .75 + .45 * k, t, .1); skSet(N.rM.g.gain, a * (SKSND.rv[2] + SKSND.rv[3] * k) * V, t); }
  skSet(N.hiss.g.gain, gnd ? Math.max(0, (sp - 14) / 26) * .09 * V : 0, t, .12);
  /* skid: the heading's turn rate x speed, or a hard braking */ let carve = 0; if (v && gnd && sp > 3) { const h = Math.atan2(v.x, v.z); if (S.hdg != null) { let dh = h - S.hdg; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); carve = Math.abs(dh) / Math.max(dt, .008) * sp; } S.hdg = h; } else S.hdg = null;
  const brake = gnd && S.sp - sp > 0 ? (S.sp - sp) / Math.max(dt, .008) : 0; S.skid += ((carve > S.skidAt || brake > 18 ? Math.min(1, Math.max((carve - S.skidAt) / 40, (brake - 18) / 30)) : 0) - S.skid) * Math.min(1, dt * 14);
  skSet(N.skid.g.gain, S.skid * .16 * V, t, .03); skSet(N.skid.bf.frequency, 2000 + 900 * S.skid, t);
  /* the wall: how steep the surface under her is (the bowl's SDF gradient) */ let steep = 0; if (gnd && typeof arnGrad === 'function') { try { const g = arnGrad(P.pos.x, P.pos.y, P.pos.z); steep = Math.max(0, Math.min(1, (.8 + g.y) / .8)); } catch (e) {} }
  S.wall += (steep * Math.min(1, sp / 15) - S.wall) * Math.min(1, dt * 5); skSet(N.wall.g.gain, S.wall * .13 * V, t, .08); skSet(N.wall.bf.frequency, 400 + 1600 * S.wall, t, .1);
  /* (1689) the T-STOP drag scrape, from 05z BLADES.tstopFx = { x, y, z, k } (the dragged right skate, strength 0..1) */
  const T = sk && typeof BLADES !== 'undefined' ? BLADES.tstopFx : null, tk = T ? Math.max(0, Math.min(1, T.k)) : 0;
  S.ts = (S.ts || 0) + (tk - (S.ts || 0)) * Math.min(1, dt * 18);
  skSet(N.drag.g.gain, RL * S.ts * .26 * V, t, .03); if (N.real) { skSet(N.rS.g.gain, Math.max(S.ts, S.skid * .5) * SKSND.rv[4] * V, t, .03); skSet(N.rS.src.playbackRate, .8 + .25 * S.ts + .25 * Math.min(1, sp / 20), t, .05); } skSet(N.drag.bf.frequency, 850 + 600 * S.ts + 300 * Math.min(1, sp / 20), t, .05);
  skSet(N.grit.g.gain, S.ts * (.04 + .07 * Math.random()) * V, t, .015);   /* grit: a fresh random level each frame (the floor's texture) */
  if (N.pan && T && typeof camera !== 'undefined') { try { const e = camera.matrixWorld.elements, dx = T.x - camera.position.x, dz = T.z - camera.position.z, dy = T.y - camera.position.y, d = Math.hypot(dx, dy, dz) || 1;
      skSet(N.pan.pan, Math.max(-.8, Math.min(.8, (dx * e[0] + dy * e[1] + dz * e[2]) / d * 1.2)), t, .05); } catch (e) {} }
  S.sp = sp; }
setInterval(() => { const S = SKSND; if (!S.n || !AC || S.ac !== AC || performance.now() - S.lastT < 300) return; const t = AC.currentTime; for (const k of ['roll', 'rum', 'hiss', 'skid', 'wall', 'drag', 'grit', 'rR', 'rM', 'rS']) if (S.n[k]) skSet(S.n[k].g.gain, 0, t, .08); S.gnd = false; }, 250); /* the watchdog fade */
/* (1675, his live 1674: "select a mode ... the loading screen ... a SHHHHHH, static noise, the end of a sound on repeat, until it stops") THE LOADER HUSH. The
   persistent voices (the arms' whirr + WELD HISS -- a looped noise buffer, 05r ASND; the jet roar loop; the sword hum loop; foot-jet, slide, heartbeat, MG,
   skate roll, missile tone, bike engine, the title swarm) are steered by PER-FRAME setTargetAtTime calls; the play loader blocks the main thread, nothing ticks,
   and each loop kept playing at its last level -- a hiss looping until the load let go. sndHushLoops() (from playLoad, before any loading work) fades every
   one to 0 ON THE AUDIO CLOCK (setTargetAtTime .03 s, needs no further frames) and stops its sources .3 s later; the loop owners are dropped so each
   rebuilds on its own first tick in play. LHUSH.n / .last on the perf AUDIO line. */
const LHUSH = { n: 0, last: 0, until: 0, quiet: 0 };
function sndLoaderQuiet() { try { if (typeof PLOAD !== 'undefined' && PLOAD.on) { LHUSH.quiet++; return true; } } catch (e) {} return false; } /* (1692) the one-shots under the play loader are dropped (READY-GO, sfxPick, keeps its cue) */
function sndLoadHold() { try { return (typeof PLOAD !== 'undefined' && !!PLOAD.on) || performance.now() < LHUSH.until; } catch (e) { return false; } } /* + the ~1 s select-confirm between the press and the loader */ /* the play loader is up: the persistent loops stay down (their owners retry each tick; they come back on the first frames of play) */
function sndHushLoops(tag) { if (!AC) return 0; const t = AC.currentTime; let n = 0; const seen = new Set();
  const hush = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
    for (const k in o) { const v = o[k]; if (!v || typeof v !== 'object') continue;
      if (typeof GainNode !== 'undefined' && v instanceof GainNode) { try { v.gain.cancelScheduledValues(t); v.gain.setValueAtTime(v.gain.value, t); v.gain.setTargetAtTime(0, t, .03); n++; } catch (e) {} }
      else if (typeof AudioScheduledSourceNode !== 'undefined' && v instanceof AudioScheduledSourceNode) { if (v.loop || v instanceof OscillatorNode) try { v.stop(t + .3); n++; } catch (e) {} }
      else if (Array.isArray(v)) for (const x of v) { if (typeof AudioScheduledSourceNode !== 'undefined' && x instanceof AudioScheduledSourceNode) try { x.stop(t + .3); n++; } catch (e) {} } } };
  try { if (typeof ASND !== 'undefined') { hush(ASND.w); hush(ASND.weld); if (ASND.w) { try { ASND.w.o1.stop(t + .3); ASND.w.o2.stop(t + .3); } catch (e) {} } ASND.w = null; ASND.weld = null; } } catch (e) {}
  try { if (typeof jetSnd !== 'undefined' && jetSnd) { hush(jetSnd); jetSnd = null; } } catch (e) {} try { if (typeof saberHum !== 'undefined' && saberHum) { hush(saberHum); saberHum = null; } } catch (e) {}
  try { if (typeof FJSND !== 'undefined' && FJSND.v) { hush(FJSND.v); FJSND.v = null; } } catch (e) {} try { if (typeof SLS !== 'undefined' && SLS.v) { hush(SLS.v); SLS.v = null; } } catch (e) {}
  try { if (typeof HURTSND !== 'undefined' && HURTSND.hb) { hush(HURTSND.hb); HURTSND.hb = null; } } catch (e) {} try { if (typeof MGSND !== 'undefined' && MGSND.v) { MGSND.v.done = true; hush(MGSND.v); MGSND.v = null; } } catch (e) {}
  try { if (typeof JSND !== 'undefined' && JSND.eng) { hush(JSND.eng); JSND.eng = null; } } catch (e) {} try { if (typeof MWARN !== 'undefined' && MWARN.loop) { hush(MWARN.loop); MWARN.loop = null; } } catch (e) {}
  try { if (SKSND.n) { hush(SKSND.n.roll); hush(SKSND.n.rum); hush(SKSND.n.hiss); hush(SKSND.n.skid); hush(SKSND.n.wall); hush(SKSND.n.drag); hush(SKSND.n.grit); for (const k of ['rR', 'rM', 'rS']) if (SKSND.n[k]) hush(SKSND.n[k]); skStop(SKSND.n, t + .3); SKSND.n = null; } } catch (e) {}
  try { if (typeof BKE !== 'undefined' && BKE.on) { hush(BKE); BKE.on = false; BKE.g = null; } } catch (e) {} try { if (typeof TSW !== 'undefined' && TSW.snd) { hush(TSW.snd); TSW.snd = null; } } catch (e) {}
  try { if (typeof SEC !== 'undefined') for (const B of SEC.list) { if (B.humG) hush({ g: B.humG }); if (B.hum) try { B.hum.stop(t + .3); } catch (e) {} B.hum = null; B.humG = null; } } catch (e) {}
  LHUSH.n++; LHUSH.last = n; LHUSH.tag = tag; if (tag === 'mode press') LHUSH.until = performance.now() + 4000; return n; }
/* (1726, Colin on the Construct hub's pressure plates: "like a plasma cannon -- not what I'm going for. A satisfying HEAVY MECHANICAL tink / clunk", his
   KORAJIN plates + big doors) THE PAD SOUND, MECH: synthesised, no zaps, no whooshes, no rising sweeps:
     press / lock  a solid plate SINKING (a low thump 85 -> 40 Hz + a lowpassed grind), the LATCH CLUNK at the stop (a 160 -> 70 Hz thunk + a short
                   mid-band knock + the metal sample, pitched low), and a small bright TINK on lock (two inharmonic steel partials, .25 s)
     release       softer and reversed: the latch's tink first, then the plate lifting (a soft 70 -> 95 Hz thump + a short grind)
     arm           the hologram powering: a subtle electrical HUM (60 + 120 Hz, a lowpassed buzz, ~.6 s), never a cannon
   Perf AUDIO: PAD SOUND MECH / OLD (santa.padsnd). The 05za call sites only branch on PADSND.mech. */
const PADSND = { mech: (() => { try { return localStorage.getItem('santa.padsnd') !== 'OLD'; } catch (e) { return true; } })(), vol: 1 };
/* (1964, REAL SFX PAD) the recorded heavy plate + latch (tools/sfx_real.py pad: metal slam + latch close + a door thud, slowed): KORAJIN's press plays it as
   its clang layer (+ its 'body' thud), MECH plays it over the plate's low sink thump; the releases play pad_rel (the latch letting go). OLD = the synth / 'clang'. */
function padReal() { try { return REAL.pad && !!SNDS.pad_latch && !!sndGet('pad_latch_1'); } catch (e) { return false; } }
function padRealPreview() { try { sfxSet('pad_latch', .62, .97, 1.03); sfxSet('body', .55, .5, .5); setTimeout(() => { try { sfxSet('body', .3, .8, .8); sfxSet('pad_rel', .32, .95, 1.05); } catch (e) {} }, 1100); } catch (e) {} }
function padMechPress() { const ac = AC; if (!ac || ac.state !== 'running' || sndLoaderQuiet()) return; const o = OUT(), t = ac.currentTime + .003, V = PADSND.vol, r = .97 + Math.random() * .06;
  if (padReal()) { ballOsc(ac, o, 'sine', 85 * r, 40 * r, t, .3, .38, .5 * V); try { sfxSet('pad_latch', .65 * V, .97, 1.03); } catch (e) {} return; }
  ballOsc(ac, o, 'sine', 85 * r, 40 * r, t, .3, .38, .7 * V); ballNz(ac, o, t, .26, 'lowpass', 420, .7, .22 * V); ballNz(ac, o, t + .02, .16, 'bandpass', 900 * r, 4, .06 * V);   /* the plate sinks */
  const L = t + .2; ballOsc(ac, o, 'sine', 160 * r, 70 * r, L, .06, .09, .75 * V); ballNz(ac, o, L, .035, 'bandpass', 1200 * r, 1, .38 * V); ballOsc(ac, o, 'triangle', 330 * r, 150 * r, L, .05, .07, .18 * V);   /* the latch CLUNK */
  setTimeout(() => { try { sfxSet('imp_metal', .38 * V, .55, .62); } catch (e) {} }, 200);
  for (const [f, a, d] of [[2630, .07, .25], [3940, .04, .18]]) ballOsc(ac, o, 'sine', f * r, f * r * .995, L + .03, .25, d, a * V); }   /* the TINK on lock */
function padMechRelease() { const ac = AC; if (!ac || ac.state !== 'running' || sndLoaderQuiet()) return; const o = OUT(), t = ac.currentTime + .003, V = PADSND.vol * .6, r = .97 + Math.random() * .06;
  if (padReal()) { try { sfxSet('pad_rel', .4 * V / .6, .95, 1.05); } catch (e) {} ballOsc(ac, o, 'sine', 70 * r, 95 * r, t + .06, .22, .26, .3 * V); return; }
  for (const [f, a, d] of [[2630, .05, .16], [3940, .03, .12]]) ballOsc(ac, o, 'sine', f * r, f * r * .995, t, .16, d, a * V); ballNz(ac, o, t, .02, 'bandpass', 1500, 1.2, .2 * V);   /* the latch lets go */
  ballOsc(ac, o, 'sine', 70 * r, 95 * r, t + .06, .22, .26, .45 * V); ballNz(ac, o, t + .06, .14, 'bandpass', 850 * r, 4, .05 * V); }   /* the plate lifts */
function padMechArm() { const ac = AC; if (!ac || ac.state !== 'running' || sndLoaderQuiet()) return; const o = OUT(), t = ac.currentTime + .003, V = PADSND.vol;
  for (const [type, f, a] of [['sine', 60, .06], ['sine', 120, .045], ['sawtooth', 120, .012]]) { const s = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); s.type = type; s.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 320;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a * V, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + .65); s.connect(lp); lp.connect(g); g.connect(o); s.start(t); s.stop(t + .7); } }
/* (1805, Colin: the goal sound "is just weird" -- the 05yg stinger file never existed, so every goal played its synth fallback (a kick + noise + two rising saw
   sweeps); he wants Rocket League's "distinct BUILD-UP and then a BOOM") GOAL SOUND: BOOM -- audio/goal_boom (tools/sfx_goal.py: REAL CC0 explosion
   recordings: the explosion reversed as a .5 s swell, then the sub + crack + dull punch + a debris crunch through a short stadium reverb), 16-bit, straight
   to the output (past the limiter, like the charge click); the music ducked ~6 dB for 1.5 s under it. OLD = the previous sounds. Perf AUDIO: GOAL SOUND. (santa.goalsnd) */
const GOALSND = { boom: (() => { try { return localStorage.getItem('santa.goalsnd') !== 'OLD'; } catch (e) { return true; } })(), vol: 1, n: 0 };
function sfxGoalBoom() { if (!GOALSND.boom || !AC || AC.state !== 'running') return false; const buf = sndGet('goal_boom'); if (!buf) return false;
  const g = AC.createGain(); g.gain.value = GOALSND.vol * (VOL > 0 ? VOL : 0); g.connect(AC.destination); const s = AC.createBufferSource(); s.buffer = buf; s.connect(g); s.onended = () => { try { g.disconnect(); } catch (e) {} }; s.start(); GOALSND.n++;
  try { const m = typeof MUSIC !== 'undefined' ? MUSIC : null; if (m && m.g && !(typeof WARMUP !== 'undefined' && WARMUP.musicHeld)) { const G = m.g.gain, now = AC.currentTime, lo = m.vol * .5;
      G.cancelScheduledValues(now); G.setValueAtTime(G.value, now); G.linearRampToValueAtTime(lo, now + .05); G.setValueAtTime(lo, now + 1.5); G.linearRampToValueAtTime(m.vol, now + 2.3); } } catch (e) {}
  return true; }
