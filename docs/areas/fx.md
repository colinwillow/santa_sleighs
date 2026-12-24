# EFFECTS (`pieces/fx/`)

Look at them: `showroom.html?piece=fx-<name>`. The modules others import are in `pieces/fx/_fx/`. Painted look: flat steps, ragged edges, no glow discs, no flat rings, no camera shake.
Every module: made once, `tick(dt)` each frame, `dispose()` at the end. All motion comes from `dt`.

| what | module | draws HIGH / LOW | cost | one line |
|---|---|---|---|---|
| 1. SNOW UNDER FEET | `tracks.js` | 1 / 1 | up to 420 / 180 marks, 2 triangles each; the buffer is written only when a mark is made | `const snow = tracks(scene, { height }); snow.follow(santa, { kind: 'boot' }); snow.burst(pos, dir, 1); snow.tick(dt)` |
| 2. THE CHEER WAVE, THE GLOOM | `cheer.js` | 0 / 0 (it changes the materials that are there) | per pixel: 4 distances + 3 noises (LOW 2); next to nothing where cheer has won and no lamp is near | `const ch = cheer({ dark: true }).on(street); ch.light(pos); ch.gloom(pos); ch.tick(dt)` |
| bulbs that listen | `cheer.js` | 1 / 1 | about 60 triangles a bulb; written only while bulbs change | `const b = bulbs(ch, [{ at: [x, y, z], hex }], { fx: puffs() }); root.add(b.mesh)` |
| 3, 4, 5. EVERYTHING THAT FLIES | `burst.js` | 2 / 2, none while nothing flies | up to 170 / 76 bits (96 / 28 triangles each), 90 / 45 puffs (6 triangles) | `const fx = bursts(scene, { height }); fx.snow(pos, dir, 1); fx.tick(dt)` |
| 6. ICE | `ice.js` | 0 / 0 | per pixel: 3 noises, while it is cracked also 27 cells | `const ice = freezer(model, { fx }); ice.freeze(pos); ice.crack(); ice.tick(dt)` |
| 7. trails | `sky.js` | 1 / 1 | 2 ribbons: 132 / 80 triangles, rewritten each frame | `const t = trail(scene, sleigh, { points: [[-.4, 0, -1], [.4, 0, -1]] }); t.tick(dt)` |
| 7. beacon beam | `sky.js` | 1 / 1, see-through | 36 triangles | `const b = beam(tower, { reach: 16 }); b.rise(k); b.tick(dt)` |
| 7. northern lights | `sky.js` | 1 / 1, see-through | 240 triangles, wide on the screen | `const a = aurora(scene, { ring: 60 }); a.unroll(k); a.tick(dt)` |
| 7. blizzard front | `sky.js` | 1 / 1 | 6 / 4 sheets, 3 to 4 noises per pixel each: the dearest one here, a phone may feel it | `const z = blizzard(scene, { wide: 40 }); z.mesh.position.z += 4 * dt; z.tick(dt)` |

## 1. Snow under feet (`fx-footprints`, sheet `images/feedback/push/fx/footprints.jpg`)
- A mark is one flat quad that looks INTO the snow: the shader works out where the eye meets the floor of the hole, so there are walls and a floor that shift as you move. No ground has to be changed, it fits any snow, any light, any time of day (it only darkens or lightens what is under it).
- Marks close from their edges in about 45 s (`life`), craters in 72 s; they never fade.
- `follow(object, { kind, size, stride, gap, wide, on })`: kinds `boot`, `paw`, `hoof` (steps, left and right), `sled`, `wheel`, `drag` (runs). `on: () => !santa.air` stops it in mid air. `step(...)` and `line(...)` if the game knows better when a foot lands.
- `height(x, z)`: the ground. Marks tilt with it. On a sharp bump a wide crater can lie a little off the snow.
- Put it into the scene once per ground, not once per player. Call it for snow only: it does not know what it stands on.
- Only the boot, the sledge and the crater have been looked at; `paw`, `hoof`, `wheel`, `drag` have not.

