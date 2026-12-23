# NICE WEAPONS (`pieces/weapons_nice/`)

One painted sheet for all of them (`_lib/sheet.webp`, 16 surfaces, 1 of our 4 pictures) and one rig (`_lib/rig.js`): every moving part is a bone, so a weapon is
**one skinned mesh + its ink + its bulbs + its effects = 4 draws**, whatever spins, hinges or slides. LOW drops the ink.

## What exists
| id | size | triangles (body / effects) | draws | moves |
|---|---|---|---|---|
| `nice-gatling` | 1.3 m | 6.1k / 1.8k | 3, 4 while effects fly | DRAW IDLE FIRE RELOAD STOW |
| `nice-shotgun` | .85 m | 3.1k / 1.9k | 2, 3 while effects fly | DRAW IDLE FIRE (two barrels, then it reloads itself) RELOAD STOW |

The ink draws the body's triangles a second time, and the showroom's own count adds the shadow pass on top.

## How they play
| weapon | damage feel | range | the one thing only it does | fun | recorded sounds we have |
|---|---|---|---|---|---|
| Sleigh-runner Gatling | a stream: small hits, shreds blocks | mid to far | the longer it spins the louder its bells: friends hear Santa coming | the spin-up, paper flying off the side | `gat_spinup / gat_spin_loop / gat_spindown / gat_shot`, `sl_bells_loop` following the spin |
| Candy-cane shotgun | two huge slaps, then empty | 0 to 6 m | peppermint splinters are sticky: whoever is hit is slow for a second, so the second barrel never misses | the snap open, mints hopping over his shoulder | `rifle_shot` low + `br_glass` for the sugar, `fc_revolver` (snap), `rs_pop` (mints out) |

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

## Choices and dropped ideas
- Gatling: carried one-handed at the hip in Santa's `gat_idle`, so `left` is null (lane B tried two hands: his arms go through his belly). The belt is on his outer side.
- Gatling: an all-brass gun turned to orange mush at phone size; dark iron barrels and a green motor fixed it.
