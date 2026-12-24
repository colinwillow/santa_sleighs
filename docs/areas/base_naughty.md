# BASE, NAUGHTY: the villains' outpost, in modules

`pieces/base_naughty/<module>/`. Built with `Rig` and `Puffs` from `pieces/weapons_naughty/_lib/` (`new Rig(seed, quality, 8)` = the same painter in metres; `W.local()` and `new Puffs(n, true)` = positions inside the module, so it can stand anywhere and at any turn).
Look: one big soot-black mass per module, brown stolen wood, a few red accents; mint only where fire burns, amber only where it was stolen. Everything leans.

## Rules for every module
- One 6 m cell, floor at 0, front +z. Walls 3 m high, gates 6 m wide. All stays inside the cell at rest (loose parts may fly out).
- About 12k triangles without ink, 2 to 4 draws. Cover, a height or a way round in each. `light(model)` gives whoever stands there its lamps.
- `outpost/` holds nothing of its own: a `PLAN` list of modules on the grid; moving solids are carried over every tick.

| id | what | moves | triangles HIGH / LOW, draws | in a fight |
|---|---|---|---|---|
| base-greatstove | the heart: a belt feeds stolen presents to a mouth that chews | CHEW ROAR HURT BLOW MEND | 10.0k / 8.3k, 4 | 15 hits: gauge pipe, stack, then the lid goes up and 4 presents come out (`state.dead`). ROAR: 1.5 s of mint fire about 5 m straight ahead, warned .7 s before (mouth shuts, it shakes). Trunks on the right are steps (.52 each) to a gallery at 1.65 m |
| base-presentcage | loot under a bent street lamp on a winch | SWING LOWER CUT OPEN DRAG MEND | 9.6k / 8.2k, 3 | 3 hits on chain or winch: it drops in half a second (`state.falling`: crushes). 3 on the grounded cage: lock off, presents fall out. `tow([x, y, z])` every frame drags it by its chain on sledge runners, `tow(null)` lets go; its solid is the last in `solids` and moves along |

Sounds: see the list at the end once wired; only recorded files that exist in `audio/`.

## Tried and dropped
- The stove's big pipe back into the drum: a mug with a handle. Now a crooked stack with a rain hat.
- Additive light on the snow: turns cyan on lilac. Now painted mint with soft edges.
- A tipped sack under the cage: read as a clay pot. Now a coal bucket with mint fire, which also marks it as naughty.
