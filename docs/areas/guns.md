# SILENT NIGHT GUNS & TACKLE

`street.html?guns=1` (`&spot=inside`, `&spot=door`, `&spot=street`). Set `assets/guns/`, zone `pieces/town/z_guns.js` (not joined to the town yet). Pictures it is built after: `images/feedback/push/block/1_block.jpg` (the leftmost shop), `2_guns.jpg` (inside). Sheets: `block/guns_1.jpg`, `block/guns_2.jpg` (the stuffed room, the lady, things that answer, the range). It stays a small shop you squeeze through: 7 x 6.2 m, counter at a third, one way about 1.5 m wide round everything in the middle.

| file | what |
|---|---|
| `plan.js` | every measure: doors, window, counter, board, trophies, roof, places for the lady and the reindeer |
| `shell.js` | walls (one part each: the camera takes away the one it stands behind), floor, ceiling, two doors, what stops you |
| `things.js` | everything that stands and hangs in there; what a hand can move is a part of its own |
| `stuff.js` | what stands in the way and hangs over his head: double shelf, carousel of lures, bin of snowballs, snowman half out of air, crates, sledge, runner, wet prints; canoe with lights, net, snowshoes |
| `lady.js` | the lady: sits, knits, looks |
| `front.js` | the house from the street, roof, sign, deer, a bit of street (`o.street === 0` leaves that out), `front()` = the simple form for far away |
| `light.js` | the painted light: `LIGHTS` inside, `LAMPS` outside |
| `yard.js` | THE NUGGET, the shooting range out the back: yard, targets, chalk, crank |
| `touch.js` | what answers in the room, the guns he takes off the board |
| `room.js` | puts it together; what is shown when |
| `plates_ask.py`, `plates.py` | the painted surfaces |

- **Walk in without loading:** front and room are one asset. The room is hidden while the door is shut and he is outside.
- **Side walls are blind**: neighbours of Main Street may stand right against them.
- **The guns on the board are his own** (`GUNS5`: bauble launcher, icicle crossbow, toaster, snow blower), from `assets/weapons`. There is no cork gun in there (`cork.js` is the chimney).
- **Light:** the counter is the brightest place in the room, read from the door. Many lamps near each other: `bake` (`assets/diner/light.js`) stops at 1.6, above that its curve went dark again.
- **Who comes later:** spot `deer` (before the counter, looking at the board). No stand-in. `A.come('lady' | 'deer', body, { step })` stands a body in its place, gives back what sends it away.
- The snow and the wet road come from `assets/club/ground.js`: `grounds({ wall, snow, glow, mirror })` makes them for any house.

## What answers (`touch.js`)
Tap, his hand is on it first (`assets/touch/reach.js`), recorded sounds. Numbers at the top of the file.
- **Bell**: palm on the knob. `A.answers.rung` counts; the lady may listen to it later.
- **Trout**: pushed in, half a second of nothing, then he sings one line and beats time (`SONG` = when the mouth opens; `audio/gu_trout`, `tools/sfx_guns.py`).
- **Box of floats**: dragged over the edge, nine floats roll away, his boots kick them. Back on the counter after 40 s, when he is not in the room.
- **Seat**: shut and open.
- **One gnome** turns his head after him while out of the picture; back in it he hangs there as ever. Another one every time.
- **Guns on the board**: ONE gun all the way (`TAKE`): his right hand closes round its carrying handle, lifts it off, turns it on the way to him, the left hand comes to the foregrip, he weighs it, lets it down to his side. There the weapons take it over at exactly that place: `ARM.adopt(name, matrix, 'Body')`, asked between two pictures, when his bones are as they were last seen. Measured with all four, one after the other: hand-over under .1 cm and .1 degrees, never more than 2.2 cm and 1.8 degrees from one 60th to the next. The hook stays empty (`A.taken`).
- **Rifle, pair of pistols, belt gun** (from WEAPONS, Dec 27): rifle and pistols hang where the two stand-ins (`irons.js`, gone) hung; the pistols come off together, one in each hand, the sack goes down first (`PAIR` in `plan.js`; `ARM.adopt` takes a second matrix for the left hand). The belt gun lies in the right bay of the counter on red cloth, its pane stands pushed aside; he takes it out from the front, first towards him, then up (`IN`). No price on these three. The shotgun (from WEAPONS, `shotgun.js`) hangs lower left and is taken like the four; he stands a little to its right (`ASIDE`), the bauble gun hangs over it at the height of his head. Hand-over .4 cm, 1.5 degrees.

