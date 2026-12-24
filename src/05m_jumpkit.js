// ================================================================ THE JUMP KIT (SANTA b114), rescued from Cyanide's 05m_bike.js (cut in b103): the city's
// kickers / launches / BIG ramps on straight roads (the skates + on foot climb them) and SLIDE OFF JUMPS. bkRampH is the bike's analytic ramp slope it reads.
function bkRampH(R, x, z) { const u = (x - R.x0) * R.dx + (z - R.z0) * R.dz, v = (x - R.x0) * R.dz - (z - R.z0) * R.dx;
  if (u < 0 || u > R.len || Math.abs(v) > R.wid / 2) return null; const f = u / R.len; return R.prof ? R.H * f * f : R.H * f; }   /* (2014) prof: the jump kit's TRANSITION (h = H (s/L)^2: flat at the foot, the lip angle at the top) */
/* (Dec 24, the first rule) the skate ramps on the roads are gone; JK.ramps stays as the list of ridable slopes (empty): the feel of sliding off a slope is kept for our own world */
const JK = { ramps: [] };
function jkRampH(x, z) { let best = null; for (const R of JK.ramps) { if (x < R.bx0 || x > R.bx1 || z < R.bz0 || z > R.bz1) continue; const h = bkRampH(R, x, z); if (h !== null && (best === null || h > best)) best = h; } return best; }
jkH = jkRampH;   /* (03 groundUnder's hook) */
/* (Colin: "a slide onto a ramp goes up and drops straight to where the ground would be") SLIDE OFF A JUMP: on foot, a slide that meets a jump-kit face RIDES
   it (her y on the surface, vel.y = her speed up the slope), the slide's clock is held while she's on it, and at the lip she LAUNCHES with the slope's
   vertical speed and the slide's speed kept: a low flying slide (the slide pose held) until the landing, where the slide runs out as usual.
   10 calls slideRamp after the vertical move. Perf PLAYER & MOVES: SLIDE OFF JUMPS. Debug JAX.SLRAMP (n launches, vy of the last, air time). */
const SLRAMP = { on: (() => { try { return localStorage.getItem('santa.slramp') !== '0'; } catch (e) { return true; } })(), n: 0, vy: 0, air: 0, fly: 4 };
function jkRampAt(x, z) { let best = null, bh = -1e9; for (const R of JK.ramps) { if (x < R.bx0 || x > R.bx1 || z < R.bz0 || z > R.bz1) continue; const h = bkRampH(R, x, z); if (h !== null && h > bh) { bh = h; best = R; } } return best ? { R: best, h: bh } : null; }
function slideRamp(P, dt) { if (!SLRAMP.on || P.sk || P.grind || P.kd) { P.slR = P.slFly = null; return; }
  if (P.slFly) { const F = P.slFly; F.t += dt; SLRAMP.air = F.t;
    if ((P.grounded && F.t > .08) || F.t > SLRAMP.fly || !(P.slideT > 0)) { P.slFly = null; return; }   /* landed: the slide runs out from here */
    P.slideT = Math.min(SLIDE.dur, P.slideT + dt); return; }   /* in the air: the slide (its pose + its speed) is held */
  if (!(P.slideT > 0) || P.slideStill) { P.slR = null; return; }
  const A = jkRampAt(P.pos.x, P.pos.z);
  if (A && P.pos.y <= A.h + .45 && P.pos.y >= A.h - .7) { const R = A.R, u = (P.pos.x - R.x0) * R.dx + (P.pos.z - R.z0) * R.dz, vu = P.vel.x * R.dx + P.vel.z * R.dz;
    if (vu > .5) { const sl = R.prof ? 2 * R.H * u / (R.len * R.len) : R.H / R.len; P.pos.y = Math.max(P.pos.y, A.h); P.vel.y = vu * sl; P.grounded = true;
      P.slR = { vy: P.vel.y, vu, dx: R.dx, dz: R.dz }; P.slideT = Math.min(SLIDE.dur, P.slideT + dt); return; } }   /* on the face, going up it: ride it, the clock held */
  const L = P.slR; P.slR = null;
  if (L && !A && L.vy > 1) { P.vel.y = L.vy; P.grounded = false; P.air = Math.max(P.air || 0, .1); P.lastVy = 0; P.dropPeak = 0; P.slFly = { t: 0 }; SLRAMP.n++; SLRAMP.vy = L.vy; SLRAMP.air = 0; if (typeof slideLaunch === 'function') try { slideLaunch(P, L); } catch (e) {} } }   /* (07f 2236) + the SLIDE LAUNCH boost */   /* off the lip: LAUNCH */
setTimeout(() => { if (window.JAX) window.JAX.jkDbg = () => ({ CSK, SKFD, BLADES }); if (typeof perfRow !== 'function') return;
  { const c = document.createElement('button'), lc = () => c.textContent = 'SLIDE OFF JUMPS: ' + (SLRAMP.on ? 'ON (a slide rides the ramp + launches off the lip; ' + SLRAMP.n + ' launches)' : 'OFF'); lc(); setInterval(lc, 2000);
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLRAMP.on = !SLRAMP.on; lc(); try { localStorage.setItem('santa.slramp', SLRAMP.on ? '1' : '0'); } catch (er) {} }); perfRow('PLAYER & MOVES', c); }
  if (window.JAX) window.JAX.SLRAMP = SLRAMP; }, 0);
