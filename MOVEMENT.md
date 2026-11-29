# MOVEMENT -- Santa on foot vs Korajin (b94)

His ask (Nov 29): *"The movement in this game versus Korajin is so clunky... the blending of animations, the locomotion itself,
the jump, the speed, the acceleration... the dive rolls, the timing, the jumping."* Korajin's player controller lives in
`korajin/index.html`: `MOVE` (~2246), `GAIT` (~2781), `AIR` (~2697), `JBUF` / `RUNLAND` (~27584), `integrate` (~58466),
stepPlayer's facing / plant / landing (~61030), the jump (~60864), `rollGo` (~56437) + the body-owning states (~60646),
`skinWeights` (~40213), the gait weight table (~62690) and `gaitSync` (~62735), `retargetW` (~67238).
Santa's: `src/onfoot.js` (FOOT, DODGE, FLOW, GAIT, update), `src/anim.js` (animator), `src/loco.js` (aim legs), `src/characters.js`.

## Side by side

| | Korajin | Santa b93 | Santa b94 |
|---|---|---|---|
| speed from stick | continuous: `max * ((mag-.12)/.88)^1.4`, max 7.2 | TWO speeds: 4.2 / 7.5, switch at mag .85 | continuous, max 7.5 (input.js curves ^1.4) |
| acceleration | 22 m/s^2 x GATHER (push .34 -> 1 over .30 s) x accFall (.86 thinning near target); slowing = full 22 | `exp(-12 dt)` toward target: 95% in .25 s, start = stop = turn | Korajin's |
| no-stick stop | drag 40 x .25 = exp(-10 dt) | exp(-12 dt) | exp(-10 dt) |
| turn grip | sideways velocity dies at 18 /s | none (the exp approach drags round) | 18 /s |
| facing | heading = thumb at 14 rad/s; BODY at 11 rad/s standing -> 5.2 x 1.7 at a run; PLANT: at a run the legs push along the body; turnBrake .40 | face SNAPS to stick, body slerps exp 14/s; velocity follows the stick while the body turns (the moonwalk) | Korajin's (face1 8.8, faceAim 14) |
| air control | airAcc 9, brake 22, airTurn 6, airDrag .25 | +3 m/s^2, drag .3 (almost none) | airAcc 9, airBrake 14 (9 above 9 m/s: sleigh speed survives), drag .25 |
| jump | v 10.6, g 20 constant (apex 2.81 m, 1.06 s); no rise/fall split | v 10.5, g 22 (apex 2.5 m) | unchanged (Korajin has no split gravity either) |
| double jump | SET to .92 x jump, a flip | max(vy,0) x .3 + 9.5 | SET 9.5 |
| coyote / buffer | coyote .12 + walk-off .25; tap held .15 s, fires on landing | none; walking off = the double jump (flip) | coyote .15 then the double; buffer .15 |
| jump vs landing | a jump cuts any landing (m1668) | slam landing locks .75 s | jump cuts it; stick runs out past 70% |
| soft landing | `landing_soft` compressed to .42 s, stick out past 70%; moving = RUNLAND dip, no clip | nothing | Fall_A_Land_To_Standing_Idle_01 compressed to .42 s, standing only |
| gait blend | weight TABLE: idle / walk / run / sprint by MEASURED speed, chain sums to 1; ONE shared phase (gaitSync), each clip offset by its measured left-foot-forward phase; rate = speed / measured ref, tsLo .62 .. tsHi 1.6 | ONE clip at a time by role (walk / run on a flag), crossFadeTo .18 between unsynced clips; rate lerped `*0.2` per frame (frame-rate dependent); refs guessed (walk 3.2 / run 6.5 m/s) | Korajin's table + gaitSync; refs measured at bake (walk ~0.9, run ~3.2 m/s at his size) |
| crossfade | every weight damped on a .055 s half-life (~.17 s) | crossFadeTo .12-.2 s linear | weight table, half-life fade/3 |
| roll | .92 s, 6.2 m/s, `carry` profile (~4.1 m), stick cancels past 45%, no cooldown | ~.53 s (2.2x), 4.6 m on the clip's own hips path, no cancel, cooldown .6 s, flicks during it lost | ~.69 s (1.7x), same path; stick out past 62%, jump out past 45%, cooldown .15, flick buffered .2 s |
| move start | a flick fires on LIFT, walking starts at once | a left touch's first 150 ms never walks (`moveHold`) | walks at once (`FLOW.startLag` = the old hold) |
| clips onto the rig | baked in Blender (ARP `bake.py`) or at runtime by `retargetW` = world-delta + FOOT PASS | runtime `retarget.js` = world-delta + arm rest alignment, NO foot pass | unchanged (candidate, below) |

