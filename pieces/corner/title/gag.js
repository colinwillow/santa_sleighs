// The joke: one tube that will not stay on.
// ---- THE SWITCH. true: the F in SHIFT goes out. false (the iOS version): the G in NIGHT does instead. ?clean=1 and ?clean=0 are for looking.
export const NAUGHTY = true;
const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('clean'), naughty = q === null ? NAUGHTY : q === '0';
export const VICTIM = naughty ? ['SHIFT', 'F'] : ['NIGHT', 'G'];
// first time soon enough to be seen, late enough that everybody has read the name; then long, uneven pauses
const FIRST = [7.4, 10.6], AGAIN = [13, 34], OUT = [2.6, 5.5], R = Math.random, span = ([a, b]) => a + (b - a) * R();
// one breakdown as a list of [brightness, seconds]: it buzzes, stutters, holds its breath, dies; lies dead; struggles; is back as if nothing had happened
function story() {
  const s = []; for (let i = 0, n = 3 + R() * 4 | 0; i < n; i++) s.push([.72 + R() * .15, .035 + R() * .04], [1, .03 + R() * .09]); for (let i = 0, n = 2 + R() * 3 | 0; i < n; i++) s.push([.12 + R() * .2, .04 + R() * .07], [.95, .05 + R() * .16]);
  s.push([1, .35 + R() * .6], [.25, .05], [.7, .05], [0, span(OUT)]);
  if (R() < .55) s.push([.45, .05], [0, .5 + R() * 1.1]); for (let i = 0, n = 2 + R() * 4 | 0; i < n; i++) s.push([.35 + R() * .4, .03 + R() * .07], [0, .06 + R() * .3]); s.push([.55, .25], [.35, .06], [.8, .12], [1.12, .1]); return s;
}
export function gag(first = span(FIRST)) {
  let wait = first, list = null, t = 0; const G = { v: 1, busy: false, now() { wait = 0; }, step(dt) {
    if (!list) { wait -= dt; if (wait > 0) return G.v = 1; list = story(); t = 0; G.busy = true; }
    t += dt; while (list.length && t > list[0][1]) t -= list.shift()[1]; if (!list.length) { list = null; wait = span(AGAIN); G.busy = false; return G.v = 1; } return G.v = list[0][0]; } }; return G;
}
