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

## The first big car (rounds 1 and 2) is gone
It hung on the wagon and Colin did not like its look. Its files were removed on Dec 26 (last in git at 71451c4d: `assets/cars/big.js`, `assets/bigcar/`, `drive/bigrun.js`, `drive/bigfire.js`); what was learned about flying went into the coupe's hover.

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
`street.html?drive=coupe` (car: `assets/cars/coupe.js`, also `assets.html#cars/coupe`; driving: `assets/cars/drive/couperun.js`; getting in and sitting: `coupe` in `cabs.js`; speed and size: `CARS.coupe` in `index.js`). Sheets: `images/feedback/push/big/coupe_0.jpg` (first shape), `coupe_1.jpg` (street), `coupe_2.jpg` (Santa sits, higher, smoke, light).
- He shuts the door, it opens by itself in 2.0 s, he may drive at once. He gets out: engines and shutters go in first (1.0 s), then he opens the door; it is an old car.
- Round rocket button HELD (keys Q, Shift): the four boosters come out in 0.9 s, then it shoves (`PUSH`: 7.2 to 16.9 m/s), sits down on its back wheels; let go = folded in. It also goes without the left thumb.
- **Where every part comes from (coupe_4; `pose`, `hang` in `coupe.js`): nothing grows, fades or goes through sheet metal.** Acts: `open`, `jets`, `boost`, `hover`.
  - `jets` (1.45 s): in each rear wing, behind the wheel, a roller shutter of six laths winds itself up (`PORT`, `LATHS`); behind it a dark bay with two rails; the engine lies in it pushed together to a third (three sleeves, `CUT`, `STOW`), rides out on its arm, comes up, draws out to its length and locks.
  - `open` (2.0 s): bonnet, boot flaps, a floor with presents and milk comes up out of the boot; clamps, then pipes out of their slots, the clamps snap; the rail over the roof comes out from under its edge.
  - `boost` (.9 s): the tail comes down like a tailgate, a rack with four round holders rolls up under the floor with the presents, four boosters push out one after the other (two sleeves each). The boot stays open now; on the road the round engines go back in once the boosters burn.
  - `hover` (.55 s): the engines turn down on their arms, the wheels lie flat (`fold`).
- Fire: four painted flames on the car (`heart`), smoke = the cigar's balls, grey-beige.
- The car itself: 22,100 triangles. In the town with the hover at most about 111,000 for the whole picture, upright.
- **Santa in it (coupe_2):** leans back, left elbow on the door, milk in that hand, right hand on the wheel, now and then a swig. Numbers: `coupe` in `cabs.js` (`LOW`, `aft`, `back`, `chin`), `HOLD` and `ELBOW` in `couperun.js`. His hips' own axes: z is up, y is back.
- The car stands .12 m higher on the snow (`lift` in `CARS.coupe`); fire light and headlights on the snow: `LIGHT` in `drive/coupefire.js`; smoke: `SMOKE` in `couperun.js`.
- **It hovers** (`drive/coupefly.js`, table `HOVER`). The rocket button (or Q): **a tap** = the round engines swing down, the wheels fold flat, it rises .76 m, floats, dips and sways; the next tap = down onto its wheels (something under it: it knocks and stays up). **Held** = boost, on wheels and hovering: the round engines flare within .15 s and push, the four boosters light when they are out; on the road the round ones then go in. The left thumb drives as on the road; the right one up = climb (7.6 m at most), down = sink, sideways = camera. It lifts itself over what lies under it. The leave button: it lands first. It climbs over cars, fences and low roofs; the sky is the sleigh's.
- Measured upright at 390 x 844 from the game's camera: 117,000 to 123,000 triangles, 110 draws, whole picture.
- **Smoke (coupe_3):** the balls of the shared smoke with a paint of their own (`FRAG` in `drive/coupefire.js`): no line, the rim crumbles, old ones go to pieces, the side towards the flames is warm.
- **Upright driving view, all cars:** `VIEW.sky` in `drive/index.js` = how high the horizon lies (.34: a third from the top). Sideways unchanged.

## The cover in his drive (Dec 26)
`street.html?town=2` (`&at=street&karen=0`: right there; `&cover=0`: without the cover). Sheet `images/feedback/push/big/coupe_3.jpg`.
- It stands beside the gate, nose to the road (`CLASSIC` in `pieces/town/plan.js`). Hand button at the nose: he takes the hem, walks backwards, the snow slides, the canvas lies in the drive. At the door: he gets in. Parked within 3.6 m of its place, hand button at the nose: the canvas goes back on, however crooked the car stands.
- Cloth: `assets/cars/carcover.js` (one grid laid along the car's outline, no simulation). Times and who does what: `PULL` in `pieces/town/classic.js`. The car itself is only made when he comes within 9 m.
- **The canvas is a bit too short (his: "you wouldn't really know it's there, but maybe that's part of the game"; sheet `cover_2.jpg`):** bumper, the lower half of the front wheels and one headlight peek out (`SHORT` in `carcover.js`); every 7.5 s the wind gets under one side, left and right in turn, runs along the car and the red shows (`GUST`). No arrow, no text. So the real car now stands under it from 16 m on (`PULL.near`).
- Two cars there: whichever he sits in is `window.DRIVE`; the plow keeps its own place, and only the plow drives into the painted tunnel.
- Moved in `yards.js` to make room: the flat inflatable, the broken sled, the broken fence with its post.
- Measured in the drive, eight ways round: upright 83,000 to 123,000 triangles covered (the car now stands under it), at most 125 draws; sideways not measured again.
- Nothing else reacts to it yet (Roger leaning on it, wiping off the snow, the polishing).

## Colin has driven it (Dec 26, night)
"Car looks good." To fix: camera must not flip in reverse (all cars: behind the nose, right thumb turns it, Cyanide's way), steering straightforward like Cyanide, no attacks while he sits in a car, hat through the roof, and "the jets just want to come out of nowhere, instead of there being a port that they fold out of: do a detail pass".
**It hovers:** "why does it have jets if it can't boost or fly ... basically you'd have a button that would go up into hover state and then you could go up in the air a little bit. Then you might say, why would you ever have a sleigh? I don't know, we'll figure it out." So: tap = hover, hold = boost, up to about 25 feet. Producer's proposal for the difference: the car is for the streets and low roofs, the sleigh for the sky, the chimneys and the big load.
**Later, not now:** swipe up on the right stick = jet push; shooting out of the window with right stick up (both as in Cyanide).
**Done (build with drive_fix.jpg):** camera, steering, no blows at the wheel, hat (all cars; `docs/areas/camera.md`). Sheet `images/feedback/push/big/drive_fix.jpg`.
**Done:** hover, boost at once, detail pass on the unfolding. Sheet `coupe_4.jpg`.
