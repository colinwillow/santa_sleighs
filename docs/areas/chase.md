# The truck chase (`street.html?chase=1`)

Plan and his words: `docs/CHASE.md`. Code: `assets/chase/`. Everything one may want to tune is in `numbers.js`.

| File | What |
|---|---|
| `page.js` | the page: the back country's loop, light, snow behind the wheels, red light of the tail lamps, strokes on the road, sounds, the lens |
| `ride.js` | the truck drives itself: speed by bend, sway on its springs. The lens never shakes |
| `mount.js`, `gun.js` | the post with the two grips; the candy cane Gatling on it: aim, aim help, heat, strokes, fire at the mouth |
| `crew.js` | Nick with both hands on the grips (`clasp`), boots wide, a step when the gun has turned far; Roger at the wheel |
| `chaser.js` | what every giant toy has in common: running, lanes, hits, losing pieces, limping, leaping over a fallen one, biting. `M.fold` leaves parts out of his meshes for good and paints others burnt |
| `nutcracker.js`, `spider.js`, `snowman.js` | the three toys, models of `assets/monsters`, untouched |
| `bed.js` | crate, sack, milk, the brass that collects in the bed |
| `assets/fx/roar.js` (WEAPONS') | the gun's sound: `GUNS.truck`. page.js calls `ear.step(a round left, motor)` every picture; under the bang of a nutcracker it dips (`BURST.dip`) |
| `glow.js` | the barrels glow when hot. The fire at the mouth is WEAPONS' `assets/fx/muzzle.js`, size = `GUN.fire` (metres) |
| `frame.js` | the iron frame that is left of the nutcracker |
| `come.js` | THE WAYS IN. Nobody pops into the picture (Colin, Dec 28): `leap` out of the woods, `roll` the shut present, `snow` under the bank and out, `stand` like decoration beside the road. Always from outside the picture (`hidden` in page.js) or from under the ground; beside a bridge nobody comes. `ways` in each toy's file, numbers `COME`. A third toy only where the picture has room (`HORDE.room`) |
| `edge.js` | what flies past beside the road: heaps of snow, stumps, young firs, broken fence, wooden arrows. `EDGE`; five draws, at most about 5,000 triangles sideways, 2,000 upright |
| `fireworks.js` | toy rockets out of the burst nutcracker, some land on the road |
| `BURST` in numbers.js | the fire when one bursts: nine small ones, one after the other. After a nutcracker: `HORDE.breath` seconds in which nobody new comes and the others drop back. He rolls to `GIANT.fall` metres behind the tailgate. Upright the lens turns to the group (`EYE.tall.see`) |

- **Thumbs:** right one sideways = turns the gun, up = fires. Left one sideways = he leans, up and down = higher and lower. While he fires, the help pulls to the nearest limb.
- **The gun is a machine:** half a second to wind up, then it blasts: Nick is pushed back and fights it, the tail of the truck is pushed, the barrels glow, brass everywhere. Let go: it runs down and smokes. Too hot: a blast of steam, he kicks the post.
- **The nutcracker:** every `shed` hits a piece flies (hat, moustache, coat ..). `frame` hits: a burning frame that still runs. `end` hits, or two limbs gone: he trips, rolls over, explodes, fireworks. Only then: slow motion (.3 s), the lens shakes, the snow wave lifts the truck.
- **Spider and snowman:** `limb` hits for a limb, `need` limbs or `end` hits and they fall.
- **At the tailgate** he snaps: the gate is torn off once, he drops back.
- **Heat:** after about six seconds it stops by itself, smokes and cools for two.
- **Pictures and tests:** `CHASE.hands = { x, y, fire, lean, from }` are the thumbs; `from` = metres behind at which a giant begins.
- **Not in it yet:** milk button, ornament over the tailgate, Nick blowing on the barrels, losing the truck piece by piece, waves, score, the T. rex (waits for Colin's model), a second player.
- **Limits, one whole loop by script:** upright 161,600 triangles, 136 draws; sideways 178,500, 176. Not tested on a phone.
