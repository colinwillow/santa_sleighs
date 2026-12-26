# SILENT NIGHT GUNS & TACKLE

`street.html?guns=1` (`&spot=inside`, `&spot=door`, `&spot=street`). Set `assets/guns/`, zone `pieces/town/z_guns.js` (not joined to the town yet). Pictures it is built after: `images/feedback/push/block/1_block.jpg` (the leftmost shop), `2_guns.jpg` (inside). Sheets: `block/guns_1.jpg`.

| file | what |
|---|---|
| `plan.js` | every measure: doors, window, counter, board, trophies, roof, places for the lady and the reindeer |
| `shell.js` | walls (one part each: the camera takes away the one it stands behind), floor, ceiling, two doors, what stops you |
| `things.js` | everything that stands and hangs in there; what a hand can move is a part of its own |
| `front.js` | the house from the street, roof, sign, deer, a bit of street (`o.street === 0` leaves that out), `front()` = the simple form for far away |
| `light.js` | the painted light: `LIGHTS` inside, `LAMPS` outside |
| `room.js` | puts it together; what is shown when |
| `plates_ask.py`, `plates.py` | the painted surfaces |

- **Walk in without loading:** front and room are one asset. The room is hidden while the door is shut and he is outside.
- **Side walls are blind**: neighbours of Main Street may stand right against them.
- **The guns on the board are his own** (`GUNS5`: bauble launcher, icicle crossbow, toaster, snow blower), from `assets/weapons`. There is no cork gun in there (`cork.js` is the chimney).
- **Who comes later:** spots `lady` (the stool behind the counter) and `deer` (before the counter, looking at the board). Her stool, knitting, coffee and card are there. No stand-ins.
- The snow and the wet road come from `assets/club/ground.js`: `grounds({ wall, snow, glow, mirror })` makes them for any house.
