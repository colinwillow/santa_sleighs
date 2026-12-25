// What he mumbles in the garage: audio/sv2_gar_1..10.mp3. Each line belongs to one thing and comes at most once in a while.
//   const say = lines(); say(3)
import { studio, EAR } from '../sound.js';
export const LINE = { wake: 1, pants: 2, milk: 3, milk2: 4, ear: 5, october: 6, cold: 7, award: 8, sit: 9, work: 10 };
export function lines() {
  if (new URLSearchParams(location.search).get('voice') === '0') return () => false;
  const buf = {}, last = {}; let asked = false, on = null;
  const load = st => { asked = true; for (const n of Object.values(LINE)) fetch(st.url('sv2_gar_' + n)).then(r => r.arrayBuffer()).then(b => st.ac.decodeAudioData(b)).then(b => { buf[n] = b; }).catch(() => {}); };
  const say = (k, rest = 45) => { const st = studio(), n = LINE[k]; if (!st || EAR.only) return false; if (!asked) load(st); const now = st.ac.currentTime; if (!buf[n] || on && now < on.end || now - (last[n] ?? -1e9) < rest) return false; const s = st.ac.createBufferSource(), g = st.ac.createGain(); s.buffer = buf[n]; g.gain.value = .95; s.connect(g).connect(st.out); s.start(); last[n] = now; on = { end: now + s.buffer.duration + .3 }; return true; };
  say.ready = () => { const st = studio(); if (st && !asked) load(st); }; return say;
}
