// ================================================================ THE BALL ARENA, slice 1 (his idea, Dec 10: a Rocket-League-style mode -- heroes on foot with
// guns, a giant floaty ball, goals; his first game ROBITS had it as "ROBIT BALL": a big physics ball in a stadium whose walls you can run up a little, melee
// it, shoot it, shoot each other). DESIGNED IN ISOLATION: the sandbox ?sb=arena (DEV PLACES: BALL ARENA), inside the game on its real systems. No teams /
// bots / online / timers / menus yet.
//   THE STADIUM (~330 m south of the hub, the city kept clear round it): a ROUNDED BOX bowl -- a flat floor that curves up into the walls (a 6 m quarter
//   pipe all the way round, spherical in the corners: rideable now, the skate bowl for the rollerblades later), sheer walls above it to 24 m, an ENERGY
//   DOME lid (contained: no wall-run + jump or jetpack gets out). Two GOAL tunnels cut through the end walls. Block-built in our style (bevelled panels by
//   role: charcoal steel walls, tan + hazard trim, cyan / pink team neon), stands + light pylons outside, a neon pitch on the floor.
//   THE BALL: a giant glowing MACHINE ORB (R 2.2 m; its panels, seams + cyan / pink bands in its own shader; no glow ball). Floaty, heavy-ish, bouncy:
//   light gravity, air drag, rolling friction, restitution .74 off the bowl (the arena's signed-distance shape, so the curves throw it up the walls the
//   way a bowl does). It reacts to EVERYTHING: melee swings (her strike's segments, 09 melSweep), every gun's bullets (09 bulletHit), rockets / grenades
//   (03 explode), the slam (09 slamImpact), body contact (a brush barely nudges it, a dash / strike sends it), the jetpack's thrust under her. A big hit
//   = hit-stop + shake + a thud + a flash on the ball.
//   THE GOAL: the ball fully over a goal line = the CELEBRATION (a pluggable slot, ARN.cel -- the default 'nova' fires the stylized FX kit's dome / ring /
//   crown (03g styNade) in the goal mouth, three staggered bursts; a cosmetic later), the score on the in-world board, the ball re-spawns over the centre.
// Crash-safe: built once at the sandbox's first frame (every material compiled against the scene then: renderer.compile), nothing allocated per hit.
// Debug: JAX.arena (ARN, hit(x, y, z), goal(side), stat()).
var ARN = { on: /[?&]sb=arena\b/.test(location.search), booted: /[?&]sb=arena\b/.test(location.search), built: false, c: new THREE.Vector3(0, 0, -330), ax: 36, az: 22, rc: 6, H: 24, gw: 6, gh: 7, gd: 7,
  R0: 2.2, R: 2.2, grav: 11, drag: .975, rest: .8, fric: .93, grip: .985, top: 55, pow: 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), spin: new THREE.Quaternion(), hitCd: 0, flash: 0,
  score: [0, 0], GOALS: [], prev: new THREE.Vector3(), goalT: 0, cel: 'nova', CEL: {}, draws: 0, tris: 0, hits: 0, g: null };
/* (Colin, 1650: "about TWICE the size, closer to a real Rocket League arena") ARENA SIZE (perf, reload): BIG = 100 x 80 m (RL's field ratio ~1.25 : 1), goals 16 x 7.5,
   the height + curves as before (24 m, r 6); OLD = 72 x 44 m. Everything is built from these (the bowl, the pitch markings, the block floor, the pads, the goals) */
/* (1803, Colin: "the stadium needs to be bigger ... Rocket League's is shaped like a soccer field, a long rectangle") ARENA SIZE: RL (default) -- Rocket League's standard
   field scaled by the BALL ratio (RL ball r .93 m, ours 1.35 -> x1.45): field 102 x 82 m -> 148 x 120 (ax 74, az 60; 1.25 : 1), ceiling 20 -> 29 m, goal mouth 17.9 x 6.4 ->
   26 x 9.3 (gw 13 half-width, gh 9.3), goal depth 8.8 -> 12.8, the wall-floor ramps r 6 -> 8 (RL's own transition is tighter; 8 keeps the skate ride smooth); the block
   floor's cube .5 -> .75 m there (about the same cube count as BIG). Cross time check: 148 m at the boost's ~34 m/s ~ 4.4 s (RL: 102 m at 23 m/s ~ 4.4 s).
   BIG = 1650's 100 x 80 (goals 16 x 7.5); OLD = 72 x 44. Reloads. */
var ARNSIZE = { mode: (() => { try { const m = localStorage.getItem('santa.arnsize2'); if (m) return m; return localStorage.getItem('santa.arnsize') === 'OLD' ? 'OLD' : 'RL'; } catch (e) { return 'RL'; } })() };
ARNSIZE.big = ARNSIZE.mode !== 'OLD';
if (ARNSIZE.mode === 'BIG') { ARN.ax = 50; ARN.az = 40; ARN.gw = 8; ARN.gh = 7.5; }
if (ARNSIZE.mode === 'RL') { ARN.ax = 74; ARN.az = 60; ARN.gw = 13; ARN.gh = 9.3; ARN.gd = 12.8; ARN.H = 29; ARN.rc = 8; }
/* (Colin on 1581: "the ball is MASSIVE" + "you can't get it going fast like Rocket League") the ball is drawn at R0 and SCALED to R (perf ARENA BALL SIZE, the
   diameter; default 2.3 m ~ 1.35x her, Rocket League's proportion), and every hit has ~2.2x the punch with low drag + a livelier bounce: a good strike crosses the
   72 m pitch in ~1-1.5 s. Perf PLAYER & MOVES: ARENA BALL SIZE / HIT POWER / DRAG / BOUNCE (numbers, saved). */
/* (1646, the Construct's gate) THE ARENA BOOT: everything the arena sets up once at page load (its perf rows, the BALL CAM button, the blades' rows) is
   registered through arnLater, so arriving IN PLACE (the Construct's gate: ARN.on switched on at runtime) runs exactly the same set -- arnBoot() -- plus
   the skates onto every loaded hero (07 attaches them on a later hero load). On a ?sb=arena page they already ran at load: arnBoot does nothing.
   A new load-time arena hook: arnLater(() => { if (!ARN.on ...) return; ... }) instead of setTimeout. */
const ARNBOOT = [];
function arnLater(f) { ARNBOOT.push(f); setTimeout(f, 0); }
function arnBoot() { if (ARN.booted) return; ARN.booted = true; for (const f of ARNBOOT) { try { f(); } catch (e) { console.warn('arena boot', e); } }
  try { if (typeof skcAttach === 'function' && typeof RECS !== 'undefined') for (const id in RECS) skcAttach(RECS[id]); } catch (e) { console.warn('arena skates', e); } }
(() => { const g = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return isFinite(v) ? v : d; } catch (e) { return d; } };
  ARN.R = g('santa.arenaR', ARNSIZE.big ? 1.35 : 1.15);   /* (1651 BIG: a touch bigger, not 2x) */ ARN.pow = g('santa.arenaPow', 1); ARN.drag = g('santa.arenaDrag', ARN.drag); ARN.rest = g('santa.arenaRest', ARN.rest); })();
// ---- the arena's shape: a signed distance (negative INSIDE) -- the rounded box bowl, unioned with the two goal tunnels
function arnSDF(x, y, z) { const c = ARN.c, px = x - c.x, py = y, pz = z - c.z, r = ARN.rc;
  const qx = Math.abs(px) - (ARN.ax - r), qy = Math.abs(py - ARN.H / 2) - (ARN.H / 2 - r), qz = Math.abs(pz) - (ARN.az - r);
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  // a goal tunnel (a box from where the curve starts out through the wall)
  const gx = Math.abs(px) - (ARN.ax + ARN.gd / 2 - (r + 1) / 2), gxh = (ARN.gd + r + 1) / 2, gq = [Math.abs(gx) - gxh, Math.abs(py - ARN.gh / 2) - ARN.gh / 2, Math.abs(pz) - ARN.gw];
  const gd = Math.hypot(Math.max(gq[0], 0), Math.max(gq[1], 0), Math.max(gq[2], 0)) + Math.min(Math.max(gq[0], gq[1], gq[2]), 0);
  return Math.min(out, gd, ABK && ABK.holes ? abkSDF(px, py, pz) : 1e9); }
const _arnN = new THREE.Vector3();
function arnGrad(x, y, z) { const e = .05; _arnN.set(arnSDF(x + e, y, z) - arnSDF(x - e, y, z), arnSDF(x, y + e, z) - arnSDF(x, y - e, z), arnSDF(x, y, z + e) - arnSDF(x, y, z - e)).normalize(); return _arnN; }
// her floor inside the stadium: the bowl's curve (the quarter pipe; flat in the goal mouths), null outside it
function arnFloor(x, z, y) { if (!ARN || !ARN.on || !ARN.built) return null;   /* (var ARN: ugFloor asks while the parts still load) */ const c = ARN.c, px = Math.abs(x - c.x), pz = Math.abs(z - c.z);
  if (px > ARN.ax + ARN.gd + 1 || pz > ARN.az + 1) return null;
  if (ABK && ABK.holes && px < ABK.HX && pz < ABK.HZ) return abkTop(x, z);   /* the breakable pitch: a pothole's floor, or a rising block's top */
  if (pz < ARN.gw - .3 && px > ARN.ax - ARN.rc - 1) return 0;   /* a goal mouth: flat into the net */
  const sx = Math.max(0, px - (ARN.ax - ARN.rc)), sz = Math.max(0, pz - (ARN.az - ARN.rc)), s = Math.min(ARN.rc - .02, Math.hypot(sx, sz));
  return ARN.rc - Math.sqrt(ARN.rc * ARN.rc - s * s); }
// the city keeps clear of it (02 genChunk)
function arnChunkSkip(cx, cz) { if (!ARN || !ARN.on) return false; const cs = CH.size, x0 = cx * cs - cs / 2, z0 = cz * cs - cs / 2, c = ARN.c, mx = ARN.ax + ARN.gd + 26 + (ARNSTAD.on ? 60 : 0), mz = ARN.az + 30 + (ARNSTAD.on ? 60 : 0); /* (1695) STADIUM: an open plaza round it, the skyline bands beyond */
  return x0 + cs > c.x - mx && x0 < c.x + mx && z0 + cs > c.z - mz && z0 < c.z + mz; }
// ---- materials: Standard + a stadium-light patch (the pitch lit by the flood lights at night: an even lift of the albedo, uniforms only)
const ARNU = { uFdM: { value: 2 }, uFdK: { value: 0 }, uFdRL: { value: 3.5 }, uFl: { value: 0 }, uFdA: { value: new THREE.Vector3() }, uFdB: { value: new THREE.Vector3() }, uFdY: { value: -1e9 }, uFdOn: { value: 0 }, uFdR: { value: 2.4 }, uFdL: { value: .44 } };
/* (Colin on 1637, the fallback) ARENA WALL FADE: a bowl / panel fragment lying on the line from the camera to her (within ARNFADE.r m, nearer than her) is cut to a
   see-through GRID LATTICE (its 1.25 m grid lines kept) -- the wall that still blocks her shows as a cage, not a wall. One uniform set, both arena materials */
var ARNCEIL = { on: (() => { try { return localStorage.getItem('santa.arnceil') !== '0'; } catch (e) { return true; } })(), minV: 9 };   /* (1647) ARENA CEILING (perf, reload): the top curve + the ceiling, ridable above minV m/s */
/* (1695, his: "parts of the walls are like a mesh, you can see through it, with cool stuff far off in the background") ARENA LOOK: STADIUM (default) / PLAIN
   (perf LOOK, santa.arnlook, a reload). y0 = where the lattice band starts up the walls */
var ARNSTAD = { on: (() => { try { return localStorage.getItem('santa.arnlook') !== 'PLAIN'; } catch (e) { return true; } })(), y0: 11, uT: { value: 0 }, draws: 0, tris: 0,
  /* (1742, Colin: "more like Rocket League ... much more of the walls see-through; only the ramp, the little edge / vert part opaque; the ceiling as well; the rest
     just that lattice, hexagonal") ARENA WALLS: GLASS (default) -- opaque only the ramp + a LIP (lip m up the sheer wall, a glowing rim line on it) and a narrow
     band where the wall turns into the ceiling (band m, its own rim); everything else (the upper walls, the top curve, the whole ceiling) a thin HEX lattice of
     faint cyan / white light, the glass skin behind it, the stadium beyond. LOOK ONLY: the collision is untouched. SOLID = the 1695 frame (y0 11, solid top). */
  glass: (() => { try { return localStorage.getItem('santa.arnwalls') !== 'SOLID'; } catch (e) { return true; } })(), lip: 1.8, band: 1.6, hex: 2.4 };
if (ARNSTAD.on && ARNSTAD.glass) ARNSTAD.y0 = ARN.rc + ARNSTAD.lip;
/* (Colin: "switch the hexagonal mesh to a SQUARE grid, like the ground's warp effect ... only dynamic where it gets hit with the ball or a bullet or an explosion")
   ARENA WALL GRID: SQUARE (default) / HEX (perf LOOK, santa.arngrid, a reload). SQUARE = the glass lattice as square cells (ARNSTAD.sq m) in the floor grid's line
   style; at rest a pure shader pattern, no CPU. An impact near the walls / ceiling (the ball's bounce, a bullet, a blast) takes one of ARNRIP.n slots: a dent
   + a ring running out from the point that bends the lines and lights them cyan -> magenta (the ROBITS ramp), gone in ~ARNRIP.life s. Uniforms only, no sim. */
ARNSTAD.grid = (() => { try { return localStorage.getItem('santa.arngrid') === 'HEX' ? 'HEX' : 'SQUARE'; } catch (e) { return 'SQUARE'; } })(); ARNSTAD.sq = 2;
const ARNRIP = { n: 8, life: 1.1, i: 0, live: 0, uRp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 9)) }, uRk: { value: new Array(8).fill(0) }, uRn: { value: 0 } };
function arnRipOn() { return !!(ARN && ARN.on && ARNSTAD.on && ARNSTAD.glass && ARNSTAD.grid === 'SQUARE'); }
function arnRip(x, y, z, k = 1) { if (!arnRipOn() || !(k > 0)) return; if (y < ARNSTAD.y0 - 3 || arnSDF(x, y, z) < -3.5) return;   /* only near the lattice (the walls above the lip, the ceiling) */
  let j = -1; for (let i = 0; i < ARNRIP.n; i++) if (ARNRIP.uRk.value[i] <= 0) { j = i; break; } if (j < 0) { j = ARNRIP.i; ARNRIP.i = (ARNRIP.i + 1) % ARNRIP.n; }   /* a free slot, else the oldest round-robin */
  ARNRIP.uRp.value[j].set(x, y, z, 0); ARNRIP.uRk.value[j] = Math.min(2, k); ARNRIP.uRn.value = 1; ARNRIP.live = 1; }
function arnRipTick(d) { if (!ARNRIP.live) return; let n = 0; for (let i = 0; i < ARNRIP.n; i++) { if (ARNRIP.uRk.value[i] <= 0) continue; const R = ARNRIP.uRp.value[i]; R.w += d; if (R.w > ARNRIP.life) ARNRIP.uRk.value[i] = 0; else n++; }
  ARNRIP.uRn.value = n ? 1 : 0; if (!n) ARNRIP.live = 0; }
const ARNFADE = { mode: (() => { try { const v = localStorage.getItem('santa.arnfade2'); return v === 'PINHOLE' || v === 'OFF' ? v : 'LATTICE'; } catch (e) { return 'LATTICE'; } })(), k: 0, lt: 0, occ: false, latR: 3.5, on: true, r: 2.4, rRL: (() => { try { const v = parseFloat(localStorage.getItem('santa.arnfadeR')); return isFinite(v) ? v : 1.5; } catch (e) { return 1.5; } })() }; setTimeout(() => { if (window.JAX) { window.JAX.ARNFADE = ARNFADE; window.JAX.ARNU = ARNU; } }, 0);
function arnFadeInject(sh) { sh.uniforms.uFdM = ARNU.uFdM; sh.uniforms.uFdK = ARNU.uFdK; sh.uniforms.uFdRL = ARNU.uFdRL; sh.uniforms.uFdY = ARNU.uFdY; sh.uniforms.uFdA = ARNU.uFdA; sh.uniforms.uFdB = ARNU.uFdB; sh.uniforms.uFdOn = ARNU.uFdOn; sh.uniforms.uFdR = ARNU.uFdR; sh.uniforms.uFdL = ARNU.uFdL;
  sh.vertexShader = 'varying vec3 vFdW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  { vec4 fw = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n  fw = instanceMatrix * fw;\n#endif\n  vFdW = (modelMatrix * fw).xyz; }');
  sh.fragmentShader = 'uniform vec3 uFdA, uFdB; uniform float uFdOn, uFdR, uFdL, uFdY, uFdM, uFdK, uFdRL; varying vec3 vFdW; float arnFdA = 1.;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    if (uFdOn > .5 && uFdM > 1.5) { /* (1909) LATTICE: see arnFadeOcc */ if (uFdK > .001 && vFdW.y > uFdY) { vec3 ab = uFdB - uFdA; float L2 = max(dot(ab, ab), 1e-4); vec3 cc = (floor(vFdW * .8) + .5) / .8; float tc = clamp(dot(cc - uFdA, ab) / L2, 0., 1.), dc = length(cc - (uFdA + ab * tc));
      if (tc < .95 && dc < uFdRL * max(tc, .12) + .8) { vec3 g = abs(fract(vFdW * .8) - .5); float line = step(uFdL, max(max(g.x, g.y), g.z)); arnFdA = mix(1., line > .5 ? .5 : .1, uFdK); } } }
    else if (uFdOn > .5) { vec3 ab = uFdB - uFdA; float L2 = max(dot(ab, ab), 1e-4), t = clamp(dot(vFdW - uFdA, ab) / L2, 0., 1.); float d = length(vFdW - (uFdA + ab * t));
      if (t < .93 && d < uFdR * max(t, .06) && vFdW.y > uFdY) { /* (1858, his 1857 shots: the ramp BESIDE the camera cut to sky though it hid nothing) a CONE from the camera, uFdR wide at her: only what lies on the sight line is cut -- the same window on screen near or far */ /* (1689, his 1685 shots: the floor cut away, the sky under it) never the floor / anything below her feet */ vec3 g = abs(fract(vFdW * .8) - .5); float line = step(uFdL, max(max(g.x, g.y), g.z)); if (line < .5) discard; } }`).replace('#include <opaque_fragment>', `#include <opaque_fragment>
#ifdef OPAQUE
  if (arnFdA < .999 && uFdK > .5) discard;   /* (1909) the faded cells leave the opaque pass (no depth: she, the ball, the fx behind draw clean); arnFadeOverlay draws their lattice, blended, last */
#else
  gl_FragColor.a *= arnFdA;
