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

# HANDOVER, Dec 24 (Santa Slays is paused)
One worker did these four. Everything is in the game and pushed; nothing below has been checked on a phone.

**Where things are**
- **Grab / carry / throw:** `src/12pb_hands.js`, `pieces/handson/_lib/`, `docs/areas/handson.md`.
- **Balloon rescue:** this page, `src/12xb_balloon.js`, `pieces/rescue/_lib/`.
- **What a pixel costs:** `look.js` (`KL.lite`, `KL.near`, `KL.rest`, `KL.heroShade`: cheaper far away; raise `look.js?v=` in `src/00_core.js` after every change), `src/12zy_selflit.js` (`SLSHADE`), `src/07_player.js` (`HONES`, one-sided characters),
  `src/12f_prof.js` (`fcBox`, far cull). On the phone: `?speedtest=1` (`docs/areas/speedtest.md`).
- **First-time stops:** `wuLast` at the end of `src/12h_pool.js`: shaders that were patched after they were warmed are made again and drawn once under the loading screen.
- **Taps and swipes at a low frame rate:** `evNow` in `src/06_audio_input.js`: both sticks use the finger's own time; `tIn` is the game's time and is only for comparing with `player.jumpAt`.
- **The round by thumb:** `tools/thumbs/` (README). Real touch events only. Pictures: `images/feedback/push/thumbs/`, the earlier scripted rounds `images/feedback/push/round/`.

**Open**
1. The test browser died twice near the cottages (Target crashed / browser closed). Cause unknown; memory was flat in the run that was measured; not seen in the later runs.
2. Holding for the jet right after a jump was put on the right clock in build 401: not tested.
3. One frame of about 400 ms shortly after landing from the sleigh (new geometry, no new shader).
4. 3 of 13 taps on a hook star did nothing: the star moves with him, or the script was late. A blow is ignored while a slide is running.
5. Not checked by thumb: landscape, skates, grab and throw, co-op.
6. The hard-edged, cheaper shadow waits for his phone's `?speedtest=1` numbers; the soft shadow stays until he has seen both.
7. `pieces/handson/_lib/hold_an_end.patch` (grab one end of a ribbon): never run, nothing loads it.
8. `sit: 'mice'` captives were never looked at; captives stand in the old places, not chosen for the new street.

**First, when it goes on:** have Colin play builds from 397 on and say whether jump and swipes feel right; get his `?speedtest=1` numbers; then run `tools/thumbs` twice with browser logging on to catch open point 1.
