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
**The rule: the BLOWER comes to footsteps.** A runaway snow blower lives under the snow (`back-gardens/blower.js`). Handles and chute stick out like horns and a snout, a bow wave runs ahead of it. It goes to the last footstep (or shot in the snow) it heard within 11 m. Stand still and it searches, then goes back to its round. A short run at a fence turns it back; a long one takes it through, and the boards jam it for 7 s.
- **Quiet:** hit the frozen trampoline, get thrown up to the treehouse, turn the red reel: tin cans rattle in the first garden, the blower charges them through the fence and jams. If it was too close to the fence it only turns back: rattle again. **Loud:** make it bite (0.42 s of warning) and shoot it while it is up: 6 points, a jammed one takes double. Dead, it falls over and spits out a present; the broken fence stays a short cut.
- **Up there:** a present, the reel, and a rope that hauls the slide cable tight: a slide over all three gardens to the south mouth, which it cannot hear.
- **For the game:** `tick(dt, bodies)`, bodies `[{ x, y, z, v, kg }]`; without bodies it only makes its rounds. `onEvent = e => ...`: hear, warn { x, z, r, t }, bite { x, z, r, dmg, up, dir }, smash, jam { t }, clang, dead, cans, cable. The piece moves nobody: throw the player on `bite`, carry them along `zip` (`{ from, to, len, v, at(t) }`, null while slack). `gift` = [x, z] once it lies there. `blower` = { x, z, st, hp }. `noise(x, z, loud)` for anything else that should call it. `bounce` for the trampoline: `{ at, r, v: 17.5 }`, about 5.5 m at gravity 28.
- **Solids change:** fence panels go when it breaks through (each is its own box), the shed door goes when hit. The blower itself is not in `solids`; treat it as a moving one of 0.8 m when `st` is bite, jam or dead.
- **The light idea.** One lamp behind the frozen washing; its shadows are baked with a cut-out test. A hit snaps a garment off, it lands and stands stiff; a second shatters it.
- Sounds to use from `audio/`: `mech_servo_*` for the chute, `br_wood_*` for the fence, `metal_clang_*` for hits and the fall, `br_snow_*` for the bite. An engine loop was not looked for.
- Tested headless with made-up walkers, 5 minutes of random walking: stays inside, never gets lost. Not played.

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

- **Light on characters**, the same call as the interiors: `const undo = piece.light(model)` when somebody walks in, `undo()` when they leave. No scene light: their own materials learn the place's eight strongest lamps (they go out with the garage's plug), a warm fill from the camera's side and a cool rim. One shader build per material the first time: do it at load or behind a fade. `actorLight(root, M, lamps)` in `live.js`. The showroom does not call it: it gives Santa a light of its own.
- `chunks()` bursts are inked shards plus flat drawn powder; `bulbs(..., { round: true })` for strings near the camera.

## Choices, dropped
- 2 of 4 paid pictures used (surfaces, house cards).
- No real lights: all baked, so it costs the game none. Real shadows still come from the game's sun.
- Dropped: a counterweight on the green gable (nobody would look up there), mirrored paper (made faces).

## Weak
- Smoke is lumpy. The dead end is about 4,500 triangles over the 120k budget at HIGH. The wagon does not react to hits beyond a snow puff.

- The garage yard fences are planks on the inside only, so from outside you see bare rails.

## Handover
All four places of the brief are done: `suburbs-dead-end`, `suburbs-back-gardens`, `suburbs-school-yard`, `suburbs-garage`. Nothing was checked on a phone or inside the game, and no jump was simulated. Next would be: put one in the game, play a fight in it, and fix what that shows.