#endif`); }
function arnPatch(m) { m.onBeforeCompile = sh => { sh.uniforms.uFl = ARNU.uFl; arnFadeInject(sh); sh.fragmentShader = 'uniform float uFl;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  totalEmissiveRadiance += diffuseColor.rgb * uFl * vec3(.62, .6, .78);'); }; m.customProgramCacheKey = () => 'arena1f'; return m; }
// the BOWL's inner surface (slice 2, the known next): panel SEAMS on a 3 m x ~1.6 m grid along the curve + up the wall, a lit bevel on each panel's top edge,
// a tan COPING band where the quarter pipe meets the sheer wall (the skate lip), a hazard-dark kick band at its foot. From the swept UVs (aU: along, up)
function arnBowlPatch(m, arc) { m.onBeforeCompile = sh => { sh.uniforms.uFl = ARNU.uFl; arnFadeInject(sh);
    sh.vertexShader = 'attribute vec2 aU;\nvarying vec2 vU;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vU = aU;');
    sh.uniforms.uRp = ARNRIP.uRp; sh.uniforms.uRk = ARNRIP.uRk; sh.uniforms.uRn = ARNRIP.uRn;
    sh.fragmentShader = 'uniform float uFl;\nuniform vec4 uRp[8]; uniform float uRk[8]; uniform float uRn;\nvarying vec2 vU;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float arnLatE = 0., arnRimE = 0., arnRipE = 0.;
      ${ARNSTAD.on && ARNSTAD.glass && ARNSTAD.grid === 'SQUARE' ? `{ /* GLASS: a SQUARE grid above the lip + above the top band, rim lines at both */
        const float arnC = ${ARNSTAD.sq.toFixed(2)}; float yA = ${ARNSTAD.y0.toFixed(2)}, yB = ${(ARN.H - ARN.rc).toFixed(2)}, yC = ${(ARN.H - ARN.rc + ARNSTAD.band).toFixed(2)};
        arnRimE = (1. - smoothstep(.05, .11, abs(vFdW.y - yA))) + (1. - smoothstep(.05, .11, abs(vFdW.y - yC))) * .8 + (1. - smoothstep(.03, .07, abs(vFdW.y - yB))) * .35;
        bool lz = (vFdW.y > yA && vFdW.y < yB) || vFdW.y > yC;
        vec2 arnRd = vec2(0.); float arnRg = 0.;
        if (uRn > .5) { /* impact ripples (uniform branch: none live = none of this): each bends the cells round its point -- the world offset taken into the surface's uv by the screen derivatives -- lattice pixels only */
          vec3 dWx = dFdx(vFdW), dWy = dFdy(vFdW); vec2 dUx = dFdx(vU) / arnC, dUy = dFdy(vU) / arnC; float a11 = dot(dWx, dWx), a12 = dot(dWx, dWy), a22 = dot(dWy, dWy), dt = a11 * a22 - a12 * a12;
          if (lz && arnRimE < .35 && abs(dt) > 1e-12) for (int i = 0; i < 8; i++) { float k = uRk[i]; if (k <= 0.) continue; vec4 R = uRp[i]; vec3 rv = R.xyz - vFdW; float r2 = dot(rv, rv); if (r2 > 144.) continue; float r = sqrt(r2);
            float ag = R.w, env = k * (1. - smoothstep(.3, 1.1, ag)), fr = 1. + ag * 10., ring = exp(-pow((r - fr) / 1.8, 2.)), dent = exp(-r2 / (3. + 2. * k)) * exp(-ag * 4.);
            float disp = (dent * .38 - ring * .2) * env;   /* the lines sucked in at the point, a soft ring pushing them out as it runs */
            float b1 = dot(rv, dWx), b2 = dot(rv, dWy); vec2 du = ((a22 * b1 - a12 * b2) * dUx + (a11 * b2 - a12 * b1) * dUy) / dt; float L = length(du); if (L > 1e-5) arnRd -= du / L * disp;
            arnRg += (ring * .9 + dent) * env; } }
        if (lz && arnRimE < .35) { vec2 p = vU / arnC + arnRd; vec2 g = .5 - abs(fract(p) - .5); float gl = min(arnRg, 1.5); vec2 w = min(fwidth(p) * 1.1, vec2(.08)) + .01 + gl * .015;   /* per axis: a bent line keeps its width */
          float ln = max(1. - smoothstep(.0, w.x, g.x), 1. - smoothstep(.0, w.y, g.y));   /* the cell edges */
          if (ln < .5) discard; diffuseColor.rgb = mix(vec3(.72, .88, 1.), vec3(1., .45, .95), min(gl, 1.)); arnLatE = .5 * (1. - min(gl, 1.) * .6); arnRipE = gl * 1.6; }
        else if (lz) diffuseColor.rgb = vec3(.8, .95, 1.); }` : ''}
      ${ARNSTAD.on && ARNSTAD.glass && ARNSTAD.grid !== 'SQUARE' ? `{ /* GLASS: a hex lattice above the lip + above the top band, rim lines at both */
        float yA = ${ARNSTAD.y0.toFixed(2)}, yB = ${(ARN.H - ARN.rc).toFixed(2)}, yC = ${(ARN.H - ARN.rc + ARNSTAD.band).toFixed(2)};
        arnRimE = (1. - smoothstep(.05, .11, abs(vFdW.y - yA))) + (1. - smoothstep(.05, .11, abs(vFdW.y - yC))) * .8 + (1. - smoothstep(.03, .07, abs(vFdW.y - yB))) * .35;
        bool lz = (vFdW.y > yA && vFdW.y < yB) || vFdW.y > yC;
        if (lz && arnRimE < .35) { vec2 p = vU / ${ARNSTAD.hex.toFixed(2)}; vec2 rr = vec2(1., 1.7320508), hh = rr * .5; vec2 a = mod(p, rr) - hh, b = mod(p - hh, rr) - hh; vec2 g = dot(a, a) < dot(b, b) ? a : b;
          float e = max(abs(g.x) * .5 + abs(g.y) * .8660254, abs(g.x)), w = min(fwidth(e) * 1.1, .05) + .012; float ln = 1. - smoothstep(.0, w, .5 - e);   /* the cell edge at e = .5 */
          if (ln < .5) discard; diffuseColor.rgb = vec3(.72, .88, 1.); arnLatE = .5; }
        else if (lz) diffuseColor.rgb = vec3(.8, .95, 1.); }` : ''}
      ${ARNSTAD.on && !ARNSTAD.glass ? `{ /* (1695) STADIUM LATTICE: the upper wall band + the ceiling are a see-through frame (2.5 m bays, an X brace in each), the stadium beyond shows through */
        bool lz = (vFdW.y > ${ARNSTAD.y0.toFixed(1)} && vFdW.y < ${(ARN.H - ARN.rc).toFixed(1)}) || vFdW.y > ${(ARN.H - .1).toFixed(2)};
        if (lz) { vec2 f = fract(vU / 2.5); float bw = .05, fr = 1. - step(bw, f.x) * step(f.x, 1. - bw) * step(bw, f.y) * step(f.y, 1. - bw), br = step(abs(f.x - f.y), .028) + step(abs(f.x + f.y - 1.), .028);
          if (fr + br < .5) discard; diffuseColor.rgb = vec3(.15, .14, .19) * (1. + fr * .4); } }` : ''}
      { float ar = ${arc.toFixed(3)}; vec2 q = vec2(vU.x / 3., vU.y < ar ? vU.y / (ar / 6.) : 6. + (vU.y - ar) / 3.);   // 6 courses round the curve, 3 m panels up the wall
        vec2 fq = fract(q), w = fwidth(q) * 1.5 + .012; float seam = max(1. - smoothstep(0., w.x + .02, min(fq.x, 1. - fq.x)), 1. - smoothstep(0., w.y + .03, min(fq.y, 1. - fq.y)));
        float lip = smoothstep(.86, .97, fq.y) * (1. - seam);   /* the panel's top edge catches the light */
        float h = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453);
        diffuseColor.rgb *= (.9 + h * .2) * (1. - seam * .62) * (1. + lip * .35);
        float cope = smoothstep(ar - .55, ar - .45, vU.y) * (1. - smoothstep(ar + .05, ar + .15, vU.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .4, .24), cope * .85);
        float kick = 1. - smoothstep(.0, .06, abs(vU.y - .5) - .12); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.06, .055, .075), kick * .8); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  totalEmissiveRadiance += diffuseColor.rgb * uFl * vec3(.62, .6, .78) + vec3(.45, .85, 1.) * arnLatE + vec3(1., .35, .9) * arnRipE + vec3(.75, 1., 1.1) * min(arnRimE, 1.) * 2.4;'); };
  m.customProgramCacheKey = () => 'arena-bowl' + (ARNSTAD.on ? (ARNSTAD.glass ? (ARNSTAD.grid === 'SQUARE' ? 'Q' : 'G') : 'L') : ''); return m; }
const _bArM = new THREE.Matrix4(), _bArQ = new THREE.Quaternion(), _bArE = new THREE.Euler(), _bArP = new THREE.Vector3(), _bArS = new THREE.Vector3(), _bArC = new THREE.Color();
function arnInst(geo, mat, L) { const m = new THREE.InstancedMesh(geo, mat, L.length);
  L.forEach(([x, y, z, rx, ry, rz, sx, sy, sz, col], i) => { _bArE.set(rx, ry, rz); m.setMatrixAt(i, _bArM.compose(_bArP.set(x, y, z), _bArQ.setFromEuler(_bArE), _bArS.set(sx, sy, sz))); m.setColorAt(i, _bArC.setHex(col)); });
  m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.userData.noLook = true; ARN.draws++; ARN.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * L.length; return m; }
function arnGlow(L, col, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, mul = 2.2) { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); g.deleteAttribute('uv');
  _bArE.set(rx, ry, rz); g.applyMatrix4(_bArM.compose(_bArP.set(x, y, z), _bArQ.setFromEuler(_bArE), _bArS.set(sx, sy, sz))); const c = new THREE.Color(col).multiplyScalar(mul), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(g); }
// ---- THE BUILD
function arnBuild() { if (ARN.built) return; ARN.built = true; const G = ARN.g = new THREE.Group(); G.name = 'ball arena'; scene.add(G);
  const c = ARN.c, ax = ARN.ax, az = ARN.az, r = ARN.rc, H = ARN.H, gw = ARN.gw, gh = ARN.gh, gd = ARN.gd, ST = [];
  const S = (x0, x1, y0, y1, z0, z1, surf = 'metal') => { const st = { min: new THREE.Vector3(c.x + x0, y0, c.z + z0), max: new THREE.Vector3(c.x + x1, y1, c.z + z1), m: null, surf, arena: 1 }; STATIC.push(st); ST.push(st); };
  // COLLIDERS: the walls (outside the curve's top, cut at the goal mouths), the goal tunnels' sides / top / back, the dome lid
  const T = 3;
  S(-ax - T, ax + T, 0, H + 1, az, az + T); S(-ax - T, ax + T, 0, H + 1, -az - T, -az);
  for (const s of [-1, 1]) { const x0 = s > 0 ? ax : -ax - T, x1 = s > 0 ? ax + T : -ax;
    S(x0, x1, 0, H + 1, gw, az); S(x0, x1, 0, H + 1, -az, -gw); S(x0, x1, gh, H + 1, -gw, gw);   // the end wall round the goal mouth
    const b0 = s > 0 ? ax : -ax - gd, b1 = s > 0 ? ax + gd : -ax;
    S(b0, b1, 0, gh + 1.5, gw, gw + 1.5); S(b0, b1, 0, gh + 1.5, -gw - 1.5, -gw); S(b0, b1, gh, gh + 1.5, -gw, gw);   // the tunnel: sides + roof
    const k0 = s > 0 ? ax + gd : -ax - gd - 1.5, k1 = s > 0 ? ax + gd + 1.5 : -ax - gd; S(k0, k1, 0, gh + 1.5, -gw - 1.5, gw + 1.5); }   // its back
  S(-ax - T, ax + T, H, H + 1.5, -az - T, az + T);   // the lid (behind the energy dome)
  // ---- THE BOWL: the floor + the curve + the walls, one swept surface (the profile swept round the inner rectangle; corners turn round a point)
  { const ix = ax - r, iz = az - r, P = [], N = [], C = [], I = [], prof = [], U = [];
    for (let k = 0; k <= 8; k++) { const f = k / 8 * Math.PI / 2; prof.push([Math.sin(f) * r, r * (1 - Math.cos(f)), f, r * f]); }   /* the quarter pipe (4th: its arc length) */
    for (const y of [r + 3, 12, ARNCEIL.on ? H - r : 18, ...(ARNCEIL.on ? [] : [H])]) prof.push([r, y, Math.PI / 2, r * Math.PI / 2 + y - r]);                                     /* the sheer wall */
    /* (Colin on 1637: "a curved transition from the walls up to a CEILING ... ride the ceiling upside down") the TOP CURVE: the wall turns over into the ceiling
       (the arena SDF's rounded box already curves there: r at every edge) */
    if (ARNCEIL.on) for (let k = 1; k <= 8; k++) { const f = k / 8 * Math.PI / 2; prof.push([r * Math.cos(f), H - r + r * Math.sin(f), Math.PI / 2 + f, r * Math.PI / 2 + (H - 2 * r) + r * f]); }
    const path = []; const seg = (bx, bz, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; path.push([bx, bz, Math.cos(a), Math.sin(a)]); } };
    const edge = (x0, z0, x1, z1, nx, nz, n) => { for (let i = 0; i <= n; i++) { const t = i / n; path.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, nx, nz]); } };
    edge(ix, -iz, ix, iz, 1, 0, 14); seg(ix, iz, 0, Math.PI / 2, 6); edge(ix, iz, -ix, iz, 0, 1, 24); seg(-ix, iz, Math.PI / 2, Math.PI, 6);
    edge(-ix, iz, -ix, -iz, -1, 0, 14); seg(-ix, -iz, Math.PI, Math.PI * 1.5, 6); edge(-ix, -iz, ix, -iz, 0, -1, 24); seg(ix, -iz, Math.PI * 1.5, Math.PI * 2, 6);
    let v = 0, ul = 0; const W = prof.length;
    for (let i = 0; i < path.length; i++) { const [bx, bz, nx, nz] = path[i], end = Math.abs(nx) > .99 && Math.abs(bz) < gw + .2;   // (in a goal mouth the bowl is cut away)
      if (i) { const q = path[i - 1]; ul += Math.hypot(bx + nx * r * .5 - q[0] - q[2] * r * .5, bz + nz * r * .5 - q[1] - q[3] * r * .5); }   /* along the wall (measured half way up the curve) */
      for (const [o, y, f, al] of prof) { P.push(c.x + bx + nx * o, y, c.z + bz + nz * o); N.push(-nx * Math.sin(f), Math.cos(f), -nz * Math.sin(f)); U.push(ul, al);
        const tone = y < .3 ? .26 : y < r ? .3 : .22; C.push(tone, tone * .92, tone * 1.18); }
      if (i < path.length - 1) { const nb = path[i + 1]; const cut = end || (Math.abs(nb[2]) > .99 && Math.abs(nb[1]) < gw + .2);
        for (let k = 0; k < W - 1; k++) { if (cut && prof[k + 1][1] <= gh + .01) continue; const a = v + k, b = v + k + 1, d = v + W + k, e = v + W + k + 1; I.push(a, d, b, b, d, e); } }
      v += W; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, arnBowlPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .35, side: THREE.DoubleSide }), r * Math.PI / 2)); m.receiveShadow = true; m.userData.noLook = true; G.add(m, arnFadeOverlay(m)); ARN.draws++; ARN.tris += I.length / 3;
    /* THE CEILING: the flat lid inside the top curve, the bowl's own panels (3 m seams) */
    if (ARNCEIL.on) { const cg = new THREE.PlaneGeometry(2 * ix, 2 * iz, 1, 1); cg.rotateX(Math.PI / 2); cg.translate(c.x, H - .005, c.z); const n = cg.attributes.position.count, cu = new Float32Array(n * 2), cc = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { cu[i * 2] = cg.attributes.position.getX(i) - c.x; cu[i * 2 + 1] = r * Math.PI / 2 + 60 + cg.attributes.position.getZ(i) - c.z; cc.set([.2, .19, .25], i * 3); }
      cg.setAttribute('aU', new THREE.BufferAttribute(cu, 2)); cg.setAttribute('color', new THREE.BufferAttribute(cc, 3)); const cm = new THREE.Mesh(cg, m.material); cm.userData.noLook = true; G.add(cm, arnFadeOverlay(cm)); ARN.ceil = cm; ARN.draws++; ARN.tris += 2; } }
  // ---- THE PITCH: the flat floor with its markings (one shader: block tiles, the halfway line, the centre circle, the goal boxes, team tints)
  { const g = new THREE.PlaneGeometry(2 * (ax - r) + .02, 2 * (az - r) + .02); g.rotateX(-Math.PI / 2); g.translate(c.x, .02, c.z);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uC: { value: new THREE.Vector2(c.x, c.z) }, uFl: ARNU.uFl, uT: { value: 0 }, uHole: { value: 0 } }), fog: true,
      vertexShader: 'varying vec2 vP;\n#include <fog_pars_vertex>\nvoid main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: `uniform vec2 uC; uniform float uFl, uT, uHole; varying vec2 vP;
        #include <fog_pars_fragment>
        ${arnPitchGLSL(ax, az, r)}
        void main() { vec2 p = vP - uC; vec3 c;
          if (uHole > .5) { vec2 t = abs(fract(p) - .5); float g = 1. - smoothstep(.0, .05 + fwidth(p.x) * 1.5, .5 - max(t.x, t.y));   // the pothole floor: the frame under the blocks
            c = vec3(.035, .03, .05) * (1. + uFl * 2.) + vec3(.2, .9, 1.2) * g * (.18 + .08 * sin(uT * 2. + p.x * .3)); }
          else { vec2 t = abs(fract(p / 3.) - .5) * 3.; float seam = 1. - smoothstep(.0, .06 + fwidth(p.x) * 2., min(t.x, t.y));   // block seams, 3 m
            c = pitchCol(p, floor(p / 3.), seam, uT, uFl); }
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }` }));
    m.userData.noLook = true; G.add(m); ARN.pitch = m; ARN.draws++; ARN.tris += 2; }
  abkBuild(G);   /* the BREAKABLE PITCH (slice 2): the top layer as real blocks */
  // ---- THE BLOCKS: wall panels (charcoal steel, by role) on the walls' outer faces + the stands; trim (tan / hazard); neon (team colours) -- instanced + one glow mesh
  const panels = [], trim = [], glow = [];
  for (const [s, L] of [[1, ax], [-1, ax]]) for (let z = -az + 2; z < az; z += 4) for (let y = 2; y < H; y += 4) if (!(Math.abs(z) < gw + 2 && y < gh + 2) && !(ARNSTAD.on && y + 2 > ARNSTAD.y0)) panels.push([c.x + s * (L + T + .2), y, c.z + z, 0, 0, 0, .4, 3.8, 3.8, y > H - 5 ? 0x3d3946 : 0x2c2934]);
  for (const s of [-1, 1]) for (let x = -ax + 2; x < ax; x += 4) for (let y = 2; y < H; y += 4) if (!(ARNSTAD.on && y + 2 > ARNSTAD.y0)) panels.push([c.x + x, y, c.z + s * (az + T + .2), 0, 0, 0, 3.8, 3.8, .4, y > H - 5 ? 0x3d3946 : 0x2c2934]);
  // the stands: stepped blocks outside both long sides, a light pylon at each corner
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let x = -ax + 3; x < ax - 2; x += 6) { const y = 1 + i * 1.6, d = az + T + 2 + i * 2.2; panels.push([c.x + x, y / 2 + .2, c.z + s * d, 0, 0, 0, 5.8, y, 2.1, i % 2 ? 0x34303d : 0x2a2733]); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const px = c.x + sx * (ax + 8), pz = c.z + sz * (az + 18);
    for (let y = 0; y < 34; y += 4) trim.push([px, y + 2, pz, 0, 0, 0, 1.6, 3.9, 1.6, 0x3b3744]);
    trim.push([px, 35, pz, 0, Math.atan2(-sx, -sz), 0, 6, 2.6, 1.4, 0x2a2733]); arnGlow(glow, 0xfff2d8, px - sx * .4, 35, pz - sz * .75, 5, 1.6, .2, 0, Math.atan2(-sx, -sz), 0, 3.2); }
  // trim: tan caps along the wall tops + the hazard-striped goal frames
  for (const s of [-1, 1]) { for (let x = -ax; x < ax; x += 4) trim.push([c.x + x + 2, H + .75, c.z + s * (az + T / 2), 0, 0, 0, 3.9, 1.5, T + .4, 0xd9965c]);
    for (let z = -az; z < az; z += 4) trim.push([c.x + s * (ax + T / 2), H + .75, c.z + z + 2, 0, 0, 0, T + .4, 1.5, 3.9, 0xd9965c]);
    if (!(typeof GBURST !== 'undefined' && GBURST.on)) for (let k = 0; k < 7; k++) { const z = -gw + (k + .5) * (2 * gw / 7); trim.push([c.x + s * (ax - .1), gh + .45, c.z + z, 0, 0, 0, .7, .9, 2 * gw / 7 - .05, k % 2 ? 0x1c1b22 : 0xe0b020]); }
    if (!(typeof GBURST !== 'undefined' && GBURST.on)) for (const sz of [-1, 1]) for (let y = 0; y < gh; y += 1) trim.push([c.x + s * (ax - .1), y + .5, c.z + sz * (gw + .35), 0, 0, 0, .7, .98, .7, (y % 2) ? 0x1c1b22 : 0xe0b020]); }
  // neon: a team line along each half's walls at the curve's top, the goal mouths framed, a band round the top of the walls
  for (const s of [-1, 1]) { const col = s < 0 ? 0x35e6ff : 0xff3ab0;
    for (const sz of [-1, 1]) arnGlow(glow, col, c.x + s * ax / 2, r + .15, c.z + sz * (az - .05), ax - .6, .18, .1);
    arnGlow(glow, col, c.x + s * (ax - .05), r + .15, c.z + (az + gw) / 2, .1, .18, az - gw - .6); arnGlow(glow, col, c.x + s * (ax - .05), r + .15, c.z - (az + gw) / 2, .1, .18, az - gw - .6);
    arnGlow(glow, col, c.x + s * (ax - .35), gh + .05, c.z, .14, .14, 2 * gw + .6); for (const sz of [-1, 1]) arnGlow(glow, col, c.x + s * (ax - .35), gh / 2, c.z + sz * (gw + .05), .14, gh, .14);
    // the net: a glowing grid on the tunnel's back wall
    for (let k = 0; k <= 8; k++) arnGlow(glow, col, c.x + s * (ax + gd - .05), gh / 2, c.z - gw + k * (2 * gw / 8), .06, gh, .06, 0, 0, 0, 1.1);
    for (let k = 0; k <= 5; k++) arnGlow(glow, col, c.x + s * (ax + gd - .05), .2 + k * (gh - .4) / 5, c.z, .06, .06, 2 * gw, 0, 0, 0, 1.1);
    for (const sz of [-1, 1]) arnGlow(glow, col, c.x + s * ax / 2, ARNCEIL.on ? H - r - .4 : H - .4, c.z + sz * (az - .05), ax - .6, .25, .1, 0, 0, 0, 1.6); }   /* (1647: under the top curve with the ceiling) */
  // the goal tunnels' insides: dark panels (sides, roof, floor)
  for (const s of [-1, 1]) { const x = c.x + s * (ax + gd / 2); panels.push([x, gh + .5, c.z, 0, 0, 0, gd, .9, 2 * gw + 3, 0x1c1b22]);
    for (const sz of [-1, 1]) panels.push([x, gh / 2, c.z + sz * (gw + .75), 0, 0, 0, gd, gh, 1.3, 0x1c1b22]); panels.push([x, .03, c.z, 0, 0, 0, gd, .06, 2 * gw, 0x16151b]);
    panels.push([c.x + s * (ax - r / 2), .015, c.z, 0, 0, 0, r + .3, .03, 2 * gw + .2, 0x2a2733]); }   /* (1858, his 1857 shot 4: sky under the goal) the MOUTH APRON: the bowl's curve is cut away in the mouth and the tunnel floor starts at the goal line -- the r m between the pitch edge and it was never drawn */
  const pg = cbox(1, 1, 1, .05);
  G.add(arnInst(pg, arnPatch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6, metalness: .35 })), panels), arnInst(pg, arnPatch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .45, metalness: .45 })), trim));
  { const g = mergeGeometries(glow); glow.forEach(q => q.dispose()); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); m.userData.noLook = true; G.add(m); ARN.draws++; ARN.tris += g.attributes.position.count / 3; }
  // ---- THE ENERGY DOME: a hex field over the top (transparent, faint, brighter where the ball is near it)
  { const g = new THREE.PlaneGeometry(2 * ax, 2 * az, 1, 1); g.rotateX(Math.PI / 2); g.translate(c.x, H - .2, c.z);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uB: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT; uniform vec3 uB; varying vec3 vW;
        void main() { vec2 p = vW.xz / 2.2; vec2 q = vec2(p.x + p.y * .577, p.y * 1.155); vec2 f = fract(q) - .5; float e = max(abs(f.x), abs(f.y));   // a hex-ish lattice
          float line = smoothstep(.43, .5, e), near = exp(-pow(distance(vW, uB) / 7., 2.)) * 2.5, wave = .5 + .5 * sin(uT * 1.2 + vW.x * .08 + vW.z * .05);
          gl_FragColor = vec4(vec3(.4, 1.6, 2.2) * (line * (.12 + .08 * wave + near) + near * .1), line * (.18 + near * .6) + near * .05); }` }));
    m.renderOrder = 6; m.userData.noLook = true; G.add(m); ARN.dome = m; ARN.draws++; ARN.tris += 2; if (ARNCEIL.on) { m.visible = false; ARN.draws--; } }   /* (1647) under a CEILING the energy dome is gone (it drew over the lid) */
  // ---- THE BALL: Colin's armoured orb (arnBallGeo below + its toon shader + an outline hull)
  { const g = arnBallGeo(ARN.R0);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uF: { value: 0 }, uNight: MTNU.uNight }, fog: false,
      vertexShader: `attribute float aK, aI, aT; attribute vec2 aL; varying vec3 vO, vN, vV; varying vec2 vL; varying float vK, vI, vT;
        void main() { vO = position; vN = normalize(normalMatrix * normal); vL = aL; vK = aK; vI = aI; vT = aT; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uT, uF, uNight; varying vec3 vO, vN, vV; varying vec2 vL; varying float vK, vI, vT;
        float hs(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
        float nz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i.x + i.y * 57.), hs(i.x + 1. + i.y * 57.), f.x), mix(hs(i.x + (i.y + 1.) * 57.), hs(i.x + 1. + (i.y + 1.) * 57.), f.x), f.y); }
        float box(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return 1. - step(0., max(d.x, d.y)); }
        float seg7(vec2 p, float dg) {   // a stencil digit (0 or 3) in a unit box
          float s = 0.; float t = .14;
          s += box(p, vec2(0., .8), vec2(.42, t));                                     // top
          s += box(p, vec2(0., -.8), vec2(.42, t));                                    // bottom
          s += box(p, vec2(.42, .4), vec2(t, .36)) + box(p, vec2(.42, -.4), vec2(t, .36));   // right
          if (dg < .5) s += box(p, vec2(-.42, .4), vec2(t, .36)) + box(p, vec2(-.42, -.4), vec2(t, .36)); else s += box(p, vec2(.1, 0.), vec2(.32, t));
          return min(s, 1.); }
        void main() { vec3 o = normalize(vO); vec3 n = normalize(vN); vec2 l = vL; float k = floor(vK + .5);
          float ndl = dot(n, normalize(vec3(-.35, .8, .5))), lt = mix(.55, 1., smoothstep(.05, .25, ndl)) * (1. - .1 * step(ndl, -.3));   // toon: two flat bands
          float rim = pow(1. - max(dot(n, vV), 0.), 3.);
          vec3 tan = vec3(.6, .43, .34), pink = vec3(.78, .1, .34), dark = vec3(.13, .09, .12), cy = vec3(.3, 2.3, 2.6);
          vec3 c; vec3 glow = vec3(0.);
          float side = step(.5, vT);   // the bevel ring + the sides
          float pulse = .75 + .25 * sin(uT * 3.5);
          if (k < .5) { c = dark * .8;   // the CORE: the seams, with cyan strips (the equator + two meridians)
            float st = max(max(1. - smoothstep(.025, .05, abs(o.y)), 1. - smoothstep(.02, .045, abs(o.x)) * 1.), 1. - smoothstep(.02, .045, abs(o.z)));
            glow = cy * st * pulse * .8; }
          else if (k < 1.5) {   // a TAN plate: worn, scuffed, rivets near the corners, a stencil on a few
            float h = hs(vI); c = tan * (.86 + .16 * h);
            float sc = nz(l * 2.2 + vI * 7.) * nz(l * 5. - vI); c *= 1. - .12 * smoothstep(.45, .8, sc);
            vec2 a = abs(l); float rv = 1. - smoothstep(.06, .09, length(a - vec2(.78)));  c = mix(c, vec3(.45, .32, .26), rv * (1. - side));
            if (h > .72) { vec2 p = (l - vec2(-.1, .05)) * vec2(2.6, 2.2); float tx = seg7(p + vec2(.6, 0.), 0.) + seg7(p - vec2(.6, 0.), 1.); c = mix(c, vec3(.95, .88, .82), min(tx, 1.) * .55 * (1. - side)); }
            else if (h < .28) { float sl = step(.55, fract((l.x + l.y) * 3.)) * box(l, vec2(.1, -.35), vec2(.45, .18)); c = mix(c, vec3(.95, .88, .82), sl * .5 * (1. - side)); }
            c *= mix(1., .62, side); }
          else if (k < 2.5) { c = pink * (1. - .25 * side); float sc = nz(l * 3. + vI * 3.); c *= 1. - .1 * smoothstep(.6, .85, sc);
            c = mix(c, dark, (1. - side) * (1. - smoothstep(.04, .08, abs(l.x * l.y) - .5)) * 0.); }
          else if (k < 5.5) {   // a HUB: a pink ring round a dark socket; the glyph: a cyan TRIANGLE (front) or a RING (back / bottom)
            float r = length(l); vec3 sock = dark * .7; c = mix(sock, pink, smoothstep(.6, .64, r)); c = mix(c, dark, smoothstep(.97, 1.0, r));   // (the corners outside the ring: dark)
            c = mix(c, pink * .7, smoothstep(.6, .64, r) * (1. - smoothstep(.7, .74, r)));   // the ring's inner lip
            if (k < 3.5) { vec2 p = l * 1.35; p.y = -p.y; float e = max(-p.y - .42, max(p.x * .866 + p.y * .5, -p.x * .866 + p.y * .5) - .21);   /* point down */
              float ef = max(-p.y - .2, max(p.x * .866 + p.y * .5, -p.x * .866 + p.y * .5) - .0);
              float tri = (1. - smoothstep(0., .03, e)) * smoothstep(0., .03, ef);
              glow = cy * tri * (pulse + .3) * 1.1; c = mix(c, vec3(.5, 1., 1.), tri * .4); }
            else { float rg = 1. - smoothstep(.03, .07, abs(r - .42)); glow = cy * rg * (pulse + .3) * 1.1; }
            c *= mix(1., .6, side); }
          else {   // a VENT block (the sides): pink, three dark slots, a cyan slit each side of it
            c = pink * mix(1., .72, side); float sl = 0.; for (int i = -1; i <= 1; i++) sl += box(l, vec2(float(i) * .34, 0.), vec2(.09, .38)); c = mix(c, dark * .6, min(sl, 1.) * (1. - side));
            float slit = box(abs(l), vec2(.9, 0.), vec2(.04, .55)) * (1. - side); glow += cy * slit * pulse; }
          c = c * lt * (1. - .42 * uNight) + glow * (1. + uF * 2.5 + uNight * .6);
          c += vec3(.4, 1.2, 1.8) * rim * (.15 + .35 * uNight) + vec3(2.5, 2.2, 2.) * uF * .3;
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }` }));
    const hull = new THREE.Mesh(new THREE.IcosahedronGeometry(ARN.R0 * 1.055, 3), new THREE.MeshBasicMaterial({ color: 0x120c16, side: THREE.BackSide, fog: false }));   /* the outline: the game's thick dark line */
    hull.userData.noLook = true; m.add(hull); ARN.draws++; ARN.tris += 1280;
    m.castShadow = true; m.userData.noLook = true; G.add(m); ARN.ball = m; ARN.draws++; ARN.tris += g.index.count / 3; }
  // ---- THE BOARD: the score in-world, hung over the halfway line (a canvas, redrawn on a goal only)
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; ARN.bcv = cv; const t = ARN.btex = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.PlaneGeometry(16, 4); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide, transparent: true }));
    m.position.set(c.x, H - 5, c.z); m.userData.noLook = true; G.add(m); ARN.board = m; ARN.draws++; ARN.tris += 2;
    /* (1647) with the CEILING the hung board sat in the ceiling ride's path: it goes ON the end walls instead, one over each goal, facing in (the same canvas) */
    if (ARNCEIL.on) { m.position.set(c.x - (ax - .15), gh + 5.5, c.z); m.rotation.y = Math.PI / 2; const m2 = m.clone(); m2.position.set(c.x + (ax - .15), gh + 5.5, c.z); m2.rotation.y = -Math.PI / 2; G.add(m2); ARN.board2 = m2; ARN.draws++; ARN.tris += 2; }
    arnBoard(); }
  arnSpawn(true);
  try { if (typeof famDeb === 'function') { const fd = famDeb('pj0'); if (fd) renderer.compile(fd, camera, scene); } } catch (e) {}   /* the crater chips' painted debris mesh: made + compiled now, not on the first break */
  if (ARNSTAD.on) try { arnStadium(G); } catch (e) { console.warn('arena stadium', e); }   /* (1695) the stadium look: lattice glass, tiers + crowd, masts, rings, the far skyline, ships */
  try { renderer.compile(G, camera, scene); } catch (e) {}   /* every program now: none mid-play */
  if (typeof STY !== 'undefined' && STY.mesh) { try { renderer.compile(STY.mesh, camera, scene); } catch (e) {} } }
