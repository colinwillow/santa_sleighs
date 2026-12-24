# NICE WEAPONS (`pieces/weapons_nice/`)

One painted sheet for all of them (`_lib/sheet.webp`, 16 surfaces, 1 of our 4 pictures) and one rig (`_lib/rig.js`): every moving part is a bone, so a weapon is
**one skinned mesh + its ink + its bulbs + its effects = 4 draws**, whatever spins, hinges or slides. LOW drops the ink.

## What exists
| id | size | triangles (body / effects) | draws | moves |
|---|---|---|---|---|
| `nice-gatling` | 1.3 m | 6.1k + .3k of lamps and the hot ring / 3.0k | 3, 4 while effects fly | DRAW IDLE FIRE RELOAD STOW |
| `nice-shotgun` | 1.05 m | 3.3k / 1.9k | 2, 3 while effects fly | DRAW IDLE FIRE (two barrels, then it reloads itself) RELOAD STOW |
| `nice-ornament` | .75 m, balls .18 m | 4.1k (counting balls + the fir tree) / 2.5k | 3, 4 while effects fly | DRAW IDLE FIRE (all four colours, then it reloads itself) RELOAD STOW |
| `nice-lightstring` | .85 m, reel .33 m | 4.9k (gun, string, practice posts and sack) + 1.2k of bulbs / 1.6k | 3, 4 while effects fly or the light lies on the snow (5 if both at once) | DRAW IDLE FIRE (a garland) TIE RELOAD STOW |
| `nice-hookhammer` | 1 m | 3.7k (hammer, rope, crate and tin soldier together) / 1.8k | 2, 3 while effects fly | DRAW IDLE SWING HEAVY (breaks a crate) TRIP PULL STOW |
| `nice-globe` | .75 m | 5.8k (gun, three globes, the big one, a tin soldier) + 1.8k of glass / 3.2k | 3, 4 while effects fly | DRAW IDLE FIRE (a man in a snow globe, then it reloads itself) RELOAD STOW |
| `nice-flail` | .55 m handle, chain 0 to .7 m, bell .33 m | 3.3k (three practice posts included) + 1.7k of waves and baubles / 1.9k | 3, 4 while effects fly | DRAW IDLE SWING SPIN HEAVY (rings, breaks glass at a distance) STOW |
| `nice-train` | .55 m (line 2.1 m) | 5.6k (shed, 16 plates of track, engine, a tin soldier) / 3.5k | 3, 4 while effects fly | DRAW IDLE FIRE (track, engine, bang, then it reloads itself) RELOAD STOW |

The ink draws the body's triangles a second time, and the showroom's own count adds the shadow pass on top.

