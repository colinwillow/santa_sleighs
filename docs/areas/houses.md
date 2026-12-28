# HOUSES

## Where it stands (Dec 25, end of the big push). The houses one plays in: `assets/houses/`
- **Done: Walter's house, the one you really walk into** (`street.html?walter=1`): `assets/houses/walter/`. TEMPLATE for all later houses, see just below. Sheets `houses_44.jpg` (plan, rooms), `houses_45.jpg` (Walter, the chase).
- **Done: the old man's house** (`street.html?chimney=1`): `gulp.js` chimney, `flue.js` down and up, `towerroom.js` room, `nap.js` the sleeper, `climb.js` ladder. Free circle 6.1 m.
- **Done: the inventor's trailer** (`?kitchen=1`): `kitchen.js` the play, `kitchenroom.js` + `workshop.js` the rooms, `contraption.js` the machine. Free circle 5.0 m.
- Both: everything by the hand button; present and cookies with `assets/home/hands.js`; `aside.js` takes the camera to his side.
- **Done: the deliver round** (`deliver.js`) and the gingerbread house (`gingerbread.js`, `breaks.js`).
- **Not begun: a bigger toy shop** (`repairs.js`). Only 2.0 m free. Making it bigger in place does not work as it is: its stops, and those of the neighbours, would stand in the street or in the room, and `assets/monsters/toyshop.js` measures from `R`. It needs a cut at the door with `swap.js`, as in the trailer.
- **Still small:** hallway `hall.js` / `flat.js` (1.9 m), garage `garage.js` (1.2 m).
- **Not tried:** a phone; the sounds by ear; tiptoeing over the wool with the sack on his back; landing on the old man's new chimney with the grapple; the walk through all rooms with the new camera (called off).
- **Known flaw:** in the old man's room the tree can stand between the camera and Santa when he is right beside it.
- **Question for Colin:** does the hint that Santa himself is a wind-up toy stay in the toy shop? It is still in.
- Pictures: `images/feedback/push/assets/built/houses_41.jpg` to `houses_43.jpg`.

### Walter's house = the template (`assets/houses/walter/`)
Four things that can be exchanged one by one:
| what | file | how |
|---|---|---|
| plan | `plan.js` | rooms, ways, doors, where couch, tree and table stand: plain numbers. `walter(S, H, { plan })` takes another one |
| furniture | `tidy.js` | one `add(name, place, { build, box, wall })` per thing; `wall` = goes away together with that wall |
| person | `sleeper.js`, `moves.py` | the noise table `NOISE`, clips made with `python3 assets/houses/walter/moves.py` |
| reaction | `temper.js` | table `TEMPER`: speed, slaps, slippers. What comes after (lock, porch light, curtain): `AFTER` in `index.js` |

