# THE LIST: how it is made (`street.html?list=1`)
What it has to be: `docs/THE_LIST.md`, the pictures in `images/feedback/push/naughty/`, and `docs/ARCADE.md`. Code: `assets/list/`. All numbers: `numbers.js`.

| file | what |
|---|---|
| `page.js` | puts it together, the thumbs, sounds, lights |
| `fly.js` | flight, the eye, the lock, rockets and parcels |
| `sleigh.js`, `crew.js`, `radar.js` | tub, crate, stove pipe, headphones; the two in it; the device |
| `sight.js` | the ring on the screen, the same as the one on top of the device |
| `house.js`, `wreck.js` | a house cut into about 80 pieces from the start; how it goes up |
| `owner.js` | who comes flying out of the door |
| `street.js` | ground, lamps' light on the snow, trees, the rows behind, the diner |

## Thumbs
Left flies. Right up: rocket. Right down: parcel. They load apart, so both hands can be full.

## What had to be right
- **The bang has to be in front of him.** At flying speed the house was behind the lens before it went. So: no lock nearer than 21 m, rocket and fuse short (`ROCKET`, `BLOW.boom`), he takes the foot off while a rocket is on its way (`FLY.ease`), the eye leans to the target (`CAM.glance`), slow for .3 s at the bang.
- The owner is out before the house goes (`BLOW.out` before `BLOW.boom`), always. Nobody is ever inside.
- Pieces lie down flat and stay. Nothing shrinks, nothing fades.
- The screen shakes only for a whole house (and a little for a rocket into a green one).
- Limit 170,000 triangles: a house behind the lens is not drawn, from 32 m on it has no thin lines, from 60 m on no outline (`far` in page.js).
- Skip and Pat have no voice yet (Colin has not picked one): they only shake the fist.
- Fire: `assets/fx/boom.js` (`Z.F.at`, `Z.F.small`), the same as everywhere. No drawn stars, rings or discs.
