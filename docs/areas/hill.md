# THE HILL: places out in the open snow, and the nature kit

| id | size | triangles (with shadow pass) | draws | what it does |
|---|---|---|---|---|
| hill-pond (PLACES) | 36 x 30 m | 118k HIGH | 18 | RING THE BELL, KNOCK ON THE ICE, DROP SOMETHING HEAVY, FELL A TREE, FREEZE OVER |
| hill-pine | 2.7 / 6 / 8.6 m | 25k for three, inked | 11 | KICK, SHOOT THE TOP, FELL, SNOW AGAIN |
| hill-rock, hill-drift, hill-deadtree | 4 / 5.4 / 6 m | 9k / 9k / 14k | 9 to 11 | snow slab comes off / each shot takes a bite / sheds snow, falls the way it leans |
| hill-bank (wip) | 6 m on the grid | 22k | 8 | rock and snow wall, lets snow go. Still looks like a tombstone alone; fine in a row |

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
On a phone. In the game. LOW quality only loads less ink and a coarser ground, no numbers taken on a device.

## Next
Tree farm where some trees are not trees; ski lift; sledding run; icicle cave.
