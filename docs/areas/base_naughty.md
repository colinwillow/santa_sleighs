# BASE, NAUGHTY: the villains' outpost, in modules

`pieces/base_naughty/<module>/`. Built with `Rig` and `Puffs` from `pieces/weapons_naughty/_lib/` (`new Rig(seed, quality, 8)` = the same painter in metres; `W.local()` and `new Puffs(n, true)` = positions inside the module, so it can stand anywhere and at any turn).
Look: one big soot-black mass per module, brown stolen wood, a few red accents; mint only where fire burns, amber only where it was stolen. Everything leans.

## Rules for every module
- One 6 m cell, floor at 0, front +z. Walls 3 m high, gates 6 m wide. All stays inside the cell at rest (loose parts may fly out).
- About 12k triangles without ink, 2 to 4 draws. Cover, a height or a way round in each. `light(model)` gives whoever stands there its lamps.
- `outpost/` holds nothing of its own: a `PLAN` list of modules on the grid; moving solids are carried over every tick.

Triangles: body HIGH / LOW, then what HIGH really draws with its ink outline.

| id | what | moves | triangles, draws | in a fight |
|---|---|---|---|---|
| base-greatstove | the heart: a belt feeds stolen presents to a mouth that chews. `look(point)`: it stares at the nearest player; brows, chewing and heat rise with damage | CHEW ROAR HURT BLOW MEND | 9.2k / 7.6k, 15.6k, 4 | 15 hits: gauge pipe, stack, then the lid goes up and 4 presents come out (`state.dead`). ROAR: 1.5 s of mint fire about 5 m straight ahead, warned .7 s before. Trunks on the right: steps (.52 each) to a gallery at 1.65 m |
| base-presentcage | loot under a bent street lamp on a winch | SWING LOWER CUT OPEN DRAG MEND | 8.6k / 7.7k, 12.6k, 3 | 3 hits on chain or winch: it drops in half a second (`state.falling`: crushes). 3 on the grounded cage: lock off, presents out. `tow([x, y, z])` every frame drags it on sledge runners, `tow(null)` lets go; its solid is the last in `solids` |
| base-coalrail | track tiles and a train that runs by itself (2.6 m/s, 1 uphill, 3.8 down) | SWITCH TIP STOP MEND | 12.2k / 11.0k for 11 tiles + train, 18.7k, 5 | 4 hits stop the engine for 3 s. 3 hits tip a cart; empty it is a seat behind iron (`carts[i].seat`, `.vel`, `.empty`). `ram()` = plough position, direction, speed. Hit the lever: the switch turns. Raised track is walkable |
| base-doorgate | gate of seven stolen front doors | KNOCK OPEN SHUT MEND | 5.3k / 4.7k, 8.1k, 2 | opens in 4.4 s in the wrong order, the red door falls outwards on whoever stands there. 3 hits knock out ONE door: a hole to slip through. Hitting the bell = KNOCK |
| base-wallplanks | fence wall, ledge at 1.55 m behind it | BREACH MEND | 2.9k / 2.7k, 4.4k, 2 | 4 hits on the middle boards: a way through, 1.5 m |
| base-wallhouse | half a house in the wall | BREACH MEND | 3.7k / 3.6k, 5.2k, 3 | 4 hits on the boarded doorway; porch roof at 2.07 m is a ledge outside |
| base-wallcorner | corner with a stump turret, two mint eyes | none | 2.6k / 2.4k, 3.9k, 2 | arms to -x and -z, outside +x +z |
| base-crookedtower | shed on bedroom on boiler | ALARM MEND | 5.2k / 4.6k, 8.1k, 3 | decks at 1.6 and 3.26 m, jump by jump; 3 hits shoot the siren off |
| base-chimneytunnel | fallen factory chimney | COUGH | 3.5k / 2.9k, 5.9k, 3 | run through (2 m high), jump out of the hole, or walk on top (2.36 m). A hit: 2.5 s of soot |
| base-bulbgraveyard | twelve big dead bulbs | WAKE SLEEP POP MEND | 4.5k / 3.9k, 6.4k, 2 | cover of .9 to 1.8 m; one shot pops one |
| base-naughtyoutpost | all of it, 30 x 30 m | ROAR OPEN CUT CAGE ALARM KILL STOVE MEND | 118.7k with everything in view, 45 | see below |

