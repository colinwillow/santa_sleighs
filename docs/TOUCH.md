# TOUCH: his hands really do it (Colin, Dec 26)

Colin, on the garage: "right now ... you press the button and sometimes you kinda reaches out messy ... and sort of touches it and then it just sort of opens, but [it would] be really cool if he was physically moving the door handle ... the more tactile and dynamic and perfect ... one of the biggest reasons I love love love the bag is that it feels heavy ... if everything has that same feel, you know, open the fridge, slam it shut, the little jiggle, but everything lined up ... those little micro details make all the difference: subtle shake on objects, grabbing things in the right way, little micro noises."
His picture for it: an Unreal rig that reaches onto a shelf, left, right, up, middle, down, turning body or arm as needed, and takes a bottle or a box exactly.

## The law
**The hand moves the thing.** Nothing opens, shuts or jumps by itself while he is at it. The hand is on the handle BEFORE the door moves, and stays on it while it moves: the door's angle leads the hand, or the hand leads the door, never two animations side by side.

## Start from Cyanide (CYANIDE FIRST)
`src/12m_reach.js` (REACH AND GRAB, ?sb=reach) and `src/12o_door.js` in colinwillow/jax. Order there: look, walk to the stand point, reach (base clip per height: floor, waist, chest, overhead; the nearer hand), hand IK on top, lean when deep, tiptoe when high, arm kept outside the body, fingers close round it, pull back to the chest, stow. Clips from the Mixamo library: Unarmed_Grab_Torch_From_Floor / _From_Wall, Picking_Up_Object, Pick_Fruit(_1.._3), Reaching_Down, Opening(_1.._3), Open_Door_Outwards, Opening_Door_Inwards, Opening_A_Lid, Using_A_Filing_Cabinet, Pulling_Lever, Button_Pushing.
Arms only through the shared rig (docs/PLAY.md, ONE RIG FOR ARMS AND LEGS).

## What a thing says about itself (data, no code per thing)
- `grips`: where a hand goes: point, direction of the palm, kind of grip: `bar` (fridge handle, lever), `knob`, `ring`, `bottle`, `box` (two hands), `edge` (shelf, lid), `flat` (push), `pinch` (cookie, letter). Which hand, or either.
- `moves`: hinge, slide, turn, lift: axis, from, to, weight, how it sticks at first, where it bounces.
- `stand`: worked out from the grip and his belly, not typed in.
- `sounds`: touch, unlatch, move (follows the speed), stop, rattle of what is inside.

## What makes it heavy
1. Eyes and head go first, then the hand.
2. The first pull does nothing: it sticks. He leans back, it gives, seal or latch.
3. Speed comes from weight; he shifts his feet and belly against it.
4. At the end it bangs, bounces, and everything inside and on top jiggles, clinks, one bottle nearly falls.
5. Hands open a moment late and leave with a small follow-through.
6. A sound for each of these moments, quiet, recorded.
7. Pushing the stick lets him leave at any moment. Never longer than it is fun: open plus take about 1.5 to 2 seconds.

## Steps
1. **The test shelf** (`street.html?touch=1`): 3 columns x 4 heights (floor, waist, chest, overhead), shallow and deep, bottle, box, tin, cookie, present. Santa takes each and puts it back. Numbers: hand to grip under 1 cm, elbow in limits, no arm through the belly.
2. **The joystick on the garage desk.** Colin, Dec 26: "he completely misses the joystick by 90 degrees, reaches out to his right ... as if he's shoving some guy ... his hand joint, the middle of his hand, literally goes on the joystick perfectly, hell, he's literally moving the joystick." Cause: every thing in `assets/garage/poke.js` plays the same clip, `touch('slap')`, made for the alarm clock at his right. No thing may use a clip made for another place. One control point: palm on the knob, fingers round it, the knob carries the hand (or the hand the knob) through the whole pull.
3. **One refrigerator, perfect** (the garage): handle, pull, seal gives, light on his face, bottles clink, takes one milk with the other hand, drinks or pockets it, slams it with the hip or the elbow, it jiggles, something on top wobbles.
4. Colin plays it. Only when he likes it: knobs, drawers, levers, shelves, the car door, the dumpster, the sleigh, everything on the hand button's list.