- `outside.js` + `inside.js`: the shell. Only one is there at a time; the inside loads when he is within 22 m. Bigger inside (12.2 x 9 m) than outside (9 x 6.3 m).
- Measured: largest empty rectangle in the living room 6.9 x 8.0 m, hall 3.2 m, ways 2.6 and 1.7 m, doors 1.6 m, ceiling 3.4 m. The way to the back room is under the 2.5 m asked for.
- Cost: inside 75 to 94 thousand triangles, 28 to 58 draws; view from outside in an empty street 37 to 61 thousand, 29 to 45 draws.
- **Walter's mouth and fist** (Dec 28): `pieces/corner/people/walter_mouth.js`, for everybody drawn as `oldman`. The chin goes down, the opening is cut out of the skin, teeth, tongue and hollow lie behind it (same draw). `p.talk(seconds)` moves it, `p.B.jaw.value` 0 shut .. 1 wide sets it by hand (after `p.step`). Open he scolds, never smiles: corners down, arch above, brows down (`p.B.mad.value` 0 .. 1). With his fist up the mouth moves too, heard or not. Every time he makes a sound in his house, at the list or when he is hit it moves by itself. The clip `fist` closes his real fingers, thumb across them; numbers `MOUTH`, `FIST`. Far off his right hand keeps all its triangles (308), or the outline breaks.
- Into a street: `const W = await walter(S, H, { x, z, a, r, cam })`, each frame `W.step(dt)`, and skip the street's own step while `W.in`.
- **Colin's wishes of Dec 27 ("OK, that was incredible", and then):**
  - `bump.js`: Walter is solid from the moment he gets up. Whoever stands in his way is bumped and takes one small step, back or aside, never into furniture. Numbers: `BUMP`.
  - The paper: recorded slapsticks (`wl_crack_1..3`, `tools/sfx_slapstick.py`) and the drawn hit star where it lands; slippers get a smaller one. Until now no hit star was ever seen inside any house: `houses/swap.js` took that layer off the stage with the street (fixed in `assets/fx/strike.js`, `userData.keep`).
  - `assets/houses/facing.js`: he eats and drinks with his face straight on, then softly back. Also in the chimney room and in Santa's own living room.
  - `sour.js`: the sour milk. Numbers: `SOUR`. `W.sour.go()` starts it, `W.sour.reset()` fills the glass (happens by itself when the house is tidied).
- **Who is solid** (Dec 27): Walter, Karen, Pat, neighbour, old man, the yard men, the elf with the present (`elf.js`), Gloria and her girls, now Mabel and the carhop too. The gun shop lady, the elves in the club and the sleeper in the tower room never leave their place; counter, stool and chair stop him. **Not solid:** Murray (`people/roger.js`) and the delivery elf (`people/helper.js`): built to be walked through because they run about his feet; they need a hop aside, not just a collider.
- **Not tested:** a phone and its frame rate, the sounds by ear, together with the town, the front door with his own fist (a blow of that strength was handed to it: it bursts, Walter turns over), shooting indoors.

The rest of this page is the older set in `pieces/houses/`.


| id | size | triangles whole | broken (blast / mid-collapse / heap) | draws | moves |
|---|---|---|---|---|---|
| `house-red` | 10 m, ridge 7.9 m | 19.4k | 54k / 60 to 90k / 46k | 1 (+1 for puffs) | BLAST LOW, BLAST ROOF, COLLAPSE, REBUILD, HIT |
| `house-ginger` | 13 m, cone tip 12 m | 27.2k (2k over the budget) | 65 to 85k / 80 to 125k / 31k | 1 (+1 for puffs) | the same |
| `house-dark` (NAUGHTY) | 13 m, ridge 10.5 m | 21.3k | 50 to 63k / 60 to 78k / 36k | 1 (+1 for puffs) | the same |

Those are without the shadow pass (it draws the house a second time). The solver: 2 to 3 ms a step at the busiest, longest 12 ms, headless on a server CPU. NOT measured on a phone.
1.8 MB glb + 0.8 MB json + the shared 1.2 MB sheet. `quality: 'LOW'`: 256 px surfaces, 360 loose splinters instead of 700, fewer puffs.

## How a house is made
| file | what |
|---|---|
| `_gen/frac.py` | the library: things that break, frames, snow skins, contacts, baked light, glb + json. Geometry helpers are imported from `tools/fracture/houses.py` (unchanged) |
| `_gen/parts.py` | walls on studs, windows, boards, posts, rails, bricks, light strings, furniture |
| `_gen/sweets.py` | what a house of sweets is made of: biscuits on an icing bed, piping, drips, candy canes, gumdrops, mints, lollipops, sugar windows, gingerbread guards |
| `_gen/<house>.py` | one house. `GT=<path>/gltf-transform python3 pieces/houses/_gen/red.py` (35 s; `RAYS=8` = 15 s draft light) |
| `_gen/sheet_ginger.py` | the same for the sweets, plus a fifth row drawn in code (candy stripes, lollipop): layers 20 to 23 |
| `_gen/sheet_dark.py` | the dark sheet, plus a fifth row of stolen things (red and green boards and a red door from the wood sheet, wrapping paper) |
| `_gen/sheet.py` | cuts a painted 4 x 4 sheet (`images/reference/houses/`) into 16 clean tiles |
| `_gen/shot.mjs` | big frames from chosen cameras and moments, with triangles and solver time |
| `_rt/house.js` | the runtime: look, solver, moves. A house's `index.js` is ten lines |

