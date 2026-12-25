// The people of the street. people(S, H): everybody at his own place. ?who=oldman, ?who=neighbour: only him, close to the camera; a drag turns him, a tap (or Space) shows his next move. ?people=0: without them.
import { person } from './person.js';
import * as O from './oldman.js';
import * as N from './neighbour.js';
const ALL = { oldman: { make: O.oldman, moves: O.MOVES, loops: O.LOOPS, look: 1.02 }, neighbour: { make: N.neighbour, moves: N.MOVES, loops: N.LOOPS, look: 1.02, rate: N.RATE, fast: N.FAST } };
ALL.neighbor = ALL.neighbour;
export async function people(S, H) { const L = []; for (const n of ['oldman', 'neighbour']) L.push(await ALL[n].make(S, H)); return { L, step(dt) { for (const p of L) p.step(dt); } }; }
export async function alone(S, H, who, move) {
  const W = ALL[who]; if (!W) return null; const y = S.ground(0, -9), p = await person(S, who === 'neighbor' ? 'neighbour' : who, { at: [0, y, -9], yaw: 0, loops: W.loops, pace: 0, rate: W.rate, fast: W.fast, alone: 1 }); let i = Math.max(0, W.moves.indexOf(move)), turn = .25, down = null, t = 0; p.go(W.moves[i]); H.B.root.visible = false;
  const next = () => { i = (i + 1) % W.moves.length; t = 0; p.go(W.moves[i]); }; addEventListener('pointerdown', e => { down = { x: e.clientX, x0: e.clientX, y0: e.clientY, t: e.timeStamp }; }); addEventListener('pointermove', e => { if (down) { turn += (e.clientX - down.x) * .01; down.x = e.clientX; } }); addEventListener('pointerup', e => { if (down && e.timeStamp - down.t < 260 && Math.hypot(e.clientX - down.x0, e.clientY - down.y0) < 14) next(); down = null; }); addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat) next(); });
  // a loop plays on for a while, everything else once and a breath, then the next one by itself (a move named in ?move= stays)
  return { L: [p], p, step(dt) { t += dt; if (!move && (W.loops.includes(p.now) ? t > 5 : p.done)) next(); else if (move && p.done) p.A[p.now].time = 0; p.yaw = turn; p.step(dt); H.B.root.visible = false; const a = innerWidth / innerHeight, d = a < 1 ? 2.7 : 4; window.CORNER?.set(0, y + W.look + .12, -9 + d, 0, -.04); } };
}
