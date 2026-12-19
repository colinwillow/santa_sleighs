# FRACTURE HOUSES (lane G)

Real-geometry houses that blow apart, from Cyanide (`colinwillow/jax`): the code is its newest (`src/12n_fracture.js` at head: pass 2-4 bug
fixes + CRUMBLE collapse), the LOOK is its slice 1 (build 2128, commit 3de3f88): the clapboard colonial (red door, green shutters, brick
chimney), the hip-roof bungalow, the brick townhouse. No neon strips, no signs, no city set. Warm lit windows stay.

## Play it
SANDBOXES > FRACTURE HOUSES (`?sb=fracture&go=1`). Gatling, milk jugs, the sleigh's bombs, melee, the slam and the slide tackle all break them.
Top-left HUD: bodies / debris / chunks / draws / tris / frame ms / physics ms + RESET. Perf MISC: FRACTURE LEVEL / caps / lifetime / PHYSICS / COLLAPSE.

## Files
| file | what |
|---|---|
| `src/12n_fracture.js` | the runtime (one shader, chunk poses in a float texture, support graph, Rapier + the light solver, CRUMBLE) + the hooks at its end |
| `tools/fracture/houses.py` | the offline fracture (plain `python3`, no Blender needed): the houses as convex parts, Voronoi at two levels, the json |
| `tools/fracture/build.sh` | houses.py + Draco (`GT=.../gltf-transform`, or npx) -> `models/fracture/house_{a,b,c}.{glb,json}` |
| `tools/frxshot.mjs` | headless frames + numbers per house (`--rapier=DIR` serves rapier3d-compat 0.21 locally when jsDelivr is blocked) |

## Hooks (how the rest of the game reaches it)
Only in `?sb=fracture` (off the sandbox nothing is wrapped). 12n WRAPS lane A's functions instead of adding lines to them:
`explode` -> frxBlast (rockets, grenades, MILK JUGS, the SLEIGH's bombs + crash, barrels), `bulletHit` -> frxShot (the GATLING's rounds, every gun),
`slamImpact` / `slideTackle` -> frxImpact, `solidAt` / `laserTouch` / `wSolid` -> frxAt (standing chunks stop rockets, jugs, rays), `update` -> frxTick.
Three one-line hooks in lane A's files: the melee sweep (`09_combat` melSweep), the city lot skip (`01_world` updateChunks), the SANDBOXES row (`10_update`).

## Surfaces (atlas layers, drawn at load in 12n frxAtlas)
0 siding (tinted per house) · 1 shingles · 2 brick · 3 paint · 4 broken plaster · 5 wood · 6 trim · 7 glass · 8 panelled door · 9 concrete ·
10 broken brick · 11 floor boards · 12 a warm lit window (emissive) · 13 SNOW · 14 ICE · 15 fir NEEDLES ·
16-26 lane C's GINGERBREAD tiles, read at load from `textures/gingerbread/ginger_atlas_1k.webp` (cookie, iced panel, snowflake, crumb, chocolate
shingles, icing drape, candy stripe, peppermint, gumdrop (greyed + tinted), cookie stone, frosted window (glows)). 27 layers x 320 px = 14 MB.

## Winter (push b)
Real geometry, each a WEAK part (held by what it lies on, never holding): a snow layer on every roof slab (porch roofs too), snow on every
sill, chimney top, the townhouse's flat roof + parapet caps; icicles along every eave; a wreath (fir + a red bow) on each front door.
In houses.py: `add_snow_poly` / `add_snow_top` / `add_icicles` / `add_wreath` / `winter_caps`. `python3 tools/fracture/houses.py --summer` builds them bare.
Frames: `images/feedback/frx_winter_*.jpg`.

## The gingerbread cottage (push c, `house_g`)
The same tool, lane C's tiles: cookie walls (crumb where they break), a front gable over the door with a peppermint, chocolate shingles under
snow, icing drips under the eaves (the icicles in icing), an icing drape round the top, candy-cane corners, frosted glowing windows, iced /
snowflake plaques, a chocolate door with a wreath, gumdrops along the ridge and the path, cookie-stone footing + steps, a candy-stripe
CHIMNEY on an attic floor. Standing to the right of the townhouse in `?sb=fracture`. Its colours are white (lane C's tiles are true colour).
Later: lane F's chimney house could be this one (down the chimney AND blow it apart) -- ask the producer first. Frame: `images/feedback/frx_gingerbread.jpg`.

## In the city (push d)
The MAIN game (no `?sb`), perf MISC: FRACTURE HOUSES IN THE CITY (on by default, `santa.frxcity`, reload). Cyanide's CITY_GRID 2b rule:
a lot holds a BLOCK building OR a pre-fractured house. Here a lot = one generated superstructure PLAN (02 `megaEmit`): a city block's
quadrant round its plaza (13 m apart) or a chunk's satellite. 12n wraps `megaEmit` OUTERMOST (after lane E's safe-house recorder, so a house
lot is never a safe house). Past 105 m from the start, 40 % of the plain plans (seeded by position: every phone picks the same lots) roll a house,
of a seeded type (colonial / bungalow / townhouse / gingerbread) and siding tint, centred on the plan. Kept as BLOCKS: the styled town / ruin /
works plans (8 m slots), a plan a sky-bridge enters, any lot while the types are still loading, and past the cap (4 live on a phone, 8 desktop).
A house is freed once you are 106 m away (its chunk has unloaded by then) and comes back whole with the chunk.
The types load 2.5 s after boot (4 glb + json, ~4.3 MB), the atlas is 256 px on a phone (9 MB).