## How they play
| weapon | damage feel | range | the one thing only it does | fun | recorded sounds we have |
|---|---|---|---|---|---|
| Sleigh-runner Gatling | a stream: small hits, shreds blocks | mid to far | the longer it spins the louder its bells: friends hear Santa coming | the spin-up, paper flying off the side | `gat_spinup / gat_spin_loop / gat_spindown / gat_shot`, `sl_bells_loop` following the spin |
| Candy-cane shotgun | two huge slaps, then empty | 0 to 6 m | peppermint splinters are sticky: whoever is hit is slow for a second, so the second barrel never misses | the snap open, mints hopping over his shoulder | `rifle_shot` low + `br_glass` for the sugar, `fc_revolver` (snap), `rs_pop` (mints out) |
| Ornament launcher | a lob, then a surprise | 5 to 20 m, arcs | the COLOUR decides: red bangs, green stands a fir tree up as cover, gold dazzles, blue freezes the ground; the ball on top of the wheel is the next one | choosing the moment for the green one; the boot | `throw` + `k_pop` (kick), `imp_glass_hit` + `br_glassfall` (landing), `br_snow` (ice), `rs_squeak` (wheel) |
| Light-string gun | none: it stops and shames | 3 to 15 m | leaves LIGHT behind: a garland between two points, bright for good. The naughty trip on it; one shot at somebody winds them up, arms and all | dressing a dark street bulb by bulb; the tied-up hopping | `throw` + `fj_pfft` (plug), `pad_latch` (bite), `mech_conv_loop` (reel), `ui_tick` per bulb, `pu_bell` (all lit) |
| Candy-cane hook hammer | one fat thud, slow | 0 to 2 m, the grapnel about 6 m | two ends, two jobs: the hook takes the legs away, the grapnel fetches somebody from afar, the hammer greets them. HEAVY is a spring pile driver that rings the fair bell | pull, then smash: the combo makes itself; the bell only rings on a proper hit | `swing` (whoosh), `mech_lever` (cock), `br_wood` + `imp_metal_hit` (smash), `pu_bell` (ding), `throw` + `pad_latch` (grapnel out, bite), `metal_clang` (soldier lands) |
| Snow-globe mortar (our own idea) | none, then a slap of glass | 4 to 15 m, arcs | PUTS SOMEBODY AWAY: a big snow globe blows up around him and he is out of the fight, visible to everybody, while the tune on the gun plays. Tune over, glass breaks | the biggest bully pawing at the glass; clearing his friends before the tune ends. For the game: 3 to 4 s, one globe at a time, bosses get snowed on but not caught | `throw` + `k_pop` (shot), `imp_glass_hit` (burst), `imp_glass_hit` soft (he knocks), `br_glassfall` (break), `pad_latch` (reload); a music-box loop would have to be FOUND (recorded, CC0): we have none |
| Jingle-bell flail (our own idea) | a heavy clonk, then a ring | 0 to 1.4 m, the ring 2.6 m | the RING breaks things it never touched: glass, ice, icicles on a roof edge; people it passes are dizzy for a moment. The longer it spins, the more chain runs out | a chain that really swings; one slam and a whole shop window goes | `swing` (whoosh), `sl_bells_loop` following SPIN, `pu_bell` low (ring), `imp_metal_hit` (smash), `imp_glass_hit` + `br_glassfall`, `metal_clang` (chain out) |
| The train set (our own idea) | slow, then a bang | a straight line along the ground, 8 to 10 m in the game | it DRIVES: the engine picks up everybody standing on the line, carries them all to the end and goes off there. The laid track warns them, so it herds people as well as hurting them | a whole queue of the naughty on one cow-catcher; laying it down a corridor or off a roof edge | `ui_tick` or `mech_lever` per plate, `mech_conv_loop` (wheels), `metal_clang` (scoop), `br_wood` + `imp_metal_hit` (bang), `mech_servo` (winding); a steam whistle would have to be FOUND (recorded, CC0) |

