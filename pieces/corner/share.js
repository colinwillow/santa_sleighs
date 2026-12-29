// ONE SHARE OF A FRAME FOR EVERYTHING THAT IS BUILT WHILE HE PLAYS (Dec 28: on Colin's iPhone 16 to 20 frames from the tap on; six builders each took their own 3 to 12 ms of the same frame).
//   await share()        between two pieces of work: goes straight on while this frame still has time, else in a later one. One builder a frame, in turn
//   await share(now, 'club')    the same, and the work has a name: see rush
//   await share(true)    he stands before it (a door, the bridge): goes first, gets more, and does not wait for a fight to end
// Before he plays (LOOK.play) nothing waits. SHARE.fight = () => true while somebody is after him: nothing is built then
import { LOOK } from './strips.js';
// milliseconds of a frame: phone, slow (the phone is behind already: frames longer than `long`), desk, urgent; fight: so many seconds without a break and it goes on in the smallest pieces, `least`
export const SHARE = { phone: 2.5, slow: 1.5, long: 24, desk: 5, urgent: 5, /* of a long frame that much, when he stands before it: a slow phone has few frames */ part: .3, /* and when he pushes against its shut door */ push: 110, wait: 15, least: 1, fight: () => false, /* { name: 1 }: he comes to that and it is not there yet: what is built for it (share(now, name)) goes before everything else; 2: he is pushing against its door */ rush: {} };
const touch = globalThis.matchMedia?.('(pointer: coarse)').matches, Q = []; let t0 = -1e9, most = 0, asked = false, last = 0, held = 0;
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(pump); } };
function pump(n) {
  asked = false; const ms = Math.min(200, n - last); last = n; if (!Q.length) return; ask(); const R = rush(); if (R) for (const q of Q) q.now = true; let i = first(), own = touch ? ms > SHARE.long ? SHARE.slow : SHARE.phone : SHARE.desk; if (i >= 0) own = Math.max(own, SHARE.urgent, Math.min(ms, 80) * SHARE.part, R > 1 ? SHARE.push : 0); else i = 0;
  if (!Q[i].now && SHARE.fight()) { held += ms / 1000; if (held < SHARE.wait) return; own = SHARE.least; } else held = 0;
  const q = Q.splice(i, 1)[0]; t0 = performance.now(); most = own; q.go(); if (q.now) more(); }
// he stands before it: whoever waits for a file leaves the rest of this frame's time to the next in turn
const more = () => setTimeout(() => { if (!Q.length || performance.now() - t0 > most * .7) return; const i = Math.max(0, first()); Q.splice(i, 1)[0].go(); more(); }, 0);
const rush = () => { let n = 0; for (const k in SHARE.rush) n = Math.max(n, +SHARE.rush[k] || 0); return n; }, first = () => { let i = -1, b = 0; for (let j = 0; j < Q.length; j++) { const w = Q[j].now ? 1 + (+SHARE.rush[Q[j].who] || 0) : 0; if (w > b) { b = w; i = j; } } return i; };
export function share(now = false, who = '') { if (!LOOK.play || performance.now() - t0 < most) return null; return new Promise(go => { Q.push({ go, now, who }); ask(); }); }
export const waiting = () => Q.length;