- **Honest pieces**: a big chunk is a real thing (a plank, a stud, a lump of brick courses, a slab of snow, an armchair), its small ones are splinters, bricks, shards. Voronoi only inside a thing.
- **Straight, then crooked**: the house is drawn upright; `H.warp` bends every vertex at the end (leans out, sagging ridge). Contacts are found before that.
- **The gingerbread house** uses the tile NAMES of the wood sheet for other things (list at the top of `sweets.py`), so every helper in `parts.py` works on it. `crumble: true` = things snap at a lower speed.
- **Holes in the index list are packed** when a third of it is dead (heaps went from 87k to 46k triangles).
- **Things that touch nothing** are tied to the nearest thing that stands (`hold`), so nothing hangs in the air in a collapse.
- **Two warps in one house** (the dark house leans, its boiler does not): the join is at x = -2.75. A piece that crosses it is stretched, so keep things on one side.
- **Rooms cost nothing while it is whole**: hidden faces are in `big`, not in `intact`. Window panes are painted rooms; break one and the real room is behind it.
- **Baked light**: colour rgb = tint x occlusion, alpha = lamplight from windows, hearth, lantern (scaled by `uWarm`: flickers when hit, dies when the frame is gone). No real lights.
- **Support**: chunks look for the cheapest way to the ground (up is free, sideways and hanging cost metres); 1.5 m worse than when whole = it falls, as a clump that breaks when it lands.

## Into the live game later
The json has the fields of docs/FRACTURE.md. Extra: NORMAL in the glb, surfaces are layers 27 to 46 (sheet tiles 27..42, PLAIN 43, GLOW 44, ICE 45, GLASS 46), so `12n_fracture.js` needs those layers added; `eaves` / `wins` / `porch` are empty because the bulbs are part of the house.
**Draco reorders triangles**, so the json's `i0..i1` ranges are not true after compression. `_rt/house.js` sorts the index by chunk at load. The live houses have the same mismatch (see below).

## Found on the way (not my file)
`models/fracture/house_a.glb` and `house_g.glb`: 99 % of the small mesh's triangles lie outside the json `i0..i1` range of their chunk (77,892 of 77,958; 60,729 of 61,044). `frxSRange` draws those ranges, so a broken house there probably draws the wrong splinters. Fix: sort the index by `_chunk` once at load in 12n. Read from the files; the effect in the game itself was not looked at.

## Sounds I'd use
None picked yet; 12n's `imp_wood`, `imp_glass`, `imp_rock` per chunk kind fit.

## Tried and dropped
- Smooth ball puffs: read as white balloons. Now small cauliflowers.
- Snow slabs cut on a straight grid: looked like tiles. The grid is jittered.
- A bite out of the wafer roof: read as missing tiles. The bite went to a gingerbread guard's head instead.
- Pictures used: 3 of 4 (`sheet_wood`, `sheet_ginger`, `sheet_dark`).

## Weak
A heap is one height map, so boards pass through each other in it. Flying pieces pass through walls still standing. Furniture is plain blocks.

## Next
The trailer smothered in decorations, the crooked tower house.

## In the live game (`src/12nb_newhouses.js`, right after `12n_fracture`)
OPTIONS > NEW HOUSES (`santa.newhouses`, on by default, a change counts from the next start). Main game only.
- **What is where**: `NHS.lots` (house, x and z of its middle from the spawn, quarter turns). `house_ginger` stands left of the street, 20 m down, in view from the first second; `house_red` closes the
  street off 60 m down, front to the spawn; `house_dark` stands one block left of it. The roads run every 32 m (x +-16, z -80, -112, -144): keep 6 m off them, and look up for the sky road's steps.
  The town's generator puts no building (`megaEmit` wrap) and no loose blocks (`addCell` wrap) on those lots, and 12n's own street houses that would stand there are not built.