## Joining the game
- Frame: right hand = origin, barrel +z, up +y. `grip.line` = palm to little finger along the handle (what `gunJoints` calls `d`), so a gun sits as the game's own do:
  turn it -90 deg about y (barrel to the mount's -X), then turn `line` onto the mount's -Y. `_tools/view.html` does exactly this.
- Weapons take a `cue` function: it is called with `shot`, `open`, `shut`, `lock`, `ring`, `break` at the right moment, for the sounds.
- `grip.mount` is the group that holds the weapon; in the showroom it is lifted off the floor, otherwise it sits at 0.

## Tools (ours)
- `node pieces/weapons_nice/_tools/strip.mjs <folder> out.jpg '<json>'`: any move at any moment from any side, or in a character's fist in one of his real clips.
- `bash pieces/weapons_nice/_tools/final.sh <id> <folder> <MOVE> <clip file> <clip>`: the finished sheet with a row in Santa's hands.

- Two-handed guns: in his `pose_rifle` Santa's left fist lands at (0, .02, .23) from the right one, with `line` = (0, -.88, -.47). Build the fore-end there and no IK is needed.
  The pose file also carries tracks on the weapon joints: drop them, as the game does, or the gun points sideways.

## The size pass (Dec 23), sheet `images/feedback/push/weapons_nice/size_pass.jpg`
Judged with Santa about 170 points tall: slim guns vanished. `bash pieces/weapons_nice/_tools/phone.sh <out folder> <folder...>` shows him like that from behind, from his outer side and from the front.
- What works: mass goes FORWARD of both hands, to his OUTER side, or LOW. Above the beam it lands in his beard. Candy stripes: six bold bands (`wide: 1`), not twelve.
- `R.on(bone, [x, y, z])` stretches everything a painter adds, so a part gets fatter with all its details. Hand points did not move, except the shotgun's front hand by about 1 cm.
- Shotgun: barrels, muzzles and mints 1.5x. Hammer: head 1.6x, shaft 1.5x. Flail: handle 1.5x, claws 1.45x, bell 1.3x.
- Ornament launcher: redrawn. The rack above the beam is gone; four balls (1.6x) sit in a wheel in front, one always outside where he can be seen from behind. No lamp any more.
- Light-string gun: the reel is a big wheel on his outer side, folded flat on top when drawn or stowed. A lit garland throws six soft patches of colour on the snow, one extra draw, no lights;
  more patches than six add up to white.
- Gatling: shoots small inked presents (red, green), three flashes in turn, a front ring that goes orange in a long burst and cools, and a landing of snow, paper and splinters:
  the game calls `piece.impact(worldPoint)` where a shot lands.
- Weak: from straight behind, melee weapons in the idle pose are still hidden by his body (his stance, not their size). High in `katana_slash_1` the hammer's hook brushes his hat.

## Choices and dropped ideas
- Gatling: carried one-handed at the hip in Santa's `gat_idle`, so `left` is null (lane B tried two hands: his arms go through his belly). The belt is on his outer side.
- Gatling: an all-brass gun turned to orange mush at phone size; dark iron barrels and a green motor fixed it.
- Ornament launcher: a spring plunger was the first idea; a little Santa boot on a swing that kicks the ball reads better and is funnier. In RELOAD the balls arrive from his left
  side: his left hand should throw them. How far a ball flies in the showroom is short on purpose, so the landing stays in view.
- Light-string gun: the string is 44 short bones along a path, so it can hang, fly, wrap or be reeled in without a new mesh. For the game: `P1`, `P2`, `D0` in its index.js are the two
  walls and the victim; the posts and the sack are bones to leave hidden. Bulb colours must be saturated: pale ones wash out to white at night.
- Hook hammer: held by the right hand only. In somebody's fist set `held = true`: his clip swings it, and only the works move (ram, bell, spool, rope); crate, soldier and swing smear
  are then off, so the game's own trail and victims take over. Looked at in his `katana_idle`, `katana_slash_1` and `chop` (one frame each); the face leads the blow.
  Cues: `whoosh`, `cock`, `smash`, `ding`, `hook`, `throw`, `bite`, `clang`. In the showroom the grapnel's flight is short (2 m), to stay in view.
- Snow-globe mortar: glass is drawn without transparency. Only the back wall of a bubble is painted, with a slightly bigger dark one behind it for the outline and a few white glints in
  front, so what is inside always shows and nothing has to be sorted. Good for bottles, baubles and lanterns too. `me.s.tune` (0 to 1) says how loud the music box should be.
  Held in `gat_idle` (one hand, `left` null): in `pose_rifle` the marble run went through his head.
- `_lib/props.js`: the tin soldier the weapons practise on.
- Flail: the chain is points on a string, worked out in the world, so in somebody's hand it follows whatever clip he plays with nothing to animate (looked at in eight moments of Santa's
  `katana_slash_3`). It knows no bodies: it can pass through him. In the hand play SPIN for the long chain (it circles by itself), HEAVY for .4 m; the wave and the posts are showroom
  only, the game calls its own ring. `me.s.ringing` (0 to 1.4) = how loud it still rings.
- `strip.mjs`: `"live": 1` on a shot lets his clip run on, `held` is set by itself: that is how to judge a melee weapon.
- The red elf (1.575 m, LOW quality, no ink), sheet `images/feedback/push/weapons_nice/elf_hands_low.jpg`: shotgun, ornament launcher, light-string gun, hammer and flail sit in her fists
  as they are (rifle and katana clips). (Looked at BEFORE the size pass: the bigger ones are not tried on her.) The Gatling and the snow-globe mortar (and so the train set, not tried) do NOT work on her yet: the elves have no `gat_idle`
  hip carry, and their pistol pose brings both to her face or chest. They need that clip, or stay Santa's.
- Train set: `LINE` in its index.js is the path from the shed to the ground; in the game make it from the gun to the floor and on along the aim (more plates = more bones, 48 triangles
  each). Held in `gat_idle`, one hand: in the rifle pose his goggles sank into the shed. The engine is small on purpose, it has to fit through its own door.

