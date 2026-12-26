# THE MAP: Lower Holly, the first ring
**Colin, Dec 26:** "Can you spend some time developing a thorough layout of the things we already have, and then connect them, figure out what's missing, and then refine it, refine it, refine it, and from there slowly expand." "So it feels tight and personal."
**The box of streets is OUT (Colin, Dec 26):** "It's just not that interesting, we gotta make it quirky and cool and fun to drive, up and down crazy terrain." So shapes first, as in Cyanide (its docs/ROAD_PIECES.md, FUN_TRACK.md, NEW_TRACKS.md): `tools/roads/` draws crooked, hilly roads out of corners with a height each and checks them (steepness, tight corners, clear height under bridges, streets too close). Three plans: images/feedback/push/map/roads.jpg. Colin then: "Is it bad to have the roads more boxy and grid like? That's what made Cyanide's layout feel designed." So **THE CORKSCREW ON A GRID** is the plan now: images/feedback/push/map/grid.jpg (`tools/roads/grid.py`). Rules: straight streets on the 26 m grid, same rounded corners; all the craziness in the height (steep, then a flat bit one takes off from); one single diagonal, the sled run from THE WORKS to the garage; the creek is the only wiggly thing, five crossings over it. The joke: somebody drew the town with a ruler and never looked at the hill. Not built yet, waits for Colin's word.
Then: first ONE grey stretch to drive with his car (hill, hairpin, bridge, jump) to find out whether it is fun, then houses.
The old plan (map/plan.jpg) only still counts as a list of the places. `street.html?place=1&empty=1&layout=ring&walk=1` is a rough test of walking from place to place with things loading on the way, not the town.

| # | Place | State | What one does there |
|---|---|---|---|
| 1 | Garage, under it the WORKSHOP | garage built, workshop started | build, tinker, sleep, start |
| 2 | Walter | house and rooms built | lie, repair, spare tools |
| 3 | Karen and Pat | both built, no house inside | complaints, plowing |
| 4 | Mabel's diner | built | people, jobs, milk |
| 5 | Parking lot | built | the big fight |
| 6 | Rosie's house | outside only | chimney, sneak, deliver |
| 7 | The feud | built | two neighbors, one gnome |
| 8 | Park and pond | built | find things; gondola starts here later |
| 9 | Tree lot | built | fight between trees that are not trees |
| 10 | Toy shop | built | fight indoors |
| 11 | Scrapyard | models built, not played | parts, crane, jumping |
| 12 | The North Pole | built | Gloria, Roger |
| 13 | Play street | built | things to push over |
| 14 | THE WORKS | only on the horizon | the big climb: belts, presses, crane, break in |
| 15 | Mountain | test slope built | downhill ride |
| 16 | The new roads | test road built, plain grey (`docs/areas/road.md`) | driving: hills, ice, a jump |

## What is missing
1. The rough ring is empty between the places: back yards, alleys, fences to climb, roofs as a second way through the town.
2. Garage, Walter, Karen live in `?town=2`, the rest in the ring: they have to become one file.
3. A reason to go anywhere: docs/WORKSHOP.md, "Why one comes back".
4. Climbing and jumping as a thing of its own: first in the workshop, then roofs, then THE WORKS.
**Order:** workshop until it is really good, then Home Street, then one place after the other round the ring. Nothing new outside before that.
