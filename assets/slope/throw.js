// Snowballs from the hood. The balls, their rhythm, how they burst and that the gnomes throw back are the street's own (assets/weapons/snowballs.js); here they only get the slope to fly over.
// A swipe of the right thumb = one ball that way, held that way = he keeps throwing there, faster and faster. The left thumb goes on steering. Everything flies as fast as he rides, on top of its own speed.
import * as T from 'three';
import { snowballs, STORM } from '../weapons/snowballs.js';
import { flock } from '../weapons/shots.js';
import { ground } from './course.js';
import { THROW as K } from './numbers.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), Y = V(0, 1, 0);
export async function throws(S, M, B, R, P, snd, things) {
  const NAME = { snow: 'snow', wet: 'snow', thump: 'land', flesh: 'pot', metal: 'clang', tock: 'wood', thud: 'tree', snap: 'crack' }, ears = { go(n, v = 1, r = 1) { if (NAME[n]) snd.go(NAME[n], v * .6, r); } };
  // what a ball can meet: the snow, trunks and rocks, crates and snowmen, gnomes
  const e = V(), n = V(), c = V(), normal = (x, z) => n.set(ground(x - .3, z) - ground(x + .3, z), .6, ground(x, z - .3) - ground(x, z + .3)).normalize();
  function stands(p, r) { for (const o of R.box.get(Math.floor(-p.z / 20)) || []) if (p.y < o.y1 && Math.hypot(p.x - o.x, p.z - o.z) < o.r + r) return o; return null; }
  const F = { flock: (most, make) => flock(S.scene, M, most, make), ray(p, d, l) { const N = Math.max(1, Math.ceil(l / .7)); for (let i = 1; i <= N; i++) { const t = l * i / N; e.copy(p).addScaledVector(d, t); const g = ground(e.x, e.z); if (e.y < g) return { p: V(e.x, g, e.z), n: normal(e.x, e.z).clone(), t, snow: true }; const o = stands(e, 0) || things.stands(e); if (o) return { p: e.clone(), n: V(e.x - o.x, 0, e.z - o.z).normalize(), t }; } return null; },
    foeHit(p, d, l, r) { for (const f of S2.foes) { if (!f.alive) continue; const x = f.pos.x - p.x, z = f.pos.z - p.z, t = Math.min(l, Math.max(0, x * d.x + z * d.z)); e.copy(p).addScaledVector(d, t); if (Math.hypot(e.x - f.pos.x, e.z - f.pos.z) < f.r + r + K.fat && e.y > f.pos.y - .3 && e.y < f.pos.y + f.h + .3) return { f, p: e.clone(), t }; } return null; }, shake() {}, glass() {}, blast() {} };
  const S2 = { scene: S.scene, foes: things.foes, solids: [], ground, shove: p => things.smash(p, R), calm: false, down: false, bite: null, deep: -9e3 };
  const J = { flick: null, R: { id: null, x: 0, y: 0 }, up: 0, upEnd: 0, x: 0, y: 0, chain: false }, me = { pos: V(), y: 0, vel: V(), yaw: 0, grounded: true, rollT: 0 }, A = { at: V(), dir: V(0, 0, -1), yaw: Math.PI }, H = { P: me, I: J, C: {}, B, M: { mix: new T.AnimationMixer(B.model), P: me, own: B.W.own || '' } };
  const SB = await snowballs(S2, H, F, ears, { flicks: true, on: () => true, aim: () => A, G: () => ({}) }); await P.learn(new URL('../../pieces/corner/santa/act/' + (B.W.own || 'three/') + 'sb_storm.json', import.meta.url));
  // where he throws: along the thumb, seen from the camera; whoever is near that line gets it, with the lead it needs
  function sight(x, y, yaw) { const fx = Math.sin(yaw), fz = -Math.cos(yaw), l = Math.hypot(x, y) || 1; A.dir.set((-fz * x - fx * y) / l, 0, (fx * x - fz * y) / l).normalize(); let best = K.cone, to = null; const a0 = Math.atan2(A.dir.x, A.dir.z);
    for (const f of things.marks()) { const dx = f.x - R.pos.x, dz = f.z - R.pos.z, l = Math.hypot(dx, dz); if (l > K.far || l < 1) continue; const t = l / K.v, X = f.x + (f.vx - R.vel.x) * t, Z = f.z + (f.vz - R.vel.z) * t, w = Math.abs(wrap(Math.atan2(X - R.pos.x, Z - R.pos.z) - a0)) + (f.foe ? 0 : .22); if (w < best) { best = w; to = A.at.set(X, f.y + (f.vy - R.vel.y) * t, Z); } }
    if (to) A.dir.copy(to).sub(R.pos).setY(0).normalize(); else { A.at.copy(R.pos).addScaledVector(A.dir, 15); A.at.y = Math.max(ground(A.at.x, A.at.z), R.pos.y - 3) + .5; } A.yaw = Math.atan2(A.dir.x, A.dir.z); }
  let again = 0, row = 0;
  return { SB, get on() { return SB.aims; },
    // before his pose: the thumb. w = { x, y (towards him), swipe, hold }
    read(dt, w, yaw) { me.pos.copy(R.pos); me.y = R.pos.y; me.vel.set(0, 0, 0); me.grounded = R.on; me.yaw = A.yaw; S2.down = R.tum > 0; S2.calm = R.done; again -= dt; J.flick = null; if (w && !S2.down) { sight(w.x, w.y, yaw); if (w.swipe || again <= 0 && SB.left < 1) { J.flick = { x: 0, y: -1 }; again = .06; } } SB.read(dt); if (S2.down && SB.busy) SB.stop(); P.aim.on = SB.aims; P.aim.yaw = A.yaw; P.aim.phase = SB.phase; },
    // after it: the balls
    step(dt) { me.vel.set(0, 0, 0); SB.step(dt); for (const q of SB.live) if (!q.rides) { q.rides = true; q.r *= K.big; q.v.add(R.vel); q.p.addScaledVector(R.vel, dt * .5); } if (SB.row !== row) { if (SB.row > row) snd.go('swing', .38, 1.25 + .25 * Math.min(1, SB.row / STORM.full)); row = SB.row; } if (S2.bite) { S2.bite = null; if (R.tum <= 0) { R.wob = Math.max(R.wob, .55); snd.voice('hurt', .5); } } },
    clear() { SB.stop(); SB.live.length = SB.blots.length = SB.rolls.length = 0; } };
}
