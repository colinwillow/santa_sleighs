# God mode and the debug pages (pause button)

Colin, Dec 28: "We're gonna need a way for me to debug things and also a God mode ... have a God mode on, and once we get everything laid out we'll turn it off and I'll have to do the progression."

**One line switches it all off for everybody:** `DEV = true` in `assets/god.js`. False = no god mode by default, no pages in the pause menu, what was saved in his phone doesn't count. `?god=0` / `?god=1` for one visit.

## What it means
- On: every weapon and thrown thing, the garage door open, barriers in town open (drive or walk through: the test slope, no longer the drift road: that barrier opens by itself for a car, `pieces/town/pass.js`), the bag comes back to his fist when he is more than 24 m away from it.
- He can still be hit and fall over. "Nothing hurts" beside it is a switch of its own, off.
- Stays shut: boarded houses and the scrapyard barrier (there is nothing behind them yet). Karen's talk still comes.

## The pages (pause button, the small round buttons)
- **Go to**: `PLACES` in `assets/debug/places.js`. In town: no reload, he stands there with weapon and bag behind a loading picture until the houses round him are there. Everything with a `url` loads its own page.
- **Give me a car**: `VEHICLES` in the same file. It stands beside him with room round it. A sleigh he already has is exchanged.
- **Testing**: god mode, nothing hurts, frames, light (night, dawn, day), enemies on / off, send some, again here.
- **Performance** (the pulse, `assets/debug/perf.js`): the numbers, an overlay to leave on (a tap = more / less), switches, density, last crash.
  - fps = the last second, avg and worst = the last 60 seconds. ms = one picture; script = our own code, draw = handing it to the graphics chip. If both are small and ms is large, the chip itself is the slow one (then density helps). Megabytes: `VITALS` (`assets/vitals.js`). Heap: not on iPhones. Last crash: `assets/alive.js`, `assets/crashview.js` (MONSTERS). "While playing" = shaders made during the game, last = how long that picture's drawing took.
  - A switch leaves its thing out until Reset, also after loading; a `*` in the overlay says that something is off. Shadows: the sheet of the houses' shadows and his own; the long blue ones on the ground stay. People: not the monsters (Testing, Enemies). Far houses: from 28 m on. The one for effects also takes lamp light and some glass.
  - Off = nothing of it hangs in the game.
- By address: `street.html?town=3&at=street&karen=0&go=<id or x,z,yaw>&car=<id>`.

## A new place = one line
- A spot in town: `{ id, name, at: [x, z, yaw] }`; a room whose floor is higher than the street: a fourth number, the floor's height.
- A page of its own: `{ id, name, url: 'country=1' }`. If a barrier in town leads there: one line in `EXITS` with `to: 'country'`.
- Its small picture: `node tools/go_pics.mjs <id>` writes `images/start/go_<id>.webp`; or `pic: '<name>'` for one that exists in `images/start/`.

## Not there
- On the pages with their own world (slope, drift, test road) only god mode, nothing hurts and again work; from there a town place loads the town anew.