// ---- THE BALL (Colin's concept sheet, images/reference/arena/ball_refsheet.webp): a CUBE-SPHERE of chunky raised armour over a dark core. Each of the six faces
// is a 3 x 3 of cells: the four CORNER cells are tan / sand plates (bevelled tiles, scuffed, rivets, a stencil "03" or slash stripes on a few); the four EDGE cells
// are hot-pink CLAMPS (narrower, raised, bridging over to the next face: the pink bands); the CENTRE cell is the face's piece -- FRONT (+z): a pink-ringed hub
// with a glowing cyan TRIANGLE (point down) in a dark socket; BACK (-z) + BOTTOM (-y): a cyan RING in a dark socket; TOP (+y): the pink cross; LEFT / RIGHT:
// a tall pink block with vent slots. The dark core shows in every seam, with thin cyan light strips running in it (the equator + the two meridians). Toon-flat
// shading, an inverted-hull OUTLINE (the game's thick dark line). 2 draws, ~5k tris, one program each, warmed at the arena build. Keeps the hit flash (uF) + roll.
function arnBallGeo(R) { const P = [], K = [], L = [], I = [], X = [], T = []; let v = 0;
  const F = [   // n, a, b, the centre's kind (3 hub-triangle, 5 hub-ring, 2 pink cross, 6 vent block)
    [[0, 0, 1], [1, 0, 0], [0, 1, 0], 3], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], 5], [[0, 1, 0], [1, 0, 0], [0, 0, -1], 2],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1], 5], [[1, 0, 0], [0, 0, -1], [0, 1, 0], 6], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], 6]];
  const dir = (f, tu, tv, out) => { const [n, a, b] = f, x = n[0] + a[0] * tu + b[0] * tv, y = n[1] + a[1] * tu + b[1] * tv, z = n[2] + a[2] * tu + b[2] * tv, l = Math.hypot(x, y, z); out[0] = x / l; out[1] = y / l; out[2] = z / l; return out; };
  const d = [0, 0, 0], N = 3, q = Math.PI / 4;
  // one raised tile over the angle box [u0,u1] x [v0,v1] of face f: top (inset + bevel) at rT, a bevel ring at rT - bv, the sides down to the core
  const tile = (f, u0, u1, v0, v1, rT, kind, id) => { const bv = .07 * R / 2.2, rB = R * .86, inT = .035, top = v;
    const at = (s, t, ins, r) => { const tu = Math.tan(u0 + ins + (u1 - u0 - 2 * ins) * s), tv = Math.tan(v0 + ins + (v1 - v0 - 2 * ins) * t); dir(f, tu, tv, d); P.push(d[0] * r, d[1] * r, d[2] * r); K.push(kind); L.push(s * 2 - 1, t * 2 - 1); X.push(id); T.push(0); return v++; };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) at(i / N, j / N, inT + .02, rT);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = top + j * (N + 1) + i, b = a + 1, c = a + N + 1, e = c + 1; I.push(a, b, e, a, e, c); }
    const loop = []; for (let i = 0; i < N; i++) loop.push([i / N, 0]); for (let j = 0; j < N; j++) loop.push([1, j / N]); for (let i = N; i > 0; i--) loop.push([i / N, 1]); for (let j = N; j > 0; j--) loop.push([0, j / N]);
    const idx = ([s, t]) => top + Math.round(t * N) * (N + 1) + Math.round(s * N);
    const rim = loop.map(([s, t]) => at(s, t, inT, rT - bv)), base = loop.map(([s, t]) => at(s, t, inT, rB)); for (const k of rim) T[k] = 1; for (const k of base) T[k] = 2;
    for (let k = 0; k < loop.length; k++) { const k2 = (k + 1) % loop.length, a = idx(loop[k]), b = idx(loop[k2]); I.push(a, rim[k], rim[k2], a, rim[k2], b, rim[k], base[k], base[k2], rim[k], base[k2], rim[k2]); } };
  let id = 0; const B = [-q, -q * .4, q * .4, q];   /* the cells: corners 30 %, the middle 40 % (a big hub) */
  for (const f of F) { const top = f[3] === 2, sideF = f[3] === 6;
    for (let cj = 0; cj < 3; cj++) for (let ci = 0; ci < 3; ci++) { const u0 = B[ci], u1 = B[ci + 1], v0 = B[cj], v1 = B[cj + 1], edge = (ci === 1) !== (cj === 1), mid = ci === 1 && cj === 1; id++;
      if (mid) { const k = f[3]; tile(f, u0 + .02, u1 - .02, v0 + .02, v1 - .02, R * (k === 6 ? 1.035 : 1.0), k, id); }
      else if (edge) { const au = ci === 1, w = (au ? u1 - u0 : v1 - v0) * .3;   /* along u (top / bottom of the face) or along v */
        if (top) { if (au) tile(f, u0 + w, u1 - w, v0 + .01, v1 - .01, R * 1.02, 2, id); else tile(f, u0 + .01, u1 - .01, v0 + w, v1 - w, R * 1.02, 2, id); }   /* the pink CROSS over the top */
        else { tile(f, u0 + .015, u1 - .015, v0 + .015, v1 - .015, R * .985, 1, id);   /* a tan plate, and a short pink TAB at its hub end */
          const L = (au ? v1 - v0 : u1 - u0) * (sideF ? .62 : .55), inn = au ? (cj === 0 ? [v1 - L, v1] : [v0, v0 + L]) : (ci === 0 ? [u1 - L, u1] : [u0, u0 + L]);
          if (au) tile(f, u0 + w * .75, u1 - w * .75, inn[0], inn[1] - .005, R * 1.03, 2, id + 100); else tile(f, inn[0], inn[1] - .005, v0 + w * .75, v1 - w * .75, R * 1.03, 2, id + 100); } }
      else tile(f, u0 + .015, u1 - .015, v0 + .015, v1 - .015, R * .985, 1, id); } }
  const core = new THREE.IcosahedronGeometry(R * .9, 2), cp = core.attributes.position, cn = core.index ? core.index.count : cp.count;
  for (let i = 0; i < cp.count; i++) { P.push(cp.getX(i), cp.getY(i), cp.getZ(i)); K.push(0); L.push(0, 0); X.push(0); T.push(0); }
  if (core.index) for (let i = 0; i < cn; i++) I.push(v + core.index.getX(i)); else for (let i = 0; i < cp.count; i++) I.push(v + i); core.dispose();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 2));
  g.setAttribute('aI', new THREE.Float32BufferAttribute(X, 1)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I); g.computeVertexNormals(); return g; }
function arnBoard(flash = 0) { const x = ARN.bcv.getContext('2d'), [a, b] = ARN.score; x.clearRect(0, 0, 512, 128);
  x.fillStyle = 'rgba(14,10,22,.88)'; x.fillRect(4, 8, 504, 112); x.strokeStyle = '#d9965c'; x.lineWidth = 4; x.strokeRect(6, 10, 500, 108);
  x.font = '900 72px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#5ff0ff'; x.fillText(String(a), 128, 66); x.fillStyle = '#ff5ac0'; x.fillText(String(b), 384, 66); x.fillStyle = flash ? '#ffffff' : '#d9965c'; x.font = '900 40px system-ui, sans-serif'; x.fillText(flash ? 'GOAL!' : ':', 256, 66);
  ARN.btex.needsUpdate = true; }
function arnSpawn(first) { ARN.pos.set(ARN.c.x, first ? ARN.R : 9, ARN.c.z); ARN.vel.set(0, first ? 0 : -2, 0); ARN.hitCd = .3; ARN.goalT = 0; ARN.prev.copy(ARN.pos); if (ARN.ball) ARN.ball.visible = true; }
// ---- the HITS (every source lands here): a push at a point, its size picks the feel
function arnKick(dv, big, at, kind) { if (!ARN.built || ARN.goalT > 0) return; ARN.vel.add(dv); if (ARN.vel.length() > ARN.top) ARN.vel.setLength(ARN.top); ARN.hits++;
  const m = dv.length(); /* (build 1621) the IMPACT HOOK: speed (m/s of the kick) + point, ARN.lastHit / ARN.onHit(m, point, big, kind) */ ARN.lastHit = { v: m, x: (at || ARN.pos).x, y: (at || ARN.pos).y, z: (at || ARN.pos).z, big: !!big, kind: kind || 'hit', t: performance.now() }; if (typeof ARN.onHit === 'function') { try { ARN.onHit(m, ARN.lastHit, !!big, kind); } catch (e) {} } ARN.flash = Math.max(ARN.flash, Math.min(1, m / 14));
  const nw = typeof sfxBall === 'function' && BALLSND.on; /* (1571) the BALL SET (06 sfxBall): by the change of speed, m/s; a bullet = its ping; a blast = its boom + the ball's own hit */
  if (nw) { try { if (kind === 'shot') sfxBall('shot', m, at); else sfxBall('hit', kind === 'blast' ? m * .8 : m, kind === 'blast' ? null : at); } catch (e) {} }
  if (big || m > 11) { HST.t = Math.max(HST.t, .05 + Math.min(.06, m * .003)); shake = Math.max(shake, Math.min(.35, .08 + m * .012)); if (!nw) try { sfxSet('body', .55, .7, .8); sfxSet('crash', .3, 1.3, 1.5); } catch (e) {} }
  else if (m > 3 && !nw) { try { sfxSet('stone', .25, 1.1, 1.3); } catch (e) {} } }
// a melee strike's segment (09 melSweep): the swing's sweep sends it along her push, up a little
function arnMelee(a, b, m, push) { if (!ARN || !ARN.on || !ARN.built) return null;
  if (m.fin && !m.hitT.has('arenaGround') && player.grounded && b.y < player.pos.y + .5) { m.hitT.set('arenaGround', m.t); abkBreak(_bArP.set(player.pos.x + push.x * 1.3, player.pos.y, player.pos.z + push.z * 1.3), 1.5); }   /* a FINISHER that reaches the floor bursts it */
  if (ARN.goalT > 0) return null; const p = ARN.pos, wv = player.sk && player.sk.v ? player.sk.v : player.vel, wid = MBALL.mode === 'STRONG' && m.lock ? MBALL.widen + MBALL.spdW * Math.min(1, Math.hypot(wv.x, wv.z) / 25) : 0; if (segDist(p, a, b) > ARN.R + .35 + wid) return null;   /* (1873 STRONG) a locked swing's hit volume grows with her speed: a pass-by swing still connects */
  const k = m.hitT.get('arenaBall'); if (k !== undefined && m.t - k < .25) return null; m.hitT.set('arenaBall', m.t);
  const n = _bArP.copy(p).sub(b).setY(0).normalize().multiplyScalar(.35).add(push).normalize(); const f = (m.fin ? 30 : 23) * (m.air ? 1.1 : 1) * ARN.pow;
  /* (1809, Colin: "when you melee the ball it shoots off where your crosshair would be") BALL HIT DIR: AIM (default) -- along the camera's aim line (the reticle is screen
     centre), the camera's own resting look-down (the RL boom looks at her pivot) counted as level, so a level camera drives it flat and looking UP lofts it; the swing's power,
     + .35 of her own travel; never down into the floor. PHYSICS = the old flat push (the blade's side of the ball + the strike direction, a fixed pop) */
  if (BHIT.mode === 'AIM') { const d = arnAimDir(_bArA); const t = player.sk ? player.sk.v : player.vel; const kv = new THREE.Vector3(d.x * f + t.x * .35, d.y * f + Math.max(0, t.y) * .35 + (m.air ? 2 : 1.5), d.z * f + t.z * .35);
    BHIT.last = { dir: d.toArray().map(v => +v.toFixed(3)), cam: _bArB.toArray().map(v => +v.toFixed(3)) }; arnKick(kv, true, b, 'melee'); return p.clone().addScaledVector(n, -ARN.R); }
  arnKick(new THREE.Vector3(n.x * f, (5.5 + (m.air ? 3 : 0)) * Math.min(1.6, ARN.pow), n.z * f), true, b, 'melee'); return p.clone().addScaledVector(n, -ARN.R); }
