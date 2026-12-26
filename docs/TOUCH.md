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
2. **One refrigerator, perfect** (the garage): handle, pull, seal gives, light on his face, bottles clink, takes one milk with the other hand, drinks or pockets it, slams it with the hip or the elbow, it jiggles, something on top wobbles.
3. Colin plays it. Only when he likes it: knobs, drawers, levers, shelves, the car door, the dumpster, the sleigh, everything on the hand button's list.
