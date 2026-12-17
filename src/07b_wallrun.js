// ---------------------------------------------------------------- THE WALL RUN (his, build 256: "grab the wall run from KORAJIN... it's not in our
// game yet and it could be cool"). Built to Korajin's MOVE TABLE (the KORAJIN repo could not be attached to this worker, so the numbers, not its code):
//   * UP A FACE: jump at a wall with the stick pushed into it and she runs UP it. MOMENTUM-BASED: the lift comes from the speed she hits the face
//     with -- from a full run ~9.75 m up, off a double jump ~13.8 m, a walk-in barely lifts. The run ends when the push runs out (she drops off) or
//     the face ends (she carries on up over the lip).
//   * KICK-OFF: JUMP while on the face -- thrown out along its normal and up, the stick bends it; the double jump is still hers afterwards.
//   * CHAINS: kicking off one face into another <= WR.chainD m away starts a fresh run on it with full momentum -- unbounded between two close
//     faces (a chimney), while a single face can not be re-run until she lands. A wider gap arrives too late (WR.chainT) and gets no lift.
// It all runs in her LOCAL frame (P.pos / P.vel with +Y = local up, the same frame the controller and overlaps() use under the gravity field),
// so it works on the cube's faces exactly as on the flat world. Faces = block walls + STATIC boxes, found by probes beside her body.
// Inputs: nothing new -- the jump every device already has (touch tap / Space / pad A) + pushing into the wall. One switch: SETTINGS > WALL RUN.
const WR = { on: true,
  minIn: 2.6,      // (build 346: no longer a gate) the hit speed a run counts as MOMENTUM from; below it she still runs up, on mMin
  mMin: .35,       // (build 346, his: "if I don't have forward momentum it doesn't let me do a wall run up") a standstill / walk-in jump at a face
                   // still runs up it, as if hitting it at mMin of a full run (KORAJIN's rule: a walk-in climbs less, a sprint most): ~3.7 m vs ~9.7 m
  // THE HEIGHT: where her jump would have peaked (above the floor she left), stretched by kN, plus hRun -- both scaled by m = hit speed / RUN:
  // a full-speed single jump (natural peak 2.4 m) -> 2.4 * 1.69 + 5.7 = 9.75 m; a double jump (4.8 m) -> 13.8 m; a jog at 2.6 m/s -> ~3.8 m
  kN: 1.69, hRun: 5.9, cap: 16, /* (a node sim of this code: sprint 9.6-9.8 m, double jump 13.3-13.7 m, jog 3.8 m) */
  g: 11,           // gravity while running up (her legs carry her; ~.4 of the world's)
  endV: -1.5,      // falling faster than this the feet lose the face
  press: 1.2,      // m/s held into the face while on it (keeps contact)
  kick: 8.2, kickUp: 9.6, kickSteer: 3, // the kick-off: out along the normal, up, + the stick's sideways
  chainT: .5, chainD: 4.6, // a face reached within chainT s of a kick gets full momentum: the kick's carry is held for it, so 8.2 m/s * .5 s + her width = ~4.7 m
  gndT: .22,       // a run into the wall on the ground, then a jump within this, keeps the run's speed (the jump would otherwise start from 0)
  probe: .16, time: 0,
  // SIDEWAYS (step 2): hit or brush a face at a shallow angle, fast, and she runs ALONG it -- a pop up, light gravity for sideT s, then it
  // takes hold again; the stick pulled off / back, the face's end or sideMax s let her go. Kick-off keeps most of the run's speed along the
  // face, so two faces of a corridor zigzag. Shooting stays live: aiming / firing she faces her aim (the legs strafe) while the run carries her.
  // THE LIP POP (build 274; build 276 matched to KORAJIN's wrunCrest, read by the orchestrator): near the top of a run UP --
  //   RIGHT flick UP (touch R pad swipe up / pad X / F or right mouse) = the LIP POP: a FRONT FLIP up over the lip, nudged inward to land ~lipLand m
  //   past it, and it PRIMES THE SLAM -- the next strike in the air (right flick / F / pad X, or the swipe down) is the slam onto the top
  //   ("run up a chevron wall, lip pop, slam the guards on top"). If the top is out of reach the flick is the normal strike.
  //   A JUMP TAP at the lip (his, Korajin NOTES "TAP AT THE LIP") does the same pop when the stick is toward the wall or neutral;
  //   pulling away keeps the normal kick-off. The LEFT flick stays her normal flips / dodge.
  // REACH (Korajin's): the rise to the top <= vy^2 / 2a + lipGive, with a walkable top (her body fits on it) within lipPast m past the lip;
  // the pop = sqrt(2 g (rise + lipClear)).
  flickBoost: 5.5, /* (build 347) right flick UP with no top in reach: one extra kick up the face (m/s) */
  lipGive: 2.2, lipMax: 7, lipLate: .55 /* (build 513) KORAJIN's overT */, popBuf: .5 /* (build 513) a swipe this soon before the lip comes in reach still pops */, lipClear: .7, lipFwd: 5.85, lipLand: 1.5, lipPast: 1.2,
  // (build 407) matched to KORAJIN's wrunCrest / wrunCrestStep (tools/ref/korajin_wall/wrunCrest.js, its CRST table): the pop launches STRAIGHT UP
  // (sqrt(2 g (rise + clear)), x swipeK 1.35 for the right-stick SWIPE, x1 for the jump TAP), and only once she is above the top (+ .1) is she pushed
  // in at inward 4.5 (x swipeIn 1.3 on the swipe) until crestOver .55 m (+ her radius) past where she left the face; maxT 1.6 s; the swipe is up when
  // -dy > |dx| x .8 (its cone)
  // (build 408) SMOOTHNESS: every wall state change (start, perch, kick, lip, crest) opens a smoothT window in which the drawn body's yaw turns at most
  // yawMax rad/s, eased (yawRate) -- physics + aim stay exact, only the mesh glides round; a step / lip lift (moveAxis' step-up) is drawn as a visual
  // offset that decays at liftRate, so the mesh and the camera glide up it; the camera's spring layer is on through both.
  smoothT: .4, yawRate: 12, yawMax: 11, liftRate: 11,
  swipeK: 1.35, swipeIn: 1.3, crestIn: 4.5, popOut: 1.4, popOutT: .1, crestOver: .55, crestMaxT: 1.6, crestCone: .8,
  // (build 289, his: "jump off the side of a ledge, it goes, then SNAPS to the ground"): never a run on a face whose top is not above the floor she
  // last stood on (+floorClear) -- the ledge she just left; a sideways BRUSH needs the face beside her for brushT s, her not drifting off it
  // (awayV), and it never cuts a jump's rise (a rise above sidePop + riseKeep decays with the world's gravity, then the skim)
  floorClear: .3, brushT: .12, awayV: .6, riseKeep: 1.2,
  // PERCH + SLIDE (build 358, his: "if you stop running, the character PERCHES on the wall, you can SLIDE DOWN the wall, and then JUMP OUT away from
  // the wall"): a run up that runs out of rise, or the stick let go for clingLetGo s, CLINGS -- facing the face, held still for perchT s, then
  // slides down it, the slide's speed easing up to slideV (friction: dust + sparks off her feet and hand, a scrape). A jump while clinging =
  // the WALL JUMP out (the kick-off: along the face's normal + the stick's sideways), which chains into a facing wall like a kick off a run;
  // the stick pulled away from the face lets go; the face's end below her lets go; landing ends it.
  perchT: .8, slideV: 2.6, slideIn: 2.2, clingLetGo: .15, clingLean: .14,
  // THE PERCH POSE (build 359, his: "we never implemented the ANIMATION that goes with it, she's just standing upright on the wall"), KORAJIN's m1683
  // (tools/ref/korajin_wall): the perch FACES AWAY from the wall -- back to it, feet planted on the face behind / below her, knees bent forward, hands
  // back on it at her hips, a lean out. A code-driven two-bone IK pose on the Mixamo rig (no clip), eased in over perchInT. KORAJIN's WRUN numbers
  // (x her hip height): perchD .42 hips off the face, perchFoot -.18 the planted foot's height from the hips, perchKnee -.55 the other (lower) foot,
  // perchFwd .12 the knees' push forward, perchDrop .22 the crouch, perchLean .45 rad the chest out, perchW .2 the feet apart, perchHand .05 the hands'
  // height, perchHandW .55 the hands apart. (build 392: matched to KORAJIN's wrunSolve -- the LEFT foot planted on the wall at hips + perchFoot, the RIGHT
  // knee up with its foot under her, perchD + perchFwd out from the face at hips + perchKnee; Spine leaned -perchLean; elbows out to the sides.) The SLIDE sinks the same pose (slideDrop more crouch, the hands slideHand up the face, gripping).
  perchD: .42, perchFoot: -.18, perchKnee: -.55, perchFwd: .12, perchDrop: .22, perchLean: .45, perchW: .2, perchHand: .05, perchHandW: .55, perchInT: .15,
  slideDrop: .12, slideHand: .55, perchTurn: 12,
  hip: .95, poseUp: .75, poseSide: .6, poseRate: 9, poseIn: .3, /* (build 355) the wall-run pose: about the hips, ~43 deg back on a run up, ~34 deg off the face sideways */
  sideMin: 4.4, sideV: 7.6, sidePop: 3.6, sideG: 5.5, sideT: 1.0, sideMax: 1.7, sideEnd: -4, sideKeep: .85, sideKick: .75, bank: .42 };
try { if (localStorage.getItem('santa.wallrun') === '0') WR.on = false; } catch (e) {}
function wrSetOn(v) { WR.on = !!v; if (!v) player.wr = null; try { localStorage.setItem('santa.wallrun', v ? '1' : '0'); } catch (e) {} }
const _wrN = new THREE.Vector3(), WROV = [];
// is there a face on side -n of her (a solid in a thin slab beside her body, chest to head)? local frame
function wrFace(P, nx, nz, y0 = .55, y1 = HEIGHT - .1) {
  const p = P.pos, d = HALF + WR.probe, cx = p.x - nx * d, cz = p.z - nz * d, w = HALF * .7;
  const minx = nx ? Math.min(cx, p.x - nx * HALF) : cx - w, maxx = nx ? Math.max(cx, p.x - nx * HALF) : cx + w;
  const minz = nz ? Math.min(cz, p.z - nz * HALF) : cz - w, maxz = nz ? Math.max(cz, p.z - nz * HALF) : cz + w;
  overlaps(minx, p.y + y0, minz, maxx, p.y + y1, maxz, WROV); return WROV.length > 0; }
// which face she ran into: a stable id (axis, side, plane) so "the face she just left" can be told from another
const wrKey = (P, nx, nz) => nx ? 'x' + nx + ':' + Math.round((P.pos.x - nx * HALF) * 4) : 'z' + nz + ':' + Math.round((P.pos.z - nz * HALF) * 4);
// a face she can run on (its key + whether it is spent / reachable now); null = no
function wrOk(P, nx, nz) {
  if (P.gndY !== undefined) { const y0 = P.gndY + WR.floorClear - P.pos.y; if (!wrFace(P, nx, nz, y0, y0 + .3)) return null; } // its top is at / below the floor she left: the ledge itself
  const key = wrKey(P, nx, nz), chained = !!(P.wrKick && WR.time - P.wrKick.t < WR.chainT && P.wrKick.key !== key);
  if (key === P.wrUsed && !chained) return null; // that face is spent until she lands
  if (P.wrKick && !chained) return null; // kicked off and arrived too late (a gap wider than chainD): no lift until she lands
  return { key, chained }; }
// moveAxis hit a solid on `ax` while moving with velocity v (before it is zeroed) -- called from update's move step
function wrHit(ax, v, gnd) {
  const P = player; if (!WR.on || P.kd || P.slam || P.wrVault || Math.abs(v) < .05) return;
  const nx = ax === 'x' ? -Math.sign(v) : 0, nz = ax === 'z' ? -Math.sign(v) : 0, s = Math.abs(v), now = WR.time;
  if (!wrFace(P, nx, nz)) return; // a low lip / a barrel, not a face
  if (gnd) { const G = P.wrGnd, same = G && now - G.t < .1 && G.nx === nx && G.nz === nz; /* still pushing into the same wall: keep the FIRST impact's speed + time */
    P.wrGnd = same ? (G.t = now, G) : { nx, nz, s, t: now, t0: now }; return; }
  if (P.wr) return;
  const ok = wrOk(P, nx, nz); if (!ok) return; const { key, chained } = ok;
  // a shallow, fast hit runs ALONG the face
  const along = P.vel.x * nz - P.vel.z * nx; /* along the face's tangent (nz, -nx) */
  if (fwcLive(P, nx, nz) === 'slow') return;
  if (Math.abs(along) >= WR.sideMin && Math.abs(along) >= s * .8) { wrSide(P, nx, nz, key, Math.sign(along)); return; }
  // the stick must push into the face (or she is mid-chain, thrown at it)
  const fwc = fwcLive(P, nx, nz); if (fwc === 'slow') return; /* (941) the flip's catch window but too slow: just the flip */
  const into = -(wish.x * nx + wish.z * nz); if (into < .3 && !chained && !fwc) return; /* (941) a left-stick flip AT the wall is the intent too */
  let sIn = s; if (P.wrGnd && now - P.wrGnd.t0 < WR.gndT + P.air && P.wrGnd.nx === nx && P.wrGnd.nz === nz) sIn = Math.max(sIn, P.wrGnd.s);
  if (chained) sIn = Math.max(sIn, RUN);
  const m = Math.max(WR.mMin, Math.min(sIn / RUN, 1.1)), /* (build 346) never refused for lack of speed: the stick into the face is the intent */ ref = chained ? P.wrKick.y : (P.gndY ?? P.pos.y), above = Math.max(0, P.pos.y - ref);
  const peak = above + Math.max(0, P.vel.y) ** 2 / (2 * GRAV * gravMul(1)), want = Math.min(WR.cap, peak * (1 + (WR.kN - 1) * m) + WR.hRun * m * m);
  const vy = Math.max(P.vel.y, Math.sqrt(2 * WR.g * gravMul(1) * Math.max(.15, want - above)));
  P.wr = { kind: 'up', nx, nz, key, t: 0, h0: P.pos.y, want: ref + want }; wrBegin(P, key);
  P.vel.y = vy;
  sfxSet('whoosh', .3, 1.25, 1.4); }
// FLIP WALL CATCH (build 941, his: "I accidentally jumped away from [the building]. I reactively swipe my RIGHT thumb toward the building, which does a crazy kick
// through the building, when I was trying to nudge myself over and run up the wall ... If you INTENTIONALLY flip toward the wall, contact it, and have some
// momentum, she should go into a wall run"). The RIGHT stick's kick is untouched. A LEFT-stick air flip (the side roll / the up flick / the evade flip) whose
// direction has a wall-runnable face within FWC.reach m gets a small AIR-STEER burst toward it (FWC.nudge m/s; any drift AWAY from the wall cancelled first --
// a velocity change, never a teleport), and opens a catch window: the rest of the flip + FWC.grace s. A contact in it hooks straight into the wall run through
// wrHit's own path (the stick-into-the-wall test is waived): ALONG the face if she meets it moving along it, UP it otherwise (her rise kept); slower than
// FWC.minV (into the face, along it or up) = the plain flip, nothing else changes. Perf PLAYER & MOVES: FLIP WALL CATCH, NUDGE, GRACE, MIN SPEED.
const FWC = { on: true, reach: 2.6, nudge: 4, grace: .35, minV: 3 };
try { const o = JSON.parse(localStorage.getItem('santa.fwc') || 'null'); if (o) { FWC.on = o.on !== false; for (const k of ['nudge', 'grace', 'minV']) if (typeof o[k] === 'number') FWC[k] = o[k]; } } catch (e) {}
function fwcSave() { try { localStorage.setItem('santa.fwc', JSON.stringify({ on: FWC.on, nudge: FWC.nudge, grace: FWC.grace, minV: FWC.minV })); } catch (e) {} }
const _fwcP = new THREE.Vector3();
function fwcFlick(P, d) { if (!FWC.on || !WR.on || P.grounded || P.wr || P.kd || P.slam || !d || d.lengthSq() < .01) return;
  const dx = d.x, dz = d.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; let hit = -1;
  for (let t = .3; t <= FWC.reach; t += .15) { let solid = 0; for (const h of [.8, 1.4]) if (wSolid(_fwcP.set(P.pos.x + ux * t, P.pos.y + h, P.pos.z + uz * t))) solid++; if (solid === 2) { hit = t; break; } }
  if (hit < 0) return; /* no wall that way: the plain flip */
  const vd = P.vel.x * ux + P.vel.z * uz; if (vd < 0) { P.vel.x -= ux * vd; P.vel.z -= uz * vd; } /* drifting away from it: that part cancelled */
  P.vel.x += ux * FWC.nudge; P.vel.z += uz * FWC.nudge; P.fwc = { ux, uz, end: null, t0: WR.time }; if (P.evadeDir) P.evadeDir.set(ux, 0, uz); }
/* null = no window; true = in it and fast enough; 'slow' = in it, too slow (the plain flip) */
function fwcLive(P, nx, nz) { const F = P.fwc; if (!F || !FWC.on) return null; if (P.grounded || P.wr) { P.fwc = null; return null; }
  if (!P.aflip && F.end == null) F.end = WR.time + FWC.grace; if (F.end != null && WR.time > F.end) { P.fwc = null; return null; }
  if (F.ux * -nx + F.uz * -nz < .35) return null; /* a different face than the one she flipped at */
  const along = Math.abs(P.vel.x * nz - P.vel.z * nx), into = Math.abs(P.vel.x * nx + P.vel.z * nz), v = Math.max(along, into, P.vel.y, FWC.nudge * .9);
  return v >= FWC.minV ? true : 'slow'; }
setTimeout(() => { const b = document.createElement('button'), l = () => b.textContent = 'FLIP WALL CATCH: ' + (FWC.on ? 'ON (a left flip at a wall = the wall run)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FWC.on = !FWC.on; fwcSave(); l(); }); perfRow('PLAYER & MOVES', b);
  perfStep('FLIP CATCH NUDGE', () => FWC.nudge, x => { FWC.nudge = x; fwcSave(); }, .5, 0, 10, x => x.toFixed(1) + ' m/s');
  perfStep('FLIP CATCH GRACE', () => FWC.grace, x => { FWC.grace = x; fwcSave(); }, .05, 0, 1, x => x.toFixed(2) + ' s');
  perfStep('FLIP CATCH MIN SPEED', () => FWC.minV, x => { FWC.minV = x; fwcSave(); }, .5, 0, 10, x => x.toFixed(1) + ' m/s'); }, 0);
function wrBegin(P, key) { P.wrUsed = key; P.wrGnd = null; P.wrKick = null; P.flipT = 9; P.jumpT = 9; P.aflip = null; P.evadeT = 0; }
// start a SIDEWAYS run on face n, heading dir (+1 / -1 along the tangent (nz, -nx))
function wrSide(P, nx, nz, key, dir) {
  const tx = nz * dir, tz = -nx * dir, sp = Math.max(WR.sideV, Math.abs(P.vel.x * tx + P.vel.z * tz));
  P.wr = { kind: 'side', nx, nz, key, t: 0, tx, tz, sp }; wrBegin(P, key);
  P.vel.y = Math.max(P.vel.y, WR.sidePop); /* (build 289) never cuts a jump's rise: wrTick lets a fast rise decay with the world's gravity first */ sfxSet('whoosh', .3, 1.15, 1.3); }
// airborne and fast with a face right beside her (no hit needed -- running past a wall close by): a sideways run
function wrBrush(P) {
  const h = Math.hypot(P.vel.x, P.vel.z); if (h < WR.sideMin || P.vel.y < -6) return;
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (Math.abs(P.vel.x * nx + P.vel.z * nz) > h * .55) continue; // only a face she is running ALONG
    if (P.vel.x * nx + P.vel.z * nz > WR.awayV) continue; // drifting off it
    if (-(wish.x * nx + wish.z * nz) < -.2) continue; // the stick steering away from it
    if (!wrFace(P, nx, nz)) continue;
    const ok = wrOk(P, nx, nz); if (!ok) continue;
    const N = P.wrNear; if (!N || N.key !== ok.key || WR.time - N.last > .05) { P.wrNear = { key: ok.key, t0: WR.time, last: WR.time }; return; } /* intent: beside it for brushT s */
    N.last = WR.time; if (WR.time - N.t0 < WR.brushT) return;
    P.wrNear = null; const along = P.vel.x * nz - P.vel.z * nx; wrSide(P, nx, nz, ok.key, Math.sign(along) || 1); return; } }
// the kick-off: a jump pressed while on a face. Returns true when it took the jump.
function wrKick() {
  const P = player, W = P.wr; if (!W) return false;
  const nx = W.nx, nz = W.nz, side = wish.x * nz - wish.z * nx; /* the stick along the face (+ = the face's left as she looks out) */
  if (W.kind === 'side') { const k = WR.kick * WR.sideKick, a = W.sp * WR.sideKeep; P.vel.set(nx * k + W.tx * a, WR.kickUp * .85, nz * k + W.tz * a); }
  else P.vel.set(nx * WR.kick + nz * side * WR.kickSteer, WR.kickUp, nz * WR.kick - nx * side * WR.kickSteer);
  P.yaw = Math.atan2(P.vel.x, P.vel.z); /* the physics faces out at once; the BODY turns over ~.3 s (wrSmooth) */ P.wrKick = { t: WR.time, key: W.key, y: P.pos.y, vx: P.vel.x, vz: P.vel.z }; P.wr = null; P.wrYawT = WR.smoothT;
  P.jumps = 1; P.jumpT = 0; P.air = Math.max(P.air, .1); P.jumpBuf = 0; CAMAUTO.jumped = true; P.bootKick = .25;
  sfxSet('whoosh', .4, 1.1, 1.25); return true; }
