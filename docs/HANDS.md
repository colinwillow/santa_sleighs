# TWO HANDS, TWO BUTTONS (Colin, Dec 25, an experiment he wants to try)
"What if there was one on the left and the right and you could actually equip anything on the left or the right."

## The buttons
- One weapon button at the right edge (as now) and its mirror image at the left edge, same height, same glass. Each belongs to that hand.
- Tap = put away / out again, that hand only. Held = the ring opens towards the middle: the mitten (empty hand) first, then what he owns and what fits in one hand.
- Picking something the other hand holds moves it over, unless he owns two of it (hand guns: as now; cane and bell: a second one comes out of the bag).
- A two-handed gun takes both: the left button turns gray and does nothing. Putting it away or picking a one-handed thing brings back what the left hand had.
- The left button must never swallow the walking thumb: only a touch that starts ON it counts, and sliding off it early walks.

## What the thumbs do (right stick, no new gestures)
| in his hands | swipe | hold up |
|---|---|---|
| nothing | fists | hat throw |
| one cane / bell | its string | its spin |
| two of them | a string of its own with both, wider and faster | double spin |
| gun + cane / bell, either way round | the cane / bell strikes | the gun shoots |
| two guns | blow with a gun | both shoot |
| a snowball in each | fists | right, left, right ... |
| snowball + cane / bell | the cane / bell strikes | the ball hand throws, half as fast |

## The bag left, everything else right (Colin, Dec 27)
"We should probably keep it so that he drags the bag with his left arm, that way his right arm is always available for a gun or at least one weapon, and also throw the milk, drink the milk, everything."
- **The bag is always in the LEFT hand**: dragging, picking up, swinging it up, holding it on his back, in every start. `HAND` / `FREE` at the top of `assets/sack/index.js`; `S.sack.hand` says 'Left' or null.
- **The RIGHT hand does the rest**: weapon, drinking, throwing, taking things, digging in the bag, knocking.
- **It is empty until he needs it.** The next ornament hangs at his belt before his right hip. Button pulled: off the belt, pin with the teeth, aim, throw. Pull taken back: pin in, back on the belt.
- **A weapon in the right hand** goes behind his right hip while he drinks or throws (`G.tuck` in `assets/weapons/hold.js`, driven by `milk.js`) and comes back by itself. Nothing shoots meanwhile. What the left hand holds stays there.
- **The bag in the left, the gun in the right** (Colin, Dec 29, wins over Dec 27: "I feel like he should be able to hold the bag and shoot, maybe just a one-handed shot ... there is benefits to letting go of the bag because you can dual wield"). Every weapon up to the rifle's size is shot with the right arm alone while he has the bag: `HOLD[x].one` in `hold.js` (pose, kick, filling), `ONE` in `arm.js` (more kick, 1.2 x slower, wider, he and the bag swing round). A pair is a single one meanwhile; the second comes out when he lets go. Only `two: 1` in `list.js` (gatling, belt gun, snowblower) makes the bag fall. A hard hit (`S.bite.power` 2) throws it off him, a small one rattles it, his own blows never do.
- **It is still out of his hand only** when he chose the mitten; both hands are in the bag or under it (behind his hip); something else is in his hands (reading, eating, a thing he took, driving); in talks, asleep, at a door delivering, inside rooms, in the chimney.

## Two guns, two directions (behind a switch in the pause menu, off at first)
The game he remembers: one arm shoots where he looks, the other where he runs. Here: while held up, one gun always shoots at the sight. The other one takes the left stick's direction, helped to the nearest enemy there. The arm on that side does it (running left = the left arm goes out, running right = the right arm, and the other one takes the sight), so no arm ever crosses his body. Standing, running ahead or towards the camera: both at the sight.

## Order
1. Buttons, picking, gray state, gun + cane, throwing with full hands (WEAPONS).
2. Two canes / bells: string and double spin (SANTA). Built Dec 25, unverified; also: the cane or bell strikes, whichever hand it is in.
3. Two directions, behind the switch (WEAPONS).

## Ideas, not ordered: the magic bag
The ring IS his bag. He could have it on him always and reach into it for a weapon; hit with it; bag people up; rescue children in it; drop it and fetch it; collect presents and hand them out; endless inside, floats, maybe teleports. Empty hands with acrobatics of their own (handsprings, flip kicks), as in his other game.

## What the second hand is FOR (Colin, Dec 26, after playing with cane and bell)
"Currently the attacks are basically just mirror images ... doing the same thing opposite of itself at the exact same time ... what if it was like a 1-2, slightly offset, so there was a purpose to having two ... I don't love it unless there's a literal reason to, and it looks kind of extra. Not everything should work as two-handed: a giant hammer that takes two hands, some weapons so powerful you can't have a projectile in the other hand ... maybe there's a point to having something in the other hand like it's a TOOL rather than a weapon."
1. **Nobody runs about with two things by default.** One weapon in the right hand, the left one free (it has the bag). A second thing is a choice with a reason.
2. **One melee weapon + one gun** stays the main pair: swipe hits, up shoots.
3. **Two melee weapons never do the same thing at the same time.** One-two, offset, each hand its own job:
   - cane + bell: the cane HOOKS and pulls him in, the bell comes down on him while he is still off balance.
   - two canes: quick, one-two-one-two, low and high in turn; the last one hooks both legs away.
   - two bells: slow, one-two, the last one claps his head between them: dizzy.
   Only a final blow may use both at once.
   Built Dec 26, unverified (numbers and names: PLAY.md, TWO HANDS). The first swipe is both hands, one after the other, so the strings are shorter: three swipes with a cane in them, two with two bells.
4. **Big ones take both hands** (a giant hammer, the gatling): stronger than any pair, the left button is gray.
5. **A tool in the left hand**, ideas, not ordered: vacuum nozzle (pulls small ones and pieces close, the right hand hits), wreath shield, lantern (toys freeze in its light, dark cellars), string-light grapple (pull him to you or you to the roof), the sack (stuff in whoever was just hit). Rule: a tool does nothing alone, together with the right hand it does something neither can do.
