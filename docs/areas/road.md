# THE ROAD KIT: a country from one text file (Dec 28)
Colin: "I really want more places to drive. We get these new vehicles and I don't have anywhere to take them." The roads are drawn by hand, everything else the game makes itself.

**`street.html?country=1`** = `assets/road/areas/back_country.json`. **A new area = a new file there**, `street.html?country=<name>` drives it. Same file and seed = the same place.
- The same country hangs on the town behind the covered bridge (`pieces/town/outside.js`): `area.js` `turned()` turns the file, `roam.js` is what both have in common (walls, tracks, snow, hills under his feet), `rides.js` how each car goes out here. A change here changes both.
- For tests: `&car=coupe` starts beside that car, `&cars=1` loads only the first one, `&dress=0` bare roads, `&afar=0` no simple far forms.
- Check without a screen: `node assets/road/areacheck.mjs` (slopes, bends, edges, ground above a road). Plan from above: `node assets/road/plan.mjs`.

**What the file says** (metres; x to the right, z down on the plan, y up)
| key | what |
|---|---|
| `seed`, `box` | the dice; the edges x0, z0, x1, z1 (mountains rise there by themselves) |
| `roads` | `id`, `w` width, `p`: points `[x, z, height, kind]`; the kind holds until the next one. `closed` = a loop. `from` / `to`: `["loop", x, z]` joins that road there. `gap`: `[x, z, x, z]` = from here to there no road: a jump |
| kinds | `street`, `forest`, `mountain`, `track` (bumps), `ice`, `river` (ice in a gorge), `bridge` (the ground stays below), `ramp`, `landing`. Numbers: `assets/road/kinds.js` |
| `lakes`, `hills` | `x, z, rx, rz, y`; a hill is `[x, z, height]`, the ground runs smoothly through all of them and gives way to every road |
| `woods` | `[x, z, radius, how thick 0..1]` |
| `spots` | a landmark: `what` (a name in `assets/road/marks.js`), at which road, `off` metres beside it (+ right, - left). It gets level ground |
| `row` | who stands at the start and where; `town` where the lit town lies; `gate` the arch: drive through it and `to` opens |

More keys, all optional: `wild` how thick trees stand where no wood is named, `rim` and `wall` how wide and high the edge of the world is, `him` `[x, z, yaw]` where Santa begins, `herd` reindeer (`docs/REINDEER.md`).

**What the game adds:** ruts, snow banks, ground on both sides, rails where it drops, wooden bridges with pillars, trees (never on a road or in the line one looks through a bend), poles with wire, lanterns, fences, a yellow board 40 m before each sharp bend and red arrows in it, sticks on the lake that he can run over, mist in the woods. Numbers: `DRESS` in `assets/road/dress.js`.
- Trees have three forms (near, simple, only a shape); they change over in dots while one drives.
- Landmarks are plain stand-ins, one function each in `marks.js`: replace the function, the place stays.
- **Cars** are used as they are (`assets/cars/drive`): `hills.js` adds slope, air, landing and ice after the car's own step. Speeds: `RIDES` in `country.js`.
- **Jet car in the air:** may go anywhere up to 12 m from the edge (`S.box`); checked over the pass, over and under the bridge, landing on road and ice. The row at the start looks into the country, so nobody flies off over the near edge.
- **Camera at the wheel:** `chase.js`, one table `CHASE` for every car, only out here (the town keeps `assets/cars/drive/view.js`). Low behind the car, horizon in the upper third, further back and wider with speed and boost; it takes over a slope with a delay, so a crest first hides the view and then opens it; dips on a landing, looks into a bend, stays out of trunks, banks and the bridge. How high and long each car is for it: `RIDES` in `country.js`.
- **Speed:** `rush.js` (flakes streaming past, snow blown over the road, strokes at the edge only with the boosters), reflector posts every `DRESS.flick` metres on both banks (they fall when hit), trees nearer the road. While he drives, the other vehicles are simple from 2.5 m on.
- **Sleigh:** 42 m over the ground at most, it looks two seconds ahead and climbs over hills; near the edge it turns round by itself.

---

# The test road: `street.html?road=1`
A plain grey stretch of the new town road, to find out one thing: is it fun to drive? No houses, nothing to do. A page of its own like the slope; one line in `street.html` hands over to it.

- **The way:** the garage yard, Holly Road over the creek bridges, past the diner's place, up the steep side, the hairpin, the second steep hill, the corner by the tree lot. There a lift takes the car up to the sled run, which jumps over the street above and ends in the garage yard. The creek is ice and can be driven, one ramp down (by the yard) and one up.
- **The line** comes from the plan: `tools/roads/grid.py` (corners with heights) and `python3 tools/roads/togame.py`, which writes `assets/road/line.js`. Never change `line.js` by hand.
- **All numbers:** `assets/road/numbers.js` (car, snow edge, back on the road, lift, camera).
- **Files:** `course.js` where the road and the hill are; `ride.js` how the car rides; `eye.js` the camera; `land.js` what it looks like; `page.js` puts it together. The car is `assets/cars/tinker.js`, Santa inside comes from `assets/cars/drive/cabrun.js`; both only used.
- **Check:** `node assets/road/check.mjs` (`-v`: every second). A driver with a late thumb drives it there, back and over the ice: where it leaves the road, how long, how far it jumps, whether the road ahead is hidden from the camera.
- **Thumb:** that way, seen from the car; pulled back = brake, then reverse.
- The principles of the ride (drive only with wheels on the ground, springs, small steps of time, back on the road by itself) are Cyanide's; the look is not.
- **From and to the town (Dec 28):** `&in=1` = he comes in through the arch at the wheel of `&car=`; the way back passes his car on as `&ride=`. The town's side: `pieces/town/pass.js`.
