# THE NICE BASE: modules that lock together

In `pieces/base_nice/<id>/`, seen in the showroom as `base-nice-<id>`. The bar is the left half of `images/style/sides.webp`: warm timber, brass gears, quilts, amber lanterns; round, upright, busy.
Shared numbers with the naughty base: **6 m grid, wall and deck height 3 m, gate cell 6 m wide.** A wall runs along x, the enemy is at +z; it is 2 m deep (z -1.1 to +.9). The deck at 3 m runs on from cell to cell, through the gate house too.

| id | cells | triangles HIGH, alone | moves |
|---|---|---|---|
| base-nice-gate | 1 | 13.8k | OPEN (toggles), NICE, NOBODY, NAUGHTY, JAM, BREAK, MEND |
| base-nice-beacon | 1 | 11.4k | UNFOLD, FOLD, HURT, TOPPLE, MEND, owner |
| base-nice-line | 1 | 15.5k | FEED, JAM, owner |
| base-nice-pad | 1 | about 15k | LIFT, LAND, REPAIR, BREAK IT, owner |
| base-nice-wall / corner / stairs / bridge | 1 each | 4k to 6k | owner |
| base-nice-tower | 1 | 8k | ALARM, owner |
| base-nice-barricade | 5.4 m | 8k | UNROLL, KNOCK DOWN, MEND, owner |
| **base-nice-outpost** | 5 x 5 | **116k to 122k drawn, 38 to 44 draws** | ALARM, STAND DOWN, LAND A SLEIGH, STAR FALLS, STAR UP, owner |

## 1. The gate
- Clear opening 4.2 x 2.7 m. The door is three slabs that together carry one snowflake. The lowest slab hangs on two toothed racks; it picks up the second on its way, then the third. 1.7 s up, 1 s down with a thud.
- The gears really mesh (`gearGeo`, `mesh2`, `between` in `_nice/nice.js`): racks, two pinions, a great gear, one idler so both sides pull the same way.
- **A trade in a fight.** Shut: the deck above it is open, you can shoot down. Open: the slabs stand on the deck as cover, and the rack tips with their pennants rise over the roof, so everybody sees that the gate is open.
- The crank is inside, on the right tower (`use` id 'crank', `open(true / false)`). A hit in the gears while they turn jams them; another blow on the crank frees them. The door holds ten hits of power 1, then falls outward.
- The lantern on the roof turns its drum to a star (NICE, amber) or a grin (NAUGHTY, mint), between the two for NOBODY; every lamp of the gate follows. `owner('NICE' | 'NOBODY' | 'NAUGHTY')`.
- `solids` with id 'door' move and are `gone` when broken. Sounds to use: `mech_lever`, `metal_ping`, `pad_latch`.
## 2. The star beacon
- A crate of 1.9 m; the first hit (or `UNFOLD`) opens it. 3.4 s: lid under the walls, walls out as feet, struts, three tubes out of the fourth, rod, five points like a hand of cards. Folds back the same way. Nothing is scaled; every part sits in the crate at its true size.
- 100 hp, a hit of power 1 takes 10. It leans, dims, and flickers below 45. At 0 it falls the way it was hit, the star breaks off. The fallen tower is a box of cover (`solids` id 'fallen').
- `make({ open: true })` starts it standing.

