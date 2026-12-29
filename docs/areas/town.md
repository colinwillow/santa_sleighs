# THE JOINED TOWN
`street.html?town=2` (start page: Home street). He wakes in his chair, the gate goes up, he walks out into the street; Walter lives next door. No loading, no wall one cannot see. `&at=street` = he already stands in his drive, dressed, the gate open.
Colin, Dec 25: "ideally I'd love to make this game open world and have each of the zones kind of just be dead, but you can go to them, it's just nothing is happening" and "a lot of these little sandboxes just have an invisible wall at the end, I feel like we should just develop the surrounding scene a little bit more".

## Zones
Every place is ONE zone, about as big as an alley, in a file of its own in `pieces/town/` (`z_<name>.js`): what stands there, who lives there, what can happen, which zones it is joined to.

| state | when | what |
|---|---|---|
| awake | he is in it | everything runs |
| dozing | joined to the one he is in | seen, in its simple form, nothing thinks |
| asleep | anything else | nothing of it is there, at most its outline on the horizon |

`zones.js` holds the switch and nothing else. A zone is `{ id, box: { x0, x1, z0, z1, next: [ids] }, awake(), doze(), sleep(), step(dt), always(dt, P) }`, everything but id and box may be left out.
- awake / doze / sleep may take as long as they like (give back a promise). One zone changes at a time, at most one a frame.
- Boxes may overlap: then both are awake, which is how one goes over into the other without a step. He has to be 1.4 m outside before a zone lets go of him.
- `step` runs only while it is awake. `always` runs in every state and must cost next to nothing (show this, hide that).
- `most: 1` = this zone is never more than dozing (what lies behind an end).

What stands on the street by itself (houses, cars, poles from `place/town.js`) asks `S.dull(x, z)`: only in an awake zone does anything there become real.

| zone | file | awake | dozing |
|---|---|---|---|
| garage | `z_garage.js`, outside `front.js` | HOME's room (`assets/garage`) as it is | its machines stand still; through the gate one sees a still picture of the room made of real triangles (`peek.js`: only what can be seen from out there, one for near, one for far), made anew each time he walks out |
| street | `index.js`, `plough.js` | the street, the plough at the kerb (hand button: get in), the wires at the west end | what can be seen through his gate, nothing else |
| walter | `z_walter.js`, house `assets/houses/walter/` (the houses worker's) | the whole house, its rooms, Walter; while he is inside nothing of the street runs (`TOWN2.in`) | `walter_far`, also from inside the garage |
| west, east | `plan.js` | never | the street goes on behind the ends |

All measurements are in `plan.js`.

## Ends
Where the built part stops there is a reason one can see (`ends.js`): west a fallen telephone pole on the bank, its wires still spit; east what the plough pushed together, with a barrier and a lamp. The bank goes right across, from the last bank behind the houses on one side to the one on the other; along the top of those runs a snow fence. On foot, jumping and with the plough he stops where he sees why. Behind it stands the street, dozing. To open an end: `TOWN2.E.remove('east')`, or leave its name out of `ends(S, [...])`, and give the zone behind it a file.

## Adding a place
1. Its square(s) in `layouts/home.json`, its box and `next` in `plan.js`; `KEEP` for ground the street must not fill by itself, `CUTS` for cleared snow or a floor of its own, `GAPS` for the way through the kerb bank.
2. A file `z_<name>.js` that gives back a zone, and its name in the list in `index.js`.
3. A light form of it for dozing. It has to look the same from where it is first seen.
4. Numbers again: every view under 170,000 triangles and about 200 draws, ten times there and back without anything growing.

## In which order I would join the rest
1. **The parking lot** (east end): it is a whole square already, flat and light, and the weapons are there.
2. **The diner** next to it: one building with an inside, the same way as Walter's house.
3. **More houses to go into** along the street, once Walter's rooms have shown what they cost.
4. **The toy shop** (west end): the heaviest inside, so after the others. The fallen pole is cleared for it.
5. **The sleigh over the town** last: from up there many zones are in sight at once, and all need a good dozing form first.

## The hill behind the town (Dec 28): `pieces/town/downhill.js`
- The west road ends in a gap in the bank (`S.through`), behind it the run of `assets/slope` falls away, at its real place: metre 0 lies at `DOWN.at`. Nothing is loaded when he goes there: it is made in small pieces while he is in the town (after the back country, or when he comes within `load` metres).
- `S.ground` goes over from the town's snow to the run's. On foot he keeps everything he has. Stepping onto the hood = the ride (`ride()` in `assets/slope/page.js`), `H.step` belongs to it for that long; at the bottom he hops off and is the town's Santa again. Stepping onto the hood down there brings him back up beside it.
- From `town` metres down nothing of the town is drawn, from `still` metres on nothing in it goes on. The factory sinks behind the edge of the hill while he comes near, the far mountains rise.
- The town's own flat snow, its firs and houses far off are cut out there (`CUT`, `SEAM` in plan3's CUTS, `drop()`).

