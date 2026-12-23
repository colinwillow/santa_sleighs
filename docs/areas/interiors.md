# INTERIORS (`pieces/interiors/`)

| id | size | triangles HIGH / LOW | draws | moves |
|---|---|---|---|---|
| `int-living` THE LIVING ROOM | 16 x 13 m, 4.4 m at the eaves, 7.6 m ridge | 139k (89k + ink) / 81k | 5 / 4 | DELIVER, CREAK, WAKE THEM, TRAIN, SMASH, TIDY UP |
| `int-wingchair`, `-moonclock`, `-sidetable`, `-dogbasket`, `-bookcase`, `-settee`, `-lamp`, `-presents`, `-toytrain` | 0.9 to 3.4 m | 2k to 8k | 3 | BREAK, MEND (clock WAKE / SLEEP, train RUN / STOP) |
| `int-crookedtree` | 6.2 m | 22k | 3 | BREAK, MEND |

## How it is built (`_lib/`)
- `core.js`: one room = ONE geometry of many PARTS. Each part has a matrix (3 texels in a small float texture), so every board, cushion, wheel and book moves and breaks alone, in one draw + one for ink. `Parts`: `prop()` starts a breakable thing, `part()` a piece of it, `add/box()` a shape with a cell of the painted sheet.
- `light.js`: the room carries its own light and adds NO scene light. One fire with real shadows (a depth map drawn in plain JS at load, again 0.9 s after something breaks; the lookup sways, so shadows dance), six small lamps, the moon through the window bars. Unlit parts turn plum, never black. Also flames, the night outside a window, sparks / soot / dust.
- `shell.js`: floors with loose boards, walls, roof, windows, doors, the boarded wall. A wall between camera and room is not drawn (third-person cameras fit; the showroom looks in like a doll's house).
- `furniture.js`: every thing as one function. `single.js` turns one into its own PROPS piece, lit by the scene.
- `sheet.webp` (1536 x 2048): six tintable surfaces, 24 patterns. Several are for rooms to come (tiles, checker floor, quilt, bricks).
- `look.mjs`: pictures from INSIDE, with Santa: `node pieces/interiors/_lib/look.mjs living out.jpg [eyes] [MOVE] [seconds] [q=LOW] [tris]`.

## What a room returns, besides the contract
- `walk(x, z, speed, dt)` every frame for a walker: loose boards creak, the train toots when touched. `noise(k, at)`, `wake` 0..1, `awake`, `onEvent(name, at)` ('creak', 'toot', 'woke', 'chimney', 'present', 'hit', 'break:cloth' ...).
- `mouths` (chimney, door, wall `oldDoor`), `solids`, `spots` (dog, chair, settee, deliver, cookies, peek, hide), `noisy` (centre, half size, loudness), `quiet` (the silent path), `inside` (hero, eyes).

## THE LIVING ROOM, the idea
Pale boards with raised nails creak; rugs, hearth and dark boards don't. Straight from hearth to tree = two creaks; hearth, rug, wait for the train, step over the rail = silence. No meter on screen: the moon on the clock sleeps, opens an eye as it gets loud; at full noise the hall lights up and the door opens. (The door is where a parent would stand: Colin's.)

## Checked / not checked
Checked by script: the quiet path makes no noise, the straight one creaks twice; chair and old wall break after 4 hits; all broken parts come to rest; TIDY UP restores all. NOT checked: a phone, the game's own post effects, float textures on iOS.

## Sounds (already in the game)
Not picked yet: see `audio/CREDITS.txt`; the old room uses `rs_squeak` and `imp_wood`.

## Pictures
`images/reference/interiors/`: living_room (the target), sheet_a, sheet_b. 3 of 4 paid pictures used.

## Next
The kitchen after a baking disaster; then attic, bunk room, cellar, shop window.