## 3. The wrapping line
- Boxes in, wrapped presents out. A hit jams it, three free it. NAUGHTY runs it backwards, NOBODY stops it.
## 4. The sleigh pad
- Deck at 0.46 m or 3 m (2.9 s on scissor legs, at most 1.5 m/s). Up, it is wall deck; down, a gap 5 m wide. The arm hammers loose boards down one after another; under NAUGHTY it knocks them loose.
## 5. The still cells, the tower, the barricade
- Wall, corner, stairs, bridge are functions in `_nice/nice.js` (`wallCell(t, lights, solids, opts)` ...), so a place merges them. Outside is +z, a corner is outside at +z and +x. Walls have quilts and a lantern on both sides. Stairs: six steps of 0.5 m.
- Watch tower: deck 3 m, crate 3.95 m, upper deck 5.2 m. `on('alarm', fn)` = the blow, `on('bell', fn)` = every strike of the clapper (sound).
- Barricade: eight stiff pads on hinges in a square spiral, 1.15 m to 5.5 m long, 1.5 s. Swallows twelve hits, flops, `MEND` stands it up.
## 6. The outpost (30 m, floor 36 m)
- Three ways in: the gate (south), the back door under the bridge (north), the sleigh pad when it is down (west). The wall walk goes all the way round when the pad is up.
- **One blow on the bell closes it**: gate drops, pad rises, both barricades unroll. A shot from the yard rings it. `close(true / false)`.
- **The star is the owner**: if it falls, all goes to NOBODY and dark. Who puts it up again owns it: the game calls `owner('NICE' | 'NAUGHTY')` on the outpost, it reaches every module.
- `see([[x, y, z], ...])` with everybody's places keeps full modules within 8 m only. **Without that call it is 131k**, so call it now and then (the showroom's walk mode does).
- `STILL` and `LIVE` at the top of `outpost/index.js` are the plan: change a line, get another base.

## The kit (`_nice/nice.js`)
Built on Old Town's `town.js` (same sheet, same baked light). `quilt` puffed diamonds, `flake` a snowflake of boards (`band` cuts a slice out of it), `tower`, `wallCell`, `lantern`, the gears. `uAmber` and `uTone` of a look are the colour of all its lamps and lamp panes.

`Owner` = the owner signal, `Lod` = near / `far('mid')` (simple, with the ink line) / `far(true)` (simple, no line; the whole outpost 46k). The ink line always comes from the simple version.

Tests: `node pieces/oldtown/_town/shot.mjs oldtown-../base_nice/<id> out.jpg 0 "" 300x200 pieces/base_nice/<id>/test.js` (gate, beacon, line, pad, barricade, outpost).

Not checked on a phone, in the game, or by eye on LOW. No enemies have fought in it yet.

## PARKED: THE LONG NIGHT (co-op defence in the outpost, live game). Dec 24: survey and plan only, no code yet
- **Spot**: open snow at about x -24..20, z -47..-13 (height 0, no cells or boxes). Put the outpost's centre at (-2, -30), `rotation.y = PI/2`: gate east, bridge west, bell tower on the start's side (start is at (0,-69.4), about 40 m away), pad south. Leaves about 4 m north and south, 9 m east and west. Not yet seen from the ground: something that looks like a ring with pink lights at z > -12.
- Not usable: x -24..24, z -144..-71 (houses); (0,-168) and (0,37) fill up with city when you come near. Structure at x -14..8, z -58..-46. Roaming snowmen live near (-1,-29) and (5,-32): keep them out during the night.
- **Pieces**: `PCS.make('nice-outpost')`-style loader in `src/12p_pieces.js`; `plcBox` / `plcFree` in `12pa_places.js` for solids (moving ones update from `api.solids` each tick, `gone` = leave it out). Turned a quarter: swap the boxes' axes. Only when near, `far(true)` beyond.
- **Light**: `piece.light(model)` on the player (else Santa is a dark figure). String bulbs have to follow the owner (still to do in the piece).
- **Enemies**: snowmen `addGolem` with `G.eng = false` and `G.wander = 1, G.wdir, G.idle = false` set each frame to walk a way point; let go when a player is within 5 m; hit the star with `G.snow.ns.move('SHOVE')`, damage .62 s later. Walk to the star on the diagonals: its feet (0.16 high) stop them. Drillers: wrap `drillThink`, keep `DRILL.next` high during the night.
- **Co-op**: whoever `netOwner(centre)` names runs the night and streams wave, star, gates, timer through `NETX.out / in`; bell and star help go as events (`netEv`).
- Star falls: 30 s to raise it. 5 waves, 20 s pauses, hand-out at the wrapping line (`lootDrop`).