## The 5 biggest differences (why Santa felt clunky)

1. **The gait was a flag, not a blend.** Two clips swapped at 85% stick, crossfaded unsynced (feet out of step = the shuffle),
   played at guessed rates: the walk clip covers ~0.9 m/s at his size but was driven at 4.2 m/s (feet skating 4x).
2. **No gather, no grip, no plant.** Velocity chased the stick on one exponential: instant starts, floaty stops, and in a turn the
   velocity answered the thumb while the body slerped behind it -- the moonwalk Korajin's PLANT exists to kill.
3. **150 ms dead start on every touch** (`moveHold`, so a flick could not step first) -- input latency you feel on every move.
4. **No forgiveness around the jump**: no coyote, no buffer (a tap one frame early was lost), the slam landing locked the stick,
   almost zero air control.
5. **The roll was a blink with a wall after it**: fast, uncancellable, then a .6 s cooldown that swallowed the next flick.

## Ported in b94 (ranked by feel)

1. Gait weight table + phase sync + measured refs (`anim.js` animator `gait` / `gaitMeasure`, `onfoot.js` `GAIT` + `gaitRows`).
2. Ground model: continuous speed, gather, grip, heading / body / plant, turnBrake, drag (`onfoot.js` `FLOW` + `steer`).
3. Start latency removed (`FLOW.startLag` false).
4. Jump: coyote, buffer, set double jump, jump cuts landings, stick runs out of the slam past 70%; air control (`FLOW`).
5. Roll: slower, cancel windows, buffer, short cooldown (`DODGE`).
6. Soft standing landing clip (`CLIPS.santa.landSoft`).
Everything is one switch: `FLOW.on = false` = the b93 movement.

## Second pass (not in b94)

- **Retarget FOOT PASS (Korajin `retargetW`, m924/m942).** Same world-delta core as santa's `retarget.js`, plus per frame: each
  foot placed where the donor's is relative to the hips -- sideways scaled per leg from ITS OWN hip (hip width x hr + leg length x
  lr), forward / up x leg length -- the knee aimed like the donor's (pole), a two-bone solve, the foot's world rotation kept. It is
  what stops short-legged / wide-hipped bodies crossing or splaying their feet; Santa (belly, short legs) is that body. Also: it
  samples at a fixed 30 fps and writes tracks only for bones the source keys (split clips stay split). Santa keeps his: arm REST
  ALIGNMENT (b92) has no Korajin equivalent and should stay. Adopt as layer 2 in `retarget.js`, A/B behind a switch.
- Running landing DIP (Korajin RUNLAND: knees take the hit, no clip) -- needs a knee bend (duckPose), not a holder drop.
- A sprint / jog clip: walk (0.9) and run (3.2) are 3.5x apart with nothing between, and 7.5 m/s pushes the run to its 1.6 cap
  (some slide at full tilt). Korajin's answer was a long-stride sprint clip (`Running_fast_stride`) + its LEAP (contact rate vs hang).
- Turn-on-the-spot and start / stop / pivot clips (Korajin TURNSTEP); santa's loco shuffle covers the turn only.
- Roll travel profile: Korajin's constant-then-linear `carry` (.45) vs santa's hips path -- A/B once he has felt b94.
- The take-off: Korajin shows `in_air` at once as santa does; a jump-start clip only if he asks.
