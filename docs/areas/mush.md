# Snow that gives way (`pieces/corner/mush.js`)

Colin, Dec 25: "Can we make the snow under his feet actually like mush and move?? Would that be too much cost??"

**First stage, for comparing: only the parking lot (`street.html?lot=1`), only Santa's boots, slide, roll, landing and slam.** Off: `?mush=0`, or the boot at the bottom right of the pause menu (`trial()` in `menu.js`) (kept in `santa.mush`). `?mush=flat`: the same paint, but the ground's points don't move.
Before (above) and after (below), Colin's camera: `images/feedback/push/assets/built/mush.jpg`.

Dec 26: also in front of the club (`assets/club/ground.js`). An exploding ball now tears a hole too (`assets/weapons/bang.js`), the burnt ground lies in it; `slam` also works when the middle of the blow is a bare wheel track with snow beside it.

## How it works
- A picture of 16 x 16 metres (512 x 512) travels with Santa: how high the snow lies, how churned it is. Boots and body press soft shapes into it and heap the snow up round them; each frame, snow that stands too steep slides back a little; then it closes slowly (half after some 40 seconds, all after two minutes).
- The street's flat snow (and the low mounds in the yard, up to 32 cm) is not drawn inside the window. One finer piece of ground lies there instead, points 10 cm apart near him, and takes its paint from a small picture of the same ground from above.
- `S.ground` is unchanged. Santa is only drawn 8.5 cm lower on snow. On bare road nothing gives way.
- Old boot prints, slide marks (`santa/tracks.js`) and the drawn crater (`assets/fx/strike.js`) step back where this is active; flying lumps and plumes stay.
- Others press in with `MUSH.press({ x, z, yaw, w, l, deep, rim, wet })`, called each frame while they push; `MUSH.slam(pos, k)`. All numbers are in the table `MUSH` at the top.

## What it costs (computer without a graphics chip, 390 x 844; not measured on a phone)
| | without | with |
|---|---|---|
| draws in the frame | 22 | 23, and 1 or 2 small ones into the picture while something moves |
| triangles | 28,199 | 35,401 (+7,200) |
| the game's own work per frame | | 0.1 ms, 0.3 ms at worst |
| whole frame, standing | 84 ms | 109 ms |
| whole frame, pressing | 85 ms | 118 ms |
| whole frame, 16 pretend monsters pressing | | 126 ms |

So the painting work grows by 30 to 50 % on this computer, where the processor does all of it. A phone's graphics chip divides the work differently: it has to be tried there before it goes to the main street. `?mush=flat` saves next to nothing here, so it is no real help for weak phones yet; a smaller window would be.

## Not done
Monsters, thrown ones, the car's wheels and the sack leave no hollows yet. The main street and the first night don't have it; the first night has only some 500 triangles to spare, so 7,200 must be saved there first.
