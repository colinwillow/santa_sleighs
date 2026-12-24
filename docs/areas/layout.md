# LAYOUT: the big plan the small places plug into

Method, from Colin's city trick: start with a RACE TRACK; its curves become the main streets; then overlap another, grow outward. Ours is a sledding track down a snowy valley. **Blockout only.**

## Now: plans on the 48 m grid (rules: `docs/plans/README.md`)
`pieces/layout/plans/`: `plans.py` = plans B and C in numbers, `python3 pieces/layout/plans/draw.py <folder>` draws and checks them and writes `plan_b.json`, `plan_c.json`. Pictures: `images/feedback/push/layout/plan_b.png`, `plan_c.png`. Both are drawings waiting for Colin's word.
- **B, the switchbacks:** 408 x 480 m, 6 hairpins, the sled run (1,028 m) crosses the street 3 times. 96 s base to base.
- **C, the square:** 480 x 288 m, a 96 m square in the middle, everything else turned half round, so both sides have the same way. The run (414 m) goes straight over the square. 96 s, across the open square.
- Checked: no place cut by a street, every door on a street, no place under the run, side streets join on straight parts only.

## The road kit and the builder (`pieces/layout/roads/`)
A plan's numbers go in, the 3D road comes out. Showroom: `layout-roads-test` (cut out of plan B: a pair of switchbacks and the crossing under the run), `layout-roads-kit` (every piece). Picture: `images/feedback/push/layout/roads.webp`.
```js
import { roads, load } from '../roads/roads.js';   await load(low);
const W = roads(plan, { low });                    // plan = { STREETS: [[corners, closed]], SIDE, RUN, PLACES } as in plans.py
W.root, W.solids, W.height(x, z, y0), W.doors, W.lamps, W.lines.edge(x, z).d   // d = metres behind the kerb, below 0 = on the street
```
- **Exact:** `geometry.js` (no Three.js) holds only straights and true arcs. `node pieces/layout/roads/check.mjs` measures all plans: B and C are 0.000 mm off the kerb line, no open joints. It says so when a radius is too big or a side street ends on a bend.
- **Streets:** straight, corners of any radius (20, 24, 43 m), S-bend, hairpin; an arc is cut every 3 degrees (LOW 6). A 4th number on a corner is its height: the straight between two heights becomes an even ramp with stone walls.
- **Junctions:** T and cross are found by the builder. The arms stop in front of it and the junction is one floor with its own round kerbs (4 m, side street 3 m). Nothing lies on anything.
- **Across a street:** cobbles, a gutter of flat stones, a round kerb, a snow bank, snow cut exactly 2 m behind the kerb. At the door of every place the kerb drops, 6 m wide. An open end is a half circle.
- **Sled run:** 12 m wide, 8 m up, ice lane, snow sides, red boards, candy rail, trestles about every 12 m. Over a street the trestles step aside and a red arch takes the span. `ENDS: ['ramp', 'high']`: an end with 72 m of straight comes down to the ground (68 m ramp), otherwise it ends 8 m up at its gate. Nice gate red and cream, naughty gate iron with mint bulbs.
- **Cost:** whole plan B: 303k triangles, LOW 160k; the longest view 246k / 79 draws, LOW 130k / 61. One mesh per 96 m. The town will need distance culling on HIGH before the places go in.
- **Not there yet:** the floor of plan C's square; blocks at different heights (the snow is level, a raised street stands on walls); the place's corner at a junction wants a 2 m chamfer. Not walked, not checked on a phone.

> **STOPPED, Dec 24 (passed on by the producer): Colin rejects this shape.** "very weird looking", no organization, the curves aren't round, abstract. Build nothing more on the braid or the other four tracks. A new layout follows, from his reference and drawing rules. What may be reused: plots with gates, the place loader, far masses, terraces, the cost and walk checks. The live map was not started; nothing is in `src/`.

