# THE NORTH POLE (the club)
Idea and pictures: `docs/CLUB.md`. Play: `street.html?club=1`, tile "The North Pole" on the start page. Set: `assets/club/`.

| file | what |
|---|---|
| `plan.js` | all measures: room 11 x 10 m, ceiling 3.6, floor lies .3 high, the horseshoe (`BAR.at(s)` = metres along it), stools, door, windows, spotlight |
| `shell.js` | walls (each a part of its own, the camera takes away the one it stands behind), floor, ceiling, windows, door |
| `bar.js` | counter, foot rail, eight stools (six kinds), glasses and bottles |
| `stage.js` | stage, candy cane pole, tinsel curtain (8 panels), spotlight, snow machine, sweater pile |
| `things.js` | milk taps with cows, shelves, television, pianola, light strings, posters, betting board, coats |
| `light.js` | the light, painted on once (`assets/diner/light.js` does the work, now for any room) |
| `room.js` | puts it together, what moves by itself, camera |
| `plates_ask.py`, `plates.py` | the painted surfaces |

Places for Gloria: spots `gloria_mark` (the tape cross) and `gloria_curtain` (behind the curtain).
