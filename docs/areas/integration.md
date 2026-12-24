# PIECES IN THE LIVE GAME

## OUR WORLD (read first)
The game starts on LAYOUT's suburb street, and that street is the world (`src/12paa_home.js`). The old city is not built, loaded or simulated (`HOMEW` in 00_core, default ON). `?city=1` still opens it, for developers only, until its code is deleted.
- **A spot in the world: `WORLDSPOT(id, { r })`** gives `{ x, y, z, yaw, r }` or null, on clear snow, street trees removed. Ids and numbers: table `HOMESPOTS` (arch, sleigh, fire, cutter, house1-3, chim1-3, camp1-3, free1-6). Never write old-city coordinates.
- **Which piece is he in: `plcHere()`**: the place behind the arch, else the street. Use it instead of `PLC.cur` unless you mean only places.
- Outside the street the land is `hmLand(x, z)`, a snow mesh that follows him.
- **What a frame costs: `node tools/perf.mjs`** (`--top` lists the dearest functions). It measures only our script, drawing off. Compare builds with it; it says nothing about fps on a phone. `bash tools/check.sh --boot` runs it with a limit (24 ms, 200 draws, 230k triangles; build 228: 41 ms, 249 to 265 draws, 319 to 329k). `NOPERF=1` leaves it out.
- On the phone itself: `index.html?speedtest=1` (docs/areas/speedtest.md).

### Handover, Dec 24 (session closed, the game is paused)
Everything of mine is in the live game, nothing is half done. Nothing was checked on a phone.
**Where things are:** the world: `src/12paa_home.js` (`HOMEW`; `?city=1` = the old city; `WORLDSPOT`, `plcHere()`). Shaders: `src/10_update.js` `KINDS` (one material on two kinds of mesh), `src/12h_pool.js` `LATEW` (shaders of the snowball and the sack's ice, just after the start). Switches to compare: localStorage `santa.kinds` = 0, `santa.latewarm` = 0. Tools: `bash tools/check.sh --boot` (starts, a house breaks, all of Santa's clips, texture memory, cost of a frame with a limit), `node tools/perf.mjs`, `HEAP=1 node pieces/vehicles/_tools/worst_frames.mjs 40 fight,flight` (slow frames and who makes rubbish; it now plays in the real street).
**Speed on this test computer**, our script per drawn frame, standing / running: 228 = 41 / 42 ms, 346 = 48 / 46, 384 = 15 / 16, now 14 / 14. Draws 96 to 102 (228: 249 to 265), triangles 133 to 137 thousand (228: 319 to 329).
**The phone's fall from 31 to 8 fps while standing still (build 354 to 357) is not explained.** On builds 356 and 358, for three minutes of standing still, these did NOT grow: script time, draws, triangles, uploads, buffers, textures, shaders, canvas size, timers, page changes. On 356 also sound nodes, and its GPU work is less than 228's. So it needs the phone: heat, memory pressure of the page, or shader building there.
**What I would do first:** one minute standing still on the phone, fps at the start and at the end, then `index.html?speedtest=1` and its screenshot. If it still falls, the same with a cooled phone.
Open after that, in this order:
1. Slow frames that are left (measured before the last merge): chimney houses built during play (25 to 60 ms), an enemy piece made in play (25 to 45), the shadow shader of the chimney house, a 1024 picture made smaller to 512 at its first drawing (35 to 48 in the software renderer; the mesh is called `body`, whose it is was not found).
2. Rubbish: about 31 (flight) to 43 MB (fight) a second, also before the last merge. The old avenues under his feet were 5 of that and are out since. The biggest that is left is three's own animation mixer.
3. About 26 draws a frame go to effect pools with nothing in them (LAYOUT's count): count = 0 or visible = false.
4. Clean-out: the old city's code behind `?city=1` (01_world buildLevel and chunks, 12n's old houses, the hub, the floor and wall in 00c), the warp grid in 03b (keep warpHit, warpBlast, warpSlam, warpMelee, wsWake as empty hooks), and Cyanide's look in the STD list of index.html (hudtint, centipede, STORM, cube float, SABER, voices). 03c (accent paint) and 03d (faction colours) still run over new enemies: Cyanide's look too.
5. Areas that come and go for LAYOUT's ring (their proposal: `A.bounds`, no camera grid when `A.areas`, ctx.rest during play).
6. Two games in one room in the new world: `tools/coop_mp.mjs` still walks to old-city places. In the old city these worked: seeing each other, a house breaking the same, pick-up and throw, the sack's trampoline, sleigh with a rider. Not tested: enemies, chimney houses.
7. The eight gun crates stand behind him at x -155 to -164: 05s_hud stretches LOAD.start's places round the old start. Whether they belong in the street is not decided.
8. `Build.box()` in pieces/_kit/kit.js: with bevel 0 use a plain box (12 triangles instead of 28). Look at pieces that use `fit`.
Known gap: coming back from a place behind the arch starts THE ROUND again.

