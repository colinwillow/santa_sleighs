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

## What was done
- **People's files:** clips in 16 bit instead of 32 (error under .003 degrees), Santa 1.11 -> .63 MB on the line, mailman .67 -> .40, neighbour .56 -> .36, old man .33 -> .23. `tools/rig/slimglb.py`; `tools/ship.sh` does it by itself for every new .glb in `pieces/corner/`.
- **The noise picture:** `noise.png` .75 MB -> `noise.webp` .37, three grey pictures one under the other.
- **Everything at once:** the files are fetched together from the list in `pieces/corner/title/load.js`, not one after the other as the code asks for them. `node pieces/corner/title/files.mjs` tells what is missing in the list. A file missing there still loads, only later.
- **The neon sign lights up letter by letter at every start**, not only with `?title=1`. `?shot=1` goes without it.
- **Big pictures that come while he plays** go to the graphics chip in strips, one a frame: `picture(url)` in `pieces/corner/strips.js`. Used for the plates of all sets and for the people. New big pictures: use it too, never `new T.Texture(image)` in the middle of play.
- **Shaders:** all made before the first look. People differ in numbers, not in `#define`s, so nobody new needs shaders of his own. Santa's see-through dots are ready before he first walks behind something.

## Still open
- The first quarter second of a layout: 70 ms (the shaders of the layout itself).
- A weapon taken out for the first time: 44 ms (two shaders).
- `tracks.js` reads the ground back from the graphics chip at the start, about .1 s.
- `?inside` and `?drive` find their own files one after the other; in the list they would come together with the rest.
- Never measured on a phone.
