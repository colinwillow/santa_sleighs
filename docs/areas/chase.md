# The truck chase (`street.html?chase=1`), step 1

Plan and his words: `docs/CHASE.md`. Code: `assets/chase/`. Everything one may want to tune is in `numbers.js`.

| File | What |
|---|---|
| `page.js` | the page: the back country's loop, light, snow behind the wheels, red light of the tail lamps, strokes on the road, sounds, the lens |
| `ride.js` | the truck drives itself: speed by bend, sway on its springs. The lens never shakes |
| `mount.js`, `gun.js` | the post with the two grips; the candy cane Gatling on it: aim, aim help, heat, strokes, fire at the mouth |
| `crew.js` | Nick with both hands on the grips (`clasp`), boots wide, a step when the gun has turned far; Roger at the wheel |
| `giant.js` | the nutcracker of `assets/monsters`, untouched, 2.35 times as big, galloping on fists and boots |

- **Thumbs:** right one sideways = turns the gun, up = fires. Left one sideways = he leans, up and down = higher and lower. While he fires, the help pulls to the nearest limb.
- **A limb** (two arms, two legs) takes `GIANT.limb` hits: painted wood flies off first, then the limb. One gone: he limps and falls back. Two gone: he topples, ploughs up the snow, the next one comes after `again` seconds.
- **Hat, moustache, jaw plate, coat** fly off too, but only limbs bring him down.
- **At the tailgate** he snaps: the gate is torn off once, he drops back.
- **Heat:** after about six seconds it stops by itself, smokes and cools for two.
- **Pictures and tests:** `CHASE.hands = { x, y, fire, lean, from }` are the thumbs; `from` = metres behind at which a giant begins.
- **Not in it yet:** milk button, ornament over the tailgate, kick, Nick blowing on the barrels, losing the truck piece by piece, waves, score, other toys, a second player.
