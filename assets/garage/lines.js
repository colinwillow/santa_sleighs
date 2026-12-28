// What he mumbles in the garage: audio/sv2_gar_1..15.mp3, through his one mouth (pieces/corner/santa/voice.js), never over another line.
// say.lack(k): at the gate, what he has forgotten. That one always comes, and as soon as his mouth is free
// Each line comes the first two times, after that rarely. say(3) tells whether he said it; if not, the caller lets him grunt
export const LINE = { wake: 1, pants: 2, milk: 3, milk2: 4, october: 6, cold: 7, award: 8, sit: 9, work: 10 };
export const EAR = { takes: 8, best: [7, 3], off: [], vol: .30 };
export const LACK = { pants: [11, 12], boot: [13], hat: [14], sack: [15] };
export function lines() {
  const n = {}, say = k => { if ((n[k] || 0) >= 2 && Math.random() > .15) return false; const ok = !!window.VOICE?.line?.('gar', LINE[k]); if (ok) n[k] = (n[k] || 0) + 1; return ok; };
  say.lack = (k, i = 0) => !!window.VOICE?.line?.('gar', LACK[k][i % LACK[k].length]);
  // the cookie in his ear: no words, a short flinch (Colin, Dec 27: "'that's an ear' is kind of dumb ... I could see him just saying AH or something"). He liked 7 and 3 best ("he could say different ones honestly, you could just cycle them"): those two in turn, one of the others in between, every one of them once before one comes again. off = takes he has struck
  const ok = i => !EAR.off.includes(i), mix = L => L.map(i => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]); let bag = []; say.ear = () => { if (!bag.length) { const best = EAR.best.filter(ok), rest = mix(Array.from({ length: EAR.takes }, (_, i) => i + 1).filter(i => ok(i) && !best.includes(i))); bag = best.length && rest.length ? rest.flatMap((i, k) => [best[k % best.length], i]) : [...best, ...rest]; } if (!bag.length || !window.VOICE?.line?.('ear', bag[0], EAR.vol)) return false; bag.shift(); return true; };
  // in here he only says what belongs in here; the street lines wait until the gate is open
  say.ready = open => { if (!window.VOICE) return; window.VOICE.place?.('gar', 15); window.VOICE.place?.('ear', EAR.takes); window.VOICE.hush = open ? null : ['start', 'idle']; }; return say;
}