## Step 1: five tracks (done; the producer said go on with the braid, Colin has not chosen yet)
Sheet: `images/feedback/push/layout/five_tracks.jpg`. Walk them: showroom `layout-tracks` (five buttons, real size).

| | round | longest downhill | crossings | plots 36 / 30 / 24 m | steepest | base to base by road |
|---|---|---|---|---|---|---|
| **THE BRAID** (my pick) | 1.76 km | 996 m | bridge + tunnel | 8 / 7 / 14 | 17.5 % | 848 or 916 m |
| THE SNAIL | 1.77 km | 468 m | bridge | 14 / 8 / 12 | 15 % | 548 or 1223 m |
| THE PRETZEL | 2.11 km | 396 m | 2 bridges + tunnel | 17 / 6 / 15 | 16 % | 616 or 1496 m |
| THE SNAKE | 1.87 km | 492 m | tunnel + bridge | 13 / 11 / 10 | 13 % | 893 or 981 m |
| THE EIGHT | 1.51 km | 700 m | bridge | 7 / 4 / 13 | 13 % | 716 or 796 m |

**Why the braid:** its three islands are the three districts (Hill, Old Town, Suburbs); one side is a sledge run from base to base, the other the climb back, and both are nearly the same length, so neither base is favoured; you change island at the bridge and at the tunnel. Its middle island is still nearly empty: that is where the second, tighter track goes (Old Town).

## How it works (`pieces/layout/_lib/`)
- `track.js`, plain numbers, also runs in node. `track(idea, seed)`: control points bent by the seed, bends eased to a radius of 26 m or more, heights that follow the valley, 7.6 m between roads that cross. `land(x, z)` = ground with the road ploughed in, `nearest`, `stats`, `plots(T)`, `score(T)`, `best(idea, from, count)`, `lookout(T, marks)`. `seeds.js` = the best of 160 seeds each.
- Valley 330 x 470 m, 50 m of fall, north high (NICE, Workshop), south low (NAUGHTY, Coalworks). Road 8.4 m between banks, about 12 m with them: a place's 12 m mouth.
- A bridge leaves the ground alone; a tunnel is a trench with a lid laid over it.
- `world.js` = the blockout (snow, road, bridges, tunnels, firs, house masses, both bases, a clock tower): 5 to 9 draws, 114k to 176k triangles, by track and view (HIGH).
- `plan.js` = the map drawing. `node pieces/layout/_lib/look.mjs job.json` = plans, eye views, bird views.

## Weak, not checked
- A plot count is a rough fit: a square on the 6 m grid beside the road, no road through it, ground not too steep. Finished places are flat and their mouths look along the grid, so slopes and bends still have to be solved in step 3.
- The house masses stand in for places; nothing is solid yet, you can walk through them.
- The sledge itself is not simulated. Foot times are road length at 6 m/s.
- `ground()` from the surfaces is flat and made for single cells, so the valley uses its sheet (powder, street) on its own mesh.
- Not checked on a phone or in the game.

## To plug in
- `hill-sledrun` is meant as the playable last stretch of the main track: top gate z -14 on 7 m, bed about 3 m wide, ends in its 12 m mouth on y 0 (offer of the hill worker). The main road is 8.4 m wide, so a 3 m lane has to branch off to it.
- Switches and gates that talk by named wires: `docs/areas/assets.md`.

## Step 2: the town on the braid (done, blockout)
Sheet: `images/feedback/push/layout/town_braid.jpg`. Walk it: showroom `layout-town`.

**The one setting:** `node pieces/layout/_lib/build.mjs braid` (or snail, pretzel, snake, eight; optional scale, .88 now) lays out streets, plots, houses and rides again and writes `pieces/layout/town/plan.js`. The game only reads that file. All five find room for all 11 places:

| | base to base on foot | farthest from something to do | streets |
|---|---|---|---|
| **braid** | 86 s | 12.2 s (mean 4.0) | 2.40 km |
| snail | 77 s | 12.4 s | 2.38 km |
| pretzel | 93 s | 10.0 s | 2.35 km |
| snake | 84 s | 10.4 s | 2.54 km |
| eight | 83 s | 13.3 s | 2.12 km |

