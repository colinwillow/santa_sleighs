# THE WORKSHOP: the heart of the game, and where it starts
**Colin, Dec 26:** "I love to spend a ton of time just making stuff, all these little local pieces go into one spot, it's really impressive. Everything's interactive, everything is moving." "I want people to go into an area and just be fascinated by it, like, what the hell is this place." "I want contrast: dingy mixed with crazy but cool, retro, gothic, Santa the tinker, but also boozer." "You infect one part of the game, and only once it's thoroughly infected you spread outward." "I'm curious to see what you can make when you do a ton of passes in one area."
Pictures: images/feedback/push/workshop/1 to 6 (docs/vision/gen_workshop.py). Machine rules: docs/VISION.md, THE MACHINES. Hands: docs/TOUCH.md.

## What it is (producer's proposal, open to Colin)
Under the shabby garage lies the OLD workshop: tall as a church, sooty brick, iron ribs, forty years of machines out of toasters, bicycle chains and hair-dryer hoods. The tool wall swings open, the garage floor sinks like a lift (picture 6), and there it is (pictures 1 and 2). Here he once made every toy by hand. Then came THE WORKS, the automatic factory on the hill, the elves were let go, and he only comes down here to drink. So: the garage is what he has become, the workshop is what he can do.
- **He is the tinkerer.** There is no second inventor: the station wagon that unfolds is HIS car, he built it.
- **Mrs. Claus** (Colin's idea: "the old ball and chain, she's nagging, he's distant"): for now only a voice out of a brass speaking tube. He holds a sock over it (picture 5). Open: what she is to him, whether one ever sees her.

## Why one comes back
Out into the town -> trouble (fight, drive, climb, deliver) -> parts home in the bag -> build the next contraption here -> it opens the next piece of town. Every finished job makes the hall itself fuller, louder and brighter.

## Built in passes, one place, until it is really good
1 shape and the first look, 2 what moves, 3 what his hands can do, 4 sound, 5 light, 6 clutter and traces of forty years, 7 jokes, 8 who lives here, 9 secrets, 10 frame rate and glitches. After every pass a sheet, and Colin walks through it. Nothing new outside until he says this is it.
Size: one hall about 26 x 26 m, 14 m high, several levels. Under 170,000 triangles and 200 draws in every view; machines far off in simple moving forms. One file per machine, so that several can build at once. Address: `street.html?workshop=1`.

## Pass 1
- **A, the hall** (`assets/workshop/`): shell, lift with the first look, catwalks and ladders he can climb and jump between, skylight, clock whose pendulum drives everything (one shared beat, `W.beat`, that all machines follow); THE MACHINE (picture 3): twelve steps make ONE toy, slowly enough to follow, the lever really pulled; the car bay (picture 4) with his car on the turntable, unfolding.
- **B, his corner and hand things** (`assets/workshop/hands/`): armchair, milk still that fills a glass, speaking tube and sock, letter tubes, the crane with claw one steers oneself, a row of levers like piano keys, drawers with something in them.

## The way down (`assets/lift/`, `street.html?town=2&at=lamp`)
- **The lamp is the switch.** An old floor lamp stands by the gate; he pulls its cord, the bulb comes on, something lets go below, and the piece of floor he stands on drops. In the hall the same cord takes him up again. No sign, no words.
- `plan.js` numbers (the hole, the shaft, `DOWN` / `UP` speeds, `EYES` = the camera), `index.js` the shaft's tiles, rails and sounds, `cut.js` cuts the piece out of the floor with everything flat that lies on it, `ride.js` the ride and the change of stage.
- **No loading screen:** the hall is put together in slices while he falls; if it is not ready, the shaft's walls simply go on passing. 1.5 s after he has arrived the garage's memory is let go, and it is put back on the way up. After he is back up the hall's is let go.
- **The hall hangs at its true depth** (root y -29.9). `run(L, o)` in `assets/workshop/run.js` takes `o.stage`. The hall's own part 'lift' is only made tiny, ours stands in its place. `SHOP.hold` = 1 on the way down: the hall's own first look does not run after a ride, the camera of the ride hands over in one second.
- The bag comes along on his shoulder or if it lies on the piece, and falls over at the brake. Left anywhere else it stays there until he is back.

## THE MACHINE, steps 5 to 12 (ideas, nothing built; steps 1 to 4 are in `assets/workshop/machine.js`)
The bow round the tower's foot is full after step 4. The tower swallows the horse there; steps 5 to 11 go round the back and up along its side, seen through big holes in the iron, and the slide stays the end. Each step: one thing from the junk yard, one thing that nearly goes wrong.
- **5, drying:** three hair-dryer hoods from a salon. The first blows warm, the second cold, the third blows the horse off the belt; it sails to the end of its string and is wound back in.
- **6, the mane:** a sewing machine with a treadle runs away along the neck, does not stop, sews the horse to the belt; a pair of garden shears frees it.
- **7, the eyes:** a chewing-gum machine drops one eye, then nothing. A fist on a spring hits it: forty eyes. Two stay on, a little crossed.
- **8, the test:** a toaster. The horse goes in, the handle clicks down, wait ... it flies out over the machine and lands in a soup ladle that was only by chance on its way past.
- **9, wheels:** a slot machine with wheels for pictures. Skate, pram wheel, slice of lemon. Again. Four different wheels, and they are screwed on before anybody can object.
- **10, the voice:** a bellows and a car horn look for a neigh: quack, ship's horn, sneeze. The sneeze stays; from then on the finished horse sneezes when he picks it up.
- **11, the good look:** a magnifying glass on a bicycle fork goes round the horse, very slowly; a big rubber stamp marked with a tick rises, trembles, and misses. It stamps the belt.
- **12, the present:** two gloves on scissor arms wrap paper, ribbon and themselves; the bow is perfect, one glove stays tied in. That is what comes down the slide.
Room for it (Dec 26): every measured view is under 155,000 triangles (worst 153,300 sideways beside the crane, 150,300 upright on the east gallery; the limit is 170,000). Measure with `node tools/hall_spots.mjs`: it rides down in the joined town and looks round on the platform and at twelve spots. A step may cost about 2,500 triangles near, 900 far. Name its larger parts in `mid(...)` (`hands/index.js`), then they get their simpler forms by themselves.

## The car bay, round 1 (Dec 26, `assets/workshop/bay.js`, sheet `images/feedback/push/workshop/bay_1.jpg`)
- The round plate is a RECORD with his station wagon on it. Beside it a gramophone: he cranks it (four turns, two beats each, half a round of the plate; button again or walking off = stop), the horn plays as fast as the plate turns.
- In front of the car a rotary clothes dryer in a tyre of concrete. Its two noses: the bathtub and half a folding guest bed. He pulls the chain of the lavatory cistern: the car comes round by itself if it is turned away, one arm lifts the old nose off, the dryer swings half round, the other drops on. About 7.6 beats.
- The choice is kept in `localStorage santa.nose` (`tub` or `bed`, `assets/cars/bed.js`, event `santa.nose`) and is what the car outside folds out. The tub shoves as before. The bed is sprung: what it hits flies off further, and the car bounces back (`spring` and `boing` in `pieces/town/plough.js`, used in `shoves.js` and `drive/index.js`).
- Triangles: the bay costs about 20,000 near and 2,900 from afar (10.5 m on, its own far form, `plain`).
- Not yet: the car arriving through the shutter, arms and lifts from the walls, the view underneath.

## The car bay, round 2 (Dec 26, sheet `images/feedback/push/workshop/bay_2.jpg`)
- **Light**: a washing-up bowl upside down on a chain over the record (part `lamp`, swings a little), its pool in `plan.js` LIGHTS, its beam in `beams.js`. The car takes two thirds of that light (`dress()` in `bay.js`), or its paint burns out.
- **Home by car** (`street.html?town=2&at=tunnel&karen=0`): in the field west of the garage hangs a bedsheet with a tunnel painted on it (`TUNNEL` in `pieces/town/plan.js`, item `tunnel` in `assets/cars/homeward.js`, the painting itself in `assets/workshop/sheet.js`). He drives into it (`pieces/town/homeward.js`): the cloth whips over the lens and he drives IN the painting until the hall is ready, at least 1.9 s. This is the loading time. The hall starts to load only when he turns in towards the sheet.
- **The arrival** (`A.bay.arrive(done)`, table `IN`): shutter up (part `gate` in `shell.js`, behind it only the dark), the car rolls in with the sheet over its windscreen, brakes, the record has not braked and carries it round to the dryer, playing; the shutter falls; he stands beside the car, the sheet slides off. 4.7 seconds, a thumb cuts the turning short. Up again by the lamp as always; his car then stands in front of the sheet, nose to the road.
- `L.roll({ keep, step, ok, done, hall })` in `assets/lift/ride.js` is the way in for anything that arrives without the lift.
- **Tried by script**: swap to the bed and back to the tub; the bed throws a (stand-in) small monster; bounces off the bank at the road's end (3.0 to -1.9 m/s); Karen's whole job with the bed on is won after about a minute of driving, the bed shoves like the tub. Second trip home after coming up works.
- Triangles: from afar 3,300, close up 17,800 (was 19,000; less would show).
- Open: a phone; sounds by ear; a real monster in front of the bed; arms from the walls, the view from underneath.
