# INSPECT: finding picture faults by numbers

`node tools/inspect.mjs list` shows the places. `node tools/inspect.mjs town --spots 14 --part 1/7 --dirs 8 --out <folder>` walks spots he can reach, 8 directions each, and writes `<folder>/town.json` and `town.html` (cut-out pictures, worst first). Two spots a part is about a minute alone, three minutes with three runs at once. `--wide` = sideways, `--at " -1.4,-1.5" --face 3.14` = one spot (mind the space before a minus).

| Name | What it means |
|---|---|
| flicker | a hair's difference in the camera changes a patch: two faces in one plane |
| too close | faces so near each other that a coarse depth picture mixes them up. Often harmless |
| ink through | lines from behind a wall come through it |
| simple shape | the simpler shape of a far thing (`pieces/corner/afar.js`) looks different from the real one |
| swaps while still | triangles go down and up again though nothing moves |
| lens inside, back side | the camera is in something, or sees a wall from its wrong side |
| hole | nothing under the horizon |
| vanished | drawn in one direction, gone a little further round |
| in the air | a kit thing with nothing under it. Things on a wall are listed too |
| through a wall | a thing with corners more than 3 cm out on both sides of a thin wall. Two things inside each other, without a wall, are not found

Read with care: the tool PUTS him at a spot, so a camera fault there needs a second look in the running game. False alarms known so far: `simple shape` inside the garage (it hides walls for the game's own camera only), and `in the air` for things that are switched off at that moment. Not covered: two things inside each other, anything that moves, the slope (a page of its own), the second home, and what only a phone does (its own depth precision, heat, memory).

## Found and fixed (Dec 26)
- Walls with black cracks that come and go: `afar.js` kept the old paint place of a corner it had moved, and swapped simple and real shape to and fro in a crowded picture. Both fixed.
- `?garage=1` had no outside: `pieces/town/front_alone.js`.
- No ground at all round a building on its own page (diner), at the end of the delivery street, and slits at road ends: `pieces/corner/under.js`, snow 14 cm below everything.

**Dec 26, later:** Santa went black on `?gingerbread=1` a few seconds after the start: `street.html` had given him his weapons and `santa/free.js` gave him a second set, so his shader was patched twice and no longer compiled. Now a second set is only fetched when he has none. Look for `redefinition` in the console when a figure is all black. Roads that lead nowhere end under drifts (`place/empty.js`). Sheets: `images/feedback/push/inspect/`.

## Things in each other, and Santa in things (Dec 26)
- `INSPECT.inside()` in `tools/inspect_page.js`: every corner and edge of one thing that lies more than 3 cm inside another. In rooms use `{ raw: 1 }`: their furniture is drawn as one piece, the single pieces are on a switched-off layer. The street's own merged pieces (no names) are left out.
- `node tools/stuck.mjs icecream --only enter` stands him at the uses of a page (list: top of `tools/hands.mjs`), does what the button does and measures ten times a second. Not a fault by itself: legs in a car's body while he sits, a seat a few centimetres under him, a chimney he slides through. It sometimes stands him behind a wall (dark boards in the picture): ignore those. Uses that wait for something else first are not reached.
- `node tools/inspect_ride.mjs slope|road` rides and looks with the ride's own camera.
- `node tools/inspect.mjs home_living` (`home_kitchen`, `home_bed`, `trailer_in`) = inside the two homes.

**Found:** presents 7 and 8 under the tree cut 11 cm into 2 and 3: moved. Garage, stairs and the rest of both homes: only shelf ends in posts and the like. Slope (14 stops) and test road (14 stops): no hole, no flicker. **Open, with pictures in `images/feedback/push/inspect/stuck_list.jpg`:** ice cream van getting out, diner stool and milk, trailer door on the way out; the camera in the child's room (in the sloping roof, or above the ceiling).

## The garage: every use (Dec 26, "before" the shared arm fix)
`node tools/stuck.mjs garage_play --secs 3.5 --not 'sit|read' --only page` (leave the chair out: he stays in it and nothing else is offered). `--first "js"` brings a place into the state a use needs, e.g. trousers on and ice off for the boot. It also prints how near his wrist comes to the thing (a wrist on a thing is about .1 to .2 m off) and the biggest change of speed in one frame at 30 per second. The two milk uses are not separate: one tap on a fridge opens, takes, shuts and drinks.
Pictures: `images/feedback/push/inspect/garage_hands_before.jpg`, camera: `garage_camera.jpg`.

| Use | Wrist to thing | Deepest | Jump |
|---|---|---|---|
| sit | - | left arm 8 cm in the armrest | none |
| trousers | .02 m | **legs 27 cm in the heap, right arm 13 cm in belly** | right hand 56 cm at .7 s, head 29 cm at 3.2 s |
| kick the ice | (foot) | **left arm 22 cm in belly** | head 33 cm at 1.3 s |
| boot | **.83 m** | - | the boot hops onto his foot |
| gate lever | .22 m | - | - |
| fridge left, whole | .13 m | right arm 11 cm in belly while drinking | right hand 27 cm, head 21 cm at 1.9 s |
| fridge right, 3.5 s | .09 m | right arm 6 cm in belly | the same |
| television | hand up by the aerial, not judged | - | - |
| calendar | .13 m | upper arm 5 cm in a shelf thing | - |
| shelf with the village | **.65 m** | - | - |
| crumb | **.29 m** | - | - |
| record player | **.18 m, only after the slap; at the slap his hand is by his head** | - | - |
| big lever | .08 m | (he was put down too near the desk) | - |
| letters, 2 of 5 | .1 m | both arms 7 cm in belly | right hand 70 cm at .1 s |

**Freezes:** `?town=2&at=street`, walk home, sit in the chair: `rise.js` `again()` returns false when he has never got up (`S` is empty), `run.js` goes on to `body()` all the same, which throws in every frame, for good.

## After the shared arm fix (`santa/belly.js`, Dec 26): deepest arm in his belly, before and after
Ice kick 22 to 5 cm (one moment) | trousers 13 to 5 | fridge, drinking 11 to 5 | letters 7 to under 3 | diner stool 13 to 4 | diner milk 9 to under 3 | trailer door 16 to 4 | ice cream van, getting out 5 to under 3.
Not touched by it, still there: right arm 22 cm in the trailer's outer wall on the way out, legs 27 cm in the letter heap (trousers), the hands that touch nothing, the jumps.

## Correction: the camera pictures were wrong (Dec 26)
`clear.js` lets what stands before him dissolve only in the picture for the screen, and only over a few drawn frames. This tool drew into a hidden picture, so walls and clocks stood in the way that nobody sees in the game. Now fixed in `inspect_page.js`; after steps without drawing (`step(dt, true)`) draw some 40 frames before looking.
**Taken back:** garage front wall, clock, gas bottle, boards at the lens; living room door; trailer wall; the child's room "inside the sloping roof" (he is always free there).
**Right:** child's room: black instead of the ceiling in the upper fifth of the picture. Garage by the fridges (he 3.4, 9.44, picture turned to 0): the light edge round the fridge becomes a solid cream slab when the fridge dissolves (`images/feedback/push/inspect/garage_camera.jpg`). Toy shop, inside: a strip of roof and sky at the upper edge.
Also: `diner`, `toyshop`, `gingerbread` stand him outside, before the house. Inside was looked at by hand: diner 6 views, toy shop 4; gingerbread has not been looked at inside.

**Jumps with `santa/cuts.js` off and on** (garage, biggest change of speed in one frame at 30 per second): letter, right hand 71 to 29 cm | trousers, right hand 59 to 32 | ice kick, head 33 to 30 (now at .9 s instead of 1.3 s) | fridge, head 21 and right hand 27: the same.

## Garage hands, done (HOME, Dec 26): `images/feedback/push/garage/hands_after.jpg`
- Freeze: fixed (1dda56fa). After riding down and up again: lamp, armchair, both fridges, television, shelf, record player, big lever, four letters: all work, no errors.
- Boot and trousers (`assets/garage/wear.js`), shelf, record player (a crank with a red knob), crumb: the hand is on the thing before it moves. Running off halfway through trousers or boot puts the thing back.
- Trousers: another peg, a smaller heap; legs in the heap 27 cm before, 6 now.
- Head jumps: fridge 21 to 8 cm, ice kick 33 to 11. At the fridge the right hand still jumps 21 cm.
- Trailer door: he comes out a step clear of the wall, nothing of him in it any more.
- Found on the way: in the town NO letter could be read, anywhere (`reader.js` said no as long as he has weapons). Now only while he fights. The bill lies beside the floor lamp, so the lamp goes first (`lead` in `lift/ride.js`).
- Found on the way: dust and snowflakes got their light under the floor and were nearly black.

## The giant brown sheet (Dec 27, Colin's phone, `images/feedback/colin/brown_thing.jpg`)

Not reproduced on a computer, so the cause on his phone is NOT proven.

- **What the picture shows:** real geometry behind the porch, in front of the sky, far into the fog. Two flat skin tones with one straight border, no ink line. That is how the people's paint looks when a few of its triangles are pulled very long.
- **Checked and clean** (software renderer, upright, `?sharp=1`, uneven frame times): Walter's door in and out more than 25 times, bag on the back and dragged, his whole scene afterwards (chase, slam, dark, curtain, bed); the diner door in and out 9 times with the bag in his pocket. Looked at: every visible mesh, bone, instance and uniform for broken or huge numbers; on the Walter page also index lists, bone numbers and edges at the draw call itself.
- **Found on the way, fixed:** the guard of Dec 26 against stray bones (`steady()` in `pieces/corner/santa/body.js`) put a broken bone back at its old place in the WORLD. If the person had been moved since, his skin was pulled into a sheet: 9 m moved, 9.7 m of skin. Now it stays at its place on him: same run 0.7 m. In the clean walks the guard never had to act, so this is a possible cause and no more.
- **`?sheet=1`** (`assets/blackbox.js`, off otherwise): when the sheet shows up on the phone the game stops for some seconds, finds the mesh that makes it and shows its name and numbers in a panel; a tap closes it. The brown ring at the left edge starts the search by hand. Tried with a planted sheet: named. One that lives for a single picture can't be named, the panel says so.

## The black carpet in Walter's house (Dec 27, test browser only, cause NOT found)

- **What one sees:** for single frames the living room carpet in front of the television is black (about 10,8,6 of 255), couch, table and people are right. Not seen on a phone so far. It may or may not be related to the black flashes in the garage.
- **Where:** `street.html?walter=1&empty=1&place=1`, picture 390 x 844, software renderer. Camera in the world at (-19.2875, 2.7376, -11.0733), (-19.2879, 2.7377, -11.0734) and (-19.2880, 2.7377, -11.0735), each time at rest. Camera matrix: right (0, 0, 1), up (0.1323, 0.9912, 0), back (-0.9912, 0.1323, 0): it looks EXACTLY along the room (+x), 7.6 degrees down.
- **How to get there:** Santa at room x 3.2, z -7.72, yaw and camera exactly 0; `WALTER.sour.go()`; wait until Walter is up (`WALTER.Z.state === 'up'`), then within a second or so of standing still. In about 6 of 40 frames.
- **Checked:** camera moved by 0.00001 m: gone. Rendered again from the same place: black again. No part hidden or moved in those frames except the paper in his hand; no bad numbers in the colours; of the shared values only time, the television's light and the camera changed. With the view turned by 0.05 radians it did not come once in 23 s.
- **Guess, not proven:** a rounding or a division by zero in the shader when a view direction is exactly 0 on one axis. A place to look first: `normalize(...)` in `pieces/corner/look.js`.