- **Shape:** the run (8.4 m) + a ring street round the clock (Old Town) + six short cuts, picked because they shorten the walk between the bases. Hill north, Old Town in the middle, suburbs south. Both bases have a level yard and a drive.
- **Rides:** ten sledge stands on the run and cuts; longest run 963 m, about 100 s (gravity + friction in numbers, no steering, no banks). A 3 m lane from the bank above the Workshop to the top gate of `hill-sledrun` (71 m), braid only so far checked. Tram bottom / clock / top. Sleigh lane = a loop of lanterns over the run, five landings.
- **Roofs:** 564 m of gallery and planks behind the old town rows. Shape only: no way up yet, not solid.
- **Seen from the streets** (ground only, houses and trees not counted): clock 100 %, Coalworks 100 %, Workshop 96 %.
- **Plots** are level terraces with walls and steps at the side gates; every place turns in quarter turns, street gate to the road.
- **Loading** (`townworld.js`): at most two places at a time, the nearest within 34 m, a second within 12 m and always on LOW; masses elsewhere.
- **Cost, 462 views along every street:** LOW at most 151 draws / 191k triangles, mean 66 / 69k. HIGH at most 160 / 229k, mean 68 / 83k: over the 220k limit between Pond and Ski Lift.
- **Checked:** no box blocks any street or the way to any street gate; steps on the way at most 35 cm.

Files: `town.js` (plan, in numbers), `townworld.js` (3D, height, boxes, loader), `townplan.js` (map), `build.mjs`; in `view.html` `V.town`, `V.walkable`, `V.tour`.

### Weak
- Side gates, steps and roof walk were not walked. Turned places were only checked by their gates.
- A camera close behind the player goes into walls in the ring street and under the bridge.
- Short cuts lie on the main road like a mat at the junctions. The valley stops at a hard edge seen from the air.
- Not checked on a phone or in the game.

## Step 3: plots (done)
15 plots: the 11 places + `hill-icecave`, `oldtown-tram-stop` and the two bases. All five tracks have room for all of them. Each plot in `town.js` PLACES: `foot` (its real size), `w` (square on the 6 m grid), `gates` (x, z, width, way out; the first is the street gate), `pit` (brings its own ground), `masses` (far shape).
- The bases are not searched: yard at the end of the run, outpost with its gate to the street, Workshop / Coalworks behind. `base-naughtyoutpost` has `wait: true` (masses only) until the piece is finished; then delete that word and run `build.mjs`.
- Lights are merged per 250 m now, so fewer draws.

## Next
Wait for the new reference and rules.

## The sled run you can ride: `pieces/sledride.html`
- 690 m course made of the road kit (`pieces/layout/ride/course.js`: plan, hills `RISE`, everything that lies on it). Down from 19 m to the ground, banked bends both ways, over a street, out through the gate. About 24 s in a tuck, 35 s with no thumb at all.
- **Thumbs**: left = steer, up = tuck (faster), down = brake. Right = shoot (a tap or hold picks the nearest target ahead, pull = aim). Button (or Space) = hop. Keys: WASD / arrows, mouse to shoot, R = again. Phones get the light version by themselves; `?low=0` / `?low=1` forces it.
- **What happens**: bends push you out and the rolled-up sides hand you back; ramps throw you, a long flight gives a little speed on landing; ram or shoot snowmen; ice costs half your speed (3 shots break it); hop the candy bars; gifts are counted; time and best time at the end.
- **The race**: 3, 2, 1, GO at the gate, then the red elf, the brown elf and the tin driller in a bath tub on runners. Table `RIVALS` in `ride.js`: speed, lane, how quick their hands are, how often they miss an obstacle, how greedy they are. They dodge, take ramps, hop bars, take every second gift at most. Shoulder to shoulder, whoever pushes harder snatches up to three gifts. Catch-up is mild (3.6 m/s at most, either way). Three hits slow the driller for a second; the elves cannot be shot. Place and gap on the screen, 1st to 4th at the end. `?rival=0` = alone. One rider = `s, a, v, y, gifts`, small enough to send online later. The elves sit by turned bones (class `Rider`), arms from their `calm` clip.
- **Speed** comes from a wider view, wind lines beside you, snow off the runners. No camera shake.
- Numbers: table `S` at the top of `ride/ride.js`. Sounds are existing recordings: `sl_dirt`, `sl_bells_loop`, `pistol_shot_*`, `br_snow_*`, `br_glass_*`, `br_wood_*`, `impact_thud_a_*`, `pu_bell_*`, `throw_*`.
- `ride/shot.mjs <folder> [w] [h] [low]` rides it by itself and prints numbers. Costs in the race, sampled: up to 206k triangles / 103 draws HIGH upright, 218k / 123 HIGH wide, 124k / 81 LOW upright.
- Santa sits by turned bones (from his bind pose), not a clip; a real sitting clip would be better.

