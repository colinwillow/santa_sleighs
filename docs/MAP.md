# THE MAP: Lower Holly, the first ring
**Colin, Dec 26:** "Can you spend some time developing a thorough layout of the things we already have, and then connect them, figure out what's missing, and then refine it, refine it, refine it, and from there slowly expand." "So it feels tight and personal."
**The grid is back, with height (Colin, Dec 27):** "Join it all into one town I can explore." Streets at right angles, the ground rises and falls. `street.html?town=3`; picture: `images/feedback/push/town/map.jpg`. The crooked ring is out; the crazy roads are a place of their own behind a barrier.

```
        (test slope)                                         NORTH POLE
 (drift)---+----- PLAY STREET ---- FEUD ------ houses --- TREE LOT ---+--- PARKING LOT
   +2.8 m  |                                                  TOY SHOP |   |
     hill  |  gardens    |  gardens   | PARK, POND |  gardens  GUN SHOP | DINER
           |         way through   way through                         | MAIN STREET
 (scrap)---+--- ROSIE ------ HOME STREET: garage, Walter, Karen, Pat --'
```
- Squares of 26 m, `layouts/town3.json`. Positions of rooms, closed roads, zones: `pieces/town/plan3.js`. Heights: `pieces/town/hills.js` (only the picture is lifted, everything is still built and reckoned level; Main Street, home street and every room one enters lie at 0).
- The ring is about 365 m, a good minute at a run (reckoned at 5.8 m/s), and nothing stands in the way.
- The drift road is joined: a covered bridge at the west end of Play Street leads into the back country (`docs/areas/town.md`). The scrapyard lies at the west end of Home Street. The test slope begins behind the gap at the north end of the west road (`pieces/town/downhill.js`). No barrier is left at the end of any road.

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
| 11 | Scrapyard | stands, drive or walk in, climb the stacks (Dec 28, shipped unverified) | parts, crane |
| 12 | The North Pole | built | Gloria, Roger |
| 13 | Play street | built | things to push over |
| 14 | THE WORKS | only on the horizon; look decided: golden, majestic, soup kitchen right across the street (docs/SOUP_KITCHEN.md) | the big climb: belts, presses, crane, break in |
| 15 | Mountain | test slope built | downhill ride |
| 16 | The new roads | test road built, plain grey (`docs/areas/road.md`) | driving: hills, ice, a jump |
| 17 | THE BACK COUNTRY | built, `street.html?country=1`; landmarks are stand-ins; joined to the town by the covered bridge | driving and flying: forest, lake, switchbacks, bridge, jump, two shortcuts |

## START = THE WHOLE WORLD (Colin, Dec 28, the most important job)
"I wanna be able to just press start, put me on that street like it already does, but now I can just run down the street and keep going and go everywhere and explore." Like an open world map, nothing barred, god mode on; the progression comes much later. The opening street becomes a street of town 3; every barrier goes; the back country is joined through a tunnel or covered bridge. Ordered from STREET.
**Step 1 is in (Dec 28, shipped unverified):** the street with the sign joins the corner of Home Street and Main Street from the south, START begins there (`?town=3&begin=1`, `docs/areas/town.md`). 
**Step 2, first half is in (Dec 28, shipped unverified):** the covered bridge into the back country, both ways, without loading. Also in: the gingerbread house stands in the garden behind the tree lot, seen from the park, one walks in and it breaks (`layouts/town3.json`); the fence between the gardens and the tree lot has a gap.
**Step 2, second half is in (Dec 28, shipped unverified):** the scrapyard at the west end of Home Street (`layouts/scrapyard.json`, on foot or by car), and the test slope behind the gap at the north end of the west road (`pieces/town/downhill.js`, on foot: logs keep cars out). Every barrier at the end of a road is gone.
**Step 3 is a proposal:** `docs/STARTS.md`, how chase, deer, list, titan, army and snowboard start from a place in the town.

## What is missing
1. The gardens between the streets are rough: fences to climb, more alleys, roofs as a second way through the town.
2. In `?town=3`: load (doors, driving, people and monsters are in).
3. A reason to go anywhere: docs/WORKSHOP.md, "Why one comes back".
4. Climbing and jumping as a thing of its own: first in the workshop, then roofs, then THE WORKS.
**Order:** workshop until it is really good, then Home Street, then one place after the other round the ring. Nothing new outside before that.

## Doors in the whole town (Dec 27)
- Walked in and out of in one go: garage, Walter, club, gun shop (street and yard), toy shop, diner. Test browser only, no phone.
- `S.guests()` (pieces/town/index.js) gives the rooms that are zones of their own to the one list that decides whether he is inside.
- `S.rooms = 9`: a house he can go into (`*_whole`) is drawn whole from 9 m on, whatever the load; else its door would be paint.
- A big flat sheet under a room must be cut into pieces (`PlaneGeometry(40, 40, 16, 16)`): on two triangles the hill lifts its corners and it comes up through the floor.

## Driving round the ring (Dec 27)
- An autopilot drove his jet car from under its canvas once round and home: 70 s at three quarters of the gas, 51 s flat out, never stuck. Test browser only.
- The plow stands on the verge in the whole town (`PLOUGH.aside`), or nothing gets past it. Mail truck: Home Street west of the plow's bank. Ice cream truck: Back Street, before the park.
- The fallen snow in Home Street frays out at both ends (`soft` in `cover()`, assets/cars/drive/snow.js).


## Shop doors: what is open (Dec 27)
- Limit 170,000 triangles. In the doorway two shops go over it for about half a second: gun shop on the way IN 209,000, diner on the way OUT 196,000. The gun shop on the way out touches 175,000 for a moment; club and toy shop stay under. Standing inside, all four are under.
- Upright, test browser only. Sideways not measured again since the last door changes (before them about 227,000).
- Left as it is until Colin has walked through both on his phone. If it stutters there: the street's side of the door is the place to save (`S.peep`, assets/see.js).

## His car on the wider streets (Dec 27)
- The coupe once round the ring along the middle, flat out (15 m/s, 25 s): touches nothing. 1.5 m off the middle to either side at three quarters of the gas: nothing on Main Street, Back Street, the hill and Home Street west of the plow. Only the old, narrow Home Street brushes there: the snow bank on one side, parked cars and the sleigh on the other. Test browser only.