## The yards (Dec 26)
- `yards.js`: one list `THINGS` (what, where, turn, size), laid into the squares like everything else there, so it can be knocked over and broken. His drive: neglected. Walter's plot: swept, fenced, in rows. Between them the side yard, opposite two simple front gardens. `marks()`: tyre tracks, trodden paths, the swept path, the half dead chain of lights. Ways stay 2.5 m wide; that is why Walter's gate is a double one that stands open.
- `shoves.js`: what the plough takes along. Light things topple, the white car is pushed to the nearer kerb and stays there. The shadows are drawn anew only once everything lies still.
- `plough.js`: at the banks he bounces back a little with a double thud and a shake.
- What saves the budget: `S.yards`, `S.holds`, `S.plain` (from how far on things are in their simplest form), `S.ride` (nothing turns real while he drives). The room behind the gate and the plough are left out when the camera does not see them.
- `santa/body.js` (shared): where the camera cuts a wall away, an elbow that reached behind the cut was drawn as a black hole. He is never cut any more. What he holds still is (`look.js`, everybody's material): with his back to the door the end of the cane can be missing.

## The conversation (Dec 26): `pieces/town/karen.js`
- HER MOUTH IS DRAWN (Colin, Dec 28: flat mouths for most characters, like Skip): eight drawings (docs/vision/gen_karenmouths.py), laid on her own paint by tools/talk/mouths_on.py (karen.json), shown by people/mouths.js; the bone `jaw` stays shut. Which mouth when: tools/talk/lips.py <audio names> writes people/lips.json from the recording, for any voice. A new character: closed smooth mouth, front picture, eight edits, mouths_on.py, `mouths` in WHO (santa/body.js).
- She stands in his drive the first time he comes out through the open gate. `street.html?town=2&karen=1` begins right there; `?karen=0`: never; `?at=street`: without her. Once per visit.
- **Taps** (`assets/scene.js`, the same for every scene with speech, the garage opening uses it too): without sound the scene waits, alive, until the first tap; that one only switches the sound on. After that a tap does nothing. Skipping = a finger (Space, Enter) held for a second, a ring fills round it.
- **Her friend** (`pal.js`): a stand-in out of simple shapes, 1.45 m, looks up and nods too late at everything. Colin's model: a row in `WHO`, its name in `PAL.who`. Mittens, strings and cookies are ours and hang on whatever hands are there. Her place and his step to the cookie: `PALS` in `karen.js`.
- **Order (Dec 27, the talk Colin called "phenomenal"):** "Nick! Morning!", his grunt; garbage cans, "So can you do that?" with a cut to his face, on which nothing happens; Linda's face; the plow, "So can you do that too?", nothing. From "my sister's coming" on her voice goes dull and runs on underneath: "Did I turn the machine off?", the mitten, "Is that a cookie?", the bite. It is clear again on "And then there was something on my roof all night". "So, can you do that?", about two seconds of nothing, then he answers while already turning to the plow. The gaps are those of `images/feedback/push/karen/talk_1.mp3`: leave them.
- **The gnome on her roof** (`ROOF`, `ROOFCAM`): MONSTERS' ordinary gnome, no enemy, there only for that one shot (5 s), thrown away afterwards. It comes along the ridge, stamps on "stomping", stands still on "squirrels". She never turns round; her friend looks up. The dark runner that used to cross the road and his "Hm." are out: one joke at a time.
- **The camera's way in:** straight out through the gate behind him, then round his shoulder (it used to cut through the wall beside the gate).
- **Her arm:** `HER.wrist`, `HER.elbow` lay it across the coat, the dog sits on the forearm (`HER.dog`); the hand with the mug keeps out of its way (`HER.mug`).
- **Two numbers for her figure:** `HER.tall` (1 = 1.86 m with the curlers; now 1.08) and `HER.lean` (how far she bends over him, radians). The camera takes both heads and fits them into any format by itself. To try: `&tall=.8&lean=.1`.
- **Her lines are four files,** `audio/kn2_1..4.mp3`, in the table `HERS`: file, from, to, and the seconds of the words that gestures, camera and gags hang on (`inB`, `inC`). A new take needs new seconds. The talk takes 48 s until he walks. `kn_1..5` (the old talk) stay on disk, unused; `kn_6..8` belong to the plowing.
- **She is Colin's own model** (`models/characters/karen_rig.glb`, never changed), at her real height (1.86 m with the curlers; `HER.tall`, `HER.lean`). `people/karen.py` says at the top how the game version is made:
  - **Mouth:** cut open along the painted lips, a bone `jaw` carries lower lip and chin (`HER.jaw`), teeth and tongue behind it.
  - **Glasses:** frames on a bone `specs`, lenses a pure tint (`lens` in `WHO`: it only takes colour away, no fog), a painted glint on each. They slide down her nose while she talks (`HER.slip`), once she pushes them up with the hand that holds the mug (`t.specs`, `HER.push`). Struck lightly they hang crooked, struck hard they fly off and she puts them back on (`LOOSE`, `on: 'specs'` in `struck.js`).
  - Teal specks on sleeves and curlers painted over; cloth across the inside of the skirt, for when she lands on her backside.
- **Hand-over:** `TW.plowJob()` is called once, just before he is the player's again (also when the scene is skipped): the plow's engine must not cough into the two seconds of silence.
- Dull: only HER voice goes through the low-pass, the rest of the street gets quieter; it sinks within two seconds and is back at once.
- What crosses behind her has no sound and nobody looks at it.
- **She looms (producer, Dec 26):** `HER.tall` 1.08, `HER.far` 1.18 m, `HER.lean` .42: her face stays above his when she bends over him. `HER.off` keeps the hand with the mug off his belly.
- **Faces like the model, shadow side too:** `PALE` in `pieces/corner/santa/lit.py` says for whom skin and red stay light in the shade (Karen, Pat). The dog lies on her forearm, her hand round its far side (`HER.dog`, `palm`, `fingers`).
- **Framing:** upright the faces are in the upper third and the feet may go; on its side both faces are whole wherever somebody speaks, over his shoulder too (`pal`). The dark many-sided patch in front of the gate was an oil stain that did not look like one: gone.
- **The garage from outside:** `peek.js` sends only what is behind the part of the gate that is in the picture (`BLOCK.room` = margin in metres).
- **Her friend is Pat, Colin's own model** (`models/characters/pat_rig.glb`, never changed), 1.52 m next to 1.86. `people/pat.py` says how the game version is made. Her mouth is open as he made it; a bone `jaw` closes it: a little with every breath, wholly when she swallows (`PAL.gulp`, `PAL.shut`), then it sinks open again. Mittens, strings and cookies (`pal.js`) hang from her cuffs (`PAL.cuff`). She can be hit like everybody and walks back to her place. Teal specks and the orange paint on the hair over the earmuffs are painted over.
- **After the scene both are drawn in fewer triangles** from 3.2 m of the camera on (`people/fewer.js`, lists out of `far.bin`); it happens while the camera is already back behind Santa, side by side one sees no difference.
- **Garage from outside:** the still picture of the room (`peek.js`) is poured into blocks, only those in the picture and behind the open gate are sent. **Measured Dec 26, no phone, 8 spots 2.6 m round Karen right after the scene:** upright at most 191,000 before, 169,000 now, 137 draws. Sideways at most 208,000 before, 192,000 now, 163 draws: three spots looking along the street are still over 170,000; without the two women the worst of them is 187,000, so it is the street and the garage.
- With the friend (Dec 26, no phone): the film at most about 136,000 triangles / 133 draws upright. The first moment of the job (`&plow=1`, both still in his drive) 185,000 / 149, before her 166,000 / 114: over the limit until they go home.
- Cost: further off than 6 m she loses her ink lines, glasses and mug: 8,800 triangles, 6 draws. Seen from the road at (-.65, -6) towards the open garage that is 177,000 / 208 upright (168,300 / 202 without her) and 192,000 / 224 sideways (183,400 / 218 without her): over the limit, the garage itself is most of it. **Measured again Dec 26, real camera, once the light picture of the room stands: 119,000 / 91 upright, 141,000 / 109 sideways with her. Within the limit.**

## The first stretch of plowing (Dec 26): `pieces/town/plowjob.js`
- `TW.plowJob()` starts it (once). `street.html?town=2&at=street&plow=1` = she has just told him; `&karen=0` too: without her (then nobody knocks).
- **The plow is his own car** (`docs/areas/vehicles.md`, ONE PLOW); it stands where the truck stood. The truck stands snowed in west of it.
- **Before it** the plow is a toy: no lamp, no "work" line. **Start:** lamp, three coughs of the engine, he writes "plow (karen)" on his list (`list/`, printed by `list/make.mjs`; the name is only the working name). A corner of the list stays at the top of the screen, a tap brings it out.
- **The snow** is twice as deep as before (`PLOUGH.deep`). The blade holds `PLOUGH.full`, a full one takes half the speed (`weight`), what no longer fits runs off at both ends as a high row that has to be fetched on the next pass. In reverse the heap stays where it is, for good, also off the road.
- **Where to:** the open bank between the two orange poles (`GAP` in `plan.js`), the end by the barrier, or somebody's drive: Walter gets up and shakes his fist behind the curtain (`peek()` in his house), she knocks. Once each.
- **Her driveway, the joke at the end:** swept to the stone, white kerbs, her mint car in it, nose to the road (`yards.js`). The first time he clears her side of the road past it with a little snow on the blade, the plow leaves a bank right across it (`passes()`, table `BANK`); he need not do anything for it. When the job is done and the list crossed out, two pictures (`SHOT`): she at the glass, "Well.", cut, the bank in front of her car, "That was my driveway." (`kn_8`), 5.6 s. Taps and the stick do nothing in it; a finger held for a second skips it, as in every scene (`assets/scene.js`). If the bank is gone by then she finds a spot instead (`kn_6`).
- **What she says about forgotten spots:** the first time `kn_6` "You missed a spot!", after that `kn_7`.
- **The cleared road is black and clean over the whole blade:** `BARE` in the road's shader (`look.js`), set by `snow.js` for a town's road under loose snow. Her name is not in the game; the list says "plow. fine."
- **She** goes home while nobody looks and stands in her bay window (`HERS`). From about half the road on she looks for what he has forgotten: her torch lies on the spot, she knocks with the mug. It goes out when the spot is bare. Also when nothing has happened for 45 s.
- **The present** comes out of a well filled blade from two thirds of the road on, lies open and scratched from the inside; the hand button turns it round. **What crosses the road** far ahead comes once, without a sound.
- **Done** = 85 percent of the road without what lies under cars, and the present found: "There. Street. Milk.", the line crossed out, "You missed a spot!"
- Driven to the end by a script: 85 % after about 2:10 with one stop on foot; a light blade leaves no strips, otherwise tidying up never ends (it hung at 80 %). The start from the chair to the job played through once the same way.
- Measured (no graphics card, no phone): driving a whole round at most 142,000 triangles / 131 draws upright, 161,000 / 157 sideways; on foot with nine heaps 169,500 / 120 upright. **Sideways over the limit while she still stands in his drive:** in his open gate up to 179,000 (before this 185,000 without her, 168,500 now), for a moment after a sudden turn 197,000, driving past her 175,000. Walter's house is no longer drawn behind the camera (`z_walter.js`).
- All numbers: `JOB`. To test: `TOWN2.JOB.done / .dirty / .finish()`.
- In `drive()` (shared) behind its options, so no other car changes: `lamp, weight, full, deep, drop`. One mistake gone for everybody: a heap left behind vanished when a second one was left soon after.

## Numbers (Dec 26, a computer without a graphics card, no phone)
- **Sideways, the whole street, after the two women moved in** (same way of measuring, 844 x 390, 44 spots, 8 directions; 21 of them, further out, only before step 2): before at most 189,000, now 167,800 (177 draws) beside Walter's hedge, everything else below 167,000. Only wide pictures are touched, upright is as before. (1) `z_garage.js`: looked at from the neighbours' yards, slanting in, the room is a picture of its own (one from the east, one from the west) that holds only the strip one sees: 24,000 became 6,000 to 7,000. (2) `wide.js`: from 28 m on no thin inner lines (the plow from 18 m, the field fences always); outlines, shapes and paint stay. Tried and taken out again because one saw it: `afar.js` in the town (stripes on the plow broke up), simple yards from 6 m (the fence lost its pickets). Before / after: `images/feedback/push/wide_street.jpg`.
- 27 spots, 8 directions = 216 views. Landscape 844 x 390: at most 169,619 triangles (104 draws, close to the open gate), at most 198 draws (deep in the garage). Portrait 390 x 844: at most 153,140 and 145. None over the limit, but near the gate there is no room left: whatever is added there has to replace something.
- The plough from his drive to the east end: at most 153,718. Walter's whole chase with the plough at the kerb: at most 169,669.
- Ten times there and back: draws, triangles, geometries (414, 415), textures (93) stay the same.
- What a frame costs the processor (drawing not counted), ten crossings, 2,900 frames: ordinary 1.7 ms, with a zone change 1.9 ms, the worst change 4.7 ms. Swapping the room for its picture at the gate: 1.6 ms, worst 14.5. The slowest frame of all, 33 ms, was the first one measured and changed no zone.
- Played by hand: chair, dressing, ice, lever, gate, street, all in one go; Walter asleep, woken, chase, thrown out, door, light, curtain, back door, with and without the plough at the kerb.
- Not tested: a phone, the sounds by ear.
- Sheets: `images/feedback/push/town/home_1.jpg` (before the yards), `home_2.jpg`. Tuning: `S.trail`, `S.spare` in `index.js` (how far behind him the budget is reckoned from, what is kept free of it).

## ?town=3 made lighter (Dec 27, STREET)
- **Upright 390 x 844, 8 directions per spot, town fully loaded, no graphics card, no phone:** at most 153,478 triangles (Main Street, before the club) and 159 draws (the lot in the east). Tree lot 152,891, park 146,810, west 143,758, lot 138,339, back street 137,360, home corner 133,071. Before, the same way but partly not yet loaded: Main Street 242,449, tree lot 222,563, home corner 183,528, park 163,540.
- **Club, gun shop, coupe, tinker and the people** get the simpler form of `afar.js` when they are far off (`S.only` in `street.html`: name and from how many metres on; `AFAR.town`, `AFAR.sign`). Lines from 7 cm on stay: the dark cores of the neon letters are lines. Only for `?town=3`.
- **What lies in the layout itself** is poured per square and only counted where it can be seen (`town.js`, from 5 squares on).
- **Snow net** (`empty.js`, `level()`): level fields and even slopes along a road become one field; on the hill none longer than 2.7 m (`LONG`) unless the ground under it is flat. **Kerb stones** without underside and ends. Both also in `?town=2`.
- **Gun shop:** guns that arrived after its door was shut stayed switched on behind it (`assets/guns/room.js`, `show()`).
- While the town still loads, rows of firs between two places stand there until `backdrop()` has run.
- Before / after: `images/feedback/push/town/town3_lighter.jpg`.
- **Sideways 844 x 390** (loaded, 7 zones, 8 directions): before at most 203,823 triangles and 206 draws, 20 views over the limit; now, with TOWN's steps 2 and 3 in it, at most 167,396 (Main Street before the gun shop) and 182 draws, none over. Home corner 159,088, park 157,222, tree lot 147,006, back street 144,935, west 142,265, lot 125,065. Upright at most 162,674 (Main Street between diner and toy shop, both real) and about 139 draws there. **Main Street has hardly any room left sideways**, the other zones have 11,000 and more.
- Toy shop and diner (`*_whole`) are in `S.only` as well: left out when none of their parts is in the picture. Sideways they become real from 5.4 m on instead of 9 (`LOW.rooms`).
- One thing can be seen sideways: the lumps on the banks end about 20 m off instead of 28, beyond that the edge of the road is smooth.
- `cam.aspect` stays 1 in the street, the true shape is in the projection matrix: `?town=3` reads it there, so what the picture can hold is reckoned for the wide one too. `?town=2` still reckons as before.
- The numbers for wide pictures: `LOW` in `town.js`; `wide, kerb, stone, gone, sideways` in `AFAR` (`afar.js`). `LOW.plain` stays 1: at .5 the blown-up Santa lost his belt. `LOW.gone` not below .9: else the fences across the snow go.
- Club and gun shop count with at most 6 m (`AFAR.reach`; planes of 40 m hang in the club, so it never became simple) and are left out when none of their parts is in the picture.
- Before / after sideways (left before): `images/feedback/push/town/town3_sideways.jpg`. No phone.

## Life in ?town=3 (Dec 27)
- **Mail truck** (`pieces/town/mailround.js`, numbers `MAIL` and `RING` in `plan3.js`): drives the ring for ever, 3.4 m/s, five stops of 26 s. The mailman climbs out, walks behind it, hands Santa his letter as before (`mailman(S, H, only, WAY)`, `M.ride`, `M.home`), climbs in again. It brakes for whoever is in the road, toots, pulls over when he comes in a car; the man jumps out of a car's way. One round about 4 min.
- **Monsters** (`life.js`, places `FOES` in `plan3.js`): made at 30 m, taken away at 48 m, at most 4 at once; a beaten one comes back after 4 min if he is 60 m away. `?life=0` = without all of it. None on Home Street.
- **People at home:** things of a layout ending in `_man` go before everything else within 15 m (`town.js`, `MAN`); before, the two men of the feud never came because the budget was full.
- New monster: one line in `FOES`. Stand it at least 1.5 m from anything solid (big ones 2.2).
- Tested in a browser without graphics card: a whole round, the truck stopping for him on foot, the jet car past the standing truck, every monster waking, one beaten. Not tested: a phone, the sounds by ear, the truck pulling over while driving, monsters and truck meeting.

## Dec 27, evening: the car at speed, the camera at the doors
- **His coupe in the town:** `TUNE` in `pieces/town/classic.js` (15 m/s flat out, with the button 22, before 7 and 17). `drive(.., { tune })` = own numbers for a car without touching `CARS`. Once round the ring: 26 s. Cyanide's motorbike has 24 m/s, its truck 31.
- **Mail truck makes way:** it sees his car from 20 m + 4 s ahead, looks for the next gap between the parked cars, hurries there (6.5 m/s) and stands at the kerb until he is past.
- **First look into a room** (`CAM.first`, the club's stage) lets go by itself in half a second when he turns away or the room ends it (`camera.js`); before, the picture jumped 4.7 m as he left the North Pole.
- **A room he is more than 5 m outside of** has no say over the camera any more.
- **While he drives** the foot of a wall before the lens goes as well (`clear.js`, `S.ride`): the red strip behind his car was the lowest hand's width of the garage.
- **Doors he can't go through** (`pieces/town/closed.js`, where: `CLOSED` in `plan3.js`, now Home Street and Main Street): planks, a chain, a beam or crossed boards with a padlock, visible from any distance, one light mesh per square; and the door is really locked (`swings(.., locked)`): he leans, it rattles, he bounces off. Before, the button swung them open onto a painted hall behind an invisible wall. The house without a finished wall (`halfbuilt`) stays open, one walks into it. Another street: one line in `CLOSED`.

## Back street, hill and road surface (Dec 27, STREET)
- **Width:** back street and hill road 7.6 m between the kerbs (`wider()` in `pieces/town/plan3.js`), before 5.1. Main Street is still 5.1 m: it only looks open because nothing is parked there, and its doors belong to HOME.
- **Surface:** ruts in slush, snow patches, bitten edges, tarred cracks, a manhole every 26 m, wet light of the near lamps. All in the road shader (`look.js`), no triangles. `worn()` says where; Home Street keeps its clean road. Where two roads meet there are no ruts.
- **Houses:** `assets/houses/row.js`, 8 and their mirror images, shoulder to shoulder, doors barred, chained or boarded, light behind curtains. Where something stands at the kerb the house stands behind it (`ROW.x` in `dress.js`). None is repeated within 24 m.
- **Hill:** 5.6 m instead of 2.8 (`ALONG` in `hills.js`), still only in the picture, the reckoning stays level. Houses stand upright on the slope. THE WORKS stands behind the crest (`WORKS`, `horizon.js`).
- **Run up and down the hill, stepped, 24 pictures a second:** Santa sprinting (8.7 m/s) with a jump at the crest, dragging the sack, the jet coupe with the button (14.8 m/s): nothing floats or sinks, shadows go along. Film: `images/feedback/push/town/over_the_crest.mp4`, stills `hill_run.jpg`. No phone.
- **Measured with mail truck and monsters in it**, 8 directions per spot, no phone. Upright: back street 133,824, west side 163,163, Home Street 126,658, all inside the limit (Main Street and the lots not measured again upright). Sideways: **three views are over the limit of 170,000 / 200 while monsters are awake**: crossing at the hill 173,198 triangles, Main Street 171,272, east lot 201 draws. At the crossing it is snowman and two gnomes together (49,000).
- Monsters and mail truck now tell the town what they weigh (`S.heavy`, `life.js`). Snowman moved off the widened road, one gnome from x -46 to the gap between two houses at x -15.
- **Colours (second round):** off-white, grey, faded teal, worn red; one single mustard house (`row3`, put up once); dirt climbs up from the ground. Table at the top of `row.js`.
- **Near his feet** the small flecks on the road calm down, the ruts stay (`calm` in `look.js`).
- **Steam:** `pieces/corner/place/steam.js` (table `STEAM`), the three nearest lids, one draw, from the sheet of his cigar's smoke.
- **Behind the wheel** wires nearer than 10 m to the eye are not drawn (`uWn`).
- **Shop doors, weight** (`sliver`, `wedge` in `pieces/corner/afar.js`, `?town=3` only): of a building with a room only the parts in the picture go to the chip; from outside only what shows through the open door (`root.userData.holes`, set in the shop's own `room.js`); a front that fills the picture hides what stands behind it; while he is outside the room has no outline. He walks in and out, upright: gun shop 270,000 -> 198,000, diner 234,000 -> 200,000, both for about half a second in the doorway; standing at most 153,000 (before 229,000). Sideways the peak is 227,000, standing at most 167,000. No phone.
- **THE WORKS** stands on a snowy rise with firs (`horizon.js`); before, one saw a black slab from the crest.
- Before (top) / after: `images/feedback/push/town/back_street.jpg`; the houses: `row_houses.jpg`; second round, before (top) / after: `back_street_2.jpg`.
- **Locked doors** (`CLOSED`, `LIVED` in `plan3.js`, `DOORS` in `closed.js`, `shut` in `assets/houses/row.js`): no house he can't go into opens onto a painted hall any more. Of the 16 narrow houses five are chained, barred or nailed up; the others are only locked: light on, a painted CLOSED or GO AWAY sign on some. He rattles, the leaf gives a finger and springs back, and where somebody lives behind a curtain they look at once who it was (`acts.who` in `assets/houses/parts.js`). Pictures: `locked_doors.jpg`, `door_signs.jpg`.
- **Home Street, west of x -40** has the hill's road now: 7.6 m between the kerbs, slush and ruts (`PLOUGHED` in `plan3.js`). East of it, his own piece of street, nothing changed. Before (top) / after: `home_west.jpg`.
- **Main Street is 6.5 m between the kerbs** (was 5.1; `wider` in `plan3.js`). The diner with its sign, phone, bench and cigarettes, and the hall, stand 0.7 m further back (`layouts/town3.json`); the west side had the room. Mail truck once round with five stops. Weight now: standing in the street under 170,000 everywhere measured, upright and sideways; in the doorway for about half a second gun shop 200,000 (in) and diner 204,000 (out), upright. Picture: `main_wide.jpg`.

**Measured Dec 27, evening (headless test browser, local server, nothing on a phone):**
- Boost (22.5 m/s) against the mail truck: head-on on Home Street and Back Street, overtaking on Back Street: 2.9 to 3.0 m between the middles, no touch. Overtaking on Home Street from only 45 m behind: the corner is brushed. The truck now stands 3.0 m off the middle (`MAIL.over`, was 2.5: it left about 5 cm beside the jets); room for that on 71 % of the ring, never more than 25 m without; round and all five stops still work.
- Loading: 1,451 files and 40.7 MB until it can be played, about 51 MB with the town complete, 64 MB after one lap (files as they lie on disk, not packed by the server).
- Hitches on a lap with boost: the game's own work per step 7 ms in the middle, longest 43 to 53 ms (Main Street and the corner to Back Street), 3 to 5 of 763 steps over 33 ms. Drawing time is not in it.
- Fight: both gnomes fall to cane or fists in under 2 s. The nutcracker reaches him, lunges, shoves him off. Pieces fly, lie 7 s (`BITS.lie`) and go. Known: steady shotgun fire keeps the nutcracker in its change between two rounds (`nutfight.js`, `calm`), so nothing hurts it until he stops shooting.
- He runs into the mail truck (`MAIL.bump`): recorded metal crash, chips, it lurches away from him to where there is room; between parked cars he pushes it along first. He keeps about 60 % of his speed. From 15, 20, 30 and 45 m behind on Home Street he always gets past.
- **Out through a shop door** (found by TOWN): while he is inside, the open door showed a plain green shell instead of the street, and the toy shop's front wall was missing for a few pictures. Now the street is there as soon as the leaf opens and he is within 1.7 m of it (`A.peep` in `assets/see.js`, `S.peep`, `shell5` in `assets/houses/shell.js`; `?town=3` only), and the toy shop keeps its walls until the lens is out (`repairs.js`). The diner still shows its painted night until he is outside. The earlier walking test had missed the toy shop's door, this one goes through all four.

## In the garage with the gate open (Dec 27)
- `pieces/town/through.js` (`?town=3` only): from inside, only that part of the street is drawn which shows in the gate's opening on the screen. For the one picture only, so shadows stay. `THROUGH.on = false` to compare: 80 views, no difference beyond what flickers by itself.
- It saves up to 31,000 triangles and 47 draws, in many views little or nothing.
- **The garage itself (Dec 28, `?town=3` only).** Gate open, toy swallower in the room. Walk through 6 spots x 8 directions: upright at most 159,000 triangles / 176 draws (was 226,000 / 248), sideways 163,000 / 180 (was 256,000 / 272). With the boiler FULL and him standing there, measured again after HOME's soft exchange (Dec 28): upright 168,200, sideways 168,800 (170,155 in one first sample). Running in from the street: at 4 m/s at most 166,200; at 8 m/s, sideways, 182,000 for under a second, then 156,000. A test that PUTS him there from far away sees up to 233,000 and more for about ten seconds, because the houses are exchanged softly one after the other: let him walk in, or wait.
- How: room, machine and sleigh are each poured into a few draws (`SLIM` in `assets/garage/run.js`); of these only parts in the picture are sent, and of a part only what faces the lens (`facing` in `afar.js`); strokes too fine to see at that distance stay out (`SPECK`; never the gauge's ticks); what is in a shut fridge is not there (`fridgeN_in`); snow and street behind the lens or behind a wall are left out (`S.deep`, `S.behind`).
- **After building in the garage: `node tools/garage_behind.mjs 900`** (about 10 minutes). It notes which painted triangles are ever seen from behind (`assets/garage/behind.bin`). New or changed parts are simply sent whole until then: right, but heavier.
- Dissolving before the lens is decided per part (`pierce`), although many parts share one draw. The boiler's parts decide together (`BOILER` in `afar.js`, by name: `vat`, `vat_dial`, `vat_needle`, `vat_lampN`, `vat_whistleN`).
- What it costs: the work before each picture went from 1.3 to about 3 ms on the test machine, longest 15 to 18 ms (was 8 to 12). Not measured on a phone.
- **Walls missing in the scene (Dec 26 to 27, since 6b9b1e67).** The rule "a wall between the lens and Santa is left out" was made for the camera behind him and also ran for the scene's camera. The scene's camera is now left out of it (`NEAR.film`), and the feeding arm never dissolves there (`NEAR.keep`).
- **The garage scene shook (Dec 27).** One rule: a scene's clock goes on BEFORE camera, body and machines are placed (`tick` in `assets/garage/run.js`, called in `H.step`); it used to go on between them, so the camera was one frame behind, and frames on a phone are 16 to 50 ms long. His left hand: give it a place ON his belly (`LAY`: a point of his own skin). Put an arm inside him and the guard (`santa/belly.js`) throws it out another way every few frames.
- **The garage scene had no back wall (since Dec 26, 6b9b1e67; found on Dec 27).** `santa/clear.js` takes away the face of the wall his WALKING camera stands behind. The scene looks through its own camera from inside the room, and lost that wall too, in the opening and in every later nap. Now: a camera with a straight near plane loses no wall (his garage's own walking camera says `NEAR.keep`), and while a scene is filmed (`NEAR.film`) nothing dissolves in dots, so the feeding arm stays whole. Any new scene camera: set `NEAR.film` while it looks.
- He stands just inside, the camera slides out through the front wall BESIDE the open gate: the whole room is shown (`beside` in `z_garage.js`), before it was an empty red shell.

## Nothing pops (Dec 28): `pieces/corner/blend.js`
- **What it was:** in the first street `afar.js` measured from the camera and made everything simpler when a picture had many triangles, so turning alone changed things (21, 29 and 109 shapes in one turn at three spots). In the town everything outside turned plain as soon as the lens swung into the open garage. `gap()` in `place/index.js` was not it.
- **Now:** distances from Santa (nearest side); a thing gets simpler 25 % further out than it gets finer; a car within 8 m of him is always the full one. A change is a fade of .35 s in our dots, one version keeps exactly the dots the other loses, shadow and ink line too; at most 4 at once, one when the picture is heavy. What is out of sight changes without a fade. The numbers: `BLEND`. `?blend=0` = off, to compare.
- Whoever swaps versions of a thing: `S.blend.start({ out, into }, done)`, never `visible` from one frame to the next.
- **The simple forms are folded, not melted** (`fold` in `place/light.js`): fences keep their boards, windows their frames, faces their eyes. Worked out by `node pieces/corner/place/thumbs.mjs light` (about 13 minutes); one set only: `thumbs.mjs <set> light`. `fine` in an item keeps more (for the few he always sees).
- **Still visible, because of the model:** camper (red stripe, door, wreath are missing in the simple one), pickup (grille, bumper, lamps), cocoa cart and barrel organ (wheels), the meek snowman's little fence: `images/feedback/push/pop/worst.jpg`.
- Film: `images/feedback/push/pop/no_pop.mp4`. Not on a phone yet.

### Lighter sideways (Dec 28)
The most in the picture while he walks and the camera turns, 844 x 390, headless, no phone: his drive 183,000 -> 166,000 triangles, Home Street 199,000 -> 155,000, Main Street up to 212,000 -> 177,000. All in `pieces/corner/afar.js`:
- A house was drawn whole until its simple form had been worked out. What stands farthest off is worked out first now, and houses that are there but not looked at yet are done in idle frames.
- Snow banks from 20 m on (`AFAR.drift`) and the look into the garage through its open gate (`AFAR.inside`) have simple forms, only in a wide picture.
- Tried and dropped: leaving out the smallest triangles of the room. The armchair and the things on the shelf went with them.

## The houses of Home Street (Dec 28): `assets/homestreet/`
- The porch house of the start page as a house of its own (`porch.js`): built by the same code as there, plus sides, back and lean-to roof. It stands across from his gate (`PORCH` in `plan.js`), in place of the tower house; its wires: `WIRES` in `yards.js`. Real one 15,308 triangles and 5 draws, simple ones 5,637 and 4,312 inside the mesh of the square.
- Picture, night and day: `images/feedback/push/pop/porch_house.jpg`. More houses only when there is a yes for this one.

## Home Street is full (Dec 28)
- **Six new houses**, `assets/homestreet/people.js` (helpers in `lib.js`), each with one thing that tells who lives there. Where: `HOMES` in `pieces/town/plan.js`; what stands before the doors: `yards.js`. Simple forms are baked: after a change `node pieces/corner/place/thumbs.mjs homestreet light`.

| house | where | who, and by what one sees it | door |
|---|---|---|---|
| porch | far, x -6 | the neighbour across from his gate | later |
| **SKIP's plot** | far, x .8 to 10.4 | FREE: Skip Merriweather's house, straight in view from his drive (`SKIP` in `plan.js`; `KEEP` holds the ground) | must open |
| `list` | far, x 19 | Karen: a list so long that it comes out of the door and down the steps, bins on chains, straight hedge; her bay window (`HERS`) and her drive | should open |
| `halves` | far, x 32 | two who no longer talk: one house, two halves, half a wreath each | later, one half |
| `pilot` | far, x 45 | a pilot: tin hut with the tail of his plane in the roof | should open |
| `birds` | far, x -46 | the bird lady: bird houses all over the front, a cat in the window | later |
| `eight` | his side, x -21 | eight children: eight sleds, eight snowsuits on a line | later |
| `fish` | his side, x 24 | a man who once caught one fish | no |
| trailer | his side, x -43 | an inflatable Santa bigger than the home | no |

- All doors are painted and shut, no light behind them. No two alike side by side; the tower house stands once (x -33).
- **The green truck** stands at the kerb right beside his drive, nose to the east: `TRUCK` in `plan3.js` = [7.7, -5.95, 90 degrees].
- **The end of the plow job** looks from the west now, so that Karen stands in her window behind her blocked drive (`SHOT.drive`).
- **Camper and pickup from afar** (`assets/cars`) have stripe, door with wreath, lamps, grille; a few flat pieces each, no new shape.
- **Lighter upright too:** `AFAR.slush` (snow banks further off), `AFAR.inside` (the look into the garage), from 14 m down the street only the outermost metres of the garage are sent (`z_garage.js`).
- **Measured walking with the camera turning** (no phone, no graphics card): upright drive 139,608, to the east 160,422, to the west 149,434 triangles, at most 138 draws; sideways 179,155 / 175,718 / 155,110, at most 170 draws.
- Over the limit in one spot: day, standing at x -37 and looking east, 179,461 upright (night 167,841).
- Sheet: `images/feedback/push/homestreet/street.jpg`.

## Second prize (Dec 28)
- The gingerbread house (31.6, -42.4), front to the park, behind the tree lot. God mode: "Second prize". `ROOM` in `place/town.js`: it is real from 9 m on like the shops, before that its simple form, which stops nobody. A new house he can go into has to be in that list too.
- `layouts/backyard_d.json`: middle panel of the fence out, one pine moved from before the door. From Home Street through the gardens to the tree lot nothing stops him there now.

## The way to the mountains: the covered bridge (Dec 28)
- **West end of Play Street, no barrier any more.** A red covered bridge with a bend in it leads into the back country, on foot or in any car, with bag and weapon, there and back. No loading, no other page, nothing jumps: the country lies next to the town, turned by half a circle, so that the end of its road meets the end of the bridge. Try it: `street.html?town=3&at=bridge`.
- **What is drawn** changes in the bend, by where the camera looks; **what counts** (ground, walls, people, light, box, how a car drives and is followed) changes when he passes the middle. `pieces/town/bridge.js` = the shape, `pieces/town/outside.js` = the change, numbers in `OUT`; `window.OUTSIDE` for tests (`out`, `show`, `ready`, `load()`).
- The country is made in slices while he plays: 14 s after the start, or when he comes within 95 m. Until it is there the far half of the bridge shows the town's own snow.
- The camera ducks under the beams (`OUT.eye`) and goes over softly from the town's way of following a car to the open road's (`OUT.glide`). Film: `images/feedback/push/start/bridge.mp4`.
- The lens is only lent for the picture during that glide (`EY.back()`): the car camera reckons from the lens it finds.
- A car left out there stands in the lane by the bridge again when he is back.
- Measured (software picture, not a phone), coupe, truck and sack car both ways: slowest frame at the change 71 ms against 26 usual; at most 126,000 triangles / 173 draws. Phone textures 136 to 141 MB out there and after coming back, so the country needs none of its own; the highest moment of the whole session stays 157 MB, in town, as before.
- What the bridge replaced in `pass.js` still answers old links (`from=country&ride=<car>`).
- `assets/cars/drive/seat.js`: put him at the wheel while a loading picture lies over it.
- Cars are made one after the other now (`assets/cars/drive/index.js`, by CARS): the truck and the coupe loading at the same moment took each other's place, and he hung in the truck's door for ever.
- **The green truck from afar:** standing where it was parked and more than 36 m away, it is the town's light one again (`TOWNTRUCK.light`): 16,000 triangles less, back to the real one at 32 m.
- Not carried over: the plough job, the time of day.
- **The look into the garage from outside:** 27,560 triangles are 16,000 from the drive, 14,500 from the road. Two things: simple forms already 5 m before the gate (`AFAR.gate` upright, `AFAR.inside` how coarse; coarser than this breaks the clock and the TV), and what stands hidden behind other things in there is not sent (`pieces/town/hidden.js`). The room's picture is taken quickly first and exchanged for the thinned one a few seconds later.

## Rubber ducks (Dec 28)
Pond at the west end of Home Street, summer yard at the trailer, ten single ducks: `docs/DUCKS.md`, last section. Heaviest of ten directions there: 156,720 triangles and 165 draws upright, 158,323 and 180 sideways.

## The street with the sign (STREET, Dec 28)
START leads into the town: `?town=3&begin=1`, and in every other `?town=3` the street is there too. South of the corner of Home Street and Main Street, x 51.5, z 4 to 92, ending in front of a house behind a snow bank.
- **`pieces/town/signstreet.js`**: the corner street of the opening (porch, snow, things, walls, wires), moved by two whole squares (`AT`), so lamps, shadows and road repeat as they did. Its ground is its own (`own` in `place/empty.js`); near the sign the six lamps belong to it, farther off to the town (`S.lampsTaken`, `PLACE.dark()`). `S.sign` = handle, `S.at` = how far it was moved.
- **Title** (`pieces/corner/title`): takes `S.at`; without `begin` it stands there quiet, sign lit, snowman at his place.
- **Road**: `worn` = 2 there: the road as it was painted for the opening (`OW` in `look.js`).
- **Weight** (software renderer, through start.html, Dec 28 evening): title 138,000 triangles, 153 draws upright, 140,000 and 156 sideways; the run up to Main Street at most 161,000 (148,000 right after the tap). Phone textures at most 133 MB on a round with Main Street, bridge, back country and back. Always measure through start.html with `webdriver` hidden: the direct address has no loading picture and is heavier for its first seconds. What the houses hide of the town is left out while he is in the street (`HIDE`).
- **With the truck in there** up to 170,000, for a moment 187,000 when a monster wakes beside it; at the wheel only one of the three there is made (`LIFE.wheel`). Sat down right under the sign with all three awake it was 207,000. While he drives, the sign is not drawn when it stands between camera and car (`between` in title/index.js).
- **Loading**: 16.2 MB zipped in 1,051 files before the title (28.3 before). The cover waits only for what stands round the start (`TN.near`); the rest of the town, the sounds and the film come while the title stands and after the tap. Behind the picture nothing fades and all simple shapes are made (`shapes` in `cover.js`).
- **The factory** (`pieces/town/works.js`): the painted one on the horizon, over the end of Main Street (`WORKS` in plan3.js), 1.9 times as large, two chimneys smoke. Seen in the title and all along Main Street.
- **The first stretch is alive** (`FOES` in plan3.js, `layouts/sign_road.json`): two gnomes that come closer when he does not look, a parcel that is no parcel, two groups of children's snowmen, the mail truck ahead on Main Street.
- **Snowmen burst** (`pieces/town/snowmen.js`), all `yard/snow_*` of the town: hit, shot or run into, one after the other, from force 3 on all at once; they stay gone. `TN.takes(A)` in place/town.js: a thing that has changed is never exchanged for its light picture again. A car tips them over as before (shoves.js).
- **The sign's own picture** leaves the graphics memory 40 m away and out of view, and comes back by itself (only 5.6 MB are its own, the rest it shares with the town).
- **The back country's camera** (`CHASE.bank`, assets/road/chase.js): higher when a tight turn swings it out over the bank; at least 2 m above the snow there, 1.3 before.
- **Entries** `at=scrap`, `at=slope`, `at=bridge`: he arrives looking at what is there, and what stands round that spot loads first (`BEGIN` in place/index.js, `WAYS` in town/index.js); the slope waits until its run lies there.
- **Counting triangles:** only frames where every step is drawn. `CORNER.step(dt, true)` adds the skipped one to the next, which is how 186,000 on Home Street came about; walked past the mail truck it is at most 164,000.

## What is built when, and what leaves (STREET, Dec 28, for the frame rate on his phone)
- **One share of a frame for all builders:** `await share()` (`pieces/corner/share.js`): 2.5 ms a frame on a phone, 1.5 when it is behind, 5 for what he stands before, nothing while somebody is after him. Never a budget of one's own. `SHARE.rush.<name> = true` = pressing.
- **Light versions first, from files:** the 40 things placed by hand in `layouts/town3.json` have their light version in `place/light/one/` too (`thumbs.mjs layouts` makes them; ship.sh does it when the layout changes). They stand from the start. The real one is made from 36 m on (`OWN` in place/index.js), places from 84 m on (`NEAR.make`). `TN.ready` therefore stays false for long: ask `TN.near`.
- **The shelf** (`pieces/town/shelf.js`): what has been invisible for 1.6 s leaves the scene, what stops him there goes beyond 26 m. Making it `visible` again brings it back at once; nobody has to know about it. `root.userData.unshelved = true` keeps a thing in; `?shelf=0` switches it off.
- **Club and gun shop** (`pieces/town/room.js`): the front with a shut door stands until the room with its people is complete; then the door can open.
- **Garage seen from outside:** hidden triangles from `garage_seen.json` (`node tools/garage_seen.mjs`, again after a change to the garage).
- **Lap before and after:** `docs/areas/frame.md`. Still a little over: the first moment right after the club (178,000).
- **The street with the sign from afar** (`pieces/town/signfar.js`, `signfar.bin`): from 44 m on (Santa AND the camera) it is one small shape in 4 draws, the big sign in it, back to itself at 40 m. `node tools/signfar.mjs` writes it, again after a change to that street. Whoever wants to know whether the street shows asks `S.sign.shown`, not `S.sign.root.visible`. Its snowman is left out when he is gone; other broken things in there look whole again from that far.
- **Long parts of a house in sections** (`sections()` in `assets/pack.js`, `make(.., .., { sections: 2.5 })`): the club's front reaches from the street into its yard; now only the 2.5 m pieces the lens sees are sent, no draw more. Out of the club (INSPECTOR's lap): 197 draws / 196,000 triangles before, 172 / 178,000 now, about 150,000 once he stands. Pictures in phone mode: 138 MB at the highest with the club.
- **Shapes on the graphics chip** come and go by themselves (`pieces/corner/chip.js`, `docs/MEMORY.md`, BUFFERS): 78 MB at the highest on three laps, 192 and climbing before.
- **The doors of the club and the gun shop** (`pieces/town/room.js`, `ROOMS`): both houses are built from two seconds after the tap, in ordinary memory; from 60 m on they go to the graphics chip. Straight from the tap to the club at a full run: no waiting on this machine (8.6 s before), 1.2 s at half its speed, 1.8 s at a quarter. If he is first, the door gives against his shoulder and rattles; after 0.9 s it opens as soon as there is a room at all. Guests who are still missing then are only drawn once he looks elsewhere, or from behind the stage curtain (`behind` in `z_club.js`).
- **He comes to a door and the room is not there yet**: what is built for it has a name (`make(..., { turn: 'club' })`, `share(now, 'club')`) and goes before everything else from 40 m on (`SHARE.rush[name] = 1`); while he pushes against the door (`= 2`) it gets up to 110 ms of a picture, he stands still there anyway. Waiting on this machine: none, at half speed 1.5 s, at a quarter about 3 s (22 s before, since houses are built in bites).