## New in the kit
- The run tilts into its sweeps and **always comes down to the ground at both gates**, round a bend if it must, never over a street. `plan.RISE = [[metres, height], ...]` gives it hills. Checked for plans B and C.
- `roads/dress.js`: house masses with doors, windows, eave bulbs and snow, fences, firs; `along(road, {...})` sets a row of houses, `cull(x, z)` swaps far tiles for simple houses and hides very far ones.

## Hills, distance, the square, one finished street
- **Hills**: `plan.HILL = [[row, metres], ...]`. Junctions and open ends lie flat at the hill's height, every road between them is one even ramp; the snow follows (`W.land(x, z)`), each place's block is flat at the height of its door. Plan B now drops 24 m from the Workshop to the Coalworks, steepest street 11 %. The run takes the tightest line above all streets, at most 12.8 m up. Not walked. Between two rows a flat block can end in a steep snow bank.
- **Distance**: call `W.cull(x, z)` a few times a second (or wrap with `selfCull(W)`). Tiles of 96 m have a full and a simple drawing. Plan B without places, looking both ways every 40 m along all its streets: at most 105k triangles / 97 draws HIGH, 47k / 63 LOW (goal was 160k / 90k).
- **Square** of plan C: paved, stone rim, an opening in the middle of each side.
- **Two more finished streets**, showroom pieces `layout-roads-oldtown` and `layout-roads-suburb` (`roads/oldtown.js`, `roads/suburb.js`). Old town: 7 m of cobbles, tall shops wall to wall (plaster with timber frames, stepped brick gables, dormers), awnings, garlands with stars, a clock tower the street runs through, 4.5 m downhill. Suburb: 10 m of cracked tar (`plan.PAVE = 'street'`), low houses with garages, drives where the kerb goes down (`plan.DRIVES = [[x, z, nx, nz, half width], ...]`), pickets, hedges, letter boxes, wagons, snowmen, one flat level. Street views, sampled: old town up to 167k triangles / 54 draws HIGH, 93k / 48 LOW (3k over the LOW limit in one view); suburb up to 163k / 68 HIGH, 77k / 59 LOW. The row behind the old town street is only bodies and roofs (`plain`). Not walked, not checked on a phone.
- `roads/homes.js`: the houses and garden things. Any entry in `homes` with a `make` draws itself: `dress(root, { homes: [{ x, z, y, ry, w, d, h, rise, k, make: townhouse }] })`; `solid: [[u, q, w, d, top], ...]` = its boxes.
- **Night sky** (`roads/sky.js`): `const S = nightSky(scene, { moon, high, fog, low }); S.tick(dt)`. Stars, moon, clouds, green-blue northern lights, two ranges of mountains, firs; one mesh, one draw, no picture file, follows every camera. In the ride and the three finished streets. Night only: in the showroom's day and evening the old sky shows.
- **Finished street**: showroom piece `layout-roads-hairpin` (`roads/hairpin.js`): houses, fences, firs, lamps, a lit tree in the bend. Four street views: up to 148k triangles / 54 draws HIGH, two views LOW up to 87k / 52. The houses are simple masses, meant to be replaced or mixed with the real pieces.

