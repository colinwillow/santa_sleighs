// The neighbour: reindeer sweater, eyes like saucers, afraid of everything. He belongs at his own front door, the narrow one beside the old man's house: looks up and down the street, over his shoulder, wrings his hands, leans out to see past the bin, trips down in the snow for a look and is back in no time.
// A monster near, a shot (S.loud) or Santa charging past makes him jump; then he runs home if he is out, and cowers at his door with his arms over his head until it has been quiet for a while.
import { person, wrap } from './person.js';
// his step (y = its top) and where he dares to go; EDGE: the snow in front of the step
const HOME = [-4.42, -1.55], TOP = 1.13, OUT = [[-3.15, -1.75], [-3.05, -2.5], [-3.2, -.75]], GATE = [-3.5, -1.6], YAW = Math.PI / 2;
const FEAR = { foe: 9, shot: 13, santa: 2.4, speed: 4.2, quiet: 4.5, calm: 5 };
export const MOVES = ['idle', 'look', 'wring', 'peek', 'walk', 'run', 'startle', 'cower'], LOOPS = ['idle', 'wring', 'walk', 'run', 'cower'], RATE = { walk: 1.35, run: 1.2 }, FAST = { startle: .12, run: .2 };
export async function neighbour(S, H) {
  const p = await person(S, 'neighbour', { at: [HOME[0], TOP, HOME[1]], yaw: YAW, loops: LOOPS, pace: { walk: .75, run: 2.48 }, rate: RATE, fast: FAST }); let wait = 4, fear = 0, safe = 0, path = [], mode = 'home', last = '', noise = 0;
  const was = S.loud; S.loud = (at, far = FEAR.shot) => { was?.(at, far); if (Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < far) noise = 1; };
  const pick = a => { const b = a.filter(n => n !== last); return last = b[Math.floor(Math.random() * b.length)]; }, home = () => Math.hypot(HOME[0] - p.pos.x, HOME[1] - p.pos.z) < .2;
  // his step is a step: he goes up and down it, everywhere else he stands on the snow
  const level = dt => { const k = Math.max(0, Math.min(1, (-3.72 - p.pos.x) / .3)), y = Math.max(S.ground(p.pos.x, p.pos.z), TOP * k * k * (3 - 2 * k) + (1 - k) * S.ground(p.pos.x, p.pos.z)); p.pos.y += (y - p.pos.y) * (1 - Math.exp(-14 * dt)); };
  return { ...p, p, get mode() { return mode; }, step(dt) { const P = H.P, dx = P.pos.x - p.pos.x, dz = P.pos.z - p.pos.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz); wait -= dt; safe += dt; fear -= dt; let foe = null, fd = FEAR.foe; for (const f of S.foes || []) { if (f.alive === false) continue; const l = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z); if (l < fd) { fd = l; foe = f; } }
    const bad = foe || noise || (d < FEAR.santa && P.vel.length() > FEAR.speed); noise = 0; if (bad) safe = 0;
    if (bad && mode !== 'scared' && mode !== 'flee' && mode !== 'hide' && fear <= 0) { mode = 'scared'; p.go('startle'); fear = FEAR.calm; }
    if (mode === 'scared') { p.face(foe ? Math.atan2(foe.pos.x - p.pos.x, foe.pos.z - p.pos.z) : to, dt, 7); if (p.done) { if (home()) { mode = 'hide'; p.go('cower'); } else { mode = 'flee'; path = p.pos.x > -3.75 ? [GATE, HOME] : [HOME]; p.go('run'); } } }
    else if (mode === 'flee') { if (p.walk(...path[0], dt, 'run')) { path.shift(); if (!path.length) { mode = 'hide'; p.go('cower'); } } }
    else if (mode === 'hide') { p.face(YAW, dt, 5); if (safe > FEAR.quiet) { mode = 'home'; p.go('peek'); wait = 5; last = 'peek'; } }
    else if (mode === 'out') { if (p.now === 'walk') { if (p.walk(...path[0], dt)) { path.shift(); if (!path.length) { if (home()) { mode = 'home'; p.go('wring'); wait = 4; } else { p.go('look'); } } } } else if (p.done) { path = [GATE, HOME]; p.go('walk'); } }
    // at his door: he keeps an eye on Santa when he is about, otherwise on the street
    else { p.face(d < 7 ? YAW + Math.max(-.9, Math.min(.9, wrap(to - YAW))) : YAW, dt, 2); if (!LOOPS.includes(p.now)) { if (p.done) { p.go(Math.random() < .5 ? 'idle' : 'wring'); wait = 3 + Math.random() * 3; } } else if (wait <= 0) { const n = pick(d < 5 ? ['look', 'wring', 'peek'] : ['look', 'wring', 'peek', 'idle', 'out']); if (n === 'out') { mode = 'out'; path = [GATE, OUT[Math.floor(Math.random() * OUT.length)]]; p.go('walk'); } else p.go(n); wait = 3.5 + Math.random() * 3; } }
    level(dt); p.step(dt); } };
}
