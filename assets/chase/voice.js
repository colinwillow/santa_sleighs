// WHAT THE GUN SOUNDS LIKE: one running roar, no single shots (Colin, Dec 28: "little tink, pink, mini sounds"). Charge up, first crack, roar with a bass under it, echo, run down. Recorded sounds only, sources in audio/CREDITS.txt.
// ROAR is the slot: another gun sound is put in by changing these three files and the two seconds between which the middle one repeats
import { unpack } from '../cars/fly/sound.js';
import { gain } from '../levels.js';
export const ROAR = { start: 'mg_b_start.jxa', loop: 'mg_b_loop.jxa', tail: 'mg_b_tail.jxa', from: .1, len: 1.6, rate: 1.0, loud: 1.5, bass: { rate: .5, low: 170, loud: 2.6 } };
const UP = 'gat_spinup.mp3', DOWN = 'gat_spindown.mp3', WHINE = { f: 'gat_spin_loop.mp3', from: .1, to: 2.65, loud: .5 }, F = u => new URL('../../audio/' + u, import.meta.url);
export function voice() {
  let ac = null, out = null, roar = null, whine = null, was = 0; const raw = {}, buf = {}; for (const f of new Set([ROAR.start, ROAR.loop, ROAR.tail, UP, DOWN, WHINE.f])) raw[f] = fetch(F(f)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  const open = () => { if (ac) { if (ac.state !== 'running') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } ac.resume(); out = ac.createGain(); out.gain.value = .85; const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; const end = ac.createGain(); end.gain.value = .6; /* room for the bangs, which come through another ear */ out.connect(c); c.connect(end); end.connect(ac.destination); for (const f in raw) raw[f].then(b => { if (!b) return; if (f.endsWith('.jxa')) buf[f] = unpack(ac, b); else ac.decodeAudioData(b, x => { buf[f] = x; }, () => {}); }); };
  addEventListener('pointerdown', open); addEventListener('pointerup', open); addEventListener('keydown', open); document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  const node = (f, vol, rate, low) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[f]; s.playbackRate.value = rate; g.gain.value = vol * gain(f); if (low) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = low; s.connect(b); b.connect(g); } else s.connect(g); g.connect(out); return { s, g, vol: vol * gain(f) }; }, once = (f, vol, rate, low) => { if (ac && buf[f]) node(f, vol, rate, low).s.start(); };
  const run = (f, vol, rate, from, to, low) => { const n = node(f, vol, rate, low); n.s.loop = true; n.s.loopStart = from; n.s.loopEnd = to; n.s.start(0, from); return n; }, end = (n, k = .02) => { const t = ac.currentTime; n.g.gain.setTargetAtTime(0, t, k); n.s.stop(t + k * 6); };
  // spin: 0..1 how fast it turns, on: he pulls, fire: it shoots. Once a frame
  return { step(on, spin, fire) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime;
      if (on && !was) once(UP, .9, 1.15); if (!on && was && spin > .3) once(DOWN, .9, 1); was = on;
      if (spin > .05 && !whine && buf[WHINE.f]) whine = run(WHINE.f, WHINE.loud, 1, WHINE.from, WHINE.to); if (whine) { whine.g.gain.setTargetAtTime(whine.vol * spin, t, .05); whine.s.playbackRate.setTargetAtTime(.45 + spin * .95, t, .05); if (spin <= .05) { end(whine, .05); whine = null; } }
      if (fire && !roar && buf[ROAR.loop]) { const R = ROAR, B = R.bass; once(R.start, R.loud, R.rate); roar = [run(R.loop, R.loud, R.rate, R.from, R.from + R.len), run(R.loop, B.loud, B.rate, R.from, R.from + R.len, B.low)]; }
      if (!fire && roar) { for (const n of roar) end(n); roar = null; once(ROAR.tail, ROAR.loud, ROAR.rate); once(ROAR.tail, ROAR.bass.loud, ROAR.bass.rate, ROAR.bass.low); } } };
}
