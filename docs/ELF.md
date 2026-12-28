# THE ELF, HIS VACUUM, AND SNOW (Colin's ideas, Dec 26)
Pictures: images/feedback/push/elfvac (1_vacuum, 2_throw, 3_snowgun, 4_snowball); made by docs/vision/gen_elfvac.py. The gnomes in 3 and 4 came out looking like our elf: ours keep their own design. **His name is MURRAY** (working name, Colin, Dec 27); older notes and the code say Roger / `roger`, files are not renamed.

## Three elves (Colin, Dec 27)
"We could literally have all the elves, we could have Murray, Bernie and Lenny. As a trio they could be really fucking shit up together." Pictures: images/feedback/push/elves. Nothing built; Colin makes the models. Characters are proposals:
- **MURRAY:** done with everything, comes along anyway. Our elf.
- **BERNIE:** the oldest, heavy, bad back, kind, tells stories nobody asked for.
- **LENNY:** tall, thin, shifty, always has an angle, owes everybody money.

Until Colin's models are there: one body, a table of clothes, hair and build, `pieces/corner/people/sets.js` (a new elf = a new line; `person(S, 'elf', { as: 'lenny' })`). The elf with the present in the street is BERNIE (hand on his bad back, ACHE in `elf.js`), in the booth at The North Pole sit Lenny, Bernie and two more. MURRAY is only the one who goes with Santa (roger.js, helper.js, beside.js). Sheet: images/feedback/push/opening4/4_elves.jpg


**Colin:** "Your little elf guy could be semi-autonomous, he follows you around, but he's on his own little leash and he's got a little backpack on and he's vacuuming up spare toy parts." "Those old vacuums where the bag was flimsy, but when you turned it on, the bag would inflate." "You can grab him and throw him, at enemies but like dynamically, there will be parts of the game where you got to get up to something and you can't." "Maybe there are times where you can switch to be him, you crawl in a crawl space that you can't fit in."

## Collecting is never work
Santa never has to go back for anything. What lies near him flies into his sack by itself, like a coin. The elf gets the rest: he sees parts, runs, sucks them up, and tips them into Santa's sack when his own is full.

## The elf
1. **On a leash:** stays within about 10 m, never in the way, never needs orders. Afraid of big monsters, hides, comes back.
2. **The vacuum:** limp cloth bag on his back; motor on: it blows up like a balloon, bigger than he is, parts poke at it from inside. Too full: his feet leave the ground and Santa pulls him down by the boot.
   **The machine on its own** (Colin, Dec 26): not on his back but on two wheels, dragged by the hose like the sack (5_cart.jpg), or floating like a small hot-air balloon (6_floating.jpg). If he is grabbed or knocked over he simply lets go. Santa could use it too. Every piece makes a fat bulge in the hose. The cart is built first, as a switch next to the backpack; Colin chooses.
3. **Grab and throw:** tap when beside him. The vacuum drops off by itself, like the sack; afterwards he gets it and puts it on again. Aimed like a grenade, same arc. At an enemy: he clings to its head and blinds it. At a ledge or window: he climbs in.
4. **Being him:** thrown into somewhere, the player is the elf until he comes out: crawl spaces, ducts, narrow chimneys, attics. Opens the door for Santa, lets down a ladder, throws a switch. Small, weak, quick, sees things from below.

## Snow
- **By hand** (in work): snowballs left, right, left, right like a madman; held up, one grows until it is as big as he is.
- **The snow gun** (later): milk churn on the back, hose with funnel sucks up snow from the ground, crank launcher fires it. Leaves a bare track. Built on the old snow blower (assets/weapons/snowblower.js).

## How he gets the job (Colin's idea, Dec 26; not started)
**Colin:** "Your first battle where there's a lot of enemies, a parking lot, and you kill a lot of toys, and afterwards he grumbles to himself, I gotta collect all the pieces, and then you have to go around with a vacuum, connect your bag to it, and vacuum up all the toy pieces. After that he says that was annoying, that was a lot of work. So your next thing is recruiting the elf to work with you and follow you around, so that now you don't have to manually collect all the pieces."

