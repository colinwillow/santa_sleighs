# THE LIST: how it is made (`street.html?list=1`)
What it has to be: `docs/THE_LIST.md`, the pictures in `images/feedback/push/naughty/`, and `docs/ARCADE.md`. Code: `assets/list/`. All numbers: `numbers.js`.

| file | what |
|---|---|
| `page.js` | puts it together, the thumbs, sounds, lights |
| `fly.js` | flight, the eye, the lock, rockets and parcels |
| `sleigh.js`, `crew.js`, `radar.js` | tub, crate, stove pipe, headphones; the two in it; the device |
| `sight.js` | the ring on the screen, the same as the one on top of the device |
| `house.js`, `wreck.js` | a house cut into about 80 pieces from the start; how it goes up |
| `blaze.js` | the fire of a house: nine small ones in a row, smoke that breaks up, burning pieces |
| `owner.js` | who comes flying out of the door |
| `deal.js` | a street out of a number: houses, plots, names, what they did |
| `board.js` | the clipboard at the end |
| `kids.js` | the last twenty seconds: kids, quilts, stockings, the seats on the stern |
| `street.js` | ground, lamps' light on the snow, trees, the rows behind, the diner |

## Thumbs
Left flies. Right up: rocket. Right down: parcel. They load apart, so both hands can be full.

## What had to be right
- **The bang has to be in front of him.** At flying speed the house was behind the lens before it went. So: no lock nearer than 21 m, rocket and fuse short (`ROCKET`, `BLOW.boom`), he takes the foot off while a rocket is on its way (`FLY.ease`), the eye leans to the target (`CAM.glance`), slow for .3 s at the bang.
- The owner is out before the house goes (`BLOW.out` before `BLOW.boom`), always. Nobody is ever inside.
- Pieces lie down flat and stay. Nothing shrinks, nothing fades.
- The screen shakes only for a whole house (and a little for a rocket into a green one).
- Limit 170,000 triangles: a house behind the lens is not drawn, from 30 m on it has no thin lines, from 42 m on no outline (`far` in page.js).
- **Nobody talks** (Colin, Dec 28: "If they say anything it's gotta be funny"). Walter only has his old man's noise for the fist. The files li_* stay unused until he has heard new lines.
- Fire: `assets/fx/boom.js` (`Z.F.at`, `Z.F.small`), the same as everywhere. No drawn stars, rings or discs.

## Dec 28, after his notes on the first film
- **Murray loads** (`crew.js`, `DO` = parts of `ROCKET.load`): head down, hands on his ears; round on his knees over the back of the bench; takes the next rocket, the same one that stood there, carries it, pushes it half in; round again, sits, looks over the edge. With a red house in the sights he covers his ears beforehand. He used to spin because a turn by hand was added every frame: the mixer only writes bones that the clip moves. `take` and `give` take it back.
- **Fire:** no large balls. One large ball is a smooth globe that hangs there. The order is the titan's (`END.fires`) at house size: `BLAZE.fires`, 2.5 to 4.6 m each, one after the other. Then about 100 small dark balls that thin out, 9 burning pieces with trails. After the bang the sleigh stays slow for about a second (`relish`).
- Pieces that come near the lens are bent out of the middle (end of `wreck.js`).
- Two houses at once: about 170,000 triangles, 62 draws at 390x844, measured.

## Streets, levels, again
`?list=1&seed=7&level=3`. Seed, level, score, best: `assets/arcade/`. Sixteen houses are built once (`POOL`), a street puts 13 or 14 of them on fourteen plots, seven or eight of them red; nothing is loaded in between. We have four grown-ups, so each red house beyond the fourth is somebody's second one (`SECOND`: "Karen's guest house: no guests. ever"), and nobody is home there. Levels turn one screw each, in turn: faster, one house more, 10 seconds less (`SCREW`, `level`). Porch lights only; clues in the yard from level 4 are not decided, their place would be `deal.js`.
The clipboard: ticks, crosses with the name ringed, a question mark for whoever was left out, the sum, three stamps (60 %, 85 %, everything without a mistake). One tap writes the rest at once, the next tap is the next street; with no stamp it is another street of the same level.

## Fuller street, steadier bangs (Dec 28, producer)
- The red ones are spread along the whole street (`even` in deal.js). Every house that goes up warms Murray: he loads faster, from 1.65 s down to 1.15 (`ROCKET.warm`, `least`). An autopilot hits a house every 2.2 s on average; between two bangs there are 1.5 to 7 s, between any two hits never more than 5, most when it has to turn round at the end of the street.
- **What pays for it** (`shell` in house.js): while a house stands, its insides, cut faces and the beams for afterwards are not sent to the graphics chip, nor what looks down or lies against a wall; far away also no crumbs; pieces that have come to rest go without the side they lie on. Same mesh, only another list of corners, so nothing is swapped that one could see. People from 3 m on in fewer triangles (`fewer.js`).
- Measured at 390x844: two houses at once 150,000 triangles, 67 draws; four at once 162,000; with the kids mostly under 170,000, for moments 176,000 (level 1, two houses still burning) and 171,000 (level 6); houses at level 6 once 180,000 for a moment (two houses going up and an owner close by); brought home 130,000. Let the page run 2.5 s before measuring: the lighter people are loaded late.

## The kids (`kids.js`, `KIDS`)
Start: all houses done, or 20 seconds left, and no rocket in the air and no house about to go. Then no rocket leaves the pipe any more: Murray shakes his head, a quilt with pillows lies over the crate, beside it stands the pot of cocoa. Seconds left over count as points.
- Up to four come off the roofs of green houses that stand at least 15 m from a burning one: the warm air over the roof fills the cloth. The others drift in from the hill. A lantern hangs in the ropes, so one finds them.
- He flies past, within 3.3 m they hop aboard; from 14 m on they paddle towards him. Aboard: blanket, mug, they sip, wave, bounce at every new one. Murray turns round and counts. The lens goes back a little so that all fit.
- Whoever is missed comes down in the yard of a green house, sits in deep snow and waves. The cloth lies down beside him.
- The clipboard counts them in hats: ticked, or up to the chin in snow.
- **Why they are in the air:** toys hold those roofs. A soldier with a key in his back and a bear close in on the kid that stands there with the cloth over its head (a lantern, a blip on the radar); it lifts off as the sleigh comes flying, they jump after it, look up, reach too far and slide down over the side into the snow (`roofs()` in `home.js`, `TOYS`).
- **Where they sit:** low in the stern under the quilt, backs against the bench; Nick and Murray always stay in sight over their heads. The crate is taken away under the quilt.
- **Brought home** (`home.js`, `HOME`): a cut to the diner. The sleigh comes in low, one after the other hops down into the heap of snow before the lit door, grown-ups with open arms and hot mugs, the sleigh goes on empty, the lens goes nearer, then the clipboard. About 3.5 s; nobody stays aboard. Nobody caught = no such scene.
- Further than `KIDS.far` a kid is a plain figure (`kidfar`), owners are not drawn beyond 70 m.
- **Stand-ins:** the kids (big head, small body, open face, scarf under the chin) and the four grown-ups (`grown`). Colin models the real ones; a new kid goes into `kid()` with the same parts (body, head, armL/R, legL/R, scarf, gift, mug, wrap, heap).

## Pictures in the graphics card
On a phone 132 MB by `VITALS.tex` (peak the same; limit 150). It was 193: `LOOK.lean` is only set in `street.html` for the street itself, the pages of their own (list, slope, titan, road, chase, drift) have to set it themselves; the list does now. Count with `VITALS`, never from the scene: phones let the picture go once it is uploaded.
