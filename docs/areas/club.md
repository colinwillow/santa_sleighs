# THE NORTH POLE (the club)
Idea and pictures: `docs/CLUB.md`. Play: `street.html?club=1`, tile "The North Pole" on the start page. Set: `assets/club/`.

| file | what |
|---|---|
| `plan.js` | all measures: room 11 x 10 m, ceiling 3.2, floor lies .3 high, the horseshoe (`BAR.at(s)` = metres along it), stools, lamps, tables, door, windows, spotlight |
| `shell.js` | walls (each a part of its own, the camera takes away the one it stands behind), floor, ceiling, windows, door |
| `bar.js` | counter, foot rail, eight stools (six kinds), glasses and bottles |
| `stage.js` | stage, candy cane pole, tinsel curtain (8 panels), spotlight, snow machine, sweater pile |
| `things.js` | milk taps with cows, shelves, television, pianola, light strings, posters, betting board, coats |
| `fill.js` | what fills the room: low lamps and their picture in the counter, ceiling (stains, missing tile, garlands, fan), two tables, chairs, candy machine, crates, mop and leak, floor litter, things on the counter, Roger's place |
| `dive.js` | what makes it a dive: jukebox, claw machine, pinball table, photographs, reindeer, fish, pay phone, heater, pennants, fringed lamps (`lamp0..7`, one that comes between camera and Santa goes away), mirror ball with its moving spots |
| `dusk.js` | the light before the house, painted on when it is built: everything outside goes dark teal, then each triangle near a lamp is lit or not (hard edge); on the big walls and the pavement the pools are shapes of their own. `LAMPS` = the sources. The five real lights in `front.js` only add what falls on people and what flickers with the sign. The sky goes down to 66 % while Santa is near (`U.uSky`, back to 1 every frame) |
| `guests.js` | the guests: snowman (stool 0), Eddie (stool 1), Walter behind his newspaper in the corner. Eddie and Walter are the street's people with fewer triangles (`*_far.bin`, made with `pieces/corner/people/far.mjs`); they come when Santa is 12 m away. `TAKEN` = the stools he cannot have |
| `light.js` | the light, painted on once (`assets/diner/light.js` does the work, now for any room) |
| `room.js` | puts it together, what moves by itself, camera |
| `play.js` | what one can do: milk, spotlight, pianola, snow machine, the act, breaking things |
| `front.js` | the outside, and `club/club_far` (only the front, for when he is somewhere else) |
| `plates_ask.py`, `plates.py` | the painted surfaces |

Places for Gloria: spots `gloria_mark` (the tape cross) and `gloria_curtain` (behind the curtain).

Places for Roger (`docs/ELF.md`), at the dark right end of the bar, nobody there yet: `roger_seat` = top of the telephone books on the high stool, 1.02 above the floor; `roger_next` = the free stool beside it (`seat7`), Santa can sit there now with the hand button. In front of the high stool: six small glasses, a napkin, a pen (part `litter`).


## To do in there
- **Bar stools and booths** (diner too): he climbs, `assets/diner/climb.js`; each hand and foot that carries him stays where it is. While he sits the camera goes round to his right (`VIEW` in `play.js`), during the act so that the stage stands free.
- **Milk:** hand button on the stool = he slaps the bar, the machine pours, the glass slides, he catches it. The second of every three goes past him and breaks, a new one comes by itself. Every glass: more swaying, a hiccup, `CAM.swim`; after every third he nearly falls off. It wears off, and on his feet he is always sober.
- **Spotlight:** hold the hand button under it. **Snow machine:** kick it, then four flakes. **Pianola:** on and off; it starts the act, too.
- Glasses, bottles, jug, hat and the four chairs fly, glass breaks; they are back when he has gone out.

- **Pinball:** hit it, or the hand button: it rings, flashes, a ball runs. **Claw machine:** hand button, one try: it grabs, lifts, drops.
- **Guests:** when he comes in the talk stops and they look up; they drink, nod off, duck when he fights, clap tiredly after the act (`A.club.clap()`).

## The act, and Gloria
`A.club.show()` starts it: curtain, light, cough, one strand falls. When her model is there: `A.club.star = { come(A, mark, curtain), step(dt, t), gone(), time }`: come = the curtain is open, with her two places, step = every frame, gone = the end, time = how long she stays; then no strand falls. `A.club.pile(n)` = how many sweaters lie there, 1 to 5. She stands on spot `gloria_mark`, waits on `gloria_curtain`.

