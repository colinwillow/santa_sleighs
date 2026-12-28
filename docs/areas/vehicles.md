# CARS AND SLEIGH TO DRIVE: where it stands (Dec 25, the end of the big push)

**Done.** `?drive=plough|mail|icecream|tinker|small` and `?fly=1` (`&sleigh=2`) load the whole town (`assets/cars/intown.js`); `&layout=<name>` or `?lot=1` another place; `&street=1` the old single street.
- No invisible walls: 9 m outside the last squares a snowbank goes all round, with a barrier and a lamp where roads leave (`pieces/corner/place/rim.js`), for walkers, cars and monsters alike. The sleigh flies over it and comes round by itself further out; it lands wherever there is room.
- Cars drive through yards and snow, slower there. Fences fall over (`LIGHT` in intown.js), houses stop them. Stuck, a car backs off by itself. With a wall behind it the camera goes up over the roof. Ploughed snow stays ploughed (`town()` in `drive/snow.js`).
- In and out by the hand button (`assets/use.js`, built in by the yard session).

**The parking lot (`?lot=1`): the ice cream van stands there and can be driven** (`assets/cars/lotvan.js`, its place and speed in `VAN`; it is no longer in `layouts/lot.json`). Hatch lit, cone turning, soft music = that one. Steering is Cyanide's (`wheel: 1` in `drive/index.js`): left stick up = gas, sideways = the wheel, back = brake, then reverse, a resting right thumb = gas. Small monsters are run over and thrown, big ones get hurt and stop it; who bites him rocks the van (`struck`, one line in `monsters/hunt.js`). Parked cars, carts, dumpsters and lamps react through `S.shove`; snowed-in cars and houses stop it.

**Backwards** (`BACK` in `drive/index.js`): only the left stick decides, pulled back past about 100 degrees from straight up, whatever the view or a resting right thumb does. It brakes, then reverses; beeper (`audio/pl_back.mp3`, a real truck), the plough's blade goes up. Before, the direction was read in the picture and the camera stands to one side, so a slanted pull meant forwards.

**The small car he really sits in** (`?drive=small`, and beside the ice cream van in `?lot=1`: `SMALL` in `lotvan.js`). Colin has decided: every vehicle with a cab gets this, never through the roof (`docs/PLAY.md`, CARS AND THE CAMERA).
- `assets/cars/small.js`: our own shabby late seventies hatchback, no real make, built round him: roof as low as his bent head allows, one seat pushed right back. Door, bonnet, hatch and bumpers are parts of their own.
- `assets/cars/drive/small/moves.py` writes `in.json` and `out.json`: getting in and out in the car's own axes, with the sinking of the car (`lean`, `drop`) and the door in the same file. `check` as last word lists every place where he stands in the metal. The sitting pose is the last picture of `in`. After a change to the car's sizes, `WHEEL` or `SEAT`: run it again.
- `assets/cars/drive/smallrun.js` plays them: button only at the driver's door, he walks the last steps himself, two tries at the door. Pressed again, or a monster within 7 m (`FIT.near`): about a second, one try. No room for the door: it knocks and he stays where he is. Driving: hands stay on the rim, elbow on the window edge, he nods when it brakes, the body hangs on his side while the wheels stay on the ground.
- A car with its own way in and out only needs a `crew` with `near, at, enter, exit, pre, own` (see there); `index.js` then leaves the jump onto the roof out.

