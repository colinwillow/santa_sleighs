# ENEMIES THAT HANG, CRAWL AND TOWER (`pieces/enemies_big/`)
Christmas things that turned. Hard-surface only: no people, no organic bodies.

## The shared rig (`pieces/enemies_big/_lib/`)
- `rig.js`: every moving part is a bone, every vertex hangs on one bone, so a whole enemy is **1 draw + 1 ink draw** however many parts it has. `rig.bones.<name>` = the named parts.
- Paint: ONE sheet (`sheet.webp`, 1024, 16 painted swatches, made from `images/reference/enemies_big/sheet_src.webp` by `make_sheet.py`), tiled in the shader. All enemies here share one material and one texture.
- Lamps are bones that carry a colour: `rig.lamps.eye.set(k)`. No extra material for lit eyes, coals, bulbs.
- `Bits` (parts tumble with corner contacts), `Lumps` (splinters in the same draw), `Gait` (feet planted on the ground), `Cable`, `Spring`, `link2` (two-link legs).
- `shoot.mjs`: any frames of any moves on one sheet.
- `quality: 'LOW'` drops the ink draw (half the triangles). `api.far(true)` = the same enemy on the same bones with half the sides, no bevels, no ink; use it past about 20 m. It can be switched in the middle of a move.
- `finish({ share: 'name' })`: copies share one geometry. `shard()` + `Lumps(..., { powder })` = inked splinters and powder clouds for snow that bursts (the powder is one extra draw, only while there is any; pass `ctx.fx` to let many enemies share it).

## Pieces
A cloud of snow powder adds one draw while it lasts, the stove's flame one more.
| id | size | triangles (with ink; without; far) | draws | moves |
|---|---|---|---|---|
| big-ornament-spider | ball 0.92 m, 1.3 m standing, 1.9 m wide | 14.3k (7.1k; 2.3k) | 2 | HANG DROP IDLE WALK ALERT POUNCE ROLL HURT BREAK |
| big-bulb-eel | 4.4 m long, rears to 1.3 m | 15.4k (7.7k; 5.0k) | 2 | COIL IDLE SLITHER ALERT BITE SHORT CIRCUIT HURT BREAK |
| big-stove-brute | 2.2 m, 3.3 m with the pipes | 16.0k (8k; 4.6k) | 2 | IDLE WALK ALERT SLAM BLAST STOKE HURT BREAK |
| big-walking-house | 10.2 m tall, 9 m between the feet | 51k (26k; 13.3k) | 2 | HOME RISE IDLE WALK ROAR BITE CHIMNEY FIST STOMP HURT, STRIP A WALL, PHASE 2, PHASE 3, BREAK |
| big-fort-golem | 3.4 m (4.6 with the flag), 27 loose blocks | 9.7k (4.9k; 2.4k) | 2 | FORT, STAND UP, IDLE WALK ALERT SMASH SCOOP HURT REBUILD BREAK |
| big-tree-lurker | 3.9 m | 9.7k (4.9k; 2.9k) | 2 | HIDE IDLE WALK ALERT SPIN STAR HURT BREAK |
| big-torn-one | 2.6 m long, 1.9 m high, +13 % for each present it ate | 10.2k (4.9k; about 4k) | 3 | PARCEL OPEN IDLE HOP ALERT SNATCH SWIPE HURT UNWRAP, LET GO, BREAK |
| big-snowman | 2.2 m, 1.65 m, 0.85 m as it loses balls | 4.1k (2.0k; 0.9k) | 2 (far: 1) | STILL IDLE ROLL ALERT THROW SHOVE HURT, LOSE THE MIDDLE, JUST THE HEAD, BREAK, TEN AT ONCE |