The chore comes ONCE, so that everybody is glad when the elf takes it over. It is the exception to "collecting is never work". **Changed Dec 27 (Colin):** "Small pieces would fly into the bag when he walks by, and he'd have to stuff the big ones in himself." That is so from the first bag on, with the elf or without him (`assets/monsters/leftovers.js`); the elf fetches what lies further off, and never the big ones.
1. **The lot.** First fight against many. Quiet afterwards, parts everywhere.
2. **The chore.** He looks at it all, grumbles. An old vacuum (from the trunk of a car or the garage), his sack buckled on as its dust bag: motor on, the SACK blows up like a balloon. You vacuum by hand, hold and sweep. Short: two to three minutes, and funny all the way: the hose clogs, the sack pulls him off his feet, a hand grabs back. Proposal: the parts twitch and creep together, whatever lies too long gets up again as a small patchwork toy. So there is a reason for it, and some pressure.
3. **"Never again."** Out of breath, hand on his back, milk.
4. **Hiring: Roger at The North Pole** (Colin, Dec 26; the club, docs/CLUB.md). See below.

Place in the story: after the snowman (beat 11), before The Works.

## Who Roger is (Colin's idea, Dec 26; the name is a working name)
**Colin:** "Because of automation the elves don't really work at the factory anymore, so they're washed up too." "He's just drinking at the North Pole, watching the dances, because he's been out of work ever since the factory went full automation." "It's like asking the buddy that you fired to help you clean up your mess after you fucked everything up, and why would he help you."

An old elf, hundreds of years in the factory, as tired and washed up as Santa. Clearly a grown, old man.

