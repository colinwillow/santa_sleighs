# MEMORY: how much the phone may hold (Dec 28, after the game crashed twice on Colin's iPhone)

**What could come next, with numbers (a proposal): `docs/MEMORY_NEXT.md`.**

**Budget on a phone: under 150 MB of pictures (textures) at every moment, loading included.** Too much, and Safari closes the page without a word.

**Before anything with a new texture is pushed:** `node tools/mem/gpu.mjs 'town=3&karen=1' --phone` (about a minute). It behaves like his phone (finger, 3 points a pixel, small sheets), walks, waits until the number stands still, and prints now / highest / the biggest pictures by name. `small copies NO` in its line = the page loads the big pictures on a phone: wrong. `--all` = every address in `tools/mem/pages.txt` (about 25 min; add new addresses there), `--at=<commit>` = as it was then, `--pics=<folder>` = a still of each. Table of all: `docs/areas/speedtest.md`.

**Lean or not is decided in one place, `LOOK.lean` at the top of `pieces/corner/strips.js`.** A page of its own has nothing to set. **Somebody's paint** comes through `shared(url, o)`, never `picture()` (the same file twice = twice the memory), and goes back with `release(texture)`. Anything else big that is made while he plays: `room(mb)` first.

- 2048 x 2048 = 21 MB, with `{ type: T.UnsignedShort5551Type }` 10.7 MB; 1024 = 5.3 / 2.7 MB. Use the second for every picture without half-transparent parts.
- A set's `plates.webp` goes through `sheet()` (`pieces/corner/strips.js`). On a phone the small copy always stays, and the sharp one is only there for the sets that stand nearest, as many as fit under `SHEETS.most`. Nothing to do for new sets, but they need their `plates_s.webp` (`tools/small.py`, `ship.sh` does it).
- **People** (Dec 28): files under `people/` and `mailman/` that come through `picture()` or `shared()` are exchanged for a small copy by themselves as soon as nobody who wears them is within 24 m, and are sharp again from 17 m (`FOLK` in `pieces/corner/strips.js`). Once round the town: 137 MB at the highest, 184 before. **Walk the whole ring when measuring** (`--s=60` or more): a short walk at the start does not find such things.
- Load a picture when it is wanted, `dispose()` it when it is not (`assets/garage/undress.js` shows how).
- Sound: a minute in mono is 10 MB once unpacked. Every recording is unpacked only once, whoever asks (`assets/vitals.js`).
- Live numbers: `VITALS.tex`, `.buf`, `.rb`, `.audio` (MB), `VITALS.textures()`. `?lean=0` = as on a computer, `?lean=1` = as on a phone.

## After a crash: the log (`assets/alive.js`)
The page writes a small record about once a second (`localStorage santa.alive`): address, version, seconds, last steps, fps, draws, triangles, shaders, MB of pictures / buffers / sound, heap where the browser tells (not on the iPhone), mistakes, graphics lost. Closing, reloading, leaving or hiding the page marks it as fine. If it was not marked, the phone killed it: the record goes into `santa.crashlog` (the last 6), the pause menu shows a small cracked bauble at the top right, a tap on it opens the log, COPY copies all of it.
The next three good visits (a minute of play each) run leaner by themselves: `window.LEANER`, 100 MB instead of 138 before a sheet may become sharp, the picture at 1.5 instead of 2. `?leaner=0` / `?leaner=1` by hand, `?crash=1` shows the bauble for a try.
In code: `ALIVE.note('what is being done')` for a big step, `ALIVE.now()` for live numbers.
