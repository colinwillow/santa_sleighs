# NAUGHTY WEAPONS (`pieces/weapons_naughty/`)

## What exists
| id | size | body triangles / draws | moves | state |
|---|---|---|---|---|
| `naughty-furnace` THE FURNACE THROWER | 1.1 m | 5.9k (LOW 4.8k), 3 draws | DRAW, IDLE, FIRE, OVERHEAT, LAST COAL, RELOAD, STOW | done, not checked on a phone |
| `naughty-tinselwhip` THE TINSEL WHIP | reel .5 m, wire 2.65 m | 5.3k (LOW 4.0k), 3 draws, 4 while the laid wire is live | DRAW, IDLE, WHIP, HEAVY, LAY, REEL IN, STOW | done, not checked on a phone |
| `naughty-snatcher` THE PRESENT SNATCHER | 1.05 m, arm 2.1 m | 5.6k (LOW 4.7k), 3 draws | DRAW, IDLE, SNATCH, FIRE, RELOAD, STOW | done, not checked on a phone |
| `naughty-bulbkiller` THE BULB KILLER | 1 m with the lantern | 5.4k (LOW 4.3k), 3 draws; the practice string adds 4, showroom only | DRAW, IDLE, FIRE, FLASH, RELOAD, STOW | done, not checked on a phone |
| `naughty-chimneymortar` THE CHIMNEY MORTAR | .75 m tall | 6.0k (LOW 5.7k), 3 draws | DRAW, IDLE, FIRE (x3, then the pot), RELOAD, STOW | done, not checked on a phone |
| `naughty-hobbyhorse` THE HOBBY HORSE | 1.2 m, melee | 2.1k (LOW 1.8k), 3 draws; the practice crate and parcel add 430, showroom only | DRAW, IDLE, SWING, HEAVY, STOW | done, not checked on a phone |

Draws: body, ink, and one for all fire / smoke / sparks. Triangles are the body alone; ink draws most of them once more. LOW: no ink, no rivets, fewer sides.

## How they play
| | does what nothing else does | damage feel | range | fun | beaten by | sounds that exist (`audio/`) |
|---|---|---|---|---|---|---|
| FURNACE THROWER | its heat is its power: the longer you hold, the further it burns, until both side doors burst and scald everyone beside you | steady burn, a hard burst at the end | 2 m cold, 4 m hot; vents 1 m to the sides | riding the dial on the back just under the red; the last coal as a lucky shot | distance, water / snow on it, waiting for the vent | fire `loop_footjet`, vent `fj_pfft_1/2`, doors `metal_clang_01..03`, valve `mech_lever`, coal `bh_stone_*`, last lump `launch_1..3` |
| TINSEL WHIP | it stays behind: LAY stakes the wire across a path, and until it is reeled in the gun is empty | a sharp crack at the very tip, little closer in; HEAVY trips everyone round you | crack 2.4 m, sweep 2.5 m, wire 2.6 m wide | landing the tip exactly at its end; reeling in with someone caught on it | getting inside its reach, jumping the wire, stealing the moment it is laid | crack `k_swoosh_1..4` + `pistol_shot_*` short, tip `fc_clink`, reel `mech_conv_loop`, stakes `bh_dirt_1..3`, live wire `el_spark_1/2` |
| PRESENT SNATCHER | takes what the other one has: the gift (or power-up) on his back becomes your ammunition | the grab stings, the gift coming back is one big thump with whatever was in it | grab 2.2 m, throw 3 to 8 m; coal shots 8 m | the theft: watching the cage gulp it down, then giving it back at speed | turning to face him, shooting the arm while it is out (1.3 s until he can fire), fighting without a gift | arm `mech_servo_1..3`, claw `metal_clang_01`, gate `pad_latch_1/2`, spring `launch_1..3`, paper `step_grass_*`, padlock `fc_clink` |
| BULB KILLER | takes the light away and keeps it: every bulb it kills becomes a shot in its cage | hardly hurts by itself; FLASH hurts and dazzles by how many lights are in the cage | string: any length once the first bulb is in 8 m; FLASH 5 m, wide | watching the dark run down a street, then giving it all back in one face | re-lighting (the nice light-string gun), fighting it where there are no lights, the half second of winding | crank `mech_lever` + `gat_spinup` low, spark `el_spark_1/2`, pops `br_glass_1..6`, light arriving `pu_bell_1..3`, FLASH `k_boom` |
| CHIMNEY MORTAR | shoots its own barrel: each shot lobs the top 8 bricks, so the gun gets shorter and throws shorter, until the pot itself goes | bricks: 8 small burning hits that stay lying as fire for 1.3 to 2.1 s; the pot: one big burst | full chimney about 9 m, then 7, then 5, the pot about 6 m; over walls | counting the chimney, saving the pot for the finish, bricks raining behind cover | getting close (nothing lands within 2 m), moving on sideways, the 2.3 s of stacking when it is empty | shot `k_boom` low + `launch_1..3`, roof lid `metal_clang_01`, bricks landing `bh_dirt_1..3`, pot settling `mech_lever`, stacking `pad_latch_1/2`, pot bursting `br_glass_1..6` low |
| HOBBY HORSE | bites and does not let go: whoever it catches hangs in the jaw for a second, gets shaken, then thrown | SWING one solid clout; HEAVY a bite, four small shakes, a throw | SWING 1.3 m, HEAVY 1.6 m | the ears go back before it bites; throwing somebody into his friends | the slow wind-up (.42 s, ears back), hitting its owner while it chews (he stands still), staying out of reach | swing `k_swoosh_1..4`, bite `metal_clang_01` + `mech_lever`, shakes `step_grass_*` (paper) or `br_wood`, chain `fc_clink`, throw `throw` |