// each frame, in place of gravity while she is on a face (update calls it where gravity applies): true = it did the vertical
function wrTick(dt) {
  const P = player; WR.time += dt; jdTick(P, dt); /* (build 406) the jet dash */
  if (P.grounded) { if (P.wrVault && P.wrVault.tgt != null) { WVST.n = (WVST.n || 0) + 1; WVST.miss = Math.hypot(P.pos.x - (P.wrVault.x0 + P.wrVault.fx * (HALF + P.wrVault.tgt)), P.pos.z - (P.wrVault.z0 + P.wrVault.fz * (HALF + P.wrVault.tgt))); } wvRing(false); P.wrUsed = null; P.wrKick = null; P.wrVault = null; P.wrLip = null; P.wrPrime = false; P.wrPopWant = null; P.gndY = P.pos.y; if (P.wr) P.wr = null; return false; }
  const V = P.wrVault; if (V) { V.t += dt; /* the pop carries her in over the lip (the face would stop her) until lipLand m past it, then she drops onto the top */
    const past = (P.pos.x - V.x0) * V.fx + (P.pos.z - V.z0) * V.fz; /* how far in past where she left the face */
    if (V.tgt != null && V.t <= 3) { if (!wvSteer(P, V) && P.pos.y <= V.top + .1) { const o = V.t < WR.popOutT ? -WR.popOut : 0; P.vel.x = V.fx * o; P.vel.z = V.fz * o; } } /* (657) WALL TOP VAULT: steered onto the roof spot */
    else if (V.t > WR.crestMaxT) P.wrVault = null;
    else if (P.pos.y > V.top + .1 && past < WR.crestOver + HALF) { const vin = WR.crestIn * V.inK; P.vel.x = V.fx * vin; P.vel.z = V.fz * vin; } /* above the top: in over it */
    else if (P.pos.y <= V.top + .1) { const o = V.t < WR.popOutT ? -WR.popOut : 0; P.vel.x = V.fx * o; P.vel.z = V.fz * o; } /* (build 528) still rising: a small push OFF the face for popOutT s (KORAJIN), then straight up -- never into it, so the collider never re-touches the face on the way up */ }
  const K = P.wrKick; if (K && !P.wr) { if (WR.time - K.t < WR.chainT && !P.kd) { P.vel.x = K.vx; P.vel.z = K.vz; } } /* the kick CARRIES its chainT (no air drag / stick) */
  if (!P.wr && !P.wrVault && WR.on && !P.kd && !P.slam && P.air > .08) wrBrush(P); /* (build 528) never a brush run off the pop */
  const W = P.wr; if (!W) return false;
  if (!WR.on || P.kd || P.slam) { P.wr = null; return false; }
  W.t += dt;
  const away = wish.x * W.nx + wish.z * W.nz; // the stick pulled off the face drops her
  if (W.kind === 'side') {
    const back = W.tx * wish.x + W.tz * wish.z; // the stick pulled back against the run
    if (away > .6 || back < -.5 || W.t > WR.sideMax || P.vel.y < WR.sideEnd) { P.wr = null; return false; }
    if (!wrFace(P, W.nx, W.nz, .3, HEIGHT - .1)) { P.wr = null; return false; } // ran off the face's end: she flies on
    const g = P.vel.y > WR.sidePop + WR.riseKeep ? GRAV : W.t < WR.sideT ? WR.sideG : WR.sideG + (GRAV - WR.sideG) * Math.min(1, (W.t - WR.sideT) / .4);
    P.vel.y -= g * dt * gravMul(1);
    P.vel.x = W.tx * W.sp - W.nx * WR.press * .6; P.vel.z = W.tz * W.sp - W.nz * WR.press * .6;
    if (!P.aimNow && !input.firing) P.yaw = Math.atan2(W.tx, W.tz); // running along it (aiming / shooting: she faces the aim, the run carries her)
    return true; }
  if (W.kind === 'cling') return wrCling(P, W, dt, away);
  if (away > .6) { P.wr = null; return false; }
  W.idle = wish.lengthSq() < .02 ? (W.idle || 0) + dt : 0;
  if (P.vel.y < WR.endV || W.idle > WR.clingLetGo) { wrClingStart(P, W); return true; } /* (build 358) out of rise / the stick let go: she PERCHES */
  if (!wrFace(P, W.nx, W.nz, .3, HEIGHT - .1)) { // the face ENDED: over the lip -- a little hop and a push forward onto the top
    P.wrLip = { nx: W.nx, nz: W.nz, t: WR.time, top: P.pos.y + .3 };
    if (wrPopDue(P)) { lipStat(true, 'buffered swipe, run over'); wrPop(P, P.wrLip); return false; } /* (build 513) */
    P.wr = null; P.vel.y = Math.max(P.vel.y, 4.5); P.vel.x = -W.nx * 3.2; P.vel.z = -W.nz * 3.2; return false; }
  { const top = wrTop(P, W.nx, W.nz); P.wrLip = top === null ? null : { nx: W.nx, nz: W.nz, t: WR.time, top }; } /* the lip in reach: the vault / strike window */
  if (P.wrLip && wrPopDue(P)) { lipStat(true, 'buffered swipe, lip in reach'); wrPop(P, P.wrLip); return false; } /* (build 513) the swipe that came early */
  P.vel.y -= WR.g * dt * gravMul(1);
  P.vel.x = -W.nx * WR.press; P.vel.z = -W.nz * WR.press; // pinned to the face
  P.yaw = Math.atan2(-W.nx, -W.nz); // facing it
  return true; }
function wrClingStart(P, W) { W.kind = 'cling'; W.t = 0; W.ph = 'perch'; W.fx = 0; P.vel.set(-W.nx * WR.press, 0, -W.nz * WR.press); P.wrLip = null; sfxSet('land', .25, 1.3, 1.45); }
// clinging: the perch, then the slide down; true = it did the vertical
function wrCling(P, W, dt, away) {
  if (away > .6 || !wrFace(P, W.nx, W.nz, .2, 1.5)) { P.wr = null; return false; } // pulled off / the face ran out below her hands
  if (W.ph === 'perch' && W.t > WR.perchT) W.ph = 'slide';
  P.vel.y = W.ph === 'perch' ? 0 : P.vel.y + (-WR.slideV - P.vel.y) * (1 - Math.exp(-WR.slideIn * dt));
  P.vel.x = -W.nx * WR.press; P.vel.z = -W.nz * WR.press;
  { const a = Math.atan2(W.nx, W.nz), d = Math.atan2(Math.sin(a - P.yaw), Math.cos(a - P.yaw)); P.yaw += d * (1 - Math.exp(-WR.perchTurn * dt)); } /* (build 359) she turns round: back to the wall */
  if (W.ph === 'slide') { W.fx -= dt; if (W.fx <= 0) { W.fx = .06; const k = Math.min(1, -P.vel.y / WR.slideV); // friction off her feet and her hand
    gravFx(() => { for (const hy of [.15, 1.45]) { const p = new THREE.Vector3(P.pos.x - W.nx * HALF, P.pos.y + hy, P.pos.z - W.nz * HALF);
      puff(p, new THREE.Vector3(W.nx * rand(.3, 1) + rand(-.4, .4), rand(.2, 1), W.nz * rand(.3, 1) + rand(-.4, .4)), rand(.3, .5), .06, .22 * k + .1, facH(0xcfc4b0), facH(0x8a8174), false, .5, 2.5);
      if (Math.random() < .5 * k) puff(p.clone(), new THREE.Vector3(W.nx * rand(1, 3) + rand(-1, 1), rand(.5, 2.5), W.nz * rand(1, 3) + rand(-1, 1)), rand(.15, .3), .05, .01, facH(0xffe9a0), facH(0xff7a20), true, 1, 1.5); } });
    if ((W.snd = (W.snd || 0) - 1) <= 0) { W.snd = 3; sfxSet('imp_rock', .12 * k + .05, 1.5, 1.8); } } }
  return true; }
// THE WALL-RUN POSE (build 355, his: "it looks like we're facing straight up, rather than the hips bending at about 45 deg, which makes it look like you're
// actually running ON the wall"). A stand-in for a wall-run clip: the run cycle plays (animate is told she runs), and her whole body is turned
// about her HIPS (WR.hip m up) -- UP: pitched back poseUp rad, so the legs reach into the face and the head + shoulders lean out from it; SIDEWAYS:
// rolled poseSide rad away from the face, the feet on it. The feet are set against the face (pivot math + poseIn). Eased in and out (poseRate)
// on top of the game's own lean, so nothing snaps when a run starts or ends.
function wrPose() { const P = player; if (!model) return; jdPose(P); wrSmooth(P); sqPose(P);
  const W = P.wr, running = W && (W.kind === 'up' || W.kind === 'side'), dt = P.dtLast || 1 / 60;
  if (P.aflip || P.kd) { P.wrPK = 0; return; } // a flip / a knock-down owns her body
  let tx = 0, tz = 0;
  if (running && W.kind === 'up') tx = -WR.poseUp;
  else if (running) { const lx = Math.cos(P.yaw), lz = -Math.sin(P.yaw), wl = -(W.nx * lx + W.nz * lz); tz = WR.poseSide * wl; } /* wl +1 = the face on her LEFT */
  P.wrPX = damp(P.wrPX || 0, tx, WR.poseRate, dt); P.wrPZ = damp(P.wrPZ || 0, tz, WR.poseRate, dt);
  { const e = P.wrPerchK || 0, k = e * e * (3 - 2 * e); if (k > .002) { const sl = P.wrPerchS || 0; model.position.z += (WR.perchD * WR.hip - HALF) * k; model.position.y -= (WR.perchDrop + WR.slideDrop * sl) * WR.hip * k; } } /* (build 359) the perch: hips off the face + the crouch */
  const x = P.wrPX, z = P.wrPZ; if (Math.abs(x) < .002 && Math.abs(z) < .002) return;
  const h = WR.hip, k = Math.min(1, (Math.abs(x) + Math.abs(z)) / .3); // the back-off from the face fades with the pose
  model.rotation.x += x; model.rotation.z += z;
  model.position.x += h * Math.sin(z) - WR.poseIn * k * Math.sign(z); /* the feet on the face, not in it */ model.position.y += h - h * Math.cos(x) * Math.cos(z); model.position.z += -h * Math.sin(x) - WR.poseIn * k * Math.sign(-x || 0); }
// where the face she is running up ENDS above her: the top's height (her local y), or null if out of reach (Korajin's: rise <= vy^2/2a + give)
// or no walkable top (her body fits standing on it within lipPast m past the lip)
function wrTop(P, nx, nz) {
  const reach = Math.min(WR.lipMax, Math.max(0, P.vel.y) ** 2 / (2 * WR.g * gravMul(1)) + WR.lipGive);
  for (let h = 0; h <= reach; h += .25) { const y0 = HEIGHT + h - .05;
    if (wrFace(P, nx, nz, y0, y0 + .2)) continue;
    const top = P.pos.y + HEIGHT + h - .25, p = P.pos;
    for (const d of [.25, .5, WR.lipPast]) { const cx = p.x - nx * (HALF + d), cz = p.z - nz * (HALF + d), w = .2; /* (build 347) .25 m in too: a thin (half-metre) block wall's top counts */
      overlaps(cx - w, top + .05, cz - w, cx + w, top + HEIGHT, cz + w, WROV); if (WROV.length) continue; /* no room to stand */
      overlaps(cx - .1, top - (h < .3 ? 1.6 : .6), cz - .1, cx + .1, top - .02, cz + .1, WROV); /* (build 407) at her head the lip may already be below it: look further down for the top */ if (WROV.length) return Math.max(top, WROV.reduce((m, v, k) => k % 6 === 4 ? Math.max(m, v) : m, -1e9)); }
    return null; }
  return null; }
// (build 513, his: "one effect I still have never seen is from KORAJIN: ... you get to the top and you swipe up -- he does a flip off it"): THE LIP POP
// SHOULD FIRE. Why it didn't: a right swipe UP that came before the top was in reach (the run's own rise vy^2 / 2a + lipGive) was spent as a climb
// BOOST (408) -- and the boost then brought the lip in reach a moment later, swipe gone, so she just ran over the top. Now that swipe is also
// BUFFERED for WR.popBuf s: the moment the lip comes in reach (on the run) or the face ends under her (the RUN OVER), the pop fires. The run-over
// window is KORAJIN's .55 s; a jump TAP at the lip pops too. With the grenade out a right swipe on a wall was the quick toss (06): on a wall it is the
// flick. The pad's right stick up counts on a run, a perch and in the lip window. LIPST counts what happened (perf panel PLAYER & MOVES).
const LIPST = { fired: 0, refused: 0, why: '-', btn: null };
function lipStat(ok, why) { if (ok === null) LIPST.blocked = (LIPST.blocked || 0) + 1; else { if (ok) LIPST.fired++; else LIPST.refused++; LIPST.why = why; }
  if (LIPST.btn) LIPST.btn.textContent = 'LIP POP ' + LIPST.fired + ' fired / ' + LIPST.refused + ' not (' + LIPST.why + ')' + (LIPST.blocked ? ' / re-grab blocked ' + LIPST.blocked : ''); }
setTimeout(() => { const b = document.createElement('button'); LIPST.btn = b; b.textContent = 'LIP POP 0 fired / 0 not (-)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LIPST.fired = LIPST.refused = LIPST.blocked = 0; LIPST.why = '-'; b.textContent = 'LIP POP 0 fired / 0 not (-)'; });
  perfRow('PLAYER & MOVES', b); }, 0);
// why the top is not in reach right now (for LIPST): too far for the run's rise, or no walkable top at all within lipMax
function wrLipWhy(P, nx, nz) { const vy = P.vel.y; P.vel.y = 99; const t = wrTop(P, nx, nz); P.vel.y = vy; return t === null ? 'no walkable top' : 'top ' + (t - P.pos.y).toFixed(1) + ' m up, out of reach: boosted'; }
// the lip window is open (on the run with the top in reach, or just carried over it)
const wrLipOpen = P => WR.on && P.wrLip && !P.kd && !P.grounded && WR.time - P.wrLip.t <= (P.wr ? .1 : WR.lipLate);
// update calls this before the flips / strikes: the RIGHT flick UP at the lip = the POP; a strike in the air after a pop = the primed SLAM;
// a JUMP at the lip (stick toward the wall or neutral) = the POP too. true = it took the input.
function wrLip() {
  const P = player;
  /* (build 891, his: "near the top, swipe UP runs him up and launches him off the top ... if he accidentally swipes UP one more time, he does the SLAM"): the primed
     state after the pop turned ANY right swipe (up included) into the slam. Now only a swipe DOWN slams; an up / side swipe there is swallowed (no slam, no strike) */
  if (P.wrPrime && input.swing && !P.grounded && !P.kd) { const down = input.swingDir.y < -.5 && Math.abs(input.swingDir.y) > Math.abs(input.swingDir.x); input.swing = false;
    if (down) { P.wrPrime = false; input.slam = true; } return true; } // the primed TRICK SLAM: DOWN only
  const W = P.wr;
  if (!wrLipOpen(P)) { // no top in reach: on a run UP (or clinging), EVERY right flick UP re-boosts the climb -- (build 408, his: "let her run up walls
    // INFINITELY ... the second swipe she JUMPS OFF the side of the wall -- that shouldn't be there"): no count, no budget; only a jump tap kicks off
    if (WVAULT.mode === 'ASSIST' && W && (W.kind === 'up' || W.kind === 'cling') && ((input.swing && wrFlickUp(W)) || (input.jump && wish.x * W.nx + wish.z * W.nz <= .3))) { /* (657) a roof within lipMax: the pop reaches it */
      const vy0 = P.vel.y; P.vel.y = 99; const top = wrTop(P, W.nx, W.nz); P.vel.y = vy0;
      if (top !== null && wvRoof(P.pos.x, P.pos.z, -W.nx, -W.nz, top)) { const tap = !!input.jump; input.swing = false; input.jump = false; P.jumpBuf = 0; lipStat(true, 'vault assist: roof ' + (top - P.pos.y).toFixed(1) + ' m up'); return wrPop(P, { nx: W.nx, nz: W.nz, t: WR.time, top }, tap); } }
    if (!W || (W.kind !== 'up' && W.kind !== 'cling') || !input.swing || !wrFlickUp(W)) return false;
    lipStat(false, wrLipWhy(P, W.nx, W.nz)); P.wrPopWant = WR.time; /* (build 513) buffered: pops when the lip comes in reach */
    input.swing = false; if (W.kind === 'cling') { W.kind = 'up'; W.t = 0; W.idle = 0; }
    P.vel.y = Math.max(P.vel.y, 0) + WR.flickBoost; P.bootKick = .3; sfxSet('whoosh', .35, 1.2, 1.35); return true; }
  const L = P.wrLip;
  if (input.jump) { const away = wish.x * L.nx + wish.z * L.nz; if (away > .3) return false; /* pulling away: the normal kick-off */
    input.jump = false; P.jumpBuf = 0; lipStat(true, P.wr ? 'tap on the run' : 'tap, run over'); return wrPop(P, L, true); }
  if (!input.swing || !wrFlickUp(L)) return false;
  input.swing = false; lipStat(true, P.wr ? 'swipe on the run' : 'swipe, run over'); return wrPop(P, L); }
// the right flick points UP (up the stick, or into the face in the world); a button with no direction counts
const wrPopDue = P => { const ok = P.wrPopWant != null && WR.time - P.wrPopWant <= WR.popBuf; if (ok) P.wrPopWant = null; return ok; };
function wrFlickUp(F) { const d = input.swingDir; if (d.lengthSq() < .01 || d.y > Math.abs(d.x) * WR.crestCone) return true; /* KORAJIN's cone: -dy > |dx| x .8 */
  const wx = camR.x * d.x + camF.x * d.y, wz = camR.z * d.x + camF.z * d.y; return -(wx * F.nx + wz * F.nz) > .3 * Math.hypot(wx, wz); }
// WALL TOP VAULT (build 657, his: "when you're running up the side of a building and you swipe up to flip off the top, I want him to LAND ON THE TOP ... a lot of
// the buildings are narrow, so you kind of miss them"): ASSIST (default) -- the lip pop (flick UP, or a jump with the stick toward the wall / neutral) finds
// the roof with down-probes against the real colliders (walkable: solid under her feet within .3 m of the lip's height, standing room above), picks a spot
// inD m in from the lip (the middle of a roof narrower than 2 x inD), and steers the flip there: straight up the face as before, then once above the top
// her in-travel is re-aimed every frame so she touches down ON the spot (a ring marks it). On a run up with no top in the run's reach, a roof within
// lipMax still takes the pop under ASSIST (the pop's own launch reaches it). No roof found: today's pop. OFF = today's behaviour everywhere.
const WVST = { last: '-' }; const WVAULT = { mode: 'ASSIST', inD: 1.5, maxD: 14, step: .2, vMax: 11, ring: null };
try { if (localStorage.getItem('santa.wvault') === 'OFF') WVAULT.mode = 'OFF'; } catch (e) {}
setTimeout(() => { const b = document.createElement('button'), l = () => b.textContent = 'WALL TOP VAULT: ' + (WVAULT.mode === 'ASSIST' ? 'ASSIST (flip lands on the roof)' : 'OFF (old pop)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WVAULT.mode = WVAULT.mode === 'ASSIST' ? 'OFF' : 'ASSIST'; try { localStorage.setItem('santa.wvault', WVAULT.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
// the roof past the lip along (fx, fz) from the face (x0, z0 = her position on it): { d (m in from the face to the spot), y (the roof's height), depth } or null
function wvRoof(x0, z0, fx, fz, top) { const W = WVAULT; let d0 = -1, d1 = -1, y = null;
  for (let d = W.step; d <= W.maxD; d += W.step) { const cx = x0 + fx * (HALF + d), cz = z0 + fz * (HALF + d);
    overlaps(cx - .1, top - .5, cz - .1, cx + .1, top + .35, cz + .1, WROV); let sy = null; for (let k = 4; k < WROV.length; k += 6) sy = Math.max(sy ?? -1e9, WROV[k]);
    let ok = sy !== null && Math.abs(sy - top) < .45; if (ok) { overlaps(cx - .22, sy + .05, cz - .22, cx + .22, sy + HEIGHT, cz + .22, WROV); ok = !WROV.length; }
    if (ok) { if (d0 < 0) { d0 = d; y = sy; } d1 = d; } else if (d0 >= 0) break; else if (d > 1.2) return null; /* the roof must start at the lip */ }
  if (d0 < 0) return null; const depth = d1 - d0 + W.step; return { d: d0 + Math.min(W.inD, Math.max(0, depth / 2 - W.step / 2)), y, depth }; }
// each frame of an assisted vault (wrTick): above the top, the in-travel that touches down on the spot (re-aimed every frame); true = it set her velocity
function wvSteer(P, V) { if (V.tgt == null) return false;
  const past = (P.pos.x - V.x0) * V.fx + (P.pos.z - V.z0) * V.fz, rem = HALF + V.tgt - past;
  if (P.pos.y <= V.ty + .1 && P.vel.y > 0 && past < HALF + .05) return false; /* still rising beside the face: today's straight-up (+ the pop-out) */
  const g = GRAV * gravMul(1) * MV.fallK, dy = Math.max(0, P.pos.y - V.ty), vy = P.vel.y, t = Math.max(.06, (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * dy))) / g);
  const v = rem > .03 ? clamp(rem / t, 0, WVAULT.vMax) : 0; P.vel.x = V.fx * v; P.vel.z = V.fz * v; return true; }
function wvRing(on, x, y, z) { if (typeof scene === 'undefined') return; let R = WVAULT.ring;
  if (!R && on) { R = WVAULT.ring = new THREE.Mesh(new THREE.TorusGeometry(.45, .05, 6, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 2.6), transparent: true, opacity: .8, toneMapped: false, depthWrite: false })); R.rotation.x = Math.PI / 2; scene.add(R); }
  if (!R) return; R.visible = on; if (on) R.position.set(x, y + .04, z); }
function wrPop(P, L, tap = false) { sfxMeleeVoice('light'); /* (build 564) the lip pop: a light breath / effort (06) */
  const spd0 = Math.max(Math.hypot(P.vel.x, P.vel.z), Math.max(0, P.vel.y), P.wr && P.wr.sp ? Math.abs(P.wr.sp) : 0); /* (LEDGE BOOST ANIM) how fast she arrived */
  const fx = -L.nx, fz = -L.nz, g = GRAV * gravMul(1), kS = tap ? 1 : WR.swipeK, vy = Math.max(Math.max(0, P.vel.y), Math.sqrt(2 * g * Math.max(.3, L.top - P.pos.y + WR.lipClear))) * kS;
  P.wr = null; P.wrLip = null; P.vel.set(0, vy, 0); P.yaw = Math.atan2(fx, fz); /* KORAJIN: straight up; wrTick carries her in once she clears the top */
  P.wrVault = { t: 0, fx, fz, x0: P.pos.x, z0: P.pos.z, top: L.top, inK: tap ? 1 : WR.swipeIn }; P.wrPrime = true;
  lvStart(P, fx, fz, L.top, spd0);
  if (WVAULT.mode === 'ASSIST') { const R = wvRoof(P.pos.x, P.pos.z, fx, fz, L.top); if (R) { const V = P.wrVault; V.tgt = R.d; V.ty = R.y; V.depth = R.depth; WVST.last = 'roof ' + R.depth.toFixed(1) + ' m deep, spot ' + R.d.toFixed(1) + ' m in';
      const ry = Math.max(0, R.y - P.pos.y) + WR.lipClear; P.vel.y = Math.max(P.vel.y, Math.sqrt(2 * g * ry) * (tap ? 1 : 1.1)); /* (657) clears the ROOF's real height */
      wvRing(true, P.pos.x + fx * (HALF + R.d), R.y, P.pos.z + fz * (HALF + R.d)); } else WVST.last = 'no walkable roof: old pop'; }
  P.jumps = 2; P.jumpT = 9; P.air = Math.max(P.air, .1); CAMAUTO.jumped = true; P.bootKick = .3;
  if (!P.lva) flipStart(new THREE.Vector3(fx, 0, fz)); /* the FRONT FLIP (OLD; NEW: LEDGE BOOST ANIM's vault / handspring, lvIK) */ if (typeof wlsStart === 'function') wlsStart(P, L); /* (09c) WALL LAUNCH SMASH: what blocks the climb breaks */ return true; }