var BHIT = { mode: (() => { try { return localStorage.getItem('santa.ballhit') || 'AIM'; } catch (e) { return 'AIM'; } })(), last: null };
setTimeout(() => { if (window.JAX) window.JAX.bhit = BHIT; }, 0);
const _bArA = new THREE.Vector3(), _bArB = new THREE.Vector3(), _bArX = new THREE.Vector3();
function arnAimDir(out) { camera.getWorldDirection(_bArB); const rest = arnRL() ? Math.atan2(ARNCAM.hgt - ARNCAM.lookUp, ARNCAM.dist) : 0, h = Math.hypot(_bArB.x, _bArB.z) || 1e-6, pitch = Math.atan2(_bArB.y, h) + rest;
  const yaw = Math.atan2(_bArB.x, _bArB.z), pc = Math.max(-.09, Math.min(1.2, pitch)); return out.set(Math.sin(yaw) * Math.cos(pc), Math.sin(pc), Math.cos(yaw) * Math.cos(pc)); }
arnLater(() => { if (typeof perfRow !== 'function' || !ARN.on) return; const b = document.createElement('button'), l = () => b.textContent = 'BALL HIT DIR: ' + (BHIT.mode === 'AIM' ? 'AIM (melee sends it along the crosshair; look up = loft)' : 'PHYSICS (the old flat push)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BHIT.mode = BHIT.mode === 'AIM' ? 'PHYSICS' : 'AIM'; try { localStorage.setItem('santa.ballhit', BHIT.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
// rockets / grenades meet it as a solid (05 solidAt): they burst on it / bounce off it
function arnSolid(p) { return !!(ARN && ARN.on && ARN.built && ARN.goalT <= 0 && p.distanceToSquared(ARN.pos) < ARN.R * ARN.R); }
// a bullet (09 bulletHit): its direction, scaled by the round's damage
/* (1833) BALL SHOT PUSH (perf PLAYER & MOVES, santa.bshot): NUDGE (default) = a bullet taps it (~1-4 m/s by the round's damage); STRONG = the old shove (2-16 m/s);
   OFF = bullets still stop on it but push nothing. Explosives (03 explode: rockets / grenades / every blast weapon) are the full blast push in NUDGE + STRONG, nothing in OFF
   (they still carve the floor). The slam (09) is not a shot: always on. BSHOT.last = the last push (m/s), shown in the switch row */
const BSHOT = { mode: (() => { try { const v = localStorage.getItem('santa.bshot'); return v === 'STRONG' || v === 'OFF' ? v : 'NUDGE'; } catch (e) { return 'NUDGE'; } })(), last: 0, kind: '', lbl: null };
function bshotNote(v, kind) { BSHOT.last = v; BSHOT.kind = kind; if (BSHOT.lbl) BSHOT.lbl(); }
function arnShot(p, dir, dmg) { if (!ARN || !ARN.on || !ARN.built || ARN.goalT > 0) return false; if (p.distanceToSquared(ARN.pos) > ARN.R * ARN.R) return false;
  if (BSHOT.mode === 'OFF') return true; const sd = Math.sqrt(Math.max(0, dmg || 1));
  const f = (BSHOT.mode === 'STRONG' ? Math.min(16, 2 + sd * 2.6) : Math.min(4, .6 + sd * .6)) * ARN.pow; arnKick(new THREE.Vector3(dir.x * f, dir.y * f + (BSHOT.mode === 'STRONG' ? .5 : .15), dir.z * f), false, p, 'shot'); bshotNote(f, 'bullet'); return true; }
// a blast (03 explode: rockets / grenades; the slam): away from the blast, falling off with distance
function arnBlast(p, R, power = 1, wpn = false) { if (!ARN || !ARN.on || !ARN.built) return; abkBreak(p, Math.min(4.2, Math.max(1.6, R * .95 * Math.min(1.3, power)))); if (ARN.goalT > 0 || (wpn && BSHOT.mode === 'OFF')) return; const d = ARN.pos.distanceTo(p), reach = R * 3.2 + ARN.R; if (d > reach) return;
  const k = (1 - d / reach) * 48 * power * ARN.pow, n = _bArP.copy(ARN.pos).sub(p); n.y = Math.max(n.y, 0) + d * .35; n.normalize();
  arnKick(new THREE.Vector3(n.x * k, n.y * k, n.z * k), k > 9, p, 'blast'); if (wpn) bshotNote(k, 'blast'); }
// ---- THE TICK (from the update loop): the build + her start, the physics, her body + the jetpack, the goals, the look
function arnTick(dt) { if (!ARN || !ARN.on || selecting || !model) return; try { if (typeof gsTick === 'function') gsTick(dt); } catch (e) { console.warn('goal seq', e); } /* (1763, 05yg) */ if (!ARN.built) { arnBuild(); const P = player; P.pos.set(ARN.c.x - 12, .2, ARN.c.z); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI / 2; }
  const b = ARN.pos, v = ARN.vel, R = ARN.R, P = player, d = Math.min(dt, 1 / 30);
  ARNU.uFl.value = .05 + .22 * MTNU.uNight.value;
  if (Math.abs(P.pos.x - ARN.c.x) < ARN.ax + 20 && Math.abs(P.pos.z - ARN.c.z) < ARN.az + 20) { scene.fog.near = Math.max(scene.fog.near, 85); scene.fog.far = Math.max(scene.fog.far, 240); }   /* in the stadium the whole pitch reads (72 m end to end: the street's 45-110 m fog washed it) */ if (ARN.pitch) ARN.pitch.material.uniforms.uT.value += d; abkTick(d); if (typeof bladesTick === 'function') bladesTick(d); /* (05z) the blades' boost pads + meter */
  /* (Colin on 1581: "there's still a FILM / PLANE over the hole") it was the city's STREET PLANE (01 ground, y 0, it follows her): inside the closed stadium the
     pitch's cubes are the floor, so the street plane is not drawn there (outside the walls it is, as ever) */
  { const inS = Math.abs(P.pos.x - ARN.c.x) < ARN.ax + ARN.gd + 2 && Math.abs(P.pos.z - ARN.c.z) < ARN.az + 2 && P.pos.y < ARN.H; if (inS !== ARN.inS) { ARN.inS = inS; ground.visible = !inS || !ABK.on; } }
  if (ARN.goalT > 0) { ARN.goalT -= d; if (ARN.goalT <= 0) { arnSpawn(false); arnBoard(); } arnLook(d); return; }
  if (ARN.hitCd > 0) ARN.hitCd -= d;
  // flight + the bowl, in SUBSTEPS (a 55 m/s strike moves 1.8 m a frame: never more than half the ball per step)
  const nS = Math.min(6, Math.max(1, Math.ceil(v.length() * d / (R * .5)))), h = d / nS;
  for (let ss = 0; ss < nS; ss++) {
  v.y -= ARN.grav * h; v.multiplyScalar(Math.pow(ARN.drag, h)); b.addScaledVector(v, h);
  for (let it = 0; it < 2; it++) { const s = arnSDF(b.x, b.y, b.z); if (s <= -R) break; const n = arnGrad(b.x, b.y, b.z); b.addScaledVector(n, -(s + R));
    const vn = v.dot(n); if (vn > 0) { v.addScaledVector(n, -(1 + ARN.rest) * vn); const vt = v.clone().addScaledVector(n, -v.dot(n)); v.addScaledVector(vt, ARN.grip - 1);
      if (vn > 3 && arnRipOn()) arnRip(b.x + n.x * R, b.y + n.y * R, b.z + n.z * R, Math.min(2, vn / 12));   /* SQUARE GRID: the ball's dent where it struck the wall */
      { if (typeof sfxBall === 'function' && BALLSND.on) { try { sfxBall('bounce', vn, b); } catch (e) {} } else if (vn > 5) { try { sfxSet('stone', Math.min(.4, vn * .03), .7, .85); } catch (e) {} } if (vn > 9) shake = Math.max(shake, Math.min(.12, vn * .006)); } } }
  if (arnSDF(b.x, b.y, b.z) > -R - .08) { const n = arnGrad(b.x, b.y, b.z), vn = v.dot(n), fr = Math.pow(ARN.fric, h); v.set((v.x - n.x * vn) * fr + n.x * vn, (v.y - n.y * vn) * fr + n.y * vn, (v.z - n.z * vn) * fr + n.z * vn); }
  }
  // her BODY: a brush barely nudges it; running / dashing / striking into it sends it (closing speed drives it); it bounces off her too
  { const bc = _bArP.set(P.pos.x, P.pos.y + .95, P.pos.z), dd = b.distanceTo(bc), PR = .6;
    if (dd < R + PR) { const n = _bArS.copy(b).sub(bc).divideScalar(dd || 1); b.addScaledVector(n, Math.min(.3, R + PR - dd));
      if (ARN.hitCd <= 0) { const pv = P.vel, along = Math.max(0, pv.dot(n)), hard = !!P.mel || (P.dashT || 0) > 0 || Math.hypot(pv.x, pv.z) > 9, pas = hard ? 1 : .28;
        const vin = -v.dot(n); if (vin > 0) v.addScaledVector(n, (1 + .72) * vin);
        arnKick(new THREE.Vector3(n.x, Math.max(n.y, .25), n.z).multiplyScalar((4 + along * 2.6) * pas * ARN.pow).addScaledVector(pv, .5 * pas), hard && along > 6, b); ARN.hitCd = hard ? .12 : .45; } } }
  // the JETPACK's thrust: the ball under her is blown down and away
  if (typeof JET !== 'undefined' && JET.on) { const dx = b.x - P.pos.x, dz = b.z - P.pos.z, h = Math.hypot(dx, dz), dy = P.pos.y - b.y;
    if (dy > 0 && dy < 9 && h < 3.5) { const k = (1 - dy / 9) * 26 * d; v.x += dx / (h || 1) * k * .6; v.z += dz / (h || 1) * k * .6; v.y -= k; } }
  // the GOAL: the whole ball over a goal line (inside a tunnel) -- the left goal (x-) is the CYAN team's: a ball in it scores for PINK
  if (!ARN.GOALS.length) arnGoalRows(); for (const g of ARN.GOALS) if (arnGoalIn(g, b, ARN.prev, R)) { arnGoal(g.side, g); break; }
  ARN.prev.copy(b);
  arnLook(d); }
function arnLook(d) { const m = ARN.ball; if (!m) return; const v = ARN.vel, sp = Math.hypot(v.x, v.z);
  if (sp > .05 && ARN.goalT <= 0) { _bArS.set(v.z, 0, -v.x).normalize(); _bArQ.setFromAxisAngle(_bArS, sp * d / ARN.R); m.quaternion.premultiply(_bArQ); }   /* it ROLLS */
  m.position.copy(ARN.pos); m.scale.setScalar(ARN.R / ARN.R0); ARN.flash = Math.max(0, ARN.flash - d * 2.5); m.material.uniforms.uF.value = ARN.flash; m.material.uniforms.uT.value += d;
  if (ARN.dome) { ARN.dome.material.uniforms.uT.value += d; ARN.dome.material.uniforms.uB.value.copy(ARN.pos); } ARNSTAD.uT.value += d; arnRipTick(d); }
// ---- GOALS ARE DATA ROWS: { id, shape: 'ground' | 'ring', x, y, z (the goal LINE / ring centre, relative to ARN.c), fx, fz (the facing: the way the ball travels to
//   score), w (ground: half width), h (ground: height), r (ring: radius), side (the team it scores for) }. The scoring test reads only the row, so a ring/hoop
//   in the air later is a new row (+ its look), not a rewrite. Only the two GROUND goals are built (the stadium geometry around them is arnBuild's).
var ARN_GOALS_DEF = () => [
  { id: 'pink', shape: 'ground', x: ARN.ax, y: 0, z: 0, fx: 1, fz: 0, w: ARN.gw, h: ARN.gh, r: 0, side: 0 },     // the x+ goal: a ball in it scores for CYAN (0)
  { id: 'cyan', shape: 'ground', x: -ARN.ax, y: 0, z: 0, fx: -1, fz: 0, w: ARN.gw, h: ARN.gh, r: 0, side: 1 } ]; // the x- goal (cyan's own): scores for PINK (1)
function arnGoalRows() { ARN.GOALS = ARN_GOALS_DEF(); }
// is the ball (b, last frame at p) IN goal row g?  ground: the WHOLE ball past the line, inside the mouth.  ring: its centre crossed the ring's plane, in the
// facing direction, inside the hoop (radius minus the ball).
function arnGoalIn(g, b, p, R) { const ox = ARN.c.x + g.x, oz = ARN.c.z + g.z, d = (b.x - ox) * g.fx + (b.z - oz) * g.fz, lat = (b.x - ox) * -g.fz + (b.z - oz) * g.fx;
  if (g.shape === 'ground') return d > R * .9 && Math.abs(lat) < g.w && b.y - g.y < g.h;
  if (g.shape === 'ring') { const d0 = (p.x - ox) * g.fx + (p.z - oz) * g.fz; if (!(d0 < 0 && d >= 0)) return false;
    const t = d0 / (d0 - d), cx = p.x + (b.x - p.x) * t, cy = p.y + (b.y - p.y) * t, cz = p.z + (b.z - p.z) * t, l = (cx - ox) * -g.fz + (cz - oz) * g.fx;
    return Math.hypot(l, cy - g.y) < g.r - R * .8; }
  return false; }
// ---- THE GOAL + the CELEBRATION slot (ARN.CEL[id](at, side): a cosmetic later). The default: three stylized bursts in the goal mouth (03g), staggered
function arnGoal(side, g) { if (ARN.goalT > 0) return; g = g || ARN.GOALS.find(r => r.side === side); if (!g) { arnGoalRows(); g = ARN.GOALS.find(r => r.side === side); }
  ARN.score[side]++; arnBoard(1); ARN.goalT = 2.4; const at = new THREE.Vector3(ARN.c.x + g.x + g.fx * 1, g.shape === 'ring' ? g.y : g.y, ARN.c.z + g.z + g.fz * 1);
  try { if (typeof gbBurst === 'function') gbBurst(g); } catch (e) { console.warn('goal burst', e); }   /* (1810, 05yg) the goal frame blows apart */
  if (typeof gsGoal === 'function' && gsGoal(side, g, at)) { if (ARN.ball) ARN.ball.visible = false; ARN.vel.set(0, 0, 0); return; }   /* (1763) the GOAL SEQUENCE (05yg) owns the beat */
  try { (ARN.CEL[ARN.cel] || ARN.CEL.nova)(at, side); } catch (e) { console.warn('arena celebration', e); }
  if (ARN.ball) ARN.ball.visible = false; ARN.vel.set(0, 0, 0); shake = Math.max(shake, .4); HST.t = Math.max(HST.t, .08);
  try { if (!(typeof sfxGoalBoom === 'function' && sfxGoalBoom())) { sfxSet('powerup', .6, .9, 1); sfxSet('crash', .45, .8, .9); } } catch (e) {} } /* (1805) GOAL SOUND: BOOM (06) */
/* (Colin, Dec 11: "the half-sphere domes sit lifted off the ground") every burst is set ON the floor under it (the dome's base = its point - .2 along up): flat
   side down on the goal floor / the pitch. A ring goal (in the air) keeps its height. */
function arnGround(p) { const f = arnFloor(p.x, p.z, p.y); p.y = (f === null ? 0 : f) + .2; return p; }
/* (Colin on 1588: "falling into the net still makes the explosion up in the air") the bursts were big enough (R 6.5 x .62 + the crown) to stand out through the
   7 m tunnel's roof: in a GROUND goal every burst now sits on the goal FLOOR, centred in the tunnel (half its depth in), sized to stay under the crossbar */
ARN.CEL.nova = (at, side) => { if (typeof styNade !== 'function') return; const air = at.y > 1;
  if (air) { styNade(at.clone(), null, 5); return; }
  const g = ARN.GOALS.find(r => r.side === side) || { fx: at.x > ARN.c.x ? 1 : -1, fz: 0 }, c = at.clone().add(new THREE.Vector3(g.fx * (ARN.gd / 2 - 1), 0, g.fz * (ARN.gd / 2 - 1)));
  const lx = -g.fz, lz = g.fx, w = ARN.gw * .55, P0 = arnGround(c.clone()), P1 = arnGround(c.clone().add(new THREE.Vector3(lx * w, 0, lz * w))), P2 = arnGround(c.clone().add(new THREE.Vector3(-lx * w, 0, -lz * w)));
  const k = ARN.gh / 7; styNade(P0, null, 3.6 * k); setTimeout(() => styNade(P1, null, 2.6 * k), 180); setTimeout(() => styNade(P2, null, 2.6 * k), 340); };

// ================================================================ THE BREAKABLE PITCH, v2 (Colin on 1581: "the ground isn't made of the game's REAL CUBES, and when you
// break them there's still a FILM over the hole"). The pitch is now the game's own block cubes: the cube sandbox's 0.5 m cell (KITCELL) in its painted block
// material (pjMat, style 0 = the voxel sandbox's VOXCELL), 120 x 64 columns, one InstancedMesh. Each column is a stack from the bedrock (-1 m) up to its top h
// (0 = whole). A break cuts a crater: the outer ring one cube deep, the inside two -- and NOTHING covers it: the cubes under and beside it are real cubes too (a
// pooled second mesh draws the second layer + the bedrock only where a hole exposes them). No plane is drawn while the pitch is ON. The neon pitch markings are
// lit into the cubes' tops (the same material + one patch). Rebuild: after ~7 s each column rises back up (outer ring first), overshoots, clicks home and flashes
// cyan (its instance colour), never under the ball or her. Breaking: the slam, rockets / grenades, melee finishers; the chips are the family's own painted
// debris. Collision: her floor + the hole's sides (a 0.5 m step she walks up, 1 m she jumps), the ball's SDF. Perf LOOK: ARENA BREAKABLE PITCH ON / OFF.
var ABK = { on: (() => { try { return localStorage.getItem('santa.arenabreak') !== '0'; } catch (e) { return true; } })(), HX: 30, HZ: 16, S: .5, NI: 120, NJ: 64, holes: 0, mesh: null, sub: null, tris: 0,
  regen: 7, rise: .5, h: null, st: null, t: null, dl: null, h0: null, f: null, act: new Set(), broke: 0, rebuilt: 0, cap: 4800 };
/* (Dec 11, perf) ARENA CUBE SIZE 0.5 m (his look, the city's cell) / 1.0 m, and HIDDEN FACES CULLED: the main mesh draws only each column's TOP face (2 tris, the
   cube's own +y face: the same uv / material) -- a whole pitch of cubes was ~92k tris of side faces nobody sees; the pooled mesh draws FULL cubes only where a
   side shows (a crater's rim, a rising column, the cubes under it, the bedrock). 0.5 m: ~15k tris; 1.0 m: ~4k. Perf LOOK: ARENA CUBE SIZE (santa.arenacube). */
ABK.S = (() => { try { return localStorage.getItem('santa.arenacube') === '1' ? 1 : ARNSIZE.mode === 'RL' ? .75 : .5; } catch (e) { return .5; } })(); ABK.HX = ARN.ax - ARN.rc; ABK.HZ = ARN.az - ARN.rc; ABK.NI = Math.round(2 * ABK.HX / ABK.S); ABK.NJ = Math.round(2 * ABK.HZ / ABK.S);   /* (1651) the pitch's flat, whatever ARENA SIZE */
function arnPitchGLSL(ax, az, r) { return `float ln(float d, float w) { float f = fwidth(d) + 1e-4; return 1. - smoothstep(w - f, w + f, abs(d)); }
  vec3 pitchLines(vec2 p, float uT) { float lines = ln(p.x, .18) + ln(length(p) - 7., .18) + ln(length(p), .5);
    float bx = 30. - abs(p.x); lines += ln(bx, .15) * step(abs(p.y), 10.) + ln(abs(p.y) - 10., .15) * step(0., bx) * step(bx, 6.);       // the goal boxes
    lines += ln(abs(p.y) - (${(az - r).toFixed(1)} - .6), .12) + ln(abs(p.x) - (${(ax - r).toFixed(1)} - .6), .12);                   // the touchline
    return mix(vec3(.55, 1.6, 2.), vec3(2., .6, 1.5), step(0., p.x)) * (.55 + .2 * sin(uT * 1.5 + length(p) * .2)) * min(lines, 1.); }
  vec3 pitchCol(vec2 p, vec2 cell, float seam, float uT, float uFl) { float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 c = mix(vec3(.11, .1, .15), vec3(.15, .13, .2), h) * (1. - seam * .55);
    vec3 tm = p.x < 0. ? vec3(.2, .8, 1.) : vec3(1., .25, .75); c += tm * .025;
    return c * (1. + uFl * 2.2) + pitchLines(p, uT); }`; }
const abkX = i => ARN.c.x - ABK.HX + ABK.S * (i + .5), abkZ = j => ARN.c.z - ABK.HZ + ABK.S * (j + .5);
function abkI(x) { return Math.floor((x - (ARN.c.x - ABK.HX)) / ABK.S); }
function abkJ(z) { return Math.floor((z - (ARN.c.z - ABK.HZ)) / ABK.S); }
function abkTop(x, z) { const i = abkI(x), j = abkJ(z); return i < 0 || j < 0 || i >= ABK.NI || j >= ABK.NJ ? 0 : ABK.h[i * ABK.NJ + j]; }
function abkTint(k, out) { const i = Math.floor(k / ABK.NJ), j = k % ABK.NJ, x = abkX(i) - ARN.c.x, ch = ((Math.floor(i * ABK.S / 2) + Math.floor(j * ABK.S / 2)) & 1) ? .94 : 1.04;   /* 2 m tiles, the two team halves */
  return x < 0 ? out.setRGB(.9 * ch, .98 * ch, 1.08 * ch) : out.setRGB(1.08 * ch, .92 * ch, 1.0 * ch); }
function abkMat() { const m = pjMat(0), prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { prev(sh, r); sh.uniforms.uC = ARN.pitch.material.uniforms.uC; sh.uniforms.uT = ARN.pitch.material.uniforms.uT; sh.uniforms.uFl = ARNU.uFl;
    sh.fragmentShader = 'uniform vec2 uC; uniform float uT, uFl;\n' + arnPitchGLSL(ARN.ax, ARN.az, ARN.rc) + '\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += pitchLines(vPW.xz - uC, uT) * vPT * step(-.04, vPW.y) + diffuseColor.rgb * uFl * vec3(.62, .6, .78);`); };   /* the markings on the tops at street level only (not on a crater's floor) + the flood-light lift */
  m.customProgramCacheKey = () => 'pj1|arena'; return m; }
function abkBuild(G) { const n = ABK.NI * ABK.NJ; ABK.st = new Uint8Array(n); ABK.h = new Float32Array(n); ABK.t = new Float32Array(n); ABK.dl = new Float32Array(n); ABK.h0 = new Float32Array(n); ABK.f = new Float32Array(n);
  const mat = ABK.mat || (ABK.mat = abkMat()), geo = KITCELL;
  if (!ABK.topGeo) { const t = KITCELL.clone(), g = t.groups.find(q => q.materialIndex === 2) || { start: 12, count: 6 }; t.setIndex(Array.from(KITCELL.index.array.slice(g.start, g.start + g.count))); t.clearGroups(); ABK.topGeo = t; }   /* the cube's +y face alone */
  const m = new THREE.InstancedMesh(ABK.topGeo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.userData.noLook = true;
  for (let k = 0; k < n; k++) { abkPlace(m, k); m.setColorAt(k, abkTint(k, _bArC)); } m.instanceColor.setUsage(THREE.DynamicDrawUsage); G.add(m); ABK.mesh = m;
  const s = new THREE.InstancedMesh(geo, mat, ABK.cap); s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); s.count = 0; s.frustumCulled = false; s.receiveShadow = true; s.userData.noLook = true;
  for (let k = 0; k < ABK.cap; k++) s.setColorAt(k, _bArC.setRGB(.82, .8, .86)); G.add(s); ABK.sub = s;
  ARN.draws += 2; ABK.tris = 2 * n; ARN.tris += ABK.tris; abkMode(ABK.on); }
// a column's top cube: centred half a cube under its top (hidden while the column is down at the bedrock)
const abkM = (x, y, z) => _bArM.makeScale(ABK.S * 2, ABK.S * 2, ABK.S * 2).setPosition(x, y, z);   /* KITCELL is the 0.5 m cell */
function abkPlace(m, k) { const i = Math.floor(k / ABK.NJ), j = k % ABK.NJ, h = ABK.h[k]; m.setMatrixAt(k, abkM(abkX(i), h > -.97 ? h - ABK.S / 2 : -60, abkZ(j))); }
// the pooled under-cubes: for every active column (+ its 4 neighbours) the cube under its top cube, and the bedrock cube where the crater reaches it
function abkSub() { const s = ABK.sub, NJ = ABK.NJ, NI = ABK.NI; let c = 0; const seen = ABK._seen || (ABK._seen = new Uint8Array(NI * NJ)); seen.fill(0);
  const put = (k, y, top) => { if (c >= ABK.cap) return; s.setMatrixAt(c, abkM(abkX(Math.floor(k / NJ)), y, abkZ(k % NJ))); if (top) ABK.mesh.getColorAt(k, _bArC); else _bArC.setRGB(.8, .78, .84); s.setColorAt(c++, _bArC); }   /* (a top cube wears the column's live colour: its rebuild flash) */, S = ABK.S;
  for (const k of ABK.act) { const i = Math.floor(k / NJ), j = k % NJ;
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NI || jj >= NJ) continue; const q = ii * NJ + jj; if (seen[q]) continue; seen[q] = 1;
      const h = ABK.h[q]; if (h > -.97) put(q, h - S / 2, 1);   /* its top cube, whole (its sides show) */
      for (let m = 1; h - (m + .5) * S > -1 - S * .45; m++) put(q, h - (m + .5) * S);   /* the cubes under it, down to the bedrock */
      if (h < -1 + S + 1e-3 || q === k) put(q, -1 - S / 2); } }
  s.count = c; s.instanceMatrix.needsUpdate = true; if (s.instanceColor) s.instanceColor.needsUpdate = true; }
// ON: the cubes are the pitch, nothing else (the plane hidden); OFF: the flat plane at the top, as slice 1, every hole closed
function abkMode(on) { ABK.on = on; if (!ABK.mesh) return; ABK.st.fill(0); ABK.h.fill(0); ABK.f.fill(0); ABK.act.clear(); ABK.holes = 0;
  for (let k = 0; k < ABK.h.length; k++) { abkPlace(ABK.mesh, k); ABK.mesh.setColorAt(k, abkTint(k, _bArC)); }
  ABK.mesh.instanceMatrix.needsUpdate = true; ABK.mesh.instanceColor.needsUpdate = true; ABK.sub.count = 0; ABK.mesh.visible = ABK.sub.visible = on;
  if (ARN.pitch) { ARN.pitch.visible = !on; ARN.pitch.position.y = 0; ARN.pitch.material.uniforms.uHole.value = 0; } ARN.inS = undefined; }
// cut a crater: within r one cube deep, within .6 r two (down to the bedrock); the chips are the block family's own painted debris
function abkBreak(p, rad) { if (!ABK.on || !ABK.mesh || p.y > rad + .6) return 0; const r = rad - Math.max(0, p.y) * .5; if (r < .7) return 0;
  const i0 = Math.max(0, abkI(p.x - r)), i1 = Math.min(ABK.NI - 1, abkI(p.x + r)), j0 = Math.max(0, abkJ(p.z - r)), j1 = Math.min(ABK.NJ - 1, abkJ(p.z + r)); let n = 0, chips = 0;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * ABK.NJ + j, x = abkX(i), z = abkZ(j), d = Math.hypot(x - p.x, z - p.z); if (d > r) continue;
    const to = d < r * .6 ? -1 : Math.min(-ABK.S, -1 + ABK.S); if (ABK.h[k] <= to + 1e-3 && ABK.st[k] === 1) { ABK.t[k] = 0; continue; }
    const cut = Math.round((Math.min(0, ABK.h[k]) - to) / ABK.S); ABK.h[k] = Math.min(ABK.h[k], to); ABK.st[k] = 1; ABK.t[k] = 0; ABK.dl[k] = (1 - d / r) * .9 + Math.random() * .25; ABK.f[k] = 0;
    ABK.act.add(k); abkPlace(ABK.mesh, k); ABK.mesh.setColorAt(k, abkTint(k, _bArC)); n++;
    if (chips < 24 && cut > 0 && Math.random() < 30 / Math.max(30, (r / ABK.S) ** 2 * 3.2) && typeof spawnDebris === 'function') { chips++; const a = Math.random() * 6.283, s = 2 + Math.random() * 4;
      spawnDebris(x, .3, z, Math.cos(a) * s + (x - p.x) * 1.2, 5 + Math.random() * 6, Math.sin(a) * s + (z - p.z) * 1.2, 0x56525e, (.3 + Math.random() * .25) * ABK.S * 2, 2.5 + Math.random(), 6, 'pj0'); } }
  if (!n) return 0; ABK.holes = ABK.act.size; ABK.broke += n; ABK.mesh.instanceMatrix.needsUpdate = true; ABK.mesh.instanceColor.needsUpdate = true; abkSub();
  try { sfxSet('sw_stone', .55, .85, 1); sfxSet('imp_rock', .5, .7, .9); } catch (e) {} shake = Math.max(shake, Math.min(.3, .08 + n * .003)); return n; }
