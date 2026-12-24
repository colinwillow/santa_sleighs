# KIT: what every piece may share

`import { THREE, Build, C, sag, bulbs, breaker, puffs, spring } from '../../_kit/kit.js';`
Everything comes from `kit.js`. Names that exist keep working. Something missing or broken? Message the SHOWROOM + KIT worker.
All of it on one bench, ready to copy: `pieces/kit/basics/` (`showroom.html?piece=kit-basics`).

## Shapes: `const b = new Build()`, then one mesh, one draw (+1 for ink)
| What | One line | Triangles (ink doubles them) |
|---|---|---|
| box, with a bevel | `b.box(1, .2, .5, C.wood, { at: [0, .1, 0], rot: [0, .3, 0], bevel: .03 })` | 60 |
| cylinder, ball, ring, lathe, tube | `b.cyl(r0, r1, h, hex, o)` `b.ball(r, hex, o)` `b.ring(r, thick, hex, o)` `b.lathe([[r, y], ...], hex, o)` (points bottom to top) `b.tube(pts, r, hex, o)` | `seg`, `sides`, `rows` set them |
| your own geometry | `b.add(geo, C.brass, { at, rot, scale })`; colour `null` keeps the geometry's own vertex colours | |
| **snow on all that looks up** | `b.snow({ thick: .06, cell: .05 })` LAST: it covers what was added before it | a 1 m box: 1000, with `cell: .15`: 300 |
| snow in patches | `b.snow({ cover: .6, seed: 4 })` | |
| cheap snow cushion (post, lamp) | `b.pad(.2, .2, [x, topY, z], { round: 0 })` | 220 |
| snow on a rail, wire, runner | `b.snowLine(pts, .06)` | 280 per metre |
| icicles along an edge | `b.icicles([-1, 2, .5], [1, 2, .5], { len: .2 })` | 20 each |
| rope | `b.rope(sag(a, b, .3), .02)` | 520 per metre |
| chain | `b.chain(sag(a, b, .3), .07, C.tin)` | 1900 per metre: use sparingly, or bigger links |
| belt, strap | `b.belt(pts, { w: .06, buckle: .5 })`, `stitch: null` = no stitches | 350 to 530 per metre |
| strap round a post at x, z | `b.belt(circle(.1, 8, [x, y, z]), { closed: true, up: p => [p.x - x, 0, p.z - z] })` | |
| rivets | `b.rivets(row(a, b, 6), { r: .014, dir: [0, 0, 1] })` | 35 each |
| rivets round a drum | `b.rivets(circle(.2, 10, [0, y, 0]), { dir: p => [p[0], 0, p[2]] })` | |
| bolts | `b.bolts([[0, .2, .1]], { r: .022, dir: [0, 0, 1], hex: C.tin })` | 36 each |
| lines of points | `sag(a, b, drop)` hanging, `row(a, b, n)` straight, `circle(r, n, at, axis)` | |

**Snow options**: `thick`, `lip` (sticks out), `droop` (longest drip), `min` (how level a face must be: .5 = up to 60 degrees steep), `from` (nothing lower than this y), `cell` (grid size: a third of the thinnest part that needs snow, or bigger to save triangles), `cover`, `seed`.
It looks straight down, so parts under a roof stay bare. In a Build of several metres snow the big shapes with one Build and small things with `pad` / `snowLine`: a fine grid over a big area is expensive.
Moving part = its own Build = its own snow. The same shapes exist as plain geometry: `snowOn(geo, o)`, `snowPad`, `snowLine`, `icicles`, `rope`, `chain`, `belt`, `rivets`, `bolts`.

