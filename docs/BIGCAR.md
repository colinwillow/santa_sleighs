# THE RUSTY CAR BECOMES THE BIG ONE

**Colin, Dec 26: "his little shitty old retro car that looks rusty and doesn't work turns into like a super machine type thing ... or like a flying"; "the rocket boosters that fold out are so big"; "larger than life"; and to building this first: "Sure!"** Why it matters: docs/STORY.md, "Small, huge, small again". Picture: `images/feedback/push/big/6_car_unfolds.jpg` (stages of an unfolding: `3_sleigh_unfolds.jpg`). The picture is the target for mood, size and silhouette, not a blueprint.

## What it must do to the player
Nobody expects it. The car coughs, he hits the dashboard, once more, and then far more comes out of it than could ever have fitted. For a moment it looks as if it stops. Then the ROCKET unfolds out of the trunk, too big, the car's nose goes up from its weight, he takes a sip, and they are off. It is funny because he finds it normal.

## The method (from Cyanide's transforming cars, docs/HERO_CARS.md and src/12zzm_herocar.js there; we take the method, not the look)
- Every part is modelled OPEN and in its place, and has `at` (its steps, in seconds) and `pose(q)` (where it is while a step runs from 0 to 1), `par` = the part it hangs on, `thud` = how hard it lands. One clock for the whole car, forwards = open, backwards = closed.
- All parts are ONE mesh; folding moves the points, at rest nothing is written. One draw for the body plus very few (glow, wheels, flames).
- Parts come from inside in a clear order with overlaps: never all at once, never one after the other like a list. Each lands with weight: car sinks on its springs, dust, snow falls off the roof, sound. Big parts go a bit past their place and come back.
- Small parts swell while they come out. Nobody notices, that is how too much fits in.
- Far away: a simple form without ink and small bits.

## What comes out (household things, never polished steampunk)
Hood splits, engine rises, far too big, with trumpets as intakes · tub over the nose as armor (we have it) · two ironing boards out of the doors as wings, covers on · wheels fold flat and become fans · gramophone horn as a cannon on the roof · floor lamp, still on · last: THE ROCKET on a scissor arm out of the trunk, longer than the car, red and white checks.

## Color
Shut: rust, mustard, dirt, as now. What comes OUT is rich and saturated and glows a little from inside (candy red, violet, emerald, orange, gold): the old toy magic. The border must be sharp. This is the first place where the rule is tried.

## Limits
170,000 triangles / 200 draws in the picture, on the street, upright and sideways, open car included. Recorded sounds only. Shake only when the rocket lights, short.

## What is built (Dec 26, round 1, first look; not polished)
- Try it: `street.html?drive=tinker&big=1`. He sits in it, motor on; the round rocket button (or R) unfolds it, in the air the same button (or R) lands and folds. Not in the real town yet, no start page entry yet.
- Parts, order and times: `assets/cars/big.js` (SEQ, THUDS, `pose(t)`, one mesh). Clock, camera, flight, horn gun: `assets/cars/drive/bigrun.js` (RUN, FLY, CAM, DISC). `drive/index.js` hands the car over while `G.on`.
- Sheet: `images/feedback/push/big/car_1.jpg`.

## TWO STEPS: FIRST IT IS STILL A CAR (Colin, Dec 26)
**Colin**, with a picture of a red sports car full of home-made gear: "this car could look like a completely normal car and then when you get into it like the back thing kind of opened up, the rockets kind of stick out, front hood transforms a little bit." "Let's see where it goes", "I don't know if this is the best reference." The picture is someone else's and shows a real make of car: it stays out of the repo, and neither that car nor its badge is rebuilt. Ours stays the rusty mustard station wagon.
What the picture does well, in words:
- **The car's own shape stays.** One still sees roof, doors, windows, hood. The machine grows OUT of the body along its real seams: hatch, hood, rear fenders. Nothing is simply put on top.
- **Two fat round engines at the rear corners**, half fender, half jet: same paint as the body, pale worn metal ring, dark fan inside.
- **The back is open like a workshop shelf:** two upright flaps, between them presents, cans, tins, hoses, a tall white flask. Dense, but tidy: everything has its place.
- **Pipes and cables run over the body** from the front wheel to the engine, held by clamps.
- **Few colours, big calm surfaces**, small stickers, chips and rivets on top. That is why it reads at once.
**The steps** (the split is the producer's proposal, waits for Colin's eye):
0. Closed: a completely normal, shabby station wagon. Nothing gives it away.
1. HE GETS IN, about 1.5 s: hood lifts a hand's width and breathes, rear fenders turn out into two round engines, hatch splits into two upright flaps, the shelf slides out, pipes click into their clamps. It still drives as a car, faster, and hovers over snow.
2. ROCKET BUTTON: the outrageous part as built (rocket out of the trunk, horn, wings, tub onto the roof). Only for the big moments.

## What carries over to the new body (round 2, parked on the wagon until the body is picked)
Try it: `street.html?drive=tinker&big=1`. The plain wagon and its paint are unchanged.
- **The set `assets/bigcar/`** has its own painted sheet (`plates.webp`, 16 squares); the squares are named at the top of `assets/cars/big.js` (`REDP`, `CLOTH`, `GUTS` ...). `wrap()` lays a square round a turned thing, `crate()` on a chest, `face()` on a disc.
- **Does not depend on the body:** rocket (nose up 25 degrees, to his right), horn, ironing-board wings, scissor arm, blowing wheels, engine and trumpets, bathtub and furniture, the clock (`SEQ`), fire (`drive/bigfire.js`: burning smoke, two borrowed street lamps).
- **Depends on the body, to be fitted again:** both halves of the bonnet, bumper, roof rack, places of everything, Santa in the window (`LOLL` in `drive/cabs.js`).
- **Cameras** (`CAM` in `drive/bigrun.js`): it looks for a free place at the front corner on his side and backs away; if there is no room behind it, it sees wider. In flight it stands higher and further back.
- He lands inside the town only.