## The three streets in the live game
- Behind the arch near the start, group STREETS: OLD TOWN STREET, SUBURB STREET, THE HAIRPIN. One row each in `PLACES` (`src/12pa_places.js`), the rest comes from `ends.js` `piece(W, ctx, views)`. Six snowmen and a pair of drillers come by themselves (`snow`, `foes` in the row).
- **Ends** (`roads/ends.js`): `close(W, r, { side, more, wall })` = a shut town gate (the way out) at the top and a snow slide with a road barrier at the far end, with a present before it (its lid springs open, that counts as solved). `yard(W, r, homes, { D, wall })` = a high fence or wall along both sides, left out where a house already stands in the line; its box is 10 m high, so no jump clears it.
- **Boxes**: a house that stands askew is a row of 0.8 m slices now (`rect()` in `dress.js`), before it was one fat box that reached metres into the street. Firs within the fence have trunks.
- **Built in steps**: `roadParts()` and `parts()` are generators; `slow(gen, ctx.rest)` rests between the steps, `roads()` and `dress()` still do it in one go.
- **Houses that come down** (`roads/wrecks.js`): the red house and the gingerbread mansion of `pieces/houses` stand on two suburb lots, 120 m apart, broken by their own solver (12n knows only ground at y = 0, a place floats 600 m up). An unseen box catches the shot, the house then finds the plank. Under 45 % of its big pieces standing the walls stop being solid and a 0.9 m heap is left. A rocket always counts as 1.5 m up: the game does not tell a place its height. One cannot walk in before it falls.
- **LOW, 220 views from inside the street, looking every way**: old town 83k, suburb 103k (a whole breakable house in view; a broken one is about 35k more), hairpin 98k at most.
- Pictures now use the real Santa (`roads/santa.js`).

## THE ROUND (first playable, Dec 24)
Picture: `images/feedback/push/layout/round.webp`. Through the arch, SUBURB STREET. 4 minutes, ten houses in four waves (2 + 1, 1 + 1, 1 + 1, 1 + 2; warm + held).
- **Warm house**: amber windows. Present on his back + DELIVER at the door (12w), a thrown present (HANDS ON), or DELIVER on the roof by the chimney. Then its bulbs light up. The next present lies in the heaps by the kerb.
- **Held house**: green windows and smoke, the same colours as the chimney houses (warm 0xffb455, naughty 0x8dff5a; map: nice #ffd24a, naughty #8dff5a, done #c9c4d8). 14 hits or one bomb: the front bursts, the crew comes out; all beaten = the house is saved and wants a present too. The red and the ginger house (HOUSES) come down and stand up again when saved.
- **Files**: rules, numbers (`ROUND`) and looks in `pieces/layout/roads/round.js`, which knows no game; the game's side in `src/12pd_round.js` (`RND`: crew alive at once 5, helpers' pause 32 s). Windows and bulbs of its own per house: `own: {}` on a home in dress.js.
- **Helpers**: the two elves come along and walk a present to a door now and then, never to the one he is heading for.
- **Co-op**: the lowest id in the place decides and tells the others twice a second (`rd`). Only written, never tried with two phones.
- **For every place behind the arch**: 12pd also gives flying splinters the place's floor. Without it each looked for a floor 800 m down, cell by cell, and a blast froze the game.
- Showroom: move ROUND on the suburb street (no enemies there, held houses clear by themselves).
- LOW: worst of 220 views 94k (was 103k); 27k of that is the red house. On top comes what it throws when it breaks. Goal 90k not reached.
- Test: `JAX.round.RND`, `JAX.pieces.go('layout-roads-suburb')`.
- **The first ten seconds**: an arrow over his hat, tilted to the camera, points to the first warm house, after the first delivery to the first held one (`guide(me)`); one line each; the first held house knocks and puffs until it is opened.
- **The end**: stars for houses lit (`ROUND.stars` 3, 7, 10), cookies, what is missing for the next star, best so far in `santa.roundBest` {stars, lit, cookies}. All ten lit: the other houses and the fairy lights, dark during the round, come on one after the other.
- **Four play offline**: he and three helpers (`RND.seats`; the third is a second red elf).
- **The freeze** (Dec 24): the first shot-out front made splinters without a height (`front` was [x, z]); not-a-number spread to their neighbours, one ended at x = 7e16, and a count there never ends. Fixed at the source; 12pd also refuses such splinters for everybody.
- **The sign** `layout-round-sign`: no words, no texture sheet, 6.7k triangles; KIT places it beside the arch.
- The sleigh: CALL works in the street (12ph, VEHICLES), presents drop from it. `RND.sent` = people sent home by balloon (HANDS ON), on the end panel when above 0.
- Next: panes of the red and the ginger house stay red while held (HOUSES asked); smoke is weak from afar; tune times and crews after Colin has played.