- **12n does the breaking**: explode, bulletHit, slam, slide, melee, solids, co-op events. The part wraps its functions (`frxHouse`, `frxMat`, `frxPoses`, `frxShot`, `frxBlast`, `frxImpact`, `frxLevels` ...) and
  touches only houses with `H.nh`; the older houses are as they were.
- **Its own**: the painted sheet + toon material with the baked lamplight; index lists with only the chunks still there; a version without small parts past 46 m; a jolt through the wall on every hit;
  the door gives way to whoever walks into it (players and bots); the sleigh ploughs through (above 20 m/s it also crashes, as anywhere).
- **Everybody sees the same house**: the hits travel as 12n's `fr` event with the same random numbers on each phone, and 1.5 s after a change the list of missing big chunks goes round (`nh`), also to whoever joins late.
- **Tuning**: `NHS.bite` (how far blasts reach into these houses), `NHS.ruin` (with this share of the big pieces gone the rest comes down: 4 to 5 rockets or 2 to 3 jugs at one side), the `frxLevels` wrap
  (when one storey gives up), `NHS.far`.
- **Doors**: the steps up to the porch get their boxes when the house loads, and solids leaning into a doorway are trimmed to a 1.05 m opening (`nhLoad`).
- **Test**: `node tools/houses_game.mjs out=DIR rapier=DIR [house=...] [parts=weapons,door,sleigh,fall,net] [stay] [off]` runs the real game headless and prints what every weapon took off the house.
  Nothing is drawn while weapons are measured (the software renderer needs .4 s a frame).
- **A new weapon, vehicle or enemy that should break houses** calls what the old ones call, nothing special: a round = `bulletHit(p, dir, dmg)`, a bomb = `explode(p, R, power)`, a fist / blade / drill / ram =
  `frxImpact(p, R, power, dir)` (p in the world, R in metres, power 1 to 2; returns how many pieces went, 0 = nothing there). All three reach every house and every phone. A melee swing that goes through
  `melSweep` is already covered. A drill: `frxImpact(tip, 1.2, 1.5, dir)` about 8 times a second; `NHS.ram` shows how the sleigh gets through without bouncing.
