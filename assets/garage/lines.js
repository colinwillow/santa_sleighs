// What he mumbles in the garage: audio/sv2_gar_1..10.mp3, through his one mouth (pieces/corner/santa/voice.js), never over another line.
// Each line comes the first two times, after that rarely. say(3) tells whether he said it; if not, the caller lets him grunt
export const LINE = { wake: 1, pants: 2, milk: 3, milk2: 4, ear: 5, october: 6, cold: 7, award: 8, sit: 9, work: 10 };
export function lines() {
  const n = {}, say = k => { if ((n[k] || 0) >= 2 && Math.random() > .15) return false; const ok = !!window.VOICE?.line?.('gar', LINE[k]); if (ok) n[k] = (n[k] || 0) + 1; return ok; };
  // in here he only says what belongs in here; the street lines wait until the gate is open
  say.ready = open => { if (!window.VOICE) return; window.VOICE.place?.('gar', 10); window.VOICE.hush = open ? null : ['start', 'idle']; }; return say;
}