### THE ORNAMENT SPIDER
- **Fold**: the lower half of the bauble is eight shell slices; each slice is a claw. A green sleeve slides out on a brass rod, the claw slides down a tin rail. Everything is inside the ball at its true size when shut. The cap sinks and its ring folds before it rolls.
- **Tells**: DROP: eye opens a crack, looks about, then the thread lets go (0.55 s). POUNCE: crouches, front claws up, eye flickers (0.5 s), then its claws stick in the snow for 0.75 s = the moment to hit it. ROLL: folds up (0.45 s), spins on the spot throwing snow (0.45 s), then rolls.
- **Weak spot**: the window eye (2.5x), shut while it hangs or rolls.
- **Damage**: 7 points; back slabs of the shell fly off at 5 and 2.6 and show the hub; BREAK throws shell, lids, porthole, cap, claws and sleeves apart.
- **Sounds to use**: name from `audio/` when ported (metal ping for hits, glass for the break, bell for the drop).

### THE BULB EEL
- A twisted cable, ten giant bulbs, a mains plug for a head (two flat prongs, an earth pin in the jaw), a socket for a tail. COIL = it lies in the snow like a forgotten string of lights, eyes out.
- **Life = the lit bulbs.** Each point of damage pops the nearest one (`api.bulbs`, `api.life()`); no lit bulbs left: it is dead and dark.
- **Tells**: BITE: rears, jaw drops, the lights race to the head (0.62 s), strike 1.3 m forward, prongs spark. SHORT CIRCUIT: lies down in a ring and bites its own tail socket (1.1 s with lights racing round), then 0.8 s of arcs INSIDE the ring: get out of the circle, or pop bulbs while it is busy.
- A popped bulb leaves its cap with a crown of dark broken glass and a thread of smoke; lit ones are brighter, so its life reads from afar.
- **Weak spot**: the bulbs themselves, best reached in the ring. BREAK: lights fail from tail to head, then the cable drops in five lengths, plug, jaw and socket apart.

### THE STOVE BRUTE
- A pot-bellied stove on bowed iron legs. Feed door = mouth (bars like teeth), draught holes = eyes, stovepipe = antlers, right fist = a flatiron, left hand = a coal scuttle.
- **Tells**: SLAM: flatiron goes up over its head, leans back (0.85 s), comes down 1.2 m in front with a ring of snow; it stays bent for 0.75 s. BLAST: the door swings wide and it breathes IN, coals fly to the mouth (0.9 s), then 1.25 s of mint fire swept left and right, about 3 m. STOKE: lifts the scuttle and feeds itself (1.6 s); then it is red hot and 35% faster for 7 s.
- **Weak spot**: the fire behind the door, only while the door is open (3x). A hit there during BLAST or STOKE stops the move and cools it.
- Its fire is the Naughty weapons' inked flame (`pieces/weapons_naughty/_lib/puffs.js`), one more draw while it burns. That flame lives in the world: a port keeps the root's scale at 1.
- 16 points. BREAK: 0.7 s of rattling, red-hot pressure, then lid, pipes, door, both arms, legs, top and back plate fly; the face sits in the snow and its eyes go out.

### BOSS: THE WALKING HOUSE
Design picture: `images/reference/enemies_big/walking_house.webp`. Shapes in `build.js`, behaviour in `index.js`.
- **HOME**: a sweet cottage in a drift, warm windows, smoking chimney. RISE: the windows go out, come back mint, the brows drop, four iron feet break out of the snow one after another, then it stands up (4 s).
- **Weapons and tells**: BITE: rears back with the porch gaping (0.95 s), lunges 3 m forward and down, chews, then hangs low with its heart open (1.8 s). CHIMNEY: cranks forward in clicks, bore glows (0.95 s), four coal shots 0.55 s apart. FIST: steps round to show its right side, the shutter bangs open, the fist rattles (1.4 s), flies 5.6 m on a chain, hangs, is winched in. STOMP: front legs up (1.05 s), slam, then the heart opens for 2 s.
- **Weak spot**: the heart, the round grate under the floor (3x, only while its two iron lids are open: after BITE and STOMP). A player can walk under it: 2 m of room.
- **Phases**: 120 points; every 8 a piece of the skin flies off, the one nearest to the shot (front and porch last). `phase` 2 from 4 pieces, 3 from 9: only the iron frame, the furnace, the stolen presents, the fist and the face are left, and it moves 1.3x as fast.
- **The fight, for the port** (120 points; a shot at the open heart counts 3x; times in phase 3 marked *: 1.3x faster)