## THE STREET IS THE WORLD NOW (Dec 24, Colin: only the controller comes from the other game)
Picture: `images/feedback/push/layout/street_world.webp`.
- **No gate, no edge.** The suburb's road (`LONG` in suburb.js) leads on at both ends, round a bend, past a farmhouse or two between field fences, to where the snow has come down. `r` / `LINE` is still the stretch with the houses: all numbers along the street stay valid.
- **The land**: `roads/land.js`, `landParts(root, { box, ways })`: snow that rolls into hills out to 620 m, woods, 13 cottages with light, the roads running on. Same painted snow as the street, tinted into the haze; nobody walks there. `api.ownField` keeps KIT's own field away.
- **No words on the screen**: warm window = present, green window + a door nailed up that rattles and knocks = bomb; a star turns over every chimney that waits while he carries a present; end panel with icons only. The arrow of the first wave has no text.
- PLC.cur.lo / hi is now 562 x 177 m; the camera's cell grid in 12pa (0.5 m) is about 11 MB for that. It must not grow with the neighbourhood (KIT).

## THE NEIGHBOURHOOD: the plan (waiting for Colin's word)
Picture: `images/feedback/push/layout/world_plan.webp`; numbers and check: `python3 pieces/layout/plans/world.py` (metres; the suburb stretch lies exactly where it is built).
One ring road, about 1.8 km: suburb (start) -> old town up the east side -> high road over the hill (+10 m) -> hairpin down -> pond and tree farm -> suburb. A lane with school and back gardens off the old town. The finished places each have their door on a street; Santa's workshop stands on top, seen from everywhere. Houses close together in the old town, thin on the hill, woods in the middle and all round.
Order of building, one joint at a time: 1. east corner + old town, 2. pond and tree farm + hairpin, 3. high road closes the ring, 4. the lane.

## Snow, country, first way (Dec 24)
Picture: `images/feedback/push/layout/snow_country.webp`.
- `roads/snow.js`: `snowMat({ low })`, ONE snow for streets, fields and hills: drifts, bare patches (not on LOW), packed snow with wheel ruts, tar only where it is worn, no pattern far away. `SNOW_MARKS` = slot for one texture of furrows and craters (WEAPONS NICE; not tried with a real texture yet).
- `roads/country.js`: a barn with light in the loft (its roof is a stair of boxes, one can stand on it), a frozen stream with a plank bridge, a clearing with six snowmen round a lit tree. All inside the bounds of the place.
- First way: `ROUND.guide` 'lights' (default: small lights run ahead of him to the door) or 'star' (a star over the door, `?guide=star`). The yellow arrow is gone.
- `spots.sleigh` = [x, y, z, yaw] on the road ahead of the start.
- Fixed: on LOW the ground further than 260 m from the camera was switched off (holes seen from the sleigh).
- COLIN SAID YES to the ring plan, and to a frozen lake with one gigantic Christmas tree in the middle.
- `roads/roofs.js`: the drawn roofs are ground for whoever is on or above them (`api.height(x, z, y)`); the boxes that stop him end below the roof. The two breakable houses still have only their boxes.
- `api.chimneys = [{ at, ry, k, for: 'cosy' | 'naughty' | 'dinner', s }]`: three empty lots (place metres) for INTERIORS, none of them plays in THE ROUND. `api.trees = [{ at, h }]`: every fir inside the fences and fields.

