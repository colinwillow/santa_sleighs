# ASSETS: things to put down in a place, and all of them do something

In `pieces/assets/<id>/`, seen in the showroom as `asset-<id>`. Every family wears one sheet (`toys`, 20 painted surfaces) and one material. Every asset is ONE skinned mesh:
one draw, plus one for the ink (HIGH only), plus one for its puffs while snow or sparks fly. Nothing here loads a sound: the name to use is in the tables.

## Put one down
```js
import { make } from './pieces/assets/bell/index.js';
import { wires } from './pieces/assets/_lib/wire.js';
const bus = wires();                                          // one per place
const bell = await make({ quality, bus, out: 'bell' });       // it says 'bell'
const gate = await make({ quality, bus, in: 'bell + key' });  // it opens when both are on
scene.add(bell.root);   bell.tick(dt);   bell.hit(point, dir, power);
```
- `out`: the name it sends. `in`: what it listens to: `a + b` all, `a | b` any, `!a` not. Any asset may have either.
- `hp`: how many hits of power 1 it takes. For a puzzle that must not be lost: `hp: Infinity`. `play('MEND')` puts any of them together again.
- `solids` are boxes in the piece's own space; some change (a gate opens), so read them again after a signal.
- `ctx.sound?.(name, point, volume)` is called at the right moment if you pass one.
- Check one: `node pieces/assets/_lib/tools/check.mjs bell` (HIGH and LOW, moves, wire, breaking, mending).

## Make one
`pieces/assets/_lib/rig.js`: `part(name, { at, rot, in })` gives a painted builder, `snow()` lays snow on parts, `done()` makes the one mesh, then turn `bone.<name>` like any Object3D.
`knock()` is the shared answer to a hit: snow falls, it rocks, sparks, and after `hp` it breaks.

## 1. Puzzle parts
| id | size (w h d) | triangles HIGH / LOW | what it does | wire |
|---|---|---|---|---|
| `bell` | 2.2 x 2.7 x 0.9 | 9.4k / 3.4k | hit the bell or the cord: it swings, the clapper strikes, its snow falls off | `out` on while it swings (about 9 s); `in` rings it. Sound `pu_bell` per strike |
| `key` | 1.4 x 1.8 x 1.4 | 12.2k / 3.8k | every hit winds it a quarter turn (4 = full), eight lamps show what is left, it runs down click by click | `out` on while wound, 3 s per quarter; `in` winds it full. `charge` 0..1. Sounds `mech_lever`, `metal_ping` |
| `plate` | 2.1 x 0.4 x 2.2 | 12.9k / 4k | stand on the gingerbread man: he sinks, lamps and buttons light. Too many hits and only the biscuit breaks | game calls `press(true / false)`, `over(localPoint)` says if somebody is on it; `out` on while down. Sounds `pad_latch`, `pad_rel`, `ck_crunch` |