- **PUNCH**: `NHS.punch` = the radius of the hole for one round of each gun (rows are found by the round's damage), `NHS.swing` / `swingFin` = one melee swing, `NHS.bite` = bombs. `NHFLY` = the dust, crumbs and candy.
- **WAY IN**: a big round (hole .65 m and up) and every melee swing also break the wall under and over the hole (`nhUnder`), man-high. The stone base is a step (`NHS.sill`, his step is .55 m), loose rubble under
  `NHS.wade` high does not block. One blast by hand counts as `NHS.hand` / power squared at most, and a house comes down once `NHS.ruin` of its
  big pieces are gone; every blast it has taken lowers that share by `NHS.shaken`. So one red bauble does not fell a house, a few jugs do; the sleigh's bomb may at once.
- **NO STUTTER** (`NHQ`): at most `bits` new loose pieces and `rb` new rigid bodies a frame, a falling part carries at most 16 hulls, hulls of gone pieces are taken away 1.2 ms a frame. The big one: the wall hulls hang on
  NO Rapier body (`FRX.fixed` = undefined); with 6600 hulls on one fixed body, removing one cost 18 ms in that frame. `?nhprof=1` keeps the worst frames, split by step, in `JAX.nhp.worst`.
- The dark house stands beside burning barrels: they (and blasts of dying enemies) can bring it down with nobody aiming at it.
- Testing: only ONE `tools/houses_game.mjs ... stay` per out folder; send `quit` and wait until it is gone, else two browsers answer in turn.
- **FRONT BURSTS OPEN** (somebody comes out, the house stays up): in a place, with the houses' own solver, `A.play('FRONT')` or `A.front(halfWidth, height)` on what `house.js` returns (gives the doorstep `[x, y, z]` in the
  house's metres); in the live street `nhFront(H)` (H from `NHS.placed`) gives `{ at, dir }` in the world, goes over the net like a hit, and he can walk in after it. `REBUILD` puts it back.
- **A HOUSE ANYWHERE, AT ANY GROUND HEIGHT** (`src/12nb_newhouses.js`): `const H = await nhBuild('house_red', x, y, z, quarterTurns, id)` (also `house_ginger`, `house_dark`; world metres, y = the ground under it, flat for
  15 m round it as far as the falling pieces know; same `id` on every phone). `nhAgain(H)` = a whole one in its place (gives the new H, about 12 ms), `nhRaze(H)` = away. Bullets, bombs, melee, sleigh, net and `nhFront(H)`
  then work by themselves: no unseen box and no solver of your own. `nhLost(H).big / H.nb` = how much of it is gone. Checked 600 m up: the same hits take the same pieces as in the street. In the console: `JAX.nhBuild`.
- **LIGHTER, FOR A WHOLE STREET** (`NHS.lod`): three stages by distance, on a phone at 13 and 27 m (elsewhere 24 and 48 m). `shell.bin` beside each `house.glb` says which triangles are ever seen from outside and how big (made by
  `node pieces/houses/_gen/shell.mjs`; run it again after a rebuild, else the house falls back to the heavy version). On a phone: red 19,385 -> 13,000 / 10,244 / 5,900 triangles, ginger 27,209 -> 21,977 / 18,125 / 9,084, dark 21,258 -> 15,612 / 12,296 / 7,108.
  Shadows are always drawn with the last stage. Eight houses in a street: 59,000 to 72,000 instead of about 180,000. Still one draw a house (plus one for its shadow).
- **WHO HOLDS IT**: `nhLamp(H, 0x5cffa0)` in the game, `lamp(hex)` in the piece: walls near the lamps AND the window panes burn in that colour, the tree and curtains painted on the panes stay visible. `nhLamp(H)` / the house's own colour = back to its own.
- **AT REST A HOUSE IS CHEAP** (Dec 24, speed): every walker, bullet and camera check goes through the whole STATIC list; a house had 360 to 480 boxes in it. Untouched it now has about 28 (`nhFold`), the exact ones are back when it is hit or someone is
  on its roof (`nhUnfold`). Its hulls for the physics world are made only once he is within 18 m or it is hit. The warm-up draws one triangle of the hidden big mesh (it drew all 41,000 for up to 20 s). Three untouched houses: 30.2 -> 20.2 ms a frame
  on the test machine is what they had cost. A BROKEN house still has its exact boxes (about 350). The dark house is out of `NHS.lots` since build 348.
- Ginger on a phone has its own stages (at 8 and 24 m: 19,260 / 13,880 / 8,905). The light strings stay on at every distance. A broken house with nobody near (he 45 m off, no bot within 14 m) takes its boxes out of the list (`nhAway`).
- **THE SUBURB BUNGALOW** (`pieces/houses/bungalow`, `_gen/bungalow.py`), the direction since Colin's word of Dec 24 ("they look like an actual neighborhood"; the mansion is too crazy): a calm low home in the size of LAYOUT's own, porch, picture window with
  the tree, garage. 8,037 triangles whole; on a phone 6,118, from 8 m 5,141, from 15 m its far COAT of 456 (`H.coat` in the generator, mesh `coat` in the glb: the same house in a few big faces, light and colour taken from the real one), 1,052 big pieces (red: 1,866). Tried in the game: eight in a street, none nearer than 15 m: 3,648 triangles in 8 draws (LAYOUT's simple ones in the same places: about 6,400 in 5); walls red, cream, pine or green and the garage left or right from the same file
  (the sheet's layers RED and CREAM are swapped in the shader; mirrored at load). NOT in the live game yet (speed freeze): only the piece is here.
  Its game side is in `src/12nb_newhouses.js`, used only with ?homes=1: `nhBuild("house_bungalow", x, y, z, quarterTurns, id, { wall: "cream", flip: true })`. That patch also makes `nhFront` right for houses turned by 2 or 3 quarters.
  Measured (headless, not a phone): one jug opens the front, three jugs or one big one inside bring it down (829 to 1,008 of 1,052 pieces); longest house step 20 ms. Chainsaw: two swings and he walks in, at 4 of 4 spots. Machine gun 3 s: walks in at 2 of 4 spots, at the others the boards under the sill (1.15 m) stay. Front burst right for all turns and mirrored. Frame time with eight untouched: no difference to none.

## ?homes=1: the bungalows on the real street (Dec 24)
Off in the normal game; add `?homes=1` to the address. Ten bungalows stand on the straight lots of LAYOUT's suburb street, the lot of the ginger house included. The red house, the chimney lots and the lots in the bends stay LAYOUT's.
- `pieces/houses/bungalow/lots.js`: `take()` picks the lots, colours (red, cream, pine, green; no two neighbours alike) and spots for presents; `join()` puts them on the round's list. Called by `suburb.js` and `ends.js` (one line each); `round.js` treats `h.home` as it treats `h.wreck`. Without the switch `take()` gives nothing.
- `src/12pdh_homes.js`: builds them (`nhBuild`), lights them (green held, blue asleep, warm), bursts the front, builds them again. Far whole ones are ONE draw (`hoPool`). `hoTargets`: unseen boxes, so that shots reach the round. The old-city houses (12n, 12nb lots) are not built with the switch on.
- `nhSill` in `12nb`: boards under and behind a hole at chest height go whole (types with `sill: 1`), so each spot can be walked into.
- Checks, headless only: walls 16 of 16 spots (4 spots x MG, pistol, shotgun, uzi). Two games: `node tools/homes_mp.mjs [folder] [rapier=DIR]`. One game: `node tools/houses_game.mjs house=house_bungalow "q=&homes=1" ...`.
- Cost with / without the switch (draws, thousand triangles): spawn 157, 183 / 167, 177; middle 127, 127 / 157, 151; far straight 105, 91 / 134, 119; back 132, 128 / 166, 128.
- NOT checked: a phone, frame rate, the PAINTED look, bots inside them.
- FOUND, live game, not changed: the old-city lots are still built round the spawn at -100, 0 (ginger -118, -20; red -100, -61; `house_gc` with yard -84, -19).
- The ten lots come from LAYOUT's `suburb.js` (`taken`, build 380); `take()` only gives them colours, sides and spots.

### HANDOVER (Dec 24, the game is paused; read `docs/VISION.md` first)
Done: the bungalow (whole, breaking, far coat) and the street behind `?homes=1`; the normal game doesn't use them. Picture: `images/feedback/push/houses/homes_street.jpg`.
Open, in the order I would do it:
1. Colin walks the street with `?homes=1` on his phone: are these the homes he means, does it run smoothly?
2. The old-city houses at the live spawn (see FOUND above): decide, then empty `NHS.lots` and `FRXSTREET.lots` for HOMEW, as `12pdh_homes.js` does with the switch on.
3. LAYOUT's wishes, not done: grey blue as a wall colour instead of green, and one string of small warm-white lights instead of the coloured bulbs. (LAYOUT: Colin hasn't said yes to that painting yet.)
4. Triangles of each near house (6,118 on a phone within 8 m, 5,141 to 15 m; all ten far off 4,560 together).
5. The lots in the bends still hold LAYOUT's own houses: 12n only knows quarter turns.