// the tick: a column waits, then rises from its crater floor to the top (only where clear of the ball + her), overshoots, clicks home and flashes
function abkTick(d) { if (!ABK.on || !ABK.mesh || !ABK.act.size) return; let mv = false, fl = false, click = 0; const b = ARN.pos, P = player, done = [];
  for (const k of ABK.act) { const s = ABK.st[k];
    if (s === 0) { ABK.f[k] = Math.max(0, ABK.f[k] - d * 1.8); const f = ABK.f[k]; abkTint(k, _bArC); ABK.mesh.setColorAt(k, _bArC.setRGB(_bArC.r + (.5 - _bArC.r * .3) * f * 1.6, _bArC.g + 1.6 * f, _bArC.b + 1.9 * f)); fl = true; if (f <= 0) done.push(k); continue; }
    ABK.t[k] += d; const x = abkX(Math.floor(k / ABK.NJ)), z = abkZ(k % ABK.NJ);
    if (s === 1) { if (ABK.t[k] < ABK.regen + ABK.dl[k]) continue;
      const hs = ABK.S / 2, bx = Math.max(0, Math.abs(b.x - x) - hs), bz = Math.max(0, Math.abs(b.z - z) - hs), px = Math.max(0, Math.abs(P.pos.x - x) - hs), pz = Math.max(0, Math.abs(P.pos.z - z) - hs);
      if ((b.y < ARN.R + 1.2 && Math.hypot(bx, bz) < ARN.R + .2) || (P.pos.y < 1.5 && Math.hypot(px, pz) < .45)) continue;   /* never under the ball or her: wait */
      ABK.st[k] = 2; ABK.t[k] = 0; ABK.h0[k] = ABK.h[k]; }
    if (ABK.st[k] === 2) { const u = Math.min(1, ABK.t[k] / ABK.rise), c1 = 2.2, e = 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2), h0 = ABK.h0[k] - .05;   /* ease out, an overshoot */
      ABK.h[k] = h0 * (1 - e); mv = true;
      if (u >= 1) { ABK.st[k] = 0; ABK.h[k] = 0; ABK.f[k] = 1; ABK.rebuilt++; click++; }
      abkPlace(ABK.mesh, k); } }
  for (const k of done) { ABK.act.delete(k); ABK.mesh.setColorAt(k, abkTint(k, _bArC)); }
  ABK.holes = 0; for (const k of ABK.act) if (ABK.st[k]) ABK.holes++;
  if (mv) ABK.mesh.instanceMatrix.needsUpdate = true; if (fl || done.length) ABK.mesh.instanceColor.needsUpdate = true; if (mv || click || done.length || fl) abkSub();
  if (click) { try { sfxSet('imp_knock', Math.min(.5, .16 + click * .02), 1.25, 1.45); if (!ABK.holes) sfxSet('ping', .14, 1.4, 1.6); } catch (e) {} } }
// the ball's SDF near a crater: the free space above the bedrock (y > -1) MINUS the columns still standing (each a box from deep down to its top), clipped to the
// pitch rectangle -- unioned with the bowl's inside. Only when an open / rising column is within reach of the ball
function abkSDF(px, py, pz) { const R = ARN.R; if (py > R + 1.2) return 1e9; const x = ARN.c.x + px, z = ARN.c.z + pz, rr = R + .6; let solid = 1e9, open = false;
  const i0 = Math.max(0, abkI(x - rr)), i1 = Math.min(ABK.NI - 1, abkI(x + rr)), j0 = Math.max(0, abkJ(z - rr)), j1 = Math.min(ABK.NJ - 1, abkJ(z + rr));
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * ABK.NJ + j, h = ABK.h[k]; if (h < -.999) { open = true; continue; } if (h < -.001) open = true;
    const qx = Math.abs(x - abkX(i)) - ABK.S / 2, qz = Math.abs(z - abkZ(j)) - ABK.S / 2, qy = Math.abs(py - (h - 3) / 2) - (h + 3) / 2;
    const dd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0); if (dd < solid) solid = dd; }
  if (!open) return 1e9;
  return Math.max(-(py + 1), -solid, Math.max(Math.abs(px) - ABK.HX, Math.abs(pz) - ABK.HZ)); }
// her body: the standing columns are walls to anything below their tops (07 overlaps): half a cube is a step, a whole cube a jump
function arnOverlaps(minx, miny, minz, maxx, maxy, maxz, out) { if (!ABK || !ABK.holes || !ARN.on || miny > -.02) return;
  const i0 = Math.max(0, abkI(minx)), i1 = Math.min(ABK.NI - 1, abkI(maxx - 1e-6)), j0 = Math.max(0, abkJ(minz)), j1 = Math.min(ABK.NJ - 1, abkJ(maxz - 1e-6));
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const h = ABK.h[i * ABK.NJ + j]; if (h <= miny + 1e-3) continue;
    out.push(abkX(i) - ABK.S / 2, -1.5, abkZ(j) - ABK.S / 2, abkX(i) + ABK.S / 2, h, abkZ(j) + ABK.S / 2); } }
function abkResize(S) { ABK.S = S; ABK.NI = Math.round(2 * ABK.HX / S); ABK.NJ = Math.round(2 * ABK.HZ / S); ABK._seen = null; try { localStorage.setItem('santa.arenacube', S === 1 ? '1' : '.5'); } catch (e) {}
  if (!ABK.mesh || !ARN.g) return; for (const m of [ABK.mesh, ABK.sub]) { ARN.g.remove(m); m.dispose(); } ARN.draws -= 2; ARN.tris -= ABK.tris; ABK.act.clear(); ABK.holes = 0; abkBuild(ARN.g);
  try { renderer.compile(ABK.mesh, camera, scene); } catch (e) {} }
