# SUBURBS (`pieces/suburbs/`)

| id | size | triangles | draws | moves |
|---|---|---|---|---|
| `suburbs-dead-end` THE DEAD END | 36 x 36 m | about 120k HIGH (+ 5k of showroom-only firs), about 95k LOW with those firs | 17 to 20 HIGH, 11 LOW | OPEN, SNOWBALL WAR, RESET |

Measured headless with `_lib/look.mjs`, which prints cost and the walk check. Not checked on a phone.

## THE DEAD END
- **The puzzle.** The present blocks the gap. Its ribbon runs up to a sled full of chimney bricks on the red porch roof, held by one striped stick. Climb wagon, porch roof, kick it; or shoot it. The sled drags the bow undone, the lid flips, the front falls as a striped carpet, you walk through the box into the lantern lane.
- **The light idea.** Gold behind the planks, brighter once open. The dark house's mint window goes out when the present opens; a lower one lights shortly after.
- **For the game.** `hit(point, dir, power)` within 1.9 m of `spots.sled` starts it. `solids` CHANGES (the seal goes, fort blocks go): read it live, don't copy it. `open` says whether the way is free. `mouths[1].shut` marks the closed one. `height(x, z)` is the snow surface (up to .3 m in the yards, a 2.3 m mound under the dark house).
- `make({ bare: true })` leaves out the firs behind the back mouth; they stand OUTSIDE the footprint and only show with `showroom: true`.
- The fences beside the present have solids 5 m high: the jump is 2.4 m, so they must not be a way round.
- Sounds to use from `audio/`: `br_wood_*` for the stick and the panel, `br_snow_*` for fort blocks. Not wired.

## Shared, in `_lib/`
- `sub.js`: the builder and ONE material over `sheet.webp` (32 painted layers in one array texture, packed by `pack.py`). Lamps are baked per vertex in three dials: lamps, gap, mint.
- `parts.js`: `house()` (front, windows, door, porch all options, so fronts swap in one call), fir, bare, fence, heap, shrub, mailbox, bin, lantern, bulbs, woodpile, kennel.
- `live.js`: snow chunks, snowfall, smoke, `solidRect`.
- `node pieces/suburbs/_lib/look.mjs dead-end out.jpg front,game,fort [MOVE@1,2,3] [--time DAY] [--q LOW]`: pictures from INSIDE the place, about 5 s. `game` views copy the follow camera. It also floods the floor from the first mouth and lists spots nobody can walk to.

## Choices, dropped
- 2 of 4 paid pictures used (surfaces, house cards).
- No real lights: all baked, so it costs the game none. Real shadows still come from the game's sun.
- Dropped: a counterweight on the green gable (nobody would look up there), mirrored paper (made faces).

## Weak
- Bulbs are visibly faceted up close; smoke is lumpy. The wagon does not react to hits beyond a snow puff.

## Next
Back gardens, the school yard, the overdone garage.
