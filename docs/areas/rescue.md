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

`sit: 'mice'` in `put` = guarded by the mouse parade driving round and round (**not looked at yet**). A captive on a roof is just a high `y`; if the roof goes they come down on a parachute.

**In THE ROUND** (`BLRD` in 12xb): from the second wave on somebody comes out of a saved house and waits; at most two at once; the fire stands on the road; `RND.sent` counts them.

**Co-op.** Event 'bl'. The phone that clipped owns the balloon, the one that caught them owns the trip home; a tie goes to the lower id. Check: `node tools/balloon_mp.mjs` (about 6 minutes).
**Memory.** The game frees every hero nobody wears; `BALLOON.keep` holds the bodies of the captives (textures at 1024 like the helpers'), LOW keeps one body.

## Seats
Uses `rider_1` .. `rider_3` of the sleigh's anchors when VEHICLES has them (live since build 324; hips point, +z = facing, `userData.shut` = no room), else five fixed points on the open sleigh's bench.

**Handover, Dec 24:** at the top of `docs/areas/handson.md`.