arnLater(() => { if (!ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'ARENA SIZE: ' + ({ RL: 'RL (148 x 120 m, Rocket League scaled to our ball)', BIG: 'BIG (100 x 80 m)', OLD: 'OLD (72 x 44 m)' })[ARNSIZE.mode] + ' -- reloads';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.arnsize2', ({ RL: 'BIG', BIG: 'OLD', OLD: 'RL' })[ARNSIZE.mode] || 'RL'); } catch (er) {} location.reload(); }); perfRow('PLAYER & MOVES', b); });
arnLater(() => { if (!ARN.on || typeof perfRow !== 'function') return; const c = document.createElement('button'), lc = () => c.textContent = 'ARENA CUBE SIZE: ' + (ABK.S === 1 ? '1.0 m (~4k tris)' : '0.5 m (his look, ~15k tris: tops only + crater sides)'); lc();
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); abkResize(ABK.S === 1 ? .5 : 1); lc(); }); perfRow('LOOK', c); }, 0);
arnLater(() => { if (!ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'ARENA BREAKABLE PITCH ' + (ABK.on ? 'ON (the real block cubes, 2 draws: slam / rockets / finishers cut craters, they rebuild)' : 'OFF (the flat pitch)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); abkMode(!ABK.on); try { localStorage.setItem('santa.arenabreak', ABK.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('LOOK', b); }, 0);
// ================================================================ THE BOWL RIDE (Colin on 1581, point 4: "wall running like Rocket League -- she runs up the curve and STOPS,
// needs a jump to get onto the wall. Momentum should carry her from the floor through the curve and up / along the walls"). While she has speed she STICKS
// to the bowl's surface (the arena's own SDF: the quarter pipe, the sheer walls, the goal mouths): her up is the surface normal, gravity acts only along the
// surface (RIDE.g, lighter than her 28), the stick drives her along it (pushing INTO the wall = up it, sideways = along it), and when she slows below
// RIDE.min on the steep part she peels off and falls (flat gravity, the floor catches her). A jump pushes her off the surface along its normal. Entered from a
// run up the curve at RIDE.enter (sprint speed: SPRINT ARENA ONLY AUTO gets her there). Her body tilts to the surface (GFROOT, about her feet; identity in
// FLAT otherwise). Hooked like the rail grind (10: it places her, the axis moves are skipped). Perf PLAYER & MOVES: ARENA WALL RIDE ON / OFF + its numbers.
var RIDE = { on: (() => { try { return localStorage.getItem('santa.arnride') !== '0'; } catch (e) { return true; } })(),   /* (default ON: the on-foot fallback when ARENA BLADES is OFF; blades ON = the blades own movement) */ why: '', enter: 6, min: 4.5, g: 12, acc: 15, max: 13, jump: 9, n: 0 };
const _rdN = new THREE.Vector3(), _rdU = new THREE.Vector3(), _rdT = new THREE.Vector3(), _rdO = new THREE.Vector3(), _rdQ = new THREE.Quaternion(), _rdM = new THREE.Matrix4(), _rdM2 = new THREE.Matrix4(), _rdY = new THREE.Vector3(0, 1, 0);
function rideN(p, out) { return out.copy(arnGrad(p.x, p.y, p.z)).negate(); }   /* the inward surface normal (the SDF grows outward) */
function arnRide(P, dt, wish) { if (!RIDE.on || !ARN || !ARN.on || !ARN.built || P !== player) { rideTilt(null, dt); return false; }
  const R = P.ride;
  if (!R) {   /* ENTRY: on the curve, at speed, heading out into it. (Colin on desktop, 1588: "sometimes it works and sometimes it doesn't") -- the gate is looser
       (any run up the curve: 6 m/s, her run is 6.8; heading even partly at the wall) and every refusal is named in the perf chip (RIDE.why) */
    const no = w => { RIDE.why = w; rideTilt(null, dt); return false; };
    if (P.kd || P.slam || JET.on) return no('busy (jet / slam / down)');
    const f = typeof arnFloor === 'function' ? arnFloor(P.pos.x, P.pos.z, P.pos.y) : null;
    if (f === null || f < .12) return no('not on the curve');
    if (P.pos.y - f > .35) return no('in the air over the curve');
    const hs = Math.hypot(P.vel.x, P.vel.z); if (hs < RIDE.enter) return no('too slow ' + hs.toFixed(1) + ' < ' + RIDE.enter.toFixed(1));
    rideN(P.pos, _rdN); if (_rdN.y > .985) return no('on the flat');
    _rdO.set(-_rdN.x, 0, -_rdN.z).normalize(); if ((P.vel.x * _rdO.x + P.vel.z * _rdO.z) < hs * .1) return no('not heading at the wall');
    RIDE.why = 'riding';
    P.ride = { vy: 0, t: 0 }; RIDE.n++; P.jumps = 0; const v = P.vel.setY(0); v.addScaledVector(_rdN, -v.dot(_rdN)).setLength(hs); }
  const S = P.ride, p = P.pos, v = P.vel; S.t += dt;
  // a JUMP (10's jump set vel.y this frame): off the surface along its normal, keeping the ride's speed
  if (S.t > .1 && (P.jumps > 0 || v.y - S.vy > 6)) { rideN(p, _rdN); v.y = S.vy; v.addScaledVector(_rdN, RIDE.jump); P.ride = null; P.grounded = false; p.addScaledVector(_rdN, HALF + .1); rideTilt(null, dt); return false; }
  v.y = S.vy;   /* undo 10's flat-ground velocity steering (x / z are recomputed below from the ride's own state) */
  if (S.v) v.copy(S.v);
  rideN(p, _rdN);
  // the stick, on the surface: sideways along the wall, INTO the wall = up it
  _rdU.copy(_rdY).addScaledVector(_rdN, -_rdN.y); const upL = _rdU.length(); if (upL > 1e-3) _rdU.divideScalar(upL); else _rdU.set(0, 0, 0);
  _rdT.crossVectors(_rdN, _rdU); if (_rdT.lengthSq() < 1e-6) _rdT.set(0, 0, 0); else _rdT.normalize();
  _rdO.set(-_rdN.x, 0, -_rdN.z); if (_rdO.lengthSq() > 1e-6) _rdO.normalize();
  const a = wish.x * _rdT.x + wish.z * _rdT.z, b = wish.x * _rdO.x + wish.z * _rdO.z, sp0 = v.length();
  v.addScaledVector(_rdT, a * RIDE.acc * dt).addScaledVector(_rdU, b * RIDE.acc * dt);
  v.y -= RIDE.g * dt * (1 - _rdN.y * _rdN.y);   /* gravity along the surface only (it presses her in on the flat; a wall takes the tangent part) */
  v.addScaledVector(_rdN, -v.dot(_rdN)); { const sp = v.length(), cap = Math.max(RIDE.max, Math.min(sp0, 30)); if (sp > cap) v.setLength(cap); }
  if (p.y > ARN.H - ARN.rc - 1.5 && v.y > 0) v.y *= Math.max(0, 1 - 6 * dt) * (p.y > ARN.H - ARN.rc - .5 ? 0 : 1);   /* the top of the wall: she stalls there (the dome is not a surface) */
  p.addScaledVector(v, dt);
  for (let it = 0; it < 3; it++) { const s = arnSDF(p.x, p.y, p.z); if (Math.abs(s) < 1e-3) break; const g = arnGrad(p.x, p.y, p.z); p.addScaledVector(g, -s); }   /* back onto the surface */
  rideN(p, _rdN); v.addScaledVector(_rdN, -v.dot(_rdN));   /* the new tangent plane: the speed turns with the curve */
  // the EXITS: back on the flat floor (hand over to the run), or too slow on the steep part (peel off and fall)
  const sp = v.length();
  if (_rdN.y > .985 || p.y < .05) { P.ride = null; v.y = 0; rideTilt(null, dt); return false; }
  if (sp < RIDE.min && _rdN.y < .55) { P.ride = null; P.grounded = false; p.addScaledVector(_rdN, HALF + .08); rideTilt(null, dt); return false; }   /* (off the wall by her half width: her box must not start inside the wall's collider) */
  S.v = (S.v || new THREE.Vector3()).copy(v); S.vy = v.y; P.grounded = true; P.air = 0; P.jumps = 0;
  // she faces along her motion, in the surface's frame
  { _rdQ.setFromUnitVectors(_rdY, _rdN); const f = _rdT.copy(v).applyQuaternion(_rdQ.clone().invert()); if (f.x * f.x + f.z * f.z > .25) P.yaw = Math.atan2(f.x, f.z); }
  rideTilt(_rdN, dt); return true; }
// her body tilts to the surface: GFROOT turned about her feet (only in the FLAT world, where it is otherwise the identity)
function rideTilt(N, dt, Q) { const P = player; P.rideCam = P.rideCam || new THREE.Vector3();   /* the camera layer: back off the wall along its normal (steeper = further), eased */
  { const k = N && !P.sk ? Math.max(0, 1 - N.y) : 0; /* (1626: on blades the WALL CAMERA owns this) */ _rdO.set(N ? N.x : 0, 0, N ? N.z : 0).multiplyScalar(7 * k); _rdO.y = 2.5 * k; P.rideCam.lerp(_rdO, 1 - Math.exp(-4 * dt)); if (!N && P.rideCam.lengthSq() < 1e-4) P.rideCam.set(0, 0, 0); }
  if (GF.kind !== 'flat' || GF.pose) return; const T = RIDE.tq || (RIDE.tq = new THREE.Quaternion());
  if (Q) _rdQ.copy(Q); else if (N) _rdQ.setFromUnitVectors(_rdY, N); else _rdQ.identity(); if (!N && !Q && T.w > .99999) { if (RIDE.tilted) { GFROOT.matrix.identity(); GFROOT.updateMatrixWorld(true); RIDE.tilted = false; } return; }
  if (Q) T.copy(_rdQ); else T.slerp(_rdQ, 1 - Math.exp(-14 * dt)); /* (1712) in the air the body IS her air rotation (already smooth): exact, so the heading / tilt split can never show as a swing */ const p = player.pos, k = player.skPiv || 0;
  /* (Colin on 1630: "she's still rotating about her root instead of her hips") THE PIVOT in the blades' air = her HIPS bone's LIVE position (the tucked hips when tucked),
     read every frame: last frame's drawn hips taken back through last frame's tilt (= where they sit untilted) relative to where her feet were -- so the turn is
     about her hips, whatever the clip does to them; on a surface (k -> 0) her soles, eased */
  if (!RIDE.hipB || RIDE.hipM !== model) { RIDE.hipM = model; RIDE.hipB = null; if (model) model.traverse(o => { if (!RIDE.hipB && o.isBone && /Hips$/.test(o.name)) RIDE.hipB = o; }); RIDE.hipOff = new THREE.Vector3(); RIDE.lastP = null; }
  if (RIDE.hipB && RIDE.lastP && player.sk) { _rdM2.copy(GFROOT.matrixWorld).invert(); RIDE.hipB.getWorldPosition(_rdO).applyMatrix4(_rdM2).sub(RIDE.lastP); if (_rdO.lengthSq() < 9) RIDE.hipOff.copy(_rdO); }
  /* and the hips are HELD on her arc: the tuck clip moves her hips against her feet (it drew them 20 cm off the jump's arc), so the hips' offset at the take-off
     (RIDE.hipAir) is where they stay -- her CURRENT hips (A) are carried onto that point (Q) and the turn is about it: the body folds round her hips, the hips fly the arc */
  if (k < .02 || !RIDE.hipAir) (RIDE.hipAir || (RIDE.hipAir = new THREE.Vector3())).copy(RIDE.hipOff);
  const ax = p.x + RIDE.hipOff.x * k, ay = p.y + RIDE.hipOff.y * k, az = p.z + RIDE.hipOff.z * k, qx = p.x + RIDE.hipAir.x * k, qy = p.y + RIDE.hipAir.y * k, qz = p.z + RIDE.hipAir.z * k; (RIDE.lastP || (RIDE.lastP = new THREE.Vector3())).copy(p);
  GFROOT.matrix.makeTranslation(qx, qy, qz).multiply(_rdM.makeRotationFromQuaternion(T)).multiply(_rdM2.makeTranslation(-ax, -ay, -az)); RIDE.pinK = k; GFROOT.updateMatrixWorld(true); RIDE.tilted = true; }
/* (1631) THE PIN, after this frame's pose (10, before the lamps / skates): her hips read from the pose she will be DRAWN in (the tuck blending in / out moved them a
   frame ahead of rideTilt's read: 11-14 cm spikes) and the tilt rebuilt so those hips sit exactly on the arc point */
function ridePin() { const P = player; if (!RIDE.tilted || !P.sk || !(RIDE.pinK > 0) || !RIDE.hipB || !RIDE.hipAir || !RIDE.tq) return; const k = RIDE.pinK, p = P.pos;
  GFROOT.updateMatrixWorld(true); _rdM2.copy(GFROOT.matrixWorld).invert(); RIDE.hipB.getWorldPosition(_rdO).applyMatrix4(_rdM2).sub(p); if (_rdO.lengthSq() > 9) return; RIDE.hipOff.copy(_rdO);
  const ax = p.x + _rdO.x * k, ay = p.y + _rdO.y * k, az = p.z + _rdO.z * k, qx = p.x + RIDE.hipAir.x * k, qy = p.y + RIDE.hipAir.y * k, qz = p.z + RIDE.hipAir.z * k;
  GFROOT.matrix.makeTranslation(qx, qy, qz).multiply(_rdM.makeRotationFromQuaternion(RIDE.tq)).multiply(_rdM2.makeTranslation(-ax, -ay, -az)); GFROOT.updateMatrixWorld(true); }
arnLater(() => { if (!ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'ARENA WALL RIDE: ' + (RIDE.on ? 'ON (momentum carries her up the bowl + along the walls)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE.on = !RIDE.on; if (!RIDE.on) player.ride = null; try { localStorage.setItem('santa.arnride', RIDE.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { perfStep('WALL RIDE: ENTER SPEED (m/s; run 6.8)', () => RIDE.enter, v => { RIDE.enter = v; }, .5, 4, 14, v => (+v).toFixed(1));
    perfStep('WALL RIDE: FALL-OFF SPEED', () => RIDE.min, v => { RIDE.min = v; }, .5, 1, 10, v => (+v).toFixed(1));
    perfStep('WALL RIDE: GRAVITY ON THE WALL', () => RIDE.g, v => { RIDE.g = v; }, 1, 2, 28, v => (+v).toFixed(0)); } }, 0);
// ================================================================ BALL CAM (Colin, Dec 11: "like Rocket League", ROBITS' _ballCam). ON = the camera stays behind her but
// turns to keep the BALL in view: the view's yaw (camYaw: the same heading the stick moves her in, as ROBITS syncs its CAM.yaw) is steered onto the line from her to
// the ball, and the look point lifts / leans toward the ball so a high ball stays framed with her. OFF = the normal camera. One factor (BCAM.k, eased .25 s) blends
// both ways, so a tap mid-match is a clean swing, not a cut. It is the LAST layer on the one camera rig (10: the look point just before its lookAt; the yaw before
// next frame's camF), not a second camera. Arena only, its own button by the arena HUD (top centre). Saved (santa.ballcam).
var BCAM = { on: (() => { try { return localStorage.getItem('santa.ballcam') === '1'; } catch (e) { return false; } })(), k: 0, rate: 7, yawRate: 5, dist: 7.5, hgt: 3.2, posRate: 6, her: .4, herMin: .85, ballTop: .8, yaw: null, p0: null, off: null, pc: null, look: new THREE.Vector3(), btn: null };
/* (Colin, after a real Rocket League match, 1661: "the camera is EXTREMELY SIMPLE ... always right behind the player, fixed. When it goes onto a wall it's still
   PARALLEL TO THE GROUND") ARENA CAM STYLE RL: a FIXED BOOM behind her along the view's heading (camYaw: the right stick; BLADES CAM AUTO-FOLLOW if on), ARNCAM.dist
   back + ARNCAM.hgt up in WORLD terms (walls / ceiling never tilt or roll it), the offset eased by a critically damped spring in her frame (no lag at speed); it
   never dodges geometry -- the WALL FADE (stronger in this style) cuts whatever is between it and her. The ball cam: the same boom, AIMED at the ball (05y bcam). */
var ARNCAM = { air: (() => { try { return localStorage.getItem('santa.arnaircam3') || 'FIXED'; } catch (e) { return 'FIXED'; } })(), aH0: 0, airT: .4, aT: 0, aH: null, yr: 14, yaw: null, style: (() => { try { return localStorage.getItem('santa.arncam') || 'RL'; } catch (e) { return 'RL'; } })(), dist: 7.5, hgt: 3.2, lookUp: 1.3, ahead: 2.5, w: 9, off: null, ov: null };
function arnRL() { return !!(ARNCAM.style === 'RL' && ARN && ARN.on && ARN.built && !selecting); }
/* (Colin on 1666: "it moves to the side, then adjusts rotationally ... instead of a perfect orbit always aimed centred on the player") THE ORBIT: the stick's yaw drives
   the BOOM ANGLE (the angle eased, ARNCAM.yr, never the xyz offset), the camera sits exactly ON the circle round her pivot, and looks exactly AT her pivot */
const _arnAC = new THREE.Vector3();
function arnRLCam(c, P, dt) { const short = Math.min(innerWidth, innerHeight), tall = Math.max(innerWidth, innerHeight), z = innerHeight >= innerWidth ? 1 : (Math.tan(CAM.fov * Math.PI / 360) / Math.tan(camera.fov * Math.PI / 360)) * (short / tall);
  /* (1689, Colin: "in the AIR the camera locks behind her (Rocket League) ... on the ground it stays free; on take-off ease from wherever the camera is to behind her over ~0.4 s
     (no snap); on landing release it") ARENA AIR CAM: FIXED (default) / FREE. Airborne on skates (not in the ball cam) camYaw itself is closed onto her heading (her nose,
     flat) in the time left of ARNCAM.airT, then held there; landing just stops writing it, so the ground's free orbit starts from where the camera is */
  /* (1701, Colin: "I do a flip, and when I turn 180 upside down the camera flips 180 to the other side of me") the old FIXED followed her nose projected flat, which
     flips sign past vertical. Now: the take-off heading (S.H, upright) + only the YAW she turned with the stick (05z S.airYawAcc); flips / rolls / dodges never move it.
     YAW ONLY (default) / FIXED (holds the take-off heading) / FREE (the right stick) */
  { const S = P.sk, air = ARNCAM.air === 'YAW' && S && !S.gnd && !(BCAM.k > .5);   /* (1714, Colin: FIXED "was meant to mean the camera doesn't move") FIXED writes nothing: the camera keeps its own yaw from the take-off, only the right stick turns it */ if (air) { if (!ARNCAM.aT) { ARNCAM.aH0 = Math.atan2(S.H.x, S.H.z); S.airYawAcc = 0; } ARNCAM.aT = (ARNCAM.aT || 0) + dt;
      ARNCAM.aH = ARNCAM.aH0 + (ARNCAM.air === 'YAW' ? (S.airYawAcc || 0) : 0); if (ARNCAM.aH != null) { const g = Math.atan2(Math.sin(ARNCAM.aH - camYaw), Math.cos(ARNCAM.aH - camYaw)), left = ARNCAM.airT - (ARNCAM.aT - dt); camYaw += g * (left > dt ? dt / left : 1); } }
    else { ARNCAM.aT = 0; ARNCAM.aH = null; } }
  const want = BCAM.k > .5 && BCAM.yaw != null ? BCAM.yaw : camYaw; if (ARNCAM.yaw == null) ARNCAM.yaw = want; let e = want - ARNCAM.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); ARNCAM.yaw += e * (1 - Math.exp(-ARNCAM.yr * Math.min(dt, .05)));
  const gk = typeof gsCamBoom === 'function' ? gsCamBoom() : 0, d = ARNCAM.dist * z * (1 + .55 * gk); c.set(P.pos.x - Math.sin(ARNCAM.yaw) * d, P.pos.y + ARNCAM.hgt * z * (1 + .8 * gk), P.pos.z - Math.cos(ARNCAM.yaw) * d);   /* (1763) the scorer cam: the boom out + up (05yg) */ ARNCAM.pv = (ARNCAM.pv || new THREE.Vector3()).set(P.pos.x, P.pos.y + ARNCAM.lookUp, P.pos.z); }
function arnRLLook(L, P) { L.set(P.pos.x, P.pos.y + ARNCAM.lookUp, P.pos.z); }   /* exactly her pivot */
/* (1909, Colin on the 1865 pinhole: "messy, doesn't look very good") ARENA WALL SEE-THROUGH: LATTICE (default) -- when the arena itself stands between the camera and
   her (the SDF marched along the sight line), the wall SECTIONS on that line (whole 1.25 m grid cells, a cone ARNFADE.latR m wide at her) fade to ~.1 with their grid lines
   at ~.5, eased in / out over .2 s (ARNFADE.k); nothing fades when nothing blocks. The floor never. The bowl blends (transparent); other arena panels screen-door.
   PINHOLE = the 1865 round cut; OFF. */
function arnFadeOverlay(src) { const m = new THREE.ShaderMaterial({ uniforms: { uFdA: ARNU.uFdA, uFdB: ARNU.uFdB, uFdY: ARNU.uFdY, uFdK: ARNU.uFdK, uFdRL: ARNU.uFdRL, uFdL: ARNU.uFdL, uFdOn: ARNU.uFdOn, uFdM: ARNU.uFdM },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uFdA, uFdB; uniform float uFdY, uFdK, uFdRL, uFdL, uFdOn, uFdM; varying vec3 vW;
      void main() { if (uFdOn < .5 || uFdM < 1.5 || uFdK < .001 || vW.y <= uFdY) discard; vec3 ab = uFdB - uFdA; float L2 = max(dot(ab, ab), 1e-4); vec3 cc = (floor(vW * .8) + .5) / .8; float tc = clamp(dot(cc - uFdA, ab) / L2, 0., 1.), dc = length(cc - (uFdA + ab * tc));
        if (!(tc < .95 && dc < uFdRL * max(tc, .12) + .8)) discard; vec3 g = abs(fract(vW * .8) - .5); float line = step(uFdL, max(max(g.x, g.y), g.z));
        gl_FragColor = vec4(mix(vec3(.55, .5, .7), vec3(.75, .9, 1.), line), (line > .5 ? .5 : .1) * uFdK); }` });
  const o = new THREE.Mesh(src.geometry, m); o.renderOrder = 50; o.frustumCulled = false; o.userData.noLook = true; ARN.draws++; return o; }   /* (1909) the LATTICE's faded sections: the same surface, only the cells the opaque pass dropped, blended last */
function arnFadeOcc(c, P) { const now = performance.now(), dt = Math.min(.1, (now - (ARNFADE.lt || now)) / 1000); ARNFADE.lt = now; ARNFADE.on = ARNFADE.mode !== 'OFF';
  let occ = false; if (ARNFADE.mode === 'LATTICE' && P) { const bx = P.pos.x, by = P.pos.y + 1, bz = P.pos.z; for (let i = 1; i < 18 && !occ; i++) { const t = i / 20; if (arnSDF(c.x + (bx - c.x) * t, c.y + (by - c.y) * t, c.z + (bz - c.z) * t) > .05) occ = true; } }
  ARNFADE.occ = occ; ARNFADE.k = occ ? Math.min(1, ARNFADE.k + dt / .2) : Math.max(0, ARNFADE.k - dt / .2); const e = ARNFADE.k * ARNFADE.k * (3 - 2 * ARNFADE.k);
  ARNU.uFdM.value = ARNFADE.mode === 'LATTICE' ? 2 : 1; ARNU.uFdK.value = e; ARNU.uFdRL.value = ARNFADE.latR; }
function arnFadeSet(c, P) { arnFadeOcc(c, P); const rl = arnRL(); ARNU.uFdOn.value = ARNFADE.on ? 1 : 0; ARNU.uFdR.value = rl ? ARNFADE.rRL : ARNFADE.r;   /* (1858) RL 3.6 -> 1.5: the window was wider than her by metres, so the ramp BESIDE her (hiding nothing) was cut to sky */ ARNU.uFdL.value = rl ? .485 : .44; ARNU.uFdA.value.copy(c); ARNU.uFdB.value.set(P.pos.x, P.pos.y + 1, P.pos.z); ARNU.uFdY.value = P.pos.y + .35; }
function bcamOwn() { return !!(BCAM.on && ARN && ARN.on && ARN.built && !selecting); }
/* (Colin, build 1621: "the right stick must not move the ball cam at all") the ball cam OWNS the view's yaw: its own heading (BCAM.yaw) eased onto her -> ball
   (held while the ball is right over her), written to camYaw each frame BEFORE camF -- so any stick / drag / mouse write to camYaw or the pitch is undone; the
   turn input is zeroed and TPS's pitch is pinned to what it was when the ball cam took over */
function bcamYaw(P, dt) { if (BCAM.yaw == null) BCAM.yaw = camYaw; if (BCAM.p0 == null) BCAM.p0 = TPS.pitch; TPS.pitch = BCAM.p0; input.turn = 0;
  const b = ARN.pos, dx = b.x - P.pos.x, dz = b.z - P.pos.z;
  if (Math.hypot(dx, dz) > 2.5 && ARN.goalT <= 0) { let d = Math.atan2(dx, dz) - BCAM.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); BCAM.yaw += d * (1 - Math.exp(-BCAM.yawRate * dt)); }
  camYaw = BCAM.yaw; }
/* the POSITION (Rocket League framing): behind her on the ball -> her line, BCAM.dist back + BCAM.hgt up (landscape scaled like the main rig), the offset eased in
   HER frame (no lag at speed), blended by BCAM.k; the bowl clamp runs after (10) */
function bcamPos(c, P, dt) { if (!bcamOwn() && BCAM.k < .002) { BCAM.yaw = null; BCAM.p0 = null; BCAM.off = null; return; } if (arnRL()) return;   /* (1669) RL: arnRLCam already sits on the ball cam's boom angle, exactly */
  const short = Math.min(innerWidth, innerHeight), tall = Math.max(innerWidth, innerHeight), z = innerHeight >= innerWidth ? 1 : (Math.tan(CAM.fov * Math.PI / 360) / Math.tan(camera.fov * Math.PI / 360)) * (short / tall);
  const y = BCAM.yaw != null ? BCAM.yaw : camYaw, d = BCAM.dist * z, tx = -Math.sin(y) * d, tz = -Math.cos(y) * d, ty = BCAM.hgt * z;
  if (!BCAM.off) BCAM.off = new THREE.Vector3(c.x - P.pos.x, c.y - P.pos.y, c.z - P.pos.z); const o = BCAM.off, a = 1 - Math.exp(-BCAM.posRate * dt);
  o.x += (tx - o.x) * a; o.y += (ty - o.y) * a; o.z += (tz - o.z) * a;
  c.lerp(_bArS.set(P.pos.x + o.x, P.pos.y + o.y, P.pos.z + o.z), BCAM.k); }
/* the LOOK: her head low-centre (BCAM.her of the half-height under the middle), pitched up as far as the ball needs (its elevation kept under BCAM.ballTop of the
   half-height) but never so far she leaves the bottom (BCAM.herMin) -- angles from the camera's real position + fov, eased */
function bcamLook(L, P, dt) { if (!ARN || !ARN.on || !ARN.built || selecting) { BCAM.k = 0; return; }
  BCAM.k = damp(BCAM.k, BCAM.on ? 1 : 0, BCAM.rate, dt); if (BCAM.k < .002) { BCAM.k = BCAM.on ? BCAM.k : 0; if (!BCAM.on) return; }
  if (arnRL()) { const b = ARN.pos; if (!BCAM.aim) BCAM.aim = b.clone(); BCAM.aim.lerp(b, 1 - Math.exp(-10 * dt)); L.lerp(BCAM.aim, BCAM.k); return; }   /* (1661 RL) the same boom, AIMED: the ball centred, beyond her */
  const C = camera.position, hv = camera.fov * Math.PI / 360, b = ARN.pos, y = camYaw, fx = Math.sin(y), fz = Math.cos(y);
  const el = (px, py, pz) => { const f = (px - C.x) * fx + (pz - C.z) * fz; return Math.atan2(py - C.y, Math.max(.5, f)); };
  const eH = el(P.pos.x, P.pos.y + 1.1, P.pos.z); let pc = eH + BCAM.her * hv;
  if (((b.x - C.x) * fx + (b.z - C.z) * fz) > 1) pc = Math.max(pc, el(b.x, b.y, b.z) - BCAM.ballTop * hv);
  pc = Math.min(pc, eH + BCAM.herMin * hv);
  if (BCAM.pc == null || BCAM.k < .01) BCAM.pc = pc; BCAM.pc += (pc - BCAM.pc) * (1 - Math.exp(-8 * dt));
  const cp = Math.cos(BCAM.pc); BCAM.look.set(C.x + fx * cp * 12, C.y + Math.sin(BCAM.pc) * 12, C.z + fz * cp * 12);
  L.lerp(BCAM.look, BCAM.k); }
function bcamSet(on) { BCAM.on = on; try { localStorage.setItem('santa.ballcam', on ? '1' : '0'); } catch (e) {} if (BCAM.btn) { BCAM.btn.textContent = on ? 'BALL CAM' : 'NORMAL CAM'; BCAM.btn.classList.toggle('on', on); } }
arnLater(() => { if (!ARN.on) return; const b = document.createElement('button'); b.id = 'ballcam'; BCAM.btn = b;
  const st = document.createElement('style'); st.textContent = `#ballcam{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 46px);transform:translateX(-50%);z-index:30;font:800 11px/1 system-ui,sans-serif;letter-spacing:.12em;
    padding:8px 14px;border-radius:14px;border:1.5px solid rgba(95,240,255,.55);background:rgba(14,10,26,.72);color:#bfefff;pointer-events:auto;touch-action:none}
    #ballcam.on{border-color:#ff5ac0;color:#fff;background:rgba(60,12,48,.8);box-shadow:0 0 0 1px rgba(255,90,192,.35)}`; document.head.appendChild(st);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bcamSet(!BCAM.on); }); ['pointerup', 'touchstart', 'touchend', 'click'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation()));
  document.body.appendChild(b); bcamSet(BCAM.on);
  setInterval(() => { b.style.display = selecting ? 'none' : ''; }, 300); }, 0);
// (Colin, 1588: "the camera goes INTO THE WALL while riding"; on 1625: "the camera's inside the goal frame / the blocks") THE CAMERA SHELL: the bowl's open box
// alone (the goal tunnels count as SOLID for the camera unless she is in one), kept a margin inside, and a SPHERE-CAST from her head to the camera: the first
// surface on the way pulls it in front of the hit -- never through a wall, a goal structure or the pitch
function arnShell(x, y, z) { const c = ARN.c, r = ARN.rc, qx = Math.abs(x - c.x) - (ARN.ax - r), qy = Math.abs(y - ARN.H / 2) - (ARN.H / 2 - r), qz = Math.abs(z - c.z) - (ARN.az - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; }
const _wcA = new THREE.Vector3(), _wcD = new THREE.Vector3();
/* (1628, his frame: the camera inside the hazard-striped goal FRAME) the posts + crossbar (05y trim: .7 m boxes at the mouth) are solid for the camera too */
function arnCamSolid(x, y, z) { const c = ARN.c, px = Math.abs(x - c.x) - (ARN.ax - .1), pz = Math.abs(z - c.z), box = (dx, dy, dz, hx, hy, hz) => { const qx = Math.abs(dx) - hx, qy = Math.abs(dy) - hy, qz = Math.abs(dz) - hz; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0); };
  const post = box(px, y - ARN.gh / 2, pz - (ARN.gw + .35), .45, ARN.gh / 2 + .1, .45), bar = box(px, y - (ARN.gh + .45), pz, .45, .55, ARN.gw + .8);
  return Math.max(arnShell(x, y, z), -Math.min(post, bar)); }
function arnCamCast(from, to, rad, sdf) { _wcD.copy(to).sub(from); const L = _wcD.length(); if (L < 1e-3) return false; _wcD.divideScalar(L); let t = 0, safe = 0;
  for (let i = 0; i < 48 && t < L; i++) { _wcA.copy(from).addScaledVector(_wcD, t); const d = -sdf(_wcA.x, _wcA.y, _wcA.z) - rad; if (d <= 0) { to.copy(from).addScaledVector(_wcD, Math.max(0, safe)); return true; } safe = t; t += Math.max(.15, d); }
  return false; }
/* (Colin on 1637, Rocket League: "the camera never goes outside the perimeter ... it needs more of an ease"; "when you go into a goal it just stays outside the goal")
   THE CLAMP: the target is kept WCAM.inset m inside the arena's open box (walls, curve, ceiling, floor; the goal tunnels + the goal frame SOLID, always) and
   sphere-cast from her (from the goal mouth when she is in a goal) -- and the CORRECTION is eased (a critically damped spring, ARN.cc), never snapped. A hard
   safety push only if the eased camera would sit inside a solid. Then the WALL FADE's line (camera -> her) for the shaders */
const _ycT = new THREE.Vector3(), _ycR = new THREE.Vector3(), _ycH = new THREE.Vector3();
function arnCamClamp(c, dt = 1 / 60) { if (!ARN || !ARN.on || !ARN.built) return; if (Math.abs(c.x - ARN.c.x) > ARN.ax + ARN.gd + 6 || Math.abs(c.z - ARN.c.z) > ARN.az + 6) return;
  const P = player, F = arnCamSolid, m = WCAM.inset + 1 * Math.max(P && P.wallK || 0, P && P.wallWant || 0); _ycR.copy(c); const t = _ycT.copy(c);
  const push = (v, mm) => { for (let i = 0; i < 4; i++) { const s0 = F(v.x, v.y, v.z); if (s0 < -mm) break; const e = .05, g = _rdN.set(F(v.x + e, v.y, v.z) - F(v.x - e, v.y, v.z), F(v.x, v.y + e, v.z) - F(v.x, v.y - e, v.z), F(v.x, v.y, v.z + e) - F(v.x, v.y, v.z - e)).normalize(); v.addScaledVector(g, -(s0 + mm)); } };
  push(t, m); if (t.y > ARN.H - WCAM.inset) t.y = ARN.H - WCAM.inset;
  if (P && WCAM.cast) { const h = _ycH.set(P.pos.x, P.pos.y + 1, P.pos.z); if (P.goalK > .5) h.copy(P.goalM); /* in a goal: from its mouth */
    for (let i = 0; i < 6 && F(h.x, h.y, h.z) > -.9; i++) { const e = .05, gx = F(h.x + e, h.y, h.z) - F(h.x - e, h.y, h.z), gy = F(h.x, h.y + e, h.z) - F(h.x, h.y - e, h.z), gz = F(h.x, h.y, h.z + e) - F(h.x, h.y, h.z - e), gl = Math.hypot(gx, gy, gz) || 1; h.x -= gx / gl * .35; h.y -= gy / gl * .35; h.z -= gz / gl * .35; }
    if (F(h.x, h.y, h.z) <= -.9 && arnCamCast(h, t, .5, F)) ARN.camHit = (ARN.camHit || 0) + 1; }
  /* the eased correction */ const cc = ARN.cc || (ARN.cc = new THREE.Vector3()), cv = ARN.ccv || (ARN.ccv = new THREE.Vector3()), w = WCAM.ease, h2 = Math.min(dt, .05);
  if (ARN.ccSeen && performance.now() - ARN.ccSeen > 500) { cc.set(0, 0, 0); cv.set(0, 0, 0); } ARN.ccSeen = performance.now();
  for (const k of ['x', 'y', 'z']) { const a = w * w * ((t[k] - _ycR[k]) - cc[k]) - 2 * w * cv[k]; cv[k] += a * h2; cc[k] += cv[k] * h2; }
  c.copy(_ycR).add(cc); if (F(c.x, c.y, c.z) > -.25) push(c, .5);   /* the safety: never inside a solid */
  if (c.y > ARN.H - .6) c.y = ARN.H - .6;
  arnFadeOcc(c, P); ARNU.uFdOn.value = ARNFADE.on && P ? 1 : 0; if (P) { ARNU.uFdA.value.copy(c); ARNU.uFdB.value.set(P.pos.x, P.pos.y + 1, P.pos.z); ARNU.uFdY.value = P.pos.y + .35; } }
/* IN A GOAL: the camera holds in FRONT of the goal mouth (out on the pitch, a little up), looking in at her -- eased in / out */
function arnGoalCam(c, P, dt) { if (!ARN || !ARN.on || !ARN.built) return; const inTun = Math.abs(P.pos.x - ARN.c.x) > ARN.ax - 1.2 && Math.abs(P.pos.z - ARN.c.z) < ARN.gw + .5 && P.pos.y < ARN.gh + 1;
  P.goalK = damp(P.goalK || 0, inTun ? 1 : 0, inTun ? 4 : 2.5, dt); if (P.goalK < .002) return; const s = Math.sign(P.pos.x - ARN.c.x) || 1;
  P.goalM = (P.goalM || new THREE.Vector3()).set(ARN.c.x + s * (ARN.ax - 8), 3.4, ARN.c.z + Math.max(-ARN.gw + 1, Math.min(ARN.gw - 1, P.pos.z - ARN.c.z))); c.lerp(P.goalM, P.goalK); }
// THE WALL CAMERA (Colin on 1625: "ZOOM OUT on the wall ... looking along the play area, never straight at the wall face. Think Rocket League"): while she rides a
// steep surface (or just left one, in the air near it), the camera stands OUT over the pitch (WCAM.out off the wall), BEHIND her along the wall (WCAM.back, the side
// the view already faces, latched) and above her, looking at her and a little ahead ALONG the wall -- the wall on one side of the frame, the pitch + its horizon on
// the other. Blended in / out by steepness, then the shell clamp + sphere-cast (10). The ball cam keeps priority.
var WCAM = { inset: 1.5, ease: 7, ceilBack: 6, ceilDown: 6.5, out: 5.5, back: 8, up: 1.3, ahead: 4, inward: .8, lookY: .3, cast: true, side: 1 };   /* (1628) more ALONG the wall: the view ~21 deg off the wall plane (was 37), pitched a little down onto the pitch */
function arnWallCam(c, P, dt) { if (!ARN || !ARN.on || !ARN.built) return; const T = RIDE.tq, on = (P.ride || (P.sk && P.sk.gnd)) && T; const N = _rdN.set(0, 1, 0); if (on) N.applyQuaternion(T);
  if (on && N.y < .75) P.wallOffT = 0; else P.wallOffT = (P.wallOffT ?? 99) + dt;
  /* (1620) the air hold: only within 1.5 s of leaving a steep wall, with a WALL (not the floor) the nearest surface */
  const airWall = !on && P.wallN && !P.grounded && P.wallOffT < 1.5 && P.pos.y > 2.5 && arnSDF(P.pos.x, P.pos.y, P.pos.z) > -4 && Math.abs(arnGrad(P.pos.x, P.pos.y, P.pos.z).y) < .6;
  const want = on ? Math.min(1, Math.max(0, (.75 - N.y) / .45)) : airWall ? 1 : 0, bc = typeof BCAM !== 'undefined' ? BCAM.k : 0; P.wallWant = damp(P.wallWant || 0, want, 3, dt); P.wallK = damp(P.wallK || 0, want * (1 - bc), want > (P.wallK || 0) ? 3.5 : 2.2, dt);
  if (P.wallK < .002) { P.wallLook = null; return; } if (on) { P.wallN = (P.wallN || new THREE.Vector3()).copy(N); }
  const n = P.wallN || N; let nx = n.x, nz = n.z; const nl = Math.hypot(nx, nz); if (nl < .2) { nx = -camF.x; nz = -camF.z; } else { nx /= nl; nz /= nl; }
  const tx = -nz, tz = nx, dc = camF.x * tx + camF.z * tz; if (Math.abs(dc) > .3) WCAM.side = Math.sign(dc); const dx = tx * WCAM.side, dz = tz * WCAM.side;   /* along the wall, the way the view faces */
  const ceil = n.y < -.5;   /* (1647) on the CEILING (upside down): the camera hangs BELOW her and behind along the view, looking up at her (the clamp keeps it 1.5 m under the lid) */
  const t = ceil ? _rdT.set(P.pos.x - camF.x * WCAM.ceilBack, P.pos.y - WCAM.ceilDown, P.pos.z - camF.z * WCAM.ceilBack) : _rdT.set(P.pos.x + nx * WCAM.out - dx * WCAM.back, P.pos.y + WCAM.up, P.pos.z + nz * WCAM.out - dz * WCAM.back);
  if (!P.wallCP) P.wallCP = t.clone(); P.wallCP.lerp(t, 1 - Math.exp(-6 * dt)); c.lerp(P.wallCP, P.wallK);
  P.wallLook = (P.wallLook || new THREE.Vector3()); if (ceil) P.wallLook.set(P.pos.x + camF.x * 2, P.pos.y - .8, P.pos.z + camF.z * 2); else P.wallLook.set(P.pos.x + dx * WCAM.ahead + nx * WCAM.inward, P.pos.y + WCAM.lookY, P.pos.z + dz * WCAM.ahead + nz * WCAM.inward); }
function arnWallLook(L, P) { if (P.wallK > .002 && P.wallLook) L.lerp(P.wallLook, P.wallK); if (P.goalK > .002) L.lerp(_rdO.set(P.pos.x, P.pos.y + .9, P.pos.z), P.goalK); }
arnLater(() => { if (!ARN.on || typeof perfStep !== 'function') return; perfStep('WALL CAM: OUT FROM THE WALL (m)', () => WCAM.out, v => { WCAM.out = v; }, .5, 2, 14, v => (+v).toFixed(1));
  perfStep('WALL CAM: BACK ALONG THE WALL (m)', () => WCAM.back, v => { WCAM.back = v; }, .5, 0, 12, v => (+v).toFixed(1));
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'ARENA CAM STYLE: ' + (ARNCAM.style === 'RL' ? 'RL (fixed boom, world-up, walls fade)' : 'INSIDE (1646: kept inside, off the walls)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARNCAM.style = ARNCAM.style === 'RL' ? 'INSIDE' : 'RL'; try { localStorage.setItem('santa.arncam', ARNCAM.style); } catch (er) {} l(); }); perfRow('CAMERA', b); }
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'ARENA CEILING: ' + (ARNCEIL.on ? 'ON (ride it upside down above ' + ARNCEIL.minV + ' m/s)' : 'OFF (open top)') + ' -- reloads'; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARNCEIL.on = !ARNCEIL.on; try { localStorage.setItem('santa.arnceil', ARNCEIL.on ? '1' : '0'); } catch (er) {} location.reload(); }); perfRow('PLAYER & MOVES', b); }
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'ARENA WALL SEE-THROUGH: ' + ({ LATTICE: 'LATTICE (the blocking wall sections fade to their grid)', PINHOLE: 'PINHOLE (1865: a round cut round her)', OFF: 'OFF' })[ARNFADE.mode]; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARNFADE.mode = ({ LATTICE: 'PINHOLE', PINHOLE: 'OFF', OFF: 'LATTICE' })[ARNFADE.mode]; ARNFADE.on = ARNFADE.mode !== 'OFF'; try { localStorage.setItem('santa.arnfade2', ARNFADE.mode); } catch (er) {} l(); }); perfRow('CAMERA', b); }
  if (typeof perfStep === 'function') perfStep('ARENA WALL FADE WINDOW (RL cam, m round her)', () => ARNFADE.rRL, v => { ARNFADE.rRL = Math.round(v * 10) / 10; try { localStorage.setItem('santa.arnfadeR', String(ARNFADE.rRL)); } catch (er) {} }, .1, .6, 4, v => (+v).toFixed(1) + ' m');
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'ARENA CAM SPHERE-CAST: ' + (WCAM.cast ? 'ON (never through a wall / goal)' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WCAM.cast = !WCAM.cast; l(); }); perfRow('CAMERA', b); } }, 0);
function arnPerf() { if (!ARN || !ARN.on) return ''; const P = player; return `<br>ARENA: ${typeof BLADES !== 'undefined' && bladesOn() ? 'BLADES ' + (P.sk ? (P.sk.gnd ? 'rolling ' + P.vel.length().toFixed(1) + ' m/s' : 'air') : '-') + ' · boost ' + Math.round(BOOST2.fuel) : 'WALL RIDE ' + (RIDE.on ? (P.ride ? 'riding ' + P.vel.length().toFixed(1) + ' m/s' : RIDE.why || '-') : 'OFF')}`; }
// ---- debug + perf
setTimeout(() => { if (window.JAX) window.JAX.arena = { camYaw: y => { if (y != null) camYaw = y; return camYaw; } /* (1695, debug: aim the camera for frames) */, ARNCAM: () => ARNCAM, ARNSTAD: () => ARNSTAD, ARN, sdf: (x, y, z) => arnSDF(x, y, z), shell: (x, y, z) => arnShell(x, y, z), tq: () => RIDE.tq, WCAM, BCAM, goal: s => arnGoal(s), goals: () => ARN.GOALS, goalIn: arnGoalIn, kick: (x, y, z) => arnKick(new THREE.Vector3(x, y, z), true), blast: (x, y, z, R = 3) => arnBlast(new THREE.Vector3(x, y, z), R, 1),
  place: (x, y, z, vx = 0, vy = 0, vz = 0) => { ARN.pos.set(x, y, z); ARN.prev.copy(ARN.pos); ARN.vel.set(vx, vy, vz); ARN.goalT = 0; if (ARN.ball) ARN.ball.visible = true; },
  rocket: (x, y, z, dx, dy, dz) => fireRocket(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, dy, dz).normalize()),
  brk: (x, z, r = 3) => abkBreak(new THREE.Vector3(ARN.c.x + x, 0, ARN.c.z + z), r), cube: S => abkResize(S), lampGap: () => { if (typeof HLAMPS === 'undefined' || !model) return null; root.updateMatrixWorld(true); let hb = null; model.traverse(o => { if (!hb && o.isBone && /Head$/.test(o.name)) hb = o; }); const h = hb.getWorldPosition(new THREE.Vector3()); return HLAMPS.filter(g => g.visible).map(g => +g.position.distanceTo(h).toFixed(2)); }, camS: () => +arnSDF(camera.position.x, camera.position.y, camera.position.z).toFixed(2), rideWhy: () => RIDE.why, bcam: on => bcamSet(on), sim: (n = 120, dt = 1 / 60) => { const tr = []; for (let i = 0; i < n; i++) { arnTick(dt); tr.push([+(ARN.pos.x - ARN.c.x).toFixed(2), +ARN.pos.y.toFixed(2), +(ARN.pos.z - ARN.c.z).toFixed(2), +ARN.vel.length().toFixed(1), ARN.score.join(':')]); } return tr; }, abk: ABK, stat: () => ({ holes: ABK.holes, broke: ABK.broke, rebuilt: ABK.rebuilt, draws: ARN.draws, tris: Math.round(ARN.tris), hits: ARN.hits, score: ARN.score.join(':'), ball: ARN.pos.toArray().map(q => +q.toFixed(2)), v: +ARN.vel.length().toFixed(2) }) }; }, 0);

