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

## 2. Ways to move (sheet: `images/feedback/push/assets/family2.jpg`)
**The rule for all six:** a piece never moves a body. Give it `tick(dt, bodies)` with `[{ x, y, z }]` (world, y = feet) and listen to `piece.onEvent = e => ...`; the game puts `e.who` at `e.from` and flies him with `e.vel` and `e.g` (own space of the piece: turn `vel` with its root). `launch { who, from, vel, g, t, to }`.
Shooting it or a signal on `in` sets it off too. `height(x, z)` = the floor on it. The present that travels is only there in the showroom.

| id | size (w h d) | triangles near / far | what it does | for the game |
|---|---|---|---|---|
| `jackbox` | 2.1 x 1.1 x 1.7 | 2.8k / 1.4k | a step until somebody stands on the lid: 0.6 s of winding, lid flies back (a jester snowman inside), the cushion throws you, then it packs itself away (4 s) | `to: [0, 0, 6]` where you land, `high`. `out` for 0.5 s at the throw |
| `drum` | 2.8 x 2 x 3.3 | 1.6k / 0.8k | every bounce within 3 s goes higher: 1.8, 2.9, 4.7 m. Shot, its two sticks play a roll and the last beat throws everybody on it | straight up; keep your own sideways speed |
| `zipline` | 2.7 x 3.9 x length | 2.7k / 1.4k at 9 m | jump at the candy bar and ride; bulbs light as you pass; a bell at the end, it lets go, the bar rolls home | `end: [x, y, z]`, `top`, `low`, `speed`. `mover.rider` hangs 1.9 m under `mover`; events `grab`, `let go { vel }`; `drop()` to jump off early |
| `springbox` | 1.5 x 1.5 x 1.5, up to 3.6 m | 2.5k / 1.2k | a present like any other until you step on it: up 2.4 m, stays 3.5 s, sinks. It overshoots by about a metre: jump then | `lift`; `mover { x, y (top), z, vy }` is a moving platform, `solids` move with it |
| `snowcannon` | 1.9 x 2.2 x 2.9 | 2.9k / 1.4k | walk into the padded muzzle: swallowed, nose up, breath held, fired after 1.7 s. Shot while empty it fires a snowball | `to: [0, 0, 14]`, `aim(x, y, z)`; events `load { who }` (hide him), `launch`, `ball { r: 2 }`, `spill` |
| `iceslide` | 1.6 x 4.8 x 6.8 | 3.8k / 1.9k | ladder up, slide down, the curl throws you about 2.5 m on. Eight slabs break one by one (2 hits); a gap drops the rider | `riders` live, `ladder { at, top, w }`, `slab(i)`, events `slide`, `gap`, `fall`, `launch` |

Sounds: `mech_lever`, `rs_pop`, `rs_squeak`, `impact_thud_a`, `pad_latch`, `pu_bell`, `launch`, `imp_glass_hit`, `br_glass`, `k_swoosh`.
Check: `node pieces/assets/_lib/tools/riders.mjs` walks a pretend player onto each and says where he lands.
Weak: the cushion hides the jester's face while it is up; ice slabs are see-nothing-through; the slide is a little over the far budget (1.9k).
Not checked on a phone, not tried inside the game.


## The arsenal
| id | size | triangles HIGH / LOW | what it does | how to wire it |
|---|---|---|---|---|
| `asset-polebeacon` | keg 1.2 m wide, 2.2 m; up 7 m | 4.9k (2 draws with ink) / 1.9k (1 draw); + bunting .2k, beam, effects 2 while they fly | thrown: bites the snow, screws itself in, five legs kick out, four tubes shoot up out of the first, the star fans open like a hand of cards, four pegs fire off with the bunting, the light flickers on. 2.2 s. FOLD runs it all back, BREAK takes it apart | `p.root.position` = where it shall stand; `p.fly([dx, dy, dz], .62)` = thrown from there, seen from its place; `p.onEvent`: `land`, `lit` (`ch.light(x, z, p.reach)`, 9 m), `out`; `p.fold()`; `p.solids` while it stands |

- Nothing is scaled: tubes slide, legs and star hinge. All of it hangs on one number, seconds since landing (`T` at the top).
- In the live game: `src/12qa_polebeacon.js`, one more thing on the sack's wheel (hold the grenade button, or H). Inside the bunting (4.6 m) he gets one chunk of health every 3 s; enemies are dazzled when it lights, then take 1 on every pulse (1.4 s). 30 s or 14 hits, then it folds / breaks. One per player. Numbers: `POLEB` and the row `SKK.pole`. Debug: `JAX.pole.throw()`. The street has no cheer map yet, so the circle shows only as bunting.
- In play: `pieces/lightsout.html`. Sheet: `images/feedback/push/assets/polebeacon.jpg`.
- Sounds that would fit: `br_snow` (bite), `impact_thud` (legs), `pad_latch` per tube, `pu_bell` (lit).
- Weak: the bunting has no ink and passes through walls and people; standing close, the star is above the picture. Not checked on a phone.