**THE GREEN TRUCK** (`?drive=truck`, Dec 28, docs/TRUCK.md; drawing beside the game: `images/feedback/push/truck/sheet_2.jpg`). Shipped unverified.
- `assets/cars/truck.js`: every part its own (doors, hood, gate, bed, wheels, bumpers, springs, axles). `TALL` and `LIFT` make the body higher without the round things getting egg-shaped (`bigger` in `car.js`); the cab numbers in `cabs.js` and `cab/moves.py` are world metres and must follow when these change.
- `assets/cars/drive/truckrun.js` (`RUN`): each wheel goes over the snow by itself, springs and axles stretch, the body heaves, the antenna whips, the snow on the roof slides off once in a curve or when braking and stays off, tree and milk crate shift a little.
- **The bed carries his real bag (Dec 28: "take a moment, throw the bag in the back of the truck and then get in"):** he walks to the side of the bed, swings it back once with both hands, throws it over the wall, it lands (springs dip, snow jumps, thump), a breath, then the door. Out the other way round, a step back with the weight. The stick away from the middle cancels it. Table `TOSS` in `assets/sack/toss.js`, the recorded swing in `toss.json` (`clip_toss.py`). The sleighs use the same through `K.load` / `K.unload`.
- A car with an open back says where: `S.sleigh = { A, J, wall, neck, box, in, out }` (`RUN.toss` in `truckrun.js`); who leads him there: `first`, `after`, `lead` (`cabrun.js`).
- **The hand on the door handle:** `DOWN`, `DOWNR` in `cabs.js`: the elbow outside and down, `firm` = there and nowhere else. A new car takes `grip()` and has it.
- **The hunting truck** (`assets/cars/hunting.js`; drawings `images/feedback/push/truck/4_hunting_front.jpg`, `5_hunting_back.jpg`): dented plate HO HO NO, sticker, two shotguns in the back window, rack on the front bumper. The trophy (tree monster on the rack, antlers on the bonnet) is only on the truck he drives and off until earned: `DRIVE.crew.trophy(true)` keeps it (`santa.trophy`), god mode shows it. The wreath makes room for it. Letters are flat strokes (`letters()`), no picture.
- **It pushes parked cars** (`shoves()` in `pieces/town/shoves.js`, the plow's, with a fourth argument for other cars).
- Numbers: `CARS.truck` in `drive/index.js`: `lug` = slow to start, `soft` = how it nods and leans, `climb` = how little snow holds it back.
- **In the town (`?town=3`)** it stands on Home Street, far side, east end (`TRUCK` in `pieces/town/plan3.js`), as a parked car; `pieces/town/greentruck.js` makes the one that drives when he comes near and takes the parked one away. Speeds there: `TOWNTRUCK`.
- Films: `images/feedback/push/truck/drive_1.mp4`, `hunting_1.mp4` (bag, hunting parts), `hunting_arm.jpg`.
- Engine: `tools/sfx_truck.py` (two real recordings, `audio/CREDITS.txt`).

**The high cabs** (Dec 26: the plow first): he pulls the door open, holds on to its edge and to the cab, climbs the two steps, squeezes in behind the wheel, the car sinks, the door shuts. Out is the same backwards.
- `assets/cars/drive/cabrun.js`: one runner for every car he sits in, the small one included. `assets/cars/drive/cabs.js` and `smallrun.js` are only tables: where he stands (`FIT`), what his hands hold (`HANDS`), how much room the door needs (`ROOM`).
- `assets/cars/drive/cab/moves.py` writes the moves (`cab/<car>.json`) from the car's sizes in `CABS`: steps, floor, seat, wheel, door. `small/play.py` is what both bakers share.
- **Mail van:** he throws the sliding door back, one step, and sits on a crate full of letters; the wheel is on his side now, the mailman keeps the kerbside door (`mailrun.js`, joined on with `also`). Only the driven van (`drive: 1`) is built like that, parked ones are as before.
- **Ice cream van:** `drive: 1` gives it a real cab (door, wheel, windows one looks through, a cooler as his seat, one step) and a roof 14 cm higher. The hatch goes on selling (`icerun.js`). Also on the parking lot.
- **The tinkerer's car:** low, so he gets in like into the small one: `cab/low.py` carries those moves over to a bigger low car (`CARS`: wider, higher, further forward). The roof is whole. The board with the switch and both levers stands beside him on a post, his milk in the window of his door, one wiper on the dashboard for his goggles; the horn he pushes in with a fist against the roof. The show itself is `tinkerrun.js`, as before.
- **ONE PLOW (Colin, Dec 26): it is his own car.** `CARS.plow` in `drive/index.js` = the tinkerer's car with `opt.plow`: red lever, slap, the bathtub folds out and drops, 4.2 s (`SHORT`, `ROUND` in `tinkerrun.js`), the camera goes round to its nose and back. The tub is the blade (`PLOW` in `tinker.js`: wider and taller than on the show car, hangs askew), how much it holds and how it drives are the old truck's; in reverse it lifts and the heap stays. It stays out when he gets out. A preserving jar on the roof is the amber lamp. Used by `pieces/town/plough.js`. The big truck is a wreck now (`cars/plough_snowed` in `layouts/home.json`, west of his drive); `?drive=plough` still drives it.
- **For all of them (`squeeze` in `cabrun.js`):** his head never tips further than `LOOK`, so the cap shows above the collar all the way in and out; his bottles slide round the belt to his belly before he goes through the door and back when he is out; `press` = how much height the roof leaves his cap in the low cars. With a monster beside it the tinkerer's car folds up three times as fast.
- **Two noses:** the bathtub, or half a guest bed on springs (`assets/cars/bed.js`). He swaps them in the workshop (docs/WORKSHOP.md, car bay). With the bed the car bounces off what it hits.
- The plow's job (`pieces/town/plowjob.js`) is unchanged and ran from start to end afterwards.

**Open.** All seen in a headless browser only, never on a phone, frame rate not measured; the plough reached 187,000 triangles in the busiest view. The full letter box and the big mailbox still stopped the car in the last test although they are on the `LIGHT` list; snowmen and bins are on it too, but were not seen falling. Trees stop a car. Fallen things are back after a reload.

**Parked: THE TINKERER'S YARD.** Models finished (`assets/cars/yard.js`, `drive/here.js`, `layouts/tinker_yard.json`, `shut` in `tinker.js`), linked from nowhere. Car leaves the yard; the rest of the scene is not played through.

**Not started: THE ELF AS A SIDEKICK.** Wanted: keeps 2 to 3 m beside or behind, steps aside, never knocked over by plain walking (only slide, punch, blast); tap him = a small glass half ring with pictures (come along, wait here, fetch / help), no words; in a fight he picks a useful spot. Today's helper: `pieces/corner/people/helper.js` (table HELP), beside the sleigh `people/beside.js`. His walk as the player still jolts at the knee: 41, 25, 37, 64, 81 degrees per frame at stick .2, .35, .5, .7, 1 (goal about 15), measured by the melee session with `pieces/corner/santa/knee.js`; levers FOLD, STRAIGHT and step length in `santa/clips.py`. Untested idea: longer steps with a hop, or the foot carried lower. His raw build files are only in that session's container.

# VEHICLES: sleighs with personality (`pieces/vehicles/`)

Frame as in `models/sleigh/SLEIGH.md`: nose +z, his left +x, runners on y 0. One rigid skin per vehicle (1 draw + 1 ink), one flame mesh, one debris mesh.

| Piece | Size | Triangles with ink, HIGH | Draws | Moves |
|---|---|---|---|---|
| vehicle-warsleigh | 5.4 m, 1.9 wide (3.9 with wings out) | 12k | 4 to 5 | IDLE, FLY, BANK, BOOST, CLIMB AND DIVE, LAND, DROP, TAIL GUN, STAND UP, HURT, BREAK |
| vehicle-coalcutter | 4.6 m | 11 to 12k | 5 | IDLE, FLY, BANK, BOOST, LAND, DROP COAL, HARPOON, STOKE, FREE THE PRESENTS, HURT, BREAK |
| vehicle-reindeer | 2.6 m, 3.4 with antlers | 10k | 3 | IDLE, WALK, TROT, GALLOP, CHARGE, ANTLERS, LEAP, KICK, REAR UP, FLY, HURT, BREAK |
| vehicle-transformer | 5.5 m closed, about 6 m span flying | 19.6k | 3 | ALL, SLEIGH, GUNSHIP, DRILL, FORTRESS, BANK, SHOOT, DROP, STAND UP, HURT, BREAK |

## Shared: `_lib/craft.js`
`Spring` (a joint with overshoot), `Tub` (hull from stations, with straps and rails that follow it), `bar`, `plate`, `gift`, `Fire` (painted rocket flames, no glow blend, one draw for all), `Loose` (a bone comes off, flies, bounces, lies there; `back()` puts it on again), `anchors`. Material and builder: `pieces/hill/_nature.js`.

## How the game drives one
```js
const s = await make({ quality }); s.drive({ thr, turn, climb, boost, air });   // each frame, only what changed. thr, turn, climb -1..1 (turn + = right), boost 0..1, air 0 | 1
s.root.position / rotation.y                                                    // the game's: where it is
s.craft                                                                         // the piece's own: hover height (1.5 m), bob, bank, pitch, landing squat. Set your ride height on root
s.anchors.seat_santa ...                                                        // Object3Ds that move with their part
s.drop(), s.shoot(seconds), s.aimTail(yaw, pitch), s.stand(1), s.board('L')     // bay, tail gun, bench up, step down on one side
s.hit(point, dir, power), s.wreck(), s.reset(air), s.state.hp                   // boosters 8 hp each, sack 10, body 26
s.onEvent = e => {}   // takeoff, descend, land, boost, bay, drop { at }, shot { from, dir }, hurt { part, power, hp }, lost { part }, break, crash
```
Anchor names are the old sleigh's: `seat_santa seat_elf sack_rider reins_L reins_R peg_L peg_R mount_L mount_R drop hitch_L hitch_R hitch_C deck centre booster_L booster_R flame_L flame_R sack`, plus `gunner tail_muzzle runner_L runner_R`. Positions differ a little from the old model (the seat is 18 cm higher, so his head clears the cargo from behind): read them, do not copy numbers. Its flames are its own: hide the game's.

## Santa's war sleigh
The prow is a ram: on BOOST it lowers its horns. **Take-off** (1.1 s): the engines swing out and point down, it squats and lifts, the painted side panels fold down into wings with a second leaf sliding out, the skids fold back under the belly on their struts, the engines turn level. Landing is the same backwards, and the skids and leaf springs take the weight. On the ground a side panel is the boarding step (`board`).
Bench up (STAND UP) = a clear floor to stand and fight on. Two doors in the belly drop a present, the next one slides in. The gunner's seat turns; the barrels need half a second to spin up.
Losing a booster makes it hang on that side with the arm smoking; it still flies.

## The coal cutter (naughty)
A stolen stove lying on its belly, its own door for a face. Two pipes that don't match; the small one misfires and the whole thing coughs every few seconds (a dip and a puff, on purpose). It leans to the right even when it flies straight. **Take-off**: a cough, the pipes point down, it lurches up, then the four bed-end skids swing out sideways one after the other and are its crooked wings; the blade under the chin lifts.
**Rule for a fight: shoot the cage** (his left side, 5 hp): the flap drops and three stolen presents tumble out (`freed`). Pipes 8 and 5 hp, body 24.
- `harpoon()` shoots a barb 11 m on a real chain, holds .5 s, reels in: events `harpoon { from, dir, reach }`, `taut`, `reel`, `loaded`. The game decides what it caught and drags it to `anchors.harpoon`. `aimHarpoon(yaw)` within .6.
- `drop()` = hot coal from the ash door: `coal { at }` three times. STOKE (`play('STOKE')`) = the door swings open and it spits sparks: `breath { from, reach, wide }`.
- `free()`, `wreck()`, `reset(air)`. Same `drive` and anchors as above, plus `seat_driver`, `harpoon`. `reins_L / R` are the handlebar and turn with it.
- Its fire inside is orange (it is coal); everything that burns out of it is mint.

## The clockwork reindeer (nice)
Two barrels of staves with clockwork between them, brass shins with pistons, a winding key, a saddle. Not a clip: the gait plans where each hoof stands and the legs reach for it, so **planted hooves do not slide at any speed** (measured: 0). Give it the speed you move it at: `drive({ v, turn, air, horns })`, v in metres per second. Walk to 1.7, trot 5, gallop from 9, charge 15; it blends between them. At full stretch a hoof lifts up to .2 m early.
- `horns: 1` folds the antlers forward and flicks the blades open one by one (`unfold`); with v over 11 that is a charge. Hurt things near `anchors.horns`.
- `leap()` crouches first, clears 1.4 m. `kick()` back legs: event `kick { at, r, power }` at the moment they are straight. `rear()`. `air: 1` gallops on nothing, 1.25 m up.
- Events: step { foot, power }, leap, land, kick, rear, charge, unfold, fold, lost, hurt, break. Antlers 5 hp each, body 18. A hard hit (3 or more) makes it rear.
- `trace_L / R` on the collar are for pulling a sleigh. In the showroom the snow it kicks up drifts backwards; pass `showroom: false` in the game.

## Choices
- Stubby wings are for looks and for banking (they flex), not physics.
- The seated Santa in the sheet is posed by a test script; the game's own IK does it for real.

## Sounds needed (recorded CC0, not added)
Engine idle and roar, hinge clunks (wings, skids), spring creak on landing, harness bells, bay doors, gun spin-up and shots, wood break. Coal cutter: cough and backfire, chain rattle and reel, iron clang, stove door squeal, cracked bell. Reindeer: hoof on snow (4 weights), brass clank, clockwork tick, harness bells, snort, blade flick.

## Not checked
A phone; in the game (05q_sleigh.js still loads its own model); LOW quality by eye; an elf in the gunner's seat; the coal cutter with a naughty driver (the sheet shows Santa for size); the game's reins IK on the moving `reins_L / R`.

## Next
The reindeer walker (last form of the transforming sleigh), if wanted. Elf scooter, bobsled (hill-sledrun) and snowplough are parked: Colin asked for the transforming sleigh instead.

## The war sleigh IN THE GAME (`src/05q_sleighwar.js`, toggle WAR SLEIGH in the BIKE section, `santa.warsleigh`, default ON)
Sheet from the real game: `images/feedback/push/vehicles/warsleigh_ingame.jpg`. OFF (live, no reload) or a failed load = the old sleigh.
- Flight, collisions, cameras, guns, bombs, autopilot, call button and crash rule are `05q_sleigh.js`, untouched. This part only wraps its functions and feeds the body.
- Body: skids fold and wings unfold on take-off, back on landing (platforms too); belly doors open on a bomb; the tail gun follows the aim; the seat folds for autopilot / walking on deck.
- NEW RULE, the ram: over 80 % speed with the stick forward the horns go down and an enemy at the nose takes 3 damage and a shove (`WARSL.ram`). Into a solid block above 20 m/s it still wrecks, as before.
- His health shows: under 55 % a booster is shot off, under 28 % the presents spill; mended over 75 % or on boarding. Looks only, flying is unchanged.
- His x-ray glow no longer counts his own presents as cover while he rides (`WARSL.xr` 2.4 m); walls still do.
- LOW memory: the hill / vehicle tiles load at 256 px instead of 512 (`pieces/hill/_nature.js`).
- Checked headless: board, take off, bank, flat out, ram (3 hp enemy killed), shoot, bomb, autopilot + deck, call, land, crash, OFF / ON, a made-up co-op sleigh. `check.sh --boot` ok.
- Weak: flat out the camera sits low behind, so only his hat shows over the presents. Not checked: a phone, real co-op, helper elves on the deck.
- Sounds wanted (recorded CC0): wing leaves clacking open, wicker creak in a bank, ram thud.
- Where it waits at the start (solo): ahead of him, to the right of the view (`wsPlace`). It used to be behind the camera, so an upright phone started inside the presents. Co-op spots unchanged.
- Seen in both looks (NOW and PAINTED).

- **Through the wall** (wsSmash in 05q_sleighwar.js, numbers in WARSL.smash): above 13 m/s with him at the reins it breaks what its hull is about to touch: block buildings (explodeCarve) and fracture houses (frxImpact, at most ten times a second). Each smash keeps 72 % of the speed and costs 1 health through the normal hit path (GOD MODE, on by default, blocks that; never his last one). During one move the hull ignores house boxes and chunks. A big enemy bounces it off. What cannot break (platforms, concrete) throws it back and costs 2 health; it is a wreck only with 2 or less left, or when it hits the ground above JV.crashV. JAX.war.WARSL.what names what it crashed into.
- Presents lowered .32 and his seat raised .12 so he shows from the waist up from behind.

## The transforming sleigh (`transformer/`, pictures `images/feedback/push/arsenal/sleigh_1..4`)
Grown from the war sleigh: same hull, bench, runners, frame, `drive` input and anchor names. The shape follows the input, no button: ground = SLEIGH, `air: 1` = GUNSHIP, `boost` over .55 = DRILL (back under .35).
Measured until every part is within 6 % of its place: to gunship .53 s, back from drill .48, to sleigh .52 (TUNE.snap = spring stiffness, TUNE.quick = moments). Every change vents steam and sparks (vent).
- **Sack**: two halves hinged on the rails, each carries a present cannon; an arm lifts the cannon out. An open sack also clears the view of Santa from behind.
- **Wings**: lie flat on the hull, swing out round the front end and twist level; a flap slides back, a tip slides out. The trailing edge droops on purpose: the painted top then faces the chase camera. DRILL sweeps them back.
- **Nose**: a pine cone of six hinged petals (the ram's horns ride on two of them) and a candy drill in three stages that slide out of each other. **Chimneys**: brick one and four organ pipes, upright on the snow, tipped back as rockets; in DRILL the pipes spread and their sleeves slide out.
- Game side: `aim(yaw, pitch)`, `shoot(s)` -> `shot { from, dir, side }`, `drop()`, event `drill { on }`, anchors `cannon_L / R`, `drill`. `lose('L' | 'R')` takes a sack half with its cannon, `spill()` the presents.
- DRILL also turns the whole open flower (4.2 rad/s) and points the drill up .45 rad, so from behind the tip shows between the petals.
- **In the live game** (05q_sleighwar.js, the default body): perf menu BIKE > SLEIGH BODY = TRANSFORMING / WAR / OLD, live, saved in santa.sleighbody. Air or firing = GUNSHIP, NOSE shots leave from the cannons. DRILL = flat out for .7 s without firing, or at once when a wall is .7 s away; the wall only counts above 16.5 m/s, stick forward, flying level, not sinking, not within 1.5 s of a drop, not on autopilot (WARSL.drill); firing shuts it. A bore keeps 94 % of the speed and costs no health; enemies take 6 instead of the ram's 3. Leaving, crash, damage, autopilot, co-op peers: the same hooks as the war sleigh.
- **The moment** (wsClunk): recorded sounds the game already has: clang, imp_metal, fc_clink five times as a ratchet, fj_pfft as steam, gat_spinup for the drill. **Camera** (jvCamB wrap, WARSL.cam): slides 5.8 m aside and 3.2 m up while the drill is out; near a house it goes up over the roof (houses to 15 m) until he is past. Aim and steering keep the old direction.
- **FORTRESS** (parked, .7 s after he is off it): runners splay, the wings swing out upright as crenellated walls (flap up, tip out), the sack opens, the cannons rise on arms as two turrets, a mast in three stages lifts a tent and a star, the bench folds up and a chute slides out. `tent.js` solves the fold: sixteen half panels round eight ribs, exact at every angle, pennants on hinges under the rim. `fort(0 | 1)`, `turret(s, yaw, pitch)`, `dispense()` -> event `gift { at }`.
  In the game (WSFORT): 1 health every 2 s within 6 m; each cannon takes the nearest enemy in sight within 20 m, 1 s bursts; a present every 22 s while he is within 18 m, at most 3 lying about (ammo, power, now and then a gun). It folds the moment he gets on.
  Walls: 31 boxes in STATIC (WSWALL, measured from the open shape), they stop bullets, enemies and Santa; gone before the sleigh moves. Co-op: every parked fortress works for every player (each phone heals its own player by it, WARSL.peers); its presents exist once: `fg` = here is one, `ft` = taken (two players touching it in the same instant both get it; a player who joins later does not see the ones already lying).
- Missing: the reindeer walker. No tail gun (SLEIGH GUNS: TURRET shows the old one). A house broken this way is sent to co-op players only as the existing blast / house events.

## The coal cutter IN THE GAME (`src/12pg_cutter.js`, perf ENEMIES & BOTS: COAL CUTTER, `santa.pcCutter`, default ON; CALL THE COAL CUTTER NOW beside it)
- **Over our own streets only** (since the first rule in CLAUDE.md): a place with THE ROUND's houses (`PLC.cur.A.round.houses`), never the old city. Solo and co-op. First after 75 s, then every 210 s, one at a time. Tunables in `CUT`; test handle `JAX.cutter`.
- COME (horn, soot trail) -> six jobs in turn: STEAL (comes down on the street side, harpoon into the roof, reels a present in), BOMB (4 lumps on a roof), RUN (5 lumps in a line over Santa on foot) -> LEAVE. PASS lies between two jobs.
- Every coal attack honks and shows orange rings `CUT.warn` (1.5 s) before the first lump leaves; it lands .95 s later, in the ring. The coal behind it in a chase has no rings: a honk and the ash door opening .7 s ahead.
- Shot at from the sleigh: FLEE, circles over the town, slower than the sleigh. Boosters 9 and 7 health, all of it 30. A lost booster = 20 % slower. Both gone or no health = DOWN: it burns, spins, falls, wrecks. Loot, plus a power for each present it stole (at most 4). Helpers (`BOT.shooter`) and fortress turrets only scratch it: a booster or the last hit is always a player's.
- It is an enemy in `golems` with `G.roam`: it crosses zones, so in co-op it stays with the phone that started it (small rule in `11_net.js`); the new host takes it over if that phone leaves. Coal is one event (`ccv`), each phone hurts only its own player.
- Coal thrown behind it at a sleigh is warned too: three rings hang in the air for `CTSKY.warn` 1 s, then one lump flies through each. Same event `ccv` with an angle `a`.
- No words on the screen (Colin's rule): its horn, a falling booster and the presents on its back tell it. The sleigh's get-on ring is a picture of the sleigh; a faint arc runs round it = hold.
- Two clients in the suburb street, Dec 24: same rings (0.1 m), same four lumps, the red house broken open on both.
- Coal and harpoon break the two houses that can come down (`A.wrecks.blast`), on every phone for itself; the other houses only take the smoke. It does not take back a delivered present in THE ROUND: that would be LAYOUT's rule.
- Its body is driven by `drive({thr, turn, climb, boost, air})`, the sleigh's inputs, for a naughty player later. That is not built.
- Tested headless, also with two clients in one room: same modes, rings and coal on both, the guest shoots it down, it crashes on both. NOT checked: a phone, the sounds by ear, LOW by eye, the takeover when the host leaves, how hard it is to hit by thumb.

## The sleigh inside a place (`src/12ph_sleighplace.js`, for THE ROUND and every street behind the arch)
- It stands parked near the start of the street by itself (`spots.sleigh` = [x, y, z, yaw] if the place names one).
- CALL works in there: it comes in over the roofs at the place's height, swings its nose to where he looks, opens as the fortress. It stays `SLP.edge` (6 m) inside `PLC.cur.lo/hi` and under `SLP.top` (25 m). Not inside houses (`int-...`).
- In THE ROUND its bay is set to presents when he gets on (and put back after); a present on a chimney goes through `dvLand`. Leaving the place puts the sleigh back where it stood in the city.
- Test handle `JAX.sleighPlace`. Tested headless: call, land, fly, a present down a chimney counted, the edge held, home again. NOT checked: a phone, two players with two sleighs in one street.

## Passengers (`rider_1`, `rider_2`, `rider_3` on the transformer, for THE BALLOON RESCUE)
- Hips at the anchor, +z ahead. 1 sits beside Santa on the bench, 2 and 3 on the presents behind the bench, clear of the cannons, the star and the tent pole in gunship, drill and fortress.
- `userData.shut` is true on 2 and 3 while the sack is closed (the plain sleigh and the first moment of a change). Reach them through `WARSL.X.api.anchors`.

## Parked: the reindeer walker
Waits (producer, Dec 24). Plan, nothing built: riding on the ground and pushing the stick = legs. Four legs folded under the side panels (thigh forward / back, shin beside it, hoof), the ram's horns uncurl into antlers joint by joint, the pine cone nose goes up and forward on a neck of nested brass rings and opens as a jaw, lids roll off two eyes. Feet planted by a trot with IK on `floorBelow`. RISE takes off. Picture: `images/feedback/push/arsenal/sleigh_2_walker.jpg`.

## Speed (Dec 24, after Colin's 7 fps)
- **Parked = asleep** (`wsSleep`, 05q_sleighwar): once the fortress stands, `transformer/parked.bin` (one still mesh, 5,900 of 9,500 triangles, only what is visible from outside) takes its place. No bones, springs, embers; healing, turret shots and presents run on timers. Riding, CALL, autopilot or damage wake it. Friends' parked sleighs the same. **After any change to body.js, tent.js or the fortress pose run `node pieces/vehicles/_tools/park.mjs`.**
- Its ink line is drawn only within 24 m. Skinned bodies have a fixed ball, so they are culled behind the camera.
- Flying: aim line and drop marker walk the world every third frame (aim every second while firing), camera wall check every second; between, the last distance is carried along.
- Measured on LOW, headless, suburb street. Parked: 6.5 draws / 25.4k tris / 0.9 ms -> 2 / 11.7k / 0.03 (0 when out of view). Flying: 6.5 draws / 25k tris, CPU about 10 -> 5.5 ms (same machine speed). Cutter: 3 draws / 7k / 0.5 ms. No lights in any of them.

## NEAR BOXES (Dec 24): "is there something solid here" asks only the boxes nearby
`src/01_world.js`, beside `STATIC` (names `SGRID`, `sgAt`, `sgBox`). A street has about 1,900 solid boxes and every step, shot, floor and camera question walked through all of them.
- Now the boxes lie in 2 m squares. `sgAt(x, z)` = the boxes of that column, `sgBox(x0, z0, x1, z1)` = those of an area, both in STATIC's own order. New code should use these, never `for (const b of STATIC)`.
- `STATIC.push` / `splice` are caught by themselves. Code that rewrites STATIC by hand (`STATIC[i] =`, `.length =`) calls `sgDirty()`; code that shifts a box sideways calls `sgMoved(box)`. Up and down needs nothing. A sweep once a frame finds boxes moved more than .5 m without a word.
- Switch: perf PERFORMANCE, NEAR BOXES (`santa.grid` = OFF: the old way). Remove it after a build or two.
- Same answers: `node pieces/vehicles/_tools/grid_same.mjs` (each question asked both ways): 0 differences in about 770,000 live and 168,000 random ones. `JAX.grid.SG.chk = 1` does it live.
- Speed, `grid_speed.mjs` (LOW, headless, old and new in turns, drawing off, CPU ms a frame): standing 11.7 -> 6.1, house being shot at 16.3 -> 7.2, flying and shooting 33.4 -> 8.9. Not measured on a phone.

## The worst frames (Dec 24)
`node pieces/vehicles/_tools/worst_frames.mjs 45 fight,flight,onoff` (LOW, real shaders and uploads, only the draw calls left out; HEAP=1 also lists who makes rubbish). It prints how many frames cost over twice the median and what each was doing.
- A shot asked every triangle of the street, hidden ones too. `plcFirst` (12pa_places) asks blocks of 32 triangles and skips what is hidden: 2.2 -> 0.1 ms a ray, same first hit in 8,000 rays (`ray_same.mjs`). `JAX.pieces.PLR.on = false` = the old way.
- The coal cutter is built between frames (`build(rest)`), and its shaders and the sleigh's aim ring are made one a frame beforehand: `vhWarm(...roots)` in 05q_sleigh.js, for anybody who brings something new into play. The coal lumps use the chain's surface and need no shader (`api.lumps(n)`).
- An empty InstancedMesh is put on layer 0 mask by the game (IM0, 10_update) until it holds something: a test that fills one by hand must set `layers.mask = 1`.

**Newest handover (Dec 24, game paused): at the end of `hud.md`.** The chapter HANDOVER below is the VEHICLES session's own.

## Off and clear of it, solid hills (Dec 24, owner now: THE SACK / HUD session)
- **Getting off**: `jvHop` in `05q_sleigh.js`. He used to land in the middle of the parked sleigh and the fortress folded open round him and the camera. Now he leaps .6 s to a free place 4.7 m beside it (camera view and houses are weighed, then behind, then ahead). Off in the air = he rides the deck down and leaps when it stands. `wsFort` waits for the leap, and sends him off if he stands inside its reach.
- **The far hills are solid**: `land.js` `ground(x, z)` = LAYOUT's `drawn` with the corners cached (1 to 2 us a call), used by `suburb.js` in the street's height, `12paa_home.js` joins it with the land beyond. `slpSnow` / `slpLift` (12ph) keep the sleigh and its camera above it at any depth. Flown at 22 m/s over the 53 m hill in the north and out to the west: never under the snow. Firs and cottages out there can still be flown through.

## HANDOVER (Dec 24, session closed)
Nothing is half done: all of it is in the live game, nothing is parked as a patch.

**Where:** `src/05q_sleigh.js` (flight, reticle, `vhWarm`), `05q_sleighride.js` (getting on and off), `05q_sleighwar.js` (the four forms, parked = one still mesh), `12pg_cutter.js` (coal cutter), `12ph_sleighplace.js` (the sleigh in a street), `01_world.js` beside `STATIC` (NEAR BOXES), `12pa_places.js` `plcFirst` (what a shot meets). Pieces: `pieces/vehicles/`. Tests: `pieces/vehicles/_tools/`.

**Switches:** NEAR BOXES (perf PERFORMANCE, `santa.grid` = OFF); shots `JAX.pieces.PLR.on = false`; COAL CUTTER (perf ENEMIES & BOTS, `santa.pcCutter`).

**Slow frames.** Two runs each of 45 s, a minute's worth, headless, never on a phone. The middle frame got faster too, so "over twice the median" is a lower bar afterwards; over 33 ms is the fair comparison. "After" is build 385; its second run also recorded memory, which makes it slower.
| | over 33 ms before | after | over 2x median before | after |
|---|---|---|---|---|
| fight | 15, 17 | 7, 13 | 16, 17 | 24, 27 |
| flight | 13, 16 | 5, 8 | 13, 15 | 5, 7 |
| on and off | 5, 5 | 3, 0 | 5, 5 | 4, 0 |

What is left, not fixed, and not yet passed on to the owners:
- Chimney houses built during the first seconds of play (`05zz_chimhouse` chhBuild, chhTwin, chhDinner, through `interiors/_lib/core.js` add, finishing): 25 to 60 ms each, several frames. The biggest group in the fight. `await rest()` between the parts, as in the cutter, should do.
- Shaders first built in play: `addGolem` Mesh/MeshStandardMaterial (about 25 ms here), `skMark` Mesh/MeshToonMaterial (10), `Disc/Mat.001` and `jetpack/Mat` (new in build 385), `body/MeshDepthMaterial`. `vhWarm` can take them, not the depth ones. For KIT.
- One 512 x 512 OffscreenCanvas uploaded early in the fight: 30 to 40 ms in the software renderer. Whose it is was not found.
- An enemy piece made in play (`12p_pieces` make, `rig.js`): 25 to 45 ms.
- Memory clean-ups: one of 40 to 105 ms after about 40 s of flight, in this Chromium; Safari may differ. The game makes about 30 to 40 MB of rubbish a second. Named makers: `nearSeg` + `at` in the roads' `geometry.js` (up to 7), `plcCam` (3, reusing its axis list did not help), `botAnim` (2.4).

**Open, waiting for the freeze to lift:**
1. Landing on roofs: runners settle on the ridge, a little slide in the snow, Santa steps off by the chimney. `api.height(x, z, y)` of the street gives the drawn roofs; the two breakable houses only have boxes. Check the room round `spots.sleigh`.
2. The coal cutter as the surprise of the last wave: LAYOUT agreed. `JAX.round.RND.R.wave` runs 0 to 3; one call when wave 3 starts, from `12pg_cutter.js`; a stolen present must not count.
3. One real rescue ride together with HANDS ON.
4. Two clients: tried once in the suburb street with the cutter (same rings, same lumps); not since NEAR BOXES, the shot test and the new lumps. Riding together is untested.
5. The reindeer walker: plan above.

**Never checked:** a phone, the sounds by ear, how the reticle feels. The coal lumps look different since build 385 (black coal, glowing core): `images/feedback/push/vehicles/coal_lumps.jpg`; Colin has not seen them.
