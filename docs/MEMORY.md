# MEMORY: how much the phone may hold (Dec 28, after the game crashed twice on Colin's iPhone)

**What could come next, with numbers (a proposal): `docs/MEMORY_NEXT.md`.**

**Budget on a phone: under 150 MB of pictures (textures) at every moment, loading included.** Too much, and Safari closes the page without a word.

**And everything together on a phone: under 300 MB, pictures + buffers + sound + render targets, at every moment** (Dec 28: his iPhone closed the page at about 410, with the pictures at a permitted 130). The lap (`node tools/frame/lap.mjs`) prints it in the column "MB all" and writes TOO MUCH; on the phone it is in the numbers behind the frame rate. The screen's own picture comes on top and is in no count: by reckoning about 34 MB at density 1.5, 60 at 2. Shares: pictures 140, buffers 90, sound 55, targets 15.

| whole lap, Dec 29 | pictures | buffers | sound | all | all before (Dec 28, evening) |
|---|---|---|---|---|---|
| the start | 101 | 52 | 42 | 205 | 214 |
| before the club | 108 | 42 | 53 | 214 | 296 |
| in the club, the most | 140 | 52 | 60 | 262 | 357 |
| where he began, at the end | 97 | 52 | 65 | 224 | 382 |

Reached on this machine, in phone mode (sound: `assets/reel.js`; buffers: STREET's `pieces/corner/chip.js`). Not checked on an iPhone. Outside the count: the script's own memory.

**Before anything with a new texture is pushed:** `node tools/mem/gpu.mjs 'town=3&karen=1' --phone` (about a minute). It behaves like his phone (finger, 3 points a pixel, small sheets), walks, waits until the number stands still, and prints now / highest / the biggest pictures by name. `small copies NO` in its line = the page loads the big pictures on a phone: wrong. `--all` = every address in `tools/mem/pages.txt` (about 25 min; add new addresses there), `--at=<commit>` = as it was then, `--pics=<folder>` = a still of each. Table of all: `docs/areas/speedtest.md`.

**Lean or not is decided in one place, `LOOK.lean` at the top of `pieces/corner/strips.js`.** A page of its own has nothing to set. **Somebody's paint** comes through `shared(url, o)`, never `picture()` (the same file twice = twice the memory), and goes back with `release(texture)`. Anything else big that is made while he plays: `room(mb)` first.

- 2048 x 2048 = 21 MB, with `{ type: T.UnsignedShort5551Type }` 10.7 MB; 1024 = 5.3 / 2.7 MB. Use the second for every picture without half-transparent parts.
- A set's `plates.webp` goes through `sheet()` (`pieces/corner/strips.js`). On a phone the small copy always stays, and the sharp one is only there for the sets that stand nearest, as many as fit under `SHEETS.most`. Nothing to do for new sets, but they need their `plates_s.webp` (`tools/small.py`, `ship.sh` does it).
- **People** (Dec 28): files under `people/` and `mailman/` that come through `picture()` or `shared()` are exchanged for a small copy by themselves as soon as nobody who wears them is within 24 m, and are sharp again from 17 m (`FOLK` in `pieces/corner/strips.js`). Once round the town: 137 MB at the highest, 184 before. **Walk the whole ring when measuring** (`--s=60` or more): a short walk at the start does not find such things.
- Load a picture when it is wanted, `dispose()` it when it is not (`assets/garage/undress.js` shows how).
- Sound: a minute in mono is 7 MB once unpacked on a phone. `assets/sound.js` unpacks only what is under 1.2 s beforehand; longer ones when they are first wanted, forgotten again after 90 s; loops over 12 s and all music in slices of 5 s (`assets/reel.js`). So: long things as a loop through `hum()` or as a `reel()`, never `decodeAudioData` on a whole song. Every recording is unpacked only once, whoever asks (`assets/vitals.js`).
- Live numbers: `VITALS.tex`, `.buf`, `.rb`, `.audio` (MB), `VITALS.textures()`. `?lean=0` = as on a computer, `?lean=1` = as on a phone.

## BUFFERS: the shapes on the graphics chip (Dec 28, after his iPhone closed the page on Main Street with 145 MB of them)
**Limit on the lap: 80 MB, and the third lap like the first.** `node tools/mem/buf.mjs` walks three laps as a phone (about nine minutes), a line for each place, and takes the highest moment apart: who owns how much, in which kind of numbers. `--laps=1 --at='Main Street'` = the owners there.

| | before (3d881add) | now |
|---|---|---|
| Main Street, first time | 136 | 68, on the way 77 |
| in the club | 162 | 50 |
| after one lap | 188 | 52 |
| after three laps | climbing up to 192 | 52, highest of all three laps 71 (Dec 29, with the real view) |

- `pieces/corner/chip.js`: three.js keeps every shape it has drawn once. Now a shape nobody has drawn for 3 seconds and that isn't near him comes down as soon as more than 52 MB are up, what isn't in the scene first, then what has not been seen for longest. The numbers stay in ordinary memory: broken stays broken, it goes up again by itself when drawn, and what he comes near to goes up beforehand, half a MB a frame. **Nobody has to call dispose() for a zone, and nobody may throw away an attribute's `array` after it has gone up.** `?chip=0` = off, to compare.
- A room behind a shut door: `S.chip.keep(root, () => metres)` (`pieces/town/room.js`).
- `warm()` goes through meshes that are drawn (`layers.mask`), not through the parts they were poured from: the gun shop was up there twice.
- What is left to save: positions and picture coordinates are 32-bit (42 of the 78 MB); in 16 bits the same would be half.

## What a frame may cost (Dec 28, after 16 to 20 pictures a second on Colin's iPhone in the town)
Megabytes and triangles were inside their limits and it still crawled. On this machine the time goes into script, mostly for things nobody sees; whether that is all of it on his phone only his overlay can say (row `rest`). So a frame has limits of its own. Measured with `node tools/frame/lap.mjs --base`, whole lap, numbers and history in `docs/areas/frame.md`.

| what | limit | where it stands (Dec 28, step 3) |
|---|---|---|
| script a frame, anywhere on the lap | 1.3 x the old street alone (`?street=1`, same machine, same run) | 1.2 to 2.7 x: NOT there yet |
| objects hanging in the scene | 3,000 | 1,100 to 2,200 with STREET's shelf |
| people whose bones move | 6, nobody beyond 25 m or out of sight | 1 to 4 |
| draws / triangles | 170 / 170,000 | 194 / 188,000 on coming out of the club (Main Street seen from there), else inside |
| shaders made for the first time while he plays | none that takes more than one frame | 40 ms on going into the club (the women), the rest beforehand: `warm.js` |
| work beside the loop (building, loading) | 2.5 ms a frame altogether, nothing in a fight | STREET, `pieces/corner/share.js` |

- What isn't in his zone or the one next to it is OUT of the scene, not invisible. Its solids, lamps and people go with it.
- Whoever asks all of `S.solids` looks first how far away a thing is (one subtraction), before sine and cosine.
- `S.ground` is asked hundreds of times a frame. Nothing in that row may reckon noise or loop over a list: a table.
- Never `scene.traverse` in every frame; if it must be, each material only once.
- `scene.updateMatrixWorld(true)` goes through everything and is for loading only.

## After a crash: the log (`assets/alive.js`)
The page writes a small record about once a second (`localStorage santa.alive`): address, version, seconds, last steps, fps, draws, triangles, shaders, MB of pictures / buffers / sound, heap where the browser tells (not on the iPhone), mistakes, graphics lost. Closing, reloading, leaving or hiding the page marks it as fine. If it was not marked, the phone killed it: the record goes into `santa.crashlog` (the last 6), the pause menu shows a small cracked bauble at the top right, a tap on it opens the log, COPY copies all of it.
The next three good visits (a minute of play each) run leaner by themselves: `window.LEANER`, 100 MB instead of 138 before a sheet may become sharp, the picture at 1.5 instead of 2. `?leaner=0` / `?leaner=1` by hand, `?crash=1` shows the bauble for a try.
In code: `ALIVE.note('what is being done')` for a big step, `ALIVE.now()` for live numbers.

## SENT IN ONE PICTURE (Dec 29)
Colin: "down to about 16 for a second". 10 to 18 MB of shapes went up in a single picture. Now at most about 5 MB on the whole lap, coming out of the club 3.7 in the measuring at the door (the street comes back over three or four pictures, far things last), 56 behind the loading picture. With the real view the most on a lap is 8.
- `corner/chip.js` sends a big shape row by row (positions, then colours ...), `CHIP.slice` MB a picture. `S.chip.ready(geometry)`: is it up there? If not it is on its way, ask again in the next picture. `blend.js` waits for the new form that way before a change begins, `town/room.js` for the rooms.
- A room whose shaders are being built hangs in the scene invisible. Visible it was sent whole in the next picture (15 MB).
- The lamps' shadow sheets (`bakeShadow`, look.js) need points only: what is not on the chip goes up without colours and paint.
- Coming out of a door: what he saw there the last time is kept ready while he is inside.

## THE NUMBERS IN ORDINARY MEMORY (Dec 29)
three.js keeps every shape's numbers after sending them. Without help: 190 MB after the tap, 520 after one lap, 570 after two, still climbing.
- `corner/cold.js`: what nobody has read for 6 s is packed by the browser on the side (about a sixth is left) and unfolds by itself the moment somebody reads `attribute.array`. Nobody has to know about it. `?cold=0` switches it off. `cold(object, 'key')` for a typed array anywhere else that is only read.
- NEVER read `attribute.array` just to know its size, that unfolds it: `COLD.size(attribute)`.
- `node tools/mem/buf.mjs` has two new columns: raw numbers (folded ones count as small as they are, unpacked sound, 31 MB, is in there AND in the sound line) and objects. Three laps with the real view, at the end of each: 241, 245, 246. On the way 230 to 320 (first lap up to 389 on Main Street).
- **Limits, agreed with INSPECTOR:** all together 300 MB stays what it always was: sound + pictures + shapes on the chip. Raw numbers have a line of their own. **150 is not realistic, about 200 at rest is** (without the sound that is counted twice): folded 65, animations 15, weapons' table of the street 16, packed sounds 14, what moves 13, tables in pictures 7, small things 10 make 140 before anything lies open, and what stands round him must lie open.
- **A part has no numbers of its own** (`stretch` in cold.js, used by `assets/pack.js`): they are a stretch of its house's one big array, handed out when somebody reads them. Before, 9,000 such views kept 70 MB of blocks that had long been folded.
- **Nothing unfolds in a fight:** what stands within 26 m of him, and what stands just beside the picture, is unfolded on the side beforehand and stays open (`COLD.around`, `beside` in chip.js). Measured with 40 blows and shots at each of four places: at most 4 ms in one picture. On the walk single pictures still wait, 45 ms the worst (first time into Main Street), 61 before.
- `COLD.soon(g)` before reading a lot; it gives a promise, or null when all lies open. However often it is asked, the work is done once (a version without that filled 9 GB in a minute).
- **The climb from lap to lap is gone.** Four laps, at the end of each: raw numbers 301, 301, 301, 301 MB, objects 169, 173, 174, 175 MB. Before: 7 to 8 MB of objects and up to 28 of raw numbers more every lap. What had long been thrown away was still held by: the shelf (`town/shelf.js`, 33 things a lap; it holds loosely now), `S.leaves` (kit.js lets go of a door's leaf with its house), `chip.js` (remembers a number now, not the thing), the stand-ins of the shadow sheets (`look.js`), and by lists of enemies that had gone with their street: `voice.js`, `react.js`, `assets/diner/fight.js`, `pumps.js`, `slip.js`, `shell.js`. **Rule: a list of enemies or things for one's own notes is a `WeakMap`.** To look for such a thing: a heap snapshot after each lap, what is new, and who holds it.
- **CORRECTION, Dec 29: until today `tools/mem/buf.mjs` never tapped START.** He walked, the camera stayed at the title for the whole lap. Every lap table from it before Dec 29 (highest buffers 84 to 93 MB, most in one picture, raw numbers 183 to 295) is therefore not what Colin sees. The tool taps now and stops with a message when the camera is not with him. With the real view: buffers 46 to 52 standing, highest 77; most in one picture 6.2; raw numbers 280 to 396; pictures up to 144 inside the club. The comparison of eight views with and without folding had the same fault; done again with the real view: the same picture outside and in the club.