How a piece from `pieces/` gets into `src/`. Two parts do it: `src/12p_pieces.js` (loader, enemies) and `src/12pa_places.js` (places). Both load after `12o_shake`. Bring your own piece as your own new part after these two, or as one row in a table here.

## The loader: `PCS`
`const X = await PCS.make('toy-driller')` imports the piece on demand and gives `{ id, api, root, S, dispose }`.
- `api` is what your `make(ctx)` returned. You add `X.root` to `scene` yourself, call `X.api.tick(dt)` yourself, and `X.dispose()` takes it out again.
- `ctx.quality` is LOW on a phone, HIGH otherwise (`localStorage santa.pcq` overrides it: LOW / HIGH). Keep LOW honest: nobody has measured these on a phone yet.
- **Light**: the game's own materials are lit by its shared light. `PCS.lit(root)` puts that on every standard material of the piece (the loader does it for you). A piece with `ownLight: true` is instead turned down to `dim` (your number, default .88), because the game's glow pass adds to it. Never add a light to the scene: it recompiles every material in the game.
- Nothing is fetched until it is needed. Make bodies a few seconds before they are seen, and keep a small pool: the first one of a kind costs a build (driller 44 ms, market 0.8 s on this test computer).
- Errors go through `pcErr(where, e)`: one line in the console, the game goes on. `JAX.pieces.PIECES.err` counts them.

## An enemy (pattern: the tin driller)
`pcEnemy(X, kind, x, z, { hp, r, h, cy })` puts a stand-in in `golems`, so aim, bullets, melee, blasts and the radar find it with no change of theirs. The stand-in carries `G.piece` (your id), `G.X`, `G.ai`. The normal golem brain skips anything with `G.piece`; yours runs in your own tick.
- A body that walks inside its own root (`drive(x, z, yaw)`) must have its bounds moved with it (`G.balls`), or it is invisible.
- Moving: `pcMove(G, dx, dz)` stops at walls. Hitting the player: `pcStrike(...)`.
- Damage: `hurtGolem` is wrapped, a piece enemy goes to its own handler (`drillHurt`), which asks the piece what was hit (`api.hit(point, dir, power)` returns the part, the key in its back counts three times).
- **Co-op**: the owner's snapshot carries the kind as `p:<piece id>` and one state number (`pcNetOut`); the other phone makes a mirror (`pcMirror`) and plays the same state (`pcNetIn`). A mirror never thinks, but it does hurt the player of its own phone.
- Off in versus, matches, sandbox and on planets.

## A place: one row in `PLACES` (`src/12pa_places.js`)
One archway (`kit-archway`) stands on clear ground near the start. Step through it, choose from the pictures, and you are there. The place is built behind the veil in a pocket high over the street (each has its own height), so the city needs no free lot, and it is thrown away 20 s after you leave or as soon as you choose another one.

`{ id, g: 'OLD TOWN', name, sub: 'the hint', done: 'said when it is solved', foes: 2, strict: 1, spawn: [x, y, z], ask: (A, [x, y, z]) => true, after: 2 }`. Only `id`, `g`, `name`, `sub`, `done` are needed. The rest comes from the piece:

| The piece says | The game does |
|---|---|
| `solids` (live: `gone`, added, removed, `v`) | boxes in `STATIC`, same list every frame; a box with `v` carries and pushes him |
| `height(x, z, y)` | the ground, also for enemies; without it the ground is flat at 0 |
| `movers` | he rides on them |
| `spots.players` / `spots.player` / a spot named `spawn` | where he starts |
| `mouths` | the ways out (not those with `shut`, `opens`, or a window, a wall, a chimney). A solid with id `gate` in front moves the line inwards |
| `tick(dt, bodies)`, `see(list)`, `walk(x, z, speed, dt)` | called every frame; the first body is the player here, then the others, then drillers |
| `hit(point, dir, power)`, `blast(x, z, r, power)` | a shot or a blow meets the first thing DRAWN along its line, as a tap in the showroom |
| `use` with `state().on` as a list | touched or shot = `play(id)`, counted aloud |
| `take()` / `gift` / `spots.presents` with `open` / `spots.deliver` | the present: walk up to it. `ask` in the row replaces this. `dim` in the row (default .88) turns a place down that is too bright in the game |
| `onEvent({ type, x, z, r, dmg })` | bite, stab, crash, toss, splash hurt and throw him; launch throws him |
| `bounce()`, `zip()` | the trampoline, the cable |
| `light(model)` | on when he comes, its `undo` when he leaves |

