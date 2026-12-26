# The test slope (`street.html?slope=1`)

Colin's snowboard idea (`docs/MOUNTAIN.md`, picture `images/feedback/push/mountain/3_snowboard.jpg`), as a TEST: is riding down fun? No gondola, yeti, story or avalanche in here. Files: `assets/slope/`. In `street.html` one line hands over to `page.js`; the rest of the street is not loaded.

- **`numbers.js`: the controls and every number of the ride, camera, body and gnomes.** Colin's remarks are turned here first.
- `course.js`: the run by hand (one table: where, how steep, how wide; then jumps, milk, trees, crates, snowmen, gnomes). `ride.js`: how it rides, without any picture. **`node assets/slope/check.mjs`** rides it six ways in a second (time, top speed, jumps, falls): run it after every change to these three.
- `land.js` snow, wood, cabin, town. `hood.js`, `pose.js` (feet, knees, arms, sack), `powder.js` (fan, puffs, furrow, streaks), `things.js` (what one meets), `sound.js`, `page.js` (camera, falling, start again).
- The run: open slope, wood, 1st jump into a gully with walls, fork (left the high shelf, right the ice), 2nd jump over the cabin, ridge, 3rd jump, deep snow. About 75 seconds, 55 crouched all the way.
- He never stops: a tree costs speed, he goes round it on the side that leads down; straight on and fast he falls and is back on the hood after 1.3 seconds.
- Near the edge of the run the ground itself leads him back, even with the thumb held outward (`RIDE.lead`): held to one side all the way takes about 80 to 90 seconds.
- The riders on the sleds are the garden gnomes of the lot (`assets/monsters/gnome.js`, light build), never the elf: he is Roger, Santa's friend. Knocked off, they shatter on the snow.
- The wood and the snow far off are drawn coarse; trees tear open right before the lens and wherever they stand between it and him. `SLOPE.hold = {x, y, rx, ry, up, down, jump}` steers from the console.
