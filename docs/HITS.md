# HOW MANY HITS: decide it first, then model it

Colin, Dec 25: "In the future when we model characters (enemies) maybe we should decide if they are to take 1,2,3,4,5 hits or whatever and we model them with that in mind. So that each hit can remove a piece but in such a way that it looks realistic that they could keep going so basically they have like pieces of their shell or whatever and even after two hits they're still going if it's a 3 hitter and the third hit they pop apart ... some guys are one hit and they just blow into pieces."

This holds for every NEW enemy. The big ones we had come apart now as well (Colin, Dec 25: "it was just taking hits but nothing was really happening to it, and then at the very end it just randomly crumbled"): `assets/monsters/wear.js`, table `SHED`. Every blow knocks the nearest piece loose, then it hangs by a corner, then it flies off, lies there and sinks into the snow; what is under it is a skeleton, and at the end only that fights. Done so far: nutcracker, snowman, hollow, the three carol singers.

## The rule
1. **The number comes before the model**: 1, 2, 3, 4 or 5. It stands in the first line of the enemy's plan.
2. **One hit = one stage.** Every hit but the last takes off a SHELL piece one can see from behind Santa, upright, at fighting distance. The last one: it goes to pieces.
3. **It must be believable that it still walks.** Shell goes, what carries and drives it stays: legs, the arm it strikes with, what holds it together. The head only goes if it obviously works without one.
4. **You can read what is left.** After each stage the outline is clearly different, so nobody needs a life bar.
5. **Under the shell there is something to see**: clockwork, straw, wire, a smaller, angrier thing. Modelled from the beginning, not a hole.
6. **It may change with it**: faster, crooked, on one leg, furious. Never slower to understand.

| Hits | Who | What it loses |
|---|---|---|
| 1 | swarms | nothing first, it bursts at once |
| 2 | quick small ones | 1 shell, then apart |
| 3 | the usual enemy | 2 shells, then apart |
| 4 | tough ones | 3 shells, then apart |
| 5 | big single ones | 4 shells, then apart, in a big way |
| boss | own rules | many plates, in chapters |

## What counts as a hit
One real melee blow = 1. A charged blow, slam or launch = 2. A bomb close by = everything ordinary goes at once (as in Cyanide, `04f_threehit.js`). Guns fill up the same stages: so many shots make one hit, set per gun. Several shells may go in one blow; none is skipped without being seen.

**The nutcracker and what is thrown at him** (tried in `street.html?hunt=nutcracker`, one direct throw every six seconds, no blows in between):
- Both the Molotov and the ornament bomb end a chapter with every second throw: 1 and 2 hat and jaw plate, 3 and 4 coat and arm.
- In the last chapter nothing thrown hurts him while he whirls; it counts when he is dizzy or on his way.
- Molotov: he burns on, and the fire counts a little all the time, most while he is dizzy. The 6th one finished him.
- Ornament bomb: no fire afterwards. Numbers 5 to 8 all met him whirling and did nothing; he still stood after 8. It wants the dizzy moment.

## For whoever models it
- Shells are parts of their own: `shell1`, `shell2` ... in the order they go, each closed on its back too, with its own spot where it comes off. What stays is called `core`.
- The last stage has its own break pieces (6 to 12 small, 3 to 5 large), made of what the thing is made of.
- Which shell goes: the one on the side that was hit, if there is a choice; else in order.
- The sheet shows the enemy in every stage, from the front, from behind, walking, and in pieces. Without that sheet it isn't finished.
- Colin's Tripo models count too: ask for the body and the shell separately, or put the shell on as our own part over his model.

Example, 3 hits, a wind-up nutcracker: hit 1, hat and jaw plate fly off, the gears in its head are showing; hit 2, the coat bursts open and an arm goes, it limps on, spring rattling; hit 3, the spring lets go and it flies apart.