## The rail kit
`import { railway } from '../coal_rail/index.js'` or `make({ rail: { tiles, carts, start } })`. A tile: `{ at: [cx, cz], from: 'W', to: 'E' }`, sides N (-z) S (+z) E (+x) W (-x). `alt` = a switch out, `join` = a second way in, `h` = height, `rise` = ramp (works in curves too, 1.5 per cell is the most). One way only, and it must close to a loop: at a loose end the train just stops.

## Who owns it
Same call as the nice base: `owner('NAUGHTY' | 'NOBODY' | 'NICE')`. A bent iron lantern in a pair of antlers (gate, tower, cage post) turns: mint grin, edge on and dim, amber star; the module's own fire follows. The stove is its own signal. Code: `_lib/sign.js`.

## The outpost
- `PLAN` in `outpost/index.js` is the map. Gate south. The train rings the stove, its east half raised beside the cage.
- Ways in, each tested alone by walking the solids: the gate, one door shot out of it, the loose panel of a plank wall and of a house wall, the fallen chimney in the back, the west flank past the tower and the graveyard, the gap in the east where the cage hangs.
- It knows three things: a hit wakes the siren (at most every 20 s), the stove stares at the nearest of `state.players`, and a dead stove means NOBODY owns it and the stolen bulbs light up.
- 150 solids, about .1 ms of script per frame here (not a phone). Modules out of sight are not drawn.

## Sounds that exist in `audio/`
Doors and panels falling `br_woodfall_1`, `br_wood_*`; chain, lock, cage landing `metal_clang_*`, `imp_metal_hit_*`, `metal_ping_01`; steps on decks `step_wood_*`. Nothing recorded fits the siren or the train yet. None are wired.

## Tried and dropped
- The stove's big pipe back into the drum: a mug with a handle. Now a crooked stack with a rain hat. Its feeding belt straight in front hid the mouth: now it comes in from the side.
- Additive light on the snow: turns cyan on lilac. Now painted mint with soft edges.
- A tipped sack under the cage: a clay pot. Now a coal bucket with mint fire.
- Bulbs without sockets: eggs. Red-brown wood and bricks: too cosy, now pulled towards soot.
- An outline that copies every bevel: 170k triangles for the outpost. Boxes now get a plain box as outline (`Rig` with unit > 1).

## Weak, not done
- From high up the yard is wide and a bit empty between track and walls. The towed cage does not stop at walls (the game must do that). Nobody was put on the decks yet: how a villain reads there is not checked.
- Not checked on a phone, not with real players, no damage numbers.

## THE RAID in the live game: PARKED (Dec 24), no code written yet
Plan: a row in `PLACES` (`src/12pa_places.js`, about 48 m wide: the unseen edge walls there are 40 m long, too short) with small hooks (own `make` that builds the modules over several frames, `tick`, `enter`, `leave`), everything else in a new part `src/12pr_raid.js`. Co-op event `raid`, key `santa.raid`. The host decides stove, siren, gate and cage; piece enemies already travel in the host's snapshot (`12p`).
Sounds looked at, nothing added to `audio/` yet, all CC0 on opengameart.org:
- Siren: "Storm & Siren" by TinyWorlds (a real flood siren in a storm, 86 s). "Sirens and Alarm Noise" by aquinn: the page does not say whether it was recorded.
- Steam: "Steam release sounds" and "Steam whistle" by bart: the pages do not say how they were made. "Steam boiler sound loop" is a SYNTHESISER by its own description: do not use. "Steamboat Engine Sound" only "resembles" one and its file says "Render To Sample": do not use.
- Fire: "Fireplace Sound loop" by PagDev (wood fire, 29 s).
- Still missing: a real small steam engine. Wikimedia Commons limits how often it can be asked: search slowly.