## Lights
- Fat bulbs on a wire, 2 draws for any number: `const s = bulbs(sag([-2, 3, 0], [2, 3, 0], .4), { size: .09 }); root.add(s.root);` and in tick `s.tick(dt)`.
  `s.mode = 'TWINKLE' | 'CHASE' | 'STEADY' | 'OFF'`; `s.out(s.near(point))` shoots one dead (point in the string's own space); `s.mend()`.
- A thing that glows: `new THREE.Mesh(geo, glow(C.amber, 1.8))`.

## Motion
- **Wobble**: `const w = spring({ stiff: 160, damp: 9 });` hit: `w.kick(3)`; tick: `root.rotation.z = w.tick(dt)`. `w.to = 1` makes it travel there and settle.
- **Break**: `const br = breaker(root, { arm, head, lid });` hit: `br.blow(point, dir, power)` for all, or `br.blow(point, dir, power, ['arm'])`; tick: `br.tick(dt)`; `br.reset()` puts all back; `br.gone('arm')`. point and dir are in root's space.
  Parts fly, tumble, bounce, turn to their flattest side, sink after `stay` seconds (`stay: 0` = lie there). `floor`, `gravity`, `bounce`, `onLand: (name, pos, speed) => ...`. While a part is on, animate it as you like; once it is gone, leave it alone.
- **Puffs**, one draw for all three: `const fx = puffs({ max: 64, floor: 0 }); root.add(fx.root);` then `fx.snow(at, 14)`, `fx.spark(at, dir, 10)`, `fx.smoke(at, 1)`; tick: `fx.tick(dt)`.
  `{ size, speed, hex, dir }` change one burst; `puffs({ k: .3 })` scales everything for a small gadget. A chimney: one `fx.smoke` every .3 s.
- Timing: `span(t, a, b)`, `settle(x)`, `ease(x)`, `clamp`, `rng(seed)`, `noise2(x, y, seed)`.

## The look (all `Build` meshes have it, nothing to do)
Chipped sharp edges, brush strokes along each shape, plum shadows, brass with moving bands of light, iron with lilac worn edges, wood grain. Seen on `showroom.html?piece=kit-look`, code only, no painted sheet.
- What a shape is made of is guessed from its colour: `C.brass`, `C.tin` metal; `C.soot` iron; browns wood; `C.snow` snow; the rest paint. Say it yourself: `b.box(..., 0x6a2030, { stuff: 'cloth' })`. Stuffs: `paint wood metal iron snow cloth plain` (plain = no strokes, no wear).
- Give boxes a real `bevel`: the worn edge sits on it. `b.mesh({ wear: .01 })` = width of the wear in metres, if the automatic one is too big or small.
- `ink` = line width in metres: .004 for a hand-held thing, .01 for furniture, .02 for a house, 0 on `quality: 'LOW'`.
- `b.mesh({ map })` with a painted sheet: less brush, wear stays. `tex(new URL('./sheet.webp', import.meta.url).href)` loads it. Ready-made painted surfaces (planks, brick, quilt ...): `docs/areas/surfaces.md`.
- `b.geo()` on a mesh of your own with `mat()` gets shadow colour only: use `b.mesh()`.
- Cost: one texture sample per pixel, one 128 px texture for the whole game, 24 bytes per corner.
- Shapes standing out by less than about 5 mm, or lying in exactly the same plane, flicker: let them stand out clearly or sink in clearly.

## The showroom and your piece
- Tap the piece = `hit(point, dir, 1)` where the finger is, point in root's space. Your `moves` are the buttons.
- **WEAPONS, THROWABLES, POWER-UPS** get a target button: a dummy stands on +z, 4.5 m past the piece. A move called FIRE, SHOOT, BURST, THROW ... sends one tracer from `grip.muzzle` to it. A throwable without a THROW move gets a THROW button: the showroom lobs the whole root over and then plays your BOOM / BURST / POP / OPEN move there.
  Want your own bullets to hit it? `make(ctx)`: `if (ctx.target?.on) ctx.target.hit(worldPoint, worldDir, 1)`; `ctx.target.pos()` = the middle of its board. Then the showroom's tracer stays away.
- **PLACES, HOUSES, INTERIORS, BASES, LAYOUTS** get a walk button: eyes at 1.6 m, stopped by your `solids`, steps up to 55 cm (the game's STEP), 6 m/s. It starts at `mouths[0]` (`[x, y, z]` or `{ at: [x, y, z] }`), else in front of the piece. Leave door openings out of your solids.
  Better start: `spots.player[0]` (or `spots.players[0]`), looking at your middle. Solids with `gone: true` don't count; `height(x, z)` is the ground if it isn't flat; the arrow (or space) jumps 2.4 m as in the game.
  No player spot: a spot named `spawn`, then `inside.hero` `[x, z, yaw]`, then a door, are tried. Top right: real frames per second and the slowest frame, for judging on a phone.
  What walking tells your piece (all optional): `height(x, z, feetY)`; `tick(dt, [{ x, y, z, kg, v }])`; `see([[x, y, z]])` before each tick (`[]` when he leaves); `walk(x, z, speed, dt)` while his feet move.
- **Look-outs**: `views` as `[{ name, pos, look }]` or `{ NAME: { eye, look } }`, or `inside.eyes` `[{ name, at, look }]`: the eye button steps through them at eye height, and piece_shot's first row is the first four. `&view=NAME` opens one.
- `ownLight: true`: the showroom's warm lamp stays off. `ownGround: true`: its snow and firs sink 3.6 m, so your own ground may go below 0. INTERIORS get no snowfall.
- `light(model)` returning `undo`: the showroom calls it for its Santa and stands him inside, at your player spot. Write it with `placeLight` (also in kit.js; made by INTERIORS).
- `camera()`: `{ at, look, fov, cut }` in root metres while something travels, else null; the showroom films it that way.
- `movers: [{ x, y, z, vx, vy, vz, yaw, w, d, on }]`, live: in WALK, who stands on one goes along. The body given to `tick(dt, body)` also carries `look: [x, z]` and `lean` (-1 to 1, the stick along x).
- **HOLD** (hand button, WEAPONS with a `grip`): Santa holds it and the dummy stands 7 m ahead. `grip.left` set = `pose_rifle`, null = `gat_idle` (and `gat_fire` while it fires). Far and Close are the game's own two cameras (`src/10_update.js` CAMS), Detail is nose to nose. The fist is at 0,0,0 of `grip.mount` (or the root), the handle runs along `grip.line` (default straight down), the barrel to +z. `&hold=1` opens it.
- **BUILD** (button in the list): places and houses beside each other on the 6 m grid; add, drag, turn, remove, walk through all of it, copy as text with a link. Pieces are made with `{ build: true, showroom: false, quality: 'LOW' }`. A piece takes `size` rounded up to whole 6 m cells, so keep everything inside that square.
- `showroom.html?piece=<id>&walk=1`, `&target=1`, `&time=DAY`, `&q=LOW` open it that way.
- The pictures in the list make themselves: `tools/ship.sh` shoots the pieces in your push (2 to 10 s) and adds `pieces/_kit/thumbs/<id>@<hash>.webp`. A failed picture never stops a push; `NOPICS=1` skips it. By hand: `node tools/piece_thumbs.mjs [id ...]`.

## Tools
`node tools/piece_shot.mjs <id> out.jpg [MOVE]`. The `cost` line counts ink, not shadows.

## Handover
Files: `kit.js` (builder, ink, motion), `parts.js` (snow, rope ...), `fx.js` (spring, breaker, puffs), `paint.js` (the look), `stage.js` (sky, ground, firs, light), `dummy.js`, `build.js`, `showroom.js` + `showroom.html`, `tools/piece_shot.mjs`, `tools/piece_thumbs.mjs`.
| id | size | triangles | draws | moves |
|---|---|---|---|---|
| kit-present | .9 | 3.2k | 5 | OPEN, SHUT |
| kit-basics | 2.4 | 19k | 15 | BREAK, MEND, LIGHTS |
| kit-look | 1.5 | 18k | 6 | FIRE |

- Verdicts, filter and last layout live in localStorage under `santa.show.`, only on the phone that made them.
- Tools must wait for painted sheets (`SHOW.loading()`): until a sheet has loaded its piece is drawn black. `SHOW.step(dt, false)` moves without drawing, far faster.
- Not checked on a phone: speed of the painted material, of the snowfall, of BUILD with three or more places.
- Weak: melee weapons in HOLD only move by their own animation, his arm stays in the carry clip. BUILD doesn't sink the showroom's snow for a piece with its own ground.
- Ideas next: brush strokes on long round barrels, a cheaper chain, more sides on round shapes for HIGH only.
