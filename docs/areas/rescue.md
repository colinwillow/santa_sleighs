# THE BALLOON RESCUE
Colin's idea: snap a carabiner with a balloon on somebody, up they go, later you collect them with the sleigh, so on the ground you can mind the monsters.

**Playing it.** Somebody is tied up in a light string or stuck in a drift (HELP! bubble, red balloon mark on the map). The GRAB button says CLIP: the balloon fills, they rise to 20 m and wave (gold mark).
Fly the sleigh through them: they hop on the bench. Land at the warm fire (flame mark): cheer, cookies; two or three at once pay more. Snowmen lob snowballs at the balloon: two hits and it bursts,
they come down on a parachute, clip them again. A wrecked sleigh also means parachutes. Nobody dies.
**The fun side.** Hold GRAB .3 s on a crate, present, mouse or snowman part, or CLIP straight on a small enemy: it floats off for 11 s. Shoot it, or wait: it comes down.

## Files
- `src/12xb_balloon.js` the game part; numbers in the table `BALLOON` at the top. Perf switch PLAYER & MOVES > BALLOON RESCUE (`santa.balloon`); off = the old stand-in children of 12x.
- `src/12pb_hands.js` the button (`hndDown` / `hndUp`: tap or hold).
- `pieces/rescue/_lib/who.js` **WHO CAN BE RESCUED: one row per body. Colin's children go here**: `{ id: 'kid_1', file: 'models/kids/kid_1.glb', tall: 1.15 }`. Rows without `hero` replace our elves at once.
- `pieces/rescue/_lib/puppet.js` poses any rig with Mixamo bone names, no clips needed (table `POSES`). `gear.js` balloon, carabiner, parachute, light string, drift, camp.
- `pieces/rescue.html` all poses side by side.

## For other parts (THE ROUND)
Only once `BALLOON.ready()` is true.
- `BALLOON.put([{ x, z, how: 'lights' | 'drift' | 'free', id }])` gives the captives; `y` is found if left out. `BALLOON.clear(list)` takes them away.
- `BALLOON.addHome(x, y, z, yaw)` another warm place.
- `BALLOON.listen((what, captive, { n, home }) => {})`, what = clip, float, burst, catch, home. Returns a function that stops it.

## Seats
Uses `rider_1` .. `rider_5` of the sleigh's anchors when VEHICLES has them (hips point, +z = facing, `userData.shut` = no room), else five fixed points on the open sleigh's bench.