Proposals by the producer, open to Colin:
- **The note was his.** Last day of work, box under his arm, he left it on the controls: SHUT DOWN THE WORKS. BOTH SWITCHES. Santa has been using it as a coaster since. So Roger warned him.
- **Why he helps:** not for the apology, which Santa cannot get out. Santa mumbles that the machine is broken. Roger laughs until he falls off the stool. Then he hears it is still RUNNING, and stops laughing: he built it, he knows what it does. And: he wants his job back, in writing, on a napkin. Gloria is the witness.
- **He knows the factory:** in The Works he is the one who fits through the ducts and knows where the second switch is.
- **The other elves** were let go as well and are all over town with bad jobs (car wash, mall Santa's elf, night watchman). One after the other can be won back.
- **At the end** the machine stays off and the elves are back.

## What exists
pieces/corner/people/helper.js: an elf who trots behind Santa on the delivery round (?deliver=1&elf=1), carries a present, hides from monsters. The elf as the playable figure: ?santa=elf.

STEP 1 stands (Dec 26, shipped unverified): pieces/corner/people/roger.js. He trots along in the opening walk (from the end of the first fight until Santa climbs into the sleigh), the plain street, the parking lot and town=2. The switch: `ROGER.on`; `?roger=0` for one visit without him.
- What toys leave behind: chips (assets/monsters/debris.js, they now lie 40 s) and cogs, wheels, springs, doll hands and heads (toyparts.js). He fetches the nearest, wheels and heads get stuck in the nozzle and are kicked through. Full: he floats, Santa pulls him down by the boot, he empties it into the sack.
- What lies within 2.5 m of Santa flies into the sack by itself. The only count: `S.parts.n`. What parts are for is open.
- The vacuum is its own thing (vac.js): `ROGER.vac.drop()` (window.ROGER) lets it fall, he picks it up again. Poses: vac.py writes elf_vac.json. Footwork shared with the delivery elf: feet.js.
- The vacuum's look (vac.js, second pass, sheet corner/elf_vacuum2.jpg): dirty cloth with folds, seams and patches from its own canvas, at most three real things pushing out of it, chrome drum with straps, hose in one big curve. Elf and vacuum together 8,800 triangles near.
- Parts lie there also while he is still away (the opening's first fight) and wait for him.
- THE LONG LEASH (Colin, Dec 26: "he's on too tight of a leash ... more autonomous ... not immediately, like a person doing something, subtle delays"): all numbers in two tables at the top of roger.js, `LEASH` (how far, how soon he notices, how round his way is) and `WORK` (looking, pauses between pieces, wiping, daring). He has his own spot 3.4 to 6 m from Santa; big monster near: behind a car, now and then a dash for one piece.
- His way round cars: ways.js on the monsters' map (assets/monsters/path.js). 30 spots in the lot with something in between: 30 reached, the old way of going 12.
- The cloth bag can be taken off: `ROGER.vac.bag = false`; `ROGER.vac.outlet` = where the air comes out ({ at, up, r }).
- Far things in the parking lot are drawn simply (pieces/corner/thin.js: weapons on the ground beyond CARRY.far, cars beyond PLAIN in place/index.js). Never thin a mesh with layers 0, that takes it out of its pack (assets/pack.js).
- Idle: vacuums the snow and freezes, gets stuck on Santa's trouser leg, sneezes dust. Walter's garden figure is not built.

## Order, each its own small step, only on Colin's word
1. He follows everywhere and vacuums. 2. Grab and throw. 3. Being him, with one small place made for it: Walter's attic. 4. The snow gun.

## Grabbing and throwing him (built Dec 26, `pieces/corner/people/throw.js`; tables GRAB, FLY, CLING)
- Hand button within 2.5 m (his head): Santa has him by the collar, the vacuum drops where he was. A swipe hits with him (arcade blows of the cane, `window.ROGER.held` in `santa/fight.js`), the button again (two feet on the ground, arrow down) puts him down.
- **The right thumb, as with the big snowball** (Colin, Dec 26: "I should be able to throw him by pressing up on the right stick"): UP HELD = over Santa's head, bow and landing ring, longer = farther (5 to 20 m/s), let go = he flies; the camera steps aside meanwhile, or both of them hide the ring (HEAVE, SEE). DOWN HELD = round by the collar, faster and flatter, each turn hits everybody he meets; let go = he flies round Santa in a widening circle through everybody and then straight on (WHIRL). A jump, a roll or a blow to Santa: back to hanging. Controller: RT = up, LT = down, LB = the throw button, Y = down on the ground. In the air down stays the sack's.
- **He has weight** (`people/held.js`, table HANG): one body on a short rope with drag and gravity, his arms and legs trail behind; at most 70 degrees to the front and side, 35 backwards, 11 towards Santa, twist 50, and never into Santa's arms, belly, thighs or the ground (his and Santa's real thickness, measured on the skins). `held(HB, B)` is made for anybody whom Santa will hold one day.
- **He is somebody** (MOOD, clips kicks, there, sulk, guard, hop in `vac.py`): kicks when he is picked up, points where he wants to go while Santa walks, puts his thumbs in his braces and turns his nose away when Santa stands about, hides his face when he is used as a club.
- **Hit where he stands** (CROSS, nobody else about): a hop, a stagger, after Santa and a kick against his shin; nobody is hurt. A charged blow or the fourth quick one sends him flying.
- **His voice** (`people/voices.js`, table RO, files ro_*): one mouth, a new sound cuts the old one off, never the same take twice in a row, 4 % up or down, not while Santa speaks (what he says when he just hangs there).
- The throw button takes him like a grenade: `MILK.load({ icon, hand, go })` in `assets/weapons/milk.js` is open to anything else that should be thrown from that button; `load(null)` takes it off.
- Big ones (from 1.6 m, with a head): he hangs on the face, they stagger blind (`foe.blind`) and bump into others. Small ones he bowls over. A nutcracker throws him back after 1.25 s: the hand button catches him while he is within 4.5 m.
- On the ground: rolls, sits dizzy (longer the more he was used as a club), gets up, angry, back to the vacuum. On a roof or behind a fence: after 3 s he comes walking round a corner.
- **Walter's attic** (`people/attic.js`, table ATTIC, plain street): the window in the gable over the front door stands open. A throw towards it (within 0.3 rad) is led to the gutter: he hangs and kicks, pulls himself up, sticks in the window with his belly, rummages, a crate with three bottles of the good milk flies out (later visits: one bottle), he jumps back and can be caught. For "being him": set `S.spots.attic.inside = (spot, done) => ...`, it is called instead of the rummaging.

## The vacuum on a cart (`?vac=cart`, built Dec 26 so that Colin can compare; `people/cart.js`, table CART)
- Two big wheels, a caster, planks, the motor with the balloon on top, a red pump with two gauges. Roger holds only the nozzle on a 1.75 m hose: slack it lies in the snow, tight the cart comes with a jerk. Own weight and speed: rolls on, leans, hops over curbs, catches on corners (free after 1.1 s with a hop), runs downhill by itself. He lets go of the nozzle when grabbed or knocked over, and picks it up again there. A full bag does not lift him: he runs to Santa and empties it.
- In both versions each swallowed part makes a fat bulge that runs up the hose, crumbs a small one (table LUMP in `vac.js`).