## In the game (Dec 24)
One helper part, `src/09w_nice.js` (listed in `src/PARTS.txt` + `index.html`): loads a piece through the shared loader (`PCS.make('nice-<id>')`, `src/12p_pieces.js`), stands it in the hand, makes the still copy
other players see (`niceTwin`), and draws the icon in the weapon rack (`niceIcon`). Test any gun in the real game: `node pieces/weapons_nice/_tools/game.mjs <out folder> <weapon id, e.g. mg>`.

**Gatling** (weapon `mg`, Santa). Switch: PLAYER & MOVES, "GATLING LOOK: NICE / OLD" (`santa.nicegat`, default ON, table `NGAT` in `src/09k_gatling.js`).
- Hooks, all inside `09k_gatling.js`: `gatUse` (which gun), `gatHold` (stands it in the fist, last in the pose chain), `ngatLevel` (turns the fist so the barrel is level, or on the shot), `ngatShot` (presents fly instead of tracers), wrappers
  on `mgFlash` (off), `impactFx` (the present bursts), `netGhostShot` (the same for a remote Santa), `netDraw`. Outside it: only the svg in the rack slot `#wswap [data-w="mg"]`.
- Ammo, aim, damage, blocks: untouched, still the machine gun's own code.
- Sound: recorded files already in the game (`auto_shot_*`, `rs_pop`, `sl_bells`). The old `gat_shot_*` scraps are only used by the OLD look.
- The saved pose key moved to `santa.gatpose4`, so an old saved two-hand hold is dropped.
- The sleigh bells' file was never registered (05q runs before the sound table exists); 09k registers it now, so the SLEIGH's bells are heard too.

**THE MINIGUN** (Dec 24, the same piece id `nice-gatling` and the same switch) replaced the first sleigh Gatling: 1.55 m open, .8 m folded, eight barrels in three stages, a bell ring that turns the other way, a sack for a magazine.
- It folds by THE UNFOLD RULE below: `ngatFold` in `09k_gatling.js` (`NGAT.fold.after` = 2.5 s). The spin-up (.55 s) is longer than the opening, so no shot waits.
- Bigger in the game than in the showroom on purpose: flames x1.9, paper x2.8 (`W ?` in the piece).
- One hand, hanging below the fist: lowest point .72 m under it.

