# HANDS ON: grab, carry, throw, push, kick, pull off

Test room: `pieces/handson.html` (`?who=santa|elf_red|elf_brown`, `&cam=SIDE`, `&slow=.2`). Sheets: `images/feedback/push/handson/`.
Left thumb walks. **Grab** = take / put down / push, **Kick** (with a stick in the fist: **Swing**), **Throw** = tap, or hold and pull for the arc.
Keyboard: WASD, E, F, mouse to throw, R starts over.

## One system, no special cases (`pieces/handson/_lib/`)
| file | what |
|---|---|
| `body.js` | measures ANY Mixamo body once (arms, legs, belly skin, palms, finger thickness) and has the bone tools. Nothing per character by hand except `strong` |
| `loose.js` | a thing = mesh + shape (`ball` / `box` / `can`) + weight. Flies, tumbles, rolls, rests. `lob()` = the grenade's own arc |
| `hands.js` | `Hands`: finds the hold, bends the body, reaches, lifts, carries, throws, pushes, kicks, pulls, swings. All numbers in `TUNE` |
| `stuff.js` | the ten things and the door as data rows |
| `foes.js` | `cut()` takes any part off an enemy whose parts hang on one bone each; key, snowman arms, mouse, stunned driller |
| `room.js` | the test room (controls, cameras) |

How it picks: up to 4 kg and small = left hand, pistol stays usable; up to 60 kg = both arms, slower and leaning back; up to 420 kg = pushed; more = no.
Elves have `strong: .6`. `thing.carry` or `thing.handles` overrule it (only the candy cane, the key and the arms name a handle: `at`, `axis`, `r`).

Order per frame: `undo()` -> mixer -> `pose()`. `tick()` runs before he moves and says what the legs may do. `undo()` is needed: Three's mixer
does not rewrite a bone whose clip value stands still, so edits would pile up.

## Measured (palm to hold, 120 steps/s, standing and running)
Carrying and pushing: Santa 0 cm, red elf 0 cm, brown elf up to 2.2 cm (crate). First touch: Santa up to 5.3 cm, elves up to 5.6 cm, brown elf and crate 10.8 cm.
Kick: planted foot slides 0 cm; boot to spot: crate 3 cm, bauble 2.5 cm, door about 10 cm short.

## Weak / open
- Elves reach the floor a little late (see above). The door kick should come closer.
- Kicking with full arms is switched off. Dragging backwards is only a push in reverse.
- The shoulder carry is not built. Sounds are the game's recordings, not listened to in this room.
- Not checked on a phone, nor frame rate.

## Next: the live game
Own part `src/12pb_hands.js` after `12pa_places`, own switch, small hooks: presents, crates, ornament balls, snowballs, doors. In co-op the host decides who holds what.
The grenade button belongs to THE SACK: agree on the slot first. Belly and rig belong to STOCKY BODIES: `Body.clear()` is the only place that reads the belly.
