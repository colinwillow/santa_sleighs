// A BANG IN THE CLUB (Colin, Dec 27: "I kinda like the idea that they duck and take cover ... and then they get back up", "maybe the record skips, the song stops, there's a scratch and she ducks and takes cover, and then she gets back to it and it starts again"). A shot or a grenade in the room: everybody is down, the needle has gone across the record; a few seconds of nothing; then all of it goes on from the same second, as if it happened every night.
//   const F = fright(E);   F.bang();   F.step(dt, A) once a frame: sounds, and it holds the evening clock (E.hold)    F.on = it is going on
//   F.duck(late, up) = 0..1 how far down somebody is, who is `late` seconds slower to notice and `up` seconds slower to come up again
//   F.star = { k, look, fix, nod, hips }: the one on the stage, each 0..1 (fix: running 0..1 while she straightens her costume)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// seconds from the bang on, the first, the second and every further time. up: they come up; look, fix, nod, hips: from .. to; needle: it comes down; go: the song is back. deep: how far down
export const TIMES = [
  { deep: 1, up: 3.1, look: [3.5, 4.7], fix: [4.6, 5.7], nod: [5.9, 6.5], needle: 6.4, go: 7.5 },
  { deep: .8, up: 1.5, look: [1.9, 2.4], fix: [2.3, 3.1], nod: [3.2, 3.7], needle: 3.6, go: 4.7 },
  { deep: .3, up: .55, hips: [.25, 2.6], nod: [2.5, 3.1], needle: 3.0, go: 4.1 }];
// scratch: so long after the bang; again: another bang while they are down keeps them down from this second; forget: after so many quiet seconds it is the first time again; far: what is heard less far than this (a snowball) frightens nobody; crackle: seconds it goes on under the song
export const FRIGHT = { scratch: .34, again: .5, forget: 90, far: 12, crackle: 5 };
export function fright(E) {
  let t = 99, n = 0, quiet = 1e9, X = TIMES[0], crackle = 0; const ran = (dt, x) => t - dt < x && t >= x, star = { k: 0, look: 0, fix: -1, nod: 0, hips: 0 }, win = (q, e = .3) => q ? sm(t, q[0], q[0] + e) * (1 - sm(t, q[1] - e, q[1])) : 0;
  const F = { star, get on() { return t < X.go; }, get n() { return n; }, get t() { return t; },
    bang() { if (F.on) { if (t > FRIGHT.again) { t = FRIGHT.again; } return; } n = quiet > FRIGHT.forget ? 1 : n + 1; X = TIMES[Math.min(n, 3) - 1]; t = 0; quiet = 0; },
    duck(late = 0, up = 0) { return t > X.go ? 0 : X.deep * sm(t, .06 + late, .26 + late) * (1 - sm(t, X.up + up, X.up + up + .75)); },
    step(dt, A) { if (!F.on) { quiet += dt; if (E.hold) E.hold = false; if (crackle > 0) { crackle -= dt; A.hum('cl_crackle', .30 * sm(crackle, 0, 3)); } star.k = star.look = star.nod = star.hips = 0; star.fix = -1; return; }
      const was = t; t += dt; if (was <= FRIGHT.scratch && t > FRIGHT.scratch && !E.hold) { E.hold = true; A.say('cl_scratch', 1.2, .97 + Math.random() * .06); }
      if (ran(dt, X.needle)) A.say('hm_needle', .8, 1); if (t > X.needle + .5) A.hum('cl_crackle', .30); if (t >= X.go) { E.hold = false; crackle = FRIGHT.crackle; }
      star.k = X.hips ? 0 : F.duck(.05, .1); star.look = win(X.look); star.fix = X.fix && t > X.fix[0] && t < X.fix[1] ? (t - X.fix[0]) / (X.fix[1] - X.fix[0]) : -1; star.nod = win(X.nod, .22); star.hips = win(X.hips, .4); } };
  return F;
}
