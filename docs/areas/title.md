# THE TITLE SCREEN: a neon sign over our real street
Working name on the sign: SILENT NIGHT SHIFT (docs/VISION.md, The name: Colin's favourite, not final, so the words must be easy to change).

Colin, Dec 24, about the drafts in images/feedback/push/logo/: "I am picturing like a neon sign. You can build everything with our actual ... I was picturing disheveled snow on. It looks good like a diner vibe although I like our street scene." He likes 1 for "the neon sign with the broken light", 2 because "it shows the character and some more like background things", 3 "cause it's our scene". "Be kind of funny if the F in shift went out. Lol"

So: the sign of logo_1_motel, the company of logo_2_shop, the place of logo_3_simple. Built in 3D in THE CORNER, not a picture.

## What to build
1. **The sign.** An old roadside diner sign: rusty enamel boards, real bent glass tubes with holders and cables, an arrow with bulbs, the sleepy moon in a Santa hat. Red and warm yellow. Three words, stacked, a bit crooked. Messy snow: uneven heaps, a slab about to slide off, icicles, bare patches where the tubes are warm. It stands in the street as a real object.
2. **The light.** Each letter can be lit, dim or off by itself. Unlit tubes stay visible as grey glass. The glow falls on the snow, the wet road and Santa, cheaply (no new real-time lights if it can be painted or faked). No bloom pass unless it is measured and cheap.
3. **The gag.** Mostly everything is lit with small, irregular flickers. Now and then the F in SHIFT buzzes, stutters and goes out for a few seconds, then struggles back on. Timing makes the joke: not at once, not on a regular beat. One switch in one place turns it off and lets the G in NIGHT fail instead: the project keeps naughty gags off in the iOS version.
4. **The shot.** Our street, Santa and the bored snowman beside the sign, props around them. Santa is slumped and milk-drunk, using clips he already has (never Neutral_Idle). The snowman does nothing, except that once in a while his eyes slide over to look at the player. Portrait first, landscape too; the whole name readable on a phone, clear of the notch.
5. **Into the game.** Tap, and the camera glides from the sign down behind Santa and he can be played, with no cut and no reload. No helper text.
6. **The loading screen.** 3D cannot show before it is loaded, so this part must be very light: the sign's letters drawn flat, switching on one by one with real loading progress, or milk bottles filling up. Then it hands over to the 3D sign.

## Rules
- Its own files (pieces/corner/title/), opened with street.html?title=1 until Colin says it should be the normal start. Plain street.html stays as it is.
- The street's look, shader and limits stay: about 150,000 triangles in view, checked with pieces/corner/shot.mjs. Report the numbers before and after.
- Sound: a recorded neon buzz and flicker only, never procedural, after the first tap. If no good one is found, leave it silent and say so.
- Santa will probably be redesigned: his part must work with another model.
- Order: 1 and 2 first, then a sheet; then 3 and 4; then 5; then 6. Each one a small push.

## Where it stands (Dec 24): all six steps are in, shipped unverified (not tried on a phone)
Sheets: `images/feedback/push/title/sheet_1.jpg` (sign), `sheet_2.jpg` (the shot). All in `pieces/corner/title/`:
- `sign.js` the sign; `WORDS` at the top holds the three words. `letters.js` bends any A to Z word into tubes. `neon.js` glass and painted glow. `plates.py` the painted enamel.
- `gag.js` the failing tube and THE SWITCH (`NAUGHTY`); `?clean=1` shows the version with the G. `company.js` Santa's slump, the snowman's eyes, milk, shovel. `index.js` light on the street, camera (`VIEW`).
- Pictures: `node pieces/corner/title/shot.mjs out.png W H DPR "js"`; `TITLE.letter('SHIFT', 3, 0)` puts one letter out, `TITLE.joke.now()` starts the gag.
- `data.js` every number the 3D sign and the loading picture share: words, places, snow, `VIEW` (camera per format). Change the sign there and both follow.
- **Into the game** (`start.js`, times in `GO`): tap = the switch clunks, the sign jolts, 2.35 s glide while Santa turns round on his own feet. A pushed stick counts at once, a second tap skips the rest. The sign stays standing. The snowman walks home to the porch (`C.man(null)`) only while neither place is in view. Sound: a recorded spark from `audio/` when the bad tube fails, after the first tap; no recorded neon hum in the library yet, so none.
- `blocks.js` cuts the street into blocks (title page only) so that only what is in view is drawn: this pays for the sign. Still over 170,000 in landscape when he walks far back behind the start and looks at the sign (up to about 178,000 in landscape and 176,000 in portrait (over the 170,000 limit; around the start about 173,000 and 171,500; finer blocks were tried and did not help)).
- **Loading** (`load.js`): the same sign drawn flat, about 13 KB before the first picture; a letter per step of real progress (80 % bytes, 20 % building). After adding or removing files run `node pieces/corner/title/files.mjs` and fix `FILES`. `sheet_3.jpg` shows 5 and 6.
- The road's reflection of the letters is the `SIGN` part of the road shader in `look.js`, compiled only here; every streak has its letter's own light.