## 2. The cheer wave and the gloom (`fx-cheer`, sheet `images/feedback/push/fx/cheer.jpg`)
- A front runs out from a point at `speed` m/s with a ragged golden brush edge; behind it colour comes back, frost draws back from the windows a few metres later, lamps throw warm light on the ground, bulbs come on one after another (dark, blink, overshoot, settle). THE GLOOM: a mint edge, black soot behind it, then grey, blotched with soot; bulbs flare and burst.
- `ch.on(root, { pane })` adds a few lines to every toon / standard / lambert / phong material under root, also those with their own `onBeforeCompile` (houses, ground, kit, characters). Do it once, after the place is built: it means one shader build per material. `ch.off()` puts them back. Plain ShaderMaterials (puffs, sky) are left alone.
- `pane`: GLSL that says which pixels are glass. `HOUSE` is the one for `pieces/houses`. Without it windows just go dark.
- **A game mode:** `ch.at(x, y, z).k` is 1 in cheer, 0 in gloom (the same object each time: read it at once). Up to 4 fronts at once, the newer wins where they meet. `ch.light(pos, { reach: 6 })` stops at 6 m and stays: a beacon's safe circle; the returned front can be moved (`f.move`) or ended (`f.stop()`). `size` = metres to the far end of the place; a front that is past it has won and frees its slot. A fifth front pushes the oldest out.
- `ch.lamp(i, x, y, z, r)`: warm light on the ground, six lamps at most (0..5). `ch.each(fn)`: your own thing on each tick.
- Moves in the showroom: CHEER, GLOOM, TUG OF WAR, SAFE CIRCLE. Hit anything: that spot changes sides.
- Weak: the showroom's own ground and sky stay as they are (only the street is painted); the ragged edge and `at()` differ by up to about 1.5 m; black ink lines do not change.
- Sounds that would fit: `pu_bell` as strings come on, `br_glass` for bursting bulbs.

## 3, 4, 5. Everything that flies (`fx-snow`, `fx-coalfire`, `fx-party`; sheets snow.jpg, coalfire.jpg, party.jpg)
One pool for the whole game: make it once per scene, call it from anywhere. **Please use this one** instead of writing another puff: bits are solid and inked, bounce, lie flat, sink into the snow; puffs melt into one cloud with one outline.
All take `(pos, dir, power)`; `pos` and `dir` are arrays or vectors in the space of the parent.

| call | what |
|---|---|
| `fx.snow` | a hit: chunks along the shot, crumbs, a cloud. power 1 = a snowball, 4 = a bomb |
| `fx.powder(p, d, n, size)` | only the cloud |
| `fx.shed(a, b, n, size, push)` | snow sliding off an edge from a to b: a roof, a branch, a sign |
| `fx.paper`, `fx.tinsel`, `fx.glitter`, `fx.candy`, `fx.ice` | wrapping paper and tinsel flutter, candy bounces |
| `fx.glass(p, d, hex, n)`, `fx.wood(p, d, n)`, `fx.coal(p, d, n)` | an ornament, splinters, coal with soot |
| `const f = fx.fire(object or pos, { mint: true, size, smoke })` | goes on until `f.off()`; `f.power` 0 = out, 2 = roaring. Mint for the naughty side only |
| `fx.smoke(object or pos, { kind: SOOT, SMOKE or STEAM, size, rate })` | a chimney, a pipe |
| `fx.bit(...)`, `fx.puff(...)` | one piece of your own; the recipes at the top of `burst.js` show the fields |

- `light: [r, g, b]` tints everything to the place (day, night). `stay`: seconds before bits sink.
- `fx-snow` also shows how to take snow off for real: a cap is its own part, hidden the moment `shed` runs where it was.
- Weak: bits fall through roofs and benches (they only know `height`); the fir in the showpiece has a thin seam in its cones.

## 6. Freezing over, cracking free (`fx-ice`, sheet ice.jpg)
- Ice creeps from the point that was hit, over anything, also moving skinned characters. `ice.state` is `free`, `creeping` or `frozen`; `onFrozen`, `onFree` tell the game (stop his clip, let him go). `ice.crack(.34)` three times and he bursts out; `ice.shake` runs from 1 to 0 after a knock.
- One `freezer` per character: characters that share a material would freeze together, so clone it first.

## 7. In the air (`fx-sky`, sheet sky.jpg)
- `trail`: one ribbon per point, from white gold to cranberry to torn ends, with little cut stars. Any object: sleigh, rocket, comet. `hot`, `mid`, `cold` colours; `on = false` hides it, `clear()` after a teleport.
- `beam`: `up: false` + `tilt` makes it a sweeping searchlight. `rise(0..1)` runs it out of the lamp.
- `aurora`: `from`, `to` = the arc in radians. Good as the sky's answer when cheer has won a place. Leave mint for the naughty side.
- `blizzard`: you move `mesh.position`, it goes along its own +z (`mesh.rotation.y` turns it). `thick(x, z)` 0..1 for the game: slow people, hide them, put lamps out. Sheets tear open round the camera.
- Weak: the beam is flat wedges, seen from right under it they show.

## Tools
`node pieces/fx/_fx/shot.mjs out.jpg fx-cheer[:LOW] "0,4,13>0,2,-3@NIGHT" "CHEER:1" "+2"`: cameras, moves and waits, one frame each.

Pictures used: 0 of 8. Nothing here was checked on a phone or inside the game.

## Next
Nothing open. Ideas: a hit star for melee, footprints that glow behind a cheer power-up.