### Her body (step 1 of 4, Dec 26): `pieces/corner/people/gloria.js`, `?who=gloria`
- Made by `gloria.py` out of `models/raw/gloria_open.glb` (Colin's, never changed), clips in `gloria_clips.txt`, commands at the top of the file. In his own pose she looks exactly as he made her; only what moves is ours: bone axes like our other people, the trunk bends evenly, bangles, bows, buckle stay whole.
- `const p = await gloria(S, { at, yaw })`, then `p.go('walk')`, `p.walk(x, z, dt)`, `p.face`, `p.step(dt)` as with everybody (person.js). Clips: stand, walk, shuffle, twist, swing, yawn, bored, sit. No clip meant to be sexy goes in, and none in which she shows her back for long.
- `HANG`: belly, seat, hat, earrings, a spring each. Her chest and hair are firm on purpose.
- She can be hit like everybody (struck.js) and has the two lighter lists of triangles (`far.bin`).
- Next: the act (`A.club.star`), then knitting at the bar. She is in the club since step 3.

### Her number (step 3 of 4, Dec 26): `pieces/corner/people/gloria_act.js`
- `assets/club/guests.js` loads it when somebody comes near and hangs it in as `A.club.star`. Everything is a table at the top: `WAY` (where she stands), `CLIP`, `PULLS` (the four sweaters, faster and faster), `SAY`, `SHOTS` (what the seat sees), `TT`. 50 seconds.
- Feet: only the long walk is a clip. Everything else is planted feet that step when she has moved on from them (`STEP`), so nothing slides.
- The sweaters: `gloria_sweater.py` makes the shape (`gloria_sweater.json`) and knits the four patterns (`gloria_knit.webp`), `gloria_sweater.js` puts them on, pulls them over her head (`pull(i, k)`) and lets them fly to the pile. What lies under wool is not drawn at all, so nothing can poke through; meanwhile `B.kit.trim` tells `afar.js` to leave her alone.
- Seat view: when the curtain opens and no thumb has moved for .8 s, he sits at the front, a glass comes, his cigar stops smoking. Any push of a stick or a button gives the camera back at once. One close shot, her face.
- She goes home dressed: the first sweater goes on again before she turns her back to the room.
- Cost: 10,000 to 14,000 triangles and 5 to 7 draws while she is on (about 183,000 in the seat view, over the 169,000 of this page); nothing when she is off.

### She comes by herself (Colin, Dec 26: "I still have never seen Gloria ... I haven't seen her dance")
- `SELF` / `itself()` in `play.js`: 3 s after he is in the room the pianola coughs, shakes, clacks and plays; she sighs and goes, the lamp goes along with her; the curtain opens about 13 s after he came in. No hand on anything.
- Once a visit, whether he sits, stands or walks; again (after 1.6 s) when he sits down and she is at her stool. Not during a brawl. When she is done the pianola stops by itself, unless he started it with the button.
- He walks out in the middle: everything stops, she is on her stool, the next visit starts from the beginning.
- The seat view with its shots only when he sits or stands still, as before.

### Between two numbers (step 4 of 4, Dec 26): `idle()` in `gloria_act.js`, wool in `gloria_bar.js`
- She sits on stool 5 (`GLORIA` in `guests.js`; it has no back any more), feet on the rail, and knits the next sweater. The piece grows, every eighth stitch she draws wool from the ball on the counter. Santa can take the stool on either side; then she looks up at him now and then, and goes on.
- When the pianola is started she sighs, climbs down and walks round the end of the bar behind the curtain (`WALK`), about 16 seconds; `show.cue` waits for her (`star.ready()`). Afterwards she walks back and sits down again.
- What she carries and wears is `userData.alive`: the holes for Santa (`clear.js`) leave it alone, below the wool there is nothing to see.

## In the town
`pieces/town/z_club.js`, not joined. It says at the top what has to be added where. Tried on free ground behind the street: asleep, dozing, awake and back, eight times, nothing grows.

## Numbers (a computer without a graphics card, no phone)
84 views upright and 84 sideways, inside, outside, door open: at most 169,000 triangles and 59 draws. That is the limit: something new in here needs something else to go. Ways: 2.2 m between the stools and the side walls (1.5 m at the mop), 2.5 m and more elsewhere.

**Her way to the curtain and her weight (Dec 26).** From the pianola to the opening curtain 7 s (was 19): she is off the stool in 1.7 s and hurries (BAR.hurry); curtain and light begin while she is still walking (BAR.light, `star.ready`), she slips through behind it and stands there a second later. From 2.8 m away from Santa (back at 2.4) she is made of fewer triangles over the same points: `gloria_far.bin`, `gloria_far_ink.bin` (made with `far.mjs`), every second row of the wool. Worst view inside with her at the bar 166,000 triangles. On the stage she is always the full one: there it is about 178,000.

## The ground in front (Dec 26)
Colin: "it needs much better ground like image two has" (the lot). `assets/club/ground.js` lays the street's own living snow (`pieces/corner/mush.js`) from the wall over pavement and kerb onto the road: deep at the wall, a trodden path to the door, a plough ridge, four wheel tracks, bare places where cars stood and people walk. Numbers: table `SNOW`. The asphalt in the bare places is the street's own wet road, turned to run along the front, and only there do the lights stand on their heads (`uR` in look.js); red and amber lie painted and torn on the snow. The old black sheet, its diamonds and teal stripes are gone.
It comes with the asset: `place()` in `assets/kit.js` calls `lay(S, A, x, z, yaw)` where an asset has one, and it raises `S.ground` too. Inside the room it is not drawn. With `street: 0` (town) it covers only the pavement up to the kerb: NOT tried yet, the club stands in no layout. The mirror works only when the front faces along z.
Worst view upright: 115,600 triangles / 50 draws outside, 169,855 inside. Before / after: `images/feedback/push/club/ground_1.jpg`.
