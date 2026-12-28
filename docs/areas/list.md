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
`?list=1&seed=7&level=3`. Seed, level, score, best: `assets/arcade/`. Twelve houses are built once (`POOL`), a street puts 8 to 10 of them on ten plots; the next one stands in about 10 ms, nothing is loaded. Always four red ones, because we have four grown-ups. Levels turn one screw each, in turn: faster, one house more, 10 seconds less (`SCREW`, `level`). Porch lights only; clues in the yard from level 4 are not decided, their place would be `deal.js`.
The clipboard: ticks, crosses with the name ringed, a question mark for whoever was left out, the sum, three stamps (60 %, 85 %, everything without a mistake). One tap writes the rest at once, the next tap is the next street; with no stamp it is another street of the same level.