| phase | points | pieces lost | moves | then |
|---|---|---|---|---|
| 0 asleep | 120 | 0 | HOME | any hit: RISE, 4 s, cannot be hurt |
| 1 the house | 120 to 88 | 0 to 3 | BITE, STOMP | 32 damage: 4th piece flies off |
| 2 half stripped | 88 to 48 | 4 to 8 | + CHIMNEY, FIST | 40 damage: 9th piece |
| 3 the frame | 48 to 0 | 9 to 12 | all, 1.3x as fast | 48 damage: BREAK |

| move | warning | hits | heart open after | to dodge |
|---|---|---|---|---|
| BITE | 0.95 s* | lunges 3 m forward, porch wide | about 1.8 s* | step aside, then shoot under the porch |
| STOMP | 1.05 s | both front feet, 0.9 m each, snow ring | about 2 s, from 1.6 s | run between the back legs |
| CHIMNEY | 0.95 s | 4 coal shots, 0.55 s apart | no | keep moving sideways |
| FIST | 1.4 s | 5.6 m straight out of its right side | no | leave that side; it is out for 0.7 s |
| ROAR | none | nothing: marks a new phase | no | a pause to shoot walls off |

  Which moves belong to which phase is my suggestion: the piece plays any move in any phase. Untested as a fight.
- **BREAK**: 1.5 s of shaking, fire and failing lights, then it all comes down: face, chimney, legs; the heart rolls out in front and goes dark last.
- Over the enemy budget on purpose (one boss on screen); `LOW` halves it. Its walls are boxes around holes: real openings, real rooms.

### THE FORT GOLEM
- The snow golem, as a children's snow fort that stands up: FORT = a low horseshoe of blocks with two shovels stuck in the snow, a flag, a scarf and a lantern. STAND UP: the lantern brightens, the blocks shiver, roll in and stack, feet first (2.3 s).
- **Tells**: SMASH: both shovels over its head (0.95 s), down 1.9 m in front. SCOOP: digs in on its right, the gate in its mouth springs open with the effort (0.25 to 1.7 s), flings a block at 1.27 s.
- **Weak spot**: the lantern behind the gate, only while the gate is up (SCOOP, REBUILD). Everywhere else a hit knocks a block out and costs it only a little life.
- **Trick**: 7 blocks missing: it drives both shovels into the snow, the lost blocks sink, new ones burst out round its feet and climb to their places. Interrupt it at the open gate. `api.onSnow = false` (indoors, on a roof, on wood): it cannot rebuild.

### THE TREE THAT FOLLOWS
- One tree too many in the square. HIDE = an ordinary Christmas tree; every 6 s the skirts lift a hand's width and two eyes look out. Best used among real trees, moving only while nobody looks (the game decides: play WALK when it is off screen).
- It walks on four iron legs folded up under the bottom skirt; hiding pulls them in out of sight.
- Four skirts are loose rings on a pole: they lag, tilt and turn on their own. Nine baubles hang on cords and fly outwards when it spins.
- **Tells**: SPIN: winds itself up backwards, crouching (0.8 s), then 1.7 s of flails moving 2 m forward, then 1.6 s dizzy with the face wide open. STAR: bends back like a catapult while the star spins up (0.75 s); the star flies 5.6 m out in a loop at chest height and comes back.
- **Weak spot**: the face on the trunk (2.5x) whenever the skirts are up. Skirts fly off at 7 and 3.5 of 12 points.

