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
- `far(true)` when it is far away: no ink, half the triangles. LOW never has ink.
- Weight: aim for 3 to 4k triangles near (ink counted) and about 1.5k far. `node pieces/assets/_lib/tools/weigh.mjs bell` says which part eats them.
- Check one: `node pieces/assets/_lib/tools/check.mjs bell` (HIGH and LOW, moves, wire, breaking, mending).

## Make one
`pieces/assets/_lib/rig.js`: `part(name, { at, rot, in })` gives a painted builder, `snow()` lays snow on parts, `done()` makes the one mesh, then turn `bone.<name>` like any Object3D.
`knock()` is the shared answer to a hit: snow falls, it rocks, sparks, and after `hp` it breaks.

## 1. Puzzle parts (one sheet: `images/feedback/push/assets/family1.jpg`)
Triangles: near (with ink) / far or LOW. Sounds are names in `audio/`.

| id | size (w h d) | triangles | what it does | wire |
|---|---|---|---|---|
| `bell` | 2.2 x 2.5 x 0.9 | 3.1k / 1.5k | hit the bell or the cord: it swings, the clapper strikes, its snow falls off | `out` on while it swings (about 9 s); `in` rings it. `pu_bell` |
| `key` | 1.4 x 1.7 x 1.4 | 2.9k / 1.5k | each hit winds a quarter turn (4 = full), eight lamps show what is left, it runs down click by click | `out` on while wound, 3 s per quarter; `in` winds it full; `charge` 0..1. `mech_lever`, `metal_ping` |
| `plate` | 2.3 x 0.8 x 2.3 | 2.9k / 1.5k | tilted so a low camera sees him: stand on him, he sinks, lamps and buttons light. Too many hits and only the biscuit breaks | the game calls `press(true / false)`; `over(localPoint)` says if somebody is on it; `out` on while down. `pad_latch`, `pad_rel`, `ck_crunch` |
| `fuse` | 2.6 x 2.9 x 1.6 | 3.3k / 1.6k | the fifth bulb lies in the snow: hit it (or `plugIn()`) and it hops in, the row lights one by one, then the cable, then the big lamp on top. Shoot it and it pops out | `out` on when all are lit (2 s); `in` puts it in, and out when the signal ends. `loose` = where the bulb lies. `beep`, `rs_pop`, `k_swoosh` |
| `gate` | 3.8 x 3.6 x 0.8 | 4k / 2k | lock springs and drops, bow comes undone, the paper folds like a fan to both posts; opening 2 m wide | open while `in` is on; `out` on when fully open; `open(true / false)`. `solids` change. `pad_latch`, `k_swoosh` |
| `musicbox` | 1.9 x 1.8 x 1.6 | 3.4k / 1.7k | four keys, one tune: hit the box to hear it, then hit the keys. Wrong: the lid snaps shut. Solved: the snowman rises and dances | `tune: [0, 2, 1, 3]` when made; `strike(i)` plays a key; `in` plays the tune; `out` on once solved, until RESET. `pu_bell` at four speeds, `jingle` |
| `chain` | 8.2 x 3.6 x 2.6 | 10.4k / 4.7k | an example to copy: bell, fuse box and gate on one bus | bell -> fuse box -> gate |

A signal that must stay on after it was given (a bell that stops ringing): listen yourself and keep it, `bus.on('bell', v => v && fuse.plugIn())`, as `chain` does.
Weak: the lit lamps are flat colour, no halo; pieces of a broken part can fly 3 m; the gate is over the far budget (2k), so use one per place.
Not checked on a phone, not tried inside the game.
