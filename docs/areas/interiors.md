# INTERIORS (`pieces/interiors/`)

| id | size | triangles HIGH / LOW | draws | moves |
|---|---|---|---|---|
| `int-living` THE LIVING ROOM | 16 x 13 m, 4.4 m at the eaves, 7.6 m ridge | 139k (89k + ink) / 81k | 5 / 4 | DELIVER, CREAK, WAKE THEM, TRAIN, SMASH, TIDY UP |
| `int-wingchair`, `-moonclock`, `-sidetable`, `-dogbasket`, `-bookcase`, `-settee`, `-lamp`, `-presents`, `-toytrain` | 0.9 to 3.4 m | 2k to 8k | 3 | BREAK, MEND (clock WAKE / SLEEP, train RUN / STOP) |
| `int-crookedtree` | 6.2 m | 22k | 3 | BREAK, MEND |
| `int-kitchen` THE KITCHEN | 12 x 10 m, 4.4 m high | 92k (50k + ink) | 5 | OVEN, DOUGH, GINGERBREAD, PANS, WAKE THEM, SMASH, TIDY UP |
| `int-dough`, `-pans`, `-owljar`, `-cake`, `-dresser`, `-range` | 0.7 to 3.6 m | 2k to 8k | 3 | BREAK, MEND + own (POKE, WAKE, OPEN ...) |
| `int-attic` THE ATTIC PARADE | 12 x 11 m, eaves 1.3 m, ridge 6 m | 120k (63k + ink) / 60k | 5 / 4 | PARADE, JACK, REINDEER, DOLLHOUSE, WAKE THEM, SMASH, TIDY UP |
| `int-bunkroom` THE STAR ROOM | 12 x 10 m, 4.4 m high | 80k (45k + ink) / 45k | 4 / 3 | SET SAIL, UNDER THE BED, STARS, FORT, DUCK, WAKE THEM, SMASH, TIDY UP |
| `int-soldiers`, `-jack`, `-rockingdeer`, `-dollhouse`, `-drumbear`, `-trunks` | 1 to 1.9 m | 6k to 10k | 3 | BREAK, MEND + own |

## How it is built (`_lib/`)
- `core.js`: one room = ONE geometry of many PARTS. Each part has a matrix (3 texels in a small float texture), so every board, cushion, wheel and book moves and breaks alone, in one draw + one for ink. `Parts`: `prop()` starts a breakable thing, `part()` a piece of it, `add/box()` a shape with a cell of the painted sheet.
- `light.js`: the room carries its own light and adds NO scene light. One fire with real shadows (a depth map drawn in plain JS at load, again 0.9 s after something breaks; the lookup sways, so shadows dance), six small lamps, the moon through the window bars. Unlit parts turn plum, never black. Also flames, the night outside a window, sparks / soot / dust.
- **Light on characters**: the room adds no scene light, so whoever enters must be given its light once: `const undo = piece.light(model)`; call `undo()` when they leave. Their own materials then get the fire, the lamps, the hall light, a soft fill and a warm rim (nobody goes black from behind). One shader build per material the first time: do it behind a fade, or for all heroes at load. No cast shadow from the character yet.
- **Too dark?** One number per room: `L.lift` (living 1.7, kitchen 1.9). `L.door: { x }` = the hall door: when it opens a hard-edged sheet of light cuts across the floor and the rest dims by 42 %.
- `shell.js`: floors with loose boards, walls, roof, windows, doors, the boarded wall. A wall between camera and room is not drawn (third-person cameras fit; the showroom looks in like a doll's house).
- `furniture.js`: every thing as one function. `single.js` turns one into its own PROPS piece, lit by the scene.
- `runtime.js`: what every room after the first shares (noise, hall door, boards, hits, breaking, tidying). The living room still has its own copy.
- `kitchenware.js`: range, dough, pans, owl, gingerbread, dresser, cake ...
- `toys.js`: everything in the attic. `part.castN` = only the first shapes throw the moving shadow.
- Moving shadows: parts with `.move = true` are laid over the still shadow map again every .06 s (LOW .09). About 2.4 ms each time on the test machine: the thing to cut first if a phone stutters (fewer `move` parts, or a longer interval in `runtime.js`).
- `sheet.webp` (1536 x 2048): six tintable surfaces, 24 patterns. Several are for rooms to come (tiles, checker floor, quilt, bricks).
- `look.mjs`: pictures from INSIDE, with Santa: `node pieces/interiors/_lib/look.mjs living out.jpg [eyes] [MOVE] [seconds] [q=LOW] [tris]`.

## What a room returns, besides the contract
- `walk(x, z, speed, dt)` every frame for a walker: loose boards creak, the train toots when touched. `noise(k, at)`, `wake` 0..1, `awake`, `onEvent(name, at)` ('creak', 'toot', 'woke', 'chimney', 'present', 'hit', 'break:cloth' ...).
- `mouths` (chimney, door, wall `oldDoor`), `solids`, `spots` (dog, chair, settee, deliver, cookies, peek, hide), `noisy` (centre, half size, loudness), `quiet` (the silent path), `inside` (hero, eyes).

## THE LIVING ROOM, the idea
Pale boards with raised nails creak; rugs, hearth and dark boards don't. Straight from hearth to tree = two creaks; hearth, rug, wait for the train, step over the rail = silence. No meter on screen: the moon on the clock sleeps, opens an eye as it gets loud; at full noise the hall lights up and the door opens. (The door is where a parent would stand: Colin's.)

