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
**Colin**, with a picture of a red sports car full of home-made gear: "this car could look like a completely normal car and then when you get into it like the back thing kind of opened up, the rockets kind of stick out, front hood transforms a little bit." "Let's see where it goes", "I don't know if this is the best reference." (Correction: he made the picture himself in Midjourney; it is now in the repo as colin_1.) It shows a real make of car: neither that car nor its badge is rebuilt. Ours stays the rusty mustard station wagon.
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
- **Boost** (`BOOST` in `assets/bigcar/parts.js`): boiler, milk churn, chimney pipe, gas bottle and coffee pot fold out of the back in .82 s while the stick is held all the way forward, each on its scissor arm with its own fire; let go and they go back the other way round, the boiler sticks and he hits the roof. In the air so far; on the road when step 1 exists.
- **Ready, not on a car yet:** the round engine out of the rear fender (`jet()`: size, body colour or painted square) and the shelf behind the hatch (`shelf()`: width and height of the opening); both in the inventory, `assets.html#bigcar/*`.
- **Triangles in one picture:** street upright and sideways 91,000 to 154,000 with all boosters out. The 539,300 of round 1 was no picture: while the page warms up the counter adds several pictures together.
**Boost (Colin, Dec 26, second picture: a car that vanishes behind a bundle of jets):** "This might be a little over the top, but maybe there's a mode where you hit boost and extra boosters fold out or something, I don't know." So: only WHILE boost is held a bundle of extra boosters folds out of the open back, one after the other, clack clack clack, in under a second; let go and they fold in again in the opposite order, the last one gets stuck and he hits the roof with his fist. Each is a different household thing: boiler, milk churn, chimney pipe. Works from step 1 on, on the road too. Pictures of our own car: images/feedback/push/big/9_step0_closed, 10_step1_open, 11_boost.

## THE CAR IS AN OLD CLASSIC UNDER A COVER (Colin, Dec 26, later; replaces the wagon as the car that transforms)
**Colin:** "You go down some average neighborhood and there's an old timer, he's got a really nice old car in the driveway with one of those car covers over it. It used to be a nice car, he's taking really good care of it, you never see him drive it. He's got this old classic car, maybe it's not in perfect shape, but then it can do this."
- **Why it is right (producer):** it is who he is. What he once was stands under a cover in his own driveway. The player walks past it from the first minute and nobody says a word about it.
- **The rusty wagon stays** the everyday car and the plow.
- **Until then:** the cover stirs in the wind. Go near: he straightens it, wipes snow off, walks on. Hands off for everybody: Roger leans on it once.
- **The moment:** when it gets really bad, he goes home, stands before it, pulls the cover off. No music, no line. Then step 1, then the rest.
- **Afterwards** he parks it and puts the cover back on. Every scratch is still there next morning, he polishes it.
- The steps and boost above hold for this body. Our own design, no real make. Which body: Colin picks (images/feedback/push/big/13_three). Pictures 9 to 11 show the steps on the wagon. "Producer" lines wait for his word.

## THE LOOK: CALM, BOXY, RED (Colin, Dec 26, evening. THIS WINS over everything above about looks)
**Colin** on our pictures 9 to 14: "I kinda like my reference images a little better, yours get fucking insane ... the years of the cars when they were kind of boxy, an old Chevy, old Ford, the DeLorean, kind of an older muscle car, see Santa rocking those ... the color scheme, I probably shouldn't have told you to go wild with the colors ... those colors are just getting out there. The arms are getting crazy. It just looks ridiculous."
- **Targets now:** his own two pictures, images/feedback/push/big/colin_1 and colin_2 (made by him in Midjourney; correction: they are NOT somebody else's), and 15_boxy_closed, 16_boxy_open, 17_boxy_boost, drawn after them. 6_car_unfolds, 9 to 14 and plates_big are OUT as targets for looks.
- **Body:** our own boxy two-door muscle coupe, late 1970s: straight edges, long flat hood, square headlights, steel wheels, faded red, one grey primer fender. The shape in his pictures is a real make: take the taste, not the car, no badge.
- **Colours:** worn red, off-white, dark grey metal, a little teal. No purple, no pink, no gold, no brass, no glow out of every seam. Fire: white and pale orange, thin teal edge. Smoke: plain grey-beige.
- **Machinery sits tight on the body.** No scissor arms, no household junk on the roof, no horn, no ironing boards, no bathtub. Big plain surfaces first, detail in few places.
- **Boost:** four to six round boosters fold out of the trunk and sit close together, about as wide as the car (colin_2 middle, 17).
- **Still true:** the old classic under the cover, the wagon as everyday car, closed = completely normal, opens when he gets in, the giant rocket only if Colin asks for it again.

## The coupe (Dec 26): it drives
`street.html?drive=coupe` (car: `assets/cars/coupe.js`, also `assets.html#cars/coupe`; driving: `assets/cars/drive/couperun.js`; getting in and sitting: `coupe` in `cabs.js`; speed and size: `CARS.coupe` in `index.js`). Sheets: `images/feedback/push/big/coupe_0.jpg` (first shape), `coupe_1.jpg` (street).
- He shuts the door, it opens by itself in 1.5 s, he may drive at once. He gets out: it shuts and is an old car.
- Round rocket button HELD (keys Q, Shift): the four boosters come out in 0.9 s, then it shoves (`PUSH`: 7.2 to 16.9 m/s), sits down on its back wheels; let go = folded in. It also goes without the left thumb.
- `pose(t, b)`: t = open, b = boost (engines in, tail slides under the car, lamps lift, four boosters out).
- Fire: four painted flames on the car (`heart`), smoke = the cigar's balls, grey-beige, colours in `LOOK`.
- Measured on the street, open and boosting: 48,000 to 50,000 triangles upright, 70,000 to 72,000 sideways; the car itself 18,700.
- Not over yet: flying and its cameras. They still live on the wagon (`?drive=tinker&big=1`, `cars/big.js`, `bigcar/`, `drive/bigrun.js`); those files go when both have moved to the coupe. Then the car cover and the driveway.