### THE SNOWMAN (common; made to replace the one in the game)
- Three balls. The bottom one is a wheel: it balances on it and rolls (coal, twigs and an ornament stick to it, so the turning shows). No legs, no muscles.
- **Life = balls.** 6 points. At 4 the middle bursts and the head drops onto the wheel (1.65 m, faster); at 1.5 the wheel bursts and the head hops on alone (0.85 m). `api.stage` 3 / 2 / 1, `api.height` for the hit volume. A head hit counts double, so three head shots finish one.
- **Tells**: THROW: digs a ball out of its own wheel (0.4 s), winds up overhand to 0.95 s, lets go at 1.02 s (`api.onThrow(at, vel)`). SHOVE: rolls back 0.4 m with its arms wide (0.5 s), then the whole stack comes down 0.85 m forward; it wobbles until 1.6 s. As a head: crouches 0.45 s, then hops 1 m and bites.
- STILL = an ordinary snowman, eyes out; turns its head a little every 5 s. Good among garden snowmen.
- **Port, against `src/04d_snowman.js`**: idle -> IDLE, walk and run -> `drive(vx, vz)`, wind-up and shot -> THROW, shove -> SHOVE, flinch -> `hit()`, first sight -> ALERT, death -> BREAK, far stand-in -> `far(true)`. One `make({ solo: true, seed, fx })` per enemy, all with the same `fx`.
- Sounds: `snow` crunch for rolling, a pail clank when it lands back on the head. Named when ported, from `audio/`.

## What a port to the live game needs (`src/04*.js`; the snowman is done, see the end)
- `golems` / `robots` keep a record per enemy (pos, hp, state) and move it on the grid: call `drive(vx, vz, turn)` with the speed in the body's own space and move `root`; the feet then stay planted. `hit(p, d, power)` wants the point in the root's space.
- POUNCE and ROLL move the body inside the root and walk home: in the game add that travel to the root instead.
- The boss: `solids` is only the house box; the four feet move (`parts.foot0..3`), so give each a round collider of 0.9 m that follows. BITE, STOMP and FIST need their hurt boxes from `parts.porch`, `parts.foot0/1`, `parts.fist`. Loose walls are only for show: let them sink or remove them after about 10 s.
- `skelFree` in 04 frees the skeleton: call `dispose()`. The perch (candy cane) is optional: `perch(false)`; `HOOK` / `HANG` are the heights.

## The snowman is in the live game (Dec 24)
`src/04e_newsnow.js`, right after `04d_snowman`. Switch: ENEMIES & BOTS, NEW SNOWMEN (`santa.newsnow`), ON by default, works live. OFF, or a failed load, gives the 04d snowman; his model file is only fetched then.
- **Kept:** the brain (chase, throw, shove, quirks, unstick), spawning, sounds, damage to Santa, the flying ball, rescue kids and lights (`G.snow` stays set).
- **Changed on purpose:** health 3 instead of 2, one ball per point. A hit whose line passes the head counts double (not blasts). Each ball lost makes him 15% / 35% faster. The bare head never throws. The shove now has a tell: he rears up and the brain's shove waits .62 s for the arms (.8 s for the bite), so stepping back saves you.
- **Hit volume (r, height, aim point):** 3 balls .62 / 2.2 / 1.15, 2 balls .6 / 1.65 / .9, head .5 / .85 / .4.
- **Co-op:** the balls follow `G.hp`, which is already sent, so there is no new message. The head's double is counted once, by the owner.
- **Light:** the game's self-light burnt his snow white. `SNOWK` in `_lib/rig.js` (1 in the showroom, .56 in the game) dims only the snow swatch.
- **Far:** `far(true)` past 24 m, shadow within 18 m, half the ticks past 20 m, none past 45 m.
- **For the next piece in the game:** `create()` (no await), `ctx.held` (the owner runs the fight), `move`, `lower`, `nudge`, `loosen`, `shatter`, `drive`, `dispose`; one shared `powder()` for the crowd.
- **Test:** `node pieces/enemies_big/_lib/game.mjs <outdir>` (about 4 minutes).
- **Not checked:** a phone, real frame rate, two real phones in co-op (only a pretend mirrored one), balance.

