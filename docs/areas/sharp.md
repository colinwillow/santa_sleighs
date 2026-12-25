# How sharp the picture is

`pieces/corner/sharp.js`, on by itself in `street.html`. The phone too slow for a second: the world is drawn a step smaller (2, 1.75, 1.5, 1.25, 1) and laid over the screen; Santa and whoever he fights (nearer than 9 m) stay at full sharpness, drawn on top against the world's depth. Runs fine again for 6 seconds: a step back up; if that was too early, down again and twice as long until the next try (at most 3 minutes). At the top step the picture goes straight to the screen, as it always did.

- **For a look at the phone: `street.html?fps=1`** (also with `&night=1`, `&town=1` ...). Bottom right: the step and the size of the world's picture; frames a second now, slowest second and longest frame of the last ten seconds; triangles and draws of a frame; how often the step changed, and the last three changes with their reason.
- `?sharp=1.5` holds a step, `?sharp=0` always the top one. The last step is kept in `santa.sharp`, so the next start begins there.
- A phone that shows 30 a second whatever one does (saving power), or whose computer part is the slow one: smaller does not help, that shows at the lowest step, and it goes back to where it was ("not the pixels").
- A phone that does not hand over the depth of a smoothed picture (asked once at the start) makes everything smaller together; the panel then says "(all)". For a look: `?sharp=1.25all`, or `?sharp=all` with the clock running.
- **New things: one line, no import: `root.userData.sharp = 1`.** The nearest three of those that are in view and nearer than 9 m are drawn sharp (`SHARP.many`, `SHARP.near`), the rest with the world. `= 2`: always, whatever the distance. It may change while playing. Has it already: every person (`santa/body.js`: elf, waitress, neighbours), every monster of `hunt.js` (the diner's guests too), the sack, the sleigh (1 parked, 2 while he sits in it, with the elf beside him). Not the vehicles of `?drive`. It costs full price, so only for what one looks at. Everything that measures lines or dots in pixels takes `U.uPx`, never the window's size: it is another one for the world than for Santa.
- Blots on the ground need `polygonOffset` (or stencil): then they stay with the world. Other see-through things near him are drawn on top, so that smoke in front of him stays in front of him.

Milliseconds per frame, headless browser, everything computed without a graphics card, 390 x 844 at 2 (compare the columns, not the numbers with a phone):

| | 2 | 1.75 | 1.5 | 1.25 | 1 |
|---|---|---|---|---|---|
| title | 574 | 539 | 557 | 411 | 350 |
| night fight | 537 | 513 | 451 | 346 | 275 |
| town | 400 | 396 | 308 | 252 | 206 |
| workshop | 711 | 683 | 547 | 491 | 385 |
| flight | 624 | 526 | 455 | 386 | 285 |

Picture: `images/feedback/push/corner/sharp.webp`.

# How big the picture is

`pieces/corner/screen.js`, a plain script first in the head of `street.html`, `start.html`, `assets.html` (a new page: the same line, plus the two `apple-mobile-web-app` lines). Started from the home screen, an iPhone sometimes reports a page that is shorter by the height of the status bar, and a strip at the bottom stays empty. Then `innerWidth` / `innerHeight` give the real size and `body` holds everything that is `position:fixed`, so nobody has to think of it: `inset:0` is the whole screen, `bottom: env(safe-area-inset-bottom)` is above the home bar. Everywhere else it does nothing. `?fps=1` shows "screen +59 393x852 of 393x852" when it had to help. Not checked on an iPhone.