- `strict`: for pieces whose `hit()` answers any stray shot. A shot then only counts near a `use` point or on a solid with an id.
- Co-op: switches, hits and blasts are sent to whoever is in the same place, and replayed for somebody who comes later (`plcTell`, `plcNet`). What runs by itself (a tram's position, a lift between two chairs) can differ a little between two phones.
- Watch out: the game's `clamp(x, a, b)` needs all three numbers, the kit's does not.
- Not in the list: `int-living`, `int-chimney` (INTERIORS brings them through the chimney).

## Options
Perf menu, ENEMIES & BOTS: TIN DRILLERS (`santa.pcDriller`), PLACES (`santa.pcPlaces`). Default ON.

## Lessons from the snowman (`04e_newsnow.js`, ENEMIES)
- Pale snow burns to flat white under the self-light: dim the snow swatch (.56), and tag the root `slTag(root, 'prop')` or a skinned body counts as a hero.
- Guard `getBoneMatrix` in your shader with `#ifdef USE_SKINNING`: the game may compile a material once without bones.
- An enemy can vanish without dying: sweep your own list each frame and dispose bodies whose owner is gone.
- One shared `puffs()` cloud for a crowd, its root in the scene, ticked once a frame.

## Testing
`bash tools/check.sh`, then `--boot`. In a console: `JAX.pieces.pair(x, z)` two drillers, `JAX.pieces.go('hill-pond')` into a place, `JAX.pieces.use(0)` its first switch, `JAX.pieces.out()` back, `JAX.pieces.menu(true)` the list.

## Who has what
Houses: `12nb_newhouses.js` (HOUSES), x -24..24, z -2..-75 from the spawn. Snowman: `04e_newsnow.js` (ENEMIES BIG). Weapons: WEAPONS NICE.

### Building a place without a freeze (build 237)
- `make(ctx)` awaits `ctx.rest?.()` between its steps; in the game that gives a frame back once 7 ms are used, elsewhere it is nothing. New places: put `await ctx.rest?.();` on its own line between big steps, and split one long line of several `mesh()` calls.
- Longest single step on a desktop: 145 ms (attic), 90 to 125 ms market and kitchen, under 95 ms the rest (before: 55 to 450 ms in one go). Expect several times that on a phone; the veil's snow runs on the compositor meanwhile.
- Behind the veil each mesh is drawn once, four a frame, at most `PLC.warm` s, so shaders and textures are ready before he looks round. `PLC.ms / gap / warmed` hold the numbers.
- `foes` in a row = a pair of drillers, `snow` = that many snowmen, one every `PLC.snowT` s. A way out counts only when he walks out himself.
- Round every place lies one mesh (`plcField`, table `PFLD`): rolling snow, firs, a few lit cottages; about 8,500 triangles, one draw, seeded by the id.

## MEMORY: THE RULE FOR EVERYBODY (Dec 24)
An iPhone kills a tab that holds too many pictures. Goal on phones (LOW): **under 120 MB** of textures in play. `bash tools/check.sh --boot` prints the number and warns above it; `JAX.mem(20)` lists the biggest.
- **One sheet per area, shared.** On LOW load it at 256 px a tile or less. A 1024 px picture = 5.3 MB, 512 = 1.3 MB, 256 = 0.3 MB; a sheet of 32 layers at 256 = 10.7 MB.
- Load when needed (`PCS.make`, on entering), not at the start. `dispose()` frees what only you use.
- A render target is never freed for you: `dispose()` it. `fromScene(...)` for light: `{ size: 64 }` is enough on a phone.
- Plain pictures (image, canvas, bitmap) nobody has drawn for 15 s are let go by `src/12pb_texkeep.js` once the total is over 100 MB, longest unused first (behind the loading veil already after 2.5 s and over 88 MB, in play over 110 MB after 4 s), and come back by themselves when drawn. Keep the image readable (do not close or empty it), or set `texture.userData.keep = true`. Layer sheets are let go only if a place loaded them and he has left it.

| measured on LOW, same spot (test computer) | before | after |
|---|---|---|
| street, first moment of play | 155.8 MB | 141 MB |
| street after 25 s | 155 MB | 100 MB |
| highest moment: loading, street, explosions, 4 places, back to the menu | 155 to 178 MB | 115 MB |
| inside places | 167 to 178 MB | 101 to 117 MB |

About 10 MB of the first line is the counter itself: it counted smaller levels for targets that have none. The rest is really freed: the first sky light nobody released (6 MB), the title's studio light at 64 px, the menu's plates, sheets of effects not in use.
Still big and always there: `house_gc` layers 9 MB (12n), new houses 8 + 6.7 MB, sky cube 6 to 8 MB, sky light 6 MB.

## Two games talking to each other (Dec 24)
`node tools/places_mp.mjs [folder]` (about 8 minutes) starts two games in one room through a relay inside the test. PASS on build 292: they see each other in the street and in a place; two drillers stand in the same spot in both games; somebody who comes later gets the switches already pressed; switches from both add up and the place is solved in both; one leaves, the other stays; no errors. Not covered: the real server, a bad connection, phones.