// AIM AT BALL (his, in the arena: "your gun doesn't target the ball ... there's no auto aim up and down"): the ball joins the AIM TARGET REGISTRY (09
// aimRegister) as a tier-2 OBJECTIVE -- never an enemy (no kill count, never over a real enemy, no dual split) -- at the full assist range (opt.far: the
// pitch is 72 x 44 m), only while the arena is on and the ball in play. The house rule: it lends the shot its PITCH only, never her heading -- its aim
// point is the ball's centre slid sideways onto her own heading line while that line still crosses the ball (|lateral| < .85 R, R read live: the arena
// resizes it), so the vertical assist and the air assist (ACF, LOCK-IN in the air) pitch onto it and the yaw stays hers. Perf: AIM AT BALL: ON / OFF.
var ARNAIM = { on: (() => { try { return localStorage.getItem('santa.arnaim') !== '0'; } catch (e) { return true; } })() };
/* BALL AIM LEAD (his: "if the ball is going at any velocity the bullets go behind it rather than using a predictive shot"): the aim point is where the ball
   WILL be when the shot gets there -- its velocity + its own gravity / drag / floor bounce (arnTick's numbers, stepped at 1/60), the flight time from the
   current gun's projectile speed (GUNS[w].speed; the rocket RKT2.v; the seekers their mean), iterated 3x. The vertical assist pitches onto that point. And
   while her heading line crosses the ball (now or where it will be), the shot is turned onto the intercept point (arnLeadDir, 09 aimPri) -- the one place a
   shot is turned sideways, only for the ball, only while she is already on it. Perf: BALL AIM LEAD ON / OFF. */
var ARNLEAD = { on: (() => { try { return localStorage.getItem('santa.arnlead') !== '0'; } catch (e) { return true; } })(), p: new THREE.Vector3(), v: new THREE.Vector3(), fr: -1, cross: false, t: 0 };
function arnShotSpeed() { const w = typeof weapon === 'function' ? weapon() : 'pistol'; if (w === 'rpg') return typeof RKT2 !== 'undefined' ? RKT2.v : 26; if (w === 'homing' && typeof HOMING !== 'undefined') return (HOMING.v0 + HOMING.vMax) / 2;
  const G = typeof GUNS !== 'undefined' && GUNS[w]; return ((G && G.speed) || 70) * (typeof BSPD !== 'undefined' ? BSPD.mult : 1); } /* x BULLET SPEED (09 BSPD: the rounds fly at speed x mult) */
function arnPredict(t, out) { const h = 1 / 60, p = out.copy(ARN.pos), v = ARNLEAD.v.copy(ARN.vel), dr = Math.pow(ARN.drag, h); for (let s = 0; s < t; s += h) { v.y -= ARN.grav * h; v.multiplyScalar(dr); p.addScaledVector(v, h); if (p.y < ARN.R) { p.y = ARN.R; if (v.y < 0) v.y = -v.y * ARN.rest; } } return p; }
function arnLead() { const fr = typeof renderer !== 'undefined' && renderer.info ? renderer.info.render.frame : clock; if (ARNLEAD.fr === fr) return ARNLEAD.p; ARNLEAD.fr = fr;
  const P = player, sp = arnShotSpeed(), ex = P.pos.x, ey = P.pos.y + 1.4, ez = P.pos.z; let t = Math.hypot(ARN.pos.x - ex, ARN.pos.y - ey, ARN.pos.z - ez) / sp;
  for (let i = 0; i < 3; i++) { t = Math.min(1.5, t); arnPredict(t, ARNLEAD.p); t = Math.hypot(ARNLEAD.p.x - ex, ARNLEAD.p.y - ey, ARNLEAD.p.z - ez) / sp; } ARNLEAD.t = t; return ARNLEAD.p; }
function arnAimPt() { const P = player, R = ARN.R; if (!P) return ARN.pos.clone(); const b = ARNLEAD.on ? arnLead() : ARN.pos, p = b.clone(), sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  const lat = (b.x - P.pos.x) * cy - (b.z - P.pos.z) * sy, lat0 = (ARN.pos.x - P.pos.x) * cy - (ARN.pos.z - P.pos.z) * sy; ARNLEAD.cross = ARNLEAD.on && (Math.abs(lat) < R * .85 || Math.abs(lat0) < R * .85);
  if (Math.abs(lat) < R * .85 || (ARNLEAD.on && Math.abs(lat0) < R * .85)) { p.x -= lat * cy; p.z += lat * sy; } return p; }
