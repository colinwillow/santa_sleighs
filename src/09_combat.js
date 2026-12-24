// ---------------------------------------------------------------- RIBBONS (his: "dynamically rig the little ribbons so they actually move"): each
// cloth chain (ribbon_f_*, ribbon_b_* -- tools/cg_convert.py) is a damped spring per bone, in WORLD space: it swings opposite to the body's
// acceleration, trails behind its speed (the run blows it back), and each bone down the chain lags more. Laid on top of the clip's pose.
const RIB = { k: 60, d: 7, acc: .01, drag: .028, max: .7, grow: .35 };
const _rw = new THREE.Vector3(), _ra = new THREE.Vector3(), _rq = new THREE.Quaternion();
function ribbonSim(rec, dt) {
  const P = player; dt = Math.min(dt, .05);
  const ax = (P.vel.x - (P.rvx ?? P.vel.x)) / Math.max(dt, 1e-3), az = (P.vel.z - (P.rvz ?? P.vel.z)) / Math.max(dt, 1e-3), ay = (P.vel.y - (P.rvy ?? P.vel.y)) / Math.max(dt, 1e-3);
  P.rvx = P.vel.x; P.rvz = P.vel.z; P.rvy = P.vel.y;
  model.updateMatrixWorld(true);
  for (const key in rec.rib) {
    const chain = rec.rib[key]; if (!chain) continue;
    const S = rec.ribS = rec.ribS || {}, st = S[key] = S[key] || chain.map(() => ({ x: 0, z: 0, vx: 0, vz: 0 }));
    chain.forEach((b, k) => { if (!b) return; const sp = st[k], g = 1 + k * RIB.grow;
      // the target swing (a horizontal vector, radians): away from acceleration, back from velocity; a jump's rise lifts it all
      let tx = clamp(-ax * RIB.acc * g - P.vel.x * RIB.drag * g, -RIB.max, RIB.max), tz = clamp(-az * RIB.acc * g - P.vel.z * RIB.drag * g, -RIB.max, RIB.max);
      const lift = clamp(-ay * .004 - P.vel.y * .03, -.6, .6) * g; const fl = Math.hypot(tx, tz) || 1; tx += tx / fl * Math.max(0, lift); tz += tz / fl * Math.max(0, lift);
      sp.vx += ((tx - sp.x) * RIB.k - sp.vx * RIB.d) * dt; sp.vz += ((tz - sp.z) * RIB.k - sp.vz * RIB.d) * dt;
      sp.x += sp.vx * dt; sp.z += sp.vz * dt;
      const ang = Math.hypot(sp.x, sp.z); if (ang < 1e-4) return;
      // swing the hanging bone's tip toward (x, z): rotate about down x dir
      _ra.set(-sp.z, 0, sp.x).normalize(); // = cross(down, dir) for a bone hanging down
      _rq.setFromAxisAngle(_ra, ang / (k + 1) * (k ? 1 : .8));
      b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq);
      b.quaternion.copy(_pq.invert().multiply(_rq.multiply(_wq))); b.updateMatrixWorld(true);
    });
  }
}

// ---------------------------------------------------------------- the pickaxe (melee + mining)
// Clips: Mixamo's axe "Downward Attack" (chop) and "Right To Left Attack" (sweep), played from their wind-up to just past the
// impact. Impact times measured as the right hand's peak speed (tools/swingspeed.py): chop .88 s, sweep 1.0 s.
const SWING = { from: .45, speed: 1.6, chain: .2, reach: 1.25, radius: .8 };
const swinging = () => player.swingT < SWING.dur || !!player.mel;
SWING.dur = (1.3 - SWING.from) / SWING.speed;
SWING.hitChop = (.88 - SWING.from) / SWING.speed; SWING.hitSweep = (1.0 - SWING.from) / SWING.speed;
const pick = new THREE.Group(), pickParts = new THREE.Group(), swordParts = new THREE.Group(), swordPivot = new THREE.Group(); swordPivot.add(swordParts);
{
  const woodM = new THREE.MeshStandardMaterial({ color: 0x7a4f2a, roughness: .8 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: .35, metalness: .8 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .8, 8), woodM); handle.position.y = .25;   // the fist holds it .15 from the butt
  const headM = new THREE.Mesh(new THREE.CylinderGeometry(.03, .045, .5, 8), steel); headM.rotation.z = Math.PI / 2; headM.position.y = .62;
  const tipA = new THREE.Mesh(new THREE.ConeGeometry(.032, .16, 8), steel); tipA.rotation.z = -Math.PI / 2; tipA.position.set(.32, .62, 0);
  const tipB = new THREE.Mesh(new THREE.BoxGeometry(.12, .06, .05), steel); tipB.position.set(-.3, .62, 0);
  pickParts.add(handle, headM, tipA, tipB); pick.add(pickParts, swordPivot);
  pick.traverse(o => { if (o.isMesh) o.castShadow = true; });
  pick.visible = false;
}
// ---------------------------------------------------------------- THE AIR FLIPS (his, build 65: Korajin's -- "when you double jump he just
// keeps flipping until he hits the ground... move the left stick and he does crazy front flips, side flips... and while aiming, flick the
// left stick: side flip left / right, front flip, backflip, always pointing forward"). Ported from Korajin's AFLIP: the body holds his
// TUCK pose while CODE turns her about her middle (any axis); the turn keeps going while she is airborne and, AFLIP.settle s before she
// lands, finishes on the nearest whole turn so she touches down upright. The stick picks the axis; another flick that way adds a turn;
// circling the left stick spins her faster.
const EVADE = { h: 14, v: 8, t: .62 }; // the evade flip's carry speed, its hop, how long the carry holds
const AFLIP = { outT: .3, aimHold: .22, rate: 9.5, more: 5, pop: 5.5, spinStick: 1.4, settle: .3, hip: .9, strafeV: 8.5, strafeH: 6 };
function flipStart(d, P = player) { // d: a world direction on the ground (null = a front flip)
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let ax = 'x', sg = 1;
  if (d && d.lengthSq() > .01) { const fw = d.x * fx + d.z * fz, lf = d.x * fz - d.z * fx; // +lf = toward her LEFT (+X)
    if (Math.abs(fw) >= Math.abs(lf)) { ax = 'x'; sg = fw >= 0 ? 1 : -1; } else { ax = 'z'; sg = lf > 0 ? -1 : 1; } }
  if (P.aflip && P.aflip.ax === ax && Math.sign(P.aflip.w) === sg && !P.aflip.settle) { P.aflip.w += sg * AFLIP.more; return; } // another flick the same way: more turn
  if (P.aflip && !P.aflip.settle) P.aflip.th = Math.round(P.aflip.th / 6.283) * 6.283; // a new axis starts from upright-ish
  P.aflip = { ax, th: 0, w: sg * AFLIP.rate, settle: 0, tgt: 0, la: null, t0: clock };
  P.flipT = 9; if (!sfxSet('whoosh', .5, 1.05, 1.25)) sfxWhoosh();
}
// (build 436, his: "if I hold while already doing a flip early in it, she ROTATES BACK. If a flip has started, it should always FINISH that flip, then go
// to standing. It should never cut it short or go backwards" + "jetpacking, you should always be on your FEET"): the held-jump hover and the jetpack
// thrust FINISH a flip in progress -- on in its own direction to the next whole turn (the one the landing settle was already aiming at, if it had begun),
// at no less than its own rate (never the 411 ease the shorter way, which unwound an early flip), the tuck held through it; then the flip ends and the
// upright float / jetpack pose takes over (08 animate). A flip already within a hair of upright just completes.
function flipFinish(P = player) { const F = P.aflip; if (!F || F.finish) return;
  /* (build 601, his: "half the time the double jump doesn't do a flip"): a flip finished in its first frames (a jump HELD through the double -- the touch
     hold-double, Space, the pad's A) rounded to 0 turns and ended upright at once; it now always completes at least one whole turn */
  const T = 6.2832, sg = Math.sign(F.w || 1); let n = sg > 0 ? Math.ceil(F.th / T - .005) : Math.floor(F.th / T + .005); if (n * sg < 1) n = sg;
  let tgt = F.settle && !F.fast && Math.sign(F.tgt - F.th) !== -sg && Math.abs(F.tgt) >= T * .99 ? F.tgt : n * T;
  F.tgt = tgt; F.settle = 1; F.fast = 0; F.finish = Math.max(Math.abs(F.w), AFLIP.rate); }
function floorBelow(x, z, y) { // the solid top under (x, z): static boxes, ground AND blocks
  let top = groundUnder(x, z, y);
  for (let j = Math.floor(y / CELL); j >= 0 && (j + 1) * CELL > top; j--) if (cellAt(x, (j + .5) * CELL, z)) { top = Math.max(top, (j + 1) * CELL); break; }
  return top;
}
function flipStep(dt) {
  const P = player, F = P.aflip; if (!F) return;
  if (typeof lrollStep === 'function' && lrollStep(P, F, dt)) return; /* (05zt LAND ROLL: TUCK) the flip's ground leg */
  if (P.grounded && typeof AIRLAND !== 'undefined' && AIRLAND.mode === 'ROLL' && !F.finish && !F.fast) { const T = 6.2832, off = Math.abs(F.th - Math.round(F.th / T) * T); if (off > AIRLAND.near) { if (typeof LROLL !== 'undefined' && LROLL.mode === 'TUCK' && lrollTuck(P, P.vel, F)) return; if (typeof landRoll === 'function') landRoll(P, P.vel); } } /* (1784) down mid-turn: the roll out */
  if (P.grounded || P.kd || P.slam || P.downT > 0) { P.aflip = null; P.evadeT = 0; P.flipOutT = AFLIP.outT; return; } /* (the stuck tuck) a landing releases it fast too */
  // (build 167, his: "in the air, if I start shooting she should go into her shooting pose, not keep flipping"): shooting / aiming breaks the
  // flip -- she snaps upright in ~.12 s (an EVADE flip plays out its first .45 s first, so the dodge still reads)
  /* (his: "in KORAJIN the flips continue until you hit the ground ... flip kick, flip kick, flip kick") a right-stick FLICK reads as aiming for a few
     frames -- only a HELD aim / shot (AFLIP.aimHold s) breaks the flip, and never during an air kick */
  P.aimHoldT = (input.firing || input.aiming || P.holdUp) && !P.mel ? (P.aimHoldT || 0) + dt : 0;
  if (((F.dj && typeof FLIPLOOP !== 'undefined' && FLIPLOOP.mode === 'LAND' && (P.aimHoldT > AFLIP.aimHold || P.fireCd > -.3)) || (typeof airActBusy === 'function' && airActBusy(P) && (P.mel || (typeof QN !== 'undefined' && QN.held) || (typeof nadeShown !== 'undefined' && nadeShown) || (typeof gb !== 'undefined' && gb) || (typeof AD !== 'undefined' && AD.ft >= 0))) || (JETFLIP.mode === 'STOP' && (JET.on || P.hoverOn || P.jetHov) && clock - F.t0 > .12)) && !F.finish) { flipFinish(P); F.finish = Math.max(F.finish, 18); }   /* (2027, Colin) + the JETPACK or the JET-FEET hover firing: the turn finishes forward, then upright (JETPACK FLIP: STOP) */ /* (1742) a SHOT ends the double-jump loop: the turn FINISHES forward, fast, never snapped / unwound */
  else if (P.aimHoldT > AFLIP.aimHold && !F.fast && !F.finish && clock - F.t0 > .45 && F.ax !== 'z' /* (build 415) a SIDE flip keeps going while she shoots forward through it */) { F.fast = 1; F.settle = 1; F.tgt = Math.round(F.th / 6.283) * 6.283; }
  /* (his: the AIR BARREL ROLL 'at the END she HOLDS the TUCK ... especially since she's shooting') a SIDE flip while she SHOOTS is one barrel roll: it finishes
     its turn at its own rate (flipFinish: at least one whole turn), then releases -- it no longer rolls on toward the ground and settles slowly */
  F.age = (F.age || 0) + dt; if (F.ax === 'z' && !F.finish && !F.fast && P.aimHoldT > AFLIP.aimHold && F.age > .05) { flipFinish(P); const T = 6.2832, n = Math.round(F.th / T); if (n !== 0 && Math.abs(F.th - n * T) < .6) F.tgt = n * T; /* the NEAREST whole turn (a hair back is the unroll), never a second whole roll */ }   /* (its own age: the game clock does not tick every frame) */
  if (F.finish) { const dd = F.tgt - F.th; F.th += Math.sign(dd) * Math.min(Math.abs(dd), (FFIN.ease ? Math.max(3, Math.min(F.finish * .6, Math.abs(dd) * 7)) : F.finish) * dt);   /* (Colin, Dec 16: 'she just sort of teleports to the new rotation') FLIP FINISH EASE: slower, easing out into upright */ if (Math.abs(dd) < .005) { F.th = F.tgt; P.aflip = null; P.flipT = 9; P.flipOutT = AFLIP.outT; } return; } // (build 436) see flipFinish
  if (F.fast) { const dd = F.tgt - F.th; F.th += Math.sign(dd) * Math.min(Math.abs(dd), (FFIN.ease ? Math.max(3, Math.min(14, Math.abs(dd) * 7)) : 26) * dt); if (Math.abs(dd) < .01) { P.aflip = null; P.flipOutT = AFLIP.outT; } return; }
  const drop = Math.max(0, P.pos.y - floorBelow(P.pos.x, P.pos.z, P.pos.y + .1));
  const tl = (P.vel.y + Math.sqrt(Math.max(0, P.vel.y * P.vel.y + 2 * GRAV * drop))) / GRAV; // seconds until she lands
  const mv = input.move, mag = Math.hypot(mv.x, mv.y), la = Math.atan2(mv.x, mv.y);
  if (mag > .5 && F.la != null) { const da = Math.abs(Math.atan2(Math.sin(la - F.la), Math.cos(la - F.la))); if (da < 1.2) F.w += Math.sign(F.w || 1) * da * AFLIP.spinStick; }
  F.la = mag > .5 ? la : null;
  // (build 432, his: "I was NOT talking about her flip rotation ... I was talking about her FALL"): 401 / 403 / 430's settle rewrites reverted --
  // the flip is back exactly as before 403 (full rate until AFLIP.settle s out, then the rest of the turn onto the nearest whole one); 413's hover kept
  if (typeof AIRLAND !== 'undefined' && AIRLAND.mode === 'ROLL' && !F.settle && tl <= AFLIP.settle && !F.roll) { const T = 6.2832, pred = F.th + F.w * tl, k = F.w >= 0 ? Math.ceil(F.th / T - .02) : Math.floor(F.th / T + .02); if (Math.abs(pred - k * T) > AIRLAND.near) F.roll = 1; } /* (1784) no settle unless the landing is near upright: on at her rate, a roll on touchdown */
  if (F.roll) { F.th += F.w * dt; return; }
  if (tl > AFLIP.settle && !F.settle) F.th += F.w * dt;
  else { if (!F.settle) { F.settle = 1; let k = F.w >= 0 ? Math.ceil(F.th / 6.283 - .02) : Math.floor(F.th / 6.283 + .02); if (F.dj && typeof FLIPLOOP !== 'undefined' && FLIPLOOP.mode === 'LAND' && !(typeof AIRLAND !== 'undefined' && AIRLAND.mode === 'ROLL')) { const fr = Math.abs(F.th / 6.283 - Math.trunc(F.th / 6.283)); if (fr < .5 && Math.abs(F.th) > 3) k = Math.trunc(F.th / 6.283); } F.tgt = k * 6.283; } /* (1742) a looping double-jump flip lands on the NEARER upright: past half on forward, under half eased back */
    const dd = F.tgt - F.th; F.th += Math.sign(dd) * Math.min(Math.abs(dd), Math.abs(dd) / Math.max(tl, dt) * dt);
    if (Math.abs(F.tgt - F.th) < .005) { F.th = F.tgt; P.aflip = null; P.flipT = 9; P.flipOutT = AFLIP.outT; } } /* (his) upright = the flip is OVER: the tuck releases into the live air pose (a hover / a slow fall used to hold it until the ground) */
}
setTimeout(() => { if (window.JAX) window.JAX.flipStart = (d) => flipStart(d); }, 0); /* (debug) a flip on demand */
const HARD = { at: -11, big: -24 }; // a landing faster than `at` m/s is HARD (dust + shake + thud), full at `big`
const SLAM = { lowH: 2.5, highH: 16, v: 24, R: 2.6, crater: 1.25, dmg: 2, hang: .16, imp: .73, after: .36, afterRate: 1.2 }; // imp = the blow in his overhead: hand top .33 s, lowest .75 s (measured, build 69)
// THE HEIGHT SLAM (his, build 131: "the higher you slam from the more powerful... earth shattering... a hefty plasma ripple, not a 2-D
// ring, particles like the bombs, linked to the height"): `k` = 0 at SLAM.lowH m of drop, 1 at SLAM.highH (a jetpack / bazooka-jump height).
// It scales the reach, the crater, the damage, the shake, the sound, and the PLASMA: a low ground ripple of glowing plasma running out in
// two waves, a burst column, sparks, rock chunks and a flash -- the 2-D ring is gone. `SLAMFX` holds the colours (a future custom-slam slot).
const SLAMFX = { core: 0xe0fbff, edge: 0x30d8ff, hot: 0xff5ad8, dust: [0xcfc4b0, 0x8a8174] };
// SLAM BREAKS BLOCKS (build 675, his: "then you could go through the top of the building and just literally crush all the way down to the bottom of the
// building"): while the air slam drives her down, the column under her (her body width: SLB.w offsets each way, from her knees to the step ahead along
// her fall, which grows with her speed) breaks every frame, so she never lands on a block -- she crushes down until the ground / a STATIC floor / the
// street, then the slam lands with its height measured from where she started (a 20 m smash-down = the full earth-shattering slam). Per block: 1 debris
// piece (2 now and then: the debris caps hold -- 03 MAXDEB ring, Rapier's cap), the material crunch (throttled), a plasma kick + dust round her
// every SLB.kick s, the 'tn' online sync, markHit (regrowth waits). What the shaft leaves unsupported falls: ONE collapse() flood on landing (a
// flood per frame over a whole building cost up to ~15 ms; a shaft leaves nothing above her unsupported until she lands). SLAM BREAKS BLOCKS ON / OFF on the perf panel, remembered (santa.slamblk). Not in her local gravity.
const SLB = { on: false /* (888) was true: a slam never passes through a roof / floor -- it stops on the first surface below (his: the slam went all the way down THROUGH the building) */, w: [-.45, -.15, .15, .45], kick: .1, sids: new Set(), colT: 0, kickT: 0, n: 0, ms: 0, msMax: 0, deb: 0 };
SLB.on = true; try { if (localStorage.getItem('santa.slamblk3') === '0') SLB.on = false; } catch (e) {} /* (1378, his: 'I used to fly above a building, slam down and plough all the way to the street') back ON by default (888 had turned it off at his ask then); a fresh key: santa.slamblk3 */
function slamCarve(P, dt) {
  if (!SLB.on || GF.local || !P.slam || P.slam.t < SLAM.hang || P.vel.y > -1) return;
  const t0 = performance.now(), x = P.pos.x, z = P.pos.z, yTop = P.pos.y + .45, yBot = P.pos.y + P.vel.y * dt * 1.5 - .35, gone = [], hit = new Set(); let mat = null, n = 0;
  for (let y = yTop; y >= yBot; y -= CELL * .7) for (const sx of SLB.w) for (const sz of SLB.w) {
    const ci = Math.floor((x + sx) / CELL), cj = Math.floor(y / CELL), ck = Math.floor((z + sz) / CELL); if (cj < 0) continue;
    const cl = cells.get(key(ci, cj, ck)); if (!cl) continue;
    const cx = (ci + .5) * CELL, cy = (cj + .5) * CELL, cz = (ck + .5) * CELL;
    for (let q = Math.random() < .3 ? 2 : 1; q > 0; q--) { spawnDebris(cx, cy, cz, (cx - x) * rand(4, 8) + rand(-1.5, 1.5), rand(1.5, 5), (cz - z) * rand(4, 8) + rand(-1.5, 1.5), cl.color, CELL * rand(.35, .65), rand(1.5, 3), 10, cl.fam); SLB.deb++; }
    if (!mat) mat = cellSurf(cl); lootCell(cl, cx, cy, cz); hit.add(cl.sid); SLB.sids.add(cl.sid); gone.push(ci, cj, ck); removeCell(cl); n++; }
  { const R = typeof propAt === 'function' && propAt(_sP.set(x, P.pos.y - .2, z), .2); if (R && R.alive) { smashProp(R, new THREE.Vector3(0, -1, 0)); n++; } }
  if (typeof voxCarve === 'function' && typeof VOX !== 'undefined' && VOX && VOX.on && voxCarve(_sP.set(x, P.pos.y - .4, z), .7, new THREE.Vector3(0, -1, 0), 16)) n++;
  if (n) { SLB.n += n; markHit(hit); cellsDirty(); if (gone.length && typeof netTunnel === 'function') netTunnel(gone);
    if (SLSND.on) sfxImpact(mat === 'metal' ? 'metal' : mat === 'wood' ? 'wood' : 'stone', n >= 6); else sfxSet('crash', .5, .9, 1.1); /* (06 throttles it) */
    shk('misc', .25); SLB.kickT -= dt;
    if (SLB.kickT <= 0) { SLB.kickT = SLB.kick; if (typeof warpBlast === 'function') { WARP.slide = true; warpBlast(_sP.set(x, P.pos.y - .3, z), 1.3, .5, 'plasma', '', 1); WARP.slide = false; }
      for (let q = 0; q < 6; q++) { const a = rand(0, 6.283); puff(_sP.set(x, P.pos.y, z), new THREE.Vector3(Math.sin(a) * rand(2, 4), rand(0, 1.5), Math.cos(a) * rand(2, 4)), rand(.4, .7), .25, .9, SLAMFX.dust[0], SLAMFX.dust[1], false, .55, 3); } } }
  const ms = performance.now() - t0; SLB.ms += ms; SLB.msMax = Math.max(SLB.msMax, ms); }
// (1378) she touched down on blocks mid-slam: the cells under her whole footprint (one course down) go, as slamCarve does; true = something went (keep falling)
function slamDig(P) { if (!SLB.on || GF.local || !P.slam || P.slam.t < SLAM.hang) return false; const x = P.pos.x, z = P.pos.z, gone = [], hit = new Set(); let n = 0;
  for (const y of [P.pos.y - .2, P.pos.y - .2 - CELL]) for (const sx of SLB.w) for (const sz of SLB.w) { const ci = Math.floor((x + sx) / CELL), cj = Math.floor(y / CELL), ck = Math.floor((z + sz) / CELL); if (cj < 0) continue;
    const cl = cells.get(key(ci, cj, ck)); if (!cl) continue; const cx = (ci + .5) * CELL, cy = (cj + .5) * CELL, cz = (ck + .5) * CELL;
    spawnDebris(cx, cy, cz, (cx - x) * rand(4, 8), rand(1.5, 5), (cz - z) * rand(4, 8), cl.color, CELL * rand(.35, .65), rand(1.5, 3), 10, cl.fam); lootCell(cl, cx, cy, cz); hit.add(cl.sid); SLB.sids.add(cl.sid); gone.push(ci, cj, ck); removeCell(cl); n++; }
  if (n) { SLB.n += n; markHit(hit); cellsDirty(); if (typeof netTunnel === 'function') netTunnel(gone); shk('misc', .25); } return n > 0; }
/* (2042, Colin on live 2041: "he never meant pass through them") BUILDINGS: she COLLIDES as always (the skates' wall test is now SWEPT: no tunnelling through a thin wall
   at speed, no popping out on top). Faster than CRASH.v (x sqrt of the hero's mass) a wall hit CRASHES: the blocks there break -- a hole CRASH.dent m a m/s over
   the threshold, x mass, up to CRASH.dentMax m -- and she stops with a bounce + a camera kick. The WRECKING BALL: during a melee swing or a slide, faster than
   CRASH.vSmash, she SMASHES THROUGH -- the blocks blown out along her line (the same block break + debris as a blast, capped a hit), a shock ring, and she comes
   out the far side keeping most of her speed. Only block cells: a static structure is never broken. Perf PLAYER & MOVES: CRASH INTO BUILDINGS. */
const CRASH = { on: (() => { try { return localStorage.getItem('santa.crash2') !== '0'; } catch (e) { return true; } })(), v: 13, vSmash: 9, vBike: 11, dent: .09, dentMax: 2.2, loss: .05, sids: new Set(), n: 0, hits: 0, smash: 0, fxT: 0, lastT: -1e9, cd: 600 };   /* cd: a crash, then a wall for this long (no digging through by hitting it every frame) */
function crashMass() { try { return 1 + heftK() * 1.5; } catch (e) { return 1; } }
/* break the cells in a box (x0..x1, y0..y1, z0..z1); vx / vz her velocity (the debris flies along it): the count */
function crashBox(x0, y0, z0, x1, y1, z1, vx, vz) { let n = 0; const i0 = Math.floor(x0 / CELL), i1 = Math.floor(x1 / CELL), k0 = Math.floor(z0 / CELL), k1 = Math.floor(z1 / CELL), j0 = Math.max(0, Math.floor(y0 / CELL)), j1 = Math.floor(y1 / CELL);
  for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) { const cl = cells.get(key(i, j, k)); if (!cl) continue; const cx = (i + .5) * CELL, cy = (j + .5) * CELL, cz = (k + .5) * CELL;
    if (n < 18) spawnDebris(cx, cy, cz, vx * rand(.35, .75) + rand(-2.5, 2.5), rand(1, 4.5), vz * rand(.35, .75) + rand(-2.5, 2.5), cl.color, CELL * rand(.35, .6), rand(1.5, 3), 10, cl.fam);
    try { lootCell(cl, cx, cy, cz); } catch (e) {} CRASH.sids.add(cl.sid); removeCell(cl); n++; }
  if (n) { CRASH.n += n; CRASH.hits++; cellsDirty(); shk('misc', Math.min(.6, .2 + n * .02)); try { sfxSet('imp_knock', Math.min(1, .45 + n * .03), .75, .95); } catch (e) {} haptic(30);
    setTimeout(() => { if (CRASH.sids.size) { const S = new Set(CRASH.sids); CRASH.sids.clear(); try { markHit(S); collapse(S); } catch (e) {} } }, 0); }
  return n; }
/* along a direction from (x, z): break a body-sized hole len m deep (stops at a static structure): the blocks broken */
function crashLine(x, y, z, ux, uz, len, vx, vz) { let n = 0; for (let d = 0; d <= len; d += .4) { const cx = x + ux * d, cz = z + uz * d, r = .5; if (crashStaticAt(cx - r, y + .15, cz - r, cx + r, y + 1.95, cz + r)) break; n += crashBox(cx - r, y + .15, cz - r, cx + r, y + 1.95, cz + r, vx, vz); } return n; }
function crashFx(x, y, z, ux, uz, big) { const now = performance.now(); if (now - CRASH.fxT < 250) return; CRASH.fxT = now; try { ringFx(new THREE.Vector3(x, y + 1, z), { kind: 'shock', r: big ? 2.6 : 1.6, T: big ? .4 : .3, normal: new THREE.Vector3(-ux, 0, -uz), tint: facH([1.6, .95, .55]), sparks: big ? 12 : 6 }); } catch (e) {}
  shk('super', big ? .7 : .45); try { sfxSet('imp_knock', big ? 1 : .8, .7, .9); if (big) sfxBoom(.6, 4); } catch (e) {} haptic(big ? 60 : 35); }
/* (on foot / a melee strike off the skates) the WRECKING BALL ahead of her this step: before she moves into it */
function crashSmashFoot(P, dt) { if (!CRASH.on || !(P.mel || P.swingT < SWING.dur || P.slideT > 0)) return; const hs = Math.hypot(P.vel.x, P.vel.z), m = crashMass(); if (hs * Math.sqrt(m) < CRASH.vSmash) return; const ux = P.vel.x / hs, uz = P.vel.z / hs, ahead = hs * dt + .6;
  const hx = P.pos.x + ux * ahead, hz = P.pos.z + uz * ahead; if (!solidAt(new THREE.Vector3(hx, P.pos.y + 1, hz))) return; const n = crashLine(P.pos.x + ux * .3, P.pos.y, P.pos.z + uz * .3, ux, uz, ahead + 1.2, P.vel.x, P.vel.z);
  if (n) { CRASH.smash++; crashFx(hx, P.pos.y, hz, ux, uz, true); const k = Math.max(.75, 1 - n * .008 / m); P.vel.x *= k; P.vel.z *= k; } }
function crashStaticAt(x0, y0, z0, x1, y1, z1) { for (const b of STATIC) if (!b.jk && b.max.x > x0 && b.min.x < x1 && b.max.y > y0 && b.min.y < y1 && b.max.z > z0 && b.min.z < z1) return true; return false; }
setTimeout(() => { if (window.JAX) { window.JAX.CRASH = CRASH; CRASH.dbg = { cells, key, CELL }; } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CRASH INTO BUILDINGS: ' + (CRASH.on ? 'ON (over ' + CRASH.v + ' m/s a hit breaks a hole; a melee / slide over ' + CRASH.vSmash + ' smashes through: ' + CRASH.hits + ' hits, ' + CRASH.smash + ' smashes)' : 'OFF (a wall just stops her)'); l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CRASH.on = !CRASH.on; l(); try { localStorage.setItem('santa.crash2', CRASH.on ? '1' : '0'); } catch (er) {} }); perfRow('PLAYER & MOVES', b); }, 0);
function slamCarveEnd() { const t0 = performance.now(); if (SLB.sids.size) { collapse(new Set(SLB.sids)); SLB.sids.clear(); } SLB.colT = 0; SLB.endMs = performance.now() - t0; }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'); row.appendChild(b);
  const lbl = () => b.textContent = 'SLAM BREAKS BLOCKS ' + (SLB.on ? 'ON (crush down through buildings)' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLB.on = !SLB.on; try { localStorage.setItem('santa.slamblk3', SLB.on ? '1' : '0'); } catch (er) {} lbl(); }); }, 0);
function slamImpact(p, h = 1) { try { if (typeof arnBlast === 'function') arnBlast(p, 2.2 + Math.min(4, h * .25), 1.2); } catch (e) {} /* (05y) the slam launches the arena ball */ cyScore('slam', { h }); /* (1013) the score bus (08d): wall-run slams + multi-kill slams */
  const pl = GF.local ? p.clone() : null; if (pl) gfW(p, p); // (build 238) called from her local frame: the crater digs along HER down (pl), everything else at the world point p
  const k = clamp((h - SLAM.lowH) / (SLAM.highH - SLAM.lowH), 0, 1), RR = SLAM.R * (1 + k * 1.6);
  warpSlam(p, k); voxWarpSlam(p, k); /* GRID WARP (03b): the slam hits the grid; (build 278) the voxel planet's too (02b) */
  for (const PR of PROPS) if (PR.alive && Math.hypot(PR.c.x - p.x, PR.c.z - p.z) < RR + .5 && Math.abs(PR.c.y - p.y) < 2) smashProp(PR, PR.c.clone().sub(p));
  for (const G of golems) if (G.alive && G.drop <= 0) { const d = Math.hypot(G.pos.x - p.x, G.pos.z - p.z); if (d < RR && Math.abs(G.pos.y - p.y) < 1.6 + k) { hurtGolem(G, SLAM.dmg + Math.round(k * 3), G.pos.clone().sub(p)); G.vel.y = Math.max(G.vel.y, (7 + k * 6) * (1 - d / RR) + 3); } }
  for (const b of barrels) if (b.alive && b.fuse < 0 && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < RR) b.fuse = rand(.15, .35);
  if (typeof heroBodies === 'function') for (const H of heroBodies()) { const d = Math.hypot(H.p.x - p.x, H.p.z - p.z); if (d < RR + .3 && Math.abs(H.p.y - p.y) < 1.8 + k) heroHurt(H, 3 + Math.round(k * 3), _v.set(H.p.x - p.x, 0, H.p.z - p.z), 'blast', (7 + k * 5) * (1 - d / (RR + .3))); } /* (Colin) the SLAM hits heroes too (12 heroHurt) */
  // the crater: the blocks under and around her feet
  const touched = new Set(), R = SLAM.crater * (1 + k * .9);
  const q = pl || p, _cw = new THREE.Vector3();
  for (let i = Math.floor((q.x - R) / CELL); i <= Math.floor((q.x + R) / CELL); i++) for (let k = Math.floor((q.z - R) / CELL); k <= Math.floor((q.z + R) / CELL); k++)
    for (let j = pl ? Math.floor((q.y - .9) / CELL) : Math.max(0, Math.floor((q.y - .9) / CELL)); j <= Math.floor((q.y + .3) / CELL); j++) {
      if (Math.hypot((i + .5) * CELL - q.x, ((j + .5) * CELL - q.y) * 1.4, (k + .5) * CELL - q.z) > R) continue;
      if (pl) gfW(_cw.set((i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL), _cw); else _cw.set((i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL);
      const cl = cells.get(key(Math.floor(_cw.x / CELL), Math.floor(_cw.y / CELL), Math.floor(_cw.z / CELL))); if (!cl) continue; const x = _cw.x, y = _cw.y, z = _cw.z;
      touched.add(cl.sid); spawnDebris(x, y, z, (x - p.x) * rand(3, 6), rand(4, 9), (z - p.z) * rand(3, 6), cl.color, CELL * rand(.4, .7), rand(2, 4), 10, cl.fam); removeCell(cl);
    }
  if (touched.size) { collapse(touched); markHit(touched); cellsDirty(); }
  const F = SLAMFX, g = p.clone().setY(p.y + .12);
  // the dust skirt (as before, wider with height)
  const nd = 14 + Math.round(k * 10); for (let q = 0; q < nd; q++) { const a = q / nd * 6.283 + rand(-.1, .1), sp = rand(5, 8) * (1 + k * .8); puff(g, new THREE.Vector3(Math.sin(a) * sp, rand(.3, 1.2), Math.cos(a) * sp), rand(.5, .9) * (1 + k * .5), .25, .9 + k, F.dust[0], F.dust[1], false, .6, 3); }
  // the PLASMA RIPPLE: two waves of glowing blobs skimming out along the ground (the second slower + hotter), sized with height
  for (const [n, sp0, life, hot] of [[16 + Math.round(k * 16), 7 + k * 9, .45 + k * .3, false], [k > .15 ? 12 + Math.round(k * 12) : 0, 4 + k * 5, .6 + k * .4, true]])
    for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.08, .08), sp = sp0 * rand(.85, 1.15);
      puff(g, new THREE.Vector3(Math.sin(a) * sp, rand(0, .5 + k), Math.cos(a) * sp), life * rand(.8, 1.2), .35 + k * .3, .9 + k * 1.4, F.core, hot ? F.hot : F.edge, true, .9, 2.2); }
  // the burst column + the core flash-ball of plasma (big slams only)
  const nc = Math.round(k * 14); for (let q = 0; q < nc; q++) puff(g, new THREE.Vector3(rand(-1.2, 1.2), rand(5, 12) * (.5 + k * .7), rand(-1.2, 1.2)), rand(.35, .7), .6, 1.6 + k * 1.4, F.core, F.hot, true, .85, 2.5);
  // sparks
  const ns = 10 + Math.round(k * 22); for (let q = 0; q < ns; q++) puff(g, new THREE.Vector3(rand(-1, 1), rand(.4, 1.6), rand(-1, 1)).multiplyScalar(rand(7, 15) * (.7 + k * .6)), rand(.25, .55), .15, .04, facH(0xffffff), F.edge, true, 1, 1.5, -14);
  // rock chunks
  const nr = 10 + Math.round(k * 14); for (let q = 0; q < nr; q++) spawnDebris(p.x + rand(-.6, .6), p.y + .1, p.z + rand(-.6, .6), rand(-5, 5) * (1 + k), rand(5, 9) * (1 + k * .6), rand(-5, 5) * (1 + k), jitter(0x5f4a30, .08), rand(.1, .25) * (1 + k * .6), rand(1.5, 3), 12);
  flash.color.setHex(F.edge); flash.position.copy(p).y += .8; flash.intensity = 25 + k * 90;
  shk('super', .45 + k * .7);
  sfxSet('slam', .75 + k * .25, .85 - k * .25, .95 - k * .25); sfxSet('land', .8, .7, .8); sfxSet('stone', .6 + k * .4, .6 - k * .15, .8 - k * .2); // (his: "a much more dramatic noise")
  if (k > .35) sfxSet('boom', .45 + k * .45, .75, .9); // a big drop adds a deep blast under it
}
function pickHit(sweep) {
  const P = player;
  const c = P.pos.clone().addScaledVector(P.swingDir, SWING.reach); c.y += sweep ? 1.05 : .6; if (GF.local) gfW(c, c); // (build 230) her frame -> the world's
  let n = 0; const touched = new Set();
  const R = SWING.radius, i0 = Math.floor((c.x - R) / CELL), i1 = Math.floor((c.x + R) / CELL), j0 = Math.max(0, Math.floor((c.y - R) / CELL)), j1 = Math.floor((c.y + R) / CELL), k0 = Math.floor((c.z - R) / CELL), k1 = Math.floor((c.z + R) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
    const cl = cells.get(key(i, j, k)); if (!cl) continue;
    const x = (i + .5) * CELL, y = (j + .5) * CELL, z = (k + .5) * CELL;
    if (Math.hypot(x - c.x, y - c.y, z - c.z) > R) continue;
    touched.add(cl.sid); const col = cl.color;
    for (let q = 0; q < 2; q++) spawnDebris(x + rand(-.1, .1), y, z + rand(-.1, .1), P.swingDir.x * rand(1, 4) + rand(-1.5, 1.5), rand(2, 5), P.swingDir.z * rand(1, 4) + rand(-1.5, 1.5), col, CELL * rand(.25, .5), rand(2, 4), 10, cl.fam);
    removeCell(cl); n++;
  }
  if (touched.size) { collapse(touched); markHit(touched); cellsDirty(); }
  n += voxMelee(c, SWING.radius + .25, gravDir(P.swingDir.clone()), 12); /* (build 252) the pick digs the voxel sandbox (02b) */
  for (const b of barrels) if (b.alive && b.fuse < 0 && Math.hypot(b.pos.x - c.x, b.pos.z - c.z) < .9) b.fuse = .5; // whack a barrel: run!
  for (const G of golems) if (G.alive && Math.hypot(G.pos.x - c.x, G.pos.z - c.z) < 1.2 && Math.abs(G.pos.y + .6 - c.y) < 1.2) { hurtGolem(G, 1, gravDir(P.swingDir.clone())); n++; }
  let hard = false; for (const b of STATIC) if (c.x > b.min.x - .3 && c.x < b.max.x + .3 && c.y > b.min.y && c.y < b.max.y + .3 && c.z > b.min.z - .3 && c.z < b.max.z + .3) hard = true;
  if (n || hard) {
    for (let q = 0; q < 8; q++) puff(c, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.15, .3), .1, .03, facH(0xffffd0), facH(0xffa040), true, 1, 1, -10);
    puff(c, new THREE.Vector3(0, .5, 0), .8, .3, 1, facH(0xbdb3a3), facH(0x8a8174), false, .6, 2);
    shk('melee', n ? .18 : .1); if (!sfxSet('mhit', .55, .9, 1.1)) sfxClink(); if (n) sfxSet('stone', .45, .9, 1.1);
    P.swingT = Math.max(P.swingT - .04, 0); // a tiny hit-stop: the swing hangs on the impact
  }
}

// ---------------------------------------------------------------- MELEE (build 101, ported from KORAJIN -- his: "bring over the melee system...
// the clips are two or three hits per animation and the translation is driven forward per beat... flicking UP on the right stick doing the melee";
// Korajin index.html MELEE / KATANA / STRIKE / SWSEG, SWORD.md "Feel"). A right-stick flick = a strike; the flick's direction picks the chain
// (UP = spin, slash, combo; LEFT / RIGHT = the 360; DOWN standing = slash, overhead, jump attack). Per strike:
//  - the clip is TIME-SCALED to its beat (MEL.clip[..].beat s) and plays in place -- all travel is code;
//  - MAGNETISM: the nearest golem / barrel inside MEL.lock (3.5 m, +-60 deg) is locked; she closes to MEL.arrive short of it, spending the whole
//    travel in the first MEL.lock.front (30%) of the swing at full speed for MEL.carry then easing to 0; no target = a MEL.free (1.25 m) step;
//  - BEATS are MEASURED, not typed: the right hand's speed off the hips, sampled at 30 fps (melPeaks) -- each peak is a beat. Before every
//    later beat (MEL.seg.lead s early) she re-aims at the nearest target and LURCHES toward it (MEL.seg: .2 s, up to 2.6 m, 1.1 m free);
//  - the HIT window opens at at x MEL.from and stays open to the end; the blade (or her hands / feet unarmed) sweeps as segments frame to
//    frame -- golems, barrels and the BLOCKS it passes through; a target re-hits after MEL.rehit (a 2-3 cut clip lands each cut);
//  - HIT-STOP (the whole game at 5% for MEL.hitStop s, MEL.finStop on a finisher), sparks, a crack, a shake;
//  - CHAINS: a flick during a strike queues (MEL.queue); it cuts in once the strike is past at + MEL.cancel; after a strike MEL.window s
//    to continue the chain (3 links, power ramping to the finisher). FISTS = his unarmed pool (flying punch, hop kick, flip kick, handspring)
//    in order; in the air a flick = the FLYING KICK. Style switch: MELEE on the perf panel (SWORD / FISTS / PICK = the old pickaxe).
const MEL = { style: 'FISTS', links: 3, window: 1.05, queue: 2, cancel: .14, carry: .45, arrive: 1.05, lock: { cone: 1.05, reach: 3.5, front: .3 }, maxV: 28, free: 1.25,
  hitStop: .06, finStop: .09, rehit: .22, from: .55, rate: 1.75, beatMin: .55, beatMax: 1.3, at: [.34, .40, .32], power: [.45, .52, 1],
  clip: { katana_slash_1: { beat: 1.35, at: .50, max: 2.2 }, katana_slash_3: { beat: .80, at: .47, max: 2.2 }, katana_down: { beat: 1.0, at: .32, max: 2.2 },
    katana_360h: { beat: 1.4, at: .33, max: 2.8 }, katana_combo3: { beat: 1.9, at: .38, max: 2.8 }, katana_jump_attack: { beat: 1.15, at: .60, max: 3.6 }, katana_spin: { beat: 1.10, at: .60, max: 1.6 } },
  chains: { up: ['katana_spin', 'katana_slash_1', 'katana_combo3'], side: ['katana_360h'], down: ['katana_slash_3', 'katana_down', 'katana_jump_attack'] },
  fist: ['melee_01', 'melee_02', 'melee_03', 'melee_05'], fistWin: { melee_01: [.26, .76, 1], melee_02: [.12, .52, 0], melee_03: [.36, .8, 1], melee_05: [.12, .86, 1] },
  seg: { lead: .16, dur: .2, max: 2.6, free: 1.1, reach: 3.6, cone: .9 }, flow: { floor: 1.5, carryMax: 4.8, bleed: .55, beat: 1.1, tail: .25 }, /* flow (build 111): the unarmed set keeps her moving -- floor m/s always, her entry speed up to carryMax, a beat step of `beat` m */ air: { clip: 'flying_kick', dur: .5, v: 11, drop: 2.5, end: .55, max: 8.5, spin: 'hurricane_kick', spinFrom: .12, spinTo: .78, spinDur: .65 }, dmg: { SWORD: 2.2, FISTS: 1 } /* (build 151) the light sword one-cuts a mech */ };
MEL.style = 'SWORD'; try { const v = localStorage.getItem('santa.melee3'); if (v) MEL.style = v; } catch (e) {} // (build 151, his: back to the sword -- a new key, SWORD the default)
// EARLY EXIT (his: "clip the end of the MELEE animations -- after she finishes her second or third swing she steps back into regular pose, and there's
// no carry-forward ... you're basically locked in pose, not moving, at the end of every swing for too long"). Per clip, in strike time u (0..1):
//   hit  = the contact (MEL.clip at / fistWin -- listed here for reference), exit = the earliest cancel (just after the follow-through),
//   end  = with NO input the recovery tail is cut here (about where the step-back starts) and crossfades to idle.
// After `exit`: any MOVE input blends straight into the run (EXIT.blend crossfade, her momentum kept), a JUMP / dodge / next attack cuts at once.
// EARLY EXIT ON / OFF on the perf panel (A/B it).
const EXIT = { on: true, blend: 22, idle: 15, def: { exit: .7, end: .82 },
  clip: { katana_slash_1: { hit: .50, exit: .68, end: .78 }, katana_slash_3: { hit: .47, exit: .64, end: .76 }, katana_down: { hit: .32, exit: .55, end: .70 },
    katana_360h: { hit: .33, exit: .60, end: .74 }, katana_combo3: { hit: .38, exit: .80, end: .88 }, katana_jump_attack: { hit: .60, exit: .78, end: .86 },
    katana_spin: { hit: .60, exit: .76, end: .85 }, melee_01: { hit: .40, exit: .68, end: .78 }, melee_02: { hit: .30, exit: .55, end: .68 },
    melee_03: { hit: .50, exit: .74, end: .84 }, melee_05: { hit: .40, exit: .80, end: .88 } } };
try { if (localStorage.getItem('santa.melexit') === '0') EXIT.on = false; } catch (e) {}
const FLIPKICK = { minGap: .32 }; /* the air flip-kick chain's pace (s) */
const HST = { t: 0 }; // the hit-stop clock (real seconds left)
// THE LIGHT SWORD (build 151, his: "a cooler light sword, powerful and effective, good particles + sounds + a haptic hit reaction"):
//  * hilt: dark grip with gold rings, an emitter guard with two glowing vents; held mid-grip on the katana line (rec.swordQ)
//  * blade: a white-hot tapered core + a PLASMA SHELL (its own shader: fresnel edge, energy bands flowing up it, flicker) + a soft halo
//  * SWING TRAIL: a ribbon between the blade's base and tip over the last frames, fading by age (only while it moves fast)
//  * the HUM: a two-saw drone that swells + bends with the tip's speed; a "VWOOM" on every fast swing
//  * HIT: a spark-sheet burst + a crossed slash flash, longer hit-stop, shake, a crackle -- and a HAPTIC tap (vibrate / the iOS switch trick)
const SABER = { len: 1.05, col: new THREE.Color(1.0, .25, .75), edge: new THREE.Color(.35, .9, 1.6), trailN: 16, trailMin: 7, hum: .045 };
const SWORDM = { k: 1, U: { uT: { value: 0 }, uK: { value: 1 }, uCol: { value: SABER.col }, uEdge: { value: SABER.edge } } };
const swordTip = new THREE.Object3D(), swordMid = new THREE.Object3D(), swordBase = new THREE.Object3D();
{ const hilt = new THREE.MeshStandardMaterial({ color: 0x1d1b24, roughness: .4, metalness: .7 }), gold = new THREE.MeshStandardMaterial({ color: 0xd49a2a, roughness: .35, metalness: .85 });
  const vent = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .6, 1.8), toneMapped: false });
  const g = []; const add = (m, y) => { m.position.y = y; g.push(m); return m; };
  add(new THREE.Mesh(new THREE.CylinderGeometry(.022, .026, .24, 12), hilt), 0);
  for (const y of [-.08, 0, .08]) add(new THREE.Mesh(new THREE.TorusGeometry(.025, .005, 6, 14), gold), y).rotation.x = Math.PI / 2;
  add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .035, 12), gold), -.135);
  add(new THREE.Mesh(new THREE.CylinderGeometry(.034, .026, .06, 12), hilt), .15);
  for (const sx of [-1, 1]) { const v = add(new THREE.Mesh(new THREE.BoxGeometry(.012, .04, .012), vent), .15); v.position.x = sx * .034; }
  const L = SABER.len, y0 = .18;
  const core = add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .011, L, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.6, 3.2), toneMapped: false })), y0 + L / 2);
  const shellM = new THREE.ShaderMaterial({ uniforms: SWORDM.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; uniform float uK; uniform vec3 uCol; uniform vec3 uEdge; varying vec3 vN; varying vec3 vV; varying vec2 vU;
      void main() { float f = abs(dot(normalize(vN), vV)); float body = pow(f, 1.6); float rim = pow(1. - f, 2.);
        float y = vU.y; float bands = .7 + .3 * sin(y * 46. - uT * 18.) * sin(y * 13. + uT * 5.);
        float tipFade = smoothstep(1., .9, y) * smoothstep(0., .04, y);
        vec3 c = uCol * body * bands * 1.6 + uEdge * rim * .9; gl_FragColor = vec4(c * tipFade * uK, 1.); }` });
  add(new THREE.Mesh(new THREE.CylinderGeometry(.022, .03, L, 16, 1, true), shellM), y0 + L / 2);
  const haloM = shellM.clone(); haloM.uniforms = { ...SWORDM.U, uK: { value: .35 } }; SWORDM.haloU = haloM.uniforms;
  add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .065, L * 1.02, 16, 1, true), haloM), y0 + L / 2);
  swordBase.position.y = y0; swordMid.position.y = y0 + L * .55; swordTip.position.y = y0 + L;
  swordParts.add(...g, swordTip, swordMid, swordBase); swordParts.position.y = -.02; swordParts.visible = false; }
// HIS SABER (build 168, models/weapons/saber.glb: "aligned to the weapon joint, it goes on her LEFT arm... only comes out when you swing"):
// the file is built round its own weapon_root_left, so it is mounted the jetpack way -- a root inside HER weapon_root_left bone at the
// inverse of the file joint's rest transform (scale kept), so the two joints coincide. It shows only while a SWORD melee plays; the light
// sword's hit sweep, trail, hum and hit fx follow it (swordTip / swordMid / swordBase move onto its blade: base at the guard, tip at the far end).
// HIS ARM SABER (build 194, models/weapons/arm_saber.glb: "align its joint (mixamorig_LeftForeArm) to hers; the blade scales on its origin,
// fading in and out like a light saber -- only the arm cover shows until she swings"). The file's joint frame is in metres (like the saber's),
// so the mount is exact: root = S(her bone)^-1 * inverse(file joint world) inside her LeftForeArm. The ARM COVER is always on her; the BLADE
// scales (and fades) from 0 to ARMS.size while a sword melee plays (ARMS.k eases: fast out, a little slower back in). Its tip / mid / base
// points (measured off the blade mesh, children of the blade so they scale with it) drive the hit sweep, trail, hum and sparks.
const ARMS = { gltf: null, mount: null, root: null, blade: null, k: 0, size: 1.35, out: 14, in: 7, hand: 'Left', base: .03, mode: 'BLADE' };
ARMS.mode = 'BLADE'; ARMS.grip = 'SWORD'; try { if (localStorage.getItem('santa.sabergrip') === 'HAND') ARMS.grip = 'HAND'; } catch (e) {} /* (Colin, Dec 6: "drop the holster... grip it like a sword") the COVER (the forearm piece + the blade along the arm: the 'holster' and the 'Wolverine claw') is retired: only the blade in her fist */ /* (build 255, his: "make her arm saber a little longer or bigger"): size 1 -> 1.35, scaled from the blade's base; JAX.ARMS.size tunes it live */
gltfLoader.load('./models/weapons/arm_saber.glb?v=' + BUILD, g => { ARMS.gltf = g; }, undefined, e => console.warn('arm saber', e));
// WARM ON MOUNT (build 203, his: "when I swing my melee for the first time I think it's compiling a shader for the light sword, it hitches"):
// the sabers mount AFTER the boot warm-up (warmAll) and stay hidden until a swing, so their programs compiled on the first swing. Now the
// moment one mounts: patch it like the boot sweep does (GI + look), show it for one compile against the real scene + lights, hide it again.
function warmObj(root) { if (!root) return; try { giSweep(root); kSweep(root); const shown = []; root.traverse(o => { if (!o.visible) { o.visible = true; shown.push(o); } });
  const was = root.visible; root.visible = true; renderer.compile(root, camera, scene); root.visible = was; for (const o of shown) if (o !== root) o.visible = false; } catch (e) { console.warn('warmObj', e); } }
// THE BLADE IN HER FIST (his, build 386: "The arm-saber melee weapon is rotated ~90° up. It was supposed to be an arm cover with the blade coming straight
// out ... I think we just REMOVE the arm piece (the cover) and have only the BLADE come out. And make the blade come out the direction a SWORD would, because
// those animations were designed for a sword ... In a T-pose with palms down and thumbs pointing forward, the blade comes straight out the direction the
// THUMB points, 90° forward from the forearm"). Only the BLADE of arm_saber.glb is used (the cover is dropped). It is held like a sword in the hand that
// swings (ARMS.hand: her LEFT -- the melee clips are mirrored onto her left arm, build 169), mounted off the standard PALM frame (gripFrame -- any rig, no
// authored joint): its base at the fist, its length along the hand's THUMB direction (F.up), its edge along the hand (F.x), so the flat faces the palm.
// Hung under GFROOT (her pose frame). ARMS.size still scales its length; it grows out on a swing as before.
// (his, on 390: "actually got moved and now looks more lined up, so we probably don't need to remove" the cover): a perf-panel switch ARM SABER COVER / BLADE --
// COVER = the 390-era forearm cover + blade, BLADE = the blade held in her fist (default, remembered)
function armSaberMountCover(rec) { /* the build-390 ARM SABER: his forearm cover + blade on LeftForeArm, as authored */
  if (!ARMS.gltf || !rec || ARMS.mount === rec) return !!ARMS.root;
  let bone = null; rec.scene.traverse(o => { if (o.isBone && /LeftForeArm$/.test(o.name)) bone = o; }); if (!bone) return false;
  if (ARMS.root && ARMS.root.parent) ARMS.root.parent.remove(ARMS.root);
  const sc = skClone(ARMS.gltf.scene); sc.updateMatrixWorld(true); const J = sc.getObjectByName('mixamorig_LeftForeArm'); if (!J) return false;
  const blade = sc.getObjectByName('blade'); if (!blade) return false;
  sc.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; for (const m of [].concat(o.material)) { glowPatch(m, { kC: 3, vC: .5, kM: 1.6, vM: .55 }); if (o === blade || o.parent === blade) { m.transparent = true; m.depthWrite = false; } } } });
  rec.scene.updateMatrixWorld(true); const root = new THREE.Group(); root.add(sc);
  const sH = new THREE.Vector3().setFromMatrixScale(bone.matrixWorld);
  root.matrix.makeScale(1 / sH.x, 1 / sH.y, 1 / sH.z).multiply(J.matrixWorld.clone().invert()); root.matrix.decompose(root.position, root.quaternion, root.scale); bone.add(root);
  // the blade's tip / base in its OWN space: the farthest vertex from its origin = the tip
  const bm = blade.isMesh ? blade : blade.children.find(c => c.isMesh), pa = bm.geometry.attributes.position, v = new THREE.Vector3(), tip = new THREE.Vector3(); let far = -1;
  for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); if (bm !== blade) v.applyMatrix4(bm.matrix); const d = v.length(); if (d > far) { far = d; tip.copy(v); } }
  const T = new THREE.Object3D(); T.position.copy(tip); const M = new THREE.Object3D(); M.position.copy(tip).multiplyScalar(.55); const B0 = new THREE.Object3D(); B0.position.copy(tip).multiplyScalar(.15);
  blade.add(T, M, B0); ARMS.pts = { T, M, B: B0 }; ARMS.blade = blade; ARMS.bladeS = blade.scale.clone(); ARMS.bladeMats = []; blade.traverse(o => { if (o.isMesh) ARMS.bladeMats.push(...[].concat(o.material)); });
  ARMS.root = root; ARMS.mount = rec; blade.scale.setScalar(1e-4); blade.visible = false;
  console.log('[arm saber] mounted');
  warmObj(ARMS.root); return true; }

function armSaberSetMode(m) { m = 'BLADE'; ARMS.mode = m; try { localStorage.setItem('santa.saber', m); } catch (e) {} if (ARMS.root && ARMS.root.parent) ARMS.root.parent.remove(ARMS.root); ARMS.root = null; ARMS.mount = null; ARMS.k = 0; }
function armSaberMount(rec) { if (ARMS.mode === 'COVER') return armSaberMountCover(rec);
  if (!ARMS.gltf || !rec || ARMS.mount === rec) return !!ARMS.root;
  if (ARMS.root && ARMS.root.parent) ARMS.root.parent.remove(ARMS.root);
  const sc = skClone(ARMS.gltf.scene); sc.updateMatrixWorld(true); const blade = sc.getObjectByName('blade'); if (!blade) return false;
  blade.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; for (const m of [].concat(o.material)) { glowPatch(m, { kC: 3, vC: .5, kM: 1.6, vM: .55 }); m.transparent = true; m.depthWrite = false; } } });
  const ws = new THREE.Vector3(), wq = new THREE.Quaternion(), wp = new THREE.Vector3(); blade.matrixWorld.decompose(wp, wq, ws); /* its authored size ... */
  { const J = sc.getObjectByName('mixamorig_LeftForeArm'); if (J) { const sJ = new THREE.Vector3().setFromMatrixScale(J.matrixWorld); ws.divide(sJ); } } /* ... relative to the forearm joint it was authored on (the old mount undid that joint's scale) */
  // its own axes: the TIP (the farthest vertex from its origin), the EDGE (the wide way across it), the FLAT's normal
  const bm = blade.isMesh ? blade : blade.children.find(c => c.isMesh), pa = bm.geometry.attributes.position, v = new THREE.Vector3(), tip = new THREE.Vector3(), V = []; let far = -1;
  for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); if (bm !== blade) v.applyMatrix4(bm.matrix); V.push(v.clone()); const d = v.length(); if (d > far) { far = d; tip.copy(v); } }
  const ax = tip.clone().normalize(), t1 = new THREE.Vector3(1, 0, 0); if (Math.abs(ax.x) > .9) t1.set(0, 1, 0); t1.addScaledVector(ax, -t1.dot(ax)).normalize(); const t2 = new THREE.Vector3().crossVectors(ax, t1);
  let s1 = 0, s2 = 0; for (const q of V) { s1 += (q.dot(t1)) ** 2; s2 += (q.dot(t2)) ** 2; } const edge = s1 >= s2 ? t1 : t2, flat = new THREE.Vector3().crossVectors(ax, edge);
  ARMS.local = new THREE.Matrix4().makeBasis(ax, edge, flat); ARMS.localInv = ARMS.local.clone().invert();
  blade.removeFromParent(); blade.position.set(0, 0, 0); blade.quaternion.identity();
  const T = new THREE.Object3D(); T.position.copy(tip); const M = new THREE.Object3D(); M.position.copy(tip).multiplyScalar(.55); const B0 = new THREE.Object3D(); B0.position.copy(tip).multiplyScalar(.15);
  blade.add(T, M, B0); ARMS.pts = { T, M, B: B0 }; ARMS.blade = blade; ARMS.bladeS = ws.clone(); ARMS.bladeMats = []; blade.traverse(o => { if (o.isMesh) ARMS.bladeMats.push(...[].concat(o.material)); });
  const root = new THREE.Group(); root.matrixAutoUpdate = false; root.add(blade); GFROOT.add(root);
  ARMS.root = root; ARMS.mount = rec; blade.scale.setScalar(1e-4); blade.visible = false;
  console.log('[arm saber] blade mounted (in her fist)');
  warmObj(ARMS.root); return true; }
const _amB = new THREE.Matrix4();
// (Colin, Dec 6: "it comes out like a Wolverine claw... the hilt in the fist, the blade out of the TOP of the fist, perpendicular to the forearm, like a sword")
// measured: off the hand's own thumb axis the blade stood only ~26 deg off her FOREARM through the swing clips (the fist's wrist bend). SWORD GRIP: the blade
// is the thumb-side direction made PERPENDICULAR to her forearm (elbow -> wrist), its edge leading along the forearm: ~90 deg out of the top of the fist
// whatever the wrist does. ARMS.grip 'HAND' = the old hand-axis mount (perf PLAYER & MOVES: SABER GRIP).
const _sgpF = new THREE.Vector3(), _sgpH = new THREE.Vector3(), _sgpU = new THREE.Vector3(), _sgpE = new THREE.Vector3(), _sgpL = new THREE.Vector3();
// (1427, Colin: "some of the melee swings -- the sword isn't pointed out at the optimal angle ... pointed down or in or up instead of getting optimal reach. At
// its peak the swing should point as far outward as it can ... if we standardized the guns we should be able to standardize the melee weapon") MELEE BLADE
// AIM: the blade's direction came from each clip's wrist + forearm on each rig (the grip above), so some swings peaked pointing down / in / up. Around every
// sword swing's CONTACT (P.mel.at, its strike time) the blade axis is turned toward LEVEL + OUTWARD: horizontal, along the line from her body's vertical axis
// through the fist (the swing's own heading when the fist is near her axis), eased in over BAIM.in before the contact, held to BAIM.hold after, out by BAIM.out.
// The edge turns with it. Every hero, every swing clip (the combo steps, the side 360, the air swings through the same blade). Perf PLAYER & MOVES:
// MELEE BLADE AIM STANDARD / OLD (santa.baim). BAIM.log: per contact {hero, clip, before (the clip's own angle off level-outward), after}.
const BAIM = { on: (() => { try { return localStorage.getItem('santa.baim') !== 'OLD'; } catch (e) { return true; } })(), in: .2, hold: .08, out: .18, log: [], hips: {}, clipK: {} }; /* clipK[clip]: a per-swing strength (1 when unset; 0 = that swing keeps its own angle) */
const _baD = new THREE.Vector3(), _baQ = new THREE.Quaternion(), _baI = new THREE.Quaternion(), _baC = new THREE.Vector3();
function bladeAim(F, up, e) { const P = player, m = P.mel; if (!m || m.sm || !ARMS.root || selecting) return; const rec = RECS[charId]; if (!rec) return;
  let hips = BAIM.hips[charId]; if (!hips || hips.parent === null) { hips = null; rec.scene.traverse(o => { if (!hips && o.isBone && /Hips$/.test(o.name)) hips = o; }); BAIM.hips[charId] = hips; } if (!hips) return;
  hips.getWorldPosition(_baC); _baD.copy(F.palm).sub(_baC); _baD.y = 0; const r = _baD.length(); const hd = _sgpH.set(Math.sin(m.h), 0, Math.cos(m.h));
  if (r < .12) _baD.copy(hd); else { _baD.multiplyScalar(1 / r); if (r < .25) _baD.lerp(hd, (.25 - r) / .13).normalize(); } /* outward from her axis through the fist */
  const u = m.u || 0, a = m.at || .4, w = u < a ? clamp((u - (a - BAIM.in)) / BAIM.in, 0, 1) : u < a + BAIM.hold ? 1 : clamp(1 - (u - a - BAIM.hold) / BAIM.out, 0, 1), ws = w * w * (3 - 2 * w);
  if (!m.baimDone && u >= a) { m.baimDone = 1; const before = Math.acos(clamp(up.dot(_baD), -1, 1)) * 57.3; m.baimBefore = before; m.baimLog = 1; } /* the contact frame: the clip's own angle */
  const ck = BAIM.clipK[m.clip] ?? 1; if (BAIM.on && ws * ck > .001) { const wk = ws * ck; _baQ.setFromUnitVectors(_sgpU.copy(up).normalize(), _baD); _baQ.slerp(_baI.identity(), 1 - wk); up.applyQuaternion(_baQ); e.applyQuaternion(_baQ); e.addScaledVector(up, -e.dot(up)).normalize(); }
  if (m.baimLog === 1) { m.baimLog = 2; const after = Math.acos(clamp(up.dot(_baD), -1, 1)) * 57.3; BAIM.last = { hero: charId, clip: m.clip, before: +m.baimBefore.toFixed(1), after: +after.toFixed(1), elev: +(Math.asin(clamp(up.y, -1, 1)) * 57.3).toFixed(1) }; BAIM.log.push(BAIM.last); if (BAIM.log.length > 200) BAIM.log.shift(); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'MELEE BLADE AIM ' + (BAIM.on ? 'STANDARD (level + outward at the peak)' : 'OLD (the clip\'s own wrist)') + (BAIM.last ? ' · last ' + BAIM.last.clip + ' ' + BAIM.last.before + '° -> ' + BAIM.last.after + '°' : ''); lb();
  b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); BAIM.on = !BAIM.on; try { localStorage.setItem('santa.baim', BAIM.on ? 'STANDARD' : 'OLD'); } catch (er) {} lb(); }); setInterval(() => { if (b.isConnected && b.offsetParent) lb(); }, 1000);
  try { perfRow('PLAYER & MOVES', b); } catch (er) {} if (window.JAX) { window.JAX.BAIM = BAIM; window.JAX.meleeGo = meleeGo; window.JAX.MEL = MEL; if (typeof WMEL !== 'undefined') { window.JAX.WMEL = WMEL; window.JAX.wmelKatana = wmelKatana; } } }, 0);
function armSaberPlace() { const F = gripFrame(ARMS.hand); if (!F || !ARMS.root) return false;
  let up = F.up, e = F.x.clone().addScaledVector(F.up, -F.x.dot(F.up)).normalize();
  if (ARMS.grip !== 'HAND') { const rec = RECS[charId], key = ARMS.hand; rec.amFA = rec.amFA || {}; let fa = rec.amFA[key]; if (fa === undefined) { fa = null; rec.scene.traverse(o => { if (!fa && o.isBone && o.name.endsWith(key + 'ForeArm')) fa = o; }); rec.amFA[key] = fa; }
    if (fa) { fa.getWorldPosition(_sgpF); const fd = _sgpH.copy(F.palm).sub(_sgpF).normalize(); const u = _sgpU.copy(F.up).addScaledVector(fd, -F.up.dot(fd)); if (u.lengthSq() < 1e-4) u.copy(F.z).addScaledVector(fd, -F.z.dot(fd)); u.normalize(); up = u; e = _sgpE.copy(fd).addScaledVector(u, -fd.dot(u)).normalize(); } }
  bladeAim(F, up, e); /* (1427) MELEE BLADE AIM: at the swing's peak, level + outward */
  if (typeof geBlade === 'function') geBlade(F, up, e); /* (09i GRIP EDITOR, melee class) the blade's own angle nudges, on top */
  const fl = _sgpL.crossVectors(up, e);
  _amB.makeBasis(up, e, fl).multiply(ARMS.localInv); const q = new THREE.Quaternion().setFromRotationMatrix(_amB);
  const base = F.palm.clone().addScaledVector(up, ARMS.base); ARMS.root.matrix.compose(base, q, new THREE.Vector3(1, 1, 1)); ARMS.root.matrixWorldNeedsUpdate = true; ARMS.root.updateMatrixWorld(true); return true; }
function armSaberTick(dt) { const P = player, has = armSaberMount(RECS[charId]) && (ARMS.mode === 'COVER' || armSaberPlace()); if (!ARMS.root) return false;
  const want = has && MEL.style === 'SWORD' && !!P.mel && !P.mel.sm && !selecting ? 1 : 0; ARMS.k += (want - ARMS.k) * (1 - Math.exp(-(want ? ARMS.out : ARMS.in) * dt)); if (ARMS.k < .002) ARMS.k = 0;
  // (build 499, his: "I think it's because we corrected it for one character, which made it incorrect for a different character. Either correct it for all
  // characters in their own unique way, or just remove it."): the COVER (the forearm piece -- the base poking out at her side / hip with the guns) now shows
  // ONLY while the saber is drawn (a sword swing), on every hero; out of a swing nothing of the arm saber is on her
  ARMS.root.visible = has && !selecting && ARMS.k > .01;
  const k = ARMS.k, e = k * k * (3 - 2 * k); ARMS.blade.visible = k > .01; ARMS.blade.scale.copy(ARMS.bladeS).multiplyScalar(Math.max(1e-4, e * ARMS.size));
  for (const m of ARMS.bladeMats) m.opacity = Math.min(1, e * 1.4) * (.9 + .1 * Math.sin(clock * 37));
  return has; }
const bladePts = () => ARMS.root && ARMS.k > .3 ? ARMS.pts : SABERM.root && SABERM.root.visible ? SABERM.pts : null; // the blade the fx follow
const SABERM = { gltf: null, mount: null, root: null };
gltfLoader.load('./models/weapons/saber.glb?v=' + BUILD, g => { SABERM.gltf = g; }, undefined, e => console.warn('saber', e));
function saberMount(rec) {
  if (!SABERM.gltf || !rec || SABERM.mount === rec) return !!SABERM.root;
  let bone = null; rec.scene.traverse(o => { if (o.isBone && /weapon_root_left$/.test(o.name)) bone = o; }); if (!bone) return false;
  if (SABERM.root && SABERM.root.parent) SABERM.root.parent.remove(SABERM.root);
  const sc = skClone(SABERM.gltf.scene); sc.updateMatrixWorld(true); const J = sc.getObjectByName('weapon_root_left'); if (!J) return false;
  sc.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; for (const m of [].concat(o.material)) glowPatch(m, { kC: 3, vC: .5, kM: 1.6, vM: .55 }); } });
  rec.scene.updateMatrixWorld(true); const root = new THREE.Group(); root.add(sc);
  const sJ = new THREE.Vector3().setFromMatrixScale(J.matrixWorld), sH = new THREE.Vector3().setFromMatrixScale(bone.matrixWorld);
  root.matrix.makeScale(sJ.x / sH.x, sJ.y / sH.y, sJ.z / sH.z).multiply(J.matrixWorld.clone().invert()); root.matrix.decompose(root.position, root.quaternion, root.scale);
  { const D = wjOld2New(rec, 'Left', bone); if (D) { const wrap = new THREE.Group(); D.decompose(wrap.position, wrap.quaternion, wrap.scale); bone.add(wrap); wrap.add(root); } else bone.add(root); } /* (GUN MOUNT STANDARD) the saber as on the old joint */
  // the blade line, measured in the file joint's space: the farthest vertex = the tip, the nearest = the base
  const inv = J.matrixWorld.clone().invert(), tip = new THREE.Vector3(), base = new THREE.Vector3(); let far = -1, near = 1e9; const v = new THREE.Vector3();
  sc.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position;
    for (let i = 0; i < pa.count; i += 3) { (o.isSkinnedMesh ? o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld) : v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld)).applyMatrix4(inv); const d = v.length(); if (d > far) { far = d; tip.copy(v); } if (d < near) { near = d; base.copy(v); } } });
  const along = tip.clone().normalize(); base.copy(along).multiplyScalar(Math.max(near, far * .22)); // the blade starts past the grip
  const T = new THREE.Object3D(); T.position.copy(tip); const M = new THREE.Object3D(); M.position.copy(base).lerp(tip, .55); const Bs = new THREE.Object3D(); Bs.position.copy(base);
  J.add(T, M, Bs); SABERM.pts = { T, M, B: Bs }; SABERM.root = root; SABERM.mount = rec; SABERM.len = far; root.visible = false;
  // (the file's .01 armature lands it 100x small through the joint math): scale the mount so the blade measures SABERM.worldLen m in the world,
  // about her joint (the root's own origin moves with the scale, so it is re-placed to keep the two joints together)
  { root.updateMatrixWorld(true); const jw = J.getWorldPosition(new THREE.Vector3()), tw = T.getWorldPosition(new THREE.Vector3()), d = jw.distanceTo(tw);
    if (d > 1e-5) { const k = (SABERM.worldLen || 1) / d; root.scale.multiplyScalar(k); root.position.multiplyScalar(k); } }
  console.log('[saber] mounted, blade', far.toFixed(2), 'from the joint'); warmObj(root);
  return true; }
// the swing trail: a ribbon of base/tip samples in WORLD space
// (build 172, his: "the trails are linear point to point, jagged -- curve them"): the ribbon is drawn through a CATMULL-ROM curve of the samples,
// TRAIL.sub rows between each pair, so a swing reads as one smooth arc
const TRAIL = { n: SABER.trailN, sub: 5, pts: [], geo: new THREE.BufferGeometry() };
{ const n = (TRAIL.n - 1) * TRAIL.sub + 1; TRAIL.rows = n; TRAIL.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  TRAIL.geo.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(n * 2), 1).setUsage(THREE.DynamicDrawUsage));
  TRAIL.geo.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(n * 2), 1));
  const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } TRAIL.geo.setIndex(idx);
  for (let i = 0; i < n; i++) { TRAIL.geo.attributes.aU.array[i * 2] = 0; TRAIL.geo.attributes.aU.array[i * 2 + 1] = 1; }
  TRAIL.mesh = new THREE.Mesh(TRAIL.geo, new THREE.ShaderMaterial({ uniforms: { uCol: { value: SABER.col }, uEdge: { value: SABER.edge } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `attribute float aA; attribute float aU; varying float vA; varying float vU; void main() { vA = aA; vU = aU; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 uCol; uniform vec3 uEdge; varying float vA; varying float vU; void main() { float e = smoothstep(.55, 1., vU); vec3 c = mix(uCol * .9, uEdge * 1.2 + vec3(.6), e * e); gl_FragColor = vec4(c * vA * (.25 + .75 * vU), 1.); }` }));
  TRAIL.mesh.frustumCulled = false; scene.add(TRAIL.mesh);
  /* (957) the MELEE cosmetic slot (03e): the trail's colours (copies: SABER.col / edge also light the blade itself, which stays) */
  cosHook('melee', S => { const U = TRAIL.mesh.material.uniforms, a = cosC('melee', SABER.col.toArray()), b = cosC('melee', SABER.edge.toArray());
    U.uCol.value = S && S.tint ? new THREE.Color().fromArray(a) : SABER.col; U.uEdge.value = S && S.tint ? new THREE.Color().fromArray(b) : SABER.edge; }); }
// HAPTICS: navigator.vibrate where it exists (Android); on iOS Safari (no vibrate) a hidden SWITCH checkbox toggled through its label gives a tap
const hapLabel = (() => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.appendChild(i);
  l.style.cssText = 'position:fixed;left:-99px;top:-99px;width:1px;height:1px;opacity:0;pointer-events:none'; document.body.appendChild(l); return l; })();
function haptic(ms = 20) { try { if (navigator.vibrate) navigator.vibrate(ms); else hapLabel.click(); } catch (e) {} }
let saberHum = null; const _sbT = new THREE.Vector3(), _sbB = new THREE.Vector3(), _sbPrev = new THREE.Vector3();
function swordGlow(dt) { const on = pick.visible && swordParts.visible && !selecting;
  SWORDM.k = damp(SWORDM.k, player.mel ? 1.35 : 1, 10, dt); const f = SWORDM.k * (.92 + .08 * Math.sin(clock * 37) * Math.sin(clock * 9.3));
  SWORDM.U.uT.value = clock; SWORDM.U.uK.value = f; if (SWORDM.haloU) SWORDM.haloU.uK.value = .35 * f;
  // tip speed
  const BP = bladePts(), SV = !!BP; const onS = on || SV; // (build 168/194) his saber / arm saber drives the trail / hum when it is out
  let sp = 0; if (onS) { (SV ? BP.T : swordTip).getWorldPosition(_sbT); (SV ? BP.B : swordBase).getWorldPosition(_sbB); sp = SWORDM.had ? _sbT.distanceTo(_sbPrev) / Math.max(dt, 1e-3) : 0; _sbPrev.copy(_sbT); SWORDM.had = true; } else SWORDM.had = false;
  SWORDM.sp = damp(SWORDM.sp || 0, sp, 18, dt);
  // the trail
  const T = TRAIL; if (onS && sp > SABER.trailMin) T.pts.unshift({ t: _sbT.clone(), b: _sbB.clone().lerp(_sbT, .25), age: 0 });
  for (const q of T.pts) q.age += dt; while (T.pts.length > T.n || (T.pts.length && T.pts[T.pts.length - 1].age > .16)) T.pts.pop();
  const P = T.geo.attributes.position.array, A = T.geo.attributes.aA.array;
  { const m = T.pts.length, cr = (a, b, c, d, u, out) => { const u2 = u * u, u3 = u2 * u; // Catmull-Rom (uniform)
      return out.set(.5 * (2 * b.x + (-a.x + c.x) * u + (2 * a.x - 5 * b.x + 4 * c.x - d.x) * u2 + (-a.x + 3 * b.x - 3 * c.x + d.x) * u3),
        .5 * (2 * b.y + (-a.y + c.y) * u + (2 * a.y - 5 * b.y + 4 * c.y - d.y) * u2 + (-a.y + 3 * b.y - 3 * c.y + d.y) * u3),
        .5 * (2 * b.z + (-a.z + c.z) * u + (2 * a.z - 5 * b.z + 4 * c.z - d.z) * u2 + (-a.z + 3 * b.z - 3 * c.z + d.z) * u3)); };
    const pick = i => T.pts[Math.max(0, Math.min(m - 1, i))], _ta = TRAIL._a || (TRAIL._a = new THREE.Vector3()), _tb = TRAIL._b || (TRAIL._b = new THREE.Vector3());
    for (let r = 0; r < T.rows; r++) { const f = r / T.sub, i = Math.floor(f), u = f - i;
      if (m < 2 || i >= m - 1) { A[r * 2] = A[r * 2 + 1] = 0; const q = m ? T.pts[m - 1] : null; // (build 176) unused rows COLLAPSE onto the trail's last point -- parked at the
        if (q) P.set([q.b.x, q.b.y, q.b.z, q.t.x, q.t.y, q.t.z], r * 6); else P.set([_sbB.x, _sbB.y, _sbB.z, _sbT.x, _sbT.y, _sbT.z], r * 6); continue; } // world origin they drew a streak to (0,0,0)
      const p0 = pick(i - 1), p1 = pick(i), p2 = pick(i + 1), p3 = pick(i + 2);
      cr(p0.b, p1.b, p2.b, p3.b, u, _ta); cr(p0.t, p1.t, p2.t, p3.t, u, _tb); P.set([_ta.x, _ta.y, _ta.z, _tb.x, _tb.y, _tb.z], r * 6);
      const age = p1.age + (p2.age - p1.age) * u, a = Math.max(0, 1 - age / .16) * (1 - f / (T.n - 1)); A[r * 2] = A[r * 2 + 1] = a * .9; } }
  T.geo.attributes.position.needsUpdate = T.geo.attributes.aA.needsUpdate = true;
  // sparks shed off a fast blade
  if (onS && sp > 10 && Math.random() < .6) { const u = rand(.3, 1); spark(_sbB.clone().lerp(_sbT, u), new THREE.Vector3(rand(-1, 1), rand(-.5, 1.5), rand(-1, 1)), rand(.2, .35), rand(.12, .22), Math.floor(rand(0, 4)), facH(cosC('melee', [1.8, .6, 1.5])), { drag: 3 }); }
  // the hum + the swing VWOOM
  if (AC) { if (!saberHum) { const lp = AC.createBiquadFilter(), g = AC.createGain(); lp.type = 'lowpass'; lp.frequency.value = 420; g.gain.value = 0; lp.connect(g);
      const src = sndLoop('loop_hum', lp); if (src) { g.connect(OUT()); saberHum = { src, lp, g }; } } /* (build 331) a recorded hum loop (was two detuned saws); none until it decodes */
    const t = AC.currentTime, k = clamp(SWORDM.sp / 22, 0, 1);
    if (saberHum) { saberHum.g.gain.setTargetAtTime(onS ? SABER.hum * 2.2 * (1 + k * 2.2) : 0, t, .05); saberHum.lp.frequency.setTargetAtTime(420 + k * 1600, t, .04);
      saberHum.src.playbackRate.setTargetAtTime(1 + k * .45, t, .05); }
    if (onS && sp > 16 && !(SWORDM.vw > 0)) { SWORDM.vw = .28; sfxVwoom(k); } }
  SWORDM.vw = (SWORDM.vw || 0) - dt;
}
function sfxVwoom(k) { sfxSet('swing', .45 + k * .35, 1.05 - k * .2, 1.2 - k * .2); sfxSet('whoosh', .2, 1.1, 1.3); } /* (build 329) a recorded heavy air cut (was a sawtooth sweep); faster = lower + louder */
function sfxSaberHit(fin) { if (!AC) return; try { sfxSet('sw_metal', fin ? .75 : .55, fin ? .85 : .95, fin ? .92 : 1.05); if (fin) sfxSet('clang', .35, .8, .9); } catch (e) {} }   /* (santa, lane E sound audit: recorded CC0 only: the recorded sword-on-metal clash (+ a clang on a finisher); its noise burst + square sweep are deleted) */
function saberHitFx(at, dir, fin) { const n = fin ? 30 : 18;
  for (let q = 0; q < n; q++) spark(at, new THREE.Vector3(rand(-1, 1), rand(-.3, 1.2), rand(-1, 1)).normalize().multiplyScalar(rand(4, 11)), rand(.25, .45), rand(.15, .3), q % 3 ? Math.floor(rand(0, 4)) : 8 + Math.floor(rand(0, 4)), q % 2 ? facH([1.9, .55, 1.5]) : facH([.6, 1.6, 2.2]), { drag: 3, rise: -8 });
  for (const s of [1.6, 2.6]) spark(at, new THREE.Vector3(), .16, s * (fin ? 1.4 : 1), 0, facH([2.4, 1.4, 2.4]), { spin: 0, drag: 0 }); // the white-pink slash flash
  for (let q = 0; q < 3; q++) spark(at, dir.clone().multiplyScalar(rand(2, 4)).add(new THREE.Vector3(0, rand(0, 1), 0)), .35, rand(.6, 1), 12 + q, facH([1.6, .5, 1.4]), { drag: 2 }); }
// BEATS: the right hand's speed off the hips through the clip (Korajin strikeSplit / handSpeed): peaks (> .45 of the top, >= .38 s apart) = beats
const MELCL = { lite: (() => { try { return localStorage.getItem('santa.melcl') !== '0'; } catch (e) { return true; } })() };
function melClone0(root) { if (!MELCL.lite) return skClone(root); const ud = []; root.traverse(o => { ud.push([o, o.userData]); o.userData = {}; }); try { return skClone(root); } finally { for (const [o, u] of ud) o.userData = u; } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'MELEE CLONE LITE: ' + (MELCL.lite ? 'ON (no userData copy: no first-swipe hitch)' : 'OFF (old: full copy)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MELCL.lite = !MELCL.lite; lb(); try { localStorage.setItem('santa.melcl', MELCL.lite ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
function melPeaks(rec, name) {
  rec.melPk = rec.melPk || {}; if (rec.melPk[name]) return rec.melPk[name];
  const clip = rec.full && rec.full[name]; if (!clip) return (rec.melPk[name] = [.5]);
  /* (1427, his: "the FIRST right-stick swipe that brings out the melee weapon always HITCHES") the clone below only samples bones, but three's copy deep-copies
     every object's userData through JSON -- and some hold TEXTURES, so each image was turned into a data URL (canvas.toDataURL): ~0.5 s on the first swipe.
     Cloned with the userData set aside for that moment (MELCL.lite; perf PERFORMANCE: MELEE CLONE LITE) */
  if (!rec.melClone) { rec.melClone = melClone0(rec.scene); rec.melMx = new THREE.AnimationMixer(rec.melClone); rec.melLimbs = []; rec.melClone.traverse(o => { if (o.isBone && /RightHand$/.test(o.name)) rec.melHand = o; if (o.isBone && /Hips$/.test(o.name)) rec.melHips = o; if (o.isBone && /(RightHand|LeftHand|RightFoot|LeftFoot)$/.test(o.name)) rec.melLimbs.push(o); }); }
  if (!rec.melHandL) rec.melClone.traverse(o => { if (o.isBone && /LeftHand$/.test(o.name)) rec.melHandL = o; });
  const limbs = !name.startsWith('katana') ? rec.melLimbs : [MIRROR.on ? rec.melHandL : rec.melHand]; // (build 169) the mirrored swings lead with the LEFT hand // (build 111) unarmed: hands AND feet -- a kick's beat is in the foot
  const mx = rec.melMx, a = mx.clipAction(clip); mx.stopAllAction(); a.reset().play(); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true;
  const dt = 1 / 30, n = Math.max(3, Math.floor(clip.duration / dt)), v = [], hp = new THREE.Vector3(), hh = new THREE.Vector3(); let prev = null;
  for (let i = 0; i <= n; i++) { mx.setTime(i * dt); rec.melClone.updateMatrixWorld(true); rec.melHips.getWorldPosition(hh); const cur = limbs.map(b => b.getWorldPosition(new THREE.Vector3()).sub(hh));
    v.push(prev ? Math.max(...cur.map((c, k) => c.distanceTo(prev[k]) / dt)) : 0); prev = cur; }
  const mxv = Math.max(...v), pk = [];
  for (let i = 1; i < v.length - 1; i++) if (v[i] >= v[i - 1] && v[i] > v[i + 1] && v[i] > mxv * .45) { if (pk.length && (i - pk[pk.length - 1]) * dt < .38) { if (v[i] > v[pk[pk.length - 1]]) pk[pk.length - 1] = i; } else pk.push(i); }
  a.stop(); return (rec.melPk[name] = pk.length ? pk.map(i => i * dt / clip.duration) : [.5]);
}
function melTargets(world = false) { const T = []; for (const G of golems) if (G.alive && !(G.drop > 0)) T.push({ p: G.pos, y: G.cy || .8, G }); for (const b of barrels) if (b.alive) T.push({ p: b.pos, y: 0, b }); if (typeof heroBodies === 'function') for (const H of heroBodies()) T.push({ p: H.p, y: .9, H }); if (typeof CP !== 'undefined' && CP.on) for (const B of CP.bots) if (!B.cpDown && B.team !== 0 && B.root.visible) T.push({ p: (B.pd || B.wp).clone(), y: .9, H: B }); /* (12i) the CUBE PAINT bots: the lock-on / lunge in her frame (gfL below), the hit itself cpMelee */ /* (Colin) HEROES too: the melee lock-on / lunge steers onto a bot / another player (the hit itself: botMelee / netPupMelee) */
  if (GF.local && !world) for (const t of T) t.p = gfL(t.p, new THREE.Vector3()); /* (build 230) off the flat world: where they are in HER frame, for the lock-on + lunge */ return T; }
function melLock(h, reach, cone) { const P = player; let best = null, bs = Infinity;
  for (const T of melTargets()) { const dx = T.p.x - P.pos.x, dz = T.p.z - P.pos.z, d = Math.hypot(dx, dz); if (d > reach || d < .05 || Math.abs(T.p.y + T.y - P.pos.y - 1) > 2.5) continue;
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - h), Math.cos(Math.atan2(dx, dz) - h))); if (off > cone) continue;
    const sc = d * Math.sin(off) + .55 * d; if (sc < bs) { bs = sc; best = { d, h: Math.atan2(dx, dz) }; } }
  return best; }
function meleeGo(flick, aimNow) { if (player.melLockT && clock < player.melLockT) return; /* (12 MELV) staggered by a counter */
  const P = player, rec = RECS[charId]; if (!model || !rec || P.kd || P.rollT > 0 || P.slideT > 0) return;
  if (SMASH.on || (P.mel && P.mel.sm)) return smashGo(flick, aimNow); /* SMASH MELEE (09b): the perf panel's MELEE STYLE switch */
  const fx = flick ? flick.x : 0, fy = flick ? flick.y : 0, key = Math.abs(fx) > Math.abs(fy) ? 'side' : fy < -.2 ? 'down' : 'up';
  if (P.mel) { P.melQ = key; P.melQn = Math.min(P.mel.air ? 1 : MEL.queue, (P.melQn || 0) + 1); return true; } /* (the air chain buffers ONE swipe: a steady flip-kick, flip-kick) */
  const fists = MEL.style === 'FISTS', air = !P.grounded && P.pos.y > .4;
  const cont = (P.melChain || 0) > 0 && (fists || P.melKey === key), ix = cont ? (P.melIx + 1) % (fists ? MEL.fist.length : MEL.links) : 0;
  let clip = air ? (key === 'side' ? MEL.air.spin : MEL.air.clip) : fists ? MEL.fist[ix] : MEL.chains[key][ix % MEL.chains[key].length]; if (!rec.full || !rec.full[clip]) return false;
  const len = rec.full[clip].duration, C = MEL.clip[clip] || {}, pk = melPeaks(rec, clip);
  const dur = air ? (key === 'side' ? MEL.air.spinDur : MEL.air.dur) : C.beat || clamp(len / MEL.rate, MEL.beatMin, MEL.beatMax), at = C.at || (fists ? pk[0] : MEL.at[Math.min(ix, 2)]);
  // heading: where she is aiming / running / facing -- then the magnet
  let h = melStick() ?? (aimNow && player.aimNow ? P.yaw : wish.lengthSq() > .04 ? Math.atan2(wish.x, wish.z) : P.yaw); /* (MELEE STEER, 09b) the left stick first */
  let tgtP = null; const maxD = C.max || 2.2, L = melAim(h, dur * (air ? .35 : at)); if (L) h = L.h; /* ONE MELEE AIM (09b melAim): the old per-style locks retired */
  const win = fists ? MEL.fistWin[clip] : null, spend = win ? (win[1] - win[0]) * dur : dur * .725 * (L ? MEL.lock.front : 1);
  const vsm = typeof VSM !== 'undefined' && VSM.on, want = L ? clamp((L.d - MEL.arrive) * (vsm ? VSM.str : 1), 0, Math.max(maxD, MEL.lock.reach, vsm ? VSM.r : 0)) : win && win[2] ? 3.2 : MEL.free;
  const span0 = air && key === 'side' ? MEL.air.spinFrom : 0, span = air ? (key === 'side' ? MEL.air.spinTo - MEL.air.spinFrom : MEL.air.end) : 1;
  const vAir = Math.max(L ? clamp((L.d - MEL.arrive) / (dur * .725), 0, MEL.maxV) : 0, MEL.air.v);
  P.mel = { clip, len, dur, span0, span, t: 0, u: 0, h, ix, key, at: air ? .35 : at, v: air ? vAir : Math.min(MEL.maxV, want / Math.max(.05, spend)), lock: !!L, win: air ? null : win, pk: air ? [] : pk, segI: 1, segT: 0, segV: 0, hitT: new Map(), last: null, air,
    fin: ix === (fists ? MEL.fist.length : MEL.links) - 1, pow: MEL.power[Math.min(ix, 2)], vyAim: air && L && L.dy !== undefined && Math.abs(L.dy) > .35 ? clamp(L.dy / (dur * .35), -12, 6) : null, aimY: L && L.dy !== undefined ? P.pos.y + L.dy : null };
  if (L) { let bd = 1e9; for (const T of melTargets()) { const dd = Math.hypot(T.p.x - P.pos.x, T.p.z - P.pos.z); if (Math.abs(dd - L.d) < bd) { bd = Math.abs(dd - L.d); tgtP = T.p; } } P.mel.tgt = tgtP; }
  P.mel.cv = new THREE.Vector3(P.vel.x, 0, P.vel.z); /* (MKM) her momentum at the strike's start */
  P.mel.v0 = Math.max(0, P.vel.x * Math.sin(h) + P.vel.z * Math.cos(h)); if (fists && !air) P.mel.segI = 0; // (build 111) FLOW: her speed in, along the strike
  P.melIx = ix; P.melKey = key; P.melQ = null; P.melQn = 0; P.yaw = h; P.swingT = 9;
  if (air && P.jumps === 2 && act.tuck) { const F = P.aflip; /* after the double jump EVERY air kick is a FLIP kick until she lands: the flip is re-armed */
    if (F) { F.fast = 0; F.settle = 0; F.finish = 0; F.th = Math.round(F.th / 6.283) * 6.283; F.w = Math.sign(F.w || 1) * Math.max(Math.abs(F.w), AFLIP.rate); F.t0 = clock; } else flipStart(null); }
  if (!sfxSet('whoosh', .55, .9, 1.1)) sfxWhoosh(); sfxMeleeVoice('swing'); /* (build 564) her effort voice (06) */ return true;
}
function meleeTick(dt) {
  const P = player; P.melChain = Math.max(0, (P.melChain || 0) - dt); smTrack(dt); const m = P.mel; if (!m) return; if (m.sm) { smashTick(m, dt); return; }
  m.t += dt; m.u = m.t / m.dur;
  // a LURCH before every later beat: re-aim at the nearest target and close on it
  if (m.segI < m.pk.length && m.u >= m.pk[m.segI] - MEL.seg.lead / m.dur) { { const st = melStick(); if (st !== null) m.h = st; } /* (MELEE STEER) the lurch goes where the stick says */ const L = melAim(m.h, MEL.seg.lead); if (L) m.h = L.h;
    const d = L ? clamp(L.d - MEL.arrive, 0, MEL.seg.max) : m.win ? MEL.flow.beat : MEL.seg.free; m.segT = MEL.seg.dur; sfxSet('whoosh', .5, .95, 1.2); m.segV = d / (MEL.seg.dur * (1 - MEL.carry / 2)); m.segI++; }
  if (m.u >= m.at * MEL.from) melSweep(m);
  // (his: "you can press it so fast that it CUTS IT OFF EARLY. There should be a certain PACE to how fast you can do them"): an AIR kick plays at least
  // FLIPKICK.minGap s (its strike + a few frames of follow-through) before the buffered next one starts
  const cut = P.melQn > 0 && m.u >= Math.min(.95, m.at + MEL.cancel) && (!m.air || m.t >= FLIPKICK.minGap);
  let out = false; if (EXIT.on && !m.air) { const X = EXIT.clip[m.clip] || EXIT.def; /* EARLY EXIT: past `exit` a move / jump / dodge takes over; no input = cut at `end` */
    if (m.u >= X.exit && (wish.lengthSq() > .04 || P.jumpBuf > 0 || input.jump || input.roll || P.melQn > 0)) out = EXIT.blend;
    else if (m.u >= X.end) out = EXIT.idle; }
  if (out) P.melOut = { k: out, t: .2 }; /* the anim crossfade out of the strike runs at this rate (08_select) */
  if (m.u >= 1 || cut || out || P.kd) { P.mel = null; P.melChain = MEL.window; const q = P.melQ; if (q && !P.kd) { P.melQn--; meleeGo(q === 'side' ? { x: 1, y: 0 } : q === 'down' ? { x: 0, y: -1 } : { x: 0, y: 1 }, false); } }
}
function meleeVel(dt) {
  const P = player, m = P.mel; if (m.sm) { smashVel(dt, m); melDrive(m, dt); return; } let v = 0;
  if (m.air) { v = m.v; P.vel.y = m.vyAim !== null && m.vyAim !== undefined && (m.vyAim < 0 ? P.pos.y > m.aimY : P.pos.y < m.aimY) ? m.vyAim : -MEL.air.drop; } /* (ONE MELEE AIM) the air kick dives / climbs to the target's chest first */
  else if (m.win) { // (build 111, his: "they stop her momentum... it needs to carry forward and end on forward momentum")
    const [a, b] = m.win, e = .12; if (m.u > a && m.u < b) v = m.v * Math.min(1, (m.u - a) / e, (b - m.u) / e);
    v = Math.max(v, Math.max(MEL.flow.floor, Math.min(m.v0 || 0, MEL.flow.carryMax)) * (1 - MEL.flow.bleed * m.u)); // the momentum she came in with, bleeding a little, never to a stop
    if (m.lock && m.tgt) { const d = Math.hypot(m.tgt.x - P.pos.x, m.tgt.z - P.pos.z); if (d < MEL.arrive) v = Math.min(v, MEL.flow.floor * .4); }
    // (build 112, his: "it shouldn't carry forward at the end unless you're holding forward") the last `tail` of a strike eases to a stop -- unless the stick asks forward
    const fwd = wish.lengthSq() > .04 && (wish.x * Math.sin(m.h) + wish.z * Math.cos(m.h)) / Math.sqrt(wish.lengthSq()) > .5;
    if (!fwd && m.u > 1 - MEL.flow.tail) v *= clamp((1 - m.u) / MEL.flow.tail, 0, 1); } // ...but she never runs THROUGH the one she is hitting
  else { const arr = m.lock ? MEL.lock.front : 1, uu = clamp(m.u / arr, 0, 1); v = uu >= 1 ? 0 : (uu < MEL.carry ? 1 : 1 - (uu - MEL.carry) / (1 - MEL.carry)) * m.v;
    /* (his: "there's no carry-forward") the stick held FORWARD carries her through the swing at her entry speed (min a walk), into the run */
    const wl = wish.length(); if (EXIT.on && wl > .2 && (wish.x * Math.sin(m.h) + wish.z * Math.cos(m.h)) / wl > .5 && !(m.lock && m.tgt && Math.hypot(m.tgt.x - P.pos.x, m.tgt.z - P.pos.z) < MEL.arrive))
      v = Math.max(v, Math.max(MEL.flow.floor, Math.min(m.v0 || 0, RUN)) * Math.min(1, wl)); }
  if (m.segT > 0) { const f = 1 - m.segT / MEL.seg.dur; v = Math.max(v, m.segV * (f < MEL.carry ? 1 : 1 - (f - MEL.carry) / (1 - MEL.carry))); m.segT -= dt; }
  if (MKM.on && m.cv && mkmLock(P, m, v, m.tgt, MEL.arrive)) {} /* (MKM LOCK) a strike locked on a target: her momentum TURNED onto it, stopping on arrival */
  else if (MKM.on && m.cv) { const dx = Math.sin(m.h), dz = Math.cos(m.h), along = m.cv.x * dx + m.cv.z * dz, add = bmcAdd(P, m, v, along); P.vel.x = m.cv.x + dx * add; P.vel.z = m.cv.z + dz * add; } /* (MKM) her entry momentum kept, the lunge on top along the strike */
  else { P.vel.x = Math.sin(m.h) * v; P.vel.z = Math.cos(m.h) * v; } P.yaw = m.h; melDrive(m, dt);
}
/* MELEE KEEPS MOMENTUM (his: "with a lot of momentum, a right-stick swipe UP completely cancels her momentum. The swipe DOWN (slide tackle) keeps it, and that's
   exactly what the up should do"): meleeVel SET her ground velocity to strike-dir x the lunge speed every frame of the swing (entry speed kept only up to
   MEL.flow.carryMax = 4.8 m/s), so at 10 m/s a strike braked her to ~5. Now (ON) the velocity she had when the strike began (P.mel.cv, horizontal) is kept
   through the whole swing and the lunge is added on top along the strike -- only where the lunge is faster than her own speed that way (the slide's rule) --
   so a strike never slows her. Ground + air (the air kick's vertical aim is unchanged). Perf PLAYER & MOVES: MELEE KEEPS MOMENTUM ON / OFF. */
/* (his, on 1924: "MELEE AIM ASSIST GOT WORSE -- it used to feel so good, I'd just swipe and hit them. Now it's either not going towards them, or it goes towards them but
   doesn't really hit" + "ON SKATES it's worse: the swipe toward a guy who isn't dead ahead doesn't change her path") MKM (1738) kept her whole entry velocity through the strike
   and only ADDED the lunge -- so a locked strike's own braking onto the target (the arrive limit) was gone: running past, she slid by; running at it, she overshot it.
   MKM LOCK: when the strike is LOCKED on a target (the one melee aim), her speed is kept but TURNED onto the target -- max(her entry speed, the lunge) along the line
   to it -- and within the arrive distance it eases down to the lunge's own (it stops ON the target, the swing meets it). No lock = 1738's rule. ON SKATES the same
   velocity is written into the skate's own (P.sk.v: the blades move her from it), so a swipe bends her path onto the target too. */
function mkmLock(P, m, v, tgt, arrive) { if (!m.lock) return false; const T = m.tgtG && m.tgtG.alive ? (m.tgtG.c || m.tgtG.pos) : tgt; if (!T) return false;
  const dx = T.x - P.pos.x, dz = T.z - P.pos.z, d = Math.hypot(dx, dz); if (d < .05) { P.vel.x = P.vel.z = 0; return true; }
  if (bmcOn(P)) { const s = Math.min(Math.max(BMC.cap, Math.hypot(m.cv.x, m.cv.z)), Math.hypot(m.cv.x, m.cv.z) + Math.max(0, v) * BMC.amt); P.vel.x = dx / d * s; P.vel.z = dz / d * s; m.h = Math.atan2(dx, dz); BMC.last = +s.toFixed(1); return true; }   /* (BLADE MELEE CARRY) her speed + the lunge, turned onto the target, no arrive brake: a launch through it */
  const carry = Math.hypot(m.cv.x, m.cv.z) * (MKM.keep ?? .9), near = d < arrive + .6, s = near ? Math.min(Math.max(v, 0), Math.max(1, (d - arrive * .6) * 6)) : Math.max(v, carry);
  P.vel.x = dx / d * s; P.vel.z = dz / d * s; m.h = Math.atan2(dx, dz); if (P.sk && P.sk.v) { P.sk.v.x = P.vel.x; P.sk.v.z = P.vel.z; } return true; }
var MKM = { on: (() => { try { return localStorage.getItem('santa.mkm') !== '0'; } catch (e) { return true; } })() };
/* (Colin, Dec 18, the ball mode on blades: "the right-stick MELEE moves on skates must CARRY her velocity, the way the slide adds to it") BLADE MELEE CARRY: on blades a
   strike ADDS its lunge (x BMC.amt) on top of her speed instead of max(speed, lunge) -- a locked strike turns that onto the target with no arrive brake (a launch at
   it, not a stop); capped at max(BMC.cap, her own entry speed). The ball's hit takes .5 of her travel (was .35). BMC.foot: the same on foot. Perf: BLADE MELEE CARRY,
   CARRY AMOUNT. */
var BMC = { on: (() => { try { return localStorage.getItem('santa.bmc') !== 'OFF'; } catch (e) { return true; } })(), foot: (() => { try { return localStorage.getItem('santa.bmcfoot') === 'ON'; } catch (e) { return false; } })(), amt: (() => { try { const v = parseFloat(localStorage.getItem('santa.bmcamt')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })(), cap: 32, last: 0 };
function bmcOn(P) { return BMC.on && (BMC.foot || (typeof bladesOn === 'function' && bladesOn()) || P.skKeep > 0); }
function bmcAdd(P, m, v, along) { if (!bmcOn(P)) return Math.max(0, v - Math.max(0, along)); const e = Math.hypot(m.cv.x, m.cv.z), add = Math.max(0, v) * BMC.amt, top = Math.max(BMC.cap, e); return Math.max(0, Math.min(add, top - Math.max(0, along))); }
setTimeout(() => { if (window.JAX) window.JAX.BMC = BMC; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BLADE MELEE CARRY: ' + (BMC.on ? 'ON (a strike on blades ADDS its lunge to her speed' + (BMC.foot ? ', on foot too)' : ')') : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BMC.on = !BMC.on; try { localStorage.setItem('santa.bmc', BMC.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  const c = document.createElement('button'), lc = () => c.textContent = 'MELEE CARRY ON FOOT TOO: ' + (BMC.foot ? 'ON' : 'OFF'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BMC.foot = !BMC.foot; try { localStorage.setItem('santa.bmcfoot', BMC.foot ? 'ON' : 'OFF'); } catch (er) {} lc(); l(); }); perfRow('PLAYER & MOVES', c);
  if (typeof perfStep === 'function') perfStep('CARRY AMOUNT', () => BMC.amt, v => { BMC.amt = Math.round(v * 100) / 100; try { localStorage.setItem('santa.bmcamt', String(BMC.amt)); } catch (e) {} }, .1, 0, 2, v => (+v).toFixed(1) + 'x lunge'); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'MELEE KEEPS MOMENTUM: ' + (MKM.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MKM.on = !MKM.on; try { localStorage.setItem('santa.mkm', MKM.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); if (window.JAX) window.JAX.MKM = MKM; }, 0);
// MELEE SMASHES BLOCKS (build 641, his: "the MELEE should basically be similar to the swipe-down-on-the-right-stick SLIDE, in that it just absolutely
// DEMOLISHES through stuff"): the slide's carve (blockCarve) on every melee -- the SMASH chain (its lunge + each of the 3 hits) and the plain / air melee.
//  * THE DRIVE: while a strike carries her forward (> MSB.drive.minV m/s), every frame the box ahead of her body (her whole height x her width x the step
//    ahead, growing with her speed) breaks: walls never stop a lunge. Each block costs SLT.loss of this strike's speed (to MSB.lossMax), applied to the
//    velocity the strike set THIS frame (never compounding).
//  * THE BITE: each attack, at its first hit frame, breaks the blocks in its reach in front of her (MSB.bite: a finisher reaches further and wider, and kicks harder).
// The slide's per-block effects (debris, loot, collapse, regrowth, crunch, the front warp) and its 'tn' online sync; STATIC boxes still stop her.
// MELEE SMASHES BLOCKS ON / OFF on the perf panel (PLAYER & MOVES), remembered (santa.melsmash); OFF = the old sweep that knocks out a few blocks.
const MSB = { on: true, lossMax: .35, drive: { from: .25, ahead: .9, minV: 2, w: [-.45, -.15, .15, .45], h: 1.75 },
  bite: { reach: 1.5, fin: 2.4, w: [-.5, -.25, 0, .25, .5], finW: [-.85, -.55, -.25, 0, .25, .55, .85], h: 1.75 }, st: {} };
try { if (localStorage.getItem('santa.melsmash') === '0') MSB.on = false; } catch (e) {}
const _mbU = new THREE.Vector3(), _mbR = new THREE.Vector3();
function melFrame(m) { const P = player, pw = gravPt(P.pos).clone(), dir = gravDir(new THREE.Vector3(Math.sin(m.h), 0, Math.cos(m.h))).normalize(), up = (GF.kind === 'flat' ? _mbU.set(0, 1, 0) : gravUp(pw, _mbU)).clone();
  return { pw, dir, up, right: _mbR.crossVectors(dir, up).normalize().clone() }; }
function melDrive(m, dt) { if (!MSB.on || !m) return; const P = player, spd = Math.hypot(P.vel.x, P.vel.z); if (spd < MSB.drive.minV) return;
  const F = melFrame(m), D = MSB.drive, broke = blockCarve(F.pw, F.dir, F.up, F.right, D.from, D.ahead + spd * dt * 1.5, D.w, D.h, dt, MSB.st);
  if (broke) m.bloss = Math.min(MSB.lossMax, (m.bloss || 0) + broke * SLT.loss);
  if (m.bloss) { P.vel.x *= 1 - m.bloss; P.vel.z *= 1 - m.bloss; } } /* on the velocity the strike just set this frame: a fixed fraction, not a running scrub */
function melBite(m) { if (!MSB.on) return; const F = melFrame(m), B = MSB.bite, fin = !!m.fin;
  blockCarve(F.pw, F.dir, F.up, F.right, .3, fin ? B.fin : B.reach, fin ? B.finW : B.w, B.h, 1, MSB.st, fin ? 1.4 : 1); }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'); row.appendChild(b);
  const lbl = () => b.textContent = 'MELEE SMASHES BLOCKS ' + (MSB.on ? 'ON (drives through walls)' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MSB.on = !MSB.on; try { localStorage.setItem('santa.melsmash', MSB.on ? '1' : '0'); } catch (er) {} lbl(); }); }, 0);
// THE HIT: the blade (tip + middle) or her hands / feet sweep as segments since last frame
const _mp = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function melPoints() { const rec = RECS[charId], out = [];
  if (MEL.style === 'SWORD' && !player.mel.air && !player.mel.sm) { const S = bladePts(); (S ? S.T : swordTip).getWorldPosition(_mp[0]); (S ? S.M : swordMid).getWorldPosition(_mp[1]); out.push(_mp[0].clone(), _mp[1].clone()); return out; }
  if (!rec.limbs) { rec.limbs = []; rec.scene.traverse(o => { if (o.isBone && /(RightHand|LeftHand|RightFoot|LeftFoot)$/.test(o.name)) rec.limbs.push(o); }); }
  for (const b of rec.limbs) out.push(b.getWorldPosition(new THREE.Vector3()));
  if (player.mel.sm && rec.smHips) { const m = player.mel; out.push(rec.smHips.getWorldPosition(new THREE.Vector3()).add(gravDir(new THREE.Vector3(Math.sin(m.h) * .9, .15, Math.cos(m.h) * .9)))); } /* SMASH: her BODY leads too (a lunge that arrives connects) */
  return out; }
function segDist(p, a, b) { const ab = _t.copy(b).sub(a), l2 = ab.lengthSq(), t = l2 > 1e-8 ? clamp(_k.copy(p).sub(a).dot(ab) / l2, 0, 1) : 0; return _cc.copy(a).addScaledVector(ab, t).distanceTo(p); }
function melSweep(m) {
  if (!m.bit) { m.bit = true; melBite(m); } /* (build 641) the strike's bite: once per attack, at its first hit frame */
  const P = player; model.updateMatrixWorld(true); const pts = melPoints(), last = m.last || pts; m.last = pts.map(v => v.clone());
  const sword = MEL.style === 'SWORD' && !m.sm, smG = [], push = gravDir(new THREE.Vector3(Math.sin(m.h), 0, Math.cos(m.h))); // (build 230) her bones are world points: the push too
  let hit = 0, cut = 0, hm = null, kill = false, cutMetal = 0, cutRub = 0; const touched = new Set(), at = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) { const a = last[i], b = pts[i];
    for (const T of melTargets(true)) { if (T.H) continue; const c = new THREE.Vector3(T.p.x, T.p.y + (T.G ? .8 : .55), T.p.z), id = T.G || T.b; if (T.G && !T.G.c) c.y = clamp((a.y + b.y) / 2, T.p.y + .25, T.p.y + Math.max(.5, (T.G.h || 1.8) - .2)); /* (ONE MELEE AIM) a body is a CAPSULE base -> its height: a high kick into a mech's chest lands (it was a ball at .8 m) */
      if (segDist(c, a, b) > (T.G ? (T.G.r || .6) + .25 : .65)) continue; const lt = m.hitT.get(id); if (lt !== undefined && m.t - lt < MEL.rehit) continue; m.hitT.set(id, m.t);
      if (T.G) { hurtGolem(T.G, m.sm ? m.sm.dmg : (MEL.dmg[MEL.style] || 1) * (m.fin ? 1.5 : 1), push.clone().multiplyScalar(m.fin ? 2 : 1), b.clone()); hm = melMat(T.G); player.melTgt = T.G; player.melTgtT = clock; /* the COMBO target (09b melAim) */ if (m.sm) { smashLaunch(T.G, push, m); smG.push(T.G); }
        if (!T.G.alive || (T.G.robot && T.G.robot.dying)) kill = true; } else { if (T.b.fuse < 0) T.b.fuse = .35; hm = 'metal'; }
      at.copy(c); hit++; }
    if (NET.vs) { const nh = netPupMelee(a, b, m, push); if (nh) { at.copy(nh); hit++; hm = 'robot'; } } /* ONLINE VERSUS (11_net) */
    if (BOT.list.length) { const bh = botMelee(a, b, m, push); if (bh) { at.copy(bh); hit++; hm = 'robot'; } } /* BOT PLAYERS (12_bots) */
    if (typeof CP !== 'undefined' && CP.on) { const ch = cpMelee(a, b, m, push); if (ch) { at.copy(ch); hit++; hm = 'robot'; } } /* (12i) a CUBE PAINT bot */
    if (typeof hublMelee === 'function') { const hh = hublMelee(a, b, m, push); if (hh) { at.copy(hh); hit++; hm = 'robot'; } } /* (12g) the hub's NPCs: a reaction, never damage */
    if (typeof arnMelee === 'function') { const ah = arnMelee(a, b, m, push); if (ah) { at.copy(ah); hit++; hm = 'metal'; } } /* (05y) the arena ball */
    if (typeof conMelee === 'function') { const ch = conMelee(a, b, m, push); if (ch) { at.copy(ch); hit++; hm = 'metal'; } } /* (05za) the Construct's loose cubes */
    { const PR = propAt(b, .15); if (PR && !m.hitT.has(PR)) { m.hitT.set(PR, m.t); hurtProp(PR, 3, push); at.copy(b); hit++; hm = 'wood'; if (!PR.alive) kill = true; } }
    { const dh = typeof drnMelee === 'function' ? drnMelee(a, b, m, push) : null; if (dh) { at.copy(dh); hit++; hm = 'metal'; } } /* (1138) a hostile DRONE (12c) */
    { if (typeof hbMelee === 'function' && !m.hitT.has(HB) && hbMelee(b, push)) { m.hitT.set(HB, m.t); at.copy(b); hit++; hm = 'metal'; } } /* (Dec 9) her melee knocks the helper robot (05w) */
    { const CC = craneAt(b, .15); if (CC && !m.hitT.has(CC)) { m.hitT.set(CC, m.t); craneHurt(CC, CR.melee, b.clone()); at.copy(b); hit++; hm = 'metal'; } } // (build 202) the crane (05c)
    if (typeof FRX !== 'undefined' && FRX.on && !m.hitT.has(FRX)) { const fn = frxImpact(b, sword ? .5 : m.sm ? .75 : .55, m.fin || m.sm ? 1.5 : 1, push); if (fn) { m.hitT.set(FRX, m.t); at.copy(b); cut += Math.min(4, fn); hm = hm || 'stone'; } }   /* (lane G, 12n) the fractured houses take his melee */
    { const HV = hiveAt(b, .15); if (HV && !m.hitT.has(HV)) { m.hitT.set(HV, m.t); hiveHurt(HV, 3, b.clone()); at.copy(b); hit++; hm = 'robot'; } } // (build 216) the hive (05d)
    // the blocks it passes through (the sword cuts; fists knock out a few)
    for (let s = 0; s <= 2; s++) { const q = _k.copy(a).lerp(b, s / 2), R = sword ? .32 : .24;
      for (let ii = Math.floor((q.x - R) / CELL); ii <= Math.floor((q.x + R) / CELL); ii++) for (let jj = Math.max(0, Math.floor((q.y - R) / CELL)); jj <= Math.floor((q.y + R) / CELL); jj++) for (let kk = Math.floor((q.z - R) / CELL); kk <= Math.floor((q.z + R) / CELL); kk++) {
        if (cut >= (sword ? 6 : m.sm ? 4 : 2)) break; const cl = cells.get(key(ii, jj, kk)); if (!cl) continue;
        const x = (ii + .5) * CELL, y = (jj + .5) * CELL, z = (kk + .5) * CELL; if (Math.hypot(x - q.x, y - q.y, z - q.z) > R + CELL * .5) continue;
        { const sf = cellSurf(cl); if (sf === 'metal') cutMetal++; else if (cl.fam === 'moss') cutRub++; } /* what the blade went through, by the shared SURFACE TAG (build 334) */
        touched.add(cl.sid); spawnDebris(x, y, z, push.x * rand(2, 5) + rand(-1.5, 1.5), rand(2, 5), push.z * rand(2, 5) + rand(-1.5, 1.5), cl.color, CELL * rand(.3, .55), rand(2, 4), 6, cl.fam); removeCell(cl); cut++; at.set(x, y, z); } }
    if (cut < (sword ? 6 : m.sm ? 4 : 2)) { const vn = voxMelee(b, sword ? .6 : .45, null, 4); if (vn) { cut += vn; cutRub += vn; at.copy(b); } } } /* (build 252) the blade digs the voxel sandbox (02b) */
  if (touched.size) { collapse(touched); markHit(touched); cellsDirty(); }
  if (hit || cut) warpMelee(at.clone(), push, !!m.sm, !!m.fin); /* GRID WARP (03b, build 517): the melee punches the grid */
  if ((hit || cut) && m.sm) smashHit(m, at, push, hit, cut, hm, kill, smG);
  else if (hit || cut) {
    const hot = sword ? [0xd8ffff, 0x40e8ff] : [0xffffd0, 0xffa040];
    for (let q = 0; q < (hit ? 12 : 5); q++) puff(at, new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.12, .28), .09, .02, hot[0], hot[1], true, 1, 1, -10);
    const nu = sword && SWSND.on; /* (build 329) the NEW material impacts; OLD = the perf panel's A/B back to the hiss + tink + pinged chips */
    if (hit && sword) { saberHitFx(at, push, m.fin); if (!nu) sfxSaberHit(m.fin); haptic(m.fin ? 35 : 18); HST.t = Math.max(HST.t, m.fin ? .14 : .09); shk('melee', m.fin ? .38 : .22); }
    if (nu) { const cm = cutMetal * 2 > cut ? 'metal' : cutRub * 2 > cut ? 'rubble' : 'stone';
      if (hit) { HST.t = Math.max(HST.t, m.fin ? MEL.finStop : MEL.hitStop); shk('melee', m.fin || kill ? .34 : .2); if (!sfxImpact(hm || 'robot', kill || m.fin)) sfxClink(); }
      if (cut) { const big = cut >= 4 || m.fin; if (!hit) shk('melee', big ? .2 : .13); sfxImpact(cm, big && !hit, hit ? .6 : 1); haptic(big ? 22 : 12); } }
    else if (hit) { HST.t = Math.max(HST.t, m.fin ? MEL.finStop : MEL.hitStop); shk('melee', m.fin ? .28 : .16); if (!sfxSet('mhit', .6, m.fin ? .75 : .95, m.fin ? .9 : 1.15)) sfxClink();
      sfxSet(sword ? 'clang' : 'ping', sword ? .5 : .25, sword ? .95 : 1.2, sword ? 1.15 : 1.4); }
    else { shk('melee', .08); sfxSet('stone', .4, 1, 1.2); if (sword) sfxSet('ping', .22, 1.3, 1.6); }
  }
}

// what an enemy is MADE OF, for the sword's impact sound (build 329): the robots / drones / mechs / centipede are metal machines, the kasa is rock, the wasp is soft
function melMat(G) { return G.wasp ? 'flesh' : G.kasa ? 'stone' : 'robot'; }
function propAt(p, pad = 0, L = PROPS) { for (const R of L) if (R.alive && p.x > R.st.min.x - pad && p.x < R.st.max.x + pad && p.y > R.st.min.y - pad && p.y < R.st.max.y + pad && p.z > R.st.min.z - pad && p.z < R.st.max.z + pad) return R; return null; }
function hurtProp(R, dmg, push, at) { if (!R.alive) return; if (NET.coop && netCoopProp(R, 'h', dmg, push)) return; /* ONLINE CO-OP (11_net) */ R.hp -= dmg; sfxSet(R.kind === 'set' ? 'stone' : 'imp_wood', .55, .85, 1.1);
  if (R.dcol !== undefined) { const p = at || R.c; for (let q = 0; q < 4; q++) spawnDebris(p.x, p.y, p.z, rand(-2.5, 2.5) - (push ? push.x : 0) * 2, rand(1.5, 4), rand(-2.5, 2.5) - (push ? push.z : 0) * 2, q % 2 ? R.dcol : 0x8a8292, rand(.05, .1), rand(.8, 1.4), 10); /* (build 382) every hit CHIPS it, in its colour */
    for (let q = 0; q < 3; q++) puff(p.clone(), new THREE.Vector3(rand(-1.5, 1.5), rand(.5, 2), rand(-1.5, 1.5)), rand(.3, .5), .08, .3, R.dcol, facH(0x6a6470), false, .7, 2); }
  else for (let q = 0; q < 4; q++) puff(R.c.clone(), new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.3, .5), .1, .25, facH(0xd8b98a), facH(0x8a6a40), false, .6, 2);
  R.g.rotation.z = rand(-.06, .06); setTimeout(() => { if (R.alive) R.g.rotation.z = 0; }, 90);
  if (R.hp <= 0) smashProp(R, push); }
function smashProp(R, push, fall) { /* (build 383) fall: a set piece that lost its support -- it drops whole as one rigid chunk (09b) */
  if (!R.alive) return; if (NET.coop && netCoopProp(R, 's', 0, push)) return; /* ONLINE CO-OP (11_net) */ R.alive = false; R.g.visible = false; for (const b of R.cols || [R.st]) { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); } /* (build 379) a set piece: all its colliders */
  const s = R.st.max.clone().sub(R.st.min), pv = push ? push.clone().setY(0) : new THREE.Vector3();
  { const col = R.dcol !== undefined ? R.dcol : R.id === 'tank' ? 0xa0204c : 0x9a6a38;
    if (fall) { /* (build 386) a set piece that lost its support drops WHOLE as one chunk (OWN: 09b, RAPIER: 02c), then what it held follows */
      debrisBox(R.st.min, R.st.max, col, null, { n: 1, burst: 0, soft: true, shrink: R.id === 'arch' ? .8 : .95 }); sfxSet('stone', .35, .7, .9);
      for (let q = 0; q < 2; q++) puff(R.c.clone(), new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1)), rand(.5, .8), .2, .8, facH(0xb8aec0), facH(0x6a6470), false, .4, 2);
      setTimeout(() => { if (!selecting && PROPS.includes(R)) { R.alive = true; R.hp = R.hp0 || 2; R.g.visible = true; STATIC.push(...(R.cols || [R.st])); } }, 45000); chkCollapse(R); return; } }
  let chunked = false; { const L = R.cols && R.cols.length ? R.cols : [R.st], pal = R.dcol !== undefined ? [R.dcol, R.dcol, 0x4a4250, 0x6a6070] : R.id === 'tank' ? [0xa0204c, 0x7a1438, 0xd08a2a, 0x3a3a44] : [0x9a6a38, 0xb07c44, 0x7a5228, 0xc49056];
    for (const b of L) chunked = debrisBox(b.min, b.max, pal, pv, { n: Math.max(2, Math.floor(16 / L.length)), shrink: R.id === 'arch' ? .7 : .88 }) || chunked; } /* (build 383 RAPIER / 386 OWN) the piece breaks into real chunks (02c debrisBox) */
  for (let q = 0; q < (chunked ? 6 : R.id === 'crates' ? 22 : 14); q++) spawnDebris(R.st.min.x + Math.random() * s.x, R.st.min.y + Math.random() * s.y, R.st.min.z + Math.random() * s.z,
    pv.x * 2 + rand(-4, 4), rand(3, 8), pv.z * 2 + rand(-4, 4), pickOf(Math.random, R.dcol !== undefined ? [R.dcol, R.dcol, 0x4a4250, 0x6a6070] : R.id === 'tank' ? [0xa0204c, 0x7a1438, 0xd08a2a, 0x3a3a44] : [0x9a6a38, 0xb07c44, 0x7a5228, 0xc49056]), rand(.08, .22), rand(2.5, 4.5), 12);
  if (R.id === 'tank') { explode(R.c.clone(), 2.8, 1.2, 1, false, LASERFIX.on ? 'boom' : 'plasma', 'plasma'); sfxSet('clang', .7, .7, .85); } // (build 155) a tank goes up in a plasma blast
  for (let q = 0; q < 6; q++) puff(R.c.clone(), new THREE.Vector3(rand(-3, 3), rand(.5, 3), rand(-3, 3)), rand(.6, 1), .3, 1.1, facH(0xd8c4a0), facH(0x8a7a5a), false, .5, 2);
  sfxSet('imp_wood', .8, .7, .85); sfxSet('stone', .4, .8, 1); shk('melee', .1);
  if (R.kind === 'set') chkCollapse(R); /* (build 383) what it held up falls */
  if (R.kind !== 'set') lootBreak(R); /* (build 379: a wall / arch stone drops no loot) (build 246) THE LOOT: a weighted roll (volts / ammo / health / a power orb / a gun) + the break's hit-stop and burst (05g) */
  setTimeout(() => { if (!selecting && PROPS.includes(R)) { R.alive = true; R.hp = R.hp0 || (R.id === 'crates' ? 3 : 2); R.g.visible = true; STATIC.push(...(R.cols || [R.st])); } }, 45000); // it comes back in a while
}

// ---------------------------------------------------------------- the jetpack power-up
/* (2027, Colin: double-jump flips loop on, which he likes, but "using the JETPACK while flipping should finish the flip and come upright, like shooting" -- he kind
   of likes the ball too) JETPACK FLIP: STOP (default: the jetpack ends the flip loop the way a shot does -- the current turn finishes forward, fast, then she is
   upright) / KEEP FLIPPING (the old ball). Perf PLAYER & MOVES. */
var FFIN = { ease: (() => { try { return localStorage.getItem('santa.flipFinish') !== 'SNAP'; } catch (e) { return true; } })() };   /* FLIP FINISH: EASE (default) / SNAP (the old fast finish) */
var JETFLIP = { mode: (() => { try { return localStorage.getItem('santa.jetflip') === 'KEEP' ? 'KEEP' : 'STOP'; } catch (e) { return 'STOP'; } })() };
setTimeout(() => { if (window.JAX) { window.JAX.JETFLIP = JETFLIP; window.JAX.JETst = () => ({ fuel: JET.fuel, on: JET.on }); } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'JETPACK FLIP: ' + (JETFLIP.mode === 'STOP' ? 'STOP (the jetpack finishes the flip, upright)' : 'KEEP FLIPPING (the ball)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JETFLIP.mode = JETFLIP.mode === 'STOP' ? 'KEEP' : 'STOP'; try { localStorage.setItem('santa.jetflip', JETFLIP.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'FLIP FINISH: ' + (FFIN.ease ? 'EASE (eases out into upright)' : 'SNAP (the old fast finish)'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FFIN.ease = !FFIN.ease; try { localStorage.setItem('santa.flipFinish', FFIN.ease ? 'EASE' : 'SNAP'); } catch (er) {} lc(); }); perfRow('PLAYER & MOVES', c); } }, 0);
const JET = { fuel: 0, max: 5, thrust: 40, cap: 8.5, on: false, catchA: 90 }; /* (1054) catchA: the extra thrust while she is FALLING with the jet lit -- a re-press mid-fall used to net only ~10 m/s^2 against gravity (40 - g), so from a 25 m/s fall she just kept sinking to the ground; the eased JET CATCH (10 jcTick) still shapes it */
const fuelEl = document.getElementById('fuel'), fuelIn = fuelEl.firstElementChild;
function jetModel() {
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x5c6340, roughness: .6, metalness: .4 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8c9196, roughness: .35, metalness: .8 });
  for (const x of [-.11, .11]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .46, 12), shell); t.position.set(x, 0, 0);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 6, 0, 6.3, 0, 1.6), shell); cap.position.set(x, .23, 0);
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(.05, .075, .12, 10, 1, true), steel); noz.position.set(x, -.29, 0);
    g.add(t, cap, noz);
  }
  const strap = new THREE.Mesh(new THREE.BoxGeometry(.34, .06, .05), steel); strap.position.set(0, .08, .07); g.add(strap);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const backJet = jetModel(); backJet.visible = false; scene.add(backJet);
// HIS JETPACK (build 128, models/jetpack.glb: rigged on its own mixamorig_Spine2 -> attach -> main -> main_jet_l/r -> wing_l/r, a Disc on `main`; "align
// its Spine2 to her Spine2 and it fits"): mounted INSIDE her Spine2 bone at the inverse of its own Spine2's rest transform, so the two Spine2s coincide and it
// rides her torso. It FLEXES, subtly (hard surface): the wings fold at rest and spread + flutter while the jet fires; both main jets tilt up moving forward and
// split opposite in a turn; the Disc spins; the green glows + pulses (harder on thrust); the flame comes out of the main jets' tips.
// build 131 (his: "take the animation off the jetpack, it animates weird"): the bones stay at rest -- no wing / jet / disc motion. It keeps
// its GLOW (the green band), breathing gently and brighter while it fires. The level PICKUPS now use his model too (chunk pickups were still
// built from the old procedural one) with a stronger glow of their own (`pickK`) so they read from across the level.
const JETPK = { gltf: null, root: null, glowK: 3.6, pickK: 6, pulse: { value: 1 }, pickPulse: { value: 1 }, k: 0, mount: null, pickMats: new Map() };
gltfLoader.load('./models/jetpack.glb?v=' + BUILD, g => { JETPK.gltf = g;
  for (const J of jetPickups) jetPickupModel(J.m); }, undefined, e => console.warn('jetpack', e));
const _jetPatched = new WeakSet();
function jetGlow(root) { root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = !!o.isSkinnedMesh === false; for (const m of [].concat(o.material)) if (!_jetPatched.has(m)) { _jetPatched.add(m); glowPatch(m, { kC: JETPK.glowK, vC: .5, pulse: JETPK.pulse }); } } }); }
// THE DISC (build 463, his: "I put a custom CIRCLE on the jetpack ... separated it as its own mesh so we could SPIN it ... but it's floating out IN FRONT of
// you, it's TOO BIG, and it's not where it is on the jetpack"). In jetpack.glb the skinned pack and its bones do not share a frame (the C4D export: the
// Armature node turned 90 deg + scaled .01, the bones' rest pose not where the mesh sits -- rest == bind, so the mesh simply draws at its raw vertices),
// and Disc is a child of the `main` BONE: placed by the bone frame it lands ~.4 m in front of her, at twice the size. So the disc is SEATED from the mesh:
// JDISC.at / .n / .r = the emblem socket on the pack's back, measured off the skinned mesh (raycast, file frame), re-parented to `main` through a pivot
// at that point (its local = inverse(main) * socket, so it still rides the pack), its geometry re-centred on its own bounds and scaled to the socket,
// facing out; it SPINS about its own face axis (JETPK.B.discSpin, faster with thrust -- jetFlex).
const JDISC = { at: new THREE.Vector3(-.031, .031, -.2845), n: new THREE.Vector3(-.17, .09, -.98).normalize(), r: .028, spin: 2.4, spinJet: 9 };
function jetDiscFix(sc) { const d = sc.getObjectByName('Disc'), main = sc.getObjectByName('main'); if (!d || !main || !d.isMesh) return null;
  sc.updateMatrixWorld(true); /* sc at identity: its world = the file frame the socket was measured in */
  const g = d.geometry.clone(); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), s3 = g.boundingBox.getSize(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z);
  const ax = s3.x < s3.y && s3.x < s3.z ? 'x' : s3.y < s3.z ? 'y' : 'z', rad = Math.max(s3.x, s3.y, s3.z) / 2; /* its face axis = the thinnest; lay it on local Z */
  if (ax === 'x') g.rotateY(Math.PI / 2); else if (ax === 'y') g.rotateX(Math.PI / 2);
  const W = new THREE.Matrix4().compose(JDISC.at, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), JDISC.n), new THREE.Vector3(1, 1, 1));
  const piv = new THREE.Group(); piv.name = 'DiscPivot'; piv.matrix.copy(main.matrixWorld.clone().invert().multiply(W)); piv.matrix.decompose(piv.position, piv.quaternion, piv.scale);
  const spin = new THREE.Group(); piv.add(spin); main.add(piv); d.parent.remove(d); d.geometry = g; d.position.set(0, 0, 0); d.quaternion.identity(); d.scale.setScalar(JDISC.r / rad);
  /* its textured face was the file's -Z: turn it to face out (+Z of the pivot = the socket normal) */ d.rotation.y = Math.PI; spin.add(d); return spin; }
function jetPickupModel(m) { // swap a pickup's stand-in for his model, on its own brighter-glowing material copies
  const c = skClone(JETPK.gltf.scene); jetDiscFix(c); /* (build 463) the disc in its socket */
  c.traverse(o => { if (!o.isMesh) return; o.frustumCulled = !!o.isSkinnedMesh === false; o.material = [].concat(o.material).map(mt => { let q = JETPK.pickMats.get(mt);
    if (!q) { q = mt.clone(); glowPatch(q, { kC: JETPK.pickK, vC: .5, pulse: JETPK.pickPulse }); JETPK.pickMats.set(mt, q); } return q; }); if (o.material.length === 1) o.material = o.material[0]; });
  c.scale.setScalar(1.25); m.clear(); m.add(c); }
function jetMount(rec) { // (re)mount on the current character's Spine2
  if (!JETPK.gltf || !rec || !rec.spine2 || JETPK.mount === rec) return; if (JETPK.root) JETPK.root.parent && JETPK.root.parent.remove(JETPK.root);
  const sc = skClone(JETPK.gltf.scene); const discSpin = jetDiscFix(sc); /* (build 463) */ jetGlow(sc); sc.updateMatrixWorld(true); const sp = sc.getObjectByName('mixamorig_Spine2');
  const root = new THREE.Group(); root.add(sc); rec.spine2.updateWorldMatrix(true, false);
  /* the jet's Spine2 lands on hers, keeping the jet file's own scale (its Armature is .01, bones in cm): local = S(sJet / sHer) * inverse(jetSpine2) */
  const sJ = new THREE.Vector3().setFromMatrixScale(sp.matrixWorld), sH = new THREE.Vector3().setFromMatrixScale(rec.spine2.matrixWorld);
  root.matrix.makeScale(sJ.x / sH.x, sJ.y / sH.y, sJ.z / sH.z).multiply(sp.matrixWorld.clone().invert()); root.matrix.decompose(root.position, root.quaternion, root.scale); rec.spine2.add(root);
  const b = n => sc.getObjectByName(n), B = { wing_l: b('wing_l'), wing_r: b('wing_r'), main_jet_l: b('main_jet_l'), main_jet_r: b('main_jet_r'), main: b('main'), tipL: b('Joint_3'), tipR: b('Joint_3_1'), disc: b('Disc') };
  B.rest = {}; for (const k of ['wing_l', 'wing_r', 'main_jet_l', 'main_jet_r']) if (B[k]) B.rest[k] = B[k].quaternion.clone();
  if (B.disc) { B.disc.geometry ? 0 : 0; let ax = new THREE.Vector3(0, 0, 1); const m = B.disc.isMesh ? B.disc : B.disc.children.find(c => c.isMesh); if (m) { m.geometry.computeBoundingBox(); const s3 = m.geometry.boundingBox.getSize(new THREE.Vector3()); ax = s3.x < s3.y && s3.x < s3.z ? new THREE.Vector3(1, 0, 0) : s3.y < s3.z ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1); } B.discAx = ax; B.discQ = B.disc.quaternion.clone(); }
  B.discSpin = discSpin; JETPK.root = root; JETPK.B = B; JETPK.mount = rec; root.visible = false; pickWarm(root); /* (build 340) compile it now, both render paths (05g) -- the first grab hitched */
}
const _jq = new THREE.Quaternion(), _jx = new THREE.Vector3(1, 0, 0);
function jetFlex(dt, has) {
  const P = player, rec = RECS[charId]; jetMount(rec); if (!JETPK.root) return false;
  JETPK.root.visible = has && !selecting; if (!JETPK.root.visible) return true;
  if (!JETPK.B.noz) JETPK.B.noz = jetNozzles(JETPK.root.children[0], JETPK.B); /* (build 348) the nozzle mouths, measured off the posed mesh the first time it shows (05g) */
  const on = JET.on ? 1 : 0; JETPK.k = damp(JETPK.k, on, 6, dt); const k = JETPK.k;
  JETPK.pulse.value = .8 + .2 * Math.sin(clock * 2.2) + k * .9;
  if (JETPK.B.discSpin) JETPK.B.discSpin.rotation.z += dt * (JDISC.spin + JDISC.spinJet * k); /* (build 463) the accent disc, spinning in its socket */
  return true;
}
const jetPickups = [];
const padMat = new THREE.MeshBasicMaterial({ color: 0x66e0ff, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false });
function addJetPickup(x, z) {
  const sp = { x, y: groundUnder(x, z, 50), z }, y = seatPickup(sp, 1.6, 3); x = sp.x; z = sp.z; /* (03 PICKUP SEAT) on the block layer, not inside it */
  const m = jetModel(); if (JETPK.gltf) jetPickupModel(m); m.position.set(x, y + 1.1, z); m.scale.setScalar(1.4); scene.add(m);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .7, 32), padMat); ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + .04, z); ring.visible = false; /* (build 372, his: no glow discs under pickups) */
  const J = { m, ring, y, t: 0, taken: -1 }; jetPickups.push(J); if (CUR) CUR.pickups.push(J);
}
for (const [x, z] of [[3, -2], [-14, 27], [20, 0], [24, 26]]) addJetPickup(x, z);
function updateJet(dt) {
  const P = player; JETPK.pickPulse.value = .85 + .3 * Math.sin(clock * 2.6);
  for (const J of jetPickups) {
    J.t += dt;
    if (J.taken >= 0) { J.taken -= dt; if (J.taken < 0) { J.m.visible = J.ring.visible = true; } continue; }
    pseatTick(J, 'y', J.m, 1.6, dt); /* (03 PICKUP SEAT) its blocks broken -> it falls; blocks grown into it -> lifted out */
    J.m.rotation.y += dt * 1.6; J.m.position.y = J.y + 1.1 + Math.sin(J.t * 2.4) * .12;
    if (Math.hypot(P.pos.x - J.m.position.x, P.pos.z - J.m.position.z) < 1.1 && Math.abs(P.pos.y + .9 - J.m.position.y) < 1.4) {
      J.taken = 20; J.m.visible = J.ring.visible = false; if (pickJet(J)) continue; /* (build 344) THE PICKUP FLOURISH (05g): it flies up, flips, lands on her back; the fuel comes when it attaches */
      JET.fuel = JET.max; sfxPickup();
      for (let i = 0; i < 14; i++) puff(J.m.position, new THREE.Vector3(rand(-3, 3), rand(0, 4), rand(-3, 3)), .5, .25, .05, facH(0xc8f4ff), facH(0x40a0ff), true, 1, 2);
    }
  }
  const has = JET.fuel > 0;
  fuelEl.style.display = has ? '' : 'none';
  fuelIn.style.width = (100 * JET.fuel / JET.max).toFixed(1) + '%';
  fuelEl.classList.toggle('low', JET.fuel < 1.2);
  fuelEl.classList.toggle('on', JET.on);
  // the pack rides on his back (the back RPG is gone, so it is free)
  const newPack = jetFlex(dt, has);
  backJet.visible = has && !!spine2 && !newPack;
  if (backJet.visible) {
    spine2.getWorldPosition(_v); const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    backJet.position.set(_v.x - fx * .2, _v.y - .05, _v.z - fz * .2); backJet.rotation.set(0, P.yaw, 0);
  }
}
const _noz = new THREE.Vector3();
// THE JETPACK (build 174, his: "a flipbook for the jetpack + a noise, it's hard like"): each nozzle shoots the FIRE FLIPBOOK (textures/
// fire_sheet.webp, the barrels' flame -- flameAdd) in green-cyan, a white-hot core + sparks; and a ROAR: filtered noise + a low saw growl,
// swelling while it fires, with a whoosh on ignition.
let jetSnd = null;
function jetSound(on, dt) { if (!AC) return;
  if (!jetSnd) { const bp = AC.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 700; const g = AC.createGain(); g.gain.value = 0; bp.connect(g);
    const src = sndLoop('loop_jet', bp); if (!src) return; g.connect(OUT()); jetSnd = { g, bp, src }; } /* (build 331) a recorded motor-roar loop (was filtered noise + a saw); none until it decodes */
  const t = AC.currentTime; jetSnd.g.gain.setTargetAtTime(on ? .8 : 0, t, on ? .04 : .12); jetSnd.bp.frequency.setTargetAtTime(on ? 2600 + Math.random() * 600 : 600, t, .05); jetSnd.src.playbackRate.setTargetAtTime(on ? 1 + Math.random() * .06 : .8, t, .05);
  if (on && !jetSnd.was) sfxSet('whoosh', .5, .7, .8); jetSnd.was = on; }
function jetFlame(dt) {
  if (JETPK.root && JETPK.root.visible && JETPK.B.noz && JETPK.B.noz.length) { jetNozFlame(JETPK.B.noz); return; } /* (build 348) out of the real nozzle mouths (05g) */
  if (JETPK.root && JETPK.root.visible && JETPK.B.tipL) { for (const [j, t] of [[JETPK.B.main_jet_l, JETPK.B.tipL], [JETPK.B.main_jet_r, JETPK.B.tipR]]) { if (!t) continue;
      t.getWorldPosition(_noz); const d = _noz.clone().sub(j.getWorldPosition(new THREE.Vector3())).normalize();
      puff(_noz, d.clone().multiplyScalar(rand(5, 8)).add(new THREE.Vector3(rand(-.4, .4), 0, rand(-.4, .4))), rand(.1, .16), .14, .03, facH(0xffffff), facH(0x80ffd0), true, 1, 3); // the white-hot core
      { const q = _noz.clone().addScaledVector(d, .12); fireEmit(q.x, q.y, q.z, .45, d.clone().multiplyScalar(rand(4, 7))); } // the flipbook flame
      if (Math.random() < .4) spark(_noz, d.clone().multiplyScalar(rand(4, 8)).add(new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1))), rand(.2, .35), rand(.1, .18), Math.floor(rand(0, 4)), facH([.6, 1.9, 1.2]), { drag: 2 });
      if (Math.random() < .35) puff(_noz, d.clone().multiplyScalar(rand(2, 4)), rand(.6, 1), .2, .8, facH(0xcfc8be), facH(0x8a857e), false, .45, 2, .8); } return; }
  if (!backJet.visible) return;
  for (const x of [-.11, .11]) {
    _noz.set(x, -.36, 0); backJet.localToWorld(_noz);
    puff(_noz, gravVis(new THREE.Vector3(rand(-.4, .4), -rand(5, 8), rand(-.4, .4))), rand(.12, .22), .2, .05, facH(0xfff2b0), facH(0xff5a10), true, 1, 3);
    if (Math.random() < .35) puff(_noz, gravVis(new THREE.Vector3(rand(-.6, .6), -rand(2, 4), rand(-.6, .6))), rand(.6, 1), .2, .8, facH(0xcfc8be), facH(0x8a857e), false, .45, 2, .8);
  }
}

// the launcher in the hand: its +Z (the tube) along weapon_root_right's +Y (forward out of the fist)
const HANDK = { rate: 14, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)) };
const handBone = () => (charId && RECS[charId] && RECS[charId].wR) || B.RightHand || null;

// ---------------------------------------------------------------- the RPG hold: two-bone IK on top of the rifle clips
// The rifle clips hold a rifle across the chest; an RPG sits ON the right shoulder: the right hand on the rear pistol grip,
// elbow tucked down under the tube; the left arm reaching forward to cradle the front. Grips are in launcher space (z = along the tube).
// the grips sit close enough that both elbows BEND (~90 deg): upper arm out ~45 deg, forearm back in, hand straight ahead of the shoulder
const RPG = { out: .17, up: .13, fwd: .05, gripR: new THREE.Vector3(0, -.14, .02), gripL: new THREE.Vector3(.02, -.1, .3),
  restPitch: 35 * Math.PI / 180, restSlide: .12, restSplay: .5 }; // splay: at rest the nose also swings OUT to his right (his photo) // AT REST (his reference: the RPG shouldered, nose ~35 deg up, right hand on the grip
// in front of the shoulder, left arm hanging free at his side)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _cc = new THREE.Vector3(), _t = new THREE.Vector3(), _k = new THREE.Vector3(), _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion();
function swingBone(bone, from, to) { // rotate `bone` in WORLD space by the swing that takes direction `from` onto `to`
  _dq.setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
  bone.getWorldQuaternion(_wq); bone.parent.getWorldQuaternion(_pq);
  bone.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq)));
  bone.updateMatrixWorld(true);
}
/* (915) is the elbow on the POLE's side of the shoulder -> hand line? (false = an inverted / inside bend) */
const _ohE = new THREE.Vector3(), _ohN = new THREE.Vector3(), _ohP = new THREE.Vector3(), _ohC = new THREE.Vector3();
function ikElbowSide(upper, lower, hand, pole) { upper.updateMatrixWorld(true); const a = upper.getWorldPosition(new THREE.Vector3()), b = lower.getWorldPosition(new THREE.Vector3()), c = hand.getWorldPosition(new THREE.Vector3());
  const n = c.clone().sub(a); const L = n.length(); if (L < 1e-4) return true; n.divideScalar(L); const e = b.clone().sub(a); e.addScaledVector(n, -e.dot(n)); if (e.length() < .01) return true; /* straight: no side */
  const p = pole.clone().addScaledVector(n, -pole.dot(n)); return p.lengthSq() < 1e-6 || e.dot(p) > 0; }
function ik2(upper, lower, hand, target, pole) {
  upper.getWorldPosition(_a); lower.getWorldPosition(_b); hand.getWorldPosition(_cc);
  const la = _a.distanceTo(_b), lb = _b.distanceTo(_cc);
  _t.copy(target).sub(_a); const d = clamp(_t.length(), .05, (la + lb) * .999); const n = _t.normalize();
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x));
  const pl = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
  _k.copy(_a).addScaledVector(n, x).addScaledVector(pl, h);
  swingBone(upper, _b.clone().sub(_a), _k.clone().sub(_a));
  lower.getWorldPosition(_b); hand.getWorldPosition(_cc);
  swingBone(lower, _cc.clone().sub(_b), _a.clone().addScaledVector(n, d).sub(_b));
}
/* RPG AT REST (Colin on STRETCH, 1132: "the RPG points steeply UP over his shoulder while idle ... his FRONT hand isn't touching the RPG"). Measured idle with
   the tube: CYANIDE 16.4 deg nose-up, MOUSSA 16.7 -- STRETCH 29.8 (the in-hand tube follows HIS retargeted hand frame); front hand to the tube 16 / 15 / 25 cm (no
   hero's support hand was on it at rest). rpgRestIK, LAST in the pose chain (10, after the landing arms): the rested tube's nose is held to RPGR.max (18 deg)
   -- turned down about its grip, so the right hand keeps it -- and the LEFT hand is IK'd onto the tube's front grip (RPG.gripL), both by restUp (aiming /
   firing = the aim pose's own hold, untouched). Every hero (the shared default). Perf PLAYER & MOVES: RPG AT REST ON TUBE / OLD (santa.rpgrest). */
const RPGR = { airRel: (() => { try { return localStorage.getItem('santa.rpgair') !== 'OLD'; } catch (e) { return true; } })(), airAfter: .12, airOut: .14, airIn: .18, on: (() => { try { return localStorage.getItem('santa.rpgrest') !== '0'; } catch (e) { return true; } })(), max: (() => { try { const v = +localStorage.getItem('santa.rpgmax'); return (isFinite(v) && localStorage.getItem('santa.rpgmax') !== null ? v : 10) * Math.PI / 180; } catch (e) { return 10 * Math.PI / 180; } })(), turn: (() => { try { const v = localStorage.getItem('santa.rpgturn'); return (v !== null && isFinite(+v) ? +v : 25) * Math.PI / 180; } catch (e) { return 25 * Math.PI / 180; } })() }; /* (1134, Colin: the steep tilt is on EVERY hero) the shared cap 18 -> 10 deg; perf RPG REST NOSE MAX */
const _rrF = new THREE.Vector3(), _rrA = new THREE.Vector3(), _rrP = new THREE.Vector3(), _rrQ = new THREE.Quaternion(), _rrT = new THREE.Vector3(), _rrL = new THREE.Vector3();
/* (1139, Colin on 1135 with RELIC: "the fix just made his arm look stupid. It's CUTTING THROUGH HIS BODY to touch the end of the rocket launcher. I think he
   just needs to be TURNED TO THE SIDE") a real shoulder-launcher carry: the whole body turns SIDE-ON (the hips about up, RPGR.turn (25) deg to her RIGHT, on top of the RPG clip's own ~25 = ~50 side-on (50 more measured too far: the front arm clipped again) -- less
   on the move), the left shoulder comes forward, the tube keeps pointing ahead (it rides the right shoulder's move, not its turn), then BOTH hands are
   IK'd onto their grips with each elbow out to its own side: the front hand reaches the tube in FRONT of the chest, never across it. All by restUp. */
const _rrS0 = new THREE.Vector3(), _rrS1 = new THREE.Vector3(), _rrUp = new THREE.Vector3(0, 1, 0), _rrWq = new THREE.Quaternion(), _rrPq = new THREE.Quaternion();
function rpgRestIK() { if (typeof AFR !== 'undefined' && AFR.on && AFR.k > .01) return; /* (AFR) in a flip the arms + the tube ride her body: no world-held rest pose */ const P = player, B = typeof wrBones === 'function' ? wrBones() : null;
  /* the turn is applied ON TOP of the clip each frame -- where a clip leaves the Hips' rotation alone it would COMPOUND (measured: STRETCH spun past 90 deg):
     last frame's turned value still there = put the un-turned one back first */
  if (B && B.Hips.userData.rrPost && B.Hips.quaternion.equals(B.Hips.userData.rrPost)) B.Hips.quaternion.copy(B.Hips.userData.rrPre); if (B) B.Hips.userData.rrPost = null;
  if (!RPGR.on || selecting || !model || !launcher.visible || !launcher.parent || !isTube() || P.downT > 0 || (P.hlaW || 0) > .01 || P.kd || P.rollT > 0) { P.rrTurn = 0; return; }
  /* (Colin, Dec 10 on HAVOC + the triple homing launcher, earlier on ROACH: "when I jump in the air ... she's holding the gun with both hands in the air and it looks
     really goofy") AIR RELEASE: in the air (past RPGR.airAfter s -- a stair hop keeps it) the rest grip + the side-on turn let go (eased, RPGR.airOut s) so
     the off-hand takes the normal air pose like every other gun's; on landing it eases back onto the tube. Firing = the aim pose's own two-hand hold. */
  const air = !P.grounded && (P.air || 0) > RPGR.airAfter; P.rrAirK = clamp((P.rrAirK ?? 1) + (air ? -1 : 1) * (P.dtLast || 1 / 60) / (air ? RPGR.airOut : RPGR.airIn), 0, 1);
  const w = clamp(P.restUp || 0, 0, 1) * (RPGR.airRel ? P.rrAirK * P.rrAirK * (3 - 2 * P.rrAirK) : 1); if (w < .02 || !B) { P.rrTurn = 0; return; }
  /* THE TURN: eased, full standing, half at a run */
  const sp = Math.hypot(P.vel.x, P.vel.z), want = RPGR.turn * w * (1 - .5 * clamp(sp / RUN, 0, 1)); P.rrTurn = damp(P.rrTurn || 0, want, 8, P.dtLast || 1 / 60);
  if (P.rrTurn > .005) { B.RightHand.getWorldPosition(_rrS0); _rrQ.setFromAxisAngle(_rrUp, -P.rrTurn); /* to her right */
    const U = B.Hips.userData; (U.rrPre || (U.rrPre = new THREE.Quaternion())).copy(B.Hips.quaternion);
    B.Hips.getWorldQuaternion(_rrWq); B.Hips.parent.getWorldQuaternion(_rrPq).invert(); B.Hips.quaternion.copy(_rrPq.multiply(_rrQ.multiply(_rrWq))); B.Hips.updateMatrixWorld(true); (U.rrPost || (U.rrPost = new THREE.Quaternion())).copy(B.Hips.quaternion);
    B.RightHand.getWorldPosition(_rrS1); launcher.position.add(_rrS1.sub(_rrS0)); } /* the tube rides the right HAND's move (its grip stays in the fist; pose frame = its parent's), still pointing ahead */
  launcher.updateMatrix(); _rrF.set(0, 0, 1).applyQuaternion(launcher.quaternion); const pitch = Math.asin(clamp(_rrF.y, -1, 1));
  if (pitch > RPGR.max) { _rrA.crossVectors(_rrF, _rrT.set(0, 1, 0)); if (_rrA.lengthSq() > 1e-6) { _rrA.normalize(); _rrQ.setFromAxisAngle(_rrA, -(pitch - RPGR.max) * w);
      _rrP.copy(RPG.gripR).applyMatrix4(launcher.matrix); launcher.quaternion.premultiply(_rrQ); launcher.position.sub(_rrP).applyQuaternion(_rrQ).add(_rrP); } }
  launcher.updateMatrixWorld(true); const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -fz, rz = fx;
  /* the RIGHT arm keeps the clip's pose (IK'ing it to the rear grip after the turn pushed it into the torso: -1 .. -6 cm, measured) */
  /* the LEFT hand on the front grip, elbow down + out to her left, a little forward (in front of the chest) */
  _rrT.copy(RPG.gripL).applyMatrix4(launcher.matrixWorld); _rrL.set(-rx * .6 + fx * .25, -.65, -rz * .6 + fz * .25); wrLimb(B.LeftArm, B.LeftForeArm, B.LeftHand, _rrT, _rrL, w); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'RPG AT REST: ' + (RPGR.on ? 'ON TUBE (front hand on the grip, nose held down)' : 'OLD (the clip / hand frame)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RPGR.on = !RPGR.on; try { localStorage.setItem('santa.rpgrest', RPGR.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  { const b2 = document.createElement('button'), l2 = () => b2.textContent = 'LAUNCHER IN THE AIR: ' + (RPGR.airRel ? 'RELEASE (off-hand to the air pose)' : 'OLD (both hands stay on the tube)'); l2();
    b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RPGR.airRel = !RPGR.airRel; try { localStorage.setItem('santa.rpgair', RPGR.airRel ? 'RELEASE' : 'OLD'); } catch (er) {} l2(); }); perfRow('PLAYER & MOVES', b2); if (window.JAX) window.JAX.RPGR = RPGR; }
  { const b3 = document.createElement('button'), l3 = () => b3.textContent = 'TRIPLE LAUNCHER DOWN SHOT: ' + (HOMING.downOn ? 'ON (bends + fires down; air aim pitches fully)' : 'OLD (none; aim clamped level)'); l3();
    b3.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HOMING.downOn = !HOMING.downOn; try { localStorage.setItem('santa.homdown', HOMING.downOn ? 'ON' : 'OLD'); } catch (er) {} l3(); }); perfRow('PLAYER & MOVES', b3); }
  if (typeof perfStep === 'function') perfStep('RPG REST NOSE MAX', () => Math.round(RPGR.max * 57.3), x => { RPGR.max = x / 57.3; try { localStorage.setItem('santa.rpgmax', String(x)); } catch (e) {} }, 1, 0, 35, x => x + ' deg');
  if (typeof perfStep === 'function') perfStep('RPG REST BODY TURN', () => Math.round(RPGR.turn * 57.3), x => { RPGR.turn = x / 57.3; try { localStorage.setItem('santa.rpgturn', String(x)); } catch (e) {} }, 5, 0, 80, x => x + ' deg (side-on)'); }, 0);
function rpgHold(right, fwd) {
  if (!B.RightArm || !B.LeftArm) return;
  launcher.updateMatrixWorld(true);
  const down = gravVis(new THREE.Vector3(0, -1, 0)); // (build 235) her down
  // right elbow: down and a little out and back -- the arm wraps under the tube to the grip
  // elbow poles point OUT to the side (a little down, a little back), never forward or straight down
  ik2(B.RightArm, B.RightForeArm, B.RightHand, RPG.gripR.clone().applyMatrix4(launcher.matrixWorld), right.clone().addScaledVector(down, .4).addScaledVector(fwd, -.2));
  // left elbow: down and out to his left -- the hand reaches across to the front of the tube
  // left hand: on the front of the tube when aiming, hanging relaxed at his left side at rest
  const onTube = RPG.gripL.clone().applyMatrix4(launcher.matrixWorld);
  B.LeftArm.getWorldPosition(_a);
  const atSide = _a.clone().addScaledVector(down, .56).addScaledVector(right, -.07).addScaledVector(fwd, .04);
  ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, onTube.lerp(atSide, player.restUp), right.clone().multiplyScalar(-(1 - player.restUp)).addScaledVector(down, .45 + .55 * player.restUp).addScaledVector(fwd, -.2 - .3 * player.restUp));
}

// ---------------------------------------------------------------- THE PISTOL (his, build 50: the starting gun; it sits in a mount on her thigh and she
// pulls it off her leg). Her pistol pack drives the upper body (PISMAP); a swap to or from it is a REACH DOWN to the holster -- two-bone IK
// on the right arm, out and back to the thigh and up again over the swap's ~.6 s, the gun changing hands at the bottom.
const HOLSTER = { down: .3, out: .11, fwd: -.03, gap: .028 }; /* (build 723) gap: the mount this far outside the measured thigh skin (every hero) */ // at her thigh strap -- (his, build 390: "the gun on her HIP needs to come out toward the EDGE a little more; it's intersecting her thigh"): out .045 -> .11, back .01 -> .03
const PISTOL = { fwd: new THREE.Vector3(0, 0, 1), glb: false, cd: .15, speed: 70, life: .6, dmg: 1, assist: 6 * Math.PI / 180, range: 30, assistR: 60, // (build 93, his: far away the shots and rockets went over the barrels -- the vertical assist stopped at 30 m)
  muzzle: new THREE.Vector3(0, .055, .2),
  grip: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0))) };
const pistol = new THREE.Group(); // local: barrel along +Z, the grip down -Y, centred on the fist
{
  const body = new THREE.MeshStandardMaterial({ color: 0x2a2833, roughness: .45, metalness: .5 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8a5a9a, roughness: .5, metalness: .4 });
  const neon = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x6effd2, emissiveIntensity: 2.2 });
  const box = (w, h, d, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(bevTag(new THREE.BoxGeometry(w, h, d)), m); o.position.set(x, y, z); o.rotation.x = rx; pistol.add(o); return o; };
  box(.034, .042, .21, body, 0, .055, .075);           // the slide
  box(.028, .02, .07, trim, 0, .03, .12);              // under-rail
  box(.03, .095, .042, body, 0, -.005, -.005, .26);    // the grip, raked back
  box(.006, .03, .05, neon, .018, .058, .08);          // neon strips down both sides of the slide
  box(.006, .03, .05, neon, -.018, .058, .08);
  box(.02, .02, .012, neon, 0, .055, .182);            // the muzzle glow
  box(.004, .03, .034, trim, 0, .015, .045);           // trigger guard
  pistol.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
// HIS GUNS (build 56, from his Cinema 4D file: tools/split_guns.mjs -> models/guns/*.glb): each sits in weapon_root_right's frame, barrel
// along the joint's -X, grip at its origin. They arrive untextured: one shared gun-metal material until he paints them.
// his texture (textures/weapons_sete_01_2k.png -> weapons_01.webp at 1K): ONE map for all four guns; glTF UVs, so no flip
const gunTex = new THREE.TextureLoader().load('./textures/weapons_01.webp?v=' + BUILD); gunTex.flipY = false; gunTex.colorSpace = THREE.SRGBColorSpace; gunTex.anisotropy = 4;
const gunMat = new THREE.MeshStandardMaterial({ map: gunTex, roughness: .55, metalness: .25 });
glowPatch(gunMat, { kC: 2.4, vC: .62, kM: 2.0, vM: .86 }); // the painted light strips / lenses glow
// THE GUN SIDE OF THE STANDARD (docs/WEAPON_JOINTS.md; the hand side: 07 fistFrames): each gun's HANDLE LINE -- a root ON the handle (where the
// middle of the fist goes) and a tip further along the handle toward its butt -- plus its barrel direction, in the gun file's own space (metres; his
// files: barrel -X, except the auto rifle's +Z). Measured off each model's handle (front + back edge of the grip, the grippable middle). A gun file's own
// joints win: nodes named grip / grip_tip (or weapon_root / weapon_tip) replace h0 / h1 at load. MOUNT: the handle root on the hand's weapon_root, the
// handle line along root -> tip, rolled about it so the barrel (made perpendicular to the line) points down the joint's -X (out of the fist, along the knuckles).
const GUNPTS = { pistol: { h0: [.057, -.032, .0005], d: [.33, -.94, 0], bar: [-1, 0, 0] }, rifle: { h0: [.029, -.025, -.006], d: [.47, -.88, 0], bar: [-.983, -.183, 0] },
  rifle_auto: { h0: [.059, -.004, .222], d: [0, -.97, -.24], bar: [0, .2, .98] }, rpg: { h0: [-.005, .015, .0005], d: [.57, -.82, 0], bar: [-1, 0, 0] } };
for (const k in GUNPTS) { const G = GUNPTS[k]; G.h0v = new THREE.Vector3(...G.h0); G.h1v = G.h0v.clone().addScaledVector(new THREE.Vector3(...G.d).normalize(), .06); G.barv = new THREE.Vector3(...G.bar).normalize(); G.src = 'code'; }
function gunJoints(name, sc) { const G = GUNPTS[name]; if (!G) return; sc.updateMatrixWorld(true); const inv = sc.matrixWorld.clone().invert(), f = re => { let r = null; sc.traverse(o => { if (!r && re.test(o.name)) r = o; }); return r; };
  const a = f(/^(grip|weapon_root)(_right)?$/i), b = f(/^(grip_tip|weapon_tip)(_2)?$/i); if (!a || !b) return;
  G.h0v = a.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv); G.h1v = b.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv); G.src = 'file'; G.M = null; }
// the gun's matrix in the joint's frame (inner: a per-axis scale inside the gun's holder, outer: the holder's own uniform scale -- the shotgun / mg cut-downs)
function gunMountM(name, inner, outer = 1, out = new THREE.Matrix4()) { const G = GUNPTS[name], S = v => (inner ? v.clone().multiply(inner) : v.clone()).multiplyScalar(outer);
  const h0 = S(G.h0v), a = S(G.h1v).sub(h0).normalize(), b = (inner ? G.barv.clone().multiply(inner) : G.barv.clone()).normalize(); b.addScaledVector(a, -b.dot(a)).normalize();
  const X = b.negate(), Y = a.negate(), Z = new THREE.Vector3().crossVectors(X, Y); out.makeBasis(X, Y, Z).transpose(); out.setPosition(h0.applyMatrix4(out).negate());
  if (outer !== 1) out.multiply(new THREE.Matrix4().makeScale(outer, outer, outer)); return out; }
const gunMountP = () => GUNPTS.pistol.M || (GUNPTS.pistol.M = gunMountM('pistol'));
const gunBarJ = name => { const G = GUNPTS[name]; return G.barJ || (G.barJ = G.barv.clone().applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(gunMountM(name)))); }; // the barrel in the joint's frame
// a LONG gun's holder onto the standard (its muzzle point carried along); L.bar: the barrel in longGun's space
function longStd(n, src, inner, outer = 1) { const L = LONG[n]; if (!L || !gmStd() || !GUNPTS[src]) return; const o = L.obj; o.updateMatrix(); const old = o.matrix.clone(), M = gunMountM(src, inner, outer);
  L.muzzle.applyMatrix4(old.clone().invert()).applyMatrix4(M); M.decompose(o.position, o.quaternion, o.scale); o.updateMatrix();
  L.bar = (inner ? GUNPTS[src].barv.clone().multiply(inner) : GUNPTS[src].barv.clone()).normalize().applyQuaternion(o.quaternion); }
function gunModel(name, ok) { gltfLoader.load('./models/guns/' + name + '.glb?v=' + BUILD, g => { g.scene.traverse(o => { if (o.isMesh) { o.material = gunMat; o.castShadow = true; } }); g.scene.userData.gunFile = name; try { gunJoints(name, g.scene); } catch (e) {} ok(g.scene); }); }
// the held gun's barrel (world): the long guns' measured barrel under the standard, else the joint's -X (every gun as authored on it)
function wrBarrel(wr, out) { const w = weapon(); if (gmStd() && isLong() && LONG[w] && LONG[w].bar) { longGun.getWorldQuaternion(_wq); return out.copy(LONG[w].bar).applyQuaternion(_wq); } wr.getWorldQuaternion(_wq); return out.set(-1, 0, 0).applyQuaternion(_wq); }
gunModel('pistol', sc => {
  for (const c of [...pistol.children]) if (c !== muzzleFlash) pistol.remove(c);
  pistol.add(sc); PISTOL.glb = true; PISTOL.fwd.set(-1, 0, 0); PISTOL.muzzle.set(-.245, .09, 0);
  muzzleFlash.position.set(-.3, .09, 0); muzzleFlash.rotation.set(0, -Math.PI / 2, 0); pisHome = null; // re-seat it in hand / holster
});
gunModel('rpg', sc => { // into the launcher's frame (tube +Z, the grip at RPG.gripR): a quarter turn about Y takes the joint's -X onto +Z
  for (const c of [...launcher.children]) if (c !== gunLight) launcher.remove(c);
  const w = new THREE.Group(); w.add(sc); w.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2); w.position.copy(RPG.gripR); launcher.add(w);
  HANDK.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2); // in his hand it sits exactly as he placed it on the joint
  w.updateMatrix(); HANDK.std = gunMountM('rpg').multiply(w.matrix.clone().invert()); /* (STANDARD) the launcher's frame in the joint's: its handle line on the fist axis */
});
// THE MUZZLE POINTS WHERE THE SHOTS GO (his, build 51: running, she aimed 45 deg left while the shots went straight): after the pose, measure
// the held gun's barrel (his guns: weapon_root_right's -X) and turn the chest (spine2) back by the heading error, smoothed. Pistol in hand,
// or his RPG pose; runs before the launcher is placed so the tube follows the hand.
function aimDbg() { const P = player, wr = handBone(); let tr = ''; if (0) try { aimChest(); tr = 'ok downK ' + P.downK + ' bend ' + P.downBend + ' spine ' + !!(RECS[charId] && RECS[charId].spine) + ' spine1 ' + !!(RECS[charId] && RECS[charId].spine1); } catch (e) { tr = 'THROW ' + e.message; } return { tr, holdUp: P.holdUp, downT: P.downT, swap: P.swapT < SWAP.half * 2, spine2: !!spine2, wr: wr && wr.name, weapon: weapon(), glb: !!PISTOL.glb, pick: pick.visible, posedRpg: P.posedRpg, isLong: isLong(), posed: P.posed }; } // (742, debug: JAX.aimDbg)
const LGFIX = { on: (() => { try { return localStorage.getItem('santa.lgfix') !== '0'; } catch (e) { return true; } })() }; /* perf PLAYER & MOVES: LONG GUN AIM FIX */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'LONG GUN AIM FIX ' + (LGFIX.on ? 'ON (full, every frame)' : 'OFF (old eased, 80 deg)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LGFIX.on = !LGFIX.on; try { localStorage.setItem('santa.lgfix', LGFIX.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b); }, 0);
/* (debug, headless pose checks) the held gun's barrel in WORLD, as aimChest / aimDown measure it: JAX.barrelW() -> [x, y, z] */
setTimeout(() => { if (window.JAX) window.JAX.barrelW = () => { const wr = handBone(); if (!wr || !model) return null; model.updateMatrixWorld(true); const v = new THREE.Vector3(); if (!((gripPis() || gripDual()) && gripBarrel('Right', v))) wrBarrel(wr, v); return v.normalize().toArray(); }; }, 0);
/* (SANTA b116, lane B for Santa's re-weighted waist) AIM SPLIT: the upper body's heading fix against the legs is shared over Spine / Spine1 / Spine2
   (AIMSPLIT.w, a third each) instead of all on the chest: each joint twists a share, the chest still ends on the same heading, and the narrowest waist
   slice keeps 96 % of its width (90 % chest-only; images/feedback/santa_nocoat_waist.jpg). Every hero. A missing bone's share goes to the chest.
   Perf PLAYER & MOVES: AIM SPLIT SPINE (OFF = the old chest-only turn). */
const AIMSPLIT = { on: (() => { try { return localStorage.getItem('santa.aimsplit') !== '0'; } catch (e) { return true; } })(), w: [1 / 3, 1 / 3, 1 / 3] };
function aimSplitTurn(fix) { const rc = RECS[charId], B = AIMSPLIT.on && rc ? [rc.spine, rc.spine1, spine2] : [null, null, spine2]; let left = 1;
  for (let i = 0; i < 3; i++) { const b = B[i]; if (!b) continue; const k = i === 2 ? left : AIMSPLIT.w[i]; left -= k;
    _dq.setFromAxisAngle(_up, -fix * k); b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq); b.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); b.updateMatrixWorld(true); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'AIM SPLIT SPINE ' + (AIMSPLIT.on ? 'ON (the aim turn a third each on Spine / Spine1 / Spine2)' : 'OFF (old: all on the chest)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIMSPLIT.on = !AIMSPLIT.on; try { localStorage.setItem('santa.aimsplit', AIMSPLIT.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b); }, 0);
function aimChest() {
  const P = player, wr = handBone(), dt = P.dtLast || .016;
  const on = (P.holdUp || P.downT > 0) && spine2 && wr && !(P.swapT < SWAP.half * 2) && (((weapon() === 'pistol' || weapon() === 'uzi') /* (build 824) the uzi's barrel turned onto her heading too (it pointed 40 deg left) */ && PISTOL.glb && !pick.visible) || P.posedRpg || (isLong() && P.posed && !pick.visible));
  if (!on) { P.aimFix = damp(P.aimFix || 0, 0, 8, dt); if (DOWNARM.on && (weapon() === 'dual' || (isTube() && HOMING.downOn && (P.downT > 0 || (P.downK || 0) > .01))) && spine2 && wr && !(P.swapT < SWAP.half * 2)) { aimDown(wr, dt); return; } /* (1453) dual pistols' down shot too; (Dec 10, Colin: "my character didn't bend down") the LAUNCHERS' down shot too -- in the air she is not in the RPG pose, so the bow (AIMLIM.downTube) never ran for either launcher */ P.downK = 0; P.downBend = 0; return; }
  /* (LONG GUNS, Colin on Bunny's minigun: "it goes from straight to pointing LEFT, like a 90 deg turn") measured: the run's motion swings a two-handed gun up to
     110 deg off her heading each stride -- past the backward-heading guard (cos < 0 -> no correction at all), past the 80 deg clamp, and the rate-14 ease lagged
     each swing. A long gun on her pose: the guard only for a STEEP barrel (its flat length short), up to 150 deg, corrected in two passes every frame, no ease. */
  const longFix = isLong() && P.posed && LGFIX.on, passes = longFix ? 2 : 1;
  for (let pass = 0; pass < passes; pass++) {
    model.updateMatrixWorld(true); if (isTube() && P.posedRpg && RPGHEAD.on) rpgTubeFromHand(wr, _a); /* (1403) the launcher's own tube (it rides the hand in her RPG pose) */ else if (!(gripPis() && gripBarrel('Right', _a))) wrBarrel(wr, _a); /* the gun's barrel (the standard grip's, for pistols) */
    const h = Math.atan2(_a.x, _a.z), hl = Math.hypot(_a.x, _a.z), back = longFix ? hl < .55 && Math.cos(h - P.yaw) < 0 : Math.cos(h - P.yaw) < 0;
    const err = hl < .3 || back ? 0 : Math.atan2(Math.sin(h - P.yaw), Math.cos(h - P.yaw)) * Math.min(1, (hl - .3) / .3); /* (862) a barrel tipped back over her head has a BACKWARD heading: never twist her round to it */ /* (build 520) a barrel near vertical (aiming steeply up / down) has no heading: no twist, rather than a +-180 flip */
    let fix; if (longFix) { fix = clamp(err, -2.6, 2.6); P.aimFix = pass === 0 ? fix : P.aimFix + fix; } else { P.aimFix = damp(P.aimFix || 0, clamp(err, -1.4, 1.4), 14, dt); fix = P.aimFix; } if (!isFinite(fix)) { fix = 0; P.aimFix = 0; }
    aimSplitTurn(fix); }
  aimDown(wr, dt);
}
// (1348, Colin on BUNNY BASE: "the MINIGUN is rolled sideways like a barrel roll -- it should sit upright: the handle down, the top up") a long gun's roll is whatever
// her right hand's roll is after the retargeted rifle pose: a hero on her own rig (BUNNY BASE: Auto-Rig Pro, her own rest) carries the rest difference into the
// wrist, so the gun lay on its side. LONG GUN LEVEL: after the pose + the aim layers, the hand is turned about the gun's own barrel until the gun's top (the
// mount joint's +Y: the handle runs down its -Y) is as near world-up as the barrel allows. Faded out for a steep barrel (no 'up' to keep: the down shot).
const LGLEVEL = { on: (() => { try { return localStorage.getItem('santa.lglevel') !== '0'; } catch (e) { return true; } })(), k: 1, err: 0, max: Math.PI };
const _lvT = new THREE.Vector3(), _lvW = new THREE.Vector3(), _lvQ = new THREE.Quaternion();
function lgLevel() { LGLEVEL.err = 0; LGLEVEL.why = !LGLEVEL.on ? 'off' : !isLong() ? 'notLong' : isTube() ? 'tube' : !gmStd() ? 'oldMount' : !longGun.visible ? 'hidden' : !longGun.parent ? 'noParent' : !B.RightHand ? 'noHand' : pick.visible ? 'pick' : ''; if (LGLEVEL.why) return;
  const wr = handBone(); if (!wr) return; model.updateMatrixWorld(true); wrBarrel(wr, _a); _a.normalize(); const steep = Math.abs(_a.y); if (steep > .95) return;
  longGun.getWorldQuaternion(_wq); _lvT.set(0, 1, 0).applyQuaternion(_wq); _lvT.addScaledVector(_a, -_lvT.dot(_a)); _lvW.set(0, 1, 0).addScaledVector(_a, -_a.y);
  if (_lvT.lengthSq() < 1e-6 || _lvW.lengthSq() < 1e-6) return; _lvT.normalize(); _lvW.normalize();
  const ang = Math.atan2(_cc.crossVectors(_lvT, _lvW).dot(_a), clamp(_lvT.dot(_lvW), -1, 1)); LGLEVEL.err = +(ang * 57.3).toFixed(1);
  const w = LGLEVEL.k * clamp((.95 - steep) / .25, 0, 1); _lvQ.setFromAxisAngle(_a, clamp(ang, -LGLEVEL.max, LGLEVEL.max) * w);
  B.RightHand.getWorldQuaternion(_wq); B.RightHand.parent.getWorldQuaternion(_pq); B.RightHand.quaternion.copy(_pq.invert().multiply(_lvQ.multiply(_wq))); B.RightHand.updateMatrixWorld(true); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'LONG GUN LEVEL ' + (LGLEVEL.on ? 'ON (top up, handle down)' : 'OFF (the pose\'s roll)') + ' · last fix ' + LGLEVEL.err + '°'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LGLEVEL.on = !LGLEVEL.on; try { localStorage.setItem('santa.lglevel', LGLEVEL.on ? '1' : '0'); } catch (er) {} lb(); }); setInterval(() => { if (b.isConnected && b.offsetParent) lb(); }, 1000);
  try { perfRow('PLAYER & MOVES', b); } catch (e) {} if (window.JAX) { window.JAX.LGLEVEL = LGLEVEL; window.JAX.longGunObj = () => longGun; } }, 0);
// (1385, Colin on BUNNY's pistol idle: "the gun angled inward, the arm far out") PISTOL IN LINE: a pistol held down (not aimed: idle, walk, run) follows the
// forearm, its barrel along it, the way a relaxed hand carries one. Measured at the calm idle: CYANIDE's barrel 8 deg off her forearm; BUNNY 45 and BUNNY BASE 50
// deg, pointing in across her thigh (their own rigs' rest roll carried into the wrist). The hand is turned (weight PISLINE.k, eased in / out with the aim) so the
// barrel lies along hand - forearm. Both hands with dual pistols. Perf PLAYER & MOVES: PISTOL IN LINE (santa.pisline).
const PISLINE = { fwd: .3, side: .5, on: (() => { try { return localStorage.getItem('santa.pisline') !== '0'; } catch (e) { return true; } })(), k: 1, rate: 10, err: 0, w: 0 };
const _plR = new THREE.Vector3(), _plF = new THREE.Vector3(), _plB = new THREE.Vector3(), _plQ = new THREE.Quaternion(), _plI = new THREE.Quaternion();
function pisLine(dt) { const P = player, held = PISLINE.on && model && !selecting && (gripPis() || gripDual()) && !pick.visible && pistol.visible && !(P.swapT < SWAP.half * 2);
  PISLINE.w = damp(PISLINE.w, held && !P.holdUp && !(P.downT > 0) ? 1 : 0, PISLINE.rate, dt || .016); if (PISLINE.w < .01 || !held) { PISLINE.err = 0; return; }
  for (const side of gripDual() ? ['Right', 'Left'] : ['Right']) { const hb = B[side + 'Hand'], fb = B[side + 'ForeArm']; if (!hb || !fb) continue; model.updateMatrixWorld(true);
    if (!gripBarrel(side, _plB)) continue; _plB.normalize(); hb.getWorldPosition(_plF); fb.getWorldPosition(_cc); _plF.sub(_cc).normalize(); _plR.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)); _plF.addScaledVector(_plR, -_plF.dot(_plR) * (1 - PISLINE.side)).addScaledVector(_cc.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), PISLINE.fwd).normalize(); /* the forearm's line, its sideways lean halved (a flared forearm swung the muzzle out), the muzzle a little forward */
    if (side === 'Right') PISLINE.err = +(Math.acos(clamp(_plB.dot(_plF), -1, 1)) * 57.3).toFixed(1);
    _plQ.setFromUnitVectors(_plB, _plF); _plQ.slerp(_plI.identity(), 1 - PISLINE.k * PISLINE.w);
    hb.getWorldQuaternion(_wq); hb.parent.getWorldQuaternion(_pq); hb.quaternion.copy(_pq.invert().multiply(_plQ.multiply(_wq))); hb.updateMatrixWorld(true); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'PISTOL IN LINE ' + (PISLINE.on ? 'ON (held down: barrel along the forearm)' : 'OFF (the clip\'s wrist)') + ' · last fix ' + PISLINE.err + '°'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PISLINE.on = !PISLINE.on; try { localStorage.setItem('santa.pisline', PISLINE.on ? '1' : '0'); } catch (er) {} lb(); }); setInterval(() => { if (b.isConnected && b.offsetParent) lb(); }, 1000);
  try { perfRow('PLAYER & MOVES', b); } catch (e) {} if (window.JAX) window.JAX.PISLINE = PISLINE; }, 0);
// (1403, Colin on BUNNY BASIC: "the SEEKER RPG is held 90 deg to the LEFT while running, and sometimes while firing") while the launcher rides IN HER HAND
// (running, the RPG pose: P.handK), its tube is the hand's turn x the mount -- a rig whose wrist rolls differently (her own Auto-Rig Pro rig) swung the tube
// off her heading. RPG HEADING: after the aim layers, the hand turns about world up until the tube's heading is hers (pitch left as posed); faded out for a
// steep tube (the down shot is placed by 10). Every hero. Perf PLAYER & MOVES: RPG HEADING (santa.rpghead).
const RPGHEAD = { on: (() => { try { return localStorage.getItem('santa.rpghead') !== '0'; } catch (e) { return true; } })(), err: 0 };
const _rhQ = new THREE.Quaternion(), _rhM = new THREE.Matrix4(), _rhP = new THREE.Vector3(), _rhS = new THREE.Vector3(), _rhT = new THREE.Vector3();
function rpgTubeFromHand(wr, out) { wr.updateWorldMatrix(true, false); wr.getWorldQuaternion(_rhQ); if (gmStd() && HANDK.std) { HANDK.std.decompose(_rhP, _wq, _rhS); _rhQ.multiply(_wq); } else _rhQ.multiply(HANDK.q); return out.set(0, 0, 1).applyQuaternion(_rhQ); }
function rpgHeading() { const P = player; RPGHEAD.err = 0; if (!RPGHEAD.on || !isTube() || !model || selecting || P.downT > 0 || !B.RightHand) return; const wr = handBone(); if (!wr) return;
  const k = P.holdUp && !P.posedRpg ? 0 : 1; if (!k) return; /* only while it rides in her hand (10: P.handK's target) */
  model.updateMatrixWorld(true); rpgTubeFromHand(wr, _rhT); const hl = Math.hypot(_rhT.x, _rhT.z); if (hl < .3) return;
  const err = Math.atan2(Math.sin(Math.atan2(_rhT.x, _rhT.z) - P.yaw), Math.cos(Math.atan2(_rhT.x, _rhT.z) - P.yaw)); RPGHEAD.err = +(err * 57.3).toFixed(1);
  _dq.setFromAxisAngle(_up, -err * clamp((hl - .3) / .3, 0, 1)); B.RightHand.getWorldQuaternion(_wq); B.RightHand.parent.getWorldQuaternion(_pq); B.RightHand.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); B.RightHand.updateMatrixWorld(true); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'RPG HEADING ' + (RPGHEAD.on ? 'ON (the tube down her aim)' : 'OFF (the hand\'s own)') + ' · last fix ' + RPGHEAD.err + '°'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RPGHEAD.on = !RPGHEAD.on; try { localStorage.setItem('santa.rpghead', RPGHEAD.on ? '1' : '0'); } catch (er) {} lb(); }); setInterval(() => { if (b.isConnected && b.offsetParent) lb(); }, 1000);
  try { perfRow('PLAYER & MOVES', b); } catch (e) {} if (window.JAX) window.JAX.RPGHEAD = RPGHEAD; }, 0);
// THE DOWN SHOT BENDS HER OVER (his, build 59: "bend her down at the three spine joints so she aims the RPG straight down"): measure the
// held gun's barrel after the pose and pitch Spine / Spine1 / Spine2 a third each about her right axis until it points straight down
function aimDown(wr, dt) {
  const P = player, rec = RECS[charId];
  P.downK = damp(P.downK || 0, P.downT > 0 && !P.grounded ? 1 : 0, P.downT > 0 ? 22 : 9, dt);
  if (P.downK < .01 || !rec || !rec.spine || !rec.spine1) { P.downBend = 0; return; }
  /* (1453) a target BELOW + BEHIND her: she turns (yaw) to face it -- the arms never reach back past vertical for it */
  if (DOWNARM.on && P.downT > 0 && typeof melTargets === 'function') { let best = null, bd = 1e9; try { for (const T of melTargets()) { const dx = T.p.x - P.pos.x, dz = T.p.z - P.pos.z, dy = P.pos.y - T.p.y, h = Math.hypot(dx, dz); if (dy < .5 || h > dy * Math.tan(DOWNARM.cone)) continue; const d = h * h + dy * dy; if (d < bd) { bd = d; best = [dx, dz, h]; } } } catch (e) {}
    if (best && best[2] > .4) { const want = Math.atan2(best[0], best[1]), err = Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw)); if (Math.abs(err) > Math.PI / 2) P.downTurnT = .5; if ((P.downTurnT || 0) > 0) { P.downTurnT -= dt; P.yaw += err * (1 - Math.exp(-DOWNARM.turn * dt)); } } } /* once behind her: she keeps turning until she faces it */
  /* (Colin, 1339 shots 1-2: "the minigun aiming DOWN points almost BACKWARDS") a LONG GUN's barrel is its measured barrel (wrBarrel), not the hand's -X: read off
     the hand, a held rifle / MG pointed up-and-back, so the bend asked for ~180 deg and folded her over backwards. Now: the real barrel, the bend clamped to just past
     straight down (never beyond vertical into backwards), and for a long gun two passes (measure, bend, measure again) so it lands on the shot. */
  const longD = isLong() && LGFIX.on, ax = new THREE.Vector3(-Math.cos(P.yaw), 0, Math.sin(P.yaw)); // her right
  let total = 0;
  for (let pass = 0; pass < (longD ? 2 : 1); pass++) {
    if (pass) model.updateMatrixWorld(true);
    if (!((gripPis() || (DOWNARM.on && gripDual())) && gripBarrel('Right', _a))) { if (longD || (!isTube() && gmStd() && isLong())) wrBarrel(wr, _a); else { wr.getWorldQuaternion(_wq); _a.set(isTube() ? 0 : -1, isTube() ? 1 : 0, 0).applyQuaternion(_wq); } } /* (build 509) the launcher's barrel is the hand's +Y */
    const fw = _cc.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), el = DOWNARM.on && !isTube() ? Math.atan2(_a.y, _a.dot(fw)) : Math.asin(clamp(_a.y, -1, 1)); /* (1453) SIGNED in her plane: a barrel down-and-BEHIND reads past -90 (it asked for more bend: the fold past vertical) */
    let dlt = (-Math.PI / 2 - el); if (DOWNARM.on) dlt = Math.atan2(Math.sin(dlt), Math.cos(dlt)); dlt *= P.downK; if (isTube() && AIMLIM.on) dlt = Math.max(dlt, -AIMLIM.downTube * P.downK); /* (build 503) the launcher's down shot (the rocket leaves from her body, straight down): a bow, not a fold */
    if (DOWNARM.on && !isTube()) dlt = pass ? 0 : -DOWNARM.bend * P.downK; /* (1453) every gun: a fixed bow of DOWNARM.bend (to look down), the ARMS aim it (below) -- not read off the barrel */ /* (1453) every gun: the spine bows only DOWNARM.bend, the ARMS take the rest (below) */ else if (longD) dlt = clamp(dlt, -1.75 - total, .35 - total); /* never more than ~100 deg of bend in all, never a backward fold */
    total += dlt;
    for (const b of [rec.spine, rec.spine1, spine2]) { _dq.setFromAxisAngle(ax, dlt / 3); b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq);
      b.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); b.updateMatrixWorld(true); } }
  P.downBend = total; /* (build 669) the whole bend, read by the DOWN-SHOT CAM (10_update) */
  // (build 742) the last of it at the WRIST: the bend leaves the barrel 13-17 deg off the shot (its heading); the hand turns it onto straight down (the bullet's own
  // line, 10 fire), weighted by downK -- so the gun and its muzzle flash point where the shot goes, on every hero (not the launcher: it is placed down by 10)
  /* (1453, Colin: "aiming STRAIGHT DOWN while flying, her gun arm swings PAST vertical and ends up pointing backwards ~45 deg") DOWN-SHOT ARMS: the gun arm(s) swing
     about her right axis until the arm (shoulder -> hand) hangs STRAIGHT DOWN under her -- never behind (measured: Cyanide's pistol arm 26 deg behind, the spine
     folded 97 deg) -- then the wrist puts the barrel on the shot. A two-hand gun (long guns, dual) turns BOTH arms by the gun arm's angle; dual: both wrists. */
  if (weapon() !== 'dual' || !DOWNARM.on) downArms(wr, ax); } /* dual: after its own arm layer (10: dualTick, then downArms) */
function downArms(wr, ax) { const P = player; if (!(P.downK > .01) || !wr) return; ax = ax || new THREE.Vector3(-Math.cos(P.yaw), 0, Math.sin(P.yaw));
  if (DOWNARM.on && !isTube() && B.RightArm && B.RightHand) { const two = isLong() || weapon() === 'dual', fw = _cc.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)).clone(); model.updateMatrixWorld(true);
    const sag = side => { B[side + 'Hand'].getWorldPosition(_b); B[side + 'Arm'].getWorldPosition(_t); _b.sub(_t); return Math.atan2(_b.dot(fw), -_b.y); };
    const sides = weapon() === 'dual' ? ['Right', 'Left'] : two ? ['Right', 'Left'] : ['Right'];
    for (let it = 0; it < 2; it++) { const phi = sag('Right'); P.downArm = +(phi * 57.3).toFixed(1); if (Math.abs(phi) < .01) break;
      for (const sd of sides) { const bn = B[sd + 'Arm']; if (!bn) continue; const ph = weapon() === 'dual' ? sag(sd) : phi; _dq.setFromAxisAngle(ax, -ph * P.downK); bn.getWorldQuaternion(_wq); bn.parent.getWorldQuaternion(_pq); bn.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); bn.updateMatrixWorld(true); } } }
  if (!isTube() && B.RightHand) for (const sd of weapon() === 'dual' && DOWNARM.on ? ['Right', 'Left'] : ['Right']) { const H = B[sd + 'Hand']; if (!H) continue; model.updateMatrixWorld(true); if (!((weapon() === 'dual' ? gripDual() : gripPis()) && gripBarrel(sd, _a))) wrBarrel(wr, _a);
    _dq.setFromUnitVectors(_a.normalize(), _cc.set(0, -1, 0)); _dq.slerp(_dI.identity(), 1 - P.downK); H.getWorldQuaternion(_wq); H.parent.getWorldQuaternion(_pq);
    H.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); H.updateMatrixWorld(true); }
}
const DOWNARM = { on: (() => { try { return localStorage.getItem('santa.downarm') !== '0'; } catch (e) { return true; } })(), bend: 1.05, cone: 1.05, turn: 10 };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'DOWN-SHOT ARMS ' + (DOWNARM.on ? 'STRAIGHT DOWN (spine bows ' + Math.round(DOWNARM.bend * 57.3) + ' deg, the arms hang under her)' : 'OLD (the spine folds, the arm past vertical)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DOWNARM.on = !DOWNARM.on; try { localStorage.setItem('santa.downarm', DOWNARM.on ? '1' : '0'); } catch (er) {} lb(); }); try { perfRow('PLAYER & MOVES', b); } catch (e) {} if (window.JAX) window.JAX.DOWNARM = DOWNARM; }, 0);
// THE BULLET GUNS (his, build 58): per gun the rate, damage, speed, spread and sound. The rifles are his models in his rifle stance
// (pose_rifle, the same for both), drawn over the shoulder like the RPG, held as he aligned them on weapon_root_right.
const GUNS = {
  pistol: { cd: .15, dmg: 1, speed: 70, spread: 0, snd: 'shot', vol: .55, kick: .35, assistK: 1 }, /* (1019 docs/WEAPONS.md) assistK: the versus aim-assist's per-gun strength */
  dual: { cd: .1, dmg: 1, speed: 70, spread: 0, snd: 'shot', vol: .5, kick: .3, assistK: 1 }, // (build 189) one shot per gun, alternating
  rifle: { cd: .34, dmg: 4, speed: 140, spread: 0, snd: 'rifle', vol: .6, kick: .6, life: 1, assistK: .3, assistScoped: 0 }, /* (1019) THE SNIPER: hard, huge (2 -> 4 dmg, 95 -> 140 m/s, ~140 m) */
  rifle_auto: { cd: .085, dmg: .6, speed: 85, spread: .035, snd: 'auto', vol: .42, kick: .25, assistK: .6 }, /* (1019) .5 -> .6 */
  uzi: { cd: .077, dmg: .45, speed: 70, spread: .045, snd: 'auto', vol: .3, kick: .14, life: .36, assistK: .8 }, /* (1019) .38 -> .45, range ~25 m: it sprays up close */ /* (uzi) ~13 rps, one-handed (05g UZI) */
  shotgun: { cd: .9, dmg: .7, speed: 70, spread: 0, snd: 'rifle', vol: .75, kick: 1.3, assistK: .7 }, /* (shotgun) ~1.1 shots/s, 8 pellets (05g SG) */
  mg: { cd: .055, dmg: .55, speed: 90, spread: .03, snd: 'auto', vol: .36, kick: .32, assistK: .5 },
  /* (1029, his: "more guns that have a bit of an auto-aim BEND to them"): THE ARC GUN -- easy, low damage: slow glowing rounds that BEND toward the nearest
     target in a cone ahead of them (robots, enemies, hero bots in versus), the bend IS its assist (assistK 0). docs/WEAPONS.md */
  /* (12j, Colin: "a PAINT WEAPON -- an ink flamethrower / water-jet painter that paints the tiles it sprays") THE INK JET: a short, fast, wide spray of fat ink
     rounds (~11 m), weak as a gun; in TERRITORY / CUBE PAINT every round paints the tile it lands on in your colour (12j paintShot / inkLand). Unlimited. */
  ink: { cd: .045, dmg: .2, speed: 26, spread: .1, snd: 'auto', vol: .16, kick: .05, life: .42, assistK: .3, ink: 1 },
  arc: { cd: .2, dmg: .7, speed: 42, spread: 0, snd: 'shot', vol: .5, kick: .25, life: 1.1, assistK: 0, seek: { cone: .55, turn: 6.5, range: 32 } }, /* (mg) the heavy machine gun: ~18 rps, heat instead of ammo (05g MG) */
};
/* (1019) the per-gun ASSIST multiplier for ANY weapon (the versus hero aim-assist reads it; robots stay vertical-only): the scoped sniper = 0, the rocket = 0
   (its splash is the forgiveness), the heat-seekers = 0 (they home on their own) */
const WASSIST = { rpg: 0, homing: 0, grenade: 0, arc: 0 };
/* ACCURACY BY RANGE (his: "Everything basically has infinite range. The Uzi / rapid-fire guns are so good, the minigun too. They should have more limited range
   (accuracy) than a sniper or single-shot rifle ... maybe a probability per gun at different ranges"). Per gun (docs/WEAPONS.md 3c):
     base / bloom / bmax / rec: the SPREAD cone (rad, half-angle): base + bloom per shot while the trigger is held (capped at bmax), recovering rec rad/s.
     eff / far / minK: full damage out to eff m, falling linearly to minK x at far m and beyond (from the muzzle to where it hits).
     a0 / a1: the AIM ASSIST (vertical vs robots, the versus bend + steer vs heroes) at full strength to a0 m, fading to nothing at a1 m.
   The spread is applied AFTER the assist has picked the direction (fireBullet), so the assist steers the cone and a spray still misses at range: the hit
   chance falls as the cone outgrows the target. The shooter decides the direction (the online stream carries it), so every phone sees the same shot.
   Perf PLAYER & MOVES: SPREAD ON / OFF, FALLOFF ON / OFF, SPREAD x (santa.accsp / santa.accfo / santa.acck). */
const GACC = { spread: true, fall: true, k: 1, st: {}, heroOnly: true, pve: .35, vfade: false, /* (his, after 1107: "the minigun ... not hitting as well") RANGE RULES: HEROES ONLY -- a shot no hero assist picked (robots, enemies, props) gets pve x the cone and no falloff; the full rules only vs heroes */
  g: { pistol: { base: .006, bloom: .006, bmax: .025, rec: .12, eff: 25, far: 50, minK: .5, a0: 20, a1: 40 }, dual: { base: .008, bloom: .006, bmax: .03, rec: .12, eff: 22, far: 45, minK: .5, a0: 18, a1: 36 },
    uzi: { base: .03, bloom: .006, bmax: .07, rec: .25, eff: 14, far: 30, minK: .35, a0: 10, a1: 22 }, mg: { base: .022, bloom: .004, bmax: .06, rec: .2, eff: 18, far: 40, minK: .4, a0: 12, a1: 28 },
    rifle_auto: { base: .012, bloom: .003, bmax: .04, rec: .15, eff: 30, far: 60, minK: .5, a0: 18, a1: 40 }, rifle: { base: .0015, bloom: .004, bmax: .01, rec: .05, eff: 80, far: 140, minK: .7, a0: 40, a1: 90 },
    shotgun: { base: 0, bloom: 0, bmax: 0, rec: 1, eff: 10, far: 25, minK: .25, a0: 8, a1: 16 }, arc: { base: 0, bloom: 0, bmax: 0, rec: 1, eff: 25, far: 40, minK: .5, a0: 0, a1: 0 } } };
try { const g = k => localStorage.getItem(k); if (g('santa.accho') === '0') GACC.heroOnly = false; if (g('santa.accsp') === '0') GACC.spread = false; if (g('santa.accfo') === '0') GACC.fall = false; const k = parseFloat(g('santa.acck')); if (k >= .25 && k <= 2) GACC.k = k; } catch (e) {}
const gaccG = w => GACC.g[w] || null;
function gaccFade(w, d) { const A = gaccG(w); if (!A || !GACC.fall || !(A.a1 > 0)) return 1; return d <= A.a0 ? 1 : d >= A.a1 ? 0 : 1 - (d - A.a0) / (A.a1 - A.a0); }
function gaccFall(w, d) { const A = gaccG(w); if (!A || !GACC.fall) return 1; return d <= A.eff ? 1 : d >= A.far ? A.minK : 1 - (1 - A.minK) * (d - A.eff) / (A.far - A.eff); }
function gaccHeroAt(p) { if (typeof BOT !== 'undefined') for (const B of BOT.list) if (!B.down && B.root.visible && Math.hypot(p.x - B.pos.x, p.z - B.pos.z) < .9 && p.y > B.pos.y - .2 && p.y < B.pos.y + 2.1) return true;   /* a bot / versus hero where the bullet is: the range falloff applies */
  return !!(NET.vs && typeof netPupAt === 'function' && netPupAt(p, .3)); }
function gaccTick(dt) { for (const w in GACC.st) { const S = GACC.st[w], A = gaccG(w); if (A) S.b = Math.max(0, S.b - A.rec * dt); } }   /* the bloom recovers (10 update) */
const _gacS1 = new THREE.Vector3(), _gacS2 = new THREE.Vector3(), _gacU = new THREE.Vector3();
function gaccSpread(w, dir, kx = 1) { const A = gaccG(w); if (!A || !GACC.spread || !(A.base > 0)) return 0; const S = GACC.st[w] || (GACC.st[w] = { b: 0 }), cone = (A.base + S.b) * GACC.k * kx;
  S.b = Math.min(A.bmax, S.b + A.bloom); const r = cone * Math.sqrt(Math.random()), a = Math.random() * 6.283;   /* a uniform point in the cone */
  _gacS1.crossVectors(dir, Math.abs(dir.y) < .9 ? _gacU.set(0, 1, 0) : _gacU.set(1, 0, 0)).normalize(); _gacS2.crossVectors(dir, _gacS1);
  dir.addScaledVector(_gacS1, Math.cos(a) * r).addScaledVector(_gacS2, Math.sin(a) * r).normalize(); return cone; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const tg = (lbl, get, set, key) => { const b = document.createElement('button'), lb = () => b.textContent = lbl + ': ' + (get() ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(!get()); lb(); try { localStorage.setItem(key, get() ? '1' : '0'); } catch (er) {} }); perfRow('PLAYER & MOVES', b); };
  tg('RANGE RULES HEROES ONLY (robots: tight cone, no falloff)', () => GACC.heroOnly, v => GACC.heroOnly = v, 'santa.accho');
  tg('SPREAD (accuracy by range: cone + bloom per gun)', () => GACC.spread, v => GACC.spread = v, 'santa.accsp'); tg('FALLOFF (damage + assist fade with range)', () => GACC.fall, v => GACC.fall = v, 'santa.accfo');
  if (typeof perfStep === 'function') perfStep('SPREAD x (all guns)', () => GACC.k, v => { GACC.k = v; try { localStorage.setItem('santa.acck', v); } catch (er) {} }, .25, .25, 2, v => v.toFixed(2) + 'x'); }, 0);
function gunAssistK(w = weapon()) { if (w === 'rifle' && typeof scopeE === 'function' && scopeE() > .5) return GUNS.rifle.assistScoped ?? 0; if (GUNS[w] && GUNS[w].assistK != null) return GUNS[w].assistK; return WASSIST[w] ?? 1; }
const longGun = new THREE.Group(); longGun.visible = false; const LONG = {};
// the auto rifle came out of his file a quarter turn off the joint (barrel along +Z where the others run along -X): turned back here
const LONGFIX = { rifle: 0, rifle_auto: -Math.PI / 2 };
for (const n of ['rifle', 'rifle_auto']) gunModel(n, sc => {
  const w = new THREE.Group(); w.add(sc); w.rotation.y = LONGFIX[n]; w.updateMatrixWorld(true);
  const bx = new THREE.Box3().setFromObject(w); w.visible = false; longGun.add(w);
  LONG[n] = { obj: w, muzzle: new THREE.Vector3(bx.min.x, THREE.MathUtils.lerp(bx.min.y, bx.max.y, .55), (bx.min.z + bx.max.z) / 2) };
  if (n === 'rifle') try { sgModel(sc); } catch (e) { console.warn('shotgun model', e); } /* (shotgun) the rifle, cut down + recoloured (05g) */
  if (n === 'rifle_auto') try { mgModel(sc); } catch (e) { console.warn('mg model', e); } /* (mg) the big gun: the auto rifle's model, bigger, its own materials (05g) */
  longStd(n, n); if (n === 'rifle') longStd('shotgun', 'rifle', LONG.shotgun && LONG.shotgun.inner.scale); if (n === 'rifle_auto') longStd('mg', 'rifle_auto', null, 1.3); /* (GUN MOUNT STANDARD) */
});
// THE GUN LIGHT (his, build 70: "spotlights on the guns that shine forward, like police lights"): one spot light made at boot (never added
// later -- a new light recompiles every shader), carried on whichever gun is out, plus a faint additive BEAM cone so the light reads in
// the air. THE LASER (rifle): a glowing core + halo from the muzzle to the first thing it touches, a hot pulsing dot where it lands.
const GLIGHT = { I: 14, dist: 16, angle: .32, cone: 7, laser: 40, laserCol: 0xff2a55 };
const gunSpot = new THREE.SpotLight(0xdff4ff, 0, GLIGHT.dist, GLIGHT.angle, .55, 1.4); gunSpot.castShadow = false; scene.add(gunSpot, gunSpot.target); /* (1638) world, as the lamps */ // (build 240) her head lamps' light, in her pose frame
const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  uniforms: { uC: { value: new THREE.Color(0xbfe8ff) }, uA: { value: .13 } },
  vertexShader: 'varying float vL; varying vec3 vN, vV; void main(){ vL = position.z; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform vec3 uC; uniform float uA; varying float vL; varying vec3 vN, vV; void main(){ float l = clamp(vL, 0., 1.); float edge = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(uC, uA * (1. - l) * (1. - l) * edge * smoothstep(0., .06, l)); }' });
const beamGeo = new THREE.ConeGeometry(Math.tan(GLIGHT.angle), 1, 24, 1, true); beamGeo.rotateX(-Math.PI / 2); beamGeo.translate(0, 0, .5); // apex at 0, along +Z, length 1 (z 0..1)
const beam = new THREE.Mesh(beamGeo, beamMat); beam.frustumCulled = false; beam.visible = false; beam.renderOrder = 7; scene.add(beam);
const laserCore = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(GLIGHT.laserCol).multiplyScalar(3), transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
const laserHalo = new THREE.Mesh(laserCore.geometry, new THREE.MeshBasicMaterial({ color: new THREE.Color(GLIGHT.laserCol), transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
const dotTex = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.2, 'rgba(255,120,150,.9)'); gr.addColorStop(1, 'rgba(255,40,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const laserDot = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: new THREE.Color(2.2, 1.4, 1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
for (const m of [laserCore, laserHalo, laserDot]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
const _gp = new THREE.Vector3(), _gd = new THREE.Vector3(), _lp = new THREE.Vector3();
function laserTouch(p) { // the first thing a laser point is inside: blocks, solid boxes, golems, barrels, the ground (no side effects)
  if (p.y <= 0 || cellAt(p.x, p.y, p.z) || craneAt(p) || hiveAt(p)) return true;
  for (const b of STATIC) if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return true;
  for (const G of golems) if (G.alive && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < (G.r || .5) && p.y > G.pos.y && p.y < G.pos.y + (G.h || 1.5)) return true;
  for (const b of barrels) if (b.alive && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < .45 && Math.abs(p.y - b.pos.y) < .6) return true;
  return false;
}
// HER HEADLAMPS (his, build 73: "two tiny lights on either side of her head, like a submarine... the light flashing around with the gun is
// annoying"): two small glowing lenses beside her head with faint beams, and the ONE spot light between them, aimed where she faces and
// a little down -- its heading smoothed so it sweeps, never snaps. The gun no longer carries a light; the rifle keeps its laser.
const HLAMP = { side: .105, up: .035, fwd: .06, pitch: .26, turn: 7, I: 16, cone: 5.5 };
const lampLensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe6f6ff).multiplyScalar(3), toneMapped: false });
const lampHouseMat = new THREE.MeshStandardMaterial({ color: 0x2a2833, roughness: .45, metalness: .6 });
const HLAMPS = [-1, 1].map(() => { const g = new THREE.Group();
  const house = new THREE.Mesh(new THREE.CylinderGeometry(.022, .026, .035, 12), lampHouseMat); house.rotation.x = Math.PI / 2;
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.018, 12), lampLensMat); lens.position.z = .018;
  const cone = new THREE.Mesh(beamGeo, beamMat); cone.scale.set(.5, .5, HLAMP.cone); cone.renderOrder = 7; cone.frustumCulled = false;
  g.add(house, lens, cone); g.visible = false; scene.add(g); return g; }); /* (1638, Colin: "the flashlights ... on walls completely detach and rotate about what seems to be the origin") in the WORLD: every lamp pose below is computed from the bone's WORLD matrix -- as a child of GFROOT (her tilt frame) it was tilted a SECOND time on a wall / flip / ceiling, swung round the tilt pivot. (build 240 had put it in her pose frame: identity in FLAT) */
let headBone = null, headModel = null, lampYaw = null;
function headLamps(dt) {
  const P = player; if (!model || selecting) { for (const g of HLAMPS) g.visible = false; gunSpot.intensity = 0; return; }
  if (!headBone || headModel !== model) { headBone = null; headModel = model; model.traverse(o => { if (o.isBone && /Head$/.test(o.name)) headBone = o; }); if (!headBone) return; }
  root.updateMatrixWorld(true); /* (build 1621) ALWAYS from her root: model-only used last frame's root matrix, so near / on a wall (the tilt easing out, the blades' lift) the lamps flew off */ /* (05y) tilted on the wall ride / blades: from her root, so the lamps ride the tilt (her root moved after the tilt was set) */ headBone.getWorldPosition(_gp);
  // (his: "her little flashlights on her face: when you rotate her they don't follow her head strictly, they ease to the position. Not ideal"): the lamps are
  // now RIGID on the HEAD bone -- her head's right / up / forward, measured once from the skeleton's BIND pose (shoulders -> right, hips -> head -> up) in
  // the head bone's own frame, then carried by the bone every frame (after the mixer + the spine stabiliser): no easing, they turn exactly with her head
  if (!headBone.userData.lampAx) { let sk = null; model.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton.bones.includes(headBone)) sk = o.skeleton; });
    const BW = re => { let b = null; model.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); const i = sk && b ? sk.bones.indexOf(b) : -1; return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); };
    const hd = BW(/Head$/), hp = BW(/Hips$/), ra = BW(/RightArm$/), la = BW(/LeftArm$/); const hq = new THREE.Quaternion();
    if (sk && hd && hp && ra && la) { const up = hd.clone().sub(hp).normalize(), rt = ra.clone().sub(la); rt.addScaledVector(up, -rt.dot(up)).normalize(); const fw = new THREE.Vector3().crossVectors(up, rt);
      new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(headBone)]).invert().decompose(_lp, hq, _gd); hq.invert(); headBone.userData.lampAx = { rt: rt.applyQuaternion(hq), up: up.applyQuaternion(hq), fw: fw.applyQuaternion(hq) }; }
    else headBone.userData.lampAx = 'yaw'; }
  const A = headBone.userData.lampAx; let R, U, F;
  if (A !== 'yaw') { headBone.getWorldQuaternion(_wq); R = A.rt.clone().applyQuaternion(_wq); U = A.up.clone().applyQuaternion(_wq); F = A.fw.clone().applyQuaternion(_wq); }
  else { lampYaw = P.yaw; R = new THREE.Vector3(-Math.cos(P.yaw), 0, Math.sin(P.yaw)); U = new THREE.Vector3(0, 1, 0); F = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); } /* (a rig without a skeleton) */
  // (build 639, his: "he has a FLASHLIGHT in his face ... ONE SPOTLIGHT coming out of his face, where that circle beam is"): a hero with def.faceLamp
  // (ROBOTHEAD) gets no side lamps -- ONE beam from the lens on the front of his TV head (fwd / up off the head bone, measured from his mesh), aimed
  // where the head faces (pitch: a touch down), and the same single spot light (no shadow) from there
  const FL = RECS[charId] && RECS[charId].def.faceLamp, pitch = FL ? FL.pitch : HLAMP.pitch;
  if (lampMount() !== 'posts') for (const g of HLAMPS) if (g.userData.post) { g.userData.post = false; g.children[0].scale.setScalar(1); g.children[1].scale.setScalar(1); g.children[1].position.z = .018; }
  if (!FL && lampMount() === 'shoulder' && shoulderLamp(pitch)) return;
  if (!FL && lampMount() === 'posts' && postLamps(pitch)) return;   /* (HAVOC) her two lamps on her backpack posts */
  const cp = Math.cos(pitch), sp = Math.sin(pitch); _gd.copy(F).multiplyScalar(cp).addScaledVector(U, -sp);
  HLAMPS.forEach((g, i) => { const s = i ? 1 : -1; g.visible = !FL || i === 0; g.children[0].visible = g.children[1].visible = !FL; /* the face lamp: the beam only (the lens is in his texture) */
    if (FL) g.position.copy(_gp).addScaledVector(F, FL.fwd).addScaledVector(U, FL.up); else g.position.copy(_gp).addScaledVector(R, HLAMP.side * s).addScaledVector(F, HLAMP.fwd).addScaledVector(U, HLAMP.up);
    g.up.copy(U); g.lookAt(_lp.copy(g.position).add(_gd)); if (FL) g.children[2].scale.set(FL.w, FL.w, FL.len); else g.children[2].scale.set(.5, .5, HLAMP.cone); });
  gunSpot.intensity = FL ? FL.I : HLAMP.I; gunSpot.position.copy(_gp).addScaledVector(F, FL ? FL.fwd : HLAMP.fwd).addScaledVector(U, FL ? FL.up : HLAMP.up); gunSpot.target.position.copy(gunSpot.position).addScaledVector(_gd, 6);
}
/* (923, his: "characters that don't have helmets or headphones or anything metal on their head -- the head-mounted flashlights should go on their SHOULDERS
   ... GRIM, his little flashlight should just be mounted to his shoulders"): THE SHOULDER LAMP -- the DEFAULT for every hero (a new row with no fields gets it).
   ONE lamp, on the LEFT shoulder (clear of the right gun arm's raise), rigid on the LeftShoulder (clavicle) bone: its seat is MEASURED once per hero off her
   own posed skinned mesh -- the highest vertex (along her chest's up) within LMNT.r of a point LMNT.t of the way from the clavicle to the shoulder joint, plus
   the housing's radius, so it sits ON the skin / clothes, not inside, not floating. The beam aims where her CHEST faces (the chest bone's forward, measured
   from the bind pose like the head's), pitched a touch down; still the ONE spot light (no recompile). Head lamps only for heroes with def.lampMount: 'head'
   (a helmet / headphones / metal gear); ROBOTHEAD keeps his faceLamp. Perf: LAMP MOUNT AUTO / SHOULDER / HEAD (santa.lampmount) */
const LMNT = { seatBones: /(Shoulder|Arm|Spine\d?|Clavicle)$/i, hMax: .14, mode: (() => { try { return localStorage.getItem('santa.lampmount') || 'auto'; } catch (e) { return 'auto'; } })(), t: .72, r: .05, lift: .024, fwd: .025 };
function lampMount() { if (LMNT.mode !== 'auto') return LMNT.mode; const d = RECS[charId] && RECS[charId].def; return (d && d.lampMount) || 'shoulder'; }
function boneAxes(bone) { if (bone.userData.ax !== undefined) return bone.userData.ax; let sk = null; model.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton.bones.includes(bone)) sk = o.skeleton; });
  const BW = re => { let b = null; model.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); const i = sk && b ? sk.bones.indexOf(b) : -1; return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); };
  const hd = BW(/Head$/), hp = BW(/Hips$/), ra = BW(/RightArm$/), la = BW(/LeftArm$/), hq = new THREE.Quaternion(), tp = new THREE.Vector3(), ts = new THREE.Vector3();
  if (!(sk && hd && hp && ra && la && sk.bones.includes(bone))) return bone.userData.ax = null;
  const up = hd.clone().sub(hp).normalize(), rt = ra.clone().sub(la); rt.addScaledVector(up, -rt.dot(up)).normalize(); const fw = new THREE.Vector3().crossVectors(up, rt);
  new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(bone)]).invert().decompose(tp, hq, ts); hq.invert(); return bone.userData.ax = { rt: rt.applyQuaternion(hq), up: up.applyQuaternion(hq), fw: fw.applyQuaternion(hq) }; }
let lsB = null, laB = null, chB = null, lsModel = null;
function shoulderLamp(pitch) { if (lsModel !== model) { lsModel = model; lsB = laB = chB = null; model.traverse(o => { if (!o.isBone) return; if (!lsB && /LeftShoulder$/.test(o.name)) lsB = o; else if (!laB && /LeftArm$/.test(o.name)) laB = o; else if (!chB && /Spine2$/.test(o.name)) chB = o; }); /* the FIRST of each (some heroes carry a second rig: x-ray / cloth twins) */ if (!chB) model.traverse(o => { if (!chB && o.isBone && /Spine1?$/.test(o.name)) chB = o; }); }
  if (!lsB || !laB || !chB) return false; const ax = boneAxes(chB); if (!ax) return false;
  chB.getWorldQuaternion(_wq); const R = ax.rt.clone().applyQuaternion(_wq), U = ax.up.clone().applyQuaternion(_wq), F = ax.fw.clone().applyQuaternion(_wq);
  if (!lsB.userData.lampSeat) { /* measured once: her shoulder's top surface */ const a = lsB.getWorldPosition(new THREE.Vector3()), b = laB.getWorldPosition(new THREE.Vector3()), lt = (RECS[charId] && RECS[charId].def.lampT) || LMNT.t, m = a.clone().lerp(b, lt), v = new THREE.Vector3(); lsB.userData.lampT = lt; /* (1348) per hero: def.lampT (how far out from the collar to the shoulder ball) */
    let best = -1e9, bp = null; model.traverse(o => { if (!o.isSkinnedMesh || !o.visible || !o.geometry.attributes.position) return; const n = o.geometry.attributes.position.count;
      /* (1348, Colin: Bunny Base's beam "comes out of her MOUTH") only skin that rides the shoulder / arm / chest counts: her long HAIR lies over the shoulder and
         lifted the seat to the cap, beside her mouth. A vertex counts when its heaviest bone is one of those */
      const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, okB = o.skeleton.bones.map(bn => LMNT.seatBones.test(bn.name));
      for (let i = 0; i < n; i += 2) { if (si && sw) { let wb = -1, ib = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > wb) { wb = w; ib = si.getComponent(i, k); } } if (!okB[ib]) continue; } o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); const d = v.clone().sub(m), h = d.dot(U); if (h < -.05 || h > LMNT.hMax) continue; /* the shoulder's own surface -- not the head / beard / hair above it */ const flat = d.addScaledVector(U, -h); if (flat.length() > LMNT.r) continue; if (h > best) { best = h; bp = v.clone(); } } });
    const seat = (bp ? m.clone().addScaledVector(U, best) : m.clone().addScaledVector(U, .06)).addScaledVector(U, LMNT.lift).addScaledVector(F, LMNT.fwd); lsB.userData.lampSeat = lsB.worldToLocal(seat); lsB.userData.lampH = +best.toFixed(3); }
  const cp = Math.cos(pitch), sp = Math.sin(pitch); _gd.copy(F).multiplyScalar(cp).addScaledVector(U, -sp); const p = lsB.localToWorld(lsB.userData.lampSeat.clone());
  HLAMPS.forEach((g, i) => { g.visible = i === 0; if (i) return; g.children[0].visible = g.children[1].visible = true; g.position.copy(p); g.up.copy(U); g.lookAt(_lp.copy(p).add(_gd)); g.children[2].scale.set(.5, .5, HLAMP.cone); });
  gunSpot.intensity = HLAMP.I; gunSpot.position.copy(p).addScaledVector(_gd, .05); gunSpot.target.position.copy(p).addScaledVector(_gd, 6); return true; }
/* (Colin, Dec 10 on HAVOC: "she has a backpack with these two things that stick up by her head ... put the two lights on them, mounted to those posts.
   They're perfect"). THE POST LAMPS: def.lampMount 'posts' + def.lampPosts { bone, up, fwd } in her row (the same table as every hero's lamp mount). Each post's
   TIP is MEASURED once per hero off her own posed skin: the highest vertex (along her chest's up) of the skin whose heaviest bone is that side's lampPosts.bone
   (HAVOC: Left / RightShoulder, the clavicles the posts are skinned to), then the centre of that cap (the vertices within 1.5 cm of the top) -- stored in
   that bone's own frame, so the lamp rides the post through every clip. The housing + lens (the same lamp as the head / shoulder ones, no glow ball) sits on
   the cap (+ up), its lens and beam facing where her chest faces, pitched a touch down; the ONE spot light leaves from between the two. */
const POSTL = { cap: .015, scale: 1.35 };
let plB = null, plModel = null;
function postLamps(pitch) { const def = RECS[charId] && RECS[charId].def, LP = (def && def.lampPosts) || {}; const bn = LP.bone || 'Shoulder';
  if (plModel !== model) { plModel = model; plB = { L: null, R: null, ch: null }; model.traverse(o => { if (!o.isBone) return; if (!plB.L && new RegExp('Left' + bn + '$').test(o.name)) plB.L = o; else if (!plB.R && new RegExp('Right' + bn + '$').test(o.name)) plB.R = o; else if (!plB.ch && /Spine2$/.test(o.name)) plB.ch = o; }); if (!plB.ch) model.traverse(o => { if (!plB.ch && o.isBone && /Spine1?$/.test(o.name)) plB.ch = o; }); }
  if (!plB.L || !plB.R || !plB.ch) return false; const ax = boneAxes(plB.ch); if (!ax) return false;
  plB.ch.getWorldQuaternion(_wq); const U = ax.up.clone().applyQuaternion(_wq), F = ax.fw.clone().applyQuaternion(_wq);
  for (const S of ['L', 'R']) { const B = plB[S]; if (B.userData.postTip) continue; B.userData.postTip = 'none'; /* measured in the BIND pose (deterministic, whatever clip she is in): up = her hips -> head there */
    let sk = null, sm = null; model.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton.bones.includes(B)) { sk = o.skeleton; sm = o; } }); if (!sk) continue;
    const bpos = re => { const bb = sk.bones.find(x => re.test(x.name)); return bb ? new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(bb)]).invert()) : null; };
    const hp = bpos(/Hips$/), hd = bpos(/Head$/), ra = bpos(/RightArm$/), la = bpos(/LeftArm$/); if (!hp || !hd || !ra || !la) continue; const ub = hd.clone().sub(hp).normalize(), rb = ra.clone().sub(la); rb.addScaledVector(ub, -rb.dot(ub)).normalize(); const fb = new THREE.Vector3().crossVectors(ub, rb);
    const k0 = sk.bones.indexOf(B), v = new THREE.Vector3(), pts = [];
    model.traverse(o => { if (!o.isSkinnedMesh || o.skeleton !== sk || !o.geometry.attributes.position) return; const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight; if (!si || !sw) return;
      for (let i = 0; i < o.geometry.attributes.position.count; i++) { let wb = -1, ib = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > wb) { wb = w; ib = si.getComponent(i, k); } } if (ib !== k0) continue; pts.push(v.fromBufferAttribute(o.geometry.attributes.position, i).clone().applyMatrix4(o.bindMatrix)); } });
    if (!pts.length) continue; let hi = -1e9; for (const q of pts) hi = Math.max(hi, q.dot(ub)); const c = new THREE.Vector3(); let n = 0;
    const sc = (() => { let wsc = 1; const hB = sk.bones.find(x => /Hips$/.test(x.name)), dB = sk.bones.find(x => /Head$/.test(x.name)); if (hB && dB) { const dw = hB.getWorldPosition(new THREE.Vector3()).distanceTo(dB.getWorldPosition(new THREE.Vector3())); if (dw > 1e-4) wsc = hd.distanceTo(hp) / dw; } return wsc; })();   /* bind units per metre */
    for (const q of pts) if (q.dot(ub) > hi - POSTL.cap * sc) { c.add(q); n++; } c.divideScalar(n);
    c.addScaledVector(ub, hi - c.dot(ub) + (LP.up != null ? LP.up : .012) * sc).addScaledVector(fb, (LP.fwd || 0) * sc);
    B.userData.postTip = c.applyMatrix4(sk.boneInverses[k0]); B.userData.postN = n; }
  if (plB.L.userData.postTip === 'none' || plB.R.userData.postTip === 'none') return false;
  const cp = Math.cos(pitch), sp = Math.sin(pitch); _gd.copy(F).multiplyScalar(cp).addScaledVector(U, -sp); const mid = new THREE.Vector3();
  HLAMPS.forEach((g, i) => { const B = i ? plB.R : plB.L, p = B.localToWorld(B.userData.postTip.clone()); mid.addScaledVector(p, .5); g.visible = true; g.children[0].visible = g.children[1].visible = true; g.position.copy(p); g.up.copy(U); g.lookAt(_lp.copy(p).add(_gd));
    g.children[0].scale.setScalar(POSTL.scale); g.children[1].scale.setScalar(POSTL.scale); g.children[1].position.z = .018 * POSTL.scale; g.children[2].scale.set(.5, .5, HLAMP.cone); g.userData.post = true; });
  gunSpot.intensity = HLAMP.I; gunSpot.position.copy(mid).addScaledVector(_gd, .06); gunSpot.target.position.copy(mid).addScaledVector(_gd, 6); return true; }
setTimeout(() => { const b = document.createElement('button'), M = ['auto', 'shoulder', 'head', 'posts'], l = () => { const m = lampMount(), h = lsB && lsModel === model ? lsB.userData.lampH : undefined; b.textContent = 'LAMP MOUNT: ' + LMNT.mode.toUpperCase() + (LMNT.mode === 'auto' ? ' (' + m + ')' : '') + (m === 'shoulder' ? ' · seat ' + (typeof h === 'number' && h > -1e8 ? (h * 100).toFixed(1) + ' cm up, ' + Math.round((lsB.userData.lampT || LMNT.t) * 100) + '% out' : '--') : ''); }; l(); setInterval(() => { if (b.isConnected && b.offsetParent) l(); }, 1000); /* (1348) the hero's measured shoulder seat height (above the shoulder line), live */
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LMNT.mode = M[(M.indexOf(LMNT.mode) + 1) % M.length]; try { localStorage.setItem('santa.lampmount', LMNT.mode); } catch (er) {} l(); });
  try { perfRow('PLAYER & MOVES', b); } catch (e) {} if (window.JAX) { window.JAX.LMNT = LMNT; window.JAX.lampMount = lampMount; window.JAX.HLAMPS = HLAMPS; } }, 0);
function gunLights(dt) {
  const P = player, w = weapon(), wr = handBone(); let on = false;
  if (model && wr && !selecting) {
    if ((w === 'rpg' || w === 'homing') && launcher.visible) { launcher.updateMatrixWorld(true); _gp.set(0, .05, .55).applyMatrix4(launcher.matrixWorld); _gd.set(0, 0, 1).transformDirection(launcher.matrixWorld); on = true; }
    else if (w === 'pistol' && pisHome === wr && pistol.visible) { pistol.updateMatrixWorld(true); _gp.copy(PISTOL.muzzle).applyMatrix4(pistol.matrixWorld); wr.getWorldQuaternion(_wq); _gd.set(-1, 0, 0).applyQuaternion(_wq); on = true; }
    else if (isLong() && longGun.visible && LONG[w]) { longGun.updateMatrixWorld(true); _gp.copy(LONG[w].muzzle).applyMatrix4(longGun.matrixWorld); wrBarrel(wr, _gd); on = true; }
  }
  beam.visible = false; // (build 74: the light moved to her headlamps)
  const las = false; // (build 80, his: "remove the laser... I don't really like it") -- kept for a gun that might want it
  laserCore.visible = laserHalo.visible = laserDot.visible = las;
  if (las) {
    let L = GLIGHT.laser; for (let d = .3; d < GLIGHT.laser; d += .2) { _lp.copy(_gp).addScaledVector(_gd, d); if (laserTouch(_lp)) { L = d; break; } }
    const mid = _lp.copy(_gp).addScaledVector(_gd, L / 2);
    for (const [m, r] of [[laserCore, .006], [laserHalo, .028]]) { m.position.copy(mid); m.quaternion.setFromUnitVectors(_up, _gd); m.scale.set(r, L, r); }
    laserHalo.material.opacity = .18 + .08 * Math.sin(clock * 23) * Math.sin(clock * 7.3);
    laserDot.position.copy(_gp).addScaledVector(_gd, L - .03); laserDot.scale.setScalar(.22 + .06 * Math.sin(clock * 14));
  }
}
function longGunUpdate() { // in the right hand (as he aligned it) while a rifle is the weapon and the hand is free, else away
  const P = player, wr = handBone(), w = weapon(), on = isLong() && wr && !pick.visible && !(P.throwT < THROW.end) && !QN.held && !(P.swapT < SWAP.half);
  if (on && longGun.parent !== wr) wr.add(longGun);
  longGun.visible = !!on; for (const n in LONG) LONG[n].obj.visible = !!on && !!LONG[w] && LONG[n].obj === LONG[w].obj; /* (09w) one gun may stand for two weapons */
  longGun.position.set(0, 0, 0); longGun.quaternion.identity(); if (on && typeof geJoint === 'function') geJoint(longGun, LONG[w] && LONG[w].bar); /* (09i GRIP EDITOR) the long gun nudged on its joint */
  /* (LONG PITCH) a hero row's longPitch (deg): the long gun turned muzzle-UP by that much about her grip (the joint), on the axis across the barrel -- for a skin whose
     borrowed clips hold every rifle tipped down (MINIMAL: -9.7 deg vs CYANIDE's -3.7, measured with tools/holdshot.mjs). Long guns only: the pistol + melee are untouched */
  { const lp = on && RECS[charId] && RECS[charId].def.longPitch; if (lp) { wr.updateWorldMatrix(true, false); const bl = (LONG[w] && LONG[w].bar ? LONG[w].bar.clone() : new THREE.Vector3(-1, 0, 0)).applyQuaternion(longGun.quaternion).normalize();
    const ul = new THREE.Vector3(0, 1, 0).applyQuaternion(wr.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize(), ax = bl.cross(ul); if (ax.lengthSq() > 1e-6) { const q = new THREE.Quaternion().setFromAxisAngle(ax.normalize(), lp * Math.PI / 180); longGun.quaternion.premultiply(q); longGun.position.applyQuaternion(q); } } }
}
// UP / DOWN ONLY (his, build 58: "I don't want any auto aim" -- it turned shots left / right; build 59: the rockets still went over their
// heads): a golem straight ahead (inside PISTOL.assist) tilts the shot to its chest; the heading is always exactly where she faces
// AIM ASSIST MUST SEE IT (his, on the cube: "there are enemies LOWER than me on the other side of the cube, so she auto-aims down at them and my bullets
// go into the ground"): a candidate counts only with a clear LINE OF SIGHT from the muzzle (no block, set piece or the cube's BODY between), not more than
// ASSIST.below rad under her (local) horizon, and only when the level shot itself does not meet something solid first (a breakable block / box in front
// of her wins: no assist then). All tests in the WORLD (wSolid), the candidates mapped from her frame with gfW.
const ASSIST = { below: .9 /* (build 742) was .3: standing on a pile above a generator; the line-of-sight cast (cube bodies included) already drops the far side of a cube */, belowAir: 1.3, step: .35, near: .8, over: .12 }; /* over: (build 6xx) above this climb (rad) a target is judged by its own line of sight, not by where the LEVEL shot stops */
function wSolid(p) { const l = GF.local; GF.local = false; try {
  if (GF.orb) { for (const b of GF.orb.bodies) if (orbDist(b, p) < 0) return true; } /* (build 6xx) the orbit cubes: their real ROUNDED shape (their STATIC boxes are skipped below) */
  else if (GF.kind === 'cube') { const c = GF.cube.c, h = GF.cube.h; if (Math.abs(p.x - c.x) < h && Math.abs(p.y - c.y) < h && Math.abs(p.z - c.z) < h) return true; }
  if ((GF.kind === 'flat' || (GF.orb && GF.orb.own === 'world')) && p.y <= 0 && !ugAir(p.x, p.y, p.z)) return true; if (cellAt(p.x, p.y, p.z)) return true;
  for (const b of STATIC) if (!(GF.orb && b.czI !== undefined) && p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return true; return false; } finally { GF.local = l; } }
const _ls = new THREE.Vector3();
function losClear(a, b) { const d = a.distanceTo(b) - ASSIST.near; for (let t = .3; t < d; t += ASSIST.step) { _ls.copy(b).sub(a).normalize().multiplyScalar(t).add(a); if (wSolid(_ls)) return false; } return true; }
function rayHitD(a, dir, maxD) { for (let t = .3; t < maxD; t += ASSIST.step) { _ls.copy(a).addScaledVector(dir, t); if (wSolid(_ls)) return t; } return Infinity; }
// A SANE MUZZLE (his: "when I take out the rocket launcher and shoot it really fast, it shoots at the ground ... maybe because I'm shooting before it's
// positioned right"): a gun mid-draw / mid-flourish / mid-heft can sit anywhere, so its muzzle point is only trusted when it is near her shooting
// shoulder and IN FRONT of her along the aim; otherwise the shot leaves from a point in front of that shoulder. The DIRECTION is never the weapon's
// pose -- the callers aim from this point at the crosshair's target (or level + the assist on touch). Works in her frame off the flat world (gravPt).
const MUZ = { up: 1.4, side: .22, far: .9, out: .45 };
function safeMuzzle(m, dir, side = 1) { if (AFT.active) return m; /* (build 818) mid-flip the real gun is aimed (flipArmAim): its own muzzle */ const P = player, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); /* side: +1 her right shoulder, -1 her LEFT (the dual's left gun) */
  const base = gravPt(new THREE.Vector3(P.pos.x - fz * MUZ.side * side, P.pos.y + MUZ.up, P.pos.z + fx * MUZ.side * side)).clone(); /* her right = (-fz, 0, fx) */
  const d = TPS.on && TPS.tgt ? new THREE.Vector3().subVectors(gravPt(TPS.tgt.clone()), base).normalize() : dir.clone().normalize();
  const off = _ls.subVectors(m, base); if (off.length() > MUZ.far || off.dot(d) < -.05) m.copy(base).addScaledVector(d, MUZ.out); return coverMuzzle(m); } /* (07e) over the lip / past the corner */
function aimY(from, dir) {
  if (GF.kind !== 'flat' && !GF.local && !airAimOn()) return gravLocalDo(() => aimY(from, dir)); /* (cube, his: '5 of 6 switches, the sixth you just can't get') the FIRE path calls this in the WORLD frame: the cone then read her face-local yaw against world dx / dz, so on a side face nothing ahead of her (a switch, a mech) ever counted. Off the flat world, on the ground, it runs in her face's frame (as the crosshair's preview already did) */
  if (GF.local) { const lf = gfL(from, new THREE.Vector3()), ld = dir.clone().applyQuaternion(_gqi.copy(GF.Qd).invert()); aimPri(lf, ld, true); dir.copy(ld).applyQuaternion(GF.Qd); return; } // (build 238) her frame
  const d0 = GACC.vfade ? dir.clone() : null; aimPri(from, dir, false); if (d0 && XH.tgt && gaccG(weapon())) { const f = gaccFade(weapon(), XH.tgt.distanceTo(from)); if (f < 1) dir.copy(d0).lerp(dir, f).normalize(); } } /* (his AIM RULE: the VERTICAL assist vs robots is the control scheme -- it never fades with range; 1107's fade is off: GACC.vfade, a debug flag kept only to measure what 1107 did) */
function aimYL(from, dir) { aimPri(from, dir, true); }
// (build 430, his: "a HIERARCHY of priorities: always ENEMIES (and players) first; under that, things with POWER-UPS in them (barrels, loot crates);
// last, if you're shooting just above a BRICK, aim down and shoot the bricks -- it would be really bad if it accidentally aimed down at the bricks
// while you were shooting at enemies"). THE TOUCH AIM ASSIST, one ladder (up / down only, the heading is always hers):
//   TIER 1  enemies / bots (golems: every enemy proxy; a centipede segment at its centre)        -- inside PISTOL.assist, seen, not under her horizon
//   TIER 2  barrels + breakable PROPS (crates, his set pieces) -- loot / power-ups inside          -- only when tier 1 found nothing
//   TIER 3  a LOW BRICK: a level cell up to AIMPRI.drop m under her shot line, AIMPRI.near..far m ahead along her heading, nearer than whatever the
//           level shot meets -- only when tiers 1 and 2 found nothing (a crate cell wins over a plain brick). It never steals from tier 1, however close.
// loc: from / dir / her position are in her local frame (off the flat world); every world test maps out with gfW.
const AIMPRI = { lat: .45, latD: 3, drop: 1.5, near: .9, far: 8, step: .3, dstep: .25 }; const ROOF = { lower: 2, pitch: .45 }; /* (build 870) a lower floor: 2 m under her feet; its targets within ~24 deg of level */
// THE AIM TARGET REGISTRY (build 742): aimRegister(tier, name, list) -- list(add) calls add(pt, r, ref) for each live shootable: pt() its aim point
// (world, fresh), r its radius (its own body never blocks its line of sight), ref its record (gone when ref.alive === false / ref.down / ref.dead).
// The touch assist (aimPri), the desktop / pad ADS snap (xsPick) read the same list. Tier 1 enemies, 2 objectives, 3 barrels / props.
// AIM TARGETS: ALL / ENEMIES ONLY on PLAYER & MOVES (ENEMIES ONLY = tier 1, no brick scan).
var AIMSRC; const AIMT = { mode: 'ALL' }; try { if (localStorage.getItem('santa.aimtgt') === 'ENEMIES') AIMT.mode = 'ENEMIES'; } catch (e) {}
function aimRegister(tier, name, list, opt) { (AIMSRC || (AIMSRC = [])).push({ tier, name, list, far: !!(opt && opt.far) }); } /* opt.far: a non-enemy kept at the full assist range (the arena ball) */
/* (Dec 9, his: "I always auto aim up to the crane ... 200-300 yards away ... why am I aiming at that when I'm clearly not trying to shoot at it") the
   NON-ENEMY RANGE: an objective / prop / structure (tier 2 + 3: the crane's parts + its load, hives, switches, barrels, crates) only joins the list within
   AIMNE.r m of her (perf AIM: NON-ENEMY RANGE); enemies / bots / heroes (tier 1) keep the full assist range, and every pick below takes a tier-1 target over
   any of these (never a structure over a real enemy). */
const AIMNE = { r: (() => { try { return +localStorage.getItem('santa.aimne') || 28; } catch (e) { return 28; } })() };
function aimCands(far = false) { const out = [], only1 = AIMT.mode === 'ENEMIES', P = player, r2 = far ? 1e12 : AIMNE.r * AIMNE.r; const pw = P && GF.local ? gfW(P.pos, new THREE.Vector3()) : P && P.pos; /* (cube) the range from her WORLD point: inside gravLocalDo P.pos is face-local, so every switch / hive read ~300 m away and never joined the list */   /* (far: the jet's lock + the sniper scope keep every range) */
  for (const S of AIMSRC || []) { if (only1 && S.tier > 1) continue; try { S.list((pt, r = .6, ref = null) => { if (S.tier > 1 && P && !S.far) { const p = pt(); if (!p || p.distanceToSquared(pw) > r2) return; } out.push({ pt, r, ref, tier: S.tier, name: S.name }); }); } catch (e) {} } return out; }
setTimeout(() => { if (typeof perfStep === 'function') perfStep('AIM: NON-ENEMY RANGE (crane / props / objectives, m)', () => AIMNE.r, v => { AIMNE.r = v; try { localStorage.setItem('santa.aimne', v); } catch (e) {} }, 2, 6, 80, v => (+v).toFixed(0) + ' m'); }, 0);
const aimGone = C => !!C.ref && (C.ref.alive === false || !!C.ref.down || !!C.ref.dead);
function losClearR(a, b, r) { const d = a.distanceTo(b) - Math.max(ASSIST.near, r + .25); for (let t = .3; t < d; t += ASSIST.step) { _ls.copy(b).sub(a).normalize().multiplyScalar(t).add(a); if (wSolid(_ls)) return false; } return true; }
setTimeout(() => { /* this file's own: the enemies, the barrels, the breakable props */
  aimRegister(1, 'enemies', add => { for (const G of golems) if (G.alive && !(G.drop > 0)) add(() => G.c ? G.c.clone() : G.pos.clone().addScaledVector(GF.kind === 'flat' ? _v.set(0, 1, 0) : gravUp(G.pos, _v), G.cy ?? (G.robot ? ROBOT.S * .66 : .75)) /* (build 822) its own body centre (cy) */, Math.min(.8, G.r || .6), G); });
  aimRegister(3, 'barrels', add => { for (const b of barrels) if (b.alive) add(() => b.pos.clone(), .5, b); });
  aimRegister(3, 'props', add => { for (const R of PROPS) if (R.alive && R.c) add(() => R.c.clone(), .8, R); }); }, 0);
// ---- (AIM, Colin Dec 6) AIMV: the tie-break weight. DUAL SPLIT AIM: with the dual pistols, when TWO tier-1 targets sit on roughly her line (the second within
// SPLIT.cone deg of the first, horizontally) but at different heights / ranges (SPLIT.dy m / SPLIT.dd m apart), each arm takes one: the RIGHT gun the pick
// (the closest), the LEFT gun the other -- its arm + gun turn onto it about her left shoulder (splitArm, after dualTick) and its shots fly at it (10 fire).
// One target: both converge as before. Robots keep the vertical rule (the second must be inside the small cone); in versus the same cone, horizontal too.
const AIMV = { offK: 2 }, SPLIT = { on: true, cone: 12, dy: .8, dd: 2.5, max: 40, t2: null, c2: null, at: -9, k: 0 };
try { const o = JSON.parse(localStorage.getItem('santa.split') || 'null'); if (o) { if (o.on != null) SPLIT.on = !!o.on; if (o.cone >= 3 && o.cone <= 30) SPLIT.cone = +o.cone; } } catch (e) {}
function splitPick(ch, t1, from, W) { SPLIT.t2 = null; SPLIT.c2 = null; if (!SPLIT.on || weapon() !== 'dual' || !ch || ch.C.tier !== 1 || t1.length < 2) return;
  const a0 = Math.atan2(ch.pos.x - from.x, ch.pos.z - from.z); let best = null;
  for (const q of t1) { if (q === ch || (q.C.ref && q.C.ref === ch.C.ref)) continue; let da = Math.atan2(q.pos.x - from.x, q.pos.z - from.z) - a0; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) * 57.3; if (da > SPLIT.cone) continue;
    if (Math.abs(q.pos.y - ch.pos.y) < SPLIT.dy && Math.abs(q.d - ch.d) < SPLIT.dd) continue; if (!best || q.sc < best.sc) best = q; }
  if (best) { SPLIT.t2 = W(best.pos.clone()); SPLIT.c2 = best.C; SPLIT.at = clock; } }
// the LEFT gun's target now (a fresh pick whose target is still there)
function splitT2() { if (!SPLIT.t2 || clock - SPLIT.at > .3 || weapon() !== 'dual' || (SPLIT.c2 && aimGone(SPLIT.c2))) return null; return SPLIT.c2 ? SPLIT.c2.pt() : SPLIT.t2; }
const _dspA = new THREE.Vector3(), _dspB = new THREE.Vector3(), _dspC = new THREE.Vector3(), _dspQ = new THREE.Quaternion(), _dspQ2 = new THREE.Quaternion(), _dspM = new THREE.Matrix4(), _dspM2 = new THREE.Matrix4();
// after dualTick: the left arm + its gun turned about her left shoulder so the left barrel points at the second target (eased in / out by SPLIT.k)
function splitArm(dt) { const P = player, t2 = P.holdUp && (P.dualK || 0) > .5 ? splitT2() : null; SPLIT.k = damp(SPLIT.k, t2 ? 1 : 0, 14, dt); if (t2) SPLIT.last = t2.clone(); const T = t2 || SPLIT.last;
  if (SPLIT.k < .01 || !T || !model || !B.LeftArm || !pistolL.visible) return;
  pistolL.updateMatrixWorld && (pistolL.matrixWorld.copy(pistolL.matrix)); const mz = _dspA.copy(PISTOL.muzzle).applyMatrix4(pistolL.matrix), o = _dspB.setFromMatrixPosition(pistolL.matrix);
  const bar = _dspC.subVectors(mz, o); if (bar.lengthSq() < 1e-8) return; bar.normalize(); const want = new THREE.Vector3().subVectors(T, mz).normalize();
  _dspQ.setFromUnitVectors(bar, want); { const ang = 2 * Math.acos(clamp(Math.abs(_dspQ.w), -1, 1)) * 57.3; if (ang > SPLIT.max) _dspQ.slerp(_dI.identity(), 1 - SPLIT.max / ang); } _dspQ.slerp(_dI.identity(), 1 - SPLIT.k);
  const pv = B.LeftArm.getWorldPosition(new THREE.Vector3());
  B.LeftArm.getWorldQuaternion(_wq); B.LeftArm.parent.getWorldQuaternion(_pq); B.LeftArm.quaternion.copy(_pq.invert().multiply(_dspQ2.copy(_dspQ).multiply(_wq))); B.LeftArm.updateMatrixWorld(true);
  _dspM.makeTranslation(pv.x, pv.y, pv.z).multiply(_dspM2.makeRotationFromQuaternion(_dspQ)).multiply(new THREE.Matrix4().makeTranslation(-pv.x, -pv.y, -pv.z)); pistolL.matrix.premultiply(_dspM); pistolL.matrixWorld.copy(pistolL.matrix); }
setTimeout(() => { if (typeof perfRow !== 'function' || typeof smNumRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.split', JSON.stringify({ on: SPLIT.on, cone: SPLIT.cone })); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'DUAL SPLIT AIM: ' + (SPLIT.on ? 'ON (two targets on her line: one gun each)' : 'OFF (both guns on one)'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SPLIT.on = !SPLIT.on; lb(); save(); }); perfRow('PLAYER & MOVES', b);
  smNumRow('DUAL SPLIT CONE', () => SPLIT.cone, v => { SPLIT.cone = v; save(); }, 3, 30, 1, v => Math.round(v) + ' deg', 'santa.splitC');
  if (window.JAX) window.JAX.split = { SPLIT, AIMV, t2: () => { const t = splitT2(); return t && t.toArray(); }, pick: () => XH.tgtC && XH.tgtC.pt().toArray(), probe: () => { const P = player, from = new THREE.Vector3(P.pos.x, P.pos.y + 1.45, P.pos.z), dir = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); aimY(from, dir); return { w: weapon(), pick: XH.tgtC ? XH.tgtC.pt().toArray().map(v => +v.toFixed(2)) : null, t2: SPLIT.t2 ? SPLIT.t2.toArray().map(v => +v.toFixed(2)) : null, dir: dir.toArray().map(v => +v.toFixed(3)) }; }, dirs: () => { pistol.updateMatrixWorld(true); const r = [pistol, pistolL].map(g => { const m = g === pistolL ? g.matrix : g.matrixWorld; const a = PISTOL.muzzle.clone().applyMatrix4(m), o = new THREE.Vector3().setFromMatrixPosition(m); return { mz: a.toArray().map(v => +v.toFixed(2)), bar: a.sub(o).normalize().toArray().map(v => +v.toFixed(3)) }; }); return r; } }; }, 0);
function aimPri(from, dir, loc) {
  const P = player, L = w => loc ? gfL(w, new THREE.Vector3()) : w.clone(), W = l => loc ? gfW(l, new THREE.Vector3()) : l.clone();
  const fW = W(from), dW = loc ? dir.clone().applyQuaternion(GF.Qd) : dir.clone(), wall = rayHitD(fW, dW, PISTOL.assistR); /* WORLD: the level shot meets a block / the cube first */
  /* (build 6xx, his: "her auto aim is not shooting enemies that are in the air") the 'nearer than where the level shot stops' rule (a block right in front of
     her wins) only holds near her level line: a drone ABOVE a building the level shot meets is judged by its own line of sight (the cast through blocks and
     the cube bodies), so she can shoot up; one below her horizon still never counts (the far side of a cube) */
  /* (build 673, his: "when I jump or jetpack up and fly at guys in front of me but a little BELOW me ... the vertical aim assist isn't targeting things below
     you") IN THE AIR a target may sit ASSIST.belowAir under her line (was the ground's .3: anything steeper than ~17 deg was dropped), and a target
     clearly BELOW (or above) is judged by its own line of sight, not by where the LEVEL shot stops (high up, the level line meets a building the
     down-line clears). Measured: her 3-8 m up, enemies 6-20 m ahead + 2-8 m below: assisted 9 / 28 -> 28 / 28. */
  if (airAimOn() && !loc) { if (!acfOn()) AIRC.n++; const hit = acfCentreHit(new THREE.Vector3()); dir.subVectors(hit, from).normalize(); const pk = acfPick(); /* (1116 AA) the training wheels */
    const base = +(Math.asin(clamp(dir.y, -1, 1)) * 57.3).toFixed(1); if (pk) { const td = pk.pt.clone().sub(from).normalize(); dir.lerp(td, pk.up ? 1 : AA.str).normalize(); XH.tgt = pk.pt.clone(); XH.tgtC = pk.C; } else { XH.tgt = null; XH.tgtC = null; }
    ACF.dbg.shot = +(Math.asin(clamp(dir.y, -1, 1)) * 57.3).toFixed(1); ACF.dbg.base = base; ACF.dbg.delta = +(ACF.dbg.shot - base).toFixed(1); /* (1129) the assist's pitch delta: + = it lifted the shot, - = it pulled it down */
    ACF.dbg.pick = pk ? (pk.up ? 'UP ' : '') + pk.C.name + ' ' + (pk.pitch * 57.3).toFixed(0) : '-'; ACF.dbg.lead = typeof AIMH !== 'undefined' ? +AIMH.last.toFixed(2) : 0; return; } /* (1109 ACF) the centre ray (his pitch), (1116) bent by the air assist */
  const tp = ATP.pitch; if (tp != null) { const h = Math.hypot(dir.x, dir.z) || 1, ch = Math.cos(tp); dir.set(dir.x / h * ch, Math.sin(tp), dir.z / h * ch).normalize(); } /* (ATP) the thumb's pitch is the base aim */
  const below = tp != null ? 1e9 : player.grounded ? ASSIST.below : ASSIST.belowAir;
  const seen = (pos, y, d) => { const climb = (y - from.y) / Math.max(1, d); return (d < wall || Math.abs(climb) > ASSIST.over) && climb > -below && losClear(fW, W(_v.set(pos.x, y, pos.z))); };
  /* (build 821, his: "the little flying guys are ABOVE me ... I release, it MISSES") the cone was a flat ANGLE: a target close in or nearly overhead (under .5 m
     out, or a metre to the side at 3 m) never locked. It also counts now when it is in front of her within AIMPRI.lat m of her line (out to AIMPRI.latD m) */
  const cone = (pos, k = 1) => { const dx = pos.x - P.pos.x, dz = pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d > PISTOL.assistR) return null;
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), fwd = dx * sy + dz * cy, lat = Math.abs(dx * cy - dz * sy);
    const off = d < 1e-3 ? 0 : Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - P.yaw), Math.cos(Math.atan2(dx, dz) - P.yaw)));
    const easy = RF.mode === 'EASY', okA = d >= .5 && off < (easy ? PISTOL.assist * k : RF.hdeg * Math.PI / 180), okL = fwd > -.3 && lat < (easy ? 1 : AIMPRI.lat) && d < (easy ? 14 : AIMPRI.latD); if (!okA && !okL) return null; /* (build 825) EASY: the 821-822 lock-on cone */ /* (build 823) HORIZONTAL is hers: H ASSIST deg; the close-in / overhead zone is tiny */
    cone.off = okA ? off : Math.atan2(lat, Math.max(d, 1)); cone.d = d; return d + cone.off * 8; };
  // (build 742, his: "my downward aim wouldn't target [the hive generator] because it's not an enemy, it's not a barrel ... same with the flying motors
  // that hold up the flying hive base ... make sure everything you'd want to shoot is added to the array the vertical auto-aim picks from") ONE
  // REGISTRY (aimRegister / aimCands, below): every system adds its own shootables once -- enemies + bots (tier 1), objectives (hive generators, the
  // flyer base's thrusters, crane parts, puzzle / cube switches: tier 2), barrels + props (tier 3). The best of each tier inside the cone and in view;
  // the highest tier wins, unless a lower tier's pick is both NEARER and more CENTRED (she is clearly on it: build 515). Then the low-brick scan.
  let best = null, ty = 0; const pick = [];
  const seenR = (pos, d, r) => { const climb = (pos.y - from.y) / Math.max(1, d); return (d < wall + r + .3 || Math.abs(climb) > ASSIST.over) && climb > -below && losClearR(fW, W(pos), r); };
  /* (build 870, his on 869: "on top of a building with the ROCKET LAUNCHER I tried to shoot it STRAIGHT, and it shot DOWN through the building"): standing, a
     target on a LOWER FLOOR (over ROOF.lower m under her feet: the street from a roof) is only an enemy / an objective, and only within ROOF.pitch of level;
     a barrel / prop down there never pulls her shot. Measured from 14 roofs x 4 headings: 47 / 56 level shots had pitched down (barrels on the street at
     -9 deg, props at -23, the roof's own edge bricks at -59) -> see the low-brick rule below. In the air the old reach holds (the down-shots, build 673). */
  const feetY = L(P.pos).y, lowerOK = (pos, d, tier) => !P.grounded || pos.y > feetY - ROOF.lower || (tier < 3 && (pos.y - from.y) / Math.max(1, d) > -ROOF.pitch);
  /* (AIM tie-break, Colin Dec 6: "more than one on my line, one above one below, or near and far -- it must pick the CLOSEST") the score was horizontal range +
     8 x the angle off her line: a far target dead centre beat a near one a touch off, and two stacked at one range tied (first found won). Now the 3-D
     distance from the muzzle decides, the angle only a small tie-break (AIMV.offK m per rad). The split (below) keeps every seen tier-1 candidate. */
  /* (1064, his: "it locked onto things off screen below me") IN THE AIR, unless he is aiming DOWN (the down gesture / hold, the down-shot pose), only a target
     ON SCREEN can pull the shot: one outside the view (an inch of margin) never locks */
  const scrOnly = tp == null && !P.grounded && !input.downShot && !(typeof RF !== 'undefined' && RF.dsHold) && !(P.downT > 0) && !!camera;
  const onScr = pos => { const w = W(pos).project(camera); return w.z < 1 && Math.abs(w.x) < 1.08 && Math.abs(w.y) < 1.08; };
  const t1 = [];
  const ballLead = () => { if (!GF.local && XH.tgtC && XH.tgtC.name === 'ball' && typeof arnLeadDir === 'function') arnLeadDir(from, dir); }; /* (05y BALL AIM LEAD) the ball, while she is on it: the shot to its intercept point */
  for (const C of aimCands()) { if (AIRSHOT.t12 && C.tier > 2) continue; const pos = L(C.pt()); if (cone(pos, C.tier > 1 ? 1.3 : 1) === null) continue; const d = cone.d, off = cone.off, sc = Math.hypot(d, pos.y - from.y) + off * AIMV.offK; if (!lowerOK(pos, d, C.tier)) continue; if (scrOnly && !onScr(pos)) continue; if (tp != null && Math.abs(Math.atan2(pos.y - from.y, Math.max(d, .3)) - tp) > ATP.win) continue; /* (ATP) only near the thumb's pitch */
    if (C.tier !== 1 && pick[C.tier] && sc >= pick[C.tier].sc) continue; if (seenR(pos, d, C.r)) { const q = { pos, sc, d, off, C }; if (C.tier === 1) { t1.push(q); if (!pick[1] || sc < pick[1].sc) pick[1] = q; } else pick[C.tier] = q; } }
  { let ch = pick[1] || pick[2] || pick[3]; for (const t of [2, 3]) { const q = pick[t]; if (q && ch && q !== ch && ch.C.tier !== 1 && q.d < ch.d && q.off < ch.off) ch = q; }   /* (Dec 9) a nearer prop never steals from an enemy */ if (ch) { best = ch.pos; ty = ch.pos.y; } XH.tgtC = ch ? ch.C : null; splitPick(ch, t1, from, W); /* (build 821) the pick itself: the release shot's lock */ }
  if (AIMT.mode === 'ENEMIES') { XH.tgt = best ? W(best.clone()) : null; if (best) { const dd = Math.hypot(best.x - from.x, best.z - from.z), h = Math.hypot(dir.x, dir.z) || 1; dir.x /= h; dir.z /= h; dir.y = (ty - from.y) / Math.max(1, dd); dir.normalize(); ballLead(); } return; }
  if (tp != null) { XH.tgt = best ? W(best.clone()) : null; if (best) { const dd = Math.hypot(best.x - from.x, best.z - from.z), h = Math.hypot(dir.x, dir.z) || 1; dir.x /= h; dir.z /= h; dir.y = (ty - from.y) / Math.max(.3, dd); dir.normalize(); ballLead(); } return; } /* (ATP) no brick scan: the thumb's aim */
  // TIER 3: a low brick just under her shot line
  if (!best && !AIRSHOT.t12) { const h = Math.hypot(dir.x, dir.z) || 1, hx = dir.x / h, hz = dir.z / h; let crate = null, brick = null;
    for (let t = AIMPRI.near; t <= AIMPRI.far && t < wall && !crate; t += AIMPRI.step) for (let dr = AIMPRI.dstep; dr <= AIMPRI.drop; dr += AIMPRI.dstep) {
      const w = W(_v.set(from.x + hx * t, from.y + (dir.y / h) * t - dr, from.z + hz * t)), cl = cells.get(key(Math.floor(w.x / CELL), Math.floor(w.y / CELL), Math.floor(w.z / CELL)));
      if (!cl) continue; const cw = new THREE.Vector3((cl.i + .5) * CELL, (cl.j + .5) * CELL, (cl.k + .5) * CELL);
      if (COVER.t3 && COVER.k > .05 && COVER.lipKind && Math.hypot(cw.x - P.pos.x, cw.z - P.pos.z) < COVER.d + 1) continue; /* (his, on 1262: 'she shoots the cover she's covering on') the LOW BRICK pick never takes her own cover's bricks */
      if (!losClear(fW, cw)) break; const c = L(cw); if (P.grounded && c.y < feetY + .05) break; /* (build 870) a brick ON her level or above only: never the roof / floor she stands on, nor its edge under the drop */ if (cl.fam && cl.fam.startsWith('crate')) crate = c; else if (!brick) brick = c; break; }
    const c = crate || brick; if (c) { best = c; ty = c.y; } }
  XH.tgt = best ? W(new THREE.Vector3(best.x, ty, best.z)) : null; /* (build 515) the crosshair sits on what the assist picked */
  if (best) { const dd = Math.hypot(best.x - from.x, best.z - from.z), h = Math.hypot(dir.x, dir.z) || 1; dir.x /= h; dir.z /= h; dir.y = (ty - from.y) / Math.max(1, dd); dir.normalize(); ballLead(); }
}
// (build 515, his: "a little crosshair on screen when you're shooting, so you can aim -- subtle. On desktop I don't want it there all the time, only when
// you're shooting") THE SHOOTING CROSSHAIR: thin cyan ticks with a dark outline (no glow ball), faded in while she fires / aims (trigger held, the touch
// aim stick, ADS, the gun held up) and out XH.hold s after the last of it. Mouse / gamepad: at the screen centre (the camera's aim). Touch: ON the point
// the shot will go -- the auto-aim's pick (aimPri, previewed every few frames) or her shot line 12 m out -- so he sees what will be hit. The old
// always-on #xhair stays as the hit marker's anchor but is never drawn. CROSSHAIR: SHOOTING / ALWAYS / OFF on the perf panel (PLAYER & MOVES).
const XH = { mode: 'SHOOTING', hold: .6, k: 0, last: -1e9, tgt: null, pt: new THREE.Vector3(), n: 0, el: null };
try { const v = localStorage.getItem('santa.xhair'); if (v === 'ALWAYS' || v === 'OFF' || v === 'SHOOTING') XH.mode = v; else if (matchMedia('(pointer: fine)').matches) XH.mode = 'ALWAYS'; /* (build 559) desktop: always */ } catch (e) {}
function xhTick() { requestAnimationFrame(xhTick); const el = XH.el; if (!el) return; const P = player, now = performance.now(), dt = Math.min(.1, (now - (XH.t0 || now)) / 1000); XH.t0 = now;
  xhair.style.visibility = 'hidden';
  const gun = !selecting && typeof isGun === 'function' && isGun() && !P.down;
  if (gun && (input.firing || input.tpsAim || ADS.on || (input.aiming && !TPS.on) || P.holdUp || RF.hold)) XH.last = now;
    airNadeTick(dt); const an = AIRNADE.on; /* (build 677) the air grenade's drop aim */
  if (gun && airAimOn()) { XH.last = now; XH.k += (1 - XH.k) * (1 - Math.exp(-dt * 22)); xsDraw(dt, 0); /* (1109 ACF) ONE reticle: screen centre -- (1116) eased onto the air assist's pick */
    let tx = innerWidth / 2, ty = innerHeight / 2; if (airLevelOn()) { const v = acfCentreHit(_avP.clone()).project(camera); if (v.z < 1) { tx = (v.x + 1) / 2 * innerWidth; ty = (1 - v.y) / 2 * innerHeight; } } /* (AIR SHOT: LEVEL) the reticle on the level shot's point */ const pk = acfPick(); if (pk) { const v = pk.pt.clone().project(camera); if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1) { tx = (v.x + 1) / 2 * innerWidth; ty = (1 - v.y) / 2 * innerHeight; } }
    if (!(XH.ax > 0) || !XH.acfLive) { XH.ax = innerWidth / 2; XH.ay = innerHeight / 2; } XH.acfLive = true; const a = 1 - Math.exp(-dt * 14); XH.ax += (tx - XH.ax) * a; XH.ay += (ty - XH.ay) * a;
    if (AV.mode === 2) { el.style.opacity = '0'; avRingAt(pk ? pk.pt : acfCentreHit(_avP.clone()), !!pk); return; }   /* (Dec 8) HIGH RETICLE: the world ring, behind her */
    el.style.opacity = (XH.k * .9).toFixed(2); el.style.transform = `translate(${XH.ax - 11}px, ${XH.ay - 11}px) scale(${pk ? .85 : 1})`; if (_avRing) _avRing.visible = false; return; }
  XH.acfLive = false; if (_avRing && _avRing.visible) _avRing.visible = false;
  const ds = (gun && !P.grounded && (input.downShot || P.downT > 0 || RF.dsHold)) || an; /* (build 673) the DOWN-SHOT crosshair */
  const want = ds ? 1 : !gun ? 0 /* the down shot's target shows whatever the setting (the phone standard is OFF) */ : XH.mode === 'OFF' ? 0 : XH.mode === 'ALWAYS' ? 1 : now - XH.last < XH.hold * 1000 ? 1 : 0;
  XH.k += (want - XH.k) * (1 - Math.exp(-dt * (want > XH.k ? 22 : 7))); /* in ~.1 s, out ~.4 s */ xsTick(dt, gun); if (XH.k < .01 && want === 0) { if (el.style.opacity !== '0') el.style.opacity = '0'; xsDraw(dt, 0); return; }
  if (ds) { xsDraw(dt, 0); const v = (an ? AIRNADE.land.clone() : xhDown(P)).project(camera); /* (build 673, his: "when you're shooting down, the crosshair should come out so you know where you're targeting") */
    if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { el.style.opacity = '0'; return; }
    el.style.opacity = (XH.k * .95).toFixed(2); el.style.transform = `translate(${(v.x + 1) / 2 * innerWidth - 11}px, ${(1 - v.y) / 2 * innerHeight - 11}px) scale(1.15)`; return; }
  if (XS.els) { let L = '50%', Tp = '50%'; if (TPS.on && gun && airLevelOn()) { const e = rfEye(), d = airLevelDir(new THREE.Vector3()), q = e.clone().addScaledVector(d, Math.max(4, Math.min(60, rayHitD(e, d, 60)))).project(camera); if (q.z < 1) { L = ((q.x + 1) / 2 * innerWidth).toFixed(1) + 'px'; Tp = ((1 - q.y) / 2 * innerHeight).toFixed(1) + 'px'; } } if (XS.els.box.style.left !== L) { XS.els.box.style.left = L; XS.els.box.style.top = Tp; } }   /* (AIR SHOT: LEVEL) the pad's crosshair where its level air shot goes */
  xsDraw(dt, TPS.on ? XH.k : 0); if (TPS.on) { if (el.style.opacity !== '0') el.style.opacity = '0'; return; }
  let x = innerWidth / 2, y = innerHeight / 2;
  { if (XH.n++ % 3 === 0) { const up = gravUp(P.pos, new THREE.Vector3()), fw = gravDir(new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)));
      const from = P.pos.clone().addScaledVector(up, MUZ.up), dir = fw.clone(); XH.tgt = null; try { gravLocalDo(() => aimY(from, dir)); } catch (e) {}
      XH.pt.copy(XH.tgt || from.addScaledVector(dir, 12)); }
    const v = XH.pt.clone().project(camera); if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) { el.style.opacity = '0'; return; }
    x = (v.x + 1) / 2 * innerWidth; y = (1 - v.y) / 2 * innerHeight; }
  el.style.opacity = (XH.k * .9).toFixed(2); el.style.transform = `translate(${x - 11}px, ${y - 11}px) scale(${ADS.k > .5 ? .7 : XH.tgt && !TPS.on ? .85 : 1})`; }
// (build 743, his: "flying above some enemies trying to shoot down at them ... I think I clipped it once or twice in 30 seconds of trying. Almost useless")
// THE DOWN-SHOT ASSIST: a magnet, not a lock. A target from the aim registry (aimCands: enemies first, then objectives, barrels) inside DSA.cone of her
// straight-down line, or within DSA.r m of where that line lands, in view from the muzzle -- the nearest to the line wins, tier first. Its aim point is
// LED by its velocity x the bullet's travel time (wasps, flyers, crawlers), and the shot is bent toward it by DOWN ASSIST % (the rest stays her own
// line, so her drift still steers); the down reticle drifts the same way. DOWN-SHOT ASSIST: ON / OFF + DOWN ASSIST % on PLAYER & MOVES.
const DSA = { on: true, k: .75, ks: [.25, .5, .75, 1], cone: 9 * Math.PI / 180, r: 2.5, n: 0, tgt: null, pt: new THREE.Vector3() };
try { if (localStorage.getItem('santa.dsa') === '0') DSA.on = false; const v = parseFloat(localStorage.getItem('santa.dsak')); if (DSA.ks.includes(v)) DSA.k = v; } catch (e) {}
function dsPick(from, down, speed) { /* world: from (the muzzle), down (unit): the led aim point or null */
  let best = null, bs = Infinity;
  for (const C of aimCands()) { const p = C.pt(), rel = _v.subVectors(p, from), along = rel.dot(down); if (along < 1) continue;
    const lat = rel.addScaledVector(down, -along).length(), ang = Math.atan2(lat, along); if (ang > DSA.cone && lat > DSA.r) continue;
    const sc = C.tier * 1e3 + ang; if (sc >= bs || !losClearR(from, p, C.r)) continue;
    const v = C.ref && C.ref.vel && C.ref.vel.isVector3 ? C.ref.vel : null, t = p.distanceTo(from) / (speed || 70);
    bs = sc; best = v ? p.addScaledVector(v, t) : p; }
  return best; }
function dsAssist(muzzle, dir, GN) { DSA.n++; if (!DSA.on) return dir; const from = muzzle, down = gravDir(new THREE.Vector3(0, -1, 0)).normalize();
  const p = dsPick(from, down, GN && GN.speed); DSA.tgt = p; if (!p) return dir; const to = p.clone().sub(from).normalize();
  return dir.clone().lerp(to, DSA.k).normalize(); }
// the DOWN SHOT's target: straight down her up axis (the shot's own line, 10 fire: gravDir(0, -1, 0)) to the first solid thing or enemy under her.
// There is no lock on the down shot: it is the point it will hit.
const _xhd = new THREE.Vector3(), _xhu = new THREE.Vector3();
function xhDown(P) { const up = gravUp(P.pos, _xhu), from = _xhd.copy(P.pos).addScaledVector(up, .9); let t = rayHitD(from, up.clone().negate(), 80);
  for (const G of golems) { if (!G.alive) continue; const c = G.c || G.pos, o = _v.subVectors(c, from), along = -o.dot(up), lat = o.addScaledVector(up, along).length();
    if (along > 0 && lat < (G.r || .6) && along < t) t = Math.max(.3, along - (G.c ? .5 : (G.h || 1.6))); /* its top (a golem's pos is its feet; a centipede segment's is its centre) */ }
  const pt = from.clone().addScaledVector(up, -(isFinite(t) ? t : 30));
  if (DSA.on) { const q = dsPick(from, up.clone().negate(), 70); if (q) pt.lerp(q, DSA.k * .6); } /* (build 743) the reticle drifts toward the down-shot assist's pick */
  return pt; }
// (build 677, his: "if you press and hold the grenade button while you're in the air, the camera goes up and your little crosshair goes down [like the
// down shot], and then you release ... TAPPING = a quick drop, press-and-hold = you aim below") THE AIR GRENADE, airborne on the flat world only
// (the ground, the cube: as before). TAP = the quick drop (06 gbDrop, unchanged). HOLD (AIRNADE.hold s, or a drag on the touch button) = the DROP AIM:
// the camera tips down through the down-shot cam's own ease (P.dropBend -> 10 dsCamPre, one writer), the crosshair + a landing RING sit at the
// grenade's PREDICTED landing point -- its real flight (the drop's velocity, NADE_G, solidAt) to the first solid / enemy; the touch button's drag or the
// right stick moves it up to AIRNADE.R m around below her; RELEASE = it drops on that arc (gbDrop's own velocity + the sideways speed that lands it
// there). AIR GRENADE: DROP / THROW (the old aimed throw) on PLAYER & MOVES. Grenade physics untouched.
const AIRNADE = { hov: true, mode: 'DROP', hold: .18, R: 3.2, on: false, btn: null, t0: 0, sx: 0, sy: 0, off: new THREE.Vector2(), land: new THREE.Vector3(), dv: new THREE.Vector3(), ok: false, ring: null };
try { if (localStorage.getItem('santa.airnade') === 'THROW') AIRNADE.mode = 'THROW'; if (localStorage.getItem('santa.airbombhov') === '0') AIRNADE.hov = false; } catch (e) {}
// (build 715, his: "if you're in the air and press and HOLD the bomb button, she should use her jet feet the same way as when she's shooting, so we can actually
// place the bomb") while the DROP AIM is on she rides her JET FEET exactly as when shooting: no jetpack fuel = the SHOOTING HANG (10's want: gravity eased
// out, a slow sink, the boots' flames + hiss); with jetpack fuel = the jet-shoot HOVER (10 jetHov: fall eased to 0, none burnt); the stick still drifts her until release / landing; a tap never reaches the aim, so no
// hover. AIR BOMB HOVER: ON / OFF on PLAYER & MOVES.
function airNadeHang() { const P = player; return AIRNADE.hov && (AIRNADE.on || airArcHeld()) && !P.grounded && !P.kd && P.rollT <= 0; } /* (09c) + the ARC+DOWN air aim */ /* no jetpack: the SHOOTING HANG on her jet feet (10's want: gravity eased out, a slow sink, the boots) */
function airNadeHov() { return airNadeHang() && JET.fuel > 0; } /* with jetpack fuel: the jet-shoot HOVER (fall stopped, none burnt) */
function airNadeOK() { return AIRNADE.mode === 'DROP' && !player.grounded && GF.kind === 'flat' && !selecting && !!model && !player.kd; }
function airNadeDown(btn) { AIRNADE.btn = btn; AIRNADE.t0 = performance.now(); }                       /* pad / key: pressed in the air */
function airNadeUp() { const A = AIRNADE; A.btn = null; if (A.on) airNadeRelease(); else if (A.arc) { A.arc = false; airArcRelease(); QN.held = false; quickNade(); } else gbDrop(); } /* (09c) the ARC+DOWN air aim throws along its arc */  /* released: aimed, or a tap */
function airNadeAim() { const A = AIRNADE; if (A.on) return; A.on = true; A.off.set(0, 0); sfxSet('ui', .35, .8, .9); }
function airNadeRelease() { const A = AIRNADE; if (!A.on) return; A.on = false; player.dropBend = 0; if (nadeCd > 0 || player.grounded) { if (A.ring) A.ring.visible = false; return; }
  const P = player; airNadeLand(); nadeCd = .45;
  adRelease(false, st => { const s0 = new THREE.Vector3(P.pos.x, P.pos.y + .35, P.pos.z), s = st ? st.clone() : s0, T = Math.max(.15, A.tF || .5); /* (09c AIR DROP POSE) from her HAND, the sideways speed trimmed so it still lands on the ring */
  throwGrenade(s, new THREE.Vector3(P.vel.x * .25 + A.dv.x - (s.x - s0.x) / T, GBTN.dropV, P.vel.z * .25 + A.dv.z - (s.z - s0.z) / T), CHARGES.shift() || null);
  grenades.at(-1).fuse = Math.max(GBTN.dropFuse, A.tF + .25); grenades.at(-1).drop = true; cookApply(grenades.at(-1), false); /* (09c) a COOKED drop bursts on its read */ nadeHud(); sfxWhoosh(); }); if (A.ring) A.ring.visible = false; }
const _anP = new THREE.Vector3(), _anV = new THREE.Vector3();
function airNadeSim(dvx, dvz) { /* the grenade's own flight from the drop: NADE_G, solidAt, enemies -> landing point + time */
  const P = player; _anP.set(P.pos.x, P.pos.y + .35, P.pos.z); _anV.set(P.vel.x * .25 + dvx, GBTN.dropV, P.vel.z * .25 + dvz); let t = 0;
  for (; t < 4; t += .02) { _anV.y -= NADE_G * .02; _anP.addScaledVector(_anV, .02);
    if (solidAt(_anP) || _anP.y <= groundUnder(_anP.x, _anP.z, _anP.y + .5)) break;
    let hit = false; for (const G of golems) if (G.alive && _anP.distanceTo(G.c || _v.copy(G.pos).setY(G.pos.y + (G.h || 1.6) * .5)) < (G.r || .6) + .2) { hit = true; break; } if (hit) break; }
  return t; }
function airNadeLand() { const A = AIRNADE; const t0 = airNadeSim(0, 0), base = _anP.clone();
  const fx = Math.sin(camYaw), fz = Math.cos(camYaw), ox = A.off.x * fz + A.off.y * fx, oz = -A.off.x * fx + A.off.y * fz; /* off: x = camera right, y = camera forward (m) */
  const T = Math.max(.15, t0); A.dv.set(ox / T, 0, oz / T); A.tF = airNadeSim(A.dv.x, A.dv.z); A.land.copy(_anP); if (!isFinite(A.land.x)) A.land.copy(base); }
function airNadeTick(dt) { const A = AIRNADE, P = player, now = performance.now();
  if (A.btn && !A.on && !A.arc && now - A.t0 > A.hold * 1000) { if (airNadeOK()) { if (AIRG.mode === 'ARC+DOWN') { A.arc = true; QN.held = true; } else airNadeAim(); } else A.btn = null; } /* (09c) ARC+DOWN: the held pad / key opens the throw arc (the crosshair's point) */
  if (typeof gb !== 'undefined' && gb && !gb.stick && !gb.air && !A.on && airNadeOK() && now - gb.t0 > A.hold * 1000) { if (AIRG.mode === 'ARC+DOWN') gbOpen(); else { gb.air = true; airNadeAim(); } }
  if (A.on && (P.grounded || selecting)) { A.on = false; A.btn = null; if (typeof gb !== 'undefined' && gb) gb.air = false; } /* landed while aiming: back to normal */
  P.dropBend = damp(P.dropBend || 0, A.on ? -1.1 : typeof AIRG !== 'undefined' && airArcHeld() ? -1.1 * AIRG.cu : 0, 10, dt); /* (09c ARC+DOWN) tips over by how far the arc is pulled in */ /* the full down-shot tip (DSCAM.max): the landing ring well in view */
  if (!A.ring) { A.ring = new THREE.Mesh(fbRingGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 2.6), toneMapped: false, transparent: true, opacity: .85, depthWrite: false })); A.ring.renderOrder = 2; A.ring.visible = false; scene.add(A.ring); }
  if (!A.on) { A.ring.visible = false; return; }
  // the nudge: touch = the button's drag, pad = the right stick (camera right / forward), eased
  let nx = 0, ny = 0; if (typeof gb !== 'undefined' && gb && gb.air) { nx = gb.kx / GBTN.R; ny = -gb.ky / GBTN.R; } else if (A.btn === 'pad') { nx = A.sx; ny = -A.sy; }
  const L = Math.hypot(nx, ny); if (L > 1) { nx /= L; ny /= L; }
  A.off.x += (nx * A.R - A.off.x) * (1 - Math.exp(-dt * 10)); A.off.y += (ny * A.R - A.off.y) * (1 - Math.exp(-dt * 10));
  airNadeLand(); A.ring.visible = true; A.ring.position.copy(A.land); A.ring.position.y += .06; A.ring.scale.setScalar(3 * (.9 + .1 * Math.sin(clock * 9))); /* the blast radius (3 m) */ }
setTimeout(() => { const el = XH.el = document.createElement('div'); el.id = 'xh2';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22'><g stroke-linecap='round'><path d='M11 2v5M11 15v5M2 11h5M15 11h5' stroke='#061018' stroke-opacity='.75' stroke-width='3.4'/><path d='M11 2v5M11 15v5M2 11h5M15 11h5' stroke='#5ff3ff' stroke-width='1.4'/></g><circle cx='11' cy='11' r='1.1' fill='#5ff3ff' stroke='#061018' stroke-opacity='.6' stroke-width='.8'/></svg>`;
  Object.assign(el.style, { position: 'fixed', left: '0', top: '0', width: '22px', height: '22px', pointerEvents: 'none', zIndex: 4, opacity: '0', backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, willChange: 'transform, opacity' });
  document.body.appendChild(el); requestAnimationFrame(xhTick); if (window.JAX) window.JAX.XH = XH;
  const b = document.createElement('button'); const lbl = () => b.textContent = 'CROSSHAIR: ' + XH.mode; lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); XH.mode = { SHOOTING: 'ALWAYS', ALWAYS: 'OFF', OFF: 'SHOOTING' }[XH.mode]; try { localStorage.setItem('santa.xhair', XH.mode); } catch (er) {} lbl(); });
  perfRow('PLAYER & MOVES', b); }, 0);
// (build 559, his: "on gamepad / desktop, a SMART CROSSHAIR: wide like Call of Duty, and when you hold L (aim) it NARROWS in. It already makes bullets more
// accurate, but add a subtle AUTO-AIM: if something is in your crosshair when you pull aim, the crosshair centres on it.") MOUSE / GAMEPAD (TPS) only;
// touch keeps its assist (aimPri + the touch crosshair above).
//  * THE SPREAD (XS.cur, radians) is REAL: each TPS shot leaves inside it (xsShot). Per gun a base, + moving, + in the air, + BLOOM (each shot opens it,
//    it closes back ~5/s); ADS scales it by ADS.spread as ADS.k eases in (~.15 s). The reticle's four ticks sit at that angle on screen (camera fov).
//  * AIM SNAP on ADS (pulling L / right mouse): an enemy inside the reticle's gap (else a barrel / prop: aimPri's order), in clear view, is eased to the
//    centre over ~.12 s (camYaw / TPS.pitch nudged by its screen offset; a centring, not a lock). GAMEPAD only, after it: STICKY -- look speed slowed
//    while the reticle is on it, plus slight tracking. Mouse: the snap only. AIM SNAP ON / OFF + STRENGTH (LOW / MED / HIGH) on PLAYER & MOVES.
const XS = { cur: .02, bloom: 0, base: { pistol: .02, dual: .028, rifle: .016, rifle_auto: .036, rpg: .016, homing: .024 }, kick: { pistol: .008, dual: .007, rifle: .016, rifle_auto: .005 },
  move: .022, air: .016, bloomMax: .035, ads0: false, snapT: 0, tgt: null, on: true, str: 'MED', K: { LOW: .55, MED: .8, HIGH: 1 }, padX: 0, padY: 0, els: null };
try { if (localStorage.getItem('santa.aimsnap') === 'OFF') XS.on = false; const v = localStorage.getItem('santa.aimsnapk'); if (XS.K[v]) XS.str = v; } catch (e) {}
function xsShot(dir) { const w = weapon(), r = XS.cur * Math.sqrt(Math.random()), a = Math.random() * 6.283; /* a uniform point in the cone */
  const s1 = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) < .9 ? _v.set(0, 1, 0) : _v.set(1, 0, 0)).normalize(), s2 = new THREE.Vector3().crossVectors(dir, s1);
  dir.addScaledVector(s1, Math.cos(a) * r).addScaledVector(s2, Math.sin(a) * r).normalize(); XS.bloom = Math.min(XS.bloomMax, XS.bloom + (XS.kick[w] || .006)); }
const xsGap = () => { const t = Math.tan(camera.fov * Math.PI / 360); return Math.tan(XS.cur) / t * innerHeight / 2; }; /* the spread as pixels from the centre */
function xsTick(dt, gun) { const P = player, w = weapon(); XS.bloom *= Math.exp(-dt * 5);
  const sp = Math.hypot(P.vel.x, P.vel.y, P.vel.z), want = ((XS.base[w] ?? .012) + XS.move * clamp(sp / 7, 0, 1) + (P.grounded ? 0 : XS.air) + XS.bloom) * (1 - (1 - ADS.spread) * ADS.k);
  XS.cur += (want - XS.cur) * (1 - Math.exp(-dt * 18));
  // AIM SNAP: the press of ADS
  const pad = TPS.pad && !TPS.lock, ads = TPS.on && ADS.on && gun;
  if (ads && !XS.ads0 && XS.on) { XS.tgt = xsPick(Math.max(xsGap(), 16)); XS.snapT = XS.tgt ? .3 : 0; /* eased in ~.12 s, held through the ADS zoom */ }
  if (!ads) XS.tgt = null; XS.ads0 = ads;
  let sticky = false;
  if (XS.tgt && XS.on) { const T = XS.tgt; if (aimGone(T.C)) XS.tgt = null; else {
    const p = T.p(), v = p.clone().project(camera), K = XS.K[XS.str]; if (v.z > 1) { XS.tgt = null; } else {
      const ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * camera.aspect, ex = Math.atan(v.x * tx), ey = Math.atan(v.y * ty), px = Math.hypot(v.x * innerWidth / 2, v.y * innerHeight / 2);
      let k = 0; if (XS.snapT > 0) { XS.snapT -= dt; k = (1 - Math.exp(-dt / .035)) * K; } /* the snap: ~.12 s */
      else if (pad && px < Math.max(xsGap() * 1.6, 22)) { k = (1 - Math.exp(-dt * 3.5)) * K; sticky = true; } /* gamepad: slight tracking while on it */
      else if (!pad) XS.tgt = null; /* mouse: the snap only */
      if (k) { camYaw -= ex * k; TPS.pitch = clamp(TPS.pitch - ey * k, -.55, 1.15); } } } }
  // STICKY (gamepad): slower look while on target
  if (!XS.padX) { XS.padX = TPS.padX; XS.padY = TPS.padY; }
  const sk = sticky ? 1 - .45 * XS.K[XS.str] : 1; TPS.padX = XS.padX * sk; TPS.padY = XS.padY * sk; }
function xsPick(gapPx) { /* the registry in its tier order, on screen: inside the gap, in clear view from her muzzle, the most centred */
  const eye = player.pos.clone().addScaledVector(GF.kind === 'flat' ? _v.set(0, 1, 0) : gravUp(player.pos, _v), MUZ.up); /* line of sight from her muzzle, not the camera (it sits back among the set) */
  let best = null, bs = Infinity;
  for (const C of aimCands()) { const p = C.pt(), d = p.distanceTo(camera.position); if (d > PISTOL.assistR) continue; const v = p.clone().project(camera); if (v.z > 1) continue;
    const px = Math.hypot(v.x * innerWidth / 2, v.y * innerHeight / 2); if (px > gapPx) continue; const sc = C.tier * 1e4 + px;
    if (sc < bs && losClearR(eye, p, C.r)) { bs = sc; best = { t: C.tier, C, p: C.pt }; } }
  return best; }
function xsDraw(dt, k) { if (!XS.els) { const box = document.createElement('div'); Object.assign(box.style, { position: 'fixed', left: '50%', top: '50%', width: '0', height: '0', pointerEvents: 'none', zIndex: 4, opacity: '0' });
    const tick = (w, h) => { const t = document.createElement('div'); Object.assign(t.style, { position: 'absolute', width: w + 'px', height: h + 'px', marginLeft: -w / 2 + 'px', marginTop: -h / 2 + 'px', background: '#5ff3ff', borderRadius: '1px', boxShadow: '0 0 0 1px rgba(6,16,24,.75)' }); box.appendChild(t); return t; };
    XS.els = { box, t: [tick(2, 7), tick(2, 7), tick(7, 2), tick(7, 2)], dot: tick(2, 2) }; document.body.appendChild(box); }
  const E = XS.els; E.box.style.opacity = (k * .9).toFixed(2); if (k < .01) return;
  const g = Math.max(3, xsGap()) + 3.5, on = XS.tgt ? 1 : 0;
  E.t[0].style.transform = `translate(0, ${-g}px)`; E.t[1].style.transform = `translate(0, ${g}px)`; E.t[2].style.transform = `translate(${-g}px, 0)`; E.t[3].style.transform = `translate(${g}px, 0)`;
  const c = on ? '#ffffff' : '#5ff3ff'; for (const t of E.t) if (t.style.background !== c) t.style.background = c; }
setTimeout(() => { const mk = (lbl, click) => { const b = document.createElement('button'); b.textContent = lbl(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); click(); b.textContent = lbl(); }); perfRow('PLAYER & MOVES', b); };
  mk(() => 'AIM SNAP: ' + (XS.on ? 'ON' : 'OFF'), () => { XS.on = !XS.on; try { localStorage.setItem('santa.aimsnap', XS.on ? 'ON' : 'OFF'); } catch (e) {} });
  mk(() => 'AIM SNAP STRENGTH: ' + XS.str, () => { XS.str = { LOW: 'MED', MED: 'HIGH', HIGH: 'LOW' }[XS.str]; try { localStorage.setItem('santa.aimsnapk', XS.str); } catch (e) {} });
  mk(() => 'DOWN-SHOT ASSIST: ' + (DSA.on ? 'ON' : 'OFF'), () => { DSA.on = !DSA.on; try { localStorage.setItem('santa.dsa', DSA.on ? '1' : '0'); } catch (e) {} });
  mk(() => 'DOWN ASSIST ' + Math.round(DSA.k * 100) + '%', () => { DSA.k = DSA.ks[(DSA.ks.indexOf(DSA.k) + 1) % DSA.ks.length]; try { localStorage.setItem('santa.dsak', String(DSA.k)); } catch (e) {} });
  mk(() => 'AIM TARGETS: ' + (AIMT.mode === 'ALL' ? 'ALL' : 'ENEMIES ONLY'), () => { AIMT.mode = AIMT.mode === 'ALL' ? 'ENEMIES' : 'ALL'; try { localStorage.setItem('santa.aimtgt', AIMT.mode); } catch (e) {} });
  mk(() => 'AIR BOMB HOVER: ' + (AIRNADE.hov ? 'ON' : 'OFF'), () => { AIRNADE.hov = !AIRNADE.hov; try { localStorage.setItem('santa.airbombhov', AIRNADE.hov ? '1' : '0'); } catch (e) {} });
  mk(() => 'AIR GRENADE: ' + AIRNADE.mode, () => { AIRNADE.mode = AIRNADE.mode === 'DROP' ? 'THROW' : 'DROP'; try { localStorage.setItem('santa.airnade', AIRNADE.mode); } catch (e) {} });
  if (window.JAX) { window.JAX.XS = XS; window.JAX.ADS = ADS; window.JAX.HOL = HOL; window.JAX.xsPick = xsPick; window.JAX.relOn = relOn; window.JAX.aimProbe = () => { const P = player, dir = gravDir(new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw))), m = GF.kind === 'flat' ? new THREE.Vector3(P.pos.x, P.pos.y + MUZ.up, P.pos.z) : P.pos.clone().addScaledVector(gravUp(P.pos, new THREE.Vector3()), MUZ.up); /* (cube) her muzzle height along HER up (the world +y put it inside the cube under the bottom face) */ aimY(m, dir); return { dir: [+dir.x.toFixed(2), +dir.y.toFixed(2), +dir.z.toFixed(2)], pitchDeg: +(Math.asin(clamp(dir.y, -1, 1)) * 57.3).toFixed(1), tgt: XH.tgt ? XH.tgt.toArray().map(v => +v.toFixed(2)) : null, tier: XH.tgtC ? XH.tgtC.name : (XH.tgt ? 'brick' : null), grounded: P.grounded, downT: P.downT }; }; window.JAX.hConeOK = p => hConeOK(p); window.JAX.relShotT = (d, g, m) => relShot(d, g, m); window.JAX.GUNS = GUNS; window.JAX.worldGun = (g, p) => worldGun(g, p); window.JAX.LOAD = LOAD; window.JAX.gunCatch = D => gunCatch(D); window.JAX.AIRNADE = AIRNADE; window.JAX.aimCands = aimCands; window.JAX.AIMT = AIMT; window.JAX.DSA = DSA; } }, 0);
let pisHome = null;
// DUAL PISTOLS (build 189, his: "double pistols... RT shoots the right one, LT the left; on mobile it alternates both"): no new poses -- each
// frame her LEFT ARM is set to the MIRROR of her right (shoulder -> hand, in her own model space: each bone's turn off its bind pose,
// reflected across her centre plane, on the left bone's bind pose), and the LEFT GUN is the right pistol REFLECTED across that plane (a
// negative-determinant matrix; three flips the winding itself). So the left hand matches the right exactly, whatever clip or pose plays.
const pistolL = new THREE.Group(); pistolL.matrixAutoUpdate = false; pistolL.visible = false; scene.add(pistolL);
const DUALARM = [['RightShoulder', 'LeftShoulder'], ['RightArm', 'LeftArm'], ['RightForeArm', 'LeftForeArm'], ['RightHand', 'LeftHand']];
const _mq = new THREE.Quaternion(), _mq2 = new THREE.Quaternion(), _mpq = new THREE.Quaternion(), _mR = new THREE.Matrix4();
// (his: "her double gun is really funky. Drive it with code: start with the idle where both arms are down, then bring the arms up so the
// elbows are slightly bent, mostly pointing forward with two arms"): with DUAL out the upper body plays the PLAIN idle / run (arms down, no
// one-handed pistol pose); while she aims / shoots, k eases 0..1 and the RIGHT arm is IK'd from its shoulder toward the crosshair's point,
// the hand reaching DUALPOSE.reach of the arm's length (elbow a little bent, out + down), and the hand turned so the barrel (wR's -X) runs
// at the point. The mirror below then gives the left arm + gun the same pose.
// THE GRIP (his, build 374: "she's not HOLDING it -- the gun was too far back in her right hand, going through her wrist ... now the LEFT gun is completely
// BACKWARDS ... the hand joints are kind of arbitrarily placed for the attachment, so different characters hold things differently"). For the DUAL pistols
// the weapon joint is not trusted: each gun is placed from ITS OWN hand's bones -- the hand's anatomical frame (x: wrist -> middle knuckle, the way the
// fingers point; across: index -> pinky knuckles) -- the gun's GRIP centre (measured from its mesh: the low part, gripLocal) sits at the PALM centre
// (between the wrist and the knuckles, a little into the palm the fingers curl to), the barrel along the fingers, the gun's top toward the index finger.
// No bone ROTATION is mirrored: the left gun is built the same way from the left hand. Per hero, a tuning offset in that hand frame (GRIP X / Y / Z / ROT on
// the perf panel, saved per hero) nudges it.
const GRIP = { on: true, palm: .5, palmIn: .014, gL: null, per: {}, B: {}, curl: { idx: [.55, .5, .35], fin: [1.25, 1.15, .9], rate: 14 }, w: { Right: 0, Left: 0 } };
try { Object.assign(GRIP.per, JSON.parse(localStorage.getItem('santa.grip2') || '{}')); } catch (e) {}
const gripTune = () => GRIP.per[charId] || (GRIP.per[charId] = { x: 0, y: 0, z: 0, rot: 0 });
function gripSave() { try { localStorage.setItem('santa.grip2', JSON.stringify(GRIP.per)); } catch (e) {} }
// THE STANDARD GRIP (his, build 378: "we need a STANDARD way to place the attach joints on every rig, so every time we rig a gun it just perfectly falls into
// place"). GUN side, once per gun model, in the gun's own frame (barrel -X, top +Y): `pos` the HANDLE's centre (measured on his pistol.glb: the part below
// the slide and behind the trigger guard -- x .011 .. .114, y -.077 .. -.014 -> its middle), `hw` the handle's half-thickness across. HAND side, any
// Mixamo-named rig, both hands, computed every frame: the PALM frame (gripFrame). ATTACH: the handle's centre goes half its thickness off the palm toward
// the palm's normal, the barrel along the fingers, the gun's top toward the index finger; the fingers then CURL round it (gripCurl). His weapon_root
// joints are not used for the pistols any more.
const GUNGRIP = { pistol: { pos: new THREE.Vector3(.062, -.046, 0), hw: .032 } };
function gripLocal() { return GUNGRIP.pistol.pos; }
function gripRig(rec) { GRIP.root = GRIP.root || {}; if (GRIP.root[charId] === rec.scene) return; GRIP.root[charId] = rec.scene; for (const k of Object.keys(GRIP.B)) if (k.startsWith(charId + 'Right') || k.startsWith(charId + 'Left')) delete GRIP.B[k]; for (const sd in (GRIP.S || {})) GRIP.S[sd].k = null; } /* (1127) the hand caches belong to ONE rig: a freed hero reloads with new bones -- the old ones held the gun on a detached hand */
function gripBones(side) { const rec = RECS[charId]; if (!rec) return null; gripRig(rec); const key = charId + side; if (GRIP.B[key] !== undefined) return GRIP.B[key];
  const f = n => { let r = null; rec.scene.traverse(o => { if (!r && o.isBone && o.name.endsWith(side + n)) r = o; }); return r; };
  const b = { hand: f('Hand'), m1: f('HandMiddle1'), m3: f('HandMiddle3'), i1: f('HandIndex1'), i3: f('HandIndex3') || f('HandIndex2'), k1: f('HandPinky1') || f('HandRing1'), th: f('HandThumb2') || f('HandThumb1') };
  /* a MITTEN rig (the CYANIDE SUIT: only an index finger + a thumb): the frame comes from the index finger + the thumb (gripFrame) */
  return GRIP.B[key] = b.hand && b.i1 && (b.m1 && b.k1 || b.th) ? b : null; }
const _gH = new THREE.Vector3(), _gM = new THREE.Vector3(), _gI = new THREE.Vector3(), _gK = new THREE.Vector3(), _g3 = new THREE.Vector3(), _gX = new THREE.Vector3(), _gUp = new THREE.Vector3(), _gZ = new THREE.Vector3(), _gMat = new THREE.Matrix4();
// (his, build 399: "the gun in her RIGHT hand POPS from right side up to upside down ... NEITHER gun respects the rotation of her hands or arms"): the palm
// frame was re-derived from the animated bones every frame, and a sign choice flipped. Now it is built ONCE per rig + hand from the BIND pose (the
// skeleton's own bind matrices: palms down = the bind's hips -> head 'up' reversed), stored in the HAND BONE'S LOCAL space, and carried by the bone
// every frame: the gun is rigidly attached to her hand, turning exactly as her hand / wrist / arm turn.
function gripBind(side) { const b = gripBones(side), rec = RECS[charId]; if (!b || !rec) return null; const key = charId + side + 'L'; if (GRIP.B[key] !== undefined) return GRIP.B[key];
  let sk = null; rec.scene.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton.bones.includes(b.hand)) sk = o.skeleton; }); if (!sk) return GRIP.B[key] = null;
  const BW = bone => { const i = sk.bones.indexOf(bone); return i < 0 ? null : sk.boneInverses[i].clone().invert(); }; /* a bone's bind world matrix */
  const P = m => new THREE.Vector3().setFromMatrixPosition(m), hm = BW(b.hand); if (!hm) return GRIP.B[key] = null;
  let hips = null, head = null; rec.scene.traverse(o => { if (o.isBone && !hips && /Hips$/.test(o.name)) hips = o; if (o.isBone && !head && /Head$/.test(o.name)) head = o; });
  const hp = BW(hips), hd = BW(head), upB = hp && hd ? P(hd).sub(P(hp)).normalize() : new THREE.Vector3(0, 1, 0);
  const H = P(hm), K = b.m1 && BW(b.m1) ? P(BW(b.m1)) : P(BW(b.i1)), x = K.clone().sub(H).normalize();
  const n = upB.clone().negate(); n.addScaledVector(x, -n.dot(x)).normalize(); /* the T-pose: palms DOWN */
  const thm = b.th && BW(b.th), th = thm ? P(thm).sub(H) : b.k1 && BW(b.k1) ? P(BW(b.i1)).sub(P(BW(b.k1))) : new THREE.Vector3(0, 0, 1);
  const up = new THREE.Vector3().crossVectors(n, x).normalize(); if (up.dot(th) < 0) up.negate(); /* the gun's top: toward the thumb */
  const palm = H.clone().lerp(K, GRIP.palm).addScaledVector(n, GRIP.palmIn);
  const inv = hm.clone().invert(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), tp = new THREE.Vector3(); hm.decompose(tp, q, sc); const qi = q.clone().invert();
  return GRIP.B[key] = { palm: palm.applyMatrix4(inv), x: x.applyQuaternion(qi), up: up.applyQuaternion(qi), n: n.applyQuaternion(qi) }; }
function gripFrame(side) { const b = gripBones(side), L = gripBind(side); if (!b || !L) return null; b.hand.updateWorldMatrix(true, false); b.hand.getWorldQuaternion(_wq);
  const x = L.x.clone().applyQuaternion(_wq), up = L.up.clone().applyQuaternion(_wq), n = L.n.clone().applyQuaternion(_wq), z = new THREE.Vector3().crossVectors(x.clone().negate(), up).normalize();
  return { x, up, z, n, palm: b.hand.localToWorld(L.palm.clone()) }; }
const gripJoint = side => { const rec = RECS[charId]; return rec ? (side === 'Right' ? rec.wR : rec.wL) : null; };
const _gjP = new THREE.Vector3(), _gjQ = new THREE.Quaternion(), _gjS = new THREE.Vector3(), _gjO = new THREE.Vector3(1, 1, 1);
function gripBarrel(side, out) { if (gmStd()) { const j = gripJoint(side); if (!j) return null; j.updateWorldMatrix(true, false); j.getWorldQuaternion(_gjQ); return out.copy(gunBarJ('pistol')).applyQuaternion(_gjQ); } /* (STANDARD) the pistol's barrel as mounted */
  const F = gripFrame(side); if (!F) return null; const t = gripTune(); return out.copy(F.x).applyAxisAngle(F.z, t.rot); }
function gripWorld(side, outM) { if (gmStd()) { const j = gripJoint(side); if (!j) return null; j.updateWorldMatrix(true, false); j.matrixWorld.decompose(_gjP, _gjQ, _gjS); outM.compose(_gjP, _gjQ, _gjO); const gm = typeof geJointM === 'function' && geJointM(); if (gm) outM.multiply(gm); return outM.multiply(gunMountP()); } /* (09i GRIP EDITOR) nudged on the joint */ /* (GUN MOUNT STANDARD) the pistol's handle line on the fist axis */
  const F = gripFrame(side), g = gripLocal(); if (!F || !g) return null; const t = gripTune(), sW = handBone() ? handBone().getWorldScale(_gH).x : 1;
  _gMat.makeBasis(F.x.clone().negate(), F.up, F.z); const q = new THREE.Quaternion().setFromRotationMatrix(_gMat).multiply(new THREE.Quaternion().setFromAxisAngle(_flA.z, t.rot));
  const pos = F.palm.clone().addScaledVector(F.n, GUNGRIP.pistol.hw * sW).addScaledVector(F.x, t.x).addScaledVector(F.up, t.y).addScaledVector(F.n, t.z).sub(g.clone().multiplyScalar(sW).applyQuaternion(q)); /* the handle's centre: half its thickness off the palm */
  outM.compose(pos, q, new THREE.Vector3(sW, sW, sW)); return typeof geGripM === 'function' ? geGripM(side, F, outM) : outM; } /* (09i GRIP EDITOR) the gun nudged in the palm */
const _gW = new THREE.Matrix4(), _gL = new THREE.Matrix4();
// (debug, JAX.gunMountStat) per held gun: its handle root's distance off the hand's fist axis (cm), how far along it (cm), the roll error (deg: the barrel
// made perpendicular to the axis vs the knuckles' forward) and the handle line's tilt off the axis (deg) -- the standard's measurement, either mode
function gunMountStat() { const rec = RECS[charId]; if (!rec || !rec.wStd) return null; const out = {}; model.updateMatrixWorld(true);
  const objs = [['pistol', pistol, 'Right'], ['dual_L', pistolL, 'Left'], ['long', longGun, 'Right'], ['rpg', launcher, 'Right']]; if (selecting && typeof TGA !== 'undefined' && TGA.gun) objs.push(['title', TGA.gun, TGA.side]);
  for (const [k, o, side] of objs) { if (!o.visible) continue; let g = null; o.traverse(c => { if (g || !c.userData.gunFile || !GUNPTS[c.userData.gunFile]) return; for (let v = c; v && v !== o; v = v.parent) if (!v.visible) return; g = c; }); if (!g) continue;
    const S = rec.wStd[side]; if (!S) continue; g.updateWorldMatrix(true, false); S.hand.updateWorldMatrix(true, false); const G = GUNPTS[g.userData.gunFile];
    const h0 = G.h0v.clone().applyMatrix4(g.matrixWorld), h1 = G.h1v.clone().applyMatrix4(g.matrixWorld), bar = G.barv.clone().transformDirection(g.matrixWorld);
    const root = S.pos.clone().applyMatrix4(S.hand.matrixWorld), jq = S.hand.getWorldQuaternion(new THREE.Quaternion()).multiply(S.q), A = new THREE.Vector3(0, -1, 0).applyQuaternion(jq), F = new THREE.Vector3(-1, 0, 0).applyQuaternion(jq);
    const d = h0.clone().sub(root), al = d.dot(A), off = d.addScaledVector(A, -al).length(), ha = h1.sub(h0).normalize(), bp = bar.clone().addScaledVector(A, -bar.dot(A)).normalize();
    out[k] = { gun: g.userData.gunFile, off: +(off * 100).toFixed(2), along: +(al * 100).toFixed(2), roll: +(Math.acos(clamp(bp.dot(F), -1, 1)) * 57.3).toFixed(1), tilt: +(Math.acos(clamp(Math.abs(ha.dot(A)), -1, 1)) * 57.3).toFixed(1) }; }
  out.mode = GUNMOUNT.mode; return out; }
const gripDual = () => GRIP.on && weapon() === 'dual';
const gripPis = () => GRIP.on && isPis(); /* the single pistol too */
// THE FIST -> FINGER GRIP (his, 864: "turn it on" -- every hero's fingers close round a held gun / saber handle, in game AND on the title gun). Per hand: the
// nearest visible held thing (pistol, left pistol, long gun, launcher, saber, the title gun) within reach of the PALM (09 gripFrame); each finger chain (and
// the thumb) is turned about its own knuckle axis toward the palm normal until its pads touch the gun's triangles (signed distance <= a pad radius, ~9 % of
// the hand), the index finger less (it lies along the trigger guard where the rig allows). The solve runs on the gun's own triangles near the palm, and only
// again when the gun moves in the hand (> 1 cm / 6 deg) or every .5 s; each frame just turns the bones by the solved amounts, blended in / out (GRIP.rate)
// when a gun is taken / let go. A finger that touches nothing rests half closed. Perf LOOK: FINGER GRIP ON / OFF (santa.fgrip). GRIP.stat (debug): per hand
// the held thing and each finger's pad distance off the surface (cm, < 0 = into it) and whether it touched.
GRIP.fing = (() => { try { return localStorage.getItem('santa.fgrip') !== '0'; } catch (e) { return true; } })(); GRIP.rate = 14; GRIP.S = {}; GRIP.stat = {};
GRIP.ch = { Index: [.8, .7, .5], Middle: [1, 1, .8], Ring: [1, 1, .8], Pinky: [1, 1, .8], Thumb: [.5, .6, .5] }; GRIP.wMax = { Index: 1.3, Thumb: 1.2, def: 1.5 }; GRIP.rest = .55; GRIP.open = .6; GRIP.openMax = 1.4; GRIP.wrap = 1.4; GRIP.pen = .004;
const _fgA = new THREE.Vector3(), _fgB = new THREE.Vector3(), _fgC = new THREE.Vector3(), _fgP = new THREE.Vector3(), _fgO = new THREE.Vector3(), _fgN = new THREE.Vector3(), _fgM = new THREE.Matrix4(), _fgQ = new THREE.Quaternion(), _fgQ2 = new THREE.Quaternion();
function fgChains(side) { const rec = RECS[charId], key = charId + side + 'FG'; if (rec) gripRig(rec); if (GRIP.B[key]) return GRIP.B[key]; const L = [];
  for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) { const ch = []; for (let j = 1; j <= 4; j++) { let r = null; rec.scene.traverse(o => { if (!r && o.isBone && o.name.endsWith(side + 'Hand' + f + j)) r = o; }); if (r) ch.push(r); else break; }
    if (ch.length >= 2 && !(f === 'Thumb' && (CHARS_ALL.find(c => c.id === charId) || {}).fgNoThumb)) L.push({ f, ch: ch.slice(0, 3), end: ch[3] || null }); } return GRIP.B[key] = L; } /* fgNoThumb (NEW HERO): his thumb's opening axis cannot clear the gun (1.9-3.9 cm in) -- the clip's thumb is left as it was */
function fgHeld(side) { const out = []; const add = (g, nm) => { if (g && g.visible && g.parent) out.push([g, nm]); };
  if (side === 'Right') { if (pisHome && pisHome === handBone()) add(pistol, 'pistol'); add(longGun, 'long'); add(launcher, 'rpg'); } else if (gripDual()) add(pistolL, 'pistolL'); /* a pistol in its thigh mount is not held */
  if (selecting && typeof TGA !== 'undefined' && TGA.gun && TGA.side === side) add(TGA.gun, 'title'); if (SABERM.root) add(SABERM.root, 'saber'); if (ARMS.root && ARMS.k > .3) add(ARMS.root, 'blade'); return out; }
// the held thing's triangles near the palm (world), or null when none is within reach
function fgTris(g, palm, R) { const T = []; g.updateWorldMatrix(true, true); g.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || !o.visible || !o.geometry || !o.geometry.attributes.position) return; let v = o; while (v && v !== g) { if (!v.visible) return; v = v.parent; }
    const G = o.geometry; if (!G.boundingSphere) G.computeBoundingSphere(); _fgA.copy(G.boundingSphere.center).applyMatrix4(o.matrixWorld); const sc = o.matrixWorld.getMaxScaleOnAxis(); if (_fgA.distanceTo(palm) > G.boundingSphere.radius * sc + R) return;
    const P = G.attributes.position, I = G.index ? G.index.array : null, n = I ? I.length : P.count, W = o.matrixWorld, R2 = R * R;
    for (let t = 0; t < n; t += 3) { const i0 = I ? I[t] : t, i1 = I ? I[t + 1] : t + 1, i2 = I ? I[t + 2] : t + 2; const A = new THREE.Vector3().fromBufferAttribute(P, i0).applyMatrix4(W), B = new THREE.Vector3().fromBufferAttribute(P, i1).applyMatrix4(W), C = new THREE.Vector3().fromBufferAttribute(P, i2).applyMatrix4(W);
      if (A.distanceToSquared(palm) > R2 && B.distanceToSquared(palm) > R2 && C.distanceToSquared(palm) > R2) continue; const N = B.clone().sub(A).cross(C.clone().sub(A)); if (N.lengthSq() < 1e-14) continue; T.push([A, B, C, N.normalize()]); } });
  return T.length ? T : null; }
function fgCpt(p, a, b, c, o) { const ab = _fgB.subVectors(b, a), ac = _fgC.subVectors(c, a), ap = _fgP.subVectors(p, a), d1 = ab.dot(ap), d2 = ac.dot(ap); if (d1 <= 0 && d2 <= 0) return o.copy(a);
  const bp = p.clone().sub(b), d3 = ab.dot(bp), d4 = ac.dot(bp); if (d3 >= 0 && d4 <= d3) return o.copy(b); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return o.copy(a).addScaledVector(ab, d1 / (d1 - d3));
  const cp = p.clone().sub(c), d5 = ab.dot(cp), d6 = ac.dot(cp); if (d6 >= 0 && d5 <= d6) return o.copy(c); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return o.copy(a).addScaledVector(ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) return o.copy(b).addScaledVector(c.clone().sub(b), (d4 - d3) / ((d4 - d3) + (d5 - d6)));
  const den = 1 / (va + vb + vc); return o.copy(a).addScaledVector(ab, vb * den).addScaledVector(ac, vc * den); }
function fgSD(p, T) { let best = 1e9, s = 1e9; for (const [A, B, C, N] of T) { fgCpt(p, A, B, C, _fgO); const d = p.distanceToSquared(_fgO); if (d < best) { best = d; s = Math.sqrt(d) * (_fgN.subVectors(p, _fgO).dot(N) < 0 ? -1 : 1); } } return s; }
// a chain's sample points (the middle + end joints, the mid-segments and the pad at the tip; the LAST one is the tip)
function fgPts(c) { const P = c.ch.map(b => b.getWorldPosition(new THREE.Vector3())), n = P.length, tip = c.end ? c.end.getWorldPosition(new THREE.Vector3()) : P[n - 1].clone().addScaledVector(P[n - 1].clone().sub(P[n - 2]), .85);
  P.push(tip); const out = [P[1]]; for (let i = 2; i < P.length; i++) { out.push(P[i - 1].clone().lerp(P[i], .5), P[i]); } return out; } /* from the first knuckle out: the proximal bone lies in the palm's grip */
// turn a chain (from its base pose) by w toward the palm normal n: every joint about its own (segment x n) axis
function fgTurn(c, base, w, n, w2 = 0) { const A = GRIP.ch[c.f]; let ax = null; c.ch.forEach((b, j) => { b.quaternion.copy(base[j]); b.updateMatrixWorld(true);
    if (!ax) { const kid = c.ch[1] || c.end; if (!kid) return; const d = kid.getWorldPosition(_fgB).sub(b.getWorldPosition(_fgA)).normalize(); ax = _fgC.crossVectors(d, n); if (ax.lengthSq() < 1e-8) return; ax.normalize(); } /* ONE axis per chain: the knuckle line (the first bone x the palm normal), so the joints WRAP */
    const an = A[j] * (w + (j ? w2 : 0)); if (!an) return; _fgQ.setFromAxisAngle(ax, an); b.getWorldQuaternion(_fgQ2); b.parent.getWorldQuaternion(_wq); b.quaternion.copy(_wq.invert().multiply(_fgQ.multiply(_fgQ2))); b.updateMatrixWorld(true); }); }
function fgSolve(side, F, T, L, r) { const res = {}; for (const c of fgChains(side)) { const base = c.ch.map(b => b.quaternion.clone()), wM = GRIP.wMax[c.f] || GRIP.wMax.def;
    const md = w => { fgTurn(c, base, w, F.n); let m = 1e9; for (const p of fgPts(c)) m = Math.min(m, fgSD(p, T)); return m; };
    let w = 0, hit = false; const m0 = md(0);
    if (m0 <= r) { hit = true; let lo = 0, hi = null; for (let x = -.1; x >= -GRIP.open - 1e-6; x -= .1) { if (md(x) > r) { hi = x; break; } lo = x; } /* already into it (the clip's hand / the gun's mount): OPENED until the pads sit on it */
      if (hi === null) { w = -GRIP.open; if (md(w) < r - .01) { for (let x = -GRIP.open - .1; x >= -GRIP.openMax - 1e-6; x -= .1) { w = x; if (md(x) > r - .01) break; } } } else { /* (864) still > 1 cm into it (the rifle's mount): opened right out -- never a finger through a gun */ for (let k = 0; k < 5; k++) { const mid = (lo + hi) / 2; if (md(mid) > r) hi = mid; else lo = mid; } w = hi; } }
    else { let lo = 0, hi = -1, bw = GRIP.rest * wM, bm = 1e9; for (let x = .1; x <= wM + 1e-6; x += .1) { const m = md(x); if (m <= r) { hi = x; break; } if (m < bm) { bm = m; bw = x; } lo = x; }
      if (hi > 0) { hit = true; for (let k = 0; k < 5; k++) { const mid = (lo + hi) / 2; if (md(mid) <= r) hi = mid; else lo = mid; } w = lo; } else w = bw; } /* none: the closest it comes */
    // then the WRAP: the end joints alone close on until the pad at the tip is on it too (no other point more than GRIP.pen into it)
    const tw = w2 => { fgTurn(c, base, w, F.n, w2); const p = fgPts(c); let m = 1e9; for (const q of p) m = Math.min(m, fgSD(q, T)); return [fgSD(p[p.length - 1], T), m]; };
    let w2 = 0; { let [t0] = tw(0); if (hit && t0 > r) { let lo = 0, hi = -1; for (let x = .1; x <= GRIP.wrap + 1e-6; x += .1) { const [t, m] = tw(x); if (t <= r || m < r - GRIP.pen) { hi = x; break; } lo = x; }
      if (hi > 0) { for (let k = 0; k < 5; k++) { const mid = (lo + hi) / 2, [t, m] = tw(mid); if (t <= r || m < r - GRIP.pen) hi = mid; else lo = mid; } w2 = lo; } else w2 = GRIP.wrap; } }
    const [tipD, fin] = tw(w2); fgTurn(c, base, 0, F.n); res[c.f] = { w: +w.toFixed(3), w2: +w2.toFixed(3), hit, sd: +((fin - r) * 100).toFixed(2), tip: +((tipD - r) * 100).toFixed(2) }; } return res; }
function gripCurl(dt, title) { if (title !== !!tposeOn()) return; /* one writer per frame: the game chain, or the title (after its gun arm, 08) */
  for (const side of ['Right', 'Left']) { const b = gripBones(side), F = b && gripFrame(side); const S = GRIP.S[side] || (GRIP.S[side] = { w: 0, k: null, res: null, t: 0, base: new Map() });
    const ch = b ? fgChains(side) : []; if (!F || !ch.length) { S.w = 0; continue; }
    // the base pose: the clip's (a bone the mixer did not write this frame is put back to what it was before our turn)
    for (const c of ch) for (const bn of c.ch) { const m = S.base.get(bn); if (m && bn.quaternion.equals(m.out)) bn.quaternion.copy(m.base); }
    const L = b.hand.getWorldPosition(_fgA).distanceTo(b.m1 ? b.m1.getWorldPosition(_fgB) : b.i1.getWorldPosition(_fgB)) || .08, r = L * .09;
    const near = g => { const t = fgTris(g, F.palm, L * 1.6); if (!t) return null; let m = 1e9; for (const tr of t) { fgCpt(F.palm, tr[0], tr[1], tr[2], _fgO); m = Math.min(m, F.palm.distanceTo(_fgO)); } return m < L * .8 ? t : null; };
    const cands = GRIP.fing ? fgHeld(side) : [], now = performance.now(); let held = S.held && cands.find(([g]) => g === S.held[0]) ? S.held : null, T = null;
    if (!held && cands.length && now - (S.look || 0) > 250) { S.look = now; for (const c of cands) { T = near(c[0]); if (T) { held = c; break; } } } /* a newly held thing: looked for 4x a second, on its triangles */
    if (held) { const key = charId + held[1] + held[0].uuid; held[0].updateWorldMatrix(true, false); _fgM.copy(b.hand.matrixWorld).invert().multiply(held[0].matrixWorld); const rp = new THREE.Vector3(), rq = new THREE.Quaternion(); _fgM.decompose(rp, rq, _fgP);
      const moved = !S.relP || rp.distanceTo(S.relP) * b.hand.getWorldScale(_fgB).x > .01 || 2 * Math.acos(Math.min(1, Math.abs(rq.dot(S.relQ)))) > .1;
      if (S.k !== key || !S.res || (moved && now - S.t > (title ? 400 : GRIP.eco ? GRIP.ecoMove : 120)) || (!title && now - S.t > (GRIP.eco ? GRIP.ecoIdle : 500))) { /* (938) the title: the gun sits fixed in her grip mount -- re-solved only on a real change, not twice a second (fgSolve was the title's biggest steady JS cost) */ T = T || near(held[0]); if (!T) held = null; else { S.res = fgSolve(side, F, T, L, r); GRIP.solves++; S.k = key; S.t = now; S.relP = rp; S.relQ = rq; GRIP.stat[side] = { gun: held[1], f: S.res }; } } }
    S.held = held; if (!held) GRIP.stat[side] = null; S.w = damp(S.w, held ? 1 : 0, GRIP.rate, dt); if (!held && S.w < .03) { S.res = null; S.k = null; S.held = null; GRIP.stat[side] = null; for (const c of ch) for (const bn of c.ch) S.base.delete(bn); continue; }
    if (!S.res) continue; for (const c of ch) { const base = c.ch.map(bn => bn.quaternion.clone()), o = S.res[c.f]; if (!o) continue; fgTurn(c, base, o.w * S.w, F.n, (o.w2 || 0) * S.w); c.ch.forEach((bn, j) => S.base.set(bn, { base: base[j], out: bn.quaternion.clone() })); } } }
/* (frame-rate pass, his versus match heating the phone) GRIP ECO: in play the finger solve re-ran every 120 ms whenever the gun shifted in the hand (recoil kicks
   it every shot) and every 500 ms anyway -- each solve walks every finger chain against the gun's triangles near the palm: the biggest steady JS cost in a
   fight (~1.3 ms a frame headless, both hands). ECO (default): re-solved at most every 300 ms on a shift, every 1.5 s otherwise; the fingers between solves
   hold the last result (blended as before). Perf PERFORMANCE: GRIP ECO ON / OFF (santa.fgeco); GRIP.solves counts the solves. */
GRIP.eco = (() => { try { return localStorage.getItem('santa.fgeco') !== '0'; } catch (e) { return true; } })(); GRIP.ecoMove = 300; GRIP.ecoIdle = 1500; GRIP.solves = 0;
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'GRIP ECO: ' + (GRIP.eco ? 'ON (finger grip re-solved less often)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GRIP.eco = !GRIP.eco; lb(); try { localStorage.setItem('santa.fgeco', GRIP.eco ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
const DUALPOSE = { low: -1.25, reach: .96, rate: 22, rateDown: 8, pitchCap: .42, out: .75, down: 1, inward: 0, spread: .1, back: .15, backDown: 1.6 }; /* (1339) reach .92 -> .96 (arms extended), out .55 -> .75 (elbows out, not in), pitchCap: the arms within ~24 deg of level unless a lock, rateDown: eased down */ /* low (878): the free barrel UP + a little forward -- the READY hold (dualReady) */ /* spread: each hand held this far out to its own side (his: "TWO STREAMS") */
const _dS = new THREE.Vector3(), _dA = new THREE.Vector3(), _dF = new THREE.Vector3(), _dT = new THREE.Vector3(), _dQ = new THREE.Quaternion(), _dI = new THREE.Quaternion();
// THE DUAL READY HOLD (his, 873: "when they dual wield the two pistols, put their arms out in this wide V. Instead, the upper arms go out a bit, but the
// FOREARMS go STRAIGHT UP ... It looks really dorky"): with the duals out and not aiming, each arm is put by two-bone IK into the ready hold -- the upper
// arm a little below level (DREADY.down), out to its side (DREADY.out) and forward (DREADY.fwd), the elbow bent ~90 deg so the FOREARM stands near vertical -- REPLACED in 1069 by the low-ready (below); the gun by the
// shoulder, the barrel up + a little forward and its top back toward her. Every hero, both hands; blended out as she aims (dualAim then lerps from it to
// the crosshair) and in a roll / swing. Perf LOOK: DUAL READY ON / OFF (santa.dready).
/* (1069, his on RELIC: "both guns held UP beside his head, barrels at the sky, the wrists bent oddly -- the second hand especially wonky when he runs"): the
   873 hold (forearms vertical, barrels up, the gun's top turned back toward her) is replaced by a relaxed LOW-READY for every hero: the upper arms DOWN and a
   little out + forward (down / out / fwd), the forearms forward and a touch down + in (foreDn / foreIn), the barrels LEVEL ahead, tipped down a little (barDn),
   the gun's top UP -- so each gun sits in its fist along the forearm line, the wrist straight. Bone lengths are measured per hero (no per-hero numbers needed). */
/* (Colin on 1339, shots 3-4: "while NOT firing she should just RUN / idle with her own run animation, hands down by her sides holding the guns") the ready hold is
   OFF by default now (santa.dready2: an explicit ON brings it back); the arms come up only while shooting (dualAim), eased up fast, down after AIMUP.hold */
const DREADY = { on: (() => { try { return localStorage.getItem('santa.dready2') === '1'; } catch (e) { return false; } })(), down: .95, out: .3, fwd: .5, foreDn: .12, foreIn: .22, barDn: .12, rate: 10, stat: null };
const _drS = new THREE.Vector3(), _drE = new THREE.Vector3(), _drH = new THREE.Vector3(), _drU = new THREE.Vector3(), _drF = new THREE.Vector3(), _drX = new THREE.Vector3(), _drQ = new THREE.Quaternion();
function dualReady(dt) { const P = player; P.dualR = damp(P.dualR || 0, DREADY.on && !(P.rollT > 0) && !swinging() ? 1 : 0, DREADY.rate, dt); const kk = P.dualK || 0, w = P.dualR * (1 - kk * kk * (3 - 2 * kk)); if (w < .01) return;
  model.updateMatrixWorld(true); const qm = model.getWorldQuaternion(_drQ), up = _drU.set(0, 1, 0).applyQuaternion(qm), fw = _drF.set(0, 0, 1).applyQuaternion(qm); const st = {};
  for (const [side, sg] of [['Right', -1], ['Left', 1]]) { const A = B[side + 'Arm'], Fo = B[side + 'ForeArm'], H = B[side + 'Hand']; if (!A || !Fo || !H) continue;
    const out = _drX.set(sg, 0, 0).applyQuaternion(qm); A.getWorldPosition(_drS); const Lu = _drS.distanceTo(Fo.getWorldPosition(_drE)), Lf = _drE.distanceTo(H.getWorldPosition(_drH));
    const dU = up.clone().multiplyScalar(-DREADY.down).addScaledVector(out, DREADY.out).addScaledVector(fw, DREADY.fwd).normalize(), E = _drS.clone().addScaledVector(dU, Lu), dF = fw.clone().addScaledVector(up, -DREADY.foreDn).addScaledVector(out, -DREADY.foreIn).normalize();
    const T = E.clone().addScaledVector(dF, Lf * .98), cur = H.getWorldPosition(new THREE.Vector3()); ik2(A, Fo, H, cur.lerp(T, w), E.clone().sub(_drS.clone().add(T).multiplyScalar(.5)));
    // the hand: the barrel level ahead (a touch down), the gun's top UP
    model.updateMatrixWorld(true); const bar = new THREE.Vector3(); if (!gripBarrel(side, bar)) { H.getWorldQuaternion(_wq); bar.set(-1, 0, 0).applyQuaternion(_wq); }
    const want = fw.clone().addScaledVector(up, -DREADY.barDn).normalize(), q = new THREE.Quaternion().setFromUnitVectors(bar.normalize(), want); const F0 = gripFrame(side);
    if (F0) { const tu = F0.up.clone().applyQuaternion(q), wu = up.clone(); tu.addScaledVector(want, -tu.dot(want)).normalize(); wu.addScaledVector(want, -wu.dot(want)).normalize(); q.premultiply(new THREE.Quaternion().setFromAxisAngle(want, Math.atan2(new THREE.Vector3().crossVectors(tu, wu).dot(want), tu.dot(wu)))); }
    q.slerp(_dI.identity(), 1 - w); H.getWorldQuaternion(_wq); H.parent.getWorldQuaternion(_pq); H.quaternion.copy(_pq.invert().multiply(q.multiply(_wq))); H.updateMatrixWorld(true);
    // (debug) the forearm off vertical + the elbow bend, deg
    const e = Fo.getWorldPosition(new THREE.Vector3()), h = H.getWorldPosition(new THREE.Vector3()), s0 = A.getWorldPosition(new THREE.Vector3()), fa = h.clone().sub(e).normalize(), ua = e.clone().sub(s0).normalize();
    st[side] = { fore: +(Math.acos(clamp(fa.dot(up), -1, 1)) * 57.3).toFixed(1), elbow: +(180 - Math.acos(clamp(ua.dot(fa), -1, 1)) * 57.3).toFixed(1), w: +w.toFixed(2) }; }
  st.k = +kk.toFixed(2); st.r = +P.dualR.toFixed(2); DREADY.stat = st; }
/* (Colin, via the orchestrator: aim with the Arm + ForeArm (+ Hand) only, never the clavicle) AIM SHOULDER: ARM ONLY (default) -- while the code arm aims (k), the
   RIGHT clavicle (mixamorigRightShoulder) is held at its un-aimed pose (remembered each frame the arm is down: the clip's own clavicle then), so the aim clip's shrug
   (cyanb pistol: +8.6 deg, the shoulder joint up ~2 cm) never lifts it; the arm IK runs after from that shoulder, so the barrel still lands on the aim. OLD = the clip's clavicle */
const SHAIM = { mode: (() => { try { return localStorage.getItem('santa.aimsh') === 'OLD' ? 'OLD' : 'ARM'; } catch (e) { return 'ARM'; } })(), d: 0 };
function shAimHold(k) { shHold(shoulderR, '_shMem', k); }
/* the hold itself, for any clavicle: also the TITLE / SELECT gun arm (08 TGA: the hero shooting the menu buttons -- its own arm IK, the clip's clavicle shrug) */
function shHold(b, key, k) { if (SHAIM.mode !== 'ARM' || !b) return; const rc = RECS[charId]; if (!rc) return;
  if (!rc[key] || k < .01) { (rc[key] || (rc[key] = new THREE.Quaternion())).copy(b.quaternion); SHAIM.d = 0; return; }
  SHAIM.d = +(2 * Math.acos(Math.min(1, Math.abs(b.quaternion.dot(rc[key])))) * 57.3 * k).toFixed(1); b.quaternion.slerp(rc[key], k); b.updateMatrixWorld(true); }
setTimeout(() => { if (window.JAX) window.JAX.SHAIM = SHAIM; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'AIM SHOULDER: ' + (SHAIM.mode === 'ARM' ? 'ARM ONLY (the clavicle stays put)' : 'OLD (the clip lifts the clavicle)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHAIM.mode = SHAIM.mode === 'ARM' ? 'OLD' : 'ARM'; try { localStorage.setItem('santa.aimsh', SHAIM.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
function dualAim(dt) { const P = player, wr = handBone(); { const up = P.holdUp && !P.kd; P.dualK = damp(P.dualK || 0, up ? 1 : 0, up ? DUALPOSE.rate : DUALPOSE.rateDown, dt); } /* (1339) up fast on fire, down gentler */
  if (!B.RightArm || !B.RightForeArm || !B.RightHand || !wr) return; const k = DUALPOSE.ease ? P.dualK * P.dualK * (3 - 2 * P.dualK) : P.dualK; /* (build 660) the one-hand pistol eases in / out (smoothstep) */
  shAimHold(k);   /* (AIM SHOULDER: ARM ONLY) the clavicle stays where it sits un-aimed; the IK below then reaches from that shoulder */
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); _dF.set(fx, 0, fz); model.updateMatrixWorld(true); B.RightArm.getWorldPosition(_dS);
  if (TPS.on && TPS.tgt) _dA.subVectors(TPS.tgt, _dS).normalize(); else { const ap = P.aimWant ?? P.tpsPitch ?? 0; _dA.set(fx * Math.cos(ap), Math.sin(ap), fz * Math.cos(ap)); } /* (612) the FULL aim (the spine's lean is capped; the arms reach the rest) */
  /* (Colin on 1339 shot 4: firing, "she raises her hands up ... a dorky elbows-in pose"; his not-firing hold, arms forward + guns LEVEL, is the firing pose he wants):
     the over-the-shoulder crosshair ray climbs into the sky, so the arms reached up with it. The ARMS now stay near level (DUALPOSE.pitchCap) unless a real target
     lock (XH.tgtC) sits above / below -- the shots still go to the crosshair; the down shot still points both guns down */
  if (DUALPOSE.pitchCap > 0 && !(XH.tgtC && XH.tgt)) { const el = clamp(Math.asin(clamp(_dA.y, -1, 1)), -DUALPOSE.pitchCap, DUALPOSE.pitchCap), h = Math.hypot(_dA.x, _dA.z) || 1; _dA.set(_dA.x / h * Math.cos(el), Math.sin(el), _dA.z / h * Math.cos(el)); }
  { const hl = Math.hypot(_dA.x, _dA.z); if (hl > .25 && (_dA.x * fx + _dA.z * fz) / hl < .4) { const el = Math.asin(clamp(_dA.y, -1, 1)); _dA.set(fx * Math.cos(el), Math.sin(el), fz * Math.cos(el)); } } /* never behind / beside her (the body turns, the arms point forward) -- (build 509) judged on the FLAT heading, so a steep down aim stays down (it snapped flat) */
  /* (build 509, his: "the DUAL-WIELD pistols don't aim down at all"): the air DOWN SHOT points both guns down along their shot line, as the single pistol does */
  P.dualDown = damp(P.dualDown || 0, P.downT > 0 && !P.grounded ? 1 : 0, P.downT > 0 ? 22 : 9, dt); if (P.dualDown > .01) _dA.lerp(_dT.set(fx * .12, -1, fz * .12).normalize(), P.dualDown).normalize();
  _dA.addScaledVector(_dT.set(fz, 0, -fx), DUALPOSE.inward).normalize(); /* a touch toward her centre line (her left is (fz, 0, -fx)) */
  if (k > .001) { B.RightForeArm.getWorldPosition(_b); B.RightHand.getWorldPosition(_cc); const L = _dS.distanceTo(_b) + _b.distanceTo(_cc);
    /* (915, his on GRIM: "when the arm comes back down his ELBOW INVERTS for a moment"): (1) the target was lerp(the clip's hand -> the aim, k): lowering, it
       dropped under the shoulder, the shoulder->target line swung onto the pole (down + out) and the pole's projection off that line went to ~0 and FLIPPED
       side -- the elbow popped inside. Now the pole is from her BODY frame and leans BEHIND her as the arm points down (an arm hanging down bends its elbow
       back), so it never lies along the arm. (2) the IK went fully on at k > .01 and fully off below -- now it runs
       down to k = .001, where it already equals the clip's arm (920b below): a smooth weight, no switch. (3) the bend side is checked (ikElbowSide, debug count DUALPOSE.flipN) */
    /* (920b) measured on GRIM / ROBOTHEAD: the CLIP's own elbow (arm down) sits on a different side of the arm line than the IK's pole, so a blend of the
       two swung the elbow ACROSS the arm. Now the IK always solves, the target runs clip hand -> aim by k, and the elbow's side ROTATES about the arm line
       from the clip's own elbow direction to the natural pole by k (the short way) -- at k = 0 it is the clip's arm exactly, and the elbow never crosses */
    B.RightForeArm.getWorldPosition(_ohE); const aim = _t.copy(_dS).addScaledVector(_dA, L * DUALPOSE.reach).add(_b.set(-fz * DUALPOSE.spread, 0, fx * DUALPOSE.spread));
    _dT.copy(_cc).lerp(aim, k); const n = _ohN.subVectors(_dT, _dS).normalize(), back = DUALPOSE.back + Math.max(0, -n.y) * DUALPOSE.backDown;
    const nat = _ohP.set(-fz * DUALPOSE.out - fx * back, -DUALPOSE.down, fx * DUALPOSE.out - fz * back); nat.addScaledVector(n, -nat.dot(n)).normalize(); /* her right = (-fz, 0, fx), her back = (-fx, 0, -fz) */
    const ec = _ohC.subVectors(_ohE, _dS); ec.addScaledVector(n, -ec.dot(n)); if (ec.lengthSq() < 1e-5) ec.copy(nat); else ec.normalize();
    let ang = Math.acos(clamp(ec.dot(nat), -1, 1)); if (ec.clone().cross(nat).dot(n) < 0) ang = -ang; const pole = ec.clone().applyAxisAngle(n, ang * k);
    ik2(B.RightArm, B.RightForeArm, B.RightHand, _dT.clone(), pole);
    if (!ikElbowSide(B.RightArm, B.RightForeArm, B.RightHand, pole)) DUALPOSE.flipN = (DUALPOSE.flipN || 0) + 1;
    B.RightArm.updateMatrixWorld(true); }
  /* (his: "when she's running it's moving back and forth") the barrel is ALWAYS steered: k = 0 a relaxed LOW READY (forward, DUALPOSE.low rad down),
     k = 1 straight at the crosshair -- the arm still swings, the gun stays barrel-forward */
  _dT.set(fx * Math.cos(DUALPOSE.low), -Math.sin(DUALPOSE.low), fz * Math.cos(DUALPOSE.low)).lerp(_dA, k).normalize();
  model.updateMatrixWorld(true); if (!(gripDual() && gripBarrel('Right', _b))) { wr.getWorldQuaternion(_wq); _b.set(-1, 0, 0).applyQuaternion(_wq); } /* the barrel now (the GRIP's, measured off the hand) */
  if (k < .01) return; _dQ.setFromUnitVectors(_b.normalize(), _dT); _dQ.slerp(_dI.identity(), 1 - k); /* (build 400) only while aiming: free = the gun rides her hand as it is */ B.RightHand.getWorldQuaternion(_wq); B.RightHand.parent.getWorldQuaternion(_pq);
  B.RightHand.quaternion.copy(_pq.invert().multiply(_dQ.multiply(_wq))); B.RightHand.updateMatrixWorld(true); }
// (build 645, his: "when he aims the pistol, his right arm goes all the way over to where the left arm is; he's like shooting from the LEFT side"): her
// pistol stance (pose_pistol) is side-on, a two-handed grip at the centre of her face -- on ROBOTHEAD's wide shoulders and deep TV head that read as
// the gun up at his LEFT shoulder. A hero with def.pisOneHand holds the single pistol like the duals' right gun: the right arm out forward on HIS
// right side by IK (dualAim), the barrel onto the crosshair; the left arm keeps its own clip
// (build 660, his on 656: "the gun is slightly tilted ... doesn't really look like he's holding a pistol" + "from hands down to drawing his pistol and back it
// just TELEPORTS"; PEACHES the same): every hero who borrows CYANIDE's clips (def.clipsFrom, or def.pisOneHand) holds the single pistol this way.
//  - WEIGHT: the arm override has its own eased weight (P.dualK, damped at OH.rate ~ .25 s, smoothstep) -- in on the draw, out on the holster, and it keeps
//    running while it eases OUT after the gun has left the hand, so the arm slides back to the clip instead of popping
//  - AIM: after the arm IK, the HAND is turned so the real pistol's barrel (its -X) lies exactly on the aim line, then rolled about that line so the gun
//    stands upright (its +Y toward the world's up): no yaw, no roll (OH.err = the barrel's miss in degrees, debug)
const OH = { rate: 9, down: (() => { try { const v = parseFloat(localStorage.getItem('santa.ohdown')); return v >= 1 && v <= 12 ? v : 3.5; } catch (e) { return 3.5; } })() /* (his: 'after I stop shooting she SNAPS from the aim straight to pistol-down') the lower's own gentler rate: ~.5 s eased (was the dual's 8: most of the drop in ~.15 s) */, err: 0, roll: 0 }; const _ohB = new THREE.Vector3(), _ohU = new THREE.Vector3(), _ohW = new THREE.Vector3(), _ohQ = new THREE.Quaternion(), _ohR = new THREE.Quaternion();
/* (906, his: "PINK shoots her PISTOL with the RIFLE pose -- as per usual for every new character"): ONE-HANDED IS A PROPERTY OF THE GUN, NOT THE HERO. Every
   hero holds the pistol / uzi one-handed (the right arm up by code, the left arm relaxed -- ohLeftArm) BY DEFAULT; a hero who really wants a two-hand pistol
   stance opts in with def.pisTwoHand: true (none does). The old rule (only heroes on CYANIDE's clips without their own pistol clip) left every hero with
   his own clips or his own pose_pistol on the two-hand / rifle grips */
const ONEHAND = { pistol: 1, uzi: 1, arc: 1 };
function pisOneHandOn(def) { return !!def && !def.pisTwoHand; }
function pisOneUse() { const rec = RECS[charId]; return !!rec && pisOneHandOn(rec.def) && !!ONEHAND[weapon()]; }
function pisOneHandTick(dt) { const rec = RECS[charId], P = player; if (!rec || !pisOneHandOn(rec.def) || selecting || !model || !B.RightHand) return;
  const held = !!ONEHAND[weapon()] && pistol.visible && pisHome === handBone();
  ohLeftArm(rec, P);
  if (!held && (P.dualK || 0) < .002) { P.dualK = 0; return; }
  // (build 742, his: in the AIR DOWN-SHOT 'her gun was pointing backwards ... the arm was pointing down and backwards'): the down shot belongs to aimDown -- it bends
  // her over until the CLIP arm's barrel points straight down (measured, every plain-clip hero ~13 deg off the shot); this arm IK ran AFTER that bend and re-aimed
  // the arm in the bent body's frame (26-30 deg off headless, worse on the move). During a down shot the code arm eases OUT, the bend owns the aim
  const down = P.downT > 0 && !P.grounded;
  const r = DUALPOSE.rate, rd = DUALPOSE.rateDown; DUALPOSE.rate = OH.rate; DUALPOSE.rateDown = OH.down; DUALPOSE.ease = true; const hu = P.holdUp; if (!held || down) P.holdUp = false;
  try { dualAim(dt); } finally { DUALPOSE.rate = r; DUALPOSE.rateDown = rd; DUALPOSE.ease = false; P.holdUp = hu; }
  const k = P.dualK * P.dualK * (3 - 2 * P.dualK); if (!held || down || k < .002) return;
  ohElbowSwivel(rec, k);   /* (KILO) a big hero's elbow swung out round the shoulder-wrist line: the forearm off his chest plate, the hand (the aim) unmoved */
  model.updateMatrixWorld(true); _ohB.set(-1, 0, 0).transformDirection(pistol.matrixWorld); const want = _dT.clone().normalize(); // dualAim leaves the barrel's target in _dT
  _ohQ.setFromUnitVectors(_ohB, want);                                                    // the barrel onto the aim line
  _ohU.set(0, 1, 0).transformDirection(pistol.matrixWorld).applyQuaternion(_ohQ);           // the gun's up, after that
  _ohW.set(0, 1, 0).addScaledVector(want, -want.y).normalize();                             // the world's up, square to the barrel
  const ang = Math.atan2(_ohU.clone().cross(_ohW).dot(want), _ohU.dot(_ohW)); _ohR.setFromAxisAngle(want, ang); _ohQ.premultiply(_ohR);
  _ohQ.slerp(_dI.identity(), 1 - k);                                                        // weighted with the draw
  B.RightHand.getWorldQuaternion(_wq); B.RightHand.parent.getWorldQuaternion(_pq); B.RightHand.quaternion.copy(_pq.invert().multiply(_ohQ.multiply(_wq))); B.RightHand.updateMatrixWorld(true);
  model.updateMatrixWorld(true); _ohB.set(-1, 0, 0).transformDirection(pistol.matrixWorld); OH.err = +(Math.acos(clamp(_ohB.dot(want), -1, 1)) * 57.3).toFixed(1);
  _ohU.set(0, 1, 0).transformDirection(pistol.matrixWorld); OH.roll = +(Math.asin(clamp(_ohU.dot(_ohW.clone().cross(want).normalize()), -1, 1)) * 57.3).toFixed(1); }
/* (Dec 13, KILO: his one-hand pistol forearm 3 cm inside his chest plate; Colin: "fix it in the one-hand pistol solve itself") ELBOW OUT: def.ohElbow (deg,
   default 0) swings the right ELBOW outward -- the upper arm turned about the SHOULDER -> WRIST line, so the hand (the aim, OH.err) stays exactly where the
   arm IK put it and only the arm's plane opens; the hand turn after it re-seats the barrel + roll as before. Out = toward her right side (-X of the model).
   Weighted by the draw (k). Measured per hero (tools/herocheck pistol R clearance). */
const _oeS = new THREE.Vector3(), _oeH = new THREE.Vector3(), _oeE = new THREE.Vector3(), _oeR = new THREE.Vector3(), _oeQ = new THREE.Quaternion(), _oeW = new THREE.Quaternion(), _oeP = new THREE.Quaternion();
function ohElbowSwivel(rec, k) { const deg = rec && rec.def && rec.def.ohElbow; if (!deg || !B.RightArm || !B.RightForeArm || !B.RightHand) return;
  model.updateMatrixWorld(true); B.RightArm.getWorldPosition(_oeS); B.RightHand.getWorldPosition(_oeH); B.RightForeArm.getWorldPosition(_oeE);
  const ax = _oeH.sub(_oeS); if (ax.lengthSq() < 1e-6) return; ax.normalize(); _oeR.set(-1, 0, 0).transformDirection(model.matrixWorld);   /* her right */
  const e0 = _oeE.sub(_oeS), a = deg * k * Math.PI / 180; _oeQ.setFromAxisAngle(ax, a); const sgn = e0.clone().applyQuaternion(_oeQ).dot(_oeR) >= e0.dot(_oeR) ? 1 : -1; if (sgn < 0) _oeQ.setFromAxisAngle(ax, -a);
  B.RightArm.getWorldQuaternion(_oeW); B.RightArm.parent.getWorldQuaternion(_oeP); B.RightArm.quaternion.copy(_oeP.invert().multiply(_oeQ.multiply(_oeW))); B.RightArm.updateMatrixWorld(true); OH.elbow = +(deg * k).toFixed(1); }
/* (890, his: "on NEW HERO -- and others -- shooting the PISTOL he holds it TWO-HANDED like a RIFLE"): the one-hand pistol (every hero on CYANIDE's clips without
   his own pistol clip: cyanb, cyanrobe, cyberx, roach, hero_new) raised only the RIGHT arm by code; the LEFT arm kept the upper-body clip -- the rifle stance's
   support grip, so it reached up under the gun. Now a LEFT-ARM layer from her own relaxed stand ('calm': left shoulder / arm / forearm / hand + fingers only)
   rides on top with the one-hand weight (P.dualK, the same ease as the right arm), at OH.lw x the clip layers (the mixer averages by weight: ~95 % calm) */
OH.lw = 20;
function ohLeftArm(rec, P) { let A = rec.ohL; if (A === undefined) { A = rec.ohL = null; const C = rec.act && (rec.act.calm || rec.act.idle); if (C && C.up) { const c = C.up.getClip().clone(); c.name = 'calm|ohL';
      c.tracks = c.tracks.filter(t => /left(shoulder|arm|forearm|hand)/i.test(t.name.slice(0, t.name.lastIndexOf('.')))); if (c.tracks.length) { A = rec.ohL = rec.mixer.clipAction(c); A.play(); A.setEffectiveWeight(0); A.timeScale = C.up.timeScale || 1; } } }
  if (!A) return; const k = ONEHAND[weapon()] ? (P.dualK || 0) : 0, w = k * k * (3 - 2 * k) * OH.lw; /* one-handed guns only (the duals raise both arms) */ A.setEffectiveWeight(w); A.enabled = w > .001; }
window.OH = OH; // (debug)
// (build 820, his: "it just shoots on repeat while you're holding up on the right: bang bang bang bang. When people watch gameplay there's a satisfaction
// when they're moving really fast, then lock in aim and shoot, and it's a perfect hit ... press UP to lock onto a character, release to fire. A subtle camera
// push-in, with a little 3-leg reticle that closes in on the target. Except automatic rifles / machine guns stay rapid fire.") HOLD TO AIM, RELEASE TO FIRE,
// on the TOUCH right pad (gamepad / mouse unchanged): a SEMI gun (rifle, shotgun -- SEMI FIRE: RELEASE) or the PISTOL / DUALS (PISTOL: RELEASE, default
// REPEAT while he decides) no longer repeats while held. HOLD = aim: the touch assist's pick (aimPri over the aim registry; the crosshair preview) gets a
// 3-LEG RETICLE that closes wide -> tight over RF.tight s; the camera pushes in a few degrees (AIM ZOOM); she keeps moving. LIFT = ONE shot (the duals:
// one from each gun): a punchy report, a camera kick, a short hit-stop on a hit. Its quality is the hold: a quick tap = more spread, 85% damage; fully
// closed = a PERFECT shot (+35% damage, a ping + the reticle flash). Sliding the thumb back down while still touching = cancel, no shot. Automatics
// (uzi, auto rifle, MG) spray as before. Perf PLAYER & MOVES: SEMI FIRE, PISTOL, RETICLE TIGHTEN TIME, AIM ZOOM.
const RF = { mode: 'STRICT', fireOn: true, fireHold: .35, hdeg: 3, hdegs: [0, 1.5, 3, 4.5, 6], nudge: true, cancelY: .82, free: new THREE.Vector2(), sx: -1, sy: -1, lockOn: true, semi: 'RELEASE', pis: 'REPEAT', tight: .35, tights: [.2, .35, .5, .7], zoom: .06, zooms: [0, .03, .06, .1], hold: false, dsHold: false, dsPend: 0, downRelT: -9, t: 0, q: 0, pend: 0, pendT: 0, cd0: 0, zk: 0, hitT: 0, perfT: 0, el: null };
try { const g = k => localStorage.getItem(k); if (g('santa.rfnudge') === '0') RF.nudge = false; if (g('santa.aimease') === 'EASY') RF.mode = 'EASY'; if (g('santa.rffire') === '0') RF.fireOn = false; { const h = parseFloat(g('santa.rfhdeg')); if (RF.hdegs.includes(h)) RF.hdeg = h; } if (g('santa.rfsemi') === 'REPEAT') RF.semi = 'REPEAT'; if (g('santa.rfpis') === 'RELEASE') RF.pis = 'RELEASE';
  const t = parseFloat(g('santa.rftight')); if (RF.tights.includes(t)) RF.tight = t; const z = parseFloat(g('santa.rfzoom')); if (RF.zooms.includes(z)) RF.zoom = z; } catch (e) {}
// AIR THUMB PITCH (Colin, Dec 6: "in the air, map the aim thumb's vertical position to the aim pitch: thumb fully up = straight ahead, at the bottom = straight
// down, linear in between"): in the AIR, a gun out, the right thumb on the touch pad past FIRE.at -- the whole pad is the aim (no binary down-shot): its y maps
// to ATP.pitch (0 at the top, a small deadzone ATP.dead, ^ATP.curve, -90 deg at the bottom). The hold / release-to-fire stays (the pitch is held ATP.keep s
// after the lift so the release shot uses it). The vertical assist (aimPri) works AROUND it: only targets within ATP.win of the thumb's pitch, the closest wins;
// none = the thumb's pitch. The camera tips by ATP.cam x the pitch (DSCAM's pivot); past ATP.deep it is the down-shot pose + camera as before.
// Ground: unchanged. Perf PLAYER & MOVES: AIR THUMB PITCH ON / OFF, its CURVE, its CAMERA FOLLOW.
const ATP = { on: true, dead: .06, curve: 1, cam: .7, win: .26, keep: .4, deep: -1.1, pitch: null, last: 0, t: -9, latch: false };
try { const g = k => localStorage.getItem(k); if (g('santa.atp') === '0') ATP.on = false; const cv = parseFloat(g('santa.atpcurve')); if (cv >= .4 && cv <= 3) ATP.curve = cv; const cm = parseFloat(g('santa.atpcam')); if (cm >= 0 && cm <= 1) ATP.cam = cm; } catch (e) {}
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'AIR THUMB PITCH: ' + (ATP.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ATP.on = !ATP.on; try { localStorage.setItem('santa.atp', ATP.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { perfStep('AIR THUMB PITCH CURVE (1 = linear, >1 = finer near level)', () => ATP.curve, x => { ATP.curve = x; try { localStorage.setItem('santa.atpcurve', x); } catch (e) {} }, .1, .4, 3, x => '^' + x.toFixed(1));
    perfStep('AIR THUMB PITCH CAMERA FOLLOW', () => ATP.cam, x => { ATP.cam = x; try { localStorage.setItem('santa.atpcam', x); } catch (e) {} }, .05, 0, 1, x => Math.round(x * 100) + ' %'); } }, 0);
// (1109, his: "the camera should just perfectly align with the gun ... the RETICLE in the CENTER of the screen, when you move your finger down the camera tilts
// and it stays in the center. No auto-aim in the air -- it's just shooting the rotation you choose"): AIR CAM FOLLOWS GUN (ACF). While the thumb pitch is live in
// the air: the camera's ACTUAL pitch is driven onto the gun's (closed loop on the rendered view, damped; capped ~-79 deg so it never flips over her), every older
// writer of the air camera (the down-shot fallback / extra, 1067's capped tilt, the drop camera's look-down, the look-up lens) stands aside; the RETICLE sits at
// screen centre; the shot flies from the muzzle to where the camera's centre ray meets the world -- no vertical assist. OLD = 1080-1089's behaviour.
const ACF = { on: true, cap: -1.38, k: 14, a: 0, dbg: { gun: 0, cam: 0, shot: 0 } };
// (Dec 8, his: "the air crosshair sits ON her body ... the bullets don't go where the crosshair is") AIR AIM VIEW while the air aim (ACF) is live:
//   SHOULDER (default): the camera slides AV.off m sideways (no turn), so she sits off the screen centre and the centre crosshair is clear of her. The side
//     follows her strafe (the stick held sideways past .35 picks it; it stays), eased; never into a block (pulled back to the clear part).
//   HIGH RETICLE: the camera rises AV.up m (no turn): she drops below the centre; the reticle is a world ring AT the aim point, depth-tested -- behind her.
//   OLD: as before. Perf PLAYER & MOVES: AIR AIM VIEW + AIR SHOULDER OFFSET (m). The shot already flies from the muzzle to the centre ray's hit (acfCentreHit).
const AV = { mode: 1, off: .55, up: .9, side: 1, sk: 1, k: 0, names: ['OLD', 'SHOULDER', 'HIGH RETICLE'] };
try { const o = JSON.parse(localStorage.getItem('santa.airview') || 'null'); if (o) { if (o.mode >= 0 && o.mode <= 2) AV.mode = o.mode; if (o.off >= 0 && o.off <= 2) AV.off = o.off; } } catch (e) {}
const _avR = new THREE.Vector3(), _avP = new THREE.Vector3();
function airView(P, dt) { const on = AV.mode > 0 && airAimOn() && TPS.k < .5; AV.k += ((on ? 1 : 0) - AV.k) * (1 - Math.exp(-6 * dt)); if (on && AV.mode === 1 && Math.abs(input.move.x) > .35) AV.side = Math.sign(input.move.x);
  AV.sk += (AV.side - AV.sk) * (1 - Math.exp(-3 * dt)); if (AV.k < .002) return;
  camera.updateMatrixWorld(); if (AV.mode === 2) _avR.set(0, 1, 0).applyQuaternion(camera.quaternion); else _avR.set(1, 0, 0).applyQuaternion(camera.quaternion);
  const want = (AV.mode === 2 ? AV.up : AV.off * AV.sk) * AV.k; let d = want; for (let i = 1; i <= 6; i++) { _avP.copy(camera.position).addScaledVector(_avR, want * i / 6); if (wSolid(_avP)) { d = want * (i - 1) / 6; break; } }
  camera.position.addScaledVector(_avR, d); camera.updateMatrixWorld(); }
let _avRing = null; function avRing() { if (_avRing) return _avRing; const g = new THREE.Group(), m = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .95, depthTest: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(new THREE.RingGeometry(1, 1.14, 32), m(0x061018)), new THREE.Mesh(new THREE.RingGeometry(.74, 1, 32), m(0x36f4ff)), new THREE.Mesh(new THREE.CircleGeometry(.14, 10), m(0xff3aa0)));
  for (const c of g.children) { c.renderOrder = 8; c.frustumCulled = false; } g.visible = false; scene.add(g); return _avRing = g; }
function avRingAt(p, locked) { const g = avRing(); if (!p) { g.visible = false; return; } const cp = camera.position, dc = Math.max(1, p.distanceTo(cp)), pull = Math.min(.5, dc * .025);
  g.position.copy(p).addScaledVector(_avP.subVectors(cp, p).normalize(), pull); g.quaternion.copy(camera.quaternion); g.scale.setScalar((dc - pull) * Math.tan(1.1 * Math.pow(10 / Math.max(3, dc), .25) * (locked ? .85 : 1) * Math.PI / 180)); g.children[1].material.color.setHex(locked ? 0xff3ad2 : 0x36f4ff); g.visible = true; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const sv = () => { try { localStorage.setItem('santa.airview', JSON.stringify({ mode: AV.mode, off: AV.off })); } catch (e) {} };
  const b = document.createElement('button'), l = () => b.textContent = 'AIR AIM VIEW: ' + AV.names[AV.mode]; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AV.mode = (AV.mode + 1) % 3; sv(); l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('AIR SHOULDER OFFSET (m)', () => AV.off, x => { AV.off = x; sv(); }, .05, 0, 2, x => (+x).toFixed(2)); }, 0);
try { if (localStorage.getItem('santa.acf') === 'OLD') ACF.on = false; } catch (e) {}
const acfOn = () => ACF.on && ATP.pitch != null && !player.grounded && GF.kind === 'flat' && !selecting;
/* (Dec 8, his on 1374: "flying with the JETPACK and shooting, her bullets go STRAIGHT ahead while the crosshair is pitched DOWN") THE AIR CENTRE RAY, always:
   in the air with a gun (flat world, not the mouse / pad TPS aim, not the held down-shot) every shot goes down the camera's centre ray -- the crosshair's
   point -- even when the thumb-pitch latch is NOT live (the jetpack thumb back at centre, a trigger / F key, a keep that ran out): those used to fall back to
   the old level shot + its vertical assist while the camera stayed pitched. The air assist (AA, robots first) still bends it. AIR SHOTS: CROSSHAIR / OLD. */
const AIRC = { on: (() => { try { return localStorage.getItem('santa.airc') !== '0'; } catch (e) { return true; } })(), n: 0 };
const airAimOn = () => acfOn() || (AIRC.on && ACF.on && !player.grounded && GF.kind === 'flat' && !selecting && !TPS.on && !player.downT && !input.downShot && !(typeof RF !== 'undefined' && RF.dsHold) && isGun());
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'AIR SHOTS: ' + (AIRC.on ? 'CROSSHAIR (every air shot down the centre ray)' : 'OLD (no thumb aim = the level shot)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIRC.on = !AIRC.on; try { localStorage.setItem('santa.airc', AIRC.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'AIR CAM FOLLOWS GUN: ' + (ACF.on ? 'ON' : 'OLD'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ACF.on = !ACF.on; try { localStorage.setItem('santa.acf', ACF.on ? 'ON' : 'OLD'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
// the camera's centre ray -> the world (blocks, the ground), for the shot
const _acfO = new THREE.Vector3(), _acfD = new THREE.Vector3(), _acfP = new THREE.Vector3();
const acfFrame = () => typeof renderer !== 'undefined' && renderer.info ? renderer.info.render.frame : performance.now(); /* (1116) a per-FRAME key (the game 'clock' does not tick every frame) */
/* (Colin, Dec 14: on skates "the air shot aims down") AIR SHOT: LEVEL (default) / CENTRE. CENTRE (1109 ACF): an air shot goes to where the screen-CENTRE ray hits -- the air
   camera looks down (skates in the arena: -14 deg), so a level thumb shot dipped 12-19 deg. LEVEL: the air aim line is LEVEL along the camera's heading from her eye (the
   thumb's own down pitch, ATP, still tips it down; the air assist still pulls onto a target above / below); its hit is the point the shot, the assist and the reticle use.
   The gamepad's air shot (TPS) the same: levelled, then the vertical assist (10 fire, airPadLevel). Perf PLAYER & MOVES: AIR SHOT */
const AIRSHOT = { mode: (() => { try { return localStorage.getItem('santa.airshot') === 'CENTRE' ? 'CENTRE' : 'LEVEL'; } catch (e) { return 'LEVEL'; } })() };
const airLevelOn = () => AIRSHOT.mode === 'LEVEL' && !player.grounded && GF.kind === 'flat' && !selecting;
function airLevelDir(out) { camera.updateMatrixWorld(); camera.getWorldDirection(out); let hx = out.x, hz = out.z; const hl = Math.hypot(hx, hz); if (hl < 1e-4) { hx = Math.sin(player.yaw); hz = Math.cos(player.yaw); } else { hx /= hl; hz /= hl; }
  const p = ATP.pitch != null ? Math.min(0, ATP.pitch) : 0, c = Math.cos(p); return out.set(hx * c, Math.sin(p), hz * c); }
function airPadLevel(muzzle, dir) { if (typeof GPAIR !== 'undefined' && GPAIR.on && GPAIR.mode === 2 && !player.grounded && TPS.pad) { dir.set(Math.sin(player.yaw) * .1, 1, Math.cos(player.yaw) * .1).normalize(); return true; } /* (06 GPAIR) R3 cycled to UP: straight up */ if (!airLevelOn()) return false; airLevelDir(dir); AIRSHOT.t12 = true; try { aimY(muzzle, dir); } finally { AIRSHOT.t12 = false; } AIRSHOT.dbg = [XH.tgtC ? XH.tgtC.name : XH.tgt ? 'brick' : '-', +(Math.asin(clamp(dir.y, -1, 1)) * 57.3).toFixed(1)]; return true; }   /* the assist as the touch air assist's: enemies + objectives only (tier 1-2), no props / barrels / the low-brick scan pulling a level air shot down */   /* (10 fire, the gamepad / TPS air shot) level, then the vertical assist */
setTimeout(() => { if (window.JAX) window.JAX.AIRSHOT = AIRSHOT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'AIR SHOT: ' + (AIRSHOT.mode === 'LEVEL' ? 'LEVEL (in the air a shot flies level; the thumb / assist tip it)' : 'CENTRE (1109: to the screen centre -- dips with the air camera)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIRSHOT.mode = AIRSHOT.mode === 'LEVEL' ? 'CENTRE' : 'LEVEL'; try { localStorage.setItem('santa.airshot', AIRSHOT.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
function acfCentreHit(out) { const fr = acfFrame(); if (ACF.hitT === fr && ACF.hit) return out.copy(ACF.hit); camera.updateMatrixWorld(); camera.getWorldPosition(_acfO); _acfD.set(0, 0, .5).unproject(camera).sub(_acfO).normalize();
  if (airLevelOn()) { _acfO.copy(rfEye()); airLevelDir(_acfD); }   /* (AIR SHOT: LEVEL) the level aim line from her eye, not the camera's centre ray */ /* (Dec 10, his 'shooting straight DOWN from high on the jetpack mostly MISSES'): the TRUE screen-centre ray -- the portrait lens shift moves the screen centre off the camera's forward axis (getWorldDirection), a miss that grew with the height (15 m: ~half; 50 m: all) */ ACF.hitT = fr; ACF.hit = ACF.hit || new THREE.Vector3();
  const hitAt = p => wSolid(p) || p.y < groundUnder(p.x, p.z, p.y + 1); let t0 = 1;
  for (let t = 1; t < 90; t += t < 20 ? .5 : 1.5) { _acfP.copy(_acfO).addScaledVector(_acfD, t); if (hitAt(_acfP)) { let a = t0, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; _acfP.copy(_acfO).addScaledVector(_acfD, m); if (hitAt(_acfP)) b = m; else a = m; }   /* (Dec 8) the surface to ~1 cm (the march's .5 / 1.5 m step put the point inside the block: the muzzle's offset turned that into a miss) */
    _acfP.copy(_acfO).addScaledVector(_acfD, b); ACF.hit.copy(_acfP); return out.copy(_acfP); } t0 = t; } ACF.hit.copy(_acfO).addScaledVector(_acfD, 90); return out.copy(ACF.hit); }
// (1116, his on 1109: "SOME assist -- training wheels: it knows generally where you're pointing and does the heavy lifting, but it's not 100% automatic" +
// "once you hook into straight-ahead aim, auto-aim UP for you in the air") AIR ASSIST (AA), while ACF owns the air aim: the thumb sets the intended pitch (the
// camera follows it); a target within AA.cone deg (3-D) of that aim line and the narrow horizontal cone (AA.hdeg) bends the shot AA.str of the way onto it;
// with the thumb at / near LEVEL (within AA.top deg) a target ABOVE her in the forward cone (up to AA.upMax deg) gets the FULL aim up (the camera tilts up to
// it). One pick per frame (acfPick, cached): the shot, the reticle (eased onto it) and the camera read the same. Nothing = the plain centre ray.
const AA = { on: true, cone: 13, str: .92, hdeg: 8, top: 10, upMax: 78, camUp: .75 };
try { const o = JSON.parse(localStorage.getItem('santa.aa') || 'null'); if (o) { if (o.on != null) AA.on = !!o.on; if (o.cone >= 3 && o.cone <= 30) AA.cone = +o.cone; if (o.str >= 0 && o.str <= 1) AA.str = +o.str; } } catch (e) {}
setTimeout(() => { if (typeof perfRow !== 'function') return; const d = document.createElement('div'); d.style.cssText = 'font:600 11px ui-monospace,monospace;color:#bff;padding:4px 6px;white-space:pre'; perfRow('PLAYER & MOVES', d); /* (1129) AIR AIM debug: thumb aim / centre-ray base / pick / its lead / the shot / the assist's delta (+ = up) */
  setInterval(() => { if (!d.isConnected || d.offsetParent === null) return; const g = ACF.dbg; d.textContent = 'AIR AIM  thumb ' + (ATP.pitch == null ? '-' : (ATP.pitch * 57.3).toFixed(0)) + '  base ' + (g.base ?? '-') + '  pick ' + (g.pick || '-') + ' lead ' + (g.lead ?? 0) + 'm  shot ' + (g.shot ?? '-') + '  delta ' + (g.delta ?? 0); }, 250); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const sv = () => { try { localStorage.setItem('santa.aa', JSON.stringify({ on: AA.on, cone: AA.cone, str: AA.str })); } catch (e) {} };
  const b = document.createElement('button'), l = () => b.textContent = 'AIR ASSIST: ' + (AA.on ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AA.on = !AA.on; sv(); l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { perfStep('AIR ASSIST CONE (deg)', () => AA.cone, x => { AA.cone = x; sv(); }, 1, 3, 30, x => x + ' deg'); perfStep('AIR ASSIST STRENGTH', () => AA.str, x => { AA.str = x; sv(); }, .05, 0, 1, x => Math.round(x * 100) + ' %'); } }, 0);
const _aaD = new THREE.Vector3(), _aaT = new THREE.Vector3();
function acfPickDbg() { const P = player, from = rfEye(), d = new THREE.Vector3(); acfCentreHit(d); d.sub(from).normalize(); return aimCands().filter(C => C.tier <= 2).map(C => { const pt = C.pt(), dx = pt.x - from.x, dz = pt.z - from.z, dy = pt.y - from.y, h = Math.hypot(dx, dz);
  const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - P.yaw), Math.cos(Math.atan2(dx, dz) - P.yaw))) * 57.3, t = new THREE.Vector3(dx, dy, dz).normalize();
  return { n: C.name, dist: +Math.hypot(h, dy).toFixed(1), off: +off.toFixed(1), pitch: +(Math.atan2(dy, h) * 57.3).toFixed(1), ang: +(Math.acos(clamp(t.dot(d), -1, 1)) * 57.3).toFixed(1), los: losClearR(from, pt, C.r || .6), aimPitch: +(Math.asin(d.y) * 57.3).toFixed(1) }; }); }
window._acfDbg = acfPickDbg; window._aimRegister = (...a) => aimRegister(...a); window._acfPick = () => { ACF.pkT = -1; const r = acfPick(); return r ? { up: r.up, pitch: +(r.pitch * 57.3).toFixed(1) } : { none: true, acf: acfOn(), aa: AA.on, atp: ATP.pitch }; };
function acfPick() { const fr = acfFrame(); if (ACF.pkT === fr) return ACF.pk; ACF.pkT = fr; ACF.pk = null; if (!AA.on || !airAimOn()) return null; const P = player;
  const from = rfEye(); acfCentreHit(_aaD); _aaD.sub(from).normalize(); /* the aim line the shot uses: her eye -> the centre ray's hit */ const upMode = ATP.pitch > -AA.top * Math.PI / 180; let best = null, bs = 1e9;
  const L0 = typeof AIMH !== 'undefined' ? AIMH.lead : false; if (typeof AIMH !== 'undefined') AIMH.lead = false; /* (1129) in the AIR the assist aims at a hero's body as drawn -- no lead (a jetting hero's lead put the shot metres over him) */
  try { for (const C of aimCands()) { if (C.tier > 2) continue; let pt; try { pt = C.pt(); } catch (e) { continue; } if (!pt) continue;
    const dx = pt.x - from.x, dz = pt.z - from.z, dy = pt.y - from.y, h = Math.hypot(dx, dz), dist = Math.hypot(h, dy); if (dist > PISTOL.assistR || dist < .8) continue;
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - P.yaw), Math.cos(Math.atan2(dx, dz) - P.yaw))); if (!(off < AA.hdeg * Math.PI / 180 || h < 2 || -dy > h * 1.2)) continue; /* (Dec 10) a target well BELOW her (steeper than ~50 deg) is judged by the 3-D cone round the aim line only -- looking straight down from height, its heading off her facing means nothing */
    const pitch = Math.atan2(dy, Math.max(h, .3)); let sc, up = false;
    if (upMode && pitch > .05) { if (pitch > AA.upMax * Math.PI / 180) continue; sc = dist; up = true; }
    else { _aaT.set(dx, dy, dz).normalize(); const ang = Math.acos(clamp(_aaT.dot(_aaD), -1, 1)); if (ang > AA.cone * Math.PI / 180) continue; sc = ang * 20 + dist * .02; }
    if (C.tier > 1 && best && best.C.tier === 1) continue; const over = C.tier === 1 && best && best.C.tier > 1;   /* (Dec 9) an enemy always beats a structure */
    if ((over || sc < bs) && losClearR(from, pt, C.r || .6)) { bs = sc; best = { pt: pt.clone(), C, up, pitch }; } } } finally { if (typeof AIMH !== 'undefined') AIMH.lead = L0; }
  ACF.pk = best; return best; }
// (his note on 1147: "aiming up and down is too sensitive" in the air) AIR PITCH SENS (AIRP): the pitch moves by the FINGER'S travel (its real screen y:
// the pad base trails the thumb, so oy + y * PAD_R) x AIRP.sens of the old slope (old: 90 deg per 2 pad radii), from wherever the aim already was (a re-grip
// inside ATP.keep carries on from the held pitch; a fresh one starts LEVEL): landing the thumb never jumps the pitch. Clamped to level .. straight down (the
// anchor slides at the clamp, so a reverse answers at once), then eased (AIRP.ease /s) so a jittery thumb never snaps the view. The assist, the one reticle and
// the auto-aim UP at flyers read ATP.pitch as before. OLD = the absolute map (the top = level, one pad radius below the landing point = straight down).
// Perf PLAYER & MOVES: AIR PITCH (SENS / OLD), AIR PITCH SENS, AIR PITCH EASE. Remembered: santa.airp.
// (his note on 1197: keep the 0.55x, but "if you press down, he should start aiming down and then it's like aiming up from there") AIR AIM START = SNAP TO PUSH:
// the push that latches the air aim (past FIRE.at from the landing point) sets the STARTING pitch from its direction: within 20 deg (AIRP.band) of straight up (forward) =
// level, within 20 deg of straight down = straight down, in between linear on the angle (sideways = -45, down-diagonal ~ -74). The view snaps there fast (AIRP.snapK /s for
// AIRP.snapT s), then the finger's travel fine-tunes it at AIRP.sens as before (so from straight down he sweeps UP). RELATIVE = 1197 (start from the held aim / level).
const AIRP = { on: 1, sens: .55, ease: 16, start: 1, snapK: 30, snapT: .15, band: .35 };   /* band: the push within this (rad, 20 deg) of straight up / down counts as fully forward / down */
try { const o = JSON.parse(localStorage.getItem('santa.airp') || 'null'); if (o) for (const k in AIRP) if (typeof o[k] === 'number') AIRP[k] = o[k]; } catch (e) {}
const airpSave = () => { try { localStorage.setItem('santa.airp', JSON.stringify(AIRP)); } catch (e) {} };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'AIR PITCH: ' + (AIRP.on ? 'SENS (finger travel, eased)' : 'OLD (absolute)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIRP.on = AIRP.on ? 0 : 1; airpSave(); l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { perfStep('AIR PITCH SENS (x the old slope)', () => AIRP.sens, x => { AIRP.sens = x; airpSave(); }, .05, .2, 1.5, x => x.toFixed(2) + 'x');
    { const c = document.createElement('button'), lc = () => c.textContent = 'AIR AIM START: ' + (AIRP.start ? 'SNAP TO PUSH (down = aim down)' : 'RELATIVE (1197)'); lc();
      c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIRP.start = AIRP.start ? 0 : 1; airpSave(); lc(); }); perfRow('PLAYER & MOVES', c); }
    perfStep('AIR PITCH EASE (/s, 0 = raw)', () => AIRP.ease, x => { AIRP.ease = x; airpSave(); }, 2, 0, 40, x => x.toFixed(0)); } }, 0);
// read every frame from the input (06 readInput, KORAJIN's stick): returns true while the thumb is the air aim
function atpRead(now) { const P = player, touch = pads.R.id !== null, ok = ATP.on && !P.grounded && isGun() && touch && !(typeof SCOPE !== 'undefined' && SCOPE.want) && !selecting;
  /* (1086, his on 1080: "I start a shot pressing UP, bring my finger DOWN, and it stops shooting between up and down") it engaged only while the thumb sat past
     FIRE.at from where it landed, so a slide from the top to the bottom dropped out passing the centre. Now an air shot LATCHES once the thumb goes past FIRE.at
     and holds until the thumb LIFTS (or she lands): firing / aiming never stops, and the pitch is the thumb's VERTICAL position on the pad (its y: the top =
     level, the landing point = -45, one pad radius below it = -90; linear, then the deadzone + the curve) -- the centre is just a point on the way. */
  if (!ok) ATP.latch = false; else if (!ATP.latch && Math.hypot(pads.R.x, pads.R.y) > FIRE.at && (airsFresh(pads.R.t0) || input.firing)) ATP.latch = true; /* (AIRS) a thumb held from the ground (the charge) / through a hit never latches the air aim; a shot already firing carries on */
  const adt = clamp((now - (ATP.tp || now)) / 1000, 0, .1); ATP.tp = now;
  if (ATP.latch && AIRP.on) { const fy = pads.R.oy + pads.R.y * PAD_R, H = Math.PI / 2;
    if (!ATP.rel) { ATP.rel = true; ATP.fy0 = fy; const held = now - ATP.t < ATP.keep * 1000 && ATP.last != null ? ATP.last : 0; ATP.cur = held; ATP.snapE = 0;
      if (AIRP.start && airsFresh(pads.R.t0)) { const th = Math.atan2(Math.abs(pads.R.x), -pads.R.y); /* (AIRS) only a press made in the air snaps to its push */ /* 0 = pushed straight up (forward), pi = straight down */
        ATP.a0 = -clamp((th - AIRP.band) / (Math.PI - 2 * AIRP.band), 0, 1) * H; ATP.snapE = AIRP.snapT; ATP.push = +(th * 57.3).toFixed(0); } else ATP.a0 = held; }
    let raw = ATP.a0 - (fy - ATP.fy0) / PAD_R * (Math.PI / 4) * AIRP.sens;
    if (raw > 0) { raw = 0; ATP.a0 = 0; ATP.fy0 = fy; } else if (raw < -H) { raw = -H; ATP.a0 = -H; ATP.fy0 = fy; }
    const ek = ATP.snapE > 0 ? AIRP.snapK : AIRP.ease; ATP.snapE -= adt; ATP.cur += (raw - ATP.cur) * (ek > 0 ? 1 - Math.exp(-ek * adt) : 1); ATP.raw = raw; ATP.pitch = ATP.last = ATP.cur; ATP.t = now;
    if (ATP.pitch < ATP.deep) P.downT = Math.max(P.downT || 0, .12); return true; }
  ATP.rel = false;
  if (ATP.latch) { let v = clamp((pads.R.y + 1) / 2, 0, 1); v = v <= ATP.dead ? 0 : (v - ATP.dead) / (1 - ATP.dead); v = Math.pow(v, ATP.curve); ATP.pitch = ATP.last = -v * Math.PI / 2; ATP.t = now;
    if (ATP.pitch < ATP.deep) P.downT = Math.max(P.downT || 0, .12); /* steep: her down-shot pose (+ its camera) */ return true; }
  ATP.pitch = !P.grounded && ATP.on && now - ATP.t < ATP.keep * 1000 ? ATP.last : null; return false; }
const RF_SEMI = ['rifle', 'shotgun', 'rpg', 'homing'] /* (build 822) + the rocket launcher, the seekers */, RF_PIS = ['pistol', 'dual'];
function relOn() { const w = weapon(); if (w === 'rpg' && typeof RKT2 !== 'undefined' && RKT2.mode === 'AUTO') return false; /* ROCKET FIRE: AUTO = hold fires (below) */ if (w === 'rpg' && typeof RKT2 !== 'undefined' && RKT2.mode === 'RELEASE') return true; /* (Dec 9) the rocket's own PRESS-RELEASE, whatever SEMI FIRE says */ return (RF_SEMI.includes(w) && RF.semi === 'RELEASE') || (RF_PIS.includes(w) && RF.pis === 'RELEASE'); }
function relFire(held) { const P = player, touch = pads.R.id !== null, dt = P.dtLast || .016;
  if (RF.pend > 0) { RF.pendT -= dt; if (P.fireCd > RF.cd0 + .001 || RF.pendT <= 0) { if (RF.pendT <= 0) RF.shotQ = -1; RF.pend--; RF.pendT = .35; } RF.cd0 = P.fireCd; if (RF.pend > 0) return true; }
  if (!relOn() || !isGun()) { RF.hold = false; RF.t = 0; return held; }
  /* (build 822, his: "locked on the one above me ... I bring my thumb down, the crosshair should go down, then I release. Right now bringing it down to the
     centre without releasing, she just doesn't fire") while held the lock is HERS (RF.holdC, taken from the reticle at the press): the thumb moving DOWN
     (out of the up zone) / back UP steps it to the next candidate that way on screen (rfStep; hysteresis .25 / .45); only a slide FAR down (past the
     pad's bottom, y > RF.cancelY) cancels; anywhere else on the pad keeps the hold, and the lift fires at the current lock */
  const up = -pads.R.y, farDown = touch && pads.R.y > RF.cancelY && !SCOPE.want && ATP.pitch == null; /* (ATP) down = aim down, not a cancel */ /* (build 891) scoped: the thumb aims, it never cancels (09f) */
  if ((held && touch) || (RF.hold && touch && !farDown)) { if (!RF.hold) { RF.hold = true; RF.t = 0; RF.clk = false; RF.holdC = XH.tgt && XH.tgtC && hConeOK(XH.tgtC.pt()) ? XH.tgtC : null; RF.zone = 'up'; RF.free.set(0, 0); RF.n = 2; scopeArm(); /* (build 917) a fresh scope trigger (09f) */ /* the reticle's preview runs on the next frame */ }
    RF.t += dt; RF.q = Math.min(1, RF.t / (weapon() === 'rifle' ? RF.tight * .75 : RF.tight)); input.aiming = true; if (RF.q >= 1 && !RF.clk) { RF.clk = true; const w = weapon(); if (!(w === 'rpg' && RKT2.mode === 'LOCK')) try { sfxLockClick(w); } catch (e) {} } /* (1623) the LOCK CLICK: ready (the perfect shot), once a hold (06) */ scopeHoldTick(); /* (build 891) the rifle held past SCOPE.hold: the SCOPE (09f) */
    if (SCOPE.want) { RF.holdC = null; player.shotPitch = SCOPE.pitch; player.shotT = clock; return false; } /* scoped: the scope's own 3-D aim, no lock / nudge */
    if (RF.holdC && (aimGone(RF.holdC) || !hConeOK(RF.holdC.pt()))) RF.holdC = null; if (!RF.holdC && XH.tgt && XH.tgtC && !aimGone(XH.tgtC) && hConeOK(XH.tgtC.pt())) RF.holdC = XH.tgtC; /* (build 823) never sticky sideways: out of the narrow cone = dropped, re-picked from what is in front of her */
    if (RF.holdC) { const tp = RF.holdC.pt(), e = rfEye(), h = Math.hypot(tp.x - e.x, tp.z - e.z); player.shotPitch = Math.atan2(tp.y - e.y, Math.max(h, .5)); player.shotT = clock; } /* her spine + arms tilt onto the lock's height (09 tpsPitch) */
    if (ATP.pitch != null) { RF.holdC = XH.tgtC && !aimGone(XH.tgtC) ? XH.tgtC : null; if (!RF.holdC) { player.shotPitch = ATP.pitch; player.shotT = clock; } return false; } /* (ATP) the lock follows the thumb's pitch (aimPri's pick around it) */
    if (RF.nudge && !(SCOPE.trig === 'CENTRE' && scopeGun())) { const z = up > .45 ? 'up' : up < .25 ? 'mid' : RF.zone; if (z !== RF.zone) { rfStep(z === 'mid' ? 1 : -1); RF.zone = z; } }
    return false; }
  if (RF.hold) { RF.hold = false; const lifted = !touch;                     /* the thumb came off: fire; slid FAR down while touching: cancel */
    if (lifted) { RF.relVolley = true; RF.lockC = RF.holdC || (XH.tgt && XH.tgtC && hConeOK(XH.tgtC.pt()) ? XH.tgtC : null); RF.lockFree = RF.lockC ? 0 : RF.free.y; RF.holdC = null; /* (build 821) the reticle's target, captured at the lift */ RF.shotQ = RF.q; RF.pend = weapon() === 'dual' ? 2 : 1; RF.pendT = .35; RF.cd0 = P.fireCd; RF.t = 0; if (scopeLift()) { RF.lockC = null; RF.lockFree = 0; RF.shotQ = 1; } /* (build 891) down the scope */ return true; }
    RF.t = 0; RF.q = 0; RF.holdC = null; scopeCancel(); sfxSet('ui', .3, .7, .75); } return held; }
/* (build 837, his on 834: "Guns that are supposed to be press-and-release, when you're aiming down in the air, start shooting automatically") the touch
   AIR DOWN-SHOT follows RF too: for a release gun (relOn: rifle / shotgun / rpg / homing, the pistol + dual on PISTOL = RELEASE) the held-down stick only
   AIMS down (the down reticle + the bend over the gun + the jet hover, RF.dsHold); the LIFT fires ONE down-shot (RF.dsPend: held open .35 s for the gun's
   cooldown, cleared by 10's down-shot branch when it fires, which stamps RF.downRelT = performance.now() ms for the camera's look-down linger). Sliding off the down zone
   or landing while held cancels. Automatics (and the keyboard X / gamepad paths) still spray. */
function relDown(ds) { const P = player, touch = pads.R.id !== null, dt = P.dtLast || .016;
  if (RF.dsPend > 0) { RF.dsPend -= dt; if (RF.dsPend > 0 && !P.grounded && isGun()) return true; RF.dsPend = 0; }
  if (!relOn()) { RF.dsHold = false; return ds; }
  if (ds && touch) { if (!RF.dsHold) { RF.dsHold = true; pads.R.pend = null; /* the hold is not also a slam flick */ } P.downT = Math.max(P.downT || 0, .12); return false; }
  if (RF.dsHold) { RF.dsHold = false; if (!touch && !P.grounded) { RF.dsPend = .35; return true; } }
  return false; }
// the thumb's step: the next candidate on screen that way (sy +1 = lower, -1 = higher), in view from the muzzle; none that way = a small free aim that way
function rfStep(sy) { const P = player, cur = RF.holdC, p0 = cur ? cur.pt().project(camera) : (XH.tgt || XH.pt).clone().project(camera), eye = P.pos.clone().addScaledVector(gravUp(P.pos, _v), MUZ.up);
  let best = null, bs = Infinity; for (const C of aimCands()) { if (cur && C.ref && C.ref === cur.ref) continue; const p = C.pt(); if (p.distanceTo(P.pos) > PISTOL.assistR || !hConeOK(p)) continue; /* (build 823) stacked targets in front of her only */ const v = p.clone().project(camera); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
    const dx = (v.x - p0.x) * innerWidth / 2, dy = -(v.y - p0.y) * innerHeight / 2, along = dy * sy; if (along < 18) continue; const sc = along + 2.2 * Math.abs(dx) + C.tier * 40; if (sc < bs && losClearR(eye, p, C.r)) { bs = sc; best = C; } }
  if (best) { RF.holdC = best; RF.free.set(0, 0); sfxSet('ui', .35, 1.25 + (sy > 0 ? -.15 : .15), 1.3 + (sy > 0 ? -.15 : .15)); } else { RF.free.y = clamp(RF.free.y + sy, -1, 1); sfxSet('ui', .2, .9, .95); } }
// (build 823) the narrow horizontal cone, for a WORLD point: in front of her within RF.hdeg deg of her heading (her local frame off the flat world), or the tiny close-in zone
function hConeOK(pW) { if (RF.mode === 'EASY') return true; /* (build 825) EASY: the lock follows its target sideways */ const P = player, flat = GF.kind === 'flat', p = flat ? pW : gfL(pW, new THREE.Vector3()), o = flat ? P.pos : GF.L, dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz);
  const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), fwd = dx * sy + dz * cy, lat = Math.abs(dx * cy - dz * sy), off = d < 1e-3 ? 0 : Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - P.yaw), Math.cos(Math.atan2(dx, dz) - P.yaw)));
  return (d >= .5 && off < RF.hdeg * Math.PI / 180 && fwd > 0) || (fwd > -.3 && lat < AIMPRI.lat && d < AIMPRI.latD); }
const rfEye = () => player.pos.clone().addScaledVector(gravUp(player.pos, _v), MUZ.up);
function relAim(dir, muzzle, kind) { /* the rocket: a release shot flies at the lock (no lead: it accelerates) */ const C = RF.lockC; if (!C || aimGone(C)) return; dir.copy(C.pt()).sub(muzzle).normalize(); if (RF.pend <= 1) RF.lockC = null; }
function relHoming(T) { if (!RF.relVolley) return T; RF.relVolley = false; const C = RF.lockC; if (RF.pend <= 1) RF.lockC = null; HOMING.relNow = true;
  if (!C || aimGone(C)) return []; /* (build 823) no lock: straight down the aim line (each seeker acquires the nearest ahead after a beat, 05 homingSteer) */
  const ref = { get alive() { return !aimGone(C); }, drop: 0, cy: 1e-6, get pos() { return C.pt(); } }; /* its own aim point: a barrel / prop / any registered target */
  return Array.from({ length: HOMING.n }, () => ({ ref, p: C.pt(), s: 0 })); } /* every seeker on the reticle's target */
function relShot(dir, GN, muzzle) { RF.nShot = (RF.nShot || 0) + 1; if (scopeShot(dir, muzzle) && !(RF.shotQ >= 0)) return GN; /* (build 891) the SCOPE's shot: its centre ray (09f) */
  if (!(RF.shotQ >= 0)) { if (RF.mode === 'EASY' && muzzle && !TPS.on && XH.tgt && XH.tgtC && !aimGone(XH.tgtC)) { const C = XH.tgtC, p = C.pt(), R = C.ref, v = (R && R.flyer && R.flyer.vel) || (R && R.wasp && R.wasp.vel) || (R && R.vel && R.vel.isVector3 ? R.vel : null), s = (GN.speed || 70) * BSPD.mult;
      let t = p.distanceTo(muzzle) / s; if (v) { for (let k = 0; k < 3; k++) t = _ls.copy(p).addScaledVector(v, t).distanceTo(muzzle) / s; p.addScaledVector(v, t); }
      dir.copy(p.sub(muzzle).normalize()); if (GN.spread) dir.add(new THREE.Vector3(rand(-1, 1), rand(-.5, .5), rand(-1, 1)).multiplyScalar(GN.spread)).normalize(); /* EASY: at the pick, the gun's own spread around it */ } return GN; } const q = RF.shotQ, perfect = q >= .999, C = RF.lockC; if (RF.pend <= 1) { RF.shotQ = -1; RF.lockC = null; }
  /* (build 821, his: "the crosshair goes onto them, I release, the gun shoots and it MISSES. Over and over") MEASURED: the release shot went down HER HEADING
     with only its pitch bent onto the target (the touch assist is up / down only) -- a flyer anywhere off that line inside the 6 deg cone (or sweeping
     across it) was missed sideways, and nothing LED it. Now a release shot with a lock is fired at the LOCKED target itself: its aim point at the lift,
     led for its velocity at the bullet's speed (the intercept), in 3-D. RF.lockOn = false: the old line (debug A/B). */
  let led = 0, off = 0; if (C && muzzle) { const tp = C.pt(), td = tp.sub(muzzle).normalize(); off = Math.acos(clamp(td.dot(dir), -1, 1)) * 57.3; } /* how far her own line was off the lock (deg) */
  if (C && muzzle && RF.lockOn && !aimGone(C)) { const p = C.pt(), R = C.ref, v = (R && R.flyer && R.flyer.vel) || (R && R.wasp && R.wasp.vel) || (R && R.vel && R.vel.isVector3 ? R.vel : null), s = (GN.speed || 70) * BSPD.mult;
    let t = p.distanceTo(muzzle) / s; if (v) { for (let k = 0; k < 3; k++) t = _ls.copy(p).addScaledVector(v, t).distanceTo(muzzle) / s; led = v.length() * t; p.addScaledVector(v, t); }
    dir.copy(p).sub(muzzle).normalize(); RF.lockD = p.distanceTo(muzzle); } else { RF.lockD = 0; if (RF.lockFree) dir.addScaledVector(gravUp(player.pos, _v), -RF.lockFree * .06).normalize(); /* no lock that way: the small free aim the reticle showed */ }
  RF.last = { off: +off.toFixed(1), tgt: C ? (C.ref && C.ref.flyer ? 'flyer' : C.ref && C.ref.wasp ? 'wasp' : C.ref && C.ref.kasa ? 'kasa' : C.name) : 'none', led: +led.toFixed(2), q: +q.toFixed(2), res: '...' }; rfChip();
  if (q < .3) { const s = .05 * (1 - q / .3); dir.add(new THREE.Vector3(rand(-1, 1), rand(-.5, .5), rand(-1, 1)).multiplyScalar(s)).normalize(); }
  const k = perfect ? 1.35 : q < .3 ? .85 : 1;
  sfxSet(weapon() === 'shotgun' ? 'rifle' : 'rifle', perfect ? .5 : .32, perfect ? .78 : .9, perfect ? .84 : .98); shk('gun', perfect ? .16 : .1);
  if (perfect) { sfxSet('ping', .45, 1.5, 1.6); RF.perfT = .3; }
  const life = RF.lockD ? Math.max(PISTOL.life, RF.lockD / ((GN.speed || 70) * BSPD.mult) + .2) : 0; /* (build 822) a far lock: the bullet lives long enough to get there (the pistol's .6 s is 42 m) */
  return Object.assign({}, GN, { dmg: GN.dmg * k, rf: perfect ? 2 : 1, rfC: C || null, life }); }
function rfChip() { const L = RF.last; if (!RF.chip || !L) return; RF.chip.textContent = 'LAST SHOT: ' + L.tgt + ' / ' + L.res + (L.led ? ' / led ' + L.led + ' m' : '') + ' / hold ' + Math.round(L.q * 100) + '%'; }
function rfTick(dt) { const P = player; RF.zk = damp(RF.zk, RF.hold ? 1 : 0, RF.hold ? 10 : 7, dt); RF.hitT = Math.max(0, RF.hitT - dt); RF.perfT = Math.max(0, RF.perfT - dt);
  if (!RF.el) { const box = document.createElement('div'); Object.assign(box.style, { position: 'fixed', left: '0', top: '0', width: '0', height: '0', pointerEvents: 'none', zIndex: 4, opacity: '0' });
    RF.legs = [0, 1, 2].map(i => { const l = document.createElement('div'); Object.assign(l.style, { position: 'absolute', width: '2px', height: '9px', marginLeft: '-1px', marginTop: '-4.5px', background: '#5ff3ff', borderRadius: '1px', boxShadow: '0 0 0 1px rgba(6,16,24,.75)' }); box.appendChild(l); return l; });
    document.body.appendChild(box); RF.el = box; }
  /* (build 825, his: "the RETICLE on when you're shooting ... pretty much any weapon, but only when you're actually shooting -- the automatic ones, it just pops up
     while you're shooting it") on touch it also shows while she FIRES any gun (and RF.fireHold s after), closed tight, on the same aim line / pick */
  if (input.firing && isGun() && !TPS.on && !input.downShot) RF.fireT = RF.fireHold; RF.fireT = Math.max(0, (RF.fireT || 0) - dt); const firing = RF.fireT > 0 && RF.fireOn;
  const show = (RF.hold || RF.perfT > 0 || firing) && !selecting && !TPS.on && !acfOn(); /* (1116) the air aim shows ONE reticle (the centre crosshair) */ if (!show) { if (RF.el.style.opacity !== '0') RF.el.style.opacity = '0'; return; }
  if ((RF.hold || firing) && !TPS.on && (RF.n = (RF.n || 0) + 1) % 3 === 0) { const up = gravUp(P.pos, new THREE.Vector3()), fw = gravDir(new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw))); /* its own preview of the assist's pick (the crosshair may be OFF) */
    const from = P.pos.clone().addScaledVector(up, MUZ.up), dir = fw.clone(); XH.tgt = null; try { gravLocalDo(() => aimY(from, dir)); } catch (e) {} XH.pt.copy(XH.tgt || from.addScaledVector(dir, 12)); }
  /* (build 822, his: "it jitters by about 10 pixels while moving") the point is LIVE (the held lock's own aim point, else the preview) and this runs off the FINAL
     camera of the frame (10, after gravOut) -- it ran in its own animation frame before the camera moved; the screen spot then follows damped */
  /* (build 823, his: "strictly up and down ... my reticle stays locked onto it even though another target is DIRECTLY IN FRONT of me") the reticle sits ON HER AIM
     LINE horizontally -- never slides sideways -- at the lock's distance, riding up / down to its height; unlocked, on the plain line 12 m out */
  const E = rfEye(), up = gravUp(P.pos, new THREE.Vector3()), fw = gravDir(new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw))), L = RF.hold && RF.holdC && !aimGone(RF.holdC) ? RF.holdC : (!RF.hold && firing && XH.tgt && XH.tgtC && !aimGone(XH.tgtC) ? XH.tgtC : null);
  const pt = E.clone(); if (L && RF.mode === 'EASY') pt.copy(L.pt()); /* EASY: on the target itself */ else if (L) { const tp = L.pt().sub(E), hu = tp.dot(up), hd = Math.max(1, tp.addScaledVector(up, -hu).length()); pt.addScaledVector(fw, hd).addScaledVector(up, hu); } else { pt.addScaledVector(fw, 12); if (RF.free.y) pt.addScaledVector(up, -RF.free.y * .06 * 12); }
  const v = pt.project(camera); if (v.z > 1) { RF.el.style.opacity = '0'; return; }
  const tx = (v.x + 1) / 2 * innerWidth, ty = (1 - v.y) / 2 * innerHeight; if (RF.sx < 0 || RF.el.style.opacity === '0') { RF.sx = tx; RF.sy = ty; } else { const a = 1 - Math.exp(-dt * 28); RF.sx += (tx - RF.sx) * a; RF.sy += (ty - RF.sy) * a; }
  const x = RF.sx, y = RF.sy, q = RF.hold ? RF.q : 1, r = 46 - 34 * (q * q * (3 - 2 * q)), c = RF.perfT > 0 ? '#ffffff' : q >= .999 ? '#e9fdff' : '#5ff3ff';
  RF.el.style.opacity = '1'; RF.el.style.transform = `translate(${x}px, ${y}px)`;
  RF.legs.forEach((l, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 3; l.style.transform = `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) rotate(${a * 57.3 + 90}deg)`; if (l.style.background !== c) l.style.background = c; }); }
setTimeout(() => { const mk = (lbl, click) => { const b = document.createElement('button'); b.textContent = lbl(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); click(); b.textContent = lbl(); }); perfRow('PLAYER & MOVES', b); };
  const sv = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) {} };
  mk(() => 'AIM ASSIST: ' + (RF.mode === 'EASY' ? 'EASY (lock-on)' : 'STRICT (up / down)'), () => { RF.mode = RF.mode === 'EASY' ? 'STRICT' : 'EASY'; sv('santa.aimease', RF.mode); });
  mk(() => 'RETICLE WHILE FIRING: ' + (RF.fireOn ? 'ON' : 'OFF'), () => { RF.fireOn = !RF.fireOn; sv('santa.rffire', RF.fireOn ? '1' : '0'); });
  mk(() => 'H ASSIST ' + RF.hdeg + ' deg', () => { RF.hdeg = RF.hdegs[(RF.hdegs.indexOf(RF.hdeg) + 1) % RF.hdegs.length]; sv('santa.rfhdeg', RF.hdeg); });
  mk(() => 'NUDGE LOCK: ' + (RF.nudge ? 'ON' : 'OFF'), () => { RF.nudge = !RF.nudge; sv('santa.rfnudge', RF.nudge ? '1' : '0'); });
  mk(() => 'SEMI FIRE: ' + (RF.semi === 'RELEASE' ? 'RELEASE' : 'HOLD-REPEAT'), () => { RF.semi = RF.semi === 'RELEASE' ? 'REPEAT' : 'RELEASE'; sv('santa.rfsemi', RF.semi); });
  mk(() => 'PISTOL: ' + RF.pis, () => { RF.pis = RF.pis === 'RELEASE' ? 'REPEAT' : 'RELEASE'; sv('santa.rfpis', RF.pis); });
  mk(() => 'RETICLE TIGHTEN TIME ' + RF.tight + ' s', () => { RF.tight = RF.tights[(RF.tights.indexOf(RF.tight) + 1) % RF.tights.length]; sv('santa.rftight', RF.tight); });
  mk(() => 'AIM ZOOM ' + Math.round(RF.zoom * 100) + '%', () => { RF.zoom = RF.zooms[(RF.zooms.indexOf(RF.zoom) + 1) % RF.zooms.length]; sv('santa.rfzoom', RF.zoom); });
  { const c = RF.chip = document.createElement('button'); c.textContent = 'LAST SHOT: -'; c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); }); perfRow('PLAYER & MOVES', c); } /* (build 821) the readout */
  if (window.JAX) window.JAX.RF = RF; }, 0);
// (build 818, his: "when you're shooting and then flick left or right on the left stick she does a side flip ... but she's shooting, and in the flip pose her
// arms are not outstretched, so the guns don't look like they're aiming forward. Make sure her arms are always pointing forward even when she's flipping, if
// she's shooting ... with dual wield you'd have both") AIM THROUGH FLIPS: while she FIRES in any air flip (P.aflip: the side-flip roll, the backflip / evade
// dodge, the double-jump flips, the jet-feet barrel rolls), after the flip has turned her body and every other pose layer has run (the last step of the pose
// window, 10), each gun arm is solved in WORLD space onto the aim line -- the shoulder's two-bone IK (ik2) reaching along it, then the hand turned so the real
// barrel lies on it -- so the arms counter-rotate while the body spins round them (the John Woo roll). Both arms with the duals (the left gun follows its
// re-aimed hand); a rifle / long gun takes it part way (AFT.longK) so the support hand stays near it. CLEARANCE: the hand target is pushed out of a
// AFT.clr m radius round her spine line (hips -> chest) so nothing passes through the body (AFT.minClr: the least hand / elbow distance seen, debug).
// Eased in / out over ~.08 s (AFT.rate). Mid-flip the shot leaves the REAL gun's muzzle (safeMuzzle trusts it while AFT.active). AIM THROUGH FLIPS: ON / OFF.
const AFT = { on: true, k: 0, rate: 30, active: false, clr: .24, longK: .6, minClr: 9 }; try { if (localStorage.getItem('santa.aft') === '0') AFT.on = false; } catch (e) {}
const _afS = new THREE.Vector3(), _afE = new THREE.Vector3(), _afH = new THREE.Vector3(), _afA = new THREE.Vector3(), _afT = new THREE.Vector3(), _afP = new THREE.Vector3(), _afC = new THREE.Vector3(), _afU = new THREE.Vector3(), _afQ = new THREE.Quaternion(), _afM = new THREE.Matrix4(), _afM2 = new THREE.Matrix4();
const _afD1 = new THREE.Vector3(), _afD2 = new THREE.Vector3();
function afSegDist(p, a, b, out) { const ab = _afD1.subVectors(b, a), t = clamp(_afD2.subVectors(p, a).dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1); out.copy(a).addScaledVector(ab, t); return p.distanceTo(out); } /* own temps: p may be any of the _af vectors */
function flipArmAim(dt) { const P = player, rc = RECS[charId];
  const gunHeld = isGun() && !isTube() && (isPis() ? pistol.visible : isLong());
  const want = AFT.on && gunHeld && !!P.aflip && !P.grounded && !P.kd && !(P.downT > 0) && !selecting && (input.firing || P.fireCd > -.25) ? 1 : 0;
  AFT.k = damp(AFT.k, want, AFT.rate, dt); AFT.active = AFT.k > .02; if (!AFT.active || !model || !B.RightArm || !B.RightForeArm || !B.RightHand || !rc) return;
  model.updateMatrixWorld(true); if (!rc.hipsB) rc.scene.traverse(o => { if (o.isBone && /Hips$/.test(o.name)) rc.hipsB = o; });
  const hips = rc.hipsB ? rc.hipsB.getWorldPosition(new THREE.Vector3()) : P.pos.clone().setY(P.pos.y + 1), chest = spine2 ? spine2.getWorldPosition(new THREE.Vector3()) : hips.clone().setY(hips.y + .5);
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), long = isLong(), sides = [['Right', 1]]; if (weapon() === 'dual' && pistolL.visible && B.LeftArm && B.LeftForeArm && B.LeftHand) sides.push(['Left', -1]);
  for (const [sd, sg] of sides) { const UA = B[sd + 'Arm'], FA = B[sd + 'ForeArm'], HA = B[sd + 'Hand'];
    UA.getWorldPosition(_afS); FA.getWorldPosition(_afE); HA.getWorldPosition(_afH);
    if (TPS.on && TPS.tgt) _afA.subVectors(TPS.tgt, _afS).normalize(); else { const ap = P.aimWant ?? P.tpsPitch ?? 0; _afA.set(fx * Math.cos(ap), Math.sin(ap), fz * Math.cos(ap)); } /* the aim line (her frame = the world in the pose window) */
    const L = _afS.distanceTo(_afE) + _afE.distanceTo(_afH), k = AFT.k * (long ? AFT.longK : 1);
    _afT.copy(_afS).addScaledVector(_afA, L * .93).addScaledVector(_afC.set(-fz, 0, fx), sg * .06); /* out along the line, a touch to its own side */
    { const d = afSegDist(_afT, hips, chest, _afC); if (d < AFT.clr) { const o = _afP.subVectors(_afT, _afC); if (o.lengthSq() < 1e-6) o.subVectors(_afS, _afC); _afT.copy(_afC).addScaledVector(o.normalize(), AFT.clr); } } /* never through her body */
    const tgt = _afH.clone().lerp(_afT, k), out = _afP.subVectors(_afS, chest).normalize(), bu = _afU.subVectors(chest, hips).normalize(), pole = out.clone().addScaledVector(bu, -.7);
    const LM0 = sd === 'Left' ? _afM.copy(HA.matrixWorld) : null;
    ik2(UA, FA, HA, tgt, pole); model.updateMatrixWorld(true);
    // the barrel onto the line (the grip's barrel when the grip is on; else the hand's -X: his guns' joint frame)
    let bar = null; if (sd === 'Right') { if ((gripPis() || gripDual()) && gripBarrel('Right', _afC)) bar = _afC; else { const wr = handBone(); wr.getWorldQuaternion(_wq); bar = _afC.set(-1, 0, 0).applyQuaternion(_wq); } }
    else bar = _afC.set(-1, 0, 0).transformDirection(_afM2.copy(LM0).invert().premultiply(HA.matrixWorld).multiply(pistolL.matrix));
    _afQ.setFromUnitVectors(bar.normalize(), _afA); _afQ.slerp(_dI.identity(), 1 - AFT.k * (long ? .75 : 1)); HA.getWorldQuaternion(_wq); HA.parent.getWorldQuaternion(_pq);
    HA.quaternion.copy(_pq.invert().multiply(_afQ.multiply(_wq))); HA.updateMatrixWorld(true);
    if (sd === 'Left') { _afM2.copy(LM0).invert().premultiply(HA.matrixWorld); pistolL.matrix.premultiply(_afM2); } /* the reflected left gun rides its re-aimed hand */
    // clearance (debug): the hand + the elbow to her spine line
    if (AFT.k > .9) { HA.getWorldPosition(_afH); FA.getWorldPosition(_afE); const dh = afSegDist(_afH, hips, chest, _afT), de = afSegDist(_afE, hips, chest, _afT); if (Math.min(dh, de) < AFT.minClr) { AFT.minClr = Math.min(dh, de); AFT.minWho = dh < de ? 'hand' : 'elbow'; } } } }
setTimeout(() => { const b = document.createElement('button'), l = () => b.textContent = 'AIM THROUGH FLIPS: ' + (AFT.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AFT.on = !AFT.on; try { localStorage.setItem('santa.aft', AFT.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); if (window.JAX) { window.JAX.AFT = AFT; window.JAX.flipStart = flipStart; window.JAX.pistol = pistol; window.JAX.pistolL = pistolL; window.JAX.setWeapon = setWeapon; window.JAX.WEAPONS = WEAPONS; } }, 0);
// (his, Dec 7: "when you're dual wielding and you jump and she rolls / flips, her arms and guns stay pointing forward and don't rotate with her body")
// AIM IN FLIPS: RIDE BODY. The aim layers (aimChest, gunArmAim, dualAim / dualReady, the one-hand pistol, AFT above) solve the gun arms in WORLD space, so
// in a flip the body spun round arms held on the aim line. Now: the arms' LOCAL rotations are snapshotted as the animation left them (the tuck), right
// before the pose window (10: flipRideSnap), and after the last aim layer (flipRideApply) they are blended back onto that snapshot by AFR.k -- in for any
// flip / roll / mount flip (AFR.inT .08 s), out once it ends (AFR.outT .15 s, aimed again): the arms ride her body through the turn. The left pistol (placed
// by matrix from its hand) takes the hand's change. Shots still go down the camera line. HOLD AIM = the old way. A straight jump: nothing changes.
const AFR = { on: true, k: 0, inT: .08, outT: .15, snap: [], bones: null }; try { if (localStorage.getItem('santa.afr') === '0') AFR.on = false; } catch (e) {}
function afrBones() { const L = []; for (const n of ['RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand']) if (B[n]) L.push(B[n]); return L; }
function afrWant() { const P = player; return AFR.on && !selecting && !!model && (!!P.aflip || P.rollT > 0 || (typeof flipMountActive === 'function' && flipMountActive())); }
function flipRideSnap(dt) { AFR.k = afrWant() ? Math.min(1, AFR.k + dt / AFR.inT) : Math.max(0, AFR.k - dt / AFR.outT); if (AFR.k <= 0) return; const L = AFR.bones = afrBones();
  for (let i = 0; i < L.length; i++) (AFR.snap[i] || (AFR.snap[i] = new THREE.Quaternion())).copy(L[i].quaternion); }
const _afrM = new THREE.Matrix4(), _afrM2 = new THREE.Matrix4();
function flipRideApply() { if (AFR.k <= 0 || !AFR.bones) return; const L = AFR.bones, e = AFR.k * AFR.k * (3 - 2 * AFR.k), lh = B.LeftHand, dual = weapon() === 'dual' && pistolL.visible && lh;
  if (dual) { lh.updateMatrixWorld(true); _afrM.copy(lh.matrixWorld); }
  for (let i = 0; i < L.length; i++) L[i].quaternion.slerp(AFR.snap[i], e); model.updateMatrixWorld(true);
  if (dual) { _afrM2.copy(_afrM).invert().premultiply(lh.matrixWorld); pistolL.matrix.premultiply(_afrM2); pistolL.matrixWorldNeedsUpdate = true; } }   /* the reflected left gun rides its hand */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'AIM IN FLIPS: ' + (AFR.on ? 'RIDE BODY (arms turn with her)' : 'HOLD AIM (old: arms held on the aim)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AFR.on = !AFR.on; try { localStorage.setItem('santa.afr', AFR.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b); }, 0);
function dualTick() { const on = weapon() === 'dual' && model && !selecting && pistol.visible && pisHome === handBone();
  pistolL.visible = on; if (!on) { if (!pisOneUse()) player.dualK = 0; player.dualR = 0; return; } /* (906) NOT while the one-hand pistol owns dualK: zeroing it every frame pinned that hold at one damp step (.36) -- the arm ~30 % up, the clip's RIFLE grip showing */ const rec = RECS[charId]; if (!rec || !rec.restMQ) return; dualReady(player.dtLast || .016); dualAim(player.dtLast || .016); flourishArm(); celeArm(); /* (the swap flourish's arm + the kill celebration's (12c), before the mirror) */
  if (!rec.dualB) { rec.dualB = DUALARM.map(([r, l]) => { let R = null, L = null; rec.scene.traverse(o => { if (o.isBone && o.name.endsWith(r)) R = o; if (o.isBone && o.name.endsWith(l)) L = o; }); return [R, L]; }).filter(p => p[0] && p[1]); }
  // (his: "when she RUNS, both of her arms are running at the same offset, so she's swinging both arms forward and both arms back instead of one
  // at a time"): the left arm no longer COPIES the right arm's animated swing. Each left bone's mirrored target (T) is blended with its own clip
  // pose by k = player.dualK (0 running free -> the clip's own left-arm swing, opposite phase; 1 aiming / firing -> the code aim pose, mirrored).
  // The left HAND always takes the mirrored grip, but relative to ITS OWN forearm, and the left gun rides the left hand (its offset from the
  // mirrored hand, measured each frame), so the gun swings with the arm that holds it.
  model.updateMatrixWorld(true); const qm = rec.scene.getWorldQuaternion(_mpq.clone()), qmi = qm.clone().invert(), k = Math.max(player.dualK || 0, FLOUR.w || 0, CELE.w || 0); /* rec.restMQ is in the SCENE's frame (a model wrapper may turn it -- CYANIDE 03's does) */
  /* (his: "the bullets always seem to come out of the centre of mass ... There need to be TWO STREAMS"): the mirror plane is HER centre plane, measured --
     the model axis her shoulders lie along (CYANIDE 03's model frame is not the old one's: it was +Z there, so the "left" gun sat beside the right one) */
  if (rec.mirAx == null && B.LeftArm && B.RightArm) { const a = rec.scene.worldToLocal(B.RightArm.getWorldPosition(new THREE.Vector3())), b = rec.scene.worldToLocal(B.LeftArm.getWorldPosition(new THREE.Vector3()));
    const d = a.sub(b), ax = [Math.abs(d.x), Math.abs(d.y), Math.abs(d.z)]; rec.mirAx = ax.indexOf(Math.max(...ax)); }
  const MA = rec.mirAx ?? 0, mq = q => MA === 0 ? q.set(q.x, -q.y, -q.z, q.w) : MA === 1 ? q.set(-q.x, q.y, -q.z, q.w) : q.set(-q.x, -q.y, q.z, q.w); /* a turn reflected across the plane normal to axis MA */
  const DB = rec.dualB, T = [], C = [];
  for (const [R, L] of DB) { const rR = rec.restMQ.get(R.name), rL = rec.restMQ.get(L.name); if (!rR || !rL) { T.push(null); C.push(null); continue; }
    R.getWorldQuaternion(_mq); _mq.premultiply(qmi).multiply(_mq2.copy(rR).invert()); mq(_mq); /* the right bone's turn, mirrored across her centre plane */
    T.push(_mq.clone().multiply(rL).premultiply(qm)); C.push(L.getWorldQuaternion(new THREE.Quaternion())); }
  const last = DB.length - 1;
  for (let i = 0; i < DB.length; i++) { const L = DB[i][1]; if (!T[i]) continue; let w;
    if (i === last) w = C[i].clone().slerp(T[i], k); /* (build 400) free: her OWN hand -- the mirror only while aiming */ else if (false) w = T[i]; /* hand: the mirrored grip -- the right hand is held barrel-forward (dualAim), so its mirror is too (build 262: was a reused temp, the left gun pointed anywhere) */
    else w = C[i].clone().slerp(T[i], k);
    L.parent.getWorldQuaternion(_mq2); L.quaternion.copy(_mq2.invert().multiply(w)); L.updateMatrixWorld(true); }
  /* (the turn mirror alone is not enough on every rig -- CYANIDE 03's left hand landed by her centre line): the LEFT HAND is put on the mirror of the
     right hand's POSITION by IK, the elbow out + down on her left (her left = (fz, 0, -fx)) -- k-weighted, so a free run keeps the clip's own swing */
  if (k > .01 && B.LeftArm && B.LeftForeArm && B.LeftHand && B.RightHand) { const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
    const n0 = _a.set(MA === 0 ? 1 : 0, MA === 1 ? 1 : 0, MA === 2 ? 1 : 0).applyQuaternion(qm).normalize(), c0 = B.RightArm.getWorldPosition(new THREE.Vector3()).add(B.LeftArm.getWorldPosition(new THREE.Vector3())).multiplyScalar(.5);
    const rh = B.RightHand.getWorldPosition(new THREE.Vector3()), want = rh.clone().addScaledVector(n0, -2 * rh.clone().sub(c0).dot(n0));
    const lh = B.LeftHand.getWorldPosition(new THREE.Vector3()); ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, lh.lerp(want, k), new THREE.Vector3(fz * DUALPOSE.out, -DUALPOSE.down, -fx * DUALPOSE.out)); B.LeftHand.updateMatrixWorld(true);
    if (T[last]) { B.LeftHand.parent.getWorldQuaternion(_mq2); B.LeftHand.quaternion.copy(_mq2.invert().multiply(T[last])); B.LeftHand.updateMatrixWorld(true); } }
  /* (build 375) the LEFT hand turned so ITS grip's barrel points as the right one's MIRROR (forward out of her left fist) -- free or aiming */
  if (gripDual() && B.LeftHand && B.RightHand) { const n0 = _a.set(MA === 0 ? 1 : 0, MA === 1 ? 1 : 0, MA === 2 ? 1 : 0).applyQuaternion(qm).normalize().clone();
    const rb = gripBarrel('Right', new THREE.Vector3()), lb = gripBarrel('Left', new THREE.Vector3());
    if (rb && lb && k > .01) { const want = rb.addScaledVector(n0, -2 * rb.dot(n0)).normalize(); _dQ.setFromUnitVectors(lb, want); _dQ.slerp(_dI.identity(), 1 - k); /* (build 400) aiming only */ B.LeftHand.getWorldQuaternion(_wq); B.LeftHand.parent.getWorldQuaternion(_pq);
      B.LeftHand.quaternion.copy(_pq.invert().multiply(_dQ.multiply(_wq))); B.LeftHand.updateMatrixWorld(true); } }
  // the left gun: the right pistol reflected across her centre plane, carried by the LEFT HAND
  if (!pistolL.children.length) { for (const c of pistol.children) if (c !== muzzleFlash) pistolL.add(c.clone(true)); pistolL.add(muzzleFlashL); muzzleFlashL.position.set(-.3, .09, 0); }
  /* (build 572, his: the LEFT gun's flash "shoots straight LEFT (sideways) instead of straight forward out of the barrel"): it was cloned from the right flash
     BEFORE the pistol model loaded (the procedural gun's barrel is +Z; the model's is -X, and only the right flash was re-turned then) -- now it sits and faces
     exactly as the right one does on its gun, every frame (its own random spin about the barrel kept) */
  muzzleFlashL.position.copy(muzzleFlash.parent === pistol ? muzzleFlash.position : (PISTOL.glb ? _b.set(-.3, .09, 0) : _b.copy(PISTOL.muzzle).add(_cc.set(0, 0, .06))));
  muzzleFlashL.rotation.set(0, PISTOL.glb ? -Math.PI / 2 : 0, muzzleFlashL.rotation.z);
  pistol.updateMatrixWorld(true); const n = _a.set(MA === 0 ? 1 : 0, MA === 1 ? 1 : 0, MA === 2 ? 1 : 0).applyQuaternion(qm).normalize();
  const p = B.LeftArm && B.RightArm ? B.RightArm.getWorldPosition(_b).add(B.LeftArm.getWorldPosition(_cc)).multiplyScalar(.5) : model.getWorldPosition(_b), d = 2 * p.dot(n); /* through her shoulders' middle */
  _mR.set(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, d * n.x, -2 * n.y * n.x, 1 - 2 * n.y * n.y, -2 * n.y * n.z, d * n.y, -2 * n.z * n.x, -2 * n.z * n.y, 1 - 2 * n.z * n.z, d * n.z, 0, 0, 0, 1);
  pistolL.matrix.multiplyMatrices(_mR, pistol.matrixWorld); /* G' = the reflected gun */
  const RH = DB[last][0], LH = DB[last][1];
  if (T[last] && RH && LH && k <= .5) { /* free: it rides her left hand; aiming (k > .5): exactly the right gun's mirror -- TWO STREAMS, symmetric */ const hp = RH.getWorldPosition(new THREE.Vector3()).applyMatrix4(_mR), hs = LH.getWorldScale(new THREE.Vector3());
    _mH.compose(hp, T[last], hs).invert(); _mO.multiplyMatrices(_mH, pistolL.matrix); /* the gun's offset from the mirrored hand */
    pistolL.matrix.multiplyMatrices(LH.matrixWorld, _mO); }
  if (gripDual() && gripWorld('Left', _gW)) pistolL.matrix.copy(_gW); /* (build 375) THE GRIP: built off her LEFT hand's own bones */
  pistolL.updateMatrixWorld(true); }
const _mH = new THREE.Matrix4(), _mO = new THREE.Matrix4();
// (debug, JAX.dualAngles) each gun's barrel (its -X) vs the line from its muzzle to the crosshair's point, in degrees -- should be < ~5 while firing
function dualAngles() { const out = {}; for (const [k, g] of [['R', pistol], ['L', pistolL]]) { g.updateMatrixWorld(true); const m = PISTOL.muzzle.clone().applyMatrix4(g.matrixWorld);
  const b = new THREE.Vector3(-1, 0, 0).transformDirection(g.matrixWorld), a = TPS.tgt ? TPS.tgt.clone().sub(m).normalize() : new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
  const f = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw)); out[k] = +(Math.acos(clamp(b.dot(a), -1, 1)) * 57.3).toFixed(1); out[k + 'fwd'] = +(Math.acos(clamp(b.dot(f), -1, 1)) * 57.3).toFixed(1); out[k + 'b'] = b.toArray().map(v => +v.toFixed(2)); }
  out.k = +(player.dualK || 0).toFixed(2); out.vis = pistolL.visible; return out; }
function pistolDraw(right, fwd) {
  const P = player, rec = RECS[charId], wr = handBone();
  if (!rec) return;
  // in the hand while it is the weapon (and the pickaxe / a throw is not using that hand); otherwise back in the thigh mount
  const inHand = isPis() && wr && !pick.visible && !(P.throwT < THROW.end) && !QN.held;
  const home = inHand ? wr : rec.holster;
  if (home && pisHome !== home) {
    home.add(pistol); pisHome = home;
    // HIS pistol (models/guns/pistol.glb) is authored IN weapon_root_right's frame: zeroed on the joint, as placed in Cinema 4D. In the thigh
    // mount it is turned back into the mount's gun frame (barrel +Z, grip -Y) by the inverse of PISTOL.grip.
    if (inHand) { if (PISTOL.glb) { pistol.scale.set(1, 1, 1); pistol.quaternion.identity(); } else { const ws = wr.getWorldScale(_a); pistol.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); pistol.quaternion.copy(PISTOL.grip); } }
    else { pistol.scale.set(1, 1, 1); if (PISTOL.glb) pistol.quaternion.copy(PISTOL.grip).invert(); else pistol.quaternion.identity(); }
    pistol.position.set(0, 0, 0);
  }
  pistol.visible = !!home;
  if (inHand && gripPis() && gmStd() && rec.wR && pistol.parent === rec.wR) { gunMountP().decompose(pistol.position, pistol.quaternion, pistol.scale); if (typeof geJoint === 'function') geJoint(pistol); GRIP.applied = true; } /* (R0-H4 V2) STANDARD: on its own joint the gun's local IS the mount (joint o M) -- set it, not re-derived from the joint's world each frame (that read came back turned on some frames: his V2 pistol on the back of the hand) */
  else if (inHand && gripPis() && gripWorld('Right', _gW)) { pistol.parent.updateWorldMatrix(true, false); _gL.copy(pistol.parent.matrixWorld).invert().multiply(_gW); _gL.decompose(pistol.position, pistol.quaternion, pistol.scale); GRIP.applied = true; } /* (build 375) THE GRIP off her right hand */
  else if (GRIP.applied && inHand) { GRIP.applied = false; pistol.position.set(0, 0, 0); pistol.scale.set(1, 1, 1); if (PISTOL.glb) pistol.quaternion.identity(); else pistol.quaternion.copy(PISTOL.grip); } /* back on his joint (the single pistol) */
  // THE DRAW: the right hand out to the holster and back, peaking when the weapon changes (SWAP.half)
  if (P.swapPis && P.swapT < SWAP.half * 2 && !P.kd && rec.holster && B.RightHand && !(flourLive() && P.swapT >= SWAP.half)) { /* (the flourish owns the way back up) */
    const u = P.swapT / (SWAP.half * 2), k = Math.sin(Math.PI * Math.min(1, u * 1.15)); // a touch early so it lingers at the leg
    rec.holster.getWorldPosition(_t).addScaledVector(right, .02);
    B.RightHand.getWorldPosition(_cc); const target = _cc.clone().lerp(_t, k);
    ik2(B.RightArm, B.RightForeArm, B.RightHand, target, right.clone().addScaledVector(fwd, -.6).add(new THREE.Vector3(0, .2, 0)));
  }
}
// bullets: a short neon streak, swept a step at a time; a block chips out, a golem takes a hit, a barrel lights
const bullets = [];
const bulGeo = new THREE.BoxGeometry(.025, .025, .55); bulGeo.translate(0, 0, -.27);
const bulMat = new THREE.MeshBasicMaterial({ color: 0x9effe0, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false });
{ const w = new THREE.Mesh(bulGeo, bulMat); w.visible = false; scene.add(w); } // warmAll compiles its shader at boot (no hitch on the first shot)
// THE MUZZLE FLASH (his, build 54): a shaped four-point star at the muzzle (two crossed planes, a new roll and size each shot) for ~50 ms,
// and a warm light that kicks the surroundings for the same instant (made at boot, never added later -- that would recompile shaders)
const flashTex = (() => { const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.25, 'rgba(255,220,120,.9)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? N * .13 : N * .5; g.lineTo(N / 2 + Math.cos(a) * r, N / 2 + Math.sin(a) * r); } g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const flashMat = new THREE.MeshBasicMaterial({ map: flashTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, color: 0xffffff });
const muzzleFlash = new THREE.Group();
// (build 83, his: "a stylized muzzle flash... like the orb explosions... 3-D triangles, glowing"): a forward SPIKE (two crossed golden
// blades), six angled BLADES fanned round it (magenta / cyan), a white-hot DIAMOND core; it pops (grows then shrinks) over FLASH.t
{ const add = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const tri = (w, L, z0 = 0) => new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-w, 0, z0), new THREE.Vector3(w, 0, z0), new THREE.Vector3(0, 0, z0 + L)]);
  const gold = add(0xffc23a, 2.4), mag = add(0xff3ad2, 2.2), cy = add(0x36f4ff, 2.2), core = add(0xffffff, 3);
  const spike = tri(.045, .62); for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(spike, gold); m.rotation.z = r; muzzleFlash.add(m); }
  const blade = tri(.035, .3, .02);
  for (let k = 0; k < 6; k++) { const piv = new THREE.Group(); piv.rotation.z = k * Math.PI / 3; const m = new THREE.Mesh(blade, k % 2 ? mag : cy); m.rotation.x = -.62; m.rotation.z = Math.PI / 2; piv.add(m); muzzleFlash.add(piv); }
  const d = new THREE.Mesh(new THREE.OctahedronGeometry(.07, 0), core); d.scale.set(1, 1, 1.6); muzzleFlash.add(d); }
muzzleFlash.visible = false; pistol.add(muzzleFlash); muzzleFlash.position.copy(PISTOL.muzzle).add(new THREE.Vector3(0, 0, .06));
const flashLight = new THREE.PointLight(0xffc070, 0, 7, 1.8); scene.add(flashLight);
let flashT = 0, flashS = 1, flashTL = 0, flashSL = 1;
const FLASH = { t: .065 };
// (his: "it seems like one trigger fires both guns, I can't really tell"): the LEFT gun has its OWN flash (muzzleFlashL on pistolL, its own timer)
const muzzleFlashL = muzzleFlash.clone(true); muzzleFlashL.visible = false;
const flashPop = (F, t, s) => { const on = t > 0; F.visible = on; if (on) { const u = 1 - t / FLASH.t; F.scale.setScalar(Math.max(.05, s * (.55 + .9 * Math.sin(Math.min(1, u * 1.25) * Math.PI)))); } };
function updateFlash(dt) { flashT -= dt; flashTL -= dt; const m = Math.max(flashT, flashTL); flashLight.intensity = m > 0 ? 10 * (m / FLASH.t) : 0;
  flashPop(muzzleFlash, flashT, flashS); flashPop(muzzleFlashL, flashTL, flashSL); }
// GUN HIT FEEL (build 180, his: "flashes on the MESH, never a sphere / bubble around it"): every enemy material gets the same kind of hit term as
// her body (hitPatch, build 175) -- but driven by EHIT's 4 shared SLOTS (world point + strength + spot radius + body radius), so a hit lights only
// the fragments NEAR the point it landed: a white-cyan hot spot that blooms out + a cyan fresnel rim over that enemy's body. Shared uniforms, no
// material per hit; a slot follows the enemy it hit (offset from G.pos). Each hit also throws a spark-sheet burst + a little impact puff, a hit-stop
// + shake scaled by damage, a clean recorded hit; a KILL is a bigger beat (a bright flash where it stood, a wider burst, a longer stop + kick).
const EHIT = { n: 4, decay: 9, kill: { hs: .085, shake: .3 } };
const EHU = { uEH: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -999, 0, 0)) }, uER: { value: [.1, .1, .1, .1] }, uEB: { value: [1, 1, 1, 1] } };
EHIT.slots = Array.from({ length: 4 }, () => ({ G: null, off: new THREE.Vector3(), p: new THREE.Vector3(), k: 0, r: .05, r1: .3, grow: 2.4 }));
function ehitPatch(m) { if (!m || m.userData.hitE || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial)) return; m.userData.hitE = 1;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, EHU);
    sh.vertexShader = 'varying vec3 vEW;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vEW = (modelMatrix * vec4(transformed, 1.)).xyz;\n#include <project_vertex>');
    sh.fragmentShader = 'uniform vec4 uEH[4]; uniform float uER[4]; uniform float uEB[4]; varying vec3 vEW;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      { float rim = pow(max(0., 1. - abs(dot(normalize(normal), normalize(vViewPosition)))), 2.); vec3 eh = vec3(0.);
        for (int i = 0; i < 4; i++) { vec3 dv = vEW - uEH[i].xyz; float d2 = dot(dv, dv);
          float spot = exp(-d2 / max(uER[i] * uER[i], .0001)), body = exp(-d2 / max(uEB[i] * uEB[i], .0001));
          eh += (vec3(2.4, 2.9, 3.) * spot * 1.6 + vec3(.3, 1.6, 2.2) * rim * body + vec3(.1, .45, .6) * body * .3) * uEH[i].w; }
        outgoingLight += eh; }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|ehit1'; }; m.needsUpdate = true; }
ehitPatch(golemMat); // before its first compile (mechs / robot / kasa / wasp GLB materials: ehitSweep, as they appear)
function ehitSweep() { for (const G of golems) { if (!G.m) continue; const n = G.m.children.length; G._ehT = (G._ehT || 0) + 1;
    if (G._eh === n && G._ehT % 120) continue; G._eh = n; G.m.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) ehitPatch(m); }); } }
function ehitTick(dt) { for (let i = 0; i < 4; i++) { const S = EHIT.slots[i], u = EHU.uEH.value[i];
    if (S.k < .004) { S.k = 0; u.w = 0; continue; } S.k *= Math.exp(-EHIT.decay * dt); S.r = Math.min(S.r1, S.r + S.grow * dt); EHU.uER.value[i] = S.r;
    if (S.G && S.G.alive) S.p.copy(S.G.pos).add(S.off); u.set(S.p.x, S.p.y, S.p.z, S.k); } }
// o.blast: from an explosion (it brings its own shake, sparks + sound -- only the mesh flash and a kill's beat)
function enemyHitFx(G, dmg, dir, p, killed, o = {}) { if (killed && typeof cosStatKO === 'function') cosStatKO(); /* (1003) the STAT-tag cosmetic modifier counts KOs (03e) */
  if (!o.blast && !BOT.shooter) onHit({ type: 'enemy', ref: G }, dmg, dir, 'bullet', p, { mine: true, killed }); /* HIT FEEDBACK (12b): her marker + sound + number */
  const sc = clamp((G.h || 1.6) / 1.6, .6, 3);
  let S = EHIT.slots.find(s => s.G === G && s.k > .004); if (!S) S = EHIT.slots.reduce((a, b) => b.k < a.k ? b : a);
  S.G = killed ? null : G; S.p.copy(p); S.off.copy(p).sub(G.pos); S.r = .05 * sc; S.r1 = (killed ? .6 : .32) * sc; S.grow = 2.6 * sc;
  S.k = Math.max(S.k * .5, killed ? 2.4 : Math.min(1.7, .9 + dmg * .3)); EHU.uEB.value[EHIT.slots.indexOf(S)] = (killed ? 1.5 : .85) * sc;
  if (killed) { HST.t = Math.max(HST.t, EHIT.kill.hs); shk('bhit', EHIT.kill.shake); haptic(30); }
  if (o.blast) return;
  const back = dir.clone().multiplyScalar(-1), v = Math.max(.15, 1 - p.distanceTo(player.pos) / 30), N = killed ? 22 : Math.round(5 + dmg * 4);
  for (let q = 0; q < N; q++) { const sp = back.clone().multiplyScalar(rand(1.5, killed ? 7 : 5)).add(new THREE.Vector3(rand(-2.5, 2.5), rand(-.5, 3), rand(-2.5, 2.5)));
    spark(p, sp, rand(.18, killed ? .5 : .32), rand(.12, killed ? .38 : .26), q % 3 ? 8 + Math.floor(rand(0, 4)) : Math.floor(rand(0, 4)), q % 5 === 4 ? facH([2, .5, 1.7]) : facH([.5, 1.7, 2.3]), { drag: 3.5, rise: -5 }); }
  puff(p.clone(), back.clone().multiplyScalar(.6), .12, .05, killed ? .55 : .28, facH(0xe8ffff), facH(0x30d8ff), true, .9, 4); // the white-cyan pop at the point
  puff(p.clone(), back.clone().multiplyScalar(1.2).add(new THREE.Vector3(0, .5, 0)), rand(.35, .55), .08, .3, facH(0xb8c4c8), facH(0x6a7478), false, .4, 2.5); // a little grit
  if (dmg >= 1) HST.t = Math.max(HST.t, Math.min(.05, .012 + .014 * dmg)); shk('bhit', Math.min(.2, .05 + .035 * dmg)); haptic(killed ? 30 : 8);
  sfxSet('mhit', (killed ? .55 : .32) * v, killed ? .8 : 1.2, killed ? .9 : 1.4);
  if (killed) { if (LASERFIX.on) sfxSet('imp_knock', .45 * v, .8, .95); else sfxSet('plasmaHit', .45 * v, 1.1, 1.3); }
}
// IMPACTS: by what was hit -- stone sparks + grit + a chip sound, a golem a dull thud; loudness falls off with distance
function impactFx(p, dir, what) {
  warpHit(p, dir, what); /* GRID WARP (03b) */
  const d = p.distanceTo(player.pos), v = Math.max(.12, 1 - d / 30);
  if (what === 'robot') { // METAL: hot sparks, a bang + a tin ring
    for (let q = 0; q < 9; q++) puff(p.clone(), new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)).addScaledVector(dir, -3), rand(.12, .25), .05, .01, facH(0xffffd0), facH(0xffa030), true, 1, 1, -12);
    sfxSet('imp_metal', .6 * v, .9, 1.15); if (Math.random() < .5) sfxBullet('metal', d); return; } /* (build 334) + a plate ping / ricochet off the shared metal set */
  if (what === 'golem') { sfxSet('imp_knock', .45 * v, .85, 1.05); for (let q = 0; q < 4; q++) puff(p.clone(), new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)).addScaledVector(dir, -2), rand(.25, .45), .12, .04, facH(0xd8d0c0), facH(0x8a8174), false, .7, 2);
    sfxSet('stone', .2 * v, 1.1, 1.3); return; } // (build 180) the clean hit + the flash are enemyHitFx's
  const mat = what === 'barrel' ? 'metal' : what === 'stone' ? 'rock' : String(what).startsWith('block_') ? what.slice(6) : 'ground';
  sfxBullet(mat, d); /* (build 334) the bullet impact by MATERIAL, quieter with distance, voice-capped (06) */
  /* ...and its chips by the same tag: metal throws hot SPARKS, stone grey DUST + grit, wood brown SPLINTERS, glass cyan glints, the ground a dirt puff */
  const back = dir.clone().multiplyScalar(-1.2).add(new THREE.Vector3(0, .6, 0));
  if (mat === 'metal') { for (let q = 0; q < 7; q++) puff(p.clone(), new THREE.Vector3(rand(-3, 3), rand(.5, 4), rand(-3, 3)).addScaledVector(dir, -3), rand(.1, .22), .04, .01, facH(0xffffe0), facH(0xffa040), true, 1, 1, -10); }
  else if (mat === 'wood') { for (let q = 0; q < 5; q++) puff(p.clone(), new THREE.Vector3(rand(-2.5, 2.5), rand(1, 4), rand(-2.5, 2.5)).addScaledVector(dir, -2.5), rand(.3, .5), .06, .03, facH(0xc89058), facH(0x6a4424), false, .9, 1, -12);
    puff(p.clone(), back, rand(.4, .6), .1, .3, facH(0xb89a78), facH(0x7a6450), false, .45, 2); }
  else if (mat === 'glass') { for (let q = 0; q < 6; q++) puff(p.clone(), new THREE.Vector3(rand(-3, 3), rand(.5, 3.5), rand(-3, 3)).addScaledVector(dir, -2.5), rand(.2, .35), .04, .015, facH(0xe0ffff), facH(0x40e8ff), true, 1, 1, -12); }
  else { const g = mat === 'ground'; for (let q = 0; q < 4; q++) puff(p.clone(), new THREE.Vector3(rand(-2.5, 2.5), rand(1, 4), rand(-2.5, 2.5)).addScaledVector(dir, -2.5), rand(.3, .5), .05, .025, g ? facH(0x9a8a70) : facH(0xb8b0a8), g ? facH(0x5a4c3a) : facH(0x6e665e), false, .9, 1, -12);
    if (!g) for (let q = 0; q < 2; q++) puff(p.clone(), new THREE.Vector3(rand(-2, 2), rand(.5, 3), rand(-2, 2)).addScaledVector(dir, -2), rand(.08, .14), .03, .01, facH(0xffffe0), facH(0xffb060), true, 1, 1, -10); /* a stone strike still flashes a spark or two */
    puff(p.clone(), back, rand(.5, .8), .12, .45, g ? facH(0xa89878) : facH(0xbdb3a3), g ? facH(0x6a5a44) : facH(0x8a8174), false, .55, 2.2); }
}
// TRUE THIRD PERSON (build 187, his on gamepad / desktop: "the bullets don't go where my crosshair is... the rocket shoots where she faces, not
// where the camera faces... her torso doesn't tilt up or down"). With a gamepad or a locked mouse (TPS.on):
//  * tpsTarget: a ray from the camera through the crosshair, marched .5 m at a time to 90 m: the first block / static box / enemy / the ground
//    is the target (TPS.tgt); nothing = 90 m out.
//  * tpsSnap: the moment she fires she turns to face it at once (no slow turn), and every bullet / rocket flies from the muzzle STRAIGHT AT IT.
//  * tpsPitch: her spine bends (split over Spine, Spine1, Spine2) by the target's elevation from her chest, so she aims up / down.
const _tr = new THREE.Vector3(), _td = new THREE.Vector3(), _tw = new THREE.Vector3(), _tw2 = new THREE.Vector3(), _tu = new THREE.Vector3();
// (build fix, his: "as soon as I start aiming down she turns to the right ... if I aim a little bit left she actually looks back toward the camera")
// aiming down, the ray hit the ground BETWEEN the camera and her, and tpsSnap turned her to face that point (behind / beside her). Now the march
// starts past her body: d0 = her distance ALONG the ray (a dot product), so the target is always in front of her; and tpsYaw (her body's heading)
// comes from the camera's heading only -- pitch bends the spine (tpsPitch), never turns her whole body.
// (build 520, his: "if I tilt the camera UP, she aims BACKWARDS, even when she's supposed to be aiming forward. On desktop."): the heading is the camera's own YAW
// (camF, from camYaw) -- never the rendered camera's forward vector, whose flat part means nothing once the view tips steeply (or the camera is shoved about)
function tpsYaw(P) { const hx = camF.x, hz = camF.z, hl = Math.hypot(hx, hz) || 1; /* a point 30 m out along the camera's flat heading */
  const px = camera.position.x + hx / hl * TPS.aimD - P.pos.x, pz = camera.position.z + hz / hl * TPS.aimD - P.pos.z; return Math.atan2(px, pz); }
function tpsTarget() { camera.updateMatrixWorld(); _td.set(0, 0, .5).unproject(camera).sub(camera.position).normalize(); /* (Dec 10, LOCK-IN: 'the reticle needs to be in the middle') the TRUE screen-centre ray: the portrait lens shift (a projection view offset) moves the screen centre off the camera's forward axis -- getWorldDirection missed the reticle by ~84 px */ _tr.copy(camera.position); const T = TPS.tgt || (TPS.tgt = new THREE.Vector3()); const P = player;
  if (TPS.forceP != null) return T.set(P.pos.x + Math.sin(P.yaw) * Math.cos(TPS.forceP) * 12, P.pos.y + 1.35 + Math.sin(TPS.forceP) * 12, P.pos.z + Math.cos(P.yaw) * Math.cos(TPS.forceP) * 12); /* (debug: the sheets' forced aim -- the crosshair's point at that pitch) */
  const d0 = Math.max(2, (P.pos.x - camera.position.x) * _td.x + (P.pos.y + 1.2 - camera.position.y) * _td.y + (P.pos.z - camera.position.z) * _td.z + .6);
  for (let d = d0; d <= 90; d += .5) { _tr.copy(camera.position).addScaledVector(_td, d);
    if (_tr.distanceTo(_v.set(P.pos.x, P.pos.y + 1, P.pos.z)) < 1.4) continue; // not her own body
    if ((GF.kind === 'flat' || GF.local ? _tr.y <= groundUnder(_tr.x, _tr.z, _tr.y + .01) + .02 : false) /* (cube, world frame) the city's street is not under her */ || cellAt(_tr.x, _tr.y, _tr.z) || craneAt(_tr) || hiveAt(_tr) || propAt(GF.local ? gfW(_tr, _tw) : _tr) || barrelAt(GF.local ? gfW(_tr, _tw) : _tr)) { T.copy(_tr); return T; } /* (a crate / prop: the crosshair's point, so the shot drops onto it) */
    { const w = GF.local ? gfW(_tr, _tw) : _tr; /* (cube) the golems live in the world */ if (GF.kind === 'cube' && wSolid(w)) { T.copy(_tr); return T; } /* (cube) the planet's solid stops the ray in either frame */
      for (const G of golems) if (G.alive && w.distanceTo(G.c ? G.c : _tw2.copy(G.pos).addScaledVector(GF.kind === 'flat' ? _tu.set(0, 1, 0) : gravUp(G.pos, _tu), (G.h || 1.6) * .5)) < Math.max(G.r || .6, (G.h || 1.6) * .55)) { T.copy(_tr); return T; } } }
  return T.copy(_tr); }
/* (build 515) the crosshair ray stops ON a barrel (it went through to the ground behind: from 20 m the shot passed beside / over it) */
function barrelAt(p) { for (const b of barrels) if (b.alive && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < .5 && Math.abs(p.y - b.pos.y) < .62) return b; return null; }
function tpsSnap(P) { if (!TPS.on) return; P.yaw = tpsYaw(P); P.combatYaw = P.yaw; P.combatT = Math.max(P.combatT || 0, .8); }
// AIMING UP (build 612, his: "when she's aiming UP (on mobile, auto-aiming at stuff in the sky), she never really tilts her body to aim up at what she's shooting. She
// should: a tilt at the spine / torso, or from the shoulders"): on TOUCH the pitch is the assist's last shot (P.shotPitch, held AIMUP.hold s after it) -- the pad /
// mouse keep the crosshair's point. Up, the spine leans back at most AIMUP.spine; the UPPER ARMS take the rest (gunArmAim) so the barrel meets the target.
const AIMUP = { force: null, head: .75, max: 1.2 /* (862) was 1.35: the body stops at ~69 deg up; the crosshair / camera carry the rest */, hold: .7, spine: .5, armFrom: .08, armMax: 1.25, rate: 10 };
function tpsPitch(dt) { const P = player, rc = RECS[charId]; if (AIMUP.force != null) { P.shotPitch = AIMUP.force; P.shotT = clock; P.fireCd = Math.max(P.fireCd, -.3); } /* (debug: the sheets' touch-assist pitch) */ const on = TPS.on && TPS.tgt && (P.aimNow || input.firing || input.tpsAim) && rc && rc.spine && !P.kd;
  const touch = !on && P.shotT != null && clock - P.shotT < AIMUP.hold && isGun() && rc && rc.spine && !P.kd;
  let want = 0; if (touch) { want = clamp(P.shotPitch || 0, -1.0, AIMUP.max); P.aimWant = want; } else if (on) { const cy = P.pos.y + 1.35, h = Math.hypot(TPS.tgt.x - P.pos.x, TPS.tgt.z - P.pos.z); want = clamp(Math.atan2(TPS.tgt.y - cy, Math.max(h, .5)), -1.0, AIMUP.max); P.aimWant = want; /* (build 509) the full aim: the launcher's arms take what the spine doesn't */ if (isTube() && AIMLIM.on) want = Math.max(want, -AIMLIM.tube); /* (build 503) the launcher: the spine bends only so far down */ }
  if (!on && !touch) P.aimWant = null; if (AIMLIM.on) want = Math.min(want, AIMUP.spine); /* (612) up: the spine's share */
  P.tpsPitch = damp(P.tpsPitch || 0, want, touch ? AIMUP.rate : 14, dt); if (Math.abs(P.tpsPitch) < .005 || !rc || !rc.spine) return;
  const ax = _a.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)); /* her right: leaning BACK about it raises the aim */
  for (const [b, k] of [[rc.spine, .3], [rc.spine1, .35], [spine2, .35]]) { if (!b) continue; _dq.setFromAxisAngle(ax, P.tpsPitch * k); b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq); b.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); b.updateMatrixWorld(true); } }
// BULLET SPEED (build 465, his: "Make bullets faster; they seem kind of slow."): every bullet gun's speed x BSPD.mult (perf panel BULLET SPEED x1 / x1.5 / x2;
// default x1.8). The life shrinks to match, so the reach grows only a little (x1.2 at most) -- the hits stay reliable: the .2 m substeps scale with speed.
const BSPD = { mult: 1.8, opts: [1, 1.5, 1.8, 2] };
/* (Dec 8, his: "NO hard range on bullets: range should only be ACCURACY (spread grows with distance), bullets fly on") BULLET RANGE: ACCURACY (default) = every
   gun's round flies BRNG.life s (~200 m at the speed mult) with full damage; the gun's cone (GACC) is what makes far shots miss. OLD = each gun's own life
   (the uzi died at ~45 m, the pistol ~50) + the damage falloff with distance. */
const BRNG = { on: (() => { try { return localStorage.getItem('santa.brng') !== 'OLD'; } catch (e) { return true; } })(), life: 1.6 };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BULLET RANGE: ' + (BRNG.on ? 'ACCURACY (no cut-off: the spread grows with distance)' : 'OLD (each gun\'s hard range + damage falloff)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BRNG.on = !BRNG.on; try { localStorage.setItem('santa.brng', BRNG.on ? 'ACC' : 'OLD'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
try { const v = +localStorage.getItem('santa.bspd'); if (BSPD.opts.includes(v)) BSPD.mult = v; } catch (e) {}
/* (1656, the combat profile: a bullet that breaks a block ran a whole collapse() support flood (up to 30k cells) for that ONE hit -- three rounds in a frame,
   three floods) BATCHED: the frame's bullet hits queue their structure, and one microtask after the frame's code runs ONE collapse over all of them (REMOVED
   already holds every cell removed since the last one): the same result, one flood a frame */
const COLQ = { sids: new Set(), pend: false, n: 0 };
function colQueue(sid) { COLQ.sids.add(sid); if (COLQ.pend) return; COLQ.pend = true; queueMicrotask(() => { COLQ.pend = false; const S = new Set(COLQ.sids); COLQ.sids.clear(); COLQ.n++; try { collapse(S); } catch (e) { console.warn('[colq]', e); } }); }
function fireBullet(from, dir, GN = GUNS.pistol) {
  try { (window.JAX && (window.JAX.lastShot = { d: dir.clone(), t: performance.now(), sk: !!player.sk, air: !player.grounded })); } catch (e) {} /* (debug) the last shot's direction, as aimed (before the gun's cone) */
  const accW = Object.keys(GUNS).find(k => GUNS[k] === GN) || weapon(), acc0 = (GACC.spread || GACC.fall) && gaccG(accW) ? dir.clone() : null;
  let vsaPick = null; if (typeof vsaShot === 'function') try { vsaPick = vsaShot(from, dir, GN); } catch (e) {} /* (12) VERSUS AIM ASSIST: against a hero the shot bends to it, horizontally too */
  const heroPick = !!vsaPick; /* RANGE RULES: a hero in the shot's cone */
  if (acc0 && vsaPick && GACC.fall) { const tp = vsaPick.T && (vsaPick.T.pt ? vsaPick.T.pt() : vsaPick.T.pos || vsaPick.T.p); const f = tp && tp.isVector3 ? gaccFade(accW, tp.distanceTo(from)) : 1; if (f < 1) { dir.copy(acc0).lerp(dir, f).normalize(); if (f <= 0) vsaPick = null; else vsaPick.gk = (vsaPick.gk ?? 1) * f * f * f; } }   /* ACCURACY BY RANGE: the hero assist fades with distance, per gun -- the bend by f, the in-flight steer (260 deg/s at full: it would pull a spray back on) by f^3 */
  if (acc0) gaccSpread(accW, dir, (GACC.heroOnly && !heroPick ? GACC.pve : 1) * (typeof JETV !== 'undefined' && JETV.shooting ? JV.sprK : 1));   /* (Dec 8) the jet's guns: a tighter cone (JET GUN SPREAD x) -- the rounds land on the depth reticle */   /* ...and the gun's cone + bloom AFTER the assist picked the direction */
  const m = new THREE.Mesh(bulGeo, bulMat); m.position.copy(from); m.lookAt(from.clone().add(dir)); m.scale.z = Math.sqrt(BSPD.mult); scene.add(m); /* a longer streak at speed */
  if (vsaPick) queueMicrotask(() => { const U = bullets[bullets.length - 1]; if (U && U.m === m) { U.vsa = vsaPick.T; U.vsaK = Math.min(1, vsaPick.gk ?? 1); } }); /* ...and steers to it in flight (12 vsaHome) */
  if (GN.ink && typeof inkShot === 'function') inkShot(m); /* (12j) the ink jet's look: a fat team-colour blob */
  bullets.push({ ink: GN.ink ? 1 : 0, m, accW: acc0 ? accW : null, seek: GN.seek || null, rf: GN.rf || 0, rfC: GN.rfC || null, rfMin: 1e9, o: from.clone(), v: dir.clone().multiplyScalar(GN.speed * BSPD.mult), age: 0, dmg: GN.dmg, life: BRNG.on && !GN.seek ? Math.max(BRNG.life, GN.life || 0) : GN.life || PISTOL.life * Math.min(1, 1.2 / BSPD.mult) /* (build 822) a release shot carries far enough for its lock */ }); const vehS = typeof JETV !== 'undefined' && JETV.shooting; /* (a vehicle's own gun: not her weapon's ammo / type / muzzle flash) */ if (!vehS) lootShot(weapon(), bullets[bullets.length - 1], GN); const ptk = !vehS && ptypeFire(bullets[bullets.length - 1], from, dir, GN) ? PTYPE.k : null; /* PISTOL TYPES (05g) */ /* (build 246) ammo + (247) the bullet power-ups (05g) */
  // (build 57 fix: a comment had swallowed the scale + light lines -- the light never moved to the muzzle)
  if (!vehS) flashT = FLASH.t; muzzleFlash.rotation.z = rand(0, 6.28); flashS = rand(.85, 1.15) * (GN === GUNS.pistol ? 1 : GN === GUNS.rifle ? 1.45 : 1.2); flashLight.position.copy(from);
  puff(from, dir.clone().multiplyScalar(2.5).add(new THREE.Vector3(0, .4, 0)), .35, .05, .22, facH(0xd8d4cc), facH(0x9a958c), false, .35, 2.5); // a wisp of smoke
  if (ptk && ptSnd(ptk, 'fire')) {} else if (!(GN === GUNS.mg && MG.snd) && gsynFire(GN)) {} /* (build 828) GUN SOUNDS: SYNTH (06) */ else if (GN === GUNS.uzi || (GN === GUNS.dual && DUALSND === 'uzi')) sfxSet('auto', GUNS.uzi.vol, 1.24, 1.38); /* (uzi) the auto rifle's crack, pitched up + light */ else if (GN === GUNS.mg && MG.snd) {} /* (mg) its own start / loop / stop (05g) */ else if (GN === GUNS.pistol) sfxPistol(); else sfxSet(GN.snd, GN.vol, .96, 1.05); /* (pistol types) sfxGun(type, 'fire') once the sound sets exist */
  netShot(from, dir, GN, ptk); /* ONLINE (11_net): the others see this shot (visual only); (pistol types) + its type */
}
const _mc = new THREE.Color(), _hsl = {};
// THE SURFACE TAG (build 334, his: "tag different materials -- wood, metal, concrete / stone"): what a block is MADE OF -- one tag the bullets (impactFx ->
// 06 sfxBullet + its chips) and the sword (melSweep -> 06 sfxImpact) both read. The painted PJ blocks by their style (01_world pjPaint): the stone ones
// (basic, pillar, trim, roof, foundation, pillar body, neon frame) are ROCK, the vent / tech / hazard panels METAL, style 4 GLASS; the glow crates and
// the orange kit METAL; the other kit families (stone, moss, tile) ROCK; the old flat bricks by their colour.
const PJSURF = ['rock', 'rock', 'rock', 'rock', 'glass', 'rock', 'rock', 'metal', 'metal', 'rock', 'metal'];
function cellSurf(cl) { // the surface a block sounds like
  if (cl.fam.startsWith('pj')) return PJSURF[+cl.fam.slice(2)] || 'rock'; if (/^(crate|orange)/.test(cl.fam)) return 'metal'; if (cl.fam !== 'base') return 'rock';
  _mc.setHex(cl.color).getHSL(_hsl); const hd = _hsl.h * 360;
  if (_hsl.s > .25 && hd > 15 && hd < 45 && _hsl.l < .55) return 'wood'; if (hd > 170 && hd < 230 && _hsl.l > .5) return 'glass'; if (_hsl.s < .12 && _hsl.l < .45) return 'metal'; return 'rock'; }
/* (Santa b219) FAIL-SAFE SHOTS (see 03 XERR): if bulletHit throws before its block test, the round still knocks the block it hit out (+ the collapse) */
function bulletCellOnly(p) { const cl = cells.get(key(Math.floor(p.x / CELL), Math.floor(p.y / CELL), Math.floor(p.z / CELL))); if (!cl) return false; const sid = cl.sid; removeCell(cl); try { colQueue(sid); markHit([sid]); cellsDirty(); } catch (e) { xerr('shot', e); } return 'block_stone'; }
queueMicrotask(() => { bulletHit = (f => function (p, dir, dmg) { XERR.shotCell = 0; try { const r = f.apply(this, arguments); if (XERR.tally && r) XERR.tally[r] = (XERR.tally[r] || 0) + 1; return r; }   /* XERR.tally = {} (debug): what the rounds hit */ catch (e) { xerr('shot', e); if (!XERR.shotCell && p) try { return bulletCellOnly(p); } catch (er) { xerr('shot', er); } return false; } })(bulletHit); });
function bulletHit(p, dir, dmg = PISTOL.dmg) {
  if (typeof PKIT !== 'undefined') { if (towerShot(p, dmg)) return 'block_metal'; paintShot(p); } /* (12j) TURRET TOWERS + PAINT SHOTS */
  if (typeof arnShot === 'function' && arnShot(p, dir, dmg)) return 'block_metal'; /* (05y) the arena ball: every gun pushes it */
  if (typeof conShot === 'function' && conShot(p, dir, dmg)) return 'block_metal'; /* (05za) the Construct's loose cubes */
  if (NET.vs && netPupShot(p, dir, dmg)) return 'robot'; /* ONLINE VERSUS (11_net): the other player's puppet */
  if (BOT.list.length && botShot(p, dir, dmg)) return 'robot'; /* BOT PLAYERS (12_bots): a bot's body */
  if (typeof CP !== 'undefined' && CP.on && cpShot(p, dir, dmg)) return 'robot'; /* (12i) a CUBE PAINT bot */
  if (typeof hublShot === 'function' && hublShot(p, dir, dmg)) return 'robot'; /* (12g) the hub's NPCs: a flinch, never damage */
  if (droneShot(p, dir, dmg)) return 'robot'; /* (1029) a DRONE (12c): hers / a bot's / another phone's, if it is hostile to the shooter */
  if (kasaShot(p)) return 'barrel';
  if (flyerShot(p)) return 'robot'; // (build 206) a flyer's bomb, held or dropped
  if (puzzleShot(p, dir, dmg)) return 'block_metal'; /* the puzzle kit: switches, boxes (05h) */
  if (slampShot(p)) return 'block_metal'; /* (1297) a street lamp's head pops (01 SLAMP) */
  if (cubeShot(p)) return 'block_metal'; // (build 229) a cube planet switch (05e)
  if (centiShot(p, dmg)) return 'block_metal'; /* (build 251) a centipede's block, before the enemies round it (05f) */
  if (centiBullet(p, dir, dmg)) return 'robot'; /* (build 329) a centipede segment: a sphere on its true centre, any face (05f) */
  { const SP = padAt(p); if (SP) { padHurt(SP, dmg); return 'block_metal'; } } // (build 171) the sky pads take shots
  { const sfh = typeof sfCargoShot === 'function' ? sfCargoShot(p) : null; if (sfh) return sfh; } /* (Dec 8) the sky freighter's cargo blocks (05u) */
  if (typeof hbShot === 'function' && hbShot(p, dir)) return 'block_metal'; /* (Dec 9) the helper robot takes shots (05w): hers + the bots' */
  { const RC = typeof craneRopeAt === 'function' ? craneRopeAt(p) : null; if (RC) { craneRopeHurt(RC, dmg, p); return 'block_metal'; } } /* (Dec 9) the crane's ROPE first: cut, the crate falls (05c) */
  { const CC = craneAt(p); if (CC) { craneHurt(CC, dmg, p); return 'block_metal'; } } // (build 202) and the crane's parts (05c)
  { const HV = hiveAt(p); if (HV) { hiveHurt(HV, dmg, p.clone()); return 'block_metal'; } } // (build 216) the hive's hubs + beacon (05d)
  for (const K of kasas) if (K.alive) for (const R of K.rocks) if (R.alive && bhnWP(R.m, _t).distanceTo(p) < .42) { kasaHurt(K, dmg, dir.clone(), p.clone()); return 'stone'; }
  for (const G of (BHN.gl || golems)) if (G.alive && G.drop <= 0 && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < (G.r || .6) && p.y > G.pos.y && p.y < G.pos.y + (G.h || 1.6)) { hurtGolem(G, dmg, dir.clone(), p.clone()); enemyHitFx(G, dmg, dir, p, !G.alive); return G.robot || G.mech ? 'robot' : 'golem'; } // (build 180) a mech rings as metal
  { const R = propAt(p, 0, BHN.pr || PROPS); if (R) { hurtProp(R, dmg, dir, p.clone()); return R.kind === 'set' ? 'stone' : 'block_wood'; } }
  { const vh = voxShot(p, dir); if (vh) return vh; } /* (build 250) the voxel sandbox (02b) */
  if (p.y <= 0 && !ugAir(p.x, p.y, p.z)) return 'ground';
  if (GF.kind === 'cube') { const c = GF.cube.c, h = GF.cube.h; if (Math.abs(p.x - c.x) < h && Math.abs(p.y - c.y) < h && Math.abs(p.z - c.z) < h && !cells.get(key(Math.floor(p.x / CELL), Math.floor(p.y / CELL), Math.floor(p.z / CELL)))) return 'stone'; } /* the cube's body takes the shot (an impact you see); (build 334) it is painted STONE: it sounds like it */
  XERR.shotCell = 1; const cl = cells.get(key(Math.floor(p.x / CELL), Math.floor(p.y / CELL), Math.floor(p.z / CELL)));
  if (cl) {
    const col = cl.color;
    for (let q = 0; q < 3; q++) spawnDebris(p.x, p.y, p.z, -dir.x * rand(1, 3) + rand(-1.5, 1.5), rand(1.5, 4), -dir.z * rand(1, 3) + rand(-1.5, 1.5), col, CELL * rand(.2, .4), rand(1.5, 3), 10, cl.fam);
    const sid = cl.sid, mat = cellSurf(cl); lootCell(cl, p.x, p.y, p.z); removeCell(cl); colQueue(sid); markHit([sid]);
    cellsDirty(); return 'block_' + mat;
  }
  for (const b of (BHN.st || STATIC)) if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return 'stone';
  for (const b of (BHN.br || barrels)) if (b.alive && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < .6 && Math.abs(p.y - b.pos.y) < .75) { b.fuse = .001; return 'barrel'; }
  return false;
}
// THE STREAK (his: "the bullets look like they don't come out of the gun, they just disappear"): a shot that meets something in its first frames
// (so its tracer was never drawn) leaves a thin bright line from the muzzle to the hit, fading over STREAK.t s.
const STREAK = { t: .08, list: [] }, streakGeo = new THREE.BoxGeometry(.02, .02, 1); streakGeo.translate(0, 0, .5);
function streak(a, b) { const L = a.distanceTo(b); if (L < .05) return; const m = new THREE.Mesh(streakGeo, bulMat.clone()); m.position.copy(a); m.lookAt(b); m.scale.set(1, 1, L); scene.add(m); STREAK.list.push({ m, t: STREAK.t }); }
function streakTick(dt) { for (let i = STREAK.list.length - 1; i >= 0; i--) { const S = STREAK.list[i]; S.t -= dt; S.m.material.opacity = .95 * Math.max(0, S.t / STREAK.t); if (S.t <= 0) { scene.remove(S.m); S.m.material.dispose(); STREAK.list.splice(i, 1); } } }
/* (1029) THE ARC GUN's bend: each round picks the nearest live target inside its cone (U.seek.cone rad off its own heading, within range) and turns its
   velocity toward the target's middle at up to seek.turn rad/s (speed kept) -- golems (every enemy body), hostile hero bots (versus) */
const _arT = new THREE.Vector3(), _arD = new THREE.Vector3();
function arcSeek(U, dt) { const S = U.seek, p = U.m.position, sp = U.v.length(); if (sp < 1e-3) return; const h = _arD.copy(U.v).divideScalar(sp); let best = null, bs = 1e9;
  const look = (x, y, z) => { _arT.set(x - p.x, y - p.y, z - p.z); const d = _arT.length(); if (d < .3 || d > S.range) return; const c = _arT.dot(h) / d; if (c < Math.cos(S.cone)) return; const sc = d * (2 - c); if (sc < bs) { bs = sc; best = [x, y, z]; } };
  for (const G of golems) if (G.alive && !(G.drop > 0)) { const c = G.c || G.pos; look(c.x, G.c ? c.y : c.y + (G.cy || .8), c.z); }
  if (typeof BOT !== 'undefined' && BOT.list) for (const B of BOT.list) if (!B.down && B.root && B.root.visible && (typeof botHostile !== 'function' || botHostile(BOT.you, B))) look(B.pos.x, B.pos.y + 1, B.pos.z);
  if (!best) return; _arT.set(best[0] - p.x, best[1] - p.y, best[2] - p.z).normalize(); const ang = Math.acos(clamp(h.dot(_arT), -1, 1)), mx = S.turn * dt; if (ang < 1e-4) return;
  const k = Math.min(1, mx / ang); U.v.copy(h.lerp(_arT, k).normalize().multiplyScalar(sp)); U.m.lookAt(_arD.copy(p).add(U.v)); U.arcB = (U.arcB || 0) + Math.min(ang, mx); }
/* (1413, his bike + shotgun freeze on 1412: "top Bullets 12.7 -> 28 ms", the screen went black, the context was lost) BULLET NEAR LISTS: a round is
   tested every 0.2 m of its flight (bulletHit: ~15 us a test headless, most of it walking EVERY static box, every enemy, every barrel), and a slow frame
   makes more steps (70 m/s at 6 fps = 58 tests per pellet, 8 pellets a shot) -- the slower it got, the more it cost. Now, once per round per frame, the
   boxes / enemies / barrels near THIS frame's flight segment (its box + BHN.pad m) are picked out, and the 0.2 m steps test only those. Same hits.
   Perf PERFORMANCE: BULLET NEAR LISTS ON / OFF (santa.bhn); OFF = the old path. */
const BHN = { on: (() => { try { return localStorage.getItem('santa.bhn') !== '0'; } catch (e) { return true; } })(), pad: 2.5, st: null, gl: null, br: null, pr: null, A: [], B: [], C: [], D: [], wp: new Map(), inUB: false };
/* ...and a moving part's WORLD position (a Kasa's rocks, a flyer's bomb) is worked out once per bullets frame, not at every 0.2 m step of every round
   (getWorldPosition re-walks its whole parent chain each call: the top cost in the profile) */
function bhnWP(o, out) { if (!BHN.on || !BHN.inUB) return o.getWorldPosition(out); let v = BHN.wp.get(o); if (!v) { v = o.getWorldPosition(new THREE.Vector3()); BHN.wp.set(o, v); } return out.copy(v); }
function bhnNear(p, v, dt) { const k = BHN.pad, ex = p.x + v.x * dt, ey = p.y + v.y * dt, ez = p.z + v.z * dt;
  const x0 = Math.min(p.x, ex) - k, x1 = Math.max(p.x, ex) + k, y0 = Math.min(p.y, ey) - k, y1 = Math.max(p.y, ey) + k, z0 = Math.min(p.z, ez) - k, z1 = Math.max(p.z, ez) + k;
  const A = BHN.A, B = BHN.B, C = BHN.C; A.length = B.length = C.length = 0;
  for (const b of STATIC) if (b.max.x > x0 && b.min.x < x1 && b.max.y > y0 && b.min.y < y1 && b.max.z > z0 && b.min.z < z1) A.push(b);
  for (const G of golems) { const q = G.pos; if (q && q.x > x0 - 2 && q.x < x1 + 2 && q.z > z0 - 2 && q.z < z1 + 2 && q.y < y1 + 2 && q.y + (G.h || 1.6) + 2 > y0) B.push(G); }
  for (const b of barrels) { const q = b.pos; if (q && q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1 && q.y < y1 + 1 && q.y > y0 - 1) C.push(b); }
  const D = BHN.D; D.length = 0; for (const R of PROPS) { const b = R.st; if (R.alive && b.max.x > x0 && b.min.x < x1 && b.max.y > y0 && b.min.y < y1 && b.max.z > z0 && b.min.z < z1) D.push(R); }
  BHN.st = A; BHN.gl = B; BHN.br = C; BHN.pr = D; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BULLET NEAR LISTS: ' + (BHN.on ? 'ON (each round tests only what is near its path)' : 'OFF (every box / enemy at every step)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BHN.on = !BHN.on; lb(); try { localStorage.setItem('santa.bhn', BHN.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
function updateBullets(dt) { BHN.wp.clear(); BHN.inUB = true; try { updateBullets0(dt); } finally { BHN.inUB = false; } }
function updateBullets0(dt) { streakTick(dt); slampTick(dt); /* (1297) shot-out lamps: the flicker + the grid's sweep (01) */
  ehitSweep(); ehitTick(dt); if (window.JAX && !window.JAX.enemyHitFx) Object.assign(window.JAX, { enemyHitFx, fireBullet, EHIT }); // (build 180) the hit feel + its debug handles
  for (let i = bullets.length - 1; i >= 0; i--) {
    const U = bullets[i]; U.age += dt; if (U.vsa && typeof vsaHome === 'function') vsaHome(U, dt); if (U.seek) arcSeek(U, dt); /* (1029) the arc gun's bend */
    const n = Math.ceil(U.v.length() * dt / .2); _step.copy(U.v).multiplyScalar(dt / n);
    let hit = false; const dir = _step.clone().normalize(); if (U.cvR === undefined) { U.cvR = coverShotR(); U.cvO = U.cvR !== 0; if (U.cvR < 0) U.cvR = 0; } /* (07e) a shot from cover */
    if (BHN.on) bhnNear(U.m.position, U.v, dt);
    for (let s = 0; s < n && !hit; s++) { U.m.position.add(_step); if (U.cvR && U.m.position.distanceToSquared(U.o) < U.cvR * U.cvR && cvSolid(U.m.position.x, U.m.position.y, U.m.position.z)) { COVER.skipped++; continue; } /* (his: 'she shoots the cover she's covering on') the cover piece is ignored for its first metre */ if (U.rfC && !aimGone(U.rfC)) U.rfMin = Math.min(U.rfMin, U.m.position.distanceTo(U.rfC.pt())); hit = bulletHit(U.m.position, dir, !BRNG.on && U.accW && GACC.fall && (!GACC.heroOnly || gaccHeroAt(U.m.position)) ? U.dmg * gaccFall(U.accW, U.m.position.distanceTo(U.o)) : U.dmg); } /* ACCURACY BY RANGE: the falloff from the muzzle */
    BHN.st = BHN.gl = BHN.br = BHN.pr = null; /* the full lists again for every other caller */
    if (U.rf && !U.rfDone && RF.last && (hit || U.age > (U.life || PISTOL.life))) { RF.last.res = (hit === 'golem' || hit === 'robot') && (!U.rfC || U.rfMin < (U.rfC.r || .6) + .6) ? 'HIT' : (hit === 'golem' || hit === 'robot') ? 'hit ANOTHER enemy (lock missed by ' + U.rfMin.toFixed(1) + ' m)' : !U.rfC ? 'miss (no lock: ' + (hit || 'nothing') + ')' : 'miss by ' + (U.rfMin < 1e8 ? U.rfMin.toFixed(1) : '?') + ' m' + (hit ? ' (stopped by ' + hit + ')' : ''); RF.last.min = U.rfMin; U.rfDone = 1; rfChip(); } /* (build 821) LAST SHOT */
    if (hit) { if (U.rf && (hit === 'golem' || hit === 'robot')) { HST.t = Math.max(HST.t, U.rf > 1 ? .085 : .05); RF.hitT = .25; } /* (build 820) a release shot that hits: a short hit-stop */ U.m.position.sub(_step); if (U.pt && typeof sfxGun === 'function') IMPMUTE = 1; try { impactFx(U.m.position, dir, hit); } finally { IMPMUTE = 0; } if (U.age < .06 && U.o) streak(U.o, U.m.position); /* a shot that hits at once still shows its line from the muzzle */ if (U.pt) ptypeHit(U, dir, hit); if (U.pw && lootHit(U, dir, hit)) hit = false; } /* (build 247) EXPLOSIVE / PIERCE (05g) */
    if (hit && U.cvO && hit !== 'golem' && hit !== 'robot' && U.m.position.y > player.pos.y + .1 && cvSolid(U.m.position.x + dir.x * .2, U.m.position.y + dir.y * .2, U.m.position.z + dir.z * .2)) COVER.wallHits++; /* (07e debug) a cover shot that hit a solid near her */
    if (U.ink && (hit || U.age > (U.life || PISTOL.life)) && typeof inkLand === 'function') inkLand(U.m.position); /* (12j) an ink round paints where it lands: a hit, or where it fell at the end of its range */
    if (hit || U.age > (U.life || PISTOL.life)) { scene.remove(U.m); bullets.splice(i, 1); }
  }
}


// HEAT-SEEKERS (his: "it needs to be its own weapon... for now just duplicate the rocket launcher, but it's basically HEAT-SEEKING rockets -- they curl around
// and stuff"). Weapon 'homing': the RPG's launcher + pose (isTube) with a little 4-tube POD on top. Fire = a VOLLEY of HOMING.n mini rockets HOMING.gap s
// apart (one ammo per volley), each launched out with a spread, then steering at its LOCKED target with a capped turn rate that tightens with age (so they
// loop wide, corkscrew a bit, overshoot and come back). Locks: the nearest targets in a HOMING.cone around the aim line (golems = every enemy body:
// mechs, robots, wasps, flyers, centipede segments; + hive hubs), round-robin over the volley. No lock = it flies straight like a rocket. While aiming,
// a ring marks each locked target. A hit = explode() at HOMING.R (smaller than the RPG). Rockets are the same list as the RPG's (kind 'rocket' for blasts).
// (build fix, his: "on the cube world they go into the ground, into the cube, and they also come out of the gun going BACKWARDS sometimes if there are
// enemies behind you. They need to go roughly where you're shooting, then lock on -- not perfect, just a little better"): everything is now in WORLD
// space (off the flat world her pos + the camera are LOCAL while she updates -- the old aim line mixed the two); they launch down the aim line with a
// small spread, never stray more than HOMING.leash rad off it for the first HOMING.leashT s, lock only targets in FRONT inside HOMING.cone of the aim
// line, bend toward them at a modest capped rate, detonate on contact with the cube's body (solidAt) or within HOMING.prox of the locked target.
const HOMING = { downOn: (() => { try { return localStorage.getItem('santa.homdown') !== 'OLD'; } catch (e) { return true; } })(), downT: 0, n: 4, gap: .08, cd: 1.1, cone: .45, range: 48, spread: .16, v0: 14, vMax: 26, acc: 18, turn0: 1.6, turnK: 2.4, turnMax: 4.5, wob: 4, wobF: 13,
  leash: 1.1, leashT: .35, prox: 1.1, life: 4.5, R: 1.55, power: .7, queue: [], rings: [] };
{ const pm = new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: .5, metalness: .6 }), tip = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .7, .25), toneMapped: false });
  const pod = new THREE.Group(); pod.add(new THREE.Mesh(new THREE.BoxGeometry(.2, .14, .42), pm)); pod.position.set(0, .17, .05);
  for (const [x, y] of [[-.045, -.03], [.045, -.03], [-.045, .03], [.045, .03]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .03, 8).rotateX(Math.PI / 2), tip); t.position.set(x, y, .22); pod.add(t); }
  pod.visible = false; launcher.add(pod); HOMING.pod = pod;
  const rg = new THREE.RingGeometry(.42, .5, 28), rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .8, .3), toneMapped: false, transparent: true, opacity: .85, depthTest: false, side: THREE.DoubleSide });
  for (let i = 0; i < HOMING.n; i++) { const r = RFX.single('mark', { top: true, tint: [1.7, .9, .4] }); r.u = 1; /* (build 449) the shared ring (03c) */ r.visible = false; r.renderOrder = 9; scene.add(r); HOMING.rings.push(r); } }
const homingMat = new THREE.MeshStandardMaterial({ color: 0x8a3a1e, roughness: .5, metalness: .4, emissive: 0x401000 });
const _hU = new THREE.Vector3();
function homingAimLine(P, o, d) { /* WORLD: her chest + the camera's look (or her facing), mapped out of her local frame off the flat world */
  o.set(P.pos.x, P.pos.y + 1.3, P.pos.z); if (HOMING.downOn && HOMING.downT > 0) d.set(0, -1, 0); /* (the down shot) straight down */ else if (TPS.on) { camera.getWorldDirection(d); d.y = Math.max(d.y, P.grounded || !HOMING.downOn ? -.12 : -1); /* (Dec 10) in the AIR the aim may pitch all the way down (it was clamped to 7 deg below level everywhere) */ } else { d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); if (!GF.local) { try { aimY(o, d); } catch (e) {} } } d.normalize();
  /* (his: 'the triple launcher in the AIR: the crosshair goes down, she doesn't aim down at all') with no pad / mouse aim the volley ran LEVEL off her facing: now the
     touch path the RPG takes (10 aimY: the assist + the air aim's pitch), and fire reports that pitch so her body bends onto it (09 tpsPitch) */
  if (GF.local) { gfW(o, o); d.applyQuaternion(GF.Qv); } /* the camera is drawn through the VIEW frame Qv */ return d; }
function homingUp(p) { return GF.kind === 'flat' ? _hU.set(0, 1, 0) : gravUp(p, _hU); }
function homingTargets(o, d, cone = HOMING.cone, range = HOMING.range) { const out = []; const ca = Math.cos(cone);
  const add = (p, ref) => { const dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z, L = Math.hypot(dx, dy, dz); if (L < 1.2 || L > range) return; const c = (dx * d.x + dy * d.y + dz * d.z) / L; if (c < ca) return; out.push({ ref, p, s: L * (1.6 - c) }); };
  for (const G of golems) if (G.alive && !(G.drop > 0)) add(homingPos({ ref: G }), G);
  if (typeof HIVE !== 'undefined') for (const S of HIVE.live) if (S.awake) for (const H of S.hubs) if (H.alive) add(homingPos({ ref: H }), H);
  out.sort((a, b) => a.s - b.s); return out; }
const homingPos = t => { const r = t.ref, b = r.g ? r.g.position : r.pos, k = r.g ? 1 : (r.cy || (r.h || 1.4) * .55); return b.clone().addScaledVector(homingUp(b), k); };
const homingLive = t => t && t.ref && t.ref.alive && !(t.ref.drop > 0);
function homingFire(P) { P.fireCd = HOMING.cd; P.recoil = 1; tpsSnap(P); lootShot('homing'); /* one ammo per volley (05g) */
  const o = new THREE.Vector3(), d = new THREE.Vector3(); homingAimLine(P, o, d); if (!TPS.on && !(HOMING.downOn && HOMING.downT > 0)) { P.shotPitch = Math.asin(clamp(d.y, -1, 1)); P.shotT = clock; } /* (as the RPG: her body aims along the volley's pitch) */ const T = relHoming(homingTargets(o, d)).slice(0, HOMING.n); /* (build 822) a release volley: the reticle's lock first */
  const rel = !!HOMING.relNow; HOMING.relNow = false; for (let i = 0; i < HOMING.n; i++) HOMING.queue.push({ t: i * HOMING.gap, i, rel, tgt: T.length ? T[i % T.length] : null }); sfxLaunch(); }
function homingTick(dt) { const P = player;
  for (let q = HOMING.queue.length - 1; q >= 0; q--) { const Q = HOMING.queue[q]; Q.t -= dt; if (Q.t > 0) continue; HOMING.queue.splice(q, 1); if (!launcher.visible) continue;
    launcher.updateMatrixWorld(true); const from = safeMuzzle(new THREE.Vector3(0, .17, .45).applyMatrix4(launcher.matrixWorld), gravDir(new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)))); /* the launcher hangs in the WORLD (under GFROOT's last view) */
    const o = new THREE.Vector3(), fw = new THREE.Vector3(); homingAimLine(P, o, fw); const up = homingUp(from).clone();
    const side = new THREE.Vector3().crossVectors(fw, up); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); const a = (Q.i / HOMING.n) * Math.PI * 2 + .4;
    const dir = fw.clone().addScaledVector(side, Math.cos(a) * HOMING.spread).addScaledVector(up, .13 + Math.sin(a) * HOMING.spread * .6).normalize(); /* down the aim line, a small fan */
    const m = new THREE.Group(); m.add(new THREE.Mesh(rocketGeo, homingMat), new THREE.Mesh(noseGeo, noseMat)); m.scale.setScalar(.6); m.position.copy(from); m.up.copy(up); m.lookAt(from.clone().add(dir)); scene.add(m);
    rockets.push({ m, v: dir.multiplyScalar(HOMING.v0), age: 0, launch: .4, hm: true, tgt: Q.tgt, rel: !!Q.rel, aim: fw.clone(), ph: rand(0, 6.28), kind: 'homing' });
    puff(from, fw.clone().multiplyScalar(2), .1, .25, .45, facH(0xffe9a0), facH(0xff7020), true); if (!(Q.i === 0 && gsyn('gs_seek', .55, .96, 1.04)) && !(GSYN.on && Q.i > 0)) sfxSet('whoosh', .3, 1.3, 1.5); } /* (build 828) SYNTH: one whoosh + lock beeps per volley */
  /* the LOCK rings: while she aims the seekers, a ring on each target the next volley would lock */
  const aiming = weapon() === 'homing' && !selecting && (P.aimNow || input.tpsAim || input.firing); let T = [];
  if (aiming && RF.hold && relOn()) T = RF.holdC && !aimGone(RF.holdC) ? [{ p: RF.holdC.pt() }] : []; /* (build 823) release aim: the ring shows only what they will hit */
  else if (aiming) { const o = new THREE.Vector3(), d = new THREE.Vector3(); homingAimLine(P, o, d); T = homingTargets(o, d).slice(0, HOMING.n); }
  HOMING.rings.forEach((r, i) => { const t = T[i]; r.visible = !!t; if (!t) return; r.position.copy(t.p); r.quaternion.copy(camera.quaternion); if (GF.local) r.quaternion.premultiply(GF.Qd); /* the camera is local while she updates */ r.scale.setScalar(.5 * (1 + .12 * Math.sin(clock * 9 + i))); r.rotation.z += 0; }); }
function homingSteer(R, dt) { /* (05 updateRockets, WORLD) speed up to vMax; bend toward the lock at a modest capped rate; a fading corkscrew; leashed to the aim line early */
  const sp = Math.min(HOMING.vMax, R.v.length() + HOMING.acc * dt), dir = R.v.clone().normalize(), p = R.m.position;
  if (R.tgt && !homingLive(R.tgt)) { const T = homingTargets(p, dir, .6, 30); R.tgt = T[0] || null; }
  if (R.rel && !R.tgt && !R.acq && R.age > .35) { R.acq = 1; const T = homingTargets(p, dir, .5, 30); R.tgt = T[0] || null; } /* (build 823) a release seeker with no lock: straight first, then the nearest ahead */ /* its target died: the nearest AHEAD of it, else straight */
  if (R.tgt && R.age > .1) { const tp = homingPos(R.tgt); if (tp.distanceTo(p) < HOMING.prox) { R.boom = true; return; }
    const want = tp.sub(p).normalize(), ang = Math.acos(clamp(dir.dot(want), -1, 1));
    const turn = Math.min(HOMING.turnMax, HOMING.turn0 + HOMING.turnK * R.age) * dt; if (ang > 1e-4) { const ax = new THREE.Vector3().crossVectors(dir, want); if (ax.lengthSq() < 1e-8) ax.copy(homingUp(p)); dir.applyAxisAngle(ax.normalize(), Math.min(ang, turn)); }
    const s1 = new THREE.Vector3().crossVectors(dir, homingUp(p)); if (s1.lengthSq() > 1e-6) { s1.normalize(); const s2 = new THREE.Vector3().crossVectors(s1, dir), w = R.age * HOMING.wobF + R.ph, k = HOMING.wob * dt * Math.max(0, 1 - R.age / 2) / Math.max(4, sp);
      dir.addScaledVector(s1, Math.cos(w) * k).addScaledVector(s2, Math.sin(w) * k).normalize(); } }
  if (R.aim && R.age < HOMING.leashT) { const off = Math.acos(clamp(dir.dot(R.aim), -1, 1)); if (off > HOMING.leash) { const ax = new THREE.Vector3().crossVectors(R.aim, dir).normalize(); dir.copy(R.aim).applyAxisAngle(ax, HOMING.leash); } }
  R.v.copy(dir).multiplyScalar(sp); R.m.up.copy(homingUp(p)); R.m.lookAt(p.clone().add(dir)); }

// ---------------------------------------------------------------- ROCKET FIRE (his: "The rocket launcher is almost unusable, it's too slow. It needs to be faster, or a
// lock system that's not 100% accurate: you lock onto them, let go, and the rocket takes off. Maybe turn it back to AUTO FIRE instead of press-release as a first
// try ... I could see a single-shot heat seeker."). Three modes (perf PLAYER & MOVES: ROCKET FIRE, santa.rktmode):
//   AUTO + CURVE (default): hold = fire at its rate, like the other guns; each rocket bends gently onto a near miss (ROCKET CURVE below) (the touch hold-to-aim / release-to-fire no longer applies to it).
//   PRESS-RELEASE: as before (hold aims, the lift fires once at the reticle's lock).
//   LOCK: hold on a target inside a small cone (RKT2.cone) -> a lock ring closes over RKT2.lockT s with rising beeps; let go -> ONE homing rocket that steers at
//     a capped rate (HOMING TURN) at a point jittered round the target, so a sharp strafe or a dodge can shake it; it lives RKT2.life s. Let go without a full
//     lock = a straight dumb-fire. Targets: the seekers' (robots, golems, hubs) + bots + versus heroes.
// Every rocket flies at ROCKET SPEED (RKT2.v, default 45 m/s: 15 m in ~.33 s; was 26 m/s accelerating, ~.55 s). Blast radius / damage unchanged (docs/WEAPONS.md).
/* (his, Dec 9: 'now that the shooting works a bit better' -- the rocket back to PRESS-RELEASE: one rocket per release) RELEASE is the default again (a new
   key, santa.rktmode2, so an old AUTO choice does not linger); AUTO + CURVE and LOCK stay on ROCKET FIRE. */
const RKT2 = { mode: 'RELEASE', modes: ['RELEASE', 'AUTO', 'LOCK'], v: 45, turn: 2.2, cone: .18, range: 60, lockT: .5, lose: .2, jit: .55, prox: 1.1, life: 3 };
try { const g = k => localStorage.getItem(k), m = g('santa.rktmode2'), v = parseFloat(g('santa.rktv')), t = parseFloat(g('santa.rktturn')); if (RKT2.modes.includes(m)) RKT2.mode = m; if (v >= 20 && v <= 90) RKT2.v = v; if (t >= .5 && t <= 6) RKT2.turn = t; } catch (e) {}
/* ROCKET CURVE (his on 1093: "the rocket launchers shouldn't be heatseeking, but add a very subtle curve to their path, so if you shoot and they're moving by
   somebody, they curve a little bit into hitting them"): the default AUTO + CURVE -- every plain rocket bends gently toward the nearest valid target inside a
   small cone AHEAD of it (RKT2.cc deg), at most RKT2.ct rad/s, and goes off within RKT2.cprox m of it: a rocket passing ~1-2 m from someone bends in and connects, one aimed 5 m off never turns. No lock, no ring, no
   beeps: a projectile behaviour (the AIM rule stays vertical-only vs robots). Perf PLAYER & MOVES: ROCKET CURVE ON / OFF, CURVE CONE, CURVE TURN. */
RKT2.curve = true; RKT2.cc = 10; RKT2.ct = .8; RKT2.cprox = 1.5; /* cprox: a curving rocket goes off within 1.5 m of the target it bends to (a rocket passes THROUGH a bot otherwise: only blocks stop it) */
try { const g = k => localStorage.getItem(k); if (g('santa.rktcurve') === '0') RKT2.curve = false; const c = parseFloat(g('santa.rktcc')), t = parseFloat(g('santa.rktct')); if (c >= 3 && c <= 25) RKT2.cc = c; if (t >= .1 && t <= 2) RKT2.ct = t; } catch (e) {}
function rktCurve(R, dt) { const p = R.m.position; if (R.ctgt && homingLive(R.ctgt) && homingPos(R.ctgt).distanceTo(p) < RKT2.cprox) { R.boom = true; return; } /* the fuse: the target it has been bending to, in the cone or not (it leaves the cone as the rocket passes) */
  const dir = R.v.clone().normalize(), T = rktTargets(p, dir, RKT2.cc * Math.PI / 180, 45)[0]; if (!T) return; R.ctgt = T;
  const tp = homingPos(T); if (tp.distanceTo(p) < RKT2.cprox) { R.boom = true; return; } const want = tp.sub(p).normalize(), ang = Math.acos(clamp(dir.dot(want), -1, 1)); if (ang < 1e-4) return; const ax = new THREE.Vector3().crossVectors(dir, want); if (ax.lengthSq() < 1e-8) return;
  const sp = R.v.length(); dir.applyAxisAngle(ax.normalize(), Math.min(ang, RKT2.ct * dt)); R.v.copy(dir).multiplyScalar(sp); R.m.lookAt(p.clone().add(dir)); }
const RKTL = { held: false, t: 0, tgt: null, out: 0, fire: false, fireTgt: null, beep: 0, ring: null, locked: false };
function rktTargets(o, d, cone = RKT2.cone, range = RKT2.range) { const out = homingTargets(o, d, cone, range), ca = Math.cos(cone);
  const add = ref => { const p = homingPos({ ref }), dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z, L = Math.hypot(dx, dy, dz); if (L < 1.2 || L > range) return; const c = (dx * d.x + dy * d.y + dz * d.z) / L; if (c < ca) return; out.push({ ref, p, s: L * (1.6 - c) }); };
  if (typeof BOT !== 'undefined') for (const B of BOT.list) { if (B.down || !B.root.visible || !botHostile(BOT.you, B)) continue; add(B._rkRef || (B._rkRef = { get alive() { return !B.down && B.root.visible; }, drop: 0, cy: 1.1, get pos() { return B.pos; }, bot: B })); }
  if (NET.on && NET.vs) for (const id in NET.peers) { const P = NET.peers[id]; if (!P.model || !P.model.visible || (typeof netMate === 'function' && netMate(id))) continue; add(P._rkRef || (P._rkRef = { get alive() { return !!(P.model && P.model.visible); }, drop: 0, cy: 1.1, get pos() { return P.model ? P.model.position : _hU.set(0, -999, 0); } })); }
  out.sort((a, b) => a.s - b.s); return out; }
/* LOCK: every frame before the fire branch (10). held = the touch hold (RF) or the trigger (mouse / pad); the lift fires through RKTL.fire */
function rktLockTick(dt) { const P = player, on = RKT2.mode === 'LOCK' && weapon() === 'rpg' && !selecting && model, touch = pads.R.id !== null;
  if (!RKTL.ring) { RKTL.ring = RFX.single('mark', { top: true, tint: [2.4, .5, .3] }); RKTL.ring.u = 1; RKTL.ring.visible = false; RKTL.ring.renderOrder = 9; scene.add(RKTL.ring); }
  RKTL.fire = false; const held = on && (RF.hold || (!touch && input.firing));
  if (held) { RKTL.held = true; const o = new THREE.Vector3(), d = new THREE.Vector3(); homingAimLine(P, o, d); const T = rktTargets(o, d);
    const keep = RKTL.tgt && homingLive(RKTL.tgt) && T.find(t => t.ref === RKTL.tgt.ref);
    if (keep) RKTL.out = 0; else if (RKTL.tgt && (RKTL.out += dt) > RKT2.lose) { RKTL.tgt = null; RKTL.t = 0; }
    if (!RKTL.tgt && T[0]) { RKTL.tgt = T[0]; RKTL.t = 0; RKTL.out = 0; }
    if (RKTL.tgt) { const was = RKTL.t >= RKT2.lockT; RKTL.t += keep || !RKTL.out ? dt : 0; RKTL.locked = RKTL.t >= RKT2.lockT;
      if (RKTL.locked && !was) { if (!sfxLockClick('rpg')) sfxSet('ui', .55, 2.1, 2.2); } /* (1623) the LOCK CLICK (06), the old beep if it is off */ else if (!RKTL.locked && (RKTL.beep -= dt) <= 0) { RKTL.beep = .12; sfxSet('ui', .3, 1.2 + RKTL.t / RKT2.lockT, 1.25 + RKTL.t / RKT2.lockT); } } else RKTL.locked = false; }
  else if (RKTL.held) { RKTL.held = false; if (on && !(touch && RF.hold === false && pads.R.id !== null)) { RKTL.fire = true; RKTL.fireTgt = RKTL.locked && RKTL.tgt && homingLive(RKTL.tgt) ? RKTL.tgt : null; } RKTL.tgt = null; RKTL.t = 0; RKTL.locked = false; }
  const r = RKTL.ring, t = RKTL.tgt; r.visible = !!(held && t); if (r.visible) { const k = clamp(RKTL.t / RKT2.lockT, 0, 1); r.position.copy(homingPos(t)); r.quaternion.copy(camera.quaternion); if (GF.local) r.quaternion.premultiply(GF.Qd); r.scale.setScalar(RKTL.locked ? .45 * (1 + .1 * Math.sin(clock * 20)) : 1.3 - .85 * k); } }
/* a lock rocket (05 updateRockets): constant speed, bends toward its target's jittered point at most HOMING TURN rad/s, goes off within RKT2.prox */
function rktSteer(R, dt) { const p = R.m.position, dir = R.v.clone().normalize();
  if (R.tgt && homingLive(R.tgt) && R.age > .05) { const tp = homingPos(R.tgt).add(R.jit); if (tp.distanceTo(p) < RKT2.prox) { R.boom = true; return; }
    const want = tp.sub(p).normalize(), ang = Math.acos(clamp(dir.dot(want), -1, 1)); if (ang > 1e-4) { const ax = new THREE.Vector3().crossVectors(dir, want); if (ax.lengthSq() < 1e-8) ax.copy(homingUp(p)); dir.applyAxisAngle(ax.normalize(), Math.min(ang, RKT2.turn * dt)); } }
  R.v.copy(dir).multiplyScalar(RKT2.v); R.m.up.copy(homingUp(p)); R.m.lookAt(p.clone().add(dir)); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), N = { AUTO: 'AUTO + CURVE (hold = fire; a gentle bend onto a near miss)', RELEASE: 'PRESS-RELEASE', LOCK: 'LOCK (hold on a target, let go = one homing rocket)' }, lb = () => b.textContent = 'ROCKET FIRE: ' + N[RKT2.mode]; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RKT2.mode = RKT2.modes[(RKT2.modes.indexOf(RKT2.mode) + 1) % 3]; lb(); try { localStorage.setItem('santa.rktmode2', RKT2.mode); } catch (er) {} }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { perfStep('ROCKET SPEED', () => RKT2.v, v => { RKT2.v = v; try { localStorage.setItem('santa.rktv', v); } catch (er) {} }, 5, 20, 90, v => v + ' m/s');
    { const c = document.createElement('button'), lc = () => c.textContent = 'ROCKET CURVE: ' + (RKT2.curve ? 'ON' : 'OFF'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RKT2.curve = !RKT2.curve; lc(); try { localStorage.setItem('santa.rktcurve', RKT2.curve ? '1' : '0'); } catch (er) {} }); perfRow('PLAYER & MOVES', c); }
    perfStep('CURVE CONE', () => RKT2.cc, v => { RKT2.cc = v; try { localStorage.setItem('santa.rktcc', v); } catch (er) {} }, 1, 3, 25, v => v + ' deg');
    perfStep('CURVE TURN', () => RKT2.ct, v => { RKT2.ct = v; try { localStorage.setItem('santa.rktct', v); } catch (er) {} }, .05, .1, 2, v => v.toFixed(2) + ' rad/s');
    perfStep('HOMING TURN (lock rocket)', () => RKT2.turn, v => { RKT2.turn = v; try { localStorage.setItem('santa.rktturn', v); } catch (er) {} }, .2, .6, 6, v => v.toFixed(1) + ' rad/s'); } }, 0);

// SWAP FLOURISH (his, build 338: "when you select a new weapon it'd be cool if, like the pistol, she threw them up in the air and spun them"; then, build 351:
// "When you pull out the pistol, she goes from her HIP, where the pistol is holstered, UP into the air, and the pistol spins around a few times in her hand.
// With dual, both of them do that. With a rifle, the same thing. Rocket launcher, I don't know."). THE DRAW: pistols start at the holster the moment the
// gun changes (SWAP.half -- the hand is at her thigh), her hand ARCS UP to about head height in front of her shoulder (IK, FLOURISH.arm), the gun TWIRLS
// K.spins times IN HER HAND about its own axis on the weapon bone (gunTwirl), then the arm eases back into the hold. Dual: both hands (the left arm
// mirrors the right), the left gun a beat behind. Rifles: the same from where the over-shoulder draw leaves it, a wider arc, one spin. Launchers: the
// heavy heft (a dip + settle). She moves the whole time; a fire press ends it at once; a swap within FLOUR.rapid s of the last one skips it.
// gunTwirl(obj, n, dur, delay, ax): THE shared twirl on a weapon bone (the loot pickup can use it too) -- an offset on the object's local rotation,
// its authored transform put back every frame and at the end.
const FLOUR = { on: true, rapid: .6, last: -9, prev: -9, t: 9, d: .7, kind: null, hold: null, p0: null, w: 0,
  arm: { up: .2, fwd: .3, side: .1, rise: .3, out: .78 },
  K: { pistol: { d: .72, spins: 3, at: 'half', ax: 'z' }, dual: { d: .76, spins: 3, at: 'half', ax: 'z', lag: .07 },
    rifle: { d: .78, spins: 1, at: 'end', ax: 'z', wide: 1.25 }, rifle_auto: { d: .78, spins: 1, at: 'end', ax: 'z', wide: 1.25 },
    rpg: { d: .45, dip: .14, at: 'end' }, homing: { d: .45, dip: .14, at: 'end' } } };
try { if (localStorage.getItem('santa.flourish') === '0') FLOUR.on = false; } catch (e) {}
function flourishSwapNote() { FLOUR.prev = FLOUR.last; FLOUR.last = clock; } /* (06 swapTo) */
function flourishStart(at = 'end') { const w = weapon(), K = FLOUR.K[w]; if (!FLOUR.on || !K || K.at !== at || FLOUR.last - FLOUR.prev < FLOUR.rapid) return; try { if (clock - (HDRAW.thrAt == null ? -9 : HDRAW.thrAt) < (HDRAW.thrAfter === 'SPIN' ? .05 : HDRAW.thrHold + .3)) return; } catch (e) {} /* (12n) back from a THROW: no spin (real swaps keep it) */
  FLOUR.kind = w; FLOUR.t = 0; FLOUR.d = K.d; FLOUR.p0 = null; twirlStop();
  if (K.dip) { sfxSet('clang', .32, .62, .72); return; } sfxSet('whoosh', .3, 1.35, 1.55);
  const o = isPis() ? pistol : longGun; gunTwirl(o, K.spins, K.d * .58, K.d * .24, K.ax); }
const flourLive = () => !!FLOUR.kind && FLOUR.t < FLOUR.d;
const _flA = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }, _flQ = new THREE.Quaternion(), _flM = new THREE.Matrix4();
const flEase = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
// ---- gunTwirl: the shared spin on a weapon bone
const TWIRL = { list: [] };
function gunTwirl(o, n = 2, dur = .5, delay = 0, ax = 'z') { if (!o) return; const old = TWIRL.list.find(T => T.o === o); if (old) twirlEnd(old);
  TWIRL.list.push({ o, n, d: dur, t: -delay, ax, par: null, q0: null }); } /* its base is taken when the spin begins (the gun may still be on its way into the hand) */
const twirlAng = T => -T.n * 6.2832 * flEase(T.t / T.d);
function twirlEnd(T) { if (T.par && T.o.parent === T.par && !(T.o === pistol && gripPis())) T.o.quaternion.copy(T.q0); TWIRL.list.splice(TWIRL.list.indexOf(T), 1); }
function twirlStop() { for (const T of [...TWIRL.list]) twirlEnd(T); }
function twirlTick(dt) { for (const T of [...TWIRL.list]) { T.t += dt; if (FLOUR.hold != null) T.t = FLOUR.hold * T.d; if (T.t <= 0) continue;
    if (!T.par) { T.par = T.o.parent; T.q0 = T.o.quaternion.clone(); }
    if (T.o.parent !== T.par) { TWIRL.list.splice(TWIRL.list.indexOf(T), 1); continue; } /* re-homed (holstered): its new transform stands */
    const fresh = T.o === pistol && gripPis(); if (!fresh) T.o.quaternion.copy(T.q0); if (T.t >= T.d) { if (fresh) TWIRL.list.splice(TWIRL.list.indexOf(T), 1); else twirlEnd(T); continue; } T.o.quaternion.multiply(_flQ.setFromAxisAngle(_flA[T.ax], twirlAng(T))); } }
// ---- the arm: hip -> up in front of her shoulder -> back to the hold (before the dual mirror, so the left arm follows)
function flourishArm() { const P = player, K = FLOUR.K[FLOUR.kind]; FLOUR.w = 0; if (!flourLive() || !K || K.dip || !B.RightArm || !B.RightForeArm || !B.RightHand || P.kd) return;
  const u = FLOUR.hold != null ? FLOUR.hold : FLOUR.t / FLOUR.d, A = FLOUR.arm, wd = K.wide || 1, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  model.updateMatrixWorld(true); const S = B.RightArm.getWorldPosition(new THREE.Vector3()), H = B.RightHand.getWorldPosition(new THREE.Vector3());
  if (!FLOUR.p0) FLOUR.p0 = H.clone(); /* where the draw left her hand: at the holster (pistols) / over the shoulder (rifles) */
  const pk = S.clone().add(new THREE.Vector3(fx * A.fwd * wd - fz * A.side, A.up * wd, fz * A.fwd * wd + fx * A.side)); /* her right = (-fz, 0, fx) */
  const r = flEase(u / A.rise), ctl = FLOUR.p0.clone().lerp(pk, .5).add(new THREE.Vector3(fx * .25 * wd, 0, fz * .25 * wd)); /* the arc swings out in front */
  const path = u < A.rise ? FLOUR.p0.clone().multiplyScalar((1 - r) * (1 - r)).addScaledVector(ctl, 2 * r * (1 - r)).addScaledVector(pk, r * r) : pk.clone().add(new THREE.Vector3(0, .025 * Math.sin(u * 30), 0));
  const w = 1 - flEase((u - A.out) / (1 - A.out)); FLOUR.w = w;
  ik2(B.RightArm, B.RightForeArm, B.RightHand, H.lerp(path, w), new THREE.Vector3(-fz * .6, -.5, fx * .6)); }
function flourishTick(dt) { const P = player, K = FLOUR.K[FLOUR.kind];
  if (flourLive() && ((input.firing && P.swapT >= SWAP.half * 2) || weapon() !== FLOUR.kind || P.kd || !FLOUR.on)) { FLOUR.t = FLOUR.d; twirlStop(); } /* a shot / another swap: straight out */
  if (flourLive()) FLOUR.t += dt;
  twirlTick(dt);
  if (K && K.lag && pistolL.visible && TWIRL.list.length) { const T = TWIRL.list.find(T => T.o === pistol); /* the left gun a beat behind: its own extra turn on top of the mirror */
    if (T && T.t > 0) { const lagT = { n: T.n, d: T.d, t: Math.max(0, T.t - K.lag) }; pistolL.matrix.multiply(_flM.makeRotationAxis(_flA[T.ax], twirlAng(lagT) - twirlAng(T))); pistolL.updateMatrixWorld(true); } }
  if (K && K.dip && launcher.visible && flourLive()) { const u = FLOUR.t / FLOUR.d; launcher.position.y -= K.dip * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u * .5); }
  if (FLOUR.kind && !flourLive()) { if (K && !K.dip && FLOUR.t < 9) sfxClink(); FLOUR.kind = null; FLOUR.t = 9; FLOUR.w = 0; } }

// THE PLASMA SLIDE (his: "an effect when you slide -- a plasma slide. When you swipe DOWN on the right stick while running, you do that slide tackle;
// deform the grid if it doesn't already. Samus in Smash Bros does a slide attack like that"). The slide's physics + length are unchanged; on top:
//  * a BOW WAVE -- a curved cyan -> magenta sheet of plasma rising off the ground in front of her feet, flickering, fading with the slide
//  * a STREAK -- a ribbon along the ground behind her (her last SLT.n foot points), hot at her feet, cooling to nothing
//  * SPARKS kicked back off the ground; the GRID gets a moving wake under her (wsWake) and a plasma kick on each hit
//  * HITS: an enemy in her path takes SLT.dmg and is LAUNCHED (SLT.knock up -- an air-combo starter); blocks / props in front of her shins break
// SLIDE TACKLE ON / OFF on the perf panel (off = the old slide: 1 damage, a small pop).
// (his, build 378: "I want the slide tackle FASTER and STRONGER. The effect right now is a 2D arrow thing on the ground; that's not what I meant at all. It's
// supposed to look like you're actually DIGGING THROUGH THE GROUND, with PLASMA CRYSTALS. Jagged things come up in a V SHAPE on either side of where you're
// sliding ... the grid deforms, and you break stuff: crates, characters, kick through houses -- if there's a thick stack of blocks ... kick through a bunch
// of them"; his reference: images/reference/fx/slide_kick_ground_burst.jpg). THE PLASMA SLIDE, v2:
//  * FEEL: SLT.v m/s burst (was SLIDE.v 9), the kick pose at once (the clip starts at SLT.from), a heavier hit (SLT.dmg, SLT.knock up, SLT.hs hit-stop, a kick)
//  * CRYSTALS: jagged faceted shards (one instanced mesh, SLT.max) thrust up out of the ground in pairs at her feet, leaning OUT, drifting outward as they age
//    (so the trail opens in a V behind her), then crack + sink away over SLT.life s, a few chips flying; ground chunks kicked up at her heel; a short
//    glowing GOUGE line in the ground under her
//  * GRID: a deep furrow along the path (a strong wake every frame + a plasma kick every SLT.kickEvery s)
//  * BREAKS THROUGH: enemies (launched), props, and BLOCKS -- a slide-height tunnel (SLT.tunnel: w x h) carved through the cells ahead (bulletHit, the
//    voxel carve too); she keeps her momentum, a little slower per block
// SLIDE TACKLE ON / OFF on the perf panel (off = the old slide: 9 m/s, 1 damage, a small pop, no FX).
const SLT = { on: true, v: 14, from: .48, dmg: 2.5, knock: 13, hs: .06, reach: 1.4, max: 140, life: .45, every: .022, n: 18, w: .12, slow: .93, kickEvery: .09,
  tunnel: { w: [-.6, -.3, 0, .3, .6], h: 1.75, from: .3, to: 1.35 }, loss: .0025, lossMax: .35, frontEvery: .07, col: [.25, 2.2, 2.6], col2: [2.4, .45, 1.9] };
try { if (localStorage.getItem('santa.slidetk') === '0') SLT.on = false; } catch (e) {}
/* (1030, his: "she slide tackles in the direction of the camera ... she needs to slide tackle in whatever direction she's facing, that's how the melee works")
   SLT.dirMode: 'face' = no stick held -> her FACING (P.yaw); 'cam' = the old camera forward. A held left stick still steers it either way. Perf: SLIDE DIR. */
SLT.dirMode = 'face'; try { if (localStorage.getItem('santa.slidedir') === 'cam') SLT.dirMode = 'cam'; } catch (e) {}
const slideV = () => SLT.on ? SLT.v : SLIDE.v; /* (10) the burst + the slide's own speed */
{ /* THE CRYSTAL: a jagged 5-sided shard, base at y 0, tip at y 1 (a bent, uneven point); colour: hot magenta root -> cyan body -> white tip */
  const g = new THREE.ConeGeometry(.5, 1, 5, 3, false); g.translate(0, .5, 0); const P = g.attributes.position, C = [];
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), j = .32 * (1 - y); P.setX(i, P.getX(i) * (.7 + Math.sin(i * 12.9898) * .3) + j * Math.sin(i * 3.1) * .25); P.setZ(i, P.getZ(i) * (.7 + Math.cos(i * 7.233) * .3));
    const c = y < .35 ? [2.4 - y * 3, .5 + y * 4, 1.9 + y] : y < .85 ? [.3 + (y - .35) * .8, 2.1 + (y - .35), 2.6] : [2.6, 2.8, 2.9]; C.push(...c); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  SLT.col0 = SLT.col.slice(); SLT.col20 = SLT.col2.slice(); /* (957) the SLIDE cosmetic slot (03e): the crystals, sparks, gouge re-bake from the stock colours */
  cosHook('slide', () => { const A = g.attributes.color; for (let i = 0; i < A.count; i++) { const c = cosC('slide', [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]]); A.setXYZ(i, c[0], c[1], c[2]); } A.needsUpdate = true;
    const a = cosC('slide', SLT.col0), b = cosC('slide', SLT.col20); for (let k = 0; k < 3; k++) { SLT.col[k] = a[k]; SLT.col2[k] = b[k]; } });
  SLT.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, flatShading: true }), SLT.max);
  SLT.mesh.count = 0; SLT.mesh.frustumCulled = false; scene.add(SLT.mesh); SLT.spk = []; SLT.acc = 0; SLT.kick = 0;
  /* the gouge: a short glowing ribbon in the ground under her */
  const tg = new THREE.BufferGeometry(), tp = new Float32Array(SLT.n * 2 * 3), tc = new Float32Array(SLT.n * 2 * 3), ti = [];
  for (let i = 0; i < SLT.n - 1; i++) { const k = i * 2; ti.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3)); tg.setIndex(ti);
  SLT.trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  SLT.trail.visible = false; SLT.trail.frustumCulled = false; scene.add(SLT.trail); SLT.pts = []; }
const _sP = new THREE.Vector3(), _sU = new THREE.Vector3(), _sR = new THREE.Vector3(), _sQ = new THREE.Quaternion(), _sM = new THREE.Matrix4(), _sS = new THREE.Vector3(), _sA = new THREE.Vector3();
function slideSpike(at, up, out, dir, h) { const pk = typeof slK === 'function' ? slK('part') : 1; if (pk <= 0 || (pk < 1 && Math.random() > pk)) return; if (pk > 1) h *= pk; /* (build 511) SLIDE PARTICLES */ if (SLT.spk.length >= SLT.max) SLT.spk.shift();
  /* leaning OUT (and a little back): the shard's axis = up tilted toward `out` */
  const ax = up.clone().multiplyScalar(Math.cos(rand(.45, .85))).addScaledVector(out, rand(.5, .8)).addScaledVector(dir, -rand(.05, .3)).normalize();
  SLT.spk.push({ p: at.clone(), ax, out: out.clone(), q: new THREE.Quaternion().setFromUnitVectors(_sA.set(0, 1, 0), ax).multiply(new THREE.Quaternion().setFromAxisAngle(_sA.set(0, 1, 0), rand(0, 6.28))),
    h: h * rand(.7, 1.15), w: rand(.16, .26), t: 0, life: SLT.life * rand(.85, 1.2) }); }
// THE BLOCK CARVE (build 617 for the slide; build 641 shared with the MELEE): every block in a box ahead of her breaks -- `from`..`reach` m along dir,
// at each offset in `ws` (m along right), from .15 m up to `h` m (her whole collision height 1.7 in 07, or a strike's bite). Each break takes the block
// path (bulletHit: debris, loot, the collapse of what it held up, regrowth); props + the voxel world too; the carved cells go online as one 'tn' event
// (11 netTunnel). The feel: the material crunch, a shake, a plasma warp kick at the front (every st.frontEvery s while breaking). STATIC boxes are not
// touched (they still stop her). Returns the number broken.
function blockCarve(pw, dir, up, right, from, reach, ws, h0, dt, st, big = 1) {
  let broke = 0, mat = null; const gone = [];
  for (let f = from; f <= reach + 1e-6; f += CELL * .7) for (const sx of ws) for (let h = .15; h <= h0 + 1e-6; h += CELL * .8) {
    _sP.copy(pw).addScaledVector(dir, f).addScaledVector(right, sx).addScaledVector(up, h);
    const ci = Math.floor(_sP.x / CELL), cj = Math.floor(_sP.y / CELL), ck = Math.floor(_sP.z / CELL);
    if (cells.get(key(ci, cj, ck))) { const r = bulletHit(_sP, dir, 3); if (r) { broke++; gone.push(ci, cj, ck); if (!mat) mat = r; if (broke < 4) impactFx(_sP.clone(), dir.clone(), r); } } }
  for (let f = Math.max(.6, from); f <= reach + .2; f += .5) for (const hh of [.35, .9, 1.45]) { if (hh > h0 + .2) continue; _sP.copy(pw).addScaledVector(dir, f).addScaledVector(up, hh); const R = typeof propAt === 'function' && propAt(_sP, .1); if (R && R.alive) { hurtProp(R, 6, dir.clone().multiplyScalar(2)); impactFx(_sP.clone(), dir.clone(), 'block_wood'); broke++; } }
  if (typeof voxCarve === 'function' && typeof VOX !== 'undefined' && VOX && VOX.on) for (const hh of [.6, 1.3]) if (hh < h0 + .3) broke += voxCarve(_sP.copy(pw).addScaledVector(dir, (from + reach) / 2).addScaledVector(up, hh), .8 * big, dir.clone(), 24) ? 1 : 0;
  if (gone.length && typeof netTunnel === 'function') netTunnel(gone);
  if (broke) { shk('melee', .22 * slK('master') * big); if (SLSND.on) { const m = String(mat || 'block_rock').replace('block_', ''); sfxImpact(m === 'metal' ? 'metal' : m === 'wood' ? 'wood' : 'stone', broke >= 4); } else sfxSet('crash', .5, .9, 1.1); /* (build 388) the material smash (throttled in 06) */
    st.front = (st.front || 0) - dt; if (st.front <= 0 && typeof warpBlast === 'function') { st.front = SLT.frontEvery; WARP.slide = true; warpBlast(_sP.copy(pw).addScaledVector(dir, Math.min(reach, 1)).addScaledVector(up, .8), 1.4 * big, .6 * big, 'plasma', '', 1); WARP.slide = false; } }
  return broke; }
function slideTackle(P, dt) { /* (10, while P.slideT > 0, in her frame) the hits + the FX, in the world */
  const pw = gravPt(P.pos).clone(), dir = gravDir(P.slideDir.clone()).normalize(), up = (GF.kind === 'flat' ? _sU.set(0, 1, 0) : gravUp(pw, _sU)).clone();
  if (!SLT.on) { for (const G of golems) if (G.alive && !P.slideHit.has(G) && Math.hypot(G.pos.x - pw.x, G.pos.z - pw.z) < 1.1) { P.slideHit.add(G); hurtGolem(G, 1, dir.clone()); G.vel.y = 6; } return; }
  const k = clamp(P.slideT / SLIDE.dur, 0, 1), right = _sR.crossVectors(dir, up).normalize().clone(); /* her right */
  /* THE HIT: enemies in her path -- launched, a hit-stop, a camera kick */
  for (const G of golems) { if (!G.alive || P.slideHit.has(G) || G.drop > 0) continue; if (G.pos.distanceTo(pw) > SLT.reach + (G.r || .5) * .5) continue;
    P.slideHit.add(G); hurtGolem(G, SLT.dmg, dir.clone().multiplyScalar(2.2)); G.vel.y = Math.max(G.vel.y || 0, SLT.knock); if (G.vel) G.vel.addScaledVector(dir, 4);
    const hp = G.pos.clone().addScaledVector(up, .6); if (typeof enemyHitFx === 'function') enemyHitFx(G, SLT.dmg, dir, hp, !G.alive);
    if (typeof warpBlast === 'function') { WARP.slide = true; warpBlast(hp, 1.6, 1, 'plasma', '', 1); WARP.slide = false; } sfxSet('mhit', .6, .8, .95); if (SLSND.on) sfxImpact(melMat(G), !G.alive); /* (build 388) + the material smash */ shk('melee', .3 * slK('master')); HST.t = Math.max(HST.t, SLT.hs); if (typeof haptic === 'function') haptic(25);
    for (let q = 0; q < 6; q++) slideSpike(hp.clone().addScaledVector(up, -.6).addScaledVector(right, rand(-.5, .5)), up, right.clone().multiplyScalar(q % 2 ? 1 : -1), dir, rand(.9, 1.4)); }
  /* HEROES in her path (Colin): a bot / another player, once per slide (12 heroHurt) */ if (typeof heroBodies === 'function') for (const H of heroBodies()) { if (P.slideHit.has(H.ref) || H.p.distanceTo(pw) > SLT.reach + .3) continue; P.slideHit.add(H.ref); heroHurt(H, 3, dir.clone(), 'melee', SLT.knock * .6); shk('melee', .3); sfxSet('mhit', .6, .8, .95); }
  /* THE TUNNEL (build 617, his: "it should just DESTROY THROUGH BLOCKS ... smash through even four or five layers: however long you go, that's your POWER
     SMASH ... really break INTO buildings, or break out"): every block in a box ahead of her breaks as she passes -- her width (SLT.tunnel.w offsets) x her
     WHOLE collision height (07 HEIGHT 1.7: the old 1.2 m tunnel left a row at chest height that stopped her dead at the first wall) x the step ahead (its
     reach grows with her speed, so a long frame can't skip a layer). Blocks never stop her: each one costs SLT.loss of the slide's speed (to SLT.lossMax),
     so it crunches heavy but punches through as many layers as the slide lasts. Each break: the block path (bulletHit: debris, loot, the collapse of what
     it held up, regrowth), a crunch, a warp kick at the front; online the carved cells go out as one 'tn' event. STATIC boxes (cover, parkour) still stop her. */
  const T = SLT.tunnel, broke = blockCarve(pw, dir, up, right, T.from, T.to + Math.hypot(P.vel.x, P.vel.z) * dt * 1.5, T.w, T.h, dt, SLT);
  if (broke) P.slideLoss = Math.min(SLT.lossMax, (P.slideLoss || 0) + broke * SLT.loss); /* (10 reads it: the slide's target speed) -- never a per-frame velocity scrub */
  /* THE CRYSTALS: pairs at her feet, leaning out; ground chunks at her heel */
  SLT.acc += dt; while (SLT.acc >= SLT.every) { SLT.acc -= SLT.every; const h = (.55 + .65 * k) * rand(.8, 1.1);
    for (const sg of [-1, 1]) { const o = right.clone().multiplyScalar(sg); slideSpike(_sP.copy(pw).addScaledVector(o, rand(.28, .42)).addScaledVector(dir, rand(-.15, .2)).addScaledVector(up, -.05), up, o, dir, h); } }
  if (Math.random() < dt * 30 * slK('part')) { const o = right.clone().multiplyScalar(Math.random() < .5 ? -1 : 1); _sP.copy(pw).addScaledVector(o, .3);
    spawnDebris(_sP.x, _sP.y + .05, _sP.z, (o.x * rand(2, 4) - dir.x * rand(1, 3)) + up.x * rand(3, 6), up.y * rand(3, 6) + o.y * 2, (o.z * rand(2, 4) - dir.z * rand(1, 3)) + up.z * rand(3, 6), Math.random() < .5 ? 0x3a3346 : 0x5a4f66, rand(.08, .16), rand(.5, .9), 10); }
  for (let q = 0; q < 2; q++) if (Math.random() < slK('part')) spark(_sP.copy(pw).addScaledVector(dir, -.2).addScaledVector(up, .05), dir.clone().multiplyScalar(-rand(2, 5)).addScaledVector(up, rand(1.5, 4)).addScaledVector(right, rand(-1.5, 1.5)), rand(.2, .35), rand(.15, .3), 12 + Math.floor(rand(0, 4)), Math.random() < .5 ? SLT.col : SLT.col2, { drag: 3 });
  /* the gouge + the grid furrow */
  SLT.pts.unshift({ p: pw.clone().addScaledVector(up, .02), r: right.clone(), t: 0 }); if (SLT.pts.length > SLT.n) SLT.pts.length = SLT.n;
  if (typeof wsWake === 'function' && typeof wSheet === 'function' && wSheet()) { const wk = slK('warp'); wsWake(pw, (3.5 * k + 1.2) * wk, hexRGB(cosC('slide', 0x36e8ff)), 16, .7 * Math.min(1, wk)); for (const sg of [-1, 1]) wsWake(_sP.copy(pw).addScaledVector(right, sg * .9).addScaledVector(dir, -.6), (2 * k + .6) * wk, hexRGB(cosC('slide', 0xff3ad2)), 10, .5 * Math.min(1, wk)); }
  SLT.kick -= dt; if (SLT.kick <= 0 && typeof warpBlast === 'function') { SLT.kick = SLT.kickEvery; WARP.slide = true; warpBlast(_sP.copy(pw).addScaledVector(dir, -.4), 1.1, .45 * k + .2, 'plasma', '', 1); WARP.slide = false; }
  if (!SLSND.on && Math.random() < dt * 10) sfxSet('imp_metal', .1, 1.6, 2.1); /* the crackle (OLD; NEW: 06 sfxSlideTick) */ }
function slideFxTick(dt) { /* (10, every frame) the crystals grow / crack / sink; the gouge cools */
  const L = SLT.spk; let n = 0;
  for (let i = L.length - 1; i >= 0; i--) { const S = L[i]; S.t += dt; if (S.t >= S.life) { if (Math.random() < .6) spawnDebris(S.p.x + S.ax.x * S.h * .5, S.p.y + S.ax.y * S.h * .5, S.p.z + S.ax.z * S.h * .5, S.out.x * rand(1, 3), rand(1.5, 4), S.out.z * rand(1, 3), cosC('slide', 0x7ff6ff), rand(.05, .1), rand(.3, .6), 10); L.splice(i, 1); } }
  for (const S of L) { const u = S.t / S.life, grow = Math.min(1, S.t / .055), sink = u > .55 ? (u - .55) / .45 : 0;
    S.p.addScaledVector(S.out, dt * 1.6 * (1 - u)); /* drifting out: the V opens behind her */
    const hh = S.h * grow * (1 - sink * .85), ww = S.w * (1 - sink * .5) * (1 + .2 * Math.sin(S.t * 60) * (1 - grow));
    _sS.set(ww, Math.max(.001, hh), ww); _sP.copy(S.p).addScaledVector(S.ax, -sink * S.h * .35); _sM.compose(_sP, S.q, _sS); SLT.mesh.setMatrixAt(n++, _sM); }
  SLT.mesh.count = n; SLT.mesh.instanceMatrix.needsUpdate = true;
  for (const s of SLT.pts) s.t += dt; while (SLT.pts.length && SLT.pts[SLT.pts.length - 1].t > .35) SLT.pts.pop();
  const m = SLT.pts.length; SLT.trail.visible = m > 1; if (m < 2) return; const g = SLT.trail.geometry, Pa = g.attributes.position.array, C = g.attributes.color.array;
  for (let i = 0; i < SLT.n; i++) { const s = SLT.pts[Math.min(i, m - 1)], u = i < m ? Math.max(0, 1 - s.t / .35) * (1 - i / SLT.n) : 0, w = SLT.w * (.5 + .5 * u);
    for (let e = 0; e < 2; e++) { const o = (i * 2 + e) * 3, sg = e ? 1 : -1; Pa[o] = s.p.x + s.r.x * w * sg; Pa[o + 1] = s.p.y + s.r.y * w * sg; Pa[o + 2] = s.p.z + s.r.z * w * sg;
      const mm = u * u * 1.4; C[o] = (2.6 * u + SLT.col2[0] * (1 - u)) * mm; C[o + 1] = (2.6 * u + SLT.col2[1] * (1 - u)) * mm; C[o + 2] = (2.8 * u + SLT.col2[2] * (1 - u)) * mm; } }
  g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; }

// GRIP tuning on the perf panel (per hero): X / Y / Z (cm) and ROT (deg) in her hand's frame -- X along the fingers, Y toward the index finger, Z out of
// the back of the hand (mirrored for the left)
function gripPanel(box) { const d = document.createElement('div'); d.className = 'prow'; box.appendChild(d);
  const rows = [['GRIP X', 'x', .005], ['GRIP Y', 'y', .005], ['GRIP Z', 'z', .005], ['GRIP ROT', 'rot', .05]];
  const draw = () => { const t = gripTune(); d.innerHTML = `<button data-g="on">DUAL GRIP ${GRIP.on ? 'ON' : 'OFF'}</button>` + rows.map(([n, k]) => `<span style="display:inline-flex;gap:2px;align-items:center"><button data-g="${k}" data-d="-1">&minus;</button><b style="font:700 11px system-ui;color:#fff;min-width:74px;text-align:center">${n} ${k === 'rot' ? Math.round(t[k] * 57.3) + '°' : Math.round(t[k] * 1000) / 10}</b><button data-g="${k}" data-d="1">+</button></span>`).join('') + '<button data-g="reset">GRIP RESET</button>'; };
  d.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); const k = b.dataset.g, t = gripTune();
    if (k === 'on') GRIP.on = !GRIP.on; else if (k === 'reset') Object.assign(t, { x: 0, y: 0, z: 0, rot: 0 }); else { const r = rows.find(r => r[1] === k); t[k] = Math.round((t[k] + +b.dataset.d * r[2]) * 1000) / 1000; }
    gripSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); }); draw(); }

// THE SPINE STABILISER (his: "holding the grenade, about-to-throw pose ... her torso is locked, so she does this HINGE where she's kind of wobbling, because
// her upper spine joints aren't GYROSCOPIC ... Same thing with the RIFLE poses: holding the rifle while she runs, she BOBS and is kind of hunched down, her
// head and spine facing down, bobbing, because it's just a pose from the torso up"). After the mixer, whenever an UPPER-BODY pose is layered over her run
// (a gun held up: rifle / SMG / launcher / pistol aim; the grenade wind-up / hold / throw): (1) the CHEST (Spine2's up axis: Spine2 -> Neck) is turned back
// toward upright in her frame -- STAB.w of the run's pitch / roll / bob cancelled, spread over Spine / Spine1 / Spine2 -- the hips and legs run free;
// (2) the HEAD / Neck are levelled the same way (no nodding down); (3) the aim pitch (tpsPitch / aimChest) is applied AFTER, so aiming up / down still
// works; (4) 1 - STAB.w of the motion is kept, so she is not a statue. Every hero (bone names), bots / puppets that share the pose code too.
const STAB = { on: true, w: .85, head: .45, yaw: .85, split: [.3, .35, .35], rate: 10 }; // (build 472) head .8 -> .45 + the head YAW (below)
// (5) THE HEAD'S HEADING (build 472, his: "When she runs, because we tilted the body up, her head is just looking off to her RIGHT. She looks kind of crazy,
// not looking where she's going. Bring that back a little."): the gun poses turn her shoulders (the stock at the cheek), and the head rode along. Her head's
// forward (from the BIND pose: shoulders -> right, hips -> head -> up) is turned about up toward her heading (P.yaw: the run, or the aim while aiming), STAB.yaw of it.
function headFwd(rc) { if (rc.headFw !== undefined) return rc.headFw; rc.headFw = null; let sk = null; rc.scene.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton.bones.includes(rc.headB)) sk = o.skeleton; }); if (!sk) return null;
  const BW = re => { const b = sk.bones.find(o => re.test(o.name)); return b ? new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.indexOf(b)].clone().invert()) : null; };
  const hd = BW(/Head$/), hp = BW(/Hips$/), ra = BW(/RightArm$/), la = BW(/LeftArm$/); if (!hd || !hp || !ra || !la) return null;
  const up = hd.clone().sub(hp).normalize(), rt = ra.clone().sub(la); rt.addScaledVector(up, -rt.dot(up)).normalize(); const hq = new THREE.Quaternion();
  new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(rc.headB)]).invert().decompose(new THREE.Vector3(), hq, new THREE.Vector3()); return rc.headFw = new THREE.Vector3().crossVectors(up, rt).applyQuaternion(hq.invert()); }
function poseProbe() { const rc = RECS[charId]; if (!rc || !rc.neckB || !rc.headB) return null; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  rc.spine.getWorldPosition(a); rc.neckB.getWorldPosition(b); rc.headB.getWorldPosition(c); const ch = b.clone().sub(a).normalize(); const f = headFwd(rc); rc.headB.getWorldQuaternion(_wq); d.copy(f).applyQuaternion(_wq);
  const dg = x => +(x * 57.3).toFixed(0); return { chest: dg(Math.acos(clamp(ch.y, -1, 1))), headDown: dg(Math.asin(clamp(-d.y, -1, 1))), neckBend: dg(Math.acos(clamp(ch.dot(c.clone().sub(b).normalize()), -1, 1))), tpsP: dg(player.tpsPitch || 0), downK: +(player.downK || 0).toFixed(2), gun: gunEls().map(dg), handY: (() => { const wr = handBone(); if (!wr) return null; wr.getWorldQuaternion(_wq); return dg(Math.asin(clamp(new THREE.Vector3(0, 1, 0).applyQuaternion(_wq).y, -1, 1))); })(), tubeW: +(player.tubeW || 0).toFixed(2), st: [player.holdUp ? 1 : 0, player.posedRpg ? 1 : 0, +(player.handK || 0).toFixed(2), +(player.restUp || 0).toFixed(2), player.aimNow ? 1 : 0], aimWant: player.aimWant == null ? null : dg(player.aimWant) }; }
/* (build 864, his: "when you look UP ... you tilt so far up that she starts looking BACKWARDS. Her whole body does 180 degrees"): the elevation was asin(y),
   which FOLDS past vertical (100 deg read as 80) -- gunArmUp's walk-out then pushed the arms FURTHER (a runaway at gain 2 up to armMax) and the barrel ended
   up over her head pointing back, where aimChest read its heading as ~180 deg off and twisted her chest round. Now the elevation is signed in her own
   vertical plane, atan2(y, along her heading): continuous through vertical (> 90 deg = tipping back), so the walk-out converges */
const gunElv = v => { const P = player, f = v.x * Math.sin(P.yaw) + v.z * Math.cos(P.yaw); return Math.atan2(v.y, f); };
function gunEls() { const out = [], v = new THREE.Vector3(), q = new THREE.Quaternion(); model.updateMatrixWorld(true); const el = o => { o.getWorldQuaternion(q); return gunElv(v.applyQuaternion(q).normalize()); };
  if (isTube()) { v.set(0, 0, 1); out.push(el(launcher)); } else if (isLong()) { const L = LONG[weapon()]; if (gmStd() && L && L.bar) v.copy(L.bar); else v.set(-1, 0, 0); out.push(el(longGun)); } else if (isPis()) { for (const sd of weapon() === 'dual' ? ['Right', 'Left'] : ['Right']) if (gripBarrel(sd, v)) out.push(gunElv(v.normalize())); }
  return out; }
function headYawOff(rc, yaw) { if (!rc) return 0; if (!rc.headB) rc.scene.traverse(o => { if (o.isBone && /Neck$/.test(o.name)) rc.neckB = o; if (o.isBone && /Head$/.test(o.name)) rc.headB = o; }); const f = headFwd(rc); if (!f || !rc.headB) return 0; rc.headB.getWorldQuaternion(_wq); const F = _stA.copy(f).applyQuaternion(_wq); /* her head's flat heading vs hers */
  let d = Math.atan2(F.x, F.z) - yaw; return Math.atan2(Math.sin(d), Math.cos(d)); }
const _stU = new THREE.Vector3(), _stA = new THREE.Vector3(), _stB = new THREE.Vector3(), _stQ = new THREE.Quaternion(), _stI = new THREE.Quaternion();
function stabRot(b, q) { b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq); b.quaternion.copy(_pq.invert().multiply(q.clone().multiply(_wq))); b.updateMatrixWorld(true); }
function spineStab(dt) { const P = player, rc = RECS[charId]; if (!rc || !rc.spine || !rc.spine1 || !rc.spine2) return;
  const nade = weapon() === 'grenade' || (typeof nadeQuick === 'function' && nadeQuick()), want = STAB.on && !P.kd && !P.mel && !P.aflip && P.rollT <= 0 && P.slideT <= 0 && (P.holdUp || (nade && ((P.cockT || 0) > 0 || P.throwT < THROW.end))) ? 1 : 0;
  P.stabK = damp(P.stabK || 0, want, STAB.rate, dt); const k = P.stabK; if (k < .01) return;
  if (!rc.neckB) rc.scene.traverse(o => { if (o.isBone && /Neck$/.test(o.name)) rc.neckB = o; if (o.isBone && /Head$/.test(o.name)) rc.headB = o; });
  const up = _stU.set(0, 1, 0); /* her frame's up (the pose window is her local frame off the flat world) */
  /* (1) the chest: Spine2 -> Neck, back toward upright */
  if (rc.neckB) { rc.spine2.getWorldPosition(_stA); rc.neckB.getWorldPosition(_stB); const cu = _stB.sub(_stA).normalize(); _stQ.setFromUnitVectors(cu, up);
    [rc.spine, rc.spine1, rc.spine2].forEach((b, i) => stabRot(b, _stI.identity().slerp(_stQ, STAB.w * k * STAB.split[i]))); }
  /* (2) the head: Neck -> Head end, level */
  if (rc.neckB && rc.headB) { rc.neckB.getWorldPosition(_stA); rc.headB.getWorldPosition(_stB); const hu = _stB.sub(_stA).normalize(); _stQ.setFromUnitVectors(hu, up); stabRot(rc.neckB, _stI.identity().slerp(_stQ, STAB.head * k)); } }
// (5) runs AFTER aimChest (which turns the chest so the barrel points down her heading -- the rifle across her body swung the head right with it) + tpsPitch:
// the neck turns back about up, STAB.yaw of the head's yaw off her heading, while a gun is held up / the grenade wound (its own fade, not STAB.on).
// THE AIM LIMITS (build 503, his: "when she shoots the rocket launcher down... I don't know if it's her whole body or just her head, but something looks abnormally
// bent down, in a really weird contorted way"). Measured headless: aimed -60..-85 deg / the air down shot, her neck bent 105-129 deg off the chest line (the head folded
// INTO the chest): the head-heading yaw (472) spun the neck once the head pointed near straight down, on top of an unclamped spine bend. Now: the launcher's spine
// bend stops at AIMLIM.tube (aim) / downTube (the down shot) -- the rockets fly from the aim, not the barrel -- the yaw fix fades out as the head tips down, and
// the neck never bends more than AIMLIM.neck off her chest line (her head looks along the aim as far as a neck can).
const AIMLIM = { on: true, tube: .6, downTube: .75, neck: 38 * Math.PI / 180, yawMax: .7 }; /* on: false = the old behaviour (the before / after sheets) */
const _nlA = new THREE.Vector3(), _nlB = new THREE.Vector3(), _nlC = new THREE.Vector3(), _nlX = new THREE.Vector3();
function neckLimit(rc, k) { if (!rc.neckB || !rc.headB) return; rc.spine.getWorldPosition(_nlA); rc.neckB.getWorldPosition(_nlB); rc.headB.getWorldPosition(_nlC);
  const ch = _nlB.sub(_nlA).normalize(), hd = _nlC.sub(rc.neckB.getWorldPosition(_nlA)).normalize(), a = Math.acos(clamp(ch.dot(hd), -1, 1)); if (a <= AIMLIM.neck) return;
  _nlX.crossVectors(hd, ch); if (_nlX.lengthSq() < 1e-8) return; _nlX.normalize(); _stQ.setFromAxisAngle(_nlX, (a - AIMLIM.neck) * k); stabRot(rc.neckB, _stQ); }
// THE LAUNCHER POINTS DOWN WITH THE ARMS (build 509, his on 508: "now the rocket launcher barely aims down at all -- it's kind of whack"): the spine keeps its
// AIMLIM cap (no fold), and what the barrel still lacks -- to the aim's pitch (P.aimWant), or near straight down in the air down shot (P.downK) -- is turned into BOTH
// UPPER ARMS about her shoulder line (her right): the shoulders sit on that line, so the two arms turn as one rigid piece and the launcher in her hands tips with them.
const TUBEARM = { down: -1.48, max: 1.35, rate: 14 };
function gunArmAim(dt) { tubeArmAim(dt); gunArmUp(dt); }
// (612) the bullet guns (not the duals -- their IK aims each hand), aiming UP past the spine's share: both upper arms turn about her shoulder line until the drawn
// barrel (P.gunEl, last frame) meets the aim -- the same walk-out as the launcher's
function gunArmUp(dt) { const P = player, on = ((isPis() && weapon() !== 'dual') || isLong()) && P.holdUp && !P.kd && !(P.downK > .01) && B.RightArm && B.LeftArm && AIMLIM.on && P.aimWant != null && P.aimWant > AIMUP.armFrom && P.gunEl != null;
  if (!on) P.gunA = damp(P.gunA || 0, 0, AIMUP.rate, dt); else { const el0 = P.gunEl - (P.gunAp || 0); P.gunA = damp(P.gunA || 0, clamp(P.aimWant - el0, -.3, AIMUP.armMax), AIMUP.rate, dt); }
  P.gunAp = P.gunA; if (Math.abs(P.gunA || 0) < .005) return; _stQ.setFromAxisAngle(_stU.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)), P.gunA); stabRot(B.RightArm, _stQ); stabRot(B.LeftArm, _stQ); }
function tubeArmAim(dt) { const P = player, on = isTube() && P.posedRpg && P.holdUp && !P.kd && B.RightArm && B.LeftArm && AIMLIM.on && launcher.visible;
  const tgt = !on ? null : P.downK > .01 ? (P.aimWant ?? 0) * (1 - P.downK) + TUBEARM.down * P.downK : P.aimWant;
  /* the barrel as drawn (last frame's launcher: +Z), and an arm angle that walks the error out -- the clip resets the arms every frame, so the turn is kept here */
  if (tgt == null) { P.tubeA = damp(P.tubeA || 0, 0, TUBEARM.rate * .6, dt); } else { const el = P.tubeEl ?? 0; const el0 = el - (P.tubeAp || 0); /* the barrel without last frame's arm turn (the turn tips it ~1:1) */ P.tubeA = damp(P.tubeA || 0, clamp(tgt - el0, -TUBEARM.max, AIMUP.armMax), TUBEARM.rate, dt); }
  P.tubeAp = P.tubeA;
  P.tubeW = P.tubeA; if (Math.abs(P.tubeA || 0) < .005) return; _stQ.setFromAxisAngle(_stU.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)), P.tubeA);
  stabRot(B.RightArm, _stQ); stabRot(B.LeftArm, _stQ); }
function headHeading(dt) { const P = player, rc = RECS[charId]; if (!rc || !rc.spine) return;
  const nade = weapon() === 'grenade' || (typeof nadeQuick === 'function' && nadeQuick()), want = !P.kd && !P.mel && !P.aflip && P.rollT <= 0 && P.slideT <= 0 && (P.holdUp || (nade && ((P.cockT || 0) > 0 || P.throwT < THROW.end))) ? 1 : 0;
  P.hhK = damp(P.hhK || 0, want, STAB.rate, dt); const k = P.hhK; if (k < .01) return;
  if (!rc.neckB) return; const f = headFwd(rc); let fl = 1; if (f && rc.headB) { rc.headB.getWorldQuaternion(_wq); const F = _stB.copy(f).applyQuaternion(_wq); fl = AIMLIM.on ? clamp((Math.hypot(F.x, F.z) - .45) / .35, 0, 1) : 1; } /* the flat heading means nothing once the head looks near straight down */
  const yo = AIMLIM.on ? clamp(headYawOff(rc, P.yaw), -AIMLIM.yawMax, AIMLIM.yawMax) : headYawOff(rc, P.yaw); if (Math.abs(yo) > .01 && fl > 0) { _stU.set(0, 1, 0); _stQ.setFromAxisAngle(_stU, -yo * STAB.yaw * k * fl); stabRot(rc.neckB, _stQ); }
  /* (612) aiming UP: the head looks up along the aim (AIMUP.head of it), the neck turning about her right -- the limit below still holds */
  if (AIMLIM.on && P.aimWant != null && P.aimWant > AIMUP.armFrom && f && rc.headB) { rc.headB.getWorldQuaternion(_wq); const F = _stB.copy(f).applyQuaternion(_wq), hp = Math.asin(clamp(F.y, -1, 1));
    const d = clamp(P.aimWant * AIMUP.head - hp, 0, .7) * k; if (d > .01) { _stQ.setFromAxisAngle(_stU.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)), d); stabRot(rc.neckB, _stQ); } }
  if (AIMLIM.on) neckLimit(rc, 1); }
/* (build 617, debug) a solid test wall of painted blocks for the slide tunnel: SLIDEDBG.wall(x, z, dx, dz, depth, halfWidth, rows) -- the face starts 2 m along (dx, dz) */
window.SLIDEDBG = { SLT, MSB, SLB, W: () => ({ cells, collapse, removeCell, key, structs }), live: () => debris.reduce((a, d) => a + (d ? 1 : 0), 0) + (RPH.on ? RPH.bodies.length : 0), SMAS: () => SMAS, smash: h => { player.smHnext = h; return smashGo(null, false); }, wall(x, z, dx, dz, depth = 6, hw = 3, rows = 6) { const sid = nextSid++, i0 = Math.floor(x / CELL), k0 = Math.floor(z / CELL);
  for (let s = 4; s < 4 + depth; s++) for (let t = -hw; t <= hw; t++) for (let j = 0; j < rows; j++) { const i = i0 + dx * s + dz * t, k = k0 + dz * s + dx * t; if (!cells.has(key(i, j, k))) addCell(i, j, k, FAMCOL.pj0, sid, 'pj0'); }
  cellsDirty(); return sid; } };