// ---------------------------------------------------------------- THE WALL-RUN CAMERA (build 280, his: "even if you go over the lip the camera still POPS around and
// doesn't ease"). The game's follow is an exponential damp on a target that can JUMP: the wall run's sudden velocities swing the lead, the right
// flick UP (the lip pop) is an AIM in ORBIT controls so the lead flips to the aim for a frame, the over-the-shoulder view rides her feet rigidly
// (a step-up onto the lip lifts her .55 m in one frame). Through a wall run -> kick / pop -> flight -> landing (+ lipHold s) this layer takes over,
// eased in and out over WRC.blendT with a smootherstep:
//   * the follow point is a CRITICALLY DAMPED SPRING (no instant velocity change -- it starts and stops smoothly) on her root, never her hips (the
//     flip turns HER model about the hips; the camera only sees P.pos), in every mode: FAR, CLOSE, AUTO and the over-the-shoulder view;
//   * the lead ignores aiming (no aim-lead flip) and is itself sprung;
//   * yaw / pitch are never touched here (the camera's yaw is the player's); distance / height already glide (AUTO's smootherstep).
// The springs run all the time (warm: they already move with her when the layer blends in), and follow the gravity field's re-expressions.
const WRC = { k: 0, hold: 0, blendT: .32, lipHold: .45, w: 7.5, wPos: 9, vRate: 4, vt: new THREE.Vector3(), snapD: 6,
  look: new THREE.Vector3(), lookV: new THREE.Vector3(), pos: new THREE.Vector3(), posV: new THREE.Vector3(), lead: new THREE.Vector3(), leadV: new THREE.Vector3(),
  out: new THREE.Vector3(), outP: new THREE.Vector3(), live: false };
const _wrcT = new THREE.Vector3();
const _wrcZ = new THREE.Vector3();
// semi-implicit critically damped spring, x and v in place; vt = the target's (smoothed) velocity, fed forward so a steady climb is followed
// without trailing metres behind, while a sudden change of her velocity still reaches the camera only through the spring (no jolt)
function wrcSpring(x, v, tgt, w, dt, vt = _wrcZ) {
  for (let n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n, i = 0; i < n; i++) {
    v.x += (w * w * (tgt.x - x.x) + 2 * w * (vt.x - v.x)) * h; v.y += (w * w * (tgt.y - x.y) + 2 * w * (vt.y - v.y)) * h; v.z += (w * w * (tgt.z - x.z) + 2 * w * (vt.z - v.z)) * h;
    x.addScaledVector(v, h); } }
// the blend weight: on while she is on a face, kicked / popped off one, or primed -- then lipHold s after it all ends
function wrCamTick(dt) {
  const P = player, busy = !!(P.wr || P.wrVault || P.wrPrime || (P.wrKick && !P.grounded) || !!P.mantle || (!P.grounded && ((P.wrYawT || 0) > 0 || Math.abs(P.visDy || 0) > .02)));
  /* (build 439, his: "While I hold the trigger to strafe and shoot ... sometimes the camera isn't locked on my character's position: there's a lag ... then it
     locks on") -- every little STEP-UP on the ground (a 0.5 m block edge, a crater lip) set visDy and switched this spring layer on for ~1 s (.45 hold + .32
     blend): through it the over-the-shoulder pivot lagged her by up to .78 m sideways on a strafe (sim). On the ground the layer is now only for the wall
     states / a mantle; a ground step's lift still glides the body + the camera height (visDy, no lag sideways) */ /* + the jet dash (414): the camera springs along so she stays in frame */ /* (build 408) + any body turn / lift glide */
  WRC.hold = busy ? WRC.lipHold : Math.max(0, WRC.hold - dt);
  WRC.kLin = clamp((WRC.kLin || 0) + (WRC.hold > 0 ? 1 : -1) * dt / WRC.blendT, 0, 1);
  const a = WRC.kLin; WRC.k = a * a * a * (a * (a * 6 - 15) + 10); return WRC.k; }
// the lead: the game's own lead (aimLead when aiming) blended to a sprung, aim-free one while the layer is on
function wrCamLead(lead, runLead, dt) {
  if (!WRC.live) { WRC.lead.copy(runLead); WRC.leadV.set(0, 0, 0); }
  wrcSpring(WRC.lead, WRC.leadV, runLead, WRC.w * .7, dt);
  return WRC.k > 0 ? lead.lerp(WRC.lead, WRC.k) : lead; }
// the look point: camLook (the game's damp) blended to the spring's
function wrCamLook(camLook, tgt, dt) {
  const P = player;
  if (!WRC.live || (WRC.k === 0 && WRC.look.distanceTo(tgt) > WRC.snapD)) { /* first frame, or a teleport while the layer is off: start where the camera is */
    WRC.look.copy(camLook); WRC.lookV.set(0, 0, 0); WRC.pos.copy(P.pos); WRC.posV.copy(P.vel); WRC.vt.copy(P.vel); WRC.live = true; }
  WRC.vt.set(damp(WRC.vt.x, P.vel.x, WRC.vRate, dt), damp(WRC.vt.y, P.vel.y, WRC.vRate, dt), damp(WRC.vt.z, P.vel.z, WRC.vRate, dt));
  wrcSpring(WRC.look, WRC.lookV, tgt, WRC.w, dt, WRC.vt);
  wrcSpring(WRC.pos, WRC.posV, P.pos, WRC.wPos, dt, WRC.vt);
  return WRC.k > 0 ? WRC.out.copy(camLook).lerp(WRC.look, WRC.k) : WRC.out.copy(camLook); }
// her position as the over-the-shoulder pivot sees it
function wrCamPos(P) { if (WRC.k > 0) WRC.outP.copy(P.pos).lerp(WRC.pos, WRC.k); else WRC.outP.copy(P.pos); WRC.outP.y += P.visDy || 0; return WRC.outP; } /* (build 408) + the lift glide */
// the gravity field re-expressed her local frame (00b): carry the springs with it
function wrCamShift(s) { WRC.look.add(s); WRC.pos.add(s); }

// ---------------------------------------------------------------- the PERCH IK (build 359). wrPerchK eases in / out; wrIK runs AFTER the mixer (update
// calls it right after animate), so the clip's bones are posed first and the limbs are then solved onto the face.
const _ik = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), t: new THREE.Vector3(), d: new THREE.Vector3(), p: new THREE.Vector3(),
  q: new THREE.Quaternion(), q2: new THREE.Quaternion(), pq: new THREE.Quaternion(), wq: new THREE.Quaternion(), u0: new THREE.Vector3(), u1: new THREE.Vector3() };
function wrBones() { const rc = RECS[charId]; if (!rc) return null; if (rc.wrB !== undefined) return rc.wrB; const B = {};
  rc.scene.traverse(o => { if (!o.isBone) return; const m = /(Hips|Spine1?|(Left|Right)(UpLeg|Leg|Foot|Arm|ForeArm|Hand))$/.exec(o.name); if (m && !B[m[1]]) B[m[1]] = o; });
  rc.wrB = ['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'].every(k => B[k]) ? B : null; return rc.wrB; }
// turn bone `b` (world) so the direction from it to `child` becomes `to` (world unit vector), blended by k
function wrAim(b, child, to, k) { b.getWorldPosition(_ik.a); child.getWorldPosition(_ik.b); _ik.u0.subVectors(_ik.b, _ik.a).normalize();
  _ik.q.setFromUnitVectors(_ik.u0, to); if (k < 1) _ik.q.slerp(_ik.q2.identity(), 1 - k);
  b.getWorldQuaternion(_ik.wq); b.parent.getWorldQuaternion(_ik.pq).invert(); b.quaternion.copy(_ik.pq.multiply(_ik.q.multiply(_ik.wq))); b.updateMatrixWorld(true); }
// two-bone IK: up -> mid -> end onto target (world), the bend toward pole (world direction)
function wrLimb(up, mid, end, target, pole, k) {
  up.getWorldPosition(_ik.a); mid.getWorldPosition(_ik.b); end.getWorldPosition(_ik.c);
  const la = _ik.a.distanceTo(_ik.b), lb = _ik.b.distanceTo(_ik.c); _ik.d.subVectors(target, _ik.a); const d = clamp(_ik.d.length(), Math.abs(la - lb) + 1e-3, la + lb - 1e-3); _ik.d.normalize();
  _ik.p.copy(pole).addScaledVector(_ik.d, -pole.dot(_ik.d)); if (_ik.p.lengthSq() < 1e-6) _ik.p.set(0, 1, 0); _ik.p.normalize();
  const ca = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  _ik.u1.copy(_ik.d).multiplyScalar(ca).addScaledVector(_ik.p, sa).normalize(); wrAim(up, mid, _ik.u1, k);
  mid.getWorldPosition(_ik.b); _ik.u1.subVectors(target, _ik.b).normalize(); wrAim(mid, end, _ik.u1, k); }
const _wrIkW = (v, out) => out.copy(v).applyMatrix4(GFROOT.matrixWorld); // her local frame -> the world (identity in FLAT)
const _wrIkD = (v, out) => out.copy(v).transformDirection(GFROOT.matrixWorld);
const _wrPt = new THREE.Vector3(), _wrPl = new THREE.Vector3(), _wrTw = new THREE.Vector3(), _wrPw = new THREE.Vector3();
function wrIK(dt) { wrMantleIK(dt); lvIK(dt); /* (LEDGE BOOST ANIM) */ hlIK(); /* (build 438) the hard landing's crouch */ const P = player, W = P.wr, on = !!(W && W.kind === 'cling') && !P.kd && !P.aflip && !P.grounded && !(typeof COVER !== 'undefined' && COVER.k > .05); /* (his, on 1262) the wall perch is AIRBORNE only: never on the ground, never in cover */
  P.wrPerchK = clamp((P.wrPerchK || 0) + (on ? dt : -dt) / WR.perchInT, 0, 1); const e = P.wrPerchK, k = e * e * (3 - 2 * e);
  if (on) { P.wrPerchN = [W.nx, W.nz]; P.wrPerchS = W.ph === 'slide' ? Math.min(1, (P.wrPerchS || 0) + dt / .3) : Math.max(0, (P.wrPerchS || 0) - dt / .3); }
  if (k < .002 || !model || !P.wrPerchN) return; const B = wrBones(); if (!B) return;
  const [nx, nz] = P.wrPerchN, H = WR.hip, sl = P.wrPerchS || 0, rx = -nz, rz = nx; /* her right as she faces out (+n): (-nz, 0, nx) */
  model.updateMatrixWorld(true);
  // (build 392, matched to KORAJIN's wrunSolve) the chest leaning OUT over her knees: Spine turned -perchLean about her right
  if (B.Spine) { _wrPl.set(rx, 0, rz); _wrIkD(_wrPl, _wrPw); _ik.q.setFromAxisAngle(_wrPw, -WR.perchLean * k);
    B.Spine.getWorldQuaternion(_ik.wq); B.Spine.parent.getWorldQuaternion(_ik.pq).invert(); B.Spine.quaternion.copy(_ik.pq.multiply(_ik.q.multiply(_ik.wq))); B.Spine.updateMatrixWorld(true); }
  // the face, level with her hips (from the hips bone itself, in her local frame), D = perchD x H out from it
  B.Hips.getWorldPosition(_wrPt); GFROOT.worldToLocal(_wrPt); const D = WR.perchD * H, hy = _wrPt.y, fX = _wrPt.x - nx * D, fZ = _wrPt.z - nz * D;
  for (const [sd, S] of [[-1, 'Left'], [1, 'Right']]) { /* sd -1 = her left */
    let y, out, w;
    if (sd < 0) { y = hy + WR.perchFoot * H; out = .02; w = WR.perchW * H; }                 // the LEFT foot planted on the wall behind her
    else { y = hy + WR.perchKnee * H; out = D + WR.perchFwd * H; w = WR.perchW * .7 * H; }   // the RIGHT knee up, its foot under her out in front: the spring
    _wrPt.set(fX + nx * out + rx * sd * w, y - (sd < 0 ? 0 : WR.slideDrop * sl * H), fZ + nz * out + rz * sd * w); _wrIkW(_wrPt, _wrTw);
    _wrPl.set(nx + rx * sd * .3, .4, nz + rz * sd * .3); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'UpLeg'], B[S + 'Leg'], B[S + 'Foot'], _wrTw, _wrPw, k); // knees FORWARD, away from the wall
    // the hands back on the wall behind her, out to her sides (on the slide, up the face: the grip); elbows out to the side
    _wrPt.set(fX + nx * .03 + rx * sd * WR.perchHandW * H, hy + (WR.perchHand + WR.slideHand * sl) * H, fZ + nz * .03 + rz * sd * WR.perchHandW * H); _wrIkW(_wrPt, _wrTw);
    _wrPl.set(rx * sd, -.3, rz * sd); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'Arm'], B[S + 'ForeArm'], B[S + 'Hand'], _wrTw, _wrPw, k); } }

// ---------------------------------------------------------------- THE HARD LANDING (build 438, his: "If you land from a really high distance you should SLAM
// down to the ground; the ground should have a reaction, the screen should shake a little, it should play a noise, very brief, but you shouldn't just land
// and keep running"). A landing from HLAND.h m+ above the floor (P.dropPeak) or faster than HLAND.v m/s -- never a plain jump / double jump (4.8 m,
// ~19 m/s) -- is a superhero IMPACT: she drops into a deep crouch, front foot planted, back knee down, her right hand to the ground, chest over her knee
// (procedural, solved after the clips with the perch's two-bone IK: hips down HLAND.drop x hip, in over HLAND.inT, held, then up by HLAND.dur); a
// ground ring + dust + the grid ripple (groundFx 'land'), a few rock chips, a shake by the height, a heavy thud. For HLAND.dur s the stick is held
// (she does not run off), a jump / roll / slide cancels it at once; the stick then picks up where it is. The slam keeps its own impact.
const HLAND = { h: 6.5, vMin: -12 /* a slow hover / jet descent from up high lands normally */, v: -22, hiH: 20, dur: .32, inT: .05, hold: .13, drop: .44, lean: .6, foot: .3, back: .34, w: .13, hand: .34, handW: .3 };
/* (build 937) THE TIMER WAS SHARED: the hard landing ran on P.hlT, which the jet feet's HOVER LIFT also uses -- bootTick sets P.hlT = -1 on EVERY grounded frame,
   and it runs before the landing check, so the hard landing's hold died the frame after it started (her crouch never showed). Its own clock now: P.hrdT. */
function hlStart(P, k) { P.hlInT = 0; const hold = HERO.hs * (.7 + .6 * k); P.hlHold = hold; P.hlRise = .3; P.hlDur = HLAND.inT + hold + P.hlRise; P.hrdT = P.hlDur; P.hlK = k; P.frollT = 0; /* (937) ~1 s, by the height */
  heroLand(P, k); /* (916) THE HERO LANDING's extras: hit-stop, camera dip, the crack decal / surface FX, the layered crunch (below) */
  shake = Math.max(shake, .16 + k * .26); sfxThud(); sfxSet('land', .9, .62 - k * .1, .72 - k * .1); sfxSet('mhit', .25 + .2 * k, .5, .62);
  gravFx(() => { if ((P.lastVy || 0) > HARD.at + .5 * (HARD.big - HARD.at)) groundFx(P.pos, 'land', .75 + .25 * k, 2.3 + k); /* (a faster one already got it from HARD, 10) */
    const g = P.pos.clone().setY(P.pos.y + .1), n = 18 + Math.round(k * 10);
    for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.08, .08), sp = rand(6, 9) * (1 + k * .5); puff(g, new THREE.Vector3(Math.sin(a) * sp, rand(0, .3), Math.cos(a) * sp), rand(.3, .45), .3, 1 + k * .6, facH(0xe0fbff), facH(0x30d8ff), true, .85, 2.4); } /* the impact ring */
    for (let q = 0; q < 5 + Math.round(k * 5); q++) { const a = rand(0, 6.283), sp = rand(2, 5); spawnDebris(g.x + Math.sin(a) * .3, g.y, g.z + Math.cos(a) * .3, Math.sin(a) * sp, rand(3, 6), Math.cos(a) * sp, 0x8a8174, CELL * rand(.15, .3), rand(.8, 1.4)); } }); }
function hlTick(P, dt) { if (!(P.hrdT > 0)) return false; P.hrdT -= dt;
  if (input.jump || input.roll || input.slide || P.bd || !P.grounded || P.kd) { P.hrdT = 0; return false; } /* (916) + the boot dash */
  /* (937) the stick breaks the hold after .3 s: straight into the rise (smooth, no snap) */
  if (P.hlDur - P.hrdT > .3 && P.hrdT > P.hlRise && input.move.lengthSq() > .09 && !(typeof RKT !== 'undefined' && RKT.aim && RKT.c > 0)) P.hrdT = P.hlRise;   /* (rocket aim) the stick aims a rocket charge: it does not walk her out of the kneel */
  if (P.hrdT <= P.hlRise) return false; /* rising: the stick is hers again (she walks out of it) */ // a jump / roll / slide cancels the recovery at once
  return true; }
/* (SLAM FEET, Colin Dec 10: the SLAM CHARGE kneel -- 'the back leg goes into the ground quite a bit'). Measured: hlIK put the ANKLE BONE at a fixed 9 cm over
   the floor on every hero and left the foot locked to the shin -- on CYANIDE's platform boots (ankle ~17 cm over the sole) both feet pointed down into the
   floor: the back toes -17 cm, the front toes -10 cm. Now, every hero (the new-hero rule), measured from her own skin at first use:
     * each foot's REST orientation (the bind pose = how she stands in those shoes) and a hull of its skin (foot + toe bones, the shin + thigh too),
       ~HLF.dirs support points per bone in the bone's own frame -- cheap to test any pose
     * the FRONT foot is turned flat (her rest foot, her facing), the BACK foot toes-tucked (the rest foot pitched heel-up HLF.tuck rad: the kneel's
       loaded back foot); the ankle target = the floor under that foot (floorBelow: blocks / boxes / a step up; never reaches down off an edge) + the
       ankle's height over that foot's lowest skin point in that orientation, so the sole / the toes land ON the floor
     * the NET: after both legs, the lowest point of either leg (shin, knee, foot, toes) under its floor lifts her (model y) by exactly that
   Same pose otherwise (the deep loaded crouch, hand down). Perf PLAYER & MOVES: SLAM KNEEL FEET: PLANTED / OLD (santa.hlfeet). */
const HLF = { on: (() => { try { return localStorage.getItem('santa.hlfeet') !== 'OLD'; } catch (e) { return true; } })(), tuck: 1.05, gap: .008, net: .004, dirs: 96, log: null };
const _hlfM = new THREE.Matrix4(), _hlfM2 = new THREE.Matrix4(), _hlfV = new THREE.Vector3(), _hlfS = new THREE.Vector3(), _hlfQ = new THREE.Quaternion(), _hlfA = new THREE.Vector3();
function hlfHull(pts) { /* the support points along HLF.dirs directions (a fibonacci sphere): the lowest skin point of a rigid bone in ANY pose is one of them */
  if (pts.length <= HLF.dirs) return pts; const keep = new Set(), n = HLF.dirs, d = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const yy = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - yy * yy), a = i * 2.39996; d.set(Math.cos(a) * r, yy, Math.sin(a) * r); let bi = 0, bv = -1e9; for (let j = 0; j < pts.length; j++) { const v = pts[j].dot(d); if (v > bv) { bv = v; bi = j; } } keep.add(bi); }
  return [...keep].map(j => pts[j]); }
function hlfData() { const rc = RECS[charId]; if (!rc) return null; if (rc.hlf !== undefined) return rc.hlf; rc.hlf = null;
  try { let sk = null, mesh = null; rc.scene.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton && o.skeleton.bones.some(b => /(Left|Right)Foot$/.test(b.name))) { sk = o.skeleton; mesh = o; } }); if (!sk) return null;
    /* the BIND frame from the skeleton itself (immune to whatever turns the nodes after binding): up = hips -> head, right = left hip -> right hip */
    const bp = re => { const bn = sk.bones.find(x => re.test(x.name)); return bn ? new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(bn)]).invert()) : null; };
    const hp = bp(/Hips$/), hd = bp(/Head$/) || bp(/Neck$/), lu = bp(/LeftUpLeg$/), ru = bp(/RightUpLeg$/); if (!hp || !hd || !lu || !ru) return null;
    const bu = hd.sub(hp).normalize(), br = ru.sub(lu); br.addScaledVector(bu, -br.dot(bu)).normalize(); const bf = new THREE.Vector3().crossVectors(br, bu);   /* right x up (= -fwd): a proper, right-handed basis, the same on both sides */
    const out = { mesh, MbT: new THREE.Matrix4().makeBasis(br, bu, bf).transpose() };
    for (const S of ['Left', 'Right']) { const foot = sk.bones.find(b => new RegExp(S + 'Foot$').test(b.name)), leg = sk.bones.find(b => new RegExp(S + 'Leg$').test(b.name)), up = sk.bones.find(b => new RegExp(S + 'UpLeg$').test(b.name)); if (!foot || !leg || !up) return null;
      const footSet = new Set(); const walk = b => { footSet.add(b); for (const c of b.children) if (c.isBone) walk(c); }; walk(foot); const per = new Map(); for (const b of [...footSet, leg, up]) per.set(b, []);
      rc.scene.traverse(o => { if (!o.isSkinnedMesh || o.skeleton !== sk || o.userData.xray) return; const Pa = o.geometry.attributes.position, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight; if (!SI || !SW) return;
        for (let i = 0; i < Pa.count; i++) { let wb = 0, ib = -1; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j); if (w > wb) { wb = w; ib = SI.getComponent(i, j); } } const b = sk.bones[ib], L = b && per.get(b); if (!L) continue;
          L.push(new THREE.Vector3().fromBufferAttribute(Pa, i).applyMatrix4(o.bindMatrix).applyMatrix4(sk.boneInverses[ib])); } });   /* bind space -> that bone's own frame */
      const fb = [...footSet].filter(b => per.get(b).length).map(b => ({ b, ps: hlfHull(per.get(b)) })), lb = [leg, up].filter(b => per.get(b).length).map(b => ({ b, ps: hlfHull(per.get(b)) }));
      if (!fb.length) return null; const fi = sk.bones.indexOf(foot);
      const rq = new THREE.Quaternion(); new THREE.Matrix4().copy(sk.boneInverses[fi]).invert().decompose(new THREE.Vector3(), rq, new THREE.Vector3());
      out[S] = { foot, fb, lb, rest: new THREE.Quaternion().setFromRotationMatrix(out.MbT).multiply(rq), q: new THREE.Quaternion(), fy: 0 }; }   /* rest: the foot's bind rotation in her bind FRAME (right, up, fwd) */
    rc.hlf = out; } catch (e) { console.warn('hlf', e); rc.hlf = null; } return rc.hlf; }
/* the floor under a foot: floorBelow (ground, boxes, blocks) -- a step UP within reach is stood on; lower than her own floor (an edge) keeps her floor */
function hlfFloor(x, z, y) { if (typeof floorBelow !== 'function') return y; const fy = floorBelow(x, z, y + .45); return fy > y && fy - y < .4 ? fy : y; }
/* the wanted foot orientation (world): her REST foot carried by the mesh now (meshW x bind^-1 x rest) -- the back one pitched heel-up about her right */
function hlfFootQ(F, back, rx, rz) { _wrPl.set(rx, 0, rz); _wrIkD(_wrPl, _hlfS); _wrPl.set(0, 1, 0); _wrIkD(_wrPl, _hlfV); _hlfA.crossVectors(_hlfS, _hlfV);   /* her frame now: right, up, right x up (matches the bind basis) */
  F.q.setFromRotationMatrix(_hlfM.makeBasis(_hlfS, _hlfV, _hlfA)).multiply(F.rest);
  if (F.flat === undefined) F.flat = hlfFlat(F, rx, rz);   /* once per hero: the pitch that sets her rest sole level (heel and toe on one plane) */
  _wrPl.set(rx, 0, rz); _wrIkD(_wrPl, _wrPw); _hlfQ.setFromAxisAngle(_wrPw, F.flat - (back ? HLF.tuck : 0));   /* (+ about her right = the toes UP) */ F.q.premultiply(_hlfQ); return F.q; }