function arnLeadDir(from, dir) { if (!ARNLEAD.on || !ARNLEAD.cross || !ARN.on || !ARN.built) return; dir.copy(ARNLEAD.p).sub(from).normalize(); }
arnLater(() => { if (typeof perfRow !== 'function' || !ARN.on) return; const b = document.createElement('button'), l = () => b.textContent = 'BALL AIM LEAD (predictive shot): ' + (ARNLEAD.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARNLEAD.on = !ARNLEAD.on; try { localStorage.setItem('santa.arnlead', ARNLEAD.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (window.JAX) window.JAX.ARNLEAD = ARNLEAD; }, 0);
setTimeout(() => { try { aimRegister(2, 'ball', add => { if (!ARNAIM.on || !ARN || !ARN.on || !ARN.built || ARN.goalT > 0 || !ARN.ball || !ARN.ball.visible) return; add(arnAimPt, ARN.R, null); }, { far: true }); } catch (e) {}
  if (window.JAX) { window.JAX.ARN = ARN; window.JAX.ARNAIM = ARNAIM; } }, 0);
arnLater(() => { /* (1646) its own boot hook: the aim registration above runs once */
  if (typeof perfRow === 'function' && ARN.on) { const b = document.createElement('button'), l = () => b.textContent = 'AIM AT BALL (vertical assist): ' + (ARNAIM.on ? 'ON' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARNAIM.on = !ARNAIM.on; try { localStorage.setItem('santa.arnaim', ARNAIM.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
});

// MELEE AT BALL (his: "the ball needs a little aim assist targeting with the melee, so if you're jumping in the air and swiping, trying to hit the ball, it
// connects. Like the aim assist you have with enemies"). The ONE MELEE AIM (09b melAim: the right-flick strike's pick, the lunge / air-lunge homing, both melee
// styles) takes the ball when no enemy is picked: reach measured to its SURFACE (MAIM's reach + MBALL.reach m), its heading cone widened by the ball's own
// angular radius, its velocity led like an enemy's. The pick is its centre at an enemy-like distance (to the surface + .5), so the lunge / the 3-D hop or
// dive ends at the ball and the swing meets it; the hit itself is arnMelee's (the swing's push + toward the ball). Not an enemy: no combo-stick, no kill. Perf: MELEE AT BALL, MELEE BALL REACH.
var MBALL = { on: true, reach: .6, mode: 'STRONG', widen: .35, spdW: .8 };   /* (1873) mode STRONG (default) / WEAK (= 1832) */
setTimeout(() => { if (window.JAX) { window.JAX.MBALL = MBALL; window.JAX.mballSet = on => { MBALL.on = !!on; }; } }, 0);
try { const o = JSON.parse(localStorage.getItem('santa.mball') || 'null'); if (o) { if (o.on != null) MBALL.on = !!o.on; if (o.reach >= 0 && o.reach <= 4) MBALL.reach = +o.reach; if (o.mode === 'WEAK' || o.mode === 'STRONG') MBALL.mode = o.mode; } } catch (e) {}
/* (1873, Colin: "doesn't really do a whole lot" -- flying fast past the ball on skates, swipe, miss) STRONG: the LEAD is RELATIVE -- where the ball will be minus
   where SHE will be when the swing lands (both velocities x the strike's real hit time tL), so the snap + the lunge aim at the meeting point, not the gap she has
   already flown past; the reach + the cone pass on either the present or the led picture (a ball she is closing on fast is not dropped); and the hit volume grows
   along a locked swing (arnMelee: + MBALL.widen + MBALL.spdW x her speed / 25). The lunge (09b) then pulls her the last metres sideways. WEAK = 1832. */
function arnMelAim(h, tL, R, cone) { if (!MBALL.on || !ARN || !ARN.on || !ARN.built || ARN.goalT > 0 || !ARN.ball || !ARN.ball.visible) return null;
  const P = player, st = MBALL.mode === 'STRONG', S = P.sk, pv = st ? (S && S.v ? S.v : P.vel) : null, b = ARN.pos, v = ARN.vel;
  const px = b.x + v.x * tL, py = b.y + clamp(v.y * tL, -2, 2), pz = b.z + v.z * tL, cx = P.pos.x + (pv ? pv.x * tL : 0), cy = P.pos.y + 1 + (pv ? clamp(pv.y * tL, -2, 2) : 0), cz = P.pos.z + (pv ? pv.z * tL : 0);
  const dx = px - cx, dy = py - cy, dz = pz - cz, dc = Math.hypot(dx, dz), d3 = Math.hypot(dc, dy), surf = d3 - ARN.R;
  const nx = b.x - P.pos.x, nz = b.z - P.pos.z, nc = Math.hypot(nx, nz), surfN = st ? Math.hypot(nc, b.y - P.pos.y - 1) - ARN.R : surf;
  if (Math.min(surf, surfN) > R + MBALL.reach || d3 < .05) return null;
  const offOf = (ax, az, c) => Math.max(0, Math.abs(Math.atan2(Math.sin(Math.atan2(ax, az) - h), Math.cos(Math.atan2(ax, az) - h))) - Math.asin(Math.min(1, ARN.R / Math.max(c, ARN.R))));
  const a = Math.atan2(dx, dz), off = st ? Math.min(offOf(dx, dz, dc), offOf(nx, nz, nc)) : offOf(dx, dz, dc); if (dc > ARN.R && off > cone) return null;
  const p = new THREE.Vector3(px, py, pz), d = Math.max(.3, dc - ARN.R + .9); /* (1815: +.5 left her limbs ~1.7 m from the centre) the centre; its distance as an enemy's of radius .5 standing at the surface: the lunge arrives where the swing meets it */
  MBALL.last = { surf: +surf.toFixed(2), off: +(off * 57.3).toFixed(0), lead: !!pv }; return { p, d, d3: Math.max(0, surf), dy, h: dc < .05 ? h : a, G: null, hero: false, ball: true }; }
arnLater(() => { if (typeof perfRow !== 'function' || !ARN.on) return; const sv = () => { try { localStorage.setItem('santa.mball', JSON.stringify({ on: MBALL.on, reach: MBALL.reach, mode: MBALL.mode })); } catch (e) {} };
  const b = document.createElement('button'), l = () => b.textContent = 'BALL MELEE ASSIST: ' + (!MBALL.on ? 'OFF' : MBALL.mode === 'STRONG' ? 'STRONG (default: leads both velocities, a wider hit at speed)' : 'WEAK (1832: the ball\'s own lead only)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!MBALL.on) { MBALL.on = true; MBALL.mode = 'STRONG'; } else if (MBALL.mode === 'STRONG') MBALL.mode = 'WEAK'; else MBALL.on = false; sv(); l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('BALL MELEE SNAP DISTANCE (m past the enemy reach, to its surface)', () => MBALL.reach, x => { MBALL.reach = x; sv(); }, .1, 0, 4, x => '+' + (+x).toFixed(1) + ' m');
  if (window.JAX) window.JAX.MBALL = MBALL; }, 0);
arnLater(() => { if (typeof perfRow !== 'function' || !ARN.on) return; const b = document.createElement('button');
  BSHOT.lbl = () => b.textContent = 'BALL SHOT PUSH: ' + ({ NUDGE: 'NUDGE (bullets tap it, explosives shove it)', STRONG: 'STRONG (bullets shove it too)', OFF: 'OFF (shots never move it)' })[BSHOT.mode] + (BSHOT.last ? ' | last ' + BSHOT.kind + ' ' + BSHOT.last.toFixed(1) + ' m/s' : ''); BSHOT.lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BSHOT.mode = ({ NUDGE: 'STRONG', STRONG: 'OFF', OFF: 'NUDGE' })[BSHOT.mode]; try { localStorage.setItem('santa.bshot', BSHOT.mode); } catch (er) {} BSHOT.lbl(); }); perfRow('PLAYER & MOVES', b);
  if (window.JAX) { window.JAX.BSHOT = BSHOT; BSHOT.t = { shot: dmg => arnShot(ARN.pos.clone(), new THREE.Vector3(1, 0, 0), dmg), boom: dx => explode(ARN.pos.clone().add(new THREE.Vector3(-dx, 0, 0)), 2.3, 1) }; } }, 0);   /* (debug: the headless push check) */
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'ARENA AIR CAM: ' + ({ YAW: 'YAW ONLY (in the air it follows only her stick turns; flips never move it)', FIXED: 'FIXED (the camera keeps its own yaw; only the right stick turns it)', FREE: 'FREE (the right stick everywhere)' })[ARNCAM.air]; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARNCAM.air = ({ FIXED: 'YAW', YAW: 'FREE', FREE: 'FIXED' })[ARNCAM.air] || 'YAW'; try { localStorage.setItem('santa.arnaircam3', ARNCAM.air); } catch (er) {} l(); }); perfRow('CAMERA', b); }, 0);
// ---- (1695) THE STADIUM LOOK (ARNSTAD; his: "parts of the walls of the arena are like a mesh and you can see through it, with cool stuff far off in the background"):
// procedural, no new files, ~9 draws: a faint GLASS skin on the lattice band + the ceiling (the frame itself is the bowl shader's), stepped upper TIERS on all four
// sides with a CROWD (instanced silhouettes, team-tinted, phone lights blinking, a little bob), stadium light MASTS + their beams, three slow floating RINGS, a giant
// ROBOT HEAD past the +x end, three layered far SKYLINE bands (parallax by distance), and sky-traffic SHIPS orbiting. Every camera angle through the lattice has
// something behind it. Its own clock: ARNSTAD.uT (arnLook). Fog-free far layers carry their own haze.
function arnStadium(G) { const c = ARN.c, ax = ARN.ax, az = ARN.az, r = ARN.rc, H = ARN.H, T = 3, y0 = ARNSTAD.y0, U = ARNSTAD.uT, add = (m, tris) => { m.userData.noLook = true; m.frustumCulled = false; G.add(m); ARNSTAD.draws++; ARNSTAD.tris += tris; ARN.draws++; ARN.tris += tris; return m; };
  // GLASS: the straight wall bays of the lattice band + the ceiling lid (the curved corners stay open frame)
  { const L = [], ix = ax - r, iz = az - r, hb = H - r - y0, ym = (y0 + H - r) / 2;
    for (const s of [-1, 1]) { const a = new THREE.PlaneGeometry(2 * iz, hb); a.rotateY(Math.PI / 2); a.translate(c.x + s * (ax - .03), ym, c.z); L.push(a); const b = new THREE.PlaneGeometry(2 * ix, hb); b.translate(c.x, ym, c.z + s * (az - .03)); L.push(b); }
    const lid = new THREE.PlaneGeometry(2 * ix, 2 * iz); lid.rotateX(Math.PI / 2); lid.translate(c.x, H - .03, c.z); L.push(lid);
    const g = mergeGeometries(L); L.forEach(q => q.dispose());
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: U }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: 'varying vec3 vW, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT; varying vec3 vW, vN;
        void main() { vec3 v = normalize(cameraPosition - vW); float fr = pow(1. - abs(dot(v, normalize(vN))), 2.); float scan = .5 + .5 * sin(vW.y * 3. - uT * 1.4);
          gl_FragColor = vec4(vec3(.35, .85, 1.1) * (.35 + .4 * fr) + vec3(1., .3, .8) * .05 * scan, .05 + .2 * fr + .02 * scan); }` }));
    m.renderOrder = 5; add(m, 10); }
  // (1744, Colin: "this weird low-poly box crowd behind the lattice ... get rid of that") the TIERS + the CROWD are gone (not built: no draws, no buffers) --
  // the view through the glass goes straight out to the masts, beams, rings, the robot head, the skyline bands and the ships.
  // MASTS + their light heads + BEAMS (beams: one additive mesh), the heads into the glow mesh below
  const glow = [], masts = [], beams = [];
  for (const sx of [-.55, .55]) for (const sz of [-1, 1]) { const px = c.x + sx * ax * 2, pz = c.z + sz * (az + 30), top = 46;
    masts.push([px, top / 2, pz, 0, 0, 0, 1.4, top, 1.4, 0x34313f]); masts.push([px, top + 1, pz, 0, Math.atan2(c.x - px, c.z - pz), 0, 9, 3.4, 1.2, 0x2a2733]);
    arnGlow(glow, 0xfff4dc, px, top + 1, pz + (c.z - pz) * .02, 8, 2.6, .25, 0, Math.atan2(c.x - px, c.z - pz), 0, 3.4);
    const len = Math.hypot(c.x - px, c.z - pz, top) * .9, cg = new THREE.CylinderGeometry(.8, 7, len, 12, 1, true); cg.translate(0, -len / 2, 0);
    const dir = new THREE.Vector3(c.x - px, -top + 2, c.z - pz).normalize(); cg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir)); cg.translate(px, top, pz); beams.push(cg); }
  add(arnInst(cbox(1, 1, 1, .05), arnPatch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6, metalness: .35 })), masts), 12 * masts.length); ARN.draws--; ARN.tris -= 12 * masts.length;
  { const g = mergeGeometries(beams); beams.forEach(q => q.dispose()); add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'varying float vY; varying vec3 vW; void main() { vY = uv.y; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uT; varying float vY; varying vec3 vW; void main() { float a = pow(vY, 1.6) * .07 * (.85 + .15 * sin(uT * 3. + vW.y)); gl_FragColor = vec4(vec3(1., .95, .85) * a, a); }' })), g.attributes.position.count / 3); }
  // ROBOT HEAD past the +x end (dark blocks + lit visor / eyes / ear lights, all in the glow mesh: one draw)
  { const hx = c.x + ax + 120, hz = c.z - 20, D = 0x1d1b26, M2 = 0x2a2836; const B = (x, y, z, sx, sy, sz, col, mul = 1) => arnGlow(glow, col, hx + x, y, hz + z, sx, sy, sz, 0, -.35, 0, mul);
    B(0, 30, 0, 26, 30, 28, D); B(0, 48, 0, 20, 8, 24, M2); B(0, 12, 0, 18, 8, 22, M2); B(-13.5, 32, 0, 3, 14, 14, M2); B(13.5, 32, 0, 3, 14, 14, M2);   /* skull, crown, jaw, ears */
    B(-13.2, 33, 0, 1, 10, 2, 0xff3ab0, 2.4); B(13.2, 33, 0, 1, 10, 2, 0xff3ab0, 2.4); B(-13.5, 31, 0, 1, 2, 18, 0x35e6ff, 2.2);   /* ear lights */
    B(-13.1, 33, -6, .6, 3.4, 6.5, 0x35e6ff, 2.8); B(-13.1, 33, 6, .6, 3.4, 6.5, 0x35e6ff, 2.8); B(-13.1, 26, 0, .6, 1.2, 14, 0xff3ab0, 2.2);   /* eyes + mouth slit (facing the arena) */
    B(0, 52.5, 0, 2, 4, 2, M2); B(0, 55, 0, .8, 2, .8, 0xff3ab0, 2.6); B(-6, 6, -6, 6, 10, 6, D); B(6, 6, 6, 6, 10, 6, D); }   /* antenna, neck */
  // FLOATING RINGS: three tori (one over the bowl, two far off), banded light running round them
  { const tg = new THREE.TorusGeometry(1, .022, 8, 96), im = new THREE.InstancedMesh(tg, new THREE.ShaderMaterial({ uniforms: { uT: U }, toneMapped: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uT; varying vec2 vU; void main() { float b = .5 + .5 * sin(vU.x * 62.83 * 6. - uT * 2.), k = step(.5, fract(vU.x * 24. + uT * .05)); vec3 c = mix(vec3(.12, .1, .18), mix(vec3(.2, 1., 1.3), vec3(1.4, .3, .9), k), .35 + .65 * b); gl_FragColor = vec4(c, 1.); }' }), 3);
    const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3();
    [[c.x, 64, c.z, 1.35, 0, .12, 78], [c.x - ax - 150, 58, c.z + 60, .4, .6, .3, 46], [c.x + 40, 70, c.z - az - 170, 1.1, .2, -.5, 58]].forEach(([x, y, z, rx, ry, rz, R], i) => { E.set(rx, ry, rz); im.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E), S1.set(R, R, R))); });
    add(im, tg.index.count / 3 * 3); }
  // the GLOW mesh (mast heads + the robot head): the arena glow's own material (vertex colours, unlit -- the same program)
  { const g = mergeGeometries(glow); glow.forEach(q => q.dispose()); add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })), g.attributes.position.count / 3); }
  // FAR SKYLINE: three open bands round the arena (r 230 / 330 / 460), building silhouettes from the angle (hashed widths + heights), lit windows, their own haze
  { const L = []; [[230, 70, 0], [330, 105, 1], [460, 150, 2]].forEach(([R, h, k]) => { const g = new THREE.CylinderGeometry(R, R, h, 96, 1, true); g.translate(c.x, h / 2 - 2, c.z);
      const n = g.attributes.position.count, a = new Float32Array(n).fill(k); g.setAttribute('aK', new THREE.BufferAttribute(a, 1)); L.push(g); });
    const g = mergeGeometries(L); L.forEach(q => q.dispose());
    add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: U, uC: { value: new THREE.Vector2(c.x, c.z) }, uNight: typeof MTNU !== 'undefined' ? MTNU.uNight : { value: 1 } }, side: THREE.BackSide, transparent: false, toneMapped: false, depthWrite: true,
      vertexShader: 'attribute float aK; varying vec2 vU; varying float vK; varying vec3 vW; void main() { vU = uv; vK = aK; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT, uNight; uniform vec2 uC; varying vec2 vU; varying float vK; varying vec3 vW;
        float hs(float n) { return fract(sin(n * 12.9898 + vK * 7.1) * 43758.5453); }
        void main() { float cols = 140. + vK * 60., u = vU.x * cols, id = floor(u), f = fract(u), w = .55 + .45 * hs(id);   /* a building per column, its width share */
          float hh = (.25 + .7 * pow(hs(id + 3.), 1.6)) * (1. - vK * .12); if (hs(id + 9.) > .9) hh = min(1., hh + .35);   /* a few towers */
          if (vU.y > hh || f > w) discard;
          vec3 base = mix(vec3(.05, .045, .08), vec3(.12, .1, .17), vK * .5); vec2 wq = vec2(f / w * (3. + floor(hs(id + 5.) * 4.)), vU.y * (40. + vK * 30.));
          float win = step(.35, fract(wq.x)) * step(.4, fract(wq.y)) * step(.55, hs(floor(wq.x) + floor(wq.y) * 13. + id * 7.)) * (.5 + .5 * uNight);
          vec3 wc = hs(id + 11.) > .5 ? vec3(.3, .9, 1.2) : vec3(1.2, .35, .9); float blink = step(.97, hs(id + floor(uT * .5)));
          float top = step(hh - .012, vU.y) * step(.75, hs(id + 13.)) * (.6 + .4 * sin(uT * 3. + id));
          vec3 col = base + wc * win * .55 + vec3(1., .2, .3) * top * 1.5 + wc * blink * .2;
          float haze = .25 + vK * .22; vec3 sky = mix(vec3(.25, .18, .38), vec3(.08, .06, .16), uNight); gl_FragColor = vec4(mix(col, sky, haze + (1. - vU.y) * .1), 1.); }` })), g.attributes.position.count / 3); }
  // SHIPS: sky traffic, small lit hulls orbiting at different heights + radii (all in the vertex shader: no CPU)
  { const hull = mergeGeometries([new THREE.BoxGeometry(3.6, .9, 1.4).toNonIndexed(), new THREE.BoxGeometry(1.2, .5, 3.4).translate(-.6, 0, 0).toNonIndexed()]), n = 14;
    const im = new THREE.InstancedMesh(hull, new THREE.ShaderMaterial({ uniforms: { uT: U, uC: { value: new THREE.Vector3(c.x, 0, c.z) } }, toneMapped: false,
      vertexShader: `attribute vec4 aO; uniform float uT; uniform vec3 uC; varying float vX, vO; void main() { float a = aO.x + uT * aO.w, R = aO.y; vec3 p = position * (1. + fract(aO.x * 3.) * .8);
          float yaw = -a - 1.5708 * sign(aO.w); vec3 q = vec3(p.x * cos(yaw) - p.z * sin(yaw), p.y, p.x * sin(yaw) + p.z * cos(yaw)); vX = position.x; vO = aO.x;
          vec3 w = uC + vec3(cos(a) * R, aO.z + sin(uT * .4 + aO.x * 5.) * 3., sin(a) * R) + q; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: 'uniform float uT; varying float vX, vO; void main() { vec3 c = vec3(.06, .055, .09); if (vX > 1.6) c = vec3(.4, 1.3, 1.6); if (vX < -1.6) c = vec3(1.6, .3, .9) * (.6 + .4 * step(.5, fract(uT * 1.5 + vO))); gl_FragColor = vec4(c, 1.); }' }), n);
    const ao = new Float32Array(n * 4); for (let i = 0; i < n; i++) ao.set([i / n * 6.283 + Math.random() * .4, 110 + (i % 4) * 30 + Math.random() * 20, 38 + (i % 5) * 9, (i % 2 ? 1 : -1) * (.03 + Math.random() * .03)], i * 4);
    hull.setAttribute('aO', new THREE.InstancedBufferAttribute(ao, 4)); add(im, hull.attributes.position.count / 3 * n); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const w = document.createElement('button'); w.textContent = 'ARENA WALLS: ' + (ARNSTAD.glass ? 'GLASS (ramp + lip opaque, hex lattice above, reload)' : 'SOLID (the 1695 walls, reload)');
  w.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARNSTAD.glass = !ARNSTAD.glass; try { localStorage.setItem('santa.arnwalls', ARNSTAD.glass ? 'GLASS' : 'SOLID'); } catch (er) {} w.textContent = 'ARENA WALLS: ' + (ARNSTAD.glass ? 'GLASS -- reload' : 'SOLID -- reload'); }); perfRow('LOOK', w); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const w = document.createElement('button'); const t = () => 'ARENA WALL GRID: ' + (ARNSTAD.grid === 'SQUARE' ? 'SQUARE (impact ripples)' : 'HEX') + ' -- reload'; w.textContent = t();
  w.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARNSTAD.grid = ARNSTAD.grid === 'SQUARE' ? 'HEX' : 'SQUARE'; try { localStorage.setItem('santa.arngrid', ARNSTAD.grid); } catch (er) {} w.textContent = t(); }); perfRow('LOOK', w); }, 0);
setTimeout(() => { if (window.JAX) { window.JAX.ARNRIP = ARNRIP; window.JAX.arnRip = arnRip; } }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'ARENA LOOK: ' + (ARNSTAD.on ? 'STADIUM (lattice + crowd + backdrop)' : 'PLAIN') + ' -- next load';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARNSTAD.on = !ARNSTAD.on; try { localStorage.setItem('santa.arnlook', ARNSTAD.on ? 'STADIUM' : 'PLAIN'); } catch (er) {} b.textContent = 'ARENA LOOK: ' + (ARNSTAD.on ? 'STADIUM' : 'PLAIN') + ' -- next load'; }); perfRow('LOOK', b); }, 0);