**Light-string gun** (weapon `arc`: it has the ARC GUN's place). Switch: PLAYER & MOVES, "LIGHT-STRING GUN" (`santa.nicelights`, default ON; OFF = the arc gun with its old numbers). Everything is in `src/09x_lights.js`, numbers in `LSG`.
- A plug into a wall, a block or the street bites and trails its string to the muzzle; the next plug within 15 m hangs the garland. Enemies who cross it trip (2.2 s, small hurt), four trips and it comes down; also when its block is shot away, or after 45 s. Five garlands at most.
- A plug into an enemy ties him up for 4.5 s (robots and the big ones 1.8 s). "Held" is the game's own sleep (`G.dorm`, 05_props), renewed every frame, so no enemy brain was touched.
- It does not break blocks. It is a control gun, with little damage.
- Online: event `ls` (hang / tie / trip); the phone that owns an enemy holds him. In versus a garland trips the other side.
- The strings are `lightstring/strings.js`: all of them together 4 draws. The meshes have a town-sized box on purpose: the game's far cull reads a box once and would hide them.
- Hooks outside: `isPis` / `isLong` in `06_audio_input.js`, `rlaFam` in `09h_reload.js` (all ask `NICELS`), `worldGunModel` in `05g_loot.js` (asks `niceGround`), one lies at the start (`LOAD.start`).
- Any other long gun: `niceLong(weapon, piece id, after)` in `09w_nice.js`; `.use(true / false)` swaps it with the old one.

**Nutcracker cannon** (weapon `shotgun`). Switch: PLAYER & MOVES, "NUTCRACKER CANNON" (`santa.nicenut`, default ON; OFF = the shotgun with its old numbers). Everything is in `src/09y_nutcracker.js`, numbers in `NUT`.
- One pull = one iron walnut: skips up to 3 times over flat ground, goes on through up to 3 enemies it kills, cracks on the first thing that stands (`explode`, radius 1.75, so blocks, houses and co-op go the usual way).
- The snow wall in front of the jaw pushes back everybody within 4.2 m. Three in the hat, reload 2 s.
- Held at the HIP: `L.hip = true` in `09w_nice.js` (`niceHip`, `niceHang`) gives any long gun the minigun's one-handed carry on Santa; `gatUpper` in `09k` asks it. On the shoulder the gun went through his face. Others keep the rifle hold.
- The fold is `niceFold` in `09w_nice.js` (`L.fold = true`): any gun with `want / open / mz` gets THE UNFOLD RULE from it.
- Weak: another player's copy is always open, and stands in the rifle hold's fist. In versus it counts as a blast.

**Organ rockets** (weapons `rpg` AND `homing`). Switch: PLAYER & MOVES, "ORGAN ROCKETS" (`santa.niceorgan`, default ON; OFF = the old launcher). Everything is in `src/09z_organ.js`, numbers in `ORG`.
- `rpg`: one pull = five firework rockets, .09 s apart, each out of its own pipe, curling round the aim line and onto it. Blast 1.5 each (the old rocket: one of 2.3). One ammo and one magazine round per volley. Straight down (the rocket jump) is still one big rocket.
- `homing`: the heat-seekers' own steering, lock and blast, only the looks and the pipes are ours.
- Each rocket rings the next note of Jingle Bells (1857) on the recorded pickup bell (`pu_chime`), pitched; `ORG.song`.
- While it is on, `NICETUBE` makes both weapons LONG guns (`isTube / isLong / isGun` in `06`, `rlaFam` in `09h`), so none of the shoulder tube's arm work runs. `L.also` in `09w` = a second weapon for the same gun; `longGunUpdate` in `09` shows by object for that.
- `05_props` `updateRockets` asks a rocket for its own blast (`R.org`, `orgBurst`). Other players' rockets look like fireworks too (`netGhostMesh`).
- If the piece fails to load, the old launcher stays (seen in a test).
- A new piece must be in `pieces/index.json` (`node tools/pieces_index.mjs`) before the game can load it.

**Candy cane chainsaw** (the SABER's place in the melee swing: swipe left / right). Switch: PLAYER & MOVES, "CANDY CANE CHAINSAW" (`santa.nicesaw`, default ON; OFF = the saber with its old numbers). Everything is in `src/09zz_sawcane.js`, numbers in `SAW`.
- Same clips, lock and hits as the saber (09f / 09g). Reach 3.2 (was 2.6), blade 1.66 m (was 1.2), damage 3 (was 2.2).
- It stands where the saber stands (`ARMS.root` x `ARMS.local`); the saber's own meshes are hidden, not removed. It opens in .16 s, faster than the rule, because the swing hits early; folds after the swing and is gone.
- `sawBusy()`: the hip guns are put away while it swings and unfold again after it (asked in `09k gatHold0` and `09w niceLongTick`).
- `sawChew`: teeth in a block or an enemy throw splinters and sugar sparks. The blocks themselves are cut by the game's own `melSweep`.
- Sound: the recorded drill of the Gatling, quicker, over the recorded generator (`mech_conv_loop`). No recorded chainsaw was found; a real one would be better.
- Test: `SAW=1 ONLY=shots node pieces/weapons_nice/_tools/game.mjs <out> mg`.

**Ornament launcher** (the RIFLE, `rifle`) and **candy gun** (the AUTO RIFLE, `rifle_auto`). Both in `src/09zza_rack.js`, one row each in `RACKW`. Switches: `santa.niceorn`, `santa.nicecandy`, default ON; OFF = the old rifles.
- Ornament: hip carry, 1.4 x its showroom size (`L.size`). Four balls, then the wheel is refilled; the order is always red, green, gold, blue. The ball flies a bow that comes down where he aims (the locked target, else 11 m). What it does is the SACK's own bauble (`skLand`), so it grows with theirs, and other phones get it by the sack's own message. No scope any more.
- Candy: both hands (pose_rifle), 1.18 x. Two barrels in turn, 6.7 mints a second, each a spinning peppermint that bursts into sugar. 24 in the gun.
- `gunRow(GN)` (09w): a held-and-released shot fires a COPY of the gun's row. Compare guns through `gunRow`, never `GN === GUNS.x`. The nutcracker did that wrong until this build: on touch a released shot was a plain bullet.

**Hook hammer** and **bell flail**. No new button: `src/09zzb_bells.js` (`BELLT`) shares the swipe left / right with the chainsaw. On the ground: saw, saw, and the third swing (the full turn, `katana_360h`) is the FLAIL with its chain run out; in the air a swipe is the HAMMER. `sawTool(m)` says which tool a swing is. Switch: `santa.nicebells`, default ON; it needs the chainsaw ON. Sizes: hammer 1.85 x, flail 1.7 x.
- Where they land they ring: wave 3.4 m (hammer) / 4.6 m (flail), throws everybody in it; the hammer also blows a small hole (radius 1.5).
- The old saber's hum and pink trail are off while the chainsaw is on.
- Test: `BELLS=1 ONLY=shots node pieces/weapons_nice/_tools/game.mjs <out> mg`.

**Cap pistol** (`cappistol/`, `src/09zzc_cappistol.js`, `CAPP`). Replaces the model of PISTOL, both DUAL pistols and the UZI (same gun with a roll of mints below, "CANDY POPPER"). Their hold, holster, bots' and friends' copies all clone what lies in the group `pistol`, so swapping its children is enough. Every shot is a mint; unfired for 1.1 s it loads by itself: a party cracker jumps out at the muzzle and the next shot does 3.2 x damage with a small burst. Only with pistol type CLASSIC. Switch: `santa.nicecap`, default ON. The burst is only on the shooter's own screen; the damage is synced as any bullet.
- Test: `ONLY=shots node pieces/weapons_nice/_tools/game.mjs <out> pistol` (or `dual`).

**Fireplace** (`fireplace/`, `src/09zze_fireplace.js`, `FIRP`; picture 10). It has the INK JET's place (weapon 'ink'; `NICEINK` in 09w makes 'ink' a LONG gun: small hooks in 06 isPis / isLong and 09h rlaFam). Carried at the hip. A burning log every .46 s, six on the rack; it breaks in a small blast (1.45 m) and leaves fire for 2.6 s (.45 every .4 s, at most five patches); the hearth's roar hurts whoever stands within 3.4 m in front. The flames are the game's own fire sprites (05 fireEmit), no new texture. It is new in the beacons (`GB.w.ink`) and one lies at the start. The burning patch shows and hurts only on the shooter's phone; friends see the log. Switch: `santa.nicefire`, default ON; OFF = the ink jet.
- Test: `ONLY=shots node pieces/weapons_nice/_tools/game.mjs <out> ink`.

**Advent calendar** (`advent/`, `src/09zzf_advent.js`, `ADV`; picture 14). It has the HEAT-SEEKERS' place (weapon 'homing'; `NICEADV` in 09w makes it a LONG gun, hooks in 06 isTube / isGun / isLong, 09h rlaFam, and one word in 09z); the organ keeps the rocket launcher's place. One pull = eight doors, eight seekers (rocket, robin, gingerbread man, present, star) on the game's own seeker steering; blast 1.35 m, power .5 each (the old volley: four at 1.55 m, .7). Friends see a toy too, but not always the same one. Switch: `santa.niceadvent`, default ON; OFF = the organ's seekers.
- Test: `ONLY=shots node pieces/weapons_nice/_tools/game.mjs <out> homing`.

### Effects: no more cyan, purple and pink (`src/00f_xmasfx.js`, `src/09zzg_candyfx.js`, `tools/fx_xmas.py`)
Every painted Cyanide sheet that Santa uses (melee swipes, dodges, skate jet / sparks / streaks, rocket jump, boot jets, jetpack, thrusters) has a Christmas copy `x_<name>.webp`: gold and red fire, snow for the purple smoke, candy red for the pink; dodges are snow and candy red. One hook on the texture loader picks the copy (24 sheets), so the parts that use them are not touched. New sheet: add its name in both files, run `python3 tools/fx_xmas.py`. The band behind a melee swing is a red and white candy stripe with a gold edge, laid over the picture (added light over blue snow turned pink). The old saber's purple blade was still drawn beside the saw: gone. Switch `santa.xmasfx` (after a reload), default ON.
- Hook hammer: 20% bigger, hangs .15 s at the top of its swing (he hangs with it), then comes down 1.7 times as fast (`BELLT.hammer.hold`).
- Test: `XFX=1 BELLS=1 ONLY=shots node pieces/weapons_nice/_tools/game.mjs <out> shotgun` (every drawn frame as `x_<move>NN.jpg`). The skate jet was only checked on its sheet, not on skates.

## Pick-ups (`src/09zzd_pickup.js`, `PICKW`)
No glass, nothing floats. A gun to pick up lies FOLDED (the piece's CARRY pose, frozen once by `still()` in `_lib/rig.js`; `L.twin.ground`) in a heap of snow with seven warm bulbs: on the open present crate (the crate is the LOOK worker's, 12zz), at a beacon, or where it was dropped. In the air it still tumbles. Every gun is fitted to .7 to 1.15 m. One heap geometry for all. The power-ups in the coal chests show their own model instead of the hologram, and still hover. Switch: `santa.nicepick`, default ON; OFF = the old hologram.
- Test: `ONLY=shots PICK=1 node pieces/weapons_nice/_tools/game.mjs <out> pistol`.

## THE UNFOLD RULE (all big arsenal guns, `docs/arsenal/`)
One rule, so every big gun feels the same in the hand and anybody can swap to any other.

| state | when | what it looks like |
|---|---|---|
| `FOLDED` | carried, running, nothing to shoot | the compact box, at most .75 m long, in the right fist, off his belly |
| `OPEN` | aiming, or drawn | everything out, at rest |
| `FIRE` | a shot | open, plus the shot's own movement |

- The piece has ONE number, `me.open`: 0 folded, 1 open. The caller sets the target with `me.want(1)` or `me.want(0)`; the piece moves it in `tick(dt)`. No other way to fold. `play('DRAW')` = folded, then `want(1)`; `play('STOW')` = `want(0)`.
- Times: open **.42 s**, fold **.55 s**. Two clicks: the first part locks at .2 s, the last at .42 s, with one overshoot after it. Interrupted half way it turns round from where it is, never jumps.
- **A trigger pull never waits for the fold.** A shot is allowed from `open >= .55`; pulled while folded, it opens at once (.42 s) and the shot leaves on the first click (.23 s).
- It opens on aim or trigger, and folds 2.5 s after the last of either. It does not fold while he is hurt or in the air, so it never flickers.
- Order: what makes room moves first (doors, runners), then what grows (barrels, pipes), last the small proud thing (a star, a sight). At least three parts move on their own hinge or slide. Nothing is scaled up from nothing and nothing fades.
- The grip (right hand, `grip.right`) never moves. The muzzle does: read `me.muzzle()` (a world point) for every shot, never the fixed `grip.muzzle`, which is the OPEN one.
- Swapping: the old gun just goes, the new one arrives folded and opens. So only one is ever drawn.
- Sizes open: 1.3 to 1.6 m, at most .5 m wide and .45 m high, the weight below and outside the right fist (his belly is on the inside). 6,000 triangles, 4 draws.
- For the live game: `freeze()` gives the still OPEN copy other phones draw; `me.world` effects stay behind in the world; recoil only in the gun, no camera shake.


## Sound: nothing without a reason (Dec 24, `end of src/09zzg_candyfx.js`, `sfxFrom` in 06)
Standing still for two minutes used to play about 70 sounds, up to full loudness. Where they came from: rivals shooting houses and snowmen out of sight (thuds, crunches, falling walls: the calls had no place, so they
were as loud at 80 m as at his feet), the arena announcer, robot noises of hurt enemies, cookies picked up one by one. Now a hit, a round landing or a rival's shot sounds from its own spot (full within 8 m, silent at 30 m), the
announcer is mute (`VO.mute`), no robot noises, a handful of cookies is one crunch at half loudness. No loop is audible while he stands: gun, bells, sleigh and jet loops sit at 0.

## Shooting from behind, and cost (Dec 24, after "it looked better as the Cyanide port")
Compared in the live camera with build 228 (34095d4). Main cause: somewhere between builds 246 and 335 Santa's clips failed to load (`stub.clone` in 09w before its gun was there: it depended on what loaded first; 246 itself still loads all, 335 only 3 of 62), so no hip hold and most moves gone; fixed in 336. `node tools/clipcheck.mjs` now fails when a clip is missing.
Gone back to the old: the minigun's soft flash with its warm light instead of twenty hard yellow stars a second; a third of the paper, smaller, gone in half a second. The guns, holds and rounds stay ours.
Cost with only the pistol in hand: none of the other guns is drawn, lit or shows up in the frame profile. The finger solve (09 `gripCurl`) ran every 300 ms for ever: 1.67 -> 0.26 ms a frame. The jet and saber hum loops start only when used.
## Held back by the freeze: `pieces/weapons_nice/_held/`
`09zzi_star.js` (the star wheel in the game), `09zzh_own.js` (own tricks for minigun, candy gun, saw), `hooks.patch` (their hooks + the fireplace fire that friends see too, tested with two games), made against a2e9fc7. Nothing loads them.

Sound, second pass: the war sleigh's turrets shot in his name, so his own hit marker rang up to 15 times while he stood still (their rounds are tagged `tur` now: same damage, no marker); all robot voices off (`ROBOTSND.mute`);
a held house's knock carries 30 m, not 60. The log tool counts sounds STARTED and their loudness, nobody has listened. There is no wind sound in the game.

A gun nobody holds is not in the scene (`niceInScene` in 09w: setting `root.visible` adds / removes root and view; the view is compiled when it is made). Pistol in hand, headless: 3142 -> 1768 objects, lookRender 6.15 -> 5.64 ms, matrices 1.88 -> 1.40 ms a frame.

## HANDOVER (Dec 24, this session stops; the STOCKY / WEAPONS NAUGHTY session takes over shooting)
**Where everything is.** Pieces: `pieces/weapons_nice/<gun>/`, shared parts `_lib/`, tools `_tools/`. In the game: `src/09k_gatling.js` (minigun), `09w_nice` (loading, holding, unfolding, in and out of the scene), `09x_lights`, `09y_nutcracker`, `09z_organ`,
`09zz_sawcane`, `09zza_rack`, `09zzb_bells`, `09zzc_cappistol`, `09zzd_pickup`, `09zze_fireplace`, `09zzf_advent`, `09zzg_candyfx` (candy gun effects, and at its end: where sounds come from, the wind). Held back: `_held/` (see above) and the star piece (showroom).
Nothing of this day was tried on a phone or listened to.

| open point | how far |
|---|---|
| Wind | DONE, live since build 377: `WINDS` in 09zzg, one recorded storm (CC0), 32 s loop without a seam, quieter while he fights, off in menus, follows the volume. Checked by numbers only; loudness `WINDS.vol` .26 is a guess |
| Hidden guns out of the scene | DONE, live since build 376: 3142 -> 1768 objects, lookRender 6.15 -> 5.64 ms (headless). NOT done: merging still parts inside the gun he holds. Not checked with friends or bots carrying the guns after this change |
| Clip check | DONE as `tools/clipcheck.mjs`, proven on the real bug (3 of 62 clips = fails). NOT in check.sh yet: the KIT session has the two lines for sbcheck.mjs |
| boomboxTick | NOTHING TO REMOVE: it is the HUD's own tick with an old name (`05s_hud.js`, about .5 ms a frame headless). Somebody could rename it and look at what in it costs |
| Shooting in motion beside build 228 | HALF: `images/feedback/push/weapons_nice/shoot_motion.jpg` (rows in pairs, 228 then now: minigun standing, minigun running, pistol running; every 2nd frame). See below |
| The snow that reacts to shots | NOT STARTED: no piece of it exists. The order is: marks that stay, a soft wave, light from inside the snow; showroom first, three strengths, Colin picks. LAYOUT keeps a slot for it: `SNOW_MARKS` in `pieces/layout/roads/snow.js`, look at `pieces/fx/_fx/tracks.js` |
| Snow cannon, longest frame with five organ rockets, minigun opening a wall in 3 s (with HOUSES) | NOT STARTED |

**What the motion strips show.** Standing with the minigun, the barrel is 4 degrees off the camera's line (228: 7.6). In BOTH builds the minigun hardly kicks: the grip moves 1 to 3 mm while it fires. The gun moves on its own piece (`kick`), but hand and body do not; if Colin misses
weight in the shot, start there. The pistol matches 228: fires in the running direction, flash at the muzzle, same recoil numbers, no visible lift of the arm in either. The minigun-running rows are NOT a shot: both were filmed during a reload, so firing on the run is still unjudged. Hand on the grip was not measured.
**Tools of the day** (`_tools/`, all take the repo folder): `sounds.mjs` (every sound started while he stands still), `motion.mjs <root> <out>` + `strip2.py` (even slow-time frames; its side camera does not work), `objects.mjs` (objects in the scene, each gun drawn once), `two.mjs` (two games).
