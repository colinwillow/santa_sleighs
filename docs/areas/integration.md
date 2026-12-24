# PIECES IN THE LIVE GAME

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

## A place (pattern: the Christmas market)
One row in `PLACES`. An archway (`kit-archway`) stands on clear ground near the start; walking through it closes a veil, and you are in the place, which stands 400 m above, so the city needs no free lot.
- It loads when the player is within 16 m of the arch, and is disposed 20 s after they are more than 40 m away.
- `solids` become boxes in `STATIC` while the player is inside; one whose `gone` turns true is taken out. Use only straight boxes.
- `use: [{ id, at, r }]`: touched or shot, the place gets `play(id)`. `state().on` is counted for the message, `state().wake >= 1` pays out once.
- Shots and hits on a solid with an `id` go to `hit(point, dir, power)` in the place's own coordinates.
- `light(model)` is called for the player's model on the way in, the `undo` it returns on the way out. A place without it still gets the game's light on characters.
- Watch out: the game's `clamp(x, a, b)` needs all three numbers, the kit's does not.
- `home: { at, w }`: walking past that line takes you back.
- The place is each phone's own: co-op partners see each other there, but strings, stalls and gates are not shared yet.

## Options
Perf menu, ENEMIES & BOTS: TIN DRILLERS (`santa.pcDriller`), THE CHRISTMAS MARKET (`santa.pcPlaces`). Default ON.

## Testing
`bash tools/check.sh`, then `--boot`. In a console: `JAX.pieces.pair(x, z)` two drillers, `JAX.pieces.go()` into the market, `JAX.pieces.use(0..3)` a string, `JAX.pieces.out()` back.

## Who has what
Houses: `12nb_newhouses.js` (HOUSES), x -24..24, z -2..-75 from the spawn. Snowman: `04e_newsnow.js` (ENEMIES BIG). Weapons: WEAPONS NICE.