**The tree farm and the tree creature:** one creature, one rule, two coats (my proposal, approved by the producer and the hill worker). Agreed numbers (sight 26 m, looking at it = dot over 0.62; a step under way is taken back if somebody looks within its first 0.12 s; angry for 6 s at 4 of 6 points or fewer; the town coat has 12 points). The RULE is the hill's: it only moves while nobody looks (.85 m steps), opens within 2.5 m, stops pretending when badly hurt. FARM coat: the hill's fake, unchanged, so it matches the real pines. TOWN coat: `big-tree-lurker`. Not joined into one AI yet.

## Live: the fort golem, and the pink robot is out (Dec 24)
Picture: `images/feedback/push/enemies_big/fort-live.jpg` (asleep, smash, scoop, scoop in PAINTED, a snowman).

**Fort golem** (`src/12pf_fort.js`, table `FORT`; the brain in the header there). Stands as a children's snow fort on clear snow somewhere near her, wakes within 9 m or when hit; the next one some time after (`every` 110 s). 40 health; in the test it fell after 26 hits of strength 1 (the lantern in its mouth counts eight times). Options, ENEMIES & BOTS: SNOW FORT.

**Pink robot out:** `spawnRobot` answers null, so nothing spawns and co-op mirrors none. Files deleted: `robot_01.glb`, `robot_anims/` (7), `mech_02*.glb`, `mech_biped_pink_01*.glb`. The mech's BRAIN stays, it is the snowman's (04d, 04e); a golem keeps its stone body until the snowman's file is there. The robot's own code in `04_enemies.js` still stands, unused.

**A fault that hit every piece enemy:** while a snowman is dazzled, slowed or lured by the sack (`12q_sack.js` `skTurn`), `updateGolems` runs again with a FALSE player position 90 m off. Drillers, toys and the fort then thought he had left and let themselves go. `skTurn.sub` is true in those extra turns and all three sit them out. New enemies that hang on `updateGolems`: check it too.

**Clean snow:** Cyanide's cyan / pink paint splashes (`03c_accent.js`) no longer land on anything made from `pieces/` (`PCS.clean`) nor on the snowmen.

Not tested: co-op with the fort, a phone.

