// STEERING (Craig Reynolds, "Steering Behaviors For Autonomous Characters"; docs/PLAY.md, THINGS THAT FOLLOW HIM STEER): whatever flies or trots after somebody has a speed of its own, a top speed and a limited force. It may lose him, overshoot and come back.
//   const A = body({ speed: 9, force: 24 });                 speed = metres a second at most, force = metres a second, a second, at most
//   every small step h (fixed, so that it is the same at any frame rate: steps(A, dt, h => { ... })):
//     A.f.set(0, 0, 0); arrive(A, goal, 1.6); wander(A, h, 4); separate(A, all, .5, 6); align(A, all, 2, 1); gather(A, all, 2, 1); move(A, h);
// Every behaviour adds to A.f, move() limits it. all = a list of bodies, A itself in it does no harm
import * as T from 'three';
const V = () => new T.Vector3(), a = V(), b = V();
export const body = (o = {}) => ({ p: V(), v: V(), f: V(), speed: 5, force: 12, drag: 0, rest: 0, way: Math.random() * 6.283, tip: 0, ...o });
// straight there, as fast as it can
export const seek = (A, goal, k = 1) => { a.subVectors(goal, A.p); const l = a.length() || 1e-6; A.f.addScaledVector(a.multiplyScalar(A.speed / l).sub(A.v), 4 * k); };
export const flee = (A, from, near, k = 1) => { a.subVectors(A.p, from); const l = a.length() || 1e-6; if (l < near) A.f.addScaledVector(a.multiplyScalar(A.speed / l).sub(A.v), 4 * k); };
// there, slower and slower from `slow` metres on. eager: how quickly it takes on the speed it wants, per second
export const arrive = (A, goal, slow = 1, eager = 6) => { a.subVectors(goal, A.p); const l = a.length() || 1e-6; A.f.addScaledVector(a.multiplyScalar(A.speed * Math.min(1, l / slow) / l).sub(A.v), eager); };
// a way of its own that bends a little all the time. flat: 1 = only over the ground
export const wander = (A, h, k = 2, turn = 5, flat = 0) => { A.way += (Math.random() - .5) * turn * Math.sqrt(h) * 2; A.tip += ((Math.random() - .5) * turn * Math.sqrt(h) * 2 - A.tip * h * 2) * (1 - flat); A.f.x += Math.sin(A.way) * k; A.f.z += Math.cos(A.way) * k; A.f.y += Math.sin(A.tip) * k * (1 - flat); };
// three for a pack: keep apart, fly the same way, stay together
export const separate = (A, all, near, k = 1) => { for (const B of all) { if (B === A) continue; a.subVectors(A.p, B.p); const l = a.length() || 1e-6; if (l < near) A.f.addScaledVector(a, k * (1 - l / near) / l); } };
const mean = (A, all, near, what) => { let n = 0; b.set(0, 0, 0); for (const B of all) if (B !== A && B.p.distanceToSquared(A.p) < near * near) { b.add(B[what]); n++; } return n && b.divideScalar(n); };
export const align = (A, all, near, k = 1) => { if (mean(A, all, near, 'v')) A.f.addScaledVector(b.sub(A.v), k); };
export const gather = (A, all, near, k = 1) => { if (mean(A, all, near, 'p')) A.f.addScaledVector(b.sub(A.p), k); };
// out of a ball: never through somebody's head
export const outside = (A, c, r) => { a.subVectors(A.p, c); const l = a.length() || 1e-6; if (l >= r) return; a.divideScalar(l); A.p.addScaledVector(a, r - l); const n = A.v.dot(a); if (n < 0) A.v.addScaledVector(a, -n); };
export const move = (A, h) => { A.f.clampLength(0, A.force); A.v.addScaledVector(A.f, h); if (A.drag) A.v.multiplyScalar(Math.exp(-A.drag * h)); A.p.addScaledVector(A.v, h); };
// f(h, u) in steps of 1/120 s; u = 0..1 how far through this frame, for whatever moves from frame to frame
export function steps(A, dt, f, H = 1 / 120) { A.rest = Math.min(A.rest + dt, .1); const n = Math.floor(A.rest / H + 1e-6); A.rest -= n * H; for (let i = 1; i <= n; i++) f(H, i / n); }
