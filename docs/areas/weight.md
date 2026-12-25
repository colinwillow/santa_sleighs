# How heavy is a start

`node tools/start_weight.mjs [names]`: megabytes over the line and seconds until Santa can move, on a line of 10 Mbit/s with 40 ms, nothing kept from before. Measured on a computer without a graphics card, never on a phone: compare before and after, do not read the seconds as his.

| start | MB before | MB now | s before | s now | heaviest now (KB) |
|---|---|---|---|---|---|
| start | 0.97 | 0.97 | 0.9 | 0.9 | images/start/title.webp 181, images/start/things.webp 97, images/start/sleigh2.webp 93 |
| opening | 4.02 | 2.47 | 8.0 | 6.2 | pieces/corner/santa/santa3.glz 577, pieces/corner/santa/santa3.webp 436, pieces/corner/art/noise.webp 361 |
| night | 6.43 | 3.26 | 10.6 | 7.2 | pieces/corner/santa/santa3.glz 577, pieces/corner/santa/santa3.webp 436, pieces/corner/art/noise.webp 361 |
| delivery | 7.91 | 3.84 | 14.4 | 9.0 | pieces/corner/santa/santa3.glz 577, pieces/corner/santa/santa3.webp 436, pieces/corner/art/noise.webp 361 |
| diner | 6.96 | 2.85 | 11.3 | 6.0 | pieces/corner/santa/santa3.glz 577, pieces/corner/santa/santa3.webp 436, pieces/corner/art/noise.webp 361 |
| town | 11.48 | 3.97 | 15.3 | 6.5 | pieces/corner/santa/santa3.glz 577, pieces/corner/santa/santa3.webp 436, pieces/corner/art/noise.webp 361 |
| toyshop | 5.96 | 2.99 | 9.3 | 6.0 | pieces/corner/santa/santa3.glz 577, pieces/corner/santa/santa3.webp 436, pieces/corner/art/noise.webp 361 |

The town: part of it is the town worker's (far things follow by distance, docs/areas/place.md).
The start "Down the chimney" is newer than the table: 3.60 MB, 7.8 s, no value from before.

What makes it light:
- **Painted sheets come small first** (`plates_s.webp`, 768 x 768), the sharp ones follow one after the other from 1.2 s after he can move (`sheet()`, `sharpen()` in `pieces/corner/strips.js`). Each goes over in 16 strips with three quiet frames before every strip, never while a monster is within 25 m, not while the camera turns (it waits at most 3 s for that), and after any picture the game itself needs. They are the same megabytes in the end, only later. Kept on the phone from last time: sharp at once. The shooting tools always get the sharp ones; `?small=1` / `?small=0` forces it.
- **People come packed** (`.glz` next to the `.glb`); no such file or an old browser: the plain one.
- **The light files** (`pieces/corner/place/pack.js`) send every corner once. Old files still work.
- The shelf pictures of the placing tool are only fetched when the shelf is open.
- `tools/ship.sh` makes the small and packed copies by itself when a sheet or a person changes (`python3 tools/small.py` by hand). An own new start: a line in STARTS in `pieces/corner/title/files.mjs`, then run it, so its files are fetched side by side.
