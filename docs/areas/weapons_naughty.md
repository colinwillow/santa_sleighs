# NAUGHTY WEAPONS (`pieces/weapons_naughty/`)

## What exists
| id | size | body triangles / draws | moves | state |
|---|---|---|---|---|
| `naughty-furnace` THE FURNACE THROWER | 1.1 m | 4.7k, 2 draws + 1 for all fire and smoke (LOW: no ink, 1 + 1) | DRAW, IDLE, FIRE, OVERHEAT, LAST COAL, RELOAD, STOW | done, not checked on a phone |

The showroom's triangle count is about 3x this: body + ink hull + shadow.

## How they play
| | does what nothing else does | damage feel | range | fun | beaten by | sounds that exist (`audio/`) |
|---|---|---|---|---|---|---|
| FURNACE THROWER | its heat is its power: the longer you hold, the further it burns, until both side doors burst and scald everyone beside you | steady burn, a hard burst at the end | 2 m cold, 4 m hot; vents 1 m to the sides | riding the dial on the back just under the red; the last coal as a lucky shot | distance, water / snow on it, waiting for the vent | fire `loop_footjet`, vent `fj_pfft_1/2`, doors `metal_clang_01..03`, valve `mech_lever`, coal `bh_stone_*`, last lump `launch_1..3` |

## How they are built (shared code in `_lib/`)
- `rig.js`: a weapon is named parts with real joints, merged into ONE skinned mesh + one ink hull. Chipped bevels catch the light, contact shade is baked at load, four glow channels per weapon. `W.set('door', { ry: 1 })` moves a part away from its rest pose (rest = open and ready).
- `puffs.js`: fire, smoke, steam, sparks, chips in one draw, hard cut-out shapes in three layers (rim, body, heart) that melt into one flame. World space.
- `sheet.webp`: 16 painted materials (4 x 4) for all my weapons. Source: `images/reference/weapons_naughty/sheet_src.webp`. **Pictures used: 1 of 4.**
- In the showroom the hand floats at .36 m so nothing is under the floor; without `ctx.showroom` the origin is the right hand. `held` is the moving part, `state` holds heat and coal.

## Choices
- Antlers = the flues, so it reads as naughty from any side and smokes from both tips.
- Everything the player must know is on the weapon: coal heap = ammo, back dial = heat, glowing sleeve = firing.
