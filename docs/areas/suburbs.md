# SUBURBS (`pieces/suburbs/`)

| id | size | triangles | draws | moves |
|---|---|---|---|---|
| `suburbs-dead-end` THE DEAD END | 36 x 36 m | about 120k HIGH (+ 5k of showroom-only firs), about 95k LOW with those firs | 17 to 20 HIGH, 11 LOW | OPEN, SNOWBALL WAR, RESET |
| `suburbs-back-gardens` THE BACK GARDENS | 24 x 30 m | about 80k HIGH (+ 3k showroom-only firs), about 55k LOW | about 20 to 25 HIGH, 13 LOW | WAKE THE TRAMPOLINE, WASHING, SHED, RESET |
| `suburbs-school-yard` THE SCHOOL YARD | 30 x 30 m | about 71k HIGH, about 57k LOW | about 21 to 26 HIGH, 12+ LOW | STOMP THE SEESAW, SNOWBALL, RESET |

Measured headless with `_lib/look.mjs`, which prints cost and the walk check. Not checked on a phone.

## THE DEAD END
- **The puzzle.** The present blocks the gap. Its ribbon runs up to a sled full of chimney bricks on the red porch roof, held by one striped stick. Climb wagon, porch roof, kick it; or shoot it. The sled drags the bow undone, the lid flips, the front falls as a striped carpet, you walk through the box into the lantern lane.
- **The light idea.** Gold behind the planks, brighter once open. The dark house's mint window goes out when the present opens; a lower one lights shortly after.
- **For the game.** `hit(point, dir, power)` within 1.9 m of `spots.sled` starts it. `solids` CHANGES (the seal goes, fort blocks go): read it live, don't copy it. `open` says whether the way is free. `mouths[1].shut` marks the closed one. `height(x, z)` is the snow surface (up to .3 m in the yards, a 2.3 m mound under the dark house).
- `make({ bare: true })` leaves out the firs behind the back mouth; they stand OUTSIDE the footprint and only show with `showroom: true`.
- The fences beside the present have solids 5 m high: the jump is 2.4 m, so they must not be a way round.
- Sounds to use from `audio/`: `br_wood_*` for the stick and the panel, `br_snow_*` for fort blocks. Not wired.

## THE BACK GARDENS
- **Three gardens**, fences 1.25 to 1.35 m between: hop them, or walk the S (broken fence left, gate right). Both mouths open.
- **The find.** A treehouse 4.4 m up, its ladder gone, three gnomes staring at it. The trampoline below is dead with snow. `hit()` it (or call `play` when somebody lands on it) and the snow flies off; from then `bounce` returns `{ at, r, v: 17.5 }`, which at gravity 28 lifts about 5.5 m. Worked out, not simulated in the game.
- **The light idea.** One lamp behind the frozen washing; the shadows are baked with a cut-out test (`block` on a lamp), so they stay when a garment falls.
- A hit snaps a garment off the line, it lands and stands stiff; a second hit shatters it. The shed opens when hit; inside is loot.
- Solids change here too: the shed door goes.

## THE SCHOOL YARD
- **The war left standing.** Two breakable forts, two ranks of bucket-helmet snowmen (red and green scarves; first hit takes the head, second the rest). Mouths: 12 m street south, 6 m gate west, both open.
- **The find.** The seesaw is loaded. `hit()` near `spots.seesaw` (or call `play` when somebody lands there): the great snowball flies into the bell, the porch sheds its snow and a present, the clock goes from five to twelve to twelve. Shooting the bell does the same without the ball.
- **The light idea.** The clock face lights the battlefield.
- Sounds to use: `pu_bell_1..3` for the bell (a small bell, not listened to), `br_snow_*` for forts and snowmen.

## THE OVERDONE GARAGE
- **The find.** The garage door is on the same fuse as every light in the yard. Follow the fat cables to the giant plug right of the garage and hit it: the yard goes black, the door folds up under the ceiling, and the way leads out the back. Hit the plug again: lights on, door down.
- **The light idea.** Too much light, then none: only two windows burn, until the garage lamp spills out over the drive.
- **For the game.** `hit()` within 1.3 m of the plug (it lies on the snow once pulled) toggles it; `open` says whether the way is free. The door's solid leaves at 70 % open and is back the moment the plug goes in: whoever stands in the doorway then must be pushed out by the game. A hit on the closed door rattles it.
- Mouths: 12 m street south, 6 m through the garage north (`shut: true`), 6 m side lane east. Height: boxes beside the porch, then the porch roof (3.5 m). Worked out, not jumped.
- Sounds to use from `audio/`: `el_spark_1..2` for the plug, `mech_servo_1..3` for the door, `metal_clang_*` when it lands. Not listened to, not wired.

## Shared, in `_lib/`
- `sub.js`: the builder and ONE material over `sheet.webp` (32 painted layers in one array texture, packed by `pack.py`). Lamps are baked per vertex in three dials: lamps, gap, mint. A piece can recolour the third with `spill` / `spillC` (the garage does). Glow below -.75 also darkens when the mint dial is off.
- `parts.js`: `house()` (front, windows, door, porch all options, so fronts swap in one call), fir, bare, fence, heap, shrub, mailbox, bin, lantern, bulbs, woodpile, kennel.
- `live.js`: `Blocks` + `blockWall` (walls that knock apart and update `solids`), snow chunks, snowfall, smoke, `solidRect`.
- `node pieces/suburbs/_lib/look.mjs dead-end out.jpg front,game,fort [MOVE@1,2,3] [--time DAY] [--q LOW]`: pictures from INSIDE the place, about 5 s. `game` views copy the follow camera. It also floods the floor from the first mouth and lists spots nobody can walk to.

## Choices, dropped
- 2 of 4 paid pictures used (surfaces, house cards).
- No real lights: all baked, so it costs the game none. Real shadows still come from the game's sun.
- Dropped: a counterweight on the green gable (nobody would look up there), mirrored paper (made faces).

## Weak
- Bulbs are visibly faceted up close; smoke is lumpy. The wagon does not react to hits beyond a snow puff.

- The garage yard fences are planks on the inside only, so from outside you see bare rails.

## Handover
All four places of the brief are done: `suburbs-dead-end`, `suburbs-back-gardens`, `suburbs-school-yard`, `suburbs-garage`. Nothing was checked on a phone or inside the game, and no jump was simulated. Next would be: put one in the game, play a fight in it, and fix what that shows.
