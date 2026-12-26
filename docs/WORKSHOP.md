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
Room for it (Dec 26, after the middle forms, `assets/workshop/mid.js`): 27,000 triangles free at the worst spot upright, 15,000 sideways; a step may cost about 2,500 triangles near, 900 far.

