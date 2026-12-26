# The camera, and everything that makes way for it

**Done (Dec 25, on main, not verified on a phone):**
- On foot, outdoors: `pieces/corner/santa/camera.js` (numbers from Cyanide's current main). The boom only gets shorter; with his back to a wall the picture begins at the wall's face, so nothing on his side is cut away. He is drawn as dots only when 70 % of him is covered for longer than .28 s. Monsters never vanish. The height finds itself. Among monsters: higher, horizon at a third, he left of the middle (`FIGHT`). A pole goes over his other shoulder, or the lens goes in front of it.
- Counted on the whole street up and down with full turns (153 s, upright, weapon in hand): dots came on 48 times before, 5 now; the world was cut away in front of his back 21 times, now 0. 15 times the lens passes the face of a wall he leans on. Frames with dots: 38 % before, 5 % now.
- The camera block in `assets/weapons/arm.js` is gone. Weapons set `C.aim`, read `C.beside`; `C.look = { pitch, k }` tilts the view.
- Diner: on the stool his own milk bottle goes to his belt and the weapon is put away before he drinks from the glass; both come back when he gets up (`assets/diner/sit.js`, `H.hand`). Sheet: `images/feedback/push/assets/built/diner_23_camera.jpg`.
- Rooms on an upright phone (Dec 25): lens `CAM.room` .62 instead of .74 (78 degrees high and 41 across, was 68 and 35) in every interior, decided only in `F.roomy` / `F.lens`; .5 s glide at doors, and out of the garage's wake-up scene. A room says it is one by `CAM.small`, `S.indoors`, `window.IN` or a box in `CAM.halls` (the garage, `street.html`). Where walls make way it steps back up to .5 m more, never past 4.4 and only where that leads to more room. Outdoors and sideways as before. `?lens=0.58` tries another one, `?lens=0.74` is the old one (the step back stays). In room files `wide: .74` means WIDER, not narrower: the junk garage (`loot.js`) already had .55 upright and keeps it. Sheet: `images/feedback/push/assets/built/camera_24_rooms.jpg`.
- The first look into a room (Dec 26): a room may set `CAM.first` (how much, what he sees first, where the lens stands, how long it is, where the thing lies in the picture); used by the club (`assets/club/play.js`, `FIRST`). Whoever sets it takes it away.

**Open, not begun:**
- The junk garage (`loot.js`) stays tight: its walls do not make way, so the lens hangs 1.6 to 2 m behind him between the things. A wider lens does not help there; opening its walls would.
- Driving (`assets/cars/drive/air.js`, used by `drive/index.js` and `fly/index.js`): everything over the road nearer than the car (`fade(k, full * room + 3)`) and every wall within .42 of that dissolves. In a 25 s drive with the plough something was dissolved in 198 of 250 looks, up to 91 % of the picture, because the lens stands in the houses. To do: keep the lens over the road instead of in the houses, then dissolve only what is within about 1.5 m of it. The big snowman is hidden within 9 m of the lens: about 2.4 m is enough.
- Rooms (`indoor()` in camera.js, `assets/see.js`): walls and ceiling still go away as before. To do: the same cut at the wall's face. Beside the tree in the old man's house the tree can stand between him and the lens (`assets/houses/towerroom.js`).
- Two things of the weapons sit on top of `C.place`: `look2` in `arm.js` (the sight in the middle while aiming) and the rise of 1.35 m in `milk.js` while he pulls a bottle back. Close to a house that rise can put a bulb of the light string right before the lens. To do: the rise inside camera.js, which knows what is in the way (weapons offers a flag for it).
- Close to a thick pole (under 2 m) with his back to it he fills the picture. Not looked at: landscape while fighting, roofs and long falls, the opening.

**Every place that hides something for the camera:**

| where | what | now |
|---|---|---|
| santa/camera.js `veil` -> body.js ghosts | he as dots | new rule |
| santa/camera.js `inside` | he is not drawn, lens under .8 m from him | kept |
| weapons/arm.js `pressed` | the world up to his back | removed |
| weapons/line.js | own veil while on a roof | as it was |
| see.js | walls and ceiling of a room he is in, street things while indoors | open |
| diner/lens.js, room.js, drivein.js | waitress, closet, lamps, two posts right before the lens | as it was |
| cars/drive/air.js, cars/fly/index.js | wires, poles, roofs, walls, big snowman | open |
| monsters/shop.js, toyshop.js, lotfight.js | shop parts; trees within 1.1 to 1.7 m | as it was |
| houses/flat, repairs, towerroom, kitchenroom, loot | furniture and walls the lens would stand in | as it was |
| houses/deliver.js, parked.js, place/index.js `swap`, zones.js | near and far copies (not the camera, but it pops) | placing |
| home/inside.js, opening.js, clockin/run.js, read/reader.js | their own scenes | as it was |

### Who has the picture, and nothing huge in front of it (Dec 26, after Colin's round in the diner)
- **One owner.** `C.owner` is `'room'` or `'out'`, never both. It changes when he crosses the door line, and changes back only `band` metres further (`see(A, { band: 1 })` in `assets/see.js`, `A.holds`). The change is ONE move of `CAM.glide` seconds from the last picture on the screen. `C.changes` counts them for tests. Inside, the room's camera is on a soft spring (`calm5`).
- **Things dissolve, `santa/clear.js`:** what is nearer to the lens than about half of the way to him, and what covers him, gets holes in dots. Every paint of the game that knows its depth (`in float vD`) can do it by itself; nobody has to mark anything. `cells()` reads the real shapes of what is placed, because many trees have no stop. Never dissolved: people, monsters (`S.foes`, `S.hunts`), the ground (`userData.ground`), a room's ceiling. It costs only while something is in the way.
- **Monsters never dissolve:** `passBy()` in camera.js. The lens stays before a monster that comes from behind; when there is no room left, one quick arc over its head (`PAST.hop` seconds). Measured with a nutcracker: over a third of the picture for .15 s at the longest (before: .90 s).

## The way round things (Dec 26, `WAY` in `santa/camera.js`; Colin: "a better smart cam that doesn't show buildings between him and the camera, or goes up and over them")
- Outdoors, ten times a second: where will he be now, in .25 s and in .5 s, and from which of 16 places (turned, steeper, nearer) is all of him to be seen then? The calmest free place wins; a new one only if clearly better and after .6 s (.25 s when half of him is covered). While he runs never turned more than 17 degrees, while he aims not at all. What is left dissolves (clear.js) or is cut at the wall's face.
- A tree has only its trunk as a stop; the plan counts its branches (`fir`), so it steps aside instead of climbing over it: a picture from straight above shows a free Santa and no world.
- People (`FOLK`, mailman, elf, old man) cost something when they stand near the lens or before him, and the lens is pushed out of them. With the full sack on his back he counts as thicker.
- A post behind him shortens the boom only if `BOOM.clear` (2 m, 2.6 with the full sack on his back) stays between him and the lens; else the lens stays behind the post, which dissolves. Before, it ended 1 m behind him, against his back or sack (Colin's `read_mail.jpg`, found by YARD). 576 views on the street with the full sack: 24 under 1.5 m before (measured without it on his back), none under 2 m now.
- The sack: 750 views on the street next to parked cars and posts, on his back, dragged and lying there: lens never nearer than 1.5 m to its cloth.
- The boom moves on a spring: no jerk when a wall shortens it.
- Rooms: every `see(A, ...)` holds its room until he is .4 m out of it (`band`), so the camera changes once at a door. Indoors the outdoor plan is off.
- `C.face(yaw)` starts clean, for whoever hands the picture back (cars, scenes).
- Measured in the first town, upright, computer only. 100 fixed views close to three houses: 2.2 % of him hidden before, .3 % now. The same 40 s walk round them: more than half hidden 7.4 % of the time before, 5.2 % now (most of the rest: his legs behind a low fence), sharpest jerk .17 m before, .14 now. Six interiors: one change at the door, none while swaying 30 cm on the threshold.
- Diner, on the stool (`TALL.sit`, `BOTH` in `assets/diner/lens.js`): nearer, tipped down; when Mabel talks near him both are whole in the picture.
- Not tested: phone, getting out of a car, the shop behind the toy shop, the garage gate. The plan costs about .3 ms ten times a second on the computer.

## At the wheel (`assets/cars/drive/view.js`, Dec 26)
One camera for every vehicle on wheels, its distance from the vehicle's length and its height from how tall it is. Behind the car and a bit above; does not move at all on a straight; turns with the car at once and looks up to 1 m into the bend.
**As in Cyanide (Colin, Dec 26: "I don't think the camera should be auto ... right stick left and right rotates the camera"):** it stands behind the car's NOSE, forward and backward alike, with a little lag; it never turns round by itself. The right thumb sideways turns it round the car; it goes back behind the nose only while he drives FORWARD and has let the thumb be for a second. Only a wall between lens and car lifts it. **The stick (all cars, Cyanide's CLASSIC):** sideways = the wheels, up = gas, down = brake, then reverse; wheels left and backwards = the tail goes left. Numbers: `EYE` in `assets/cars/drive/view.js`, `WH` in `drive/index.js`. In a car all his moves on foot rest (`rests` there: S.calm); his hat flies back to his head before he is through the door.
Getting in and out: it takes the angle of the walking camera over and gives its own back (`C.face`); the change of place is one ease (`J.k`). The sleighs keep their own camera (`assets/cars/fly`). Numbers: `EYE`.

## Four spots from the inspector's list (Dec 26)
Sheet: `images/feedback/push/assets/built/camera_spots.jpg` (above before, below after).
- **Garage, close to the side wall:** the lens was in the room, but the wall beside it dissolved in dots (too near) and one saw snow and the neighbour's house. `F.along()` finds a wall close beside the lens along which it looks; `clear.js` leaves that one whole. In a corner the lens also takes a step away from it and a step in (`CORNER5`).
- **Garage, his back to the front wall:** the garage switches the slanted beginning of the picture off, so pieces of the red front stood before the lens. Now `clear.js` itself leaves out what lies behind the wall's face (`F.face4()`).
- **Cinema:** the door frame stands out of the wall by a few cm more than the cut reached; pieces of it hung in the air. What stands out by less than `NEAR.face` goes with the wall.
- **Diner lot, firs:** gone already with the way round things; looked at upright and sideways in the running game, he is free. The lens under the snow came from how the tool had placed him.
- A wall it runs along pushes the lens out first, then the wall behind it is looked for from there (before, only the first one counted).
`tools/inspect.mjs garage` now opens with `tap=0`: with the first picture on, the camera stood still and the tool saw nothing else.
- He himself (the `him` root given to `clear()`) is never cut by these rules: his body is its own model beside `S.man`, and the first try opened his head.

## How much of him does one see? (Dec 26)
`tools/seen.mjs <place>` stands him on a grid through a whole room (every .5 m, 8 directions) and counts his pixels in the finished picture against his pixels with nothing else drawn; in the garage also how much of the picture shows the outside. `node tools/seen.mjs sum <folder>` adds the parts up. Views in which less than half of him is seen, old camera and new:

| | views | before | now |
|---|---|---|---|
| garage | 948 | 80 | 0 |
| child's room | 112 | 8 | 0 |
| living room | 648 | 5 | 2 |
| trailer, inside | 592 | 34 | 0 |
| street beside the trailer | 1368 | 0 | 0 |
| diner | 744 | 1 | 0 |
| together | 4412 | 128 | 2 |

Read it right: the tool puts him down at each spot and counts the very first picture. There the old fault (a wall not yet in the list) is at its worst; in play it lasted 12 pictures at most. Garage pictures of which a tenth or more shows the outside: 50 before, 0 now. Child's room and garage were counted again with the final code, the other rooms before the last small changes (`CAM.low`, the garage's margin), which do not concern them.

