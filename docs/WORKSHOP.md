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