## The lady (`lady.js`, body `pieces/corner/people/gunlady.py`)
Colin's own model. No clips: seat, back, head, arms and ten fingers are set every frame, numbers in `KNIT`. Arms begin at `Arm`, the shoulder joints are never turned. She never gets up. The option `lady: 0` leaves her out.

| he | she |
|---|---|
| comes in | head up, needles go on |
| touches something | needles stop, she looks, they go on |
| rings the bell | a long look (3.6 s) |
| takes a gun off the board | a needle points at the back door, her eyes stay on the knitting |
| has hit all gnomes and comes back in | one nod |
| swings, throws, shoots at her | she ducks, the little rack beside her takes it; she looks at the rack, then at him |

- The scarf hangs over the counter and grows .6 of its length in four minutes. It starts anew with every load of the page.
- She is in `FOLK` with `dodge`: nobody aims at her, nothing meets her. No voice yet; it would hang on the same moments.

- **Never still** (`KNIT`, `CURL`, `THUMB`): every joint of every finger has its own angle in every frame. Between two rows one of these: she drums on the counter, little finger first; holds the piece up; pulls more wool. Breath, weight from one side of the stool to the other, the head with its hair a little late. Her eyes are painted, there are no bones in them: she looks with her head.
- She sits at the end of the counter by the door (`LADY`), so that he does not cover her when he comes in.

## The camera in here
`CAM.small.box.tight = true` (numbers `TIGHT` in `pieces/corner/santa/camera.js`): the lens never leaves the room, it comes closer and up over his shoulder. `solid: true` in `see()` keeps the walls. Both are switches, another room gets it with these two words. The yard has the first one too. **He never leaves the picture** (`TIGHT`, `HOLD`): the tighter the place, the higher and the wider the lens, looking down on him, and his head is held inside the picture whatever moves the lens. The walls of a tight room never get holes (`clear.js`). `box.gates` = its doors (`{ at, open }`): while one is open the lens goes through it, after him or backwards before him, below the lintel; a wall with `kept: () => true` in `see()` stays meanwhile. Checked in all four corners and at both doors, upright and sideways: he stays in it; the lens uses the front door only when it looks about straight through (`street: true`), and folds behind him on the way in from the street.

## The Nugget (`yard.js`, item `guns/yard`)
- An asset of its own, laid with the shop (`o.yard === 0` leaves it out), drawn only while its door is open or he is in it. The camera comes out with him, so nothing of the shop has to vanish. The street's own snow is pushed under the yard's (`sink` in `room.js`, `ground()` in `z_guns.js`).
- Five gnomes, six cans, five baubles on a wire, a tin deer on a rail: `AIMS` in `plan.js`; how they fall: `RULE` in `yard.js`.
- It answers shots itself: `A.ray` (where one goes in), `A.strike` (what it does). `A.aims()` tells the guns what is worth aiming at (one line in `assets/weapons/shots.js`, any asset may have it).
- Every hit is a chalk stroke on the slate, 45 fit, then it is wiped. Nothing on the screen. One gnome left standing for a second: he lifts his hands.
- **Crank** at the right end of the plank: his hand goes round with it, everything comes up again. Its button is there only when something lies.
- Not saved: score and guns taken are gone after loading the page again.
