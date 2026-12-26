# While something loads

Every start of `street.html` but the title shows one of three stills out of the game, never the same twice in a row: `pieces/corner/title/wait.js`, called by `load.js`. No bar, no words but the sign. `?title=1` and `?opening=1` keep the flat neon sign that turns into the real one.

- **diner**: from the road, shut, she inside, the E dying. Colin's measure for the others (Dec 26): one strong building or subject, neon as the light, lots of calm sky.
- **stop**: Santa on the bench of the bus stop, the bottle in a paper bag, the sack beside him. **drag**: he drags the sack home under the sign. After drawings 1 and 4 in `images/feedback/push/loading/`.

## One picture, every screen

"You should be able to change your phone from portrait to landscape and it should be the same loading screen. It should just frame itself differently" (Colin, Dec 26). So there is ONE large picture of each (2240 x 1280) and the screen is a window on it. `see` in `PICS` is the part that has to be visible: it is made as large as fits and put in the middle. Turning moves the window; nothing is loaded or started again. `see` is just as wide as a 390 x 844 phone can show, so the important things stand one above the other in the middle; the sides are for landscape. A narrower screen (an unfolded-shut foldable) loses a little at the edges.

## Only what he has met

A loading picture shows nothing the player has not met yet. `stage()` in `wait.js` is the only place that says how far the story is: 1 Santa alone, 2 the toys are loose (something pushes in the sack, eyes far back), 3 Roger is with him and toys come closer. Nothing is saved yet, so it is 3 unless the address says `?stage=1`. The diner comes from stage 2 on (when does he first get there? change `from`).

- `?wait=stop` (or `drag`, `diner`) shows that one, with `&stage=1` to `3`.
- What moves is CSS only, so it goes on while the phone is busy: the dead tube with its spark, cigar smoke, the sack, snow.
- The files: `images/load/<name>.webp`, 170 to 275 KB, and small pieces laid over it (`_f`, `_on` the lit tube, `_sack` the sack pushed out). Only the picture that is shown is fetched. `sleigh_*` and `snowman_*` are the old ones, not used.
- **Shot in the game:** `node tools/load_pics.mjs [names]` with the scenes in `tools/load_scenes.mjs`; bus stop and sack are set up in `tools/load_stage.js`. It prints where the small things are: into `PICS`. When Santa, Roger, the sign, the diner or the street changes visibly: run it again.
- Another one: a scene, a row in `PICS`, done.

Picture: `images/feedback/push/loading/built_1.jpg`.