## How they are built (shared code in `_lib/`)
- `rig.js`: a weapon is named parts with real joints, merged into ONE skinned mesh + one ink hull. Chipped bevels catch the light, contact shade is baked at load, four glow channels per weapon. `W.set('door', { ry: 1 })` moves a part away from its rest pose (rest = open and ready).
- `puffs.js`: fire, smoke, steam, sparks, chips in one draw, hard cut-out shapes in three layers (rim, body, heart) that melt into one flame. World space.
- `rope.js`: points with weight, fixed steps, 40 bones. What lies on the drum is the same rope that flies out. `steer()` guides a lash, so the crack lands where auto aim wants it.
- `sheet.webp`: 16 painted materials (4 x 4) for all my weapons. Source: `images/reference/weapons_naughty/sheet_src.webp`. **Pictures used: 1 of 4.**
- In the showroom the hand floats at .36 m so nothing is under the floor; without `ctx.showroom` the origin is the right hand. `held` is the moving part, `state` holds heat and coal.

## Choices
- Antlers = the flues, so it reads as naughty from any side and smokes from both tips.
- Everything the player must know is on the weapon: coal heap = ammo, back dial = heat, glowing sleeve = firing.
- Whip wire: tinsel blades have no ink (ink turned them into black thorns), only the barbs and stars do.
- Snatcher: the claw hangs low when idle, so the lamps and the gate read as a face with a lower jaw. In the showroom SNATCH drops its own gift to steal. In the game read `state.gift` ('none', 'fall', 'claw', 'cage', 'air') and `reach`.
- Bulb killer: amber belongs to the nice side, so the only amber on a naughty weapon is stolen. Give it a target with `api.target = { n, at: [world points], out(i), mend() }`; `state.jar` = lights in the cage.
- Chimney mortar: ammo is `state.courses` (3 to 0) and `state.pot`. The showroom throws at about a third of the speed so the bricks land in view; without `ctx.showroom` it uses the full speed and has no floor. `shots()` gives the bricks in flight or burning (`p`, `v`, `rest`): use those for the damage.
- READABILITY PASS (Dec 24): one soot-black mass and ONE shape per weapon: furnace = a mint grin in the back and both sides, whip = a round drum with a red star, snatcher = bright gift behind black
  bars and a red claw, bulb killer = a lantern of stolen light over the right shoulder (and the flower in front), mortar = snow cap, big window, red chimney, black pot. In `_lib/rig.js` every painted surface is pulled more than halfway to its own mean colour (`CALM`)
  and `iron` is near black with a bright caught edge. Judge new weapons in a fist, not on the snow: `node pieces/weapons_nice/_tools/strip.mjs ../weapons_naughty/<folder> out.jpg '<json>'`
  (hold: `santa_nocoat.glb`, clip `gat_idle`). The whip's reel and the snatcher are one scaled bone (`BIG`) around the fist, so the grip keeps its size.
