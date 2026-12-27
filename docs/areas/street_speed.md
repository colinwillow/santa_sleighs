# How the street loads and runs
Measured with `tools/street_load.mjs` (a line of 9 Mbit/s, 70 ms) and `tools/street_hitch.mjs` (30 seconds, walking and tapping), headless, on a computer without a graphics chip. **Not a phone: compare before and after, not the seconds themselves.** One run each, the seconds differ by half a second from run to run. 25 December.

| page | loaded until Santa can move | files | seconds | longest frame afterwards |
|---|---|---|---|---|
| `street.html` | 3.29 -> 2.45 MB | 31 -> 36 | 5.7 -> 5.0 | 81 -> 13 ms |
| `?inside=1` | 4.15 -> 3.31 MB | 80 -> 84 | 8.0 -> 7.5 | 26 -> 20 ms |
| `?drive=plough` | 4.20 -> 3.36 MB | 98 -> 102 | 8.8 -> 8.4 | 31 -> 17 ms |
| `?place=1&empty=1&layout=feud` | 4.27 -> 3.43 MB | 58 -> 64 | 5.4 -> 5.1 | 118 -> 70 ms |
| `?hunt=1` | | | | 62 -> 15 ms |
| `?arm=1` | | | | 88 -> 44 ms |

The usual frame takes 2 to 4 ms there. The longest frame is the game's own time in it; what the graphics chip does by itself is not in it.

## The opening, `?opening=1`
Measured with `tools/street_opening.mjs`, which plays it from the title to the first monster. Only the page's own work counts, nothing is really drawn. Before and after making the first round ahead of time:

| part | longest frame | frames over 16 ms |
|---|---|---|
| title (he only looks at the sign) | 88 -> 63 ms | 14 -> 42 |
| he walks up the street, the first round is made | 81 -> 31 ms | 24 -> 4 |
| into the house | 12 -> 22 ms | 0 -> 3 |
| under the tree | 30 -> 23 ms | 1 -> 1 |
| out again, everybody appears | 26 -> 26 ms | 1 -> 1 |
| the walk back | 14 -> 20 ms | 0 -> 1 |
| the first fight | 11 -> 9 ms | 0 -> 0 |

Loading: 9.9 -> 7.9 s, the same 4 MB. The title now takes 7 seconds to make everything; who taps earlier gets the rest in slices on the way, and the round is only set up when all of it is there.

Other starts, seconds until Santa can move, once their own files come along: `?drive=plough` 8.4 -> 7.0, `?inside=1` 7.5 -> 6.8, `?place=1...` 5.1 -> 5.4 (no gain).

## What was done
- **People's files:** clips in 16 bit instead of 32 (error under .003 degrees), Santa 1.11 -> .63 MB on the line, mailman .67 -> .40, neighbour .56 -> .36, old man .33 -> .23. `tools/rig/slimglb.py`; `tools/ship.sh` does it by itself for every new .glb in `pieces/corner/`.
- **The noise picture:** `noise.png` .75 MB -> `noise.webp` .37, three grey pictures one under the other.
- **Everything at once:** the files are fetched together from the list in `pieces/corner/title/load.js`, not one after the other as the code asks for them. `node pieces/corner/title/files.mjs` tells what is missing in the list. A file missing there still loads, only later.
- **The neon sign lights up letter by letter at every start**, not only with `?title=1`. `?shot=1` goes without it.
- **Big pictures that come while he plays** go to the graphics chip in strips, one a frame: `picture(url)` in `pieces/corner/strips.js`. Used for the plates of all sets and for the people. New big pictures: use it too, never `new T.Texture(image)` in the middle of play.
- **Shaders:** all made before the first look. People differ in numbers, not in `#define`s, so nobody new needs shaders of his own. Santa's see-through dots are ready before he first walks behind something.

- **Every start knows its own files:** `pieces/corner/title/starts.js`, written by `node pieces/corner/title/files.mjs`. Run it after adding files that load at the start.
- **Made ahead:** `await ahead('monsters/gnome', null, opt)` (`assets/kit.js`) makes one while nobody minds; the next `make()` of the same thing with the same options gets it at once.
- **Building rests by itself:** while he plays, `make()` works at most about 6 ms a frame, without `PAUSE`. One `build()` cannot be cut in two: a big one still takes its time in one go (sleigh 60 ms, big snowman 60 ms, most monsters 15 to 30). Make those ahead.
- **The builder itself** is a third faster (the street 480 -> 320 ms). 440 things compared number by number: the same.
- **Weapons:** the round picture on the button does not wait for the graphics chip any more; the map of the street for shots is made in slices.
- **One shadow for the whole first round** instead of one for each monster.

- **Pictures asked for while loading** go to the graphics chip at once, not at the moment they are first seen; late ones in strips. **People who come while he plays** wait off the stage until their shaders are made. Start with a weapon (`?arm=1`): longest frame 69 -> 14 to 19 ms.
- **The ground for the boot prints** is read back without waiting (`santa/tracks.js`).
- The first moment of a layout (`?place=feud`), once 70 ms: now 4 ms.