/* the rest foot's sole, levelled: its lowest skin point in the back third (the heel) and the front third (the ball / toe) brought to one height --
   a bind pose can stand a little toe-down (CYANIDE's platform boots: the heel 4.6 cm up when only the rest pose was used) */
function hlfFlat(F, rx, rz) { try { const f = F.foot; f.updateMatrixWorld(true); f.matrixWorld.decompose(_hlfV, _hlfQ, _hlfS); _hlfM.compose(_hlfA.set(0, 0, 0), F.q, _hlfS);
    const inv = _hlfM2.copy(f.matrixWorld).invert(), R = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), fw = new THREE.Vector3(rz, 0, -rx), pts = [];
    _wrIkD(up, up); _wrIkD(fw, fw);
    for (const E of F.fb) { R.copy(_hlfM).multiply(inv).multiply(E.b.matrixWorld); for (const p of E.ps) { const v = p.clone().applyMatrix4(R); pts.push([v.dot(fw), v.dot(up)]); } }
    let a = 1e9, b = -1e9; for (const [s] of pts) { a = Math.min(a, s); b = Math.max(b, s); } const L = b - a; if (L < .03) return 0;
    let hb = [1e9, 0], hf = [1e9, 0]; for (const [s, h] of pts) { if (s < a + L / 3 && h < hb[0]) hb = [h, s]; if (s > b - L / 3 && h < hf[0]) hf = [h, s]; }
    const ang = Math.atan2(hb[0] - hf[0], hf[1] - hb[1]);   /* heel high -> heel down, toes up (+ about her right) */ return clamp(ang, -.5, .5); } catch (e) { return 0; } }
/* the ankle's height over the lowest skin point of the foot (+ toes, their current bends) with the foot at F.q (along her up) */
function hlfAnkleH(F) { const f = F.foot; f.updateMatrixWorld(true); f.matrixWorld.decompose(_hlfV, _hlfQ, _hlfS); _hlfM.compose(_hlfA.set(0, 0, 0), F.q, _hlfS); _wrPl.set(0, 1, 0); _wrIkD(_wrPl, _wrPw);
  const inv = _hlfM2.copy(f.matrixWorld).invert(); let lo = 1e9; const R = new THREE.Matrix4();
  for (const E of F.fb) { R.copy(_hlfM).multiply(inv).multiply(E.b.matrixWorld); for (const p of E.ps) { const v = _hlfV.copy(p).applyMatrix4(R).dot(_wrPw); if (v < lo) lo = v; } } return lo < 1e8 ? -lo : .09; }
/* the lowest point of a leg (shin, thigh, foot, toes) over its floor, now (along her up; her local floor height fy) */
function hlfLow(F) { _wrPl.set(0, 1, 0); _wrIkD(_wrPl, _wrPw); _hlfA.set(0, F.fy, 0); _wrIkW(_hlfA, _hlfS); const f0 = _hlfS.dot(_wrPw); let lo = 1e9;
  for (const L of [F.fb, F.lb]) for (const E of L) { E.b.updateMatrixWorld(true); for (const p of E.ps) { const v = _hlfV.copy(p).applyMatrix4(E.b.matrixWorld).dot(_wrPw); if (v < lo) lo = v; } } return lo - f0; }
function hlfNet(D, y) { const lo = Math.min(D.Left ? hlfLow(D.Left) : 1e9, D.Right ? hlfLow(D.Right) : 1e9); if (HLF.log) HLF.log.push(lo);
  if (lo < HLF.net && lo > -.5) { model.position.y += HLF.net - lo; model.updateMatrixWorld(true); } }   /* (a few mm over: the hull is the skin's, the skinning blends a little) */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SLAM KNEEL FEET: ' + (HLF.on ? 'PLANTED (front flat, back toes tucked, on the floor)' : 'OLD (ankles at 9 cm, feet through the floor)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HLF.on = !HLF.on; try { localStorage.setItem('santa.hlfeet', HLF.on ? 'PLANTED' : 'OLD'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); if (window.JAX) { window.JAX.HLF = HLF; window.JAX.floorBelow = (x, z, y) => floorBelow(x, z, y); } }, 0);
/* IDLE FEET PLANT (Colin, Dec 10: "BUNNY ... her feet on the dark screen are not flush with the floor"; and in game every hero's idle stance sat 1-4 cm
   into the street). The select stage put her on the pad from her foot / toe BONES + a one-off bounding-box constant, and the game from her collider:
   neither looks at the actual soles. Now, for every hero (the skin hull of hlfData: foot + toe bones, any shoes):
     * each foot's LOWEST skin point now, and the floor under it -- the select stage: its own floor mesh (a ray down onto the stage's large opaque
       meshes, never y = 0); in game: floorBelow (+ the drawn-surface lift)
     * her body is moved up / down so the LOWER foot sits exactly on its floor (floating or sunk: both)
     * the other foot, if it hovers PLANT.tol .. PLANT.reach over its floor (a planted foot the clip holds a little high), is brought down with the leg IK
       (its angle kept); higher than that is a lifted foot (a step, a dance kick): left alone
   In game only while she STANDS (grounded, slow, no kneel / slide / roll / flip / vehicle), eased in / out over PLANT.blend s; on the select stage always.
   Perf PLAYER & MOVES: IDLE FEET PLANT: ON / OFF (santa.plant). */
const PLANT = { on: (() => { try { return localStorage.getItem('santa.plant') !== '0'; } catch (e) { return true; } })(), tol: .004, reach: .06, max: .12, blend: .18, w: 0, dbg: null };
const _plV = new THREE.Vector3(), _plW = new THREE.Vector3();
function plantLow(F) { let lo = 1e9, at = null; for (const E of F.fb) { E.b.updateMatrixWorld(true); for (const p of E.ps) { _plV.copy(p).applyMatrix4(E.b.matrixWorld); if (_plV.y < lo) { lo = _plV.y; at = _plV.clone(); } } } return { y: lo, at }; }
/* floorAt(x, z, yNear) -> the floor height under a foot. k: the weight (1 = full). Returns the shift applied. */
function plantFeetNow(floorAt, k) { if (!PLANT.on || !model || k <= .001) { PLANT.dbg = null; return 0; } const D = hlfData(); if (!D || !D.Left || !D.Right) return 0; model.updateMatrixWorld(true);
  const lo = { Left: plantLow(D.Left), Right: plantLow(D.Right) }; if (!lo.Left.at || !lo.Right.at) return 0;
  const f = { Left: floorAt(lo.Left.at.x, lo.Left.at.z, lo.Left.y), Right: floorAt(lo.Right.at.x, lo.Right.at.z, lo.Right.y) };
  const gL = lo.Left.y - f.Left, gR = lo.Right.y - f.Right, low = gL < gR ? 'Left' : 'Right', hi = low === 'Left' ? 'Right' : 'Left', shift = clamp(-(Math.min(gL, gR)), -PLANT.max, PLANT.max) * k;
  model.position.y += shift; model.updateMatrixWorld(true);
  const e = (low === 'Left' ? gR : gL) - Math.min(gL, gR); let drop = 0;   /* the other foot's hover after the shift */
  if (e > PLANT.tol && e < PLANT.reach && typeof legIK === 'function') { const B = wrBones(); if (B) { drop = e * k; legIK(B[hi + 'UpLeg'], B[hi + 'Leg'], B[hi + 'Foot'], drop); model.updateMatrixWorld(true); } }
  PLANT.dbg = { gap: [+(gL * 100).toFixed(1), +(gR * 100).toFixed(1)], shift: +(shift * 100).toFixed(1), drop: +(drop * 100).toFixed(1) }; return shift; }
/* in game: after the clips + the IK layers (10, after wrIK) */
function plantTick(dt) { if (player && player.sk) return; /* (05z) ON BLADES: no idle feet plant -- her body rides the skates' height, and the plant IK pulled her soles down to the floor through bent knees */ const P = player; const stand = PLANT.on && !selecting && model && P.grounded && !(P.hrdT > 0) && !P.kd && !P.aflip && !(P.slideT > 0) && !(P.rollT > 0) && !P.bd && !P.wr && !P.mel && !(typeof GF !== 'undefined' && GF.local)
    && Math.hypot(P.vel.x, P.vel.z) < .35 && !(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride);
  PLANT.w = clamp(PLANT.w + (stand ? 1 : -1) * dt / PLANT.blend, 0, 1); if (PLANT.w <= .001) return; const k = PLANT.w * PLANT.w * (3 - 2 * PLANT.w);
  const y0 = P.pos.y, lift = (typeof SLIFT !== 'undefined' && SLIFT.cur) || 0;
  plantFeetNow((x, z, y) => { if (typeof floorBelow !== 'function') return y0 + lift; const fy = floorBelow(x, z, y0 + .45); return (Math.abs(fy - y0) < .06 ? y0 : fy > y0 ? fy : y0) + lift; }, k); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'IDLE FEET PLANT: ' + (PLANT.on ? 'ON (soles flush: select stage + standing)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PLANT.on = !PLANT.on; try { localStorage.setItem('santa.plant', PLANT.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); if (window.JAX) window.JAX.PLANT = PLANT; }, 0);
function hlIK() { const P = player; if (!(P.hrdT > 0) || !model || P.kd || P.aflip || (typeof skCharging === 'function' && skCharging())) return; /* (05z) on skates the charge is the TUCK */ const B = wrBones(); if (!B) return;
  const D = P.hlDur || HLAND.dur, Hd = P.hlHold || HLAND.hold, t = D - P.hrdT, sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, inT = P.hlInT || HLAND.inT;   /* (rocket kneel) its own, slower drop-in */
  const k = t < inT ? sm(t / inT) : t < inT + Hd ? 1 : 1 - sm((t - inT - Hd) / (D - inT - Hd));
  if (k < .002) { if (HLF.on) { const FD = hlfData(); if (FD && FD.Left && FD.Right) { FD.Left.fy = FD.Right.fy = P.pos.y; hlfNet(FD); } } return; }   /* (SLAM FEET) the touchdown frame (weight 0: the fall clip's toes) gets the net too */
  const H = WR.hip * (.8 + .2 * (P.hlK || 0)), fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -fz, rz = fx; // her right
  model.position.y -= HLAND.drop * H * k + (P.hlInT && t < inT * 1.6 ? P.hlDip * H * Math.sin(Math.PI * clamp(t / (inT * 1.6), 0, 1)) : 0); model.updateMatrixWorld(true);   /* (rocket kneel) an anticipation DIP past the kneel and back as she drops */
  if (B.Spine) { _wrPl.set(rx, 0, rz); _wrIkD(_wrPl, _wrPw); _ik.q.setFromAxisAngle(_wrPw, -HLAND.lean * k); // the chest over her front knee
    B.Spine.getWorldQuaternion(_ik.wq); B.Spine.parent.getWorldQuaternion(_ik.pq).invert(); B.Spine.quaternion.copy(_ik.pq.multiply(_ik.q.multiply(_ik.wq))); B.Spine.updateMatrixWorld(true); }
  const x = P.pos.x, y = P.pos.y, z = P.pos.z, FD = HLF.on ? hlfData() : null;
  for (const [sd, S] of [[-1, 'Left'], [1, 'Right']]) { // the LEFT foot planted out in front, the RIGHT knee down behind her
    const along = sd < 0 ? HLAND.foot * H : -HLAND.back * H, tx = x + fx * along + rx * sd * HLAND.w * H, tz = z + fz * along + rz * sd * HLAND.w * H, F = FD && FD[S];
    if (!F) { _wrPt.set(tx, y + .09, tz); _wrIkW(_wrPt, _wrTw); }
    else { const fy = hlfFloor(tx, tz, y); F.fy = fy; hlfFootQ(F, sd > 0, rx, rz); _wrPt.set(tx, fy + hlfAnkleH(F) + HLF.gap, tz); _wrIkW(_wrPt, _wrTw); }   /* (SLAM FEET) the ankle at THIS hero's ankle height over the floor under it */
    _wrPl.set(fx + rx * sd * .25, sd < 0 ? .3 : -.6, fz + rz * sd * .25); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'UpLeg'], B[S + 'Leg'], B[S + 'Foot'], _wrTw, _wrPw, k);
    if (F) { const f = F.foot; f.getWorldQuaternion(_ik.wq).slerp(F.q, k); f.parent.getWorldQuaternion(_ik.pq).invert(); f.quaternion.copy(_ik.pq.multiply(_ik.wq)); f.updateMatrixWorld(true); } }   /* the foot turned flat (front) / toes tucked (back) */
  if (FD) hlfNet(FD, y);   /* the safety net: anything of the legs still under the floor lifts her by exactly that */
  /* (937, his: "I want her to actually put a HAND DOWN to the ground and stay there for a second") the THREE-POINT landing: the FREE hand (the LEFT; the gun
     hand stays as the clip holds it) planted flat on the floor between her feet, in front -- the target is the real floor under it (floorBelow: blocks,
     boxes, ground) + the palm's thickness, so the palm sits ON the surface, never hovering or through it; the head tips down */
  if (HERO.hand) { const hx = x + fx * HLAND.hand * H - rx * HLAND.handW * .5 * H, hz = z + fz * HLAND.hand * H - rz * HLAND.handW * .5 * H;
    const fy = typeof floorBelow === 'function' ? floorBelow(hx, hz, y + .6) : y; _wrPt.set(hx, (Math.abs(fy - y) < .7 ? fy : y) + HERO.palm, hz); _wrIkW(_wrPt, _wrTw);
    _wrPl.set(-rx - fx * .4, 0, -rz - fz * .4); _wrIkD(_wrPl, _wrPw); wrLimb(B.LeftArm, B.LeftForeArm, B.LeftHand, _wrTw, _wrPw, k);
    const rc = RECS[charId]; if (rc && rc.hlHead === undefined) { rc.hlHead = null; rc.scene.traverse(o => { if (o.isBone && /Head$/.test(o.name) && !rc.hlHead) rc.hlHead = o; }); }
    const hd = rc && rc.hlHead; if (hd) { _wrPl.set(rx, 0, rz); _wrIkD(_wrPl, _wrPw); _ik.q.setFromAxisAngle(_wrPw, HERO.headDown * k); hd.getWorldQuaternion(_ik.wq); hd.parent.getWorldQuaternion(_ik.pq).invert(); hd.quaternion.copy(_ik.pq.multiply(_ik.q.multiply(_ik.wq))); hd.updateMatrixWorld(true); } } }

// THE HERO LANDING (build 916, his: "a Batman land ... impactful, not insane, a tertiary detail"). On top of 438's hard landing (the procedural pose: hips down,
// the front foot planted, the back knee down, the RIGHT HAND IK'd to the ground, chest over the knee -- no clip; the stick is held through the crouch and
// picks up where it is, a jump / roll / boot dash / slide cancels it): from HERO.h m (LANDING HEIGHT, default 8; a plain jump is 2.4 m, the double 4.8 m):
//  * the HOLD scales with the drop (.13 + .17 x k s, x LANDING HOLD), then she rises
//  * a HIT-STOP of 40-70 ms through the HST governor, a shake + a small CAMERA DIP (P.hlCam, eased back), both by the height
//  * the GROUND by surface (05 surfAt): concrete / asphalt / blocks = a radial CRACK decal (fades after ~3.5 s) + grey dust; dirt / grass = a brown dust
//    ring, no cracks; metal = a spark ring + a scorch-ish crack; + a few rubble chips (438's)
//  * the SOUND: 438's thud + land, + a low crunch (crash, pitched down by the height) + the debris scatter of the surface (06 sfxImpact)
const HERO = { on: true, h: 8, holdK: 1, hs: .9 /* (937) the hold, s (x .7 .. 1.3 by the height) */, hand: true, palm: .045, headDown: .45, decals: [], tex: null };
try { const o = JSON.parse(localStorage.getItem('santa.heroland') || 'null'); if (o) { HERO.on = o.on !== false; if (o.h >= 4 && o.h <= 20) HERO.h = o.h; if (o.hs >= .2 && o.hs <= 2.5) HERO.hs = o.hs; if (o.hand === false) HERO.hand = false; } } catch (e) {}
function heroSave() { try { localStorage.setItem('santa.heroland', JSON.stringify({ on: HERO.on, h: HERO.h, hs: HERO.hs, hand: HERO.hand })); } catch (e) {} }
function heroCrackTex() { if (HERO.tex) return HERO.tex; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
  g.strokeStyle = 'rgba(20,18,24,.9)'; g.lineCap = 'round';
  for (let i = 0; i < 11; i++) { let a = i / 11 * 6.283 + Math.random() * .4, r = 6, x = 0, y = 0; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0);
    while (r < 118) { r += 10 + Math.random() * 14; a += (Math.random() - .5) * .5; const nx = Math.cos(a) * r, ny = Math.sin(a) * r; g.lineTo(nx, ny); x = nx; y = ny; g.lineWidth = Math.max(.8, g.lineWidth * .82);
      if (Math.random() < .35) { const b = a + (Math.random() < .5 ? .7 : -.7); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * 14, y + Math.sin(b) * 14); g.moveTo(x, y); } }
    g.stroke(); }
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, 34); rg.addColorStop(0, 'rgba(10,10,14,.55)'); rg.addColorStop(1, 'rgba(10,10,14,0)'); g.fillStyle = rg; g.fillRect(-40, -40, 80, 80);
  HERO.tex = new THREE.CanvasTexture(c); HERO.tex.colorSpace = THREE.SRGBColorSpace; return HERO.tex; }
function heroLand(P, k) { if (!HERO.on) return;
  HST.t = Math.max(HST.t, .04 + .03 * k); P.hlCam = Math.max(P.hlCam || 0, .22 + .38 * k); shake = Math.max(shake, .2 + k * .3); if (typeof haptic === 'function') haptic(20 + Math.round(k * 25));
  const surf = typeof surfAt === 'function' ? surfAt(P.pos.x, P.pos.y + .05, P.pos.z) : 'concrete', soft = surf === 'dirt' || surf === 'grass', metal = surf === 'metal';
  sfxSet('crash', .28 + .3 * k, .5 - .08 * k, .6 - .08 * k); if (typeof sfxImpact === 'function') sfxImpact(metal ? 'metal' : soft ? 'rubble' : 'stone', k > .5, .6 + .4 * k);
  gravFx(() => { const g = P.pos.clone().setY(P.pos.y + .06);
    if (soft) for (let q = 0; q < 16; q++) { const a = q / 16 * 6.283, sp = rand(2.5, 4.5); puff(g, new THREE.Vector3(Math.sin(a) * sp, rand(.3, 1.2), Math.cos(a) * sp), rand(.5, .8), .35, 1.4, 0x9a8462, 0x6a5840, false, .7, 3); }
    else if (metal) for (let q = 0; q < 22; q++) { const a = rand(0, 6.283), sp = rand(5, 10); puff(g, new THREE.Vector3(Math.sin(a) * sp, rand(1, 4), Math.cos(a) * sp), rand(.05, .1), .08, .35, 0xffe2a0, 0xff7a20, true, 1, 2); }
    else for (let q = 0; q < 10; q++) { const a = rand(0, 6.283), sp = rand(1.5, 3); puff(g, new THREE.Vector3(Math.sin(a) * sp, rand(.2, .8), Math.cos(a) * sp), rand(.4, .7), .3, 1.2, 0xb8b4ac, 0x7c7870, false, .55, 3); }
    if (!soft) { const S = (1.6 + 1.6 * k) * (metal ? .8 : 1), m = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshBasicMaterial({ map: heroCrackTex(), transparent: true, depthWrite: false, opacity: metal ? .6 : .85, polygonOffset: true, polygonOffsetFactor: -2, color: metal ? 0x40302a : 0xffffff }));
      m.rotation.set(-Math.PI / 2, 0, rand(0, 6.283)); m.position.copy(g).setY(P.pos.y + .025); m.renderOrder = 2; scene.add(m); HERO.decals.push({ m, t: 0, life: 3.5 });
      while (HERO.decals.length > 6) { const d = HERO.decals.shift(); scene.remove(d.m); d.m.geometry.dispose(); d.m.material.dispose(); } } }); }
/* LANDING ARMS (Colin, Dec 6: "whenever you're holding a rifle or something they don't really do the full stance, they just hold the rifle pose on the
   ground. I want them to land and put BOTH arms out, even though they're holding the rifle in the right arm or the rocket launcher ... take it out or hold
   it up ... a very dramatic landing, at least for a second or a split second, then you can get up, run away, go back to your rifle pose"). The crouch (hlIK)
   ran BEFORE the weapon solvers (gun arm aim, the dual hold, the support-hand grip), which put both arms back on the gun. hlaIK runs LAST (10, just before
   gravOut): both arms IK'd OUT -- the free arm wide and low toward the floor, the gun arm out to its side and a touch back, elbows soft -- in over
   HLA.in s with the crouch, held HLA.hold s, then back to the weapon pose over HLA.out s; moving, firing, aiming or the landing's end lets go early (the
   same .15 s blend). The guns hang off the hand bones, so they go wherever the arms go; the tube rides the shoulder as always. Every hero, every gun.
   Perf PLAYER & MOVES: HERO LANDING ARMS FULL / OLD (santa.hla) + LANDING ARMS HOLD. */
const HLA = { mode: 'FULL', tube: true, hold: .8, in: .08, out: .15, freeOut: .78, freeDown: .55, freeBack: .12, gunOut: .86, gunDown: .18, gunBack: .22 };
try { const o = JSON.parse(localStorage.getItem('santa.hla') || 'null'); if (o) { if (o.mode === 'OLD' || o.mode === 'FULL') HLA.mode = o.mode; if (o.hold >= .2 && o.hold <= 2) HLA.hold = o.hold; if (o.tube === false) HLA.tube = false; } } catch (e) {}
const _hlaS = new THREE.Vector3(), _hlaT = new THREE.Vector3(), _hlaP = new THREE.Vector3();
function hlaIK(dt) { const P = player; if (HLA.mode !== 'FULL' || !model || selecting || (typeof skCharging === 'function' && skCharging())) { P.hlaW = 0; return; }
  const live = P.hrdT > 0 && !P.kd && !P.aflip; if (live && !P.hlaOn && P.hlDur - P.hrdT < .1) { P.hlaOn = 1; P.hlaT = 0; } /* a fresh landing */
  if (!live) P.hlaOn = 0;
  if (P.hlaOn) { P.hlaT += dt; if (P.hlaT > HLA.hold || input.move.lengthSq() > .09 || input.firing || input.aiming) P.hlaOn = 0; }
  const want = P.hlaOn ? 1 : 0; P.hlaW = want ? Math.min(1, (P.hlaW || 0) + dt / HLA.in) : Math.max(0, (P.hlaW || 0) - dt / HLA.out); if (P.hlaW < .002) return;
  const B = wrBones(); if (!B) return; const k = P.hlaW * P.hlaW * (3 - 2 * P.hlaW); model.updateMatrixWorld(true);
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -fz, rz = fx;
  for (const [sd, S] of [[-1, 'Left'], [1, 'Right']]) { const gun = sd > 0, up = B[S + 'Arm'], mid = B[S + 'ForeArm'], end = B[S + 'Hand'];
    up.getWorldPosition(_hlaS); mid.getWorldPosition(_hlaT); end.getWorldPosition(_hlaP); const L = _hlaS.distanceTo(_hlaT) + _hlaT.distanceTo(_hlaP);
    const out = (gun ? HLA.gunOut : HLA.freeOut) * L, dn = (gun ? HLA.gunDown : HLA.freeDown) * L, bk = (gun ? HLA.gunBack : HLA.freeBack) * L;
    /* her pose frame (hlaIK runs inside the pose window: GFROOT identity) -- the arm's own shoulder + out / down / back */ _hlaT.set(_hlaS.x + rx * sd * out - fx * bk, _hlaS.y - dn, _hlaS.z + rz * sd * out - fz * bk);
    _hlaP.set(-fx * .6, -.5, -fz * .6); /* the elbows back + down: soft, not locked */ wrLimb(up, mid, end, _hlaT, _hlaP, k); }
  /* (1105, Colin: "the rocket launcher should just swivel out with her arm ... keep the BACK of it on her shoulder, and when her arm goes out, have it
     ROTATE so it's pointing outward") the TUBE pivots on its rear end (its back stays where it sat on the shoulder) so the barrel (+Z) points along the gun
     arm (shoulder -> hand), at the arms' weight: out with them, back with them */
  if (HLA.tube && typeof launcher !== 'undefined' && launcher.visible && launcher.parent) hlaTube(B, k); }