- Hobby horse: his clip swings it. Set `held = true` when it is in a fist (as on the nice hook hammer): the crate goes and only neck, jaw, ears, mane and chain move. While `state.hold` is true pin the victim to `mouth(vec)`
  (bite at .42 s, let go at 1.42 s of HEAVY). Looked at in Santa's `katana_idle` and `katana_slash_1`. Mirrored parts are turned half round, never scaled by -1: that flips the ink over them.

## Handover (the set of six is complete)
- Sheets: `images/feedback/push/weapons_naughty/the_set_in_hands.jpg` (all six in Santa's fist, last column LOW), `readability_before_after.jpg`, one per weapon.
- Not checked: on a phone, in a villain's hands, against a real player, rope cost of the whip on a phone, all sounds (named above, none wired).
- Weak: from the side the bulb killer's lantern covers the face of whoever holds it; the mortar is a big block when stowed; the whip's spare star hangs loose.
- Tried and dropped: a painted dial as the furnace's back (nobody could read it), red and green panels (noise in front of a red Santa), thin tinsel with many barbs (read as wire).
- Next, when they join the game: hits come from `shots()` (mortar), `wire()` (whip), `mouth()` + `state.hold` (hobby horse), `target` (bulb killer), `state.gift` (snatcher).

## In the game (`src/09zzg_naughty.js`)
**The rule: a naughty weapon is the TWIN of a nice one.** It has the same place in the rack; picking it up swaps the nice one out, picking the nice one up swaps it back. No 13th slot. `NAUW` holds every number.
Switch: PLAYER & MOVES, NAUGHTY WEAPONS (`santa.naughtyw`, default ON).

| weapon | twin of | state |
|---|---|---|
| furnace thrower | fireplace (`ink`) | live: pick-up near the start, bots, dropped when they fall |
| tinsel whip | light string (`arc`) | live: pick-up near the start, bots |
| present snatcher, bulb killer, chimney mortar, hobby horse | not chosen | pieces only |

- **Furnace**: hold = mint flame, 2.6 m cold to 5.6 m hot. Held too long, both side doors burst (scalds within 3 m) and it must blow off. Coal = 55 ticks. Damage `.42` a tick x (.6 to 1.4 by heat), every .1 s.
- **Tinsel whip**: every shot cracks (4.1 m, sharpest in the last 1.3 m); the third quick one sweeps all round and trips. The RELOAD stakes the wire across the street: whoever walks into it falls over (`lsHold`, 09x). The next shot rips it out and pulls whoever hangs in it. It comes in by itself after 25 s or 11 m.
- **Tin driller with the furnace**: about 4 pairs in 10 have one (`NAUT.ink.toy`). It coughs smoke for .7 s, then burns 1.3 s; hurt it while it coughs and it goes out. It drops the furnace when it falls.
- A new weapon = one row in `NAUT` + its shot in `fireBullet` + its moments in `NAUCUE`.
- **Hold**: one hand at the hip, by an upright handle on the stove's inner side (`CARRY` in the piece, live game only; the showroom keeps the two-hand grip). On the pistol grip the stove stood in front of his face.
- **On the ground** it is the folded stove; the drop carries `D.nau`. `NAUW.mk` tells `niceGround` which twin is being dressed.
- **Bots**: every second hostile bot draws it within 7 m and puts it away past 10 m. Their fire and a friend's fire (net event `nf`) are drawn by one shared `Puffs`.
- **For the next piece**: `rig.finish()` now has `freeze()` (plain meshes of the pose as it stands). A piece needs `s`, `open`, `want()`, `mz`, `left`, `freeze()`, `still()`; see the furnace's `api`.
- Not checked: a phone, the frame rate, two real phones online.