## Out again: everything that was a Cyanide enemy in a Christmas coat (Dec 24, Colin's first rule in CLAUDE.md)
Built and live for a few hours, then removed whole: toy factory and crabs, bauble nest, toy plane, bad bauble, haunted bell (builds 296 to 322, in git history).
Gone with them: hives and their POWER CORE bars, wasps, flyers, Kasa, the crawler, the ring over the plaza and its four pads, the half-pipes and road ramps, the title robot's 3-D body.
- The parts deleted: `05d_hive`, `05j_spider`, `04b_flyer`, `03d_arrival`, `05zg_ringblocks`, `12pe_factory`, `12pg_nest`. What others still needed is in `src/05d_calls.js`: the words across the screen (`hiveToast`), `lootBurst`, and who may fight her (`ENG`).
- `GONE` (04) remembers a generated chunk's killed snowman. `JK.ramps` and `QPV.list` stay as empty lists, so sliding off a slope still works if our own world gets one.
- The fort golem has no fixed place any more (it had the pink robot's). It stands on clear snow, 26 to 42 m from her, one at a time.
- Colin's original files `enemy_01_parts.glb`, `enemy_wasp_rig.glb`, `flyer_01.glb`, `spider_walker.glb` are still in `models/enemies/`; nothing loads them.

## The fort is a third bigger, and the good loot
- The fort golem: size x1.33 (4.5 m), glowing slits, darker packed snow low down, blocks roll 1.1 to 2.4 as hard, drops good loot (`FORT.size`, `FORT.loot`).

## THE TORN ONE (`torn_one/`, number 1 of `who_ruins_christmas.md`)
Sheet: `images/feedback/push/enemies_big/big-torn-one.jpg`.
- **It is one strip.** Twelve torn collars (`RAD`) from tail to head; collar i is gone once `U * 12` has passed it. `U` = how much strip lies outside (`ribbon.length`: 2.7 m red ribbon, then 8.5 m paper).
- **The trick:** `api.ribbon.end` = the free end (world), `hold(point)` every frame while somebody has it, `let()` when he lets go. The strip only gets longer when the hand is further away than it reaches, so he really has to run or roll. Let go: it winds itself up at 2.2 m/s, but the presents that fell out stay out.
- What it ate sits in collars 4, 5 and 7 and shows through the gaps; `api.eat()` adds one (three at most).
- The ribbon asks to be taken: every three seconds the end lifts and waves, and a glint runs down it. No words.
- `api.floor` = the ground's height under it, for the strip.

## Dec 24: Colin's snowman monster is back, enemies made cheap
- **The snowman you meet is HIS** (`04d_snowman.js`), as in build 228. `04e_newsnow` (the plain three-ball one) is out of `PARTS`: the file stays, but nothing loads or compiles it. He asked for his; do not turn the plain one on again without his word.
- He loads `models/enemies/snowman_game.glb`, a light copy made by `tools/snowman_light.mjs`: 5.2k triangles (was 10.4k), his 13 enemy clips of 74, no finger tracks, 1k picture, 1.1 MB (was 6.1). `snowman.glb` is untouched. Past 24 m the 1k stand-in (since build 390 made from his own body).
- Enemies think every 3rd frame past 30 m (`GSL`, was 70 m, every 4th) and are frozen past 60 m (`DORM.r`, was 125). Past 12 m their floor comes from the grid (`enemyGround`), not from a walk over 1800 solids.
- Measured headless, start in the city, two minutes: 20 to 34 snowmen alive plus up to 5 others (build 228: 20 to 34 plus 15 little golems, 6 flyers, 6 wasps), 0 to 4 within 24 m. Enemies' share of a frame: build 228 2.3 ms, build 347 4.7 ms, now 0.8 to 2.4 ms (desktop CPU; not measured on a phone).
- The Torn One stays in the showroom until the feature freeze ends. Two notes for it: the last metre of the ribbon wider, gold-edged, with a bell or a tag; more light on eyes and mouth. HANDS ON keeps "holding an end" ready as a patch.
- **How many, where from** (`SNOWCREW`, end of `04d_snowman.js`): while THE ROUND runs, groups of 2 or 3 of his snowmen come up the street out of his sight (24 to 40 m) and walk to where he is, every 14 s at most. LOW: they stop at 5 enemies within 40 m or 9 alive in all (12 minus 3 kept free for the round's crews); left more than 70 m behind = gone. Simulated 3 minutes on the street: 2 to 9 alive, up to 6 within 24 m. Enemies 0.5 ms of a 4.5 ms update (desktop CPU, headless).
- **Big smoke (1.5 m or more):** one `explode()` asks for 30 fire and smoke puffs plus 38 from `groundFx`, 68 in all; a phone keeps half = 34. Since build 363 at most 22 live at once. Enemies' own: the sleeping fort's fire (8 flames and 8 clouds alive, all the time, seen from 70 m) now small, slower, within 45 m; the Coal Cutter's coal and engine smoke under 1.5 m; his snow burst 10 puffs instead of 26 on LOW.
- **The lean blast** (`LEANB`, `leanBlast` in `03_fx.js`; on for phones, `santa.leanb` 0 / 1 forces it): 11 big puffs instead of 68 asked for: one flash (.2 s), 4 fire, 3 smoke, 3 snow powder, plus the ring laid on the ground and 12 solid lumps of snow (`snowLump`, one shared white mesh, also used when his snowman falls apart). Damage, carving, light, sound unchanged. Counted headless, one blast 6 m away, puffs only (the ring is not in it): see-through area at its peak .72 of a screen before, .31 now; summed over its life 1.05 screen-seconds before, .15 now; last big puff gone after .9 s instead of 2.3. Picture: `images/feedback/push/enemies_big/blast_before_after.jpg`.
- **Blast, more weight without more smoke:** 14 lumps, 8 of them big (.42 to .66 m), and a burn mark with specks of soot on the ground (`LEANM`, 4 flat meshes in a pool, 4 s, fades). No more until Colin has felt it.

### Dec 24: his snowman in motion (`SNOW.move`, `SNOW.stride` in `04d_snowman.js`; strip: `images/feedback/push/enemies_big/his_snowman_moves.jpg`)
- **Feet:** his clips cover .8 m/s (walk) and 1.33 m/s (run) at normal pace, measured from the foot bones; the clip now runs as fast as he moves. Before, a run at 2.6 m/s played at .74 speed, so his feet covered 1 m/s and slid. Now a planted foot stays within 2 to 5 cm. He stands still for a throw, a punch, a hit and the roar.
- **Hit:** the reaction never played under 32 frames a second (it waited for a value that had already dropped), so never on Colin's phone. Any new hit starts it now, and it breaks off a punch he has begun. `hitback` is out: that clip is a full fall on his back.
- **Punch and swipe:** Santa was pushed at the start of the swing; now when the fist arrives (.26 s and .41 s later), and only if he is still there, so he can step away.
- **Throw:** one throw, a white snowball in his hand until the arm is out. Before: a pick-up at 4 times speed, then a hold with the arm already forward. The purple plasma sparks and plasma sound of the old robot are gone from his throw and punch.
- **Fall:** starts without the .6 s of standing, burst after 1.9 s (was 5.1), white lumps. Moves blend in and out instead of jumping.
- The far stand-in (over 24 m) waddles, see below. `04e_newsnow` would need `snowStrike` if it ever came back.

### Dec 24: what depends on the frame rate (same scripted fight at 60, 30, 15 and 8 fps, headless; not a phone)
| 10 s of | 60 | 30 | 15 |
|---|---|---|---|
| his snowman's reactions under steady Gatling fire, before | 30 | **1** | 1 |
| the same, now (hits are counted, `G.hurtN`) | 30 | 30 | 22 |
| uzi shots (no reload) | 120 | **100** | 75 |
| Gatling shots (no reload) | 285 | 300 | **150** |
| melee swings, up / side (a flick every .7 s) | 15 / 13 | 14 / 13 | 12 / 10 |

- Same at 60 and 30: run, dodge (5.8 to 5.9 m), jump (2.3 / 2.2 m), a thrown jug's fuse, reload and the perfect tap, his punches, balls and their sounds, the driller's three drills, the fort's smash.
- **Guns fire at most once a frame and forget the rest** (`P.fireCd = GN.cd`, `10_update.js`), so a gun's real pace is its number rounded up to whole frames. Weapons' owner.
- **Under 20 fps everything runs slow:** a frame counts for .05 s at most (`10_update.js`, main loop): 75 % speed at 15 fps, 40 % at 8. Not my file.
- Not tested: two players, the combo counter (my script read nothing), flick down (nothing swung at any frame rate).
- **The far stand-in is him now** (`models/enemies/snowman_far.glb`, 111 KB, 1.1k triangles, made by `tools/snowman_far.mjs`): before, past 24 m, a blue-grey three-ball snowman with a black top hat stood in for him and visibly turned into him. Now his own body at the most upright moment of his walk; every triangle points at one spot of his picture with the right colour, and the material is a twin of his with the same light. Until it has loaded he stays himself.
- **The far stand-in waddles** (`snowWaddle`, `SNOW.wad`): one tip from foot to foot per .5 m (walk) to .95 m (run), a lift so that the low foot stays on the snow, a small turn, a lean at a run; by the ground covered. No extra mesh, no extra draw.

# HANDOVER, Dec 24 (Colin paused the game; last code: build 394)

**Where things are**
- His snowman, body, moves, far stand-in, how many come: `src/04d_snowman.js` (`SNOW`, `SNOWCREW` at the end). Brain, shove, flinch: `src/04_enemies.js`, `src/05_props.js`.
- Lean blast, burn mark, snow lumps: `src/03_fx.js` (`LEANB`, `LEANM`, `snowLump`). Driller, toys, fort: `src/12p_pieces.js`, `12pc_toys.js`, `12pf_fort.js`.
- The Torn One: `pieces/enemies_big/torn_one/`, showroom only. The five and their stories: `who_ruins_christmas.md`.
- `tools/snowman_light.mjs`, `tools/snowman_far.mjs` make his two light files. His original `snowman.glb` is untouched. `tools/fps_check.txt`: the frame-rate script.

**What depends on the frame rate**
Measured (table above):
1. Guns: at most one shot a frame, and the time left over is thrown away: `P.fireCd = GN.cd` (`10_update.js`, the shot in `update`). Uzi 12 shots a second at 60, 10 at 30. Gatling 30 at 30 fps, 15 to 20 below 20. A cure to try: carry the rest over (`P.fireCd = Math.max(P.fireCd, -dt) + GN.cd`) and allow two rounds in one frame. It makes some guns faster than Colin knows them, so he has to feel it.
2. Under 20 fps the game runs slow: `Math.min(.05, ...)` in the main loop (`10_update.js`).
3. Jump height 2.3 m at 60, 2.2 at 30, 2.1 at 15.
Found by reading only, not measured:
4. Smoothing without time in it: `05g_loot.js` (two `.lerp(..., .2)` near line 1040), `05q_sleighride.js` line 48 and `10_update.js` line 414 (`.lerp(..., .35)`), `02b_voxel.js` lines 284 and 285, `03b_warp.js` line 303 (`beat *= .9`).
5. About a hundred `if (Math.random() < n)` per frame, nearly all sparks and smoke: twice as many at 60 as at 30.
6. `05z_blades.js` line 350: a window one and a half frames wide.
Fixed: the snowman's reaction to a hit (steady fire at 30 fps gave 1 in ten seconds, now 30).

**Open**
- **Enemy health bars:** close to the camera one grows over a third of the screen. Wanted: 60 px wide at most, only after a hit, gone after 2 s. Not started.
- **Violet lumps:** while Santa sat in the parked sleigh with snowmen near, a big dark violet jagged shape stood behind his head and lumps hung round the sleigh (`images/feedback/push/round/problems.jpg`, right). Suspect: `snowLump`. Not traced. Wanted: lighter, smaller or shorter when he is the one hit.
- His snowman's far shader is built the first time one stands past 24 m; whether that costs a stutter was not measured.
- Nothing of this was checked on a phone, or with two players.
- The Torn One: the last metre of ribbon wider, gold-edged, with a bell or tag; more light on eyes and mouth; a rustle of paper as warning (a real CC0 recording, not found yet). Then live as `src/12pi_torn.js`, built like `12pf_fort.js`; HANDS ON's `pieces/handson/_lib/hold_an_end.patch` lets Santa take the ribbon's end.
- Light Eater, Old Soot, Big Roller, Carol Coats: on paper only.
- The Carol Coats' song: Coventry Carol, U.S. Army Band "Pershing's Own" chorus, about 2010, 3:08. Work of the U.S. government, public domain (17 USC 105). https://commons.wikimedia.org/wiki/File:U.S._Army_Band_-_Coventry_Carol.ogg . Not downloaded (the site said "too many requests"); credit it in `audio/CREDITS.txt` when it is.

**Tried and dropped:** the plain three-ball snowman (`04e_newsnow.js`, not loaded); his clip `hitback` (a full fall on his back); the far stand-in with his picture stretched over it (it broke into shards) and frozen in his idle pose (too deep a crouch).

**First, if it goes on:** the health bars and the violet lumps, both small and both in his face. Then let Colin feel the snowman's punch and fall on his phone before any new enemy.