const _hlaQ = new THREE.Quaternion(), _hlaQ2 = new THREE.Quaternion(), _hlaR = new THREE.Vector3(), _hlaF = new THREE.Vector3(), _hlaD = new THREE.Vector3();
function hlaTube(B, k) { if (!HLA.rear) { /* the tube's rear end in its own frame, once: the back of its bounds along its barrel axis (+Z) */
    launcher.updateMatrixWorld(true); const inv = launcher.matrixWorld.clone().invert(), bx = new THREE.Box3(), tb = new THREE.Box3();
    launcher.traverse(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); bx.union(tb); } });
    if (bx.isEmpty()) return; HLA.rear = new THREE.Vector3((bx.min.x + bx.max.x) / 2, (bx.min.y + bx.max.y) / 2, bx.min.z); }
  B.RightArm.getWorldPosition(_hlaS); B.RightHand.getWorldPosition(_hlaP); _hlaD.subVectors(_hlaP, _hlaS); if (_hlaD.lengthSq() < 1e-6) return; _hlaD.normalize(); /* the gun arm's line (pose frame = launcher's parent frame here) */
  launcher.updateMatrix(); _hlaR.copy(HLA.rear).applyMatrix4(launcher.matrix); /* the rear, in the parent's frame */
  _hlaF.set(0, 0, 1).applyQuaternion(launcher.quaternion); _hlaQ.setFromUnitVectors(_hlaF, _hlaD); _hlaQ.slerp(_hlaQ2.identity(), 1 - k);
  launcher.quaternion.premultiply(_hlaQ); launcher.position.sub(_hlaR).applyQuaternion(_hlaQ).add(_hlaR); launcher.updateMatrixWorld(true); }
function heroTick(P, dt) { P.hlCam = (P.hlCam || 0) * Math.exp(-4 * dt); if (P.hlCam < .002) P.hlCam = 0;
  for (let i = HERO.decals.length - 1; i >= 0; i--) { const d = HERO.decals[i]; d.t += dt; const f = d.t > d.life - 1.5 ? Math.max(0, (d.life - d.t) / 1.5) : 1; d.m.material.opacity = (d.m.material.color.getHex() === 0xffffff ? .85 : .6) * f;
    if (d.t >= d.life) { scene.remove(d.m); d.m.geometry.dispose(); d.m.material.dispose(); HERO.decals.splice(i, 1); } } }
setTimeout(() => { const b = document.createElement('button'), l = () => b.textContent = 'HERO LANDING: ' + (HERO.on ? 'ON' : 'OFF (the plain hard landing)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HERO.on = !HERO.on; heroSave(); l(); }); perfRow('PLAYER & MOVES', b);
  perfStep('LANDING HEIGHT', () => HERO.h, x => { HERO.h = x; heroSave(); }, .5, 4, 20, x => x.toFixed(1) + ' m');
  perfStep('LANDING HOLD', () => HERO.hs, x => { HERO.hs = x; heroSave(); }, .1, .2, 2.5, x => x.toFixed(1) + ' s');
  const hb = document.createElement('button'), hl = () => hb.textContent = 'HAND PLANT: ' + (HERO.hand ? 'ON (the free hand flat on the floor)' : 'OFF'); hl();
  hb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HERO.hand = !HERO.hand; heroSave(); hl(); }); perfRow('PLAYER & MOVES', hb);
  const hlaSave = () => { try { localStorage.setItem('santa.hla', JSON.stringify({ mode: HLA.mode, hold: HLA.hold, tube: HLA.tube })); } catch (e) {} };
  const ab = document.createElement('button'), al = () => ab.textContent = 'HERO LANDING ARMS: ' + (HLA.mode === 'FULL' ? 'FULL (both arms out, the gun too)' : 'OLD (the gun pose held)'); al();
  ab.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HLA.mode = HLA.mode === 'FULL' ? 'OLD' : 'FULL'; hlaSave(); al(); }); perfRow('PLAYER & MOVES', ab);
  const tb = document.createElement('button'), tl = () => tb.textContent = 'LANDING ARMS ROCKET LAUNCHER: ' + (HLA.tube ? 'SWIVELS OUT (back on the shoulder, barrel along the arm)' : 'STAYS (pointing ahead)'); tl();
  tb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HLA.tube = !HLA.tube; hlaSave(); tl(); }); perfRow('PLAYER & MOVES', tb);
  perfStep('LANDING ARMS HOLD', () => HLA.hold, x => { HLA.hold = x; hlaSave(); }, .1, .2, 2, x => x.toFixed(1) + ' s');
  if (window.JAX) window.JAX.hla = { HLA, land: (k = 1) => { const P = player; P.dropPeak = 12; hlStart(P, k); return true; }, w: () => player.hlaW || 0 }; }, 0);

// ---------------------------------------------------------------- THE BOOT DASH + SPRINT (build 552, his: "swiping forward on the left stick -- instead of the flip,
// she BOOSTS forward with her boots. There's nowhere to really run in this game ... a little boost and then a bit of extra speed / momentum"). On the
// ground a left flick FORWARD (stick up; the pad: B with the stick pushed forward) is a BOOT DASH: BOOST.dist m over BOOST.T s along the flick
// (a burst that eases down into sprint speed, her boot jets throwing back, a pfft + a whoosh), then a SPRINT: RUN x BOOST.sprint for as long as the
// stick stays pushed (steerable), easing back to the run within BOOST.decay s of letting off. Aiming / shooting keeps the flick a flip (10); the air
// keeps 421 / 497's rules; left / right / back flicks are unchanged. Perf panel PLAYER & MOVES: FORWARD FLICK BOOST / FLIP, SPRINT SPEED.
// (build 565, his: "put the swipe up on the left stick back to the roll; that little boost thing is not what I was picturing"): FORWARD FLICK defaults to
// FLIP (the roll) again -- remembered under a new key so 552's stored BOOST does not stick; BOOST stays selectable. THE SPRINT is now his: "you just hold your
// thumb on the right stick in the middle, and she gets a speed boost and sprints" -- the right pad held STILL (never past SPRINT.dead of travel, no flick)
// for SPRINT.wait s while the left stick moves her on the ground = RUN x BOOST.sprint, eased in over SPRINT.inT and out over SPRINT.outT, a light foot-jet
// trail; never while something is in reach to equip (that hold is 05g's EQUIP ring), never aiming / shooting (the thumb never leaves the middle, so no
// aim, no shot, no flick, and a long press is never the tap-jump). Pad: LB held while moving (LB is the equip hold only with a gun in reach).
const SPRINT = { dead: .2, wait: .25, inT: .25, outT: .4, move: .3 };
const BOOST = { mode: 'FLIP', dist: 4.6, T: .3, sprint: 1.5, decay: .6, hold: .7 };   /* (Dec 14: the held sprint x1.35 -> x1.5) */
/* (Colin, Dec 14: "when you hold down on the right stick while you're running they should sprint ... on rollerblades they do a nice sprint because of the
   boost") ON-FOOT SPRINT. The held-thumb sprint above (sprintHeld) had lost its gesture to the HOLD SHIELD (12e, Dec 10: the same still hold, 'standing or
   running'). SPRINT: HOLD (default) = the still right-thumb hold WHILE THE LEFT STICK MOVES HER is the sprint; standing still it is the shield, as before --
   what it displaces: the shield while running (a shield raised standing drops when she starts to run on the hold). OFF = 1.5 builds' behaviour (the hold is
   the shield, running or not; the sprint only from pad LB / the forward-flick boost). The look (none of it a new clip: the repo's Mixamo set has no sprint
   take beyond the run_f it already plays) -- each on its own switch: STRIDE = the run cycle driven by her REAL speed (it was capped at the run) over a
   FSPR.stride longer stride (x1.5 speed = x1.27 cadence, no foot slide); LEAN = FSPR.lean rad forward (12 deg); FOV = +FSPR.fov deg; CAM LAG = the camera's
   look point trails her by FSPR.lag s of her speed; DUST = a dust kick at each footfall. Perf PLAYER & MOVES: SPRINT, SPRINT FEEL rows. */
const FSPR = { mode: (() => { try { return localStorage.getItem('santa.fsprint') === 'OFF' ? 'OFF' : 'HOLD'; } catch (e) { return 'HOLD'; } })(), stride: .18, lean: .21, fov: 4, lag: .1,
  feel: (() => { try { return Object.assign({ STRIDE: true, LEAN: true, FOV: true, LAG: true, DUST: true }, JSON.parse(localStorage.getItem('santa.fsprfeel') || '{}')); } catch (e) { return { STRIDE: true, LEAN: true, FOV: true, LAG: true, DUST: true }; } })() };
function fsprK() { const k = player.sk ? 0 : (player.sprintK || 0); return k * k * (3 - 2 * k); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const a = document.createElement('button'), lA = () => a.textContent = 'SPRINT: ' + FSPR.mode + (FSPR.mode === 'HOLD' ? ' (right thumb held still while moving = x' + BOOST.sprint.toFixed(2) + ' sprint; standing still = the shield)' : ' (the still hold is the shield, running or not)'); lA();
  a.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FSPR.mode = FSPR.mode === 'HOLD' ? 'OFF' : 'HOLD'; try { localStorage.setItem('santa.fsprint', FSPR.mode); } catch (er) {} lA(); }); perfRow('PLAYER & MOVES', a);
  for (const k of ['STRIDE', 'LEAN', 'FOV', 'LAG', 'DUST']) { const b = document.createElement('button'), lb = () => b.textContent = 'SPRINT ' + (k === 'LAG' ? 'CAM LAG' : k) + ': ' + (FSPR.feel[k] ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FSPR.feel[k] = !FSPR.feel[k]; try { localStorage.setItem('santa.fsprfeel', JSON.stringify(FSPR.feel)); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b); }
  if (window.JAX) window.JAX.fspr = FSPR; }, 0);
try { if (localStorage.getItem('santa.fwdflick2') === 'BOOST') BOOST.mode = 'BOOST'; const v = +localStorage.getItem('santa.sprint'); if (v >= 1 && v <= 2) BOOST.sprint = v; } catch (e) {}
setTimeout(() => { const a = document.createElement('button'), lA = () => a.textContent = 'FORWARD FLICK ' + BOOST.mode; lA();
  a.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BOOST.mode = BOOST.mode === 'BOOST' ? 'FLIP' : 'BOOST'; try { localStorage.setItem('santa.fwdflick2', BOOST.mode); } catch (er) {} lA(); });
  const b = document.createElement('button'), lB = () => b.textContent = 'SPRINT SPEED x' + BOOST.sprint.toFixed(2); lB(); const SP = [1.2, 1.35, 1.5, 1.7];
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BOOST.sprint = SP[(SP.indexOf(BOOST.sprint) + 1) % SP.length] || 1.35; try { localStorage.setItem('santa.sprint', BOOST.sprint); } catch (er) {} lB(); });
  perfRow('PLAYER & MOVES', a); perfRow('PLAYER & MOVES', b); }, 0);
// the flick (10's ground roll branch): true = it was the forward boost
function bdTry(P, d) { const r = input.rollDir; if (BOOST.mode !== 'BOOST' || !P.grounded || P.kd || P.slideT > 0) return false;
  const fwd = r.lengthSq() > .01 ? r.y > .5 && r.y > Math.abs(r.x) * 1.2 : false; if (!fwd) return false; // only a flick UP the stick
  d.setY(0).normalize(); P.bd = { t: 0, x: d.x, z: d.z }; P.sprintK = 1; P.sprintBoost = true; P.yaw = Math.atan2(d.x, d.z); P.bootKick = .35;
  sfxSet('whoosh', .5, 1.35, 1.55); sfxSet('slide_start', .3, 1.6, 1.8); sfxFootJet(1, 0);
  gravFx(() => { const back = new THREE.Vector3(-d.x, 0, -d.z), p = P.pos.clone().setY(P.pos.y + .12); for (let q = 0; q < 10; q++) puff(p, back.clone().multiplyScalar(rand(4, 8)).add(new THREE.Vector3(rand(-1, 1), rand(.2, 1.2), rand(-1, 1))), rand(.18, .3), .25, .7, facH(0xe0fbff), q % 2 ? facH(0x30d8ff) : facH(0xff3ab0), true, .9, 3); });
  return true; }
// the dash's motion (10, before the velocity step): a burst easing into sprint speed -- exactly BOOST.dist m; then the sprint factor
function bdTick(P, dt) { const B = P.bd; if (!B) return false; B.t += dt; const u = B.t / BOOST.T, vS = RUN * BOOST.sprint;
  if (u >= 1 || !P.grounded || P.kd || P.slideT > 0 || P.rollT > 0) { P.bd = null; return false; }
  const v0 = vS + (BOOST.dist / BOOST.T - vS) * 3, v = vS + (v0 - vS) * (1 - u) * (1 - u); /* integral over T = BOOST.dist */
  P.vel.x = damp(P.vel.x, B.x * v, 40, dt); P.vel.z = damp(P.vel.z, B.z * v, 40, dt); return true; }
function sprintHeld(P, wish) { if (!P.grounded || P.kd || P.slideT > 0 || P.rollT > 0 || wish.length() < SPRINT.move || LOAD.near || input.aiming || input.firing) return false;
  const R = pads.R, thumb = R.id !== null && !R.pend && R.trav < SPRINT.dead && performance.now() - R.t0 > SPRINT.wait * 1000;
  return (thumb && FSPR.mode === 'HOLD') || !!input.sprintPad; }
/* (Colin on the arena, Dec 11: "we don't run very fast in the game" -- a SPRINT for momentum. Not bound to a control yet: right-stick-down hold is the charge
   launch, press-and-hold the shield.) AUTO SPRINT: after ~1 s of full-stick running on the ground she ramps up to AUTOSPR.k x her run (1.6) over AUTOSPR.inT;
   it drops when the stick eases off, she stops, aims / fires, rolls or slides. Perf PLAYER & MOVES: SPRINT: OFF / AUTO / ARENA ONLY AUTO (default: the arena
   first, where the wall-ride wants the momentum) + SPRINT SPEED. The old held-thumb / boost sprints keep their own 1.35. Skating may take this over later. */
const AUTOSPR = { modes: ['OFF', 'AUTO', 'ARENA ONLY AUTO'], mode: (() => { try { const v = localStorage.getItem('santa.autosprint'); return ['OFF', 'AUTO', 'ARENA ONLY AUTO'].includes(v) ? v : 'ARENA ONLY AUTO'; } catch (e) { return 'ARENA ONLY AUTO'; } })(),   /* (default the arena: on foot, the wall ride's momentum; on blades the blades own it) */
  k: (() => { try { return +localStorage.getItem('santa.autosprintk') || 1.6; } catch (e) { return 1.6; } })(), wait: 1, full: .9, inT: .55 };