Headless (`node tools/frxcity.mjs`, iPhone 13 emulation, swiftshader): a walk out of town placed 12 houses (some blocks turn into 2-4 houses =
a little street), all freed behind; in view of one house the frame is 234 draws / 354k tris (the city's own load); one blast: ~300 draws /
450k tris, physics 3.7 ms, back to 3.4 ms as it settles. The frame ms there is the software renderer, not a phone.
FACING THE ROAD (b194): each house is turned in quarter turns so its front faces out of its chunk, toward the streets round the block (the axis it
sits further out on; a tie is seeded). The type's json is turned once per turn and cached (`frxYawJ`: centres, boxes, collision, small pieces,
hulls), so every box test stays world-axis-aligned; the shader keeps the type's geometry and each written pose gets the turn folded in (`H.yq`).
Frame: `images/feedback/frx_facing.jpg` (the colonial at 0 / 90 / 180 / 270, and one turned 90 deg being blown open).
Not yet: saved damage, the townhouse / bungalow on a slope (the city is flat).

## Multiplayer (b203)
- THE SAME HOUSES on every phone, whatever way each player walked: a seeded 20 % of CHUNKS are RESIDENTIAL, and in one a seeded 75 % of its plain
  lots are houses (a little street). No live-count rule decides it (the old 4-house cap did, per phone); `FRXCITY.max` (10 phone / 14) is only a
  safety net that warns if it ever binds. Still per phone: a lot built before the types finished loading stays a block.
- THE SAME DAMAGE: every impact that hits a house (a blast, melee / slam / slide, a round) is queued in world coordinates and sent as one `fr`
  event every .1 s (`netEv`, received by wrapping `netEvent3`); the other phones apply the same impacts, so the same chunks break, stand and fall
  (the support graph is deterministic); each phone flies its own pieces. netBoom's replayed explode no longer touches the houses (the `fr` event
  carries the blast). Two-client headless test `tools/frx_mp.mjs`: A shoots / blasts / punches three houses, B ends with 9 / 318 / 23 big
  chunks broken where A has 11 / 318 / 23.
- Not yet: a phone that joins late sees the houses whole.

## Snowy streets (b213)
A YARD in front of every house (sandbox and city), from the same tool (`yard_1` / `yard_2`, ~145 big chunks, 0.25 MB each), placed on the
house's front line and turned with it, freed with it, breakable and synced like the houses: a white picket fence (snow on its rails and posts)
with a gap for the path, a mailbox (red flag), a front-yard snowman (hat, carrot, coal, stick arms), the ploughed snowbank along the curb in
lumpy segments, a ploughed pile, a lit iron lamp post, a parked car (red / blue) snowed in on the street (a fat roof cap, drift against its
side, lit head / tail lights), the lawns under snow. Frame: `images/feedback/frx_yards.jpg` (left: before the pile moved off the lamp;
right: a yard blown up).

## Christmas lights (b214)
Lane C's `window.XLIGHTS` (12zx) on every fracture house's eaves: the tool records each roof's eave line (just under the slab's lip; the
townhouse's along its front cornice) in the json `eaves`, turned with the house; 12n cuts each eave into one string per roof chunk it runs
along, so when that chunk breaks or falls its string dies with a spit of warm sparks (chunk states sync online, so the lights do too).
Scheme seeded per house (the gingerbread cottage: candy). `H.xlKey` ('frx:' + its lot) is the house's key for `XLIGHTS.setState`.
Frame: `images/feedback/frx_lights.jpg` (lit; the porch roof blown off, its strings dead).

## The winter street at the start (b216)
The producer, from Colin's phone: he only ever saw block houses. Now in the MAIN game the open strip SOUTH of the spawn (`SLICE.spawn`, behind
where he lands) is a residential street on the existing neon road: `FRXSTREET.lots`, 3 lots a side, 16 m off the road's middle, houses + their
yards facing the street, never freed. A lot slides up to 9 m along the street to clear ground; one that still finds a block building / box in its
footprint tries a smaller house, then stays the block (CITY_GRID 2b). Placed on the first frame of play (the start's
chunks are in), the player turned once to look down it. The house types load 0.3 s after boot.
Lights (b217, festive): the eaves AND the rakes / hips (every low or sloped edge of each roof slab, a shared hip once; denser bulbs, .2 m), a scalloped
swag under each porch beam (json 'porch'), a frame round EVERY window (json 'wins'); each dies with its own chunks; candy colours on the gingerbread.
A street lot that won't take its house tries the smaller ones (the cottage, the townhouse): today all six lots are houses.
Numbers (headless, iPhone 13 emulation, the street view from the spawn): 292 draws / 421k tris with the street + lights (b217), 274 / 388k without (the houses
replace what stood there); the frame ms there is the software renderer, not a phone.
Frames: `images/feedback/frx_street_spawn.jpg` (looking down the street from the spawn), `frx_street_spawnview.jpg` (the player's own first view:
the arrival ring platform's blocks round him hide it until he steps off; that platform is lane A's).

## The chimney house (b216, with lane F)
The street's middle-right house is `house_gc`: the gingerbread cottage built WITHOUT a chimney (houses.py `house_g(chim=False)`; its json `chim`
holds the chimney's spot). Lane F's soft chimney, squeeze, star and pocket room go there, read from `window.FRXCHIM`:
`{ ready, top: [x, y, z] (the mouth's centre at the rim), base (y where it meets the roof), w: [x, z] (its section), yaw (quarter turns),
roofSpot: [x, y, z] (on the roof by it), ridge: [x, y, z], H, broken (a roof / ceiling chunk under it gone), gen (+1 each placing), key: 'chimhouse' }`.
Its XLIGHTS house key is 'chimhouse'. Never freed; `ready` goes false if it ever is.

## Next (the brief)
Later: furniture inside, snowy streets; the gingerbread house as lane F's chimney house (ask the producer first).