## Triangles in the picture (Dec 25)
Street with Santa, no monsters, `pieces/corner/zones.js`. Before -> after, phone upright (across is about 6,000 more at the start, otherwise the same):

| he stands at | up the street | back down the street |
|---|---|---|
| the start | 152,000 -> 115,000 | 131,000 -> 59,000 |
| 12 m on | 125,000 -> 107,000 | 131,000 -> 94,000 |
| 20 m on | 129,000 -> 85,000 | 147,000 -> 131,000 |
| 30 m on | 126,000 -> 66,000 | 152,000 -> 125,000 |
| 45 m on | 125,000 -> 51,000 | 154,000 -> 117,000 |

- **Snow under snow is gone:** 12,000 triangles of the heaps lay inside other heaps, where nobody can look.
- **The street is cut into pieces along its length;** what is not in the view is not drawn, for any camera. Right before each picture, so nothing comes late when he turns.
- **Far pieces go without their fine parts:** outline shells from 16 m on, lines up to 12 mm wide from 21 m on (`FAR`). Side by side at most .22 % of the points of a picture differ visibly.
- Drawing calls: 26 -> 45 at the start, at most 49. Costs about 60 ms once while loading.
- Not reached: the goal of 120,000 when he looks back from 20 to 30 m on (125,000 to 131,000). Next would be a coarser second version of the near snow and the snow caps.

- **Around the street** (`pieces/corner/land.js`): the next streets, firs, hills and the factory's hill, for whoever stands on a roof. About 3,700 triangles in the view, so the start is at 119,000 and looking back from 20 m on at 135,000.

## The whole length under 170,000 (Dec 26)
The plain street and the opening walk, swept from the start to 62 m on, eight directions at each spot (phone held across).

| | views above 170,000, before | highest, before -> after |
|---|---|---|
| plain street, 272 views | 142 | 244,000 -> 167,000 |
| the opening, 120 views | not swept to the end (175,000 at the start) | -> 161,000 |
| the night (`?night=1`), 48 views | 0 | 161,000 -> 143,000 |

Phone upright: at most 154,000 (first 24 m) and 158,000 (opening). Drawing calls at most 161. The highest view swings by a few thousand, it depends on who happens to stand there.

- **`pieces/corner/afar.js`:** what stands far off is drawn in a simpler form of itself: things of the kit, monsters, the giant snowman, the title sign, the stretches of the street. Same pose, same paint, same moves. Only the picture gets it; the scene keeps the real shapes, so blows, shadows and hands notice nothing. `?afar=0` turns it off for a comparison.
- **The steps:** the real thing; from about 3 to 4 m a form with fewer corners and still its outline; from 11.5 m without the outline shell and the short strokes; far off without any lines. Street pieces: a form at most 8 mm off right beside him, coarser from 11 m and from 25 m. All numbers in the table `AFAR`.
- **In a crowded picture the distances come closer by themselves** (`tight`, slowly), and go out again in an empty one; a house or the title sign then takes the middle step even close by (`big`). So the steps are at 11 m in most places and nearer only where it is needed.
- **Lighter street (Dec 27):** the stretches are cut left and right of the road too (`street.js`, `zones.js`), so what is beside or behind the picture is left out; the country round about (`land.js`) likewise; from 60 m one more, coarser step (`AFAR.piece`, nearer in a crowd); in a crowd the outline of a stretch is simplified as well (it never was). Crowded picture, street alone, upright, from the playing camera: 61,900 to 53,700 at the start, 72,600 to 63,300 at z -14, 57,900 to 48,900 from the south; looking back north to south 1,400 more. About 10 to 20 drawing calls more. Where to cut: a big thing that stands in front (the pole at z -9.7) belongs to the nearer stretch, else it is drawn as coarsely as what is far behind it. The last stretch stays in one piece: santa's footprints need it (`mush.js` find()).
- **How the simple form is made:** edges are folded together one by one, always the one that changes the shape least. Eyes, spots and mouths keep their place. Made in the first seconds of play, 3 ms a frame. Until then the real shapes are drawn, so the first pictures may lie above the limit.
- **People** (`pieces/corner/people/far.bin`) bring two shorter lists of triangles, from 3 m and from 12 m. After a new `.glb`: `node pieces/corner/people/far_all.mjs <folder with node_modules>`.
- **Awake monsters behind the camera** were drawn all the time (they bend their own mesh, so nothing left them out). Now they are left out.
- The street is cut into nine stretches instead of four.
- Turning at once, a few frames lie above (up to about 175,000) until the distances have followed, a quarter of a second or so.

## A tap before everything is made
Played with `TAPAT=0 RUSH=1 node tools/street_opening.mjs` (he taps at once and does not wait anywhere): goes through to the fight, longest frame 61 ms. On a computer slowed down to a quarter (`SLOW=4`) he waits 2.5 s outside the house until the round stands, and single big builds take up to .35 s (the sleigh).

## Still open
- Never measured on a phone.