## Every touch must DO something (Colin, Dec 26)
"You click the interaction button and something happens, but it's not really that monumental. I don't really know what it did." If a thing can be touched, one sees and hears at once what it did, and it is funny, useful or a clue. Otherwise it gets no button.
Where this goes: one finds out what to do by looking and trying, room by room: garage, other people's houses, later the factory as one big puzzle of several: search drawers, open them, start machines, drive claw arms and conveyor belts. "It's gonna be very tactile, and so building those interactions early [is] really, really important, making them tuned."

## BIG ROUND THINGS ARE PALMED (Colin, Dec 26)
"Something really wide ... look up a picture of an NBA player palming a basketball." Drawings: `images/feedback/push/characters/palm_1_hang, _2_side, _3_throw.jpg`. Fingers spread wide like a fan, only slightly bent, lying along the curve; the tips press past the widest line; the thumb stretches out to the opposite side; a little air under the hollow of the palm; nothing goes into the ball. So three kinds of grip by width of the thing: round a handle (fingers meet the thumb), round a neck or can (they don't meet), palming (spread). Too big for one hand: both hands from the sides.

## AFTER THE GRAB: DOWN TO HIS SIDE (Colin, Dec 26, played ?touch=1)
"It is really good. He reaches up well, he reaches out well." But the arm twitches on the way there, on the way back, standing and walking, and he holds the thing straight out in front. "If I grabbed a cookie off a shelf I would just be holding it down by my side, like a neutral hand, unless it was like a glass of water, then you would hold it up."
- **Default: taken, a short look at it at most, then the arm hangs as if the hand were empty.** From then on the recorded walk / stand / run moves the arm, only the fingers stay closed. No reaching code runs any more: nothing to twitch.
- **Open drinks** (milk, cup): elbow half bent, forearm in front of the belly, thing upright, moving a little with his steps.
- **Big things** (box, big present): both hands, against the belly.
- **Long things** (book, paper): at his side, flat against the leg.
- **Never** an arm stretched out in front while nothing is being reached for.
- **No twitching:** the elbow's side is chosen once per reach and only blends; the hand goes one smooth way there and one back.

## HE KICKS THINGS (Colin, Dec 27)
"I like that he kicks it. I don't want him to grab his foot like it hurts, that's a little cheesy. But I love the idea that he kicks stuff, kicks things open, kicks things when they don't work, kicks his car when it won't start."
- **One kick for everything:** `assets/touch/boot.js`: `const BT = await boot(H); BT.kick({ at, out, strength, mat, g, hit })`. Three recorded ones (toe, flat sole, sideways without looking; cut by `boot.py`), never the same twice in a row, left or right foot by where the thing is. The boot ends on the point (is it out of reach, his hips go along, `BOOT.lunge`; under 1 cm), rests there a moment, the thing jumps, sound by material. Nothing ever hurts him; the old clip with the hopping is gone for everybody.
- **Garage machine:** one bored toe; about three in ten times it chokes again, then the flat sole, hard (`SWALLOW.boot`).
- **Doors** (`assets/swingdoor.js`, `DOOR.boot`): running from 4.6 m/s or with both hands full he kicks them open and keeps his speed. `kick: false` = never (Walter), `kick: 'run'` = only at a run (the North Pole). Walking: as before. Locked doors: his hip, as before.
- **Cars** (`assets/cars/drive/cabrun.js`, `DUD`): one start in five. The normal way (`DUD.key`): he stands in the open door, reaches in and turns the key, it whines twice, he kicks the side behind the door, it runs, he gets in once: 2.7 s in all. One in four of these (`DUD.long`) is the long way: he sat already, has to get out for it and back in, 4.6 s. Not the first two drives, not twice in a row, no monster within 15 m, not the tinkerer's car nor the plow. `J.sure = true` = always starts (for a race, for the story).
- **Garage TV:** goes dark by itself after 18 to 40 s; a kick against its crate brings the picture back, on another channel. It is heard: boot on wood, the switch, a burst of static, then a few seconds of the new programme; close by it hisses quietly (`TVS` in `assets/garage/poke.js`).
- Films with sound: `images/feedback/push/kick/` (`all.mp4` = the four in one).
- Also through it: the ice round the boot, the club's snow machine, the vending machine.
