# LAYOUT: the big plan the small places plug into

Method, from Colin's city trick: start with a RACE TRACK; its curves become the main streets; then overlap another, grow outward. Ours is a sledding track down a snowy valley. **Blockout only.**

## Step 1: five tracks (done, waiting for a choice)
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

## Next, once a track is chosen
2. The town: a second track inside the middle island, landmarks, sleigh lanes, landing spots, roof routes. 3. Plots with the finished places loaded (suburbs 4, oldtown 3, hill 4), far ones as masses. 4. Three match maps of 80 to 120 m with a flow check. Limit 160 draws / 220k triangles.
