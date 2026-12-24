# THE NICE BASE: modules that lock together

In `pieces/base_nice/<id>/`, seen in the showroom as `base-nice-<id>`. The bar is the left half of `images/style/sides.webp`: warm timber, brass gears, quilts, amber lanterns; round, upright, busy.
Shared numbers with the naughty base: **6 m grid, wall and deck height 3 m, gate cell 6 m wide.** A wall runs along x, the enemy is at +z; it is 2 m deep (z -1.1 to +.9). The deck at 3 m runs on from cell to cell, through the gate house too.

| id | cells | triangles HIGH (LOW is half) | draws | moves |
|---|---|---|---|---|
| base-nice-gate | 1 | 18.3k | 6 | OPEN (toggles), NICE, NOBODY, NAUGHTY, JAM, BREAK, MEND |
| base-nice-beacon | 1 | 12.5k | 6 | UNFOLD, FOLD, HURT, TOPPLE, MEND |
| base-nice-wall (wip) | 1 | 3.6k | 2 | |
| base-nice-outpost (wip) | 3 x 2 | 37k | 15 | the gate's |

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

## The kit (`_nice/nice.js`)
Built on Old Town's `town.js` (same sheet, same baked light). `quilt` puffed diamonds, `flake` a snowflake of boards (`band` cuts a slice out of it), `tower`, `wallCell`, `lantern`, the gears. `uAmber` and `uTone` of a look are the colour of all its lamps and lamp panes.

Not checked on a phone or in the game. Next: the wrapping line, the sleigh pad, then walls, corner, stairs, bridge, watch tower, barricades and bell, then the outpost.
