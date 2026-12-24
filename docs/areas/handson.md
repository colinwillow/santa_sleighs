## HANDOVER, Dec 24 (Santa Slays is paused)
One worker did these four. Everything is in the game and pushed; nothing below has been checked on a phone.

**Where things are**
- **Grab / carry / throw:** `src/12pb_hands.js`, `pieces/handson/_lib/`, the rest of this page.
- **Balloon rescue:** `docs/areas/rescue.md`, `src/12xb_balloon.js`, `pieces/rescue/_lib/`.
- **What a pixel costs:** `look.js` (`KL.lite`, `KL.near`, `KL.rest`, `KL.heroShade`: cheaper far away; raise `look.js?v=` in `src/00_core.js` after every change), `src/12zy_selflit.js` (`SLSHADE`), `src/07_player.js` (`HONES`, one-sided characters),
  `src/12f_prof.js` (`fcBox`, far cull). On the phone: `?speedtest=1` (`docs/areas/speedtest.md`).
- **First-time stops:** `wuLast` at the end of `src/12h_pool.js`: shaders that were patched after they were warmed are made again and drawn once under the loading screen.
- **Taps and swipes at a low frame rate:** `evNow` in `src/06_audio_input.js`: both sticks use the finger's own time; `tIn` is the game's time and is only for comparing with `player.jumpAt`.
- **The round by thumb:** `tools/thumbs/` (README). Real touch events only. Pictures: `images/feedback/push/thumbs/`, the earlier scripted rounds `images/feedback/push/round/`.

**Open**
1. The test browser died twice near the cottages (Target crashed / browser closed). Cause unknown; memory was flat in the run that was measured; not seen in the later runs.
2. Holding for the jet right after a jump was put on the right clock in build 401: not tested.
3. One frame of about 400 ms shortly after landing from the sleigh (new geometry, no new shader).
4. 3 of 13 taps on a hook star did nothing: the star moves with him, or the script was late. A blow is ignored while a slide is running.
5. Not checked by thumb: landscape, skates, grab and throw, co-op.
6. The hard-edged, cheaper shadow waits for his phone's `?speedtest=1` numbers; the soft shadow stays until he has seen both.
7. `pieces/handson/_lib/hold_an_end.patch` (grab one end of a ribbon): never run, nothing loads it.
8. `sit: 'mice'` captives were never looked at; captives stand in the old places, not chosen for the new street.

**First, when it goes on:** have Colin play builds from 397 on and say whether jump and swipes feel right; get his `?speedtest=1` numbers; then run `tools/thumbs` twice with browser logging on to catch open point 1.

---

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
- Not checked on a phone.

## In the live game: `src/12pb_hands.js` (default ON)
Sheet: `6_live_game.jpg`. Same `_lib`, no second system. Loose presents, parcels, baubles, snowballs, snow boulders, crates and candy canes lie by the start and in about 4 of 10
city cells (24 m); all numbers in the `HND` table. Broken ones come back after 45 s.
- **Prompt**: one glass button in the DELIVER slot, only when something is in reach (moves up when DELIVER shows). GRAB, then PUT DOWN; dragged = aim. E on a keyboard, X held on a pad.
- **Throw**: hands full = the right stick aims with the grenade's arc and ring, letting go throws, back to the middle = no throw. A swipe tosses at the nearest enemy (with a cane: swings).
- **Kick**: the melee swipe, when a loose thing is right in front and no enemy is within 2.4 m. Switch in PLAYER & MOVES: melee swipe or prompt button (`santa.hands.kick`). All off: `santa.hands`.
- The gun is holstered while his hands are busy and comes back after. A knock-down, roll, slide or grenade drops the thing.
- Thrown things hurt enemies, props and barrels. A thrown present that lands at a safe house's door is delivered (`dvLand`).
- **Co-op**: things have the same id on every phone; event `hn` (g grab, t let go, b broken, x refused), pose data `x.hn`. Two grab at once: the host refuses the second.

Checked headless with synthetic touches: grab, aim, throw (kills a snowman), kick, swipe toss, put down, knock-down. Red elf: palms 0 cm off all six things while running.
About .5 ms a frame with 14 things (desktop CPU). Co-op only with made-up messages, never two real phones. Not checked: real phone, sounds, brown elf in the game.

### Living enemies (sheet `7_live_enemies.jpg`, table `HNP`)
A part of an enemy near him becomes a thing that is still stuck on; the same GRAB button takes it. The enemy is held while he pulls, other toys cannot knock him off it.
- **Snowman**: either arm, while his middle ball is there. The arm is a club (melee swipe swings it). Right arm gone = he throws no more snowballs.
- **Tin driller**: the key, from behind, only while he has run down. Half a second later he falls apart.
- **Mouse parade**: any mouse but the drummer leaves the parade in his arms and can be thrown.
- The grenade button with full hands throws the thing, no grenade is spent. `window.HANDS.carrying` tells other parts that his hands are full.

### Deliveries, doors, places
- **One call for a delivery**: 12w `dvLand(point, 'foot')`. A present or parcel that he threw, kicked or put down asks it at every touch and once it lies still, before it can break (`hndGive`). THE ROUND wraps the same call.
  Tested in the game: thrown 6 m at a safe house's door, put down at a door: both counted once.
- **Chimney house**: a present that comes down on its flue fills the stockings (05zz `chhDeliver`), counts once and tells the friends. Beside the flue: no.
- **Front doors** of the breakable houses (12nb): the melee swipe in front of one kicks it in (`hndDoor`, sheet `8_front_door.jpg`). Walking into it still opens it too.
- **Places behind the arch**: `api.loose = [[kind, x, y, z], ...]` in the place's metres lays those things and switches HANDS ON on in there. Kinds: present, parcel, bauble, snowball, ball, crate, cane.
- **Co-op, enemy parts**: event `hn` `c` = it came off (every phone cuts it off its own copy, the phone that runs the enemy does the harm), `h` = hold him still. So a friend sees the arm, key or mouse, and enemies run by
  another phone can be grabbed too. Tested with made-up messages on one side only.

### Shoulder carry, first touch, door kick
- Things from 12 kg (times the character's strength) whose middle side is under 72 cm go up on the shoulder about half a second after the lift; one arm holds them, the view is free, he walks a little faster. Aim, throw and put down
  bring them back in front first. If one arm does not really reach round it, both arms keep it (`TUNE.sho.cost`; crate, keg and boulder pass for Santa and both elves). Numbers: `TUNE.sho`. An object can say `carry: 'hug'` to never go up.
- First touch: palm on the skin within 1 cm for all test things (the snow boulder was 5 cm off). `TUNE.slack`.
- Kick: the hips follow when the kicking leg is too short, so the right boot lands on the door as well (it stopped 18 cm short). Within about 1 cm.
- The cocoa keg now lies in the streets too.
- Checked on the new stocky Santa (test room and game use `santa_stocky.glb`; 'Santa, old body' stays in the test room): all ten test things and both boots, palms within 1 cm, the big crate's first push touch 2 cm. The body is measured from the skin, so `santa_body.json` is not needed.

## Next
