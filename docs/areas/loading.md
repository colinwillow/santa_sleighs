# The loading screen when PLAY starts
Files: the play loader in `src/10_update.js`, `src/12zzu_late.js` (table `LATR`), `src/05zz_chimhouse.js` (Santa and his helpers learn the room light under the loader). Only in our own world (`HOMEW`); `?city=1` loads as before.

## Numbers
Same computer, headless, set to behave like an iPhone (shaders are not built in parallel). Not a phone: the share counts, not the seconds.

| | before (build 393) | after |
|---|---|---|
| loader | 34.2 s | 15.9 s |
| shader programs at the start | 267 | 151 |
| a minute of fighting right after the start: longest stop | 639 ms | 555 to 595 ms |
| the same minute: time lost in frames over 300 ms | 892 ms | 692 to 764 ms |

(A frame takes about 130 ms on that computer. The fight was run on a slower moment of it: loader 42.9 s before, 18.1 and 19.1 s after.)

That computer's speed changes from run to run. Before: 34.2, 36.7, 39.0, 42.9 s. After: 14.6 to 19.1 s. **As pushed (build 399): 20.6 s, and 21.3 s with build 397's changes. So count on about 40 % less, not on half.** Where the 5 s since 15.9 come from (KIT's new `wuLast` step, or the computer) was not measured: look there first.

## What the loader waits for
| step | before | after | |
|---|---|---|---|
| Santa's movements | 3.6 s | 2.1 s | each mirrored movement copied all of him, his coat's pictures written out as text included; now only his bones |
| the street | 2.0 | 2.3 | must be there |
| sounds, models | .4 | .2 | |
| pictures | 1.4 | .9 | |
| shaders | 1.7 | .3 | only of what can be seen at the start (30 instead of 94) |
| first drawings | 8.9 | 7.3 | the graphics chip finishes a shader at its first real drawing; the biggest piece left |
| fights, guns, loot, explosions drawn once | 16.3 | 1.2 | gone: 14 guns put in his hand one after the other, old enemies, a plasma explosion, fixed waits |
| things near him, also behind his back | - | 1.5 | new: up to 45 m, one after the other |

## Afterwards (`LATR`)
The rest is made ready in play, nearest first, one small step every .22 s: its pictures, its shader, one drawing of it alone into 16 x 16 points. It waits while a frame is slow. Hidden things with real light on them take the chip longest: only in a quiet moment (pause, READY, the way down a chimney, or he stands still with nobody near). What the street never shows (old city bricks, pedestals, barrels, far mist) is left out. `JAX.late` shows the counts; `LATR.on = false` turns it off.

## The chimney houses
They rise in play. `cottageLater` in `pieces/interiors/_lib/cottage.js` builds the same house (checked to the last corner) with a breath between its parts: longest piece 1.2 ms instead of 10 to 21. The chimney stack is still one piece (5 to 6 ms).

## Not done
The first time he takes out the shotgun the picture stops once for .6 s, the uzi .37 s (the other five guns: nothing to see). Before, the loader spent 4 s on having held all 14.
`12n_fracture` still loads two houses' breakable walls at the start of play. The first drawings (7 s) only get shorter with fewer kinds of material on the street.
