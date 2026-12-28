// THE VOICE OF SOMEBODY SMALL: one mouth, so a new sound cuts the old one off, never the same take twice in a row, a little higher or lower each time. Files audio/<name>_<what>_<n>.mp3; a take that is not there stays silent.
//   const T1 = voices(root, 'ro', { up: 4, hang: 5, ... });   T1.say('up')   T1.say('hang', { polite: true }) = not while Santa talks or he himself still does   T1.stop()   T1.heard = what was asked for (tests)
import { studio, EAR } from '../../../assets/sound.js'; import { gain, from } from '../../../assets/levels.js';
export const TAKE = { pitch: .04, vol: 1, cut: .04 };
// how many takes there are of each: Colin's pick of Dec 26
export const RO = { up: 4, hang: 5, swing: 5, throw: 3, land: 4, hit: 5, grumble: 5 };
export function voices(root, name, table) {
  const buf = {}, last = {}, heard = []; let asked = false, on = null;
  const load = st => { asked = true; for (const k in table) { buf[k] = []; for (let i = 1; i <= table[k]; i++) { const f = `${name}_${k}_${i}`; fetch(st.url(f)).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && st.ac.decodeAudioData(b)).then(b => { if (b) buf[k].push({ f, b }); }).catch(() => {}); } } };
  const stop = () => { const st = studio(); if (!on || !st) return; const t = st.ac.currentTime; if (t < on.end) { on.g.gain.setTargetAtTime(0, t, TAKE.cut / 3); try { on.s.stop(t + TAKE.cut); } catch (e) { /* over already */ } } on = null; };
  return { heard, stop, ready() { const st = studio(); if (st && !asked) load(st); }, /* what is heard now and how far in, for drawn mouths: [file, seconds] or null */ get now() { const st = studio(), t = st?.ac.currentTime; return on && st && t < on.end ? [on.f, (t - on.t0) * on.rate + on.i] : null; }, get busy() { const st = studio(); return !!on && !!st && st.ac.currentTime < on.end; },
    say(k, o = {}) { const st = studio(); if (st && !asked) load(st); if (o.polite && (window.VOICE?.busy || this.busy)) return false; heard.push(k); if (heard.length > 100) heard.shift(); const all = buf[k]; if (!st || !all?.length || EAR.only && !EAR.only.has(name)) return false; const l = all.length > 1 ? all.filter(x => x.f !== last[k]) : all, x = l[Math.random() * l.length | 0], v = TAKE.vol * (o.vol ?? 1) * st.far(root, 7); last[k] = x.f; stop(); if (v < .02) return false;
      const s = st.ac.createBufferSource(), g = st.ac.createGain(), rate = 1 + (Math.random() * 2 - 1) * TAKE.pitch, i = from(x.f); s.buffer = x.b; s.playbackRate.value = rate; g.gain.value = v * gain(x.f); s.connect(g).connect(st.out); s.start(0, i); on = { f: x.f, rate, i, t0: st.ac.currentTime, s, g, end: st.ac.currentTime + (x.b.duration - i) / rate }; return true; } };
}
