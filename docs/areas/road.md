# The test road: `street.html?road=1`
A plain grey stretch of the new town road, to find out one thing: is it fun to drive? No houses, nothing to do. A page of its own like the slope; one line in `street.html` hands over to it.

- **The way:** the garage yard, Holly Road over the creek bridges, past the diner's place, up the steep side, the hairpin, the second steep hill, the corner by the tree lot. There a lift takes the car up to the sled run, which jumps over the street above and ends in the garage yard. The creek is ice and can be driven, one ramp down (by the yard) and one up.
- **The line** comes from the plan: `tools/roads/grid.py` (corners with heights) and `python3 tools/roads/togame.py`, which writes `assets/road/line.js`. Never change `line.js` by hand.
- **All numbers:** `assets/road/numbers.js` (car, snow edge, back on the road, lift, camera).
- **Files:** `course.js` where the road and the hill are; `ride.js` how the car rides; `eye.js` the camera; `land.js` what it looks like; `page.js` puts it together. The car is `assets/cars/tinker.js`, Santa inside comes from `assets/cars/drive/cabrun.js`; both only used.
- **Check:** `node assets/road/check.mjs` (`-v`: every second). A driver with a late thumb drives it there, back and over the ice: where it leaves the road, how long, how far it jumps, whether the road ahead is hidden from the camera.
- **Thumb:** that way, seen from the car; pulled back = brake, then reverse.
- The principles of the ride (drive only with wheels on the ground, springs, small steps of time, back on the road by itself) are Cyanide's; the look is not.
