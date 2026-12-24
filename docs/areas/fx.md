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

| THE CHEER ON A MAP | `cheermap.js` | 0 / 0 | per pixel: 1 texture look-up + 2 noises (LOW 1), whatever the number of lights; a grid of 88 x 56 cells on the processor, only while something moves | `const ch = cheermap({ half: [30, 17] }).on(street); const l = ch.light(x, z, 6); l.off(); ch.gloom(x, z); ch.tick(dt)` |

## LIGHTS OUT: the cheer wave as a game (`pieces/lightsout.html`, sheet `images/feedback/push/fx/lightsout.jpg`)
https://colinwillow.github.io/santa_sleighs/pieces/lightsout.html (`?low=1` = the cheap version). A test bench like the arena, not the game.
- A dead street, 60 x 34 m. Every light sends a wave and then holds a circle: shoot a lamp (7 shots, 6 m), hang a string between two posts (button, or E: once at the first post, once near the next one, 5 to 15 m apart), walk into or shoot the bell (8 m), stand by the crate until the star beacon is up (5 s, 13 m), take a present from the heap to a door (10 m), throw a North Pole beacon (button or Q, 9 m; two in the sack, a new one for every five toys broken).
- The toys (their own brain, brain.js, unchanged) go for whatever is nearest, him or a light: a light is handed to `fight.tick` as if it were a person. In cheer they are slower, take double and hurt half; in gloom the other way round.
- Every 17 s the boiler of the Dark House sends a pulse: circles shrink for two seconds, every light loses one point. Shoot the boiler (45 shots): no more pulses, fewer toys, and the house is ours.
- 87 % lit for 2.5 s = won: the wave takes everything, strings hang themselves, the toys fall apart, northern lights. No light left = lost. Santa himself only lies down for 4 s. From 2:10 on the toys get fewer, so a round ends.
- A toy he shoots turns on him for 4 s, whatever is nearer. While he hangs a string he holds the light-string gun, the string runs from its muzzle.
- All numbers are in `N` at the top of `_lightsout/game.js`.
- Test: `node pieces/fx/_lightsout/test.mjs play 6` (a scripted player), `idle 2` (one who does nothing), `shot out.jpg [portrait]`. Last run: the player won 5 of 5 in 78 to 182 s (it never misses, a person will need longer), idle lost after 53 s.
- Cost, HIGH / LOW: about 30 draws and 190 to 235k / 145 to 160k triangles with the shadow pass, three houses included. On LOW: houses and firs throw no shadow, one noise less.
- `cheermap` or `cheer`? One or a few big waves: `cheer.js`. Many lights that each hold a place: `cheermap.js`. `bulbs()` works with both.
- Sounds: the game's own recordings (`pu_bell`, `br_glass`, `pad_latch`, `jingle_1` ...); nothing new.
- Weak: a string is broken at its middle, on the ground below it; cheer is flat, a high roof lights up a little later than the ground. Not checked on a phone, the frame rate not measured.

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

## HANDOVER (Dec 24, this session is closed)
Everything made here is on main; nothing half done was left out. Three areas: `docs/areas/surfaces.md`, `docs/areas/assets.md` (movers, the beacon), this file (effects, LIGHTS OUT). Nothing was checked on a real phone, no frame rate measured, no sound judged by ear.

**The North Pole beacon** is in three places: showroom `asset-polebeacon`, `pieces/lightsout.html`, and the live game.
- Live: `src/12qa_polebeacon.js`, a part of its own right after `12q_sack` (one line in `PARTS.txt`, one name in `index.html`). It adds the row `SKK.pole`, puts `pole` in `SKORD` after the trampoline and wraps four functions of the sack: `skStills` (its surface sheet has extra attributes, so its still for hand and flight is baked in `pbStill`), `skBody` (sounds), `skHand` (size in the fist), `skOpen` / `skBtn` (its own picture `images/ui/pole_icon.webp`). If the sack renames one of these, look here.
- The effect (1 health per 3 s, dazzle, 1 damage per pulse, 30 s, 14 hits, one per player) was this session's choice, Colin has not confirmed it. Numbers: `POLEB` and the row.
- Tested headless in the real game: throw, grow, heal, kill, fold, replace, break, reuse. Not tested: two phones together.
- Open: it is not among the presents to pick up (`SKPK.odds` in `12q_sack`); the live street has no cheer map, so only the bunting shows the circle.

**What is left**
| what | who | notes |
|---|---|---|
| `6_musicbox` | WEAPONS NICE | not started, no code. Plan: hip carry and THE UNFOLD RULE; five tuning forks on two-part arms lie along the round chest like its brass bands, swing forward and spread like claws; the lid opens to his outer side, the spiked drum rises, a crown of bulbs slides out, a little snowman skater pops up. The arcs: one shared mesh of jagged three-sided strips, light core in an orange inside-out hull (no glow discs), redrawn about 20 times a second. In LIGHTS OUT an arc that meets a dead lamp calls `lit(t)` |
| `16_star`, then the tuba snow cannon | WEAPONS NICE | not started. The cannon has no picture, only the text in `docs/arsenal/gen.py`; ready for it: `blizzard` in `_fx/sky.js`, `freezer` in `_fx/ice.js`, `bursts` in `_fx/burst.js` |
| LIGHTS OUT: the ending | open | DONE: a win and a lose panel with the time, lights lit, lights lost, toys broken and an Again button (`finish(won)`, `restart()` in `_lightsout/game.js`). Missing: one score out of those numbers and a best score that is remembered (`santa.` prefix) |
| The cheer map in the live street | open | only after Colin has played the bench: `_fx/cheermap.js`, one look-up per pixel |
| Street things, asset families 3 to 5 | shelved | drawing: `images/reference/assets/street.webp` |

Tests: `node pieces/fx/_lightsout/test.mjs play 5` (won 5 of 5), `node pieces/assets/_lib/tools/check.mjs <folder>`, `node pieces/fx/_fx/shot.mjs`, `JAX.pole.throw()` in the live game's console.
