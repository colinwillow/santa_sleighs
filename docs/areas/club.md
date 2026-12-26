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
| `play.js` | what one can do: milk, spotlight, pianola, snow machine, the act, breaking things |
| `front.js` | the outside, and `club/club_far` (only the front, for when he is somewhere else) |
| `plates_ask.py`, `plates.py` | the painted surfaces |

Places for Gloria: spots `gloria_mark` (the tape cross) and `gloria_curtain` (behind the curtain).


## To do in there
- **Bar stools and booths** (diner too): he climbs, `assets/diner/climb.js`; each hand and foot that carries him stays where it is. While he sits the camera goes round to his right (`VIEW` in `play.js`), during the act so that the stage stands free.
- **Milk:** hand button on the stool = he slaps the bar, the machine pours, the glass slides, he catches it. The second of every three goes past him and breaks, a new one comes by itself. Every glass: more swaying, a hiccup, `CAM.swim`; after every third he nearly falls off. It wears off, and on his feet he is always sober.
- **Spotlight:** hold the hand button under it. **Snow machine:** kick it, then four flakes. **Pianola:** on and off; it starts the act.
- Glasses, bottles, jug and hat fly and break; they are back when he has gone out.

## The act, and Gloria
`A.club.show()` starts it: curtain, light, cough, one strand falls. When her model is there: `A.club.star = { come(A, mark, curtain), step(dt, t), gone(), time }`: come = the curtain is open, with her two places, step = every frame, gone = the end, time = how long she stays; then no strand falls. `A.club.pile(n)` = how many sweaters lie there, 1 to 5. She stands on spot `gloria_mark`, waits on `gloria_curtain`.

## In the town
`pieces/town/z_club.js`, not joined. It says at the top what has to be added where. Tried on free ground behind the street: asleep, dozing, awake and back, eight times, nothing grows.

## Numbers (a computer without a graphics card, no phone)
84 views upright and 84 sideways, inside, outside, door open: at most 113,000 triangles and 55 draws.
