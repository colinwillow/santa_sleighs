# HOUSES (pieces/houses/)

| id | size | triangles whole | broken (blast / mid-collapse / heap) | draws | moves |
|---|---|---|---|---|---|
| `house-red` | 10 m, ridge 7.9 m | 19.4k | 54k / 60 to 90k / 87k | 1 (+1 for puffs) | BLAST LOW, BLAST ROOF, COLLAPSE, REBUILD, HIT |

Those are without the shadow pass (it draws the house a second time). The solver: 2 to 3 ms a step at the busiest, longest 12 ms, headless on a server CPU. NOT measured on a phone.
1.8 MB glb + 0.8 MB json + the shared 1.2 MB sheet. `quality: 'LOW'`: 256 px surfaces, 360 loose splinters instead of 700, fewer puffs.

## How a house is made
| file | what |
|---|---|
| `_gen/frac.py` | the library: things that break, frames, snow skins, contacts, baked light, glb + json. Geometry helpers are imported from `tools/fracture/houses.py` (unchanged) |
| `_gen/parts.py` | walls on studs, windows, boards, posts, rails, bricks, light strings, furniture |
| `_gen/<house>.py` | one house. `GT=<path>/gltf-transform python3 pieces/houses/_gen/red.py` (35 s; `RAYS=8` = 15 s draft light) |
| `_gen/sheet.py` | cuts a painted 4 x 4 sheet (`images/reference/houses/`) into 16 clean tiles |
| `_gen/shot.mjs` | big frames from chosen cameras and moments, with triangles and solver time |
| `_rt/house.js` | the runtime: look, solver, moves. A house's `index.js` is ten lines |

- **Honest pieces**: a big chunk is a real thing (a plank, a stud, a lump of brick courses, a slab of snow, an armchair), its small ones are splinters, bricks, shards. Voronoi only inside a thing.
- **Straight, then crooked**: the house is drawn upright; `H.warp` bends every vertex at the end (leans out, sagging ridge). Contacts are found before that.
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
- Pictures used: 1 of 4 (`sheet_wood`).

## Weak
A heap is one height map, so boards pass through each other in it. Flying pieces pass through walls still standing. Furniture is plain blocks.

## Next
The gingerbread mansion, then the dark house (Naughty), the crooked tower, the trailer.
