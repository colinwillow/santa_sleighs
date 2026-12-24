# THE HILL: places out in the open snow, and the nature kit

| id | size | triangles (with shadow pass) | draws | what it does |
|---|---|---|---|---|
| hill-pond (PLACES) | 36 x 30 m | 118k HIGH | 18 | RING THE BELL, KNOCK ON THE ICE, DROP SOMETHING HEAVY, FELL A TREE, FREEZE OVER |
| hill-treefarm (PLACES) | 30 x 30 m | 88k HIGH | 17 | LOOK AWAY, LOOK BACK, SHAKE THEM ALL, THROUGH THE NETTER, BACK IN LINE |
| hill-skilift (PLACES) | 24 x 36 m, ledge 5.2 m | 76k HIGH | 13 | KICK THE ENGINE, SOMETHING HEAVY GOES DOWN, THE BAD CHAIR, SHOOT ONE DOWN, HANG THEM BACK |
| hill-sledrun (PLACES) | 24 x 42 m, 7 m of fall | 79k HIGH | 12 | SEND ONE DOWN, RIDE IT WELL, SEND TWO, TAKE THE PRESENT, BACK TO THE TOP |
| hill-icecave (PLACES) | 24 x 30 m, roof 8 m | 40k HIGH | 10 | SHOOT ONE DOWN, THE BIG ONE, MAKE A NOISE, BREAK THE WATER, FREEZE AGAIN |
| hill-pine | 2.7 / 6 / 8.6 m | 25k for three, inked | 11 | KICK, SHOOT THE TOP, FELL, SNOW AGAIN |
| hill-rock, hill-drift, hill-deadtree | 4 / 5.4 / 6 m | 9k / 9k / 14k | 9 to 11 | snow slab comes off / each shot takes a bite / sheds snow, falls the way it leans |
| hill-bank | 6 m lengths on the grid | 12k for two | 7 | rock and snow wall that closes a view, lets snow go. Use two or more in a row, same `h` |

## The frozen pond: the rule
**It comes to knocking.** Shots, landings and heavy steps on the ice add up at a spot (they fade in seconds). About three shots near one spot wake the brass pike; it swims there, the light under the ice grows for 1 to 2 s, and it leaps through whoever stands there. People walking or running do not wake it, a 600 kg brute does. The bell on the jetty calls it to be FED instead: it rises, opens its mouth for 6 s, a present lies on its tongue. A fresh hole freezes over after about 30 s, the floes drift home. Clues: the glow in the fishing hole IS its furnace; one line of prints goes to the hole and none come back; slippers by the door, three boots on a rail; the fish-bone sign.
Fight use: shoot the ice under somebody; drop a tree on the ice; ledge (2.6 m, ramp in the south east) looks down on it; the ice is the short cut.