## Speed (Dec 24, feature freeze)
- On LOW the street is one draw per KIND, not per tile: `roads/pool.js` (far houses, windows, bulbs, firs) and `one` in `roads/roads.js` (ground, kerbs, lamp posts, lamps). It is filled again only when he crosses into another tile; everything has matrixAutoUpdate off. HIGH keeps the tiles.
- `roads/lean.js` = Painted whose square boxes have 12 triangles (the kit's have 28). `faces: 'YzZ'` keeps only the sides one can see. Use it for everything along the roads.
- Windows and light strings of a house are handles now (`paint(colour, strength)`, `visible`), not meshes.
- Collision boxes: 1,275 -> 575 (`joined()` puts boxes in one line together, askew walls are cut coarser).
- Street alone, live game, LOW, draws / triangles: start 85 / 52,000 -> 19 / 42,000; middle of the street 20 / 54,000; from 24 m up 18 / 42,000. Budget for whoever adds something here: the street stays under 20 draws and 55,000 triangles.
- The joined neighbourhood (east corner, old town, giant tree) is built but OFF until the street is fast on Colin's phone: `?ring=1` shows it.
- The night sky (`roads/sky.js`, the game loads it in 00c_backdrop): one pixel = one colour interpolated from the corners. No noise, no loop, no picture read, so there is nothing to bake. Solid part (3,200 triangles, no blending, drawn after everything solid, so only where one really sees sky) and see-through part (880 triangles: stars, northern lights, moon glow). Don't set its renderOrder: above -2 the game takes it for an effect and draws it again over the hero box.

## Calm homes in rows (Colin, Dec 24: "I kinda like the old buildings, they look like an actual neighborhood. The new buildings just look kind of crazy")
What makes build 228 (`/before/`) read as a neighbourhood, looked at in the game. Notes only, nothing built yet.
- Real house types one knows: a white two-storey home with dark shutters, a small porch and steps; a low ranch house with posts along its veranda; a steep little gable house. Each is ONE simple body with ONE big snowy roof; nothing is stuck on.
- Big quiet surfaces: one wall colour per house, plain boards, white roof. Detail sits only at door, windows and eaves.
- The Christmas is thin: one string of small lights along the eave and up the gable. It draws the outline of the house and nothing else.
- Windows in a regular grid, all lit warm; one looks at the row and counts them.
- They stand square to the road, the same distance back, with a car at the kerb, a low picket fence, a lamp post between two houses. Empty snow lies between them.
- The gingerbread blocks: stepped boxes, two or three floors, one biscuit colour, white icing edge on every step, the same window everywhere. They work because they repeat.
For the suburb street, once building is open again: wall colours down to three calm ones (white, warm red brick, grey blue) with white trim; shutters and a porch instead of more trim; one eave string per house in one colour; add the white two-storey type, so the row has two heights; one special house on the street at most.
- Picture of the calmer street beside build 228 and today: `images/feedback/push/layout/calm_street.webp`. Number 3 is a painting over the game picture with HOUSES' bungalow in it; waiting for Colin's yes.
- `A.lots` = all 20 lots (at, turn, side of the garage, wall, straight, taken, chimney, wreck). With `?homes=1` LAYOUT builds no house on the ten straight lots without a chimney (ginger's too; `taken: true`); drives, fences and gardens stay. Whoever builds there sets `lots[i].paint = (colour, strength, state) => {}` and the round tells the house when it is held, asleep or warm.

## Light bodies for the elves (Dec 24)
- `src/07i_lod.js`: friends, bots and the balloon crew wear a light copy of the red / brown elf: 2,570 triangles near, 790 from 20 m on and for every shadow (full: 12,900 and 10,893, drawn twice). The one you play keeps the full body. Off: `santa.lite=0`.
- Made by `node tools/lod/lod.mjs elf_red elf_brown` (`PICS=<dir>` also takes pictures). The tool only reads the model files; it finds a simpler body with the same bones and repaints it from the original's own picture. After changing an elf's .glb, run it again. The stocky bodies have none yet (their full body is used).
- Same push: the sun shafts from Cyanide are out, the parked warm-up copies (`userData.warmOnly`) hide after the load, the power-up crates and the two naughty weapons at the old start are out in the home world.
- Whole game, LOW, headless, same script before and after: start 189 draws / 204,000 triangles -> 114 / 148,000; middle of the street 120 / 89,000 -> 80 / 107,000 (others' work came in between, bots stand elsewhere); from above 145 / 155,000 -> 102 / 127,000. The light bodies alone: 197,000 -> 112,000 triangles in one and the same view. Still over the goal of 100 / 90,000. Picture: `images/feedback/push/layout/light_elves.webp` (faces: full, near, far; street: light above, full below).

## HANDOVER (Dec 24, Colin paused the game)
**Where things are**
- The suburb street is the world of the game: `pieces/layout/roads/suburb.js` (plan and lots), `roads.js` (road, ground), `dress.js` (gardens), `pool.js` (one draw per kind on LOW), `land.js` (hills), `sky.js`, `round.js` + `src/12pd_round.js` (THE ROUND), `ends.js` (what the game reads: `piece()`). `api.height` now also gives the real height of the far hills (equal to the drawn triangles at six points, up to 9.3 m); inside the flat box it is .3.
- Light elves: `src/07i_lod.js`, `tools/lod/`. Sheet `images/feedback/push/layout/light_elves.webp`.
- Switches, both off in the normal game: `?homes=1` (ten straight lots stay empty for HOUSES' bungalows, list in `A.lots`), `?ring=1` (old town and giant tree; not tested again since it was switched off).
- The calmer street is ONLY a painting: `images/feedback/push/layout/calm_street.webp`. Nothing of it is built, Colin has not answered. The two-storey home in it has no model.

**Open**
1. GUNS. He starts with the Gatling in his hands and the pistol in a pocket. Rifle, auto rifle, launcher, homing launcher, the arc and furnace guns and a second Gatling and pistol lie in eight crates at x -155 to -164, z 38 to 53, about 60 m BEHIND the start: `src/12paa_home.js` line 55 moves them into the street, then `src/05s_hud.js` (the `loadTick` wrap) stretches the places by 1.7. The shotgun and the uzi lie nowhere. Enemies counted in `golems` drop a gun 12 times in 100 (`gbKills`); not checked whether the street's enemies count there. The sack holds gadgets, no guns. So do NOT delete the crates before the guns have another place.
2. Speed: start 114 draws / 148,000 triangles, goal 100 / 90,000. Next: empty effect pools (26 draws, a pool with nothing alive should not draw), screen passes (16), guns in hands (12). Nothing begun.
3. My big present (`present()` in `ends.js`, place `E.gift` in `close()`) is the red thing in the middle of the road at x 110, z 45: move it to the side.
4. The sleigh stands half on the road at x -108, z -4. In the home world `spots.sleigh` is not read (12ph only looks at `PLC.cur`); `jvPark` picks a free spot near him. The drive of lot 0 or 10 (x -106, z about -9 or 9) would fit; not tried, look for a parked car first.
5. Stocky bodies have no light copy. The drive of some lots cuts over the kerb with a hard edge.
6. Nothing here was checked on a phone.

**What I would do first:** measure on his phone with build 391 or later, then the effect pools, then the guns.
