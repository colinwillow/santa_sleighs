// What he mumbles in the garage: audio/sv2_gar_1..15.mp3, through his one mouth (pieces/corner/santa/voice.js), never over another line.
// say.lack(k): at the gate, what he has forgotten. That one always comes, and as soon as his mouth is free
// Each line comes the first two times, after that rarely. say(3) tells whether he said it; if not, the caller lets him grunt
export const LINE = { wake: 1, pants: 2, milk: 3, milk2: 4, october: 6, cold: 7, award: 8, sit: 9, work: 10 };
export const EAR = { takes: 8, off: [], vol: .30 };
export const LACK = { pants: [11, 12], boot: [13], hat: [14], sack: [15] };
export function lines() {
  const n = {}, say = k => { if ((n[k] || 0) >= 2 && Math.random() > .15) return false; const ok = !!window.VOICE?.line?.('gar', LINE[k]); if (ok) n[k] = (n[k] || 0) + 1; return ok; };
  say.lack = (k, i = 0) => !!window.VOICE?.line?.('gar', LACK[k][i % LACK[k].length]);
  // the cookie in his ear: no words, a short flinch (Colin, Dec 27: "'that's an ear' is kind of dumb ... I could see him just saying AH or something"). OFF = takes he has struck. Never the same twice in a row, all of them before one comes again
  let bag = [], lastEar = 0; say.ear = () => { if (!bag.length) { bag = Array.from({ length: EAR.takes }, (_, i) => i + 1).filter(i => !EAR.off.includes(i)).sort(() => Math.random() - .5); if (bag.length > 1 && bag[0] === lastEar) bag.push(bag.shift()); } const i = bag[0]; if (!i || !window.VOICE?.line?.('ear', i, EAR.vol)) return false; lastEar = bag.shift(); return true; };
  // in here he only says what belongs in here; the street lines wait until the gate is open
  say.ready = open => { if (!window.VOICE) return; window.VOICE.place?.('gar', 15); window.VOICE.place?.('ear', EAR.takes); window.VOICE.hush = open ? null : ['start', 'idle']; }; return say;
}