## THE KITCHEN, the idea
The oven stands open with a burnt tray in it and is the only big light; shut it (OVEN) and the room falls into moonlight. The dough got out of its bowl: it breathes, and when poked it swells and burps. Four towers of pans fall when bumped (or run past). Five gingerbread men flee over the stool, through the flour and into a mouse hole when you come near. Tipped tiles clack. The owl jar's eyes are the noise meter. The way in is the oven.
Not built: the wall round the mouse hole is marked as a `mouth` but does not break yet.

## THE ATTIC, the idea
One storm lantern stands on the floor at the back. Nine wooden soldiers march round a drumming bear, and their shadows walk as giants across the far gable. Stand in their way or make a noise: they stop, turn their heads and salute. When the house wakes, everybody falls down and plays dead until the hatch shuts again. Jack is the alarm: he pops when you pass faster than 1.2 m/s, creep and he stays shut. Run into a soldier and he falls over. The way in is the soot door in the chimney stack.

## THE STAR ROOM, the idea
A pierced night-light turns on its stool and throws stars and moons over walls, floor, beds and Santa's path. **The stars are the noise meter**: drifting = quiet, trembling = it creaked, racing and orange = nearly awake, out = somebody is coming. One bunk is a sleigh-ship on runners with a quilt for a sail (SET SAIL: she rocks, the sail fills, the wheel turns). Something with two eyes lives under the other bunk: walk near the sock on the floor and an arm takes it. Floor hazards: duck (squeak), marbles, one roller skate that rolls off. All four beds are empty, `spots.sleep` gives pillow end and length for Colin's children.
Stars are maths in the room shader (`light.js`: `L.stars`, uniforms `uStar` = strength, turn, tremble; `uStarC`), no texture, no extra draw. They don't fall on characters yet. The wall landscape is flat shapes (`mural()` in `_lib/bunkware.js`).
Weak: broken fort panels stay standing instead of folding; the ship's neck piece is blunt from below. Props: int-sleighship, -blanketfort, -starlight, -monsterbunk, -sleepydragon, -squeakduck.

## Checked / not checked
Checked by script: the quiet path makes no noise, the straight one creaks twice; chair and old wall break after 4 hits; all broken parts come to rest; TIDY UP restores all; the same in the kitchen (quiet way silent, tiles clack, pans clang). NOT checked: a phone, the game's own post effects, float textures on iOS.

## Sounds (already in the game)
Not picked yet: see `audio/CREDITS.txt`; the old room uses `rs_squeak` and `imp_wood`.

## Pictures
`images/reference/interiors/`: living_room (the target), sheet_a, sheet_b. 3 of 4 paid pictures used.

## Next
The cellar, the shop window.
