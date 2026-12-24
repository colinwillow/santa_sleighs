# STOCKY BODIES: Santa, and every short round character after him

Goal: every clip and every hold fits HIS shape. Baked into his file, not solved live. The next fat character = one row of settings + one command.

## Step 1: the audit (Dec 24, build 234)
How it was done:
- `tools/stocky/game.mjs` keeps one real game open and moves its clock frame by frame, `pose.js` shows any clip at any moment, `shoot.py` makes the sheets. The same moment can be taken again after a fix.
- `tools/stocky/audit.py` measures: a distance field of his own mesh (belly, chest, beard, hips, thighs, belt), bent with his bones, and how deep his hands, forearms and upper arms sit in it, in cm (90th percentile of the points, worst frame). It agrees with the pictures: walk, calm, fall and the approved Gatling carry read 0.
- Pictures: `images/feedback/push/stocky/audit_clips.jpg` (57 clips, 3 moments, front + side), `audit_holds.jpg` (4 guns: stand, fire, run, run + aim, strafe, back), `audit_body.jpg` (belly, waist, armpit).

### Cause, in one sentence
The hands' and arms' PLACES come from a slim donor (Cyanide's heroine, the Y Bot): their hands meet in front of a chest that is flat; his belly, beard and thighs are already there. Of 66 clips and poses 5 read 0 and 6 more stay under 2 cm or so; the rest go in.

### Worst first
| what | how bad | cause | fix |
|---|---|---|---|
| **Rifle, shotgun, uzi ... held** (`pose_rifle`) | gun and right hand in the beard, scope through his cheek, left hand flat and open in front of the gun instead of round it. In strafe the gun leaves his hands' line | clip (her stance) + the aim layers on top | his own two-hand hold: the gun lower and further out to his right, stock at the shoulder beside the beard, left hand closed round the fore-stock |
| **Shotgun** | also points about 30 degrees down at a stand | hold (its own handle line on the rifle's stance) | per gun check that the barrel follows the shot |
| **Launcher** (`pose_rpg`) | left fist in his face (5.5 cm), the tube against his goggles | clip | tube on the shoulder, further out; left hand on the front grip, below the beard line |
| **Pistol pack** (`p_idle`, `p_run`, `p_strl/r`, `pose_pistol`) | right hand and forearm 7 to 10 cm in the beard, the whole time | clip | arm further out to the right, nearly straight |
| **Swords and strikes** (`katana_*`, `melee_*`, `chop`, `sweep`) | 8 to 14 cm in the belly or a thigh for half the clip | clip | arms pushed out round the body, both hands together on the handle |
| **Throw, swap, rescue toss** | 10 to 16 cm: the hand goes into the thigh / pouch | clip | same |
| **Rifle runs, jump** (`run_*`, `jump`, `idle`) | right forearm 4 to 11 cm in the chest, 100 % of the time | clip | same |
| **Slide, roll, get-up, flips** | 10 to 15 cm, but short and folded up | clip | same, looser limit: a folded body touches itself |
| **Belly and belt** (slam, sweep, slashes, run) | the belly pulls in like an hourglass, the gold buckle bends and slides onto a thigh | WEIGHTS: the waist is spread by height only, hard things (buckle, pouches, bottles) stretch with the skin | belly as one round mass between hips and chest, hard things stiff |
| Free run (`legs_f`) | hands 7 to 8 cm in the thighs at the back of the swing | clip | arms swing further out |

### Hands: no new rig needed
Fists close round and smooth, nothing tears, each finger has its own weights (`audit_body.jpg` calm, `audit_holds.jpg` pistol). What is missing is SHAPES: the left hand has no grip of its own in the two-hand holds. They are made on the bones he has.

### Good already
walk, calm, fall, the Gatling carry, land, tuck, float: stay as they are.

## Steps 2 to 4, first round (Dec 24)
One command: `bash tools/stocky/build.sh santa` (3 minutes). Settings: `tools/stocky/bodies.json`, one row per character. It never changes the old files: it writes `santa_stocky.glb` + `santa_stocky_poses.glb`.
Switch: perf menu, PLAYER & MOVES, **STOCKY BODY** (`santa.stocky` = '1'), NEW by default since the second round below ('0' = OLD).
- `weights.py`: hips to chest move as one round mass, a thigh no longer pulls the belly, belt things (pouches, bottles, cartridges, buckle) are stiff. Narrowest belly over all clips: 72 to 88 % of its girth before, 79 to 95 % now.
- `solve.py`: every frame of every clip: the smallest smooth change of the arms that keeps them outside the measured body; two hands that are together stay together; the spine bends at most about 16 degrees a joint.
- `holds.py`: his own rifle and launcher stance: chest 55 degrees round, gun ahead of the right shoulder, left hand reaching the fore-end. The old stance had the gun across the chest and the game twisted his waist to correct it.
  The arms may only bend the way they bend in his clips. His reach is 40 cm, so a support hand can be at most about 24 cm ahead of the grip.
- `src/07h_stocky.js`: the right wrist takes up each gun's own angle in the fist. Measured in the game over 40 frames each of standing, running, both strafes, back and turning: rifle, auto rifle, shotgun 0 degrees off sideways; up / down 0 to 3, one moment of 17 (shotgun, start of a left strafe).
- The pistols use the game's raised arm (09 pisOneHandTick), not a baked pose; on the new body they are clean.
Weak: from behind, the 0.9 m guns still show little more than the muzzle beside his head. Not checked: melee weapons in the hand, skates, bag, elves, a phone.

## Second round (Dec 24): seen from the play camera
- Two-hand stance: lower, further out, chest 69 degrees round. A real two-hand HIP hold is impossible for him: the left hand cannot get past the belly (the solver's best try still ends at chest height). So: big guns = the one-hand hip carry (WEAPONS NICE), the rest = this stance.
- The present on his back (12w) is 62 % as big and hangs at his left hip while a gun other than the pistol is up (`STOCKY.gift`).
- `fingers.py`: in the melee clips the ring and index finger stayed straight while the others closed: they close with the rest now. The left hand holds a fore-end with a real grip shape.
- Barrel against aim, 40 frames each of stand, run, strafes, back, turn: light string and auto rifle 0 to 1 degree; the rifle slot 1 to 3 up / down, 7 sideways while turning. The 17 degree moment is gone for these (the shotgun is the nutcracker now, on the hip carry, not measured).
- `models/characters/santa_body.json` (`bodyfile.py`): belly balls, palms, hand shapes for the hands-on system.
Seen and good: chainsaw swings, kick, skates (stand, roll, aim, turn, back, jump). Not checked: bag, elves, hits and get-up with a gun, a phone.

## The elves (Dec 24)
Same command, no weight change. Red: 1.6 cm at worst left in any clip, nothing touches in the stances. Brown: at most 6 cm in one flip; the gun sits lower, because the head is low and wide. Sheets: `ingame_elf_red.jpg`, `ingame_elf_brown.jpg`. How to add a character: `docs/NEW_CHARACTER.md`, last section.

## Last checks and handover (Dec 24)
- Seen in the game with the new guns: hit, roll, jump, slide, both get-ups, jug and throw (`ingame_moves.jpg`), hanging under the bag (`ingame_bag.jpg`): good. The hit, throw, slide and get-ups were frozen frames of the clip, not played out.
- Aim on the hip carry (nutcracker, organ, minigun; stand, run, strafes, back): 0 degrees sideways, up / down at most 3 (organ always 3, minigun 1).
- Feet: Santa's boots never come within 1.2 cm of each other in any clip. So no stride or stance change was made. Red elf: brief touches in run_fl, roll and flip.
- Not done: belly / beard follow-through; the naughty weapons (they are not in the game yet, only in `pieces/`). Deepest arm moments left: katana_jump_attack 11 cm, slide, rescue_toss, up_back, slide_kick about 7. Brown elf's feet not measured. Never run on a phone.
- Bodies must keep bone names, joints and rest pose: HANDS ON measures them at load. If a body goes live, tell them the build.

## Life in the body (Dec 24)
- Four extra joints, written into the finished files by `tools/stocky/life.py` (part of `build.sh`; rows `life` in `bodies.json`): `life_belly`, `life_beard_1` > `life_beard_2`, `life_hair` (elves: hair and ears). At rest nothing moves; old bone names, joints and rest pose are as before.
- Springs: `LIFE.joints` in `src/07h_stocky.js`, run after the hat's chain (`clothTick`). Shaken by how the body changes speed, plus a push per shot (`P.recoil`) and per hit (`P.hitN`). Largest swing `max`; `back` keeps it off the body. Switch: perf LOOK, BELLY + BEARD SWING (`santa.life`).
- The belly joint carries at most .49 of any point, so everything that measures "whose skin is this" still finds the hips.
- His hat chain (`hat_01`) works unchanged on the new body: up to 70 degrees on a jump, settled in about half a second.
- Weak: only the player's own character swings, not friends' or bots' copies. Brown elf: a few locks go into the present on her back in a run stop (not compared with before).
- Sheets, one picture every .05 s: `life_santa.jpg` (off / on), `life_elves.jpg`.

## Dec 24: BACK TO BUILD 228 (Colin on his phone: "he runs weird", "him shooting, everything looks kind of messed up", "it looked better as the Cyanide port")
The round body is OFF for Santa and both elves (`santa.stocky2` = '1' or Perf STOCKY BODY brings it back for a look; an old saved `santa.stocky` no longer counts). His old body, clips and gun stances are the default again.
Compared from the play camera, today / build 228 / Cyanide: `images/feedback/push/stocky/moves_compare1.jpg` (run, run + shoot, stand + shoot), `moves_compare2.jpg` (turn, stop, jump).
- **The gun stance was the worst of it.** Judged from the front and the side it looked fine; the player sees him from behind: hips 22 cm lower, chest turned so far that one bare shoulder filled the view, hat slumped, present hung at the hip, and that crouch pasted onto running legs (chest lean 17 degrees against 9). Next time: judge every pose from the play camera first.
- **Every jump with a folded long gun was a slow float on jet flames, gun up.** `09w_nice` niceFold held `fireCd` up while the gun was folded, so the game thought he was shooting. Now only while the trigger is held; the furnace had the same while overheated. All 12 guns: 0.77 s in the air, no false hang.
- **The present leaned sideways** when he faced east or west (rotation order, there since 228; the new street runs east-west).
- Not worse than 228, so left alone: leg clips, stride and speed (same numbers). His planted foot slides at 3.9 m/s at a 6.8 m/s run, in 228 too: short legs on a long stride. A shorter stride fixes the slide and makes the steps quicker; try it only with Colin watching.
- 8 / 30 / 60 fps: body numbers the same at all three. At 8 fps the whole game runs at 40 % speed (6.9 m/s becomes 2.7: a frame counts for at most 1/20 s), in 228 and Cyanide too. A low frame rate alone makes him run in slow motion.
- **Fences** (producer's decision, build after 384): he no longer drops into the cover crouch by himself at fences, hedges, snowmen, letterboxes (`07e_cover` GARDEN: yard things smaller than a car are no cover). Checked in the street, both sides of three fences and three hedges: all of them crouched him before; now none does, unless a house wall stands right behind. Half walls, forts, houses and his own sack walls still count.
- **Slow motion** starts below 20 fps (10_update: a frame counts for at most .05 s): 18 fps = 90 %, 15 = 75 %, 12 = 60 %, 10 = 50 %, 8 = 40 % speed.

## THE KICK OF A SHOT (Dec 24, `src/09zzj_kick.js`, table `KICK.rows`)
The shot goes through his body: fist and forearm, right shoulder, chest, head (the hat follows). No camera shake; the direction of the rounds is the same with and without. Pistol: one knock per shot (his fist jumps about 8 cm, before 2.6), minigun: a steady push back plus
a shudder while it fires (fist 4 cm from frame to frame, before .1). Laid over the finished pose and taken off again before the next frame, so it cannot add up. Switch: perf PLAYER & MOVES, SHOT KICK (0 / 50 / 100 / 150 %). Pictures: `images/feedback/push/stocky/shot_kick.jpg`.
Only pistol and minigun have a row; the other guns do as before. Not checked: a phone, how friends see it, during jumps and rides.
**Open, a question of feel:** the minigun holds 50 rounds (`AR.cap.mg`): it fires 1.6 s, then reloads 2.3 s. So he spends more time reloading than shooting.

## HANDOVER (Dec 24, the project is paused; body, moves and guns)
**What is live (build 392).** Santa = `santa_nocoat.glb` with the old poses, elves = the old files. Nothing of this day was tried on a phone.

| where | what |
|---|---|
| `src/07h_stocky.js` | the round body and its stances, OFF (`santa.stocky2` = '1' turns it on). It looked wrong from the play camera, which is why the old body is back |
| `src/08_select.js` animate | legs and upper body as two layers. `src/07_player.js` loads the bodies and clips (`HONES`: one-sided drawing, goes by triangle count) |
| `src/07e_cover.js` | cover by itself; `GARDEN`: fences and hedges are no cover |
| `src/09zzj_kick.js` | the kick of a shot, `KICK.rows` (pistol, minigun) |
| `src/09k_gatling.js`, `09w_nice.js`, `09x` to `09zzg` | the guns, listed in the handover of `weapons_nice.md` |
| `tools/stocky/body.py` | measures depth inside the body over all clips |
| `tools/stocky/compare/` | strips and speeds from the real play camera: `start.sh` starts the game on port 7911 (its paths point to this session's folder, change them first), then `take.py`, `ana.py`, `sheet.py`, `tk.py` (gun kick), `c2.txt` (cover), `fps.txt` (speed at each frame rate), `mag.txt` (magazine) |
| `tools/stocky/parked_moves/` | new moves for the ROUND body, a patch and its script. Never in the game, nothing loads them |

**Open**
1. **Slow motion below 20 fps: NOT STARTED, no code exists.** The producer wants it. `src/10_update.js`, the frame's `dt` is capped at .05 s and `update(dt)` runs once: 15 fps = 75 % speed, 8 fps = 40 %. Plan: when the real frame is longer than .05 s, run `update` twice with half the time each (each at most .05 s:
   full speed down to 10 fps), never more than twice. In the second run no button may count again (jump, throw, taps), co-op messages go out once a frame, and cloth, hat and vehicles, which run after `update`, need the whole time in steps they can take. A switch to turn it off. Test at 10, 15, 20, 30, 60 fps: distance in 5 s,
   jump height, reload time, number of shots, one tap = one throw. ENEMIES (`tools`, their area page) looked for things that depend on the frame rate: compare first.
2. **Minigun: 1.6 s of fire, 2.3 s of reload** (`AR.cap.mg` 50, `09h_reload.js`). Suggestion 150. Colin's decision, not asked by us directly.
3. Sliding feet: known, left on purpose.
4. The kick for the other guns; how friends see it; the kick in jumps and on rides.
5. The showroom sack sits right on the live body (`images/feedback/push/stocky/back_sack_try.jpg`), but in rolls and when he gets up from his back it goes into the ground.
6. No button to take cover on purpose.

**What I would do first:** 1, because it is felt in every second of play on a slow phone; then play ten minutes on a phone before anything new. And judge every pose from the play camera, from behind, before it goes in: from the front the round body looked fine.