function autoSprintOn(P, wish, dt) { const m = AUTOSPR.mode, here = m === 'AUTO' || (m === 'ARENA ONLY AUTO' && typeof ARN !== 'undefined' && ARN && ARN.on);
  const run = here && P === player && wish.length() > AUTOSPR.full && !P.kd && !(P.slideT > 0) && !(P.rollT > 0) && !input.aiming && !input.firing && !P.grind && Math.hypot(P.vel.x, P.vel.z) > RUN * .8;
  if (!run) { if (!P.grounded && P.autoT > AUTOSPR.wait && wish.length() > AUTOSPR.full) return true; P.autoT = 0; return false; }   /* (a hop keeps it: only the stick lets it go) */
  if (P.grounded || P.autoT > AUTOSPR.wait) P.autoT = (P.autoT || 0) + dt; return P.autoT > AUTOSPR.wait; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SPRINT: ' + AUTOSPR.mode + (AUTOSPR.mode === 'OFF' ? '' : ' (1 s of full-stick running ramps her to x' + AUTOSPR.k.toFixed(2) + ')'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AUTOSPR.mode = AUTOSPR.modes[(AUTOSPR.modes.indexOf(AUTOSPR.mode) + 1) % 3]; try { localStorage.setItem('santa.autosprint', AUTOSPR.mode); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('SPRINT SPEED (x her run)', () => AUTOSPR.k, v => { AUTOSPR.k = v; try { localStorage.setItem('santa.autosprintk', v); } catch (e) {} lb(); }, .05, 1.1, 2.5, v => 'x' + (+v).toFixed(2)); }, 0);
function sprintK(P, wish, dt) { const held = sprintHeld(P, wish);
  if (P.sprintBoost && !(P.bd || (P.grounded && wish.length() > BOOST.hold))) P.sprintBoost = false; /* BOOST mode's sprint after its dash (552) */
  const auto = !held && !P.sprintBoost && !P.bd && autoSprintOn(P, wish, dt); P.autoSpr = auto;
  const on = held || P.sprintBoost || !!P.bd || auto; P.sprintK = clamp((P.sprintK || 0) + (on ? dt / (auto ? AUTOSPR.inT : SPRINT.inT) : -dt / SPRINT.outT), 0, 1); if (on) P.sprintMul = auto ? AUTOSPR.k : BOOST.sprint;   /* (the multiplier holds while it eases off)*/
  if (P.sprintK > .5 && P.grounded && (P.sprFx = (P.sprFx || 0) - dt) <= 0) { P.sprFx = .07; /* the light foot-jet trail */
    gravFx(() => { const p = P.pos.clone().setY(P.pos.y + .08); puff(p, new THREE.Vector3(-P.vel.x * .25 + rand(-.3, .3), rand(.3, .9), -P.vel.z * .25 + rand(-.3, .3)), rand(.18, .28), .12, .35, facH(0xe0fbff), Math.random() < .5 ? facH(0x30d8ff) : facH(0xff3ab0), true, .7, 2.5); }); }
  const e = P.sprintK; return e * e * (3 - 2 * e); }

// ---------------------------------------------------------------- JUMP FEEL (build 583, his: "the second jump, the double jump, doesn't take you very high ... the double jump
// needs a fair bit of lift"): DJ.k scales the double jump's impulse (FLIPV 11.6 m/s): 1.35 = 15.7 m/s, its own rise 2.40 -> 4.38 m, jump + double 4.81 ->
// 6.78 m. HCATCH.delay: how long a held jump press in the air waits before the boots catch her (06). Both on the perf panel (PLAYER & MOVES), remembered.
// (build 594, his: "the extra jump is nice but maybe too much ... the initial jump and the double jump to have the SAME upward trajectory"): DJ.k back to 1.0
// (2.40 m each, 4.76 m together), remembered under a new key; HCATCH.finRate: how fast a held jump finishes the double's flip before the boots catch her;
// HCATCH.hold: LEVEL (584's .6 s altitude hold once the jets are on) / SINK (the old slow sink straight away).
// (build 601, his: "I reversed the jet feet so she falls a little. I was WRONG" + "pressing and holding, I want to go UP a little bit every time I press it,
// like a jetpack"): the catch is instant again (delay 0, no waiting on the flip -- the flip plays out on top), and a held jump now LIFTS her: the boot
// jets push her up HCATCH.lift m over HCATCH.liftT s (from the top of the rise, or at once when falling), then the LEVEL hold, then the slow sink;
// one lift per press, HCATCH.liftN per airtime. djHold: how long a touch held in the air waits (thumb still) before it is the double jump.
/* (build 630, his: "tap = jump; tap again = double jump; press and HOLD -- after the single jump OR after the double -- = the JET FEET, end of story"): the
   hold no longer spends the double jump first (583's hold-double is HOLD AFTER 1ST JUMP: DOUBLE JUMP on the panel, off). A press in the air held past
   tapMax with the thumb still = the boots; shorter = a tap (the double jump on release). The double jump hands the boots a fresh puff (10_update) */
const DJ = { k: 1.15 }, HCATCH = { delay: 0, finRate: 14, hold: 'LEVEL', lift: 1.2, liftT: .4, liftN: 2, djHold: .08, holdDJ: false, jetIn: true, tapMax: .15, either: true, otherWait: .1, again: true };
/* (build 626) HCATCH.either: a hold on EITHER stick lights the boots (the other thumb waits otherWait s longer, still); HCATCH.again: a NEW press after the
   boots died out (SUBTLE spent) gives the slow fall again (no lift: the lift count still holds) -- never "nothing happens". Both perf switches (PLAYER & MOVES) */
try { HCATCH.dbg = localStorage.getItem('santa.hdbg3') === '1'; /* (build 640) off again: the jet feet work (638) */ if (localStorage.getItem('santa.heither') === '0') HCATCH.either = false; if (localStorage.getItem('santa.hagain') === '0') HCATCH.again = false; } catch (e) {}
// BOOT JETS (build 607, his: "if the boots can do that, there's no point getting the jetpack ... a LITTLE SUBTLE boost that DIES OUT pretty fast. When you
// GET the jetpack, you can actually fly around"): the held-jump boots (no jetpack fuel) come in two strengths, a perf switch. SUBTLE (default): one small
// puff per airtime (lift m over T s), a short level hold, a gentle sink at `fall` m/s for sinkT s, then the boots quit and normal gravity has her.
// STRONG: 601's (1.2 m over .4 s, twice per airtime, the .6 s hold, the 1.6 m/s sink until the hover budget runs out). The jetpack is untouched.
// HOVER LIFT edits the lift of the strength in use (each remembered); HOVER HOLD LEVEL / SINK applies to both.
/* (build 638, his: "the JETPACK works perfectly, the jet feet don't" -- the 637 sim of the real bootTick: held while FALLING, SUBTLE's .5 m lift kept full
   gravity on, she kept dropping (-2 -> -3 m/s), a .25 s hold, .8 s of sink, then SPENT -- barely anything, and nothing at all if the puff went on a tap)
   JET (the new default): the boots work like a small JETPACK -- while the hold lasts (up to `time` s per airtime, refilled by the double jump) gravity is
   OFF at once and her vertical speed eases to +`up` m/s (a fall is caught and turned into a gentle rise); then a `sinkT` s slow sink at -`fall`, then out */
// JETSHOOT (build 648): jetpack held + shooting = hover in place on the jet feet (10_update); OFF = the old behaviour (the held stick is all jetpack)
const JETSHOOT = { on: true, rate: 8 }; try { if (localStorage.getItem('santa.jetshoot') === '0') JETSHOOT.on = false; } catch (e) {}
setTimeout(() => { const b = document.createElement('button'), l = () => b.textContent = 'JETPACK + SHOOT = HOVER ON JET FEET: ' + (JETSHOOT.on ? 'ON' : 'OFF (old: the hold is all jetpack)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JETSHOOT.on = !JETSHOOT.on; try { localStorage.setItem('santa.jetshoot', JETSHOOT.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
const BOOTJ = { mode: 'JET', JET: { time: 1.1, up: 1.2, rate: 7, fall: 2.5, sinkT: .6 }, SUBTLE: { lift: .5, T: .25, N: 1, hold: .25, fall: 2.5, sinkT: .8 }, STRONG: { lift: 1.2, T: .4, N: 2, hold: .6, fall: 1.6, sinkT: 1e9 } };
try { { const m = localStorage.getItem('santa.bootj2'); if (m === 'STRONG' || m === 'SUBTLE') BOOTJ.mode = m; } const s = parseFloat(localStorage.getItem('santa.hliftS')); if (s >= 0 && s <= 2.5) BOOTJ.SUBTLE.lift = s; } catch (e) {}
const bj = () => BOOTJ[BOOTJ.mode === 'JET' ? 'SUBTLE' : BOOTJ.mode]; /* (JET has no lift: HOVER LIFT edits SUBTLE's) */
try { if (localStorage.getItem('santa.hoverhold') === 'SINK') HCATCH.hold = 'SINK'; if (localStorage.getItem('santa.holddj') === '1') HCATCH.holdDJ = true; if (localStorage.getItem('santa.jetin') === '0') HCATCH.jetIn = false; } catch (e) {}
try { const a = parseFloat(localStorage.getItem('santa.djk3')), b = parseFloat(localStorage.getItem('santa.hcatch0')), c = parseFloat(localStorage.getItem('santa.hlift')); if (a >= 1 && a <= 1.8) DJ.k = a; if (b >= 0 && b <= .2) HCATCH.delay = b; if (c >= 0 && c <= 2.5) BOOTJ.STRONG.lift = c; } catch (e) {}
function perfStep(label, get, set, step, lo, hi, fmt, sec) { /* (789) sec: the perf section, default PLAYER & MOVES */ const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
  row.innerHTML = '<span style="flex:1;font-size:10px">' + label + '</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>';
  const v = row.querySelector('b'), show = () => v.textContent = fmt(get()); show();
  for (const b of row.querySelectorAll('button')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(clamp(+(get() + step * +b.dataset.d).toFixed(3), lo, hi)); show(); });
  perfRow(sec || 'PLAYER & MOVES', row); return show; }
setTimeout(() => { perfStep('DOUBLE JUMP POWER', () => DJ.k, x => { DJ.k = x; try { localStorage.setItem('santa.djk3', x); } catch (e) {} }, .05, 1, 1.8, x => 'x' + x.toFixed(2));
  { const b = document.createElement('button'), l = () => b.textContent = 'HOVER HOLD ' + HCATCH.hold; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HCATCH.hold = HCATCH.hold === 'LEVEL' ? 'SINK' : 'LEVEL'; try { localStorage.setItem('santa.hoverhold', HCATCH.hold); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'BOOT JETS ' + BOOTJ.mode + (BOOTJ.mode === 'JET' ? ' (like a small jetpack while held)' : BOOTJ.mode === 'SUBTLE' ? ' (a small puff that dies out)' : ' (601: lift x2, long hover)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BOOTJ.mode = BOOTJ.mode === 'JET' ? 'SUBTLE' : BOOTJ.mode === 'SUBTLE' ? 'STRONG' : 'JET'; try { localStorage.setItem('santa.bootj2', BOOTJ.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  perfStep('HOVER LIFT', () => bj().lift, x => { bj().lift = x; try { localStorage.setItem(BOOTJ.mode === 'SUBTLE' ? 'santa.hliftS' : 'santa.hlift', x); } catch (e) {} }, .1, 0, 2.5, x => x.toFixed(1) + ' m');
  for (const [k, key, lb] of [['dbg', 'santa.hdbg3', 'HOVER DEBUG (on-screen readout) '], ['either', 'santa.heither', 'HOLD JUMP: EITHER STICK '], ['again', 'santa.hagain', 'HOLD AGAIN AFTER THE BOOTS DIE: SLOW FALL ']]) { const b = document.createElement('button'), l = () => b.textContent = lb + (HCATCH[k] ? 'ON' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HCATCH[k] = !HCATCH[k]; try { localStorage.setItem(key, HCATCH[k] ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'HOLD AFTER 1ST JUMP: ' + (HCATCH.holdDJ ? 'DOUBLE JUMP, then the jet feet (583)' : 'JET FEET'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HCATCH.holdDJ = !HCATCH.holdDJ; try { localStorage.setItem('santa.holddj', HCATCH.holdDJ ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'JET FEET INPUT: ' + (HCATCH.jetIn ? 'SAME AS JETPACK' : 'OLD (either stick, latch)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HCATCH.jetIn = !HCATCH.jetIn; try { localStorage.setItem('santa.jetin', HCATCH.jetIn ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  perfStep('HOVER CATCH DELAY', () => HCATCH.delay, x => { HCATCH.delay = x; try { localStorage.setItem('santa.hcatch0', x); } catch (e) {} }, .02, 0, .2, x => Math.round(x * 1000) + ' ms'); }, 0);
// HOVER LIFT (build 601): called each frame from the hover block (10) with holdJ (the jump held in the air) and want (the boots on). A fresh hold arms a
// lift (HCATCH.liftN per airtime); it fires once her rise has slowed under half the lift speed -- at once if she is falling -- and floors her vertical speed
// on a line from v0 = 2 * lift / liftT down to 0 over liftT, which rises her `lift` m; the flare (bootKick) and the hiss (04 bootFx reads vel.y) ride it
// (build 614, his: "when you're going up from the jet feet and it stops, it's like a hard SPIKE from up to down ... no soft, graceful easing"): the
// boots are now an ACCELERATION, never a velocity floor -- every change in her vertical acceleration is eased, none steps by more than gravity in a frame:
//  LIFT: an added push A0*sin(pi t/T) (starts at 0, peaks, back to 0) once her rise has slowed under 1 m/s (at once when falling); A0 is solved so the
//        apex gains `lift` m (liftA0, cached); STRONG = 2 lifts per airtime, SUBTLE 1
//  HOLD (LEVEL): at the top her gravity eases down to 4 % and a soft brake draws her vertical speed to 0 for `hold` s (no hard vel = 0)
//  SINK: gravity eases to 18 %, a soft drag settles her at `fall` m/s; SUBTLE quits after sinkT s (spent till she lands)
//  OFF / SPENT: her gravity eases back to full (P.bgm, ~.2 s) -- the die-out
// P.bgm (the boots' gravity share) multiplies her gravity in 10_update with AIRHANG, the apex hang of every jump.
const AIRHANG = { k: .45, v: 2.6, jc: .9938 }; /* gravity x k at the very top of every arc, eased back to full by |vy| = v m/s; jc trims the jump impulses so the heights stay (11.6 -> 11.53 m/s: 2.39 m) */
function airHang(vy) { const x = clamp(Math.abs(vy) / AIRHANG.v, 0, 1); return 1 - (1 - AIRHANG.k) * (1 - x * x * (3 - 2 * x)); }
function airGravK(P) { if (P.grounded || P.wr || JET.on || P.slam || P.kd) { P.bgm = 1; return 1; } return airHang(P.vel.y) * (P.bgm ?? 1); }
const LIFTA = {};
function liftA0(L, T) { const key = L.toFixed(2) + '/' + T; if (LIFTA[key] != null) return LIFTA[key]; const h = 1 / 240;
  const gain = A => { let v = .8, y = 0, t = 0, top = 0; while (t < 3 && v > -1) { v += (-GRAV * airHang(v) * (v < 0 ? MV.fallK : 1) + (t < T ? A * Math.sin(Math.PI * t / T) : 0)) * h; y += v * h; t += h; top = Math.max(top, y); } return top; };
  const base = gain(0); let lo = 0, hi = 400; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (gain(m) - base > L) hi = m; else lo = m; } return LIFTA[key] = (lo + hi) / 2; }
function bootTick(P, holdJ, want, dt) {
  if (P.grounded) { P.hlN = 0; P.hlArm = false; P.hlT = -1; P.hlWas = false; P.bht = 0; P.bjSpent = false; P.bgm = 1; P.bjT = 0; return; }
  if (BOOTJ.mode === 'JET') { const J = BOOTJ.JET, on = holdJ && want && !P.bjSpent; let gT = 1; P.bph = on ? 'on' : 'off'; P.vyIn = P.vel.y;
    if (!on) { if (want && !holdJ) gT = .05; }
    else { P.bjT = (P.bjT || 0) + dt;
      if (P.bjT < J.time) { P.bph = 'THRUST'; gT = 0; P.vel.y += (J.up - P.vel.y) * (1 - Math.exp(-J.rate * dt)); P.bootKick = Math.max(P.bootKick || 0, .3); }
      else if (P.bjT < J.time + J.sinkT) { P.bph = 'SINK'; gT = .03; P.vel.y += (-J.fall - P.vel.y) * (1 - Math.exp(-8 * dt)); }
      else P.bjSpent = true; }
    const g0 = P.bgm ?? 1; P.bgm = gT < g0 ? gT : gT + (g0 - gT) * Math.exp(-3.5 * dt); return; } /* gravity OFF the moment the boots fire; back over ~.35 s */
  const B = bj(), on = holdJ && want && !P.bjSpent; let gT = 1; P.bph = on ? 'on' : 'off'; P.vyIn = P.vel.y; /* (build 637) debug: the phase + her vy before the boots touched it */
  if (holdJ && !P.hlWas && (P.hlN || 0) < B.N && B.lift > .01) P.hlArm = true; P.hlWas = holdJ;
  if (!on) { P.hlArm = false; P.hlT = -1; if (want && !holdJ) gT = .05; /* (616) the shooting hang (10_update) */ }
  else {
    if (P.hlArm && P.vel.y < 1) { P.hlArm = false; P.hlN = (P.hlN || 0) + 1; P.hlT = 0; P.bht = 0; sfxSet('whoosh', .32, 1.5, 1.7); }
    if (P.hlT >= 0 && P.hlT < B.T) { P.bph = 'LIFT'; P.vel.y += liftA0(B.lift, B.T) * Math.sin(Math.PI * P.hlT / B.T) * dt; P.hlT += dt; P.bootKick = Math.max(P.bootKick || 0, .3); }
    else if (P.vel.y <= .3) { P.bht = (P.bht || 0) + dt; const hold = HCATCH.hold === 'LEVEL' ? B.hold : 0;
      if (P.bht < hold) { P.bph = 'HOLD'; gT = .04; P.vel.y *= Math.exp(-7 * dt); }
      else { P.bph = 'SINK'; gT = .03; P.vel.y += (-B.fall - P.vel.y) * (1 - Math.exp(-8 * dt)); /* (build 616) the sink HOLDS her at -fall m/s (reached in ~.25 s, eased), gravity all but off -- 614's
        18 % gravity + a drag only below a moving target crept from 0 to ~-2 m/s and quit before it ever read as a hover (his: "not even slowing my fall rate") */
        if (P.bht > hold + B.sinkT) P.bjSpent = true; } }
  }
  const g0 = P.bgm ?? 1; P.bgm = gT + (g0 - gT) * Math.exp(-(gT < g0 ? 14 : 3.5) * dt); /* back up over ~.35 s: the die-out */
}

// ---------------------------------------------------------------- DODGE FX (build 565, his: light 'action' FX on the left-stick dodges -- the side roll, the backflip
// dodge, the forward roll; the air flips too). A short motion SMEAR along her path (axial cards at waist height, stretched by her speed, tinted by her hero
// hue), a few thin speed lines, a soft dust puff at take-off and at landing. Not attack-level: small, quick, additive, one draw. THE SHEET: drop
// images/fx/dodge_streak.webp (4 x 4 = 16 frames, played once over each card's life, alpha, the streak running BOTTOM -> TOP of each cell = along the
// motion, bright head at the top, white-ish art: it is tinted) and it replaces the procedural stand-in at once; until then a painted soft streak is used.
const DGFX = { url: './images/fx/dodge_streak.webp', cols: 4, rows: 4, frames: 16, n: 48, every: .028, life: .26, sheet: false, S: null };
{ const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d'), im = g.createImageData(32, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 32; x++) { const u = (x + .5) / 32, v = 1 - (y + .5) / 128, a = Math.exp(-Math.pow((u - .5) / .22, 2)) * Math.pow(v, 1.4) * Math.min(1, (1 - v) * 12), i = (y * 32 + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(a * 255); }
  g.putImageData(im, 0, 0); const proc = new THREE.CanvasTexture(c);
  const geo = new THREE.PlaneGeometry(1, 1), al = new THREE.InstancedBufferAttribute(new Float32Array(DGFX.n), 1), fr = new THREE.InstancedBufferAttribute(new Float32Array(DGFX.n), 1), cl = new THREE.InstancedBufferAttribute(new Float32Array(DGFX.n * 3), 3);
  geo.setAttribute('aA', al); geo.setAttribute('aF', fr); geo.setAttribute('aC', cl);
  const U = { uMap: { value: proc }, uGrid: { value: new THREE.Vector2(1, 1) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `attribute float aA; attribute float aF; attribute vec3 aC; uniform vec2 uGrid; varying vec2 vUv; varying float vA; varying vec3 vC; varying float vV;
      void main() { float f = floor(aF + .5), cc = mod(f, uGrid.x), r = floor(f / uGrid.x); vUv = vec2((cc + uv.x) / uGrid.x, 1. - (r + 1. - uv.y) / uGrid.y); vA = aA; vC = aC; vV = uv.y;
        vec3 p0 = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz, ax = instanceMatrix[1].xyz, sd = cross(ax, cameraPosition - p0); float w = length(instanceMatrix[0].xyz);
        sd = dot(sd, sd) > 1e-10 ? normalize(sd) * w : instanceMatrix[0].xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p0 + sd * position.x + ax * position.y, 1.); }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying float vA; varying vec3 vC; varying float vV; void main() { vec4 t = texture2D(uMap, vUv); gl_FragColor = vec4(vC * t.rgb * t.a * vA * smoothstep(0., .12, vV), 1.); /* his streak sheet: row-0 frames end flat a few px over the cell bottom -- faded out */
      #include <colorspace_fragment>
      }` });
  const m = new THREE.InstancedMesh(geo, mat, DGFX.n); m.frustumCulled = false; m.count = 0; scene.add(m);
  DGFX.S = { m, al, fr, cl, U, list: [] };
  new THREE.TextureLoader().load(DGFX.url + '?v=' + BUILD, t => { t.colorSpace = THREE.SRGBColorSpace; U.uMap.value = t; U.uGrid.value.set(DGFX.cols, DGFX.rows); DGFX.sheet = true; }, undefined, () => {}); }
const _dgC = new THREE.Color(), _dgA = new THREE.Vector3(), _dgP = new THREE.Vector3(), _dgM = new THREE.Matrix4();
// ---- THE SWIRL (his sheet: images/fx/dodge_swirl.webp, re-cut onto clean 256 cells by tools/fx/regrid_sheet.py -- his 1254 px source sat on uneven gaps).
// A PINK rising-swirl burst, played ONCE per dodge at take-off at her feet: a card standing upright on Y, turned to the camera, SWL.size m tall, its
// 16 frames over SWL.dur s, additive and UNTINTED (his colours; DODGE FX TINT ON = a gentle mix toward her hero hue). Mirrored when the dodge goes
// screen-left, so the crescent sweeps the way she moves. UVs inset SWL.inset px per cell (no neighbour bleed). Perf PLAYER & MOVES: DODGE FX (SWIRL /
// STREAK / BOTH: the 565 streak trail), DODGE FX TINT, DODGE SWIRL ON (DODGES = rolls + flips / + AIR FLIP = also the double-jump flip).
const DGM = { mode: (() => { try { const v = localStorage.getItem('santa.dgfx'); return v === 'STREAK' || v === 'SWIRL' ? v : 'BOTH'; } catch (e) { return 'BOTH'; } })(),   /* (his streak sheet live, 1269) BOTH by default */
  tint: (() => { try { return localStorage.getItem('santa.dgtint') === '1'; } catch (e) { return false; } })(),
  where: (() => { try { return localStorage.getItem('santa.dgwhere') === 'AIR' ? 'AIR' : 'DODGES'; } catch (e) { return 'DODGES'; } })() };
const SWL = { url: './images/fx/dodge_swirl.webp', n: 4, size: 1.8, dur: .35, inset: 2, tintK: .35, S: null };
{ const geo = new THREE.PlaneGeometry(1, 1), mk = k => new THREE.InstancedBufferAttribute(new Float32Array(SWL.n * k), k), al = mk(1), fr = mk(1), mi = mk(1), cl = mk(3);
  geo.setAttribute('aA', al); geo.setAttribute('aF', fr); geo.setAttribute('aM', mi); geo.setAttribute('aC', cl);
  const U = { uMap: { value: null }, uIn: { value: SWL.inset / 256 }, uTk: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `attribute float aA; attribute float aF; attribute float aM; attribute vec3 aC; uniform float uIn; varying vec2 vUv; varying float vA; varying vec3 vC;
      void main() { float f = floor(aF + .5), cc = mod(f, 4.), r = floor(f / 4.); vec2 u = vec2(aM > 0. ? uv.x : 1. - uv.x, uv.y); u = mix(vec2(uIn), vec2(1. - uIn), u);
        vUv = vec2((cc + u.x) / 4., 1. - (r + 1. - u.y) / 4.); vA = aA; vC = aC;
        vec3 p0 = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz; float sz = instanceMatrix[0].x; vec3 tc = cameraPosition - p0; tc.y = 0.;
        vec3 rt = dot(tc, tc) > 1e-8 ? normalize(cross(vec3(0., 1., 0.), tc)) : vec3(1., 0., 0.);
        gl_Position = projectionMatrix * viewMatrix * vec4(p0 + rt * position.x * sz + vec3(0., (position.y + .5) * sz, 0.), 1.); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uTk; varying vec2 vUv; varying float vA; varying vec3 vC; void main() { vec4 t = texture2D(uMap, vUv);
      gl_FragColor = vec4(t.rgb * mix(vec3(1.), vC * 1.6, uTk) * t.a * vA, 1.);
      #include <colorspace_fragment>
      }` });
  const m = new THREE.InstancedMesh(geo, mat, SWL.n); m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); SWL.S = { m, al, fr, mi, cl, U, list: [] };
  new THREE.TextureLoader().load(SWL.url + '?v=' + BUILD, t => { t.colorSpace = THREE.SRGBColorSpace; U.uMap.value = t; m.visible = true; }, undefined, () => {}); }
function swlStart(P, d) { const S = SWL.S; if (!S) return; if (S.list.length >= SWL.n) S.list.shift(); const c = dgTint();
  let mir = 1; if (d && d.lengthSq() > 1e-4) { _dgA.setFromMatrixColumn(camera.matrixWorld, 0); mir = d.x * _dgA.x + d.z * _dgA.z < 0 ? -1 : 1; }   /* screen-left dodge: mirrored */
  S.list.push({ p: gravPt(P.pos).clone(), t: 0, mir, r: c.r, g: c.g, b: c.b }); }
function swlTick(dt) { const S = SWL.S; if (!S) return; S.U.uTk.value = DGM.tint ? SWL.tintK : 0; let n = 0;
  for (let i = 0; i < S.list.length; i++) { const c = S.list[i]; c.t += dt; const u = c.t / SWL.dur; if (u >= 1) { S.list.splice(i--, 1); continue; }
    _dgM.makeScale(SWL.size, SWL.size, SWL.size).setPosition(c.p.x, c.p.y + .02, c.p.z); S.m.setMatrixAt(n, _dgM);
    S.al.array[n] = Math.min(1, u * 14); S.fr.array[n] = Math.min(15, Math.floor(u * 16)); S.mi.array[n] = c.mir; S.cl.setXYZ(n, c.r, c.g, c.b); n++; }
  S.m.count = n; if (n) { S.m.instanceMatrix.needsUpdate = true; S.al.needsUpdate = S.fr.needsUpdate = S.mi.needsUpdate = S.cl.needsUpdate = true; } }
// ---- DODGE FX 2 (his new sheets, cyan + magenta electric: images/fx/dodge2_dash / _kick / _flip.webp, 4 x 4 on BLACK, drawn ADDITIVE, his colours).
//   DASH -- the side roll: the streak (art: running left -> right, head on the right) lies ALONG the roll (cell +x = her motion; seen from the other side
//           the card shows mirrored, so it always streams the way she goes), its bottom at her feet, its head riding her while she rolls.
//   KICK -- the ground kick-up under her feet at the roll's start (skid + wisps + chips), and the slide's start.
//   FLIP -- the crescent tracing a flip, standing in her FLIP PLANE (her travel + up) at her middle; the art's arc climbs the cell's +x side, which is the
//           side her feet go up (the trailing side, -travel, for a front or a back flip alike). A flip straight at / away from the camera would be edge-on:
//           the plane is swung up to DG2.swing toward the screen so the arc reads.
// All upright, swung toward the screen when the motion runs along the view. Glow: rgb x DG2.gain (under ~4 HDR, no balls).
// UVs inset DG2.inset of a cell (the kick's dust touches the cell borders). Perf PLAYER & MOVES: DODGE FX STYLE: NEW / OLD (OLD = the 565 streak + swirl).
const DG2 = { mode: (() => { try { const v = localStorage.getItem('santa.dgfx2'); return v === 'OLD' || v === 'BIG' ? v : 'NEW'; } catch (e) { return 'NEW'; } })(), gain: 1.7,
  /* (his, on 1374: the side roll's streak 'is a lot of action swipe for just a little roll') NEW = the LIGHT roll: the dash card smaller + flatter, shorter,
     fainter, the roll's kick smaller; BIG = 1372's full size (the flip + the slide's kick are the same in both). sc: size, sy: extra height squash, ds: life, k: brightness */
  roll: { NEW: { dash: { sc: .58, sy: .7, ds: .7, k: .5 }, kick: { sc: .6, sy: 1, ds: .8, k: .6 } }, BIG: { dash: { sc: 1, sy: 1, ds: 1, k: 1 }, kick: { sc: 1, sy: 1, ds: 1, k: 1 } } }, inset: .012, swing: .8, n: 4,
  K: { dash: { url: './images/fx/dodge2_dash.webp', w: 2.6, h: 2.6, dur: .36, bot: 1, head: .46 }, kick: { url: './images/fx/dodge2_kick.webp', w: 1.9, h: 1.9, dur: .48, bot: 1, back: .25 },
       flip: { url: './images/fx/dodge2_flip.webp', w: 2.3, h: 2.3, dur: .46, bot: 0, hip: .95 } } };
const _d2U = new THREE.Vector3(), _d2V = new THREE.Vector3(), _d2C = new THREE.Vector3(), _d2Up = new THREE.Vector3(), _d2M = new THREE.Matrix4();
for (const [key, K] of Object.entries(DG2.K)) { const geo = new THREE.PlaneGeometry(1, 1), mk = k => new THREE.InstancedBufferAttribute(new Float32Array(DG2.n * k), k), al = mk(1), fr = mk(1);
  geo.setAttribute('aA', al); geo.setAttribute('aF', fr);
  const U = { uMap: { value: null }, uIn: { value: DG2.inset }, uGain: { value: DG2.gain }, uBot: { value: K.bot ? .5 : 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `attribute float aA; attribute float aF; uniform float uIn; uniform float uBot; varying vec2 vUv; varying float vA;
      void main() { float f = floor(aF + .5), cc = mod(f, 4.), r = floor(f / 4.); vec2 u = mix(vec2(uIn), vec2(1. - uIn), uv); vUv = vec2((cc + u.x) / 4., 1. - (r + 1. - u.y) / 4.); vA = aA;
        vec3 p0 = instanceMatrix[3].xyz, ax = instanceMatrix[0].xyz, ay = instanceMatrix[1].xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(p0 + ax * position.x + ay * (position.y + uBot), 1.); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uGain; varying vec2 vUv; varying float vA; void main() { vec3 t = texture2D(uMap, vUv).rgb; gl_FragColor = vec4(t * uGain * vA, 1.);
      #include <colorspace_fragment>
      }` });
  const m = new THREE.InstancedMesh(geo, mat, DG2.n); m.frustumCulled = false; m.count = 0; m.visible = false; m.renderOrder = 6; scene.add(m);
  K.S = { m, al, fr, U, list: [] };
  new THREE.TextureLoader().load(K.url + '?v=' + BUILD, t => { t.colorSpace = THREE.SRGBColorSpace; U.uMap.value = t; m.visible = true; }, undefined, () => {}); }
// one card: key 'dash' | 'kick' | 'flip', d = her motion (local, horizontal; null = her facing), follow = ride her while that test holds
function dg2Start(key, P, d, follow, pr = null, hb = null) { const K = DG2.K[key], S = K && K.S; if (!S) return; if (S.list.length >= DG2.n) S.list.shift();
  const dd = d && d.lengthSq() > 1e-4 ? d.clone().setY(0).normalize() : new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  S.list.push({ t: 0, d: dd, p: P.pos.clone(), follow, hb, sc: pr ? pr.sc : 1, sy: pr ? pr.sy : 1, ds: pr ? pr.ds : 1, k: pr ? pr.k : 1 }); }
function dg2Tick(dt) { const P = player; _d2C.setFromMatrixColumn(camera.matrixWorld, 0); const camR = _d2C.clone();
  for (const [key, K] of Object.entries(DG2.K)) { const S = K.S; if (!S) continue; let n = 0;
    for (let i = 0; i < S.list.length; i++) { const c = S.list[i]; c.t += dt; const u = c.t / (K.dur * c.ds); if (u >= 1) { S.list.splice(i--, 1); continue; }
      if (c.follow && c.follow()) c.p.copy(P.pos); else c.follow = null;
      const up = gravDir(_d2Up.set(0, 1, 0)), d = gravDir(_d2U.copy(c.d)); let base = gravPt(c.p).clone();
      /* upright; along the motion (dash / kick: cell +x = her travel; flip: cell +x = her trailing side, -travel), swung toward the screen by DG2.swing so a
         motion straight at / away from the camera is never edge-on (the sign keeps which way it streams) */
      if (key === 'flip') d.negate(); { const s = Math.sign(d.dot(camR)) || 1; d.addScaledVector(camR, s * DG2.swing).addScaledVector(up, -d.dot(up)).normalize(); } _d2V.copy(up);
      if (c.hb) { c.hb.getWorldPosition(base); if (c.follow) c.hp = (c.hp || new THREE.Vector3()).copy(base); else if (c.hp) base.copy(c.hp); } /* (skates) centred on her HIPS bone (live while it follows), never sat on a floor */ else if (key === 'flip') base.addScaledVector(up, K.hip); else base.addScaledVector(d, (key === 'dash' ? -K.w * K.head : -K.back * K.w) * c.sc);
      _d2M.makeBasis(d.multiplyScalar(K.w * c.sc), _d2V.multiplyScalar(K.h * c.sc * c.sy), up.clone()).setPosition(base); S.m.setMatrixAt(n, _d2M);
      S.al.array[n] = Math.min(1, u * 12) * c.k; S.fr.array[n] = Math.min(15, Math.floor(u * 16)); n++; }
    S.m.count = n; if (n) { S.m.instanceMatrix.needsUpdate = true; S.al.needsUpdate = S.fr.needsUpdate = true; } } }
/* (Colin, 1751: on skates a jump + a LEFT swipe flips her in the air, but the ground roll's sprites played -- the kick-up's bottom cut off mid-air) THE SKATE AIR
   DODGE: only the FLIP crescent (his air sheet, dodge2_flip: centred, bot 0), centred on her hips bone and riding her while the dodge spins (follow); never the
   floor kick-up card in the air (the dodge fired in the hop's own frame, while P.grounded still read last frame's 'on the ground') */
function dg2SkateAir(d, follow) { if (DG2.mode === 'OLD') return false; const P = player; let hb = null; if (model) model.traverse(o => { if (!hb && o.isBone && /Hips$/.test(o.name)) hb = o; }); dg2Start('flip', P, d, follow, null, hb); P.dgT = 0; return true; }
// the new set for a dodge: true = handled (the old one stays off)
function dg2Dodge(kind, d) { if (DG2.mode === 'OLD') return false; const P = player, R = DG2.roll[DG2.mode] || DG2.roll.NEW;
  if (P.sk && kind !== 'slide' && (!P.sk.gnd || !P.grounded || P.vel.y > 1.5 || input.jump)) return dg2SkateAir(d, () => !(P.sk && P.sk.gnd) || P.rollT > 0 || !!P.aflip);   /* (1752) on skates, leaving the ground / airborne: the AIR set (a swipe in the jump's own frame took the on-foot ROLL: its floor cards under her rising feet) */
  if (kind === 'roll') { dg2Start('dash', P, d, () => P.rollT > 0, R.dash); if (P.grounded) dg2Start('kick', P, d, null, R.kick); }
  else if (kind === 'slide') dg2Start('kick', P, d, () => P.slideT > 0);   /* the skid: under her feet while she slides */
  else if (kind === 'flip' || (kind === 'air' && DGM.where === 'AIR')) { dg2Start('flip', P, d, () => !!P.aflip); if (kind === 'flip' && P.grounded) dg2Start('kick', P, d, null); }
  return true; }
function dgTint() { const pr = HUE.presets[HUE.mode]; return _dgC.setHSL((pr ? pr.to : HUE.from) / 360, 1, .62); }
function dgCard(p, ax, len, wid, life, k = 1) { const S = DGFX.S; if (!S) return; if (S.list.length >= DGFX.n) S.list.shift(); const c = dgTint();
  S.list.push({ p: p.clone(), ax: ax.clone(), len, wid, life, k, t: 0, r: c.r, g: c.g, b: c.b }); }
// a dodge begins: kind 'roll' (ground), 'flip' (a left-flick flip / evade), 'air' (the double-jump flip)
function dodgeFx(kind, d) { const P = player; if (dg2Dodge(kind, d)) { P.dgT = 0; return; } if (kind === 'slide') return; /* (DODGE FX 2) the new set; OLD: the slide had none */ P.dgT = kind === 'air' ? .3 : .4; P.dgAcc = 0; P.dgGnd = kind !== 'air'; if (DGM.mode !== 'STREAK' && (kind !== 'air' || DGM.where === 'AIR')) swlStart(P, d); /* THE SWIRL: once, at take-off */
  if (kind !== 'air' && P.grounded) dgDust(P, d, .8); }
function dgDust(P, d, k) { gravFx(() => { const p = P.pos.clone().setY(P.pos.y + .08); for (let q = 0; q < 6 + 4 * k; q++) { const a = q / (6 + 4 * k) * 6.283;
  puff(p, new THREE.Vector3(Math.sin(a) * rand(1.2, 2.4) - (d ? d.x * 1.5 : 0), rand(.2, .6), Math.cos(a) * rand(1.2, 2.4) - (d ? d.z * 1.5 : 0)), rand(.3, .5), .15, .55 * k + .2, facH(0xcfc4b0), facH(0x8a8174), false, .45, 3); } }); }
function dgTick(dt) { const P = player, S = DGFX.S; swlTick(dt); dg2Tick(dt); if (!S) return;
  if (P.dgT > 0) { P.dgT -= dt; const sp = Math.hypot(P.vel.x, P.vel.y, P.vel.z);
    if (DGM.mode !== 'SWIRL' && sp > 2.5 && (P.dgAcc = (P.dgAcc || 0) - dt) <= 0) { /* the 565 streak trail: STREAK / BOTH */ P.dgAcc = DGFX.every; const pw = gravPt(P.pos).clone(), ax = gravDir(_dgA.set(P.vel.x / sp, P.vel.y / sp, P.vel.z / sp)).normalize();
      dgCard(_dgP.copy(pw).addScaledVector(ax, -.35).setY(pw.y + .95), ax, .5 + sp * .05, .55, DGFX.life, .9); /* the smear at her middle */
      if (Math.random() < .5) dgCard(_dgP.copy(pw).set(pw.x + rand(-.5, .5), pw.y + rand(.3, 1.6), pw.z + rand(-.5, .5)).addScaledVector(ax, -.6), ax, .8 + sp * .06, .05, .18, 1); } /* a speed line */
    if (P.dgT <= 0 && P.dgGnd && P.grounded) dgDust(P, null, .5); }
  if (P.dgGnd && P.dgT > 0 && P.grounded && P.dgWasAir) { dgDust(P, null, .6); P.dgT = 0; } P.dgWasAir = !P.grounded;
  let n = 0; for (let i = 0; i < S.list.length; i++) { const c = S.list[i]; c.t += dt; if (c.t >= c.life) { S.list.splice(i--, 1); continue; } const u = c.t / c.life;
    _dgA.copy(c.ax).multiplyScalar(c.len * (1 + .4 * u)); _dgM.set(c.wid, _dgA.x, 0, c.p.x, 0, _dgA.y, 0, c.p.y, 0, _dgA.z, 1, c.p.z, 0, 0, 0, 1); S.m.setMatrixAt(n, _dgM);
    S.al.array[n] = c.k * Math.min(1, u * 8) * (1 - u); S.fr.array[n] = DGFX.sheet ? Math.min(DGFX.frames - 1, u * DGFX.frames) : 0; S.cl.setXYZ(n, c.r, c.g, c.b); n++; }
  S.m.count = n; if (n) { S.m.instanceMatrix.needsUpdate = true; S.al.needsUpdate = true; S.fr.needsUpdate = true; S.cl.needsUpdate = true; } }

// ---------------------------------------------------------------- THE JET DASH (build 406, his: "when you're shooting in the air, using your jet-boot floaters,
// you're in STRAFE. FLICK the LEFT stick left / right / forward / back and she does an IN-AIR SLIDE: her jet boots zip her over in that direction, a
// little burst from her shoes, in a STRAIGHT LINE ... keep the flip when you're just falling"). While the float is on (the shooting hang or the held-
// jump hover: P.hoverOn), a left flick is a straight-line burst of JD.dist m over JD.T s along the flick (camera-relative), eased out; she keeps facing
// her aim (no turn, no flip), leans JD.lean rad into it, her boot soles throw a cyan -> magenta jet back along the line, a whoosh. JD.max dashes per
// airtime, JD.cd s apart; then she floats on. Outside the float the flick is the flip as before.
// (build 414, his: "she should REMAIN FACING FORWARD ... a little TOO FAR and too QUICK, she goes OFF CAMERA ... an IN-AIR DRAG effect, like she GRINDS
// through the air"): shorter + readable -- JD.dist m over JD.T s on an ease-in-out (speed 6u(1-u)), her facing LOCKED (the aim, or the heading she had)
// for the whole dash, only a lean; the AIR GRIND: jagged cyan -> magenta shards peeling off her side + boots against the motion (the slide tackle's
// crystals), a plasma wake ribbon at waist + boot height, spark spits, and the slide's grind at a higher pitch. JD.mode (perf panel AIR DODGE):
// DASH, or FLIP = the old side-flip dodge while floating.
// (build 415, his rules): while floating, a LEFT / RIGHT flick is always the SIDE FLIP (she keeps shooting forward through it); FORWARD / BACK is the
// jet DASH when she is shooting / aiming (she can't keep shooting forward through a front / back flip), else the front / back FLIP. Outside the
// float: the flips. JD.mode AUTO is that rule; the perf panel AIR DODGE cycles AUTO / DASH / FLIP as a debug override (remembered).
// (build 446, his: "we'll leave it on the NON-FLIP version (the jet dash); we just need to make it better"): DASH is the default -- every direction while
// floating is the upright dash (AUTO / FLIP stay on the perf panel; remembered under a new key so an old FLIP / AUTO choice does not linger). No direction
// is not a dash: it falls through to the in-place front flip (10). THE MOTION: eased in, a speed ramp through the middle, eased out -- the position is
// half smoothstep, half smootherstep (speed 3u(1-u) + 15u^2(1-u)^2 x the average: 0 at both ends, a 1.69x peak mid-dash), over JD.T s; the camera
// carries her eased motion 1:1 (10: no spring, no lead swing). THE FX: soft painted SPRITE CARDS instead of the 3-D crystal shards -- a motion-smear
// ribbon at her waist + boots, thin speed streaks round her, plasma wisps peeling back, cyan -> magenta, additive, stretched along the dash; plus 419's
// boot-jet flipbook burst (05g)
const JD = { dist: 3.4, T: .32, max: 3, cd: .35, lean: .3, leanRate: 14, mode: 'DASH' };
try { const v = localStorage.getItem('santa.airdodge3'); if (v === 'FLIP' || v === 'DASH' || v === 'AUTO') JD.mode = v; } catch (e) {}
JD.fwd = (() => { try { return localStorage.getItem('santa.airfwd') === 'DASH' ? 'DASH' : 'FLIP'; } catch (e) { return 'FLIP'; } })();
setTimeout(() => { const b = document.createElement('button'), l = () => b.textContent = 'AIR DODGE FORWARD: ' + (JD.fwd === 'FLIP' ? 'FRONT FLIP' : 'JET DASH (old)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JD.fwd = JD.fwd === 'FLIP' ? 'DASH' : 'FLIP'; try { localStorage.setItem('santa.airfwd', JD.fwd); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
// (build 497, his: "the in-air left stick swipe -- I like when you're shooting she stays as though she's doing a STRAFE ... that's exactly how I want it to
// operate ... even if you're not shooting ... Right now it turns the player, but I don't think it should"): AIR DODGE FACING. STRAFE (default): in the
// air an air flip / side flip / jet dash never turns her -- through it, and while floating (held-jump hover), her facing holds (the aim, or her
// heading); the move goes the swipe's way against that facing (flipStart / the evade / the dash already work in her frame). A swipe's own frames do not
// turn her either: in the air the stick only turns her once it has been held one way for AIRFACE.hold s (a flick is gone well inside that), so ordinary
// air steering still turns her. TURN: the old turn-to-the-stick. The ground (rolls, running) is untouched. Perf panel PLAYER & MOVES.
// (his, Dec 8: 'she needs to be able to ROTATE in the air just like on the ground -- that's how KORAJIN works: you can rotate your jump and rotate your flips.
// You can still do swipes') ROTATE (the new default): in the air the left stick turns her exactly like on the ground (10's facing, same rate), while she
// hovers / jetpacks and DURING a flip (the flip spins about her middle in her own frame, so it carries round her new heading: a steered flip). Only a
// SWIPE's own frames never turn her: the stick must sit one way AIRFACE.rotHold s before it turns her (a flick is read on release, inside ~.15 s), and the
// frame a swipe fires a dodge her yaw is put back to where it was when that swipe began -- so the dodge reads in her frame as before (a side swipe stays a
// side flip). The jet dash itself still holds her heading (jdTick). Aiming / shooting faces the aim, as on the ground. STRAFE / TURN: the old modes.
const AIRFACE = { mode: 'ROTATE', hold: .2, rotHold: .08 };
try { const v = localStorage.getItem('santa.airface2'); if (v === 'TURN' || v === 'STRAFE') AIRFACE.mode = v; } catch (e) {}
setTimeout(() => { const b = document.createElement('button'); const lbl = () => b.textContent = 'AIR DODGE FACING ' + AIRFACE.mode; lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIRFACE.mode = AIRFACE.mode === 'ROTATE' ? 'STRAFE' : AIRFACE.mode === 'STRAFE' ? 'TURN' : 'ROTATE'; try { localStorage.setItem('santa.airface2', AIRFACE.mode); } catch (er) {} lbl(); });
  perfRow('PLAYER & MOVES', b); }, 0);
// may the stick turn her this frame? (10's facing; called once per frame before it)
function airTurnOK(P, wish, dt) {
  if (P.grounded || P.wr || AIRFACE.mode === 'TURN') { P.airStickT = 0; P.airStickA = null; P.airYaw0 = null; return true; }
  if (wish.lengthSq() < .01) { P.airStickT = 0; P.airStickA = null; P.airYaw0 = null; }
  else { const a = Math.atan2(wish.x, wish.z); if (P.airStickA == null || Math.abs(Math.atan2(Math.sin(a - P.airStickA), Math.cos(a - P.airStickA))) > 1) { P.airStickT = 0; P.airStickA = a; P.airYaw0 = P.yaw; } /* a new direction: maybe a swipe */
    P.airStickT += dt; }
  if (AIRFACE.mode === 'ROTATE') { AIRFACE.n = AIRFACE.n || { turn: 0, swipe: 0 };
    if (input.roll) { if (P.airYaw0 != null && P.airStickT < .4) P.yaw = P.airYaw0; AIRFACE.n.swipe++; return false; }   /* the swipe: back to her pre-swipe heading, no turn */
    const ok = !P.jd && P.airStickT > AIRFACE.rotHold; if (ok && wish.lengthSq() > .01) AIRFACE.n.turn++; return ok; }
  return !P.aflip && !P.jd && !P.hoverOn && P.airStickT > AIRFACE.hold; }
// (his, Dec 8: 'jetpack and jet feet aren't operating the same ... the jet feet don't do the flips, and the jetpack doesn't do the translation left or right
// ... those all need to be unified') JET FEET SWIPE: FLIP (default) = ONE air swipe everywhere (the jetpack, the jet feet, plain air): the matching flip (10's flip
// path) PLUS a dash push that way (AIRSW.dist m, every swipe -- the jet dash's cooldown / per-airtime count, not 'once per airtime'); OLD = the jet feet's jet dash.
const AIRSW = { mode: (() => { try { return localStorage.getItem('santa.airsw') === 'OLD' ? 'OLD' : 'FLIP'; } catch (e) { return 'FLIP'; } })(), dist: 2.8, endKeep: .25, /* (at the push's end her sideways speed drops to endKeep x: it settles like the old jet dash, no long drift) */ last: '' };
function airSwipeCarry(P) { if (AIRSW.mode !== 'FLIP' || P.grounded) return false; if ((P.jdN || 0) >= JD.max || WR.time - (P.jdLast ?? -9) < JD.cd) return false;
  P.jdN = (P.jdN || 0) + 1; P.jdLast = WR.time; P.evadeT = EVADE.t * .7; P.evadeH = AIRSW.dist / (.75 * EVADE.t * .7); /* 10's air evade carry runs at .75 x this speed for EVADE.t x .7 s: AIRSW.dist m */ AIRSW.n = (AIRSW.n || 0) + 1; return true; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'JET FEET SWIPE: ' + (AIRSW.mode === 'FLIP' ? 'FLIP (+ dash push, like the jetpack)' : 'OLD DODGE (the jet dash)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIRSW.mode = AIRSW.mode === 'FLIP' ? 'OLD' : 'FLIP'; try { localStorage.setItem('santa.airsw', AIRSW.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
function jdTry(P) {
  if (AIRSW.mode === 'FLIP') return false;   /* the unified swipe: the flips take it (10) */
  if (JD.mode === 'FLIP' || P.grounded || P.kd || P.slam || !P.hoverOn || P.wr || (P.jdN || 0) >= JD.max || WR.time - (P.jdLast ?? -9) < JD.cd) return false;
  const d = new THREE.Vector3(), r = input.rollDir;
  if (r.lengthSq() > .01) d.copy(camR).multiplyScalar(r.x).addScaledVector(camF, r.y); else if (wish.lengthSq() > .01) d.copy(wish); else return false; /* (build 446) no direction: the in-place flip */
  d.setY(0); if (d.lengthSq() < 1e-4) return false; d.normalize();
  /* (his, on 1374: 'flying with the jetpack and shooting, swipe LEFT / RIGHT = barrel roll, BACK = backflip, but FORWARD does nothing' -- the forward jet dash:
     the camera carries her dash 1:1, so straight ahead it reads as nothing) AIR DODGE FORWARD: FLIP (default) = a forward flick while floating is the quick
     FRONT FLIP (falls through to 10's flips, like the other three); DASH = the old forward jet dash. Perf PLAYER & MOVES. */
  if (JD.fwd === 'FLIP') { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), fwd = d.x * fx + d.z * fz, side = d.x * fz - d.z * fx; if (fwd > Math.abs(side)) return false; }
  if (JD.mode === 'AUTO') { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), fwd = d.x * fx + d.z * fz, side = d.x * fz - d.z * fx; // the flick against HER facing (the aim while shooting)
    if (Math.abs(side) > Math.abs(fwd)) return false; // LEFT / RIGHT: the side flip
    if (!(input.firing || P.aimNow || P.fireCd > -.25)) return false; } // forward / back, not shooting: the front / back flip
  P.jd = { t: 0, x: d.x, z: d.z, fx: 0, yaw: P.yaw, snd: 0 }; P.jdN = (P.jdN || 0) + 1; P.jdLast = WR.time; P.aflip = null; P.evadeT = 0; P.bootKick = .35;
  sfxSet('whoosh', .45, .8, .95); if (typeof sfxSet === 'function') sfxSet('slide_start', .35, 1.35, 1.6); return true; }
function jdTick(P, dt) { jdCards(dt); dgTick(dt); /* (build 565) the dodge FX */
  if (P.grounded) { P.jdN = 0; P.jd = null; } const J = P.jd; if (!J) return;
  J.t += dt; const u = J.t / JD.T; if (u >= 1 || P.kd || P.wr) { P.jd = null; return; }
  const q = u * (1 - u), v = JD.dist / JD.T * (3 * q + 15 * q * q); // eased in, ramped, eased out: exactly JD.dist, a 1.69x peak
  P.vel.x = J.x * v; P.vel.z = J.z * v; P.vel.y = Math.max(P.vel.y, -.4);
  if (P.aimNow) J.yaw = P.yaw; else P.yaw = J.yaw; /* STRAFE: she never turns toward the dash -- the aim, or the heading she had */
  J.fx -= dt; if (J.fx > 0) return; J.fx = .016; const k = Math.min(1, v / (JD.dist / JD.T * 1.69)); // k: this moment's speed, 0..1
  if ((J.snd -= 1) <= 0) { J.snd = 5; sfxSet('imp_metal', .05 + .06 * k, 1.9, 2.4); } /* the crackle-grind, softer */
  const pw = gravPt(P.pos).clone(), ax = gravDir(_jdcA.set(J.x, 0, J.z)).normalize(), up = gravDir(_jdcU.set(0, 1, 0)).normalize(), sd = _jdcS.crossVectors(ax, up).normalize();
  const step = v * .016 * 2.2 + .25; // the smear: each card spans the ground she covered since the last (x2.2, overlapping into one ribbon)
  for (const hy of [1.0, .12]) jdCard(JDC.streak, _jdcP.copy(pw).addScaledVector(up, hy).addScaledVector(ax, -step * .5), ax, step * (.8 + .6 * k), hy > .5 ? .5 : .34, .26, .55 + .45 * k, hy > .5 ? 0 : .7, -1.5);
  if (Math.random() < .35 + .5 * k) { const a = rand(0, 6.283), r = rand(.35, .6); jdCard(JDC.streak, _jdcP.copy(pw).addScaledVector(up, .6 + Math.sin(a) * r).addScaledVector(sd, Math.cos(a) * r).addScaledVector(ax, rand(-.6, .2)), ax, rand(1, 1.7) * (.6 + k), .045, .18, .9, rand(0, 1), -6); } // a thin speed line
  if (Math.random() < .25 + .3 * k) jdCard(JDC.wisp, _jdcP.copy(pw).addScaledVector(up, rand(.2, 1.1)).addScaledVector(sd, rand(-.3, .3)).addScaledVector(ax, -rand(.2, .5)), ax, rand(.45, .7), rand(.35, .5), rand(.3, .42), .6, rand(.3, 1), -3, 1.6); // a plasma wisp, peeling back + growing
}
// ---- the dash's SPRITE CARDS (build 446): two pools of axial billboards (a quad along the dash, turned round it to face the camera), one draw each,
// additive, on canvas-painted soft textures (no 3-D geometry). jdCard(pool, centre, axis, length, width, life, alpha, hue 0 cyan .. 1 magenta, drift back, grow)
const JDC = { streak: null, wisp: null }, _jdcA = new THREE.Vector3(), _jdcU = new THREE.Vector3(), _jdcS = new THREE.Vector3(), _jdcP = new THREE.Vector3(), _jdcM = new THREE.Matrix4(), _jdcV = new THREE.Vector3(), _jdcX = new THREE.Vector3();
{ const paint = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.max(0, Math.min(1, fn((x + .5) / w, (y + .5) / h))) * 255, i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t; };
  const n1 = (x, y) => .5 + .25 * Math.sin(x * 23.1 + y * 7.3) * Math.sin(y * 17.9 - x * 5.2) + .25 * Math.sin(x * 51.7 - y * 33.1); // a soft painterly grain
  // the streak: soft across (a gaussian), along: a bright head easing into a long tail (v = 1 at the head end)
  const streak = paint(32, 128, (x, y) => { const a = Math.exp(-Math.pow((x - .5) / .2, 2)), t = Math.pow(y, 1.6) * Math.min(1, (1 - y) * 14); return a * t * (.8 + .2 * n1(x * 3, y)); });
  // the wisp: a soft lopsided plasma puff
  const wisp = paint(64, 64, (x, y) => { const dx = x - .5, dy = y - .55, r = Math.sqrt(dx * dx * 1.3 + dy * dy); return Math.pow(Math.max(0, 1 - r / .5), 1.8) * (.55 + .45 * n1(x * 2.3, y * 2.3)); });
  const mk = (tex, n) => { const geo = new THREE.PlaneGeometry(1, 1);
    const al = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), hu = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('aA', al); geo.setAttribute('aH', hu);
    const mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `attribute float aA; attribute float aH; varying vec2 vUv; varying float vA; varying float vH;
        void main() { vUv = uv; vA = aA; vH = aH; vec3 p0 = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz, ax = instanceMatrix[1].xyz, sd = cross(ax, cameraPosition - p0); float w = length(instanceMatrix[0].xyz);
          sd = dot(sd, sd) > 1e-10 ? normalize(sd) * w : instanceMatrix[0].xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p0 + sd * position.x + ax * position.y, 1.); }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying float vA; varying float vH;
        void main() { float m = texture2D(uMap, vUv).r; vec3 c = mix(vec3(.25, 1.6, 2.1), vec3(1.9, .35, 1.6), vH); c = mix(c, vec3(2.2), smoothstep(.75, 1., m) * .6); /* cyan -> magenta, a white-hot core */
          gl_FragColor = vec4(c * m * vA, 1.);
          #include <colorspace_fragment>
          }` });
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; scene.add(m);
    return { m, al, hu, n, list: [] }; };
  JDC.streak = mk(streak, 72); JDC.wisp = mk(wisp, 32); }
function jdCard(S, p, ax, len, wid, life, a, hue, back, grow = 0) { if (S.list.length >= S.n) S.list.shift();
  S.list.push({ p: p.clone(), ax: ax.clone(), len, wid, life, a, hue, back, grow, t: 0 }); }
function jdCards(dt) { for (const S of [JDC.streak, JDC.wisp]) { if (!S) continue; let n = 0;
  for (let i = 0; i < S.list.length; i++) { const c = S.list[i]; c.t += dt; if (c.t >= c.life) { S.list.splice(i--, 1); continue; }
    const u = c.t / c.life, g = 1 + c.grow * u; c.p.addScaledVector(c.ax, c.back * dt * (1 - u));
    _jdcV.copy(c.ax).multiplyScalar(c.len * (1 + .3 * u)); _jdcX.set(c.wid * g, 0, 0); /* col 0 = the width (the shader turns it to face the camera) */
    _jdcM.set(_jdcX.x, _jdcV.x, 0, c.p.x, 0, _jdcV.y, 0, c.p.y, 0, _jdcV.z, 1, c.p.z, 0, 0, 0, 1); S.m.setMatrixAt(n, _jdcM);
    S.al.array[n] = c.a * Math.min(1, u * 10) * (1 - u) * (1 - u); S.hu.array[n] = Math.min(1, c.hue + u * .5); n++; }
  S.m.count = n; if (n) { S.m.instanceMatrix.needsUpdate = true; S.al.needsUpdate = true; S.hu.needsUpdate = true; } } }
// the lean into the dash (on top of the game's own lean), eased in and out
function jdPose(P) { const J = P.jd, dt = P.dtLast || 1 / 60; let tx = 0, tz = 0;
  if (J) { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), fwd = J.x * fx + J.z * fz, left = J.x * fz - J.z * fx, k = 1 - J.t / JD.T * .5; tx = JD.lean * fwd * k; tz = -JD.lean * left * k; }
  P.jdX = damp(P.jdX || 0, tx, JD.leanRate, dt); P.jdZ = damp(P.jdZ || 0, tz, JD.leanRate, dt);
  if (P.aflip || P.kd) return; model.rotation.x += P.jdX; model.rotation.z += P.jdZ; }

// (build 408) the drawn body's yaw + lift, smoothed through wall transitions (root.rotation.y was set from P.yaw this frame)
function wrSmooth(P) { const dt = P.dtLast || 1 / 60, st = P.wr ? P.wr.kind + (P.wr.ph || '') : P.wrVault ? 'crest' : 'free';
  if (st !== P.wrSt) { if (P.wrSt !== undefined) P.wrYawT = WR.smoothT; P.wrSt = st; }
  if (P.visYaw === undefined || !((P.wrYawT || 0) > 0)) P.visYaw = P.yaw;
  else { P.wrYawT -= dt; const d = Math.atan2(Math.sin(P.yaw - P.visYaw), Math.cos(P.yaw - P.visYaw));
    P.visYaw += clamp(d * (1 - Math.exp(-WR.yawRate * dt)), -WR.yawMax * dt, WR.yawMax * dt); if ((P.wrYawT || 0) <= 0 && Math.abs(d) > .05) P.wrYawT = .05; /* not yet round: keep easing */ }
  root.rotation.y = P.visYaw;
  if (P.visDy) { model.position.y += P.visDy; if (P.visDy < -.1 && !P.aflip && !P.kd) model.rotation.x += Math.min(.55, -P.visDy) * .5; /* the mantle: leaned in over the edge as she glides up it */ P.visDy = Math.abs(P.visDy) < .003 ? 0 : P.visDy * Math.exp(-WR.liftRate * dt); } }

// ---------------------------------------------------------------- THE MANTLE (build 410, his: the lip / 'tummy' catch should be a real climb-up): when a step-up
// lifted her onto a top while she was in the AIR (a run-up arriving at the lip, a jump that just reaches a roof -- moveAxis sets P.mantle), the body
// glides up (P.visDy, 408) and, over that glide, her HANDS plant on the top at the edge (two-bone IK, elbows bent back), she pushes up as the offset
// glides out, her KNEES come up over the edge (feet stepping onto the top, knees forward), then the pose eases to standing. Ground stairs: no mantle.
const MANT = { hands: .26, handIn: .12, footIn: .08, kneeUp: .35, k0: .08, kFull: .3 };
function wrMantleIK(dt) { const P = player, M = P.mantle; if (!M) return;
  M.t += dt; const lift = -(P.visDy || 0); if (lift < MANT.k0 * .5 || M.t > 1 || P.kd || P.aflip || P.wr) { P.mantle = null; return; }
  if (!model) return; const B = wrBones(); if (!B) return;
  const u = clamp((lift - MANT.k0) / (MANT.kFull - MANT.k0), 0, 1), k = u * u * (3 - 2 * u), push = clamp(1 - lift / .55, 0, 1); // k: how much of the pose; push: how far up she is
  const fx = M.ax === 'x' ? M.s : 0, fz = M.ax === 'z' ? M.s : 0, rx = -fz, rz = fx; // the climb direction (onto the top) and her right across it
  model.updateMatrixWorld(true);
  const ex = P.pos.x - fx * HALF, ez = P.pos.z - fz * HALF; // the edge line, under her leading side
  for (const [sd, S] of [[-1, 'Left'], [1, 'Right']]) {
    _wrPt.set(ex + fx * MANT.handIn + rx * sd * MANT.hands, M.y + .03, ez + fz * MANT.handIn + rz * sd * MANT.hands); _wrIkW(_wrPt, _wrTw); // the hands flat on the top at the edge
    _wrPl.set(-fx * .6 + rx * sd * .5, .3 + .5 * push, -fz * .6 + rz * sd * .5); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'Arm'], B[S + 'ForeArm'], B[S + 'Hand'], _wrTw, _wrPw, k);
    if (sd > 0 || push > .35) { // the leading knee comes up over the edge first, then the other
      _wrPt.set(P.pos.x + fx * MANT.footIn + rx * sd * .12, M.y - (1 - push) * MANT.kneeUp + .02, P.pos.z + fz * MANT.footIn + rz * sd * .12); _wrIkW(_wrPt, _wrTw);
      _wrPl.set(fx, .6, fz); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'UpLeg'], B[S + 'Leg'], B[S + 'Foot'], _wrTw, _wrPw, k * (sd > 0 ? 1 : clamp((push - .35) / .3, 0, 1))); } } }



// LEDGE BOOST ANIM (his: the ledge boost 'just sort of boosts you over -- something is missing'): a real move over the lip, on the SAME boost (wrPop's motion is
// untouched -- this is a pose layer on the drawn body only). The arrival speed (spd0: her run / climb speed at the pop) picks it:
//   VAULT (slow, under LVA.fast m/s) -- the hands PLANT flat on the lip as she rises past it (two-bone IK onto the top, LVA.handIn in from the face,
//     LVA.hands apart), knees TUCK up under her and the body pitches over the hands (LVA.pitch, about her hips), the hands peel off once she is past the
//     edge (LVA.release m in) and she opens out upright for the landing.
//   HANDSPRING (fast) -- the same plant, short; as she clears the top the body goes into a FRONT FLIP (09 flipStart + a forced finish at LVA.flipRate, at
//     least one whole turn, so it lands on her feet; the flip system's tuck / settle / release do the rest).
// The plant: a hand SLAP (sfx) + a little dust off the lip. Perf PLAYER & MOVES: LEDGE BOOST ANIM: NEW / OLD (OLD = the boost with no move).
const LVA = { mode: (() => { try { return localStorage.getItem('santa.lva') === 'OLD' ? 'OLD' : 'NEW'; } catch (e) { return 'NEW'; } })(), fast: 7.5, reach: 1.15, handIn: .14, hands: .24,
  release: .5, pitch: .62, tuckUp: .42, flipAt: -.2, flipRate: 15, inR: 22, outR: 12, last: '' };
function lvStart(P, fx, fz, top, spd0) { if (LVA.mode !== 'NEW') { P.lva = null; return; }
  P.lva = { kind: spd0 > LVA.fast ? 'flip' : 'vault', fx, fz, ex: P.pos.x + fx * HALF, ez: P.pos.z + fz * HALF, top, t: 0, wp: 0, wt: 0, planted: false, off: false, flipped: false, spd0 };
  LVA.last = P.lva.kind + ' @' + spd0.toFixed(1) + ' m/s'; }
const _lvA = new THREE.Vector3(), _lvB = new THREE.Vector3();
function lvIK(dt) { const P = player, L = P.lva; if (!L) return;
  L.t += dt; if (P.kd || P.wr || L.t > 2.5 || !model) { P.lva = null; return; } const B = wrBones(); if (!B) { P.lva = null; return; }
  const rel = P.pos.y - L.top, past = (P.pos.x - L.ex) * L.fx + (P.pos.z - L.ez) * L.fz;   /* her feet vs the top; how far in past the face line */
  if (!L.off && (past > L.release || rel > .9 || P.grounded || (L.kind === 'flip' && rel > LVA.flipAt))) L.off = true;   /* the hands peel off */
  const wantP = !L.off && rel > -LVA.reach ? 1 : 0;
  if (wantP && !L.planted) { L.planted = true; /* THE PLANT: a slap + dust off the lip */
    sfxSet('imp_knock', .32, 1.5, 1.8); sfxSet('land', .18, 1.6, 1.9);
    gravFx(() => { for (let q = 0; q < 7; q++) { const s = (q % 2 ? 1 : -1) * LVA.hands, p = new THREE.Vector3(L.ex + L.fx * LVA.handIn - L.fz * s, L.top + .04, L.ez + L.fz * LVA.handIn + L.fx * s);
      puff(p, new THREE.Vector3(rand(-1, 1) - L.fx * .6, rand(.3, .9), rand(-1, 1) - L.fz * .6), rand(.3, .5), .12, .45, facH(0xcfc4b0), facH(0x8a8174), false, .5, 3); } }); }
  if (L.kind === 'flip' && L.off && !L.flipped && !P.grounded) { L.flipped = true; flipStart(null); const F = P.aflip; if (F) { F.settle = 1; F.tgt = 6.2832; F.finish = LVA.flipRate; } }   /* the HANDSPRING's flip */
  const wantT = L.kind === 'vault' && !P.grounded && (wantP || (L.off && P.vel.y > -2.5 && rel > -.1)) ? 1 : 0;
  L.wp = damp(L.wp, wantP, wantP ? LVA.inR : LVA.outR, dt); L.wt = damp(L.wt, wantT, wantT ? LVA.inR * .7 : LVA.outR, dt);
  if (P.grounded && L.wp < .01 && L.wt < .01) { P.lva = null; return; }
  if (P.aflip) return;   /* the flip owns the body */
  const kp = L.wp * L.wp * (3 - 2 * L.wp), kt = L.wt * L.wt * (3 - 2 * L.wt);
  if (kt > .002) { const th = LVA.pitch * kt, h = .95; model.rotation.x += th; model.position.y += h - h * Math.cos(th); model.position.z -= h * Math.sin(th); }   /* over the hands, about her hips */
  model.updateMatrixWorld(true); const rx = -L.fz, rz = L.fx;
  if (kp > .002) for (const [sd, S] of [[-1, 'Left'], [1, 'Right']]) {   /* the hands flat on the lip */
    _wrPt.set(L.ex + L.fx * LVA.handIn + rx * sd * LVA.hands, L.top + .03, L.ez + L.fz * LVA.handIn + rz * sd * LVA.hands); _wrIkW(_wrPt, _wrTw);
    _wrPl.set(-L.fx * .5 + rx * sd * .6, -.2, -L.fz * .5 + rz * sd * .6); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'Arm'], B[S + 'ForeArm'], B[S + 'Hand'], _wrTw, _wrPw, kp); }
  if (kt > .002) { B.Hips.getWorldPosition(_lvA); for (const [sd, S] of [[-1, 'Left'], [1, 'Right']]) {   /* the knees tucked up under her */
    _lvB.set(_lvA.x + L.fx * .18 + rx * sd * .13, _lvA.y - (.92 - LVA.tuckUp), _lvA.z + L.fz * .18 + rz * sd * .13);
    _wrPl.set(L.fx, .3, L.fz); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'UpLeg'], B[S + 'Leg'], B[S + 'Foot'], _lvB, _wrPw, kt); } } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'LEDGE BOOST ANIM: ' + (LVA.mode === 'NEW' ? 'NEW (vault / handspring)' : 'OLD (boost only)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LVA.mode = LVA.mode === 'NEW' ? 'OLD' : 'NEW'; try { localStorage.setItem('santa.lva', LVA.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (window.JAX) window.JAX.lva = { LVA, WVAULT, WR, pop: (top, spd) => { const P = player; P.vel.set(0, 0, spd || 0); return wrPop(P, { nx: 0, nz: -1, t: WR.time, top: top ?? P.pos.y + 1.6 }, false); } }; }, 0);

// TAKEOFF + LANDING GIVE (build 614, his: "the change from walking to going up has no transition. It doesn't feel smooth at all"): the physics still fires on
// the press; the drawn body dips a few cm as she pushes off (SQ.jump: a half-sine over its first .12 s) and sinks into a landing (SQ.land, deeper the faster
// she came down -- 10_update's landing dip, now eased in instead of a one-frame drop; the hard landing's own crouch, HLAND, takes the big ones)
const SQ = { jump: { d: .07, T: .12 } };
function sqPose(P) { if (P.kd || P.wr || P.slideT > 0 || P.rollT > 0) return; let dy = 0;
  if (!P.grounded && P.jumps === 1 && P.jumpT < SQ.jump.T) dy += SQ.jump.d * Math.sin(Math.PI * P.jumpT / SQ.jump.T);
  /* the landing's give: 10_update's P.dip (now eased in) */
  if (dy) model.position.y -= dy; }

// (build 626) a fresh hold after the SUBTLE boots died out: they come back for one more slow fall (straight to the sink -- no lift, no level hold)
function bootRepress(P, raw) { if (P.grounded) { P.hrWas = false; return; } if (raw && !P.hrWas && P.bjSpent && HCATCH.again) { P.bjSpent = false; P.bjT = BOOTJ.JET.time; P.bht = (HCATCH.hold === 'LEVEL' ? bj().hold : 0) + .001; P.hlArm = false; } P.hrWas = raw; }

// HOVER DEBUG (build 626, perf PLAYER & MOVES): a live line top-centre -- why a held jump does or does not light the boots, for a phone report
const HDBG = { el: null, t: 0 };
function hovDbg(P, raw, holdJ, want, dt) { if (!HCATCH.dbg || selecting) { if (HDBG.el) HDBG.el.style.display = 'none'; return; }
  if (holdJ || (want && raw)) for (const q of [pads.L, pads.R]) if (q.id !== null) q.boots = 1; /* (build 632) which press actually lit the boots */
  if (!HDBG.el) { HDBG.el = document.createElement('div'); HDBG.el.style.cssText = 'position:fixed;left:6px;right:6px;top:44%;z-index:40;pointer-events:none;font:700 11px/1.35 ui-monospace,monospace;color:#cff;background:rgba(0,0,0,.6);padding:4px 7px;border-radius:7px;white-space:pre-wrap;word-break:break-word;text-align:left'; document.body.appendChild(HDBG.el); }
  HDBG.el.style.display = 'block'; if ((HDBG.t -= dt) > 0) return; HDBG.t = .08;
  const f = p => !p || p.id === null ? 'up' : ((performance.now() - p.t0) / 1000).toFixed(2) + 's aj' + (p.t0 > P.jumpAt - 120 ? 1 : 0) + ' tr' + p.trav.toFixed(2) + (p.pend ? ' FLICK' : '') + (p.holdOK ? ' LATCH' : '');
  HDBG.el.textContent = (P.grounded ? 'GROUND' : 'AIR') + ' j' + P.jumps + ' fuel ' + JET.fuel.toFixed(1) + ' HELD ' + (raw ? 1 : 0) + ' BOOTS ' + (holdJ ? 1 : 0) + ' want ' + (want ? 1 : 0) + (P.bjSpent ? ' SPENT' : '') + ' vy ' + P.vel.y.toFixed(1) + ' | L ' + f(pads.L) + ' | R ' + f(pads.R)
    + '\nboots phase ' + (P.bph || '-') + ' armed ' + (P.hlArm ? 1 : 0) + ' lifts ' + (P.hlN || 0) + ' bht ' + (P.bht || 0).toFixed(2) + ' grav x' + (P.bgm ?? 1).toFixed(2) + ' vyIn ' + (P.vyIn ?? 0).toFixed(1) + (P.wr ? ' WALLRUN' : '') + (P.slam ? ' SLAM' : '') + (P.mel ? ' MELEE' : '') + (P.aflip ? ' FLIP' : '') + (P.kd ? ' KD' : '') + ' ' + BOOTJ.mode
    + '\nLAST AIR PRESSES (newest first):\n' + (AIRLOG.length ? AIRLOG.map(r => r.txt).join('\n') : '-') + '\ncancels ' + (TDBG.cancel || 0) + ' hud ' + TDBG.hud + ' drops ' + TDBG.drop + ' stale ' + TDBG.stale; }
setTimeout(() => { if (typeof perfRow !== 'function') return;
  for (const [lbl, key, vals, ls] of [['DODGE FX', 'mode', ['SWIRL', 'STREAK', 'BOTH'], 'santa.dgfx'], ['DODGE SWIRL ON', 'where', ['DODGES', 'AIR'], 'santa.dgwhere']]) { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + (key === 'where' ? (DGM.where === 'AIR' ? 'DODGES + AIR FLIP' : 'DODGES') : DGM[key]); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DGM[key] = vals[(vals.indexOf(DGM[key]) + 1) % vals.length]; try { localStorage.setItem(ls, DGM[key]); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'DODGE FX TINT: ' + (DGM.tint ? 'ON (her hue, gentle)' : 'OFF (his colours)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DGM.tint = !DGM.tint; try { localStorage.setItem('santa.dgtint', DGM.tint ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'DODGE FX STYLE: ' + DG2.mode + (DG2.mode === 'NEW' ? ' (electric, light roll)' : DG2.mode === 'BIG' ? ' (electric, 1372 full roll)' : ' (streak + swirl)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DG2.mode = DG2.mode === 'NEW' ? 'BIG' : DG2.mode === 'BIG' ? 'OLD' : 'NEW'; try { localStorage.setItem('santa.dgfx2', DG2.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  if (window.JAX) window.JAX.dgfx = { DGM, SWL, DG2, JD, AIRFACE, AIRSW, swl: () => swlStart(player, null), fx: dodgeFx }; }, 0);