Left: living room -13,-17 and -13,-17.5 looking 4.71 (no room behind him, the lens is in his body, he is not drawn). Garage, the first moment: the swing of his sack shoves him into the corner by the front wall, he is half in the picture for that moment and some of the outside shows. A first count was wrong: the tool itself emptied the list of clear.js. Always compare its pictures with its numbers.

- **A wall that is switched on just now was missing in the list** of things that may dissolve (`clear.js` looked round every 12th picture only) and stood whole before the lens until the next look. Now everything that is switched off is watched, and the list is made anew the moment one of them comes on.
- **The light edge round a thing he can use stayed** when the thing dissolved: a pale sheet at the fireplace. Now it dissolves with it (`rim()`).
- **In a hall (the garage) the rule of the small rooms** (`back()` in `camera.js`): back through the wall behind it only as far as the picture shows nothing but the room. Where there is no room the lens comes nearer and higher and he stands nearer to the middle (`NEAR6`). It may still stand a little behind a wall, the picture then begins at the wall's inner face.
- Jumps on the same garage routes: 18 larger than 8 cm per picture (before 23), the biggest 16 cm (before 14).

For whoever takes pictures with a tool: `clear.js` does nothing for a copy of the camera and nothing for a picture into a buffer. `tools/seen.mjs` shows the way round.
- **A low ceiling** (`CAM.low`, world height, null = none; set by `assets/home/inside.js` in the child's room): the lens never goes above it, eased at the door. Above it the picture began at its underside and was black there. `clear.js` leaves a ceiling at that height whole.
- **`box.corner`** (toy shop, `assets/houses/repairs.js`): the corners of the picture count for the ceiling too, not only its middle, for a room one sees at a slant. A strip of roof and sky was in the picture there. A tiny corner can still show at one spot.

## The wall with the door does not pop (Dec 26, `assets/fade.js`)
- Colin: "I was just talking about a small little fade instead of a pop" (the first try dissolved everything and stuttered: taken out again).
- Only the wall with the door, the leaf and what hangs on them goes and comes in our dots, `FADE.time` = .25 s, both ways, back again when he turns round halfway. Room, street, snow and lamps switch in one picture as they always did, behind that wall.
- `see(A, { door: [...] })` = more parts that belong to that wall outside (sign, awning, a whole house front). Rooms with `see()` and a part `door` have it by themselves. Not in Santa's house, the old man's house, trailer, kitchen (they swap when the camera is already through the wall) and not in the garage (open hall).
- How: a thin copy over the same numbers with holes in its paint; the real part answers "not visible" while the copy is on. The rest of the room keeps its paint. The paint is mixed when he is within about 14 m.
- Club: `EDGE` in `room.js` (garlands, claw machine, shelf) comes when the wall has gone, so that it stays at what the room costs anyway.
