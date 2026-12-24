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

**Fort golem** (`src/12pf_fort.js`, table `FORT`; the brain in the header there). Stands as a children's snow fort at the pink robot's old place (-12, 78), wakes within 9 m or when hit, "THE SNOW FORT IS STANDING UP", back 150 s after it fell. More than 100 m from there, one can stand somewhere else now and then (`every` 110 s). 40 health; in the test it fell after 26 hits of strength 1 (the lantern in its mouth counts eight times). Options, ENEMIES & BOTS: SNOW FORT.

**Pink robot out:** `spawnRobot` answers null, so nothing spawns and co-op mirrors none. Files deleted: `robot_01.glb`, `robot_anims/` (7), `mech_02*.glb`, `mech_biped_pink_01*.glb`. The mech's BRAIN stays, it is the snowman's (04d, 04e); a golem keeps its stone body until the snowman's file is there. The robot's own code in `04_enemies.js` still stands, unused.

**A fault that hit every piece enemy:** while a snowman is dazzled, slowed or lured by the sack (`12q_sack.js` `skTurn`), `updateGolems` runs again with a FALSE player position 90 m off. Drillers, toys and the fort then thought he had left and let themselves go. `skTurn.sub` is true in those extra turns and all three sit them out. New enemies that hang on `updateGolems`: check it too.

**Clean snow:** Cyanide's cyan / pink paint splashes (`03c_accent.js`) no longer land on anything made from `pieces/` (`PCS.clean`) nor on the snowmen.

Not tested: co-op with the fort, a phone.

## Live: the naughty toy factory (number 5, Dec 24)
Picture: `images/feedback/push/enemies_big/factory-live.jpg`. Piece `pieces/enemies_big/toy_factory`, live part `src/12pe_factory.js` (table `TOYF`).

Every walker hive wears it (4 stand near the start). `05d_hive.js` still runs everything that plays: walls, the door's clock, the core's 30 health, loot, false bottom, spawning. The old meshes are hidden, not removed: they still give the rubble. The bar says THE BOILER, the banner TOY FACTORY DESTROYED. New for the player: he can stand against the big chimney, the roof is .45 m higher (over the teeth). Dead: chimney, roof, doors, sign, key gone, charred rafters. The mound's pink neon rim is off.

One draw (two with ink), 8,400 triangles, no new texture (the paint sheet of the snow fort). Four stay in memory as one geometry. Beyond 34 m the far version, beyond 95 m not drawn.

**What walks out** was the pink crab robot. Same body, repainted: `models/enemies/toy_crab.glb` (cranberry, brass, mint eyes; 80 KB instead of 200). `spider_walker.glb` is the file it was painted from: not loaded any more, kept as the source.
Tested headless: door opens, one comes out, the boiler takes a hit, blows, the treasure appears. Not tested: a phone, co-op.

## Live: the bauble nest (number 6, Dec 24)
Picture: `images/feedback/push/enemies_big/nest-live.jpg`. Piece `pieces/enemies_big/bauble_nest`, live part `src/12pg_nest.js` (table `BNEST`).

Every floating hive wears it. `05d_hive.js` still runs the drifting, hatching, landing on it, the grenade through the open top, the fall and the loot. The four thrusters became **four balloons**: same count, same 8 health each, but they hang about 5 m higher and are a bigger target (`hr` 1.25 m instead of .9; the auto aim too). Hit: it sags and flickers. Burst: cloth flies, its rag hangs over the rim, the bauble lists to that side and sinks. All four gone: it falls and lies there with its lights out. Bar BALLOONS, banner BAUBLE NEST DOWN.
One draw (two with ink), 8,400 triangles, no new texture. Far version from 40 m, not drawn beyond 170 m.
Tested headless: hatch, hit, burst, list, fall, loot. Not tested: a phone, co-op, landing on it since the balloons came (the ropes do not block).

## Live: the toy fliers (numbers 2 and 3 of the look list) and the bigger fort
- `pieces/enemies_big/toy_fliers`: `plane()` (the wasp) and `bauble()` (the flyer). They answer to the old files' piece names and pivots, so flight, attacks, bombs, loot, hives, bots and the
  flying-apart death are untouched. `toyFlier()` in `04_enemies.js` stands in for the loader. One draw each, on the big enemies' paint sheet: no texture of their own; the hornet paint and its button are gone.
- `enemy_wasp_rig.glb` and `flyer_01.glb` stay in the repo as sources; nothing loads them.
- Colours of their hives: bauble nest sour mint, toy factory warm red (both were pink).
- The fort golem: size x1.33 (4.5 m), glowing slits, darker packed snow low down, blocks roll 1.1 to 2.4 as hard, drops the hive loot (`FORT.size`, `FORT.loot`).
- Checked in the headless game: plane wind-up, dive, hit, burst; bauble bomb run, burst; fort throws, smashes, dies. Texture memory 109 to 117 MB at rest, 143 MB once in a busy minute (the budget keeper stepped in).
  Not checked: a phone, co-op.

## Live: the haunted bell (number 4 of the look list)
- `pieces/enemies_big/haunted_bell`: `bell()` under the old Kasa's piece names (`04_enemies.js`, KASA). Its rocks are jingle bells: same armour rule (shoot them off, then the bell), same flight, same mint wisps, loot, homes and respawn.
  New: the bell swings on its beam (a spring: drift, hits), and it TOLLS before each throw (the recorded pickup bell slowed down, plus a clang). `enemy_01_parts.glb` stays as a source, nothing loads it.
- `_lib/toykit.js`: the shared paint and part builder for the plane, the bauble and the bell.
- The sleeping fort burns a fire inside its walls (`FORT.fire`): flames over the top, warm smoke. Clear at 12 m, still small at 40 m.
- Checked headless: throws, hits, armour, burst, no script errors from it. Not checked: a phone, co-op, the sound by ear.