For the game (all in place coordinates):
- `tick(dt, bodies)`: bodies `[{ x, y, z, kg, v }]`, everyone near; y = feet. Plates bear them, crack, tip.
- `height(x, z, feetY)`, `what(x, z, feetY)` -> `{ y, on: 'snow' | 'ice' | 'floe' | 'water' | 'wood', plate }`. `cut` = polygon to leave out of the ground (the pond is 3 m deep). `ownGround`, `ownLight`, `views`.
- `hit(point, dir, power)` finds what it meets. `blast(x, z, r, power)`, `land(x, z, kg, fallMetres)`, `ring()`, `take()` (true once while it offers the present).
- `onEvent = e => ...`: wake, warn { x, z, r, t }, toss { x, z, r, up, dir, dmg }, splash, snap, bell, offer { x, y, z, t, gift }, shut, clang, ice, heavy, timber.
- mouths: S 12 m, W 6 m (z 6), E 6 m (z -6). Solids of the turned cabin are rows of small boxes.
- Sounds (game's own files, `audio/CREDITS.txt`): to be chosen when it goes in; needed: ice crack, deep splash, bell, brass clang, tree fall.

## The tree farm: the rule
**Five of the trees are not trees, and they only move while nobody looks.** Each hops along on an iron tree stand, about 0.85 m a hop, towards the nearest body. Within 2.5 m it opens whether you look or not: the boughs part, the trunk is a mouth (0.95 s of warning, then bites). Six normal shots fell one; shot down to 4 of its 6 points it stops pretending for 6 s and comes at you even while watched.
How to tell one: the iron stand under it, a blank grey tag instead of a red one, three-footed prints behind it, a clang and no falling snow when you shoot it. A hole in the row with a stump = sold; without a stump = somebody walked off. Shooting a row from outside finds them safely.
Fight use: rows are cover that falls (a real tree felled onto a fake hurts it); the NETTER by the south mouth throws whoever steps in at the wide end across the field onto the stacked sledge (2.4 m up), the look-out over all rows.

For the game:
- `tick(dt, bodies)`: a body may carry `look: [x, z]` (camera direction for players). A body without `look` within 9 m of the drawing camera looks where the camera looks (so walk mode works); any other body without it sees nothing. Sight = 26 m, about 52 degrees each side; trees do not block it.
- `fakes` = live list { x, z, st: STAND | STEP | OPEN | DEAD, hp }; treat as moving solids, radius 0.6. Not in `solids`.
- `onEvent`: step, unfold, bite { x, z, r, dmg, dir }, clang, down { left }, clatter, timber, launch { who, from, vel, g, t, to }. The piece does not move bodies: the game flies `who` with `vel` and `g` (lands after `t` = 1.75 s).
- `hit`, `blast`, `height`, `play('BACK IN LINE')` to reset. Mouths: S 12 m (x 3), W 6 m (z -6), E 6 m (z 6).
- Sounds needed: snow creak per hop, wood groan for opening, iron clang, a whump for the netter.

## The broken ski lift: the rule
**Hit the engine and it runs 9 seconds. The ride to the ledge takes about 12.** It coughs, dies, and you hang just short of the cliff; shoot the engine again from the chair (it glows straight below the line) or let weight do it. With the engine dead, whoever is heavier wins: riders on the up side creep back down, somebody heavy on the west side hauls the east side up.
Also there: one chair hangs crooked and drops whoever sits on it after about 0.7 s; every chair can be shot down (5 normal shots, 3 always stay) and hurts whoever is under it; one chair has a passenger's skis, boots and scarf on it and no passenger. On foot: long ramp on the east side, steep chute on the west side back down to the hollow.

For the game:
- `movers` = the 8 seats, live: { x, y (top of seat), z, vx, vy, vz, yaw, w 1.9, d .7, on }. Treat as moving platforms and carry whoever stands on one. `tick(dt, bodies)` finds riders by position ({ x, y, z, kg }, y = feet).
- `hit`, `blast` (both start the engine when they reach it), `kick()` for a melee hit, `height(x, z)`, `engine.run` = seconds left.
- `onEvent`: start / stoke { t }, chuff, cough (2.6 s before the end), stop, knock { chair, power } (a rider may lose his seat), snap { chair, x, y, z }, cut { chair, x, z, t }, crash { x, z, r, dmg }, timber.
- Mouths: S 12 m (x 3), E 6 m (z 12), W 6 m (z 6). The ledge is not a mouth. Steepest ramp 27 degrees.
- Sounds needed: steam engine loop with a cough, wheel squeal, chair rattle, rope twang, crash.

## The sledding run: the rule
**The faster you come in, the higher the striker goes.** Steer steadily through two bends and over two jumps and the bell rings, the shutter on the shed swings up and there is a present behind it. An empty sledge or a rider who does not steer gets to about 94 %: nearly. Scraping the wall costs 16 % of the speed, landing within 0.8 m of the middle gives 1 m/s, landing outside costs 1.2.
A sledge leaves when somebody sits on it for 0.7 s or when the red target on the gate is hit, also from the bottom: an empty sledge mows down whoever stands in the run. After the shed a rope drags the sledges back up the west side at 2.6 m/s, and you can ride that too. Three sledges and a bath tub. On foot: the long slope on the east side. A shot sledge is pushed sideways.

For the game:
- `movers` = the 4 seats, live: { x, y, z, vx, vy, vz, yaw, pitch in the mesh, w, d, state: TOW | RUN | STOP }. Carry whoever is on one. Riders in `tick(dt, bodies)`: { x, y, z, kg, lean } with **lean = -1..1 along world +x** (left stick).
- `hit`, `blast`, `send()`, `take()` (true once when the present is out), `state.shut`, `height(x, z)`.
- `onEvent`: start, jump, land { clean }, scrape, mow { who, dmg, dir, v }, finish { v, score, ring }, ring, open, taken, ding, timber.
- Tuning: `run.js` `slide()` (bend .55, lean 7.5, wall .84) and `NEED` 8.3 m/s in `index.js`. A run takes 5 to 6 s.
- Mouths: S 12 m (x 5), E 6 m (z 12), W 6 m (z 9). The ice crosses in front of the west mouth.
- Sounds needed: runners on ice (loop), wood thump, crowd-less bell, winch loop.

## The icicle cave: the rule
**Shoot it and it falls on whoever stands under it.** 19 icicles (2 to 4 shots) and THE BIG ONE (9 shots; it groans at every hit). Long ones stay stuck in the floor as cover for 14 s, short ones burst; after a while a new one slides out of the rock. Noise counts: an explosion makes everything near tremble and the weak ones let go.
Amber light glows through a frozen waterfall at the back. Break it column by column (about 4 shots each, 24 for all six, a broken one weakens its neighbours) or drop the big one beside it, which breaks all six. Behind it: somebody's camp, the stove still warm, a present, prints that lead out of the back door, which is now a third way in and out.
Fight use: a ledge (2.6 m, ramp from the south) on the east side; whoever chases you walks under the roof.

For the game:
- `over(x, z, R)` = the hanging icicle above a point: { aim: [x, y, z], hp }: aim assist and bots can use it. `icicles` and `water` are live lists.
- `ceil(x, z)` = height of the roof, for the camera and for bullets. The roof (`name: 'roof'`) only shows its inside, so a camera above looks in; keep a third-person camera under `ceil - 0.4`.
- `solids` holds stuck icicles and the water columns with `gone` true / false: check `gone` every frame.
- `onEvent`: crack { x, z, t, big } (t = seconds until it lands: show the warning), fall, stab { x, z, r, dmg, big }, groan, break { left }, quake, shatter, taken. `hit`, `blast`, `shock(x, z, R, dmg)`, `take()`.
- Mouths: S 12 m (x 0), W 6 m (z 3), N 6 m (x 3, shut until the water breaks).
- Sounds needed: ice crack, whistle of the fall, glass burst, deep groan for the big one, drip.

## Characters in these places
Every place returns `light(model)`: `const undo = piece.light(hero)` when somebody walks in, `undo()` when they leave (same call as INTERIORS). It uses the place's own live lamps, a soft fill and a rim. One shader build per material the first time: do it at load. The not-tree is one creature with ENEMIES' big-tree-lurker: farm coat here (6 points), town coat there (12 points), same rule.

## The nature kit: `pieces/hill/_nature.js`
```js
import { art, World, Nat, Grove, Bits, rock, drift, deadTree, berries, ground, quilt, icicles, smoke, L } from '../../hill/_nature.js';
await art(); const W = new World(), b = new Nat();           // one World per piece. tick: W.tick(dt, root)
rock(b, { at: [2, 0, 1], size: [2.4, 1.8, 2], seed: 3 }); drift(b, { at: [0, 0, 0], size: [3, .7, 1.6] }); b.box(2, .1, .4, { l: L.planks, at: [0, 1, 0], snow: .5 });
root.add(b.mesh(W));                                         // everything still = one draw + one of ink
const g = new Grove(W, [{ kind: 'TALL', x: 4, z: -3, yaw: 1 }, { kind: 'YOUNG', x: 1, z: 2 }]); root.add(g.root);   // g.tick(dt), g.hit(point, dir, power, reach), g.blast(x, z, r)
W.pool(0, x, y, z, radius, 0xffa040, 1.3);                   // up to 4 painted pools of light, no real lamps
```
Kinds: TALL, BROAD, YOUNG, FAR (back row, no ink, no shadow). Eight tiles in one array texture: 1 texture unit, 11 MB on the GPU. The ink shares the shape's own buffers. Tree snow falls in the shader. `metal` is made from the SURFACES brass tile.
`node pieces/hill/_tools/eye.mjs <id> out.jpg '[{"eye":[..],"look":[..],"play":"..","t":1}]'`: pictures from the player's eye, in the showroom's light.

## Choices, dropped
- Pictures used: 2 of 4 (`images/reference/hill/pond.webp`, `sheet.webp`).
- Ice colour glow added on top of blue = brown mud. Now the water itself turns amber near the furnace.
- Equal ice plates looked like paving; uneven ones with broken rims do not. Mushroom snow caps on rocks: smaller, tilted.

## Not checked
- Icicle cave: phone, in the game, LOW, a third-person camera under the roof.
- Sledding run: phone, in the game, LOW, steering by a real thumb (tested with scripted riders).
- Ski lift: phone, in the game, LOW, a real body riding (tested with a stand-in that is moved with the seat).
- Tree farm: phone, in the game, LOW, real bodies walking between the rows (paths between trees are about 1 m wide at the narrow rows).
On a phone. In the game. LOW quality only loads less ink and a coarser ground, no numbers taken on a device.

## Next
All five places are in. Open: a second look at each place once somebody has walked them.
